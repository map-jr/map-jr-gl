// The part of style handling that the page needs: types, and turning a style into one that is ready for the
// engine (its sources and sprite found, its layers checked). The page script loads this file, so it must not import
// the expression compiler or the text shaper: those are for the engine and the tile workers.
import {httpError} from '../tiles/requests.ts';
import {MAX_GEOJSON_BYTES, MAX_JSON_BYTES, readJSON} from '../tiles/bounds.ts';
import type {GeoJSONOptions} from '../tiles/geojson.ts';
import {MERCATOR, projectionOf, typeOf, type TileMatrixSet} from '../geo/geo.ts';
// (The reader for PMTiles archives is loaded only for a style that has one: the page script stays small.)
import {isPmtiles} from './pmtiles-url.ts';
export {isPmtiles};
const PM_PREFIX = 'pmtiles://';
/** A URL of a custom protocol (`addProtocol`), which can have another URL inside: `cog://https://example.com/a.tif`. */
const CUSTOM = /^(?!https?:\/\/)[a-z][a-z0-9+.-]*:\/\//i;
/**
 * `url` as a complete URL: a relative URL is joined to `base`. A URL of a custom protocol stays as it is written,
 * because the URL parser removes the colon of the URL inside it (`cog://https//example.com/a.tif`).
 */
export const absolute = (url: string, base?: string) => !base || CUSTOM.test(url) ? url : new URL(url, base).href;
// The sources that the application passed, not the style: their relative URLs belong to the page (#5094). The objects
// themselves are marked, so that a source keeps what is cached by its object, and `getStyle()` does not show the mark.
export const fromApp = new WeakSet<object>();
export const fromPage = <T>(source: T): T => { if (source && typeof source === 'object') fromApp.add(source); return source; };
/** The base of the relative URLs of a source. */
export const baseOf = (source: any, styleBase?: string): string | undefined => fromApp.has(source) && globalThis.document?.baseURI || styleBase;
import type {ContourConfig} from '../tiles/contour.ts';

/** The font for labels when the style and the page name none that is available, as in MapLibre GL JS (the owner, 2026-12-25, #5221). */
export const DEFAULT_FONT = 'sans-serif';

/** The layer types that the library draws. (style.ts has the properties of each.) */
export const LAYER_TYPES = new Set(['background', 'fill', 'line', 'fill-extrusion', 'circle', 'heatmap', 'raster', 'hillshade', 'color-relief', 'symbol']);

export interface LayerJSON {
    /** The page changes the visibility of this layer: its tiles are built also while it is hidden (see `layerRules`). */
    keep?: boolean;
    id: string; type: string; source?: string; 'source-layer'?: string; minzoom?: number; maxzoom?: number;
    filter?: any; paint?: Record<string, any>; layout?: Record<string, any>; metadata?: Record<string, any>;
    /** A layer of the type "custom" of the compat entry: the object of the user (see `addLayer` in compat-map.ts). */
    implementation?: object;
}

/** The light on buildings, as in the style specification. The position is a distance, an azimuth and a polar angle. */
/** The root property `sky` of a style. Each value can be a zoom function or an expression. */
export interface Sky { 'sky-color'?: unknown; 'horizon-color'?: unknown; 'fog-color'?: unknown; 'sky-horizon-blend'?: unknown; 'horizon-fog-blend'?: unknown; 'fog-ground-blend'?: unknown; 'atmosphere-blend'?: unknown; 'space-color'?: unknown; 'star-intensity'?: unknown; 'milky-way-intensity'?: unknown }
export interface Light { anchor?: 'map' | 'viewport'; position?: unknown; color?: unknown; intensity?: unknown; 'ambient-color'?: unknown; 'ambient-intensity'?: unknown }

export interface SourceInfo {
    type: 'vector' | 'raster' | 'raster-dem' | 'geojson' | 'contour' | 'image' | 'video' | 'canvas';
    /**
     * Image, video and canvas sources: the picture's address (none for a video or a canvas, whose frames the page sends)
     * and where its corners go (top left, top right, bottom right, bottom left; longitude, latitude).
     */
    url?: string; coordinates?: [number, number][];
    /** Contour sources: how to derive lines from their elevation source. */
    contour?: ContourConfig;
    /** GeoJSON sources carry their data; it is handed to the tile workers, which cut tiles from it. */
    data?: unknown; /** GeoJSON sources: clusters and the id property. */ options?: GeoJSONOptions; tiles: string[]; minzoom: number; maxzoom: number; tileSize: number; attribution?: string; /** A PMTiles archive: its URL and its first bytes (header and root directory). */ head?: {url: string; bytes: Uint8Array}; /** The rows of tiles are counted from the south (`scheme: 'tms'`). */ tms?: boolean; /** Vector sources: the ids of `vector_layers` of the TileJSON (for the compat entry). */ layerIds?: string[]; encoding?: 'terrarium' | 'mapbox' | number[]; /** A vector source of MapLibre Tiles (`encoding: 'mlt'`). */ mlt?: true; /** A vector source with `sparse: true`: a tile that the server does not have (404, or none in a PMTiles archive) is drawn from its nearest ancestor (#2761). */ sparse?: true;
    /** Vector sources: the property that gives the id of a feature, or such a property for each source layer. */
    promoteId?: string | Record<string, string>;
    /** Vector sources with `geometrySeed`: the name of the property that each polygon gets (see `seedParts` in tile.ts). */
    seed?: string;
    /** The area that has tiles: west, south, east, north. A tile outside it is not requested. */
    bounds?: number[];
}

/** A style with everything network-dependent already resolved, so it can be posted to a worker as plain JSON. */
export interface FontSource { family: string; src: string; weight?: string | number; style?: string; unicodeRange?: string; /** The `text-font` name that the face is for, for messages. */ name?: string }
/** The web fonts of `font-faces` of the style specification: a URL or a list of `{url, 'unicode-range'}`, by `text-font` name. */
export type FontFaces = Record<string, string | {url: string; 'unicode-range'?: string[]}[]>;

/** The font files of `font-faces`, one for each URL, with relative URLs joined to `base`. */
export function fontFaces(faces: FontFaces | undefined, base?: string): FontSource[] {
    const fonts: FontSource[] = [];
    if (!faces || typeof faces !== 'object' || Array.isArray(faces)) return fonts;
    for (const name in faces) {
        const value = faces[name], face = parseFontName(name);
        for (const entry of Array.isArray(value) ? value : [{url: value} as {url: string; 'unicode-range'?: string[]}]) {
            if (typeof entry?.url !== 'string') continue;
            // (A face whose URL or unicode-range cannot be read is left out, and the other faces load; #4070.)
            const range = entry['unicode-range'], src = base ? joined(entry.url, base) : entry.url;
            if (src === undefined || range != null && !Array.isArray(range)) { console.warn(`[map-jr-gl] E24070 font-faces: the face of "${name}" has a "url" that is not a URL or a "unicode-range" that is not a list, and it is left out. Correct that face.`); continue; }
            fonts.push({...face, name, src, unicodeRange: range?.join(', ')});
        }
    }
    return fonts;
}
export interface ResolvedStyle { layers: LayerJSON[]; /** The `raster-fade-duration` of a raster layer that gives none, in ms (set by the map, see `rasterFade` of map.ts). */ rasterFade?: number; /** The sources whose raster tiles show at once, whatever the layers give (see `sourceFade` of map.ts; #3535). */ noFade?: string[]; /** The sources with `preload: true`, which load the tiles of the view also when no visible layer draws them (see `frame` of engine.ts; #4862). */ preload?: string[]; sources: Record<string, SourceInfo>; unsupported: string[]; /** The URL of the glyph files of the style, with `{fontstack}` and `{range}`. */ glyphs?: string; /** A source is still on its way (see `Partial`): the map is not idle. */ waiting?: boolean; sprite?: string; fonts?: FontSource[];
    /** The names of the images in `metadata["map-jr:images"]` of the style: they win over the sprite images of the same name (#1199). */
    own?: string[];
    /** 3D terrain: the raster-dem source that shapes the ground, and how much to exaggerate it. */
    terrain?: {source: string; exaggeration: number};
    /** The root property `projection` of the style, with the `type` of `typeOf` of geo.ts (see `globeStops` there). */
    projection?: {type?: unknown};
    /** For an engine in a worker: the GLSL and the `definition` of the projection of `addProjection` that reprojects Mercator tiles (see `flatOf` of reproject.ts). */
    flat?: {name: string; pre?: string; glsl: string; d?: string};
    /** The light on buildings (the `light` of the style). */
    light?: Light;
    /** The sky above the horizon and the fog on the ground (the `sky` of the style). */
    sky?: Sky;
    /** The root property `transition` of the style (#960). */
    transition?: {duration?: number; delay?: number};
    /** Global state: the values `global-state` expressions read. */
    state?: Record<string, unknown> }

/**
 * Splits a style font name such as "Open Sans Semibold Italic" into a CSS family, weight and style, so text can be drawn
 * with ordinary web fonts. The same split is applied to `text-font` values and to the names in a style's `font-faces`.
 */
export function parseFontName(name: string): {family: string; weight: number; style: 'normal' | 'italic'} {
    const n = name.toLowerCase();
    const weight = /black|heavy/.test(n) ? 900 : /(extra|ultra) ?bold/.test(n) ? 800 : /semi ?bold|demi/.test(n) ? 600 : /bold/.test(n) ? 700 :
        /medium/.test(n) ? 500 : /thin|hairline/.test(n) ? 100 : /(extra|ultra) ?light/.test(n) ? 200 : /light/.test(n) ? 300 : 400;
    const family = name.replace(/\b(thin|hairline|extra ?light|ultra ?light|light|regular|normal|book|medium|semi ?bold|demi ?bold|demi|extra ?bold|ultra ?bold|bold|black|heavy|italic|oblique)\b/gi, '').replace(/\s+/g, ' ').trim().replace(/["\\|]/g, '');
    return {family, weight, style: /italic|oblique/.test(n) ? 'italic' : 'normal'};
}

/** The fields of a font key (see `fontKey`): a name of the stack can contain "|", so only the first two separate fields. */
export function splitFontKey(key: string): [variant: string, family: string, stack: string | undefined] {
    const a = key.indexOf('|'), b = key.indexOf('|', a + 1);
    return a < 0 ? [key, '', undefined] : b < 0 ? [key.slice(0, a), key.slice(a + 1), undefined] : [key.slice(0, a), key.slice(a + 1, b), key.slice(b + 1)];
}
/** The CSS generic family keywords: a `text-font` name that is one of them stays unquoted, so that it names the fonts of the system. */
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|math|emoji|fangsong|ui-serif|ui-sans-serif|ui-monospace|ui-rounded)$/i;
/**
 * Whether the first name of a font stack is a generic family keyword ("system-ui Bold,Noto Sans Regular"): the browser draws
 * such a stack, and no glyph file of it is requested (#5098).
 */
export const startsGeneric = (stack: string) => GENERIC.test(parseFontName(stack.split(',')[0]).family);
/**
 * The CSS family list of a font stack ("Segoe UI Semibold,system-ui" -> `"Segoe UI", system-ui`): each name without its
 * weight and style words, in order, once each, quoted unless it is a generic family keyword.
 */
export function cssFamilies(stack: string): string {
    const out = new Set<string>();
    for (const name of stack.split(',')) {
        const f = parseFontName(name).family;
        if (f) out.add(GENERIC.test(f) ? f.toLowerCase() : `"${f}"`);
    }
    return [...out].join(', ');
}
/** "Open Sans Semibold Italic" -> "italic 600|Open Sans|Open Sans Semibold Italic": CSS style and weight of the first name, its family, and the font stack (for the CSS family list and the glyph files of the style). */
export function fontKey(names: unknown): string {
    const f = parseFontName(String(Array.isArray(names) ? names[0] : names));
    return (f.style === 'italic' ? 'italic ' : '') + f.weight + '|' + f.family + '|' + (Array.isArray(names) ? names.join(',') : names);
}

/**
 * A layer with `ref` (a legacy form) takes `type`, `source`, `source-layer`, `minzoom`, `maxzoom`, `filter` and
 * `layout` from the layer that it names, and loses `ref`, as in MapLibre GL JS (`derefLayers`, #1814). The layer gets
 * its own copy of `layout`, so that `setLayoutProperty` of one layer does not change the other. A layer whose `ref`
 * names no layer, or a layer that has `ref` itself (a chain or a cycle, which MapLibre GL JS rejects), keeps `ref`.
 * The input is not changed.
 */
export function derefLayers(layers: any[]) {
    const byId = new Map(layers.map(l => [l?.id, l]));
    return layers.map(l => {
        const parent = l?.ref !== undefined && byId.get(l.ref);
        if (!parent || parent.ref !== undefined) return l;
        const {ref, ...r} = l;
        for (const k of ['type', 'source', 'source-layer', 'minzoom', 'maxzoom', 'filter', 'layout']) if (k in parent) r[k] = k === 'layout' ? {...parent[k]} : parent[k];
        return r;
    });
}

/** What the network gave for a source of a style (its TileJSON, its GeoJSON, the header of its archive), by source object. */
const told = new WeakSet<object>();
// Contour sources that were warned about for a missing `thresholds`, one time for each source object (#1229).
const noThresholds = new WeakSet<object>();
const noMissing = new WeakSet<object>();
/**
 * The network data of the sources of the maps of the page, by source object, for as long as that object lives (a
 * WeakMap). A render of the server passes a map of its own to `resolveStyle`, so that its limits hold (#3219).
 */
export type Fetched = WeakMap<object, {url: string; p: Promise<any>; v?: any; err?: any; /** The data from before a `setData` with this URL (see `share`). */ old?: any; told?: WeakSet<object>; late?: () => void; ac?: AbortController; maps?: Set<AbortSignal>}>;
const fetched: Fetched = new WeakMap();
/**
 * Puts a request that the map makes itself (`setData` with a URL) in the place of the kept result of a source. `p` never rejects. Until
 * it ends, a change of the style draws `old`, the data that the source had, and the map is not idle (#5745).
 */
export function share(raw: object, url: string, p: Promise<unknown>, old: unknown) {
    const m: ReturnType<Fetched['get']> = {url, p, old};
    fetched.set(raw, m);
    p.then(v => { m.v = v; m.old = undefined; m.late?.(); });
}
/** What the map has for a source with this URL: its data or else the data from before, and the request of a style that is on its way. */
export function before(raw: object, url: string): {old?: unknown; done?: boolean; p?: Promise<unknown>} {
    const m = fetched.get(raw);
    return m?.url === url ? {old: m.v ?? m.old, done: m.v !== undefined, p: m.ac && m.p} : {};
}
/** The kept result of a source for this URL, or undefined when the map has none (yet) or has it for another URL. */
export function kept(raw: object, url: string): unknown { const m = fetched.get(raw); return m?.url === url ? m.v : undefined; }
/** Whether the request that a style made for a source has failed. (The request of `share` never does.) */
export function failed(raw: object): boolean { return !!fetched.get(raw)?.err; }
/** The request of a source for this URL, on its way or answered, or undefined when the map has made none. */
export function asked(raw: object, url: string): Promise<unknown> | undefined { const m = fetched.get(raw); return m?.url === url ? m.p : undefined; }
/** For a change of a style that is in use: a source whose data is not there yet is left out, and `late` is called when it is. */
export interface Partial { late(): void; fail(error: unknown): void }
const SKIP = Symbol();
/**
 * The network data of a source, fetched one time for the source object and its URL. A change of the style then
 * resolves without a request. With `partial`, a source that is still on its way gives SKIP. Maps with the same source
 * object share its request: it ends when `gone` of each map that waits for it has aborted, and a later map asks again (#5742).
 */
function once(fetched: Fetched, raw: object, url: string, load: (signal: AbortSignal) => Promise<any>, partial?: Partial, fail?: (error: unknown) => void, gone?: AbortSignal): any {
    let m = fetched.get(raw);
    if (m?.url !== url) {
        const ac = new AbortController(), made: NonNullable<typeof m> = m = {url, p: load(ac.signal), ac, maps: new Set()};
        fetched.set(raw, m);
        m.p.then(v => { made.v = v; made.late?.(); }, e => { made.err = e ?? 1; made.late?.(); });
    }
    const {ac, maps, p} = m;
    if (gone && maps && m.v === undefined && !m.err && !maps.has(gone)) {
        const end = () => { maps.delete(gone); if (!maps.size) { if (fetched.get(raw)?.ac === ac) fetched.delete(raw); ac!.abort(); } }, off = () => gone.removeEventListener('abort', end);
        maps.add(gone);
        if (gone.aborted) end(); else gone.addEventListener('abort', end);
        p.then(off, off); // (the map does not hold data that a later style no longer has)
    }
    // A failed request is not made again for the same source object, and each map hears of it one time, as in MapLibre
    // GL JS (#809). A new source object (a new style) makes a new request. Without `fail`, the whole style fails, and
    // a later call tries again.
    const report = (f: (e: unknown) => void, e: unknown) => { const t = m!.told ??= new WeakSet(); if (!t.has(f)) { t.add(f); f(e); } return SKIP; };
    if (!partial) return fail ? m.p.catch(e => report(fail, e)) : m.p.catch(e => { fetched.delete(raw); throw e; });
    if (m.err) return report(partial.fail, m.err);
    if (m.v === undefined) { m.late = partial.late; return m.old ?? SKIP; }
    return m.v;
}

/**
 * With `fail`, a source that cannot be used (its request failed, or it has no tiles) is reported to that function and
 * left out: the other sources and their layers are drawn. Without it, such a source makes the whole style fail.
 */
export async function resolveStyle(style: any, fetchFn: typeof fetch = (...a) => fetch(...a), base?: string, partial?: Partial, fail = partial?.fail, geojsonBuffer?: number, sparse = true, cache = fetched, gone?: AbortSignal): Promise<ResolvedStyle> {
    const bad = (error: unknown): typeof SKIP => { if (!fail) throw error; fail(error); return SKIP; };
    // A source that cannot be used: each map (its `fail`) hears of it one time for the source object.
    const badOnce = (raw: object, error: () => Error) => {
        if (!fail) throw error();
        let m = cache.get(raw);
        if (m?.url !== '') cache.set(raw, m = {url: '', p: Promise.resolve(), err: 1});
        const t = m.told ??= new WeakSet();
        if (!t.has(fail)) { t.add(fail); fail(error()); }
    };
    // (With `partial` or `fail`, `once` reports a failure itself, one time for each map.)
    // (A failure names its source in `sourceId`: the map gives it to the `error` event, as MapLibre GL JS does.)
    const get = (raw: object, url: string, load: (fetchFn: typeof fetch) => Promise<any>, sourceId: string) => {
        const named = (signal: AbortSignal) => load((u, init) => fetchFn(u, {...init, signal})).catch(e => { throw e instanceof Error ? Object.assign(e, {sourceId}) : e; });
        return partial || fail ? once(cache, raw, url, named, partial, fail, gone) : once(cache, raw, url, named);
    };
    if (typeof style === 'string') {
        const url = absolute(style, base);
        const res = await fetchFn(url);
        if (!res.ok) throw httpError('style', url, res.status);
        base = url;
        style = await readJSON(res, MAX_JSON_BYTES, 'style', url);
    }
    // A source or a layer that is not an object is left out with a message, and the rest of the style is used (#653).
    const isObject = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
    const badSources = Object.keys(style.sources ?? {}).filter(sourceId => !isObject(style.sources[sourceId]));
    const badLayers = Array.isArray(style.layers) ? style.layers.flatMap((l: unknown, index: number) => isObject(l) ? [] : [index]) : [];
    if (badSources.length || badLayers.length) {
        for (const sourceId of badSources) bad(new Error(`[map-jr-gl] E1613 The source "${sourceId}" is not an object. Give it an object with "type", or remove it from "sources".`));
        for (const index of badLayers) bad(new Error(`[map-jr-gl] E11613 The layer at index ${index} of "layers" is not an object. Give it an object with "id" and "type", or remove it.`));
        style = {...style, sources: Object.fromEntries(Object.entries(style.sources ?? {}).filter(([, s]) => isObject(s))), layers: style.layers.filter(isObject)};
    }
    // The sources are asked for at the same time: each TileJSON, GeoJSON file or archive header is a request of its own.
    const sources: Record<string, SourceInfo> = Object.create(null), raws = Object.entries<any>(style.sources ?? {});
    const made = await Promise.all(raws.map(async ([name, raw]): Promise<SourceInfo | undefined> => {
        const from = baseOf(raw, base);
        if (raw.type === 'geojson') {
            let data = raw.data;
            if (typeof data === 'string') {
                const url = absolute(data, from);
                data = await get(raw, url, async fetchFn => {
                    const res = await fetchFn(url);
                    if (!res.ok) throw httpError('GeoJSON', url, res.status);
                    return readJSON(res, MAX_GEOJSON_BYTES, 'GeoJSON', url);
                }, name);
                if (data === SKIP) return;
            }
            // (`geojsonBuffer` is the buffer of a source that gives none: 128 in the compat entry, as in MapLibre GL JS.)
            // (The tile workers cut the features in the projection of the map. A projection of `addProjection` goes with its
            // `definition`, from which the projection handler of the workers makes it: see projection-handler.ts.)
            const P = projectionOf(typeOf(style.projection)), crs = P.c, projection = P === MERCATOR ? undefined : P.name;
            const buffer = raw.buffer ?? geojsonBuffer, tolerance = raw.tolerance;
            const heightMode = raw.heightMode === 'ground' || raw.heightMode === 'absolute' ? raw.heightMode : undefined;
            return {type: 'geojson', data, options: raw.cluster || raw.promoteId || raw.filter || raw.generateId || buffer !== undefined || tolerance !== undefined || projection || heightMode ? {projection, crs, filter: raw.filter, buffer, tolerance, cluster: raw.cluster, clusterRadius: raw.clusterRadius, clusterMaxZoom: raw.clusterMaxZoom, clusterMinPoints: raw.clusterMinPoints, clusterProperties: raw.clusterProperties, promoteId: raw.promoteId, generateId: raw.generateId, heightMode} : undefined, tiles: [`geojson://${name}/{z}/{x}/{y}`], minzoom: 0, maxzoom: raw.maxzoom ?? 18, tileSize: 512, attribution: raw.attribution};
        }
        if ((raw.type === 'image' && raw.url || raw.type === 'video' && raw.urls?.length || raw.type === 'canvas' && raw.canvas) && raw.coordinates?.length === 4) {
            return {type: raw.type, url: raw.url && absolute(raw.url, from), coordinates: raw.coordinates, tiles: [], minzoom: 0, maxzoom: 22, tileSize: 512};
        }
        if (raw.type !== 'vector' && raw.type !== 'raster' && raw.type !== 'raster-dem') return;
        if (!raw.tiles && !raw.url) {
            // (Reported one time for the source object to each map, not again for each change of the style; #855.)
            badOnce(raw, () => new Error(`[map-jr-gl] E10063 The source "${name}" has no "tiles" and no "url". Give it one of them.`));
            return;
        }
        // An empty tile (HTTP 204, or no tile in a PMTiles archive) is blank, as in MapLibre GL JS 6.17, which does not read
        // `emptyResponse`. The value "missing" warns one time for each source object (#1695).
        if (raw.emptyResponse === 'missing' && !noMissing.has(raw)) { noMissing.add(raw); console.warn(`[map-jr-gl] E1695 The source "${name}": "emptyResponse": "missing" has no effect, and an empty tile draws nothing, as in MapLibre GL JS. Remove "emptyResponse".`); }
        let src = raw;
        if (typeof src.url === 'string' && isPmtiles(src.url)) {
            // A PMTiles archive: its header supplies the zoom range, and tiles are addressed inside the archive.
            const at = src.url.startsWith(PM_PREFIX) ? src.url.slice(PM_PREFIX.length) : src.url, file = from ? new URL(at, from).href : at;
            const info = await get(raw, file, async fetchFn => (await import('../tiles/pmtiles-info.ts')).archive(file, fetchFn).info(), name);
            if (info === SKIP) return;
            src = {minzoom: info.minzoom, maxzoom: info.maxzoom, ...info.bounds && {bounds: info.bounds}, attribution: info.attribution, ...raw, tiles: [`${PM_PREFIX}${file}/{z}/{x}/{y}`], head: info.head && {url: file, bytes: info.head}};
        } else if (!src.tiles && src.url) {
            const url = absolute(src.url, from);
            const json = await get(raw, url, async fetchFn => {
                const res = await fetchFn(url);
                if (!res.ok) throw httpError('source', url, res.status);
                const j = await readJSON(res, MAX_JSON_BYTES, 'source', url);
                // (A TileJSON without a list of tile URLs fails here, so that only its source is left out; #4070.)
                tileList(j?.tiles, url, name);
                return j;
            }, name);
            if (json === SKIP) return;
            // (A key of the source that is undefined is not set, so the TileJSON's value stays, for example its `sparse: false`.)
            src = {...json, ...Object.fromEntries(Object.entries(raw).filter(([k, v]) => k !== 'url' && v !== undefined))};
            src.tiles = tileList(src.tiles, url, name);
        } else {
            try { src = {...src, tiles: tileList(src.tiles, from, name)}; } catch (err) { badOnce(raw, () => err as Error); return; }
        }
        return {
            type: raw.type, tiles: src.tiles, minzoom: src.minzoom ?? 0, maxzoom: src.maxzoom ?? (raw.type === 'vector' ? 14 : 22),
            tileSize: raw.type === 'vector' ? 512 : src.tileSize ?? 512, attribution: src.attribution, tms: src.scheme === 'tms', bounds: src.bounds,
            // (From the source or from its TileJSON. For `encoding: 'custom'`, the factors of red, green and blue and the shift:
            // the engine checks them, see `setStyle` there.)
            encoding: raw.type !== 'raster-dem' ? undefined : src.encoding === 'custom' ? [src.redFactor ?? 1, src.greenFactor ?? 1, src.blueFactor ?? 1, src.baseShift ?? 0] : src.encoding === 'terrarium' ? 'terrarium' : 'mapbox',
            head: src.head,
            // (A vector source with `encoding: 'mlt'`, from the source or its TileJSON: the part `mlt` of the worker decodes its tiles; #1436.)
            mlt: raw.type === 'vector' && src.encoding === 'mlt' || undefined,
            promoteId: raw.type === 'vector' ? raw.promoteId : undefined,
            seed: raw.type !== 'vector' ? undefined : raw.geometrySeed === true ? '$seed' : typeof raw.geometrySeed === 'string' && raw.geometrySeed || undefined,
            // (`sparse` is the default of a vector source that does not set it, from the style or its TileJSON: true in the main entry
            // and false in the compat entry, as in the style specification and MapLibre GL JS; #4316.)
            sparse: raw.type === 'vector' && (src.sparse ?? sparse) === true || undefined,
            layerIds: Array.isArray(src.vector_layers) ? src.vector_layers.map((l: any) => String(l?.id)) : undefined,
        };
    }));
    // (In the order of the style, whichever answer came first.)
    raws.forEach(([name], i) => { if (made[i]) sources[name] = made[i]!; });
    // Contour sources (an extension to the style specification) are resolved last: each needs its elevation source.
    for (const [sourceId, raw] of Object.entries<any>(style.sources ?? {})) {
        if (raw.type !== 'contour') continue;
        const dem = sources[raw.source];
        if (!dem || dem.type !== 'raster-dem') { bad(new Error(`Contour source "${sourceId}" needs "source" to name a raster-dem source`)); continue; }
        const zooms = Object.keys(raw.thresholds ?? {}).map(Number), P = projectionOf(typeOf(style.projection)), b = Array.isArray(dem.bounds) && dem.bounds.length === 4 && dem.bounds.every(Number.isFinite) ? dem.bounds : undefined;
        // (A style can come from the compat entry or a URL, so this is not a check of `src/page/mistakes.ts`.)
        if (!zooms.length && !noThresholds.has(raw)) { noThresholds.add(raw); console.warn(`[map-jr-gl] E1612 The contour source "${sourceId}" has no "thresholds", so it draws no lines. Give it intervals for each zoom level, for example "thresholds": {"11": [200, 1000], "14": [50, 200]}.`); }
        sources[sourceId] = {
            type: 'contour', tiles: [`contour://${sourceId}/{z}/{x}/{y}`], minzoom: Math.max(0, Math.min(...zooms, 24)), maxzoom: raw.maxzoom ?? 15, tileSize: 512, attribution: dem.attribution, bounds: dem.bounds,
            contour: {
                bounds: b && [P.x(b[0], b[3]), P.y(b[0], b[3]), P.x(b[2], b[1]), P.y(b[2], b[1])],
                tiles: dem.tiles, tms: dem.tms, encoding: dem.encoding ?? 'mapbox', demMaxzoom: dem.maxzoom, demMinzoom: dem.minzoom, thresholds: raw.thresholds ?? {}, multiplier: raw.multiplier ?? 1,
                overzoom: raw.overzoom ?? 1, contourLayer: raw.contourLayer ?? 'contours', elevationKey: raw.elevationKey ?? 'ele', levelKey: raw.levelKey ?? 'level',
            },
        };
    }
    const unsupported = new Set<string>();
    // (A layer whose `ref` names no layer, or a layer with `ref`, is left out with a message, one time for each map and layer object, #1814.)
    const layers: LayerJSON[] = derefLayers(style.layers).filter(l => {
        if (l.ref !== undefined) return badOnce(l, () => new Error(`[map-jr-gl] E2033 The layer "${l.id}": "ref" names "${l.ref}", which is not a layer that has no "ref" of its own. Name such a layer, or give "type" and "source".`)), false;
        const ok = !!l.implementation || LAYER_TYPES.has(l.type) && (l.type === 'background' || !!sources[l.source!]);
        if (!ok && !LAYER_TYPES.has(l.type)) unsupported.add(l.type);
        return ok;
    });
    // A style has one sprite (a URL) or a list of sprites with ids. A list goes to the engine as text (see loadIcons).
    // An empty URL is no sprite, as in MapLibre GL JS (#760).
    const spriteURL = (u: string) => absolute(u, base);
    const sprite = typeof style.sprite === 'string' ? style.sprite ? spriteURL(style.sprite) : undefined
        : Array.isArray(style.sprite) && style.sprite.length ? JSON.stringify(style.sprite.flatMap((s: {id: string; url: string}, index: number) => {
            // (An entry without a string "url" is left out, and the other sprites load; #4070.)
            if (typeof s?.url === 'string') return [{id: s.id, url: spriteURL(s.url)}];
            console.warn(`[map-jr-gl] E34070 The entry at index ${index} of "sprite" has no "url", and it is left out. Give each entry an "id" and a "url".`);
            return [];
        })) : undefined;
    const fonts = fontFaces(style['font-faces'], base);
    const rawTerrain = (style as any).terrain;
    const terrain = rawTerrain?.source && sources[rawTerrain.source]?.type === 'raster-dem' ? {source: rawTerrain.source as string, exaggeration: rawTerrain.exaggeration ?? 1} : undefined;
    // `state` in a style gives each property a default; values set at runtime arrive already resolved.
    const rawState = (style as any).state as Record<string, any> | undefined;
    const state = rawState && Object.fromEntries(Object.entries(rawState).map(([k, v]) => [k, v && typeof v === 'object' && 'default' in v ? v.default : v]));
    // (A relative URL: joined by hand, because `{fontstack}` must stay as it is.)
    const g = style.glyphs, glyphs = typeof g !== 'string' ? undefined : /^[a-z][a-z0-9+.-]*:/i.test(g) || !base ? g : g.startsWith('//') ? new URL(base).protocol + g : g[0] === '/' ? new URL(base).origin + g : base.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + g;
    const given = (style as any).metadata?.['map-jr:images'], own = given && typeof given === 'object' && !Array.isArray(given) ? Object.keys(given).slice(0, 500) : undefined;
    return {layers, sources, unsupported: [...unsupported], sprite, own, glyphs, fonts, terrain, state, light: (style as any).light, sky: (style as any).sky, transition: (style as any).transition, projection: style.projection && {...style.projection, type: typeOf(style.projection)}, waiting: partial && Object.keys(style.sources ?? {}).some(id => { const m = cache.get(style.sources[id]); return m && (sources[id] ? m.old && m.late && m.v === undefined : !m.err); })};
}

/** `url` joined to `base`, or undefined when it is not a URL. */
function joined(url: string, base: string, decode?: boolean): string | undefined {
    try { const href = new URL(url, base).href; return decode ? decodeURI(href) : href; } catch { return undefined; }
}

/** The tile URLs of a source, joined to `base`; a value that is not a list of URLs throws an error that names the source (#4070). */
function tileList(tiles: unknown, base: string | undefined, name: string): string[] {
    const list = Array.isArray(tiles) && tiles.every(t => typeof t === 'string') ? tiles.map(t => CUSTOM.test(t) || !base ? t : joined(t, base, true)) : null;
    if (!list || list.some(t => t === undefined)) throw new Error(`[map-jr-gl] E14070 The source "${name}" has no list of tile URLs in "tiles". Give "tiles" as a list of URLs, in the style or in its TileJSON.`);
    return list as string[];
}

/** The URL of a tile. `grid` is the tile grid of a projection of `addProjection`, in which `{bbox}` is given. */
export function tileURL(src: SourceInfo, z: number, x: number, y: number, ratio = 1, grid?: TileMatrixSet) {
    // `{bbox-epsg-3857}` is for WMS servers: the edges of the tile in meters of Web Mercator (west, south, east, north).
    // `{bbox}` is the same in the projection of the map, as in MapLibre GL JS 6: in the units of a CRS of `addProjection`.
    const edge = (v: number) => (v / 2 ** z - 0.5) * 40075016.68557849, merc = () => [edge(x), -edge(y + 1), edge(x + 1), -edge(y)].join();
    const crs = ({origin: [ox, oy], extentAtZoom0: e}: TileMatrixSet, s = e / 2 ** z) => [ox + x * s, oy - (y + 1) * s, ox + (x + 1) * s, oy - y * s].join();
    // The scheme `tms` counts the rows from the south. `{quadkey}` is the tile as one number in base 4 (Bing Maps).
    // `{prefix}` is two hex digits from the column and the row, and `{ratio}` is `@2x` on a screen with a pixel ratio
    // above 1, for every kind of source; both follow MapLibre GL JS (`CanonicalTileID.url`).
    return src.tiles[(x + y) % src.tiles.length].replace(/{prefix}/g, (x % 16).toString(16) + (y % 16).toString(16))
        .replace(/{z}/g, String(z)).replace(/{x}/g, String(x)).replace(/{y}/g, String(src.tms ? 2 ** z - 1 - y : y))
        .replace(/{ratio}/g, ratio > 1 ? '@2x' : '')
        .replace(/{bbox-epsg-3857}/g, merc).replace(/{bbox}/g, () => grid ? crs(grid) : merc())
        .replace(/{quadkey}/g, () => { let key = ''; for (let i = z; i > 0; i--) key += (x >> i - 1 & 1) + (y >> i - 1 & 1) * 2; return key; });
}

export interface SpriteIcon {
    x: number; y: number; width: number; height: number; pixelRatio: number;
    /** Ranges of the image (in its pixels) that may stretch when the icon is fitted around text; the rest keeps its size. */
    stretchX?: [number, number][]; stretchY?: [number, number][];
    /** The part of the image the text should sit inside: left, top, right, bottom. */
    content?: [number, number, number, number];
    /** How each axis follows the text when the icon is fitted around it. `proportional` keeps the shape of the content box. */
    textFitWidth?: 'stretchOrShrink' | 'stretchOnly' | 'proportional'; textFitHeight?: 'stretchOrShrink' | 'stretchOnly' | 'proportional';
    /** A single-channel distance field rather than a picture: drawn in `icon-color`, and sharp at any size. */
    sdf?: boolean;
    /** The sheet of the icon in `sheets` of the sprite, for a sprite of several sheets (the server renderer). */
    sheet?: number;
}
export interface Sprite { icons: Record<string, SpriteIcon>; image: string; width: number; height: number; sheets?: {image: string; width: number; height: number}[] }
