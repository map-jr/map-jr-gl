// The checks of a lost WebGL context: the restart, and an easeTo during it. test/interact.mjs runs them in each
// renderer, on the page of the demo (see docs/development.md).
import {check, skip} from './setup.mjs';
import {noWorkerRender} from '../launch.mjs';

export default async function lostContext({page, mode, workerCan}) {
    // After a drag that rests before its release, a restart (a lost context, or the move to the main thread for the first
    // marker) starts the count of the commands again: the next camera move fires `move` and `zoom` (#5379).
    if (mode === 'worker' && !workerCan) skip(`[${mode}] a restart after a drag that rests before its release: easeTo fires move and zoom (#5379)`, noWorkerRender);
    else {
        await page.evaluate(async mode => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = Object.assign(document.createElement('div'), {id: 'map5379'});
            el.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999';
            document.body.appendChild(el);
            window.m5379 = new Map({container: el, ...(mode === 'main' && {renderer: 'main'}), attributionControl: false, center: [4.9, 52.37], zoom: 13, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m5379.once('load', r));
        }, mode);
        await page.mouse.move(300, 150);
        await page.mouse.down();
        for (let i = 1; i <= 30; i++) { await page.mouse.move(300 - i * 4, 150); await page.waitForTimeout(10); }
        await page.waitForTimeout(400);
        await page.mouse.up();
        await page.waitForTimeout(500);
        const after = await page.evaluate(async mode => {
            const {Marker} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const m = m5379, canvas = m.getCanvas(), was = m.renderer, wait = ms => new Promise(r => setTimeout(r, ms)), at = m.getCenter(), until = Date.now() + 15000;
            const idle = new Promise(r => m.once('idle', r));
            if (mode === 'main') canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else new Marker().setLngLat(at).addTo(m);
            while (m.getCanvas() === canvas && Date.now() < until) await wait(20);
            await Promise.race([idle, wait(15000)]);
            await wait(300);
            const n = {move: 0, zoom: 0}, end = new Promise(r => m.once('moveend', () => r(true)));
            for (const type of ['move', 'zoom']) m.on(type, () => n[type]++);
            m.easeTo({center: [at.lng + 0.004, at.lat], zoom: 13.5, duration: 400});
            const ended = await Promise.race([end, wait(5000).then(() => false)]);
            const out = {was, now: m.renderer, fresh: m.getCanvas() !== canvas, ended, ...n};
            m.remove(); document.getElementById('map5379').remove();
            return out;
        }, mode);
        check(`[${mode}] a restart after a drag that rests before its release: easeTo fires move and zoom (#5379)`, after.was === mode && after.now === 'main' && after.fresh && after.ended && after.move > 1 && after.zoom > 1, JSON.stringify(after));
    }
    // #6126: a style that the page sets as soon as the new canvas of a restart is there is the style of the map.
    const name6126 = `[${mode}] both entries: a style set just after a restart replaces the canvas is drawn (#6126)`;
    if (mode === 'worker' && !workerCan) skip(name6126, noWorkerRender);
    else {
        const r = await page.evaluate(async mode => {
            const style = colour => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': colour}}]});
            const out = [];
            for (const entry of ['compat', 'main']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:99999'}));
                const errors = [];
                let m, set, move;
                if (entry === 'compat') {
                    const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                    m = new Map({container: el, renderer: mode, attributionControl: false, style: style('#f00')});
                    await new Promise(res => m.once('load', res));
                    m.on('error', e => errors.push(String(e.error?.message)));
                    set = () => m.setStyle(style('#00f'));
                    move = () => m.addLayer({id: 'c', type: 'custom', render() {}});
                } else {
                    const {createMap} = await import('/dist/map-jr-gl.js');
                    // (With `renderer: 'worker'`, an HTML marker does not move the map out of the worker.)
                    const description = {style: style('#f00'), ...(mode === 'main' && {renderer: mode})};
                    m = createMap(el, description);
                    m.listen('error', e => errors.push(String(e.error?.message)));
                    set = () => m.update({...description, style: style('#00f')});
                    move = () => m.overlay(document.createElement('div'), {lngLat: [0, 0]});
                }
                // (A toBlob() that takes more than 5 s is no reading: read again, #4717.)
                const until = async want => {
                    let got;
                    for (const t0 = performance.now(); performance.now() - t0 < 15000 && got !== want;) {
                        const blob = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                        if (!blob) continue;
                        const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                        g.drawImage(bmp, 0, 0);
                        const [red, , blue] = g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data;
                        got = red > 200 && blue < 60 ? 'red' : blue > 200 && red < 60 ? 'blue' : 'other';
                        if (got !== want) await new Promise(res => setTimeout(res, 50));
                    }
                    return got;
                };
                const before = await until('red'), old = el.querySelector('canvas');
                let called = false;
                const observer = new MutationObserver(() => { if (!called && [...el.querySelectorAll('canvas')].some(c => c !== old)) { called = true; observer.disconnect(); set(); } });
                observer.observe(el, {childList: true, subtree: true});
                if (mode === 'main') old.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else move();
                for (const t0 = performance.now(); !called && performance.now() - t0 < 15000;) await new Promise(res => setTimeout(res, 50));
                const after = await until('blue');
                // (The old style must not come back after the new engine has started.)
                await new Promise(res => setTimeout(res, 500));
                const later = await until('blue');
                out.push({entry, before, called, after, later, colour: entry === 'compat' ? m.getStyle().layers[0].paint['background-color'] : '#00f', errors});
                if (entry === 'compat') m.remove(); else m.destroy();
                el.remove();
            }
            return out;
        }, mode);
        check(name6126, r.length === 2 && r.every(x => x.before === 'red' && x.called && x.after === 'blue' && x.later === 'blue' && x.colour === '#00f' && !x.errors.length), JSON.stringify(r));
    }
    // A lost WebGL context (phones take it away to save memory): the map starts again with the same view and data,
    // and a camera at rest stays at rest. The map of the demo page is a compat map, so resize() before webglcontextrestored fires
    // movestart and moveend once (#3159); the new engine's own report of the camera adds none (#3012).
    // The context can only be reached from the page when the engine is on the main thread.
    if (mode === 'main') {
        const lost = await page.evaluate(async () => {
            const m = window.map, before = m.getCanvas(), c = m.getCenter(), z = m.getZoom(), events = [];
            m.on('webglcontextlost', () => events.push('lost')); m.on('webglcontextrestored', () => events.push('restored'));
            m.on('movestart', () => events.push('movestart')); m.on('moveend', () => events.push('moveend'));
            before.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 100 && !events.includes('restored'); i++) await new Promise(r => setTimeout(r, 100));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const found = await m.queryRenderedFeatures();
            return {events, newCanvas: m.getCanvas() !== before && m.getCanvas().isConnected, same: Math.abs(m.getCenter().lng - c.lng) < 1e-9 && m.getZoom() === z, features: found.length, loaded: m.areTilesLoaded()};
        });
        check(`[${mode}] a lost WebGL context: the map starts again on a new canvas with the same view, and fires movestart and moveend once, from resize() (#3012, #3159)`, lost.events.join() === 'lost,movestart,moveend,restored' && lost.newCanvas && lost.same && lost.features > 100, JSON.stringify(lost));
        // The compat entry calls resize() before webglcontextrestored, as MapLibre GL JS does (#3159).
        const compat = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, center: [0, 0], zoom: 2, attributionControl: false, renderer: 'main'});
            await new Promise(r => m.once('load', r));
            const events = [];
            for (const type of ['webglcontextlost', 'webglcontextrestored', 'movestart', 'move', 'resize', 'moveend']) m.on(type, () => events.push(type));
            m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 100 && !events.includes('webglcontextrestored'); i++) await new Promise(r => setTimeout(r, 100));
            m.remove(); el.remove();
            return events;
        });
        check(`[${mode}] a lost WebGL context, compat entry: movestart, move, resize and moveend fire before webglcontextrestored (#3159)`, compat.join() === 'webglcontextlost,movestart,move,resize,moveend,webglcontextrestored', compat.join());
        // The listeners of the page on the canvas go to the new canvas (#5443).
        const listened = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 2, attributionControl: false, renderer: 'main'});
            await new Promise(r => m.once('load', r));
            const old = m.getCanvas(), kept = () => { n.kept++; }, gone = () => { n.gone++; }, n = {kept: 0, gone: 0, lost: 0, restored: 0};
            old.addEventListener('probe', kept); old.addEventListener('probe', gone);
            m.on('webglcontextlost', () => { n.lost++; }); m.on('webglcontextrestored', () => { n.restored++; });
            old.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 100 && !n.restored; i++) await new Promise(r => setTimeout(r, 100));
            old.removeEventListener('probe', gone);
            const fresh = m.getCanvas(), replaced = fresh !== old;
            fresh.dispatchEvent(new Event('probe')); fresh.removeEventListener('probe', kept); fresh.dispatchEvent(new Event('probe'));
            m.remove(); el.remove();
            return {replaced, ...n};
        });
        check(`[${mode}] a lost WebGL context, compat entry: the listeners of the page on getCanvas() are on the new canvas, and removeEventListener on either canvas ends them (#5443)`,
            JSON.stringify(listened) === JSON.stringify({replaced: true, kept: 1, gone: 0, lost: 1, restored: 1}), JSON.stringify(listened));
        // A click while the map starts again reaches it: the input listens again on the new canvas at once (#4721). The page
        // clicks each few milliseconds from before the loss until the restart has ended, and counts the answers. It also clicks on
        // the new canvas at the moment it is in the page (`swap`): the clicks of the timer can all miss a fast restart, and a slow
        // machine sends only a few of them (#5029).
        await page.evaluate(async () => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = Object.assign(document.createElement('div'), {id: 'map4721'});
            el.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999';
            document.body.appendChild(el);
            window.s4721 = {clicks: 0, restored: false};
            window.m4721 = new Map({container: el, renderer: 'main', fadeDuration: 0, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            m4721.on('click', () => s4721.clicks++);
            m4721.on('webglcontextrestored', () => { s4721.restored = true; });
            await new Promise(r => m4721.once('load', r));
        });
        // (Synthetic presses and releases on the current canvas every millisecond: the restart has no wait that a mouse of the browser could hit reliably.)
        await page.evaluate(async () => {
            const m = m4721;
            let sent = 0;
            const click = canvas => { for (const type of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, {bubbles: true, pointerId: 7, pointerType: 'mouse', button: 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: 200, clientY: 150})); sent++; };
            const timer = setInterval(() => click(m.getCanvas()), 1);
            await new Promise(r => setTimeout(r, 20));
            // (The callback runs in the task that puts the new canvas into the page, before the new engine has started.)
            const old = m.getCanvas(), watch = new MutationObserver(() => {
                const fresh = document.querySelector('#map4721 canvas');
                if (!fresh || fresh === old) return;
                watch.disconnect();
                const before = s4721.clicks;
                click(fresh);
                s4721.swap = {clicks: s4721.clicks - before, restored: s4721.restored};
            });
            watch.observe(document.getElementById('map4721'), {childList: true, subtree: true});
            m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 100 && !s4721.restored; i++) await new Promise(r => setTimeout(r, 20));
            clearInterval(timer);
            s4721.sent = sent;
        });
        const got4721 = await page.evaluate(() => ({...s4721}));
        check(`[${mode}] a click while the map starts again after a lost WebGL context reaches the map (#4721)`, got4721.restored && got4721.clicks === got4721.sent && got4721.swap?.clicks === 1 && !got4721.swap.restored, JSON.stringify(got4721));
        await page.evaluate(() => { m4721.remove(); document.getElementById('map4721').remove(); });
        // A drag goes on over the restart (#4979): the release after it finds the map under the pointer, with one dragstart and one dragend.
        for (const button of [0, 2]) {
            const kept = await page.evaluate(async button => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const m = new Map({container: el, renderer: 'main', center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}), log = [];
                await new Promise(r => m.once('load', r));
                for (const type of ['webglcontextlost', 'webglcontextrestored', 'dragstart', 'dragend']) m.on(type, () => log.push(type));
                const old = m.getCanvas();
                const ev = (type, x, buttons) => m.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, pointerId: 7, pointerType: 'mouse', button: type === 'pointermove' ? -1 : button, buttons, clientX: x, clientY: 150}));
                const down = button ? 2 : 1;
                ev('pointerdown', 200, down);
                for (let x = 210; x <= 250; x += 10) { ev('pointermove', x, down); await wait(16); }
                old.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
                for (let i = 0; i < 500 && m.getCanvas() === old; i++) await wait(10);
                for (let x = 260; x <= 300; x += 10) { ev('pointermove', x, down); await wait(16); }
                for (let i = 0; i < 100 && !log.includes('webglcontextrestored'); i++) await wait(100);
                await wait(300);
                ev('pointerup', 300, 0);
                await wait(300);
                const end = {x: +m.project([0, 0]).x.toFixed(1), bearing: +m.getBearing().toFixed(1), moving: m.isMoving()};
                ev('pointermove', 100, 0); await wait(200);
                const r = {...end, still: Math.abs(m.project([0, 0]).x - end.x) < 0.1 && Math.abs(m.getBearing() - end.bearing) < 0.1, swapped: m.getCanvas() !== old, log: log.join()};
                m.remove(); el.remove();
                return r;
            }, button);
            check(`[${mode}] a drag with the ${button ? 'right' : 'left'} button goes on after a lost WebGL context, and its release ends it (#4979)`,
                kept.swapped && kept.still && !kept.moving && (button ? Math.abs(Math.abs(kept.bearing) - 80) < 1 && kept.log === 'webglcontextlost,webglcontextrestored' : Math.abs(kept.x - 300) < 2 && kept.log === 'dragstart,webglcontextlost,webglcontextrestored,dragend'), JSON.stringify(kept));
        }
        // The turns that the old engine has not drawn before it lost the context count too (#5078): the moves and the event of the loss
        // come in one task here, so no frame comes between them.
        const owed = await page.evaluate(async () => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
            const m = new Map({container: el, renderer: 'main', center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const old = m.getCanvas(), back = new Promise(r => m.once('webglcontextrestored', r));
            const ev = (type, x, buttons) => m.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, pointerId: 7, pointerType: 'mouse', button: type === 'pointermove' ? -1 : 2, buttons, clientX: x, clientY: 150}));
            ev('pointerdown', 200, 2);
            for (const x of [210, 220]) { ev('pointermove', x, 2); await wait(50); }
            for (const x of [230, 240]) ev('pointermove', x, 2);
            old.dispatchEvent(new Event('webglcontextlost'));
            await Promise.race([back, wait(20000)]);
            await wait(300);
            for (const x of [250, 260]) { ev('pointermove', x, 2); await wait(50); }
            await wait(300);
            ev('pointerup', 260, 0);
            await wait(300);
            const r = {bearing: +m.getBearing().toFixed(1), moving: m.isMoving(), swapped: m.getCanvas() !== old};
            m.remove(); el.remove();
            return r;
        });
        check(`[${mode}] a drag with the right button keeps the turns that were not drawn before the WebGL context was lost (#5078)`, owed.swapped && !owed.moving && Math.abs(Math.abs(owed.bearing) - 48) < 1, JSON.stringify(owed));
    }

    // A lost WebGL context during an `easeTo`: the new engine runs the animation for the time that is left, so the camera
    // reaches the target and `moveend` fires once (#807). On the worker, the workers of the first start lose their context
    // 600 ms after they get the `ease` (only the engine worker has one). A browser that cannot render in a worker has
    // no engine worker to lose its context: the map draws on the main thread from the start.
    const easeName = `[${mode}] a lost WebGL context during an easeTo: the camera reaches the target and moveend fires once`;
    if (!workerCan) skip(easeName, noWorkerRender);
    else {
    const easeLost = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        let armed = true;
        const loser = URL.createObjectURL(new Blob([`let lose; const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) lose = () => gl.getExtension('WEBGL_lose_context').loseContext(); return gl; }; self.addEventListener('message', e => { let text = ''; try { text = JSON.stringify(e.data); } catch {} if (text.includes('"type":"ease"')) setTimeout(() => lose && lose(), 600); }); importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, center: [0, 0], zoom: 2, attributionControl: false, renderer: mode,
            ...(mode === 'worker' && {createWorker: () => new Worker(armed ? loser : location.origin + '/dist/map-jr-gl-worker.js')})});
        await new Promise(r => m.once('load', r));
        m.once('webglcontextlost', () => armed = false);
        const events = [];
        for (const type of ['webglcontextlost', 'webglcontextrestored', 'moveend']) m.on(type, () => events.push(type));
        m.easeTo({center: [20, 10], zoom: 4, duration: 3000});
        if (mode === 'main') setTimeout(() => m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(), 600);
        await new Promise(r => setTimeout(r, 6000));
        const c = m.getCenter(), out = {events, lng: c.lng, lat: c.lat, zoom: m.getZoom(), renderer: m.renderer};
        m.remove(); el.remove();
        return out;
    }, mode);
    check(easeName,
        easeLost.events.includes('webglcontextrestored') && easeLost.events.filter(e => e === 'moveend').length === 1 && Math.abs(easeLost.lng - 20) < 1e-6 && Math.abs(easeLost.lat - 10) < 1e-6 && Math.abs(easeLost.zoom - 4) < 1e-6, JSON.stringify(easeLost));
    }

    // A drag over 3D terrain goes on in the new engine after a lost WebGL context: the center keeps its height, and with it the zoom (#5321).
    // The ground is 3000 m high everywhere. On the worker, the engine worker of the first start loses its context after the first `pan`.
    const terrainName = `[${mode}] a lost WebGL context during a drag over 3D terrain keeps the zoom and the height of the center (#5321)`;
    if (!workerCan) skip(terrainName, noWorkerRender);
    else {
    const terrainLost = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
        const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), v = 32768 + 3000;
        g.fillStyle = `rgb(${v >> 8},${v & 255},0)`; g.fillRect(0, 0, 256, 256);
        const tile = await (await fetch(c.toDataURL())).arrayBuffer();
        mod.addProtocol('t5321', async () => ({data: tile.slice(0)}));
        let armed = true;
        const loser = URL.createObjectURL(new Blob([`let lose; const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) lose = () => gl.getExtension('WEBGL_lose_context').loseContext(); return gl; }; self.addEventListener('message', e => { let text = ''; try { text = JSON.stringify(e.data); } catch {} if (text.includes('"type":"pan"')) setTimeout(() => { if (lose) lose(); lose = null; }, 100); }); importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
        const m = new mod.Map({container: el, renderer: mode, center: [10, 45], zoom: 12, pitch: 40, attributionControl: false,
            style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['t5321://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#cdb'}}], terrain: {source: 'dem'}},
            ...(mode === 'worker' && {createWorker: () => new Worker(armed ? loser : location.origin + '/dist/map-jr-gl-worker.js')})});
        await new Promise(r => m.once('idle', r));
        const at = () => ({zoom: +m.getZoom().toFixed(3), height: Math.round(m.getCenterElevation())}), out = {start: at()};
        const ev = (type, x) => m.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, pointerId: 8, pointerType: 'mouse', button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: 150}));
        const back = new Promise(r => { m.once('webglcontextrestored', () => r(true)); setTimeout(r, 20000, false); });
        m.once('webglcontextlost', () => { armed = false; });
        ev('pointerdown', 200);
        for (let x = 204; x <= 220; x += 4) { ev('pointermove', x); await wait(16); }
        if (mode === 'main') m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
        out.restored = await back;
        for (let x = 224; x <= 240; x += 4) { ev('pointermove', x); await wait(16); }
        out.drag = at();
        await wait(300);
        const idle = new Promise(r => { m.once('idle', () => r(true)); setTimeout(r, 15000, false); });
        ev('pointerup', 240);
        await idle; await wait(300);
        out.end = at(); out.east = +m.getCenter().lng.toFixed(4) < 10;
        m.remove(); el.remove(); mod.removeProtocol('t5321');
        return out;
    }, mode);
    check(terrainName, terrainLost.restored && terrainLost.east && ['start', 'drag', 'end'].every(k => terrainLost[k].zoom === 12 && terrainLost[k].height === 3000), JSON.stringify(terrainLost));
    }

    // A lost WebGL context during an `easeTo`, and a restart that takes longer than the time that is left (a loaded
    // machine): the camera still ends at the target, and not where the old engine stopped (#1757). The page is busy for
    // 1500 ms, which is longer than the 1000 ms of the ease: at the loss, or before the loss is seen (`loseContext()`
    // can block that long on software WebGL, so the time of the ease runs out while the old engine still has it).
    // When the page was blocked before the loss is seen, a frame can run before the event `webglcontextlost`: in WebKit
    // its time is after the end of the ease, so the old engine ends the ease at the target with `moveend`, and the restart
    // finds the map at rest, so `resize()` fires `moveend` once more before `webglcontextrestored`, as MapLibre GL JS does
    // (#3159). In Chromium the time of that frame is from before the block, and the new engine ends the ease (#4047).
    if (mode === 'main') for (const before of [false, true]) {
        const slow = await page.evaluate(async before => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}, center: [0, 0], zoom: 2, attributionControl: false, renderer: 'main'});
            await new Promise(r => m.once('load', r));
            const events = [], busy = () => { const end = performance.now() + 1500; while (performance.now() < end); };
            for (const type of ['webglcontextlost', 'webglcontextrestored', 'moveend']) m.on(type, () => events.push(type));
            if (!before) m.once('webglcontextlost', busy);
            m.easeTo({center: [20, 10], zoom: 4, duration: 1000});
            setTimeout(() => { if (before) busy(); m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); }, 200);
            for (let i = 0; i < 100 && !events.includes('moveend'); i++) await new Promise(r => setTimeout(r, 100));
            await new Promise(r => setTimeout(r, 500));
            const c = m.getCenter(), out = {events, lng: c.lng, lat: c.lat, zoom: m.getZoom()};
            m.remove(); el.remove();
            return out;
        }, before);
        check(`[${mode}] a lost WebGL context during an easeTo and a restart slower than the ease${before ? ', with the page blocked before the loss is seen' : ''}: the camera ends at the target (#1757)`,
            (slow.events.join() === 'webglcontextlost,webglcontextrestored,moveend' || before && slow.events.join() === 'moveend,webglcontextlost,moveend,webglcontextrestored') && Math.abs(slow.lng - 20) < 1e-6 && Math.abs(slow.lat - 10) < 1e-6 && Math.abs(slow.zoom - 4) < 1e-6, JSON.stringify(slow));
    }

    // The images of the page after a lost context, and after a fall back from a worker without WebGL to the main thread
    // (#5058, #4980). Once the old engine is gone, each image takes 100 ms longer to load than the one before it, so with
    // slow frames nothing but the hold of `idle` puts it after the last. In the first map, `i3` does not load again: the seven
    // others are back, all loaded at the same time, and `idle` waits for them. In the second, `moving` changes every 50 ms and
    // each version takes 100 ms to load; `still` takes 2 s, and `late` got a new version just before the loss. `idles` has the
    // number of images drawn at each `idle`, and the time since the last one was (the limit of 10 s would give about 8 s).
    for (const kind of mode === 'main' ? ['a lost WebGL context'] : ['a lost WebGL context', 'a fall back to the main thread']) {
        const falls = kind.startsWith('a fall'), names = [`the images load at the same time, and one that fails does not stop the others (#5058)`, `an image that got a new version before it keeps that version (#5058)`,
            `idle waits until all images are drawn, and load fires once (#4980)`, `an image that changes all the time does not hold idle (#4980)`].map(name => `[${mode}] after ${kind}, ${name}`);
        if (!falls && !workerCan) { for (const name of names) skip(name, noWorkerRender); continue; }
        // (WebKit on Windows has no OffscreenCanvas in the page: the map starts on the main thread, and nothing falls back.)
        if (falls && await page.evaluate(() => typeof OffscreenCanvas === 'undefined')) { for (const name of names) skip(name, 'no OffscreenCanvas in the page: the map does not start a worker engine'); continue; }
        const again = await page.evaluate(async ([mode, falls]) => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage, decode = HTMLImageElement.prototype.decode;
            const svg = (name, v = 0) => `<svg viewBox="0 0 4 4"><rect width="4" height="4" data-test="again-5058 ${name} ${v} "/></svg>`;
            const markOf = img => /again-5058 (\w+) (\d+) /.exec(decodeURIComponent(String(img?.src)))?.slice(1);
            const real = location.origin + '/dist/map-jr-gl-worker.js';
            const patch = falls ? `const end = Date.now() + 1500; if (/webgl/.test(kind)) { while (Date.now() < end); return null; } return get.call(this, kind, ...rest);`
                : `const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) self.addEventListener('message', e => { if (e.data === 'lose-5058') gl.getExtension('WEBGL_lose_context').loseContext(); }); return gl;`;
            const patched = URL.createObjectURL(new Blob([`if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { ${patch} }; } importScripts(${JSON.stringify(real)});`], {type: 'text/javascript'}));
            const run = async (images, last, time, change) => {
                let gone = false, loading = 0, end;
                const out = {most: 0, drawn: [], idles: [], loads: 0, errors: 0, asked: 0}, workers = [];
                HTMLImageElement.prototype.decode = async function () {
                    const mark = markOf(this);
                    if (!mark || !gone) return decode.call(this);
                    out.most = Math.max(out.most, ++loading);
                    try { await decode.call(this); await wait(await time(...mark)); } finally { loading--; }
                };
                proto.drawImage = function (image, ...rest) { const mark = gone && markOf(image); if (mark) { out.drawn.push(mark.join('')); if (mark[0] === last.slice(0, -1)) end = performance.now(); } return draw.call(this, image, ...rest); };
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
                const features = Object.keys(images).map((name, i) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [i, 0]}}));
                const m = new Map({container: el, renderer: mode, center: [0, 0], zoom: 3, fadeDuration: 0, attributionControl: false,
                    style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': ['get', 'name'], 'icon-allow-overlap': true}}]},
                    ...(mode === 'worker' && {createWorker: () => {
                        const w = new Worker(gone ? real : patched);
                        w.addEventListener('message', e => { if (e.data?.type === 'fatal') begin(); });
                        workers.push(w);
                        return w;
                    }})});
                let timer;
                const begin = () => { if (gone) return; gone = true; timer = change?.(m); };
                m.on('load', () => out.loads++);
                m.on('error', () => { if (gone) out.errors++; });
                m.on('idle', () => { if (gone) out.idles.push([new Set(out.drawn.map(d => d.slice(0, -1))).size, end && Math.round(performance.now() - end)]); });
                // (As the demo page does: the resolver gives the image again when the new engine asks for it.)
                m.setMissingStyleImageResolver(name => { if (gone) { out.asked++; } return m.addImage(name, images[name]); });
                for (const name in images) m.addImage(name, images[name]).catch(() => {});
                if (!falls) {
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                    await wait(300);
                    m.once('webglcontextlost', begin);
                    if (mode === 'main') m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
                    else for (const w of workers) w.postMessage('lose-5058');
                }
                for (let i = 0; i < 500 && !(out.idles.length && out.drawn.includes(last)); i++) await wait(50);
                await wait(500);
                clearInterval(timer);
                out.renderer = m.renderer;
                m.remove(); el.remove();
                return out;
            };
            try {
                const eight = Object.fromEntries(Array.from({length: 8}, (_, i) => [`i${i}`, svg(`i${i}`)]));
                let v = 0;
                return {
                    eight: await run(eight, 'i70', name => name === 'i3' ? Promise.reject(new Error('no')) : 100 * (+name.slice(1) + 1)),
                    changing: await run({moving: svg('moving'), late: svg('late'), still: svg('still')}, 'still0', (name, version) => name === 'still' ? 2000 : name === 'late' && version === '1' ? 700 : 100,
                        m => { m.addImage('late', svg('late', 1)); return setInterval(() => m.addImage('moving', svg('moving', ++v % 10)), 50); }),
                };
            } finally { proto.drawImage = draw; HTMLImageElement.prototype.decode = decode; }
        }, [mode, falls]);
        const {eight, changing} = again;
        check(names[0], eight.most === 8 && new Set(eight.drawn).size === 7 && !eight.drawn.includes('i30') && eight.errors > 0, JSON.stringify(eight));
        check(names[1], changing.drawn.filter(d => d.startsWith('late')).at(-1) === 'late1', JSON.stringify(changing));
        check(names[2], eight.idles.length > 0 && eight.idles.every(([drawn]) => drawn === 7) && eight.loads === 1 && changing.loads === 1, JSON.stringify(eight));
        check(names[3], changing.idles.length > 0 && changing.idles[0][1] >= 0 && changing.idles[0][1] < 5000, JSON.stringify(changing.idles));
    }

    // #5075: an image that never finishes loading does not hold the restart after a lost WebGL context: `webglcontextrestored`
    // fires, the map draws the image that loads, and a query is answered.
    {
        const name = `[${mode}] a lost WebGL context: an image that never finishes loading does not keep webglcontextrestored from firing (#5075)`;
        if (mode === 'worker' && !workerCan) skip(name, noWorkerRender);
        else {
            const out = await page.evaluate(async mode => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), decode = HTMLImageElement.prototype.decode, workers = [];
                const svg = name => `<svg viewBox="0 0 8 8"><rect width="8" height="8" fill="#f00" data-test="hang-5075 ${name}"/></svg>`;
                const patched = URL.createObjectURL(new Blob([`const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) self.addEventListener('message', e => { if (e.data === 'lose-5075') gl.getExtension('WEBGL_lose_context').loseContext(); }); return gl; }; importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
                const m = new Map({container: el, renderer: mode, center: [0, 0], zoom: 3, attributionControl: false, ...mode === 'worker' && {createWorker: () => { const w = new Worker(patched); workers.push(w); return w; }},
                    style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'good'}}]}});
                try {
                    await Promise.all(['good', 'hangs'].map(n => m.addImage(n, svg(n))));
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                    HTMLImageElement.prototype.decode = function () { return decodeURIComponent(this.src).includes('hang-5075 hangs') ? new Promise(() => {}) : decode.call(this); };
                    const start = performance.now(), after = type => new Promise(r => { m.once(type, () => r(Math.round(performance.now() - start))); setTimeout(r, 15000, null); });
                    const lost = after('webglcontextlost'), back = after('webglcontextrestored');
                    if (mode === 'main') m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else for (const w of workers) w.postMessage('lose-5075');
                    const out = {lost: await lost !== null, restored: await back};
                    out.found = (await m.queryRenderedFeatures([150, 100])).length;
                    return out;
                } finally { HTMLImageElement.prototype.decode = decode; m.remove(); el.remove(); }
            }, mode);
            check(name, out.lost && out.restored !== null && out.found === 1, JSON.stringify(out));
        }
    }
}
