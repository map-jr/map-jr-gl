import {EXTENT, GEOJSON_LAYER, clamp, mercX, mercY, projectionOf, type Proj, type TileID, type Transform} from '../geo/geo.ts';
import {decodeVectorTile} from './mvt.ts';
import {compileFilter, compileProp, type MapStates} from '../style/expr.ts';
import type {TileLayers} from './tile.ts';
import type {GeoJSONGeometry} from '../page/host.ts';

/** A feature found by a query. It comes straight from the tile data, whether or not any style layer draws it. */
export interface QueriedFeature {
    /** The id of the source. */
    source: string;
    /** The layer of the vector tile. */
    sourceLayer: string;
    /** The id of the feature in its source, if it has one. */
    id?: number | string;
    /** The type of the geometry. */
    type: 'Point' | 'LineString' | 'Polygon';
    /** Not set by `querySource`. */
    layer?: string;
    /** The properties of the feature. */
    properties: Record<string, unknown>;
    /** The geometry as GeoJSON, in longitude and latitude. `querySource` sets it only with `geometry: true`. */
    geometry?: Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}>;
}
export interface TileQuery {
    source: string; z: number; x: number; y: number;
    /** The URL is that of this ancestor (zoom, x and y), whose features are cut to the tile (see `standIn` in engine.ts). */
    cut?: [number, number, number];
    /**
     * The name of the projection of the map, in which the geometry of a feature is given back (Mercator without it).
     * `world` gives world positions, which the engine turns into lng/lat (a projection of `addProjection`, see `fromWorld`).
     */
    proj?: string;
    /** The zoom that the filters of `sets` see, when it is not `z`: the over-zoomed zoom of a tile past the source's `maxzoom`, as in MapLibre GL JS. */
    zoom?: number;
    /** Query position and tolerance in tile units (0..EXTENT). */
    px: number; py: number; radius: number;
    sourceLayers?: string[];
    filter?: unknown;
    geometry?: boolean;
    /**
     * A rectangle in tile units to search, in place of the position. On a turned or tilted map, the first four numbers
     * are the box around the ground of the rectangle of the screen, and the rest are the corners of that ground (x, y).
     */
    box?: number[];
    /** Several questions in one pass: for each, a style layer's name, source layer, filters and tolerance in tile units. */
    sets?: QuerySet[];
}
/** A feature of a GeoJSON source as a tile gives it for a rectangle: `index` is its place in the data of the source. The engine removes it. */
/** (`near`: the polygons of a building that `QuerySet.sweep` touches, see `nearRings`. `depth`: how far a found building is from the camera, see query-buildings.ts. The page orders the buildings by it.) */
/** (`heights`: for a set with `raised`, the height in meters of each point of the geometry, in its order.) */
export type FoundFeature = QueriedFeature & {index?: number; at?: string; depth?: number; near?: number[][][]; heights?: number[]};
/**
 * A key for a feature that several tiles hold, so that a query gives the feature one time: for a GeoJSON feature its
 * place in the data, and for another feature its id. Two GeoJSON features with the same id are two results, as in
 * MapLibre GL JS. It is empty for a feature that has neither. It removes `index`.
 */
export function featureKey(f: FoundFeature): string {
    const i = f.index;
    delete f.index;
    delete f.at;
    return f.id === undefined && i === undefined ? '' : `${i ?? ''}|${f.layer}|${f.source}|${f.sourceLayer}|${i === undefined ? f.id : ''}`;
}
export interface QuerySet {
    /**
     * A symbol layer: each feature gets `at`, the tile and the place of the feature in it, which the labels of the tile carry too
     * (`LabelSrc.at`). The places listed here are found without the test of their geometry: the label of a feature can lie far
     * from its line when it belongs to a road that comes in parts.
     */
    at?: number[];
    layer: string; sourceLayer?: string; filter?: unknown; also?: unknown; radius: number;
    /** A line layer: the rings of a polygon are drawn as lines, so a feature of a polygon is found near its rings only. */
    ring?: boolean;
    /** A line layer: its `layout`, for the shape of its ends and corners (see `sightTouches` of query-screen.ts). */
    layout?: Record<string, unknown>;
    /**
     * `circle`: the layer draws circles at the vertices of a feature, so only the vertices are tested (MapLibre GL JS
     * `circleIntersection`). `fill`: a Point feature is never found. `fill` and `fill-extrusion`: a line is found in the
     * ring that it makes, as in MapLibre GL JS (#5216).
     */
    kind?: 'circle' | 'fill' | 'fill-extrusion';
    /** A fill-extrusion layer: the ground that its buildings can hide from the camera at the question (see `groundBehind` of query-buildings.ts), in tile units (a third number is a height, see `under`). A feature with a polygon whose box touches it is found, and `buildingDepth` tests it afterwards. */
    sweep?: number[][];
    /** A circle or line layer of a source with `heightMode`: the features come with the heights of their points, and the engine tests them on the screen (see `raised` in engine-query.ts). */
    raised?: boolean;
    /** A circle layer: the first value is true when `circle-pitch-alignment` is `map`, the second when `circle-pitch-scale` is `map`. */
    pitch?: [boolean, boolean];
    /**
     * A circle or line layer whose size depends on the feature, which each feature is tested with at the zoom of the
     * map, as in MapLibre GL JS: for a circle `a` is `circle-radius` and `b` is `circle-stroke-width`; for a line (`line`)
     * `a` is `line-width` and `b` is `line-gap-width`, all in pixels. `scale` is the tile units of one pixel; without
     * it the set's `radius` is used. For a line `o` is `line-offset` in pixels: the line is tested where it is drawn,
     * moved to the right of its direction, as MapLibre GL JS does (`offsetLine`).
     * For a fill-extrusion layer `a` is `fill-extrusion-height` and `b` is `fill-extrusion-base`, in meters, also when they
     * are numbers (see `buildingDepth`).
     */
    size?: {line?: boolean; a: unknown; b: unknown; o?: unknown; zoom: number; scale?: number};
    /**
     * A circle or line layer whose size depends on the feature: the largest `circle-radius` and `circle-stroke-width`, or
     * `line-width`, `line-gap-width` and `line-offset` (without its sign), in pixels of its features in the data that the
     * map has, as MapLibre GL JS takes from each bucket (`getMaximumPaintValue`).
     */
    most?: number[];
    /**
     * A circle, fill, line or fill-extrusion layer with `*-translate`: how far it is drawn from its features, in pixels
     * of the screen at a pitch of 0 (`tileShift` turns it along the axes of the map, where the shaders and MapLibre GL JS
     * move the feature).
     */
    translate?: [number, number];
}

/**
 * How far a set is drawn from its features along the axes of the map, in pixels at the zoom of the map: `translate`
 * turned back by the bearing. MapLibre GL JS moves the query by this distance in tile units (`translatePosition`), so
 * on a pitched map the screen distance depends on the place.
 */
export const tileShift = (tr: Transform, s: QuerySet): [number, number] | undefined => {
    if (!s.translate) return undefined;
    const a = tr.bearing * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), [x, y] = s.translate;
    return [x * c - y * n, x * n + y * c];
};

/** The rectangle of a tile (in tile units) that a set is tested with: moved back by its shift in pixels, as MapLibre GL JS does. */
export const shiftBox = (box: number[], move: number[] | undefined, scale: number): number[] => move ? box.map((v, i) => v - move[i & 1] * scale) : box;

/**
 * How many pixels of the screen the tiles under a rectangle grow by for a set that is drawn moved: its shift, which on a
 * tilted map is longer near the bottom of the screen (as `pitchedCircles` grows a circle).
 */
export function moveReach(tr: Transform, box: number[], s: QuerySet): number {
    const d = s.translate ? Math.hypot(...s.translate) : 0;
    return d && tr.pitch ? d * Math.max(1, tr.perspectiveAt(...placeAt(tr, tr.width / 2, Math.max(box[3], tr.height)))) : d;
}

/**
 * The largest absolute value of a size that depends only on the zoom: a number, a function with `stops` on the zoom,
 * or `interpolate` or `step` on `["zoom"]` with numbers as outputs. Any other size gives `Infinity`.
 */
function bound(v: any): number {
    const most = (o: unknown[]) => o.every(x => typeof x === 'number') ? Math.max(...o.map(x => Math.abs(x as number))) : Infinity;
    if (typeof v === 'number') return Math.abs(v);
    if (v && Array.isArray(v.stops) && v.property === undefined) return most(v.stops.map((s: unknown[]) => s[1]));
    if (!Array.isArray(v) || !Array.isArray(v[v[0] === 'step' ? 1 : 2]) || v[v[0] === 'step' ? 1 : 2][0] !== 'zoom') return Infinity;
    return /^interpolate/.test(v[0]) ? most(v.filter((_, k) => k > 3 && k % 2 === 0)) : v[0] === 'step' ? most(v.filter((_, k) => k > 1 && k % 2 === 0)) : Infinity;
}

/**
 * How far from its features a set draws in pixels of the screen, which the choice of tiles of a query grows by: its
 * `radius`, or for a size that depends only on the zoom its largest value. A size of a circle that depends on the
 * feature, or a width, gap or offset of a line that does, takes the largest value in `most`. Any other size keeps its `radius`.
 */
export function setReach(s: QuerySet): number {
    if (!s.size) return s.radius;
    const z = s.size, d = (v: unknown, x: number, i: number) => { const n = bound(v ?? x); return n < Infinity ? n : s.most?.[i] ?? n; }, w = d(z.a, z.line ? 1 : 5, 0), b = d(z.b, 0, 1);
    const r = (z.line ? (b > 0 ? b + 2 * w : w) / 2 : w + b) + (z.o === undefined ? 0 : d(z.o, 0, 2));
    return r < Infinity ? r : s.radius;
}

/** The box around the points of `c` from number `i` to `end`: left, top, right, bottom. */
export function boxOf(c: number[], i = 0, end = c.length) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (; i < end; i += 2) x0 = Math.min(x0, c[i]), x1 = Math.max(x1, c[i]), y0 = Math.min(y0, c[i + 1]), y1 = Math.max(y1, c[i + 1]);
    return [x0, y0, x1, y1];
}
function outside(c: number[]) {
    const [x0, y0, x1, y1] = boxOf(c);
    return x1 < 0 || y1 < 0 || x0 > EXTENT || y0 > EXTENT;
}

const TYPES = ['Point', 'Point', 'LineString', 'Polygon'] as const;

function segmentDistSq(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
    return (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
}

/** True if the segment a-b is at most the square root of `r2` from the convex area whose corners are `q` from number 4 on. */
function segmentNearArea(ax: number, ay: number, bx: number, by: number, q: number[], r2: number) {
    let left = false, right = false;
    for (let i = 4, j = q.length - 2; i < q.length; j = i, i += 2) {
        const x = q[j], y = q[j + 1], u = q[i], v = q[i + 1];
        const a = (u - x) * (ay - y) - (v - y) * (ax - x), b = (u - x) * (by - y) - (v - y) * (bx - x);
        const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax), d = (bx - ax) * (v - ay) - (by - ay) * (u - ax);
        if (a * b < 0 && c * d < 0) return true;
        if (Math.min(segmentDistSq(ax, ay, x, y, u, v), segmentDistSq(bx, by, x, y, u, v), segmentDistSq(u, v, ax, ay, bx, by)) <= r2) return true;
        if (a > 0) left = true;
        if (a < 0) right = true;
    }
    // (The point a is in the area: it is on the same side of each edge.)
    return left !== right;
}

/** True if the segment a-b touches the rectangle. */
function segmentInBox(ax: number, ay: number, bx: number, by: number, x0: number, y0: number, x1: number, y1: number) {
    if ((ax >= x0 && ax <= x1 && ay >= y0 && ay <= y1) || (bx >= x0 && bx <= x1 && by >= y0 && by <= y1)) return true;
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(ay, by) < y0 || Math.min(ay, by) > y1) return false;
    // Both ends are outside: the segment touches the rectangle only if the corners are not all on one side of it.
    const side = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), s = [side(x0, y0), side(x1, y0), side(x1, y1), side(x0, y1)];
    return !(s.every(v => v > 0) || s.every(v => v < 0));
}

/** The features of a query with `proj: 'world'`, with their geometry in lng/lat of the projection `P`. */
export function fromWorld(P: Proj, found: QueriedFeature[]) {
    const back = (c: any): any => typeof c[0] == 'number' ? [P.lng(c[0], c[1]), P.lat(c[0], c[1])] : c.map(back);
    for (const f of found) if (f.geometry) f.geometry = {...f.geometry, coordinates: back(f.geometry.coordinates)};
    return found;
}

/** True if a feature's geometry is at the position (within the radius), or touches the box when one is given. */
export function touches(type: number, c: number[], ends: number[], px: number, py: number, radius: number, box?: number[]): boolean {
    const r2 = radius * radius, x0 = box ? box[0] - radius : 0, y0 = box ? box[1] - radius : 0, x1 = box ? box[2] + radius : 0, y1 = box ? box[3] + radius : 0;
    // For a box, "inside" asks if one corner of the box is in the polygon: that finds a polygon that contains the whole box.
    const area = box && box.length > 4 ? box : undefined, qx = area ? area[4] : box ? box[0] : px, qy = area ? area[5] : box ? box[1] : py;
    const lo = box ? y0 : py - radius, hi = box ? y1 : py + radius;
    let inside = false, start = 0;
    for (const end of ends) {
        if (type === 1) {
            const x = c[start * 2], y = c[start * 2 + 1];
            if (box ? x >= x0 && x <= x1 && y >= y0 && y <= y1 && (!area || segmentNearArea(x, y, x, y, area, r2)) : (x - px) ** 2 + (y - py) ** 2 <= r2) return true;
        } else {
            for (let i = start, j = type === 3 ? end - 1 : start; i < end; j = i++) {
                const ay = c[j * 2 + 1], by = c[i * 2 + 1];
                // (A segment that is wholly above or below the question is not near it and does not cross its ray: the
                // water of a tile has thousands of them.)
                if (ay < lo && by < lo || ay > hi && by > hi) continue;
                const ax = c[j * 2], bx = c[i * 2];
                if (i !== j && (box ? segmentInBox(ax, ay, bx, by, x0, y0, x1, y1) && (!area || segmentNearArea(ax, ay, bx, by, area, r2)) : segmentDistSq(px, py, ax, ay, bx, by) <= r2)) return true;
                // Even-odd crossing test over all rings handles holes and multi-polygons alike.
                if (type === 3 && (ay > qy) !== (by > qy) && qx < (bx - ax) * (qy - ay) / (by - ay) + ax) inside = !inside;
            }
        }
        start = end;
    }
    return inside;
}

/**
 * How far from its geometry a feature is found, in pixels: for a circle the radius `a` and the stroke `b`; for a line
 * half of the width `a`, or of the gap `b` and two widths when there is a gap, as MapLibre GL JS draws it (with no
 * minimum, as in MapLibre GL JS).
 */
export const sizeOf = (line: boolean | undefined, a: number, b: number) => line ? (b > 0 ? b + 2 * a : a) / 2 : a + b;

/**
 * The lines of `c` (rings that end at `ends`) moved by `d` to the right of their direction, as the map draws them: see
 * `tessellateLine`. `closed`: each is a ring that ends at its first point, and has the same corner at its two ends.
 * `near`: how far from a sharp corner each segment has a pair of vertices (`Batch.sharp`). A corner that turns more than
 * 120 degrees gets more points, and `ends` changes.
 */
function offsetLine(c: number[], ends: number[], d: number, closed: boolean, near: number) {
    const out: number[] = [], unit = (x: number, y: number) => { const l = Math.hypot(x, y); return l ? [x / l, y / l, l] : [0, 0, 0]; };
    let start = 0;
    for (let r = 0; r < ends.length; r++) {
        const end = ends[r];
        for (let i = start; i < end; i++) {
            const x = c[i * 2], y = c[i * 2 + 1], a = i > start ? i - 1 : closed ? end - 2 : i, b = i < end - 1 ? i + 1 : closed ? start + 1 : i;
            // (The normal of a segment of zero length is zero, so a repeated point takes the normal of the other segment.)
            const [ax, ay, al] = unit(x - c[a * 2], y - c[a * 2 + 1]), [cx, cy, cl] = unit(c[b * 2] - x, c[b * 2 + 1] - y), [bx, by] = unit(-ay - cy, ax + cx), cos = by * cx - bx * cy;
            if (cos < 0.5 && al && cl) {
                // Twice the offset along the bisector, eased to the normal of each segment for a miter from 3 to 8. The pair
                // on each segment near the corner moves along the segment with the corner, by `m`.
                const e = Math.min(1, Math.max(0, .2 / cos - .6)), g = d * e, k = 2 * (d - g), m = near + Math.sign(ax * cy - ay * cx) * k * Math.sqrt(.75);
                if (near && al > 2 * near) out.push(x - ax * m - ay * d, y - ay * m + ax * d);
                out.push(x + k * bx - ay * g, y + k * by + ax * g, x + k * bx - cy * g, y + k * by + cx * g);
                if (near && cl > 2 * near) out.push(x + cx * m - cy * d, y + cy * m + cx * d);
            } else out.push(x + bx * d / (cos || 1), y + by * d / (cos || 1));
        }
        ends[r] = out.length / 2;
        start = end;
    }
    return out;
}

/**
 * The boxes of the features of one source layer of a decoded tile: x0, y0, x1, y1 of each feature, in tile units. A
 * feature with no point has a box that nothing touches.
 */
export type TileBoxes = Record<string, {box: Float32Array; /** The geometry of the features that a question has read, by their place. */ read: ({c: number[]; ends: number[]; /** See `ringsOf`. */ rings?: number[]} | undefined)[]; /** How many numbers `read` holds. */ kept: number}>;
/**
 * A decoded tile keeps at most this many numbers of geometry for the next questions, in all its source layers: up to
 * about 3 megabytes for a tile, and a tile worker keeps six tiles.
 */
const KEPT_NUMBERS = 4e5;
function boxesOf(features: TileLayers[string]['features']): Float32Array {
    const out = new Float32Array(features.length * 4), c: number[] = [], ends: number[] = [];
    for (let i = 0, o = 0; i < features.length; i++, o += 4) {
        c.length = ends.length = 0;
        features[i].geometry(EXTENT, c, ends);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let k = 0; k < c.length; k += 2) { const x = c[k], y = c[k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        out[o] = x0; out[o + 1] = y0; out[o + 2] = x1; out[o + 3] = y1;
    }
    return out;
}

/** Whether the line between the two points of `sweep` starts in the ring of `c` from point `start` to `end`, or crosses it. */
function onWay(c: number[], start: number, end: number, [[px, py], [qx, qy]]: number[][]): boolean {
    let inside = false;
    for (let i = start, j = end - 1; i < end; j = i++) {
        const ax = c[j * 2], ay = c[j * 2 + 1], bx = c[i * 2], by = c[i * 2 + 1], side = (x: number, y: number) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), way = (x: number, y: number) => (qx - px) * (y - py) - (qy - py) * (x - px);
        if (way(ax, ay) * way(bx, by) <= 0 && side(px, py) * side(qx, qy) <= 0) return true;
        if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) inside = !inside;
    }
    return inside;
}

/** The rings of a feature, five numbers for each: which way it turns (0: not at all) and its box. A line and a point are rings that turn the same way. */
function ringsOf(type: number, c: number[], ends: number[]): number[] {
    const out: number[] = [];
    let start = 0;
    for (const end of ends) {
        let a = type === 3 ? 0 : 1;
        if (type === 3) for (let i = start, j = end - 1; i < end; j = i++) a += (c[j * 2] - c[i * 2]) * (c[i * 2 + 1] + c[j * 2 + 1]);
        out.push(Math.sign(a), ...boxOf(c, start * 2, end * 2));
        start = end;
    }
    return out;
}

/**
 * The polygons of a feature whose box touches `sweep` (for a point, those that the line of sight passes over), each as its rings
 * (the numbers of `c`; the last point of a ring is not its first). One feature can have all the buildings of a tile, and
 * only a few of them are on the line of sight. `rings`: see `ringsOf`.
 */
function nearRings(c: number[], ends: number[], sweep: number[][], rings: number[]): number[][][] {
    const out: number[][][] = [];
    let outer = 0, open = false;
    for (let k = 0, o = 0; k < ends.length; k++, o += 5) {
        const a = rings[o], start = k ? ends[k - 1] : 0;
        if (!a) continue;
        // (A ring that turns as the first one does starts a polygon: see the geometry of `queryTile`.)
        if (!outer) outer = a;
        if (a === outer) { open = meets(sweep, rings, o + 1) && (sweep.length > 2 || onWay(c, start, ends[k], sweep)); if (open) out.push([]); }
        if (open) out[out.length - 1].push(c.slice(start * 2, ends[k] * 2));
    }
    return out;
}

/**
 * Finds every feature in a vector tile at (or within `radius` of) a position, or in a box. With `boxes` (kept by the
 * caller with the decoded tile, and filled here at the first question for a source layer), a later question reads
 * only the features near it: the result is the same.
 */
/** `states` is the feature state of the source (by "sourceLayer|id"), which a size that uses `feature-state` reads. */
export function queryTile(data: Uint8Array | TileLayers, q: TileQuery, states?: MapStates['f'][string], boxes?: TileBoxes): FoundFeature[] {
    const out: FoundFeature[] = [], layers: TileLayers = data instanceof Uint8Array ? decodeVectorTile(data) : data;
    // (The place of the question in the tile: its rectangle, or its point. A set adds its own distance.)
    const qx0 = q.box ? q.box[0] : q.px, qy0 = q.box ? q.box[1] : q.py, qx1 = q.box ? q.box[2] : q.px, qy1 = q.box ? q.box[3] : q.py;
    // (How many numbers of geometry the tile keeps already: see KEPT_NUMBERS.)
    let kept = 0;
    for (const name in boxes) kept += boxes[name].kept;
    /** Whether the box at `o` of `b` is farther than `r` from the question. (A distance that is not a number is never far.) */
    const far = (b: Float32Array, o: number, r: number) => b[o] > qx1 + r || b[o + 2] < qx0 - r || b[o + 1] > qy1 + r || b[o + 3] < qy0 - r;
    // (As `Batch.sharp` of tile.ts, in a tile that is drawn deeper than its zoom too.)
    const over = 2 ** ((q.zoom ?? q.z) - q.z), nearCorner = over > 16 ? 0 : 15 * EXTENT / 512 / over;
    const n = 2 ** q.z, P = projectionOf(q.proj), toLngLat = (x: number, y: number) => { x = (q.x + x / EXTENT) / n; y = (q.y + y / EXTENT) / n; return q.proj == 'world' ? [x, y] : [P.lng(x, y), P.lat(x, y)]; };
    // Without sets there is one question for all the data. With sets (the style layers of a rendered-features query)
    // each feature is read one time and tested for each set.
    const sets = (q.sets ?? [{layer: undefined as string | undefined, sourceLayer: undefined as string | undefined, filter: q.filter, also: undefined as unknown, radius: q.radius, ring: undefined as boolean | undefined, sweep: undefined as number[][] | undefined, kind: undefined as 'circle' | 'fill' | 'fill-extrusion' | undefined, at: undefined as number[] | undefined}])
        .map(s => {
            const size = 'size' in s && s.size?.scale ? {...s.size, r: compileProp(s.size.a, 'number', s.size.line ? 1 : 5), w: compileProp(s.size.b, 'number', 0), o: compileProp(s.size.o, 'number', 0)} : null;
            // How far from the question a feature of the set can be found, in tile units: the distance of the set, or its
            // size when that is the same for each feature (a width that depends on the zoom alone, as most line layers
            // have). A size or an offset that depends on the feature, and an offset, give no such distance.
            const reach = !size ? s.radius : size.r.dd || size.w.dd || size.o.dd || size.o.eval(size.zoom) ? Infinity : Math.min(Math.max(sizeOf(size.line, size.r.eval(size.zoom), size.w.eval(size.zoom)), 0), 1e4) * size.scale!;
            // (A building: its height and its base, unless the caller leaves them out.)
            const tall = s.sweep && 'size' in s && s.size && [compileProp(s.size.a, 'number', 0), compileProp(s.size.b, 'number', 0)], at = 'size' in s && s.size?.zoom || 0;
            return {...s, test: compileFilter(s.filter), test2: compileFilter(s.also), size, reach, high: tall && ((f: Parameters<typeof tall[0]['eval']>[1]) => Math.max(tall[0].eval(at, f), tall[1].eval(at, f)))};
        });
    for (const name in layers) {
        if (q.sourceLayers && !q.sourceLayers.includes(name)) continue;
        const mine = q.sets ? sets.filter(s => s.sourceLayer ? s.sourceLayer === name : name === GEOJSON_LAYER || !s.layer) : sets;
        if (!mine.length) continue;
        const features = layers[name].features, known = boxes && (boxes[name] ??= {box: boxesOf(features), read: [], kept: 0}), b = known?.box;
        // (The largest distance of the sets: no number when a set takes its distance from the feature.)
        let reach = 0;
        for (const set of mine) reach = Math.max(reach, set.reach);
        // (The features that a set names by their place in the tile, for the labels that they made, are found wherever
        // their geometry is: their boxes are not tested.)
        const wanted = new Set<number>();
        for (const set of mine) for (const at of set.at ?? []) wanted.add(at);
        for (let i = 0, o = 0; i < features.length; i++, o += 4) {
            const f = features[i];
            // With the boxes of the tile, a feature whose box is farther from the question than every set reaches is
            // left out before its filters run and its geometry is read: most features of a tile, for a point.
            if (b && !wanted.has(i)) {
                if (far(b, o, reach)) continue;
                // (The rule of the feature with no id, below, from its box.)
                if (f.id === undefined && f.index === undefined && (b[o + 2] < 0 || b[o + 3] < 0 || b[o] > EXTENT || b[o + 1] > EXTENT)) continue;
            }
            f.state = f.id === undefined ? undefined : states?.[`${name === GEOJSON_LAYER ? '' : name}|${f.id}`];
            let c: number[] | null = null, ends: number[] = [], geometry: QueriedFeature['geometry'];
            for (const set of mine) {
                const named = set.at?.includes(i);
                if (b && !named && far(b, o, set.reach)) continue;
                if (b && set.sweep && !meets(set.sweep, b, o)) continue;
                // (The filter of a symbol layer that reads the camera was evaluated when its labels were placed: the features
                // that pass it are those that a shown label names (#4500).)
                if ((set.test && !(set.at && set.test.camera ? named : set.test({zoom: q.zoom ?? q.z, f}))) || (set.test2 && !set.test2({zoom: q.zoom ?? q.z, f}))) continue;
                const size = set.size, radius = size ? Math.min(Math.max(sizeOf(size.line, size.r.eval(size.zoom, f), size.w.eval(size.zoom, f)), 0), 1e4) * size.scale! : set.radius;
                const offset = size && (f.type === 2 || set.ring) ? Math.min(Math.max(size.o.eval(size.zoom, f), -1e4), 1e4) * size.scale! : 0;
                // (A set whose distance comes from the feature: the same test with that distance. An offset moves a line by
                // more than its size at a sharp corner, so such a feature is always read.)
                if (b && !named && size && !offset && far(b, o, radius)) continue;
                if (set.kind === 'fill' && f.type === 1) continue;
                // (A low building is only on the line of sight where that is low: this leaves out most of the features before their geometry is read.)
                const sweep = set.sweep && (set.high ? under(set.sweep, set.high(f)) : set.sweep);
                if (b && sweep && !meets(sweep, b, o)) continue;
                if (!c) {
                    // (A large feature, such as the water of a tile, is near every question: its geometry is read one time.)
                    const was = known?.read[i];
                    if (was) c = was.c, ends = was.ends;
                    else {
                        f.geometry(EXTENT, c = [], ends);
                        if (known && kept + c.length <= KEPT_NUMBERS) { known.read[i] = {c, ends}; known.kept += c.length; kept += c.length; }
                    }
                    // A feature that has no id is in the buffer of a neighbor tile too. As in MapLibre GL JS, the
                    // tile gives it only when its bounding box touches the tile, so that a query gives it one time.
                    if (f.id === undefined && f.index === undefined && outside(c)) break;
                }
                // A line layer draws the rings of a polygon as lines (closed), so it finds them near the ring only.
                let tc: number[] = c, te = ends;
                const ring = set.ring && f.type === 3;
                if (ring) {
                    tc = []; te = [];
                    // (A ring may or may not end with its first point: it is closed one time, so that the corner there is found.)
                    for (let i = 0, s = 0; i < ends.length; s = ends[i++]) {
                        tc.push(...c.slice(s * 2, ends[i] * 2));
                        if (tc.at(-2) !== c[s * 2] || tc.at(-1) !== c[s * 2 + 1]) tc.push(c[s * 2], c[s * 2 + 1]);
                        te.push(tc.length / 2);
                    }
                }
                // A circle layer draws a circle at each vertex of a line or a polygon, and finds the feature there only.
                if (set.kind === 'circle' && f.type !== 1) { te = []; for (let k = 1; k <= c.length / 2; k++) te.push(k); }
                const near = sweep && nearRings(c, ends, sweep, known?.read[i] ? known.read[i]!.rings ??= ringsOf(f.type, c, ends) : ringsOf(f.type, c, ends));
                if (!(near ? near.length : touches(ring ? 2 : set.kind === 'circle' ? 1 : set.kind && f.type === 2 ? 3 : f.type, offset ? offsetLine(tc, te = [...te], offset, !!ring, nearCorner) : tc, te, q.px, q.py, radius, q.box)) && !named) continue;
                // (A tile that is kept for the next question keeps the properties of its features: the answer gets a copy.)
                const feature: FoundFeature = {source: q.source, sourceLayer: name === GEOJSON_LAYER ? '' : name, id: f.id, type: TYPES[f.type], properties: boxes ? {...f.properties} : f.properties};
                if (set.layer !== undefined) feature.layer = set.layer;
                if (q.box && f.index !== undefined) feature.index = f.index;
                if (near) feature.near = near;
                if ((set as QuerySet).raised) feature.heights = f.heights;
                if (set.at) feature.at = `${q.z}/${q.x}/${q.y}/${i}`;
                if (q.geometry) {
                    if (!geometry) {
                        const rings: number[][][] = [], polygons: number[][][][] = [];
                        let start = 0, outer = 0;
                        for (const end of ends) {
                            const ring: number[][] = [];
                            for (let i = start; i < end; i++) ring.push(toLngLat(c[i * 2], c[i * 2 + 1]));
                            if (f.type === 3) ring.push(ring[0]);
                            rings.push(ring);
                            // A polygon starts at each ring that turns as the first ring does; the other rings are its holes (MapLibre GL JS `classifyRings`; a ring of area 0 is left out).
                            if (f.type === 3) {
                                let a = 0;
                                for (let i = start, j = end - 1; i < end; j = i++) a += (c[j * 2] - c[i * 2]) * (c[i * 2 + 1] + c[j * 2 + 1]);
                                if (a) { if (!outer) outer = Math.sign(a); if (Math.sign(a) === outer) polygons.push([ring]); else polygons[polygons.length - 1].push(ring); }
                            }
                            start = end;
                        }
                        geometry = f.type === 1 ? (rings.length === 1 ? {type: 'Point', coordinates: rings[0][0]} : {type: 'MultiPoint', coordinates: rings.map(r => r[0])})
                            : f.type === 2 ? (rings.length === 1 ? {type: 'LineString', coordinates: rings[0]} : {type: 'MultiLineString', coordinates: rings})
                            : polygons.length === 1 ? {type: 'Polygon', coordinates: polygons[0]} : {type: 'MultiPolygon', coordinates: polygons};
                    }
                    feature.geometry = geometry;
                }
                out.push(feature);
            }
        }
    }
    return out;
}

/**
 * True if a circle of a circle layer at the mercator position (mx, my) touches the rectangle of the screen, as MapLibre
 * GL JS tests it (`circleIntersection`), and as the circle shader draws it. `r` is the radius with the stroke in pixels.
 * With `circle-pitch-alignment: map` the circle lies on the ground, and the rectangle is taken onto the ground. With
 * `circle-pitch-scale: map` a circle far from the camera is smaller.
 */
export function circleTouches(tr: Transform, mx: number, my: number, box: number[], r: number, [onMap, scaled]: [boolean, boolean]) {
    if (tr.copies) mx += Math.round(tr.mx - mx);
    const k = tr.perspectiveAt(mx, my), [x, y] = tr.mercToScreen(mx, my);
    if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]) return true;
    if (!onMap) {
        const R = scaled ? r * k : r, dx = Math.max(box[0] - x, 0, x - box[2]), dy = Math.max(box[1] - y, 0, y - box[3]);
        return dx * dx + dy * dy <= R * R;
    }
    const R = (scaled ? r : r / k) / tr.worldSize, q = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]].map(([a, b]) => placeAt(tr, a, b));
    return q.some((a, i) => segmentDistSq(mx, my, a[0], a[1], q[(i + 1) % 4][0], q[(i + 1) % 4][1]) <= R * R);
}

/**
 * For a query on a tilted map: the rectangle grown by the farthest reach of the circles of the sets, and the sets
 * whose features `circleTouches` tests afterwards. Without pitch a circle is the same everywhere, and the tiles test
 * it with its radius.
 */
export function pitchedCircles(tr: Transform, box: number[], sets: QuerySet[]) {
    const circles = tr.pitch ? sets.filter(s => s.pitch) : [];
    if (!circles.length) return null;
    // A circle is largest at the bottom of the screen, which is nearest to the camera.
    const k = Math.max(1, tr.perspectiveAt(...placeAt(tr, tr.width / 2, Math.max(box[3], tr.height))));
    // (A reach that is larger than the canvas is cut to it and one tile: the tiles that a map holds lie in about that distance around the view, and `circleTouches` decides each feature.)
    // (A translated circle is drawn away from its feature, by its translation on the map: the reach grows by it.)
    const own = Math.min(Math.max(...circles.map(s => setReach(s))), Math.max(tr.width, tr.height) + 512), reach = own + Math.max(...circles.map(s => s.translate ? Math.hypot(...s.translate) : 0)), r = reach * k;
    // (`near`: the rectangle of the question and the reaches, for the ground nearer to the camera: see `nearGround`.)
    return {box: [box[0] - r, box[1] - r, box[2] + r, box[3] + r], circles: new Set(circles), k, near: {box, r: own, reach}};
}

/**
 * The Mercator point (0 to 1) that a circle of the set `s` is drawn at on a tilted map: `circle-translate` moves its
 * center (mx, my) along the map before the projection, as the shader and MapLibre GL JS do.
 */
export function movedCenter(tr: Transform, s: QuerySet, mx: number, my: number): [number, number] {
    const m = tileShift(tr, s);
    return m ? [mx + m[0] / tr.worldSize, my + m[1] / tr.worldSize] : [mx, my];
}

const sizes = new WeakMap<QuerySet, {r: ReturnType<typeof compileProp>; w: ReturnType<typeof compileProp>}>();
/** The two sizes of a set (`QuerySet.size`), and the found feature `f` as they are evaluated with, with its state in `states`. */
export function sizesOf(s: QuerySet, f: QueriedFeature, states?: MapStates['f'][string]) {
    let size = sizes.get(s);
    if (!size) sizes.set(s, size = {r: compileProp(s.size!.a, 'number', 5), w: compileProp(s.size!.b, 'number', 0)});
    return {...size, g: typed(f, states)};
}
/** A found feature as the expressions of a style read it, with its state in `states`. */
export const typed = (f: QueriedFeature, states?: MapStates['f'][string]) => ({type: TYPES.lastIndexOf(f.type as typeof TYPES[number]), id: f.id, properties: f.properties, state: f.id === undefined ? undefined : states?.[`${f.sourceLayer ?? ''}|${f.id}`]});
/**
 * The radius with the stroke in pixels that a circle layer draws a found feature with: the set's `radius`, or for a
 * size that depends on the feature, its size at the zoom of the map with its state in `states` (as `queryTile` evaluates it).
 */
export function circleRadius(s: QuerySet, f: QueriedFeature, states?: MapStates['f'][string]): number {
    if (!s.size) return s.radius;
    const {r, w, g} = sizesOf(s, f, states);
    return Math.min(Math.max(r.eval(s.size.zoom, g) + w.eval(s.size.zoom, g), 0), 1e4);
}

/** The positions of a geometry (in longitude and latitude) where a circle layer draws a circle. */
export function circleCenters(g: GeoJSONGeometry): number[][] {
    if (g.type === 'GeometryCollection') return g.geometries.flatMap(circleCenters);
    const c = g.coordinates as unknown[];
    return g.type === 'Point' ? [c as number[]] : c.flat(g.type === 'MultiPolygon' ? 2 : /^(Polygon|MultiLineString)$/.test(g.type) ? 1 : 0) as number[][];
}

/**
 * The part of the ground of `groundBehind` where the line of sight is at most `high` meters high: a building of that
 * height can stand there. The points come in pairs, the two ends of a line of sight, each with its height as the third
 * number. Points without a height stay.
 */
export function under(points: number[][], high: number): number[][] {
    if (points[0]?.[2] === undefined) return points;
    const out: number[][] = [], h = Math.max(0, high) + 1;
    for (let i = 0; i < points.length; i += 2) {
        const [p, q] = [points[i], points[i + 1]], at = p.map((v, j) => v + (q[j] - v) * (h - p[2]) / (q[2] - p[2]));
        if (p[2] <= h || q[2] <= h) out.push(p[2] <= h ? p : at, q[2] <= h ? q : at);
    }
    return out;
}

/** Whether the convex hull of `points` touches the rectangle at `o` of `b`: no side of it, and no line through two of the points, has them on its two sides. */
export function meets(points: number[][], b: ArrayLike<number>, o = 0): boolean {
    const x0 = b[o], y0 = b[o + 1], x1 = b[o + 2], y1 = b[o + 3], n = points.length;
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (let i = 0; i < n; i++) { const p = points[i], x = p[0], y = p[1]; if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
    if (!(x0 <= x1 && left <= x1 && right >= x0 && top <= y1 && bottom >= y0)) return false;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = x1 - cx, h = y1 - cy;
    for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) {
        const nx = points[i][1] - points[j][1], ny = points[j][0] - points[i][0], m = cx * nx + cy * ny, r = w * Math.abs(nx) + h * Math.abs(ny);
        let lo = Infinity, hi = -Infinity;
        for (let k = 0; k < n; k++) { const v = points[k][0] * nx + points[k][1] * ny; if (v < lo) lo = v; if (v > hi) hi = v; }
        if (hi < m - r || lo > m + r) return false;
    }
    return true;
}

/**
 * The ground that can be seen in the rectangle `box` of the screen, as points in Mercator units (0 to 1) whose convex hull has it, and no
 * points for a rectangle in the sky. With 3D terrain it is the part of the lines of sight between the highest and the lowest ground in view.
 * The ground at the corners is not enough there: a corner can be on a ridge near the camera, and the ground between two corners far behind it (#5279).
 */
function groundIn(tr: Transform, box: number[]): number[][] {
    const {cp, sp, d, ppm} = tr.terms, [low, high] = (tr.groundRange ?? [tr.ground, tr.ground]).map(h => d * cp - (h - tr.elevation) * ppm);
    // (Farther than the map draws: the tiles that are asked are those of the view.)
    const far = 1e3, line = sp ? (low / far - d * cp) / sp : -Infinity;
    // (A side of the rectangle that crosses the line where the lowest ground is that far has a line of sight there too.
    // It stands between the corners of that side: without terrain the points then go around the ground.)
    let rays = raysOf(tr, box).flatMap((a, i, all) => {
        const b = all[(i + 1) % 4];
        return a[1] < line !== b[1] < line ? [a, [a[0] + (b[0] - a[0]) * (line - a[1]) / (b[1] - a[1]), line]] : [a];
    });
    // (A rectangle above the highest ground in view, when the camera is higher than that ground, is in the sky.)
    if (tr.heightAt && high > 0 && rays.every(r => d * cp + r[1] * sp < high / far)) return [];
    // (Flat ground is only on one side of that line: below it, or above it when the camera is under the ground.)
    if (!tr.heightAt) rays = rays.filter(r => low < 0 ? r[1] <= line : r[1] >= line);
    // (At `t` a line of sight is t * d deep in the view and `t * down` below the camera.)
    return rays.flatMap(([sx, sy]) => {
        const down = d * cp + sy * sp;
        return (tr.heightAt ? [Math.max(0, down > 0 ? high / down : 0), down > 0 ? low / down : far] : [low / down]).map(t => {
            t = clamp(t, 0, far);
            return onGround(tr, t * sx, d * sp + t * (sy * cp - d * sp));
        });
    });
}

/**
 * The ground nearer to the camera than the rectangle `box` whose circles of a radius of `r` pixels reach into it, as points for the hull of
 * `groundIn`. A circle with `circle-pitch-scale: map` grows toward the camera, on a steep tilt faster than its distance to the rectangle: the
 * circles of features below the screen then reach up to the horizon and past it.
 */
function nearGround(tr: Transform, box: number[], r: number): number[][] {
    const {cp, sp, d, ppm} = tr.terms, low = d * cp - (tr.ground - tr.elevation) * ppm, rays = raysOf(tr, box), xs = rays.map(a => a[0]);
    // (The line of sight of the lowest point of the rectangle is `down` below the camera. A circle at the depth `t * d` is `r / t` pixels
    // in radius, so it reaches that line when `t * down` is at least `low - r * sp`.)
    const t = r * sp < low ? (low - r * sp) / (d * cp + Math.max(...rays.map(a => a[1])) * sp) : 0;
    return low > 0 && t >= 0 && t < Infinity ? [Math.min(...xs), Math.max(...xs)].map(x => onGround(tr, x * t, d * sp + (low * cp - t * d) / sp)) : [];
}

/** The corners of a rectangle of the screen from the center of the view, with the roll turned back. */
const raysOf = (tr: Transform, [x0, y0, x1, y1]: number[]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => tr.rolled(x - tr.cx, y - tr.cy, true));

/**
 * With 3D terrain on a flat map: the ground seen at a point of the screen, in Mercator units, and nothing in the sky. The walk along the line of
 * sight starts at the highest ground in view, or at the camera when that ground is higher than the camera (#5801). `Transform.screenToGround`
 * starts behind the camera then. The gestures still use it (#5963).
 */
function groundAt(tr: Transform, px: number, py: number): [number, number] | undefined {
    // (At `t` the line of sight is t * d deep in the view and `t * down` below the camera. The far plane of the map is about 7 d away, and farther
    // for a map center above sea level or above the lowest ground, and for a low camera: see `farZ` of the engine.)
    const {cp, sp, d, ppm} = tr.terms, [sx, sy] = tr.rolled(px - tr.cx, py - tr.cy, true), up = d * cp, down = up + sy * sp || 1e-9, back = sy * cp - d * sp;
    const [low, high] = (tr.groundRange ?? [tr.elevation, tr.elevation]).map(h => up - (h - tr.elevation) * ppm);
    const far = up > 0 ? Math.min(100, 7 * Math.max(low, up + tr.elevation * ppm, 100 * ppm) / up) : 100;
    const from = Math.max(0, Math.min(high / down, low / down)), to = Math.min(far, Math.max(high / down, low / down));
    if (to < from) return;
    const [x0, y0] = onGround(tr, 0, d * sp), [x1, y1] = onGround(tr, sx, d * sp + back);
    // (`under` runs at each step, up to 4096 times for a point, so it makes no array: #6028.)
    const dx = x1 - x0, dy = y1 - y0, at = (t: number): [number, number] => [x0 + dx * t, y0 + dy * t], under = (t: number) => tr.heightAt!(x0 + dx * t, y0 + dy * t) >= tr.elevation + (up - t * down) / ppm;
    // (A step covers at most one pixel of the world on the ground, as in `Transform.screenToGround`.)
    const n = clamp(Math.ceil((to - from) * Math.hypot(sx, back)), 96, 4096), step = (to - from) / n;
    for (let i = 1; i <= n; i++) if (under(from + i * step)) {
        let a = from + (i - 1) * step, b = a + step;
        for (let j = 0; j < 12; j++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; }
        return at(b);
    }
    return down < 0 || to === far ? undefined : at(to);
}

/** The place on the ground seen at a point of the screen, in Mercator units. A point in the sky gives the horizon. */
export const placeAt = (tr: Transform, x: number, y: number): [number, number] => tr.heightAt && !tr.globeness ? groundAt(tr, x, y) ?? tr.screenToMerc(x, y) : tr.screenToGround(x, y);

/** The point in Mercator units of a point of the ground at `rx` pixels to the right of the center of the view and `ry` toward the camera. */
function onGround(tr: Transform, rx: number, ry: number): [number, number] {
    const {cos, sin, mx, my, ws} = tr.terms;
    return [mx + (cos * rx + sin * ry) / ws, my + (cos * ry - sin * rx) / ws];
}

/**
 * The tiles of the views of `coverOf`, by the terms of the camera (`Transform.terms`): the copy of the camera that the engine makes for each question has the same object while the camera stays.
 * A new projection can leave those terms as they are (from a globe to a flat projection), so the code of the globe or of the flat projection (`Transform.globe`) is kept with the tiles.
 */
const covers = new WeakMap<Transform['terms'], {globe: Transform['globe']; tiles: Map<string, TileID[]>}>();
/** The tiles of a source that the map draws in its view. They are kept while the camera stays, because a question comes with each move of the pointer (with 3D terrain they also change with the heights that load). */
function coverOf(tr: Transform, {minzoom, maxzoom, tileSize}: {minzoom: number; maxzoom: number; tileSize?: number}, lod?: number[]): TileID[] {
    const find = () => tr.tileCover!(minzoom, maxzoom, tileSize, false, lod);
    if (tr.heightAt) return find();
    // (What the terms do not have.)
    const key = [minzoom, maxzoom, tileSize, lod, tr.width, tr.roll, tr.elevation, tr.padding, tr.globeness, tr.copies, tr.flat].join();
    let kept = covers.get(tr.terms);
    if (!kept || kept.globe !== tr.globe) covers.set(tr.terms, kept = {globe: tr.globe, tiles: new Map()});
    return kept.tiles.get(key) ?? kept.tiles.set(key, find()).get(key)!;
}

/**
 * The tiles of one source that the map draws under a rectangle of the screen, each with the rectangle in its own units and the number of
 * tile units for one screen pixel. When the map is turned or tilted, the rectangle is the one around the ground at the corners.
 * `exact`: the caller tests each feature on the screen, so with 3D terrain the rectangle is then the one around all the ground that can be seen there.
 */
export function tilesUnderBox(tr: Transform, box: number[], src: {minzoom: number; maxzoom: number; tileSize?: number}, /** The tiles are chosen under the rectangle grown by this many pixels. */ pad = 0, exact = false, lod?: number[], /** For the circles of a tilted map: see `pitchedCircles`. */ circles?: {box: number[]; r: number; reach: number}) {
    const terrain = tr.heightAt && !tr.globeness;
    // (With 3D terrain a point in the sky finds nothing. A feature that is tested on the screen can be drawn there.)
    if (terrain && !exact && box[0] === box[2] && box[1] === box[3] && !groundAt(tr, box[0], box[1])) return [];
    const around = (c: number[][]) => { const b = boxOf(c.flat()); return [b[0], b[2], clamp(b[1], 0, 1), clamp(b[3], 0, 1)]; };
    // (A reach on the ground, in pixels: near the camera a pixel of the screen is less than one of the ground.)
    const wider = ([w, e, n, s]: number[], px: number) => { const m = px / tr.worldSize; return [w - m, e + m, clamp(n - m, 0, 1), clamp(s + m, 0, 1)]; };
    // (On the globe the points along the sides of a large rectangle are far apart. Its bounds have a slack for that: #5784.
    // One that goes more than 512 pixels out of the view, as the reach of a very large icon, takes all the ground.)
    const off = exact && tr.globeness && Math.hypot(box[2] - box[0], box[3] - box[1]) > 512, vast = off && Math.max(-box[0], -box[1], box[2] - tr.width, box[3] - tr.height) > 512;
    /** The ground in a rectangle: left, right, top and bottom in Mercator units. */
    const area = ([x0, y0, x1, y1]: number[]) => {
        if (vast) return [-9, 9, 0, 1];
        // (On the globe a corner can be off the sphere, at the horizon, and the middle of a side can show a place past
        // the corners: the rectangle is the one around points along its sides, and a pole in it, as `bounds` gives it: #2446.)
        // (Points on the two sides of the meridian opposite the center leave a gap there: all longitudes count then.)
        if (tr.globeness) { let [w, s, e, n] = tr.globe!.bounds(tr, [x0, y0, x1, y1], undefined, !!off); if (e - w > 180) e = (w = tr.lng - 180) + 360; return [mercX(w), mercX(e), clamp(mercY(n), 0, 1), clamp(mercY(s), 0, 1)]; }
        if (circles && !terrain) return wider(around([...groundIn(tr, [x0, y0, x1, y1]), ...nearGround(tr, circles.box, circles.r)]), circles.reach);
        if (!terrain || exact) return around(groundIn(tr, [x0, y0, x1, y1]));
        // (With 3D terrain, points inside the rectangle count too, about 100 pixels apart: the ground there can be farther than at the corners.)
        const c: number[][] = [], nx = clamp(Math.ceil((x1 - x0) / 100), 1, 16), ny = clamp(Math.ceil((y1 - y0) / 100), 1, 16);
        for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) c.push(placeAt(tr, x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny));
        return around(c);
    };
    const [west, east, north, south] = area(box), out: {z: number; x: number; y: number; box: number[]; scale: number}[] = [];
    // (A reach without a bound, as a query of all features has, chooses no more tiles. A pad is at most the canvas and
    // one tile, as in `pitchedCircles`.)
    pad = pad < Infinity ? Math.min(pad, Math.max(tr.width, tr.height) + 512 * 2 ** (tr.zoom % 1)) : 0;
    const grown = [box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad], ground = terrain ? groundIn(tr, grown) : [], [left, right, top, bottom] = !pad || terrain ? [west, east, north, south] : tr.pitch && !tr.globeness ? wider(area(grown), pad) : area(grown);
    // (On a turned or tilted map the ground of a rectangle is not the box around it: a tile tests with the ground too. A
    // point keeps its box, and the circles of a tilted map are tested on the screen afterwards.)
    const corners = !terrain && !tr.globeness && !circles && (tr.bearing || tr.pitch || tr.roll) && (box[0] < box[2] || box[1] < box[3]) ? groundIn(tr, box) : [];
    const asked = new Set<string>();
    for (const {z, x, y, w, key} of coverOf(tr, src, lod)) {
        const n = 2 ** z, scale = EXTENT / (512 * 2 ** (tr.zoom - z));
        /** `tx`: the column of the tile in the world of the rectangle. `all`: the tile gives its features of all longitudes. */
        const add = (tx: number, all?: boolean) => out.push({z, x, y, scale, box: [all ? -EXTENT : (west * n - tx) * EXTENT, (north * n - y) * EXTENT, all ? 2 * EXTENT : (east * n - tx) * EXTENT, (south * n - y) * EXTENT, ...corners.flatMap(([cx, cy]) => [(cx * n - tx) * EXTENT, (cy * n - y) * EXTENT])]});
        if (terrain) { if (meets(ground, [x / n + w, y / n, (x + 1) / n + w, (y + 1) / n])) add(x + w * n); continue; }
        if (y < Math.min(Math.floor(top * n), n - 1) || y > Math.floor(bottom * n)) continue;
        const x0 = Math.floor(left * n), x1 = Math.floor(right * n);
        if (!tr.globeness) { if (x + w * n >= x0 && x + w * n <= x1) add(x + w * n); continue; }
        // (On the globe: once for each turn around the world in which the rectangle reaches the tile. A tile that a large rectangle
        // reaches in two turns is asked once, so that no feature comes twice.)
        if (asked.has(key)) continue;
        asked.add(key);
        const k0 = Math.ceil((x0 - x) / n), k1 = Math.floor((x1 - x) / n);
        if (k0 < k1 && (exact || right - left > 0.99)) add(x + k0 * n, true);
        else for (let k = k0; k <= k1; k++) add(x + k * n);
    }
    if (!exact && out.length > 256) throw new Error('The query covers too many tiles');
    return out;
}
