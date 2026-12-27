import {EXTENT, MERCATOR, clamp, tileOrder, type Proj, type TileID} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {withFilter, mapTranslate, type CompiledLayer, type Light} from '../style/style.ts';
import {compileProp, colorT as colorFactors, IMAGE_OR, paintT, sizeT, type Feature, type Prop} from '../style/expr.ts';
import type {Sky} from '../style/resolve.ts';
import {LOSE_CONTEXT} from './gl-names.ts';
import {CELL, CELL_HEAD, LINE_THIN, LINE_VERTEX, WALL, WALL_ROW, MAX_IMAGES, WALL_OTHER, WALL_TOP, patternKey, type GLBatch, type IconBatch, type LabelSrc, type TileGL} from '../tiles/tile.ts';
import type {Placed, RenderItem} from '../labels/placement.ts';
import {demUnpack, type DemEncoding} from '../tiles/elevation.ts';
import {lineMiddle, rowGlyphs, BASELINE, EM, SDF_BUFFER, SDF_RADIUS, type GlyphAtlas} from '../labels/text.ts';

// (The build writes `L(0)` for `layout(location=0) in`: scripts/minify-shaders.mjs.)
// (`precision highp int`: a fragment shader has integers of 16 bits by default. The distance field of the glyphs and the hash of the
// stars need 32, and phones and WebKit on Linux do cut them: #4181, #4607, #5125.)
export const HEAD = '#version 300 es\n#define L(n) layout(location=n) in\nprecision highp float;precision highp int;\n';
/** Shared by the map-space programs: u_matrix takes tile units (and meters of height) to clip space. */
export const VS_COMMON = `uniform mat4 u_matrix; uniform vec2 u_view;
#ifdef GLOBE
GLOBE_GLSL
#else
vec4 toClip(vec2 t) { return u_matrix * vec4(t, 0.0, 1.0); }
#define toClip3(t, h) (u_matrix * vec4(t, h, 1.0))
#define toClip3D(t, h) (u_matrix * vec4(t, h, 1.0))
#define toClipTurn(t, o, h) (u_matrix * vec4((t) + (o), h, 1.0))
#define horizonSide(t) 1.0
#define horizonSide3(t, h) 1.0
#define horizonSideLast(t) 1.0
#define lineScale(t, e) 1.0
#define unpole(t) (t)
#define shown(c) true
#endif
`;
const FS_CLIP = `if (v_tile.x < u_clip.x || v_tile.y < u_clip.y || v_tile.x > u_clip.z || v_tile.y > u_clip.w) discard;`;
// On a flat map the tile of a pixel comes from its place on the screen (u_screen takes it to the units of one tile of the
// layer, and u_clip is in those units), as the stencil of MapLibre GL JS does: each pixel then belongs to one tile
// exactly. Two neighbor tiles that both draw across their edge would otherwise both keep or both drop some pixels of the
// edge, because each interpolates its v_tile with its own error (#2443, #2464). On the globe u_screen is zero, and v_tile
// decides.
export const FS_CLIP_SCREEN = `{ vec3 g = u_screen * vec3(gl_FragCoord.xy, 1.0); vec2 p = g.xy / g.z;
  if (u_screen[2] == vec3(0.0)) { ${FS_CLIP} } else if (p.x < u_clip.x || p.y < u_clip.y || p.x >= u_clip.z || p.y >= u_clip.w) discard; }`;

// Ground height from an elevation tile, for vertex shaders. `u_demRect` is the part of the elevation image under this
// tile (offset x, y and scale, then the image size in pixels, without the border); `u_exag` of zero means "no heights
// here (yet)", and the ground is then taken to be level at `u_level`. The texture has a border of 2 pixels from the
// neighbor tiles (see `padDem`), as in MapLibre GL JS, so the heights near an edge and up to 1.5 pixels past it (the
// centroid of a building in the buffer of a tile) are those of the neighbor (#2319).
export const TERRAIN_GLSL = `uniform highp sampler2D u_dem; uniform vec4 u_demRect; uniform vec4 u_unpack; uniform float u_exag; uniform float u_level;
float demAt(ivec2 p) { vec4 c = texelFetch(u_dem, clamp(p, ivec2(0), ivec2(int(u_demRect.w) + 3)), 0) * 255.0; return dot(c.rgb, u_unpack.rgb) - u_unpack.a; }
float ground(vec2 uv) {
  if (u_exag == 0.0) return u_level;
  vec2 p = (u_demRect.xy + uv * u_demRect.z) * u_demRect.w + 1.5, f = fract(p); ivec2 i = ivec2(floor(p));
  return mix(mix(demAt(i), demAt(i + ivec2(1, 0)), f.x), mix(demAt(i + ivec2(0, 1)), demAt(i + ivec2(1, 1)), f.x), f.y) * u_exag;
}
`;

/**
 * An elevation image (`w` by `h` pixels) with a border of 2 pixels on each side, as MapLibre GL JS keeps it (`DEMData`).
 * The border repeats the edge until the loaded neighbor tiles fill it (`backfillDem`).
 */
function padDem(w: number, h: number, data: Uint8Array): Uint8Array {
    const W = w + 4, out = new Uint8Array(W * (h + 4) * 4), px = new Uint32Array(out.buffer);
    for (let y = 0; y < h + 4; y++) {
        const r = clamp(y - 2, 0, h - 1) * w * 4, o = y * W;
        out.set(data.subarray(r, r + w * 4), (o + 2) * 4);
        px.fill(px[o + 2], o, o + 2);
        px.fill(px[o + w + 1], o + w + 2, o + W);
    }
    return out;
}

/**
 * The column-major 3x3 matrix that takes a pixel of the target (`gl_FragCoord`) to the flat ground, in the units of the
 * tile whose matrix is `m`: the inverse of the tile matrix at height 0, followed by the viewport.
 */
export function screenToTile(m: ArrayLike<number>, target: number[]): number[] {
    // The rows of the pixel (x, y) and of the depth w, times w, for the tile point (u, v, 1): columns 0, 1 and 3 of `m`.
    const w = target[0] / 2, h = target[1] / 2;
    const a = w * (m[0] + m[3]), d = h * (m[1] + m[3]), g = m[3], b = w * (m[4] + m[7]), e = h * (m[5] + m[7]), k = m[7], c = w * (m[12] + m[15]), f = h * (m[13] + m[15]), i = m[15];
    const A = e * i - f * k, B = f * g - d * i, C = d * k - e * g, det = a * A + b * B + c * C;
    return [A / det, B / det, C / det, (c * k - b * i) / det, (a * i - c * g) / det, (b * g - a * k) / det, (b * f - c * e) / det, (c * d - a * f) / det, (a * e - b * d) / det];
}

/**
 * The rectangle `clip` of the tile `id` in the units of the tile `ref` (exact, so that neighbor tiles share their edges),
 * moved by (sx, sy), in `out`.
 */
export function clipIn(ref: TileID, id: TileID, clip: ArrayLike<number>, out: number[] | Float32Array = [0, 0, 0, 0], sx = 0, sy = 0): number[] | Float32Array {
    const k = 2 ** (ref.z - id.z), ox = ((id.x + id.w * 2 ** id.z) * k - ref.x - ref.w * 2 ** ref.z) * EXTENT, oy = (id.y * k - ref.y) * EXTENT;
    out[0] = clip[0] * k + ox + sx; out[1] = clip[1] * k + oy + sy; out[2] = clip[2] * k + ox + sx; out[3] = clip[3] * k + oy + sy;
    return out;
}

const SQUARE = [0, 0, EXTENT, 0, EXTENT, EXTENT, 0, EXTENT], ONES = [1, 1, 1, 1, 0], NO_SCREEN = new Float32Array(9);
/**
 * Perspective weights for a quadrilateral's corners, from where its diagonals cross (all equal for a parallelogram).
 * A quadrilateral that is not convex (concave, or crossing itself) has none, because no perspective view gives it.
 * The fifth number is how far the picture is blended toward the bilinear stretch, as in MapLibre GL JS
 * (`calculateImageWarp`): 0 up to a foreshortening (the largest weight over the smallest) of 4, rising to 1 at 512.
 */
export function cornerWeights(c: number[]): number[] | undefined {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = c, den = (x2 - x0) * (y3 - y1) - (y2 - y0) * (x3 - x1);
    // t and s are where the diagonals cross, on the diagonal 0-2 and on the diagonal 1-3: the shape is convex when both are inside.
    const t = ((x1 - x0) * (y3 - y1) - (y1 - y0) * (x3 - x1)) / den, s = ((x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)) / den;
    if (Math.abs(den) < 1e-9 || !(t > 0 && t < 1 && s > 0 && s < 1)) return;
    const ix = x0 + (x2 - x0) * t, iy = y0 + (y2 - y0) * t, d = [0, 1, 2, 3].map(i => Math.hypot(c[i * 2] - ix, c[i * 2 + 1] - iy));
    const q = [(d[0] + d[2]) / d[2], (d[1] + d[3]) / d[3], (d[0] + d[2]) / d[0], (d[1] + d[3]) / d[1]];
    return [...q, Math.min(1, Math.max(0, (1 - 4 * Math.min(...q) / Math.max(...q)) / (1 - 4 / 512)))];
}
/**
 * A quadrilateral that is not convex is drawn as MapLibre GL JS 6.17 draws it (`calculateImageWarp`): the picture is
 * stretched bilinearly between the corners on a grid of 16 x 16 cells, and the parts where that stretch turns the
 * picture over are not drawn (back faces are culled, with the turn of the corners 0, 1, 2 as the front). The turn at a
 * point (u, v) of the picture is the determinant of the stretch there, j0 + j1 u + j2 v, which is linear in u and v;
 * this gives j0, j1 and j2 with the sign of the front, scaled to at most 1. The fragment shader discards where it is negative.
 * Corners 0, 1, 2 on one line count as not turned over, as in `hasWrongWindingOrder`.
 */
function foldOf(c: number[]): number[] {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = c, bx = x1 - x0, by = y1 - y0, cx = x3 - x0, cy = y3 - y0, dx = x0 - x1 + x2 - x3, dy = y0 - y1 + y2 - y3;
    const j = [bx * cy - by * cx, bx * dy - by * dx, dx * cy - dy * cx], k = (bx * (y2 - y0) - by * (x2 - x0) < 0 ? -1 : 1) / Math.max(...j.map(Math.abs));
    return j.map(v => v * k);
}
const FLAT = [1, 0, 0];
/** The paint values of a layer that has none in `paint` (see `GLRenderer.paint`): never written. */
const NO_PAINT: readonly any[] = [];

/**
 * The image of a vertex of a pattern: `a_pi` is its place in the table of the images of the batch (`patTable`, #2044).
 * For each image, `u_pr` has its rectangle in its texture in texels, and `u_ps` its size in pixels of the map and the
 * fraction of the place of the tile in units of the image. A width below 0 is an image of the texture `u_img2` (an
 * image that the style or the page adds), a height below 0 an image that is a distance field. A missing image has a
 * rectangle of width 0, and `image()` is false. `u_pat` maps the coordinates of the vertices to pixels of the map at
 * the whole zoom level.
 */
const PAT_VS = `uniform mat3 u_pat;
#ifdef ONE
uniform vec4 u_ps[1];
bool image() { return true; }
vec2 patAt(vec2 q) { return (u_pat * vec3(q, 0.0)).xy / abs(u_ps[0].xy) + u_ps[0].zw; }
#else
layout(location=14) in vec3 a_pi; uniform vec4 u_pr[${MAX_IMAGES}]; uniform vec4 u_ps[${MAX_IMAGES}]; flat out vec4 v_rect; flat out vec4 v_ps;
bool image() { int k = int(a_pi.x + 0.5); v_rect = u_pr[k]; v_ps = u_ps[k]; return v_rect.z > 0.0; }
vec2 patAt(vec2 q) { return (u_pat * vec3(q, 0.0)).xy / abs(v_ps.xy) + v_ps.zw; }
#endif`;
/**
 * Samples the repeating image of the vertex (see `PAT_VS`) at a position in units of the image. With ONE (the program
 * `patternOne`, for a pattern that does not depend on the feature), the table has one image, the shaders read it from
 * the uniforms and not from varyings, and u_img is the texture of that image. (Software GL runs both sides of a branch
 * on a varying for each pixel: with the two textures, and with the branch of a distance field of `pattern`, the
 * time to idle of Liberty in software GL was 8% later than with uniforms, #4916.)
 */
const PATTERN_GLSL = `uniform sampler2D u_img; uniform vec2 u_tex;
#ifdef ONE
uniform vec4 u_pr[1]; uniform vec4 u_ps[1];
#define v_rect u_pr[0]
#define v_ps u_ps[0]
vec4 tile(vec2 p) { vec2 t = v_rect.xy + clamp(fract(p) * v_rect.zw, vec2(0.5), v_rect.zw - 0.5); return texture(u_img, t / u_tex); }
#else
flat in vec4 v_rect; flat in vec4 v_ps; uniform sampler2D u_img2; uniform vec2 u_tex2;
vec4 tile(vec2 p) { vec2 t = v_rect.xy + clamp(fract(p) * v_rect.zw, vec2(0.5), v_rect.zw - 0.5); return v_ps.x < 0.0 ? texture(u_img2, t / u_tex2) : texture(u_img, t / u_tex); }
#endif`;

/** The values of `*-layer-blend` that the shader `composite` computes from a copy of the colors underneath (u_mode). */
const BLEND_MODES = ['overlay', 'color', 'luminosity', 'multiply', 'difference', 'exclusion', 'soft-light', 'hard-light', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hue', 'saturation'];

const BUILTIN = {
    // Draws a whole layer, rendered separately, onto the map in one go (layer-wide opacity and blending).
    composite: [`layout(location=0) in vec2 a_pos; out vec2 v_uv;
void main() { v_uv = a_pos; gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform sampler2D u_layer; uniform sampler2D u_below; uniform float u_opacity; uniform int u_mode; in vec2 v_uv; out vec4 o;
// Blend modes that cannot be expressed as a GPU blend function work from a copy of what is underneath
// (formulas from the W3C Compositing specification). u_mode is 1 + the index in BLEND_MODES.
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
float sat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
vec3 setSat(vec3 c, float s) { float lo = min(c.r, min(c.g, c.b)), d = sat(c); return d > 0.0 ? (c - lo) * s / d : vec3(0.0); }
vec3 setLum(vec3 c, float l) {
  c += l - lum(c);
  float lo = min(c.r, min(c.g, c.b)), hi = max(c.r, max(c.g, c.b)), m = lum(c);
  if (lo < 0.0) c = m + (c - m) * m / (m - lo);
  if (hi > 1.0) c = m + (c - m) * (1.0 - m) / (hi - m);
  return c;
}
vec3 overlay(vec3 b, vec3 s) { return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b)); }
vec3 mixed(vec3 b, vec3 s) {
  if (u_mode == 1) return overlay(b, s);
  if (u_mode == 2) return setLum(s, lum(b));
  if (u_mode == 3) return setLum(b, lum(s));
  if (u_mode == 4) return s * b;
  if (u_mode == 5) return abs(b - s);
  if (u_mode == 6) return b + s - 2.0 * b * s;
  if (u_mode == 7) {
    vec3 d = mix(sqrt(b), ((16.0 * b - 12.0) * b + 4.0) * b, step(b, vec3(0.25)));
    return mix(b - (1.0 - 2.0 * s) * b * (1.0 - b), b + (2.0 * s - 1.0) * (d - b), step(0.5, s));
  }
  if (u_mode == 8) return overlay(s, b);
  if (u_mode == 9) return min(b, s);
  if (u_mode == 10) return max(b, s);
  if (u_mode == 11) return mix(min(vec3(1.0), b / max(1.0 - s, 1e-6)), vec3(0.0), step(b, vec3(0.0)));
  if (u_mode == 12) return mix(1.0 - min(vec3(1.0), (1.0 - b) / max(s, 1e-6)), vec3(1.0), step(1.0, b));
  if (u_mode == 13) return setLum(setSat(s, sat(b)), lum(b));
  return setLum(setSat(b, sat(s)), lum(b));
}
void main() {
  vec4 s = texture(u_layer, v_uv) * u_opacity;
  if (u_mode == 0) { o = s; return; }
  vec4 b = texture(u_below, v_uv);
  vec3 sc = s.a > 0.0 ? s.rgb / s.a : vec3(0.0), bc = b.a > 0.0 ? b.rgb / b.a : vec3(0.0);
  o = vec4((1.0 - s.a) * b.rgb + (1.0 - b.a) * s.rgb + s.a * b.a * mixed(bc, sc), s.a + b.a - s.a * b.a);
}`],
    // The grid of `loadingGrid` (#3945) on a tile: lines on the edges of 16 by 16 cells, u_width pixels wide,
    // which the fragment shader finds from its distance to the nearest edge (fwidth: in pixels).
    grid: [`${VS_COMMON}
layout(location=0) in vec2 a_pos; out vec2 v_tile;
void main() { v_tile = a_pos; gl_Position = toClip(a_pos); }`, `
uniform vec4 u_color; uniform float u_width; in vec2 v_tile; out vec4 o;
void main() { vec2 g = v_tile * ${16 / EXTENT}, d = abs(fract(g + 0.5) - 0.5) / fwidth(g); float a = u_color.a * clamp(u_width * 0.5 + 0.5 - min(d.x, d.y), 0.0, 1.0); o = vec4(u_color.rgb * a, a); }`],
    fill: [`${VS_COMMON}
layout(location=0) in vec2 a_pos; layout(location=1) in vec4 a_color; layout(location=12) in vec4 a_color1; uniform vec2 u_ct; out vec4 v_color; out vec2 v_tile;
void main() { v_tile = unpole(a_pos); v_color = mix(a_color, a_color1, u_ct.xxxy); gl_Position = toClip(a_pos); }`, `
uniform vec4 u_color; uniform vec4 u_clip; uniform mat3 u_screen; in vec4 v_color; in vec2 v_tile; out vec4 o;
void main() { ${FS_CLIP_SCREEN} vec4 c = v_color * u_color; o = vec4(c.rgb * c.a, c.a); }`],

    // Repeating image fill. The image is tiled in world pixels at whole zoom levels, so it stays put while panning
    // and grows with the map between levels, as in MapLibre.
    // A distance-field image (`sdf: true`, fill-pattern only) is drawn in the color of the layer (u_color) and of the
    // feature (a_color), with its edge at 0.75 of the alpha, as in MapLibre GL JS. Another image ignores a_color and takes
    // the fill-opacity of each feature (a_opacity).
    pattern: [`${VS_COMMON}
layout(location=0) in vec2 a_pos; layout(location=1) in vec4 a_color; layout(location=2) in float a_opacity; layout(location=12) in vec4 a_color1; uniform vec2 u_ct; uniform vec2 u_world; out float v_opacity; out vec2 v_p; out vec2 v_tile; out vec4 v_color; out vec2 v_px;
${PAT_VS}
void main() { v_tile = unpole(a_pos); v_color = mix(a_color, a_color1, u_ct.xxxy); v_opacity = a_opacity; gl_Position = image() ? toClip(a_pos) : vec4(0.0, 0.0, 2.0, 1.0); v_p = patAt(v_tile); v_px = (gl_Position.xy / gl_Position.w + 1.0) / 2.0 * u_world; }`, `
uniform vec2 u_fade; uniform vec4 u_clip; uniform mat3 u_screen; uniform vec4 u_color; uniform vec2 u_world; in float v_opacity; in vec2 v_p; in vec2 v_tile; in vec4 v_color; in vec2 v_px; out vec4 o;
${PATTERN_GLSL}
float edge(float a) { float g = max(fwidth(a) * 0.5, 1.0 / 255.0 / 16.0); return smoothstep(0.75 - g, 0.75 + g, a); }
void main() {
  ${FS_CLIP_SCREEN} vec4 a = tile(v_p), b = tile(v_p * 2.0);
  if (v_ps.y > 0.0) o = mix(a, b, u_fade.x) * u_fade.y * v_opacity;
  else { vec4 c = v_color * u_color; float k = mix(edge(a.a), edge(b.a), u_fade.x) * c.a * u_fade.y; o = vec4(c.rgb * k, k); }
  // With u_world set, these are the edges of a fill drawn as lines (fill-antialias without fill-outline-color), as in MapLibre GL JS.
  if (u_world.x > 0.0) o *= 1.0 - smoothstep(0.0, 1.0, length(v_px - gl_FragCoord.xy));
}`],

    // One-pixel antialiased lines along polygon edges: coverage falls off with distance from the ideal line.
    edge: [`${VS_COMMON}
layout(location=0) in vec2 a_pos; layout(location=1) in vec4 a_color; layout(location=12) in vec4 a_color1; uniform vec2 u_ct; uniform vec2 u_world; uniform float u_attr;
out vec4 v_color; out vec2 v_tile; out vec2 v_px;
void main() { v_tile = a_pos; v_color = mix(vec4(1.0), mix(a_color, a_color1, u_ct.xxxy), u_attr); gl_Position = toClip(a_pos); v_px = (gl_Position.xy / gl_Position.w + 1.0) / 2.0 * u_world; }`, `
uniform vec4 u_color; uniform vec4 u_clip; uniform mat3 u_screen; in vec4 v_color; in vec2 v_tile; in vec2 v_px; out vec4 o;
void main() { ${FS_CLIP_SCREEN} vec4 c = v_color * u_color; float a = c.a * (1.0 - smoothstep(0.0, 1.0, length(v_px - gl_FragCoord.xy))); o = vec4(c.rgb * a, a); }`],

    line: [`${VS_COMMON}${TERRAIN_GLSL}
layout(location=13) in float a_height; layout(location=15) in float a_gain; uniform float u_raise; uniform float u_center;
// A line of a GeoJSON source with heightMode (u_raise 1: "absolute", 2: "ground") is drawn at the height of each vertex in meters.
float hm = 0.0;
vec4 at(vec2 t) { return u_raise > 0.0 ? toClip3D(t, hm) : toClip(t); }
layout(location=0) in vec4 a_packed; layout(location=1) in vec4 a_color; layout(location=2) in float a_side; layout(location=3) in float a_width; layout(location=4) in float a_dist; layout(location=5) in float a_width1; layout(location=6) in float a_offset; layout(location=7) in float a_blur; layout(location=8) in float a_gap;
layout(location=9) in float a_offset1; layout(location=10) in float a_blur1; layout(location=11) in float a_gap1; layout(location=12) in vec4 a_color1; uniform vec2 u_ct;
uniform float u_width; uniform float u_scale; uniform float u_gap; uniform float u_offset; uniform vec4 u_zt; uniform float u_floorWidth;
uniform float u_dpr;
out vec4 v_color; out vec2 v_tile; out float v_d; out float v_hw; out float v_w; out float v_dist; out float v_persp; out float v_fw; out float v_blur; out float v_gap; out float v_aa; out float v_far;
#ifdef PATTERN
${PAT_VS}
#endif
void main() {
#ifdef PATTERN
  if (!image()) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
#endif
  vec4 a_v = vec4(a_packed.xy * 0.5, a_packed.zw / 8192.0); /* positions in halves of a tile unit: see tessellateLine */ vec2 a_sd = vec2(a_side, a_dist);
  // A value for each feature changes between zoom levels along its zoom curve: u_zt has the factor of each of
  // line-width, line-blur, line-gap-width and line-offset (see paintT).
  float w = mix(a_width, a_width1, u_zt.x) * u_width;
  v_blur = a_blur + u_zt.y * a_blur1; v_fw = a_width * u_floorWidth; // dashes are sized by the width at the whole zoom level, as in MapLibre
  // With a gap the line is two strokes of width w either side of an empty middle. A gap for each feature is a_gap.
  // As in MapLibre GL JS (ANTIALIASING), the soft edge is one device pixel wide and reaches half a device pixel out.
  v_aa = 1.0 / u_dpr;
  v_gap = u_gap + a_gap + u_zt.z * a_gap1; v_hw = (v_gap > 0.0 ? v_gap * 0.5 + w : w * 0.5) + 0.5 * v_aa; float sa = abs(a_sd.x), side = sign(a_sd.x), c = sa > 1.5 && sa < 15360.5 ? (sa - 2.0) / 4096.0 - 2.0 : 0.0, k = 2.0 / max(length(a_v.zw), 2.0), t = (sa - 24575.0) / 8191.0 * 3.1415927; v_d = side * v_hw; v_w = w; v_dist = a_sd.y;
  // (As in MapLibre, a line thinner than a pixel is not made fainter for its width: the soft edge does that. A line of no width is not drawn.)
  // The color at the zoom of the tile and at the next, mixed by u_ct, x for the color and y for the alpha (see paintT).
  vec4 color = mix(a_color, a_color1, u_ct.xxxy);
#ifdef PATTERN
  // (An image does not take the alpha of a color: see Batch.opacity in tile.ts. Without these numbers the color has the opacity alone.)
  if (a_pi.y + a_pi.z > 0.0) color.a = mix(a_pi.y, a_pi.z, u_ct.y) / 255.0;
#endif
  v_color = vec4(color.rgb, w > 0.0 ? color.a : 0.0);
  // line-offset moves the whole stroke sideways: along the same normal, whichever side of the line this vertex is on.
  // (The outer vertex of a bevel also moves c times the offset along the line, so that it moves along the miter. A
  // vertex of a fan moves along its normal, and an outer one is pushed out along the angle t: see \`fan\` in tile.ts.)
  // A vertex of a miter longer than 2 moves twice the offset along the miter, as with MAX_OFFSET_MITER_LENGTH of MapLibre GL JS (#2217).
  // A vertex of a flipbevel moves k times the offset along its normal, and 1 - k times twice the offset along the
  // bisector: see the flipbevel of tessellateLine.
  float off = u_offset + a_offset / 8.0 + u_zt.w * a_offset1;
  if (sa > 15360.5 && sa < 16383.5) { float u = sa - 15872.0; k = (abs(u) - 1.0) / 510.0; c = sign(u) * (1.0 - k) * 2.0 / length(a_v.zw); }
  // A vertex of a square cap lies at 45 degrees between the normal and the line, and moves along the normal (see \`pair\` in tile.ts).
  if (sa > 1.5 && sa < 3.5) { k = 0.5; c = 2.5 - sa; }
  vec2 e = sa > 16383.5 ? vec2(cos(t), sin(t)) : a_v.zw * abs(side); float ls = lineScale(a_v.xy, sa > 16383.5 ? e : a_v.zw) / u_scale;
  vec2 o = a_v.xy + (a_v.zw * (side == 0.0 ? k : side * k) + c * vec2(a_v.w, -a_v.z)) * off * ls;
  v_dist += a_gain * off * ls; // dashes are measured along the moved line: see \`gain\` in tile.ts
  // A vertex above the height of the center of the map (u_center) is nearer to the camera than that height under it: its
  // width in tile units scales by the ratio of the depths, so that the line is not wider in pixels. (The height of the
  // center and not the ground: the trail of a plane that the camera follows is kilometers above the ground.)
  if (u_raise > 0.0) { hm = a_height + (u_raise > 1.5 ? ground(a_v.xy / ${EXTENT}.0) : 0.0); float w0 = toClip3D(o, u_center).w, w1 = toClip3D(o, hm).w; ls *= w0 > 0.0 && w1 > 0.0 ? min(w1 / w0, 1.0) : 1.0; }
  v_tile = o + e * v_hw * ls;
  v_far = u_raise > 0.0 ? horizonSide3(v_tile, hm) : 1.0; // (toClip hides the far side of the globe, and toClip3D does not, #5338)
  gl_Position = at(v_tile);
  // As v_gamma_scale of MapLibre GL JS: the pixels of the width that one pixel of the screen spans across the line here,
  // so that the soft edge stays one screen pixel wide where a tilted view draws the line thinner (far, or seen edge on)
  // or wider. (The middle of a fan measures along its normal.)
  e = (side == 0.0 ? a_v.zw : e) * v_hw; vec4 q = at(o + e * ls);
  v_persp = length(e) / length((q.xy - at(o).xy) / q.w * u_view * 0.5);
}`, `
uniform vec4 u_color; uniform vec4 u_clip; uniform float u_dash[16]; uniform int u_dashN; uniform float u_dashScale; uniform float u_dashOffset; uniform float u_blur; uniform mat3 u_screen;
in float v_blur; in float v_gap; in float v_aa; in float v_far;
uniform sampler2D u_img; uniform vec2 u_patSize;
#ifdef STEPS
uniform highp sampler2D u_stops;
#endif
uniform int u_cap;
float outside(float t, float from, float to) { return max(max(from - t, t - to), 0.0); }
// How far t is outside the part from..to of a period p, which repeats. A part of length 0 is far, unless keep.
float span(float t, float from, float to, float p, bool keep) { return keep || to > from ? min(outside(t, from, to), min(outside(t, from - p, to - p), outside(t, from + p, to + p))) : 99.0; }
#ifdef PATTERN
uniform sampler2D u_img2; flat in vec4 v_rect; flat in vec4 v_ps;
vec4 wrapTexel(vec2 k) { ivec2 t = ivec2(v_rect.xy + mod(k, v_rect.zw)); return v_ps.x < 0.0 ? texelFetch(u_img2, t, 0) : texelFetch(u_img, t, 0); }
#endif
in vec4 v_color; in vec2 v_tile; in float v_d; in float v_hw; in float v_w; in float v_dist; in float v_persp; in float v_fw; out vec4 o;
void main() {
  if (v_far < 0.0) discard;
  ${FS_CLIP_SCREEN}
  vec4 c = v_color * u_color;
  if (u_patSize.x != 0.0) c = vec4(1.0, 1.0, 1.0, c.a);
  float bl = v_persp * (v_aa + u_blur + v_blur), a = v_hw - abs(v_d); // line-blur widens the soft edge
  // The inner edge of a gap fades over the same width, into the gap. As in MapLibre GL JS, the nearer edge counts where both fade (#5545).
  if (v_gap > 0.0) a = min(a, abs(v_d) - v_gap * 0.5 - 0.5 * v_aa + bl);
  a = c.a * clamp(a / bl, 0.0, 1.0);
  float period = 0.0;
  for (int i = 0; i < u_dashN; i++) period += u_dash[i];
  if (period > 0.0 && u_patSize.x <= 0.0) { // a pattern replaces the dashes
    // Dash lengths are in multiples of the line width. D is how far this point is outside the nearest dash, and G how
    // far it is outside the nearest gap. As in MapLibre GL JS, a gap of length 0 joins two dashes, and a dash of length
    // 0 draws nothing with butt caps and a dot with round caps.
    // (h is half a texel of MapLibre's dash texture, 256 texels for each period: where it samples and the 128 / 255 of
    // its middle each move the end of a dash by h, so that a dash is one texel longer.)
    // (u_dashOffset is line-dash-offset, in line widths: a value that grows moves the dashes toward the end of the line, #4362.)
    bool r = u_cap == 1;
    float fw = max(v_fw, 0.5), h = period / 512.0, t = mod(v_dist * u_dashScale / fw - h - u_dashOffset, period), n = v_d / v_hw * 0.5, c = 0.0, D = 99.0, G = 99.0;
    // The values alternate dash, gap, dash, ... (an odd last value is a dash that joins the first one at the period).
    for (int i = 0; i < u_dashN; i++) { float v = u_dash[i]; if ((i & 1) == 0) D = min(D, span(t, c, c + v, period, r)); else G = min(G, span(t, c, c + v, period, false)); c += v; }
    // As the dash texture of MapLibre GL JS: d is the signed distance to the end of the dash in pixels of the width at
    // the whole zoom level (inside > 0), and the end is soft over one device pixel to each side of it (sdfgamma).
    // A round cap ends each dash in half an ellipse, which reaches half the width at the whole zoom level along the
    // line and the edge of the line across it. As in MapLibre, a square cap does not: its dashes end as butt dashes.
    float d = fw * (h + (!r ? G - D : D > 0.0 ? 0.5 - length(vec2(D, n)) : length(vec2(G, 0.5 - abs(n)))));
    a *= smoothstep(-v_aa, v_aa, d);
  }
#ifdef PATTERN
  if (u_patSize.x > 0.0) {
    // line-pattern (the program \`linePattern\`), as in MapLibre GL JS: the image repeats along the line in lengths of
    // its width times the line width at the whole zoom level over its height. Across, the image and a border of one
    // texel that wraps around it span the whole stroke, soft edge included, and each period along the line has that
    // border too. (The sprite sheet has no such border, so the four texels of the linear filter are fetched with the
    // wrap here.)
    vec2 p = vec2(fract((v_dist * u_dashScale / max(v_fw, 0.5) - u_dashOffset) * abs(v_ps.y / v_ps.x)), 0.5 - 0.5 * v_d / v_hw) * (v_rect.zw + 2.0) - 1.5, k = floor(p), f = p - k;
    o = mix(mix(wrapTexel(k), wrapTexel(k + vec2(1.0, 0.0)), f.x), mix(wrapTexel(k + vec2(0.0, 1.0)), wrapTexel(k + 1.0), f.x), f.y) * a;
    return;
  }
#endif
  if (u_patSize.x < 0.0) {
    // line-gradient: the color comes from a ramp, by the place along the whole line (see tessellateLine). A step
    // gradient (the program \`lineStep\`) takes the color of the last of its stops at or below that place (see \`steps\`).
    float t = dot(v_color.rgb, vec3(16711680.0, 65280.0, 255.0)) / 16777215.0;
#ifdef STEPS
    int l = 0, r = textureSize(u_stops, 0).x;
    while (r - l > 1) { int m = (l + r) / 2; if (t < texelFetch(u_stops, ivec2(m, 0), 0).r) r = m; else l = m; }
    o = texelFetch(u_img, ivec2(l, 0), 0) * a;
#else
    o = texture(u_img, vec2(t, 0.5)) * a;
#endif
    return;
  }
  o = vec4(c.rgb * a, a);
}`],

    // (With 3D terrain circles are drawn on the screen and stand on the ground, as in MapLibre GL JS: they are not in the ground pictures.)
    circle: [`${VS_COMMON}${TERRAIN_GLSL}
layout(location=0) in vec2 a_corner; layout(location=1) in vec4 a_color; layout(location=2) in vec2 a_pos; layout(location=3) in float a_radius; layout(location=5) in float a_radius1;
layout(location=13) in float a_height; uniform float u_raise; // as for a line: 1 is "absolute", 2 is "ground"
layout(location=4) in vec4 a_stroke; layout(location=6) in vec2 a_sb; layout(location=9) in float a_strokeWidth1; layout(location=10) in vec4 a_stroke1; layout(location=11) in float a_blur1; layout(location=12) in vec4 a_color1; uniform vec2 u_ct;
uniform vec4 u_zt; uniform float u_radius; uniform float u_strokeWidth; uniform float u_blur; uniform vec4 u_stroke; uniform vec4 u_clip; uniform vec2 u_translate;
uniform float u_scale; uniform float u_cam; uniform vec2 u_pitch; uniform float u_lift; uniform highp sampler2D u_depth;
out vec4 v_color; out vec4 v_stroke; out vec2 v_off; out float v_r; out vec2 v_sb;
void main() {
  // A stroke and blur for each feature (a_stroke, a_sb) combine with the values of the layer: a property that is the
  // same for every feature has its value in the uniform, and the attribute reads 1 for the color and 0 for the rest.
  // Their change to the next zoom is a_strokeWidth1, a_blur1 and a_stroke1 (the color at the next zoom), mixed by u_zt,
  // which has the factor of each of circle-radius, circle-stroke-width, circle-blur and the stroke color (see paintT).
  // The color for each feature mixes with the color at the next zoom (a_color1) by u_ct (see paintT).
  v_r = mix(a_radius, a_radius1, u_zt.x) * u_radius; v_color = mix(a_color, a_color1, u_ct.xxxy); v_stroke = mix(a_stroke, a_stroke1, u_zt.w) * u_stroke; v_sb = a_sb + u_zt.yz * vec2(a_strokeWidth1, a_blur1) + vec2(u_strokeWidth, u_blur);
  float ext = v_r + v_sb.x + 1.0;
  v_off = a_corner * ext;
  bool inside = a_pos.x >= u_clip.x && a_pos.y >= u_clip.y && a_pos.x < u_clip.z && a_pos.y < u_clip.w;
  // circle-translate (u_translate, in pixels along the axes of the map) moves the center in tile units before the
  // projection, as in MapLibre GL JS: on a pitched map the move lies in the plane of the map for both anchors.
  vec2 at = a_pos + u_translate / u_scale;
  float h = (u_raise == 1.0 ? 0.0 : ground(at / ${EXTENT}.0)) + (u_raise > 0.0 ? a_height : 0.0);
  vec4 c = toClip3(at, h);
  // u_pitch.x: circle-pitch-alignment is 'map', and the circle lies on the map: the offset is in tile units.
  // Otherwise the circle faces the viewer, and the offset is in screen pixels after projection.
  // u_pitch.y: circle-pitch-scale is 'map' (the default), and a distant circle is smaller, as the map under it is.
  // With 'viewport' every circle has the size that it has at the center of the view (as in MapLibre).
  float w = c.w;
  if (u_pitch.x > 0.0) c = toClipTurn(at, v_off * (u_pitch.y > 0.0 ? 1.0 : w / u_cam) / u_scale, h);
  else c.xy += v_off * (u_pitch.y > 0.0 ? u_cam / w : 1.0) * vec2(2.0, -2.0) / u_view * c.w;
  // With 3D terrain a circle is hidden when the ground in front covers its center (lifted by u_lift), as in MapLibre GL
  // JS: u_depth has the depth of the terrain on the screen.
  if (u_lift > 0.0) {
    vec4 d = toClip3D(at, h + u_lift); vec3 n = d.xyz / d.w;
    if (d.w <= 0.0 || n.z * 0.5 + 0.5 > texture(u_depth, n.xy * 0.5 + 0.5).r) inside = false;
  }
  gl_Position = inside ? c : vec4(2.0, 2.0, 2.0, 1.0);
}`, `
uniform float u_dpr; uniform vec4 u_color; in vec4 v_color; in vec4 v_stroke; in vec2 v_off; in float v_r; in vec2 v_sb; out vec4 o;
void main() {
  float d = length(v_off), outer = v_r + v_sb.x;
  // As in MapLibre, the antialiased (or blurred) edge sits inside the radius. It is one pixel of the screen wide (#5543).
  float w = max(v_sb.y * outer, 1.0 / u_dpr);
  float a = smoothstep(0.0, w, outer - d), st = v_sb.x < 0.01 ? 0.0 : smoothstep(-w, 0.0, d - v_r);
  vec4 c = v_color * u_color;
  o = a * mix(vec4(c.rgb * c.a, c.a), vec4(v_stroke.rgb * v_stroke.a, v_stroke.a), st);
}`],

    text: [`uniform vec2 u_view; uniform vec2 u_tex;
layout(location=0) in vec4 a_v; layout(location=1) in vec4 a_color; layout(location=2) in vec4 a_halo; layout(location=3) in vec3 a_params;
out vec2 v_uv; out vec4 v_color; out vec4 v_halo; out vec3 v_params;
void main() { v_uv = a_v.zw / u_tex; v_color = a_color; v_halo = a_halo; v_params = a_params;
  vec2 c = a_v.xy / u_view * 2.0 - 1.0; gl_Position = vec4(c.x, -c.y, 0.0, 1.0); }`, `
// u_pass: 0 draws the fill, 1 the halo, and 2 both (see \`drawLabels\`).
uniform sampler2D u_sdf; uniform int u_pass; in vec2 v_uv; in vec4 v_color; in vec4 v_halo; in vec3 v_params; out vec4 o;
void main() {
  float d = texture(u_sdf, v_uv).r, g = v_params.y, a = v_color.a * smoothstep(0.75 - g, 0.75 + g, d);
  o = u_pass == 1 ? vec4(0.0) : vec4(v_color.rgb * a, a);
  // The halo stops where the glyph starts, as in MapLibre GL JS: the inner cut is the glyph edge, moved out by the blur.
  g = v_params.z; a = v_halo.a * min(smoothstep(v_params.x - g, v_params.x + g, d), 1.0 - smoothstep(0.75, 0.75 + 2.0 * g, d));
  if (u_pass > 0) o += (1.0 - o.a) * vec4(v_halo.rgb * a, a);
}`],

    // The distance field of glyphs that the canvas drew (#1841), into the texture of the glyph atlas: the same field as
    // a distance transform of the coverage on both sides of the edge (Felzenszwalb and Huttenlocher), found here by a
    // search of the pixels nearby, within the place of the glyph on the canvas (v_box). The radius of the field is
    // SDF_RADIUS times the scale of the glyph (v_res, see `Glyph.res`). A pixel 6 or more pixels out, or 2 or more
    // pixels in, each times v_res, has the value 0 or 255, so the search goes no farther. A pixel that is less than half
    // covered looks for the nearest ink in the square of that radius, and the others for the nearest pixel that is not
    // covered. Both searches take two passes, because the squared distance is separable: the program `glyphRow` (ROW)
    // finds both in the row of each pixel, and this program the nearest of the rows above and below (#4563). In SwiftShader
    // the search of the square around each covered pixel cost about 2 ms per glyph at v_res 2, and a test of the box at
    // each read of a pixel took about half the time of the first pass, so each loop keeps inside the box instead (#4558).
    // The coverage is raised to a power (u_cover). For a style without glyphs, MapLibre GL JS draws the glyphs from local
    // fonts too (TinySDF at 48 px), and puts the edge where the coverage to the power 1 / 2.2 is a half: 0.28 pixels out at
    // 48 px. A glyph drawn at 48 px (v_res 2) takes that power, and a glyph drawn at 24 px takes 0.75, which moves the edge
    // by about as much, so that the glyphs have the weight of MapLibre's (#3960). A glyph that stands in for a glyph file
    // keeps the power 1, as the edge of a glyph file is where the coverage is a half.
    glyphSdf: [`uniform vec2 u_size; layout(location=0) in vec4 a_v; layout(location=1) in vec4 a_box; layout(location=2) in float a_res; out vec2 v_src; flat out vec4 v_box; flat out int v_res;
void main() { v_src = a_v.zw; v_box = a_box; v_res = int(a_res); gl_Position = vec4(a_v.xy / u_size * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform sampler2D u_cov; uniform vec2 u_cover; in vec2 v_src; flat in vec4 v_box; flat in int v_res;
#ifdef ROW
out uvec2 h; vec4 o;
#else
uniform highp usampler2D u_row; out vec4 o;
#endif
// (pow of 0 is not 0 on every GPU, and SwiftShader gives each empty pixel a little ink: an empty pixel stays 0. Every q is inside the box.)
float cov(ivec2 q) {
  float a = texelFetch(u_cov, q, 0).a;
  return a > 0.0 ? pow(a, v_res > 1 ? u_cover.y : u_cover.x) : 0.0;
}
void main() {
  ivec2 p = ivec2(floor(v_src)), lo = ivec2(v_box.xy), hi = ivec2(v_box.zw) - 1;
  int R = 6 * v_res, r = 2 * v_res;
  float best = 1e20;
#ifdef ROW
  // The squared distance to the nearest ink in the row (red), and to the nearest pixel that is not covered, up to r pixels away (green).
  float inner = 1e20;
  for (int x = max(-R, lo.x - p.x); x <= min(R, hi.x - p.x); x++) {
    float c = cov(p + ivec2(x, 0)), e = max(0.0, 0.5 - c), f = max(0.0, c - 0.5);
    if (c > 0.0) best = min(best, float(x * x) + e * e);
    if (c < 1.0 && abs(x) <= r) inner = min(inner, float(x * x) + f * f);
  }
  h = uvec2(floatBitsToUint(best), floatBitsToUint(inner));
}
#else
  float a = cov(p);
  bool in_ = a > 0.5;
  int n = in_ ? r : R;
  for (int y = max(-n, lo.y - p.y); y <= min(n, hi.y - p.y); y++) {
    // (Linux WebKit reads 0 for a uint that a bool selects, by ?: or by an index, so the choice is made between the floats: #4975.)
    uvec2 t = texelFetch(u_row, p + ivec2(0, y), 0).rg;
    best = min(best, float(y * y) + (in_ ? uintBitsToFloat(t.g) : uintBitsToFloat(t.r)));
  }
  float dist = in_ ? -sqrt(best) : sqrt(best);
  o = vec4(clamp(floor(255.5 - 255.0 * (dist / float(${SDF_RADIUS} * v_res) + 0.25)), 0.0, 255.0) / 255.0, 0.0, 0.0, 1.0);
}
#endif`],

    // Buildings: roofs and walls with a height in meters and a baked light level.
    extrusion: [`${VS_COMMON} ${TERRAIN_GLSL}
#ifdef WALLS
uniform highp isampler2D u_walls; const vec4 a_roof = vec4(1.0), a_rs = vec4(-1.0, 0.0, 0.0, 0.0);
#else
layout(location=0) in vec2 a_pos; layout(location=5) in vec2 a_h; layout(location=1) in vec4 a_color; layout(location=3) in vec2 a_centroid; layout(location=4) in vec4 a_roof; layout(location=7) in vec4 a_rs; layout(location=12) in vec4 a_color1;
#endif
uniform vec2 u_ct; out vec4 v_color; out float v_side;
// (fill-extrusion-pattern has its own program, extrusionPattern, with PATTERN defined: PAT is 1 there and 0 here.)
#ifdef PATTERN
layout(location=2) in float a_ed; uniform float u_hf; out vec2 v_p;
${PAT_VS}
const float PAT = 1.0;
#else
const float PAT = 0.0;
#endif
uniform vec4 u_roof; uniform float u_rh; uniform vec3 u_hb; uniform vec4 u_color; uniform vec3 u_lightPos; uniform vec3 u_lightGlobe; uniform vec3 u_lightColor; uniform vec3 u_lightAmbient; uniform vec3 u_lightMin; uniform float u_lightIntensity; uniform float u_gradient;
#ifdef AO
uniform vec2 u_ao; out vec3 v_direct; out float v_up;
#endif
void main() {
#ifdef WALLS
  // (Four vertices a wall, with no attribute: the wall is two texels of u_walls, see WALL in tile.ts.)
  int q = gl_VertexID & 3, w = gl_VertexID >> 2; ivec2 at = ivec2((w & 511) * 2, w >> 9);
  bool up = q > 1, right = q == 1 || q == 2;
  ivec4 k = texelFetch(u_walls, at, 0), k2 = texelFetch(u_walls, at + ivec2(1, 0), 0);
  vec4 a_pos = vec4(k.x << 16 >> 16, k.x >> 16, k.y << 16 >> 16, k.y >> 16), a_color = vec4(k2.yyyy >> ivec4(0, 8, 16, 24) & 255) / 255.0, a_color1 = vec4(k2.zzzz >> ivec4(0, 8, 16, 24) & 255) / 255.0;
  vec2 a_h = intBitsToFloat(k.zw), a_centroid = vec2(k2.x << 16 >> 16, k2.x >> 16);
  vec4 a_v = vec4((right ? a_pos.zw : a_pos.xy) * 0.5, up ? a_h.y : a_h.x, 0.0);
#else
  vec4 a_v = vec4(a_pos, a_h);
#endif
#ifdef PATTERN
  // (A building whose image is missing is not drawn.)
  if (!image()) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
#endif
  // The light model of MapLibre. A face is brighter when it looks at the light; a dark color is made brighter by
  // more than a light color. Walls are darker near the ground (the vertical gradient).
#ifdef WALLS
  const bool roof = false; float t = up ? 1.0 : 0.0, other = floor(clamp(up ? a_h.x : a_h.y, 0.0, 60000.0)); vec2 d = a_pos.zw - a_pos.xy; vec3 normal = vec3(d.y, -d.x, 0.0) / length(d);
#else
  bool roof = a_v.w < 0.0; float other = floor(a_v.w / ${WALL_OTHER}.0), rest = a_v.w - other * ${WALL_OTHER}.0, t = rest >= ${WALL_TOP}.0 ? 1.0 : 0.0, angle = rest - t * ${WALL_TOP}.0 - ${Math.PI};
  vec3 normal = roof ? vec3(0.0, 0.0, 1.0) : vec3(cos(angle), sin(angle), 0.0);
#endif
  float base = t > 0.5 ? other : max(a_v.z, 0.0), height = t > 0.5 ? max(a_v.z, 0.0) : other, z = a_v.z;
  // (The height and the base of the layer, when the tile has 1 and 0 for them: see Batch.lift.)
  if (u_hb.x > 0.5) { height = u_hb.y; base = u_hb.z; z = roof || t > 0.5 ? height : base; }
  // fill-extrusion-roof-shape: the roof lies inside fill-extrusion-height. A vertex of a roof, or of the top of a wall
  // under it, is lower than the height by the roof height times (1 - a_rs.x). The roof height is a_rs.y, or
  // fill-extrusion-roof-height of the layer (u_rh) clamped to the height of the building, -1 - a_rs.y (as in the draft
  // of MapLibre GL JS), and the normal of a roof face scales with it.
  if (a_rs.x >= 0.0) { float r = a_rs.y < 0.0 ? min(max(u_rh, 0.0), -1.0 - a_rs.y) : a_rs.y; z -= r * (1.0 - a_rs.x); if (roof) normal = normalize(vec3(a_rs.zw * r, 1.0)); }
#ifdef PATTERN
  // fill-extrusion-pattern: the image lies flat on the roof and runs along the ring on the walls, as in MapLibre,
  // and the light alone sets the shade.
  v_p = patAt(roof ? a_v.xy : vec2(a_ed, max(z, 0.0) * u_hf));
#endif
  // (As in MapLibre, a translucent color is multiplied by its alpha and then drawn solid; only the opacity of the layer shows through.)
  vec4 color = mix(a_color, a_color1, u_ct.xxxy), c = vec4(PAT > 0.5 ? vec3(1.0) : color.rgb * u_color.rgb, color.a * u_color.a);
  // (A building with the opacity 0 is not drawn, as in MapLibre GL JS: its depth would hide the buildings behind it.)
  if (c.a <= 0.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  // fill-extrusion-roof-color: a roof takes the color of a_roof (for each feature, or 1) times u_roof, and keeps the opacity.
  // (u_roof.a is 0 when the layer has no roof color, and a pattern ignores it.)
  if (roof && u_roof.a > 0.5 && PAT < 0.5) c.rgb = a_roof.rgb * u_roof.rgb;
  float value = PAT > 0.5 ? 0.5 : dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 rgb = c.rgb + 0.03 * (1.0 - PAT);
  float lit = clamp(dot(normal, u_lightPos), 0.0, 1.0);
#ifdef SPHERE
  // (Only the globe defines SPHERE: the flat projections of reproject.ts are variants for GLOBE too, and keep the light of Mercator, #5129.)
  // On the globe a face is lit along the sphere, as in MapLibre GL JS: its normal turns with the sphere at the vertex
  // (east, south, up), and u_lightGlobe is the light turned with the sphere at the center of the map. The light mixes
  // with that of Mercator by u_globeness, as the positions do. (MapLibre GL JS keeps the light of Mercator for
  // fill-extrusion-pattern.)
  vec3 sv = toSphere(a_v.xy), sr = normalize(vec3(sv.z, 0.0, -sv.x));
  if (PAT < 0.5) lit = mix(lit, clamp(dot(sv * normal.z - sr * normal.x - cross(sr, sv) * normal.y, u_lightGlobe), 0.0, 1.0), u_globeness);
#endif
  // The ambient light reaches every face, and the light with a direction adds to it.
  float gradient = roof ? 1.0 : (1.0 - u_gradient) + u_gradient * clamp((t + base) * sqrt(height / 150.0), mix(0.7, 0.98, 1.0 - u_lightIntensity), 1.0);
  vec3 direct = lit * (max(1.0 - value + u_lightIntensity, 1.0) - 1.0 + u_lightIntensity) * gradient * u_lightColor;
  v_color = vec4(clamp(rgb * (u_lightAmbient * gradient + direct), u_lightMin, vec3(1.0)), c.a);
  // On 3D terrain the whole polygon stands on the ground at its centroid, and a base of 0 reaches 10 m lower, so that
  // the walls go into a slope (as in MapLibre GL JS). On the globe the sphere hides a point behind it (horizonSide3).
  float h = z + ground(a_centroid / ${EXTENT}.0) - (u_exag != 0.0 && !roof && t < 0.5 && z <= 0.0 ? 10.0 : 0.0);
#ifdef AO
  // The ambient occlusion of the walls: the color without the ambient light, and the height above the ground at this
  // vertex as a part of the radius (u_ao.y).
  v_direct = clamp(rgb * direct, u_lightMin, vec3(1.0));
  v_up = roof ? 1.0 : (h - ground(a_v.xy / ${EXTENT}.0)) / u_ao.y;
#endif
  v_side = horizonSide3(a_v.xy, h);
  gl_Position = toClip3D(a_v.xy, h);
}`, `
in vec4 v_color; in float v_side; out vec4 o;
#ifdef PATTERN
in vec2 v_p; ${PATTERN_GLSL}
#endif
#ifdef AO
uniform vec2 u_ao; in vec3 v_direct; in float v_up;
#endif
// (Buildings are not cut at the edge of the tile, as in MapLibre GL JS. The piece of a building in the buffer of a tile
// overlaps the piece of the next tile, so where the two pieces stand at different heights on 3D terrain (see the centroid
// in tessellateExtrusion), the higher one hides the step. The depth pass and the stencil draw each pixel once.)
// (A flat map has no discard, although it would never apply there: with one in the shader, the GPU of a phone runs the
// shader for hidden pixels too, #5147.)
void main() {
#ifdef GLOBE
  if (v_side < 0.0) discard;
#endif
  vec3 rgb = v_color.rgb;
#ifdef AO
  float low = 1.0 - clamp(v_up, 0.0, 1.0);
  rgb = mix(rgb, v_direct, u_ao.x * low * sqrt(low));
#endif
#ifdef PATTERN
  o = tile(v_p) * vec4(rgb, 1.0) * v_color.a;
#else
  o = vec4(rgb * v_color.a, v_color.a);
#endif
}`],

    raster: [`${VS_COMMON}
layout(location=0) in vec2 a_pos; uniform vec2 u_corners[4]; uniform vec4 u_q; uniform float u_blend; uniform vec3 u_fold; uniform float u_pad; out vec3 v_uvq; out vec2 v_tile; out float v_fold;
// A tile fills its square; an image source's picture is stretched between four given corners instead. For a shape
// that is not a parallelogram the picture must be foreshortened as if seen in perspective: each corner carries a
// weight q, and dividing by the interpolated weight in the fragment shader gives the right texture position.
// (On the globe a_pos is in tile units, on the grid of the globe with rows to the poles; see globeGrid.)
void main() {
#ifdef GLOBE
  vec2 u = unpole(a_pos), ap = clamp(u / ${EXTENT}.0, 0.0, 1.0);
#else
  // On a pitched map a tile reaches u_pad past its edges (its outer texels repeat there), and FS_CLIP_SCREEN gives each pixel
  // of the edge to one of the two tiles: two quads that end at the same edge, each placed by its own matrix, left holes
  // between them (#2470). An image source, and any tile of a map with no pitch, has no pad.
  vec2 ap = a_pos * (1.0 + 2.0 * u_pad) - u_pad;
#endif
  // A point of the picture is the mix of the corners divided by their weights, so that the grid of the globe follows the
  // perspective too: a straight line of the picture stays straight in Mercator, as in MapLibre GL JS.
  // A strongly foreshortened picture is blended toward the bilinear stretch (u_blend, see cornerWeights). The weight is
  // mixed with the constant u_q.x, the weight of the first corner, so that an unblended picture keeps the exact weight q.
  vec4 w = vec4((1.0 - ap.x) * (1.0 - ap.y), ap.x * (1.0 - ap.y), ap.x * ap.y, (1.0 - ap.x) * ap.y), b = w / u_q;
  float q = 1.0 / (b.x + b.y + b.z + b.w), r = mix(q, u_q.x, u_blend);
  v_uvq = vec3(ap * r, r);
  v_tile = mix((b.x * u_corners[0] + b.y * u_corners[1] + b.z * u_corners[2] + b.w * u_corners[3]) * q,
    w.x * u_corners[0] + w.y * u_corners[1] + w.z * u_corners[2] + w.w * u_corners[3], u_blend);
  v_fold = dot(u_fold, vec3(1.0, ap)); // (see foldOf)
#ifdef GLOBE
  // (A point of the rows to the poles past the side of the tile keeps its place and takes the color of the side.)
  gl_Position = toClip(isPole(a_pos) ? vec2(v_tile.x, a_pos.y) : v_tile + u - clamp(u, 0.0, ${EXTENT}.0));
#else
  gl_Position = toClip(v_tile);
#endif
}`, `
uniform sampler2D u_image; uniform vec4 u_clip; uniform mat3 u_screen; uniform vec3 u_adjust; uniform vec2 u_bright; uniform vec3 u_spin; in vec3 v_uvq; in vec2 v_tile; in float v_fold; out vec4 o;
void main() {
  ${FS_CLIP_SCREEN}
  if (v_fold < 0.0) discard;
  vec4 c = texture(u_image, v_uvq.xy / v_uvq.z);
  vec3 rgb = c.a > 0.0 ? c.rgb / c.a : c.rgb;
  rgb = vec3(dot(rgb, u_spin.xyz), dot(rgb, u_spin.zxy), dot(rgb, u_spin.yzx));
  rgb += ((rgb.r + rgb.g + rgb.b) / 3.0 - rgb) * u_adjust.y;
  rgb = (rgb - 0.5) * u_adjust.z + 0.5;
  rgb = mix(vec3(u_bright.x), vec3(u_bright.y), rgb);
  o = vec4(rgb * c.a, c.a) * u_adjust.x;
}`],

    // Turns encoded elevation into slope (dz/dx, dz/dy), so shading can sample it smoothly (see `prepareSlopes`).
    demPrepare: [`layout(location=0) in vec2 a_pos;
void main() { gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform sampler2D u_dem; uniform float u_zoom; uniform float u_world; uniform vec4 u_unpack; uniform vec4 u_known; uniform vec4 u_corners; out vec4 o;
float elev(ivec2 p) {
  vec4 c = texelFetch(u_dem, p, 0) * 255.0;
  c.a = -1.0;
  return dot(c, u_unpack);
}
void main() {
  // (The image has a border of 2 pixels, and the slopes have one of 1 pixel, as in MapLibre GL JS.)
  // At an edge whose neighbor is not there, a pixel has the slope of the nearest one whose heights are all known. (With the height
  // of the edge repeated, the slope there was half of what it is, a pale line. A picture of 3D terrain that is made before the neighbor
  // arrives keeps these slopes: to make it again for each neighbor took a third of the time to load a view.)
  ivec2 p = clamp(ivec2(gl_FragCoord.xy) + 1, ivec2(u_known.xy) + 1, ivec2(u_known.zw) - 1), e = clamp(p, ivec2(3), textureSize(u_dem, 0) - 4);
  if (p.x != e.x && p.y != e.y && u_corners[(p.x < 3 ? 0 : 1) + (p.y < 3 ? 0 : 2)] == 0.0) p = e;
  float a = elev(p + ivec2(-1, -1)), b = elev(p + ivec2(0, -1)), c = elev(p + ivec2(1, -1));
  float d = elev(p + ivec2(-1, 0)), f = elev(p + ivec2(1, 0));
  float g = elev(p + ivec2(-1, 1)), h = elev(p + ivec2(0, 1)), i = elev(p + ivec2(1, 1));
  float factor = u_zoom < 2.0 ? 0.4 : u_zoom < 4.5 ? 0.35 : 0.3;
  float exaggeration = u_zoom < 15.0 ? (u_zoom - 15.0) * factor : 0.0;
  // Elevation differences over 8 pixel widths; the mercator world is 2^25.2562 meters wide.
  vec2 deriv = vec2((c + f + f + i) - (a + d + d + g), (g + h + h + i) - (a + b + b + c)) * float(textureSize(u_dem, 0).x - 4) / pow(2.0, exaggeration + (u_world - u_zoom));
  // Flat ground is stored as 128/255, which 8 bits hold exactly.
  o = clamp(vec4(deriv / 8.0 + 128.0 / 255.0, 1.0, 1.0), 0.0, 1.0);
}`],

    // The icons of a tile that need no place among the labels (see `IconBatch`). The GPU finds the place of each one
    // from its point in the tile, as for circles. `a_v`: the point, and the corner in the texture. `a_d`: the corner
    // from the center of the icon in pixels at size 1, and 1 for a distance-field icon, else -1 - the image's pixel ratio. (The buffer
    // must not depend on the pixel ratio of the map, which can change after the corners are written: #5035.)
    icon: [`${VS_COMMON}${TERRAIN_GLSL}
layout(location=0) in vec4 a_v; layout(location=1) in vec3 a_d; layout(location=2) in float a_angle; layout(location=3) in vec2 a_size; layout(location=4) in float a_alpha;
uniform float u_zt; uniform float u_size; uniform float u_north; uniform float u_turn; uniform float u_persp; uniform float u_dpr; uniform float u_opacity; uniform float u_nearest;
uniform vec2 u_offset; uniform vec2 u_anchor; uniform vec2 u_translate; uniform vec2 u_tex; uniform vec4 u_clip;
out vec2 v_uv; out vec2 v_c; out float v_alpha; out float v_sdf; flat out vec4 v_box; flat out vec2 v_half;
void main() {
  vec4 c = toClip3(a_v.xy, ground(a_v.xy / ${EXTENT}.0));
  float s = mix(a_size.x, a_size.y, u_zt) * u_size, a = u_north + a_angle;
  // (An icon that is aligned with the map takes the direction to the east at its point: see eastAngle in placement.ts, #5495.)
  if (u_turn > 0.0) { vec4 e = toClip3(a_v.xy + vec2(1.0, 0.0), ground(a_v.xy / ${EXTENT}.0)); vec2 d = (e.xy / e.w - c.xy / c.w) * u_view; a += atan(-d.y, d.x); }
  // On a tilted map or the globe, far icons are smaller and near icons are larger, by half of what the perspective does (as for labels).
  if (u_persp > 0.0) s *= min(4.0, 0.5 + 0.5 * u_persp / c.w);
  // (icon-offset and the shift of icon-anchor turn with the icon, as in placeLabels.)
  mat2 turn = mat2(cos(a), sin(a), -sin(a), cos(a));
  vec2 ext = abs(a_d.xy) * s, centre = (c.xy / c.w * vec2(0.5, -0.5) + 0.5) * u_view + turn * (u_offset + u_anchor * abs(a_d.xy) * 2.0) * s + u_translate;
  // An upright icon that reads single texels is put on whole device pixels, so that it is as sharp as its image. An icon
  // that the filter reads (it is scaled, turned or tilted, or the image's pixel ratio is not the map's) is drawn where it
  // falls, as in MapLibre GL JS (see \`iconQuads\`; #4078, #3968). A distance field is drawn where it falls too (#4148).
  // (z: 1 for a distance field, 0 for an image with the pixel ratio of the map, else -1.)
  float ratio = -1.0 - a_d.z, z = a_d.z > 0.5 ? 1.0 : abs(ratio - u_dpr) < 0.001 ? 0.0 : -1.0;
  if (a == 0.0 && u_nearest == 1.0 && z == 0.0) { vec2 corner = centre - ext; centre += floor(corner * u_dpr + 0.5) / u_dpr - corner; }
  // An icon that the filter reads has a border of one transparent texel, as in \`iconQuads\` (#5035), but not with u_nearest 2 (see \`iconNearest\`).
  vec2 side = sign(a_d.xy), size = floor(abs(a_d.xy) * 2.0 * ratio + 0.5), edge = z > 0.5 || u_nearest > 0.5 && z > -0.5 ? vec2(0.0) : side;
  // The bounds that the texture coordinates are held in, half a texel inside the image, and the place from its center for the fade into the border.
  vec2 lo = a_v.zw - max(side, 0.0) * size;
  v_box = vec4(lo + 0.5, lo + size - 0.5) / u_tex.xyxy; v_half = size * 0.5 + 0.5; v_c = side * size * 0.5 + edge;
  vec2 p = centre + turn * (a_d.xy + edge / ratio) * s;
  v_uv = (a_v.zw + edge) / u_tex; v_alpha = clamp(a_alpha * u_opacity, 0.0, 1.0); v_sdf = z;
  bool inside = a_v.x >= u_clip.x && a_v.y >= u_clip.y && a_v.x < u_clip.z && a_v.y < u_clip.w;
  gl_Position = inside && c.w > 0.0 && shown(c) ? vec4((p / u_view * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`, `
uniform sampler2D u_img; uniform vec4 u_color; uniform vec2 u_tex; uniform float u_nearest; in vec2 v_uv; in vec2 v_c; in float v_alpha; in float v_sdf; flat in vec4 v_box; flat in vec2 v_half; out vec4 o;
void main() {
  vec4 t = texture(u_img, v_uv); float fade = 1.0;
  // An unscaled, unturned icon on a still, flat map reads single texels, as MapLibre GL JS does. On the globe (u_nearest 2) it is filtered without the border. v_sdf is -1 for an image whose pixel ratio is not the map's.
  if (v_sdf < 0.5) { if (u_nearest > 0.5 && v_sdf > -0.5) { if (u_nearest < 1.5) t = texelFetch(u_img, ivec2(floor(v_uv * u_tex)), 0); } else { vec2 k = clamp(v_half - abs(v_c), 0.0, 1.0); fade = k.x * k.y; t = texture(u_img, clamp(v_uv, v_box.xy, v_box.zw)); } o = t * fade * v_alpha; return; }
  float g = max(fwidth(t.a) * 0.7, 0.01), a = smoothstep(0.75 - g, 0.75 + g, t.a) * u_color.a * v_alpha;
  o = vec4(u_color.rgb * a, a);
}`],

    // Icons. A color with alpha >= 0 marks a distance-field icon, drawn in that color with an edge that stays sharp.
    sprite: [`uniform vec2 u_view; uniform vec2 u_tex; layout(location=0) in vec4 a_v; layout(location=1) in float a_alpha; layout(location=2) in vec4 a_color; layout(location=3) in float a_w;
out vec2 v_uv; out float v_alpha; flat out vec4 v_color;
// (a_w is the distance of an icon on the ground of the globe from the camera, so that its picture is drawn in perspective; else 1.)
void main() { v_uv = a_v.zw / u_tex; v_alpha = a_alpha; v_color = a_color; vec2 c = a_v.xy / u_view * 2.0 - 1.0; gl_Position = vec4(c.x, -c.y, 0.0, 1.0) * a_w; }`, `
uniform sampler2D u_img; uniform vec2 u_tex; in vec2 v_uv; in float v_alpha; flat in vec4 v_color; out vec4 o;
// The image whose corner in the sheet is lo and whose size is wh (width * 4096 + height), with a transparent border of
// one texel around it, as the padding of MapLibre GL JS's atlas: the filter fades the edge into it and does not read the next image of a sprite sheet.
// (fade is the share of the image in the sample, and the result is the sample of the image alone, which the caller multiplies by fade.)
vec4 bordered(vec2 lo, float wh, out float fade) { vec2 size = vec2(floor(wh / 4096.0), mod(wh, 4096.0)), p = v_uv * u_tex - lo, k = clamp(min(p, size - p) + 0.5, 0.0, 1.0); fade = k.x * k.y; return texture(u_img, clamp(v_uv, (lo + 0.5) / u_tex, (lo + size - 0.5) / u_tex)); }
void main() {
  vec4 t = texture(u_img, v_uv), c = v_color; float fade = 1.0;
  // The half width of the edge, in units of the field: about one device pixel (fwidth).
  float e = max(fwidth(t.a) * 0.7, 0.01);
  // A color alpha below -9.5 marks a distance-field icon that icon-text-fit stretches, whose quad has the border (see
  // iconQuads): red holds the color (r * 65536 + g * 256 + b, of 0 to 255), green the corner's x, blue its y plus 4096
  // times the icon-size in hundredths of a device pixel, and the alpha -10 - wh. Its edge has the width of MapLibre GL JS
  // in units of the field, 0.105 / (icon-size * the ratio of device pixels), which the stretch does not narrow.
  if (c.a < -9.5) { e = 10.5 / floor(c.b / 4096.0); t = bordered(vec2(c.g, mod(c.b, 4096.0)), -10.0 - c.a, fade); c = vec4(floor(c.r / 65536.0), mod(floor(c.r / 256.0), 256.0), mod(c.r, 256.0), 255.0) / 255.0; }
  // A color alpha of -3 marks an image inside text (see iconQuads): its color holds the corner of its place in the sheet and its size (width * 4096 + height).
  // A color alpha of -4 marks an image whose quad has the border: an icon on the ground of the globe (see groundBorder),
  // an icon that icon-text-fit stretches and a plain icon that the filter reads (see iconQuads).
  else if (c.a < -3.5) { o = bordered(c.rg, c.b, fade) * fade * fract(v_alpha) / 0.999; return; }
  // The texture coordinates stay inside the image by half a texel, as the padding of 1 px of MapLibre GL JS does, so that the filter never reads the next image.
  if (c.a < -2.5) { vec2 lo = c.rg + 0.5, size = vec2(floor(c.b / 4096.0), mod(c.b, 4096.0)); o = texture(u_img, clamp(v_uv, lo / u_tex, (lo + size - 1.0) / u_tex)) * fract(v_alpha) / 0.999; return; }
  // A color alpha of -2 (rather than -1) asks for single texels (see iconNearest).
  if (c.a < 0.0) { if (c.a < -1.5) t = texelFetch(u_img, ivec2(floor(v_uv * u_tex)), 0); o = t * fract(v_alpha) / 0.999; return; }
  // The whole part of the alpha value is the blur (above 100) and the reach (below 100) of a halo, in hundredths of
  // the distance field; the rest is the opacity.
  float w = floor(v_alpha), reach = mod(w, 100.0) / 100.0, alpha = fract(v_alpha) / 0.999, edge = 0.75 - reach;
  float g = e + floor(w / 100.0) / 100.0, d = t.a * fade, a = smoothstep(edge - g, edge + g, d);
  // A halo (w > 0) stops where the icon starts, as in MapLibre GL JS: the inner cut is the edge of the icon, moved out by the blur.
  if (w > 0.0) a = min(a, 1.0 - smoothstep(0.75, 0.75 + 2.0 * g, d));
  a *= c.a * alpha;
  o = vec4(c.rgb * a, a);
}`],
};

/** The programs that draw the buildings. */
type ExtrusionProgram = 'extrusion' | 'extrusionWalls' | 'extrusionPattern';
/**
 * The name of a program: a built-in one, `terrain`, which the part for elevation data adds (see terrain.ts), `halo`,
 * the atmosphere of the globe, which the renderer adds from the part of the globe (see `linkGlobe`), `space` and `stars`,
 * the space around it, which it adds from the part `space` (see space.ts), `sky` and `fog` of the part `sky` (see sky.ts), or one of the layer types that the part `layers` adds (see layers-more.ts).
 */
type ProgramName = keyof typeof BUILTIN | 'glyphRow' | 'lineStep' | 'linePattern' | 'patternOne' | 'extrusionPattern' | 'extrusionWalls' | `${ExtrusionProgram}Ao` | 'sphere' | 'sky' | 'fog' | 'terrain' | 'halo' | 'space' | 'stars' | 'heat' | 'heatColor' | 'hillshade' | 'color-relief' | 'debug';
/**
 * The second order of a frame on the globe (see `groundFrame` in placement.ts) at the point (u, v) of a symbol: for
 * x on the screen with k = 0, for y with k = 1. Without it (Mercator, a frame of four numbers, no frame) it is 0.
 */
const second = (q: number[] | undefined, k: number, u: number, v: number) => q && q.length > 4 ? q[4 + k] * u * u + q[6 + k] * u * v + q[8 + k] * v * v : 0;
/** The shaders of each program. The part for elevation data adds the program `terrain` when it loads (#1849), the globe adds `halo`, and the part `layers` adds the programs of its layer types (#2215). */
/** The built-in programs that each type of layer draws with first (see `linkNew`). */
const PROGRAMS_OF: Record<string, ProgramName[]> = {background: ['fill'], fill: ['fill', 'edge'], line: ['line'], symbol: ['text', 'glyphRow', 'glyphSdf', 'sprite'], circle: ['circle'], 'fill-extrusion': ['extrusion', 'extrusionWalls'], raster: ['raster']};
// (A copy, so that `BUILTIN` keeps only the built-in programs: `linkNew` tells by it which programs a part has added; #4175.)
export const SHADERS: Partial<Record<ProgramName, string[]>> & typeof BUILTIN = {...BUILTIN};
// A line with a `step` gradient has a program of its own, which is linked at its first use and not with the others:
// SwiftShader (WebGL without a GPU) spends the time of the search of the stops on each pixel of every line, even where
// a branch skips it. In the line program that made a quad of 1000 x 700 pixels 35% slower to draw (#1808).
SHADERS.lineStep = [SHADERS.line[0], '#define STEPS\n' + SHADERS.line[1]];
// (The first pass of the distance field of the glyphs that the canvas drew: see `glyphSdf`. It draws at the place of each glyph on the
// canvas. It links with the programs of the symbol layers, see `PROGRAMS_OF`, or at its first use.)
SHADERS.glyphRow = [SHADERS.glyphSdf[0].replace('a_v.xy', 'a_v.zw'), '#define ROW\n' + SHADERS.glyphSdf[1]];
// (A line layer with a line-pattern has its own program, so that a plain line does not pay for the pattern in software GL.)
SHADERS.linePattern = ['#define PATTERN\n' + SHADERS.line[0], '#define PATTERN\n' + SHADERS.line[1]];
// (The same for fill-extrusion-pattern: the table of the images of `PAT_VS` made the first draw of every building layer
// later in software GL, where the shader compiles at its first draw.)
// (A fill or a background whose pattern does not depend on the feature has a table of one image in uniforms: see `PATTERN_GLSL`.)
SHADERS.patternOne = ['#define ONE\n' + SHADERS.pattern[0], '#define ONE\n' + SHADERS.pattern[1]];
// (The walls of buildings without a pattern, a roof shape or rounded corners come from a texture, a quarter of the memory of vertices; #5038.
// Instances were slower: WebGL has no first instance, and on an Apple M4 each range of cells then cost more than its draw.)
SHADERS.extrusionWalls = ['#define WALLS\n' + SHADERS.extrusion[0], SHADERS.extrusion[1]];
SHADERS.extrusionPattern = ['#define PATTERN\n' + SHADERS.extrusion[0], '#define PATTERN\n' + SHADERS.extrusion[1]];
// (A layer with ambient occlusion on its walls has programs of its own, so that other buildings do not pay for it.)
for (const n of ['extrusion', 'extrusionWalls', 'extrusionPattern'] as const) SHADERS[`${n}Ao`] = SHADERS[n]!.map(s => '#define AO\n' + s);
// (The depth of the sphere of the globe for the '3d' custom layers, at the depth of the buildings: see `sphereDepth`.)
SHADERS.sphere = [`${VS_COMMON}
layout(location=0) in vec2 a_pos; uniform float u_sink; void main() { gl_Position = toClip3D(a_pos, -u_sink); }`, `out vec4 o; void main() { o = vec4(0.0); }`];

/** `u` is empty until the program is first used: see `link`. */
/**
 * The five sides of the view for `hidden`, from the matrix `m` that takes tile units to clip space: for each side, the
 * numbers a, b, c, d of a function a x + b y + c z + d that is negative where a point is past that side (left, right,
 * below, above, and behind the camera). `gx` and `gy` widen the view by a few pixels, for the rounding of the numbers.
 */
export function sidesOf(m: ArrayLike<number>, gx: number, gy: number, out: Float64Array) {
    for (let i = 0; i < 4; i++) {
        const w = m[i * 4 + 3], x = m[i * 4], y = m[i * 4 + 1];
        out[i] = x + gx * w; out[4 + i] = gx * w - x; out[8 + i] = y + gy * w; out[12 + i] = gy * w - y; out[16 + i] = w;
    }
}
/**
 * Whether a box in tile units (x0, y0 to x1, y1 on the ground, and up to the height `top`) is outside the view: all of
 * the box is past one of the `sides`. (The largest value of a side's function on the box is at one of its corners.)
 */
export function hidden(sides: Float64Array, x0: number, y0: number, x1: number, y1: number, top: number): boolean {
    for (let i = 0; i < 20; i += 4) {
        const a = sides[i], b = sides[i + 1], c = sides[i + 2];
        if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + (c > 0 ? c * top : 0) + sides[i + 3] < 0) return true;
    }
    return false;
}
/** Two ranges of indices that are this near each other are one draw call: the indices between them cost less than a call. */
const CELL_GAP = 1536;
/**
 * The ranges of the indices of a batch that are in the view, from its cells (`cellsOf` in tile.ts): the first index and
 * the end of each range. `sides` is the view in the units of the tile (`sidesOf`); `reach` is how far the program moves
 * a vertex on the ground, in tile units (the width of a line); `top` is the height of the batch when the layer gives
 * it (`Batch.lift`), and else each cell has its own.
 */
export function cellRanges(cells: Float32Array, sides: Float64Array, reach = 0, top?: number): readonly number[] {
    // (A batch with no cell in the view gets the one empty list: most batches of a frame are outside it, #3380.)
    let r: number[] | undefined;
    for (let i = CELL_HEAD; i < cells.length; i += CELL) {
        if (hidden(sides, cells[i + 2] - reach, cells[i + 3] - reach, cells[i + 4] + reach, cells[i + 5] + reach, top ?? cells[i + 6])) continue;
        if (r && cells[i] - r[r.length - 1] <= CELL_GAP) r[r.length - 1] = cells[i] + cells[i + 1]; else (r ??= []).push(cells[i], cells[i] + cells[i + 1]);
    }
    return r ?? NO_RANGES;
}
const NO_RANGES: readonly number[] = [];
/**
 * How far the line program moves a vertex from its place on the line, in pixels, at most: half the width (with the
 * gap, and the soft edge) along the longest direction of a vertex (the first number of `cells`), and three times the
 * offset along it. (`line-blur` fades the line inside this width.)
 */
export const lineReach = (cells: Float32Array, width: number, gap: number, offset: number) => cells[0] * ((gap > 0 ? gap / 2 + width : width / 2) + 1 + 3 * Math.abs(offset)) + 2;

/** The matrix of a tile moved by (tx, ty) pixels along the axes of the map (`*-translate`; see `mapTranslate`). */
const moveTile = (it: RenderItem<GLTile>, tx: number, ty: number) => {
    if (!tx && !ty) return it.matrix4;
    const m = Float32Array.from(it.matrix4), x = tx / it.scale, y = ty / it.scale;
    for (let i = 0; i < 4; i++) m[12 + i] += m[i] * x + m[4 + i] * y;
    return m;
};
/**
 * On the globe the shaders take the point on the sphere from the tile position, so a translated tile (see `moveTile`) is
 * moved there too, by the same tile units (MapLibre GL JS adds the translation to the position before projectTile).
 */
const shiftBy = (it: RenderItem<GLTile>, tx: number, ty: number) => tx || ty ? [tx / it.scale, ty / it.scale] : undefined;
/** The batch `k` of the layer `id` in the tile of `it` (see `patternKey`; `key1` is the key of the batch 1). */
const nthBatch = (it: RenderItem<GLTile>, id: string, key1: string, k: number): GLBuffers | undefined => it.tile.batches[k ? k === 1 ? key1 : patternKey(id, k) : id];

/**
 * A uniform of a program of the renderer, with the value that it has. (A program keeps the values of its uniforms, and most
 * layers of a style draw with the same few programs, so half of the calls of a frame set what was set already.) Only `set`,
 * `setAll`, `setInt` and `setScreen` may set such a uniform: the type says that it can be missing, so that a direct call does not compile.
 */
interface Uniform extends WebGLUniformLocation { x?: number; y?: number; z?: number; w?: number; m?: ArrayLike<number> }
export type Uniforms = Record<string, Uniform | undefined>;
interface Program { prog: WebGLProgram; u: Uniforms; shaders?: WebGLShader[]; /** The globe variant: the frame whose globe it has. */ frame?: number }
/** The programs that have a globe variant (see `GLOBE_GLSL`). */
const GLOBE_PROGRAMS = new Set(['grid', 'sphere', 'fog', 'fill', 'pattern', 'patternOne', 'edge', 'line', 'lineStep', 'linePattern', 'circle', 'heat', 'raster', 'hillshade', 'color-relief', 'icon', 'extrusion', 'extrusionPattern', 'extrusionWalls', 'extrusionAo', 'extrusionPatternAo', 'extrusionWallsAo', 'terrain']);
/** The intensity and the radius of the ambient occlusion on the walls of a layer, or null when it draws none. */
const wallOcclusion = (L: CompiledLayer, zoom: number): [number, number] | null => {
    if (L.type !== 'fill-extrusion') return null;
    const a = L.p.occlusion.eval(zoom), r = L.p.occlusionRadius.eval(zoom);
    return a > 0 && r > 0 ? [a, r] : null;
};
/** Floats for one corner of an icon: see `a_v` and `a_d` of the `icon` program. */
const ICON_VERTEX = 7;
/** The most draw calls of a circle layer with a `circle-sort-key` (see `circleOrder`). */
const MAX_STEPS = 1024;
/** Buildings whose walls can be this many meters apart and look like one to the depth buffer are drawn in two passes (see `coarse`). */
const COARSE = 0.25;
interface IconBuffers {
    src: IconBatch; vao: WebGLVertexArrayObject; vertices: WebGLBuffer; index: WebGLBuffer; bufs: WebGLBuffer[];
    /** How many indices are for images that were added at runtime, and how many for images of the sprite of the style. They are in that order. */
    counts: [number, number];
    /** An image of an icon was not there when the vertices were made. */
    waits?: boolean;
    /** For each icon: 1 for an image added at runtime, 2 for an image of the sprite, 0 for none. */
    group?: Uint8Array;
    /** The angle of the map for which the indices are sorted from the top of the screen down (`symbol-z-order`), or NaN for the order of the source. */
    angle: number;
    /** The angle of the map in the last frame that drew these icons, and whether no frame has drawn them yet. */
    seen?: number; fresh?: boolean;
}
interface GLBuffers {
    /** The walls of buildings (see `WALL` in tile.ts), which have no attributes: `count` is six indices for each wall, as in the cells. */ wall?: WebGLTexture;
    type: GLBatch['type']; vao: WebGLVertexArrayObject; count: number; /** UNSIGNED_SHORT or UNSIGNED_INT. */ indexType: number; color: boolean; /** A fill with a buffer of `Batch.opacity`. */ opacity?: boolean; scalar: boolean; /** A circle with a buffer of the stroke color (1) or of the stroke width and blur (2) for each feature, an extrusion with a buffer of `Batch.roof` (1). */ stroke?: number; bufs: WebGLBuffer[];
    edgeVao?: WebGLVertexArrayObject; edgeCount?: number; /** The edges have the outline color of each feature (`Batch.edge`). */ edge?: boolean; /** See `Batch.pats`. */ pats?: string[]; /** See `Batch.dash`. */ dash?: number[]; /** See `Batch.round`. */ round?: boolean; /** A line whose vertices have no distance along the line (see `LINE_THIN`). */ thin?: boolean; /** See `Batch.lift`. */ lift?: boolean;
    /** A heatmap on a globe below zoom 6: each point is a grid of corners in sevenths (see `tessellate`). A fill that was cut for the globe: the count with the strip past the sides of its tile (see `GLBatch`). */ grid?: boolean | number;
    /** See `cellsOf` in tile.ts. */ cells?: Float32Array;
    /** See `runs` of a circle batch in tile.ts. */ runs?: number[];
    /** See `TOPS` in tile.ts. */ tops?: Float32Array;
}
/**
 * A tile with nothing to draw. The batches, the labels and the icons of a tile are found by the id of their layer, which
 * a style gives: their objects have no prototype, so that "constructor" or "__proto__" is an id like any other (#3577).
 */
export const emptyTile = (): GLTile => ({labels: Object.create(null), batches: Object.create(null)});
export interface GLTile {
    /** Distinguishes this tile's contents from any other's, including an earlier build of the same tile. */
    uid?: number;
    labels: Record<string, LabelSrc[]>; batches: Record<string, GLBuffers>;
    /** The icons that are drawn from buffers of the tile, by layer (see `IconBatch`). */
    icons?: Record<string, IconBuffers>;
    /** The zoom that the sizes of the tile were found at (see `TileIR`). */
    z?: number;
    /** See `TileIR.cut`. */
    cut?: true;
    /** Raster tiles: the image. Elevation tiles: slopes derived from it. */
    tex?: WebGLTexture;
    /** Raster tiles of a tile source: `tex` has mipmaps, and is filtered anisotropically on a pitched map (see `Transform.aniso`). */
    mip?: boolean;
    /** Latitude of the tile's top and bottom edges, for hillshade. */
    lat?: [number, number];
    /** Elevation tiles: the encoded heights as downloaded, their size in pixels and how to decode them. */
    raw?: WebGLTexture; rawSize?: number; unpack?: number[]; /** The elevation image is square, so neighbor tiles can fill its border (see `backfillDem`). */ square?: boolean;
    /** Elevation tiles: the zoom of the tile and the size of `tex`, whose slopes `prepareSlopes` computes. */
    slopes?: [number, number, number]; /** 2: all slopes are to be computed, 1: only those at the edges. */ flat?: number; /** The first and the last column and row of `raw` with heights of this tile or of a neighbor (x0, y0, x1, y1), and 1 for each corner that a neighbor filled (top left, top right, and the bottom ones). */ known?: number[]; corners?: number[];
}

/** The part of an elevation tile that lies under some other tile. */
export interface DemRef { tex: WebGLTexture; rect: [number, number, number, number]; unpack: number[] }
/** One tile of the 3D ground: where it is, the flat map view drawn onto it, and the heights that shape it. */
export interface TerrainTile {
    id: TileID; key: string; matrix: Float32Array;
    /** The size of the picture in pixels while the camera moves: 1024, or 2048 where MapLibre GL JS draws the tile with more detail (see `terrainTiles`). */
    base: number;
    /** The size of the picture in pixels when the camera is still: `base`, or larger between whole zooms on a screen of pixel ratio 2 or more (see `pictureSize`). */
    size: number;
    /** A straight-down view of exactly this tile, and what each source contributes to it. */
    view: Transform; items: Map<string, RenderItem<GLTile>[]>;
    /** Changes whenever the picture on this tile would. */
    signature: string;
    /** The part of `signature` from the sources that also have labels (see `updateDrapes`): empty while none of their tiles is there. */
    labels: string;
    /** The direction of the light in the picture (a step of the map's bearing), for relief that is lit from the viewer's side. */
    light: number;
    /** For each source with a layer that fill-translate or line-translate moves: this tile and its neighbors. */
    around: Map<string, RenderItem<GLTile>[]>;
    /** The zoom (and the bearing, with the anchor viewport) that the translation in the picture depends on; empty without one. */
    shift: string;
    /** Whether everything the picture needs has loaded; a finished picture is not replaced by a partial one. */
    complete: boolean;
    /**
     * Ground heights in meters at the corners of a 128 x 128 grid over the tile (129 x 129 values, row by row), and a
     * number that changes when they do. They come from data shared between tiles, so neighbors agree along their edges.
     */
    heights: Float32Array; heightsVersion: number;
    dem: DemRef | null;
}

export interface Scene {
    /** Experimental (#1870): the points that are drawn one by one, by source: the place in Mercator units of the world, and the feature. */
    live?: Map<string, {x: number; y: number; /** The height in meters, for a source with `heightMode`. */ z: number; f: Feature}[]>;
    /** Experimental (#1870): the code of the animations, which loads on demand (animate.ts), when there are live points. */
    anim?: typeof import('./animate.ts');
    tr: Transform;
    layers: CompiledLayer[];
    items: Map<string, RenderItem<GLTile>[]>;
    /** The tiles of the view on which `drawGrid` draws the grid of `loadingGrid` where no source has a tile. */
    gridTiles?: TileID[];
    labels: Placed[];
    atlas: GlyphAtlas;
    /** The time of the frame (`performance.now()`, or the time of `setNow` of the compat entry): raster tiles fade in on it (#3513). */
    clock: number;
    /** The code of the layer types heatmap, hillshade and color-relief, which loads on demand (layers-more.ts). */
    layerCode?: typeof import('./layers-more.ts');
    /** The code of space around the globe and above the horizon of Mercator, which loads on demand (space.ts). */
    spaceCode?: typeof import('../geo/space.ts');
    /** The code of the sky and of the fog, which loads on demand (sky.ts). */
    skyCode?: typeof import('./sky.ts');
    /** The part `sky` still loads, and the sky or the fog shows in this view. */
    skyWaits?: boolean;
    /** 3D terrain: the ground tiles to draw, and a lookup of the heights under any tile (for buildings). */
    terrain?: {exaggeration: number; tiles: TerrainTile[]; dem(id: TileID): DemRef | null; /** The code of 3D terrain, which loads on demand (terrain.ts). */ code: typeof import('./terrain.ts'); /** No skirts (`terrainSkirtLength: "none"` of the compat entry). */ noSkirt?: boolean};
    /** The light on buildings. */
    light?: Light;
    /** The sky above the horizon, and the fog on the ground. */
    sky?: Sky;
    /** True while the camera moves. */
    moving?: boolean;
    /**
     * True while the camera moves, a follow of a live point included: images, labels and raster tiles are drawn at fractions
     * of a pixel then, and at whole pixels at rest. (`moving` leaves out the follow, so that 3D terrain does not keep a map that
     * follows a point from `idle`; #4565.)
     */
    glide?: boolean;
    /** Looks up a sprite or runtime image by name, for patterns. */
    icon?: IconOf;
    /**
     * The globe (#463), when the projection draws one at this zoom: the matrix from the unit sphere to clip space, the
     * plane of the horizon, how much of a globe (1) or of Mercator (0) is drawn, the cosine of the latitude of the
     * center, and `near` and `local` of `GlobeFrame` (globe.ts). With `center`, `m` and `horizon` are those of `local`.
     */
    globe?: {m: Float32Array; horizon: number[]; cam: number[]; rays: number[]; t: number; cosLat: number; near: number; center?: {at: number[]; o: number[]; x: number; y: number}};
}

/**
 * The values of the `sky` of a style at a zoom, with the defaults of the specification: the colors (RGBA, not
 * premultiplied) and the blends. Fog has an opacity of 0 below a pitch of 60 that rises to 1 at 70, as in MapLibre GL JS.
 */
/** Whether the light of the style turns with the map (`anchor` is `map`) at a zoom. `anchor` can be a zoom expression (#1699). */
export const lightOnMap = (light: {anchor?: unknown}, zoom: number) => compileProp(light.anchor, 'string', 'viewport').eval(zoom) === 'map';

export function skyValues(sky: Sky, zoom: number, pitch: number) {
    const at = (k: keyof Sky, kind: 'number' | 'color', def: unknown) => compileProp(sky[k], kind, def).eval(zoom) as any;
    return {sky: at('sky-color', 'color', '#88c6fc') as number[], horizon: at('horizon-color', 'color', '#ffffff') as number[], fog: at('fog-color', 'color', '#ffffff') as number[],
        skyBlend: at('sky-horizon-blend', 'number', 0.8) as number, horizonFog: at('horizon-fog-blend', 'number', 0.8) as number, ground: at('fog-ground-blend', 'number', 0.5) as number, atmosphere: at('atmosphere-blend', 'number', 0.8) as number,
        space: at('space-color', 'color', 'rgba(0,0,0,0)') as number[], stars: clamp(at('star-intensity', 'number', 0), 0, 1) as number,
        // (Without its own value, the Milky Way takes half of star-intensity: a style with stars gets a faint one, #4108.)
        milkyWay: clamp(sky['milky-way-intensity'] == null ? at('star-intensity', 'number', 0) / 2 : at('milky-way-intensity', 'number', 0), 0, 1) as number,
        opacity: Math.min(1, Math.max(0, (pitch - 60) / 10))};
}

/** The functions that `drawHalo` of globe.ts reads the style with: globe.ts does not import them, because the page loads it without the engine (#4839). */
export const HALO_STYLE = {skyValues, lightOnMap, compileProp};
export type HaloStyle = typeof HALO_STYLE;

export const SPRITE_ATLAS = 2048;
// How the light's direction maps to tile coordinates (y points south) and turns with the bearing.
const LIGHT_X = -1, LIGHT_Y = -1, LIGHT_TURN = 1;

type IconOf = (name: string) => {x: number; y: number; width: number; height: number; pixelRatio: number; custom?: boolean; sdf?: boolean} | undefined;

/** How long a slot at rest is blank before the grid of `loadingGrid` shows on it, and how long the grid fades in, in milliseconds (the owner, 2026-12-11, #4297). */
const GRID_WAIT = 250, GRID_FADE = 150;

export class GLRenderer {
    gl: WebGL2RenderingContext;
    /** The projection of the map, which the slopes of the elevation tiles take (the engine sets it). */
    proj: Proj = MERCATOR;
    /** Empty until the first program is used: see `ready`. */
    private programs: Partial<Record<ProgramName, Program>> = {};
    /** The globe variants of the programs, linked once the code of the globe has loaded (see `linkGlobe`) or at their first use. A map whose style never has the globe never links them. */
    private globePrograms: Partial<Record<ProgramName, Program>> = {};
    /** Whether the browser links programs in the background (KHR_parallel_shader_compile). */
    private parallel: boolean;
    /**
     * Called with `true` before each wait for the link of a program in a browser that does not link in the background
     * (Firefox), and with `false` after it: see `waiting` of the engine (#4931).
     */
    onWait?: (on: boolean) => void;
    /** The layers whose programs `linkNew` has started, and whether those have linked, so that the others start. */
    private linkedFor?: Scene['layers'];
    private linkedAll = false;
    /** The globe of the frame that is being drawn, if any (see `Scene.globe`). */
    private globe?: Scene['globe'];
    /** While the picture of a ground tile is drawn: its `around` (see TerrainTile), and its tile. */
    private around?: TerrainTile['around'];
    private groundTile?: TileID;
    /** The part of the globe (globe.ts), once `linkGlobe` has run: the renderer takes the code of its shaders from it. */
    private globeCode?: typeof import('../geo/globe.ts');
    /** The debug drawing of the compat entry, once a map has turned it on (debug-draw.ts, which loads on demand). */
    debug?: import('./debug-draw.ts').Debug;
    /** `loadingGrid` (#3945): the color of the grid on the tile slots that have nothing to draw (straight RGBA), `true` for a color from the background of the style, or `false` when it is off. */
    loadGrid: number[] | boolean = false;
    /** The blank slots of the grid, each with the time since which it is blank (`-Infinity`: it became blank while the view moved). */
    private gridSince = new Map<string, number>();
    /** When the grid needs the next frame (`performance.now()`), or Infinity. The map can be idle meanwhile. */
    gridNext = Infinity;
    /** A tile in 16 by 16 squares of two triangles, in tile units, for the grid (see `drawGrid`): the squares follow the globe. */
    private gridVao?: WebGLVertexArrayObject;
    /** The grid that raster, hillshade and background tiles are drawn on with the globe, in tile units: see `globeGrid`. */
    private globeMesh?: {vao: WebGLVertexArrayObject; main: number; side: number; pole: number};
    private quad: WebGLVertexArrayObject;
    /** The grid of an image source that is not convex, in Mercator: see `drawSheet`. */
    private sheet?: WebGLVertexArrayObject;
    private textVao: WebGLVertexArrayObject;
    private textBuf: WebGLBuffer;
    private spriteVao: WebGLVertexArrayObject;
    private spriteBuf: WebGLBuffer;
    private sdfTex: WebGLTexture;
    private sdfVersion = -1;
    /** The resets and the height of the glyph atlas that the texture has (see `glyphs`). */
    private sdfResets = -1;
    private sdfHeight = 0;
    /** The canvas of the glyph atlas as a texture, and the quads that take its glyphs into the atlas. */
    private coverageTex?: WebGLTexture;
    private coverageSize = [0, 0];
    /** For each pixel of the canvas, the distance to the nearest ink in its row, as a float (the first pass of `glyphSdf`). */
    private rowTex?: WebGLTexture;
    private sdfVao?: WebGLVertexArrayObject;
    private sdfBuf?: WebGLBuffer;
    private spriteTex: WebGLTexture;
    private spriteSized = false;
    /** The width and height of the texture of the images that are added at runtime. */
    private spriteSize = 256;
    /** The table of the images of a batch of a pattern (see `patTable`): a rectangle and a size for each image. */
    private patRects = new Float32Array(MAX_IMAGES * 4);
    private patSizes = new Float32Array(MAX_IMAGES * 4);
    private iconTex: WebGLTexture;
    private iconSize: [number, number] = [1, 1];
    /** (`filter`: the filter of both sizes; LINEAR when not given.) */
    private newTexture: (filter?: number) => WebGLTexture;
    private fbo: WebGLFramebuffer;
    private dpr = 1;
    /** The largest anisotropy of a texture filter (EXT_texture_filter_anisotropic), or 0 without the extension. */
    private aniso: number;
    /** The longest side of a texture (MAX_TEXTURE_SIZE): a longer image is refused before it is sent to the GPU (#4068). */
    readonly maxTexture: number;

    /**
     * With antialiasing the canvas keeps its picture between frames (`preserveDrawingBuffer`), and each frame clears
     * color, depth and stencil itself. Otherwise the browser clears the multisampled buffer at the first draw call of a
     * frame, also at one into a texture (the glyphs of `glyphs`, the ground of 3D terrain), and the draws into the texture
     * after that clear split the frame on the GPU: the samples of the whole canvas are written out and read back. In
     * Chromium on an Apple M4, a turn in a tilted city at 5120 × 2880 drew 49 frames each second, and 54 with this
     * (#4647). A kept picture costs time too (a globe zoom at that size: 94 frames each second without the frame rate of
     * the screen, and 88 with it), so a map without antialiasing, whose split costs little, does not keep it.
     */
    private keep: boolean;

    constructor(private canvas: HTMLCanvasElement | OffscreenCanvas, antialias = false) {
        this.keep = antialias;
        const gl = canvas.getContext('webgl2', {antialias, preserveDrawingBuffer: antialias, alpha: true, premultipliedAlpha: true, stencil: true, depth: true}) as WebGL2RenderingContext | null;
        if (!gl) throw new Error('WebGL2 is not available');
        this.gl = gl;
        this.parallel = !!gl.getExtension('KHR_parallel_shader_compile');
        // (0x84FF is MAX_TEXTURE_MAX_ANISOTROPY_EXT.)
        this.aniso = gl.getExtension('EXT_texture_filter_anisotropic') ? gl.getParameter(0x84FF) : 0;
        this.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        const buf = (data: BufferSource | null, usage: number = gl.STATIC_DRAW) => {
            const b = gl.createBuffer()!;
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            if (data) gl.bufferData(gl.ARRAY_BUFFER, data, usage);
            return b;
        };
        // Unit quad: background fills use it as positions, circles use it as instance corners.
        this.quad = gl.createVertexArray()!;
        gl.bindVertexArray(this.quad);
        buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        this.textVao = gl.createVertexArray()!;
        gl.bindVertexArray(this.textVao);
        this.textBuf = buf(null);
        for (const [loc, size, type, norm, off] of [[0, 4, gl.FLOAT, false, 0], [1, 4, gl.UNSIGNED_BYTE, true, 16], [2, 4, gl.UNSIGNED_BYTE, true, 20], [3, 3, gl.FLOAT, false, 24]] as const) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, type, norm, 36, off);
        }
        this.spriteVao = gl.createVertexArray()!;
        gl.bindVertexArray(this.spriteVao);
        this.spriteBuf = buf(null);
        // (x, y, u, v, alpha, the tint, w: see `iconQuads`.)
        for (const [loc, size, off] of [[0, 4, 0], [1, 1, 16], [2, 4, 20], [3, 1, 36]]) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 40, off);
        }
        gl.bindVertexArray(null);

        const tex = (filter: number = gl.LINEAR) => {
            const t = gl.createTexture()!;
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return t;
        };
        this.newTexture = tex;
        this.fbo = gl.createFramebuffer()!;
        this.iconTex = tex();
        this.sdfTex = tex();
        // (The texture of the images that are added at runtime is made with the first image, at 256² (256 KB), and grows: see `moveSprites`.)
        this.spriteTex = tex();
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    }

    /** Starts the compile and the link of a program. Nothing reads its state here, because that would wait for the compile: `ready` does that at the first use of the program. */
    /** `globe`: the code of the globe (`GLOBE_GLSL` of globe.ts), for the variant of a program for the globe. */
    private link(vs: string, fs: string, globe?: string): Program {
        const gl = this.gl, prog = gl.createProgram()!;
        if (this.debug?.linked) fs = this.debug.code.overdrawFs(fs);
        const shaders = ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const).map(([type, src]) => {
            const s = gl.createShader(type)!;
            gl.shaderSource(s, HEAD + (globe ? '#define GLOBE\n' + src.replace('GLOBE_GLSL', () => globe) : src));
            gl.compileShader(s);
            gl.attachShader(prog, s);
            return s;
        });
        gl.linkProgram(prog);
        return {prog, u: {}, shaders};
    }

    /** Starts the link of the program `name`, if this renderer does not have it. */
    private start(name: ProgramName) {
        return this.programs[name] ??= this.link(...SHADERS[name]! as [string, string]);
    }

    /**
     * Starts, at the start of each frame, the link of the programs that this renderer does not have, so that their
     * compile runs while the tiles load and the first draw with a program waits less for it (#3861, #3880).
     * - First, those that the layers of the scene draw with. In Safari with a cold shader cache the links of all 14
     *   built-in programs took 550 ms together, and the programs of the first frames waited for programs that the
     *   style does not draw with (composite, circle, raster, demPrepare).
     * - Once those have linked, the other built-in programs, so that a layer that the map adds later finds its program
     *   linked.
     * - A program that a part has added (terrain, hillshade, heatmap) at once: the part loads because a layer needs it.
     *   Those of the part `sky` start with the other built-in programs or at their first use: at a low pitch no frame needs them.
     * The engine waits for `terrain` with `linked`.
     *
     * Without KHR_parallel_shader_compile (Firefox) only the programs of the layers start here. The others, the programs
     * of the parts (the part `layers` adds four) and the globe variants link at their first use, as in MapLibre GL JS, because the next query of LINK_STATUS waits for every link
     * that has started. On the macOS runner of CI, a frame of the worker in Firefox waited 3.6 s in getProgramParameter:
     * 15 programs had started, and the layers of the map needed 9 of them (#4065).
     */
    private linkNew(s: Scene) {
        if (s.layers !== this.linkedFor) {
            this.linkedFor = s.layers;
            for (const L of s.layers) {
                const ao = wallOcclusion(L, s.tr.zoom) ? 'Ao' : '';
                for (const n of PROGRAMS_OF[L.type] ?? []) this.start(n + ao as ProgramName);
                if ((L.type === 'fill' || L.type === 'background' || L.type === 'fill-extrusion') && (L.p.pattern?.dd || L.p.pattern?.eval(s.tr.zoom) != null)) this.start(L.type === 'fill-extrusion' ? `extrusionPattern${ao}` : L.p.pattern.dd ? 'pattern' : 'patternOne');
            }
        }
        // (0x91B1 is COMPLETION_STATUS_KHR, which does not wait for the compile.)
        this.linkedAll ||= this.parallel && Object.values(this.programs).every(p => !p.shaders || this.gl.getProgramParameter(p.prog, 0x91B1));
        for (const n in SHADERS) if ((this.linkedAll || this.parallel && !(n in BUILTIN) && n !== 'sky' && n !== 'fog') && !n.endsWith('Ao') && !['lineStep', 'linePattern', 'patternOne', 'extrusionPattern', 'extrusionWalls', 'sphere', 'glyphRow', s.sky ? '' : 'sky', s.sky && s.sky['fog-ground-blend'] !== 1 ? '' : 'fog'].includes(n)) this.start(n as ProgramName);
        // (A map whose style has the globe and that shows Mercator at this zoom: the variants are linked when it zooms out.)
        if (this.linkedAll && s.tr.globe) this.linkGlobe(s.tr.globe);
    }

    /**
     * Starts the link of the globe variants of the programs that the map has drawn with, with the code of the globe
     * `code`. The engine calls it while a switch to the globe waits (see `holdGlobe` in globe.ts), and waits for
     * `globeLinked`: in Safari on an iPhone 12 mini the first frame of the globe waited about 300 ms for these links
     * when they started in that frame (#3861).
     */
    linkGlobe(code: typeof import('../geo/globe.ts')) {
        if (this.globeCode !== code) {
            // (Another projection has other code in the programs of the globe: they are linked again.)
            for (const p of Object.values(this.globePrograms)) this.gl.deleteProgram(p.prog);
            this.globePrograms = {};
            SHADERS.halo = (this.globeCode = code).HALO;
        }
        for (const n in this.programs) if (GLOBE_PROGRAMS.has(n) && !this.programs[n as ProgramName]!.shaders) this.globePrograms[n as ProgramName] ??= this.link(SHADERS[n as ProgramName]![0], SHADERS[n as ProgramName]![1], code.GLOBE_GLSL);
    }

    /** Whether the globe variants that `linkGlobe` started and the program `halo` have linked, without a wait (see `linked`). */
    globeLinked(): boolean {
        const gl = this.gl;
        // (0x91B1 is COMPLETION_STATUS_KHR.)
        return !this.parallel || gl.isContextLost() || [...Object.values(this.globePrograms), this.start('halo')].every(p => !p.shaders || gl.getProgramParameter(p.prog, 0x91B1));
    }

    /**
     * Whether a draw with the program `name` would not wait for its link. It asks with COMPLETION_STATUS_KHR, which does
     * not wait; without KHR_parallel_shader_compile, before the first frame and on a lost context it says true.
     */
    linked(name: ProgramName): boolean {
        const gl = this.gl, p = this.linkedFor && this.start(name);
        // (0x91B1 is COMPLETION_STATUS_KHR.)
        return !p || !p.shaders || !this.parallel || gl.isContextLost() || gl.getProgramParameter(p.prog, 0x91B1);
    }

    /** The program `name`, linked, with the locations of its uniforms. */
    private ready(name: ProgramName): Program {
        const gl = this.gl;
        // (The links start in `linkNew`, at the start of each frame. A program that it has not started links here.)
        let p = this.start(name);
        if (this.globe && GLOBE_PROGRAMS.has(name)) p = this.globePrograms[name] ??= this.link(SHADERS[name]![0], SHADERS[name]![1], this.globeCode!.GLOBE_GLSL);
        const {prog, shaders} = p;
        if (shaders) {
            p.shaders = undefined;
            const wait = !this.parallel && this.onWait;
            if (wait) wait(true);
            const linked = gl.getProgramParameter(prog, gl.LINK_STATUS);
            if (wait) wait(false);
            // (A fault in a shader shows when the program is linked.)
            if (!linked && !gl.isContextLost()) throw new Error(`Program "${name}": ${gl.getProgramInfoLog(prog)} ${shaders.map(s => gl.getShaderInfoLog(s))}`);
            for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
                const info = gl.getActiveUniform(prog, i)!;
                p.u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(prog, info.name)!; // arrays are reported as "name[0]"
            }
        }
        return p;
    }

    resize(width: number, height: number, dpr: number) {
        this.dpr = dpr;
        this.canvas.width = Math.max(1, Math.round(width * dpr));
        this.canvas.height = Math.max(1, Math.round(height * dpr));
    }

    createTile(t: TileGL): GLTile {
        const gl = this.gl, batches: Record<string, GLBuffers> = Object.create(null), sent = new Map<GLBatch, GLBuffers>();
        for (const id in t.layers) {
            const b = t.layers[id], bufs: WebGLBuffer[] = [], twin = sent.get(b);
            // (Layers that draw the same triangles share one batch: see `toGL`.)
            if (twin) { batches[id] = twin; continue; }
            const vao = gl.createVertexArray()!;
            gl.bindVertexArray(vao);
            const attr = (loc: number, data: ArrayBufferView, size: number, type: number, norm = false, stride = 0, offset = 0, instanced = false, reuse = false) => {
                if (!reuse) {
                    const buffer = gl.createBuffer()!;
                    bufs.push(buffer);
                    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
                }
                gl.enableVertexAttribArray(loc);
                gl.vertexAttribPointer(loc, size, type, norm, stride, offset);
                if (instanced) gl.vertexAttribDivisor(loc, 1);
            };
            // The color of each feature (`Batch.color`) and at the next zoom (`Batch.color1`), which is the same buffer when it does not change.
            const colors = (c: {color?: Uint8Array; color1?: Uint8Array}) => {
                if (!c.color) return;
                attr(1, c.color, 4, gl.UNSIGNED_BYTE, true);
                attr(12, c.color1 ?? c.color, 4, gl.UNSIGNED_BYTE, true, 0, 0, false, !c.color1);
            };
            // Indices are sent as 16-bit numbers whenever the batch has few enough vertices: half the bytes.
            let vertices = Infinity, indexType: number = gl.UNSIGNED_INT;
            const index = (data: Uint32Array) => {
                const buffer = gl.createBuffer()!;
                bufs.push(buffer);
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
                indexType = vertices <= 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, vertices <= 65536 ? new Uint16Array(data) : data, gl.STATIC_DRAW);
            };
            // `Batch.feat`: one float for each bit of `mask`, each at its location of `locs`.
            const feat = (data: Float32Array | undefined, mask = 0, locs: number[]) => {
                if (!data) return;
                const k = locs.filter((_, i) => mask & 1 << i).length;
                let j = 0;
                locs.forEach((loc, i) => { if (mask & 1 << i) attr(loc, data, 1, gl.FLOAT, false, k * 4, j * 4, false, j++ > 0); });
            };
            let wall: WebGLTexture | undefined, count = 0, scalar = false, edgeVao: WebGLVertexArrayObject | undefined;
            if (b.type === 'fill') {
                vertices = b.pos.length / 2;
                attr(0, b.pos, 2, b.pos instanceof Float32Array ? gl.FLOAT : gl.SHORT);
                colors(b);
                if (b.opacity) attr(2, b.opacity, 1, gl.UNSIGNED_BYTE, true);
                if (b.pi) attr(14, b.pi, 1, gl.UNSIGNED_BYTE);
                const piBuf = b.pi && bufs[bufs.length - 1];
                index(b.idx);
                count = b.grid ?? b.idx.length;
                if (b.edges?.length) {
                    // Same vertices, a second index list: edges cost no extra vertex memory.
                    const [posBuf, colorBuf] = bufs, color1Buf = b.color1 ? bufs[2] : colorBuf, opacityBuf = b.opacity ? bufs[b.color ? b.color1 ? 3 : 2 : 1] : undefined;
                    edgeVao = gl.createVertexArray()!;
                    gl.bindVertexArray(edgeVao);
                    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
                    gl.enableVertexAttribArray(0);
                    gl.vertexAttribPointer(0, 2, b.pos instanceof Float32Array ? gl.FLOAT : gl.SHORT, false, 0, 0);
                    // (An outline color that depends on the feature has a buffer of its own; see `Batch.edge`.)
                    if (b.edge) { attr(1, b.edge, 4, gl.UNSIGNED_BYTE, true); attr(12, b.edge1 ?? b.edge, 4, gl.UNSIGNED_BYTE, true, 0, 0, false, !b.edge1); }
                    else if (b.color) for (const [loc, buf] of [[1, colorBuf], [12, color1Buf]] as const) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.UNSIGNED_BYTE, true, 0, 0); }
                    if (opacityBuf) { gl.bindBuffer(gl.ARRAY_BUFFER, opacityBuf); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 0, 0); }
                    if (piBuf) { gl.bindBuffer(gl.ARRAY_BUFFER, piBuf); gl.enableVertexAttribArray(14); gl.vertexAttribPointer(14, 1, gl.UNSIGNED_BYTE, false, 0, 0); }
                    index(b.edges);
                    gl.bindVertexArray(vao);
                }
            } else if (b.type === 'extrusion' && b.n) {
                vertices = 0; count = b.n * 6;
                // (All walls share one buffer of indices, which grows to the batch with the most walls.)
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.quads ??= gl.createBuffer()!);
                if (b.n > this.quadCount) {
                    const n = this.quadCount = Math.max(4096, 2 ** Math.ceil(Math.log2(b.n))), idx = new Uint32Array(n * 6);
                    for (let i = 0, o = 0, q = 0; i < n; i++, q += 4) { idx[o++] = q; idx[o++] = q + 1; idx[o++] = q + 2; idx[o++] = q; idx[o++] = q + 2; idx[o++] = q + 3; }
                    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
                }
                gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, wall = gl.createTexture()!);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32I, Math.min(b.n, WALL_ROW) * WALL / 8, Math.ceil(b.n / WALL_ROW), 0, gl.RGBA_INTEGER, gl.INT, new Int32Array(b.w!.buffer));
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
                gl.activeTexture(gl.TEXTURE0);
            } else if (b.type === 'extrusion') {
                vertices = b.v.length / 2;
                attr(0, b.pos, 2, b.pos instanceof Float32Array ? gl.FLOAT : gl.SHORT);
                attr(5, b.v, 2, gl.FLOAT);
                colors(b);
                if (b.ed) attr(2, b.ed, 1, gl.FLOAT);
                if (b.roof) attr(4, b.roof, 4, gl.UNSIGNED_BYTE, true);
                if (b.rs) attr(7, b.rs, 4, gl.FLOAT);
                if (b.pi) attr(14, b.pi, 1, gl.UNSIGNED_BYTE);
                attr(3, b.c, 2, gl.SHORT);
                index(b.idx);
                count = b.idx.length;
            } else if (b.type === 'line') {
                const size = b.thin ? LINE_THIN : LINE_VERTEX;
                attr(0, b.v, 4, gl.SHORT, false, size, 0);
                attr(2, b.v, 1, gl.SHORT, false, size, 8, false, true);
                if (!b.thin) attr(4, b.v, 1, gl.FLOAT, false, size, 12, false, true);
                attr(6, b.v, 1, gl.SHORT, false, size, 10, false, true);
                if (b.h) attr(13, b.h, 1, gl.FLOAT);
                if (b.gain) attr(15, b.gain, 1, gl.FLOAT);
                if (b.pi) attr(14, b.pi, b.pats ? 1 : 4, gl.UNSIGNED_BYTE);
                vertices = b.v.length / size;
                colors(b);
                if (b.width) { attr(3, b.width, 1, gl.FLOAT); scalar = true; if (b.width1) attr(5, b.width1, 1, gl.FLOAT); else attr(5, b.width, 1, gl.FLOAT, false, 0, 0, false, true); }
                // line-blur and line-gap-width for each feature (without them the attribute is off and reads 0, and the
                // uniforms u_blur and u_gap have the values), and the changes to the next zoom.
                feat(b.feat, b.featMask, [7, 8, 9, 10, 11]);
                index(b.idx);
                count = b.idx.length;
            } else {
                const f32 = b.pos instanceof Float32Array, at = f32 ? gl.FLOAT : gl.SHORT, st = f32 ? 16 : 8;
                vertices = b.pos.length / 4;
                attr(2, b.pos, 2, at, false, st, 0);
                attr(0, b.pos, 2, at, false, st, st / 2, false, true);
                colors(b);
                if (b.radius) { attr(3, b.radius, 1, gl.FLOAT); scalar = true; if (b.radius1) attr(5, b.radius1, 1, gl.FLOAT); else attr(5, b.radius, 1, gl.FLOAT, false, 0, 0, false, true); }
                // The stroke at the next zoom is the same buffer when it does not change.
                if (b.stroke) { attr(4, b.stroke, 4, gl.UNSIGNED_BYTE, true); attr(10, b.stroke1 ?? b.stroke, 4, gl.UNSIGNED_BYTE, true, 0, 0, false, !b.stroke1); }
                if (b.sb) attr(6, b.sb, 2, gl.FLOAT);
                if (b.h) attr(13, b.h, 1, gl.FLOAT);
                feat(b.feat, b.featMask, [9, 11]);
                index(b.idx);
                count = b.idx.length;
            }
            sent.set(b, batches[id] = {wall, type: b.type, vao, count, indexType, color: !!b.color, opacity: b.type === 'fill' && !!b.opacity, scalar, stroke: b.type === 'circle' ? (b.stroke ? 1 : 0) | (b.sb ? 2 : 0) : b.type === 'extrusion' ? (b.roof ? 1 : 0) | (b.rs ? 2 : 0) : 0, bufs, edgeVao, edgeCount: b.type === 'fill' ? b.edges?.length : undefined, edge: b.type === 'fill' && !!b.edge, pats: b.pats, dash: b.dash, round: b.round, thin: b.type === 'line' && b.thin, cells: b.cells, runs: b.type === 'circle' ? b.runs : undefined, tops: b.type === 'extrusion' ? b.tops : undefined, grid: b.type === 'fill' ? b.grid != null && b.idx.length : b.type === 'circle' && b.grid, lift: b.type === 'extrusion' && b.lift});
        }
        let icons: Record<string, IconBuffers> | undefined;
        for (const id in t.icons) {
            const src = t.icons[id], vao = gl.createVertexArray()!, vertices = gl.createBuffer()!, index = gl.createBuffer()!, bufs = [vertices, index];
            gl.bindVertexArray(vao);
            gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, ICON_VERTEX * 4, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, ICON_VERTEX * 4, 16);
            // A value for each feature: the same for the four corners of its icon.
            [src.rotate, src.size, src.alpha].forEach((values, i) => {
                if (!values) return;
                const size = i === 1 ? 2 : 1, data = new Float32Array(values.length * 4), buffer = gl.createBuffer()!;
                for (let k = 0; k < data.length; k++) data[k] = values[Math.floor(k / (size * 4)) * size + k % size];
                bufs.push(buffer);
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
                gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, size, gl.FLOAT, false, 0, 0);
            });
            (icons ??= Object.create(null) as Record<string, IconBuffers>)[id] = {src, vao, vertices, index, bufs, counts: [0, 0], angle: NaN, fresh: true};
            this.fillIcons(icons[id]);
        }
        gl.bindVertexArray(null);
        return {uid: ++this.uids, labels: t.labels, batches, icons, z: t.z, cut: t.cut};
    }

    /** Finds an image by name when the icons of a tile are made. The engine sets it. */
    iconOf?: IconOf;
    /** Icons of a buffer kept their old order in the last frame, because the map turned: the next frame sorts them (see `drawIcons`). */
    iconsBehind = false;
    /** A raster tile was drawn while it fades in (`raster-fade-duration`): the frame after it is wanted. */
    private fading = false;
    /** The icons of a tile again, after the images of the map changed: an image came, went or has another place in its texture. */
    refreshIcons(t: GLTile, all: boolean) { for (const b of Object.values(t.icons ?? {})) if (all || b.waits) this.fillIcons(b); this.gl.bindVertexArray(null); }
    /** Writes the corners of each icon for the images that the map has now. An icon whose image is not there is not drawn. */
    private fillIcons(b: IconBuffers) {
        const gl = this.gl, {names, name, pos} = b.src, n = name.length, images = names.map(nm => this.iconOf?.(nm));
        const v = new Float32Array(n * 4 * ICON_VERTEX), group = b.group = new Uint8Array(n);
        // (A `coalesce` of images also waits: it draws a later name while an earlier one loads, and must change when that one is added; #3109.)
        b.waits = images.includes(undefined) || names.some(nm => nm.includes(IMAGE_OR));
        for (let i = 0; i < n; i++) {
            const m = images[name[i]];
            if (!m) continue;
            group[i] = m.custom ? 1 : 2;
            const w = m.width / m.pixelRatio, h = m.height / m.pixelRatio, o = i * 4;
            for (let k = 0; k < 4; k++) {
                const cx = k & 1, cy = k >> 1;
                v.set([pos[i * 2], pos[i * 2 + 1], m.x + cx * m.width, m.y + cy * m.height, (cx - 0.5) * w, (cy - 0.5) * h, m.sdf ? 1 : -1 - m.pixelRatio], (o + k) * ICON_VERTEX);
            }
        }
        gl.bindVertexArray(b.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.vertices);
        gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
        this.indexIcons(b, b.angle);
    }
    /**
     * Writes the indices of the icons: in the order of the source, or (for a number `angle`, the angle of the map in
     * radians) from the top of the screen down, so that a lower icon covers a higher one, as `symbol-z-order` asks
     * (as in MapLibre GL JS, by the turned y in the tile; equal ones with the later feature first, and the
     * icons of one feature in their order: `mirror` turns its icons round, so that the backward order turns them back; #5215).
     */
    private indexIcons(b: IconBuffers, angle: number) {
        const gl = this.gl, {pos, mirror} = b.src, group = b.group!, n = group.length, idx = new Uint32Array(n * 6);
        let order = Uint32Array.from({length: n}, (_, i) => i);
        if (!Number.isNaN(angle)) {
            // (One number for each icon, its turned y and then its index backwards, sorts fast: the map turns 100,000 icons.)
            const sin = Math.sin(angle), cos = Math.cos(angle), keys = new Float64Array(n);
            for (let i = 0; i < n; i++) keys[i] = Math.round(sin * pos[i * 2] + cos * pos[i * 2 + 1]) * 2 ** 21 + (2 ** 21 - 1 - (mirror ? mirror[i] : i));
            keys.sort();
            order = Uint32Array.from(keys, k => { const i = 2 ** 21 - 1 - (k - Math.floor(k / 2 ** 21) * 2 ** 21); return mirror ? mirror[i] : i; });
        }
        let count = 0;
        b.counts = [0, 0];
        b.angle = angle;
        for (const g of [1, 2]) {
            for (const i of order) {
                if (group[i] !== g) continue;
                const o = i * 4;
                idx.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], count);
                count += 6;
            }
            if (g === 1) b.counts[0] = count; else b.counts[1] = count - b.counts[0];
        }
        gl.bindVertexArray(b.vao);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.index);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx.subarray(0, count), gl.DYNAMIC_DRAW);
    }

    /**
     * The order in which the circles of a layer with a `circle-sort-key` for each feature are drawn, or null without one: as in
     * MapLibre GL JS, a circle with a higher key is above one with a lower key also when they are in two tiles (#5497). Each entry has
     * the index of the tile in `items` and the range of its indices. The order is kept until the tiles of the layer change.
     */
    private circleOrder(L: CompiledLayer, items: RenderItem<GLTile>[]): [number, [number, number]][] | null {
        const of = items.map(it => it.tile.uid).join(), kept = this.circleOrders.get(L);
        if (kept?.of === of) return kept.steps;
        // (A tile that was built before the layer got its keys is one run, until it is built again.)
        const runs = items.map(it => { const b = it.tile.batches[L.id]; return b ? b.runs ?? [b.count, 0] : []; });
        // The runs of a tile are in the order of their keys, so a merge gives the order of all: circles with one key have the
        // order of the tiles. Each step is a draw call. `band` runs with neighboring keys are drawn together, tile by tile,
        // and the merge stops when it has more than MAX_STEPS steps.
        const merge = (band: number) => {
            const steps: [number, [number, number]][] = [], at = runs.map(() => 0), drawn = runs.map(() => 0);
            for (let next = 0; next >= 0 && steps.length <= MAX_STEPS;) {
                for (let j = 0; j < band && next >= 0; j++) {
                    next = -1;
                    for (let n = 0, key = 0; n < runs.length; n++) if (at[n] < runs[n].length && (next < 0 || runs[n][at[n] + 1] < key)) key = runs[next = n][at[n] + 1];
                    if (next >= 0) at[next] += 2;
                }
                for (let n = 0; n < runs.length; n++) {
                    const last = steps[steps.length - 1], to = at[n] ? runs[n][at[n] - 2] : 0;
                    if (to > drawn[n]) { if (last?.[0] === n) last[1][1] = to; else steps.push([n, [drawn[n], to]]); drawn[n] = to; }
                }
            }
            return steps;
        };
        let order: [number, [number, number]][] | null = null;
        if (items.some(it => it.tile.batches[L.id]?.runs)) {
            order = merge(1);
            if (order.length > MAX_STEPS) order = merge(Math.ceil(runs.reduce((n, r) => n + r.length / 2, 0) * items.length / MAX_STEPS));
            if (!order.length) order = null;
        }
        this.circleOrders.set(L, {of, steps: order});
        return order;
    }
    /** The heights of the buildings of the layer `id` in the tile of `it`, for each of its batches (see `TOPS`). */
    topsOf(it: RenderItem<GLTile>, id: string): Float32Array[] {
        const out: Float32Array[] = [], key = patternKey(id, 1);
        for (let k = 0, b; (b = nthBatch(it, id, key, k)); k++) if (b.tops) out.push(b.tops);
        return out;
    }
    /** See `circleOrder`. */
    private circleOrders = new WeakMap<CompiledLayer, {of: string; steps: [number, [number, number]][] | null}>();

    /**
     * Draws the icons of the layers `from` to `to` (not `to` itself) that the tiles have in buffers. With 3D terrain an
     * icon stands on the ground, and ground in front of it does not hide it. Returns true if it drew some.
     */
    private drawIcons(s: Scene, tr: Transform, from: number, to: number) {
        const gl = this.gl, zoom = tr.zoom;
        let drew = false;
        for (let li = from; li < to; li++) {
            const L = s.layers[li];
            if (L.type !== 'symbol' || !L.visible || zoom < L.minzoom || zoom >= L.maxzoom) continue;
            let u: Uniforms | undefined;
            // icon-translate moves the point by tile units before it is projected, as in MapLibre GL JS (#2021).
            const move = mapTranslate(L.p.iconTranslate.eval(zoom), L.p.iconTranslateAnchor.eval(zoom), tr.bearing);
            for (const it of [...s.items.get(L.source!) ?? []].sort(tileOrder)) { // (the order of the tiles of the placed icons)
                const b = it.tile.icons?.[L.id];
                if (!b || !(b.counts[0] + b.counts[1])) continue;
                const p = L.p;
                // (`symbol-z-order`: these icons may overlap and the layer has no `symbol-sort-key`, so `auto` and
                // `viewport-y` draw them from the top of the screen down, as `placeLabels` does for placed symbols.)
                const angle = p.zOrder.eval(zoom) === 'source' ? NaN : -tr.turn * Math.PI / 180;
                // (While the map turns, the icons keep their order: it is found again in the first frame in which the
                // angle is the same as in the frame before, so that a frame of a turn does not sort 100,000 icons.)
                const differs = Number.isNaN(angle) !== Number.isNaN(b.angle) || Math.abs(angle - b.angle) > 1e-6;
                if (differs && (b.fresh || Object.is(angle, b.seen))) this.indexIcons(b, angle); else if (differs) this.iconsBehind = true;
                b.fresh = false; b.seen = angle;
                if (!u) {
                    u = this.use('icon', tr);
                    const anchor = p.iconAnchor.eval(zoom) as string, offset = p.iconOffset.eval(zoom) as number[], translate = [0, 0], color = p.iconColor.eval(zoom) as number[];
                    this.set(u.u_size, (p.iconSize.dd ? 1 : p.iconSize.eval(zoom)) * tr.symbolScale);
                    this.set(u.u_opacity, p.iconOpacity.dd ? 1 : p.iconOpacity.eval(zoom));
                    // (`icon-rotation-alignment`: an icon that is aligned with the map turns with the map.)
                    const map = p.iconAlign.eval(zoom) === 'map', tilted = tr.pitch || tr.globeness;
                    this.set(u.u_north, map && !tilted ? -tr.turn * Math.PI / 180 : 0); this.set(u.u_turn, map && tilted ? 1 : 0);
                    // (A layer with `icon-offset` has no perspective ratio: see `CompiledLayer.fixedSize`.)
                    this.set(u.u_persp, (tr.pitch || tr.globeness) && !L.fixedSize ? tr.cameraDistance : 0);
                    this.set(u.u_dpr, this.dpr);
                    this.set(u.u_offset, offset[0], offset[1]);
                    this.set(u.u_anchor, anchor.includes('left') ? 0.5 : anchor.includes('right') ? -0.5 : 0, anchor.includes('top') ? 0.5 : anchor.includes('bottom') ? -0.5 : 0);
                    this.set(u.u_translate, translate[0], translate[1]);
                    this.set(u.u_color, color[0], color[1], color[2], color[3]);
                    this.setInt(u.u_img, 0);
                    this.set(u.u_nearest, this.iconNearest(L, tr, this.turning));
                }
                this.bindDem(u, s.terrain ? s.terrain.dem(it.id) : null, s.terrain?.exaggeration ?? 0, s.terrain ? s.tr.elevation : 0);
                this.placeTile(u, it.id, moveTile(it, move[0], move[1]), [move[0] / it.scale, move[1] / it.scale]);
                this.setAll(u.u_clip, it.clip);
                this.set(u.u_zt, sizeT(p.iconSize, it.tile.z ?? it.id.z, zoom));
                gl.bindVertexArray(b.vao);
                // (An attribute without a buffer reads these values: the layer has one value for all its icons.)
                if (!b.src.rotate) this.fix(2, p.iconRotate.eval(zoom) * Math.PI / 180);
                if (!b.src.size) this.fix(3, 1);
                if (!b.src.alpha) this.fix(4, 1);
                gl.activeTexture(gl.TEXTURE0);
                // Images that were added at runtime and images of the sprite of the style are in two textures.
                [[this.spriteTex, this.spriteSize, this.spriteSize], [this.iconTex, this.iconSize[0], this.iconSize[1]]].forEach(([tex, w, h], g) => {
                    if (!b.counts[g]) return;
                    gl.bindTexture(gl.TEXTURE_2D, tex as WebGLTexture);
                    this.set(u!.u_tex, w as number, h as number);
                    gl.drawElements(gl.TRIANGLES, b.counts[g], gl.UNSIGNED_INT, g ? b.counts[0] * 4 : 0);
                });
                drew = true;
            }
        }
        return drew;
    }

    /**
     * How the plain icons of a layer are read. 1: in single texels (NEAREST) instead of filtered, because the icons are not
     * scaled or turned (`icon-size` 1 and `icon-rotate` 0 for the layer, with no zoom function or expression) and the map is
     * still, flat and not tilted. MapLibre GL JS decides this per draw call in the same way (`atlasInterpolation`). 2: such
     * icons on the globe, where the perspective makes an icon smaller: they are filtered, but without the transparent border,
     * whose soft edges MapLibre GL JS does not draw on a still globe (it reads single texels: #2201, #5035). They have no border
     * while the map moves either, so that their edges do not change when a movement starts or ends. 0: filtered, with the
     * border. A distance field is always filtered, and an image whose pixel ratio is not the map's is too, with the border (see `fillIcons`).
     */
    /** Whether `icon-pitch-alignment` or `text-pitch-alignment` is `map` once `auto` is resolved: it follows the rotation alignment, which is `map` along a line. */
    private pitchesWithMap(L: CompiledLayer, zoom: number, pitch: unknown, align: unknown) {
        return pitch === 'map' || pitch !== 'viewport' && (L.p.placement.eval(zoom) !== 'point' ? align !== 'viewport' : align === 'map');
    }
    private iconNearest(L: CompiledLayer, tr: Transform, moving?: boolean) {
        const {iconSize: z, iconRotate: r, iconPitch: pitch, iconAlign: align} = L.p, k = tr.zoom;
        return moving && !tr.globeness || tr.pitch || this.pitchesWithMap(L, k, pitch.eval(k), align.eval(k)) || z.dd || z.zoom || z.eval(k) !== 1 || r.dd || r.zoom || r.eval(k) !== 0 ? 0 : tr.globeness ? 2 : 1;
    }

    /** The style's sprite sheet (icons for symbol layers). `scale` is its pixel density. */
    setIcons(image: TexImageSource, width: number, height: number) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.iconTex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        this.iconSize = [width, height];
    }

    /**
     * Wraps a decoded raster or elevation tile image as a drawable tile. With `into` (a tile of a video or canvas source),
     * the image is a new frame that replaces the picture of that tile in its own texture. With `mip` (the tiles of a raster
     * source, as in MapLibre GL JS) the texture gets mipmaps.
     */
    createImageTile(image: ImageBitmap | {width: number; height: number; data: Uint8Array}, encoding: DemEncoding | undefined, id: TileID, into?: GLTile, mip?: boolean): GLTile {
        const dem = !!encoding;
        const gl = this.gl, tex = into ? into.tex! : this.newTexture();
        if (into) gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !dem);
        // (Elevation tiles arrive as plain pixels, which a tile worker decoded. They get a border, see `padDem`.)
        if (dem && 'data' in image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, image.width + 4, image.height + 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, padDem(image.width, image.height, image.data));
        else if ('data' in image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, image.width, image.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, image.data);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        if (into) return into;
        if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); }
        const tile: GLTile = {...emptyTile(), uid: ++this.uids, tex, mip};
        if (dem) {
            const n = 2 ** id.z, P = this.proj, slopes = this.newTexture(), w = image.width + 2, h = image.height + 2;
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            tile.slopes = [id.z, w, h]; tile.flat = 2; tile.known = [2, 2, w - 1, h - 1]; tile.corners = [0, 0, 0, 0];
            tile.unpack = demUnpack(encoding!);
            tile.raw = tex; tile.rawSize = image.width; tile.square = image.width === image.height;
            tile.tex = slopes;
            // (The latitudes of the edges undo the stretch of Mercator in the hillshade. A world that does not repeat has none.)
            tile.lat = P.wraps ? [P.lat(0, id.y / n), P.lat(0, (id.y + 1) / n)] : [0, 0];
        }
        return tile;
    }

    /**
     * Computes the slopes of the elevation tiles that the hillshade layers of the frame draw and that are new, or that got
     * the edge of a neighbor (see `backfillDem`) since: once for each tile in a frame, before the frame draws anything. An
     * edge changes the 2 pixels of the slopes along it, and only these are computed then: without a GPU, the slopes of all
     * the pixels of a tile for each neighbor took a third of the time to load a view.
     */
    private prepareSlopes(s: Scene) {
        const gl = this.gl;
        for (const L of s.layers) if (L.type === 'hillshade' && L.visible) for (const items of [s.items, ...s.terrain?.tiles.map(t => t.items) ?? []]) for (const {tile: t} of items.get(L.source!) ?? []) {
            if (!t.flat) continue;
            const all = t.flat > 1;
            t.flat = 0;
            const {prog, u} = this.ready('demPrepare'), [z, w, h] = t.slopes!, P = this.proj;
            gl.useProgram(prog);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, t.raw!);
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex!, 0);
            gl.viewport(0, 0, w, h);
            gl.disable(gl.BLEND);
            this.setInt(u.u_dem, 0);
            this.set(u.u_zoom, z);
            // (The log2 of the width of the world at zoom 0 in meters, and 3 for the 8 of the slope kernel. Mercator
            // keeps the 25.2562 of MapLibre GL JS; another projection takes its own meters, as in MapLibre GL JS 6.)
            this.set(u.u_world, P.wraps ? 28.2562 : Math.log2(P.m(0)) + 3);
            this.setAll(u.u_unpack, t.unpack!);
            this.setAll(u.u_known, t.known!); this.setAll(u.u_corners, t.corners!);
            gl.bindVertexArray(this.quad);
            if (!all) gl.enable(gl.SCISSOR_TEST);
            for (const [x, y, dx, dy] of all ? [[0, 0, w, h]] : [[0, 0, 2, h], [w - 2, 0, 2, h], [0, 0, w, 2], [0, h - 2, w, 2]]) { gl.scissor(x, y, dx, dy); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
            gl.disable(gl.SCISSOR_TEST);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
    }

    /**
     * Copies the edge of the elevation tile `from`, the neighbor at (dx, dy) of `to` (each -1, 0 or 1), into the border
     * of `to`, as MapLibre GL JS does (`backfillBorder`). The heights of `to` then go on past its edge.
     */
    backfillDem(to: GLTile, from: GLTile, dx: number, dy: number) {
        const gl = this.gl, d = to.rawSize!;
        if (!to.square || !from.square || from.rawSize !== d) return;
        const x = dx < 0 ? 0 : dx ? d + 2 : 2, y = dy < 0 ? 0 : dy ? d + 2 : 2;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, from.raw!, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, to.raw!);
        gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, x - dx * d, y - dy * d, dx ? 2 : d, dy ? 2 : d);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        to.flat ||= 1;
        if (dx && dy) to.corners![(dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0)] = 1;
        else to.known![(dx || dy) > 0 ? dx ? 2 : 3 : dx ? 0 : 1] = (dx || dy) > 0 ? d + 3 : 0;
    }

    /** Frees the buffers of a batch. */
    private freeBatch(b: GLBuffers) {
        if (b.wall) this.gl.deleteTexture(b.wall);
        this.gl.deleteVertexArray(b.vao);
        if (b.edgeVao) this.gl.deleteVertexArray(b.edgeVao);
        for (const buf of b.bufs) this.gl.deleteBuffer(buf);
    }

    /**
     * Puts the batches of `tile`, a build of the layers `ids` alone, in place of those that the tile `t` has for these
     * layers (a layer can have several: see `patternKey`). The other batches, the labels and the icons of `t` stay.
     */
    replaceBatches(t: GLTile, ids: string[], tile: TileGL) {
        const fresh = this.createTile({...tile, labels: {}, icons: undefined}).batches;
        for (const id of ids) for (let k = 0, key; t.batches[key = patternKey(id, k)]; k++) {
            const b = t.batches[key];
            delete t.batches[key];
            // (Another layer can still draw it: see `createTile`.)
            if (!Object.values(t.batches).includes(b)) this.freeBatch(b);
        }
        Object.assign(t.batches, fresh);
        // (What keeps a picture of the tile, as the ground of 3D terrain does, knows the tile by this number: it draws again.)
        t.uid = ++this.uids;
    }

    destroyTile(t: GLTile) {
        if (t.tex) this.gl.deleteTexture(t.tex);
        if (t.raw) this.gl.deleteTexture(t.raw);
        for (const b of new Set(Object.values(t.batches))) this.freeBatch(b);
        for (const b of Object.values(t.icons ?? {})) { this.gl.deleteVertexArray(b.vao); for (const buf of b.bufs) this.gl.deleteBuffer(buf); }
    }

    /** Copies premultiplied RGBA pixels for one image into the texture of the images that are added at runtime. */
    uploadSprite(x: number, y: number, w: number, h: number, pixels: Uint8Array, edges = true) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.spriteTex);
        // (A texture is made with zeros, not with null: Firefox warns once for a partial upload into contents that are not defined, #3059.)
        if (!this.spriteSized) { this.spriteSized = true; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.spriteSize, this.spriteSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4 * this.spriteSize ** 2)); }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        // (The empty pixel to the right and below may hold an image that was there before: a filtered edge must not read it.
        // An image that is updated in its own place cleared it when it was added.)
        if (!edges) return;
        const zero = new Uint8Array(4 * (Math.max(w, h) + 1));
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x + w, y, 1, h + 1, gl.RGBA, gl.UNSIGNED_BYTE, zero);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y + h, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, zero);
    }

    /** The texture of the images that are added at runtime, for the images of the compat entry that draw with WebGL (#2784). */
    spriteTexture() { return this.spriteTex; }

    /** Moves images to new places in a new texture of the runtime images, each move [x, y, new x, new y, w, h], on the GPU. */
    moveSprites(moves: number[][], size: number) {
        const gl = this.gl, old = this.spriteTex, fb = gl.createFramebuffer(), back = gl.getParameter(gl.FRAMEBUFFER_BINDING);
        this.spriteTex = this.newTexture();
        this.spriteSized = true;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.spriteSize = size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4 * size * size));
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0);
        for (const [x, y, nx, ny, w, h] of moves) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, nx, ny, x, y, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, back);
        gl.deleteFramebuffer(fb);
        gl.deleteTexture(old);
    }

    /**
     * Draws the style's layers (not labels) for one view: the whole map, or with 3D terrain either the flat layers
     * of one ground tile ('ground') or the layers that are drawn on the screen over the terrain: buildings, circles and
     * heatmaps ('buildings').
     */
    /** The heatmaps that are drawn after an opaque layer above them, by its index; a key -1 - i skips layer i (#3076). */
    private heatLate?: Map<number, CompiledLayer[]>;
    private layerTarget?: {fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number};
    private belowTex?: WebGLTexture;
    /**
     * Draws a layer of the type "custom" of the compat entry, and restores the GL state after it (custom-layers.ts sets
     * it). With `tile`, it draws into the picture of that ground tile, which is bound with the size `size`. `revision`
     * changes when the pictures of the ground tiles must be drawn again for the custom layers.
     */
    custom?: ((id: string, s: Scene, tile?: TileID, size?: number, sphere?: () => void) => boolean | void) & {revision?: () => string};

    /** Draws the layers other than symbol layers, or only `only`, or the layers `from` to `to` (not `to` itself). */
    private drawLayers(s: Scene, tr: Transform, bySource: Map<string, RenderItem<GLTile>[]>, target: [number, number], pass: 'all' | 'ground' | 'buildings', only?: CompiledLayer, from = 0, to = s.layers.length) {
        const gl = this.gl, zoom = tr.zoom;
        this.current = null; this.fixed = [];
        const use = (name: ProgramName) => this.use(name, tr);
        const color = (L: CompiledLayer) => {
            const c = L.p.color.dd ? [1, 1, 1, 1] : L.p.color.eval(zoom), op = L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom);
            return [c[0], c[1], c[2], c[3] * op];
        };
        // (`q` is fill-outline-color for `Batch.edge1`.)
        const colorT = (L: CompiledLayer, tz: number, q = L.p.color) => colorFactors(q, L.p.opacity, tz, zoom);

        // Returns a function that selects the pattern program for the images `names` of a batch, places them (see
        // `patTable`) and gives the program, or null when none of the images is available. A batch of one image (a
        // pattern that does not depend on the feature) takes `patternOne`, whose table has one image.
        const Z = Math.floor(zoom), fade = zoom - Z;
        const pattern = (opacity: number, sdfColor?: number[]) => {
            let last: Uniforms | undefined;
            this.fix(1, 1); this.fix(12, 1);
            this.fix(2, 1); this.fix(14, 0);
            /** `m` maps the drawn coordinates to world pixels at zoom Z (column-major 3x3). */
            return (names: readonly string[], m: number[]) => {
                const u = use(names.length > 1 ? 'pattern' : 'patternOne');
                if (u !== last) {
                    last = u;
                    this.setScreen(u.u_screen, NO_SCREEN);
                    this.set(u.u_fade, 0, opacity);
                    this.set(u.u_world, 0, 0);
                    if (sdfColor) this.setAll(u.u_color, sdfColor);
                }
                return patTable(u, names, m, !!sdfColor) ? u : null;
            };
        };
        // line-dasharray: the first 16 values (the array of the shader holds 16, #4420).
        const setDash = (u: Uniforms, dash?: number[] | null) => {
            const d = dash?.slice(0, 16) ?? [];
            if (d.length) gl.uniform1fv(u.u_dash!, d);
            this.setInt(u.u_dashN, d.length);
        };
        // The two textures of the images of patterns: the images of the sprite (u_img) and those that the style or the page
        // adds (u_img2). A program with one texture (ONE in `PATTERN_GLSL`) has the texture of its image (`custom`) in u_img.
        const bindImages = (u: Uniforms, custom: boolean) => {
            const two = !!u.u_img2, sprite = !two && custom;
            if (two) {
                gl.activeTexture(gl.TEXTURE4);
                gl.bindTexture(gl.TEXTURE_2D, this.spriteTex);
                this.setInt(u.u_img2, 4);
                this.set(u.u_tex2, this.spriteSize, this.spriteSize);
            }
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, sprite ? this.spriteTex : this.iconTex);
            this.setInt(u.u_img, 0);
            this.set(u.u_tex, sprite ? this.spriteSize : this.iconSize[0], sprite ? this.spriteSize : this.iconSize[1]);
        };
        /**
         * The table of `PAT_VS` for the images `names` of a batch, placed by `m`, which maps the drawn coordinates to world
         * pixels at zoom Z (column-major 3x3). The place of the tile in units of each image is found here in doubles: in the
         * shader the pixels of the world at a high zoom lose the fraction. `sdf`: an image that is a distance field is drawn
         * as one. False when none of the images is available, and then nothing of the batch is drawn. (The textures are bound
         * after the images are found: finding one can upload it, which binds a texture.)
         */
        const patTable = (u: Uniforms, names: readonly string[], m: number[], sdf = false) => {
            const pr = this.patRects, ps = this.patSizes, fr = (v: number) => v - Math.floor(v);
            let any = false, custom = false;
            for (let k = 0; k < names.length; k++) {
                const img = s.icon?.(names[k]), o = k * 4;
                pr[o + 2] = 0;
                if (!img) continue;
                const pw = img.width / img.pixelRatio, ph = img.height / img.pixelRatio;
                pr[o] = img.x; pr[o + 1] = img.y; pr[o + 2] = img.width; pr[o + 3] = img.height;
                ps[o] = img.custom ? -pw : pw; ps[o + 1] = sdf && img.sdf ? -ph : ph; ps[o + 2] = fr(m[6] / pw); ps[o + 3] = fr(m[7] / ph);
                any = true; custom = !!img.custom;
            }
            if (!any) return false;
            bindImages(u, custom);
            gl.uniform4fv(u.u_pr!, pr, 0, names.length * 4);
            gl.uniform4fv(u.u_ps!, ps, 0, names.length * 4);
            gl.uniformMatrix3fv(u.u_pat!, false, m);
            return true;
        };
        const tilePixels = (id: {x: number; y: number; z: number}) => {
            const px = 512 * 2 ** (Z - id.z);
            return [px / EXTENT, 0, 0, 0, px / EXTENT, 0, id.x * px, id.y * px, 1];
        };

        /** The batches of a layer in a tile: more than one when its pattern has a value for each feature (see `patternKey`). */
        const parts = (it: RenderItem<GLTile>, id: string) => {
            const r: GLBuffers[] = [];
            for (let k = 0, b; (b = it.tile.batches[patternKey(id, k)]); k++) r.push(b);
            return r;
        };
        // The ranges of the indices of a batch that are in the view (see `cellsOf` in tile.ts): the first index and the end
        // of each range, or null for the whole batch. `m` is the matrix of the tile as the program has it; `reach` is how
        // far the program moves a vertex on the ground, in tile units (the width of a line); `top` is the height of the
        // batch when the layer gives it (`Batch.lift`). A batch with no range is not drawn, and needs no state. On the
        // globe and on 3D terrain a vertex is not where the matrix alone puts it, so the whole batch is drawn.
        const cull = !this.globe && !s.terrain, gx = 1 + 8 / target[0], gy = 1 + 8 / target[1];
        const inView = (b: GLBuffers, m: ArrayLike<number>, reach = 0, top?: number): readonly number[] | null => {
            if (!b.cells || !cull) return null;
            sidesOf(m, gx, gy, this.sides);
            return cellRanges(b.cells, this.sides, reach, top);
        };
        const drawRanges = (b: GLBuffers, r: readonly number[] | null) => {
            if (b.wall) {
                gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, b.wall); gl.activeTexture(gl.TEXTURE0);
                r ??= [0, b.count];
                for (let i = 0; i < r.length; i += 2) gl.drawElements(gl.TRIANGLES, r[i + 1] - r[i], gl.UNSIGNED_INT, r[i] * 4);
                return;
            }
            if (!r) return gl.drawElements(gl.TRIANGLES, b.count, b.indexType, 0);
            const size = b.indexType === gl.UNSIGNED_SHORT ? 2 : 4;
            for (let i = 0; i < r.length; i += 2) gl.drawElements(gl.TRIANGLES, r[i + 1] - r[i], b.indexType, r[i] * size);
        };
        // (The width, the gap and the offset of the layer, as the uniforms of the line program get them below.)
        const reachOf = (L: CompiledLayer, b: GLBuffers) => b.cells ? lineReach(b.cells, Math.max(0, L.p.width.dd ? b.cells[1] : L.p.width.eval(zoom)), L.p.gap.dd ? 0 : Math.max(0, L.p.gap.eval(zoom)), L.p.offset.dd ? 0 : L.p.offset.eval(zoom)) : 0;

        // (`late` holds the heatmaps that are drawn after a layer above them, by the index of that layer: see heatLate.)
        const late = only || pass !== 'all' ? undefined : this.heatLate;
        const flush = (i: number) => { const list = late?.get(i); if (list) for (const H of list) s.layerCode?.drawHeatmap.call(this, H, tr, bySource.get(H.source!) ?? [], target, s); if (i >= 0 && i === this.fogAt && !only && pass === 'all') s.skyCode!.drawFog.call(this, s); };
        // The part of the screen that is the tile's, in the units of the first tile of the layer in work (`first`; see
        // FS_CLIP_SCREEN), and the program that has it. On the globe a tile of the first or the last row also owns the cap of
        // its pole, as the tile mask of MapLibre GL JS does (`extendToNorthPole`): a line that is clamped to 85.05° keeps the
        // half of its width past the edge (#2307). (The matrix of the screen is the same for each tile of the layer, so it is
        // made when the first tile changes. The numbers of the clip go through one array: a frame has hundreds of these
        // calls, and each made two lists.) `dx` and `dy` move the clip with the tiles of a
        // translated layer in the picture of a ground tile (see `translated` below).
        // (The helpers of the layers are made once for each call, with what changes from layer to layer in their arguments:
        // a function made in the loop of the layers, or of the batches, kept the values of each layer and each batch in an
        // object that was made in each frame, #3380.)
        let screen: Float32Array | number[] | undefined, screenOf: unknown;
        // (`e` lets two neighbor tiles overlap by so many units on the globe, only for an opaque fill. From zoom 12 its tiles
        // are not cut at their edges, and both dropped a row of pixels whose v_tile was a unit off, #5224.)
        // (`cut`: the fill ends at the sides of its tile, where it meets the next one. These sides are open: v_tile is a little off
        // at the edge, and both tiles dropped single pixels there, #5300.)
        // (A raised line clips by its tile units, as on the globe: a pixel of it is not above the tile of the ground under it.)
        const clipTo = (u: Uniforms, it: RenderItem<GLTile>, first: RenderItem<GLTile>, dx: number, dy: number, air?: boolean, e = 0, cut?: boolean) => {
            if (!air && screenOf !== first) { screenOf = first; screen = this.globe ? NO_SCREEN : screenToTile(first.matrix4, target); }
            this.setScreen(u.u_screen, air ? NO_SCREEN : screen!);
            const c = this.clip;
            if (air && !this.globe) c.set(it.clip);
            else if (this.globe) { const [x0, y0, x1, y1] = it.clip, {y, z} = it.id; c[0] = x0 || !cut ? x0 - e : -1e6; c[1] = y0 || y && !cut ? y0 - e : -1e6; c[2] = x1 < EXTENT || !cut ? x1 + e : 1e6; c[3] = y1 < EXTENT || y < 2 ** z - 1 && !cut ? y1 + e : 1e6; }
            else clipIn(first.id, it.id, it.clip, c, dx / first.scale, dy / first.scale);
            this.setAll(u.u_clip, c);
        };
        /** The color pass of a batch of a fill-extrusion layer, after the depth pass of all of its batches (see `pending` below). */
        const later = (program: ProgramName, u: Uniforms, it: RenderItem<GLTile>, m: Float32Array, sh: number[] | undefined, names: readonly string[] | undefined, b: GLBuffers, ct: Float32List, ranges: readonly number[] | null, hb: number[]) => () => {
            use(program);
            this.placeTile(u, it.id, m, sh);
            // (The walls take the height in meters to tile units as MapLibre GL JS does, whose tiles have 8192 units.)
            if (names) { patTable(u, names, tilePixels(it.id)); this.set(u.u_hf, -(2 ** it.id.z) / 2 / EXTENT); }
            this.bindDem(u, s.terrain ? s.terrain.dem(it.id) : null, s.terrain?.exaggeration ?? 0, s.terrain ? s.tr.elevation : 0);
            this.setAll(u.u_clip, it.clip);
            gl.bindVertexArray(b.vao);
            if (!b.color) { this.fix(1, 1); this.fix(12, 1); }
            this.setAll(u.u_ct, ct);
            this.set(u.u_hb, +!!b.lift, hb[0], hb[1]);
            drawRanges(b, ranges);
        };
        // (The grid of `loadingGrid` is drawn over the background layers at the bottom of the style, and below the others.)
        const gridAt = only || pass === 'buildings' || !this.loadGrid ? -1 : s.layers.findIndex(L => L.type !== 'background');
        for (let i = only ? 0 : from; i < (only ? 1 : to); i++) {
            if (i === gridAt) this.drawGrid(s, tr, bySource, target, pass);
            const L = only ?? s.layers[i];
            if (i > from) flush(i - 1);
            if (!L.visible || zoom < L.minzoom || zoom >= L.maxzoom || L.type === 'symbol' || late?.has(-1 - i)) continue;
            // (A custom layer draws on the screen, also with 3D terrain and on the globe. On the globe it gets the matrices
            // of the globe, #1431. With 3D terrain, a layer that has `renderToTerrainTile` draws into the pictures of the
            // ground tiles instead, as in MapLibre GL JS; custom-layers.ts decides, #1787.)
            if (L.type === 'custom') { if (this.custom?.(L.id, s, pass === 'ground' ? this.groundTile : undefined, target[0], () => this.sphereDepth(tr))) this.extrusionDepth = true; this.current = null; this.fixed = []; continue; }
            // (The code of the layer types heatmap, hillshade and color-relief loads on demand: until it is there, they are not drawn.)
            // (With 3D terrain a heatmap is drawn on the screen with the buildings, and not into the ground pictures, as in
            // MapLibre GL JS: see drawHeatmap.)
            if (L.type === 'heatmap') { if (pass !== 'ground') s.layerCode?.drawHeatmap.call(this, L, tr, bySource.get(L.source!) ?? [], target, s); continue; }
            if (!only && (L.type === 'fill' || L.type === 'line' && !L.raised || L.type === 'raster') && pass !== 'buildings') {
                // Layer-wide opacity and blending: the layer is drawn on its own first, so that overlapping features
                // form one surface, and that surface is then put onto the map once.
                const opacity = L.p.layerOpacity?.eval(zoom) ?? 1, blend = L.p.layerBlend.eval(zoom) as string;
                if (opacity < 1 || blend !== 'normal') {
                    if (opacity > 0) this.compositeLayer(s, tr, bySource, target, pass, L, opacity, blend);
                    continue;
                }
            }
            // A layer with the opacity 0 is not drawn, as in MapLibre GL JS: many styles hold a layer there until a zoom at which it fades in.
            // Buildings with the opacity 0 would also write their depth and hide those of a later layer (#5149).
            // (A circle can have a stroke with an opacity of its own.)
            if (L.type !== 'circle' && L.p.opacity && !L.p.opacity.dd && L.p.opacity.eval(zoom) === 0) continue;
            // (A line of a source with `heightMode` is drawn in the air, with the buildings, and not into the ground pictures.)
            const raised = (L.type === 'line' || L.type === 'circle') && L.raised ? L.raised : undefined;
            if ((L.type === 'fill-extrusion' || L.type === 'circle' && !!s.terrain || !!raised && !!s.terrain) !== (pass === 'buildings') && pass !== 'all') continue;
            const live = L.type === 'circle' ? s.live?.get(L.source!) : undefined;
            if (live) { s.anim!.drawLive.call(this, L, live, s); continue; }
            if (L.type === 'background' && this.globe && pass === 'all') {
                // On the globe the background covers the sphere, tile by tile, and not the whole canvas.
                const name = L.p.pattern.eval(zoom), place = name != null && s.icon?.(name) ? pattern(L.p.opacity.eval(zoom)) : null, one = [name];
                if (name != null && !place) continue;
                const u = place ? undefined : use('fill');
                const c = color(L);
                if (u) { this.fix(1, 1); this.fix(12, 1); this.setAll(u.u_color, c); this.setScreen(u.u_screen, NO_SCREEN); }
                gl.bindVertexArray(this.globeGrid().vao);
                const tiles = this.globeCode!.gridTiles(tr), keys = new Set(tiles.map(t => `${t.z}/${t.x}/${t.y}`));
                for (const id of tiles) {
                    const px = 512 * 2 ** (Z - id.z), uu = u ?? place!(one, [px / EXTENT, 0, 0, 0, px / EXTENT, 0, id.x * px, id.y * px, 1])!;
                    this.placeTile(uu, id, tr.tileMatrix4(id));
                    // (The clip is wider than the tile on each side: the grid ends at the edges of the tile, and v_tile there
                    // can be a little outside it. A clip at 0 and EXTENT discarded such pixels on the seam between tiles in
                    // Firefox and WebKit on Linux, #2873.)
                    this.set(uu.u_clip, -EXTENT, -EXTENT, 2 * EXTENT, 2 * EXTENT);
                    this.globeCode!.drawGrid.call(this, id, keys, true, !place && c[3] >= 1);
                }
                continue;
            }
            // A background-pattern that is set but names no image (also "") draws nothing; only an unset one draws the color.
            // On a pitched map without terrain whose view reaches past the top or bottom edge of the world (or past the
            // antimeridian without copies of the world), the color is drawn tile by tile too, so that the area beyond that
            // edge stays clear, as in MapLibre GL JS (#4554). (Other views keep the band below, which reaches the far plane:
            // the tiles end at the horizon, a row of pixels short at a pitch of 85.)
            if (L.type === 'background' && (L.p.pattern.eval(zoom) != null || !this.proj.wraps || tr.pitch > 0 && !tr.globeness && !s.terrain && tr.underside() === null
                && [[0, 0], [tr.width, 0], [0, tr.height], [tr.width, tr.height]].some(([x, y]) => { const [mx, my] = tr.screenToMerc(x, y); return my < 0 || my > 1 || !tr.copies && (mx < 0 || mx > 1); }))) {
                const name = L.p.pattern.eval(zoom), place = name != null && s.icon?.(name) ? pattern(L.p.opacity.eval(zoom)) : null, one = [name];
                if (name != null && !place) continue;
                gl.bindVertexArray(this.quad);
                // A world that does not repeat (`identity`) has its background on the world square only, as in MapLibre
                // GL JS: it is drawn tile by tile over the tiles of the view, as on a pitched map.
                if (tr.pitch > 0 || !this.proj.wraps) {
                    const u = place ? undefined : use('fill'), c = color(L);
                    if (u) { this.fix(1, 1); this.fix(12, 1); this.setAll(u.u_color, c); this.setScreen(u.u_screen, NO_SCREEN); }
                    // (On a pitched map the pattern lies on the ground in perspective. The unit quad is scaled to a tile.)
                    for (const id of tr.tileCover(0, Z)) {
                        const px = 512 * 2 ** (Z - id.z), m = tr.tileMatrix4(id);
                        for (let i = 0; i < 8; i++) m[i] *= EXTENT;
                        const uu = u ?? place!(one, [px, 0, 0, 0, px, 0, id.x * px, id.y * px, 1])!;
                        gl.uniformMatrix4fv(uu.u_matrix!, false, m);
                        this.set(uu.u_clip, -1, -1, 2, 2);
                        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                    }
                    continue;
                }
                // Screen position -> world pixels at zoom Z, about the map center.
                const k = 2 ** -fade, b = tr.turn * Math.PI / 180, cos = Math.cos(b) * k, sin = Math.sin(b) * k, w = tr.width, h = tr.height;
                const cx = tr.mx * 512 * 2 ** Z, cy = tr.my * 512 * 2 ** Z;
                const u = place!(one, [cos * w, sin * w, 0, -sin * h, cos * h, 0, cx - (cos * w - sin * h) / 2, cy - (sin * w + cos * h) / 2, 1])!;
                gl.uniformMatrix4fv(u.u_matrix!, false, [2, 0, 0, 0, 0, -2, 0, 0, 0, 0, 1, 0, -1, 1, 0, 1]);
                this.set(u.u_clip, -1, -1, 2, 2);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                continue;
            }
            if (L.type === 'background') {
                const u = use('fill');
                gl.bindVertexArray(this.quad);
                this.fix(1, 1); this.fix(12, 1);
                // Unit square -> the screen below the horizon (all of it unless the pitch is high), or above the line of
                // `underside` when the camera is below the ground: a band from v0 to v1 pixels below the map center along
                // the up of the camera, as wide as the diagonal of the screen on each side, turned by the roll.
                const under = tr.globeness ? null : tr.underside(), w = tr.width, h = tr.height, D = Math.hypot(w, h);
                const v0 = under !== null || tr.globeness ? -D : Math.max(-D, -tr.groundTop()), v1 = under ?? D;
                const r = tr.roll * Math.PI / 180, C = Math.cos(r), S = Math.sin(r);
                gl.uniformMatrix4fv(u.u_matrix!, false, [4 * D * C / w, 4 * D * S / h, 0, 0, 2 * S * (v1 - v0) / w, -2 * C * (v1 - v0) / h, 0, 0, 0, 0, 1, 0,
                    2 * (tr.cx - C * D + S * v0) / w - 1, 1 - 2 * (tr.cy + C * v0 + S * D) / h, 0, 1]);
                this.set(u.u_clip, -1, -1, 2, 2);
                this.setScreen(u.u_screen, NO_SCREEN);
                this.setAll(u.u_color, color(L));
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                continue;
            }
            let items = bySource.get(L.source!);
            if (!items) continue;
            if (L.type === 'raster' || L.type === 'hillshade' || L.type === 'color-relief') {
                if (L.type !== 'raster' && !s.layerCode) continue;
                // (`raster` and not `L` in the function below: a function of the loop that reads `L` keeps it in an object made for each layer.)
                const u = use(L.type), p = L.p, raster = L.type === 'raster';
                gl.activeTexture(gl.TEXTURE0);
                this.setInt(u.u_image, 0);
                gl.bindVertexArray(this.globe ? this.globeGrid().vao : this.quad);
                // `raster-resampling` (or `resampling`): the filter of the texture, set before each tile is drawn.
                const filter = (p.resampling.eval(zoom) ?? p.rasterResampling?.eval(zoom)) === 'nearest' ? gl.NEAREST : gl.LINEAR;
                // `raster-fade-duration`: a tile that has just arrived fades in over the tiles that stand in below it (see `fadeIn` in engine.ts).
                const fadeMs = L.type === 'raster' ? p.fadeDuration.eval(zoom) : 0, now = s.clock;
                let adjust: ((o: number) => void) | undefined, last = 1, op = 1;
                if (L.type === 'raster') {
                    const sat = p.saturation.eval(zoom), con = p.contrast.eval(zoom);
                    op = p.opacity.eval(zoom);
                    adjust = o => this.set(u.u_adjust, op * o, sat > 0 ? 1 - 1 / (1.001 - sat) : -sat, con > 0 ? 1 / (1 - con) : 1 + con);
                    adjust(1);
                    this.set(u.u_bright, p.brightnessMin.eval(zoom), p.brightnessMax.eval(zoom));
                    const h = p.hueRotate.eval(zoom) * Math.PI / 180, sn = Math.sin(h), cs = Math.cos(h);
                    this.set(u.u_spin, (2 * cs + 1) / 3, (-Math.sqrt(3) * sn - cs + 1) / 3, (Math.sqrt(3) * sn - cs + 1) / 3);
                } else s.layerCode!.demUniforms.call(this, L, u, zoom, s.tr.bearing);
                // A map at rest, at any pitch: the image (raster, hillshade or color-relief) moves by less than a pixel, so that its pixels are on the pixels of
                // the screen. An image between the pixels is blurred. The rule is that of MapLibre GL JS: the center of the
                // map goes to a whole pixel of the world (to a half pixel when the size of the map is odd).
                let snap: number[] | undefined, ref: RenderItem<GLTile> | undefined;
                const keys = new Set(this.globe ? items.filter(it => it.tile.tex && !(it.under && !(fadeMs > 0))).map(({id}) => `${id.z}/${id.x}/${id.y}`) : []);
                for (const it of items) {
                    if (!it.tile.tex || it.under && !(fadeMs > 0)) continue;
                    const o = it.born !== undefined && fadeMs > 0 ? Math.min(1, Math.max(0, (now - it.born) / fadeMs)) : 1;
                    if (o < 1) this.fading = true;
                    if (o !== last) { adjust!(o); last = o; }
                    let m = it.matrix4;
                    if (pass === 'all' && !s.glide && !this.globe) {
                        const a = -tr.turn * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), xs = tr.width % 2 / 2, ys = tr.height % 2 / 2;
                        snap ??= [tr.mx * tr.worldSize + cos * xs + sin * ys, tr.my * tr.worldSize + cos * ys + sin * xs].map(v => (v -= Math.round(v)) > 0.5 ? v - 1 : v);
                        const x = snap[0] / it.scale, y = snap[1] / it.scale;
                        m = m.slice(); m[12] += m[0] * x + m[4] * y; m[13] += m[1] * x + m[5] * y;
                    }
                    this.placeTile(u, it.id, m);
                    // On a pitched map each pixel belongs to the tile under it on the screen, in the units of the first tile drawn
                    // (`ref`; see FS_CLIP_SCREEN and u_pad in the raster shader). On a map with no pitch and on the globe v_tile decides,
                    // and the quads end at the edges: there the quads meet, and a quad that reached past its edge changed the level
                    // of the mipmap of whole tiles that are drawn at 0.71 of their size (debug/tile-raster). Hillshade and color-relief
                    // do the same (VS_DEM in layers-more.ts, #3580).
                    if (!ref) { ref = it; const flat = this.globe || !tr.pitch; this.setScreen(u.u_screen, flat ? NO_SCREEN : screenToTile(m, target)); this.set(u.u_pad, flat || it.corners ? 0 : 1 / 256); }
                    // On the globe a side of the clip at the edge of the tile is open: the grid of the tile ends there, and
                    // v_tile interpolated on the grid passes 0 or EXTENT by a little at some pixels of the edge, so that both
                    // tiles of the edge discarded them and the page showed through (#2663).
                    this.setAll(u.u_clip, this.globe ? it.clip.map((v, i) => v === (i < 2 ? 0 : EXTENT) ? (i < 2 ? -1e9 : 1e9) : v) : !tr.pitch || !ref ? it.clip : clipIn(ref.id, it.id, it.clip, this.clip));
                    if (it.tile.lat) this.setAll(u.u_latrange, it.tile.lat);
                    const q = it.corners ? cornerWeights(it.corners) : ONES;
                    if (L.type === 'raster') { gl.uniform2fv(u.u_corners!, it.corners ?? SQUARE); this.setAll(u.u_q, (q ?? ONES).slice(0, 4)); this.set(u.u_blend, (q ?? ONES)[4]); this.setAll(u.u_fold, q ? FLAT : foldOf(it.corners!)); }
                    if (L.relief) this.setAll(u.u_unpack, it.tile.unpack!);
                    gl.bindTexture(gl.TEXTURE_2D, L.relief ? it.tile.raw! : it.tile.tex);
                    // Above the pitch of `setAnisotropicFilterPitch` (20 by default), a tile of a raster source is filtered
                    // anisotropically, as in MapLibre GL JS: the far part of the map is sharper. (0x84FE is TEXTURE_MAX_ANISOTROPY_EXT.)
                    if (it.tile.mip && this.aniso) gl.texParameterf(gl.TEXTURE_2D, 0x84FE, tr.pitch > tr.aniso ? this.aniso : 1);
                    withFilter(gl, filter, () => this.globe ? this.globeCode!.drawGrid.call(this, it.id, keys, !it.corners, raster && op * o >= 1) : q && !q[4] ? gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) : this.drawSheet(), it.tile.mip ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR);
                }
                continue;
            }
            // fill-translate, line-translate and fill-extrusion-translate move the layer in pixels along the axes of
            // the map, before the projection, as MapLibre GL JS does: on a pitched map the screen distance is not the number
            // of pixels. The anchor says if the direction turns with the map (the default) or follows the screen.
            const t0 = L.type === 'fill' || L.type === 'line' || L.type === 'fill-extrusion' ? mapTranslate(L.p.translate.eval(zoom), L.p.translateAnchor.eval(zoom), pass === 'ground' ? s.tr.bearing : tr.bearing) : undefined;
            let tx = t0 ? t0[0] : 0, ty = t0 ? t0[1] : 0;
            // In the picture of a ground tile (3D terrain), the translation is in pixels of the map, not of the picture,
            // and the neighbor tiles are drawn too: each tile keeps the part that is its own before the move, so that the
            // moved parts meet at the edges (#2013). The picture has no bearing, so the bearing of the map turns the anchor viewport.
            const translated = pass === 'ground' && (tx || ty) ? this.around?.get(L.source!) : undefined;
            if (translated) { const k = 2 ** (zoom - s.tr.zoom); tx *= k; ty *= k; items = translated; }
            // (Each tile is moved by `moveTile`, and on the globe by `shiftBy` too. The clip of `clipTo` moves with a translated layer.)
            const clipX = translated ? tx : 0, clipY = translated ? ty : 0;
            const patterned = L.type === 'fill' && !!(L.p.pattern.dd || L.p.pattern.eval(zoom));
            if (patterned) {
                // The fills of all batches first, then the edges in the pattern, unless the style has an outline color
                // (drawn by the edge pass below). As in MapLibre GL JS, a later batch does not cover the edges of an earlier one.
                // (One draw call draws each batch, with the images of its features: see `patTable`. fill-opacity is in
                // u_fade.y; fill-color colors a distance-field image.)
                const own = !L.outlined, one = [L.p.pattern.dd ? '' : L.p.pattern.eval(zoom)];
                const place = pattern(L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom), L.p.color.dd ? [1, 1, 1, 1] : L.p.color.eval(zoom));
                for (const edges of own ? [false, true] : [false]) for (const it of items) for (const b of parts(it, L.id)) if (b.type === 'fill') {
                    if (edges && !b.edgeVao) continue;
                    const m = moveTile(it, tx, ty), ranges = edges ? null : inView(b, m);
                    if (ranges && !ranges.length) continue;
                    const u = place(b.pats ?? one, tilePixels(it.id));
                    if (!u) continue;
                    this.setAll(u.u_ct, colorT(L, it.tile.z ?? it.id.z));
                    this.placeTile(u, it.id, m, shiftBy(it, tx, ty));
                    clipTo(u, it, items[0], clipX, clipY, false, 0, !edges && !!b.grid);
                    this.set(u.u_world, edges ? target[0] : 0, edges ? target[1] : 0);
                    gl.bindVertexArray(edges ? b.edgeVao! : b.vao);
                    if (edges) gl.drawElements(gl.LINES, b.edgeCount!, b.indexType, 0); else drawRanges(b, ranges);
                }
                if (own) continue;
            }
            // (The walls of a layer have a program of their own, which gets the uniforms of the layer too.)
            let first = true, second = true;
            // Buildings are the one layer that needs depth sorting; everything else is painted back to front.
            const extrude = L.type === 'fill-extrusion', pending: (() => void)[] = [], coarse: (() => void)[] = [], ao = wallOcclusion(L, zoom), hb = extrude ? [L.p.height, L.p.base].map(q => q.dd ? 0 : Math.max(0, q.eval(zoom))) : [];
            // (The images of a line or an extrusion layer whose pattern does not depend on the feature, as a table of one; see `patTable`.)
            let patOne: string[] | undefined;
            let dashes: number[] | null | undefined;
            if (extrude) {
                // The fill-extrusion layers of a frame share one depth buffer, as in MapLibre GL JS, so the roof of one
                // layer hides the lower part of a building in a later layer. On 3D terrain the ground's depth is kept
                // too, so hills hide the buildings behind them.
                gl.clear(s.terrain || this.extrusionDepth ? gl.STENCIL_BUFFER_BIT : gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
                this.extrusionDepth = true;
                gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
                // Only the front faces are drawn, as in MapLibre GL JS: the inside of a wall that floats above the ground
                // of 3D terrain does not show (#2341). The roof and the outside of each wall wind clockwise on the screen
                // (see tessellateExtrusion), so the faces that WebGL calls front faces are the ones left out.
                gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
            }
            // A raised line on 3D terrain is hidden where a hill is in front of it. It writes no depth, as a flat line does not.
            if (raised && s.terrain && L.type === 'line') { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); }
            // (The batches of this layer that are outside the view, by the item that places them: the edge pass of a fill
            // leaves them out too. Two copies of the world place the batches of one tile, and one copy can be in the view.)
            let outside: Map<RenderItem<GLTile>, Set<GLBuffers>> | undefined;
            // The program whose values of the layer are set (`ready`), and the program and the zoom of the tile for which the
            // zoom part is: working these out for each tile of the layer takes time, also when `set` then sends nothing.
            let ready: unknown, lastU: unknown, zt = NaN;
            // (The batches of each tile as `parts` finds them, without a list for each tile: the key of the second batch
            // is made once for the layer. This runs for each layer of each tile in each frame, #3380.)
            const key1 = patternKey(L.id, 1), kind = extrude ? 'extrusion' : L.type;
            // (The parts of the tiles in the order of `circle-sort-key`: see `circleOrder`.)
            const steps = L.type === 'circle' && items.length > 1 ? this.circleOrder(L, items) : null;
            draw: for (let n = 0; n < (patterned ? 0 : steps?.length ?? items.length); n++) for (let k = 0, it = items[steps ? steps[n][0] : n], b; (b = nthBatch(it, L.id, key1, k)); k++) {
                // (A layer that replaced one of another type with its id: the tile still has the shapes of the old one.)
                if (b.type !== kind) break;
                // (The height of the cells of a batch whose heights the layer gives. A raised line or circle is not above its cells,
                // so its batch is drawn whole.)
                const m = moveTile(it, tx, ty), sh = shiftBy(it, tx, ty), ranges = steps ? steps[n][1] : raised ? null : inView(b, m, b.type === 'line' ? reachOf(L, b) / it.scale : 0, b.lift ? Math.max(hb[0], hb[1]) : undefined);
                if (ranges && !ranges.length) { const of = (outside ??= new Map()).get(it); if (of) of.add(b); else outside.set(it, new Set([b])); continue; }
                // (A tile that was built before its line got a pattern or dashes is built again. Until then its line is plain.)
                const pat = (b.type === 'line' || extrude) && !b.thin && !!(L.p.pattern.dd || L.p.pattern.eval(zoom));
                const building = b.wall ? 'extrusionWalls' : pat ? 'extrusionPattern' : 'extrusion';
                const program: ProgramName = b.type === 'extrusion' ? ao ? `${building}Ao` : building : b.type !== 'line' ? b.type : pat ? 'linePattern' : L.steps ? 'lineStep' : 'line', u = use(program);
                // (Also without terrain: the program keeps the heights of the last frame that had some, #5417.)
                if (extrude || b.type === 'circle' || raised === 'ground') this.bindDem(u, s.terrain ? s.terrain.dem(it.id) : null, s.terrain?.exaggeration ?? 0, s.terrain ? s.tr.elevation : 0);
                if (b.wall ? second : first || u !== ready) {
                    if (b.wall) { second = false; this.setInt(u.u_walls, 5); } else { first = false; ready = u; }
                    this.setAll(u.u_color, color(L));
                    if (extrude) {
                        // The position of the light is a distance, an azimuth and a polar angle. With the `viewport`
                        // anchor (the default) the light turns with the view; with `map` it stays at one compass direction.
                        // (The values of the light can be functions of zoom. A color is multiplied by its alpha, as in MapLibre GL JS.)
                        const light = s.light ?? {}, at = (v: unknown, kind: 'number' | 'color' | 'string', def: unknown) => compileProp(v, kind, def).eval(zoom);
                        const [r, az, polar] = at(light.position, 'string', [1.15, 210, 30]) as number[], lc = (at(light.color, 'color', '#fff') as number[]).map((v, i, c) => i < 3 ? v * c[3] : 1);
                        const a = (az + 90) * Math.PI / 180 + (lightOnMap(light, zoom) ? 0 : LIGHT_TURN * tr.bearing * Math.PI / 180), p = polar * Math.PI / 180;
                        const lx = LIGHT_X * r * Math.cos(a) * Math.sin(p), ly = LIGHT_Y * r * Math.sin(a) * Math.sin(p), lz = r * Math.cos(p);
                        this.set(u.u_lightPos, lx, ly, lz);
                        // On the globe, the light turned from east, south and up at the center of the map to the axes of
                        // the sphere (MapLibre's transformLightDirection). Here x and y of the light and of the normals have the opposite sign
                        // of MapLibre's (LIGHT_X, LIGHT_Y), and the shader turns them back. The light has the length 1 there: its distance counts in Mercator only.
                        if (this.globe) {
                            const sl = Math.sin(tr.lng * Math.PI / 180), cl = Math.cos(tr.lng * Math.PI / 180), sp = Math.sin(tr.lat * Math.PI / 180), cp = Math.cos(tr.lat * Math.PI / 180);
                            const len = Math.abs(r) || 1;
                            this.set(u.u_lightGlobe, (-lx * cl - ly * sl * sp + lz * sl * cp) / len, (ly * cp + lz * sp) / len, (lx * sl - ly * cl * sp + lz * cl * cp) / len);
                        }
                        this.set(u.u_lightColor, lc[0], lc[1], lc[2]);
                        // Without ambient-color and ambient-intensity, the color of the light and 1 - intensity stand in, and a
                        // face keeps a lower bound of its color, as in MapLibre GL JS.
                        const strength = at(light.intensity, 'number', 0.5) as number, ac = light['ambient-color'] == null ? undefined : at(light['ambient-color'], 'color', lc) as number[], ai = at(light['ambient-intensity'], 'number', NaN) as number;
                        const amb = ai >= 0 ? ai : 1 - strength, ambient = (i: number) => (ac ? ac[i] * ac[3] : lc[i]) * amb, low = (i: number) => ac || ai >= 0 ? 0 : 0.3 * (1 - lc[i]);
                        this.set(u.u_lightAmbient, ambient(0), ambient(1), ambient(2));
                        this.set(u.u_lightMin, low(0), low(1), low(2));
                        this.set(u.u_lightIntensity, strength);
                        if (ao) this.set(u.u_ao, ao[0], ao[1]);
                        this.set(u.u_gradient, L.p.gradient.eval(zoom) === false ? 0 : 1);
                        const base = L.p.color.dd ? [1, 1, 1, 1] : L.p.color.eval(zoom);
                        this.set(u.u_color, base[0] * base[3], base[1] * base[3], base[2] * base[3], L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom));
                        // fill-extrusion-roof-color, also while it transitions from or to fill-extrusion-color (see compileLayer).
                        const roof = !L.roofed && !('end' in L.p.roof) ? [0, 0, 0, 0] : L.p.roof.dd ? [1, 1, 1, 1] : L.p.roof.eval(zoom);
                        // fill-extrusion-roof-height that does not depend on the feature, with its transition (see `buildTile`).
                        this.set(u.u_rh, L.p.roofHeight.dd ? 0 : L.p.roofHeight.eval(zoom));
                        this.set(u.u_roof, roof[0] * roof[3], roof[1] * roof[3], roof[2] * roof[3], L.roofed || 'end' in L.p.roof ? 1 : 0);
                        // fill-extrusion-pattern: nothing is drawn while the image is not available. With a pattern for
                        // each feature, a feature whose image is missing is not drawn (see `PAT_VS`).
                        const name = L.p.pattern.dd ? '' : L.p.pattern.eval(zoom), img = name ? s.icon?.(name) : undefined;
                        if (name && !img) { first = true; break draw; }
                        if (img) patOne = [name];
                        this.fix(14, 0);
                    }
                    this.set(u.u_dpr, this.dpr);
                    if (b.type === 'line') {
                        dashes = L.p.dash.dd ? null : L.p.dash.eval(zoom) as number[] | null;
                        this.set(u.u_width, L.p.width.dd ? 1 : L.p.width.eval(zoom));
                        this.set(u.u_center, tr.elevation);
                        this.set(u.u_floorWidth, L.p.width.dd ? 1 : L.p.width.eval(Math.floor(zoom)));
                        this.set(u.u_gap, L.p.gap.dd ? 0 : L.p.gap.eval(zoom));
                        this.set(u.u_offset, L.p.offset.dd ? 0 : L.p.offset.eval(zoom));
                        this.set(u.u_raise, raised === 'ground' ? 2 : raised ? 1 : 0);
                        this.set(u.u_blur, L.p.blur.dd ? 0 : L.p.blur.eval(zoom));
                        setDash(u, dashes);
                        this.set(u.u_dashOffset, L.p.dashOffset.dd ? 0 : L.p.dashOffset.eval(zoom));
                        const cap = L.p.cap.dd ? 'butt' : L.p.cap.eval(zoom);
                        this.setInt(u.u_cap, cap === 'round' ? 1 : 0);
                        // (u_patSize.x is 1 for a pattern, whose images are in the table of each batch, and -1 for a gradient.
                        // As in MapLibre GL JS, line-pattern wins over line-gradient, #4918.)
                        const name = L.p.pattern.dd || !pat ? '' : L.p.pattern.eval(zoom), img = name ? s.icon?.(name) : undefined;
                        this.set(u.u_patSize, pat ? 1 : L.ramp ? -1 : 0, 1);
                        if (L.ramp && !pat) {
                            if (L.steps) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.steps)); this.setInt(u.u_stops, 3); }
                            gl.activeTexture(gl.TEXTURE0);
                            gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.ramp));
                            this.setInt(u.u_img, 0);
                            this.set(u.u_color, 1, 1, 1, L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom));
                        }
                        // Draw nothing while the image is not available. With a pattern for each feature, a feature whose image
                        // is missing is not drawn (see `PAT_VS`).
                        if (name && !img) { first = true; break draw; }
                        if (img) patOne = [name];
                        this.fix(14, 0);
                        if (pat) this.set(u.u_color, 1, 1, 1, L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom));
                    }
                    if (b.type === 'circle') {
                        // (A property with a value for each feature is in the vertices: its uniform is 1 for a color and 0 for the rest.)
                        const sc = L.p.strokeColor.dd ? [1, 1, 1, 1] : L.p.strokeColor.eval(zoom), a = sc[3] * (L.p.strokeOpacity.dd ? 1 : L.p.strokeOpacity.eval(zoom));
                        const tl = mapTranslate(L.p.translate.eval(zoom), L.p.translateAnchor.eval(zoom), tr.bearing);
                        this.set(u.u_blur, L.p.blur.dd ? 0 : L.p.blur.eval(zoom));
                        this.set(u.u_translate, tl[0], tl[1]);
                        this.set(u.u_radius, L.p.radius.dd ? 1 : L.p.radius.eval(zoom));
                        this.set(u.u_strokeWidth, L.p.strokeWidth.dd ? 0 : L.p.strokeWidth.eval(zoom));
                        this.set(u.u_stroke, sc[0], sc[1], sc[2], a);
                        this.set(u.u_pitch, +(L.p.pitchAlign.eval(zoom) === 'map'), +(L.p.pitchScale.eval(zoom) !== 'viewport'));
                        this.set(u.u_raise, raised === 'ground' ? 2 : raised ? 1 : 0);
                        // (Two cells of the terrain mesh, 64 a side, at this zoom: between its corners the mesh can be well above the ground at the center on a steep slope.)
                        this.set(u.u_lift, s.terrain && this.depthTex ? 40075016.686 / 2 ** zoom / 32 * Math.max(1, s.terrain.exaggeration) : 0);
                        this.setInt(u.u_depth, 2);
                        if (s.terrain && this.depthTex) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.depthTex); gl.activeTexture(gl.TEXTURE0); }
                    }
                }
                // The images of the batch, in one draw call (#2044). A batch none of whose images is available is not drawn.
                const names = b.thin ? undefined : b.pats ?? patOne;
                if (names && !patTable(u, names, tilePixels(it.id))) continue;
                // The dasharray of a batch of a line-dasharray with a value for each feature (#1807).
                if (b.dash) { setDash(u, b.dash); if (L.p.cap.dd) this.setInt(u.u_cap, b.round ? 1 : 0); } else if (dashes) setDash(u, b.thin ? null : dashes);
                this.placeTile(u, it.id, m, sh);
                const solid = !!this.globe && program === 'fill' && !b.color && color(L)[3] === 1;
                if (b.type === 'fill' || b.type === 'line') clipTo(u, it, items[0], clipX, clipY, !!raised, solid ? 8 : 0, b.type === 'fill' && !!b.grid); else this.setAll(u.u_clip, it.clip);
                gl.bindVertexArray(b.vao);
                if (u !== lastU) { lastU = u; zt = NaN; }
                // Attributes without a buffer read these constants, so shaders need no variants.
                if (!b.color) { this.fix(1, 1); this.fix(12, 1); }
                if (!b.scalar) { this.fix(3, 1); this.fix(5, 1); }
                if (b.thin) this.fix(4, 0);
                if ((b.type === 'circle' || extrude) && !(b.stroke! & 1)) this.fix(4, 1);
                // (A batch without roof shapes reads -1 for the part of the roof height: its vertices keep their heights.)
                if (extrude && !(b.stroke! & 2)) this.fix(7, -1);
                if (b.type === 'circle' && !(b.stroke! & 2)) this.fix(6, 0);
                // A number of `Batch.feat` that the batch does not have reads 0. (A custom layer can leave another value
                // at these locations. An attribute with a buffer does not read the value.)
                // (The factors depend on the zoom of the tile alone in a frame: see paintT.)
                const tz = it.tile.z ?? it.id.z, p = L.p, ct = colorT(L, tz);
                if (tz !== zt) {
                    zt = tz;
                    this.setAll(u.u_ct, ct);
                    if (b.type === 'line') this.set(u.u_zt, paintT(p.width, tz, zoom), paintT(p.blur, tz, zoom), paintT(p.gap, tz, zoom), paintT(p.offset, tz, zoom));
                    else if (b.type === 'circle') this.set(u.u_zt, paintT(p.radius, tz, zoom), paintT(p.strokeWidth, tz, zoom), paintT(p.blur, tz, zoom), paintT(p.strokeColor.dd ? p.strokeColor : p.strokeOpacity, tz, zoom));
                }
                if (b.type === 'line' || b.type === 'circle') for (let l = 7; l < 12; l++) this.fix(l, 0);
                if (b.type === 'circle' && !(b.stroke! & 1)) this.fix(10, 1);
                if (b.type === 'line' || b.type === 'circle') {
                    this.set(u.u_scale, it.scale);
                    this.set(u.u_cam, tr.cameraDistance);
                }
                if (b.type === 'line') {
                    // Dashes are sized at whole zoom levels so they stretch, rather than crawl, while zooming.
                    this.set(u.u_dashScale, it.scale / 2 ** (zoom - Math.floor(zoom)));
                }
                if (extrude) {
                    this.set(u.u_hb, +!!b.lift, hb[0], hb[1]);
                    // Depth first, color second: translucent buildings then blend once, with the nearest surface only.
                    gl.colorMask(false, false, false, false);
                    drawRanges(b, ranges);
                    gl.colorMask(true, true, true, true);
                    const draw = later(program, u, it, m, sh, names, b, ct, ranges, hb);
                    pending.push(draw);
                    // (`w`: the farthest corner of the tile. 8 steps of the depth buffer are `8 * w * w / near / 2 ** 24` pixels there.)
                    const near = tr.nearPlane(), w = near < tr.cameraDistance / 10 ? Infinity : Math.max(...[0, 1, 2, 3].map(c => tr.projectTile(it.id, (c & 1) * EXTENT, (c >> 1) * EXTENT)[2]));
                    if (8 * w * w / near / 2 ** 24 > COARSE * tr.pixelsPerMetre) coarse.push(draw);
                } else drawRanges(b, solid && this.globe!.center && b.grid ? [0, b.grid as number] : ranges);
            }
            if (L.type === 'fill' && L.p.antialias.eval(zoom) !== false) {
                // Edge pass: the style's outline color if it has one, otherwise the fill's own color as antialiasing. As in
                // MapLibre GL JS, fill-antialias false draws no edges, also with a fill-outline-color.
                // An outline color or an opacity that depends on the feature is in the edge colors of the batch (`Batch.edge`).
                const oc = L.p.outline.eval(zoom), explicit = L.outlined, op = L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom);
                const col = explicit ? [oc[0], oc[1], oc[2], oc[3] * op] : color(L), each = [1, 1, 1, op];
                for (let n = 0; n < items.length; n++) for (let k = 0, it = items[n], b; (b = nthBatch(it, L.id, key1, k)); k++) {
                    if (!b.edgeVao || outside?.get(it)?.has(b) || explicit && !b.edge && col[3] <= 0) continue;
                    const u = use('edge');
                    this.setAll(u.u_color, b.edge ? each : col);
                    this.set(u.u_world, target[0], target[1]);
                    this.set(u.u_attr, b.edge || b.color && !explicit ? 1 : 0);
                    this.setAll(u.u_ct, colorT(L, it.tile.z ?? it.id.z, b.edge ? L.p.outline : L.p.color));
                    this.placeTile(u, it.id, moveTile(it, tx, ty), shiftBy(it, tx, ty));
                    clipTo(u, it, items[0], clipX, clipY);
                    gl.bindVertexArray(b.edgeVao);
                    gl.drawElements(gl.LINES, b.edgeCount!, b.indexType, 0);
                }
            }
            if (extrude) {
                // Color pass: only the nearest surface, and each pixel once. Touching walls and stacked building parts
                // share depths exactly; without the stencil they would blend twice in a speckled pattern.
                gl.enable(gl.STENCIL_TEST);
                gl.stencilFunc(gl.NOTEQUAL, 1, 0xff);
                gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
                // The color pass is pulled toward the camera by 8 steps of the depth buffer, so that a surface passes LEQUAL
                // against the depth that it wrote in the depth pass. On Apple GPUs the two passes differ by a few steps in
                // places, and roofs and walls failed there and let the ground show through in blocks and stripes (#3738).
                // Measured on an Apple M4 in WebKit, Chromium and Firefox: 1 step left stripes on walls in WebKit, 8 removed
                // them, and 16 gave the same image as 8. MapLibre GL JS sets no offset here and shows the same blocks.
                // (The tiles where 8 steps are more than COARSE meters, and all tiles while the near plane is close, are drawn without the offset first: of two far walls that nearly touch,
                // both were within 8 steps, and the first one drawn hid the nearer one, #5494. The pass with the offset draws the pixels that are still open in the stencil.)
                gl.depthMask(false);
                gl.enable(gl.POLYGON_OFFSET_FILL);
                gl.polygonOffset(0, 0); for (const draw of coarse) draw();
                gl.polygonOffset(0, -8); for (const draw of pending) draw();
                gl.disable(gl.POLYGON_OFFSET_FILL);
                gl.depthMask(true);
                gl.disable(gl.STENCIL_TEST);
                gl.disable(gl.DEPTH_TEST);
                gl.disable(gl.CULL_FACE);
            }
            if (raised && s.terrain && L.type === 'line') { gl.depthMask(true); gl.disable(gl.DEPTH_TEST); }
        }
        if (!only) flush(to - 1);

        this.current = null;
    }

    /** True once a fill-extrusion or '3d' custom layer of this frame has the depth buffer, which was cleared for it: later layers keep it. */
    private extrusionDepth = false;
    private uids = 0;
    /** The indices of the walls of buildings, four vertices each, for `quadCount` walls. */
    private quads?: WebGLBuffer; private quadCount = 0;
    /** The sides of the view for the tile in work (see `sidesOf`). */
    private sides = new Float64Array(20);
    /** The clip of the tile in work, for `u_clip`. */
    private clip = new Float32Array(4);
    private current: Program | null = null;
    /** The constants of the attributes without a buffer that `fix` has set. The code of a page (a custom layer) can change them, so each call of `drawLayers` starts without any. */
    private fixed: number[] = [];
    /** Gives an attribute without a buffer the value `v` in each of its components. */
    private fix(i: number, v: number) { if (this.fixed[i] !== v) this.gl.vertexAttrib4f(i, v, v, v, this.fixed[i] = v); }
    /** Sets a uniform of one to four numbers, unless it has them (see `Uniform`). */
    private set(l: Uniform | undefined, x: number, y?: number, z?: number, w?: number) {
        if (!l || l.x === x && l.y === y && l.z === z && l.w === w) return;
        const gl = this.gl;
        l.x = x; l.y = y; l.z = z; l.w = w;
        if (w !== undefined) gl.uniform4f(l, x, y!, z!, w); else if (z !== undefined) gl.uniform3f(l, x, y!, z); else if (y !== undefined) gl.uniform2f(l, x, y); else gl.uniform1f(l, x);
    }
    private setAll(l: Uniform | undefined, v: ArrayLike<number>) { this.set(l, v[0], v[1], v[2], v[3]); }
    /** Sets `u_screen`, unless it has this very list: a list that a uniform has is not written again. */
    private setScreen(l: Uniform | undefined, m: Float32Array | number[]) { if (l && l.m !== m) this.gl.uniformMatrix3fv(l, false, l.m = m); }
    private setInt(l: Uniform | undefined, x: number) { if (l && l.x !== x) this.gl.uniform1i(l, l.x = x); }
    /** Selects a program, telling it the size of the view being drawn (the screen, or a terrain tile's texture). */
    private use(name: ProgramName, tr: Transform) {
        const p = this.ready(name);
        if (p !== this.current) {
            this.gl.useProgram(p.prog);
            this.set(p.u.u_view, tr.width, tr.height);
            this.current = p;
        }
        const g = this.globe, gl = this.gl;
        if (g && p.u.u_globe && p.frame !== this.frame) {
            p.frame = this.frame;
            gl.uniformMatrix4fv(p.u.u_globe!, false, g.m);
            this.setAll(p.u.u_horizon, g.horizon);
            this.set(p.u.u_globeness, g.t);
            if (p.u.u_cosLat) this.set(p.u.u_cosLat, g.cosLat);
            if (g.center) { this.setAll(p.u.u_globeAt, g.center.at); this.setAll(p.u.u_globeCenter, g.center.o); }
        }
        return p.u;
    }

    /**
     * The matrix of a tile, and with the globe the place of the tile on the sphere, moved by `shift` tile units
     * (`*-translate`): from the map center, on the copy of the world whose middle of the tile is nearest to it.
     */
    private placeTile(u: Uniforms, id: TileID, m: Float32Array | number[], shift?: number[]) {
        this.gl.uniformMatrix4fv(u.u_matrix!, false, m);
        if (this.globe && u.u_tileMerc) {
            const n = 2 ** id.z, d = 1 / n / EXTENT, c = this.globe.center, x = id.x / n + id.w - (c?.x ?? 0);
            this.set(u.u_tileMerc, x - (c ? Math.round(x + 0.5 / n) : 0) + (shift?.[0] ?? 0) * d, id.y / n - (c?.y ?? 0) + (shift?.[1] ?? 0) * d, d, d);
        }
    }

    /**
     * `loadingGrid` (#3945): a grid of 16 by 16 cells, with lines 1.5 CSS pixels wide, on each tile of the view (`gridTiles`) where no
     * source has a tile, nor a tile of another zoom that stands in (a source of hillshade or color-relief layers counts only
     * in a map without another source), so that the movement of the camera shows before the tiles
     * arrive. A slot that becomes blank while the view is at rest gets its grid after 250 ms, with a fade of 150 ms, so that
     * tiles that come soon do not make it flash; one that becomes blank while the view moves gets it at once (#4297). It is drawn with the program `grid`, one draw for each tile, with the matrix of the tile, so it follows the
     * pitch and the globe, and with 3D terrain it is in the picture of the ground tile. A map without a source of tiles draws none.
     */
    private drawGrid(s: Scene, tr: Transform, bySource: Map<string, RenderItem<GLTile>[]>, target: [number, number], pass: string) {
        // (A tile of a source of hillshade or color-relief layers does not cover a slot, unless the map has no other source
        // of tiles: shading alone does not show that the map is still loading, #4102.)
        const gl = this.gl, all = [...bySource].filter(([, l]) => !l[0]?.corners), dem = new Set(s.layers.filter(L => L.type === 'hillshade' || L.type === 'color-relief').map(L => L.source));
        const own = all.filter(([k]) => !dem.has(k)), lists = (own.length ? own : all).map(([, l]) => l);
        const ground = pass === 'ground', seen = this.gridSince, slots = !lists.length ? [] : ground ? [{...this.groundTile!, w: 0}] : s.gridTiles ?? [];
        // (A slot is covered where an item overlaps it, in the units of the tiles of the slot: a stand-in has its part in `clip`.)
        const blank = slots.filter(id => lists.every(l => !l.some(({id: t, clip: c}) => {
            const k = 2 ** (id.z - t.z) / EXTENT, x = t.x * EXTENT, y = t.y * EXTENT;
            return t.w === id.w && (x + c[0]) * k < id.x + 1 && (x + c[2]) * k > id.x && (y + c[1]) * k < id.y + 1 && (y + c[3]) * k > id.y;
        })));
        // (The slots that are not blank any more are forgotten. The pictures of the ground come one by one, so there each forgets its own.)
        if (!ground || seen.size > 500) this.gridSince = new Map(); else if (!blank.length) seen.delete('0/' + this.groundTile!.key);
        if (!blank.length) return;
        // (A frame whose program `grid` has not linked yet draws no grid and asks for the next frame. The picture of a ground
        // tile is kept until its tiles change, so it waits for the link.)
        const linked = ground || this.linked('grid'), now = performance.now(), show: [TileID, number][] = [];
        for (const id of blank) {
            const key = id.w + '/' + id.key, since = seen.get(key) ?? (s.glide ? -Infinity : now), age = now - since;
            this.gridSince.set(key, since);
            if (age < GRID_WAIT + GRID_FADE || !linked) this.gridNext = Math.min(this.gridNext, Math.max(since + GRID_WAIT, now));
            if (age > GRID_WAIT && linked) show.push([id, Math.min(1, (age - GRID_WAIT) / GRID_FADE)]);
        }
        if (!show.length) return;
        let c = this.loadGrid;
        if (c === true) {
            // The color of the background a quarter of the way toward a middle gray: darker on a light background and lighter on a dark one.
            const B = s.layers.find(L => L.type === 'background' && L.visible && !L.p.color.dd), b = B ? B.p.color.eval(tr.zoom) as number[] : [1, 1, 1];
            c = b.slice(0, 3).map(v => v * 0.75 + 0.12).concat(1);
        }
        const u = this.use('grid', tr);
        // (In the picture of a ground tile, a pixel of the picture is about a CSS pixel of the map.)
        this.set(u.u_width, ground ? 1.5 : 1.5 * this.dpr);
        if (!this.gridVao) {
            const v: number[] = [];
            for (let i = 0; i < 256; i++) for (const k of [0, 1, 16, 16, 1, 17]) v.push((i % 16 + k % 16) * 256, ((i >> 4) + (k >> 4)) * 256);
            gl.bindVertexArray(this.gridVao = gl.createVertexArray()!);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        }
        gl.bindVertexArray(this.gridVao);
        for (const [id, k] of show) {
            const [r, g, b, a] = c as number[];
            this.setAll(u.u_color, [r, g, b, a * k]);
            this.placeTile(u, id, tr.tileMatrix4(id));
            gl.drawArrays(gl.TRIANGLES, 0, 1536);
        }
    }

    /**
     * Writes the depth of the sphere of the globe, as `_renderTilesDepthBuffer` of MapLibre GL JS does before the 3D
     * layers of a globe without 3D terrain, so that the sphere hides a '3d' custom layer behind it (#3955). The depth is
     * that of the buildings (toClip3D), which the custom layers get too (see `inputs` in custom-layers.ts).
     */
    private sphereDepth(tr: Transform) {
        const gl = this.gl;
        if (!this.globe) return;
        const u = this.use('sphere', tr);
        // (50 m under the ground up to zoom 12, and less above: a layer that computes places on the ground in 32 bits, as those of deck.gl
        // do, is up to some meters off, and the sphere hid parts of it, #5391. The ground of MapLibre GL JS sinks more between its points.)
        this.set(u.u_sink, 50 * Math.min(1, 2 ** (12 - tr.zoom)));
        gl.colorMask(false, false, false, false);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        // (Pushed back, or the fog, whose depth is that of the true sphere, loses to these cells in flecks near the horizon. The base state turns it off.)
        gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 2);
        this.drawSphere(u, tr, true);
        gl.colorMask(true, true, true, true);
    }

    /** The last visible layer on the ground, which the fog is drawn over (`drawFog` of sky.ts; the mesh of 3D terrain draws the fog itself). -1 when the frame has no fog. */
    private fogAt = -1;

    /** Draws the tiles of the sphere with the program of `u`. */
    private drawSphere(u: Uniforms, tr: Transform, overlap = false) {
        const tiles = this.globeCode!.gridTiles(tr), keys = new Set(tiles.map(t => `${t.z}/${t.x}/${t.y}`));
        this.gl.bindVertexArray(this.globeGrid().vao);
        for (const id of tiles) { this.placeTile(u, id, tr.tileMatrix4(id)); this.globeCode!.drawGrid.call(this, id, keys, true, overlap); }
    }

    /** The grid of the globe (`globeMesh` in globe.ts), made at its first use. */
    private globeGrid() {
        return this.globeMesh ??= this.globeCode!.globeMesh(this.gl);
    }

    /** Draws a picture that is not convex, or is blended toward bilinear, in Mercator on a grid of 16 x 16 cells (see foldOf), made at its first use. */
    private drawSheet() {
        const gl = this.gl;
        if (!this.sheet) {
            const v: number[] = [];
            for (let i = 0; i < 256; i++) for (const k of [0, 1, 16, 16, 1, 17]) v.push((i % 16 + k % 16) / 16, ((i >> 4) + (k >> 4)) / 16);
            gl.bindVertexArray(this.sheet = gl.createVertexArray()!);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        }
        gl.bindVertexArray(this.sheet);
        gl.drawArrays(gl.TRIANGLES, 0, 1536);
        gl.bindVertexArray(this.quad);
    }

    private compositeLayer(s: Scene, tr: Transform, bySource: Map<string, RenderItem<GLTile>[]>, target: [number, number], pass: 'all' | 'ground' | 'buildings', L: CompiledLayer, opacity: number, blend: string) {
        const gl = this.gl, [w, h] = target, back = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
        let t = this.layerTarget;
        if (!t || t.w !== w || t.h !== h) {
            if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
            const tex = this.newTexture(), fb = gl.createFramebuffer()!;
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            t = this.layerTarget = {fb, tex, w, h};
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        // The texture that is drawn into must not stay bound: a layer that binds no texture of its own (a plain line)
        // would then read from the texture it draws to, and WebGL refuses the draw.
        gl.bindTexture(gl.TEXTURE_2D, null);
        this.drawLayers(s, tr, bySource, target, pass, L);
        gl.bindFramebuffer(gl.FRAMEBUFFER, back);
        const u = this.use('composite', tr), mode = BLEND_MODES.indexOf(blend) + 1;
        this.setInt(u.u_mode, mode);
        if (mode) {
            // These modes compute the result from the colors underneath, so those are copied and the output replaces them.
            this.belowTex ??= this.newTexture();
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.belowTex);
            gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, w, h, 0);
            this.setInt(u.u_below, 1);
            gl.disable(gl.BLEND);
        }
        // Colors are premultiplied. Multiply works from the copy too: a blend function (DST_COLOR, ONE_MINUS_SRC_ALPHA)
        // is exact only over opaque pixels and draws nothing over a transparent backdrop (#2720).
        if (blend === 'screen') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
        else if (blend === 'plus-lighter') gl.blendFunc(gl.ONE, gl.ONE);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        this.setInt(u.u_layer, 0);
        this.set(u.u_opacity, opacity);
        gl.bindVertexArray(this.quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.BLEND);
        this.current = null;
    }

    /** The density picture of a heatmap (see `drawHeatmap` in layers-more.ts). */
    private declare heatTarget?: {fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number};
    private ramps = new Map<Uint8Array | Float32Array, WebGLTexture>();
    private rampLayers?: CompiledLayer[];
    /**
     * The texture of a color ramp (heatmap colors, line gradients, the colors of a `color-relief` layer), made on
     * first use. A `Float32Array` gives a texture of one number for each pixel (the elevations of a `color-relief` layer).
     * When the list of layers changes, `dropRamps` deletes the textures of ramps that no layer has any more (#591).
     */
    private rampTexture(pixels: Uint8Array | Float32Array): WebGLTexture {
        const gl = this.gl;
        let ramp = this.ramps.get(pixels);
        if (!ramp) {
            // (A browser filters a texture of floats only with an extension, and the shader reads single pixels.)
            const bytes = pixels instanceof Uint8Array;
            ramp = this.newTexture(bytes ? gl.LINEAR : gl.NEAREST);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            if (bytes) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pixels.length / 4, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, pixels.length, 1, 0, gl.RED, gl.FLOAT, pixels);
            this.ramps.set(pixels, ramp);
        }
        return ramp;
    }
    private dropRamps(layers: CompiledLayer[]) {
        if (layers === this.rampLayers) return;
        this.rampLayers = layers;
        const keep = new Set(layers.flatMap(L => [L.ramp, L.relief, L.steps]));
        for (const [pixels, tex] of this.ramps) if (!keep.has(pixels)) { this.gl.deleteTexture(tex); this.ramps.delete(pixels); }
    }
    private declare floatTargets?: boolean;

    /** Points a terrain-aware program at the heights under the tile about to be drawn. */
    private bindDem(u: Uniforms, dem: DemRef | null, exaggeration: number, level = 0) {
        const gl = this.gl;
        this.set(u.u_exag, dem ? exaggeration : 0);
        this.set(u.u_level, level);
        this.setInt(u.u_dem, 1);
        if (!dem) return;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, dem.tex);
        gl.activeTexture(gl.TEXTURE0);
        this.setAll(u.u_demRect, dem.rect);
        this.setAll(u.u_unpack, dem.unpack);
    }

    private drapes = new Map<string, {tex: WebGLTexture; size: number; signature: string; labels?: string; used: number; /** When the picture was last made. */ at?: number; light?: number; shift?: string; /** Made at half the size while the camera moved. */ rough?: boolean; /** When the grid of `loadingGrid` in it changes next (see `gridNext`). */ grid?: number}>();
    private frame = 0;
    private grid?: {vao: WebGLVertexArrayObject; count: number; /** For each skirt vertex, the grid vertex it hangs from. */ skirt: number[]};
    private meshHeights = new Map<string, {buffer: WebGLBuffer; version: number; used: number}>();


    /** Ground textures that are not in use, by size, to be used again. */
    private sparePictures = new Map<number, WebGLTexture[]>();
    /** Gives the memory of the GPU back at once. Without this, a map that was removed keeps it until the browser collects the context. */
    destroy() { if (!this.gl.isContextLost()) this.gl.getExtension(LOSE_CONTEXT)?.loseContext(); }

    private drapeWaits = new Map<string, number>();
    private gap = 33;
    private drapedAt = 0;


    private depthTex?: WebGLTexture; private depthFbo?: WebGLFramebuffer; private depthSize = '';

    /** Draws a frame. Returns true if some terrain pictures are still out of date or a raster tile fades in, so another frame is wanted. */
    render(s: Scene): boolean {
        this.iconsBehind = false;
        this.gridNext = Infinity;
        const gl = this.gl, tr = s.tr;
        // MapLibre GL JS filters icons while the map zooms or rotates, but not while it pans (`atlasInterpolation`).
        const zb = tr.zoom + ',' + tr.bearing, now = performance.now();
        if (zb !== this.zoomBearing) { if (this.zoomBearing) this.turnedAt = now; this.zoomBearing = zb; }
        // (The engine draws once more when its 200 ms of settling end, and that frame is at rest: the window ends with `s.moving`.)
        this.turning = !!s.moving && now - this.turnedAt < 200;
        // (Before the first program is linked, so that `halo` links with the others; see `ready`.)
        if (s.globe) this.linkGlobe(tr.globe!);
        // The shaders compile from the first frame on, after that frame has requested its tiles (#390): in some browsers
        // (Safari) `compileShader` itself takes time on this thread.
        this.linkNew(s);
        this.frame++;
        this.dropRamps(s.layers);
        this.prepareSlopes(s);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        this.debug?.code.begin.call(this);
        // (The pictures of the ground tiles are flat, also on the globe: only the mesh that shows them is on the sphere.)
        this.globe = undefined;
        const behind = s.terrain ? s.terrain.code.updateDrapes.call(this, s) : false;
        this.globe = s.globe;
        // The glyphs that the placement drew on the canvas go to the atlas before the first draw on the screen, so that the
        // frame is one pass on the GPU (see `keep`).
        if (this.sdfVersion !== s.atlas.version) this.glyphs(s.atlas);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        // (The overdraw view starts from black, as in MapLibre GL JS.)
        gl.clearColor(0, 0, 0, +!!this.debug?.linked);
        gl.clear(this.keep ? gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT : gl.COLOR_BUFFER_BIT);
        // (While the code of the sky loads, the place above the horizon of Mercator has `horizon-color`, and the page does not
        // show through it. With roll the horizon is not level, and nothing is painted.)
        if (s.skyWaits && !s.globe && !tr.roll) {
            const [r, g, b, a] = skyValues(s.sky!, tr.zoom, tr.pitch).horizon;
            gl.clearColor(r * a, g * a, b * a, a);
            gl.enable(gl.SCISSOR_TEST);
            gl.scissor(0, (tr.height - tr.cy + tr.horizon()) * this.canvas.height / tr.height, 1e6, 1e6);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.disable(gl.SCISSOR_TEST);
        }
        this.current = null;
        this.extrusionDepth = false;
        s.skyCode?.drawSky.call(this, s);
        const target: [number, number] = [this.canvas.width, this.canvas.height];
        const use = (name: ProgramName) => this.use(name, tr);

        // Labels are drawn above the last symbol layer that has labels (`above` is the index after it). Without 3D
        // terrain, a visible layer of another type between two symbol layers with labels splits them, as in MapLibre GL
        // JS: the labels of the layers before it are drawn below it and the others over it. Each part costs its own
        // draw calls, so symbol layers next to each other share one. The layers after `above` are drawn over all
        // labels: their icons that the tiles have in buffers and, without 3D terrain, the layers of other types. (With
        // 3D terrain, the layers on the ground are pictures on the terrain and stay below all labels.)
        const shown = (L: CompiledLayer) => L.visible && tr.zoom >= L.minzoom && tr.zoom < L.maxzoom;
        this.fogAt = s.skyCode?.fogLayer(s, shown) ?? -1;
        // `first` is the first shown symbol layer before `above`, with labels or only icons in buffers, so that a layer of
        // another type after a symbol layer of buffered icons splits the parts too and is drawn over those icons (#4422).
        let above = 0, first = -1;
        s.layers.forEach((L, i) => { if (L.type === 'symbol' && shown(L)) { if (first < 0) first = i; if (s.live?.has(L.source!) || s.items.get(L.source!)?.some(it => it.tile.labels[L.id]?.length)) above = i + 1; } });
        if (first >= above) first = -1;
        // MapLibre GL JS draws an opaque fill or background (one color, opacity 1, no pattern) in its opaque pass before
        // the other layers, and a heatmap ignores the depth buffer there, so a heatmap is drawn over the opaque layers
        // above it, up to the first fill extrusion or layer blend. The heatmap is drawn here after the last of them, in
        // the same part of the labels (#3076). With 3D terrain MapLibre GL JS has no opaque pass.
        this.heatLate = undefined;
        if (!s.terrain) s.layers.forEach((H, i) => {
            if (H.type !== 'heatmap' || !shown(H)) return;
            let last = -1;
            for (let j = i + 1; j < s.layers.length; j++) {
                const M = s.layers[j], p = M.p, z = tr.zoom;
                if (M.type === 'fill-extrusion' || M.type === 'symbol' && shown(M) || p.layerBlend && p.layerBlend.eval(z) !== 'normal') break;
                if (!shown(M) || M.type !== 'fill' && M.type !== 'background' || p.color.dd || p.opacity.dd || p.pattern.dd || p.pattern.eval(z) || (p.layerOpacity?.eval(z) ?? 1) < 1) continue;
                if (p.color.eval(z)[3] === 1 && p.opacity.eval(z) === 1) last = j;
            }
            if (last < 0) return;
            const m = this.heatLate ??= new Map();
            m.set(-1 - i, []).set(last, [...m.get(last) ?? [], H]);
        });
        // The paint values of each symbol layer that are the same for the whole layer, at the zoom of the map in this frame,
        // so that they transition as in MapLibre GL JS and a change needs no new tiles (#972). A value for each feature is in the tile.
        const at = (q: Prop) => q.dd ? undefined : q.eval(tr.zoom);
        if (s.labels.length) this.paint = new Map(s.layers.filter(L => L.type === 'symbol').map(({id, p}) => [id, [at(p.color), at(p.haloColor), at(p.haloWidth), at(p.haloBlur), at(p.opacity),
            at(p.iconColor), at(p.iconHalo), at(p.iconHaloWidth), at(p.iconHaloBlur), at(p.iconOpacity)]]));
        // The halo of the globe (its atmosphere) is drawn over the layers below the first symbol layer and under the
        // labels and the icons, so that it does not fade the labels near the edge of the globe (#4097). MapLibre GL JS
        // draws it after all layers. (The code of the halo is in the part of the globe, #2596.)
        let halo = !!(s.globe && s.sky);
        const drawHalo = () => { if (halo) this.globeCode!.drawHalo.call(this, s, HALO_STYLE); halo = false; };
        if (s.terrain) {
            s.terrain.code.drawTerrain.call(this, s); s.terrain.code.terrainDepth.call(this, s); this.drawLayers(s, tr, s.items, target, 'buildings');
            drawHalo();
            this.drawLabels(s, s.labels, 0, above);
        } else {
            // Only the first visible layer after a group of symbol layers ends the group. A road drawn in many
            // layers between labels used to start an empty pass of labels for each layer after the first (#4612).
            const cuts = [0];
            let afterSymbols = true;
            for (let i = first + 1; i < above; i++) {
                const layer = s.layers[i];
                if (layer.type === 'symbol') afterSymbols = true;
                else if (afterSymbols && shown(layer)) { cuts.push(i); afterSymbols = false; }
            }
            cuts.push(above);
            let part: Map<string, number> | undefined;
            if (cuts.length > 2) {
                part = new Map();
                for (let k = 0; k + 1 < cuts.length; k++) for (let i = cuts[k]; i < cuts[k + 1]; i++) part.set(s.layers[i].id, k);
            }
            for (let k = 0; k + 1 < cuts.length; k++) {
                this.drawLayers(s, tr, s.items, target, 'all', undefined, cuts[k], cuts[k + 1]);
                if (first >= 0) drawHalo();
                this.drawLabels(s, part ? s.labels.filter(l => (part.get(l.layer) ?? cuts.length - 2) === k) : s.labels, cuts[k], cuts[k + 1]);
            }
        }

        // The layers above the labels, each in its place: icons of symbol layers and, without terrain, other layers.
        for (let i = above; i < s.layers.length; i++) {
            if (s.layers[i].type === 'symbol') { if (shown(s.layers[i])) drawHalo(); this.drawIcons(s, tr, i, i + 1); }
            else if (!s.terrain) this.drawLayers(s, tr, s.items, target, 'all', undefined, i, i + 1);
        }

        drawHalo();
        this.debug?.code.end.call(this, s);
        gl.bindVertexArray(null);
        const fading = this.fading; this.fading = false;
        return behind || fading;
    }


    /**
     * Draws placed labels layer by layer, as MapLibre GL JS does: the icons of a layer, then its text in one pass for the
     * halos and one for the fill, or in one pass for both when the halo is at most a pixel wide (#5323), so that an icon of a later layer is drawn over the text of an earlier one (#2750). The
     * labels come sorted by layer (`Engine`), the icons and the text each go to the GPU in one upload, and each layer
     * draws its range of them. A program switch happens only where a layer has both kinds or the kind changes. The
     * icons that the tiles of the layers `start` to `end` (not `end` itself) have in buffers are drawn in the same order,
     * before the labels of their layer, so that they too cover the labels of earlier layers (#2754).
     */
    private drawLabels(s: Scene, labels: Placed[], start: number, end: number) {
        const gl = this.gl, use = (name: ProgramName) => this.use(name, s.tr);
        if (!labels.length) { this.drawIcons(s, s.tr, start, end); return; }
        // The first label of each layer, and the end.
        const cuts = [0];
        for (let j = 1; j < labels.length; j++) if (labels[j].layer !== labels[j - 1].layer) cuts.push(j);
        cuts.push(labels.length);
        // Style-sheet icons and images added at runtime live in different textures: the first go first in the buffer.
        // (`plainAt`, `customAt` and `textAt` have the start of the range of each layer, and the end.)
        const plainAt: number[] = [], customAt: number[] = [], textAt: number[] = [];
        this.iconQuads(labels, false, s.icon, s, cuts, plainAt);
        const icons = this.iconQuads(labels, true, s.icon, s, cuts, customAt, plainAt[plainAt.length - 1]);
        // The first label of each part of the text that is drawn by itself: a layer, or in a layer with two passes whose texts can
        // overlap, the labels of one `symbol-sort-key`. `parts` has the place of each layer in it, and `once` whether it has one pass.
        const texts: number[] = [], parts: number[] = [], once: boolean[] = [], {at: index, byId} = this.indexOf(s.layers);
        for (let g = 0; g + 1 < cuts.length; g++) {
            const p = byId.get(labels[cuts[g]].layer)?.p, w = p?.haloWidth, gap = p?.spacing;
            parts.push(texts.length); texts.push(cuts[g]);
            if (!(once[g] = !!w && !w.dd && w.eval(s.tr.zoom) <= 1 && !(gap && !gap.dd && gap.eval(s.tr.zoom) < 0)) && p?.sortKey?.dd)
                for (let j = cuts[g] + 1; j < cuts[g + 1]; j++) { const {src} = labels[j]; if (src.key !== labels[j - 1].src.key && (src.overlap || src.ignore)) texts.push(j); }
        }
        parts.push(texts.length); texts.push(labels.length);
        const quads = this.textQuads(labels, s.tr, texts, textAt); // shaping may add glyphs, so build quads before uploading the atlas
        if (this.sdfVersion !== s.atlas.version) this.glyphs(s.atlas);
        if (icons.length) { gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteBuf); gl.bufferData(gl.ARRAY_BUFFER, icons, gl.DYNAMIC_DRAW); }
        if (quads.length) { gl.bindBuffer(gl.ARRAY_BUFFER, this.textBuf); gl.bufferData(gl.ARRAY_BUFFER, quads, gl.DYNAMIC_DRAW); }
        let tex: WebGLTexture | null = null, kind = '', next = start;
        // (The icons from buffers of the layers up to `last`, which change the program, the texture and the vertex array.)
        const buffered = (last: number) => { last = Math.min(last, end); if (last > next && this.drawIcons(s, s.tr, next, last)) { tex = null; kind = ''; } next = Math.max(next, last); };
        gl.activeTexture(gl.TEXTURE0);
        for (let g = 0; g + 1 < cuts.length; g++) {
            buffered((index.get(labels[cuts[g]].layer) ?? -1) + 1);
            for (const [from, to, custom] of [[plainAt[g], plainAt[g + 1], false], [customAt[g], customAt[g + 1], true]] as [number, number, boolean][]) {
                if (to <= from) continue;
                const u = use('sprite'), t = custom ? this.spriteTex : this.iconTex;
                if (kind !== 'sprite') { gl.bindVertexArray(this.spriteVao); this.setInt(u.u_img, 0); kind = 'sprite'; }
                if (tex !== t) {
                    gl.bindTexture(gl.TEXTURE_2D, tex = t);
                    this.set(u.u_tex, custom ? this.spriteSize : this.iconSize[0], custom ? this.spriteSize : this.iconSize[1]);
                }
                gl.drawArrays(gl.TRIANGLES, from / 10, (to - from) / 10);
            }
            if (textAt[parts[g]] === textAt[parts[g + 1]]) continue;
            const u = use('text');
            if (kind !== 'text') {
                gl.bindTexture(gl.TEXTURE_2D, tex = this.sdfTex);
                this.set(u.u_tex, s.atlas.width, s.atlas.height);
                this.setInt(u.u_sdf, 0);
                gl.bindVertexArray(this.textVao);
                kind = 'text';
            }
            for (let k = parts[g]; k < parts[g + 1]; k++) for (const pass of once[g] ? [2] : [1, 0]) {
                this.setInt(u.u_pass, pass);
                gl.drawArrays(gl.TRIANGLES, textAt[k], textAt[k + 1] - textAt[k]);
            }
        }
        buffered(end);
    }

    /**
     * Brings the texture of the glyph atlas up to date: the glyphs from glyph files from `data`, and those that the
     * canvas drew as distance fields that the GPU computes from the canvas (#1841). Nothing is read back to the CPU.
     * It runs during a frame (`drawLabels`) and between frames (`GlyphAtlas.flush`), and leaves the screen as the
     * framebuffer, with BLEND on.
     */
    glyphs(a: GlyphAtlas) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.sdfTex);
        if (this.sdfResets !== a.resets) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, a.width, a.height, 0, gl.RED, gl.UNSIGNED_BYTE, a.data);
            this.sdfResets = a.resets; this.sdfHeight = a.height; a.dirty = [];
        } else if (this.sdfHeight !== a.height) {
            // The atlas grew: its glyphs keep their places, and those that the GPU computed exist only in the texture.
            const old = this.sdfTex;
            this.sdfTex = this.newTexture();
            // (The rows that the copy leaves get `data`, or zeros without it, so that they have defined contents: see `uploadSprite`.)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, a.width, a.height, 0, gl.RED, gl.UNSIGNED_BYTE, a.data);
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0);
            gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, a.width, this.sdfHeight);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.deleteTexture(old);
            this.sdfHeight = a.height;
        }
        // (Each part of `data` is sent in place, with the rows of `data` as the rows of the upload. Only a glyph of a file makes
        // a part, and it made `data`.)
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, a.width);
        for (const [x, y, w, h] of a.dirty) {
            gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.UNSIGNED_BYTE, a.data!);
        }
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
        a.dirty = [];
        if (a.drawn.length) {
            const c = a.canvas;
            if (!this.coverageTex) {
                this.coverageTex = this.newTexture();
                this.sdfVao = gl.createVertexArray()!;
                gl.bindVertexArray(this.sdfVao);
                this.sdfBuf = gl.createBuffer()!;
                gl.bindBuffer(gl.ARRAY_BUFFER, this.sdfBuf);
                gl.enableVertexAttribArray(0);
                gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 36, 0);
                gl.enableVertexAttribArray(1);
                gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 16);
                gl.enableVertexAttribArray(2);
                gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 32);
            }
            const resized = this.coverageSize[0] !== c.width || this.coverageSize[1] !== c.height;
            gl.bindTexture(gl.TEXTURE_2D, this.coverageTex);
            // (A new size takes the whole canvas, so that the texture has defined contents: see `uploadSprite`. After that only
            // the rows that glyphs use. In Firefox this upload does not wait for the page thread, as getImageData does.)
            if (resized) {
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
                this.coverageSize = [c.width, c.height];
            } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, c.width, a.canvasRows, gl.RGBA, gl.UNSIGNED_BYTE, c);
            const v = new Float32Array(a.drawn.length * 54);
            let o = 0;
            for (const [sx, sy, x, y, w, h, r] of a.drawn) {
                for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) {
                    v.set([x + i * w, y + j * h, sx + i * w, sy + j * h, sx, sy, sx + w, sy + h, r], o); o += 9;
                }
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
            gl.disable(gl.BLEND);
            gl.bindVertexArray(this.sdfVao!);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.sdfBuf!);
            gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
            // Two passes, because the distance is separable: the nearest ink in each row, at the place of the glyph on the
            // canvas, and then the nearest of those rows. With a search of the whole square of 25 by 25 pixels around each
            // pixel, a frame with a few new words of Arabic held the GPU of an iPhone 12 mini so long that the next frame
            // came 40 to 50 ms after it (#4563).
            this.current = null;
            // (The texture of the first pass has the size of the canvas, with the two distances of each pixel. An integer texture is read
            // with texelFetch only, and has no filter.)
            gl.activeTexture(gl.TEXTURE1);
            gl.bindTexture(gl.TEXTURE_2D, this.rowTex ??= this.newTexture(gl.NEAREST));
            if (resized) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32UI, c.width, c.height, 0, gl.RG_INTEGER, gl.UNSIGNED_INT, null);
            gl.activeTexture(gl.TEXTURE0);
            for (const [name, into, w, h] of [['glyphRow', this.rowTex!, c.width, c.height], ['glyphSdf', this.sdfTex, a.width, a.height]] as const) {
                const u = this.ready(name);
                gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, into, 0);
                gl.viewport(0, 0, w, h);
                gl.useProgram(u.prog);
                this.set(u.u.u_size, w, h);
                this.setInt(u.u.u_cov, 0);
                this.setInt(u.u.u_row, 1);
                this.set(u.u.u_cover, a.glyphsURL ? 1 : 0.75, a.glyphsURL ? 1 : 1 / 2.2);
                gl.drawArrays(gl.TRIANGLES, 0, o / 9);
            }
            // (Unit 1 is free again: a program that reads it with a sampler of floats, as `u_dem` with no elevation tile does,
            // cannot draw while it holds a texture of integers.)
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            gl.enable(gl.BLEND);
            a.drawnSent();
        }
        this.sdfVersion = a.version;
    }

    /** See `drawLabels`. */
    private paint = new Map<string, any[]>();
    /** The layers of the scene by id, and the place of each in the list: kept while the scene has the same list. */
    private layerIndex?: {of: CompiledLayer[]; byId: Map<string, CompiledLayer>; at: Map<string, number>};
    private indexOf(layers: CompiledLayer[]) {
        if (this.layerIndex?.of !== layers) this.layerIndex = {of: layers, byId: new Map(layers.map(L => [L.id, L])), at: new Map(layers.map((L, i) => [L.id, i]))};
        return this.layerIndex;
    }
    /** Kept between frames and grown when necessary, as `textData` is: icons are built again on each frame. */
    private iconData = new Float32Array(0);
    private zoomBearing = '';
    private turnedAt = -1e9;
    /** Whether the zoom or the bearing changed in the last 200 ms of a moving map: icons are filtered then. */
    private turning = false;
    /**
     * Writes the icons of `labels` from float `from` of `iconData` on. `cuts` has the first label of each layer and the end
     * (see `drawLabels`), and `starts` receives the float where each of those layers begins, and the end.
     */
    private iconQuads(labels: Placed[], custom: boolean, lookup: Scene['icon'] | undefined, s?: Scene, cuts = [0, labels.length], starts: number[] = [], from = 0): Float32Array {
        let f = this.iconData, o = from;
        // (`still` by the id of the layer, for icons and for images in text: no key is made for each icon.)
        const layers = s ? this.indexOf(s.layers).byId : undefined, stills = [new Map<string, number>(), new Map<string, number>()];
        /** How the icons of a layer are read (`iconNearest`), and whether the images in its text read single texels (1 or 0). */
        const nearest = (id: string, inText: boolean) => {
            // (A label that fades out can belong to a removed layer whose id now names a layer of another type: 0.)
            const L = layers?.get(id), still = stills[+inText];
            if (L?.type !== 'symbol' || !s) return 0;
            if (!still.has(id)) still.set(id, inText ? +(!this.turning && !s.tr.pitch && !s.tr.globeness && !this.pitchesWithMap(L, s.tr.zoom, L.p.textPitch.eval(s.tr.zoom), L.p.textAlign.eval(s.tr.zoom)) && !L.p.size.zoom) : this.iconNearest(L, s.tr, this.turning));
            return still.get(id)!;
        };
        const dpr = this.dpr, snap = (v: number) => Math.round(v * dpr) / dpr;
        /** Makes room for `n` more floats. */
        const room = (n: number) => { if (o + n > f.length) { const g = new Float32Array(Math.max(1024, (o + n) * 2)); g.set(f.subarray(0, o)); f = this.iconData = g; } };
        /** One vertex: position, place in the texture, alpha, tint, and the w of clip space (1 but on the ground of the globe). */
        const vertex = (x: number, y: number, u: number, v: number, alpha: number, tint: number[], w = 1) => {
            f[o] = x; f[o + 1] = y; f[o + 2] = u; f[o + 3] = v; f[o + 4] = alpha;
            f[o + 5] = tint[0]; f[o + 6] = tint[1]; f[o + 7] = tint[2]; f[o + 8] = tint[3]; f[o + 9] = w; o += 10;
        };
        /**
         * One triangle of an icon on the ground of the globe, as x, y, u, v, w and the side of the horizon times w at each
         * corner (see `groundCorners`): the part on the hidden side is cut off, as MapLibre GL JS cuts it with the plane of
         * the horizon. As the GPU clips, the cut is found in clip space, where the side times w and u, v change linearly
         * along an edge, and x, y of the cut are divided by its w (#2575).
         */
        const cut = (t: number[][], alpha: number, tint: number[]) => {
            const q: number[][] = [];
            for (let k = 0; k < 3; k++) {
                const a = t[k], b = t[(k + 1) % 3];
                if (a[5] >= 0) q.push(a);
                if (a[5] >= 0 !== b[5] >= 0) {
                    const s = a[5] / (a[5] - b[5]), wa = a[4] * (1 - s), wb = b[4] * s, w = wa + wb;
                    q.push([(a[0] * wa + b[0] * wb) / w, (a[1] * wa + b[1] * wb) / w, a[2] + (b[2] - a[2]) * s, a[3] + (b[3] - a[3]) * s, w, 0]);
                }
            }
            for (let k = 1; k + 1 < q.length; k++) for (const v of [q[0], q[k], q[k + 1]]) vertex(v[0], v[1], v[2], v[3], alpha, tint, v[4]);
        };
        const plain = [0, 0, 0, -1], still2 = [0, 0, 0, -2];
        for (let c = 0; c + 1 < cuts.length; c++) {
            starts.push(o);
            for (let j = cuts[c]; j < cuts[c + 1]; j++) {
                const {icon: i, opacity, layer, src} = labels[j];
                if (!i || !!i.custom !== custom || !(opacity > 0) || i.img.gone) continue;
                // (The paint values of the layer: see `paint`. In the distance field of a sprite, one image pixel is one eighth of the range.)
                const P = this.paint.get(layer) ?? NO_PAINT, ic = src.icon!, hc = P[6] ?? ic.halo, haw = P[7] ?? ic.haloWidth, ring = i.color && haw > 0 && hc[3] > 0;
                // (An icon on the ground of a tilted map has a frame: where one pixel across and one pixel down it go.)
                const fr = i.frame, cos = fr ? fr[0] : Math.cos(i.angle), sin = fr ? fr[1] : Math.sin(i.angle), nx = fr ? fr[2] : -sin, ny = fr ? fr[3] : cos, {x: sx, y: sy, width: sw, height: sh} = i.img;
                // Plain icons are one quad; stretched ones are a grid whose fixed cells keep their size.
                // (A plain icon that the filter reads, and one on the ground of the globe, has a border of one transparent pixel of the
                // image, as in MapLibre GL JS's atlas. Without it the edges are cut at whole pixels of the screen, and a scaled icon
                // looks up to 0.24 px off its point: #5035. `bare`: an icon on the globe that would read single texels on a still,
                // flat map has none, still or moving, see `iconNearest`.)
                // (`z` is the icon-size, against which MapLibre GL JS measures the halo of a distance field (`fontScale`), not the pixelRatio of the image: #4382.)
                const pr = i.img.pixelRatio, z = i.k * pr, read = !i.color && pr === dpr ? nearest(layer, false) : 0, sharp = read === 1, glide = !!s?.glide && (!!labels[j].shaped || !sharp), up = i.angle === 0 && sharp && !glide;
                const gc = i.corners, fit = !!(i.gx || i.gy) && (glide || !sharp), bare = read === 2, ex = (gc || !bare && (glide || !sharp)) && !i.gx && !i.gy && !i.color ? 1 / sw : 0, ey = ex && 1 / sh;
                let gx = i.gx ?? [-sw * ex, -i.w * ex, sw * (1 + ex), i.w * (1 + ex)], gy = i.gy ?? [-sh * ey, -i.h * ey, sh * (1 + ey), i.h * (1 + ey)];
                // An icon that `icon-text-fit` stretches has a cell of one transparent texel on each side, as the padding of
                // MapLibre GL JS's atlas (`getIconQuads`): the filter fades its edge into it, and the halo of a distance field
                // reaches into it. The cell is stretched with the icon when the image has no stretch zones, and else it is one
                // pixel of the image (#3957). An icon that reads single texels (see below) has none, as MapLibre GL JS reads the
                // padding with the filter NEAREST then, and its edge is sharp.
                if (fit) {
                    const zones = !!(i.img.stretchX || i.img.stretchY), border = (g: number[], n: number, own: boolean) => {
                        const end = g[g.length - 1], p = zones && own ? i.k : (end - g[1]) / n;
                        return [-1, g[1] - p, ...g, n + 1, end + p];
                    };
                    gx = border(gx, sw, !!i.gx); gy = border(gy, sh, !!i.gy);
                }
                // An upright icon that reads single texels (`sharp`) is placed on whole device pixels, so that a
                // one-pixel outline stays one pixel. While the map moves, the icon of a label with text is drawn where
                // it falls and filtered, so that it moves with its text, which is on fractions of a pixel: else the
                // number of a road shield moves by up to one device pixel against its shield in a slow pan (#2884).
                // An icon that the filter reads (it is scaled, turned or tilted, or the image's pixel ratio is not the
                // map's) and a distance field are drawn where they fall, still or moving, as MapLibre GL JS draws them:
                // else each icon jumps from pixel to pixel at its own moment of a zoom (#4078), and a still icon at a
                // pixel ratio such as 1.1 sits up to half a device pixel off (#3968).
                // An axis that `icon-text-fit` stretches is not snapped either: its size is a fraction of a pixel, and moving
                // its top or left edge would move its bottom or right edge and its stretch cuts by up to one pixel (#3958).
                const col = i.color ? P[5] ?? i.color : !glide && sharp ? still2 : fit || ex ? [sx, sy, sw * 4096 + sh, -4] : plain, hw = i.w / 2, hh = i.h / 2;
                const ox = up && !i.gx ? snap(i.x - hw) - (i.x - hw) : 0, oy = up && !i.gy ? snap(i.y - hh) - (i.y - hh) : 0;
                const x = i.x + ox, y = i.y + oy;
                // (On the globe a point of the icon is between its corners, which `groundCorners` projected: x, y, w and the side times w.)
                const at = (px: number, py: number) => {
                    const tx = (px / i.w + 0.5 + ex) / (1 + 2 * ex), ty = (py / i.h + 0.5 + ey) / (1 + 2 * ey);
                    return [0, 1, 2, 3].map(k => { const top = gc![k] + (gc![4 + k] - gc![k]) * tx; return top + (gc![8 + k] + (gc![12 + k] - gc![8 + k]) * tx - top) * ty; });
                };
                room((ring ? 2 : 1) * ((gx.length - 2) >> 1) * ((gy.length - 2) >> 1) * (gc ? 120 : 60));
                // A halo is the same picture drawn first, in the halo color and out to a lower level of the distance field.
                for (let pass = ring ? 0 : 1; pass < 2; pass++) {
                    // (The color of a distance-field icon with the border is packed, and its alpha goes into the opacity: see the shader `sprite`.)
                    const halo = pass === 0, c = halo ? hc : col, sdf = fit && !!i.color, tint = sdf ? [[0, 1, 2].reduce((n, k) => n * 256 + Math.round(Math.min(1, Math.max(0, c[k])) * 255), 0), sx, sy + 4096 * Math.min(4095, Math.max(1, Math.round(z * dpr * 100))), -10 - (sw * 4096 + sh)] : c;
                    const alpha = Math.min(1, Math.max(0, opacity * i.opacity * (P[9] ?? 1) * (sdf ? c[3] : 1))) * 0.999 + (halo ? Math.round(Math.min(0.7, haw / z / 8) * 100) + 100 * Math.round(Math.min(0.99, (P[8] ?? ic.haloBlur) * 1.19 / z / 8) * 100) : 0);
                    for (let a = 0; a + 3 < gx.length; a += 2) for (let b = 0; b + 3 < gy.length; b += 2) {
                        // The two triangles of a cell: corners (0, 0), (1, 0), (0, 1) and (1, 0), (1, 1), (0, 1).
                        const x0 = gx[a + 1] - hw, x1 = gx[a + 3] - hw, y0 = gy[b + 1] - hh, y1 = gy[b + 3] - hh;
                        const u0 = sx + gx[a], u1 = sx + gx[a + 2], v0 = sy + gy[b], v1 = sy + gy[b + 2];
                        if (gc) {
                            const c = (px: number, py: number, u: number, v: number) => { const [x, y, w, s] = at(px, py); return [x, y, u, v, w, s]; };
                            const c10 = c(x1, y0, u1, v0), c01 = c(x0, y1, u0, v1);
                            cut([c(x0, y0, u0, v0), c10, c01], alpha, tint); cut([c10, c(x1, y1, u1, v1), c01], alpha, tint);
                            continue;
                        }
                        const p00x = x + x0 * cos + y0 * nx + second(fr, 0, x0, y0), p00y = y + x0 * sin + y0 * ny + second(fr, 1, x0, y0), p10x = x + x1 * cos + y0 * nx + second(fr, 0, x1, y0), p10y = y + x1 * sin + y0 * ny + second(fr, 1, x1, y0);
                        const p01x = x + x0 * cos + y1 * nx + second(fr, 0, x0, y1), p01y = y + x0 * sin + y1 * ny + second(fr, 1, x0, y1), p11x = x + x1 * cos + y1 * nx + second(fr, 0, x1, y1), p11y = y + x1 * sin + y1 * ny + second(fr, 1, x1, y1);
                        vertex(p00x, p00y, u0, v0, alpha, tint); vertex(p10x, p10y, u1, v0, alpha, tint); vertex(p01x, p01y, u0, v1, alpha, tint);
                        vertex(p10x, p10y, u1, v0, alpha, tint); vertex(p11x, p11y, u1, v1, alpha, tint); vertex(p01x, p01y, u0, v1, alpha, tint);
                    }
                }
            }
            // Images inside label text (`format` with `image`): each sits on its line where a glyph would, at its own size.
            if (lookup) for (let j = cuts[c]; j < cuts[c + 1]; j++) {
                const l = labels[j], shaped = l.shaped;
                // (\uE000 starts an image in the text, see `shape`. Few labels have one, and this runs for each label in each frame.)
                if (!shaped || l.opacity <= 0 || !l.src.text.includes('\uE000')) continue;
                // (On the ground of a tilted map the images use the frame of their label, as its glyphs do. While the map
                // moves, the images of a label with an icon move with its text and its icon, as the icon does above, and so do
                // the images that do not read single texels then, as their glyphs do (#4078). An image takes `text-opacity`,
                // also a value for each feature (`LabelSrc.op`), as in MapLibre GL JS; #3515.)
                const glide = !!s?.glide && (!!l.icon || !nearest(l.layer, true)), fade = Math.min(1, l.opacity) * Math.min(1, (this.paint.get(l.layer) ?? NO_PAINT)[4] ?? (l.alpha ?? 1) * (l.src.op ?? 1)) * 0.999, near = !glide && nearest(l.layer, true), k = l.size / EM, fr = l.frame, cos = fr ? fr[0] : Math.cos(l.angle), sin = fr ? fr[1] : Math.sin(l.angle), nx = fr ? fr[2] : -sin, ny = fr ? fr[3] : cos, flat = l.angle === 0 && !fr && !glide;
                // One image of the text, centered at (cx, cy) from the anchor of the label, w by h pixels. Where MapLibre GL JS
                // reads single texels of the images in text (`near`), it does so at any pixel ratio of the image and does not
                // round their place to a pixel, so neither does this (#1738).
                const quad = (img: NonNullable<ReturnType<typeof lookup>>, cx: number, cy: number, w: number, h: number) => {
                    const x0 = flat && !near ? snap(l.x + cx - w / 2) - l.x : cx - w / 2, y0 = flat && !near ? snap(l.y + cy - h / 2) - l.y : cy - h / 2;
                    // (A filtered image samples only its own rectangle of the atlas, as on a line label below, so that its neighbors do not bleed in at its edges; #3998.)
                    const tint = near ? still2 : [img.x, img.y, img.width * 4096 + img.height, -3];
                    room(60);
                    for (const [ux, uy] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) {
                        const dx = x0 + ux * w, dy = y0 + uy * h;
                        vertex(l.x + dx * cos + dy * nx + second(fr, 0, dx, dy), l.y + dx * sin + dy * ny + second(fr, 1, dx, dy), img.x + ux * img.width, img.y + uy * img.height, fade, tint);
                    }
                };
                if (l.curve) {
                    // Text along a line: an image has its own place and angle on the line, as a glyph has (see `textQuads`),
                    // and sits where it sits in horizontal text relative to the baseline (one pixel times its font-scale after its place, see below), as
                    // in MapLibre GL JS (`getGlyphQuads`); #3963.
                    const glyphs = rowGlyphs(shaped), curve = l.curve, up = EM * BASELINE * (shaped.lines[0].scale ?? 1), sec = l.second;
                    for (let i = 0; i < glyphs.length; i++) {
                        const g = glyphs[i], img = g.image ? lookup(g.image) : undefined, along = l.ground?.[i * 3] ?? 1;
                        if (!img || !!img.custom !== custom || !along) continue;
                        const ga = curve[i * 3 + 2], gcos = Math.cos(ga) * along, gsin = Math.sin(ga) * along, px = l.ground?.[i * 3 + 1] ?? -gsin, py = l.ground?.[i * 3 + 2] ?? gcos;
                        const w = g.advance * k, h = g.imageHeight! * k, y0 = ((g.dy ?? 0) - up) * k - h / 2, ox = l.x + curve[i * 3], oy = l.y + curve[i * 3 + 1];
                        // (A turned image samples only its own rectangle of the atlas, as an icon does, so that its neighbors do not bleed in at its edges.)
                        const tint = [img.x, img.y, img.width * 4096 + img.height, -3];
                        // (On the ground each image has the second order of the ground at its origin, as a glyph has: `Placed.second`, #4801.)
                        const fr2 = sec ? [0, 0, 0, 0, ...sec.slice(i * 6, i * 6 + 6)] : undefined;
                        room(60);
                        for (const [ux, uy] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) {
                            const dx = (g.scale ?? 1) + ux * w, dy = y0 + uy * h;
                            vertex(ox + dx * gcos + dy * px + second(fr2, 0, dx, dy), oy + dx * gsin + dy * py + second(fr2, 1, dx, dy), img.x + ux * img.width, img.y + uy * img.height, fade, tint);
                        }
                    }
                    continue;
                }
                shaped.lines.forEach((line, row) => {
                    if (!line.glyphs?.some(g => g.image)) return;
                    const col = shaped.columns?.[row];
                    if (col) {
                        // Vertical text: the image stands upright, centered across its column, and takes its height down it. It
                        // starts 3 pixels less 7 units below its place, as in MapLibre GL JS (`getGlyphQuads`).
                        line.glyphs.forEach((g, j) => {
                            const img = g.image ? lookup(g.image) : undefined;
                            if (img && !!img.custom === custom) quad(img, (shaped.width / 2 - col.mid) * k, (col.at[j] - shaped.height / 2 + g.imageHeight! / 2 - 7) * k + 3, g.advance * k, g.imageHeight! * k);
                        });
                        return;
                    }
                    const justify = l.justify ?? l.src.justify;
                    let pen = justify < 0 ? -shaped.width / 2 : justify > 0 ? shaped.width / 2 - line.width : -line.width / 2;
                    const mid = lineMiddle(shaped, row);
                    // (An image starts one pixel times its font-scale after its place and sits 3 such pixels lower, as in MapLibre
                    // GL JS, where the metrics of an image have "left" 1 and "top" -3 (`shapeImageSection`), which `getGlyphQuads`
                    // multiplies by a scale that the text size cancels; #3963, #1738. MapLibre GL JS also puts the bottom of an
                    // image 7 units below the middle of its line (`-17` in `shapeLines`), where the shaping here puts it 12.)
                    for (const g of line.glyphs) {
                        const img = g.image ? lookup(g.image) : undefined, fs = g.scale ?? 1;
                        if (img && !!img.custom === custom) quad(img, (pen + g.advance / 2) * k + fs, (mid + (g.dy ?? 0) - 5) * k + 3 * fs, g.advance * k, g.imageHeight! * k);
                        pen += g.advance + l.src.spacing * EM;
                    }
                });
            }
        }
        starts.push(o);
        return f.subarray(0, o);
    }

    /** Kept between frames and grown when necessary: text is rebuilt on each frame, and must not make garbage. */
    private textData = new ArrayBuffer(0);
    /** The views of `textData`, made again when it grows. */
    private textF = new Float32Array(0);
    private textB = new Uint8Array(0);
    /** The numbers of the glyph in work in `textQuads`: see `glyph` there. */
    private glyphArgs = new Float64Array(13);
    /** Writes the glyphs of `labels`. `starts` receives the vertex where each layer of `cuts` begins, and the end (see `iconQuads`). */
    private textQuads(labels: Placed[], tr: Transform, cuts: number[], starts: number[]): Uint8Array {
        // (Indexed loops, here and below: an iterator makes an object for each step until the function is optimized.)
        let glyphCount = 0;
        for (let j = 0; j < labels.length; j++) {
            const lines = labels[j].shaped?.lines;
            if (lines) for (let i = 0; i < lines.length; i++) glyphCount += lines[i].glyphs!.length;
        }
        if (this.textData.byteLength < glyphCount * 6 * 36) {
            this.textData = new ArrayBuffer(Math.ceil(glyphCount * 1.5) * 6 * 36);
            this.textF = new Float32Array(this.textData); this.textB = new Uint8Array(this.textData);
        }
        const f = this.textF, b = this.textB;
        let o = 0;
        const B = SDF_BUFFER;
        // The state of the label in work. `glyph` reads it, so that no objects are made for each glyph.
        // (`curveSecond`: the second order of a glyph of text along a line on the ground, in the place of `q`.)
        const curveSecond = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        let q: number[] | undefined, hedge = 0, gamma = 0, haloGamma = 0, hw = 0, c0 = 0, c1 = 0, c2 = 0, c3 = 0, h0 = 0, h1 = 0, h2 = 0, h3 = 0;
        // The numbers of the glyph: the origin (ox, oy), where one pixel along the text goes on the screen (cos, sin), the
        // box of the glyph from (x0, y0) to (x1, y1), where one pixel down the text goes (px, py), and the edge values of the
        // label. (They go through an array and not as arguments: a number that is not an integer is an object when it is
        // passed to a function or kept in a variable that a function reads, and that was thousands of objects a frame, #3380.)
        const G = this.glyphArgs, OX = 0, OY = 1, COS = 2, SIN = 3, X0 = 4, Y0 = 5, X1 = 6, Y1 = 7, PX = 8, PY = 9;
        /**
         * One glyph: two triangles about the origin. (cos, sin) and (px, py) are a turn by an angle, or the ground of a
         * tilted map. `G` has its numbers, and `hedge`, `gamma` and `haloGamma` at 10 to 12.
         */
        const glyph = (g: {x: number; y: number; w: number; h: number}) => {
            const ox = G[OX], oy = G[OY], cos = G[COS], sin = G[SIN], x0 = G[X0], y0 = G[Y0], x1 = G[X1], y1 = G[Y1], px = G[PX], py = G[PY], hedge = G[10], gamma = G[11], haloGamma = G[12];
            for (let k = 0; k < 6; k++) {
                const right = k === 1 || k === 3 || k === 4, low = k === 2 || k === 4 || k === 5;
                const cx = right ? x1 : x0, cy = low ? y1 : y0, fi = o >> 2;
                f[fi] = ox + cx * cos + cy * px;
                f[fi + 1] = oy + cx * sin + cy * py;
                if (q) { f[fi] += second(q, 0, cx, cy); f[fi + 1] += second(q, 1, cx, cy); }
                f[fi + 2] = right ? g.x + g.w : g.x;
                f[fi + 3] = low ? g.y + g.h : g.y;
                b[o + 16] = c0; b[o + 17] = c1; b[o + 18] = c2; b[o + 19] = c3;
                b[o + 20] = h0; b[o + 21] = h1; b[o + 22] = h2; b[o + 23] = h3;
                f[fi + 6] = hedge;
                f[fi + 7] = gamma;
                f[fi + 8] = haloGamma;
                o += 36;
            }
        };
        for (let j = 0, c = 0; j < labels.length; j++) {
            const l = labels[j];
            if (j === cuts[c]) { starts.push(o / 36); c++; }
            if (!l.shaped) continue;
            const shaped = l.shaped;
            // (Text on the ground of a tilted map has a frame in the place of its angle: see `Placed.frame`.)
            const s = l.size / EM, fr = l.frame, cos = fr ? fr[0] : Math.cos(l.angle), sin = fr ? fr[1] : Math.sin(l.angle), nx = fr ? fr[2] : -sin, ny = fr ? fr[3] : cos, src = l.src;
            // Where the halo's outer edge sits in distance-field units, limited by how far the field extends.
            // (A paint value that is the same for the layer is the one of this frame, so that it transitions: see `paint`.)
            const P = this.paint.get(l.layer) ?? NO_PAINT, col = P[0] ?? src.color, halo = P[1] ?? src.halo, a = 255 * l.opacity * (P[4] ?? l.alpha ?? 1);
            hw = P[2] ?? src.haloWidth;
            hedge = hw > 0 && halo[3] > 0 ? 0.75 - hw / s / SDF_RADIUS : 2;
            // Text on the ground of a tilted map is shorter across than along, and its edge is wider by 1 / cos(pitch), as in
            // MapLibre GL JS (u_gamma_scale), so that the glyphs keep their weight at a high pitch. As there, the edge also
            // grows with the distance of the anchor from the camera over the distance of the center (`gamma_scale`, the w of
            // the vertex): a far glyph is softer and a near one sharper (#4556).
            const tilt = fr || l.ground ? (l.depth > 0 ? l.depth / tr.cameraDistance : 1) / Math.max(Math.cos(tr.pitch * Math.PI / 180), 0.01) : 1;
            gamma = 0.7 / (SDF_RADIUS * s * this.dpr) * tilt; haloGamma = gamma + (P[3] ?? src.haloBlur) * 1.19 / s / SDF_RADIUS * tilt;
            c0 = Math.round(col[0] * 255); c1 = Math.round(col[1] * 255); c2 = Math.round(col[2] * 255); c3 = Math.round(col[3] * a * (P[0] ? src.op ?? 1 : 1));
            h0 = Math.round(halo[0] * 255); h1 = Math.round(halo[1] * 255); h2 = Math.round(halo[2] * 255); h3 = Math.round(halo[3] * a * (P[1] ? src.op ?? 1 : 1));
            q = !l.curve && fr && fr.length > 4 ? fr : undefined;
            if (l.curve) {
                // Text along a line: every glyph has its own origin and rotation.
                // (On the ground each glyph has the second order of the ground at its origin, `Placed.second`.)
                // (As in MapLibre GL JS, `text-rotate` turns each glyph about the middle of its advance, 17/24 em above the middle of the line (#5541).)
                const glyphs = rowGlyphs(shaped), curve = l.curve, ground = l.ground, sec = l.second, rc = Math.cos(src.rotate), rs = Math.sin(src.rotate);
                for (let i = 0; i < glyphs.length; i++) {
                    const g = glyphs[i];
                    if (!g.w) continue;
                    const k = s * (g.scale ?? 1), ga = curve[i * 3 + 2], x0 = (g.left - B) * k, y0 = (-g.top - B) * k + (g.dy ?? 0) * s, along = ground?.[i * 3] ?? 1;
                    if (sec) { for (let j = 0; j < 6; j++) curveSecond[j + 4] = sec[i * 6 + j]; q = curveSecond; }
                    // Rich text: this glyph has its own color. The label's color comes back after it.
                    const keep = g.color && [c0, c1, c2];
                    if (g.color) { c0 = Math.round(g.color[0] * 255); c1 = Math.round(g.color[1] * 255); c2 = Math.round(g.color[2] * 255); }
                    const gcos = Math.cos(ga) * along, gsin = Math.sin(ga) * along;
                    const px = ground?.[i * 3 + 1] ?? -gsin, py = ground?.[i * 3 + 2] ?? gcos, a = g.advance * s / 2, b = -(17 + BASELINE * EM) * s, u = a - rc * a + rs * b, v = b - rs * a - rc * b;
                    G[OX] = l.x + curve[i * 3] + gcos * u + px * v; G[OY] = l.y + curve[i * 3 + 1] + gsin * u + py * v; G[COS] = gcos * rc + px * rs; G[SIN] = gsin * rc + py * rs; G[X0] = x0; G[Y0] = y0; G[X1] = x0 + g.w / (g.res ?? 1) * k; G[Y1] = y0 + g.h / (g.res ?? 1) * k;
                    G[PX] = px * rc - gcos * rs; G[PY] = py * rc - gsin * rs; G[10] = hedge; G[11] = gamma; G[12] = haloGamma;
                    glyph(g);
                    q = undefined;
                    if (keep) [c0, c1, c2] = keep;
                }
                continue;
            }
            if (shaped.columns) {
                // Vertical text: as in MapLibre GL JS, a line is a column, and an upright glyph is centered in it on a square of one
                // em. A glyph on its side (`up` false) is drawn as in horizontal text turned a quarter clockwise.
                // A glyph of another "font-scale" is centered in its column, as an image is (see `iconQuads`), and sits higher by
                // the part of its glyph box above one em, as in horizontal text (see `shape`).
                // (Loops and not `forEach`: a function here would read `gamma` and the others, which would then be objects, see `G`.)
                for (let i = 0; i < shaped.columns.length; i++) {
                    const {at, up} = shaped.columns[i], mid = shaped.columns[i].mid - shaped.width / 2, glyphs = shaped.lines[i].glyphs!;
                    for (let j = 0; j < glyphs.length; j++) {
                        const g = glyphs[j];
                        if (!g.w) continue;
                        const k = g.scale ?? 1, t = at[j] - shaped.height / 2, x0 = (up[j] ? -mid - g.advance / 2 + (g.left - B) * k : t + (g.left - B) * k) * s, y0 = ((up[j] ? t + (10 + EM * BASELINE) * k - ((g.file || g.local ? 17 + BASELINE * EM : 27.5) - EM) * (k - 1) : mid + EM * BASELINE * k - EM * (k - 1) / 2) - (g.top + B) * k) * s;
                        const keep = [c0, c1, c2, gamma, haloGamma, hedge];
                        if (g.color) { c0 = Math.round(g.color[0] * 255); c1 = Math.round(g.color[1] * 255); c2 = Math.round(g.color[2] * 255); }
                        G[OX] = l.x; G[OY] = l.y; G[COS] = up[j] ? cos : nx; G[SIN] = up[j] ? sin : ny; G[X0] = x0; G[Y0] = y0; G[X1] = x0 + g.w / (g.res ?? 1) * k * s; G[Y1] = y0 + g.h / (g.res ?? 1) * k * s;
                        G[PX] = up[j] ? nx : -cos; G[PY] = up[j] ? ny : -sin; G[10] = hedge; G[11] = gamma; G[12] = haloGamma;
                        glyph(g);
                        [c0, c1, c2, gamma, haloGamma, hedge] = keep;
                    }
                }
                continue;
            }
            const justify = l.justify ?? src.justify, step = src.spacing * EM;
            G[OX] = l.x; G[OY] = l.y; G[COS] = cos; G[SIN] = sin; G[PX] = nx; G[PY] = ny; G[10] = hedge; G[11] = gamma; G[12] = haloGamma;
            for (let i = 0; i < shaped.lines.length; i++) {
                const line = shaped.lines[i];
                let pen = justify < 0 ? -shaped.width / 2 : justify > 0 ? shaped.width / 2 - line.width : -line.width / 2;
                const baseline = lineMiddle(shaped, i) + EM * BASELINE * (line.scale ?? 1);
                const glyphs = line.glyphs!;
                for (let n = 0; n < glyphs.length; n++) {
                    const g = glyphs[n];
                    if (g.w) {
                        if (g.scale || g.color || g.dy) {
                            // Rich text: this glyph has its own size or color. The label's values come back after it.
                            // (The edge and the halo keep the label's place in the distance field, as in MapLibre GL JS, whose
                            // `halo_edge` and gamma come from the size of the label and not from the font-scale of the section, so
                            // that the halo of a section is wider by its font-scale; #3960, #4028.)
                            const k = g.scale ?? 1, x0 = (pen + (g.left - B) * k) * s, y0 = (baseline + (g.dy ?? 0) - (g.top + B) * k) * s, keep = [c0, c1, c2, gamma, haloGamma, hedge];
                            if (g.color) { c0 = Math.round(g.color[0] * 255); c1 = Math.round(g.color[1] * 255); c2 = Math.round(g.color[2] * 255); }
                            G[X0] = x0; G[Y0] = y0; G[X1] = x0 + g.w / (g.res ?? 1) * k * s; G[Y1] = y0 + g.h / (g.res ?? 1) * k * s; G[10] = hedge; G[11] = gamma; G[12] = haloGamma;
                            glyph(g);
                            [c0, c1, c2, gamma, haloGamma, hedge] = keep;
                            G[10] = hedge; G[11] = gamma; G[12] = haloGamma;
                        } else {
                            const x0 = (pen + g.left - B) * s, y0 = (baseline - g.top - B) * s;
                            G[X0] = x0; G[Y0] = y0; G[X1] = x0 + g.w / (g.res ?? 1) * s; G[Y1] = y0 + g.h / (g.res ?? 1) * s;
                            glyph(g);
                        }
                    }
                    pen += g.advance + step;
                }
            }
        }
        starts.push(o / 36);
        return b.subarray(0, o);
    }
}
