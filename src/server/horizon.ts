/**
 * The globe in the server render (#3216): the points of a ring of a tile on the screen of the globe, cut at the horizon.
 * The positions come from the globe of the map (`frame`, `sphere` and `side` of globe.ts, through `Transform.globe`), so
 * the server draws the same view as the map. The map hides the far side of the sphere with the depth buffer; the SVG has
 * none, so the server cuts each line at the horizon and closes each polygon along the circle of the horizon.
 */
import {EXTENT, mercY, clamp, type TileID, type Transform} from '../geo/geo.ts';
import {haloSun, rays} from '../geo/globe.ts';
import {compileProp} from '../style/expr.ts';
import type {Light} from '../style/style.ts';
import type {Sky} from '../style/resolve.ts';

const TAU = 2 * Math.PI, STEP = Math.PI / 36;
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The circle of the horizon of the globe of `tr`, in the space of the unit sphere, and the screen point of a point of that space. */
export function horizonOf(tr: Transform) {
    const g = tr.globe!, f = g.frame(tr), h = f.horizon, m = f.m, d = -h[3], r = Math.sqrt(Math.max(0, 1 - d * d));
    // (Two axes of the plane of the horizon: `u` across the normal, and `v` across both.)
    const a = Math.abs(h[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]], ul = Math.hypot(...u0);
    const u = u0.map(v => v / ul), v = [h[1] * u[2] - h[2] * u[1], h[2] * u[0] - h[0] * u[2], h[0] * u[1] - h[1] * u[0]];
    const screen = (p: number[]): [number, number] => {
        const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
        return [(x / w + 1) / 2 * tr.width, (1 - y / w) / 2 * tr.height];
    };
    /** The screen point of the horizon at the angle `t`. */
    const rim = (t: number) => screen([0, 1, 2].map(i => h[i] * d + r * (u[i] * Math.cos(t) + v[i] * Math.sin(t))));
    /** The angle of the point of the horizon nearest to the point `p` of the sphere. */
    const angle = (p: number[]) => Math.atan2(dot(p, v), dot(p, u));
    // The sense in which the angle turns on the screen: 1 where it turns as a ring with a positive area does (y down).
    const [p0, p1, p2] = [0, 2, 4].map(k => rim(k * Math.PI / 3));
    const sense = Math.sign((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])) || 1;
    return {h, rim, angle, sense, sphere: g.sphere, side: (mx: number, my: number) => g.side(tr, mx, my, h)};
}

/** The outline of the globe on the screen (the horizon), as points x, y. */
export function disc(tr: Transform): number[][] {
    const {rim} = horizonOf(tr), out: number[][] = [];
    for (let t = 0; t < TAU - 1e-9; t += STEP) out.push(rim(t));
    return out;
}

/**
 * The screen point and the distance (as `projectTile` gives them) of a point of the tile `id` (tile units), and 1 where the
 * horizon hides it: the screen point is then that of the point of the horizon nearest to it.
 */
export function onGlobe(tr: Transform, id: TileID, x: number, y: number, H = horizonOf(tr)): number[] {
    const n = 2 ** id.z, mx = (id.x + x / EXTENT) / n, my = (id.y + y / EXTENT) / n, p = tr.projectTile(id, x, y);
    return H.side(mx, my) < 0 ? [...H.rim(H.angle(H.sphere(mx, my))), p[2], 1] : [p[0], p[1], p[2], 0];
}

/**
 * The points of a ring of the tile `id` (tile units, `x, y` pairs) on the screen of the globe, times `Q`, cut at the
 * horizon. An open line falls into its pieces in front of the horizon. A closed ring keeps its parts in front of the
 * horizon and joins them along the horizon, in the sense in which the ring turns, so that the area inside it stays
 * inside. A ring that the horizon hides whole is the whole globe when the point under the camera is inside it.
 */
export function cutGlobe(tr: Transform, id: TileID, pts: number[], close: boolean, Q: number): number[][] {
    const H = horizonOf(tr), n = 2 ** id.z, m = pts.length / 2, out: number[][] = [];
    const merc = (i: number) => [(id.x + pts[i * 2] / EXTENT) / n, (id.y + pts[i * 2 + 1] / EXTENT) / n];
    const s = Array.from({length: m}, (_, i) => H.side(merc(i)[0], merc(i)[1]));
    const put = (piece: number[], p: number[]) => piece.push(p[0] * Q, p[1] * Q);
    const at = (i: number) => tr.projectTile(id, pts[i * 2], pts[i * 2 + 1]);
    // The point of the edge from i to j where it meets the horizon, in tile units.
    const cross = (i: number, j: number) => { const t = s[i] / (s[i] - s[j]); return [pts[i * 2] + (pts[j * 2] - pts[i * 2]) * t, pts[i * 2 + 1] + (pts[j * 2 + 1] - pts[i * 2 + 1]) * t]; };
    if (!close) {
        let piece: number[] = [];
        for (let i = 0; i < m; i++) {
            if (i && s[i] >= 0 !== s[i - 1] >= 0) { const [x, y] = cross(i - 1, i); put(piece, tr.projectTile(id, x, y)); }
            if (s[i] >= 0) put(piece, at(i));
            else if (piece.length) { out.push(piece); piece = []; }
        }
        if (piece.length) out.push(piece);
        return out;
    }
    const first = s.findIndex(v => v < 0);
    if (first < 0) return [Array.from({length: m}, (_, i) => at(i)).flatMap(p => [p[0] * Q, p[1] * Q])];
    // The sense of the ring (its area in tile units, y down) and the sense in which it goes along the horizon.
    let area = 0;
    for (let i = 0, j = m - 1; i < m; j = i++) area += pts[j * 2] * pts[i * 2 + 1] - pts[i * 2] * pts[j * 2 + 1];
    const dir = Math.sign(area) * H.sense || 1;
    const angleOf = (i: number, j: number) => { const [x, y] = cross(i, j), n2 = 2 ** id.z; return H.angle(H.sphere((id.x + x / EXTENT) / n2, (id.y + y / EXTENT) / n2)); };
    // The parts in front of the horizon, from where the ring comes over the horizon (`a`, an angle) to where it goes behind it (`b`).
    const parts: {p: number[]; a: number; b: number}[] = [];
    let cur: {p: number[]; a: number; b: number} | undefined;
    for (let k = 1; k <= m; k++) {
        const i = (first + k) % m, j = (first + k - 1) % m;
        if (s[i] >= 0 && s[j] < 0) { const a = angleOf(j, i); cur = {p: [], a, b: a}; put(cur.p, H.rim(a)); }
        if (s[i] >= 0) put(cur!.p, at(i));
        else if (s[j] >= 0 && cur) { cur.b = angleOf(j, i); put(cur.p, H.rim(cur.b)); parts.push(cur); cur = undefined; }
    }
    if (!parts.length) {
        // (The point under the camera, in units of this tile, inside the ring by the even-odd rule.)
        const h = H.h, px = ((Math.atan2(h[0], h[2]) / TAU + 0.5) * n - id.x) * EXTENT, py = (mercY(Math.asin(Math.max(-1, Math.min(1, h[1]))) * 180 / Math.PI) * n - id.y) * EXTENT;
        let inside = false;
        for (let i = 0, j = m - 1; i < m; j = i++) {
            const yi = pts[i * 2 + 1], yj = pts[j * 2 + 1];
            if (yi > py !== yj > py && px < pts[j * 2] + (pts[i * 2] - pts[j * 2]) * (py - yj) / (yi - yj)) inside = !inside;
        }
        return inside ? [disc(tr).flatMap(p => [p[0] * Q, p[1] * Q])] : [];
    }
    // Each part goes on, along the horizon in the sense of the ring, to the part that comes over the horizon next.
    const gap = (from: number, to: number) => (((to - from) * dir) % TAU + TAU) % TAU;
    const done = new Set<number>();
    for (let start = 0; start < parts.length; start++) {
        if (done.has(start)) continue;
        const ring: number[] = [];
        for (let k = start; !done.has(k);) {
            done.add(k);
            ring.push(...parts[k].p);
            const b = parts[k].b;
            let next = start, best = Infinity;
            parts.forEach((q, i) => { const g = gap(b, q.a); if ((!done.has(i) || i === start) && g < best) { best = g; next = i; } });
            for (let t = STEP; t < best; t += STEP) put(ring, H.rim(b + t * dir));
            k = next;
        }
        out.push(ring);
    }
    return out;
}

// The atmosphere of `HALO` in globe.ts (glsl-atmosphere, Rayleigh and Mie scattering), on the CPU.
const RP = 6371e3, RA = 6471e3, HR = 8e3, HM = 1.2e3, KM = 21e-6, G = 0.758, KR = [5.5e-6, 13.0e-6, 22.4e-6];
const rsi = (r0: number[], rd: number[], sr: number) => {
    const b = 2 * dot(rd, r0), d = b * b - 4 * (dot(r0, r0) - sr * sr);
    return d < 0 ? [1e5, -1e5] : [(-b - Math.sqrt(d)) / 2, (-b + Math.sqrt(d)) / 2];
};
/** The color of the atmosphere along the ray `r` from `r0` (meters) with the sun in the direction `s`: premultiplied r, g, b and alpha. */
function scatter(r: number[], r0: number[], s: number[]): number[] {
    const p = rsi(r0, r, RA);
    if (p[0] > p[1]) return [0, 0, 0, 0];
    p[0] = Math.max(p[0], 0);
    const p2 = rsi(r0, r, RP);
    if (p2[0] <= p2[1] && p2[0] > 0) p[1] = Math.min(p[1], p2[0]);
    const st = (p[1] - p[0]) / 5, mu = dot(r, s), gg = G * G, tR = [0, 0, 0], tM = [0, 0, 0];
    let t = p[0] + st / 2, odR = 0, odM = 0;
    for (let i = 0; i < 5; i++, t += st) {
        const q = r0.map((v, k) => v + r[k] * t), h = Math.hypot(...q) - RP, dR = Math.exp(-h / HR) * st, dM = Math.exp(-h / HM) * st, js = rsi(q, s, RA)[1] / 3;
        let jR = 0, jM = 0;
        odR += dR; odM += dM;
        for (let j = 0, jt = js / 2; j < 3; j++, jt += js) { const jh = Math.hypot(...q.map((v, k) => v + s[k] * jt)) - RP; jR += Math.exp(-jh / HR) * js; jM += Math.exp(-jh / HM) * js; }
        for (let k = 0; k < 3; k++) { const at = Math.exp(-(KM * (odM + jM) + KR[k] * (odR + jR))); tR[k] += dR * at; tM[k] += dM * at; }
    }
    const pR = 3 / (16 * Math.PI) * (1 + mu * mu), pM = 3 / (8 * Math.PI) * ((1 - gg) * (mu * mu + 1)) / ((1 + gg - 2 * mu * G) ** 1.5 * (2 + gg));
    const a = Math.exp(-(Math.hypot(...KR) * Math.hypot(...tR) + KM * Math.hypot(...tM))) ** (1 / 2.2);
    return [...[0, 1, 2].map(k => (1 - Math.exp(-22 * (pR * KR[k] * tR[k] + pM * KM * tM[k]))) ** (1 / 2.2)), 1 - a];
}

/**
 * The atmosphere around the globe, as `drawHalo` of globe.ts draws it over the map: only for a style with a `sky`, with
 * the blend of `atmosphere-blend`. The SVG has it as a radial gradient over the outline of the globe, whose colors are
 * those of the map at 8 directions from the middle of the globe, averaged, so the side of the sun is not lighter.
 * Returns the gradient for <defs> and the shape, or nothing.
 */
export function halo(tr: Transform, sky: Sky | undefined, light: Light | undefined, id: string): [string, string] | undefined {
    if (!sky || !tr.globeness) return;
    const f = tr.globe!.frame(tr), h = 100 / 6371, x = clamp((Math.hypot(...f.cam) - 1 - h) / (9 * h), 0, 1);
    // (The values of `skyValues` and `lightOnMap` of gl.ts, read here: an import of gl.ts brings about 7 KB of it into server.js.)
    const at = (v: unknown, kind: 'number' | 'string', def: unknown) => compileProp(v, kind, def).eval(tr.zoom) as any;
    const blend = at(sky['atmosphere-blend'], 'number', 0.8) * tr.globeness * x * x * (3 - 2 * x);
    if (!(blend > 0)) return;
    const [, az, polar] = at(light?.position, 'string', [1.15, 210, 30]) as number[], R = rays(tr), cam = f.cam.map(v => v * RP);
    const sun = haloSun(tr, R, az, polar, at(light?.anchor, 'string', 'viewport') === 'map'), sl = Math.hypot(...sun), s = sun.map(v => v / sl);
    const outline = disc(tr), xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = (Math.max(...xs) - cx) * 1.1, ry = (Math.max(...ys) - cy) * 1.1;
    let stops = '';
    for (const at of [0, 0.4, 0.6, 0.72, 0.8, 0.85, 0.88, 0.9, 0.91, 0.92, 0.93, 0.94, 0.96, 0.98, 1]) {
        const c = [0, 0, 0, 0];
        for (let k = 0; k < 8; k++) {
            const px = cx + rx * at * Math.cos(k * Math.PI / 4), py = cy + ry * at * Math.sin(k * Math.PI / 4), r = [0, 1, 2].map(i => R[i] * px + R[3 + i] * py + R[6 + i]), l = Math.hypot(...r);
            scatter(r.map(v => v / l), cam, s).forEach((v, i) => c[i] += v / 8);
        }
        const a = c[3] * blend, hex = '#' + [0, 1, 2].map(i => Math.round(Math.min(1, c[i] / Math.max(c[3], 1e-6)) * 255).toString(16).padStart(2, '0')).join('');
        stops += `<stop offset="${at}" stop-color="${hex}"${a < 0.999 ? ` stop-opacity="${+a.toFixed(3)}"` : ''}/>`;
    }
    return [`<radialGradient id="${id}">${stops}</radialGradient>`, `<ellipse cx="${+cx.toFixed(1)}" cy="${+cy.toFixed(1)}" rx="${+rx.toFixed(1)}" ry="${+ry.toFixed(1)}" fill="url(#${id})"/>`];
}
