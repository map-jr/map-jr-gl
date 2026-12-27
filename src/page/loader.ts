/**
 * How the library finds and starts its workers. The default needs no configuration: the worker file is looked for
 * next to this module. Everything can be overridden per map or globally with `configure()`.
 */
import type {Renderer} from './host.ts';
import {LOSE_CONTEXT, RARE_LAYERS, hasSpace} from '../engine/gl-names.ts';
import {flatName, globeStops, typeOf} from '../geo/geo.ts';
import {trustedScriptURL} from './trusted.ts';
import {isPmtiles} from '../style/pmtiles-url.ts';

declare const __WORKER_SRC__: string; // the worker's source, embedded only in the standalone build
declare const __VERSION__: string; // the version of package.json, set by the build
declare const __DEV__: boolean; // true in the development build (dist/*.dev.js)

let canDraw: boolean | undefined;
/**
 * Whether this browser can show a map: it needs WebGL2. Call it before you make a map, to show other content instead.
 * (The first call makes a WebGL2 context on a canvas that is not in the page and releases it at once. Later calls
 * return the same answer.)
 */
export function supported(): boolean {
    if (canDraw === undefined) {
        try {
            const gl = document.createElement('canvas').getContext('webgl2');
            canDraw = !!gl;
            gl?.getExtension(LOSE_CONTEXT)?.loseContext();
        } catch { canDraw = false; }
    }
    return canDraw;
}

/** How the library loads its workers, for `configure`. */
export interface LoadOptions {
    /**
     * The address of `map-jr-gl-worker.js`. The other worker files (`map-jr-gl-worker-*.js`) must be in the same folder.
     * @default the file next to the page script
     */
    workerUrl?: string | URL;
    /** A function that starts the worker, for a bundler with its own syntax for workers. It overrides `workerUrl`. */
    createWorker?: () => Worker;
    /**
     * The number of workers that prepare tiles, for all maps of the page. A lower number leaves more of the processor to the app.
     * A change has no effect while a map of the page uses the same worker file. A value that is not a positive integer
     * warns in the development build, and the map uses the default.
     * @default 1 on a phone, and up to 4 on other devices
     */
    tileWorkers?: number;
    /**
     * Where a map draws: in a worker or on the main thread. `renderer` of a description overrides it.
     * @default 'auto'
     */
    renderer?: Renderer;
}

export const defaults: LoadOptions = {};
/** Whether `configure` has warned that a new `tileWorkers` has no effect (once per page, as the pool is). */
let warnedCount = false;
/**
 * Sets how the library loads its workers, for the maps that are created after the call.
 * @param options The options to set. An option that is left out keeps its value.
 */
export function configure(options: LoadOptions) {
    Object.assign(defaults, options);
    // (A new workerUrl or createWorker makes the next map start a new pool, which takes the new count.)
    const n = options.tileWorkers;
    if (__DEV__ && n !== undefined && !validCount(n)) badCount(n, 'configure()');
    // (A pool that no map uses and that waits to end is ended by the next map that asks for another count.)
    if (__DEV__ && n !== undefined && pool && !pool.end && pool.key === poolKey({}) && pool.count !== n && !warnedCount) {
        warnedCount = true;
        console.warn(`[map-jr-gl] E1630 configure(): tileWorkers: ${n} has no effect while a map uses the ${pool.count} tile workers that exist. Call configure() before the first map is created, or destroy every map first.`);
    }
}

const validCount = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
/** Warns (development build) that `tileWorkers` is not a positive integer. The map then uses the default count. */
function badCount(written: unknown, call: string) {
    if (__DEV__) console.warn(`[map-jr-gl] E3064 ${call}: tileWorkers: ${written} is not a positive integer, so the map uses the default number of tile workers. Write a whole number from 1 up, for example tileWorkers: 2, or leave it out.`);
}

/** The worker file's URL, or nothing when a `createWorker` function or the standalone build makes the worker. */
function workerHref(o: LoadOptions): string | undefined {
    const url = o.workerUrl ?? defaults.workerUrl;
    if (o.createWorker ?? defaults.createWorker ?? (!url && __WORKER_SRC__)) return;
    // (The marker comment stops this library's own build from rewriting the line; it is not in the published file.)
    return new URL(url ?? new URL(/* @vite-ignore */ './map-jr-gl-worker.js', import.meta.url), location.href).href;
}

/**
 * The URLs of the parts of the worker that load on demand (src/engine/parts.ts), for the worker to load when a map needs one.
 * They are next to `workerUrl` when it is given, and otherwise next to this module, where a bundler that copies the
 * worker file copies them too. The standalone build has them inside its worker.
 */
export function partUrls(o: LoadOptions): Record<string, string> | undefined {
    const url = o.workerUrl ?? defaults.workerUrl;
    if (!url && !(o.createWorker ?? defaults.createWorker) && __WORKER_SRC__) return;
    const page = globalThis.location?.href ?? import.meta.url, folder = (u: URL) => /^(https?|file):$/.test(u.protocol);
    // A workerUrl that has no folder (a blob: or data: URL) takes the parts next to this module.
    let base: URL | undefined;
    try { base = url ? new URL(url, page) : undefined; } catch { /* the default below */ }
    // (Next.js replaces `new URL(file, import.meta.url)` by an object with a path of the site and no protocol, so `page` completes it.)
    const at = (name: string, own: () => URL) => {
        try { const u = base && folder(base) ? new URL(`map-jr-gl-worker-${name}.js`, base) : new URL(own(), page); return folder(u) ? u.href : undefined; } catch { return undefined; }
    };
    // (Each URL is written out, so that a bundler finds it. The marker comment stops this library's own build from rewriting the line.
    // `?no-inline` keeps Vite from putting a file under 4 KB into the page script as a `data:` URL; a server ignores it.)
    const out = {
        geojson: at('geojson', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-geojson.js?no-inline', import.meta.url)),
        dem: at('dem', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-dem.js?no-inline', import.meta.url)),
        pmtiles: at('pmtiles', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-pmtiles.js?no-inline', import.meta.url)),
        within: at('within', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-within.js?no-inline', import.meta.url)),
        globe: at('globe', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-globe.js?no-inline', import.meta.url)),
        reproject: at('reproject', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-reproject.js?no-inline', import.meta.url)),
        subdivide: at('subdivide', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-subdivide.js?no-inline', import.meta.url)),
        layers: at('layers', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-layers.js?no-inline', import.meta.url)),
        query: at('query', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-query.js?no-inline', import.meta.url)),
        raised: at('raised', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-raised.js?no-inline', import.meta.url)),
        colors: at('colors', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-colors.js?no-inline', import.meta.url)),
        mlt: at('mlt', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-mlt.js?no-inline', import.meta.url)),
        crs: at('crs', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-crs.js?no-inline', import.meta.url)),
        debug: at('debug', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-debug.js?no-inline', import.meta.url)),
        corners: at('corners', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-corners.js?no-inline', import.meta.url)),
        roofs: at('roofs', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-roofs.js?no-inline', import.meta.url)),
        vertical: at('vertical', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-vertical.js?no-inline', import.meta.url)),
        space: at('space', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-space.js?no-inline', import.meta.url)),
        sky: at('sky', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-sky.js?no-inline', import.meta.url)),
        animate: at('animate', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-animate.js?no-inline', import.meta.url)),
        webp: at('webp', () => new URL(/* @vite-ignore */ './map-jr-gl-worker-webp.js?no-inline', import.meta.url)),
    };
    if (!out.geojson && !warnedParts) {
        warnedParts = true;
        console.warn('[map-jr-gl] E1846 workerUrl: the parts of the worker (map-jr-gl-worker-*.js) have no URL, because neither workerUrl nor the module of the library is a URL of a folder. A map with a GeoJSON, contour, PMTiles or MLT source, with 3D terrain, with a globe or with a heatmap, hillshade or color-relief layer cannot draw it, and no map can answer a query of features. Set workerUrl to an http(s) URL of map-jr-gl-worker.js, with the parts in the same folder.');
    }
    return out as Record<string, string>;
}
let warnedParts = false;

/**
 * The code of the parts of the worker, fetched once on the page by URL and shared by every map and tile worker of the
 * page, as a blob URL (null when the fetch failed: each worker then fetches the part itself). The fetch starts as soon
 * as the style is there, in parallel with the worker file, and not when a tile worker first needs the part (#79).
 */
const partCode = new globalThis.Map<string, Promise<string | null>>();
/** Whether a style (as written) has a layer that the part `layers` draws: a heatmap, hillshade or color-relief, or the picture of an image, video or canvas source. */
export const drawsRare = (style: {sources?: Record<string, {coordinates?: unknown}>; layers?: unknown} | undefined) =>
    Array.isArray(style?.layers) && style.layers.some(l => RARE_LAYERS.test(l?.type) || style.sources?.[l?.source]?.coordinates);
/**
 * Starts to fetch the parts that a style (as written) needs: see `partsFor` in engine.ts. 3D terrain needs the part
 * `dem` too, and a globe the part `globe`, in the engine worker (`engineWorker`; #1849, #2006). An engine on the page loads the chunk of that part instead.
 * A globe also needs the part `subdivide` in the tile workers (#2075), and the layers of `drawsRare` the part `layers` in the engine worker (#2215). A map whose `sky` has `space-color`, `star-intensity` or
 * `milky-way-intensity` needs the part `space` there, on the globe and in Mercator, and any `sky` the part `sky` (#5190), and not in a flat projection (#4108, #4458).
 */
export function prefetchParts(o: LoadOptions, style: {sources?: Record<string, {type?: string; url?: unknown; tiles?: unknown; encoding?: unknown; coordinates?: unknown}>; terrain?: unknown; projection?: {type?: unknown}; layers?: unknown; sky?: Record<string, unknown>}, engineWorker: boolean) {
    const urls = partUrls(o);
    if (!urls) return;
    const names: string[] = Object.values(style?.sources ?? {}).map(s => s?.type === 'geojson' ? 'geojson' : s?.type === 'contour' ? 'dem'
        : typeof s?.url === 'string' && isPmtiles(s.url) || (Array.isArray(s?.tiles) ? s.tiles : []).some(u => typeof u === 'string' && u.startsWith('pmtiles://')) ? 'pmtiles' : s?.encoding === 'mlt' ? 'mlt' : '');
    if (style?.terrain && engineWorker) names.push('dem');
    if (engineWorker && drawsRare(style)) names.push('layers');
    // (The tile workers cut the tiles of a globe with the part `subdivide`, also when the engine is on the page.)
    const type = typeOf(style?.projection);
    if (globeStops(type)) names.push('subdivide', ...engineWorker ? ['globe', ...flatName(type) ? ['reproject'] : []] : []);
    if (engineWorker && style?.sky && !flatName(type)) names.push('sky', ...hasSpace(style.sky) ? ['space'] : []);
    for (const name of names) {
        const url = urls[name];
        if (!url || partCode.has(url)) continue;
        partCode.set(url, fetch(url).then(r => r.ok ? r.text() : null)
            .then(t => t === null ? null : URL.createObjectURL(new Blob([t, `\n//# sourceMappingURL=${url.replace(/[?#].*/, '')}.map`], {type: 'text/javascript'})), () => null));
    }
}

/**
 * The parts that the page fetches (`prefetchParts`), for workers that start: their names, which go with the first message
 * to each worker, and then their code to each worker when it arrives.
 */
export function partsComing(o: LoadOptions, workers: {postMessage(m: unknown): void}[]): string[] {
    const coming = Object.entries(partUrls(o) ?? {}).filter(([, url]) => partCode.has(url));
    for (const [name, url] of coming) partCode.get(url)!.then(code => { for (const w of workers) w.postMessage({role: 'part', name, code}); });
    return coming.map(([n]) => n);
}

/**
 * The page's URL and its referrer policy, for the requests of the workers (#2347). A worker from a `blob:` URL sends no
 * Referer, and Chromium does not give it the policy of a `<meta name="referrer">`. The policy is that of the last such
 * element with a valid value (of the old values, only `never` is read). A `Referrer-Policy` header of the page cannot be
 * read here: Chromium then sends the requests of the workers under the default policy, and Firefox and WebKit apply the
 * header (docs/reference/loading.md).
 */
export function pageReferrer(): [string, string] | undefined {
    if (!globalThis.document) return;
    let rp = '';
    for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name=referrer]')) {
        const v = m.content.trim().toLowerCase().replace(/^never$/, 'no-referrer') as ReferrerPolicy;
        try { if (v) new Request(location.href, {referrerPolicy: v}), rp = v; } catch { /* not a policy */ }
    }
    return [location.href, rp];
}

/**
 * The worker file, fetched once and kept as a blob URL so that the start-up workers share one request (#325). The URL
 * is revoked 10 s after the last worker that uses it has started or failed, never while a worker still loads it (#782).
 */
const fetched = new globalThis.Map<string, {url: Promise<string>; pending: number; timer?: ReturnType<typeof setTimeout>}>();
/** Worker URLs whose blob worker failed (a `worker-src` policy without `blob:`): later workers start from the URL. */
const noBlob = new Set<string>();
/**
 * Starts a worker and resolves once it runs. The tile workers and the engine worker start in parallel from one fetch
 * of the worker file. If that fetch or the worker from the blob fails (CORS, a `worker-src` policy without `blob:`),
 * the worker starts from its URL as before, and later workers of that URL start from it directly.
 */
export function startWorker(o: LoadOptions = {}): Promise<Worker> {
    // A worker from its URL has its download inside the timer (the page cannot see when the script arrives), so it gets
    // the longer time (#689). A worker with no download (`createWorker`, the standalone build) keeps the short one.
    // (`async`: `new Worker` throws under a policy of the page, such as Trusted Types, and the map then falls back, #5255.)
    const href = workerHref(o), plain = async () => workerReady(createWorker(o), href ? urlStartTimeout : undefined);
    if (!href || !/^https?:/.test(href) || noBlob.has(href)) return plain();
    let e = fetched.get(href);
    if (!e) {
        // (The source map comment of the file is relative, and a blob: URL cannot resolve it: the blob gets an absolute one.)
        // (Not `r.blob()`: Chromium fails it when the file has a preload link and is still arriving, #5131.)
        const url = fetch(href).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
            .then(b => URL.createObjectURL(new Blob([b, `\n//# sourceMappingURL=${href}.map`], {type: 'text/javascript'})));
        fetched.set(href, e = {url, pending: 0});
        url.catch(() => fetched.delete(href));
    }
    const entry = e;
    entry.pending++;
    clearTimeout(entry.timer);
    const settle = () => {
        if (--entry.pending) return;
        entry.timer = setTimeout(() => {
            if (fetched.get(href) === entry) fetched.delete(href);
            entry.url.then(u => URL.revokeObjectURL(u), () => {});
        }, 10000);
    };
    const started = entry.url.then(u => workerReady(new Worker(trustedScriptURL(u))));
    started.then(settle, settle);
    return started.catch(() => { noBlob.add(href); return plain(); });
}

/** Revokes a blob URL once the worker that loads it has answered or failed: Firefox loads it after `new Worker` returns. */
function revokeWhenLoaded(w: Worker, url: string) {
    const done = () => { URL.revokeObjectURL(url); w.removeEventListener('message', done); w.removeEventListener('error', done); };
    w.addEventListener('message', done);
    w.addEventListener('error', done);
}

export function createWorker(o: LoadOptions = {}): Worker {
    const custom = o.createWorker ?? defaults.createWorker;
    if (custom) return custom();
    let url = o.workerUrl ?? defaults.workerUrl;
    if (!url && __WORKER_SRC__) {
        // Standalone build: the worker travels inside this file.
        const blob = URL.createObjectURL(new Blob([__WORKER_SRC__], {type: 'text/javascript'})), w = new Worker(trustedScriptURL(blob));
        revokeWhenLoaded(w, blob);
        return w;
    }
    // Bundlers that understand this pattern copy the worker file and rewrite the URL; loaded directly, it is simply the sibling file.
    // (The marker comment stops this library's own build from rewriting the line; it is not in the published file.)
    url ??= new URL(/* @vite-ignore */ './map-jr-gl-worker.js', import.meta.url);
    const abs = new URL(url, location.href);
    if (abs.origin === location.origin || abs.protocol === 'blob:' || abs.protocol === 'data:') return new Worker(trustedScriptURL(abs.href));
    // Browsers refuse to start a worker from another origin (a CDN, say), but a same-origin stub may import one.
    const stub = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(abs.href)});`], {type: 'text/javascript'})), w = new Worker(trustedScriptURL(stub));
    revokeWhenLoaded(w, stub);
    return w;
}

/**
 * How long a worker that starts from its URL has to run (ms). The timer includes the download. On a throttled network
 * (500 kbit/s, 400 ms latency) three workers that share the line needed about 12 s for the uncompressed file (#689).
 */
const urlStartTimeout = 30000;

/** The warning about a worker file of another version, when it was given: the page gets it once. */
let mismatch = '';
/** Resolves once the worker's script has loaded and run; rejects if it fails to (missing file, blocked by policy). */
export function workerReady(w: Worker, timeout = 8000): Promise<Worker> {
    return new Promise((resolve, reject) => {
        const done = (err?: Error) => { clearTimeout(timer); w.removeEventListener('message', onMessage); w.removeEventListener('error', onError); if (err) { w.terminate(); reject(err); } else resolve(w); };
        const onMessage = (e: MessageEvent) => {
            if (e.data?.type !== 'hello') return;
            // The page file and the worker file can come from two versions of the package (a CDN, a cache, a copy that
            // was not replaced). Messages between them can then differ, so the page says it, once.
            const v = e.data.version;
            if (v !== __VERSION__ && !mismatch) console.warn(mismatch = `[map-jr-gl] E10017 The worker file is version ${v ?? 'unknown'} and the page file is version ${__VERSION__}. Serve map-jr-gl-worker.js from the same version of the package as the page file, or pass \`workerUrl\` with the URL of that file.`);
            done();
        };
        const onError = (e: ErrorEvent) => done(new Error(e.message || 'the worker script could not be loaded'));
        const timer = setTimeout(() => done(new Error('the worker did not start')), timeout);
        w.addEventListener('message', onMessage);
        w.addEventListener('error', onError);
    });
}

/** What crs-page.ts does with the tile workers of a new pool: it runs the scripts of `importScriptInWorkers` there. */
export const poolStarts: {f?: (workers: Worker[], parts?: Record<string, string>) => void} = {};
/** The pool of tile workers of the page, while one exists. */
export const tilePool = () => pool;

/** Tile workers are shared by every map on the page: a dozen maps should not mean four dozen workers. */
/** Numbers the channels to the tile workers, so a tile worker can close the end of one; unique on the page. */
let channels = 0;
/** The pool of tile workers is shared by the maps that make their workers the same way. */
const poolKey = (o: LoadOptions): unknown => o.createWorker ?? defaults.createWorker ?? String(o.workerUrl ?? defaults.workerUrl ?? '');
/**
 * The ways of making workers (the key of the pool) whose engine did not draw or answer within its 5 seconds on this page,
 * with the number of such engines that have not answered since. A later map with the same key draws on the main thread at
 * once: it does not wait 5 seconds for a worker that hangs in the same way (#4196). Safari 27.2 on the macOS runner of CI
 * hangs each engine worker, and it ended the page after a few of them. The count belongs to the page and not to a map on
 * purpose, as the pool does: the browser and the worker file cause the hang. `mark` 1 counts an engine that missed its
 * watch, and -1 takes it back when that engine answers later: it was busy and not hung (#4931).
 */
const stalled = new Map<unknown, number>();
export const workerStalled = (o: LoadOptions, mark?: 1 | -1) => {
    const key = poolKey(o), n = (stalled.get(key) ?? 0) + (mark ?? 0);
    if (mark) stalled.set(key, n);
    return n > 0;
};
type Pool = {key: unknown; count: number; /** See `partUrls`. */ parts?: Record<string, string>; workers: Promise<Worker[]>; ws?: Worker[]; users: number; end?: ReturnType<typeof setTimeout>};
let pool: Pool | null = null;
/**
 * How long the tile workers live after the last map of the page released them (ms). A page of a single-page app that
 * leaves one map and opens another creates the next map within a second or two, and that map then takes the workers
 * that exist instead of starting new ones and waiting for each to load the worker file: on a Galaxy S21 it is idle
 * about 100 ms sooner (#2998). The time is short because each idle worker holds its memory, and a page that has left
 * its maps for good should get it back soon. (The blob URL of the worker file lives 10 s, see `startWorker`.)
 */
const keepWorkers = 3000;
/** Ends the workers of a pool that no map uses. The function is at module level so that its timer holds the pool only. */
function endPool(p: Pool) {
    clearTimeout(p.end);
    if (pool === p) pool = null;
    for (const w of p.ws ?? []) w.terminate();
}
/**
 * The number of tile workers when neither the map nor `configure` gives one. A phone gets 1: on a Galaxy S21 and an
 * iPhone 12 mini, 4 tile workers took the CPU from drawing and cost 4 to 11 frames per second while the camera moved,
 * and 1 worker was idle as soon (#4654). Other devices get the cores less 2, from 1 to 4. A phone is what the browser
 * says synchronously: `navigator.userAgentData.mobile` in Chromium (false on an Android tablet), and elsewhere `Mobi`
 * in the user agent (Safari and other browsers of iOS, Firefox for Android) without `iPad`. An iPad is not a phone here:
 * it has more cores and a larger battery, and it was not measured. (Safari of iPadOS 13 and later gives the user agent of
 * a Mac anyway.) The page reads nothing that needs a promise, so the first map starts its workers at once.
 */
const defaultTileWorkers = () => {
    const n = navigator as Navigator & {userAgentData?: {mobile?: boolean}}, ua = n.userAgent || '';
    return (n.userAgentData ? n.userAgentData.mobile : /Mobi/.test(ua) && !/iPad/.test(ua)) ? 1 : Math.max(1, Math.min(4, (n.hardwareConcurrency || 4) - 2));
};
export async function acquireTileWorkers(o: LoadOptions): Promise<{connect(): MessagePort[]; wake(): void; parts(): void; release(): void}> {
    const asked = o.tileWorkers ?? defaults.tileWorkers;
    if (asked !== undefined && !validCount(asked) && o.tileWorkers !== undefined) badCount(asked, 'createMap()');
    const key = poolKey(o), count = validCount(asked) ? asked! : defaultTileWorkers();
    // A pool that no map uses waits to end (`end`): a map with another worker URL or count ends it at once.
    if (pool?.end && (pool.key !== key || pool.count !== count)) endPool(pool);
    if (!pool || pool.key !== key) {
        // (The scripts of `importScriptInWorkers` run in each new worker before its first tile.)
        const parts = partUrls(o), mine: Pool = pool = {key, count, users: 0, parts, workers: Promise.all(Array.from({length: count}, () => startWorker(o))).then(ws => (mine.ws = ws, poolStarts.f?.(ws, parts), ws))};
        mine.workers.catch(() => { if (pool === mine) pool = null; });
    }
    const mine = pool;
    // The map counts itself and clears the timer before the await, so that the release of another map in that time does
    // not set a timer that ends the workers of this one. A pool that does not start gives the count back.
    clearTimeout(mine.end);
    mine.end = undefined;
    mine.users++;
    let workers: Worker[];
    try { workers = await mine.workers; } catch (e) { mine.users--; throw e; }
    let ports: MessagePort[] = [], ids: number[] = [];
    const parts = partUrls(o);
    // The tile-worker end of a port that went to an engine worker can only be closed by the tile worker (#838).
    const drop = () => { for (const id of ids) for (const w of workers) w.postMessage({role: 'drop', id}); };
    return {
        connect() {
            drop();
            // Each map talks to each worker over its own channel, so their styles and requests stay separate.
            ids = workers.map(() => ++channels);
            // (The parts that the page fetches for this style go to each worker when they arrive; the worker waits for them.)
            const coming = partsComing(o, workers);
            ports = workers.map((w, i) => { const ch = new MessageChannel(); w.postMessage({role: 'tiles', port: ch.port1, id: ids[i], parts, coming, ref: pageReferrer()}, [ch.port1]); return ch.port2; });
            return ports;
        },
        // WebKit can hold a message on the port of a worker that has been idle for a few seconds for about a second
        // (#824). A message to the worker itself wakes it, and the message on the port then arrives at once. The map
        // wakes the workers when it asks a query, so that a `click` listener has the features in time.
        wake() { for (const w of workers) w.postMessage(0); },
        /** Tells the workers about the parts that the page fetches after they started (`setProjection` to the globe), so that each does not fetch them itself. */
        parts() { const coming = partsComing(o, workers); for (const w of workers) w.postMessage({coming}); },
        release() {
            for (const p of ports) { try { p.postMessage({type: 'close'}); p.close(); } catch { /* already transferred to the engine worker */ } }
            drop();
            // The pool lives `keepWorkers` ms after its last map, for the next map of the page. A pool that a map with another
            // worker URL replaced is shared no more, so its last map ends it at once.
            if (--mine.users <= 0) {
                clearTimeout(mine.end);
                if (pool === mine) mine.end = setTimeout(endPool, keepWorkers, mine); else endPool(mine);
            }
        },
    };
}
