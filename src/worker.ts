import type {Engine} from './engine/engine.ts';
import {flats} from './geo/geo.ts';
import type {ResolvedStyle} from './style/resolve.ts';

declare const __VERSION__: string; // the version of package.json, set by the build
import {PortBackend, serveTiles} from './tiles/tiles.ts';
import {browserColors, relayWarnings, useColorNames, warnOnce} from './style/expr.ts';
import {part, setDraws, setPartLoader, type PartName} from './engine/parts.ts';
import {trustedScriptURL} from './page/trusted.ts';

// What the parts that load on demand (parts.ts) take from this file. A part file is built with these modules left
// out, and reads them from `MapJrWorker`, the global of this file (see build.mjs). The part `engine` is the renderer (#3969):
// its exports go onto `MapJrWorker` in the engine worker, for the parts that the engine loads (globe, layers, query, debug, dem).
export {EXTENT, TILE_SIZE, Transform, clamp, demLevel, keepSize, latFromMerc, lngFromMerc, mercX, mercY, flats, projectionOf, projections, touches} from './geo/geo.ts';
export {compileExpr, compileFilter, compileProp, paintT, parseColor, pickImage, warnOnce} from './style/expr.ts';
export {SPEC, LIGHT_PROPS, isGeometrySource, screenTranslate, tileURL} from './style/style.ts';
export {decodeElevation, sampleElevation} from './tiles/elevation.ts';
export {decodePixels, imagePixels} from './tiles/exact-pixels.ts';
export {fetchTile, newPMCache} from './tiles/tile-fetch.ts';
export {withTimeout} from './tiles/requests.ts';
export {earcut, eachPolygon, overlaps} from './tiles/tile.ts';
export {decodeVectorTile} from './tiles/mvt.ts';
export {GEOJSON_LAYER} from './tiles/geojson.ts';
export {VARIANT} from './style/markers.ts';
export {BASELINE, EM, RTL, RUNS, UPRIGHT, graphemes} from './labels/text.ts';
// (What the part `engine` takes from this file.)
export {isPartFailure, oncePerPart, part} from './engine/parts.ts';
export {MERCATOR, aboveSeaLevel, bezier, flatName, globeStops, groundHeight, heightsChanged, tileOrder} from './geo/geo.ts';
export {labelShape} from './labels/label-shape.ts';
export {GlyphAtlas, SDF_BUFFER, SDF_RADIUS, lineMiddle} from './labels/text.ts';
export {IMAGE_OR, colorT, compileFor, geo, mergeFeatureState, sizeT} from './style/expr.ts';
export {variantName} from './style/markers.ts';
export {compileLayer, geometrySeeds, loadSprite, mapTranslate, mltSources, promoteIds, transition, withFilter} from './style/style.ts';
export {demUnpack} from './tiles/elevation.ts';
export {CELL, CELL_HEAD, LINE_VERTEX, WALL_OTHER, WALL_TOP, anchors, globeBuild, justification, patternKey, withRings} from './tiles/tile.ts';

/** One worker script, two roles: a tile parser, or the host of the whole rendering engine. */
const scope = self as unknown as {onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown): void; importScripts(url: string): void; MapJrPart?: unknown};
// (A tile worker does not draw, and it has no `SHADERS`: the parts that it loads do not add shaders. See `setDraws`.)
setDraws(false);

/**
 * Loads a part from the URL that the page gave (`partUrls` in loader.ts). The file is fetched and run from a blob,
 * so that the worker goes on with other tiles while it downloads. Where that is not allowed (no CORS on another origin,
 * a policy without `blob:`), `importScripts` loads it from its URL.
 */
let partUrls: Partial<Record<PartName, string>> = {};
/**
 * The code of a part that the page fetched once for all of its workers (`prefetchParts` in loader.ts), as a blob URL,
 * or null when the page could not fetch it. The page names a part that it fetches with the role `tiles`, and sends it
 * with the role `part`: a part that the page does not fetch is fetched here.
 */
const fromPage = new Map<string, {code: Promise<string | null>; done(url: string | null): void}>();
const given = (name: string) => {
    let e = fromPage.get(name);
    if (!e) { let done!: (url: string | null) => void; const code = new Promise<string | null>(r => done = r); fromPage.set(name, e = {code, done}); }
    return e;
};
const fromUrl = async (partName: PartName) => {
    const code = await fromPage.get(partName)?.code;
    if (code) try { scope.importScripts(trustedScriptURL(code)); return scope.MapJrPart; } catch { /* the fetch below */ }
    const url = partUrls[partName];
    if (!url) throw new Error(`[map-jr-gl] E21846 The worker could not load map-jr-gl-worker-${partName}.js, the part of the worker for ${partName}: it has no URL. Set workerUrl to an http(s) URL of map-jr-gl-worker.js.`);
    let blob = '';
    try {
        const res = await fetch(url);
        if (res.ok) blob = URL.createObjectURL(new Blob([await res.text(), `\n//# sourceMappingURL=${url.replace(/[?#].*/, '')}.map`], {type: 'text/javascript'}));
    } catch { /* importScripts below */ }
    try {
        try { scope.importScripts(trustedScriptURL(blob || url)); } catch (err) { if (!blob) throw err; scope.importScripts(trustedScriptURL(url)); }
    } catch {
        throw new Error(`[map-jr-gl] E31846 The worker could not load ${url}, the part of the worker for ${partName}. Serve map-jr-gl-worker-${partName}.js from the same folder and version as map-jr-gl-worker.js.`);
    } finally { if (blob) URL.revokeObjectURL(blob); }
    return scope.MapJrPart;
};

/** The URL and the referrer policy of the page that started this worker (see `ref` below). */
let referrer = '', policy = '' as ReferrerPolicy;
/** The ports of the maps that this worker serves tiles for, by the id that the page gave each. */
const tilePorts = new Map<number, MessagePort>();
/**
 * A tile worker without a 2d canvas (Safari before 16.4, WebKit on Windows) cannot ask the browser for a color name: it
 * loads the table first, and the messages of a port wait in the port until then (#72). Without the table a name is
 * not a color, and the page shows the failure of the part once.
 */
let names: Promise<unknown> | undefined, nameTries = 0, namesLoaded = false, nameFailed = 0;
/**
 * Loads the table, and again for a tile that is asked for at least `NAME_WAIT` ms after a failure, at most `NAME_TRIES` times over
 * the life of the worker, so that a part that failed once (a dropped request) does not leave every name unresolved until the
 * page reloads (#2449). (The tiles of one burst of needs share one try.)
 */
const NAME_TRIES = 3, NAME_WAIT = 2000, NAME_HANG = 5000;
const loadNames = () => names ??= (nameTries++, part('colors')).then(p => { useColorNames(p.NAMED); namesLoaded = true; }, (err: Error) => {
    nameFailed = Date.now(); names = undefined; // (the next need tries again, until the limit)
    warnOnce(err.message.slice(12));
});
/** `loadNames`, but a request that never answers does not hold the tiles for more than `NAME_HANG` ms: they are served without the table. */
const tryNames = () => Promise.race([loadNames(), new Promise(done => setTimeout(done, NAME_HANG))]).then(() => { if (!namesLoaded) nameFailed ||= Date.now(); });
/** The engine does not start, or the worker cannot make the projection of its style: the page moves the engine to its own thread. */
const fatal = (err: Error) => scope.postMessage({type: 'fatal', message: String(err.message)});
/**
 * A style with a projection of `addProjection` that reprojects Mercator tiles waits until this worker has made the
 * projection (`flatIn` of reproject.ts), and so do the commands after it. The commands after a projection that it
 * cannot make wait for ever, because the page ends this worker (`fatal`).
 */
let wait: Promise<unknown> | undefined;
function after(style: ResolvedStyle | undefined, run: () => void) {
    const flat = style?.flat;
    if (flat && !flats.has(flat.name)) wait = Promise.all([wait, part('reproject'), part('crs').then(p => p.handlerNow())]).then(([, r, h]) => r.flatIn(flat, h)).catch(err => { fatal(err); return new Promise(() => {}); });
    if (!wait) return run();
    const w = wait = wait.then(run);
    w.then(() => { if (wait === w) wait = undefined; }, err => { if (wait === w) wait = undefined; throw err; });
}
scope.onmessage = e => {
    const m = e.data;
    // (The page sends the URLs of the parts with each role. The standalone build sends none: its worker has them inside.)
    if (m.parts) { partUrls = m.parts; setPartLoader(fromUrl); }
    // A worker that starts from a blob: URL sends no Referer, and some tile servers (OpenStreetMap) then refuse the
    // request (#2347). Each request of this worker that names no referrer of its own sends the page's URL under the
    // page's referrer policy, as MapLibre GL JS does (`getReferrer`). Both are the same for every map of a page.
    // (A `Request` reads `about:client` when it names no referrer.)
    // (The latest map that connects gives the policy: a `<meta name="referrer">` can change while the page runs.)
    if (m.ref) {
        const f = !referrer && self.fetch;
        [referrer, policy] = m.ref;
        if (f) self.fetch = (input, init) => f(input, init?.referrer != null || ((input as Request).referrer ?? 'about:client') != 'about:client' ? init : {...init, referrer, referrerPolicy: init?.referrerPolicy ?? policy});
    }
    for (const name of m.coming ?? []) given(name);
    if (m.role === 'part') given(m.name).done(m.code);
    // The page started this worker for the engine: it runs the renderer while the style loads (#3969). (A failure is
    // reported when the engine starts, which loads the part again.)
    if (m.role === 'prepare') part('engine').catch(() => {});
    // (The page waits for the answer of each worker: `importScriptInWorkers` in loader.ts.)
    if (m.role === 'import') part('crs').then(p => p.run(m.url)).then(() => scope.postMessage({imported: m.id}), (err: Error) => scope.postMessage({imported: m.id, error: String(err?.message ?? err)}));
    // A warning goes through the port of any map that is still open: the page prints each once, whichever map it came from.
    if (m.role === 'tiles') {
        const port = m.port;
        tilePorts.set(m.id, port);
        relayWarnings(msg => tilePorts.values().next().value?.postMessage({type: 'warn', msg}));
        if (browserColors()) serveTiles(port);
        // (The text of a failed part starts with the prefix, which the page adds again: `isPartFailure`.)
        else tryNames().then(() => {
            serveTiles(port);
            // A tile that is asked for after a failed load tries the part again first, and the messages after it wait (#2449).
            const serve = port.onmessage!;
            let gate: Promise<unknown> | undefined;
            port.onmessage = (ev: MessageEvent) => {
                if (!gate && (namesLoaded || nameTries >= NAME_TRIES || ev.data.type !== 'load' || Date.now() - nameFailed < NAME_WAIT)) return serve.call(port, ev);
                const w = gate = (gate ?? Promise.resolve()).then(() => ev.data.type === 'load' && !namesLoaded && nameTries < NAME_TRIES && !names && Date.now() - nameFailed >= NAME_WAIT ? tryNames() : undefined).then(() => serve.call(port, ev));
                w.then(() => { if (gate === w) gate = undefined; }, () => { if (gate === w) gate = undefined; });
            };
        });
    }
    // The page drops the port of a map that it no longer uses (its engine worker ended, or the map was removed; #838).
    else if (m.role === 'drop') { const p = tilePorts.get(m.id); tilePorts.delete(m.id); if (p) { p.onmessage = null; p.close(); } }
    else if (m.role === 'engine') {
        relayWarnings(msg => scope.postMessage({type: 'warn', msg}));
        let engine: Engine | undefined, Made: typeof Engine;
        // The renderer is the part `engine`, which a tile worker does not load (#3969). The page fetches it together with
        // this file (`prefetchParts` in loader.ts). Its exports go onto `MapJrWorker` for the parts that the engine loads
        // later. The style and the commands wait for it; when it does not load, the page draws on its own thread (`fatal`).
        wait = Promise.all([wait, part('engine')]).then(([, p]) => {
            const g = globalThis as {MapJrWorker?: object};
            if (g.MapJrWorker) Object.assign(g.MapJrWorker, p);
            Made = p.Engine;
            setDraws(true);
        }, err => { fatal(err); return new Promise(() => {}); });
        // (The code of a part that the page fetched still comes after the engine has started: #1849.)
        // (The commands that came while the part loaded wait for it. When the engine then cannot start (`fatal`), there is
        // no engine for them, and the page ends this worker.)
        scope.onmessage = ev => { if (ev.data.role === 'part') given(ev.data.name).done(ev.data.code); else after(ev.data.style, () => engine?.command(ev.data)); };
        after(m.options.style, () => { try { engine = new Made(m.canvas, m.options, m.ports.map((p: MessagePort) => new PortBackend(p)), ev => scope.postMessage(ev)); } catch (err) { fatal(err as Error); } });
    }
};

// Tells the page the script loaded and ran, so a missing or blocked worker file is noticed at once instead of silently hanging.
// The version lets the page notice a worker file of another version (see `workerReady` in loader.ts).
scope.postMessage({type: 'hello', version: __VERSION__});
