import {compileLayer, type CompiledLayer, type LayerJSON} from '../style/style.ts';
import {compileFor, geo, mergeFeatureState, warnOnce, type MapStates} from '../style/expr.ts';
import {buildTile, corners, roofs, packLabels, toGL, unpackLabels, type GlobeBuild, type GlobeCut, type TileGL, type TileIR, type TileLayers} from './tile.ts';
import {labelShape} from '../labels/label-shape.ts';
import {decodeElevation, type DemEncoding} from './elevation.ts';
import type {QueriedFeature, TileBoxes, TileQuery} from './query.ts';
import {GEOJSON_LAYER, GEOJSON_PREFIX, heightGridSize, type HeightGrid} from '../geo/geo.ts';
import {fetchWith, requestError, withTimeout, type Ask, type RequestAnswer, type RequestRules} from './requests.ts';
import {fetchTile, newPMCache, PM_PREFIX, type TileFetchState} from './tile-fetch.ts';
import type {GeoJSONOptions, PreparedSource} from './geojson.ts';
import {decodeVectorTile} from './mvt.ts';
import type {ContourConfig, DEM} from './contour.ts';
import {browserDecodes, decodePixels, type ImageDecoder, type Pixels} from './exact-pixels.ts';
import {checkEncoded, checkImage, MAX_TILE_PIXELS} from './bounds.ts';
import {part, type PartName, type Parts} from '../engine/parts.ts';
import {fullTexts} from './worker-texts.ts';

/**
 * Builds a tile, cut for the globe with the code of the part `subdivide`, which loads on demand. When the part does not
 * load, the tile is built without the cut, so that the globe still draws it, and `fault` carries the message, which the
 * map reports once (`oncePerPart`).
 */
/** The decoded tiles that a tile worker keeps for queries (see `TileBuilder.asked`). */
const ASKED_TILES = 6;
/** The longest time in milliseconds that a vector tile build waits for the decodes of raster tiles (see `TileBuilder.imagesFirst`). */
const IMAGES_FIRST_MS = 100;
async function finish(ir: TileIR, req: TileRequest) {
    let fault: string | undefined;
    const cut: GlobeCut | undefined = req.globe && await part('subdivide').then(m => ({...req.globe!, ...m}), (err: Error) => void (fault = err.message));
    const out = toGL(ir, cut);
    out.tile.fault = fault;
    return out;
}

/** An elevation tile to fetch, and what comes back: its pixels for the GPU, and its heights, one for each pixel, with their range. */
declare const __DEV__: boolean;
export interface ElevationRequest { id: number; url: string; encoding: DemEncoding }
/** With this span in meters, a 16-bit height is at most 3.2 cm (half a step) from the height of the tile. */
const MAX_PACKED_SPAN = 4096;
/** Packs heights, of which `lo` is the lowest and `hi` the highest. */
export function packHeights(all: Float32Array, lo: number, hi: number): HeightGrid {
    if (!(hi - lo <= MAX_PACKED_SPAN)) return {h: all, lo: 0, step: 1};
    const step = (hi - lo) / 65535 || 1, h = new Uint16Array(all.length);
    for (let i = 0; i < h.length; i++) h[i] = (all[i] - lo) / step + 0.5;
    return {h, lo, step};
}
export interface ElevationTile { width: number; height: number; pixels: Uint8Array; grid: HeightGrid; lo: number; hi: number; /** When the tile is out of date (see `TileFetchState`). */ expires?: number }
/** A raster tile to fetch, and what comes back: its decoded image (none for a tile that does not exist or is empty) and the state of the fetch. */
export interface ImageRequest { id: number; url: string }
export interface ImageTile extends TileFetchState { image: ImageBitmap | null }
/** `overscaled`: for a tile of the deepest level of its source, the zoom of the map that the tile is built for. */
export interface TileRequest { id: number; source: string; url: string; z: number; overscaled: number | false; /** See `buildTile`. */ high?: number; shown?: number; /** The tile: zoom, x and y, for `within` and `distance`. */ at?: [number, number, number]; /** `url` is that of this ancestor (zoom, x and y) of the tile `at`, whose features are cut to the tile (see `standIn` in engine.ts). */ cut?: [number, number, number]; /** Built again after a change of the style: the bytes that the builder has are good. */ again?: boolean; /** The `ETag` of the built tile that an expired tile is fetched again for: a response with the same `ETag` is not parsed or built again (see `TileIR.unchanged`). */ etag?: string; /** The map draws icons from buffers of the tile (see `IconBatch`). */ direct?: boolean; /** For a vector source, the `maxZoom` of the map: an over-zoomed tile cuts its lines where MapLibre GL JS cuts the tile (see `slices` in tile.ts). */ maxZoom?: number;
    /** For a vector source with roof shapes: the URLs of the tiles around the tile of `url`, by cell (see `gather` in roof-shapes.ts), null outside the world. */ near?: (string | null)[];
    /** The map can show the globe: fills and lines are cut along a grid (see subdivide.ts). */ globe?: GlobeBuild;
    /**
     * After a change of feature state: only these layers, which read it, are built (see `rebuildState` in engine.ts). With
     * `changed` (the keys "sourceLayer|id" whose state changed since the tile was built), a tile that has none of these
     * features in the source layers of these layers is not built: its answer is `same`.
     */
    state?: {layers: string[]; changed?: string[]} }

interface KeptDEM { dem: Promise<DEM | null>; expires?: number; bytes?: number }
/** The bytes that a builder keeps of the tiles that it fetched, and of the elevation tiles that it decoded for contour lines (#5510). The fetched tiles in view can take more. */
const KEPT_BYTES = 16 << 20;
/** Drops the entries of `kept` that were added first, until there are at most `most`, with at most KEPT_BYTES. (The entry that was added last stays, and so do those of `shown`.) */
function trim<T>(kept: Map<string, T>, size: (v: T) => number, most: number, shown?: (string | undefined)[]) {
    let sum = 0, left = kept.size;
    for (const v of kept.values()) sum += size(v);
    for (const [k, v] of kept) if (--left && (sum > KEPT_BYTES || kept.size > most) && !shown?.includes(k)) { sum -= size(v); kept.delete(k); }
}

/** Fetches and parses tiles. The same class backs tile workers, the main-thread fallback and server rendering. */
export class TileBuilder {
    private bySource = new Map<string, CompiledLayer[]>();
    private aborts = new Map<number, AbortController>();
    /** Recently fetched tiles, kept so feature queries on visible tiles need no second download. */
    private recent = new Map<string, Uint8Array>();
    /** The keys of `recent` that the map shows: a change of feature state builds these tiles, without a request. */
    private shown?: (string | undefined)[];
    /** The features ("sourceLayer|id", each between line breaks) of the layers that read feature state, for the last tiles: a tile is not built, and not fetched, when none of them changed. */
    private features = new Map<string, string>();
    /** Downloads of tiles that are loading, by the same key, so a query about such a tile waits for it instead of fetching it again. */
    private loading = new Map<string, Promise<Uint8Array | null>>();
    /**
     * Where tile workers are (`serveTiles`), for the roofs of a source (#3828): `share` asks the engine for the bytes of a
     * tile that another worker fetches (none: this one fetches it), and `post` gives the engine the bytes that this one fetched.
     */
    share?: (key: string) => Promise<Uint8Array | null>;
    post?: (key: string, bytes: Uint8Array | null) => void;
    /** Counts the calls of `forget`: bytes that were asked for before a call are not kept after it. */
    private forgotten = 0;
    private geojson = new Map<string, PreparedSource>();

    private contours = new Map<string, ContourConfig>();
    /** Decoded elevation tiles, by URL, with the time at which the response expires (see `TileFetchState`). */
    private dems = new Map<string, KeptDEM>();
    /** Image decoder for elevation tiles where there is no browser (server rendering). */
    decodeImage?: ImageDecoder;
    /**
     * The decoder of elevation tiles: `decodeImage`, or the decoder of PNG and lossless WebP of the server renderer where
     * the browser cannot decode them, as in a tile worker without `OffscreenCanvas` (WebKit on Windows, #4982). The page
     * decodes the formats that it does not read, such as JPEG and lossy WebP (`onPage`, #4994), as MapLibre GL JS does.
     */
    private async decoder(): Promise<ImageDecoder | undefined> {
        if (this.decodeImage || browserDecodes()) return this.decodeImage;
        const m = await part('webp');
        return async bytes => { try { return await m.decodeImage(bytes); } catch (e) { if (!this.onPage) throw e; return this.onPage(bytes); } };
    }
    /** Where tile workers are (`serveTiles`): asks the thread of the engine for the pixels of an image. */
    onPage?: ImageDecoder;
    /** Tells the builder how each contour source derives its lines. */
    /** `ids`: the `promoteId` of each vector source that has one. `mlt`: the vector sources of MapLibre Tiles (`encoding: 'mlt'`). `seeds`: the property of `geometrySeed` of each vector source that has one. */
    setContours(sources: Record<string, ContourConfig>, ids: Record<string, string | Record<string, string>> = {}, mlt: string[] = [], seeds: Record<string, string> = {}) { this.contours = new Map(Object.entries(sources)); this.ids = Object.setPrototypeOf(ids, null); this.mlt = new Set(mlt); this.seeds = Object.setPrototypeOf(seeds, null); this.asked.clear(); if (Object.keys(seeds).length) this.loadCorners(); }
    private seeds: Record<string, string> = Object.create(null);
    private ids: Record<string, string | Record<string, string>> = Object.create(null);
    private mlt = new Set<string>();

    /**
     * Elevation tiles are shared between neighboring contour tiles, so decoded ones are kept for a while. An expired one
     * is fetched again, and `seen` gets the time at which each tile that it gives expires (#2053).
     */
    private loadDEM = (url: string, encoding: DemEncoding, c: Parts['dem'], seen: (expires?: number) => void): Promise<DEM | null> => {
        let e = this.dems.get(url);
        if (!e || e.expires! <= Date.now()) {
            const st: TileFetchState = {}, entry: KeptDEM = {dem: fetchTile(url, this.fetchFn, undefined, st, true, undefined, this.pm).then(bytes => (entry.expires = st.expires, bytes ? this.decoder().then(d => c.decodeDEM(bytes, encoding, d, url)) : null))};
            e = entry;
            this.dems.delete(url);
            this.dems.set(url, e);
            e.dem.catch(() => this.dems.get(url) === entry && this.dems.delete(url));
            // (By their size once they have come: a tile of 512 pixels takes 1 MB, and one tile of contour lines needs 9 of them, #5510.)
            entry.dem.then(d => { entry.bytes = d?.data.byteLength; trim(this.dems, e => e.bytes ?? 0, 40); }, () => {});
        }
        const got = e;
        return got.dem.then(d => (seen(got.expires), d));
    };
    /** A contour tile expires when the first of its elevation tiles does. */
    private async contour(url: string): Promise<{layers: TileLayers; expires?: number}> {
        const m = /^contour:\/\/(.*)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)!, cfg = this.contours.get(m[1]);
        if (!cfg) return {layers: {}};
        const c = await part('dem');
        let expires: number | undefined;
        const layers = await c.contourTile(cfg, +m[2], +m[3], +m[4], u => this.loadDEM(u, cfg.encoding, c, x => { if (x && !(expires! <= x)) expires = x; }), m[1]);
        return {layers, expires};
    }

    /**
     * An elevation tile, ready for the GPU. The costly parts (decoding the image, reading its pixels back, and sampling
     * the heights that 3D terrain needs on the CPU) are done here, away from the thread that draws.
     */
    async loadElevation(req: ElevationRequest): Promise<ElevationTile | null> {
        const ac = new AbortController();
        this.aborts.set(req.id, ac);
        try {
            const st: TileFetchState = {}, bytes = await fetchTile(req.url, this.fetchFn, ac.signal, st, true, undefined, this.pm);
            if (!bytes) return null;
            checkEncoded(bytes, MAX_TILE_PIXELS, 'tile', req.url);
            // An image that cannot be decoded would fail again, so it is final, as for a raster tile (#2109).
            // (The error of a page without the means to decode stays as it is.)
            const decoder = await this.decoder();
            const px = await decodePixels(bytes, decoder).catch((e: Error) => {
                if (e.message?.startsWith('Elevation tiles need')) throw e;
                // (A limit of the server render, E4079, names itself and stays as it is.)
                if (e.message?.startsWith('[map-jr-gl]')) throw Object.assign(e, {final: true});
                throw Object.assign(requestError('tile', req.url, __DEV__ ? 'the response is not an image that the browser can decode. Check that the tile URLs of the source give PNG or WebP images.' : 'undecodable image', e), {final: true});
            }), {width: w, height: h} = px;
            // (A format whose header `checkEncoded` does not read, such as AVIF, is checked once it is decoded.)
            checkImage(w, h, MAX_TILE_PIXELS, 'tile', req.url);
            const all = new Float32Array(w * h), G = heightGridSize(w, h);
            let lo = Infinity, hi = -Infinity;
            for (let k = 0; k < w * h; k++) {
                const v = all[k] = decodeElevation(px.data, k * 4, req.encoding);
                if (v < lo) lo = v;
                if (v > hi) hi = v;
            }
            // The grid has one cell for each pixel, so that heights read from it are those of the full image, as MapLibre
            // GL JS reads them (#2947: a grid of 2 x 2 means lost a ridge of one pixel). Only an image wider than
            // MAX_HEIGHT_GRID, or one that is not square, gets cells that take the mean of the pixels that they cover.
            let grid = all;
            if (G !== w || G !== h) {
                grid = new Float32Array(G * G);
                for (let j = 0; j < G; j++) {
                    const y0 = Math.min(h - 1, Math.floor(j * h / G)), y1 = Math.max(y0 + 1, Math.floor((j + 1) * h / G));
                    for (let i = 0; i < G; i++) {
                        const x0 = Math.min(w - 1, Math.floor(i * w / G)), x1 = Math.max(x0 + 1, Math.floor((i + 1) * w / G));
                        let sum = 0;
                        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sum += all[y * w + x];
                        grid[j * G + i] = sum / ((y1 - y0) * (x1 - x0));
                    }
                }
            }
            return {width: w, height: h, pixels: new Uint8Array(px.data.buffer, px.data.byteOffset, px.data.byteLength), grid: packHeights(grid, lo, hi), lo, hi, expires: st.expires};
        } finally { this.aborts.delete(req.id); }
    }

    /** The raster tiles that this builder loads now, and the decodes of those whose answer has arrived (see `imagesFirst`). */
    private images = 0;
    private decodes = new Set<Promise<void>>();
    /**
     * Lets the raster tiles whose answer has arrived finish and go to the engine before a vector tile is built. The
     * build of a tile takes this thread for 100 ms and more on a phone, and an image that was decoded in that time
     * waited for its end: the raster tiles of a first view came on screen 200 to 300 ms after their answers (#2983).
     * The wait is for the decodes that have started when it begins, and for at most `IMAGES_FIRST_MS` of them, so a
     * decode that never ends does not hold the builds. (A builder on the thread of a hidden page does not wait: nothing is
     * drawn there, and its timers wait a second.)
     */
    private async imagesFirst() {
        if (!this.images || globalThis.document?.hidden) return;
        // (A turn of the event loop: an answer that has arrived starts its decode, and a decoded image is posted.)
        const turn = (ms?: number) => new Promise(r => setTimeout(r, ms));
        await turn();
        if (this.decodes.size) { await Promise.race([Promise.all(this.decodes), turn(IMAGES_FIRST_MS)]); await turn(); }
    }
    /**
     * A raster tile, decoded. A custom protocol can answer with an image that is decoded already. (In WebKit an image is
     * decoded on the thread that asks for it, and decodes on the thread that draws held its frames for up to 230 ms in a
     * fast zoom, #2068.)
     */
    async loadImage(req: ImageRequest): Promise<ImageTile> {
        const ac = new AbortController();
        this.aborts.set(req.id, ac);
        try {
            this.images++;
            const st: TileFetchState = {}, got = await fetchTile(req.url, this.fetchFn, ac.signal, st, true, undefined, this.pm);
            if (got) checkEncoded(got, MAX_TILE_PIXELS, 'tile', req.url);
            const decode = got && 'length' in got ? createImageBitmap(new Blob([got as BlobPart])) : undefined;
            if (decode) { const d = decode.then(() => {}, () => {}); this.decodes.add(d); d.then(() => this.decodes.delete(d)); }
            // An image that cannot be decoded would fail again, so it is final: it is not requested again, as in MapLibre GL JS (#2099).
            const image = decode ? await decode.catch(e => {
                throw Object.assign(requestError('tile', req.url, __DEV__ ? 'the response is not an image that the browser can decode. Check that the tile URLs of the source give PNG, JPEG or WebP images.' : 'undecodable image', e), {final: true});
            }) : got as ImageBitmap | null;
            // (A format whose header `checkEncoded` does not read, such as AVIF, is checked once it is decoded.)
            if (image) try { checkEncoded(image, MAX_TILE_PIXELS, 'tile', req.url); } catch (e) { image.close(); throw e; }
            return {...st, image};
        } finally { this.images--; this.aborts.delete(req.id); }
    }

    /** Replaces a GeoJSON source's data. Its tiles are cut from this on demand. */
    /** (The part of the GeoJSON code loads first: a tile of the source that is asked for later waits for this data, see `part`.) */
    /** (In a projection of `addProjection`, the worker first makes the projection, see projection-handler.ts. A tile waits for that too.) */
    async setGeoJSON(source: string, data: unknown, options?: GeoJSONOptions, maxzoom?: number) {
        const g = await part('geojson'), crs = options?.crs && part('crs').then(p => p.crsReady(options.projection!, options.crs!));
        if (crs) { this.crsWaits.set(source, crs); await crs; }
        // (The filter and the clusterProperties are compiled after the awaits, when another map or render can have set its global state: #4376.)
        compileFor(this.states);
        this.geojson.set(source, g.prepareSource(data, options, maxzoom));
        // (The tiles that queries cut from the old data are not used again.)
        for (const key of this.asked.keys()) if (key.startsWith(GEOJSON_PREFIX + source + '/')) this.asked.delete(key);
    }
    private crsWaits = new Map<string, Promise<unknown>>();

    /** Starts to load the parts that the style of the map needs (see `partsFor` in engine.ts), before a tile needs one. */
    need(names: PartName[]) { for (const n of names) part(n); }

    /** GeoJSON tiles are addressed as geojson://source/z/x/y and built from memory, not fetched. */
    private async slice(url: string): Promise<TileLayers>;
    /** With `kept`: the entry of `asked` with the tile, which a later query of the same data takes again (#5383). */
    private async slice(url: string, kept: true): Promise<Asked>;
    private async slice(url: string, kept?: boolean): Promise<TileLayers | Asked> {
        const m = /^geojson:\/\/(.*)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)!, g = await part('geojson');
        const wait = this.crsWaits.get(m[1]);
        if (wait) await wait;
        // A gradient along a line needs to know how far along the whole line each piece of it is.
        const lines = this.bySource.get(m[1])?.filter(l => l.type === 'line') ?? [], metrics = lines.some(l => l.ramp);
        // (An offset of more than 8 pixels, or one that can change with the feature or the zoom, needs a larger buffer. `layerRules` has the same test.)
        const far = lines.some(({p: {offset: o}}) => o.dd || o.zoom || Math.abs(o.eval(0)) > 8);
        const data = this.geojson.get(m[1]) ?? NO_DATA, cut = () => g.sliceGeoJSON(data, +m[2], +m[3], +m[4], metrics, far);
        return kept ? this.entry(url + (metrics ? '?' : '') + (far ? '!' : ''), data, cut) : cut();
    }
    private fetchFn: typeof fetch;
    /** The PMTiles archives of this builder, which belongs to one map or one render. */
    readonly pm = newPMCache();
    constructor(fetchFn: typeof fetch = fetch) { this.fetchFn = withTimeout((...a) => fetchFn(...a)); }
    /** Replaces how this builder makes its requests (see requests.ts). Every request has the timeout of `withTimeout`. */
    setFetch(fetchFn: typeof fetch) { this.fetchFn = withTimeout(fetchFn); }

    /** The global state and the feature state of the map of this builder. */
    private states: MapStates = {g: {}, f: Object.create(null)};
    setFeatureState(source: string, states: FeatureStates, replace?: boolean) { mergeFeatureState(this.states.f, source, states, replace); }
    /** The slots of each image that is an SVG template, by the name of the image. */
    private templates: Record<string, string[]> = {};
    setTemplates(templates: Record<string, string[]>) { this.templates = templates; }
    setStyle(layers: LayerJSON[], state?: Record<string, unknown>) {
        this.states.g = state ?? {};
        compileFor(this.states);
        this.bySource.clear();
        // (The gathers of the outlines of the kept tiles were made for the roof shapes of the old style: #3829.)
        for (const e of this.asked.values()) e.near = undefined;
        geo.wanted = false;
        for (const json of layers) {
            const l = compileLayer(json);
            if (!l?.source) continue;
            if (JSON.stringify(json).includes('"feature-state"')) l.reads = l.sourceLayer ?? '';
            const list = this.bySource.get(l.source);
            if (list) list.push(l); else this.bySource.set(l.source, [l]);
        }
        // The code of `within` and `distance` starts to load with the style, and tiles and queries wait for it. A failed
        // load warns once, and the map draws on with false and NaN for the two (#1707).
        this.geo = geo.wanted ? this.loadGeo() : undefined;
        // The code of fill-extrusion-rounded-corner-distance, fill-rounded-corner-distance and `geometrySeed` loads in the same way. Without it, the corners stay sharp, and features have no seed.
        if (layers.some(l => (l.type === 'fill-extrusion' ? l.layout?.['fill-extrusion-rounded-corner-distance'] : l.type === 'fill' ? l.paint?.['fill-rounded-corner-distance'] : 0))) this.loadCorners();
        // And the code of fill-extrusion-roof-shape (#3814). Without it, the roofs stay flat.
        if (!roofs.code && layers.some(l => l.type === 'fill-extrusion' && l.layout?.['fill-extrusion-roof-shape'] != null && l.layout['fill-extrusion-roof-shape'] !== 'flat')) this.roofs = part('roofs').then(m => { roofs.code = m; }, (err: Error) => warnOnce(err.message.replace(/^\[map-jr-gl\] /, '')));
    }
    private corners?: Promise<void>;
    private loadCorners() { if (!corners.code) this.corners = part('corners').then(m => { corners.code = m; }, (err: Error) => warnOnce(err.message.replace(/^\[map-jr-gl\] /, ''))); }
    private roofs?: Promise<void>;
    private loadGeo() { return part('within').then(m => { geo.code = m; }, (err: Error) => warnOnce(err.message.replace(/^\[map-jr-gl\] /, ''))); }
    /** The load of the code of `within` and `distance`, when the style of this map uses one of them. */
    private geo?: Promise<void>;

    /**
     * Builds a tile. (`within` and `distance` see the tile through `geo.tile`, which is set right before.) A build that
     * fails would fail again on the same bytes, so its error is final: the engine does not build the tile again every 15 s (#4069).
     */
    private build(data: TileLayers, req: TileRequest): TileIR {
        try { return this.built(data, req); } catch (e) { throw final(e); }
    }
    private built(data: TileLayers, req: TileRequest): TileIR {
        geo.tile = req.at;
        let layers = this.bySource.get(req.source) ?? [];
        this.features.set(req.source + req.url + req.at, [...new Set(layers.map(L => L.reads))].map(l => l != null && data[l || GEOJSON_LAYER]?.features?.map(f => `\n${l}|${f.id}\n`)).join());
        trim(this.features, f => f.length, 200);
        if (req.state) layers = layers.filter(L => req.state!.layers.includes(L.id));
        const seed = this.seeds[req.source];
        return buildTile(data, req.z, layers, req.overscaled, this.states.f, this.templates, req.direct, req.maxZoom, seed && req.at ? {name: seed, at: req.at} : undefined, req.high, req.shown);
    }
    async loadIR(req: TileRequest): Promise<TileIR> {
        // (None of the features of the tile changed: it would be built as it is.)
        if (req.state?.changed?.every(c => this.features.get(req.source + req.url + req.at)?.includes(`\n${c}\n`) === false)) return {layers: {}, labels: Object.create(null), same: true};
        if (this.geo) await this.geo;
        await this.corners;
        await this.roofs;
        if (req.url.startsWith(GEOJSON_PREFIX)) return this.build(await this.slice(req.url), req);
        if (req.url.startsWith('contour://')) { const {layers, expires} = await this.contour(req.url); return {...this.build(layers, req), expires}; }
        const ac = new AbortController();
        this.aborts.set(req.id, ac);
        try {
            const key = req.source + '|' + req.url, n = this.forgotten;
            let bytes = req.again && this.recent.get(key) || null;
            const st: TileFetchState = {};
            if (!bytes) {
                const p = fetchTile(req.url, this.fetchFn, ac.signal, st, false, this.mlt.has(req.source) ? 'application/vnd.maplibre-tile' : undefined, this.pm);
                this.loading.set(key, p);
                try { bytes = await p; } finally { if (this.loading.get(key) === p) this.loading.delete(key); }
                if (req.near) this.post?.(key, bytes ?? new Uint8Array(0));
                // The server answered 304 (the browser hands over the cached tile with its same `ETag`): the built tile is good, as in MapLibre GL JS (`etagUnmodified`, #2238).
                if (bytes && req.etag && st.etag === req.etag) return {layers: {}, labels: Object.create(null), expires: st.expires, etag: st.etag, unchanged: true};
            }
            if (!bytes) return {layers: {}, labels: Object.create(null), expires: st.expires, etag: st.etag, empty: st.missing || req.url.startsWith(PM_PREFIX) || undefined};
            if (bytes.length) {
                await this.imagesFirst();
                // (A request that was canceled in the wait is not built.)
                ac.signal.throwIfAborted();
            }
            if (n === this.forgotten) this.remember(key, bytes);
            // (The decoded tile is kept for the builds and the queries that follow: a pointer over the map changes the
            // feature state again and again, and asks what is under it.)
            return {...bytes.length ? this.build(await this.layersOf(key, bytes, req, ac.signal), req) : {layers: {}, labels: Object.create(null)}, expires: st.expires, etag: st.etag};
        } finally {
            this.aborts.delete(req.id);
        }
    }

    /**
     * The decoded layers of a tile to build. Where the style has roof shapes on the source (#3814), each piece of a
     * building that the edge of the tile cut gets the points of the whole building (`outline`): from the tiles around
     * (`near`), and for a tile cut from an ancestor, from the ancestor that holds the building whole.
     */
    private async layersOf(key: string, bytes: Uint8Array, req: TileRequest, signal: AbortSignal): Promise<TileLayers> {
        const R = roofs.code, decode = await this.decoderFor(req.source);
        const names = R ? [...new Set((this.bySource.get(req.source) ?? []).filter(l => l.type === 'fill-extrusion' && (l.p.roofShape.dd || l.p.roofShape.zoom || l.p.roofShape.eval(0) !== 'flat')).map(l => l.sourceLayer ?? ''))] : [];
        if (!names.length) return (req.cut ? await this.cutEntry(key, bytes, req.source, req.cut, req.at!) : this.decoded(key, bytes, req.source, decode)).layers;
        const home = this.decoded(key, bytes, req.source, decode), near = req.near;
        // (The neighbors come from the tiles that this builder keeps, or else from the tile worker that fetches them, or else
        // from a request. A neighbor that is missing or fails leaves the flat roof on the pieces that reach into it.)
        if (near) await R!.gatherNear(home, names, near, signal, async (url, stop, stopped) => {
            const k = req.source + '|' + url, b = this.recent.get(k) ?? await Promise.race([stopped, this.loading.get(k) ?? this.neighbor(k, url, req.source, stop)]);
            return b?.length ? this.decoded(k, b, req.source, decode).layers : null;
        }, (name, f) => { // (A feature whose roof shape is flat in every layer of its source layer needs no neighbors, #3829.)
            const zs = req.overscaled && req.overscaled > req.z ? req.overscaled : req.z;
            return (this.bySource.get(req.source) ?? []).some(l => l.type === 'fill-extrusion' && (l.sourceLayer ?? '') === name && l.p.roofShape.eval(zs, f as any) !== 'flat');
        });
        signal.throwIfAborted();
        return req.cut ? (await part('geojson')).cutLayers(home.layers, req.cut, req.at!, R!.whole, names) : home.layers;
    }

    /** The bytes of a tile around a tile with roofs: from another tile worker (`share`), or else a request, whose bytes go to the others (`post`). */
    private async neighbor(key: string, url: string, source: string, stop: AbortSignal) {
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

    cancel(id: number) { this.aborts.get(id)?.abort(); }

    /**
     * Drops the kept tiles of one source, or of every source: the next load or query fetches them again.
     * (The elevation tiles of contour sources are dropped with any source.) With `shown`, the keys of the tiles that the
     * map shows now, it drops only what is past the limit, and none of these.
     */
    forget(source?: string, shown?: (string | undefined)[]) {
        if (shown) { this.shown = shown; return this.trimRecent(); }
        this.forgotten++;
        for (const key of this.loading.keys()) if (!source || key.startsWith(source + '|')) this.loading.delete(key);
        for (const key of this.recent.keys()) if (!source || key.startsWith(source + '|')) this.recent.delete(key);
        this.asked.clear();
        this.dems.clear();
    }
    private trimRecent() { trim(this.recent, b => b.length, 64, this.shown); }

    /** `key` is the name of the source, "|" and the URL of the tile. */
    private remember(key: string, bytes: Uint8Array) {
        this.recent.delete(key);
        this.recent.set(key, bytes);
        this.trimRecent();
    }

    /** Queries a tile's raw features. The tile is fetched if it is not already at hand; it need not be on screen. */
    /** (The filters of a question are compiled when it is answered: for the states of this map.) */
    private find(m: Parts['query'], data: Parameters<Parts['query']['queryTile']>[0], q: TileQuery, boxes?: TileBoxes) { compileFor(this.states); geo.tile = [q.z, q.x, q.y]; return m.queryTile(data, q, this.states.f[q.source], boxes); }
    /**
     * The tiles that were asked last, decoded, with the boxes of their features (see `queryTile`): a pointer that moves
     * over the map asks the same tile again and again, and reading the whole tile for each question took tens of
     * milliseconds. A build for feature state reads them too. An entry is that of the bytes that the worker has for the tile and of the ids of the source, so a
     * tile that was loaded again, or a source with another `promoteId`, is decoded again.
     */
    private asked = new Map<string, Asked>();
    async query(url: string, q: TileQuery): Promise<QueriedFeature[]> {
        // The code of the queries is a part that loads on demand (parts.ts): it loads while the tile is read.
        const code = part('query');
        // (A filter of the question can use them where the style does not.)
        if (!this.geo && /"(within|distance)"/.test(JSON.stringify(q.filter ?? null))) this.geo = this.loadGeo();
        if (this.geo) await this.geo;
        if (url.startsWith(GEOJSON_PREFIX)) { const m = await code, t = await this.slice(url, true); const boxes = t.again ? t.boxes : undefined; t.again = true; return this.find(m, t.layers, q, boxes); }
        if (url.startsWith('contour://')) return this.find(await code, (await this.contour(url)).layers, q);
        const key = q.source + '|' + url, n = this.forgotten;
        let bytes = this.recent.get(key);
        if (!bytes) {
            // A load that is canceled or fails does not answer the query: the query then fetches the tile itself. A tile that this fetch cannot get has no features (the map reports its own load of the tile, and one failed tile does not reject a query over many: #3983).
            const shared = this.loading.get(key), fetched = shared && await shared.catch(() => undefined) || await fetchTile(url, this.fetchFn, undefined, undefined, undefined, undefined, this.pm).catch(() => undefined);
            if (!fetched) return [];
            bytes = fetched;
            if (bytes.length) await this.imagesFirst();
            if (n === this.forgotten) this.remember(key, bytes);
        }
        if (!bytes.length) return [];
        let entry: Asked;
        // (Bytes that are not a tile, such as a page of HTML, have no features either: the map reports the tile when it loads it, and the other tiles answer the query, #5487.)
        try { entry = q.cut ? await this.cutEntry(key, bytes, q.source, q.cut, [q.z, q.x, q.y]) : this.decoded(key, bytes, q.source, await this.decoderFor(q.source)); } catch { return []; }
        return this.find(await code, entry.layers, q, entry.boxes);
    }
    /**
     * The decoder of a source: MapLibre Tiles (`encoding: 'mlt'`) are decoded by the part `mlt`, which loads when a tile of
     * such a source needs it (#1436), and other tiles are Mapbox Vector Tiles. A tile that is not valid MapLibre Tiles fails
     * alone, with a message that names the source.
     */
    private async decoderFor(source: string): Promise<Decoder> {
        if (!this.mlt.has(source)) return decodeVectorTile;
        const {decodeMLT} = await part('mlt');
        return (bytes, promoteId) => {
            try { return decodeMLT(bytes, promoteId); } catch (err) {
                // E1436: The decoder of MapLibre Tiles rejected the bytes of a tile, which are cut off or not in the encoding "mlt".
                // The tile is not drawn, and the other tiles of the source are not affected.
                const reason = String((err as Error)?.message ?? err);
                throw new Error(`[map-jr-gl] E1436 The source "${source}" has a tile that is not valid MapLibre Tiles (${reason}). The map skips this tile. Check that the tiles of the source are in the encoding "mlt".`);
            }
        };
    }
    /** The decoded tile of `decoded` with the features cut from `cut` (the ancestor whose bytes these are) to the tile `at`. */
    private async cutEntry(key: string, bytes: Uint8Array, source: string, cut: number[], at: number[]) {
        const decode = await this.decoderFor(source);
        const g = await part('geojson');
        return this.decoded(`${key}>${at}`, bytes, source, (b, id) => g.cutLayers(decode(b, id), cut, at));
    }
    /**
     * The decoded tile of `asked` for these bytes, which becomes the entry that was asked last. `decode` is that of the
     * source (`decoderFor`).
     */
    private decoded(key: string, bytes: Uint8Array, source: string, decode: Decoder) {
        // (An entry is for the bytes that were fetched last, and for the `promoteId` of the sources: `setContours` drops all.)
        return this.entry(key, bytes, () => { try { return decode(bytes, this.ids[source]); } catch (e) { throw final(e); } });
    }
    private entry(key: string, of: object, read: () => TileLayers): Asked {
        let entry = this.asked.get(key);
        this.asked.delete(key);
        if (entry?.of !== of) entry = {of, layers: read(), boxes: Object.create(null)};
        // (The entry that was asked last is the last of the map; the one asked longest ago goes.)
        this.asked.set(key, entry);
        if (this.asked.size > ASKED_TILES) this.asked.delete(this.asked.keys().next().value!);
        return entry;
    }
}

/** A tile that a query read (see `TileBuilder.asked`): `of` is the bytes or the data of the source that it was read from. */
type Asked = {of: object; layers: TileLayers; boxes: TileBoxes; /** The gather of the outlines of its buildings (see `layersOf`). */ near?: Promise<void>; /** A tile of a GeoJSON source gets its boxes at the second question: they cost more than one question saves. */ again?: boolean};
/** The data of a GeoJSON source that has none yet. */
const NO_DATA: [] = [];
type Decoder = (bytes: Uint8Array, promoteId?: string | Record<string, string>) => TileLayers;

/** Marks the error of a decode or a build as final: the same bytes would fail again (#4069). The engine reports it for each tile (`built`). */
const final = (e: unknown) => Object.assign(e instanceof Error ? e : new Error(String(e)), {final: true, built: true});

/** What the engine needs from wherever tiles are built. */
/** Feature states by "sourceLayer|id"; `null` means that the feature has no state any more. */
export type FeatureStates = Record<string, Record<string, unknown> | null>;
export interface TileBackend {
    setStyle(layers: LayerJSON[], state?: Record<string, unknown>): void;
    /** Tells the builder which requests the page wants to change, and how to ask the page. */
    setRequests(rules: RequestRules, ask: Ask): void;
    /** Fetches and decodes an elevation tile for the GPU and for 3D terrain. */
    loadElevation(req: ElevationRequest): Promise<ElevationTile | null>;
    /** Fetches and decodes a raster tile. */
    loadImage(req: ImageRequest): Promise<ImageTile>;
    /** Sets the data of a GeoJSON source. A worker answers once it has indexed the data (see `geojsonDone` of the engine). */
    setGeoJSON(source: string, data: unknown, options?: GeoJSONOptions, maxzoom?: number, packed?: () => Uint8Array | null): Promise<unknown> | void;
    /** Changes the feature state of one source ("sourceLayer|id" -> state, `null` removes it); `replace` drops the other states. */
    setFeatureState(source: string, states: FeatureStates, replace?: boolean): void;
    /** The slots of each image that is an SVG template. Tiles that are built later give each icon the name of its variant. */
    setTemplates(templates: Record<string, string[]>): void;
    /** The sources of contour lines, the `promoteId` of each vector source that has one, the vector sources of MapLibre Tiles, and the property of `geometrySeed` of each vector source that has one. */
    setContours(sources: Record<string, ContourConfig>, ids?: Record<string, string | Record<string, string>>, mlt?: string[], seeds?: Record<string, string>): void;
    /** The first bytes of a PMTiles archive, which the page has read already. */
    setHead(url: string, bytes: Uint8Array): void;
    /** The parts of the tile code that the style needs (see parts.ts): the builder starts to load them. */
    need(names: PartName[]): void;
    load(req: TileRequest): Promise<TileGL>;
    cancel(id: number): void;
    /** Drops the tile bytes that the builder keeps for one source, or for every source (see `refreshTiles`), or with `shown`, those that are past the limit and not of these tiles ("source|url"). */
    forget(source?: string, shown?: (string | undefined)[]): void;
    query(url: string, q: TileQuery): Promise<QueriedFeature[]>;
    /** The bytes of tiles that the tile workers of the map share (see `Hub`). */
    hub?: Hub;
}

/**
 * The bytes of the tiles of sources with roof shapes that the tile workers of a map share, by "source|url", so that each
 * tile is requested once (#3828): a worker that fetched a tile gives its bytes, and a worker that needs the tile for the
 * roofs of another waits for them. null: the request failed. An entry lives 10 seconds.
 */
export type Hub = Map<string, {p: Promise<Uint8Array | null>; done(b: Uint8Array | null): void; /** Resolved. */ s?: boolean}>;
/** The entry of a tile that a worker fetches now: one that waits already stays, so that the workers that wait on it get the bytes. */
const expect = (hub: Hub, key: string) => {
    const old = hub.get(key);
    if (old && !old.s) return old;
    let r!: (b: Uint8Array | null) => void;
    const e: NonNullable<typeof old> = {p: new Promise(x => r = x), done: b => { e.s = true; r(b); }};
    hub.set(key, e);
    // (The timer does not hold a Node process, such as server rendering or a test, open.)
    (setTimeout(() => { e.done(null); if (hub.get(key) === e) hub.delete(key); }, 1e4) as {unref?(): void}).unref?.();
    return e;
};

export class LocalBackend implements TileBackend {
    private builder = new TileBuilder();
    loadElevation(req: ElevationRequest) { return this.builder.loadElevation(req); }
    loadImage(req: ImageRequest) { return this.builder.loadImage(req); }
    setRequests(rules: RequestRules, ask: Ask) { this.builder.setFetch(fetchWith(() => rules, ask)); }
    setStyle(layers: LayerJSON[], state?: Record<string, unknown>) { this.builder.setStyle(layers, state); }
    setGeoJSON(source: string, data: unknown, options?: GeoJSONOptions, maxzoom?: number, packed?: () => Uint8Array | null) { const bytes = data === undefined ? packed?.() : null; return this.builder.setGeoJSON(source, bytes ? JSON.parse(new TextDecoder().decode(bytes)) : data, options, maxzoom); }
    setFeatureState(source: string, states: FeatureStates, replace?: boolean) { this.builder.setFeatureState(source, states, replace); }
    setTemplates(templates: Record<string, string[]>) { this.builder.setTemplates(templates); }
    setContours(sources: Record<string, ContourConfig>, ids?: Record<string, string | Record<string, string>>, mlt?: string[], seeds?: Record<string, string>) { this.builder.setContours(sources, ids, mlt, seeds); }
    setHead(url: string, bytes: Uint8Array) { this.builder.pm.heads.set(url, bytes); }
    need(names: PartName[]) { this.builder.need(names); }
    async load(req: TileRequest) {
        const tile = (await finish(await this.builder.loadIR(req), req)).tile;
        // (The build made each label with `Object.create(base)`. Placement reads one object of one shape faster, as for a tile from a worker, #3409.)
        for (const id in tile.labels) tile.labels[id] = tile.labels[id].map(labelShape);
        return tile;
    }
    cancel(id: number) { this.builder.cancel(id); }
    forget(source?: string, shown?: (string | undefined)[]) { this.builder.forget(source, shown); }
    query(url: string, q: TileQuery) { return this.builder.query(url, q); }
}

type Port = {postMessage(msg: any, transfer?: Transferable[]): void; onmessage: ((e: MessageEvent) => void) | null};

/** Talks to a tile worker over a MessagePort, so the engine can sit on the main thread or in its own worker. */
export class PortBackend implements TileBackend {
    private pending = new Map<number, {resolve(t: any): void; reject(e: Error): void}>();
    private nextQuery = -1;
    private port: Port;
    constructor(port: Port) {
        // (Structured clone refuses a Vue reactive proxy in the data of the page. Such a message goes as a JSON copy, #242.)
        this.port = {postMessage: (m, t) => { try { port.postMessage(m, t); } catch (e) { if ((e as Error).name !== 'DataCloneError') throw e; port.postMessage(JSON.parse(JSON.stringify(m)), t); } }, onmessage: null};
        port.onmessage = e => {
            // The worker asks about a request: pass the question on, and the answer back.
            // (The answer can carry the number that the engine gave the question. The worker must get its own number back:
            // each worker counts its questions separately.)
            // (In the worker of the engine `__DEV__` is false: the page of the map gives the texts.)
            if (__DEV__) fullTexts(e.data);
            if (e.data.type === 'warn') return warnOnce(e.data.msg);
            // The bytes of a tile for the roofs of other tiles (`Hub`): a worker gives them, or asks for them. The first that
            // asks for a tile that no worker fetches gets none, and fetches it.
            if (e.data.type === 'bytes') return void this.hub?.get(e.data.key)?.done(e.data.bytes);
            if (e.data.type === 'near') {
                const h = this.hub, got = h?.get(e.data.key);
                if (h && !got) expect(h, e.data.key);
                (got?.p ?? Promise.resolve(null)).then(bytes => port.postMessage({type: 'resourceResult', id: e.data.id, bytes}));
                return;
            }
            // A worker without `OffscreenCanvas` asks for the pixels of an image (#4994). The engine is then on the page, which has a canvas.
            if (e.data.type === 'pixels') {
                part('webp').then(m => m.pagePixels(e.data.bytes)).then(pixels => ({pixels}), (err): object => ({error: String(err.message)})).then(a => port.postMessage({...a, type: 'resourceResult', id: e.data.id}));
                return;
            }
            if (e.data.type === 'resource') {
                this.ask?.(e.data.url, e.data.kind).then(a => a, (err): RequestAnswer => ({error: String(err.message)})).then(a => port.postMessage({...a, type: 'resourceResult', id: e.data.id}, a.data ? [a.data] : []));
                return;
            }
            const p = this.pending.get(e.data.id);
            if (!p) return;
            this.pending.delete(e.data.id);
            if (e.data.error) { const {error, id, ...more} = e.data; p.reject(Object.assign(new Error(error), more)); }
            else if (e.data.tile) p.resolve({...e.data.tile, labels: unpackLabels(e.data.tile.labels)});
            else p.resolve(e.data.result);
        };
    }
    setStyle(layers: LayerJSON[], state?: Record<string, unknown>) { this.port.postMessage({type: 'style', layers, state}); }
    private ask?: Ask;
    setRequests(rules: RequestRules, ask: Ask) { this.ask = ask; this.port.postMessage({type: 'requests', rules}); }
    loadElevation(req: ElevationRequest): Promise<ElevationTile | null> {
        return this.send(req.id, {type: 'dem', req});
    }
    loadImage(req: ImageRequest): Promise<ImageTile> {
        return this.send(req.id, {type: 'image', req});
    }
    /** Sends a message whose answer has this id. */
    private send(id: number, m: object) { return new Promise<any>((resolve, reject) => { this.pending.set(id, {resolve, reject}); this.port.postMessage(m); }); }
    setGeoJSON(source: string, data: unknown, options?: GeoJSONOptions, maxzoom?: number, packed?: () => Uint8Array | null) {
        // (Data that cannot be copied throws here, before the promise, so that the engine reports it as before.)
        // (The bytes of `packGeoJSON` are encoded once for all tile workers; each worker gets its own copy and parses it, #878.)
        const id = this.nextQuery--, bytes = packed?.()?.slice();
        if (bytes) this.port.postMessage({type: 'geojson', id, source, bytes, options, maxzoom}, [bytes.buffer]);
        else this.port.postMessage({type: 'geojson', id, source, data, options, maxzoom});
        return new Promise((resolve, reject) => this.pending.set(id, {resolve, reject}));
    }
    setFeatureState(source: string, states: FeatureStates, replace?: boolean) { this.port.postMessage({type: 'featureState', source, states, replace}); }
    setTemplates(templates: Record<string, string[]>) { this.port.postMessage({type: 'templates', templates}); }
    setContours(sources: Record<string, ContourConfig>, ids?: Record<string, string | Record<string, string>>, mlt?: string[], seeds?: Record<string, string>) { this.port.postMessage({type: 'contours', sources, ids, mlt, seeds}); }
    setHead(url: string, bytes: Uint8Array) { this.port.postMessage({type: 'head', url, bytes}); }
    need(names: PartName[]) { this.port.postMessage({type: 'need', names}); }
    hub?: Hub;
    load(req: TileRequest) {
        // (The worker gives the bytes of a tile with roofs as soon as it has them, and a load that fails gives none.)
        const e = req.near && !req.again && this.hub && expect(this.hub, req.source + '|' + req.url);
        const p: Promise<TileGL> = this.send(req.id, {type: 'load', req});
        if (e) p.then(() => e.done(null), () => e.done(null));
        return p;
    }
    cancel(id: number) { this.port.postMessage({type: 'cancel', id}); }
    forget(source?: string, shown?: (string | undefined)[]) {
        this.port.postMessage({type: 'forget', source, shown});
        if (this.hub && !shown) for (const [k, e] of this.hub) if (!source || k.startsWith(source + '|')) { e.done(null); this.hub.delete(k); }
    }
    query(url: string, q: TileQuery) {
        const id = this.nextQuery--; // negative ids keep queries apart from tile requests
        return this.send(id, {type: 'query', id, url, q});
    }
}

/**
 * The bytes of the tiles that this worker has made since it collected its garbage, of which there is more. (Of the worker
 * and not of a map: the maps of a page share its heap.)
 */
let made = 0, rest: ReturnType<typeof setTimeout> | undefined;
/**
 * Collects the garbage of this tile worker after `ms` without another tile, once it has made tiles of `least` bytes
 * (#5510). Chromium collects a worker only when its heap has grown by a lot, and not because the worker rests: a map of
 * vector tiles with contour lines left tens of megabytes in each worker for as long as the page was open, and so did each map
 * that was destroyed. No API asks for a collection. But V8 collects all that it can before it refuses an array buffer
 * that it has no memory for, and Chromium refuses each one of 16 GB: this takes no memory, and 50 to 100 ms of this thread.
 * Firefox and Safari have a lower limit for the length, so they refuse it at once and collect nothing.
 *
 * Only for a map whose engine is on the page. V8 also drops the compiled code of the worker, and with the engine in a worker the
 * next map with vector tiles was then idle 300 to 400 ms later. With the engine on the page it was idle as soon as before.
 */
export function collect(ms: number, least: number) {
    if (made < least) return;
    clearTimeout(rest);
    rest = setTimeout(() => { made = 0; try { spare = new ArrayBuffer(2 ** 34); } catch { /* as intended */ } spare = undefined; }, ms);
}
/** (Read by nothing. Without it the build would leave the allocation out.) */
export let spare: ArrayBuffer | undefined;

/** Worker side of PortBackend. */
/** `page`: the engine of the map is on the page, so this worker collects its garbage (see `collect`). */
export function serveTiles(port: Port, page?: boolean) {
    // Questions about requests go over the port, to the engine, which asks the page.
    let rules: RequestRules | undefined, nextAsk = 0;
    const asked = new Map<number, (a: RequestAnswer) => void>();
    const builder = new TileBuilder(fetchWith(() => rules, (url, kind) => new Promise(done => { asked.set(++nextAsk, done); port.postMessage({type: 'resource', id: nextAsk, url, kind}); })));
    builder.share = key => new Promise(done => { asked.set(++nextAsk, a => done((a as {bytes?: Uint8Array | null}).bytes ?? null)); port.postMessage({type: 'near', id: nextAsk, key}); });
    builder.onPage = bytes => new Promise((done, fail) => { asked.set(++nextAsk, a => { const {pixels, error} = a as {pixels?: Pixels; error?: string}; if (pixels) done(pixels); else fail(new Error(error)); }); port.postMessage({type: 'pixels', id: nextAsk, bytes}); });
    builder.post = (key, bytes) => port.postMessage({type: 'bytes', key, bytes});
    const fail = (id: number, err: any) => port.postMessage({id, error: err.name === 'AbortError' ? 'aborted' : String(err.message), final: err.final, built: err.built, retryAfter: err.retryAfter, status: err.status, url: err.url});
    port.onmessage = async e => {
        const m = e.data;
        if (m.type === 'requests') rules = m.rules;
        else if (m.type === 'resourceResult') { asked.get(m.id)?.(m); asked.delete(m.id); }
        else if (m.type === 'style') builder.setStyle(m.layers, m.state);
        // (A failure, as of the part of the GeoJSON code, goes back to the engine, which reports it: #79.)
        else if (m.type === 'geojson') {
            try { await builder.setGeoJSON(m.source, m.bytes ? JSON.parse(new TextDecoder().decode(m.bytes)) : m.data, m.options, m.maxzoom); port.postMessage({id: m.id, result: null}); }
            catch (err) { port.postMessage({id: m.id, error: String((err as Error).message)}); }
        }
        else if (m.type === 'need') builder.need(m.names);
        else if (m.type === 'featureState') builder.setFeatureState(m.source, m.states, m.replace);
        else if (m.type === 'templates') builder.setTemplates(m.templates);
        else if (m.type === 'contours') builder.setContours(m.sources, m.ids, m.mlt, m.seeds);
        else if (m.type === 'head') builder.pm.heads.set(m.url, m.bytes);
        else if (m.type === 'cancel') builder.cancel(m.id);
        else if (m.type === 'forget') builder.forget(m.source, m.shown);
        else if (m.type === 'close') { port.onmessage = null; (port as any).close?.(); }
        else if (m.type === 'query') {
            builder.query(m.url, m.q).then(result => port.postMessage({id: m.id, result}), err => port.postMessage({id: m.id, error: String(err.message)}));
        } else if (m.type === 'dem' || m.type === 'image') {
            (m.type === 'dem' ? builder.loadElevation(m.req) : builder.loadImage(m.req)).then(result => port.postMessage({id: m.req.id, result}, !result ? [] : 'grid' in result ? [result.pixels.buffer, result.grid.h.buffer] : result.image ? [result.image] : []),
                err => fail(m.req.id, err));
        } else if (m.type === 'load') {
            clearTimeout(rest);
            try {
                const ir = await builder.loadIR(m.req), {tile, transfer} = await finish(ir, m.req).catch(e => { throw final(e); });
                for (const b of transfer) made += (b as ArrayBuffer).byteLength || 0; // (before they are transferred)
                port.postMessage({id: m.req.id, tile: {...tile, labels: packLabels(tile.labels)}}, transfer);
            } catch (err) {
                fail(m.req.id, err);
            }
            if (page) collect(2000, 1e6);
        }
    };
}
