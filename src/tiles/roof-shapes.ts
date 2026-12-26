// The part `roofs` of the worker (see parts.ts): fill-extrusion-roof-shape, fill-extrusion-roof-direction and
// fill-extrusion-roof-height of the style specification 27.1, which only some styles use (#3814).
// The frame, the planes of each shape, the default heights and the fallbacks follow the draft of MapLibre GL JS
// (maplibre/maplibre-gl-js#9213, BSD-3-Clause; see ACKNOWLEDGEMENTS.md).
import {EXTENT} from '../geo/geo.ts';
import {part} from '../engine/parts.ts';
import type {CompiledLayer} from '../style/style.ts';
import {fetchTile} from './tile-fetch.ts';
import type {TileLayers} from './tile.ts';
import type {TileRequest} from './tiles.ts';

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
 * convex hull (`buildRoofFrame`).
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
 * that the tiles share: it takes the frame of `outline`, or without one (or for a dome) a flat roof at half of a roof
 * height that the style sets, as in the draft.
 */
export function roof(coords: ArrayLike<number>, bounds: number[], shape: number, height: number, dir: number, upm: number,
    earcut: (data: number[], holes: number[]) => number[], /** The points of the whole building in this tile (see `TileFeature.outline`). */ outline?: number[]): RoofMesh | null {
    const n0 = bounds[1], end = bounds[bounds.length - 1];
    if (n0 < 3 || end > MAX_VERTICES) return null;
    const flat = Array.from(coords as ArrayLike<number>).slice(0, end * 2), tris = earcut(flat, bounds.slice(1, -1));
    // (A flat roof at the part `f` of the roof height.)
    const level = (f: number): RoofMesh => {
        const v: number[] = [];
        for (let i = 0; i < flat.length; i += 2) v.push(flat[i], flat[i + 1], f, 0, 0);
        return {v, idx: tris, height, wall: () => [0, f, 1, f]};
    };
    // (A piece of a building that a tile cut takes the frame of the whole building, when the tile knows it and the
    // roof is not a dome: the planes are the same in each tile, so the ridge goes on across the edge.)
    const cut = !whole(coords, n0);
    if (cut && !(outline && shape !== 10 && outline.length >= 6 && outline.length <= MAX_VERTICES * 2)) return height > 0 ? level(CLIPPED_CAP_FRACTION) : null;
    const [cx, cy, ux, uy, l, w] = cut ? frame(outline!, outline!.length / 2, dir) : frame(coords, n0, dir);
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

/** The layers of a tile, as `TileLayers` of tile.ts. */
type Layers = Record<string, {features: {type: number; id?: unknown; geometry(extent: number, c: number[], ends: number[]): number; outline?: () => number[] | undefined}[]}>;
/** The cell of a tile in the 3 by 3 tiles around the tile that is built (4): (dx + 1) · 3 + dy + 1. */
const DX = (cell: number) => Math.floor(cell / 3) - 1, DY = (cell: number) => cell % 3 - 1;

/** The outer rings of each polygon feature with an id in `layer` that the tile does not hold whole, by id. */
function pieces(layer: Layers[string] | undefined): Map<unknown, number[][]> {
    const out = new Map<unknown, number[][]>();
    for (const f of layer?.features ?? []) {
        if (f.type !== 3 || f.id == null) continue;
        const c: number[] = [], ends: number[] = [];
        f.geometry(EXTENT, c, ends);
        let sign = 0;
        for (let r = 0, a = 0; r < ends.length; a = ends[r++]) {
            let area = 0;
            for (let i = a, j = ends[r] - 1; i < ends[r]; j = i++) area += c[j * 2] * c[i * 2 + 1] - c[i * 2] * c[j * 2 + 1];
            // (An outer ring winds as the first ring of the feature does; a hole the other way.)
            if (!sign) sign = Math.sign(area);
            const ring = c.slice(a * 2, ends[r] * 2);
            if (Math.sign(area) === sign && !whole(ring, ring.length / 2)) { const list = out.get(f.id); if (list) list.push(ring); else out.set(f.id, [ring]); }
        }
    }
    return out;
}

/** The cells that the pieces of a building reach, or null when it reaches past 2 by 2 tiles (`cellsReached`). */
function reached(got: Map<number, number[][]>): number[] | null {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [cell, rings] of got) for (const r of rings) for (let i = 0; i < r.length; i += 2) {
        const x = r[i] + DX(cell) * EXTENT, y = r[i + 1] + DY(cell) * EXTENT;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const c0 = Math.ceil(x0 / EXTENT) - 1, c1 = Math.floor(x1 / EXTENT), r0 = Math.ceil(y0 / EXTENT) - 1, r1 = Math.floor(y1 / EXTENT);
    if (!(x0 <= x1) || c1 - c0 > 1 || r1 - r0 > 1 || c0 > 0 || c1 < 0 || r0 > 0 || r1 < 0) return null;
    const cells: number[] = [];
    for (let dx = c0; dx <= c1; dx++) for (let dy = r0; dy <= r1; dy++) cells.push((dx + 1) * 3 + dy + 1);
    return cells;
}

/**
 * Gives each piece of a building in the layers `names` of `layers` (a polygon with an id that the tile does not hold
 * whole) the points of the whole building, from its pieces with the same id in the tiles around (`gatherRoofOutlines` of
 * the draft): `outline` of the feature, in the units of this tile. `load(cell)` gives the layers of a tile around (see
 * `DX`), or null when it is missing or its request fails. A building that reaches past 2 by 2 tiles, or into a tile that
 * is missing, gets no outline, and its pieces keep the flat roof of `roof`.
 */
export async function gather(layers: Layers, names: string[], load: (cell: number) => Promise<Layers | null>, shaped?: (name: string, f: Layers[string]['features'][number]) => boolean): Promise<void> {
    const tiles = new Map<number, Layers | null>([[4, layers]]), cache = new Map<string, Map<unknown, number[][]>>();
    const piecesIn = (cell: number, name: string) => {
        let m = cache.get(cell + name);
        if (!m) cache.set(cell + name, m = pieces(tiles.get(cell)?.[name]));
        return m;
    };
    // (A building whose pieces all have the shape flat needs no outline, and so no neighbor: #3829.)
    const shapedIds = new Map<string, Set<unknown>>();
    if (shaped) for (const name of names) shapedIds.set(name, new Set((layers[name]?.features ?? []).filter(f => f.type === 3 && f.id != null && shaped(name, f)).map(f => f.id)));
    let pending: {name: string; id: unknown; got: Map<number, number[][]>}[] = [];
    for (const name of names) for (const [id, rings] of piecesIn(4, name)) if (!shaped || shapedIds.get(name)!.has(id)) pending.push({name, id, got: new Map([[4, rings]])});
    const done: typeof pending = [];
    while (pending.length) {
        const next: [typeof pending[0], number[]][] = [];
        for (const b of pending) {
            const cells = reached(b.got)?.filter(c => !b.got.has(c));
            if (!cells) continue;
            if (cells.length) next.push([b, cells]); else done.push(b);
        }
        const wanted = [...new Set(next.flatMap(([, cells]) => cells))].filter(c => !tiles.has(c));
        const got = await Promise.all(wanted.map(c => load(c).catch(() => null)));
        wanted.forEach((c, i) => tiles.set(c, got[i]));
        pending = [];
        for (const [b, cells] of next) if (cells.every(c => tiles.get(c))) { for (const c of cells) b.got.set(c, piecesIn(c, b.name).get(b.id) ?? []); pending.push(b); }
    }
    // (The features by id, once: a loop over every feature for each building takes seconds in a tile of 30,000 buildings.)
    const byId = new Map<string, Map<unknown, Layers[string]['features']>>();
    for (const name of names) {
        const m = new Map<unknown, Layers[string]['features']>();
        for (const f of layers[name]?.features ?? []) if (f.type === 3 && f.id != null) { const l = m.get(f.id); if (l) l.push(f); else m.set(f.id, [f]); }
        byId.set(name, m);
    }
    for (const {name, id, got} of done) {
        // (The points of the building: each point of its pieces but those on a side where a tile cut it, `outlineOf`.)
        const pts: number[] = [];
        for (const [cell, rings] of got) for (const r of rings) {
            const n = r.length / 2;
            for (let i = 0; i < n; i++) if (!clipEdge(r, (i + n - 1) % n, i) && !clipEdge(r, i, (i + 1) % n)) pts.push(r[i * 2] + DX(cell) * EXTENT, r[i * 2 + 1] + DY(cell) * EXTENT);
        }
        if (pts.length >= 6) for (const f of byId.get(name)!.get(id) ?? []) f.outline = () => pts;
    }
}

/** The time that a tile waits for the tiles around it, for the outlines of its buildings, in milliseconds. */
const NEAR_WAIT = 3000;
/**
 * `gather` for a tile `home` (its `near` keeps the result for later builds of the same bytes): `load(url, stop, stopped)`
 * gives the layers of a tile around, and its request stops when `signal` aborts (the tile is canceled or its map is removed)
 * and after NEAR_WAIT. A neighbor that does not answer leaves the flat roof, and does not hold the tile for the timeout of the fetch.
 */
export async function gatherNear(home: {layers: Layers; near?: Promise<void>}, names: string[], near: (string | null)[], signal: AbortSignal,
    load: (url: string, stop: AbortSignal, stopped: Promise<null>) => Promise<Layers | null>, shaped?: (name: string, f: Layers[string]['features'][number]) => boolean): Promise<void> {
    const ctl = new AbortController(), stop = () => ctl.abort(), timer = setTimeout(stop, NEAR_WAIT), stopped = new Promise<null>(done => ctl.signal.addEventListener('abort', () => done(null), {once: true}));
    signal.addEventListener('abort', stop, {once: true});
    let failed = false;
    try { await (home.near ??= gather(home.layers, names, cell => near[cell] ? load(near[cell]!, ctl.signal, stopped).catch(e => { failed = true; throw e; }) : Promise.resolve(null), shaped)); } finally { clearTimeout(timer); signal.removeEventListener('abort', stop); }
    // (A gather that a cancel cut short, or that lost a neighbor to an error or to the wait, is not kept: the next build of these bytes asks again.)
    if (signal.aborted || failed || ctl.signal.aborted) home.near = undefined;
}

/**
 * The decoded layers of a tile to build. Where the style has roof shapes on the source (#3814), each piece of a
 * building that the edge of the tile cut gets the points of the whole building (`outline`): from the tiles around
 * (`near`), and for a tile cut from an ancestor, from the ancestor that holds the building whole.
 */
export async function layersOf(this: any, key: string, bytes: Uint8Array, req: TileRequest, signal: AbortSignal): Promise<TileLayers> {
    const decode = await this.decoderFor(req.source), layers = (): CompiledLayer[] => this.bySource.get(req.source) ?? [];
    const names = [...new Set(layers().filter(l => l.type === 'fill-extrusion' && (l.p.roofShape.dd || l.p.roofShape.zoom || l.p.roofShape.eval(0) !== 'flat')).map(l => l.sourceLayer ?? ''))];
    if (!names.length) return this.plainLayers(key, bytes, req);
    const home = this.decoded(key, bytes, req.source, decode), near = req.near;
    // (The neighbors come from the tiles that this builder keeps, or else from the tile worker that fetches them, or else
    // from a request. A neighbor that is missing or fails leaves the flat roof on the pieces that reach into it.)
    if (near) await gatherNear(home, names, near, signal, async (url, stop, stopped) => {
        const k = req.source + '|' + url, b = this.recent.get(k) ?? await Promise.race([stopped, this.loading.get(k) ?? neighbor.call(this, k, url, req.source, stop)]);
        return b?.length ? this.decoded(k, b, req.source, decode).layers : null;
    }, (name, f) => { // (A feature whose roof shape is flat in every layer of its source layer needs no neighbors, #3829.)
        const zs = req.overscaled && req.overscaled > req.z ? req.overscaled : req.z;
        return layers().some(l => l.type === 'fill-extrusion' && (l.sourceLayer ?? '') === name && l.p.roofShape.eval(zs, f as any) !== 'flat');
    });
    signal.throwIfAborted();
    return req.cut ? (await part('geojson')).cutLayers(home.layers, req.cut, req.at!, whole, names) : home.layers;
}

/** The bytes of a tile around a tile with roofs: from another tile worker (`share`), or else a request, whose bytes go to the others (`post`). */
async function neighbor(this: any, key: string, url: string, source: string, stop: AbortSignal) {
    const n = this.forgotten;
    let b = await this.share?.(key);
    if (!b) {
        const p = fetchTile(url, this.fetchFn, stop, undefined, false, this.mlt.has(source) ? 'application/vnd.maplibre-tile' : undefined, this.pm);
        this.loading.set(key, p);
        try { b = await p; } catch (e) { this.post?.(key, null); throw e; } finally { if (this.loading.get(key) === p) this.loading.delete(key); }
        this.post?.(key, b ?? new Uint8Array(0));
    }
    if (b && n === this.forgotten) this.remember(key, b);
    return b;
}
