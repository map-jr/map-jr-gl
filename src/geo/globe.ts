/**
 * The globe projection (#463): the maths that puts the map on a sphere. `Transform` (geo.ts) uses it when its field
 * `globe` holds this module and the projection draws a globe at the zoom of the map (`Transform.globeness`). The
 * engine imports it with the rest of the engine; the page loads it on demand, only for a map with a globe.
 *
 * The method follows the globe of MapLibre GL JS 6.17 (BSD-3-Clause): the radius of the sphere makes the scale at the
 * center that of Mercator at the same zoom, one matrix per frame takes the unit sphere to clip space, a plane through
 * the horizon hides the far side, and between zoom 11 and 12 the position mixes with the Mercator position in clip
 * space. The code is new.
 */
import {EXTENT, TILE_SIZE, clamp, keepSize as sizeZoom, latFromMerc, lngFromMerc, mercX, mercY, type TileID, Transform} from './geo.ts';
import {lodZoom} from './tile-cover.ts';
// (Types only: the page loads this file for the camera, and an import of gl.ts or expr.ts would load the engine with it, #4839.)
import type {HaloStyle, Scene, Uniforms} from '../engine/gl.ts';
import type {LabelSrc} from '../tiles/tile.ts';
import type {EngineTransform} from './engine-transform.ts';
import type {GROUND, Placed} from '../labels/placement.ts';

type V3 = [number, number, number];
const PI = Math.PI, RAD = PI / 180, EARTH = 6371008.8;
/** Column-major 4x4 matrices, as WebGL takes them. */
const mul = (a: number[], b: number[]) => {
    const o = new Array(16).fill(0);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
};
const rot = (axis: 0 | 1 | 2, a: number) => {
    const c = Math.cos(a), s = Math.sin(a), m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
    m[i * 4 + i] = c; m[j * 4 + j] = c; m[i * 4 + j] = s; m[j * 4 + i] = -s;
    return m;
};
const move = (z: number) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1];
/** Turns a vector by the rotation part of a matrix. */
const turn = (m: number[], v: number[]): V3 => [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2]) as V3;
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A Mercator position (0..1) on the unit sphere: x to the east at longitude 90°, y to the north, z out at longitude 0. */
export function sphere(mx: number, my: number): V3 {
    const a = (mx - 0.5) * 2 * PI, e = Math.exp(PI - my * 2 * PI), c = 2 * e / (e * e + 1);
    return [Math.sin(a) * c, (e * e - 1) / (e * e + 1), Math.cos(a) * c];
}

/** What one frame needs: the matrix from the unit sphere to clip space, the camera (in radii), and the plane of the horizon. */
export interface GlobeFrame {
    m: number[]; cam: V3; horizon: [number, number, number, number]; radius: number;
    /** The answers of `covering` for this camera. */
    covers?: Map<string, TileID[]>;
    /** The depth of buildings is `w - near` (`toClip3D`), a near plane at half of that, in pixels. */
    near: number;
    /**
     * The same for the shader, for points measured from the map center on the sphere (`toOffset`): 32-bit numbers measured
     * from the center of the globe are half a pixel apart at zoom 16 and 8 pixels at zoom 20 (#5219). The plane of the
     * horizon is scaled to give 1 on the ground below the camera, as in MapLibre GL JS: in radii that is less than a
     * millionth near the ground, which the GPU loses where it clips a triangle that goes behind the camera. `at` has the
     * sine and the cosine of the longitude of the map center, its Mercator latitude in radians and `near`, `o` its place on
     * the sphere and the cosine of its latitude, and `x` and `y` its Mercator position (all of the center rounded to a sixty-fourth of a pixel or less). (A flat projection of reproject.ts
     * has none.)
     */
    local?: {m: number[]; horizon: number[]; at: number[]; o: number[]; x: number; y: number};
}
/** The radius of the sphere of the horizon, in radii: sea level, or the ground near the center (`Transform.ground`) where that is lower (`globeSurfaceRadius` of MapLibre GL JS). */
const seaLevel = (tr: Transform) => 1 + Math.min(tr.ground, 0) / EARTH;
const frames = new WeakMap<Transform, {key: number[]; f: GlobeFrame}>();

/** The globe of a transform as it is now (kept until the camera, with its field of view, or the size changes). */
export function frame(tr: Transform): GlobeFrame {
    const p = tr.padding, kept = frames.get(tr), k = kept?.key;
    if (k && k[0] === tr.width && k[1] === tr.height && k[2] === tr.lng && k[3] === tr.lat && k[4] === tr.zoom && k[5] === tr.bearing && k[6] === tr.pitch && k[7] === tr.elevation && k[8] === p[0] && k[9] === p[1] && k[10] === p[2] && k[11] === p[3] && k[12] === tr.roll && k[13] === tr.fov && k[14] === tr.ground && k[15] === (tr as EngineTransform).nearest) return kept!.f;
    const key = [tr.width, tr.height, tr.lng, tr.lat, tr.zoom, tr.bearing, tr.pitch, tr.elevation, p[0], p[1], p[2], p[3], tr.roll, tr.fov, tr.ground, (tr as EngineTransform).nearest];
    // The radius in pixels: the scale at the center of the view is that of Mercator at the same zoom (as in MapLibre).
    // (Past the edge of Mercator the radius stays that of 85.05°, as MapLibre's planetScaleAtLatitude does.)
    const R = tr.worldSize / (2 * PI * Math.cos(Math.min(Math.abs(tr.lat), 85.051129) * RAD)), d = tr.cameraDistance, w = tr.width, h = tr.height;
    // (z and w of clip space are the distance along the view; the shader replaces z by the side of the horizon.)
    const proj = [2 * d / w, 0, 0, 0, 0, 2 * d / h, 0, 0, -(tr.cx - w / 2) * 2 / w, (tr.cy - h / 2) * 2 / h, -1, -1, 0, 0, 0, 0];
    // With 3D terrain the camera looks at the ground under the center: the sphere moves down by its height (`elevation`).
    const lift = 1 + tr.elevation / 6371008.8;
    const view = [move(-d), rot(2, tr.roll * RAD), rot(0, -tr.pitch * RAD), rot(2, tr.bearing * RAD), move(-R * lift), rot(0, tr.lat * RAD), rot(1, -tr.lng * RAD), [R, 0, 0, 0, 0, R, 0, 0, 0, 0, R, 0, 0, 0, 0, 1]].reduce(mul);
    // The camera: the inverse of the view applied to the origin, in radii.
    let cam: number[] = [0, 0, d / R];
    cam = turn(rot(0, tr.pitch * RAD), cam); cam = turn(rot(2, -tr.bearing * RAD), cam); cam[2] += lift;
    cam = turn(rot(0, -tr.lat * RAD), cam); cam = turn(rot(1, tr.lng * RAD), cam);
    const len = Math.hypot(cam[0], cam[1], cam[2]), low = seaLevel(tr);
    // A point p of the sphere is on the near side when dot(p, cam / |cam|) is at least 1 / |cam| (the tangent points). With the
    // ground of the center below sea level, the sphere goes through that ground, as in MapLibre GL JS: the camera can be below the sea too, and
    // all ground was behind the horizon there (#5301).
    const m = mul(proj, view), horizon: GlobeFrame['horizon'] = [cam[0] / len, cam[1] / len, cam[2] / len, -low * low / len];
    // (From about zoom 11 the near plane is that of Mercator (`nearPlane`): a share
    // of the distance to the center of the sphere went past the map center there, and no building was drawn (#5224).)
    const near = Math.min(0.0005 * m[15], 2 * ((tr as EngineTransform).nearPlane?.() ?? tr.height / 50));
    // (Rounded to a grid that is finer than the units of the tiles, so that 32 bits hold the place of each tile from here
    // without an error. With one, two tiles put their shared edge on two places, and the page showed through (#2663).)
    const grid = 2 ** (Math.floor(tr.zoom) + 16), round = (v: number) => Math.round(v * grid) / grid;
    const x = round(mercX(tr.lng) - Math.floor(mercX(tr.lng))), y = round(mercY(clamp(tr.lat, -85.051129, 85.051129))), a = (x - 0.5) * 2 * PI, o = [...sphere(x, y), 1];
    const local = {
        m: [...m.slice(0, 12), ...[0, 1, 2, 3].map(i => o.reduce((v, c, k) => v + c * m[k * 4 + i], 0))],
        horizon: [...horizon.slice(0, 3), dot(o, horizon) + horizon[3]].map(v => v / Math.max(1 + horizon[3], 1e-9)),
        at: [Math.sin(a), Math.cos(a), PI * (1 - 2 * y), near], o: [...o.slice(0, 3), Math.hypot(o[0], o[2])], x, y,
    };
    const f: GlobeFrame = {m, cam: cam as V3, horizon, radius: R, near, local};
    frames.set(tr, {key, f});
    return f;
}

/** Clip-space x, y, w of a point of the unit sphere (lifted by `lift` radii). */
const clipOf = (f: GlobeFrame, s: number[], lift = 0) => {
    const k = 1 + lift, m = f.m, x = s[0] * k, y = s[1] * k, z = s[2] * k;
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[3] * x + m[7] * y + m[11] * z + m[15]];
};

/**
 * A Mercator position to screen pixels and the distance along the view, mixed with the Mercator position `flat`
 * ([x, y, depth] in pixels) by `globeness` in clip space, as the shader does.
 */
export function toScreen(tr: Transform, mx: number, my: number, metres: number, flat: [number, number, number]): [number, number, number] {
    const f = frame(tr), t = tr.globeness, g = clipOf(f, sphere(mx, my), metres / 6371008.8);
    const fx = (flat[0] / tr.width * 2 - 1) * flat[2], fy = (1 - flat[1] / tr.height * 2) * flat[2];
    const x = fx + (g[0] - fx) * t, y = fy + (g[1] - fy) * t, w = flat[2] + (g[2] - flat[2]) * t;
    return [(x / w + 1) / 2 * tr.width, (1 - y / w) / 2 * tr.height, w];
}

/**
 * `projectPoints` of the engine on a map that is all globe: `toScreen` of the first `count` points of `xy` in the tile `id`, at the height
 * `metres` or on the ground. With the plane `hz` of the horizon, the side of each point times w follows, as in `groundCorners`. A frame calls it for each label
 * on the ground (`groundFrame` of placement.ts), so it makes no arrays (#5872).
 */
export function points(tr: Transform, id: TileID, xy: Float64Array, count: number, out: Float64Array, metres?: number, hz?: number[]) {
    const {m} = frame(tr), {width, height} = tr, n = 2 ** id.z;
    for (let i = 0, o = 0; i < count * 2;) {
        const mx = (id.x + xy[i++] / EXTENT) / n, my = (id.y + xy[i++] / EXTENT) / n, k = 1 + (metres ?? (tr.heightAt ? tr.heightAt(mx, my) : tr.ground)) / EARTH;
        const a = (mx - 0.5) * 2 * PI, e = Math.exp(PI - my * 2 * PI), q = e * e + 1, c = 2 * e / q * k;
        const x = Math.sin(a) * c, y = (q - 2) / q * k, z = Math.cos(a) * c, w = m[3] * x + m[7] * y + m[11] * z + m[15];
        out[o++] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * width; out[o++] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * height; out[o++] = w;
        if (hz) out[o++] = Math.min((x * hz[0] + y * hz[1] + z * hz[2]) / k + hz[3], 0.5) * w;
    }
}

/** The side of the horizon of a Mercator position, in radii: negative where the horizon hides it. */
export function side(tr: Transform, mx: number, my: number, h = frame(tr).horizon): number {
    return dot(sphere(mx, my), h) + h[3];
}

/**
 * Whether the horizon hides a Mercator position (with a margin of `slack` radii), or the point `lift` m above 0 there
 * (a label that `symbol-height-offset` lifts): the sphere hides that point when the line from the camera to it passes
 * through the sphere, as MapLibre GL JS tests it (`isLineOfSightBlocked`).
 */
export const hidden = (tr: Transform, mx: number, my: number, slack = 0, lift = 0) => {
    if (lift <= 0) return side(tr, mx, my) < -slack;
    const c = frame(tr).cam, s = sphere(mx, my), k = 1 + lift / EARTH, d = [s[0] * k - c[0], s[1] * k - c[1], s[2] * k - c[2]];
    const t = Math.min(1, Math.max(0, -dot(c, d) / dot(d, d)));
    return Math.hypot(c[0] + t * d[0], c[1] + t * d[1], c[2] + t * d[2]) < seaLevel(tr);
};

/**
 * The bounds of what the globe shows [west, south, east, north], as MapLibre GL JS gives them: points along the
 * edges of the screen (a point off the globe gives the nearest point of the horizon, so the visible edge of the globe
 * is in), measured from the center; a pole in view makes the bounds reach it, with all longitudes. With `box` (left,
 * top, right, bottom in pixels) the bounds are those of that rectangle of the screen, for the tiles of a query (#2446).
 * `metres` is the height of what is seen there. `slack`: each side goes out by the largest step between two neighbors of
 * the points, so that all the ground in the rectangle is in the bounds, also between the points (#5784).
 */
export function bounds(tr: Transform, [x0, y0, x1, y1] = [0, 0, tr.width, tr.height], metres?: number, slack?: boolean): [number, number, number, number] {
    const f = frame(tr), w = tr.width, h = tr.height, N = 16;
    let west = Infinity, east = -Infinity, south = 90, north = -90, across = 0, along = 0;
    /** The point before on each side. */
    const last: number[][] = [];
    for (let i = 0; i <= N; i++) for (const [k, [px, py]] of [[x0 + (x1 - x0) * i / N, y0], [x0 + (x1 - x0) * i / N, y1], [x0, y0 + (y1 - y0) * i / N], [x1, y0 + (y1 - y0) * i / N]].entries()) {
        const [mx, my] = toMerc(tr, px, py, metres), lat = latFromMerc(my), d = ((lngFromMerc(mx) - tr.lng) % 360 + 540) % 360 - 180;
        west = Math.min(west, d); east = Math.max(east, d); south = Math.min(south, lat); north = Math.max(north, lat);
        if (slack && i) { across = Math.max(across, Math.abs(d - last[k][0])); along = Math.max(along, Math.abs(lat - last[k][1])); }
        last[k] = [d, lat];
    }
    west -= across; east += across; south -= along; north += along;
    for (const pole of [1, -1]) {
        const p = [0, pole, 0], c = clipOf(f, p);
        if (dot(p, f.horizon) + f.horizon[3] < 0 || c[2] <= 0) continue;
        const x = (c[0] / c[2] + 1) / 2 * w, y = (1 - c[1] / c[2]) / 2 * h;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        if (pole > 0) north = 90; else south = -90;
        west = -180 - tr.lng; east = 180 - tr.lng;
    }
    return [tr.lng + west, Math.max(-90, south), tr.lng + east, Math.min(90, north)];
}

/** The direction of the ray through a screen point, in the space of the sphere. */
/** A vector of the camera's view in the space of the sphere. */
const view = (tr: Transform, v: number[]) => {
    v = turn(rot(0, tr.pitch * RAD), turn(rot(2, -tr.roll * RAD), v)); v = turn(rot(2, -tr.bearing * RAD), v);
    return turn(rot(1, tr.lng * RAD), turn(rot(0, -tr.lat * RAD), v));
};

function ray(tr: Transform, px: number, py: number): V3 {
    const d = tr.cameraDistance, v = view(tr, [(px - tr.cx) / d, (tr.cy - py) / d, -1]), l = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
}

/**
 * Puts the center of a view whose center is in the air on the place `lng`, `lat` of the ground, `height` meters high, which
 * is under the center of the view on the screen, and leaves the camera where it is. The camera is farther from that place, so the
 * zoom changes, and the vertical there is another one, so the pitch and the bearing change too. While the globe mixes
 * with Mercator, each value is mixed as the positions are. The plane of a flat projection has one vertical.
 */
export function land(tr: Transform, lng: number, lat: number, height: number) {
    const f = frame(tr), t = tr.globeness, s = Math.sin(lat * RAD), c = Math.cos(lat * RAD), a = lng * RAD, up = [Math.sin(a) * c, s, Math.cos(a) * c];
    const v = ray(tr, tr.cx, tr.cy), top = view(tr, [0, 1, 0]), ahead = v.map((x, i) => x + top[i]), cos = (l: number) => Math.cos(Math.min(Math.abs(l), 85.051129) * RAD);
    // (The distances from the camera, in distances to the center before.)
    const flat = 1 + (tr.elevation - height) * tr.pixelsPerMetre / Math.cos(tr.pitch * RAD) / tr.cameraDistance;
    const far = Math.hypot(...up.map((x, i) => x * (1 + height / EARTH) - f.cam[i])) * f.radius / tr.cameraDistance;
    tr.zoom = clamp(tr.zoom + Math.log2(cos(tr.scaleLat(lat)) / cos(tr.scaleLat()) / (tr.flat ? flat : flat + (far - flat) * t)), -99, tr.maxZoom);
    if (!tr.flat) {
        // (The new zoom can draw more of the globe.)
        const now = tr.globeness, bearing = Math.atan2(ahead[0] * Math.cos(a) - ahead[2] * Math.sin(a), ahead[1] * c - (ahead[0] * Math.sin(a) + ahead[2] * Math.cos(a)) * s) / RAD;
        // (Not above `maxPitch`: the next turn or move would limit it. The place stays at the center, and the picture turns about it by the rest.)
        tr.pitch = Math.min(tr.maxPitch, tr.pitch + (Math.acos(clamp(-dot(v, up), -1, 1)) / RAD - tr.pitch) * now);
        tr.bearing += turnOf(tr.bearing, bearing) * now;
    }
    tr.lng = lng; tr.lat = lat; tr.elevation = height;
    tr.zoom = Math.max(tr.zoom, tr.low());
}

/** The rays of the screen as a 3×3 matrix (columns): the ray through screen pixels x, y is `rays · (x, y, 1)`, not of unit length. */
export function rays(tr: Transform): number[] {
    const d = tr.cameraDistance;
    return [...view(tr, [1 / d, 0, 0]), ...view(tr, [0, -1 / d, 0]), ...view(tr, [-tr.cx / d, tr.cy / d, -1])];
}

/** Screen pixels to the Mercator position of the globe there; off the globe, the nearest point of the horizon (as in MapLibre). */
export function toMerc(tr: Transform, px: number, py: number, metres = tr.ground): [number, number] {
    const [lng, lat] = toLngLat(tr, px, py, metres);
    return [mercX(lng), mercY(clamp(lat, -85.051129, 85.051129))];
}

/** Screen pixels to the position on the globe there, with the latitude up to ±90° (as MapLibre's unprojectScreenPoint). */
export function toLngLat(tr: Transform, px: number, py: number, metres = tr.ground): [number, number] {
    const p = surface(tr, px, py, 1 + metres / 6371008.8), at: [number, number] = [Math.atan2(p[0], p[2]) / RAD, Math.asin(clamp(p[1], -1, 1)) / RAD];
    // (A globe has one world: the longitude is between -180 and 180, as in MapLibre GL JS.)
    return tr.globeness < 1 ? unmix(tr, px, py, metres, at) : at;
}

/**
 * The position under a screen point while the map mixes the globe with Mercator. `toScreen` mixes the two places of a position, and a style
 * can hold the mix over many zooms, where the place on the sphere (`start`) is far from the one that is drawn. Newton's method finds it,
 * with a step halved until it brings the point nearer, as `place` of reproject.ts does. A point of the sky gives `start`, the place at the
 * horizon of the sphere, as in MapLibre GL JS (#5804).
 */
function unmix(tr: Transform, px: number, py: number, metres: number, start: [number, number]): [number, number] {
    const cx = tr.mx, h = 1e-7, ws = tr.worldSize;
    // (NaN behind the camera: no step goes there.)
    const off = (x: number, y: number) => {
        const s = toScreen(tr, x, y, metres, tr.view((x - cx) * ws, (y - tr.my) * ws, (metres - tr.elevation) * tr.pixelsPerMetre));
        return s[2] > 0 ? [px - s[0], py - s[1]] : [NaN, NaN];
    };
    let x = mercX(start[0]), y = mercY(clamp(start[1], -85.051129, 85.051129));
    x += Math.round(cx - x);
    for (let i = 0; i < 30; i++) {
        const e = off(x, y), l = Math.hypot(e[0], e[1]);
        if (l < 1e-4) break;
        const g = y > 0.5 ? -h : h, a = off(x + h, y), b = off(x, y + g), j00 = (e[0] - a[0]) / h, j10 = (e[1] - a[1]) / h, j01 = (e[0] - b[0]) / g, j11 = (e[1] - b[1]) / g, d = j00 * j11 - j01 * j10;
        let dx = (e[0] * j11 - e[1] * j01) / d, dy = (e[1] * j00 - e[0] * j10) / d, k = 0;
        for (; k < 12; k++, dx /= 2, dy /= 2) {
            const u = clamp(x + dx, cx - 0.5, cx + 0.5), v = clamp(y + dy, 0, 1);
            if (Math.hypot(...off(u, v)) < l) { x = u; y = v; break; }
        }
        if (k > 11) break;
    }
    return Math.hypot(...off(x, y)) < 1 ? [(lngFromMerc(x) % 360 + 540) % 360 - 180, latFromMerc(y)] : start;
}

/** Screen pixels to the point of the sphere of radius `r` there, scaled to the unit sphere, also past 85.05° (off the globe, the nearest point of the horizon). */
function surface(tr: Transform, px: number, py: number, r = 1): V3 {
    const {cam} = frame(tr), dir = ray(tr, px, py), b = dot(cam, dir), c = dot(cam, cam) - r * r, disc = b * b - c;
    let p: number[];
    if (disc >= 0 && -b - Math.sqrt(disc) > 0) { const t = -b - Math.sqrt(disc); p = cam.map((v, i) => (v + dir[i] * t) / r); }
    else {
        // The point of the horizon in the plane of the camera, the center of the globe and the ray.
        const cl = Math.hypot(...cam), u = cam.map(v => v / cl), side = dir.map((v, i) => v - u[i] * b / cl), sl = Math.hypot(...side) || 1, hd = 1 / cl, r = Math.sqrt(Math.max(0, 1 - hd * hd));
        p = u.map((v, i) => v * hd + side[i] / sl * r);
    }
    return p as V3;
}

/**
 * Turns the globe so that the place lng, lat comes under the screen point (a zoom around the pointer), as `getCameraForLocationAtPoint`
 * of MapLibre GL JS does: of the two centers that bring it there, the one nearer to the present center. With no such center, the
 * globe stays (#5915). A change of latitude changes the zoom so that the planet keeps its size. The first round is exact on
 * the globe. The mix with Mercator takes a few, because `toLngLat` gives another place there after each one.
 */
export function turnTo(tr: Transform, lng: number, lat: number, px: number, py: number) {
    const lat0 = tr.lat, zoom0 = tr.zoom, to = toVector(lng, lat), arc = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    for (let i = 0; i < 12; i++) {
        // (Not through Mercator, which ends at 85.05°: a place past it could never come under the point; #4132.)
        const [at, ap] = toLngLat(tr, px, py);
        if (Math.abs(((lng - at) % 360 + 540) % 360 - 180) < 1e-9 && Math.abs(lat - ap) < 1e-9) break;
        // The place under the point as the camera sees it: x to the right on the globe with north up, and its angle around that axis.
        const [x, y, z] = toVector(at - tr.lng, ap), a = tr.lat * RAD, o = tr.lng * RAD, side = Math.sqrt(to[0] ** 2 + to[2] ** 2 - x * x);
        let best = Infinity;
        for (const s of [side, -side]) {
            const l = lng * RAD - Math.atan2(x, s), p = Math.atan2(to[1], s) - Math.atan2(y, z) + a, far = arc(l, o) + arc(p, a);
            if (Math.cos(p) >= 0 && far < best) { best = far; tr.lng = ((l / RAD + 540) % 360 + 360) % 360 - 180; tr.lat = Math.asin(Math.sin(p)) / RAD; }
        }
        if (best === Infinity) break;
        tr.zoom = clamp(zoom0 + sizeZoom(lat0, tr.lat), tr.low(), tr.maxZoom);
    }
}

/**
 * Zooms to `zoom` around the screen point px, py, as MapLibre GL JS 6.21 does (`rollPitchBearingZoom` of `vertical_perspective_camera_motions.ts`):
 * the place under the point stays under it. Near the edge of the globe, off the globe, and for a place more than 45° of
 * longitude from the center, the center moves toward the place by a share of the zoom instead: there the exact turn
 * swings the globe by tens of degrees from one step to the next, and the zoom, which keeps the size of the planet,
 * jumped with the latitude (#4121).
 */
export function zoomAround(tr: Transform, zoom: number, px: number, py: number, turn = 0) {
    const [lng, lat] = tr.unproject(px, py), before = tr.zoom;
    tr.set(undefined, zoom, tr.bearing + turn);
    const dz = tr.zoom - before, lng0 = tr.lng, lat0 = tr.lat, zoom0 = tr.zoom;
    if (!dz) return;
    const diff = (a: number, b: number) => ((b - a) % 360 + 540) % 360 - 180, remap = (v: number, a: number, b: number, c: number, d: number) => c + (d - c) * clamp((v - a) / (b - a), 0, 1);
    // The distance from the center of the globe to the ray through the point, in radii: below 1 the ray meets the globe.
    const {cam} = frame(tr), dir = ray(tr, px, py), b = dot(cam, dir), dist = Math.hypot(...cam.map((v, i) => v - dir[i] * b));
    const dLng = diff(lng0, lng), horizon = remap(dist, 0.95, 0.999, 0, 1);
    const big = remap(tr.worldSize / (2 * PI) / Math.cos(Math.min(Math.abs(lat0), 85.051129) * RAD) / Math.min(tr.width, tr.height), 0.9, 0.5, 1, 0.25);
    const k = (1 - 2 ** -dz) * Math.min(Math.exp(-Math.max(dist - 1.3, 0) * 0.5), 1 + (big - 1) * horizon);
    const toLng = lng0 + dLng / (Math.abs(dLng / 180) + 1) * k, toLat = clamp(lat0 + diff(lat0, lat) * k, -90, 90);
    turnTo(tr, lng, lat, px, py);
    const w = Math.max(remap(Math.abs(dLng), 45, 85, 0, 1), horizon) ** 0.25;
    tr.lng = ((tr.lng + diff(tr.lng, toLng) * w) % 360 + 540) % 360 - 180;
    tr.lat = clamp(tr.lat + diff(tr.lat, toLat) * w, -90, 90);
    tr.zoom = clamp(zoom0 + sizeZoom(lat0, tr.lat), tr.low(), tr.maxZoom);
    tr.constrain();
}

/**
 * The point of the sphere that a drag aims at for a screen point (MapLibre's `panSurfaceLocation`): the point under
 * it, except within the outer tenth of the angle to the horizon, where the curve eases off and stops short of the far
 * side. (Exact tracking would race away there: the edge of the globe has degrees of the globe in each pixel.)
 */
function aim(tr: Transform, px: number, py: number): V3 {
    const {cam} = frame(tr), dist = Math.hypot(...cam), dir = ray(tr, px, py);
    // (Not through Mercator, which ends at 85.05°: a pointer over the area around a pole aims at the place there.)
    const exact = () => surface(tr, px, py);
    if (dist <= 1) return exact();
    const u = cam.map(v => v / dist), c = -dot(dir, u), lateral = dir.map((v, i) => v + u[i] * c), s = Math.hypot(...lateral);
    if (s < 1e-9) return exact();
    const angle = Math.atan2(s, c), handover = Math.asin(1 / dist) * 0.9;
    if (angle < handover) return exact();
    const sinH = dist * Math.sin(handover), atHandover = Math.asin(clamp(sinH, -1, 1)) - handover;
    const slope = dist * Math.cos(handover) / Math.sqrt(Math.max(1 - sinH * sinH, 1e-12)) - 1, room = PI * 0.98 - atHandover, excess = angle - handover;
    const target = clamp(atHandover + room * (slope * excess) / (room + slope * excess), 0, PI * 0.98);
    const p = u.map((v, i) => v * Math.cos(target) + lateral[i] / s * Math.sin(target)), l = Math.hypot(...p);
    return p.map(v => v / l) as V3;
}

/** The unit vector of a place, in the frame of `sphere`. */
const toVector = (lng: number, lat: number): V3 => [Math.sin(lng * RAD) * Math.cos(lat * RAD), Math.sin(lat * RAD), Math.cos(lng * RAD) * Math.cos(lat * RAD)];
/** Turns a vector about a unit axis by an angle (Rodrigues). */
const rotate = (v: V3, k: V3, a: number): V3 => {
    const c = Math.cos(a), s = Math.sin(a), kv = dot(k, v);
    return [0, 1, 2].map(i => v[i] * c + (k[(i + 1) % 3] * v[(i + 2) % 3] - k[(i + 2) % 3] * v[(i + 1) % 3]) * s + k[i] * kv * (1 - c)) as V3;
};

/**
 * One step of a drag on the globe, from the pointer at (x0, y0) to (x1, y1), as MapLibre GL JS 6.17 does it
 * (`versorSetLocationAtPoint`): the globe turns by the shortest rotation that takes the place aimed at under the old
 * pointer to the new pointer, and the bearing stays. Near a pole the pointer turns the globe like a dial around the
 * pole, so the drag stays smooth there. The zoom changes with the latitude, so that the planet keeps its size.
 */
export function drag(tr: Transform, x0: number, y0: number, x1: number, y1: number) {
    // (A pointer off the globe turns it as a drag of the same length at the center of the view does, as in MapLibre.)
    const {cam} = frame(tr), dir = ray(tr, x1, y1), b = dot(cam, dir);
    if (b * b - dot(cam, cam) + 1 < 0 || b > 0) { x0 = tr.cx - (x1 - x0); y0 = tr.cy - (y1 - y0); x1 = tr.cx; y1 = tr.cy; }
    const from = aim(tr, x0, y0), to = aim(tr, x1, y1), axis = [from[1] * to[2] - from[2] * to[1], from[2] * to[0] - from[0] * to[2], from[0] * to[1] - from[1] * to[0]], l = Math.hypot(...axis);
    if (l < 1e-12) return;
    const k = axis.map(v => v / l) as V3, angle = Math.acos(clamp(dot(from, to), -1, 1));
    // The camera moves the other way: the center turns by the rotation from `to` back to `from`.
    const oldLng = tr.lng, oldLat = tr.lat, oldZoom = tr.zoom, c = rotate(toVector(oldLng, oldLat), k, -angle);
    let lat = Math.asin(clamp(c[1], -1, 1)) / RAD;
    const swingLng = Math.atan2(c[0], c[2]) / RAD;
    // A swing over a pole turns the north of the view around: with the bearing held, the center stops at the pole.
    const north = (lng: number, la: number): V3 => [-Math.sin(la * RAD) * Math.sin(lng * RAD), Math.cos(la * RAD), -Math.sin(la * RAD) * Math.cos(lng * RAD)];
    if (dot(rotate(north(oldLng, oldLat), k, -angle), north(swingLng, lat)) < 0) lat = lat > 0 ? 90 : -90;
    // Within 12 degrees of the edge of the Mercator world, the longitude comes more and more from the turn of the
    // pointer around the pole on the screen (MapLibre's dial).
    const t = clamp(1 - (85.051129 - Math.abs(oldLat)) / 12, 0, 1), dial = t * t * (3 - 2 * t), poleSign = oldLat >= 0 ? 1 : -1;
    let dialLng = 0;
    if (dial > 0) {
        const f = frame(tr), p = clipOf(f, [0, poleSign, 0]), px = (p[0] / p[2] + 1) / 2 * tr.width, py = (1 - p[1] / p[2]) / 2 * tr.height;
        const rx = x1 - px, ry = y1 - py;
        dialLng = poleSign * (rx * (y1 - y0) - ry * (x1 - x0)) / Math.max(rx * rx + ry * ry, 400) / RAD;
    }
    const swing = ((swingLng - oldLng) % 360 + 540) % 360 - 180;
    tr.lng = ((oldLng + (1 - dial) * swing + dial * dialLng) % 360 + 540) % 360 - 180;
    // (The caller keeps the center inside the latitudes that the zoom allows: see `constrain`.)
    tr.lat = clamp(lat, -90, 90);
    // (Past the edge of Mercator the radius stays that of 85.05°, so the zoom stays too: see `keepSize` in geo.ts.)
    tr.zoom = clamp(oldZoom + sizeZoom(oldLat, tr.lat), tr.low(), tr.maxZoom);
}


/**
 * The tiles that the globe shows, nearest first: a quadtree from zoom 0 in one world. A tile is left out when all its
 * sample points are behind the horizon (with the bulge of a large tile), or outside the view, or when a hull around it
 * is more than 60 pixels outside one edge of the view, as MapLibre GL JS 6.17 culls a volume around the tile (#1922).
 * The level that a tile gets falls with the distance from the camera to its nearest sample point, as with 3D terrain
 * (geo.ts). Below zoom 5 it is often lower than in MapLibre GL JS 6.17, on purpose (#1828, #2061), less so from zoom 3 to 4 (#5758). Measured at latitude 0
 * and pitch 0 on a map of 497x509 pixels, with the same result at DPR 1 and 2: a vector source (512 px, `round` false)
 * gets the level of MapLibre GL JS at zoom 0.5, 1 and 1.5 and one level lower at zoom 2.5 (z1 for z2). A raster source
 * (256 px, `round` true) gets one level lower at zoom 0.5, 1 and 2.5 (z1 for z2, z3 for z4) and two levels lower at
 * zoom 1.5 (z1 for z3).
 */
/** The angle from `a` to `b` in degrees, the shorter way (MapLibre GL JS's `differenceOfAnglesDegrees`). */
const turnOf = (a: number, b: number) => { const d = ((b % 360) + 360) % 360 - ((a % 360) + 360) % 360, o = d > 0 ? d - 360 : d + 360; return Math.abs(d) < Math.abs(o) ? d : o; };
/**
 * The fit `fit` of `fitBox` of geo.ts (with the same arguments) on the globe, as MapLibre GL JS 6.23 fits it
 * (`cameraForBoxAndBearing` of `vertical_perspective_camera_motions.ts`, #5895): each round turns the globe until the middle of
 * the box, as the globe draws its edges at a pitch of 0, is in the middle of the area inside `pad`, and then zooms around that
 * point until the box fills the area. `tr` has the padding of the map. A map that draws Mercator now keeps the fit in Mercator.
 */
export function fit(tr: Transform, [w, s, e, n]: number[], fit: {center: {lng: number; lat: number}; zoom: number}, pad: number[], _shift: number[], maxZoom: number, bearing = 0, [ox, oy]: number[] = [0, 0]) {
    if (!tr.globeness) return fit;
    const t = Object.assign(Object.create(Object.getPrototypeOf(tr)), tr) as Transform, N = 16, r = bearing * RAD, c = Math.cos(r), sn = Math.sin(r);
    const right = t.width - pad[1], bottom = t.height - pad[2], x = (pad[3] + right) / 2 + c * ox + sn * oy, y = (pad[0] + bottom) / 2 - sn * ox + c * oy, edges: V3[] = [];
    if (e < w) e += 360;
    for (let k = 0; k <= N; k++) { const a = w + (e - w) * k / N, b = s + (n - s) * k / N; edges.push(toVector(a, n), toVector(a, s), toVector(w, b), toVector(e, b)); }
    // (The whole globe at each zoom, also where the map mixes it with Mercator, as in MapLibre GL JS.)
    t.globeStops = [0, 1];
    t.set([fit.center.lng, fit.center.lat], fit.zoom, bearing, 0, 0);
    /** The box [left, top, right, bottom] on the screen. */
    const drawn = () => {
        const f = frame(t), box = [Infinity, Infinity, -Infinity, -Infinity];
        for (const v of edges) {
            const p = clipOf(f, v, t.ground / EARTH), a = (p[0] / p[2] + 1) / 2 * t.width, b = (1 - p[1] / p[2]) / 2 * t.height;
            box[0] = Math.min(box[0], a); box[1] = Math.min(box[1], b); box[2] = Math.max(box[2], a); box[3] = Math.max(box[3], b);
        }
        return box;
    };
    const put = (at: [number, number]) => { turnTo(t, at[0], at[1], x, y); t.constrain(); }, room = (space: number, reach: number) => reach > 0 ? space / reach : Infinity;
    for (let i = 0; i < 16; i++) {
        const a = drawn(), mx = (a[0] + a[2]) / 2, my = (a[1] + a[3]) / 2;
        put(toLngLat(t, mx, my));
        const b = drawn(), zoom = Math.min(maxZoom, t.zoom + Math.log2(Math.min(room(x - pad[3], x - b[0]), room(right - x, b[2] - x), room(y - pad[0], y - b[1]), room(bottom - y, b[3] - y))));
        // (MapLibre GL JS gives no camera when nothing fits. The fit in Mercator stays then.)
        if (!Number.isFinite(zoom)) return fit;
        const at = toLngLat(t, x, y), grown = Math.abs(2 ** (zoom - t.zoom) - 1) * Math.max(b[2] - b[0], b[3] - b[1]);
        t.set(undefined, zoom);
        put(at);
        if (Math.hypot(mx - x, my - y) < 0.01 && grown < 0.01) break;
    }
    return {center: {lng: t.lng, lat: t.lat}, zoom: t.zoom};
}

/** The points of the tile that `covering` looks at. */
const PTS = new Float64Array(99);
export function covering(tr: Transform, minzoom: number, maxzoom: number, tileSize: number, round: boolean, cap = Math.max(160, 3 * tr.width * tr.height / tileSize ** 2)): TileID[] {
    // (Kept with the globe of this camera: during a move each frame asks for the tiles of its end again, and a map at rest for the same tiles.)
    const f = frame(tr), key = [minzoom, maxzoom, tileSize, round, cap, tr.globeness, tr.groundRange].join(), covers = f.covers ??= new Map();
    let tiles = covers.get(key);
    if (!tiles) covers.set(key, tiles = coverNow(tr, f, minzoom, maxzoom, tileSize, round, cap));
    return tiles.map((t: TileID) => ({...t}));
}
function coverNow(tr: Transform, f: GlobeFrame, minzoom: number, maxzoom: number, tileSize: number, round: boolean, cap: number): TileID[] {
    const exact = tr.zoom + Math.log2(TILE_SIZE / tileSize), level = round ? Math.round : Math.floor;
    let out: (TileID & {near: number; want: number})[] = [];
    // The camera distance in radii, at which the tile of the zoom of the map is wanted.
    const unit = tr.cameraDistance / f.radius, g = tr.ground, up = 1 + g / EARTH, margin = 0.15, edge = [1 + 120 / tr.width, 1 + 120 / tr.height];
    // The lowest and highest ground in view, in meters (the sphere of `frame` is at sea level).
    const [lo, hi] = tr.groundRange ?? [g, g], cl = Math.hypot(...f.cam);
    // (Ground above the camera has no place under the screen, so the highest one here is at most 0.7 of the way up to it.)
    // (Where it is more than a third of the way up, a height between is needed too: the places move far from one to the next.)
    const rise = Math.max(0, (cl - 1) * EARTH - g), top = Math.max(0, Math.min(hi - g, rise * 0.7)), heights = [...new Set([lo, g, g + (top > rise / 3 ? top / 2 : 0), g + top])];
    // The point of the sphere under the camera, in Mercator units: the nearest point of a tile is its point nearest to this one.
    const under = (cam: number[]) => [mercX(Math.atan2(cam[0], cam[2]) / RAD), mercY(clamp(Math.asin(cam[1] / Math.hypot(...cam)) / RAD, -85.051129, 85.051129))];
    // From zoom 3 to 4 a tile takes at least the level that it has at zoom 4, up to that of the zoom of the map and up to 4, because
    // most cities were missing in lower levels (#5758). So no tile goes to a lower level while the map zooms in. `cams` has the camera, and
    // from zoom 3 to 4 also the camera of the same view at zoom 4. A tile farther from that one than `past`, which is just past its horizon, is out of view there.
    const at = [Math.sin(tr.lng * RAD) * Math.cos(tr.lat * RAD), Math.sin(tr.lat * RAD), Math.cos(tr.lng * RAD) * Math.cos(tr.lat * RAD)].map(v => v * (1 + tr.elevation / EARTH));
    const cams = (tr.zoom >= 3 && tr.zoom < 4 ? [f.cam, at.map((v, i) => v + (f.cam[i] - v) * 2 ** (tr.zoom - 4))] : [f.cam]).map(cam => [cam, under(cam)]);
    const last = cams[cams.length - 1][0], past = Math.sqrt(dot(last, last) - 1) + 0.03;
    // The places under nine points of the screen: a tile that has one of them is in view, however large it is.
    const seen: number[][] = [];
    for (const sx of [0, 0.5, 1]) for (const sy of [0, 0.5, 1]) for (const h of heights) seen.push(toMerc(tr, sx * tr.width, sy * tr.height, h));
    // The part of the globe in view is where each of these planes is 0 or more: the horizon and the four edges of the
    // screen, for points of the unit sphere, with the ground at each of `heights`: with 3D terrain, ground far below or above
    // the center is in view at another place than ground at the height of the center (#5267).
    const cuts = heights.map(h => {
        const up = 1 + h / EARTH;
        return [[...f.horizon.slice(0, 3), -up / cl], ...[0, 1, 4, 5].map(k => {
            const v = [0, 1, 2, 3].map(i => (f.m[i * 4 + 3] + (k & 4 ? -1 : 1) * f.m[i * 4 + (k & 1)]) * (i < 3 ? up : 1)), l = Math.hypot(v[0], v[1], v[2]);
            return v.map(c => c / l);
        })];
    });
    /** The places in view (of one of `cuts`) where two planes (with normals of length 1) and the sphere meet, in Mercator units. */
    const meet = (planes: number[][], a: number[], b: number[]) => {
        const c = dot(a, b), k = 1 - c * c, u = (b[3] * c - a[3]) / k, v = (a[3] * c - b[3]) / k, p = [0, 1, 2].map(i => a[i] * u + b[i] * v), t = Math.sqrt((1 - dot(p, p)) / k);
        // (`t` is not a number when the line of the two planes misses the sphere.)
        return !(t < Infinity) ? [] : [t, -t].map(t => p.map((v, i) => v + t * (a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3])))
            .filter(p => planes.every(e => dot(p, e) + e[3] > -1e-9)).map(p => [mercX(Math.atan2(p[0], p[2]) / RAD), clamp(mercY(Math.asin(clamp(p[1], -1, 1)) / RAD), 0, 1)]);
    };
    const nine = seen.length;
    for (const planes of cuts) for (const e of planes.slice(1)) seen.push(...meet(planes, e, planes[0]));
    // How far from the camera the ground in view goes. In a steep view that ends just before the horizon, the 60 pixels past the upper edge
    // (see below) are all the ground up to the horizon, and most tiles were there (#5568). So a tile that starts more than 1.5 times as far is left out.
    // With the horizon in view, the ground in view goes on to the farthest mountain that can show above it.
    const from = (p: number[]) => Math.hypot(p[0] * up - f.cam[0], p[1] * up - f.cam[1], p[2] * up - f.cam[2]),
        far = Math.max(...seen.map(p => 1.5 * from(sphere(p[0], p[1]))), seen.length > nine ? Math.sqrt(cl * cl - 1) + Math.sqrt(Math.max(0, (1 + hi / EARTH) ** 2 - 1)) : 0);
    // Whether a side of the tile crosses the edge of the part in view. (A side at the edge of the world is no side: the tile goes on to the pole.)
    const crosses = (x: number, y: number, n: number) => [0, 1, 2, 3].some(k => {
        if (k > 1 && (y + k - 2) % n === 0) return false;
        const a = ((x + k) / n - 0.5) * 2 * PI, side = k > 1 ? [0, 1, 0, -sphere(0, (y + k - 2) / n)[1]] : [Math.cos(a), 0, -Math.sin(a), 0];
        return cuts.some(planes => planes.some(e => meet(planes, side, e).some(([px, py]) => Math.abs((px - (x + 0.5) / n + 1.5) % 1 - 0.5) * n < 0.5 + 1e-6 && Math.abs(py * n - y - 0.5) < 0.5 + 1e-6)));
    });
    const has = (x: number, y: number, n: number, p: number[]) => { const px = (p[0] - Math.floor(p[0])) * n, py = p[1] * n; return px >= x && px <= x + 1 && py >= y && py <= y + 1; };
    const visit = (z: number, x: number, y: number) => {
        const n = 2 ** z, m = f.m, z0 = f.horizon;
        // Sample points of the tile (5 x 5, and the pole for a tile at the edge of the world). A tile is in view when one
        // of them is on the near side of the horizon and on the screen, or when it has a place under the screen. In a
        // wide or a tall view all sample points can miss the screen: then a side of the tile crosses its edge (#5265).
        // The tile is also left out when all of a hull around it is more than 60 pixels outside one edge of the view (#1922),
        // so that a label of a tile at the edge can still reach the screen. The hull has the sample points and a row 1/16 of
        // a tile past the edge toward the equator (where the parallel bows out of the hull), at the lowest ground of 3D
        // terrain, and these points at the highest ground, lifted above the bulge of the sphere between them.
        // (One pass over a list that all calls share: a frame visits a few hundred tiles, and an array for each point made most of its garbage, #6014.)
        const lifts = [lo / EARTH, (1 + hi / EARTH) / Math.cos(PI / 2 ** (z + 1)) - 1];
        let c = 0, inView = seen.some(p => has(x, y, n, p)), out4 = z > 1 ? 15 : 0;
        const put = (a: number, b: number, d: number) => { PTS[c++] = a; PTS[c++] = b; PTS[c++] = d; };
        const at = (mx: number, my: number) => { const a = (mx - 0.5) * 2 * PI, e = Math.exp(PI - my * 2 * PI), q = 2 * e / (e * e + 1); put(Math.sin(a) * q, (e * e - 1) / (e * e + 1), Math.cos(a) * q); };
        for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) at((x + i / 4) / n, (y + j / 4) / n);
        if (y === 0) put(0, 1, 0);
        if (y === n - 1) put(0, -1, 0);
        const count = c;
        for (let i = 0; i <= 4; i++) at((x + i / 4) / n, (y < n / 2 ? y + 1 + 1 / 16 : y - 1 / 16) / n);
        for (let i = 0; i < c && (out4 || !inView && i < count); i += 3) {
            const px = PTS[i], py = PTS[i + 1], pz = PTS[i + 2];
            if (!inView && i < count && px * z0[0] + py * z0[1] + pz * z0[2] + z0[3] >= -1e-3) for (const h of heights) {
                const k = 1 + h / EARTH, a = px * k, b = py * k, d = pz * k, w = m[3] * a + m[7] * b + m[11] * d + m[15];
                if (w > 1e-6 && Math.abs((m[0] * a + m[4] * b + m[8] * d + m[12]) / w) <= 1 + margin && Math.abs((m[1] * a + m[5] * b + m[9] * d + m[13]) / w) <= 1 + margin) inView = true;
            }
            // (`out4` has a bit for each edge of the view that all points so far are outside of.)
            if (out4) for (const l of lifts) {
                const k = 1 + l, a = px * k, b = py * k, d = pz * k, w = m[3] * a + m[7] * b + m[11] * d + m[15], cx = m[0] * a + m[4] * b + m[8] * d + m[12], cy = m[1] * a + m[5] * b + m[9] * d + m[13];
                out4 &= (-cx > w * edge[0] ? 1 : 0) | (-cy > w * edge[1] ? 2 : 0) | (cx > w * edge[0] ? 4 : 0) | (cy > w * edge[1] ? 8 : 0);
            }
        }
        if (out4 || !inView && !crosses(x, y, n)) return;
        // (To the ground at the height near the center, not to the center, which can have a height of its own: at 3,000 m a camera at zoom 18 is much closer to it than to the sea, and
        // the tiles were several levels too low, #5301.)
        const [near, later] = cams.map(([cam, under]) => {
            const ux = under[0] - Math.floor(under[0] - x / n + 0.5 - 0.5 / n);
            c = count; at(clamp(ux, x / n, (x + 1) / n), clamp(under[1], y / n, (y + 1) / n));
            let least = Infinity;
            for (let i = 0; i < c; i += 3) { const a = PTS[i] * up - cam[0], b = PTS[i + 1] * up - cam[1], d = PTS[i + 2] * up - cam[2]; least = Math.min(least, a * a + b * b + d * d); }
            return Math.sqrt(least);
        });
        if (near > far) return;
        // A tile far from the latitude of the center has other pixels on the sphere: Mercator tiles get smaller toward
        // the poles, by the cosine of the latitude (the point 12 is the middle of the tile).
        const cos = Math.max(1e-3, Math.sqrt(1 - PTS[37] ** 2)) / Math.cos(Math.min(Math.abs(tr.lat), 85.051129) * RAD);
        const wantAt = (near: number) => exact + Math.log2(unit / Math.max(near, 1e-9) * cos), want = Math.max(wantAt(near), later === undefined ? -Infinity : Math.min(exact, 4, later > past ? 4 : wantAt(later))), wanted = Math.min(maxzoom, level(want));
        if (z >= maxzoom || z >= wanted) { if (z >= minzoom) out.push({z, x, y, w: 0, key: `${z}/${x}/${y}`, near, want}); return; }
        for (let i = 0; i < 4; i++) visit(z + 1, x * 2 + (i & 1), y * 2 + (i >> 1));
    };
    visit(0, 0, 0);
    // A view that needs more than `cap` tiles takes lower levels, the lower the farther a tile is from the camera, so that
    // the ground at the horizon keeps its tiles (#5266). (Three times the tiles of a flat view, as in the rule of MapLibre GL JS.)
    // The tiles come nearest first, and one does not take a level at which it contains a nearer one: so the ground at the camera keeps its level (#5791).
    const all = out.sort((a, b) => a.near - b.near);
    for (let k = 0.25; out.length > cap && k < 20; k *= 1.4) {
        // (A number for each tile, and an end as soon as there are too many: this runs in each frame of a pan. `above` has the tiles that contain one of `kept`.)
        const kept = new Set<number>(), above = new Set<number>();
        out = [];
        for (const t of all) {
            const at = (z: number) => 4 ** z + (t.y >> t.z - z) * 2 ** z + (t.x >> t.z - z);
            let z = clamp(level(t.want - k * Math.max(0, exact - t.want) - Math.max(0, k - 2)), Math.min(minzoom, t.z), t.z), d;
            while (z < t.z && above.has(at(z))) z++;
            for (d = z; d >= 0 && !kept.has(at(d)) && !above.has(at(d));) d--;
            if (d >= 0 && kept.has(at(d))) continue; // (It is in a tile that is kept.)
            kept.add(at(z));
            for (d = z - 1; d >= 0 && !above.has(at(d)); d--) above.add(at(d));
            const x = t.x >> t.z - z, y = t.y >> t.z - z;
            if (out.push({...t, z, x, y, key: `${z}/${x}/${y}`}) > cap) break;
        }
    }
    // The zoom whose layers a tile has (`TileID.at`): that of the map, and from level 5 the zoom that MapLibre GL JS wants there, which
    // falls with the distance from the camera (the distances on the flat map, with a turn around the world).
    const cam = tr.cameraPosition(), d = tr.cameraDistance / tr.worldSize, zoomAt = level(exact) > 4 ? lodZoom([9.314, 3], tr.zoom, d * Math.cos(tr.pitch * RAD), d, tr.fov) : null;
    const shownAt = (t: TileID) => {
        const n = 2 ** t.z, away = (v: number, c: number) => Math.max(0, Math.abs(v) - c), dx = cam[0] - (t.x + 0.5) / n;
        return zoomAt ? Math.min(tr.zoom, zoomAt(Math.max(away(dx - Math.round(dx), 0.5 / n), away(cam[1] - (t.y + 0.5) / n, 0.5 / n)))) : tr.zoom;
    };
    // (In the change to Mercator a tile is on the copy of the world nearest to the center, because the shader mixes in its
    // place on the flat map: next to the antimeridian the tiles of the other side were a world away, #5306.)
    const copy = (t: TileID) => tr.globeness < 1 ? Math.round(tr.mx - (t.x + 0.5) / 2 ** t.z) : 0;
    return out.slice(0, cap).map(({near: _, want: __, ...t}) => ({...t, w: copy(t), at: shownAt(t)}));
}

/**
 * The tiles of the view that `globeMesh` is drawn on for the background and the depth of the sphere. A flat cell lies under
 * the sphere, and the GPU interpolates the side of the horizon (z in `mixClip`), which is not linear, over it: with
 * tiles of zoom 5 at zoom 16 and a high pitch that cut most of the ground (#5223). One level more puts a
 * cell a quarter as deep, and one zoom of the map doubles the depth in pixels, so with half a level for each zoom a cell
 * near the camera stays about 0.05 pixels deep.
 */
export const gridTiles = (tr: Transform) => tr.tileCover!(0, Math.max(5, Math.ceil(tr.zoom / 2) + 2), TILE_SIZE);

/** The programs that have a variant for the globe (see `linkGlobe` in gl.ts). */
export const GLOBE_PROGRAMS = new Set(['grid', 'sphere', 'fog', 'fill', 'pattern', 'patternOne', 'edge', 'line', 'lineStep', 'linePattern', 'circle', 'heat', 'raster', 'hillshade', 'color-relief', 'icon', 'extrusion', 'extrusionPattern', 'extrusionWalls', 'extrusionAo', 'extrusionPatternAo', 'extrusionWallsAo', 'terrain']);

/** The position of a tile in Mercator units, for the shader: x and y of its corner and the size of a tile unit. */
export const tileMerc = (id: TileID): [number, number, number, number] => {
    const n = 2 ** id.z;
    return [id.x / n, id.y / n, 1 / n / EXTENT, 1 / n / EXTENT];
};

/**
 * The globe (#463): the variant of a map-space program that is compiled with `#define GLOBE` puts tile units on the
 * unit sphere (u_tileMerc: the corner of the tile in Mercator units and the size of a tile unit), takes them to clip
 * space with u_globe, and mixes that with the Mercator position of u_matrix by u_globeness (between zoom 11 and 12).
 * z becomes the side of the plane of the horizon (u_horizon), so that the GPU clips away the far side of the globe.
 * The y values -32768 and 32767 are the poles (see subdivide.ts). The method follows MapLibre GL JS (BSD-3-Clause).
 * Without `GLOBE` the programs are exactly those of a Mercator map. The text is here, in the part of the globe that
 * loads on demand, and the renderer puts it in the place of `GLOBE_GLSL` in `VS_COMMON` (gl.ts) when it links a program
 * for the globe.
 */
export const GLOBE_GLSL: string = `#define SPHERE
uniform mat4 u_globe; uniform vec4 u_horizon; uniform float u_globeness; uniform vec4 u_tileMerc; uniform float u_cosLat; uniform vec4 u_globeAt; uniform vec4 u_globeCenter;
const float GLOBE_PI = 3.141592653589793;
bool isPole(vec2 t) { return t.y < -32767.5 || t.y > 32766.5; }
// A pole vertex on the border of its tile (for the clip test, and for the Mercator position in the change to the globe).
vec2 unpole(vec2 t) { return vec2(t.x, t.y < -32767.5 ? 0.0 : t.y > 32766.5 ? ${EXTENT}.0 : t.y); }
// sin(x) for k = -1 and sinh(x) for k = 1, precise for a small x too: the functions of a GPU need not be (#3455, #5219).
float sinOf(float x, float k) {
  if (abs(x) >= 0.5) return k < 0.0 ? sin(x) : sinh(x);
  float q = k * x * x;
  return x * (1.0 + q / 6.0 * (1.0 + q / 20.0 * (1.0 + q / 42.0 * (1.0 + q / 72.0))));
}
float tanOf(float x) { float s = sinOf(x, -1.0); return abs(x) >= 0.5 ? tan(x) : s / sqrt(1.0 - s * s); }
// The Mercator latitude in radians from that of the map center. The cosine of the latitude is 1 / cosh of the Mercator latitude.
float mercFrom(vec2 t) { return -2.0 * GLOBE_PI * (u_tileMerc.y + u_tileMerc.w * t.y); }
// The point t of the tile on the unit sphere, from the map center (u_globeCenter: see \`local\` of GlobeFrame). Each term
// is a product with a small factor near the center, not a difference of two numbers near 1, so that its error is a share
// of the distance from the center.
vec3 toOffset(vec2 t) {
  if (isPole(t)) return vec3(0.0, t.y < 0.0 ? 1.0 : -1.0, 0.0) - u_globeCenter.xyz;
  // (s is sinh(b/2) and q is sinh(b)/2 for the change b of the Mercator latitude, and d is half the change of the longitude.
  // The addition theorems give the rest: 3D terrain calls this for each vertex, and more functions make its frames slow.)
  float s = sinOf(0.5 * mercFrom(t), 1.0), r = sqrt(1.0 + s * s), q = s * r, y = u_globeCenter.y;
  float c = u_globeCenter.w / (1.0 + 2.0 * (s * s + y * q)), d = (u_tileMerc.x + u_tileMerc.z * t.x) * GLOBE_PI, h = sinOf(d, -1.0);
  // (c is the cosine of the latitude, e the change to the east, n the change toward the axis of the globe: that of c, and that of cos(2d).)
  float e = 2.0 * h * cos(d) * c, n = -2.0 * c * (s * (y * r + s) + h * h);
  return vec3(u_globeAt.x * n + u_globeAt.y * e, 2.0 * c * u_globeCenter.w * q, u_globeAt.y * n - u_globeAt.x * e);
}
vec3 toSphere(vec2 t) { return u_globeCenter.xyz + toOffset(t); }
// The offset o at the height h in meters.
vec3 lifted(vec3 o, float h) { return o + (u_globeCenter.xyz + o) * (h / 6371008.8); }
// f is the Mercator position in clip space, s the point on the sphere from the map center (toOffset).
vec4 mixClip(vec4 f, vec3 s, bool pole) {
  vec4 g = u_globe * vec4(s, 1.0);
  float side = dot(s, u_horizon.xyz) + u_horizon.w;
  // The GPU cuts the ground past the horizon where z > w. w minus a share of \`side\` is linear in the position, so the cut
  // is right in a large triangle that goes behind the camera too: with a product of \`side\` and w, as below, such a triangle
  // of a \`fill\` lost the ground near the camera from zoom 19 at a pitch. The share is a tenth of the near plane of the
  // buildings, so that the ground below the camera and a high point (whose \`side\` is above 1) stay behind the near plane.
  if (u_globeness >= 1.0) { g.z = g.w - 0.1 * u_globeAt.w * side; return g; }
  // (In the change to Mercator, the formula of globeComputeClippingZ of MapLibre GL JS.)
  g.z = (1.0 - min(side, 0.5)) * g.w;
  vec4 r = vec4(mix(f.xy, g.xy, u_globeness), mix(0.0, g.z, clamp((u_globeness - 0.2) / 0.8, 0.0, 1.0)), mix(f.w, g.w, u_globeness));
  // The caps at the poles show only in the last 2 percent of the change to the globe.
  if (pole && u_globeness < 0.98) r.z = 2.0 * r.w;
  return r;
}
vec4 toClip3(vec2 t, float h) {
  return mixClip(u_matrix * vec4(isPole(t) ? vec2(t.x, t.y < 0.0 ? 0.0 : ${EXTENT}.0) : t, h, 1.0), lifted(toOffset(t), h), isPole(t));
}
vec4 toClip(vec2 t) { return toClip3(t, 0.0); }
// The point t moved by o tile units in the plane that touches the sphere at t, as a circle with circle-pitch-alignment
// 'map' is drawn (MapLibre's globeRotateVector): the offset is an angle, the same at every latitude, and the quad
// lies flat on the sphere, so that it is foreshortened toward the edge of the globe.
vec4 toClipTurn(vec2 t, vec2 o, float h) {
  vec3 v = toSphere(t), r = normalize(vec3(v.z, 0.0, -v.x)), d = normalize(cross(r, v));
  vec2 a = o * u_tileMerc.zw * 2.0 * GLOBE_PI * u_cosLat;
  // (The step from v to normalize(v + s), without the difference of two numbers near 1.)
  vec3 s = r * tanOf(a.x) + d * tanOf(a.y); float q = dot(s, s), l = sqrt(1.0 + q);
  return mixClip(u_matrix * vec4(t + o, h, 1.0), lifted(toOffset(t) + (s - v * q / (1.0 + l)) / l, h), false);
}
// Buildings get a depth, so that their walls and roofs hide each other (MapLibre's projectTileFor3D). u_globe gives
// every point the same depth; here the depth grows with the distance w (in pixels) as in a projection with no far
// plane, whose near plane comes from \`near\` of GlobeFrame. The far side of the globe is hidden by horizonSide3: it is
// below zero for a point that the sphere hides.
vec3 lastOffset;
vec4 toClip3D(vec2 t, float h) {
  vec4 g = u_globe * vec4(lifted(lastOffset = toOffset(t), h), 1.0);
  g.z = g.w - u_globeAt.w;
  if (u_globeness >= 1.0) return g;
  // (The same depth in the change to Mercator, not a mix with that of u_matrix: a '3d' custom layer gets it from nearZ and farZ, #5391.)
  vec4 r = mix(u_matrix * vec4(unpole(t), h, 1.0), g, u_globeness);
  r.z = r.w - u_globeAt.w;
  // The cap of 3D terrain at a pole shows only in the last 2 percent of the change to the globe, as in mixClip.
  if (isPole(t) && u_globeness < 0.98) r.z = 2.0 * r.w;
  return r;
}
float horizonSide(vec2 t) { return dot(toOffset(t), u_horizon.xyz) + u_horizon.w; }
// The same for the point of the last toClip3D, which 3D terrain needs too.
#define horizonSideLast(t) (dot(lastOffset, u_horizon.xyz) + u_horizon.w)
// The same for the point h meters above t, which the sphere hides when it is behind the plane of the horizon and inside
// the cone of the lines from the camera that touch the sphere: a roof can stand above the horizon while its ground is
// behind it (MapLibre GL JS clips no buildings at the horizon). The camera is n / -w.
float horizonSide3(vec2 t, float h) {
  float k = length(u_horizon.xyz); vec3 n = u_horizon.xyz / k, c = u_globeCenter.xyz, p = lifted(toOffset(t), h); float a = u_horizon.w / k, w = a - dot(c, n);
  return max(dot(p, n) + a, sqrt(1.0 - w * w) + dot(normalize(p + (c + n / w)), n));
}
// A tile unit is shorter toward the poles on the sphere: lines are made wider by as much (MapLibre's projectLineThickness).
float lineScale(vec2 t, vec2 dir) { return mix(1.0, cosh(u_globeAt.z + mercFrom(t)) * u_cosLat, u_globeness); }
bool shown(vec4 c) { return c.z <= c.w; }
`;

// The atmosphere on the globe: a port of atmosphere.fragment.glsl of MapLibre GL JS (BSD-3-Clause), which follows
// glsl-atmosphere (Rayleigh and Mie scattering, 5 steps along the ray and 3 toward the sun). u_rays gives the ray
// of a screen pixel in the space of the unit sphere, u_cam is the camera and u_sun the direction to the sun there.
// The globe is scaled to the radius of the earth. u_halo is the blend and the device pixels per pixel. The alpha is at
// least the brightest channel, so that the color stays a premultiplied one (MapLibre GL JS 6.23).
export const HALO: [string, string] = [`layout(location=0) in vec2 a_pos; void main() { gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); }`, `
uniform mat3 u_rays; uniform vec3 u_cam; uniform vec3 u_sun; uniform vec2 u_halo; uniform vec2 u_view; out vec4 o;
const float RP = 6371e3, RA = 6471e3, HR = 8e3, HM = 1.2e3, KM = 21e-6, G = 0.758;
const vec3 KR = vec3(5.5e-6, 13.0e-6, 22.4e-6);
vec2 rsi(vec3 r0, vec3 rd, float sr) {
  float b = 2.0 * dot(rd, r0), d = b * b - 4.0 * (dot(r0, r0) - sr * sr);
  return d < 0.0 ? vec2(1e5, -1e5) : vec2(-b - sqrt(d), -b + sqrt(d)) / 2.0;
}
void main() {
  vec3 r = normalize(u_rays * vec3(gl_FragCoord.x / u_halo.y, u_view.y - gl_FragCoord.y / u_halo.y, 1.0)), r0 = u_cam * RP, s = normalize(u_sun);
  vec2 p = rsi(r0, r, RA);
  vec4 c = vec4(0.0, 0.0, 0.0, 1.0);
  if (p.x <= p.y) {
    p.x = max(p.x, 0.0);
    vec2 p2 = rsi(r0, r, RP);
    if (p2.x <= p2.y && p2.x > 0.0) p.y = min(p.y, p2.x);
    float st = (p.y - p.x) / 5.0, t = p.x + st * 0.5, odR = 0.0, odM = 0.0, mu = dot(r, s), gg = G * G;
    vec3 tR = vec3(0.0), tM = vec3(0.0);
    for (int i = 0; i < 5; i++) {
      vec3 q = r0 + r * t;
      float h = length(q) - RP, dR = exp(-h / HR) * st, dM = exp(-h / HM) * st, js = rsi(q, s, RA).y / 3.0, jt = js * 0.5, jR = 0.0, jM = 0.0;
      odR += dR; odM += dM;
      for (int j = 0; j < 3; j++) { float jh = length(q + s * jt) - RP; jR += exp(-jh / HR) * js; jM += exp(-jh / HM) * js; jt += js; }
      vec3 at = exp(-(KM * (odM + jM) + KR * (odR + jR)));
      tR += dR * at; tM += dM * at; t += st;
    }
    float pR = 3.0 / (16.0 * 3.141593) * (1.0 + mu * mu), pM = 3.0 / (8.0 * 3.141593) * ((1.0 - gg) * (mu * mu + 1.0)) / (pow(1.0 + gg - 2.0 * mu * G, 1.5) * (2.0 + gg));
    c = vec4(22.0 * (pR * KR * tR + pM * KM * tM), exp(-(length(KR) * length(tR) + KM * length(tM))));
  }
  c.rgb = 1.0 - exp(-c.rgb);
  c = pow(c, vec4(1.0 / 2.2));
  o = vec4(c.rgb, max(1.0 - c.a, max(c.r, max(c.g, c.b)))) * u_halo.x;
}`];

/**
 * The direction to the sun for `HALO`, in the space of the unit sphere with the rays of the screen (`rays`; the ray
 * through x, y is A x + B y + C). `az` and `polar` are those of the light in degrees, and `onMap` is true for a light
 * with the anchor `map`.
 */
export function haloSun(tr: Transform, rays: number[], az: number, polar: number, onMap: boolean): number[] {
    const a = (az + 90) * PI / 180, p = polar * PI / 180, R = PI / 180;
    // The sun in view space (x right, y up, z toward the camera), as MapLibre's getSunPos.
    const sun = [-Math.cos(a) * Math.sin(p), -Math.sin(a) * Math.sin(p), -Math.cos(p)];
    const turn = (i: number, j: number, t: number) => { const c = Math.cos(t), n = Math.sin(t), u = sun[i], w = sun[j]; sun[i] = c * u - n * w; sun[j] = n * u + c * w; };
    if (onMap) { turn(2, 0, -tr.lng * R); turn(1, 2, tr.lat * R); turn(0, 1, tr.bearing * R); turn(1, 2, -tr.pitch * R); turn(0, 1, tr.roll * R); }
    const r = rays, d = tr.cameraDistance, ax = [0, 1, 2].map(i => r[i] * d), ay = [0, 1, 2].map(i => -r[3 + i] * d), az2 = [0, 1, 2].map(i => -r[6 + i] - tr.cx * r[i] - tr.cy * r[3 + i]);
    return [0, 1, 2].map(i => ax[i] * sun[0] + ay[i] * sun[1] + az2[i] * sun[2]);
}

/**
 * The grid that raster, hillshade and background tiles are drawn on with the globe, in tile units: 32 cells a side,
 * and a row of triangles to each pole (y -32768 and 32767). The indices of the inner cells come first (`main`). Then
 * come the triangles at the border, `side` indices for each side (north, east, south, west) and each `SEAM` (0 to 5),
 * all four sides of seam 0 first. The triangles of the rows to the poles come last, `pole` indices each.
 *
 * A tile next to a tile of a lower zoom takes the triangles of that side with the seam d: its points on the border
 * move to every 2^d-th point, so that they are the points of the larger tile. Without that, the edge of the larger tile
 * passes between the points of the smaller one, a little away from them on the sphere, and the page shows through
 * the gap (T-junctions, #2558).
 */
export function globeMesh(gl: WebGL2RenderingContext): {vao: WebGLVertexArrayObject; main: number; side: number; pole: number} {
    const N = 32, pos: number[] = [], idx: number[] = [], tris: number[][][][] = [[], [], [], [], []];
    for (let y = -1; y <= N + 1; y++) for (let x = 0; x <= N; x++) pos.push(x * EXTENT / N, y < 0 ? -32768 : y > N ? 32767 : y * EXTENT / N);
    // The side of the border (1 to 4: north, east, south, west) that a point is on, or 0 (inside, or a corner).
    const sideOf = ([x, y]: number[]) => x > 0 && x < N ? (y === 0 ? 1 : y === N ? 3 : 0) : y > 0 && y < N ? (x === N ? 2 : 4) : 0;
    const at = ([x, y]: number[]) => (y + 1) * (N + 1) + x;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const a = [x, y], b = [x + 1, y], c = [x, y + 1], e = [x + 1, y + 1];
        // (The cells at the corners of the north west and the south east are cut on the other diagonal, so that each
        // triangle has the points of one side at most.)
        for (const t of x === y && (x === 0 || x === N - 1) ? [[a, b, e], [a, e, c]] : [[a, b, c], [b, e, c]]) tris[Math.max(...t.map(sideOf))].push(t);
    }
    for (const t of tris[0]) idx.push(...t.map(at));
    const main = idx.length;
    for (let d = 0; d <= SEAM; d++) for (let s = 1; s <= 4; s++) for (const t of tris[s]) idx.push(...t.map(p => at(sideOf(p) !== s ? p : s & 1 ? [p[0] >> d << d, p[1]] : [p[0], p[1] >> d << d])));
    const quad = (y: number) => { for (let x = 0; x < N; x++) { const i = y * (N + 1) + x; idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); } };
    // Each row to a pole also reaches 8 tile units past the two sides of the tile (a thin triangle on each side), so that
    // it overlaps the row of the tile next to it, as the borders of MapLibre GL JS do (64 units there, with a stencil).
    // The long thin triangles of two tiles that meet at a pole above the view leave holes between them otherwise (#2664;
    // 1 unit still left some, 2 left none). These two triangles are the last 6 indices of each row, and the renderer
    // draws them only for an opaque layer, because a semi-transparent one would be drawn twice there (drawGrid in gl.ts).
    const v = pos.length / 2, o = 8;
    pos.push(-o, 0, EXTENT + o, 0, -o, EXTENT, EXTENT + o, EXTENT);
    quad(0); idx.push(at([0, -1]), at([0, 0]), v, at([N, -1]), v + 1, at([N, 0]));
    quad(N + 1); idx.push(v + 2, at([0, N]), at([0, N + 1]), at([N, N]), v + 3, at([N, N + 1]));
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return {vao, main, side: tris[1].length * 3, pole: N * 6 + 6};
}

/** The highest seam of `globeMesh`: the grid has 32 = 2^5 cells a side. A neighbor more levels lower is rare. */
export const SEAM = 5;

/**
 * The seam of each side of a tile (north, east, south, west) for `globeMesh`: the number of levels by which the tile
 * across that side is lower, when one of `keys` (`z/x/y`) is that tile, and 0 otherwise. A tile that also contains
 * this one (a parent that stands in below it) is not a neighbor.
 */
export function seams({z, x, y}: TileID, keys: Set<string>): number[] {
    const n = 2 ** z;
    return [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => {
        const nx = (x + dx + n) % n, ny = y + dy;
        for (let k = 1; k <= Math.min(z, SEAM) && ny >= 0 && ny < n; k++) {
            if (nx >> k === x >> k && ny >> k === y >> k) break;
            if (keys.has(`${z - k}/${nx >> k}/${ny >> k}`)) return k;
        }
        return 0;
    });
}

/**
 * While a switch to the globe waits: asks for the tiles that the globe will draw, with the cut, and starts the link of
 * the globe variants of the programs. The map switches when the tiles are there (or after a second, so that a slow or
 * failed tile does not keep the map flat) and the programs have linked (or after 4 seconds). Returns whether the map
 * has switched. It runs as a method of the engine (src/engine/engine.ts), as the functions of the queries do
 * (src/engine/engine-query.ts): the engine calls it once this part has loaded (#2596).
 */
export function holdGlobe(this: any, wanted: Set<string>, frameNo: number) {
    const wait = this.globeWait!, tr = this.tr;
    if (!tr.globe) return false;
    this.renderer.linkGlobe(tr.globe);
    const g = Object.assign(new tr.constructor(), tr, {globeStops: wait.stops});
    let ready = true;
    for (const source in this.style.sources) {
        const src = this.style.sources[source];
        // (Only the tiles of geometry are cut; and only those of the layers that the globe draws at this zoom.)
        if (!this.sourceSigs.get(source)?.[1] || !this.layers.some((l: {source?: string; visible?: boolean; minzoom: number; maxzoom: number}) => l.source === source && l.visible && g.zoom >= l.minzoom && g.zoom < l.maxzoom)) continue;
        for (const id of g.tileCover(src.minzoom, src.maxzoom, src.tileSize, false)) {
            const key = source + '|' + id.key;
            wanted.add(key);
            const t = this.retried(source, id, key);
            if (!t) { this.request(source, id, key); ready = false; continue; }
            if (t.state === 'ok') { t.used = frameNo; this.refresh(source, id, key, t); }
            if (t.state === 'loading' || t.rebuilding || t.stale && t.state === 'ok') ready = false;
        }
    }
    // The first frame of the globe would wait for the links on this thread, so the map waits for them longer than for
    // the tiles: in Safari on an iPhone 12 mini they took 400 to 900 ms, and the frame that started them waited about
    // 300 ms (#3861). (A program that links has no event: a frame comes again to ask.)
    const t = performance.now() - wait.since;
    if (!this.renderer.globeLinked() && t < 4000) return this.repaint(), false;
    if (!ready && t < 1000) return false;
    tr.globeStops = wait.stops;
    this.globeWait = null;
    this.invalidate();
    return true;
}

/**
 * The atmosphere around the globe, as MapLibre GL JS's drawAtmosphere draws it: only for a style with a `sky`. The
 * engine draws it under the labels and the icons (#4097), where MapLibre GL JS draws it over all layers. The blend is
 * atmosphere-blend times the change to the globe, and it fades out as the camera comes within ten heights of the
 * atmosphere (100 km) of the ground. The sun comes from the position of `light`: with the anchor `map` it stays over
 * one place of the globe, with `viewport` (the default) it turns with the view. The renderer passes the functions that
 * read these from the style (`HALO_STYLE` of gl.ts). The light is blended with `screen`, as in MapLibre GL JS since 6.23.
 */
export function drawHalo(this: any, s: Scene, {skyValues}: HaloStyle) {
    const g = s.globe, tr = s.tr;
    if (!g || !s.sky) return;
    const v = skyValues(s.sky, tr.zoom, tr.pitch), h = 100 / 6371, x = clamp((Math.hypot(...g.cam) - 1 - h) / (9 * h), 0, 1);
    const blend = v.atmosphere * g.t * x * x * (3 - 2 * x), gl = this.gl;
    if (!(blend > 0)) return;
    const [, az, polar] = s.light.position.eval(tr.zoom) as number[];
    const sun = haloSun(tr, g.rays, az, polar, s.light.anchor.eval(tr.zoom) === 'map'), u = this.use('halo', tr);
    gl.uniformMatrix3fv(u.u_rays, false, g.rays);
    gl.uniform3fv(u.u_cam, g.cam);
    gl.uniform3fv(u.u_sun, sun);
    gl.uniform2f(u.u_halo, blend, this.canvas.height / tr.height);
    gl.bindVertexArray(this.quad);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

/**
 * Draws a tile on the grid of the globe, with the rows to the poles for a tile at the edge of the world. An image
 * source (`poles` false) ends at its corners, as in MapLibre GL JS: a row to the pole would stretch its edge there.
 * `keys` (`z/x/y`) are the tiles of the layer: a side next to a lower one of them meets its points (`seams` in globe.ts).
 * `overlap` draws the triangles of the rows to the poles past the sides of the tile too (see globeMesh), only for an
 * opaque layer: a semi-transparent one would be drawn twice there.
 */
export function drawGrid(this: any, id: TileID, keys: Set<string>, poles = true, overlap = false) {
    const gl = this.gl, g = this.globeGrid(), n = 2 ** id.z, d = seams(id, keys), at = g.main + (SEAM + 1) * 4 * g.side;
    if (d.some(v => v)) {
        gl.drawElements(gl.TRIANGLES, g.main, gl.UNSIGNED_SHORT, 0);
        d.forEach((v, s) => gl.drawElements(gl.TRIANGLES, g.side, gl.UNSIGNED_SHORT, (g.main + (v * 4 + s) * g.side) * 2));
    } else gl.drawElements(gl.TRIANGLES, g.main + 4 * g.side, gl.UNSIGNED_SHORT, 0);
    if (!poles) return;
    const count = overlap ? g.pole : g.pole - 6;
    if (id.y === 0) gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, at * 2);
    if (id.y === n - 1) gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, (at + g.pole) * 2);
}

/** Draws the tiles of the sphere with the program of `u`. */
export function drawSphere(this: any, u: Uniforms, tr: EngineTransform, overlap = false) {
    const tiles = gridTiles(tr), keys = new Set(tiles.map(t => `${t.z}/${t.x}/${t.y}`));
    this.gl.bindVertexArray(this.globeGrid().vao);
    for (const id of tiles) { this.placeTile(u, id, tr.tileMatrix4(id)); drawGrid.call(this, id, keys, true, overlap); }
}

/**
 * Writes the depth of the sphere of the globe, as `_renderTilesDepthBuffer` of MapLibre GL JS does before the 3D
 * layers of a globe without 3D terrain, so that the sphere hides a '3d' custom layer behind it (#3955). It runs as a method of the renderer. The depth is
 * that of the buildings (toClip3D), which the custom layers get too (see `inputs` in custom-layers.ts).
 */
export function sphereDepth(this: any, tr: EngineTransform) {
    const gl = this.gl;
    const u = this.use('sphere', tr);
    // (50 m under the ground up to zoom 12, and less above: a layer that computes places on the ground in 32 bits, as those of deck.gl
    // do, is up to some meters off, and the sphere hid parts of it, #5391. The ground of MapLibre GL JS sinks more between its points.)
    this.set(u.u_sink, 50 * Math.min(1, 2 ** (12 - tr.zoom)));
    gl.colorMask(false, false, false, false);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    // (Pushed back, or the fog, whose depth is that of the true sphere, loses to these cells in flecks near the horizon. The base state turns it off.)
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 2);
    drawSphere.call(this, u, tr, true);
    gl.colorMask(true, true, true, true);
}

/**
 * The light of buildings at (lx, ly, lz) and the distance `r`, turned from east, south and up at the center of the map to
 * the axes of the sphere (MapLibre's transformLightDirection). Here x and y of the light and of the normals have the opposite
 * sign of MapLibre's (LIGHT_X, LIGHT_Y in gl.ts), and the shader turns them back. The light has the length 1 there: its
 * distance counts in Mercator only.
 */
export function lightGlobe(tr: Transform, lx: number, ly: number, lz: number, r: number): [number, number, number] {
    const sl = Math.sin(tr.lng * RAD), cl = Math.cos(tr.lng * RAD), sp = Math.sin(tr.lat * RAD), cp = Math.cos(tr.lat * RAD), len = Math.abs(r) || 1;
    return [(-lx * cl - ly * sl * sp + lz * sl * cp) / len, (ly * cp + lz * sp) / len, (lx * sl - ly * cl * sp + lz * cl * cp) / len];
}

/**
 * The path of the label `l` of a tile of the zoom `z`, divided as MapLibre GL JS divides the line of a symbol on the
 * globe (`subdivideVertexLine` with the granularity of lines of the globe, 512 cells across a tile of zoom 0 and half as
 * many for each further zoom level): a point is added where the line crosses a side of a cell. And the index of the
 * anchor in it. Text that `text-offset` moves follows the moved line, which bends at each point, so near a corner of
 * the line MapLibre GL JS places the glyphs along the moved pieces of the divided line (#4790). Kept on the label.
 */
export function globePath(l: LabelSrc, z: number): [number[], number] {
    if (l.globePath) return l.globePath;
    const path = l.path!, n = path.length / 2, cell = EXTENT / Math.max(Math.floor(512 / 2 ** z), 1), out = [path[0], path[1]];
    let index = 0;
    for (let i = 1; i < n; i++) {
        const x0 = path[i * 2 - 2], y0 = path[i * 2 - 1], x1 = path[i * 2], y1 = path[i * 2 + 1], at: number[][] = [];
        // (A point on a side of a cell has the coordinate of that side, as in MapLibre GL JS.)
        for (let g = Math.floor(Math.min(x0, x1) / cell) + 1; g * cell < Math.max(x0, x1); g++) { const t = (g * cell - x0) / (x1 - x0); at.push([t, g * cell, y0 + (y1 - y0) * t]); }
        for (let g = Math.floor(Math.min(y0, y1) / cell) + 1; g * cell < Math.max(y0, y1); g++) { const t = (g * cell - y0) / (y1 - y0); at.push([t, x0 + (x1 - x0) * t, g * cell]); }
        at.sort((a, b) => a[0] - b[0]);
        for (const [, x, y] of at) out.push(x, y);
        out.push(x1, y1);
        if (i === l.pathIndex) index = out.length / 2 - 1;
    }
    return l.globePath = [out, index];
}

/**
 * The center at the part `t` of a way on the globe, as MapLibre GL JS's `interpolateLngLatForGlobe`: the latitude
 * changes evenly, and the longitude at a speed of 1 / cos(latitude), so that the globe seems to turn evenly.
 */
export function globeWay([lng0, lat0, dLng, dLat]: number[], t: number): [number, number] {
    const a = clamp(lat0, -85.051129, 85.051129), b = clamp(lat0 + dLat, -85.051129, 85.051129), lat = clamp(lat0 + dLat * t, -90, 90);
    let part = t;
    if (Math.abs(b - a) > 1) {
        // (The integral of 1 / cos(x).)
        const sec = (x: number) => { const s = Math.sin(x / 2), c = Math.cos(x / 2); return Math.log(s + c) - Math.log(c - s); };
        const s0 = (Math.sign(a) !== Math.sign(b) ? -Math.abs(a) : Math.abs(a)) * Math.PI / 180, s1 = Math.abs(b) * Math.PI / 180;
        part = (sec(s0 + t * (s1 - s0)) - sec(s0)) / (sec(s1) - sec(s0));
    }
    return [((lng0 + dLng * part) % 360 + 540) % 360 - 180, lat];
}

/** The globe of a frame, for the renderer. (The shader of the globe takes points measured from the map center, that of a flat projection from the center of the plane.) */
export function scene(tr: Transform): NonNullable<Scene['globe']> {
    const f = tr.globe!.frame(tr), c = f.local ?? f;
    return {m: Float32Array.from(c.m), horizon: c.horizon, cam: f.cam, rays: tr.globe!.rays(tr), t: tr.globeness, cosLat: Math.cos(Math.min(Math.abs(tr.scaleLat()), 85.051129) * RAD), near: f.near, center: f.local};
}

/**
 * `EngineTransform.panned` on the globe: the center moves along the latitude and the meridian (as MapLibre's
 * computeGlobePanCenter does), so that a horizontal fling does not drift north or south.
 */
export function panBy(tr: Transform, sx: number, sy: number): [number, number] {
    // A flat projection moves by the pixels of the gesture, as a drag does: the place under (cx + sx, cy + sy) comes to the center (#2976).
    if (tr.flat) { const t = Object.assign(new (tr.constructor as typeof Transform)(), tr); tr.globe!.drag(t, tr.cx + sx, tr.cy + sy, tr.cx, tr.cy); return [t.lng, t.lat]; }
    [sx, sy] = tr.rolled(sx, sy, true);
    const a = -tr.bearing * RAD, east = Math.cos(a) * sx + Math.sin(a) * sy, south = -Math.sin(a) * sx + Math.cos(a) * sy;
    // Degrees per pixel at the center, and the speed of longitude: 1 / cos(latitude), or with the latitude capped at
    // 60° while the globe is small (zoom 3 at the equator and less), as MapLibre's computeGlobePanCenter does.
    const cos = (lat: number) => Math.cos(Math.min(Math.abs(lat), 85.051129) * RAD), perPx = 360 * cos(tr.lat) / tr.worldSize;
    const zoom0 = tr.zoom + Math.log2(cos(tr.lat)), t = clamp((7 - zoom0) / 4, 0, 1);
    const lngSpeed = 1 / cos(tr.lat) + (1 / cos(Math.min(Math.abs(tr.lat), 60)) - 1 / cos(tr.lat)) * t;
    return [tr.lng + east * perPx * lngSpeed, clamp(tr.lat - south * perPx, -90, 90)];
}

/** `land` at the place of the ground (`heightAt`) in the middle of the view. Returns false where there is none. */
export function landUnder(tr: Transform): boolean {
    const [lng, lat] = tr.unproject(tr.cx, tr.cy), [x, y] = tr.project(lng, lat);
    // (Where the view ray misses the globe, the place is one of the horizon: the center goes down to the ground under it.
    // In the mix with Mercator the place is up to about a pixel off.)
    if (!(Math.hypot(x - tr.cx, y - tr.cy) < 5)) return false;
    land(tr, lng, lat, tr.heightAt!(mercX(lng), mercY(lat)));
    return true;
}

/** The corners that `groundCorners` projects, in tile units. */
const CORNERS = new Float64Array(8);
/**
 * The corners of the icon of the placed label `p` on the ground of the globe, whose anchor is now at the distance
 * `depth`: x, y on the screen, w (the distance from the camera) and the side of the horizon times w, for the top left,
 * top right, bottom left and bottom right corner. As in MapLibre GL JS each corner goes through the sphere on its own,
 * and the horizon cuts the icon where the side is negative (#2297). The side times w is what MapLibre GL JS's clipping
 * puts into clip space (`globeComputeClippingZ`, with its limit of 0.5 radii), and it changes linearly along an edge
 * there, not on the screen: the cut is where it is 0 (#2575). Between placements the icon keeps its size on the ground (`flatSize`).
 * The engine passes the functions of placement.ts (`GROUND`), which this file does not import, as for `drawHalo`.
 */
export function groundCorners(tr: EngineTransform, p: Placed, depth: number, t: unknown[] | undefined, {translatedTile, liftOf, flatSize, groundBorder}: typeof GROUND): Float64Array {
    const i = p.icon!, m = i.merc!, n = 2 ** p.tile.z, ax = (p.tile.x + p.src.x / EXTENT) / n, ay = (p.tile.y + p.src.y / EXTENT) / n;
    // (As in MapLibre GL JS, `icon-translate` moves the anchor on the ground before the corners are projected: the icon
    // is at the anchor translated by `t`, the `icon-translate` of this frame, and takes the perspective there (#4653).)
    const tt = t ?? i.tt, q = tt ? translatedTile(tr, p.tile, p.src, tt) : null, tx = q ? (p.tile.x + q[0] / EXTENT) / n : ax, ty = q ? (p.tile.y + q[1] / EXTENT) / n : ay;
    // (An icon that moves with its text has no translate of its own, `i.tt`: `t` is that of the text then.)
    const di = q && i.tt && i.depth !== undefined ? tr.projectTile(p.tile, q[0], q[1], liftOf(tr, p.tile, p.src))[2] : depth, pi = i.tt && i.depth || p.depth;
    const k = i.fixedSize ? 1 : flatSize(tr, di) / flatSize(tr, pi), cx = tx + (m[0] - m[6]) * k, cy = ty + (m[1] - m[7]) * k, out = i.corners ??= new Float64Array(16);
    // (The corners take the height of the anchor, as the points of `groundFrame` do.)
    const h = liftOf(tr, p.tile, p.src) ?? tr.heightAt?.(ax, ay), hz = tr.globe!.frame(tr).horizon, side = tr.globe!.side;
    // (A plain icon has a border of one pixel of the image on each side, as in MapLibre GL JS: see `groundBorder`.)
    const [ex, ey] = groundBorder(i), w = i.w * (1 + 2 * ex), hh = i.h * (1 + 2 * ey);
    for (let c = 0; c < 4; c++) {
        const x = (c & 1 ? w : -w) / 2 * k, y = (c & 2 ? hh : -hh) / 2 * k;
        CORNERS[c * 2] = ((cx + x * m[2] + y * m[4]) * n - p.tile.x) * EXTENT; CORNERS[c * 2 + 1] = ((cy + x * m[3] + y * m[5]) * n - p.tile.y) * EXTENT;
    }
    if (tr.globeness === 1 && !tr.globe!.stretch) points(tr, p.tile, CORNERS, 4, out, h, hz);
    else for (let c = 0; c < 4; c++) {
        const x = CORNERS[c * 2], y = CORNERS[c * 2 + 1], [sx, sy, cw] = tr.projectTile(p.tile, x, y, h);
        out[c * 4] = sx; out[c * 4 + 1] = sy; out[c * 4 + 2] = cw; out[c * 4 + 3] = Math.min(side(tr, (p.tile.x + x / EXTENT) / n, (p.tile.y + y / EXTENT) / n, hz), 0.5) * cw;
    }
    return out;
}

/**
 * Puts the second order `q` of the ground at a point of a line (see `followLine`) into the frame of a glyph whose origin
 * is (oa, ob) pixels along and across the line from that point, where (gx, gy) and (hx, hy) are the steps of one pixel
 * along and across on the screen. Writes into `out` the move of the origin on the screen, the steps along and across at
 * the origin, and the second order in the pixels of the glyph (x², xy and y², each for x and y on the screen), as
 * `second` of gl.ts reads it. The x of a glyph that stands upright in a column (`col`) runs against the step across,
 * and its y runs along the step along.
 */
export function glyphSecond(q: Float64Array, oa: number, ob: number, gx: number, gy: number, hx: number, hy: number, col: boolean, out: Float64Array) {
    out[0] = q[0] * oa * oa + q[2] * oa * ob + q[4] * ob * ob; out[1] = q[1] * oa * oa + q[3] * oa * ob + q[5] * ob * ob;
    out[2] = gx + 2 * q[0] * oa + q[2] * ob; out[3] = gy + 2 * q[1] * oa + q[3] * ob;
    out[4] = hx + q[2] * oa + 2 * q[4] * ob; out[5] = hy + q[3] * oa + 2 * q[5] * ob;
    const a = col ? 4 : 0, c = col ? 0 : 4, t = col ? -1 : 1;
    out[6] = q[a]; out[7] = q[a + 1]; out[8] = t * q[2]; out[9] = t * q[3]; out[10] = q[c]; out[11] = q[c + 1];
}
