// The standalone queries of tile data (#4435): `querySource` reads the features of a vector source, and `queryElevation`
// the heights of a `raster-dem` source, with no map, canvas or style. They run in a page, a worker and Node. The main
// entry loads this file on demand (src/page/tile-query-load.ts), and it is an entry of the shared build, so that a page
// with a map reuses the map's chunks and its `addProtocol` registry. It imports the chunk `map`, so a page that queries
// with no map downloads that chunk too (the owner's decision on #4440: no chunk of its own for the shared files). See
// docs/reference/exports.md (querySource, queryElevation).
import {absolute as joinURL, resolveStyle, tileURL, type SourceInfo} from './style/resolve.ts';
import {fetchTile, PM_PREFIX, type TileFetchState} from './tiles/tile-fetch.ts';
import type {ArchiveRequests} from './tiles/pmtiles-shared.ts';
import {isPmtiles} from './style/pmtiles-url.ts';
import {queryTile} from './tiles/query.ts';
import {decodeVectorTile} from './tiles/mvt.ts';
import {sampleElevation} from './tiles/elevation.ts';
import {decodePixels, type ImageDecoder, type Pixels} from './tiles/exact-pixels.ts';
import {MAX_TILE_PIXELS, checkEncoded} from './tiles/bounds.ts';
import {withTimeout} from './tiles/requests.ts';
import {protocols, toBytes} from './page/protocols.ts';
import type {RequestAnswer} from './tiles/requests.ts';
import type {ResourceType} from './compat/compat-types.ts';
import {EXTENT, mercX, mercY} from './geo/geo.ts';
import type {TileLayers} from './tiles/tile.ts';
import type {FilterSpecification} from './compat/compat-types.ts';
import type {RequestTransform} from './page/map.ts';
import type {GeoJSONGeometry, Position} from './page/host.ts';

/** A source as in the description (`MapDescription`): the fields of a `vector` or `raster-dem` source of a style. `type` can be left out. */
export interface TileSourceInput {
    type?: 'vector' | 'raster-dem';
    /** A TileJSON URL, or a PMTiles archive (`pmtiles://…` or a URL that ends in `.pmtiles`). */
    url?: string;
    tiles?: string[];
    minzoom?: number;
    maxzoom?: number;
    scheme?: 'xyz' | 'tms';
    /** Vector: `'mvt'` (default) or `'mlt'`. Raster-dem: `'mapbox'` (default), `'terrarium'` or `'custom'`. */
    encoding?: 'mvt' | 'mlt' | 'mapbox' | 'terrarium' | 'custom';
    redFactor?: number; greenFactor?: number; blueFactor?: number; baseShift?: number;
    promoteId?: string | Record<string, string>;
    attribution?: string;
    tileSize?: number;
}

/** The request options of `querySource` and `queryElevation`. */
export interface TileRequestOptions {
    /** Aborts the call: the promise rejects with the reason of the signal, and the open requests stop. */
    signal?: AbortSignal;
    /** As `transformRequest` of the description. The resource type is `'Source'` for the TileJSON and `'Tile'` for a tile. */
    transformRequest?: RequestTransform;
    /** The function that makes the requests. @default globalThis.fetch */
    fetch?: typeof fetch;
    /** The time in ms of one request, with its body. `0` sets no limit. @default 10000 */
    requestTimeout?: number;
    /** The time in ms of the whole call. `0` sets no limit. @default 30000 */
    timeout?: number;
    /** The host names that the call may request (without a scheme or a port). Without it, every host. */
    allowHosts?: string[];
    /** The most tiles that one call loads. `0` sets no limit. @default 64 for `querySource`, 256 for `queryElevation` */
    maxTiles?: number;
}

/** A place of `querySource`: a tile `{z, x, y}`, a rectangle `[west, south, east, north]` in degrees, or a position `[lng, lat]`. */
export type SourcePlace = {z: number; x: number; y: number} | readonly [number, number, number, number] | readonly [number, number];

/** The options of `querySource`. */
export interface StandaloneSourceOptions extends TileRequestOptions {
    /** The layers of the vector tiles to read. Without it, every layer. */
    sourceLayers?: string[];
    /** A filter expression that each feature must pass. */
    filter?: FilterSpecification;
    /** The zoom of the tiles for a rectangle or a position, rounded down and clamped to the source. @default the source's `maxzoom` */
    zoom?: number;
    /** At a position: the distance in meters within which a feature is found. @default 10 */
    radius?: number;
    /** Gives each feature its geometry, and one feature for each tile that has a piece of it. @default false */
    geometry?: boolean;
}

/** A feature that `querySource` returns: a GeoJSON feature with the layer of the vector tile and the tile that it came from. */
export interface SourceFeature {
    /** Always `'Feature'`. */
    type: 'Feature';
    /** The id of the feature in the tile, or the property that `promoteId` of the source names. */
    id?: number | string;
    /** The part of the feature in its tile, in longitude and latitude, or `null` without `geometry: true`. */
    geometry: Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}> | null;
    /** The properties of the feature. */
    properties: Record<string, unknown>;
    /** The layer of the vector tile. */
    sourceLayer: string;
    /** The tile that the feature came from: the tile of the call, or the tile of the rectangle or the position that has the feature. */
    tile: {z: number; x: number; y: number};
}

/** What both functions add to a result: the attribution of the source, and the failures of single tiles. */
export interface TileQueryInfo {
    /** The attribution texts of the source (from the source and its TileJSON or PMTiles archive), each once; empty when it names none. A page or a server that shows the result shows this attribution. */
    attribution: string[];
    /** The failures of single tiles. Their features are missing, and their heights are `null`. */
    errors: Error[];
}

/** The result of `querySource`: the features, with `attribution` and `errors`. */
export type SourceFeatures = SourceFeature[] & TileQueryInfo;

/** The options of `queryElevation`. */
export interface ElevationOptions extends TileRequestOptions {
    /** The zoom of the DEM tiles, rounded down and clamped to the source. @default the source's `maxzoom` */
    zoom?: number;
    /** Decodes a tile image that is not PNG or lossless WebP where there is no browser to decode it (Node, a worker without `OffscreenCanvas`). */
    decodeImage?: ImageDecoder;
    /** The most samples of one call. `0` sets no limit. @default 100000 */
    maxSamples?: number;
}

/** The options of `queryElevation` for a `LineString`. */
export interface ProfileOptions extends ElevationOptions {
    /** The largest distance in meters between two samples. Without it, only the vertices are sampled. */
    spacing?: number;
}

/** The result of `queryElevation` at one position: the height in meters (`null` where the tile has no data), with `attribution` and `errors`. */
export interface Elevation extends TileQueryInfo {
    /** The height in meters, or `null` where the tile has no data or failed. */
    height: number | null;
}

/** The heights at a list of positions, in meters (`null` where the tile has no data), with `attribution` and `errors`. */
export type Elevations = (number | null)[] & TileQueryInfo;

/** The result of `queryElevation` for a `LineString`. */
export interface ElevationProfile extends TileQueryInfo {
    /** `[lng, lat, elevation]` for each sample. The elevation is `null` where the source has no data. */
    positions: [number, number, number | null][];
    /** The distance in meters of each sample from the start, along the line, on a sphere of radius 6371008.8 m. */
    distances: number[];
    /** The sum of the rises between samples, in meters. */
    ascent: number;
    /** The sum of the falls between samples, in meters (a positive number). */
    descent: number;
    /** The zoom of the tiles that the call started with. */
    zoom: number;
    /** The zoom at which each sample was read. It is lower than `zoom` where the server has no tile at `zoom`. `null` where no level has the tile or the read failed. */
    zooms: (number | null)[];
}

/**
 * What to do with one request: `transformRequest` first, then the protocol of `addProtocol` for the scheme of the URL,
 * in the order of `answer` of src/page/map.ts. It returns the URL and the options of the request, or the data that the
 * protocol returned. (A copy and not a shared function, because sharing it made the page script of a map larger.) The
 * kind is `'Source'` (the TileJSON), `'Tile'` (a vector tile) or `'RasterTile'` (a DEM tile, of the type `image`).
 */
async function answer(url: string, kind: string, transform?: RequestTransform, signal?: AbortSignal | null): Promise<RequestAnswer> {
    const image = kind === 'RasterTile', type = image ? 'Tile' : kind as ResourceType;
    const t = transform?.(url, type), to = t?.url ?? url, protocol = protocols.get(to.slice(0, to.indexOf(':')));
    if (!protocol) return {url: to, headers: t?.headers, credentials: t?.credentials, referrerPolicy: t?.referrerPolicy};
    const ac = new AbortController(), stop = () => ac.abort(), g = globalThis as {ImageBitmap?: typeof ImageBitmap; HTMLImageElement?: typeof HTMLImageElement};
    if (signal?.aborted) stop();
    signal?.addEventListener('abort', stop);
    try {
        // An image tile has the type `image` and the `accept` header of MapLibre GL JS, and a vector tile the type
        // `arrayBuffer` (#603, #1675). The protocol can answer with the bytes of the file or with a decoded image.
        const {data} = await protocol({url: to, type: image ? 'image' : type === 'Tile' ? 'arrayBuffer' : 'json', headers: image ? {...t?.headers, accept: 'image/webp,*/*'} : t?.headers}, ac);
        // (A worker has no `HTMLImageElement`, and Node has no `ImageBitmap`.)
        const out = image && (g.ImageBitmap && data instanceof g.ImageBitmap || g.HTMLImageElement && data instanceof g.HTMLImageElement) ? await createImageBitmap(data) : toBytes(kind === 'Source' ? data : data ?? '');
        if (ac.signal.aborted) { (out as Partial<ImageBitmap>).close?.(); throw new Error(`[map-jr-gl] E174435 the request to ${to} was aborted.`); }
        return {data: out};
    } finally { signal?.removeEventListener('abort', stop); }
}

type Tile = {z: number; x: number; y: number};
type ArchiveReader = Parameters<Parameters<typeof import('./tiles/pmtiles-shared.ts').withArchive>[3]>[0];
type Fn = 'querySource' | 'queryElevation';
const R = 6371008.8, POOL = 6, HARD_TILES = 10000;
const isNum = (v: unknown): v is number => typeof v == 'number' && Number.isFinite(v);
const isPos = (p: unknown): p is Position => Array.isArray(p) && p.length >= 2 && isNum(p[0]) && isNum(p[1]);

/** The great-circle distance in meters, as `LngLat.distanceTo` of MapLibre GL JS. */
function distance(a: Position, b: Position) {
    const r = Math.PI / 180, la1 = a[1] * r, la2 = b[1] * r, s = Math.sin((la2 - la1) / 2), t = Math.sin((b[0] - a[0]) * r / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(la1) * Math.cos(la2) * t * t)));
}

/** The tile of zoom `z` at a position, and the position in it (0 to 1). */
function tileAt(lng: number, lat: number, z: number) {
    const n = 2 ** z, mx = ((mercX(lng) % 1) + 1) % 1 * n, my = Math.min(Math.max(mercY(lat), 0), 1 - 1e-9) * n;
    return {x: Math.floor(mx), y: Math.floor(my), u: mx - Math.floor(mx), v: my - Math.floor(my)};
}

/**
 * The tiles of zoom `z` that a rectangle in degrees covers: their exact count, and a function that lists them. A
 * rectangle past 180 or -180 degrees wraps around the antimeridian: its columns are `ux`, counted from the west edge
 * without wrapping, and `x` is the column of the tile.
 */
function tilesIn([w, s, e, n]: readonly number[], z: number) {
    const m = 2 ** z, wraps = w < -180 || e > 180, a = tileAt(w, n, z), b = tileAt(wraps ? 0 : Math.min(e, 180 - 1e-9), s, z);
    const x0 = wraps ? Math.floor(mercX(w) * m) : a.x, x1 = wraps ? Math.floor(mercX(e) * m) : b.x, cols = Math.min(x1 - x0 + 1, m), rows = b.y - a.y + 1;
    const list = () => { const out: (Tile & {ux: number})[] = []; for (let i = 0; i < cols; i++) for (let y = a.y; y <= b.y; y++) out.push({z, x: ((x0 + i) % m + m) % m, ux: x0 + i, y}); return out; };
    return {count: cols * rows, list};
}

/** A number for each function, for the keys of the shared archives. */
const numbers = new WeakMap<object, number>();
let functions = 0;
const numberOf = (f?: object) => f && (numbers.get(f) ?? (numbers.set(f, ++functions), functions));

/** Checks the options that are numbers, and returns a `fetch` with the request rules and the limits of the call, and the signal that ends it. */
function setup(fn: Fn, o: TileRequestOptions) {
    const total = o.timeout ?? 30000, each = o.requestTimeout ?? 10000;
    for (const [option, amount] of [['timeout', total], ['requestTimeout', each], ['maxTiles', o.maxTiles ?? 0], ['maxSamples', (o as ElevationOptions).maxSamples ?? 0]] as const)
        if (!(amount >= 0)) throw new Error(`[map-jr-gl] E84435 ${fn}(): "${option}" is ${amount}. Pass a number that is 0 (no limit) or more.`);
    if (o.allowHosts && !(Array.isArray(o.allowHosts) && o.allowHosts.every(h => typeof h == 'string' && /^[^/:@\s]+$/.test(h))))
        throw new Error(`[map-jr-gl] E134435 ${fn}(): "allowHosts" is ${JSON.stringify(o.allowHosts)}. Pass a list of host names without a scheme, a port or a path, for example ["tiles.example.com"].`);
    const hosts = o.allowHosts?.map(h => h.toLowerCase()), base = o.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
    const ac = new AbortController(), outer = o.signal;
    const timer = total ? setTimeout(() => ac.abort(new Error(`[map-jr-gl] E64435 ${fn}(): the call took longer than the "timeout" of ${total} ms. Pass a larger "timeout", or 0 for no limit.`)), total) : undefined;
    (timer as {unref?: () => void} | undefined)?.unref?.();
    if (outer) outer.aborted ? ac.abort(outer.reason) : outer.addEventListener('abort', () => ac.abort(outer.reason), {once: true});
    const check = (url: string) => {
        if (!hosts) return;
        let u: URL | undefined;
        try { u = new URL(url); } catch { /* not a complete URL: no host */ }
        if (u?.protocol === 'data:') return;
        const refused = url.slice(0, 200);
        if (!u || (u.protocol !== 'http:' && u.protocol !== 'https:') || !hosts.includes(u.hostname)) throw Object.assign(new Error(`[map-jr-gl] E74435 ${fn}(): "allowHosts" refuses ${refused}. Add its host to "allowHosts", or write an http: or https: URL of a listed host.`), {final: true});
    };
    // The rules of a map: `transformRequest` first, then a protocol of `addProtocol`, then `fetch` (see `answer`). With
    // "allowHosts", each redirect is followed here, so that a refused host gets no request.
    const make = (kind: string): typeof fetch => async (input, init) => {
        const a = await answer(String(input), (init as {image?: boolean} | undefined)?.image ? 'RasterTile' : kind, o.transformRequest, init?.signal);
        if (a.data) return a.data instanceof ArrayBuffer ? new Response(a.data) : Object.assign(new Response(), {image: a.data});
        let url = a.url!;
        for (let hop = 0; ; hop++) {
            check(url);
            const res = await base(url, {...init, headers: {...init?.headers as Record<string, string>, ...a.headers}, credentials: a.credentials, referrerPolicy: a.referrerPolicy, ...(hosts && {redirect: 'manual' as const})});
            if (res.url) check(res.url);
            const to = hosts && res.status > 300 && res.status < 400 && res.headers.get('location');
            if (!to) return res;
            const requested = String(input).slice(0, 200);
            if (hop > 4) throw new Error(`[map-jr-gl] E144435 ${fn}(): the request to ${requested} was redirected more than 5 times.`);
            void res.body?.cancel();
            url = new URL(to, url).href;
        }
    };
    const limit = (f: typeof fetch) => each ? withTimeout(f, each) : f, tileFetch = limit(make('Tile')), sourceFetch = limit(make('Source'));
    // What the requests for a PMTiles archive depend on. Calls share its directories when all of it is the same: the
    // answer of `transformRequest` counts and not the function, because an app often writes a new one for each call.
    const known = new Map<string, ArchiveRequests>();
    const requests = (url: string): ArchiveRequests => {
        let r = known.get(url);
        if (!r) {
            const rules = (['Source', 'Tile'] as const).map(kind => {
                const t = o.transformRequest?.(url, kind), to = t?.url ?? url;
                return [to, Object.entries(t?.headers ?? {}).sort(([a], [b]) => a < b ? -1 : 1), t?.credentials, t?.referrerPolicy, numberOf(protocols.get(to.slice(0, to.indexOf(':'))))];
            });
            known.set(url, r = {key: JSON.stringify([url, numberOf(o.fetch ?? globalThis.fetch), hosts && [...hosts].sort(), each, rules]), head: sourceFetch, rest: tileFetch});
        }
        return r;
    };
    // The bytes of a tile. A connection that drops is tried again twice, after 0.5 and 1 s, as a map tries its tiles again.
    // (A request that the browser blocks looks the same. So no request of the call is tried again after one that failed three times.)
    let gone = false;
    const again = async <T>(load: () => Promise<T>): Promise<T> => {
        for (let n = 0; ; n++) try { return await load(); } catch (e) {
            if (gone || ac.signal.aborted || !(e instanceof TypeError || (e as Error)?.cause instanceof TypeError)) throw e;
            if (n > 1) { gone = true; throw e; }
            await Promise.race([new Promise(r => setTimeout(r, 500 * 2 ** n)), aborted(ac.signal)]);
        }
    };
    const inArchive = async <T>(url: string, read: (a: ArchiveReader, failed: (e: unknown) => unknown) => Promise<T>) => (await import('./tiles/pmtiles-shared.ts')).withArchive(url, requests(url), ac.signal, read);
    // `read` decodes the bytes. Its error is no dropped connection, whatever its type, so `again` does not see it.
    const tile = async <T>(url: string, image: boolean, read: (bytes: Uint8Array | ImageBitmap) => T | Promise<T>, state?: TileFetchState, accept?: string): Promise<T | null> => {
        const m = /^pmtiles:\/\/(.+)\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
        if (!m) {
            const bytes = await again((): Promise<Uint8Array | ImageBitmap | null> => image ? fetchTile(url, tileFetch, ac.signal, state, true) : fetchTile(url, tileFetch, ac.signal, state, false, accept));
            return bytes && read(bytes);
        }
        const got = await again(() => inArchive(m[1], async (a, failed): Promise<{value?: T; error?: unknown} | null> => {
            const bytes = await a.pm.tile(+m[2], +m[3], +m[4], ac.signal);
            if (!bytes) return null;
            try { return {value: await read(bytes)}; } catch (error) { const e = failed(error); if (e !== error) throw e; return {error}; }
        }));
        if (got && 'error' in got) throw got.error;
        return got && got.value!;
    };
    return {signal: ac.signal, sourceFetch, again, tile, info: (url: string) => again(() => inArchive(url, a => a.about())), done: () => { clearTimeout(timer); for (const r of known.values()) r.release?.(); }};
}

/** The source resolved: its TileJSON or PMTiles header read. Calls share the header of an archive, and a TileJSON is read in each call (no cache shared with a map). */
async function resolve(fn: Fn, type: 'vector' | 'raster-dem', source: TileSourceInput, {sourceFetch: fetchFn, signal, info, again}: ReturnType<typeof setup>): Promise<SourceInfo> {
    if (!source || typeof source != 'object') throw new Error(`[map-jr-gl] E164435 ${fn}(): the source is not an object. Pass a source object of type "${type}", as in a style.`);
    if (source.type !== undefined && source.type !== type) throw new Error(`[map-jr-gl] E4435 ${fn}(): the source has "type": ${JSON.stringify(source.type)}. Pass a source object of type "${type}", or leave "type" out.`);
    const base = (globalThis as {location?: {href: string}}).location?.href;
    if (typeof source.url == 'string' && isPmtiles(source.url)) {
        const at = source.url.startsWith(PM_PREFIX) ? source.url.slice(PM_PREFIX.length) : source.url, file = base ? new URL(at, base).href : at;
        source = {...await info(file), ...source, url: undefined, tiles: [`${PM_PREFIX}${file}/{z}/{x}/{y}`]};
    }
    const run = again(() => resolveStyle({version: 8, sources: {s: {...source, type}}, layers: []}, (input, init) => fetchFn(input, {...init, signal}), base, undefined, undefined, undefined, true, new WeakMap()));
    const style = await Promise.race([run, aborted(signal)]);
    return style.sources.s;
}

/** A promise that rejects with the reason of `signal` when it aborts. */
const aborted = (signal: AbortSignal) => new Promise<never>((_, fail) => { const f = () => fail(signal.reason); signal.aborted ? f() : signal.addEventListener('abort', f, {once: true}); });

/** Rejects when the tiles are more than `max`, with the highest zoom from `z` down that fits. */
function checkTiles(fn: Fn, what: string, count: (z: number) => number, zoom: number, minzoom: number, maxTiles: number) {
    const needed = count(zoom);
    const limit = maxTiles || HARD_TILES;
    if (needed <= limit) return;
    let fit = zoom - 1;
    while (fit >= minzoom && count(fit) > limit) fit--;
    const fitZoom = fit >= minzoom ? fit : null, fields = {needed, zoom, maxTiles: limit, fitZoom};
    const lowerZoom = fitZoom === null ? '' : `a lower "zoom" (${fit} needs ${count(fit)}), `, smaller = fn === 'querySource' ? 'a smaller rectangle' : 'a larger "spacing" or a shorter line';
    if (!maxTiles) throw Object.assign(new Error(`[map-jr-gl] E194435 ${fn}(): ${what} ${needed} tiles at zoom ${zoom}, more than the ${HARD_TILES} that "maxTiles: 0" allows. Pass ${lowerZoom}${smaller}.`), fields);
    throw Object.assign(new Error(`[map-jr-gl] E24435 ${fn}(): ${what} ${needed} tiles at zoom ${zoom}, more than "maxTiles" (${maxTiles}). Pass ${lowerZoom}${smaller} or a larger "maxTiles".`), fields);
}

/** Runs `work` for each tile, `POOL` at a time. A failed tile is in `errors`; the call rejects when every tile failed or `signal` aborts. */
async function eachTile<T>(fn: Fn, tiles: T[], signal: AbortSignal, work: (t: T) => Promise<void>): Promise<Error[]> {
    const errors: Error[] = [];
    let next = 0;
    const lane = async () => {
        while (next < tiles.length) {
            const t = tiles[next++];
            try { await work(t); } catch (e) { if (signal.aborted) throw signal.reason; errors.push(e instanceof Error ? e : new Error(String(e))); }
            if (signal.aborted) throw signal.reason;
        }
    };
    await Promise.race([Promise.all(Array.from({length: Math.min(POOL, tiles.length)}, lane)), aborted(signal)]);
    const failed = errors.length, first = errors[0]?.message;
    if (tiles.length && failed === tiles.length) throw Object.assign(new Error(`[map-jr-gl] E54435 ${fn}(): every tile of the call failed (${failed}). The first failure: ${first}`, {cause: errors[0]}), {errors});
    return errors;
}

const attributionOf = (src: SourceInfo) => [...new Set([src.attribution?.trim()].filter((a): a is string => !!a))];
const zoomOf = (src: SourceInfo, zoom?: number) => Math.min(Math.max(Math.floor(zoom ?? src.maxzoom), src.minzoom), src.maxzoom);

/**
 * Returns the features of a vector source (MVT, MLT, PMTiles or TileJSON) at a place, read from its tiles, with no map.
 * @param source A `vector` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, and its other fields.
 * @param at A tile `{z, x, y}`, a rectangle `[west, south, east, north]` in degrees, or a position `[lng, lat]`.
 * @param options `sourceLayers`, `filter`, `zoom`, `radius` (meters), `geometry`, and the request options.
 * @returns A promise of the features, one for each id (with `geometry: true`, one for each tile that has a piece of it), with `attribution` and `errors`.
 */
export async function querySource(source: TileSourceInput, at: SourcePlace, options: StandaloneSourceOptions = {}): Promise<SourceFeatures> {
    const fn = 'querySource', o = options, call = setup(fn, o), {signal, tile: load, done} = call;
    try {
        const tile = at && !Array.isArray(at) ? at as Tile : undefined, list = Array.isArray(at) ? at as readonly number[] : undefined;
        const n = tile && 2 ** tile.z;
        if (tile ? !(Number.isInteger(tile.z) && tile.z >= 0 && tile.z <= 30 && Number.isInteger(tile.x) && Number.isInteger(tile.y) && tile.x >= 0 && tile.y >= 0 && tile.x < n! && tile.y < n!)
            : !list || !(list.length === 2 && isPos(list) || list.length === 4 && list.every(isNum) && list[0] <= list[2] && list[1] <= list[3]))
            throw new Error(`[map-jr-gl] E14435 querySource(): the place ${JSON.stringify(at)} is not a tile {z, x, y}, a rectangle [west, south, east, north] with west <= east, or a position [lng, lat]. Pass one of these.`);
        const radius = o.radius ?? 10;
        if (!(radius >= 0)) throw new Error(`[map-jr-gl] E154435 querySource(): "radius" is ${radius}. Pass a number that is 0 (no limit) or more.`);
        const src = await resolve(fn, 'vector', source, call), max = o.maxTiles ?? 64;
        if (tile && tile.z < src.minzoom) throw new Error(`[map-jr-gl] E114435 querySource(): the tile ${JSON.stringify(tile)} is below the "minzoom" (${src.minzoom}) of the source. Pass a tile of zoom ${src.minzoom} or more.`);
        // The tiles to read, each with the rectangle in its tile units (or the position and the radius).
        type Ask = Tile & {box?: [number, number, number, number]; px?: number; py?: number; r?: number};
        let asks: Ask[];
        if (tile) {
            // A tile above the source's `maxzoom` is a part of its ancestor at `maxzoom`.
            const d = Math.max(0, tile.z - src.maxzoom), k = 2 ** d, x = tile.x >> d, y = tile.y >> d, s = EXTENT / k;
            asks = [{z: tile.z - d, x, y, box: [(tile.x - x * k) * s, (tile.y - y * k) * s, (tile.x - x * k + 1) * s, (tile.y - y * k + 1) * s]}];
        } else {
            const z = zoomOf(src, o.zoom), lng = list![0], lat = list![1];
            // A position: the radius in degrees of latitude and of longitude, for the tiles that it reaches.
            const dLat = radius / 111320, dLng = dLat / Math.max(Math.cos(lat * Math.PI / 180), 1e-6);
            const rect = list!.length === 4 ? list! : [lng - dLng, Math.max(lat - dLat, -85.05), lng + dLng, Math.min(lat + dLat, 85.05)];
            checkTiles(fn, list!.length === 4 ? 'the rectangle needs' : 'the position needs', z => tilesIn(rect, z).count, z, src.minzoom, max);
            asks = tilesIn(rect, z).list().map(t => {
                const to = (lng: number, lat: number) => { const p = tileAt(lng, lat, z); return [(mercX(lng) * 2 ** z - t.ux) * EXTENT, (p.y - t.y + p.v) * EXTENT]; };
                if (list!.length === 2) { const [px, py] = to(lng, lat); return {...t, px, py, r: radius / (40075016.686 * Math.cos(lat * Math.PI / 180) / 2 ** z) * EXTENT}; }
                const [x0, y0] = to(list![0], list![3]), [x1, y1] = to(list![2], list![1]);
                return {...t, box: [x0, y0, x1, y1]};
            });
        }
        const out = [] as unknown as SourceFeatures, seen = new Set<string>();
        const decodeMLT = src.mlt ? (await import('./tiles/mlt.ts')).decodeMLT : undefined;
        const errors = await eachTile(fn, asks, signal, async t => {
            const layers = await load(tileURL(src, t.z, t.x, t.y), false, (bytes): TileLayers => (decodeMLT ?? decodeVectorTile)(bytes as Uint8Array, src.promoteId), undefined, src.mlt && 'application/vnd.maplibre-tile');
            if (!layers || signal.aborted) return;
            for (const f of queryTile(layers, {source: '', z: t.z, x: t.x, y: t.y, px: t.px ?? 0, py: t.py ?? 0, radius: t.r ?? 0, box: t.box, sourceLayers: o.sourceLayers, filter: o.filter, geometry: o.geometry})) {
                // One feature for each id; with `geometry: true`, the piece of each tile (the pieces are not joined).
                const key = f.id === undefined ? '' : `${f.sourceLayer}|${f.id}`;
                if (key && !o.geometry) { if (seen.has(key)) continue; seen.add(key); }
                out.push({type: 'Feature', ...f.id !== undefined && {id: f.id}, geometry: f.geometry ?? null, properties: f.properties, sourceLayer: f.sourceLayer, tile: tile ?? {z: t.z, x: t.x, y: t.y}});
            }
        });
        return Object.assign(out, {attribution: attributionOf(src), errors});
    } finally { done(); }
}

/**
 * Returns the heights of a `raster-dem` source in meters, read from its tiles, with no map. The height is not multiplied by an exaggeration.
 * @param source A `raster-dem` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, `encoding` and its other fields.
 * @param at A position `[lng, lat]`, a list of positions, or a GeoJSON `LineString`, which gives a profile of the route.
 * @param options `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options.
 * @returns For a position, a promise of `{height, attribution, errors}` (the height is `null` where the tile has no data); for a list, a list of heights with `attribution` and `errors`; for a `LineString`, an `ElevationProfile`.
 */
export function queryElevation(source: TileSourceInput, at: Position, options?: ElevationOptions): Promise<Elevation>;
export function queryElevation(source: TileSourceInput, at: readonly Position[], options?: ElevationOptions): Promise<Elevations>;
export function queryElevation(source: TileSourceInput, at: {type: 'LineString'; coordinates: readonly Position[]}, options?: ProfileOptions): Promise<ElevationProfile>;
export async function queryElevation(source: TileSourceInput, at: Position | readonly Position[] | {type: 'LineString'; coordinates: readonly Position[]}, options: ProfileOptions = {}): Promise<Elevation | Elevations | ElevationProfile> {
    const fn = 'queryElevation', o = options, call = setup(fn, o), {signal, tile: load, done} = call;
    try {
        const line = at && !Array.isArray(at) && (at as {type?: string}).type === 'LineString' ? (at as {coordinates: readonly Position[]}).coordinates : undefined;
        const one = isPos(at), given = line ?? (one ? [at as Position] : at as readonly Position[]);
        if (!Array.isArray(given) || !given.every(isPos) || line && !given.length)
            throw new Error(`[map-jr-gl] E44435 queryElevation(): "at" is not a position [lng, lat], a list of positions or a GeoJSON LineString. Pass one of these.`);
        if (line && o.spacing !== undefined && !(o.spacing > 0)) throw new Error(`[map-jr-gl] E104435 queryElevation(): "spacing" is ${o.spacing}. Pass a distance in meters above 0, or leave "spacing" out to sample the vertices only.`);
        // The samples: each vertex, and with `spacing` the points between two vertices at each multiple of it from the
        // start of the segment, placed linearly in longitude (the short way across the antimeridian) and latitude. Counted before any request.
        const spacing = line && o.spacing, lengths = line ? given.slice(1).map((p, i) => distance(given[i], p)) : [];
        let count = given.length;
        if (spacing) for (const d of lengths) count += Math.max(0, Math.ceil(d / spacing) - 1);
        const maxSamples = o.maxSamples ?? 100000;
        const fewer = line ? 'a larger "spacing", a shorter line' : 'fewer positions';
        if (!maxSamples && count > 1000000) throw new Error(`[map-jr-gl] E204435 queryElevation(): the call has ${count} samples, more than the 1000000 that "maxSamples: 0" allows. Pass ${fewer}.`);
        if (maxSamples && count > maxSamples) throw new Error(`[map-jr-gl] E34435 queryElevation(): the call has ${count} samples, more than "maxSamples" (${maxSamples}). Pass ${fewer} or a larger "maxSamples".`);
        const pts: [number, number][] = [], dist: number[] = [];
        for (let i = 0; i < given.length; i++) {
            pts.push([given[i][0], given[i][1]]); dist.push(i ? dist[dist.length - 1] + distance(pts[pts.length - 2], pts[pts.length - 1]) : 0);
            if (!spacing || i === given.length - 1) continue;
            const a = given[i], b = given[i + 1], steps = Math.ceil(lengths[i] / spacing);
            for (let k = 1; k < steps; k++) {
                // The longitude difference takes the short way around the globe, and the result is wrapped to -180..180.
                const f = k * spacing / lengths[i], dl = ((b[0] - a[0]) % 360 + 540) % 360 - 180, lng = a[0] + dl * f, p: [number, number] = [lng > 180 ? lng - 360 : lng < -180 ? lng + 360 : lng, a[1] + (b[1] - a[1]) * f];
                pts.push(p); dist.push(dist[dist.length - 1] + distance(pts[pts.length - 2], p));
            }
        }
        const src = await resolve(fn, 'raster-dem', source, call), z = zoomOf(src, o.zoom);
        const byTile = (z: number) => { const m = new Map<string, number[]>(); pts.forEach((p, i) => { const t = tileAt(p[0], p[1], z), k = `${t.x}/${t.y}`; m.get(k)?.push(i) ?? m.set(k, [i]); }); return m; };
        checkTiles(fn, 'the positions need', z => byTile(z).size, z, src.minzoom, o.maxTiles ?? 256);
        const heights: (number | null)[] = pts.map(() => null), encoding = src.encoding ?? 'mapbox';
        // Where the browser cannot decode an image (Node, a worker without OffscreenCanvas), the decoder of the server
        // renderer reads PNG and lossless WebP; `decodeImage` reads another format.
        const browser = typeof createImageBitmap != 'undefined' && typeof OffscreenCanvas != 'undefined';
        const decode: ImageDecoder | undefined = o.decodeImage ?? (browser ? undefined : (await import('./server/webp.ts')).decodeImage);
        // A tile that the server does not have (404, or none in a PMTiles archive) gives its samples to the tile above it, down to
        // `minzoom` and at most 10 levels, as the terrain of a map draws it from its ancestor. A 204 answer is a tile without data: no fallback.
        const zooms: (number | null)[] = pts.map(() => null), errors: Error[] = [];
        let level = z, todo: [string, number[]][] = [...byTile(z)];
        while (todo.length) {
            const lz = level, again = new Map<string, number[]>();
            errors.push(...await eachTile(fn, todo, signal, async ([key, samples]) => {
                const [x, y] = key.split('/').map(Number), url = tileURL(src, lz, x, y), state: TileFetchState = {};
                const px = await load(url, true, async (bytes): Promise<Pixels> => {
                    checkEncoded(bytes, MAX_TILE_PIXELS, 'tile', url);
                    try { return await decodePixels(bytes, decode); } catch (failure) {
                        const shown = url.slice(0, 200), reason = (failure as Error)?.message;
                        throw new Error(`[map-jr-gl] E124435 queryElevation(): the tile ${shown} could not be decoded (${reason}). The built-in decoder reads PNG and lossless WebP; pass "decodeImage" for another format.`, {cause: failure});
                    }
                }, state);
                if (signal.aborted) return;
                if (!px) {
                    if ((state.missing || url.startsWith(PM_PREFIX)) && lz > src.minzoom && lz > z - 10) for (const i of samples) { const t = tileAt(pts[i][0], pts[i][1], lz - 1), k = `${t.x}/${t.y}`; again.get(k)?.push(i) ?? again.set(k, [i]); }
                    return;
                }
                for (const i of samples) { const t = tileAt(pts[i][0], pts[i][1], lz); heights[i] = sampleElevation(px.data, px.width, px.height, t.u, t.v, encoding); zooms[i] = lz; }
            }));
            level--; todo = [...again];
        }
        const info = {attribution: attributionOf(src), errors};
        if (one && !line) return {height: heights[0], ...info};
        if (!line) return Object.assign(heights, info);
        let ascent = 0, descent = 0, last: number | null = null;
        for (const h of heights) if (h !== null) { if (last !== null) h > last ? ascent += h - last : descent += last - h; last = h; }
        return {positions: pts.map((p, i) => [p[0], p[1], heights[i]]), distances: dist, ascent, descent, zoom: z, zooms, ...info};
    } finally { done(); }
}

/**
 * The heights of a route or a list of positions for `MapInstance.queryElevation` (#4438), from the `raster-dem` source `source` of the
 * style of the map, or from its first one. `sources` has the sources of the style, and `baseOf` gives the address that the map joins the
 * relative URLs of a source to. (It is here and not in the page script, which every map loads.)
 */
export async function queryMapElevation(sources: Record<string, any>, baseOf: (id: string) => string | undefined, at: readonly Position[] | {type: 'LineString'; coordinates: readonly Position[]}, {source, ...options}: ProfileOptions & {source?: string}) {
    const dem = Object.entries(sources).find(([id, s]) => s.type === 'raster-dem' && (source === undefined || source === id));
    if (!dem) throw new Error(source === undefined
        ? '[map-jr-gl] E14438 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.'
        : `[map-jr-gl] E4438 queryElevation(): the style has no "raster-dem" source "${source}". Name a source of type "raster-dem".`);
    const base = baseOf(dem[0]), {url, tiles} = dem[1];
    const tile = (u: string) => { const a = joinURL(u, base); return a === u ? u : decodeURI(a); };
    return queryElevation({...dem[1], ...url && {url: joinURL(url, base)}, ...Array.isArray(tiles) && {tiles: tiles.map((u: unknown) => typeof u === 'string' ? tile(u) : u)}}, at as readonly Position[], options);
}
