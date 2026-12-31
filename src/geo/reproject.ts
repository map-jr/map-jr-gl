/**
 * Flat projections that the map draws from Mercator tiles on the client (a prototype): Equal Earth and equirectangular.
 * A map with such a projection uses the path of the globe (#463). `Transform.globe` holds the result of `of`, which has
 * the functions of globe.ts that differ on a plane, and the renderer compiles the map-space programs with the GLSL of
 * `of` in the place of `GLOBE_GLSL`. The tiles are cut along a grid as the tiles of a globe are (subdivide.ts), and the
 * grid of the image tiles, its seams and the rows to the poles are those of globe.ts. The code loads on demand as the
 * part `reproject`, only for a map with one of these projections.
 *
 * The central meridian is the longitude of the center of the view, so north is up at the center and a pan to the east
 * or west turns the world inside its outline, as a globe turns. The scale is that of the globe: a radius of the
 * sphere is as many pixels as at the center of a Mercator map of the same zoom. Between zoom 4 and 8 (by default) the position
 * mixes with the Mercator position in clip space, as on the globe. The plane has x to the east and y to the north, in
 * radii of the sphere.
 *
 * A tile that the meridian opposite the center crosses is drawn twice, a world apart (`TileID.w`), and the GPU clips
 * each copy at that meridian: clip-space z is the longitude from the central meridian in half turns.
 *
 * The formulas of Equal Earth are those of Šavrič, Patterson and Jenny (2018). The code is new.
 */
import {EXTENT, TILE_SIZE, clamp, flats, keepSize, latFromMerc, lngFromMerc, mercX, mercY, type Flat, type ProjectionConverter, type TileID, type Transform} from './geo.ts';
import {badPoint, flatOf} from './flat-of.ts';
export * from './flat-of.ts';
import type {ResolvedStyle} from '../style/resolve.ts';

type V2 = [number, number];
const PI = Math.PI, RAD = PI / 180, EARTH = 6371008.8, MAX_LAT = 85.051129;
/** Degrees of longitude from the central meridian, from -180 to 180 (180 is excluded). */
const wrap = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;

/** The built-in flat projections (see `Flat` of geo.ts). The local names of their GLSL have one or two letters, so that the build does not rename them. */

const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
export const PROJECTIONS: Record<string, Flat> = {
    'equal-earth': {
        f(l, p) {
            const t = Math.asin(M * Math.sin(p)), q = t * t, s = q * q * q;
            return [l * Math.cos(t) / (M * (A1 + 3 * A2 * q + s * (7 * A3 + 9 * A4 * q))), t * (A1 + A2 * q + s * (A3 + A4 * q))];
        },
        glsl: `float t = asin(${M} * sin(p)), q = t * t, s = q * q * q; return vec2(l * cos(t) / (${M} * (${A1} + ${3 * A2} * q + s * (${7 * A3} + ${9 * A4} * q))), t * (${A1} + ${A2} * q + s * (${A3} + ${A4} * q)));`,
    },
    equirectangular: {f: (l, p) => [l, p], glsl: 'return vec2(l, p);'},
};

/** A number as a GLSL float literal (an integer gets a decimal point). */
const fl = (v: number) => Number.isInteger(v) ? v.toFixed(1) : String(v);
/** The defaults of `center` and `parallels` of the conic projections, as [lng, lat, parallel 1, parallel 2] in degrees. */
const CONIC: Record<string, number[]> = {albers: [-96, 37.5, 29.5, 45.5], 'lambert-conformal-conic': [0, 30, 30, 30]};
/** The latitude at which a Lambert conformal conic projection stops toward the pole that it cannot show: 89.9° (radians). */
const LCC_MAX = 1.5690509;
/** How far in radians the cut of a Lambert conformal conic projection moves from the equator as the map turns into Mercator: past the far pole (see `cutAt`). */
const CUT_MOVE = 1.6;
/**
 * The latitude in radians, counted toward the hemisphere that `cut` of a Lambert conformal conic projection keeps, below
 * which the map draws nothing at the globeness `g`. Where the map is all conic it is the equator, so that the whole world
 * of the projection fits a phone (its far hemisphere would be a ring many times larger than the near one). As the map
 * turns into Mercator (zoom 4 to 8 by default) it moves past the far pole, and Mercator draws the whole world. `toPlane`
 * of `glslOf` has the same line.
 */
const cutAt = (g: number) => (g - 1) * CUT_MOVE;
const warned = new Set<string>();

/**
 * The conic projection of the name `type` of `typeOf` of geo.ts (`albers` or `lambert-conformal-conic`, then the
 * `center` and the `parallels` as the style gives them), on the sphere of radius 1, with the central meridian fixed at
 * the longitude of `center` (`m` of `Flat`). A value that is missing takes the default of `CONIC`; a value that is not a
 * number, or parallels whose cone is a cylinder (n = 0: their sum is 0), warns once and takes the defaults.
 *
 * The formulas are those of Snyder, "Map Projections: A Working Manual" (USGS Professional Paper 1395, 1987), for the
 * sphere. Albers equal-area conic: n (14-6), C (14-5), ρ and ρ0 (14-3, 14-3a), and the inverse φ (14-8). Lambert
 * conformal conic: n (15-3, or 15-4 for one standard parallel), F (15-2), ρ and ρ0 (15-1, 15-1a), and the inverse φ
 * (15-9). Both: θ (14-4), x and y (14-1, 14-2), and the inverse ρ, θ and λ (14-10, 14-11, 14-9). The code is new.
 */
export function conic(type: string): Flat {
    const [projection, center = '', parallels = ''] = type.split(' '), d = CONIC[projection], v = [...center ? center.split(',') : ['', ''], ...parallels ? parallels.split(',') : ['', '']].map((x, i) => x === '' ? d[i] : +x);
    const [l0, p0, p1, p2] = v.map(x => x * RAD), albers = projection === 'albers', s1 = Math.sin(p1), s2 = Math.sin(p2), t = (p: number) => Math.tan(PI / 4 + p / 2);
    const n = albers ? (s1 + s2) / 2 : Math.abs(p1 - p2) < 1e-10 ? s1 : Math.log(Math.cos(p1) / Math.cos(p2)) / Math.log(t(p2) / t(p1));
    if (!(v.length === 4 && v.every(Number.isFinite) && Math.abs(v[1]) <= 90 && Math.abs(v[2]) < 90 && Math.abs(v[3]) < 90 && Math.abs(n) > 1e-6)) {
        const defaultCenter = d.slice(0, 2), defaultParallels = d.slice(2);
        // (The page warns; an engine worker, which makes the same projection, does not.)
        if (typeof window == 'object' && !warned.has(type)) { warned.add(type); console.warn(`[map-jr-gl] E4107 The projection "${projection}" cannot take the center [${center}] and the parallels [${parallels}], so it uses the center [${defaultCenter}] and the parallels [${defaultParallels}]. Give "center" as [longitude, latitude] and "parallels" as two latitudes between -90 and 90 whose sum is not 0.`); }
        return conic(`${projection} ${defaultCenter} ${defaultParallels}`);
    }
    const C = Math.cos(p1) ** 2 + 2 * n * s1, F = Math.cos(p1) * t(p1) ** n / n;
    // ρ of the latitude p: Albers (14-3), and Lambert (15-1) up to 89.9° from the pole that it cannot show.
    const rho = albers ? (p: number) => Math.sqrt(Math.max(C - 2 * n * Math.sin(p), 0)) / n : (p: number) => F / t(clamp(p, -LCC_MAX, LCC_MAX)) ** n;
    const r0 = rho(p0), s = Math.sign(n);
    return {
        m: l0 / RAD, p0: p0 / RAD, cut: albers ? undefined : s,
        // (14-4, 14-1, 14-2)
        f(l, p) { const r = rho(p), a = n * l; return [r * Math.sin(a), r0 - r * Math.cos(a)]; },
        // (The local names have one letter, so that the build does not rename them.)
        glsl: `float t = ${fl(n)} * l, r = ${albers ? `sqrt(max(${fl(C)} - ${fl(2 * n)} * sin(p), 0.0)) / ${fl(n)}` : `${fl(F)} / pow(tan(${fl(PI / 4)} + clamp(p, ${fl(-LCC_MAX)}, ${fl(LCC_MAX)}) / 2.0), ${fl(n)})`}; return vec2(r * sin(t), ${fl(r0)} - r * cos(t));`,
        i(x, y) {
            // (14-10, 14-11 with the signs of x, y and ρ0 reversed when n is below 0, and 14-9.) A point outside the fan of the
            // world takes the meridian of its edge.
            const r = s * Math.hypot(x, r0 - y), a = Math.atan2(s * x, s * (r0 - y)), l = clamp(a / n, -PI, PI);
            // (14-8 and 15-9; at ρ = 0, the apex, the pole of the side of the parallels.)
            const p = albers ? Math.asin(clamp((C - r * r * n * n) / (2 * n), -1, 1)) : r ? 2 * Math.atan((F / r) ** (1 / n)) - PI / 2 : s * PI / 2;
            return [l, clamp(p, -PI / 2, PI / 2)];
        },
    };
}

/**
 * Makes in an engine worker the projection `flat` of the style that the page sent (see `flatOf`) with the projection
 * handler of the workers (projection-handler.ts). It throws when it cannot: the engine then moves to the main thread
 * (worker.ts). `warnOnce` is that of expr.ts, which the page does not load with this file.
 */
export function flatIn({name, pre, glsl, d}: NonNullable<ResolvedStyle['flat']>, handler: ((definition: string) => ProjectionConverter) | null, warnOnce: (msg: string) => void) {
    if (!handler) throw new Error(`the projection "${name}" has a "definition", but the workers have no projection handler. Call importScriptInWorkers() with a script that calls self.setProjectionHandler()`);
    let converter;
    try { converter = handler(d!); } catch (err) { throw new Error(`the projection handler of the workers failed for the projection "${name}" (${(err as Error)?.message})`); }
    // (The converter of the workers can differ from the one of the page, which crs-page.ts has checked: without this, its
    // NaN gives a map with no tiles. The engine moves to the main thread, which has the converter of the page. #5114.)
    const at = badPoint(converter);
    if (at) {
        const [longitude, latitude] = at, projection = JSON.stringify(name);
        warnOnce(`E5114 addProjection(): forward() of the converter that the projection handler of the workers made for the projection ${projection} does not give two finite numbers at the longitude ${longitude} and the latitude ${latitude}. Check the script of importScriptInWorkers() that calls self.setProjectionHandler(). The map draws on the main thread.`);
        throw new Error(`the projection handler of the workers gives no finite numbers for the projection "${name}"`);
    }
    flats.set(name, {...flatOf({name, projection: converter, glsl: '', definition: d}), pre, glsl});
}

/** Column-major 4x4 matrices, as WebGL takes them. */
const mul = (a: number[], b: number[]) => {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
};
const rot = (axis: 0 | 2, a: number) => {
    const c = Math.cos(a), s = Math.sin(a), m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i = axis ? 0 : 1, j = axis ? 1 : 2;
    m[i * 4 + i] = c; m[j * 4 + j] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s;
    return m;
};

/**
 * The longitude and latitude in radians of the point x, y of the plane: outside the outline of the world, a point of its
 * edge. A projection of `addProjection` has its own inverse (`i`), and the built-in ones use Newton's method on `P.f`.
 */
export function inverse(P: Flat, x: number, y: number): V2 {
    if (P.i) return P.i(x, y);
    let l = clamp(x, -PI, PI), p = clamp(y, -PI / 2, PI / 2);
    for (let i = 0; i < 24; i++) {
        const h = 1e-6, a = P.f(l, p), b = P.f(l + h, p), c = P.f(l, p - Math.sign(p || 1) * h), g = -Math.sign(p || 1) * h;
        const j00 = (b[0] - a[0]) / h, j10 = (b[1] - a[1]) / h, j01 = (c[0] - a[0]) / g, j11 = (c[1] - a[1]) / g, det = j00 * j11 - j01 * j10, ex = x - a[0], ey = y - a[1];
        if (Math.abs(det) < 1e-9 || Math.abs(ex) + Math.abs(ey) < 1e-13) break;
        l = clamp(l + (ex * j11 - ey * j01) / det, -PI, PI); p = clamp(p + (ey * j00 - ex * j10) / det, -PI / 2, PI / 2);
    }
    return [l, p];
}

/**
 * Whether the GLSL of the projection `P` of `addProjection` (named `projection`) does not compile in `gl`, the context
 * of the map, as the renderer would compile it: then it gives `emit` the error, with the log of the compiler. A lost
 * context compiles nothing, and counts as a success.
 */
export function glslError(gl: WebGL2RenderingContext, P: Flat, projection: string, emit: (e: {type: 'error'; flat: string; message: string}) => void) {
    const s = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(s, `#version 300 es
precision highp float;
${P.pre}vec2 flatOf(float l, float p) { ${P.glsl} }
void main() { gl_Position = vec4(flatOf(0.5, 0.5), 0.0, 1.0); }`);
    gl.compileShader(s);
    const compiled = gl.getShaderParameter(s, gl.COMPILE_STATUS) || gl.isContextLost(), compilerLog = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    if (!compiled) emit({type: 'error', flat: projection, message: `[map-jr-gl] E42825 The GLSL of the projection "${projection}" of addProjection() does not compile, so the map draws "mercator": ${compilerLog} Write the body of a function that reads the floats lng and lat (degrees) and returns a vec2 with the x and y of forward().`});
    return !compiled;
}

/** The GLSL that takes the place of `GLOBE_GLSL` of globe.ts for the projection `P`: the same functions, on a plane. */
const glslOf = (P: Flat) => `uniform mat4 u_globe; uniform vec4 u_horizon; uniform float u_globeness; uniform vec4 u_tileMerc; uniform float u_cosLat;
const float GLOBE_PI = 3.141592653589793;
bool isPole(vec2 t) { return t.y < -32767.5 || t.y > 32766.5; }
vec2 unpole(vec2 t) { return vec2(t.x, t.y < -32767.5 ? 0.0 : t.y > 32766.5 ? ${EXTENT}.0 : t.y); }
${P.pre ?? ''}vec2 flatOf(float l, float p) { ${P.glsl} }
// (The inner template has names of one letter, because the build renames GLOBE_PI and the uniforms in the outer one only.)
// x and y on the plane in radii, and in z the longitude from the central meridian (u_horizon.x) in half turns: past 1
// the GPU clips the triangle, at the meridian opposite the center (see mixClip). A projection that draws one hemisphere
// (see cutAt) takes in z the larger of the size of that longitude and 1 plus the distance in radians past its cut, so that
// the GPU also clips there. (Not the signed longitude: z of a point west of the meridian opposite the center was below -1,
// the term of the cut was not, and the larger of the two let the GPU draw that point.)
vec3 toPlane(vec2 t) {
  vec2 m = u_tileMerc.xy + u_tileMerc.zw * t;
  float l = (m.x - 0.5) * 2.0 * GLOBE_PI - u_horizon.x, p = t.y < -32767.5 ? GLOBE_PI / 2.0 : t.y > 32766.5 ? -GLOBE_PI / 2.0 : atan(sinh(GLOBE_PI * (1.0 - 2.0 * m.y))), z = l / GLOBE_PI, c = 1.0 + ${fl(CUT_MOVE)} * (u_globeness - 1.0);
  ${P.cut ? `z = max(abs(z), c ${P.cut > 0 ? '-' : '+'} p);` : ''}
  return vec3(flatOf(l, p), z);
}
// f is the Mercator position in clip space, s the point of toPlane, h its height in meters.
vec4 mixClip(vec4 f, vec3 s, float h) {
  vec4 r = mix(f, u_globe * vec4(s.xy, h / ${EARTH}, 1.0), u_globeness);
  r.z = s.z * r.w;
  return r;
}
vec4 toClip3(vec2 t, float h) { return mixClip(u_matrix * vec4(unpole(t), h, 1.0), toPlane(t), h); }
vec4 toClip(vec2 t) { return toClip3(t, 0.0); }
// The point t moved by o tile units on the plane: a circle with circle-pitch-alignment 'map' keeps its shape.
vec4 toClipTurn(vec2 t, vec2 o, float h) {
  vec3 s = toPlane(t);
  s.xy += o * u_tileMerc.zw * vec2(2.0, -2.0) * GLOBE_PI * u_cosLat;
  return mixClip(u_matrix * vec4(t + o, h, 1.0), s, h);
}
// Buildings get a depth that grows with the distance, from a near plane at u_horizon.y pixels. Their z is then not
// the longitude, so the fragment shader cuts them at the meridian opposite the center: horizonSide is below zero past it.
vec4 toClip3D(vec2 t, float h) { vec4 r = toClip3(t, h); r.z = r.w - u_horizon.y; return r; }
float horizonSide(vec2 t) { return 1.0 - abs(toPlane(t).z); }
#define horizonSide3(t, h) horizonSide(t)
#define horizonSideLast(t) horizonSide(t)
// The pixels of a tile unit along e change over the plane, and with the direction where the projection is not
// conformal: a line is extruded by as much more or less, so that it keeps its width.
float lineScale(vec2 t, vec2 e) {
  float d = length(toPlane(t + normalize(e) * 64.0).xy - toPlane(t).xy);
  return mix(1.0, 128.0 * u_tileMerc.z * GLOBE_PI * u_cosLat / max(d, 1e-9), u_globeness);
}
bool shown(vec4 c) { return abs(c.z) <= c.w; }
`;

/** What one frame needs: see `GlobeFrame` of globe.ts. `horizon` has the central meridian in radians and the near plane of buildings in pixels. */
interface Frame { m: number[]; cam: [number, number, number]; horizon: [number, number, number, number]; radius: number; near: number }

/** A camera of a fit: the center and the zoom. */
type Fit = {center: {lng: number; lat: number}; zoom: number};

/**
 * The fit `fit` of `fitBox` of geo.ts (with the same arguments) in a flat projection, where the box is not a rectangle
 * of Mercator (#2776): the zoom and the center move until points along the edges of the box, as the map draws them at
 * a pitch of 0, fill the area inside `pad`, with their middle where the fit in Mercator puts the middle of the box.
 */
function fit(tr: Transform, [w, s, e, n]: number[], fit: Fit, pad: number[], shift: number[], maxZoom: number, bearing = 0, [ox, oy]: number[] = [0, 0]): Fit {
    const t = Object.assign(Object.create(Object.getPrototypeOf(tr)), tr) as Transform, N = 8, r = bearing * RAD, c = Math.cos(r), sn = Math.sin(r);
    // (The middle of the box on the screen in Mercator: the center of the view, moved by `shift` and by `offset`.)
    const ax = tr.cx + (shift[3] - shift[1]) / 2 + c * ox + sn * oy, ay = tr.cy + (shift[0] - shift[2]) / 2 - sn * ox + c * oy;
    const aw = Math.max(1, tr.width - pad[1] - pad[3]), ah = Math.max(1, tr.height - pad[0] - pad[2]);
    if (e < w) e += 360;
    t.elevation = 0; t.heightAt = undefined;
    let {lng, lat} = fit.center, zoom = fit.zoom;
    for (let i = 0; i < 8; i++) {
        t.set([lng, lat], zoom, bearing, 0, 0);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let k = 0; k <= N; k++) for (const [a, b] of [[w + (e - w) * k / N, n], [w + (e - w) * k / N, s], [w, s + (n - s) * k / N], [e, s + (n - s) * k / N]]) {
            const [x, y] = t.project(a, b);
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        const dz = Math.min(maxZoom, t.zoom + Math.log2(Math.min(aw / Math.max(x1 - x0, 1e-9), ah / Math.max(y1 - y0, 1e-9)))) - t.zoom, dx = (x0 + x1) / 2 - ax, dy = (y0 + y1) / 2 - ay;
        // (Not `unproject`: the server renderer, which runs this fit too, leaves it out.)
        const [mx, my] = t.globeness ? [0, 0] : t.screenToGround(t.cx + dx, t.cy + dy);
        const [l, p] = t.globeness ? t.globe!.toLngLat(t, t.cx + dx, t.cy + dy) : t.toLngLat(mx, clamp(my, 0, 1));
        if (!Number.isFinite(dz + l + p)) break;
        [lng, lat, zoom] = [l, p, t.zoom + dz];
        if (Math.abs(dz) < 1e-4 && Math.hypot(dx, dy) < 0.05) break;
    }
    return {center: {lng, lat}, zoom};
}

/**
 * The part of `of` that works the camera and draws nothing: all that the server renderer needs to fit a box as the map
 * does (`renderElement`), without the GLSL and the gestures.
 */
export function camera(name: string, P = PROJECTIONS[name] ?? conic(name)) {
    const frames = new WeakMap<Transform, {key: number[]; f: Frame}>();
    /** The central meridian in degrees: fixed in a conic projection, and the longitude of the center of the view in the others. */
    const cm = (tr: Transform) => P.m ?? tr.lng;

    /** The matrix from the plane to clip space for the transform as it is now (kept until the camera or the size changes). */
    function frame(tr: Transform): Frame {
        const pad = tr.padding, kept = frames.get(tr), k = kept?.key;
        if (k && k[0] === tr.width && k[1] === tr.height && k[2] === tr.lng && k[3] === tr.lat && k[4] === tr.zoom && k[5] === tr.bearing && k[6] === tr.pitch && k[7] === tr.elevation && k[8] === pad[0] && k[9] === pad[1] && k[10] === pad[2] && k[11] === pad[3] && k[12] === tr.roll) return kept.f;
        const key = [tr.width, tr.height, tr.lng, tr.lat, tr.zoom, tr.bearing, tr.pitch, tr.elevation, pad[0], pad[1], pad[2], pad[3], tr.roll];
        // The radius in pixels: the scale at the center of the view is that of Mercator at the same zoom, as on the globe.
        const R = tr.worldSize / (2 * PI * Math.cos(Math.min(Math.abs(tr.scaleLat()), MAX_LAT) * RAD)), d = tr.cameraDistance, w = tr.width, h = tr.height, c = P.f(wrap(tr.lng - cm(tr)) * RAD, tr.lat * RAD);
        const proj = [2 * d / w, 0, 0, 0, 0, 2 * d / h, 0, 0, -(tr.cx - w / 2) * 2 / w, (tr.cy - h / 2) * 2 / h, -1, -1, 0, 0, 0, 0];
        const view = [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -d, 1], rot(2, tr.roll * RAD), rot(0, -tr.pitch * RAD), rot(2, tr.bearing * RAD), [R, 0, 0, 0, 0, R, 0, 0, 0, 0, R, 0, -R * c[0], -R * c[1], -R * tr.elevation / EARTH, 1]].reduce(mul);
        const f: Frame = {m: mul(proj, view), cam: [0, 0, 0], horizon: [cm(tr) * RAD, d / 100, 0, 0], radius: R, near: d / 100};
        frames.set(tr, {key, f});
        return f;
    }

    /** Clip-space x, y, w of the place `l` degrees of longitude from the central meridian at the latitude `p`, lifted by `lift` radii. */
    const clipOf = (f: Frame, l: number, p: number, lift = 0) => {
        const [x, y] = P.f(l * RAD, p * RAD), m = f.m;
        return [m[0] * x + m[4] * y + m[8] * lift + m[12], m[1] * x + m[5] * y + m[9] * lift + m[13], m[3] * x + m[7] * y + m[11] * lift + m[15]];
    };

    /** A Mercator position to screen pixels and the distance along the view, mixed with the Mercator position `flat` as the shader does. */
    function toScreen(tr: Transform, mx: number, my: number, meters: number, flat: [number, number, number]): [number, number, number] {
        const t = tr.globeness, g = clipOf(frame(tr), wrap(lngFromMerc(mx) - cm(tr)), latFromMerc(my), meters / EARTH);
        const fx = (flat[0] / tr.width * 2 - 1) * flat[2], fy = (1 - flat[1] / tr.height * 2) * flat[2];
        const x = fx + (g[0] - fx) * t, y = fy + (g[1] - fy) * t, w = flat[2] + (g[2] - flat[2]) * t;
        return [(x / w + 1) / 2 * tr.width, (1 - y / w) / 2 * tr.height, w];
    }

    /** Screen pixels to the place there: degrees of longitude from the central meridian, and the latitude. */
    function place(tr: Transform, px: number, py: number, meters = tr.ground): V2 {
        const m = frame(tr).m, z = meters / EARTH, nx = px / tr.width * 2 - 1, ny = 1 - py / tr.height * 2;
        // The point of the plane under the pixel: clip x = nx · w and clip y = ny · w, two linear equations in x and y.
        const c = [0, 1, 3].map(r => m[8 + r] * z + m[12 + r]), a0 = m[0] - nx * m[3], b0 = m[4] - nx * m[7], a1 = m[1] - ny * m[3], b1 = m[5] - ny * m[7];
        const e0 = nx * c[2] - c[0], e1 = ny * c[2] - c[1], det = a0 * b1 - a1 * b0;
        let [l, p] = inverse(P, (e0 * b1 - e1 * b0) / det, (a0 * e1 - a1 * e0) / det).map(v => v / RAD);
        // While the map turns into Mercator (zoom 4 to 8 by default), a pixel shows the mix of the two positions, and the two differ
        // away from the center because the plane is not conformal: the place is found by Newton's method on the mix. The mix stops at
        // the latitude of Mercator, so the start and the step of the derivative stay inside it: past it a step of latitude
        // moves nothing, and the method stopped at a place of the plane up to 90° (#2924). With a pitch the start can be far from the
        // place near the top of the view, so a step that does not bring the point nearer is halved until it does.
        if (tr.globeness < 1) p = clamp(p, -MAX_LAT, MAX_LAT);
        for (let i = 0; i < 16 && tr.globeness < 1; i++) {
            const h = 1e-6, g = p > 0 ? -h : h, o = cm(tr), s = screenOf(tr, o + l, p), a = screenOf(tr, o + l + h, p), b = screenOf(tr, o + l, p + g), ex = px - s[0], ey = py - s[1];
            const j00 = (a[0] - s[0]) / h, j10 = (a[1] - s[1]) / h, j01 = (b[0] - s[0]) / g, j11 = (b[1] - s[1]) / g, d = j00 * j11 - j01 * j10, e = Math.hypot(ex, ey);
            if (!d || e < 1e-4) break;
            let dl = (ex * j11 - ey * j01) / d, dp = (ey * j00 - ex * j10) / d, k = 0;
            for (; k < 12; k++, dl /= 2, dp /= 2) {
                const q = clamp(p + dp, -MAX_LAT, MAX_LAT), t = screenOf(tr, o + l + dl, q);
                if (Math.hypot(px - t[0], py - t[1]) < e) { l += dl; p = q; break; }
            }
            if (k === 12) break;
        }
        return [l, p];
    }
    /**
     * A place to screen pixels as the map draws it. Where the map is all flat projection, also a place past the
     * latitudes of Mercator (the rows to the poles); in the mix with Mercator, the latitude stops at that of Mercator.
     */
    function screenOf(tr: Transform, lng: number, lat: number): number[] {
        if (tr.globeness < 1) return tr.mercToScreen(mercX(tr.lng + wrap(lng - tr.lng)), mercY(clamp(lat, -MAX_LAT, MAX_LAT)));
        const c = clipOf(frame(tr), wrap(lng - cm(tr)), lat, tr.ground / EARTH);
        return [(c[0] / c[2] + 1) / 2 * tr.width, (1 - c[1] / c[2]) / 2 * tr.height];
    }
    function toLngLat(tr: Transform, px: number, py: number, meters?: number): V2 {
        const [l, p] = place(tr, px, py, meters);
        return [wrap(l + cm(tr)), p];
    }
    function toMerc(tr: Transform, px: number, py: number, meters?: number): V2 {
        const [lng, lat] = toLngLat(tr, px, py, meters);
        return [mercX(lng), mercY(clamp(lat, -MAX_LAT, MAX_LAT))];
    }

    /**
     * The box on the plane, [x0, y0, x1, y1] in radii, of the world of a conic projection: the fan up to the latitudes of
     * Mercator, and in a projection that draws one hemisphere, from the latitude `lo` of its cut (radians, toward that
     * hemisphere; see `cutAt`). The last box is kept, and `hemisphere` keeps the box at the cut of the equator.
     */
    let kept: [number, number[]] | undefined, hemisphere: number[] | undefined;
    const world = (lo: number) => {
        if (kept?.[0] === lo) return kept[1];
        const pts: number[][] = [], q = P.cut ?? 1, top = MAX_LAT * RAD;
        for (let i = 0; i <= 64; i++) { const l = (i / 32 - 1) * PI, p = lo + i / 64 * (top - lo); pts.push(P.f(l, q * top), P.f(l, q * lo), P.f(PI, q * p), P.f(-PI, q * p)); }
        return (kept = [lo, [0, 1, 0, 1].map((k, i) => (i < 2 ? Math.min : Math.max)(...pts.map(q => q[k])))])[1];
    };
    /**
     * Keeps the world of a conic projection in view, as `constrain` of geo.ts keeps that of Equal Earth: along each axis
     * of the plane, the center stays at the middle of the world while the world is smaller than the view, and the edge
     * of the world does not come inside the view while it is larger. With `keepZoom` the zoom stays; otherwise the size
     * of the world stays, and the zoom changes with the latitude of the center. Without this, a zoom around the pointer
     * moved the center off the world at a low zoom, and the zoom, which follows the latitude of the center, jumped.
     *
     * A projection that draws one hemisphere (`cutAt`) does not zoom out past the zoom at which that hemisphere fits the
     * view in width and in height (or `maxZoom`, when it is lower), and its world ends at the cut of the zoom of the map.
     */
    function keep(tr: Transform, keepZoom: boolean) {
        const low = -MAX_LAT * RAD;
        if (P.cut) {
            const [a, b, c, d] = hemisphere ??= world(0), z = Math.log2(Math.min(tr.width / (c - a), tr.height / (d - b)) * 2 * PI * Math.cos(Math.min(Math.abs(P.p0!), MAX_LAT) * RAD) / TILE_SIZE);
            tr.zoom = Math.max(tr.zoom, Math.min(z, tr.maxZoom));
        }
        const box = world(P.cut ? Math.max(low, cutAt(tr.globeness)) : low);
        // (The longitude of the center stays within half a turn of the central meridian, so that the Mercator position of
        // a tile, which the mix with Mercator takes, is in the same copy of the world as its place on the plane.)
        tr.lng = P.m! + wrap(tr.lng - P.m!);
        const r = (lat: number) => tr.worldSize / (2 * PI * Math.cos(Math.min(Math.abs(tr.scaleLat(lat)), MAX_LAT) * RAD)), c = P.f((tr.lng - P.m!) * RAD, tr.lat * RAD);
        const fit = (v: number, a: number, b: number, half: number) => b - a < 2 * half ? (a + b) / 2 : clamp(v, a + half, b - half);
        let R = r(tr.lat), at: V2 | undefined;
        // (With `keepZoom` the scale of the plane follows the latitude of the new center: a few steps find that center.)
        for (let i = 0; i < (keepZoom ? 6 : 1); i++) {
            const x = fit(c[0], box[0], box[2], tr.width / 2 / R), y = fit(c[1], box[1], box[3], tr.height / 2 / R);
            if (x === c[0] && y === c[1]) break;
            at = inverse(P, x, y);
            R = r(at[1] / RAD);
        }
        if (!at) return;
        const lat = at[1] / RAD;
        if (!keepZoom) tr.zoom += keepSize(tr.scaleLat(), tr.scaleLat(lat));
        tr.lng = P.m! + at[0] / RAD; tr.lat = lat;
    }

    return {cm, frame, clipOf, place, screenOf, toScreen, toLngLat, toMerc, fit, p0: P.p0, keep: P.m === undefined ? undefined : keep};
}

/**
 * The functions of globe.ts for the flat projection of the name `name` (a key of `PROJECTIONS`), for one map. A
 * projection of `addProjection` without a tile grid comes as `P` (`flats` of geo.ts, which the caller reads).
 */
export function of(name: string, P = PROJECTIONS[name] ?? conic(name)) {
    const {cm, frame, clipOf, place, screenOf, toScreen, toLngLat, toMerc, fit, p0, keep} = camera(name, P);

    /** The distance in radians of the Mercator position (mx, my) from the cut of a projection that draws one hemisphere (`cutAt`): negative past it, and 1 in the others. */
    function side(tr: Transform, _mx: number, my: number) {
        return P.cut ? P.cut * latFromMerc(my) * RAD - cutAt(tr.globeness) : 1;
    }

    /**
     * Moves the center so that the place lng, lat comes under the screen point, by Newton's method on the center. A
     * change of latitude changes the zoom so that the world keeps its size, when `keep` is set (as on the globe).
     * Returns false when the place cannot come under the point; the center then stays where it was.
     */
    function turnTo(tr: Transform, lng: number, lat: number, px: number, py: number, keep = true): boolean {
        const lng0 = tr.lng, lat0 = tr.lat, zoom0 = tr.zoom;
        const at = (l: number, p: number) => {
            tr.lng = l; tr.lat = clamp(p, -MAX_LAT, MAX_LAT);
            // (Below minZoom too: `constrain` keeps the world in view and moves the center back from the pole, and with it
            // the zoom, before it applies the floor. A floor here would make the world larger with each step; #2816.)
            if (keep) tr.zoom = Math.min(zoom0 + keepSize(tr.scaleLat(lat0), tr.scaleLat()), tr.maxZoom);
            const s = screenOf(tr, lng, lat);
            return [s[0] - px, s[1] - py];
        };
        let l = tr.lng, p = tr.lat;
        for (let i = 0; i < 8; i++) {
            const e = at(l, p), h = 1e-5, a = at(l + h, p), b = at(l, p + (p > 0 ? -h : h)), g = p > 0 ? -h : h;
            const j00 = (a[0] - e[0]) / h, j10 = (a[1] - e[1]) / h, j01 = (b[0] - e[0]) / g, j11 = (b[1] - e[1]) / g, det = j00 * j11 - j01 * j10;
            if (!det || Math.hypot(e[0], e[1]) < 1e-3) break;
            // (A step is at most a quarter turn, so that a start far from the place does not leave the world.)
            l += clamp(-(e[0] * j11 - e[1] * j01) / det, -90, 90); p = clamp(p + clamp(-(e[1] * j00 - e[0] * j10) / det, -45, 45), -MAX_LAT, MAX_LAT);
        }
        // (A place that cannot come under the point, as a point of the edge of the world for a pointer outside it, leaves the center where it was.)
        const e = at(wrap(l), p);
        if (Math.hypot(e[0], e[1]) < 1) return true;
        tr.lng = lng0; tr.lat = lat0; tr.zoom = zoom0;
        return false;
    }

    /**
     * One step of a drag from the pointer at (x0, y0) to (x1, y1): the place under the old pointer comes under the new
     * one. A pointer outside the world moves it as a drag of the same length at the center of the view does, as on the globe.
     */
    function drag(tr: Transform, x0: number, y0: number, x1: number, y1: number) {
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16);
        if (step(tr, x0, y0, x1, y1) || n < 2) return;
        // A long move whose place cannot come under the pointer (the world would leave the view, or the center pass the
        // latitude of Mercator) moves in steps of 16 px, each kept on the world by `constrain`, as the same move in
        // several pointer events does: the part along the edge of the world moves the map, and the rest stops (#2819).
        // MapLibre GL JS moves a map of `addProjection` in the same way, on its plane, and then constrains it.
        for (let i = 0; i < n; i++) { step(tr, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (i + 1) / n); tr.constrain(); }
    }
    function step(tr: Transform, x0: number, y0: number, x1: number, y1: number) {
        let [lng, lat] = toLngLat(tr, x0, y0);
        const s = screenOf(tr, lng, lat);
        if (!(Math.hypot(s[0] - x0, s[1] - y0) < 1)) { [lng, lat] = toLngLat(tr, tr.cx - (x1 - x0), tr.cy - (y1 - y0)); x1 = tr.cx; y1 = tr.cy; }
        return turnTo(tr, lng, lat, x1, y1);
    }

    /**
     * The bounds of the view [west, south, east, north], from points along the edges of the screen, or of the rectangle
     * `box` (left, top, right, bottom in pixels). In a projection that draws one hemisphere (`cutAt`) a point past the cut
     * counts as a point of the cut. A pole of a conic projection in view makes the bounds reach it, with all longitudes,
     * as on the globe: the edges of the screen do not pass the apex of the fan.
     */
    function bounds(tr: Transform, [x0, y0, x1, y1] = [0, 0, tr.width, tr.height], meters?: number): [number, number, number, number] {
        const N = 16, cut = cutAt(tr.globeness) / RAD;
        let west = Infinity, east = -Infinity, south = 90, north = -90;
        for (let i = 0; i <= N; i++) for (const [px, py] of [[x0 + (x1 - x0) * i / N, y0], [x0 + (x1 - x0) * i / N, y1], [x0, y0 + (y1 - y0) * i / N], [x1, y0 + (y1 - y0) * i / N]]) {
            let [d, lat] = place(tr, px, py, meters);
            if (P.cut) lat = P.cut * Math.max(P.cut * lat, cut);
            west = Math.min(west, d); east = Math.max(east, d); south = Math.min(south, lat); north = Math.max(north, lat);
        }
        if (P.m !== undefined && tr.globeness === 1) for (const pole of [90, -90]) {
            const [x, y] = screenOf(tr, P.m, pole);
            if (!(x >= x0 && x <= x1 && y >= y0 && y <= y1) || P.cut && P.cut * pole < 0) continue;
            if (pole > 0) north = 90; else south = -90;
            west = -180; east = 180;
        }
        return [cm(tr) + west, south, cm(tr) + east, north];
    }

    /**
     * The tiles that the view shows, nearest to the center first: a quadtree from zoom 0, in the world of the center
     * and one world to each side of it. A copy of a tile is the part of it within half a turn of the central meridian.
     * It is in view when one of its 5 x 5 sample points is on the screen, or when it has the place under one of 5 x 5
     * points of the screen. The level of a tile comes from its area on the screen: a tile is drawn when a square of that
     * area has a side of `tileSize` pixels or less.
     */
    function covering(tr: Transform, minzoom: number, maxzoom: number, tileSize: number, round: boolean, cap = Math.max(160, 3 * tr.width * tr.height / tileSize ** 2)): TileID[] {
        const f = frame(tr), W = tr.width, H = tr.height, margin = 0.15, out: (TileID & {near: number})[] = [], seen: V2[] = [], cut = cutAt(tr.globeness);
        for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) seen.push(place(tr, i / 4 * W, j / 4 * H));
        const visit = (z: number, x: number, y: number, w: number) => {
            const n = 2 ** z, west = (x / n + w) * 360 - 180 - cm(tr), a = Math.max(west, -180), b = Math.min(west + 360 / n, 180);
            if (a >= b) return;
            const lat = (j: number) => y + j === 0 ? 90 : y + j === n ? -90 : latFromMerc((y + j) / n), north = lat(0), south = lat(1);
            // (A tile all past the cut of a projection that draws one hemisphere is not drawn.)
            if (P.cut && (P.cut > 0 ? north : -south) * RAD <= cut) return;
            const pts: number[][] = [];
            for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const c = clipOf(f, a + (b - a) * i / 4, lat(j / 4)); pts.push([c[0] / c[2], c[1] / c[2], c[2]]); }
            if (!seen.some(([l, p]) => l >= a && l <= b && p <= north && p >= south) && !pts.some(c => c[2] > 0 && Math.abs(c[0]) <= 1 + margin && Math.abs(c[1]) <= 1 + margin)) return;
            // The area of the copy on the screen, as that of the whole tile in pixels: the sum of the 16 cells between the
            // sample points. A tile takes the level of its mean scale, so a large tile is stretched where the projection
            // is wide (a tile of zoom 0 at the equator), as the tiles of the globe are at low zoom (#2061).
            let sum = 0;
            for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
                const k = i * 5 + j, c0 = pts[k], c1 = pts[k + 5], c2 = pts[k + 6], c3 = pts[k + 1];
                sum += Math.abs(c0[0] * c1[1] - c1[0] * c0[1] + c1[0] * c2[1] - c2[0] * c1[1] + c2[0] * c3[1] - c3[0] * c2[1] + c3[0] * c0[1] - c0[0] * c3[1]);
            }
            const side = Math.sqrt(sum * W * H / 8 * 360 / n / (b - a));
            // (A tile with a point behind the camera takes the level of the zoom of the map.)
            const level = (round ? Math.round : Math.floor)(pts.every(c => c[2] > 0) ? z + Math.log2(side / tileSize) : tr.zoom + Math.log2(512 / tileSize)), wanted = Math.min(maxzoom, Math.max(level - less, Math.min(minzoom, level)));
            if (z >= maxzoom || z >= wanted) { if (z >= minzoom) out.push({z, x, y, w, key: `${z}/${x}/${y}`, near: Math.hypot(pts[12][0], pts[12][1])}); return; }
            for (let i = 0; i < 4; i++) visit(z + 1, x * 2 + (i & 1), y * 2 + (i >> 1), w);
        };
        // (A view that needs more than `cap` tiles takes lower levels, as on the globe, and leaves no ground without a tile, #5266.)
        let less = 0;
        do { out.length = 0; for (const w of [0, -1, 1]) visit(0, 0, 0, w); } while (out.length > cap && less++ < 8);
        return out.sort((a, b) => a.near - b.near).slice(0, cap).map(({near: _, ...t}) => t);
    }

    /**
     * The shape of the plane at the Mercator position (mx, my), for a symbol on the ground (#2775): the matrix
     * [a, b, c, d] (by rows) that takes a step east and a step south on the sphere to the plane (x east, y south), in
     * radii. The plane is not conformal, and `groundSteps` of placement.ts undoes this shape, so that a symbol keeps its
     * shape and its size on the sphere.
     */
    function stretch(tr: Transform, mx: number, my: number): number[] {
        const l = wrap(lngFromMerc(mx) - cm(tr)) * RAD, p = clamp(latFromMerc(my), -MAX_LAT, MAX_LAT) * RAD, h = 1e-6, c = Math.cos(p) * h;
        const a = P.f(l, p), e = P.f(l + h, p), n = P.f(l, p + h);
        return [(e[0] - a[0]) / c, (a[0] - n[0]) / h, (a[1] - e[1]) / c, (n[1] - a[1]) / h];
    }

    return {
        frame, toScreen, toLngLat, toMerc, turnTo, drag, bounds, covering, stretch, fit, GLOBE_GLSL: glslOf(P), p0, keep,
        /** The plane: `f` of `Flat`. */
        plane: P.f,
        /** The GLSL of the projection alone (`flatOf(l, p)`), for the prelude of custom layers (compat/custom-layers.ts). */
        FLAT_GLSL: (P.pre ?? '') + 'vec2 flatOf(float l, float p) { ' + P.glsl + ' }\n', // (A string and not a template: the build would rename flatOf in a template.)
        /**
         * A plane has no far side, but a projection that draws one hemisphere hides the other (see `cutAt`): `side` is the
         * distance in radians from the cut, negative past it, and a label anchored past it is not placed.
         */
        side, hidden: (tr: Transform, mx: number, my: number) => side(tr, mx, my) < 0,
        /** A plane has no atmosphere: the rays of the screen are not used. */
        rays: () => new Array<number>(9).fill(0),
    };
}
