/**
 * The expressions `within` and `distance`, and the operators that few styles use (`more` below, #4430): a part of the
 * worker that loads on demand (parts.ts, #1707). The code of `within` and `distance` follows
 * MapLibre GL JS so that its results agree: it is a close translation, changed, of `within.ts`, `distance.ts` and
 * `geometry_util.ts` of maplibre-style-spec and of cheap-ruler for the distances (see ACKNOWLEDGEMENTS.md). Like the search by boxes of
 * MapLibre GL JS, `distance` skips the pieces of two geometries whose boxes are farther apart than the nearest distance
 * so far, which gives the same nearest distance.
 */
import {type Feature, COLORS, IMAGE_CLOSE, IMAGE_OPEN, STYLE_CLOSE, STYLE_OPEN, SURROGATE, colorize, textOf} from './expr.ts';

type Fn = (c: any) => any;
type Arg = Fn & Record<string, Fn | undefined>;
const none: Fn = () => null;
/**
 * The operators of expressions that few styles use (MORE_OPS in expr.ts, #4430). Each gets its compiled arguments (`a[i]` is the argument
 * `e[i + 1]`; the options of `collator` and `format` are an object of compiled values) and the expression as written.
 */
export const more: Record<string, (a: Arg[], e: any[]) => Fn> = {
    collator(a) {
        const o = a[0] ?? {} as Arg, caseFn = o['case-sensitive'] ?? none, marks = o['diacritic-sensitive'] ?? none, locale = o.locale ?? none;
        const made = new Map<string, Intl.Collator>();
        return c => {
            const cs = !!caseFn(c), ds = !!marks(c), lang = locale(c), key = `${cs}|${ds}|${lang}`;
            let k = made.get(key);
            if (!k) {
                const options: Intl.CollatorOptions = {sensitivity: cs ? (ds ? 'variant' : 'case') : ds ? 'accent' : 'base', usage: 'search'};
                try { k = new Intl.Collator(lang ?? undefined, options); } catch { k = new Intl.Collator(undefined, options); } // a language tag that the browser does not know
                if (made.size >= 64) made.clear(); // (a locale from the data cannot grow it without limit)
                made.set(key, k);
            }
            return k;
        };
    },
    'resolved-locale': a => c => { const v = a[0](c); return v instanceof Intl.Collator ? v.resolvedOptions().locale : null; },
    // An array that is not a color is a color written as [r, g, b] or [r, g, b, a], with r, g and b from 0 to 255.
    'to-rgba': a => c => { const v = colorize(a[0](c)); return !Array.isArray(v) ? null : COLORS.has(v) ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3]] : [v[0], v[1], v[2], v[3] ?? 1]; },
    join: a => c => { const v = a[0](c); return Array.isArray(v) ? v.join(a[1](c) ?? '') : null; },
    split: a => c => String(a[0](c) ?? '').split(a[1](c) ?? ''),
    array(a, e) {
        // ["array", value, ...], ["array", type, value, ...] or ["array", type, length, value, ...]: the first value
        // that is an array of that type of item and of that length. A length of null permits every length.
        const typed = e.length > 2, sized = e.length > 3, values = a.slice(+typed + +sized, e.length - 1), t = typed ? e[1] : 'value', n = sized ? e[2] : null;
        return c => {
            for (const f of values) { const v = f(c); if (Array.isArray(v) && (n === null || v.length === n) && (t === 'value' || v.every(x => typeof x === t))) return v; }
            return null;
        };
    },
    'index-of'(a, e) {
        const from = e.length > 3 ? a[2] : null;
        return c => {
            const hay = a[1](c), needle = a[0](c), start = from ? from(c) : undefined;
            if (!Array.isArray(hay) && typeof hay !== 'string') return -1;
            if (typeof hay !== 'string' || !SURROGATE.test(hay)) return hay.indexOf(needle, start);
            // Positions count whole characters, also for characters that take two code units.
            const chars = [...hay], offset = chars.slice(0, start ?? 0).join('').length, at = hay.indexOf(needle, offset);
            return at < 0 ? -1 : [...hay.slice(0, at)].length;
        };
    },
    slice: a => c => {
        const v = a[0](c), from = a[1](c), to = a[2] ? a[2](c) : undefined;
        if (typeof v === 'string' && SURROGATE.test(v)) return [...v].slice(from, to).join('');
        return typeof v === 'string' || Array.isArray(v) ? v.slice(from, to) : null;
    },
    format(a, e) {
        // Rich text is flattened to plain text, except for images, which stay in the string as markers (see
        // IMAGE_OPEN) and are drawn in line with the text. A `coalesce` with an `image` is an image too: its names
        // (see IMAGE_OR) go into the marker, and the shaper draws the first one that the map has.
        const parts: Fn[] = [];
        for (let i = 1; i < e.length; i++) {
            const part = e[i], o = e[i + 1], given = o && typeof o === 'object' && !Array.isArray(o) ? a[i] : {} as Arg;
            if (Array.isArray(part) && (part[0] === 'image' || part[0] === 'coalesce' && part.some((x: unknown) => Array.isArray(x) && x[0] === 'image'))) {
                // An image with "vertical-align" gets a style marker that has only the alignment.
                const name = a[i - 1], align = given['vertical-align'] ?? none;
                parts.push(c => { const n = name(c), al = align(c); return n ? (al ? `${STYLE_OPEN}|||${al}${STYLE_CLOSE}` : '') + IMAGE_OPEN + n + IMAGE_CLOSE + (al ? STYLE_OPEN + STYLE_CLOSE : '') : ''; });
            }
            else if (typeof part !== 'object' || Array.isArray(part)) {
                // The options after a section change its size, font, color or vertical alignment. They go in the string as a marker
                // before the section (see STYLE_OPEN); an empty marker after the section ends them.
                const text = a[i - 1], styled = given !== a[i] ? false : o['font-scale'] != null || o['text-font'] != null || o['text-color'] != null || o['vertical-align'] != null;
                if (!styled) { parts.push(text); continue; }
                const scale = given['font-scale'] ?? none, font = given['text-font'] ?? none, tint = given['text-color'] ?? none, align = given['vertical-align'] ?? none;
                parts.push(c => {
                    const t = textOf(text(c), '"format"');
                    if (t === '') return '';
                    const f = font(c), col = colorize(tint(c)), al = align(c);
                    return `${STYLE_OPEN}${scale(c) ?? ''}|${f == null ? '' : String(f).replace(/\|/g, '')}|${Array.isArray(col) ? col.join(',') : ''}${al ? '|' + al : ''}${STYLE_CLOSE}${t}${STYLE_OPEN}${STYLE_CLOSE}`;
                });
            }
        }
        return c => parts.map(f => textOf(f(c), '"format"')).join('');
    },
};

type P = [number, number];
type Ring = P[];
/** The feature as the expression sees it: a TileFeature, whose geometry the part reads. */
type GeoFeature = Feature & {geometry?(extent: number, coords: number[], ringEnds: number[]): number};
/** The tile of the feature: zoom, x, y. */
export type TileId = [number, number, number];

/** The extent of tile coordinates in MapLibre GL JS, which its results depend on through rounding. */
const EXTENT = 8192;

const mercX = (lng: number) => (180 + lng) / 360;
const mercY = (lat: number) => (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360;
/** A position of GeoJSON in coordinates of the world at the zoom of the tile, rounded as MapLibre GL JS rounds it. */
const toWorld = (p: number[], z: number): P => [Math.round(mercX(p[0]) * 2 ** z * EXTENT), Math.round(mercY(p[1]) * 2 ** z * EXTENT)];
const toLngLat = (x: number, y: number, [z, tx, ty]: TileId): P => {
    const n = 2 ** z, mx = (x / EXTENT + tx) / n, my = (y / EXTENT + ty) / n;
    return [mx * 360 - 180, 360 / Math.PI * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90];
};

/** The rings of the feature in tile coordinates of extent 8192. */
function rings(f: GeoFeature): Ring[] {
    const coords: number[] = [], ends: number[] = [], out: Ring[] = [];
    f.geometry?.(EXTENT, coords, ends);
    let start = 0;
    for (const end of ends) { const r: Ring = []; for (let i = start; i < end; i++) r.push([coords[2 * i], coords[2 * i + 1]]); out.push(r); start = end; }
    return out;
}

type Box = [number, number, number, number];
const box = (): Box => [Infinity, Infinity, -Infinity, -Infinity];
const grow = (b: Box, p: P) => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); };
const boxInBox = (a: Box, b: Box) => a[0] > b[0] && a[2] < b[2] && a[1] > b[1] && a[3] < b[3];

const onEdge = (p: P, a: P, b: P) => {
    const x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = p[0] - b[0], y2 = p[1] - b[1];
    return x1 * y2 - x2 * y1 === 0 && x1 * x2 <= 0 && y1 * y2 <= 0;
};
/** Ray casting. A point on an edge gives `edge`. */
function inPolygon(p: P, polygon: Ring[], edge = false): boolean {
    let inside = false;
    for (const r of polygon) for (let j = 0; j < r.length - 1; j++) {
        const a = r[j], b = r[j + 1];
        if (onEdge(p, a, b)) return edge;
        if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
}
/** Whether p and q are on different sides of the line through a and b. */
const sides = (p: P, q: P, a: P, b: P) => {
    const x3 = b[0] - a[0], y3 = b[1] - a[1], d1 = (p[0] - a[0]) * y3 - x3 * (p[1] - a[1]), d2 = (q[0] - a[0]) * y3 - x3 * (q[1] - a[1]);
    return d1 > 0 && d2 < 0 || d1 < 0 && d2 > 0;
};
/** Whether segment ab crosses segment cd (parallel segments do not). */
const crosses = (a: P, b: P, c: P, d: P) =>
    (d[0] - c[0]) * (b[1] - a[1]) - (d[1] - c[1]) * (b[0] - a[0]) !== 0 && sides(a, b, c, d) && sides(c, d, a, b);
function lineInPolygon(line: Ring, polygon: Ring[]): boolean {
    for (const p of line) if (!inPolygon(p, polygon)) return false;
    for (let i = 0; i < line.length - 1; i++) for (const r of polygon) for (let j = 0; j < r.length - 1; j++) if (crosses(line[i], line[i + 1], r[j], r[j + 1])) return false;
    return true;
}

/** The polygons of the GeoJSON of `within`, or null when it has none. */
function polygonsOf(g: any): number[][][][] | null {
    const out: number[][][][] = [];
    const add = (x: any) => { if (x?.type === 'Polygon') out.push(x.coordinates); else if (x?.type === 'MultiPolygon') out.push(...x.coordinates); };
    if (g?.type === 'FeatureCollection') for (const f of g.features ?? []) add(f?.geometry);
    else add(g?.type === 'Feature' ? g.geometry : g);
    return out.length && out.every(p => Array.isArray(p)) ? out : null;
}

/** Moves a point by one world toward the box of the polygons, as MapLibre GL JS does across the antimeridian. */
function shift(p: P, poly: Box, world: number) {
    if (p[0] >= poly[0] && p[0] <= poly[2]) return;
    const half = world / 2;
    let s = p[0] - poly[0] > half ? -world : poly[0] - p[0] > half ? world : 0;
    if (!s) s = p[0] - poly[2] > half ? -world : poly[2] - p[0] > half ? world : 0;
    p[0] += s;
}

const withinCache = new WeakMap<object, Map<number, {polygons: Ring[][]; box: Box}>>();
/** `["within", geojson]`: whether each point or line of the feature is inside the polygons. */
export function within(g: unknown, f: GeoFeature | null, tile: TileId | undefined): boolean {
    if (!f || !tile || f.type === 3 || !f.type || typeof g !== 'object' || !g) return false;
    const [z, x, y] = tile;
    let byZoom = withinCache.get(g);
    if (!byZoom) withinCache.set(g, byZoom = new Map());
    let polys = byZoom.get(z);
    if (!polys) {
        const b = box(), list = polygonsOf(g) ?? [];
        polys = {polygons: list.map(poly => poly.map(r => r.map(c => { const p = toWorld(c, z); grow(b, p); return p; }))), box: b};
        byZoom.set(z, polys);
    }
    if (!polys.polygons.length) return false;
    const world = 2 ** z * EXTENT, lines = rings(f).map(r => r.map(([px, py]): P => [px + x * EXTENT, py + y * EXTENT])), b = box();
    if (f.type === 1) for (const l of lines) for (const p of l) { shift(p, polys.box, world); grow(b, p); }
    else {
        for (const l of lines) for (const p of l) grow(b, p);
        if (b[2] - b[0] <= world / 2) { b.splice(0, 4, ...box()); for (const l of lines) for (const p of l) { shift(p, polys.box, world); grow(b, p); } }
    }
    if (!boxInBox(b, polys.box)) return false;
    const {polygons} = polys;
    return f.type === 1 ? lines.every(l => l.every(p => polygons.some(poly => inPolygon(p, poly))))
        : lines.every(l => polygons.some(poly => lineInPolygon(l, poly)));
}

/** The distances of cheap-ruler, in meters, near one latitude. */
class Ruler {
    kx: number; ky: number;
    constructor(lat: number) {
        const e2 = 1 / 298.257223563 * (2 - 1 / 298.257223563), m = Math.PI / 180 * 6378137, cos = Math.cos(lat * Math.PI / 180);
        const w2 = 1 / (1 - e2 * (1 - cos * cos)), w = Math.sqrt(w2);
        this.kx = m * w * cos; this.ky = m * w * w2 * (1 - e2);
    }
    private wrap(d: number) { while (d < -180) d += 360; while (d > 180) d -= 360; return d; }
    dist(a: P, b: P) { const dx = this.wrap(a[0] - b[0]) * this.kx, dy = (a[1] - b[1]) * this.ky; return Math.sqrt(dx * dx + dy * dy); }
    /** The distance from p to the nearest point of a line. */
    toLine(p: P, line: Ring) {
        let best = Infinity, bx = NaN, by = NaN;
        for (let i = 0; i < line.length - 1; i++) {
            let x = line[i][0], y = line[i][1];
            const dx = this.wrap(line[i + 1][0] - x) * this.kx, dy = (line[i + 1][1] - y) * this.ky;
            if (dx !== 0 || dy !== 0) {
                const t = (this.wrap(p[0] - x) * this.kx * dx + (p[1] - y) * this.ky * dy) / (dx * dx + dy * dy);
                if (t > 1) { x = line[i + 1][0]; y = line[i + 1][1]; } else if (t > 0) { x += dx / this.kx * t; y += dy / this.ky * t; }
            }
            const ex = this.wrap(p[0] - x) * this.kx, ey = (p[1] - y) * this.ky, sq = ex * ex + ey * ey;
            if (sq < best) { best = sq; bx = x; by = y; }
        }
        return this.dist(p, [bx, by]);
    }
}

const segToSeg = (p1: P, p2: P, q1: P, q2: P, r: Ruler) =>
    Math.min(r.toLine(p1, [q1, q2]), r.toLine(p2, [q1, q2]), r.toLine(q1, [p1, p2]), r.toLine(q2, [p1, p2]));

function pointsToPoints(a: Ring, b: Ring, r: Ruler) { let d = Infinity; for (const p of a) for (const q of b) d = Math.min(d, r.dist(p, q)); return d; }
function pointsToLine(points: Ring, line: Ring, r: Ruler) { let d = Infinity; for (const p of points) d = Math.min(d, r.toLine(p, line)); return d; }
/**
 * The nearest distance between the segments of two sets of lines (`closed`: each line is a ring, closed). The lines
 * are cut into pieces of 32 segments with a box each, and a pair of pieces whose boxes are farther apart than the
 * nearest distance so far is skipped, so that a long geometry does not compare every pair of segments.
 */
function linesToLines(a: Ring[], ac: boolean, b: Ring[], bc: boolean, r: Ruler) {
    let d = Infinity;
    const pa = a.flatMap(l => pieces(l, ac)), pb = b.flatMap(l => pieces(l, bc));
    for (const [la, sa, ea, ba] of pa) for (const [lb, sb, eb, bb] of pb) {
        // (A gap of more than 180° can be shorter across the antimeridian: it skips nothing.)
        const gx = Math.max(0, ba[0] - bb[2], bb[0] - ba[2]), dx = (gx > 180 ? 0 : gx) * r.kx, dy = Math.max(0, ba[1] - bb[3], bb[1] - ba[3]) * r.ky;
        if (dx * dx + dy * dy >= d * d) continue;
        for (let i = sa; i < ea; i++) for (let j = sb; j < eb; j++) {
            const p1 = la[i], p2 = la[(i + 1) % la.length], q1 = lb[j], q2 = lb[(j + 1) % lb.length];
            if (crosses(p1, p2, q1, q2)) return 0;
            d = Math.min(d, segToSeg(p1, p2, q1, q2, r));
        }
    }
    return d;
}
type Piece = [Ring, number, number, Box];
const pieceCache = [new WeakMap<Ring, Piece[]>(), new WeakMap<Ring, Piece[]>()];
/** The pieces of 32 segments of a line: the line, the first and the end segment, and the box. */
function pieces(l: Ring, closed: boolean): Piece[] {
    const cache = pieceCache[+closed];
    let out = cache.get(l);
    if (out) return out;
    out = [];
    const n = closed ? l.length : l.length - 1;
    for (let s = 0; s < n; s += 32) {
        const e = Math.min(s + 32, n), b = box();
        for (let i = s; i <= e; i++) grow(b, l[i % l.length]);
        out.push([l, s, e, b]);
    }
    cache.set(l, out);
    return out;
}
const lineToLine = (a: Ring, b: Ring, r: Ruler) => linesToLines([a], false, [b], false, r);
function pointToPolygon(p: P, polygon: Ring[], r: Ruler) {
    if (inPolygon(p, polygon, true)) return 0;
    let d = Infinity;
    for (const ring of polygon) {
        const a = ring[0], b = ring[ring.length - 1];
        if (a !== b) d = Math.min(d, r.toLine(p, [b, a]));
        d = Math.min(d, r.toLine(p, ring));
    }
    return d;
}
function lineToPolygon(line: Ring, polygon: Ring[], r: Ruler) {
    const b = box();
    for (const ring of polygon) for (const p of ring) grow(b, p);
    for (const p of line) if (p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3] && inPolygon(p, polygon, true)) return 0;
    return linesToLines([line], false, polygon, true, r);
}
const someIn = (a: Ring[], b: Ring[]) => a.some(ring => ring.some(p => inPolygon(p, b, true)));
function polygonToPolygon(a: Ring[], b: Ring[], r: Ruler) {
    const ba = box(), bb = box();
    for (const ring of a) for (const p of ring) grow(ba, p);
    for (const ring of b) for (const p of ring) grow(bb, p);
    if (boxInBox(ba, bb) ? someIn(a, b) : someIn(b, a)) return 0;
    return linesToLines(a, true, b, true, r);
}

type Simple = {type: 'Point'; c: Ring} | {type: 'LineString'; c: Ring} | {type: 'Polygon'; c: Ring[]};
/** The geometries of the GeoJSON of `distance`, each multi-geometry split into its parts. */
function simpleOf(g: any): Simple[] {
    const one = (x: any): Simple[] => {
        const c = x?.coordinates;
        if (!Array.isArray(c)) return [];
        switch (x.type) {
            case 'Point': return [{type: 'Point', c: [c as P]}];
            case 'MultiPoint': return c.map((p: P) => ({type: 'Point', c: [p]}));
            case 'LineString': return [{type: 'LineString', c}];
            case 'MultiLineString': return c.map((l: Ring) => ({type: 'LineString', c: l}));
            case 'Polygon': return [{type: 'Polygon', c}];
            case 'MultiPolygon': return c.map((p: Ring[]) => ({type: 'Polygon', c: p}));
        }
        return [];
    };
    if (g?.type === 'FeatureCollection') return (g.features ?? []).flatMap((f: any) => one(f?.geometry));
    return one(g?.type === 'Feature' ? g.geometry : g);
}

const area = (r: Ring) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[i][1] + r[j][1]); return s; };
/** Rings into polygons: a ring of the winding of the first one starts a polygon, and the others are its holes. */
function classify(list: Ring[]): Ring[][] {
    if (list.length <= 1) return [list];
    const out: Ring[][] = [];
    let poly: Ring[] | undefined, ccw: boolean | undefined;
    for (const r of list) {
        const a = area(r);
        if (a === 0) continue;
        ccw ??= a < 0;
        if (ccw === a < 0) { if (poly) out.push(poly); poly = [r]; } else poly?.push(r);
    }
    if (poly) out.push(poly);
    return out;
}

const simpleCache = new WeakMap<object, Simple[]>();
/** `["distance", geojson]`: the shortest distance in meters between the feature and the geometry, or NaN. */
export function distance(g: unknown, f: GeoFeature | null, tile: TileId | undefined): number {
    if (!f || !tile || !f.type || typeof g !== 'object' || !g) return NaN;
    let geoms = simpleCache.get(g);
    if (!geoms) simpleCache.set(g, geoms = simpleOf(g));
    const raw = rings(f);
    if (!raw.length || !raw[0].length) return NaN;
    const ll = (r: Ring) => r.map(([x, y]) => toLngLat(x, y, tile));
    let d = Infinity;
    if (f.type === 3) {
        const polygons = classify(raw).map(poly => poly.map(ll));
        if (!polygons.length || !polygons[0].length) return NaN;
        const r = new Ruler(polygons[0][0][0][1]);
        for (const s of geoms) for (const poly of polygons) {
            d = Math.min(d, s.type === 'Polygon' ? polygonToPolygon(poly, s.c, r) : s.type === 'LineString' ? lineToPolygon(s.c, poly, r) : pointToPolygon(s.c[0], poly, r));
            if (d === 0) return 0;
        }
        return d;
    }
    if (f.type === 2) {
        // Each line of a multi-line feature on its own: the end of one does not join the start of the next.
        const lines = raw.map(ll), r = new Ruler(lines[0][0][1]);
        for (const s of geoms) for (const l of lines) {
            d = Math.min(d, s.type === 'Point' ? pointsToLine(s.c, l, r) : s.type === 'LineString' ? lineToLine(l, s.c, r) : lineToPolygon(l, s.c, r));
            if (d === 0) return 0;
        }
        return d;
    }
    const pts = raw.flat().map(([x, y]) => toLngLat(x, y, tile)), r = new Ruler(pts[0][1]);
    for (const s of geoms) {
        if (s.type === 'Point') d = Math.min(d, pointsToPoints(pts, s.c, r));
        else if (s.type === 'LineString') d = Math.min(d, pointsToLine(pts, s.c, r));
        else for (const p of pts) d = Math.min(d, pointToPolygon(p, s.c, r));
        if (d === 0) return 0;
    }
    return d;
}
