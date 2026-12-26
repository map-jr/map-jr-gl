/**
 * The layer types that only some maps have (#2215), `heatmap`, `hillshade` and `color-relief`, and the opacity and the
 * blending of whole layers (`*-layer-opacity`, `*-layer-blend`). Their shaders and the
 * code that draws them are a part of the library that loads on demand (see parts.ts): the engine loads it when the
 * style has one of these, and the renderer draws such a layer once it is there. The functions run as
 * methods of the renderer: each is called with `fn.call(this, ...)` and reads the members of the renderer (see
 * terrain.ts).
 */
import {EXTENT, TILE_SIZE} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {SHADERS, VS_COMMON, FS_CLIP_SCREEN, TERRAIN_GLSL, type GLTile, type Scene, type Uniforms} from './gl.ts';
import type {CompiledLayer} from '../style/style.ts';
import {paintT} from '../style/expr.ts';
import {LIGHTS, hillshadeLights} from '../style/hillshade-lights.ts';
import type {RenderItem} from '../labels/placement.ts';

/** Heatmap densities are accumulated at this fraction of the screen's resolution: the result is smooth anyway. */
const HEAT_SCALE = 4;

// The vertex shader of the layers that color an elevation tile (`hillshade`, `color-relief`).
const VS_DEM = `${VS_COMMON}
layout(location=0) in vec2 a_pos; uniform float u_pad; out vec2 v_uv; out vec2 v_tile;
#ifdef GLOBE
void main() { vec2 u = unpole(a_pos); v_uv = clamp(u / ${EXTENT}.0, 0.0, 1.0); v_tile = v_uv * ${EXTENT}.0; gl_Position = toClip(isPole(a_pos) ? vec2(v_tile.x, a_pos.y) : v_tile + u - clamp(u, 0.0, ${EXTENT}.0)); }
#else
// On a pitched map a tile reaches u_pad past its edges, and FS_CLIP_SCREEN gives each pixel of the edge to one tile, as
// for a raster layer (#2470, #3580). The texture repeats its outer texels there.
void main() { v_uv = a_pos * (1.0 + 2.0 * u_pad) - u_pad; v_tile = v_uv * ${EXTENT}.0; gl_Position = toClip(v_tile); }
#endif`;

/** The values of `*-layer-blend` that the shader `composite` computes from a copy of the colors underneath (u_mode). */
const BLEND_MODES = ['overlay', 'color', 'luminosity', 'multiply', 'difference', 'exclusion', 'soft-light', 'hard-light', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hue', 'saturation'];

/** Adds the programs of this part to `SHADERS`. `part()` calls it once the module has loaded, so that no order of evaluation matters (#3284). */
export function registerShaders() {
    Object.assign(SHADERS, {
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

    // Heatmap, step one: every point adds a soft bump (a Gaussian, scaled by its weight) to a density picture.
    heat: [`${VS_COMMON}${TERRAIN_GLSL}
layout(location=0) in vec2 a_corner; layout(location=2) in vec2 a_pos; layout(location=3) in float a_weight; layout(location=5) in float a_weight1; layout(location=6) in vec2 a_radius;
uniform vec2 u_zt; uniform float u_weight; uniform float u_intensity; uniform float u_radius; uniform vec4 u_clip; uniform float u_scale; uniform float u_corner;
out vec2 v_ex; out float v_w;
void main() {
  v_w = mix(a_weight, a_weight1, u_zt.x) * u_weight; // u_zt: the factors of heatmap-weight and heatmap-radius (see paintT)
  // The bump is drawn out to where it falls below what the picture can store, and no further.
  float s = sqrt(max(0.0, -2.0 * log(${(1 / 255 / 16).toFixed(8)} / max(v_w * u_intensity * 0.3989422804, 1e-9)))) / 3.0;
  v_ex = s * a_corner * u_corner;
  float r = u_radius + a_radius.x + u_zt.y * a_radius.y; // a radius for each feature is a_radius, and u_radius is then 0
  bool inside = a_pos.x >= u_clip.x && a_pos.y >= u_clip.y && a_pos.x < u_clip.z && a_pos.y < u_clip.w;
  // The bump lies on the map, as in MapLibre GL JS: r is in pixels at the center of the view, so at pitch the bump is
  // foreshortened and shrinks with distance. On the globe it lies on the sphere (see tessellate). With 3D terrain the
  // bump is flat at the height of the ground under its point, as in MapLibre GL JS.
  vec4 c = toClipTurn(a_pos, v_ex * r / u_scale, ground(a_pos / ${EXTENT}.0));
  gl_Position = inside ? c : vec4(2.0, 2.0, 2.0, 1.0);
}`, `
uniform float u_intensity; in vec2 v_ex; in float v_w; out vec4 o;
void main() { o = vec4(v_w * u_intensity * 0.3989422804 * exp(-4.5 * dot(v_ex, v_ex)), 0.0, 0.0, 1.0); }`],

    // Heatmap, step two: the density picture is colored through the layer's ramp.
    heatColor: [`layout(location=0) in vec2 a_pos; out vec2 v_uv;
void main() { v_uv = a_pos; gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform sampler2D u_heat; uniform sampler2D u_ramp; uniform float u_opacity; in vec2 v_uv; out vec4 o;
void main() { o = texture(u_ramp, vec2(clamp(texture(u_heat, v_uv).r, 0.0, 1.0), 0.5)) * u_opacity; }`],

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

    // A `hillshade` layer. `u_light` has `hillshade-exaggeration`, the method (0 `standard`, 1 `combined`, 2 `igor`,
    // 3 `basic` and `multidirectional`) and the number of lights; `u_sun` has the direction and the altitude of each
    // light in radians. The methods are those of MapLibre GL JS; `basic` is `multidirectional` with one light.
    hillshade: [VS_DEM, `
uniform sampler2D u_image; uniform vec4 u_clip; uniform mat3 u_screen; uniform vec2 u_latrange; uniform vec3 u_light; uniform vec2 u_sun[${LIGHTS}];
uniform vec4 u_shadow[${LIGHTS}]; uniform vec4 u_highlight[${LIGHTS}]; uniform vec4 u_accent; in vec2 v_uv; in vec2 v_tile; out vec4 o;
const float PI = 3.141592653589793;
void main() {
  ${FS_CLIP_SCREEN}
  // Slopes are divided by cos(latitude) to undo the mercator projection's stretching.
  float scaleFactor = cos(radians((u_latrange.x - u_latrange.y) * (1.0 - v_uv.y) + u_latrange.y));
  // (The slopes have a border of 1 pixel, see demPrepare.)
  vec2 size = vec2(textureSize(u_image, 0)), deriv = (texture(u_image, (v_uv * (size - 2.0) + 1.0) / size).rg - 128.0 / 255.0) * 8.0 / scaleFactor;
  float aspect = deriv.x != 0.0 ? atan(deriv.y, -deriv.x) : PI / 2.0 * (deriv.y > 0.0 ? 1.0 : -1.0);
  float intensity = u_light.x, shade = abs(mod((aspect + u_sun[0].x) / PI + 1.5, 2.0) - 1.0);
  if (u_light.y > 0.0) {
    deriv *= intensity * 2.0;
    float steep = atan(length(deriv)) * 2.0 / PI;
    o = steep * mix(u_shadow[0], u_highlight[0], shade);
    if (u_light.y == 2.0) return;
    for (int i = 0; i < int(u_light.z); i++) {
      // The cosine of the angle between the light and the normal of the ground.
      float c = clamp((sin(u_sun[i].y) + cos(u_sun[i].y) * (deriv.y * cos(u_sun[i].x) - deriv.x * sin(u_sun[i].x))) / sqrt(1.0 + dot(deriv, deriv)), 0.0, 1.0);
      if (u_light.y == 1.0) { o = steep * mix(u_highlight[0], u_shadow[0], acos(c) * 2.0 / PI); return; }
      if (i == 0) o = vec4(0.0);
      o += (c > 0.5 ? u_highlight[i] * (2.0 * c - 1.0) : u_shadow[i] * (1.0 - 2.0 * c)) / u_light.z;
    }
    return;
  }
  float slope = atan(0.625 * length(deriv));
  float base = 1.875 - intensity * 1.75, maxValue = 0.5 * PI;
  float scaledSlope = intensity != 0.5 ? ((pow(base, slope) - 1.0) / (pow(base, maxValue) - 1.0)) * maxValue : slope;
  vec4 accent = (1.0 - cos(scaledSlope)) * u_accent * clamp(intensity * 2.0, 0.0, 1.0);
  vec4 shadeColor = mix(u_shadow[0], u_highlight[0], shade) * sin(scaledSlope) * clamp(intensity * 2.0, 0.0, 1.0);
  o = accent * (1.0 - shadeColor.a) + shadeColor;
}`],

    // A `color-relief` layer: the color of each pixel comes from its elevation. `u_stops` has the elevations of the
    // stops of `color-relief-color` and `u_ramp` has the color at each stop. The color between two stops is a linear
    // mix, as in MapLibre GL JS. (The filter of the elevation texture is linear, and so is the encoding: the texture
    // gives the elevation between its pixels.) Two stops of the same elevation have one color in `u_ramp`,
    // and the shader does not divide by their distance of zero. (A ramp of one stop arrives here as two stops.)
    'color-relief': [VS_DEM, `
uniform sampler2D u_image; uniform sampler2D u_ramp; uniform highp sampler2D u_stops; uniform vec4 u_clip; uniform mat3 u_screen; uniform vec4 u_unpack; uniform float u_opacity;
in vec2 v_uv; in vec2 v_tile; out vec4 o;
float stop(int i) { return texelFetch(u_stops, ivec2(i, 0), 0).r; }
void main() {
  ${FS_CLIP_SCREEN}
  // (The elevation image has a border of 2 pixels, as in MapLibre GL JS; see padDem.)
  vec2 size = vec2(textureSize(u_image, 0));
  float e = dot(texture(u_image, (v_uv * (size - 4.0) + 2.0) / size).rgb * 255.0, u_unpack.rgb) - u_unpack.a;
  int l = 0, r = textureSize(u_stops, 0).x - 1;
  while (r - l > 1) { int m = (l + r) / 2; if (e < stop(m)) r = m; else l = m; }
  float d = stop(r) - stop(l);
  o = mix(texelFetch(u_ramp, ivec2(l, 0), 0), texelFetch(u_ramp, ivec2(r, 0), 0), d > 0.0 ? clamp((e - stop(l)) / d, 0.0, 1.0) : 0.0) * u_opacity;
}`]
});
}

/**
 * Computes the slopes of the elevation tiles that the hillshade layers of the frame draw and that are new, or that got
 * the edge of a neighbor (see `backfillDem`) since: once for each tile in a frame, before the frame draws anything. An
 * edge changes the 2 pixels of the slopes along it, and only these are computed then: without a GPU, the slopes of all
 * the pixels of a tile for each neighbor took a third of the time to load a view.
 */
export function prepareSlopes(this: any, s: Scene) {
    const gl: WebGL2RenderingContext = this.gl;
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

/** Sets the uniforms of a `hillshade` or a `color-relief` layer (`u`: the uniforms of its program) before its tiles are drawn. */
export function demUniforms(this: any, L: CompiledLayer, u: Uniforms, zoom: number, bearing: number) {
    const gl: WebGL2RenderingContext = this.gl, p = L.p;
    if (L.relief) {
        this.set(u.u_opacity, p.opacity.eval(zoom));
        this.setInt(u.u_ramp, 1); this.setInt(u.u_stops, 2);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.ramp!));
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.relief));
        gl.activeTexture(gl.TEXTURE0);
        return;
    }
    const h = hillshadeLights(p, zoom, p.anchor.eval(zoom) === 'viewport' ? bearing * Math.PI / 180 : 0); // the map's bearing, also when drawing a terrain tile's picture
    this.set(u.u_light, p.exaggeration.eval(zoom), h.method, h.n);
    gl.uniform2fv(u.u_sun!, h.sun);
    gl.uniform4fv(u.u_shadow!, h.shadow);
    gl.uniform4fv(u.u_highlight!, h.highlight);
    const c = p.accent.eval(zoom); this.set(u.u_accent, c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]);
}

/**
 * Draws a heatmap layer. Without 3D terrain, the densities of all its tiles add up in one picture at a quarter of the
 * resolution of the screen, which is then colored through the ramp. With 3D terrain, as in MapLibre GL JS
 * (prepareHeatmapTerrain and renderHeatmapTerrain), each tile has a picture of its own of 512 pixels a side that covers
 * the screen, and each picture is colored and put onto the map on its own; each bump lies at the height of the ground
 * under its point. On the globe the bumps lie on the sphere, as MapLibre GL JS draws them there.
 */
export function drawHeatmap(this: any, L: CompiledLayer, tr: Transform, items: RenderItem<GLTile>[], target: [number, number], s?: Scene) {
    if (!s?.terrain) return heatPass.call(this, L, tr, items, target, Math.max(1, Math.ceil(target[0] / HEAT_SCALE)), Math.max(1, Math.ceil(target[1] / HEAT_SCALE)));
    for (const it of items) if (it.tile.batches[L.id]) heatPass.call(this, L, tr, [it], target, TILE_SIZE, TILE_SIZE, s);
}

/** Draws the densities of `items` into a picture of `w` by `h` pixels and puts it onto `target` through the ramp. */
function heatPass(this: any, L: CompiledLayer, tr: Transform, items: RenderItem<GLTile>[], target: [number, number], w: number, h: number, s?: Scene) {
    const gl = this.gl, zoom = tr.zoom;
    const back = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    // Densities add up past 1, so the picture holds half-float values where the browser can draw to them.
    this.floatTargets ??= !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    let t = this.heatTarget;
    if (!t || t.w !== w || t.h !== h) {
        if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
        const tex = this.newTexture(), fb = gl.createFramebuffer()!;
        if (this.floatTargets) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        t = this.heatTarget = {fb, tex, w, h};
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.blendFunc(gl.ONE, gl.ONE);
    let u = this.use('heat', tr);
    this.set(u.u_weight, L.p.weight.dd ? 1 : L.p.weight.eval(zoom));
    this.set(u.u_intensity, L.p.intensity.eval(zoom));
    this.set(u.u_radius, L.p.radius.dd ? 0 : L.p.radius.eval(zoom));
    // (The heights are those of the ground under the tile on 3D terrain, and 0 otherwise. u_dem is then still set to a
    // unit that the density picture is not bound to, or the draw would read the picture that it writes.)
    const terrain = s?.terrain && !this.globe ? s.terrain : undefined;
    if (!terrain) this.bindDem(u, null, 0, 0);
    // On the globe with 3D terrain, MapLibre GL JS leaves out the correction of the radius for the latitude of the
    // center (its radiusCorrectionFactor is 1 there), so its bumps are 1 / cos(latitude) times as large on the sphere
    // as without terrain. The heatmap does the same, so that it looks as in MapLibre GL JS. (`use` sets u_cosLat again
    // in the next frame.)
    if (s?.terrain && this.globe) this.set(u.u_cosLat, 1);
    for (const it of items) {
        const b = it.tile.batches[L.id];
        if (!b) continue;
        if (terrain) this.bindDem(u, terrain.dem(it.id), terrain.exaggeration, s!.tr.elevation);
        this.placeTile(u, it.id, it.matrix4);
        this.setAll(u.u_clip, it.clip);
        this.set(u.u_scale, it.scale);
        this.set(u.u_corner, b.grid ? 1 / 7 : 1);
        const tz = it.tile.z ?? it.id.z;
        this.set(u.u_zt, paintT(L.p.weight, tz, zoom), paintT(L.p.radius, tz, zoom));
        gl.bindVertexArray(b.vao);
        if (!b.scalar) { this.fix(3, 1); this.fix(5, 1); }
        if (!b.stroke) this.fix(6, 0);
        gl.drawElements(gl.TRIANGLES, b.count, b.indexType, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, back);
    gl.viewport(0, 0, target[0], target[1]);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const ramp = this.rampTexture(L.ramp!);
    u = this.use('heatColor', tr);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ramp);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    this.setInt(u.u_heat, 0); this.setInt(u.u_ramp, 1);
    this.set(u.u_opacity, L.p.opacity.eval(zoom));
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.current = null;
}

/**
 * Draws the layer `L` of a style with `*-layer-opacity` or `*-layer-blend` into a picture of its own, and puts that onto
 * the map with the opacity and the blending.
 */
export function compositeLayer(this: any, s: Scene, tr: Transform, bySource: Map<string, RenderItem<GLTile>[]>, target: [number, number], pass: 'all' | 'ground' | 'buildings', L: CompiledLayer, opacity: number, blend: string) {
    const gl: WebGL2RenderingContext = this.gl, [w, h] = target, back = gl.getParameter(gl.FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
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
