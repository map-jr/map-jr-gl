/**
 * The globe in the server render (#3216): the points of a ring of a tile on the screen of the globe, cut at the horizon.
 * The positions come from the globe of the map (`frame`, `sphere` and `side` of globe.ts, through `Transform.globe`), so
 * the server draws the same view as the map. The map hides the far side of the sphere with the depth buffer; the SVG has
 * none, so the server cuts each line at the horizon and closes each polygon along the circle of the horizon.
 */
import {EXTENT, mercY, clamp, type TileID} from '../geo/geo.ts';
import {type EngineTransform as Transform} from '../geo/engine-transform.ts';
import {haloSun, rays} from '../geo/globe.ts';
import {compileProp} from '../style/expr.ts';
import type {Light} from '../style/style.ts';
import type {Sky} from '../style/resolve.ts';

const TAU = 2 * Math.PI, STEP = Math.PI / 36;
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The circle of the horizon of the globe of `tr`, in the space of the unit sphere. The points on the screen go through
 * clip space ([x, y, w], where w is the distance along the view in pixels), so that the parts behind the camera can be
 * cut at the near plane (`front`) before they are put on the screen: in a view with pitch the horizon can pass behind the camera.
 */
export function horizonOf(tr: Transform) {
    const g = tr.globe!, f = g.frame(tr), h = f.horizon, m = f.m, d = -h[3], r = Math.sqrt(Math.max(0, 1 - d * d)), W = tr.width, Ht = tr.height;
    // (Two axes of the plane of the horizon: `u` across the normal, and `v` across both.)
    const a = Math.abs(h[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]], ul = Math.hypot(...u0);
    const u = u0.map(v => v / ul), v = [h[1] * u[2] - h[2] * u[1], h[2] * u[0] - h[0] * u[2], h[0] * u[1] - h[1] * u[0]];
    const clip = (p: number[]) => [0, 1, 3].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
    /** The point of the circle of radius `k` times that of the horizon at the angle `t`, in clip space. */
    const rim = (t: number, k = 1) => clip([0, 1, 2].map(i => h[i] * d + k * r * (u[i] * Math.cos(t) + v[i] * Math.sin(t))));
    /** A screen point ([x, y, w] of `projectTile`) in clip space, and a point of clip space on the screen. */
    const toClip = (p: number[]) => [(p[0] / W * 2 - 1) * p[2], (1 - p[1] / Ht * 2) * p[2], p[2]];
    const screen = (c: number[]) => [(c[0] / c[2] + 1) / 2 * W, (1 - c[1] / c[2]) / 2 * Ht];
    /** The angle of the point of the horizon nearest to the point `p` of the sphere. */
    const angle = (p: number[]) => Math.atan2(dot(p, v), dot(p, u));
    // The sense in which the angle turns on the screen: 1 where it turns as a ring with a positive area does (y down). (A
    // small circle about the middle of the horizon, which is in front of the camera, between it and the center of the globe.)
    const [p0, p1, p2] = [0, 2, 4].map(k => screen(rim(k * Math.PI / 3, 0.01)));
    const sense = Math.sign((p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])) || 1, near = tr.cameraDistance / 10;
    /**
     * The points of clip space cut at the near plane and put on the screen, times `q`: a closed ring stays one ring (its
     * part behind the camera is replaced by its edge on the near plane), and an open line falls into its pieces in front.
     */
    const front = (pts: number[][], close: boolean, q = 1): number[][] => {
        const out: number[][] = [];
        let piece: number[] = [];
        const put = (c: number[]) => { const [x, y] = screen(c); piece.push(x * q, y * q); };
        for (let i = 0; i < pts.length; i++) {
            const b = pts[i], a = i ? pts[i - 1] : close ? pts[pts.length - 1] : b;
            if (a[2] >= near !== b[2] >= near) { const t = (near - a[2]) / (b[2] - a[2]); put(a.map((v, k) => v + (b[k] - v) * t)); }
            if (b[2] >= near) put(b);
            else if (!close && piece.length) { out.push(piece); piece = []; }
        }
        if (piece.length > (close ? 4 : 2)) out.push(piece);
        return out;
    };
    return {h, rim, toClip, front, near, angle, sense, sphere: g.sphere, side: (mx: number, my: number) => g.side(tr, mx, my, h)};
}
type Horizon = ReturnType<typeof horizonOf>;

/** The points of the whole horizon in clip space. */
const circle = (H: Horizon) => { const out: number[][] = []; for (let t = 0; t < TAU - 1e-9; t += STEP) out.push(H.rim(t)); return out; };

/** The outline of the globe on the screen (the horizon), cut at the near plane, as x, y pairs; empty when it is all behind the camera. */
export function disc(tr: Transform, H = horizonOf(tr)): number[] { return H.front(circle(H), true)[0] ?? []; }

/**
 * The screen point and the distance (as `projectTile` gives them) of a point of the tile `id` (tile units), and 1 where the
 * horizon hides it: the screen point is then that of the point of the horizon nearest to it, and the distance the
 * smaller of the two, so that a cell with a corner on the horizon behind the camera is left out.
 */
export function onGlobe(tr: Transform, id: TileID, x: number, y: number, H = horizonOf(tr)): number[] {
    const n = 2 ** id.z, mx = (id.x + x / EXTENT) / n, my = (id.y + y / EXTENT) / n, p = tr.projectTile(id, x, y);
    if (H.side(mx, my) >= 0) return [p[0], p[1], p[2], 0];
    const c = H.rim(H.angle(H.sphere(mx, my)));
    return [(c[0] / c[2] + 1) / 2 * tr.width, (1 - c[1] / c[2]) / 2 * tr.height, Math.min(p[2], c[2]), 1];
}

/**
 * The points of a ring of the tile `id` (tile units, `x, y` pairs) on the screen of the globe, times `Q`, cut at the
 * horizon and at the near plane. An open line falls into its pieces in front of the horizon. A closed ring keeps its
 * parts in front of the horizon and joins each to the next part along the horizon, in the sense in which the ring
 * turns, so that the area inside it stays inside. A ring that the horizon hides whole is the whole globe when the
 * point under the camera is inside it.
 */
export function cutGlobe(tr: Transform, id: TileID, pts: number[], close: boolean, Q: number): number[][] {
    const H = horizonOf(tr), n = 2 ** id.z, m = pts.length / 2;
    const merc = (x: number, y: number) => [(id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n];
    const s = Array.from({length: m}, (_, i) => H.side(...merc(pts[i * 2], pts[i * 2 + 1]) as [number, number]));
    const at = (x: number, y: number) => H.toClip(tr.projectTile(id, x, y)), here = (i: number) => at(pts[i * 2], pts[i * 2 + 1]);
    // The point of the edge from i to j where it meets the horizon, in tile units.
    const cross = (i: number, j: number) => { const t = s[i] / (s[i] - s[j]); return [pts[i * 2] + (pts[j * 2] - pts[i * 2]) * t, pts[i * 2 + 1] + (pts[j * 2 + 1] - pts[i * 2 + 1]) * t]; };
    if (!close) {
        const out: number[][] = [];
        let piece: number[][] = [];
        for (let i = 0; i < m; i++) {
            if (i && s[i] >= 0 !== s[i - 1] >= 0) { const [x, y] = cross(i - 1, i); piece.push(at(x, y)); }
            if (s[i] >= 0) piece.push(here(i));
            else if (piece.length) { out.push(...H.front(piece, false, Q)); piece = []; }
        }
        if (piece.length) out.push(...H.front(piece, false, Q));
        return out;
    }
    const first = s.findIndex(v => v < 0);
    if (first < 0) return H.front(Array.from({length: m}, (_, i) => here(i)), true, Q);
    // The sense of the ring (its area in tile units, y down) and the sense in which it goes along the horizon.
    let area = 0;
    for (let i = 0, j = m - 1; i < m; j = i++) area += pts[j * 2] * pts[i * 2 + 1] - pts[i * 2] * pts[j * 2 + 1];
    const dir = Math.sign(area) * H.sense || 1;
    const angleOf = (i: number, j: number) => { const [x, y] = cross(i, j); return H.angle(H.sphere(...merc(x, y) as [number, number])); };
    // The parts in front of the horizon, from where the ring comes over the horizon (`a`, an angle) to where it goes behind it (`b`).
    const parts: {p: number[][]; a: number; b: number}[] = [];
    let cur: {p: number[][]; a: number; b: number} | undefined;
    for (let k = 1; k <= m; k++) {
        const i = (first + k) % m, j = (first + k - 1) % m;
        if (s[i] >= 0 && s[j] < 0) { const a = angleOf(j, i); cur = {p: [H.rim(a)], a, b: a}; }
        if (s[i] >= 0) cur!.p.push(here(i));
        else if (s[j] >= 0 && cur) { cur.b = angleOf(j, i); cur.p.push(H.rim(cur.b)); parts.push(cur); cur = undefined; }
    }
    if (!parts.length) {
        // (The point under the camera, in units of this tile, inside the ring by the even-odd rule.)
        const h = H.h, px = ((Math.atan2(h[0], h[2]) / TAU + 0.5) * n - id.x) * EXTENT, py = (mercY(Math.asin(Math.max(-1, Math.min(1, h[1]))) * 180 / Math.PI) * n - id.y) * EXTENT;
        let inside = false;
        for (let i = 0, j = m - 1; i < m; j = i++) {
            const yi = pts[i * 2 + 1], yj = pts[j * 2 + 1];
            if (yi > py !== yj > py && px < pts[j * 2] + (pts[i * 2] - pts[j * 2]) * (py - yj) / (yi - yj)) inside = !inside;
        }
        return inside ? H.front(circle(H), true, Q) : [];
    }
    // Each part goes on, along the horizon in the sense of the ring, to the part that comes over the horizon next: the
    // parts by the angle where they come over the horizon, in that sense, and a binary search for the next one.
    const key = (t: number) => ((t * dir) % TAU + TAU) % TAU, order = parts.map((_, i) => i).sort((x, y) => key(parts[x].a) - key(parts[y].a)), keys = order.map(i => key(parts[i].a));
    const after = (t: number) => { let lo = 0, hi = keys.length; while (lo < hi) { const c = lo + hi >> 1; if (keys[c] < t) lo = c + 1; else hi = c; } return lo % keys.length; };
    const done = new Set<number>(), out: number[][] = [];
    for (let start = 0; start < parts.length; start++) {
        if (done.has(start)) continue;
        const ring: number[][] = [];
        for (let k = start; !done.has(k);) {
            done.add(k);
            ring.push(...parts[k].p);
            const b = parts[k].b;
            // (The next part that is not drawn yet, or the first part of this ring, which closes it.)
            let o = after(key(b)), next = order[o];
            for (let tries = 0; done.has(next) && next !== start && tries < order.length; tries++) next = order[o = (o + 1) % order.length];
            const gap = (key(parts[next].a) - key(b) + TAU) % TAU;
            for (let t = STEP; t < gap; t += STEP) ring.push(H.rim(b + t * dir));
            k = next;
        }
        out.push(...H.front(ring, true, Q));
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
 * The atmosphere around the globe, as `drawHalo` of globe.ts draws it over the layers below the labels: only for a
 * style with a `sky`, with the blend of `atmosphere-blend`. The SVG has it as radial gradients over the outline of the
 * globe, whose colors are those of the map at 8 directions from the middle of the globe, averaged on each side of the
 * edge of the light. Returns the definitions for <defs> and the shapes, or nothing.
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
    // (Only when the whole horizon is in front of the camera: the gradient is about the outline of the globe. In a view
    // with pitch at a higher zoom, where the horizon passes behind the camera, the render draws no atmosphere.)
    const H = horizonOf(tr), ring = circle(H);
    if (ring.some(c => c[2] < H.near)) return;
    const outline = H.front(ring, true)[0], xs = outline.filter((_, i) => !(i & 1)), ys = outline.filter((_, i) => i & 1);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = (Math.max(...xs) - cx) * 1.1, ry = (Math.max(...ys) - cy) * 1.1;
    /** The color of the atmosphere of the map at the screen point x, y (premultiplied r, g, b and alpha, before the blend). */
    const air = (px: number, py: number) => { const r = [0, 1, 2].map(i => R[i] * px + R[3 + i] * py + R[6 + i]), l = Math.hypot(...r); return scatter(r.map(v => v / l), cam, s); };
    const pt = (t: number, ph: number) => air(cx + rx * t * Math.cos(ph), cy + ry * t * Math.sin(ph));
    // The side of the sun is lighter, and the light of the map ends at a sharp edge across the globe (#3364): the
    // direction of the sun on the screen (the light of 8 points near the outline), and the edge along it, where the light
    // inside the globe first reaches half of that at 0.5 of the radius on the side of the sun.
    const lum = (c: number[]) => Math.max(c[0], c[1], c[2]);
    let dx = 0, dy = 0, t0 = 2;
    for (let k = 0; k < 8; k++) { const w = lum(pt(0.85, k * Math.PI / 4)); dx += w * Math.cos(k * Math.PI / 4); dy += w * Math.sin(k * Math.PI / 4); }
    const ph = Math.atan2(dy, dx), half = lum(pt(0.5, ph)) / 2;
    for (let i = -16, prev = lum(pt(-0.85, ph)); i <= 17 && half > 0.01 && prev < half; i++) { const v = lum(pt(i / 20, ph)); if (v >= half) t0 = (i - 1 + (half - prev) / (v - prev)) / 20; prev = v; }
    // The map adds the color of the atmosphere (premultiplied, often above its alpha) to the map times 1 - alpha (#3364),
    // which one gradient cannot do: a black gradient with the alpha darkens the map, and a second one adds the color
    // with `plus-lighter` (its stops have the color divided by its largest channel and that channel as the opacity).
    // Each side of the edge has its own two gradients, from the points of the side, and a clip of the half plane.
    const stop = (at: number, c: number[], a: number) => `<stop offset="${at}" stop-color="#${c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}"${a < 0.999 ? ` stop-opacity="${+a.toFixed(3)}"` : ''}/>`;
    const ell = `<ellipse cx="${+cx.toFixed(1)}" cy="${+cy.toFixed(1)}" rx="${+rx.toFixed(1)}" ry="${+ry.toFixed(1)}"`;
    let defs = '', body = '';
    for (const side of t0 < 1 ? [1, -1] : [0]) {
        let dark = '', lit = '';
        for (const at of [0, 0.4, 0.6, 0.72, 0.8, 0.85, 0.88, 0.9, 0.91, 0.92, 0.93, 0.94, 0.96, 0.98, 1]) {
            // (The points of the circle of this stop on this side, or the one on the axis nearest to the side.)
            const c = [0, 0, 0, 0], on = [...Array(8)].map((_, k) => ph + k * Math.PI / 4).filter(a => (at * Math.cos(a - ph) - t0) * side >= 0);
            if (!on.length) on.push(ph + (side < 0 ? Math.PI : 0));
            for (const a of on) pt(at, a).forEach((v, i) => c[i] += v / on.length);
            const m = Math.max(c[0], c[1], c[2], 1e-6);
            dark += stop(at, [0, 0, 0], c[3] * blend);
            lit += stop(at, c.slice(0, 3).map(v => v / m), m * blend);
        }
        const n = id + (side < 0 ? '-b' : ''), ux = Math.cos(ph) * rx, uy = Math.sin(ph) * ry, L = 4 * side;
        const ex = cx + ux * t0, ey = cy + uy * t0, clip = side ? ` clip-path="url(#${n}-c)"` : '';
        if (side) defs += `<clipPath id="${n}-c"><path d="M${[[ex - uy * L, ey + ux * L], [ex + (ux - uy) * L, ey + (uy + ux) * L], [ex + (ux + uy) * L, ey + (uy - ux) * L], [ex + uy * L, ey - ux * L]].map(q => q.map(v => +v.toFixed(1)).join(' ')).join('L')}z"/></clipPath>`;
        defs += `<radialGradient id="${n}">${dark}</radialGradient><radialGradient id="${n}-l">${lit}</radialGradient>`;
        body += `${ell} fill="url(#${n})"${clip}/>${ell} fill="url(#${n}-l)"${clip} style="mix-blend-mode:plus-lighter"/>`;
    }
    return [defs, body];
}
