import {checkImage, MAX_TILE_PIXELS} from './bounds.ts';
import {decodePixels, type ImageDecoder} from './exact-pixels.ts';
import {EXTENT} from '../geo/geo.ts';
import {warnOnce} from '../style/expr.ts';
import {decodeElevation, type DemEncoding} from './elevation.ts';
import {fetchTile, type TileFetchState} from './tile-fetch.ts';
import type {TileLayers} from './tile.ts';
import {trim} from './tiles.ts';
import {tileURL, type SourceInfo} from '../style/style.ts';

/**
 * Contour lines computed from elevation tiles, in the tile workers. A `contour` source names a `raster-dem` source
 * and says which intervals to draw at which zooms; its tiles then behave like any vector tiles, with one line
 * layer whose features carry the elevation and how "major" the line is. Modeled on maplibre-contour.
 */
export interface ContourConfig {
    /** Tile URL template, encoding, size and deepest zoom of the elevation source the contours are derived from. */
    tiles: string[]; /** The rows are counted from the south (`scheme: 'tms'`). */ tms?: boolean; encoding: DemEncoding; demMaxzoom: number; demMinzoom: number;
    /** Intervals by zoom: `{9: [200, 1000], 12: [50, 200]}` draws 200 (minor) and 1000 (major) from zoom 9, and so on. */
    thresholds: Record<string, number[]>;
    /** Elevation is multiplied by this first; 3.28084 turns meters into feet. */
    multiplier: number;
    /** Use elevation tiles this many levels shallower than the contour tile: fewer downloads, smoother lines. */
    overzoom: number;
    contourLayer: string; elevationKey: string; levelKey: string;
}
export interface DEM { width: number; height: number; data: Float32Array }
export type DEMLoader = (url: string) => Promise<DEM | null>;

/**
 * Decodes an elevation tile image into meters, with `decode` if given (the server renderer passes its own decoders)
 * and otherwise the browser's.
 */
export async function decodeDEM(bytes: Uint8Array | ImageBitmap, encoding: DemEncoding, decode?: ImageDecoder, url = ''): Promise<DEM> {
    const px = await decodePixels(bytes, decode);
    checkImage(px.width, px.height, MAX_TILE_PIXELS, 'tile', url);
    const data = new Float32Array(px.width * px.height);
    for (let i = 0; i < data.length; i++) data[i] = decodeElevation(px.data, i * 4, encoding);
    return {width: px.width, height: px.height, data};
}

/** The intervals in force at a zoom: those of the nearest zoom at or below it. */
export function thresholdsAt(thresholds: Record<string, number[]>, z: number): number[] | null {
    let best = -1;
    for (const key of Object.keys(thresholds)) { const k = +key; if (k <= z && k > best) best = k; }
    return best < 0 ? null : thresholds[best];
}

/**
 * Marching squares over a grid of `n` x `n` heights. Returns, per contour value, the polylines it forms in grid
 * coordinates (flat x, y pairs). Crossing points are identified by the grid edge they lie on, so the pieces from
 * neighboring cells join exactly.
 */
export function isolines(v: Float32Array, n: number, interval: number): Map<number, number[][]> {
    // Per level: segments as [edgeA, ax, ay, edgeB, bx, by].
    const segments = new Map<number, number[]>();
    for (let y = 0; y < n - 1; y++) {
        for (let x = 0; x < n - 1; x++) {
            const tl = v[y * n + x], tr = v[y * n + x + 1], bl = v[(y + 1) * n + x], br = v[(y + 1) * n + x + 1];
            const lo = Math.min(tl, tr, bl, br), hi = Math.max(tl, tr, bl, br);
            if (!(hi > lo)) continue; // flat, or missing data
            for (let L = Math.ceil(lo / interval) * interval; L <= hi; L += interval) {
                const c = (tl >= L ? 8 : 0) | (tr >= L ? 4 : 0) | (br >= L ? 2 : 0) | (bl >= L ? 1 : 0);
                if (c === 0 || c === 15) continue;
                const top = y * n + x, left = top, eTop = top * 2, eLeft = left * 2 + 1, eBottom = ((y + 1) * n + x) * 2, eRight = (y * n + x + 1) * 2 + 1;
                // Where the level crosses each edge of the cell.
                const T = [eTop, x + (L - tl) / (tr - tl), y], R = [eRight, x + 1, y + (L - tr) / (br - tr)];
                const B = [eBottom, x + (L - bl) / (br - bl), y + 1], Lf = [eLeft, x, y + (L - tl) / (bl - tl)];
                let list = segments.get(L);
                if (!list) segments.set(L, list = []);
                const seg = (a: number[], b: number[]) => list!.push(a[0], a[1], a[2], b[0], b[1], b[2]);
                switch (c) {
                    case 1: case 14: seg(Lf, B); break;
                    case 2: case 13: seg(B, R); break;
                    case 3: case 12: seg(Lf, R); break;
                    case 4: case 11: seg(T, R); break;
                    case 6: case 9: seg(T, B); break;
                    case 7: case 8: seg(Lf, T); break;
                    // Saddles: the cell's average decides which pair of corners is connected.
                    case 5: if ((tl + tr + bl + br) / 4 >= L) { seg(Lf, T); seg(B, R); } else { seg(Lf, B); seg(T, R); } break;
                    case 10: if ((tl + tr + bl + br) / 4 >= L) { seg(Lf, B); seg(T, R); } else { seg(Lf, T); seg(B, R); } break;
                }
            }
        }
    }
    const out = new Map<number, number[][]>();
    for (const [level, s] of segments) {
        // Each crossing point touches at most two segments; follow them end to end.
        const at = new Map<number, number[]>(), count = s.length / 6, used = new Uint8Array(count);
        for (let i = 0; i < count; i++) for (const e of [s[i * 6], s[i * 6 + 3]]) { const l = at.get(e); if (l) l.push(i); else at.set(e, [i]); }
        const lines: number[][] = [];
        const walk = (start: number, fromEdge: number) => {
            const line: number[] = [];
            let i = start, edge = fromEdge;
            for (;;) {
                used[i] = 1;
                const forward = s[i * 6] === edge, a = forward ? i * 6 : i * 6 + 3, b = forward ? i * 6 + 3 : i * 6;
                if (!line.length) line.push(s[a + 1], s[a + 2]);
                line.push(s[b + 1], s[b + 2]);
                edge = s[b];
                const next = at.get(edge)!.find(j => !used[j]);
                if (next === undefined) break;
                i = next;
            }
            return line;
        };
        // Open lines first (they start on an edge only one segment touches), then closed rings.
        for (let i = 0; i < count; i++) {
            if (used[i]) continue;
            for (const e of [s[i * 6], s[i * 6 + 3]]) if (!used[i] && at.get(e)!.length === 1) lines.push(walk(i, e));
        }
        for (let i = 0; i < count; i++) if (!used[i]) lines.push(walk(i, s[i * 6]));
        out.set(level, lines);
    }
    return out;
}

/**
 * The most times that the levels of one tile may cross the cells of its grid (#2047), which bounds the time and the memory
 * of `isolines` (about 100 MB at the limit). A synthetic z12 tile of mountains with a mean slope of 35° and lines every
 * 10 m crosses about 160,000 times; each lower zoom doubles that. The synthetic tile of test/unit/contour-bounds.test.ts,
 * read with the wrong `encoding` (terrarium as mapbox), crosses about 8.8 million times at 10 m, and its lines filled the memory.
 */
export const MAX_CROSSINGS = 1_000_000;

/** How many times the levels cross the cells of a grid of `n` x `n` heights: the work and memory of `isolines`. */
export function crossings(v: Float32Array, n: number, interval: number): number {
    let count = 0;
    for (let y = 0; y < n - 1; y++) {
        for (let x = 0; x < n - 1; x++) {
            const tl = v[y * n + x], tr = v[y * n + x + 1], bl = v[(y + 1) * n + x], br = v[(y + 1) * n + x + 1];
            const lo = Math.min(tl, tr, bl, br), hi = Math.max(tl, tr, bl, br);
            if (hi > lo) count += Math.floor(hi / interval) - Math.ceil(lo / interval) + 1;
        }
    }
    return count;
}

/** The sum of four heights by their weights. A height that no tile gives (NaN) does not count, and the others take its weight. */
function mix(a: number, b: number, c: number, d: number, wa: number, wb: number, wc: number, wd: number): number {
    const sum = a * wa + b * wb + c * wc + d * wd;
    if (sum === sum) return sum;
    let known = 0, weight = 0;
    for (const [h, w] of [[a, wa], [b, wb], [c, wc], [d, wd]] as const) if (h === h) { known += h * w; weight += w; }
    return known / weight;
}

/**
 * The heights at the corners of a grid of `G` x `G` cells over the square of `size` pixels at (`x0`, `y0`) of the elevation
 * data, by a uniform cubic B-spline. Unlike an interpolation in straight lines, it has no corner at the pixels of the data,
 * which make the lines of a steep slope zigzag (#5651). It lowers a sharp peak a little. The rows come first, then the columns.
 */
export function smoothHeights(pixel: (x: number, y: number) => number, x0: number, y0: number, size: number, G: number): Float32Array {
    const n = G + 1, firstRow = Math.floor(y0 - 0.5) - 1, rows = Math.floor(y0 + size - 0.5) + 3 - firstRow, across = new Float32Array(rows * n), heights = new Float32Array(n * n);
    // For the corner `i`: the first of the four pixels that count, and their weights.
    const at = (i: number, from: number) => {
        const f = from + i * size / G - 0.5, p = Math.floor(f), t = f - p, u = 1 - t;
        return [p - 1, u * u * u / 6, (4 - 6 * t * t + 3 * t * t * t) / 6, (4 - 6 * u * u + 3 * u * u * u) / 6, t * t * t / 6];
    };
    for (let i = 0; i < n; i++) {
        const [x, a, b, c, d] = at(i, x0);
        for (let r = 0; r < rows; r++) { const y = firstRow + r; across[r * n + i] = mix(pixel(x, y), pixel(x + 1, y), pixel(x + 2, y), pixel(x + 3, y), a, b, c, d); }
    }
    for (let j = 0; j < n; j++) {
        const [y, a, b, c, d] = at(j, y0), o = (y - firstRow) * n;
        for (let i = 0; i < n; i++) heights[j * n + i] = mix(across[o + i], across[o + n + i], across[o + 2 * n + i], across[o + 3 * n + i], a, b, c, d);
    }
    return heights;
}

/** The height of a tile at (`u`, `v`), in parts of its width and height, between its pixel centers. */
function resampled({width, height, data}: DEM, u: number, v: number): number {
    const x = Math.max(0, Math.min(width - 1, u * width - 0.5)), y = Math.max(0, Math.min(height - 1, v * height - 0.5));
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, r = Math.min(width - 1, i + 1), s = Math.min(height - 1, j + 1);
    return (data[j * width + i] * (1 - a) + data[j * width + r] * a) * (1 - b) + (data[s * width + i] * (1 - a) + data[s * width + r] * a) * b;
}

type Grid = {heights: Float32Array; G: number} | null;
/**
 * Where elevation tiles of different widths meet, two contour tiles can have grids of different sizes and heights. Each
 * point of an edge of `heights` takes the height of the contour tile to its east or south (itself on the left and top),
 * at the points that both grids have, and a straight line between them.
 */
async function meet(heights: Float32Array, G: number, P: number, x: number, y: number, widths: Map<string, number>, grid: (x: number, y: number) => Promise<Grid>, cells: (width: number) => number, k: number, rows: number) {
    const own = {heights: heights.slice(), G};
    // (A neighbor whose own request fails leaves the heights as they are.)
    const [east, south, corner] = await Promise.all([[1, 0], [0, 1], [1, 1]].map(([dx, dy]) => y + dy < rows ? grid(x + dx, y + dy).catch(() => null) : null));
    const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a, first = (g: Grid) => g ? g.heights[0] : NaN, n = G + 1;
    /** One edge: its `from`th point of the grid and each `step`th after it, with the heights of `owner` along its `stride`. */
    const edge = (from: number, step: number, owner: Grid, stride: (g: number) => number, width: number | undefined, end: number) => {
        if (!owner) return;
        // (Past the last row of the world no tile gives the end, and the last point of the owner does.)
        const e = gcd(G, cells(width ?? P)), at = (m: number) => m < e || end !== end ? owner.heights[stride(owner.G) * (m * owner.G / e)] : end;
        for (let i = 0; i <= G; i++) {
            const t = i * e / G, m = Math.floor(t), h = t === m ? at(m) : at(m) + (at(m + 1) - at(m)) * (t - m);
            if (h === h) heights[from + i * step] = h;
        }
    };
    const ox = (v: number) => v - Math.floor(v / 2 ** k) * 2 ** k;
    const beside = (dx: number, dy: number) => widths.get(`${dx},${dy}`);
    const left = ox(x) === 0 ? beside(-1, 0) : undefined, right = ox(x) === 2 ** k - 1 ? beside(1, 0) : undefined;
    const up = ox(y) === 0 ? beside(0, -1) : undefined, down = ox(y) === 2 ** k - 1 ? beside(0, 1) : undefined;
    edge(0, 1, own, () => 1, up, first(east));
    edge(0, n, own, g => g + 1, left, first(south));
    edge(G, n, east, g => g + 1, right, first(corner));
    edge(G * n, 1, south, () => 1, down, first(corner));
}

/** The line without the points that are less than one cell from the point before. The ends stay: the lines of two tiles meet there. */
function thin(line: number[]): number[] {
    const out = line.slice(0, 2), end = line.length - 2;
    for (let i = 2; i < end; i += 2) if (Math.min(Math.hypot(line[i] - out[out.length - 2], line[i + 1] - out[out.length - 1]), Math.hypot(line[i] - line[end], line[i + 1] - line[end + 1])) >= 1) out.push(line[i], line[i + 1]);
    out.push(line[end], line[end + 1]);
    return out;
}

/**
 * Builds one contour tile of the source named `source`. `loadDEM` fetches and decodes (and should cache) elevation tiles
 * by URL.
 *
 * Where the source has no tile at the zoom that the lines need, the nearest tile above it gives the heights, at most 10
 * levels above, as for the hillshade of the source (`frame` in engine.ts). Each pixel has one height, whichever contour
 * tile reads it, so that the lines of two tiles meet: `pixels` reads one zoom of the source and fills the tiles that are
 * missing there with a curve through the pixels of the zoom below. A tile next to a missing one goes over to those same
 * heights near their edge, so that the lines have no step there (#5652).
 *
 * Each elevation tile has its own width. A tile reads its neighbors at its own width, and a missing tile has the width of the
 * tile that stands in for it. Where two widths meet, the lines still do: each point of an edge takes the height of the contour
 * tile to its east or south, and both use only the points that the grids of both have.
 */
export async function contourTile(cfg: ContourConfig, z: number, x: number, y: number, loadDEM: DEMLoader, source = ''): Promise<TileLayers> {
    const levels = thresholdsAt(cfg.thresholds, z);
    if (!levels?.length) return {};
    const interval = levels[0];
    if (!(interval > 0)) { warnOnce(`E2047 The contour source "${source}" has the interval ${interval} in "thresholds", so it draws no lines at the zooms of that interval. Give intervals greater than 0.`); return {}; }
    const dz = Math.max(cfg.demMinzoom, Math.min(cfg.demMaxzoom, z - cfg.overzoom)), k = z - dz;
    if (k < 0) return {};
    const src = {tiles: cfg.tiles, tms: cfg.tms} as SourceInfo;
    // (Each tile is asked for once, also where the world repeats or the response has expired already.)
    const asked = new Map<string, Promise<DEM | null>>();
    const load = (l: number, tx: number, ty: number) => {
        const n = 2 ** l, u = tileURL(src, l, ((tx % n) + n) % n, ty);
        let t = asked.get(u);
        if (!t) asked.set(u, t = loadDEM(u));
        return t;
    };
    const lowest = Math.max(cfg.demMinzoom, dz - 10);
    // Past the deepest zoom of the data, the lines are curves between its pixels (`smoothHeights`), which reads one pixel more on each side.
    const smooth = z - cfg.overzoom > cfg.demMaxzoom, M = smooth ? 2 : 1;
    // A grid of at most 256 cells a side; small source areas (deep overzoom) are interpolated up to at least 64. A smooth line has
    // up to four cells for each pixel of the data.
    const cells = (width: number) => Math.min(256, Math.max(64, Math.round(smooth ? width / 2 ** k * 4 : width / 2 ** k)));
    /** The elevation tile that gives the heights of the tile (`tx`, `ty`) of the zoom `dz`, or null. */
    const standIn = async (tx: number, ty: number): Promise<DEM | null> => {
        for (let l = dz; l >= lowest; l--) { const t = await load(l, Math.floor(tx / 2 ** (dz - l)), Math.floor(ty / 2 ** (dz - l))); if (t) return t; }
        return null;
    };
    /**
     * The heights of `N` x `N` pixels of the zoom `l`, from the pixel (`px`, `py`) of a world of tiles `P` pixels wide: NaN where
     * no tile gives one. With `own`, the column and row of a tile of this zoom, its edge pixels stand in there.
     */
    const pixels = async (found: number, P: number, l: number, px: number, py: number, N: number, own?: [number, number]): Promise<Float32Array> => {
        const out = new Float32Array(N * N).fill(NaN), tiles: Promise<{x: number; y: number; t?: DEM | null}>[] = [];
        // (`smoothHeights` at the centers of these pixels, which are half as wide as those of the zoom below.)
        const above = async () => {
            const ax = Math.floor(px / 2) - 2, ay = Math.floor(py / 2) - 2, n = Math.floor(N / 2) + 5, h = await pixels(found, P, l - 1, ax, ay, n);
            return smoothHeights((x, y) => h[(y - ay) * n + x - ax], (px + 0.5) / 2, (py + 0.5) / 2, (N - 1) / 2, N - 1);
        };
        // (Known to be needed: it does not wait for the tiles of this zoom.)
        const early = l > found ? above() : undefined;
        for (let y = Math.max(0, Math.floor(py / P)); y < 2 ** l && y * P < py + N; y++) for (let x = Math.floor(px / P); x * P < px + N; x++) tiles.push(load(l, x, y).then(t => ({x: x * P, y: y * P, t}), () => ({x: x * P, y: y * P})));
        const have = await Promise.all(tiles), gone = have.filter(c => c.t === null), low = gone.length && l > lowest ? await (early ?? above()) : undefined;
        // How far from a missing tile the change to its heights begins, in pixels. A contour tile that does not reach the edge of
        // its elevation tile is farther away than this, so it needs no tile more to know of it.
        const W = Math.max(0, Math.min(P / 16, P / 2 ** (z - l) - 6));
        for (const c of have) if (c.t !== undefined) for (let y = Math.max(py, c.y); y < Math.min(py + N, c.y + P); y++) for (let x = Math.max(px, c.x); x < Math.min(px + N, c.x + P); x++) {
            const i = (y - py) * N + x - px, h = low ? low[i] : NaN;
            let v = !c.t ? h : c.t.width === P ? c.t.data[(y - c.y) * P + x - c.x] : resampled(c.t, (x - c.x + 0.5) / P, (y - c.y + 0.5) / P);
            if (c.t && h === h) {
                let d = 1;
                for (const g of gone) d = Math.min(d, Math.hypot(Math.max(g.x - x - 0.5, x + 0.5 - g.x - P, 0), Math.max(g.y - y - 0.5, y + 0.5 - g.y - P, 0)) / W);
                v = h + (v - h) * d * d * (3 - 2 * d);
            }
            out[i] = v;
        }
        if (own) {
            // A tile whose request failed, or a row past the first or last row of the world: the edge pixels of this tile
            // stand in. (Next to a missing tile, such a row has no heights, so that two contour tiles read the same there.)
            const within = (v: number, o: number) => Math.max(o * P, Math.min((o + 1) * P - 1, v));
            const standsIn = (x: number, y: number) => { out[(y - py) * N + x - px] = out[(within(y, own[1]) - py) * N + within(x, own[0]) - px]; };
            for (const c of have) if (c.t === undefined) for (let y = Math.max(py, c.y); y < Math.min(py + N, c.y + P); y++) for (let x = Math.max(px, c.x); x < Math.min(px + N, c.x + P); x++) standsIn(x, y);
            if (!gone.length) for (let y = py; y < py + N; y++) if (y < 0 || y >= 2 ** l * P) for (let x = px; x < px + N; x++) standsIn(x, y);
        }
        return out;
    };
    /** The heights at the corners of the cells of the contour tile (`x`, `y`), or null where no tile gives them. */
    const grid = async (x: number, y: number) => {
        const tx = Math.floor(x / 2 ** k), ty = Math.floor(y / 2 ** k);
        let centre: DEM | null, at = dz;
        // (A request that fails is not a missing tile: it fails this tile, which the map requests again.)
        while (!(centre = await load(at, Math.floor(tx / 2 ** (dz - at)), Math.floor(ty / 2 ** (dz - at))))) if (--at < lowest) return null;
        const P = centre.width, S = P / 2 ** k, X0 = (x - tx * 2 ** k) * S, Y0 = (y - ty * 2 ** k) * S;
        // (Lines must meet across tile edges, so the pixels past the edge of this tile count too, from the neighboring elevation tile where they are in one.)
        const N = Math.ceil(S) + 2 * M, left = Math.floor(X0 - 0.5) - M + 1, top = Math.floor(Y0 - 0.5) - M + 1, data = await pixels(at, P, dz, tx * P + left, ty * P + top, N, [tx, ty]);
        const pixel = (px: number, py: number) => data[(py - top) * N + px - left];
        const G = cells(P), n = G + 1, heights = smooth ? smoothHeights(pixel, X0, Y0, S, G) : new Float32Array(n * n);
        if (smooth) for (let i = 0; i < heights.length; i++) heights[i] *= cfg.multiplier;
        else for (let j = 0; j < n; j++) {
            for (let i = 0; i < n; i++) {
                const fx = X0 + i * S / G - 0.5, fy = Y0 + j * S / G - 0.5, px = Math.floor(fx), py = Math.floor(fy), ax = fx - px, ay = fy - py;
                heights[j * n + i] = mix(pixel(px, py), pixel(px + 1, py), pixel(px, py + 1), pixel(px + 1, py + 1), (1 - ax) * (1 - ay), ax * (1 - ay), (1 - ax) * ay, ax * ay) * cfg.multiplier;
            }
        }
        return {heights, G, P};
    };
    const own = await grid(x, y);
    if (!own) return {};
    const {heights, G, P} = own, n = G + 1;
    // The widths of the elevation tiles that this contour tile reaches, by their place beside its own.
    const widths = new Map<string, number>(), side = (v: number) => { const o = v - Math.floor(v / 2 ** k) * 2 ** k; return [o === 0 ? -1 : 0, 0, o === 2 ** k - 1 ? 1 : 0]; };
    await Promise.all(side(y).flatMap(oy => side(x).map(async ox => {
        const ty = Math.floor(y / 2 ** k) + oy;
        if ((!ox && !oy) || ty < 0 || ty >= 2 ** dz) return;
        const t = await standIn(Math.floor(x / 2 ** k) + ox, ty).catch(() => null);
        if (t) widths.set(`${ox},${oy}`, t.width);
    })));
    if ([...widths.values()].some(w => w !== P)) await meet(heights, G, P, x, y, widths, grid, cells, k, 2 ** z);
    const features: TileLayers[string]['features'] = [], scale = EXTENT / G;
    if (!(crossings(heights, n, interval) <= MAX_CROSSINGS)) {
        warnOnce(`E12047 The contour source "${source}" has a tile whose lines cross the cells of its grid more than ${MAX_CROSSINGS} times, so that tile has no lines. Check the "encoding" of the raster-dem source ("mapbox" or "terrarium") and the intervals of "thresholds".`);
        return {};
    }
    for (const [ele, lines] of isolines(heights, n, interval)) {
        // How "major" the line is: the last interval in the list that its elevation is a multiple of.
        let level = 0;
        for (let i = 1; i < levels.length; i++) if (Math.abs(ele / levels[i] - Math.round(ele / levels[i])) < 1e-6) level = i;
        const properties = {[cfg.elevationKey]: ele, [cfg.levelKey]: level};
        for (let line of lines) {
            if (line.length < 4) continue;
            // (A smooth line has pieces of nearly no length. Their directions are those of the rounding, and `text-max-angle` would refuse a label there.)
            if (smooth) line = thin(line);
            if (line.length === 4 && line[0] === line[2] && line[1] === line[3]) continue; // (a ring smaller than a cell)
            features.push({type: 2, properties, geometry(extent, coords, ringEnds) {
                const m = scale * extent / EXTENT;
                for (let i = 0; i < line.length; i++) coords.push(Math.round(line[i] * m));
                ringEnds.push(coords.length / 2);
                return 1;
            }});
        }
    }
    return features.length ? {[cfg.contourLayer]: {features}} : {};
}

/** A decoded elevation tile that a tile builder keeps, with the time at which its response expires. */
export interface KeptDEM { dem: Promise<DEM | null>; expires?: number; bytes?: number }
/**
 * Elevation tiles are shared between neighboring contour tiles, so decoded ones are kept for a while. An expired one
 * is fetched again, and `seen` gets the time at which each tile that it gives expires (#2053).
 */
export function loadDEM(this: any, url: string, encoding: DemEncoding, seen: (expires?: number) => void, source = ''): Promise<DEM | null> {
    let e: KeptDEM | undefined = this.dems.get(url);
    if (!e || e.expires! <= Date.now()) {
        const st: TileFetchState = {}, get = (fetchFn?: typeof fetch) => fetchTile(url, fetchFn, undefined, st, true, undefined, this.pm).then(bytes => (entry.expires = st.expires, bytes ? this.decoder().then((d?: ImageDecoder) => decodeDEM(bytes, encoding, d, url)) : null));
        // (A tile that the server does not have is requested by one tile worker: `Hub` in tiles.ts tells the others, which wait
        // for the status of its answer. They request a tile that exists too, and get it from the cache of the browser.)
        const key = source + '|' + url, tell = (missing?: boolean) => this.post(key, missing ? new Uint8Array(0) : null);
        const entry: KeptDEM = {dem: !this.share || !url.startsWith('http') ? get(this.fetchFn) : this.share(key).then((known: Uint8Array | null) => known ? null
            : get((u, o) => this.fetchFn(u, o).then((r: Response) => (tell(r.status === 404), r), (err: Error) => { tell(); throw err; })))};
        e = entry;
        this.dems.delete(url);
        this.dems.set(url, e);
        e.dem.catch(() => this.dems.get(url) === entry && this.dems.delete(url));
        // (By their size once they have come: a tile of 512 pixels takes 1 MB, and one tile of contour lines needs 9 of them, #5510.)
        // (An address without a tile takes nearly no memory, so it has a limit of its own: the tiles do not push it out, and it is not requested again.)
        entry.dem.then(d => {
            entry.bytes = d?.data.byteLength;
            for (const most of [40, 1000]) {
                const some = new Map([...this.dems as Map<string, KeptDEM>].filter(([, e]) => !e.bytes === most > 40)), all = [...some.keys()];
                trim(some, e => e.bytes ?? 0, most);
                for (const u of all) if (!some.has(u)) this.dems.delete(u);
            }
        }, () => {});
    } else { // (The tiles that were used last stay: a tile that stands in for many missing ones is not fetched again for each.)
        this.dems.delete(url);
        this.dems.set(url, e);
    }
    const got = e;
    return got.dem.then(d => (seen(got.expires), d));
}
/** A contour tile expires when the first of its elevation tiles does. */
export async function contourURL(this: any, url: string): Promise<{layers: TileLayers; expires?: number}> {
    const m = /^contour:\/\/(.*)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)!, cfg: ContourConfig | undefined = this.contours.get(m[1]);
    if (!cfg) return {layers: {}};
    let expires: number | undefined;
    const layers = await contourTile(cfg, +m[2], +m[3], +m[4], u => loadDEM.call(this, u, cfg.encoding, x => { if (x && !(expires! <= x)) expires = x; }, m[1]), m[1]);
    return {layers, expires};
}
