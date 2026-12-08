// The part `corners` of the worker (see parts.ts): fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance,
// which only some styles use (#1693, #3802). The method follows MapLibre GL JS 6.21 (the file round_polygon_corners.ts of its buckets, BSD-3-Clause).
import {EXTENT} from '../geo/geo.ts';

/** Whether the side from point i to point j of `c` lies on the edge of the tile, where the tile cut the polygon (as `isBoundaryEdge` of MapLibre GL JS). */
const edge = (c: ArrayLike<number>, i: number, j: number) => c[i * 2] === c[j * 2] && (c[i * 2] < 0 || c[i * 2] > EXTENT) || c[i * 2 + 1] === c[j * 2 + 1] && (c[i * 2 + 1] < 0 || c[i * 2 + 1] > EXTENT);

/**
 * fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance: pushes the ring of `c` from point `start` to `end` to `out` with each corner
 * cut by an arc of radius `r` (units of the tile), as MapLibre GL JS 6.20 does (`roundRing`). The radius is at most a
 * fifth of each side of the corner, and the arc has a point at each 30 degrees or less. A corner of less than 5 degrees or
 * of more than 175, a corner on an edge where the tile cut the polygon and a side of length 0 stay as they are. The points
 * lie on a grid of 1 / `grid` units (a fill of MapLibre GL JS rounds to whole units, and an extrusion here to halves),
 * and a point equal to the one before it is left out.
 */
export function roundRing(c: ArrayLike<number>, start: number, end: number, r: number, out: number[], grid: number) {
    const closed = c[start * 2] === c[end * 2 - 2] && c[start * 2 + 1] === c[end * 2 - 1], n = end - start - +closed;
    const at = (i: number) => start + (i + n) % n, x = (i: number) => c[at(i) * 2], y = (i: number) => c[at(i) * 2 + 1];
    const ring: number[] = [], push = (px: number, py: number) => {
        px = Math.round(px * grid) / grid; py = Math.round(py * grid) / grid;
        if (ring[ring.length - 2] !== px || ring[ring.length - 1] !== py) ring.push(px, py);
    };
    for (let i = 0; n > 2 && i < n; i++) {
        const cx = x(i), cy = y(i);
        let ax = x(i - 1) - cx, ay = y(i - 1) - cy, bx = x(i + 1) - cx, by = y(i + 1) - cy;
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        ax /= la; ay /= la; bx /= lb; by /= lb;
        const dot = ax * bx + ay * by;
        if (edge(c, at(i - 1), at(i)) || edge(c, at(i), at(i + 1)) || la < 1e-6 || lb < 1e-6 || Math.abs(dot) > 0.9962) { push(cx, cy); continue; }
        // The center of the arc (o) and its ends where it meets the two sides, from the center (t and u).
        const q = Math.min(r, la / 5, lb / 5), sx = ax + bx, sy = ay + by, sl = Math.hypot(sx, sy) * Math.sqrt((1 + dot) / 2) / q;
        const ox = cx + sx / sl, oy = cy + sy / sl, tx = cx + ax * q - ox, ty = cy + ay * q - oy, ux = cx + bx * q - ox, uy = cy + by * q - oy;
        const sweep = Math.atan2(tx * uy - ty * ux, tx * ux + ty * uy), steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 6) - 1e-6));
        for (let k = 0; k <= steps; k++) { const a = sweep * k / steps, cs = Math.cos(a), sn = Math.sin(a); push(ox + cs * tx - sn * ty, oy + sn * tx + cs * ty); }
    }
    while (ring.length > 2 && ring[0] === ring[ring.length - 2] && ring[1] === ring[ring.length - 1]) ring.length -= 2;
    if (ring.length < 6) for (let i = start * 2; i < end * 2; i++) out.push(c[i]);
    else { out.push(...ring); if (closed) out.push(ring[0], ring[1]); }
}

/** `meters` in units of the tile `t` (zoom, x and y), measured at the center of the tile as in MapLibre GL JS (40030174 m is the circumference of the Earth). */
export const units = (meters: number, t: number[]) => meters * EXTENT * 2 ** t[0] / 40030174 / Math.cos(Math.atan(Math.sinh(Math.PI * (1 - (2 * t[2] + 1) / 2 ** t[0]))));

/**
 * The direction (as `facing` of `tessellateExtrusion` in tile.ts) of the wall that ends at point s + k of the ring of `c`
 * from s to e, at its end next to the wall k + `o` (-1 or 1), with `out` the side of the outside. The light blends across
 * a rounded corner as in MapLibre GL JS (`smoothNormal`): at a turn of less than 35 degrees the two walls share the
 * normal of the wall that is twice as long as the other, or else the sum of the two normals. A wall on the edge of the
 * tile or of length 0 is not a neighbor. (A closed ring has its first point again at its end.)
 */
export function facing(c: ArrayLike<number>, s: number, e: number, out: number, k: number, o: number) {
    const m = e - s - +(e - s > 1 && c[s * 2] === c[e * 2 - 2] && c[s * 2 + 1] === c[e * 2 - 1]);
    // The outward normal of the wall that ends at point s + k, as long as the wall.
    const wall = (k: number) => {
        const i = s + (k % m + m) % m, j = s + ((k - 1) % m + m) % m, x = (c[i * 2 + 1] - c[j * 2 + 1]) * out, y = -(c[i * 2] - c[j * 2]) * out;
        return (x || y) && !edge(c, i, j) ? [x, y] : undefined;
    };
    let [x, y] = wall(k)!;
    const q = wall(k + o), l = Math.hypot(x, y), r = q ? Math.hypot(q[0], q[1]) : 0;
    if (q && x * q[0] + y * q[1] >= 0.81915 * l * r && l < 2 * r) { if (r >= 2 * l) x = 0, y = 0; x += q[0]; y += q[1]; }
    return Math.atan2(y, x) + Math.PI;
}
