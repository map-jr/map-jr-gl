// The buildings (`fill-extrusion` layers): their shaders and the code that draws them, which only a style with such a
// layer needs. This is the part `buildings` (parts.ts), which the engine loads with the style; the renderer gets it in
// the scene (`buildingsCode`). `drawBuildings` runs as a method of the renderer, as the functions of terrain.ts do.
// (The renderer puts the triangles of a tile into buffers without this part, so that a tile that comes first is not made
// twice. The tile workers divide the buildings into triangles: see `tessellateExtrusion` in tile.ts.)
import {EXTENT} from '../geo/geo.ts';
import {type CompiledLayer} from '../style/style.ts';
import {colorT, compileProp} from '../style/expr.ts';
import {WALL_OTHER, WALL_TOP} from '../tiles/tile.ts';
import {PATTERN_GLSL, PAT_VS, SHADERS, TERRAIN_GLSL, VS_COMMON, lightOnMap, type GLBuffers, type GLTile, type Scene, type Uniforms} from './gl.ts';
import type {RenderItem} from '../labels/placement.ts';

// Roofs and walls with a height in meters and a baked light level.
const BUILDING = [`${VS_COMMON} ${TERRAIN_GLSL}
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
uniform vec4 u_roof; uniform float u_rh; uniform vec3 u_hb; uniform vec4 u_color; uniform vec3 u_lightPos; uniform vec3 u_lightGlobe; uniform vec3 u_lightColor; uniform float u_lightIntensity; uniform float u_gradient;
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
  if (u_hb.x > 0.5) { height = u_hb.y; base = min(u_hb.z, height); z = roof || t > 0.5 ? height : base; }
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
  vec4 color = mix(a_color, a_color1, u_ct.xxxy), c = PAT > 0.5 ? vec4(1.0, 1.0, 1.0, u_color.a) : vec4(color.rgb * u_color.rgb, color.a * u_color.a);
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
  lit = mix(1.0 - u_lightIntensity, max(1.0 - value + u_lightIntensity, 1.0), lit);
  if (!roof) lit *= (1.0 - u_gradient) + u_gradient * clamp((t + base) * sqrt(height / 150.0), mix(0.7, 0.98, 1.0 - u_lightIntensity), 1.0);
  v_color = vec4(clamp(rgb * lit * u_lightColor, mix(vec3(0.0), vec3(0.3), 1.0 - u_lightColor), vec3(1.0)), c.a);
  // On 3D terrain the whole polygon stands on the ground at its centroid, and a base of 0 reaches 10 m lower, so that
  // the walls go into a slope (as in MapLibre GL JS). On the globe the sphere hides a point behind it (horizonSide3).
  float h = z + ground(a_centroid / ${EXTENT}.0) - (u_exag != 0.0 && !roof && t < 0.5 && z <= 0.0 ? 10.0 : 0.0);
  v_side = horizonSide3(a_v.xy, h);
  gl_Position = toClip3D(a_v.xy, h);
}`, `
in vec4 v_color; in float v_side; out vec4 o;
#ifdef PATTERN
in vec2 v_p; ${PATTERN_GLSL}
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
#ifdef PATTERN
  o = tile(v_p) * vec4(v_color.rgb, 1.0) * v_color.a;
#else
  o = vec4(v_color.rgb * v_color.a, v_color.a);
#endif
}`];

/** Adds the programs of this part to the renderer: `part()` calls it when the part loads. */
export const registerShaders = () => {
    SHADERS.extrusion = BUILDING;
    // (The walls of buildings without a pattern, a roof shape or rounded corners come from a texture, a quarter of the memory of vertices; #5038.
    // Instances were slower: WebGL has no first instance, and on an Apple M4 each range of cells then cost more than its draw.)
    SHADERS.extrusionWalls = ['#define WALLS\n' + BUILDING[0], BUILDING[1]];
    // (fill-extrusion-pattern has a program of its own: the table of the images of `PAT_VS` made the first draw of every
    // building layer later in software GL, where the shader compiles at its first draw.)
    SHADERS.extrusionPattern = ['#define PATTERN\n' + BUILDING[0], '#define PATTERN\n' + BUILDING[1]];
};

// How the light's direction maps to tile coordinates (y points south) and turns with the bearing.
const LIGHT_X = -1, LIGHT_Y = -1, LIGHT_TURN = 1;

type Item = RenderItem<GLTile>;

/**
 * Draws a fill-extrusion layer, moved by (tx, ty) pixels. Buildings are the one layer that needs depth sorting; everything
 * else is painted back to front. The functions are those of `drawLayers` in gl.ts, which calls this for each layer, and `key1` is its key of the batch 1 (see `nthBatch`).
 */
export function drawBuildings(this: any, s: Scene, tr: Scene['tr'], L: CompiledLayer, items: Item[], tx: number, ty: number,
    inView: (b: GLBuffers, m: ArrayLike<number>, reach?: number, top?: number) => readonly number[] | null, drawRanges: (b: GLBuffers, r: readonly number[] | null) => void,
    patTable: (u: Uniforms, names: readonly string[], m: number[]) => boolean, tilePixels: (id: Item['id']) => number[], nthBatch: (it: Item, id: string, key1: string, k: number) => GLBuffers | undefined,
    key1: string, moveTile: (it: Item, tx: number, ty: number) => Float32Array, shiftBy: (it: Item, tx: number, ty: number) => number[] | undefined) {
    const gl: WebGL2RenderingContext = this.gl, zoom = tr.zoom, pending: (() => void)[] = [], hb = [L.p.height, L.p.base].map(q => q.dd ? 0 : Math.max(0, q.eval(zoom)));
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
    // The images of a pattern that does not depend on the feature, as a table of one; see `patTable`.
    let patOne: string[] | undefined;
    // The programs whose values of the layer are set. (The walls of a layer have a program of their own, which gets the uniforms of the layer too.)
    const ready = new Set<Uniforms>(), pat = !!(L.p.pattern.dd || L.p.pattern.eval(zoom));
    /** Places a batch: this is the same in its depth pass and in its color pass. False when none of its images is available. */
    const place = (u: Uniforms, it: Item, b: GLBuffers, m: Float32Array, sh: number[] | undefined, ct: Float32List) => {
        // (The walls take the height in meters to tile units as MapLibre GL JS does, whose tiles have 8192 units.)
        const names = b.pats ?? patOne;
        if (names) { if (!patTable(u, names, tilePixels(it.id))) return false; this.set(u.u_hf, -(2 ** it.id.z) / 2 / EXTENT); }
        this.bindDem(u, s.terrain ? s.terrain.dem(it.id) : null, s.terrain?.exaggeration ?? 0, s.terrain ? s.tr.elevation : 0);
        this.placeTile(u, it.id, m, sh);
        this.setAll(u.u_clip, it.clip);
        gl.bindVertexArray(b.vao);
        // Attributes without a buffer read these constants, so shaders need no variants.
        if (!b.color) { this.fix(1, 1); this.fix(12, 1); }
        // (A batch without roof shapes reads -1 for the part of the roof height: its vertices keep their heights.)
        if (!(b.stroke! & 1)) this.fix(4, 1);
        if (!(b.stroke! & 2)) this.fix(7, -1);
        this.setAll(u.u_ct, ct);
        this.set(u.u_hb, +!!b.lift, hb[0], hb[1]);
        return true;
    };
    draw: for (const it of items) for (let k = 0, b: GLBuffers | undefined; (b = nthBatch(it, L.id, key1, k)); k++) {
        // (The height of the cells of a batch whose heights the layer gives.)
        const batch = b, m = moveTile(it, tx, ty), ranges = inView(b, m, 0, b.lift ? Math.max(hb[0], hb[1]) : undefined);
        if (ranges && !ranges.length) continue;
        // (A tile that was built before its layer got a pattern is built again.)
        const program = b.wall ? 'extrusionWalls' : pat ? 'extrusionPattern' : 'extrusion', u: Uniforms = this.use(program, tr);
        if (!ready.has(u)) {
            ready.add(u);
            if (b.wall) this.setInt(u.u_walls, 5);
            // The position of the light is a distance, an azimuth and a polar angle. With the `viewport`
            // anchor (the default) the light turns with the view; with `map` it stays at one compass direction.
            // (The values of the light can be functions of zoom.)
            const light = s.light ?? {}, at = (v: unknown, kind: 'number' | 'color' | 'string', def: unknown) => compileProp(v, kind, def).eval(zoom);
            const [r, az, polar] = at(light.position, 'string', [1.15, 210, 30]) as number[], lc = at(light.color, 'color', '#fff') as number[];
            const a = (az + 90) * Math.PI / 180 + (lightOnMap(light, zoom) ? 0 : LIGHT_TURN * tr.bearing * Math.PI / 180), p = polar * Math.PI / 180;
            const lx = LIGHT_X * r * Math.cos(a) * Math.sin(p), ly = LIGHT_Y * r * Math.sin(a) * Math.sin(p), lz = r * Math.cos(p);
            this.set(u.u_lightPos, lx, ly, lz);
            // On the globe, the light turned from east, south and up at the center of the map to the axes of
            // the sphere (MapLibre's transformLightDirection). Here x and y of the light and of the normals have the opposite sign
            // of MapLibre's (LIGHT_X, LIGHT_Y), and the shader turns them back.
            if (this.globe) {
                const sl = Math.sin(tr.lng * Math.PI / 180), cl = Math.cos(tr.lng * Math.PI / 180), sp = Math.sin(tr.lat * Math.PI / 180), cp = Math.cos(tr.lat * Math.PI / 180);
                this.set(u.u_lightGlobe, -lx * cl - ly * sl * sp + lz * sl * cp, ly * cp + lz * sp, lx * sl - ly * cl * sp + lz * cl * cp);
            }
            this.set(u.u_lightColor, lc[0], lc[1], lc[2]);
            this.set(u.u_lightIntensity, at(light.intensity, 'number', 0.5) as number);
            this.set(u.u_gradient, L.p.gradient.eval(zoom) === false ? 0 : 1);
            const base = L.p.color.dd ? [1, 1, 1, 1] : L.p.color.eval(zoom);
            this.set(u.u_color, base[0] * base[3], base[1] * base[3], base[2] * base[3], L.p.opacity.eval(zoom));
            // fill-extrusion-roof-color, also while it transitions from or to fill-extrusion-color (see compileLayer).
            const roof = !L.roofed && !('end' in L.p.roof) ? [0, 0, 0, 0] : L.p.roof.dd ? [1, 1, 1, 1] : L.p.roof.eval(zoom);
            // fill-extrusion-roof-height that does not depend on the feature, with its transition (see `buildTile`).
            this.set(u.u_rh, L.p.roofHeight.dd ? 0 : L.p.roofHeight.eval(zoom));
            this.set(u.u_roof, roof[0] * roof[3], roof[1] * roof[3], roof[2] * roof[3], L.roofed || 'end' in L.p.roof ? 1 : 0);
            // fill-extrusion-pattern: nothing is drawn while the image is not available. With a pattern for
            // each feature, a feature whose image is missing is not drawn (see `PAT_VS`).
            const name = L.p.pattern.dd ? '' : L.p.pattern.eval(zoom), img = name ? s.icon?.(name) : undefined;
            if (name && !img) break draw;
            if (img) patOne = [name];
            this.fix(14, 0);
        }
        const sh = shiftBy(it, tx, ty), ct = colorT(L.p.color, L.p.opacity, it.tile.z ?? it.id.z, zoom);
        if (!place(u, it, b, m, sh, ct)) continue;
        // Depth first, color second: translucent buildings then blend once, with the nearest surface only.
        gl.colorMask(false, false, false, false);
        drawRanges(b, ranges);
        gl.colorMask(true, true, true, true);
        pending.push(() => { place(this.use(program, tr), it, batch, m, sh, ct); drawRanges(batch, ranges); });
    }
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
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(0, -8);
    for (const draw of pending) draw();
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(true);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
}
