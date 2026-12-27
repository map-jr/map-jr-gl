import type {CompiledLayer} from '../style/style.ts';
import {EXTENT, GEOJSON_LAYER, projectionOf, type Proj, type TileMatrixSet} from '../geo/geo.ts';
import {compileExpr, compileFilter, warnOnce} from '../style/expr.ts';

/**
 * GeoJSON as a tile source. The data is projected once, then cut into tiles on demand with the same feature
 * interface the vector-tile decoder exposes, so everything downstream (styling, labels, queries) is shared.
 */
const DEFAULT_BUFFER = 128;

interface Prepared {
    type: 1 | 2 | 3; id?: number | string; properties: Record<string, unknown>;
    /** Rings or lines as flat mercator coordinates in 0..1. */
    rings: Float64Array[];
    bbox: [number, number, number, number];
    /**
     * With `tolerance`: for each vertex of each ring, the squared distance that simplification needs to remove it, and
     * after the last vertex the length of the line or the area of the ring.
     */
    keep?: Float64Array[];
    /** For a line, made when a tile first needs `line-progress`: the distance along the full line at each vertex, as geojson-vt measures it. */
    dist?: Float64Array[];
    /** For a line or a point of a source with `heightMode`: the height of each vertex of each ring in meters, from the third coordinate (0 without one). */
    z?: Float64Array[];
    /** Made when a ring is first sliced: the bounding box of each run of `RUN` vertices, so a tile skips the runs outside it. */
    runs?: Float64Array[];
}
const RUN = 32;
/** For each run of `RUN` vertices (the last vertex of a run is the first of the next): min x, min y, max x, max y. */
function runBoxes(r: Float64Array): Float64Array {
    const n = r.length / 2, out = new Float64Array(Math.ceil(n / RUN) * 4);
    for (let c = 0; c * RUN < n; c++) {
        let a = Infinity, b = Infinity, d = -Infinity, e = -Infinity;
        for (let i = c * RUN; i <= Math.min(c * RUN + RUN, n - 1); i++) { const x = r[i * 2], y = r[i * 2 + 1]; if (x < a) a = x; if (y < b) b = y; if (x > d) d = x; if (y > e) e = y; }
        out.set([a, b, d, e], c * 4);
    }
    return out;
}
export interface SlicedFeature {
    type: number; id?: number | string; properties: Record<string, any>;
    /** The place of the feature in the data of the source at this zoom level. It is the same in every tile, so a query can tell that two tiles hold one feature. */
    index?: number;
    geometry(extent: number, coords: number[], ringEnds: number[]): number;
    /** See `TileFeature.outline` in tile.ts. */
    outline?: () => number[] | undefined;
    /** See `TileFeature.ahead` in tile.ts. */
    ahead?: number;
    /** See `TileFeature.heights` in tile.ts. */
    heights?: number[];
}

/** The options of a GeoJSON source that change its features: clusters of points, and which property is the id. */
export interface GeoJSONOptions {
    cluster?: boolean; clusterRadius?: number; clusterMaxZoom?: number; clusterMinPoints?: number;
    /** For each name: how to combine values (an operator or an expression with `accumulated`), and the value of one point. */
    clusterProperties?: Record<string, [unknown, unknown]>;
    /** The property that is the id. In the object form, MapLibre reads the name of the one layer of a GeoJSON source, `_geojsonTileLayer`. */
    promoteId?: string | Record<string, string>;
    /** Each feature's id is its index in the data, replacing any id (as in MapLibre). */
    generateId?: boolean;
    /** Only features that pass this filter are in the source. */
    filter?: unknown;
    /** How far past its edges a tile keeps the features, in pixels of a tile 512 pixels wide (MapLibre's `buffer`). */
    buffer?: number;
    /** How far a simplified line may stray from the data, in pixels of a tile 512 pixels wide (MapLibre's `tolerance`). */
    tolerance?: number;
    /**
     * Whether the lines and points of the source (`line` and `circle` layers) are drawn at the height of their third coordinate, in meters: above the ground
     * (`ground`) or above sea level (`absolute`). Without it (`none`), the third coordinate is ignored.
     */
    heightMode?: 'none' | 'ground' | 'absolute';
    /** The name of the projection of the map (`projection.type`), in which the features are cut: Mercator without it. */
    projection?: string;
    /** For a projection of `addProjection`: its `definition` and tile grid, from which a tile worker makes it (projection-handler.ts). */
    crs?: {definition?: string; tileMatrixSet: TileMatrixSet};
}

interface ClusterNode { x: number; y: number; count: number; id: number; props: Record<string, unknown>; children?: ClusterNode[]; taken: number; leaf?: Prepared }

/**
 * Clusters of the points of a GeoJSON source, for each zoom level. The method is the one of the supercluster
 * library: from the largest zoom down, each point takes its neighbors within the radius into one cluster at their
 * weighted center. A cluster's id is the same wherever the index is made from the same data.
 */
export class ClusterIndex {
    /** levels[z] holds what a tile of zoom z shows; zooms above `maxZoom` show the points themselves. */
    private levels: Prepared[][] = [];
    private byId = new Map<number, ClusterNode>();
    readonly maxZoom: number;
    private total: number;
    private P: Proj;
    constructor(points: Prepared[], o: GeoJSONOptions, sourceMaxZoom: number) {
        this.P = projectionOf(o.projection);
        this.maxZoom = Math.min(o.clusterMaxZoom ?? sourceMaxZoom - 1, 24);
        const radius = o.clusterRadius ?? 50, minPoints = o.clusterMinPoints ?? 2;
        const names = Object.keys(o.clusterProperties ?? {});
        const mapFns = names.map(k => compileExpr(o.clusterProperties![k][1] as any, {dd: false, zoom: false}));
        const reduceFns = names.map(k => { const r = o.clusterProperties![k][0]; return compileExpr((typeof r === 'string' ? [r, ['accumulated'], ['get', k]] : r) as any, {dd: false, zoom: false}); });
        let nodes: ClusterNode[] = points.map((p, i) => {
            const props: Record<string, unknown> = {};
            names.forEach((k, n) => { props[k] = mapFns[n]({zoom: 0, f: {type: 1, id: p.id, properties: p.properties} as any}); });
            return {x: p.rings[0][0], y: p.rings[0][1], count: 1, id: i, props, taken: Infinity, leaf: p};
        });
        const total = this.total = points.length;
        for (let z = this.maxZoom; z >= 0; z--) {
            const r = radius / (512 * 2 ** z), cells = new Map<number, ClusterNode[]>(), size = Math.ceil(1 / r) + 2;
            const cell = (n: ClusterNode) => Math.floor(n.x / r) + 1 + (Math.floor(n.y / r) + 1) * size;
            for (const n of nodes) { const c = cell(n), list = cells.get(c); if (list) list.push(n); else cells.set(c, [n]); }
            const next: ClusterNode[] = [];
            nodes.forEach((n, i) => {
                if (n.taken <= z) return;
                n.taken = z;
                const near: ClusterNode[] = [], c = cell(n);
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const m of cells.get(c + dx + dy * size) ?? []) {
                    if (m !== n && m.taken > z && (m.x - n.x) ** 2 + (m.y - n.y) ** 2 <= r * r) near.push(m);
                }
                const count = near.reduce((sum, m) => sum + m.count, n.count);
                if (near.length && count >= minPoints) {
                    let x = n.x * n.count, y = n.y * n.count;
                    const props = {...n.props};
                    for (const m of near) {
                        m.taken = z; x += m.x * m.count; y += m.y * m.count;
                        names.forEach((k, j) => { props[k] = reduceFns[j]({zoom: 0, f: {type: 1, properties: {[k]: m.props[k]}} as any, accumulated: props[k]}); });
                    }
                    const cluster: ClusterNode = {x: x / count, y: y / count, count, id: (i << 5) + (z + 1) + total, props, children: [n, ...near], taken: Infinity};
                    this.byId.set(cluster.id, cluster);
                    next.push(cluster);
                } else next.push(n);
            });
            for (const n of next) n.taken = Infinity;
            nodes = next;
            this.levels[z] = nodes.map(n => this.feature(n));
        }
    }
    private feature(n: ClusterNode): Prepared {
        if (n.leaf) return n.leaf;
        const short = n.count >= 10000 ? Math.round(n.count / 1000) + 'k' : n.count >= 1000 ? Math.round(n.count / 100) / 10 + 'k' : n.count;
        return {type: 1, id: n.id, rings: [Float64Array.of(n.x, n.y)], bbox: [n.x, n.y, n.x, n.y],
            properties: {...n.props, cluster: true, cluster_id: n.id, point_count: n.count, point_count_abbreviated: short}};
    }
    /** The clusters and single points for a zoom level, or null where the points themselves show. */
    at(z: number): Prepared[] | null { return z > this.maxZoom ? null : this.levels[z]; }
    /** The zoom level at which a cluster divides. */
    expansionZoom(id: number): number {
        const n = this.byId.get(id);
        if (!n) throw new Error('No cluster with the specified id.');
        return (id - this.total) & 31; // the id holds the zoom level after the one where the cluster was made
    }
    private toGeoJSON(n: ClusterNode) {
        const f = this.feature(n);
        return {type: 'Feature', id: f.id, properties: f.properties, geometry: {type: 'Point', coordinates: [this.P.lng(n.x, n.y), this.P.lat(n.x, n.y)]}};
    }
    /** The clusters and points that a cluster divides into. */
    children(id: number) {
        const n = this.byId.get(id);
        if (!n) throw new Error('No cluster with the specified id.');
        return n.children!.map(c => this.toGeoJSON(c));
    }
    /** The points of a cluster. As in supercluster, a `limit` of 0 or none means 10, and the walk stops only when the result has exactly `limit` points, so -1 and Infinity return all of them. */
    leaves(id: number, limit = 10, offset = 0) {
        limit ||= 10;
        const n = this.byId.get(id), out: ClusterNode[] = [];
        if (!n) throw new Error('No cluster with the specified id.');
        let skipped = 0;
        const walk = (m: ClusterNode): boolean => {
            if (m.children) return m.children.some(walk);
            if (skipped < offset) skipped++; else out.push(m);
            return out.length === limit;
        };
        walk(n);
        return out.map(c => this.toGeoJSON(c));
    }
}

/** Features and, with `cluster`, the cluster index of a GeoJSON source. */
export interface PreparedSource { /** The world repeats: a feature past its east or west edge is also cut one world over. */ wraps?: boolean; features: Prepared[]; clusters?: ClusterIndex; points?: Prepared[]; /** In tile units. */ buffer?: number; /** In pixels of a tile 512 pixels wide. */ tolerance?: number; /** No simplification at and above this zoom. */ maxzoom?: number }
export function prepareSource(data: unknown, o: GeoJSONOptions = {}, sourceMaxZoom = 18): PreparedSource {
    const P = projectionOf(o.projection), wraps = P.wraps;
    let all = prepareGeoJSON(data, typeof o.promoteId === 'string' ? o.promoteId : o.promoteId?._geojsonTileLayer, o.generateId, P, o.heightMode === 'ground' || o.heightMode === 'absolute');
    const keep = o.filter ? compileFilter(o.filter) : null;
    if (keep) all = all.filter(f => keep({zoom: 0, f: f as any}));
    // (Without `buffer`, tiles keep 16 pixels, or 128 for a line that `line-offset` moves far: see `sliceGeoJSON`. The compat entry passes 128, the default of MapLibre GL JS.)
    const buffer = typeof o.buffer === 'number' && o.buffer >= 0 ? Math.min(o.buffer, 512) * EXTENT / 512 : undefined;
    // (Without `tolerance`, 0.375 as in MapLibre GL JS; 0 does not simplify.)
    const tolerance = typeof o.tolerance === 'number' && o.tolerance >= 0 ? o.tolerance : 0.375;
    if (tolerance) for (const f of all) if (f.type !== 1) f.keep = f.rings.map(r => importance(r, f.type === 3));
    if (!o.cluster) return {features: all, buffer, tolerance, maxzoom: sourceMaxZoom, wraps};
    // Clusters are made of single points. Other features stay as they are.
    // Each position of a MultiPoint is a point of its own with the id and properties of its feature, as in MapLibre GL JS.
    const points = all.filter(f => f.type === 1).flatMap(f => f.rings.map((r, i): Prepared => ({...f, rings: [r], z: f.z && [f.z[i]], bbox: [r[0], r[1], r[0], r[1]]}))), rest = all.filter(f => f.type !== 1);
    return {features: rest, points, clusters: new ClusterIndex(points, o, sourceMaxZoom), buffer, tolerance, maxzoom: sourceMaxZoom, wraps};
}

/**
 * The method of geojson-vt (Douglas-Peucker, done once): for each vertex, the squared distance from the line between
 * the vertices that it lies between when it is removed. A tile of zoom z keeps the vertices whose value is larger than
 * its own squared tolerance. The ends of a ring are always kept. The last value is the length of the line or the area
 * of the ring (which is closed implicitly): a tile whose tolerance is larger (squared for an area) leaves it out.
 */
function importance(r: Float64Array, area: boolean): Float64Array {
    const n = r.length / 2, out = new Float64Array(n + 1);
    out[0] = out[n - 1] = Infinity;
    let s = 0;
    for (let i = area ? 0 : 2, j = area ? r.length - 2 : 0; i < r.length; j = i, i += 2) s += area ? r[j] * r[i + 1] - r[i] * r[j + 1] : Math.sqrt((r[i] - r[j]) ** 2 + (r[i + 1] - r[j + 1]) ** 2);
    out[n] = Math.abs(area ? s / 2 : s);
    const stack = [0, n - 1];
    while (stack.length) {
        const last = stack.pop()!, first = stack.pop()!;
        let max = -1, index = 0, toMid = 0;
        const ax = r[first * 2], ay = r[first * 2 + 1], bx = r[last * 2], by = r[last * 2 + 1], mid = (first + last) >> 1;
        // A tie goes to the vertex nearest the middle, as in geojson-vt: else a straight line or a run of one point
        // splits off one vertex at a time and takes quadratic time (#3662).
        for (let i = first + 1; i < last; i++) {
            const d = segDist(r[i * 2], r[i * 2 + 1], ax, ay, bx, by), k = Math.abs(i - mid);
            if (d > max || d === max && k < toMid) { max = d; index = i; toMid = k; }
        }
        if (index) { out[index] = max; stack.push(first, index, index, last); }
    }
    return out;
}
function segDist(px: number, py: number, x: number, y: number, bx: number, by: number) {
    let dx = bx - x, dy = by - y;
    if (dx || dy) {
        const t = ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy);
        if (t > 1) { x = bx; y = by; } else if (t > 0) { x += dx * t; y += dy * t; }
    }
    dx = px - x; dy = py - y;
    return dx * dx + dy * dy;
}

export function prepareGeoJSON(data: any, promoteId?: string, generateId?: boolean, P = projectionOf(0), /** Keep the third coordinate of lines (`heightMode`). */ heights = false): Prepared[] {
    const out: Prepared[] = [];
    let index = 0;
    const features = !data ? [] : data.type === 'FeatureCollection' ? data.features : data.type === 'Feature' ? [data] : [{type: 'Feature', geometry: data, properties: {}}];
    // A part that is not an array where one belongs (E4280) or a position that is not finite (E4283) drops its feature.
    const ring = (pts: number[][]) => {
        if (!Array.isArray(pts)) throw 4280;
        const r = new Float64Array(pts.length * 2);
        // (In Web Mercator, as in MapLibre GL JS, the latitude goes through its sine and y stops at the edge of the world: 100° is 80°.)
        // (A coordinate that is a string becomes the number, as in geojson-vt; text that is not a number leaves its feature out, E4283.)
        pts.forEach((q, i) => {
            if (!Array.isArray(q)) throw 4280;
            const p = [+q[0], +q[1]];
            if (!isFinite(p[0]) || !isFinite(p[1])) throw 4283;
            const lat = P.wraps ? p[1] : Math.max(-P.maxLat, Math.min(P.maxLat, p[1])), y = P.y(p[0], lat); r[i * 2] = P.x(p[0], lat); r[i * 2 + 1] = P.wraps ? Math.max(0, Math.min(1, y)) : y;
        });
        return r;
    };
    // (The heights of a line, in meters: a third coordinate that is not a finite number is 0.)
    // (A height that is not a number is 0, and one beyond 1,000,000 m is bounded there: a Float32 of 1e39 is Infinity, and the line would vanish.)
    const zs = (pts: number[][]) => Float64Array.from(pts, q => { const h = q[2]; return typeof h == 'number' && isFinite(h) ? Math.max(-1e6, Math.min(1e6, h)) : 0; });
    const add = (f: any, type: 1 | 2 | 3, rings: Float64Array[], z?: Float64Array[]) => {
        const bbox: Prepared['bbox'] = [Infinity, Infinity, -Infinity, -Infinity];
        for (const r of rings) for (let i = 0; i < r.length; i += 2) {
            bbox[0] = Math.min(bbox[0], r[i]); bbox[1] = Math.min(bbox[1], r[i + 1]); bbox[2] = Math.max(bbox[2], r[i]); bbox[3] = Math.max(bbox[3], r[i + 1]);
        }
        const id = generateId ? index : promoteId ? f.properties?.[promoteId] : f.id;
        // A string `id` of digits that is a safe integer becomes the number, as in MapLibre GL JS ('012' gives 12); any
        // other string stays the string (#528). An id from `promoteId` is kept as it is.
        const n = typeof id === 'string' && !promoteId && /^\d+$/.test(id) ? +id : NaN;
        if (rings.length) out.push({type, id: Number.isSafeInteger(n) ? n : typeof id === 'number' || typeof id === 'string' ? id : undefined, properties: f.properties ?? {}, rings, bbox, z});
    };
    const open = (r: number[][]) => ring(Array.isArray(r) && Array.isArray(r[0]) && r.length > 1 && Array.isArray(r[r.length - 1]) && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r);
    // The rings of polygons, wound as geojson-vt `rewind` in MapLibre GL JS winds them: each outer ring with a negative
    // and each hole with a positive signed area in mercator units (y down), so that `eachPolygon` of tile.ts reads ring 0
    // of each polygon as outer and the others as holes, whatever their winding in the input (#1821, #2171). A reversed
    // ring keeps its first point first, as the reversal of a closed ring in geojson-vt does.
    const polygons = (ps: number[][][][]) => {
        const out: Float64Array[] = [];
        for (const p of ps) if (!Array.isArray(p)) throw 4280; else p.forEach((pts, i) => {
            const r = open(pts);
            let a = 0;
            for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) a += (r[k] - r[j]) * (r[k + 1] + r[j + 1]);
            if (i ? a < 0 : a > 0) for (let k = 2, m = r.length; k < m; k += 2, m -= 2) {
                const x = r[k], y = r[k + 1];
                r[k] = r[m - 2]; r[k + 1] = r[m - 1]; r[m - 2] = x; r[m - 1] = y;
            }
            out.push(r);
        });
        return out;
    };
    const walk = (f: any, g: any) => {
        if (!g) return;
        const c = g.coordinates;
        // A geometry without coordinates is skipped, as in MapLibre GL JS, so that it does not fail the whole source.
        if (g.type !== 'GeometryCollection' && !(Array.isArray(c) && c.length)) return;
        switch (g.type) {
            case 'Point': add(f, 1, [ring([c])], heights ? [zs([c])] : undefined); break;
            case 'MultiPoint': add(f, 1, c.map((p: number[]) => ring([p])), heights ? c.map((p: number[]) => zs([p])) : undefined); break;
            case 'LineString': add(f, 2, [ring(c)], heights ? [zs(c)] : undefined); break;
            case 'MultiLineString': add(f, 2, c.map(ring), heights ? c.map(zs) : undefined); break;
            // Closing points are dropped: rings are implicitly closed, as in vector tiles. A ring without a closing
            // point keeps its last point, as in MapLibre GL JS.
            case 'Polygon': add(f, 3, polygons([c])); break;
            case 'MultiPolygon': add(f, 3, polygons(c)); break;
            case 'GeometryCollection': if (!Array.isArray(g.geometries)) throw 4280; for (const part of g.geometries) walk(f, part); break;
        }
    };
    // A feature with a bad part is left out whole, with one warning for each fault (#4280, #4283).
    for (const f of features) {
        const n = out.length;
        try { walk(f, f.geometry); } catch (e) {
            if (e !== 4280 && e !== 4283) throw e;
            out.length = n;
            // E4280: A GeoJSON geometry has null or text where a ring, a line or a position belongs, for example
            // {"type": "Polygon", "coordinates": [null]}. The whole feature is left out and the other features of the source are
            // drawn. MapLibre GL JS fails the whole source for null and draws the other features for text.
            if (e === 4280) warnOnce('E4280 GeoJSON: a feature has a geometry with a part that is not an array (for example null or text where a ring, a line or a position belongs), so the whole feature is left out. Write each ring, line and position as an array.');
            // E4283: A GeoJSON position has a coordinate that is not a finite number, for example [0, Infinity] or [NaN, 1].
            // The feature is left out and the other features of the source are drawn. MapLibre GL JS does not fail the
            // source and has no warning.
            else warnOnce('E4283 GeoJSON: a feature has a position that is not an array of two finite numbers, so the whole feature is left out. Write each position as [longitude, latitude].');
        }
        index++;
    }
    return out;
}

/** The distance from the start of a line to each of its vertices. */
function lengths(r: Float64Array): Float64Array {
    const out = new Float64Array(r.length / 2);
    for (let i = 2; i < r.length; i += 2) out[i / 2] = out[i / 2 - 1] + Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]);
    return out;
}

/**
 * Clips a polygon ring to a rectangle (Sutherland-Hodgman). The ring still starts at its first point, or at the first one
 * after it that is left, as in geojson-vt: the dashes of a line and the image on the walls of a building start there (#5274).
 */
function clipRing(pts: number[], lo: number, hi: number): number[] {
    for (const [axis, bound, keepBelow] of [[0, lo, false], [0, hi, true], [1, lo, false], [1, hi, true]] as const) {
        const out: number[] = [], n = pts.length / 2;
        const inside = (i: number) => keepBelow ? pts[i * 2 + axis] <= bound : pts[i * 2 + axis] >= bound;
        for (let j = 0; j < n; j++) {
            const i = (j + 1) % n, a = inside(j);
            if (a) out.push(pts[j * 2], pts[j * 2 + 1]);
            if (a !== inside(i)) {
                const t = (bound - pts[j * 2 + axis]) / (pts[i * 2 + axis] - pts[j * 2 + axis]);
                out.push(pts[j * 2] + (pts[i * 2] - pts[j * 2]) * t, pts[j * 2 + 1] + (pts[i * 2 + 1] - pts[j * 2 + 1]) * t);
            }
        }
        pts = out;
        if (!pts.length) break;
    }
    return pts;
}

/**
 * Clips a line to a rectangle, returning the pieces that fall inside. With `skip`, a vertex that it marks is left out
 * after the clip, unless a piece starts there: the line is clipped before it is simplified, as in geojson-vt.
 */
function clipLine(pts: number[], lo: number, hi: number, ranges?: number[], dist?: Float64Array, skip?: boolean[], /** The height at each point, and for each piece the height at each of its points. */ z?: Float64Array, zOut?: number[][]): number[][] {
    const pieces: number[][] = [];
    let cur: number[] = [], from = 0, to = 0, hs: number[] = [];
    /** Ends a piece; `ranges` receives the distances along the full line (`dist` at each point) where it starts and ends. */
    const push = () => { pieces.push(cur); ranges?.push(from, to); zOut?.push(hs); cur = []; hs = []; };
    for (let i = 0; i + 3 < pts.length; i += 2) {
        let x0 = pts[i], y0 = pts[i + 1], x1 = pts[i + 2], y1 = pts[i + 3], t0 = 0, t1 = 1;
        const dx = x1 - x0, dy = y1 - y0, before = dist ? dist[i / 2] : 0, len = dist ? dist[i / 2 + 1] - before : 0;
        // (A segment that lies past one edge is left out at once: a long line has many of them in each tile.)
        let visible = !(x0 < lo && x1 < lo || x0 > hi && x1 > hi || y0 < lo && y1 < lo || y0 > hi && y1 > hi);
        // Liang-Barsky: narrow the visible parameter range against each edge.
        if (visible) for (let e = 0; e < 4; e++) {
            const v = e & 2 ? y0 : x0, p = (e & 2 ? dy : dx) * (e & 1 ? 1 : -1), q = e & 1 ? hi - v : v - lo;
            if (p === 0) { if (q < 0) visible = false; } else {
                const r = q / p;
                if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
            }
        }
        if (!visible || t0 > t1) { if (cur.length) push(); continue; }
        const ax = x0 + dx * t0, ay = y0 + dy * t0, bx = x0 + dx * t1, by = y0 + dy * t1;
        const z0 = z ? z[i / 2] : 0, dz = z ? z[i / 2 + 1] - z0 : 0;
        if (!cur.length || t0 > 0) { if (cur.length) push(); cur = [ax, ay]; from = before + len * t0; if (z) hs.push(z0 + dz * t0); }
        const m = cur.length;
        if (t1 < 1 || !skip?.[i / 2 + 1] && (bx !== cur[m - 2] || by !== cur[m - 1])) { cur.push(bx, by); if (z) hs.push(z0 + dz * t1); }
        to = before + len * t1;
        if (t1 < 1) push();
    }
    if (cur.length) push();
    return pieces;
}

/**
 * The features of the tile `to` (zoom, x and y), cut from those of its ancestor `from`, as MapLibre GL JS cuts the
 * nearest ancestor of a tile of a `sparse` source that the server does not have (`sliceVectorTileLayer`): scaled, moved
 * and clipped to the tile with a buffer of 128 tile units.
 */
export function cutLayers(layers: Record<string, {features: SlicedFeature[]}>, from: number[], to: number[], /** When the style has roof shapes: `whole` of roof-shapes.ts, and the layers with them (see `outline` below). */ whole?: (c: number[], n: number) => boolean, roofed?: string[]): Record<string, {features: SlicedFeature[]}> {
    const s = 2 ** (to[0] - from[0]), ox = (to[1] - from[1] * s) * EXTENT, oy = (to[2] - from[2] * s) * EXTENT, lo = -DEFAULT_BUFFER, hi = EXTENT + DEFAULT_BUFFER;
    const out: Record<string, {features: SlicedFeature[]}> = Object.create(null);
    for (const name in layers) {
        const features: SlicedFeature[] = [];
        for (const f of layers[name].features) {
            const c: number[] = [], ends: number[] = [], rings: number[][] = [];
            f.geometry(EXTENT, c, ends);
            // A polygon has the points of the whole building for each piece of it (#3814): those of the ancestor when it
            // holds each ring whole, or else the outline that the ancestor has from the tiles around it.
            let pts: number[] | undefined;
            if (whole && f.type === 3 && roofed?.includes(name)) {
                const own = ends.every((e, i) => whole(c.slice((ends[i - 1] ?? 0) * 2, e * 2), e - (ends[i - 1] ?? 0))) ? c : f.outline?.();
                pts = own?.map((v, i) => v * s - (i & 1 ? oy : ox));
            }
            for (let i = 0, a = 0; i < ends.length; a = ends[i++]) {
                const pts: number[] = [];
                for (let j = a; j < ends[i]; j++) pts.push(c[j * 2] * s - ox, c[j * 2 + 1] * s - oy);
                if (f.type === 1) { if (pts[0] >= lo && pts[0] <= hi && pts[1] >= lo && pts[1] <= hi) rings.push(pts); } else if (f.type === 2) rings.push(...clipLine(pts, lo, hi).filter(p => p.length >= 4));
                else { const r = clipRing(pts, lo, hi); if (r.length >= 6) rings.push(r.map(t => Math.round(t * 2) / 2)); }
            }
            if (rings.length) features.push({type: f.type, id: f.id, properties: f.properties, geometry(extent, coords, ringEnds) {
                const k = extent / EXTENT;
                for (const r of rings) { for (const v of r) coords.push(v * k); ringEnds.push(coords.length / 2); }
                return rings.length;
            }, outline: pts && (() => pts)});
        }
        if (features.length) out[name] = {features};
    }
    return out;
}

/**
 * The features of one tile, clipped and in tile units. `far`: a line layer of the source has a `line-offset` that would
 * move the cut edge of a polygon into the tile (#5312), so a source without `buffer` keeps 128 pixels around the tile.
 */
export function sliceGeoJSON(source: Prepared[] | PreparedSource, z: number, x: number, y: number, metrics = false, far = false): Record<string, {features: SlicedFeature[]}> {
    const src: PreparedSource = Array.isArray(source) ? {features: source} : source, BUFFER = src.buffer ?? (far ? 8 * DEFAULT_BUFFER : DEFAULT_BUFFER);
    // (As in geojson-vt, a tile at the maxzoom of the source keeps every vertex, because it is drawn overzoomed.)
    const sqTol = z >= (src.maxzoom ?? Infinity) ? 0 : ((src.tolerance ?? 0) / 512 / 2 ** z) ** 2;
    const features = src.clusters ? [...src.features, ...(src.clusters.at(z) ?? src.points!)] : src.features;
    const n = 2 ** z, pad = BUFFER / EXTENT / n, x0 = x / n - pad, y0 = y / n - pad, x1 = (x + 1) / n + pad, y1 = (y + 1) / n + pad;
    const out: SlicedFeature[] = [];
    // A feature past ±180° of longitude is also sliced shifted by one world, as the wrap step of geojson-vt does.
    for (const w of src.wraps === false ? [0] : [0, -1, 1]) for (let index = 0; index < features.length; index++) {
        const f = features[index];
        if (f.bbox[2] + w < x0 || f.bbox[0] + w > x1 || f.bbox[3] < y0 || f.bbox[1] > y1) continue;
        const rings: number[][] = [], heights: number[][] | undefined = f.z && [];
        const feature = (rings: number[][], properties: Record<string, unknown>, hs?: number[][], ahead?: number) => out.push({
            type: f.type, id: f.id, index, properties, heights: hs?.flat(), ahead,
            geometry(extent, coords, ringEnds) {
                const k = extent / EXTENT;
                for (const r of rings) { for (const v of r) coords.push(v * k); ringEnds.push(coords.length / 2); }
                return rings.length;
            },
            // (The points of the whole polygon in this tile, for the frame of a roof shape over a piece of it: #3814.)
            outline: f.type === 3 ? () => {
                const pts: number[] = [];
                for (const r of f.rings) for (let i = 0; i < r.length && pts.length < 20000; i += 2) pts.push(((r[i] + w) * n - x) * EXTENT, (r[i + 1] * n - y) * EXTENT);
                return pts;
            } : undefined,
        });
        for (let ri = 0; ri < f.rings.length; ri++) {
            const r = f.rings[ri], keep = f.keep?.[ri];
            if (keep && keep[r.length / 2] < (f.type === 3 ? sqTol : Math.sqrt(sqTol))) continue;
            let pts: number[] = [];
            // With `lineMetrics`, the distance along the full line at each vertex, so that `line-progress` does not
            // depend on simplification (#1890). Such a line keeps every vertex until it is clipped.
            // A line with heights keeps every vertex too, so that each height stays with its vertex.
            const d = f.type === 2 && (metrics || f.z) ? (f.dist ??= [])[ri] ??= lengths(r) : null, skip: boolean[] = [];
            // A run of vertices that lies wholly past one edge of the tile (by more than a tile unit) keeps only its
            // first and last kept vertex. The edges into the tile stay the same, and each clip step drops the vertices
            // between them, so the result is the same (#1888). A run past the top or the bottom edge is skipped only
            // when it lies within the left and right edges: the clip of a polygon cuts at x first, and a run that crosses
            // x = lo or x = hi there would leave other points on that edge, so the ring would start or turn elsewhere.
            const runs = d || f.type === 1 || r.length < RUN * 8 ? null : (f.runs ??= [])[ri] ??= runBoxes(r), m1 = 1 / EXTENT / n;
            let to = -1;
            for (let i = 0; i < r.length; i = to < 0 ? i + 2 : to * 2, to = -1) {
                const v = i / 2;
                if (runs && v % RUN === 1) {
                    const c = (v - 1) / RUN * 4;
                    if (runs[c + 2] + w < x0 - m1 || runs[c] + w > x1 + m1 || (runs[c + 3] < y0 - m1 || runs[c + 1] > y1 + m1) && runs[c] + w > x0 + m1 && runs[c + 2] + w < x1 - m1) {
                        let s = v, e = Math.min(v - 1 + RUN, r.length / 2 - 1);
                        if (keep) { while (s < e && keep[s] <= sqTol) s++; while (e > s && keep[e] <= sqTol) e--; }
                        if (s < e) { to = e; i = s * 2; }
                    }
                }
                // (A line with heights is not simplified: the simplification measures it on the ground and would drop the top of a
                // climb that goes straight on, #4694.)
                const drop = !!keep && !f.z && keep[i / 2] <= sqTol;
                if (drop && !d) continue;
                // (The vertices are rounded to halves of a tile unit, as geojson-vt rounds them to whole units of a tile 8192
                // wide; see tessellateLine, tessellateExtrusion and the circles of `tessellate`.)
                const tx = Math.round(((r[i] + w) * n - x) * EXTENT * 2) / 2, ty = Math.round((r[i + 1] * n - y) * EXTENT * 2) / 2, m = pts.length;
                if (d) pts.push(tx, ty), skip.push(drop);
                else if (m < 2 || tx !== pts[m - 2] || ty !== pts[m - 1]) pts.push(tx, ty); // also thins vertices closer than the rounding step
            }
            if (d) {
                const ranges: number[] = [], zOut: number[][] = [], pieces = clipLine(pts, -BUFFER, EXTENT + BUFFER, ranges, d, skip, f.z?.[ri], zOut), total = d[d.length - 1];
                // Each piece is a feature of its own that knows which part of the line it is, as in MapLibre.
                // The length of the line before it is that of the vertices that this zoom keeps, so that the pieces of two tiles agree.
                let v = 0, last = 0, long = 0;
                const step = (x: number, y: number) => Math.hypot(x - pts[last * 2], y - pts[last * 2 + 1]);
                if (metrics) pieces.forEach((p, i) => {
                    for (; d[v] <= ranges[i * 2]; v++) if (!skip[v]) { long += step(pts[v * 2], pts[v * 2 + 1]); last = v; }
                    feature([p], {...f.properties, mapbox_clip_start: ranges[i * 2] / total, mapbox_clip_end: ranges[i * 2 + 1] / total}, heights && [zOut[i]], (long + step(p[0], p[1])) % AHEAD);
                });
                else pieces.forEach((p, i) => { if (p.length >= 4) { rings.push(p); heights!.push(zOut[i]); } });
                continue;
            }
            if (f.type === 1) { if (pts[0] >= -BUFFER && pts[0] <= EXTENT + BUFFER && pts[1] >= -BUFFER && pts[1] <= EXTENT + BUFFER) { rings.push(pts); heights?.push([f.z![ri][0]]); } } else if (f.type === 2) rings.push(...clipLine(pts, -BUFFER, EXTENT + BUFFER).filter(p => p.length >= 4));
            else { pts = clipRing(pts, -BUFFER, EXTENT + BUFFER); if (pts.length >= 6) rings.push(pts.map(t => Math.round(t * 2) / 2)); }
        }
        if (!rings.length) continue;
        feature(rings, f.properties, heights);
    }
    return out.length ? {[GEOJSON_LAYER]: {features: out}} : {};
}

/**
 * The `ahead` of a feature starts again at each multiple of this many tile units (2048 tiles), so that the distance of a
 * vertex, a 32-bit float, is right to half a unit. The dashes of a longer line have one cut there.
 */
const AHEAD = 2 ** 23;

/** The data of a source that has none yet. */
const NO_DATA: [] = [];
/** The tile `url` (geojson://source/z/x/y) of a tile builder (see `slice` in tiles.ts). */
export async function sliceURL(this: any, url: string, kept?: boolean) {
    const m = /^geojson:\/\/(.*)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)!;
    const wait = this.crsWaits.get(m[1]);
    if (wait) await wait;
    // A gradient along a line needs to know how far along the whole line each piece of it is.
    const lines = (this.bySource.get(m[1]) as CompiledLayer[] | undefined)?.filter(l => l.type === 'line') ?? [], metrics = lines.some(l => l.ramp);
    // (An offset of more than 8 pixels, or one that can change with the feature or the zoom, needs a larger buffer. `layerRules` has the same test.)
    const far = lines.some(({p: {offset: o}}) => o.dd || o.zoom || Math.abs(o.eval(0)) > 8);
    const data = this.geojson.get(m[1]) ?? NO_DATA, cut = () => sliceGeoJSON(data, +m[2], +m[3], +m[4], metrics, far);
    return kept ? this.entry(url + (metrics ? '?' : '') + (far ? '!' : ''), data, cut) : cut();
}
