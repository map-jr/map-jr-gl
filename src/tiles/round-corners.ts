// The part `corners` of the worker (see parts.ts): fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance,
// which only some styles use (#1693, #3802). The method follows MapLibre GL JS 6.21 (the file round_polygon_corners.ts of its buckets, BSD-3-Clause).
// It also has the seed of `geometrySeed` (`seedParts`), which only some sources use (#5533).
import {EXTENT} from '../geo/geo.ts';
import type {Geometry, TileFeature} from './tile.ts';

/** Whether the side from point i to point j of `c` lies on the edge of the tile, where the tile cut the polygon (as `isBoundaryEdge` of MapLibre GL JS). */
const edge = (c: ArrayLike<number>, i: number, j: number) => c[i * 2] === c[j * 2] && (c[i * 2] < 0 || c[i * 2] > EXTENT) || c[i * 2 + 1] === c[j * 2 + 1] && (c[i * 2 + 1] < 0 || c[i * 2 + 1] > EXTENT);

/**
 * fill-extrusion-rounded-corner-distance and fill-rounded-corner-distance: pushes the ring of `c` from point `start` to `end` to `out` with each corner
 * cut by an arc of radius `r` (units of the tile), as MapLibre GL JS 6.21 does (`roundRing`). The radius is at most a
 * fifth of each side of the corner, and the arc has a point at each 30 degrees or less. A corner of less than 5 degrees or
 * of more than 175, a corner on an edge where the tile cut the polygon and a side of length 0 stay as they are. The points
 * lie on whole units, for a fill and an extrusion alike (`snapToIntegerGrid`), and a point equal to the one before it is left out.
 */
export function roundRing(c: ArrayLike<number>, start: number, end: number, r: number, out: number[]) {
    const closed = c[start * 2] === c[end * 2 - 2] && c[start * 2 + 1] === c[end * 2 - 1], n = end - start - +closed;
    const at = (i: number) => start + (i + n) % n, x = (i: number) => c[at(i) * 2], y = (i: number) => c[at(i) * 2 + 1];
    const ring: number[] = [], push = (px: number, py: number) => {
        px = Math.round(px); py = Math.round(py);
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

/**
 * The seed of a polygon, a line or a point, for `geometrySeed` of a vector source (#2967, #2989): a whole number from
 * 0 to 2^32 - 1 that is the same for the polygon in each tile that shows it, and at each zoom that shows the same
 * tile. `c` has the points of the outer ring (or of the line, or the point) from `start` to `end`, in tile units, and
 * `at` is the tile (zoom, x and y). A point is its place alone, so that a point in the buffer of a tile has the seed
 * that it has in its own tile. A line (`line`) follows the rules below with one change, because a wide line in the
 * buffer of a tile is drawn into the tile: a line with a point closer to an edge than 1/64 of the tile, on either side
 * of it, counts only its points in that band, also when the line lies within the tile, because the next tile has only
 * those. Only the first such edge counts, left or right before top or bottom, so the pieces of a line near a corner
 * can differ.
 *
 * The seed is made from the place in the world of the smallest point of the ring (by x, then y). A polygon that lies
 * within the tile is whole in the tile, and its largest point goes into the seed too, so that two polygons that share
 * a corner differ. A polygon that reaches past an edge of the tile can be clipped at the buffer of the tile, and the
 * next tile has another piece of it. Both tiles have the points that are closer to that edge than 1/64 of the tile
 * when the buffer of the tiles is at least that wide (64 of 4096 units, as in OpenMapTiles), so only those points
 * count. Without such a point (a long wall crosses the edge), all points count, and the pieces can differ. They can
 * also differ with a narrower buffer, and for a polygon that reaches past two opposite edges of a tile. The place is
 * taken modulo the width of the world, so the tiles on both sides of the antimeridian agree.
 */
export function ringSeed(c: ArrayLike<number>, start: number, end: number, at: number[], line?: boolean): number {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = start; i < end; i++) { const x = c[i * 2], y = c[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    // (A line counts the band on each side of an edge, and only one edge: see above.)
    const b = line ? EXTENT / 64 : 0, ex = x0 < b ? 0 : x1 > EXTENT - b ? EXTENT : NaN, ey = line && ex === ex ? NaN : y0 < b ? 0 : y1 > EXTENT - b ? EXTENT : NaN;
    const both = line || ex !== ex && ey !== ey && end - start > 1;
    let lo = -1, hi = -1;
    for (const near of [true, false]) {
        for (let i = start; i < end; i++) {
            const x = c[i * 2], y = c[i * 2 + 1];
            if (near && (Math.abs(x - ex) >= EXTENT / 64 || Math.abs(y - ey) >= EXTENT / 64)) continue;
            if (lo < 0 || x < c[lo * 2] || x === c[lo * 2] && y < c[lo * 2 + 1]) lo = i;
            if (hi < 0 || x > c[hi * 2] || x === c[hi * 2] && y > c[hi * 2 + 1]) hi = i;
        }
        if (lo >= 0) break;
    }
    // (The place in units of a tile of zoom 20: a point of a tile of a lower zoom is a whole number there.)
    const k = 2 ** (20 - at[0]);
    let h = 1;
    for (const v of [(at[1] * EXTENT + c[lo * 2]) * k, (at[2] * EXTENT + c[lo * 2 + 1]) * k, both ? (at[1] * EXTENT + c[hi * 2]) * k : 0, both ? (at[2] * EXTENT + c[hi * 2 + 1]) * k : 0]) {
        h = Math.imul(h ^ Math.round(v), 0x9E3779B1);
        h ^= h >>> 15;
    }
    return h >>> 0;
}

/** The parts of a feature of a source with `geometrySeed`, each with its seed, and their geometry in `geometries` (see `seeded` in `buildTile`). `area` is `ringArea`. */
export function seedParts(f: TileFeature, g: Geometry, at: number[], geometries: Map<TileFeature, Geometry>, area: (c: ArrayLike<number>, start: number, end: number) => number): TileFeature[] {
    const parts: TileFeature[] = [], c = g.coords, properties = {...f.properties};
    let part: Geometry | undefined;
    // (Each ring of a point or a line is a part. An outer ring turns as the first ring of the feature does, and the rings after it that turn the other way are its holes: see `eachPolygon`.)
    for (let r = g.r0, start = g.p0, outer = 0; r < g.r1; start = g.ringEnds[r++]) {
        const end = g.ringEnds[r], sign = f.type === 3 ? Math.sign(area(c, start, end)) : 1;
        if (sign && sign === (outer ||= sign)) {
            geometries.set(parts[parts.push({type: f.type, id: f.id, index: f.index, properties, whole: f, seed: ringSeed(c, start, end, at, f.type === 2), geometry: () => 0}) - 1], part = {coords: [], ringEnds: [], p0: 0, r0: 0, r1: 0});
        }
        if (!part) continue;
        for (let i = start * 2; i < end * 2; i++) part.coords.push(c[i]);
        part.r1 = part.ringEnds.push(part.coords.length / 2);
    }
    return parts;
}
