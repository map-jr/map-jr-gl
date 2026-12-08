// The part `roofs` of the worker (see parts.ts): fill-extrusion-roof-shape, fill-extrusion-roof-direction and
// fill-extrusion-roof-height of the style specification 27.1, which only some styles use (#3814).
import {EXTENT} from '../geo/geo.ts';

/** Units of the tile `t` (zoom, x, y) in `meters` at its middle (as `units` of round-corners.ts). */
export const units = (meters: number, t: number[]) => meters * EXTENT * 2 ** t[0] / 40030174 / Math.cos(Math.atan(Math.sinh(Math.PI * (1 - (2 * t[2] + 1) / 2 ** t[0]))));

/** The values of fill-extrusion-roof-shape, in the order of the index that `Batch.shape` has (0 is `flat`). */
export const ROOF_SHAPES = ['flat', 'skillion', 'gabled', 'hipped', 'half_hipped', 'pyramidal', 'mansard', 'gambrel', 'saltbox', 'round', 'dome'];
/** The height of each shape when fill-extrusion-roof-height is not set, as a part of the half width of the roof frame (a pitch of 30 degrees is 0.58). */
const PITCH = [0, 0.54, 0.58, 0.58, 0.58, 0.58, 0.85, 0.85, 0.58, 0.5, 1];

/**
 * The planes of a roof in its frame: each is [a, b, c] for the height a + b·u + c·v in meters, with u along the ridge and
 * v across it (toward the direction of the main slope), in units of the tile from the center of the frame. The roof is
 * the lowest of its planes at each point (each shape is a concave surface), over a frame of half length `l` and half
 * width `w`, with the height `h`.
 */
function planes(shape: number, l: number, w: number, h: number): number[][] {
    const out: number[][] = [], gable = () => out.push([h, 0, -h / w], [h, 0, h / w]);
    // (The two sides, and the two ends, of a profile that falls from the height `top` by `drop` over the distance `run`
    // from the line at the distance `at` from the center.)
    const sides = (top: number, drop: number, run: number, at = 0) => out.push([top + drop * at / run, 0, -drop / run], [top + drop * at / run, 0, drop / run]);
    const ends = (top: number, drop: number, run: number, at: number) => out.push([top + drop * at / run, -drop / run, 0], [top + drop * at / run, drop / run, 0]);
    // (A curve of n flat pieces through the points (cos, sin) of a quarter or a half circle, as the planes of the sides,
    // and of the ends for a dome.)
    const curve = (n: number, half: boolean) => {
        for (let k = 0; k < n; k++) {
            const a0 = Math.PI * k / n / (half ? 1 : 2), a1 = Math.PI * (k + 1) / n / (half ? 1 : 2);
            const r0 = Math.cos(a0), r1 = Math.cos(a1), m = h * (Math.sin(a1) - Math.sin(a0)) / (r1 - r0), a = h * Math.sin(a0) - m * r0;
            if (half) out.push([a, 0, m / w]);
            else out.push([a, 0, m / w], [a, 0, -m / w], [a, m / l, 0], [a, -m / l, 0]);
        }
    };
    // (Mansard and gambrel: the lower slope takes the outer quarter of the half width and 0.6 of the height.)
    const f = 0.25, hb = 0.6 * h;
    switch (shape) {
        case 1: out.push([h / 2, 0, -h / 2 / w]); break;
        case 2: gable(); break;
        case 3: gable(); ends(0, h, w, l); break;
        case 4: gable(); ends(h / 2, h, w, l); break;
        case 5: gable(); ends(0, h, l, l); break;
        case 6: ends(0, hb, f * w, l); // falls through
        case 7: sides(0, hb, f * w, w); sides(h, h - hb, (1 - f) * w); if (shape === 6) ends(hb, h - hb, (1 - f) * w, l - f * w); break;
        // (The ridge of a saltbox is a third of the half width behind the center, so that the main slope is the long one.)
        case 8: out.push([h * 3 / 4, 0, -h * 3 / 4 / w], [h * 3 / 2, 0, h * 3 / 2 / w]); break;
        case 9: curve(8, true); break;
        case 10: curve(4, false); break;
    }
    return out;
}

/** Whether the side from point i to point j of `c` lies on the edge of the tile, where the tile cut the polygon (as `buffer` of tile.ts). */
const edge = (c: ArrayLike<number>, i: number, j: number) => c[i * 2] === c[j * 2] && (c[i * 2] < 0 || c[i * 2] > EXTENT) || c[i * 2 + 1] === c[j * 2 + 1] && (c[i * 2 + 1] < 0 || c[i * 2 + 1] > EXTENT);

/** The roof of one polygon: four numbers a vertex (x, y, z in meters, the face as `ROOF` and the walls of tile.ts) and the triangles. */
export interface RoofMesh { v: number[]; idx: number[] }

/**
 * The faces of a roof of the shape `shape` (an index of ROOF_SHAPES, not 0) over the polygon of `coords` with the rings
 * that end at `bounds` (from 0), on walls of the height `top` in meters: the faces of the roof and the gable walls
 * between the top of the walls and the roof. `height` is fill-extrusion-roof-height in meters (below 0 when the style
 * does not set it), `direction` fill-extrusion-roof-direction in degrees (NaN when not set), and `upm` the units of the
 * tile in a meter. `wall(facing, z, top)` gives the fourth value of a vertex of a wall, as tessellateExtrusion does.
 * The planes of the roof cut the polygon into pieces, so the edges of the faces follow the outline of any footprint.
 */
export function roof(coords: ArrayLike<number>, bounds: number[], shape: number, height: number, direction: number, upm: number, top: number,
    earcut: (data: number[], holes: number[]) => number[], wall: (facing: number, z: number, high: boolean) => number): RoofMesh | null {
    const n0 = bounds[1];
    // The frame: the main slope faces `direction` (a bearing clockwise from north, with north at -y in the tile), or the
    // ridge runs along the longest side of the outer ring that the tile did not cut.
    let ux = 1, uy = 0;
    if (direction === direction) { const t = direction * Math.PI / 180; ux = -Math.cos(t); uy = -Math.sin(t); }
    else {
        let best = 0;
        for (let i = 0, j = n0 - 1; i < n0; j = i++) {
            const dx = coords[i * 2] - coords[j * 2], dy = coords[i * 2 + 1] - coords[j * 2 + 1], d = dx * dx + dy * dy;
            if (d > best && !edge(coords, i, j)) { best = d; ux = dx; uy = dy; }
        }
        if (!best) return null;
        const d = Math.hypot(ux, uy); ux /= d; uy /= d;
    }
    // (v = (-uy, ux) is the direction of the main slope: a bearing t gives v = (sin t, -cos t).)
    const span = (ax: number, ay: number) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n0; i++) { const p = coords[i * 2] * ax + coords[i * 2 + 1] * ay; lo = Math.min(lo, p); hi = Math.max(hi, p); } return [lo, hi]; };
    let [u0, u1] = span(ux, uy), [v0, v1] = span(-uy, ux);
    // Without a direction, the ridge runs along the long axis of the frame.
    if (direction !== direction && u1 - u0 < v1 - v0) { [ux, uy] = [-uy, ux]; [u0, u1, v0, v1] = [v0, v1, -u1, -u0]; }
    const l = (u1 - u0) / 2, w = (v1 - v0) / 2, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, vx = -uy, vy = ux;
    if (!(w > 0) || !(l > 0)) return null;
    const h = height >= 0 ? height : PITCH[shape] * w / upm;
    // The planes in the coordinates of the tile: z = A + B·x + C·y.
    const P = planes(shape, l, w, h).map(([a, b, c]) => [a - b * cu - c * cv, b * ux + c * vx, b * uy + c * vy]);
    const at = (p: number[], x: number, y: number) => p[0] + p[1] * x + p[2] * y;
    const z = (x: number, y: number) => { let m = Infinity; for (const p of P) m = Math.min(m, at(p, x, y)); return top + Math.max(0, m); };
    const out: RoofMesh = {v: [], idx: []};
    // Each plane draws the piece of the polygon where it is the lowest. The polygon is cut into triangles first, and each
    // triangle is cut by the half planes where the plane is below each other plane (Sutherland-Hodgman; a triangle and the
    // region are convex, so the cut is one convex piece, which a fan fills. A cut of a concave ring would not be one ring).
    const flat = Array.from(coords as ArrayLike<number>).slice(0, bounds[bounds.length - 1] * 2), base = earcut(flat, bounds.slice(1, -1));
    for (const p of P) {
        const g = Math.hypot(p[1], p[2]) * upm;
        // The face: a flat roof is -1 (ROOF of tile.ts), and a slope is -2 - (its angle in degrees · 1000 + the
        // direction of its normal in thousandths of a turn), for the light (see the extrusion program of gl.ts).
        const face = g < 1e-6 ? -1 : -2 - (Math.round(Math.atan(g) * 180 / Math.PI) * 1000 + Math.round((Math.atan2(-p[2], -p[1]) / (2 * Math.PI) + 1) * 1000) % 1000);
        for (let t = 0; t < base.length; t += 3) {
            let ring: number[] = [];
            for (let k = 0; k < 3; k++) ring.push(flat[base[t + k] * 2], flat[base[t + k] * 2 + 1]);
            for (const q of P) {
                if (q === p || ring.length < 6) continue;
                const d = (x: number, y: number) => at(p, x, y) - at(q, x, y), next: number[] = [];
                if (d(0, 0) === 0 && p[1] === q[1] && p[2] === q[2]) continue;
                for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
                    const ax = ring[k], ay = ring[k + 1], bx = ring[i], by = ring[i + 1], da = d(ax, ay), db = d(bx, by);
                    if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); next.push(ax + (bx - ax) * t, ay + (by - ay) * t); }
                    if (db <= 0) next.push(bx, by);
                }
                ring = next;
            }
            if (ring.length < 6) continue;
            const at0 = out.v.length / 4;
            for (let i = 0; i < ring.length; i += 2) out.v.push(ring[i], ring[i + 1], z(ring[i], ring[i + 1]), face);
            for (let i = 2; i < ring.length / 2; i++) out.idx.push(at0, at0 + i - 1, at0 + i);
        }
    }
    // The gable walls: on each side of each ring, the wall from the top of the walls up to the roof, in a piece for each
    // plane of the roof along the side.
    let area = 0;
    for (let i = 0, j = n0 - 1; i < n0; j = i++) area += coords[j * 2] * coords[i * 2 + 1] - coords[i * 2] * coords[j * 2 + 1];
    const side = area >= 0 ? 1 : -1;
    for (let r = 0; r + 1 < bounds.length; r++) for (let i = bounds[r], j = bounds[r + 1] - 1; i < bounds[r + 1]; j = i++) {
        const ax = coords[j * 2], ay = coords[j * 2 + 1], bx = coords[i * 2], by = coords[i * 2 + 1];
        if (ax === bx && ay === by || edge(coords, i, j)) continue;
        const ts = [0, 1];
        for (let m = 0; m < P.length; m++) for (let k = m + 1; k < P.length; k++) {
            const da = at(P[m], ax, ay) - at(P[k], ax, ay), db = at(P[m], bx, by) - at(P[k], bx, by);
            if ((da < 0) !== (db < 0) && da !== db) ts.push(da / (da - db));
        }
        ts.sort((a, b) => a - b);
        const facing = Math.atan2(-(bx - ax) * side, (by - ay) * side) + Math.PI;
        for (let k = 0; k + 1 < ts.length; k++) {
            if (ts[k + 1] - ts[k] < 1e-9) continue;
            const px = ax + (bx - ax) * ts[k], py = ay + (by - ay) * ts[k], qx = ax + (bx - ax) * ts[k + 1], qy = ay + (by - ay) * ts[k + 1];
            const zp = z(px, py), zq = z(qx, qy);
            if (zp - top < 0.01 && zq - top < 0.01) continue;
            const q = out.v.length / 4;
            out.v.push(px, py, top, wall(facing, zp, false), qx, qy, top, wall(facing, zq, false), qx, qy, zq, wall(facing, top, true), px, py, zp, wall(facing, top, true));
            // (The winding of the walls of tessellateExtrusion.)
            if (side > 0) out.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); else out.idx.push(q, q + 2, q + 1, q, q + 3, q + 2);
        }
    }
    return out;
}
