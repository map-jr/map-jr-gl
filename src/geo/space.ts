// Space around the globe (#4108) and above the horizon of Mercator (#4458): the `space-color`, the Milky Way and the
// stars of the `sky` of a style. This is the part `space` (src/engine/parts.ts), which the engine loads when the `sky`
// of the style has one of these properties, so that a map without them does not download this code; the renderer gets
// it in the scene (`spaceCode`).
import {STARS as STAR_DATA} from './bright-stars.ts';
import {SHADERS, type Scene, type skyValues} from '../engine/gl.ts';

// Space around the globe (#4108): the `space-color` of `sky`, the Milky Way of `milky-way-intensity` and the stars of
// `star-intensity`, drawn before the sky where the ray of a pixel misses the sphere. The stars are fixed to the globe: a
// cell of a grid of 160 by 160 on each face of a cube around it (with equal angles, so that the cells near the corners
// are not smaller) holds a star with a probability of 0.6, at a place, a brightness and a tint from a hash of the cell.
// These are the faint stars between the real ones of STARS, none brighter than the faintest of those: a spot of 1 to 2
// pixels (w, in device pixels) that keeps its size at every zoom, and a lower intensity shows fewer of them. The hash is lowbias32 of hash-prospector (public domain).
// The Milky Way lies where it is in the real sky, turned so that right ascension 0 is over longitude 0 (G is the
// galactic center, Y the direction of galactic longitude 90 and N the galactic north pole, J2000). Its light is a model
// of what a dark sky shows, with the places of its parts from their galactic coordinates: a disk that is brightest and
// thickest toward the center and has wings of light on each side; the bulge with the star clouds of Sagittarius and
// Scutum; the brighter parts in Cygnus, Carina and Norma; the Magellanic Clouds and the Andromeda galaxy; and the red
// glow of the nebulae of Sagittarius, Carina and Cygnus. Large star clouds and the grain of unresolved stars come from
// value noise. Dust dims and reddens it in filaments (ridged value noise) along the whole plane, most in one lane north
// of the plane, the Great Rift from Cygnus to Centaurus, north of the bulge in Ophiuchus and in the Coalsack, and it
// hides most of the stars behind it. The light saturates as 1 - e^-x. The details are made up, so it
// is not a picture of the sky. u_halo is the change to the globe and the device pixels per pixel; u_stars has the
// intensity of the stars and of the Milky Way. u_inner is the square of the radius of the sphere inside which nothing is
// drawn: a little less than 1, so that space reaches under the edge of the globe (see drawSpace). In Mercator nothing is
// drawn on or below the line of the horizon of the sky: u_line has its distance in device pixels along its normal
// (u_line.yz), as u_sky of the sky has them. The hash needs integers
// of 32 bits: WebKit on Linux keeps the default mediump int of a fragment shader at 16 bits, and it drew every faint star
// in the same place and no Milky Way (#4181).
export const SPACE: [string, string] = [`layout(location=0) in vec2 a_pos; void main() { gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
precision highp int; uniform mat3 u_rays; uniform vec3 u_cam; uniform vec4 u_space; uniform vec2 u_stars; uniform vec2 u_halo; uniform vec2 u_view; uniform float u_inner; uniform vec3 u_line; out vec4 o;
const vec3 G = vec3(-0.87344, -0.48384, -0.05488), Y = vec3(-0.44483, 0.74698, 0.49411), N = vec3(-0.19808, 0.45598, -0.86767);
uint mix32(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; return x ^ (x >> 16); }
float hash(vec3 i) { uvec3 u = uvec3(ivec3(i) + 4096); return float(mix32(u.x + 8192u * (u.y + 8192u * u.z)) >> 8) / 16777216.0; }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p), e = vec3(1.0, 0.0, 0.0);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + e.xyy), f.x), mix(hash(i + e.yxy), hash(i + e.xxy), f.x), f.y),
    mix(mix(hash(i + e.yyx), hash(i + e.xyx), f.x), mix(hash(i + e.yxx), hash(i + e.xxx), f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.03) + 0.125 * noise(p * 4.01) + 0.0625 * noise(p * 8.05); }
// A Gaussian of the angle from the galactic longitude and latitude e.xy, with the sizes e.zw in radians.
float blob(float l, float b, vec4 e) { vec2 d = vec2((mod(l - e.x + 3.1415927, 6.2831853) - 3.1415927) * cos(b), b - e.y) / e.zw; return exp(-dot(d, d)); }
// The same, with its axes turned by the angle a.
float tilted(float l, float b, vec4 e, float a) { vec2 d = vec2((mod(l - e.x + 3.1415927, 6.2831853) - 3.1415927) * cos(b), b - e.y) * mat2(cos(a), sin(a), -sin(a), cos(a)) / e.zw; return exp(-dot(d, d)); }
void main() {
  vec3 q = u_rays * vec3(gl_FragCoord.x / u_halo.y, u_view.y - gl_FragCoord.y / u_halo.y, 1.0), r = normalize(q), m = abs(r);
  float c = dot(r, -u_cam), band = 0.0, dim = 1.0;
  if (c > 0.0 && dot(u_cam, u_cam) - c * c < u_inner || dot(gl_FragCoord.xy, u_line.yz) <= u_line.x) discard;
  o = u_space;
  if (u_stars.y > 0.0) {
    // (b and l: the galactic latitude and longitude in radians; h: the half height of the disk.)
    float b = asin(clamp(dot(r, N), -1.0, 1.0)), l = atan(dot(r, Y), dot(r, G)), al = abs(l), h = 0.09 + 0.09 * exp(-al / 0.7);
    float n = fbm(r * 12.0), big = fbm(r * 4.0 + 3.0), ridge = pow(1.0 - abs(2.0 * fbm(r * 27.0 + 7.0) - 1.0), 3.0);
    // (along: the light along the plane; disk: the textured band; wings: the smooth glow that fades away from it.)
    float along = 0.3 + 0.7 * exp(-al / 1.2) + 0.35 * blob(l, b, vec4(1.31, 0.0, 0.25, 0.1)) + 0.35 * blob(l, b, vec4(-1.27, -0.01, 0.22, 0.1)) + 0.25 * blob(l, b, vec4(-0.5, 0.0, 0.3, 0.1));
    float disk = 0.55 * exp(-b * b / (h * h)) * along, wings = (0.25 * exp(-abs(b) / 0.22) + 0.05 * exp(-abs(b) / 0.45)) * (0.5 + 0.5 * exp(-al / 1.5));
    float bulge = 0.3 * blob(l, b, vec4(0.0, -0.03, 0.2, 0.12)) + 0.35 * blob(l, b, vec4(0.03, -0.06, 0.07, 0.05))
      + 0.3 * blob(l, b, vec4(0.21, -0.02, 0.035, 0.03)) + 0.3 * blob(l, b, vec4(0.47, -0.035, 0.06, 0.045));
    // (The Magellanic Clouds are clumps of light with a bar, the Large one with the Tarantula nebula; Andromeda is a
    // tilted ellipse with a core.)
    float clump = smoothstep(0.3, 0.7, fbm(r * 60.0 + 5.0)), lmc = 0.5 * blob(l, b, vec4(-1.388, -0.574, 0.045, 0.04)) + 0.5 * tilted(l, b, vec4(-1.39, -0.578, 0.035, 0.01), 0.4);
    float smc = 0.35 * tilted(l, b, vec4(-0.998, -0.773, 0.022, 0.012), -0.5), m31 = 0.12 * tilted(l, b, vec4(2.115, -0.3765, 0.028, 0.008), 0.55) + 0.25 * blob(l, b, vec4(2.115, -0.3765, 0.004, 0.003));
    float far = (lmc + smc) * (0.3 + 1.4 * clump) * (0.7 + 0.6 * noise(r * 200.0)) + m31;
    float red = 0.6 * blob(l, b, vec4(-1.405, -0.553, 0.006, 0.006)) + 0.3 * blob(l, b, vec4(0.1, -0.02, 0.02, 0.015)) + 0.35 * blob(l, b, vec4(-1.27, -0.01, 0.03, 0.02)) + 0.25 * blob(l, b, vec4(1.49, -0.01, 0.04, 0.03));
    // (The Great Rift: one lane north of the plane that splits the band from Cygnus to Sagittarius and fades into Centaurus.)
    float rift = smoothstep(-0.75, -0.3, l) * smoothstep(1.45, 1.05, l), lb = b - 0.025 - 0.02 * sin(3.0 * l), lw = 0.022 + 0.03 * rift + 0.015 * n;
    float dust = (exp(-lb * lb / (lw * lw)) * (0.5 + 1.5 * rift) + 0.45 * exp(-b * b / 0.0004)) * (0.1 + 1.3 * ridge) * (0.5 + big)
      + ridge * (0.9 * blob(l, b, vec4(-0.03, 0.12, 0.06, 0.07)) + 0.6 * blob(l, b, vec4(-0.1, 0.28, 0.04, 0.05))) + 1.5 * blob(l, b, vec4(-1.03, -0.017, 0.055, 0.04)) * (0.3 + 1.2 * n)
      + 1.4 * ridge * ridge * smoothstep(0.5, 0.75, fbm(r * 6.0 + 11.0)) * exp(-abs(b) / 0.25)
      // (The clouds of Taurus, Orion, Chamaeleon, Lupus and the Cepheus flare, away from the plane.)
      + ridge * ridge * (1.5 * blob(l, b, vec4(2.97, -0.26, 0.2, 0.12)) + 1.2 * blob(l, b, vec4(-2.62, -0.33, 0.12, 0.1)) + blob(l, b, vec4(-1.1, -0.28, 0.08, 0.06))
        + blob(l, b, vec4(-0.35, 0.21, 0.1, 0.08)) + 1.2 * blob(l, b, vec4(1.92, 0.26, 0.2, 0.1)));
    float light = (disk + bulge) * (0.3 + 0.9 * n) * (0.4 + 1.2 * big) * (0.7 + 0.35 * noise(r * 120.0) + 0.25 * noise(r * 330.0)) + wings * (0.75 + 0.5 * big) + far;
    dim = 0.15 + 0.85 * exp(-1.8 * dust);
    band = min(light * dim, 1.0);
    vec3 col = mix(vec3(0.92, 0.9, 0.88), vec3(1.0, 0.82, 0.62), min(2.0 * bulge + 0.4 * exp(-al / 0.8), 1.0)) * mix(vec3(1.0, 0.68, 0.48), vec3(1.0), dim);
    vec3 e = 1.0 - exp(-u_stars.y * 1.3 * (col * light * (0.15 + 0.85 * dim) + vec3(1.0, 0.4, 0.55) * red * n));
    float t = max(e.r, max(e.g, e.b));
    o = vec4(e, t) + (1.0 - t) * o;
    dim = mix(1.0, dim, 0.8);
  }
  if (u_stars.x > 0.0) {
    int a = m.x > m.y && m.x > m.z ? 0 : m.y > m.z ? 1 : 2;
    vec2 g = (atan(a == 0 ? r.yz / m.x : a == 1 ? r.xz / m.y : r.xy / m.z) / 1.5707963 + 0.5) * 160.0;
    uvec2 cell = uvec2(min(g, 159.0));
    uint h = mix32(cell.x + 160u * cell.y + 25600u * uint(a * 2 + int(r[a] > 0.0)));
    vec4 v = vec4((uvec4(h) >> uvec4(0, 8, 16, 24)) & 255u) / 255.0;
    // (The size of a cell in radians, over the size of a device pixel in radians, gives the distance in device pixels.)
    float l = pow(float(mix32(h) >> 8) / 16777216.0, 3.0), d = length(fract(g) - 0.25 - 0.5 * v.yz) * 0.0098175 * length(q) * u_halo.y / length(u_rays[0]), w = u_halo.y * (0.55 + 0.4 * l);
    float t = v.x < (0.6 + 0.35 * band) * dim ? min((0.16 + 0.6 * l) * dim * u_stars.x * exp(-d * d / (w * w)), 1.0) : 0.0;
    o = vec4(t * mix(vec3(0.8, 0.87, 1.0), vec3(1.0, 0.9, 0.8), v.w), t) + (1.0 - t) * o;
  }
  o *= u_halo.x;
}`];

// The real stars of the Yale Bright Star Catalog down to magnitude 3.5 (bright-stars.ts), as points
// over SPACE, on the same turned sky as the Milky Way. a_star has the right ascension and the declination in radians,
// the magnitude and B-V. u_inv takes a direction to the screen (the inverse of u_rays). A star of magnitude 2.4 has the
// full light at star-intensity 1, and each magnitude below that has 2.5 times less. A brighter star is also wider (with
// the square root of its light), and a star above magnitude 2 has a faint glow. The color comes from B-V, from blue
// (-0.4) through white to orange (1.6). u_halo is the change to the globe and the device pixels per pixel, and u_stars
// the intensity of the stars and the largest point size of the GPU. u_line is that of SPACE.
export const STARS: [string, string] = [`
layout(location=0) in vec4 a_star; uniform mat3 u_inv; uniform vec3 u_cam; uniform vec2 u_view; uniform vec2 u_halo; uniform vec2 u_stars; out vec4 v_color; out vec3 v_w;
void main() {
  vec3 d = vec3(cos(a_star.y) * sin(a_star.x), sin(a_star.y), cos(a_star.y) * cos(a_star.x)), s = u_inv * d;
  float c = dot(d, -u_cam), f = pow(10.0, -0.4 * (a_star.z - 2.0)), t = min(1.5 * u_stars.x * f, 1.0);
  v_w = vec3(u_halo.y * min(0.7 + 1.1 * sqrt(f), 6.0), min(f, 1.0), 0.0);
  v_color = vec4(mix(mix(vec3(0.62, 0.72, 1.0), vec3(1.0, 0.98, 0.95), smoothstep(-0.4, 0.4, a_star.w)), vec3(1.0, 0.7, 0.42), smoothstep(0.5, 1.6, a_star.w)) * t, t) * u_halo.x;
  // (The point is 7 widths across, or the largest that the GPU draws: Firefox draws up to 64 pixels.)
  v_w.z = min(ceil(v_w.x * 7.0), u_stars.y);
  gl_PointSize = v_w.z;
  // (A star behind the camera or behind the globe is put outside the view.)
  gl_Position = s.z <= 0.0 || c > 0.0 && dot(u_cam, u_cam) - c * c < 1.0 || t < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(2.0 * s.x / s.z / u_view.x - 1.0, 2.0 * (u_view.y - s.y / s.z) / u_view.y - 1.0, 0.0, 1.0);
}`, `
uniform vec3 u_line; in vec4 v_color; in vec3 v_w; out vec4 o;
void main() { if (dot(gl_FragCoord.xy, u_line.yz) <= u_line.x) discard; float d = length(gl_PointCoord - 0.5) * v_w.z / v_w.x; o = v_color * min(exp(-d * d) + 0.15 * v_w.y * exp(-d), 1.0); }`];

/** The inverse of the 3 by 3 matrix m (column-major), for u_inv of STARS. */
function invert3(m: number[]): number[] {
    const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
    return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / det);
}

/**
 * The vertex array of the stars of bright-stars.ts on the context gl: four floats for each star (see `STARS`), from the
 * four numbers in base 36 of each star there (see scripts/bright-stars.mjs).
 */
function starArray(gl: WebGL2RenderingContext, data: string) {
    const f = data.split(',').map(s => parseInt(s, 36)), n = f.length / 4, a = new Float32Array(n * 4);
    for (let i = 0, dec = 0; i < n; i++) {
        dec += f[i * 4];
        a.set([f[i * 4 + 1] / 8192 * 2 * Math.PI, (dec / 30 - 90) * Math.PI / 180, f[i * 4 + 2] / 10 - 2, f[i * 4 + 3] / 10 - 0.5], i * 4);
    }
    const vao = gl.createVertexArray()!, buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return {vao, count: n};
}

/** Adds the programs of space to the renderer: `part()` calls it when the part loads. */
export const registerShaders = () => { SHADERS.space = SPACE; SHADERS.stars = STARS; };

/**
 * The rays of the screen in Mercator, as `rays` of globe.ts gives them on the globe: those of a globe with the same
 * camera, so that the sky has its stars in the same places when the map changes from the globe to Mercator.
 */
function flatRays(tr: Scene['tr']): number[] {
    const d = tr.cameraDistance, R = Math.PI / 180;
    // (The turn by the angle a about the axis x, y or z, as `rot` and `turn` of globe.ts.)
    const spin = (v: number[], axis: number, a: number) => {
        const i = (axis + 1) % 3, j = (axis + 2) % 3, c = Math.cos(a), s = Math.sin(a), o = v.slice();
        o[i] = c * v[i] - s * v[j]; o[j] = s * v[i] + c * v[j];
        return o;
    };
    return [[1 / d, 0, 0], [0, -1 / d, 0], [-tr.cx / d, tr.cy / d, -1]].flatMap(v =>
        spin(spin(spin(spin(spin(v, 2, -tr.roll * R), 0, tr.pitch * R), 2, -tr.bearing * R), 0, -tr.lat * R), 1, tr.lng * R));
}

/**
 * The space (`SPACE`) before the sky: only when the `sky` has a `space-color` that is not transparent, a
 * `star-intensity` or a `milky-way-intensity` above 0. On the globe it fills the space around the sphere in proportion
 * to the change to the globe; in Mercator it fills the part of the screen above the line of the horizon of the sky,
 * `line` (see u_line of SPACE), and nothing when that line is off the screen.
 */
export function drawSpace(this: any, s: Scene, v: ReturnType<typeof skyValues>, line: number[]) {
    const g = s.globe, tr = s.tr, gl = this.gl, W = this.canvas.width, H = this.canvas.height;
    if (!(v.space[3] > 0 || v.stars > 0 || v.milkyWay > 0) || (g ? !(g.t > 0) : Math.max(0, W * line[1]) + Math.max(0, H * line[2]) <= line[0])) return;
    // (In Mercator nothing hides space but the ground, and the camera is at the center of the sphere of the sky.)
    const t = g ? g.t : 1, rays = g ? g.rays : flatRays(tr), cam = g ? g.cam : [0, 0, 0], cut = g ? [-1, 0, 0] : line;
    const u = this.use('space', tr);
    gl.uniformMatrix3fv(u.u_rays, false, rays);
    gl.uniform3fv(u.u_cam, cam);
    gl.uniform3fv(u.u_line, cut);
    // (The colors of `skyValues` are not premultiplied; the canvas is.)
    gl.uniform4f(u.u_space, v.space[0] * v.space[3], v.space[1] * v.space[3], v.space[2] * v.space[3], v.space[3]);
    gl.uniform2f(u.u_stars, v.stars, v.milkyWay);
    gl.uniform2f(u.u_halo, t, H / tr.height);
    // Space reaches 2 pixels under the edge of the globe. The edge of the mesh of the globe and the edge of the sphere
    // differ by up to half a device pixel, and a pixel that neither covers stays transparent: the page shows through
    // it, as white dots on most pages (#4305). Near the edge, one pixel is sqrt(d^2 - 1) / cameraDistance of the radius.
    const d = Math.hypot(...cam), e = 1 - 2 * Math.sqrt(Math.max(d * d - 1, 0)) / tr.cameraDistance;
    gl.uniform1f(u.u_inner, g && e > 0 ? e * e : 0);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!(v.stars > 0)) return;
    // (The vertex array of the real stars is made at the first frame with stars, on the context of this map.)
    this.brightStars ??= starArray(gl, STAR_DATA);
    const p = this.use('stars', tr);
    gl.uniformMatrix3fv(p.u_inv, false, invert3(rays));
    gl.uniform3fv(p.u_cam, cam);
    gl.uniform3fv(p.u_line, cut);
    // (u_stars has the intensity and the largest point size of the GPU.)
    gl.uniform2f(p.u_stars, v.stars, this.pointMax ??= gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
    gl.uniform2f(p.u_halo, t, H / tr.height);
    gl.bindVertexArray(this.brightStars.vao);
    gl.drawArrays(gl.POINTS, 0, this.brightStars.count);
}
