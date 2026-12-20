import {Engine} from './engine/engine.ts';
import {flats} from './geo/geo.ts';
import type {ResolvedStyle} from './style/resolve.ts';

declare const __VERSION__: string; // the version of package.json, set by the build
import {PortBackend, serveTiles} from './tiles/tiles.ts';
import {browserColors, relayWarnings, useColorNames, warnOnce} from './style/expr.ts';
import {part, setPartLoader, type PartName} from './engine/parts.ts';
import {trustedScriptURL} from './page/trusted.ts';

// What the parts that load on demand (parts.ts) take from this file. A part file is built with these modules left
// out, and reads them from `MapJrWorker`, the global of this file (see build.mjs).
export {EngineTransform} from './geo/engine-transform.ts';
export {EXTENT, TILE_SIZE, Transform, clamp, demLevel, keepSize, latFromMerc, lngFromMerc, mercX, mercY, flats, projectionOf, projections, touches} from './geo/geo.ts';
export {SHADERS, VS_COMMON, FS_CLIP_SCREEN, TERRAIN_GLSL, lightOnMap, opaque, skyValues} from './engine/gl.ts';
export {CollisionGrid, FULL_CLIP, boxAround, columnSteps, flatSize, groundSteps, liftOf, lineCircles, padBy, perspective, placeLabels, quadBox, renderItems, stretchAt} from './labels/placement.ts';
export {symbolSrc} from './labels/symbol-src.ts';
export {compileExpr, compileFilter, compileProp, own, paintT, parseColor, pickImage, textOf, warnOnce} from './style/expr.ts';
export {SPEC, LIGHT_PROPS, blend, ease, isGeometrySource, mapTranslate, screenTranslate, tileURL} from './style/style.ts';
export {decodeElevation, sampleElevation} from './tiles/elevation.ts';
export {decodePixels, imagePixels} from './tiles/exact-pixels.ts';
export {checkImage, MAX_TILE_PIXELS} from './tiles/bounds.ts';
export {fetchTile, newPMCache} from './tiles/tile-fetch.ts';
export {withTimeout} from './tiles/requests.ts';
export {buildTile, earcut, eachPolygon, overlaps, toGL} from './tiles/tile.ts';
export {decodeVectorTile} from './tiles/mvt.ts';
export {GEOJSON_LAYER} from './geo/geo.ts';
export {VARIANT} from './style/markers.ts';
export {BASELINE, EM, RTL, RUNS, UPRIGHT, graphemes} from './labels/text.ts';

/** One worker script, two roles: a tile parser, or the host of the whole rendering engine. */
const scope = self as unknown as {onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown): void; importScripts(url: string): void; MapJrPart?: {v?: string}};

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
/** The part that the file just run set: a part built for another version reads exports that have other names (scripts/worker-exports.mjs), so it is refused (#4691). */
const current = () => { const p = scope.MapJrPart; scope.MapJrPart = undefined; if (p?.v !== __VERSION__) throw new Error('version'); return p; };
const fromUrl = async (partName: PartName) => {
    const code = await fromPage.get(partName)?.code;
    scope.MapJrPart = undefined;
    if (code) try { scope.importScripts(trustedScriptURL(code)); return current(); } catch { /* the fetch below */ }
    const url = partUrls[partName];
    if (!url) throw new Error(`[map-jr-gl] E21846 The worker could not load map-jr-gl-worker-${partName}.js, the part of the worker for ${partName}: it has no URL. Set workerUrl to an http(s) URL of map-jr-gl-worker.js.`);
    let blob = '';
    let loaded: unknown;
    try {
        const res = await fetch(url);
        if (res.ok) blob = URL.createObjectURL(new Blob([await res.text(), `\n//# sourceMappingURL=${url.replace(/[?#].*/, '')}.map`], {type: 'text/javascript'}));
    } catch { /* importScripts below */ }
    try {
        try { scope.importScripts(trustedScriptURL(blob || url)); } catch (err) { if (!blob) throw err; scope.importScripts(trustedScriptURL(url)); }
        loaded = current();
    } catch {
        throw new Error(`[map-jr-gl] E31846 The worker could not load ${url}, the part of the worker for ${partName}. Serve map-jr-gl-worker-${partName}.js from the same folder and version as map-jr-gl-worker.js.`);
    } finally { if (blob) URL.revokeObjectURL(blob); }
    return loaded;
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
        // DIAG (#4931, not for merge): where the engine of this worker spends its first seconds.
        {
            const t0 = performance.now(), at = () => Math.round(performance.now() - t0), g = globalThis as any;
            let lines = 0;
            const say = (s: string) => { if (++lines <= 5000) scope.postMessage({type: 'warn', msg: '[diag] w ' + at() + ' ' + s}); };
            say('engine message, since hello ' + Math.round(t0 - helloAt));
            const sums: Record<string, [number, number]> = {};
            let current = '?';
            const P = g.WebGL2RenderingContext?.prototype;
            const wrap = (name: string) => { const f = P?.[name]; if (!f) return; P[name] = function (this: any, ...a: any[]) { const s = performance.now(); try { if (name === 'useProgram') current = a[0]?.__n ?? '?'; return f.apply(this, a); } finally { const d = performance.now() - s, e = sums[name] ??= [0, 0]; e[0]++; e[1] += d; if (d > 80 && at() < 30000) say(`slow ${name} ${Math.round(d)} ms prog=${name === 'getProgramParameter' ? a[0]?.__n + ' pname=' + a[1] : current}`); } }; };
            for (const n of ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getUniformLocation', 'getActiveUniform', 'useProgram', 'texImage2D', 'texSubImage2D', 'bufferData', 'readPixels', 'getError', 'clear', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'getParameter', 'getExtension', 'isContextLost']) wrap(n);
            const oc = g.OffscreenCanvas?.prototype, gc = oc?.getContext;
            if (gc) oc.getContext = function (this: any, ...a: any[]) { const s = performance.now(); try { return gc.apply(this, a); } finally { say('getContext ' + Math.round(performance.now() - s) + ' ms'); } };
            const report = (why: string) => { say(why + ' ' + Object.entries(sums).filter(([, [, ms]]) => ms >= 1).map(([k, [c, ms]]) => `${k}:${c}/${Math.round(ms)}`).join(' ')); for (const k in sums) delete sums[k]; };
            if (g.requestAnimationFrame) {
                const raf = g.requestAnimationFrame.bind(g); let asked = 0;
                g.requestAnimationFrame = (cb: (t: number) => void) => { const n = ++asked, s = at(); return raf((t: number) => { const w = at() - s; const b = performance.now(); cb(t); const d = performance.now() - b; if (n <= 12 || d > 100) report(`rAF #${n} waited ${w} took ${Math.round(d)}`); }); };
            }
            const post = scope.postMessage.bind(scope); let frames = 0;
            scope.postMessage = ((ev: any, ...r: any[]) => { if (ev?.type === 'frame' && ++frames <= 3) say('frame ' + frames); if (ev?.type === 'pong') say('pong ' + ev.n + (ev.hold ? ' hold' : '')); if (ev?.type === 'context') say('context'); return (post as any)(ev, ...r); }) as any;
            setTimeout(() => { const h = scope.onmessage; scope.onmessage = (ev: MessageEvent) => { if (ev.data?.type === 'ping') say('ping ' + ev.data.n + (ev.data.now ? ' now' : '')); const b = performance.now(); try { return h?.call(scope, ev); } finally { const d = performance.now() - b; if (d > 100) report(`slow message ${typeof ev.data === 'object' ? ev.data?.type : ev.data} ${Math.round(d)} ms`); } }; }, 0);
            { let last = performance.now(); setInterval(() => { const now = performance.now(), late = now - last - 1000; last = now; if (late > 300) report(`interval late ${Math.round(late)}`); }, 1000); }
            for (const s of [1, 2, 3, 4, 5, 6, 8, 10]) setTimeout(() => report('timer ' + s + ' s (late ' + (at() - s * 1000) + ')'), s * 1000);
        }
        // The page fires `render` for each `frame` and then answers with the message 0. While a `frame` has no answer, the
        // next ones wait here as one (`frames` is 0 with none on the way, 1 with one on the way and 2 with one more here):
        // a page whose `render` listeners take longer than a frame of the worker got a queue of frames that grew during a
        // move, and its camera (`project()`, the markers) trailed the drawn picture by up to a second (#4063). A `frame`
        // that waits goes before `idle`, because `render` comes before `idle`. The engine also draws no frame while one has
        // no answer (`held`): the canvas showed the next picture while the page still fired `render` with the camera of
        // the one before, up to three frames ahead of `project()` (#4457). (A frame of a resize is drawn at once and waits here.)
        // A `frame` after the first goes in a task after the one that drew it, and the messages after it wait behind it
        // (`late`): the frame of the `OffscreenCanvas` goes to the page at the end of the task that drew it, and a `frame`
        // posted in that task could reach the page before the frame, so that a read of the canvas in a handler of `render`
        // got the frame before. WebKit did so in each frame (#4192), and Chromium on a busy page in about one frame of
        // forty (#4480). The first `frame` goes at once: the first read of the canvas in WebKit is blank anyway, and the
        // page reads it as early as it can for the reads at `idle` (`firstRead` in map.ts, #965).
        // An animation frame of the engine can start before the task that posts the `frame` of the frame before (#4621). The
        // picture of that frame has gone to the page at the end of its task, so `ahead` posts the waiting messages at once,
        // and the engine draws the next frame in this animation frame: its picture reaches the page at the end of this task,
        // after the page has fired `render` for the one before. It does so only while the last `frame` went less than 100 ms
        // ago, and the page answered it within 4 ms and in less time than the engine took to draw the last frame (`lag`, in
        // ms of `Date.now()`, which the answer carries): then the `render` listeners of the page have ended before the next
        // picture can reach it. (A page with a light `render` listener answered in 1.2 ms on the Galaxy S21, the median, and
        // in at most 3.5 ms in Chromium with the CPU of the page slowed eight times.) A busy page, or one whose listeners
        // take longer, could still be in a task when the next picture arrives, and then the engine holds the frame as before
        // (#4457, #4480). The `frame` of the new frame waits for the answer as usual (`frames`), so that the page never has
        // more than one `frame` without an answer. The messages that wait (`wait`) start with a `frame`, and a timer whose
        // list `ahead` has already posted posts nothing.
        let engine: Engine, frames = 0, drawn = 0, wait: object[] = [], sent = 0, lag: number;
        const flush = (q = wait) => q == wait && (wait = [], sent = Date.now(), q.map(ev => scope.postMessage(ev)));
        const emit = (ev: {type: string}) => {
            if (ev.type == 'idle') seen();
            if (ev.type == 'frame' && frames++) frames = 2;
            else if (wait.length || ev.type == 'frame' && drawn++) { if (wait.push(ev) < 2) setTimeout(flush, 0, wait); }
            else { if (ev.type == 'frame') sent = Date.now(); scope.postMessage(ev); }
            // (The engine draws no frame until the page has answered this one, #4457.)
            if (ev.type == 'frame' && engine) engine.held = true;
        };
        const seen = () => { if (frames > 1) { frames = 0; emit({type: 'frame'}); } };
        const ahead = (took: number) => lag < 4 && lag < took && Date.now() - sent < 100 && wait[0] && flush();
        // (The code of a part that the page fetched still comes after the engine has started: #1849.)
        scope.onmessage = ev => {
            if (ev.data > 0) { lag = ev.data - sent; if (frames > 1) seen(); else { frames = 0; engine?.release(); } }
            else if (ev.data.role === 'part') given(ev.data.name).done(ev.data.code); else after(ev.data.style, () => engine?.command(ev.data));
        };
        // (The browser gives the context when the GPU has done the work queued before, which took 5 to 15 s after a map with
        // 3D terrain in software GL: the page knows from this message that the worker waits for the GPU; #4831.)
        after(m.options.style, () => { scope.postMessage({type: 'context'}); try { engine = new Engine(m.canvas, m.options, m.ports.map((p: MessagePort) => new PortBackend(p)), emit); engine.ahead = ahead; engine.waiting = on => scope.postMessage({type: on ? 'context' : 'linked'}); } catch (err) { fatal(err as Error); } });
    }
};

// Tells the page the script loaded and ran, so a missing or blocked worker file is noticed at once instead of silently hanging.
// The version lets the page notice a worker file of another version (see `workerReady` in loader.ts).
const helloAt = performance.now(); // DIAG
scope.postMessage({type: 'hello', version: __VERSION__});
