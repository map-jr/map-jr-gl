// The part `roofs` of the worker (see parts.ts): fill-extrusion-roof-shape, fill-extrusion-roof-direction and
// fill-extrusion-roof-height of the style specification 27.1, which only some styles use (#3814).
// The frame, the planes of each shape, the default heights and the fallbacks follow the draft of MapLibre GL JS
// (maplibre/maplibre-gl-js#9213, BSD-3-Clause; see ACKNOWLEDGEMENTS.md).
import {EXTENT} from '../geo/geo.ts';

/** Units of the tile `t` (zoom, x, y) in `meters` at its middle (as `units` of round-corners.ts). */
export const units = (meters: number, t: number[]) => meters * EXTENT * 2 ** t[0] / 40030174 / Math.cos(Math.atan(Math.sinh(Math.PI * (1 - (2 * t[2] + 1) / 2 ** t[0]))));

/** The values of fill-extrusion-roof-shape, in the order of the index that `Batch.shape` has (0 is `flat`). */
export const ROOF_SHAPES = ['flat', 'skillion', 'gabled', 'hipped', 'half_hipped', 'pyramidal', 'mansard', 'gambrel', 'saltbox', 'round', 'dome'];
/** The pitch of each shape when fill-extrusion-roof-height is not set, in degrees (`DEFAULT_PITCH_BY_SHAPE` of the draft). */
const PITCH = [0, 15, 30, 30, 30, 30, 45, 45, 30, 30, 45];
/** The shapes whose default height rises over the half width of the frame (`SLOPES_ACROSS_WIDTH`); the others rise over the shorter half side, and a skillion over the whole width. */
const ACROSS = [2, 4, 7, 8, 9];
/** A footprint with more vertices than this, before or after the cut into faces, gets a flat roof (`MAX_VERTICES`). */
const MAX_VERTICES = 10000;
/** The height of the flat roof of a piece of a building that the edge of the tile cut, as a part of the roof height (`CLIPPED_CAP_FRACTION`). */
const CLIPPED_CAP_FRACTION = 0.5;
/** The buffer of a tile in which a building that touches its edge still counts as whole (`DEFAULT_TILE_BUFFER`, 128 of 8192). */
const TILE_BUFFER = EXTENT / 64;

/**
 * The planes of a shape in its frame (u along the ridge, v toward the main slope, from the center), each [z0, gu, gv]
 * for the part of the roof height z0 + gu·u + gv·v. The roof is the lowest of its planes at each point
 * (`facetsForShape` of the draft), over a frame of half length `l` and half width `w`.
 */
function planes(shape: number, l: number, w: number): number[][] {
    const out: number[][] = [], s = Math.min(l, w);
    // (`fallingFromRidgeV` and `fallingFromRidgeU`: two planes that fall with the slope `k` from `rise` at the distance `d` from the edges.)
    const across = (d: number, k: number, rise: number) => out.push([rise + k * d, 0, -k], [rise + k * d, 0, k]);
    const along = (d: number, k: number, rise: number) => out.push([rise + k * d, -k, 0], [rise + k * d, k, 0]);
    // (`twoTierPlanes`: a steep lower slope up to the inset, where the roof is at the part `brk`, and a flat upper slope.)
    const tiers = (inset: number, brk: number, ends: boolean) => {
        const lower = brk / inset, upper = (1 - brk) / ((ends ? s : w) - inset);
        across(w, lower, 0); across(w - inset, upper, brk);
        if (ends) { along(l, lower, 0); along(l - inset, upper, brk); }
    };
    switch (shape) {
        case 1: out.push([0.5, 0, -1 / (2 * w)]); break;
        case 2: across(w, 1 / w, 0); break;
        case 3: across(w, 1 / s, 0); along(l, 1 / s, 0); break;
        case 4: {
            across(w, 1 / w, 0); along(l, 1 / w, 0.5);
            const peak = Math.min(1, 0.5 + l / w);
            if (Math.abs(peak - 1) >= 1e-9) for (const p of out) for (let i = 0; i < 3; i++) p[i] /= peak;
            break;
        }
        case 5: case 10: across(w, 1 / w, 0); along(l, 1 / l, 0); break;
        case 6: tiers(0.3 * s, 0.75, true); break;
        case 7: tiers(0.35 * w, 0.6, false); break;
        // (The ridge of a saltbox is a third of the half width behind the center, so that the main slope is the long one.)
        case 8: out.push([3 / 4, 0, -3 / (4 * w)], [3 / 2, 0, 3 / (2 * w)]); break;
        case 9: for (let i = 0; i < 12; i++) {
            const t0 = i / 12 * Math.PI, t1 = (i + 1) / 12 * Math.PI, v0 = w * Math.cos(t0), k = (Math.sin(t1) - Math.sin(t0)) / (w * Math.cos(t1) - v0);
            out.push([Math.sin(t0) - k * v0, 0, k]);
        }
    }
    return out;
}

/** Whether the side from point i to point j of `c` lies on a line where a tile cuts polygons (`isClipEdge`). */
const clipEdge = (c: ArrayLike<number>, i: number, j: number) => {
    const at = (k: number) => k === 0 || k === EXTENT || k === -TILE_BUFFER || k === EXTENT + TILE_BUFFER || k < -TILE_BUFFER || k > EXTENT + TILE_BUFFER;
    return c[i * 2] === c[j * 2] && at(c[i * 2]) || c[i * 2 + 1] === c[j * 2 + 1] && at(c[i * 2 + 1]);
};

/**
 * Whether every tile that holds the outer ring (the points 0 to `n`) of `c` holds it whole: no side lies where a tile
 * cuts, and the ring reaches past an edge of the tile by no more than the buffer (`isHeldWholeByEveryTile`).
 */
export function whole(c: ArrayLike<number>, n: number): boolean {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0, j = n - 1; i < n; j = i++) {
        if (clipEdge(c, i, j) && (c[i * 2] !== c[j * 2] || c[i * 2 + 1] !== c[j * 2 + 1])) return false;
        x0 = Math.min(x0, c[i * 2]); x1 = Math.max(x1, c[i * 2]); y0 = Math.min(y0, c[i * 2 + 1]); y1 = Math.max(y1, c[i * 2 + 1]);
    }
    const fits = (lo: number, hi: number) => !(lo <= 0 && (lo < -TILE_BUFFER || hi > TILE_BUFFER)) && !(hi >= EXTENT && (hi > EXTENT + TILE_BUFFER || lo < EXTENT - TILE_BUFFER));
    return fits(x0, x1) && fits(y0, y1);
}

/**
 * The frame of a roof over the outer ring (the points 0 to `n`) of `c`: [center x, center y, ux, uy, half length, half
 * width], with (ux, uy) along the ridge and (-uy, ux) toward the main slope. The direction `dir` is the bearing that the
 * main slope faces; without one, the ridge runs along the longer side of the rectangle of the least area around the
 * convex hull (`buildRoofFrame`). Part 2 of #3814 gives a piece of a building that a tile cut the frame of the whole building.
 */
export function frame(c: ArrayLike<number>, n: number, dir: number): number[] {
    // The convex hull (Andrew's monotone chain).
    const pts: number[][] = [];
    for (let i = 0; i < n; i++) pts.push([c[i * 2], c[i * 2 + 1]]);
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const hull: number[][] = [];
    for (const pass of [pts, pts.slice().reverse()]) {
        const start = hull.length;
        for (const p of pass) {
            while (hull.length >= start + 2) {
                const q = hull[hull.length - 1], r = hull[hull.length - 2];
                if ((q[0] - r[0]) * (p[1] - q[1]) - (q[1] - r[1]) * (p[0] - q[0]) > 0) break;
                hull.pop();
            }
            hull.push(p);
        }
        hull.pop();
    }
    const extents = (ux: number, uy: number) => {
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (const [x, y] of hull) { const u = x * ux + y * uy, v = -x * uy + y * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        return [u0, u1, v0, v1];
    };
    let ux = 1, uy = 0;
    // (The main slope faces (-uy, ux) = (sin t, -cos t): north is -y in the tile.)
    if (dir === dir) { const t = dir * Math.PI / 180; ux = -Math.cos(t); uy = -Math.sin(t); }
    else {
        let best = Infinity;
        for (let i = 0; i < hull.length; i++) {
            const p = hull[i], q = hull[(i + 1) % hull.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (d < 1e-12) continue;
            const ax = (q[0] - p[0]) / d, ay = (q[1] - p[1]) / d, [u0, u1, v0, v1] = extents(ax, ay), a = (u1 - u0) * (v1 - v0);
            if (a < best) { best = a; [ux, uy] = u1 - u0 >= v1 - v0 ? [ax, ay] : [-ay, ax]; }
        }
    }
    const [u0, u1, v0, v1] = extents(ux, uy), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    return [ux * cu - uy * cv, uy * cu + ux * cv, ux, uy, (u1 - u0) / 2, (v1 - v0) / 2];
}

/**
 * The roof of one polygon. `v` has five numbers a vertex: x and y in the tile, the part of the roof height at the vertex
 * (0 at the eaves, 1 at the top), and the normal of the face at a roof height of 1 m as (nx, ny) of (nx, ny, 1). `wall`
 * gives the stops of the top of the wall from (ax, ay) to (bx, by): pairs of the place along it (0 to 1) and the part
 * of the roof height there. `height` is the roof height in meters that the shape has, before the shader clamps it to
 * the height of the building (fill-extrusion-roof-height, or the height from the pitch of the shape when it is not set).
 */
export interface RoofMesh { v: number[]; idx: number[]; height: number; wall(ax: number, ay: number, bx: number, by: number): number[] }

/**
 * The roof of the shape `shape` (an index of ROOF_SHAPES, not 0) over the polygon of `coords` with the rings that end
 * at `bounds` (from 0), or null for a flat roof at the top of the walls. `height` is fill-extrusion-roof-height in
 * meters (NaN when the style does not set it), `dir` fill-extrusion-roof-direction in degrees (NaN when not set), and
 * `upm` the units of the tile in a meter. A polygon that is not held whole by the tile (see `whole`) has no frame
 * that the tiles share, so it gets a flat roof at half of a roof height that the style sets, as in the draft.
 */
export function roof(coords: ArrayLike<number>, bounds: number[], shape: number, height: number, dir: number, upm: number,
    earcut: (data: number[], holes: number[]) => number[]): RoofMesh | null {
    const n0 = bounds[1], end = bounds[bounds.length - 1];
    if (n0 < 3 || end > MAX_VERTICES) return null;
    const flat = Array.from(coords as ArrayLike<number>).slice(0, end * 2), tris = earcut(flat, bounds.slice(1, -1));
    // (A flat roof at the part `f` of the roof height.)
    const level = (f: number): RoofMesh => {
        const v: number[] = [];
        for (let i = 0; i < flat.length; i += 2) v.push(flat[i], flat[i + 1], f, 0, 0);
        return {v, idx: tris, height, wall: () => [0, f, 1, f]};
    };
    if (!whole(coords, n0)) return height > 0 ? level(CLIPPED_CAP_FRACTION) : null;
    const [cx, cy, ux, uy, l, w] = frame(coords, n0, dir);
    if (l < 1e-6 || w < 1e-6) return null;
    const rh = height === height ? height : (shape === 1 ? 2 * w : ACROSS.includes(shape) ? w : Math.min(l, w)) / upm * Math.tan(PITCH[shape] * Math.PI / 180);
    if (!(rh > 0)) return null;
    const out: RoofMesh = {v: [], idx: [], height: rh, wall: () => [0, 0, 1, 0]};
    if (shape === 10 && bounds.length === 2 && dome(flat, n0, cx, cy, upm, out)) return out.v.length / 5 > MAX_VERTICES ? null : out;
    // The planes in the coordinates of the tile: f = A + B·x + C·y.
    const P = planes(shape, l, w).map(([z0, gu, gv]) => [z0 - gu * (cx * ux + cy * uy) - gv * (cy * ux - cx * uy), gu * ux - gv * uy, gu * uy + gv * ux]);
    const at = (p: number[], x: number, y: number) => p[0] + p[1] * x + p[2] * y;
    const part = (x: number, y: number) => { let m = Infinity; for (const p of P) m = Math.min(m, at(p, x, y)); return Math.max(0, Math.min(1, m)); };
    // Each plane draws the piece of the polygon where it is the lowest. Each triangle of the polygon is cut by the half
    // planes where the plane is below each other plane (Sutherland-Hodgman, as `buildFacetRoof`): a triangle and the
    // region are convex, so the cut is one convex piece, which a fan fills.
    for (const p of P) {
        const nx = -p[1] * upm, ny = -p[2] * upm;
        for (let t = 0; t < tris.length; t += 3) {
            let ring: number[] = [];
            for (let k = 0; k < 3; k++) ring.push(flat[tris[t + k] * 2], flat[tris[t + k] * 2 + 1]);
            for (const q of P) {
                if (q === p || ring.length < 6) continue;
                if (Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-12 && Math.abs(p[2] - q[2]) < 1e-12) { if (P.indexOf(q) < P.indexOf(p)) ring = []; continue; }
                const d = (x: number, y: number) => at(p, x, y) - at(q, x, y), next: number[] = [];
                for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
                    const ax = ring[k], ay = ring[k + 1], bx = ring[i], by = ring[i + 1], da = d(ax, ay), db = d(bx, by);
                    if ((da <= 0) !== (db <= 0)) { const s = da / (da - db); next.push(ax + (bx - ax) * s, ay + (by - ay) * s); }
                    if (db <= 0) next.push(bx, by);
                }
                ring = next;
            }
            if (ring.length < 6) continue;
            let a = 0;
            for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) a += ring[k] * ring[i + 1] - ring[i] * ring[k + 1];
            if (Math.abs(a) < 2e-6) continue;
            const at0 = out.v.length / 5;
            for (let i = 0; i < ring.length; i += 2) out.v.push(ring[i], ring[i + 1], part(ring[i], ring[i + 1]), nx, ny);
            for (let i = 2; i < ring.length / 2; i++) out.idx.push(at0, at0 + i - 1, at0 + i);
        }
    }
    if (out.v.length / 5 > MAX_VERTICES) return null;
    // The top of a wall follows the roof: it has a stop where two planes cross along it (`facetWallProfile`).
    out.wall = (ax, ay, bx, by) => {
        const ts = [0, 1];
        for (let m = 0; m < P.length; m++) for (let k = m + 1; k < P.length; k++) {
            const da = at(P[m], ax, ay) - at(P[k], ax, ay), db = at(P[m], bx, by) - at(P[k], bx, by);
            if ((da < 0) !== (db < 0) && da !== db) ts.push(da / (da - db));
        }
        ts.sort((a, b) => a - b);
        const stops: number[] = [];
        for (let k = 0; k < ts.length; k++) if (!k || ts[k] - ts[k - 1] > 1e-6 || k === ts.length - 1) stops.push(ts[k], part(ax + (bx - ax) * ts[k], ay + (by - ay) * ts[k]));
        return stops;
    };
    return out;
}

/**
 * A dome over the ring `c` of `n` points: 8 rings that shrink toward a pole as the cosine of the angle and rise as its
 * sine (`buildRadialRoof`). The pole is the center of the frame, or else the mean of the points, when the ring is
 * star-shaped around it. Returns false when it is around neither, and the roof is then pyramidal.
 */
function dome(c: number[], n: number, cx: number, cy: number, upm: number, out: RoofMesh): boolean {
    if (c[0] === c[n * 2 - 2] && c[1] === c[n * 2 - 1]) n--;
    const star = (px: number, py: number) => {
        let sign = 0;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, x = (c[i * 2] - px) * (c[j * 2 + 1] - py) - (c[i * 2 + 1] - py) * (c[j * 2] - px);
            if (Math.abs(x) < 1e-8) continue;
            if (!sign) sign = Math.sign(x); else if (sign !== Math.sign(x)) return 0;
        }
        return sign;
    };
    let sign = star(cx, cy);
    if (!sign) {
        cx = cy = 0;
        for (let i = 0; i < n; i++) { cx += c[i * 2] / n; cy += c[i * 2 + 1] / n; }
        sign = star(cx, cy);
        if (!sign) return false;
    }
    const v = out.v, idx = out.idx, R = 8;
    for (let k = 0; k <= R; k++) {
        const a = k / R * Math.PI / 2, s = Math.cos(a);
        for (let i = 0; i < (k < R ? n : 1); i++) v.push(cx + (c[i * 2] - cx) * s, cy + (c[i * 2 + 1] - cy) * s, Math.sin(a), 0, 0);
    }
    // (The faces keep the winding of the ring, as the triangles of earcut do.)
    const tri = (a: number, b: number, d: number) => sign > 0 ? idx.push(a, b, d) : idx.push(a, d, b);
    for (let k = 0; k < R; k++) for (let i = 0; i < n; i++) {
        const a = k * n + i, b = k * n + (i + 1) % n;
        if (k < R - 1) { tri(a, b, b + n); tri(a, b + n, a + n); } else tri(a, b, R * n);
    }
    // The normal of each vertex is the sum of the normals of its faces, at a roof height of 1 m (as `buildRadialRoof`).
    const acc = new Float64Array(v.length / 5 * 3);
    for (let t = 0; t < idx.length; t += 3) {
        const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]].map(k => k * 5);
        const e1x = (v[b] - v[a]) / upm, e1y = (v[b + 1] - v[a + 1]) / upm, e1z = v[b + 2] - v[a + 2], e2x = (v[d] - v[a]) / upm, e2y = (v[d + 1] - v[a + 1]) / upm, e2z = v[d + 2] - v[a + 2];
        const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x, s = nz < 0 ? -1 : 1;
        for (const k of [a, b, d]) { acc[k / 5 * 3] += nx * s; acc[k / 5 * 3 + 1] += ny * s; acc[k / 5 * 3 + 2] += nz * s; }
    }
    for (let i = 0; i < acc.length; i += 3) {
        // (A face that stands upright keeps a little of the normal upward, so that it is still a roof: `MIN_NORMAL_Z`.)
        const nz = Math.max(acc[i + 2], Math.hypot(acc[i], acc[i + 1]) / 8192, 1e-12);
        v[i / 3 * 5 + 3] = acc[i] / nz; v[i / 3 * 5 + 4] = acc[i + 1] / nz;
    }
    return true;
}
