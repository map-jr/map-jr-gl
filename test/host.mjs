// Tests of the main API (`createMap`, see src/page/host.ts) in a real browser: node test/host.mjs (demo server running)
import {launch, browserName, noWorkerWebGLOn, workerRenders, inWorker, noWorkerRender} from './launch.mjs';
import {watchdog} from './watchdog.mjs';
import {guard} from './suite-guard.mjs';
import {trackMoves} from './worker-moves.mjs';
import {readdirSync, existsSync} from 'node:fs';
import {PNG} from 'pngjs';
import pixelmatch from 'pixelmatch';
import {halvesPNG, sdfSheetPNG, solidPNG} from './png.mjs';
import {workerExportNames} from '../scripts/worker-exports.mjs';

const browser = await launch();
// (A check named [worker] during which the watch moved a map to the main thread fails and says so: #4549.)
const moves = trackMoves(browser);
const origin = `http://localhost:${process.env.PORT || 8080}`; // (the demo server; PORT lets two runs use two servers)
let failed = 0;
// TIMINGS=1 prints, before each check, the seconds since the previous check (to find the slow ones).
let lastCheck = performance.now();
const check = (name, ok, detail = '') => {
    [ok, detail] = moves.result(name, ok, detail);
    const s = process.env.TIMINGS ? `[${((performance.now() - lastCheck) / 1000).toFixed(1)} s] ` : '';
    lastCheck = performance.now();
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${s}${name} ${detail}`); if (!ok) failed++;
    counted(); finished(name);
};
const finished = watchdog(browser, message => { console.log(`FAIL  ${message}`); failed++; });
const {counted, tally} = guard(message => { console.log(`FAIL  ${message}`); failed++; });
// A check that cannot run in this browser prints SKIP with the reason; it is neither passed nor failed.
const skip = (name, reason) => { moves.skip(); console.log(`SKIP  ${name} (${reason})`); counted(); finished(name); };
// Touch events through a CDP session (newCDPSession) exist in Chromium only.
// Elevation tiles are decoded in the tile workers with OffscreenCanvas (#778): without it in a worker, a check of raster-dem
// tiles prints SKIP (#3118).
const checkDecoding = async (page, name, ok, detail) => await inWorker(page, 'typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined"') ? check(name, ok, detail) : skip(name, 'no OffscreenCanvas in workers');
const cdpTouch = browserName === 'chromium', noCDP = `${browserName} has no CDP session for touch events`;

// RENDERER=main or RENDERER=worker runs the checks of one renderer, and CI runs each in its own job (#519). The checks
// after the first loop run with RENDERER=main. Without the variable the suite runs everything.
const only = process.env.RENDERER;
if (only && only !== 'main' && only !== 'worker') { console.log(`FAIL  RENDERER is "${only}". Write RENDERER=main or RENDERER=worker, or leave it out.`); process.exit(1); }
const renderers = only ? [only] : ['worker', 'main'];
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    // CPU_THROTTLE=4 slows the CPU of the page four times (Chromium only), as a loaded CI runner does (#532).
    if (process.env.CPU_THROTTLE) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // The text of each warning that says a map uses the main thread (E798 for a map that asked for the worker, E22148 for
    // workers that do not load), so that a check names the reason (#3144).
    const fellBack = [];
    page.on('console', m => { if (/E798|E22148/.test(m.text())) fellBack.push(m.text()); });
    try {
        await page.goto(`${origin}/bench`); // (a page of the demo server, for its origin; the benchmark does not start)
        // 1. A map from a description, and its state.
        const start = await page.evaluate(async renderer => {
            // (The development build: it has the checks for common mistakes. The production build is tested at the end.)
            const lib = await import('/dist/map-jr-gl.dev.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'host', style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const t = window.t = {lib, style, views: [], seen: [], clicks: []};
            // t.idle(host) resolves at once when the map is idle, and otherwise at the next idle. `subscribe` does not call back
            // with the current value (#2905), so a wait that only subscribes hangs on a map that is already idle. Call it after
            // the step that makes the map busy (createMap, or update() with a new style: both set idle to false at once). It
            // rejects with a message after `ms`, so that a map that never gets idle fails the check and does not hang the run.
            // t.gpuDone() returns when the GPU process has done the work that earlier maps sent it. Call it after the destroy of a map
            // that drew in each frame (a loop of `animations`, a `follow`, an update in each frame). With WebGL in software (SwiftShader
            // in CI and on this VM), the new WebGL context of the next map waited 3 to 4 s for that work, and the next map with the
            // worker renderer then drew no frame within the 5 s of the watch and moved to the main thread (#4549). A new context
            // waits for that work, so one small context here takes the wait outside the next check.
            t.gpuDone = () => { const c = typeof OffscreenCanvas == 'function' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); };
            t.idle = (host, ms = 15000) => new Promise((resolve, reject) => {
                if (host.state.get().idle) return resolve();
                const timer = setTimeout(() => { off(); reject(new Error(`t.idle(): the map was not idle after ${ms} ms`)); }, ms);
                const off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
            });
            t.spec = {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false, onViewChange: v => t.views.push(v)};
            t.host = lib.createMap(el, t.spec);
            t.sync = t.views.length; // (the first view comes after createMap returns)
            t.host.state.subscribe(s => s.loaded, loaded => t.seen.push('loaded:' + loaded));
            t.host.state.subscribe(s => s.view.zoom, zoom => t.seen.push('zoom'));
            t.host.listen('load', () => t.seen.push('load:idle=' + t.host.state.get().idle));
            t.host.listen('idle', () => t.seen.push('idle'));
            const before = t.host.state.get();
            await t.idle(t.host);
            const s = t.host.state.get();
            return {before: before.loaded, loaded: s.loaded, renderer: s.renderer, zoom: s.view.zoom, seen: t.seen, canvas: !!el.querySelector('canvas')};
        }, renderer);
        const startsInWorker = start.renderer === renderer || (renderer === 'worker' && start.renderer === 'main' && !await workerRenders(page)); // (a browser that cannot draw in a worker uses the main thread)
        check(`[${renderer}] createMap: the map loads, and the state says so`, !start.before && start.loaded && startsInWorker && start.zoom === 14.3 && start.seen.includes('loaded:true') && start.seen.indexOf('load:idle=false') >= 0 && start.seen.indexOf('load:idle=false') < start.seen.indexOf('idle') && start.canvas, JSON.stringify({...start, fellBack: fellBack.slice()}));

        // 1-. A map that moves from the worker to the main thread after `load` says so in `renderer` (#1840). The page
        // drops the questions of the watchdog (`ping`) after the first, so the engine in the worker misses them and the
        // map moves about 5 s after its start, after `load` unless the map loads later.
        if (renderer === 'worker') {
            const moved = await (async () => {
                const p = await browser.newPage({viewport: {width: 600, height: 400}});
                moves.expect(p); // (the move of this check is on purpose)
                try {
                    await p.goto(`${origin}/bench`);
                    return await p.evaluate(async () => {
                        const lib = await import('/dist/map-jr-gl.dev.js'), style = await (await fetch('/style.json')).json();
                        // (The page /bench wraps `Worker`: each new worker gets its own `postMessage`.)
                        const Real = Worker;
                        window.Worker = function (...a) { const w = new Real(...a), post = w.postMessage.bind(w); w.postMessage = (m, ...rest) => m && m.type === 'ping' && m.n > 1 ? undefined : post(m, ...rest); return w; };
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0'}));
                        const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 14}, renderer: 'worker', attribution: false});
                        await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
                        const atLoad = host.state.get().renderer, seen = [];
                        host.state.subscribe(s => s.renderer, r => seen.push(r));
                        const until = Date.now() + 20000;
                        while (host.state.get().renderer !== 'main' && Date.now() < until) await new Promise(r => setTimeout(r, 200));
                        const out = {atLoad, now: host.state.get().renderer, seen};
                        host.destroy();
                        return out;
                    });
                } finally { await p.close(); }
            })();
            check(`[${renderer}] state.renderer becomes 'main' when the map moves to the main thread after load`, moved.atLoad !== 'worker' || (moved.now === 'main' && moved.seen.join() === 'main'), JSON.stringify(moved));
        }

        // 1a. The first view is reported once, after createMap returns, and giving it back to `view` moves nothing (#1135).
        const first = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), moves = [];
            const stop = t.host.listen('move', () => moves.push(1));
            const views = t.views.length, v = t.views[0];
            t.host.update({...t.spec, view: v});
            await wait(300);
            stop();
            t.host.update(t.spec); // (the later steps do not own the view)
            return {sync: t.sync, views, zoom: v?.zoom, center: v?.center, bounds: !!v?.bounds, moves: moves.length, after: t.views.length};
        });
        check(`[${renderer}] onViewChange: the first view is reported once, after createMap returns, and giving it back moves nothing`,
            first.sync === 0 && first.views === 1 && first.zoom === 14.3 && first.bounds && first.moves === 0 && first.after === 1, JSON.stringify(first));

        // 1b. once: a promise of the next event; `load` on a loaded map resolves at once.
        const once = await page.evaluate(async () => {
            const h = window.t.host, within = (p, ms) => Promise.race([p.then(e => e.type), new Promise(r => setTimeout(() => r('not settled'), ms))]);
            const load = await within(h.once('load'), 200);
            const moveend = h.once('moveend');
            h.moveTo({zoom: 14.5});
            const moved = await within(moveend, 3000), zoom = h.state.get().view.zoom;
            h.moveTo({zoom: 14.3});
            return {load, moved, zoom};
        });
        check(`[${renderer}] once: resolves with the next event, and once('load') on a loaded map resolves at once`, once.load === 'load' && once.moved === 'moveend' && once.zoom === 14.5, JSON.stringify(once));

        // 1b2. A map in a `display: none` container fires `load` and `idle`, as in MapLibre GL JS, and `display: block`
        // later draws it and fires `idle` again (#964).
        const hidden = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'display:none;width:300px;height:200px'}));
            const h = t.lib.createMap(el, {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false});
            const within = (p, ms) => Promise.race([p.then(() => true), new Promise(r => setTimeout(() => r(false), ms))]);
            const idle = await within(h.once('idle'), 10000);
            el.style.display = 'block';
            const shown = await within(h.once('idle'), 10000), c = el.querySelector('canvas'), out = {idle, shown, width: c.width, want: Math.round(300 * devicePixelRatio)};
            h.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] a map in a display:none container fires idle, and draws once shown (#964)`, hidden.idle && hidden.shown && hidden.width === hidden.want, JSON.stringify(hidden));
        // raster-fade-duration in the main entry: a raster layer that gives none shows its tiles at once (the compat entry
        // fades them in over 300 ms, as MapLibre GL JS does), and a style that sets it fades them in (#1694). The check
        // counts the frames from the answer of the held tile to `idle`: a tile that shows at once takes a few (5 on 2026-11-24), and
        // a fade draws a frame for each step. (A time to `idle` alone says little on the worker renderer, where a loaded
        // CI runner needs more than a second also without a fade.) A tile at the edge of the view fades in over nothing.
        const fades = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            for (const fade of [undefined, 1500]) {
                let release; const held = new Promise(r => release = r), name = 'fade1694h' + (fade ?? 'none');
                t.lib.addProtocol(name, async () => {
                    await held;
                    const c = Object.assign(document.createElement('canvas'), {width: 64, height: 64}); c.getContext('2d').fillRect(0, 0, 64, 64);
                    return {data: await createImageBitmap(c)};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const layer = {id: 'r', type: 'raster', source: 'r', ...(fade !== undefined && {paint: {'raster-fade-duration': fade}})};
                const h = t.lib.createMap(el, {style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 256}}, layers: [layer]}, initialView: {center: [10, 10], zoom: 0}, renderer, attribution: false});
                await new Promise(r => setTimeout(r, 500)); // (`load` waits for the held tile)
                let frames = 0;
                const stop = h.listen('render', () => frames++);
                const idle = Promise.race([h.once('idle'), new Promise(r => setTimeout(r, 8000))]), t0 = performance.now();
                release();
                await idle;
                stop();
                out[fade ?? 'none'] = {frames, ms: Math.round(performance.now() - t0)};
                h.destroy(); el.remove(); t.lib.removeProtocol(name);
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] raster-fade-duration: in the main entry a raster layer that gives none shows a tile at once, and one that sets it fades the tile in (#1694)`,
            fades.none?.frames <= 10 && fades[1500]?.frames >= 20 && fades[1500].ms >= 1400, JSON.stringify(fades));
        // #3535: as in MapLibre GL JS, the fade of raster tiles belongs to the source. A raster layer of the first style fades
        // its tiles in; a source that an update adds in `sources` has no fade, so the tiles of its layer show at once (the
        // first tiles, and the tiles of the next zoom level); an update that changes the raster-fade-duration of the layer
        // gives the source that fade. The tiles of zoom 2 (the first tiles) are red, deeper tiles green, and the tiles above them black. With the main
        // renderer, the middle of the map is read with readPixels in each `render` event, and a frame whose red or green is
        // between 10 and 245 is a frame of a fade. The worker renderer has no drawing buffer on the page, so its frames from
        // the change to `idle` are counted: a few without a fade, one for each step of a fade of 3 s.
        // (`loadingGrid` is off: its gray lines on a tile that has not arrived would read as a frame of a fade, #3945.)
        await page.route(/\/t3535h\//, route => route.fulfill({contentType: 'image/png', body: solidPNG(256, [[0, 0, 0], [0, 0, 0], [255, 0, 0]][+route.request().url().split('/t3535h/')[1].split('/')[0]] ?? [0, 255, 0])}));
        const added3535 = {};
        for (const part of ['style', 'added', 'set']) {
            added3535[part] = await page.evaluate(async ([renderer, part]) => {
                const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px'}));
                const src = {r: {type: 'raster', tiles: [location.origin + `/t3535h/{z}/{x}/{y}.png?${renderer}-${part}`], tileSize: 256}};
                const layer = fade => ({id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': fade}}), slow = 3000, bg = {id: 'bg', type: 'background', paint: {'background-color': '#000'}};
                let spec = {style: {version: 8, sources: part === 'style' ? src : {}, layers: part === 'style' ? [bg, layer(slow)] : [bg]}, view: {center: [0, 0], zoom: 1}, renderer, attribution: false, loadingGrid: false};
                const h = t.lib.createMap(el, spec);
                const idle = () => Promise.race([h.once('idle').then(() => true), new Promise(r => setTimeout(() => r(false), 15000))]);
                let fading = 0, drawn = 0, frames = 0;
                const stop = h.listen('render', () => {
                    frames++;
                    if (renderer === 'worker') return;
                    const c = el.querySelector('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), p = new Uint8Array(4);
                    gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
                    const [r, g] = p;
                    if (r > 10 || g > 10) drawn++;
                    if ((r > 10 && r < 245) || (g > 10 && g < 245)) fading++;
                });
                const out = {};
                const phase = async (name, next) => { fading = drawn = frames = 0; const done = idle(); if (next) h.update(spec = next); out[name + 'Idle'] = await done; out[name] = fading; out[name + 'Drawn'] = drawn; out[name + 'Frames'] = frames; };
                // (In the first part, the first tiles come with the map, before the first phase.)
                if (part === 'style') { fading = drawn = frames = 0; out.firstIdle = await idle(); out.first = fading; out.firstDrawn = drawn; out.firstFrames = frames; }
                // (The other parts add the source once the map has loaded the style: before that, an update loads the style again.)
                else { out.loaded = await idle(); await phase('first', {...spec, sources: src, layers: [layer(part === 'set' ? slow - 1 : slow)]}); }
                if (part === 'set') { h.update(spec = {...spec, layers: [layer(slow)]}); await new Promise(r => setTimeout(r, 300)); }
                await phase('zoom', {...spec, view: {center: [0, 0], zoom: 2}});
                stop(); h.destroy(); el.remove();
                return out;
            }, [renderer, part]).catch(e => ({error: String(e)}));
        }
        check(`[${renderer}] raster-fade-duration: a raster source that an update adds has no fade, so its tiles show at once until an update changes the raster-fade-duration of its layer, as in MapLibre GL JS (#3535)`,
            Object.values(added3535).every(r => r.firstIdle && r.zoomIdle) && (renderer === 'worker'
                ? [added3535.style.firstFrames, added3535.style.zoomFrames, added3535.set.zoomFrames].every(n => n >= 25) && [added3535.added.firstFrames, added3535.added.zoomFrames, added3535.set.firstFrames].every(n => n <= 15)
                : Object.values(added3535).every(r => r.firstDrawn > 0 && r.zoomDrawn > 0) && added3535.style.first >= 5 && added3535.style.zoom >= 5 && added3535.added.first === 0 && added3535.added.zoom === 0 && added3535.set.first === 0 && added3535.set.zoom >= 5), JSON.stringify(added3535));

        // 1c. The events of `listen` and `once` (#500): positions as `[lng, lat]`, a box as `[[west, south], [east, north]]`,
        // the host as `target`, and `preventDefault()` still stops what the map does.
        await page.evaluate(() => {
            const t = window.t, h = t.host, pair = v => Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number');
            t.shapes = {};
            t.stops = ['mousemove', 'touchstart', 'boxzoomend'].map(type => h.listen(type, e => { t.shapes[type] ??= {target: e.target === h, lngLat: pair(e.lngLat), lngLats: e.lngLats && e.lngLats.length > 0 && e.lngLats.every(pair), box: e.boxZoomBounds && e.boxZoomBounds.length === 2 && e.boxZoomBounds.every(pair) && e.boxZoomBounds[0][0] < e.boxZoomBounds[1][0]}; }));
            t.clickOnce = h.once('click').then(e => ({target: e.target === h, lngLat: pair(e.lngLat), prevent: typeof e.preventDefault}));
        });
        await page.mouse.move(400, 300); await page.mouse.move(420, 310); await page.mouse.click(420, 310);
        await page.evaluate(() => { const c = document.querySelector('#host canvas'), o = {pointerType: 'touch', pointerId: 7, clientX: 300, clientY: 300, bubbles: true, isPrimary: true};
            c.dispatchEvent(new PointerEvent('pointerdown', o)); c.dispatchEvent(new PointerEvent('pointerup', o)); });
        await page.keyboard.down('Shift'); await page.mouse.move(300, 200); await page.mouse.down(); await page.mouse.move(500, 400, {steps: 6}); await page.mouse.up(); await page.keyboard.up('Shift');
        await page.waitForTimeout(800);
        const shapes = await page.evaluate(async () => ({...window.t.shapes, click: await window.t.clickOnce}));
        check(`[${renderer}] listen and once: lngLat, lngLats and boxZoomBounds are arrays, and target is the host`,
            shapes.mousemove?.target && shapes.mousemove.lngLat && shapes.touchstart?.target && shapes.touchstart.lngLat && shapes.touchstart.lngLats && shapes.boxzoomend?.target && shapes.boxzoomend.box && shapes.click.target && shapes.click.lngLat && shapes.click.prevent === 'function', JSON.stringify(shapes));
        // (The box zoom ends with an animated fit: wait until the map no longer moves, or a slow machine reads `before` mid-fit, #532.)
        await page.evaluate(async () => { const t = window.t; t.stops.forEach(f => f());
            for (let i = 0, last = ''; i < 100; i++) { const s = t.host.state.get(), now = s.view.center.join(); if (!s.moving && now === last) break; last = now; await new Promise(r => setTimeout(r, 100)); }
            t.before = t.host.state.get().view.center;
            t.stops = [t.host.listen('mousedown', e => e.preventDefault())]; });
        await page.mouse.move(450, 300); await page.mouse.down(); await page.mouse.move(600, 400, {steps: 8}); await page.mouse.up(); await page.waitForTimeout(300);
        const held = await page.evaluate(() => { const t = window.t; t.stops.forEach(f => f()); const now = t.host.state.get().view.center; return {before: t.before, now}; });
        check(`[${renderer}] listen: preventDefault() of a mousedown stops the drag`, held.before[0] === held.now[0] && held.before[1] === held.now[1], JSON.stringify(held));

        // 2. The view: the map reports each change; a view that it reported is not applied again; another view moves the map.
        const view = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            t.host.moveTo({zoom: 15, duration: 300});
            for (let i = 0; i < 100 && !(Math.abs(t.host.state.get().view.zoom - 15) < 1e-6 && !t.host.state.get().moving); i++) await wait(100); // (a slow machine)
            await wait(300);
            const reported = t.views.length, last = t.views.at(-1), old = t.views.at(-2); // (an intermediate view of the latest movement)
            const warned = [], warn = console.warn; console.warn = (...a) => warned.push(a.join(' '));
            const said = () => warned.filter(w => w.includes('update(): "view" is a view that the map reported earlier') && w.includes('moveTo(view)')).length;
            t.host.update(t.spec = {...t.spec, view: old}); // a late echo: a view of the latest movement, passed after its end
            await wait(300);
            const afterEcho = t.host.state.get().view.zoom, echoSaid = said();
            // A view of an earlier movement is a stored view: the map ignores it and warns once.
            t.host.moveTo({zoom: 14.5, duration: 300});
            for (let i = 0; i < 100 && !(Math.abs(t.host.state.get().view.zoom - 14.5) < 1e-6 && !t.host.state.get().moving); i++) await wait(100);
            await wait(300);
            t.host.update(t.spec = {...t.spec, view: last});
            await wait(300);
            t.host.update(t.spec = {...t.spec, view: last});
            await wait(100);
            const storedSaid = said(), stored = t.host.state.get().view.zoom;
            console.warn = warn;
            t.host.update(t.spec = {...t.spec, view: {center: [-74.0, 40.71], zoom: 13.5, bearing: 20, pitch: 0}});
            for (let i = 0; i < 80 && t.host.state.get().view.zoom !== 13.5; i++) await wait(100); // (a slow machine)
            await wait(300);
            const s = t.host.state.get().view;
            return {reported, last: last?.zoom, afterEcho, echoSaid, storedSaid, stored, moved: [s.zoom, s.bearing, +s.center[0].toFixed(3)], zoomEvents: t.seen.filter(x => x === 'zoom').length};
        });
        check(`[${renderer}] the view: changes are reported, a reported view is not applied again and warns once in the development build for a stored view and not for a late echo (#1190), a new view moves the map`,
            view.reported >= 2 && view.last === 15 && view.afterEcho === 15 && view.echoSaid === 0 && view.storedSaid === 1 && view.stored === 14.5 && view.moved.join() === '13.5,20,-74' && view.zoomEvents >= 2, JSON.stringify(view));

        // 2 (continued). The state says `moving: true` and `idle: false` when `moveTo()` returns with a duration, before the engine reports (#4060). Two maps on one page do not share it.
        const early = await page.evaluate(async () => {
            const t = window.t, h = t.host, wait = ms => new Promise(r => setTimeout(r, ms)), at = () => { const s = h.state.get(); return [s.moving, s.idle]; };
            for (let i = 0; i < 100 && (h.state.get().moving || !h.state.get().idle); i++) await wait(100);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:200px;z-index:98'}));
            const other = t.lib.createMap(el, {style: t.spec.style, initialView: {center: [10, 10], zoom: 3}, renderer: t.spec.renderer, attribution: false});
            const out = {};
            h.moveTo({zoom: h.state.get().view.zoom + 0.5, duration: 400});
            out.after = at(); out.otherAfter = [other.state.get().moving];
            // A jump that replaces the animation before the engine reports ends the state.
            h.moveTo({zoom: h.state.get().view.zoom - 0.25});
            out.jumped = at();
            for (let i = 0; i < 100 && (h.state.get().moving || !h.state.get().idle); i++) await wait(100);
            out.settled = at();
            // The map is destroyed before the engine reports.
            other.moveTo({zoom: 4, duration: 400});
            out.other = [other.state.get().moving, other.state.get().idle];
            other.destroy();
            out.destroyed = [other.state.get().moving];
            el.remove();
            // An animation ends with `moving: false` and `idle: true`.
            h.moveTo({zoom: h.state.get().view.zoom + 0.5, duration: 200});
            for (let i = 0; i < 100 && (h.state.get().moving || !h.state.get().idle); i++) await wait(100);
            out.ended = at();
            return out;
        });
        check(`[${renderer}] moveTo() with a duration: the state says moving and not idle when the call returns, a jump or destroy() ends it, and another map is not affected (#4060)`,
            early.after[0] && !early.after[1] && !early.otherAfter[0] && !early.jumped[0] && early.settled[0] === false && early.settled[1] && early.other[0] && !early.other[1] && !early.destroyed[0] && !early.ended[0] && early.ended[1], JSON.stringify(early));

        // 2 (continued). A jump says `idle: false` when `moveTo()` returns, and the state is idle again when the engine reports, also for a jump to the view that the map has (#4538).
        const jump = await page.evaluate(async () => {
            const t = window.t, h = t.host, wait = ms => new Promise(r => setTimeout(r, ms)), settled = () => { const s = h.state.get(); return !s.moving && s.idle; };
            const settle = async () => { for (let i = 0; i < 100 && !settled(); i++) await wait(100); return settled(); };
            const out = {start: await settle()};
            h.moveTo({zoom: h.state.get().view.zoom + 0.5});
            out.jumped = h.state.get().idle;
            out.jumpedEnd = await settle();
            h.moveTo({zoom: h.state.get().view.zoom});
            out.same = h.state.get().idle;
            out.sameEnd = await settle();
            return out;
        });
        check(`[${renderer}] moveTo() without a duration: the state says idle: false when the call returns and idle: true again at the report of the engine (#4538)`,
            jump.start && jump.jumped === false && jump.jumpedEnd && jump.same === false && jump.sameEnd, JSON.stringify(jump));

        // 2b. update() with the description object that the map already has warns once in the development build (#1144); a new object does not.
        const same = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const warned = [], warn = console.warn; console.warn = (...a) => warned.push(a.join(' '));
            const said = () => warned.filter(w => w.includes('update(): this is the description object that the map already has')).length;
            const d = t.spec = {...t.spec};
            t.host.update(d);
            await wait(300);
            const fresh = said();
            t.host.update(d); t.host.update(d);
            await wait(300);
            console.warn = warn;
            return {fresh, same: said()};
        });
        check(`[${renderer}] update() with the description object that the map has warns once in the development build (#1144)`, same.fresh === 0 && same.same === 1, JSON.stringify(same));

        // 2a. moveTo with `fly` (#43) zooms out and back in on the way, as flyTo of MapLibre GL JS. (For these 1960 pixels
        // at zoom 13.75 in a view of 900 pixels, the curve goes down to zoom 12.33; the state sees the frames that the engine draws.)
        const fly = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            // (The new view of check 2 can still be moving on a slow machine, and its end would replace the flight, #532.)
            for (let i = 0, last = ''; i < 100; i++) { const s = t.host.state.get(), now = s.view.center.join() + s.view.zoom; if (!s.moving && now === last) break; last = now; await wait(100); }
            const start = t.host.state.get().view;
            // (The engine in a worker on a loaded machine without a GPU can draw no frame for more than a second while the
            // tiles of the lower zoom arrive, and the flight goes on in that time: at the speed 0.6 (3.5 s) such a gap hid
            // the lowest part of the flight from the state in CI (#4205). At the speed 0.2 the flight takes about 11 s, and the
            // state sees zoom levels below 13.25 for about half of it. `gap` is the longest time without a view, in ms.)
            let low = 99, views = 0, gap = 0, last = performance.now();
            const off = t.host.state.subscribe(s => s.view.zoom, z => { const now = performance.now(); low = Math.min(low, z); views++; gap = Math.max(gap, now - last); last = now; });
            t.host.moveTo({center: [-73.9, 40.75], zoom: start.zoom, fly: {speed: 0.2}});
            // (`moving` can come with the first frame of the engine and not with the call: wait for it, and report how long it took, #1335.)
            const began = performance.now();
            for (let i = 0; i < 250 && !t.host.state.get().moving; i++) await wait(20);
            const first = Math.round(performance.now() - began);
            for (let i = 0; i < 300 && t.host.state.get().moving; i++) await wait(100);
            off();
            const end = t.host.state.get().view;
            t.host.moveTo({center: start.center, zoom: start.zoom});
            return {low, start: start.zoom, end: [+end.center[0].toFixed(3), end.zoom], views, gap: Math.round(gap), first};
        });
        check(`[${renderer}] moveTo with fly zooms out on the way and ends at the view (#43)`,
            fly.low < fly.start - 0.5 && fly.end[0] === -73.9 && fly.end[1] === fly.start, JSON.stringify(fly));

        // 2b. Padding per side (#212): fitBounds and moveTo with bounds take {top, right, bottom, left} as fitPadding for the fit, and
        // the description has the padding of the map. moveTo leaves the padding of the map as the description gave it (#501).
        const padding = await page.evaluate(async () => {
            const t = window.t, m = t.host._map, b = [[-74.02, 40.70], [-74.00, 40.72]], mid = [-74.01, 40.71];
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const at = () => { const p = m.project(mid); return [Math.round(p.x), Math.round(p.y)]; };
            const warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(a.join(' '));
            t.host.fitBounds(b, {fitPadding: {left: 400, top: 10, right: 10, bottom: 10}, duration: 0});
            const fit = at();
            t.host.moveTo({center: mid, fitPadding: {left: 300}});
            const ignored = at();
            await wait(300);
            t.host.update({...t.spec, padding: {right: 300}});
            const spec = at();
            t.host.moveTo({bounds: b, fitPadding: {left: 400, top: 10, right: 10, bottom: 10}, bearing: 20, pitch: 30});
            // (The state store follows the engine, which reports a jump with its next frame: that frame comes more than 300 ms
            // after the command on a slow machine without a GPU, #1335. Wait for the view that was asked for.)
            const asked = performance.now();
            for (let i = 0; i < 250 && !(Math.round(t.host.state.get().view.bearing) === 20 && Math.round(t.host.state.get().view.pitch) === 30); i++) await wait(20);
            const v = t.host.state.get().view, bounds = {bearing: Math.round(v.bearing), pitch: Math.round(v.pitch), first: Math.round(performance.now() - asked)};
            t.host.moveTo({center: mid, bearing: 0, pitch: 0});
            const kept = at();
            t.host.update({...t.spec, padding: {right: 300}});
            const same = at();
            t.host.moveTo({bounds: b, fitPadding: 20, fly: true, duration: 300});
            await wait(200);
            for (let i = 0; i < 50 && t.host.state.get().moving; i++) await wait(100);
            const flown = at();
            const {fitBounds} = t.host;
            let detached = 'ok';
            try { fitBounds(b, {duration: 0}); } catch (e) { detached = e.message; }
            t.host.update({...t.spec, padding: 0});
            const cleared = at();
            t.host.moveTo({center: mid});
            console.warn = warn;
            const {width: w, height: h} = document.getElementById('host').getBoundingClientRect();
            return {w, h, fit, ignored, spec, bounds, kept, same, flown, cleared: at(), detached, warned: warned.filter(w => w.includes('moveTo()')).length};
        });
        // (The container is w × h, 900 × 600 where the page has no scroll bars; Firefox on macOS makes it 14 px smaller (#774).
        // The centre of the rest of the map is at x = 400 + (w - 410) / 2 (645), w / 2 with no padding (450), and (w - 300) / 2
        // with the padding {right: 300} of the description (300), also for the fly, whose y is h / 2.)
        const P = padding, near = (a, b) => Math.abs(a - b) <= 2, half = P.w / 2, rest = (P.w - 300) / 2;
        check(`[${renderer}] padding per side: fitBounds takes {top, right, bottom, left}, and padding of the description moves the centre`,
            near(P.fit[0], 400 + (P.w - 410) / 2) && near(P.spec[0], rest) && near(P.cleared[0], half), JSON.stringify(padding));
        // 2c. The first fit of initialView.bounds keeps the padding of the description free, as moveTo does (#1162).
        const firstFit = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:900px;height:400px'}));
            const bounds = [[-75, 40.70], [-73, 40.72]]; // (wide, so that the width limits the zoom)
            const h = t.lib.createMap(el, {style: t.style, padding: {left: 320}, initialView: {bounds, fitPadding: 40}, renderer, attribution: false});
            await wait(300);
            const first = h._map.getZoom();
            h.moveTo({bounds, fitPadding: 40});
            await wait(300);
            const later = h._map.getZoom();
            h.destroy(); el.remove();
            return {first, later};
        }, renderer);
        check(`[${renderer}] initialView.bounds is fitted into the part that the padding of the description leaves free (#1162)`,
            Math.abs(firstFit.first - firstFit.later) < 1e-6, JSON.stringify(firstFit));
        // 2c. A fit of a box at a bearing keeps every corner of the box in view, for initialView and for moveTo (#1686).
        const turned = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:800px;height:600px'}));
            const bounds = [[-74.1, 40.70], [-73.9, 40.72]], corners = [[-74.1, 40.70], [-74.1, 40.72], [-73.9, 40.70], [-73.9, 40.72]];
            const outside = m => corners.filter(c => { const p = m.project(c); return p.x < -0.5 || p.y < -0.5 || p.x > 800.5 || p.y > 600.5; }).length;
            const h = t.lib.createMap(el, {style: t.style, initialView: {bounds, bearing: 45}, renderer, attribution: false});
            await wait(300);
            const first = outside(h._map), firstZoom = h._map.getZoom();
            h.moveTo({bounds, bearing: 90});
            await wait(300);
            const later = outside(h._map);
            h.destroy(); el.remove();
            return {first, firstZoom, later};
        }, renderer);
        check(`[${renderer}] a fit of bounds at a bearing keeps every corner of the box in view (#1686)`,
            turned.first === 0 && turned.later === 0 && turned.firstZoom < 11.4, JSON.stringify(turned));
        // 2c. After a lost WebGL context, the new engine has the padding of the description (#1050). The camera that the
        // engine reports after a move carries its padding.
        if (renderer === 'main') {
            const restarted = await page.evaluate(async () => {
                const t = window.t, until = (m, type) => new Promise(r => { m.once(type, r); setTimeout(r, 15000); });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const h = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, padding: {left: 50}, initialView: {center: [10, 45], zoom: 2}, renderer: 'main', attribution: false});
                const m = h._map;
                await until(m, 'idle');
                const before = m.tr.padding.join();
                const restored = until(m, 'webglcontextrestored');
                m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
                await restored;
                await until(m, 'idle');
                const moved = until(m, 'moveend');
                m.easeTo({zoom: 4, duration: 50});
                await moved;
                const after = m.tr.padding.join();
                h.destroy(); el.remove();
                return {before, after};
            });
            check('[main] after a lost WebGL context, the padding of the description stays (#1050)',
                restarted.before === '0,0,0,50' && restarted.after === '0,0,0,50', JSON.stringify(restarted));
        }
        // 2c. A view in the URL overrides initialView.bounds as it overrides center and zoom (#1157).
        const urlView = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const before = location.href;
            history.replaceState(history.state, '', '#11/40.7/-74.0');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:900px;height:400px'}));
            const h = t.lib.createMap(el, {style: t.style, hash: true, initialView: {bounds: [[7, 45], [9, 47]]}, renderer, attribution: false});
            await wait(300);
            const out = {zoom: h._map.getZoom(), lng: h._map.getCenter().lng};
            h.destroy(); el.remove();
            history.replaceState(history.state, '', before);
            return out;
        }, renderer);
        check(`[${renderer}] a view in the URL overrides initialView.bounds (#1157)`,
            Math.abs(urlView.zoom - 11) < 1e-6 && Math.abs(urlView.lng + 74) < 1e-3, JSON.stringify(urlView));
        check(`[${renderer}] moveTo leaves the padding of the map as the description gave it, and fitPadding without bounds warns once (#501)`,
            near(P.ignored[0], half) && near(P.ignored[1], P.h / 2) && near(P.kept[0], rest) && near(P.same[0], rest) && P.warned === 1, JSON.stringify(padding));
        check(`[${renderer}] moveTo with bounds fits the box with its padding, with bearing and pitch, and with fly, and a destructured fitBounds works (#501)`,
            padding.bounds.bearing === 20 && padding.bounds.pitch === 30 && near(P.flown[0], rest) && near(P.flown[1], P.h / 2) && padding.detached === 'ok', JSON.stringify(padding));

        // 2c. fitBounds jumps by default like moveTo, and animates with a duration (#1154).
        const fitJump = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const zoom = () => t.host._map.getZoom(); // (the state store follows the map a frame later)
            t.host.moveTo({center: [-74.01, 40.71], zoom: 3});
            t.host.fitBounds([[-74.02, 40.70], [-74.00, 40.72]]);
            const jumped = zoom();
            // (The engine reports the move with its first frame, which on a slow machine without a GPU comes more than 150 ms
            // after the command, while the animation runs from the command. Read the view at the first report of a zoom
            // other than 3, and not at a fixed time. The check waits for the end of the animation before it goes on: an
            // animation that goes on is cancelled by the padding of an update() of check 3, so that four more checks run with
            // the map at zoom 3, #1335.)
            // (In a worker the next frame waits for the GPU process, which on a machine without a GPU can be busy for 1 to 5 s
            // (#2303). The frames of the engine come promptly before such a wait and then not at all, so no wait before the
            // animation can show that its frames will come. Then the 800 ms end before the first report, and that report has
            // the end zoom as a jump has. Such an attempt shows nothing, and the check makes it again, up to five times. An
            // attempt counts when its first report comes in the first half of the animation, where the zoom is at most 11.8
            // (the bound is a zoom below 12.96): a fitBounds that jumps is reported at its end zoom then, and fails.)
            const attempts = [];
            for (let n = 0; n < 5; n++) {
                // (The jump back to zoom 3 is a change, so the engine reports it; that report is not read as the animation.)
                const back = new Promise(r => { const off = t.host.listen('move', () => { off(); r(); }); setTimeout(() => { off(); r(); }, 10000); });
                t.host.moveTo({center: [-74.01, 40.71], zoom: 3});
                await back;
                let seen;
                const began = performance.now();
                const off = t.host.listen('move', () => { if (!seen && zoom() !== 3) seen = {at: Math.round(performance.now() - began), during: zoom()}; });
                t.host.fitBounds([[-74.02, 40.70], [-74.00, 40.72]], {duration: 800});
                for (let i = 0; i < 500 && !seen; i++) await wait(20);
                off();
                for (let i = 0; i < 100 && t.host.state.get().moving; i++) await wait(100);
                attempts.push(seen ?? {at: null});
                if (seen && seen.at < 400) break;
            }
            const last = attempts.at(-1);
            return {jumped, counted: last.at !== null && last.at < 400, first: last.at, during: last.during, attempts: attempts.map(a => a.at), end: zoom()};
        });
        check(`[${renderer}] fitBounds jumps without a duration and animates with duration 800 (#1154)`,
            fitJump.jumped > 12 && fitJump.counted && fitJump.during < fitJump.jumped - 1 && Math.abs(fitJump.end - fitJump.jumped) < 0.25, JSON.stringify(fitJump));

        // 2d. update() with the padding going from 0 to unset is no change, and does not cancel a running animation (#1351).
        const padKept = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            // (In a worker the report of the `moveTo` jump can come after the call of `fitBounds`. Before the fix of #4327 that report
            // ended the move: `moving` was false and the zoom stayed at 3 (`end: 3`). The check "[worker] the report of a jump
            // before a fitBounds does not end its move (#4327)" tests that cause. When the first frame of the engine after the
            // `fitBounds` comes after its end, its camera is the one of the end of the `fitBounds` before: the engine sent no report
            // then, with the same values (#4327, "a jump and an ease back before the next frame"). The state says `moving` from the
            // call of `fitBounds` (`sent`), so the update comes during the move also when the engine has not drawn a frame yet.
            // The engine can stall for 1 to 5 s on a machine without a GPU (#2303): the end of the move then comes late, and the
            // check waits up to 15 s for it. An update that cancelled the move leaves the zoom at 3, #4638.)
            t.host.update({...t.spec, padding: 0});
            t.host.moveTo({center: [-74.01, 40.71], zoom: 3});
            t.host.fitBounds([[-74.02, 40.70], [-74.00, 40.72]], {duration: 800});
            const sent = t.host.state.get().moving;
            t.host.update({...t.spec});
            for (let i = 0; i < 150 && t.host.state.get().moving; i++) await wait(100);
            const end = t.host._map.getZoom();
            // (When this check fails, the map is put at the view that the fitBounds should have reached, so that the checks
            // after it do not run at zoom 3 and fail too: four checks of the worker renderer failed with this one, #1418.)
            if (end <= 12) t.host.fitBounds([[-74.02, 40.70], [-74.00, 40.72]]);
            return {end, sent, moving: t.host.state.get().moving};
        });
        check(`[${renderer}] update() with padding from 0 to unset does not cancel a running fitBounds (#1351)`, padKept.sent && padKept.end > 12, JSON.stringify(padKept));

        // 3. A new style object: a layer is added and found by a query; with the old style again it is gone.
        const style = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const idle = () => new Promise(r => { let at = t.host.state.get().idle ? performance.now() : 0; const off = t.host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const at = [{x: 0, y: 0}, {x: 900, y: 600}];
            const added = {...t.style, layers: [...t.style.layers, {id: 'test-water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': '#f00'}}]};
            t.host.update(t.spec = {...t.spec, style: added});
            await wait(200); await idle();
            const withLayer = (await t.host.queryFeatures(at, {layers: ['test-water']})).length;
            // One filter and one paint value of a layer of a new style object: edits, and no new style (#858).
            let loads = 0;
            const count = () => loads++, map = t.host._map;
            map.on('style.load', count);
            const edited = {...added, layers: added.layers.map(l => l.id === 'test-water' ? {...l, filter: ['==', ['get', 'class'], 'no-such-class'], paint: {'fill-color': '#00f'}} : l)};
            t.host.update(t.spec = {...t.spec, style: edited});
            await wait(200); await idle();
            const live = map.getStyle().layers.find(l => l.id === 'test-water');
            const inPlace = {loads, filtered: (await t.host.queryFeatures(at, {layers: ['test-water']})).length, color: live?.paint?.['fill-color'], filter: JSON.stringify(live?.filter)};
            // A new order of the layers of the style object, and a new layer before one that stays: moves, and no new style (#875).
            const two = {...edited, layers: [...edited.layers, {id: 'test-water-2', type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': '#0f0'}}]};
            t.host.update(t.spec = {...t.spec, style: two});
            await wait(200); await idle();
            const ids = () => map.getStyle().layers.map(l => l.id).filter(id => id.startsWith('test-water')).join();
            const n = two.layers.length, swapped = {...two, layers: [...two.layers.slice(0, n - 2), two.layers[n - 1], {...two.layers[n - 2], filter: undefined}]};
            t.host.update(t.spec = {...t.spec, style: swapped});
            await wait(200); await idle();
            const swapOrder = ids(), swapTop = (await t.host.queryFeatures(at, {layers: ['test-water', 'test-water-2']}))[0]?.layer?.id;
            const front = {...swapped, layers: [...swapped.layers.slice(0, n - 2), {id: 'test-water-0', type: 'fill', source: 'omt', 'source-layer': 'water'}, ...swapped.layers.slice(n - 2)]};
            t.host.update(t.spec = {...t.spec, style: front});
            await wait(200); await idle();
            inPlace.moves = {swapOrder, swapTop, frontOrder: ids(), loads};
            map.off('style.load', count);
            t.host.update(t.spec = {...t.spec, style: t.style});
            await wait(200); await idle();
            const without = (await t.host.queryFeatures(at, {layers: ['test-water']})).length;
            const raw = (await t.host.querySource('omt', {x: 450, y: 300}, {radius: 30})).length;
            return {withLayer, without, raw, inPlace};
        });
        check(`[${renderer}] update with a new style: a layer comes and goes, and queries find features`, style.withLayer > 0 && style.without === 0 && style.raw > 0, JSON.stringify(style));

        // A new order of the layers of `layers`, and a new layer before one that stays: the map moves and adds the layers
        // and loads no style (#859).
        const order = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms)), box = [{x: 0, y: 0}, {x: 900, y: 600}];
            const fill = (id, color) => ({id, type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': color}});
            const ours = () => map.getStyle().layers.map(l => l.id).filter(id => id.startsWith('o-')).join();
            const top = async () => (await t.host.queryFeatures(box, {layers: ['o-a', 'o-b', 'o-c']}))[0]?.layer?.id;
            const base = t.spec.layers ?? [];
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('o-a', '#f00'), fill('o-b', '#00f')]});
            await wait(1200);
            const first = {order: ours(), top: await top()};
            let loads = 0;
            const count = () => loads++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('o-b', '#00f'), fill('o-a', '#f00')]});
            await wait(1200);
            const swapped = {order: ours(), top: await top()};
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('o-c', '#0f0'), fill('o-b', '#00f'), fill('o-a', '#f00')]});
            await wait(1200);
            const inserted = {order: ours(), top: await top()};
            map.off('style.load', count);
            t.host.update(t.spec = {...t.spec, layers: base});
            await wait(800);
            return {first, swapped, inserted, loads, gone: ours()};
        });
        check(`[${renderer}] update with a new order of layers, and with a new layer before one that stays: the map draws the new order and loads no style (#859)`,
            order.first.order === 'o-a,o-b' && order.first.top === 'o-b' && order.swapped.order === 'o-b,o-a' && order.swapped.top === 'o-a'
            && order.inserted.order === 'o-c,o-b,o-a' && order.inserted.top === 'o-a' && order.loads === 0 && order.gone === '', JSON.stringify(order));
        // A new order of the layers of the style object changes only the draw order: no tile is built or loaded again (#961).
        const reorder = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), style = t.style;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:600px'}));
            const spec = {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec), map = host._map;
            // The report is on from the start, so that the check knows each tile that is on its way. The overview tiles
            // (three levels above the view) are requested after the first `idle` and load while the map stays idle (#326,
            // #360): under load they came after the reorder and counted as its work (#3589). `settled` waits until the
            // map is idle, the overview has been requested, and no requested tile is still on its way.
            let steps = {};
            const pending = new Set(), keys = e => [].concat(e.key), z = key => +key.slice(key.lastIndexOf('|') + 1).split('/')[0];
            let overview = false;
            map._tileReport(true);
            map.on('tile', e => {
                if (e.kind === 'frame') return;
                steps[e.kind] = (steps[e.kind] ?? 0) + 1;
                for (const key of keys(e)) {
                    if (e.kind === 'req') { pending.add(key); if (z(key) < Math.floor(map.getZoom())) overview = true; } else if (e.kind !== 'ans') pending.delete(key);
                }
            });
            const settled = async (more = () => true) => {
                for (let i = 0; i < 600; i++) { if (host.state.get().idle && overview && !pending.size && more()) return true; await wait(50); }
                return false;
            };
            const ready = await settled(); await wait(300);
            const layers = style.layers, fill = layers.findIndex(l => l.type === 'fill'), last = layers.findLastIndex(l => l.type !== 'symbol');
            const moved = layers.filter((_, i) => i !== fill);
            moved.splice(moved.indexOf(layers[last]) + 1, 0, layers[fill]);
            steps = {};
            host.update({...spec, style: {...style, layers: moved}});
            await wait(300); await settled();
            const order = map.getStyle().layers.map(l => l.id).indexOf(layers[fill].id) === last;
            // (A positive control: a zoom out after the reorder loads new tiles, so the map must report `req`. Without it
            // the check passes on an empty report, as it did on the shared map of the suite; #976. The wait is for those
            // requests, which a loaded page sends later than the next look at the state.)
            const after = {...steps};
            host.moveTo({zoom: 12.3, duration: 0}); await settled(() => (steps.req ?? 0) > (after.req ?? 0));
            const control = (steps.req ?? 0) - (after.req ?? 0);
            host.destroy(); el.remove();
            return {fill: fill >= 0 && fill < last, ready, order, steps: after, control};
        }, renderer);
        check(`[${renderer}] update with a new order of the layers of the style object builds no tile again (#961)`,
            reorder.fill && reorder.ready && reorder.order && !reorder.steps.rebuild && !reorder.steps.req && !reorder.steps.drop && reorder.control > 0, JSON.stringify(reorder));
        // A changed minzoom of a layer of `layers` and of a layer of the style object: the map changes the zoom range in
        // place, loads no style, and draws the layer only at the new zooms (#871).
        const range = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms)), box = [{x: 0, y: 0}, {x: 900, y: 600}];
            const above = Math.floor(map.getZoom()) + 2, base = t.spec.layers ?? [], style = t.spec.style;
            const fill = (id, minzoom) => ({id, type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': '#f0f'}, ...(minzoom === undefined ? {} : {minzoom})});
            const found = async id => (await t.host.queryFeatures(box, {layers: [id]})).length;
            const withStyle = z => ({...style, layers: [...style.layers, fill('z-style', z)]});
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('z-layers')], style: withStyle()});
            await wait(1500);
            const before = {layers: await found('z-layers'), style: await found('z-style')};
            let loads = 0;
            const count = () => loads++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('z-layers', above)], style: withStyle(above)});
            await wait(1500);
            const after = {layers: await found('z-layers'), style: await found('z-style'), min: map.getLayer('z-layers')?.minzoom, styleMin: map.getLayer('z-style')?.minzoom};
            t.host.update(t.spec = {...t.spec, layers: [...base, fill('z-layers')], style: withStyle()});
            await wait(1500);
            const back = {layers: await found('z-layers'), style: await found('z-style')};
            map.off('style.load', count);
            t.host.update(t.spec = {...t.spec, layers: base, style});
            await wait(1000);
            return {before, after, back, loads, above};
        });
        check(`[${renderer}] update with a new minzoom of a layer of layers and of the style object: the map draws the layer only at the new zooms and loads no style (#871)`,
            range.before.layers > 0 && range.before.style > 0 && range.after.layers === 0 && range.after.style === 0 && range.after.min === range.above && range.after.styleMin === range.above
            && range.back.layers > 0 && range.back.style > 0 && range.loads === 0, JSON.stringify(range));
        // A new filter of a layer that another layer names in `ref` reaches that layer too, as in MapLibre GL JS (#1814).
        const refEdit = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms)), box = [{x: 0, y: 0}, {x: 900, y: 600}], style = t.spec.style;
            const withRef = filter => ({...style, layers: [...style.layers, {id: 'ref-p', type: 'fill', source: 'omt', 'source-layer': 'water', ...(filter ? {filter} : {}), layout: {visibility: 'visible'}, paint: {'fill-color': '#f0f'}}, {id: 'ref-c', ref: 'ref-p', paint: {'fill-color': '#0ff'}}]});
            const found = async () => (await t.host.queryFeatures(box, {layers: ['ref-c']})).length;
            t.host.update(t.spec = {...t.spec, style: withRef()});
            await wait(1500);
            const before = await found();
            let loads = 0;
            const count = () => loads++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, style: withRef(['==', ['get', 'class'], 'no-such-class'])});
            await wait(1500);
            const after = {found: await found(), filter: JSON.stringify(map.getLayer('ref-c')?.filter), loads};
            map.off('style.load', count);
            t.host.update(t.spec = {...t.spec, style});
            await wait(1000);
            return {before, after};
        });
        check(`[${renderer}] update with a new filter of a layer that a layer with ref names: both layers get the filter, and the map loads no style (#1814)`,
            refEdit.before > 0 && refEdit.after.found === 0 && refEdit.after.filter?.includes('no-such-class') && refEdit.after.loads === 0, JSON.stringify(refEdit));
        check(`[${renderer}] update with a style object that changes one filter and one paint value of a layer: the map edits the layer and loads no style (#858)`,
            style.inPlace.loads === 0 && style.inPlace.filtered === 0 && style.inPlace.color === '#00f' && style.inPlace.filter.includes('no-such-class'), JSON.stringify(style.inPlace));
        check(`[${renderer}] update with a style object whose layers have a new order, and a new layer before one that stays: the map draws the new order and loads no style (#875)`,
            style.inPlace.moves.swapOrder === 'test-water-2,test-water' && style.inPlace.moves.swapTop === 'test-water' && style.inPlace.moves.frontOrder === 'test-water-0,test-water-2,test-water' && style.inPlace.moves.loads === 0, JSON.stringify(style.inPlace.moves));

        // A pair {light, dark}, and in one update() another colorScheme and a paint change of a layer of the dark style:
        // the map loads the dark style, and the paint change is in it (#858).
        const pair = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms));
            const id = t.style.layers.find(l => l.type === 'fill').id, mark = (c, extra) => ({...t.style, metadata: {...t.style.metadata, scheme: c}, layers: t.style.layers.map(l => l.id === id ? {...l, paint: {...l.paint, 'fill-color': extra}} : l)});
            t.host.update(t.spec = {...t.spec, style: {light: mark('light', '#111111'), dark: mark('dark', '#222222')}, colorScheme: 'light'});
            await wait(1500);
            let loads = 0;
            const count = () => loads++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, style: {light: mark('light', '#111111'), dark: mark('dark', '#333333')}, colorScheme: 'dark'});
            await wait(1500);
            map.off('style.load', count);
            const live = map.getStyle(), out = {loads, scheme: live.metadata?.scheme, color: live.layers.find(l => l.id === id)?.paint?.['fill-color']};
            const {colorScheme: _, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            await wait(1500);
            return out;
        });
        check(`[${renderer}] update with a style pair, another colorScheme and a paint change at once: the map loads the other style of the pair, with the paint change (#858)`,
            pair.loads >= 1 && pair.scheme === 'dark' && pair.color === '#333333', JSON.stringify(pair));

        // 3a. A style URL that fails, with `extend`: `onError` gets the error with the URL and the status, the state has no `error` (#655), and no promise is left rejected.
        const badStyle = await page.evaluate(async () => {
            const t = window.t, el = document.body.appendChild(document.createElement('div'));
            let message;
            const host = await new Promise(r => {
                const host = t.lib.createMap(el, {style: '/no-such-style.json', layers: [{id: 'extra', type: 'background'}], attribution: false, onError: e => { message ??= e.message; r(host); }});
                setTimeout(() => r(host), 4000);
            });
            const inState = 'error' in host.state.get();
            host.destroy(); el.remove();
            return {message, inState};
        });
        check(`[${renderer}] a style URL that fails: onError has the URL and the status, the state has no "error", and no promise is left rejected`, /Style \/no-such-style\.json: HTTP 404/.test(badStyle.message ?? '') && badStyle.inState === false && !errors.length, JSON.stringify({badStyle, errors}));

        // The first `idle` does not wait for a camera that has just stopped (#436): the first camera of a map is not a
        // movement. The time from the first frame to the first `idle` of a map with a background only is compared with
        // the time from the first frame after a `moveTo` to the next `idle`, which has the wait of 200 ms for a camera
        // that has stopped. The first is less than half of the second, on a fast machine and on a slow one alike: the
        // time of the start of the map (the engine, the WebGL context) is not in either (#3022). With the fault, the two
        // are about equal. The shortest of three maps is read, so that a slow moment of the machine does not decide.
        const firstIdle = await page.evaluate(async renderer => {
            const t = window.t, first = [], moved = [];
            for (let i = 0; i < 3; i++) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, renderer, attribution: false});
                let frame = 0;
                host.listen('render', () => { frame ||= performance.now(); });
                const idle = () => new Promise(r => { const stop = host.listen('idle', () => { stop(); r(performance.now()); }); });
                first.push(Math.round(await idle() - frame));
                frame = 0;
                host.moveTo({center: [10, 10], zoom: 3});
                moved.push(Math.round(await idle() - frame));
                host.destroy(); el.remove();
            }
            return {first, moved};
        }, renderer);
        check(`[${renderer}] the first idle of a map does not wait a fifth of a second for a camera that has just stopped (#436)`, Math.min(...firstIdle.first) < Math.min(...firstIdle.moved) / 2, JSON.stringify(firstIdle));

        // `idle` does not come in the callback of the map's ResizeObserver (#751). The engine on the main thread draws the
        // new size at once in that callback; code that runs on `idle` and changes the layout there (here, a new map) made
        // WebKit report "ResizeObserver loop completed with undelivered notifications" as a page error.
        const idleInObserver = await page.evaluate(async renderer => {
            const t = window.t, Native = window.ResizeObserver, seen = [];
            let inside = false;
            window.ResizeObserver = class extends Native { constructor(cb) { super((...a) => { inside = true; try { cb(...a); } finally { inside = false; } }); } };
            try {
                for (let i = 0; i < 3; i++) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                    const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer, attribution: false});
                    await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => { if (v) { seen.push(inside); r(); } }); });
                    host.destroy(); el.remove();
                }
            } finally { window.ResizeObserver = Native; }
            await new Promise(r => setTimeout(r, 100));
            return seen;
        }, renderer);
        check(`[${renderer}] idle does not come in the callback of the map's ResizeObserver, and the page has no error from it (#751)`,
            idleInObserver.length === 3 && !idleInObserver.includes(true) && !errors.some(e => e.includes('ResizeObserver')), JSON.stringify({idleInObserver, errors}));

        // A worker from a blob URL that the page revokes at once loads under NO_WORKER_WEBGL and NO_OFFSCREENCANVAS (#3090).
        check(`[${renderer}] a worker from a revoked blob URL loads (the worker wrapper of test/launch.mjs, #3090)`, await page.evaluate(() => new Promise(resolve => {
            const u = URL.createObjectURL(new Blob(['postMessage(1)'], {type: 'text/javascript'})), w = new Worker(u);
            URL.revokeObjectURL(u); w.onmessage = () => resolve(true); w.onerror = e => { e.preventDefault(); resolve(e.message); };
        })));

        // A new height of the ground under the camera is not a movement (#436). 3D terrain that is switched on gives the
        // camera its height when the elevation data comes: the map is idle after the next frame or two, and does not go on
        // drawing for the 200 ms of a camera that has just stopped. The check counts the frames that are drawn with the
        // height before `idle`, and not the milliseconds: a loaded runner draws each frame later but not more frames, and
        // a time read from the height came to 186 ms with the fault in one try, and to 150 ms without it in Firefox
        // on a runner of CI (#3022). With the fault, 12 to 14 frames are drawn; without it, one or two. The elevation tiles are one
        // picture in the page (1000 m everywhere), so no network decides the result. The fewest of three tries is read.
        // Elevation tiles are decoded in the tile workers, which needs OffscreenCanvas there (#778).
        const decodes = await inWorker(page, 'typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined"');
        const drawsInWorker = renderer !== 'worker' || await workerRenders(page);
        const checkDraws = (name, ok, detail) => drawsInWorker ? check(name, ok, detail) : skip(name, noWorkerRender);
        const terrainName = `[${renderer}] 3D terrain that is switched on: the map is idle within three frames after the camera got its height, and does not draw on for the 200 ms after a camera that has stopped (#436)`;
        if (!decodes || !drawsInWorker) skip(terrainName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const terrainIdle = await page.evaluate(async renderer => {
            const t = window.t, frames = [], times = [];
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(131,232,0)'; g.fillRect(0, 0, 256, 256); // 1000 m in the terrarium encoding
            for (let i = 0; i < 3; i++) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const spec = {style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]},
                    initialView: {center: [7.7, 46], zoom: 10, pitch: 50}, renderer, attribution: false};
                const host = t.lib.createMap(el, spec);
                await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
                await new Promise(r => setTimeout(r, 300));
                // The frames are counted from the first one whose camera has its height (the elevation data has come, in the
                // page and after the decoding in the tile workers), and not from the update: how long the decoding takes
                // depends on the machine (#3113). The engine sends the camera of a frame before its `render`.
                let high = 0, drawn = 0;
                const stop = host.listen('render', () => { if (host._map.getCenterElevation() > 500) { high ||= performance.now(); drawn++; } });
                const done = new Promise(r => host._map.once('idle', () => r(performance.now())));
                host.update({...spec, terrain: {source: 'dem'}});
                const end = await done;
                stop();
                frames.push(drawn);
                times.push(Math.round(end - (high || end))); // (for the detail only)
                const ground = Math.round(await host.queryElevation([7.7, 46]));
                host.destroy(); el.remove();
                if (ground !== 1000) return {error: `the ground is at ${ground} m`};
            }
            return {frames, ms: times};
        }, renderer);
        check(terrainName, !terrainIdle.error && Math.min(...terrainIdle.frames) <= 3, JSON.stringify(terrainIdle));
        }

        // #1430: 3D terrain is drawn on the globe too. The ground is 8000 m everywhere with an exaggeration of 20. The camera
        // looks at the ground under the centre, and the globe is 2.5 % larger, so it covers a little more of the view
        // (before #1430 it covered the same). queryElevation gives the height there.
        const globeName = `[${renderer}] 3D terrain on the globe raises the ground: the globe covers more of the view than without terrain, and queryElevation gives the height (#1430)`;
        if (!decodes || !drawsInWorker) skip(globeName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const globeTerrain = await page.evaluate(async renderer => {
            const t = window.t, c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(159,64,0)'; g.fillRect(0, 0, 256, 256); // 8000 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 6}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
            const covered = async host => {
                await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
                await new Promise(r => setTimeout(r, 200));
                const bmp = await createImageBitmap(await host.toBlob()), k = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                k.drawImage(bmp, 0, 0);
                const d = k.getImageData(0, 0, bmp.width, bmp.height).data;
                let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++;
                return n;
            };
            const spec = {style, initialView: {center: [0, 0], zoom: 4, pitch: 60}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec);
            const flat = await covered(host);
            host.update({...spec, terrain: {source: 'dem', exaggeration: 20}});
            const raised = await covered(host), ground = Math.round(await host.queryElevation([0, 0]));
            host.destroy(); el.remove();
            return {flat, raised, ground};
        }, renderer);
        check(globeName, globeTerrain.raised > globeTerrain.flat * 1.003 && globeTerrain.ground === 8000, JSON.stringify(globeTerrain));
        }

        // #2718: the relief is drawn at every pitch, as in MapLibre GL JS. The ground is 1000 m everywhere with an exaggeration
        // of 2, and the height of the center is 2000 m at pitch 0 as well (it was 0 below 10 degrees of pitch).
        const pitchName = `[${renderer}] 3D terrain is drawn at pitch 0: the height of the center is the height of the ground times the exaggeration (#2718)`;
        if (!decodes || !drawsInWorker) skip(pitchName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const pitchZero = await page.evaluate(async renderer => {
            const t = window.t, c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(131,232,0)'; g.fillRect(0, 0, 256, 256); // 1000 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 6}}, terrain: {source: 'dem', exaggeration: 2}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
            const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 4, pitch: 0}, renderer, attribution: false});
            await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
            let ground = 0;
            for (let i = 0; i < 50 && !ground; i++) { await new Promise(r => setTimeout(r, 100)); ground = Math.round(host._map.getCenterElevation()); }
            host.destroy(); el.remove();
            return ground;
        }, renderer);
        check(pitchName, pitchZero === 2000, String(pitchZero));
        }

        // `terrain` of the description (#1104): `null` gives a flat map also when the style has a `terrain`, no field or
        // `undefined` gives the terrain of the style, and `patch` goes back and forth. The terrain is read from the style
        // that the map has, so no elevation tile needs to be decoded.
        const flat = await page.evaluate(async renderer => {
            const t = window.t, out = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['data:,'], tileSize: 256, maxzoom: 1}}, terrain: {source: 'dem', exaggeration: 2}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
            const idle = host => new Promise(r => { const s = host.state.get(); if (s.loaded && s.idle) r(); else host.state.subscribe(s => s.loaded && s.idle, v => v && r()); });
            const read = async host => { await new Promise(r => setTimeout(r, 50)); await idle(host); return JSON.stringify(host.getResolvedDescription().style.terrain ?? null); };
            const spec = {style, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false};
            let host = t.lib.createMap(el, {...spec, terrain: null});
            out.push(await read(host));
            host.patch({terrain: undefined}); out.push(await read(host));
            host.patch({terrain: null}); out.push(await read(host));
            host.update({...spec, terrain: {source: 'dem', exaggeration: 1.5}}); out.push(await read(host));
            host.update(spec); out.push(await read(host));
            host.destroy();
            host = t.lib.createMap(el, spec); out.push(await read(host));
            host.destroy(); el.remove();
            return out;
        }, renderer);
        const flatWant = ['null', '{"source":"dem","exaggeration":2}', 'null', '{"source":"dem","exaggeration":1.5}', '{"source":"dem","exaggeration":2}', '{"source":"dem","exaggeration":2}'];
        check(`[${renderer}] terrain: null gives a flat map with a style that has terrain, and no field or undefined gives the terrain of the style (#1104)`, JSON.stringify(flat) === JSON.stringify(flatWant), JSON.stringify(flat));

        // A change of `terrain` alone goes to the map as an edit (#1143): no `style.load` and no new request for the style,
        // and the map shows the terrain of each step (no field gives that of the style back).
        const terrainEdit = await page.evaluate(async renderer => {
            const t = window.t, out = [], styleRequests = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['data:,'], tileSize: 256, maxzoom: 1}}, terrain: {source: 'dem', exaggeration: 2}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
            const url = URL.createObjectURL(new Blob([JSON.stringify(style)], {type: 'application/json'}));
            const idle = host => new Promise(r => { const s = host.state.get(); if (s.loaded && s.idle) r(); else host.state.subscribe(s => s.loaded && s.idle, v => v && r()); });
            const read = async host => { await new Promise(r => setTimeout(r, 50)); await idle(host); return JSON.stringify(host.getResolvedDescription().style.terrain ?? null); };
            const spec = {style: url, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false, transformRequest: (u, type) => { if (type === 'Style') styleRequests.push(u); }};
            const host = t.lib.createMap(el, spec);
            await read(host);
            let loads = 0;
            const count = () => loads++, map = host._map, requestsBefore = styleRequests.length;
            map.on('style.load', count);
            host.patch({terrain: {source: 'dem', exaggeration: 1.5}}); out.push(await read(host));
            host.patch({terrain: null}); out.push(await read(host));
            host.update(spec); out.push(await read(host));
            map.off('style.load', count);
            host.destroy(); el.remove(); URL.revokeObjectURL(url);
            return `${out.join(' > ')} loads ${loads} style requests ${styleRequests.length - requestsBefore}`;
        }, renderer);
        check(`[${renderer}] a change of terrain alone changes the terrain without a new style: no style.load and no style request (#1143)`,
            terrainEdit === '{"source":"dem","exaggeration":1.5} > null > {"source":"dem","exaggeration":2} loads 0 style requests 0', terrainEdit);

        // `sky`, `light` and `transition` of the description (#4136) follow the rule of `terrain`: a field takes the place of
        // the value of the style, `null` removes it, and no field gives back the value of the style. A change goes to the
        // map without a new style. The sky is read from the top of the canvas at pitch 85, where the map draws the sky.
        const roots = await page.evaluate(async renderer => {
            const t = window.t, out = [], styleRequests = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = {version: 8, sources: {}, sky: {'sky-color': '#ff0000', 'horizon-color': '#ff0000'}, light: {intensity: 0.2}, transition: {duration: 0}, layers: []};
            const url = URL.createObjectURL(new Blob([JSON.stringify(style)], {type: 'application/json'}));
            const idle = host => new Promise(r => { const s = host.state.get(); if (s.loaded && s.idle) r(); else host.state.subscribe(s => s.loaded && s.idle, v => v && r()); });
            const top = async host => { const bmp = await createImageBitmap(await host.toBlob()), k = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d'); k.drawImage(bmp, 0, 0); return [...k.getImageData(bmp.width >> 1, 2, 1, 1).data].slice(0, 3).join(','); };
            const read = async host => { await new Promise(r => setTimeout(r, 50)); await idle(host); const s = host.getResolvedDescription().style; return `${await top(host)} ${JSON.stringify([s.sky ?? null, s.light ?? null, s.transition ?? null])}`; };
            const layer = color => [{id: 'over', type: 'background', paint: {'background-color': color, 'background-opacity': 0.5}}];
            const spec = {style: url, layers: layer('#0000ff'), maxPitch: 85, initialView: {center: [0, 0], zoom: 3, pitch: 85}, renderer, attribution: false, transformRequest: (u, type) => { if (type === 'Style') styleRequests.push(u); }};
            const host = t.lib.createMap(el, {...spec, sky: {'sky-color': '#00ff00', 'horizon-color': '#00ff00', 'star-intensity': 0.5}, light: {anchor: 'map'}, transition: {duration: 5}});
            out.push(await read(host));
            let loads = 0;
            const count = () => loads++, map = host._map, requestsBefore = styleRequests.length;
            map.on('style.load', count);
            host.patch({sky: null, light: null, transition: null}); out.push(await read(host));
            host.update({...spec, sky: {'sky-color': '#ffffff', 'horizon-color': '#ffffff'}, light: {intensity: 0.9}, transition: {duration: 0, delay: 0}}); out.push(await read(host));
            host.update(spec); out.push(await read(host));
            map.off('style.load', count);
            // (A new `transition` and a new paint value in one update: the paint value moves over the new duration, and
            // without the field over the 0 ms of the style.)
            const timed = async d => { const t0 = performance.now(); host.update(d); await new Promise(r => setTimeout(r, 50)); await idle(host); return performance.now() - t0; };
            const slow = await timed({...spec, layers: layer('#ffffff'), transition: {duration: 1500}});
            const fast = await timed({...spec, layers: layer('#000000')});
            out.push(`transition ${slow >= 1400 && fast < slow ? 'ok' : `${Math.round(slow)} ms with the field, ${Math.round(fast)} ms without`}`);
            host.destroy(); el.remove(); URL.revokeObjectURL(url);
            return `${out.join(' > ')} loads ${loads} style requests ${styleRequests.length - requestsBefore}`;
        }, renderer);
        check(`[${renderer}] sky, light and transition of the description replace those of the style without a new style, null removes them, and no field gives them back (#4136)`,
            roots === '0,255,0 [{"sky-color":"#00ff00","horizon-color":"#00ff00","star-intensity":0.5},{"anchor":"map"},{"duration":5}] > 0,0,0 [null,null,null] > 255,255,255 [{"sky-color":"#ffffff","horizon-color":"#ffffff"},{"intensity":0.9},{"duration":0,"delay":0}] > 255,0,0 [{"sky-color":"#ff0000","horizon-color":"#ff0000"},{"intensity":0.2},{"duration":0}] > transition ok loads 0 style requests 0', roots);

        // The control terrain() sets `terrain` of the description (#1106): after each click the description, the terrain
        // of the map and the label agree, onTerrainChange gets the value, an update with the description keeps it, and no
        // click loads the style (#1143). An update with a new description without `terrain`, as a component of Vue gives,
        // replaces the click with the terrain of the style (none here), and the label follows.
        const buttonName = `[${renderer}] the control terrain() sets terrain of the description without a new style, calls onTerrainChange, and an update with the description keeps the terrain (#1106)`;
        if (!drawsInWorker) skip(buttonName, noWorkerRender);
        else {
        const terrainButton = await page.evaluate(async renderer => {
            const t = window.t, {terrain} = await import('/dist/controls.js'), out = [], calls = [], styleRequests = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['data:,'], tileSize: 256, maxzoom: 1}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
            const url = URL.createObjectURL(new Blob([JSON.stringify(style)], {type: 'application/json'}));
            const idle = host => new Promise(r => { const s = host.state.get(); if (s.loaded && s.idle) r(); else host.state.subscribe(s => s.loaded && s.idle, v => v && r()); });
            const controls = [terrain({source: 'dem', exaggeration: 2, onTerrainChange: v => calls.push(JSON.stringify(v))})];
            const base = {style: url, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false, controls, transformRequest: (u, type) => { if (type === 'Style') styleRequests.push(u); }};
            const host = t.lib.createMap(el, {...base, terrain: {source: 'dem'}});
            for (let i = 0; i < 300 && !el.querySelector('.map-jr-ctrl-terrain'); i++) await new Promise(r => setTimeout(r, 30));
            const b = el.querySelector('.map-jr-ctrl-terrain');
            const read = async () => { await new Promise(r => setTimeout(r, 50)); await idle(host); return `${JSON.stringify(host.description.terrain)}/${JSON.stringify(host.getResolvedDescription().style.terrain ?? null)}/${b.getAttribute('aria-label')}`; };
            out.push(await read());
            let loads = 0;
            const count = () => loads++, map = host._map, requestsBefore = styleRequests.length;
            map.on('style.load', count);
            b.click(); out.push(await read());
            host.update({...host.description, globalState: {x: 1}}); out.push(await read());
            b.click(); out.push(await read());
            host.patch({globalState: {x: 2}}); out.push(await read());
            const clickLoads = `loads ${loads} style requests ${styleRequests.length - requestsBefore}`;
            map.off('style.load', count);
            host.update({...base, globalState: {x: 3}}); out.push(await read());
            host.destroy(); el.remove(); URL.revokeObjectURL(url);
            return `${out.join(' > ')} calls ${calls.join(',')} ${clickLoads}`;
        }, renderer);
        const tOn1 = '{"source":"dem"}/{"source":"dem"}/Disable terrain', tOff = 'null/null/Enable terrain', tOn2 = '{"source":"dem","exaggeration":2}/{"source":"dem","exaggeration":2}/Disable terrain';
        check(buttonName,
            terrainButton === `${tOn1} > ${tOff} > ${tOff} > ${tOn2} > ${tOn2} > undefined/null/Enable terrain calls null,{"source":"dem","exaggeration":2} loads 0 style requests 0`, terrainButton);
        }

        // #1214: queryElevation on a style without a raster-dem source rejects with a message that says what to add.
        const noDemName = `[${renderer}] queryElevation without a raster-dem source rejects with a [map-jr-gl] message that says to add one (#1214)`;
        if (!drawsInWorker) skip(noDemName, noWorkerRender);
        else {
        const noDem = await page.evaluate(async renderer => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const host = window.t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
            const message = await host.queryElevation([0, 0]).then(() => 'resolved', e => String(e?.message ?? e));
            host.destroy(); el.remove();
            return message;
        }, renderer);
        check(noDemName,
            (renderer === 'worker' ? noDem === '[map-jr-gl] E11214 https://map-jr.org/e/11214' : noDem.startsWith('[map-jr-gl] E11214 queryElevation()') && noDem.includes('raster-dem')), noDem);
        }

        // #1213: the option `source` of queryElevation reads the named raster-dem source, and an unknown one rejects.
        const namedName = `[${renderer}] queryElevation reads the raster-dem source that the option source names, and rejects for an unknown one (#1213)`;
        if (!drawsInWorker) skip(namedName, noWorkerRender);
        else {
        const named = await page.evaluate(async renderer => {
            const tile = rgb => { const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'); g.fillStyle = rgb; g.fillRect(0, 0, 256, 256); return c.toDataURL('image/png'); };
            const dem = rgb => ({type: 'raster-dem', tiles: [tile(rgb)], encoding: 'terrarium', tileSize: 256, maxzoom: 10});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            // rgb(131,232,0) is 1000 m and rgb(135,208,0) is 2000 m in the terrarium encoding.
            const host = window.t.lib.createMap(el, {style: {version: 8, sources: {a: dem('rgb(131,232,0)'), b: dem('rgb(135,208,0)')}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
            const out = [Math.round(await host.queryElevation([0, 0])), Math.round(await host.queryElevation([0, 0], {source: 'b', zoom: 3}))];
            out.push(await host.queryElevation([0, 0], {source: 'none'}).then(() => 'resolved', e => String(e?.message ?? e)));
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(namedName,
            named[0] === 1000 && named[1] === 2000 && (renderer === 'worker' ? named[2] === '[map-jr-gl] E1214 https://map-jr.org/e/1214 source="none"' : String(named[2]).includes('"none"')), JSON.stringify(named));
        }

        // #4435: the standalone queryElevation of the main entry works on a page with a map: it reads the protocol that
        // the page added with addProtocol, and gives the height that the map's queryElevation gives.
        const standalone = await page.evaluate(async renderer => {
            const lib = window.t.lib, c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(131,232,0)'; g.fillRect(0, 0, 256, 256);
            const png = await new Promise(r => c.toBlob(b => b.arrayBuffer().then(r), 'image/png'));
            lib.addProtocol('demq', async () => ({data: png.slice(0)}));
            const src = {type: 'raster-dem', tiles: ['demq://dem/{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 10, attribution: '© DEM'};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {dem: src}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
            try {
                const {type, ...source} = src;
                const profile = await lib.queryElevation(source, {type: 'LineString', coordinates: [[0, 0], [0.5, 0.1]]}, {spacing: 5000});
                return [Math.round(await host.queryElevation([0, 0])), Math.round((await lib.queryElevation(source, [0, 0])).height), profile.positions.length, profile.attribution.join()];
            } catch (e) { return String(e?.message ?? e); } finally { host.destroy(); el.remove(); lib.removeProtocol('demq'); }
        }, renderer);
        check(`[${renderer}] the standalone queryElevation of the main entry reads the page's protocol and agrees with the map's queryElevation (#4435)`,
            Array.isArray(standalone) && standalone[0] === 1000 && standalone[1] === 1000 && standalone[2] === 13 && standalone[3] === '© DEM', JSON.stringify(standalone));

        // 3b. `projection` of the description (#463): it takes the place of the projection of the style, `null` gives the
        // projection of the style back, the same content does nothing, and the control `globe()` switches it.
        const projection = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const controls = await import('/dist/controls.dev.js');
            const style = {version: 8, projection: {type: 'vertical-perspective'}, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            let spec = {style, projection: {type: 'globe'}, renderer, attribution: false, controls: [controls.globe()]};
            const host = t.lib.createMap(el, spec), events = [], out = {};
            host.listen('projectiontransition', e => events.push(e.newProjection));
            await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
            const type = () => host._map.getProjection()?.type ?? 'none';
            out.start = type();
            host.update(spec = {...spec, projection: null}); out.cleared = type();
            host.update(spec = {...spec, projection: {type: 'mercator'}}); out.mercator = type();
            host.update(spec = {...spec, projection: {type: 'mercator'}}); out.again = type();
            let b;
            for (let i = 0; i < 50 && !(b = el.querySelector('button.map-jr-ctrl-globe')); i++) await wait(50);
            b?.click(); out.clicked = type();
            host.update(spec = {...spec, cursor: 'crosshair'}); out.kept = type();
            out.events = events;
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] projection: the description replaces the projection of the style, null gives it back, and globe() switches it`,
            JSON.stringify(projection) === JSON.stringify({start: 'globe', cleared: 'vertical-perspective', mercator: 'mercator', again: 'mercator', clicked: 'globe', kept: 'globe', events: ['globe', 'vertical-perspective', 'mercator', 'globe']}), JSON.stringify(projection));

        // 3b1. The projection `identity` of MapLibre GL JS 6 (#1729): x is the longitude and y the latitude, tile 0/0/0
        // spans -90..90. Two maps on one page, one in `identity` and one in Mercator, each keep their own: a point of a
        // GeoJSON source is drawn and found where its projection puts it, and the tile workers give its position back.
        const identity = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-30, -30]}}]};
            const style = {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'bg', type: 'background'}, {id: 'c', type: 'circle', source: 'g', paint: {'circle-radius': 6}}]};
            const make = projection => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                return {el, host: t.lib.createMap(el, {style, projection, center: [0, 0], zoom: 0, renderer, attribution: false})};
            };
            const maps = [make({type: 'identity'}), make(undefined)];
            await Promise.all(maps.map(m => t.idle(m.host)));
            for (const [name, {host}] of [['identity', maps[0]], ['mercator', maps[1]]]) {
                const p = host.project([-30, -30]), found = await host.queryFeatures({x: p.x, y: p.y}, {layers: ['c']});
                out[name] = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, found.length, ...(found[0]?.geometry?.coordinates ?? []).map(v => Math.round(v * 10) / 10)];
            }
            for (const m of maps) { m.host.destroy(); m.el.remove(); }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        // (In identity, [-30, -30] is a third of the 512 px world from its west edge and two thirds down: 150 - 512 / 6 and 100 + 512 / 6.)
        check(`[${renderer}] projection identity: two maps on one page keep their own projection, and a GeoJSON point is drawn and found where identity puts it (#1729)`,
            JSON.stringify(identity) === JSON.stringify({identity: [64.7, 185.3, 1, -30, -30], mercator: [107.3, 144.8, 1, -30, -30]}), JSON.stringify(identity));

        // 3b1b. The flat projections `equal-earth` and `equirectangular` (#2978): a GeoJSON fill, line and circle, and a hillshade
        // of a raster-dem from a data URL, are drawn where `project()` puts them. The canvas is read through `toBlob()`, which takes
        // the image in the `render` event of its own frame, with the main renderer and with the worker. The fill, the line and the
        // circle share a map; the hillshade has a map of its own, because it covers the world. The world is 512 px at zoom 0 in a
        // view of 600 by 400 px, so that the corners of the view are outside the world, where the background is not drawn (alpha 0), as in `identity` (#2796).
        const flatName = `[${renderer}] flat projections: a fill, a line, a circle and a hillshade are drawn where project() puts them, in equal-earth and in equirectangular (#2978)`;
        if (!decodes || !drawsInWorker) skip(flatName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const flat = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            const feature = (geometry, properties = {}) => ({type: 'Feature', properties, geometry});
            const data = {type: 'FeatureCollection', features: [
                feature({type: 'Polygon', coordinates: [[[-60, -20], [60, -20], [60, 20], [-60, 20], [-60, -20]]]}, {k: 'fill'}),
                feature({type: 'LineString', coordinates: [[-80, 55], [-40, 55], [0, 55], [40, 55], [80, 55]]}, {k: 'line'}),
                feature({type: 'Point', coordinates: [120, -45]}, {k: 'circle'})]};
            const bgColor = '#ffffff';
            const dem = document.createElement('canvas'); dem.width = dem.height = 256;
            const g = dem.getContext('2d');
            for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? 'rgb(159,64,0)' : 'rgb(128,0,0)'; g.fillRect(x * 32, y * 32, 32, 32); } // 8000 m and 0 m in the terrarium encoding
            const layers = {
                shapes: [{id: 'f', type: 'fill', source: 'g', filter: ['==', ['get', 'k'], 'fill'], paint: {'fill-color': '#ff0000', 'fill-antialias': false}},
                    {id: 'l', type: 'line', source: 'g', filter: ['==', ['get', 'k'], 'line'], paint: {'line-color': '#0000ff', 'line-width': 10}},
                    {id: 'c', type: 'circle', source: 'g', filter: ['==', ['get', 'k'], 'circle'], paint: {'circle-color': '#00c000', 'circle-radius': 12}}],
                relief: [{id: 'h', type: 'hillshade', source: 'dem', paint: {'hillshade-shadow-color': '#000000', 'hillshade-highlight-color': '#000000', 'hillshade-accent-color': '#000000', 'hillshade-exaggeration': 1}}]};
            for (const type of ['equal-earth', 'equirectangular']) for (const what of ['shapes', 'relief']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const style = {version: 8, sources: what === 'shapes' ? {g: {type: 'geojson', data}} : {dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 0}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': bgColor}}, ...layers[what]]};
                const host = t.lib.createMap(el, {style, projection: {type}, initialView: {center: [0, 0], zoom: 0}, renderer, attribution: false});
                try {
                    await t.idle(host);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    c.drawImage(bmp, 0, 0);
                    const k = bmp.width / 600, px = lngLat => { const p = host.project(lngLat); return [...c.getImageData(Math.round(p.x * k), Math.round(p.y * k), 1, 1).data]; };
                    const corner = [...c.getImageData(2, 2, 1, 1).data];
                    if (what === 'shapes') out[type + ' shapes'] = {fill: px([0, 0]), line: px([0, 55]), circle: px([120, -45]), between: px([0, 38]), corner};
                    else {
                        const d = c.getImageData(0, 0, bmp.width, bmp.height).data; let dark = 0;
                        for (let i = 0; i < d.length; i += 4) if (d[i] < 200) dark++;
                        out[type + ' relief'] = {darkShare: dark / (d.length / 4), corner};
                    }
                } catch (e) { out[type + ' ' + what] = String(e); }
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const near = (px, want) => Array.isArray(px) && px.every((v, i) => Math.abs(v - want[i]) <= 40);
        const flatOk = ['equal-earth', 'equirectangular'].every(type => {
            const s = flat[type + ' shapes'], r = flat[type + ' relief'];
            return s && near(s.fill, [255, 0, 0, 255]) && near(s.line, [0, 0, 255, 255]) && near(s.circle, [0, 192, 0, 255]) && near(s.between, [255, 255, 255, 255])
                && r && r.darkShare > 0.02 && s.corner[3] === 0 && r.corner[3] === 0;
        });
        check(flatName, flatOk, JSON.stringify(flat));
        }

        // 3b1c. The conic projections `albers` and `lambert-conformal-conic` (#4107), on two maps of one page: a GeoJSON fill of
        // the box of the contiguous United States (-125..-67, 25..49) is drawn at zoom 2 inside the outline that `project()` gives,
        // and its north edge, the parallel 49, is an arc whose lowest point is at the central meridian -96. At zoom 10 the map is
        // Mercator: the parallel 49 is a straight line, and the fill is drawn at the center.
        const conicName = `[${renderer}] conic projections: albers and lambert-conformal-conic draw the box of the United States at zoom 2 with the parallel 49 as an arc, and Mercator at zoom 10 (#4107)`;
        if (!decodes || !drawsInWorker) skip(conicName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const conic = await page.evaluate(async renderer => {
            const t = window.t, out = {}, hosts = [];
            const data = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-125, 25], [-67, 25], [-67, 49], [-125, 49], [-125, 25]]]}};
            const style = {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#ff0000', 'fill-antialias': false}}]};
            try {
                for (const type of ['albers', 'lambert-conformal-conic']) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                    hosts.push([type, el, t.lib.createMap(el, {style, projection: {type, center: [-96, 37.5], parallels: [29.5, 45.5]}, initialView: {center: [-96, 37.5], zoom: 2}, renderer, attribution: false})]);
                }
                for (const [type, , host] of hosts) {
                    for (const zoom of [2, 10]) {
                        if (zoom === 10) { host.moveTo({center: [-96, 37.5], zoom: 10}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }
                        await t.idle(host);
                        const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                        c.drawImage(bmp, 0, 0);
                        const k = bmp.width / 600, at = p => [...c.getImageData(Math.round(p.x * k), Math.round(p.y * k), 1, 1).data], y = lngLat => +host.project(lngLat).y.toFixed(1);
                        out[`${type} ${zoom}`] = {zoom: +host.state.get().view.zoom.toFixed(2), center: at(host.project([-96, 37.5])), inside: zoom === 2 ? at(host.project([-120, 46])) : undefined, outside: zoom === 2 ? at(host.project([-96, 55])) : undefined,
                            arc: y([-96, 49]) - y([-125, 49])};
                    }
                }
            } catch (e) { out.error = String(e); }
            for (const [, el, host] of hosts) { host.destroy(); el.remove(); }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const red = px => Array.isArray(px) && Math.abs(px[0] - 255) <= 40 && px[1] <= 40 && px[2] <= 40, white = px => Array.isArray(px) && px.every(v => v >= 215);
        // (The arc of the parallel 49 between -125 and -96 at zoom 2 on this map: about 21 px in these projections, and 0 in Mercator.)
        const conicOk = !conic.error && ['albers', 'lambert-conformal-conic'].every(type => {
            const a = conic[`${type} 2`], b = conic[`${type} 10`];
            return a && b && a.zoom === 2 && red(a.center) && red(a.inside) && white(a.outside) && a.arc > 10 && b.zoom === 10 && red(b.center) && Math.abs(b.arc) < 0.5;
        });
        check(conicName, conicOk, JSON.stringify(conic));
        }

        // 3b1d. The Lambert conformal conic projection draws only the hemisphere of its parallels while the map is conic (#4250).
        // A red fill of the whole world on a 390 × 600 view: at the lowest zoom no pixel south of the equator or above the ends
        // of the fan is red, and the red fan fills the view along one axis without passing an edge; at zoom 6, where the map is half Mercator and the cut
        // is at 45.8° S, and at zoom 9 (Mercator) the fill is drawn at the center of a view in the south.
        const cutName = `[${renderer}] lambert-conformal-conic draws the hemisphere of its parallels: the fan fits a phone at the lowest zoom, and the south draws at zoom 6 and 9 (#4250)`;
        if (!decodes || !drawsInWorker) skip(cutName, !drawsInWorker ? noWorkerRender : 'no OffscreenCanvas in workers');
        else {
        const cut = await page.evaluate(async renderer => {
            const t = window.t, out = {}, W = 390, H = 600;
            const data = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]]}};
            const style = {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#ff0000', 'fill-antialias': false}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:absolute;left:-2000px;top:0;width:${W}px;height:${H}px`}));
            const host = t.lib.createMap(el, {style, projection: {type: 'lambert-conformal-conic', center: [-96, 38], parallels: [33, 45]}, initialView: {center: [-96, 38], zoom: -2}, renderer, attribution: false});
            const pixels = async () => {
                await t.idle(host);
                const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const k = bmp.width / W, d = c.getImageData(0, 0, bmp.width, bmp.height).data;
                return (x, y) => { const i = (Math.min(Math.round(y * k), bmp.height - 1) * bmp.width + Math.min(Math.round(x * k), bmp.width - 1)) * 4; return d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60 && d[i + 3] > 200; };
            };
            try {
                let red = await pixels(), south = 0, x0 = W, x1 = 0, y0 = H, y1 = 0;
                for (let y = 0; y <= H; y += 3) for (let x = 0; x <= W; x += 3) {
                    if (!red(x, y)) continue;
                    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
                    // (A pixel outside the fan gives a place of its edge, far in the south: no such pixel is red either.)
                    if (host.unproject([x, y])[1] < -1) south++;
                }
                // (The top of the fan is at the ends of the equator; the copy of the world west of the meridian opposite the center
                // was drawn above them, in the gap between the edges of the fan.)
                out.lowest = {zoom: +host.state.get().view.zoom.toFixed(2), south, box: [x0, y0, x1, y1], top: Math.round(Math.min(host.project([83.9, 0]).y, host.project([-275.9, 0]).y)), nearEquator: red(...Object.values(host.project([-96, 2])))};
                for (const [center, zoom] of [[[-60, -30], 6], [[-58.4, -34.6], 9]]) {
                    host.moveTo({center, zoom});
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                    red = await pixels();
                    out[zoom] = {zoom: host.state.get().view.zoom, lat: +host.state.get().view.center[1].toFixed(2), center: red(W / 2, H / 2)};
                }
            } catch (e) { out.error = String(e); }
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const low = cut.lowest, fits = low && low.box[0] >= 0 && low.box[2] <= 390 && low.box[1] >= 0 && low.box[3] <= 600 && (low.box[0] <= 3 && low.box[2] >= 387 || low.box[1] <= 3 && low.box[3] >= 597);
        check(cutName, !cut.error && low.south === 0 && low.box[1] >= low.top - 3 && low.nearEquator && fits && low.zoom > -2 && cut[6]?.center && cut[6].zoom === 6 && cut[9]?.center && cut[9].zoom === 9, JSON.stringify(cut));
        }

        // 3b1. Space around the globe (#4108): `space-color` of `sky` fills the space around the sphere, `star-intensity`
        // draws stars there and not on the sphere, and a sky without them leaves the space transparent as before. The
        // left 120 px of a 600 by 400 view at zoom 1 are space; the middle is the sphere.
        const spaceName = `[${renderer}] sky: space-color fills the space around the globe, star-intensity draws stars there and not on the sphere, and a sky without them leaves it transparent (#4108)`;
        if (!drawsInWorker) skip(spaceName, noWorkerRender);
        else {
        const space = await page.evaluate(async renderer => {
            const out = {};
            for (const [name, sky] of [['none', {}], ['color', {'space-color': '#203040'}], ['stars', {'space-color': '#000000', 'star-intensity': 1}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const style = {version: 8, projection: {type: 'globe'}, sky, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#408060'}}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
                try {
                    await t.idle(host);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    c.drawImage(bmp, 0, 0);
                    const k = bmp.width / 600, d = c.getImageData(0, 0, Math.round(120 * k), bmp.height).data;
                    let bright = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 300) bright++;
                    out[name] = {corner: [...c.getImageData(2, 2, 1, 1).data], middle: [...c.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data], bright};
                } catch (e) { out[name] = String(e); }
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const near = (px, want) => Array.isArray(px) && px.every((v, i) => Math.abs(v - want[i]) <= 3);
        check(spaceName, space.none?.corner?.[3] === 0 && space.none.bright === 0 && near(space.color?.corner, [0x20, 0x30, 0x40, 255]) && space.color.bright === 0
            && space.stars?.bright > 20 && near(space.stars.middle, [0x40, 0x80, 0x60, 255]), JSON.stringify(space));
        }

        // 3b1'. Space in Mercator (#4458): at pitch 75 `star-intensity` draws stars above the horizon of the sky, behind a
        // transparent `sky-color`, and nothing below it; a translucent `sky-color` is drawn over space, premultiplied; and a
        // view without the horizon draws no space. The view is 600 by 400; the top 60 px are sky, and 300 to 400 are ground.
        const flatSpaceName = `[${renderer}] sky: in Mercator star-intensity draws stars above the horizon and none on the ground, and a translucent sky-color is drawn over space-color (#4458)`;
        if (!drawsInWorker) skip(flatSpaceName, noWorkerRender);
        else {
        const flatSpace = await page.evaluate(async renderer => {
            const out = {}, clear = 'rgba(0,0,0,0)';
            for (const [name, sky, pitch] of [['none', {'sky-color': clear, 'horizon-color': clear}, 75], ['stars', {'sky-color': clear, 'horizon-color': clear, 'space-color': '#000000', 'star-intensity': 1}, 75],
                ['translucent', {'sky-color': 'rgba(255,0,0,0.5)', 'horizon-color': 'rgba(255,0,0,0.5)', 'space-color': '#000000'}, 75], ['flat', {'sky-color': clear, 'space-color': '#000000', 'star-intensity': 1}, 0]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const style = {version: 8, sky, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#408060'}}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [-74.01, 40.71], zoom: 15, pitch}, maxPitch: 85, renderer, attribution: false});
                try {
                    await t.idle(host);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    c.drawImage(bmp, 0, 0);
                    const k = bmp.width / 600, d = c.getImageData(0, 0, bmp.width, Math.round(60 * k)).data, g = c.getImageData(0, Math.round(300 * k), bmp.width, Math.round(100 * k)).data;
                    let bright = 0, ground = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 300) bright++;
                    for (let i = 0; i < g.length; i += 4) if (Math.abs(g[i] - 0x40) > 3 || Math.abs(g[i + 1] - 0x80) > 3 || Math.abs(g[i + 2] - 0x60) > 3) ground++;
                    out[name] = {top: [...c.getImageData(2, 2, 1, 1).data], bright, ground};
                } catch (e) { out[name] = String(e); }
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const close = (px, want) => Array.isArray(px) && px.every((v, i) => Math.abs(v - want[i]) <= 3);
        check(flatSpaceName, flatSpace.none?.top?.[3] === 0 && flatSpace.none.bright === 0 && flatSpace.stars?.bright > 20 && flatSpace.stars.ground === 0 && flatSpace.stars.top[3] === 255
            && close(flatSpace.translucent?.top, [128, 0, 0, 255]) && close(flatSpace.flat?.top, [0x40, 0x80, 0x60, 255]) && flatSpace.flat.bright === 0, JSON.stringify(flatSpace));
        }

        // 3b1·. The edge of the globe against space (#4305): the mesh of the globe and the sphere of the space pass end
        // within half a pixel of each other, and a pixel that neither covered stayed transparent, so that a white page
        // showed through as dots along the edge. The map is put on white, as a page shows it, and no pixel may be
        // brighter than its neighbors on both sides (left and right, or above and below), at zoom 1 and 2.5.
        const edgeName = `[${renderer}] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent or brighter than both its neighbors (#4305)`;
        if (!drawsInWorker) skip(edgeName, noWorkerRender);
        else {
        const edge = await page.evaluate(async renderer => {
            const out = {};
            for (const zoom of [1, 2.5]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const style = {version: 8, projection: {type: 'globe'}, sky: {'space-color': '#102030', 'atmosphere-blend': 0}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#080810'}}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom}, renderer, attribution: false});
                try {
                    await t.idle(host);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    const raw = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    raw.drawImage(bmp, 0, 0);
                    c.fillStyle = '#fff'; c.fillRect(0, 0, bmp.width, bmp.height); c.drawImage(bmp, 0, 0);
                    const w = bmp.width, h = bmp.height, a = raw.getImageData(0, 0, w, h).data, d = c.getImageData(0, 0, w, h).data;
                    const L = (x, y) => d[(y * w + x) * 4] + d[(y * w + x) * 4 + 1] + d[(y * w + x) * 4 + 2];
                    let transparent = 0, dots = 0;
                    for (let i = 3; i < a.length; i += 4) if (a[i] < 255) transparent++;
                    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
                        const v = L(x, y) - 60;
                        if (v > L(x - 1, y) && v > L(x + 1, y) || v > L(x, y - 1) && v > L(x, y + 1)) dots++;
                    }
                    out[zoom] = {transparent, dots};
                } catch (e) { out[zoom] = String(e); }
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(edgeName, [1, 2.5].every(z => edge[z]?.transparent === 0 && edge[z].dots === 0), JSON.stringify(edge));
        }

        // 3b1a. In `identity` the world square is not stretched to fill a view that is larger (#2796): at zoom 0 the
        // 512 px world sits in the middle of an 800 by 300 px view, and the background is drawn on the square only, as in
        // MapLibre GL JS. (The pixels are read 20 px from the west edge of the view and in its middle, at the device ratio.)
        const square = await page.evaluate(async renderer => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:800px;height:300px'}));
            const host = window.t.lib.createMap(el, {style: {version: 8, projection: {type: 'identity'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}]}, center: [0, 0], zoom: 0, renderer, attribution: false});
            await window.t.idle(host);
            const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const k = bmp.width / 800, red = x => g.getImageData(Math.round(x * k), Math.round(150 * k), 1, 1).data[0];
            const out = {zoom: host.state.get().view.zoom, outside: red(20) > 200, inside: red(400) > 200};
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] projection identity: a view larger than the world square keeps zoom 0, and the background is drawn on the square only (#2796)`,
            JSON.stringify(square) === JSON.stringify({zoom: 0, outside: false, inside: true}), JSON.stringify(square));

        // 3b1b. On a pitched map the background covers the world and not the area beyond its top and bottom edges, which
        // stays transparent as in MapLibre GL JS (#4554). At zoom 1, pitch 60 and bearing 90 (the view of the render test
        // debug/collision-pitched-wrapped), the top corners of a 500 by 500 px view are beyond the poles. With
        // renderWorldCopies: false, at zoom 3, pitch 60 and bearing 90 about longitude 170, the middle of the top edge is past
        // the antimeridian. The alpha is read at that point (3 px below the top edge) and in the middle, at the device ratio.
        const poles = await page.evaluate(async renderer => {
            const out = [];
            for (const [extra, view, x] of [[{}, {center: [0, 0], zoom: 1}, 3], [{renderWorldCopies: false}, {center: [170, 0], zoom: 3}, 250]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:500px;height:500px'}));
                const host = window.t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {...view, pitch: 60, bearing: 90}, renderer, attribution: false, ...extra});
                await window.t.idle(host);
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                const k = bmp.width / 500, alpha = (x, y) => g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data[3];
                out.push({beyond: alpha(x, 3), middle: alpha(250, 250)});
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] pitched map: the area beyond the top edge of the world, and past the antimeridian without copies of the world, is transparent, as in MapLibre GL JS (#4554)`,
            JSON.stringify(poles) === JSON.stringify([{beyond: 0, middle: 255}, {beyond: 0, middle: 255}]), JSON.stringify(poles));

        // 3b2. `globalState` of the description (#486): a value replaces the default in `state` of the style, a change in
        // update() changes the paint without a new request of the style, a name left out gives the default back, and a
        // new style gets the values.
        const globalState = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const make = c => ({version: 8, state: {tone: {default: '#f00'}}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['global-state', 'tone'], 'background-opacity': c}}]});
            const colour = async () => {
                await new Promise(r => setTimeout(r, 150));
                const b = await host.toBlob(), bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return '#' + [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join('');
            };
            // (Only the requests of this map count, through its transformRequest: a request of another map of the page,
            // which a count of the page's resource entries also sees, must not fail the check, #4207.)
            const sent = [], fetches = () => sent.length;
            let spec = {style: make(1), globalState: {tone: '#00f'}, renderer, attribution: false, transformRequest: url => { sent.push(url); }};
            const host = t.lib.createMap(el, spec), out = {};
            await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
            out.start = await colour();
            const before = fetches();
            host.update(spec = {...spec, globalState: {tone: '#0f0'}}); out.changed = await colour();
            out.requests = fetches() - before; if (out.requests) out.urls = sent.slice(before);
            host.update(spec = {...spec, globalState: {}}); out.cleared = await colour();
            host.update(spec = {...spec, globalState: {tone: '#0f0'}, style: make(0.999)});
            await t.idle(host);
            out.restyled = await colour();
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] globalState: the description replaces the default of the style, a change repaints without a style request, a name left out goes back to the default, a new style keeps the values`,
            JSON.stringify(globalState) === JSON.stringify({start: '#00f', changed: '#0f0', requests: 0, cleared: '#f00', restyled: '#0f0'}), JSON.stringify(globalState));

        // `loadingGrid` (#3945): where no tile has arrived, the map draws lines on the tile edges by default, darker than a
        // light background and lighter than a dark one; `false` in update() takes them away, and a CSS color sets their color.
        // A map whose tiles are there (a GeoJSON source) and a map without sources draw none. The tiles of the source `v`
        // never answer, so the map is never idle and `toBlob` would wait: the map is read from screenshots of the page, once the
        // corner has the color of the background (688 and 128 are the sums of its channels). The map is 10 pixels away from the
        // corner of the page, because a screenshot of WebKit on Linux and Windows has a darker pixel at (0, 0) of the page (#4040).
        await page.route(/\/t3945\//, () => {});
        const loadingGrid = {};
        try {
            const grid = (bg, src) => page.evaluate(([renderer, bg, src]) => {
                const t = window.t;
                t.grid?.destroy(); t.gridEl ??= document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:10px;top:10px;width:200px;height:160px;z-index:200;background:#000'}));
                const style = {version: 8, sources: src === undefined ? {v: {type: 'vector', tiles: [location.origin + '/t3945/{z}/{x}/{y}.pbf']}} : src ?? {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': bg}}, ...src === null ? [] : [{id: 'f', type: 'fill', source: src ? 'g' : 'v', ...src ? {} : {'source-layer': 'water'}, paint: {'fill-opacity': 0}}]]};
                t.grid = t.lib.createMap(t.gridEl, t.gridSpec = {style, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
                return src !== undefined && t.idle(t.grid);
            }, [renderer, bg, src]);
            const patch = loadingGrid => page.evaluate(g => window.t.grid.update(window.t.gridSpec = {...window.t.gridSpec, loadingGrid: g}), loadingGrid);
            // The pixels that differ from the background (the pixel in the corner), the sum of their mean color, and how much redder than green they are.
            const lines = async () => {
                const {data: d} = PNG.sync.read(await page.screenshot({clip: {x: 10, y: 10, width: 200, height: 160}})), bg = d.slice(0, 3), sum = [0, 0, 0];
                let n = 0;
                for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 12) { n++; for (let k = 0; k < 3; k++) sum[k] += d[i + k]; }
                return {n, bg: bg[0] + bg[1] + bg[2], line: n ? Math.round((sum[0] + sum[1] + sum[2]) / n) : 0, red: n ? Math.round((sum[0] - sum[1]) / n) : 0};
            };
            const until = async ok => { let r; for (const end = performance.now() + 6000; performance.now() < end; await new Promise(f => setTimeout(f, 100))) if (ok(r = await lines())) return r; return r; };
            await grid('#f0e8d8');
            const light = await until(r => r.bg === 688 && r.n > 100);
            loadingGrid.light = light.n > 100 && light.line < light.bg;
            await patch(false);
            loadingGrid.off = (await until(r => r.n === 0)).n;
            await patch('#ff0000');
            loadingGrid.red = (await until(r => r.red > 100)).red > 100;
            await grid('#202838');
            const dark = await until(r => r.bg === 128 && r.n > 100);
            loadingGrid.dark = dark.n > 100 && dark.line > dark.bg;
            await grid('#f0e8d8', {g: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, -10]]]}}});
            loadingGrid.tiles = (await lines()).n;
            await grid('#f0e8d8', null);
            loadingGrid.none = (await lines()).n;
            // #4102: a tile of a hillshade source does not cover a slot while the vector tiles are missing, so the grid stays
            // after the elevation tile has arrived. A map whose only source is the elevation source draws no grid once the
            // tile is there. (The elevation tile is flat, and the hillshade draws nothing on it.)
            for (const only of [false, true]) {
                let served = false;
                await page.route(/\/t4102\//, route => { const png = new PNG({width: 256, height: 256}); for (let i = 0; i < png.data.length; i += 4) png.data.set([128, 0, 0, 255], i); served = true; return route.fulfill({contentType: 'image/png', body: PNG.sync.write(png)}); });
                await page.evaluate(([renderer, only]) => {
                    const t = window.t;
                    t.grid?.destroy();
                    const sources = {dem: {type: 'raster-dem', tiles: [location.origin + '/t4102/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 1}, ...only ? {} : {v: {type: 'vector', tiles: [location.origin + '/t3945/{z}/{x}/{y}.pbf']}}};
                    const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#f0e8d8'}}, ...only ? [] : [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'water', paint: {'fill-opacity': 0}}], {id: 'h', type: 'hillshade', source: 'dem'}];
                    t.grid = t.lib.createMap(t.gridEl, t.gridSpec = {style: {version: 8, sources, layers}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
                }, [renderer, only]);
                for (const end = performance.now() + 6000; !served && performance.now() < end;) await new Promise(f => setTimeout(f, 100));
                // (One reading 3 s after the elevation tile was served, so that the tile has been drawn: a reading before it
                // would see the grid without the fix too.)
                await new Promise(f => setTimeout(f, 3000));
                loadingGrid[only ? 'hillOnly' : 'hillshade'] = !served ? 'not served' : only ? (await until(r => r.n === 0)).n : (await lines()).n > 100;
                await page.unroute(/\/t4102\//);
            }
        } catch (e) { loadingGrid.error = String(e); }
        await page.evaluate(() => { const t = window.t; t.grid?.destroy(); t.gridEl?.remove(); t.grid = t.gridEl = undefined; });
        await page.unroute(/\/t3945\//);
        // (The part of #4102 is a check of its own: an elevation tile is decoded with OffscreenCanvas in a worker, and without
        // it, as in WebKit on Windows, the tile never arrives and the grid stays: the check prints SKIP there; #4348.)
        const {hillshade, hillOnly, ...grid3945} = loadingGrid;
        check(`[${renderer}] loadingGrid: a map without tiles draws the grid by default, darker on a light background and lighter on a dark one; false turns it off, a color sets it, and a map with its tiles or without sources draws none (#3945)`,
            JSON.stringify(grid3945) === JSON.stringify({light: true, off: 0, red: true, dark: true, tiles: 0, none: 0}), JSON.stringify(grid3945));
        await checkDecoding(page, `[${renderer}] loadingGrid: a hillshade tile covers no slot while the map has another source, and a map whose only source is the elevation source draws no grid once its tile is there (#4102)`,
            hillshade === true && hillOnly === 0, JSON.stringify({hillshade, hillOnly, ...loadingGrid.error && {error: loadingGrid.error}}));
        // #1085: in the main entry, a GeoJSON source without `buffer` keeps 16 pixels past the edges of a tile (the compat
        // entry keeps 128). A line 40 pixels right of a tile edge, 120 pixels wide, is cut at that edge: the tile to the
        // left does not have it. With buffer 128 the tile to the left draws its part.
        const buffer16 = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            for (const [k, buffer] of [['none', undefined], ['128', 128]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'LineString', coordinates: [[14.06, 10], [14.06, 30]]}, ...buffer !== undefined && {buffer}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'l', type: 'line', source: 'p', paint: {'line-width': 120, 'line-color': '#f00'}}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
                await t.idle(host);
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                out[k] = g.getImageData(bmp.width * 180 / 400, bmp.height * 92 / 300, 1, 1).data[0];
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] a GeoJSON source without buffer keeps 16 pixels past the tile edge in the main entry, and a buffer that is given is used (#1085)`,
            buffer16.none === 0 && buffer16['128'] === 255, JSON.stringify(buffer16));
        // #2791: a line-color that reads the zoom and the feature blends toward the next zoom between tile levels. At zoom
        // 5.5 a line from red (zoom 5) to blue (zoom 6) is [128, 0, 128] in MapLibre GL JS 6.20, and [3, 0, 252] at 5.99.
        const blend = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            for (const zoom of [5, 5.5, 5.99]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {a: '#f00', b: '#00f'}, geometry: {type: 'LineString', coordinates: [[-10, 0], [10, 0]]}}}},
                    layers: [{id: 'l', type: 'line', source: 'p', paint: {'line-width': 20, 'line-color': ['interpolate', ['linear'], ['zoom'], 5, ['to-color', ['get', 'a']], 6, ['to-color', ['get', 'b']]]}}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom}, renderer, attribution: false});
                await t.idle(host);
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                out[zoom] = [...g.getImageData(bmp.width / 2, bmp.height / 2, 1, 1).data.slice(0, 3)];
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const want = {5: [255, 0, 0], 5.5: [128, 0, 128], 5.99: [3, 0, 252]};
        check(`[${renderer}] a line-color of the zoom and the feature blends toward the next zoom between tile levels, as in MapLibre GL JS (#2791)`,
            Object.entries(want).every(([z, c]) => blend[z]?.every((v, i) => Math.abs(v - c[i]) <= 2)), JSON.stringify(blend));
        // #2791: a color and an opacity that both read the zoom and the feature blend each along its own curve. At zoom
        // 5.5 the color (exponential, base 4) is at 1/3 and the opacity (linear, 1 to 0.2) at 0.5, so on white the pixel is [204, 102, 153].
        const both = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            const props = {a: '#f00', b: '#00f', o5: 1, o6: 0.2};
            const col = ['interpolate', ['exponential', 4], ['zoom'], 5, ['to-color', ['get', 'a']], 6, ['to-color', ['get', 'b']]];
            const op = ['interpolate', ['linear'], ['zoom'], 5, ['get', 'o5'], 6, ['get', 'o6']];
            const shapes = {
                line: [{type: 'LineString', coordinates: [[-10, 0], [10, 0]]}, {'line-width': 30, 'line-color': col, 'line-opacity': op}],
                fill: [{type: 'Polygon', coordinates: [[[-8, -4], [8, -4], [8, 4], [-8, 4], [-8, -4]]]}, {'fill-color': col, 'fill-opacity': op}],
                circle: [{type: 'Point', coordinates: [0, 0]}, {'circle-radius': 30, 'circle-color': col, 'circle-opacity': op}],
            };
            for (const [type, [geometry, paint]] of Object.entries(shapes)) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: props, geometry}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type, source: 'p', paint}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 5.5}, renderer, attribution: false});
                await t.idle(host);
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                out[type] = [...g.getImageData(bmp.width / 2, bmp.height / 2, 1, 1).data.slice(0, 3)];
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] a color and an opacity that read the zoom and the feature blend each along its own curve (#2791)`,
            ['line', 'fill', 'circle'].every(k => both[k]?.every((v, i) => Math.abs(v - [204, 102, 153][i]) <= 2)), JSON.stringify(both));
        // #2917: a fill-outline-color that reads the zoom and the feature blends toward the next zoom too. The left edge of a
        // polygon lies on the center; its darkest pixel in the middle row is [255, 128, 128] at zoom 5, [191, 128, 191] at 5.5
        // and [129, 128, 254] at 5.99 in MapLibre GL JS 6.20 (the outline of 1 pixel covers half of it).
        const outlineBlend = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            for (const zoom of [5, 5.5, 5.99]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
                const paint = {'fill-color': 'rgba(0,0,0,0)', 'fill-outline-color': ['interpolate', ['linear'], ['zoom'], 5, ['to-color', ['get', 'a']], 6, ['to-color', ['get', 'b']]]};
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {a: '#f00', b: '#00f'}, geometry: {type: 'Polygon', coordinates: [[[0, -5], [30, -5], [30, 5], [0, 5], [0, -5]]]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'f', type: 'fill', source: 'p', paint}]};
                const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom}, renderer, attribution: false});
                await new Promise(r => host.state.subscribe(s => s.idle, i => i && r()));
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                const row = g.getImageData(0, Math.round(bmp.height / 2), bmp.width, 1).data;
                let best = null, far = -1;
                for (let x = Math.round(bmp.width * 0.4); x < Math.round(bmp.width * 0.6); x++) {
                    const d = 765 - row[x * 4] - row[x * 4 + 1] - row[x * 4 + 2];
                    if (d > far) { far = d; best = [...row.slice(x * 4, x * 4 + 3)]; }
                }
                out[zoom] = best;
                host.destroy(); el.remove();
            }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        const wantOutline = {5: [255, 128, 128], 5.5: [191, 128, 191], 5.99: [129, 128, 254]};
        check(`[${renderer}] a fill-outline-color of the zoom and the feature blends toward the next zoom between tile levels, as in MapLibre GL JS (#2917)`,
            Object.entries(wantOutline).every(([z, c]) => outlineBlend[z]?.every((v, i) => Math.abs(v - c[i]) <= 3)), JSON.stringify(outlineBlend));
        // #998: a `visibility` that is an expression of the global state hides a hillshade layer, and its raster-dem
        // source requests no tiles until the state shows the layer.
        const hiddenDem = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const urls = [], style = {version: 8, state: {relief: {default: false}}, sources: {dem: {type: 'raster-dem', tiles: [location.origin + '/no-such-dem-998/{z}/{x}/{y}.png'], tileSize: 256}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'relief', type: 'hillshade', source: 'dem', layout: {visibility: ['case', ['global-state', 'relief'], 'visible', 'none']}}]};
            let spec = {style, globalState: {relief: false}, renderer, attribution: false, initialView: {center: [0, 0], zoom: 3}, transformRequest: url => { if (url.includes('no-such-dem-998')) urls.push(url); }};
            const host = t.lib.createMap(el, spec), out = {};
            await t.idle(host);
            await new Promise(r => setTimeout(r, 300));
            out.hidden = urls.length;
            host.update(spec = {...spec, globalState: {relief: true}});
            for (let i = 0; i < 50 && !urls.length; i++) await new Promise(r => setTimeout(r, 100));
            out.shown = urls.length > 0;
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] visibility: an expression of the global state hides a hillshade layer, whose raster-dem source requests no tiles until the state shows it (#998)`,
            JSON.stringify(hiddenDem) === JSON.stringify({hidden: 0, shown: true}), JSON.stringify(hiddenDem));
        // #1032: the attribution names a source only while a layer that the global state shows uses it.
        const credits = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = {version: 8, state: {relief: {default: false}}, sources: {g: {type: 'geojson', attribution: 'Relief-1032', data: {type: 'FeatureCollection', features: []}}},
                layers: [{id: 'c', type: 'circle', source: 'g', layout: {visibility: ['case', ['global-state', 'relief'], 'visible', 'none']}}]};
            let spec = {style, globalState: {relief: false}, renderer, attribution: {compact: false}, initialView: {center: [0, 0], zoom: 1}};
            const host = t.lib.createMap(el, spec), out = [], wait = ms => new Promise(r => setTimeout(r, ms));
            const text = () => !!el.querySelector('.map-jr-ctrl-attrib')?.textContent.includes('Relief-1032');
            await t.idle(host);
            await wait(300); out.push(text());
            host.update(spec = {...spec, globalState: {relief: true}}); await wait(1000); out.push(text());
            host.update(spec = {...spec, globalState: {relief: false}}); await wait(1000); out.push(text());
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] attribution: a source whose layers a visibility expression of the global state hides is not named, and is named while the state shows them (#1032)`,
            JSON.stringify(credits) === '[false,true,false]', JSON.stringify(credits));
        // Paint transitions (#960): a new paint value in update() moves over the style's `transition` (here 3 s), the map
        // is not idle until it ends, and a `*-transition` of duration 0 changes the value at once. (`toBlob` waits for
        // `idle`, so a screenshot of the page reads the colour in the middle.)
        const transitioned = await (async () => {
            const red = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return c.getImageData(0, 0, 1, 1).data[0]; }, (await page.screenshot({clip: {x: 50, y: 40, width: 1, height: 1}})).toString('base64'));
            const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
            const idle = () => page.evaluate(() => new Promise(r => { const h = window.transitionHost; if (h.state.get().idle) r(); else h.state.subscribe(s => s.idle, i => i && r()); }));
            await page.evaluate(renderer => {
                const make = window.transitionStyle = (c, own) => ({version: 8, transition: {duration: 3000, delay: 0}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': c, ...own}}]});
                const el = window.transitionEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px;z-index:99999'}));
                window.transitionSpec = {style: make('#000'), renderer, attribution: false};
                window.transitionHost = window.t.lib.createMap(el, window.transitionSpec);
            }, renderer);
            await idle(); await wait(100);
            out.start = await red();
            const began = Date.now();
            await page.evaluate(() => { const s = window.transitionSpec = {...window.transitionSpec, style: window.transitionStyle('#f00')}; window.transitionHost.update(s); });
            await wait(1500);
            out.middle = await red();
            out.idleInMiddle = await page.evaluate(() => window.transitionHost.state.get().idle);
            await idle();
            out.took = Date.now() - began > 2500;
            await wait(100);
            out.end = await red();
            await page.evaluate(() => { const s = window.transitionSpec = {...window.transitionSpec, style: window.transitionStyle('#000', {'background-color-transition': {duration: 0}})}; window.transitionHost.update(s); });
            await wait(300);
            out.instant = await red();
            await page.evaluate(() => { window.transitionHost.destroy(); window.transitionEl.remove(); });
            return out;
        })().catch(e => ({error: String(e)}));
        check(`[${renderer}] paint transitions: update() moves a background colour over the style's transition, idle waits for its end, and a duration of 0 is at once (#960)`,
            transitioned.start === 0 && transitioned.middle > 40 && transitioned.middle < 215 && transitioned.idleInMiddle === false && transitioned.took && transitioned.end === 255 && transitioned.instant === 0, JSON.stringify(transitioned));
        // 3b2. The global state property `color-scheme` (#492): the map sets it to the resolved scheme, a change of the
        // scheme repaints a background and builds the tiles of an icon whose template parameter reads it, with no
        // request, and a value of `globalState` with that name wins until the description leaves it out.
        const colorState = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const pick = ['match', ['global-state', 'color-scheme'], 'dark', '#00f', '#f00'];
            const style = {version: 8, state: {'color-scheme': {default: 'light'}}, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': pick}},
                {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': ['image', 'sq', {params: {fill: ['match', ['global-state', 'color-scheme'], 'dark', '#ff0', '#0f0']}}], 'icon-allow-overlap': true}},
            ]};
            const at = async (x, y) => {
                await new Promise(r => setTimeout(r, 300));
                const b = await host.toBlob(), bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return '#' + [...g.getImageData(bmp.width * x | 0, bmp.height * y | 0, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join('');
            };
            const both = async () => (await at(0.1, 0.1)) + ' ' + (await at(0.5, 0.5));
            // (Only the requests of this map count, through its transformRequest, as in the check of globalState, #4207.)
            const sent = [], fetches = () => sent.length;
            let spec = {style, colorScheme: 'light', images: {sq: '<svg viewBox="0 0 30 30"><rect width="30" height="30" fill="{{fill}}"/></svg>'}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, transformRequest: url => { sent.push(url); }};
            const host = t.lib.createMap(el, spec), out = {};
            await t.idle(host);
            out.light = await both();
            const before = fetches();
            host.update(spec = {...spec, colorScheme: 'dark'}); out.dark = await both();
            out.requests = fetches() - before; if (out.requests) out.urls = sent.slice(before);
            host.update(spec = {...spec, globalState: {'color-scheme': 'light'}}); out.forced = await both();
            host.update(spec = {...spec, globalState: {}}); out.back = await both();
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] colorScheme sets the global state property color-scheme: a background and an icon template change with no request, and globalState of the same name wins`,
            JSON.stringify(colorState) === JSON.stringify({light: '#f00 #0f0', dark: '#00f #ff0', requests: 0, forced: '#f00 #0f0', back: '#00f #ff0'}), JSON.stringify(colorState));
        // 3b2b. getResolvedDescription() (#872): the style that a URL gave, with the `state` defaults and `globalState`
        // merged; for a pair, the style of the scheme; a copy at each call; before style.load, the style as written.
        const resolved = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const make = name => ({version: 8, name, state: {tone: {default: '#f00'}, size: {default: 2}}, sources: {}, layers: [{id: 'bg-' + name, type: 'background', paint: {'background-color': ['global-state', 'tone']}}]});
            const url = URL.createObjectURL(new Blob([JSON.stringify(make('url'))], {type: 'application/json'})), out = {};
            const host = t.lib.createMap(el, {style: url, globalState: {tone: '#00f'}, renderer, attribution: false});
            out.early = host.getResolvedDescription().style === url;
            const loaded = () => new Promise(r => { const off = host.listen('style.load', () => { off(); r(); }); setTimeout(r, 15000); });
            await loaded();
            let d = host.getResolvedDescription();
            out.url = [d.style.name, d.style.layers.map(l => l.id).join(), d.globalState.tone, d.globalState.size, d.globalState['color-scheme']];
            d.style.layers.length = 0; d.globalState.tone = '#000';
            d = host.getResolvedDescription();
            out.copy = d.style.layers.length === 1 && d.globalState.tone === '#00f' && host.description.style === url;
            host.update({style: {light: make('light'), dark: make('dark')}, colorScheme: 'light', renderer, attribution: false}); await loaded();
            out.light = [host.getResolvedDescription().style.name, host.getResolvedDescription().globalState['color-scheme']];
            host.update({style: {light: make('light'), dark: make('dark')}, colorScheme: 'dark', renderer, attribution: false}); await loaded();
            d = host.getResolvedDescription();
            out.dark = [d.style.name, d.globalState['color-scheme'], d.globalState.tone, d.colorScheme];
            host.destroy(); el.remove(); URL.revokeObjectURL(url);
            return out;
        }, renderer);
        check(`[${renderer}] getResolvedDescription: the style that a URL or a {light, dark} pair gave, the global state in effect, a copy at each call`,
            JSON.stringify(resolved) === JSON.stringify({early: true, url: ['url', 'bg-url', '#00f', 2, 'light'], copy: true, light: ['light', 'light'], dark: ['dark', 'dark', '#f00', 'dark']}), JSON.stringify(resolved));

        // 3b2a. A new style drops the tiles that it makes stale and that are not on screen (#550): kept, they stood in
        // for the tiles of a zoom out and showed the colours of the style before until they were built again. The
        // steps of the report: zoom out and in, change the scheme of `style: {light, dark}`, zoom out again.
        const staleScheme = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            // (The vector tiles of the demo style, with a colour that the tiles carry: a paint value that is the same for the
            // whole layer is a uniform, and a GeoJSON source is cut again for each style.)
            const base = await (await fetch('/style.json')).json();
            const make = fill => ({...base, layers: [{id: 'bg', type: 'background', paint: {'background-color': fill}}, ...base.layers.filter(l => l.type === 'fill').map(l => ({...l, paint: {'fill-color': ['coalesce', ['get', 'no-such-property'], fill]}}))]});
            const colour = async () => {
                const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return '#' + [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join('');
            };
            const idle = async () => { await new Promise(r => setTimeout(r, 100)); for (let i = 0; i < 100 && !host.state.get().idle; i++) await new Promise(r => setTimeout(r, 50)); };
            let spec = {style: {light: make('#f00'), dark: make('#00f')}, colorScheme: 'light', initialView: {center: [-74.0065, 40.7085], zoom: 12.5}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec), dropped = new Set();
            host._map.on('tile', e => { if (e.kind === 'drop') for (const k of [e.key].flat()) dropped.add(k.split('|')[1].split('/')[0]); });
            await idle();
            host._map._tileReport(true);
            host.moveTo({zoom: 10.5, duration: 0}); await idle();
            host.moveTo({zoom: 12.5, duration: 0}); await idle();
            dropped.clear();
            host.update(spec = {...spec, colorScheme: 'dark'}); await idle();
            const out = {dropped: dropped.has('10')};
            host.moveTo({zoom: 10.5, duration: 0}); await idle();
            out.colour = await colour();
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] a new style drops the stale tiles that are not on screen, so that a zoom out after a change of the scheme of style: {light, dark} draws no tile of the style before (#550)`,
            JSON.stringify(staleScheme) === JSON.stringify({dropped: true, colour: '#00f'}), JSON.stringify(staleScheme));
        // 3b2a2. A change of `colorScheme` with `style: {light, dark}` shows the old style in its old scheme until the other style
        // is applied (#4113). The dark style arrives late; the light style reads the global state `color-scheme`.
        const heldScheme = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const sky = fill => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': fill}}]});
            const light = sky(['case', ['==', ['global-state', 'color-scheme'], 'dark'], '#ff0000', '#ffffff']);
            let open; const gate = new Promise(r => { open = r; });
            const realFetch = window.fetch;
            window.fetch = async (input, init) => {
                const url = String(input?.url ?? input);
                if (!url.includes('held-dark-4113')) return realFetch(input, init);
                await gate;
                return new Response(JSON.stringify(sky('#0000ff')), {headers: {'content-type': 'application/json'}});
            };
            const colour = async () => {
                const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return '#' + [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join('');
            };
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const until = async (what, ms = 8000) => { for (let i = 0; i < ms / 50; i++) { if (await what()) return true; await wait(50); } return false; };
            const dark = () => el.classList.contains('map-jr-dark');
            const pair = {light, dark: location.origin + '/held-dark-4113.json'};
            const spec = {style: pair, colorScheme: 'light', initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec), out = {seen: new Set()};
            try {
                await until(async () => host.state.get().idle && await colour() === '#fff');
                host.update({...spec, colorScheme: 'dark'});
                for (let i = 0; i < 12; i++) { await wait(30); out.seen.add(await colour() + (dark() ? ' dark' : ' light') + ' ' + host.state.get().colorScheme + ' ' + host.getResolvedDescription().globalState['color-scheme']); }
                out.waiting = [...out.seen];
                // A second change before the first style arrives: back to light.
                host.update({...spec, colorScheme: 'light'});
                await wait(300);
                open();
                await wait(300);
                out.back = [await colour(), dark(), host.state.get().colorScheme, host.getResolvedDescription().globalState['color-scheme']];
                // And a change to dark that arrives.
                host.update({...spec, colorScheme: 'dark'});
                out.arrived = await until(async () => await colour() === '#00f');
                out.end = [dark(), host.state.get().colorScheme, host.getResolvedDescription().globalState['color-scheme']];
            } finally { window.fetch = realFetch; host.destroy(); el.remove(); }
            delete out.seen;
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] style: {light, dark}: a change of colorScheme keeps the old style in its old scheme (class, state, global state) until the other style is applied, and a second change before it arrives ends in the right state (#4113)`,
            JSON.stringify(heldScheme) === JSON.stringify({waiting: ['#fff light light light'], back: ['#fff', false, 'light', 'light'], arrived: true, end: [true, 'dark', 'dark']}), JSON.stringify(heldScheme));
        // 3b2b. `state.idle` after a new style comes once the page shows the frame of the new style (#555). The worker
        // renderer sent `idle` with the frame, and the page could still show the frame before. (The canvas of the main
        // renderer cannot be read 1 s later: its drawing buffer is cleared once it is shown.)
        if (renderer === 'worker' && !await workerRenders(page)) skip('[worker] after a new style, the canvas at state.idle shows the new style: no pixel differs from the canvas 1 s later (#555)', noWorkerRender);
        else if (renderer === 'worker') {
            const shownAtIdle = await page.evaluate(async renderer => {
                const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:450px;height:300px;z-index:100'}));
                const other = JSON.parse(JSON.stringify(t.style), (k, v) => typeof v === 'string' && /^(#|rgb|hsl)/i.test(v) ? '#2050c0' : v);
                const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false};
                const host = t.lib.createMap(el, spec);
                let wake = null;
                host.state.subscribe(s => s.idle, v => { if (v && wake) { const f = wake; wake = null; f(); } });
                if (!host.state.get().idle) await new Promise(r => { wake = r; });
                const c = el.querySelector('canvas');
                const grab = () => { const o = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(c.width, c.height) : Object.assign(document.createElement('canvas'), {width: c.width, height: c.height}), g = o.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
                const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
                const out = [];
                for (let i = 0; i < 6; i++) {
                    let at;
                    const shown = new Promise(r => { wake = () => { at = grab(); r(); }; });
                    host.update({...spec, style: i % 2 ? t.style : other});
                    await Promise.race([shown, new Promise(r => setTimeout(r, 10000))]);
                    await new Promise(r => setTimeout(r, 1000));
                    out.push(at ? differ(at, grab()) : 'no idle');
                }
                const used = host.state.get().renderer;
                host.destroy(); el.remove();
                return {used, out};
            }, renderer).catch(e => ({error: String(e)}));
            check(`[worker] after a new style, the canvas at state.idle shows the new style: no pixel differs from the canvas 1 s later (#555)`,
                shownAtIdle.used === 'worker' && shownAtIdle.out?.every(n => n === 0), JSON.stringify(shownAtIdle));
        }
        // 3b2b2. The first read of the canvas of the worker renderer gives the map, at `idle` and later (#965). WebKit gave
        // blank pixels to the first task that read such a canvas, and the frame only to the tasks after it.
        const firstReadName = '[worker] the first drawImage of the canvas of a new map gives the map, at state.idle and 300 ms later (#965)';
        if (renderer === 'worker' && !await workerRenders(page)) skip(firstReadName, noWorkerRender);
        else if (renderer === 'worker') {
            const firstRead = await page.evaluate(async renderer => {
                const t = window.t, out = [];
                for (const wait of [0, 0, 300, 300]) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
                    const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f0f'}}]}, renderer, attribution: false});
                    await t.idle(host);
                    if (wait) await new Promise(r => setTimeout(r, wait));
                    const c = el.querySelector('canvas'), g = new OffscreenCanvas(1, 1).getContext('2d');
                    g.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1);
                    out.push([...g.getImageData(0, 0, 1, 1).data].join(','));
                    if (host.state.get().renderer !== 'worker') out.push('renderer ' + host.state.get().renderer);
                    host.destroy(); el.remove();
                }
                return out;
            }, renderer).catch(e => [String(e)]);
            check(firstReadName, firstRead.every(p => p === '255,0,255,255'), JSON.stringify(firstRead));
        }
        // 3b2c. After setPixelRatio, `idle` of the worker renderer comes once the canvas of the page has the new size (#950).
        // Chromium gives the canvas the size of a resized frame only when that frame arrives, which can be more than one
        // frame of the page after the engine sent `idle`. As in the bench of #948, new maps get setPixelRatio(2) after
        // their first `idle`: maps of the compat entry (the main API has no pixel ratio), two on one page.
        const resizedName = '[worker] after setPixelRatio, the canvas has the new size at idle, with two maps on one page (#950)';
        if (renderer === 'worker' && !await workerRenders(page)) skip(resizedName, noWorkerRender);
        else if (renderer === 'worker') {
            const resized = await page.evaluate(async () => {
                const t = window.t, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wrong = [];
                const idle = map => new Promise(r => { map.once('idle', () => r(true)); setTimeout(() => r(false), 10000); });
                for (let round = 0; round < 6; round++) {
                    const maps = [0, 1].map(i => {
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:${i * 300}px;width:450px;height:300px;z-index:100`}));
                        return {el, map: new mod.Map({container: el, style: t.style, center: [-74.0065, 40.7085], zoom: 14.3, attributionControl: false})};
                    });
                    await Promise.all(maps.map(m => idle(m.map)));
                    await Promise.all(maps.map(async ({el, map}, i) => {
                        for (const ratio of [2, 1]) {
                            const armed = idle(map);
                            map.setPixelRatio(ratio);
                            const came = await armed, width = map.getCanvas().width, want = Math.round(el.clientWidth * ratio);
                            if (!came || width !== want) wrong.push({round, map: i, ratio, came, width, want});
                        }
                    }));
                    for (const m of maps) { m.map.remove(); m.el.remove(); }
                }
                return {wrong};
            }).catch(e => ({error: String(e)}));
            check(resizedName, resized.wrong?.length === 0, JSON.stringify(resized));
            // The browser clamps a canvas that is wider than the GPU allows (16384 pixels in Chromium and WebKit on the Mac):
            // `idle` does not wait for a size that the canvas cannot have. A strip of 6000 × 200 at pixel ratio 3 asks for
            // 18000 × 600, which is wider than that and small enough to allocate (#997: 6000 × 4000 crashed WebKit). The
            // idle after setPixelRatio comes at most 2 frames of the page after the canvas has its clamped width: an idle
            // that waits for 18000 waits for the whole second of its limit, while the page runs frames with the canvas at
            // 16384. (A limit in ms failed on the macOS runner, where the canvas got its size up to a second late; #3811,
            // #4232. An idle that comes before the canvas has its size counts 0 frames.) After a jump, idle comes within
            // 300 ms of the last frame.
            const clampName = '[worker] a canvas that the browser clamps: idle comes within 2 frames of the clamped size after setPixelRatio and 300 ms of the last frame (#950)';
            const clamped = await page.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:6000px;height:200px;z-index:100'}));
                const map = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#8ac'}}]}, attributionControl: false});
                const idle = () => new Promise(r => { map.once('idle', () => r(performance.now())); setTimeout(() => r(null), 10000); });
                await idle();
                // (The width of the canvas in each frame of the page from setPixelRatio until idle.)
                const widths = []; let counting = true;
                const count = () => { if (counting) { widths.push(map.getCanvas().width); requestAnimationFrame(count); } };
                const resized = idle();
                map.setPixelRatio(3); requestAnimationFrame(count);
                const after = await resized; counting = false;
                const atIdle = map.getCanvas().width;
                let last = 0; map.on('render', () => { last = performance.now(); });
                const gaps = [];
                for (let i = 0; i < 3; i++) { const armed = idle(); map.jumpTo({zoom: 14.3 + (i + 1) * 0.0001}); const at = await armed; gaps.push(at === null ? 'no idle' : Math.round(at - last)); }
                const canvas = [map.getCanvas().width, map.getCanvas().height], seen = widths.indexOf(canvas[0]);
                const late = after === null ? 'no idle' : seen < 0 ? 0 : widths.length - seen;
                map.remove(); el.remove();
                return {late, frames: widths.length, atIdle, gaps, canvas};
            }).catch(e => ({error: String(e)}));
            check(clampName, typeof clamped.late === 'number' && clamped.late <= 2 && clamped.gaps?.every(g => typeof g === 'number' && g < 300)
                && clamped.canvas[0] < 18000, JSON.stringify(clamped));
        }
        // 3b2. `patch` (#483): it keeps the fields that `part` leaves out, `undefined` removes a field, and `description` is the last description.
        const patched = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const spec = {style: t.style, renderer, attribution: false, cursor: 'crosshair', maxZoom: 10};
            const host = t.lib.createMap(el, spec), out = {};
            out.first = host.description === spec;
            host.patch({minZoom: 2});
            out.kept = [host.description.cursor, host.description.maxZoom, host.description.minZoom, host._map.getMaxZoom(), host._map.getMinZoom(), el.querySelector('canvas').style.cursor];
            host.patch({cursor: undefined, maxZoom: undefined});
            out.removed = ['cursor' in host.description, 'maxZoom' in host.description, host.description.minZoom, host._map.getMaxZoom(), el.querySelector('canvas').style.cursor];
            try { host.patch({style: undefined}); out.style = 'no error'; } catch (e) { out.style = e.message; }
            out.styleKept = host.description.style === t.style;
            // A maxPitch above 180 warns once per map, and null gives the default 60 (#886, #897).
            const warn = console.warn; let warned = 0; console.warn = (...a) => { if (String(a[0]).includes('maxPitch')) warned++; else warn(...a); };
            host._map.setMaxPitch(200); host._map.setMaxPitch(250); out.pitch = [host._map.getMaxPitch(), warned];
            host._map.setMaxPitch(null); out.pitch.push(host._map.getMaxPitch()); console.warn = warn;
            // centerElevation gives the map center a height, and null puts it back on the ground (#897).
            host.patch({centerElevation: 10000}); await new Promise(r => setTimeout(r, 300)); out.elevation = [host._map.getCenterElevation()];
            host.patch({centerElevation: null}); await new Promise(r => setTimeout(r, 300)); out.elevation.push(host._map.getCenterElevation());
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        checkDraws(`[${renderer}] patch keeps the other fields, undefined removes a field, and description is the last description`,
            JSON.stringify(patched) === JSON.stringify({first: true, kept: ['crosshair', 10, 2, 10, 2, 'crosshair'], removed: [false, false, 2, 22, ''], style: '[map-jr-gl] E57 patch(): the description has no "style". Do not set "style" to undefined.', styleKept: true, pitch: [180, 1, 60], elevation: [10000, 0]}), JSON.stringify(patched));

        // 3b4. `null` in an optional field means "not set" (#1146): a description from JSON with `null` in every optional
        // field except `terrain` draws the same map as one without those keys, in createMap and in update, and warns nothing.
        const nulls = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const idle = async host => { await wait(100); for (let i = 0; i < 200 && !host.state.get().idle; i++) await wait(50); };
            const fields = ['fontFamily', 'interactive', 'antialias', 'attribution', 'hash', 'nonce', 'sources', 'layers', 'fonts', 'initialView', 'view', 'onViewChange', 'data', 'images', 'sprite', 'controls', 'projection', 'globalState', 'interactiveLayers', 'hoverState', 'onClick', 'onError', 'minZoom', 'maxZoom', 'maxPitch', 'renderWorldCopies', 'loadingGrid', 'centerElevation', 'maxBounds', 'cursor', 'cooperativeGestures', 'colorScheme', 'darkModeSelector', 'onColorSchemeChange', 'padding', 'transformRequest', 'locale'];
            const plain = {style: t.style, renderer};
            const withNulls = JSON.parse(JSON.stringify({...plain, ...Object.fromEntries(fields.map(k => [k, null]))}));
            const warned = [], warn = console.warn, error = console.error;
            console.warn = (...a) => { warned.push(String(a[0])); warn(...a); }; console.error = (...a) => { warned.push(String(a[0])); error(...a); };
            const look = async (spec, again) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const host = t.lib.createMap(el, spec);
                await idle(host);
                if (again) { host.update(again); await idle(host); }
                const m = host._map, v = host.state.get().view;
                const out = {style: JSON.stringify(m.getStyle()), view: [v.center.map(n => n.toFixed(6)), v.zoom, v.bearing, v.pitch], limits: [m.getMinZoom(), m.getMaxZoom(), m.getMaxPitch(), m.getMaxBounds()],
                    cursor: el.querySelector('canvas').style.cursor, controls: el.querySelectorAll('.map-jr-ctrl').length, scheme: host.state.get().colorScheme, keys: Object.keys(host.description).sort()};
                host.destroy(); el.remove();
                return out;
            };
            try {
                const a = await look(plain), b = await look(withNulls), c = await look(plain, withNulls);
                return {same: JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) === JSON.stringify(c), a, b, c, warned: warned.filter(w => w.includes('map-jr-gl'))};
            } finally { console.warn = warn; console.error = error; }
        }, renderer).catch(e => ({error: String(e)}));
        checkDraws(`[${renderer}] null in every optional field draws the same map as a description without those keys, and warns nothing`,
            nulls.same === true && nulls.warned.length === 0, JSON.stringify(nulls).slice(0, 2000));

        // 3b3. `patch` merges `data` by key, and a key that is `null` removes its source; `layers` is replaced whole (#1160).
        const merged = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const wait = ms => new Promise(r => setTimeout(r, ms)), pt = c => ({type: 'Point', coordinates: c});
            const circle = id => ({id, type: 'circle', source: id});
            const host = t.lib.createMap(el, {style: t.style, renderer, attribution: false, data: {a: pt([0, 0])}, layers: [circle('a')]});
            await new Promise(r => host._map.once('load', r));
            const out = {};
            host.patch({data: {b: pt([1, 1])}, layers: [circle('a'), circle('b')]});
            out.both = [Object.keys(host.description.data), !!host._map.getSource('a'), !!host._map.getSource('b')];
            host.patch({data: {a: null}, layers: [circle('b')]});
            await wait(50);
            out.removed = [Object.keys(host.description.data), !!host._map.getSource('a'), !!host._map.getSource('b'), !!host._map.getLayer('a'), !!host._map.getLayer('b')];
            host.update(host.description);
            out.same = [Object.keys(host.description.data), !!host._map.getSource('a'), !!host._map.getSource('b')];
            // A field that is null is "not set" (#1146), while a key of `data` that is null still removes its source.
            host.patch({data: {c: pt([2, 2])}, cursor: 'crosshair'});
            host.patch({data: {c: null}, cursor: null});
            await wait(50);
            out.nulls = [Object.keys(host.description.data), !!host._map.getSource('c'), 'cursor' in host.description, el.querySelector('canvas').style.cursor];
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] patch merges data by key, null removes a source, and layers is replaced whole`,
            JSON.stringify(merged) === JSON.stringify({both: [['a', 'b'], true, true], removed: [['b'], false, true, false, true], same: [['b'], false, true], nulls: [['b'], false, false, '']}), JSON.stringify(merged));

        // 3b4. `patch` merges `images` by key, and a key that is `null` removes its image (#1196).
        const mergedImages = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const svg = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10" height="10"><rect width="10" height="10" fill="${c}"/></svg>`;
            const host = t.lib.createMap(el, {style: t.style, renderer, attribution: false, images: {a: svg('red')}});
            await new Promise(r => host._map.once('load', r));
            const has = () => ['a', 'b'].map(id => host._map.hasImage(id));
            const out = {};
            await wait(300);
            out.start = [Object.keys(host.description.images), has()];
            host.patch({images: {b: svg('blue')}});
            await wait(300);
            out.added = [Object.keys(host.description.images), has()];
            const before = host.description.images.a;
            host.patch({images: {a: svg('green')}});
            await wait(300);
            out.replaced = [Object.keys(host.description.images), host.description.images.a !== before, has()];
            host.patch({images: {a: null, nothing: null}});
            await wait(300);
            out.removed = [Object.keys(host.description.images), has()];
            host.destroy(); el.remove();
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        check(`[${renderer}] patch merges images by key, and null removes an image`,
            JSON.stringify(mergedImages) === JSON.stringify({start: [['a'], [true, false]], added: [['a', 'b'], [true, true]], replaced: [['a', 'b'], true, [true, true]], removed: [['b'], [false, true]]}), JSON.stringify(mergedImages));

        // 3c. Mistakes and errors: a container that is not there has a message; `onError`
        // gets each error; without it the error is written to the console.
        const tiles2007 = new Set();
        await page.route(/\/no-such-2007\//, r => { tiles2007.add(r.request().url()); r.fulfill({status: 500, body: ''}); });
        const mistakes = await page.evaluate(async () => {
            const t = window.t, said = fn => { try { fn(); return ''; } catch (e) { return e.message; } }, wait = ms => new Promise(r => setTimeout(r, ms));
            const out = {noId: said(() => t.lib.createMap('nope', {style: t.style})), isNull: said(() => t.lib.createMap(null, {style: t.style}))};
            const el = document.body.appendChild(document.createElement('div'));
            out.left = el.childElementCount;
            const logged = [], log = console.error;
            console.error = (...a) => logged.push(a.map(x => x?.message ?? String(x)).join(' '));
            const got = [], infos = [], withHook = t.lib.createMap(el, {style: '/no-such-style.json', attribution: false, onError: (e, info) => { got.push(e.message); infos.push(info); }});
            await wait(1200);
            out.hook = got.join(); out.loggedWithHook = logged.length; out.styleInfo = JSON.stringify(infos);
            withHook.destroy();
            // A source that fails: the second argument has its `sourceId` (#2008).
            const sourceInfos = [], withSource = t.lib.createMap(el, {style: {version: 8, sources: {broken: {type: 'geojson', data: '/no-such-data-2008.geojson'}}, layers: [{id: 'b', type: 'circle', source: 'broken'}]}, attribution: false, onError: (e, info) => sourceInfos.push(info)});
            await wait(1200);
            out.sourceInfo = JSON.stringify(sourceInfos);
            withSource.destroy();
            // A tile server that answers 500: one error for each tile, also after the retries (0.5 s, 1 s, 2 s) (#2007).
            const tileErrors = [], box = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const down = t.lib.createMap(box, {style: {version: 8, sources: {v: {type: 'vector', tiles: [location.origin + '/no-such-2007/{z}/{x}/{y}.pbf']}}, layers: [{id: 'v', type: 'fill', source: 'v', 'source-layer': 'x'}]}, view: {center: [0, 0], zoom: 3}, attribution: false, onError: (e, info) => tileErrors.push(info.sourceId)});
            await wait(5000);
            down.destroy(); box.remove();
            out.tileErrors = tileErrors.length; out.tileSource = [...new Set(tileErrors)].join();
            const without = t.lib.createMap(el, {style: '/no-such-style.json', attribution: false});
            await wait(1200);
            out.logged = logged.join();
            without.destroy(); el.remove(); console.error = log;
            return out;
        });
        await page.unroute(/\/no-such-2007\//);
        check(`[${renderer}] mistakes have a message: a container that is not there`,
            mistakes.noId === '[map-jr-gl] E10065 createMap(): no element with the id "nope".' && mistakes.isNull.startsWith('[map-jr-gl] E65 createMap(): the container is null.') && mistakes.left === 0, JSON.stringify(mistakes));
        check(`[${renderer}] onError gets each error, and without it the error is written to the console`,
            /HTTP 404/.test(mistakes.hook) && mistakes.loggedWithHook === 0 && /^\[map-jr-gl\] .*HTTP 404/.test(mistakes.logged), JSON.stringify(mistakes));
        check(`[${renderer}] a tile server that answers 500 gives one error for each tile, with its sourceId, also after the retries (#2007)`,
            tiles2007.size >= 4 && mistakes.tileErrors === tiles2007.size && mistakes.tileSource === 'v', JSON.stringify({...mistakes, tiles: tiles2007.size}));
        check(`[${renderer}] onError gets {sourceId} as its second argument for a source that fails, and {} for the style (#2008)`,
            mistakes.styleInfo === '[{}]' && mistakes.sourceInfo === '[{"sourceId":"broken"}]', JSON.stringify(mistakes));
        // 3c-1. A PMTiles archive on a server that ignores Range after the header request: the server answers the first range
        // (the header and the root directory) with 206, and each later range with 200 and the whole file, which is 70 MB. The
        // part of the worker that reads PMTiles then gives the error E277 to onError, with the id of the source. Without the
        // fix of #2859 the part called a function that did not exist, and the error was a TypeError (#2863).
        const pm2863 = (() => { // PMTiles version 3: the header (127 bytes), a root directory of one entry (tile 0, run 1, length 100, offset 0), then 100 bytes of tile
            const dir = [1, 0, 1, 100, 1], file = Buffer.alloc(16384), v = new DataView(file.buffer, file.byteOffset, file.length);
            file.write('PMTiles'); file[7] = 3;
            v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true); v.setUint32(64, 100, true);
            file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 0; file[101] = 0;
            file.set(dir, 127);
            return {first: file, whole: Buffer.alloc(70 << 20)};
        })();
        const ranges2863 = [];
        await page.route(/\/t2863\//, r => {
            const range = r.request().headers().range ?? '';
            ranges2863.push(range);
            if (range.startsWith('bytes=0-')) r.fulfill({status: 206, contentType: 'application/octet-stream', headers: {'content-range': `bytes 0-16383/${pm2863.whole.length}`}, body: pm2863.first});
            else r.fulfill({status: 200, contentType: 'application/octet-stream', body: pm2863.whole});
        });
        const noRange = await page.evaluate(async renderer => {
            const t = window.t, errs = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const host = t.lib.createMap(el, {style: {version: 8, sources: {pm: {type: 'vector', url: 'pmtiles://' + location.origin + `/t2863/a.pmtiles?${renderer}`}}, layers: [{id: 'pm', type: 'fill', source: 'pm', 'source-layer': 'x'}]},
                view: {center: [0, 0], zoom: 0}, renderer, attribution: false, onError: (e, info) => errs.push({message: e.message, sourceId: info.sourceId})});
            for (let i = 0; i < 100 && !errs.some(e => /E277/.test(e.message)); i++) await new Promise(r => setTimeout(r, 100));
            host.destroy(); el.remove();
            return errs;
        }, renderer).catch(e => [{message: String(e)}]);
        check(`[${renderer}] a PMTiles archive on a server that ignores Range gives the error E277 to onError, not a TypeError (#2863)`,
            noRange.some(e => /E277 .*t2863\/a\.pmtiles.*megabytes=70/.test(e.message) && e.sourceId === 'pm') && !noRange.some(e => /TypeError|is not a function/.test(e.message)) && !errors.length, JSON.stringify({noRange, ranges: ranges2863.slice(0, 4), errors}));
        await page.unroute(/\/t2863\//);

        // 3d. Two maps with one `extend` object whose source has its data at a URL: both load it.
        const sharedExtend = await page.evaluate(async () => {
            const t = window.t, square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
            const extend = {sources: {own: {type: 'geojson', data: 'data:application/json,' + encodeURIComponent(JSON.stringify(square))}}, layers: [{id: 'own-fill', type: 'fill', source: 'own'}]};
            const made = [0, 1].map(() => { const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})); return {el, host: t.lib.createMap(el, {style: t.style, ...extend, initialView: {center: [-74.0065, 40.7085], zoom: 13}, attribution: false})}; });
            const idles = await Promise.all(made.map(({host}) => t.idle(host, 8000).then(() => true, () => false)));
            const drawn = await Promise.all(made.map(({host}) => Promise.race([host.queryFeatures(undefined, {layers: ['own-fill']}).then(f => f.length), new Promise(r => setTimeout(() => r(-1), 4000))])));
            for (const {el, host} of made) { host.destroy(); el.remove(); }
            return {idles, drawn};
        });
        check(`[${renderer}] two maps with one extend object both load its source`, sharedExtend.idles.every(Boolean) && sharedExtend.drawn.every(n => n > 0), JSON.stringify(sharedExtend));

        // 3d. A part that failed to load once loads again at the next use (the engine on the main thread imports a chunk of its own, so only the worker file shows the requests): the first request of the file of the queries fails, and a later query finds features (#2950).
        const queryPartTries = [];
        let queryPartDown = true;
        const failQueryPart = r => { queryPartTries.push(queryPartDown); return queryPartDown ? r.abort() : r.continue(); };
        await page.route(/map-jr-gl-worker-query[^/]*$/, failQueryPart);
        globalThis.queryPartUpNode = () => { queryPartDown = false; };
        await page.exposeFunction('queryPartUp', () => globalThis.queryPartUpNode()).catch(() => {});
        const afterFailedPart = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
            const host = t.lib.createMap(el, {style: t.style, initialView: {center: [-74.005, 40.71], zoom: 12}, renderer, attribution: false, onError: () => {}, sources: {retry: {type: 'geojson', data: square}}, layers: [{id: 'retry-fill', type: 'fill', source: 'retry'}]});
            await t.idle(host, 8000).catch(() => {});
            const out = [await host.queryFeatures(undefined, {layers: ['retry-fill']}).then(f => f.length, () => -1)];
            window.queryPartUp();
            for (let i = 0; i < 4; i++) { out.push(await host.queryFeatures(undefined, {layers: ['retry-fill']}).then(f => f.length, () => -1)); if (out[i] > 0) break; await new Promise(r => setTimeout(r, 300)); }
            host.destroy(); el.remove();
            return out;
        }, renderer);
        await page.unroute(/map-jr-gl-worker-query[^/]*$/, failQueryPart);
        checkDraws(`[${renderer}] a part of the worker that failed to load once loads again, so that a later query finds features (#2950)`,
            (renderer === 'worker' ? queryPartTries.includes(false) : true) && afterFailedPart.at(-1) > 0, JSON.stringify({queryPartTries, afterFailedPart}));

        // 3d. `radius` widens a query for what the style layers draw, as it widens a query of `querySource` (#12).
        const radius = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            // A line of 7 pixels through the centre of the map, from west to east, which is found within 3.5 pixels of its centre line (#2003). The questions are 6 pixels below it: the default radius of 3 finds the line there, and a radius of 2 or 0 does not.
            const line = {type: 'Feature', properties: {name: 'line'}, geometry: {type: 'LineString', coordinates: [[-74.02, 40.7085], [-73.99, 40.7085]]}};
            const host = t.lib.createMap(el, {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false,
                sources: {own: {type: 'geojson', data: line}}, layers: [{id: 'own-line', type: 'line', source: 'own', paint: {'line-width': 7}}]});
            await new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const at = {x: 100, y: 81}, below = host.unproject(at), count = async (place, o) => (await host.queryFeatures(place, o)).length;
            const out = {on: await count({x: 100, y: 75}, {layers: ['own-line']}), near: await count(at, {layers: ['own-line']}), nearZero: await count(at, {layers: ['own-line'], radius: 0}), small: await count(at, {layers: ['own-line'], radius: 2}), point: await count(at, {layers: ['own-line'], radius: 8}),
                position: await count(below, {layers: ['own-line'], radius: 8}), data: (await host.querySource('own', at, {radius: 8})).length, dataDefault: (await host.querySource('own', at)).length,
                layer: (await host.queryFeatures(at, {layers: ['own-line'], radius: 8}))[0]?.layer?.id,
                // A query of the view gives `geometry` only with `geometry: true`, as a query at a place does (#1150).
                viewGeometry: (await host.querySource('own')).map(f => 'geometry' in f).join(), viewGeometryOn: (await host.querySource('own', {geometry: true})).map(f => f.geometry?.type).join()};
            host.destroy(); el.remove();
            return out;
        }, renderer);
        // 3d. A GeoJSON feature without an id that several tiles hold is given one time (#606). [0, 0] is the corner of
        // four tiles at zoom 2, and each of them has the three points and a part of the square.
        const corner = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                sources: {points: {type: 'geojson', data: {type: 'FeatureCollection', features: [point, point, point]}}, square: {type: 'geojson', data: square}},
                layers: [{id: 'square', type: 'fill', source: 'square'}, {id: 'points', type: 'circle', source: 'points'}]});
            await new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const at = {x: 100, y: 75}, box = [{x: 90, y: 65}, {x: 110, y: 85}], out = {};
            for (const layer of ['points', 'square']) {
                const found = [await host.queryFeatures(at, {layers: [layer]}), await host.queryFeatures(box, {layers: [layer]}), await host.queryFeatures({layers: [layer]}), await host.querySource(layer, box), await host.querySource(layer)];
                out[layer] = found.map(f => f.length);
                out.keys = out.keys !== false && found.flat().every(f => !('index' in f));
            }
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] queryFeatures and querySource give a GeoJSON feature without an id one time when several tiles hold it (#606)`,
            corner.points.join() === '3,3,3,3,3' && corner.square.join() === '1,1,1,1,1' && corner.keys, JSON.stringify(corner));
        // A string id of a GeoJSON feature stays in queries, a string of digits becomes the number, and feature state takes a string id (#528).
        const textId = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            // The square lies on the corner of four tiles, and the points are records with string ids.
            const square = {type: 'Feature', id: 'square-a', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}};
            const places = t.lib.points([{id: 'louvre', lng: 0, lat: 0}, {id: '12', lng: 0, lat: 0}], {lngLat: r => [r.lng, r.lat], id: r => r.id});
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 5}, renderer, attribution: false,
                sources: {square: {type: 'geojson', data: square}, places: {type: 'geojson', data: places}},
                layers: [{id: 'square', type: 'fill', source: 'square', paint: {'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#f00', '#00f']}}, {id: 'places', type: 'circle', source: 'places', paint: {'circle-radius': 2, 'circle-opacity': 0.01}}]});
            await idle(host);
            const at = {x: 100, y: 75}, ids = async list => (await list).map(f => JSON.stringify(f.id)).sort().join();
            const out = {square: [await ids(host.queryFeatures(at, {layers: ['square']})), await ids(host.queryFeatures({layers: ['square']})), await ids(host.querySource('square', at)), await ids(host.querySource('square'))],
                places: [await ids(host.queryFeatures(at, {layers: ['places']})), await ids(host.querySource('places'))]};
            host.setFeatureState({source: 'square', id: 'square-a'}, {on: true});
            await new Promise(r => setTimeout(r, 300)); await idle(host);
            const b = await host.toBlob(), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), {width: 1, height: 1})).getContext('2d'), i = await createImageBitmap(b); c.drawImage(i, i.width / 2, i.height / 2, 1, 1, 0, 0, 1, 1);
            const [r, , bl] = c.getImageData(0, 0, 1, 1).data;
            out.colour = r > 200 && bl < 50 ? 'red' : `${r},${bl}`;
            out.state = (await host.queryFeatures(at, {layers: ['square']}))[0]?.state;
            // The record '12' has the id 12, and setFeatureState and removeFeatureState with '12' reach it (#753).
            const pick = async () => (await host.queryFeatures(at, {layers: ['places']})).filter(f => f.id === 12).map(f => f.state?.pick ?? 'none').join();
            host.setFeatureState({source: 'places', id: '12'}, {pick: true});
            out.digits = await pick();
            host.removeFeatureState({source: 'places', id: '12'}, 'pick');
            out.digitsRemoved = await pick();
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] queryFeatures and querySource give the string id of a GeoJSON feature and the number for a string of digits, and setFeatureState takes a string id (#528)`,
            textId.square.join('|') === '"square-a"|"square-a"|"square-a"|"square-a"' && textId.places.join('|') === '"louvre",12|"louvre",12' && textId.colour === 'red' && textId.state?.on === true
            && textId.digits === 'true' && textId.digitsRemoved === 'none', JSON.stringify(textId));
        check(`[${renderer}] queryFeatures: radius widens a query for drawn features, its default is 3 as in querySource, and querySource of the view gives geometry only with geometry: true (#1150)`,
            radius.on === 1 && radius.near === 1 && radius.nearZero === 0 && radius.viewGeometry === 'false' && radius.viewGeometryOn === 'LineString' && radius.small === 0 && radius.point === 1 && radius.position === 1 && radius.data === 1 && radius.dataDefault === 0 && radius.layer === 'own-line', JSON.stringify(radius));

        // 3d. A GeoJSON line with longitudes past 180° is drawn on the far side of the antimeridian too, as in MapLibre (#197).
        const pastAntimeridian = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[150, 40], [210, 40]]}};
            // The centre is at -170°, which is 190° of the line.
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, initialView: {center: [-170, 40], zoom: 3}, renderer, attribution: false,
                sources: {own: {type: 'geojson', data: line}}, layers: [{id: 'own-line', type: 'line', source: 'own', paint: {'line-width': 4}}]});
            await new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const hits = (await host.queryFeatures({x: 100, y: 75}, {layers: ['own-line'], radius: 3})).length;
            host.destroy(); el.remove();
            return hits;
        }, renderer);
        check(`[${renderer}] a GeoJSON line with longitudes past 180° is drawn past the antimeridian`, pastAntimeridian === 1, JSON.stringify(pastAntimeridian));

        // 3d. A source or a layer whose id is a name that every object has ("__proto__", "constructor", "toString") is drawn
        // as any other, and so is a property of that name, which a feature has only when it gives it (#3577).
        const protoIds = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), errors = [];
            const square = (w, e) => ({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[w, -30], [e, -30], [e, 30], [w, 30], [w, -30]]]}});
            const style = {version: 8, sources: JSON.parse('{"__proto__": {"type": "geojson"}, "constructor": {"type": "geojson"}}'), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: '__proto__', type: 'fill', source: '__proto__', paint: {'fill-color': '#00f'}}, {id: 'toString', type: 'fill', source: 'constructor', paint: {'fill-color': ['case', ['has', 'constructor'], '#f00', '#0f0']}}]};
            style.sources.__proto__.data = square(-60, -5); style.sources.constructor.data = square(5, 60);
            const host = t.lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false, onError: e => errors.push(String(e.message ?? e))});
            const b = await Promise.race([host.toBlob(), new Promise(r => setTimeout(() => r(null), 10000))]);
            const bmp = b && await createImageBitmap(b), c = b && Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c?.drawImage(bmp, 0, 0);
            const px = x => c ? Array.from(c.getImageData(Math.round(x * bmp.width), Math.round(bmp.height / 2), 1, 1).data.slice(0, 3)).join() : null;
            const found = (await host.queryFeatures({x: 60, y: 75})).map(f => f.layer.id + '/' + f.source).join();
            host.destroy(); el.remove();
            return {west: px(0.3), east: px(0.7), found, errors};
        }, renderer);
        check(`[${renderer}] a source and a layer with the id "__proto__", "constructor" or "toString" are drawn, and ["has", "constructor"] is false for a feature without it (#3577)`,
            protoIds.west === '0,0,255' && protoIds.east === '0,255,0' && protoIds.found === '__proto__/__proto__' && !protoIds.errors.length, JSON.stringify(protoIds));

        // 3e. toBlob gives the drawn map as an image in both renderers (#44): the buffer of the main renderer can be cleared after each frame.
        const blob = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]}};
            const host = t.lib.createMap(el, {style: {version: 8, sources: {sq: {type: 'geojson', data: square}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f'}}]},
                initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false});
            // (A pending toBlob does not make loaded() false for the idle listeners after its own; #1454.)
            const first = host.toBlob(), idleLoaded = new Promise(r => host._map.once('idle', () => r(host._map.loaded())));
            const b = await Promise.race([first, new Promise(r => setTimeout(() => r(null), 10000))]);
            if (!b) { host.destroy(); el.remove(); return {timeout: true}; }
            const loadedAtIdle = await idleLoaded;
            const bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
            g.drawImage(bmp, 0, 0);
            const px = (x, y) => Array.from(g.getImageData(Math.round(x * bmp.width), Math.round(y * bmp.height), 1, 1).data);
            const jpeg = await host.toBlob('image/jpeg', 0.8);
            const later = host.toBlob(); host.destroy(); el.remove();
            const rejected = await later.then(() => 'resolved', e => e.message);
            return {type: b.type, w: bmp.width, centre: px(0.5, 0.5), corner: px(0.02, 0.02), jpeg: jpeg.type, rejected, loadedAtIdle};
        }, renderer);
        // 2c. The options of a fit are fitPadding and fitMaxZoom in initialView, moveTo and fitBounds, and the old names
        // padding and maxZoom warn in the development build and have no effect there (#1147).
        const fitNames = await page.evaluate(async renderer => {
            const t = window.t, small = [[-74.0101, 40.7101], [-74.01, 40.71]];
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const m = t.host._map, before = {center: m.getCenter().toArray(), zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch()};
            const warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const first = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, initialView: {bounds: small, fitMaxZoom: 4}, renderer, attribution: false});
            const initial = Math.round(first.state.get().view.zoom * 100) / 100;
            first.destroy();
            const old = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, initialView: {bounds: small, maxZoom: 4, padding: 10}, renderer, attribution: false});
            const initialOld = old.state.get().view.zoom;
            t.host.moveTo({bounds: small, fitMaxZoom: 5});
            const moved = t.host._map.getZoom();
            t.host.fitBounds(small, {fitMaxZoom: 6});
            const fitted = t.host._map.getZoom();
            t.host.moveTo({bounds: small, maxZoom: 5});
            const movedOld = t.host._map.getZoom();
            t.host.fitBounds(small, {padding: {left: 300}});
            const p = t.host._map.project([-74.01005, 40.71005]), rect = document.getElementById('host').getBoundingClientRect();
            const padded = Math.round(p.x - rect.width / 2);
            await wait(500);
            old.destroy(); el.remove();
            // (The later checks use the same map at the view that it had before.)
            t.host.moveTo(before);
            console.warn = warn;
            return {initial, initialOld, moved, fitted, movedOld, padded, warned: warned.filter(w => w.includes('is not an option of a fit'))};
        }, renderer);
        {
            const F = fitNames, said = (where, name) => F.warned.some(w => w.startsWith(`[map-jr-gl] E1147 ${where}: "${name}"`) && w.includes(`"fit${name[0].toUpperCase() + name.slice(1)}"`));
            check(`[${renderer}] fitMaxZoom limits the fit in initialView, moveTo and fitBounds (#1147)`,
                F.initial === 4 && F.moved === 5 && F.fitted === 6, JSON.stringify(F));
            check(`[${renderer}] padding and maxZoom of initialView, moveTo and fitBounds warn with the new name and have no effect (#1147)`,
                F.initialOld > 4 && F.movedOld > 5 && Math.abs(F.padded) <= 2 && said('initialView', 'maxZoom') && said('initialView', 'padding') && said('moveTo()', 'maxZoom') && said('fitBounds()', 'padding'), JSON.stringify(F));
        }

        // 2c. `fonts` as an array (the removed form) loads no font, and the development build says so once, with the object to write (#2265).
        const fontsArray = await page.evaluate(async renderer => {
            const t = window.t, warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = {version: 8, sources: {}, layers: []}, array = [{family: 'Open Sans', src: '/x.woff2'}];
            const m = t.lib.createMap(el, {style, fonts: array, renderer, attribution: false});
            m.update({style, fonts: array.slice(), renderer, attribution: false});
            m.update({style, fonts: {'Open Sans': '/x.woff2'}, renderer, attribution: false});
            await new Promise(r => setTimeout(r, 500));
            m.destroy(); el.remove();
            console.warn = warn;
            return warned.filter(w => w.includes('E2265'));
        }, renderer);
        check(`[${renderer}] fonts as an array warns once and names the object to write, and an object of font faces does not warn (#2265)`,
            fontsArray.length === 1 && fontsArray[0].startsWith('[map-jr-gl] E2265 fonts: [{"family":"Open Sans"') && fontsArray[0].includes('{"Open Sans": "https://example.com/open-sans.woff2"}'), JSON.stringify(fontsArray));

        // 2d. "view" together with "initialView.bounds": the map starts at "view", and the development build says so once (#1148).
        const viewWins = await page.evaluate(async renderer => {
            const t = window.t, warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = {version: 8, sources: {}, layers: []}, bounds = [[-74.0101, 40.7101], [-74.01, 40.71]];
            const both = t.lib.createMap(el, {style, view: {center: [10, 20], zoom: 3}, initialView: {bounds}, renderer, attribution: false});
            const zoom = both.state.get().view.zoom;
            both.update({style, view: {center: [11, 20], zoom: 3}, initialView: {bounds}, renderer, attribution: false});
            const only = t.lib.createMap(el, {style, initialView: {bounds}, renderer, attribution: false});
            // (The checks of the development build load on demand and run after the call.)
            await new Promise(r => setTimeout(r, 500));
            both.destroy(); only.destroy(); el.remove();
            console.warn = warn;
            return {zoom, warned: warned.filter(w => w.includes('"initialView.bounds"'))};
        }, renderer);
        check(`[${renderer}] view with initialView.bounds does not fit the bounds and warns once that view wins (#1148)`,
            viewWins.zoom === 3 && viewWins.warned.length === 1 && viewWins.warned[0].startsWith('[map-jr-gl] E1148 createMap(): ') && viewWins.warned[0].includes('"view" wins, so the map does not fit'), JSON.stringify(viewWins));

        check(`[${renderer}] a pending toBlob leaves loaded() true for the idle listeners after its own (#1454)`, blob.loadedAtIdle === true, JSON.stringify(blob));
        check(`[${renderer}] toBlob gives the drawn map as an image, and rejects after destroy (#44)`,
            blob.type === 'image/png' && blob.w >= 200 && blob.centre[2] > 200 && blob.centre[0] < 50 && blob.corner[0] > 200 && blob.corner[2] < 50 && blob.jpeg === 'image/jpeg' && /toBlob\(\): the map was removed/.test(blob.rejected), JSON.stringify(blob));

        // 3d. `initialView` takes bounds with fitPadding, and `state.view.bounds` follows moves and a new size (#266).
        const viewBounds = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, initialView: {bounds: [[-10, -5], [10, 5]], fitPadding: 20}, renderer, attribution: false});
            const first = host.state.get().view;
            const changed = () => new Promise(r => { host.state.subscribe(s => s.view.bounds, () => r()); setTimeout(r, 3000); });
            let wait = changed();
            host.moveTo({center: [30, 0], zoom: 3});
            await wait;
            const moved = host.state.get().view.bounds;
            wait = changed();
            el.style.width = '400px';
            await wait;
            const wider = host.state.get().view.bounds;
            host.destroy(); el.remove();
            return {first, moved, wider};
        }, renderer);
        {
            const {first, moved, wider} = viewBounds, [[w, s], [e, n]] = first.bounds ?? [[0, 0], [0, 0]];
            // The box of 20° by 10° fits the width less 40 px of padding: 160 px for 20°, so 200 px show 25°.
            check(`[${renderer}] initialView with bounds and fitPadding fits the box, and state.view.bounds is the visible box`,
                Math.abs(first.center[0]) < 1e-6 && Math.abs(first.center[1]) < 1e-6 && Math.abs(w + 12.5) < 0.01 && Math.abs(e - 12.5) < 0.01 && s < -5 && n > 5, JSON.stringify(first));
            check(`[${renderer}] state.view.bounds follows a move and a new size of the map`,
                !!moved && moved[0][0] < 30 && moved[1][0] > 30 && !!wider && wider[1][0] - wider[0][0] > 1.9 * (moved[1][0] - moved[0][0]), JSON.stringify({moved, wider}));
        }
        // 3d. The roll (#1708): `initialView`, `view` and `moveTo` take `roll`, `state.view` has it, the map turns with it, and roll events fire.
        const rolled = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const events = [];
            const spec = {style: {version: 8, sources: {}, layers: []}, initialView: {center: [0, 0], zoom: 4, roll: 30}, renderer, attribution: false}, host = t.lib.createMap(el, spec);
            for (const type of ['rollstart', 'rollend']) host.listen(type, () => events.push(type));
            await new Promise(r => { host.state.subscribe(s => s.loaded, l => l && r()); setTimeout(r, 5000); });
            const first = host.state.get().view.roll, east = host.project([5, 0]);
            const done = new Promise(r => { host.listen('rollend', () => setTimeout(r, 50)); setTimeout(r, 3000); });
            host.moveTo({roll: -40, duration: 300});
            await done;
            const eased = host.state.get().view.roll, easeEvents = events.join();
            host.update({...spec, view: {center: [0, 0], zoom: 4, roll: 90}});
            await new Promise(r => setTimeout(r, 300));
            const viewed = host.state.get().view.roll, up = host.project([5, 0]);
            host.destroy(); el.remove();
            return {first, east, eased, viewed, up, easeEvents};
        }, renderer);
        // (At a pitch of 0 a roll of 90 puts a place east of the center above it.)
        check(`[${renderer}] initialView, moveTo and view take roll, state.view.roll follows it, and the map turns with it (#1708)`,
            rolled.first === 30 && rolled.east?.y < 75 && rolled.eased === -40 && rolled.viewed === 90 && Math.abs(rolled.up?.x - 100) < 1 && rolled.up?.y < 75 - 50
            && rolled.easeEvents === 'rollstart,rollend', JSON.stringify(rolled));

        // 3d. A source of `extend` gets its features from `data`; an owned view with only some fields that equals a reported view does not move the map (#33).
        const extendData = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const square = {type: 'Feature', properties: {name: 'square'}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false,
                sources: {own: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'own-fill', type: 'fill', source: 'own'}]};
            const host = t.lib.createMap(el, spec);
            await idle(host);
            const before = (await host.queryFeatures({x: 100, y: 75}, {layers: ['own-fill']})).length;
            host.update({...spec, data: {own: {type: 'FeatureCollection', features: [square]}}});
            await new Promise(r => setTimeout(r, 300)); await idle(host);
            const after = (await host.queryFeatures({x: 100, y: 75}, {layers: ['own-fill']})).length;
            let jumps = 0; const jump = host._map.jumpTo; host._map.jumpTo = (...a) => { jumps++; return jump.apply(host._map, a); };
            host._map.jumpTo({center: [-74.0, 40.71], zoom: 13.5}); jumps = 0;
            await new Promise(r => setTimeout(r, 200));
            const v = host.state.get().view;
            host.update({...spec, data: {own: {type: 'FeatureCollection', features: [square]}}, view: {center: v.center, zoom: v.zoom}});
            host.destroy(); el.remove();
            return {before, after, jumps};
        }, renderer);
        check(`[${renderer}] extend.sources gets features from data, and a partial owned view that the map reported is not applied again`,
            extendData.before === 0 && extendData.after === 1 && extendData.jumps === 0, JSON.stringify(extendData));

        // 3d. A worker renderer keeps drawing while the page sets 10,000 points in each frame for 1 s (#856): at least 5 frames,
        // and at most one update of the source on its way to the engine at a time. Without the fix, each update went to the
        // engine worker at once and filled its queue with copies of the data, so that the engine drew no frame until the
        // updates stopped. The page counts the `geojson` messages that it sends to the engine worker and the `geojsonDone`
        // answers. The number on the way does not depend on the speed of the machine: on 2026-12-11 on an M-series Mac
        // without the fix, it rose to 23 to 46 in Firefox and to 3 in Chromium, where the map drew about one frame for each
        // update and a check of time saw no fault. With the fix it is 1. (Until 2026-12-11 the check failed on a stretch of
        // more than 400 ms without a frame. A Firefox runner of CI, whose page ran only 30 frames in that second, drew 9 to
        // 16 frames with stretches of 473 to 775 ms with the fix, #4229.) The newest data that a query sees during the second
        // is not checked: it was as high without the fix.
        const streamName = `[${renderer}] 10,000 points set in each frame for 1 s: the map draws new data during that second (#856)`;
        if (renderer === 'worker' && !await workerRenders(page)) skip(streamName, noWorkerRender);
        else if (renderer === 'worker') {
            const stream = await page.evaluate(async renderer => {
                const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:900px;height:600px'}));
                const points = v => ({type: 'FeatureCollection', features: Array.from({length: 10000}, (_, i) => ({type: 'Feature', properties: {v}, geometry: {type: 'Point', coordinates: [-74.0065 + (i % 100 - 50) * 0.0002, 40.7085 + ((i / 100 | 0) - 50) * 0.0002]}}))});
                const pre = Array.from({length: 70}, (_, i) => points(i));
                const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false,
                    sources: {v: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'v-dots', type: 'circle', source: 'v', paint: {'circle-radius': 3}}]};
                // (The page of /bench gives each worker its own `postMessage`: the counter wraps it. The map starts its engine
                // worker after an `await`, so the wrapper stays until the map is idle.)
                let sent = 0, done = 0, most = 0;
                const Real = window.Worker;
                window.Worker = function (...a) {
                    const w = new Real(...a), post = w.postMessage.bind(w);
                    w.addEventListener('message', e => { if (e.data?.type === 'geojsonDone') done++; });
                    w.postMessage = (m, ...rest) => { if (m?.type === 'geojson') most = Math.max(most, ++sent - done); return post(m, ...rest); };
                    return w;
                };
                let host;
                try { host = t.lib.createMap(el, spec); await t.idle(host); } finally { window.Worker = Real; }
                host.update({...spec, data: {v: pre[0]}});
                await t.idle(host);
                let frames = 0, newest = 0, asking = false, updates = 0, last = 0, gap = 0;
                const start = performance.now(), off = host.listen('render', () => { const now = performance.now() - start; if (now < 1000) { frames++; gap = Math.max(gap, now - last); last = now; } });
                for (let i = 1; performance.now() - start < 1000; i++, updates++) {
                    host.update({...spec, data: {v: pre[i % pre.length]}});
                    if (!asking) { asking = true; host.queryFeatures({x: 450, y: 300}, {layers: ['v-dots']}).then(f => { if (performance.now() - start < 1000) newest = Math.max(newest, ...f.map(x => x.properties.v)); asking = false; }, () => {}); }
                    await new Promise(r => requestAnimationFrame(r));
                }
                gap = Math.round(Math.max(gap, 1000 - last));
                const used = host.state.get().renderer;
                off(); host.destroy(); el.remove();
                t.gpuDone();
                return {frames, updates, gap, newest, used, sent, most};
            }, renderer);
            if (stream.used !== 'worker') skip(streamName, 'the map fell back to the main thread');
            else check(streamName, stream.frames >= 5 && stream.sent > 1 && stream.most === 1, JSON.stringify(stream));
        }

        // 3d. setFeatureState and removeFeatureState of the host: queryFeatures reads the state, the fill draws it, and a new style keeps it (#485).
        const featureState = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const square = {type: 'Feature', id: 7, properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}};
            const base = () => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]});
            const spec = {style: base(), initialView: {center: [0, 0], zoom: 5}, renderer, attribution: false,
                sources: {own: {type: 'geojson', data: {type: 'FeatureCollection', features: [square]}}}, layers: [{id: 'own-fill', type: 'fill', source: 'own', paint: {'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#f00', '#00f']}}]};
            const host = t.lib.createMap(el, spec);
            const red = async () => { const b = await host.toBlob(), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), {width: 1, height: 1})).getContext('2d'), i = await createImageBitmap(b); c.drawImage(i, i.width / 2, i.height / 2, 1, 1, 0, 0, 1, 1); const [r, , bl] = c.getImageData(0, 0, 1, 1).data; return r > 200 && bl < 50 ? 'red' : bl > 200 && r < 50 ? 'blue' : `${r},${bl}`; };
            const read = async () => (await host.queryFeatures({x: 100, y: 75}, {layers: ['own-fill']}))[0]?.state;
            const settle = async () => { await new Promise(r => setTimeout(r, 300)); await idle(host); };
            await idle(host);
            host.setFeatureState({source: 'own', id: 7}, {on: true, n: 1});
            await settle();
            const set = {state: await read(), colour: await red()};
            host.update({...spec, style: base()});
            await settle();
            const restyled = {state: await read(), colour: await red()};
            host.removeFeatureState({source: 'own', id: 7}, 'on');
            await settle();
            const removed = {state: await read(), colour: await red()};
            host.destroy(); el.remove();
            let after = 'none'; try { host.setFeatureState({source: 'own', id: 7}, {on: true}); } catch (e) { after = e.message; }
            return {set, restyled, removed, after};
        }, renderer);
        check(`[${renderer}] setFeatureState of the host: queryFeatures reads the state, the fill draws it, and a new style keeps it`,
            featureState.set.state?.on === true && featureState.set.colour === 'red' && featureState.restyled.state?.on === true && featureState.restyled.colour === 'red'
            && featureState.removed.state?.on === undefined && featureState.removed.state?.n === 1 && featureState.removed.colour === 'blue' && featureState.after === 'none', JSON.stringify(featureState));

        // 3d. The animations of the description (#1870): `animations` changes a color with no tile request or rebuild, a
        // point of a `live` source glides between two positions of `data`, the camera of `follow` keeps it at the center
        // while the map stays idle, and `moveTo` ends the follow and calls `onFollowEnd`.
        const animations = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 300 && done(), 50); setTimeout(done, 8000); });
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const at = lng => ({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [lng, 0]}}]});
            let ended = 0;
            const desc = {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                sources: {live: {type: 'geojson', live: {glide: 3000}}}, data: {dot: {type: 'Point', coordinates: [0, 0]}, live: {type: 'FeatureCollection', features: []}},
                layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 12, 'circle-color': '#f00'}}, {id: 'live', type: 'circle', source: 'live', paint: {'circle-radius': 6, 'circle-color': '#0c0'}}],
                onFollowEnd: () => { ended++; }};
            const host = t.lib.createMap(el, desc);
            // The pixels of the canvas: the color at the center, and the columns of the middle row that are green.
            const pixels = async () => {
                const b = await host.toBlob(), i = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                const row = c.getImageData(0, i.height >> 1, i.width, 1).data, k = i.width / 200, green = [];
                for (let x = 0; x < i.width; x++) if (row[x * 4 + 1] > 150 && row[x * 4] < 100) green.push(x / k);
                const m = (i.width >> 1) * 4;
                return {centre: [row[m], row[m + 1], row[m + 2]], x: green.length ? +((green[0] + green[green.length - 1]) / 2).toFixed(1) : null};
            };
            await idle(host);
            const tiles = [];
            host._map._tileReport(true);
            host._map.on('tile', e => { if (e.kind !== 'frame') tiles.push(e.step); });
            const before = (await pixels()).centre;
            const looping = {...desc, animations: [{layer: 'dot', paint: {'circle-color': ['#f00', '#00f']}, duration: 600, repeat: false}]};
            host.update(looping);
            await wait(900);
            const after = (await pixels()).centre;
            host._map._tileReport(false);
            // A glide of 3 s from 8° west to 8° east, at zoom 2 about 46 px each way from the center. (A new id appears at once.)
            host.update({...looping, data: {...desc.data, live: at(-8)}});
            await wait(300);
            const start = (await pixels()).x;
            host.update({...looping, data: {...desc.data, live: at(8)}});
            await wait(1000);
            const mid1 = (await pixels()).x;
            await wait(800);
            const mid2 = (await pixels()).x;
            await wait(1600);
            const end = (await pixels()).x;
            // The camera follows the point back to the west: the center moves with the point, the map stays idle, so that
            // `toBlob` does not wait for the end of the glide, and the point ends at the center.
            const following = {...looping, follow: {source: 'live', id: 1}, data: {...desc.data, live: at(-8)}};
            host.update(following);
            await wait(700);
            const lng1 = host.state.get().view.center[0];
            await wait(600);
            const lng2 = host.state.get().view.center[0], idleWhile = host.state.get().idle;
            await host.toBlob();
            // (The image does not wait for the end of the glide: the camera is still on its way.)
            const shot = host.state.get().view.center[0];
            await wait(2200);
            const follow = (await pixels()).x, lng3 = host.state.get().view.center[0], endedBefore = ended;
            host.moveTo({center: [20, 0]});
            await wait(300);
            host.update({...following}); // (the same `follow`: the map does not follow again)
            await wait(300);
            const lng4 = host.state.get().view.center[0];
            host.destroy(); el.remove();
            return {before, after, tiles, start, mid1, mid2, end, lng1, lng2, idleWhile, shot, follow, lng3, endedBefore, ended, lng4};
        }, renderer);
        const a = animations;
        check(`[${renderer}] animations, a live source and follow: a paint loop changes the color with no tile work, a live point glides, the camera follows it while the map is idle, and moveTo ends the follow (#1870)`,
            a.before[0] > 200 && a.before[2] < 50 && a.after[2] > 200 && a.after[0] < 50 && a.tiles.length === 0
            && Math.abs(a.start - 54) < 4 && Math.abs(a.end - 146) < 4 && a.mid1 > a.start + 10 && a.mid2 > a.mid1 + 10 && a.end > a.mid2 + 10
            && a.lng1 < 7 && a.lng1 > -7 && a.lng2 < a.lng1 - 1 && a.lng2 > -7.5 && a.idleWhile && a.shot > -7 && Math.abs(a.lng3 + 8) < 0.01 && Math.abs(a.follow - 100) < 2
            && a.endedBefore === 0 && a.ended === 1 && Math.abs(a.lng4 - 20) < 0.01, JSON.stringify(a));
        // The paint property line-dash-offset of this library (#4362), in line widths: a dashed line (width 8, dasharray
        // [2, 2], a period of 32 px) moves its dashes toward the end of the line with no tile work, a transition moves them
        // through the values between, and a loop of `animations` moves them. The compat entry draws it too (#4362, the owner's
        // decision of 2026-12-12): it moves the dashes by the same distance and reports no error.
        const dashOffset = await (async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            // The dark pixels of the middle row of the map, 300 × 60 CSS pixels at the top left of the page.
            const row = async p => { const png = PNG.sync.read(await p.screenshot({clip: {x: 0, y: 30, width: 300, height: 1}})); return Array.from({length: png.width}, (_, x) => png.data[x * 4] < 128 ? 1 : 0); };
            // How far the dashes of `b` are from those of `a`, in pixels toward the end of the line (0 to 31).
            const shift = (a, b) => { let best = -1, at = null; for (let s = 0; s < 32; s++) { let n = 0; for (let x = 40; x < 260; x++) n += a[x] === b[x + s] ? 1 : 0; if (n > best) { best = n; at = s; } } return at; };
            const line = {type: 'LineString', coordinates: [[-40, 0], [40, 0]]}, paint = {'line-color': '#000', 'line-width': 8, 'line-dasharray': [2, 2]};
            const p = await browser.newPage({viewport: {width: 400, height: 300}});
            const out = {};
            try {
                await p.goto(`${origin}/bench`);
                await p.evaluate(async ([renderer, line, paint]) => {
                    const lib = await import('/dist/map-jr-gl.dev.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:60px;z-index:99999'}));
                    window.layer = own => ({id: 'dash', type: 'line', source: 'line', paint: {...paint, ...own}});
                    window.spec = {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                        data: {line}, layers: [window.layer({'line-dash-offset': 0})]};
                    window.warnings = [];
                    const warn = console.warn; console.warn = (...a) => { window.warnings.push(a.join(' ')); warn(...a); };
                    const host = window.host = lib.createMap(el, window.spec);
                    // (Idle for 300 ms: the tiles of the line have all loaded.)
                    await new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 300 && done(), 50); setTimeout(done, 8000); });
                    window.tiles = [];
                    host._map._tileReport(true);
                    host._map.on('tile', e => { if (e.kind !== 'frame') window.tiles.push(e.step); });
                }, [renderer, line, paint]);
                const set = (own, more = {}) => p.evaluate(([own, more]) => window.host.update({...window.spec, ...more, layers: [window.layer(own)]}), [own, more]);
                const a = await row(p);
                out.dashes = a.filter(Boolean).length;
                await set({'line-dash-offset': 1, 'line-dash-offset-transition': {duration: 0}});
                await wait(400);
                out.jump = shift(a, await row(p));
                await set({'line-dash-offset': 3, 'line-dash-offset-transition': {duration: 2400}});
                await wait(800); out.mid1 = shift(a, await row(p));
                await wait(800); out.mid2 = shift(a, await row(p));
                await wait(1600); out.end = shift(a, await row(p));
                await set({}, {animations: [{layer: 'dash', paint: {'line-dash-offset': [0, 4]}, duration: 1000}]});
                await wait(300); const l1 = shift(a, await row(p));
                await wait(250); out.loop = [l1, shift(a, await row(p))];
                Object.assign(out, await p.evaluate(() => ({tiles: window.tiles, warnings: window.warnings.filter(w => /dash-offset/.test(w))})));
                // The compat entry, from a style with line-dash-offset after a style without it.
                await p.goto(`${origin}/bench`);
                await p.evaluate(async ([renderer, line, paint]) => {
                    const m = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:60px;z-index:99999'}));
                    window.style = own => ({version: 8, sources: {line: {type: 'geojson', data: line}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'dash', type: 'line', source: 'line', paint: {...paint, ...own}}]});
                    const map = window.map = new m.Map({container: el, style: window.style({}), center: [0, 0], zoom: 2, attributionControl: false, renderer});
                    window.errs = [];
                    map.on('error', e => window.errs.push(String(e.error?.message ?? e.error)));
                    await new Promise(r => { map.once('idle', r); setTimeout(r, 8000); });
                }, [renderer, line, paint]);
                await wait(300);
                const c = await row(p);
                await p.evaluate(() => new Promise(r => { window.map.setStyle(window.style({'line-dash-offset': 1})); setTimeout(() => { window.map.once('idle', r); setTimeout(r, 5000); }, 300); }));
                await wait(300);
                out.compat = shift(c, await row(p));
                out.compatErrors = await p.evaluate(() => window.errs.filter(e => /line-dash-offset/.test(e)).length);
            } catch (e) { out.error = String(e); }
            await p.close();
            return out;
        })();
        const d = dashOffset;
        check(`[${renderer}] line-dash-offset moves the dashes toward the end of the line with no tile work, a transition moves them smoothly, animations loops them, and the compat entry moves them the same way with no error (#4362)`,
            d.dashes > 80 && d.jump === 8 && d.mid1 > 8 && d.mid1 < d.mid2 && d.mid2 < 24 && d.end === 24 && d.loop?.[0] !== d.loop?.[1] && d.tiles?.length === 0 && d.warnings?.length === 0
            && d.compat === 8 && d.compatErrors === 0, JSON.stringify(d));
        // With a style of vector tiles and labels, a map that follows a live point fed once a second, with a loop, stays
        // idle once loaded: the moves of the follow, the placement of labels and the new positions do not clear `idle` (#1870).
        const followIdle = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px'}));
            const FROM = [-74.0063, 40.7041], TO = [-74.0008, 40.7077];
            let step = 0;
            const located = () => { const k = step++ / 20; return {type: 'Feature', id: 'me', properties: {}, geometry: {type: 'Point', coordinates: [FROM[0] + (TO[0] - FROM[0]) * k, FROM[1] + (TO[1] - FROM[1]) * k]}}; };
            const host = t.lib.createMap(el, {style: await (await fetch('/style.json')).json(), renderer, attribution: false, initialView: {center: FROM, zoom: 16}, sources: {me: {type: 'geojson', live: {glide: 1000}}},
                layers: [{id: 'me', type: 'circle', source: 'me', paint: {'circle-color': '#2f7fd1'}}], animations: [{layer: 'me', paint: {'circle-radius': [8, 24]}, duration: 1500}],
                data: {me: located()}, follow: {source: 'me', id: 'me'}});
            await t.idle(host);
            const timer = setInterval(() => host.patch({data: {me: located()}}), 1000), samples = [];
            for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 250)); samples.push(host.state.get().idle); }
            clearInterval(timer);
            const moved = host.state.get().view.center[0] - FROM[0];
            host.destroy(); el.remove();
            t.gpuDone();
            return {notIdle: samples.filter(v => !v).length, moved};
        }, renderer);
        check(`[${renderer}] a map that follows a live point with a loop stays idle while new positions come (#1870)`, followIdle.notIdle === 0 && followIdle.moved > 0.0005, JSON.stringify(followIdle));
        // With `extrapolate` (#4363), a point fed once a second with `speed` and `heading` moves on from each position: the
        // camera of `follow`, which is the drawn point at each frame, is within 1 m of the true position of the point at the time
        // of that frame. (Without it, the point is one interval, 5 m, behind.) A wrong `extrapolate`, and a feature with `speed`
        // but no `heading`, warn.
        const extrapolated = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            // A point that drives north at 5 m/s from 40° N. (M: meters per degree of latitude on the sphere of Web Mercator.)
            const LNG = 10, LAT = 40, SPEED = 5, M = 40075016.686 / 360, warned = [], warn = console.warn;
            let T0 = 0;
            const truth = now => LAT + SPEED * (now - T0) / 1000 / M;
            const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 0}, geometry: {type: 'Point', coordinates: [LNG, truth(performance.now())]}});
            console.warn = (...a) => { warned.push(String(a[0])); warn(...a); };
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [LNG, LAT], zoom: 18},
                sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}, wrong: {type: 'geojson', live: {extrapolate: -1}}, half: {type: 'geojson', live: {extrapolate: 1000}}},
                layers: [{id: 'car', type: 'circle', source: 'car', paint: {'circle-radius': 8, 'circle-color': '#0c0'}}],
                data: {car: {type: 'FeatureCollection', features: []}, wrong: {type: 'FeatureCollection', features: []}, half: {type: 'Feature', id: 1, properties: {speed: 3}, geometry: {type: 'Point', coordinates: [0, 0]}}}, follow: {source: 'car', id: 'car'}});
            await t.idle(host);
            T0 = performance.now();
            host.patch({data: {car: located()}});
            const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), errors = [];
            // (The error is measured at the time of the frame that the engine reports, not when the report reaches the page. That time
            // is by the clock of the system, which the page and a worker share: `Date.now()` minus `performance.now()` turns it into the
            // time of the page, #4492.)
            const off = host.state.subscribe(s => s.view.center, c => { const at = host._map.cameraAt - Date.now() + performance.now(); if (at - T0 > 1000) errors.push(Math.hypot((c[1] - truth(at)) * M, (c[0] - LNG) * M * Math.cos(LAT * Math.PI / 180))); });
            await new Promise(r => setTimeout(r, 4500));
            // The dot is at the center of the canvas.
            const b = await host.toBlob(), i = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
            c.drawImage(i, 0, 0);
            const centre = [...c.getImageData(i.width >> 1, i.height >> 1, 1, 1).data].slice(0, 3);
            await new Promise(r => setTimeout(r, 1500));
            clearInterval(timer); off(); console.warn = warn;
            host.destroy(); el.remove();
            return {frames: errors.length, most: +Math.max(...errors).toFixed(2), centre, wrong: warned.some(w => w.includes('E4363') && w.includes('"wrong"')), half: warned.some(w => w.includes('E14363') && w.includes('"half"')), car: warned.some(w => w.includes('"car"'))};
        }, renderer);
        check(`[${renderer}] a live point fed at 1 Hz with speed, heading and extrapolate is within 1 m of its true position at each frame, follow keeps it at the center, and a wrong extrapolate or a speed without heading warns (#4363)`,
            extrapolated.frames > 30 && extrapolated.most < 1 && extrapolated.centre[1] > 150 && extrapolated.centre[0] < 100 && extrapolated.wrong && extrapolated.half && !extrapolated.car, JSON.stringify(extrapolated));
        // `follow` with the options of `moveTo` (#4586): a follow with `duration` that starts about 200 km from a point that
        // drives east at 250 m/s eases to it with no jump: no step of the reported center is longer than a quarter of the way,
        // and the camera holds the point (within 50 m of its true place) from the end of the duration, at the zoom that the
        // follow gives. The follow goes on after the move, so `onFollowEnd` is not called. A follow with `fly` of a point at rest
        // flies to it with no jump, also when the engine is in a worker and draws a frame between two commands.
        const followMove = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const LNG = 10, LAT = 40, SPEED = 250, DURATION = 2000, K = 360 / 40075016.686, M = 1 / K, cos = Math.cos(LAT * Math.PI / 180);
            let T0 = performance.now(), ended = 0;
            const truth = now => LNG + SPEED * (now - T0) / 1000 * K / cos;
            const located = () => ({type: 'Feature', id: 'jet', properties: {speed: SPEED, heading: 90}, geometry: {type: 'Point', coordinates: [truth(performance.now()), LAT]}});
            const desc = {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [LNG - 2.4, LAT], zoom: 7},
                sources: {jet: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}}, data: {jet: located()},
                layers: [{id: 'jet', type: 'circle', source: 'jet', paint: {'circle-radius': 8, 'circle-color': '#0c0'}}], onFollowEnd: () => ended++};
            const host = t.lib.createMap(el, desc);
            await t.idle(host);
            const timer = setInterval(() => host.patch({data: {jet: located()}}), 1000), seen = [];
            // (The time of each report is the time of its frame, by the clock that the page and a worker share; #4492.)
            const off = host.state.subscribe(s => s.view, v => seen.push({at: host._map.cameraAt - Date.now() + performance.now(), c: v.center, zoom: v.zoom}));
            // (The first step is from the view before the follow.)
            const T1 = performance.now();
            seen.push({at: T1, c: host.state.get().view.center, zoom: 7});
            host.patch({follow: {source: 'jet', id: 'jet', duration: DURATION, zoom: 8}});
            await new Promise(r => setTimeout(r, DURATION + 1500));
            clearInterval(timer); off();
            host.destroy();
            // A follow with `fly` of a point at rest, on a new map that has not followed before, flies to it with no jump.
            const spot = {...located(), properties: {}}, other = t.lib.createMap(el, {...desc, data: {jet: spot}});
            await t.idle(other);
            await new Promise(r => setTimeout(r, 1000));
            const still = other.state.get().view.center, rest = [], fly = other.state.subscribe(s => s.view.center, c => rest.push(c));
            other.patch({follow: {source: 'jet', id: 'jet', fly: true}});
            await new Promise(r => setTimeout(r, 4000));
            fly();
            other.destroy(); el.remove();
            const km = (a, b) => Math.hypot((a[0] - b[0]) * cos, a[1] - b[1]) * M / 1000;
            const flown = {way: +km(still, spot.geometry.coordinates).toFixed(1), longest: +Math.max(...rest.map((c, i) => km(c, i ? rest[i - 1] : still))).toFixed(1), end: rest.length && +(km(rest.at(-1), spot.geometry.coordinates) * 1000).toFixed(1)};
            const moving = seen.filter(s => s.at >= T1 && s.at < T1 + DURATION - 50), after = seen.filter(s => s.at > T1 + DURATION + 100);
            const steps = moving.slice(1).map((s, i) => km(s.c, moving[i].c));
            return {start: +km([LNG - 2.4, LAT], [truth(T1), LAT]).toFixed(1), frames: moving.length, longest: +Math.max(...steps).toFixed(1),
                held: after.length, most: +Math.max(...after.map(s => km(s.c, [truth(s.at), LAT]) * 1000)).toFixed(1), zoom: after.at(-1)?.zoom, ended, flown};
        }, renderer);
        check(`[${renderer}] follow with duration and zoom eases from 200 km to a moving point with no jump and then holds it at that zoom (#4586)`,
            followMove.start > 190 && followMove.frames >= 5 && followMove.longest < followMove.start / 4 && followMove.held >= 5 && followMove.most < 50 && Math.abs(followMove.zoom - 8) < 1e-6 && followMove.ended === 0
            && followMove.flown.way > 190 && followMove.flown.longest < followMove.flown.way / 4 && followMove.flown.end < 50, JSON.stringify(followMove));
        // A follow with `duration` of a point that has no data yet starts a move with no place to aim at. When the point comes
        // into the data during the move, the camera does not jump by the part of the way that the move has made, and it holds
        // the point at the end (#4586). Each frame puts the camera where the time of the frame puts it, as MapLibre GL JS does,
        // so a late frame makes a longer step: the check measures the speed of each step (km per ms between the times of the
        // two frames, at least 16 ms) and not its length. The move is at most about 0.45 km/ms fast. Without the fix the
        // step at the arrival of the point is about 140 km long, which is more than 1 km/ms for frames up to about 200 ms
        // apart. The frame after that arrival is the slowest of the move: 40 to 90 ms on a loaded machine (#4628).
        const followLate = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const empty = {type: 'FeatureCollection', features: []}, cos = Math.cos(40 * Math.PI / 180), km = (a, b) => Math.hypot((a[0] - b[0]) * cos, a[1] - b[1]) * 111.19;
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [7.6, 40], zoom: 7},
                sources: {late: {type: 'geojson', live: {glide: 0}}}, data: {late: empty}, layers: [{id: 'late', type: 'circle', source: 'late'}]});
            await t.idle(host);
            // (The time of each report is the time of its frame, by the clock that the page and a worker share; #4492.)
            const at = () => host._map.cameraAt - Date.now() + performance.now();
            const seen = [{c: host.state.get().view.center, at: at()}], off = host.state.subscribe(s => s.view.center, c => seen.push({c, at: at()}));
            host.patch({follow: {source: 'late', id: 'late', duration: 2000, zoom: 8}});
            await new Promise(r => setTimeout(r, 800));
            host.patch({data: {late: {type: 'FeatureCollection', features: [{type: 'Feature', id: 'late', properties: {}, geometry: {type: 'Point', coordinates: [10, 40]}}]}}});
            await new Promise(r => setTimeout(r, 2700));
            off();
            const end = host.state.get().view.center;
            host.destroy(); el.remove();
            const steps = seen.slice(1).map((s, i) => ({km: km(s.c, seen[i].c), ms: s.at - seen[i].at})), fastest = steps.reduce((a, s) => s.km / Math.max(16, s.ms) > a.km / Math.max(16, a.ms) ? s : a);
            return {fastest: +(fastest.km / Math.max(16, fastest.ms)).toFixed(2), step: {km: +fastest.km.toFixed(1), ms: Math.round(fastest.ms)}, longest: +Math.max(...steps.map(s => s.km)).toFixed(1), end: +(km(end, [10, 40]) * 1000).toFixed(1), frames: seen.length};
        }, renderer);
        check(`[${renderer}] a follow of a point that comes into the data during the move reaches it with no jump (#4586)`,
            followLate.frames > 20 && followLate.fastest < 1 && followLate.end < 50, JSON.stringify(followLate));
        // `padding` is not an option of `follow`: the development build warns that the padding of the description applies (E21147), and
        // not with the text of a fit that names `fitPadding` (#4586).
        const followPadding = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:200px'})), said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); };
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [0, 0], zoom: 3},
                sources: {p: {type: 'geojson', live: {glide: 0}}}, data: {p: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [1, 1]}}}, layers: [{id: 'p', type: 'circle', source: 'p'}]});
            await t.idle(host);
            host.patch({follow: {source: 'p', id: 1, duration: 200, padding: 20}});
            await new Promise(r => setTimeout(r, 500));
            console.warn = warn;
            host.destroy(); el.remove();
            return said.filter(m => m.includes('"padding"'));
        }, renderer);
        check(`[${renderer}] follow with padding warns that padding is not an option of follow and does not name fitPadding (#4586)`,
            followPadding.length === 1 && followPadding[0].includes('E21147') && followPadding[0].includes('not an option of follow') && !followPadding[0].includes('fitPadding'), JSON.stringify(followPadding));
        // While the camera follows a live point, a scaled icon moves with the map by fractions of a pixel, as in an ease. Before,
        // the frames of a follow were drawn as at rest: the icon stood at whole pixels, so it stepped against the map in every
        // frame (#4565). The check reads the x of the icon in images of the follow: at whole pixels, its fraction is the same in
        // each. When the point has stopped, a frame at rest puts the icon at whole pixels again, as before the follow.
        const followGlide = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const LNG = 10, LAT = 40, SPEED = 2, K = 360 / 40075016.686 / Math.cos(LAT * Math.PI / 180);
            let T0 = 0;
            const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 90}, geometry: {type: 'Point', coordinates: [LNG + SPEED * (performance.now() - T0) / 1000 * K, LAT]}});
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [LNG, LAT], zoom: 19},
                sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 1000}}}, images: {red: '<svg viewBox="0 0 12 12"><rect width="12" height="12" fill="#f00"/></svg>'},
                data: {car: {type: 'Feature', id: 'car', properties: {}, geometry: {type: 'Point', coordinates: [LNG, LAT]}}, pin: {type: 'Point', coordinates: [LNG - 0.00005, LAT + 0.00005]}},
                layers: [{id: 'pin', type: 'symbol', source: 'pin', layout: {'icon-image': 'red', 'icon-size': 1.3, 'icon-allow-overlap': true}}],
                follow: {source: 'car', id: 'car'}});
            await t.idle(host);
            // (The x of the red icon in an image of the map: the mean of the x of its pixels, weighted by how red each is.)
            const iconX = async () => {
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                const d = c.getImageData(0, 0, i.width, i.height).data;
                let sx = 0, sw = 0;
                for (let k = 0; k < d.length; k += 4) { const w = (255 - d[k + 1]) / 255; sx += (k / 4 % i.width) * w; sw += w; }
                return sx / sw;
            };
            const fraction = x => (x - Math.floor(x)).toFixed(2), still = fraction(await iconX());
            T0 = performance.now();
            host.patch({data: {car: located()}});
            const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), xs = [];
            await new Promise(r => setTimeout(r, 1200));
            for (let n = 0; n < 12; n++) { xs.push(await iconX()); await new Promise(r => setTimeout(r, 80)); }
            clearInterval(timer);
            // (The point stops one second after its last position, when `extrapolate` ends.)
            await new Promise(r => setTimeout(r, 2500));
            const rest = fraction(await iconX());
            host.destroy(); el.remove();
            return {moved: +(xs[0] - xs.at(-1)).toFixed(2), fractions: new Set(xs.map(fraction)).size, xs: xs.map(x => +x.toFixed(2)), still, rest};
        }, renderer);
        check(`[${renderer}] a scaled icon moves by fractions of a pixel while the camera follows a live point, and stands at whole pixels when the point stops (#4565)`,
            followGlide.moved > 3 && followGlide.fractions >= 4 && followGlide.rest === followGlide.still, JSON.stringify(followGlide));
        // The time of the frame in the camera report is the same on the page and in a worker when the clocks of the two threads
        // disagree. A step of the system clock between the load of the page and the start of the worker does that, because
        // each thread fixes its `performance.timeOrigin` when it starts: on loaded CI runners the clock of the page was 0.8 s
        // ahead, which the check above read as an error of 4 m (#4492). Here the page's `timeOrigin` is put 800 ms ahead.
        const skewed = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const LNG = 10, LAT = 40, SPEED = 5, M = 40075016.686 / 360, origin = performance.timeOrigin;
            Object.defineProperty(performance, 'timeOrigin', {configurable: true, get: () => origin + 800});
            let T0 = 0;
            const truth = now => LAT + SPEED * (now - T0) / 1000 / M;
            const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 0}, geometry: {type: 'Point', coordinates: [LNG, truth(performance.now())]}});
            try {
                const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [LNG, LAT], zoom: 18},
                    sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}}, layers: [{id: 'car', type: 'circle', source: 'car', paint: {'circle-radius': 8}}],
                    data: {car: {type: 'FeatureCollection', features: []}}, follow: {source: 'car', id: 'car'}});
                await t.idle(host);
                T0 = performance.now();
                host.patch({data: {car: located()}});
                const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), errors = [];
                const off = host.state.subscribe(s => s.view.center, c => { const at = host._map.cameraAt - Date.now() + performance.now(); if (at - T0 > 1000) errors.push(Math.abs(c[1] - truth(at)) * M); });
                await new Promise(r => setTimeout(r, 3500));
                clearInterval(timer); off(); host.destroy();
                return {frames: errors.length, most: +Math.max(...errors).toFixed(2)};
            } catch (e) { return {error: String(e)}; } finally { delete performance.timeOrigin; el.remove(); }
        }, renderer);
        check(`[${renderer}] the camera report gives the time of its frame by the clock that the page and a worker share, so a follow of a live point is within 1 m when their performance.timeOrigin disagree by 0.8 s (#4492)`,
            skewed.frames > 20 && skewed.most < 1, JSON.stringify(skewed));
        // The same point when the messages with the positions are held for 500 ms on their way to the worker: the page stamps
        // each patch with the time it made it, and the engine moves the point on from that time, so a late patch does not make
        // the point lag (#4473). (The main renderer has no worker, so it only shows that the same point stays within 1 m.)
        const lateLive = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const LNG = 10, LAT = 40, SPEED = 5, M = 40075016.686 / 360, W = window.Worker;
            // (Each worker that the map starts holds the messages of live data for 500 ms. A subclass, because the library calls `postMessage` of the worker that `new Worker` gives it.)
            window.Worker = class extends W { constructor(...a) { super(...a); const post = this.postMessage; this.postMessage = (m, ...r) => m?.type === 'live' ? void setTimeout(() => post.call(this, m, ...r), 500) : post.call(this, m, ...r); } };
            let T0 = 0;
            const truth = now => LAT + SPEED * (now - T0) / 1000 / M;
            const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 0}, geometry: {type: 'Point', coordinates: [LNG, truth(performance.now())]}});
            try {
                const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [LNG, LAT], zoom: 18},
                    sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}}, layers: [{id: 'car', type: 'circle', source: 'car', paint: {'circle-radius': 8}}],
                    data: {car: {type: 'FeatureCollection', features: []}}, follow: {source: 'car', id: 'car'}});
                await t.idle(host);
                T0 = performance.now();
                host.patch({data: {car: located()}});
                const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), errors = [];
                const off = host.state.subscribe(s => s.view.center, c => { const now = performance.now(); if (now - T0 > 2000) errors.push(Math.hypot((c[1] - truth(now)) * M, (c[0] - LNG) * M * Math.cos(LAT * Math.PI / 180))); });
                await new Promise(r => setTimeout(r, 5000));
                clearInterval(timer); off(); host.destroy(); el.remove();
                return {frames: errors.length, most: +Math.max(...errors).toFixed(2)};
            } finally { window.Worker = W; }
        }, renderer);
        check(`[${renderer}] a live point whose positions reach the engine 500 ms late is within 1 m of its true position (#4473)`, lateLive.frames > 30 && lateLive.most < 1, JSON.stringify(lateLive));
        // The same point when the engine starts again while the camera follows the point (a lost WebGL context here; a move
        // from the worker to the main thread does the same): the new engine gets the last position with the time that the page
        // made it, so the point is not drawn behind by the age of that position (#4492). The context is lost 0.5 s after the
        // second position, at a time that the check sets. (The main renderer, whose context the page can reach: the watchdog of
        // a worker moves a map at a time that depends on the runner, and a worker that stalled makes the later maps of the page
        // start on the main thread, #4196.)
        if (renderer === 'main') {
            const restarted = await page.evaluate(async () => {
                const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                const LNG = 10, LAT = 40, SPEED = 5, M = 40075016.686 / 360;
                let T0 = performance.now();
                const truth = now => LAT + SPEED * (now - T0) / 1000 / M;
                const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 0}, geometry: {type: 'Point', coordinates: [LNG, truth(performance.now())]}});
                const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer: 'main', attribution: false, initialView: {center: [LNG, LAT], zoom: 18},
                    sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}}, layers: [{id: 'car', type: 'circle', source: 'car', paint: {'circle-radius': 8}}],
                    data: {car: {type: 'FeatureCollection', features: []}}, follow: {source: 'car', id: 'car'}});
                try {
                    await t.idle(host);
                    T0 = performance.now();
                    host.patch({data: {car: located()}});
                    const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), errors = [];
                    let lostAt = null, restoredAt = null;
                    host._map.once('webglcontextrestored', () => { restoredAt = Math.round(performance.now() - T0); });
                    const off = host.state.subscribe(s => s.view.center, c => { const at = host._map.cameraAt - Date.now() + performance.now(); if (lostAt !== null && at - T0 > lostAt) errors.push(Math.abs(c[1] - truth(at)) * M); });
                    await new Promise(r => setTimeout(r, 1500));
                    lostAt = Math.round(performance.now() - T0);
                    host._map.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
                    await new Promise(r => setTimeout(r, 3000));
                    clearInterval(timer); off();
                    return {lostAt, restoredAt, after: errors.length, most: +Math.max(...errors).toFixed(2)};
                } finally { host.destroy(); el.remove(); }
            });
            check(`[${renderer}] a live point that the camera follows is within 1 m of its true position after the engine starts again (#4492)`,
                restarted.restoredAt > restarted.lostAt && restarted.after > 30 && restarted.most < 1, JSON.stringify(restarted));
        }
        // The geolocate control of the main entry draws its dot and its accuracy circle as a live point (#4364), with the
        // position of the browser's geolocation emulation: a click locks on the position at zoom 15, a new position glides
        // in 1 s while the camera follows the dot, a drag ends the lock and the follow, and a click turns tracking off.
        // (A page of its own, with the permission `geolocation`.)
        let geoPage;
        try { geoPage = await browser.newPage({viewport: {width: 900, height: 600}, permissions: ['geolocation'], geolocation: {latitude: 40, longitude: 10, accuracy: 50}}); } catch (e) { skip(`[${renderer}] geolocate() draws a live dot (#4364)`, `no geolocation emulation: ${e.message.split('\n')[0]}`); }
        if (geoPage) try {
            await geoPage.goto(`${origin}/bench`);
            await geoPage.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.dev.js'), {geolocate} = await import('/dist/controls.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99'}));
                const g = window.g = {ended: 0, el};
                g.host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 10}, renderer, attribution: false,
                    controls: [geolocate({trackUserLocation: true, zoom: 15})], onFollowEnd: () => { g.ended++; }});
                await new Promise(r => { const off = g.host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); if (g.host.state.get().idle) r(); });
                // The middle row of the canvas: the columns of the dot (blue) and of the accuracy circle (any color but white).
                g.row = async () => {
                    const i = await createImageBitmap(await g.host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                    c.drawImage(i, 0, 0);
                    const row = c.getImageData(0, i.height >> 1, i.width, 1).data, k = i.width / 600, dot = [], tint = [];
                    for (let x = 0; x < i.width; x++) { const [r, gr, b] = row.slice(x * 4, x * 4 + 3); if (b > 200 && r < 120) dot.push(x / k); if (r < 245) tint.push(x / k); }
                    const mid = a => a.length ? +((a[0] + a[a.length - 1]) / 2).toFixed(1) : null;
                    return {dot: mid(dot), dotWidth: dot.length ? +(dot[dot.length - 1] - dot[0]).toFixed(1) : 0, circle: tint.length ? +((tint[tint.length - 1] - tint[0]) / 2).toFixed(1) : 0};
                };
                g.button = () => el.querySelector('button.map-jr-ctrl-geolocate');
                g.state = () => [...g.button().classList].filter(c => c.startsWith('map-jr-ctrl-geolocate-')).join(' ');
                g.lng = () => g.host.state.get().view.center[0];
                g.glide = async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), out = []; await wait(400); out.push({lng: g.lng(), dot: (await g.row()).dot}); await wait(1300); out.push({lng: g.lng(), dot: (await g.row()).dot}); return {mid: out[0], end: out[1], state: g.state(), ended: g.ended}; };
            }, renderer);
            await geoPage.evaluate(() => g.button().click());
            await geoPage.waitForFunction(() => Math.abs(g.lng() - 10) < 1e-6 && Math.abs(g.host.state.get().view.zoom - 15) < 1e-6 && g.host.state.get().idle, null, {timeout: 10000}).catch(() => {});
            const first = await geoPage.evaluate(async () => ({state: g.state(), ...(await g.row()), elements: document.querySelectorAll('.map-jr-user-location-dot, .map-jr-user-location-accuracy-circle').length}));
            await geoPage.context().setGeolocation({latitude: 40, longitude: 10.002, accuracy: 50});
            const glide = await geoPage.evaluate(() => g.glide());
            // (moveTo ends the lock and the follow of the control; the description has no `follow`, so its onFollowEnd is not called. A click locks again.)
            const moved = await geoPage.evaluate(async () => { g.host.moveTo({center: [10.01, 40]}); await new Promise(r => setTimeout(r, 500)); const out = {state: g.state(), lng: g.lng(), ended: g.ended}; g.button().click(); return out; });
            await geoPage.waitForFunction(() => Math.abs(g.lng() - 10.002) < 1e-6 && g.state() === 'map-jr-ctrl-geolocate-active' && g.host.state.get().idle, null, {timeout: 10000}).catch(() => {});
            // (Inertia carries the drag on a little.)
            await geoPage.mouse.move(300, 200); await geoPage.mouse.down(); await geoPage.mouse.move(250, 200, {steps: 5}); await geoPage.mouse.move(200, 200, {steps: 5}); await geoPage.mouse.up();
            await geoPage.waitForTimeout(800);
            const dragged = await geoPage.evaluate(async () => ({state: g.state(), lng: g.lng(), dot: (await g.row()).dot}));
            await geoPage.context().setGeolocation({latitude: 40, longitude: 10.004, accuracy: 50});
            const after = await geoPage.evaluate(() => g.glide());
            await geoPage.evaluate(() => { g.button().click(); g.button().click(); });
            await geoPage.waitForTimeout(300);
            const off = await geoPage.evaluate(async () => ({state: g.state(), ...(await g.row())}));
            await geoPage.evaluate(() => { g.host.destroy(); g.el.remove(); });
            // 50 m at latitude 40 and zoom 15 is 27.3 px, and 0.002° of longitude at zoom 15 is 93.2 px.
            const radius = 50 / (40075016.686 * Math.cos(40 * Math.PI / 180) / (512 * 2 ** 15)), step = 0.002 / 360 * 512 * 2 ** 15;
            check(`[${renderer}] geolocate() draws the dot and the accuracy circle (50 m in px) in the canvas, the camera follows the dot as it glides, moveTo and a drag end the lock, and onFollowEnd of the description is not called (#4364)`,
                first.state === 'map-jr-ctrl-geolocate-active' && Math.abs(first.dot - 300) < 1.5 && first.dotWidth > 10 && first.dotWidth < 16 && Math.abs(first.circle - radius) < 2 && first.elements === 0
                && glide.mid.lng > 10.0002 && glide.mid.lng < 10.0018 && Math.abs(glide.end.lng - 10.002) < 1e-6 && Math.abs(glide.mid.dot - 300) < 2 && Math.abs(glide.end.dot - 300) < 1.5 && glide.state === 'map-jr-ctrl-geolocate-active'
                && moved.state === 'map-jr-ctrl-geolocate-background' && Math.abs(moved.lng - 10.01) < 1e-6 && moved.ended === 0
                && dragged.state === 'map-jr-ctrl-geolocate-background' && dragged.dot < 280 && dragged.dot > 150 && Math.abs(after.end.lng - dragged.lng) < 1e-9
                && after.mid.dot > dragged.dot + 5 && after.mid.dot < dragged.dot + step - 5 && Math.abs(after.end.dot - dragged.dot - step) < 2 && after.ended === 0
                && off.state === '' && off.dot === null && off.circle === 0,
                JSON.stringify({first, glide, moved, dragged, after, off}));
            // The control and a `follow` of the description take the camera from each other (#4364): the lock calls `onFollowEnd` of
            // the description, a new `follow` ends the lock (the button leaves "active"), and a description that drops its old
            // `follow` does not end the lock.
            const swap = await geoPage.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.dev.js'), {geolocate} = await import('/dist/controls.js'), wait = ms => new Promise(r => setTimeout(r, ms));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99'}));
                const feature = (id, x) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [x, 40]}});
                let ended = 0;
                const describe = (follow, ids) => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 10}, renderer, attribution: false,
                    sources: {pts: {type: 'geojson', live: true, data: {type: 'FeatureCollection', features: ids.map(i => feature(i, 20 + i))}}}, layers: [{id: 'p', type: 'circle', source: 'pts'}],
                    follow, onFollowEnd: () => { ended++; }, controls: [geolocate({trackUserLocation: true, zoom: 15})]});
                const host = lib.createMap(el, describe({source: 'pts', id: 1}, [1, 2]));
                await wait(1500);
                const state = () => [...el.querySelector('button.map-jr-ctrl-geolocate').classList].filter(c => c.startsWith('map-jr-ctrl-geolocate-')).join(' '), out = {};
                el.querySelector('button.map-jr-ctrl-geolocate').click();
                await wait(2500);
                out.locked = {ended, state: state()};
                host.update(describe({source: 'pts', id: 2}, [1, 2]));
                await wait(500);
                out.taken = {ended, state: state()};
                el.querySelector('button.map-jr-ctrl-geolocate').click();
                await wait(2500);
                out.relocked = {ended, state: state()};
                host.update(describe(undefined, [1, 2]));
                await wait(500);
                out.dropped = {ended, state: state()};
                host.destroy(); el.remove();
                return out;
            }, renderer);
            check(`[${renderer}] the lock of geolocate() calls onFollowEnd of a description's follow, a new follow ends the lock, and dropping an old follow keeps it (#4364)`,
                swap.locked.ended === 1 && swap.locked.state === 'map-jr-ctrl-geolocate-active' && swap.taken.ended === 1 && swap.taken.state === 'map-jr-ctrl-geolocate-background'
                && swap.relocked.ended === 2 && swap.relocked.state === 'map-jr-ctrl-geolocate-active' && swap.dropped.ended === 2 && swap.dropped.state === 'map-jr-ctrl-geolocate-active', JSON.stringify(swap));
        } finally { await geoPage.close(); }

        // The points of a live source are in no tile: the queries, `onClick` and `state.hover` test them where they are drawn,
        // with their properties of now (#4358).
        const liveQuery = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:99'}));
            const wait = ms => new Promise(r => setTimeout(r, ms)), clicks = [];
            const point = (id, lng, name) => ({type: 'Feature', id, properties: {name}, geometry: {type: 'Point', coordinates: [lng, 0]}});
            const desc = {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                sources: {live: {type: 'geojson', live: {glide: 0}}}, data: {dot: point('d', 12, 'tiled'), live: {type: 'FeatureCollection', features: [point(1, 0, 'one'), point(2, 8, 'two')]}},
                layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 12}}, {id: 'live', type: 'circle', source: 'live', paint: {'circle-radius': 6}}],
                interactiveLayers: ['live'], onClick: e => clicks.push(e.features.map(f => f.properties.name))};
            const host = t.lib.createMap(el, desc);
            await t.idle(host);
            const names = f => f.map(g => g.properties.name);
            const out = {};
            await wait(300);
            out.hit = names(await host.queryFeatures({x: 100, y: 75}));
            out.miss = names(await host.queryFeatures({x: 100, y: 120}));
            out.layers = names(await host.queryFeatures({layers: ['live', 'dot']}));
            out.filter = names(await host.queryFeatures({layers: ['live'], filter: ['==', ['get', 'name'], 'two']}));
            out.geometry = (await host.queryFeatures({x: 100, y: 75}))[0]?.geometry?.type;
            out.box = names(await host.queryFeatures([{x: 0, y: 0}, {x: 200, y: 150}], {layers: ['live']}));
            // The properties of now: the point 1 has a new name.
            host.update({...desc, data: {...desc.data, live: {type: 'FeatureCollection', features: [point(1, 0, 'renamed'), point(2, 8, 'two')]}}});
            await wait(300);
            out.renamed = names(await host.queryFeatures({x: 100, y: 75}));
            window.liveHost = host; window.liveEl = el; window.liveClicks = clicks;
            return out;
        }, renderer);
        await page.mouse.click(100, 75);
        liveQuery.clicked = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); const c = window.liveClicks; window.liveHost.destroy(); window.liveEl.remove(); return c; });
        check(`[${renderer}] queryFeatures finds the points of a live source with their properties of now (#4358)`,
            JSON.stringify(liveQuery.hit) === '["one"]' && liveQuery.miss.length === 0 && JSON.stringify(liveQuery.layers.slice().sort()) === '["one","tiled","two"]' && JSON.stringify(liveQuery.filter) === '["two"]' && liveQuery.geometry === 'Point' && liveQuery.box.length === 2 && JSON.stringify(liveQuery.renamed) === '["renamed"]' && JSON.stringify(liveQuery.clicked) === '[["renamed"]]', JSON.stringify(liveQuery));
        // With 3D terrain a live point stands on the ground and the terrain in front hides it, as a circle of a tile (#4359):
        // a red tiled circle and a green live one at the same distance from the camera have the same row on the screen. The
        // terrain is 1792 m everywhere ("flat"), or 0 m in the first two columns of the elevation tile east of 0 degrees and
        // 1792 m east of them ("step": the points are 3.6 pixels of that tile east of its corner, and the bearing 90 puts
        // both at the same distance). In "ridge", a ridge of 2816 m in the first two rows of each elevation tile hides both
        // points behind it (without the ridge, they are 10 px below the top of the map).
        const liveGround = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            for (const kind of ['flat', 'step', 'ridge']) {
                const step = kind === 'step', ridge = kind === 'ridge';
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
                g.fillStyle = ridge ? 'rgb(128,0,0)' : 'rgb(135,0,0)'; g.fillRect(0, 0, 256, 256); // 0 m or 1792 m in the terrarium encoding
                if (step) { g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 2, 256); } // 0 m
                if (ridge) { g.fillStyle = 'rgb(139,0,0)'; g.fillRect(0, 0, 256, 2); } // 2816 m
                const pt = d => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: step ? [0.02, -d] : [d, ridge ? 0.006 : 0]}});
                const host = t.lib.createMap(el, {renderer, attribution: false, initialView: {center: [step ? 0.02 : 0, ridge ? -0.03 : 0], zoom: 14, pitch: 60, bearing: step ? 90 : 0},
                    style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                    sources: {tiled: {type: 'geojson'}, live: {type: 'geojson', live: {glide: 0}}}, data: {tiled: pt(-0.002), live: pt(0.002)},
                    layers: [{id: 'tiled', type: 'circle', source: 'tiled', paint: {'circle-radius': 8, 'circle-color': '#f00'}}, {id: 'live', type: 'circle', source: 'live', paint: {'circle-radius': 8, 'circle-color': '#0f0'}}]});
                await t.idle(host).catch(() => {});
                // The mean row of the red pixels and of the green pixels, once both are drawn (or after 5 s; 2 s in "ridge", where neither is).
                let rows;
                for (const end = performance.now() + (ridge ? 2000 : 5000); performance.now() < end; await new Promise(r => setTimeout(r, 100))) {
                    const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                    cx.drawImage(i, 0, 0);
                    const d = cx.getImageData(0, 0, i.width, i.height).data, sum = {r: [0, 0], g: [0, 0]};
                    for (let p = 0; p < d.length; p += 4) {
                        const k = d[p] > 200 && d[p + 1] < 80 && d[p + 2] < 80 ? 'r' : d[p + 1] > 200 && d[p] < 80 && d[p + 2] < 80 ? 'g' : '';
                        if (k) { sum[k][0]++; sum[k][1] += Math.floor(p / 4 / i.width); }
                    }
                    rows = {red: sum.r[0] ? sum.r[1] / sum.r[0] : null, green: sum.g[0] ? sum.g[1] / sum.g[0] : null, height: i.height};
                    if (rows.red !== null && rows.green !== null) break;
                }
                out[kind] = rows;
                host.destroy(); el.remove();
            }
            return out;
        }, renderer);
        check(`[${renderer}] with 3D terrain a live point stands on the ground, as a circle of a tile does (#4359)`,
            ['flat', 'step'].every(k => liveGround[k].red !== null && liveGround[k].green !== null && Math.abs(liveGround[k].red - liveGround[k].green) < 2 * liveGround[k].height / 400)
            && liveGround.ridge.red === null && liveGround.ridge.green === null, JSON.stringify(liveGround));
        // With 3D terrain the trail of a live point lies on the ground, as a line of a tile does (#4451): on terrain of 1792 m,
        // a green trail north to the blue point has about the pixels and the last row of a red tiled line beside it, and it
        // ends under the point.
        const trailGround = await page.evaluate(async renderer => {
            const t = window.t;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(135,0,0)'; g.fillRect(0, 0, 256, 256); // 1792 m in the terrarium encoding
            const pt = lat => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0.002, lat]}});
            const host = t.lib.createMap(el, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 14, pitch: 60},
                style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                sources: {tiled: {type: 'geojson'}, live: {type: 'geojson', live: {glide: 0, trail: {positions: 20}}}},
                data: {tiled: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-0.002, -0.004], [-0.002, 0.002]]}}, live: pt(-0.004)},
                layers: [{id: 'tiled', type: 'line', source: 'tiled', paint: {'line-width': 4, 'line-color': '#f00'}}, {id: 'trail', type: 'line', source: 'live', paint: {'line-width': 4, 'line-color': '#0f0'}},
                    {id: 'dot', type: 'circle', source: 'live', paint: {'circle-radius': 5, 'circle-color': '#00f'}}]});
            await t.idle(host).catch(() => {});
            for (let k = 1; k <= 6; k++) { host.patch({data: {live: pt(-0.004 + k * 0.001)}}); await new Promise(r => setTimeout(r, 100)); }
            await t.idle(host).catch(() => {});
            // The count and the first and last rows of the red, green and blue pixels, once the trail is drawn (or after 5 s).
            let rows;
            for (const end = performance.now() + 5000; performance.now() < end; await new Promise(r => setTimeout(r, 100))) {
                const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                cx.drawImage(i, 0, 0);
                const d = cx.getImageData(0, 0, i.width, i.height).data, sum = {r: [0, 1e9, -1], g: [0, 1e9, -1], b: [0, 1e9, -1]};
                for (let p = 0; p < d.length; p += 4) {
                    const k = d[p] > 200 && d[p + 1] < 80 && d[p + 2] < 80 ? 'r' : d[p + 1] > 200 && d[p] < 80 && d[p + 2] < 80 ? 'g' : d[p + 2] > 200 && d[p] < 80 && d[p + 1] < 80 ? 'b' : '';
                    if (k) { const y = Math.floor(p / 4 / i.width) * 400 / i.height; sum[k][0]++; sum[k][1] = Math.min(sum[k][1], y); sum[k][2] = Math.max(sum[k][2], y); }
                }
                rows = {red: sum.r, green: sum.g, blue: sum.b, k: i.height / 400};
                if (sum.g[0] && sum.r[0] && sum.b[0]) break;
            }
            host.destroy(); el.remove();
            return rows;
        }, renderer);
        check(`[${renderer}] with 3D terrain the trail of a live point is drawn on the ground up to the point, as a line of a tile is (#4451)`,
            trailGround.green[0] > trailGround.red[0] * 0.8 && Math.abs(trailGround.green[2] - trailGround.red[2]) <= 2 && trailGround.green[1] >= trailGround.blue[1] && trailGround.green[1] <= trailGround.blue[2] + 2,
            JSON.stringify(trailGround));
        // A live source with `heightMode: 'absolute'` draws its trail at the third coordinate of each position (#4694): at pitch
        // 60, a red trail at 400 m and a green trail with the same positions in a source without heightMode start at the
        // same latitude, and the rows of the red one are far above those of the green one, from the past positions of the
        // member `trail` to the last position.
        const trailHeight = await page.evaluate(async renderer => {
            const t = window.t;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const pt = (lng, lat, past) => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [lng, lat, 400]}, ...past && {trail: [[lng, -0.006, 400], [lng, -0.005, 400]]}});
            const host = t.lib.createMap(el, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 14, pitch: 60},
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                sources: {flat: {type: 'geojson', live: {glide: 0, trail: {positions: 20}}}, high: {type: 'geojson', heightMode: 'absolute', live: {glide: 0, trail: {positions: 20}}}},
                data: {flat: pt(-0.002, -0.004, true), high: pt(0.002, -0.004, true)},
                layers: [{id: 'flat', type: 'line', source: 'flat', paint: {'line-width': 4, 'line-color': '#0f0'}}, {id: 'high', type: 'line', source: 'high', paint: {'line-width': 4, 'line-color': '#f00'}}]});
            await t.idle(host).catch(() => {});
            for (let k = 1; k <= 4; k++) { host.patch({data: {flat: pt(-0.002, -0.004 + k * 0.001), high: pt(0.002, -0.004 + k * 0.001)}}); await new Promise(r => setTimeout(r, 100)); }
            await t.idle(host).catch(() => {});
            let rows;
            for (const end = performance.now() + 5000; performance.now() < end; await new Promise(r => setTimeout(r, 100))) {
                const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                cx.drawImage(i, 0, 0);
                const d = cx.getImageData(0, 0, i.width, i.height).data, sum = {r: [0, 1e9, -1], g: [0, 1e9, -1]};
                for (let p = 0; p < d.length; p += 4) {
                    const k = d[p] > 200 && d[p + 1] < 80 && d[p + 2] < 80 ? 'r' : d[p + 1] > 200 && d[p] < 80 && d[p + 2] < 80 ? 'g' : '';
                    if (k) { const y = Math.floor(p / 4 / i.width) * 400 / i.height; sum[k][0]++; sum[k][1] = Math.min(sum[k][1], y); sum[k][2] = Math.max(sum[k][2], y); }
                }
                rows = {red: sum.r, green: sum.g};
                if (sum.g[0] && sum.r[0]) break;
            }
            host.destroy(); el.remove();
            return rows;
        }, renderer);
        check(`[${renderer}] a live source with heightMode draws its trail at the third coordinate of its positions (#4694)`,
            trailHeight.red[0] > 0 && trailHeight.green[0] > 0 && trailHeight.green[2] - trailHeight.red[2] > 30 && trailHeight.green[1] - trailHeight.red[1] > 30,
            JSON.stringify(trailHeight));
        // With line-translate larger than a quarter of a tile, the trail is drawn where the translated line reaches (#4496): a green trail
        // and a red tiled line, both moved 250 px west across the border of the ground tiles (at longitude 0), have about the same pixels. The trail starts
        // about 140 px east of the border, beyond the quarter of a tile (128 px) that a trail is draped past its points.
        const trailMoved = await page.evaluate(async renderer => {
            const t = window.t;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(135,0,0)'; g.fillRect(0, 0, 256, 256);
            const pt = lat => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0.006, lat]}});
            const host = t.lib.createMap(el, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 14, pitch: 60},
                style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                sources: {tiled: {type: 'geojson'}, live: {type: 'geojson', live: {glide: 0, trail: {positions: 20}}}},
                data: {tiled: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0.008, -0.004], [0.008, 0.002]]}}, live: pt(-0.004)},
                layers: [{id: 'tiled', type: 'line', source: 'tiled', paint: {'line-width': 4, 'line-color': '#f00', 'line-translate': [-250, 0]}}, {id: 'trail', type: 'line', source: 'live', paint: {'line-width': 4, 'line-color': '#0f0', 'line-translate': [-250, 0]}}]});
            await t.idle(host).catch(() => {});
            for (let k = 1; k <= 6; k++) { host.patch({data: {live: pt(-0.004 + k * 0.001)}}); await new Promise(r => setTimeout(r, 100)); }
            await t.idle(host).catch(() => {});
            // The count of red and green pixels, and the least column of the green ones (the border is at the middle, 300 px), once both are drawn (or after 5 s).
            let rows;
            for (const end = performance.now() + 5000; performance.now() < end; await new Promise(r => setTimeout(r, 100))) {
                const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                cx.drawImage(i, 0, 0);
                const d = cx.getImageData(0, 0, i.width, i.height).data, sum = {r: 0, g: 0, gx: 1e9};
                for (let p = 0; p < d.length; p += 4) {
                    if (d[p] > 200 && d[p + 1] < 80 && d[p + 2] < 80) sum.r++;
                    else if (d[p + 1] > 200 && d[p] < 80 && d[p + 2] < 80) { sum.g++; sum.gx = Math.min(sum.gx, p / 4 % i.width * 600 / i.width); }
                }
                rows = sum;
                if (sum.g && sum.r) break;
            }
            host.destroy(); el.remove();
            return rows;
        }, renderer);
        check(`[${renderer}] with 3D terrain a trail with line-translate larger than a quarter of a tile is drawn across the border of the ground tiles (#4496)`,
            trailMoved.r > 0 && trailMoved.g > trailMoved.r * 0.8 && trailMoved.gx < 290, JSON.stringify(trailMoved));
        // In a projection of addProjection with a tile grid (a CRS, here plate carrée in kilometers of degrees), a live point
        // is drawn where a circle of a tile at the same position is (#4360). The registry of projections is per page, so the
        // check has a page of its own; a map in a CRS renders on the main thread.
        {
            const own = await browser.newPage();
            await own.goto(`${origin}/bench`);
            const liveCrs = await own.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.dev.js'), conv = 'const plate = {forward: ([lng, lat]) => [lng * 1000, lat * 1000], inverse: ([x, y]) => [x / 1000, y / 1000]};';
                (0, eval)(conv + 'window.plate = plate;');
                lib.addProjection({name: 'test:plate', definition: 'test:plate', projection: window.plate, tileMatrixSet: {origin: [-180000, 180000], extentAtZoom0: 360000}});
                // (The tile workers make the converter from the definition, to cut the GeoJSON of the circle of a tile.)
                await lib.importScriptInWorkers(URL.createObjectURL(new Blob([conv + 'self.setProjectionHandler(() => plate);'], {type: 'text/javascript'})));
                const out = {};
                for (const which of ['tiled', 'live']) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                    const host = lib.createMap(el, {renderer, attribution: false, initialView: {center: [20, 40], zoom: 2},
                        style: {version: 8, projection: {type: 'test:plate'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                        sources: {p: which === 'live' ? {type: 'geojson', live: {glide: 0}} : {type: 'geojson'}}, data: {p: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [35, 30]}}},
                        layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 6, 'circle-color': '#0a0'}}]});
                    // The mean place of the green pixels, once the circle is drawn (or after 5 s).
                    let at = null;
                    for (const end = performance.now() + 5000; !at && performance.now() < end; await new Promise(r => setTimeout(r, 100))) {
                        const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                        cx.drawImage(i, 0, 0);
                        const d = cx.getImageData(0, 0, i.width, i.height).data, k = i.width / 300;
                        let n = 0, sx = 0, sy = 0;
                        for (let p = 0; p < d.length; p += 4) if (d[p + 1] > 120 && d[p] < 80 && d[p + 2] < 80) { n++; sx += p / 4 % i.width; sy += Math.floor(p / 4 / i.width); }
                        if (n > 50) at = [sx / n / k, sy / n / k];
                    }
                    out[which] = at;
                    host.destroy(); el.remove();
                }
                return out;
            }, renderer);
            await own.close();
            check(`[${renderer}] in a projection of addProjection with a tile grid, a live point is drawn where a circle of a tile is (#4360)`,
                !!liveCrs.tiled && !!liveCrs.live && Math.hypot(liveCrs.tiled[0] - liveCrs.live[0], liveCrs.tiled[1] - liveCrs.live[1]) < 1.5, JSON.stringify(liveCrs));
        }
        // A symbol layer draws a live source (#4357): an icon whose `icon-rotate` turns the short way while the point glides,
        // and text when `text-allow-overlap` and `text-ignore-placement` are true. The icon is a green bar from its anchor up,
        // so the green pixels are above the anchor while the icon turns from 300° to 60° through 0°, and below it on the long
        // way through 180°. Text that uses placement is left out with the message E4357, and the icon is still drawn.
        const liveSymbols = await page.evaluate(async renderer => {
            const t = window.t, warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(a.join(' ')); warn(...a); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
            const arrow = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="8" y="0" width="8" height="12" fill="#00c000"/></svg>';
            const pt = (lng, bearing) => ({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {bearing, name: 'R7'}, geometry: {type: 'Point', coordinates: [lng, 0]}}]});
            const text = {'text-field': ['get', 'name'], 'text-size': 20, 'text-offset': [0, 1.5], 'text-allow-overlap': true, 'text-ignore-placement': true};
            const desc = (data, layout, bg = '#fff') => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': bg}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                images: {arrow}, sources: {v: {type: 'geojson', live: {glide: 4000}}}, data: {v: data},
                layers: [{id: 'liveSymbols', type: 'symbol', source: 'v', layout: {'icon-image': 'arrow', 'icon-rotate': ['get', 'bearing'], 'icon-size': 2, ...layout}, paint: {'text-color': '#00f'}}]});
            // The centroid of the green pixels in CSS pixels, and the count of the blue pixels of the text.
            const pixels = async host => {
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                const d = c.getImageData(0, 0, i.width, i.height).data, k = i.width / 300;
                let n = 0, sx = 0, sy = 0, blue = 0;
                for (let p = 0; p < d.length; p += 4) {
                    if (d[p + 1] > 120 && d[p] < 100 && d[p + 2] < 100) { n++; sx += p / 4 % i.width; sy += Math.floor(p / 4 / i.width); }
                    if (d[p + 2] > 150 && d[p] < 100 && d[p + 1] < 100) blue++;
                }
                return {green: n, x: n ? +(sx / n / k).toFixed(1) : null, y: n ? +(sy / n / k).toFixed(1) : null, blue};
            };
            // The first pixels that `ok` accepts, or the last ones after 8 s.
            const until = async (host, ok) => { let px; for (const end = performance.now() + 8000; performance.now() < end; await new Promise(r => setTimeout(r, 50))) if (ok(px = await pixels(host))) break; return px; };
            const host = t.lib.createMap(el, desc(pt(-8, 300), text));
            // (At zoom 2, 8° is 45 px from the center, 150 and 100; the turned bar moves the centroid by up to 12 px.)
            const still = await until(host, p => p.green > 50 && p.blue > 20);
            host.update(desc(pt(8, 60), text));
            const mid = await until(host, p => p.x > 140 && p.x < 160);
            const end = await until(host, p => p.x > 185);
            host.update(desc(pt(8, 0), {...text, 'text-allow-overlap': false}, '#fefefe'));
            const placed = await until(host, p => p.blue === 0 && warns.some(w => w.includes('E4357')));
            host.destroy(); el.remove();
            console.warn = warn;
            return {still, mid, end, placed, e4357: warns.some(w => w.includes('E4357'))};
        }, renderer);
        check(`[${renderer}] a symbol layer draws the icon and the text of a live point, both glide, icon-rotate turns the short way, and text that uses placement gets E4357 (#4357)`,
            liveSymbols.still.green > 50 && liveSymbols.still.x < 120 && liveSymbols.still.blue > 20
            && liveSymbols.mid.x > 140 && liveSymbols.mid.x < 160 && liveSymbols.mid.y < 100 && liveSymbols.mid.blue > 20
            && liveSymbols.end.x > 185 && liveSymbols.end.blue > 20 && liveSymbols.placed.green > 50 && liveSymbols.placed.blue === 0 && liveSymbols.e4357, JSON.stringify(liveSymbols));
        // A live point that a symbol layer draws is found on the box of its icon (and its text) where it is drawn now, with its
        // current properties: by `queryFeatures` and by `onClick` (#4472). The icon is 24 px with `icon-size` 2: 48 px around the point.
        const liveSymbolQuery = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), clicks = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
            const arrow = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="8" y="0" width="8" height="12" fill="#00c000"/></svg>';
            const pt = (lng, name) => ({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {name}, geometry: {type: 'Point', coordinates: [lng, 0]}}]});
            const onClick = e => clicks.push(e.features.map(f => f.layer.id + ':' + f.properties.name));
            const desc = data => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                images: {arrow}, sources: {v: {type: 'geojson', live: {glide: 0}}}, data: {v: data}, interactiveLayers: ['liveArrow'], onClick,
                layers: [{id: 'liveArrow', type: 'symbol', source: 'v', layout: {'icon-image': 'arrow', 'icon-size': 2}}]});
            const host = t.lib.createMap(el, desc(pt(0, 'one')));
            await t.idle(host);
            await wait(300);
            const names = async (...q) => (await host.queryFeatures(...q)).map(f => f.layer.id + ':' + f.properties.name);
            const out = {};
            out.hit = await names({x: 150, y: 100});
            out.edge = await names({x: 150 + 20, y: 100 - 20});
            out.miss = await names({x: 150 + 40, y: 100});
            out.byLayer = await names({layers: ['liveArrow']});
            out.geometry = (await host.queryFeatures({x: 150, y: 100}, {geometry: true}))[0]?.geometry?.type;
            host.update(desc(pt(8, 'two')));
            await wait(400);
            out.movedOld = await names({x: 150, y: 100});
            out.moved = await names({x: 150 + 45, y: 100});
            window.symbolHost = host; window.symbolEl = el; window.symbolClicks = clicks;
            return out;
        }, renderer);
        await page.mouse.click(150 + 45, 100);
        liveSymbolQuery.clicked = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); const c = window.symbolClicks; window.symbolHost.destroy(); window.symbolEl.remove(); return c; });
        check(`[${renderer}] queryFeatures and onClick find a live point where a symbol layer draws its icon now, with its current properties (#4472)`,
            JSON.stringify(liveSymbolQuery.hit) === '["liveArrow:one"]' && JSON.stringify(liveSymbolQuery.edge) === '["liveArrow:one"]' && liveSymbolQuery.miss.length === 0 && JSON.stringify(liveSymbolQuery.byLayer) === '["liveArrow:one"]'
            && liveSymbolQuery.geometry === 'Point' && liveSymbolQuery.movedOld.length === 0 && JSON.stringify(liveSymbolQuery.moved) === '["liveArrow:two"]' && JSON.stringify(liveSymbolQuery.clicked) === '[["liveArrow:two"]]', JSON.stringify(liveSymbolQuery));
        // The image of a live icon that the map does not have is asked for with `styleimagemissing`, as for an icon of a tile, and
        // the icon is drawn when the image arrives (#4357). (The listener gives the image 300 ms later, after the first frames.)
        const liveMissing = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
            const late = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="#00c000"/></svg>', asked = [];
            const desc = images => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                images, sources: {v: {type: 'geojson', live: {}}}, data: {v: {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]}},
                layers: [{id: 'liveMissing', type: 'symbol', source: 'v', layout: {'icon-image': 'late-4357'}}]});
            const host = t.lib.createMap(el, desc({}));
            host.listen('styleimagemissing', e => { asked.push(e.id); if (e.id === 'late-4357') setTimeout(() => host.update(desc({'late-4357': late})), 300); });
            const green = async () => {
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                const d = c.getImageData(0, 0, i.width, i.height).data;
                let n = 0;
                for (let p = 0; p < d.length; p += 4) if (d[p + 1] > 120 && d[p] < 100 && d[p + 2] < 100) n++;
                return n;
            };
            let n = 0;
            for (const end = performance.now() + 8000; performance.now() < end && !(n = await green());) await new Promise(r => setTimeout(r, 100));
            host.destroy(); el.remove();
            return {asked, green: n};
        }, renderer);
        check(`[${renderer}] the missing image of a live icon is asked for with styleimagemissing, and the icon is drawn when it arrives (#4357)`,
            liveMissing.asked.includes('late-4357') && liveMissing.green > 100, JSON.stringify(liveMissing));
        // An icon of a live point whose image is an SVG template gets the value of its slot from the property of the point, or
        // from `params`, as an icon of a tile does, and a new value of the property changes its color (#4585).
        const liveTemplate = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
            const jet = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="{{color}}"/></svg>';
            const pt = color => ({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {color}, geometry: {type: 'Point', coordinates: [0, 0]}}]});
            const desc = (image, data) => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}]}, initialView: {center: [0, 0], zoom: 5}, renderer, attribution: false,
                images: {jet}, sources: {v: {type: 'geojson', live: {glide: 0}}}, data: {v: data}, layers: [{id: 'liveJet', type: 'symbol', source: 'v', layout: {'icon-image': image}}]});
            // (The count of the green and of the blue pixels.)
            const pixels = async host => {
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                const d = c.getImageData(0, 0, i.width, i.height).data;
                let green = 0, blue = 0;
                for (let p = 0; p < d.length; p += 4) { if (d[p + 1] > 150 && d[p] < 100 && d[p + 2] < 100) green++; if (d[p + 2] > 150 && d[p] < 100 && d[p + 1] < 100) blue++; }
                return {green, blue};
            };
            const until = async (host, ok) => { let px; for (const end = performance.now() + 8000; performance.now() < end; await new Promise(r => setTimeout(r, 100))) if (ok(px = await pixels(host))) break; return px; };
            const out = {};
            for (const [name, image] of [['slot', ['image', 'jet']], ['params', ['image', 'jet', {params: {color: ['get', 'color']}}]]]) {
                const host = t.lib.createMap(el, desc(image, pt('#0f0')));
                const green = await until(host, p => p.green > 100);
                const found = (await host.queryFeatures({layers: ['liveJet']})).length;
                host.update(desc(image, pt('#00f')));
                const blue = await until(host, p => p.blue > 100 && p.green === 0);
                out[name] = {green, found, blue};
                host.destroy();
            }
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] an icon of a live point whose image is an SVG template fills its slot from the property or from params, and a new value changes its color (#4585)`,
            ['slot', 'params'].every(k => liveTemplate[k].green.green > 100 && liveTemplate[k].found === 1 && liveTemplate[k].blue.blue > 100 && liveTemplate[k].blue.green === 0), JSON.stringify(liveTemplate));
        // `icon-allow-overlap` or `icon-ignore-placement` set to false has no effect on a symbol layer of a live source, whose icons
        // are drawn without collision: the development build warns once for each property (E14357), and not for a source without "live".
        const liveCollision = await page.evaluate(async renderer => {
            const t = window.t, warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(a.join(' ')); warn(...a); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:100'}));
            const desc = (layout, live = true) => ({style: {version: 8, sources: {}, layers: []}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false,
                images: {a: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#0c0"/></svg>'},
                sources: {v: {type: 'geojson', ...live && {live: {}}}}, data: {v: {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]}},
                layers: [{id: 'liveCollision', type: 'symbol', source: 'v', layout: {'icon-image': 'a', ...layout}}]});
            const settle = async host => { await new Promise(r => setTimeout(r, 300)); await t.idle(host); await new Promise(r => setTimeout(r, 300)); };
            const e14357 = () => warns.filter(w => w.includes('E14357'));
            const host = t.lib.createMap(el, desc({'icon-allow-overlap': true, 'icon-ignore-placement': true}));
            await settle(host);
            const none = e14357().length;
            host.update(desc({'icon-allow-overlap': false, 'icon-ignore-placement': false}));
            await settle(host);
            host.update(desc({'icon-allow-overlap': false, 'icon-ignore-placement': false, 'icon-size': 2}));
            await settle(host);
            const live = e14357();
            warns.length = 0;
            host.update(desc({'icon-allow-overlap': false}, false));
            await settle(host);
            const tiled = e14357().length;
            host.destroy(); el.remove();
            console.warn = warn;
            return {none, live, tiled};
        }, renderer);
        check(`[${renderer}] icon-allow-overlap and icon-ignore-placement set to false on a layer of a live source warn once each (E14357), and not without "live" (#4357)`,
            liveCollision.none === 0 && liveCollision.live.length === 2 && liveCollision.live.some(w => w.includes('"icon-allow-overlap" has no effect')) && liveCollision.live.some(w => w.includes('"icon-ignore-placement" has no effect')) && liveCollision.tiled === 0,
            JSON.stringify(liveCollision));
        // The trail of a live point (`live.trail`, #4361): a line layer on the live source draws the last positions of each point
        // as a line that ends at the point in every frame, with no gap behind it and nothing ahead of it, through a turn. Each
        // new position builds the last block of 256 positions and not the whole history (the builds that `_tileReport` sends),
        // a finished block has fewer vertices at a low zoom, and more than 10,000 positions, a `line-gradient` and positions
        // that are not a whole number give their messages.
        const trailWarned = [], onTrailWarn = m => { if (/E\d*(4361|4587|4603)\b/.test(m.text())) trailWarned.push(m.text()); };
        page.on('console', onTrailWarn);
        const trail = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            const bg = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const pt = (lng, lat, id = 'car') => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}});
            const line = {id: 'trail', type: 'line', source: 'car', paint: {'line-color': '#f00', 'line-width': 3}};
            const make = (positions, zoom, center, more = {}) => t.lib.createMap(el, {style: bg, renderer, attribution: false, initialView: {center, zoom},
                sources: {car: {type: 'geojson', live: {glide: 0, trail: {positions}}}}, layers: [line], data: {car: pt(0, 0)}, ...more});
            const out = {};
            // A path east and then north, with each position after the glide of the one before has ended. In each frame the
            // points of the path up to the green dot at 1.5 px steps are red or green, and the points 8 and 10 px ahead of the
            // dot are white. (A pixel where the dot and the line blend counts as a point of the line.)
            {
                const S = 0.00018, path = [];
                for (let i = 0; i <= 5; i++) path.push([-0.0008 + i * S, -0.0004]);
                for (let i = 1; i <= 4; i++) path.push([-0.0008 + 5 * S, -0.0004 + i * S]);
                const host = make(100, 16, [0, 0], {sources: {car: {type: 'geojson', live: {glide: 500, trail: {positions: 100}}}}, data: {car: pt(...path[0])},
                    layers: [{...line, layout: {'line-cap': 'round', 'line-join': 'round'}, paint: {'line-color': '#f00', 'line-width': 8}}, {id: 'dot', type: 'circle', source: 'car', paint: {'circle-radius': 3, 'circle-color': '#0f0'}}]});
                await t.idle(host);
                const frames = [];
                const sample = async from => {
                    const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d', {willReadFrequently: true});
                    c.drawImage(i, 0, 0);
                    const k = i.width / 400, d = c.getImageData(0, 0, i.width, i.height).data, px = (x, y) => { const o = (Math.round(y * k) * i.width + Math.round(x * k)) * 4; return [d[o], d[o + 1], d[o + 2]]; };
                    let gx = 0, gy = 0, gn = 0;
                    for (let o = 0; o < d.length; o += 4) if (d[o + 1] > 200 && d[o] < 100) { gx += o / 4 % i.width; gy += Math.floor(o / 4 / i.width); gn++; }
                    if (!gn) return {noDot: true};
                    const C = [gx / gn / k, gy / gn / k], pts = [...path.slice(0, from + 1).map(p => { const q = host.project(p); return [q.x, q.y]; }), C];
                    let gaps = 0;
                    for (let s = 1; s < pts.length; s++) {
                        const [ax, ay] = pts[s - 1], [bx, by] = pts[s], len = Math.hypot(bx - ax, by - ay);
                        for (let u = 0; u <= len; u += 1.5) { const [, g, b] = px(ax + (bx - ax) * u / len, ay + (by - ay) * u / len); if (g > 150 && b > 150) gaps++; }
                    }
                    const last = pts[pts.length - 2], q = host.project(path[Math.min(from + 1, path.length - 1)]), dir = from + 1 < path.length ? [q.x - last[0], q.y - last[1]] : [C[0] - last[0], C[1] - last[1]], dl = Math.hypot(...dir) || 1;
                    const ahead = [8, 10].filter(a => px(C[0] + dir[0] / dl * a, C[1] + dir[1] / dl * a).some(v => v < 230)).length;
                    return gaps || ahead ? {from, gaps, ahead, C} : null;
                };
                for (let i = 1; i < path.length; i++) {
                    host.patch({data: {car: pt(...path[i])}});
                    for (const t0 = performance.now(); performance.now() - t0 < 650;) frames.push(await sample(i - 1));
                }
                out.gap = {frames: frames.length, bad: frames.filter(Boolean).slice(0, 4)};
                host.destroy();
            }
            // Two maps on one page with a source "car" each: each draws its own trail (the one at the right dashed), and a new
            // `positions` of the left one shortens its trail at once.
            {
                const half = left => document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${left}px;top:0;width:200px;height:200px`}));
                const els = [half(0), half(200)], lineOf = dash => ({id: 'trail', type: 'line', source: 'car', paint: {'line-color': '#f00', 'line-width': 6, ...dash ? {'line-dasharray': [2, 1]} : {}}});
                const descOf = (lat, positions, dash) => ({style: bg, renderer, attribution: false, initialView: {center: [0, 0], zoom: 16}, sources: {car: {type: 'geojson', live: {glide: 0, trail: {positions}}}}, layers: [lineOf(dash)], data: {car: pt(-0.0006, lat)}});
                const hosts = [t.lib.createMap(els[0], descOf(0.0003, 100)), t.lib.createMap(els[1], descOf(-0.0003, 100, true))];
                await Promise.all(hosts.map(h => t.idle(h)));
                for (let i = 1; i <= 6; i++) { hosts.forEach((h, k) => h.patch({data: {car: pt(-0.0006 + i * 0.0002, k ? -0.0003 : 0.0003)}})); await wait(100); }
                await wait(300);
                // The red pixels of the rows of the two paths (above and below the center), in thirds of the width.
                const rows = async h => {
                    const i = await createImageBitmap(await h.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                    c.drawImage(i, 0, 0);
                    const red = y => { const d = c.getImageData(0, Math.round(h.project([0, y]).y * i.height / 200), i.width, 1).data, out = [0, 0, 0]; for (let x = 0; x < i.width; x++) if (d[x * 4] > 200 && d[x * 4 + 1] < 100) out[Math.min(2, Math.floor(x * 3 / i.width))]++; return out; };
                    return {own: red(h === hosts[0] ? 0.0003 : -0.0003), other: red(h === hosts[0] ? -0.0003 : 0.0003)};
                };
                out.two = {left: await rows(hosts[0]), right: await rows(hosts[1])};
                hosts[0].patch({sources: {car: {type: 'geojson', live: {glide: 0, trail: {positions: 2}}}}});
                await wait(500);
                out.two.shorter = await rows(hosts[0]);
                hosts.forEach(h => h.destroy()); els.forEach(e => e.remove());
            }
            const builds = async (host, step, kinds = ['trail']) => {
                const list = [], on = e => { if (kinds.includes(e.kind)) list.push(e.n); };
                host._map._tileReport(true); host._map.on('tile', on);
                await step();
                host._map._tileReport(false); host._map.off('tile', on);
                return list;
            };
            // A new point with 50 past positions in the feature member `trail` (#4587) draws them at once, joined to the point,
            // and a later patch with another `trail` does not replace them. 8 points with 10,000 past positions each are built
            // over several frames, and a `trail` that is not a list of positions and one in a source without `live.trail` warn.
            {
                const red = async (host, a, b) => {
                    const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d', {willReadFrequently: true});
                    c.drawImage(i, 0, 0);
                    const k = i.width / 400, d = c.getImageData(0, 0, i.width, i.height).data, A = host.project(a), B = host.project(b), len = Math.hypot(B.x - A.x, B.y - A.y);
                    let n = 0, all = 0;
                    for (let u = 0; u <= len; u += 1.5, all++) { const o = (Math.round((A.y + (B.y - A.y) * u / len) * k) * i.width + Math.round((A.x + (B.x - A.x) * u / len) * k)) * 4; if (d[o] > 200 && d[o + 1] < 100) n++; }
                    return [n, all];
                };
                const past = Array.from({length: 50}, (_, i) => [-0.0015 + i * 0.00003, 0]);
                const host = make(100, 16, [0, 0], {data: {car: {...pt(0, 0), trail: past}}});
                await t.idle(host);
                const history = {drawn: await red(host, [-0.0014, 0], [-0.0001, 0])};
                host.patch({data: {car: {...pt(0.0002, 0), trail: [[-0.0015, 0.0005], [-0.0001, 0.0005]]}}});
                await wait(500);
                history.kept = await red(host, [-0.0014, 0], [0.00015, 0]);
                history.other = await red(host, [-0.0014, 0.0005], [-0.0002, 0.0005]);
                host.destroy();
                // (The frames that build the 80,000 past positions, in 40 blocks of 256 for each point.)
                const many = {type: 'FeatureCollection', features: Array.from({length: 8}, (_, k) => ({...pt(0, k * 0.0001, k), trail: Array.from({length: 10000}, (_, i) => [-0.1 + i * 0.00001, k * 0.0001 + Math.sin(i / 9) * 0.000003])}))};
                const long = make(10000, 16, [0, 0], {sources: {car: {type: 'geojson', live: {glide: 0, trail: {positions: 10000}}}, bus: {type: 'geojson', live: {}}}, data: {car: {type: 'FeatureCollection', features: []}}});
                await t.idle(long);
                let frameNo = 0;
                const perFrame = new Map(), offR = long.listen('render', () => frameNo++);
                history.long = (await builds(long, async () => { long._map.on('tile', e => { if (e.kind === 'trail') perFrame.set(frameNo, (perFrame.get(frameNo) ?? 0) + 1); }); long.patch({data: {car: many}}); await wait(1500); })).length;
                offR();
                history.frames = perFrame.size;
                history.longDrawn = await red(long, [-0.0014, 0], [-0.0001, 0]);
                long.patch({data: {car: {...pt(0, 0, 'x'), trail: [[0, 0], 'north']}, bus: {...pt(0, 0, 'b'), trail: [[0, 0]]}}});
                await wait(300);
                // The page cuts a long "trail" to `live.trail.positions` before the post and before it keeps the data for a repost (#4604),
                // and a source without `live.trail` keeps none. The array of the caller stays as it was.
                {
                    const big = Array.from({length: 20000}, (_, i) => [-0.1 + i * 0.00001, 0]), mine = {...pt(0, 0, 'c'), trail: big};
                    long.patch({data: {car: {type: 'FeatureCollection', features: [mine]}, bus: {...pt(0, 0, 'd'), trail: big}}});
                    await wait(300);
                    const kept = long._map.livePoints;
                    history.cut = {car: kept.car?.data.features[0].trail.length, bus: kept.bus?.data.trail.length, mine: big.length, same: mine.trail === big};
                }
                long.destroy();
                // A `trail` entry that is not a number (null, a string, a boolean) or a longitude of 1e308 is not drawn, and a Point
                // whose coordinates are not numbers is left out with a message (#4603). The line layer draws only the trails.
                history.bad = {};
                const redAll = async host => {
                    const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d', {willReadFrequently: true});
                    c.drawImage(i, 0, 0);
                    const d = c.getImageData(0, 0, i.width, i.height).data; let n = 0;
                    for (let o = 0; o < d.length; o += 4) if (d[o] > 200 && d[o + 1] < 100) n++;
                    return n;
                };
                for (const [name, trail, coordinates] of [['null', [[null, null]], [4, 4]], ['string', [['2', '2']], [4, 4]], ['bool', [[true, true]], [4, 4]], ['huge', [[1e308, 3]], [4, 4]], ['ok', [[2, 2]], [4, 4]], ['point', [[2, 2]], [null, null]]]) {
                    const host = make(100, 5, [3, 3], {data: {car: {...pt(0, 0), geometry: {type: 'Point', coordinates}, trail}}});
                    await t.idle(host); await wait(300);
                    history.bad[name] = await redAll(host);
                    host.destroy();
                }
                out.history = history;
            }
            // 200 gliding points with trails, one in the view and 199 of them about 5 km east of it (#4589): a frame builds the
            // tail of the point in view and not the tails of the others. After the glides, a jump to the others draws their tails.
            {
                const all = dx => ({type: 'FeatureCollection', features: Array.from({length: 200}, (_, i) => pt((i ? 0.05 + i * 0.0001 : 0) + dx, 0, i))});
                const host = make(10, 16, [0, 0], {sources: {car: {type: 'geojson', live: {glide: 1000, trail: {positions: 10}}}}, data: {car: all(0)}});
                await t.idle(host);
                const list = await builds(host, async () => { host.patch({data: {car: all(0.0002)}}); await wait(600); }, ['tail']);
                await wait(800);
                host.moveTo({center: [0.06, 0]});
                await wait(500);
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                // (The last piece of the trail of the point 100 goes from the middle of its two positions to the point.)
                const q = host.project([0.06 + 0.0002 - 0.00004, 0]), d = c.getImageData(Math.round(q.x * i.width / 400), Math.round(q.y * i.height / 300), 1, 1).data;
                out.far = {builds: list.length, largest: Math.max(...list), red: d[0] > 200 && d[1] < 100};
                host.destroy();
            }
            // 600 points with trails of 150 positions, every 16th in a row of the view and the others out of it, and then a new
            // position for each (#4590): the groups of trails are built over several frames (counted by the render events), no
            // frame builds more than 60% of their vertices, and no trail in the view has a gap while it waits (read from the
            // canvas in each render event of the main renderer, as the frames between two builds are few). A trail adds the
            // position where a glide starts, so the new position of the trail is x(149), and a tail that started after it
            // would leave the line from x(147.5) to x(148.5) to a block that waits.
            {
                const N = 600, x = i => -0.0015 + i * 0.00002, y = k => k % 16 ? 0.01 + k * 0.00002 : (k / 16 - 18.5) * 0.00006;
                const all = (i, jump = 0) => ({type: 'FeatureCollection', features: Array.from({length: N}, (_, k) => pt(x(i) + jump, y(k), k))});
                const host = make(150, 16, [0, 0], {sources: {car: {type: 'geojson', live: {glide: 0, trail: {positions: 150}}}}, data: {car: all(0)}});
                await t.idle(host);
                for (let i = 1; i < 150; i++) host.patch({data: {car: all(i)}});
                await wait(3000);
                const rows = Array.from({length: N / 16}, (_, r) => [host.project([x(147), y(r * 16)]), host.project([x(149), y(r * 16)])]), gaps = [], gl = el.querySelector('canvas');
                const c = Object.assign(document.createElement('canvas'), {width: gl.width, height: gl.height}).getContext('2d', {willReadFrequently: true});
                let frameNo = 0, read = 0;
                const perFrame = new Map(), on = e => { if (e.kind === 'trail') perFrame.set(frameNo, (perFrame.get(frameNo) ?? 0) + e.n); };
                const offRender = host.listen('render', () => {
                    frameNo++;
                    if (renderer !== 'main' || frameNo > 30) return;
                    read++;
                    c.drawImage(gl, 0, 0);
                    for (const [a, b] of rows) {
                        const k = gl.width / 400, x0 = Math.round(a.x * k), d = c.getImageData(x0, Math.round(a.y * k), Math.round(b.x * k) - x0, 1).data;
                        for (let o = 0; o < d.length; o += 4) if (d[o + 1] > 150) { gaps.push([frameNo, Math.round(a.y), x0 + o / 4]); break; }
                    }
                });
                host._map._tileReport(true); host._map.on('tile', on);
                host.patch({data: {car: all(150)}});
                await wait(1500);
                host._map._tileReport(false); host._map.off('tile', on); offRender();
                const n = [...perFrame.values()], total = n.reduce((a, b) => a + b, 0);
                out.budget = {frames: n.length, share: +(Math.max(...n) / total).toFixed(2), total, read, gaps: gaps.slice(0, 3)};
                host.destroy();
            }
            // 800 positions, some in the same frame.
            {
                const host = make(3000, 14, [0.004, 0]);
                await t.idle(host);
                const list = await builds(host, async () => { for (let i = 1; i <= 800; i++) { host.patch({data: {car: pt(i * 0.00001, Math.sin(i / 7) * 0.00002)}}); if (i % 4 === 0) await frame(); } await wait(500); });
                out.work = {builds: list.length, largest: Math.max(...list), total: list.reduce((a, b) => a + b, 0)};
                host.destroy();
            }
            // A jump of 30° at zoom 20 and of 10° at zoom 22. A segment longer than a few tiles is built only around the view,
            // in the tail and in the block, so the jump builds a few thousand vertices and not one for each tile of the way (87,000 and 116,000 before,
            // in frames of 5 and 6 s), and the line shows east of its start, and in the middle of the way after a move there.
            {
                out.jump = [];
                const redAt = async (host, x) => {
                    const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                    c.drawImage(i, 0, 0);
                    const d = c.getImageData(Math.round(x * i.width / 400), i.height >> 1, 1, 1).data;
                    return d[0] > 200 && d[1] < 100;
                };
                for (const [lng, zoom] of [[30, 20], [10, 22]]) {
                    const host = make(50, zoom, [0, 0]);
                    await t.idle(host);
                    let gap = 0, last = performance.now(), on = true;
                    const tick = () => { const now = performance.now(); gap = Math.max(gap, now - last); last = now; if (on) requestAnimationFrame(tick); };
                    requestAnimationFrame(tick);
                    // (The second position makes the long segment a part of the block before the tail.)
                    const list = await builds(host, async () => { host.patch({data: {car: pt(lng, 0)}}); await wait(300); host.patch({data: {car: pt(lng, 0.001)}}); await wait(300); }, ['trail', 'tail']);
                    on = false;
                    const j = {lng, zoom, n: list.reduce((a, b) => a + b, 0), gap: Math.round(gap), east: await redAt(host, 330), west: await redAt(host, 70)};
                    host.moveTo({center: [lng / 2, 0]});
                    await wait(500);
                    j.middle = await redAt(host, 200);
                    out.jump.push(j);
                    host.destroy();
                }
            }
            // A walk of 1,200 positions, 1.4 m a second east with noise of about 2 m, built again at zoom 12 and at zoom 18.
            {
                let seed = 7;
                const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5, host = make(2000, 18, [0.0075, 0]);
                await t.idle(host);
                for (let i = 1; i <= 1200; i++) { host.patch({data: {car: pt(i * 0.0000126 + rnd() * 0.00002, rnd() * 0.00002)}}); if (i % 8 === 0) await frame(); }
                await wait(500);
                const at = async zoom => (await builds(host, async () => { host.moveTo({zoom}); await wait(800); })).reduce((a, b) => a + b, 0);
                out.simplify = {z12: await at(12), z18: await at(18)};
                host.destroy();
            }
            {
                const host = t.lib.createMap(el, {style: bg, renderer, attribution: false, initialView: {center: [0, 0], zoom: 16},
                    sources: {car: {type: 'geojson', lineMetrics: true, live: {glide: 0, trail: {positions: 20000}}}, bus: {type: 'geojson', live: {trail: {positions: 1.5}}}},
                    layers: [{id: 'grad', type: 'line', source: 'car', paint: {'line-width': 8, 'line-color': '#00f', 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#0f0']}}],
                    data: {car: pt(-0.0005, 0), bus: pt(0, 0, 'bus')}});
                await t.idle(host);
                host.patch({data: {car: pt(0.0005, 0)}});
                await wait(600);
                const i = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                c.drawImage(i, 0, 0);
                out.gradient = [...c.getImageData(i.width >> 1, i.height >> 1, 1, 1).data].slice(0, 3);
                host.destroy();
            }
            el.remove();
            return out;
        }, renderer);
        page.off('console', onTrailWarn);
        check(`[${renderer}] a live trail ends at the gliding point with no gap and nothing ahead of it in each sampled frame (#4361)`, trail.gap.frames > 20 && !trail.gap.bad.length, JSON.stringify(trail.gap));
        const two = trail.two, sum = a => a[0] + a[1] + a[2];
        check(`[${renderer}] two maps with a live trail each draw their own trail, a dashed one too, and a new "positions" shortens a trail at once (#4361)`,
            two.left.own.every(n => n > 5) && sum(two.left.other) === 0 && two.right.own.every(n => n > 3) && sum(two.right.own) < sum(two.left.own) && sum(two.right.other) === 0
            && two.shorter.own[0] === 0 && two.shorter.own[2] > 5, JSON.stringify(two));
        const history = trail.history;
        check(`[${renderer}] a new live point with 50 past positions in "trail" draws them at once, joined to the point, and a later "trail" does not replace them (#4587)`,
            history.drawn[0] >= history.drawn[1] - 1 && history.kept[0] >= history.kept[1] - 1 && history.other[0] === 0, JSON.stringify(history));
        check(`[${renderer}] 8 new live points with 10,000 past positions each build their trails over several frames, and a malformed "trail" or one without "live.trail" warns (#4587)`,
            history.frames >= 2 && history.longDrawn[0] >= history.longDrawn[1] - 1 && ['E14587', 'E24587'].every(code => trailWarned.some(m => m.includes(`] ${code} `))), JSON.stringify({history, trailWarned}));
        check(`[${renderer}] the page keeps and posts only the last "live.trail.positions" entries of a "trail", and none without "live.trail" (#4604)`,
            history.cut.car === 10000 && history.cut.bus === 0 && history.cut.mine === 20000 && history.cut.same, JSON.stringify(history.cut));
        check(`[${renderer}] a "trail" entry with null, a string, a boolean or a longitude of 1e308 draws nothing and warns, a good one draws, and a Point with null coordinates is left out with a message (#4603)`,
            ['null', 'string', 'bool', 'huge', 'point'].every(k => history.bad[k] === 0) && history.bad.ok > 100 && trailWarned.some(m => m.includes('] E24587 ')) && trailWarned.some(m => m.includes('] E14603 ')), JSON.stringify({bad: history.bad, trailWarned}));
        check(`[${renderer}] a frame builds the tails of the live trails in the view and not those far out of it, and a jump to those draws their tails (#4589)`,
            trail.far.builds > 3 && trail.far.largest < 100 && trail.far.red, JSON.stringify(trail.far));
        check(`[${renderer}] new positions of 600 live points with trails build their groups over several frames, and a trail that waits has no gap (#4590)`,
            trail.budget.frames >= 2 && trail.budget.share <= 0.6 && (renderer !== 'main' || trail.budget.read > 2) && !trail.budget.gaps.length, JSON.stringify(trail.budget));
        check(`[${renderer}] each new position of a live trail builds its last block and not the whole history, and a finished block has fewer vertices at zoom 12 (#4361)`,
            trail.work.builds > 0 && trail.work.largest <= 300 && trail.work.total < 800 * 260 && trail.simplify.z18 > 1200 && trail.simplify.z12 < trail.simplify.z18 * 0.2, JSON.stringify({work: trail.work, simplify: trail.simplify}));
        check(`[${renderer}] a jump of a live trail of 30° at zoom 20 and of 10° at zoom 22 builds fewer than 5,000 vertices, and the line shows in the view (#4361)`,
            trail.jump.length === 2 && trail.jump.every(j => j.n < 5000 && j.east && !j.west && j.middle), JSON.stringify(trail.jump));
        check(`[${renderer}] a live trail of more than 10,000 positions, with a line-gradient or with positions that are not whole gives a message, and draws line-color (#4361)`,
            ['E14361', 'E24361', 'E4361'].every(code => trailWarned.some(m => m.includes(`] ${code} `))) && trail.gradient[2] > 200 && trail.gradient[0] < 50, JSON.stringify({trailWarned, gradient: trail.gradient}));
        // In a projection of addProjection with a tile grid (plate carrée in kilometers of degrees, as in the check of #4360)
        // and in `identity`, the trail of a live point is drawn on a tiled line through the same positions and ends at the point
        // (#4453). The registry of projections is per page, so the check has a page of its own.
        {
            const own = await browser.newPage();
            await own.goto(`${origin}/bench`);
            const trailCrs = await own.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.dev.js'), conv = 'const plate = {forward: ([lng, lat]) => [lng * 1000, lat * 1000], inverse: ([x, y]) => [x / 1000, y / 1000]};';
                (0, eval)(conv + 'window.plate = plate;');
                lib.addProjection({name: 'test:plate', definition: 'test:plate', projection: window.plate, tileMatrixSet: {origin: [-180000, 180000], extentAtZoom0: 360000}});
                await lib.importScriptInWorkers(URL.createObjectURL(new Blob([conv + 'self.setProjectionHandler(() => plate);'], {type: 'text/javascript'})));
                const path = [[0, 50], [10, 55], [20, 60], [30, 65]], wait = ms => new Promise(r => setTimeout(r, ms));
                const pt = c => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: c}});
                // The count, the mean place and the box of the red pixels, in CSS pixels.
                const red = async host => {
                    const i = await createImageBitmap(await host.toBlob()), cx = Object.assign(document.createElement('canvas'), {width: i.width, height: i.height}).getContext('2d');
                    cx.drawImage(i, 0, 0);
                    const d = cx.getImageData(0, 0, i.width, i.height).data, k = i.width / 300;
                    let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
                    for (let p = 0; p < d.length; p += 4) if (d[p] > 150 && d[p + 1] < 100) { n++; const x = p / 4 % i.width / k, y = Math.floor(p / 4 / i.width) / k; sx += x; sy += y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
                    return {n, c: n ? [sx / n, sy / n] : null, box: [x0, y0, x1, y1]};
                };
                const out = {};
                for (const proj of ['test:plate', 'identity']) {
                    const r = out[proj] = {};
                    for (const which of ['tiled', 'live']) {
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                        const host = lib.createMap(el, {renderer, attribution: false, initialView: {center: [15, 57], zoom: 2},
                            style: {version: 8, projection: {type: proj}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                            sources: {p: which === 'live' ? {type: 'geojson', live: {glide: 0, trail: {positions: 10}}} : {type: 'geojson'}},
                            data: {p: which === 'live' ? pt(path[0]) : {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: path}}},
                            layers: [{id: 'l', type: 'line', source: 'p', paint: {'line-color': '#f00', 'line-width': 4}}]});
                        if (which === 'live') { for (let i = 0; i < 200 && !host.state.get().loaded; i++) await wait(50); for (const c of path.slice(1)) { await wait(300); host.patch({data: {p: pt(c)}}); } }
                        // (Until the red pixels reach those of the tiled line, or for 5 s.)
                        for (const end = performance.now() + 5000; performance.now() < end; await wait(100)) {
                            r[which] = await red(host);
                            if (which === 'tiled' ? r.tiled.n > 200 : r.live.n >= r.tiled.n * 0.9) break;
                        }
                        host.destroy(); el.remove();
                    }
                }
                return out;
            }, renderer);
            await own.close();
            check(`[${renderer}] in a projection of addProjection with a tile grid and in identity, a live trail is drawn on the line through its positions and ends at the point (#4453)`,
                Object.values(trailCrs).every(({tiled, live}) => tiled?.c && live?.c && Math.hypot(tiled.c[0] - live.c[0], tiled.c[1] - live.c[1]) < 1.5
                    && live.n > tiled.n * 0.9 && tiled.box.every((v, i) => Math.abs(v - live.box[i]) < 2)), JSON.stringify(trailCrs));
        }
        // The code of the animations is the part `animate`, which loads on demand (#1870). A map without animations does not
        // request it, and the first description with them requests it once for the map; the live point is then drawn. With
        // reduced motion, a loop keeps its first value, and a feature without an id gets a message. (A new page: the page
        // above has loaded the part.)
        const animPage = await browser.newPage({viewport: {width: 900, height: 600}, reducedMotion: 'reduce'});
        try {
            const asked = [], warned = [], file = /map-jr-gl-(worker-animate|animate-[\w-]+)\.js/;
            animPage.context().on('request', r => { if (file.test(r.url())) asked.push(r.url()); });
            animPage.on('console', m => { if (/E31870/.test(m.text())) warned.push(m.text()); });
            await animPage.goto(origin + '/bench');
            const step = what => animPage.evaluate(async ({renderer, what}) => {
                const lib = await import('/dist/map-jr-gl.js'), until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                const desc = {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false,
                    sources: {live: {type: 'geojson', live: {glide: 200}}}, data: {live: {type: 'FeatureCollection', features: []}}, layers: [{id: 'live', type: 'circle', source: 'live', paint: {'circle-radius': 10, 'circle-color': '#0c0'}}], onError: e => window.animErrors.push(e.message)};
                if (what === 'none') {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    window.animErrors = [];
                    // (A source without the option `live`: the map uses no animation.)
                    const host = window.animHost = lib.createMap(el, {...desc, sources: {live: {type: 'geojson'}}});
                    const idle = await until(() => host.state.get().idle, 15000);
                    // (A map that has been idle a while: the queries and the overview tiles have loaded after the first idle.)
                    await new Promise(r => setTimeout(r, 1500));
                    return {idle};
                }
                const host = window.animHost, point = (id, lng) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [lng, 0]}});
                const next = {...desc, animations: [{layer: 'live', paint: {'circle-color': ['#0c0', '#f00']}, duration: 300, repeat: false}], follow: {source: 'live', id: 1}, data: {live: {type: 'FeatureCollection', features: [point(1, 0), point(undefined, 5)]}}};
                host.update(next);
                host.update({...next, data: {live: {type: 'FeatureCollection', features: [point(1, 1)]}}});
                await new Promise(r => setTimeout(r, 1500));
                const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const [r, g, b] = c.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data, used = host.state.get().renderer;
                host.destroy();
                return {centre: [r, g, b], used, errors: window.animErrors};
            }, {renderer, what});
            const none = await step('none'), noneAsked = asked.splice(0);
            const called = await step('call'), calledAsked = asked.splice(0);
            check(`[${renderer}] a map without animations does not request the part animate, the first description with them requests it once and draws the live point, reduced motion keeps the first color, and a feature without an id gets a message (#1870)`,
                none.idle && noneAsked.length === 0 && calledAsked.length === 1 && called.centre[1] > 150 && called.centre[0] < 100 && !called.errors.length && called.used === renderer && warned.length === 1, JSON.stringify({none, noneAsked, called, calledAsked, warned}));
        } finally { await animPage.close(); }

        // 3d. toBlob right after a new style URL waits for that style, also while its answer is late (#1167).
        await page.route(/\/test-style-1167\//, async route => {
            const blue = route.request().url().includes('blue');
            if (blue || route.request().url().includes('slow')) await new Promise(r => setTimeout(r, 600));
            await route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': blue ? '#00f' : '#f00'}}]})});
        });
        const lateStyle = await page.evaluate(async renderer => {
            const t = window.t, out = [];
            const colour = async b => { const c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'), i = await createImageBitmap(b); c.drawImage(i, i.width / 2, i.height / 2, 1, 1, 0, 0, 1, 1); const [r, , bl] = c.getImageData(0, 0, 1, 1).data; return r > 200 && bl < 50 ? 'red' : bl > 200 && r < 50 ? 'blue' : `${r},${bl}`; };
            for (let i = 0; i < 3; i++) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const spec = {style: `/test-style-1167/red.json?${i}`, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
                const host = t.lib.createMap(el, spec);
                await t.idle(host);
                host.update({...spec, style: `/test-style-1167/blue.json?${i}`});
                out.push(await colour(await host.toBlob()));
                host.destroy(); el.remove();
            }
            // A camera move while `setStyle` with `diff` loads a style that equals the one in use: the map is idle again after it.
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const host = t.lib.createMap(el, {style: '/test-style-1167/red.json?same', initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false});
            await t.idle(host);
            const idle = new Promise(r => { host._map.once('idle', () => r('idle')); setTimeout(() => r('no idle in 4 s'), 4000); });
            host._map.setStyle('/test-style-1167/slow-red.json', {diff: true}); host._map.jumpTo({zoom: 3});
            out.push(await idle);
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] toBlob right after a new style URL shows the new style, also when the style comes 600 ms later, and a camera move during an equal style keeps idle (#1167)`, JSON.stringify(lateStyle) === '["blue","blue","blue","idle"]', JSON.stringify(lateStyle));

        // 3d. update() with the same style URL asks for it again after a failed load, and sends no request after a loaded one (#2949).
        const styleHits2949 = {};
        await page.route(/\/test-style-2949\//, route => {
            const url = route.request().url();
            styleHits2949[url] = (styleHits2949[url] ?? 0) + 1;
            if (url.includes('flaky') && styleHits2949[url] === 1) return route.fulfill({status: 500, body: ''});
            return route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0f0'}}]})});
        });
        const sameUrl = await page.evaluate(async renderer => {
            const t = window.t, out = {};
            const make = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const wait = async (host, ok) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise(r => setTimeout(r, 50)); };
            const el = make(), spec = {style: '/test-style-2949/ok.json', initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec);
            await t.idle(host);
            let errors = 0;
            host._map.on('error', () => errors++);
            const flaky = {...spec, style: '/test-style-2949/flaky.json'};
            host.update(flaky);
            await wait(host, () => errors > 0);
            out.errors = errors;
            host.update(flaky);
            await t.idle(host);
            out.loaded = !!host._map.getStyle()?.layers?.some(l => l.id === 'bg') && host._map.styleFailed === false;
            host.update(flaky); // a loaded style with the same URL: no request
            await new Promise(r => setTimeout(r, 300));
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] update() with the same style URL asks for it again after a failed load and sends no request after a loaded one (#2949)`,
            sameUrl.errors === 1 && sameUrl.loaded && styleHits2949['http://localhost:' + new URL(page.url()).port + '/test-style-2949/flaky.json'] === 2, JSON.stringify({sameUrl, styleHits2949}));

        // 3d. A key of `data` with no source of that id makes a GeoJSON source: in the first description, as a new key, after
        // a new style, and a removed key removes it with a warning for the layer that still names it. A key that is the id of
        // a source of another type gives an error of the map (#487).
        const madeData = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const square = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}}]};
            const errors = [], said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const count = async (host, layer) => (await host.queryFeatures({x: 100, y: 75}, {layers: [layer]}).catch(() => [])).length;
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false, onError: e => errors.push(e.message),
                data: {a: square}, layers: [{id: 'a-fill', type: 'fill', source: 'a'}]};
            const host = t.lib.createMap(el, spec);
            await idle(host);
            const first = await count(host, 'a-fill');
            const s2 = {...spec, data: {a: square, b: square}, layers: [...spec.layers, {id: 'b-fill', type: 'fill', source: 'b'}]};
            host.update(s2); await new Promise(r => setTimeout(r, 300)); await idle(host);
            const added = await count(host, 'b-fill');
            host.update({...s2, style: {...t.style, layers: [...t.style.layers]}}); await new Promise(r => setTimeout(r, 300)); await idle(host);
            const restyled = [await count(host, 'a-fill'), await count(host, 'b-fill')];
            host.update({...s2, data: {a: square}}); await new Promise(r => setTimeout(r, 300)); await idle(host);
            await new Promise(r => setTimeout(r, 500));
            const removed = !host._map.getSource('b');
            const wrong = Object.keys(t.style.sources).find(id => t.style.sources[id].type !== 'geojson');
            host.update({...s2, data: {a: square, [wrong]: square}}); await new Promise(r => setTimeout(r, 300));
            console.warn = warn; host.destroy(); el.remove();
            return {first, added, restyled, removed, errors, said: said.filter(w => w.includes('"b-fill"'))};
        }, renderer);
        check(`[${renderer}] a key of data with no source makes a GeoJSON source, also as a new key and after a new style; a removed key removes it, and a key of a source of another type is an error`,
            madeData.first === 1 && madeData.added === 1 && madeData.restyled + '' === '1,1' && madeData.removed && madeData.errors.length === 1 && madeData.errors[0].startsWith('[map-jr-gl] E487 data: the source ')
            && madeData.said.length === 1 && madeData.said[0].startsWith('[map-jr-gl] E2 the layer "b-fill" uses the source "b"'), JSON.stringify(madeData));

        // 3d. A paint or layout property that the style specification does not have for the type of the layer warns once
        // for each layer and property in the development build, with the nearest name: in the first description and in a
        // layer that an update() adds as an edit (#1139).
        const unknownProps = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const point = {type: 'Point', coordinates: [-74.0065, 40.7085]};
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false, data: {p: point},
                layers: [{id: 'p-circle', type: 'circle', source: 'p', paint: {'circle-colour': 'red', 'circle-radius': 4}}]};
            const host = t.lib.createMap(el, spec);
            await t.idle(host);
            const s2 = {...spec, layers: [...spec.layers, {id: 'p-line', type: 'line', source: 'p', layout: {'line-capp': 'round'}}]};
            host.update(s2); await new Promise(r => setTimeout(r, 300));
            host.update({...s2, layers: s2.layers.map(l => ({...l}))});
            await new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 3000); });
            await new Promise(r => setTimeout(r, 300));
            console.warn = warn; host.destroy(); el.remove();
            return said.filter(w => / property "/.test(w));
        }, renderer);
        check(`[${renderer}] an unknown paint or layout property warns once for each layer and property with the nearest name in the development build (#1139)`,
            unknownProps.length === 2 && unknownProps[0].startsWith('[map-jr-gl] E1139 the circle layer "p-circle", paint property "circle-colour":') && unknownProps[0].endsWith('Write "circle-color".')
            && unknownProps[1].startsWith('[map-jr-gl] E1139 the line layer "p-line", layout property "line-capp":') && unknownProps[1].endsWith('Write "line-cap".'), JSON.stringify(unknownProps));

        // 3d'. A value that the style specification does not allow warns once in the development build, with the id of the layer (#3830).
        const badValues = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false, data: {p: {type: 'Point', coordinates: [-74.0065, 40.7085]}},
                layers: [{id: 'p-line', type: 'line', source: 'p', paint: {'line-width': -1}, layout: {'line-cap': 'foo'}}]};
            const host = t.lib.createMap(el, spec);
            await t.idle(host);
            host.update({...spec, layers: spec.layers.map(l => ({...l}))});
            await new Promise(r => setTimeout(r, 300));
            console.warn = warn; host.destroy(); el.remove();
            return said.filter(w => w.includes('E3830'));
        }, renderer);
        check(`[${renderer}] a line-width of -1 and an unknown line-cap in the description warn once each in the development build (#3830)`,
            badValues.length === 2 && badValues[0].startsWith('[map-jr-gl] E3830 the layer "p-line", paint.line-width: ') && badValues[1].startsWith('[map-jr-gl] E3830 the layer "p-line", layout.line-cap: '), JSON.stringify(badValues));

        // 3d. A layer that an update() adds as an edit is checked at the update() call, before the map is next idle: its
        // unknown property (#1139) and its zoom curve (#1087) warn then, once each (#1684).
        const editChecked = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const point = {type: 'Point', coordinates: [-74.0065, 40.7085]};
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false, data: {p: point},
                layers: [{id: 'p-circle', type: 'circle', source: 'p', paint: {'circle-radius': 4}}]};
            const host = t.lib.createMap(el, spec);
            await t.idle(host);
            // (The check of that idle runs after its file has loaded: the update waits for it, or that check would see the new layer.)
            await new Promise(r => setTimeout(r, 300));
            // (The warnings that are there when the map fires its next idle: the check at idle comes after this listener.)
            const atIdle = new Promise(r => { host._map.once('idle', () => r(said.filter(w => /"p-dot"/.test(w)))); setTimeout(() => r(null), 5000); });
            const s2 = {...spec, layers: [...spec.layers, {id: 'p-dot', type: 'circle', source: 'p', paint: {'circle-colr': 'red', 'circle-radius': ['+', 1, ['interpolate', ['linear'], ['zoom'], 0, 1, 20, 8]]}}]};
            host.update(s2);
            const before = await atIdle;
            host.update({...s2, layers: s2.layers.map(l => ({...l}))});
            await new Promise(r => setTimeout(r, 500));
            console.warn = warn; host.destroy(); el.remove();
            return {before, all: said.filter(w => /"p-dot"/.test(w))};
        }, renderer);
        check(`[${renderer}] a layer that update() adds as an edit warns for its unknown property and zoom curve before the next idle, once each, in the development build (#1684)`,
            editChecked.before?.length === 2 && editChecked.all.length === 2 && editChecked.all.some(w => w.startsWith('[map-jr-gl] E1139 the circle layer "p-dot", paint property "circle-colr":'))
            && editChecked.all.some(w => w.startsWith('[map-jr-gl] E1057 the layer "p-dot", paint property "circle-radius":')), JSON.stringify(editChecked));

        // 3d2. A new style object that update() edits is checked for its zoom curves (#1765), and a layer of update() whose
        // `before` names no layer warns at the call (#1766).
        const editedStyle = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const spec = {style, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec);
            await t.idle(host);
            await new Promise(r => setTimeout(r, 300));
            host.update({...spec, style: {...style, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff', 'background-opacity': ['*', 0.5, ['zoom']]}}]}});
            await new Promise(r => setTimeout(r, 500));
            const curve = said.filter(w => /E1057/.test(w)).length;
            host.update({...spec, layers: [{id: 'added', type: 'background', before: 'nope', paint: {'background-color': '#eee'}}]});
            await new Promise(r => setTimeout(r, 500));
            console.warn = warn; host.destroy(); el.remove();
            return {curve, before: said.filter(w => /E5 /.test(w) && /"nope"/.test(w))};
        }, renderer);
        check(`[${renderer}] update() with an edited style object warns for a zoom curve, and a layer with a before that names no layer warns, in the development build (#1765, #1766)`,
            editedStyle.curve === 1 && editedStyle.before.length === 1, JSON.stringify(editedStyle));

        // 3d3. A layer whose `before` names a later layer of the same list warns in update() as in createMap (#2354).
        const forward = await page.evaluate(async renderer => {
            const t = window.t, said = [], warn = console.warn;
            console.warn = (...a) => { said.push(String(a[0])); warn(...a); };
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const layers = [{id: 'first', type: 'background', before: 'later', paint: {'background-color': '#eee'}}, {id: 'later', type: 'background', paint: {'background-color': '#ddd'}}];
            const spec = {style, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
            const make = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => t.idle(host);
            const count = () => said.filter(w => /E5 /.test(w) && /"later"/.test(w)).length;
            const el1 = make(), h1 = t.lib.createMap(el1, {...spec, layers});
            await idle(h1); await new Promise(r => setTimeout(r, 500));
            const created = count(), order1 = h1._map.getStyle().layers.map(l => l.id).join();
            h1.destroy(); el1.remove(); said.length = 0;
            const el2 = make(), h2 = t.lib.createMap(el2, spec);
            await idle(h2); await new Promise(r => setTimeout(r, 300));
            h2.update({...spec, layers});
            await new Promise(r => setTimeout(r, 500));
            const updated = count(), order2 = h2._map.getStyle().layers.map(l => l.id).join();
            console.warn = warn; h2.destroy(); el2.remove();
            return {created, updated, order1, order2};
        }, renderer);
        check(`[${renderer}] a layer with a before that names a later layer of the same list warns once in update() and is placed as in createMap, in the development build (#2354)`,
            forward.created === 1 && forward.updated === 1 && forward.order1 === forward.order2, JSON.stringify(forward));

        // 3d. An update() that changes only `extend` or `images` sets state.idle to false, and back to true when drawn (#411).
        const idleAgain = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const next = host => new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); setTimeout(() => { off(); r(false); }, 8000); });
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false,
                sources: {own: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'own-fill', type: 'fill', source: 'own', paint: {'fill-color': '#f00'}}]};
            const host = t.lib.createMap(el, spec);
            await next(host);
            // (The same arrays and objects again are not serialized to compare them.)
            let reads = 0; Object.defineProperty(spec.layers, 'toJSON', {value() { reads++; return [...this]; }});
            host.update({...spec}); const sameFree = reads === 0;
            const s2 = {...spec, layers: [{...spec.layers[0], paint: {'fill-color': '#00f'}}]};
            host.update(s2);
            const extendBusy = !host.state.get().idle, extendIdle = await next(host);
            host.update({...s2, images: {dot: '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>'}});
            await new Promise(r => setTimeout(r, 500));
            const imagesIdle = host.state.get().idle || await next(host);
            host.destroy(); el.remove();
            return {extendBusy, extendIdle, imagesIdle, sameFree};
        }, renderer);
        check(`[${renderer}] update() that changes only extend or images sets state.idle to false and then to true again`,
            idleAgain.extendBusy && idleAgain.extendIdle && idleAgain.imagesIdle && idleAgain.sameFree, JSON.stringify(idleAgain));

        // 3d. A change of `extend` alone is applied as edits: the style URL is not requested again, and a layer that was added through `host._map` stays (#166).
        const extendEdit = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
            const fill = (color, visibility = 'visible') => ({id: 'own-fill', type: 'fill', source: 'own', paint: {'fill-color': color}, layout: {visibility}});
            const spec = {style: '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false};
            const ext = (...layers) => ({sources: {own: {type: 'geojson', data: square}}, layers});
            const host = t.lib.createMap(el, {...spec, ...ext(fill('#f00'))});
            await idle(host);
            host._map.addLayer({id: 'app-layer', type: 'background', paint: {'background-color': '#00f'}});
            const requests = () => performance.getEntriesByType('resource').filter(e => e.name.endsWith('/style.json')).length, first = requests();
            let restyles = 0; const setStyle = host._map.setStyle; host._map.setStyle = (...a) => { restyles++; return setStyle.apply(host._map, a); };
            const at = {x: 100, y: 75}, hits = async () => (await host.queryFeatures(at, {layers: ['own-fill']})).length;
            const out = {};
            host.update({...spec, ...ext(fill('#0f0'))}); await idle(host);
            out.paint = host._map.getLayer('own-fill')?.paint?.['fill-color'];
            host.update({...spec, ...ext(fill('#0f0', 'none'))}); await idle(host);
            out.hidden = host._map.getLayer('own-fill')?.layout?.visibility;
            host.update({...spec, sources: {own: {type: 'geojson', data: square}, two: {type: 'geojson', data: square}}, layers: [fill('#0f0'), {id: 'two-line', type: 'line', source: 'two'}]}); await idle(host);
            out.added = !!host._map.getSource('two') && !!host._map.getLayer('two-line');
            out.hits = await hits();
            host.update({...spec, ...ext(fill('#0f0'))}); await idle(host);
            out.removed = !host._map.getSource('two') && !host._map.getLayer('two-line');
            out.app = !!host._map.getLayer('app-layer');
            out.restyles = restyles; out.requests = requests() - first;
            host.destroy(); el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] a change of extend alone edits the map: no new style request, and a layer added through host._map stays`,
            extendEdit.paint === '#0f0' && extendEdit.hidden === 'none' && extendEdit.added && extendEdit.hits === 1 && extendEdit.removed && extendEdit.app && extendEdit.restyles === 0 && extendEdit.requests === 0, JSON.stringify(extendEdit));

        // 3d. The edits of `extend` leave the description as it was, work for two maps with one `extend` object, and give
        // back a source of the style that an extend source replaced (#184).
        const extendCases = await page.evaluate(async renderer => {
            const t = window.t, idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const div = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.02, 40.70], [-73.99, 40.70], [-73.99, 40.72], [-74.02, 40.72], [-74.02, 40.70]]]}};
            const spec = {style: '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer, attribution: false};
            const ext = (color, more = []) => ({sources: {own: {type: 'geojson', data: square}}, layers: [{id: 'own-fill', type: 'fill', source: 'own', paint: {'fill-color': color}}, ...more]});
            const color = h => h._map.getLayer('own-fill')?.paint?.['fill-color'], out = {};
            const red = ext('#f00'), green = ext('#0f0');
            const [a, b] = [div(), div()].map(el => t.lib.createMap(el, {...spec, ...red}));
            await Promise.all([idle(a), idle(b)]);
            a.update({...spec, ...green}); await idle(a);
            a.update({...spec, ...red}); await idle(a);
            out.back = color(a); out.description = red.layers[0].paint['fill-color'];
            b.update({...spec, ...green}); await idle(b);
            out.second = color(b);
            const o = t.lib.createMap(div(), {...spec, sources: {omt: {type: 'geojson', data: square}}}); await idle(o);
            o.update({...spec, sources: undefined, layers: undefined}); await idle(o);
            out.styleSource = o._map.getSource('omt')?.type;
            for (const h of [a, b, o]) h.destroy();
            return out;
        }, renderer);
        check(`[${renderer}] extend edits keep the description, work for two maps with one extend object and give back a style source`,
            extendCases.back === '#f00' && extendCases.description === '#f00' && extendCases.second === '#0f0' && extendCases.styleSource === 'vector', JSON.stringify(extendCases));

        // 3e. Common mistakes: each gives one warning that says what to write, and a correct description gives none.
        const warnings = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), said = [], log = console.warn;
            // (The fallback of renderer 'worker' to the main thread warns where a worker cannot render, #792: not a mistake, #813.)
            console.warn = (...a) => { const m = a.join(' '); if (!m.startsWith('[map-jr-gl] E798 Worker rendering unavailable')) said.push(m); };
            const div = style => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;' + style}));
            const idle = host => new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 8000); });
            const empty = {type: 'FeatureCollection', features: []}, dot = '<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="4"/></svg>';
            const base = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false, onError: () => {}};
            // A correct description, with each of the fields that the checks read.
            const goodEl = div('height:150px'), good = t.lib.createMap(goodEl, {...base, interactiveLayers: ['own-fill'], data: {own: empty}, images: {dot},
                sources: {own: {type: 'geojson', data: empty}}, layers: [{id: 'own-fill', type: 'fill', source: 'own', before: t.style.layers[1].id}]});
            await idle(good);
            await good.queryFeatures({x: 100, y: 75}, {layers: ['own-fill']});
            await good.querySource('own', {x: 100, y: 75}, {radius: 5, geometry: false, zoom: 14});
            await good.queryFeatures([-74.0065, 40.7085], {layers: ['own-fill'], radius: 5});
            await good.querySource('omt', {sourceLayers: ['water']});
            // An application that adds the layer and the source itself in `load`: the ids are compared after that.
            const ownEl = div('height:150px'), own = t.lib.createMap(ownEl, {...base, interactiveLayers: ['later'], data: {'later-source': empty}});
            own.listen('load', () => { own._map.addSource('later-source', {type: 'geojson', data: empty}); own._map.addLayer({id: 'later', type: 'fill', source: 'later-source'}); });
            await idle(own);
            // A container that is hidden, and one that is not in the page yet, when the map is made: no warning for the height.
            const hiddenEl = div('height:150px;display:none'), hidden = t.lib.createMap(hiddenEl, base);
            setTimeout(() => { hiddenEl.style.display = ''; }, 500);
            const lateEl = Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}), late = t.lib.createMap(lateEl, base);
            document.body.appendChild(lateEl);
            await wait(1500);
            const correct = said.splice(0);
            for (const [el, host] of [[ownEl, own], [hiddenEl, hidden], [lateEl, late]]) { host.destroy(); el.remove(); }
            // The same map with mistakes.
            const spec = {...base, interactiveLayers: ['nope'], data: {nosuch: empty},
                images: {dot: '<svg viewBox="0 0 4 4"><rect width="4" height="4" fill="{{fill}}"/></svg>'},
                sources: {icons: {type: 'geojson', data: empty}}, layers: [{id: 'lost', type: 'fill', source: 'missing', before: 'nonexistent'}, {id: 'icons', type: 'symbol', source: 'icons', layout: {'icon-image': ['image', 'dot', {params: {fill: '#d00', colour: '#00d'}}]}},
                    {id: 'labels', type: 'symbol', source: 'icons', layout: {'text-field': ['format', ['image', 'dot', {params: {fill: '#d00', size: '2'}}], {}]}}]};
            const badEl = div('height:150px'), bad = t.lib.createMap(badEl, spec);
            await idle(bad);
            for (let i = 0; i < 2; i++) { // (twice: a warning comes once)
                // (The second time, the template is replaced by one without the slot {{fill}}.)
                bad.update({...spec, antialias: true, initialView: {center: [0, 0], zoom: 2}, images: i ? {dot: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>'} : spec.images});
                await bad.queryFeatures({x: 100, y: 75}, {layers: ['nope']}).catch(() => {});
                await bad.querySource('nope', {x: 100, y: 75}, {layers: ['lost']}).catch(() => {});
                await bad.queryFeatures({x: 100, y: 75}, {sourceLayers: ['water'], sources: ['omt'], radius: 5}).catch(() => {});
                await bad.queryFeatures({layers: ['nope'], radius: 5}).catch(() => {});
                await bad.querySource('omt', {radius: 5, geometry: false, zoom: 14}).catch(() => {});
                await bad.queryFeatures([{x: 0, y: 0}, {x: 100, y: 75}], {radius: 5}).catch(() => {});
            }
            const place = await bad.queryFeatures({lng: -74.0065, lat: 40.7085}).then(() => '', e => e.message);
            const flatEl = div('height:0'), flat = t.lib.createMap(flatEl, base);
            await wait(1500);
            for (const [el, host] of [[goodEl, good], [badEl, bad], [flatEl, flat]]) { host.destroy(); el.remove(); }
            console.warn = log;
            return {correct, said, place};
        }, renderer);
        const expected = ['E0 createMap(): the container has height 0', 'E1 interactiveLayers: the style has no layer "nope"', 'E3 queryFeatures(): the style has no layer "nope"',
            'E4 querySource(): the style has no source "nope"', 'E5 layers: the layer "lost" has before: "nonexistent"', 'E6 layers: the layer "lost" uses the source "missing"', 'E14 images: a layer gives the parameter "colour" to the image "dot"', 'E14 images: a layer gives the parameter "size" to the image "dot"', 'E14 images: a layer gives the parameter "fill" to the image "dot"',
            'E8 update(): "antialias" changed', 'E8 update(): "initialView" changed', 'E12 queryFeatures(): "sourceLayers" is not an option', 'E12 queryFeatures(): "sources" is not an option', 'E13 queryFeatures(): "radius" has an effect only in a query at a point or a position',
            'E13 querySource(): "radius" has an effect only', 'E11 querySource(): "zoom" has an effect only', 'E12 querySource(): "layers" is not an option'];
        check(`[${renderer}] common mistakes: each gives one warning, a wrong place of a query is refused with a message, and a correct description gives no warning`,
            warnings.correct.length === 0 && warnings.said.length === expected.length && expected.every(e => warnings.said.filter(w => w.startsWith('[map-jr-gl] ' + e)).length === 1)
            && warnings.place.startsWith('[map-jr-gl] E9 queryFeatures(): {"lng":-74.0065,"lat":40.7085} is not a place.'), JSON.stringify(warnings));

        // 3f. A style whose root names a projection that the library does not draw: one warning per map, also after setStyle;
        // mercator gives none (#238). The globe gives none for itself (#463), nor for its buildings, which it draws (#1429).
        const proj = await page.evaluate(async renderer => {
            const t = window.t, said = [], log = console.warn;
            console.warn = (...a) => { const m = a.join(' '); if (m.includes('projection')) said.push(m); };
            const div = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const idle = host => new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 8000); });
            const base = {initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false, onError: () => {}};
            const merc = t.lib.createMap(div(), {...base, style: {...t.style, projection: {type: 'mercator'}}});
            await idle(merc);
            const mercSaid = said.length;
            const other = t.lib.createMap(div(), {...base, style: {...t.style, projection: {type: 'EPSG:2193'}}});
            await idle(other);
            other._map.setStyle({...t.style, projection: {type: 'EPSG:2193'}});
            await idle(other);
            const otherSaid = said.splice(0);
            const globe = t.lib.createMap(div(), {...base, style: {...t.style, projection: {type: 'globe'}}});
            await idle(globe);
            globe._map.setStyle({...t.style, projection: {type: 'globe'}});
            await idle(globe);
            console.warn = log;
            merc.destroy(); other.destroy(); globe.destroy();
            return {mercSaid, otherSaid, globeSaid: said};
        }, renderer);
        check(`[${renderer}] a style with the projection "EPSG:2193" writes one warning, "mercator" none, and "globe" none, also for its buildings`,
            proj.mercSaid === 0 && proj.otherSaid.length === 1 && proj.otherSaid[0] === '[map-jr-gl] E238 The style has the projection "EPSG:2193", which is not supported, so the map uses "mercator".'
            && proj.globeSaid.length === 0, JSON.stringify(proj));

        // 3b. A description with no style (only the changed fields) throws at once with a message, and the map is not harmed.
        const partial = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), said = fn => { try { fn(); return ''; } catch (e) { return e.message; } };
            const update = said(() => t.host.update({cursor: 'crosshair'})), none = said(() => t.host.update(undefined));
            const create = said(() => t.lib.createMap(document.createElement('div'), {initialView: {zoom: 2}}));
            await wait(500);
            return {update, none, create, drawn: (await t.host.queryFeatures([{x: 0, y: 0}, {x: 900, y: 600}])).length};
        });
        check(`[${renderer}] a description with no style: update and createMap throw and say what to write, and the map still draws`,
            partial.update.startsWith('[map-jr-gl] E57 update(): the description has no "style".') && partial.update.includes('map.patch({cursor: ') && partial.none.startsWith('[map-jr-gl] E57 update()')
            && partial.create.startsWith('[map-jr-gl] E57 createMap(): the description has no "style".') && partial.drawn > 0 && !errors.length, JSON.stringify({...partial, errors}));

        // 4. Points for a symbol layer (#499): a key of `data` with `points()` and a layer of `layers`. New data is no new
        // style, and data that comes with a change of the layer is not lost.
        const pins = await page.evaluate(async () => {
            // A query that does not settle within 5 s gives a mark that fails the check, so that it cannot hold the run (#997).
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms)), stuck = [];
            const query = (point, step) => Promise.race([t.host.queryFeatures(point, {layers: ['pins']}), wait(5000).then(() => (stuck.push(step), []))]);
            const at = step => query({x: 450, y: 300}, step);
            const centre = t.host.unproject({x: 450, y: 300}), points = list => t.lib.points(list, {lngLat: p => p.lngLat, id: p => p.id, properties: p => ({color: p.color})});
            const layer = layout => ({id: 'pins', type: 'symbol', source: 'pins', layout: {'icon-image': 'disc', 'icon-allow-overlap': true, 'icon-ignore-placement': true, ...layout}});
            t.host.update(t.spec = {...t.spec, images: {disc: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="{{color}}"/></svg>'}, data: {...t.spec.data, pins: points([{id: 1, lngLat: centre, color: '#d00'}])}, layers: [...t.spec.layers ?? [], layer()]});
            await wait(900);
            const one = await at('one'), top = map.getStyle().layers.at(-1).id;
            // Other data: the points move, and the style is the same.
            let restyled = 0;
            const count = () => restyled++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, data: {...t.spec.data, pins: points([{id: 1, lngLat: [centre[0] + 1, centre[1]], color: '#d00'}])}});
            await wait(700);
            const moved = (await at('moved')).length;
            t.host.update(t.spec = {...t.spec, data: {...t.spec.data, pins: points([{id: 1, lngLat: [0, 0]}, {id: 2, lngLat: centre, color: '#00d'}])}});
            await wait(700);
            const back = await at('back'), sameStyle = restyled === 0;
            map.off('style.load', count);
            // Another layout and other data at once: the source gets the data.
            t.host.update(t.spec = {...t.spec, layers: [...t.spec.layers.filter(l => l.id !== 'pins'), layer({'icon-anchor': 'top'})]});
            t.host.update(t.spec = {...t.spec, data: {...t.spec.data, pins: points([{id: 3, lngLat: centre, color: '#0a0'}])}});
            await wait(1200);
            const late = await query({x: 450, y: 310}, 'late');
            const {images: _, ...rest} = t.spec, {pins: __, ...data} = rest.data;
            t.host.update(t.spec = {...rest, data, layers: rest.layers.filter(l => l.id !== 'pins')});
            await wait(700);
            return {one: one.length, id: one[0]?.id, top, moved, back: back.length, index: back[0]?.id, color: back[0]?.properties.color, sameStyle,
                late: late.map(f => f.id + ' ' + f.properties.color).join(), none: !map.getLayer('pins') && !map.getSource('pins'), stuck};
        });
        check(`[${renderer}] points() in data and a symbol layer in layers: the points are features with their ids, new data is no new style, and data that comes with a change of the layer is not lost`,
            pins.one === 1 && pins.id === 1 && pins.top === 'pins' && pins.moved === 0 && pins.back === 1 && pins.index === 2 && pins.color === '#00d' && pins.sameStyle
            && pins.late === '3 #0a0' && pins.none && !pins.stuck.length, JSON.stringify(pins));

        // A key of `data` that names a source of `sources` (#857): the map does not write the data into the source object
        // of the description, so that an update with a copy of the same description is no new style.
        const declared = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, wait = ms => new Promise(r => setTimeout(r, ms));
            const empty = () => ({type: 'FeatureCollection', features: []});
            const point = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            const v = {type: 'geojson', data: empty()};
            t.host.update(t.spec = {...t.spec, sources: {...t.spec.sources, v}, data: {...t.spec.data, v: point}});
            await wait(900);
            let restyled = 0;
            const count = () => restyled++;
            map.on('style.load', count);
            t.host.update(t.spec = {...t.spec, sources: {...t.spec.sources, v: {type: 'geojson', data: empty()}}, data: {...t.spec.data}});
            await wait(700);
            map.off('style.load', count);
            const unchanged = v.data.features.length === 0 && Object.keys(v).length === 2;
            const {v: _, ...sources} = t.spec.sources, {v: __, ...data} = t.spec.data;
            t.host.update(t.spec = {...t.spec, sources, data});
            await wait(500);
            return {restyled, unchanged};
        });
        check(`[${renderer}] data for a source of sources: the source object of the description is unchanged, and an update with an equal description is no new style (#857)`,
            declared.restyled === 0 && declared.unchanged, JSON.stringify(declared));

        {
        // Images: added, replaced and removed by the description. A symbol layer draws a square of 40 pixels at the centre.
        // (The colour of the square is read from a picture of the page, at two places inside the square.)
        const colourAt = async () => page.evaluate(async png => {
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
            c.drawImage(bitmap, 0, 0);
            return [[438, 288], [462, 312]].map(([x, y]) => '#' + [...c.getImageData(x, y, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join(''));
        }, (await page.screenshot()).toString('base64'));
        const shows = async (colour, polls = 40) => { let got; for (let i = 0; i < polls && !(got = await colourAt()).includes(colour); i++) await page.waitForTimeout(150); return got.includes(colour) ? colour : got.join(' '); };
        const images = await page.evaluate(async () => {
            const t = window.t, map = t.host._map, c = t.host.unproject({x: 450, y: 300}), add = map.addImage;
            t.square = colour => `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${colour}"/></svg>`;
            t.added = []; t.imageErrors = [];
            map.addImage = function (name, ...rest) { t.added.push(name); return add.call(this, name, ...rest); };
            const style = {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'square', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
            t.host.update(t.spec = {...t.spec, style, images: {square: t.square('#f0f')}, onError: e => t.imageErrors.push(e.message)});
        });
        const first = await shows('#f0f');
        // The same content in a new object is the same image. Then other content with options: the image is replaced.
        const again = await page.evaluate(() => { const t = window.t, n = t.added.length; t.host.update(t.spec = {...t.spec, images: {square: t.square('#f0f')}}); const same = t.added.length - n;
            t.host.update(t.spec = {...t.spec, images: {square: {image: t.square('#0ff'), width: 40, height: 40}}}); return same; });
        const replaced = await shows('#0ff');
        // Two changes at once: the last one stays, also when the image of the first is ready later.
        await page.evaluate(() => { const t = window.t; t.host.update({...t.spec, images: {square: t.square('#0f0')}}); t.host.update(t.spec = {...t.spec, images: {square: t.square('#00f')}}); });
        const last = await shows('#00f');
        await page.waitForTimeout(500);
        const stays = (await colourAt()).includes('#00f');
        // An image that does not load is an error with the name of the image, and the map goes on. A description without the field removes the images.
        const gone = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            t.host.update(t.spec = {...t.spec, images: {square: t.square('#00f'), lost: '/no-such-image.png'}});
            for (let i = 0; i < 50 && !t.imageErrors.length; i++) await wait(100);
            // (An image that is added and removed at once does not come back when it is ready.)
            t.host.update({...t.spec, images: {...t.spec.images, late: t.square('#f00')}});
            const {images: _, onError: __, ...rest} = t.spec;
            t.host.update(t.spec = rest);
            return {errors: t.imageErrors, has: t.host._map.hasImage('square')};
        });
        await page.waitForTimeout(700);
        const after = await colourAt(), late = await page.evaluate(() => window.t.host._map.hasImage('late'));
        await page.evaluate(() => { const t = window.t; delete t.host._map.addImage; t.host.update(t.spec = {...t.spec, style: t.style}); });
        check(`[${renderer}] images follow the description: added, the same content is not added again, replaced, the last of two changes stays, removed, and an image that does not load is an error`,
            first === '#f0f' && again === 0 && replaced === '#0ff' && last === '#00f' && stays && !gone.has && !late && !after.includes('#00f') && gone.errors.length === 1 && gone.errors[0].startsWith('[map-jr-gl] E20121 images: the image "lost" did not load.'),
            JSON.stringify({first, again, replaced, last, stays, gone, late, after}));

        // Raw pixels of the wrong length are E2233 (#2241), and the image that is right stays.
        const badPixels = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            t.imageErrors.length = 0;
            t.host.update(t.spec = {...t.spec, onError: e => t.imageErrors.push(e.message), images: {square: t.square('#00f'), short: {width: 2, height: 2, data: new Uint8Array(3)}}});
            for (let i = 0; i < 50 && !t.imageErrors.length; i++) await wait(100);
            const out = {errors: [...t.imageErrors], has: t.host._map.hasImage('square')};
            const {images: _, ...rest} = t.spec;
            t.host.update(t.spec = rest);
            return out;
        });
        check(`[${renderer}] raw pixels of the wrong length give onError the message E2233, and the other images stay`,
            badPixels.errors.length === 1 && badPixels.errors[0].startsWith('[map-jr-gl] E2233 addImage("short"): the data has 3 values, but an image of 2×2 needs 16') && badPixels.has,
            JSON.stringify(badPixels));

        // Images of the style in metadata["map-jr:images"] (#495): drawn, replaced by an image of `images` with the same
        // name, kept by an update of `images`, removed with the style, and bounded. A URL goes through transformRequest.
        await page.evaluate(() => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300});
            t.imageErrors = []; t.kinds = [];
            t.withImages = images => ({...t.style, metadata: {...t.style.metadata, 'map-jr:images': images}, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                // (An image of the style is requested when a layer asks for it (#628): the layer `far` asks for the URL.)
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'square', 'icon-allow-overlap': true, 'icon-ignore-placement': true}},
                    {id: 'far', type: 'symbol', source: 'spot', layout: {'icon-image': 'far', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]});
            t.host.update(t.spec = {...t.spec, style: t.withImages({square: t.square('#f80'), unused: t.square('#123'), far: '/no-such-style-image.png', outside: '<svg viewBox="0 0 4 4"><image href="https://example.com/a.png"/></svg>'}),
                transformRequest: (url, kind) => { if (url.includes('no-such-style-image')) t.kinds.push(kind); }, onError: e => t.imageErrors.push(e.message)});
        });
        const ofStyle = await shows('#f80');
        // (#628: the map draws an image of the style when a layer asks for it, and not an image that no layer names.)
        const onDemand = await page.evaluate(() => [window.t.host._map.hasImage('square'), window.t.host._map.hasImage('unused')]);
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, images: {square: t.square('#0f0')}}); });
        const overridden = await shows('#0f0');
        await page.evaluate(() => { const t = window.t, {images: _, ...rest} = t.spec; t.host.update(t.spec = rest); });
        const back = await shows('#f80');
        const styleGone = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), {transformRequest: _, onError: __, ...rest} = t.spec;
            for (let i = 0; i < 30 && t.imageErrors.length < 2; i++) await wait(100);
            const errors = [...t.imageErrors];
            t.host.update(t.spec = {...rest, style: t.style});
            for (let i = 0; i < 30 && t.host._map.hasImage('square'); i++) await wait(100);
            return {errors, kinds: t.kinds, has: t.host._map.hasImage('square')};
        });
        check(`[${renderer}] images of the style in metadata["map-jr:images"]: drawn, replaced by images of the description, removed with the style, an SVG with a reference to another file is left out, and a URL goes through transformRequest as Image`,
            ofStyle === '#f80' && onDemand[0] && !onDemand[1] && overridden === '#0f0' && back === '#f80' && !styleGone.has && styleGone.kinds.includes('Image')
            && styleGone.errors.some(e => e.startsWith('[map-jr-gl] E20495 the style: the image "outside"')) && styleGone.errors.some(e => e.startsWith('[map-jr-gl] E50121 the style: the image "far" did not load')),
            JSON.stringify({ofStyle, onDemand, overridden, back, styleGone}));
        // #2827: a `coalesce` of images asks for each image of the style that it names. (1) It draws an image of the style
        // that only its second part names (no other layer asks for it), after a name that the style does not have and
        // after an image that does not load. (2) With a template with `params` second, it requests the image of the
        // style from a URL first, draws it once it has loaded, and draws the template when that image does not load.
        await page.route(/\/test-2827\//, route => route.request().url().includes('gone') ? route.fulfill({status: 404, body: ''}) : route.fulfill({contentType: 'image/png', body: solidPNG(40, [0x00, 0xff, 0x00])}));
        const fallback = {}, requested = [], seen = request => { if (request.url().includes('/test-2827/')) requested.push(new URL(request.url()).pathname); };
        page.on('request', seen);
        for (const [first, second, colour] of [['not-in-the-style', ['image', 'plate'], '#0af'], ['gone', ['image', 'plate'], '#a0f'],
            ['drop', ['image', 'tpl', {params: {c: '#f60'}}], '#0f0'], ['gone', ['image', 'tpl', {params: {c: '#f60'}}], '#f60']]) {
            await page.evaluate(([first, second, colour]) => {
                const t = window.t, c = t.host.unproject({x: 450, y: 300});
                t.host.update(t.spec = {...t.spec, style: {...t.style, metadata: {...t.style.metadata, 'map-jr:images': {plate: t.square(colour), tpl: t.square('{{c}}'), gone: '/test-2827/gone.png', drop: '/test-2827/drop.png'}},
                    sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                    layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': ['coalesce', ['image', first], second], 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]}});
            }, [first, second, colour]);
            // (A template is drawn while the image of the style loads, so the wait for the image is long: #3109.)
            fallback[first + (second.length > 2 ? '+template' : '')] = await shows(colour, second.length > 2 ? 200 : 40);
        }
        page.off('request', seen);
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.style}); });
        check(`[${renderer}] coalesce of images draws an image of metadata["map-jr:images"] that only its second part names, after a missing image and after an image that does not load (#2827)`,
            fallback['not-in-the-style'] === '#0af' && fallback.gone === '#a0f', JSON.stringify(fallback));
        check(`[${renderer}] coalesce of images with a template with params second requests the image of the style from a URL first and draws it, and draws the template when that image does not load (#2827)`,
            fallback['drop+template'] === '#0f0' && fallback['gone+template'] === '#f60' && requested.includes('/test-2827/drop.png'), JSON.stringify({fallback, requested}));
        // (One request for each style that names an image: the style that replaced one asks for nothing that the old one named, #3290.)
        check(`[${renderer}] each style that names an image of metadata["map-jr:images"] requests it once, and a style that replaces it requests nothing for the old one (#3290)`,
            requested.join() === '/test-2827/gone.png,/test-2827/drop.png,/test-2827/gone.png', JSON.stringify(requested));
        // #3290: a style that replaces another one asks for no image of the style before. The page is blocked for 250 ms after each
        // change, so that what the engine asks for under the old style arrives after the change: `styleimagemissing` of the old
        // style must not fire for the new one, which names no such image.
        const stale = await page.evaluate(async () => {
            const t = window.t, ghosts = [], off = t.host.listen('styleimagemissing', e => e.id === 'ghost-3290' && ghosts.push(e.id));
            let after = 0;
            for (let i = 0; i < 6; i++) {
                const c = t.host.unproject({x: 450, y: 300}), spot = (image, n) => t.host.update(t.spec = {...t.spec, style: {...t.style, metadata: {...t.style.metadata, n},
                    sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                    layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': image, 'icon-allow-overlap': true}}]}});
                spot(['image', 'ghost-3290'], 2 * i);
                await new Promise(r => setTimeout(r, 20 + i * 25));
                spot('plate-3290', 2 * i + 1);
                const end = performance.now() + 250, before = ghosts.length;
                while (performance.now() < end);
                await new Promise(r => setTimeout(r, 400));
                after += ghosts.length - before;
            }
            off();
            t.host.update(t.spec = {...t.spec, style: t.style});
            return {after, all: ghosts.length};
        });
        check(`[${renderer}] a style that replaces another one does not ask for the images that the old style named (#3290)`, stale.after === 0, JSON.stringify(stale));
        // #3290: after a style that fails to load, the map keeps its style and still asks for the images that this style names.
        const kept = await page.evaluate(async () => {
            const t = window.t, ids = [], off = t.host.listen('styleimagemissing', e => ids.push(e.id));
            t.host.update(t.spec = {...t.spec, style: '/test-3290/no-such-style.json'});
            await new Promise(r => setTimeout(r, 600));
            const c = t.host.unproject({x: 450, y: 300});
            t.host.update(t.spec = {...t.spec, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'kept-3290', 'icon-allow-overlap': true}}]}});
            await new Promise(r => setTimeout(r, 1500));
            off();
            t.host.update(t.spec = {...t.spec, style: t.style});
            return ids;
        });
        check(`[${renderer}] after a style that fails to load, the map still asks for the images of the style that it keeps (#3290)`, kept.includes('kept-3290'), JSON.stringify(kept));
        // #3109: the template is drawn while the image of the style is held back. The image is released after the template
        // shows, and the icon must change to it (an icon buffer that drew a later name of a `coalesce` waits for the earlier ones).
        let release;
        const held = new Promise(r => { release = r; });
        await page.route(/\/test-3109\//, async route => { await held; await route.fulfill({contentType: 'image/png', body: solidPNG(40, [0x00, 0xff, 0x00])}); });
        await page.evaluate(() => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300});
            t.host.update(t.spec = {...t.spec, style: {...t.style, metadata: {...t.style.metadata, 'map-jr:images': {tpl: t.square('{{c}}'), late: '/test-3109/late.png'}},
                sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': ['coalesce', ['image', 'late'], ['image', 'tpl', {params: {c: '#f60'}}]], 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]}});
        });
        const beforeLoad = await shows('#f60', 60);
        release();
        const afterLoad = await shows('#0f0', 60);
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.style}); });
        check(`[${renderer}] coalesce of images draws the template first and changes to the image of the style when it has loaded (#3109)`,
            beforeLoad === '#f60' && afterLoad === '#0f0', JSON.stringify({beforeLoad, afterLoad}));

                // #3089: without OffscreenCanvas, several sprite sheets are put into one canvas element of the page.
        {
            const p2 = await browser.newPage({viewport: {width: 600, height: 400}}), errors = [];
            try {
                p2.on('pageerror', e => errors.push(e.message));
                await p2.addInitScript(() => { delete globalThis.OffscreenCanvas; });
                await p2.route(/\/test-sprite-3089\//, route => route.request().url().endsWith('.json')
                    ? route.fulfill({contentType: 'application/json', body: JSON.stringify({box: {x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}})})
                    : route.fulfill({contentType: 'image/png', body: solidPNG(40, [0x88, 0x00, 0xff])}));
                await p2.goto(`${origin}/bench`);
                const r = await p2.evaluate(async () => {
                    const lib = await import('/dist/map-jr-gl.js'), wait = ms => new Promise(r => setTimeout(r, ms)), errs = [];
                    const el = Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'});
                    document.body.appendChild(el);
                    const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, renderer: 'main', attribution: false, onError: e => errs.push(e.message),
                        sprite: [{id: 'a', url: '/test-sprite-3089/a'}, {id: 'b', url: '/test-sprite-3089/b'}]});
                    for (let i = 0; i < 40 && !host._map.hasImage('b:box'); i++) await wait(100);
                    const out = {a: host._map.hasImage('a:box'), b: host._map.hasImage('b:box'), errs, noOffscreen: typeof OffscreenCanvas};
                    host.destroy();
                    return out;
                });
                check(`[${renderer}] without OffscreenCanvas, several sprite sheets load: hasImage is true and there is no error (#3089)`,
                    r.a && r.b && !r.errs.length && !errors.length && r.noOffscreen === 'undefined', JSON.stringify({r, errors}));
            } finally { await p2.close(); }
        }

// A sprite of the description (#495): added to the sprite of the style, its images named `id:name` in icon-image,
        // a relative URL is relative to the page, a sprite that does not load is an error and the other sprite is drawn,
        // and a description without it removes it.
        await page.route(/\/test-sprite-495\//, route => {
            const path = new URL(route.request().url()).pathname;
            if (path.includes('missing')) return route.fulfill({status: 404, body: ''});
            if (path.endsWith('.json')) return route.fulfill({contentType: 'application/json', body: JSON.stringify({box: {x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}})});
            route.fulfill({contentType: 'image/png', body: solidPNG(40, [0x88, 0x00, 0xff])});
        });
        await page.evaluate(() => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300});
            t.imageErrors = [];
            t.host.update(t.spec = {...t.spec, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pins:box', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]},
            sprite: [{id: 'pins', url: '/test-sprite-495/pins'}, {id: 'gone', url: '/test-sprite-495/missing'}], onError: e => t.imageErrors.push(e.message)});
        });
        const ofSprite = await shows('#80f');
        const spriteGone = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), {sprite: _, ...rest} = t.spec;
            for (let i = 0; i < 30 && !t.imageErrors.length; i++) await wait(100);
            const errors = [...t.imageErrors];
            t.host.update(t.spec = rest);
            return errors;
        });
        await page.waitForTimeout(1500);
        const withoutSprite = (await colourAt()).join(' ');
        await page.evaluate(() => { const t = window.t, {onError: _, ...rest} = t.spec; t.host.update(t.spec = {...rest, style: t.style}); });
        check(`[${renderer}] a sprite of the description: added to the sprite of the style and named id:name, a sprite that does not load is an error, and the sprite goes with the field`,
            ofSprite === '#80f' && spriteGone.some(e => e.includes('test-sprite-495/missing')) && !withoutSprite.includes('#80f'),
            JSON.stringify({ofSprite, spriteGone, withoutSprite}));

        // #2672: a stretched icon from a sprite sheet does not show a sliver of the next image of the sheet. The sheet has a green
        // image and a red image side by side, and `icon-text-fit` draws the green one much larger. A pixel that mixes green with red is a sliver.
        // (`icon-size` is not 1, because an icon of size 1 on a still map reads single texels and has no sliver. The icon fades into
        // the map at its edge, as in MapLibre GL JS (#3957): a pixel of green over the beige land has as much blue as red, and a
        // sliver has red and no blue.)
        await page.route(/\/test-sprite-2672\//, route => {
            if (route.request().url().includes('.json')) return route.fulfill({contentType: 'application/json', body: JSON.stringify({a: {x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}, b: {x: 20, y: 0, width: 20, height: 20, pixelRatio: 1}})});
            route.fulfill({contentType: 'image/png', body: halvesPNG(40, 20, [0x00, 0xc0, 0x00], [0xff, 0x00, 0x00])});
        });
        await page.evaluate(() => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300});
            t.host.update(t.spec = {...t.spec, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers.filter(l => l.type !== 'symbol'), {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'sheet:a', 'icon-text-fit': 'both', 'icon-text-fit-padding': [20, 40, 20, 40], 'icon-size': 1.2,
                    'text-field': 'Here', 'text-size': 14, 'icon-allow-overlap': true, 'text-allow-overlap': true}}]}, sprite: [{id: 'sheet', url: '/test-sprite-2672/sheet'}]});
        });
        await page.waitForTimeout(1500);
        const sliver = await page.evaluate(async png => {
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
            c.drawImage(bitmap, 0, 0);
            let green = 0, red = 0;
            for (let y = 240; y < 360; y++) { const d = c.getImageData(350, y, 200, 1).data; for (let i = 0; i < d.length; i += 4) { if (d[i] < 80 && d[i + 1] > 120 && d[i + 2] < 80) green++; if (d[i] > 30 && d[i + 1] > 40 && d[i + 2] < 40 && d[i] > d[i + 2] + 25) red++; } }
            return {green, red};
        }, (await page.screenshot()).toString('base64'));
        check(`[${renderer}] a stretched icon of a sprite sheet shows none of the next image of the sheet at its edge (#2672)`, sliver.green > 2000 && sliver.red === 0, JSON.stringify(sliver));
        await page.evaluate(() => { const t = window.t, {sprite: _, ...rest} = t.spec; t.host.update(t.spec = {...rest, style: t.style}); });

        // #1194: a change of `sprite` alone loads the new sprite files only. The style is not requested again, and a layer that
        // the application added to the map stays (a restyle removes it).
        await page.route(/\/test-sprite-1194\//, route => {
            if (route.request().url().includes('.json')) return route.fulfill({contentType: 'application/json', body: JSON.stringify({box: {x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}})});
            route.fulfill({contentType: 'image/png', body: solidPNG(40, route.request().url().includes('/b.png') ? [0x00, 0xff, 0x00] : [0x88, 0x00, 0xff])});
        });
        await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), c = t.host.unproject({x: 450, y: 300});
            const spot = {sources: {spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [{id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pins:box', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
            t.host.update(t.spec = {...t.spec, style: '/style.json', ...spot, sprite: [{id: 'pins', url: '/test-sprite-1194/a'}]});
            for (let i = 0; i < 100 && !(t.host._map.getStyle()?.sprite && t.host._map.areTilesLoaded()); i++) await wait(100);
            t.host._map.addLayer({id: 'app-added', type: 'background', paint: {'background-opacity': 0}});
        });
        const asked1194 = [], on1194 = r => asked1194.push(new URL(r.url()).pathname);
        page.on('request', on1194);
        const spriteOnly = await page.evaluate(async () => {
            const t = window.t;
            t.host.update(t.spec = {...t.spec, sprite: [{id: 'pins', url: '/test-sprite-1194/b'}]});
            await new Promise(r => setTimeout(r, 1500));
            return {kept: !!t.host._map.getLayer('app-added')};
        });
        page.off('request', on1194);
        spriteOnly.asked = asked1194;
        const spriteSwapped = await shows('#0f0');
        check(`[${renderer}] a change of sprite alone draws the new sprite and does not load the style again (#1194)`,
            spriteSwapped === '#0f0' && spriteOnly.kept && !spriteOnly.asked.some(u => u.includes('style.json')) && spriteOnly.asked.some(u => u.includes('/b.')),
            JSON.stringify({spriteSwapped, spriteOnly}));
        await page.evaluate(() => { const t = window.t, {sprite: _s, sources: _a, layers: _b, ...rest} = t.spec; t.host.update(t.spec = {...rest, style: t.style}); });

        // #1199: an image of metadata["map-jr:images"] takes the place of the sprite image of the same name, and an image
        // of `images` of the description takes the place of both.
        await page.route(/\/test-sprite-1199\//, route => route.request().url().includes('.json')
            ? route.fulfill({contentType: 'application/json', body: JSON.stringify({square: {x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}})})
            : route.fulfill({contentType: 'image/png', body: solidPNG(40, [0x88, 0x00, 0xff])}));
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: {...t.withImages({square: t.square('#f80')}), sprite: location.origin + '/test-sprite-1199/s'}}); });
        const styleOverSprite = await shows('#f80');
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, images: {square: t.square('#0f0')}}); });
        const descriptionOverBoth = await shows('#0f0');
        await page.evaluate(() => { const t = window.t, {images: _, ...rest} = t.spec; t.host.update(t.spec = {...rest, style: t.style}); });
        check(`[${renderer}] an image of metadata["map-jr:images"] takes the place of the sprite image of the same name, and an image of images takes the place of both (#1199)`,
            styleOverSprite === '#f80' && descriptionOverBoth === '#0f0', JSON.stringify({styleOverSprite, descriptionOverBoth}));

        // An image that is an SVG template: each feature gives the slots their values. Two squares, the second 60 pixels to the right.
        // (Of each square, the colour of its upper half and of its lower half is read.)
        const halves = async () => page.evaluate(async png => {
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
            c.drawImage(bitmap, 0, 0);
            return [[450, 290], [450, 310], [510, 290], [510, 310]].map(([x, y]) => '#' + [...c.getImageData(x, y, 1, 1).data.slice(0, 3)].map(v => (v >> 4).toString(16)).join('')).join(' ');
        }, (await page.screenshot()).toString('base64'));
        const becomes = async want => { let got; for (let i = 0; i < 40 && (got = await halves()) !== want; i++) await page.waitForTimeout(150); return got; };
        await page.evaluate(() => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300}), right = t.host.unproject({x: 510, y: 300});
            const point = (id, coordinates, properties) => ({type: 'Feature', id, properties, geometry: {type: 'Point', coordinates}});
            t.tiles = icon => ({...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(1, c, {colour: '#f0f', kind: 'a'}), point(2, right, {colour: '#0ff', kind: 'b'})]}}},
                layers: [...t.style.layers, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': icon, 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]});
            t.imageErrors = []; t.asked = [];
            t.host.listen('styleimagemissing', e => t.asked.push(e.id));
            t.host.update(t.spec = {...t.spec, style: t.tiles('tile'), images: {tile: t.square('{{colour}}')}, onError: e => t.imageErrors.push(e.message)});
        });
        const fromProperties = await becomes('#f0f #f0f #0ff #0ff');
        // `params` of the `image` expression: an expression gives the value of a slot.
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.tiles(['image', 'tile', {params: {colour: ['match', ['get', 'kind'], 'a', '#ff0', '#00f']}}])}); });
        const fromParams = await becomes('#ff0 #ff0 #00f #00f');
        // Another template with the same slots: the variants are drawn again (the upper half is black now).
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, images: {tile: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#000"/><rect y="20" width="40" height="20" fill="{{colour}}"/></svg>'}}); });
        const otherTemplate = await becomes('#000 #ff0 #000 #00f');
        // The state of a feature in a parameter: the tiles are built again when the state changes.
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.tiles(['image', 'tile', {params: {colour: ['case', ['boolean', ['feature-state', 'on'], false], '#f00', '#0f0']}}])}); });
        const stateOff = await becomes('#000 #0f0 #000 #0f0');
        await page.evaluate(() => window.t.host._map.setFeatureState({source: 'spot', id: 2}, {on: true}));
        const stateOn = await becomes('#000 #0f0 #000 #f00');
        // `generateId: true`: each feature's id is its index in the data (0 and 1), replacing the ids 1 and 2 of the data.
        await page.evaluate(() => { const t = window.t, style = t.tiles(['image', 'tile', {params: {colour: ['case', ['boolean', ['feature-state', 'on'], false], '#f00', '#0f0']}}]);
            style.sources.spot.generateId = true; t.host._map.removeFeatureState({source: 'spot'}); t.host.update(t.spec = {...t.spec, style}); });
        const generatedOff = await becomes('#000 #0f0 #000 #0f0');
        await page.evaluate(() => window.t.host._map.setFeatureState({source: 'spot', id: 0}, {on: true}));
        const generatedOn = await becomes('#000 #f00 #000 #0f0');
        check(`[${renderer}] generateId on a GeoJSON source gives each feature its index as its id, and feature state finds it`, generatedOff === '#000 #0f0 #000 #0f0' && generatedOn === '#000 #f00 #000 #0f0', JSON.stringify({generatedOff, generatedOn}));
        // A value with characters of XML is text in the SVG and not markup: the image is drawn, and the map has no error.
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.tiles(['image', 'tile', {params: {colour: ['concat', '#0ff', '"/><rect width="40" height="40" fill="#f00']}}])}); });
        await page.waitForTimeout(1500);
        const unsafe = await halves();
        // A large template that is replaced many times: each variant takes the place in the texture of the variant before
        // it, so the texture does not fill. Then the template goes, and a plain image has its name: the page hears of no
        // image with the name of a variant. A template that is not well-formed gives one error with its name.
        const replaced30 = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const big = n => `<svg viewBox="0 0 40 40" data-n="${n}"><rect width="40" height="40" fill="{{colour}}"/></svg>`;
            t.host.update(t.spec = {...t.spec, style: t.tiles('tile')});
            for (let n = 0; n < 30; n++) { t.host.update(t.spec = {...t.spec, images: {tile: {image: big(n), width: 400, height: 400}}}); await wait(120); }
            await wait(600);
            const full = t.imageErrors.filter(e => e.includes('texture of the images')).length;
            t.host.update(t.spec = {...t.spec, images: {tile: t.square('#0ff')}});
            await wait(600);
            const asked = t.asked.filter(id => id.includes('\u001f')).length, before = t.imageErrors.length;
            t.host.update(t.spec = {...t.spec, images: {tile: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="{{colour}}"></svg>'}});
            for (let i = 0; i < 60 && t.imageErrors.length === before; i++) await wait(100);
            await wait(500);
            return {full, asked, broken: t.imageErrors.slice(before)};
        });
        // A new image that finds no free place makes the map place its images again in an empty texture (#27): two large
        // images fill two rows, the first goes, and a wider one does not fit in its place. The map reports nothing, and
        // the squares that were placed before are drawn from their new places.
        const repack = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), r = devicePixelRatio, before = t.imageErrors.length;
            const block = (w, h) => ({image: `<svg viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#888"/></svg>`, width: w / r, height: h / r});
            const base = {tile: t.square('{{colour}}')};
            t.host.update(t.spec = {...t.spec, style: t.tiles('tile'), images: base});
            await wait(1500);
            t.host.update(t.spec = {...t.spec, images: {...base, a: block(1200, 900), b: block(1200, 900)}});
            await wait(1500);
            t.host.update(t.spec = {...t.spec, images: {...base, b: block(1200, 900)}});
            await wait(800);
            t.host.update(t.spec = {...t.spec, images: {...base, b: block(1200, 900), c: block(1500, 900)}});
            await wait(1500);
            return t.imageErrors.slice(before);
        });
        const afterRepack = await becomes('#f0f #f0f #0ff #0ff');
        check(`[${renderer}] a new image that finds no free place in the texture of the images makes the map place its images again, and they are drawn`,
            repack.length === 0 && afterRepack === '#f0f #f0f #0ff #0ff', JSON.stringify({repack, afterRepack}));
        // More different values than the limit: one error names the image, and the map goes on.
        const many = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), c = t.host.unproject({x: 450, y: 300}), before = t.imageErrors.length;
            const features = Array.from({length: 1040}, (_, i) => ({type: 'Feature', id: i, properties: {n: i}, geometry: {type: 'Point', coordinates: [c[0] + (i % 40 - 20) * 1e-4, c[1] + (Math.floor(i / 40) - 13) * 1e-4]}}));
            const style = {...t.style, sources: {...t.style.sources, lots: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [...t.style.layers, {id: 'lots', type: 'symbol', source: 'lots', layout: {'icon-image': 'tiny', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
            t.host.update(t.spec = {...t.spec, style, images: {tiny: '<svg viewBox="0 0 4 4"><rect width="4" height="4" fill="#00{{n}}"/></svg>'}});
            for (let i = 0; i < 100 && t.imageErrors.length === before; i++) await wait(100);
            await wait(500);
            const errors = t.imageErrors.slice(before), {images: _, onError: __, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            return errors;
        });
        check(`[${renderer}] an image that is an SVG template: slots get the properties of each feature or the params of the image expression (also with feature-state), another template draws the variants again, a value is not markup, and too many variants give one error`,
            fromProperties === '#f0f #f0f #0ff #0ff' && fromParams === '#ff0 #ff0 #00f #00f' && otherTemplate === '#000 #ff0 #000 #00f' && stateOff === '#000 #0f0 #000 #0f0' && stateOn === '#000 #0f0 #000 #f00'
            && !unsafe.includes('#f00') && many.length === 1 && many[0].startsWith('[map-jr-gl] E30121 The image "tiny" has more than 1000 different sets of values')
            && replaced30.full === 0 && replaced30.asked === 0 && replaced30.broken.length === 1 && replaced30.broken[0].startsWith('[map-jr-gl] E40121 The image "tile" cannot be drawn with the values of its slots'),
            JSON.stringify({fromProperties, fromParams, otherTemplate, stateOff, stateOn, unsafe, many, replaced30}));

        // #4541: many variants that load at once are drawn within a budget of time per frame (2 ms). The map draws while
        // the drawings since its last frame took less than the budget, so one drawing can start under the budget and end
        // over it. Each drawing of a variant takes at least 3 ms here, more than the budget, so a frame of the map draws
        // one variant, however fast the machine is. The drawings are counted between two callbacks of requestAnimationFrame
        // of the check. (A count of up to 2 passes: the callback of the check and that of the map share a frame in either
        // order, so one interval of the check can hold the drawings of two frames of the map.) Several drawings in one task
        // are allowed: a fast drawing leaves room in the budget. Before, the variants were drawn as they loaded, many
        // between two frames.
        const burst = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), c = t.host.unproject({x: 450, y: 300});
            const features = Array.from({length: 24}, (_, i) => ({type: 'Feature', id: i, properties: {n: i}, geometry: {type: 'Point', coordinates: [c[0] + (i % 6) * 1e-4, c[1] + Math.floor(i / 6) * 1e-4]}}));
            const style = {...t.style, sources: {...t.style.sources, burst: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [...t.style.layers, {id: 'burst', type: 'symbol', source: 'burst', layout: {'icon-image': 'burst', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
            const frames = [], proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
            let frame = null, counting = true;
            const tick = () => { frame = null; if (counting) requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
            proto.drawImage = function (image, ...rest) {
                if (String(image?.src).includes('burst-4541')) {
                    if (!frame) frames.push(frame = {n: 0});
                    frame.n++;
                    for (const end = performance.now() + 3; performance.now() < end;);
                }
                return draw.call(this, image, ...rest);
            };
            try {
                t.host.update(t.spec = {...t.spec, style, images: {burst: '<svg viewBox="0 0 4 4"><rect width="4" height="4" fill="#000" data-test="burst-4541" data-n="{{n}}"/></svg>'}});
                for (let i = 0; i < 100 && frames.reduce((sum, x) => sum + x.n, 0) < 24; i++) await wait(100);
            } finally {
                proto.drawImage = draw; counting = false;
                const {images: _, ...rest} = t.spec;
                t.host.update(t.spec = {...rest, style: t.style});
            }
            return frames.map(x => x.n);
        });
        check(`[${renderer}] variants of a template that load at once are drawn within a budget of time per frame (#4541)`,
            burst.reduce((sum, n) => sum + n, 0) === 24 && Math.max(...burst) <= 2, JSON.stringify(burst));

        // Icons that need no place among the labels are drawn from buffers of the tiles. The picture is the same as for
        // icons that are placed with the labels (a sort key makes the layer use that way). The style has no labels here:
        // a label is drawn over a placed icon.
        const shot = async view => { await page.evaluate(view => window.t.settle(view), view); return (await page.screenshot()).toString('base64'); };
        await page.evaluate(() => {
            const t = window.t, c = t.host.state.get().view.center;
            let seed = 7; const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
            const features = Array.from({length: 300}, (_, i) => ({type: 'Feature', id: i, properties: {size: 0.6 + (i % 4) * 0.4, turn: i * 17 % 360, alpha: 0.4 + (i % 3) * 0.3},
                geometry: {type: 'Point', coordinates: [c[0] + (rand() - 0.5) * 0.02, c[1] + (rand() - 0.5) * 0.012]}}));
            t.arrows = more => ({...t.style, sources: {...t.style.sources, arrows: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [...t.style.layers.filter(l => l.type !== 'symbol'), {id: 'arrows', type: 'symbol', source: 'arrows', paint: {'icon-opacity': ['get', 'alpha'], 'icon-translate': [7, 3]},
                    layout: {'icon-image': 'arrow', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-anchor': 'top-left', 'icon-offset': [6, -4], 'icon-size': ['get', 'size'], 'icon-rotate': ['get', 'turn'], ...more}}]});
            // (The state has the bearing and the pitch of `view`, and the map is idle and stays idle for a second. The store
            // calls back only on a change, so a map that is already idle counts from now: a change that the map makes
            // without leaving idle would otherwise wait 30 s. The state keeps the view before a moveTo() until the engine
            // reports the new one, and on the macOS runner that report came more than a second late: without the view,
            // the second was counted on the old state, and the picture was taken before the turn (#3621).)
            t.settle = view => new Promise(done => {
                const there = () => { const v = t.host.state.get().view; return !view || Math.abs(v.bearing - view.bearing) < 0.01 && Math.abs(v.pitch - view.pitch) < 0.01; };
                let at = t.host.state.get().idle && there() ? performance.now() : 0;
                const off = t.host.state.subscribe(s => s.idle, idle => { at = idle && there() ? performance.now() : 0; });
                const timer = setInterval(() => { if (!at && t.host.state.get().idle && there()) at = performance.now(); if (at && performance.now() - at > 1000) { clearInterval(timer); off(); done(); } }, 100);
                setTimeout(done, 30000);
            });
            t.host.moveTo({bearing: 0, pitch: 0}); // (an earlier test turned the map)
            t.host.update(t.spec = {...t.spec, style: t.arrows({}), images: {arrow: '<svg viewBox="0 0 24 30"><path d="M12 1 23 29 12 22 1 29z" fill="#d6453d" stroke="#fff" stroke-width="1.5"/></svg>'}});
        });
        // (While the map moves, the engine says how many icons it placed among the labels: none of those of the buffers.)
        await page.evaluate(() => { const t = window.t; t.placed = []; t.host.listen('stats', e => t.placed.push(e.labels)); });
        const flat = await shot({bearing: 0, pitch: 0});
        // (The count starts when the new style has settled: a `stats` of the first frames after the update also counts
        // the labels of the style before while they fade out. The first count was 25 on the macOS Firefox runner; #4052.)
        await page.evaluate(() => window.t.placed.splice(0));
        // (A turn in one step: the frame of the turn keeps the old order of the icons, and the frame after it, which
        // nothing else asks for, has the order of symbol-z-order.)
        await page.evaluate(() => window.t.host.moveTo({bearing: 40, pitch: 50}));
        const jumped = await shot({bearing: 40, pitch: 50});
        await page.evaluate(() => window.t.host.moveTo({bearing: 0, pitch: 0}));
        await shot({bearing: 0, pitch: 0});
        await page.evaluate(() => window.t.host.moveTo({bearing: 40, pitch: 50, duration: 2500}));
        const tilted = await shot({bearing: 40, pitch: 50});
        const placedFromBuffers = await page.evaluate(() => window.t.placed.splice(0));
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, style: t.arrows({'symbol-sort-key': 1})}); });
        const tiltedPlaced = await shot({bearing: 40, pitch: 50});
        await page.evaluate(() => window.t.placed.splice(0));
        await page.evaluate(() => window.t.host.moveTo({bearing: 0, pitch: 0, duration: 2500}));
        const flatPlaced = await shot({bearing: 0, pitch: 0});
        const placedWithLabels = await page.evaluate(() => window.t.placed.splice(0));
        const same = await page.evaluate(async pairs => {
            const pixels = async png => { const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d'); c.drawImage(bitmap, 0, 0); return c.getImageData(0, 0, bitmap.width, bitmap.height).data; };
            const out = [];
            for (const [a, b] of pairs) {
                const A = await pixels(a), B = await pixels(b);
                let different = 0, red = 0;
                for (let i = 0; i < A.length; i += 4) { if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 48) different++; if (A[i] > 150 && A[i + 1] < 130 && A[i + 2] < 120) red++; }
                out.push({different, red});
            }
            const t = window.t, {images: _, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            return out;
        }, [[flat, flatPlaced], [tilted, tiltedPlaced], [jumped, tiltedPlaced]]);
        // (Some pixels can differ: the two ways round the place of an icon at different points of the calculation.)
        check(`[${renderer}] icons from the buffers of the tiles are drawn as icons that are placed with the labels: on a flat map, on a turned and tilted map and after a turn in one step, with a size, a turn and an opacity for each feature`,
            same.every(p => p.red > 3000 && p.different < 60), JSON.stringify(same));
        check(`[${renderer}] the engine places no icon among the labels when the tiles have the icons in buffers (and it places them when they are not)`,
            placedFromBuffers.length > 0 && placedFromBuffers.every(n => n === 0) && placedWithLabels.length > 0 && placedWithLabels.every(n => n > 0), JSON.stringify({placedFromBuffers, placedWithLabels}));

        // A question for drawn features finds a feature of a symbol layer where its icon is drawn. The icon is a square of
        // 40 pixels that stands on its point (the anchor is `bottom`), at the centre of the map.
        const reach = await page.evaluate(async () => {
            const t = window.t, c = t.host.unproject({x: 450, y: 300}), wait = ms => new Promise(r => setTimeout(r, ms));
            const point = {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: c}};
            // (`text`: a layer with a label at the point, 'above' or 'below' the layer of the icon.)
            t.spot = (icon, text, data = point) => { const label = {id: 'spot-text', type: 'symbol', source: 'spot', layout: {'text-field': 'Here', 'text-size': 14}};
                return {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data}}, layers: [...t.style.layers.filter(l => l.type !== 'symbol'), ...(text === 'below' ? [label] : []),
                    {id: 'spot-icon', type: 'symbol', source: 'spot', layout: {'icon-image': 'square', 'icon-allow-overlap': true, ...icon}}, ...(text === 'above' ? [label] : [])]}; };
            const found = async (icon, places) => {
                t.host.update(t.spec = {...t.spec, style: t.spot(icon, false), images: {square: t.square('#f0f')}});
                await wait(300); await t.settle();
                const out = [];
                for (const [dx, dy] of places) out.push((await t.host.queryFeatures({x: 450 + dx, y: 300 + dy}, {layers: ['spot-icon']})).length);
                return out.join('');
            };
            // Above the point, below it, at the side inside the icon, and at the side outside it. Each point is 5 px or more
            // from the edge of the box with its padding (the large icon reaches 44 or 45 px to the side, by the width; #3622).
            const places = [[0, -32], [0, 32], [15, -20], [30, -20]];
            const out = {bottom: await found({'icon-anchor': 'bottom', 'icon-ignore-placement': true}, places), top: await found({'icon-anchor': 'top', 'icon-ignore-placement': true}, places),
                placed: await found({'icon-anchor': 'bottom', 'symbol-sort-key': 1}, places), large: await found({'icon-anchor': 'bottom', 'icon-size': 2}, [[0, -70], [35, -40], [55, -40]])};
            // Each feature is tested with its own icon: a small icon (a quarter of the size, 10 pixels) beside a large one
            // (four times the size) is found on its own picture only. Two icons at one place: the one that is drawn on top is first.
            const right = t.host.unproject({x: 650, y: 300}), at = (id, coordinates, s) => ({type: 'Feature', id, properties: {s}, geometry: {type: 'Point', coordinates}});
            t.host.update(t.spec = {...t.spec, style: t.spot({'icon-size': ['get', 's'], 'icon-ignore-placement': true}, false, {type: 'FeatureCollection', features: [at(1, c, 0.25), at(2, right, 4), at(3, c, 0.25)]})});
            await wait(300); await t.settle();
            const ask = async (x, y) => (await t.host.queryFeatures({x, y}, {layers: ['spot-icon']})).map(f => f.id).join();
            out.own = [await ask(450, 300), await ask(450 + 4, 300 - 4), await ask(450 + 12, 300), await ask(450, 300 - 30), await ask(650 - 70, 300 + 70), await ask(650 + 90, 300)].join('|');
            return out;
        });
        check(`[${renderer}] a question for drawn features finds a feature of a symbol layer where its icon is drawn: for each anchor, for an icon from a buffer and a placed icon, and for a larger icon`,
            reach.bottom === '1010' && reach.top === '0100' && reach.placed === '1010' && reach.large === '110' && reach.own === '3,1|3,1|||2|', JSON.stringify(reach));

        // Each symbol layer draws its icons and then its text, in the order of the layers, as in MapLibre GL JS (#2750): a
        // green letter of 20 pixels in an earlier layer is hidden by the square of 40 pixels of a later layer at the same
        // point, and shows when its layer comes after the icon. (A sort key places the icon with the labels.)
        const layered = {};
        for (const text of ['below', 'above']) {
            await page.evaluate(async text => {
                const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), style = t.spot({'symbol-sort-key': 1}, text);
                for (const L of style.layers) if (L.id === 'spot-text') { L.layout = {...L.layout, 'text-field': 'x', 'text-size': 20, 'text-allow-overlap': true, 'text-ignore-placement': true}; L.paint = {'text-color': '#0f0'}; }
                t.host.update(t.spec = {...t.spec, style, images: {square: t.square('#f0f')}});
                await wait(300); await t.settle();
            }, text);
            const png = (await page.screenshot()).toString('base64');
            layered[text] = await page.evaluate(async png => {
                const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
                c.drawImage(bitmap, 0, 0);
                const d = c.getImageData(0, 0, bitmap.width, bitmap.height).data;
                let green = 0, magenta = 0;
                for (let i = 0; i < d.length; i += 4) { if (d[i] < 80 && d[i + 1] > 180 && d[i + 2] < 80) green++; if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] > 200) magenta++; }
                return {green, magenta};
            }, png);
        }
        check(`[${renderer}] each symbol layer draws its icons and then its text in the order of the layers: the icon of a later layer hides the text of an earlier one, and the text of a later layer is drawn over the icon (#2750)`,
            layered.below.magenta > 1000 && layered.below.green === 0 && layered.above.magenta > 1000 && layered.above.green > 20, JSON.stringify(layered));
        // An icon that the tiles have in buffers (no sort key) is drawn in the order of its layer too (#2754): a label of a
        // third layer, 200 pixels to the right, puts the layer of the square among the layers with labels.
        await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), style = t.spot({'icon-ignore-placement': true}, 'below');
            for (const L of style.layers) if (L.id === 'spot-text') { L.layout = {...L.layout, 'text-field': 'x', 'text-size': 20, 'text-allow-overlap': true, 'text-ignore-placement': true}; L.paint = {'text-color': '#0f0'}; }
            style.sources.far = {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject({x: 650, y: 300})}}};
            style.layers.push({id: 'far-text', type: 'symbol', source: 'far', layout: {'text-field': 'Far', 'text-size': 14}});
            t.host.update(t.spec = {...t.spec, style, images: {square: t.square('#f0f')}});
            await wait(300); await t.settle();
        });
        const bufferedPng = (await page.screenshot()).toString('base64');
        const bufferedCount = await page.evaluate(async png => {
            const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
            c.drawImage(bitmap, 0, 0);
            const d = c.getImageData(0, 0, bitmap.width, bitmap.height).data;
            let green = 0, magenta = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] < 80 && d[i + 1] > 180 && d[i + 2] < 80) green++; if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] > 200) magenta++; }
            return {green, magenta};
        }, bufferedPng);
        check(`[${renderer}] an icon that the tiles have in buffers hides the text of an earlier layer when a later layer has labels (#2754)`,
            bufferedCount.magenta > 1000 && bufferedCount.green === 0, JSON.stringify(bufferedCount));

        // An icon is found on its collision box, which has `icon-padding` around the picture, as in MapLibre GL JS (#2038).
        // The square of 40 pixels stands on its point: its sides are 20 pixels left and right of the point.
        const padded = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const found = async (icon, places) => {
                t.host.update(t.spec = {...t.spec, style: t.spot({'icon-anchor': 'bottom', 'icon-ignore-placement': true, ...icon}, false), images: {square: t.square('#f0f')}});
                await wait(300); await t.settle();
                const out = [];
                for (const [dx, dy] of places) out.push((await t.host.queryFeatures({x: 450 + dx, y: 300 + dy}, {layers: ['spot-icon'], radius: 0})).length);
                return out.join('');
            };
            // (A question at a point with no radius. The default padding is 2 pixels; a padding of 10 on each side; 20 on the left only; 30 from an expression.)
            return {default: await found({}, [[21, -20], [23, -20]]), ten: await found({'icon-padding': 10}, [[28, -20], [32, -20], [0, -48], [0, 8], [0, 12]]),
                left: await found({'icon-padding': [0, 0, 0, 20]}, [[-38, -20], [-42, -20], [21, -20]]),
                expression: await found({'icon-padding': ['coalesce', ['get', 'none'], 30]}, [[48, -20], [52, -20]])};
        });
        check(`[${renderer}] a question for drawn features finds an icon in its icon-padding, as MapLibre GL JS does: the default of 2 pixels, one number, four sides and an expression (#2038)`,
            padded.default === '10' && padded.ten === '10110' && padded.left === '100' && padded.expression === '10', JSON.stringify(padded));

        // The same question with `icon-offset` (#2029). The offset turns with `icon-rotate`: with a turn of 90 degrees an
        // offset of 40 pixels up puts the icon 40 pixels to the right. A layer with `icon-offset` draws its icon without the
        // perspective ratio of a tilted map, and its collision box keeps the ratio, as in MapLibre GL JS (#2168). Near the
        // bottom of the map the ratio is 1.24, so the icon of 40 pixels, with the default icon-padding of 2 pixels and the
        // radius of 3 pixels of the question, is found 27 pixels from its point and not 33 pixels from it (without the
        // ratio the box reached 25 pixels).
        const offsetReach = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const found = async (icon, places, pitch = 0) => {
                t.host.moveTo({bearing: 0, pitch});
                t.host.update(t.spec = {...t.spec, style: t.spot(icon, false, {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject({x: 450, y: pitch ? 550 : 300})}}), images: {square: t.square('#f0f')}});
                await wait(300); await t.settle();
                const out = [];
                for (const [x, y] of places) out.push((await t.host.queryFeatures({x, y}, {layers: ['spot-icon']})).length);
                return out.join('');
            };
            // At the turned place of the icon, and at the place where the offset would put it without the turn.
            const turned = [[490, 300], [450, 260]], tilted = [[450 + 27, 550], [450 + 33, 550]];
            const rotate = {'icon-rotate': 90, 'icon-offset': [0, -40], 'icon-ignore-placement': true}, still = {'icon-offset': [0, 0], 'icon-ignore-placement': true};
            const out = {turned: await found(rotate, turned), turnedPlaced: await found({...rotate, 'symbol-sort-key': 1}, turned),
                tilted: await found(still, tilted, 60), tiltedPlaced: await found({...still, 'symbol-sort-key': 1}, tilted, 60)};
            t.host.moveTo({bearing: 0, pitch: 0});
            return out;
        });
        check(`[${renderer}] a question for drawn features finds an icon with icon-offset where it is drawn: the offset turns with icon-rotate, and on a tilted map the box has the perspective ratio of its collision box`,
            offsetReach.turned === '10' && offsetReach.turnedPlaced === '10' && offsetReach.tilted === '10' && offsetReach.tiltedPlaced === '10', JSON.stringify(offsetReach));

        // A feature of a symbol layer with text only is found on the box of its text, as in MapLibre GL JS, and not near
        // its point outside that box (#199). The text starts at the point (`text-anchor: left`) and is about 200 pixels long.
        const onText = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), c = t.host.unproject({x: 450, y: 300});
            t.host.update(t.spec = {...t.spec, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: c}}}},
                layers: [...t.style.layers.filter(l => l.type !== 'symbol'), {id: 'spot-text', type: 'symbol', source: 'spot', layout: {'text-field': 'A long name for a crag', 'text-size': 20, 'text-anchor': 'left', 'text-max-width': 30, 'text-allow-overlap': true}}]}});
            await wait(300); await t.settle();
            const out = [];
            // On the text near its start, in its middle; then before the point, above the text, and past its end.
            for (const [dx, dy] of [[20, 0], [150, 5], [-8, 0], [60, -30], [400, 0]]) out.push((await t.host.queryFeatures({x: 450 + dx, y: 300 + dy}, {layers: ['spot-text']})).length);
            return out.join('');
        });
        check(`[${renderer}] a question for drawn features finds a feature of a symbol layer with text only on the box of its text, and not outside it`, onText === '11000', onText);

        // A label of a layer below the layer of an icon from a buffer keeps away from the icon, unless the layer of the icon
        // has `icon-ignore-placement`. A label of a layer above it is placed first and shows, as with a placed icon. The
        // text is at the point of the icon. (While the map moves, the engine says how many labels it placed. The number of
        // these reports depends on the frame rate, so the check compares the distinct counts and not the list (#1061).)
        const avoided = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const placed = async (icon, text) => {
                t.host.update(t.spec = {...t.spec, style: t.spot({'icon-anchor': 'center', ...icon}, text)});
                await wait(300); await t.settle();
                t.placed.length = 0;
                t.host.moveTo({bearing: 20, duration: 1800}); await wait(2200);
                t.host.moveTo({bearing: 0}); await wait(300);
                return [...new Set(t.placed.splice(0))].join();
            };
            const out = {avoid: await placed({}, 'below'), ignore: await placed({'icon-ignore-placement': true}, 'below'), above: await placed({}, 'above')};
            const {images: _, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            return out;
        });
        check(`[${renderer}] a label of a layer below keeps away from an icon from a buffer, and not when the layer of the icon has icon-ignore-placement; a label of a layer above shows`,
            avoided.avoid === '0' && avoided.ignore === '1' && avoided.above === '1', JSON.stringify(avoided));

        // The space of an icon from a buffer has `icon-padding` added before the icon is turned, as in MapLibre GL JS
        // (#1734, #2038). The square of 40 pixels at the centre is turned by 90 degrees and has a padding of 50 on its
        // left, which the turn puts above it: a label 50 pixels left of the icon shows, and a label 60 pixels above it does not.
        const turnedSpace = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const placed = async at => {
                const data = {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject({x: 450, y: 300})}},
                    {type: 'Feature', id: 2, properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject(at)}}]};
                t.host.update(t.spec = {...t.spec, images: {square: t.square('#f0f')}, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data}}, layers: [...t.style.layers.filter(l => l.type !== 'symbol'),
                    {id: 'spot-text', type: 'symbol', source: 'spot', filter: ['==', ['id'], 2], layout: {'text-field': 'Here', 'text-size': 14}},
                    {id: 'spot-icon', type: 'symbol', source: 'spot', filter: ['==', ['id'], 1], layout: {'icon-image': 'square', 'icon-allow-overlap': true, 'icon-rotate': 90, 'icon-padding': [0, 0, 0, 50]}}]}});
                await wait(300); await t.settle();
                t.placed.length = 0;
                t.host.moveTo({bearing: 20, duration: 1800}); await wait(2200);
                t.host.moveTo({bearing: 0}); await wait(300);
                return [...new Set(t.placed.splice(0))].join();
            };
            const out = {left: await placed({x: 400, y: 300}), above: await placed({x: 450, y: 240})};
            const {images: _, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            return out;
        });
        check(`[${renderer}] the space of an icon from a buffer has icon-padding added before icon-rotate turns it, as in MapLibre GL JS`,
            turnedSpace.left === '1' && turnedSpace.above === '0', JSON.stringify(turnedSpace));

        // The space of an icon from a buffer whose layer has `icon-offset` has the perspective ratio of a tilted map, as its
        // collision box has in placement and in MapLibre GL JS, though the icon is drawn without it (#2168). At pitch 60 near
        // the bottom of the map the ratio is 1.24: the square of 40 pixels takes 24.8 pixels on each side of its point, and
        // the square of a layer below, 47 pixels to the right, overlaps it and is hidden (without the ratio it showed from
        // 44.8 pixels on). At 52 pixels it shows.
        const tiltedSpace = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            t.host.moveTo({bearing: 0, pitch: 60}); await wait(300);
            const shown = async gap => {
                const data = {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject({x: 450, y: 550})}},
                    {type: 'Feature', id: 2, properties: {}, geometry: {type: 'Point', coordinates: t.host.unproject({x: 450 + gap, y: 550})}}]};
                t.host.update(t.spec = {...t.spec, images: {square: t.square('#f0f')}, style: {...t.style, sources: {...t.style.sources, spot: {type: 'geojson', data}}, layers: [...t.style.layers.filter(l => l.type !== 'symbol'),
                    {id: 'spot-below', type: 'symbol', source: 'spot', filter: ['==', ['id'], 2], layout: {'icon-image': 'square', 'icon-padding': 0}},
                    {id: 'spot-icon', type: 'symbol', source: 'spot', filter: ['==', ['id'], 1], layout: {'icon-image': 'square', 'icon-allow-overlap': true, 'icon-offset': [0, 0], 'icon-padding': 0}}]}});
                await wait(300); await t.settle();
                return (await t.host.queryFeatures({x: 450 + gap, y: 550}, {layers: ['spot-below']})).length;
            };
            const out = {near: await shown(47), far: await shown(52)};
            const {images: _, ...rest} = t.spec;
            t.host.update(t.spec = {...rest, style: t.style});
            t.host.moveTo({bearing: 0, pitch: 0});
            return out;
        });
        check(`[${renderer}] the space of an icon from a buffer with icon-offset has the perspective ratio of a tilted map, as its collision box in MapLibre GL JS`,
            tiltedSpace.near === 0 && tiltedSpace.far === 1, JSON.stringify(tiltedSpace));
        }

        // GeoJSON data apart from the style: it goes to its source alone, and stays over a new style.
        const data = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), c = t.host.state.get().view.center;
            const idle = () => new Promise(r => { let at = t.host.state.get().idle ? performance.now() : 0; const off = t.host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const points = n => ({type: 'FeatureCollection', features: Array.from({length: n}, (_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [c[0] + (i - n / 2) * 0.002, c[1]]}}))});
            // (A point at the edge of a tile is in two tiles: the points are counted by their number. The data gets time to come.)
            const once = async () => new Set((await t.host.queryFeatures([{x: 0, y: 0}, {x: 900, y: 600}], {layers: ['test-points']})).map(f => f.properties.i)).size;
            const count = async want => { let n = -1; for (let i = 0; i < 40 && (n = await once()) !== want; i++) await wait(150); return n; };
            const withSource = extra => ({...t.style, sources: {...t.style.sources, pts: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
                layers: [...t.style.layers, {id: 'test-points', type: 'circle', source: 'pts', paint: {'circle-radius': 6, 'circle-color': extra}}]});
            t.host.update(t.spec = {...t.spec, style: withSource('#f00'), data: {pts: points(3)}});
            await wait(300); await idle();
            const three = await count(3);
            t.host.update(t.spec = {...t.spec, data: {pts: points(5)}});
            await wait(300); await idle();
            const five = await count(5);
            t.host.update(t.spec = {...t.spec, style: withSource('#00f')}); // a new style: the data must stay
            await wait(300); await idle();
            await wait(500);
            const kept = await count(5);
            t.host.update(t.spec = {...t.spec, style: t.style, data: undefined});
            await wait(300); await idle();
            return {three, five, kept};
        });
        check(`[${renderer}] GeoJSON data apart from the style follows the description, and stays over a new style`, data.three === 3 && data.five === 5 && data.kept === 5, JSON.stringify(data));

        // Additions to a style from a URL: a layer below another, changed and removed by the description.
        const extend = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), box = [{x: 0, y: 0}, {x: 900, y: 600}];
            const count = async (id, want) => { let n = -1; for (let i = 0; i < 40 && ((n = (await t.host.queryFeatures(box, {layers: [id]})).length) > 0) !== want; i++) await wait(150); return n > 0; };
            const layer = id => ({sources: {extra: t.style.sources.omt}, layers: [{id, type: 'fill', source: 'extra', 'source-layer': 'water', before: 'road', paint: {'fill-color': '#f0f'}}]});
            t.host.update(t.spec = {...t.spec, style: location.origin + '/style.json', ...layer('ext-a')});
            const a = await count('ext-a', true), order = t.host._map.getStyle().layers.map(l => l.id), below = order.indexOf('ext-a') === order.indexOf('road') - 1;
            t.host.update(t.spec = {...t.spec, ...layer('ext-b')});
            const b = await count('ext-b', true), aGone = !(await count('ext-a', false));
            t.host.update(t.spec = {...t.spec, style: t.style, sources: undefined, layers: undefined});
            await wait(500);
            return {a, below, b, aGone, left: t.host._map.getStyle().layers.some(l => l.id.startsWith('ext-'))};
        });
        check(`[${renderer}] extend adds sources and layers to a style from a URL, and follows the description`, extend.a && extend.below && extend.b && extend.aGone && !extend.left, JSON.stringify(extend));

        // Controls: added and removed by the description.
        const controls = await page.evaluate(async () => {
            const t = window.t, {navigation, scale} = await import('/dist/controls.js'), count = () => document.querySelectorAll('#host .map-jr-ctrl-compass, #host .map-jr-ctrl-scale').length;
            // The control classes load with import() when the map adds the first control (#160).
            const settle = () => new Promise(r => setTimeout(r, 50));
            t.host.update(t.spec = {...t.spec, controls: [navigation(), scale({position: 'bottom-left'})]});
            for (let i = 0; i < 40 && count() < 2; i++) await settle();
            const two = count();
            t.host.update(t.spec = {...t.spec, controls: [navigation(), scale({position: 'bottom-left'})]}); // made again, the same content
            await settle();
            const still = count();
            t.host.update(t.spec = {...t.spec, controls: [scale({position: 'bottom-left'})]});
            await settle();
            const one = count();
            t.host.update(t.spec = {...t.spec, controls: undefined});
            await settle();
            return {two, still, one, none: count()};
        });
        check(`[${renderer}] controls follow the description`, controls.two === 2 && controls.still === 2 && controls.one === 1 && controls.none === 0, JSON.stringify(controls));

        // An item of "controls" with no "key" is left out with a warning, and the other items stay (#3280).
        const keyless = await page.evaluate(async () => {
            const t = window.t, {navigation} = await import('/dist/controls.js');
            const warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(String(a[0]));
            let error = null;
            try {
                try { t.host.update(t.spec = {...t.spec, controls: [{}, null, navigation()]}); } catch (e) { error = String(e); }
                await new Promise(r => setTimeout(r, 300));
            } finally { console.warn = warn; }
            const n = document.querySelectorAll('#host .map-jr-ctrl-compass').length;
            t.host.update(t.spec = {...t.spec, controls: undefined});
            return {error, n, warned: warned.filter(w => w.includes('E3280'))};
        });
        check(`[${renderer}] a controls item without a key is left out with E3280`, !keyless.error && keyless.n === 1 && keyless.warned.length === 2, JSON.stringify(keyless));

        // A control that the list has twice is shown once, and the development build warns once for it (#1195).
        const duplicate = await page.evaluate(async () => {
            const t = window.t, {navigation, scale, custom} = await import('/dist/controls.js');
            const warned = [], warn = console.warn;
            console.warn = (...a) => warned.push(String(a[0]));
            try {
                const spec = () => [navigation(), scale(), navigation(), custom({key: 'own', element: document.createElement('div')}), custom({key: 'own', element: document.createElement('div')})];
                t.host.update(t.spec = {...t.spec, controls: spec()});
                t.host.update(t.spec = {...t.spec, controls: spec()}); // the same list again: no second warning
                const said = () => warned.filter(w => w.startsWith('[map-jr-gl] E1195 controls:'));
                const count = () => document.querySelectorAll('#host .map-jr-ctrl-compass').length;
                for (let i = 0; i < 40 && (said().length < 2 || !count()); i++) await new Promise(r => setTimeout(r, 50));
                await new Promise(r => setTimeout(r, 100));
                const compasses = count();
                t.host.update(t.spec = {...t.spec, controls: undefined});
                return {said: said(), compasses};
            } finally { console.warn = warn; }
        });
        check(`[${renderer}] a duplicate control is shown once and warns once in the development build, naming the control (#1195)`,
            duplicate.said.length === 2 && duplicate.said.some(w => w.includes('navigation() is in the list twice') && w.includes('Remove the second navigation()'))
            && duplicate.said.some(w => w.includes('the key "own"')) && duplicate.compasses === 1, JSON.stringify(duplicate));

        // Two custom() items with one key and different positions: the first wins and stays through later changes of controls (#1662).
        const samePair = await page.evaluate(async () => {
            const t = window.t, {custom, scale} = await import('/dist/controls.js'), warn = console.warn;
            console.warn = () => {};
            try {
                let added = 0, removed = 0;
                const own = {onAdd: () => { added++; return Object.assign(document.createElement('div'), {className: 'own-pair'}); }, onRemove: () => { removed++; document.querySelector('#host .own-pair')?.remove(); }};
                const list = more => [custom({key: 'pair', position: 'top-left', ...own}), custom({key: 'pair', position: 'bottom-right', ...own}), ...more];
                t.host.update(t.spec = {...t.spec, controls: list([])});
                const first = document.querySelector('#host .own-pair');
                t.host.update(t.spec = {...t.spec, controls: list([scale()])});
                t.host.update(t.spec = {...t.spec, controls: list([])});
                await new Promise(r => setTimeout(r, 50));
                const now = document.querySelector('#host .own-pair'), r = {added, removed, same: !!first && first === now, corner: now?.parentElement?.className.match(/ctrl-(top|bottom)-(left|right)/)?.[0]};
                t.host.update(t.spec = {...t.spec, controls: undefined});
                return r;
            } finally { console.warn = warn; }
        });
        check(`[${renderer}] of two custom() controls with one key and different positions, the first is placed once and stays when controls change (#1662)`,
            samePair.added === 1 && samePair.removed === 0 && samePair.same && samePair.corner?.endsWith('top-left'), JSON.stringify(samePair));

        // Without `position`, a control goes to its own default corner: the bottom left for `scale()`, else the top right (#1197).
        const corners = await page.evaluate(async () => {
            const t = window.t, {navigation, scale} = await import('/dist/controls.js');
            const settle = () => new Promise(r => setTimeout(r, 50));
            t.host.update(t.spec = {...t.spec, controls: [navigation(), scale()]});
            for (let i = 0; i < 40 && !document.querySelector('#host .map-jr-ctrl-scale'); i++) await settle();
            await settle();
            const where = sel => document.querySelector(sel)?.closest('[class*="ctrl-top-"],[class*="ctrl-bottom-"]')?.className.match(/ctrl-(top|bottom)-(left|right)/)?.[0];
            const r = {scale: where('#host .map-jr-ctrl-scale'), nav: where('#host .map-jr-ctrl-compass')};
            t.host.update(t.spec = {...t.spec, controls: undefined});
            await settle();
            return r;
        });
        check(`[${renderer}] scale() without position goes to the bottom left, navigation() to the top right`, corners.scale?.endsWith('bottom-left') && corners.nav?.endsWith('top-right'), JSON.stringify(corners));

        // `locale` gives the texts of the controls, and a change adds the controls again with the new texts (#685).
        const locale = await page.evaluate(async () => {
            const t = window.t, {navigation} = await import('/dist/controls.js');
            const settle = () => new Promise(r => setTimeout(r, 50)), label = () => document.querySelector('#host .map-jr-ctrl-zoom-in')?.getAttribute('aria-label');
            t.host.update(t.spec = {...t.spec, controls: [navigation()], locale: {'NavigationControl.ZoomIn': 'Zoom avant', 'Map.Title': 'Carte'}});
            for (let i = 0; i < 40 && !label(); i++) await settle();
            const fr = label(), canvas = () => document.querySelector('#host canvas')?.getAttribute('aria-label'), frCanvas = canvas();
            // An open popup takes the texts of a new locale too (#748). (A marker of this entry has the element of the user, and no text of its own.)
            const at = t.host.state.get().view.center, popup = t.host.overlay(document.createElement('div'), {lngLat: at, popup: true, onClose() {}});
            t.host.update(t.spec = {...t.spec, locale: {'NavigationControl.ZoomIn': 'Hineinzoomen', 'Popup.Close': 'Popup schließen'}});
            await settle();
            const de = label(), closer = document.querySelector('#host .map-jr-popup-close-button')?.getAttribute('aria-label');
            popup.remove();
            t.host.update(t.spec = {...t.spec, locale: undefined});
            await settle();
            const en = label(), enCanvas = canvas();
            t.host.update(t.spec = {...t.spec, controls: undefined});
            await settle();
            return {fr, de, en, closer, frCanvas, enCanvas};
        });
        check(`[${renderer}] locale sets the texts of the controls and of an open popup, and follows the description`, locale.fr === 'Zoom avant' && locale.de === 'Hineinzoomen' && locale.en === 'Zoom in' && locale.closer === 'Popup schließen' && locale.frCanvas === 'Carte' && locale.enCanvas === 'Map', JSON.stringify(locale));

        // A control of your own (#216): an element, and an object with onAdd/onRemove, follow the description by key.
        const custom = await page.evaluate(async () => {
            const t = window.t, {navigation, custom} = await import('/dist/controls.js');
            const settle = () => new Promise(r => setTimeout(r, 50));
            const el = Object.assign(document.createElement('button'), {id: 'own-ctrl'});
            let added = 0, removed = 0;
            const obj = {onAdd: () => { added++; return Object.assign(document.createElement('div'), {id: 'own-obj'}); }, onRemove: () => { removed++; document.getElementById('own-obj')?.remove(); }};
            const spec = () => [navigation(), custom({key: 'el', position: 'top-left', element: el}), custom({key: 'obj', ...obj})];
            t.host.update(t.spec = {...t.spec, controls: spec()});
            await settle();
            const inCorner = !!el.parentElement?.matches('#host .map-jr-ctrl-top-left') && el.classList.contains('map-jr-ctrl');
            const objIn = !!document.querySelector('#host .map-jr-ctrl-top-right #own-obj');
            t.host.update(t.spec = {...t.spec, controls: spec()}); // made again: the same keys keep the controls
            await settle();
            const kept = added === 1 && removed === 0 && el.isConnected;
            // A new position under the same key moves the control, custom or built in (#1237).
            t.host.update(t.spec = {...t.spec, controls: [navigation({position: 'bottom-left'}), custom({key: 'el', position: 'bottom-right', element: el}), custom({key: 'obj', ...obj})]});
            // (The navigation control loads its code on demand, so the check waits up to 2 s for its buttons in the new corner.)
            const isMoved = () => !!el.parentElement?.matches('#host .map-jr-ctrl-bottom-right') && !!document.querySelector('#host .map-jr-ctrl-bottom-left .map-jr-ctrl-zoom-in')
                && !document.querySelector('#host .map-jr-ctrl-top-right .map-jr-ctrl-zoom-in') && added === 1;
            for (let i = 0; i < 40 && !isMoved(); i++) await settle();
            const moved = isMoved();
            t.host.update(t.spec = {...t.spec, controls: undefined});
            await settle();
            return {inCorner, objIn, kept, moved, gone: !el.isConnected && removed === 1 && !document.getElementById('own-obj')};
        });
        check(`[${renderer}] custom controls go into their corner, follow the description by key, and move to a new position`, custom.inCorner && custom.objIn && custom.kept && custom.moved && custom.gone, JSON.stringify(custom));

        // 4b. An SVG image without a viewBox has the size of its width and height attributes (#175): a 9×9 image that
        // replaces a 40×40 one under the same name is drawn at 9×9 centred on its anchor, and the 40×40 one is not cropped.
        // (The blue box of each picture is read from a picture of the page; the anchor is at the centre of the container,
        // 450, 300 where it is 900 × 600, and 7 px less in Firefox on macOS, whose scroll bars take 14 px (#774).)
        {
            const svg = (s, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><rect width="${s}" height="${s}" fill="${c}"/></svg>`;
            const box = async () => page.evaluate(async png => {
                const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
                c.drawImage(bitmap, 0, 0);
                const d = c.getImageData(0, 0, bitmap.width, bitmap.height).data;
                let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
                for (let y = 0; y < bitmap.height; y++) for (let x = 0; x < bitmap.width; x++) { const i = (y * bitmap.width + x) * 4; if (d[i + 2] > 200 && d[i] < 80 && d[i + 1] < 80) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
                return [x0, x1, y0, y1].join();
            }, (await page.screenshot()).toString('base64'));
            const seen = async want => { let got; for (let i = 0; i < 40 && (got = await box()) !== want; i++) await page.waitForTimeout(150); return got; };
            await page.evaluate(async ({renderer, big}) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'sized', style: 'position:fixed;inset:0;z-index:200;background:#fff'}));
                window.sized = {spec: {style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'b', 'icon-allow-overlap': true}}]}, initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false, images: {b: big}}};
                window.sized.host = window.t.lib.createMap(el, window.sized.spec);
            }, {renderer, big: svg(40, '#00f')});
            // (The exact center: in a container of odd width it is on half a pixel, and the icon of `s` pixels covers the
            // pixels from the rounded left edge to the one before the rounded right edge; #3482.)
            const [cx, cy] = await page.evaluate(() => { const r = document.getElementById('sized').getBoundingClientRect(); return [r.width / 2, r.height / 2]; });
            const want = s => [Math.round(cx - s / 2), Math.round(cx + s / 2) - 1, Math.round(cy - s / 2), Math.round(cy + s / 2) - 1].join();
            const big = await seen(want(40));
            await page.evaluate(small => { const s = window.sized; s.host.update(s.spec = {...s.spec, images: {b: small}}); }, svg(9, '#00f'));
            const small = await seen(want(9));
            // An SVG file from a URL with only a viewBox has the size of its viewBox, as an SVG given as text has (#2828),
            // in `images` and in metadata["map-jr:images"]; the browser alone draws it at 150 × 150.
            const boxed = (s, c) => 'data:image/svg+xml,' + encodeURIComponent(`<!-- a comment --><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}"><rect width="${s}" height="${s}" fill="${c}"/></svg>`);
            await page.evaluate(url => { const s = window.sized; s.host.update(s.spec = {...s.spec, images: {b: url}}); }, boxed(40, '#00f'));
            const fromUrl = await seen(want(40));
            await page.evaluate(url => { const s = window.sized; s.host.update(s.spec = {...s.spec, images: undefined, style: {...s.spec.style, metadata: {'map-jr:images': {b: url}}}}); }, boxed(9, '#00f'));
            const fromStyle = await seen(want(9));
            await page.evaluate(() => { window.sized.host.destroy(); document.getElementById('sized').remove(); });
            check(`[${renderer}] an SVG image without a viewBox has the size of its width and height: 40×40 is not cropped, and 9×9 after it is centred on its anchor`,
                big === want(40) && small === want(9), JSON.stringify({big, small}));
            check(`[${renderer}] an SVG file from a URL with only a viewBox has the size of its viewBox in images and in metadata["map-jr:images"] (#2828)`,
                fromUrl === want(40) && fromStyle === want(9), JSON.stringify({fromUrl, fromStyle}));
        }

        // 5. The features under the pointer, and a click.
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactiveLayers: ['water', 'park', 'building', 'road'], onClick: e => t.clicks.push(e)}); t.host.state.subscribe(s => s.hover, h => t.seen.push('hover:' + h.length)); });
        let hover = 0;
        for (const [x, y] of [[450, 300], [300, 200], [600, 400], [200, 450], [700, 150]]) {
            await page.mouse.move(x, y); await page.waitForTimeout(400);
            hover = Math.max(hover, await page.evaluate(() => window.t.host.state.get().hover.length));
        }
        // `state.pointer` follows each move, also without `interactiveLayers`, and is null when the pointer leaves the map.
        await page.evaluate(() => { const t = window.t; t.pointers = []; t.stopPointer = t.host.state.subscribe(s => s.pointer, p => t.pointers.push(p)); });
        await page.mouse.move(600, 400); await page.mouse.move(610, 405);
        const leave = await page.evaluate(() => {
            const t = window.t, last = t.pointers.at(-1), moves = t.pointers.length, at = t.host.unproject({x: 610, y: 405});
            document.querySelector('#host canvas').dispatchEvent(new PointerEvent('pointerleave', {pointerType: 'mouse', clientX: 950, clientY: 405}));
            t.stopPointer();
            return {moves, last, near: !!last && Math.abs(last.lngLat[0] - at[0]) < 1e-9 && Math.abs(last.lngLat[1] - at[1]) < 1e-9, after: t.host.state.get().pointer};
        });
        check(`[${renderer}] state.pointer has the point and the position at each move, and is null when the pointer leaves the map`, leave.moves === 2 && leave.last?.point.x === 610 && leave.last.point.y === 405 && leave.near && leave.after === null, JSON.stringify(leave));
        await page.mouse.move(450, 300);
        await page.mouse.click(450, 300); await page.waitForTimeout(500);
        const pointer = await page.evaluate(() => { const t = window.t, c = t.clicks[0]; return {clicks: t.clicks.length, lngLat: c?.lngLat?.length, features: Array.isArray(c?.features), hoverEvents: t.seen.filter(x => x.startsWith('hover:')).length}; });
        check(`[${renderer}] the features under the pointer are in the state, and a click has them`, hover > 0 && pointer.clicks === 1 && pointer.lngLat === 2 && pointer.features && pointer.hoverEvents > 0, JSON.stringify({hover, ...pointer}));
        // `hoverState` (#496): the top feature under the pointer has the feature state `hover`, and loses it when the pointer leaves it.
        await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'lit', style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:99'}));
            const square = (id, w) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Polygon', coordinates: [[[w, -1], [w + 1, -1], [w + 1, 1], [w, 1], [w, -1]]]}});
            const host = t.lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, onError: () => {},
                initialView: {center: [0, 0], zoom: 5}, sources: {sq: {type: 'geojson', data: {type: 'FeatureCollection', features: [square(1, -1), square(2, 0), square(undefined, 1)]}}},
                layers: [{id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f', 'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.9, 0.5]}}], interactiveLayers: ['sq'], hoverState: true});
            await new Promise(r => { host.state.subscribe(s => s.idle, v => v && r()); setTimeout(r, 8000); });
            t.litHost = host; t.litSaid = []; t.litLog = console.warn; console.warn = (...a) => { t.litSaid.push(a.join(' ')); t.litLog(...a); };
        }, renderer);
        // (A query of the layer at a point has the feature state; a query of the source does not, as in MapLibre GL JS.)
        const states = () => page.evaluate(async () => Object.fromEntries((await Promise.all([70, 130].map(x => window.t.litHost.queryFeatures({x, y: 75}, {layers: ['sq']})))).map(([f]) => [f?.id, !!f?.state?.hover])));
        await page.mouse.move(70, 75); await page.waitForTimeout(400);
        const onA = await states();
        await page.mouse.move(130, 75); await page.waitForTimeout(400);
        const onB = await states();
        // (A feature with no id gets no state, and the development build warns once for the layer.)
        for (const x of [170, 175, 130, 170]) { await page.mouse.move(x, 75); await page.waitForTimeout(300); }
        const noId = await page.evaluate(() => { const t = window.t; console.warn = t.litLog; return t.litSaid.filter(w => w.startsWith('[map-jr-gl] E30 hoverState: a feature of the layer "sq" has no id')).length; });
        await page.mouse.move(450, 300); await page.waitForTimeout(400);
        const litGone = await states();
        // A sweep of the pointer for 1 s (#694): the map asks the engine at most once in a frame, and the answer is the
        // one for the last position. (The test counts the calls of `queryFeatures` of the core map, which it finds as
        // the target of an event of that map.)
        await page.evaluate(() => {
            const t = window.t, define = Object.defineProperties;
            Object.defineProperties = (o, d) => { const m = o?.target; if (m && typeof m.queryFeatures === 'function' && !t.sweepProto) t.sweepProto = Object.getPrototypeOf(m); return define(o, d); };
            t.sweepRestore = () => { Object.defineProperties = define; };
        });
        await page.mouse.move(60, 75); await page.waitForTimeout(100);
        await page.evaluate(() => {
            const t = window.t; t.sweepRestore();
            const p = t.sweepProto, own = p.queryFeatures;
            t.sweep = {queries: 0, frames: 0, on: true};
            p.queryFeatures = function (...a) { if (t.sweep.on) t.sweep.queries++; return own.apply(this, a); };
            t.sweepUndo = () => { p.queryFeatures = own; };
            const tick = () => { if (t.sweep.on) { t.sweep.frames++; requestAnimationFrame(tick); } };
            requestAnimationFrame(tick);
        });
        // (Four moves in each frame, as a mouse that reports more often than the screen draws: the page gets them all.)
        const sweep = await page.evaluate(async () => {
            const t = window.t, canvas = document.querySelector('#lit canvas'), box = canvas.getBoundingClientRect();
            const move = x => canvas.dispatchEvent(new PointerEvent('pointermove', {pointerType: 'mouse', bubbles: true, clientX: box.left + x, clientY: box.top + 75}));
            let moves = 0;
            for (const start = performance.now(); performance.now() - start < 1000;) {
                for (let i = 0; i < 4; i++, moves++) move(20 + (moves * 3) % 150);
                await new Promise(r => requestAnimationFrame(r));
            }
            move(130); moves++;
            await new Promise(r => setTimeout(r, 400));
            t.sweep.on = false; t.sweepUndo();
            return {...t.sweep, moves, top: t.litHost.state.get().hover[0]?.id};
        });
        console.log(`      [${renderer}] hover sweep: ${JSON.stringify(sweep)}`);
        check(`[${renderer}] a sweep of the pointer for 1 s asks the engine at most once in a frame, and the hover is the feature at the last position (#694)`,
            sweep.queries > 0 && sweep.queries <= sweep.frames + 2 && sweep.top === 2, JSON.stringify(sweep));
        await page.evaluate(() => { window.t.litHost.destroy(); document.getElementById('lit').remove(); });
        check(`[${renderer}] hoverState gives the feature under the pointer the feature state hover, takes it away when the pointer leaves it, and warns once for a feature with no id`,
            onA[1] === true && onA[2] === false && onB[1] === false && onB[2] === true && litGone[1] === false && litGone[2] === false && noId === 1, JSON.stringify({onA, onB, litGone, noId}));
        // A click on an overlay does not call onClick (#198).
        await page.evaluate(() => { const t = window.t, el = Object.assign(document.createElement('div'), {style: 'width:20px;height:20px;background:#c00'}); t.ov = t.host.overlay(el, {lngLat: t.host.unproject({x: 200, y: 200})}); t.clicks.length = 0; });
        const ovBox = await page.evaluate(() => { const r = document.querySelector('.map-jr-marker').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
        await page.mouse.click(ovBox.x, ovBox.y); await page.waitForTimeout(500);
        const overlayClicks = await page.evaluate(() => { const t = window.t, n = t.clicks.length; t.ov.remove(); return n; });
        check(`[${renderer}] a click on an overlay does not call onClick`, overlayClicks === 0, JSON.stringify({overlayClicks}));
        // overlay().patch changes only the options that it has (#1153): a marker keeps its anchor and offset, and a popup
        // stays the same element with its close button. `lngLat: undefined` keeps the position, also through a later patch
        // that makes the element again.
        const overlayPatch = await page.evaluate(() => { const t = window.t, hostBox = document.querySelector('#host').getBoundingClientRect();
            const el = Object.assign(document.createElement('div'), {style: 'width:20px;height:20px'});
            const ov = t.host.overlay(el, {lngLat: t.host.unproject({x: 100, y: 100}), anchor: 'bottom', offset: [0, -10]});
            ov.patch({lngLat: t.host.unproject({x: 150, y: 120})});
            const r = el.getBoundingClientRect(), marker = {x: r.x + r.width / 2 - hostBox.x, y: r.bottom - hostBox.y};
            let kept;
            try { ov.patch({lngLat: undefined}); ov.patch({anchor: 'top'}); const k = el.getBoundingClientRect(); kept = {x: k.x + k.width / 2 - hostBox.x, y: k.top - hostBox.y}; } catch (e) { kept = String(e); }
            ov.remove();
            const content = Object.assign(document.createElement('p'), {textContent: 'Patched'});
            const pop = t.host.overlay(content, {lngLat: t.host.unproject({x: 200, y: 200}), popup: true, onClose() {}});
            const box = content.closest('.map-jr-popup');
            pop.patch({lngLat: t.host.unproject({x: 220, y: 200})});
            const after = content.closest('.map-jr-popup'), sameBox = !!box && after === box, closeButton = !!after?.querySelector('.map-jr-popup-close-button');
            pop.remove();
            return {marker, kept, sameBox, closeButton}; });
        check(`[${renderer}] overlay().patch({lngLat}) moves a marker and keeps its anchor and offset, and moves a popup and keeps it and its close button`,
            Math.abs(overlayPatch.marker.x - 150) < 1 && Math.abs(overlayPatch.marker.y - 110) < 1 && overlayPatch.sameBox && overlayPatch.closeButton, JSON.stringify(overlayPatch));
        check(`[${renderer}] overlay().patch({lngLat: undefined}) keeps the position, and a later patch of the anchor places the marker there`,
            Math.abs(overlayPatch.kept?.x - 150) < 1 && Math.abs(overlayPatch.kept?.y - 110) < 1, JSON.stringify(overlayPatch.kept));
        // An overlay of the main API is placed at its fractional pixel position, not rounded to whole pixels (#2189).
        const subpixel = await page.evaluate(() => { const t = window.t, el = document.createElement('div');
            const ov = t.host.overlay(el, {lngLat: t.host.unproject({x: 100.5, y: 100.25}), anchor: 'top-left'});
            const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(el.style.transform); ov.remove();
            return {transform: el.style.transform, x: m && +m[1], y: m && +m[2]}; });
        check(`[${renderer}] overlay() places an element at a fractional pixel position without rounding (#2189)`,
            Math.abs(subpixel.x - 100.5) < 0.05 && Math.abs(subpixel.y - 100.25) < 0.05, JSON.stringify(subpixel));
        // An unknown option of overlay(), update() or patch() warns once for each map in the development build (#1647). The
        // production build gives none (see "The map with no checks" below).
        const overlayUnknown = await page.evaluate(async () => {
            const t = window.t, said = [], log = console.warn, lngLat = t.host.unproject({x: 100, y: 100});
            console.warn = (...a) => { const m = a.join(' '); if (m.includes('an option of an overlay')) said.push(m); };
            try {
                const ov = t.host.overlay(document.createElement('div'), {lngLat, lnglat: [3, 3]});
                ov.update({lngLat, lnglat: [3, 3], colour: 'red'});
                ov.patch({lnglat: [3, 3], Anchor: 'top', popup: false});
                ov.remove();
                await new Promise(r => setTimeout(r, 500));
            } finally { console.warn = log; }
            return said; });
        check(`[${renderer}] an unknown option of overlay(), update() and patch() gives one warning for each option, which names the option and the known options`,
            overlayUnknown.length === 3 && overlayUnknown[0] === '[map-jr-gl] E1647 overlay(): "lnglat" is not an option of an overlay, so it has no effect. Write "lngLat". The options are lngLat, anchor, offset, popup, onClose, closeButton, closeOnClick, draggable, onDragStart, onDrag, onDragEnd, occludedOpacity.'
            && overlayUnknown[1].startsWith('[map-jr-gl] E1647 update(): "colour" is not an option of an overlay, so it has no effect. The options are')
            && overlayUnknown[2].startsWith('[map-jr-gl] E1647 patch(): "Anchor" is not an option of an overlay, so it has no effect. Write "anchor".'), JSON.stringify(overlayUnknown));
        // A draggable overlay (#167): a click is a click, a drag starts after a move, the map does not pan under it, and
        // the callbacks get [lng, lat]. A render with the same lngLat leaves it where it was dropped.
        await page.evaluate(() => { const t = window.t, el = t.dragPin = t.lib.defaultPin({color: 'rgb(200, 0, 0)'}); t.dragged = []; el.addEventListener('click', () => t.dragged.push('click'));
            const opts = t.dragOpts = {lngLat: t.host.unproject({x: 200, y: 200}), anchor: 'bottom', draggable: true, onDragStart: p => t.dragged.push('start ' + p.length), onDrag: () => t.dragged.push('drag'), onDragEnd: p => t.dragged.push(p)};
            t.ov = t.host.overlay(el, opts); t.center0 = t.host.state.get().view.center; });
        const dBox = await page.evaluate(() => { const r = window.t.dragPin.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
        await page.mouse.click(dBox.x, dBox.y); await page.waitForTimeout(200);
        const dClick = await page.evaluate(() => window.t.dragged.splice(0).join(' '));
        await page.mouse.move(dBox.x, dBox.y); await page.mouse.down(); await page.mouse.move(dBox.x + 1, dBox.y);
        const dEarly = await page.evaluate(() => window.t.dragged.length);
        await page.mouse.move(dBox.x + 60, dBox.y + 40, {steps: 6}); await page.mouse.up(); await page.waitForTimeout(300);
        const dragged = await page.evaluate(() => { const t = window.t, ev = t.dragged.splice(0), end = ev.at(-1), want = t.host.unproject({x: 260, y: 240}), c = t.host.state.get().view.center;
            t.ov.update({...t.dragOpts}); const r = t.dragPin.getBoundingClientRect(); const kept = t.host.unproject({x: r.x + r.width / 2 - document.querySelector('#host').getBoundingClientRect().x, y: r.bottom - document.querySelector('#host').getBoundingClientRect().y});
            t.ov.remove();
            return {seq: ev.slice(0, -1).map(String).join(' ').replace(/( drag)+/, ' drags'), end, endOk: Array.isArray(end) && Math.abs(end[0] - want[0]) < 1e-3 + Math.abs(want[0]) * 1e-4 && Math.abs(end[1] - want[1]) < 1e-3 + Math.abs(want[1]) * 1e-4,
                panned: Math.abs(c[0] - t.center0[0]) + Math.abs(c[1] - t.center0[1]) > 1e-9, keptOk: Math.abs(kept[0] - end[0]) < 1e-3 && Math.abs(kept[1] - end[1]) < 1e-3, fill: t.dragPin.querySelector('path')?.getAttribute('fill')}; });
        check(`[${renderer}] a draggable overlay: a click is a click, a drag after a move calls onDragStart, onDrag and onDragEnd with [lng, lat], the map does not pan, and the same lngLat keeps the dropped place; defaultPin() is the pin of Marker`,
            dClick === 'click' && dEarly === 0 && dragged.seq === 'start 2 drags' && dragged.endOk && !dragged.panned && dragged.keptOk && dragged.fill === 'rgb(200, 0, 0)', JSON.stringify({dClick, dEarly, dragged}));
        // `interactive` (#213): update() turns the gestures off and on again, and the grab cursor class follows.
        // (A drag that starts while the map still moves, from the wheel or the inertia of the drag before, is not a drag: each
        // gesture waits until the map has stopped; #3809.)
        const stopped = () => page.waitForFunction(() => !window.t.host.state.get().moving, null, {timeout: 10000});
        const dragMoved = async () => { await stopped(); const c = () => page.evaluate(() => window.t.host.state.get().view.center); const [x, y] = await c(); await page.mouse.move(450, 300); await page.mouse.down(); await page.mouse.move(600, 400, {steps: 8}); await page.mouse.up(); await page.waitForTimeout(400); const [x2, y2] = await c(); return Math.abs(x2 - x) + Math.abs(y2 - y) > 1e-6; };
        const grab = () => page.evaluate(() => document.querySelector('#host canvas').classList.contains('map-jr-interactive'));
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: false}); });
        const liveOff = {moved: await dragMoved(), grab: await grab()};
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: true}); });
        const liveOn = {moved: await dragMoved(), grab: await grab()};
        check(`[${renderer}] interactive: update({interactive: false}) stops a drag and update({interactive: true}) brings it back (#213)`,
            !liveOff.moved && !liveOff.grab && liveOn.moved && liveOn.grab, JSON.stringify({liveOff, liveOn}));
        // `interactive` as an object (#2412): a key that is `false` turns that gesture off, a missing key is on.
        const viewBefore = await page.evaluate(() => window.t.host.state.get().view);
        const wheelZoomed = async () => { await stopped(); const z = await page.evaluate(() => window.t.host.state.get().view.zoom); await page.mouse.move(450, 300); await page.mouse.wheel(0, -300); await page.waitForTimeout(900); return Math.abs(await page.evaluate(() => window.t.host.state.get().view.zoom) - z) > 0.05; };
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: {scrollZoom: false}}); });
        const noWheel = {moved: await dragMoved(), zoomed: await wheelZoomed(), grab: await grab()};
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: {dragPan: false}}); });
        const noDrag = {moved: await dragMoved(), zoomed: await wheelZoomed()};
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: {}}); });
        const allOn = {moved: await dragMoved(), zoomed: await wheelZoomed()};
        check(`[${renderer}] interactive: {scrollZoom: false} stops the wheel and keeps the drag, {dragPan: false} stops the drag and keeps the wheel, and {} turns every gesture on (#2412)`,
            noWheel.moved && !noWheel.zoomed && noWheel.grab && !noDrag.moved && noDrag.zoomed && allOn.moved && allOn.zoomed, JSON.stringify({noWheel, noDrag, allOn}));
        // (The wheel zoomed the map in and the drags moved it: later checks start from the view of before.)
        await page.evaluate(v => { const t = window.t; t.host.update(t.spec = {...t.spec, interactive: undefined}); t.host.moveTo({center: v.center, zoom: v.zoom, bearing: v.bearing, pitch: v.pitch, animate: false}); }, viewBefore);
        await page.waitForTimeout(800);
        // A wrong `centerElevation`, `padding` or `renderWorldCopies` warns once and names the field (#3244).
        const viewWarned = await page.evaluate(async () => {
            const t = window.t, said = [], log = console.warn; console.warn = (...a) => { said.push(a.join(' ')); };
            const spec0 = t.spec, view = t.host.state.get().view;
            for (const bad of [{centerElevation: -1e7}, {padding: {left: NaN}}, {padding: -100}, {renderWorldCopies: 'false'}]) { t.host.update(t.spec = {...spec0, ...bad}); t.host.update(t.spec = spec0); }
            t.host.update(t.spec = {...spec0, centerElevation: 100, padding: {left: 20}, renderWorldCopies: false}); t.host.update(t.spec = spec0);
            await new Promise(r => setTimeout(r, 500));
            console.warn = log;
            // (A frame of the engine that sees the center 10,000 km below sea level lifts the camera, and the zoom falls to
            // about 2.4. Whether a frame comes between the two updates depends on the load of the machine, so the view of
            // before is set again: the later checks, such as those of watchFeatures, need it; #3582.)
            t.host.moveTo({center: view.center, zoom: view.zoom, bearing: view.bearing, pitch: view.pitch});
            for (let i = 0; i < 100 && Math.abs(t.host.state.get().view.zoom - view.zoom) > 1e-6; i++) await new Promise(r => setTimeout(r, 50));
            await t.idle(t.host).catch(() => {});
            return said.filter(w => w.startsWith('[map-jr-gl] E3244 '));
        });
        check(`[${renderer}] the development build warns for each wrong centerElevation, padding or renderWorldCopies, and not for a right one (#3244)`,
            viewWarned.length === 4 && ['centerElevation: -10000000', 'padding: {"left":null}', 'padding: -100', 'renderWorldCopies: "false"'].every(m => viewWarned.some(w => w.includes(' ' + m + ' is not'))), JSON.stringify(viewWarned));
        // `cooperativeGestures` (#41): a plain wheel does not zoom and shows the hint; Ctrl + wheel zooms; update() turns it off.
        const zoomNow = () => page.evaluate(() => window.t.host.state.get().view.zoom);
        // (The library asks for ⌘ instead of Ctrl when the user agent says Mac, as MapLibre GL JS does.)
        const mod = await page.evaluate(() => navigator.userAgent.includes('Mac')) ? 'Meta' : 'Control';
        const wheel = async (ctrl) => { const z = await zoomNow(); await page.mouse.move(450, 300); if (ctrl) await page.keyboard.down(mod); await page.mouse.wheel(0, -300); if (ctrl) await page.keyboard.up(mod); await page.waitForTimeout(900); return Math.abs(await zoomNow() - z) > 0.01; };
        const zoom0 = await zoomNow();
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, cooperativeGestures: true}); });
        await page.waitForTimeout(500);
        const plainOn = await wheel(false);
        const coop = await page.evaluate(() => ({hint: document.querySelectorAll('#host .map-jr-cooperative-gesture-screen').length, touch: document.querySelector('#host canvas').style.touchAction}));
        const ctrlOn = await wheel(true);
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec = {...t.spec, cooperativeGestures: false}); });
        const plainOff = await wheel(false);
        const off = await page.evaluate(() => document.querySelectorAll('#host .map-jr-cooperative-gesture-screen').length);
        await page.evaluate(z => window.t.host.moveTo({zoom: z}), zoom0); await page.waitForTimeout(300);
        check(`[${renderer}] cooperativeGestures: a plain wheel does not zoom and the hint is there, Ctrl + wheel zooms, and update() turns it off`,
            !plainOn && ctrlOn && plainOff && coop.hint === 1 && coop.touch === 'pan-x pan-y' && off === 0, JSON.stringify({plainOn, ctrlOn, plainOff, ...coop, off}));
        // #1687: with cooperativeGestures, two fingers that move up in parallel move the map and do not tilt it, and a hand
        // that puts one finger down a moment before the other, and lifts one before the other, does not see the hint.
        const coopTouch = `[${renderer}] cooperativeGestures: two fingers that move in parallel pan the map and do not tilt it, and a touch that puts its fingers down or lifts them one after the other shows no hint (#1687)`;
        if (!cdpTouch) skip(coopTouch, noCDP);
        else {
            const at = await page.evaluate(async renderer => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:50px;top:50px;width:600px;height:400px;z-index:1000'}));
                const m = window.t.lib.createMap(el, {renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, initialView: {center: [0, 0], zoom: 3, pitch: 30}, cooperativeGestures: true});
                await new Promise(r => { const stop = m.state.subscribe(s => { if (s.loaded) { queueMicrotask(() => stop()); r(); } }); });
                // (The hint comes with the code of cooperativeGestures, which loads on demand.)
                while (!el.querySelector('.map-jr-cooperative-gesture-screen')) await new Promise(r => setTimeout(r, 20));
                const hint = el.querySelector('.map-jr-cooperative-gesture-screen'), c = window.coopTouch = {shown: 0, view: () => m.state.get().view, remove: () => { m.destroy(); el.remove(); }};
                new MutationObserver(() => { if (hint.style.opacity === '1') c.shown++; }).observe(hint, {attributes: true});
                const r = el.getBoundingClientRect();
                return {x: r.x, y: r.y};
            }, renderer);
            const cdp = await page.context().newCDPSession(page);
            const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
            const two = i => [{id: 0, x: at.x + 250, y: at.y + 300 - i * 6}, {id: 1, x: at.x + 350, y: at.y + 310 - i * 6}];
            // Both fingers at once, up in parallel.
            await touch('touchStart', two(0));
            for (let i = 1; i <= 15; i++) { await touch('touchMove', two(i)); await page.waitForTimeout(16); }
            await touch('touchEnd');
            await page.waitForTimeout(500);
            const parallel = await page.evaluate(() => { const v = window.coopTouch.view(); return {lat: v.center[1], pitch: v.pitch}; });
            // One finger first, which moves 5 pixels before the second comes; the second lifts first, and the first moves on.
            // (The map waits 150 ms from the first finger for a second one, by the clock of the page. On a loaded runner
            // the three events can reach the page more than 150 ms apart, and then the hint is right (#1844). The three
            // are sent without waiting for each other, the page measures the gap between the two `pointerdown`s, and a
            // try whose gap is 150 ms or more is repeated, at most five times. `gap` is in the message.)
            let after;
            for (let attempt = 0; attempt < 5; attempt++) {
                await page.evaluate(() => {
                    const c = window.coopTouch, el = document.querySelector('.map-jr-cooperative-gesture-screen').parentElement;
                    c.shown = 0; c.downs = [];
                    if (!c.listening) { c.listening = true; el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') c.downs.push(performance.now()); }, true); }
                });
                const lat0 = await page.evaluate(() => window.coopTouch.view().center[1]);
                await Promise.all([
                    touch('touchStart', [{id: 0, x: at.x + 250, y: at.y + 300}]),
                    touch('touchMove', [{id: 0, x: at.x + 250, y: at.y + 295}]),
                    touch('touchStart', [{id: 0, x: at.x + 250, y: at.y + 295}, two(0)[1]]),
                ]);
                for (let i = 1; i <= 10; i++) { await touch('touchMove', two(i)); await page.waitForTimeout(16); }
                await touch('touchMove', [two(10)[0]]);
                for (let i = 1; i <= 3; i++) { await touch('touchMove', [{...two(10)[0], y: two(10)[0].y - i * 5}]); await page.waitForTimeout(16); }
                await touch('touchEnd');
                // (The hint shows at most 150 ms after the first finger; the wait covers it.)
                await page.waitForTimeout(500);
                after = await page.evaluate(([lat0, attempt]) => { const c = window.coopTouch, v = c.view(); return {moved: lat0 - v.center[1], pitch: v.pitch, shown: c.shown, gap: c.downs.length === 2 ? Math.round(c.downs[1] - c.downs[0]) : null, attempt}; }, [lat0, attempt]);
                if (after.gap !== null && after.gap < 150) break;
            }
            await cdp.detach();
            await page.evaluate(() => { window.coopTouch.remove(); window.coopTouch = undefined; });
            check(coopTouch, parallel.lat < -1 && Math.abs(parallel.pitch - 30) < 0.5 && after.gap !== null && after.gap < 150 && after.moved > 1 && Math.abs(after.pitch - 30) < 0.5 && after.shown === 0, JSON.stringify({parallel, after}));
        }
        // `colorScheme` (#490): the class map-jr-dark, state.colorScheme and the colour of a control, for no value (light), 'auto', 'light' and 'dark'.
        // (The browser fires the event `change` of the media query at its next rendering step, which can come late on a
        // loaded machine, so the check waits until the state has the expected scheme, for at most 3 s.)
        // (A control loads its code with import() when the map adds the first one, so the check waits for the element of
        // the control, for at most 3 s: one frame was too short on a loaded machine, #532.)
        const until = expect => page.waitForFunction(e => window.t.host.state.get().colorScheme === e, expect, {timeout: 3000}).catch(() => {});
        const scheme = async (media, value, expect) => {
            await page.emulateMedia({colorScheme: media});
            if (expect) await until(expect);
            return page.evaluate(async value => {
                const t = window.t, {navigation} = await import('/dist/controls.js');
                t.host.update({...t.spec, controls: [navigation()], ...value === undefined ? {} : {colorScheme: value}});
                for (const end = Date.now() + 3000; !document.querySelector('#host .map-jr-ctrl-group') && Date.now() < end;) await new Promise(r => setTimeout(r, 20));
                await new Promise(r => requestAnimationFrame(r));
                const el = document.querySelector('#host .map-jr-ctrl-group');
                return [document.querySelector('#host').classList.contains('map-jr-dark') ? 'class' : '-', t.host.state.get().colorScheme, el && getComputedStyle(el).color].join(' ');
            }, value);
        };
        const schemes = {none: await scheme('dark', undefined, 'light'), autoDark: await scheme('dark', 'auto', 'dark'), autoLight: await scheme('light', 'auto', 'light'), light: await scheme('dark', 'light'), dark: await scheme('light', 'dark'), autoBack: await scheme('dark', 'auto')};
        // (The last description has 'auto': the map follows a change of the media query.)
        await page.emulateMedia({colorScheme: 'light'});
        await until('light');
        schemes.follows = await page.evaluate(() => window.t.host.state.get().colorScheme);
        await page.emulateMedia({colorScheme: null});
        await page.evaluate(() => { const t = window.t; t.host.update(t.spec); });
        // (The text colour: the page /bench loads the CSS of MapLibre GL JS, whose background of a control wins over the rules of this library, as a rule of an application does.)
        const D = 'class dark rgb(230, 230, 230)', L = '- light rgb(34, 34, 34)';
        check(`[${renderer}] colorScheme: no value is light also when the browser asks for dark, 'auto' follows prefers-color-scheme while the page is open, 'light' and 'dark' fix it, with the class map-jr-dark and the colour of a control`,
            schemes.none === L && schemes.autoDark === D && schemes.autoLight === L && schemes.light === L && schemes.dark === D && schemes.autoBack === D && schemes.follows === 'light', JSON.stringify(schemes));
        // `darkModeSelector` (#3232): with 'auto', the class of an ancestor sets the scheme in place of the browser (which asks
        // for dark here), for the class map-jr-dark, the state, the global state and the style of a pair, of two maps on one
        // page; a toggle of the class while the page is open moves each map, also after a move of the container to another
        // parent; 'light' keeps light inside the class and warns; a selector that the browser cannot read is light and warns; a
        // removed map no longer follows the class.
        await page.emulateMedia({colorScheme: 'dark'});
        const selected = await page.evaluate(async renderer => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), warned = [], warn = console.warn;
            console.warn = (...a) => { warned.push(String(a[0])); warn(...a); };
            const make = name => ({version: 8, name, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': name === 'dark' ? '#000' : '#fff'}}]});
            const outer = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0'}));
            const map = (wrapper, extra = {}) => {
                const box = outer.appendChild(Object.assign(document.createElement('div'), {className: wrapper})), el = box.appendChild(Object.assign(document.createElement('div'), {style: 'width:100px;height:80px'}));
                return {box, el, host: t.lib.createMap(el, {style: {light: make('light'), dark: make('dark')}, colorScheme: 'auto', darkModeSelector: '.dark', renderer, attribution: false, ...extra})};
            };
            const seen = async ({el, host}, expect) => {
                for (let i = 0; i < 100; i++) { const d = host.getResolvedDescription(); if (host.state.get().colorScheme === expect && d.style?.name === expect) break; await wait(50); }
                const d = host.getResolvedDescription();
                return [el.classList.contains('map-jr-dark') ? 'class' : '-', host.state.get().colorScheme, d.globalState?.['color-scheme'], d.style?.name].join(' ');
            };
            const a = map('dark'), b = map('light'), out = {};
            try {
                out.start = [await seen(a, 'dark'), await seen(b, 'light')];
                a.box.classList.remove('dark'); b.box.classList.add('dark');
                out.toggled = [await seen(a, 'light'), await seen(b, 'dark')];
                document.documentElement.classList.add('dark');
                out.root = await seen(a, 'dark');
                document.documentElement.classList.remove('dark');
                out.rootOff = await seen(a, 'light');
                // A move to another parent: the map watches the new ancestors, also after a time out of the page.
                const c = outer.appendChild(document.createElement('div'));
                c.appendChild(a.el);
                out.moved = await seen(a, 'light');
                c.classList.add('dark');
                out.movedOn = await seen(a, 'dark');
                a.el.remove(); await wait(100);
                outer.appendChild(Object.assign(document.createElement('div'), {className: 'dark'})).appendChild(a.el);
                c.classList.remove('dark');
                out.back = await seen(a, 'dark');
                // A container at the top of a shadow root (where the chain of parents ends) and then moved out of it.
                outer.appendChild(document.createElement('div')).attachShadow({mode: 'open'}).appendChild(a.el);
                out.shadow = await seen(a, 'light');
                outer.appendChild(Object.assign(document.createElement('div'), {className: 'dark'})).appendChild(a.el);
                out.shadowOut = await seen(a, 'dark');
                const fixed = map('dark', {colorScheme: 'light'});
                out.fixed = await seen(fixed, 'light');
                // A selector that the browser cannot read, that is empty or that is longer than 200 characters matches nothing:
                // light, as the first view of the server is.
                const odd = map('dark', {darkModeSelector: '..dark'}), empty = map('dark', {darkModeSelector: ''}), long = map('dark', {darkModeSelector: '.dark' + ':not(.x)'.repeat(25)});
                out.unreadable = [await seen(odd, 'light'), await seen(empty, 'light'), await seen(long, 'light')];
                odd.host.destroy(); empty.host.destroy(); long.host.destroy();
                for (let i = 0; i < 100 && !(warned.some(w => w.includes('E13232')) && warned.some(w => w.includes('E3232 '))); i++) await wait(50);
                out.warned = [...new Set(warned.filter(w => w.includes('3232')).map(w => w.slice(0, 18)))].sort();
                fixed.host.destroy();
                b.host.destroy();
                b.box.classList.remove('dark'); await wait(300); b.box.classList.add('dark'); await wait(300);
                out.removed = b.el.classList.contains('map-jr-dark');
            } finally { console.warn = warn; a.host.destroy(); outer.remove(); }
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        await page.emulateMedia({colorScheme: null});
        check(`[${renderer}] darkModeSelector: with 'auto' the class of an ancestor sets the scheme of two maps (class, state, global state, style of a pair) in a dark browser, a toggle of the class moves each map, also after a move to another parent and out of a shadow root, 'light' keeps light and warns, an unreadable or too long selector is light and warns, and a removed map stops following`,
            JSON.stringify(selected) === JSON.stringify({start: ['class dark dark dark', '- light light light'], toggled: ['- light light light', 'class dark dark dark'], root: 'class dark dark dark', rootOff: '- light light light',
                moved: '- light light light', movedOn: 'class dark dark dark', back: 'class dark dark dark', shadow: '- light light light', shadowOut: 'class dark dark dark', fixed: '- light light light', unreadable: ['- light light light', '- light light light', '- light light light'], warned:['[map-jr-gl] E13232', '[map-jr-gl] E3232 '], removed: false}), JSON.stringify(selected));
        // The look of the main API (#541): the class map-jr-glass gives the controls a blur. A rule of the page with one
        // class still wins, and a map of the compat entry has neither. The CSS of MapLibre GL JS on /bench (a radius of 4px
        // for `.maplibregl-ctrl-group`) does not reach a map of the main API, whose elements have no maplibregl-* names (#722).
        const glass = await page.evaluate(async () => {
            const t = window.t, {navigation} = await import('/dist/controls.js'), mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            t.host.update({...t.spec, controls: [navigation()]});
            // (The control puts its element in place when its code has loaded with import(), so the check waits for it,
            // for at most 3 s, as the check of colorScheme does: one frame was too short on a loaded machine, #532.
            // A missing element gives the value null and fails this check, and the run goes on.)
            for (const end = Date.now() + 3000; !document.querySelector('#host .map-jr-ctrl-group') && Date.now() < end;) await new Promise(r => setTimeout(r, 20));
            await new Promise(r => requestAnimationFrame(r));
            const css = e => e ? getComputedStyle(e) : {};
            const s = css(document.querySelector('#host .map-jr-ctrl-group')), group = {backdropFilter: s.backdropFilter ?? null, borderTopLeftRadius: s.borderTopLeftRadius ?? null};
            const rule = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: '.map-jr-ctrl-group{border-radius:4px}'}));
            group.pageRadius = s.borderTopLeftRadius ?? null;
            rule.remove();
            const el = Object.assign(document.createElement('div'), {style: 'width:100px;height:80px'});
            document.body.appendChild(el);
            const m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
            m.addControl(new mod.NavigationControl());
            const compat = css(el.querySelector('.map-jr-ctrl-group')).backdropFilter ?? null;
            m.remove(); el.remove();
            // The two custom properties of the look reach the popup (whose inline background and radius the CSS of MapLibre does not change).
            const host = document.querySelector('#host'), content = document.createElement('div');
            content.textContent = 'Popup';
            const popup = t.host.overlay(content, {lngLat: t.host.state.get().view.center, popup: true, onClose() {}});
            await new Promise(r => requestAnimationFrame(r));
            const box = content.closest('.map-jr-popup-content'), look = () => { const p = css(box); return `${p.backgroundColor} ${p.borderTopLeftRadius}`; };
            const popupDefault = look();
            host.style.setProperty('--map-control-opacity', '.3'); host.style.setProperty('--map-control-radius', '8px');
            const popupSet = look();
            host.style.removeProperty('--map-control-opacity'); host.style.removeProperty('--map-control-radius');
            popup.remove();
            // The compass shows the direction that the map faces.
            const letter = () => document.querySelector('#host .map-jr-ctrl-compass text')?.textContent;
            const map = t.host._map, faces = [letter()];
            // (The compass follows the event move, which can come a few frames later with the worker renderer.)
            for (const [bearing, face] of [[90, 'E'], [-135, 'W'], [0, 'N']]) { map.jumpTo({bearing}); for (let i = 0; i < 40 && letter() !== face; i++) await new Promise(r => setTimeout(r, 25)); faces.push(letter() + (map.getBearing() === bearing ? '' : '@' + map.getBearing()) + document.querySelectorAll('#host .map-jr-ctrl-compass').length); }
            t.host.update(t.spec);
            return {main: host.classList.contains('map-jr-glass'), blur: group.backdropFilter, radius: group.borderTopLeftRadius, pageRadius: group.pageRadius, compat, compatClass: el.classList.contains('map-jr-glass'), popupDefault, popupSet, faces: faces.join(' ')};
        });
        check(`[${renderer}] the controls of the main API have a blur, a rule of the page still wins, --map-control-opacity and --map-control-radius reach the popup, the compass names the nearest of N, E, S and W, and a map of the compat entry keeps the look of MapLibre GL JS`,
            glass.main && glass.blur === 'blur(5px)' && glass.radius !== '4px' && glass.pageRadius === '4px' && glass.compat === 'none' && !glass.compatClass
            && glass.popupDefault === 'rgba(255, 255, 255, 0.65) 12px' && glass.popupSet === 'rgba(255, 255, 255, 0.4) 6px' && glass.faces === 'N E1 W1 N1', JSON.stringify(glass));
        // #709: Escape closes a popup of overlay() that has `onClose` and holds the focus. A popup without `onClose` stays open.
        const escape = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const key = el => el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
            const lngLat = t.host.state.get().view.center, content = document.createElement('div'), plain = document.createElement('input');
            content.textContent = 'Escape';
            let closes = 0;
            const popup = t.host.overlay(content, {lngLat, popup: true, onClose() { closes++; popup.remove(); }});
            const other = t.host.overlay(plain, {lngLat, popup: true});
            await wait(300);
            const box = content.closest('.map-jr-popup-content');
            box.querySelector('button').focus();
            const focused = box.contains(document.activeElement) && document.activeElement !== document.body;
            key(document.activeElement);
            await wait(500);
            const gone = !content.isConnected, focus = document.activeElement === t.host._map.getCanvas();
            plain.focus();
            key(plain);
            await wait(300);
            const plainOpen = plain.isConnected && document.activeElement === plain;
            other.remove();
            // #832: the focus also returns to the map when it was on a button in the content.
            const inner = document.createElement('div'), button = inner.appendChild(document.createElement('button'));
            button.textContent = 'In the content';
            const second = t.host.overlay(inner, {lngLat, popup: true, onClose() { second.remove(); }});
            await wait(300);
            button.focus();
            const innerFocused = document.activeElement === button;
            key(button);
            await wait(500);
            const innerFocus = document.activeElement === t.host._map.getCanvas();
            return {focused, closes, gone, focus, plainOpen, innerFocused, innerFocus};
        });
        check(`[${renderer}] Escape closes a popup of overlay() that has onClose and holds the focus, the focus goes to the map (also from a button in the content), and a popup without onClose stays open`,
            escape.focused && escape.closes === 1 && escape.gone && escape.focus && escape.plainOpen && escape.innerFocused && escape.innerFocus, JSON.stringify(escape));
        // #1152: `closeButton` gives a popup of overlay() a close button without `onClose`, and `false` takes the button of `onClose` away.
        const closeButton = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms));
            const lngLat = t.host.state.get().view.center, made = [];
            const popup = options => { const el = document.createElement('div'); el.textContent = 'x'; made.push(t.host.overlay(el, {lngLat, popup: true, ...options})); return el; };
            const has = el => !!el.closest('.map-jr-popup-content')?.querySelector('button');
            let closes = 0;
            const withButton = popup({closeButton: true}), plain = popup({}), off = popup({closeButton: false, onClose() { closes++; }}), byClose = popup({onClose() { closes++; }});
            await wait(300);
            const shown = {withButton: has(withButton), plain: has(plain), off: has(off), byClose: has(byClose)};
            withButton.closest('.map-jr-popup-content').querySelector('button').click();
            await wait(500);
            const closed = !withButton.isConnected, others = plain.isConnected;
            const ov = made[1];
            ov.patch({closeButton: true});
            await wait(300);
            const patched = has(plain);
            for (const o of made) o.remove();
            return {shown, closed, others, patched, closes};
        });
        check(`[${renderer}] a popup of overlay() with closeButton has a button without onClose and the button closes it, closeButton: false takes the button of onClose away, and patch() adds it`,
            closeButton.shown.withButton && !closeButton.shown.plain && !closeButton.shown.off && closeButton.shown.byClose && closeButton.closed && closeButton.others && closeButton.patched && closeButton.closes === 0, JSON.stringify(closeButton));
        // #214: `offset` of a popup takes a number and a pair for each anchor, and `closeOnClick` closes it at a click on the map, not at the click that opens it.
        const popupOffset = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), lngLat = t.host.state.get().view.center, made = [];
            const top = async options => {
                const el = document.createElement('div'); el.textContent = 'x';
                made.push(t.host.overlay(el, {lngLat, popup: true, anchor: 'bottom', ...options}));
                await wait(300);
                // The popup grows from 92% in 180 ms (an animation of the outer element), and a loaded page starts it late: the
                // rectangle is the final one only when the animations have ended (#4035).
                const box = el.closest('.map-jr-popup-content');
                await Promise.all(box.parentElement.getAnimations({subtree: true}).map(a => a.finished.catch(() => {})));
                return box.getBoundingClientRect().top;
            };
            const zero = await top({}), number = await top({offset: 20}), pair = await top({offset: [0, -10]}), perAnchor = await top({offset: {bottom: [0, -30], top: [0, 5]}}), otherSide = await top({offset: {top: [0, 5]}});
            const el = document.createElement('div'); el.textContent = 'y';
            const warned = [], log = console.warn;
            console.warn = m => { warned.push(String(m)); log(m); };
            // (The check of the development build loads on demand.)
            try { made.push(t.host.overlay(el, {lngLat, offset: 20})); await wait(500); } finally { console.warn = log; }
            for (const o of made) o.remove();
            return {up: [zero - number, zero - pair, zero - perAnchor, zero - otherSide].map(v => Math.round(v)), warned};
        });
        check(`[${renderer}] a popup of overlay() takes offset as a number, a pair, and a pair for each anchor, and a marker with a number warns`,
            popupOffset.up.join() === '20,10,30,0' && popupOffset.warned.length === 1 && popupOffset.warned[0].includes('E214') && popupOffset.warned[0].includes('overlay()'), JSON.stringify(popupOffset));
        // #4104: `occludedOpacity` is an option of a marker: a marker takes it without a warning, a popup with it warns once, and a
        // value outside 0 to 1 warns.
        const occluded = await page.evaluate(async () => {
            const t = window.t, lngLat = t.host.state.get().view.center, warned = [], log = console.warn, made = [];
            console.warn = m => { warned.push(String(m)); log(m); };
            // (The check of the development build loads on demand.)
            try {
                for (const popup of [false, true, true]) made.push(t.host.overlay(Object.assign(document.createElement('div'), {textContent: 'z'}), {lngLat, popup, occludedOpacity: 0.5}));
                made.push(t.host.overlay(Object.assign(document.createElement('div'), {textContent: 'z'}), {lngLat, occludedOpacity: 20}));
                await new Promise(r => setTimeout(r, 500));
            } finally { console.warn = log; }
            for (const o of made) o.remove();
            return warned.filter(m => m.includes('occludedOpacity'));
        });
        check(`[${renderer}] occludedOpacity of overlay(): a marker takes it without a warning, a popup with it warns once (E4104), and 20 warns (E14104)`,
            occluded.length === 2 && occluded[0].includes('E4104') && occluded[0].includes('overlay()')
            && occluded[1] === '[map-jr-gl] E14104 overlay(): "occludedOpacity" is 20, which is not a number from 0 to 1. Write for example occludedOpacity: 0.2, or occludedOpacity: 1 to keep the marker fully shown.', JSON.stringify(occluded));
        const closeOnClick = await page.evaluate(async () => {
            const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), lngLat = t.host.state.get().view.center, closes = [];
            const make = (name, options) => { const el = document.createElement('div'); el.textContent = name; const o = t.host.overlay(el, {lngLat, popup: true, anchor: 'bottom', onClose: () => closes.push(name), ...options}); return {el, o}; };
            window.t.pops = {on: make('on', {closeOnClick: true}), off: make('off', {})};
            await wait(300);
            return {openAtOnce: window.t.pops.on.el.isConnected};
        });
        await page.mouse.click(30, 30);
        await page.waitForFunction(() => !window.t.pops.on.el.isConnected, null, {timeout: 5000}).catch(() => {});
        const closedByClick = await page.evaluate(() => { const p = window.t.pops, r = {on: !p.on.el.isConnected, off: p.off.el.isConnected}; p.on.o.remove(); p.off.o.remove(); return r; });
        check(`[${renderer}] a popup of overlay() with closeOnClick stays open at the click that opens it and closes at a click on the map, and without it stays open`,
            closeOnClick.openAtOnce && closedByClick.on && closedByClick.off, JSON.stringify({closeOnClick, closedByClick}));
        // #866: a popup of overlay() that opens from a key press on the map takes the focus, and Escape returns it to the
        // map. A popup that opens from a click leaves the focus where it is.
        await page.evaluate(() => {
            const t = window.t, box = t.host.container;
            t.open866 = () => {
                const inner = document.createElement('div'), button = inner.appendChild(document.createElement('button'));
                button.textContent = 'Details';
                t.pop866 = t.host.overlay(inner, {lngLat: t.host.state.get().view.center, popup: true, onClose() { t.pop866.remove(); }});
                t.in866 = inner;
            };
            t.key866 = e => { if (e.key === 'Enter') t.open866(); };
            box.addEventListener('keydown', t.key866);
            t.host._map.getCanvas().focus();
        });
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);
        const byKey = await page.evaluate(() => window.t.in866.closest('.map-jr-popup').contains(document.activeElement));
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);
        const back = await page.evaluate(() => { const t = window.t; t.host.container.removeEventListener('keydown', t.key866); return !t.in866.isConnected && document.activeElement === t.host._map.getCanvas(); });
        const r866 = await page.evaluate(() => { const r = window.t.host.container.getBoundingClientRect(); return {x: r.left + 20, y: r.top + 20}; });
        await page.evaluate(() => window.t.host.container.addEventListener('pointerdown', window.t.open866, {once: true}));
        await page.mouse.click(r866.x, r866.y);
        await page.waitForTimeout(300);
        const byClick = await page.evaluate(() => { const t = window.t, inside = t.in866.closest('.map-jr-popup').contains(document.activeElement); t.pop866.remove(); return inside; });
        check(`[${renderer}] a popup of overlay() opened from a key press takes the focus and Escape returns it to the map, and a popup opened from a click leaves the focus`,
            byKey && back && !byClick, JSON.stringify({byKey, back, byClick}));
        // #435: destroy() leaves no popup and no marker of overlay() on the page, and does not call onClose.
        const destroyed = await page.evaluate(async renderer => {
            const el = Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'});
            document.body.appendChild(el);
            const host = window.t.lib.createMap(el, {style: {version: 8, sources: {}, layers: []}, attribution: false, renderer});
            const content = () => Object.assign(document.createElement('div'), {textContent: 'Overlay'});
            let closes = 0;
            const open = content(), fading = content(), marker = content();
            host.overlay(open, {lngLat: [0, 0], popup: true, onClose() { closes++; }});
            const closing = host.overlay(fading, {lngLat: [0, 0], popup: true});
            host.overlay(marker, {lngLat: [0, 0]});
            await new Promise(r => setTimeout(r, 300));
            closing.remove();
            const during = el.querySelectorAll('.map-jr-popup').length;
            host.destroy();
            const out = {during, open: open.isConnected, marker: marker.isConnected, popups: el.querySelectorAll('.map-jr-popup').length, closes};
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] destroy() removes the popups (open or fading out) and the markers of overlay() at once, and does not call onClose`,
            destroyed.during === 2 && !destroyed.open && !destroyed.marker && destroyed.popups === 0 && destroyed.closes === 0, JSON.stringify(destroyed));
        // The control colorScheme() (#541): for each start (no value, 'auto' with the system light and dark, a fixed value),
        // what two clicks give: the value of the description, the scheme of the map, the calls of onColorSchemeChange and the label.
        const toggles = {};
        for (const [name, media, start] of [['none', 'dark', undefined], ['autoDark', 'dark', 'auto'], ['autoLight', 'light', 'auto'], ['fixedDark', 'light', 'dark']]) {
            await page.emulateMedia({colorScheme: media});
            toggles[name] = await page.evaluate(async start => {
                const t = window.t, {colorScheme} = await import('/dist/controls.js'), calls = [];
                t.host.update({...t.spec, controls: []});
                t.host.update({...t.spec, controls: [colorScheme()], ...start && {colorScheme: start}, onColorSchemeChange: v => calls.push(v)});
                const until = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 30)); };
                await until(() => document.querySelector('#host .map-jr-ctrl-color-scheme'));
                const b = document.querySelector('#host .map-jr-ctrl-color-scheme'), seen = () => `${t.host.description.colorScheme ?? '-'}/${t.host.state.get().colorScheme}/${b.getAttribute('aria-label')}`;
                const out = [seen()];
                for (let i = 0; i < 2; i++) { b.click(); await new Promise(r => requestAnimationFrame(r)); out.push(seen()); }
                t.host.update(t.spec);
                return out.join(' > ') + ' calls ' + calls.join(',');
            }, start);
        }
        await page.emulateMedia({colorScheme: null});
        const L2 = 'light/light/Use dark colors', D2 = 'dark/dark/Use light colors';
        const wantToggles = {
            none: `-/light/Use dark colors > ${D2} > ${L2} calls dark,light`,
            autoDark: `auto/dark/Use light colors > ${L2} > auto/dark/Use light colors calls light,auto`,
            autoLight: `auto/light/Use dark colors > ${D2} > auto/light/Use dark colors calls dark,auto`,
            fixedDark: `${D2} > ${L2} > ${D2} calls light,dark`,
        };
        check(`[${renderer}] the control colorScheme() flips light and dark, and from 'auto' sets the opposite of the system and then 'auto' again, with onColorSchemeChange and a label that names the action`,
            Object.keys(wantToggles).every(k => toggles[k] === wantToggles[k]), JSON.stringify(toggles));

        // The control styles() (#1504): the list opens with its labels at once, a small second map draws a picture of
        // each style after the first idle, a style that does not load keeps its label, and a choice applies the style,
        // keeps the camera, calls onStyleChange once, closes the list and gives the focus back to the button.
        const picked = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), calls = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const red = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            const entries = [{label: 'Streets', style: t.style}, {label: 'Red', style: red}, {label: 'Missing', style: '/no-such-style.json'},
                {label: 'Offline', style: 'http://127.0.0.1:9/style.json'}, {label: 'Page', style: '/'}];
            const host = t.lib.createMap(el, {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14}, renderer, attribution: false, controls: [styles({entries, onStyleChange: e => calls.push(e.label)})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            await until(() => el.querySelector('.map-jr-ctrl-styles'));
            const trigger = el.querySelector('.map-jr-ctrl-styles'), list = el.querySelector('.map-jr-styles-list'), out = {};
            trigger.click();
            const items = [...list.querySelectorAll('button')];
            out.open = `${!list.hidden}/${trigger.getAttribute('aria-expanded')}/${items.map(b => b.textContent).join(',')}/${items.map(b => b.getAttribute('aria-pressed')).join(',')}/${document.activeElement === items[0]}`;
            out.early = list.querySelectorAll('img').length; // (before the first idle of the map, no picture yet)
            const fades = [];
            list.addEventListener('animationstart', e => fades.push(e.animationName));
            // (#1528) Before its picture, an entry shows the placeholder image; the label lies on the picture; the list
            // takes the glass look of the other controls: a blur and a translucent background.
            const bs = items, frame = b => b.querySelector('.map-jr-styles-pic');
            out.placeholder = bs.map(b => getComputedStyle(frame(b)).backgroundImage.includes('data:image/svg+xml') ? 'p' : '-').join(',');
            // (The picture is a square and the label lies below it.)
            out.labelBelow = bs.every(b => { const f = frame(b).getBoundingClientRect(), l = b.lastElementChild.getBoundingClientRect(); return f.width === f.height && f.width > 0 && l.top >= f.bottom && l.height > 0; });
            const ls = getComputedStyle(list);
            out.glass = !CSS.supports('backdrop-filter', 'blur(1px)') || (ls.backdropFilter.includes('blur') && /^rgba\(.*, 0?\.\d+\)$/.test(ls.backgroundColor)) || `${ls.backdropFilter} ${ls.backgroundColor}`;
            document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
            out.escape = `${list.hidden}/${document.activeElement === trigger}`;
            // (A style that fails, by status, by network or with an answer that is not JSON, ends its picture at once.)
            const hidden = () => document.querySelectorAll('body > div[aria-hidden="true"]').length;
            await until(() => host.state.get().idle);
            const idleAt = Date.now();
            await until(() => list.querySelectorAll('img').length === 2 && !hidden());
            out.drawn = Date.now() - idleAt;
            await new Promise(r => setTimeout(r, 500));
            const pageCss = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: 'img{border:4px solid red;opacity:.5}'}));
            const imgs = [...list.querySelectorAll('button')].map(b => b.querySelector('img'));
            // The fade runs once per new picture, not at each opening of the list.
            const frames = n => new Promise(r => { const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); });
            // (A picture that came while the list was closed fades in at this opening: the check reads after the fade.)
            trigger.click();
            if (imgs[0]?.className) await new Promise(r => { imgs[0].addEventListener('animationend', r, {once: true}); setTimeout(r, 3000); });
            await frames(2);
            out.pageRule = imgs[0] ? `${imgs[0].className || '-'}/${getComputedStyle(imgs[0]).borderTopWidth}/${getComputedStyle(imgs[0]).opacity}` : '';
            pageCss.remove();
            trigger.click(); await frames(2);
            trigger.click(); await frames(2);
            out.again = imgs[0] ? imgs[0].getAnimations().length : -1;
            trigger.click();
            out.pictures = imgs.map(i => i ? 'img' : '-').join(',');
            out.fade = [...new Set(fades)].join();
            if (imgs[1]) {
                await imgs[1].decode();
                const c = Object.assign(document.createElement('canvas'), {width: 4, height: 4}), g = c.getContext('2d');
                g.drawImage(imgs[1], 0, 0, 4, 4);
                const [r, gr, b] = g.getImageData(2, 2, 1, 1).data;
                out.red = r > 200 && gr < 60 && b < 60;
            }
            const center = host.state.get().view.center.join();
            trigger.click();
            list.querySelectorAll('button')[1].click();
            await new Promise(r => setTimeout(r, 300));
            out.chosen = `${host.description.style === red}/${calls.join(',')}/${host.state.get().view.center.join() === center}/${list.hidden}/${document.activeElement === trigger}`;
            trigger.click();
            out.pressed = [...list.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')).join(',');
            list.querySelectorAll('button')[1].click(); // the current style: no new call
            out.calls = calls.length;
            out.extraMaps = hidden();
            // Tab out of the open list closes it.
            trigger.click();
            const outsideButton = document.body.appendChild(document.createElement('button'));
            outsideButton.focus();
            out.tabOut = list.hidden;
            outsideButton.remove();
            // A new callback in a later description reaches the control that the map keeps (#1520).
            const later = [];
            host.update({...host.description, controls: [styles({entries, onStyleChange: e => later.push(e.label)})]});
            const kept = el.querySelector('.map-jr-ctrl-styles') === trigger;
            trigger.click();
            list.querySelectorAll('button')[0].click();
            await new Promise(r => setTimeout(r, 300));
            out.newCallback = `${kept}/${later.join(',')}/${calls.length}`;
            // One spec on two maps: an update of one map does not change the callback of the other (#1520).
            const sharedA = [], sharedB = [], one = styles({entries, onStyleChange: e => sharedA.push(e.label)});
            const el2 = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:400px;top:0;width:400px;height:300px;z-index:100'}));
            const other = t.lib.createMap(el2, {style: t.style, renderer, attribution: false, controls: [one]});
            host.update({...host.description, controls: []});
            host.update({...host.description, controls: [one]});
            host.update({...host.description, controls: [styles({entries, onStyleChange: e => sharedB.push(e.label)})]});
            await until(() => el2.querySelector('.map-jr-ctrl-styles'));
            el2.querySelector('.map-jr-ctrl-styles').click();
            el2.querySelectorAll('.map-jr-styles-list button')[1].click();
            await new Promise(r => setTimeout(r, 300));
            out.twoMaps = `${sharedA.join(',')}/${sharedB.join(',')}`;
            other.destroy(); el2.remove();
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] the control styles() lists its entries at once, draws a picture of each style that loads after the first idle, and a choice sets the style, keeps the camera, calls onStyleChange once and returns the focus; a style that fails ends its picture at once, and focus that leaves closes the list`,
            picked.open === 'true/true/Streets,Red,Missing,Offline,Page/true,false,false,false,false/true' && picked.early === 0 && picked.escape === 'true/true' && picked.pictures === 'img,img,-,-,-' && picked.placeholder === 'p,p,p,p,p' && picked.labelBelow && picked.glass === true && picked.fade === 'map-jr-styles-in' && picked.pageRule === '-/0px/1' && picked.again === 0 && picked.drawn < 15000 && picked.red === true
            && picked.chosen === 'true/Red/true/true/true' && picked.pressed === 'false,true,false,false,false' && picked.calls === 1 && picked.extraMaps === 0 && picked.tabOut && picked.newCallback === 'true/Streets/1' && picked.twoMaps === 'Red/', JSON.stringify(picked));
        // A press of the mouse on an entry chooses it when the browser does not focus a pressed button, as Safari and
        // Firefox on macOS do (the list closed before the click). The entries form one column on a tall map, and one
        // row on a short map, and each scrolls.
        const press = {};
        for (const height of [600, 260]) {
            await page.evaluate(async ([renderer, height]) => {
                const t = window.t, {styles} = await import('/dist/controls.js'), mk = c => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': c}}]});
                window.safari = e => { if (!e.defaultPrevented && e.target.closest?.('button')) { e.preventDefault(); document.activeElement?.blur(); } };
                addEventListener('mousedown', window.safari);
                const el = window.pressEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:500px;height:${height}px;z-index:100`}));
                const entries = ['#f00', '#0f0', '#00f', '#ff0', '#0ff', '#f0f'].map(c => ({label: c, style: mk(c)}));
                window.pressCalls = [];
                window.pressMap = t.lib.createMap(el, {style: entries[0].style, renderer, attribution: false, controls: [styles({entries, onStyleChange: e => window.pressCalls.push(e.label)})]});
                for (const end = Date.now() + 10000; !el.querySelector('.map-jr-ctrl-styles') && Date.now() < end;) await new Promise(r => setTimeout(r, 30));
            }, [renderer, height]);
            // (A second press on the button closes the list, and a third opens it.)
            await page.click('.map-jr-ctrl-styles');
            await page.click('.map-jr-ctrl-styles');
            const shut = await page.evaluate(() => window.pressEl.querySelector('.map-jr-styles-list').hidden);
            await page.click('.map-jr-ctrl-styles');
            const line = (shut ? 'shut:' : 'open:') + await page.evaluate(() => {
                const list = window.pressEl.querySelector('.map-jr-styles-list'), r = [...list.querySelectorAll('.map-jr-styles-pic')].map(f => f.getBoundingClientRect());
                return `${r.every(b => b.left === r[0].left) ? 'column' : r.every(b => b.top === r[0].top) ? 'row' : 'grid'}:${list.scrollHeight > list.clientHeight || list.scrollWidth > list.clientWidth}`;
            });
            await page.click('.map-jr-styles-list button:nth-child(2)');
            await page.waitForTimeout(200);
            press[height] = `${line}/` + await page.evaluate(() => {
                const r = `${window.pressCalls.join()}/${window.pressMap.description.style.layers[0].paint['background-color']}`;
                removeEventListener('mousedown', window.safari);
                window.pressMap.destroy(); window.pressEl.remove();
                return r;
            });
        }
        check(`[${renderer}] a press of the mouse on an entry of styles() chooses it, and a press on the open button closes the list, when the browser does not focus a pressed button (Safari), and the entries form one column on a tall map and one row on a short map`,
            press[600] === 'shut:column:true/#0f0/#0f0' && press[260] === 'shut:row:true/#0f0/#0f0', JSON.stringify(press));
        // With prefers-reduced-motion a new picture does not fade in (#1528); the sheet of the control stays on the page.
        await page.emulateMedia({reducedMotion: 'reduce'});
        const stillFade = await page.evaluate(() => {
            const f = document.body.appendChild(Object.assign(document.createElement('span'), {className: 'map-jr-styles-pic'})), img = f.appendChild(Object.assign(document.createElement('img'), {className: 'map-jr-styles-in'}));
            const name = getComputedStyle(img).animationName;
            f.remove();
            return name;
        });
        await page.emulateMedia({reducedMotion: null});
        check(`[${renderer}] a picture of the control styles() does not fade in with prefers-reduced-motion`, stillFade === 'none', stillFade);
        // preview.style of styles() changes the style of the pictures only, and the pictures apply map-jr:first-view unless preview.firstView is false (#1507).
        const pictureOnly = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), seen = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const bg = (id, color, metadata) => ({id, type: 'background', paint: {'background-color': color}, ...(metadata && {metadata})});
            const hidden = {version: 8, sources: {}, layers: [bg('bg', '#ff0000'), bg('cover', '#00ff00', {'map-jr:first-view': {hidden: true}})]};
            const red = {version: 8, sources: {}, layers: [bg('bg', '#ff0000')]};
            const entries = [{label: 'Hidden', style: hidden}, {label: 'Blue', style: red}, {label: 'URL', style: '/style.json'}];
            const preview = {style: (s, e) => {
                seen.push(e.label + ':' + (e.label === 'URL' ? /^https?:/.test(Object.values(s.sources)[0].url ?? Object.values(s.sources)[0].tiles?.[0] ?? '') : s.layers.length));
                if (e.label === 'Blue') s.layers[0].paint['background-color'] = '#0000ff';
            }};
            const host = t.lib.createMap(el, {style: red, renderer, attribution: false, controls: [styles({entries, preview})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            const imgs = () => [...el.querySelectorAll('.map-jr-styles-pic img')];
            await until(() => imgs().length === 3);
            const pixel = async img => { await img.decode(); const c = Object.assign(document.createElement('canvas'), {width: 10, height: 10}), g = c.getContext('2d'); g.drawImage(img, 0, 0, 10, 10); const d = g.getImageData(5, 5, 1, 1).data; return d[0] > 200 ? 'r' : d[1] > 200 ? 'g' : d[2] > 200 ? 'b' : '?'; };
            const out = {count: imgs().length, colors: (await Promise.all(imgs().slice(0, 2).map(pixel))).join(''), seen: seen.join(',')};
            el.querySelector('.map-jr-ctrl-styles').click();
            el.querySelectorAll('.map-jr-styles-list button')[1].click();
            await new Promise(r => setTimeout(r, 300));
            out.mapColor = host._map.getStyle().layers[0].paint['background-color'];
            out.entryColor = red.layers[0].paint['background-color'];
            host.destroy();
            el.replaceChildren();
            // With preview.firstView false, the layer that map-jr:first-view hides is in the picture.
            const off = t.lib.createMap(el, {style: red, renderer, attribution: false, controls: [styles({entries: [entries[0]], preview: {firstView: false}})]});
            await until(() => imgs().length === 1);
            out.off = await pixel(imgs()[0]);
            off.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] preview.style and the default preview.firstView of styles() change the style of the pictures only, preview.firstView false draws the full style, and a style of a URL comes to preview.style with absolute URLs`,
            pictureOnly.count === 3 && pictureOnly.colors === 'rb' && pictureOnly.off === 'g' && pictureOnly.seen === 'Hidden:1,Blue:1,URL:true' && pictureOnly.mapColor === '#ff0000' && pictureOnly.entryColor === '#ff0000', JSON.stringify(pictureOnly));
        // Without preview, a picture of styles() shows the area of the shorter side of the map, not a small window at its center (#2822).
        const area = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:100'}));
            const center = [-74.0065, 40.7085], view = {center, zoom: 12};
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            const mk = (point) => ({version: 8, sources: {dot: {type: 'geojson', data: {type: 'Point', coordinates: point}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 5, 'circle-color': '#ff0000'}}]});
            // The point lies 30 px inside the top left corner of the square of the shorter side (x 100 to 500, y 0 to 400 of the 600 x 400 map).
            const probe = t.lib.createMap(el, {style: mk(center), initialView: view, renderer, attribution: false});
            await until(() => probe.state.get().idle);
            const point = probe._map.unproject([130, 30]).toArray();
            probe.destroy();
            el.replaceChildren();
            const entries = [{label: 'Dot', style: mk(point)}];
            const host = t.lib.createMap(el, {style: mk(center), initialView: view, renderer, attribution: false, controls: [styles({entries})]});
            await until(() => el.querySelector('.map-jr-styles-pic img'));
            const img = el.querySelector('.map-jr-styles-pic img');
            await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: 80, height: 80}), g = c.getContext('2d');
            g.drawImage(img, 0, 0, 80, 80);
            const d = g.getImageData(0, 0, 80, 80).data;
            let n = 0, sx = 0, sy = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 90 && d[i + 2] < 90) { n++; sx += (i / 4) % 80; sy += Math.floor(i / 4 / 80); }
            host.destroy();
            el.remove();
            return {n, x: n ? Math.round(sx / n) : -1, y: n ? Math.round(sy / n) : -1};
        }, renderer);
        check(`[${renderer}] without preview, a picture of styles() shows the area of the shorter side of the map: a point near a corner of that area is near the corner of the picture`,
            area.n > 4 && area.x >= 0 && area.x < 16 && area.y >= 0 && area.y < 16, JSON.stringify(area));
        // A picture of styles() that fails warns once for its entry, and the later pictures still draw (#1507): preview.style
        // that throws or returns no style, an HTTP error, and a style URL that never answers. A style of a protocol of
        // addProtocol loads through the request path of the map. A preview with center and no zoom warns.
        const pictureFaults = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); warn.apply(console, a); };
            const red = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            t.lib.addProtocol('rev1507', async () => ({data: red}));
            t.lib.addProtocol('hang1507', () => new Promise(() => {}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const entries = [{label: 'Throws', style: red}, {label: 'Number', style: red}, {label: 'Missing', style: '/no-such-style-1507.json'}, {label: 'Hangs', style: 'hang1507://style'},
                {label: 'Protocol', style: 'rev1507://style'}, {label: 'Last', style: red}];
            const preview = {style: (s, e) => { if (e.label === 'Throws') throw new Error('boom'); if (e.label === 'Number') return 42; }};
            const start = Date.now();
            const host = t.lib.createMap(el, {style: red, renderer, attribution: false, controls: [styles({entries, preview})]});
            const until = async (f, ms = 60000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 50)); return f(); };
            const pics = () => [...el.querySelectorAll('.map-jr-styles-pic')].map(f => f.querySelector('img') ? 'img' : '-').join(',');
            await until(() => pics() === '-,-,-,-,img,img');
            const out = {pics: pics(), seconds: Math.round((Date.now() - start) / 1000)};
            el.querySelector('.map-jr-ctrl-styles').click(); // (opening the list does not draw the failed pictures again or warn again)
            await new Promise(r => setTimeout(r, 500));
            host.destroy();
            const half = t.lib.createMap(el, {style: red, renderer, attribution: false, controls: [styles({entries: [{label: 'A', style: red}], preview: {center: [0, 0]}})]});
            await until(() => warns.some(w => w.startsWith('[map-jr-gl] E21560 ')), 5000);
            half.destroy();
            el.remove();
            console.warn = warn;
            // (The production file prints the code, its link, the label and the reason, #2148.)
            const mine = warns.filter(w => /^\[map-jr-gl\] E[12]?1560 https:\/\/map-jr\.org\/e\/[12]?1560\b/.test(w));
            out.labels = mine.filter(w => w.startsWith('[map-jr-gl] E1560 ')).map(w => w.match(/ label="([^"]*)"/)[1]).join(',');
            out.text = mine.join(' | ');
            out.half = mine.some(w => w === '[map-jr-gl] E21560 https://map-jr.org/e/21560');
            return out;
        }, renderer);
        check(`[${renderer}] a picture of styles() that fails warns once with the label and the reason, later pictures draw, a style of addProtocol has a picture, and a preview with center and no zoom warns`,
            pictureFaults.pics === '-,-,-,-,img,img' && pictureFaults.labels === 'Throws,Number,Missing,Hangs' && /threw \\"boom\\"/.test(pictureFaults.text) && /returned 42/.test(pictureFaults.text)
            && /answered HTTP 404/.test(pictureFaults.text) && /did not answer in 20 s/.test(pictureFaults.text) && pictureFaults.half, JSON.stringify(pictureFaults));
        // A request of a style that fails warns with one prefix, and removing styles() while a style request hangs aborts it
        // and removes the hidden box at once (#1507).
        const styleRequest = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); warn.apply(console, a); };
            let aborted = false, asked = false;
            t.lib.addProtocol('fail1507', async () => { throw new Error('Failed to fetch'); });
            t.lib.addProtocol('stall1507', (_, ac) => { asked = true; ac.signal.addEventListener('abort', () => { aborted = true; }); return new Promise(() => {}); });
            const red = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const until = async (f, ms = 20000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 50)); return f(); };
            const boxes = () => [...document.body.children].filter(e => e.getAttribute('aria-hidden') === 'true' && e.style.position === 'fixed').length;
            const host = t.lib.createMap(el, {style: red, renderer, attribution: false, controls: [styles({entries: [{label: 'Fails', style: 'fail1507://x'}, {label: 'Stalls', style: 'stall1507://x'}]})]});
            await until(() => asked);
            const before = boxes();
            host.destroy();
            await new Promise(r => setTimeout(r, 200));
            const out = {before, after: boxes(), aborted, warning: warns.find(w => w.startsWith('[map-jr-gl] E1560 https://map-jr.org/e/1560 label="Fails" reason="')) ?? ''};
            out.prefixes = out.warning.split('[map-jr-gl]').length - 1;
            el.remove();
            console.warn = warn;
            return out;
        }, renderer);
        check(`[${renderer}] a failed style request of styles() warns with one prefix, and removing the control while a style request hangs aborts it and removes the hidden box`,
            styleRequest.before === 1 && styleRequest.after === 0 && styleRequest.aborted && styleRequest.prefixes === 1 && /Failed to fetch/.test(styleRequest.warning), JSON.stringify(styleRequest));
        // Removing styles() while a picture is drawn removes the hidden map at once (#1504): here its tiles never answer.
        const removedWhileDrawing = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const stalled = {version: 8, sources: {r: {type: 'raster', tiles: ['http://10.255.255.1/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14}, renderer, attribution: false};
            const host = t.lib.createMap(el, {...spec, controls: [styles({entries: [{label: 'Stalled', style: stalled}]})]});
            const hidden = () => document.querySelectorAll('body > div[aria-hidden="true"]').length;
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            const drawing = await until(() => hidden() > 0);
            await new Promise(r => setTimeout(r, 300));
            host.update({...spec, controls: []});
            await new Promise(r => setTimeout(r, 300));
            const out = {drawing, after: hidden()};
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] removing the control styles() while a picture is drawn removes the hidden map at once`,
            removedWhileDrawing.drawing && removedWhileDrawing.after === 0, JSON.stringify(removedWhileDrawing));
        // Without preview, the pictures of styles() follow the view of the map once the map has been idle for 2 s, also
        // while the list is closed, and only when the view differs visibly: a pan of a few pixels draws nothing.
        const followed = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), mk = c => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': c}}]});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const host = t.lib.createMap(el, {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 14}, renderer, attribution: false, controls: [styles({entries: [{label: 'Red', style: mk('#f00')}, {label: 'Blue', style: mk('#00f')}]})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const hidden = () => document.querySelectorAll('body > div[aria-hidden="true"]').length;
            const srcs = () => [...el.querySelectorAll('.map-jr-styles-pic img')].map(i => i.src).join();
            await until(() => el.querySelectorAll('.map-jr-styles-pic img').length === 2 && !hidden());
            const first = srcs(), out = {};
            // (A pan of about 2 pixels of a picture.)
            host._map.jumpTo({center: [-74.0064, 40.7085]});
            await until(() => host.state.get().idle);
            let drew = 0;
            const watch = setInterval(() => { drew = Math.max(drew, hidden()); }, 20);
            await wait(3000);
            out.small = `${drew}/${srcs() === first}`;
            // (A zoom by one level: nothing before the quiet time, new pictures after it, and the list stays closed.)
            host._map.jumpTo({zoom: 15});
            await until(() => host.state.get().idle);
            drew = 0;
            await wait(1000);
            out.early = drew;
            out.redrawn = await until(() => srcs() !== first && !el.querySelectorAll('.map-jr-styles-pic img:not(:last-child)').length && !hidden(), 15000);
            out.closed = el.querySelector('.map-jr-styles-list').hidden;
            clearInterval(watch);
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] the pictures of styles() follow a new view of the map after 2 s of idle while the list is closed, and a pan of a few pixels draws nothing`,
            followed.small === '0/true' && followed.early === 0 && followed.redrawn === true && followed.closed === true, JSON.stringify(followed));
        // An entry of styles() with a light and a dark form (#1506), as a pair of styles or as a style that reads the global
        // state `color-scheme`: a picture of each form, and a choice of a form sets the style and the scheme.
        await page.emulateMedia({colorScheme: 'light'});
        const forms = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), styleCalls = [], schemeCalls = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const bg = color => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': color}}]});
            const reads = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['case', ['==', ['global-state', 'color-scheme'], 'dark'], '#0000ff', '#00ff00']}}]};
            const pair = {light: bg('#ff0000'), dark: bg('#0000ff')};
            const entries = [{label: 'Plain', style: bg('#ffffff')}, {label: 'Pair', style: pair}, {label: 'Reads', style: reads, colorSchemes: true}];
            const host = t.lib.createMap(el, {style: entries[0].style, colorScheme: 'light', renderer, attribution: false,
                onColorSchemeChange: s => schemeCalls.push(s), controls: [styles({entries, onStyleChange: e => styleCalls.push(e.label)})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            await until(() => el.querySelector('.map-jr-ctrl-styles'));
            const trigger = el.querySelector('.map-jr-ctrl-styles'), list = el.querySelector('.map-jr-styles-list'), out = {};
            const buttons = () => [...list.querySelectorAll('button')];
            out.names = buttons().map(b => b.getAttribute('aria-label') ?? b.textContent).join(',');
            // (Each button shows the label of its entry, also each form of an entry with two forms.)
            out.shown = buttons().map(b => b.querySelector('span + span').textContent).join(',');
            await until(() => list.querySelectorAll('img').length === 5, 30000);
            const c = Object.assign(document.createElement('canvas'), {width: 4, height: 4}), g = c.getContext('2d');
            out.colors = [];
            for (const img of list.querySelectorAll('img')) {
                await img.decode();
                g.drawImage(img, 0, 0, 4, 4);
                const [r, gr, b] = g.getImageData(2, 2, 1, 1).data;
                out.colors.push(r > 200 && gr > 200 && b > 200 ? 'white' : r > 200 ? 'red' : gr > 200 ? 'green' : b > 200 ? 'blue' : `${r} ${gr} ${b}`);
            }
            out.colors = out.colors.join(',');
            trigger.click();
            buttons()[2].click(); // Pair, dark
            await new Promise(r => setTimeout(r, 100));
            out.dark = `${host.description.style === pair}/${host.description.colorScheme}/${host.state.get().colorScheme}`;
            trigger.click();
            out.pressed = buttons().map(b => b.getAttribute('aria-pressed')).join(',');
            buttons()[1].click(); // Pair, light: only the scheme changes
            await new Promise(r => setTimeout(r, 100));
            out.light = `${host.description.style === pair}/${host.description.colorScheme}`;
            trigger.click();
            buttons()[1].click(); // the current form: nothing
            out.calls = `${styleCalls.join(',')}/${schemeCalls.join(',')}`;
            // A scheme that changes while the list is open moves aria-pressed.
            trigger.click();
            host.patch({colorScheme: 'dark'});
            await new Promise(r => setTimeout(r, 50));
            out.live = buttons().map(b => b.getAttribute('aria-pressed')).join(',');
            // With 'auto', the light form (the system's) changes nothing, and the dark form sets 'dark'.
            host.patch({colorScheme: 'auto'});
            const calls = schemeCalls.length;
            buttons()[1].click();
            out.auto = `${host.description.colorScheme}/${schemeCalls.length - calls}`;
            trigger.click();
            buttons()[2].click();
            out.auto += `/${host.description.colorScheme}/${schemeCalls.at(-1)}`;
            trigger.click();
            buttons()[1].click(); // the system's scheme after 'auto': 'auto' again
            out.auto += `/${host.description.colorScheme}`;
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] an entry of styles() with a light and a dark form, a pair or a style that reads the global state color-scheme, has a picture of each form, and a choice of a form sets the style and colorScheme and calls onStyleChange and onColorSchemeChange`,
            forms.names === 'Plain,Pair, Light,Pair, Dark,Reads, Light,Reads, Dark' && forms.shown === 'Plain,Pair,Pair,Reads,Reads' && forms.colors === 'white,red,blue,green,blue' && forms.dark === 'true/dark/dark'
            && forms.pressed === 'false,false,true,false,false' && forms.light === 'true/light' && forms.calls === 'Pair/dark,light'
            && forms.live === 'false,false,true,false,false' && forms.auto === 'auto/0/dark/dark/auto', JSON.stringify(forms));
        // The same with 'auto' and the system in dark: the dark form keeps 'auto', the light form sets 'light', and the
        // dark form then sets 'auto' again.
        await page.emulateMedia({colorScheme: 'dark'});
        const darkSystem = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), calls = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const entries = [{label: 'Reads', style: t.style, colorSchemes: true}];
            const host = t.lib.createMap(el, {style: t.style, colorScheme: 'auto', renderer, attribution: false, onColorSchemeChange: s => calls.push(s), controls: [styles({entries})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            await until(() => el.querySelector('.map-jr-ctrl-styles'));
            const trigger = el.querySelector('.map-jr-ctrl-styles'), list = el.querySelector('.map-jr-styles-list'), seen = [];
            for (const i of [1, 0, 1]) { trigger.click(); list.querySelectorAll('button')[i].click(); seen.push(host.description.colorScheme); }
            host.destroy();
            el.remove();
            return `${seen.join(',')}/${calls.join(',')}`;
        }, renderer);
        await page.emulateMedia({colorScheme: 'light'});
        check(`[${renderer}] with colorScheme 'auto' and the system in dark, a choice of the dark form of styles() keeps 'auto', the light form sets 'light', and the dark form then sets 'auto'`,
            darkSystem === 'auto,light,auto/light,auto', darkSystem);

        // `colorScheme` on an entry, and `colorScheme` or `colorSchemes` on the options of styles(), have no effect: the
        // development build names the key and says to write `colorSchemes: true` on the entry.
        const wrongKeys = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.dev.js'), seen = [], warn = console.warn;
            console.warn = (...a) => { seen.push(String(a[0])); };
            const run = async (entry, opts) => {
                seen.length = 0;
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
                const host = t.lib.createMap(el, {style: t.style, renderer, attribution: false, controls: [styles({entries: [{label: 'A', style: t.style, ...entry}], ...opts})]});
                for (const end = Date.now() + 30000; !el.querySelector('.map-jr-ctrl-styles') && Date.now() < end;) await new Promise(r => setTimeout(r, 30));
                await new Promise(r => setTimeout(r, 300));
                host.destroy();
                el.remove();
                return seen.filter(x => x.includes('E2867')).map(x => x.match(/"(\w+)" is not an option of (an entry|styles\(\))/).slice(1).join(' '));
            };
            const out = {entry: await run({colorScheme: true}), schemes: await run({}, {colorSchemes: true}), scheme: await run({}, {colorScheme: true}), right: await run({colorSchemes: true})};
            console.warn = warn;
            return out;
        }, renderer);
        check(`[${renderer}] styles() warns of "colorScheme" on an entry and of "colorScheme" or "colorSchemes" on its options, and not of "colorSchemes" on an entry`,
            wrongKeys.entry.join() === 'colorScheme an entry' && wrongKeys.schemes.join() === 'colorSchemes styles()' && wrongKeys.scheme.join() === 'colorScheme styles()' && wrongKeys.right.length === 0, JSON.stringify(wrongKeys));

        // An entry of styles() sets terrain and global state with its style (#1505): a choice sets them together, the
        // next choice gives back the values of the application, the entry that matches the most fields is current, and
        // the picture of each entry shows its global state over that of the application.
        const overridden = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), calls = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const relief = {version: 8, state: {relief: {default: false}}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['case', ['global-state', 'relief'], '#ff0000', '#0000ff']}}]};
            const entries = [{label: 'Plain', style: relief}, {label: 'Flat', style: relief, terrain: null}, {label: 'Radar', style: relief, globalState: {relief: false}}, {label: 'Other', style: relief, globalState: {other: 2}}];
            const host = t.lib.createMap(el, {style: relief, globalState: {app: 1, relief: true}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, controls: [styles({entries, onStyleChange: e => calls.push(e.label)})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            await until(() => el.querySelector('.map-jr-ctrl-styles'));
            const trigger = el.querySelector('.map-jr-ctrl-styles'), list = el.querySelector('.map-jr-styles-list'), out = {};
            const items = () => [...list.querySelectorAll('button')];
            const pressed = () => { trigger.click(); const p = items().map(b => b.getAttribute('aria-pressed') === 'true' ? 1 : 0).join(''); trigger.click(); return p; };
            const d = () => `${JSON.stringify(host.description.globalState)}/${'terrain' in host.description ? JSON.stringify(host.description.terrain) : '-'}`;
            const pick = async i => { trigger.click(); items()[i].click(); await new Promise(r => setTimeout(r, 200)); return `${d()}/${pressed()}`; };
            out.start = pressed();
            out.flat = await pick(1);
            out.radar = await pick(2);
            out.other = await pick(3);
            out.plain = await pick(0);
            out.calls = calls.join(',');
            host.patch({terrain: null}); // (by hand: Flat matches more fields than Plain, the last choice)
            out.byHand = pressed();
            await until(() => list.querySelectorAll('img').length === 4);
            const colour = async img => {
                await img.decode();
                const c = Object.assign(document.createElement('canvas'), {width: 4, height: 4}), g = c.getContext('2d');
                g.drawImage(img, 0, 0, 4, 4);
                const [r, , b] = g.getImageData(2, 2, 1, 1).data;
                return r > 200 && b < 60 ? 'red' : b > 200 && r < 60 ? 'blue' : `${r},${b}`;
            };
            out.pictures = (await Promise.all([...list.querySelectorAll('img')].map(colour))).join(',');
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] an entry of styles() sets its terrain and global state with its style, the next choice gives back the values of the application, the entry that matches the most fields is current, and its picture shows its global state over that of the application`,
            overridden.start === '1000' && overridden.flat === '{"app":1,"relief":true}/null/0100' && overridden.radar === '{"app":1,"relief":false}/-/0010'
            && overridden.other === '{"app":1,"relief":true,"other":2}/-/0001' && overridden.plain === '{"app":1,"relief":true}/-/1000' && overridden.byHand === '0100'
            && overridden.calls === 'Flat,Radar,Other,Plain' && overridden.pictures === 'red,red,blue,red', JSON.stringify(overridden));

        // An entry of styles() with terrain, global state and a light and a dark form together (#1505, #1506): a form sets
        // all of them with the scheme, the other form changes only the scheme, and the next entry gives back the rest.
        await page.emulateMedia({colorScheme: 'light'});
        const together = await page.evaluate(async renderer => {
            const t = window.t, {styles} = await import('/dist/controls.js'), calls = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const dark = ['==', ['global-state', 'color-scheme'], 'dark'];
            const style = {version: 8, state: {relief: {default: true}}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color':
                ['case', ['global-state', 'relief'], '#ff0000', ['case', dark, '#0000ff', '#00ff00']]}}]};
            const entries = [{label: 'Plain', style}, {label: 'Both', style, terrain: null, globalState: {relief: false}, colorSchemes: true}];
            const host = t.lib.createMap(el, {style, colorScheme: 'light', globalState: {app: 1}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, controls: [styles({entries, onStyleChange: e => calls.push(e.label)})]});
            const until = async (f, ms = 30000) => { for (const end = Date.now() + ms; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
            await until(() => el.querySelector('.map-jr-ctrl-styles'));
            const trigger = el.querySelector('.map-jr-ctrl-styles'), list = el.querySelector('.map-jr-styles-list'), out = {};
            const d = () => `${JSON.stringify(host.description.globalState)}/${'terrain' in host.description ? JSON.stringify(host.description.terrain) : '-'}/${host.description.colorScheme}`;
            const pick = async i => { trigger.click(); list.querySelectorAll('button')[i].click(); await new Promise(r => setTimeout(r, 200)); trigger.click(); const p = [...list.querySelectorAll('button')].map(b => b.getAttribute('aria-pressed') === 'true' ? 1 : 0).join(''); trigger.click(); return `${d()}/${p}`; };
            out.dark = await pick(2);
            out.light = await pick(1);
            out.plain = await pick(0);
            out.calls = calls.join(',');
            await until(() => list.querySelectorAll('img').length === 3);
            const c = Object.assign(document.createElement('canvas'), {width: 4, height: 4}), g = c.getContext('2d'), colors = [];
            for (const img of list.querySelectorAll('img')) {
                await img.decode();
                g.drawImage(img, 0, 0, 4, 4);
                const [r, gr, b] = g.getImageData(2, 2, 1, 1).data;
                colors.push(r > 200 ? 'red' : gr > 200 ? 'green' : b > 200 ? 'blue' : `${r} ${gr} ${b}`);
            }
            out.pictures = colors.join(',');
            host.destroy();
            el.remove();
            return out;
        }, renderer);
        check(`[${renderer}] an entry of styles() with terrain, global state and a light and a dark form sets them all with the scheme, its other form changes only the scheme, and the next entry gives back the rest`,
            together.dark === '{"app":1,"relief":false}/null/dark/001' && together.light === '{"app":1,"relief":false}/null/light/010' && together.plain === '{"app":1}/-/light/100'
            && together.calls === 'Both,Plain' && together.pictures === 'red,green,blue', JSON.stringify(together));

        // `style: {light, dark}` (#491): the style of the resolved scheme, a change of the media query changes it, and a
        // layer of the description and its data stay. A pair with the same content in update() is the same style.
        await page.emulateMedia({colorScheme: 'light'});
        const paired = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:80px'}));
            const make = id => ({version: 8, sources: {}, layers: [{id, type: 'background'}]});
            const pts = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            const wait = (f, end = Date.now() + 8000) => new Promise(r => { const h = () => { if (f() || Date.now() > end) r(); else setTimeout(h, 50); }; h(); });
            const ids = () => (host._map.getStyle()?.layers ?? []).map(l => l.id).join(',');
            let spec = {style: {light: make('L'), dark: make('D')}, colorScheme: 'auto', layers: [{id: 'dots', type: 'circle', source: 'pts'}], data: {pts}, renderer, attribution: false};
            const host = t.lib.createMap(el, spec), out = {};
            await wait(() => host.state.get().idle);
            out.light = ids();
            // (The development build warns for an object that is neither a style nor a pair, and for a pair with one value.)
            const said = [], log = console.warn; console.warn = (...a) => { said.push(a.join(' ')); log(...a); };
            host.update(spec = {...spec, style: {light: make('L')}});
            // (An object with layers and no version: the engine draws it, so the test has no page error.)
            host.update(spec = {...spec, style: {sources: {}, layers: [{id: 'L', type: 'background'}]}});
            await new Promise(r => setTimeout(r, 300));
            console.warn = log;
            out.warned = [said.some(w => w.startsWith('[map-jr-gl] E46 style: the pair has no "dark", so the map uses "light"')), said.some(w => w.startsWith('[map-jr-gl] E45 style: the object is not a style'))].join();
            host.update(spec = {...spec, style: {light: make('L'), dark: make('D')}});
            await wait(() => ids() === 'L,dots' && host.state.get().idle);
            window.pairHost = host;
            return out;
        }, renderer).catch(e => ({error: String(e)}));
        await page.emulateMedia({colorScheme: 'dark'});
        Object.assign(paired, await page.evaluate(async () => {
            const host = window.pairHost, out = {};
            const wait = (f, end = Date.now() + 8000) => new Promise(r => { const h = () => { if (f() || Date.now() > end) r(); else setTimeout(h, 50); }; h(); });
            const ids = () => (host._map.getStyle()?.layers ?? []).map(l => l.id).join(',');
            await wait(() => ids().startsWith('D') && host.state.get().idle);
            out.dark = ids();
            out.data = (await Promise.race([host.querySource('pts'), new Promise(r => setTimeout(() => r({length: 'timeout'}), 3000))])).length;
            const loads = [];
            host._map.on('styledataloading', () => loads.push(1));
            host.update({...host.description, style: JSON.parse(JSON.stringify(host.description.style))});
            await new Promise(r => setTimeout(r, 200));
            out.sameReloads = loads.length;
            // (With no colorScheme the scheme is light, also while the browser asks for dark.)
            const {colorScheme, ...none} = host.description;
            host.update(none);
            await wait(() => ids().startsWith('L') && host.state.get().idle);
            out.none = ids();
            host.destroy(); delete window.pairHost;
            return out;
        }).catch(e => ({error: String(e)})));
        await page.emulateMedia({colorScheme: null});
        check(`[${renderer}] style: {light, dark} uses the style of the resolved scheme (light with no colorScheme), changes it with prefers-color-scheme under 'auto' and keeps a layer of the description and its data`,
            JSON.stringify(paired) === JSON.stringify({light: 'L,dots', warned: 'true,true', dark: 'D,dots', data: 1, sameReloads: 0, none: 'L,dots'}), JSON.stringify(paired));

        // 5b. One method to find features, and the same question kept up to date.
        const found = await page.evaluate(async () => {
            const h = window.t.host, wait = ms => new Promise(r => setTimeout(r, ms));
            // Earlier checks leave the view anywhere, so the check sets its starting view and waits until the map is still and idle (#3812).
            const start = window.t.spec.initialView;
            h.moveTo({center: start.center, zoom: start.zoom, bearing: 0, pitch: 0, duration: 0});
            for (let i = 0, end = Date.now() + 8000; Date.now() < end; i = h.state.get().idle ? i + 1 : 0) { if (i >= 6) break; await wait(100); }
            const c = h.state.get().view.center;
            const sources = Object.keys(window.t.spec.style.sources).filter(id => window.t.spec.style.sources[id].type === 'vector');
            const drawnAtPoint = await h.queryFeatures({x: 450, y: 300}), drawnAtPosition = await h.queryFeatures(c), drawnAll = await h.queryFeatures();
            const layers = [...new Set(drawnAll.map(f => f.layer.id))].slice(0, 1), drawnInLayer = await h.queryFeatures({layers}), drawnInLayerToo = await h.queryFeatures(undefined, {layers});
            const all = async (place, o) => (await Promise.all(sources.map(id => h.querySource(id, place, o)))).flat();
            const dataAtPosition = await all(c, {radius: 30}), dataInBox = await all([{x: 300, y: 200}, {x: 600, y: 400}]), dataAll = await all();
            const calls = [], sourceCalls = [];
            const stop = h.watchFeatures({x: 450, y: 300}, {}, f => calls.push(f.length)), stopSource = h.watchSource(sources[0], {x: 450, y: 300}, {radius: 30}, f => sourceCalls.push(f.length));
            await wait(600);
            const first = calls.length;
            h.moveTo({center: [c[0] + 0.01, c[1] + 0.004]});
            await wait(2500);
            const moved = calls.length;
            stop(); stopSource();
            const sourceMoved = sourceCalls.length;
            h.moveTo({center: c});
            await wait(1500);
            return {drawnInLayer: drawnInLayer.length, drawnInLayerToo: drawnInLayerToo.length, inLayer: drawnInLayer.every(f => f.layer.id === layers[0]), sourceFirst: sourceCalls[0], sourceMoved, sourceAfter: sourceCalls.length,
                drawnAtPoint: drawnAtPoint.length, drawnAtPosition: drawnAtPosition.length, drawnAll: drawnAll.length, dataAtPosition: dataAtPosition.length, dataInBox: dataInBox.length, dataAll: dataAll.length, layer: typeof drawnAll[0]?.layer, first, moved, after: calls.length};
        });
        check(`[${renderer}] queryFeatures and querySource: a point, a position, a rectangle or the whole map, options in the place of at; watchFeatures and watchSource follow the map`,
            found.drawnInLayer > 0 && found.drawnInLayer === found.drawnInLayerToo && found.inLayer && found.sourceFirst > 0 && found.sourceMoved >= 2 && found.sourceAfter === found.sourceMoved && found.drawnAtPoint > 0 && found.drawnAtPosition > 0 && found.drawnAll > found.drawnAtPoint && found.dataAtPosition > 0 && found.dataInBox > 0 && found.dataAll >= found.dataInBox && found.layer === 'object'
            && found.first === 1 && found.moved >= 2 && found.after === found.moved, JSON.stringify(found));
        // 5a. The short forms of watchFeatures and watchSource, and a call with no listener (#4345).
        const watchForms = await page.evaluate(async () => {
            const h = window.t.host, wait = ms => new Promise(r => setTimeout(r, ms));
            const sources = Object.keys(window.t.spec.style.sources).filter(id => window.t.spec.style.sources[id].type === 'vector');
            const n = {}, stops = [], errors = [];
            h._map.on('error', e => errors.push(String(e.error?.message)));
            stops.push(h.watchFeatures(f => { n.features = f.length; }));
            stops.push(h.watchFeatures({layers: []}, f => { n.options = f.length; }));
            stops.push(h.watchFeatures({x: 450, y: 300}, {}, f => { n.at = f.length; }));
            stops.push(h.watchSource(sources[0], f => { n.source = f.length; }));
            stops.push(h.watchSource(sources[0], {radius: 30}, f => { n.sourceOptions = f.length; }));
            stops.push(h.watchSource(sources[0], undefined, {}, f => { n.sourceAt = f.length; }));
            const none = h.watchFeatures({layers: ['a']});
            await wait(1500);
            stops.forEach(stop => stop());
            return {n, errors, none: typeof none};
        });
        check(`[${renderer}] watchFeatures and watchSource take a listener alone, options and a listener, or all of the arguments; no listener is an error of the map`,
            ['features', 'options', 'at', 'source', 'sourceOptions', 'sourceAt'].every(k => typeof watchForms.n[k] === 'number') && watchForms.n.options === 0 && watchForms.none === 'function'
            && watchForms.errors.length === 1 && watchForms.errors[0].includes('watchFeatures(): the last argument is not the listener function'), JSON.stringify(watchForms));

        // 5b. A listener that throws stops neither the watch nor the other listeners of the event (#22).
        const thrown = await page.evaluate(async () => {
            const h = window.t.host, wait = ms => new Promise(r => setTimeout(r, ms));
            let calls = 0, second = 0;
            const stop = h.watchFeatures({x: 450, y: 300}, {}, () => { if (!calls++) throw new Error('thrown by the test'); });
            await wait(600);
            h.moveTo({center: [-74.0105, 40.7045]});
            await wait(1500);
            stop();
            const offA = h.listen('test22', () => { throw new Error('thrown by a listener'); }), offB = h.listen('test22', () => second++);
            const log = console.error, reported = [], offError = h.listen('error', e => reported.push(e.error?.message));
            console.error = () => {};
            h._map.fire('test22');
            console.error = log;
            offA(); offB(); offError();
            return {calls, second, error: reported.join()};
        });
        check(`[${renderer}] a watchFeatures listener that throws is called again, and a listener that throws leaves the next listener its event and is reported as an error`,
            thrown.calls >= 2 && thrown.second === 1 && thrown.error === 'thrown by a listener', JSON.stringify(thrown));

        // 5d. The cluster methods of a GeoJSON source, as promises, and a message when the source has no clusters (#217).
        const clusters = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const points = Array.from({length: 12}, (_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [-74.0065 + (i % 4) * 0.0004, 40.7085 + Math.floor(i / 4) * 0.0004]}}));
            const spec = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 10}, renderer, attribution: false,
                sources: {pts: {type: 'geojson', cluster: true, data: {type: 'FeatureCollection', features: points}}, plain: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
                    layers: [{id: 'pts-circle', type: 'circle', source: 'pts', paint: {'circle-radius': 20}}]};
            const host = t.lib.createMap(el, spec);
            await idle(host);
            const found = await host.queryFeatures(undefined, {layers: ['pts-circle']});
            const id = found.find(f => f.properties.cluster)?.properties.cluster_id;
            const zoom = await host.clusterExpansionZoom('pts', id), children = await host.clusterChildren('pts', id);
            const all = await host.clusterLeaves('pts', id, {limit: Infinity}), two = await host.clusterLeaves('pts', id, {limit: 2, offset: 1}), ten = await host.clusterLeaves('pts', id);
            const failed = p => p.then(() => 'answered', e => e.message);
            const errors = [await failed(host.clusterExpansionZoom('plain', 1)), await failed(host.clusterLeaves('nothing', 1)), await failed(host.clusterChildren('pts', 999999)), await failed(host.clusterLeaves('pts', id, 2, 1))];
            const members = ['map' in host, '_map' in host];
            host.destroy(); el.remove();
            return {id, zoom, children: children.length, all: all.length, two: two.length, point: all[0]?.geometry.type, ten: ten.length, errors, members};
        }, renderer);
        check(`[${renderer}] clusterExpansionZoom, clusterChildren and clusterLeaves({limit, offset}) answer for a cluster, and reject with a message otherwise; the host has _map and no map (#503)`,
            typeof clusters.id === 'number' && clusters.zoom > 10 && clusters.children >= 1 && clusters.all === 12 && clusters.two === 2 && clusters.point === 'Point'
            && clusters.errors[0].startsWith('[map-jr-gl] clusterExpansionZoom(): ') && clusters.errors[1].includes('"nothing" is not a GeoJSON source') && clusters.errors[2].startsWith('[map-jr-gl] clusterChildren(): ')
            && clusters.ten === 10 && clusters.errors[3].startsWith('[map-jr-gl] clusterLeaves(): E503 the third argument is 2. Pass {limit, offset}') && clusters.members.join() === 'false,true', JSON.stringify(clusters));

        // 5d2. A GeoJSON source of `sources` whose id is a key of `data` needs no `data` of its own, at the start and when it is added by an update;
        // one with no `data` and no key warns in the development build (#1189).
        const optioned = await page.evaluate(async renderer => {
            const t = window.t, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const idle = host => new Promise(r => { let at = host.state.get().idle ? performance.now() : 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), done = () => { clearInterval(timer); off(); r(); }, timer = setInterval(() => at && performance.now() - at > 500 && done(), 50); setTimeout(done, 8000); });
            const points = n => ({type: 'FeatureCollection', features: Array.from({length: 12}, (_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [-74.0065 + (i % 4) * 0.0004 + n, 40.7085 + Math.floor(i / 4) * 0.0004]}}))});
            const layer = id => ({id, type: 'circle', source: id, paint: {'circle-radius': 20}});
            const warnings = [], warn = console.warn; console.warn = (...a) => { warnings.push(String(a[0])); };
            const first = {style: t.style, initialView: {center: [-74.0065, 40.7085], zoom: 10}, renderer, attribution: false, sources: {pts: {type: 'geojson', cluster: true}}, data: {pts: points(0)}, layers: [layer('pts')]};
            const host = t.lib.createMap(el, first);
            await idle(host);
            const clustered = id => host.queryFeatures(undefined, {layers: [id]}).then(f => f.some(x => x.properties.cluster));
            const one = await clustered('pts');
            host.update({...first, sources: {...first.sources, more: {type: 'geojson', cluster: true}, bare: {type: 'geojson'}}, data: {pts: first.data.pts, more: points(0.01)}, layers: [layer('pts'), layer('more')]});
            await idle(host);
            const two = await clustered('more');
            const bare = warnings.filter(w => w.includes('GeoJSON source "bare"')).length, others = warnings.filter(w => w.includes('GeoJSON source "pts"') || w.includes('GeoJSON source "more"')).length;
            console.warn = warn; host.destroy(); el.remove();
            return {one, two, bare, others, warnings};
        }, renderer);
        check(`[${renderer}] a GeoJSON source of "sources" with a key in "data" needs no "data" of its own, at the start and in an update, and a bare source warns (#1189)`,
            optioned.one && optioned.two && optioned.bare === 1 && optioned.others === 0, JSON.stringify(optioned));

        // 5c. A rejection of the question of watchFeatures is an error of the map, and is not lost (#92).
        const rejected = await page.evaluate(async () => {
            const h = window.t.host, log = console.error, reported = [], offError = h.listen('error', e => reported.push(e.error?.message));
            console.error = () => {};
            const stop = h.watchFeatures({lng: -74.0105, lat: 40.7045}, {}, () => {});
            await new Promise(r => setTimeout(r, 600));
            stop(); offError(); console.error = log;
            return reported.join(' | ');
        });
        check(`[${renderer}] a watchFeatures question that is rejected is reported as an error of the map`, rejected.includes('queryFeatures()'), rejected);

        // 6. The end. The queries that have no answer yet are rejected, and so is a query after it. No callback runs after it.
        const end = await page.evaluate(async () => {
            const t = window.t, h = t.host, said = p => Promise.race([p.then(() => 'answered', e => e.message), new Promise(r => setTimeout(() => r('not settled'), 2000))]);
            const sources = Object.keys(t.spec.style.sources).filter(id => t.spec.style.sources[id].type === 'vector');
            let clicks = 0, watched = 0;
            h.update(t.spec = {...t.spec, interactiveLayers: t.spec.style.layers.filter(l => l.source).map(l => l.id), onClick: () => clicks++});
            h._map.fire('click', {point: {x: 450, y: 300}, lngLat: {lng: -74.0105, lat: 40.7045}});
            h.watchSource(sources[0], undefined, {}, () => watched++);
            const waits = said(h.once('dragend'));
            const pending = said(h.querySource(sources[0])), height = said(h.queryElevation([-74.0105, 40.7045]));
            // (Queries that nobody awaits: destroy() must not make them unhandled rejections of the page, #787.)
            h.queryFeatures({x: 450, y: 300}); h.querySource(sources[0]); h.queryElevation([-74.0105, 40.7045]);
            const forgotten = [];
            addEventListener('unhandledrejection', e => forgotten.push(String(e.reason?.message ?? e.reason)));
            h.destroy(); h.update(t.spec);
            const later = said(h.querySource(sources[0])), onceLater = said(h.once('idle'));
            const out = {canvas: !!document.querySelector('#host canvas'), waits: await waits, onceLater: await onceLater, pending: await pending, height: await height, later: await later};
            await new Promise(r => setTimeout(r, 300));
            return {...out, clicks, watched, forgotten};
        });
        check(`[${renderer}] destroy removes the map`, !end.canvas);
        const gone = '[map-jr-gl] E10022 The query has no answer: the map was removed.';
        check(`[${renderer}] destroy rejects a once() that waits and a once() after it`,
            end.waits === '[map-jr-gl] E484 once("dragend"): the map was removed.' && end.onceLater === '[map-jr-gl] E484 once("idle"): the map was removed.', JSON.stringify(end));
        check(`[${renderer}] destroy rejects the queries that wait and a query after it, and onClick and a watchFeatures listener do not run after it`,
            end.pending === gone && end.height === gone && end.later === gone && end.clicks === 0 && end.watched === 0, JSON.stringify(end));
        check(`[${renderer}] destroy with queries that nobody awaits gives no unhandled rejection (#787)`, end.forgotten.length === 0, end.forgotten.join(' | '));
        const other = errors.filter(e => !e.includes('thrown by the test')); // (the browser reports what the listener of 5b threw)
        check(`[${renderer}] no page errors`, other.length === 0, other.slice(0, 2).join(' | '));
    } catch (e) { check(`[${renderer}] the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// (The checks below run with RENDERER=main, including the loop over both renderers near the end.)
if (only === 'worker') { await browser.close(); process.exit(failed ? 1 : 0); }
// With the main renderer, the sprite is requested as soon as the style is known, not once the engine file has loaded
// (#371). The engine file is held back until both files of the sprite have been requested, for 5 s at most; the
// engine then uses those answers and asks for no file a second time.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const asked = [];
        let release, seen = false;
        const sprite = new Promise(r => release = r);
        await page.route(/\/test-sprite\//, route => {
            const url = new URL(route.request().url()).pathname;
            asked.push(url);
            if (asked.length === 2) release();
            if (url.endsWith('.json')) return route.fulfill({contentType: 'application/json', body: JSON.stringify({dot: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}})});
            route.fulfill({contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64')});
        });
        await page.route(/map-jr-gl-engine-entry/, async route => { seen = await Promise.race([sprite.then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]); await route.continue(); });
        await page.goto(origin + '/bench');
        const idle = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style: {...style, sprite: location.origin + '/test-sprite/s'}, renderer: 'main', attribution: false});
            const ok = await Promise.race([new Promise(r => host.state.subscribe(s => s.idle, i => i && r(true))), new Promise(r => setTimeout(() => r(false), 30000))]);
            host.destroy(); el.remove();
            return ok;
        });
        check('[main] the sprite is requested before the engine file has loaded, and only once', seen && idle && asked.length === 2, JSON.stringify({seen, idle, asked}));
    } catch (e) { check('the early sprite test was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The file for the images of a style does not load (#495): an error of the map, and no unhandled rejection.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const rejections = [];
    page.on('pageerror', e => rejections.push(e.message));
    try {
        await page.route(/map-jr-gl-style-images/, route => route.abort());
        await page.goto(origin + '/bench');
        const got = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json(), errors = [];
            window.addEventListener('unhandledrejection', e => errors.push('unhandled ' + e.reason));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style: {...style, metadata: {'map-jr:images': {sq: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>'}}}, attribution: false, onError: e => errors.push(e.message)});
            // Wait for the error of the images (#735), then a little longer for a second one or a rejection.
            const own = () => errors.filter(e => !/^Tile /.test(e));
            for (const until = Date.now() + 30000; !own().length && Date.now() < until; ) await new Promise(r => setTimeout(r, 100));
            await new Promise(r => setTimeout(r, 300));
            host.destroy(); el.remove();
            // (A tile that the demo server answers with an error under load is not the fault of this check.)
            return {got: own(), tiles: errors.length - own().length};
        });
        check('the file for the images of a style does not load: the map reports an error and the page has no unhandled rejection',
            got.got.length === 1 && got.got[0] === '[map-jr-gl] E495 https://map-jr.org/e/495' && !rejections.length, JSON.stringify({...got, rejections, step: got.got.length ? undefined : 'no error of the images within 30 s'}));
    } catch (e) { check('the test of a failed style-images file was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The parts of the worker load on demand (#79): a map of vector tiles requests none, a map with a GeoJSON source
// requests the GeoJSON part once in each tile worker for both of its maps and draws its data, and a part that does not load gives an error
// that names the file. (The requests of a worker are seen in Chromium only.)
for (const renderer of ['worker', 'main']) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const parts = [];
        page.context().on('request', r => { const m = /map-jr-gl-worker-(\w+)\.js/.exec(r.url()); if (m) parts.push(m[1]); });
        await page.goto(origin + '/bench');
        // The requests of these checks are those of a worker renderer that draws; a browser that cannot draw in a worker has the fallback (#3118).
        const partsDraw = renderer !== 'worker' || await workerRenders(page);
        const checkParts = (name, ok, detail) => partsDraw ? check(name, ok, detail) : skip(name, noWorkerRender);
        const run = (what, missing) => page.evaluate(async ({renderer, what, missing}) => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json(), errors = [];
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]}};
            // (The elevation tile of `terrain` is one picture in the page: 1000 m everywhere in the terrarium encoding.)
            const dc = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), cg = dc.getContext('2d');
            cg.fillStyle = 'rgb(131,232,0)'; cg.fillRect(0, 0, 256, 256);
            const spec = what === 'vector' ? {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}}
                : what === 'terrain' ? {style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [dc.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, terrain: {source: 'dem'},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}]}, initialView: {center: [7.7, 46], zoom: 10, pitch: 50}}
                : what === 'within' ? {style: {version: 8, sources: {pt: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}},
                    {id: 'pt', type: 'circle', source: 'pt', paint: {'circle-radius': 60, 'circle-color': ['case', ['within', square.geometry], '#00f', '#0f0']}}]}, initialView: {center: [0, 0], zoom: 1}}
                : {style: {version: 8, sources: {sq: {type: 'geojson', data: square}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f'}}]}, initialView: {center: [0, 0], zoom: 1}};
            const made = [0, 1].map(() => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                return {el, host: lib.createMap(el, {...spec, renderer, attribution: false, onError: e => errors.push(e.message)})};
            });
            const idle = await Promise.all(made.map(({host}) => new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 10000); })));
            if (missing) for (let i = 0; i < 50 && !errors.length; i++) await new Promise(r => setTimeout(r, 100));
            const b = await made[1].host.toBlob(), bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
            g.drawImage(bmp, 0, 0);
            const centre = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
            const ground = what === 'terrain' ? Math.round(await made[1].host.queryElevation([7.7, 46])) : undefined;
            for (const {host, el} of made) { host.destroy(); el.remove(); }
            return {idle, centre, ground, errors: [...new Set(errors)]};
        }, {renderer, what, missing});
        const vector = await run('vector'), afterVector = parts.splice(0);
        const geojson = await run('geojson'), afterGeoJSON = parts.splice(0);
        const terrain = await run('terrain'), afterTerrain = parts.splice(0);
        const within = await run('within'), afterWithin = parts.splice(0);
        const seen = browserName === 'chromium';
        // Every map loads the part `query` (#2342) after its second frame, in each thread: the tile workers, and the engine worker with the worker renderer. The other parts are counted without it.
        // (A tile worker without OffscreenCanvas loads the part colors for the color names of the data, #72, #2875.)
        const noCanvasInWorker = !await inWorker(page, 'typeof OffscreenCanvas !== "undefined"');
        const others = list => list.filter(p => p !== 'query' && !(noCanvasInWorker && p === 'colors')), queries = list => list.filter(p => p === 'query').length;
        // The threads: the tile workers (src/page/loader.ts: max(1, min(4, cores - 2)), shared by the two maps), and with the worker renderer one engine worker for each map.
        const tileWorkers = Math.max(1, Math.min(4, (await page.evaluate(() => navigator.hardwareConcurrency || 4)) - 2));
        // (The tile workers live 3 s after the maps of a run were removed, and the maps of the next run take them with the part
        // that they have loaded, #2998: with the main renderer only the first run must request it.)
        const queryOnce = (list, first) => queries(list) >= (first || renderer === 'worker' ? 1 : 0) && queries(list) <= tileWorkers + (renderer === 'worker' ? 2 : 0);
        // 3D terrain (#1849): the engine loads the part for elevation data. In an engine worker that is the file of the part,
        // which the page fetches once with the style; an engine on the page imports the chunk of the same part instead.
        const demName = `[${renderer}] the parts of the worker: a map with 3D terrain loads the part dem (${renderer === 'worker' ? 'one request of the file' : 'its chunk, not the file'}) and is idle with the height of the ground (#1849)`;
        // (Elevation tiles are decoded with OffscreenCanvas in the tile workers; WebKit on Windows has none, #2875.)
        if (!await inWorker(page, 'typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined"')) skip(demName, 'no OffscreenCanvas in workers');
        else checkParts(`[${renderer}] the parts of the worker: a map with 3D terrain loads the part dem (${renderer === 'worker' ? 'one request of the file' : 'its chunk, not the file'}) and is idle with the height of the ground (#1849)`,
            terrain.idle.every(Boolean) && !terrain.errors.length && terrain.ground === 1000 && (!seen || queryOnce(afterTerrain) && (renderer === 'worker' ? others(afterTerrain).length === 1 && others(afterTerrain)[0] === 'dem' : others(afterTerrain).length === 0)),
            JSON.stringify({terrain, afterTerrain}));
        checkParts(`[${renderer}] the parts of the worker: a map of vector tiles requests none but the part query, and two maps with a GeoJSON source request the GeoJSON part once in each tile worker and draw it (#79)`,
            vector.idle.every(Boolean) && !vector.errors.length && geojson.idle.every(Boolean) && !geojson.errors.length && geojson.centre[2] > 200 && geojson.centre[0] < 50 &&
            (!seen || (others(afterVector).length === 0 && queryOnce(afterVector, true) && queryOnce(afterGeoJSON) && others(afterGeoJSON).length >= 1 && others(afterGeoJSON).length <= tileWorkers && others(afterGeoJSON).every(p => p === 'geojson'))), JSON.stringify({vector, afterVector, geojson, afterGeoJSON}));
        // `within` and `distance` (#1707): a style that uses one loads their part, and its tiles wait for it.
        check(`[${renderer}] the parts of the worker: two maps whose style uses "within" load the part within and draw its result (#1707)`,
            within.idle.every(Boolean) && !within.errors.length && within.centre[2] > 200 && within.centre[1] < 50 && (!seen || afterWithin.includes('within')), JSON.stringify({within, afterWithin}));
        if (seen) {
            // The part of `within` does not load: one warning names the file, and the map is idle with the result false.
            const noPart = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const warnings = [];
                noPart.on('console', m => { if (m.type() === 'warning' && m.text().includes('within')) warnings.push(m.text()); });
                await noPart.route(/map-jr-gl-worker-within\.js/, route => route.abort());
                await noPart.goto(origin + '/bench');
                const got = await noPart.evaluate(async renderer => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [], square = {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const host = lib.createMap(el, {style: {version: 8, sources: {pt: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'pt', type: 'circle', source: 'pt', paint: {'circle-radius': 60, 'circle-color': ['case', ['within', square], '#00f', '#0f0']}}]},
                        initialView: {center: [0, 0], zoom: 1}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const idle = await new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 10000); });
                    const b = await host.toBlob(), bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const centre = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
                    host.destroy(); el.remove();
                    return {idle, centre, errors};
                }, renderer);
                check(`[${renderer}] the part of "within" does not load: one warning names the file, and the map is idle and draws "within" as false (#1707)`,
                    got.idle && !got.errors.length && got.centre[1] > 200 && warnings.length === 1 && warnings[0].startsWith('[map-jr-gl]') && warnings[0].includes('map-jr-gl-worker-within.js'), JSON.stringify({got, warnings}));
            } finally { await noPart.close(); }
            // (A new page: its workers have not loaded the part.)
            const other = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                await other.route(/map-jr-gl-worker-geojson\.js/, route => route.abort());
                await other.goto(origin + '/bench');
                const failed = await other.evaluate(async renderer => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const host = lib.createMap(el, {style: {version: 8, sources: {sq: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'sq', type: 'circle', source: 'sq'}]}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    for (let i = 0; i < 80 && !errors.length; i++) await new Promise(r => setTimeout(r, 100));
                    // (The tiles of the view, their retries and a query fail too: they add no second error.)
                    await host.queryRenderedFeatures?.().catch?.(() => {});
                    await new Promise(r => setTimeout(r, 2500));
                    host.destroy(); el.remove();
                    return errors;
                }, renderer);
                check(`[${renderer}] a part of the worker that does not load: the map reports one error that names the file (#79)`,
                    failed.length === 1 && /^\[map-jr-gl\] E(21846|31846) https:\/\/map-jr\.org\/e\/\1 /.test(failed[0]) && failed[0].includes('map-jr-gl-worker-geojson.js'), JSON.stringify(failed));
            } finally { await other.close(); }
            // The globe (#2075): the tile workers cut its tiles with the part `subdivide`. When that part does not load, the
            // map reports it once and draws its vector tiles without the cut. After setProjection to the globe, the page
            // fetches the part once for all tile workers.
            const globe = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const asked = [];
                globe.context().on('request', r => { if (/map-jr-gl-worker-subdivide\.js/.test(r.url())) asked.push(r.url()); });
                await globe.goto(origin + '/bench');
                const run = (projection) => globe.evaluate(async ({renderer, projection}) => {
                    const lib = await import('/dist/map-jr-gl.js'), omt = (await (await fetch('/style.json')).json()).sources.omt, errors = [];
                    const style = {version: 8, ...projection === 'globe' ? {projection: {type: 'globe'}} : {}, sources: {omt},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: {'fill-color': '#00f'}}]};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                    const host = lib.createMap(el, {style, initialView: {center: [-74, 40.7], zoom: 3}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    let ok = await until(() => host.state.get().idle, 15000);
                    // (The map is busy with the tiles of the globe, and then idle again.)
                    if (projection === 'later') { host._map.setProjection({type: 'globe'}); await until(() => !host.state.get().idle, 3000); ok = await until(() => host.state.get().idle, 15000); }
                    // (The pixels of the water layer: a query finds the features of a tile that failed to build, a picture does not.)
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const px = g.getImageData(0, 0, bmp.width, bmp.height).data;
                    let water = 0;
                    for (let i = 0; i < px.length; i += 4) if (px[i + 2] > 200 && px[i] < 50) water++;
                    host.destroy(); el.remove();
                    return {idle: ok, water, errors};
                }, {renderer, projection});
                const later = await run('later'), laterAsked = asked.splice(0);
                await globe.context().route(/map-jr-gl-worker-subdivide\.js/, route => route.fulfill({status: 404, body: ''}));
                // (A new page: its workers have not loaded the part.)
                await globe.goto(origin + '/bench');
                const missing = await run('globe');
                check(`[${renderer}] the part subdivide does not load: the globe reports one error that names the file, draws its vector tiles and is idle (#2075)`,
                    missing.idle && missing.water > 0 && missing.errors.length === 1 && missing.errors[0].includes('map-jr-gl-worker-subdivide.js'), JSON.stringify(missing));
                check(`[${renderer}] setProjection to the globe: the page fetches the part subdivide once for all tile workers, and the globe draws its vector tiles (#2075)`,
                    later.idle && later.water > 0 && !later.errors.length && laterAsked.length === 1, JSON.stringify({later, laterAsked}));
            } finally { await globe.close(); }
            // The layer types heatmap, hillshade and color-relief draw with the part `layers` (#2215). A heatmap map loads
            // it once and draws; when it does not load, the map reports one error and is idle without the heatmap.
            const rare = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const asked = [], file = /map-jr-gl-(worker-layers|layers-more-[\w-]+)\.js/;
                rare.context().on('request', r => { if (file.test(r.url())) asked.push(r.url()); });
                const run = () => rare.evaluate(async renderer => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    const style = {version: 8, sources: {pt: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'heat', type: 'heatmap', source: 'pt', paint: {'heatmap-radius': 60, 'heatmap-intensity': 3}}]};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    const idle = await until(() => host.state.get().idle, 15000);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const centre = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
                    host.destroy(); el.remove();
                    return {idle, centre, errors};
                }, renderer);
                await rare.goto(origin + '/bench');
                const drawn = await run(), drawnAsked = asked.splice(0);
                // With 3D terrain a heatmap is drawn on the screen, as in MapLibre GL JS (#2590). It was drawn into the
                // pictures of the ground, where a bump at pitch 60 was a third as wide as without terrain.
                // `wide`: the pixels of the middle row and of the middle column that the heatmap colors, on flat ground
                // of height 0.
                const wide = (terrain, globe) => rare.evaluate(async ({renderer, terrain, globe}) => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), d = dem.getContext('2d');
                    d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
                    const style = {version: 8, sources: {pt: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}},
                        dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'heat', type: 'heatmap', source: 'pt', paint: {'heatmap-radius': 40, 'heatmap-intensity': 3}}],
                    ...terrain ? {terrain: {source: 'dem'}} : {}, ...globe ? {projection: {type: 'globe'}} : {}};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 3, pitch: 60}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    const idle = await until(() => host.state.get().idle, 15000);
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const count = data => { let k = 0; for (let i = 0; i < data.length; i += 4) if (Math.min(data[i], data[i + 1], data[i + 2]) < 225) k++; return k; };
                    const n = count(g.getImageData(0, bmp.height >> 1, bmp.width, 1).data), m = count(g.getImageData(bmp.width >> 1, 0, 1, bmp.height).data);
                    host.destroy(); el.remove();
                    return {idle, n, m, errors};
                }, {renderer, terrain, globe});
                for (const globe of [false, true]) {
                    const flat = await wide(false, globe), raised = await wide(true, globe);
                    await checkDecoding(rare, `[${renderer}] a heatmap on 3D terrain${globe ? ' on the globe' : ''} has the size that it has without terrain (#2590)`,
                        flat.idle && raised.idle && !flat.errors.length && !raised.errors.length && flat.n > 20 && flat.m > 20 && Math.abs(raised.n / flat.n - 1) < 0.15 && Math.abs(raised.m / flat.m - 1) < 0.15, JSON.stringify({flat, raised}));
                }
                await rare.context().route(file, route => route.fulfill({status: 404, body: ''}));
                // (A new page: it has not loaded the part.)
                await rare.goto(origin + '/bench');
                const missing = await run();
                checkParts(`[${renderer}] a heatmap loads the part layers once, is idle and draws (#2215)`,
                    drawn.idle && !drawn.errors.length && drawnAsked.length === 1 && drawn.centre[0] > 200 && drawn.centre[2] < 100, JSON.stringify({drawn, drawnAsked}));
                check(`[${renderer}] the part layers does not load: the map reports one error, is idle and draws its other layers (#2215)`,
                    missing.idle && missing.errors.length === 1 && /layers/.test(missing.errors[0]) && missing.centre.slice(0, 3).every(v => v > 250), JSON.stringify(missing));
            } finally { await rare.close(); }
            // Vertical text is the part `vertical` (#3122). A map whose labels have no `text-writing-mode` with "vertical"
            // never asks for it, also with ideographs. A map with a vertical label asks for it, is idle, and draws the
            // label in a column: the label is found below its point and not beside it.
            const columns = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const asked = [], file = /map-jr-gl-(worker-vertical|vertical-[\w-]+)\.js/;
                columns.context().on('request', r => { if (file.test(r.url())) asked.push(r.url()); });
                const run = (vertical) => columns.evaluate(async ({renderer, vertical}) => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                        layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': '地図地図', 'text-size': 24, 'text-allow-overlap': true, ...vertical ? {'text-writing-mode': ['vertical']} : {}}},
                            {id: 'latin', type: 'symbol', source: 'p', layout: {'text-field': 'Main Street', 'text-offset': [0, 3], 'text-allow-overlap': true}}]};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:400px'}));
                    const host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 4}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    const idle = await until(() => host.state.get().idle, 15000);
                    const hit = async (dx, dy) => (await host.queryFeatures({x: 200 + dx, y: 200 + dy}, {layers: ['t']})).length;
                    const out = {idle, below: await hit(0, 40), beside: await hit(40, 0), errors};
                    host.destroy(); el.remove();
                    return out;
                }, {renderer, vertical});
                await columns.goto(origin + '/bench');
                const flat = await run(false), flatAsked = asked.splice(0);
                const upright = await run(true), uprightAsked = asked.splice(0);
                check(`[${renderer}] a map without vertical labels never asks for the part vertical (#3122)`,
                    flat.idle && !flat.errors.length && flatAsked.length === 0, JSON.stringify({flat, flatAsked}));
                check(`[${renderer}] a vertical label loads the part vertical, and the map is idle with the label in a column (#3122)`,
                    upright.idle && !upright.errors.length && uprightAsked.length > 0 && upright.below === 1 && upright.beside === 0, JSON.stringify({upright, uprightAsked}));
                // A part that does not load: the map reports one error that names the file, is idle, and writes the label
                // horizontally. The next map asks for the part again (#3122, as the other parts, #2950).
                await columns.context().route(file, route => route.fulfill({status: 404, body: ''}));
                // (A new page: it has not loaded the part.)
                await columns.goto(origin + '/bench');
                const missing = await run(true), missingAsked = asked.splice(0);
                const again = await run(true), againAsked = asked.splice(0);
                check(`[${renderer}] the part vertical does not load: one error that names the file, the map is idle and the label horizontal, and the next map asks again (#3122)`,
                    missing.idle && missing.errors.length === 1 && /vertical/.test(missing.errors[0]) && missing.below === 0 && missing.beside === 1 && missingAsked.length > 0
                    && again.idle && again.errors.length === 1 && againAsked.length > 0, JSON.stringify({missing, missingAsked, again, againAsked}));
            } finally { await columns.close(); }
            // The queries of features are the part `query` (#2342). A map loads it after its first `idle`, and a query
            // finds the features. When the part does not load, a query rejects with an error that names the file, and
            // the map stays idle.
            const asks = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const asked = [], file = /map-jr-gl-(worker-query|engine-query-[\w-]+)\.js/;
                asks.context().on('request', r => { if (file.test(r.url())) asked.push(r.url()); });
                const run = () => asks.evaluate(async renderer => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    const style = {version: 8, sources: {pt: {type: 'geojson', data: {type: 'Feature', properties: {name: 'a'}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'dot', type: 'circle', source: 'pt', paint: {'circle-radius': 10}}]};
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    const idle = await until(() => host.state.get().idle, 15000);
                    const found = await host.queryFeatures({x: 100, y: 75}).then(f => f.map(x => x.properties.name).join(), e => 'rejected: ' + e.message);
                    const still = host.state.get().idle;
                    host.destroy(); el.remove();
                    return {idle, found, still, errors};
                }, renderer);
                await asks.goto(origin + '/bench');
                const answered = await run(), answeredAsked = asked.splice(0);
                await asks.context().route(file, route => route.fulfill({status: 404, body: ''}));
                // (A new page: it has not loaded the part.)
                await asks.goto(origin + '/bench');
                const missing = await run();
                check(`[${renderer}] a map loads the part query, and a query finds the feature (#2342)`,
                    answered.idle && answered.found === 'a' && !answered.errors.length && answeredAsked.length > 0, JSON.stringify({answered, answeredAsked}));
                check(`[${renderer}] the part query does not load: a query rejects with an error that names the file, and the map stays idle (#2342)`,
                    missing.idle && missing.still && /^rejected: \[map-jr-gl\] .*query/.test(missing.found) && !missing.errors.length, JSON.stringify(missing));
            } finally { await asks.close(); }
            // A hillshade on 3D terrain whose part `layers` comes after the pictures of the ground tiles were drawn (#2215):
            // the pictures are drawn again with the hillshade. The same for a hillshade that `update()` adds after load, and
            // on the globe. Each picture is compared with the one where the part comes at once.
            for (const mode of ['load', 'update', 'globe']) {
            const shade = await browser.newPage({viewport: {width: 900, height: 600}});
            try {
                const run = (mode) => shade.evaluate(async ({renderer, mode}) => {
                    const lib = await import('/dist/map-jr-gl.js'), errors = [];
                    // (Terrarium heights that rise from west to east in steps: the hillshade has slopes to shade.)
                    const dc = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), cg = dc.getContext('2d');
                    for (let x = 0; x < 256; x++) { cg.fillStyle = `rgb(${128 + (x >> 3)},${(x * 37) & 255},0)`; cg.fillRect(x, 0, 1, 256); }
                    const hill = {id: 'hs', type: 'hillshade', source: 'dem', paint: {'hillshade-shadow-color': '#000', 'hillshade-highlight-color': '#000', 'hillshade-accent-color': '#000', 'hillshade-exaggeration': 1}};
                    const style = (withHill) => ({version: 8, ...mode === 'globe' ? {projection: {type: 'globe'}} : {},
                        sources: {dem: {type: 'raster-dem', tiles: [dc.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}}, terrain: {source: 'dem'},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...withHill ? [hill] : []]});
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                    const view = mode === 'globe' ? {center: [7.7, 46], zoom: 3, pitch: 40} : {center: [7.7, 46], zoom: 10, pitch: 60};
                    const host = lib.createMap(el, {style: style(mode !== 'update'), initialView: view, renderer, attribution: false, onError: e => errors.push(e.message)});
                    const until = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 50) await new Promise(r => setTimeout(r, 50)); return f(); };
                    let idle = await until(() => host.state.get().idle, 15000);
                    if (mode === 'update') { host.update({style: style(true), initialView: view}); await until(() => !host.state.get().idle, 1000); idle = await until(() => host.state.get().idle, 15000); }
                    const bmp = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const px = g.getImageData(0, 0, bmp.width, bmp.height).data;
                    let dark = 0;
                    for (let i = 0; i < px.length; i += 4) if (px[i] < 200) dark++;
                    host.destroy(); el.remove();
                    return {idle, dark, errors};
                }, {renderer, mode});
                await shade.goto(origin + '/bench');
                const soon = await run(mode);
                await shade.context().route(/map-jr-gl-(worker-layers|layers-more-[\w-]+)\.js/, async route => { const res = await route.fetch(); await new Promise(r => setTimeout(r, 1500)); await route.fulfill({response: res}); });
                // (A new page: it has not loaded the part.)
                await shade.goto(origin + '/bench');
                const late = await run(mode);
                await checkDecoding(shade, `[${renderer}] a hillshade on 3D terrain (${mode}) whose part layers comes 1.5 s late draws as when it comes at once (#2215)`,
                    late.idle && soon.idle && !late.errors.length && soon.dark > 500 && Math.abs(late.dark - soon.dark) < soon.dark * 0.05, JSON.stringify({soon, late}));
            } finally { await shade.close(); }
            }
            // 3D terrain whose part comes late (#1849): the tiles of the flat layers are requested while the part loads,
            // and do not wait for it (they did, behind the elevation tiles, by more than 3 s).
            if (renderer === 'worker') {
                const late = await browser.newPage({viewport: {width: 900, height: 600}});
                try {
                    let partAt = 0, rasterAt = 0;
                    await late.context().route(/map-jr-gl-worker-dem\.js/, async route => { const res = await route.fetch(); await new Promise(r => setTimeout(r, 1500)); partAt = Date.now(); await route.fulfill({response: res}); });
                    await late.context().route(/\/late-raster\//, route => { rasterAt ||= Date.now(); return route.fulfill({status: 404}); });
                    late.context().on('request', r => { if (/\/late-raster\//.test(r.url())) rasterAt ||= Date.now(); });
                    await late.goto(origin + '/bench');
                    const errors = await late.evaluate(async () => {
                        const lib = await import('/dist/map-jr-gl.js'), errors = [];
                        const dc = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), cg = dc.getContext('2d');
                        cg.fillStyle = 'rgb(131,232,0)'; cg.fillRect(0, 0, 256, 256);
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                        const host = lib.createMap(el, {style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [dc.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10},
                            r: {type: 'raster', tiles: [location.origin + '/late-raster/{z}/{x}/{y}.png'], tileSize: 256}}, terrain: {source: 'dem'},
                            layers: [{id: 'r', type: 'raster', source: 'r'}]}, initialView: {center: [7.7, 46], zoom: 10, pitch: 50}, renderer: 'worker', attribution: false, onError: e => errors.push(e.message)});
                        await new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(r, 10000); });
                        host.destroy(); el.remove();
                        return errors.filter(m => !/late-raster|404/.test(m));
                    });
                    checkParts(`[${renderer}] 3D terrain whose part comes 1.5 s late: the tiles of the flat layers are requested before the part arrives (#1849)`,
                        rasterAt > 0 && partAt > 0 && rasterAt < partAt && !errors.length, JSON.stringify({early: partAt - rasterAt, errors}));
                } finally { await late.close(); }
            }
        } else skip(`[${renderer}] a part of the worker that does not load: the map reports one error that names the file (#79)`, `${browserName} does not show the requests of a worker to Playwright`);
    } catch (e) { check(`[${renderer}] the test of the parts of the worker was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The CSS color names (#72): the worker file has no table of them. A worker asks the browser for a name and gets the
// value of the table of MapLibre GL JS (here the table of the part `colors`) for each of the 148 names, and refuses
// the system colors and `currentcolor`. A tile worker without `OffscreenCanvas` (Safari before 16.4, WebKit on Windows)
// loads the part before it builds a tile, and draws a name of the style and a name of the data.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const parts = [];
        page.context().on('request', r => { const m = /map-jr-gl-worker-(\w+)\.js/.exec(r.url()); if (m) parts.push(m[1]); });
        await page.goto(origin + '/bench');
        // (The worker file exports `parseColor` under a short name: scripts/worker-exports.mjs, #4686.)
        const names = await page.evaluate(parseColor => new Promise(resolve => {
            const files = ['map-jr-gl-worker.js', 'map-jr-gl-worker-colors.js'].map(f => JSON.stringify(`${location.origin}/dist/${f}`));
            const code = `importScripts(${files.join()}); const table = MapJrPart.NAMED, p = MapJrWorker.${parseColor}, wrong = [], refused = [];
                for (const name in table) if (JSON.stringify(p(name)) !== JSON.stringify(p(table[name])) || JSON.stringify(p(name.toUpperCase())) !== JSON.stringify(p(table[name]))) wrong.push(name + '=' + JSON.stringify(p(name)));
                for (const name of ['canvas', 'buttontext', 'highlight', 'currentcolor', 'window', 'menu', 'redd']) if (p(name) !== null) refused.push(name);
                postMessage({count: Object.keys(table).length, wrong, refused, canvas: typeof OffscreenCanvas});`;
            const w = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})));
            w.onmessage = e => { if (e.data.count !== undefined) { resolve(e.data); w.terminate(); } };
            w.onerror = e => { e.preventDefault(); resolve({error: e.message}); };
        }), workerExportNames().get('parseColor'));
        const colorsName = '[worker] each of the 148 CSS color names gives the value of the table in a worker that asks the browser, and system colors are not colors (#72)';
        // (A worker without OffscreenCanvas cannot ask the browser; the fallback below checks that case, #2875.)
        if (names.canvas === 'undefined') skip(colorsName, 'no OffscreenCanvas in workers');
        else check(colorsName, names.count === 148 && names.canvas === 'function' && !names.wrong?.length && !names.refused?.length, JSON.stringify(names));
        parts.length = 0;
        const fallback = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), errors = [];
            const url = URL.createObjectURL(new Blob([`delete self.OffscreenCanvas; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
            lib.configure({createWorker: () => new Worker(url)});
            const square = (x, c) => ({type: 'Feature', properties: {c}, geometry: {type: 'Polygon', coordinates: [[[x - 40, -40], [x, -40], [x, 40], [x - 40, 40], [x - 40, -40]]]}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {sq: {type: 'geojson', data: {type: 'FeatureCollection', features: [square(0, 'RebeccaPurple'), square(40, 'x')]}}}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'data', type: 'fill', source: 'sq', filter: ['==', ['get', 'c'], 'RebeccaPurple'], paint: {'fill-color': ['to-color', ['get', 'c']]}},
                {id: 'style', type: 'fill', source: 'sq', filter: ['==', ['get', 'c'], 'x'], paint: {'fill-color': ['match', ['get', 'c'], 'x', 'darkorange', 'black']}}]},
            initialView: {center: [0, 0], zoom: 1}, renderer: 'main', attribution: false, onError: e => errors.push(e.message)});
            const idle = await new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 10000); });
            const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const at = x => Array.from(g.getImageData(Math.round(bmp.width * x), bmp.height >> 1, 1, 1).data).slice(0, 3).join();
            const out = {idle, errors, data: at(0.3), style: at(0.7)};
            host.destroy(); el.remove(); lib.configure({createWorker: undefined});
            return out;
        });
        // (#663399 is rebeccapurple, #ff8c00 darkorange. Chromium alone shows the requests of a worker to Playwright.)
        check('[main] a tile worker without OffscreenCanvas loads the part colors and draws a color name of the data and one of the style (#72)',
            fallback.idle && !fallback.errors.length && fallback.data === '102,51,153' && fallback.style === '255,140,0' && (browserName !== 'chromium' || parts.includes('colors')),
            JSON.stringify({fallback, parts}));
        // The part `colors` fails (#2449): a color name of the data gives the fallback of the expression and not black, the part is
        // asked for again by a later tile, and a name draws in its color once the part answers. Chromium alone shows a worker's requests.
        for (const next of browserName === 'chromium' ? ['answers', 'hangs'] : []) {
            let mode = 'fails', asked = 0;
            await page.context().route(/map-jr-gl-worker-colors\.js/, route => { asked++; return mode === 'fails' ? route.fulfill({status: 404, body: 'no'}) : mode === 'hangs' ? new Promise(() => {}) : route.continue(); });
            const retry = await page.evaluate(async () => {
                const lib = await import('/dist/map-jr-gl.js'), errors = [];
                const url = URL.createObjectURL(new Blob([`delete self.OffscreenCanvas; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                lib.configure({createWorker: () => new Worker(url)});
                const square = (x, c) => ({type: 'Feature', properties: {c}, geometry: {type: 'Polygon', coordinates: [[[x - 40, -40], [x, -40], [x, 40], [x - 40, 40], [x - 40, -40]]]}});
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
                const host = lib.createMap(el, {style: {version: 8, sources: {sq: {type: 'geojson', data: {type: 'FeatureCollection', features: [square(0, 'RebeccaPurple')]}}}, layers: [
                    {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'data', type: 'fill', source: 'sq', paint: {'fill-color': ['to-color', ['get', 'c'], '#0000ff']}}]},
                initialView: {center: [0, 0], zoom: 1}, renderer: 'main', attribution: false, onError: e => errors.push(e.message)});
                const idle = () => new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 10000); });
                const at = async () => {
                    const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    return Array.from(g.getImageData(Math.round(bmp.width * 0.3), bmp.height >> 1, 1, 1).data).slice(0, 3).join();
                };
                const out = {idle: await idle(), first: await at(), errors};
                window.__retry = {host, el, lib, idle, at};
                return out;
            });
            mode = next === 'answers' ? 'ok' : 'hangs';
            await new Promise(r => setTimeout(r, 2500)); // (a retry waits 2 s after a failure)
            const later = await page.evaluate(async next => {
                const {host, el, lib, at} = window.__retry;
                host.moveTo({zoom: 2, duration: 0});
                // (The pixel is what the check measures: it waits for it to take the color of the name, or for the fallback to stay when the part hangs.)
                const want = next === 'answers' ? '102,51,153' : '0,0,255';
                let second = await at();
                for (let i = 0; i < 150 && (second !== want || next === 'hangs' && !host.state.get().idle); i++) { await new Promise(r => setTimeout(r, 100)); second = await at(); }
                const out = {idle: host.state.get().idle, second};
                host.destroy(); el.remove(); lib.configure({createWorker: undefined});
                return out;
            }, next);
            await page.context().unroute(/map-jr-gl-worker-colors\.js/);
            check(next === 'answers' ? '[main] a worker whose part colors failed draws the fallback and not black, then asks again on a later tile and draws the name (#2449)' : '[main] a worker whose second request for the part colors never answers still serves tiles and reaches idle (#2449)',
                retry.idle && retry.first === '0,0,255' && retry.errors.length <= 1 && later.idle && later.second === (next === 'answers' ? '102,51,153' : '0,0,255') && asked >= 3, JSON.stringify({retry, later, asked}));
        }
    } catch (e) { check('the test of the CSS color names was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A style that is not a style (#539): an error of the map (`onError`) that says what is missing, no error
// of the page, and the map draws the next style. Each style is given as an object and as the answer of a URL.
for (const renderer of ['main', 'worker']) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const thrown = [];
    page.on('pageerror', e => thrown.push(e.message));
    try {
        await page.goto(origin + '/bench');
        const out = await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js'), wait = ms => new Promise(r => setTimeout(r, ms)), results = {}, unhandled = [];
            window.addEventListener('unhandledrejection', e => unhandled.push(String(e.reason?.message ?? e.reason)));
            const good = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const bad = {noLayers: {version: 8, sources: {}}, layersNotAList: {version: 8, sources: {}, layers: {bg: {type: 'background'}}}, notAnObject: 42};
            const url = style => 'data:application/json,' + encodeURIComponent(JSON.stringify(style));
            const run = async (name, style) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), errors = [];
                const spec = {style, renderer, attribution: false, onError: e => errors.push(e.message)};
                let host;
                try { host = lib.createMap(el, spec); } catch (e) { results[name] = {made: String(e.message)}; el.remove(); return; }
                await wait(700);
                const first = errors.join(' | ');
                // The next style is drawn, and a later style that is not a style gives an error again.
                host.update({...spec, style: good});
                const idle = await Promise.race([new Promise(r => host.state.subscribe(s => s.idle, i => i && r(true))), wait(5000).then(() => false)]);
                const before = errors.length;
                host.update(spec);
                await wait(700);
                results[name] = {first, idle, second: errors.slice(before).join(' | ')};
                host.destroy(); el.remove();
            };
            for (const [name, style] of Object.entries(bad)) { await run(name, style); await run(name + 'URL', url(style)); }
            // (A style with no "sources" has no source: its layers without a source are drawn.)
            await run('noSources', {version: 8, layers: good.layers});
            return {results, unhandled};
        }, renderer);
        const said = /^\[map-jr-gl\] E539 https:\/\/map-jr\.org\/e\/539$/;
        for (const [name, r] of Object.entries(out.results)) {
            if (name === 'noSources') check(`[${renderer}] a style with no "sources" is drawn without an error`, r.first === '' && r.idle && r.second === '', JSON.stringify(r));
            else check(`[${renderer}] a style that is not a style (${name}): one error of the map that names "layers", and update() with a good style draws`,
                said.test(r.first) && !r.first.includes(' | ') && r.idle && said.test(r.second) && !r.second.includes(' | '), JSON.stringify(r));
        }
        check(`[${renderer}] a style that is not a style gives no error of the page`, !thrown.length && !out.unhandled.length, JSON.stringify({thrown, unhandled: out.unhandled}));
    } catch (e) { check(`[${renderer}] the test of a style that is not a style was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A map that is removed while it starts again after a lost WebGL context gives the shared tile workers back once, so
// that another map on the page still gets tiles (#708, #97).
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(origin + '/bench');
        const out = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const idle = async m => { await wait(100); for (let i = 0; i < 300 && !m.state.get().idle; i++) await wait(50); return m.state.get().idle; };
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px'}));
            const view = {center: [-74.0065, 40.7085], zoom: 14};
            const elB = box(), b = lib.createMap(elB, {style, renderer: 'main', attribution: false, initialView: view});
            const elA = box(), a = lib.createMap(elA, {style, renderer: 'main', attribution: false, initialView: view});
            await idle(b); await idle(a);
            // restart() gives the workers back and then awaits the start of the new engine. The map is removed in a microtask after
            // the event, so that the removal comes before start() takes the workers again.
            let removed = false;
            a._map.on('webglcontextlost', () => queueMicrotask(() => { a.destroy(); elA.remove(); removed = true; }));
            a._map.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 100 && !removed; i++) await wait(50);
            await wait(500);
            // Map b needs new tiles: the place is far from the tiles that it has.
            b.moveTo({center: [-73.95, 40.78], zoom: 13, duration: 0});
            const ok = await idle(b);
            // (Workers that ended give no answer: the check waits 5 s for one.)
            const features = await Promise.race([b.queryFeatures([{x: 0, y: 0}, {x: 600, y: 400}]).then(f => f.length), wait(5000).then(() => 'no answer')]);
            b.destroy(); elB.remove();
            return {removed, idle: ok, features};
        });
        check('a map removed while it starts again after a lost WebGL context leaves the tile workers to the other map, which still loads tiles (#708)',
            out.removed && out.idle && typeof out.features === 'number' && out.features > 0, JSON.stringify(out));
    } catch (e) { check('the test of a map removed during its restart was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// `*-layer-blend` (#2758): each value draws the formula B(backdrop, source) of the W3C Compositing specification
// (https://www.w3.org/TR/compositing-1/#blending). An opaque fill covers one column for each value over an opaque
// background of another color, so the pixel in the middle of a column is B itself, computed here from the formulas.
{
    const lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const clip = c => {
        const l = lum(c), lo = Math.min(...c), hi = Math.max(...c);
        if (lo < 0) c = c.map(v => l + (v - l) * l / (l - lo));
        if (hi > 1) c = c.map(v => l + (v - l) * (1 - l) / (hi - l));
        return c;
    };
    const setLum = (c, l) => clip(c.map(v => v + l - lum(c)));
    const sat = c => Math.max(...c) - Math.min(...c);
    const setSat = (c, s) => { const lo = Math.min(...c), d = sat(c); return c.map(v => d > 0 ? (v - lo) * s / d : 0); };
    const each = f => (b, s) => b.map((v, i) => f(v, s[i]));
    const hard = (b, s) => s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s);
    const modes = {
        normal: (b, s) => s, multiply: each((b, s) => b * s), screen: each((b, s) => b + s - b * s), overlay: each((b, s) => hard(s, b)),
        darken: each(Math.min), lighten: each(Math.max), difference: each((b, s) => Math.abs(b - s)), exclusion: each((b, s) => b + s - 2 * b * s),
        'hard-light': each(hard), 'plus-lighter': each((b, s) => Math.min(1, b + s)),
        'soft-light': each((b, s) => s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * ((b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b)) - b)),
        'color-dodge': each((b, s) => b === 0 ? 0 : s === 1 ? 1 : Math.min(1, b / (1 - s))),
        'color-burn': each((b, s) => b === 1 ? 1 : s === 0 ? 0 : 1 - Math.min(1, (1 - b) / s)),
        hue: (b, s) => setLum(setSat(s, sat(b)), lum(b)), saturation: (b, s) => setLum(setSat(b, sat(s)), lum(b)),
        color: (b, s) => setLum(s, lum(b)), luminosity: (b, s) => setLum(b, lum(s)),
    };
    // (The red of the backdrop is below 0.25 and the source has channels above and below 0.5, so that soft-light takes each branch.)
    const below = [51, 153, 204], above = [204, 102, 77], names = Object.keys(modes);
    const want = names.map(n => modes[n](below.map(v => v / 255), above.map(v => v / 255)).map(v => Math.round(v * 255)));
    for (const renderer of renderers) {
        const page = await browser.newPage({viewport: {width: 640, height: 80}});
        try {
            await page.goto(origin + '/bench');
            await page.evaluate(async ({renderer, names, below, above}) => {
                const lib = await import('/dist/map-jr-gl.js');
                const idle = async map => { for (const end = Date.now() + 20000; !map.state.get().idle && Date.now() < end;) await new Promise(r => setTimeout(r, 50)); };
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:640px;height:80px;z-index:9'}));
                const background = {id: 'bg', type: 'background', paint: {'background-color': `rgb(${below})`}};
                const spec = {style: {version: 8, sources: {}, layers: [background]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false};
                const map = lib.createMap(el, spec);
                await idle(map);
                // One column of 30 pixels for each of the 17 values, 6 pixels apart.
                const column = i => { const [w, n] = map.unproject({x: 36 * i + 3, y: 10}), [e, s] = map.unproject({x: 36 * i + 33, y: 70}); return [[w, n], [e, n], [e, s], [w, s], [w, n]]; };
                const sources = Object.fromEntries(names.map((n, i) => [n, {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [column(i)]}}}]));
                const layers = names.map(n => ({id: n, type: 'fill', source: n, paint: {'fill-color': `rgb(${above})`, 'fill-antialias': false, 'fill-layer-blend': n}}));
                map.update({...spec, style: {version: 8, sources, layers: [background, ...layers]}});
                await new Promise(r => setTimeout(r, 300));
                await idle(map);
                await new Promise(r => setTimeout(r, 300));
            }, {renderer, names, below, above});
            const got = await page.evaluate(async ({png, count}) => {
                const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bitmap.width, height: bitmap.height}).getContext('2d');
                c.drawImage(bitmap, 0, 0);
                return Array.from({length: count}, (_, i) => Array.from(c.getImageData(36 * i + 18, 40, 1, 1).data.slice(0, 3)));
            }, {png: (await page.screenshot()).toString('base64'), count: names.length});
            const wrong = names.flatMap((n, i) => want[i].some((v, k) => Math.abs(v - got[i][k]) > 3) ? [`${n}: ${got[i]} (want ${want[i]})`] : []);
            check(`[${renderer}] each value of *-layer-blend draws the formula of the W3C Compositing specification over an opaque backdrop (#2758)`, !wrong.length, wrong.join('; '));
        } catch (e) { check(`[${renderer}] the test of the values of *-layer-blend was completed`, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
}
// A warning about an unsupported expression comes once on the page, not once for each thread that compiles the layer (#1141).
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    const said = [];
    page.on('console', m => { if (m.type() === 'warning' && m.text().includes('x1141')) said.push(m.text()); });
    try {
        await page.goto(origin + '/bench');
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const line = style.layers.find(l => l.type === 'line' && l['source-layer']);
            style.layers.push({...line, id: 'w1141', filter: ['x1141f'], paint: {'line-width': ['x1141p']}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0'}));
            const map = lib.createMap(el, {style, renderer, attribution: false});
            for (const end = Date.now() + 20000; !map.state.get().idle && Date.now() < end;) await new Promise(r => setTimeout(r, 50));
            await new Promise(r => setTimeout(r, 1000));
            map.destroy(); el.remove();
        }, renderer);
        const counts = {};
        for (const t of said) counts[t] = (counts[t] ?? 0) + 1;
        check(`[${renderer}] a warning about an unsupported expression or filter comes once on the page`, said.length > 0 && Object.values(counts).every(n => n === 1), JSON.stringify(counts));
    } catch (e) { check(`[${renderer}] the test of warnings once on the page was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A querySource that is asked right after createMap is answered when the engine falls back to the main thread (#3805). It is
// the case of NO_WORKER_WEBGL=1 (WebKit on Linux and Windows); elsewhere the worker renders and the answer comes at once.
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    if (renderer === 'worker') await noWorkerWebGLOn(page); // (the engine worker gets no WebGL and the map falls back, as in WebKit on Linux)
    try {
        await page.goto(origin + '/bench');
        const got = await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0'}));
            const map = lib.createMap(el, {style, renderer, attribution: false});
            const source = Object.keys(style.sources)[0];
            const answer = await Promise.race([map.querySource(source).then(f => Array.isArray(f), () => 'rejected'), new Promise(r => setTimeout(() => r('pending'), 15000))]);
            map.destroy(); el.remove();
            return answer;
        }, renderer);
        check(`[${renderer}] a querySource asked right after createMap is answered, also when the engine falls back to the main thread (#3805)`, got === true, String(got));
    } finally { await page.close(); }
}
// The tile workers serve every map of the page. A warning of a live map still comes after another map was removed (#1141).
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    const said = [];
    page.on('console', m => { if (m.type() === 'warning' && m.text().includes('y1141')) said.push(m.text()); });
    try {
        await page.goto(origin + '/bench');
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const idle = async map => { for (const end = Date.now() + 20000; !map.state.get().idle && Date.now() < end;) await new Promise(r => setTimeout(r, 50)); };
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0'}));
            const elB = box(), b = lib.createMap(elB, {style, renderer, attribution: false});
            await idle(b);
            const elA = box(), a = lib.createMap(elA, {style, renderer, attribution: false});
            await idle(a);
            a.destroy(); elA.remove();
            await new Promise(r => setTimeout(r, 300));
            const line = style.layers.find(l => l.type === 'line' && l['source-layer']);
            b.update({style: {...style, layers: [...style.layers, {id: 'w1141b', type: 'symbol', source: line.source, 'source-layer': line['source-layer'], layout: {'text-field': ['number-format', 1, {locale: 'y1141-!!'}]}}]}, renderer, attribution: false});
            await new Promise(r => setTimeout(r, 300));
            await idle(b);
            await new Promise(r => setTimeout(r, 1000));
            b.destroy(); elB.remove();
        }, renderer);
        check(`[${renderer}] a warning of a map comes after another map on the page was removed`, said.length === 1, JSON.stringify(said));
    } catch (e) { check(`[${renderer}] the test of warnings after a removed map was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A map that is destroyed while it loads (React StrictMode does this on each mount), and two maps in one element.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const warnings = [];
    page.on('console', m => { if (m.type() === 'warning') warnings.push(m.text()); });
    try {
        // The file of the main-thread engine is held back until the map is destroyed: the map is removed during that `await`.
        let held = 0;
        await page.route(/map-jr-gl-engine-entry/, async route => { held++; await page.evaluate(() => window.early.destroy()); await route.continue(); });
        await page.goto(origin + '/bench');
        const late = await page.evaluate(async () => {
            const lib = window.lib = await import('/dist/map-jr-gl.js'), style = window.style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.early = lib.createMap(el, {style, renderer: 'main'});
            await new Promise(r => setTimeout(r, 3000));
            const left = el.childElementCount;
            el.remove();
            return left;
        });
        await page.unroute(/map-jr-gl-engine-entry/);
        check('a map destroyed while the engine file loads adds nothing to its element afterwards', held === 1 && late === 0, JSON.stringify({held, late}));

        // Destroyed at once, with a style object and with a style URL: no worker stays.
        await page.evaluate(() => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            for (const style of [window.style, '/style.json', window.style]) window.lib.createMap(el, {style, attribution: false}).destroy();
            el.remove();
        });
        for (let i = 0; i < 100 && page.workers().length; i++) await page.waitForTimeout(100);
        await page.waitForTimeout(1500); // (a worker that starts late would show now)
        check('maps destroyed at once leave no worker', page.workers().length === 0, `${page.workers().length} workers`);

        // A second map in an element that has a map: a warning says so. After the first map is destroyed, there is none.
        const twice = await page.evaluate(async () => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const a = window.lib.createMap(el, {style: window.style, attribution: false});
            a.destroy();
            const b = window.lib.createMap(el, {style: window.style, attribution: false});
            console.warn('mark');
            const c = window.lib.createMap(el, {style: window.style, attribution: false});
            await new Promise(r => setTimeout(r, 300));
            b.destroy(); c.destroy();
            const left = el.childElementCount;
            el.remove();
            return left;
        });
        const said = warnings.filter(w => w === '[map-jr-gl] E97 https://map-jr.org/e/97').length, mark = warnings.indexOf('mark');
        check('a second map in one element gets a warning, and a map after destroy() does not', said === 1 && mark >= 0 && warnings.findIndex(w => w === '[map-jr-gl] E97 https://map-jr.org/e/97') > mark && twice === 0, JSON.stringify({warnings, twice}));
    } catch (e) { check('removed while loading: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// `transformRequest` of the description (#386): it changes the requests of the style, its sources and its tiles,
// also those that a tile worker makes, and the map calls the function of the last description.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const keyed = [];
        page.on('request', r => { const k = r.headers()['x-key']; if (k) keyed.push(k); });
        await page.goto(`${origin}/style.json`);
        const out = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const kinds = new Set(), second = new Set();
            const spec = {style: '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false,
                transformRequest: (url, kind) => { kinds.add(kind); return {url, headers: {'x-key': 'one'}}; }};
            const host = lib.createMap(el, spec);
            const loaded = await Promise.race([new Promise(r => host.state.subscribe(s => s.loaded, v => v && r(true))), new Promise(r => setTimeout(() => r(false), 20000))]);
            // (A new function in each update, as a framework makes in each render.)
            const two = () => (url, kind) => { second.add(kind); return {url, headers: {'x-key': 'two'}}; };
            host.update({...spec, transformRequest: two()});
            host.update({...spec, transformRequest: two(), view: {center: [-73.99, 40.73], zoom: 14}});
            await Promise.race([new Promise(r => host.state.subscribe(s => s.idle, v => v && r(true))), new Promise(r => setTimeout(r, 20000))]);
            const renderer = host.state.get().renderer;
            host.destroy(); el.remove();
            return {loaded, kinds: [...kinds], second: [...second], renderer};
        });
        check('transformRequest of the description changes the requests of the style and of the tiles (made in a worker), and a new function in update() is used',
            out.loaded && out.kinds.includes('Style') && out.kinds.includes('Tile') && out.second.includes('Tile') && keyed.includes('one') && keyed.includes('two'), JSON.stringify({...out, keyed: [...new Set(keyed)]}));
    } catch (e) { check('transformRequest of the description: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The glyph files of the style: asked for by default, with the font stack and the range in the URL; not for a style without `glyphs`.
// The removed field `glyphs` of the description (#52) has no effect and gives a warning in the development build.
// (The test server has no glyph files: the text then uses the fonts of the device, and the map still becomes idle.)
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const asked = [];
        let answer = {status: 404, body: ''};
        await page.route(/\/test-glyphs\//, route => { asked.push(decodeURIComponent(new URL(route.request().url()).pathname)); route.fulfill(answer); });
        await page.goto(`${origin}/style.json`);
        const warned = [];
        page.on('console', m => { if (m.type() === 'warning' && m.text().includes('"glyphs"')) warned.push(m.text()); });
        const run = how => page.evaluate(async how => {
            const lib = await import(how === 'removed' ? '/dist/map-jr-gl.dev.js' : '/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            if (how !== 'none') style.glyphs = '/test-glyphs/{fontstack}/{range}.pbf'; else delete style.glyphs;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false, ...(how === 'removed' ? {glyphs: false} : how === 'fonts' ? {fonts: {'Test Sans Regular': '/nofont.woff2'}} : {})});
            const loaded = await Promise.race([new Promise(r => host.state.subscribe(s => s.loaded, v => v && r(true))), new Promise(r => setTimeout(() => r(false), 20000))]);
            await new Promise(r => setTimeout(r, 300));
            host.destroy(); el.remove();
            return loaded;
        }, how);
        const withFiles = await run(), count = asked.length, without = await run('none'), none = asked.length === count;
        const before = asked.length, fonts = await run('fonts'), withFonts = asked.length > before;
        const mid = asked.length, removed = await run('removed'), stillAsked = asked.length > mid, warning = warned.length === 1 && warned[0].startsWith('[map-jr-gl] E20 The description has "glyphs".');
        // A server that answers each URL with a page (200, HTML), and one that sends bytes that are not a glyph file:
        // the map must still load, with the fonts of the device.
        answer = {status: 200, contentType: 'text/html', body: '<!doctype html><html><body>not found</body></html>'};
        const page200 = await run();
        answer = {status: 200, contentType: 'application/x-protobuf', body: Buffer.from([10, 255, 255, 255, 127, 26, 200, 1, 8, 65, 24, 136, 39, 32, 136, 39])};
        const broken = await run();
        check('glyph files of the style: asked for by default, also with fonts, not for a style without glyphs; the removed field glyphs warns and has no effect; a map still loads without them or with bad ones',
            withFiles && without && none && fonts && withFonts && removed && stillAsked && warning && page200 && broken && count > 0 && asked.every(u => /^\/test-glyphs\/[^/]+\/\d+-\d+\.pbf$/.test(u)), JSON.stringify({withFiles, without, none, fonts, withFonts, removed, stillAsked, warned, page200, broken, count, first: asked[0]}));
    } catch (e) { check('glyph files: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A glyph file that fails to load (no network) is reported once with `onError`, and it is requested again: when the
// network is back, the text is drawn with the glyphs of the file, as on a map whose file never failed (#2951). The file
// has one glyph, a filled square for "A", so that the text drawn with it differs from the text of the device font.
{
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        // A glyph file of one glyph (field numbers of the format: stack 1 > glyph 3 > id 1, bitmap 2, width 3, height 4, left 5, top 6, advance 7).
        const varint = n => { const out = []; while (n > 127) { out.push((n & 127) | 128); n >>>= 7; } out.push(n); return out; };
        const field = (k, bytes) => [...varint(k << 3 | 2), ...varint(bytes.length), ...bytes];
        const w = 16, h = 16, glyph = [8, 65, ...field(2, new Array((w + 6) * (h + 6)).fill(255)), 24, w, 32, h, 40, 0, 48, 2 * 14, 56, 20];
        const file = Buffer.from(field(1, [...field(1, [...Buffer.from('Test Sans')]), ...field(2, [...Buffer.from('0-255')]), ...field(3, glyph)]));
        let offline = true;
        const asked = {fail: 0, late: 0};
        await page.route(/\/test-glyphs-2951\//, route => {
            const late = route.request().url().includes('map=late');
            if (late && offline) { asked.fail++; return route.abort('internetdisconnected'); }
            if (late) asked.late++;
            return route.fulfill({status: 200, contentType: 'application/x-protobuf', body: file});
        });
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            window.glyphMap = async (which, errors) => {
                const style = {version: 8, glyphs: `/test-glyphs-2951/{fontstack}/{range}.pbf?map=${which}`, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'AAA', 'text-font': ['Test Sans'], 'text-size': 24}, paint: {'text-color': '#000'}}]};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99;background:#fff'}));
                const map = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, attribution: false, onError: e => errors.push(e.message)});
                await new Promise(r => { map.state.subscribe(s => s.idle, v => v && r()); setTimeout(r, 20000); });
                await new Promise(r => setTimeout(r, 300));
                return {map, el};
            };
        });
        const shot = () => page.screenshot({clip: {x: 100, y: 100, width: 200, height: 100}}).then(b => b.toString('base64'));
        // The map whose file never failed.
        await page.evaluate(async () => { window.errorsGood = []; window.good = await window.glyphMap('good', window.errorsGood); });
        const good = await shot();
        await page.evaluate(() => { window.good.map.destroy(); window.good.el.remove(); });
        // The map whose file fails while the network is away: it becomes idle with the device font and reports one error.
        await page.evaluate(async () => { window.errorsLate = []; window.late = await window.glyphMap('late', window.errorsLate); });
        const offlineShot = await shot(), failed = asked.fail;
        await new Promise(r => setTimeout(r, 4000));
        const errors = await page.evaluate(() => window.errorsLate.slice()), retried = asked.fail;
        offline = false;
        let recovered = false;
        for (const start = Date.now(); !recovered && Date.now() - start < 30000;) { await new Promise(r => setTimeout(r, 500)); recovered = await shot() === good; }
        const after = await page.evaluate(() => window.errorsLate.length);
        await page.evaluate(() => { window.late.map.destroy(); window.late.el.remove(); });
        check('a glyph file that fails to load is reported once with onError and requested again, and its glyphs are drawn when the network is back (#2951)',
            offlineShot !== good && failed >= 1 && retried > failed && errors.length === 1 && /glyphs/.test(errors[0]) && asked.late >= 1 && recovered && after === 1,
            JSON.stringify({differsOffline: offlineShot !== good, failed, retried, errors, late: asked.late, recovered, after}));
    } catch (e) { check('glyph file that fails: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// Labels without glyph files are drawn with a canvas, and the engine reads no pixels back to make them (#1841): in
// Firefox, getImageData (and readPixels, convertToBlob) in a worker waits until the page thread is free, and the map
// stops while the page is busy. The check counts these calls in the page and in every worker, for each renderer.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.addInitScript(() => {
            const patch = `(() => { const bc = new BroadcastChannel('readbacks');
                for (const [P, names] of [[self.OffscreenCanvasRenderingContext2D, ['getImageData', 'fillText']], [self.CanvasRenderingContext2D, ['getImageData', 'fillText']], [self.WebGL2RenderingContext, ['readPixels']], [self.OffscreenCanvas, ['convertToBlob']]]) {
                    if (P) for (const k of names) { const f = P.prototype[k]; P.prototype[k] = function (...a) { bc.postMessage(k); return f.apply(this, a); }; }
                } })();`;
            (0, eval)(patch);
            const Real = window.Worker;
            window.Worker = function (url, opts) {
                const src = opts?.type === 'module' ? `${patch}\nawait import(${JSON.stringify(String(new URL(url, location.href)))});` : `${patch}\nimportScripts(${JSON.stringify(String(new URL(url, location.href)))});`;
                return new Real(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})), opts);
            };
            window.readbacks = {};
            new BroadcastChannel('readbacks').onmessage = e => { window.readbacks[e.data] = (window.readbacks[e.data] ?? 0) + 1; };
        });
        await page.goto(`${origin}/style.json`);
        const out = {};
        for (const renderer of ['worker', 'main']) {
            out[renderer] = await page.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.js'), words = ['Harbor', 'Market', 'Station', 'Library', 'Garden', 'Bridge', 'Tower', 'Museum', 'Ferry', 'Plaza', 'Theater', 'Hospital'];
                const features = words.flatMap((w, i) => [0, 1].map(j => ({type: 'Feature', properties: {name: `${w} ${renderer} ${j}`}, geometry: {type: 'Point', coordinates: [-74.02 + (i % 4) * 0.012, 40.70 + Math.floor(i / 4) * 0.008 + j * 0.004]}})));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'names', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 14, 'text-allow-overlap': true}}]};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
                window.readbacks = {};
                const host = lib.createMap(el, {style, renderer, initialView: {center: [-74.0, 40.71], zoom: 12.5}, attribution: false});
                const idle = await Promise.race([new Promise(r => host.state.subscribe(s => s.idle, v => v && r(true))), new Promise(r => setTimeout(() => r(false), 20000))]);
                const used = host.state.get().renderer;
                await new Promise(r => setTimeout(r, 300));
                host.destroy(); el.remove();
                return {idle, used, ...window.readbacks};
            }, renderer);
        }
        const ok = r => r.idle && r.fillText > 0 && !r.getImageData && !r.readPixels && !r.convertToBlob;
        check('labels drawn with the canvas: the engine reads no pixels back (no getImageData, readPixels or convertToBlob), with the worker and the main renderer (#1841)',
            ok(out.worker) && ok(out.main) && out.main.used === 'main', JSON.stringify(out));
    } catch (e) { check('labels drawn with the canvas, no readback: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// Each texture that the engine fills in parts has defined contents first (#3059): Firefox warns "Texture has not been
// initialized prior to a partial upload" for a texSubImage2D or copyTexSubImage2D into a texture that texImage2D made
// with null. The check counts these uploads in the page and in every worker, for each renderer, in a map with labels
// drawn with the canvas and an image added at runtime, so that it fails in every browser and not only in Firefox.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.addInitScript(() => {
            const patch = `(() => { const P = self.WebGL2RenderingContext?.prototype; if (!P) return; const bc = new BroadcastChannel('partial'), open = new WeakSet();
                const bound = gl => gl.getParameter(gl.TEXTURE_BINDING_2D), image = P.texImage2D;
                P.texImage2D = function (...a) { const t = bound(this); if (t) { if (a.length === 9 && a[8] == null) open.add(t); else open.delete(t); } return image.apply(this, a); };
                for (const k of ['texSubImage2D', 'copyTexSubImage2D']) { const f = P[k]; P[k] = function (...a) { const t = bound(this); if (t && open.has(t)) { open.delete(t); bc.postMessage(k + ': ' + (new Error().stack ?? '').split('\\n').slice(1, 3).join(' < ')); } return f.apply(this, a); }; }
            })();`;
            (0, eval)(patch);
            const Real = window.Worker;
            window.Worker = function (url, opts) {
                const src = opts?.type === 'module' ? `${patch}\nawait import(${JSON.stringify(String(new URL(url, location.href)))});` : `${patch}\nimportScripts(${JSON.stringify(String(new URL(url, location.href)))});`;
                return new Real(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})), opts);
            };
            window.partial = [];
            new BroadcastChannel('partial').onmessage = e => window.partial.push(e.data);
        });
        await page.goto(`${origin}/style.json`);
        const out = {};
        for (const renderer of ['worker', 'main']) {
            out[renderer] = await page.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.js');
                const pin = '<svg viewBox="0 0 24 31"><path fill="#d6453d" d="M12 30C12 30 2 17 2 11a10 10 0 0 1 20 0c0 6-10 19-10 19z"/></svg>';
                const features = ['Harbor', 'Market', 'Station', 'Library'].map((w, i) => ({type: 'Feature', properties: {name: `${w} ${renderer}`}, geometry: {type: 'Point', coordinates: [-74.02 + i * 0.012, 40.71]}}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'names', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 14, 'icon-image': 'pin', 'text-anchor': 'top', 'icon-anchor': 'bottom', 'text-allow-overlap': true, 'icon-allow-overlap': true}}]};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
                window.partial = [];
                const host = lib.createMap(el, {style, images: {pin}, renderer, initialView: {center: [-74.0, 40.71], zoom: 12.5}, attribution: false});
                const idle = await Promise.race([new Promise(r => host.state.subscribe(s => s.idle, v => v && r(true))), new Promise(r => setTimeout(() => r(false), 20000))]);
                const used = host.state.get().renderer;
                await new Promise(r => setTimeout(r, 300));
                host.destroy(); el.remove();
                return {idle, used, partial: window.partial};
            }, renderer);
        }
        const ok = r => r.idle && r.partial.length === 0;
        check('textures that are filled in parts have defined contents first (no texSubImage2D into a texture made with null), with the worker and the main renderer (#3059)',
            ok(out.worker) && ok(out.main) && out.main.used === 'main', JSON.stringify(out).slice(0, 900));
    } catch (e) { check('textures filled in parts have defined contents: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// Apple's software renderer (macOS runner, no GPU) takes 70 s for each fill of the glyph atlas, so the two checks below
// that fill it two or three times time out there (#4050). They are skipped only when WebGL reports that renderer. When
// no WebGL context can be made, the checks run as before.
const appleSoftware = async () => {
    const page = await browser.newPage();
    try {
        return await page.evaluate(() => {
            const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
            if (!gl) return '';
            const info = gl.getExtension('WEBGL_debug_renderer_info');
            return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
        });
    } catch { return ''; } finally { await page.close(); }
};
const glyphAtlasRenderer = await appleSoftware();
const glyphAtlasSkip = glyphAtlasRenderer.includes('Apple Software Renderer') ? `WebGL is "${glyphAtlasRenderer}": each fill of the glyph atlas takes about 70 s there (#4050)` : '';

// Text of one view that needs more glyphs than the glyph atlas holds (#3046): 9000 different ideographs, about two and
// a half atlases. The map shows the labels whose text fits, warns once, and is idle. After each of three pans away and
// back, the view is the same to the pixel. (Before, the atlas was emptied twice in each placement, and the first labels of
// the result pointed at glyphs that it no longer had: what they showed depended on what the atlas held before. Until
// #3919, the labels just outside the view took places in the atlas in the first placement of a view and not in a later
// one, and a placement in slices that ended as the camera stopped was kept with the glyphs of the view before: the view
// changed after the second pan in Chromium and often after the first in WebKit.) About three quarters of the cells of
// 30 × 30 pixels have text.
if (glyphAtlasSkip) skip('text of one view that needs more than the glyph atlas (#3046)', glyphAtlasSkip);
else {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const warnings = [];
    page.on('console', m => { if (m.text().includes('E3046')) warnings.push(m.text()); });
    try {
        await page.goto(`${origin}/style.json`);
        const r = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.dev.js'), features = [];
            for (let i = 0; i < 900; i++) {
                let text = '';
                for (let k = 0; k < 10; k++) text += String.fromCodePoint(0x4E00 + i * 10 + k);
                features.push({type: 'Feature', properties: {t: text}, geometry: {type: 'Point', coordinates: [(i % 25 - 12) * 0.012, (Math.floor(i / 25) - 18) * 0.006]}});
            }
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': ['get', 't'], 'text-size': 10, 'text-allow-overlap': true, 'text-ignore-placement': true}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const spec = {style, renderer: 'main', initialView: {center: [0, 0], zoom: 12}, attribution: false};
            const host = lib.createMap(el, spec);
            const idle = () => Promise.race([new Promise(r => { if (host.state.get().idle) r(true); const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); }), new Promise(r => setTimeout(() => r(false), 30000))]);
            const pixels = async () => {
                const bmp = await createImageBitmap(await host.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                return g.getImageData(0, 0, bmp.width, bmp.height);
            };
            const inked = ({data: d, width, height}) => {
                let cells = 0, ink = 0;
                for (let y = 0; y + 30 <= height; y += 30) for (let x = 0; x + 30 <= width; x += 30) {
                    cells++;
                    find: for (let yy = y; yy < y + 30; yy++) for (let xx = x; xx < x + 30; xx++) if (d[(yy * width + xx) * 4] < 128) { ink++; break find; }
                }
                return +(ink / cells).toFixed(2);
            };
            // (Waits until the state has the new center and is idle, or gives false after 120 s. Until the map draws the first
            // frame of the jump, the state keeps the old view and its `idle`. With WebGL in software on a loaded runner, that frame
            // came up to 27 s after `moveTo`: the wait of 5 s for the center that this check had before ran out, and the picture
            // was taken of the labels of the view away, carried back to the center (#4497).)
            const go = center => {
                host.moveTo({center, zoom: 12});
                const there = s => s.idle && Math.hypot(s.view.center[0] - center[0], s.view.center[1] - center[1]) <= 1e-9;
                return Promise.race([new Promise(r => { if (there(host.state.get())) r(true); const off = host.state.subscribe(s => there(s), v => { if (v) { off(); r(true); } }); }), new Promise(r => setTimeout(() => r(false), 120000))]);
            };
            const first = await idle(), before = await pixels(), idles = [], changed = [];
            // (Each placement of a view that does not fit empties the atlas: the warning comes once all the same.)
            for (let k = 0; k < 3; k++) {
                idles.push(await go([0.03, 0.02]), await go([0, 0]));
                const after = await pixels();
                let n = 0;
                for (let i = 0; i < before.data.length; i += 4) if (before.data[i] !== after.data[i]) n++;
                changed.push(n);
            }
            host.destroy(); el.remove();
            return {first, idles, share: inked(before), changed};
        });
        check('text of one view that needs more than the glyph atlas: the map is idle, the labels that fit are drawn and are the same after each of three pans away and back, and one warning says why (#3046, #3919)',
            r.first && r.idles.every(Boolean) && r.share > 0.5 && r.changed.every(n => n === 0) && warnings.length === 1 && warnings[0].startsWith('[map-jr-gl] E3046 '), JSON.stringify({...r, warnings: warnings.map(w => w.slice(0, 40))}));
    } catch (e) { check('text of one view that needs more than the glyph atlas: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// A slow zoom over a view whose text does not fit in the glyph atlas (#3096): the placements during the zoom keep the
// glyphs of the atlas and do not draw them again. (Before, each placement emptied the atlas, placed three times and drew
// every glyph of the view again with the canvas, and the zoom lagged.) The count is of the calls of `fillText` during a
// zoom of 2 s, against the glyphs of one view (about 7500).
if (glyphAtlasSkip) skip('a slow zoom over text that needs more than the glyph atlas (#3096)', glyphAtlasSkip);
else {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const r = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.dev.js'), features = [];
            for (let i = 0; i < 900; i++) {
                let text = '';
                for (let k = 0; k < 10; k++) text += String.fromCodePoint(0x4E00 + i * 10 + k);
                features.push({type: 'Feature', properties: {t: text}, geometry: {type: 'Point', coordinates: [(i % 25 - 12) * 0.012, (Math.floor(i / 25) - 18) * 0.006]}});
            }
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': ['get', 't'], 'text-size': 10, 'text-allow-overlap': true, 'text-ignore-placement': true}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const host = lib.createMap(el, {style, renderer: 'main', initialView: {center: [0, 0], zoom: 12}, attribution: false});
            const idle = () => Promise.race([new Promise(r => { if (host.state.get().idle) r(true); const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); }), new Promise(r => setTimeout(() => r(false), 30000))]);
            const first = await idle();
            // (A few frames, so that the glyphs of the first placement have reached the GPU before the zoom starts.)
            for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r));
            let drawn = 0;
            for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
                if (!C) continue;
                const fill = C.prototype.fillText;
                C.prototype.fillText = function (...a) { drawn++; return fill.apply(this, a); };
            }
            // (The count is taken before the zoom ends: when the camera stops at another view, the atlas is filled once for it.)
            host.moveTo({zoom: 12.3, duration: 2000});
            await new Promise(r => setTimeout(r, 1800));
            const during = drawn, end = await idle();
            host.destroy(); el.remove();
            return {first, end, during};
        });
        check('a slow zoom over text that needs more than the glyph atlas does not draw the glyphs again in each placement (#3096)',
            r.first && r.end && r.during < 3000, JSON.stringify(r));
    } catch (e) { check('a slow zoom over text that needs more than the glyph atlas: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A dense view of labels in Arabic script (#4504): 3000 different names on points that overlap, of which a few dozen win
// the collision test. A run that the browser shapes is one entry of the glyph atlas for each label line, so it takes
// its place only when a label that shows it is placed. (Before, every run that a placement shaped took one: the text of
// the view needed about four atlases, the map warned E3046, and each placement emptied the atlas several times and drew
// every run again. At Cairo on the home page past zoom 14 a drag then showed no new picture for seconds.) The counts are
// of the calls of `fillText` until the first `idle` and during a pan of 1 s.
if (glyphAtlasSkip) skip('a dense view of labels in Arabic script (#4504)', glyphAtlasSkip);
else {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const warnings = [];
    page.on('console', m => { if (m.text().includes('E3046')) warnings.push(m.text()); });
    try {
        await page.goto(`${origin}/style.json`);
        const r = await page.evaluate(async () => {
            let drawn = 0;
            for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
                if (!C) continue;
                const fill = C.prototype.fillText;
                C.prototype.fillText = function (...a) { drawn++; return fill.apply(this, a); };
            }
            const lib = await import('/dist/map-jr-gl.dev.js'), features = [];
            // (Three words of four letters of U+0628 to U+064A each, from the digits of the number of the label.)
            const word = n => Array.from({length: 4}, (_, k) => String.fromCharCode(0x0628 + Math.floor(n / 35 ** k) % 35)).join('');
            for (let i = 0; i < 3000; i++) features.push({type: 'Feature', properties: {t: `${word(i)} ${word(i * 7 + 3)} ${word(i * 13 + 5)}`}, geometry: {type: 'Point', coordinates: [(i % 60 - 30) * 0.0005, (Math.floor(i / 60) - 25) * 0.0004]}});
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': ['get', 't'], 'text-size': 14}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const host = lib.createMap(el, {style, renderer: 'main', initialView: {center: [0, 0], zoom: 14}, attribution: false});
            const idle = () => Promise.race([new Promise(r => { if (host.state.get().idle) r(true); const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(true); } }); }), new Promise(r => setTimeout(() => r(false), 30000))]);
            const first = await idle(), toIdle = drawn, shown = (await host.queryFeatures({layers: ['l']})).length;
            host.moveTo({center: [0.004, 0.003], duration: 1000});
            await new Promise(r => setTimeout(r, 1300));
            const end = await idle(), pan = drawn - toIdle;
            host.destroy(); el.remove();
            return {first, end, shown, toIdle, pan};
        });
        check('a dense view of labels in Arabic script draws only the text of the labels that it shows into the glyph atlas, and does not empty it (#4504)',
            r.first && r.end && r.shown > 10 && r.toIdle < 1000 && r.pan < 1000 && warnings.length === 0, JSON.stringify({...r, warnings: warnings.length}));
    } catch (e) { check('a dense view of labels in Arabic script: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// Web fonts of the description (#494): `fonts` in the shape of `font-faces` follows update(). A font that is added draws
// the labels again with it, and a font file that does not load is an error that names the font.
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        const {squareFont} = await import('./fixtures/square-font.mjs');
        const asked = [];
        await page.route(/\/test-fonts\//, route => { asked.push(new URL(route.request().url()).pathname); route.request().url().includes('square') ? route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}) : route.fulfill({status: 404, body: ''}); });
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const point = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            window.errors = [];
            window.spec = {style, attribution: false, initialView: {center: [0, 0], zoom: 2}, onError: e => window.errors.push(e.message),
                sources: {p: {type: 'geojson', data: point}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HELLO', 'text-font': ['Test Square Regular'], 'text-size': 40}, paint: {'text-color': '#000'}}]};
            window.host = lib.createMap(el, window.spec);
            window.settle = () => new Promise(r => { const t = setTimeout(r, 15000); const un = window.host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); setTimeout(r, 300); un?.(); } }); if (window.host.state.get().idle) setTimeout(r, 300); });
            await window.settle();
        });
        const dark = async () => { const png = await page.screenshot(); return page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, img.width, img.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 100) n++; return n;
        }, png.toString('base64')); };
        const before = await dark();
        await page.evaluate(async () => { window.host.update({...window.spec, fonts: {'Test Square Regular': '/test-fonts/square.ttf', 'Test Gone Regular': '/test-fonts/missing.ttf'}}); await new Promise(r => setTimeout(r, 200)); await window.settle(); });
        const after = await dark(), errors = await page.evaluate(() => window.errors);
        await page.evaluate(() => window.host.destroy());
        const failed = errors.some(m => /^\[map-jr-gl\] E10494 https:\/\/map-jr\.org\/e\/10494 font="Test Gone Regular" E1163 https:\/\/map-jr\.org\/e\/1163 what="font" url="http:\/\/[^ "]+\/test-fonts\/missing\.ttf" reason="HTTP 404"$/.test(m));
        // (The squares of the font fill much more of the label than the letters of a font of the device.)
        check('fonts of the description: a font added in update() is fetched and the labels are drawn again with it; a font that does not load is an error with its name and the HTTP status (#1193)',
            asked.includes('/test-fonts/square.ttf') && after > before * 1.5 && failed, JSON.stringify({asked, before, after, errors}));
    } catch (e) { check('fonts of the description: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// `scaleFactor` of the description (#4105): at 1.5 the text is 1.5 times as wide, the style does not load again, and the
// labels are placed again at the new size: two labels one above the other that fit at 1 collide at 1.5, so one is hidden.
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        const {squareFont} = await import('./fixtures/square-font.mjs');
        await page.route(/\/test-fonts\//, route => route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}));
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            // (At zoom 2 near the equator a degree is about 5.7 pixels: the anchors are about 30 pixels apart.)
            const points = {type: 'FeatureCollection', features: [[0, 2.64], [0, -2.64]].map(c => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}))};
            window.spec = {style, attribution: false, initialView: {center: [0, 0], zoom: 2}, fonts: {'Test Square Regular': '/test-fonts/square.ttf'},
                sources: {p: {type: 'geojson', data: points}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HELLO', 'text-font': ['Test Square Regular'], 'text-size': 16}, paint: {'text-color': '#000'}}]};
            window.host = lib.createMap(el, window.spec);
            window.loads = 0;
            window.host._map.on('styledataloading', () => window.loads++);
            window.settle = () => new Promise(r => { const t = setTimeout(r, 15000); const un = window.host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); setTimeout(r, 300); un?.(); } }); if (window.host.state.get().idle) setTimeout(r, 300); });
            await window.settle();
        });
        // The width of the dark pixels and the number of runs of rows with dark pixels (one for each label shown).
        const look = async () => { const png = await page.screenshot(); return page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, img.width, img.height).data, rows = new Set(); let a = 1e9, b = -1;
            for (let i = 0; i < d.length; i += 4) if (d[i] < 100) { const x = (i / 4) % img.width; a = Math.min(a, x); b = Math.max(b, x); rows.add(Math.floor(i / 4 / img.width)); }
            let runs = 0; for (const y of rows) if (!rows.has(y - 1)) runs++;
            return {width: b - a, labels: runs};
        }, png.toString('base64')); };
        const one = await look();
        await page.evaluate(async () => { window.host.update({...window.spec, scaleFactor: 1.5}); await new Promise(r => setTimeout(r, 200)); await window.settle(); });
        const big = await look(), loads = await page.evaluate(() => window.loads);
        await page.evaluate(() => window.host.destroy());
        check('scaleFactor 1.5 of the description draws the text 1.5 times as wide and places the labels again, without loading the style again (#4105)',
            one.labels === 2 && one.width > 40 && Math.abs(big.width / one.width - 1.5) < 0.1 && big.labels === 1 && loads === 0, JSON.stringify({one, big, loads}));
    } catch (e) { check('scaleFactor: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A changed font of the description wins after a restart of the engine (#1657). The old face of the name is in the first
// description and in its style, and the file of the old face is slow: it must not draw after the new face has loaded.
for (const renderer of ['main']) { // (A page cannot lose the context of a worker, so the restart is tested with the main renderer.)
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        const {squareFont} = await import('./fixtures/square-font.mjs');
        // (The old face has wide spaces between the squares, so that its label is much wider than the label of the new face.)
        await page.route(/\/test-fonts\//, async route => {
            const old = route.request().url().includes('old');
            if (old) await new Promise(r => setTimeout(r, 1500));
            route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont('Test Square', old ? 3000 : 1100)});
        });
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const point = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            window.spec = {style, renderer, attribution: false, initialView: {center: [0, 0], zoom: 2},
                sources: {p: {type: 'geojson', data: point}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HELLO', 'text-font': ['Test Square Regular'], 'text-size': 20}, paint: {'text-color': '#000'}}]};
            window.host = lib.createMap(el, {...window.spec, fonts: {'Test Square Regular': '/test-fonts/old.ttf'}});
            window.settle = () => new Promise(r => { const t = setTimeout(r, 15000); const un = window.host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); setTimeout(r, 300); un?.(); } }); if (window.host.state.get().idle) setTimeout(r, 300); });
            await window.settle();
        }, renderer);
        // The width of the dark pixels in the screenshot.
        const width = async () => { const png = await page.screenshot(); return page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, img.width, img.height).data; let a = 1e9, b = -1;
            for (let i = 0; i < d.length; i += 4) if (d[i] < 100) { const x = (i / 4) % img.width; a = Math.min(a, x); b = Math.max(b, x); }
            return b - a;
        }, png.toString('base64')); };
        // The first description has the old face (slow), then update() changes the file of the name to the new face.
        await page.evaluate(async () => { window.host.update({...window.spec, fonts: {'Test Square Regular': '/test-fonts/new1.ttf'}}); await window.settle(); });
        const wide = await width();
        const lost = await page.evaluate(async () => {
            const canvas = document.querySelector('canvas');
            const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
            if (!gl) return false;
            gl.getExtension('WEBGL_lose_context').loseContext(); return true;
        });
        await page.waitForTimeout(3500);
        await page.evaluate(() => window.settle());
        const after = await width();
        await page.evaluate(() => window.host.destroy());
        check(`[${renderer}] a font changed with update() draws after a restart of the engine, also when the file of the old face is slow (#1657)`,
            wide > 0 && after > 0 && Math.abs(after - wide) < 6, JSON.stringify({wide, after, lost}));
    } catch (e) { check(`[${renderer}] a changed font after a restart: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The text-color of a format section on a label along a line (#2173).
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const line = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-30, 0], [30, 0]]}}]};
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const host = lib.createMap(el, {style, attribution: false, initialView: {center: [0, 0], zoom: 3}, fonts: {'Test Square Regular': '/test-fonts/square.ttf'},
                sources: {l: {type: 'geojson', data: line}},
                layers: [{id: 'label', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': ['format', 'AAAA', {'text-color': '#f00'}, 'BBBB', {'text-color': '#00f'}], 'text-font': ['Test Square Regular'], 'text-size': 30}, paint: {'text-color': '#000'}}]});
            await new Promise(r => { const t = setTimeout(r, 15000); host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); setTimeout(r, 300); } }); });
            window.host = host;
        });
        const png = await page.screenshot();
        const n = await page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, img.width, img.height).data; let red = 0, blue = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) red++; if (d[i + 2] > 200 && d[i] < 60 && d[i + 1] < 60) blue++; }
            return {red, blue};
        }, png.toString('base64'));
        await page.evaluate(() => window.host.destroy());
        check('format sections: the text-color of a section is drawn on a label along a line (#2173)', n.red > 200 && n.blue > 200, JSON.stringify(n));
    } catch (e) { check('format sections on a line label: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A fast pan of a tilted map carries labels along a line below the map, toward the camera, before the next placement. Their
// glyphs lie on the ground and grew there, so that one glyph covered most of the map for a frame (#4337). The lines run at an
// angle, as the streets of Manhattan do on a map that faces north. Each frame of four pans is read in its `render` event
// (main renderer), and the share of the text color stays that of the labels (under 1%; 11% to 28% with the fault).
{
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        const pans = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const lines = {type: 'FeatureCollection', features: Array.from({length: 201}, (_, i) => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-1, -1.1 + i * 0.006], [1, -0.1 + i * 0.006]]}}))};
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const c2 = Object.assign(document.createElement('canvas'), {width: 100, height: 100}).getContext('2d', {willReadFrequently: true});
            const frame = () => new Promise(r => requestAnimationFrame(r)), pans = [];
            // (Steps of 0.03 to 0.06 degrees to the north, 44 to 87 pixels of the world at zoom 10, one in each frame: a
            // placement comes every 250 ms only. Each pan has a new map.)
            for (const step of [0.03, 0.04, 0.05, 0.06]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                const host = lib.createMap(el, {style, renderer: 'main', attribution: false, initialView: {center: [0, -0.5], zoom: 10, pitch: 60}, fonts: {'Test Square Regular': '/test-fonts/square.ttf'},
                    sources: {l: {type: 'geojson', data: lines}},
                    layers: [{id: 'label', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': 'AAAA', 'text-font': ['Test Square Regular'], 'text-size': 20, 'text-allow-overlap': true}, paint: {'text-color': '#000'}}]});
                await new Promise(r => { const t = setTimeout(r, 15000); host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); setTimeout(r, 300); } }); });
                const canvas = el.querySelector('canvas'), out = [];
                const off = host.listen('render', () => {
                    c2.clearRect(0, 0, 100, 100); c2.drawImage(canvas, 0, 0, 100, 100);
                    const d = c2.getImageData(0, 0, 100, 100).data; let n = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 80 && d[i + 1] < 80 && d[i + 2] < 80) n++;
                    out.push(n / 1e4);
                });
                for (let k = 0; k < 20; k++) { const v = host.state.get().view; host.moveTo({center: [v.center[0], v.center[1] + step], duration: 0}); await frame(); }
                for (let k = 0; k < 10; k++) await frame();
                off(); host.destroy(); el.remove();
                pans.push({step, frames: out.length, max: Math.max(...out)});
            }
            return pans;
        });
        check('labels along a line: a fast pan of a tilted map draws no glyph that covers the map before the next placement (#4337)',
            pans.every(p => p.frames >= 20 && p.max < 0.05), JSON.stringify(pans));
    } catch (e) { check('labels along a line in a fast pan of a tilted map: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A `fill-extrusion-color` of the zoom and of the feature (composite) builds the tiles of its source for the zoom of the map
// (see `buildZoom`). The labels of the other layers of the source are the same as with a constant color (#2964): at zoom 15
// the tile of zoom 14 is over-zoomed, and the street names were found as if the tile were of zoom 15 (25 of 52 placed).
// At zoom 15.3 the labels of the tile are found at zoom 15 and only their size at 15.3, as with a constant color (#2985).
{
    const page = await browser.newPage({viewport: {width: 800, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const labels = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json(), out = {};
            for (const zoom of [15, 15.3]) for (const [name, color] of [['constant', '#e6e3df'], ['composite', ['interpolate', ['linear'], ['zoom'], 14, '#e6e3df', 16, ['case', ['has', 'colour'], '#e0ddd9', '#e6e3df']]]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                const s = structuredClone(style);
                s.layers.splice(s.layers.findIndex(l => l.type === 'symbol'), 0, {id: 'b3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 17, paint: {'fill-extrusion-color': color, 'fill-extrusion-height': 20}});
                const host = lib.createMap(el, {style: s, initialView: {center: [-74.0065, 40.7085], zoom}, attribution: false});
                await new Promise((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error(`the map with a ${name} color at zoom ${zoom} was not idle after 15000 ms`)), 15000);
                    const off = host.state.subscribe(x => x.idle, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
                });
                // (The names of the placed labels, read until two readings 300 ms apart agree: placement can follow idle.)
                const read = async () => (await host.queryFeatures({layers: ['road-name']})).map(f => f.properties.name).sort().join('|');
                let last = await read(), now;
                for (let i = 0; i < 20 && (await new Promise(r => setTimeout(r, 300)), now = await read()) !== last; i++) last = now;
                out[`${name} ${zoom}`] = now;
                host.destroy(); el.remove();
            }
            return out;
        });
        const count = s => s ? s.split('|').length : 0;
        check('a composite fill-extrusion-color places the same street names of another layer as a constant color at zoom 15 and 15.3 (#2964, #2985)',
            [15, 15.3].every(z => count(labels[`constant ${z}`]) > 10 && labels[`composite ${z}`] === labels[`constant ${z}`]), JSON.stringify(Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, count(v)]))));
    } catch (e) { check('a composite fill-extrusion-color and the labels: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// fill-extrusion-roof-color (the style specification 27.1, #3815): the roofs take it and the walls keep fill-extrusion-color,
// also with an expression of the feature and during a transition from fill-extrusion-color.
{
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const sq = (x, roof) => ({type: 'Feature', properties: {roof}, geometry: {type: 'Polygon', coordinates: [[[x, 0], [x + 0.002, 0], [x + 0.002, 0.002], [x, 0.002], [x, 0]]]}});
            const spec = (paint, pitch) => ({style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [sq(-0.003, '#ff0000'), sq(0.001, '#00ff00')]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'b', type: 'fill-extrusion', source: 'g', paint: {'fill-extrusion-height': 100, 'fill-extrusion-color': '#0000ff', ...paint}}]},
            initialView: {center: [0, 0.001], zoom: 16, pitch}, attribution: false});
            let host;
            const idle = () => new Promise((resolve, reject) => {
                if (host.state.get().idle) return resolve();
                const timer = setTimeout(() => { off(); reject(new Error('the map was not idle after 15000 ms')); }, 15000);
                const off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
            });
            window.roofMap = async (paint, pitch = 0) => { host?.destroy(); host = lib.createMap(el, spec(paint, pitch)); await idle(); await new Promise(r => setTimeout(r, 300)); };
            window.roofUpdate = paint => host.update(spec(paint, 0));
        });
        // The colors of the screen: the middle of the left roof and of the right roof, and the count of red and of blue pixels.
        const shot = async () => {
            const b64 = (await page.screenshot()).toString('base64');
            return page.evaluate(async b64 => {
                const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d'); c.drawImage(img, 0, 0, 400, 400);
                const d = c.getImageData(0, 0, 400, 400).data, at = (x, y) => Array.from(d.slice((y * 400 + x) * 4, (y * 400 + x) * 4 + 3));
                let red = 0, blue = 0;
                for (let i = 0; i < d.length; i += 4) { if (d[i] > 150 && d[i + 1] < 100 && d[i + 2] < 100) red++; else if (d[i + 2] > 100 && d[i + 2] > d[i] + 40 && d[i + 2] > d[i + 1] + 40) blue++; }
                return {left: at(60, 200), right: at(340, 200), red, blue};
            }, b64);
        };
        const red = c => c[0] > 150 && c[1] < 100 && c[2] < 100, green = c => c[1] > 150 && c[0] < 100 && c[2] < 100;
        await page.evaluate(() => window.roofMap({'fill-extrusion-roof-color': '#ff0000'}, 60));
        const tilted = await shot();
        await page.evaluate(() => window.roofMap({'fill-extrusion-roof-color': ['get', 'roof']}));
        const each = await shot();
        await page.evaluate(() => window.roofMap({}));
        await page.evaluate(() => window.roofUpdate({'fill-extrusion-roof-color': '#ff0000', 'fill-extrusion-roof-color-transition': {duration: 3000}}));
        await new Promise(r => setTimeout(r, 1200));
        const mid = await shot();
        check('fill-extrusion-roof-color: the roofs are in the roof color and the walls in fill-extrusion-color (#3815)', tilted.red > 1000 && tilted.blue > 1000, JSON.stringify(tilted));
        check('fill-extrusion-roof-color: an expression gives each roof the color of its feature (#3815)', red(each.left) && green(each.right), JSON.stringify(each));
        check('fill-extrusion-roof-color: a transition goes from fill-extrusion-color to the roof color (#3815)', mid.left[0] > 40 && mid.left[2] > 40, JSON.stringify(mid));
    } catch (e) { check('fill-extrusion-roof-color: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// fill-extrusion-roof-shape, -direction and -height (the style specification 27.1, #3814): each shape draws sloped faces,
// which the light shades differently, and a roof that lies inside the height (the height is the top of the roof); a direction
// turns the slope, and a roof height is at most the height minus the base.
{
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const building = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[0.001, 0.001], [0.004, 0.001], [0.004, 0.0025], [0.001, 0.0025], [0.001, 0.001]]]}};
            let host;
            const idle = () => new Promise((resolve, reject) => {
                if (host.state.get().idle) return resolve();
                const timer = setTimeout(() => { off(); reject(new Error('the map was not idle after 15000 ms')); }, 15000);
                const off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
            });
            let spec;
            window.shapeMap = async (layout, paint, pitch) => {
                host?.destroy();
                spec = {style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [building]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'b', type: 'fill-extrusion', source: 'g', layout,
                        paint: {'fill-extrusion-height': 20, 'fill-extrusion-color': '#0000ff', 'fill-extrusion-roof-color': '#993333', ...paint}}]},
                initialView: {center: [0.0025, 0.00175], zoom: 16, pitch, bearing: pitch ? 20 : 0}, attribution: false};
                host = lib.createMap(el, spec);
                await idle(); await new Promise(r => setTimeout(r, 300));
            };
            // Sets paint values of the layer at run time, and tells which tile steps this caused ('req', 'rebuild', ...).
            window.shapePaint = async paint => {
                const steps = {};
                host._map._tileReport(true);
                host._map.on('tile', e => { if (e.kind !== 'frame') steps[e.kind] = (steps[e.kind] ?? 0) + 1; });
                spec = {...spec, style: {...spec.style, layers: spec.style.layers.map(l => l.id === 'b' ? {...l, paint: {...l.paint, ...paint}} : l)}};
                host.update(spec);
                await new Promise(r => setTimeout(r, 1200)); await idle(); await new Promise(r => setTimeout(r, 300));
                return steps;
            };
        });
        // The shades of red of the roof with more than 100 pixels each, the mean red, and the pixels that are not white.
        const shot = async () => {
            const b64 = (await page.screenshot()).toString('base64');
            return page.evaluate(async b64 => {
                const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d'); c.drawImage(img, 0, 0, 400, 400);
                const d = c.getImageData(0, 0, 400, 400).data, shades = new Map();
                let drawn = 0, red = 0, n = 0;
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) drawn++;
                    if (d[i] > d[i + 1] + 40 && d[i] > d[i + 2] + 40) { const k = d[i] >> 3; shades.set(k, (shades.get(k) ?? 0) + 1); red += d[i]; n++; }
                }
                return {shades: [...shades.values()].filter(v => v > 100).length, red: Math.round(red / Math.max(1, n)), drawn};
            }, b64);
        };
        const shapes = ['skillion', 'gabled', 'hipped', 'half_hipped', 'pyramidal', 'mansard', 'gambrel', 'saltbox', 'round', 'dome'];
        const flat = {}, each = {};
        for (const pitch of [0, 60]) {
            await page.evaluate(p => window.shapeMap({}, {}, p), pitch);
            flat[pitch] = await shot();
            for (const s of shapes) { await page.evaluate(([s, p]) => window.shapeMap({'fill-extrusion-roof-shape': s}, {}, p), [s, pitch]); (each[s] ??= {})[pitch] = await shot(); }
        }
        for (const s of shapes) check(`fill-extrusion-roof-shape "${s}": the roof has sloped faces, which take another light than a flat roof, and lies inside the height (#3814)`,
            flat[0].shades === 1 && (each[s][0].shades >= 2 || Math.abs(each[s][0].red - flat[0].red) > 4 || each[s][0].drawn !== flat[0].drawn) && each[s][60].drawn < flat[60].drawn, JSON.stringify({flat, shape: each[s]}));
        await page.evaluate(() => window.shapeMap({'fill-extrusion-roof-shape': 'skillion', 'fill-extrusion-roof-direction': 0}, {}, 0));
        const north = await shot();
        await page.evaluate(() => window.shapeMap({'fill-extrusion-roof-shape': 'skillion', 'fill-extrusion-roof-direction': 180}, {}, 0));
        const south = await shot();
        check('fill-extrusion-roof-direction: a skillion that faces north and one that faces south take different light (#3814)', Math.abs(north.red - south.red) > 4, JSON.stringify({north, south}));
        await page.evaluate(() => window.shapeMap({'fill-extrusion-roof-shape': 'gabled'}, {'fill-extrusion-roof-height': 0}, 60));
        const none = await shot();
        check('fill-extrusion-roof-height: 0 draws the flat roof (#3814)', none.drawn === flat[60].drawn && none.shades === 1, JSON.stringify({flat: flat[60], none}));
        // The roof is inside fill-extrusion-height: a roof height above the height minus the base (20 m here) is cut to it, so
        // 60 m and 20 m draw the same roof, and the default height of a gabled roof (30 degrees over 165 m) is cut to it as well.
        const heights = {};
        for (const h of [10, 20, 60]) { await page.evaluate(h => window.shapeMap({'fill-extrusion-roof-shape': 'gabled'}, {'fill-extrusion-roof-height': h}, 60), h); heights[h] = await shot(); }
        check('fill-extrusion-roof-height: a roof height above the height minus the base is cut to it (#3814)',
            JSON.stringify(heights[60]) === JSON.stringify(heights[20]) && JSON.stringify(heights[60]) === JSON.stringify(each.gabled[60]) && JSON.stringify(heights[10]) !== JSON.stringify(heights[20]), JSON.stringify({heights, auto: each.gabled[60]}));
        // A roof height that is the same for the whole layer is a uniform of the shader: a change to another value above 0 applies at
        // draw time, and a change to 0 builds the tiles again (the positive control, because the report could be empty).
        await page.evaluate(() => window.shapeMap({'fill-extrusion-roof-shape': 'gabled'}, {'fill-extrusion-roof-height': 5}, 60));
        const low = await shot();
        const changed = await page.evaluate(() => window.shapePaint({'fill-extrusion-roof-height': 12}));
        const raised = await shot();
        const zeroed = await page.evaluate(() => window.shapePaint({'fill-extrusion-roof-height': 0}));
        check('fill-extrusion-roof-height: a change of a constant value at run time shows at once and builds no tile again (#3814)',
            JSON.stringify(raised) !== JSON.stringify(low) && !changed.rebuild && !changed.req && (zeroed.rebuild ?? 0) > 0, JSON.stringify({low, raised, changed, zeroed}));
    } catch (e) { check('fill-extrusion-roof-shape: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A `step` `line-gradient` on `line-progress` that moves each frame trims a route (#4409): the stop is a paint value of the whole
// layer, so a change of it builds no tile again and the cut moves; to set or to remove the gradient builds the tiles (the positive
// control, because the report could be empty). The route has 5000 vertices, and a rebuild of each tile in each frame stalls the map.
for (const renderer of ['worker', 'main']) {
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const route = [];
            for (let i = 0; i < 5000; i++) { const t = i / 4999; route.push([-0.004 + 0.008 * t, 0]); }
            const trim = p => ['step', ['line-progress'], 'rgba(0,0,0,0)', Math.max(p, 1e-6), '#3887be'];
            let host, spec;
            const idle = () => new Promise((resolve, reject) => {
                const ok = s => s.loaded && s.idle;
                if (ok(host.state.get())) return resolve();
                const timer = setTimeout(() => { off(); reject(new Error('the map was not idle after 15000 ms')); }, 15000);
                const off = host.state.subscribe(ok, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
            });
            const make = paint => ({style: {version: 8, sources: {g: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: route}}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'line', source: 'g', paint: {'line-color': '#0000ff', 'line-width': 6, ...paint}}]},
                initialView: {center: [0, 0], zoom: 15}, renderer, attribution: false});
            window.trimMap = async paint => {
                host?.destroy(); spec = make(paint); host = lib.createMap(el, spec);
                await new Promise(r => setTimeout(r, 500)); await idle(); await new Promise(r => setTimeout(r, 300));
            };
            // Sets the paint of the layer 'l' (a value of undefined removes it), and counts the tile steps that follow.
            window.trimPaint = async (name, value, wait = 1200) => {
                const steps = {};
                host._map._tileReport(true);
                host._map.on('tile', e => { if (e.kind !== 'frame') steps[e.kind] = (steps[e.kind] ?? 0) + 1; });
                const paint = {...spec.style.layers[1].paint}; if (value === undefined) delete paint[name]; else paint[name] = value;
                spec = {...spec, style: {...spec.style, layers: spec.style.layers.map(l => l.id === 'l' ? {...l, paint} : l)}};
                host.update(spec);
                await new Promise(r => setTimeout(r, wait)); await idle(); await new Promise(r => setTimeout(r, 300));
                return steps;
            };
            // Moves the stop from 0 to 1 over 3 s with one update() in each frame.
            window.trimRun = () => new Promise(resolve => {
                const steps = {}; let frames = 0; const t0 = performance.now();
                host._map._tileReport(true);
                host._map.on('tile', e => { if (e.kind !== 'frame') steps[e.kind] = (steps[e.kind] ?? 0) + 1; });
                const frame = () => {
                    const p = Math.min(1, (performance.now() - t0) / 3000); frames++;
                    const paint = {...spec.style.layers[1].paint, 'line-gradient': trim(p)};
                    spec = {...spec, style: {...spec.style, layers: spec.style.layers.map(l => l.id === 'l' ? {...l, paint} : l)}};
                    host.update(spec);
                    if (p < 1) requestAnimationFrame(frame); else setTimeout(() => resolve({frames, steps}), 500);
                };
                requestAnimationFrame(frame);
            });
            window.trimExpr = trim;
        }, renderer);
        // The blue pixels of the middle row (the step shows the line from its stop on; the first blue pixel is the cut) (the line is 6 px wide, so the row is inside it).
        const shot = async () => {
            const b64 = (await page.screenshot()).toString('base64');
            return page.evaluate(async b64 => {
                const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d'); c.drawImage(img, 0, 0, 400, 400);
                const d = c.getImageData(0, 200, 400, 1).data, xs = [];
                for (let x = 0; x < 400; x++) if (d[x * 4 + 2] > 100 && d[x * 4] < 150 && d[x * 4 + 2] - d[x * 4] > 60) xs.push(x);
                return {from: xs[0] ?? -1, to: xs.at(-1) ?? -1, n: xs.length};
            }, b64);
        };
        const tag = `line-gradient (${renderer})`;
        await page.evaluate(() => window.trimMap({}));
        const whole = await shot();
        const set = await page.evaluate(() => window.trimPaint('line-gradient', window.trimExpr(0.5)));
        const half = await shot();
        const moved = await page.evaluate(() => window.trimPaint('line-gradient', window.trimExpr(0.75)));
        const quarter = await shot();
        const run = await page.evaluate(() => window.trimRun());
        const end = await shot();
        const removed = await page.evaluate(() => window.trimPaint('line-gradient', undefined));
        const back = await shot();
        const detail = JSON.stringify({whole, half, quarter, end, back, set, moved, run, removed});
        check(`${tag}: to set the gradient builds the tiles again and cuts the line at its stop (#4409)`, (set.rebuild ?? 0) > 0 && whole.n > 300 && half.n < whole.n * 0.65 && half.n > whole.n * 0.35, detail);
        check(`${tag}: a stop that moves to another value shows at once and builds no tile again (#4409)`, !moved.rebuild && !moved.req && quarter.n < half.n - 30, detail);
        check(`${tag}: a stop that moves in each frame for 3 s builds no tile again, and the line ends cut at 1 (#4409)`, run.frames > 10 && !run.steps.rebuild && !run.steps.req && end.n < 20, detail);
        check(`${tag}: to remove the gradient builds the tiles again and draws the whole line (#4409)`, (removed.rebuild ?? 0) > 0 && back.n === whole.n, detail);
    } catch (e) { check(`line-gradient (${renderer}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// fill-extrusion-roof-shape on a building that a tile edge cuts (#3814): the roof is sloped on both sides of the edge (not the
// flat cap of a piece) and the ridge goes on across it. The building is long from west to east and lies on the edge at
// longitude 0, so a sloped roof shows two shades on each side, and the colors next to the edge are the same on both sides.
{
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const building = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.0012, -0.0004], [0.0012, -0.0004], [0.0012, 0.0004], [-0.0012, 0.0004], [-0.0012, -0.0004]]]}};
            const host = lib.createMap(el, {style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [building]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'b', type: 'fill-extrusion', source: 'g', layout: {'fill-extrusion-roof-shape': 'gabled'},
                    paint: {'fill-extrusion-height': 30, 'fill-extrusion-color': '#0000ff', 'fill-extrusion-roof-color': '#993333'}}]},
                initialView: {center: [0, 0], zoom: 17, pitch: 0, bearing: 0}, attribution: false});
            await new Promise((resolve, reject) => {
                if (host.state.get().idle) return resolve();
                const timer = setTimeout(() => reject(new Error('the map was not idle after 15000 ms')), 15000);
                const off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(timer); off(); resolve(); } });
            });
            await new Promise(r => setTimeout(r, 300));
        });
        const b64 = (await page.screenshot()).toString('base64');
        const m = await page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d'); c.drawImage(img, 0, 0, 400, 400);
            const d = c.getImageData(0, 0, 400, 400).data, px = (x, y) => [d[(y * 400 + x) * 4], d[(y * 400 + x) * 4 + 1], d[(y * 400 + x) * 4 + 2]];
            const isRed = p => p[0] > p[1] + 40 && p[0] > p[2] + 40;
            const shades = [new Set(), new Set()]; let same = 0, rows = 0;
            for (let y = 0; y < 400; y++) {
                const a = px(197, y), b = px(202, y);
                if (isRed(a) && isRed(b)) { rows++; if (Math.abs(a[0] - b[0]) <= 2) same++; }
                for (let x = 0; x < 400; x++) { const p = px(x, y); if (isRed(p)) shades[x < 200 ? 0 : 1].add(p[0] >> 3); }
            }
            return {left: shades[0].size, right: shades[1].size, rows, same};
        }, b64);
        check('fill-extrusion-roof-shape: a building that a tile edge cuts has a sloped roof on both sides and a ridge that goes on across the edge (#3814)',
            m.left >= 2 && m.right >= 2 && m.rows > 20 && m.same === m.rows, JSON.stringify(m));
    } catch (e) { check('fill-extrusion-roof-shape across a tile edge: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The action and the store for Svelte, called as Svelte calls them (they do not need the Svelte package).
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const svelte = await page.evaluate(async () => {
            const {mapJr, mapState} = await import('/dist/svelte.js'), style = await (await fetch('/style.json')).json(), wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            let map; const seen = [];
            const description = {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false};
            const action = mapJr(el, {description, ready: m => { map = m; }});
            const stop = mapState(map).subscribe(s => seen.push(s.loaded));
            await new Promise(r => map.state.subscribe(s => s.loaded, v => v && r()));
            action.update({description: {...description, view: {center: [-74.0, 40.71], zoom: 13}}});
            await wait(500);
            const zoom = map.state.get().view.zoom;
            stop(); action.destroy();
            return {first: seen[0], later: seen.includes(true), zoom, canvas: !!el.querySelector('canvas')};
        });
        check('svelte: the action makes, changes and removes a map, and the store gives the state at once', svelte.first === false && svelte.later && svelte.zoom === 13 && !svelte.canvas, JSON.stringify(svelte));
    } catch (e) { check('svelte: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The map with no checks: the development build when the file with the checks and the texts of the warnings does not
// load, and the production build, which must not ask for that file. The map works, a wrong place of a query is still
// refused with a short message, and no promise is left rejected.
for (const [build, file] of [['the development build, and the file of the checks does not load', 'map-jr-gl.dev.js'], ['the production build', 'map-jr-gl.js']]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}}), asked = [];
    page.on('request', r => { if (/map-jr-gl-mistakes-/.test(r.url())) asked.push(r.url()); });
    await page.route(/map-jr-gl-mistakes-/, route => route.abort());
    try {
        await page.goto(`${origin}/bench`);
        const lost = await page.evaluate(async file => {
            const lib = await import('/dist/' + file), style = await (await fetch('/style.json')).json(), said = [], unhandled = [], log = console.warn;
            console.warn = (...a) => said.push(a.join(' '));
            addEventListener('unhandledrejection', e => unhandled.push(String(e.reason)));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false, interactiveLayers: ['nope']});
            const place = await host.queryFeatures({lng: -74.0065, lat: 40.7085}).then(() => '', e => e.message);
            // (Two more messages: one that the source builds with the name of the method, and one with the name of the
            // method before its code. The production build prints the code, the link and the values, #2148.)
            let noStyle = '';
            try { lib.createMap(document.createElement('div'), {}); } catch (e) { noStyle = e.message; }
            const notCluster = await host.clusterLeaves('nope', 1).then(() => '', e => e.message);
            // (An unknown option of an overlay warns only with the checks, #1647.)
            const ov = host.overlay(document.createElement('div'), {lngLat: [-74.0065, 40.7085], lnglat: [3, 3]});
            ov.update({lngLat: [-74.0065, 40.7085], colour: 'red'}); ov.patch({Anchor: 'top'}); ov.remove();
            await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
            await new Promise(r => setTimeout(r, 1200));
            const drawn = (await host.queryFeatures(undefined, {radius: 5})).length;
            host.destroy(); el.remove(); console.warn = log;
            return {said, unhandled, place, drawn, noStyle, notCluster};
        }, file);
        lost.asked = asked.length;
        const production = file === 'map-jr-gl.js';
        check(`${build}: the map draws with no warning, a wrong place of a query is refused with a short message, no rejection is unhandled, and ${production ? 'the file of the checks is not requested' : 'the file of the checks was requested'}`,
            (production ? asked.length === 0 : asked.length > 0) && lost.said.length === 0 && lost.drawn > 0 && !lost.unhandled.length
            && lost.place === (production ? '[map-jr-gl] E9 https://map-jr.org/e/9' : '[map-jr-gl] E9 queryFeatures(): the place is not {x, y} or [lng, lat].'), JSON.stringify(lost));
        check(`${build}: a message prints ${production ? 'its code, the link to the page of the code and its values, and not its text (#2148)' : 'its code and its full text (#2148)'}`,
            production ? lost.noStyle === '[map-jr-gl] E57 https://map-jr.org/e/57 method="createMap"' && lost.notCluster === '[map-jr-gl] clusterLeaves(): E217 https://map-jr.org/e/217 id="nope"'
                : lost.noStyle === '[map-jr-gl] E57 createMap(): the description has no "style". Pass the URL of a style or a style object as "style".'
                && lost.notCluster === '[map-jr-gl] clusterLeaves(): E217 "nope" is not a GeoJSON source of the style.', JSON.stringify(lost));
    } catch (e) { check(`${build}: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// `supported()` releases its probe context once it has the answer (#825), keeps the answer, and a map starts after it.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const out = await page.evaluate(async () => {
            const made = [], get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { const c = get.call(this, kind, ...rest); if (c && /webgl/.test(kind)) made.push(c); return c; };
            const lib = await import('/dist/map-jr-gl.js');
            const first = lib.supported(), second = lib.supported(), probes = made.length, lost = made.map(c => c.isContextLost());
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, renderer: 'main', attribution: false});
            const idle = await Promise.race([new Promise(r => { if (host.state.get().idle) r(true); else host.state.subscribe(s => s.idle, v => v && r(true)); }), new Promise(r => setTimeout(() => r(false), 8000))]);
            host.destroy();
            return {first, second, probes, lost, idle};
        });
        check('supported() returns true twice with one probe context, releases that context, and a map reaches idle after it (#825)',
            out.first && out.second && out.probes === 1 && out.lost[0] === true && out.idle, JSON.stringify(out));
    } catch (e) { check('supported() releases its probe context: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// A browser without WebGL2, on the page and in the worker: `supported()` says so before a map is made. A map that is
// made all the same reports one error (`onError`) and puts a message into the container. With a first view from the
// server in the container (`first`), the first view stays and the message is a bar over its top edge (#1386).
for (const [entry, renderer, first] of [['main API', 'worker'], ['main API', 'main'], ['maplibre-compat', 'worker'], ['main API', 'main', true], ['maplibre-compat', 'worker', true]]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        const able = await page.evaluate(async () => (await import('/dist/map-jr-gl.js')).supported());
        await page.goto(`${origin}/style.json`); // (a new document: the answer of `supported()` is kept for the page)
        // (The first view is what `renderFirstView` writes, with the zoom buttons of `navigation()` in its layer of controls.)
        const firstView = first && (await (await import('../dist/server.js')).renderFirstView({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2a7'}}]}, center: [0, 0], zoom: 2, width: 400, height: 300,
            controls: [(await import('../dist/controls.js')).navigation()]})).html;
        const none = await page.evaluate(async ([entry, renderer, first]) => {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); };
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'})), createWorker = () => new Worker(url);
            const errors = [], unhandled = [], warn = console.warn, wait = ms => new Promise(r => setTimeout(r, ms));
            console.warn = () => {}; // (the map says that it uses the main thread)
            addEventListener('unhandledrejection', e => unhandled.push(String(e.reason)));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            if (first) el.innerHTML = first;
            const style = await (await fetch('/style.json')).json(), message = () => el.querySelector('.map-jr-unavailable');
            let supported, state, destroy;
            if (entry === 'main API') {
                const lib = await import('/dist/map-jr-gl.js');
                lib.configure({createWorker});
                supported = lib.supported();
                const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, renderer, attribution: false, onError: e => errors.push(e.message)});
                state = () => ({error: errors[0], loaded: host.state.get().loaded});
                destroy = () => host.destroy();
            } else {
                const lib = await import('/dist/map-jr-gl-maplibre-compat.js');
                supported = lib.supported() || lib.default.supported();
                const map = new lib.Map({container: el, style, center: [-74.0065, 40.7085], zoom: 14.3, attributionControl: false, createWorker});
                // (#205: the error is a GPUInitializationError, which the module exports, as in MapLibre GL JS.)
                map.on('error', e => errors.push(e.error.message, ...(e.error instanceof lib.GPUInitializationError && e.error.name === 'GPUInitializationError' && new lib.GPUInitializationError({}, null) instanceof Error ? [] : ['not a GPUInitializationError'])));
                state = () => ({error: errors[0], loaded: map.loaded()});
                destroy = () => map.remove();
            }
            for (let i = 0; i < 150 && !errors.length; i++) await wait(100);
            await wait(500);
            const box = message()?.getBoundingClientRect();
            const top = message() && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
            const out = {supported, errors, ...state(), shows: !first || top === message() && el.querySelector('svg[data-map-jr-ssr]').getBoundingClientRect().height >= el.clientHeight && box.height < el.clientHeight / 2 && box.top === el.getBoundingClientRect().top
                // (The controls of the first view are above the bar, so that the zoom buttons are whole.)
                && !!el.querySelector('.map-jr-ssr-layer .map-jr-ctrl-zoom-in') && +getComputedStyle(el.querySelector('.map-jr-ssr-layer .map-jr-ctrl-top-right')).zIndex > +getComputedStyle(message()).zIndex,
                text: message()?.textContent, count: el.querySelectorAll('.map-jr-unavailable').length, children: message()?.childElementCount, covers: !!box && box.width === el.clientWidth && (first || box.height === el.clientHeight) && box.width > 800, unhandled};
            // (The message is the application's to change: a rule of its own style sheet wins over the rule of the library.)
            document.head.appendChild(Object.assign(document.createElement('style'), {textContent: '.map-jr-unavailable{display:none}'}));
            out.hidden = !!message() && getComputedStyle(message()).display === 'none';
            destroy();
            out.after = el.querySelectorAll('.map-jr-unavailable, canvas').length;
            console.warn = warn;
            return out;
        }, [entry, renderer, firstView]);
        const text = '[map-jr-gl] E30017 https://map-jr.org/e/30017 message="WebGL2 is not available"';
        check(`no WebGL2 (${entry}, ${renderer}${first ? ', first view' : ''}): supported() is false, the map reports one error and shows a message in the container${first ? ' over the top of the first view, which stays' : ''}, and removing the map removes the message`,
            able === true && none.supported === false && none.errors.length === 1 && none.errors[0] === text && none.error === text && none.loaded === false && none.text === 'This browser cannot show the map.' && none.count === 1
            && none.children === 0 && none.covers && none.shows && none.hidden && none.after === 0 && !none.unhandled.length, JSON.stringify({able, ...none}));
    } catch (e) { check(`no WebGL2 (${entry}, ${renderer}${first ? ", first view" : ""}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The first view from the server draws an SDF icon in its icon-color and every icon with its icon-opacity, as the
// browser shows the SVG (#3186). (The disc of `dot` has a radius of 16 pixels with icon-size 2; `box` is blue.)
{
    const page = await browser.newPage({viewport: {width: 300, height: 100}});
    try {
        const sheet = sdfSheetPNG(), fetch = async url => String(url).endsWith('.json')
            ? new Response(JSON.stringify({dot: {x: 0, y: 0, width: 24, height: 24, pixelRatio: 1, sdf: true}, box: {x: 24, y: 0, width: 8, height: 8, pixelRatio: 1}}))
            : new Response(sheet, {headers: {'content-type': 'image/png'}});
        // (Three points 45 degrees apart, which are 64 pixels apart at zoom 0.)
        const point = x => ({type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}}});
        const layer = (id, icon, paint) => ({id, type: 'symbol', source: id, layout: {'icon-image': icon, 'icon-size': 2}, paint});
        const style = {version: 8, sprite: 'https://example.test/sprite', sources: {red: point(-45), half: point(0), faint: point(45)},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, layer('red', 'dot', {'icon-color': '#ff0000'}),
                layer('half', 'dot', {'icon-color': '#ff0000', 'icon-opacity': 0.5}), layer('faint', 'box', {'icon-opacity': 0.5})]};
        const {html} = await (await import('../dist/server.js')).renderFirstView({style, center: [0, 0], zoom: 0, width: 300, height: 100, attribution: false, inlineImages: true, fetch});
        await page.setContent(`<body style="margin:0"><div style="position:relative;width:300px;height:100px">${html}</div></body>`);
        const at = async x => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }, (await page.screenshot({clip: {x, y: 50, width: 1, height: 1}})).toString('base64'));
        const pixels = {red: await at(150 - 64), half: await at(150), faint: await at(150 + 64), outside: await at(150 - 64 + 20)};
        const near = (got, want) => got.every((v, i) => Math.abs(v - want[i]) <= 16);
        check('first view: an SDF icon is drawn in its icon-color, and an SDF icon and a plain icon with icon-opacity 0.5 are drawn at half (#3186)',
            near(pixels.red, [255, 0, 0]) && near(pixels.half, [255, 128, 128]) && near(pixels.faint, [128, 128, 255]) && near(pixels.outside, [255, 255, 255]), JSON.stringify(pixels));
    } catch (e) { check('first view: icon-color and icon-opacity of icons: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// An image inside a text (`['image', …]` in `text-field`) takes `text-opacity`, in the map and in the first view from the
// server, as in MapLibre GL JS: a value of the layer (#3223) and a value for each feature (#3515). A blue image is the
// whole text on white, so its pixel is blue at full opacity and light blue at 0.3 ([178, 178, 255] on white).
for (const [of, opacity, issue] of [['its layer', 0.3, 3223], ['its feature', ['get', 'o'], 3515]]) {
    const page = await browser.newPage({viewport: {width: 200, height: 100}});
    try {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><rect width="20" height="20" fill="#0000ff"/></svg>';
        const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'label', type: 'symbol', source: 'p', layout: {'text-field': ['format', ['image', 'dot'], {}], 'text-allow-overlap': true}, paint: {'text-opacity': opacity}}]};
        style.sources.p.data.properties.o = 0.3;
        const pixel = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }, (await page.screenshot({clip: {x: 100, y: 50, width: 1, height: 1}})).toString('base64'));
        const near = (got, want) => got.every((v, i) => Math.abs(v - want[i]) <= 20);
        const {html} = await (await import('../dist/server.js')).renderFirstView({style, center: [0, 0], zoom: 0, width: 200, height: 100, attribution: false, images: {dot: svg}});
        await page.setContent(`<body style="margin:0"><div style="position:relative;width:200px;height:100px">${html}</div></body>`);
        const first = await pixel();
        const maps = {};
        for (const renderer of ['main', 'worker']) {
            await page.goto(`${origin}/style.json`);
            await page.evaluate(async ([style, svg, renderer]) => {
                const lib = await import('/dist/map-jr-gl.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:100px'}));
                const host = lib.createMap(el, {style, renderer, attribution: false, images: {dot: svg}, initialView: {center: [0, 0], zoom: 0}});
                await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
            }, [style, svg, renderer]);
            let got;
            for (let i = 0; i < 40 && !near(got = await pixel(), [178, 178, 255]); i++) await page.waitForTimeout(150);
            maps[renderer] = got;
        }
        check(`first view: an image inside a text is drawn at the text-opacity of ${of} (#${issue})`, near(first, [178, 178, 255]), JSON.stringify(first));
        for (const [renderer, got] of Object.entries(maps)) check(`[${renderer}] an image inside a text is drawn at the text-opacity of ${of} (#${issue})`, near(got, [178, 178, 255]), JSON.stringify(got));
    } catch (e) { check(`an image inside a text with the text-opacity of ${of}: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// An image inside a text along a line (`symbol-placement: line`) is drawn, as in MapLibre GL JS (#3963): the blue image
// of 20 x 20 pixels after the text "AA" is about 400 blue pixels on white, and none was drawn before. (The text has more
// than one glyph, so that each glyph follows the line; a label of one glyph is drawn as at a point.)
{
    const page = await browser.newPage({viewport: {width: 200, height: 100}});
    try {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20"><rect width="20" height="20" fill="#0000ff"/></svg>';
        const style = {version: 8, sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 10], [60, -10]]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'label', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': ['format', 'AA', {}, ['image', 'dot'], {}], 'text-allow-overlap': true}}]};
        const blue = async () => page.evaluate(async png => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] < 80 && d[i + 1] < 80 && d[i + 2] > 200) n++;
            return n;
        }, (await page.screenshot()).toString('base64'));
        for (const renderer of ['main', 'worker']) {
            await page.goto(`${origin}/style.json`);
            await page.evaluate(async ([style, svg, renderer]) => {
                const lib = await import('/dist/map-jr-gl.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:100px'}));
                const host = lib.createMap(el, {style, renderer, attribution: false, images: {dot: svg}, initialView: {center: [0, 0], zoom: 0}});
                await new Promise(r => { if (host.state.get().idle) r(); else host.state.subscribe(s => s.idle, v => v && r()); });
            }, [style, svg, renderer]);
            let got = 0;
            for (let i = 0; i < 40 && (got = await blue()) < 300; i++) await page.waitForTimeout(150);
            check(`[${renderer}] an image inside a text along a line is drawn (#3963)`, got >= 300 && got <= 500, `${got} blue pixels`);
        }
    } catch (e) { check('an image inside a text along a line: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The first view shows a label in the web font of `font-faces` of the style before the map loads, because it writes an
// `@font-face` rule for it (#3206). The page has no map script. The font draws each character as a filled square, so the
// label "HHHH" at text-size 20 is a row of four squares of 20 x 20 dark pixels, and the fallback font draws far fewer.
{
    const page = await browser.newPage({viewport: {width: 300, height: 100}});
    try {
        const {squareFont} = await import('./fixtures/square-font.mjs');
        let asked = 0;
        await page.route('https://fonts.example.test/**', route => { asked++; return route.fulfill({body: squareFont(), headers: {'content-type': 'font/ttf', 'access-control-allow-origin': '*'}}); });
        const {renderFirstView} = await import('../dist/server.js');
        const style = faces => ({version: 8, 'font-faces': faces, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HHHH', 'text-font': ['Test Square Regular'], 'text-size': 20}, paint: {'text-color': '#000000'}}]});
        const dark = {};
        for (const [name, faces] of [['web font', {'Test Square Regular': 'https://fonts.example.test/square.ttf'}], ['fallback', {}]]) {
            const {html} = await renderFirstView({style: style(faces), center: [0, 0], zoom: 0, width: 300, height: 100, attribution: false});
            await page.setContent(`<body style="margin:0"><div style="position:relative;width:300px;height:100px">${html}</div></body>`);
            await page.evaluate(() => document.fonts.ready);
            dark[name] = await page.evaluate(async png => {
                const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
                let n = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 192) n++;
                return n;
            }, (await page.screenshot()).toString('base64'));
            dark[name + ' status'] = await page.evaluate(() => [...document.fonts].map(f => `${f.family}:${f.status}`).join());
        }
        check('first view: a label in a font of font-faces is drawn in that web font before the map loads (#3206)',
            asked === 1 && dark['web font'] >= 1200 && dark.fallback < dark['web font'] / 2, JSON.stringify({asked, ...dark}));
    } catch (e) { check('first view: a label in a web font of font-faces: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// A fill with fill-opacity 0.5 across the edges of tiles, in a server render without pitch (bearing 0 and 17) and with pitch 50:
// each pixel has the color of the fill on the background, with no lighter line along the edges of the tiles (#3321; 999, 913 and
// 963 lighter pixels before the fix) and no darker band where two tiles overlap.
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-60, -60], [-60, 60], [60, 60], [60, -60], [-60, -60]]]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#0000ff', 'fill-opacity': 0.5}}]};
        const {renderToSVG} = await import('../dist/server.js'), off = {};
        for (const [pitch, bearing] of [[0, 0], [0, 17], [50, 17]]) {
            const {svg} = await renderToSVG({style, center: [0.3, 0.2], zoom: 4.3, bearing, pitch, width: 600, height: 400});
            await page.setContent(`<body style="margin:0">${svg}</body>`);
            // (Pixels lighter or darker than the most common color, which is the fill on the background.)
            off[`pitch ${pitch} bearing ${bearing}`] = await page.evaluate(async png => {
                const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, count = new Map(), out = {lighter: 0, darker: 0};
                for (let i = 0; i < d.length; i += 4) count.set(d[i] + d[i + 1], (count.get(d[i] + d[i + 1]) ?? 0) + 1);
                const base = [...count].sort((a, b) => b[1] - a[1])[0][0];
                for (let i = 0; i < d.length; i += 4) { const s = d[i] + d[i + 1] - base; if (s > 6) out.lighter++; else if (s < -6) out.darker++; }
                return out;
            }, (await page.screenshot()).toString('base64'));
        }
        check('first view: a translucent fill across the edges of tiles at pitch 0 and 50 has no lighter line and no darker band at the edges (#3321)',
            Object.values(off).every(o => o.lighter + o.darker <= 20), JSON.stringify(off));
    } catch (e) { check('first view: a translucent fill across the edges of tiles: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// 40 large opaque fills with fill-layer-opacity 0.3 at pitch 60, whose layer groups with opacity draw over the wide clips of the tiles
// (#3321): the picture is the same as a reference with the opacity on each tile group. Without the empty rectangle at the start
// of each group, Chromium without a GPU drew blocks of 256 pixels in wrong colors (16.85 % of the pixels differed).
{
    const page = await browser.newPage({viewport: {width: 1200, height: 800}});
    try {
        const sources = {}, layers = [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}];
        for (let i = 0; i < 40; i++) {
            const x = -10 + (i % 8) * 2, y = -8 + Math.floor(i / 8) * 3, r = 50;
            sources['s' + i] = {type: 'geojson', data: {type: 'Polygon', coordinates: [[[x - r, y - r], [x - r, y + r], [x + r, y + r], [x + r, y - r], [x - r, y - r]]]}};
            layers.push({id: 'l' + i, type: 'fill', source: 's' + i, paint: {'fill-color': `hsl(${i * 9},70%,50%)`, 'fill-layer-opacity': 0.3}});
        }
        const {svg} = await (await import('../dist/server.js')).renderToSVG({style: {version: 8, sources, layers}, center: [0.3, 0.2], zoom: 4.3, pitch: 60, bearing: 17, width: 1200, height: 800});
        const ref = svg.replace(/<rect width="1200" height="800" fill="none"\/>/g, '').replace(/(<g data-layer="l\d+") opacity="([\d.]+)">(.*?)(?=<g data-layer|<\/svg>)/g,
            (_, open, o, inner) => open + '>' + inner.replace(/clip-path="url\(#w(\d+)\)"/g, `clip-path="url(#c$1)" opacity="${o}"`));
        const shot = async s => { await page.setContent(`<body style="margin:0">${s}</body>`); return (await page.screenshot()).toString('base64'); };
        const share = await page.evaluate(async ([a, b]) => {
            const data = async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d'); c.drawImage(bmp, 0, 0); return c.getImageData(0, 0, bmp.width, bmp.height).data; };
            const x = await data(a), y = await data(b);
            let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 40) n++;
            return n / (x.length / 4);
        }, [await shot(svg), await shot(ref)]);
        check('first view: 40 opaque fills with fill-layer-opacity at pitch 60 draw as with the opacity on each tile, with no block in a wrong color (#3321)',
            svg.includes('<rect width="1200" height="800" fill="none"/>') && share < 0.01, `${(share * 100).toFixed(2)} % differ`);
    } catch (e) { check('first view: 40 opaque fills with fill-layer-opacity at pitch 60: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The SVG of the server render shows an icon of a linked sprite sheet at its size, although the PNG is larger than the area
// that the icons reach and the `<image>` of the sheet has no width and height, so that the browser takes the size of the
// PNG (#3338). (`box` is a blue square of 8 pixels in a sheet of 32 by 24; with icon-size 4 it covers 32 pixels.)
{
    const page = await browser.newPage({viewport: {width: 300, height: 100}});
    try {
        const sheet = sdfSheetPNG();
        await page.route('https://example.test/sprite.png', route => route.fulfill({status: 200, contentType: 'image/png', body: Buffer.from(sheet)}));
        const fetch = async url => String(url).endsWith('.json') ? new Response(JSON.stringify({box: {x: 24, y: 0, width: 8, height: 8, pixelRatio: 1}})) : new Response(sheet, {headers: {'content-type': 'image/png'}});
        const style = {version: 8, sprite: 'https://example.test/sprite', sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'box', type: 'symbol', source: 'p', layout: {'icon-image': 'box', 'icon-size': 4}}]};
        const {svg} = await (await import('../dist/server.js')).renderToSVG({style, center: [0, 0], zoom: 0, width: 300, height: 100, fetch});
        await page.setContent(`<body style="margin:0">${svg}</body>`);
        await page.waitForTimeout(800);
        const shot = await page.screenshot();
        const at = (x, y) => page.evaluate(async ([png, x, y]) => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, x, y, 1, 1, 0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, [shot.toString('base64'), x, y]);
        // (The icon covers x 134 to 166 and y 34 to 66.)
        const pixels = {top: await at(150, 38), bottom: await at(150, 62), corner: await at(137, 63), outside: await at(150, 70)};
        const near = (got, want) => got.every((v, i) => Math.abs(v - want[i]) <= 16);
        check('first view: an icon of a linked sprite sheet that is larger than its icons is drawn at its size (#3338)',
            near(pixels.top, [0, 0, 255]) && near(pixels.bottom, [0, 0, 255]) && near(pixels.corner, [0, 0, 255]) && near(pixels.outside, [255, 255, 255]), JSON.stringify(pixels));
    } catch (e) { check('first view: an icon of a linked sprite sheet: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// Images of `images` whose SVG defines the same id each draw with their own gradient in a first view (#3188): two maps on
// one page (each with a red and a blue icon), and below them a first view of colorScheme 'auto' whose dark style draws
// blue icons where the light one draws red ones, in a dark page.
{
    const page = await browser.newPage({viewport: {width: 300, height: 300}});
    try {
        await page.emulateMedia({colorScheme: 'dark'});
        const icon = color => `<svg viewBox="0 0 10 10"><defs><linearGradient id="g"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}"/></linearGradient></defs><rect width="10" height="10" fill="url(#g)"/></svg>`;
        const point = x => ({type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}}});
        const layer = (id, image) => ({id, type: 'symbol', source: id, layout: {'icon-image': image, 'icon-size': 3}});
        const style = (a, b) => ({version: 8, sources: {a: point(-45), b: point(45)}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, layer('a', a), layer('b', b)]});
        const {renderFirstView} = await import('../dist/server.js'), one = {center: [0, 0], zoom: 0, width: 300, height: 100, attribution: false, images: {red: icon('#ff0000'), blue: icon('#0000ff')}};
        const views = [await renderFirstView({...one, style: style('red', 'blue')}), await renderFirstView({...one, style: style('blue', 'red')}),
            await renderFirstView({...one, style: {light: style('red', 'red'), dark: style('blue', 'blue')}, colorScheme: 'auto'})];
        await page.setContent(`<body style="margin:0">${views.map(v => `<div style="position:relative;width:300px;height:100px">${v.html}</div>`).join('')}</body>`);
        const at = async (x, y) => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)]; }, (await page.screenshot({clip: {x, y, width: 1, height: 1}})).toString('base64'));
        const name = p => p[0] > 200 && p[1] < 60 && p[2] < 60 ? 'red' : p[2] > 200 && p[0] < 60 && p[1] < 60 ? 'blue' : p.join(',');
        const got = [];
        for (const y of [50, 150, 250]) for (const x of [150 - 64, 150 + 64]) got.push(name(await at(x, y)));
        check('first view: two images whose SVG defines the same id each draw with their own gradient, in two maps on one page and in both schemes of colorScheme "auto" (#3188)',
            got.join() === 'red,blue,blue,red,blue,blue', got.join());
    } catch (e) { check('first view: inner ids of images: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The page file and the worker file of two versions (a CDN or a cache can serve them so): two maps give one warning,
// which names both versions, and the maps load. With the files of one version there is no warning.
for (const other of [true, false]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const version = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
        let changed = 0;
        if (other) await page.route(/\/dist\/map-jr-gl-worker\.js$/, async route => {
            const body = await (await route.fetch()).text(), next = body.replace(new RegExp('(type:.hello.,version:.)' + version.replaceAll('.', '\\.')), '$10.0.1');
            if (next !== body) changed++;
            await route.fulfill({contentType: 'text/javascript', body: next});
        });
        await page.goto(`${origin}/bench`);
        const two = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json(), said = [], warn = console.warn;
            console.warn = (...a) => said.push(a.join(' '));
            const hosts = [0, 1].map(i => lib.createMap(document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${i * 450}px;top:0;width:450px;height:600px;z-index:99;background:#fff`})),
                {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false}));
            const loaded = await Promise.all(hosts.map(h => Promise.race([new Promise(r => h.state.subscribe(s => s.loaded, v => v && r(true))), new Promise(r => setTimeout(() => r(false), 30000))])));
            console.warn = warn;
            return {said, loaded};
        });
        const text = `[map-jr-gl] E10017 https://map-jr.org/e/10017 workerVersion="0.0.1" pageVersion="${version}"`;
        check(other ? 'a worker file of another version: two maps give one warning with both versions, and they load' : 'the worker file of the same version: no warning',
            two.loaded.join() === 'true,true' && (other ? changed > 0 && two.said.length === 1 && two.said[0] === text : two.said.length === 0), JSON.stringify({...two, changed}));
    } catch (e) { check(`the version of the worker file (${other ? 'another' : 'the same'}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The one-file build of the main API: a map and a control from that file alone.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}}), requested = [];
    page.on('request', r => { if (/\/dist\//.test(r.url())) requested.push(r.url().split('/').pop()); });
    try {
        await page.goto(`${origin}/style.json`); // (a document of the demo server that loads no script)
        const one = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl-standalone.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'host', style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, controls: [lib.navigation()], attribution: false});
            await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
            return {renderer: host.state.get().renderer, control: !!el.querySelector('.map-jr-ctrl-group')};
        });
        const files = [...new Set(requested.filter(f => f.startsWith('map-jr-gl')))];
        check('standalone: the main API and a control from one file', !!one.renderer && one.control && files.join() === 'map-jr-gl-standalone.js', JSON.stringify({...one, files}));
    } catch (e) { check('standalone: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// #541: a tap on a button of a control on a phone (Chromium with touch, as on Android) leaves the button as it was:
// no tap highlight, no hover background that stays after the tap, and no focus outline (the outline is for the keyboard).
{
    const context = await browser.newContext({viewport: {width: 412, height: 600}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
    const page = await context.newPage();
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async () => {
            // #780: without this tag a mobile WebKit lays the page out 980 pixels wide and scales it, and page.tap misses the button.
            document.head.appendChild(Object.assign(document.createElement('meta'), {name: 'viewport', content: 'width=device-width'}));
            const lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px'}));
            window.tapHost = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, initialView: {center: [0, 0], zoom: 2}, controls: [navigation()], attribution: false});
            for (let i = 0; i < 50 && !el.querySelector('.map-jr-ctrl-zoom-in'); i++) await new Promise(r => setTimeout(r, 100));
        });
        const look = () => page.evaluate(() => { const e = document.querySelector('.map-jr-ctrl-zoom-in'); if (!e) return 'no button'; const s = getComputedStyle(e); return `${s.backgroundColor} ${s.outlineStyle} ${s.webkitTapHighlightColor ?? 'rgba(0, 0, 0, 0)'}`; }); // #781: Firefox has no tap highlight and no such property
        const before = await look();
        await page.tap('.map-jr-ctrl-zoom-in'); await page.waitForTimeout(400);
        const after = await look();
        check('a tap on a button of a control on a phone leaves no highlight, hover background or focus outline', before === after && after === 'rgba(0, 0, 0, 0) none rgba(0, 0, 0, 0)', JSON.stringify({before, after}));
    } catch (e) { check('the test of a tap on a phone was completed', false, String(e.message).split('\n')[0]); }
    await context.close();
}

// #42: the compass of navigation() rotates the map when it is dragged and resets the bearing when it is clicked. Only
// with visualizePitch: true does it also show, change and reset the pitch, as in MapLibre GL JS.
for (const visualizePitch of [undefined, true]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}}), name = `navigation(${visualizePitch ? '{visualizePitch: true}' : ''})`;
    if (process.env.CPU_THROTTLE && cdpTouch) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async visualizePitch => {
            const lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:300px;z-index:99'}));
            const host = window.compassHost = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, initialView: {center: [0, 0], zoom: 2, pitch: 20}, controls: [navigation(visualizePitch ? {visualizePitch} : {})], attribution: false});
            await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
            for (let i = 0; i < 50 && !el.querySelector('.map-jr-ctrl-compass'); i++) await new Promise(r => setTimeout(r, 100));
        }, visualizePitch);
        const box = await page.evaluate(() => { const r = document.querySelector('.map-jr-ctrl-compass').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
        await page.mouse.move(box.x, box.y); await page.mouse.down();
        for (let i = 1; i <= 6; i++) await page.mouse.move(box.x + i * 8, box.y - i * 4);
        await page.mouse.up(); await page.waitForTimeout(300);
        const view = () => page.evaluate(() => { const v = window.compassHost.state.get().view; return {bearing: v.bearing, pitch: v.pitch, needle: document.querySelector('.map-jr-ctrl-compass svg g').style.transform}; });
        const dragged = await view();
        await page.mouse.click(box.x, box.y); await page.waitForTimeout(1200);
        const clicked = await view();
        const ok = Math.abs(dragged.bearing) > 1 && Math.abs(clicked.bearing) < 0.01 && (visualizePitch
            ? dragged.pitch > 21 && clicked.pitch < 0.01
            : Math.abs(dragged.pitch - 20) < 0.01 && dragged.needle.startsWith('rotateX(0deg)') && Math.abs(clicked.pitch - 20) < 0.01);
        check(`${name}: dragging the compass rotates the map${visualizePitch ? ' and pitches it, and a click resets both' : ' without pitching it, and a click resets only the bearing'}`, ok, JSON.stringify({dragged, clicked}));
        // #548: a drag sideways across the compass, with the mouse and with a finger, turns the map steadily: 0.4 degrees
        // for each pixel, as a drag with the right button does, in one direction, with no jump where the pointer passes the
        // centre of the button.
        if (!visualizePitch && !cdpTouch) for (const what of ['turns the map by 0.4 degrees for each pixel, without a jump', 'keeps one bearing']) skip(`${name}: a drag of the compass with the touch ${what}`, noCDP);
        if (!visualizePitch) for (const kind of cdpTouch ? ['mouse', 'touch'] : ['mouse']) {
            await page.evaluate(() => window.compassHost.moveTo({bearing: 0, duration: 0}));
            await page.waitForTimeout(100);
            const bearing = () => page.evaluate(() => window.compassHost._map.getBearing()); // (the state follows a frame later)
            const steps = [], cdp = kind === 'touch' && await page.context().newCDPSession(page);
            const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
            if (cdp) await touch('touchStart', box.x - 12, box.y + 2); else { await page.mouse.move(box.x - 12, box.y + 2); await page.mouse.down(); }
            // (Each read waits for the pointermove of its move, and the next move waits for that read. A fixed wait of 20 ms
            // could read before a move that the busy page had queued, and that move then merged with the next one: #632.)
            await page.evaluate(() => { if (window.moves === undefined) { window.moves = 0; document.addEventListener('pointermove', () => window.moves++, true); } });
            for (let dx = -8; dx <= 36; dx += 4) {
                const n = await page.evaluate(() => window.moves);
                if (cdp) await touch('touchMove', box.x + dx, box.y + 2); else await page.mouse.move(box.x + dx, box.y + 2);
                await page.waitForFunction(n => window.moves > n, n, {polling: 'raf', timeout: 5000});
                steps.push(await bearing());
            }
            if (cdp) await touch('touchEnd'); else await page.mouse.up();
            await page.waitForTimeout(300);
            const turns = steps.slice(1).map((b, i) => b - steps[i]), end = await bearing();
            check(`${name}: a drag sideways across the compass with the ${kind} turns the map by 0.4 degrees for each pixel, without a jump`,
                turns.every(t => t < 0 && t > -2) && Math.abs(end + 48 * .4) < 2, JSON.stringify({steps: steps.map(b => Math.round(b)), end}));
            // A pointer that is held still during the drag, and moves by one pixel back and forth as a hand does, leaves one
            // bearing in every frame: the map does not shake between two angles.
            if (cdp) await touch('touchStart', box.x, box.y); else { await page.mouse.move(box.x, box.y); await page.mouse.down(); }
            for (let dx = 4; dx <= 20; dx += 4) { if (cdp) await touch('touchMove', box.x + dx, box.y); else await page.mouse.move(box.x + dx, box.y); }
            await page.waitForTimeout(100);
            await page.evaluate(() => { const f = window.heldFrames = [], tick = () => { f.push(window.compassHost._map.getBearing()); if (f.length < 40) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
            for (let i = 0; i < 8; i++) { const x = box.x + 20 + (i % 2); if (cdp) await touch('touchMove', x, box.y); else await page.mouse.move(x, box.y); await page.waitForTimeout(40); }
            const held = await page.evaluate(async () => { while (window.heldFrames.length < 40) await new Promise(r => requestAnimationFrame(r)); return [...new Set(window.heldFrames.map(b => Math.round(b * 10) / 10))]; });
            if (cdp) await touch('touchEnd'); else await page.mouse.up();
            await page.waitForTimeout(200);
            check(`${name}: a pointer held still on a drag of the compass with the ${kind} keeps one bearing`, held.length === 1, JSON.stringify({held}));
        }
    } catch (e) { check(`${name}: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// #4327: with the worker renderer, the report of a `moveTo` jump that comes after the call of a `fitBounds` does not end the
// move of the `fitBounds`. The page holds the `ease` command for 400 ms on its way to the worker, so that the engine reports
// the jump first, as a loaded machine does: `moving` was then false for the whole flight, and the camera stayed at the jump.
if (renderers.includes('worker')) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const flight = await page.evaluate(async () => {
            const W = window.Worker, wait = ms => new Promise(r => setTimeout(r, ms));
            window.Worker = class extends W { postMessage(m, ...rest) { if (m?.type === 'ease') setTimeout(() => super.postMessage(m, ...rest), 400); else super.postMessage(m, ...rest); } };
            const lib = await import('/dist/map-jr-gl.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:99'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer: 'worker', attribution: false, initialView: {center: [-74, 40.7], zoom: 14}});
            await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
            await wait(500);
            host.moveTo({center: [-74.01, 40.71], zoom: 3});
            host.fitBounds([[-74.02, 40.70], [-74.00, 40.72]], {duration: 1500});
            const early = [];
            for (let i = 0; i < 6; i++) { await wait(60); early.push(host.state.get().moving); }
            await wait(1800);
            return {early, end: host.state.get().view.zoom, moving: host.state.get().moving};
        });
        check('[worker] the report of a jump before a fitBounds does not end its move (#4327)', flight.early.every(Boolean) && flight.end > 12, JSON.stringify(flight));
    } catch (e) { check('[worker] a jump before a fitBounds: the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}

// #4327: a jump and an ease back to the camera before it, which the engine gets before its next frame. With 1 ms, that frame
// comes after the end of the ease, as a frame 1 to 2 s late does on a loaded machine without a GPU: the camera of the frame is
// the one that the engine reported last. The engine reports it all the same, so that the page has the end of the ease and its
// `moveend`. Before, the page kept the zoom of the jump (3) while the map showed the old view, and `moving` was true until `idle`.
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const back = await page.evaluate(async renderer => {
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const lib = await import('/dist/map-jr-gl.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:99'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer, attribution: false, initialView: {center: [-74, 40.7], zoom: 14}});
            await new Promise(r => host.state.subscribe(s => s.idle, v => v && r()));
            let ends = 0;
            host.listen('moveend', () => ends++);
            const runs = [];
            for (let n = 0; n < 3; n++) {
                const before = ends;
                host.moveTo({center: [-74.01, 40.71], zoom: 3});
                host.moveTo({center: [-74, 40.7], zoom: 14, duration: 1});
                for (let i = 0; i < 50 && (ends === before || host.state.get().moving); i++) await wait(100);
                runs.push({zoom: +host._map.getZoom().toFixed(2), view: +host.state.get().view.zoom.toFixed(2), ended: ends > before, moving: host.state.get().moving});
            }
            host.destroy(); el.remove();
            return runs;
        }, renderer);
        check(`[${renderer}] a jump and an ease back before the next frame end at the camera of the ease, with moveend (#4327)`,
            back.every(r => r.zoom === 14 && r.view === 14 && r.ended && !r.moving), JSON.stringify(back));
    } catch (e) { check(`[${renderer}] a jump and an ease back: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// #548: a fast drag that starts on the compass and crosses the map ends at the same bearing as a slow one, with the
// mouse and with a finger and with either renderer: the drag adds up its own bearing. (It read getBearing() back at each
// move, and with the worker renderer that is the camera that the engine last reported, so a fast drag lost turns.)
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        await page.evaluate(async renderer => {
            // The camera that the engine draws: the worker reports it after each frame that it draws.
            const drawn = window.drawn = [], W = window.Worker;
            window.Worker = class extends W { constructor(...a) { super(...a); this.addEventListener('message', e => { if (e.data?.type === 'camera') drawn.push(e.data.bearing); }); } };
            const lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:600px;z-index:99'}));
            const host = window.fastHost = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer, controls: [navigation()], attribution: false});
            await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
            for (let i = 0; i < 50 && !el.querySelector('.map-jr-ctrl-compass'); i++) await new Promise(r => setTimeout(r, 100));
        }, renderer);
        const box = await page.evaluate(() => { const r = document.querySelector('.map-jr-ctrl-compass').getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; });
        const cdp = cdpTouch && await page.context().newCDPSession(page), ends = {}, steps = {}, letters = {};
        if (!cdpTouch) skip(`[${renderer}] a fast drag from the compass with the touch`, noCDP);
        const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
        for (const kind of cdpTouch ? ['mouse', 'touch'] : ['mouse']) for (const moves of [100, 25, 5]) {
            await page.evaluate(() => window.fastHost.moveTo({bearing: 0, duration: 0}));
            await page.waitForTimeout(200);
            await page.evaluate(() => {
                const f = window.seen = [], m = window.fastHost._map, needle = document.querySelector('.map-jr-ctrl-compass svg g');
                window.drawn.length = 0; window.recording = true;
                const tick = () => { f.push([m.getBearing(), -parseFloat(/rotate\((-?[\d.e-]+)deg\)\s*$/.exec(needle.style.transform)?.[1] ?? 'NaN')]); if (window.recording) requestAnimationFrame(tick); };
                requestAnimationFrame(tick);
            });
            if (kind === 'touch') await touch('touchStart', box.x, box.y); else { await page.mouse.move(box.x, box.y); await page.mouse.down(); }
            // 500 pixels to the left, downwards in a shallow arc, as a hand moves a mouse.
            // (With 5 moves, each move waits for a frame: 5 moves in one frame turn the map by 200 degrees between two
            // recorded frames, and a step over 180 degrees reads as a step back. Playwright's WebKit sends them in one frame, #779.
            // With 25 moves, a frame is awaited after every 10 moves: all 25 in one frame turn the map by 200 degrees; #3808.)
            for (let i = 1; i <= moves; i++) {
                const x = box.x - 500 * i / moves, y = box.y + 200 * (i / moves) ** 2;
                if (kind === 'touch') await touch('touchMove', x, y); else await page.mouse.move(x, y);
                if (moves === 5 || (moves === 25 && i % 10 === 0)) await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
            }
            if (kind === 'touch') await touch('touchEnd'); else await page.mouse.up();
            await page.waitForTimeout(400);
            ends[`${kind} ${moves}`] = Math.round(await page.evaluate(() => window.fastHost._map.getBearing()) * 10) / 10;
            letters[`${kind} ${moves}`] = await page.evaluate(() => document.querySelector('.map-jr-ctrl-compass text')?.textContent);
            // A step against the drag (a drag to the left turns the bearing up, modulo 360) in getBearing(), the needle or the
            // drawn camera.
            const r = await page.evaluate(() => { window.recording = false; return {seen: window.seen, drawn: window.drawn}; });
            const back = list => list.slice(1).filter((b, i) => ((b - list[i] + 540) % 360) - 180 < -0.01).length;
            steps[`${kind} ${moves}`] = [back(r.seen.map(f => f[0])), back(r.seen.map(f => f[1]).filter(b => !isNaN(b))), back(r.drawn)];
        }
        // (500 pixels to the left at 0.4 degrees: 200 degrees, which is -160.)
        check(`[${renderer}] a drag from the compass across the map ends at the same bearing at any speed (#548)`, Object.values(ends).every(b => Math.abs(b + 160) < 1), JSON.stringify(ends));
        // (-160 degrees is nearest to south.)
        check(`[${renderer}] after a drag from the compass, its letter follows the bearing (#548)`, Object.values(letters).every(l => l === 'S'), JSON.stringify(letters));
        check(`[${renderer}] a fast drag from the compass never turns back: not in getBearing(), in the needle or in the drawn map (#548)`, Object.values(steps).every(s => s.every(n => n === 0)), JSON.stringify(steps));
    } catch (e) { check(`[${renderer}] a fast drag from the compass: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// #557: a rotate drag (the right mouse button, or Ctrl with the left one) turns the map of the main API as it turns
// MapLibre GL JS (served at /ml/): the same way and by the same angle, at five heights of the map. (test/interact.mjs
// has the same drags for the compat entry, and two fingers.)
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/style.json`);
        const drags = async kind => {
            await page.evaluate(async ([kind, renderer]) => {
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
                const el = window.turnEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99'}));
                if (kind === 'ml') {
                    const ml = await import('/ml/maplibre-gl.mjs');
                    ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const m = window.turnMap = new ml.Map({container: el, style, center: [0, 0], zoom: 2, attributionControl: false});
                    await new Promise(r => m.once('load', r));
                } else {
                    const lib = await import('/dist/map-jr-gl.js');
                    const host = window.turnHost = lib.createMap(el, {style, renderer, initialView: {center: [0, 0], zoom: 2}, attribution: false});
                    await new Promise(r => host.state.subscribe(s => s.loaded, v => v && r()));
                    window.turnMap = host._map;
                }
            }, [kind, renderer]);
            const bearing = async () => { await page.waitForTimeout(250); return page.evaluate(() => { const m = window.turnMap, b = m.getBearing(); m.jumpTo({bearing: 0, pitch: 0}); return Math.round(b * 10) / 10; }); };
            // (Each drag holds still for 250 ms before it ends, so that the inertia of MapLibre GL JS adds no turn.)
            const out = [];
            for (const y of [40, 150, 200, 250, 360]) {
                await page.waitForTimeout(100);
                await page.mouse.move(250, y); await page.mouse.down({button: 'right'});
                for (let i = 1; i <= 10; i++) await page.mouse.move(250 + i * 10, y);
                await page.waitForTimeout(250); await page.mouse.up({button: 'right'});
                out.push(await bearing());
            }
            await page.keyboard.down('Control'); await page.mouse.move(250, 250); await page.mouse.down();
            for (let i = 1; i <= 10; i++) await page.mouse.move(250 + i * 10, 250);
            await page.waitForTimeout(250); await page.mouse.up(); await page.keyboard.up('Control');
            out.push(await bearing());
            await page.evaluate(() => { window.turnHost ? window.turnHost.destroy() : window.turnMap.remove(); window.turnEl.remove(); window.turnHost = window.turnMap = undefined; });
            return out;
        };
        const ml = await drags('ml'), main = await drags('main');
        check(`[${renderer}] a rotate drag with the right button, and with Ctrl and the left button, turns the map the same way and by the same angle as MapLibre GL JS (#557)`,
            ml.length === main.length && ml.every((b, i) => Math.abs(b) > 10 && Math.abs(b - main[i]) < 1.5), JSON.stringify({ml, main}));
    } catch (e) { check(`[${renderer}] the rotate drags of #557: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}

// The `querySource` example (examples/query.js and query.compat.js), on the harness page of the examples
// (examples/run.html; the site must be built), with the usual number of tile workers.
for (const code of ['core', 'compat']) {
    const page = await browser.newPage({viewport: {width: 1200, height: 800}});
    try {
        await page.goto(`${origin}/site/examples/run.html?id=query&form=${code}`);
        await page.waitForFunction(() => window.maps?.query, null, {timeout: 60000});
        await page.evaluate(async code => {
            document.getElementById('query').scrollIntoView({block: 'center'});
            const map = window.maps.query, wait = ms => new Promise(r => setTimeout(r, ms));
            for (let i = 0; i < 300 && !(code === 'core' ? map.state.get().idle : map.loaded()); i++) await wait(100);
            await wait(1000);
        }, code);
        // (The row is in the middle of the page and can be taller than the page: the clicks are in the part that shows.)
        const live = await page.locator('#query .live').boundingBox(), top = Math.max(live.y, 0);
        const answerBox = () => page.evaluate(() => { const b = [...document.querySelectorAll('#query .live > div')].find(d => d.style.pointerEvents === 'none'); return b && !b.hidden ? b.textContent : null; });

        // 1. Every click gets an answer: clicks one after another, some directly after a jump (the tiles are loading),
        // and one on the box that shows the answer before. LIMIT is generous: on the development machine (4 cores,
        // software WebGL, load average 4 to 7) the slowest of 228 clicks, a third of them directly after a jump, took 1.1 seconds.
        const LIMIT = 6000, times = [], late = [];
        for (let i = 0; i < 10; i++) {
            const jump = i >= 4 && i % 2 === 0, onBox = i === 3 || i === 9;
            await page.evaluate(([code, jump, i]) => {
                document.querySelector('#query .readout').textContent = '';
                const map = window.maps.query, view = {center: [-73.99 + i * 0.011, 40.7 + i * 0.007], zoom: 15.5};
                if (jump) { if (code === 'core') map.moveTo(view); else map.jumpTo(view); }
            }, [code, jump, i]);
            const at = onBox ? [live.x + 30, top + 22] : [live.x + 120 + i * 45, top + 150 + i * 35], start = Date.now();
            await page.mouse.click(at[0], at[1]);
            const answered = await page.waitForFunction(() => /features within 8 pixels/.test(document.querySelector('#query .readout').textContent), null, {timeout: LIMIT, polling: 20}).then(() => true, () => false);
            if (answered) times.push(Date.now() - start); else late.push(`${i}${jump ? ' (after a jump)' : ''}${onBox ? ' (on the box)' : ''}`);
        }
        check(`examples, query example (${code}): each of 10 clicks gets an answer within ${LIMIT / 1000} seconds, also after a jump and on the box of the answer`, !late.length && !!(await answerBox()), JSON.stringify({withoutAnswer: late, slowestMs: Math.max(...times)}));

        // 2. The answer to an earlier click arrives after the answer to a later click: the example shows the later click.
        await page.evaluate(() => {
            const map = window.maps.query, ask = map.querySource, wait = ms => new Promise(r => setTimeout(r, ms));
            window.asked = 0;
            // The first question gets a marked answer 2 seconds late. The questions after it are not changed.
            map.querySource = function (...a) { const answer = ask.apply(this, a); return window.asked++ ? answer : answer.then(async () => { await wait(2000); return [{sourceLayer: 'first-click', properties: {}}]; }); };
        });
        await page.mouse.click(live.x + 80, top + 300);
        await page.waitForFunction(() => window.asked === 1, null, {timeout: 10000});
        await page.mouse.click(live.x + live.width - 80, top + 300);
        await page.waitForFunction(() => window.asked === 2, null, {timeout: 10000});
        await page.waitForTimeout(3500); // (the late answer of the first click has arrived)
        const shown = await answerBox();
        check(`examples, query example (${code}): after two clicks, the answer of the last click is shown`, !!shown && !shown.includes('first-click'), JSON.stringify({shown: shown?.slice(0, 80)}));
    } catch (e) { check(`examples, query example (${code}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The examples hover, back and fit (#1119), in each form that the harness page runs: the line of text names the landing
// under the pointer; Back returns to the view before the click on a landing; the map starts with every landing in the
// view, and the button fits them again after a move.
for (const code of ['core', 'compat', 'svelte', 'element']) {
    const page = await browser.newPage({viewport: {width: 1000, height: 700}}), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // (A map of the compat entry has getZoom and project as in MapLibre GL JS; the other forms give a map of the main API.)
    const settled = id => page.waitForFunction(id => { const m = window.maps?.[id]; return m && (m.loaded ? m.loaded() && !m.isMoving() : m.state.get().idle && !m.state.get().moving); }, id, {timeout: 30000});
    const zoomOf = id => page.evaluate(id => { const m = window.maps[id]; return m.getZoom ? m.getZoom() : m.state.get().view.zoom; }, id);
    const screenOf = (id, lngLat) => page.evaluate(([id, lngLat]) => { const p = window.maps[id].project(lngLat), r = document.querySelector('.live').getBoundingClientRect(); return [r.x + p.x, r.y + p.y]; }, [id, lngLat]);
    const readout = () => page.evaluate(() => document.querySelector('.readout').textContent);
    const open = async id => { await page.goto(`${origin}/site/examples/run.html?id=${id}&form=${code}`); await settled(id); await page.waitForTimeout(300); };
    const whitehall = [-74.0131, 40.7013], landings = [whitehall, [-74.0067, 40.7034], [-74.0181, 40.7147], [-73.9946, 40.7036], [-74.0189, 40.6928], [-73.9785, 40.7116], [-73.9997, 40.6930]];
    const inside = landings => { const m = window.maps.fit, r = document.querySelector('.live').getBoundingClientRect(); return landings.every(l => { const p = m.project(l); return p.x >= 20 && p.y >= 20 && p.x <= r.width - 20 && p.y <= r.height - 20; }); };
    const allInside = () => page.evaluate(inside, landings);
    try {
        await open('hover');
        await page.mouse.move(...await screenOf('hover', whitehall));
        const named = await page.waitForFunction(() => document.querySelector('.readout').textContent === 'Whitehall Terminal', null, {timeout: 5000}).then(() => true, () => false);
        // The state `hover` of the landing, as a query of the layer reports it.
        const hoverOf = () => page.evaluate(async lngLat => { const m = window.maps.hover, found = await (m.queryRenderedFeatures ? m.queryRenderedFeatures(m.project(lngLat), {layers: ['landings']}) : m.queryFeatures(lngLat, {layers: ['landings']})); return found[0]?.state.hover ?? null; }, whitehall);
        const stateOver = await hoverOf();
        await page.mouse.move(5, 5);
        const left = await page.waitForFunction(() => /^Move the pointer/.test(document.querySelector('.readout').textContent), null, {timeout: 5000}).then(() => true, () => false);
        const stateAfter = await hoverOf();
        check(`examples, hover example (${code}): the landing under the pointer has the state hover and its name in the line of text, and neither after the pointer leaves it`,
            named && stateOver === true && left && !stateAfter, JSON.stringify({text: await readout(), stateOver, stateAfter}));

        await open('back');
        const before = await zoomOf('back');
        await page.mouse.click(...await screenOf('back', whitehall));
        await page.waitForFunction(() => /^Whitehall Terminal\./.test(document.querySelector('.readout').textContent), null, {timeout: 5000});
        await page.waitForTimeout(1200); await settled('back');
        const zoomedIn = await zoomOf('back');
        await page.click('.actions button');
        await page.waitForTimeout(1200); await settled('back');
        const after = await zoomOf('back');
        check(`examples, back example (${code}): a click on a landing zooms to it, and Back returns to the zoom before the click`, zoomedIn > 16.9 && Math.abs(after - before) < 0.01, JSON.stringify({before, zoomedIn, after}));

        await open('fit');
        const atStart = await allInside();
        await page.evaluate(() => { const m = window.maps.fit, to = {center: [-73.95, 40.75], zoom: 16}; if (m.jumpTo) m.jumpTo(to); else m.moveTo(to); });
        const moved = !(await allInside());
        await page.click('.actions button');
        // (A map of the main API keeps the state of the view before the fit until the engine reports the start of the
        // animation, and on the macOS runner that report came more than a second late: `settled` then passed at once on
        // the view of the jump (#4053). The check waits for the view that it measures, and then for the map to be still.)
        await page.waitForFunction(inside, landings, {timeout: 15000}).catch(() => {}); await settled('fit');
        check(`examples, fit example (${code}): the map starts with every landing in the view, and the button fits them again after a move`, atStart && moved && await allInside(), JSON.stringify({atStart, moved}));
    } catch (e) { check(`examples, hover, back and fit examples (${code}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    check(`examples, hover, back and fit examples (${code}): no error on the page`, !errors.length, errors.join(' | '));
    await page.close();
}
// The harness page (#1114) says which forms it runs when it is asked for a form that it does not run, and for an
// example that no file has.
{
    const page = await browser.newPage({viewport: {width: 1200, height: 800}});
    try {
        const errorOf = async query => { await page.goto(`${origin}/site/examples/run.html?${query}`); await page.waitForFunction(() => window.exampleError || window.maps, null, {timeout: 30000}); return page.evaluate(() => [window.exampleError, document.querySelector('.readout').textContent]); };
        const noForm = await errorOf('id=query&form=nuxt'), noId = await errorOf('id=nothing&form=core');
        check('examples, harness page: a form that does not run and an unknown example each give a message on the page and in window.exampleError (#1114)',
            /^\[map-jr-gl\] examples: the form "nuxt" does not run here\. Use one of: core, compat, svelte, element, vue, react\.$/.test(noForm[0]) && noForm[1] === noForm[0] && /^\[map-jr-gl\] examples: no example has the id "nothing"/.test(noId[0]) && noId[1] === noId[0], JSON.stringify({noForm: noForm[0], noId: noId[0]}));
    } catch (e) { check('examples, harness page (#1114): the test run was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The slider of the example trim-route works in each framework form on the harness page (#4413). The harness moves the
// controls of a form into `.actions`, and a React form listens for events at its root element, so a control that left
// that element did nothing. Moving the slider must change the stop of the step of the line gradient.
for (const form of ['react', 'vue', 'svelte', 'element']) {
    const page = await browser.newPage({viewport: {width: 1200, height: 800}});
    try {
        await page.goto(`${origin}/site/examples/run.html?id=trim-route&form=${form}`);
        await page.waitForFunction(() => window.exampleError || window.maps?.['trim-route']?.state.get().idle, null, {timeout: 40000});
        const stop = () => page.evaluate(() => window.maps['trim-route'].description.layers[0].paint['line-gradient'][3]);
        const before = await stop();
        await page.locator('.actions input').fill('0.3');
        await page.waitForFunction(() => window.maps['trim-route'].description.layers[0].paint['line-gradient'][3] === 0.3, null, {timeout: 5000}).catch(() => {});
        await page.locator('.actions input').fill('0.6');
        await page.waitForFunction(() => window.maps['trim-route'].description.layers[0].paint['line-gradient'][3] === 0.6, null, {timeout: 5000}).catch(() => {});
        check(`examples, harness page: the slider of trim-route in the ${form} form changes the map (#4413)`, before === 1 && await stop() === 0.6, `stop ${before} then ${await stop()}`);
    } catch (e) { check(`examples, harness page (#4413): the test run of the ${form} form was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The Svelte and <map-jr> forms of each example run on the harness page and reach idle, with their line of text in
// .readout and their buttons in .actions (#1115).
for (const form of ['svelte', 'element']) {
    const page = await browser.newPage({viewport: {width: 1000, height: 700}}), results = [];
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
        for (const id of ['basic', 'reactive', 'markers', 'draggable', 'images', 'terrain', 'globe', 'query', 'hover', 'fit', 'back', 'pmtiles', 'styles']) {
            await page.goto(`${origin}/site/examples/run.html?id=${id}&form=${form}`);
            const idle = await page.waitForFunction(id => window.exampleError || window.maps?.[id]?.state.get().idle, id, {timeout: 30000}).then(() => true, () => false);
            const [error, buttons, inStage] = await page.evaluate(() => [window.exampleError, document.querySelectorAll('.actions button').length, !!document.querySelector('.live canvas')]);
            results.push(`${id}:${idle && !error && inStage ? 'ok' : 'no'}${buttons ? `/${buttons}` : ''}`);
        }
    } catch (e) { results.push(String(e.message).split('\n')[0]); }
    check(`examples, harness page: the ${form} form of each example runs in the stage and reaches idle (#1115)`,
        results.join(' ') === 'basic:ok reactive:ok/2 markers:ok draggable:ok images:ok terrain:ok/2 globe:ok query:ok hover:ok fit:ok/1 back:ok/1 pmtiles:ok styles:ok' && !errors.length, `${results.join(' ')} ${errors.join(' | ')}`);
    await page.close();
}
// The Vue and React forms of each example run on the harness page (#720) and draw what the plain form draws: the
// image of the map, at idle, differs from the image of the `.js` form by at most 1% of its pixels. (A Nuxt form needs a
// Nuxt app, so it is checked by test/examples.mjs only.) `markers` is not compared with it, because it places its
// markers at random, and `animation` is not, because its dot, the camera that follows it and the halo move with time.
{
    const looks = {markers: Infinity, animation: Infinity};
    // (`route-profile` makes no map: it draws the profile of a route that queryElevation reads with no map, #4435. Its
    // forms are compiled by test/examples.mjs, and the query by test/unit/standalone-query.test.ts.)
    const noMap = new Set(['route-profile']);
    const ids = readdirSync(new URL('../examples/', import.meta.url)).filter(f => /^[\w-]+\.vue$/.test(f) && !f.endsWith('.nuxt.vue')).map(f => f.slice(0, -4)).filter(id => !noMap.has(id)).sort();
    const missing = ids.filter(id => !existsSync(new URL(`../examples/${id}.jsx`, import.meta.url)) || !existsSync(new URL(`../examples/${id}.js`, import.meta.url)));
    const shot = async (id, form) => {
        const page = await browser.newPage({viewport: {width: 800, height: 600}}), errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
            await page.goto(`${origin}/site/examples/run.html?id=${id}&form=${form}`);
            const idle = await page.waitForFunction(id => window.exampleError || window.maps?.[id]?.state.get().idle, id, {timeout: 40000}).then(() => true, () => false);
            await page.waitForTimeout(800); // (the controls and the labels settle after idle)
            const error = await page.evaluate(() => window.exampleError);
            return {error: error ?? (idle ? errors[0] : 'no idle map'), png: idle && !error ? PNG.sync.read(await page.locator('.live').screenshot()) : null};
        } finally { await page.close(); }
    };
    check('examples, harness page: every example has a Vue form and a React form', ids.length >= 19 && !missing.length, `${ids.length} examples; missing: ${missing.join() || 'none'}`);
    // (One check for each example, so that the time limit of the suite counts for one example at a time.)
    for (const id of ids) {
        const results = [];
        try {
            const plain = await shot(id, 'core');
            for (const form of ['vue', 'react']) {
                const other = await shot(id, form);
                let result = `${form}: `;
                if (other.error || !other.png) result += `error ${other.error}`;
                else if (looks[id] === Infinity) result += 'ok';
                else if (!plain.png || plain.png.width !== other.png.width || plain.png.height !== other.png.height) result += `the plain form gave ${plain.error ?? 'another size'}`;
                else {
                    const percent = pixelmatch(plain.png.data, other.png.data, null, plain.png.width, plain.png.height, {threshold: 0.1}) / (plain.png.width * plain.png.height) * 100;
                    result += percent <= (looks[id] ?? 1) ? 'ok' : `${percent.toFixed(2)}% of the pixels differ from the plain form`;
                }
                results.push(result);
            }
        } catch (e) { results.push(String(e.message).split('\n')[0]); }
        check(`examples, harness page (#720): the Vue and React forms of "${id}" run, reach idle and draw the image of the plain form`, results.length === 2 && results.every(r => r.endsWith(': ok')), results.join(' | '));
    }
}
// Tiles before they are in view (#361). (1) The tiles of the destination of an `easeTo` and of a `flyTo` are requested
// when it starts. The movement goes 0.3 degrees east at zoom 13 in 5 s: for the first 1500 ms
// the view is still near the start, so a request for a tile next to the destination is a request made early.
// (2) A newer movement does not cancel the early requests that are on their way (tile answers are 1.5 s late here).
// (3) A drag requests no tiles beyond the leading edge of the view.
const from = [-74.0065, 40.7085], east = from[0] + 0.3;
const tileOf = (lng, z) => Math.floor((lng + 180) / 360 * 2 ** z);
const prefetchPage = async (late = 0) => {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const asked = [], failed = [];
    await page.goto(`${origin}/bench`);
    await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, async route => { asked.push(new URL(route.request().url()).pathname.split('/').slice(-3).map(v => parseInt(v))); if (late) await new Promise(r => setTimeout(r, late)); route.continue().catch(() => {}); });
    page.on('requestfailed', r => { if (/\/tiles\//.test(r.url())) failed.push(r.url()); });
    await page.evaluate(async from => {
        const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
        window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false});
        await new Promise(r => { if (window.host.state.get().idle) r(); else window.host.state.subscribe(s => s.idle, idle => idle && r()); });
        await new Promise(r => setTimeout(r, 500));
    }, from);
    return {page, asked, failed};
};
for (const method of ['easeTo', 'flyTo']) {
    let page;
    try {
        const p = await prefetchPage(); page = p.page;
        const before = p.asked.length;
        await page.evaluate(([method, east, lat]) => window.host._map[method]({center: [east, lat], duration: 5000}), [method, east, from[1]]);
        // (Only tiles of the level of the view: a flyTo zooms out, and its coarser tiles cover the destination early.)
        const zView = Math.max(...p.asked.slice(0, before).map(t => t[0]));
        const earlyOf = () => p.asked.slice(before).filter(([z, x]) => z === zView && Math.abs(x - tileOf(east, z)) <= 1);
        // Wait for the first early request instead of a fixed time (#790). Up to 1500 ms, the view is still more
        // than 5 tiles away from the destination, so a request for it cannot come from the view itself.
        const start = Date.now();
        while (!earlyOf().length && Date.now() - start < 1500) await page.waitForTimeout(25);
        const early = earlyOf();
        check(`prefetch: the tiles at the destination of ${method} are requested at its start`, early.length > 0, JSON.stringify({early: early.length, after: p.asked.length - before, ms: Date.now() - start}));
    } catch (e) { check(`prefetch, ${method}: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page?.close();
}
{
    let page;
    try {
        const p = await prefetchPage(1500); page = p.page;
        const before = p.asked.length;
        await page.evaluate(([east, lat]) => window.host._map.easeTo({center: [east, lat], duration: 5000}), [east, from[1]]);
        // Wait for the first early request instead of a fixed time (#790), as the check above does.
        const earlyOf = () => p.asked.slice(before).filter(([z, x]) => Math.abs(x - tileOf(east, z)) <= 1).map(t => '/' + t.join('/') + '.pbf');
        for (const start = Date.now(); !earlyOf().length && Date.now() - start < 1500; ) await page.waitForTimeout(25);
        const early = earlyOf();
        await page.evaluate(([lng, lat]) => window.host._map.easeTo({center: [lng, lat], duration: 5000}), [from[0] - 0.3, from[1]]);
        await page.waitForTimeout(2500);
        const cancelled = p.failed.filter(u => early.some(e => u.endsWith(e)));
        check('prefetch: a newer movement lets the early requests of an older one finish', early.length > 0 && cancelled.length === 0, JSON.stringify({early: early.length, cancelled: cancelled.length}));
    } catch (e) { check('prefetch: the test of a newer movement was completed', false, String(e.message).split('\n')[0]); }
    await page?.close();
}
{
    let page;
    try {
        const p = await prefetchPage(); page = p.page;
        await page.mouse.move(600, 300); await page.mouse.down();
        for (let i = 1; i <= 15; i++) { await page.mouse.move(600 - i * 20, 300); await page.waitForTimeout(40); }
        // (The button stays down: a release would start the inertia.)
        const edge = await page.evaluate(() => window.host._map.getBounds().getEast());
        const z = Math.max(...p.asked.map(t => t[0]));
        const ahead = p.asked.filter(([tz, x]) => tz === z && x * 360 / 2 ** z - 180 > edge);
        await page.mouse.up();
        check('prefetch: a drag requests no tiles beyond the leading edge', ahead.length === 0, JSON.stringify({ahead: ahead.length, z}));
    } catch (e) { check(`prefetch: the drag test was completed`, false, String(e.message).split('\n')[0]); }
    await page?.close();
}
// The coarse tiles of the path of a flight (#3936). `moveTo` with `fly` from zoom 13 to 0.3 degrees east in 20 s, whose
// top is set by `minZoom`. The view stays above zoom 12 in the first 500 ms, so its own tiles and their overview are of
// zoom 9 and more there. (1) With `minZoom` 7 the flight zooms out by 6 levels: tiles of zoom 7 and less are requested
// at its start, at most 20. (2) With `minZoom` 9.5 it zooms out by 3.5 levels: nothing of zoom 8 and less is requested.
// (3) `preload` of `moveTo` holds a flight until the coarse tiles (held back here) have arrived, (4) at most that long, and
// (5) a newer `moveTo` ends the wait. (6) `preload: true` waits up to 1000 ms (#4114).
const flightPage = async (late = 0) => {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const asked = [], released = [];
    await page.goto(`${origin}/bench`);
    await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, async route => {
        const t = new URL(route.request().url()).pathname.split('/').slice(-3).map(v => parseInt(v));
        asked.push([...t, Date.now()]);
        if (late && t[0] <= 7) { const at = Date.now(); await new Promise(r => setTimeout(r, late)); released.push([at, Date.now()]); }
        route.continue().catch(() => {});
    });
    await page.evaluate(async from => {
        const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
        window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false});
        await new Promise(r => { if (window.host.state.get().idle) r(); else window.host.state.subscribe(s => s.idle, idle => idle && r()); });
        await new Promise(r => setTimeout(r, 500));
        // (The time at which the center first leaves the start, as Date.now() of the test.)
        window.moved = 0;
        window.host.state.subscribe(s => s.view.center, c => { if (!window.moved && Math.abs(c[0] - from[0]) > 1e-6) window.moved = Date.now(); });
    }, from);
    return {page, asked, released};
};
for (const [minZoom, path] of [[7, true], [9.5, false]]) {
    let page;
    try {
        const p = await flightPage(); page = p.page;
        const before = p.asked.length;
        await page.evaluate(([east, lat, minZoom]) => window.host.moveTo({center: [east, lat], zoom: 13, duration: 20000, fly: {minZoom}}), [east, from[1], minZoom]);
        await page.waitForTimeout(500);
        const zoom = await page.evaluate(() => window.host.state.get().view.zoom);
        const coarse = p.asked.slice(before).filter(([z]) => z <= (path ? 7 : 8));
        await page.evaluate(() => window.host.moveTo({zoom: 13}));
        check(path ? 'flight path: a flight that zooms out by 6 levels requests at most 20 coarse tiles of its path at its start (#3936)' : 'flight path: a flight that zooms out by 3.5 levels requests no coarse tiles of its path (#3936)',
            zoom > 12 && (path ? coarse.length > 0 && coarse.length <= 20 : coarse.length === 0), JSON.stringify({zoom, coarse: coarse.length}));
    } catch (e) { check(`flight path (minZoom ${minZoom}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page?.close();
}
for (const how of ['waits', 'bounded', 'replaced', 'true']) {
    let page;
    try {
        const p = await flightPage(how === 'waits' ? 1000 : 4000); page = p.page;
        const before = p.asked.length, t0 = Date.now();
        await page.evaluate(([east, lat, preload]) => window.host.moveTo({center: [east, lat], zoom: 13, duration: 3000, fly: {minZoom: 7}, preload}), [east, from[1], how === 'bounded' ? 400 : how === 'true' ? true : 10000]);
        if (how === 'replaced') {
            await page.waitForTimeout(300);
            await page.evaluate(lng => window.host.moveTo({center: [lng, 40.7], zoom: 12}), from[0]);
        }
        const coarse = () => p.asked.slice(before).filter(([z]) => z <= 7).length;
        // (Until the camera moves, or until the coarse tiles have been let through and a flight after them could have ended.)
        for (let i = 0; i < 400 && !(await page.evaluate(() => window.moved)) && !(coarse() && p.released.length >= coarse() && Date.now() - Math.max(...p.released.map(r => r[1])) > 4000); i++) await page.waitForTimeout(50);
        const moved = await page.evaluate(() => window.moved), view = await page.evaluate(() => window.host.state.get().view);
        // (`last`: the last of the tiles requested before the camera moved, which are those of the path.)
        const first = Math.min(...p.released.map(r => r[1])), last = Math.max(...p.released.filter(r => !moved || r[0] < moved).map(r => r[1]));
        const r = {coarse: coarse(), released: p.released.length, moved: moved && moved - t0, first: first - t0, last: last - t0, view: [+view.center[0].toFixed(4), view.zoom]};
        if (how === 'waits') check('flight path: preload of moveTo holds the camera until the coarse tiles of the path have arrived (#3936)', r.coarse > 0 && r.released > 0 && moved >= last, JSON.stringify(r));
        if (how === 'bounded') check('flight path: preload of moveTo holds the camera at most that long (#3936)', r.coarse > 0 && r.moved >= 300 && (!p.released.length || moved < first), JSON.stringify(r));
        if (how === 'true') check('flight path: preload true of moveTo holds the camera for 1000 ms when the coarse tiles of the path do not arrive (#4114)', r.coarse > 0 && r.moved >= 900 && (!p.released.length || moved < first), JSON.stringify(r));
        if (how === 'replaced') check('flight path: a newer moveTo ends the wait of preload, and the flight does not start (#3936)', r.coarse > 0 && !moved && r.view[0] === +from[0].toFixed(4) && r.view[1] === 12, JSON.stringify(r));
    } catch (e) { check(`flight path, ${how}: the test run was completed`, false, String(e.message).split('\n')[0]); }
    await page?.close();
}
// `preload` of the main API (#4114), in both renderers: the method `preload` and the option `preload` of a move. Each tile
// answers `p.late` ms late, and `Infinity` holds it until `p.open()`. (1) After `preload` of a view has resolved `true`, a
// jump there requests no tile before `idle`. (2) A newer `preload` resolves the older one `false`. (3) A movement by `moveTo`
// resolves a `preload` whose tiles are on their way `false`. (4) A jump and (5) an ease with `preload` start when the tiles of
// their end view have arrived, and a jump requests no tile after it. (6) `preload: true` waits 1000 ms for tiles that do not
// arrive. A move with `preload` during (7) an ease or (8) a drag starts at once. (9) `preload` requests the tiles of `raster`
// and `raster-dem` sources too.
const preloadPage = async (renderer, raster = false) => {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    const p = {page, late: 600, asked: [], released: [], gates: [], open() { for (const g of p.gates.splice(0)) g(); }};
    await page.goto(`${origin}/bench`);
    const hold = async () => { await new Promise(r => { if (p.late === Infinity) p.gates.push(r); else setTimeout(r, p.late); }); p.released.push(Date.now()); };
    await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, async route => { p.asked.push(['pbf', Date.now()]); await hold(); route.continue().catch(() => {}); });
    await page.route(/\/t4114\/[rd]\//, async route => { p.asked.push([new URL(route.request().url()).pathname.split('/')[2], Date.now()]); await hold(); route.fulfill({contentType: 'image/png', body: solidPNG(256, [128, 0, 0])}).catch(() => {}); });
    await page.evaluate(async ([from, renderer, raster]) => {
        const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
        if (raster) {
            Object.assign(style.sources, {r: {type: 'raster', tiles: [location.origin + '/t4114/r/{z}/{x}/{y}.png'], tileSize: 256}, d: {type: 'raster-dem', tiles: [location.origin + '/t4114/d/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}});
            style.layers.push({id: 'r', type: 'raster', source: 'r', paint: {'raster-opacity': 0.3}}, {id: 'h', type: 'hillshade', source: 'd'});
        }
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
        window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer, attribution: false});
        window.idle = () => new Promise(r => { const s = window.host.state; if (s.get().idle) r(); else { const off = s.subscribe(x => x.idle, idle => idle && (off(), r())); } });
        await window.idle();
        // (Idle at the view `t`: the state has the view of the jump and `idle` after it.)
        window.there = t => new Promise(r => { const ok = x => Math.abs(x.view.center[0] - t.center[0]) < 1e-6 && x.idle, s = window.host.state; if (ok(s.get())) r(); else { const off = s.subscribe(ok, v => v && (off(), r())); } });
        // (`moved`: the time, as Date.now() of the test, at which the center first leaves where it was at `watch`; `arrived`, at which it reaches `lng`.)
        window.watch = lng => { const s = window.host.state, at = s.get().view.center[0]; window.moved = window.arrived = 0; window.off?.(); window.off = s.subscribe(x => x.view.center[0], c => { if (!window.moved && Math.abs(c - at) > 1e-6) window.moved = Date.now(); if (!window.arrived && Math.abs(c - lng) < 1e-6) window.arrived = Date.now(); }); };
    }, [from, renderer, raster]);
    return p;
};
const poll4114 = async (page, what, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end && !(await page.evaluate(what)); ) await page.waitForTimeout(25); return page.evaluate(what); };
for (const renderer of ['main', 'worker']) {
    let p;
    try {
        p = await preloadPage(renderer); const {page, asked} = p;
        const target = {center: [from[0] + 1, from[1]], zoom: 13};
        const got = await page.evaluate(t => window.host.preload(t, {timeout: 20000}), target);
        const before = asked.length;
        await page.evaluate(async t => { window.host.moveTo(t); await window.there(t); }, target);
        check(`preload (${renderer}): after preload resolves, a jump to its view requests no tile (#4114)`, got === true && before > 0 && asked.length === before, JSON.stringify({got, preloaded: before, after: asked.length - before}));
        const [older, newer] = await page.evaluate(([a, b]) => Promise.all([window.host.preload(a), window.host.preload(b)]), [{center: [from[0] + 2, from[1]], zoom: 13}, {center: [from[0] + 3, from[1]], zoom: 13}]);
        check(`preload (${renderer}): a newer preload resolves the older one false (#4114)`, older === false && newer === true, JSON.stringify({older, newer}));
        const moved = await page.evaluate(([a, b]) => { const p = window.host.preload(a); window.host.moveTo(b); return p; }, [{center: [from[0] + 4, from[1]], zoom: 13}, {center: from, zoom: 12}]);
        check(`preload (${renderer}): a moveTo before the tiles arrive resolves preload false (#4114)`, moved === false, JSON.stringify({moved}));
        await page.evaluate(t => window.there(t), {center: from});
        // (4, 5) The camera moves after the last tile requested before it moved has arrived; a jump requests nothing after it.
        for (const [lng, duration] of [[from[0] + 5, 0], [from[0] + 6, 300]]) {
            const t = {center: [lng, from[1]], zoom: 13, duration, preload: 10000};
            await page.evaluate(t => window.watch(t.center[0]), t);
            const t0 = Date.now(), n0 = asked.length, r0 = p.released.length;
            await page.evaluate(t => window.host.moveTo(t), t);
            const at = await poll4114(page, () => window.moved);
            await page.evaluate(t => window.there(t), t);
            const ahead = asked.slice(n0).filter(a => !at || a[1] < at).length, released = p.released.slice(r0, r0 + ahead), after = asked.slice(n0).filter(a => at && a[1] >= at).length;
            const r = {moved: at && at - t0, ahead, lastArrived: Math.max(0, ...released) - t0, after};
            check(`preload (${renderer}): ${duration ? 'an ease' : 'a jump'} with preload starts when the tiles of its end view have arrived${duration ? '' : ', and requests no tile after it'} (#4114)`, at > 0 && ahead > 0 && at >= Math.max(...released) && (duration || !after), JSON.stringify(r));
        }
        // (6) preload: true waits 1000 ms for tiles that do not arrive.
        p.late = Infinity;
        {
            const t = {center: [from[0] + 7, from[1]], zoom: 13, preload: true}, r0 = p.released.length;
            await page.evaluate(t => window.watch(t.center[0]), t);
            const t0 = Date.now();
            await page.evaluate(t => window.host.moveTo(t), t);
            const at = await poll4114(page, () => window.arrived);
            const r = {arrived: at && at - t0, released: p.released.length - r0};
            check(`preload (${renderer}): preload true of moveTo waits 1000 ms when the tiles do not arrive (#4114)`, at - t0 >= 900 && !r.released, JSON.stringify(r));
        }
        // (6b) A value that is not true, false or a number does not wait, as its warning says.
        {
            const t = {center: [from[0] + 11, from[1]], zoom: 13, preload: '10000'}, r0 = p.released.length;
            await page.evaluate(t => window.watch(t.center[0]), t);
            const t0 = Date.now();
            await page.evaluate(t => window.host.moveTo(t), t);
            const at = await poll4114(page, () => window.arrived, 5000);
            check(`preload (${renderer}): a string value of preload does not wait (#4114)`, at > 0 && at - t0 < 800 && !(p.released.length - r0), JSON.stringify({arrived: at && at - t0}));
        }
        // (7, 8) A move that ends a running ease, or that comes during a drag, does not wait.
        for (const during of ['ease', 'drag']) {
            const t = {center: [from[0] + (during === 'ease' ? 9 : 10), from[1]], zoom: 13, preload: 10000}, r0 = p.released.length;
            if (during === 'ease') await page.evaluate(lng => window.host.moveTo({center: [lng, 40.7], zoom: 13, duration: 4000}), from[0] + 8);
            else { await page.mouse.move(600, 300); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(600 - i * 20, 300); await page.waitForTimeout(30); } }
            await page.waitForTimeout(300);
            await page.evaluate(t => window.watch(t.center[0]), t);
            const t0 = Date.now();
            await page.evaluate(t => window.host.moveTo(t), t);
            const at = await poll4114(page, () => window.arrived, 5000);
            if (during === 'drag') await page.mouse.up();
            const r = {arrived: at && at - t0, released: p.released.length - r0};
            check(`preload (${renderer}): a moveTo with preload during ${during === 'ease' ? 'an ease' : 'a drag'} starts at once (#4114)`, at > 0 && !r.released, JSON.stringify(r));
        }
    } catch (e) { check(`preload (${renderer}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    p?.open();
    await p?.page.close();
}
// (9) Raster and elevation tiles. (An elevation tile is decoded with OffscreenCanvas in a worker; the check counts requests only.)
for (const renderer of ['main', 'worker']) {
    let p;
    try {
        p = await preloadPage(renderer, true); p.late = 300; const {page, asked} = p;
        const target = {center: [from[0] + 1, from[1]], zoom: 13};
        await page.evaluate(t => window.host.preload(t, {timeout: 5000}), target);
        const kinds = k => asked.filter(a => a[0] === k).length, before = {r: kinds('r'), d: kinds('d')};
        await page.evaluate(t => window.host.moveTo(t), target);
        await page.waitForTimeout(1500);
        const after = {r: kinds('r') - before.r, d: kinds('d') - before.d};
        check(`preload (${renderer}): preload requests the tiles of raster and raster-dem sources, and a jump to its view requests none of them (#4114)`, before.r > 0 && before.d > 0 && !after.r && !after.d, JSON.stringify({before, after}));
    } catch (e) { check(`preload, raster (${renderer}): the test run was completed`, false, String(e.message).split('\n')[0]); }
    p?.open();
    await p?.page.close();
}
// A flight requests only the tiles that the view still draws when they arrive (#3937). Each tile answers 600 ms late, and
// `moveTo` with `fly` goes 1 degree east at zoom 13 in 3 s. Before the fix, the flight requested the tiles of each view
// that it passed and canceled 40 of 51.
{
    let page;
    try {
        const p = await prefetchPage(600); page = p.page;
        const before = p.asked.length, failedBefore = p.failed.length;
        await page.evaluate(([east, lat]) => new Promise(r => {
            window.host.moveTo({center: [east, lat], zoom: 13, duration: 3000, fly: {}});
            // (Idle comes after the flight, when the tiles of its end have arrived.)
            setTimeout(() => window.host.state.subscribe(s => s.idle, idle => idle && r()), 100);
        }), [from[0] + 1, from[1]]);
        const r = {requested: p.asked.length - before, canceled: p.failed.length - failedBefore};
        check('flight: a flight cancels less than half of the tiles that it requests (#3937)', r.requested > 0 && r.canceled * 2 < r.requested, JSON.stringify(r));
    } catch (e) { check('flight: the test of the canceled tiles was completed', false, String(e.message).split('\n')[0]); }
    await page?.close();
}
// A layer that takes over the features of another source at a zoom (#3098): `a` draws the water below zoom 13 (its
// filter), and `b`, whose source and layer start at zoom 13 and whose tiles come 400 ms late, draws it from there. On a
// zoom from 12.5 across 13, by `easeTo` and by the wheel, the pixel of the Upper Bay at the center never shows the white
// background: `a` keeps its tiles of zoom 12 drawn there until `b` has its tiles.
for (const how of ['easeTo', 'wheel']) {
    let page;
    try {
        page = await browser.newPage({viewport: {width: 600, height: 400}});
        await page.goto(`${origin}/bench`);
        await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf\?b$/, async route => { await new Promise(r => setTimeout(r, 400)); route.continue().catch(() => {}); });
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), base = await (await fetch('/style.json')).json(), url = base.sources.omt.tiles?.[0];
            const water = {type: 'fill', 'source-layer': 'water', paint: {'fill-color': '#0000ff', 'fill-antialias': false}};
            const style = {version: 8, sources: {a: {type: 'vector', tiles: [url], maxzoom: 14}, b: {type: 'vector', tiles: [url + '?b'], minzoom: 13, maxzoom: 14}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {...water, id: 'a', source: 'a', filter: ['<', ['zoom'], 13]}, {...water, id: 'b', source: 'b', minzoom: 13}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.host = lib.createMap(el, {style, initialView: {center: [-74.04, 40.67], zoom: 12.5}, renderer: 'main', attribution: false});
            await new Promise(r => { if (window.host.state.get().idle) r(); else window.host.state.subscribe(s => s.idle, idle => idle && r()); });
        });
        const pixel = async () => { const png = await page.screenshot({clip: {x: 298, y: 198, width: 4, height: 4}}); return page.evaluate(async b64 => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(4, 4) : Object.assign(document.createElement('canvas'), {width: 4, height: 4})).getContext('2d'); c.drawImage(bm, 0, 0); return [...c.getImageData(1, 1, 1, 1).data.slice(0, 3)].join(','); }, png.toString('base64')); };
        const first = await pixel();
        const seen = [], sample = async () => seen.push(`${(await page.evaluate(() => window.host._map.getZoom())).toFixed(2)}:${await pixel()}`);
        if (how === 'easeTo') {
            await page.evaluate(() => window.host._map.easeTo({zoom: 13.5, duration: 3000, easing: t => t}));
            for (const start = Date.now(); Date.now() - start < 4000; ) await sample();
        } else {
            await page.mouse.move(300, 200);
            for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -50); await sample(); }
            for (const start = Date.now(); Date.now() - start < 1500; ) await sample();
        }
        const white = seen.filter(s => s.endsWith('255,255,255')), last = parseFloat(seen.at(-1));
        check(`a layer that takes over at a zoom: the background never shows on a zoom across it by ${how} (#3098)`, first === '0,0,255' && seen.length > 5 && last > 13 && !white.length, JSON.stringify({first, samples: seen.length, last, white: white.slice(0, 5)}));
    } catch (e) { check(`the test of a handover between two sources by ${how} was completed (#3098)`, false, String(e.message).split('\n')[0]); }
    await page?.close();
}
// A tile whose request fails is requested again while the view needs it (#360). The first request of each tile of
// the view fails here as a lost connection does; each of these tiles must be requested a second time, and the map
// must then be idle.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const seen = new Map();
        await page.goto(`${origin}/bench`);
        await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, route => {
            const k = new URL(route.request().url()).pathname, n = (seen.get(k) ?? 0) + 1;
            seen.set(k, n);
            return n === 1 ? route.abort('connectionreset') : route.continue().catch(() => {});
        });
        await page.evaluate(async from => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false});
            await new Promise(r => setTimeout(r, 6000));
        }, from);
        const once = [...seen].filter(([, n]) => n < 2).map(([k]) => k), idle = await page.evaluate(() => window.host.state.get().idle);
        check('a tile whose request failed is requested again, and the map becomes idle', seen.size > 0 && once.length === 0 && idle, JSON.stringify({tiles: seen.size, once: once.slice(0, 4), idle}));
    } catch (e) { check('the test of failed tile requests was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// Only a network error and an HTTP status 5xx are worth another request (#652): the tile at the center answers with
// each status for 6 s, which is longer than the three retries take (3.5 s). A 404 and a 403 are requested once, a 503
// four times.
for (const status of [404, 403, 503]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const z = 13, x = tileOf(from[0], z), y = Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + from[1] * Math.PI / 360)) / Math.PI) / 2 * 2 ** z);
        const bad = `/${z}/${x}/${y}.pbf`;
        let count = 0;
        await page.goto(`${origin}/bench`);
        await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, route => {
            if (!new URL(route.request().url()).pathname.endsWith(bad)) return route.continue().catch(() => {});
            count++;
            return route.fulfill({status, body: 'no'});
        });
        await page.evaluate(async from => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false, onError: () => {}});
            await new Promise(r => setTimeout(r, 6000));
        }, from);
        const expected = status >= 500 ? 4 : 1;
        check(`a tile that answers HTTP ${status} is requested ${expected === 1 ? 'once' : `${expected} times`}`, count === expected, `${count} requests`);
    } catch (e) { check(`the test of a tile that answers HTTP ${status} was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A raster tile that fails gives one error with the prefix and the name of its source (#2099): one source answers 500,
// the other answers 200 with bytes that are not an image. A tile that cannot be decoded would fail again, so it is
// requested once in 6 s, as in MapLibre GL JS; a 500 is requested again (0.5 s, 1 s, 2 s).
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const seen = {five: new Map(), png: new Map()};
        await page.goto(`${origin}/bench`);
        await page.route(/\/raster-2099\/(five|png)\//, route => {
            const u = new URL(route.request().url()), kind = u.pathname.split('/')[2];
            seen[kind].set(u.pathname, (seen[kind].get(u.pathname) ?? 0) + 1);
            return kind === 'five' ? route.fulfill({status: 500, body: 'down'}) : route.fulfill({status: 200, contentType: 'image/png', body: 'not a png'});
        });
        const errors = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), errors = [], tiles = kind => ({type: 'raster', tiles: [`${location.origin}/raster-2099/${kind}/{z}/{x}/{y}.png`], tileSize: 256});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = lib.createMap(el, {style: {version: 8, sources: {five: tiles('five'), png: tiles('png')}, layers: [{id: 'a', type: 'raster', source: 'five'}, {id: 'b', type: 'raster', source: 'png'}]},
                view: {center: [0, 0], zoom: 2}, attribution: false, onError: (e, info) => errors.push({source: info.sourceId, message: e.message, code: e.code})});
            await new Promise(r => setTimeout(r, 6000));
            m.destroy();
            return errors;
        });
        const of = s => errors.filter(e => e.source === s), most = map => Math.max(...map.values());
        // (The production build prints the codes, their links and the values, #2148.)
        const named = s => of(s).every(e => e.message.startsWith(`[map-jr-gl] E2106 https://map-jr.org/e/2106 source="${s}" E1163 https://map-jr.org/e/1163 what="tile" url="http`));
        check('a raster tile that answers HTTP 500 gives one error for each tile, with the prefix and the source (#2099)',
            seen.five.size > 0 && of('five').length === seen.five.size && named('five') && of('five').every(e => e.message.includes('.png" reason="HTTP 500"')), JSON.stringify({tiles: seen.five.size, errors: of('five').slice(0, 2)}));
        check('a raster tile that cannot be decoded gives one error for each tile, with the prefix and the source, and is requested once (#2099)',
            seen.png.size > 0 && of('png').length === seen.png.size && named('png') && most(seen.png) === 1, JSON.stringify({tiles: seen.png.size, most: seen.png.size && most(seen.png), errors: of('png').slice(0, 2)}));
        check('the error of a tile that fails carries its code in the field code, in the event and in onError (#2148)',
            of('five').length > 0 && errors.every(e => e.code === 'E2106'), JSON.stringify(errors.slice(0, 2)));
    } catch (e) { check('the test of raster tiles that fail was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A raster-dem tile that cannot be decoded is final, as in MapLibre GL JS 6.17 (#2109): it is requested once in 6 s,
// gives one error with the prefix and the source, and the map reaches idle without it.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const seen = new Map();
        await page.goto(`${origin}/bench`);
        await page.route(/\/dem-2109\//, route => {
            const u = new URL(route.request().url()).pathname;
            seen.set(u, (seen.get(u) ?? 0) + 1);
            return route.fulfill({status: 200, contentType: 'image/png', body: 'not a png'});
        });
        const got = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), errors = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = lib.createMap(el, {style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [`${location.origin}/dem-2109/{z}/{x}/{y}.png`], tileSize: 256}}, layers: [{id: 'h', type: 'hillshade', source: 'dem'}]},
                view: {center: [0, 0], zoom: 2}, attribution: false, onError: (e, info) => errors.push({source: info.sourceId, message: e.message})});
            await new Promise(r => setTimeout(r, 6000));
            const idle = m.state.get().idle;
            m.destroy();
            return {errors, idle};
        });
        const most = seen.size ? Math.max(...seen.values()) : 0;
        await checkDecoding(page, 'a raster-dem tile that cannot be decoded is requested once and gives one error with the source, and the map is idle (#2109)',
            seen.size > 0 && most === 1 && got.errors.length === seen.size && got.idle
            && got.errors.every(e => e.source === 'dem' && e.message.startsWith('[map-jr-gl] E2106 https://map-jr.org/e/2106 source="dem" E1163 https://map-jr.org/e/1163 what="tile" url="http') && e.message.includes('reason="undecodable image"')),
            JSON.stringify({tiles: seen.size, most, idle: got.idle, errors: got.errors.slice(0, 2)}));
    } catch (e) { check('the test of a raster-dem tile that cannot be decoded was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// Without OffscreenCanvas, every elevation tile of a source fails the same way (#3014). The map reports it once for the
// source, not once for each tile (#3784). Only a browser without OffscreenCanvas shows it (`NO_OFFSCREENCANVAS=1`).
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        const seen = new Set(), name = 'a source whose elevation tiles cannot be decoded in this browser gives one E2106 for all its tiles (#3784)';
        await page.route(/\/dem-3784\//, route => { seen.add(route.request().url()); return route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [1, 134, 160])}); });
        const noDecoding = !await inWorker(page, 'typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined"');
        const errors = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), errors = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:500px'}));
            const m = lib.createMap(el, {style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [`${location.origin}/dem-3784/{z}/{x}/{y}.png`], tileSize: 256}}, layers: [{id: 'h', type: 'hillshade', source: 'dem'}]},
                view: {center: [0, 0], zoom: 4}, attribution: false, onError: (e, info) => errors.push({source: info.sourceId, message: e.message})});
            await new Promise(r => setTimeout(r, 4000));
            m.destroy();
            return errors;
        });
        if (noDecoding) check(name, seen.size > 1 && errors.length === 1 && errors[0].source === 'dem', JSON.stringify({tiles: seen.size, errors}));
        else skip(name, 'OffscreenCanvas exists in workers');
    } catch (e) { check('the test of one E2106 for each source was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The tile workers start from a blob: URL, and a request from such a worker sends no Referer unless it names one.
// OpenStreetMap answers a tile request without one with its "Access blocked" image (#2347). A raster tile and an
// elevation tile send what a fetch of the page sends, as in MapLibre GL JS, on both renderers: the page's URL to the
// same origin, its origin to another origin (127.0.0.1), and nothing under <meta name="referrer" content="no-referrer">.
for (const renderer of renderers) for (const [name, host, meta] of [['the same origin', origin, ''], ['another origin', origin.replace('localhost', '127.0.0.1'), ''], ['another origin under no-referrer', origin.replace('localhost', '127.0.0.1'), 'no-referrer']]) {
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const seen = {raster: [], dem: [], page: []}, png = solidPNG(256, [1, 134, 160]);
        await page.goto(`${origin}/bench?ref2347`);
        await page.route(/\/ref-2347\/(raster|dem|page)\//, async route => {
            const req = route.request();
            seen[new URL(req.url()).pathname.split('/')[2]].push((await req.allHeaders()).referer ?? null);
            route.fulfill({status: 200, contentType: 'image/png', headers: {'access-control-allow-origin': '*'}, body: png});
        });
        await page.evaluate(async ([renderer, host, meta]) => {
            if (meta) document.head.append(Object.assign(document.createElement('meta'), {name: 'referrer', content: meta}));
            await fetch(`${host}/ref-2347/page/0/0/0.png`);
            const lib = await import('/dist/map-jr-gl.js'), tiles = kind => [`${host}/ref-2347/${kind}/{z}/{x}/{y}.png`];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = lib.createMap(el, {style: {version: 8, sources: {r: {type: 'raster', tiles: tiles('raster'), tileSize: 256}, dem: {type: 'raster-dem', tiles: tiles('dem'), tileSize: 256, maxzoom: 10}},
                terrain: {source: 'dem'}, layers: [{id: 'r', type: 'raster', source: 'r'}]}, initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false});
            await m.once('idle');
            m.destroy();
        }, [renderer, host, meta]);
        const want = host === origin ? page.url() : meta ? null : `${origin}/`;
        check(`[${renderer}] a raster tile and an elevation tile fetched in a tile worker send the Referer that a fetch of the page sends, to ${name} (#2347)`,
            seen.page[0] === want && seen.raster.length > 0 && seen.dem.length > 0 && [...seen.raster, ...seen.dem].every(r => r === want), JSON.stringify({want, page: seen.page, raster: seen.raster.slice(0, 2), dem: seen.dem.slice(0, 2)}));
    } catch (e) { check(`[${renderer}] the test of the Referer of tile requests to ${name} was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A tile that a custom protocol rejects is asked for once (#652): the loader is called once for each tile in 6 s.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        const calls = await page.evaluate(async from => {
            const lib = await import('/dist/map-jr-gl.js'), calls = {};
            lib.addProtocol('reject652', async ({url}) => { calls[url] = (calls[url] ?? 0) + 1; throw new Error('no such tile'); });
            const style = {version: 8, sources: {s: {type: 'vector', tiles: ['reject652://{z}/{x}/{y}'], maxzoom: 14}}, layers: [{id: 'fill', type: 'fill', source: 's', 'source-layer': 'water'}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false, onError: () => {}});
            await new Promise(r => setTimeout(r, 6000));
            return calls;
        }, from);
        const counts = Object.values(calls), most = Math.max(...counts);
        check('a tile that a custom protocol rejects is asked for once', counts.length > 0 && most === 1, JSON.stringify({tiles: counts.length, most}));
    } catch (e) { check('the test of a tile that a custom protocol rejects was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A tile of the view whose requests all fail is covered by its overview tile three levels up before the first `idle`
// (#379). Every request of the tile at the centre fails; the overview tile of that area must be requested and answered
// before the map becomes idle.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        const z = 13, x = tileOf(from[0], z), y = Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + from[1] * Math.PI / 360)) / Math.PI) / 2 * 2 ** z);
        const bad = `/${z}/${x}/${y}.pbf`, over = `/${z - 3}/${x >> 3}/${y >> 3}.pbf`;
        let overAt = 0;
        await page.goto(`${origin}/bench`);
        await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, async route => {
            const k = new URL(route.request().url()).pathname;
            if (k.endsWith(bad)) return route.abort('connectionreset');
            await route.continue().catch(() => {});
            if (k.endsWith(over)) overAt = Date.now();
        });
        const idleAt = await page.evaluate(async from => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false});
            await new Promise(r => { if (window.host.state.get().idle) r(); else window.host.state.subscribe(s => s.idle, idle => idle && r()); });
            return Date.now();
        }, from);
        check('a tile whose requests fail is covered by its overview tile before the first idle', overAt > 0 && overAt <= idleAt, JSON.stringify({over, overAt: overAt && overAt - idleAt}));
    } catch (e) { check('the test of the overview of a failed tile was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A tile whose first four requests fail is requested again every 15 s in the background, while the view still needs it
// (#686). Two pages run at the same time, so that the check waits for 15 s once.
// - On the first, every request of the tile at the center fails, so its overview stands in for it, and the first four
//   requests of that overview fail. The fifth request of the overview is answered.
//   The first `idle` comes after the fourth request of the overview, because `idle` waits for the overview between
//   its first retries (#1644).
// - On the second, every tile request fails (a server that is down). A background request does not make the map leave
//   `idle` and its failure fires no `error`: from the first background request until 1 s after each tile that has one
//   has failed it, the map fires neither, and the map is idle at the end.
{
    const pages = [];
    try {
        const z = 13, x = tileOf(from[0], z), y = Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + from[1] * Math.PI / 360)) / Math.PI) / 2 * 2 ** z);
        const bad = `/${z}/${x}/${y}.pbf`, over = `/${z - 3}/${x >> 3}/${y >> 3}.pbf`;
        let overTries = 0, answered = 0, fourthAt = 0;
        const tries = new Map(), failed = new Map();
        let background = 0;
        // (Each page has a fixed index, because the two calls of `browser.newPage` can resolve in either order. With
        // `pages.push`, the page of the server that is down was `pages[0]` in some runs, and the checks read the other map, #1761.)
        const start = async (i, route) => {
            const page = await browser.newPage({viewport: {width: 900, height: 600}});
            pages[i] = page;
            await page.goto(`${origin}/bench`);
            await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, route);
            return page.evaluate(async from => {
                const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                window.seen = [];
                window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer: 'main', attribution: false, onError: () => window.seen.push(['error', Date.now()])});
                window.host.listen('idle', () => window.seen.push(['idle', Date.now()]));
                return new Promise(r => { window.host.state.subscribe(s => s.idle, idle => idle && r(true)); setTimeout(() => r(false), 30000); });
            }, from);
        };
        const [idleOne, idleDown] = await Promise.all([
            start(0, async route => {
                const k = new URL(route.request().url()).pathname;
                if (k.endsWith(bad)) return route.abort('connectionreset');
                if (k.endsWith(over) && ++overTries <= 4) { if (overTries === 4) fourthAt = Date.now(); return route.abort('connectionreset'); }
                await route.continue().catch(() => {});
                if (k.endsWith(over)) answered = Date.now();
            }),
            start(1, async route => {
                const k = new URL(route.request().url()).pathname, n = (tries.get(k) ?? 0) + 1;
                tries.set(k, n);
                if (n === 5) background ||= Date.now();
                await route.abort('connectionreset').catch(() => {});
                if (n === 5) failed.set(k, Date.now());
            }),
        ]);
        // (A background request comes about 19 s after the first request of its tile. The bound leaves room for a loaded runner.)
        for (const end = Date.now() + 60000; (!answered || !failed.size || failed.size < [...tries.values()].filter(n => n >= 5).length) && Date.now() < end;) await pages[0].waitForTimeout(250);
        await pages[1].waitForTimeout(1000);
        check('an overview tile that failed four times is requested again later and answered', idleOne && overTries === 5 && answered > 0, JSON.stringify({idleOne, overTries, answered: answered > 0}));
        const firstIdle = (await pages[0].evaluate(() => window.seen)).find(([type]) => type === 'idle')?.[1] ?? 0;
        check('the first idle of a map whose overview tile stands in comes after the fourth request of the overview', fourthAt > 0 && firstIdle >= fourthAt, JSON.stringify({fourthAt: fourthAt > 0, idleAfter: firstIdle && fourthAt && firstIdle - fourthAt}));
        const {seen, idle} = await pages[1].evaluate(() => ({seen: window.seen, idle: window.host.state.get().idle}));
        const after = seen.filter(([, t]) => background && t >= background);
        check('a background request of a tile on a server that is down fires neither `idle` nor `error`, and the map stays idle', idleDown && background > 0 && failed.size > 0 && !after.length && idle, JSON.stringify({idleDown, background: background > 0, failed: failed.size, after, idle}));
    } catch (e) { check('the test of the background requests of failed tiles was completed', false, String(e.message).split('\n')[0]); }
    for (const page of pages) await page?.close();
}
// A tile whose response has `Cache-Control: max-age=2` is requested again when it has expired, while it is in view, as
// in MapLibre GL JS (#687). The vector tiles of the demo and the tiles of a raster source answer with that header here.
// In 8 s a tile of each source is requested at least three times, and the map fires `idle` again after each reload. A
// tile with the usual `max-age=3600` of the demo server is requested once in that time. Both renderers run at once.
// Firefox on Linux (X11) runs no animation frames in a window that another window covers in full, and the window of
// each new page opens at the same place, so a map on the main thread there never draws nor fires `idle` (#3015). The
// pages of these runs open one after another, each smaller than the one before, so that no window covers another.
const stackedPages = async (pages, n) => {
    for (let i = 0; i < n; i++) pages.push(await browser.newPage({viewport: {width: 600 - 60 * i, height: 400 - 40 * i}}));
    return pages.slice(-n);
};
{
    const pages = [];
    try {
        const run = async (page, renderer, short) => {
            const seen = new Map(), png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
            await page.goto(`${origin}/bench`);
            await page.route(/\/tiles\/\d+\/\d+\/\d+\.pbf|\/exp687\//, async route => {
                const k = new URL(route.request().url()).pathname;
                seen.set(k, (seen.get(k) ?? 0) + 1);
                const headers = {'access-control-allow-origin': '*', 'cache-control': short ? 'max-age=2' : 'max-age=3600'};
                if (k.startsWith('/exp687/')) return route.fulfill({status: 200, contentType: 'image/png', body: png, headers}).catch(() => {});
                const res = await route.fetch().catch(() => null);
                if (!res) return route.abort().catch(() => {});
                return route.fulfill({response: res, headers: {...res.headers(), ...headers}}).catch(() => {});
            });
            const out = await page.evaluate(async ({from, renderer}) => {
                const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
                style.sources.exp687 = {type: 'raster', tiles: [location.origin + '/exp687/{z}/{x}/{y}.png'], tileSize: 256};
                style.layers.splice(1, 0, {id: 'exp687', type: 'raster', source: 'exp687'});
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                window.host = lib.createMap(el, {style, initialView: {center: from, zoom: 13}, renderer, attribution: false});
                let idles = 0;
                window.host.listen('idle', () => idles++);
                await new Promise(r => setTimeout(r, 8000));
                // (The last reload may be under way at the end: wait for the next `idle`, at most 5 s.)
                await new Promise(r => { setTimeout(r, 5000); window.host.listen('idle', r); });
                return {idles, idle: window.host.state.get().idle};
            }, {from, renderer});
            return {...out, seen};
        };
        const [one, two, three] = await stackedPages(pages, 3);
        const [main, worker, usual] = await Promise.all([run(one, 'main', true), run(two, 'worker', true), run(three, 'main', false)]);
        for (const [name, r] of [['main', main], ['worker', worker]]) {
            const vector = [...r.seen].filter(([k]) => k.startsWith('/tiles/')), raster = [...r.seen].filter(([k]) => k.startsWith('/exp687/'));
            const most = (list) => Math.max(0, ...list.map(([, n]) => n));
            check(`[${name}] a tile with max-age=2 is requested again while it is in view, and the map fires idle after reloads`,
                most(vector) >= 3 && most(raster) >= 3 && r.idles >= 3 && r.idle, JSON.stringify({vector: most(vector), raster: most(raster), idles: r.idles, idle: r.idle}));
        }
        const twice = [...usual.seen].filter(([, n]) => n > 1);
        check('a tile with max-age=3600 is requested once', usual.seen.size > 0 && twice.length === 0, JSON.stringify({tiles: usual.seen.size, twice: twice.slice(0, 3)}));
    } catch (e) { check('the test of tiles that expire was completed', false, String(e.message).split('\n')[0]); }
    for (const page of pages) await page?.close();
}
// A tile with `max-age=1` whose server then answers 500: the failed reload fires one `error` for each tile, with its
// source, as MapLibre GL JS 6.17 does, and the reloads after it (1 s, 2 s, 4 s) fire none (#2072). Both entries.
{
    const page = await browser.newPage({viewport: {width: 300, height: 200}});
    try {
        await page.goto(`${origin}/bench`);
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'), seen = new Map();
        await page.route(/\/exp2072\//, route => {
            const k = new URL(route.request().url()).pathname, n = (seen.get(k) ?? 0) + 1;
            seen.set(k, n);
            const headers = {'access-control-allow-origin': '*', 'cache-control': 'max-age=1'};
            return (n === 1 ? route.fulfill({status: 200, contentType: 'image/png', body: png, headers}) : route.fulfill({status: 500, body: '', headers})).catch(() => {});
        });
        const out = await page.evaluate(async () => {
            const result = {};
            for (const entry of ['main', 'compat']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
                const style = {version: 8, sources: {s: {type: 'raster', tiles: [location.origin + `/exp2072/${entry}/{z}/{x}/{y}.png`], tileSize: 256}}, layers: [{id: 's', type: 'raster', source: 's'}]};
                const errors = [];
                let remove;
                if (entry === 'main') {
                    const lib = await import('/dist/map-jr-gl.js');
                    const m = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 0}, attribution: false, onError: (e, info) => errors.push({sourceId: info?.sourceId, source: true})});
                    remove = () => m.destroy();
                } else {
                    const lib = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const m = new lib.Map({container: el, style, center: [0, 0], zoom: 0, attributionControl: false});
                    m.on('error', e => errors.push({sourceId: e.sourceId, source: e.source?.type === 'raster'}));
                    remove = () => m.remove();
                }
                // (The tiles load at once, expire after 1 s and fail from then on, which reloads them after 1 s, 2 s and 4 s.)
                await new Promise(r => setTimeout(r, 9000));
                remove(); el.remove();
                result[entry] = errors;
            }
            return result;
        });
        for (const entry of ['main', 'compat']) {
            const tiles = [...seen].filter(([k]) => k.startsWith(`/exp2072/${entry}/`)), errors = out[entry];
            check(`[${entry}] a failed reload of an expired tile fires one error for each tile, with its source, also after more failed reloads (#2072)`,
                tiles.length > 0 && tiles.every(([, n]) => n >= 4) && errors.length === tiles.length && errors.every(e => e.sourceId === 's' && e.source),
                JSON.stringify({tiles: tiles.length, requests: tiles.map(([, n]) => n), errors: errors.length, first: errors[0]}));
        }
    } catch (e) { check('the test of failed reloads of expired tiles was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// An elevation tile (`raster-dem`) whose response has `Cache-Control: max-age=2` is requested again too, as in MapLibre
// GL JS (#1988). Each answer is 500 m higher than the one before (terrarium, from 1000 m). The terrain of a pitched map
// takes each new tile, and keeps the old one until then: the point that `project` gives for a place in front of the
// center moves one way only (a moment without the tile would put it back on flat ground). With `max-age=3600` an
// elevation tile is requested once in that time.
{
    const pages = [];
    try {
        const run = async (page, renderer, short) => {
            const seen = new Map();
            await page.goto(`${origin}/bench`);
            await page.route(/\/dem1988\//, route => {
                const k = new URL(route.request().url()).pathname, n = seen.get(k) ?? 0, v = 32768 + 1000 + 500 * n;
                seen.set(k, n + 1);
                return route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [v >> 8, v & 255, 0]),
                    headers: {'access-control-allow-origin': '*', 'cache-control': short ? 'max-age=2' : 'max-age=3600'}}).catch(() => {});
            });
            const out = await page.evaluate(async renderer => {
                const lib = await import('/dist/map-jr-gl.js');
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [location.origin + '/dem1988/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 4}},
                    terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                const host = lib.createMap(el, {style, initialView: {center: [10, 45], zoom: 6, pitch: 60}, renderer, attribution: false});
                // (A map that is not idle in 30 s gives no points, which fails the check.)
                if (!await new Promise(r => { host.listen('idle', () => r(true)); setTimeout(() => r(false), 30000); })) { host.destroy(); return []; }
                const ys = [];
                for (const end = performance.now() + 8000; performance.now() < end;) { ys.push(Math.round(host.project([10, 45.05]).y * 10) / 10); await new Promise(r => setTimeout(r, 50)); }
                host.destroy();
                return ys;
            }, renderer);
            return {ys: out, seen};
        };
        const [one, two, three] = await stackedPages(pages, 3);
        const [main, worker, usual] = await Promise.all([run(one, 'main', true), run(two, 'worker', true), run(three, 'main', false)]);
        for (const [name, r] of [['main', main], ['worker', worker]]) {
            const most = Math.max(0, ...r.seen.values()), steps = r.ys.slice(1).map((y, i) => Math.sign(y - r.ys[i])).filter(Boolean);
            await checkDecoding(pages[0], `[${name}] an elevation tile with max-age=2 is requested again, and the terrain keeps the old tile until the new one is there (#1988)`,
                most >= 3 && steps.length >= 2 && steps.every(d => d === steps[0]), JSON.stringify({requests: most, ys: [...new Set(r.ys)].slice(0, 8)}));
        }
        const twice = [...usual.seen].filter(([, n]) => n > 1);
        await checkDecoding(pages[0], 'an elevation tile with max-age=3600 is requested once (#1988)', usual.seen.size > 0 && twice.length === 0, JSON.stringify({tiles: usual.seen.size, twice: twice.slice(0, 3)}));
    } catch (e) { check('the test of elevation tiles that expire was completed', false, String(e.message).split('\n')[0]); }
    for (const page of pages) await page?.close();
}
// An elevation tile whose reload answers 404 is dropped as a tile that the server does not have, as a vector tile is in
// the same case, and as in MapLibre GL JS (whose tile becomes `errored` and has no data then). The tile under the center
// and the tiles of lower zoom levels are at 0 m for good; the tile east of it is at 8000 m and answers 404 from its first
// reload on. The terrain then leaves its heights, so the point that `project` gives for a place east of the center goes
// back to where it is on a map without terrain, and the tile is not requested again (#2055). Before, the old heights
// stayed for good.
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        const seen = new Map();
        await page.route(/\/dem2055\//, route => {
            const k = new URL(route.request().url()).pathname, n = (seen.get(k) ?? 0) + 1, under = !k.startsWith('/dem2055/4/') || k.startsWith('/dem2055/4/8/'), v = 32768 + (under ? 0 : 8000);
            seen.set(k, n);
            const headers = {'access-control-allow-origin': '*', 'cache-control': under ? 'max-age=3600' : 'max-age=4'};
            return (n === 1 ? route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [v >> 8, v & 255, 0]), headers}) : route.fulfill({status: 404, body: '', headers})).catch(() => {});
        });
        const out = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), view = {center: [22, 45], zoom: 6, pitch: 60}, bg = [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}], east = [24, 45];
            const make = style => lib.createMap(document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'})), {style, initialView: view, attribution: false});
            const flat = make({version: 8, sources: {}, layers: bg});
            await new Promise(r => flat.listen('idle', r));
            const flatX = flat.project(east).x, flatY = flat.project(east).y;
            flat.destroy();
            const host = make({version: 8, sources: {dem: {type: 'raster-dem', tiles: [location.origin + '/dem2055/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 4}}, terrain: {source: 'dem'}, layers: bg});
            await new Promise(r => host.listen('idle', r));
            const at = () => Math.hypot(host.project(east).x - flatX, host.project(east).y - flatY), first = at();
            await new Promise(r => setTimeout(r, 8000));
            const last = at();
            host.destroy();
            return {first, last};
        });
        const east = [...seen].filter(([k]) => k.startsWith('/dem2055/4/') && !k.startsWith('/dem2055/4/8/')).map(([, n]) => n);
        await checkDecoding(page, 'an elevation tile whose reload answers 404 leaves the terrain and is not requested again, as a vector tile (#2055)',
            east.length > 0 && east.every(n => n === 2) && out.first > 5 && out.last < 0.5, JSON.stringify({requests: east, ...out}));
    } catch (e) { check('the test of an elevation tile whose reload answers 404 was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// 3D terrain whose elevation tiles under the center fail with a 500, or answer after 7 s. The map draws its draped
// layers at once at height 0 when the tile failed, and after the hold of 3 s when the tile is slow, as MapLibre GL JS
// draws the map while the elevation is missing. A failed tile is requested again after its retry delay. Before, a 500
// held the frame for 3 s, the flat fallback then drew only the background, and the failed tile was never requested
// again (#2589, #2271, #2328, #2329).
for (const mode of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        const seen = new Map();
        await page.route(/\/dem2589(fail|slow)\//, async route => {
            const k = new URL(route.request().url()).pathname;
            seen.set(k, (seen.get(k) ?? 0) + 1);
            const headers = {'access-control-allow-origin': '*'};
            if (k.includes('fail')) return route.fulfill({status: 500, body: '', headers}).catch(() => {});
            await new Promise(r => setTimeout(r, 7000));
            return route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [128, 0, 0]), headers}).catch(() => {});
        });
        const red = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(','); }, (await page.screenshot({clip: {x: 300, y: 300, width: 1, height: 1}})).toString('base64'));
        const open = (kind, renderer) => page.evaluate(async ([kind, renderer]) => {
            const lib = await import('/dist/map-jr-gl.js');
            const world = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-179, -80], [179, -80], [179, 80], [-179, 80], [-179, -80]]]}};
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [location.origin + `/dem2589${kind}/{z}/{x}/{y}.png`], encoding: 'terrarium', tileSize: 256, maxzoom: 4}, g: {type: 'geojson', data: world}},
                terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#f00'}}]};
            window.host2589?.destroy();
            document.querySelector('#m2589')?.remove();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'm2589', style: 'position:fixed;inset:0;z-index:99'}));
            window.host2589 = lib.createMap(el, {style, initialView: {center: [10, 45], zoom: 6, pitch: 60}, renderer, attribution: false});
            window.host2589.listen('error', () => {});
        }, [kind, renderer]);
        await open('fail', mode);
        await page.waitForTimeout(1500);
        const fail = await red();
        // (The retries come after 0.5 s and 1 s more; a loaded runner can take longer, so the check waits up to 15 s.)
        const tries = () => Math.max(0, ...[...seen].filter(([k]) => k.startsWith('/dem2589fail/0/')).map(([, n]) => n));
        for (const end = Date.now() + 15000; tries() < 2 && Date.now() < end;) await page.waitForTimeout(100);
        const asked = tries();
        await open('slow', mode);
        await page.waitForTimeout(4500);
        const slow = await red();
        await page.evaluate(() => window.host2589.destroy());
        check(`[${mode}] 3D terrain: an elevation tile of the center that answers 500 draws the draped layers at once and is requested again (#2589)`, fail === '255,0,0' && asked >= 2, JSON.stringify({fail, asked}));
        check(`[${mode}] 3D terrain: a slow elevation tile of the center draws the draped layers after the hold, not only the background (#2589)`, slow === '255,0,0', JSON.stringify({slow}));
    } catch (e) { check(`[${mode}] the check of a failed or slow elevation tile of the center ran (#2589)`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// An update() that switches on 3D terrain and a flight at once, while the elevation tiles are slow (7 s): the flight
// draws from its start. Before, the map kept the old view on screen until the elevation tile under the center came,
// for up to 3 s, and the first seconds of the flight were not drawn (#3943).
for (const mode of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        await page.route(/\/dem3943\//, async route => {
            await new Promise(r => setTimeout(r, 7000));
            return route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [128, 0, 0]), headers: {'access-control-allow-origin': '*'}}).catch(() => {});
        });
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js');
            // A checkerboard of squares of one degree, so that each move of the camera changes the picture.
            const squares = [];
            for (let x = 0; x < 30; x++) for (let y = 35; y < 55; y++) if ((x + y) % 2) squares.push({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1], [x, y]]]}});
            const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#f00'}}];
            const g = {type: 'geojson', data: {type: 'FeatureCollection', features: squares}};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const host = window.host3943 = lib.createMap(el, {style: {version: 8, sources: {g}, layers}, initialView: {center: [8, 44], zoom: 6}, renderer, attribution: false});
            await new Promise(r => host.listen('idle', r));
            host.update({initialView: {center: [8, 44], zoom: 6}, renderer, attribution: false, style: {version: 8, sources: {g, dem: {type: 'raster-dem', tiles: [location.origin + '/dem3943/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 4}}, terrain: {source: 'dem'}, layers}});
            host.moveTo({center: [20, 47], zoom: 6, pitch: 50, fly: true, duration: 3000});
        }, mode);
        // Pictures about 0.4, 0.8 and 1.2 s into the flight, all within the old hold of 3 s.
        const shots = [];
        for (let i = 0; i < 3; i++) { await page.waitForTimeout(400); shots.push((await page.screenshot()).toString('base64')); }
        await page.evaluate(() => window.host3943.destroy());
        const moved = shots[0] !== shots[1] && shots[1] !== shots[2];
        check(`[${mode}] 3D terrain switched on with a flight while the elevation tiles are slow: the flight draws from its start (#3943)`, moved, JSON.stringify({differ: [shots[0] !== shots[1], shots[1] !== shots[2]]}));
    } catch (e) { check(`[${mode}] the check of a flight that switches on 3D terrain ran (#3943)`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// While 3D terrain holds the old picture (a jump, with the elevation tile under the center slow), the map draws nothing,
// so it fires no `render` event and no `idle` event, as MapLibre GL JS fires `render` only for a frame that it drew. Before,
// `render` came in each frame of the hold, about 60 times a second (#3946). After the hold of 3 s the map draws again.
for (const mode of renderers) {
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        await page.route(/\/dem3946\//, async route => {
            await new Promise(r => setTimeout(r, 7000));
            return route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, [128, 0, 0]), headers: {'access-control-allow-origin': '*'}}).catch(() => {});
        });
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js');
            const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
            const host = window.host3946 = lib.createMap(el, {style: {version: 8, sources: {}, layers}, initialView: {center: [8, 44], zoom: 6}, renderer, attribution: false});
            await new Promise(r => host.listen('idle', r));
            const events = window.events3946 = [], t0 = performance.now();
            host.listen('render', () => events.push(['render', performance.now() - t0]));
            host.listen('idle', () => events.push(['idle', performance.now() - t0]));
            host.update({initialView: {center: [8, 44], zoom: 6}, renderer, attribution: false, style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [location.origin + '/dem3946/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 4}}, terrain: {source: 'dem'}, layers}});
            host.moveTo({center: [20, 47], zoom: 6, pitch: 50});
        }, mode);
        // The hold starts in the first frame of the new style and lasts 3 s: the window from 0.5 to 2.5 s is inside it.
        await page.waitForTimeout(4500);
        const events = await page.evaluate(() => window.events3946);
        await page.evaluate(() => window.host3946.destroy());
        const held = events.filter(([, t]) => t > 500 && t < 2500), after = events.filter(([k, t]) => k === 'render' && t > 3200);
        check(`[${mode}] 3D terrain: while the map keeps the old picture for a slow elevation tile, it fires no render and no idle, and it draws again after the hold (#3946)`, held.length === 0 && after.length > 0, JSON.stringify({held: held.length, kinds: [...new Set(held.map(([k]) => k))], after: after.length}));
    } catch (e) { check(`[${mode}] the check of render during the hold of 3D terrain ran (#3946)`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A raster tile whose reload answers 404 becomes a tile that the server does not have, as on a first load: its old image
// goes, and a tile of a lower zoom stands in (MapLibre GL JS marks the tile `errored`, so its parent is drawn). The tiles
// of zoom 4 are green with `max-age=2` and answer 404 from their first reload on; the tiles of lower zoom levels are red.
// Before, the old tile was replaced by an empty one, and the center showed the blue background (#2124).
{
    const page = await browser.newPage({viewport: {width: 300, height: 200}});
    try {
        await page.goto(`${origin}/bench`);
        const seen = new Map();
        await page.route(/\/ras2124\//, route => {
            const k = new URL(route.request().url()).pathname, n = (seen.get(k) ?? 0) + 1, top = k.startsWith('/ras2124/4/');
            seen.set(k, n);
            const headers = {'access-control-allow-origin': '*', 'cache-control': top ? 'max-age=2' : 'max-age=3600'};
            return (!top || n === 1 ? route.fulfill({status: 200, contentType: 'image/png', body: solidPNG(256, top ? [0, 255, 0] : [255, 0, 0]), headers}) : route.fulfill({status: 404, body: '', headers})).catch(() => {});
        });
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const style = {version: 8, sources: {r: {type: 'raster', tiles: [location.origin + '/ras2124/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 4}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]};
            const map = lib.createMap(document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'})), {style, initialView: {center: [10, 20], zoom: 4.5}, attribution: false});
            await new Promise(r => map.listen('idle', r));
        });
        const color = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(0, 0, 1, 1).data.slice(0, 3)].join(','); }, (await page.screenshot({clip: {x: 150, y: 100, width: 1, height: 1}})).toString('base64'));
        const first = await color();
        let last = first;
        for (let i = 0; i < 40 && last !== '255,0,0'; i++) { await page.waitForTimeout(250); last = await color(); }
        check('a raster tile whose reload answers 404 loses its old image, and a tile of a lower zoom stands in (#2124)',
            first === '0,255,0' && last === '255,0,0', JSON.stringify({first, last}));
    } catch (e) { check('the test of a raster tile whose reload answers 404 was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The cost of a frame does not grow with the number of icons from buffers (#127). The engine reports the script time
// of its frames on the main thread (`stats`, `frameMs`). The check compares a symbol layer with 100,000 icons with
// the same layer with 1,000 icons, as a ratio of the medians, so it does not depend on the speed of the machine. With
// icons from buffers the ratio was 0.4 to 2.0 in local runs on software WebGL. Icons that are placed with the labels
// in each frame (a sort key makes the layer use that way) gave 63 and 107, so a limit of 5 has room for both.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        const ms = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json(), wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const center = [-74.0065, 40.7085], frames = [];
            const host = lib.createMap(el, {style, initialView: {center, zoom: 13}, renderer: 'main', attribution: false});
            host.listen('stats', e => frames.push(e.frameMs));
            const idle = () => new Promise(r => { let at = 0; const off = host.state.subscribe(s => s.idle, v => { at = v ? performance.now() : 0; }), timer = setInterval(() => { if (at && performance.now() - at > 1000) { clearInterval(timer); off(); r(); } }, 100); setTimeout(r, 60000); });
            const median = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
            const measure = async count => {
                let seed = 9; const rand = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
                const features = Array.from({length: count}, (_, i) => ({type: 'Feature', id: i, properties: {}, geometry: {type: 'Point', coordinates: [center[0] + (rand() - 0.5) * 0.08, center[1] + (rand() - 0.5) * 0.05]}}));
                host.update({style: {...style, sources: {...style.sources, many: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                    layers: [...style.layers, {id: 'many', type: 'symbol', source: 'many', layout: {'icon-image': 'dot', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]},
                    images: {dot: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#d6453d" stroke="#fff"/></svg>'}, initialView: {center, zoom: 13}, renderer: 'main', attribution: false});
                host.moveTo({center, zoom: 13, bearing: 0});
                await idle();
                frames.length = 0;
                host.moveTo({center: [center[0] + 0.01, center[1] + 0.005], zoom: 13.6, bearing: 30, duration: 6000});
                await wait(6200);
                return median(frames);
            };
            const out = {few: await measure(1000), many: await measure(100000)};
            host.destroy();
            return out;
        });
        const ratio = ms.many / ms.few;
        check(`the script time of a frame with 100,000 icons from buffers is less than 5 times that with 1,000 icons (main thread)`, ratio < 5, JSON.stringify({...ms, ratio: +ratio.toFixed(2)}));
    } catch (e) { check('the comparison of the frame time with 100,000 and 1,000 icons was completed', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// The main-thread renderer sends its first tile requests to the tile workers before it compiles a shader (#390): in
// Safari, `compileShader` takes time on the page's thread, and the requests should not wait for it.
{
    const page = await browser.newPage({viewport: {width: 900, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        const order = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), style = await (await fetch('/style.json')).json();
            const seen = {loadsBeforeCompile: -1, loads: 0};
            const post = MessagePort.prototype.postMessage, compile = WebGL2RenderingContext.prototype.compileShader;
            MessagePort.prototype.postMessage = function (m, ...rest) { if (m?.type === 'load') seen.loads++; return post.call(this, m, ...rest); };
            WebGL2RenderingContext.prototype.compileShader = function (s) { if (seen.loadsBeforeCompile < 0) seen.loadsBeforeCompile = seen.loads; return compile.call(this, s); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
            const host = lib.createMap(el, {style, initialView: {center: [-74.0065, 40.7085], zoom: 13}, renderer: 'main', attribution: false});
            await new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 30000); });
            host.destroy(); el.remove();
            MessagePort.prototype.postMessage = post; WebGL2RenderingContext.prototype.compileShader = compile;
            return seen;
        });
        check('the main-thread renderer requests its first tiles before it compiles a shader', order.loadsBeforeCompile > 0, JSON.stringify(order));
    } catch (e) { check('the order of the first tile request and the shader compile was measured', false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A canvas that adds noise to `getImageData` (Safari in private browsing, #427) must not change the heights: the
// library detects it and reads elevation tiles through WebGL. The page's renderer is used, so that the patch reaches it.
{
    const heights = async noisy => {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            if (noisy) await page.addInitScript(() => {
                for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) {
                    if (!C) continue;
                    const read = C.prototype.getImageData;
                    C.prototype.getImageData = function (...a) {
                        const d = read.apply(this, a);
                        for (let i = 0; i < d.data.length; i++) if (i % 4 !== 3) d.data[i] = Math.max(0, Math.min(255, d.data[i] + (Math.random() * 5 | 0) - 2));
                        return d;
                    };
                }
            });
            await page.goto(`${origin}/bench`);
            return await page.evaluate(async () => {
                const lib = await import('/dist/map-jr-gl.js');
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'terrarium', tileSize: 512, maxzoom: 12}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99'}));
                const host = lib.createMap(el, {style, initialView: {center: [7.6586, 45.9763], zoom: 10}, renderer: 'main', attribution: false});
                await new Promise(r => { const off = host.state.subscribe(s => s.loaded, v => { if (v) { off(); r(); } }); setTimeout(r, 30000); });
                const out = [];
                for (const at of [[7.6586, 45.9763], [7.70, 45.99], [7.62, 45.95]]) out.push(await host.queryElevation(at));
                host.destroy();
                return out;
            });
        } finally { await page.close(); }
    };
    try {
        const clean = await heights(false), noisy = await heights(true);
        check('a canvas that adds noise to getImageData does not change the heights of elevation tiles', clean.every(h => typeof h === 'number') && clean.join() === noisy.join(), JSON.stringify({clean, noisy}));
    } catch (e) { check('the heights with a noisy canvas were compared', false, String(e.message).split('\n')[0]); }
}
// A change after a pause reaches the screen (#429). WebKit did not show the one frame that a map drew after a pause, so
// the engine draws one more frame then. Two maps are on the page, as in the report. The count of renders checks this in
// every browser, and the picture checks it in WebKit.
for (const renderer of ['worker', 'main']) {
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        const renders = await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const style = color => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': color}}]});
            const idle = h => new Promise(r => { const off = h.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
            const box = left => document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${left}px;top:0;width:200px;height:150px;z-index:99`}));
            const first = lib.createMap(box(0), {style: style('#ff0000'), renderer, attribution: false});
            const second = lib.createMap(box(200), {style: style('#0000ff'), renderer, attribution: false});
            await Promise.all([idle(first), idle(second)]);
            await wait(1000);
            let n = 0;
            first.listen('render', () => n++);
            first.update({style: style('#00ff00'), renderer, attribution: false});
            await wait(1000);
            return n;
        }, renderer);
        let px = [];
        for (let i = 0; i < 20 && !(px[1] > 200 && px[0] < 50); i++) {
            const b64 = (await page.screenshot({clip: {x: 100, y: 75, width: 1, height: 1}})).toString('base64');
            px = await page.evaluate(async b64 => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : Object.assign(document.createElement('canvas'), {width: 1, height: 1})).getContext('2d'); c.drawImage(img, 0, 0); return [...c.getImageData(0, 0, 1, 1).data]; }, b64);
            if (!(px[1] > 200 && px[0] < 50)) await new Promise(r => setTimeout(r, 250));
        }
        check(`[${renderer}] a change of the style after a pause reaches the screen, with two maps on the page (#429)`, renders >= 2 && px[1] > 200 && px[0] < 50, JSON.stringify({renders, px}));
    } catch (e) { check(`[${renderer}] the change after a pause was checked`, false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// The one more frame after a pause (#429) is not itself taken for a frame after a pause (#971). Where the frames of the
// page come more than 100 ms apart (a slow device, or WebGL in software), each extra frame asked for the next one, and a
// map at rest drew without end: its frames took the time of the page, and a paint transition reached `idle` late. The
// page here gives a frame every 150 ms; a map at rest then draws no frame in ten frames of the page.
{
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        const renders = await page.evaluate(async () => {
            const ownFrame = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = cb => setTimeout(() => ownFrame(cb), 150);
            const frames = n => new Promise(r => { const f = () => --n > 0 ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); });
            const lib = await import('/dist/map-jr-gl.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px'}));
            const map = lib.createMap(el, {style, renderer: 'main', attribution: false});
            await new Promise(r => { if (map.state.get().idle) r(); else { const off = map.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); } });
            let n = 0;
            map.listen('render', () => n++);
            await frames(4);
            n = 0;
            await frames(10);
            map.destroy();
            return n;
        });
        check('a map at rest stops drawing when the frames of the page come more than 100 ms apart (#971)', renders <= 1, JSON.stringify({renders}));
    } catch (e) { check('the frames of a map at rest with slow page frames were counted', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// The worker renderer asks its engine each second for 5 s after the start whether it still draws (`ping`, for Safari;
// #146). An engine at rest answers in an animation frame with no drawing (#2562): before, each question drew a frame.
{
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        const out = await page.evaluate(async () => {
            const record = window.__mapJrDebug = [], wait = ms => new Promise(r => setTimeout(r, ms));
            const lib = await import('/dist/map-jr-gl.dev.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px'}));
            const map = lib.createMap(el, {style, renderer: 'worker', attribution: false});
            await new Promise(r => { if (map.state.get().idle) r(); else { const off = map.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); } });
            let n = 0;
            map.listen('render', () => n++);
            await wait(300);
            n = 0;
            await wait(5000);
            const renderer = map.state.get().renderer, pongs = record.filter(e => e[1] === 'engine: pong').map(e => e[2]);
            map.destroy(); delete window.__mapJrDebug;
            return {renderer, renders: n, pongs};
        });
        check('the worker renderer at rest draws no frame for the questions of its first 5 s, and answers each of them (#2562)',
            out.renderer === 'main' /* a browser that cannot draw in a worker */ || (out.renderer === 'worker' && out.renders <= 1 && out.pongs.length >= 5), JSON.stringify(out));
    } catch (e) { check('the frames of a worker map at rest during the questions of its first 5 s were counted', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// An engine in a worker that answers a question after its first frame and then answers late is busy, and the map keeps
// it (#3541). Firefox on the macOS runner of CI blocked its worker for more than 3 seconds while it linked shader programs,
// and the map went to the main thread. Here the page answers the first question after the first frame and holds the
// questions after it for 4 seconds, as a busy worker leaves them: before the fix the watch failed at 5 s.
{
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        const name = 'a worker map whose engine answers a question after its first frame and then answers late for 4 s stays with the worker (#3541)';
        if (!await workerRenders(page)) skip(name, noWorkerRender);
        else {
        const out = await page.evaluate(async () => {
            const wait = ms => new Promise(r => setTimeout(r, ms)), warnings = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(a.join(' ')); warn(...a); };
            const Real = Worker, held = [];
            let drew = false, passed = 0, heldAt = 0;
            window.Worker = function (...a) {
                const w = new Real(...a), post = w.postMessage.bind(w);
                w.addEventListener('message', e => { if (e.data?.type === 'frame') drew = true; });
                w.postMessage = (m, ...rest) => {
                    if (!m || m.type !== 'ping' || !drew || !passed++) return post(m, ...rest);
                    if (!heldAt) { heldAt = performance.now(); setTimeout(() => { for (const [hm, hr] of held.splice(0)) post(hm, ...hr); heldAt = -1; }, 4000); }
                    if (heldAt > 0) held.push([m, rest]); else post(m, ...rest);
                };
                return w;
            };
            const lib = await import('/dist/map-jr-gl.dev.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px'}));
            const map = lib.createMap(el, {style, renderer: 'worker', attribution: false}), seen = [];
            map.state.subscribe(s => s.renderer, r => seen.push(r));
            await wait(12000);
            const out = {renderer: map.state.get().renderer, seen, held: heldAt === -1, fellBack: warnings.filter(w => /E798/.test(w))};
            map.destroy(); console.warn = warn; window.Worker = Real;
            return out;
        });
        check(name, out.renderer === 'worker' && out.held && !out.seen.includes('main') && out.fellBack.length === 0, JSON.stringify(out));
        }
    } catch (e) { check('a worker map whose engine answers late after its first frame was watched', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// The style sheet goes into the root node of the container (#47): a map in a shadow root has styled controls, also when
// its container is attached to the shadow root after the map is made. A page with `style-src 'nonce-x'` and the option
// `nonce: 'x'` has styled controls, with a constructed style sheet and with a `<style>` element (no adoptedStyleSheets).
{
    const styled = async ({csp, adopt = true, shadow}) => {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            if (csp) await page.route(`${origin}/csp-page`, r => r.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': csp}, body: '<!doctype html><title>csp</title><body></body>'}));
            if (!adopt) await page.addInitScript(() => { delete Document.prototype.adoptedStyleSheets; delete ShadowRoot.prototype.adoptedStyleSheets; });
            await page.goto(csp ? `${origin}/csp-page` : `${origin}/bench`);
            return await page.evaluate(async ({shadow}) => {
                const lib = await import('/dist/map-jr-gl.js'), wait = ms => new Promise(r => setTimeout(r, ms));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
                const box = () => Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'});
                const parent = () => { const h = document.body.appendChild(document.createElement('div')); return shadow ? h.attachShadow({mode: 'open'}) : h; };
                const look = (el, pin) => ({container: getComputedStyle(el).position, corner: getComputedStyle(el.querySelector('.map-jr-ctrl-bottom-right')).position, pin: pin && getComputedStyle(pin.querySelector('svg')).display});
                const el = parent().appendChild(box()), pin = el.appendChild(lib.defaultPin());
                const host = lib.createMap(el, {style, renderer: 'main', nonce: 'x'});
                const out = {first: look(el, pin)};
                if (shadow) {
                    // (A container that is not in a document when the map is made.)
                    const later = box(), second = lib.createMap(later, {style, renderer: 'main', nonce: 'x'});
                    parent().appendChild(later);
                    await wait(300);
                    out.later = look(later);
                    second.destroy();
                }
                host.destroy();
                return out;
            }, {shadow});
        } finally { await page.close(); }
    };
    const ok = l => l && l.container === 'relative' && l.corner === 'absolute' && (l.pin === undefined || l.pin === 'block');
    try {
        const r = await styled({shadow: true});
        check('a map in a shadow root has styled controls, also when its container is attached later (#47)', ok(r.first) && ok(r.later), JSON.stringify(r));
        const n = await styled({csp: "style-src 'nonce-x'"});
        check("a page with style-src 'nonce-x' has styled controls and a styled pin (#47)", ok(n.first), JSON.stringify(n));
        const e = await styled({csp: "style-src 'nonce-x'", adopt: false});
        check("a page with style-src 'nonce-x' and no adoptedStyleSheets has styled controls with nonce: 'x' (#47)", ok(e.first), JSON.stringify(e));
        // #2435: the sheet of a map without a nonce is blocked and stays in the root. A later map with a nonce replaces it.
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            await page.route(`${origin}/csp-page`, r => r.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': "style-src 'nonce-x'"}, body: '<!doctype html><title>csp</title><body></body>'}));
            await page.addInitScript(() => { delete Document.prototype.adoptedStyleSheets; delete ShadowRoot.prototype.adoptedStyleSheets; });
            await page.goto(`${origin}/csp-page`);
            const two = await page.evaluate(async () => {
                const lib = await import('/dist/map-jr-gl.js');
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
                const make = nonce => { const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'})); return {el, map: lib.createMap(el, {style, renderer: 'main', ...nonce && {nonce}})}; };
                const a = make(), b = make('x');
                const out = {corner: getComputedStyle(b.el.querySelector('.map-jr-ctrl-bottom-right')).position, sheets: document.querySelectorAll('#map-jr-control-css').length};
                a.map.destroy(); b.map.destroy();
                return out;
            });
            check("a map with nonce: 'x' after a map without one has styled controls when style-src blocked the first sheet (#2435)", two.corner === 'absolute' && two.sheets === 1, JSON.stringify(two));
        } finally { await page.close(); }
        // #2512: the styles() control adds its fallback sheet to the root of the map, and a map with a nonce replaces a blocked one.
        const page2 = await browser.newPage({viewport: {width: 600, height: 400}});
        try {
            await page2.route(`${origin}/csp-page`, r => r.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': "style-src 'nonce-x'"}, body: '<!doctype html><title>csp</title><body></body>'}));
            await page2.addInitScript(() => { delete Document.prototype.adoptedStyleSheets; delete ShadowRoot.prototype.adoptedStyleSheets; });
            await page2.goto(`${origin}/csp-page`);
            const res = await page2.evaluate(async () => {
                const lib = await import('/dist/map-jr-gl.js'), {styles} = await import('/dist/controls.js');
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
                const entries = [{label: 'A', style}];
                const until = async f => { for (const end = Date.now() + 15000; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 30)); return f(); };
                const make = (parent, nonce) => { const el = parent.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'})); return {el, map: lib.createMap(el, {style, renderer: 'main', controls: [styles({entries})], ...nonce && {nonce}})}; };
                const pos = async m => { await until(() => m.el.querySelector('.map-jr-styles')); return getComputedStyle(m.el.querySelector('.map-jr-styles')).position; };
                const host = document.body.appendChild(document.createElement('div')), root = host.attachShadow({mode: 'open'});
                const s = make(root, 'x'), a = make(document.body), b = make(document.body, 'x');
                const out = {shadow: await pos(s), shadowSheet: !!root.getElementById('map-jr-styles-css'), blocked: await pos(a), nonce: await pos(b), sheets: document.querySelectorAll('#map-jr-styles-css').length};
                s.map.destroy(); a.map.destroy(); b.map.destroy();
                return out;
            });
            check("a styles() control in a shadow root is styled and has its sheet in that root (#2512)", res.shadow === 'relative' && res.shadowSheet, JSON.stringify(res));
            check("a styles() control of a map with nonce: 'x' after a map without one is styled when style-src blocked the first sheet (#2512)", res.nonce === 'relative' && res.sheets === 1, JSON.stringify(res));
        } finally { await page2.close(); }
    } catch (e) { check('the style sheet in a shadow root and with a nonce was checked', false, String(e.message).split('\n')[0]); }
}
// #2763: a page with `require-trusted-types-for 'script'`. In both entries the pin, the controls and the attribution
// show, the workers start and load the part for GeoJSON, and the compat Popup.setHTML uses the policy of
// setTrustedTypesPolicy (without one, the browser refuses the string).
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    const refused = [], tt = /trusted ?type|TrustedHTML|TrustedScriptURL/i;
    page.on('console', m => { if (tt.test(m.text())) refused.push(m.text().slice(0, 160)); });
    page.on('pageerror', e => { if (tt.test(e.message)) refused.push(e.message.slice(0, 160)); });
    try {
        await page.route(`${origin}/tt-page`, r => r.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': "require-trusted-types-for 'script'"}, body: '<!doctype html><title>tt</title><body></body>'}));
        // (#2895: a script of importScriptInWorkers runs in the tile workers, which have the CSP of the page.)
        await page.route(`${origin}/tt-script.js`, r => r.fulfill({contentType: 'text/javascript', body: 'new BroadcastChannel("tt-script").postMessage(1);'}));
        await page.goto(`${origin}/tt-page`);
        const out = await page.evaluate(async () => {
            if (!window.trustedTypes) return {skip: true};
            const seen = [];
            document.addEventListener('securitypolicyviolation', e => seen.push(`${e.violatedDirective} ${e.sample}`));
            // (Whether a worker can render: the probe needs a policy of its own on this page.)
            const probe = trustedTypes.createPolicy('probe', {createScriptURL: s => s});
            const gl = await new Promise(resolve => {
                const w = new Worker(probe.createScriptURL(URL.createObjectURL(new Blob(['postMessage(typeof OffscreenCanvas !== "undefined" && !!new OffscreenCanvas(1, 1).getContext("webgl2"))'], {type: 'text/javascript'}))));
                w.onmessage = e => { resolve(e.data); w.terminate(); }; w.onerror = e => { e.preventDefault(); resolve(e.message); };
            });
            const lib = await import('/dist/map-jr-gl.js'), compat = await import('/dist/map-jr-gl-maplibre-compat.js'), {navigation} = await import('/dist/controls.js');
            const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
            const style = {version: 8, sources: {p: {type: 'geojson', data, attribution: '<a href="https://example.com/">Example</a>'}}, layers: [{id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 20}}]};
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const until = async f => { for (const end = Date.now() + 15000; !f() && Date.now() < end;) await new Promise(r => setTimeout(r, 50)); return f(); };
            const look = el => ({nav: el.querySelectorAll('.map-jr-ctrl-zoom-in svg').length, link: el.querySelector('.map-jr-ctrl-attrib-inner a')?.href ?? null});
            const el = box(), host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 2}, controls: [navigation()]});
            await until(() => host.state.get().idle && look(el).nav);
            const main = {...look(el), pin: !!lib.defaultPin().querySelector('svg path'), renderer: host.state.get().renderer, found: (await host.queryFeatures([0, 0], {layers: ['c']})).length, refused: seen.splice(0)};
            let ran = 0, scriptError = '';
            new BroadcastChannel('tt-script').onmessage = () => ran++;
            if (main.renderer === 'worker') {
                try { await Promise.race([lib.importScriptInWorkers('/tt-script.js'), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 15000))]); } catch (e) { scriptError = String(e.message).slice(0, 200); }
                await until(() => ran > 0);
            }
            main.script = {ran: ran > 0, error: scriptError};
            host.destroy();
            const el2 = box(), map = new compat.Map({container: el2, style, center: [0, 0], zoom: 2});
            map.addControl(new compat.NavigationControl());
            await new Promise(r => map.once('idle', r));
            const marker = new compat.Marker().setLngLat([0, 0]).addTo(map);
            let bare = '';
            try { new compat.Popup().setHTML('<b>x</b>'); } catch (e) { bare = `${e.name}: ${e.message}`; }
            compat.setTrustedTypesPolicy(trustedTypes.createPolicy('test-page', {createHTML: s => s, createScriptURL: s => s}));
            const popup = new compat.Popup().setLngLat([0, 0]).setHTML('<b>Hello</b>').addTo(map);
            const comp = {...look(el2), pin: !!marker.getElement().querySelector('svg path'), bare, html: popup.getElement().querySelector('b')?.textContent ?? null,
                found: map.queryRenderedFeatures([150, 100], {layers: ['c']}).length, renderer: map.renderer};
            map.remove();
            // A policy of the page that refuses the attribution: the map loads and shows no attribution, with one warning.
            const warned = [], warn = console.warn;
            console.warn = (...a) => { warned.push(String(a[0])); warn(...a); };
            compat.setTrustedTypesPolicy(trustedTypes.createPolicy('refuses', {createHTML: s => { if (s.includes('example.com')) throw new Error('refused'); return s; }, createScriptURL: s => s}));
            const el3 = box(), map3 = new compat.Map({container: el3, style, center: [0, 0], zoom: 2});
            const loaded = await Promise.race([new Promise(r => map3.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
            const refuses = {loaded, ...look(el3), warned: warned.filter(w => /E12763/.test(w)).length};
            console.warn = warn;
            compat.setTrustedTypesPolicy(undefined);
            map3.remove();
            return {gl, main, comp, refuses};
        });
        if (out.skip) skip("a page with require-trusted-types-for 'script' (#2763)", `${browserName} has no Trusted Types`);
        else {
            const ok = s => s.nav === 1 && s.link === 'https://example.com/' && s.pin && s.found >= 1 && s.renderer === (out.gl ? 'worker' : 'main');
            // (The one refusal that is expected is that of the setHTML of a string without a policy: the console has it too.)
            check("a page with require-trusted-types-for 'script': the main entry shows its pin, controls and attribution and starts its workers (#2763)", ok(out.main) && !out.main.refused.length && refused.length <= 1, JSON.stringify({...out.main, console: refused}));
            check("a page with require-trusted-types-for 'script': importScriptInWorkers runs its script in the tile workers (#2895)", out.main.renderer !== 'worker' || (out.main.script.ran && !out.main.script.error), JSON.stringify(out.main.script));
            check("a page with require-trusted-types-for 'script': the compat entry shows its marker, controls and attribution, and Popup.setHTML uses the policy of setTrustedTypesPolicy (#2763)",
                ok(out.comp) && out.comp.bare.startsWith('TypeError: [map-jr-gl] E2763 ') && out.comp.html === 'Hello', JSON.stringify(out.comp));
            check("a page with require-trusted-types-for 'script' and a policy that refuses the attribution: the map loads without it and warns once (#2763)",
                out.refuses.loaded && out.refuses.nav === 0 && out.refuses.link === null && out.refuses.warned === 1, JSON.stringify(out.refuses));
        }
    } catch (e) { check("the maps of a page with require-trusted-types-for 'script' were checked (#2763)", false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// #828: a map in an open shadow root. The focus moves into a popup that opens and returns to the map after Escape, from
// the close button and from a button in the content (#832), and the fullscreen control shows its state.
{
    const page = await browser.newPage({viewport: {width: 600, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), {fullscreen} = await import('/dist/controls.js');
            const root = document.body.appendChild(document.createElement('div')).attachShadow({mode: 'open'});
            const el = root.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            window.shadowMap = {root, host: lib.createMap(el, {style, renderer: 'main', controls: [fullscreen()]})};
            await new Promise(r => setTimeout(r, 500));
        });
        const focus = await page.evaluate(async () => {
            const {root, host} = window.shadowMap, wait = ms => new Promise(r => setTimeout(r, ms)), canvas = host._map.getCanvas();
            const key = el => el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, composed: true, cancelable: true}));
            const lngLat = host.state.get().view.center, out = {};
            for (const where of ['close', 'content']) {
                const content = document.createElement('div'), button = content.appendChild(document.createElement('button'));
                button.textContent = 'In the content';
                const popup = host.overlay(content, {lngLat, popup: true, onClose() { popup.remove(); }});
                await wait(300);
                const box = content.closest('.map-jr-popup');
                const target = where === 'close' ? box.querySelector('.map-jr-popup-close-button') ?? box.querySelector('button') : button;
                target.focus();
                key(target);
                await wait(500);
                out[where + 'Back'] = root.activeElement === canvas;
            }
            // (The focus moves into a popup that Enter on its marker opens. overlay() has no marker with a popup, so the
            // compat entry makes it, in the same shadow root.)
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), el = root.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const map = new compat.Map({container: el, style: {version: 8, sources: {}, layers: []}});
            await wait(300);
            const marker = new compat.Marker().setLngLat([0, 0]).setPopup(new compat.Popup().setHTML('<button>Inside</button>')).addTo(map);
            marker.getElement().focus();
            marker.getElement().dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, composed: true, cancelable: true}));
            await wait(300);
            out.into = root.activeElement?.textContent === 'Inside';
            map.remove();
            return out;
        });
        check('[main] a map in a shadow root: the focus moves into a popup and returns to the map after Escape, from the close button and from the content (#828)',
            focus.into && focus.closeBack && focus.contentBack, JSON.stringify(focus));
        const pressed = () => page.evaluate(() => window.shadowMap.root.querySelector('.map-jr-ctrl-fullscreen').getAttribute('aria-pressed'));
        await page.click('.map-jr-ctrl-fullscreen');
        await page.waitForTimeout(500);
        const on = await pressed();
        await page.click('.map-jr-ctrl-fullscreen');
        await page.waitForTimeout(500);
        const off = await pressed();
        check('[main] a map in a shadow root: the fullscreen control shows its state (#828)', on === 'true' && off === 'false', JSON.stringify({on, off}));
        await page.evaluate(() => window.shadowMap.host.destroy());
    } catch (e) { check('a map in a shadow root was checked for focus and fullscreen (#828)', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// #1252: configure({tileWorkers}) after the tile workers exist has no effect, and the development build warns once (#2133).
{
    const page = await browser.newPage();
    try {
        await page.route(`${origin}/blank-page`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>blank</title><body></body>'}));
        await page.goto(`${origin}/blank-page`);
        const r = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.dev.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            lib.configure({tileWorkers: 1});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const host = lib.createMap(el, {style: await (await fetch('/style.json')).json(), renderer: 'main', attribution: false});
            for (let i = 0; i < 200 && !host.state.get().loaded; i++) await wait(50);
            // (Another workerUrl makes a new pool for the next map, so its count is not ignored.)
            lib.configure({workerUrl: '/dist/map-jr-gl-worker.js?other', tileWorkers: 4});
            const other = warns.length;
            lib.configure({workerUrl: undefined, tileWorkers: 1});
            lib.configure({tileWorkers: 2});
            lib.configure({tileWorkers: 3});
            console.warn = warn;
            host.destroy();
            return {other, warns: warns.filter(w => w.startsWith('[map-jr-gl] E1630 configure(): tileWorkers'))};
        });
        check('configure({tileWorkers}) with another count while tile workers exist warns once, the same count does not warn, and a call with another workerUrl does not warn (#1252)', r.warns.length === 1 && r.other === 0, JSON.stringify(r));
    } finally { await page.close(); }
}
// #3064: a tileWorkers that is not a positive integer warns once in the development build and the map uses the default count.
{
    const page = await browser.newPage();
    try {
        await page.route(`${origin}/blank-page`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>blank</title><body></body>'}));
        await page.goto(`${origin}/blank-page`);
        const r = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.dev.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            const style = await (await fetch('/style.json')).json(), out = {};
            for (const v of [NaN, 0, -1, 2.5]) {
                warns.length = 0;
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const host = lib.createMap(el, {style, renderer: 'main', attribution: false, tileWorkers: v});
                for (let i = 0; i < 200 && !host.state.get().loaded; i++) await wait(50);
                out[String(v)] = {loaded: !!host.state.get().loaded, warns: warns.filter(w => w.includes('tileWorkers')).length};
                host.destroy(); el.remove();
            }
            warns.length = 0; lib.configure({tileWorkers: NaN}); out.configure = warns.filter(w => w.includes('E3064')).length;
            lib.configure({tileWorkers: undefined});
            console.warn = warn;
            return out;
        });
        check('tileWorkers NaN, 0, -1 and 2.5 each give one message that names tileWorkers and the map loads (#3064)', Object.entries(r).every(([k, v]) => k === 'configure' ? v === 1 : v.loaded && v.warns === 1), JSON.stringify(r));
    } finally { await page.close(); }
}
// #2998: the tile workers live 3 s after the last map was removed, so that a map created in that time takes them and
// starts no worker. A pool that a map with another worker URL or count replaces ends at once.
{
    const page = await browser.newPage();
    try {
        await page.route(`${origin}/blank-page`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>blank</title><body></body>'}));
        await page.addInitScript(() => {
            const Real = window.Worker;
            window.counts = {started: 0, ended: 0};
            window.Worker = function (...a) { const w = new Real(...a), end = w.terminate.bind(w); window.counts.started++; w.terminate = () => { window.counts.ended++; end(); }; return w; };
        });
        await page.goto(`${origin}/blank-page`);
        const r = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), wait = ms => new Promise(r => setTimeout(r, ms)), style = await (await fetch('/style.json')).json();
            const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)), c = window.counts, at = () => ({...c});
            const make = () => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const host = lib.createMap(el, {style, renderer: 'main', attribution: false});
                return {host, el, done: async () => { for (let i = 0; i < 200 && !host.state.get().loaded; i++) await wait(50); return host.state.get().loaded; }, remove: () => { host.destroy(); el.remove(); }};
            };
            const a = make(), loaded = [await a.done()];
            const first = at();
            a.remove();
            await wait(300);
            // A map 300 ms after the removal takes the workers; one that is removed starts a new period of 3 s.
            const b = make();
            loaded.push(await b.done());
            const reused = at();
            await wait(1500);
            b.remove();
            await wait(2000);
            const kept = at();
            await wait(2000);
            const later = at();
            // A pool that waits to end, and a map with another count: the old pool ends at once.
            const c1 = make();
            loaded.push(await c1.done());
            c1.remove();
            lib.configure({tileWorkers: 1});
            const d = make();
            loaded.push(await d.done());
            const recount = at();
            // A map with another worker URL replaces the pool, and the last map of the old pool ends it at once.
            lib.configure({workerUrl: '/dist/map-jr-gl-worker.js?other'});
            const e = make();
            loaded.push(await e.done());
            d.remove();
            await wait(200);
            const replaced = at();
            e.remove();
            lib.configure({tileWorkers: undefined, workerUrl: undefined});
            return {n, loaded, first, reused, kept, later, recount, replaced};
        });
        const {n, first, reused, kept, later, recount, replaced} = r;
        check('a map created 300 ms after the last map was removed starts no tile worker, and the workers end 3 s after the last removal with no map (#2998)',
            r.loaded.every(Boolean) && first.started === n && first.ended === 0 && reused.started === n && reused.ended === 0 && kept.ended === 0 && later.ended === n, JSON.stringify(r));
        check('a pool that waits to end ends at once for a map with another tileWorkers, and a pool that a map with another workerUrl replaced ends at its last removal (#2998)',
            recount.started === later.started + n + 1 && recount.ended === later.ended + n && replaced.started === recount.started + 1 && replaced.ended === recount.ended + 1, JSON.stringify(r));
    } catch (e) { check('the test of the tile workers kept after the last map was removed was completed (#2998)', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// A touch screen gets buttons of 44px, as docs/reference/css.md says for `--map-control-size`, in both entries (#639). (A blank
// page: /bench loads the CSS of MapLibre GL JS, which sets the size of the buttons itself.)
{
    const context = await browser.newContext({viewport: {width: 600, height: 400}, hasTouch: true, isMobile: true});
    const page = await context.newPage();
    try {
        await page.route(`${origin}/blank-page`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>blank</title><body></body>'}));
        await page.goto(`${origin}/blank-page`);
        const sizes = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), {navigation} = await import('/dist/controls.js'), compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const wait = ms => new Promise(r => setTimeout(r, ms)), style = {version: 8, sources: {}, layers: []};
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const size = b => b && `${getComputedStyle(b).width} ${getComputedStyle(b).height}`;
            const el = box(), host = lib.createMap(el, {style, renderer: 'main', controls: [navigation()]});
            let b = null;
            for (let i = 0; i < 50 && !(b = el.querySelector('.map-jr-ctrl-zoom-in')); i++) await wait(50);
            const out = {coarse: matchMedia('(pointer: coarse)').matches, main: size(b)};
            host.destroy();
            const el2 = box(), m = new compat.Map({container: el2, attributionControl: false, center: [0, 0], zoom: 1, style});
            m.addControl(new compat.NavigationControl());
            out.compat = size(el2.querySelector('.map-jr-ctrl-zoom-in'));
            m.remove();
            return out;
        });
        check('a touch screen gets buttons of 44px in both entries (#639)', sizes.coarse && sizes.main === '44px 44px' && sizes.compat === '44px 44px', JSON.stringify(sizes));
    } catch (e) { check('the size of the buttons on a touch screen was checked', false, String(e.message).split('\n')[0]); }
    finally { await context.close(); }
}
// circle-pitch-alignment and circle-pitch-scale (#567). One circle of radius 20 is behind the centre of a map with a
// pitch of 60 degrees, where the map is drawn at about 0.8 of its size at the centre. The size of the dark box on the
// screen says how the circle is drawn.
if ((only ?? 'main') === 'main') {
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const spec = paint => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                data: {pts: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0.0824]}}]}},
                layers: [{id: 'dot', type: 'circle', source: 'pts', paint: {'circle-radius': 20, 'circle-color': '#000', ...paint}}],
                initialView: {center: [0, 0], zoom: 10, pitch: 60}, renderer: 'main', attribution: false});
            const host = lib.createMap(el, spec({}));
            window.circle = async paint => { host.update(spec(paint)); await new Promise(r => setTimeout(r, 600)); };
            await new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
        });
        const box = async paint => {
            await page.evaluate(paint => window.circle(paint), paint);
            const b64 = (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 300}})).toString('base64');
            return page.evaluate(async b64 => {
                const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
                const c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(400, 300) : Object.assign(document.createElement('canvas'), {width: 400, height: 300})).getContext('2d'); c.drawImage(img, 0, 0, 400, 300);
                const d = c.getImageData(0, 0, 400, 300).data;
                let x0 = 400, x1 = -1, y0 = 300, y1 = -1;
                for (let y = 0; y < 300; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4] < 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                return [x1 - x0 + 1, y1 - y0 + 1];
            }, b64);
        };
        const near = (v, to) => Math.abs(v - to) <= 2.5;
        const usual = await box({}), viewport = await box({'circle-pitch-scale': 'viewport'});
        const flat = await box({'circle-pitch-alignment': 'map'}), flatViewport = await box({'circle-pitch-alignment': 'map', 'circle-pitch-scale': 'viewport'});
        check('a circle behind the centre of a pitched map is smaller, and circle-pitch-scale: viewport keeps its size (#567)',
            near(usual[0], 32.5) && near(usual[1], 32.5) && near(viewport[0], 40) && near(viewport[1], 40), JSON.stringify({usual, viewport}));
        check('circle-pitch-alignment: map draws the circle on the map, with either circle-pitch-scale (#567)',
            near(flat[0], 32.5) && flat[1] < flat[0] * 0.6 && flat[1] > 5 && near(flatViewport[0], 40) && flatViewport[1] < flatViewport[0] * 0.6 && flatViewport[1] > 5, JSON.stringify({flat, flatViewport}));
    } catch (e) { check('circle-pitch-alignment and circle-pitch-scale were checked', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// circle-pitch-alignment: map on the globe (#1825). As in MapLibre GL JS, the circle lies in the plane that touches the
// sphere at its center, and its radius is an angle (60 px at zoom 1 is 21 degrees). A circle at latitude 45 is then
// 98 x 59 px in this view (measured). Offset in Mercator units, as before the fix, it was 110 x 69 px: it reached
// farther toward the pole and along the parallel, toward the edge of the globe.
if ((only ?? 'main') === 'main') {
    const page = await browser.newPage({viewport: {width: 400, height: 400}});
    try {
        await page.goto(`${origin}/bench`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                data: {pts: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 45]}}]}},
                layers: [{id: 'dot', type: 'circle', source: 'pts', paint: {'circle-radius': 60, 'circle-color': '#f00', 'circle-pitch-alignment': 'map'}}],
                projection: {type: 'globe'}, initialView: {center: [0, 0], zoom: 1}, renderer: 'main', attribution: false});
            await new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
        });
        const b64 = (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 400}})).toString('base64');
        const size = await page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, 400, 400).data;
            let x0 = 400, x1 = -1, y0 = 400, y1 = -1;
            for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4] > 192 && d[(y * 400 + x) * 4 + 1] < 64) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            return [x1 - x0 + 1, y1 - y0 + 1];
        }, b64);
        check('circle-pitch-alignment: map on the globe lies flat on the sphere and is foreshortened toward the edge (#1825)',
            Math.abs(size[0] - 98) <= 4 && Math.abs(size[1] - 59) <= 4, JSON.stringify(size));
    } catch (e) { check('circle-pitch-alignment: map on the globe was checked', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// The globe at zoom 2 over [0, 70] mixes tiles of zoom 2 and zoom 3, which meet near 66.5° N (#2558). A side of a
// tile next to a lower tile takes the points of that tile, so the background covers the seam. Before the fix, pixels
// of the page (magenta) showed through inside the globe along the seam.
if ((only ?? 'main') === 'main') {
    const page = await browser.newPage({viewport: {width: 800, height: 600}});
    try {
        await page.goto(`${origin}/bench`);
        await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:99;background:#f0f'}));
            const lines = {type: 'FeatureCollection', features: []};
            for (let lng = -180; lng < 180; lng += 10) lines.features.push({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: Array.from({length: 171}, (_, i) => [lng, -85 + i])}});
            const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]},
                data: {lines}, layers: [{id: 'l', type: 'line', source: 'lines', paint: {'line-color': '#00f'}}],
                projection: {type: 'globe'}, initialView: {center: [0, 70], zoom: 2}, renderer: 'main', attribution: false});
            await new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
        });
        const b64 = (await page.screenshot({clip: {x: 0, y: 0, width: 800, height: 600}})).toString('base64');
        const holes = await page.evaluate(async b64 => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: 800, height: 600}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, 800, 600).data, back = (x, y) => { const k = (y * 800 + x) * 4; return d[k] > 230 && d[k + 1] < 40 && d[k + 2] > 230; };
            // A hole is a pixel of the page with a pixel of the globe within 4 px on each of its four sides.
            const at = [];
            for (let y = 5; y < 595; y++) for (let x = 5; x < 795; x++) {
                if (!back(x, y)) continue;
                const near = (dx, dy) => [1, 2, 3, 4].some(s => !back(x + dx * s, y + dy * s));
                if (near(-1, 0) && near(1, 0) && near(0, -1) && near(0, 1)) at.push([x, y]);
            }
            let gray = 0;
            for (let k = 0; k < d.length; k += 4) if (d[k] > 190 && d[k] < 220 && d[k + 1] > 190 && d[k + 1] < 220) gray++;
            return {n: at.length, at: at.slice(0, 4), gray};
        }, b64);
        check('the globe shows no pinholes along the seam between tiles of zoom 2 and zoom 3 (#2558)', holes.n === 0 && holes.gray > 100000, JSON.stringify(holes));
    } catch (e) { check('the seam between tiles of zoom 2 and zoom 3 on the globe was checked', false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// The cap of the north pole above 85.05° is drawn by each tile of the top row as a fan of long thin triangles to the
// pole (#2664). At [0, 85], zoom 3, the pole is above the view, and two tiles that meet there left pixels of the page
// (magenta) between their fans. Each fan of an opaque layer now reaches a little past the sides of its tile. A raster of
// gray tiles and a background are checked, in both renderers. A raster with raster-opacity 0.5 draws the fans without
// the overlap, which it would show as darker lines: there the cap must have one color, and its holes are not counted.
for (const renderer of renderers) for (const kind of ['raster', 'background', 'raster 0.5']) {
    const page = await browser.newPage({viewport: {width: 800, height: 600}});
    try {
        await page.route(/\/pole-cap-2664\/\d+\/\d+\/\d+\.png/, route => route.fulfill({contentType: 'image/png', body: solidPNG(256, [0x88, 0x88, 0x88])}));
        await page.goto(`${origin}/bench`);
        await page.evaluate(async ({renderer, kind}) => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:99;background:#f0f'}));
            const style = kind !== 'background'
                ? {version: 8, sources: {r: {type: 'raster', tiles: [location.origin + '/pole-cap-2664/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0, 'raster-opacity': kind === 'raster' ? 1 : 0.5}}]}
                : {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#888'}}]};
            window.host2664 = lib.createMap(el, {style, projection: {type: 'globe'}, initialView: {center: [0, 85], zoom: 3}, renderer, attribution: false});
            await new Promise(r => { const off = window.host2664.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
        }, {renderer, kind});
        const b64 = (await page.screenshot({clip: {x: 0, y: 0, width: 800, height: 600}})).toString('base64');
        const holes = await page.evaluate(async ({b64, kind}) => {
            const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
            const c = Object.assign(document.createElement('canvas'), {width: 800, height: 600}).getContext('2d'); c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, 800, 600).data, back = (x, y) => { const k = (y * 800 + x) * 4; return d[k] > 230 && d[k + 1] < 40 && d[k + 2] > 230; };
            // A hole is a pixel of the page with a pixel of the globe within 4 px on each of its four sides. Only the
            // holes in the cap count here (the seams of tiles below 85.05° are #2663).
            const inCap = (x, y) => window.host2664.unproject({x, y})[1] > 85.06, at = [];
            for (let y = 5; y < 595; y++) for (let x = 5; x < 795; x++) {
                if (!back(x, y)) continue;
                const near = (dx, dy) => [1, 2, 3, 4].some(s => !back(x + dx * s, y + dy * s));
                if (near(-1, 0) && near(1, 0) && near(0, -1) && near(0, 1) && inCap(x, y)) at.push([x, y]);
            }
            // The points of a grid of 10 px in the cap, and those of them that have the color of the cap: gray, or gray
            // at half opacity over magenta (#c344c3).
            const want = kind === 'raster 0.5' ? [0xc3, 0x44] : [0x88, 0x88];
            let cap = 0, gray = 0;
            for (let y = 5; y < 595; y += 10) for (let x = 5; x < 795; x += 10) if (inCap(x, y)) { const k = (y * 800 + x) * 4; cap++; if (Math.abs(d[k] - want[0]) < 8 && Math.abs(d[k + 1] - want[1]) < 8) gray++; }
            // The pixels of the cap that a semi-transparent raster drew twice: darker than #c344c3.
            let twice = 0;
            if (kind === 'raster 0.5') for (let y = 5; y < 595; y++) for (let x = 5; x < 795; x++) { const k = (y * 800 + x) * 4; if (d[k] < 0xc3 - 12 && d[k + 1] > 0x44 + 12 && inCap(x, y)) twice++; }
            return {n: kind === 'raster 0.5' ? 0 : at.length, at: at.slice(0, 4), cap, gray, twice};
        }, {b64, kind});
        check(`${renderer}: the ${kind} on the globe fills the cap of the pole at [0, 85], zoom 3, once (#2664)`, holes.n === 0 && holes.twice === 0 && holes.cap > 1000 && holes.gray === holes.cap, JSON.stringify(holes));
    } catch (e) { check(`${renderer}: the cap of the pole on the globe was checked (${kind})`, false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// A text-font stack without glyphs is a CSS family list (#927): each name is tried in order before fontFamily, and a
// generic family keyword stays unquoted. A label of narrow letters is about twice as wide in monospace as in a
// proportional font, so the width of the dark pixels says which font drew it. With the stack, the two missing names
// are skipped and the third, "monospace", draws. Before the fix only the first name was used, and it was quoted.
for (const renderer of renderers) {
    const page = await browser.newPage({viewport: {width: 400, height: 300}});
    try {
        await page.goto(`${origin}/bench`);
        await page.evaluate(async renderer => {
            const lib = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const spec = (font, field = 'iiiiiiiiiiii', spacing = 0) => ({style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]},
                data: {pts: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]}},
                layers: [{id: 'l', type: 'symbol', source: 'pts', layout: {'text-field': field, 'text-font': font, 'text-size': 20, 'text-letter-spacing': spacing}, paint: {'text-color': '#000'}}],
                initialView: {center: [0, 0], zoom: 2}, renderer, attribution: false, fontFamily: 'sans-serif'});
            const host = lib.createMap(el, spec(['No Such Font A']));
            const idle = () => new Promise(r => { const off = host.state.subscribe(s => s.idle, v => { if (v) { off(); r(); } }); setTimeout(r, 15000); });
            window.label = async (font, field, spacing) => { host.update(spec(font, field, spacing)); await new Promise(r => setTimeout(r, 300)); await idle(); await new Promise(r => setTimeout(r, 300)); };
        }, renderer);
        const width = async (font, field, spacing) => {
            await page.evaluate(a => window.label(...a), [font, field, spacing]);
            const b64 = (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 300}})).toString('base64');
            return page.evaluate(async b64 => {
                const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d'); c.drawImage(img, 0, 0, 400, 300);
                const d = c.getImageData(0, 0, 400, 300).data;
                let x0 = 400, x1 = -1;
                for (let y = 0; y < 300; y++) for (let x = 0; x < 400; x++) if (d[(y * 400 + x) * 4] < 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
                return x1 - x0 + 1;
            }, b64);
        };
        const sans = await width(['No Such Font A']), mono = await width(['monospace']), stack = await width(['No Such Font A', 'No Such Font B Bold', 'monospace']);
        check(`[${renderer}] text-font: an unquoted generic family and the later names of a stack are used before fontFamily (#927)`,
            sans > 10 && mono > sans * 1.5 && Math.abs(stack - mono) <= 3, JSON.stringify({sans, mono, stack}));
        // text-letter-spacing goes after each grapheme of a script that the canvas shapes, and not only of Latin, as in MapLibre
        // GL JS (#4322, #4379). At 20 px, 0.5 em is 10 px for each gap: Thai has 12 graphemes, Devanagari 3 and Hebrew 7.
        const gain = {};
        for (const [name, text, gaps] of [['thai', 'กรุงเทพมหานคร', 11], ['devanagari', 'नमस्ते', 2], ['hebrew', 'ירושלים', 6]]) {
            const plain = await width(['sans-serif'], text, 0), spaced = await width(['sans-serif'], text, 0.5);
            gain[name] = {plain, spaced, want: gaps * 10, ok: plain > 10 && Math.abs(spaced - plain - gaps * 10) <= 4};
        }
        check(`[${renderer}] text-letter-spacing spaces the graphemes of Thai, Devanagari and Hebrew, as in MapLibre GL JS (#4322, #4379)`,
            Object.values(gain).every(g => g.ok), JSON.stringify(gain));
        // destroy() before the map has loaded: toBlob() and queryFeatures() reject, as after the load (#4263).
        const early = await page.evaluate(async renderer => {
            // (This page has no window.t: it is the one of the text-font checks.)
            const lib = await import('/dist/map-jr-gl.dev.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const h = lib.createMap(el, {style, renderer, attribution: false});
            h.destroy(); el.remove();
            const limit = new Promise(r => setTimeout(r, 3000, 'pending'));
            const settle = p => Promise.race([p.then(() => 'resolved', e => String(e.message).slice(0, 40)), limit]);
            return {blob: await settle(h.toBlob()), query: await settle(h.queryFeatures())};
        }, renderer);
        check(`[${renderer}] toBlob() and queryFeatures() after destroy() before load reject (#4263)`,
            early.blob.startsWith('[map-jr-gl] E10044') && early.query.startsWith('[map-jr-gl] E10022'), JSON.stringify(early));
    } catch (e) { check(`[${renderer}] the text-font stack was checked`, false, String(e.message).split('\n')[0]); }
    finally { await page.close(); }
}
// (Chromium on 2026-11-19 printed 158 results with RENDERER=main and 94 with RENDERER=worker.)
tally((renderers.includes('main') ? 150 : 0) + (renderers.includes('worker') ? 89 : 0));
await browser.close();
process.exit(failed ? 1 : 0);
