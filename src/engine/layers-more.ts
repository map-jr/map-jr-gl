/**
 * The layer types that only some maps have (#2215): `heatmap`, `hillshade` and `color-relief`, and raster layers with
 * `raster-color` (#4106). Their shaders and the
 * code that draws them are a part of the library that loads on demand (see parts.ts): the engine loads it when the
 * style has a layer of one of these types, and the renderer draws such a layer once it is there. The functions run as
 * methods of the renderer: each is called with `fn.call(this, ...)` and reads the members of the renderer (see
 * terrain.ts).
 */
import {EXTENT, TILE_SIZE} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {SHADERS, VS_COMMON, FS_CLIP_SCREEN, TERRAIN_GLSL, type GLTile, type Scene} from './gl.ts';
import type {CompiledLayer} from '../style/style.ts';
import {paintT, colorRamp} from '../style/expr.ts';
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

/** Adds the programs of this part to `SHADERS`. `part()` calls it once the module has loaded, so that no order of evaluation matters (#3284). */
export function registerShaders() {
    Object.assign(SHADERS, {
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
  vec2 deriv = (texture(u_image, v_uv).rg - 128.0 / 255.0) * 8.0 / scaleFactor;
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
}`],

    // A raster layer with `raster-color` (#4106), as the Mapbox style specification describes it: the value of a pixel
    // is `raster-color-mix` (u_mix) applied to its red, green and blue, plus the fourth number, and `u_ramp` has the color
    // at 256 values spread over `raster-color-range` (u_range: its start and 1 / its length). The alpha of the pixel
    // applies to the color, and u_adjust.x has `raster-opacity` and the fade-in of the tile (see the raster shader).
    rasterColor: [SHADERS.raster[0], `
uniform sampler2D u_image; uniform sampler2D u_ramp; uniform vec4 u_clip; uniform mat3 u_screen; uniform vec3 u_adjust; uniform vec4 u_mix; uniform vec2 u_range; in vec3 v_uvq; in vec2 v_tile; in float v_fold; out vec4 o;
void main() {
  ${FS_CLIP_SCREEN}
  if (v_fold < 0.0) discard;
  vec4 c = texture(u_image, v_uvq.xy / v_uvq.z);
  float t = clamp((dot(c.a > 0.0 ? c.rgb / c.a : c.rgb, u_mix.rgb) + u_mix.a - u_range.x) * u_range.y, 0.0, 1.0);
  o = texture(u_ramp, vec2((t * 255.0 + 0.5) / 256.0, 0.5)) * c.a * u_adjust.x;
}`]
});
}

/**
 * Sets the uniforms of a raster layer with `raster-color` (#4106). The ramp is made again when `raster-color-range` has
 * changed (a zoom curve, a transition), and the texture of the ramp before is deleted. No tile is built again.
 */
export function rasterColor(this: any, L: CompiledLayer, u: Record<string, WebGLUniformLocation>, zoom: number) {
    const gl: WebGL2RenderingContext = this.gl, p = L.p, r = p.colorRange.eval(zoom), m = p.colorMix.eval(zoom), at = r + '';
    if (L.rampAt !== at) {
        const old = L.ramp && this.ramps.get(L.ramp);
        if (old) { gl.deleteTexture(old); this.ramps.delete(L.ramp); }
        L.rampAt = at;
        L.ramp = colorRamp(JSON.parse(L.paint['raster-color']), Array.from({length: 256}, (_, i) => r[0] + (r[1] - r[0]) * i / 255));
    }
    gl.uniform4f(u.u_mix, m[0], m[1], m[2], m[3]);
    gl.uniform2f(u.u_range, r[0], 1 / (r[1] - r[0] || 1));
    gl.uniform1i(u.u_ramp, 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.ramp));
    gl.activeTexture(gl.TEXTURE0);
}

/** Sets the uniforms of a `hillshade` or a `color-relief` layer (`u`: the uniforms of its program) before its tiles are drawn. */
export function demUniforms(this: any, L: CompiledLayer, u: Record<string, WebGLUniformLocation>, zoom: number, bearing: number) {
    const gl: WebGL2RenderingContext = this.gl, p = L.p;
    if (L.relief) {
        gl.uniform1f(u.u_opacity, p.opacity.eval(zoom));
        gl.uniform1i(u.u_ramp, 1); gl.uniform1i(u.u_stops, 2);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.ramp!));
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.rampTexture(L.relief));
        gl.activeTexture(gl.TEXTURE0);
        return;
    }
    const h = hillshadeLights(p, zoom, p.anchor.eval(zoom) === 'viewport' ? bearing * Math.PI / 180 : 0); // the map's bearing, also when drawing a terrain tile's picture
    gl.uniform3f(u.u_light, p.exaggeration.eval(zoom), h.method, h.n);
    gl.uniform2fv(u.u_sun, h.sun);
    gl.uniform4fv(u.u_shadow, h.shadow);
    gl.uniform4fv(u.u_highlight, h.highlight);
    const c = p.accent.eval(zoom); gl.uniform4f(u.u_accent, c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]);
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
    gl.uniform1f(u.u_weight, L.p.weight.dd ? 1 : L.p.weight.eval(zoom));
    gl.uniform1f(u.u_intensity, L.p.intensity.eval(zoom));
    gl.uniform1f(u.u_radius, L.p.radius.dd ? 0 : L.p.radius.eval(zoom));
    // (The heights are those of the ground under the tile on 3D terrain, and 0 otherwise. u_dem is then still set to a
    // unit that the density picture is not bound to, or the draw would read the picture that it writes.)
    const terrain = s?.terrain && !this.globe ? s.terrain : undefined;
    if (!terrain) this.bindDem(u, null, 0, 0);
    // On the globe with 3D terrain, MapLibre GL JS leaves out the correction of the radius for the latitude of the
    // center (its radiusCorrectionFactor is 1 there), so its bumps are 1 / cos(latitude) times as large on the sphere
    // as without terrain. The heatmap does the same, so that it looks as in MapLibre GL JS. (`use` sets u_cosLat again
    // in the next frame.)
    if (s?.terrain && this.globe) gl.uniform1f(u.u_cosLat, 1);
    for (const it of items) {
        const b = it.tile.batches[L.id];
        if (!b) continue;
        if (terrain) this.bindDem(u, terrain.dem(it.id), terrain.exaggeration, s!.tr.elevation);
        this.placeTile(u, it.id, it.matrix4);
        gl.uniform4fv(u.u_clip, it.clip);
        gl.uniform1f(u.u_scale, it.scale);
        gl.uniform1f(u.u_corner, b.grid ? 1 / 7 : 1);
        const tz = it.tile.z ?? it.id.z;
        gl.uniform2f(u.u_zt, paintT(L.p.weight, tz, zoom), paintT(L.p.radius, tz, zoom));
        gl.bindVertexArray(b.vao);
        if (!b.scalar) { gl.vertexAttrib1f(3, 1); gl.vertexAttrib1f(5, 1); }
        if (!b.stroke) gl.vertexAttrib1f(6, 0);
        gl.drawElements(gl.TRIANGLES, b.count, b.indexType, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, back);
    gl.viewport(0, 0, target[0], target[1]);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const ramp = this.rampTexture(L.ramp!);
    u = this.use('heatColor', tr);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ramp);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.uniform1i(u.u_heat, 0); gl.uniform1i(u.u_ramp, 1);
    gl.uniform1f(u.u_opacity, L.p.opacity.eval(zoom));
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.current = null;
}
