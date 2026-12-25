// The checks of the demo map: the CSS of the controls, marker hover and click, easeTo, frames while the page is
// blocked, querySource, attribution, addImage. test/interact.mjs runs them in each renderer, on the page of the
// demo (see docs/development.md).
import {out, check, skip, settle, browser, origin} from './setup.mjs';
import {browserName, noWorkerRender} from '../launch.mjs';

export default async function demoMap({page, mode, workerCan}) {
    // As in MapLibre's CSS, the controls take the font of the map's container, and an interactive map shows `grab` (#211).
    const css = await page.evaluate(() => {
        const c = window.map.getContainer(), ctrl = c.querySelector('.map-jr-ctrl'), before = c.style.fontFamily;
        c.style.fontFamily = 'monospace';
        const r = {ctrl: ctrl && getComputedStyle(ctrl).fontFamily, cursor: getComputedStyle(window.map.getCanvas()).cursor};
        c.style.fontFamily = before;
        return r;
    });
    check(`[${mode}] controls inherit the container's font; the canvas shows grab`, css.ctrl === 'monospace' && css.cursor === 'grab', JSON.stringify(css));
    await hostileStylesheet({page, mode});
    // Marker hit testing and events.
    const pt = await page.evaluate(() => window.map.project([-74.0060, 40.7127]));
    await page.mouse.move(pt.x, pt.y - 20);
    await page.waitForTimeout(300);
    check(`[${mode}] marker hover sets pointer cursor`, await page.evaluate(() => window.map.getCanvas().style.cursor) === 'pointer');
    await page.screenshot({path: `${out}/hover-${mode}.png`, clip: {x: pt.x - 80, y: pt.y - 90, width: 160, height: 120}});
    await page.mouse.click(pt.x, pt.y - 20);
    // (The pin is a feature of a symbol layer, and the answer to the click is a promise.)
    const clicked = await page.waitForFunction(() => window.lastMarkerClick, null, {timeout: 5000}).then(h => h.jsonValue(), () => null);
    check(`[${mode}] marker click reports the marker`, clicked === '3', String(clicked));

    // Rotation and animated camera.
    // (The camera is read at the `moveend` of the ease. On a loaded runner the frames of the ease can end later than a
    // fixed wait: with CPU_THROTTLE=4 the worker renderer had the camera of the middle of the ease, or of its start, 900 ms
    // after the call; #3613.)
    const cam = await page.evaluate(() => new Promise(done => {
        const m = window.map, read = () => done([m.getBearing(), m.getZoom()]);
        m.easeTo({bearing: 40, zoom: 15, duration: 300});
        m.once('moveend', read);
        setTimeout(read, 20000);
    }));
    check(`[${mode}] easeTo reaches target`, Math.abs(cam[0] - 40) < 0.01 && Math.abs(cam[1] - 15) < 0.01, JSON.stringify(cam));

    // Frames produced while the page's own thread is blocked, mid-animation. The block must be long for the pace of
    // the worker: with software WebGL on a loaded machine a frame takes up to a second (#4221). Chromium hands over
    // the first two frames of an animation almost together (0 to 30 ms apart where a frame takes 200 to 900 ms), so
    // the pace is the longest of the four gaps after them, and not the first gap, which made the block shorter than
    // two frames (#5159). The block is six such gaps (1 to 10 s). It is a synchronous request that the server answers
    // late (a new URL each time, because the tile can be cached): a busy loop takes a core from the software WebGL.
    // The frames that the worker made during the block arrive as messages after it, before the next animation frame
    // of the page, which is requested at the end of the block so that it runs after the frame that the main renderer
    // draws first. If no frame has arrived yet, the first one is awaited. An engine that waits for the page has at
    // most two frames in a block of any length (one on the way and one more), so the worker must reach three. (CI
    // runs each renderer in its own job, so a comparison with the count of the main renderer passed with one frame.)
    // A block with fewer is repeated, up to three times, because the load of the machine can rise after the pace was
    // measured.
    const frames = await page.evaluate(async worker => {
        const m = window.map, stamps = [], onMove = () => stamps.push(performance.now()), blocks = window.blockInfo = [];
        const waitFor = (test, ms) => new Promise(r => { const t0 = performance.now(), poll = () => test() || performance.now() - t0 > ms ? r() : setTimeout(poll, 10); poll(); });
        let frames = 0;
        m.on('move', onMove);
        for (let run = 0; run < (worker ? 3 : 1) && frames < 3; run++) {
            stamps.length = 0;
            m.easeTo({center: run % 2 ? [-74.006, 40.7127] : [-73.99, 40.72], duration: 60000});
            await waitFor(() => stamps.length >= 6, 15000);
            const start = stamps.length, gaps = stamps.slice(2).map((t, i) => t - stamps[i + 1]), pace = Math.max(0, ...gaps);
            const t0 = performance.now(), request = new XMLHttpRequest();
            request.open('GET', `/tiles/0/0/0.pbf?delay=${Math.round(Math.min(10000, Math.max(1000, 6 * pace)))}&at=${t0}`, false);
            request.send();
            const block = performance.now() - t0;
            await new Promise(r => requestAnimationFrame(r));
            await waitFor(() => stamps.length > start, 5000);
            frames = stamps.length - start;
            blocks.push({frames, before: start, pace: Math.round(pace), block: Math.round(block)});
        }
        m.off('move', onMove);
        m.jumpTo({center: [-73.99, 40.72]});
        return frames;
    }, mode === 'worker');
    const blocks = JSON.stringify(await page.evaluate(() => window.blockInfo));
    console.log(`INFO  [${mode}] camera frames rendered during a main-thread block: ${frames} ${blocks}`);
    // (In Firefox the measurements show that a blocked page also stops the frames of a worker: 1 frame, as on the main thread.)
    if (mode === 'worker' && (!workerCan || browserName === 'firefox')) console.log(`INFO  [worker] not tested in this browser: keeps animating while the main thread is blocked (${frames} frames)`);
    else if (mode === 'worker') check('[worker] keeps animating while the main thread is blocked', frames >= 3, `${frames} frames ${blocks}`);

    // #4931: while a worker map eases for 6 s, the GPU stays within a few frames of its engine, so that a new map of the
    // page gets its WebGL context. In Firefox with software GL the engine of the demo map queued about 300 frames for the
    // GPU in a 6 s ease, and the context of a new worker came 7 to 23 s after it was asked for, when the GPU had drawn
    // them: a new map waited as long for its first frame (#4350). The engine now waits for the GPU (`gpuBehind` in
    // engine.ts). A worker with a context of its own, made before the ease, sends one small piece of GPU work at a time
    // (a clear and a readPixels), and each answer comes when the GPU has done what was queued before it. The check counts
    // the frames that the map reports while one piece waits. In Firefox without the fence the longest wait of an ease was
    // 173 to 219 frames, and with the fence it is at most 2. In Chromium it is at most 3, also with CPU_THROTTLE=6 and two
    // CPU burners, and with the GPU process on one busy core.
    // (Until #4999 the check compared the time of the context of a new worker with the planned end of the ease. In
    // Chromium the creation of a context waits several times for the GPU, each time behind the frame that the GPU draws,
    // so that where software GL is slow the context came after the end of the ease with a GPU 1 to 3 frames behind, and
    // with the main renderer too. The time of that context is in the detail.)
    if (mode === 'worker' && workerCan) {
        const order = await page.evaluate(async () => {
            const m = window.map, waitFor = (test, ms) => new Promise(r => { const t0 = performance.now(), poll = () => test() || performance.now() - t0 > ms ? r() : setTimeout(poll, 50); poll(); });
            // (The ease of the check before can still run: its end must not count as the end of this one.)
            if (m.isMoving()) await new Promise(r => { m.once('moveend', r); m.stop(); setTimeout(r, 5000); });
            const before = {center: m.getCenter(), zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch()};
            const gpuSrc = 'const gl = new OffscreenCanvas(8, 8).getContext("webgl2"); onmessage = () => { gl.clear(gl.COLOR_BUFFER_BIT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); postMessage(0); }';
            const gpuUrl = URL.createObjectURL(new Blob([gpuSrc], {type: 'text/javascript'})), gpu = new Worker(gpuUrl);
            const ready = await Promise.race([new Promise(r => { gpu.onmessage = () => r(true); gpu.postMessage(0); }), new Promise(r => setTimeout(r, 15000, false))]);
            // (The ease of the start view of the demo over Manhattan at zoom 14.3 is one that queued frames; one at zoom 15
            // queued fewer.)
            m.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0});
            await waitFor(() => m.areTilesLoaded() && !m.isMoving(), 15000);
            const t0 = performance.now(), at = {}, renders = [], trips = [], now = () => Math.round(performance.now() - t0);
            const onRender = () => renders.push(now());
            m.on('render', onRender);
            m.easeTo({center: [-73.99, 40.72], duration: 6000});
            // (One piece of work at a time, from the start of the ease to its end. The last one is awaited after the end.)
            let tripDone = Promise.resolve();
            const trip = () => { if (at.moveend !== undefined || !ready) return; const sent = now(); tripDone = new Promise(r => { gpu.onmessage = () => { trips.push([sent, now()]); r(); setTimeout(trip, 50); }; }); gpu.postMessage(0); };
            const ended = new Promise(r => m.once('moveend', () => r(at.moveend = now())));
            trip();
            // (A new worker asks for a context when the ease has drawn two frames.)
            await new Promise(r => { const f = () => { if (renders.length >= 2) { m.off('render', f); r(); } }; m.on('render', f); setTimeout(r, 5000); });
            const src = 'onmessage = () => { const gl = new OffscreenCanvas(8, 8).getContext("webgl2"); gl.clear(gl.COLOR_BUFFER_BIT); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); postMessage(0); }';
            const url = URL.createObjectURL(new Blob([src], {type: 'text/javascript'})), w = new Worker(url);
            const context = new Promise(r => { w.onmessage = () => r(at.context = now()); });
            at.asked = now();
            w.postMessage(0);
            const late = new Promise(r => setTimeout(r, 40000, 'late'));
            at.timedOut = await Promise.race([Promise.all([ended, context]).then(() => tripDone), late]) === 'late' || undefined;
            m.off('render', onRender);
            w.terminate(); URL.revokeObjectURL(url); gpu.terminate(); URL.revokeObjectURL(gpuUrl);
            m.jumpTo(before);
            // (The frames of a piece of work are the `render` events between the time that it was sent and its answer.)
            const behind = trips.map(([a, b]) => renders.filter(t => t > a && t <= b).length);
            return {ready, renders: renders.length, trips: trips.length, behind: Math.max(...behind), ...at, lastTrip: trips.at(-1)};
        });
        // (A reading needs the worker of the work, the frames of an ease and its end, and three answers.)
        const read = order.ready && !order.timedOut && order.renders >= 5 && order.trips >= 3;
        check('[worker] while a worker map eases for 6 s, the GPU stays within 8 frames of its engine, so a new worker of the page gets its WebGL context (#4931, #4350, #4999)',
            read && order.context !== undefined && order.behind <= 8, (read ? '' : 'no reading (the GPU worker did not start, a step timed out after 40 s, or the ease drew fewer than 5 frames): ') + JSON.stringify(order));
    }

    // #4063: on a slow page (a `render` listener that is busy for 40 ms, about 24 frames per second) the camera of the page
    // follows the drawn picture during a wheel zoom. In each `render` the red circle of the canvas is where `project()`
    // puts its point. With the worker renderer, the `frame` reports of the worker queued up behind the busy listener, so
    // that `project()` trailed the picture by up to 100 px (Chromium, 3 runs) and the page's zoom settled up to 1 s after
    // the picture. The circle's center is the centroid of its red pixels. Each frame is measured against the camera of its
    // own `render`, and the first frame of the zoom must be within 2 px. (The worker drew the next picture while the page
    // ran `render`, so that on a loaded runner the canvas was 1 to 3 frames ahead of the camera that `render` reads, up to
    // 35 px (#4296, #4457). A read in `render` got the frame before in WebKit (#4169, #4192), and in Chromium under load in
    // about one frame of forty, up to 13 px, the first frame of the zoom included (#4480).)
    const trail = await (async () => {
        await page.evaluate(async renderer => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'trail-4063', style: 'position:fixed;left:0;top:0;width:800px;height:500px;z-index:10000'}));
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), P = [10.02, 50.01];
            const m = window.trailMap = new mod.Map({container: el, renderer, attributionControl: false, center: [10, 50], zoom: 11, fadeDuration: 0,
                style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: P}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 6}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const cv = m.getCanvas(), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cv.width, cv.height) : Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height})).getContext('2d', {willReadFrequently: true}), r = cv.width / el.clientWidth, z0 = m.getZoom();
            const offs = window.trailOffs = [];
            m.on('render', () => {
                if (m.getZoom() === z0) return;
                g.clearRect(0, 0, cv.width, cv.height); g.drawImage(cv, 0, 0);
                const d = g.getImageData(0, 0, cv.width, cv.height).data, p = m.project(P);
                let sw = 0, sx = 0, sy = 0;
                for (let i = 0; i < d.length; i += 4) { const w = Math.max(0, d[i] - d[i + 1]) / 255; if (w > 0.1) { const k = i / 4; sw += w; sx += w * (k % cv.width + 0.5); sy += w * (Math.floor(k / cv.width) + 0.5); } }
                offs.push({at: sw < 5 ? null : {x: sx / sw / r, y: sy / sw / r}, p});
            });
            m.on('render', () => { const t = performance.now(); while (performance.now() - t < 40) { /* a slow page */ } });
        }, mode);
        await page.mouse.move(400, 250);
        for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(40); }
        await page.waitForFunction(() => !window.trailMap.isMoving(), null, {polling: 100, timeout: 30000}).catch(() => {});
        return page.evaluate(() => { const offs = window.trailOffs; window.trailMap.remove(); document.getElementById('trail-4063').remove();
            const d = offs.map(o => !o.at ? Infinity : Math.hypot(o.at.x - o.p.x, o.at.y - o.p.y));
            return {frames: d.length, first: +(d[0] ?? Infinity).toFixed(2), over2px: d.filter(v => v > 2).length, worst: +Math.max(0, ...d).toFixed(2)}; });
    })().catch(async e => {
        // (A throw must not leave the map with the busy `render` listener on the page: every later check would run slowly.)
        await page.evaluate(() => { window.trailMap?.remove(); document.getElementById('trail-4063')?.remove(); }).catch(() => {});
        return {error: String(e)};
    });
    check(`[${mode}] on a page whose render listener is busy for 40 ms, project() puts a circle within 2 px of where the canvas shows it in the frames of a wheel zoom, the first frame included (#4063, #4480)`,
        trail.frames >= 3 && trail.first <= 2 && trail.over2px <= trail.frames / 10, JSON.stringify(trail));

    // #4457: on the same busy page, the worker renderer draws no frame while the page runs `render` for the frame before.
    // Each frame that moves the camera sends one camera report (a `move`) and one `frame` (a `render`), so an ease has no
    // more `move` events than `render` events. Before the fix the worker drew on while the page was busy, and its pictures
    // ran ahead of `project()`: about two `move` events for each `render`, as the worker drew at its own rate.
    const pace = await page.evaluate(async renderer => {
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'pace-4457', style: 'position:fixed;left:0;top:0;width:800px;height:500px;z-index:10000'}));
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [10, 50], zoom: 11, fadeDuration: 0,
            style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10.02, 50.01]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 6}}]}});
        try {
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const n = {move: 0, render: 0};
            m.on('move', () => n.move++);
            m.on('render', () => { n.render++; const t = performance.now(); while (performance.now() - t < 40) { /* a slow page */ } });
            await new Promise(r => { m.once('moveend', r); m.easeTo({zoom: 13, duration: 2000}); setTimeout(r, 30000); });
            return n;
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] on a page whose render listener is busy for 40 ms, an ease fires no more move events than render events: the canvas is not ahead of the camera (#4457)`,
        pace.move >= 3 && pace.move <= pace.render + 1, JSON.stringify(pace));

    // #4621: when an animation frame of the worker starts before the task that posts the `frame` of the frame before,
    // the worker posts that `frame` at once and draws the next frame in this animation frame, while the page answers
    // quickly. Before, it held that frame for the answer and drew only in the animation frame after (#4457), so that a
    // phone whose frames end late in the vsync lost a vsync now and then. In the page of this check, each timer of 0 ms
    // of a worker runs only after the next animation frame of the worker, so that each `frame` goes late. The first
    // draw call of each task of a worker takes 3 ms more, so that a frame takes several ms to draw, as on a phone.
    // (2000 layers did that on a GPU, but in software, as on the Linux runner, they drew 1 to 6 frames a second.) A
    // light `render` listener then got 30 `render` events a second without the change (every second vsync). With it, it
    // got 54 to 60 in Chromium, with the GPU and in software (SwiftShader), 57 in WebKit and 40 in Firefox, where the
    // page answers some reports late and the engine waits.
    // #4661: on the iPhone, Safari runs the animation frame of the worker before the task of the page's answer, which the
    // page sent 2 ms after the report. The engine held the frame at that animation frame and drew it only in the next one,
    // every second vsync. Now it draws the frame when the answer comes, early in the interval. In the page of this check,
    // each answer reaches the worker in a task after the next animation frame of the worker. A light `render` listener got
    // 28 `render` events a second in WebKit and 26 in Firefox without the change, and 60 with it, on an M4.
    // (Chromium draws such a frame in the next animation frame: a frame drawn in the task of the answer reached its canvas
    // after the `frame`, and each `render` read the frame before, up to 1.5 px away. The check there is that of the picture.)
    // The listener also reads the circle of the canvas near where `project()` puts it: the picture is that of its own
    // `render`.
    const late = {
        4621: `const live = new Set(); let n = 1e6;
            self.setTimeout = function (cb, ms, ...a) { if (ms) return st.call(self, cb, ms, ...a); const id = ++n; live.add(id); raf.call(self, () => st.call(self, () => { if (live.delete(id)) cb(...a); }, 0)); return id; };
            self.clearTimeout = id => live.has(id) ? live.delete(id) : ct.call(self, id);`,
        4661: `const ours = new WeakSet();
            self.addEventListener('message', e => { if (typeof e.data !== 'number' || ours.has(e)) return; e.stopImmediatePropagation();
                raf.call(self, () => st.call(self, () => { const ev = new MessageEvent('message', {data: e.data}); ours.add(ev); self.dispatchEvent(ev); }, 0)); });`,
    };
    for (const [issue, body] of Object.entries(late)) {
        const fast = issue === '4621' || browserName !== 'chromium';
        const name = issue === '4621' ? `[${mode}] with a light render listener, a frame whose report goes after the next animation frame of the worker does not cost a vsync (#4621)`
            : `[${mode}] with a light render listener, a frame whose answer reaches the worker after its next animation frame ${fast ? 'does not cost a vsync' : 'shows the picture of its own render'} (#4661)`;
        if (mode !== 'worker') { /* (the main renderer draws and reports in one task) */ }
        else if (!workerCan) skip(name, noWorkerRender);
        else {
            const own = await browser.newPage({viewport: {width: 1000, height: 700}});
            const rate = await (async () => {
                await own.addInitScript(body => {
                    const patch = `(() => { const raf = self.requestAnimationFrame, st = self.setTimeout, ct = self.clearTimeout; if (!raf) return;
                        ${body}
                        let busy = 0; const slow = (G, k) => { const f = G?.prototype[k]; if (f) G.prototype[k] = function (...a) { if (!busy) { busy = 1; const t = performance.now(); while (performance.now() - t < 3) { /* a slow frame */ } queueMicrotask(() => { busy = 0; }); } return f.apply(this, a); }; };
                        for (const k of ['drawArrays', 'drawElements']) slow(self.WebGL2RenderingContext, k); })();`;
                    const Real = window.Worker;
                    window.Worker = function (url, opts) {
                        const u = JSON.stringify(String(new URL(url, location.href)));
                        return new Real(URL.createObjectURL(new Blob([opts?.type === 'module' ? `${patch}\nawait import(${u});` : `${patch}\nimportScripts(${u});`], {type: 'text/javascript'})), opts);
                    };
                }, body);
                await own.goto(`${origin}/style.json`);
                return own.evaluate(async () => {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:10'}));
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const P = [10.01, 50.005], m = new mod.Map({container: el, renderer: 'worker', attributionControl: false, center: [10, 50], zoom: 11, fadeDuration: 0,
                        style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: P}}},
                            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 6}}]}});
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                    const cv = m.getCanvas(), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cv.width, cv.height) : Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height})).getContext('2d', {willReadFrequently: true}), r = cv.width / el.clientWidth;
                    const times = [], offs = [];
                    // (Each `render` also reads the circle near where `project()` puts it: the canvas shows the frame of this `render`.)
                    m.on('render', () => {
                        times.push(performance.now());
                        const p = m.project(P), R = Math.ceil(24 * r), x0 = Math.round(p.x * r) - R, y0 = Math.round(p.y * r) - R;
                        g.clearRect(0, 0, cv.width, cv.height); g.drawImage(cv, 0, 0);
                        const d = g.getImageData(x0, y0, 2 * R + 1, 2 * R + 1).data;
                        let sw = 0, sx = 0, sy = 0;
                        for (let i = 0; i < d.length; i += 4) { const w = Math.max(0, d[i] - d[i + 1]) / 255; if (w > 0.1) { const k = i / 4; sw += w; sx += w * (x0 + k % (2 * R + 1) + 0.5); sy += w * (y0 + Math.floor(k / (2 * R + 1)) + 0.5); } }
                        offs.push(sw < 5 ? Infinity : Math.hypot(sx / sw / r - p.x, sy / sw / r - p.y));
                    });
                    await new Promise(r => { m.once('moveend', r); m.easeTo({center: [10.02, 50.01], duration: 2000}); setTimeout(r, 30000); });
                    const renderer = m.renderer;
                    m.remove();
                    return {renderer, renders: times.length, perSecond: +((times.length - 1) * 1000 / (times.at(-1) - times[0])).toFixed(1),
                        over2px: offs.filter(v => v > 2).length, over05: offs.filter(v => v > 0.5).length, worst: +Math.max(0, ...offs).toFixed(2)};
                });
            })().catch(e => ({error: String(e)}));
            await own.close();
            check(name, rate.renderer === 'worker' && (!fast || rate.perSecond > 35) && rate[issue === '4621' ? 'over2px' : 'over05'] <= rate.renders / 10, JSON.stringify(rate));
        }
    }

    // Queries read tile data directly: no layer needs to draw the feature, and the place need not be on screen.
    await settle(page);
    const q = await page.evaluate(async () => {
        const sources = Object.keys(window.map.getStyle().sources).filter(id => window.map.getStyle().sources[id].type === 'vector');
        const all = async (at, o) => (await Promise.all(sources.map(id => window.map.querySource(id, at, o)))).flat();
        const here = await all([-74.0060, 40.7127], {sourceLayers: ['landcover', 'poi'], radius: 12});
        const far = await all([2.2945, 48.8584], {zoom: 14, sourceLayers: ['poi', 'building'], radius: 30, geometry: true});
        const filtered = await all([2.2945, 48.8584], {zoom: 14, radius: 30, filter: ['==', ['get', 'class'], 'no-such-class']});
        // `queryFeatures` gives what the style layers draw (#12), as `queryRenderedFeatures` does. MapLibre has no radius,
        // so the comparison sets `radius: 0` (the default of `queryFeatures` is 3, #1150).
        // (The point is inside buildings. The center of the frames check above is inside a polygon of class path, which only a
        // line layer draws, and a line layer finds a polygon at its rings only, #2094.)
        window.map.jumpTo({center: [-74.0065, 40.7085]});
        await new Promise((r, j) => { window.map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "querySource finds an undrawn-layer feature under a"')), 30000); });
        const c = window.map.getCenter(), at = window.map.project(c), key = f => f.layer.id + ' ' + f.id;
        const drawn = await window.map.queryFeatures(c, {radius: 0}), same = await window.map.queryRenderedFeatures([at.x, at.y]);
        const wide = await window.map.queryFeatures({x: at.x, y: at.y}, {radius: 40}), box = await window.map.queryRenderedFeatures([[at.x - 40, at.y - 40], [at.x + 40, at.y + 40]]);
        const one = {drawn: drawn.length, layer: typeof drawn[0]?.layer?.id, same: drawn.map(key).join() === same.map(key).join(), wide: wide.length, box: wide.map(key).join() === box.map(key).join(), all: (await window.map.queryFeatures()).length};
        const centre = window.map.getCenter();
        const summit = await window.map.queryElevation([7.6586, 45.9763]), sea = await window.map.queryElevation([-74.02, 40.69]);
        return {one, here: here.map(f => f.sourceLayer), far: far.length, geom: far[0]?.geometry?.type, filtered: filtered.length, summit, sea, moved: centre.lng !== window.map.getCenter().lng};
    });
    check(`[${mode}] querySource finds an undrawn-layer feature under a point`, q.here.includes('landcover') && q.here.includes('poi'), JSON.stringify(q.here));
    check(`[${mode}] queryFeatures gives what the style layers draw, and radius widens the place`,
        q.one.drawn > 0 && q.one.layer === 'string' && q.one.same && q.one.wide > q.one.drawn && q.one.box && q.one.all > q.one.wide, JSON.stringify(q.one));
    check(`[${mode}] querySource works off screen, with geometry and filters`, q.far > 0 && !!q.geom && q.filtered === 0 && !q.moved, `${q.far} features, first ${q.geom}`);
    check(`[${mode}] queryElevation reads the elevation source`, q.summit > 4300 && q.summit < 4500 && Math.abs(q.sea) < 15, `Matterhorn ${q.summit?.toFixed(0)} m, New York harbour ${q.sea?.toFixed(1)} m`);
    const attribution = await page.evaluate(() => document.querySelector('.maplibregl-ctrl-attrib')?.textContent);
    check(`[${mode}] attribution shows © and keeps links`, attribution.includes('©') && !attribution.includes('&copy') && await page.evaluate(() => document.querySelectorAll('.maplibregl-ctrl-attrib a').length) > 0, attribution);
    // A page-wide rule for links does not colour the attribution links (#757), as in MapLibre GL JS.
    const linkColour = await page.evaluate(() => {
        const style = document.head.appendChild(document.createElement('style'));
        style.textContent = 'a {color: rgb(255, 255, 255)}';
        const ctrl = document.querySelector('.maplibregl-ctrl-attrib'), a = ctrl?.querySelector('a');
        const r = {control: ctrl && getComputedStyle(ctrl).color, link: a && getComputedStyle(a).color};
        style.remove();
        return r;
    });
    check(`[${mode}] attribution links keep the colour of the control under a page rule for a`, !!linkColour.link && linkColour.link === linkColour.control, JSON.stringify(linkColour));
    const img = await page.evaluate(() => window.map.addImage('star', '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="gold"/></svg>').then(() => true, e => String(e)));
    check(`[${mode}] addImage accepts an SVG`, img === true, String(img));
    const arr = await page.evaluate(() => window.map.addImage('arr', {width: 1, height: 1, data: [255, 0, 0, 255]}).then(() => true, e => String(e)));
    check(`[${mode}] addImage accepts a plain array of pixels (#442)`, arr === true, String(arr));
}

    // #1356: each rule of the library's CSS that names an element (button, a, svg, path) has the specificity of one class, so element rules of the page (`button`, `a`,
    // `svg`) leave the controls alone, and a page rule with two classes still wins. Both entries, light and dark.
export async function hostileStylesheet({page, mode}) {
    if (mode === 'main' && browserName === 'chromium') {
        for (const entry of ['host', 'compat']) {
            const r = await page.evaluate(async entry => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:100px;top:100px;width:600px;height:400px;z-index:1000'}));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, credit = '<a href="https://example.com/">credit</a>';
                let m;
                if (entry === 'host') {
                    const {createMap} = await import('/dist/map-jr-gl.js'), {navigation, scale} = await import('/dist/controls.js');
                    m = createMap(el, {renderer: 'main', style, initialView: {center: [0, 0], zoom: 3}, controls: [navigation(), scale()], attribution: {compact: true, customAttribution: credit}});
                    m.overlay(Object.assign(document.createElement('div'), {textContent: 'Popup'}), {lngLat: [0, 0], popup: true, onClose() {}});
                } else {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style, center: [0, 0], zoom: 3});
                    new mod.Popup().setLngLat([0, 0]).setText('Popup').addTo(m);
                    m.addControl(new mod.NavigationControl(), 'top-right');
                    m.addControl(new mod.ScaleControl(), 'bottom-left');
                    m.addControl(new mod.AttributionControl({compact: true, customAttribution: credit}), 'bottom-right');
                }
                await new Promise(res => setTimeout(res, 500));
                // Every element inside the container, found by walking it, so that a new element is covered without a change here.
                // For each element the check reads the properties that a rule of the library's own stylesheet sets on it (a rule
                // whose selector names `map-jr-` or `maplibregl-`, found with `matches()`, in the sheets of the page and the adopted sheets), as they were computed on a page with no
                // CSS of its own. A page rule for an element name or for `*` must leave those values as they are. A property that
                // no rule of the library sets (the width of a plain wrapper `div`, for example) is the page's to style.
                const rules = [], unstable = new Set(), percent = new Set();
                // (A property that any library rule, a nested one too, gives as `inherit`, `currentcolor` or a percentage has a
                // result that follows the parent or its layout, which a page rule for `div` or `*` changes without a fault of the
                // library. The check leaves that property out for all elements.)
                const collect = list => {
                    for (const r of list) {
                        if (r.style) for (const k of r.style) { const v = r.style.getPropertyValue(k); if (/^(inherit|initial|currentcolor)$|%/i.test(v)) unstable.add(k); if (v.includes('%')) percent.add(k); }
                        if (r.selectorText && /map-jr-|maplibregl-/.test(r.selectorText) && (/[.#\[\w*]/.test(r.selectorText.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '')) || /:where\((?:[^()]*[\s>+~])?[a-z][a-z0-9]*[\s,)]/.test(r.selectorText))) rules.push(r);
                        if (r.cssRules) collect(r.cssRules);
                    }
                };
                for (const s of [...document.styleSheets, ...document.adoptedStyleSheets]) { try { collect(s.cssRules); } catch { /* a sheet of another origin */ } }
                const pathOf = e => { const p = []; for (; e !== el; e = e.parentElement) p.unshift(`${e.localName}${[...e.classList].map(c => '.' + c).join('')}[${[...e.parentElement.children].indexOf(e)}]`); return p.join('>'); };
                const look = all => {
                    const res = {};
                    for (const e of el.querySelectorAll('*')) {
                        const props = new Set();
                        for (const r of rules) { let hit = false; try { hit = e.matches(r.selectorText); } catch { /* a selector this browser lacks */ } if (hit) for (const k of r.style) if (!(all ? percent : unstable).has(k)) props.add(k); }
                        const cs = getComputedStyle(e);
                        res[pathOf(e)] = Object.fromEntries([...props].map(k => [k, cs.getPropertyValue(k)]));
                    }
                    return res;
                };
                const diff = (a, b) => {
                    const d = [];
                    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
                        if (!(k in a) || !(k in b)) { d.push(`${k}: ${k in a ? 'removed' : 'added'}`); continue; }
                        for (const n in a[k]) if (a[k][n] !== b[k][n]) d.push(`${k} ${n}: ${a[k][n]} -> ${b[k][n]}`);
                    }
                    return d;
                };
                const out = {};
                const sheet = document.head.appendChild(document.createElement('style'));
                for (const scheme of ['light', 'dark']) {
                    el.classList.toggle('map-jr-dark', scheme === 'dark');
                    sheet.textContent = '';
                    const plain = look(), plainAll = look(true); out[scheme] = {elements: Object.keys(plain).length, properties: Object.values(plain).reduce((n, o) => n + Object.keys(o).length, 0)};
                    // Pass 1: the rules for element names only, compared on every property that a library rule sets, `inherit`, `currentcolor` and
                    // values included, but not percentages, which follow the height of a wrapper `div` that a page `div` rule changes (a page `a{color:red}` must not recolor the attribution link).
                    sheet.textContent = 'button{margin:0 0 8px 12px;padding:4px 10px;border:1px solid red;border-radius:0;background:red;width:99px;height:99px;display:block} a{color:red;text-decoration:underline;margin-left:5px;padding-left:5px;display:block} svg,div{width:50px;height:50px;display:block;margin-left:4px}';
                    out[scheme].elementDiff = diff(plainAll, look(true));
                    // Pass 2: also `img` and `*`, without the properties that follow the parent.
                    sheet.textContent = 'button{margin:0 0 8px 12px;padding:4px 10px;border:1px solid red;border-radius:0;background:red;width:99px;height:99px;display:block} a{color:red;text-decoration:underline;margin-left:5px;padding-left:5px;display:block} svg,div{width:50px;height:50px;display:block;margin-left:4px} img{width:77px;height:77px;display:block;margin:9px;border:3px solid red;padding:5px} *{margin-left:6px;padding:3px;border:2px solid red;background:red;color:red;font:italic 30px serif;display:block;position:static;opacity:.5;box-sizing:content-box;width:88px;height:88px}';
                    out[scheme].diff = diff(plain, look());
                    // Pass 3: a reset leaves the controls, the scale and the attribution where they are, at their size (#5448).
                    const box = () => Object.fromEntries(['group', 'scale', 'attrib'].map(n => { const r = el.querySelector('.map-jr-ctrl-' + n).getBoundingClientRect(); return [n, [r.x, r.y, r.width, r.height].map(v => +v.toFixed(2)).join()]; }));
                    sheet.textContent = '';
                    const boxes = box();
                    sheet.textContent = 'div,span,a{margin:0;padding:0;border:0;font-size:100%;line-height:1}';
                    out[scheme].reset = [boxes, box()];
                    sheet.textContent = '.page-x .map-jr-ctrl-group button{margin-left:7px;background:rgb(1,2,3)} .page-x .map-jr-ctrl-attrib a{color:rgb(4,5,6)}';
                    el.classList.add('page-x');
                    const b = el.querySelector('.map-jr-ctrl-group button'), a = el.querySelector('.map-jr-ctrl-attrib a');
                    out[scheme].two = [getComputedStyle(b).marginLeft, getComputedStyle(b).backgroundColor, getComputedStyle(a).color].join('|');
                    el.classList.remove('page-x');
                    // A page rule with one class on a container (the group, the attribution) wins: those rules have no specificity.
                    sheet.textContent = '.map-jr-ctrl-group,.maplibregl-ctrl-group{background:rgb(1,1,1)} .map-jr-ctrl-attrib,.maplibregl-ctrl-attrib{background:rgb(1,1,1)}';
                    out[scheme].one = [getComputedStyle(el.querySelector('.map-jr-ctrl-group')).backgroundColor, getComputedStyle(el.querySelector('.map-jr-ctrl-attrib')).backgroundColor].join('|');
                }
                sheet.remove();
                if (entry === 'host') m.destroy(); else m.remove();
                el.remove();
                return out;
            }, entry);
            const same = s => r[s].diff.length === 0 && r[s].elementDiff.length === 0 && JSON.stringify(r[s].reset[0]) === JSON.stringify(r[s].reset[1]), two = s => r[s].two === '7px|rgb(1, 2, 3)|rgb(4, 5, 6)' && r[s].one === 'rgb(1, 1, 1)|rgb(1, 1, 1)';
            check(`[main] ${entry === 'host' ? 'createMap' : 'maplibre-compat'}: page rules for button, a, svg, div, img and * leave every element inside the container, the compact attribution button and the popup close button unchanged, a reset for div, span and a moves no control, a page rule with two classes wins, and a page rule with one class on the group and the attribution wins, in light and dark (#1356, #5448)`,
                same('light') && same('dark') && two('light') && two('dark') && r.light.elements > 15 && r.light.properties > 100, JSON.stringify(r));
        }
    }
}
