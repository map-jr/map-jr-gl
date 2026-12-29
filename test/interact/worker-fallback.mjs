// The checks of the worker renderer: CSS, markers during drags, a worker without WebGL2, a worker whose context is
// lost. test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {check, skip} from './setup.mjs';
import {noWorkerRender} from '../launch.mjs';
import {PNG} from 'pngjs';

export default async function workerFallback({page, mode, workerCan}) {
    // CSS on `.maplibregl-map` sizes the container before the map measures it, as in MapLibre GL JS (#248).
    if (mode === 'worker') {
        const sized = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const css = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: '.sized-248.maplibregl-map{height:300px}'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'sized-248', style: 'position:absolute;left:-2000px;top:0;width:300px'}));
            const m = new mod.Map({container: el, style: '/style.json', center: [0, 0], zoom: 1, attributionControl: false});
            // The bounds right after the constructor come from the size that the map measured (0 high without the class).
            const b = m.getBounds(), first = Math.round((b.getNorth() - b.getSouth()) * 1000) / 1000;
            // As in Directus: fitBounds on `load` uses the size that the map measured.
            const zoom = await new Promise(r => { m.once('load', () => { m.fitBounds([[-0.01, -0.01], [0.01, 0.01]], {maxZoom: 8, duration: 0}); r(m.getZoom()); }); setTimeout(() => r(-1), 12000); });
            m.remove(); el.remove(); css.remove();
            return {first, zoom};
        });
        check('[worker] compat: CSS on .maplibregl-map gives the container its height before the first measurement', sized.first > 0 && Math.abs(sized.zoom - 8) < 0.01, JSON.stringify(sized));
    }
    // With `renderer: 'auto'` (the default), a map with an HTML marker or popup draws on the main thread, where they move in
    // the same frame as the map (#4960). A marker added before the engine starts makes the map start there; one added after
    // `load` moves it there, and the last picture of the worker covers the new canvas until the new engine has its tiles.
    // A click during that move reaches the map (#4720, #4721). A map without them, and `renderer: 'worker'`, keep the worker.
    // The move waits for a drag, a wheel zoom and a pinch to end, and the cover goes when the camera moves.
    const htmlNames = ['a map without HTML markers keeps the worker (#4960)', 'a marker added before load makes the map start on the main thread (#4960)',
        'a marker added after load moves the map to the main thread, with no blank canvas, and a click during the move reaches the map (#4960)',
        'a popup added after load moves the map to the main thread (#4960)', "renderer: 'worker' keeps the worker with a marker (#4960)",
        'a marker added and removed before the start keeps the worker, with no move (#4960)',
        'a drag, a wheel zoom and a pinch during which a marker is added end as without it, and the map then moves to the main thread (#4960)',
        'a drag during the move removes the picture of the worker at its first move, while a tile is still slow (#4960)',
        'a wheel zoom, a pinch and a rotate drag whose reports from the worker are late end as without a marker that is added then (#5155)',
        'a marker added while the first tiles load keeps the picture of the worker for about a second, and not until a slow tile is there (#5561)'];
    if (mode === 'worker' && !workerCan) for (const name of htmlNames) skip(`[worker] compat: ${name}`, noWorkerRender);
    else if (mode === 'worker') {
        const make = (kind) => page.evaluate(async kind => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:10'}));
            // (The source `slow` of `kind` 'slow' has a tile that answers after 5 s, see the route below.)
            const m = window.htmlMap = new mod.Map({container: el, ...kind === 'worker' && {renderer: 'worker'}, center: [0, 0], zoom: 3, attributionControl: false, dragPan: {inertia: false},
                style: {version: 8, sources: kind === 'slow' ? {slow: {type: 'raster', tiles: [location.origin + '/no-such-slow-4960/{z}/{x}/{y}.png'], tileSize: 256}} : {},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#3366cc'}}, ...kind === 'slow' ? [{id: 'slow', type: 'raster', source: 'slow'}] : []]}});
            window.htmlEvents = [];
            for (const type of ['movestart', 'moveend', 'dragstart', 'dragend', 'zoomstart', 'zoomend']) m.on(type, () => window.htmlEvents.push(type));
            const marker = () => new mod.Marker().setLngLat([0, 0]).addTo(m);
            if (kind === 'before') marker();
            if (kind === 'addRemove') marker().remove();
            window.htmlLost = 0; window.htmlClicks = 0;
            m.on('webglcontextlost', () => window.htmlLost++);
            m.on('click', () => window.htmlClicks++);
            await new Promise(r => { m.once('load', r); setTimeout(r, 12000); });
            await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
            const atLoad = m.renderer;
            if (kind === 'after' || kind === 'worker') marker();
            if (kind === 'popup') new mod.Popup().setLngLat([0, 0]).setHTML('<b>Hi</b>').addTo(m);
            return atLoad;
        }, kind);
        // Reads the map until it is on the main thread (or 8 s): the canvases of the container and whether a picture shows.
        const settleOn = () => page.evaluate(async () => {
            const m = window.htmlMap, el = m.getContainer(), until = performance.now() + 8000;
            while (m.renderer !== 'main' && performance.now() < until) await new Promise(r => setTimeout(r, 50));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
            await new Promise(r => setTimeout(r, 200));
            return {renderer: m.renderer, canvases: el.querySelectorAll('canvas').length, lost: window.htmlLost};
        });
        const done = () => page.evaluate(() => { const el = window.htmlMap.getContainer(); window.htmlMap.remove(); el.remove(); });

        const none = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('load', r); setTimeout(r, 12000); });
            await new Promise(r => setTimeout(r, 500));
            const out = m.renderer; m.remove(); el.remove(); return out;
        });
        check(`[worker] compat: ${htmlNames[0]}`, none === 'worker', JSON.stringify({renderer: none}));

        const before = {atLoad: await make('before'), ...await settleOn()};
        await done();
        check(`[worker] compat: ${htmlNames[1]}`, before.atLoad === 'main' && before.renderer === 'main' && before.canvases === 1 && before.lost === 0, JSON.stringify(before));

        // (Each frame of the page, the script finds the canvas on top: the last one of the container, as both have the same
        // place and no z-index. That canvas must have a picture: the canvas of the worker, or a canvas after its first
        // `render`. Without the cover, the new canvas is on top and empty until the new engine draws.)
        const atLoad = await make('after');
        const watch = page.evaluate(async () => {
            const m = window.htmlMap, el = m.getContainer(), seen = {two: 0, blank: 0, frames: 0}, until = performance.now() + 8000;
            const drawn = new WeakSet([m.getCanvas()]), mark = () => drawn.add(m.getCanvas());
            m.on('render', mark);
            while (performance.now() < until && !(m.renderer === 'main' && el.querySelectorAll('canvas').length === 1 && seen.frames > 5)) {
                await new Promise(r => requestAnimationFrame(r));
                seen.frames++;
                const canvases = el.querySelectorAll('canvas');
                if (canvases.length === 2) seen.two++;
                if (!drawn.has(canvases[canvases.length - 1])) seen.blank++;
            }
            m.off('render', mark);
            return seen;
        });
        // A real click beside the marker while two canvases are in the container (or as soon as possible after it).
        const during = await page.waitForFunction(() => window.htmlMap.getContainer().querySelectorAll('canvas').length === 2, null, {polling: 'raf', timeout: 5000}).then(() => true, () => false);
        await page.mouse.click(60, 60);
        const seen = await watch, after = {atLoad, during, ...seen, ...await settleOn(), clicks: await page.evaluate(() => window.htmlClicks)};
        await done();
        check(`[worker] compat: ${htmlNames[2]}`, after.atLoad === 'worker' && after.renderer === 'main' && after.canvases === 1 && after.lost === 0 && after.blank === 0 && after.clicks === 1, JSON.stringify(after));

        // An app or a plugin adds its listeners to `getCanvas()` once, and MapLibre GL JS keeps one canvas (#5443).
        const listened = {atLoad: await make('kept')};
        Object.assign(listened, await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.htmlMap, old = m.getCanvas(), got = {}, on = name => got[name] = Object.assign(() => { got[name].n++; }, {n: 0});
            old.addEventListener('probe', on('kept')); old.addEventListener('probe', got.kept);
            old.addEventListener('probe', on('capture'), true); old.addEventListener('probe', on('gone')); old.removeEventListener('probe', got.gone);
            old.addEventListener('probe', on('oncePast'), {once: true}); old.dispatchEvent(new Event('probe'));
            old.addEventListener('probe', on('once'), {once: true}); old.addEventListener('probe', on('offOld')); old.addEventListener('probe', on('offNew'));
            old.addEventListener('probe', {handleEvent: on('object')});
            new mod.Marker().setLngLat([0, 0]).addTo(m);
            for (let i = 0; i < 160 && m.renderer !== 'main'; i++) await new Promise(r => setTimeout(r, 50));
            const cv = m.getCanvas();
            old.removeEventListener('probe', got.offOld); cv.removeEventListener('probe', got.offNew);
            old.addEventListener('probe', on('addedToOld'));
            for (const k in got) got[k].before = got[k].n;
            for (let i = 0; i < 2; i++) cv.dispatchEvent(new Event('probe'));
            const calls = Object.fromEntries(Object.entries(got).map(([k, f]) => [k, f.n - f.before]));
            old.removeEventListener('probe', got.kept); cv.removeEventListener('probe', got.capture, true);
            cv.dispatchEvent(new Event('probe'));
            return {replaced: cv !== old, connected: old.isConnected, calls, after: [got.kept.n - got.kept.before, got.capture.n - got.capture.before]};
        }));
        await done();
        check('[worker] compat: the listeners of the page on getCanvas() stay on the canvas of the map after the first marker, and removeEventListener on either canvas ends them (#5443)',
            listened.atLoad === 'worker' && listened.replaced && JSON.stringify(listened.calls) === JSON.stringify({kept: 2, capture: 2, gone: 0, oncePast: 0, once: 1, offOld: 0, offNew: 0, object: 2, addedToOld: 2}) && listened.after.join() === '2,2', JSON.stringify(listened));

        const popup = {atLoad: await make('popup'), ...await settleOn()};
        await done();
        check(`[worker] compat: ${htmlNames[3]}`, popup.atLoad === 'worker' && popup.renderer === 'main' && popup.canvases === 1, JSON.stringify(popup));

        const kept = {atLoad: await make('worker')};
        await page.waitForTimeout(1500);
        kept.now = await page.evaluate(() => window.htmlMap.renderer);
        await done();
        check(`[worker] compat: ${htmlNames[4]}`, kept.atLoad === 'worker' && kept.now === 'worker', JSON.stringify(kept));

        // A marker that is gone before the engine starts does not move the map (a second start would cost a whole start).
        const gone = {atLoad: await make('addRemove')};
        await page.waitForTimeout(1500);
        Object.assign(gone, await page.evaluate(() => ({now: window.htmlMap.renderer, lost: window.htmlLost, canvases: window.htmlMap.getContainer().querySelectorAll('canvas').length})));
        await done();
        check(`[worker] compat: ${htmlNames[5]}`, gone.atLoad === 'worker' && gone.now === 'worker' && gone.canvases === 1, JSON.stringify(gone));

        // A gesture during which a marker is added: the map moves after the gesture, which ends with its events, as the same
        // gesture on a map without a marker does. (The pinch needs the touch events of CDP, which only Chromium has.)
        const cdp = await page.context().newCDPSession(page).catch(() => null);
        const gesture = async (kind, withMarker) => {
            await make('gesture');
            // (`htmlWheels`: when the page received each wheel event, also the ones after the move to this thread.)
            const start = await page.evaluate(() => {
                const m = window.htmlMap, c = m.getCenter(), at = window.htmlWheels = [];
                m.getContainer().addEventListener('wheel', () => at.push(performance.now()), {capture: true, passive: true});
                return {lng: c.lng, zoom: m.getZoom()};
            });
            const addMarker = () => withMarker ? page.evaluate(async () => { const mod = await import('/dist/map-jr-gl-maplibre-compat.js'); new mod.Marker().setLngLat([0, 0]).addTo(window.htmlMap); }) : null;
            if (kind === 'drag') {
                await page.mouse.move(150, 100); await page.mouse.down();
                for (let i = 1; i <= 20; i++) { await page.mouse.move(150 + i * 5, 100); if (i === 4) await addMarker(); await page.waitForTimeout(20); }
                await page.waitForTimeout(250); // (a pause before the release: no inertia)
                await page.mouse.up();
            } else if (kind === 'wheel') {
                await page.mouse.move(150, 100);
                for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -100); if (i === 0) await addMarker(); await page.waitForTimeout(40); }
            } else {
                const touch = (type, d) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: 150 - d, y: 100, id: 1}, {x: 150 + d, y: 100, id: 2}]});
                await touch('touchStart', 30);
                for (let i = 1; i <= 20; i++) { await touch('touchMove', 30 + 2 * i); if (i === 4) await addMarker(); await page.waitForTimeout(20); }
                await page.waitForTimeout(250);
                await touch('touchEnd');
            }
            const out = await page.evaluate(async start => {
                const m = window.htmlMap, until = performance.now() + 15000;
                while (m.isMoving() && performance.now() < until) await new Promise(r => setTimeout(r, 50));
                await new Promise(r => setTimeout(r, 300));
                return {dLng: +(m.getCenter().lng - start.lng).toFixed(2), dZoom: +(m.getZoom() - start.zoom).toFixed(2), moving: m.isMoving(), events: window.htmlEvents.join(), renderer: m.renderer};
            }, start);
            if (withMarker) out.renderer = await page.evaluate(async () => { const m = window.htmlMap, until = performance.now() + 8000; while (m.renderer !== 'main' && performance.now() < until) await new Promise(r => setTimeout(r, 50)); return m.renderer; });
            out.pause = await page.evaluate(() => Math.round(Math.max(0, ...window.htmlWheels.slice(1).map((t, i) => t - window.htmlWheels[i]))));
            await done();
            return out;
        };
        // The engine ends a wheel zoom 200 ms after its last event, so a longer pause between two events of a loaded runner
        // makes two zooms of one, with and without a marker alike or in one of them only. Such a run is made again (#5155).
        const oneGesture = async (kind, withMarker) => { let r; for (let i = 0; i < 10; i++) if ((r = await gesture(kind, withMarker)).pause < 150) break; return r; };
        const gestures = {};
        for (const kind of ['drag', 'wheel', ...cdp ? ['pinch'] : []]) gestures[kind] = {without: await oneGesture(kind, false), with: await oneGesture(kind, true)};
        const same = ({without: a, with: b}) => Math.abs(a.dLng - b.dLng) <= 0.05 && Math.abs(a.dZoom - b.dZoom) <= 0.05 && !b.moving && b.events === a.events && b.renderer === 'main' && /moveend$/.test(b.events);
        const paused = Math.max(gestures.wheel.without.pause, gestures.wheel.with.pause) >= 150;
        check(`[worker] compat: ${htmlNames[6]}`, !paused && Object.values(gestures).every(same) && Math.abs(gestures.drag.with.dLng) > 5 && gestures.wheel.with.dZoom > 0.3,
            (paused ? 'the wheel events had a pause of 150 ms or more in each of 10 runs, so they were not one gesture: ' : '') + JSON.stringify(gestures));

        // A drag that starts while the picture of the worker covers the new canvas, with a tile that takes 5 s: at the first
        // `move` of the drag, the container has one canvas (the cover went at `movestart`, and did not wait for the tile).
        await page.route('**/no-such-slow-4960/**', r => setTimeout(() => r.fulfill({status: 404, body: ''}).catch(() => {}), 5000));
        await make('slow');
        await page.evaluate(async () => { const mod = await import('/dist/map-jr-gl-maplibre-compat.js'); new mod.Marker().setLngLat([0, 0]).addTo(window.htmlMap); window.htmlAtMove = null; window.htmlMap.on('move', () => { window.htmlAtMove ??= window.htmlMap.getContainer().querySelectorAll('canvas').length; }); });
        const covered = await page.waitForFunction(() => window.htmlMap.getContainer().querySelectorAll('canvas').length === 2, null, {polling: 'raf', timeout: 8000}).then(() => true, () => false);
        await page.mouse.move(150, 100); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(150 + i * 10, 100); await page.waitForTimeout(20); }
        await page.mouse.up();
        const slow = {covered, ...await page.evaluate(() => ({atFirstMove: window.htmlAtMove, renderer: window.htmlMap.renderer}))};
        await done();
        // A marker that is added while the first tiles load, one of them 5 s: the picture of the worker goes long before that tile is there.
        const loading = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), until = performance.now() + 12000;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:10'})), canvases = () => el.querySelectorAll('canvas').length;
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {slow: {type: 'raster', tiles: [location.origin + '/no-such-slow-4960/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'slow', type: 'raster', source: 'slow'}]}});
            await new Promise(r => { m.once('render', r); setTimeout(r, 8000); });
            const was = m.renderer;
            new mod.Marker().setLngLat([0, 0]).addTo(m);
            while (canvases() < 2 && performance.now() < until) await wait(5);
            const seen = canvases(), t0 = performance.now();
            while (canvases() > 1 && performance.now() < until) await wait(20);
            const out = {was, seen, ms: Math.round(performance.now() - t0), loaded: m.loaded()};
            m.remove(); el.remove();
            return out;
        });
        await page.unroute('**/no-such-slow-4960/**');
        check(`[worker] compat: ${htmlNames[9]}`, loading.was === 'worker' && loading.seen === 2 && loading.ms < 3500 && !loading.loaded, JSON.stringify(loading));
        check(`[worker] compat: ${htmlNames[7]}`, slow.covered && slow.atFirstMove === 1 && slow.renderer === 'main', JSON.stringify(slow));

        // A marker that is added after the input of a gesture and before the worker has reported it (every message of the
        // worker comes 500 ms late here): the map moves after the report, and the new engine does not lose the gesture. The
        // events are dispatched in the page, so that a loaded runner does not change what the gesture is.
        const late = (kind, withMarker) => page.evaluate(async ({kind, withMarker}) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:10'}));
            const code = `const post = self.postMessage.bind(self); self.postMessage = (m, t) => setTimeout(() => post(m, t), 500); importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, dragPan: {inertia: false}, createWorker: () => new Worker(url),
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
            await new Promise(r => { m.once('load', r); setTimeout(r, 12000); });
            await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
            const atLoad = m.renderer, c = m.getCanvas(), box = c.getBoundingClientRect(), at = x => ({bubbles: true, cancelable: true, clientX: box.left + x, clientY: box.top + 100});
            const pointer = (type, x, id, o) => c.dispatchEvent(new PointerEvent(type, {...at(x), pointerId: id, buttons: type === 'pointerup' ? 0 : o?.buttons ?? 1, isPrimary: id === 1, pointerType: 'mouse', button: 0, ...o}));
            if (kind === 'wheel') c.dispatchEvent(new WheelEvent('wheel', {...at(150), deltaY: -100}));
            else if (kind === 'pinch') {
                const finger = (type, id, x) => pointer(type, x, id, {pointerType: 'touch'});
                finger('pointerdown', 1, 120); finger('pointerdown', 2, 180);
                for (let i = 1; i <= 6; i++) { await frame(); finger('pointermove', 1, 120 - 8 * i); finger('pointermove', 2, 180 + 8 * i); }
                await frame(); await frame();
                finger('pointerup', 1, 72); finger('pointerup', 2, 228);
            } else {
                // (A drag with the right button, which rests before its release: no inertia, whose ease the new engine would run again.)
                const right = {button: 2, buttons: 2};
                pointer('pointerdown', 150, 1, right);
                for (const x of [180, 210]) { await frame(); pointer('pointermove', x, 1, right); }
                await wait(250);
                pointer('pointerup', 210, 1, right);
            }
            if (withMarker) new mod.Marker().setLngLat([0, 0]).addTo(m);
            // (The report of the gesture, then the move to this thread for the marker.)
            await wait(2000);
            const until = performance.now() + 12000;
            while ((m.isMoving() || withMarker && m.renderer !== 'main') && performance.now() < until) await wait(50);
            await wait(1000);
            const out = {atLoad, renderer: m.renderer, zoom: +m.getZoom().toFixed(2), bearing: +m.getBearing().toFixed(2)};
            m.remove(); el.remove(); URL.revokeObjectURL(url);
            return out;
        }, {kind, withMarker});
        const lateRuns = {};
        for (const kind of ['wheel', 'pinch', 'rotate']) lateRuns[kind] = {without: await late(kind, false), with: await late(kind, true)};
        const kept5155 = ({without: a, with: b}) => a.atLoad === 'worker' && b.atLoad === 'worker' && b.renderer === 'main' && Math.abs(a.zoom - b.zoom) <= 0.05 && Math.abs(a.bearing - b.bearing) <= 0.5;
        check(`[worker] compat: ${htmlNames[8]}`, Object.values(lateRuns).every(kept5155) && lateRuns.wheel.without.zoom > 3.05 && lateRuns.pinch.without.zoom > 3.5 && Math.abs(lateRuns.rotate.without.bearing) > 10, JSON.stringify(lateRuns));
    }
    // An HTML marker follows a drag in the frame after each pointer move, as the worker draws it, and does not wait for
    // the camera that the engine reports, which came one frame after the picture (#38). The worker here sends its
    // camera 150 ms late, so that the marker can only be in place in time when the page places it. (The page learns the
    // ground that the engine grabbed from the first report of the drag: the test waits for it after the first move.)
    if (mode === 'worker' && !workerCan) for (const name of ['an HTML marker follows a drag in the second frame after each pointer move, without waiting for the camera of the engine (#38)', 'a drag that starts during an easeTo does not jump back (#38)']) skip(`[worker] compat: ${name}`, noWorkerRender);
    else if (mode === 'worker') {
        const followed = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const code = `const post = self.postMessage.bind(self); self.postMessage = (m, t) => m && m.type === 'camera' ? setTimeout(() => post(m, t), 150) : post(m, t); importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 3, attributionControl: false, dragPan: {inertia: false}, createWorker: () => new Worker(url),
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('load', r); setTimeout(r, 12000); });
            const dot = Object.assign(document.createElement('div'), {style: 'width:4px;height:4px'});
            new mod.Marker({element: dot}).setLngLat([0, 0]).addTo(m);
            const x = () => +/translate\((-?\d+)px/.exec(dot.style.transform)[1];
            const frame = () => new Promise(r => requestAnimationFrame(r));
            const c = m.getCanvas(), r = c.getBoundingClientRect();
            const ptr = (type, px) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: r.left + px, clientY: r.top + 150, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
            const start = x(), moved = [];
            ptr('pointerdown', 260); ptr('pointermove', 250);
            await new Promise(res => setTimeout(res, 250));
            for (let i = 1; i <= 8; i++) { ptr('pointermove', 250 - i * 10); await frame(); await frame(); moved.push(start - x() - 10); }
            // A pause before the release, so that the drag ends without inertia, as in MapLibre GL JS (#479).
            await new Promise(res => setTimeout(res, 250));
            ptr('pointerup', 170);
            // (The last camera of the engine comes 150 ms late.)
            await new Promise(res => setTimeout(res, 400));
            const out = {renderer: m.renderer, moved, end: start - x(), project: Math.round(m.project([0, 0]).x) - x()};
            m.remove(); el.remove();
            return out;
        });
        check('[worker] compat: an HTML marker follows a drag in the second frame after each pointer move, without waiting for the camera of the engine (#38)',
            followed.renderer === 'worker' && followed.moved.every((d, i) => d === (i + 1) * 10) && followed.end === 90 && followed.project === 0, JSON.stringify(followed));
        // A drag that starts during an `easeTo` holds the ground where the engine stopped, not where the page last saw the
        // camera: the map does not jump back. The worker sends its camera 50 ms late, and the test logs each camera
        // in the worker, before the delay.
        const steps = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px'}));
            const code = `const post = self.postMessage.bind(self); self.postMessage = (m, t) => { if (m && m.type === 'camera') { post({type: 'test-camera', lng: m.lng, t: Date.now()}); setTimeout(() => post(m, t), 50); } else post(m, t); }; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const log = [];
            const m = new mod.Map({container: el, renderer: 'worker', center: [-150, 0], zoom: 3, attributionControl: false, dragPan: {inertia: false},
                createWorker: () => { const w = new Worker(url); w.addEventListener('message', e => { if (e.data?.type === 'test-camera') log.push(e.data); }); return w; },
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 12000); });
            const c = m.getCanvas(), r = c.getBoundingClientRect();
            const ptr = (type, px) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: r.left + px, clientY: r.top + 200, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
            const frame = () => new Promise(r => requestAnimationFrame(r));
            m.easeTo({center: [150, 0], duration: 3000, easing: t => t});
            await new Promise(r => setTimeout(r, 1000));
            const t0 = Date.now();
            ptr('pointerdown', 250); ptr('pointermove', 240);
            for (let i = 2; i <= 5; i++) { await frame(); ptr('pointermove', 250 - i * 10); }
            await frame(); await frame();
            ptr('pointerup', 200);
            await new Promise(r => setTimeout(r, 400));
            m.remove(); el.remove();
            // Pixels that the centre moved east between two reports, from the last report before the drag. A report that does
            // not move the centre is left out: the stop of the `easeTo` can come in a frame of its own before the first move,
            // and a report of 0 px then came first in some runs (#4402).
            const i0 = log.findIndex(s => s.t >= t0), perDegree = 512 * 8 / 360;
            return {renderer: m.renderer, steps: log.slice(Math.max(0, i0 - 1), i0 + 12).map((s, i, a) => i ? Math.round((s.lng - a[i - 1].lng) * perDegree) : null).slice(1).filter(d => d !== 0).slice(0, 6)};
        });
        // (Each move goes 10 px west, and the centre goes east. A jump back is a step west: the page's camera is 50 ms and
        // more than 57 px behind the engine's. The first step is 10 px or more: it is one move when the worker draws a
        // frame between the first move and the second, which happens in CI (#616), two moves when the second move
        // arrives before that frame, or a frame of the `easeTo`, about 19 px.)
        check('[worker] compat: a drag that starts during an easeTo does not jump back (#38)',
            steps.renderer === 'worker' && steps.steps.length >= 4 && steps.steps[0] >= 10 && steps.steps.every(d => d >= 0), JSON.stringify(steps));
    }
    // A worker that cannot make a WebGL2 context: the map goes to the main thread, `load` and `idle` fire, and what the
    // page sent before the fall back (the rules for requests, a change of the style) is not lost.
    // (The workers of these checks change OffscreenCanvas only where it exists: a worker without it, as in WebKit on
    // Windows, has no WebGL anyway, and the patch threw a ReferenceError that the page reported; #2875.)
    if (mode === 'worker') {
        const fell = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const seen = [], asked = [], warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' ')); // (with the default renderer 'auto' the map does not warn; #792)
            const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, createWorker: () => new Worker(url),
                transformRequest: (u, kind) => { asked.push(kind === 'Tile' && /\/14\//.test(u) ? 'view' : kind); return {url: u}; }});
            for (const type of ['load', 'idle', 'error']) m.on(type, () => seen.push(type));
            // A change of the style at once: it goes to the worker that fails.
            m.once('style.load', () => m.addLayer({id: 'fall-back-test', type: 'background', paint: {'background-color': '#f0f', 'background-opacity': 0.01}}));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 12000); });
            console.warn = warn;
            const out = {renderer: m.renderer, seen: [...new Set(seen)], warnings: warnings.filter(w => /^\[map-jr-gl\] E798 /.test(w)).length, tiles: asked.filter(k => k === 'view').length, layer: (await Promise.race([m.queryRenderedFeatures({layers: ['building']}), new Promise(r => setTimeout(() => r([]), 4000))])).length};
            m.remove(); el.remove();
            return out;
        });
        // (Only the tiles of the view count: the coarse overview tiles come later and could hide a tile of the view that
        // the new engine fetched before it had the rules for requests; #355.)
        check('[worker] a worker without WebGL2 and renderer \'auto\': the map uses the main thread without a warning, load and idle fire, and transformRequest sees the tile requests of the view',
            fell.renderer === 'main' && fell.warnings === 0 && fell.seen.includes('load') && fell.seen.includes('idle') && !fell.seen.includes('error') && fell.tiles > 0 && fell.layer > 0, JSON.stringify(fell));
    }
    // The data that setData gives to the worker that fails reaches the engine on the main thread (#852).
    if (mode === 'worker') {
        const data = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 2, createWorker: () => new Worker(url),
                style: {version: 8, sources: {pts: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'p', type: 'circle', source: 'pts'}]}});
            m.once('style.load', () => m.getSource('pts').setData({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [1, 1]}}]}));
            let count = 0;
            for (let i = 0; i < 16 && !count; i++) { await new Promise(r => setTimeout(r, 500)); count = m.renderer === 'main' ? (await m.querySourceFeatures('pts')).length : 0; }
            const out = {renderer: m.renderer, count};
            m.remove(); el.remove();
            return out;
        });
        check('[worker] the data of setData that went to a worker without WebGL2 reaches the engine on the main thread (#852)',
            data.renderer === 'main' && data.count === 1, JSON.stringify(data));
    }
    // Data that comes while the first URLs of the style load goes to the worker with its start. It must reach the engine on the main thread too (#5818).
    if (mode === 'worker') {
        const answers = '**/no-such-5818-*';
        await page.route(answers, async route => {
            const [, name, ms] = /5818-(\w+)-(\d+)/.exec(route.request().url());
            await new Promise(r => setTimeout(r, +ms));
            await route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}}]})}).catch(() => {}); // (the page aborts a request that a newer one replaces)
        });
        const drawn = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const worker = URL.createObjectURL(new Blob([code], {type: 'text/javascript'})), url = name => `${location.origin}/no-such-5818-${name}`;
            const dot = (id, name) => ({type: 'Feature', id, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}}), nine = {add: [dot(9, 'nine')]};
            const layer = {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 9}}, source = name => ({type: 'geojson', data: url(name)});
            const cases = {
                updateData: ['first,nine', {p: source('first-300')}, m => m.getSource('p').updateData(nine)],
                'setData, an object': ['nine', {p: source('first-300')}, m => m.getSource('p').setData(dot(9, 'nine'))],
                'setData, a URL that answers before another source': ['second', {p: source('first-300'), slow: source('slow-600')}, m => m.getSource('p').setData(url('second-50'))],
                'updateData after addSource': ['first,nine', {slow: source('slow-300')}, m => { m.addSource('p', source('first-300')); m.addLayer(layer); return m.getSource('p').updateData(nine); }],
            };
            for (const [name, [want, sources, call]] of Object.entries(cases)) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 2, createWorker: () => new Worker(worker), style: {version: 8, sources, layers: sources.p ? [layer] : []}});
                let errors = 0, names;
                m.on('error', () => errors++);
                while (!m.getSource(sources.p ? 'p' : 'slow')) await wait(5);
                const early = !m.loaded() && !m.renderer; // (the call comes before the first engine)
                await call(m);
                for (let i = 0; i < 200 && (names !== want || m.renderer !== 'main'); i++) { await wait(50); names = m.getLayer('p') && (await m.queryRenderedFeatures([150, 100], {layers: ['p']})).map(f => f.properties.name).sort().join(); }
                out[name] = [names === want && early && m.renderer === 'main' && !errors, names, early, m.renderer, errors];
                m.remove(); el.remove();
            }
            return out;
        }).catch(e => ({threw: [false, e.message]}));
        await page.unroute(answers);
        check('[worker] updateData() and setData() while the first URLs load reach the engine on the main thread when the worker has no WebGL2 (#5818)', Object.values(drawn).every(([ok]) => ok), JSON.stringify(drawn));
    }
    // A map whose worker cannot make a WebGL2 context behaves as a map that started on the main thread (#777): a source
    // that fails gives one error, an easeTo of 60 s that started before the fall back still runs, and cooperativeGestures
    // turned on after the fall back sets touch-action on the canvas that the map shows and blocks a plain wheel.
    if (mode === 'worker') {
        const same = {};
        for (const kind of ['main', 'fallback']) same[kind] = await page.evaluate(async kind => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:1000'}));
            const wait = ms => new Promise(r => setTimeout(r, ms)), errors = [], idles = [];
            const m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 2, pitch: 20, ...(kind === 'main' ? {renderer: 'main'} : {createWorker: () => new Worker(url)}),
                style: {version: 8, sources: {gone: {type: 'vector', url: '/no-such-tilejson.json'}, bad: {type: 'geojson', data: '/no-such-file.geojson'}}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#ccc'}}]}});
            m.on('error', e => errors.push(String(e.error?.message).replace(location.origin, '')));
            m.on('idle', () => idles.push(m.isMoving()));
            m.easeTo({zoom: 5, duration: 60000, easing: t => t});
            await wait(3000);
            const easing = {moving: m.isMoving(), idles: idles.length, zoomed: m.getZoom() > 2.02, pitch: m.getPitch()};
            m.stop();
            await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            m.cooperativeGestures.enable();
            const mac = navigator.userAgent.includes('Mac'), cg = m.cooperativeGestures;
            const bypass = [cg.isBypassed(new WheelEvent('wheel', {[mac ? 'metaKey' : 'ctrlKey']: true})), cg.isBypassed(new WheelEvent('wheel', {[mac ? 'ctrlKey' : 'metaKey']: true}))];
            await wait(500);
            const z = m.getZoom(), r = m.getCanvas().getBoundingClientRect();
            m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY: -300, clientX: r.left + 300, clientY: r.top + 200, bubbles: true, cancelable: true}));
            await wait(800);
            const out = {renderer: m.renderer, errors: errors.sort(), ...easing, touch: m.getCanvas().style.touchAction, wheel: Math.abs(m.getZoom() - z) > 0.01, bypass, canvases: el.querySelectorAll('canvas').length};
            m.remove(); el.remove();
            return out;
        }, kind);
        const {renderer, ...main} = same.main, {renderer: fellTo, ...fell} = same.fallback;
        check('[worker] a map that fell back to the main thread behaves as one that started there: one error for each failed source, an easeTo of 60 s keeps running, and cooperativeGestures blocks the wheel on the canvas it shows (#777) and isBypassed() is true with Ctrl (⌘ on a Mac) only (#1725)',
            renderer === 'main' && fellTo === 'main' && JSON.stringify(main) === JSON.stringify(fell) && main.errors.length === 2 && main.moving && main.idles === 0 && main.touch === 'pan-x pan-y' && !main.wheel && main.bypass.join() === 'true,false',
            JSON.stringify(same));
        // Two maps that fall back and share one style object, with a GeoJSON source that fails: each fires its own one error.
        const pair = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const style = {version: 8, sources: {bad: {type: 'geojson', data: '/no-such-shared.geojson'}}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#ccc'}}]};
            const maps = [0, 1].map(() => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, style, attributionControl: false, createWorker: () => new Worker(url)}), errors = [];
                m.on('error', e => errors.push(String(e.error?.message)));
                return {m, el, errors};
            });
            await Promise.all(maps.map(({m}) => new Promise(r => { m.once('idle', r); setTimeout(r, 10000); })));
            await new Promise(r => setTimeout(r, 2000));
            const out = maps.map(({m, errors}) => ({renderer: m.renderer, errors: errors.length}));
            for (const {m, el} of maps) { m.remove(); el.remove(); }
            return out;
        });
        check('[worker] two maps that fall back and share a style object with a GeoJSON source that fails: each map fires one error (#777)',
            pair.every(p => p.renderer === 'main' && p.errors === 1), JSON.stringify(pair));
    }
    // `setLoadingGrid(false)` before the fall back to the main thread (#4381): the engine on the main thread draws no grid, as
    // the option `loadingGrid: true` alone would. The tiles of `v` never answer; the map is read from screenshots, once its
    // corner has the color of the background (#f0e8d8), as in drawing.mjs (#3945).
    if (mode === 'worker') {
        const held = [];
        await page.route(/\/t4381\//, route => { held.push(route); });
        const seen = {};
        try {
            seen.renderer = await page.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
                const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
                window.fall4381El = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:160px;z-index:1000;background:#000'}));
                const style = {version: 8, sources: {v: {type: 'vector', tiles: [location.origin + '/t4381/{z}/{x}/{y}.pbf']}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f0e8d8'}}, {id: 'f', type: 'fill', source: 'v', 'source-layer': 'water'}]};
                window.fall4381 = new mod.Map({container: window.fall4381El, renderer: 'worker', createWorker: () => new Worker(url), attributionControl: false, center: [0, 0], zoom: 1, style, loadingGrid: true});
                window.fall4381.setLoadingGrid(false);
                return window.fall4381.renderer;
            });
            const lines = async () => {
                const {data: d} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 200, height: 160}})), off = i => Math.abs(d[i] - 0xf0) + Math.abs(d[i + 1] - 0xe8) + Math.abs(d[i + 2] - 0xd8) > 12;
                if (off(0)) return -1;
                let n = 0;
                for (let i = 0; i < d.length; i += 4) if (off(i)) n++;
                return n;
            };
            let n = -1;
            for (const end = performance.now() + 15000; n < 0 && performance.now() < end; await new Promise(r => setTimeout(r, 100))) n = await lines();
            // (Half a second after the background shows: the grid shows in the same frame as the background.)
            if (n >= 0) { await new Promise(r => setTimeout(r, 500)); n = await lines(); }
            seen.lines = n;
            seen.renderer = await page.evaluate(() => window.fall4381.renderer);
        } catch (e) { seen.error = String(e); }
        await page.evaluate(() => { window.fall4381?.remove(); window.fall4381El?.remove(); window.fall4381 = window.fall4381El = undefined; });
        await Promise.all(held.map(route => route.fulfill({status: 200, body: ''}).catch(() => {})));
        await page.unroute(/\/t4381\//);
        check('[worker] setLoadingGrid(false) before the fall back to the main thread: the engine there draws no grid (#4381)', seen.renderer === 'main' && seen.lines === 0, JSON.stringify(seen));
    }
    // The same with the engine chunk delayed by 6 seconds, on a page of its own (the chunk is not in its module cache).
    // The watch of the worker must not count while the chunk loads: one warning, no `webglcontextlost`, one canvas.
    // (A browser that cannot render in a worker goes to the main thread before the worker of the test can fail.)
    if (mode === 'worker' && !workerCan) skip('[worker] a worker without WebGL2, renderer \'worker\' and an engine chunk that takes 6 seconds: one engine on the main thread, one warning, and no webglcontextlost', noWorkerRender);
    else if (mode === 'worker') {
        const slowContext = await page.context().browser().newContext({viewport: page.viewportSize()}), slow = await slowContext.newPage();
        await slow.route(/engine-entry-.*\.js/, async r => { await new Promise(f => setTimeout(f, 6000)); await r.continue(); });
        await slow.goto(page.url());
        const late = await slow.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
            const seen = [], warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker', createWorker: () => new Worker(url)});
            for (const type of ['load', 'idle', 'error', 'webglcontextlost']) m.on(type, () => seen.push(type));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 20000); });
            await new Promise(r => setTimeout(r, 2000));
            console.warn = warn;
            const out = {renderer: m.renderer, seen: [...new Set(seen)], warnings: warnings.filter(w => /^\[map-jr-gl\] E798 /.test(w)).length, canvases: el.querySelectorAll('canvas').length};
            m.remove(); el.remove();
            return out;
        });
        await slowContext.close();
        check('[worker] a worker without WebGL2, renderer \'worker\' and an engine chunk that takes 6 seconds: one engine on the main thread, one warning, and no webglcontextlost',
            late.renderer === 'main' && late.seen.includes('idle') && !late.seen.includes('webglcontextlost') && !late.seen.includes('error') && late.warnings === 1 && late.canvases === 1, JSON.stringify(late));
    }
    // The globe part of the worker does not load (#2026): the map fires the error that names the part, and it moves to
    // the main thread without a second warning that names a lost WebGL context.
    if (mode === 'worker' && !workerCan) skip('[worker] a globe part that does not load: one error that names the part, no warning about a lost context (#2026)', noWorkerRender);
    else if (mode === 'worker') {
        const partContext = await page.context().browser().newContext({viewport: page.viewportSize()}), partPage = await partContext.newPage();
        await partPage.route(/map-jr-gl-worker-globe\.js/, r => r.abort());
        await partPage.goto(page.url());
        const part = await partPage.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const errors = [], warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const m = new mod.Map({container: el, renderer: 'worker', style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 1, attributionControl: false});
            m.on('error', e => errors.push(e.error.message));
            // (The watch of a worker takes 5 seconds: the map has moved to the main thread, or not at all, after 9.)
            await new Promise(r => setTimeout(r, 9000));
            console.warn = warn;
            const out = {renderer: m.renderer, errors: errors.filter(t => t.includes('E31846')).length, lost: warnings.filter(w => /E798 /.test(w) && /context was lost/.test(w)).length};
            m.remove(); el.remove();
            return out;
        });
        await partContext.close();
        check('[worker] a globe part that does not load: one error that names the part, no warning about a lost context (#2026)', part.errors === 1 && part.lost === 0, JSON.stringify(part));
    }
    // A worker whose WebGL context is lost (#78). In each case the map must go to the main thread and warn once.
    // - `now`: each worker loses the context directly after the start, before its first frame or just after it.
    // - `quiet`: the first worker loses the context after some frames, so the map starts a second worker. That one gets
    //   no event and cannot draw (each drawing call fails, and the worker keeps that error to itself), so it reports
    //   no frame. After 5 seconds the map goes to the main thread.
    // - `hang`: as `quiet`, but the second worker draws its first frame and then stops: it takes no messages and draws
    //   nothing. This is what Safari 27.2 did on a machine without a GPU (the debug record of the Safari job of
    //   2026-11-12: one loss, one restore, a first frame, and then no answer from the worker).
    // - `hidden`: as `hang`, while the page is hidden for 8 seconds. That time does not count, because an engine draws
    //   nothing for a hidden page.
    // - `first`: the first worker draws its first frame and then stops, with no lost context at all (#119).
    // - `late`: as `first`, but the worker stops 3 seconds after its first frame, when the first 5 seconds of the watch have not ended (#4393).
    if (mode === 'worker' && !workerCan) {
        for (const name of ['a worker that loses its WebGL context at once: the map goes to the main thread after one or two losses, warns once, and load and idle fire',
            'one loss, one restore, then a worker that cannot draw: the map goes to the main thread after 5 seconds, warns once, and load and idle fire',
            'one loss, one restore, then a worker that stops after its first frame: the map goes to the main thread after 5 seconds, warns once, and load and idle fire',
            'the same while the page is hidden for 8 seconds: the map stays with the worker for that time, and goes to the main thread 5 seconds later',
            'a worker that stops after its first frame at its first start, with no lost context: the map goes to the main thread after 5 seconds, warns once, and load and idle fire',
            'a worker that stops 3 seconds after its first frame, on a map at rest: the map goes to the main thread, warns once, and load and idle fire (#4393)',
            'a worker whose animation frames stop after 15 seconds stays the engine of its map for 35 seconds more (#4393)',
            'a worker that waits 8 seconds for its WebGL context stays the engine of its map, and one that never gets it goes to the main thread after 30 seconds (#4831)',
            'a worker that waits 7 seconds in toBlob() for the GPU stays the engine of its map, and the image comes (#5797)',
            'a worker that waits 7 seconds for the link of a shader program without KHR_parallel_shader_compile, before its first frame or after it, stays the engine of its map (#4931)',
            'a worker that stops right after a wait for the link of a shader program without KHR_parallel_shader_compile goes to the main thread within 15 seconds and not after 30 (#4931)',
            'a second map after an engine worker that stopped: with the same createWorker, it draws on the main thread at once and starts no engine worker; with another, it draws in a worker (#4196)',
            'a second map after an engine worker that was busy for 7 s after its first frame and then answered: with the same createWorker, it draws in a worker (#4931)']) skip(`[worker] ${name}`, noWorkerRender);
    } else if (mode === 'worker') {
        // (One run of a case: the page script returns what it saw. `slowStart` says that the first worker did not draw in time.)
        const runKind = kind => page.evaluate(async kind => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const wrap = then => URL.createObjectURL(new Blob([`const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) { const lose = () => gl.getExtension('WEBGL_lose_context').loseContext(); ${then} } return gl; }; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                const now = wrap('setTimeout(lose, 0);');
                // (The first worker loses its context directly after the message of its first frame, and not after a count of animation frames:
                // the map then knows that the worker drew, however slowly the frames come.)
                const later = wrap(`const post = self.postMessage; self.postMessage = function (m, ...rest) { post.call(this, m, ...rest); if (m && m.type === 'frame' && !self.lostOnce) { self.lostOnce = true; setTimeout(lose, 100); } };`);
                const silent = wrap(`self.onerror = () => true; for (const call of ['clear', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[call] = () => { throw new Error('no drawing'); };`);
                // (The worker stops 50 ms after the message of its first frame: a loop without end, until the map ends the worker.)
                const hang = URL.createObjectURL(new Blob([`const post = self.postMessage; self.postMessage = function (m, ...rest) { post.call(this, m, ...rest); if (m && m.type === 'frame') setTimeout(() => { for (;;); }, 50); }; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                // (`late`: the same, 3 seconds after the frame, when the watch of the first 5 seconds has not yet ended: #4393.)
                const lateHang = URL.createObjectURL(new Blob([`const post = self.postMessage; self.postMessage = function (m, ...rest) { post.call(this, m, ...rest); if (m && m.type === 'frame' && !self.stopping) { self.stopping = true; setTimeout(() => { for (;;); }, 3000); } }; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                const seen = [], warnings = [], warn = console.warn, start = performance.now();
                console.warn = (...a) => warnings.push(a.join(' '));
                let lost = 0, secondLoss = 0;
                const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker',
                    createWorker: () => new Worker(kind === 'late' ? lateHang : kind === 'first' ? hang : kind === 'now' ? now : !lost ? later : kind === 'quiet' ? silent : hang)});
                for (const type of ['load', 'idle', 'error']) m.on(type, () => seen.push(type));
                m.on('webglcontextlost', () => { if (++lost === 2) secondLoss = performance.now(); });
                let firstLoss = 0, hide = false, whileHidden;
                if (kind === 'hidden') Object.defineProperty(document, 'hidden', {get: () => hide, configurable: true});
                m.once('webglcontextlost', () => {
                    firstLoss = performance.now();
                    hide = true;
                    setTimeout(() => { whileHidden = m.renderer; hide = false; }, 8000);
                });
                // Wait until the map is on the main thread with its tiles, with a generous limit (#2087): a loaded runner
                // takes longer than 30 s for the hidden case, and `step` names what had not happened at the limit.
                let toMain = 0, step = null;
                for (const until = performance.now() + 60000; !(m.renderer === 'main' && m.areTilesLoaded()); ) {
                    if (performance.now() > until) { step = !firstLoss && kind !== 'first' && kind !== 'late' ? 'first loss' : kind !== 'now' && kind !== 'first' && kind !== 'late' && !secondLoss ? 'second loss' : m.renderer !== 'main' ? 'main thread' : 'tiles loaded'; break; }
                    await new Promise(r => setTimeout(r, 100)); if (!toMain && m.renderer === 'main') toMain = performance.now() - start;
                }
                console.warn = warn;
                delete document.hidden; // (the property of the test: the one of the browser is on the prototype)
                const out = {step, renderer: m.renderer, lost, whileHidden, seen: [...new Set(seen)], warnings: warnings.filter(w => /^\[map-jr-gl\] E798 \S+ why="(the WebGL context was lost|the worker did not draw or answer within 5 seconds)"/.test(w)).length,
                    why: (warnings.map(w => /^\[map-jr-gl\] E798 \S+ why="([^"]*)"/.exec(w)).find(Boolean) || [])[1],
                    slowStart: kind !== 'now' && kind !== 'first' && kind !== 'late' && lost === 1 && !secondLoss,
                    waited: secondLoss && firstLoss ? Math.round(secondLoss - firstLoss) : null, toMain: Math.round(toMain), loaded: m.areTilesLoaded(), layer: (await Promise.race([m.queryRenderedFeatures({layers: ['building']}), new Promise(r => setTimeout(() => r([]), 4000))])).length};
                m.remove(); el.remove();
                return out;
            }, kind);
        for (const kind of ['now', 'quiet', 'hang', 'hidden', 'first', 'late']) {
            let fell;
            // The run needs a first worker that draws and then loses its context inside the watch of 5 seconds. A runner under
            // load (Firefox without a GPU, a suite beside it) can take longer than 5 seconds for the first frame: the watch then
            // ends the first worker, the map counts one loss and never starts the scripted second worker (`waited: null`,
            // `toMain` near 5000; #2087). That run did not measure the case, so it runs again, up to three times.
            for (let attempt = 1; attempt <= 3; attempt++) {
                fell = await runKind(kind);
                if (!fell.slowStart) break;
                console.log(`INFO  [worker] ${kind}: the first worker did not draw within 5 seconds (toMain ${fell.toMain} ms), run ${attempt} of 3`);
            }
            // (E798 names the cause: a context that the browser reported lost, or a watch of 5 seconds that ran out, #3541.)
            const cause = kind === 'now' ? 'the WebGL context was lost' : 'the worker did not draw or answer within 5 seconds';
            const ok = fell.why === cause && fell.renderer === 'main' && fell.seen.includes('load') && fell.seen.includes('idle') && !fell.seen.includes('error') && fell.warnings === 1 && fell.loaded && fell.layer > 0;
            if (kind === 'now') check('[worker] a worker that loses its WebGL context at once: the map goes to the main thread after one or two losses, warns once, and load and idle fire', ok && fell.lost <= 2, JSON.stringify(fell));
            else if (kind === 'quiet' || kind === 'hang') check(`[worker] one loss, one restore, then a worker that ${kind === 'quiet' ? 'cannot draw' : 'stops after its first frame'}: the map goes to the main thread after 5 seconds, warns once, and load and idle fire`, ok && fell.lost === 2 && fell.waited >= 5000 && fell.waited < 9000, JSON.stringify(fell));
            else if (kind === 'late') check('[worker] a worker that stops 3 seconds after its first frame, on a map at rest: the map goes to the main thread, warns once, and load and idle fire (#4393)', ok && fell.lost === 1 && fell.toMain >= 8000 && fell.toMain < 30000, JSON.stringify(fell));
            else if (kind === 'first') check('[worker] a worker that stops after its first frame at its first start, with no lost context: the map goes to the main thread after 5 seconds, warns once, and load and idle fire', ok && fell.lost === 1 && fell.toMain >= 5000 && fell.toMain < 10000, JSON.stringify(fell));
            else check('[worker] the same while the page is hidden for 8 seconds: the map stays with the worker for that time, and goes to the main thread 5 seconds later', ok && fell.lost === 2 && fell.whileHidden === 'worker' && fell.waited >= 13000, JSON.stringify(fell));
        }
        // Safari 27.2 on the macOS runner hangs each engine worker, and it ended the page after a few of them (#4196). After
        // the first hang, a map of the page with the same way of making workers goes to the main thread at once, and a map
        // with another way of making workers still draws in a worker.
        const again = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            // (A worker of this URL stops 50 ms after the message of its first frame, as the case `first` above; a tile worker sends no frame.)
            const hang = URL.createObjectURL(new Blob([`const post = self.postMessage; self.postMessage = function (m, ...rest) { post.call(this, m, ...rest); if (m && m.type === 'frame') setTimeout(() => { for (;;); }, 50); }; importScripts(${file});`], {type: 'text/javascript'}));
            const plainUrl = URL.createObjectURL(new Blob([`importScripts(${file});`], {type: 'text/javascript'}));
            let made = 0;
            const hanging = () => (made++, new Worker(hang)), plain = () => new Worker(plainUrl);
            // (`main`: the map of the hanging worker waits for an idle on the main thread. The map can go idle in the 50 ms between
            // the first frame of the worker and its hang, and a map removed then never saw the hang: Firefox on Windows, #4353.)
            const one = async (createWorker, main) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const warnings = [], warn = console.warn, start = performance.now();
                console.warn = (...a) => warnings.push(a.join(' '));
                const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker', createWorker});
                const idle = await new Promise(r => {
                    const limit = setTimeout(() => { m.off('idle', on); r(false); }, 60000);
                    const on = () => { if (!main || m.renderer === 'main') { clearTimeout(limit); m.off('idle', on); r(true); } };
                    m.on('idle', on);
                });
                console.warn = warn;
                const out = {idle, renderer: m.renderer, ms: Math.round(performance.now() - start), why: (warnings.map(w => /^\[map-jr-gl\] E798 \S+ why="([^"]*)"/.exec(w)).find(Boolean) || [])[1]};
                m.remove(); el.remove();
                return out;
            };
            const first = await one(hanging, true), before = made, second = await one(hanging), other = await one(plain);
            return {first, second, other, workersOfSecond: made - before};
        });
        // An engine worker that is busy and not hung answers later: in Firefox on the macOS runner, the links of the shaders
        // kept one engine worker of about 500 from answering for more than 4 s after its first frame. Its map moves to the
        // main thread, and a later map with the same createWorker still draws in a worker (#4931). Here the first worker
        // blocks for 7 s after the message of its first frame and then runs on; the later workers do not block. The style
        // has only a background, so that the first frame has no hold for tiles and the watch moves the map after 5 s.
        const busy = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            const blockUrl = URL.createObjectURL(new Blob([`const post = self.postMessage; self.postMessage = function (m, ...rest) { post.call(this, m, ...rest); if (m && m.type === 'frame' && !self.blocked) { self.blocked = true; setTimeout(() => { for (const end = performance.now() + 7000; performance.now() < end; ); }, 0); } }; importScripts(${file});`], {type: 'text/javascript'}));
            const plainUrl = URL.createObjectURL(new Blob([`importScripts(${file});`], {type: 'text/javascript'}));
            // (createWorker also makes the tile workers, which send no frame: each worker made before the move gets the code
            // that blocks. `answered`: the time of the first answer of the busy worker after the move, which its map reads. Without
            // it, after 15 s, the second map starts all the same.)
            let made = 0, moved = null, answered = null;
            const start = performance.now();
            const createWorker = () => {
                made++;
                if (moved !== null) return new Worker(plainUrl);
                const w = new Worker(blockUrl);
                w.addEventListener('message', e => { if (moved !== null && answered === null && (e.data?.type === 'pong' || e.data?.type === 'frame')) answered = Math.round(performance.now() - start); });
                return w;
            };
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const why = () => warnings.map(w => (/^\[map-jr-gl\] E798 \S+ why="([^"]*)"/.exec(w) || [])[1]).filter(Boolean);
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#468'}}]};
            const make = () => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                return [el, new mod.Map({container: el, style, attributionControl: false, renderer: 'worker', createWorker})];
            };
            const [el1, first] = make();
            for (const until = start + 60000; performance.now() < until && moved === null; await new Promise(r => setTimeout(r, 50))) if (first.renderer === 'main') moved = Math.round(performance.now() - start);
            const firstWhy = why();
            for (const until = performance.now() + 15000; moved !== null && answered === null && performance.now() < until; ) await new Promise(r => setTimeout(r, 50));
            await new Promise(r => setTimeout(r, 200));
            const before = made, [el2, second] = make();
            const idle = await Promise.race([second.once('idle').then(() => true), new Promise(r => setTimeout(() => r(false), 60000))]);
            console.warn = warn;
            const out = {moved, answered, firstWhy, idle, renderer: second.renderer, workersOfSecond: made - before, secondWhy: why().slice(firstWhy.length)};
            first.remove(); second.remove(); el1.remove(); el2.remove();
            return out;
        });
        // A browser can stop the animation frames of a healthy worker (a page that is out of view, a phone). After the first
        // 15 seconds of the watch, the engine answers a ping from its message handler, so the map stays with that worker (#4393).
        const frames = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            const url = URL.createObjectURL(new Blob([`const raf = self.requestAnimationFrame; self.requestAnimationFrame = cb => performance.now() > 15000 ? 0 : raf.call(self, cb); importScripts(${file});`], {type: 'text/javascript'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker', createWorker: () => new Worker(url)});
            const idle = await Promise.race([m.once('idle').then(() => true), new Promise(r => setTimeout(() => r(false), 60000))]);
            await new Promise(r => setTimeout(r, 35000));
            console.warn = warn;
            const out = {idle, renderer: m.renderer, warnings: warnings.filter(w => /E798/.test(w)).length};
            m.remove(); el.remove();
            return out;
        });
        check('[worker] a worker whose animation frames stop after 15 seconds stays the engine of its map for 35 seconds more (#4393)', frames.idle && frames.renderer === 'worker' && frames.warnings === 0, JSON.stringify(frames));
        // The browser gives a worker its WebGL context when the GPU has done the work that was queued before: after a map
        // with 3D terrain in software GL, a new worker waited 5 to 15 s (#4831). Those seconds do not count for the watch, up
        // to 30 s. Here `getContext` in the worker blocks for 8 s (`slow`) or never returns (`never`); the two maps start
        // together. `first` is the time of the first `render` of the slow map (the precondition: after the 8 s).
        const asking = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            const blocked = wait => URL.createObjectURL(new Blob([`const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { if (/webgl/.test(kind)) for (const end = performance.now() + ${wait}; performance.now() < end; ); return get.call(this, kind, ...rest); }; importScripts(${file});`], {type: 'text/javascript'}));
            const slowUrl = blocked(8000), neverUrl = blocked(1e9), warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const one = async (url, main) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const start = performance.now(), m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker', createWorker: () => new Worker(url)});
                const first = await new Promise(r => { m.once('render', () => r(Math.round(performance.now() - start))); setTimeout(() => r(null), 60000); });
                let toMain = null;
                for (const until = performance.now() + (main ? 60000 : 2000); performance.now() < until && toMain === null; await new Promise(r => setTimeout(r, 200))) if (m.renderer === 'main') toMain = Math.round(performance.now() - start);
                const out = {first, renderer: m.renderer, toMain};
                m.remove(); el.remove();
                return out;
            };
            const [slow, never] = await Promise.all([one(slowUrl, false), one(neverUrl, true)]);
            console.warn = warn;
            return {slow, never, warnings: warnings.filter(w => /E798/.test(w)).map(w => (/why="([^"]*)"/.exec(w) || [])[1])};
        });
        check('[worker] a worker that waits 8 seconds for its WebGL context stays the engine of its map, and one that never gets it goes to the main thread after 30 seconds (#4831)',
            asking.slow.first >= 8000 && asking.slow.renderer === 'worker' && asking.never.renderer === 'main' && asking.never.toMain >= 30000 && asking.warnings.length === 1
                && asking.warnings[0] === 'the worker did not draw or answer within 5 seconds', (asking.slow.renderer !== 'worker' || asking.slow.first >= 8000 ? '' : '(the precondition failed: the slow map drew before 8 s) ') + JSON.stringify(asking));
        // In Chromium, `convertToBlob` in the worker waits until the GPU has done the work that was queued before, also that of
        // other canvases, and the worker takes no message meanwhile: the watch moved a working map, and `toBlob()` failed with
        // E10022 (#5797). Here the call blocks for 7 s. `blocked` is how long the image took (the precondition).
        const shooting = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            const url = URL.createObjectURL(new Blob([`const take = OffscreenCanvas.prototype.convertToBlob; OffscreenCanvas.prototype.convertToBlob = function (...args) { for (const end = performance.now() + 7000; performance.now() < end; ); return take.apply(this, args); }; importScripts(${file});`], {type: 'text/javascript'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]}, center: [0, 0], zoom: 2, attributionControl: false, renderer: 'worker', createWorker: () => new Worker(url)});
            await m.once('idle');
            const start = performance.now(), image = await m.toBlob().then(b => b.type, e => String(e.message)), blocked = Math.round(performance.now() - start);
            // (The watch would move the map within 5 s of the end of the block: the check waits that long.)
            await new Promise(r => setTimeout(r, 6000));
            console.warn = warn;
            const out = {image, blocked, renderer: m.renderer, warnings: warnings.filter(w => /E798/.test(w))};
            m.remove(); el.remove();
            return out;
        });
        check('[worker] a worker that waits 7 seconds in toBlob() for the GPU stays the engine of its map, and the image comes (#5797)',
            shooting.image === 'image/png' && shooting.blocked >= 7000 && shooting.renderer === 'worker' && shooting.warnings.length === 0, JSON.stringify(shooting));
        // Without KHR_parallel_shader_compile (Firefox), a query of the state of a program waits until its link has ended, and
        // the worker takes no message meanwhile. On the macOS runner of CI one such wait took 5.1 to 5.3 s, and the watch moved
        // a working map (#4931). Here the worker has no such extension, and its first query of LINK_STATUS (`before`, before
        // the first frame) or its first one after its first frame (`after`) blocks for 7 s. `blocked` is the time when the block
        // ended (the precondition), and `first` the time of the first `render`. The worker of `hang` instead stops for good in
        // the task after its first query of LINK_STATUS after its first frame: the end of the wait must not keep its map waiting.
        const linking = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const file = JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js');
            const blocked = (after, hang) => URL.createObjectURL(new Blob([`const P = WebGL2RenderingContext.prototype, ext = P.getExtension, gpp = P.getProgramParameter; let drew = !${after}, done = false;
                P.getExtension = function (name) { return name === 'KHR_parallel_shader_compile' ? null : ext.call(this, name); };
                P.getProgramParameter = function (p, name) { if (drew && !done && name === this.LINK_STATUS) { done = true; if (${hang}) { self.postMessage({blocked: true}); setTimeout(() => { for (;;); }, 0); } else { for (const end = performance.now() + 7000; performance.now() < end; ); self.postMessage({blocked: true}); } } return gpp.call(this, p, name); };
                const post = self.postMessage; self.postMessage = function (m, ...rest) { if (m && m.type === 'frame') drew = true; return post.call(this, m, ...rest); };
                importScripts(${file});`], {type: 'text/javascript'}));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const one = async (after, hang = false) => {
                const url = blocked(after, hang), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                // (createWorker makes the tile workers too: they query no program.)
                let ended = null;
                const start = performance.now(), m = new mod.Map({container: el, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14, attributionControl: false, renderer: 'worker', createWorker: () => {
                    const w = new Worker(url);
                    w.addEventListener('message', e => { if (e.data?.blocked) ended = Math.round(performance.now() - start); });
                    return w;
                }});
                const first = await new Promise(r => { m.once('render', () => r(Math.round(performance.now() - start))); setTimeout(() => r(null), 60000); });
                let toMain = null;
                if (hang) for (const until = start + 60000; performance.now() < until && toMain === null; await new Promise(r => setTimeout(r, 100))) if (m.renderer === 'main') toMain = Math.round(performance.now() - start - ended);
                const idle = await Promise.race([m.once('idle').then(() => true), new Promise(r => setTimeout(() => r(false), 60000))]);
                for (const until = performance.now() + 15000; ended === null && performance.now() < until; ) await new Promise(r => setTimeout(r, 100));
                // (The watch would move the map within 5 s of the end of the block: the check waits that long.)
                await new Promise(r => setTimeout(r, 6000));
                const out = {blocked: ended, first, idle, renderer: m.renderer, ...hang && {toMain}};
                m.remove(); el.remove();
                return out;
            };
            const why = () => warnings.filter(w => /E798/.test(w)).map(w => (/why="([^"]*)"/.exec(w) || [])[1]);
            const [before, after] = await Promise.all([one(false), one(true)]);
            const waited = why(), hang = await one(true, true);
            console.warn = warn;
            return {before, after, warnings: waited, hang: {...hang, why: why().slice(waited.length)}};
        });
        check('[worker] a worker that waits 7 seconds for the link of a shader program without KHR_parallel_shader_compile, before its first frame or after it, stays the engine of its map (#4931)',
            linking.before.blocked >= 7000 && linking.before.first >= 7000 && linking.after.blocked >= 7000 && [linking.before, linking.after].every(r => r.idle && r.renderer === 'worker') && linking.warnings.length === 0,
            (linking.before.blocked >= 7000 && linking.after.blocked >= 7000 ? '' : '(the precondition failed: a worker did not block for 7 s) ') + JSON.stringify({...linking, hang: undefined}));
        // (`toMain` counts from the stop of the worker; the precondition is that the worker stopped after a wait for a link.)
        check('[worker] a worker that stops right after a wait for the link of a shader program without KHR_parallel_shader_compile goes to the main thread within 15 seconds and not after 30 (#4931)',
            linking.hang.blocked !== null && linking.hang.renderer === 'main' && linking.hang.toMain < 15000 && linking.hang.why.length === 1 && linking.hang.why[0] === 'the worker did not draw or answer within 5 seconds',
            (linking.hang.blocked !== null ? '' : '(the precondition failed: the worker made no query of LINK_STATUS after its first frame) ') + JSON.stringify(linking.hang));
        check('[worker] a second map after an engine worker that stopped: with the same createWorker, it draws on the main thread at once and starts no engine worker; with another, it draws in a worker (#4196)',
            again.first.renderer === 'main' && again.first.ms >= 5000 && again.second.idle && again.second.renderer === 'main' && /did not draw or answer within 5 seconds before/.test(again.second.why ?? '')
                && again.workersOfSecond === 0 && again.other.idle && again.other.renderer === 'worker', JSON.stringify(again));
        // (The precondition: the busy worker made its map move, with the reason of the watch.)
        check('[worker] a second map after an engine worker that was busy for 7 s after its first frame and then answered: with the same createWorker, it draws in a worker (#4931)',
            busy.moved !== null && busy.firstWhy[0] === 'the worker did not draw or answer within 5 seconds' && busy.answered !== null && busy.idle && busy.renderer === 'worker' && busy.workersOfSecond >= 1 && busy.secondWhy.length === 0,
            (busy.firstWhy[0] === 'the worker did not draw or answer within 5 seconds' ? '' : '(the precondition failed: the busy worker did not make its map move) ') + JSON.stringify(busy));
    }
}
