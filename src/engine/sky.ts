// The sky above the horizon and the fog on the ground (#5190): the code that only a map with a `sky`
// in its style needs. This is the part `sky` (parts.ts), which the engine loads with the style; the renderer gets it in
// the scene (`skyCode`). `drawSky` and `drawFog` run as methods of the renderer, as the functions of terrain.ts do.
// (`skyValues` is in gl.ts: the halo of the globe needs it without this part. The mesh of 3D terrain draws the fog in its
// own shader, with the values of `setFog`: see terrain.ts.)
import {EXTENT, clamp} from '../geo/geo.ts';
import {SHADERS, VS_COMMON, screenToTile, skyValues, type Scene, type Uniforms} from './gl.ts';

// The sky (the `sky` of the style): a quad over the screen. u_sky has the distance of the horizon line in device
// pixels along its normal (u_sky.zw, up on the screen, turned by the roll) and the height of the band in which
// sky-color turns into horizon-color; below the line nothing is drawn.
// On the globe (u_globeSky.x, the change to the globe, above 0) it follows MapLibre's sky.fragment.glsl: the
// distance to the horizon is the angle of the ray of the pixel past the edge of the sphere times the distance of the
// camera (u_globeSky.y), and the sky fades where the ray misses the atmosphere and as the camera leaves it, times
// 1 - atmosphere-blend (u_globeSky.z). u_rays, u_cam and u_halo.y are those of the halo (`HALO` in globe.ts).
const SKY = [`layout(location=0) in vec2 a_pos; void main() { gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform vec4 u_sky; uniform vec4 u_skyColor; uniform vec4 u_horizonColor; uniform vec3 u_globeSky; uniform mat3 u_rays; uniform vec3 u_cam; uniform vec2 u_halo; uniform vec2 u_view; out vec4 o;
void main() {
  float b = dot(gl_FragCoord.xy, u_sky.zw) - u_sky.x, a = 1.0;
  if (u_globeSky.x > 0.0) {
    vec3 r = normalize(u_rays * vec3(gl_FragCoord.x / u_halo.y, u_view.y - gl_FragCoord.y / u_halo.y, 1.0));
    float d = length(u_cam), c = max(dot(r, -u_cam), 0.0), h = 100.0 / 6371.0;
    b = mix(b, ((acos(clamp(dot(r, -u_cam) / d, -1.0, 1.0)) - asin(min(1.0 / d, 1.0))) * u_globeSky.y + 1.0) * u_halo.y, u_globeSky.x);
    a = mix(1.0, (1.0 - smoothstep(h, 10.0 * h, d - 1.0)) * (1.0 - smoothstep(0.0, h, sqrt(max(d * d - c * c, 0.0)) - 1.0)) * u_globeSky.z, u_globeSky.x);
  }
  if (b <= 0.0) discard;
  o = (b < u_sky.y ? mix(u_skyColor, u_horizonColor, pow(1.0 - b / u_sky.y, 2.0)) : u_skyColor) * a;
}`];

// (The fog over the ground without 3D terrain, as MapLibre GL JS draws it: see `drawFog`.) In Mercator the quad of the screen: u_plane takes a
// pixel to the ground, as (x, y, 1) / w in the units of a tile. 1 / w is linear on the screen, and so are the depth and the fog that come from it.
// On the globe it is the quad of the screen too, and the ground is where the ray of the pixel (u_rays) meets the sphere. The grid of the tiles
// (`globeMesh`) has flat cells of up to 0.35 degrees: from zoom 15 or so they lie deeper under the sphere than the camera is above it, which gives
// them a wrong distance and clips them at the horizon. u_cam has the camera in radii and the square of the distance to the horizon, and u_halo.x
// the scale of the depth. During the change to the globe the ground is no sphere, and the grid is drawn: v_at has the depth of the buildings there
// (that depth in gl_Position would cut the ground at the far plane of Mercator) and the distance in Mercator.
// u_fog has fog-ground-blend, horizon-fog-blend and the opacity; u_fogRange the near and the far distance of the fog (`fogRange`), and on the globe
// the same two in radii; u_depth the depth range of the buildings.
const FOG = [`${VS_COMMON}
layout(location=0) in vec2 a_pos; uniform mat3 u_plane; uniform vec2 u_depth; out vec3 v_at;
void main() {
#ifdef GLOBE
  if (u_globeness >= 1.0) { v_at = vec3(1.0); gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); return; }
  v_at = vec3(toClip3D(a_pos, 0.0).z, (u_matrix * vec4(unpole(a_pos), 0.0, 1.0)).w, 0.0); gl_Position = toClip(a_pos);
#else
  v_at = u_plane * vec3(a_pos, 1.0); gl_Position = vec4(a_pos * 2.0 - 1.0, u_depth.x + u_depth.y * v_at.z, 1.0);
#endif
}`, `
uniform vec3 u_fog; uniform vec4 u_fogRange; uniform vec4 u_fogColor; uniform vec4 u_horizonColor; uniform vec4 u_clip; uniform float u_globeness; uniform mat3 u_rays; uniform vec4 u_cam; uniform vec2 u_halo; uniform vec2 u_view; in vec3 v_at; out vec4 o;
float at(vec2 r, float i) { return r.y / (r.y - r.x) * (1.0 - r.x * i); }
void main() {
#ifdef GLOBE
  vec3 q = u_rays * vec3(gl_FragCoord.x / u_halo.y, u_view.y - gl_FragCoord.y / u_halo.y, 1.0);
  // (The ray misses the sphere where b or d is negative. i is 1 / the distance to the ground.)
  float b = -dot(normalize(q), u_cam.xyz), d = b * b - u_cam.w, i = (b + sqrt(max(d, 0.0))) / u_cam.w, f = mix(at(u_fogRange.xy, 1.0 / v_at.y), at(u_fogRange.zw, i), u_globeness);
  if (u_globeness < 1.0) gl_FragDepth = 0.5 + 0.5 * v_at.x * gl_FragCoord.w; else if (min(b, d) < 0.0) discard; else gl_FragDepth = 1.0 - u_halo.x * length(q) * i;
#else
  float f = at(u_fogRange.xy, v_at.z);
  if (f > 1.0 || any(lessThan(v_at.xy, u_clip.xy * v_at.z)) || any(greaterThan(v_at.xy, u_clip.zw * v_at.z))) discard;
#endif
  float k = clamp((f - u_fog.x) / (1.0 - u_fog.x), 0.0, 1.0);
  // (The two colors mix in linear space, premultiplied, as the uniforms have them, and the fog then covers the ground as a usual layer does.)
  o = pow(mix(u_fogColor, u_horizonColor, smoothstep(u_fog.y, 1.0, f)), vec4(1.0 / 2.2)) * k * k * u_fog.z;
}`];

/** Adds the programs of this part to the renderer: `part()` calls it when the part loads. */
export const registerShaders = () => { SHADERS.sky = SKY; SHADERS.fog = FOG; };

/** How far the camera of the globe is out of the atmosphere, from 0 to 1 (`getAtmosphereAltitudeBlend` of MapLibre GL JS). `cam` is its place in radii. */
const risen = (cam: number[]) => { const h = 100 / 6371, x = clamp((Math.hypot(...cam) - 1 - h) / (9 * h), 0, 1); return x * x * (3 - 2 * x); };

/**
 * The index of the layer that the fog is drawn over, or -1 without fog: the last shown layer that MapLibre GL JS draws
 * into the pictures of 3D terrain (`isRenderedToTexture`).
 */
export function fogLayer(s: Scene, shown: (L: Scene['layers'][number]) => boolean) {
    if (!s.sky || s.tr.pitch <= 60 || skyValues(s.sky, s.tr.zoom, s.tr.pitch).ground >= 1) return -1;
    return s.layers.findLastIndex(L => shown(L) && !L.raised && ['background', 'fill', 'line', 'raster', 'hillshade', 'color-relief'].includes(L.type));
}

/** Sets the uniforms of the fog, for `FOG` and for the mesh of 3D terrain. On the globe `unit` is the length of a radius in the distances of the program. */
export function setFog(this: any, s: Scene, u: Uniforms, unit = 1) {
    const tr = s.tr, g = s.globe, v = skyValues(s.sky!, tr.zoom, tr.pitch), a = g ? risen(g.cam) : 0;
    const range: number[] = tr.fogRange(), color = (c: number[]) => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]].map(v => v ** 2.2);
    // (The fog of the globe starts at the distance of the map center and ends at the horizon, which is that of the ground
    // of the center when it lies below the sea. It fades as the camera rises.)
    if (g) {
        const c = tr.cameraDistance * 2 * Math.PI * g.cosLat / tr.worldSize, q = Math.hypot(...g.cam) ** 2, h = Math.sqrt(Math.max(q - (1 + Math.min(tr.elevation, 0) / 6371008.8) ** 2, 1e-15));
        range.push(Math.min(c, h) * unit, (c < h ? h : 2 * h) * unit);
        this.set(u.u_cam, g.cam[0], g.cam[1], g.cam[2], Math.max(q - 1, 1e-15));
    }
    this.set(u.u_fog, v.ground, Math.min(v.horizonFog, 0.999), v.opacity * (g ? 1 - g.t + g.t * (1 - a) * (1 - v.atmosphere * a) : 1));
    this.set(u.u_fogRange, range[0], range[1], range[2] ?? 0, range[3] ?? 0);
    this.setAll(u.u_fogColor, color(v.fog)); this.setAll(u.u_horizonColor, color(v.horizon));
}

/**
 * The fog of the `sky` over the ground without 3D terrain, as `drawFog` of MapLibre GL JS 6.23 draws it: once, over the
 * layers on the ground and under the layers after them, and not over the buildings that are drawn already.
 */
export function drawFog(this: any, s: Scene) {
    const tr = s.tr, g = s.globe, gl = this.gl, u = this.use('fog', tr);
    setFog.call(this, s, u);
    if (g) {
        gl.uniformMatrix3fv(u.u_rays!, false, g.rays);
        // (The depth of `toClip3D` is 1 - 0.0005 · u_globe[3].w / w, and w is the distance along the view times the length of the last row of u_globe.)
        this.set(u.u_halo, 0.00025 * g.m[15] / Math.hypot(g.m[3], g.m[7], g.m[11]), this.canvas.height / tr.height);
    }
    if (this.extrusionDepth) { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); }
    // (Without the back faces: during the change to the globe the ground folds over itself at the horizon.)
    if (g && g.t < 1) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); this.drawSphere(u, tr); gl.disable(gl.CULL_FACE); }
    else {
        if (!g) {
            const z = Math.max(0, Math.floor(tr.zoom)), n = 2 ** z, id = {z, x: Math.floor(tr.mx * n), y: Math.floor(tr.my * n), w: 0, key: ''}, W = this.canvas.width, H = this.canvas.height;
            const m = screenToTile(tr.tileMatrix4(id), [W, H]), [near, far] = tr.depthRange();
            gl.uniformMatrix3fv(u.u_plane!, false, m.map((q, i) => q * (i < 3 ? W : i < 6 ? H : 1)));
            this.set(u.u_depth, (far + near) / (far - near), -2 * far * near / (far - near));
            this.set(u.u_clip, tr.copies ? -1e12 : -id.x * EXTENT, -id.y * EXTENT, tr.copies ? 1e12 : (n - id.x) * EXTENT, (n - id.y) * EXTENT);
        }
        gl.bindVertexArray(this.quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
}

/** The sky of the style above the horizon, in Mercator and, on the globe, blended into the space around it, over that space (see space.ts). */
export function drawSky(this: any, s: Scene) {
    const tr = s.tr, g = s.globe;
    if (!s.sky) return;
    const v = skyValues(s.sky, tr.zoom, tr.pitch), gl = this.gl, k = this.canvas.height / tr.height;
    // (The horizon is above the map center along the up of the camera, which the roll turns: `horizon()`, or in Mercator a pixel under
    // the line where the ground meets the far plane, when that is higher, as `getMercatorSkyHorizon` of MapLibre GL JS has it: #5211.)
    const r = tr.roll * Math.PI / 180, nx = -Math.sin(r), ny = Math.cos(r), p = tr.pitch * Math.PI / 180, d = tr.cameraDistance;
    const up = d * Math.cos(p) + (tr.elevation - Math.min(0, tr.elevation, tr.lowUnder ?? 0)) * tr.pixelsPerMetre;
    const hz = Math.max(tr.horizon(), !g && Math.sin(p) > 1e-6 && up > 0 ? d * (Math.cos(p) - up / tr.farZ()) / Math.sin(p) - 1 : -Infinity);
    const line = [((tr.cx + hz * nx) * nx + (tr.height - tr.cy + hz * ny) * ny) * k, nx, ny];
    // (Space and its stars are behind the sky: the sky is drawn over them. In Mercator they are above the line, #4458.)
    s.spaceCode?.drawSpace.call(this, s, v, line);
    const u = this.use('sky', tr);
    if (g) {
        // atmosphere-blend fades as the camera rises, as in drawHalo (MapLibre's getAtmosphereAltitudeBlend).
        this.set(u.u_globeSky, g.t, tr.cameraDistance, 1 - v.atmosphere * risen(g.cam));
        gl.uniformMatrix3fv(u.u_rays!, false, g.rays);
        this.setAll(u.u_cam, g.cam);
        this.set(u.u_halo, 0, k);
    } else this.set(u.u_globeSky, 0, 0, 0);
    this.set(u.u_sky, line[0], Math.max(v.skyBlend, 1e-6) * this.canvas.height / 2, nx, ny);
    // (The colors of `skyValues` are not premultiplied; the canvas is, and a translucent sky shows space behind it.)
    this.set(u.u_skyColor, v.sky[0] * v.sky[3], v.sky[1] * v.sky[3], v.sky[2] * v.sky[3], v.sky[3]);
    this.set(u.u_horizonColor, v.horizon[0] * v.horizon[3], v.horizon[1] * v.horizon[3], v.horizon[2] * v.horizon[3], v.horizon[3]);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
