import {type TileID, EXTENT, apply} from '../geo/geo.ts';
import {skyHorizon} from '../geo/sky-horizon.ts';
import {type EngineTransform as Transform, tileProjector} from '../geo/engine-transform.ts';
import {screenTranslate, type CompiledLayer} from '../style/style.ts';
import {type Batch, type Geom, type TileImage, type TileIR, LINE_CAPS, LINE_JOINS, earcut, eachPolygon} from '../tiles/tile.ts';
import type {Light, Sprite} from '../style/style.ts';
import type {Sky} from '../style/resolve.ts';
import type {Placed, RenderItem} from '../labels/placement.ts';
import {lineMiddle, BASELINE, EM, LOCAL_DROP, UPRIGHT, type ShapedLine, type Glyph} from '../labels/text.ts';
import {escapeXML, parseSVG, svgSize} from '../style/markers.ts';
import {cleanSVG} from './clean-svg.ts';
import {joinLines} from './join-lines.ts';
import {cutGlobe, disc, halo, horizonOf, onGlobe} from './horizon.ts';
import {cssFamilies, splitFontKey} from '../style/resolve.ts';
import {type RGBA, IMAGE_OR, colorT, paintT, compileProp} from '../style/expr.ts';

/**
 * The path units of a pixel on the screen of a tilted view, where `cut` and `hide` work. The paths are written at the
 * `precision` of the scene, `R` path units for each pixel.
 */
const Q = 2;
// (A loop, not `map` and `join`: see `box` in `svgParts`, #3372.)
const hex = (c: ArrayLike<number>, scale = 255) => {
    let s = '#';
    for (let i = 0; i < 3; i++) s += Math.round(c[i] * scale).toString(16).padStart(2, '0');
    return s;
};
const num = (v: number) => String(Math.round(v * 100) / 100);
/**
 * How far above its baseline the vertical origin of an upright glyph is, in ems, in a CJK font: the top of its ideographic em
 * box (`sTypoAscender` 880 of 1000 in Noto Sans CJK and Source Han Sans, and the origin that their `vmtx` gives). The
 * browser puts it at the `y` of a run of vertical text (#3462).
 */
const VERTICAL_ORIGIN = 0.88;
// The values of `*-layer-blend` of the style specification (other than `normal`); any other text is not written into the SVG.
const BLENDS = new Set('multiply color luminosity plus-lighter screen overlay difference exclusion soft-light hard-light darken lighten color-dodge color-burn hue saturation'.split(' '));
const alpha = (name: string, a: number) => a < 0.999 ? ` ${name}="${num(a)}"` : '';
/** The `stroke-linecap` of a line-cap. SVG puts the cap on every dash: as in MapLibre GL JS, the dashes of a line with a square cap are butt dashes (#2175). */
const linecap = (cap: string | undefined, dash: unknown) => cap === 'round' || cap === 'square' && !dash ? ` stroke-linecap="${cap}"` : '';
/** The `stroke-linejoin` of a line-join, or the `stroke-miterlimit` of a miter join. */
const linejoin = (join: string | undefined, miterLimit: number | undefined) => join === 'round' || join === 'bevel' ? ` stroke-linejoin="${join}"` : ` stroke-miterlimit="${num(+(miterLimit ?? 2) || 2)}"`;

/**
 * Path data for one feature, or '' when nothing of it would be visible. `box` is the viewport in path units;
 * `minSize` and `tol` (path units) drop features and vertices too small to see at this scale. A path unit is `1 / u` tile
 * units; `P` puts the points of a ring (tile units) on the screen of a tilted view instead (see `cut`), and `u` is then the
 * path units of one unit of `cut`. `G` gets the points of each ring that is visible (tile units, after `line-offset`).
 * A ring of a polygon in a line batch ends with `z`, so that its first corner has the join of the others, as in the map (#5313).
 */
function pathData(b: Batch, f: number, close: boolean, box: number[], u: number, minSize: number, tol: number, cap?: Cap, off = 0, P?: (pts: number[], close: boolean) => number[][], G?: (pts: number[]) => void): string {
    const {ringEnds, featEnds} = b.geom, k = b.geom.half ? 0.5 : 1, shut = !close && b.type === 'line' && !!b.closed?.[f];
    let d = '';
    for (let r = f ? featEnds[f - 1] : 0; r < featEnds[f]; r++) {
        const start = r ? ringEnds[r - 1] : 0, end = ringEnds[r];
        // (A flat ring without an offset is read from the tile, with no copy.)
        if (!off && !P && !G) { d += ringData(b.geom.coords, start * 2, end * 2, k * u, close, box, minSize, tol, cap, true, shut); continue; }
        let pts: number[] = [];
        for (let i = start * 2; i < end * 2; i++) pts.push(b.geom.coords[i] * k);
        if (off) pts = offsetLine(pts, off, shut, b.joins ? LINE_JOINS[b.joins[f]] : b.join, b);
        const s = ringPath(pts, close, box, u, minSize, tol, cap, P, shut);
        d += s;
        if (s) G?.(pts);
    }
    return d;
}

/**
 * The rings to fill for the feature `f`, a line in a fill layer, as a geometry of one feature. The map fills a line with the triangles
 * of earcut, which are its area while the line does not cross itself. A line that crosses itself gets other triangles than the area
 * that SVG fills, so its rings are the triangles (#5252).
 */
function lineArea(b: Batch, f: number): Geom {
    const {coords, half} = b.geom, out: number[] = [], ends: number[] = [];
    const add = (p: ArrayLike<number>, at: number[]) => { for (const i of at) out.push(p[i * 2], p[i * 2 + 1]); ends.push(out.length / 2); };
    const area = (p: ArrayLike<number>, at: number[]) => at.reduce((t, i, k) => { const j = at[(k + 1) % at.length]; return t + p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; }, 0);
    eachPolygon(b.geom, f, (p0, p1, holes) => {
        const p = coords.subarray(p0 * 2, p1 * 2), tris = earcut(p, holes), three: number[][] = [], bounds = [0, ...holes, p1 - p0];
        for (let i = 0; i < tris.length; i += 3) three.push(tris.slice(i, i + 3));
        const rings = bounds.slice(1).map((end, i) => Array.from({length: end - bounds[i]}, (_, k) => bounds[i] + k));
        const whole = Math.abs(rings.reduce((t, q) => t + area(p, q), 0)), cut = three.reduce((t, q) => t + Math.abs(area(p, q)), 0);
        for (const q of Math.abs(whole - cut) > 1e-6 * cut ? three : rings) add(p, q);
    });
    return {coords: new (coords.constructor as new (a: number[]) => Int16Array | Float32Array)(out), half, ringEnds: new Uint32Array(ends), featEnds: new Uint32Array([ends.length])};
}

/** The path data of one ring (tile units), as `pathData` describes it. */
function ringPath(pts: number[], close: boolean, box: number[], u: number, minSize: number, tol: number, cap?: Cap, P?: (pts: number[], close: boolean) => number[][], shut = false): string {
    if (!P) return ringData(pts, 0, pts.length, u, close, box, minSize, tol, cap, true, shut);
    let d = '';
    for (const q of P(pts, close)) d += ringData(q, 0, q.length, u, close, box, minSize, tol, cap, false, shut);
    return d;
}

// The work arrays of `ringData`, which grow to the longest ring. (They hold nothing between two calls.)
let nx = new Int32Array(0), pv = nx, hv = nx, ar = new Float64Array(0), hk = ar;

/** The path data of the points `q[from..to)` (`x, y` pairs) times `scale`, in path units, as `pathData` describes it. `shut`: an open ring that ends at its first point gets a `z`. */
function ringData(q: ArrayLike<number>, from: number, to: number, scale: number, close: boolean, box: number[], minSize: number, tol: number, cap?: Cap, clip = true, shut = false): string {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = from; i < to; i += 2) {
        const x = q[i] * scale, y = q[i + 1] * scale;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < box[0] || y1 < box[1] || x0 > box[2] || y0 > box[3] || x1 - x0 < minSize && y1 - y0 < minSize) return '';
    // In a flat view (`clip`), a closed ring that reaches past the viewport (with its margin) is clipped to it, so that the points off screen add no
    // bytes: a tile of a lower zoom (`tileZoomOffset`) covers many times the view (#3716). The edges along the box are off screen.
    if (clip && close && (x0 < box[0] || y0 < box[1] || x1 > box[2] || y1 > box[3])) {
        const pts: number[] = [];
        for (let i = from; i < to; i++) pts.push(q[i]);
        const c = clipBox(pts, box[0] / scale, box[2] / scale, box[1] / scale, box[3] / scale);
        return c.length ? ringData(c, 0, c.length, scale, close, [-Infinity, -Infinity, Infinity, Infinity], 0, tol, cap) : '';
    }
    // The method of Visvalingam (#3636): the vertex whose triangle with its neighbors has the smallest area goes, again and again,
    // while that area is under (tol / 2)² (with a `tol` of 0 or less, none goes). A spike or a zigzag is a thin triangle, so it goes before a corner of the outline. The
    // first and the last point stay. `N` links the vertices that are left, and a heap orders them by `A`, twice the area in the
    // units of `q` (an entry whose key is no longer the area of its vertex is skipped). The area is the base (from neighbor to
    // neighbor) times the distance of the vertex from the base segment, not from its line: where a line turns back past a
    // neighbor (a dead end, 14,-16 → 14,16 → 14,0), the triangle is flat, but the vertex is far from the base and stays.
    const m = (to - from) / 2, lim = tol > 0 ? tol * tol / scale / scale / 2 : 0;
    if (nx.length < m) { nx = new Int32Array(m * 2); pv = new Int32Array(m * 2); ar = new Float64Array(m * 2); hv = new Int32Array(m * 6); hk = new Float64Array(m * 6); }
    // (Locals: a module variable is slower to read.)
    const N = nx, V = pv, A = ar, H = hv, K = hk;
    const tri = (i: number) => {
        const x = q[from + i * 2], y = q[from + i * 2 + 1], ax = q[from + V[i] * 2], ay = q[from + V[i] * 2 + 1];
        const ex = q[from + N[i] * 2] - ax, ey = q[from + N[i] * 2 + 1] - ay, vx = x - ax, vy = y - ay, e = ex * ex + ey * ey, t = vx * ex + vy * ey;
        return t < 0 ? Math.sqrt(e * (vx * vx + vy * vy)) : t > e ? Math.sqrt(e * ((vx - ex) ** 2 + (vy - ey) ** 2)) : Math.abs(ex * vy - ey * vx);
    };
    let h = 0;
    // (Only a vertex under the limit goes into the heap: the area of one over it changes only when a neighbor goes, and then
    // the vertex is pushed again.)
    const push = (i: number, v: number) => {
        A[i] = v;
        if (v >= lim) return;
        let c = h++;
        for (let p; c && K[p = c - 1 >> 1] > v; c = p) { H[c] = H[p]; K[c] = K[p]; }
        H[c] = i; K[c] = v;
    };
    for (let i = 0; i < m; i++) { N[i] = i + 1; V[i] = i - 1; }
    for (let i = 1; i < m - 1; i++) push(i, tri(i));
    while (h) {
        const i = H[0], k = K[0], lv = H[--h], lk = K[h];
        let c = 0;
        for (let l; (l = c * 2 + 1) < h; c = l) {
            if (l + 1 < h && K[l + 1] < K[l]) l++;
            if (K[l] >= lk) break;
            H[c] = H[l]; K[c] = K[l];
        }
        H[c] = lv; K[c] = lk;
        if (k !== A[i]) continue;
        // (The area of a neighbor does not fall below that of the vertex that goes, so that the order stays.)
        const a = V[i], b = N[i];
        N[a] = b; V[b] = a; A[i] = -1;
        if (a) push(a, Math.max(tri(a), k));
        if (b < m - 1) push(b, Math.max(tri(b), k));
    }
    let px = 0, py = 0, ring = '', n = 0, len = 0, sx = 0, sy = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (let i = from; i < to; i = from + N[(i - from) / 2] * 2) {
        const x = Math.round(q[i] * scale), y = Math.round(q[i + 1] * scale);
        if (i === from) { ring = `M${x} ${y}`; n = 1; } else if (x !== px || y !== py) {
            const dx = x - px, dy = y - py;
            ring += dy === 0 ? `h${dx}` : dx === 0 ? `v${dy}` : `l${dx} ${dy}`;
            if (n++ === 1) { sx = px; sy = py; ax = x; ay = y; }
            // (The length is for the caps only: `Math.hypot` allocates in V8, and most rings have no cap.)
            if (cap) len += Math.hypot(dx, dy);
            bx = px; by = py;
        } else continue;
        px = x; py = y;
    }
    // (A piece of a ring that the horizon or nearer ground cuts does not end at its first point, and stays open.)
    shut &&= n > 2 && px === Math.round(q[from] * scale) && py === Math.round(q[from + 1] * scale);
    if (cap && n >= 2 && !close && !shut) cap.e += capEnds(cap, sx, sy, ax, ay, bx, by, px, py, len);
    return n >= (close ? 3 : 2) ? (close || shut ? ring + 'z' : ring) : '';
}

/**
 * With 3D terrain: the zoom level of the coarsest raster tile of `items` that meets each side of the tile `id` (left, right, top, bottom),
 * or the zoom of `id` where no coarser tile meets that side.
 */
export function sideZooms(items: {id: TileID}[], id: TileID): number[] {
    return [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => {
        let z = id.z;
        for (const o of items) {
            const f = 2 ** (id.z - o.id.z);
            if (o.id.z < z && o.id.w === id.w && o.id.x === Math.floor((id.x + dx) / f) && o.id.y === Math.floor((id.y + dy) / f)) z = o.id.z;
        }
        return z;
    });
}

/**
 * With 3D terrain: the height in meters at a point of a raster tile cell, or `undefined` inside the tile. A point on a side of the tile
 * that meets a coarser tile (`zooms` from `sideZooms`) takes its height on the straight line between the points of the grid of `cells`
 * by `cells` of the coarser tile, as the coarser tile is drawn, so that the two tiles meet on one line and leave no gap (#3305).
 */
export function edgeHeight(tr: Transform, id: TileID, zooms: number[], x: number, y: number, cells = 8): number | undefined {
    const side = x <= 0 ? 0 : x >= EXTENT ? 1 : y <= 0 ? 2 : y >= EXTENT ? 3 : -1;
    if (side < 0 || zooms[side] >= id.z) return undefined;
    const n = 2 ** id.z, step = 2 ** (id.z - zooms[side]) / cells, vertical = side < 2, fix = side & 1;
    const at = (r: number) => tr.heightAt!((id.x + (vertical ? fix : r)) / n, (id.y + (vertical ? r : fix)) / n);
    const t = (vertical ? y : x) / EXTENT, k = Math.min(Math.floor(t / step), Math.round(1 / step) - 1), h0 = at(k * step), h1 = at((k + 1) * step);
    return h0 + (h1 - h0) * (t / step - k);
}

/** Whether `cut` cuts a closed ring of the tile `id` in strips or at the edge of the world (on the globe, below zoom 2 or at the edge). */
const splits = (tr: Transform, id: TileID) => !!tr.globeness && (id.z < 2 || !id.y || id.y === 2 ** id.z - 1);

/** A ring (tile units) clipped to a box (Sutherland-Hodgman): a point on a side of the box is exactly on it. */
function clipBox(pts: number[], x0: number, x1: number, y0: number, y1: number): number[] {
    for (const [axis, bound, below] of [[0, x0, 0], [0, x1, 1], [1, y0, 0], [1, y1, 1]]) {
        const out: number[] = [], n = pts.length / 2, inside = (i: number) => below ? pts[i * 2 + axis] <= bound : pts[i * 2 + axis] >= bound;
        for (let i = 0, j = n - 1; i < n; j = i++) {
            if (inside(i) !== inside(j)) {
                const t = (bound - pts[j * 2 + axis]) / (pts[i * 2 + axis] - pts[j * 2 + axis]), p = [0, 1].map(k => k === axis ? bound : pts[j * 2 + k] + (pts[i * 2 + k] - pts[j * 2 + k]) * t);
                out.push(p[0], p[1]);
            }
            if (inside(i)) out.push(pts[i * 2], pts[i * 2 + 1]);
        }
        pts = out;
    }
    return pts;
}

/** A factor rounded to a 32nd, at least 1/32. */
const r32 = (v: number) => Math.max(1, Math.round(v * 32)) / 32;

/**
 * The line `f` of the tile `id` in a tilted view, in pieces of about one width on the screen (#2570). The map widens a line on
 * the ground (by `lineScale` over the scale of the tile, as the line shader of gl.ts), so the view foreshortens it across the
 * line and makes it thinner farther from the camera, and it lays the dashes on the ground too. The line is cut every 256 tile
 * units, or for a dashed line at each multiple of its period `per` (tile units) of at least 32 units, counted from the start of
 * the ring. Each part gives its width across its direction on the screen and its length along it, from the Jacobian of the
 * projection at its middle. The parts whose widths round to the same step of 2^(1/8) make one piece. A new piece starts only at
 * a cut, so each piece of a dashed line starts at the start of a period, as the dashes of SVG start again in each piece. A
 * piece has the means of the factors of its parts, weighted by their length on the screen and rounded to a 32nd. The result
 * has, for each piece, the factor of the width, the factor of the dashes, the geometry (one feature) and its two sums, whose
 * quotient over `scale` is the factor of the whole line (#3427). With `one` the line is one piece of whole segments, with
 * the width factor for its dashes too and the geometry of the batch.
 */
function tiltPieces(tr: Transform, id: TileID, b: Batch, f: number, scale: number, per: number, one?: boolean): [number, number, Geom, number, number][] {
    const {coords, ringEnds, featEnds} = b.geom, k = b.geom.half ? 0.5 : 1, at = tileProjector(tr, id), near = tr.cameraDistance / 10, L = one ? Infinity : per ? per * Math.ceil(32 / per) : 256;
    const p: [number, number, number] = [0, 0, 0], g = tr.globeness, n = 2 ** id.z, c0 = Math.cosh(Math.PI * (1 - 2 * tr.my));
    const by = new Map<number, [number, number, number, number[][]]>(), t: number[] = [];
    // (`first`: the first piece of the ring with its step and a pixel of the screen along its direction.)
    let first: [number[], number, number, number] | undefined;
    for (let r = f ? featEnds[f - 1] : 0; r < featEnds[f]; r++) for (let i = r ? ringEnds[r - 1] : 0, last = NaN, s = 0, hold: number[] | null = null; i < ringEnds[r] - 1; i++) {
        if (!s) first = undefined;
        const x = coords[i * 2] * k, y = coords[i * 2 + 1] * k, dx = coords[i * 2 + 2] * k - x, dy = coords[i * 2 + 3] * k - y, l = Math.hypot(dx, dy);
        t.length = 0; t.push(0);
        if (!l) continue;
        for (let u = Math.floor(s / L + 1) * L; u < s + l; u += L) t.push((u - s) / l);
        t.push(1);
        for (let j = 0; j < t.length - 1; j++) {
            const mx = x + dx * (t[j] + t[j + 1]) / 2, my = y + dy * (t[j] + t[j + 1]) / 2, ux = dx / l, uy = dy / l, [x0, y0, d0] = at(mx, my, p), [x1, y1, d1] = at(mx + ux, my + uy, p), ax = x1 - x0, ay = y1 - y0, [x2, y2, d2] = at(mx - uy, my + ux, p);
            // (A part nearer than the near plane, which `cut` cuts off, goes with the part before it, or else with the part after it.)
            if (Math.min(d0, d1, d2) < near) { if (one) continue; if (last === last) by.get(last)![3].at(-1)!.push(x + dx * t[j + 1], y + dy * t[j + 1]); else hold ??= [x + dx * t[j], y + dy * t[j]]; continue; }
            const A = Math.hypot(ax, ay), C = Math.abs(ax * (y2 - y0) - ay * (x2 - x0)) * (1 - g + g * Math.cosh(Math.PI * (1 - 2 * (id.y + my / EXTENT) / n)) / c0), lj = l * (t[j + 1] - t[j]);
            const q = one ? 0 : !j && s % L && last === last ? last : Math.round(Math.log2(C / A / scale) * 8);
            let e = by.get(q);
            if (!e) by.set(q, e = [0, 0, 0, []]);
            // (With `one` the caller draws the line as it is and needs no geometry.)
            if (!one) {
                // (The piece before a joint goes on by a pixel on the screen, so that the soft ends of the two pieces leave no light seam.)
                if (q !== last && last === last) { const z = by.get(last)![3].at(-1)!, m = z.length; z[m - 2] += ux / A; z[m - 1] += uy / A; }
                if (q !== last) e[3].push(hold ?? [x + dx * t[j], y + dy * t[j]]);
                first ??= [e[3].at(-1)!, q, ux / A, uy / A];
                e[3][e[3].length - 1].push(x + dx * t[j + 1], y + dy * t[j + 1]);
            }
            hold = null;
            e[0] += C * lj; e[1] += A * lj; e[2] += A * A * lj; last = q;
        }
        s += l;
        // The ring of a polygon goes on from its last piece to its first, so that the corner there has a join (#5313).
        if (b.closed?.[f] && i === ringEnds[r] - 2 && first && last === last && !per) {
            const [p, q, px, py] = first, lines = by.get(q)![3], z = by.get(last)![3].at(-1)!, m = z.length;
            if (z === p || z[m - 2] !== p[0] || z[m - 1] !== p[1]) continue;
            if (q === last) { z.push(...p.slice(2)); lines.splice(lines.indexOf(p), 1); } else z.push(p[0] + px, p[1] + py);
        }
    }
    return [...by.values()].map(([c, a, aa, rings]) => {
        if (one) return [r32(c / a / scale), r32(c / a / scale), b.geom, c, a];
        const ends = [0];
        for (const q of rings) ends.push(ends[ends.length - 1] + q.length / 2);
        return [r32(c / a / scale), r32(aa / a / scale), {coords: new Float32Array(rings.flat()), ringEnds: new Uint32Array(ends.slice(1)), featEnds: new Uint32Array([rings.length])}, c, a];
    });
}

/**
 * The points of a ring of the tile `id` (tile units, `x, y` pairs) on the screen of a tilted view, in path units (`Q`
 * for each pixel). The ring is cut where it comes nearer to the camera than a tenth of the camera distance (the near
 * plane), so that no point behind the camera is drawn: a closed ring stays one ring, and an open line can fall into pieces.
 */
function cut(tr: Transform, id: TileID, pts: number[], close: boolean, strip?: 1, hide?: Hide): number[][] {
    // On the globe a ring of a tile of zoom 0 or 1 is cut in strips of at most a quarter of the world, so that a ring that
    // goes around a pole is a simple area on the sphere, which `cutGlobe` closes along the horizon. In a tile at the north
    // or south edge of the world the ring is cut at that border, and an edge on it goes on to the pole, so that the cap of
    // the pole has the fill of the features that reach the border, as the map draws it (`subdivide.ts`; #3366). (The other
    // sides keep a margin, so that the clip of the tile, which reaches past it, has no gap along them; at zoom 0 the two sides
    // are the antimeridian, where a margin would be drawn twice.)
    const g = 2 ** id.z, w = Math.min(EXTENT, EXTENT * g / 4), m = id.z ? 64 : 0;
    if (close && !strip && splits(tr, id)) {
        const out: number[][] = [];
        for (let x = 0; x < EXTENT; x += w) {
            const r = clipBox(pts, x || -m, x + w < EXTENT ? x + w : EXTENT + m, id.y ? -64 : 0, id.y < g - 1 ? EXTENT + 64 : EXTENT), q: number[] = [];
            for (let i = 0, k = r.length / 2; i < k; i++) {
                const j = (i + 1) % k, y = r[i * 2 + 1], pole = id.y === 0 && y === 0 && r[j * 2 + 1] === 0 ? -EXTENT * g : id.y === g - 1 && y === EXTENT && r[j * 2 + 1] === EXTENT ? EXTENT * (g + 1) : 0;
                q.push(r[i * 2], y);
                if (pole) q.push(r[i * 2], pole, r[j * 2], pole);
            }
            if (q.length > 4) out.push(...cut(tr, id, q, true, 1));
        }
        return out;
    }
    // With 3D terrain an edge follows the ground: it gets a point every 256 tile units (#3212). On the globe an edge follows
    // the sphere: it gets a point every 1/128 of the world (about 2.8° of longitude), and it is cut at the horizon (#3216).
    const step = Math.min(tr.heightAt ? 256 : Infinity, tr.globeness ? 64 * 2 ** id.z : Infinity);
    if (step < Infinity) {
        const d: number[] = [], m = pts.length / 2;
        for (let i = 0; i < m; i++) {
            const j = i + 1 < m ? i + 1 : close ? 0 : i, x = pts[i * 2], y = pts[i * 2 + 1], dx = pts[j * 2] - x, dy = pts[j * 2 + 1] - y, k = Math.ceil(Math.hypot(dx, dy) / step) || 1;
            for (let s = 0; s < k; s++) d.push(x + dx * s / k, y + dy * s / k);
        }
        pts = d;
    }
    if (tr.globeness) return cutGlobe(tr, id, pts, close, Q);
    const out: number[][] = [], near = tr.cameraDistance / 10, at = tileProjector(tr, id), p: [number, number, number] = [0, 0, 0];
    // An edge with a covered end gets a point every 4 pixels on the screen, so that the part of it that is covered
    // follows the edge of the ground in front (`hide`) and does not cut below it on a straight line.
    if (hide) {
        const m = pts.length / 2, sc: number[][] = [], d: number[] = [];
        for (let i = 0; i < m; i++) { at(pts[i * 2], pts[i * 2 + 1], p); sc.push([p[0], p[1], +(p[2] >= near && !!hide(p[0] * Q, p[1] * Q, p[2]))]); }
        for (let i = 0; i < m; i++) {
            const j = i + 1 < m ? i + 1 : close ? 0 : i, a = sc[i], b = sc[j], k = a[2] || b[2] ? Math.min(64, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)) || 1 : 1;
            for (let t = 0; t < k; t++) d.push(pts[i * 2] + (pts[j * 2] - pts[i * 2]) * t / k, pts[i * 2 + 1] + (pts[j * 2 + 1] - pts[i * 2 + 1]) * t / k);
        }
        pts = d;
    }
    const n = pts.length / 2;
    // Each point is projected once (#3348): its screen point in `sp` and its depth in `dp`.
    const sp = new Float64Array(n * 2), dp = new Float64Array(n);
    for (let i = 0; i < n; i++) { at(pts[i * 2], pts[i * 2 + 1], p); sp[i * 2] = p[0] * Q; sp[i * 2 + 1] = p[1] * Q; dp[i] = p[2]; }
    let piece: number[] = [], gone: number[] | undefined;
    for (let i = 0; i < n; i++) {
        const j = close ? (i || n) - 1 : i - 1, a = dp[i], b = j < 0 ? a : dp[j];
        // (The depth is linear on the ground, so the point where an edge meets the near plane is found on the ground.)
        if (a < near !== b < near) {
            const t = (near - b) / (a - b);
            at(pts[j * 2] + (pts[i * 2] - pts[j * 2]) * t, pts[j * 2 + 1] + (pts[i * 2 + 1] - pts[j * 2 + 1]) * t, p);
            piece.push(p[0] * Q, p[1] * Q);
        }
        // A point that nearer ground covers goes onto the edge of that ground (`hide`): a closed ring keeps it there, and an
        // open line ends there and starts again there where it comes out.
        const h = a >= near ? hide?.(sp[i * 2], sp[i * 2 + 1], a) : undefined;
        if (a < near) { gone = undefined; if (!close && piece.length) { out.push(piece); piece = []; } }
        else if (!h) { if (gone) piece.push(...gone); piece.push(sp[i * 2], sp[i * 2 + 1]); gone = undefined; }
        else if (close) piece.push(...h);
        else { if (piece.length) { piece.push(...h); out.push(piece); piece = []; } gone = h; }
    }
    if (piece.length) out.push(piece);
    return out;
}

/** The point on the screen (path units) where a point of the ground at `x`, `y` (path units) and `depth` goes, when nearer ground covers it. */
type Hide = (x: number, y: number, depth: number) => number[] | undefined;

/**
 * With 3D terrain and a pitch of 20 to 90 degrees: the `Hide` of the ground of the view (#3304). The map hides the ground
 * behind a ridge with its depth buffer. The server render moves each point of a fill or a line that nearer ground covers
 * up, along the vertical line through the point, onto the line of sight over that ground, so that the ridge is drawn
 * over what lies behind it. A point is covered when nearer ground in the same vertical plane through the camera rises
 * higher, as seen from the camera, than the point does. The planes are taken about 4 pixels apart at the bottom of the
 * screen, and in each plane the ground is taken at distances 2% apart, on the first point that asks for that plane.
 * (At a lower pitch the ground would need a slope of more than 50 degrees to hide anything.)
 */
function hider(tr: Transform): Hide | undefined {
    const P = tr.pitch * Math.PI / 180, pc = Math.cos(P), ps = Math.sin(P);
    if (!tr.heightAt || tr.globeness || tr.pitch < 20 || tr.pitch >= 90) return;
    const r = tr.roll * Math.PI / 180, rc = Math.cos(r), rs = Math.sin(r), b = tr.bearing * Math.PI / 180, bc = Math.cos(b), bs = Math.sin(b);
    const d = tr.cameraDistance, ws = tr.worldSize, ppm = tr.pixelsPerMetre, top = d * pc, at = tr.heightAt, near = d / 10;
    // A point of the screen (path units) and its depth as [rx, ry, z]: the ground before the bearing and the pitch, and
    // the height, in pixels about the map center (see `view` of geo.ts, whose steps this undoes).
    const un = (x: number, y: number, depth: number) => {
        x = x / Q - tr.cx; y = y / Q - tr.cy;
        const X = rc * x - rs * y, Y = rs * x + rc * y, A = Y * depth / d, B = d - depth;
        return [X * depth / d, A * pc + B * ps, B * pc - A * ps];
    };
    // The planes through the camera by the tangent `q` of their angle from the view direction, and the distances on the
    // ground from the camera, from the corners of the screen (on the ground at the height of the center, below the horizon).
    let q0 = Infinity, q1 = -Infinity, s0 = Infinity, s1 = 0;
    for (const [x, y] of [[0, 0], [tr.width, 0], [0, tr.height], [tr.width, tr.height]]) {
        const X = x - tr.cx, Y = Math.max(rs * X + rc * (y - tr.cy), -tr.horizon()), ry = Y * d / (pc * d + Y * ps), s = d * ps - ry, q = (rc * X - rs * (y - tr.cy)) * (d - ry * ps) / d / s;
        q0 = Math.min(q0, q); q1 = Math.max(q1, q); s0 = Math.min(s0, s); s1 = Math.max(s1, s);
    }
    const n = Math.ceil(tr.width / 4), dq = (q1 - q0) / n || 1, planes = new Map<number, Float64Array>();
    // The plane `i`: for each distance, the highest angle above the line from the camera at that height of the ground
    // nearer than it (from half the distance of the nearest corner, to catch ground below the screen that rises into it).
    const plane = (i: number) => {
        let o = planes.get(i);
        if (o) return o;
        const q = q0 + i * dq, k = Math.ceil(Math.log(s1 / s0 * 2) / Math.log(1.02)) + 1;
        o = new Float64Array(k);
        for (let j = 0, s = s0 / 2, e = -Infinity; j < k; j++, s *= 1.02) {
            const rx = q * s, ry = d * ps - s;
            const z = (at(tr.mx + (bc * rx - bs * ry) / ws, tr.my + (bs * rx + bc * ry) / ws) - tr.elevation) * ppm;
            if (d - ry * ps - z * pc > near) e = Math.max(e, (z - top) / s);
            o[j] = e;
        }
        planes.set(i, o);
        return o;
    };
    return (x, y, depth) => {
        const [rx, ry, z] = un(x, y, depth), s = d * ps - ry, t = (rx / s - q0) / dq, i = Math.floor(t), j = Math.floor(Math.log(s * 0.99 / (s0 / 2)) / Math.log(1.02));
        if (s <= 0 || j < 0) return;
        // (The highest angle of the ground before the point, between the two planes on either side of it.)
        const g = (o: Float64Array) => o[Math.min(j, o.length - 1)], e = g(plane(i)) * (i + 1 - t) + g(plane(i + 1)) * (t - i);
        if ((z - top) / s >= e - 1 / d) return;
        const Z = top + e * s, D = d - ry * ps - Z * pc, X = rx * d / D, Y = (ry * pc - Z * ps) * d / D;
        return [(rc * X + rs * Y + tr.cx) * Q, (rc * Y - rs * X + tr.cy) * Q];
    };
}

/**
 * For each feature of a batch, 0 when its bounding box overlaps the box of no other feature (#3311), and otherwise a set
 * from 1 up in which no two boxes overlap (#3629): the features of one set can share a path and still darken where they
 * overlap a feature of another set. A sweep over the boxes sorted by their left edge, so that thousands of features apart
 * from each other cost about a sort.
 */
function overlaps(b: Batch): Uint32Array {
    const {coords, ringEnds, featEnds} = b.geom, n = featEnds.length, bx = new Float64Array(n * 4), out = new Uint32Array(n), near: number[][] = [];
    for (let f = 0, r = 0; f < n; f++) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (; r < featEnds[f]; r++) for (let i = r ? ringEnds[r - 1] : 0; i < ringEnds[r]; i++) {
            const x = coords[i * 2], y = coords[i * 2 + 1];
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        bx.set([x0, y0, x1, y1], f * 4);
    }
    const order = Array.from({length: n}, (_, i) => i).sort((p, q) => bx[p * 4] - bx[q * 4]);
    let active: number[] = [];
    for (const f of order) {
        active = active.filter(g => bx[g * 4 + 2] > bx[f * 4]);
        for (const g of active) if (bx[g * 4 + 1] < bx[f * 4 + 3] && bx[f * 4 + 1] < bx[g * 4 + 3]) { (near[f] ??= []).push(g); (near[g] ??= []).push(f); }
        active.push(f);
    }
    // (The smallest set that no feature of its overlaps has, in the order of the features.)
    for (let f = 0; f < n; f++) if (near[f]) { const used = new Set(near[f].map(g => out[g])); let k = 1; while (used.has(k)) k++; out[f] = k; }
    return out;
}

/** The cosine of half a turn of 75 degrees: a sharper corner has a pair of vertices on each side, as in `tessellateLine`. */
const SHARP = Math.cos(75 / 2 * Math.PI / 180), SQRT3 = Math.sqrt(3);

/**
 * `line-offset`: the points `p` of a line moved by `off` (tile units; positive is to the right of the direction of the line),
 * through the middles of the pairs of vertices that the map draws (`tessellateLine`; #5319). A corner moves along its miter.
 * Where it turns more than 120 degrees and gets no miter join (`join` and the limits of the batch), it moves twice the offset
 * along the bisector, eased to the side of each segment for a miter from 3 to 8. A corner that turns more than 75 degrees
 * has a point on each segment, 15 pixels from it, which moves along the segment as far as the corner does. (`simplify` drops
 * these points where the line is straight.) `ring`: the line is a ring of a polygon, whose two ends are one corner.
 */
function offsetLine(p: number[], off: number, ring: boolean, join: string | undefined, {miterLimit, roundLimit, sharp = 0}: Batch): number[] {
    p = p.filter((_, i) => i < 2 || p[i & ~1] !== p[(i & ~1) - 2] || p[i | 1] !== p[(i | 1) - 2]);
    const n = p.length / 2, out: number[] = [], minCos = 1 / Math.max(1, join === 'round' ? roundLimit ?? 1.05 : join === 'bevel' ? 1.05 : miterLimit ?? 2);
    if (n < 2) return p;
    /** The direction and the length of the segment `i`. */
    const seg = (i: number) => { const dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; };
    let [ax, ay, al] = seg(ring ? n - 2 : 0);
    for (let i = 0; i < n; i++) {
        const [bx, by, bl] = i < n - 1 ? seg(i) : ring ? seg(0) : [ax, ay, al], x = p[i * 2], y = p[i * 2 + 1];
        const mx = -ay - by, my = ax + bx, ml = Math.hypot(mx, my), cos = ml / 2, add = (ox: number, oy: number, d = 0, dx = 0, dy = 0) => out.push(x + dx * d + ox * off, y + dy * d + oy * off);
        // (`c`: how far the offset moves the corner and the point near it along their segment, for each unit of the offset.)
        const near = cos < SHARP ? sharp : 0, c = near && cos > 0.125 ? Math.max(-SQRT3, Math.min(SQRT3, (ay * bx - ax * by) / ml / cos)) * Math.min(1, (8 - 1 / cos) / 5) : 0;
        if (near && i && al > 2 * near) add(-ay + c * ax, ax + c * ay, -near, ax, ay);
        if (cos >= Math.min(minCos, 0.5)) add(mx / ml / cos, my / ml / cos);
        else {
            // (`w`: the pairs of a flipbevel are eased to the normal's part across the bisector, 1 / sin of half the turn long.)
            const e = Math.min(1, Math.max(0, (1 / cos - 3) / 5)), w = join === 'round' ? e : e / (1 - cos * cos), t = (2 * (1 - e) - (w > e ? w * cos : 0)) / (ml || 1);
            // (The first corner of a ring starts where its last one ends.)
            if (i) add(mx * t - ay * w, my * t + ax * w);
            add(mx * t - by * w, my * t + bx * w);
        }
        if (near && i < n - 1 && bl > 2 * near) add(-by - c * bx, bx - c * by, near, bx, by);
        [ax, ay, al] = [bx, by, bl];
    }
    return out;
}

/**
 * The extra length of a square cap (path units), the dash pattern in pixels, pixels for each path unit, and the extension
 * paths. `x` leaves out the start (1) or the end (2), and `o` is the dash offset in pixels.
 */
interface Cap {half: number; pat: number[]; px: number; e: string; x?: number; o?: number}

/**
 * MapLibre GL JS extends the two ends of a line with a square cap by half the width, and draws the dashes with butt
 * ends: the start is always in a dash, and the end is in a dash when the length of the line ends inside one (#2177).
 * The extensions are butt-ended segments, drawn without a dash pattern.
 */
function capEnds(c: Cap, sx: number, sy: number, ax: number, ay: number, bx: number, by: number, ex: number, ey: number, len: number): string {
    const seg = (x: number, y: number, tx: number, ty: number) => {
        const l = Math.hypot(tx - x, ty - y) || 1;
        return `M${+(x + (x - tx) * c.half / l).toFixed(2)} ${+(y + (y - ty) * c.half / l).toFixed(2)}L${x} ${y}`;
    };
    const pat = c.pat.length % 2 ? [...c.pat, ...c.pat] : c.pat, period = pat.reduce((t, v) => t + v, 0);
    let at = period > 0 ? (len * c.px + (c.o || 0)) % period : 0, i = 0;
    while (i < pat.length - 1 && at >= pat[i]) at -= pat[i++];
    return (c.x! & 1 ? '' : seg(sx, sy, ax, ay)) + (c.x! & 2 || i % 2 ? '' : seg(ex, ey, bx, by));
}

export interface SVGScene {
    tr: Transform;
    layers: CompiledLayer[];
    items: Map<string, RenderItem<TileIR | TileImage>[]>;
    /**
     * The image, video and canvas sources by id: the image with a map from the unit square to the screen for each copy of
     * the world that shows it, or what the SVG does not draw (for the warning of `skipped`). On the globe, on 3D terrain and with
     * pitch `m` is empty, `g` has the Mercator point of the first corner and the steps from it to the second and the fourth corner,
     * and `ws` has the copies of the world that show it. Outside the globe, `tiles` are the tiles of the view whose cells draw it.
     */
    pictures?: Map<string, {href: string; m: number[][]; g?: number[]; ws?: number[]; tiles?: TileID[]} | string>;
    /** The `hillshade` layers that the server drew into one image of the view (#3637), by id: the image and the part of the view that it covers (x, y, width, height, in pixels). */
    views?: Map<string, {href: string; rect: number[]}>;
    labels: Placed[];
    /** The `sky` of the style: the gradient above the horizon of a view with pitch in Mercator and the fog on the ground, and the atmosphere around the globe. */
    sky?: Record<string, unknown>;
    /** Sprite sheet for icons; `image` may be a URL or a data URI. */
    sprite?: Sprite | null;
    /** The pixel ratio of the sheets of `sprite`: 2 for the `@2x` sheets that `highDensity` loads, else 1. */
    density?: number;
    /** Icons supplied as SVG by name (e.g. generated highway shields); emitted as vector symbols. */
    images?: Map<string, {svg: string; width: number; height: number}>;
    fontFamily: string;
    /** Extra attributes for the root element, e.g. a data attribute the client looks for when hydrating. */
    rootAttrs?: string;
    /** The name of the image for assistive technology (`aria-label`). The default is "Map". */
    label?: string;
    /** Called once for each layer that the SVG leaves out although it is visible at this zoom, with what the SVG does not draw. */
    skipped?: (layerId: string, kind: string) => void;
    /** The `light` of the style, for the atmosphere around the globe. */
    light?: Light;
    /** A first view (`renderFirstView`): the text of labels is written for the scale of the page. */
    firstView?: boolean;
    /** The render applies `map-jr:first-view` (#4577): fills and lines get the coarser defaults of `simplify` and `minSize` (#3412). */
    coarse?: boolean;
    /** The step in pixels to which the points of fills and lines are rounded (#3668). The default is 0.25, and 0.5 in a tilted view. */
    precision?: number;
    /** For each line layer that joins the pieces of its lines (#3660), the cosine of the sharpest turn at which it joins them. */
    joins?: Map<string, number>;
}

/**
 * Raster tiles sit at fractional pixel positions, and each is clipped at its own edge, so the anti-aliased edges of two neighbors
 * add up to less than full coverage and a lighter line shows between them (#388). Each tile reaches half a pixel (in image units)
 * past its right and bottom edge, under the neighbor that is drawn later.
 */
/** The key of `SVGScene.items` before the id of a `hillshade` or `color-relief` layer, whose tiles are images that the server computes (#3210, #647). */
export const HILLSHADE = '\0hillshade:';
/** How far (px) a point of a raster tile of a tilted view may be from its place on the screen before its cell is halved. */
const FIT = 4;
/** How far the clips of the two triangles of a cell reach past the cell, in the unit of the cell (see the raster tiles of a tilted view). */
const EDGES = [0.03, 0.06, 0.12, 0.25, 0.5];
/** How far (px) the point `f` on the screen is from the line through `o` and `e`. */
const across = (o: number[], e: number[], f: number[]) => Math.abs((e[0] - o[0]) * (f[1] - o[1]) - (e[1] - o[1]) * (f[0] - o[0])) / (Math.hypot(e[0] - o[0], e[1] - o[1]) || 1);

const padOf = (m: number[]) => +(1 / (Math.hypot(m[0], m[1]) * Q || 1)).toFixed(3);

/**
 * A convex ring (`x, y` pairs) with each edge moved out by `d`. A corner moves along its miter, which is shortened to the
 * normal of one edge where it would grow longer than four times `d`.
 */
function grow(q: number[], d: number): number[] {
    const m = q.length / 2, out: number[] = [];
    let area = 0;
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; area += q[i * 2] * q[j * 2 + 1] - q[j * 2] * q[i * 2 + 1]; }
    const s = area > 0 ? 1 : -1, n = (i: number) => {
        const j = (i + 1) % m, dx = q[j * 2] - q[i * 2], dy = q[j * 2 + 1] - q[i * 2 + 1], l = Math.hypot(dx, dy) || 1;
        return [s * dy / l, -s * dx / l];
    };
    for (let i = 0; i < m; i++) {
        const [ax, ay] = n((i + m - 1) % m), [bx, by] = n(i), k = 1 + ax * bx + ay * by;
        const [ox, oy] = k > 0.125 ? [(ax + bx) / k, (ay + by) / k] : [bx, by];
        out.push(q[i * 2] + ox * d, q[i * 2 + 1] + oy * d);
    }
    return out;
}

/** An SVG document in parts: the open tag of the root, each definition of `<defs>` (its open tag has the `id`), and the markup after `<defs>`. */
export interface SVGParts {open: string; defs: string[]; body: string}

/**
 * `svg` with `prefix` before each id that its tags define (`id="…"`) and each one that they or a `<style>` element refer to
 * (`url(#…)`, `href="#…"`, `xlink:href="#…"`), so that the ids of two images, or of two maps on one page, do not
 * collide (#3188). The text of other elements and comments stay as they are. It only inserts the prefix, which has no
 * quote, so no id or reference leaves its attribute, and no comment ends sooner (`<!-- id=->`). Its time is linear in the
 * length (a `<` without `>` is one token to the end).
 */
export function scopeIds(svg: string, prefix: string): string {
    let css = false;
    return svg.replace(/<!--[\s\S]*?(?:-->|$)|<[^>]*>?|[^<]+/g, t => {
        if (t.startsWith('<!--')) return t;
        if (/^<\/?style\b/i.test(t)) css = t[1] !== '/' && !t.endsWith('/>');
        return t[0] === '<' || css ? t.replace(/\sid\s*=\s*["']?|url\(\s*(?:["']|&quot;|&#3[49];)?#|\s(?:xlink:)?href\s*=\s*["']?#/g, m => m + prefix) : t;
    });
}

/** The document of the parts. */
export const joinSVG = (p: SVGParts) => `${p.open}<defs>${p.defs.join('')}</defs>${p.body}</svg>`;

/**
 * Serializes one frame as a standalone SVG document. Pure string building: runs on any JavaScript server.
 * @internal Used by `renderToSVG` of `@map-jr/map-jr-gl/server`; not exported from any entry.
 */
export function renderSVG(s: SVGScene): string { return joinSVG(svgParts(s)); }

/**
 * The parts of the SVG of one frame, for `mergeSchemes`, which writes two frames as one document.
 * @internal
 */
export function svgParts(s: SVGScene): SVGParts {
    const {tr} = s, zoom = tr.zoom, tilt = tr.pitch > 0 || !!tr.heightAt || tr.globeness > 0, H = tr.globeness ? horizonOf(tr) : undefined;
    // The paths of fills and lines have `R` path units for each pixel (#3668), and those of a layer with a `precision` of its own
    // `1 / precision` (#3711). A path unit is `1 / unit(it, r)` tile units in a flat view, and in a tilted one `Q / r` of the units of `cut`.
    const R = 1 / (s.precision ?? (tilt ? 0.5 : 0.25)), unit = (it: RenderItem<TileIR | TileImage>, r = R) => tilt ? r / Q : it.scale * r;
    const defs: string[] = [], body: string[] = [];
    const tiers = new Set<number>();
    // Whether the screen points `q` (the corners of a cell, with the distance from the camera) are all behind the near plane, or all
    // past one edge of the view by more than 2 px. (A point behind the camera is on the other side of the screen, so each side is
    // taken times the distance, which is the test of a plane of the view in clip space.)
    const near = tr.cameraDistance / 10, off = (q: number[][]) => q.every(e => e[2] < near) || [0, 1].some(k => q.every(e => (e[k] + 2) * e[2] < 0) || q.every(e => (e[k] - (k ? tr.height : tr.width) - 2) * e[2] > 0));
    // The sky above the horizon line (#3207): the sky starts `skyHorizon()` pixels above the center along the up of the camera, and the
    // map blends sky-color into horizon-color over sky-horizon-blend times half the height, with the square of the distance (drawSky).
    let above = '', horizonPoly = '', fog = '';
    // (On the globe the server draws the atmosphere and no sky: the sky of the map there starts at the edge of the sphere
    // and is drawn only where a ray passes through the atmosphere, see `halo` of horizon.ts and server.md.)
    if (s.sky && tr.pitch > 0 && !tr.globeness) {
        const at = (k: string, kind: 'number' | 'color', def: unknown) => compileProp(s.sky![k], kind, def).eval(zoom) as any;
        const r = tr.roll * Math.PI / 180, nx = -Math.sin(r), ny = Math.cos(r), hz = skyHorizon(tr), px = tr.cx + hz * nx, py = tr.cy - hz * ny;
        const b = (x: number, y: number) => (x - tr.cx) * nx - (y - tr.cy) * ny - hz;
        const band = Math.max(at('sky-horizon-blend', 'number', 0.8), 1e-6) * tr.height / 2, sky = at('sky-color', 'color', '#88c6fc') as RGBA, hor = at('horizon-color', 'color', '#ffffff') as RGBA;
        if ([[0, 0], [tr.width, 0], [tr.width, tr.height], [0, tr.height]].some(([x, y]) => b(x, y) > 0)) {
            const L = 2 * (tr.width + tr.height), pt = (a: number, d: number) => `${num(px + a * ny * L + d * nx * L)} ${num(py + a * nx * L - d * ny * L)}`;
            const stop = (t: number) => { const c = [0, 1, 2, 3].map(i => sky[i] + (hor[i] - sky[i]) * (1 - t) ** 2); return `<stop offset="${t}" stop-color="${hex(c)}"${alpha('stop-opacity', c[3])}/>`; };
            defs.push(`<linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="${num(px)}" y1="${num(py)}" x2="${num(px + band * nx)}" y2="${num(py - band * ny)}">${[0, 0.25, 0.5, 0.75, 1].map(stop).join('')}</linearGradient>`);
            horizonPoly = `${pt(-1, 0)}L${pt(1, 0)}L${pt(1, -1)}L${pt(-1, -1)}`;
            above = `<path d="M${pt(-1, 0)}L${pt(1, 0)}L${pt(1, 1)}L${pt(-1, 1)}z" fill="url(#sky)"/>`;
        }
        // The fog on the ground (#5251), as `FOG` of sky.ts draws it above a pitch of 60. The fog `f` is linear on the screen along the up of
        // the camera, because 1 / depth is: 0 at the near and 1 at the far distance of `fogRange`. So one gradient has it, from
        // fog-ground-blend to 1: its opacity is the square of the way, and its color goes from fog-color to horizon-color from
        // horizon-fog-blend on. On 3D terrain it is the fog of the plane through the center of the map.
        const from = at('fog-ground-blend', 'number', 0.5) as number, [n0, n1] = tr.fogRange(), d = tr.cameraDistance, up = (f: number) => (1 - d * (1 - f * (n1 - n0) / n1) / n0) * d / Math.tan(tr.pitch * Math.PI / 180);
        const b0 = up(from), b1 = up(1), corners = [[0, 0], [tr.width, 0], [tr.width, tr.height], [0, tr.height]];
        if (tr.pitch > 60 && tr.pitch < 90 && from < 1 && corners.some(([x, y]) => b(x, y) + hz > b0)) {
            const L = 2 * (tr.width + tr.height), end = Math.min(b1, hz), pt = (a: number, v: number) => `${num(tr.cx + v * nx + a * ny * L)} ${num(tr.cy - v * ny + a * nx * L)}`;
            const mix = Math.min(at('horizon-fog-blend', 'number', 0.8), 0.999) as number, linear = (c: RGBA) => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]].map(v => v ** 2.2), c0 = linear(at('fog-color', 'color', '#ffffff')), c1 = linear(hor);
            const stop = (t: number) => {
                const e = Math.min(1, Math.max(0, (from + t * (1 - from) - mix) / (1 - mix))), m = e * e * (3 - 2 * e), c = c0.map((v, i) => (v + (c1[i] - v) * m) ** (1 / 2.2));
                return `<stop offset="${+t.toFixed(3)}" stop-color="${hex(c.slice(0, 3).map(v => Math.min(1, v / (c[3] || 1))))}" stop-opacity="${+(c[3] * t * t * Math.min(1, (tr.pitch - 60) / 10)).toFixed(3)}"/>`;
            };
            const turn = Math.max(0, (mix - from) / (1 - from)), stops = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => i / 8).concat([0, 1, 2, 3].map(i => turn + (1 - turn) * i / 4)).sort((x, y) => x - y);
            defs.push(`<linearGradient id="fog" gradientUnits="userSpaceOnUse" x1="${num(tr.cx + b0 * nx)}" y1="${num(tr.cy - b0 * ny)}" x2="${num(tr.cx + b1 * nx)}" y2="${num(tr.cy - b1 * ny)}">${[...new Set(stops)].map(stop).join('')}</linearGradient>`);
            // (No fog lies past the edge of the world: `clip` is the world on the screen where the view shows its edge.)
            const w = tr.copies ? 20 : 0, clip = corners.map(([x, y]) => tr.screenToMerc(x, y)).some(([x, y]) => y < 0 || y > 1 || !w && (x < 0 || x > 1));
            if (clip) defs.push(`<clipPath id="fog-clip"><path d="${cut(tr, {z: 0, x: 0, y: 0, w: 0} as TileID, [[-w, 0], [1 + w, 0], [1 + w, 1], [-w, 1]].flat().map(v => v * EXTENT), true).map(q => 'M' + q.map(v => num(v / Q)).join(' ') + 'z').join('')}"/></clipPath>`);
            fog = `<path d="M${pt(-1, b0)}L${pt(1, b0)}L${pt(1, end)}L${pt(-1, end)}z" fill="url(#fog)"${clip ? ' clip-path="url(#fog-clip)"' : ''}/>`;
        }
    }
    // Lines drawn as [body index, attributes, path data]; path data written by two layers (a road and its casing) goes once into <defs>.
    const lines: [number, string, string][] = [], seen = new Map<string, number>();
    const clipIds = new Map<RenderItem<TileIR | TileImage>, string>();
    // The keys of the raster tiles that can have alpha in a view without bearing and pitch (#3754): a source with a tile whose header
    // allows alpha, or with a tile that the SVG links, whose alpha the server cannot know. (In a turned or tilted view, edges that meet
    // and add up left light lines along the tiles in Chromium with or without a GPU, measured; there the tiles still overlap.)
    const blends = new Set(tilt ? [] : [...s.items].filter(([k, l]) => !k.startsWith(HILLSHADE) && l.every(it => !it.matrix[1] && !it.matrix[2]) && l.some(it => 'href' in it.tile)).map(([k]) => k));
    // With 3D terrain, what the ground of the view covers (see `hider`).
    const hide = hider(tr);
    // (In a tilted view the clip is the part of the tile in front of the near plane, on the screen in path units. On the
    // globe it is also the part in front of the horizon, which can be more than one ring. The clip of a tile of vectors is
    // in the path units of its fills and lines, and that of an image in those of the image.)
    const clipDef = (it: RenderItem<TileIR | TileImage>, id: string, u: number, k: number, pad: number) => {
        const [x0, y0, x1, y1] = it.clip, q = tilt ? cut(tr, it.id, [x0, y0, x1, y0, x1, y1, x0, y1], true).map(r => 'M' + r.map(v => Math.round(v * u)).join(' ') + 'z').join('') : '';
        return `<clipPath id="${id}">${tilt ? `<path d="${q}"/>` : `<rect x="${+(x0 * k).toFixed(3)}" y="${+(y0 * k).toFixed(3)}" width="${+((x1 - x0) * k + pad).toFixed(3)}" height="${+((y1 - y0) * k + pad).toFixed(3)}"/>`}</clipPath>`;
    };
    for (const [key, list] of s.items) {
        // (A source whose raster layers each have an image of the view needs no clips; #3633.)
        if (s.views?.size && s.layers.every(L => L.source !== key || s.views!.has(L.id))) continue;
        for (const it of list) {
            const id = 'c' + clipIds.size, image = 'href' in it.tile, u = image ? 1 : unit(it);
            clipIds.set(it, id);
            defs.push(clipDef(it, id, u, image ? 1 / Q : u, image && !key.startsWith(HILLSHADE) && !(it.tile as TileImage).alpha && !blends.has(key) ? padOf(it.matrix) : 0));
        }
    }
    // The clip of a tile in the path units of a layer whose step `1 / r` is not that of the scene (#3711).
    const stepIds = new Map<string, string>();
    const clipOf = (it: RenderItem<TileIR | TileImage>, r: number) => {
        const c = clipIds.get(it)!, k = c + ' ' + r;
        if (r === R) return c;
        let id = stepIds.get(k);
        if (!id) { stepIds.set(k, id = c + 's' + stepIds.size); defs.push(clipDef(it, id, unit(it, r), unit(it, r), 0)); }
        return id;
    };
    // The clip of a tile that reaches one pixel past the tile, for a layer whose paths are opaque in a group with the
    // opacity of the layer (see `wide` below): past its right and bottom edge, or in a tilted view past each edge.
    const wideIds = new Set<string>();
    const wideClip = (it: RenderItem<TileIR | TileImage>, r: number) => {
        const id = 'w' + clipOf(it, r).slice(1);
        if (wideIds.has(id)) return id;
        wideIds.add(id);
        // (In the path units of the fills and lines of the layer, `r` for each pixel.)
        const [x0, y0, x1, y1] = it.clip, u = unit(it, r), f = (v: number) => +v.toFixed(3);
        defs.push(`<clipPath id="${id}">${tilt ? `<path d="${cut(tr, it.id, [x0, y0, x1, y0, x1, y1, x0, y1], true).map(q => 'M' + grow(q.map(v => v * u), 2 * r).map(Math.round).join(' ') + 'z').join('')}"/>` : `<rect x="${f(x0 * u)}" y="${f(y0 * u)}" width="${f((x1 - x0) * u + r)}" height="${f((y1 - y0) * u + r)}"/>`}</clipPath>`);
        return id;
    };

    // A symbol on the ground of a tilted map (`Placed.frame`) is drawn with its frame about its center, and others turn by their angle.
    const turn = (x: number, y: number, a: number, f?: number[]) => f
        ? ` transform="matrix(${f.slice(0, 4).map(v => Math.round(v * 1e3) / 1e3).join(' ')} ${num(x - f[0] * x - f[2] * y)} ${num(y - f[1] * x - f[3] * y)})"`
        : a ? ` transform="rotate(${num(a * 180 / Math.PI)} ${num(x)} ${num(y)})"` : '';
    // An icon is the image of `images` as a vector symbol, or its part of a sheet of the sprite.
    const ids = new Map<string, string>(), sheets = new Set<number>();
    /** The id of the `<symbol>` in `<defs>` of an image of `images`. */
    const symbolOf = (name: string, img: {svg: string}) => {
        let id = ids.get(name);
        if (!id) {
            ids.set(name, id = 'i' + ids.size);
            const {viewBox, inner} = parseSVG(img.svg), left = new Set<string>(), drawn = cleanSVG(inner, left), parts = [...left].join(', '), image = name;
            // E3227: An image of `images` or of the style can come from another party, and the server render goes into a page,
            // so the server writes only the elements and attributes of an SVG image that draw. See "images" in docs/reference/server.md.
            if (left.size) console.warn(`[map-jr-gl] E3227 server render: the image "${image}" is drawn without ${parts} of its SVG, because the server render keeps only the elements and attributes that draw, and nothing that could run script or load a document in the page. The map draws the whole image in the browser. To draw the same in both, write the image with drawing elements and attributes only, for example fill="#f00" in place of a <style>.`);
            // (Then the ids that `cleanSVG` keeps, and their references, start with the id of the symbol, `i0-`, as `mergeSchemes` expects (#3188).
            // `cleanSVG` goes first: it decides which ids and references stay, and writes them in one form, so a reference to an id that
            // it left out gets the prefix too and reaches no other image.)
            defs.push(`<symbol id="${id}" viewBox="${escapeXML(viewBox ?? '0 0 ' + svgSize(img.svg).join(' '))}" preserveAspectRatio="none">${scopeIds(drawn, id + '-')}</symbol>`);
        }
        return id;
    };
    /** The id of the `<image>` in `<defs>` of the sheet `n` of the sprite: `sprite`, and `sprite-1` and so on for the other sheets. */
    const sheetOf = (sp: Sprite, n: number) => {
        // (A sheet that the server did not fetch has no size: the browser takes the size of the PNG, which the icons of the JSON file need, #3338.)
        const id = n ? 'sprite-' + n : 'sprite', sheet = sp.sheets?.[n] ?? sp;
        if (!sheets.has(n)) { sheets.add(n); defs.push(`<image id="${id}" href="${escapeXML(sheet.image)}"${sheet.image.startsWith('data:') ? ` width="${sheet.width}" height="${sheet.height}"` : ''}/>`); }
        return id;
    };
    /**
     * The fill of an image pattern (`background-pattern`, `fill-pattern`, `fill-extrusion-pattern`) on the tile `id`, or '' when
     * no image has the name. As the map draws it, the image repeats in world pixels at the whole zoom below the zoom of the view
     * (its size divided by its `pixelRatio`), from the corner of the world, so it grows with the map between two whole zooms and
     * the patterns of two tiles meet. `to` puts a point of the tile (tile units) in the units of the path. In a tilted view the
     * pattern of a tile is the affine map of the ground at one point of the tile, which is close to the perspective of the map
     * near that point. (The map draws the image of `-from` only, with no fade to `-to`, so the render does too.) An image that
     * is a distance field (`sdf`) of the sprite is drawn in the RGB of `sdf`, cut at 0.75 of its alpha as the map cuts it,
     * through a filter.
     */
    const pats = new Map<string, string>();
    const patternOf = (value: string, id: TileID, to: (x: number, y: number) => number[], sdf?: RGBA) => {
        const name = value.split(IMAGE_OR).find(n => s.images?.has(n) || s.sprite?.icons[n]) ?? '', img = s.images?.get(name), r = s.sprite?.icons[name];
        if (!img && !r) return '';
        const pw = img ? img.width : r!.width / (r!.pixelRatio || 1), ph = img ? img.height : r!.height / (r!.pixelRatio || 1);
        const px = 512 * 2 ** (Math.floor(zoom) - id.z), k = EXTENT / px, h = EXTENT / 32;
        // (In a tilted view the map of the ground is taken at the point of the tile nearest to the ground under the center of
        // the view, which is in front of the camera, so that the patterns of the tiles near the center meet best.)
        let cx = EXTENT / 2, cy = cx;
        if (tilt) {
            const g = tr.screenToMerc(tr.cx, tr.cy), n = 2 ** id.z, at = (v: number) => Math.min(Math.max(v * EXTENT, h), EXTENT - h);
            cx = at(g[0] * n - id.x - id.w * n); cy = at(g[1] * n - id.y);
        }
        const o = to(cx, cy), ax = to(cx + h, cy), ay = to(cx, cy + h), J = [(ax[0] - o[0]) / h, (ax[1] - o[1]) / h, (ay[0] - o[0]) / h, (ay[1] - o[1]) / h];
        // (The origin of the pattern moves by whole images to the corner of the tile, so that its numbers stay small.)
        const ox = -(((id.x * px) % pw + pw) % pw) * k - cx, oy = -(((id.y * px) % ph + ph) % ph) * k - cy;
        const m = [J[0] * k, J[1] * k, J[2] * k, J[3] * k].map(v => +v.toFixed(6)).concat([o[0] + J[0] * ox + J[2] * oy, o[1] + J[1] * ox + J[3] * oy].map(v => +v.toFixed(3)));
        const look = r?.sdf && sdf ? `<feColorMatrix values="0 0 0 0 ${num(sdf[0])} 0 0 0 0 ${num(sdf[1])} 0 0 0 0 ${num(sdf[2])} 0 0 0 10 -7"/>` + (sdf[3] < 1 ? `<feComponentTransfer><feFuncA type="linear" slope="${num(sdf[3])}"/></feComponentTransfer>` : '') : '', key = name + ' ' + m.join(' ') + look;
        let pid = pats.get(key);
        if (!pid) {
            pats.set(key, pid = 'p' + pats.size);
            const size = `width="${num(pw)}" height="${num(ph)}"`;
            // (The filter of a distance field, on a group that has the size of the image: the image of the sheet is clipped by the nested <svg>.)
            let fid = filters.get(look + size);
            if (look && !fid) { filters.set(look + size, fid = 'f' + filters.size); defs.push(`<filter id="${fid}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" ${size}>${look}</filter>`); }
            const sheet = r && `<svg ${size} viewBox="${r.x} ${r.y} ${r.width} ${r.height}" preserveAspectRatio="none"><use href="#${sheetOf(s.sprite!, r.sheet ?? 0)}"/></svg>`;
            defs.push(`<pattern id="${pid}" patternUnits="userSpaceOnUse" ${size} patternTransform="matrix(${m.join(' ')})">${img ? `<use href="#${symbolOf(name, img)}" ${size}/>` : fid ? `<g filter="url(#${fid})">${sheet}</g>` : sheet}</pattern>`);
        }
        return `url(#${pid})`;
    };
    // (`fx`: the attributes of the look of the icon, `filter` and `opacity`.)
    // (`gx`, `gy`: the cuts of an icon that `icon-text-fit` stretches, pairs of a pixel of the image and a pixel of the screen; see `PlacedIcon`.)
    // (`edge`: the size of one pixel of the image on the screen (`PlacedIcon.k`) when the icon has the border of a fitted icon of
    // the map, see `iconQuads` in gl.ts; `outer`: the attributes of the group around its mask.)
    const put = (name: string, sprite: boolean, rect: number[] | undefined, x: number, y: number, w: number, h: number, rot: string, fx = '', gx?: number[], gy?: number[], whole = 0, edge = 0, outer = '') => {
        const img = s.images?.get(name), sp = s.sprite;
        const at = `x="${num(x - w / 2)}" y="${num(y - h / 2)}" width="${num(w)}" height="${num(h)}"`;
        if (img && !sprite) body.push(`<use href="#${symbolOf(name, img)}" ${at}${rot}${fx}/>`);
        else if (sp && (rect ??= sp.icons[name] && [sp.icons[name].x, sp.icons[name].y, sp.icons[name].width, sp.icons[name].height])) {
            const id = sheetOf(sp, sp.icons[name]?.sheet ?? 0);
            // (The turn is on a group around the nested <svg>: WebKit does not apply a transform on a nested <svg> (#3251).)
            // A stretched icon is a grid of parts, as the map draws it: each part shows its part of the image, so that the
            // parts outside the stretch zones keep their size (#3196).
            const [sx, sy, sw, sh] = rect;
            let cx = gx ?? [0, 0, sw, w], cy = gy ?? [0, 0, sh, h], icon = '', masks: string[] = [];
            // An icon that `icon-text-fit` stretches and that the map filters has a part of one transparent texel on each side,
            // into which the map fades its edge (#3957). Each such part shows the texel at the edge of the image, and a mask of
            // two gradients fades the icon as the filter of the map does: from 0 at the middle of the transparent texel to 1 at
            // the middle of the texel at the edge.
            if (edge) {
                const zones = !!(sp.icons[name]?.stretchX || sp.icons[name]?.stretchY), x0 = x - w / 2, y0 = y - h / 2;
                const border = (g: number[], n: number, own: boolean, at: number, d: 'x' | 'y') => {
                    const end = g[g.length - 1], p = zones && own ? edge : (end - g[1]) / n, k = g.length, t0 = (g[3] - g[1]) / (g[2] - g[0] || 1), t1 = (g[k - 1] - g[k - 3]) / (g[k - 2] - g[k - 4] || 1);
                    const lo = at + g[1] - p, hi = at + end + p, id = 'e' + defs.length;
                    const stops = [[at + g[1] - p / 2, 0], [at + g[1], 0.5], [at + g[1] + t0 / 2, 1], [at + end - t1 / 2, 1], [at + end, 0.5], [at + end + p / 2, 0]];
                    defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" ${d}1="${num(lo)}" ${d}2="${num(hi)}"${d === 'x' ? ' y1="0" y2="0"' : ' x1="0" x2="0"'}>${stops.map(([v, o]) => `<stop offset="${+Math.min(1, Math.max(0, (v - lo) / (hi - lo))).toFixed(4)}" stop-color="#fff" stop-opacity="${o}"/>`).join('')}</linearGradient>`);
                    return {cuts: [-1, g[1] - p, ...g, n + 1, end + p], id, lo, hi};
                };
                const bx = border(cx, sw, !!gx, x0, 'x'), by = border(cy, sh, !!gy, y0, 'y');
                cx = bx.cuts; cy = by.cuts;
                const box = `maskUnits="userSpaceOnUse" x="${num(bx.lo)}" y="${num(by.lo)}" width="${num(bx.hi - bx.lo)}" height="${num(by.hi - by.lo)}"`;
                for (const b of [bx, by]) defs.push(`<mask id="m${b.id}" ${box}><rect x="${num(bx.lo)}" y="${num(by.lo)}" width="${num(bx.hi - bx.lo)}" height="${num(by.hi - by.lo)}" fill="url(#${b.id})"/></mask>`);
                masks = [bx.id, by.id];
            }
            // (With `whole`, the device pixels to a pixel of the SVG, each part covers the device pixels whose centers it
            // covers, as the map fills a triangle without smoothing its edge: the part is cut at whole device pixels, and
            // its view of the image with it, so that an edge on a fraction of a pixel and the seam of two parts are sharp, #3757.)
            const cut = (v: number) => whole ? Math.ceil(v * whole - 0.5) / whole : v;
            const smooth = !fx.includes('pixelated'), fitted = !!(gx || gy);
            for (let a = 0; a + 3 < cx.length; a += 2) for (let b = 0; b + 3 < cy.length; b += 2) {
                const u = cx[a + 2] - cx[a], v = cy[b + 2] - cy[b], pw = cx[a + 3] - cx[a + 1], ph = cy[b + 3] - cy[b + 1];
                if (!(u > 0 && v > 0 && pw > 0 && ph > 0)) continue;
                const x0 = x - w / 2 + cx[a + 1], y0 = y - h / 2 + cy[b + 1], l = cut(x0), t = cut(y0), cw = cut(x0 + pw) - l, ch = cut(y0 + ph) - t;
                // (An icon that `icon-text-fit` stretches is not snapped (see `symbols`), so its cut can reach up to half a device
                // pixel past a part. Chromium smooths a part that the map filters, and a part drawn at the size of the image or
                // smaller also with `pixelated`. Such a part keeps its view inside the image at an edge of the image, where the map
                // keeps its texture coordinates: else the pixels around the image are mixed into its edge; #3958. At a seam of two
                // parts the view goes on into the next part, as the filter of the map reads across it. A part drawn pixelated and
                // larger keeps its exact view, as each device pixel of the cut has its center in the part.)
                const fit = (o: number, n: number, m: number, small: boolean, first: boolean, last: boolean) => {
                    if (!fitted || !smooth && !small) return [o, n];
                    const lo = first ? Math.max(0, o) : o;
                    return [lo, (last ? Math.min(m, o + n) : o + n) - lo];
                };
                const [vx, vw] = cx[a] < 0 || cx[a] >= sw ? [0, u] : fit((l - x0) * u / pw, cw * u / pw, u, pw * whole < u + 0.01, !cx[a], cx[a + 2] === sw), [vy, vh] = cy[b] < 0 || cy[b] >= sh ? [0, v] : fit((t - y0) * v / ph, ch * v / ph, v, ph * whole < v + 0.01, !cy[b], cy[b + 2] === sh);
                // (A turned icon is smoothed along its edge, where the browser reads the pixels of the sheet across the edge: the
                // neighbors of the icon in the sheet showed as specks at its corners, #4002. The outer edge of a turned icon is
                // cut in by half a pixel, with its view of the image, so that the browser reads only the icon. A stretched icon is not: it is cut at its parts already.)
                const e0 = rot && !fitted && !cx[a] ? 0.5 : 0, e1 = rot && !fitted && cx[a + 2] === sw ? 0.5 : 0, f0 = rot && !fitted && !cy[b] ? 0.5 : 0, f1 = rot && !fitted && cy[b + 2] === sh ? 0.5 : 0;
                // (A part of the border shows the whole texel next to it, at the edge of the image.)
                const ux = cx[a] < 0 ? 1 : cx[a] >= sw ? -1 : 0, uy = cy[b] < 0 ? 1 : cy[b] >= sh ? -1 : 0;
                if (cw > e0 + e1 && ch > f0 + f1) icon += `<svg x="${num(l + e0)}" y="${num(t + f0)}" width="${num(cw - e0 - e1)}" height="${num(ch - f0 - f1)}" viewBox="${num(sx + cx[a] + ux + vx + e0 * u / pw)} ${num(sy + cy[b] + uy + vy + f0 * v / ph)} ${num(vw - (e0 + e1) * u / pw)} ${num(vh - (f0 + f1) * v / ph)}" preserveAspectRatio="none"><use href="#${id}"${fx}/></svg>`;
            }
            for (const m of masks) icon = `<g mask="url(#m${m})">${icon}</g>`;
            if (outer) icon = `<g${outer}>${icon}</g>`;
            body.push(rot ? `<g${rot}>${icon}</g>` : icon);
        }
    };
    // The icons and then the text of the labels of one symbol layer, as MapLibre GL JS draws a symbol layer.
    // A distance-field icon goes through a filter that cuts the field at its edge in the icon color, over its halo, which
    // is the field cut further out, as the map draws it (see the shader `sprite`). One filter for each look.
    const filters = new Map<string, string>();
    const symbols = (labels: Placed[], L?: CompiledLayer) => {
        // (A paint value that is the same for the whole layer is in the layer; a value for each feature is in the label.)
        const at = <T>(q: CompiledLayer['p'][string] | undefined, v: T) => (q && !q.dd ? q.eval(zoom) : v) as T;
        // (Whether the map reads single texels for the plain icons of the layer, as `iconNearest` of gl.ts decides: an icon
        // that `icon-text-fit` scales is then drawn with its pixels whole, not smoothed, as the map draws it (#3476).)
        const one = (q: CompiledLayer['p'][string] | undefined, v: number) => !!q && !q.dd && !q.zoom && q.eval(zoom) === v;
        const ip = L?.p.iconPitch.eval(zoom), still = !!L && !tr.pitch && !tr.globeness && one(L.p.iconSize, 1) && one(L.p.iconRotate, 0) &&
            !(ip === 'map' || ip !== 'viewport' && (L.p.placement.eval(zoom) !== 'point' ? L.p.iconAlign.eval(zoom) !== 'viewport' : L.p.iconAlign.eval(zoom) === 'map'));
        for (const {icon: i, src} of labels) {
            const o = i ? i.opacity * at(L?.p.iconOpacity, 1) : 0;
            if (!i || !(o > 0) || !(i.custom ? s.images?.has(i.name) : s.sprite)) continue;
            let fx = alpha('opacity', o);
            // (The map gives a fitted icon the border unless it reads single texels: `fit` in `iconQuads`. The field of a distance
            // field fades into the border before it is cut, so its filter and its opacity go on the group around the mask and
            // its blur is in pixels of the screen.)
            const edge = (i.gx || i.gy) && !i.custom && !(still && !i.color && (s.sprite?.icons[i.name]?.pixelRatio || 1) === (s.density ?? 1)) ? i.k : 0;
            if (i.color) {
                // (`z` is the icon-size, against which the halo is measured, as in the map (#4382). `edge` is a level of the field, and `g` is half the ramp of the edge, about one device pixel: one pixel of
                // the image is an eighth of the field, and the @2x sheet of `highDensity` is for two device pixels to a CSS
                // pixel. A color with alpha is the cut field times the alpha.)
                const ic = src.icon!, color = at(L?.p.iconColor, i.color), hc = at(L?.p.iconHalo, ic.halo), hw = at(L?.p.iconHaloWidth, ic.haloWidth), z = i.k * (s.sprite?.icons[i.name]?.pixelRatio ?? 1), g = Math.max(0.0875 / z, 0.01);
                const pass = (c: number[], edge: number, g: number, src: string, out: string) => {
                    const k = 0.5 / g, a = c[3] < 1;
                    return `<feColorMatrix${src}${a ? '' : out} values="0 0 0 0 ${num(c[0])} 0 0 0 0 ${num(c[1])} 0 0 0 0 ${num(c[2])} 0 0 0 ${num(k)} ${num(0.5 - edge * k)}"/>` +
                        (a ? `<feComponentTransfer${out}><feFuncA type="linear" slope="${num(c[3])}"/></feComponentTransfer>` : '');
                };
                // The field goes through a blur of a quarter of a pixel of the image first. A filter of color matrices alone is cut by
                // WebKit on the pixels of the image and then scaled, so that a magnified icon (`icon-size` 2) had an edge in steps of two
                // device pixels; with the blur WebKit cuts on the device pixels, as Chromium does (#3252). Near the edge the field is
                // a ramp, which the blur leaves as it is. (The halo of a fitted icon with the border reaches into the border. The ramp
                // of that halo is half as wide, which is closer to the map, whose ramp has a fixed width in units of the field
                // there (#4201): with the whole ramp, `icon-text-fit/sdf-dot-text-fit` differs from the map in 1.8% of its pixels
                // against 1.5%.)
                // (The halo stops where the icon starts, as in the map: under a translucent color a third cut takes the inside of the icon out
                // of it, at the edge of the icon moved in by the blur, #5324. An opaque color covers it there.)
                const hg = (edge ? g / 2 : g) + Math.min(0.99, at(L?.p.iconHaloBlur, ic.haloBlur) * 1.19 / z / 8);
                const look = `<feGaussianBlur stdDeviation="${num(edge ? 0.25 * i.k : 0.25)}" result="d"/>` + (hw > 0 && hc[3] > 0
                    ? pass(hc, 0.75 - Math.min(0.7, hw / z / 8), hg, '', ' result="h"') +
                        (color[3] < 1 ? pass([0, 0, 0, 1], 0.75 + hg, hg, ' in="d"', ' result="c"') + '<feComposite in="h" in2="c" operator="out" result="h"/>' : '') +
                        pass(color, 0.75, g, ' in="d"', '') + '<feMerge><feMergeNode in="h"/><feMergeNode/></feMerge>'
                    : pass(color, 0.75, g, '', ''));
                let id = filters.get(look);
                if (!id) { filters.set(look, id = 'f' + filters.size); defs.push(`<filter id="${id}" color-interpolation-filters="sRGB">${look}</filter>`); }
                fx += ` filter="url(#${id})"`;
            }
            // (An upright image that the map reads in single texels has its corner on a whole device pixel, as the map puts it
            // there (`up` in gl.ts and the shader `icon`), #3224. An image that the map filters (the layer scales, turns or tilts
            // it, or the image of the sheet is not at the density) and a distance field are drawn where they fall, as in the map
            // and MapLibre GL JS, #3327, #4148 and #3968. A device pixel is half a pixel of the SVG at the density 2 of
            // `highDensity`, #3771. An axis that `icon-text-fit` stretches is not snapped, as in the map, #3958.)
            // (The map reads single texels only for an image at its own pixel ratio; the SVG is for the density of its sheet,
            // which is `density`, 2 for the @2x sheet of `highDensity`. Every upright icon of the sheet is cut at whole device pixels.)
            const r = [i.img.x, i.img.y, i.img.width, i.img.height] as [number, number, number, number], si = s.sprite?.icons[i.name], pr = si?.pixelRatio || 1;
            const d = s.density ?? 1, snap = (v: number) => Math.round(v * d) / d;
            const up = i.angle === 0 && !i.color && still && (i.custom || pr === d), x = up && !i.gx ? snap(i.x - i.w / 2) + i.w / 2 : i.x, y = up && !i.gy ? snap(i.y - i.h / 2) + i.h / 2 : i.y;
            const near = still && !i.custom && !i.color && !!r && pr === (s.density ?? 1) && (Math.abs(i.w - r[2] / pr) > 0.01 || Math.abs(i.h - r[3] / pr) > 0.01), rot = turn(x, y, i.angle, i.frame);
            const outer = edge && i.color ? fx : '';
            put(i.name, !i.custom, i.custom ? undefined : r, x, y, i.w, i.h, rot, outer ? '' : near ? fx + ' style="image-rendering:pixelated"' : fx, i.gx, i.gy, rot ? 0 : s.density ?? 1, edge, outer);
        }

        if (labels.some(l => l.shaped)) {
            // (`text-rendering="geometricPrecision"` makes WebKit take the widths of the `font-size` of 24 px and not those of the size on the
            // screen, as Chromium does without it; see `grow` below.)
            body.push(`<g font-family="${escapeXML(s.fontFamily)}" text-anchor="middle" paint-order="stroke" stroke-linejoin="round"${s.firstView ? ' text-rendering="geometricPrecision"' : ''}>`);
            for (const l of labels) {
                const shaped = l.shaped;
                if (!shaped || l.size < 0.01) continue; // (text of size 0: see `NO_SIZE` in placement.ts)
                const src = l.src, k = l.size / EM, [variant, family, stack] = splitFontKey(src.font), list = cssFamilies(stack ?? family);
                // In the first view, the text is drawn at 24 px (`font-size`, the size at which the map draws its glyphs; see `GlyphAtlas`) and
                // scaled to the size of the label about its anchor (`grow`), because a font whose width changes with the size (San Francisco,
                // `system-ui` on macOS) is 10% wider at 11 px than at 24 px, and the first view would be wider than the map (#3691). The places
                // and lengths of the text are in the frame of 24 px: `X` and `Y` move a place of the page there, and `z` scales a length.
                // (The other renders draw the text at its size: Chromium on Linux hints the glyphs at 24 px, and 6 render tests of the server
                // render with text were 1 to 3 points worse with the scale. The geometric text of the first view made 32 of them up to 4 points worse.)
                const sc = s.firstView && l.size > 0 ? Math.round(l.size / 24 * 1e4) / 1e4 : 1, z = 1 / sc, X = (v: number) => num(l.x + (v - l.x) * z), Y = (v: number) => num(l.y + (v - l.y) * z);
                const grow = sc === 1 ? '' : `matrix(${sc} 0 0 ${sc} ${num(l.x * (1 - sc))} ${num(l.y * (1 - sc))})`, framed = (r: string) => !grow ? r : r ? r.slice(0, -1) + ' ' + grow + '"' : ` transform="${grow}"`;
                const [style, weight] = variant.includes(' ') ? variant.split(' ') : ['', variant];
                // The style of a section of `format` (its scale, color or font) for each glyph of a line, or nothing when the line has none.
                const rich = (line: ShapedLine) => { const gs = line.glyphs; return gs && gs.length === line.chars.length && gs.some(g => g.color || g.font || (g.scale ?? 1) !== 1) ? gs : undefined; };
                // (The rows of text along a line, one after the other, as `Placed.curve` has their glyphs.)
                const joined = ({lines: rows}: {lines: ShapedLine[]}): ShapedLine => rows[1] ? {...rows[0], text: rows.map(r => r.text).join(''), chars: rows.flatMap(r => r.chars), advances: rows.flatMap(r => r.advances),
                    glyphs: rows.every(r => r.glyphs) ? rows.flatMap(r => r.glyphs!) : undefined, drops: rows.flatMap(r => r.chars.map((_, i) => r.drops?.[i] ?? 0))} : rows[0];
                const look = (g: Glyph) => {
                    const [v, f, st] = g.font ? splitFontKey(g.font) : [], fam = g.font ? cssFamilies(st ?? f!) : '', [fs, fw] = v?.includes(' ') ? v.split(' ') : ['', v];
                    return ` font-size="${num(l.size * z * (g.scale ?? 1))}"` + (fam ? ` font-family="${escapeXML(`${fam}, ${s.fontFamily}`)}"` : '') + (fw ? ` font-weight="${fw}"` : '') + (fs ? ` font-style="${fs}"` : '') +
                        (g.color ? ` fill="${hex(g.color)}"${alpha('fill-opacity', g.color[3] * (l.alpha ?? 1))}` : '') +
                        // The halo of a section is wider by its font-scale, as the map draws it (#4028).
                        (g.scale && g.scale !== 1 && src.haloWidth > 0 && src.halo[3] > 0 ? ` stroke-width="${num(src.haloWidth * 2 * z * g.scale)}"` : '');
                };
                const span = (at: string, text: string) => at ? `<tspan${at}>${escapeXML(text)}</tspan>` : escapeXML(text);
                // The text of a line, with a <tspan> for each run of glyphs that share a section style. (`keep` keeps every
                // character, for a label along a line, whose characters each have a place.)
                // A CJK glyph of a glyph file whose font places its ideographs otherwise than the font of the browser on the baseline
                // moves down by its `drops` with a `dy` at the start of its run, as the map draws it by `top` of the file (#3762).
                // A section also moves by the `dy` of its glyphs, which has its "font-scale" and "vertical-align" (#6007).
                const sections = (line: ShapedLine, keep?: boolean) => {
                    const gs = rich(line), drops = keep ? undefined : line.drops, locals = keep ? undefined : line.glyphs?.some(g => g.local || g.dy && !g.image) ? line.glyphs : undefined;
                    // (Text along a line keeps one character for each position, so an image becomes a space there; #4815.)
                    const blank = (ch: string) => keep && ch.length === 1 && !!shaped.images && ch.charCodeAt(0) - 0xE100 in shaped.images ? ' ' : ch;
                    if (!gs && !drops && !locals) return escapeXML(keep ? line.chars.map(blank).join('') : line.text.replace(/[\uE000-\uF8FF]/g, ''));
                    let out = '', run = '', cur = '', open = '', moved = 0;
                    line.chars.forEach((ch, j) => {
                        const g = gs?.[j];
                        if (!keep && (g?.image || /[\uE000-\uF8FF]/.test(ch))) return;
                        const at = g ? look(g) : '', d = (((drops?.[j] ?? 0) + (locals?.[j]?.local ? LOCAL_DROP : 0)) * (g?.scale ?? 1) + (locals?.[j]?.dy ?? 0)) * k * z;
                        if (at !== cur || d !== moved) { out += span(open, run); open = (cur = at) + (d !== moved ? ` dy="${num(d - moved)}"` : ''); moved = d; run = ''; }
                        run += blank(ch);
                    });
                    return out + span(open, run);
                };
                const halo = src.haloWidth > 0 && src.halo[3] > 0
                    ? ` stroke="${hex(src.halo)}" stroke-width="${num(src.haloWidth * 2 * z)}"${alpha('stroke-opacity', src.halo[3] * (l.alpha ?? 1))}` : '';
                // (`letter-spacing` comes last, so that a line with `textLength` can leave it out; `tail` is the rest after `font-size`.)
                const spacing = src.spacing ? ` letter-spacing="${num(src.spacing * l.size * z)}"` : '';
                const common = `font-size="${num(l.size * z)}"${list ? ` font-family="${escapeXML(`${list}, ${s.fontFamily}`)}"` : ''}${weight !== '400' ? ` font-weight="${weight}"` : ''}${style ? ` font-style="${style}"` : ''}` +
                    ` fill="${hex(src.color)}"${alpha('fill-opacity', src.color[3] * (l.alpha ?? 1))}${halo}${spacing}`;
                // A blurred halo (`text-halo-blur`) is a blurred copy of the text in the halo color under the text, as the map draws it.
                const blur = halo ? at(L?.p.haloBlur, src.haloBlur) : 0, start = body.length, tail = common.slice(common.indexOf('"', 11) + 1, common.length - spacing.length);
                const soften = () => {
                    if (!(blur > 0)) return;
                    const out = body.splice(start), plain = tail.replace(halo, ''), a = alpha('fill-opacity', src.halo[3] * (l.alpha ?? 1));
                    const look = `<feGaussianBlur stdDeviation="${num(blur / 2)}"/>`;
                    let id = filters.get(look);
                    if (!id) { filters.set(look, id = 'f' + filters.size); defs.push(`<filter id="${id}" x="-20%" y="-50%" width="140%" height="200%">${look}</filter>`); }
                    const ring = out.filter(e => e.includes(tail)).map(e => e.replace(/(<tspan[^>]*?) fill="[^"]*"( fill-opacity="[^"]*")?/g, '$1').split(tail).join(tail.replace(/ fill="[^"]*"( fill-opacity="[^"]*")?/, ` fill="${hex(src.halo)}"${a}`)));
                    body.push(`<g filter="url(#${id})">${ring.join('')}</g>`, ...out.map(e => e.split(tail).join(plain)));
                };
                if (l.curve) {
                    // Text along a line: one position and rotation per character, which SVG text supports directly.
                    // A CJK glyph of a glyph file moves down by its `drops` in its own frame, as in a horizontal line (#3768).
                    let c = l.curve, g = l.ground;
                    const line = joined(shaped), chars = line.chars, gs = rich(line), d = (i: number) => ((line.drops?.[i] ?? 0) * (gs?.[i].scale ?? 1) + (line.glyphs?.[i]?.dy ?? 0)) * k,
                        at = (j: number) => chars.map((_, i) => (j ? Y : X)(c[i * 3 + j] + (j ? l.y + d(i) * Math.cos(c[i * 3 + 2]) : l.x - d(i) * Math.sin(c[i * 3 + 2])))).join(' ');
                    // `text-rotate` turns each glyph about the middle of its advance, 17/24 em above the middle of the line, as the map does (`textQuads`; #5557).
                    if (src.rotate) {
                        const rc = Math.cos(src.rotate), rs = Math.sin(src.rotate);
                        c = [...c]; g &&= [...g];
                        for (let i = 0, j = 0; i < chars.length; i++, j += 3) {
                            const along = g ? g[j] : 1, x = Math.cos(c[j + 2]) * along, y = Math.sin(c[j + 2]) * along, px = g ? g[j + 1] : -y, py = g ? g[j + 2] : x;
                            const gl = line.glyphs?.[i], a = line.advances[i] * k / 2, b = ((gl?.dy ?? 0) - (17 + BASELINE * EM) * (gl?.scale ?? 1)) * k, u = a - rc * a + rs * b, v = b - rs * a - rc * b, ax = x * rc + px * rs, ay = y * rc + py * rs;
                            if (!along) continue;
                            c[j] += x * u + px * v; c[j + 1] += y * u + py * v; c[j + 2] = Math.atan2(ay, ax);
                            if (g) { g[j] = Math.hypot(ax, ay); g[j + 1] = px * rc - x * rs; g[j + 2] = py * rc - y * rs; }
                        }
                    }
                    // On the ground of a tilted map each glyph has its own frame on the screen (`Placed.ground`), as the map draws it.
                    // (A glyph behind the horizon of the globe has the scale 0 and is not drawn.)
                    // On the globe the ground also has a second order at each glyph (`Placed.second`), which the map adds at each
                    // corner. SVG text takes only an affine transform, so `fit` returns the affine map nearest to the second order over
                    // the box of a glyph or an image (its middle at `u`, `v` and its half sizes `a`, `b`, in pixels of the glyph): the
                    // steps of the first order at the middle of the box, and the move of the origin, which takes half of the curve at
                    // the corners. For text of 30 pixels at 40° S at zoom 0, a corner of a glyph was 13 pixels from the sphere without
                    // it, and is 2.6 pixels from it with it, near the best affine map of the glyph (#4805).
                    const fit = (i: number, f: number[], u: number, v: number, a: number, b: number) => {
                        const q = l.second?.slice(i * 6, i * 6 + 6), m = (j: number) => (q![j] * a * a + q![j + 4] * b * b) / 2 - q![j] * u * u - q![j + 2] * u * v - q![j + 4] * v * v;
                        return q ? [f[0] + 2 * q[0] * u + q[2] * v, f[1] + 2 * q[1] * u + q[3] * v, f[2] + q[2] * u + 2 * q[4] * v, f[3] + q[3] * u + 2 * q[5] * v, m(0), m(1)] : [...f, 0, 0];
                    };
                    if (g) body.push(`<g text-anchor="start"${framed('')} ${common}>${chars.map((ch, i) => {
                        if (g[i * 3] === 0 || shaped.images && ch.length === 1 && ch.charCodeAt(0) - 0xE100 in shaped.images) return '';
                        const h = line.advances[i] * k / 2, F = fit(i, [g[i * 3] * Math.cos(c[i * 3 + 2]), g[i * 3] * Math.sin(c[i * 3 + 2]), g[i * 3 + 1], g[i * 3 + 2]], h, -l.size / 2, h, l.size / 2);
                        return `<text transform="matrix(${F.slice(0, 4).map(num).join(' ')} ${X(c[i * 3] + l.x + F[4])} ${Y(c[i * 3 + 1] + l.y + F[5])})"${d(i) ? ` y="${num(d(i) * z)}"` : ''}>${span(gs ? look(gs[i]) : '', ch)}</text>`;
                    }).join('')}</g>`);
                    else body.push(`<text text-anchor="start" xml:space="preserve" x="${at(0)}" y="${at(1)}"${framed('')} rotate="${chars.map((_, i) => num(c[i * 3 + 2] * 180 / Math.PI)).join(' ')}" ${common}>${sections(line, true)}</text>`);
                    soften();
                    // An image inside the text has the place and the angle of its glyph on the line, one pixel times its font-scale after
                    // its place, 5 units above and 3 such pixels below the middle of the line, as the map draws it (see `iconQuads`; #3963, #5936), and `text-rotate` turns it as it does there (#5602).
                    // (The scale of the row of each character; #5946.)
                    const scales = shaped.images && shaped.lines.flatMap(r => r.chars.map(() => r.scale ?? 1));
                    if (shaped.images) chars.forEach((ch, i) => {
                        const c = l.curve!, g = l.ground, name = shaped.images![ch.charCodeAt(0) - 0xE100] ?? '', d = s.images?.get(name), r = s.sprite?.icons[name], along = g ? g[i * 3] : 1;
                        if (!(d || r) || !along) return;
                        const a = c[i * 3 + 2], ax = Math.cos(a) * along, ay = Math.sin(a) * along, px = g ? g[i * 3 + 1] : -ay, py = g ? g[i * 3 + 2] : ax;
                        const w = line.advances[i] * k, h = d ? w * d.height / d.width : w * r!.height / r!.width, gl = line.glyphs?.[i];
                        // (The image turns about the middle of its advance, 3 pixels times its font-scale above its top.)
                        const fs = gl?.scale ?? 1, rc = Math.cos(src.rotate), rs = Math.sin(src.rotate), rx = fs, ry = 3 * fs + h / 2;
                        const u = w / 2 + rx * rc - ry * rs, v = ((gl?.dy ?? 0) - 5 - EM * BASELINE * scales![i]) * k - h / 2 + rx * rs + ry * rc;
                        const f = fit(i, [ax, ay, px, py], u, v, w / 2, h / 2), F = [f[0] * rc + f[2] * rs, f[1] * rc + f[3] * rs, f[2] * rc - f[0] * rs, f[3] * rc - f[1] * rs, f[4], f[5]], x = l.x + c[i * 3] + u * f[0] + v * f[2] + f[4], y = l.y + c[i * 3 + 1] + u * f[1] + v * f[3] + f[5];
                        put(name, !d, undefined, x, y, w, h, turn(x, y, a + src.rotate, g && F.slice(0, 4)), alpha('opacity', (l.alpha ?? 1) * (src.op ?? 1)));
                    });
                    continue;
                }
                const rot = turn(l.x, l.y, l.angle, l.frame);
                // Vertical text (`text-writing-mode`): each line is a column, from the right (see `Shaped.columns`).
                if (shaped.columns) shaped.lines.forEach((line, i) => {
                    const col = shaped.columns![i], top = l.y - shaped.height / 2 * k, cx = l.x + (shaped.width / 2 - col.mid) * k;
                    // An image of the column is drawn at its place, and the text between images is a run of its own, as in the browser.
                    // (A section of `format` with its own style is a run of its own too.)
                    // A run of glyphs on their side (`writing-mode="vertical-rl"`) starts at the top of its place (#3462), and it
                    // keeps a space at its start or end, which takes its place in the column as in the map (#3474).
                    // (`text-anchor` is "start", because the "middle" of the group would center the run on its start.)
                    let run = '', from = 0, cur = '';
                    const gs = rich(line), base = (j: number, sc: number) => {
                        // A glyph of a style without glyphs sits lower by LOCAL_DROP (scaled with the section) and scales about a
                        // box top that is 17 + BASELINE * EM units above its baseline, as in `layout` of text.ts (#3960).
                        const g = line.glyphs?.[j], loc = g?.local ? LOCAL_DROP : 0;
                        return top + (col.at[j] + (10 + EM * BASELINE + loc) * sc - ((g?.file || g?.local ? 17 + BASELINE * EM : 27.5) - EM) * (sc - 1)) * k;
                    };
                    const flush = () => {
                        if (run) body.push(`<text x="${X(cx)}" y="${Y(top + col.at[from] * k)}" writing-mode="vertical-rl" text-anchor="start" xml:space="preserve"${framed(rot)} ${common}>${span(cur, run)}</text>`);
                        run = '';
                    };
                    line.chars.forEach((ch, j) => {
                        const name = shaped.images?.[ch.charCodeAt(0) - 0xE100], d = name ? s.images?.get(name) : undefined, r = name ? s.sprite?.icons[name] : undefined;
                        if (name === undefined || ch.length !== 1) {
                            const at = gs ? look(gs[j]) : '';
                            // An upright glyph is a <text> of its own at its place in the column, on the baseline of its square of one
                            // em as the map draws it (see `columns` in gl.ts). In a run of several glyphs the browser would advance
                            // each by the vertical advance of its font, which is not one em in every font (#3474).
                            // A CJK glyph (ideograph, kana, vertical form of punctuation) is a vertical run of one glyph, whose
                            // vertical origin the browser puts VERTICAL_ORIGIN em above the map's baseline. With the fonts of CI it
                            // is nearer the map's glyph there than as horizontal text on the baseline (#3474: 9.9 against 11.7 in
                            // `cjk-punctuation-vertical-mode`, and equal or better in the other vertical fixtures). A glyph file whose
                            // font places its ideographs otherwise moves the glyph by `drops` (#3674).
                            // A Latin letter that the map stands upright, which the browser would lay on its side in a vertical
                            // run, is horizontal text, centered in the column (#3389).
                            if (col.up[j]) {
                                flush();
                                const m = gs?.[j].scale ?? 1, cjk = UPRIGHT.test(ch);
                                body.push(`<text x="${X(cx)}" y="${Y(base(j, m) - (cjk ? (VERTICAL_ORIGIN * EM - (line.drops?.[j] ?? 0)) * k * m : 0))}"${cjk ? ' writing-mode="vertical-rl" text-anchor="start"' : ''}${framed(rot)} ${common}>${span(at + (src.spacing ? ' letter-spacing="0"' : ''), ch)}</text>`);
                                return;
                            }
                            if (at !== cur) { flush(); cur = at; }
                            if (!run) from = j;
                            run += ch;
                            return;
                        }
                        flush();
                        const w = line.advances[j] * k, h = d ? w * d.height / d.width : r ? w * r.height / r.width : w;
                        if (d || r) put(name, !d, undefined, cx, top + col.at[j] * k + h / 2, w, h, rot, alpha('opacity', (l.alpha ?? 1) * (src.op ?? 1)));
                    });
                    flush();
                });
                else shaped.lines.forEach((line, i) => {
                    // (A glyph of a style with glyphs that comes from a local font sits lower by LOCAL_DROP, as the map draws it: a `dy` of
                    // its own in `sections`, so that the glyphs of a glyph file in the same line stay on the baseline; #4138.)
                    const y = l.y + (lineMiddle(shaped, i) + EM * BASELINE * (line.scale ?? 1)) * k;
                    const x = l.x + (l.justify ?? src.justify) * (shaped.width - line.width) / 2 * k;
                    // Images inside the text sit on the line where a glyph would, one unit after its place, at their own size, as in the
                    // browser (see `iconQuads`).
                    const pen0 = x - line.width / 2 * k;
                    let pen = pen0;
                    if (shaped.images) line.chars.forEach((ch, j) => {
                        const name = shaped.images![ch.charCodeAt(0) - 0xE100] ?? '', a = line.advances[j] * k, d = s.images?.get(name), r = s.sprite?.icons[name];
                        // (An image starts 1 pixel times its font-scale after its place, and its middle is 5 units above the middle of its line
                        // plus `dy`, which the shaping gives it to lower it onto the baseline, and 3 such pixels lower; see `iconQuads`; #4039.)
                        const fs = line.glyphs?.[j]?.scale ?? 1;
                        if (d || r) put(name, !d, undefined, pen + fs + a / 2, l.y + (lineMiddle(shaped, i) + (line.glyphs?.[j]?.dy ?? 0) - 5) * k + 3 * fs, a, d ? a * d.height / d.width : a * r!.height / r!.width, rot, alpha('opacity', (l.alpha ?? 1) * (src.op ?? 1)));
                        pen += a + src.spacing * l.size;
                    });
                    // Rich text: the line takes the size of its largest section, and each section is a <tspan> with its own size, color and font.
                    const own = line.scale && line.scale !== 1 ? common.replace(/^font-size="[^"]*"/, `font-size="${num(l.size * z * line.scale)}"`) : common;
                    // A line of a right-to-left paragraph is written from right to left, as the map draws it (#3464).
                    // In the first view, a line of two or more glyphs whose advances all come from the glyph files of the map has the
                    // width that the map draws (`textLength`, with the letter spacing; #3688): the browser spreads the difference from its
                    // own font evenly between the glyphs, as `letter-spacing` would, which the line then leaves out (Chromium and Firefox
                    // count it after the last glyph too, and WebKit does not). A difference below 0 moves the glyphs closer, and a font of
                    // the page that is much wider than the glyph files makes them overlap.
                    const fit = s.firstView && line.exact && line.chars.length > 1;
                    // A line with images is a run of text for each stretch between them, centered on the stretch where the map draws it
                    // (the whole line is centered on `x`, and an image takes its place in it), not one text that the images do not move (#4039).
                    const isImage = (ch: string) => !!shaped.images && !line.rtl && ch.length === 1 && ch.charCodeAt(0) - 0xE100 in shaped.images;
                    const runs: [number, number][] = [], gap = src.spacing * l.size, ends = [0];
                    const split = line.chars.some(isImage);
                    if (split) {
                        line.chars.forEach((_, j) => ends.push(ends[j] + line.advances[j] * k + gap));
                        for (let j = 0, from = 0; j <= line.chars.length; j++) if (j === line.chars.length || isImage(line.chars[j])) { if (j > from) runs.push([from, j]); from = j + 1; }
                    }
                    for (const [a, b] of split ? runs : [[0, line.chars.length] as [number, number]]) {
                        const part: ShapedLine = split ? {...line, chars: line.chars.slice(a, b), advances: line.advances.slice(a, b), glyphs: line.glyphs?.slice(a, b), drops: line.drops?.slice(a, b), text: line.chars.slice(a, b).join(''), width: (ends[b] - ends[a] - gap) / k} : line;
                        const mid = split ? pen0 + (ends[a] + ends[b] - gap) / 2 : x;
                        body.push(`<text x="${X(mid)}" y="${Y(y)}"${line.rtl ? ' direction="rtl"' : ''}${framed(rot)}${fit && !split ? ` textLength="${num(line.width * k * z)}"` : ''} ${fit && !split ? own.slice(0, own.length - spacing.length) : own}>${sections(part)}</text>`);
                    }
                });
                soften();
            }
            body.push('</g>');
        }
    };
    // The labels by their symbol layer, each drawn at the place of its layer in the style (#3180).
    const byLayer = new Map<string, Placed[]>();
    for (const l of s.labels) { let list = byLayer.get(l.layer); if (!list) byLayer.set(l.layer, list = []); list.push(l); }

    body.push(above);
    const marks: [string, number, string?][] = [];
    const blurred = new Set<string>();
    let masks = 0;
    // (The place of the atmosphere in `body`: before the first visible symbol layer with labels, as `first` in gl.ts; #4097.)
    let airAt = -1;
    // The opacity of a layer goes through an array of doubles, so that it is a double for V8 whatever the style wrote. Layers
    // of opacity 1 (a small integer) and then one of 0.5 made the compiled code leave at the first 0.5 (#3402).
    const op = [.5];
    // (The fog is over the last visible layer that lies on the ground, and under the layers after it, as `fogLayer` of sky.ts has it. It
    // is in no group of a layer: its mark has no id.)
    const foggy = fog ? s.layers.findLastIndex(L => L.visible && zoom >= L.minzoom && zoom < L.maxzoom && !L.raised && ['background', 'fill', 'line', 'raster', 'hillshade', 'color-relief'].includes(L.type)) : -1;
    const drawFog = () => { marks.push(['', body.length]); body.push(fog); };
    for (const [i, L] of s.layers.entries()) {
        if (foggy >= 0 && i === foggy + 1) drawFog();
        // (The path units of the fills and lines of the layer for each pixel: its own `precision`, else that of the scene; #3711.)
        const r = L.ssr?.precision ? 1 / L.ssr.precision : R;
        marks.push([L.id, body.length]);
        if (L.type === 'symbol') { if (airAt < 0 && byLayer.get(L.id)?.length && L.visible && zoom >= L.minzoom && zoom < L.maxzoom) airAt = body.length; symbols(byLayer.get(L.id) ?? [], L); byLayer.delete(L.id); continue; }
        if (!L.visible || zoom < L.minzoom || zoom >= L.maxzoom) continue;
        if (L.type === 'heatmap') { s.skipped?.(L.id, L.type + ' layers'); continue; } // drawn by the client only for now
        // (A `hillshade` or `color-relief` layer is drawn as raster tiles, which the server computes, under the key `HILLSHADE` and its
        // id; #3210, #647. The images of a color-relief layer have its opacity in their alpha.)
        op[0] = !L.p.opacity || L.p.opacity.dd ? 1 : L.p.opacity.eval(zoom);
        const p = L.p, opacity = op[0], dem = L.type === 'hillshade' || L.type === 'color-relief', image = L.type === 'raster' || dem, key = dem ? HILLSHADE + L.id : L.source!;
        const uniform = !p.color || p.color.dd ? null : p.color.eval(zoom) as RGBA;
        if (L.type === 'line' && (p.pattern.dd || p.pattern.eval(zoom))) { s.skipped?.(L.id, 'line-pattern'); continue; } // a pattern along a line is not drawn in SVG output
        // (A fill or a fill-extrusion with an image pattern: the name of each batch, or of the layer.)
        const patterned = (L.type === 'fill' || L.type === 'fill-extrusion') && !!(p.pattern.dd || p.pattern.eval(zoom));
        if (L.type === 'background') {
            // A world that does not repeat (`identity`) has its background on the world square only, as in MapLibre GL JS and the map.
            // On the globe the background is on the globe only, as in the map.
            // (With a sky, the background is the ground only, below the horizon line.)
            const square = tr.globeness >= 1 ? `<path d="M${disc(tr, H).map(v => +v.toFixed(2)).join(' ')}z"` : above ? `<path d="M${horizonPoly}z"` : tr.proj.wraps ? '<rect width="100%" height="100%"' : `<path d="M${[[0, 0], [EXTENT, 0], [EXTENT, EXTENT], [0, EXTENT]].map(([x, y]) => tr.projectTile({z: 0, x: 0, y: 0, w: 0} as TileID, x, y).slice(0, 2).map(v => +v.toFixed(2)).join(' ')).join('L')}z"`;
            // A background-pattern that is set but names no image (also "") draws nothing, as in the map. Its image ignores the color.
            const name = p.pattern.eval(zoom) as string | null | undefined, n = 2 ** Math.floor(zoom);
            if (name != null) {
                if (!(opacity > 0)) continue;
                // A flat view has one pattern, placed by the tile at the center. In a tilted view each tile of the view is a path with
                // its own pattern, a path unit larger on each side, under a group with the opacity.
                if (!tilt) {
                    const id = {z: Math.floor(zoom), x: Math.floor(tr.mx * n), y: Math.floor(tr.my * n), w: 0} as TileID, fill = patternOf(name, id, (x, y) => tr.projectTile(id, x, y));
                    if (fill) body.push(`${square} fill="${fill}"${alpha('fill-opacity', opacity)}/>`);
                    continue;
                }
                let d = '';
                for (const id of tr.tileCover(0, Math.floor(zoom))) {
                    const fill = patternOf(name, id, (x, y) => tr.projectTile(id, x, y).slice(0, 2).map(v => v * Q));
                    for (const r of fill ? cut(tr, id, [0, 0, EXTENT, 0, EXTENT, EXTENT, 0, EXTENT], true) : []) d += `<path fill="${fill}" d="M${grow(r, 1).map(Math.round).join(' ')}z"/>`;
                }
                if (d) body.push(`<g transform="scale(${1 / Q})"${alpha('opacity', opacity)}>${d}</g>`);
                continue;
            }
            if (opacity > 0 && uniform![3] > 0) body.push(`${square} fill="${hex(uniform!)}"${alpha('fill-opacity', uniform![3] * opacity)}/>`);
            continue;
        }
        // A layer that draws nothing at this zoom writes nothing (a data-driven value is checked per feature below).
        if (opacity <= 0 && L.type !== 'circle' || L.type === 'line' && (!p.width.dd && p.width.eval(zoom) <= 0 || uniform && uniform[3] <= 0 && !L.ramp)) continue;
        if (L.type === 'fill' && !patterned && uniform && uniform[3] <= 0 && !p.outline?.dd && !((p.outline?.eval(zoom) as RGBA | undefined)?.[3]! > 0)) continue;
        // The layer-wide opacity and blend of the map (`*-layer-opacity`, `*-layer-blend`) are on the group of the layer.
        if (L.type === 'fill' || L.type === 'line' || L.type === 'raster') {
            const lo = L.p.layerOpacity?.eval(zoom) ?? 1, lb = (L.p.layerBlend?.eval(zoom) ?? 'normal') as string;
            if (lo <= 0) continue;
            marks[marks.length - 1][2] = alpha('opacity', lo) + (BLENDS.has(lb) ? ` style="mix-blend-mode:${lb}"` : '');
        }
        // (The image of the view of a hillshade, or of a raster layer with alpha, which is in the group of its color matrix.)
        const view = s.views?.get(L.id), viewed = view && `<image href="${escapeXML(view.href)}" width="${num(view.rect[2])}" height="${num(view.rect[3])}" x="${num(view.rect[0])}" y="${num(view.rect[1])}" preserveAspectRatio="none"/>`;
        if (viewed && L.type !== 'raster') { body.push(viewed); continue; }
        const pixelated = image && (p.resampling.eval(zoom) ?? p.rasterResampling?.eval(zoom)) === 'nearest' ? ' style="image-rendering:pixelated"' : '';
        // `raster-hue-rotate`, `-saturation`, `-contrast` and `-brightness-min`/`-max` are one color matrix, composed in the order of the
        // map's shader (hue, saturation, contrast, brightness). One filter for each look, shared by the layers that have it. It is on one
        // group around the layer, in pixels of the view, with the view as its region: on a tile group, the region of the filter is the
        // whole tile in its transform, and a tile of zoom 6 at zoom 12 made a rasterizer filter 4,096 by 4,096 pixels and more (#3346).
        // The matrix also has `raster-opacity`, in its row of alpha. With the opacity on each tile, the pixel by which a tile reaches
        // under its neighbors (`padOf`) was drawn twice, a darker line along the edges of tiles (#3358), and an opacity on the
        // group of the layer, whose cells of a tilted view reach past the image, makes resvg 2 panic (#3350).
        let tint = '', tintAt = -1;
        if (L.type === 'raster') {
            const sat = p.saturation.eval(zoom), con = p.contrast.eval(zoom), lo = p.brightnessMin.eval(zoom), hi = p.brightnessMax.eval(zoom), h = p.hueRotate.eval(zoom) * Math.PI / 180;
            const c = con > 0 ? 1 / (1 - con) : 1 + con, u = sat > 0 ? 1 - 1 / (1.001 - sat) : -sat, sn = Math.sin(h) * Math.sqrt(3), cs = Math.cos(h);
            const a = [(2 * cs + 1) / 3, (-sn - cs + 1) / 3, (sn - cs + 1) / 3], k = c * (hi - lo), off = +(lo + (hi - lo) * (1 - c) / 2).toFixed(4);
            const look = [0, 1, 2].map(r => [0, 1, 2].map(j => +(((1 - u) * a[(j - r + 3) % 3] + u / 3) * k).toFixed(4)).join(' ') + ` 0 ${off}`).join(' ') + ` 0 0 0 ${+opacity.toFixed(4)} 0`;
            if (look !== '1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 1 0') {
                let id = filters.get(look);
                if (!id) { filters.set(look, id = 'f' + filters.size); defs.push(`<filter id="${id}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="${tr.width}" height="${tr.height}"><feColorMatrix type="matrix" values="${look}"/></filter>`); }
                tint = ` filter="url(#${id})"`;
                tintAt = body.push(`<g${tint}>`);
            }
        }
        if (viewed) { body.push(viewed); if (tintAt >= 0) body.push('</g>'); continue; }
        // With 3D terrain and on the globe: the triangles of the raster tiles of the layer with their distance from the camera, drawn after the tiles from the farthest.
        const ground: [number, string][] = [];
        // A cell of a raster on 3D terrain or the globe (`a`, `b`, `c`, `d`: its corners on the screen in the order of the corners of
        // the unit square, `put`: its image on the unit square) is two triangles, each with the map of its three corners (#3212): the
        // map of the triangle puts the unit square on the screen, and the clip `t0` or `t1` (in <defs>, a little larger than the
        // triangle, so that no hairline of the background shows) keeps the triangle. A cell that reaches past the near plane is left out.
        // (The corners are rounded before the map is made, so that two triangles that share an edge have the same corners on it.)
        const cell = (a: number[], b: number[], c: number[], d: number[], put: string) => {
            if (Math.min(a[2], b[2], c[2], d[2]) < near) return;
            // (On the globe a cell off the screen is left out: an overzoomed tile has many cells, see below.)
            if (H && off([a, b, c, d])) return;
            for (const [k, o, p, q] of [[0, a, b, c], [1, d, c, b]] as const) {
                if (o[3] && p[3] && q[3]) continue;
                const [ox, oy, px, py, qx, qy] = [o[0], o[1], p[0], p[1], q[0], q[1]].map(v => +v.toFixed(1));
                const t = [px - ox, py - oy, qx - ox, qy - oy, ox, oy];
                // (The second triangle maps the unit square from its far corner: (1, 1) is `d`.)
                if (k) { t[0] = -t[0]; t[1] = -t[1]; t[2] = -t[2]; t[3] = -t[3]; t[4] = ox - t[0] - t[2]; t[5] = oy - t[1] - t[3]; }
                tiers.add(0);
                ground.push([o[2] + p[2] + q[2], `<g transform="matrix(${t.map(v => +v.toFixed(1)).join(' ')})" clip-path="url(#t${k})">${put}</g>`]);
            }
        };
        const pic = s.pictures?.get(L.source!);
        if (typeof pic === 'string') s.skipped?.(L.id, pic);
        else if (pic?.g) {
            const [x, y, ux, uy, vx, vy] = pic.g, det = ux * vy - uy * vx, all = pic.tiles;
            if (!all) {
                // An image source on the globe is drawn in cells of at most 1/16 of the world on a side, as a raster tile is (#3365).
                const nx = Math.min(64, Math.ceil(Math.hypot(ux, uy) * 16)) || 1, ny = Math.min(64, Math.ceil(Math.hypot(vx, vy) * 16)) || 1, id = 'r' + defs.length;
                defs.push(`<image id="${id}" href="${escapeXML(pic.href)}" width="${nx}" height="${ny}" preserveAspectRatio="none"${pixelated}/>`);
                const at = (i: number, j: number) => onGlobe(tr, {z: 0, x: 0, y: 0, w: 0} as TileID, (x + ux * i / nx + vx * j / ny) * EXTENT, (y + uy * i / nx + vy * j / ny) * EXTENT, H);
                // A cell that reaches past the near plane, or whose middle and the middles of its sides are more than `FIT` px from where
                // its two triangles put them, is cut in four until it fits or is 8 px across or 1/2048 of a cell, at most 1024 times (#3697).
                // (A part draws the image at the scale `1 / f`, so its place in the image has 5 decimals.)
                let left = 1024;
                const part = (i: number, j: number, f: number): void => {
                    const q = [at(i, j), at(i + f, j), at(i, j + f), at(i + f, j + f)];
                    if (off(q)) return;
                    const big = f > 1 / 2048 && left > 0 && Math.max(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) >= 8;
                    if (big && (Math.min(...q.map(e => e[2])) < near || [[0.5, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [0.5, 1]].some(([a, b]) => {
                        const e = at(i + a * f, j + b * f), [o, x, y, g, h] = a + b <= 1 ? [q[0], q[1], q[2], a, b] : [q[3], q[2], q[1], 1 - a, 1 - b];
                        return e[2] >= near && Math.hypot(o[0] + (x[0] - o[0]) * g + (y[0] - o[0]) * h - e[0], o[1] + (x[1] - o[1]) * g + (y[1] - o[1]) * h - e[1]) > FIT;
                    })) && left--) for (let k = 0; k < 4; k++) part(i + (k & 1) * f / 2, j + (k >> 1) * f / 2, f / 2);
                    else cell(q[0], q[1], q[2], q[3], `<use href="#${id}"${f < 1 ? ` transform="scale(${1 / f})"` : ''} x="${+(-i).toFixed(5)}" y="${+(-j).toFixed(5)}"/>`);
                };
                for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) part(i, j, 1);
            } else {
                // On 3D terrain and with pitch the image is drawn as a raster source of 512 px would be (#3608): each tile of the view
                // (`tiles`, less detailed far from the camera) has 8 by 8 cells, as a raster tile on 3D terrain, and each cell that
                // the image reaches draws the image with the map from the image to the cell. The cells follow the ground, and two tiles of
                // different levels meet without a gap (`edgeHeight`).
                const id = 'r' + defs.length, items = all.map(t => ({id: t}));
                defs.push(`<image id="${id}" href="${escapeXML(pic.href)}" width="1" height="1" preserveAspectRatio="none"${pixelated}/>`);
                for (const t of all) {
                    const n = 2 ** t.z, k = 1 / n / 8, zooms = tr.heightAt ? sideZooms(items, t) : [];
                    const at = (i: number, j: number) => tr.projectTile(t, i * EXTENT / 8, j * EXTENT / 8, tr.heightAt && edgeHeight(tr, t, zooms, i * EXTENT / 8, j * EXTENT / 8));
                    for (const w of pic.ws!) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
                        // (`mx`, `my`: the Mercator point of the first corner of the cell, from the first corner of this copy of the image.)
                        const mx = (t.x + t.w * n) / n + i * k - x - w, my = t.y / n + j * k - y;
                        const uv = [[0, 0], [k, 0], [0, k], [k, k]].map(([a, b]) => [((mx + a) * vy - (my + b) * vx) / det, (ux * (my + b) - uy * (mx + a)) / det]);
                        if ([0, 1].some(c => uv.every(p => p[c] <= 0) || uv.every(p => p[c] >= 1))) continue;
                        cell(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), `<use href="#${id}" transform="matrix(${[ux / k, uy / k, vx / k, vy / k, -mx / k, -my / k].map(v => +v.toFixed(3)).join(' ')})"/>`);
                    }
                }
            }
        } else if (pic) for (const m of pic.m) body.push(`<image href="${escapeXML(pic.href)}" width="1" height="1" preserveAspectRatio="none" transform="matrix(${m.map(v => +v.toFixed(2)).join(' ')})"${pixelated}/>`);
        // A fill or line layer whose paths all have one opacity, and whose features do not blend with each other, draws its
        // paths opaque in the group of the layer, which has the opacity, and each tile reaches one pixel under its
        // neighbors (`wideClip`). The clips of two tiles then cover their shared edge, with no lighter line along it (#3321), and
        // what two tiles draw twice there is not darker. `wide` is the opacity text of the paths, or null when one differs.
        let wide: string | null | undefined;
        // (`blended`: the place in `body` of the first tile of `blends`, whose tiles add up in an isolated group.)
        let blended = -1;
        const wideAt = body.length, wideLines = lines.length, tiles: [number, RenderItem<TileIR | TileImage>][] = [], lineKeys = new Set<string>();
        // (The circles of a layer with a `circle-sort-key` for each feature, with their keys: those of all tiles are drawn in one order, #5497.)
        const keyed: [number, string][] = [];
        const one = (a: string) => { wide = wide === undefined || wide === a ? a : null; };
                for (const it of s.items.get(key) ?? []) {
            if ('href' in it.tile) {
                if (image) {
                    // (A raster tile reaches a pixel under its neighbors, so that no hairline shows between them. The images of a hillshade
                    // and a raster tile with alpha (#3633) would be drawn twice along that pixel as a dark line, so they meet edge to edge.)
                    const blend = blends.has(key), pad = L.type === 'raster' && !it.tile.alpha && !blend ? padOf(it.matrix) : 0, id = 'r' + defs.length, href = escapeXML(it.tile.href), [ox, oy, cx, cy] = it.tile.cover ?? [0, 0, 1, 1];
                    // The image in the unit `u` by `v` for a tile (the pixels of the path, or with 3D terrain and on the globe a cell, see below).
                    // (`px`, `py`: how far the image reaches past the right and the bottom edge of the tile, `pad` but in a tilted view, see below.)
                    // (`lx`, `ly`: how far it reaches past the left and the top edge, 0 but in a tilted view.)
                    const image = (u: number, v: number, f: (n: number) => number | string, px = pad, py = pad, lx = 0, ly = 0) => `<image${tilt ? ` id="${id}"` : ''} href="${href}"${ox || lx ? ` x="${f((ox - lx * Q / EXTENT) * u)}"` : ''}${oy || ly ? ` y="${f((oy - ly * Q / EXTENT) * v)}"` : ''} width="${f((cx + (lx + px) * Q / EXTENT) * u)}" height="${f((cy + (ly + py) * Q / EXTENT) * v)}" preserveAspectRatio="none"${pixelated}/>`;
                    const img = (px = pad, py = pad, lx = 0, ly = 0) => lx || ly || ox || oy || cx !== 1 || cy !== 1 ? image(EXTENT / Q, EXTENT / Q, num, px, py, lx, ly) : `<image${tilt ? ` id="${id}"` : ''} href="${href}" width="${+(EXTENT / Q + px).toFixed(3)}" height="${+(EXTENT / Q + py).toFixed(3)}" preserveAspectRatio="none"${pixelated}/>`;
                    let m = it.matrix.map((v, i) => i < 4 ? +(v * Q).toFixed(6) : +v.toFixed(2));
                    // The images of a hillshade have alpha, so they cannot overlap as raster tiles do, and the edge of a clip at a
                    // fraction of a pixel is drawn part covered on both sides, which showed a light line along each edge (#3210).
                    // In a view without bearing, the part of the tile that the clip keeps goes onto whole pixels: the neighbors share
                    // each rounded edge, and a device with 2 or 3 pixels for each pixel of the view draws no partial edge either.
                    if (!tilt && !it.matrix[1] && !it.matrix[2]) {
                        const [x0, y0, x1, y1] = it.clip.map(v => v / Q), k = [0, 1].map(d => {
                            const a = it.matrix[d * 3] * Q, b = it.matrix[4 + d], lo = a * (d ? y0 : x0) + b, hi = a * (d ? y1 : x1) + b, f = (Math.round(hi) - Math.round(lo)) / (hi - lo);
                            return [a * f, Math.round(lo) - a * f * (d ? y0 : x0)];
                        });
                        m = [k[0][0], 0, 0, k[1][0], k[0][1], k[1][1]].map(v => +v.toFixed(6));
                    }
                    // A tile of `blends` adds its color to the others in an isolated group of the layer (`mix-blend-mode:plus-lighter`),
                    // so that the anti-aliased edges of two tiles add up to the color of the image: where each reached a pixel under the
                    // next, a tile with alpha drew a dark line (#3754). Its edges are on whole pixels (see above), and a tile whose image
                    // ends at its clip has no clip: at a device pixel ratio of 1.25 or 1.5, the edges of the clip and of the image on one
                    // pixel let the background show through.
                    if (!tilt) {
                        const [x0, y0, x1, y1] = it.clip, bare = blend && !ox && !oy && cx === 1 && cy === 1 && x0 <= 0 && y0 <= 0 && x1 >= EXTENT && y1 >= EXTENT;
                        if (blend && blended < 0) blended = body.length;
                        body.push(`<g transform="matrix(${m.join(' ')})"${bare ? '' : ` clip-path="url(#${clipIds.get(it)})"`}${blend ? ' style="mix-blend-mode:plus-lighter"' : ''}>${img()}</g>`);
                        continue;
                    }
                    // A tilted view has no affine map for a whole tile: the tile is drawn in cells, each as two triangles with the
                    // map of their corners (see 3D terrain below), which use the image in <defs>. A rasterizer decodes the whole
                    // image again for each triangle (resvg and Takumi take about 3 ms for a tile of 512 px, whatever part of it
                    // shows), so a tile has as few cells as the view allows (#3347): a cell is halved, across the side whose halves
                    // fit better, until each point of a grid of 8 by 8 steps in it is within `FIT` px of its place. The halving
                    // stops at a quarter of the tile on each side, so a cell of that size can be farther off (up to 15 px at pitch 60,
                    // measured; the cells of 4 by 4 were up to 26 px). A tile of a layer whose finest tile is more than 1024 px wide at the
                    // scale of the center of the view (`deep`: past the `maxzoom` of its source) is halved further, across the longer side, until each cell fits
                    // or is 8 px across at that scale (`fine`): its cells of a quarter of the tile are screens wide and were drawn
                    // tens to hundreds of px from their place (#3683). A cell off the screen is left out. A cell that reaches past the
                    // near plane is halved in the same way until each part is in front of it, which is drawn, or is `fine`, which is
                    // left out. (The near plane is below the bottom of the view at each pitch, by about 30 px of the ground at pitch
                    // 85; #3677.) A cell is at least 1/16384 of the tile on a side, because it draws the image of the whole tile at the
                    // scale of the tile over the cell, and Takumi stopped the process at a scale of 65,536 (measured). A tile is halved at most
                    // 1024 times, because the view and the tiles come from other parties. With 3D terrain and on the globe a tile has
                    // 8 by 8 cells or more, and a cell that reaches past the near plane is cut in four in the same way.
                    // On the globe a tile is drawn in triangles as on 3D terrain, in cells of at most 1/16 of the world, and a
                    // corner that the horizon hides goes to the nearest point of the horizon (#3216). A cell is also at most 128 px
                    // across, down to the grid of the map (32 cells a side of a tile, `globeMesh`): the tile of a raster source
                    // past its `maxzoom` spans many screens, and a cell of 1/16 of the world there lies far under the sphere (#3420).
                    const [x0, y0, x1, y1] = it.clip, span = (x1 - x0) / EXTENT, fine = Math.max(1 / 2048, 64 * 2 ** it.id.z / tr.worldSize / span);
                    const tri = tr.heightAt || H, N = H ? Math.max(8, 16 >> it.id.z, Math.min(32 * span, 2 ** Math.ceil(Math.log2(tr.worldSize / 2 ** it.id.z * span / 128)))) : 8, w = (x1 - x0) / N, h = (y1 - y0) / N;
                    // The screen point of a point of a grid of 8 by 8 steps on the tile (without 3D terrain and the globe).
                    const p = (k: number, l: number) => tr.projectTile(it.id, x0 + k * (x1 - x0) / 8, y0 + l * (y1 - y0) / 8);
                    // A raster tile reaches a pixel under its neighbors on the screen. `pad` is a pixel at the scale of the center of
                    // the view, and far from the camera a tile is shorter on the screen, where a quarter of a pixel let the background
                    // show as a line along the edges of the tiles (#2569). So the image reaches a pixel past the right and the bottom
                    // edge at the smallest scale of the last step of the grid on that side (at most a quarter of the tile). It also
                    // reaches 0.3 of a pixel, at the same kind of scale, past the left and the top edge: there the anti-aliased edge of
                    // the image of the next tile, drawn over the reach of the last, left a dashed line 1 or 2 levels lighter (#3408;
                    // 111 pixels in 24 views in Takumi, none with 0.3). The reach stretches the image, and a whole pixel on that side
                    // moved the picture enough to make the render test `raster-anisotropic-filtering/pitch-45` worse (4.8% to 6.3%).
                    // (The step is measured across the edge: `across(o, e, f)` is how far `f` is from the line through `o` and `e`.)
                    // A `deep` tile, of a layer whose finest tile is more than 1024 px wide at the scale of the center of the view
                    // (past the `maxzoom` of its source), has no such stretch: near the camera it moved the image by up to a quarter of the tile (#3683). Its cells at
                    // the edge stretch their image instead (see below).
                    const deep = tr.worldSize / 2 ** Math.max(...s.items.get(key)!.map(t => t.id.z)) > 1024, [px, py, lx, ly] = [0, 1, 2, 3].map(d => {
                        let s = Infinity;
                        // (`d`: the right, the bottom, the left or the top edge; `g`: the line of the grid on that edge, `h` the next.)
                        const g = d < 2 ? 8 : 0, h = d < 2 ? 7 : 1;
                        if (!tri && !deep && pad) for (let l = 0; l < 8; l++) {
                            const o = d & 1 ? p(l, g) : p(g, l), e = d & 1 ? p(l + 1, g) : p(g, l + 1), f = d & 1 ? p(l, h) : p(h, l);
                            if (o[2] >= near && e[2] >= near && f[2] >= near) s = Math.min(s, across(o, e, f));
                        }
                        const u = (d & 1 ? y1 - y0 : x1 - x0) / Q;
                        return deep || d > 1 && s === Infinity ? 0 : (d > 1 ? 0.3 : 1) * (s === Infinity ? pad : Math.min(u / 4, u / 8 / s));
                    });
                    // (On 3D terrain the image in <defs> has the unit of a cell, see below.)
                    defs.push(tri ? image(EXTENT / w, EXTENT / h, num, px, py) : img(px, py, lx, ly));
                    const zooms = tr.heightAt && !H ? sideZooms(s.items.get(key)!, it.id) : [];
                    let cells = '';
                    if (!tri) {
                        // The farthest that a point of the grid in the cell is from where the two triangles of the cell put it
                        // (Infinity when a point is behind the near plane). A cell smaller than a quarter of the tile has 2 by 2 steps.
                        const miss = (i: number, j: number, nx: number, ny: number) => {
                            const [a, b, c, d] = [p(i, j), p(i + nx, j), p(i, j + ny), p(i + nx, j + ny)], q = Math.min(1, nx / 2, ny / 2);
                            let most = 0;
                            for (let l = 0; l <= ny; l += q) for (let k = 0; k <= nx; k += q) {
                                const e = p(i + k, j + l), s = k / nx, t = l / ny, [o, x, y, f, g] = s + t <= 1 ? [a, b, c, s, t] : [d, c, b, 1 - s, 1 - t];
                                if (e[2] < near) return Infinity;
                                most = Math.max(most, Math.hypot(o[0] + (x[0] - o[0]) * f + (y[0] - o[0]) * g - e[0], o[1] + (x[1] - o[1]) * f + (y[1] - o[1]) * g - e[1]));
                            }
                            return most;
                        };
                        // The cells of the tile, each `[err, i, j, nx, ny]` (`err`: its `miss`). The cell farthest off that can be
                        // halved is halved first, at most 1024 times (`left`), so that the halvings go where they help most. A cell that
                        // could still be halved when they end is left out, not drawn in the wrong place, and so is a cell of a `deep`
                        // tile that is more than `4 * FIT` px off at the smallest size.
                        // (`lo`: the smallest side, in steps of the grid: 2, or `fine` for a cell of at most 2 by 2 steps of a `deep`
                        // tile or one that reaches past the near plane.)
                        const all: number[][] = [], lo = (c: number[]) => c[3] * c[4] < 5 && (deep || c[0] === Infinity) ? fine : 2, more = (c: number[]) => c[0] > FIT && (c[3] > lo(c) || c[4] > lo(c));
                        const add = (i: number, j: number, nx: number, ny: number) => off([p(i, j), p(i + nx, j), p(i, j + ny), p(i + nx, j + ny)]) ? [] : [[miss(i, j, nx, ny), i, j, nx, ny]];
                        all.push(...add(0, 0, 8, 8));
                        for (let left = 1024; left--;) {
                            let at = -1;
                            all.forEach((c, k) => { if (more(c) && (at < 0 || c[0] > all[at][0])) at = k; });
                            if (at < 0) break;
                            const c = all[at], [, i, j, nx, ny] = c, l = lo(c);
                            // The cell is halved across the side whose halves fit better (or the longer side, below 2 by 2 steps). The halves
                            // take its place in the list, so that the cells are drawn in the order of the halving.
                            if (nx > l && (ny <= l || (l < 2 ? nx >= ny : Math.max(miss(i, j, nx / 2, ny), miss(i + nx / 2, j, nx / 2, ny)) <= Math.max(miss(i, j, nx, ny / 2), miss(i, j + ny / 2, nx, ny / 2))))) all.splice(at, 1, ...add(i, j, nx / 2, ny), ...add(i + nx / 2, j, nx / 2, ny)); else all.splice(at, 1, ...add(i, j, nx, ny / 2), ...add(i, j + ny / 2, nx, ny / 2));
                        }
                        for (const c of all) {
                            const [err, i, j, nx, ny] = c, [a, b, cc, d] = [p(i, j), p(i + nx, j), p(i, j + ny), p(i + nx, j + ny)];
                            if (err === Infinity || more(c) || deep && err > 4 * FIT) continue;
                            const u = x0 + i * (x1 - x0) / 8, v = y0 + j * (y1 - y0) / 8, cw = nx * (x1 - x0) / 8, ch = ny * (y1 - y0) / 8;
                            // A raster tile reaches a pixel under its neighbors on the screen, so that no line of the background shows
                            // between them: the clips of the triangles reach past the cell by at least a pixel (`EDGES`), for the reason
                            // of `px` above. In a `deep` tile, a cell at the right or the bottom edge of the tile instead stretches its
                            // image by `sx` or `sy` until it reaches a pixel past that edge. (`wide` and `tall` are the smallest width
                            // and height of the cell on the screen.)
                            const wide = Math.min(across(a, cc, b), across(d, b, cc)), tall = Math.min(across(a, b, cc), across(d, cc, b)), lv = pad ? EDGES.findIndex(e => e * Math.min(wide, tall) >= 1) : 0;
                            const tier = lv < 0 ? EDGES.length - 1 : lv, sx = (deep && pad && i + nx > 7 ? 1 + 1 / Math.max(2, wide) : 1) / cw, sy = (deep && pad && j + ny > 7 ? 1 + 1 / Math.max(2, tall) : 1) / ch;
                            tiers.add(tier);
                            const put = `<use href="#${id}" transform="matrix(${+(Q * sx).toFixed(7)} 0 0 ${+(Q * sy).toFixed(7)} ${+(-u * sx).toFixed(5)} ${+(-v * sy).toFixed(5)})"/>`;
                            for (const [k, o, x, y] of [[0, a, b, cc], [1, d, cc, b]] as const) {
                                const t = [x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]];
                                if (k) { t[0] = -t[0]; t[1] = -t[1]; t[2] = -t[2]; t[3] = -t[3]; t[4] = o[0] - t[0] - t[2]; t[5] = o[1] - t[1] - t[3]; }
                                cells += `<g transform="matrix(${t.map(v => +v.toFixed(1)).join(' ')})" clip-path="url(#t${k}${tier || ''})">${put}</g>`;
                            }
                        }
                    } else {
                        // A cell `f` of the size of a cell of the grid, at `u`, `v` (tile units). (A part of a cell has the image at the scale `1 / f`.)
                        // A cell of a `deep` tile on 3D terrain is also cut in four until the middle of each side and of the cell is within
                        // `FIT` px of where its two triangles put it, or it is 8 px across or `fine`, at most 1024 times for a tile (`left`): a cell of
                        // 1/8 of such a tile spans screens, and one affine map for it put the image tens of px from its place (#3694).
                        const at = (x: number, y: number) => H ? onGlobe(tr, it.id, x, y, H) : tr.projectTile(it.id, x, y, tr.heightAt && edgeHeight(tr, it.id, zooms, x, y));
                        const bent = (u: number, v: number, f: number, q: number[][]) => {
                            if (H || !deep || left <= 0 || Math.max(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])) < 8) return false;
                            return [[0.5, 0], [0, 0.5], [0.5, 0.5], [1, 0.5], [0.5, 1]].some(([s, t]) => {
                                const e = at(u + s * w * f, v + t * h * f), [o, x, y, a, b] = s + t <= 1 ? [q[0], q[1], q[2], s, t] : [q[3], q[2], q[1], 1 - s, 1 - t];
                                return Math.hypot(o[0] + (x[0] - o[0]) * a + (y[0] - o[0]) * b - e[0], o[1] + (x[1] - o[1]) * a + (y[1] - o[1]) * b - e[1]) > FIT;
                            });
                        };
                        let left = 1024;
                        const part = (u: number, v: number, f: number): void => {
                            // (A part draws the image at the scale `1 / f`, so its place in the image has 5 decimals instead of 2: a step of 1/100
                            // of a cell was 5 px on the screen at 16 times the scale of the tile.)
                            const g = (n: number) => f < 1 ? String(+n.toFixed(5)) : num(n);
                            const q = [[u, v], [u + w * f, v], [u, v + h * f], [u + w * f, v + h * f]].map(([x, y]) => at(x, y));
                            if (f < 1 && off(q)) return;
                            const close = Math.min(...q.map(e => e[2])) < near;
                            if (f > fine && (close || bent(u, v, f, q) && left--)) for (let k = 0; k < 4; k++) part(u + (k & 1) * w * f / 2, v + (k >> 1) * h * f / 2, f / 2);
                            else cell(q[0], q[1], q[2], q[3], `<use href="#${id}"${f < 1 ? ` transform="scale(${1 / f})"` : ''} x="${g(-u / w)}" y="${g(-v / h)}"/>`);
                        };
                        for (let i = 0; i < N * N; i++) part(x0 + i % N * w, y0 + Math.floor(i / N) * h, 1);
                    }
                    if (cells) body.push(cells);
                }
                continue;
            }
            // A layer has a batch for each dasharray when its line-dasharray has a value for each feature, and more than one
            // batch when its pattern has a value for each feature and more images than one batch holds (see `patternKey` of
            // tile.ts, whose keys these are).
            for (let k = 0, b: Batch; (b = it.tile.layers[k ? L.id + '\0' + k : L.id]); k++) {
                const n = b.geom.featEnds.length;
                // Features that end up looking identical share one <path>.
                const groups = new Map<string, string>(); let lap: Uint32Array | undefined;
                // The lines of each look that are joined where they meet, before `minSize` and `simplify` (#3660). A look keeps its
                // place among the paths of the tile from its first line.
                // (`turn`: the cosine of the sharpest turn at which the layer joins; 2 joins none.)
                const joins = new Map<string, number[]>(), turn = s.joins?.get(L.id) ?? 2;
                const gather = (key: string, f: number) => {
                    let j = joins.get(key);
                    if (!j) { joins.set(key, j = []); if (!groups.has(key)) groups.set(key, ''); }
                    for (let r = f ? b.geom.featEnds[f - 1] : 0; r < b.geom.featEnds[f]; r++) j.push(r);
                };
                // A value for each feature moves toward its value at the next zoom (`color1`, `width1`, `radius1`) as the map blends it (#2920).
                const moves = b.color1 || b.width1 || b.radius1 || b.edge1 || b.stroke1 || b.featMask, tz = moves ? it.tile.z ?? it.id.z : zoom;
                const [tc, ta] = moves ? colorT(p.color, p.opacity, tz, zoom) : [0, 0], tw = moves ? paintT(p.width ?? p.radius ?? p.color, tz, zoom) : 0;
                const mix = (x: number, y: number | undefined, t: number) => y === undefined ? x : x + (y - x) * t;
                const styleOf = (f: number) => {
                    const o = f * 4, c = b.color, c1 = b.color1 ?? c;
                    const own = c && (p.color.dd || !uniform), col = own ? hex([0, 1, 2].map(k => mix(c![o + k], c1![o + k], tc)), 1) : hex(uniform!);
                    const a = (c ? mix(c[o + 3], c1![o + 3], ta) / 255 * (own ? 1 : uniform![3]) : uniform![3]) * opacity;
                    return [col, a] as const;
                };
                if (b.type === 'circle') {
                    // E3192: The SVG has no small equivalent of `circle-blur` that every viewer draws the same way, so it leaves the blur out.
                    if ((p.blur.dd || p.blur.eval(zoom) > 0) && !blurred.has(L.id)) { blurred.add(L.id); console.warn(`[map-jr-gl] E3192 server render: the layer "${L.id}" has circle-blur, which the SVG does not draw, so its circles have hard edges. The map draws the blur in the browser. To draw the same in both, leave out circle-blur.`); }
                    // A stroke for each feature (`stroke`, `sb`, `feat`) combines with the values of the layer as the circle shader combines
                    // them, and moves toward the next zoom by the factors of `u_zt` (`stroke1`, and the change of the width in `feat`).
                    const lc = p.strokeColor.dd ? [1, 1, 1, 1] : p.strokeColor.eval(zoom) as number[], la = lc[3] * (p.strokeOpacity.dd ? 1 : p.strokeOpacity.eval(zoom));
                    const lw = p.strokeWidth.dd ? 0 : p.strokeWidth.eval(zoom), sk = b.stroke1 ? colorT(p.strokeColor, p.strokeOpacity, tz, zoom)[1] : 0, tsw = paintT(p.strokeWidth, tz, zoom);
                    const fk = (b.featMask! & 1) + (b.featMask! >> 1 & 1), dw = b.featMask! & 1 ? 1 : 0;
                    const strokeOf = (f: number) => {
                        const o = f * 4, s0 = b.stroke, s1 = b.stroke1 ?? s0;
                        const sw = lw + (b.sb ? b.sb[f * 2] : 0) + (dw ? b.feat![f * fk] * tsw : 0);
                        const c = [0, 1, 2].map(k => (s0 ? mix(s0[o + k], s1![o + k], sk) / 255 : 1) * lc[k]);
                        return [sw, sw > 0 ? ` stroke="${hex(c)}" stroke-width="${num(sw)}"${alpha('stroke-opacity', (s0 ? mix(s0[o + 3], s1![o + 3], sk) / 255 : 1) * la)}` : ''] as const;
                    };
                    const {coords, ringEnds, featEnds} = b.geom, k = b.geom.half ? 0.5 : 1, mv = screenTranslate(p.translate.eval(zoom), p.translateAnchor.eval(zoom), tr.bearing), onMap = p.pitchAlign.eval(zoom) == 'map', vp = p.pitchScale.eval(zoom) != 'map';
                    for (let f = 0, r = 0; f < n; f++) {
                        const [col, a] = styleOf(f), [sw, stroke] = strokeOf(f), radius = (b.radius ? mix(b.radius[f], b.radius1?.[f], tw) : p.radius.eval(zoom)) + sw / 2;
                        if (a <= 0 && !stroke) { r = featEnds[f]; continue; }
                        for (; r < featEnds[f]; r++) {
                            const i = ringEnds[r] - 1, tx = coords[i * 2] * k, ty = coords[i * 2 + 1] * k;
                            if (tx < it.clip[0] || ty < it.clip[1] || tx >= it.clip[2] || ty >= it.clip[3]) continue;
                            // In a tilted view a circle is drawn at its point on the screen, larger nearer the camera unless circle-pitch-scale is "viewport".
                            // With circle-pitch-alignment "map" it lies on the ground: an ellipse that the Jacobian of the projection at its
                            // center (per tile unit, over the scale of the tile) turns and foreshortens, as the circle shader of gl.ts (#2570).
                            const [x, y, depth] = tilt ? tr.projectTile(it.id, tx, ty) : [...apply(it.matrix, tx, ty), 1], z = tilt && !vp ? tr.cameraDistance / depth : 1;
                            if (depth <= 0 || H && H.side((it.id.x + tx / EXTENT) / 2 ** it.id.z, (it.id.y + ty / EXTENT) / 2 ** it.id.z) < 0) continue;
                            // With 3D terrain, a circle whose center nearer ground covers is left out (`hide`; #3434). The map hides each
                            // pixel of a circle with its depth buffer, so the map can draw part of a circle at the edge of a ridge.
                            if (hide && depth >= tr.cameraDistance / 10 && hide(x * Q, y * Q, depth)) continue;
                            const X = x + mv[0], Y = y + mv[1], J = tr.pitch > 0 && onMap ? [tr.projectTile(it.id, tx + 1, ty), tr.projectTile(it.id, tx, ty + 1)].flatMap(q => [q[0] - x, q[1] - y].map(v => v / it.scale * (vp ? depth / tr.cameraDistance : 1))) : null;
                            const mark = `<circle ${J ? `transform="matrix(${[...J, X, Y].map(num).join(' ')})"` : `cx="${num(X)}" cy="${num(Y)}"`} r="${num(J ? radius : radius * z)}" fill="${col}"${alpha('fill-opacity', a)}${stroke}/>`;
                            if (b.keys) keyed.push([b.keys[f], mark]); else body.push(mark);
                        }
                    }
                    continue;
                }
                const fill = b.type === 'fill';
                // A batch of a pattern fills each feature with its image (`patternOf`; `Batch.pats`), which ignores the color, at the
                // opacity of each feature. A feature whose image is missing draws nothing, as in the map.
                const pu = unit(it, r), pfs = patterned ? (b.pats ?? [p.pattern.eval(zoom)]).map(v => patternOf(v, it.id, tilt ? (x, y) => tr.projectTile(it.id, x, y).slice(0, 2).map(v => v * r) : (x, y) => [x * pu, y * pu], L.type === 'fill' ? uniform ?? undefined : undefined)) : null;
                if (pfs && !pfs.some(v => v)) continue;
                const gap = fill || p.gap.dd ? 0 : p.gap.eval(zoom), dash = fill ? null : b.dash ? (b.dash.length ? b.dash : null) : p.dash.eval(zoom) as number[] | null;
                const oc = fill && p.outline ? p.outline.eval(zoom) as RGBA : null;
                // The outline of a feature: its own color and opacity in `Batch.edge` when either depends on the feature (as the map draws it).
                const outlineOf = (f: number) => {
                    const e = b.edge, e1 = b.edge1 ?? e, o = f * 4, [et, ea] = b.edge1 ? colorT(p.outline, p.opacity, tz, zoom) : [0, 0];
                    const [c, a] = e ? [hex([0, 1, 2].map(k => mix(e[o + k], e1![o + k], et)), 1), mix(e[o + 3], e1![o + 3], ea) / 255] : oc ? [hex(oc), oc[3]] : ['', 0];
                    return a > 0 ? ` stroke="${c}" stroke-width="1"${alpha('stroke-opacity', a * opacity)}` : '';
                };
                // `line-gap-width` for each feature (#3190): `Batch.feat` has it after the blur, and its change to the next zoom after the offset and blur.
                const fm = b.featMask ?? 0, fk = [1, 2, 4, 8, 16].filter(k => fm & k).length, gi = fm & 2 ? fm & 1 : -1, gd = fm & 16 ? [1, 2, 4, 8].filter(k => fm & k).length : -1, tg = gd >= 0 ? paintT(p.gap, tz, zoom) : 0;
                const gapOf = (f: number) => gap + (gi >= 0 ? Math.max(0, b.feat![f * fk + gi] + (gd >= 0 ? b.feat![f * fk + gd] * tg : 0)) : 0);
                // The viewport in path units (plus a margin for stroke widths), to skip what is off screen. A path unit is 1 / r pixel
                // on the screen: in a flat view `1 / pu` units of this tile.
                const [a, bb, c, dd, e, ff] = it.matrix, det = a * dd - bb * c, unitsPerPx = r, pad = 24 * unitsPerPx;
                // (A loop, not `map` and a spread: in optimized code `map` gives an array that V8 counts as holey, and `svgParts`
                // left its optimized code when it met the packed array of the interpreter, #3372. The same for `pat` and `m` below.)
                const box = [Infinity, Infinity, -Infinity, -Infinity];
                for (const [x, y] of [[0, 0], [tr.width, 0], [0, tr.height], [tr.width, tr.height]]) {
                    const u = tilt ? x * r : (dd * (x - e) - c * (y - ff)) / det * pu, v = tilt ? y * r : (-bb * (x - e) + a * (y - ff)) / det * pu;
                    box[0] = Math.min(box[0], u); box[1] = Math.min(box[1], v); box[2] = Math.max(box[2], u); box[3] = Math.max(box[3], v);
                }
                box[0] -= pad; box[1] -= pad; box[2] += pad; box[3] += pad;
                // The defaults of a first view, whose bytes are in the page, drop more than those of `renderToSVG` (the owner's decision
                // in #3412): fills (and fill-extrusion) 3 and 8 pixels, lines 2 pixels. A value of the layer comes first.
                const fv = s.firstView, coarse = s.coarse, line = L.type === 'line';
                const minSize = (L.ssr?.minSize ?? (coarse && !line ? 8 : 0.8)) * unitsPerPx, tol = (L.ssr?.simplify ?? (coarse ? line ? 2 : 3 : 0.6)) * unitsPerPx;
                const P = tilt ? (pts: number[], close: boolean) => cut(tr, it.id, pts, close, undefined, hide) : undefined;
                // The pieces of a line with a gradient by their attributes, with the place in the gradient that orders them. The
                // paths of each line are written (`gp`) before the next line, so that a line is drawn over the lines before it,
                // as in the map.
                const gm = new Map<string, [number, string]>(), gp: string[] = [];
                const flush = () => {
                    for (const [attrs, [, d]] of [...gm].sort((x, y) => x[1][0] - y[1][0])) gp.push(`<path ${attrs} vector-effect="non-scaling-stroke" d="${d}"/>`);
                    gm.clear();
                };
                // `line-blur` (pixels) softens the whole layer of the tile with one blur. A value for each feature takes the value of the first feature.
                let blur = fill ? 0 : p.blur.dd ? 0 : p.blur.eval(zoom);
                if (!fill && p.blur.dd && b.featMask! & 1) {
                    const fk = [1, 2, 4, 8, 16].filter(v => b.featMask! & v).length, vals = Array.from({length: n}, (_, f) => b.feat![f * fk]);
                    blur = vals[0];
                    if (vals.some(v => v !== blur) && !blurred.has(L.id)) { blurred.add(L.id); console.warn(`[map-jr-gl] E3306 server render: the layer "${L.id}" has a line-blur that differs between features, and the SVG draws every line of a tile with the blur of its first feature. The map draws each feature with its own blur. To draw the same in both, use a blur that depends on the zoom only.`); }
                }
                for (let f = 0; f < n; f++) {
                    const pf = pfs?.[b.pi ? b.pi[f] : 0];
                    // (A line of a fill-extrusion layer has walls and no roof, and the picture has no walls.)
                    const lined = fill && !!b.closed?.[f];
                    if (pfs && !pf || lined && L.type !== 'fill') continue;
                    const [col, a] = pf ? [pf, (b.opacity ? b.opacity[f] / 255 : 1) * opacity] : styleOf(f), w = fill ? 0 : b.width ? mix(b.width[f], b.width1?.[f], tw) : p.width.eval(zoom), edge = fill ? outlineOf(f) : '';
                    // (The map draws the edges of a fill a pixel wide in its color, which is all that shows of a line without an area.)
                    const outline = edge || (lined && !pf && b.antialias !== false && a > 0 ? ` stroke="${col}" stroke-width="1"${alpha('stroke-opacity', a)}` : '');
                    if (fill ? a <= 0 && !outline : a <= 0 && !L.ramp || w <= 0) continue;
                    // A line-cap of each feature goes on the path of the feature, and a cap of the layer on its group. The
                    // dashes of a line with a cap of each feature are butt dashes, as in the map (`u_cap` of gl.ts).
                    // (A `line-join` of each feature, `joins`, goes on each path, as a `line-cap` of each feature does.)
                    const fc = b.caps ? LINE_CAPS[b.caps[f]] : b.cap, lj = b.joins && !fill ? linejoin(LINE_JOINS[b.joins[f]], b.miterLimit) : '', off = fill ? 0 : (b.offset ? b.offset[f] : p.offset.eval(zoom)) / it.scale;
                    // A line with a gap is one stroke of the gap and two widths, and a mask of the gap, made below, cuts the middle out (#3190).
                    // A blurred line is narrower by the blur, and the filter fades it out to the full width (#3192). A line narrower
                    // than a pixel keeps its width and its opacity: the antialiasing gives it the coverage of its width once (#3334). In a
                    // view with pitch the widths are foreshortened as on the ground, and the soft edge of the map, one pixel of the screen
                    // that reaches half a pixel of the ground out, makes the line (w + 1) * kt - 1 pixels wide (#3427). The line is drawn
                    // in the pieces of `tiltPieces`, each with its width `kt` and its factor `kd` of the dashes (#2570). A first view, whose
                    // bytes are in the page, draws a solid line with one width (the owner's decision in #3411). It keeps the pieces of a
                    // dashed line: dashes of one length do not meet the dashes of the map, which get shorter with the distance.
                    const look = (kt: number, kd: number) => {
                        const pat: number[] = [], wt = kt === 1 ? w : Math.max((w + 1) * kt - 1, w * kt / 4), gp0 = fill ? 0 : gapOf(f) * kt, sw = gp0 > 0 ? gp0 + 2 * wt : wt;
                        let da = '';
                        // (`sh`: line-dash-offset in pixels, as a stroke-dashoffset from 0 to the period. A value that grows moves the dashes toward the end of the line, #4362.)
                        let sh = 0;
                        if (dash) { for (const d of dash) { pat.push(d * Math.max(w, 0.5) * kd); da += (da ? ' ' : '') + num(pat[pat.length - 1]); } da = ` stroke-dasharray="${da}"`; const per = pat.reduce((t, v) => t + v, 0); sh = per > 0 ? ((-(p.dashOffset.dd ? 0 : p.dashOffset.eval(zoom)) * Math.max(w, 0.5) * kd) % per + per) % per : 0; }
                        return [pat, da, wt, (c: string, a: number) => `stroke="${c}" stroke-width="${num(Math.max(sw - blur, sw / 4))}"${alpha('stroke-opacity', a)}${gp0 > 0 ? ` data-gap="${num(gp0)}"` : ''}`, sh] as const;
                    };
                    const single = fv && !dash, pieces = tr.pitch > 0 && !fill ? tiltPieces(tr, it.id, b, f, it.scale, dash ? dash.reduce((t, d) => t + d, 0) * Math.max(w, 0.5) / it.scale : 0, single) : null;
                    if (b.progress && L.ramp) {
                        // (One width for the whole line, the mean of its pieces.)
                        const kt = pieces?.length ? r32(pieces.reduce((t, q) => t + q[3], 0) / pieces.reduce((t, q) => t + q[4], 0) / it.scale) : 1, [pat, da, , sk, shift] = look(kt, kt), per = pat.reduce((t, v) => t + v, 0);
                        // (The dashes go on from the tile before: `ahead`.)
                        const sh = per > 0 ? (shift + (b.ahead?.[f] ?? 0) * it.scale * kt) % per : 0;
                        wide = null;
                        // `line-gradient` (#3181): each ring is drawn in pieces of one color, at most 64 for the whole line and none
                        // shorter than 4 pixels, cut at the stops of a `step` gradient where they are far enough apart. The pieces
                        // are drawn in the order of the gradient. A piece of a smooth gradient after the first starts a line width
                        // (at least 4 pixels, at most half the piece before) before its cut, so that it draws the join and no seam
                        // shows; a piece of a `step` gradient starts at its stop, and the piece before it runs on 1 pixel under it.
                        // The pieces of one color of a line share a path. The opacity of the layer is on the group of the tile, so
                        // that the line is not darker where pieces overlap. The pieces have butt ends, the cap of the layer is a path
                        // of its own at the two ends of the line (as `capEnds` writes it), and the dashes run on from piece to piece.
                        const {ramp, steps} = L, from = b.progress[f * 2], span = b.progress[f * 2 + 1] - from, sc = it.scale;
                        // A `line-opacity` of each feature (#3504) is in the alpha of the color of the feature (white), and multiplies the alpha of each piece.
                        const fo = p.opacity.dd && b.color ? mix(b.color[f * 4 + 3], b.color1?.[f * 4 + 3], ta) / 255 : 1;
                        const minLen = Math.max(4, 2 / unitsPerPx) / sc, lead = Math.max(w, 4, 2 / unitsPerPx) / sc;
                        // The number of stops at or before `t` (a binary search).
                        const idx = (t: number) => { let lo = 0, hi = steps!.length; while (lo < hi) { const c = lo + hi >> 1; if (steps![c] <= t) lo = c + 1; else hi = c; } return lo; };
                        pathData(b, f, false, box, pu, minSize, tol, undefined, off, P, pts => {
                            const m = pts.length / 2, cum = [0];
                            for (let i = 1; i < m; i++) cum.push(cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]));
                            const total = cum[m - 1], gap = Math.max(minLen, total / 64 / span), prog = (d: number) => from + span * d / total;
                            // The points of the ring from the distance `s` to `e` along it.
                            const part = (s: number, e: number) => {
                                const o: number[] = [];
                                for (let i = 0; i < m - 1; i++) if (cum[i + 1] >= s && cum[i] <= e) {
                                    for (const d of o.length ? [Math.min(e, cum[i + 1])] : [Math.max(s, cum[i]), Math.min(e, cum[i + 1])]) {
                                        const u = (d - cum[i]) / (cum[i + 1] - cum[i] || 1);
                                        o.push(pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * u, pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * u);
                                    }
                                }
                                return o;
                            };
                            for (let d = 0, e = 0, c = 0; d < total; c = d, d = e) {
                                e = d + gap;
                                if (steps) { const t = steps[idx(prog(e))]; e = t === undefined ? total : (t - from) / span * total; }
                                if (!(total - e >= minLen)) e = total;
                                const s = steps ? d : d && d - Math.min(lead, (d - c) / 2), t = prog((d + e) / 2), i = steps ? idx(t) - 1 : Math.round(t * 255), ra = ramp![i * 4 + 3];
                                const cp = fc! > 'r' && (!d || e >= total) ? {half: fc! < 's' ? 0.01 : w / 2 * unitsPerPx, pat, px: 1 / unitsPerPx, e: '', x: (d ? 1 : 0) + (e < total ? 2 : 0), o: s * sc + sh} : undefined;
                                const q = ringPath(part(s, steps && e < total ? e + 1 / sc : e), false, box, pu, 0, tol, cp, P), k0 = sk(hex([0, 1, 2].map(k => ramp![i * 4 + k] / ra)), ra / 255 * fo);
                                const add = (key: string, d: string) => d && ra && gm.set(key, [gm.get(key)?.[0] ?? t, (gm.get(key)?.[1] ?? '') + d]);
                                add(k0 + lj + (da ? da + ` stroke-dashoffset="${num(s * sc + sh)}"` : ''), q);
                                add(k0 + (fc! < 's' ? ' stroke-linecap="round"' : ''), cp?.e ?? '');
                            }
                        });
                        flush();
                        continue;
                    }
                    // A translucent feature of a fill layer whose box overlaps another keeps a path of its own, so that it darkens
                    // where they overlap, as the map blends each feature (#3311). A fill-extrusion layer keeps one path: the map draws
                    // each pixel of its layer once (stencil). `\n` and the feature end the key and are cut off below. With one color and
                    // one opacity for the layer, the order does not change the blend, so the features of one set of `overlaps` share a path.
                    const own = fill && a < 1 && L.type === 'fill' && (lap ??= overlaps(b))[f], set = own && uniform && !p.opacity.dd ? own : f;
                    if (own || outline) wide = null;
                    one(num(a));
                    // (Where `cut` cuts the rings of the tile in strips or at the edge of the world, the outline is a path of its own
                    // along the rings as they are, so that it is not drawn along the cuts or on to the pole (#3366).)
                    // (And where the rings are not the line itself, as `lineArea` says.)
                    const apart = !!outline && (lined || !!P && splits(tr, it.id));
                    // A translucent line of several pieces is a group with its opacity, so that the pieces, which overlap where
                    // they meet, are not darker there. Its caps of each feature go on the group.
                    const lc = (b.caps && !dash ? linecap(fc, dash) : '') + lj, grp = !!pieces && !single && pieces.length > 1 && a < 1 && !gapOf(f);
                    let fg = '';
                    for (const [kt, kd, geom] of pieces ?? [[1, 1, b.geom] as const]) {
                        const [pat, da, wt, sk, sh] = look(kt, kd);
                        const key = fill ? `fill="${col}"${alpha('fill-opacity', a)}${apart ? '' : outline}${own ? '\n' + set : ''}` : sk(col, grp ? 1 : a) + da + (sh ? ` stroke-dashoffset="${num(sh)}"` : '') + (grp ? '' : lc);
                        const cap = dash && fc === 'square' ? {half: wt / 2 * unitsPerPx, pat, px: 1 / unitsPerPx, e: '', o: sh} : undefined;
                        // (A solid line without an offset is joined to the lines of its look below: `joins`. The ring of a polygon has no loose end.)
                        const d = turn <= 1 && !fill && !dash && !off && !grp && !b.closed?.[f] && (!pieces || single) ? (gather(key, f), '')
                            : pieces && !single ? pathData({...b, geom, closed: b.closed?.slice(f, f + 1), joins: b.joins?.slice(f, f + 1)}, 0, fill, box, pu, minSize, tol, cap, off, P) : lined ? pathData({...b, geom: lineArea(b, f)}, 0, true, box, pu, minSize, tol, cap, off, P) : pathData(b, f, fill, box, pu, minSize, tol, cap, off, P);
                        const add = (k: string, d: string) => { if (!d) return; if (grp) fg += `<path ${k} vector-effect="non-scaling-stroke" d="${d}"/>`; else groups.set(k, (groups.get(k) ?? '') + d); };
                        add(key, d);
                        if (cap?.e) { add(sk(col, grp ? 1 : a), cap.e); lineKeys.add('cap'); }
                        // (Lines of two looks can cross, and the map blends them there. The pieces of one line are one look.)
                        if (!fill) lineKeys.add(pieces && !single ? col + a + ' ' + w + ' ' + gapOf(f) + dash + lc : key);
                    }
                    if (fg) groups.set('\0' + f, `<g${alpha('opacity', a)}${lc}>${fg}</g>`);
                    // (The outline after the fill, so that it is drawn over it. A ring is an open line there, closed by its first point.)
                    const o = apart ? pathData(b, f, false, box, pu, minSize, tol, undefined, off, pts => { const line = pts.length > 4 ? [...pts, pts[0], pts[1]] : pts; return tilt ? cut(tr, it.id, line, false, undefined, hide) : [line]; }) : '', ok = `fill="none"${outline}`;
                    if (o) groups.set(ok, (groups.get(ok) ?? '') + o);
                }
                // (A look whose lines are all off the screen or under `minSize` writes nothing, as without the joins.)
                for (const [key, j] of joins) { const d = groups.get(key)! + pathData({...b, geom: joinLines(b.geom, j, cos => cos >= turn)}, 0, false, box, pu, minSize, tol, undefined, 0, P); if (d) groups.set(key, d); else groups.delete(key); }
                if (!groups.size && !gp.length) continue;
                const m = tilt ? [1 / r, 0, 0, 1 / r, 0, 0] : [+(a / pu).toFixed(6), +(bb / pu).toFixed(6), +(c / pu).toFixed(6), +(dd / pu).toFixed(6), +e.toFixed(2), +ff.toFixed(2)];
                // fill-translate and line-translate move the group (and its clip) by pixels of the screen.
                const mv = screenTranslate(p.translate.eval(zoom), p.translateAnchor.eval(zoom), tr.bearing);
                m[4] = +(m[4] + mv[0]).toFixed(2); m[5] = +(m[5] + mv[1]).toFixed(2);
                // The filter is on a group outside the transformed one, so that its deviation is in pixels of the image.
                let blurId = '';
                // (A blurred line keeps its opacity and the clip of the tile: the blur of each tile softens the edge of its clip.)
                if (blur > 0) {
                    wide = null;
                    const look = `<feGaussianBlur stdDeviation="${num(blur / 2.5)}"/>`;
                    if (!(blurId = filters.get(look) ?? '')) { filters.set(look, blurId = 'f' + filters.size); defs.push(`<filter id="${blurId}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="${tr.width + 40}" height="${tr.height + 40}">${look}</filter>`); }
                    body.push(`<g filter="url(#${blurId})">`);
                }
                tiles.push([body.length, it]);
                body.push(`<g transform="matrix(${m.join(' ')})" clip-path="url(#${clipOf(it, r)})"${fill ? '' : ` fill="none"${b.caps || gp.length ? '' : linecap(b.cap, dash)}${b.joins ? '' : linejoin(b.join, b.miterLimit)}`}${gp.length ? alpha('opacity', opacity) : ''}>`, ...gp);
                for (let [attrs, d] of groups) if (attrs[0] == '\0') body.push(d); else if (d && !fill) {
                    // (The mask of the gap has the join of the line: the join of each feature, `joins`, is in the key of its path.)
                    attrs = attrs.replace(/ data-gap="([^"]*)"/, (_, g) => { // (A mask does not honor non-scaling-stroke in Chromium, so its width is in path units.)
                        const id = 'm' + masks++, x = box[0], y = box[1], mw = box[2] - x, mh = box[3] - y;
                        defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="${num(x)}" y="${num(y)}" width="${num(mw)}" height="${num(mh)}"><rect x="${num(x)}" y="${num(y)}" width="${num(mw)}" height="${num(mh)}" fill="#fff"/><path d="${d}" fill="none" stroke="#000" stroke-width="${num(+g / Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])))}"${b.joins ? attrs.match(/ stroke-linejoin="[a-z]+"/)?.[0] ?? '' : b.join === 'round' || b.join === 'bevel' ? ` stroke-linejoin="${b.join}"` : ''}/></mask>`);
                        return ` mask="url(#${id})"`;
                    });
                    lines.push([body.length, attrs, d]); seen.set(d, (seen.get(d) ?? 0) + 1); body.push(''); }
                else if (d) body.push(`<path ${attrs.split('\n')[0]}${fill && !attrs.includes(' stroke=') ? '' : ' vector-effect="non-scaling-stroke"'} d="${d}"/>`);
                body.push('</g>');
                if (blurId) body.push('</g>');
            }
        }
        for (const [, mark] of keyed.sort((a, b) => a[0] - b[0])) body.push(mark);
        // (From the farthest, so that a ridge near the camera hides the ground behind it, as the depth buffer of the map does.)
        if (ground.length) body.push(ground.sort((a, b) => b[0] - a[0]).map(g => g[1]).join(''));
        if (blended >= 0) { body[blended] = '<g style="isolation:isolate">' + body[blended]; body.push('</g>'); }
        if (wide != null && lineKeys.size < 2 && (L.type === 'fill' || L.type === 'line' || L.type === 'fill-extrusion')) {
            const at = alpha(L.type === 'line' ? 'stroke-opacity' : 'fill-opacity', +wide), mark = marks[marks.length - 1];
            for (const [i, it] of tiles) body[i] = body[i].replace(`url(#${clipOf(it, r)})`, `url(#${wideClip(it, r)})`);
            if (at) {
                // (And the opacity of the groups of translucent lines in pieces, which start with it.)
                for (let i = wideAt; i < body.length; i++) body[i] = body[i].replace(at, '').replace('<g' + alpha('opacity', +wide), '<g');
                for (let i = wideLines; i < lines.length; i++) lines[i][1] = lines[i][1].replace(at, '');
                mark[2] = alpha('opacity', +wide * +(/^ opacity="([^"]*)"/.exec(mark[2] ?? '')?.[1] ?? 1)) + (mark[2] ?? '').replace(/^ opacity="[^"]*"/, '');
            }
            // In a tilted view Chromium without a GPU drew a group with opacity over the wide clips, whose paths reach far past the
            // image, with blocks of 256 pixels in wrong colors, and took about 8 times as long, unless the group starts with an empty
            // rectangle of the image (measured in #3321 and its review). (`body.length > wideAt`: the layer drew something.)
            if (tilt && mark[2] && body.length > wideAt) body[wideAt] = `<rect width="${tr.width}" height="${tr.height}" fill="none"/>` + body[wideAt];
        }
        // (A layer that drew nothing writes nothing, as without the tint.)
        if (tintAt >= 0) { if (body.length > tintAt) body.push('</g>'); else body.pop(); }
    }
    // The clips of the two triangles of a cell on 3D terrain (see above), 0.03 of the cell larger on their long side.
    // A raster of a tilted view also has clips that reach farther past a small cell (`EDGES`). Only the clips that a cell uses are written (#3672).
    for (const k of tiers) {
        const e = EDGES[k], n = k || '';
        defs.push(`<clipPath id="t0${n}"><path d="M${num(-e)} ${num(-e)}H${num(1 + 2 * e)}L${num(-e)} ${num(1 + 2 * e)}z"/></clipPath>`, `<clipPath id="t1${n}"><path d="M${num(1 + e)} ${num(1 + e)}H${num(-2 * e)}L${num(1 + e)} ${num(-2 * e)}z"/></clipPath>`);
    }


    const pathIds = new Map<string, string>();
    for (const [i, attrs, d] of lines) {
        if (seen.get(d)! < 2) { body[i] = `<path ${attrs} vector-effect="non-scaling-stroke" d="${d}"/>`; continue; }
        let id = pathIds.get(d);
        if (!id) { pathIds.set(d, id = 'p' + pathIds.size); defs.push(`<path id="${id}" vector-effect="non-scaling-stroke" d="${d}"/>`); }
        body[i] = `<use href="#${id}" ${attrs}/>`;
    }
    // Each style layer that drew something is a group with its id in `data-layer`. It is not an `id`: the ids of one
    // document must be unique, and the clip, path and icon ids above or a second SVG on the same page could repeat it.
    if (foggy >= 0 && foggy === s.layers.length - 1) drawFog();
    if (airAt < 0) airAt = body.length;
    marks.push(['', body.length]);
    // (Labels of a layer that `layers` does not have are drawn above all layers.)
    for (const list of byLayer.values()) symbols(list);
    marks.forEach(([layer, at, extra], k) => {
        const end = marks[k + 1]?.[1];
        if (end === undefined || end === at || !layer) return;
        body[at] = `<g data-layer="${escapeXML(layer)}"${extra ?? ''}>${body[at]}`;
        body[end - 1] += '</g>';
    });
    // (The atmosphere is over the layers below the first symbol layer and under the labels, as in the map.)
    const air = halo(tr, s.sky as Sky | undefined, s.light, 'atmosphere');
    if (air) { defs.push(air[0]); body[airAt] = air[1] + (body[airAt] ?? ''); }

    return {open: `<svg xmlns="http://www.w3.org/2000/svg" width="${tr.width}" height="${tr.height}" viewBox="0 0 ${tr.width} ${tr.height}" role="img" aria-label="${escapeXML(s.label ?? 'Map')}"${s.rootAttrs ? ' ' + s.rootAttrs : ''}>`, defs, body: body.join('')};
}

// (In src/server/credits.ts, which the Nitro plugin of <MapJrImage> imports too.)
export {cleanCredits} from './credits.ts';
