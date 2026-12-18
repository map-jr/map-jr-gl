// The checks of terrain off and on, the elevation of the center, the field of view, the options hash and bounds,
// color-relief, the encoding custom, the labels of high zooms. test/interact.mjs runs them in each renderer, on the
// page of the demo (see docs/development.md).
import {check, skip, idle, browser, origin} from './setup.mjs';

export default async function elevationAndHash({page, mode, workerCan, decodes}) {
    // 3D terrain off and on again: the elevation tiles that are loaded stay, so the relief does not go away for a
    // moment and no tile is asked for again. Elevation tiles need OffscreenCanvas in the workers (#778).
    if (!decodes) skip(`[${mode}] 3D terrain off and on again asks for no elevation tile again, and the ground has its height at once`, 'no OffscreenCanvas in workers');
    else {
        const asked = [];
        let done = 0;
        const count = r => { if (r.url().includes('tiles.mapterhorn.com')) asked.push(r.url()); };
        const ended = r => { if (r.url().includes('tiles.mapterhorn.com')) done++; };
        page.on('request', count); page.on('requestfinished', ended); page.on('requestfailed', ended);
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.flashEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = window.flashMap = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, style: {version: 8,
                sources: {dem: {type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'terrarium', tileSize: 512, maxzoom: 12}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'relief', type: 'hillshade', source: 'dem'}], terrain: {source: 'dem', exaggeration: 1.5}}});
            window.flashIdle = () => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); });
            await window.flashIdle();
        }, mode);
        await page.waitForTimeout(500);
        // (`idle` does not wait for the coarse overview tiles. A tile that is still on its way when the terrain goes off
        // is cancelled, and it is asked for again later: the test starts when no tile is on its way.)
        for (let i = 0; i < 100 && done < asked.length; i++) await page.waitForTimeout(100);
        const first = asked.length;
        const toggled = await page.evaluate(async () => {
            const m = window.flashMap, out = {};
            m.setTerrain(null);
            out.off = await window.flashIdle(); out.ground = m.queryTerrainElevation?.([7.6586, 45.9763]) ?? null;
            m.setTerrain({source: 'dem', exaggeration: 1.5});
            out.on = await window.flashIdle();
            await new Promise(r => setTimeout(r, 300));
            out.elevation = Math.round(m.getCenterElevation?.() ?? NaN);
            const el = m.getContainer(); m.remove(); el.remove();
            return out;
        });
        page.off('request', count); page.off('requestfinished', ended); page.off('requestfailed', ended);
        check(`[${mode}] 3D terrain off and on again asks for no elevation tile again, and the ground has its height at once`,
            first > 0 && asked.length === first && toggled.off && toggled.on && toggled.elevation > 1000, JSON.stringify({first, later: asked.length - first, ...toggled}));
    }
    // A worker map with 3D terrain draws nothing while it waits for the elevation tile at its center (the hold of up to
    // 3 s), and it answers the questions of the watch in that hold: it stays in the worker when its first frame comes
    // after the 5 s of the watch (#4836). The engine of a loaded runner starts about a second late. Here the page posts
    // the message that starts the engine, and each message after it, 1.5 s late, so that the hold ends after the watch has
    // asked its 5th question; the elevation tiles come after 6 s. The precondition, a first frame after 4.3 s, is checked
    // apart. The check uses its own page, because after a move each later map of a page starts on the main thread (#4196).
    if (mode === 'worker' && workerCan && decodes) {
        const own = await browser.newPage({viewport: {width: 600, height: 400}}), said = [];
        own.on('console', m => { if (/E798/.test(m.text())) said.push(m.text()); });
        await own.route(`${origin}/terrain-hold.html`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0">'}));
        await own.route(/tiles\.mapterhorn\.com/, async r => { await new Promise(go => setTimeout(go, 6000)); await r.continue().catch(() => {}); });
        await own.goto(`${origin}/terrain-hold.html`);
        const held = await own.evaluate(async () => {
            const post = Worker.prototype.postMessage, late = new WeakMap();
            Worker.prototype.postMessage = function (...args) {
                let queue = late.get(this);
                if (!queue && args[0]?.role === 'engine') {
                    late.set(this, queue = [args]);
                    setTimeout(() => { for (const a of queue.splice(0)) post.apply(this, a); queue.sent = true; }, 1500);
                } else if (queue && !queue.sent) queue.push(args);
                else post.apply(this, args);
            };
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
            const t0 = performance.now(), m = new mod.Map({container: el, renderer: 'worker', attributionControl: false, center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, style: {version: 8,
                sources: {dem: {type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'terrarium', tileSize: 512, maxzoom: 12}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'relief', type: 'hillshade', source: 'dem'}], terrain: {source: 'dem', exaggeration: 1.5}}});
            const first = await new Promise(r => { m.once('render', () => r(Math.round(performance.now() - t0))); setTimeout(() => r('no render within 15 s'), 15000); });
            // (The watch decides by its 10th second at the latest.)
            await new Promise(r => setTimeout(r, Math.max(2500, 11000 - (performance.now() - t0))));
            return {first, renderer: m.renderer};
        });
        await own.close();
        check(`[${mode}] a map with 3D terrain whose elevation tiles come after 6 s stays in the worker, also when its first frame comes after 5 s (#4836)`,
            held.first >= 4300 && held.renderer === 'worker' && !said.length, (held.first >= 4300 ? '' : '(the precondition failed: no first frame after 4.3 s) ') + JSON.stringify({...held, said}));
    }
    // The engine draws no frame while the GPU has not finished the frame before the last one and that frame is older than
    // 100 ms. WebGL in software took about a second for each frame of 3D terrain, and the engine sent frames faster than
    // that: the GPU then worked for 20 s after the map was removed, and the next map of the browser drew nothing and
    // answered nothing in that time (#4831). A GPU that keeps up never makes a frame wait, also when the browser reports a
    // fence late: a wait for two fences alone halved the frame rate in Safari (#4852). Here the page asks for a frame in each
    // of 30 animation frames while the fences are reported done (the precondition, checked apart), then 60 ms late, then
    // never (the frames drawn after 250 ms are counted), and then done again.
    // (The main renderer, so that the page can see the context; the worker runs the same code. Its own page.)
    if (mode === 'main') {
        const own = await browser.newPage({viewport: {width: 600, height: 400}});
        await own.route(`${origin}/gpu-behind.html`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0">'}));
        await own.goto(`${origin}/gpu-behind.html`);
        const paced = await own.evaluate(async () => {
            const proto = WebGL2RenderingContext.prototype, status = proto.getSyncParameter, fence = proto.fenceSync, made = new WeakMap();
            let report = 'done';
            proto.fenceSync = function (...a) { const f = fence.apply(this, a); if (f) made.set(f, performance.now()); return f; };
            proto.getSyncParameter = function (sync, name) {
                const held = report === 'never' || (report === 'late' && performance.now() - (made.get(sync) ?? 0) < 60);
                return held && name === this.SYNC_STATUS ? this.UNSIGNALED : status.call(this, sync, name);
            };
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
            const out = {idle: await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); })};
            const times = [];
            m.on('render', () => times.push(performance.now()));
            const ask = async () => { times.length = 0; const t0 = performance.now(); for (let i = 0; i < 30; i++) { m.triggerRepaint(); await new Promise(r => requestAnimationFrame(r)); } return times.map(t => t - t0); };
            out.done = (await ask()).length;
            report = 'late';
            out.late = (await ask()).length;
            report = 'never';
            const never = await ask();
            out.never = never.length; out.neverAfter250 = never.filter(t => t > 250).length; out.neverLast = Math.round(never.at(-1) ?? 0);
            report = 'done';
            out.after = (await ask()).length;
            m.remove(); el.remove();
            return out;
        });
        await own.close();
        check('a map draws no frame while the GPU has not finished the frame before the last one for 100 ms, and draws again when it has (#4831)',
            paced.idle && paced.done > 2 && paced.neverAfter250 <= 1 && paced.after > 2, (paced.done > 2 ? '' : '(the precondition failed: no frames while the fences are done) ') + JSON.stringify(paced));
        check('a fence that the browser reports 60 ms late holds back no frame (#4852)',
            paced.done > 2 && paced.late >= paced.done - 2, (paced.done > 2 ? '' : '(the precondition failed: no frames while the fences are done) ') + JSON.stringify(paced));
    }
    // setCenterElevation lasts after setCenterClampedToGround(false), as in MapLibre GL JS, and the engine keeps it (#897).
    // While the center is clamped, the call warns once and the center stays on the ground.
    const elevated = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [35.38, 31.55], zoom: 10, maxPitch: 180, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const idle = () => new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
        const warn = console.warn; let warned = 0; console.warn = (...a) => { if (String(a[0]).includes('setCenterElevation')) warned++; else warn(...a); };
        m.setCenterElevation(5000); m.setCenterElevation(6000);
        await idle();
        const out = {clamped: [m.getCenterClampedToGround(), m.getCenterElevation(), warned]};
        m.setCenterClampedToGround(false); m.setCenterElevation(10000); m.setPitch(95);
        await idle();
        out.held = [m.getCenterClampedToGround(), m.getCenterElevation(), m.getPitch()];
        m.setCenterClampedToGround(true);
        await idle();
        out.back = [m.getCenterClampedToGround(), m.getCenterElevation()];
        console.warn = warn; m.remove(); el.remove();
        return out;
    });
    check('compat: setCenterElevation lasts after setCenterClampedToGround(false), and warns once while the center is clamped',
        JSON.stringify(elevated) === JSON.stringify({clamped: [true, 0, 1], held: [false, 10000, 95], back: [true, 0]}), JSON.stringify(elevated));
    // Without terrain the camera does not go below sea level: a pitch above 90 at a center height of 0, or a center below
    // 0, gives a smaller pitch and another zoom with the camera over the same point, as in MapLibre GL JS (#1851).
    const seaLevel = {};
    for (const lib of ['ml', 'jr']) {
        seaLevel[lib] = await page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [35.38, 31.55], zoom: 10, maxPitch: 180, attributionControl: false});
            await new Promise(r => m.once('load', r));
            const idle = () => new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
            m.jumpTo({pitch: 95});
            await idle();
            const out = [[m.getPitch(), m.getZoom()]];
            m.setCenterClampedToGround(false); m.setCenterElevation(-20000); m.jumpTo({pitch: 60, zoom: 10});
            await idle();
            out.push([m.getPitch(), m.getZoom()]);
            m.remove(); el.remove();
            return out.map(v => v.map(x => Math.round(x * 100) / 100));
        }, lib);
    }
    check('compat: without terrain the camera stays at or above sea level, with the pitch and the zoom of MapLibre GL JS',
        JSON.stringify(seaLevel.jr) === JSON.stringify(seaLevel.ml) && seaLevel.jr[0][0] === 90, JSON.stringify(seaLevel));
    // A center below sea level that is set back in the same task lifts the camera whether or not a frame comes between
    // the two calls, as in MapLibre GL JS, where `setCenterElevation` lifts it at once (#3602). The main API applies the
    // `centerElevation` of the description with the same call.
    const briefly = {};
    for (const lib of ['ml', 'jr']) for (const frame of [false, true]) {
        briefly[`${lib}${frame ? '+frame' : ''}`] = await page.evaluate(async ([lib, frame, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, renderer: mode, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [35.38, 31.55], zoom: 14, pitch: 60, attributionControl: false});
            await new Promise(r => m.once('load', r));
            const idle = () => new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
            await idle();
            m.setCenterClampedToGround(false); m.setCenterElevation(-1e7);
            if (frame) await new Promise(r => { m.once('render', r); m.triggerRepaint(); });
            m.setCenterElevation(0);
            await idle();
            const out = [m.getZoom(), m.getPitch()].map(x => Math.round(x * 100) / 100);
            m.remove(); el.remove();
            return out;
        }, [lib, frame, mode]);
    }
    check(`[${mode}] compat: a center below sea level for a moment gives the same zoom with and without a frame between the calls, as in MapLibre GL JS (#3602)`,
        ['jr', 'jr+frame', 'ml+frame'].every(k => JSON.stringify(briefly[k]) === JSON.stringify(briefly.ml)) && briefly.jr[0] < 10, JSON.stringify(briefly));
    // The page lifts its own copy of the camera in the call, so the zoom and the pitch are right before the engine reports (#3615).
    const atOnce = {};
    for (const lib of ['ml', 'jr']) {
        atOnce[lib] = await page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, renderer: mode, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [35.38, 31.55], zoom: 14, pitch: 60, attributionControl: false});
            await new Promise(r => m.once('load', r));
            m.setCenterClampedToGround(false); m.setCenterElevation(-1e7);
            const out = [m.getZoom(), m.getPitch()];
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
    }
    check(`[${mode}] compat: getZoom() and getPitch() right after setCenterElevation(-1e7) are those of MapLibre GL JS (#3615)`,
        atOnce.ml[0] < 10 && atOnce.jr.every((v, i) => Math.abs(v - atOnce.ml[i]) < 0.05), JSON.stringify(atOnce));
    // jumpTo({elevation}) gives the center its height as MapLibre GL JS does: it lasts after setCenterClampedToGround(false)
    // and the ground replaces it while the center is clamped. easeTo does not read `elevation` in MapLibre GL JS 6.17 (#1852).
    const camElevation = {};
    for (const lib of ['ml', 'jr']) {
        camElevation[lib] = await page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [35.38, 31.55], zoom: 10, attributionControl: false});
            await new Promise(r => m.once('load', r));
            const idle = () => new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
            const warn = console.warn; console.warn = () => {};
            m.jumpTo({elevation: 3000});
            await idle();
            const out = [Math.round(m.getCenterElevation())];
            m.setCenterClampedToGround(false); m.setCenterElevation(2000);
            m.jumpTo({zoom: 11, elevation: 3000});
            out.push(Math.round(m.getCenterElevation()));
            await idle();
            out.push(Math.round(m.getCenterElevation()));
            // (The listener comes first: with "reduce motion" MapLibre GL JS jumps and fires moveend during the call; #2326.)
            const moved = new Promise(r => m.once('moveend', r));
            m.easeTo({zoom: 12, elevation: 500, duration: 50});
            await moved; await idle();
            out.push(Math.round(m.getCenterElevation()));
            m.easeTo({zoom: 13, elevation: 500, duration: 0});
            await idle();
            out.push(Math.round(m.getCenterElevation()));
            console.warn = warn; m.remove(); el.remove();
            return out;
        }, lib);
    }
    check('compat: jumpTo with elevation sets the height of the center as in MapLibre GL JS, and easeTo does not read it',
        JSON.stringify(camElevation.jr) === JSON.stringify(camElevation.ml) && camElevation.jr[2] === 3000, JSON.stringify(camElevation));
    // setVerticalFieldOfView changes the camera as in MapLibre GL JS: clamped to 0.1 to 150, with the move events, and
    // a wider view reaches further at the top of the screen (#1709).
    const fov = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [0, 0], zoom: 10, pitch: 45, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const top = () => +m.unproject([200, 0]).lat.toFixed(4), events = [];
        for (const t of ['movestart', 'move', 'moveend']) m.on(t, e => events.push(t + (e.tag ?? '')));
        const out = {start: Math.round(m.getVerticalFieldOfView() * 100) / 100, top: [top()]};
        m.setVerticalFieldOfView(90, {tag: '!'});
        await new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
        out.set = m.getVerticalFieldOfView(); out.top.push(top()); out.events = [...new Set(events)];
        const p = m.project(m.unproject([123, 87])); out.back = [p.x, p.y].map(Math.round);
        m.setVerticalFieldOfView(200); out.clamped = m.getVerticalFieldOfView();
        m.remove(); el.remove();
        return out;
    });
    check('compat: setVerticalFieldOfView changes the camera, clamps to 150 and fires the move events',
        fov.start === 36.87 && fov.set === 90 && fov.top[1] > fov.top[0] + 0.01 && fov.events.join() === 'movestart!,move!,moveend!' && fov.back.join() === '123,87' && Math.abs(fov.clamped - 150) < 1e-9, JSON.stringify(fov));
    // setVerticalFieldOfView during an easeTo keeps the animation, as in MapLibre GL JS, which changes the field of view
    // without stopping the camera (#1858).
    const fovEase = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ca8'}}]}, center: [0, 0], zoom: 3, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const end = new Promise(r => m.once('moveend', r));
        m.easeTo({center: [20, 10], zoom: 5, duration: 300});
        await new Promise(r => setTimeout(r, 60));
        m.setVerticalFieldOfView(50);
        await end; await new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
        const c = m.getCenter(), out = [+c.lng.toFixed(3), +c.lat.toFixed(3), +m.getZoom().toFixed(3), Math.round(m.getVerticalFieldOfView())];
        m.remove(); el.remove();
        return out;
    });
    check('compat: setVerticalFieldOfView during easeTo keeps the animation, which ends at its target',
        fovEase.join() === '20,10,5,50', JSON.stringify(fovEase));
    // The `hash` option: the fragment of the URL gives the camera at the start, a movement writes it, and a change of the
    // fragment moves the map.
    const hash = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
        const before = location.hash;
        location.hash = '#12/40.71/-74.01/30';
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, hash: true, zoom: 3, center: [0, 0], bounds: [[7, 45], [9, 47]]});
        await new Promise(r => m.once('load', r));
        const start = [m.getZoom(), m.getCenter().lat, m.getCenter().lng, m.getBearing()];
        m.jumpTo({center: [2.5, 48.25], zoom: 5, bearing: 0});
        await new Promise(r => setTimeout(r, 600));
        const written = location.hash;
        location.hash = '#6/10/20';
        await new Promise(r => setTimeout(r, 600));
        const moved = [m.getZoom(), m.getCenter().lat, m.getCenter().lng];
        // A value that is not finite (`1e400`, `Infinity`) is no camera: the map stays where it is (#4073).
        location.hash = '#1e400/10/Infinity';
        await new Promise(r => setTimeout(r, 600));
        const kept = [m.getZoom(), m.getCenter().lat, m.getCenter().lng];
        m.remove(); el.remove();
        history.replaceState(history.state, '', location.href.replace(/(#.*)?$/, before));
        return {start, written, moved, kept};
    });
    // A map with `hash` that is removed before the file of the hash has loaded does not listen to the fragment (#22).
    const lateHash = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
        const add = window.addEventListener;
        let listeners = 0;
        window.addEventListener = function (type, ...rest) { if (type === 'hashchange') listeners++; return add.call(this, type, ...rest); };
        new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, hash: 'late', zoom: 3, center: [0, 0]}).remove();
        await new Promise(r => setTimeout(r, 1000));
        window.addEventListener = add;
        el.remove();
        return listeners;
    });
    check(`[${mode}] a map with the hash option that is removed at once does not listen to the URL`, lateHash === 0, `${lateHash} listeners`);
    // The option `bounds` of the constructor: the map starts with that area in view, whatever `center` and `zoom` say.
    const fitted = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:50'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, renderer: mode, center: [0, 0], zoom: 1, bounds: [[7, 45], [9, 47]], fitBoundsOptions: {padding: 20}});
        await new Promise(r => m.once('load', r));
        const b = m.getBounds(), out = {zoom: +m.getZoom().toFixed(2), centre: [+m.getCenter().lng.toFixed(2), +m.getCenter().lat.toFixed(2)], inside: b.getWest() < 7 && b.getEast() > 9 && b.getSouth() < 45 && b.getNorth() > 47};
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] the bounds option of the constructor sets the first view`, fitted.inside && fitted.zoom > 6 && fitted.zoom < 8.5 && Math.abs(fitted.centre[0] - 8) < 0.05, JSON.stringify(fitted));
    check(`[${mode}] the hash option reads and writes the camera in the URL`, hash.start.join() === '12,40.71,-74.01,30' && hash.written === '#5/48.25/2.5' && hash.moved.join() === '6,10,20' && hash.kept.join() === '6,10,20', JSON.stringify(hash));

    // Image tiles (raster, elevation) are not geometry: a change of zoom or of the style must not send them to be built
    // again as vector tiles (that gave "Unsupported protobuf wire type" errors).
    const imageErrors = await page.evaluate(async () => {
        const m = window.map, seen = [];
        m.on('error', e => seen.push(String(e.error?.message ?? e.error)));
        m.jumpTo({center: [7.70, 45.99], zoom: 11.2, pitch: 0, bearing: 0});
        m.addLayer({id: 'test-relief', type: 'hillshade', source: 'dem'});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "image tiles are not built again as"')), 30000); });
        m.jumpTo({zoom: 11.7});
        await new Promise(r => setTimeout(r, 1200));
        m.setPaintProperty('test-relief', 'hillshade-exaggeration', 0.3);
        await new Promise(r => setTimeout(r, 1200));
        m.removeLayer('test-relief');
        return seen;
    });
    if (decodes) check(`[${mode}] image tiles are not built again as geometry`, imageErrors.length === 0, imageErrors.slice(0, 2).join(' | '));

    // #568: a `color-relief` layer colours the ground by its elevation. The view is around the Matterhorn, where all the
    // ground is above 1000 m: the ramp is red up to 1000 m and blue from 1001 m.
    if (decodes) {
        const relief = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [7.6586, 45.9763], zoom: 12.4, style: {version: 8,
                sources: {dem: {type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'terrarium', tileSize: 512, maxzoom: 12}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'relief', type: 'color-relief', source: 'dem', paint: {'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, '#f00', 1000, '#f00', 1001, '#00f', 9000, '#00f']}}]}});
            const idle = () => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); });
            const centre = async () => { const bmp = await createImageBitmap(await m.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data].slice(0, 3); };
            const out = {idle: await idle()};
            out.full = await centre();
            m.setPaintProperty('relief', 'color-relief-opacity', 0.5);
            await idle();
            out.half = await centre();
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] a color-relief layer colours the ground by its elevation, with color-relief-opacity`, relief.idle && relief.full.join() === '0,0,255' && Math.abs(relief.half[0] - 128) < 3 && Math.abs(relief.half[1] - 128) < 3 && relief.half[2] === 255, JSON.stringify(relief));
    }

    // #590: `encoding: 'custom'` of a `raster-dem` source. With the factors 0 and `baseShift: -500`, every elevation is
    // 500 m, whatever the tiles hold (read as `mapbox`, these tiles give elevations far above 1000 m). A
    // `color-relief-color` with one stop draws the colour of the stop. With two stops at one elevation it draws one of
    // the two colours (the expression of the style decides which one), and not a colour that the division by the
    // distance of zero between the stops makes.
    if (decodes) {
        const custom = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const ramp = (...stops) => ['interpolate', ['linear'], ['elevation'], ...stops];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [7.6586, 45.9763], zoom: 12.4, style: {version: 8,
                sources: {dem: {type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'custom', redFactor: 0, greenFactor: 0, blueFactor: 0, baseShift: -500, tileSize: 512, maxzoom: 12}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'relief', type: 'color-relief', source: 'dem', paint: {'color-relief-color': ramp(0, '#f00', 1000, '#f00', 1001, '#00f', 9000, '#00f')}}]}});
            const idle = () => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); });
            const centre = async () => { const bmp = await createImageBitmap(await m.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); c.drawImage(bmp, 0, 0); return [...c.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data].slice(0, 3).join(); };
            const out = {idle: await idle()};
            out.custom = await centre();
            out.elevation = await m.queryElevation([7.6586, 45.9763], {source: 'dem'});
            const colour = async stops => { m.setPaintProperty('relief', 'color-relief-color', stops); await idle(); return centre(); };
            out.one = await colour(ramp(300, '#0f0'));
            out.below = await colour(ramp(400, '#f00', 400, '#0f0'));
            out.at = await colour(ramp(500, '#f00', 500, '#0f0'));
            out.above = await colour(ramp(600, '#f00', 600, '#0f0'));
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] a raster-dem source with encoding 'custom' gives its elevations from the factors and the shift`, custom.idle && custom.custom === '255,0,0' && custom.elevation === 500, JSON.stringify(custom));
        // A factor that is not a finite number: the engine warns one time for the source (also when the style is set
        // again) and reads the source as `mapbox`, so it gives the elevation of a source without `encoding`.
        // (The production build prints the code, its link and the name of the source, #2148.)
        const told = [], listen = m => { if (m.type() === 'warning' && m.text().startsWith('[map-jr-gl] E590 ')) told.push(m.text()); };
        page.on('console', listen);
        const wrong = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const dem = more => ({type: 'raster-dem', tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], tileSize: 512, maxzoom: 12, ...more});
            const style = () => ({version: 8, sources: {wrong: dem({encoding: 'custom', redFactor: '2', baseShift: 5}), plain: dem({})},
                layers: [{id: 'hills', type: 'hillshade', source: 'wrong'}]});
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [7.6586, 45.9763], zoom: 12.4, style: style()});
            const idle = () => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); });
            const out = {idle: await idle()};
            m.setStyle(style());
            await idle();
            out.wrong = await m.queryElevation([7.6586, 45.9763], {source: 'wrong'});
            out.plain = await m.queryElevation([7.6586, 45.9763], {source: 'plain'});
            m.remove(); el.remove();
            return out;
        }, mode);
        await page.waitForTimeout(100);
        page.off('console', listen);
        check(`[${mode}] a factor of encoding 'custom' that is not a finite number gives one warning and the mapbox encoding`, wrong.idle && told.length === 1 && told[0] === '[map-jr-gl] E590 https://map-jr.org/e/590 source="wrong"' && Number.isFinite(wrong.wrong) && wrong.wrong === wrong.plain, JSON.stringify({wrong, told}));
        check(`[${mode}] a color-relief layer with one stop, or two stops at one elevation, draws the colour of a stop`, custom.one === '0,255,0' && [custom.below, custom.at, custom.above].every(c => c === '255,0,0' || c === '0,255,0'), JSON.stringify(custom));
    }

    // A tile of the deepest level of its source has only the labels of the layers that show near the zoom of the map.
    // When the map goes to a much higher zoom, the tile is built again and the labels of the other layers come.
    // (The labels are found in the image: with the layer hidden, the image is another.)
    await page.evaluate(async () => {
        const m = window.map;
        m.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, pitch: 0, bearing: 0});
        m.addLayer({id: 'test-deep', type: 'symbol', source: 'omt', 'source-layer': 'poi', minzoom: 17, layout: {'text-field': ['get', 'name'], 'text-size': 14, 'text-allow-overlap': true}, paint: {'text-color': '#f00'}});
        await Promise.race([new Promise(r => m.once('idle', r)), new Promise(r => setTimeout(r, 8000))]);
        m.jumpTo({zoom: 17.3});
    });
    // (The image without the layer first; then, with the layer, the image must become another. A slow machine gets time.)
    const part = {x: 200, y: 150, width: 600, height: 400};
    await page.evaluate(() => window.map.setLayoutProperty('test-deep', 'visibility', 'none'));
    await idle(page).catch(() => {}); await page.waitForTimeout(1500);
    const without = await page.screenshot({clip: part});
    await page.evaluate(() => window.map.setLayoutProperty('test-deep', 'visibility', 'visible'));
    let came = false;
    for (let i = 0; i < 24 && !came; i++) { await page.waitForTimeout(500); came = !(await page.screenshot({clip: part})).equals(without); }
    await page.evaluate(() => window.map.removeLayer('test-deep'));
    check(`[${mode}] labels of a layer for high zooms come after a zoom far past the deepest tiles`, came);
}
