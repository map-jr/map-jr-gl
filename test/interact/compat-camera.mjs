// The checks of the camera of the compat Map: maxBounds, fitBounds, calculateCameraOptions…, constraints,
// coveringTiles, zoomIn, bearingSnap, zoomSnap, inertia, eventData. test/interact.mjs runs them in each renderer,
// on the page of the demo (see docs/development.md).
import {browser, check, skip, origin} from './setup.mjs';
import {workerRenders, noWorkerRender, patchWorkersOn} from '../launch.mjs';
import {solidPNG} from '../png.mjs';

// The code of an engine worker that adds to each `idle` the colors that it has drawn at some points of a map 400 px wide (`drawn`). In WebKit the canvas of the
// page shows a frame of a worker 1 to 4 ms after its report, so a page that changes the map in each frame reads the frame before it at `load` (#5925).
const drawnWorker = points => `const get = OffscreenCanvas.prototype.getContext, post = self.postMessage.bind(self), at = ${JSON.stringify(points)}; let gl;
    OffscreenCanvas.prototype.getContext = function (type, options) { const map = type.startsWith('webgl') && this.width >= 400, c = get.call(this, type, map ? {...options, preserveDrawingBuffer: true} : options); if (map) gl = c; return c; };
    self.postMessage = (data, more) => {
        if (data?.type === 'idle' && gl) {
            const was = gl.getParameter(gl.FRAMEBUFFER_BINDING), k = gl.drawingBufferWidth / 400, rgba = new Uint8Array(4);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            data = {...data, drawn: at.map(([x, y]) => { gl.readPixels(x * k, gl.drawingBufferHeight - y * k, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba); return [...rgba.slice(0, 3)]; })};
            gl.bindFramebuffer(gl.FRAMEBUFFER, was);
        }
        post(data, more);
    };
    importScripts(${JSON.stringify(origin + '/dist/map-jr-gl-worker.js')});`;

export default async function compatCamera({page, mode}) {
    // #5624, #5656: a wheel zoom that goes on from the camera of a style survives a lost context that comes before the next report.
    {
        const lost = await browser.newPage({viewport: {width: 600, height: 400}});
        if (process.env.CPU_THROTTLE) await (await lost.context().newCDPSession(lost)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
        // (The engine worker loses its context at the message 'lose'.)
        await patchWorkersOn(lost, `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { const gl = get.call(this, kind, ...rest); if (gl && /webgl/.test(kind)) self.addEventListener('message', e => { if (e.data === 'lose') gl.getExtension('WEBGL_lose_context').loseContext(); }); return gl; }; }`);
        try {
            await lost.route(`${origin}/blank-page`, r => r.fulfill({contentType: 'text/html', body: '<!doctype html><title>blank</title><body></body>'}));
            await lost.goto(`${origin}/blank-page`);
            if (mode === 'worker' && !await workerRenders(lost)) skip('[worker] maplibre-compat: a wheel zoom and the camera of a style survive a lost WebGL context (#5656)', noWorkerRender);
            else {
                const r = await lost.evaluate(async mode => {
                    // (`held` keeps the jump to the camera of the style, and what the page posts after it, from the worker: the report of a turn from before the
                    // jump then comes after it, as on a busy page. A report from after the jump does not reach the page: the worker lost its context first.
                    // With `held`, only the first report of the turn reaches the page, so that a slow page does not also read the end of the turn.)
                    let engine, held, jump, drop, told; const post = Worker.prototype.postMessage;
                    Worker.prototype.postMessage = function (m, ...rest) {
                        if (m?.role === 'engine') {
                            engine = this; drop = false;
                            const hear = this.onmessage;
                            this.onmessage = e => { const {type, seq, wheel} = e.data; if (drop && (drop === 'all' ? /^(camera|wheelEnd|idle)$/.test(type) : type === 'camera' && seq >= jump)) return; hear.call(this, e); if (type === 'camera' && wheel !== undefined) { told?.(); if (held) drop = 'all'; } };
                        }
                        if (m?.type === 'jump') jump = m.seq;
                        if (held && (held.length || m?.type === 'jump')) { held.push([this, m, ...rest]); return; }
                        return post.call(this, m, ...rest);
                    };
                    const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
                    const style = (color, camera) => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': color}}], ...camera});
                    // (A turn of the wheel: `deltaY` below 0 zooms in. `between` comes after it, then a style with a camera, then the loss.)
                    const run = async (deltaY, between, zoom, lose, options) => {
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                        const m = new Map({container: el, renderer: mode, style: style('#ccc'), ...options});
                        await new Promise(r => m.once('load', r));
                        await wait(300);
                        let restored = false;
                        m.on('webglcontextrestored', () => { restored = true; });
                        const canvas = m.getCanvas(), report = mode === 'worker' && new Promise((r, no) => { told = r; setTimeout(() => no(new Error('no report of the turn in 10 s')), 10000); });
                        jump = undefined; drop = lose === 'now' || lose === 'late';
                        if (lose === 'late') held = [];
                        canvas.dispatchEvent(new WheelEvent('wheel', {deltaY, clientX: 200, clientY: 150, bubbles: true, cancelable: true}));
                        await between?.(m, report);
                        m.setStyle(style('#cdc', {center: [50, 20], zoom}));
                        if (lose === 'later') await wait(800);
                        if (lose === 'late') { await report; const all = held; held = undefined; for (const [w, ...args] of all) post.call(w, ...args); }
                        if (lose) {
                            if (mode === 'main') canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
                            else engine.postMessage('lose');
                            for (let i = 0; i < 300 && !restored; i++) await wait(50);
                        }
                        for (let i = 0, still = 0, was; i < 200 && still < 10; i++) { await wait(50); still = !m.isMoving() && was === (was = m.getZoom()) ? still + 1 : 0; }
                        const out = [m.getCenter().lng, m.getCenter().lat, m.getZoom()].map(v => +v.toFixed(2)).join() + (lose && !restored ? ' not restored' : '');
                        m.remove(); el.remove();
                        return out;
                    };
                    const up = -120.00732421875, moved = m => new Promise(r => m.once('move', r)), frames = async (m, report) => { if (report) await report; else { await frame(); await frame(); } };
                    return {
                        atOnce: [await run(up, null, 5), await run(up, null, 5, 'now')],
                        reported: [await run(up, moved, 5), await run(up, moved, 5, 'now')],
                        atLimit: [await run(-up, frames, 2, undefined, {minZoom: 0}), await run(-up, frames, 2, 'later', {minZoom: 0}), await run(-up, frames, 2, 'now', {minZoom: 0})],
                        late: mode === 'worker' ? [await run(up, null, 5, 'late'), await run(-up, null, 5, 'late')] : [],
                    };
                }, mode);
                check(`[${mode}] maplibre-compat: a wheel zoom just before a style with a camera and a lost WebGL context ends at the zoom of one without a loss, a turn at minZoom stays gone, and a late report of the turn does not bring back the zoom before the style (#5656)`,
                    r.atOnce.every(v => v === '50,20,5.18') && r.reported.every(v => v === '0,0,0.18') && r.atLimit.every(v => v === '50,20,2') && (mode === 'main' || r.late.join(' ') === '50,20,5.18 50,20,4.82'), JSON.stringify(r));
            }
        } finally { await lost.close(); }
    }
    if (mode === 'main') {
        // #246: an animated move and fitBounds end where jumpTo would, inside maxBounds and the edge of the world.
        const cam = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [5, 45], zoom: 4, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const end = f => new Promise(r => { m.once('moveend', () => r([m.getCenter().lng, m.getCenter().lat, m.getZoom()])); f(); });
            m.setMaxBounds([[0, 40], [10, 50]]);
            const eased = await end(() => m.easeTo({center: [50, 60], duration: 100}));
            m.jumpTo({center: [5, 45]});
            m.jumpTo({center: [50, 60]});
            const jumped = [m.getCenter().lng, m.getCenter().lat];
            // #280: the edges of the view stay inside the bounds, as MapLibre's Mercator transform keeps them. The bearing and
            // the pitch do not change the result, and the padding makes the view smaller.
            m.jumpTo({zoom: 6, bearing: 30, pitch: 40});
            m.jumpTo({center: [50, 60]});
            const turned = [m.getCenter().lng, m.getCenter().lat, m.getZoom()];
            m.jumpTo({bearing: 0, pitch: 0});
            const easedEdge = await end(() => m.easeTo({center: [-50, 20], duration: 100}));
            m.jumpTo({padding: {left: 100, top: 0, right: 0, bottom: 50}});
            m.jumpTo({center: [50, 60]});
            const padded = [m.getCenter().lng, m.getCenter().lat, m.getZoom()];
            m.jumpTo({padding: 0});
            m.setMaxBounds(null);
            const world = [[-180, -18.3], [180, 83.2]];
            const fitted = await end(() => m.fitBounds(world, {duration: 100}));
            const fittedAtOnce = await end(() => m.fitBounds(world, {duration: 0}));
            m.remove(); el.remove();
            return {eased, jumped, fitted, fittedAtOnce, turned, easedEdge, padded};
        });
        const near = (a, b) => Math.abs(a - b) < 1e-6;
        check('[main] maplibre-compat: easeTo and fitBounds end inside maxBounds and the edge of the world, as jumpTo does (#246)',
            near(cam.eased[0], cam.jumped[0]) && near(cam.eased[1], cam.jumped[1]) && cam.eased[0] <= 10 && cam.eased[1] <= 50
            && near(cam.fitted[1], cam.fittedAtOnce[1]) && cam.fitted[1] < 55, JSON.stringify(cam));
        // The results of MapLibre GL JS 6.17 for the same moves, at a precision of 1e-3.
        const ml = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-3);
        check('[main] maplibre-compat: maxBounds keeps the edges of the view inside, raises the zoom when the view is larger, and counts the padding, as MapLibre does (#280)',
            ml(cam.jumped, [5, 47.8094]) && ml(cam.eased, [5, 47.8094, 4.3987]) && ml(cam.turned, [8.3521, 49.2886, 6]) && ml(cam.easedEdge, [1.6479, 40.8364, 6]) && ml(cam.padded, [8.9014, 49.4674, 6]), JSON.stringify(cam));
        // #309: maxBounds whose west edge is east of the east edge cross the antimeridian. The same jumps and drags, in
        // MapLibre GL JS (served at /ml/), in the compat entry and in the main API, end at the same centre.
        const anti = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), lib = await import('/dist/map-jr-gl.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, maxBounds = [[150, -50], [-120, 10]];
            const jumps = [[-170, -20], [100, 0], [-100, 0], [190, -60], [-200, 30]];
            const run = async make => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = await make(el);
                const at = () => [m.getCenter().lng, m.getCenter().lat];
                const out = [];
                for (const c of jumps) { m.jumpTo({center: c, zoom: 3}); out.push(at()); }
                // Narrower bounds (20 degrees, 455 pixels at zoom 4): a drag across the antimeridian stops at the edge in
                // both libraries, whatever their drag does with the first and the last pixels.
                m.setMaxBounds([[170, -50], [-170, 10]]);
                const c = m.getCanvas(), r = c.getBoundingClientRect();
                const ptr = (type, x) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: r.left + x, clientY: r.top + 100, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
                const mouse = (type, x) => c.dispatchEvent(new MouseEvent(type, {bubbles: true, clientX: r.left + x, clientY: r.top + 100, button: 0, buttons: type === 'mouseup' ? 0 : 1}));
                for (const [lng, from, to] of [[177, 280, 20], [-177, 20, 280]]) {
                    m.jumpTo({center: [lng, -20], zoom: 4});
                    await new Promise(res => setTimeout(res, 50));
                    ptr('pointerdown', from); mouse('mousedown', from);
                    for (let i = 1; i <= 10; i++) { const x = from + (to - from) * i / 10; ptr('pointermove', x); mouse('mousemove', x); await new Promise(res => setTimeout(res, 40)); }
                    ptr('pointerup', to); mouse('mouseup', to);
                    await new Promise(res => setTimeout(res, 200));
                    out.push(at());
                }
                m.remove(); el.remove();
                return out;
            };
            const loaded = m => new Promise(r => m.loaded?.() ? r(m) : m.once('load', () => r(m)));
            const opts = el => ({container: el, style, maxBounds, center: [170, -20], zoom: 3, fadeDuration: 0, dragPan: {inertia: false}});
            const mlr = await run(el => loaded(new ml.Map(opts(el))));
            const cr = await run(el => loaded(new compat.Map({...opts(el), renderer: 'main'})));
            // The main API: the description carries the bounds, and the view moves by jumps (no drag here).
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const host = lib.createMap(el, {style, maxBounds, view: {center: [170, -20], zoom: 3}, renderer: 'main'});
            await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
            const hr = [];
            for (const c of jumps) {
                host.update({style, maxBounds, view: {center: c, zoom: 3}, renderer: 'main'});
                // (Each expected centre differs from the one before: wait up to 2 s for the state to report it.)
                const was = host.state.get().view.center[0];
                for (let i = 0; i < 40 && host.state.get().view.center[0] === was; i++) await new Promise(r => setTimeout(r, 50));
                hr.push(host.state.get().view.center);
            }
            host.destroy(); el.remove();
            return {ml: mlr, compat: cr, main: hr};
        });
        const sameLng = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180) < 1e-3;
        const same = (a, b) => a.length === b.length && a.every((p, i) => sameLng(p[0], b[i][0]) && Math.abs(p[1] - b[i][1]) < 1e-3);
        check('[main] maplibre-compat and createMap: maxBounds that cross the antimeridian keep the view where MapLibre keeps it, after a jump and a drag (#309)',
            same(anti.compat, anti.ml) && same(anti.main, anti.ml.slice(0, 5)), JSON.stringify(anti));
        // #1710: renderWorldCopies: false. The same jumps, a drag across the antimeridian and project() in MapLibre GL JS
        // (served at /ml/) and in the compat entry give the same centers, zooms and points; the tiles are of one world, the
        // ground past the antimeridian is not drawn, and the main API takes the field of the description.
        const copies = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), lib = await import('/dist/map-jr-gl.js');
            const world = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]]}};
            const style = {version: 8, sources: {w: {type: 'geojson', data: world}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'w', type: 'fill', source: 'w', paint: {'fill-color': '#f00', 'fill-antialias': false}}]};
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const loaded = m => new Promise(r => m.loaded?.() ? r(m) : m.once('load', () => r(m)));
            const round = v => Math.round(v * 1e4) / 1e4;
            const run = async make => {
                const el = box(), m = await make(el), out = [];
                for (const [c, z] of [[[190, 0], 0], [[-175, 10], 2], [[179, -20], 3], [[30, 0], 3]]) { m.jumpTo({center: c, zoom: z}); out.push([round(m.getCenter().lng), round(m.getCenter().lat), round(m.getZoom())]); }
                m.jumpTo({center: [-170, 0], zoom: 3});
                out.push(['project', round(m.project([170, 0]).x)]);
                const c = m.getCanvas(), r = c.getBoundingClientRect();
                const ptr = (type, x) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: r.left + x, clientY: r.top + 100, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
                const mouse = (type, x) => c.dispatchEvent(new MouseEvent(type, {bubbles: true, clientX: r.left + x, clientY: r.top + 100, button: 0, buttons: type === 'mouseup' ? 0 : 1}));
                ptr('pointerdown', 20); mouse('mousedown', 20);
                for (let i = 1; i <= 10; i++) { const x = 20 + 260 * i / 10; ptr('pointermove', x); mouse('mousemove', x); await new Promise(res => setTimeout(res, 40)); }
                ptr('pointerup', 280); mouse('mouseup', 280);
                await new Promise(res => setTimeout(res, 200));
                out.push([round(m.getCenter().lng), round(m.getCenter().lat)]);
                m.setRenderWorldCopies(null); out.push(m.getRenderWorldCopies());
                m.setRenderWorldCopies(undefined); out.push(m.getRenderWorldCopies());
                // With the view past the antimeridian, setRenderWorldCopies(false) does not move it; the next camera change does (127.2656).
                m.jumpTo({center: [190, 0], zoom: 1}); m.setRenderWorldCopies(false); out.push(['kept', round(m.getCenter().lng)]);
                m.jumpTo({center: [185, 1]}); out.push(['moved', round(m.getCenter().lng)]);
                m.remove(); el.remove();
                return out;
            };
            const opts = el => ({container: el, style, renderWorldCopies: false, center: [0, 0], zoom: 3, fadeDuration: 0, dragPan: {inertia: false}});
            const mlr = await run(el => loaded(new ml.Map(opts(el))));
            const cr = await run(el => loaded(new compat.Map({...opts(el), renderer: 'main'})));
            // The ground past the antimeridian: red with copies of the world, and not red without them.
            const top = async (copies, make) => {
                const el = box(), m = await make(el, copies);
                await new Promise(r => setTimeout(r, 300));
                const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                const red = g.getImageData(bmp.width / 2, bmp.height * 0.05, 1, 1).data[0] > 200 && g.getImageData(bmp.width / 2, bmp.height * 0.05, 1, 1).data[1] < 60;
                const tiles = m.coveringTiles ? m.coveringTiles({tileSize: 512}).map(t => t.wrap) : [];
                m.remove?.(); m.destroy?.(); el.remove();
                return [red, [...new Set(tiles)].sort().join()];
            };
            const view = {center: [170, 0], zoom: 3, pitch: 60, bearing: 90};
            const drawn = [
                await top(true, (el, copies) => loaded(new compat.Map({container: el, style, renderWorldCopies: copies, ...view, renderer: 'main'}))),
                await top(false, (el, copies) => loaded(new compat.Map({container: el, style, renderWorldCopies: copies, ...view, renderer: 'main'}))),
            ];
            // The main API: the field of the description, and update() that turns it on.
            const el = box(), host = lib.createMap(el, {style, renderWorldCopies: false, view: {center: [190, 0], zoom: 0}, renderer: 'main'});
            await new Promise(r => host.state.subscribe(s => s.loaded, l => l && r()));
            const main = [host.state.get().view.center.map(round), round(host.state.get().view.zoom)];
            host.update({style, view: {center: [190, 0], zoom: 3}, renderer: 'main'});
            for (let i = 0; i < 40 && host.state.get().view.zoom !== 3; i++) await new Promise(r => setTimeout(r, 50));
            main.push(round(host.state.get().view.center[0]));
            host.destroy(); el.remove();
            return {ml: mlr, compat: cr, drawn, main};
        });
        check('[main] maplibre-compat and createMap: renderWorldCopies: false keeps the view and markers in one world as MapLibre does (setRenderWorldCopies moves the view only at the next camera change), and draws and covers no other copy (#1710)',
            JSON.stringify(copies.compat) === JSON.stringify(copies.ml) && copies.drawn[0][0] && copies.drawn[0][1] !== '0' && JSON.stringify(copies.drawn[1]) === '[false,"0"]'
            && JSON.stringify(copies.main.slice(0, 2)) === JSON.stringify([copies.ml[0].slice(0, 2), copies.ml[0][2]]) && Math.abs(copies.main[2] - 190) % 360 < 1e-3, JSON.stringify(copies));
        // #334: LngLatBounds keeps its corners as given (as MapLibre does), so a bounds object can cross the antimeridian.
        // The same calls in MapLibre GL JS (served at /ml/) and in the compat entry give the same results, and
        // fitBounds with such bounds ends at the same centre and zoom.
        const llb = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const b = new lib.LngLatBounds([170, -10], [-170, 10]), arr = new lib.LngLatBounds([170, -10, -170, 10]);
                const out = [b.getWest(), b.getEast(), b.getCenter().lng, b.getCenter().lat, ...b.toArray().flat(), ...arr.toArray().flat(),
                    ...lib.LngLatBounds.convert([[170, -10], [-170, 10]]).toArray().flat(),
                    ...[[175, 0], [-175, 0], [0, 0], [180, 0], [-180, 0], [170, 0]].map(p => b.contains(p) ? 1 : 0),
                    ...new lib.LngLatBounds([10, 20], [0, 0]).toArray().flat(), ...new lib.LngLatBounds([10, 20], [0, 0]).extend([5, 30]).toArray().flat()];
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 1, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                m.fitBounds(b, {duration: 0});
                out.push(((m.getCenter().lng % 360) + 360) % 360, m.getCenter().lat, m.getZoom());
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: LngLatBounds keeps the corners as given, and contains, getCenter and fitBounds across the antimeridian agree with MapLibre (#334)',
            llb.ml.length === llb.compat.length && llb.ml.every((v, i) => Math.abs(v - llb.compat[i]) < 1e-3), JSON.stringify(llb));
        // #564: listens, getStyleUrl and fitScreenCoordinates give the results of MapLibre GL JS (served at /ml/).
        const m564 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const url = URL.createObjectURL(new Blob([JSON.stringify(style)], {type: 'application/json'}));
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style, center: [10, 45], zoom: 4, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const fn = () => {}, out = [m.listens('click'), m.getStyleUrl()];
                m.on('click', fn); out.push(m.listens('click'), m.listens('dblclick')); m.off('click', fn); out.push(m.listens('click'));
                m.on('mousemove', 'bg', fn); out.push(m.listens('mousemove')); m.off('mousemove', 'bg', fn); out.push(m.listens('mousemove'));
                const camera = () => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing()];
                m.fitScreenCoordinates([40, 30], [200, 150], 0, {duration: 0}); out.push(...camera());
                m.fitScreenCoordinates({x: 250, y: 20}, [120, 180], 30, {duration: 0, padding: {top: 10, bottom: 25, left: 40, right: 5}}); out.push(...camera());
                m.fitScreenCoordinates([100, 50], [110, 60], -100, {duration: 0, maxZoom: 6, padding: 20}); out.push(...camera());
                m.setStyle(url); out.push(m.getStyleUrl() === url);
                m.setStyle(style); out.push(m.getStyleUrl());
                m.remove();
                const second = new lib.Map({container: el, renderer: 'main', style: url, fadeDuration: 0});
                out.push(second.getStyleUrl() === url);
                second.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: listens, getStyleUrl and fitScreenCoordinates (with a bearing, padding and maxZoom) agree with MapLibre (#564)',
            m564.ml.length === m564.compat.length && m564.ml.every((v, i) => typeof v === 'number' ? Math.abs(v - m564.compat[i]) < 1e-3 : v === m564.compat[i]), JSON.stringify(m564));
        // #1319: cameraForBounds and fitBounds with the options bearing and offset (and padding, also of the map) give the
        // results of MapLibre GL JS (served at /ml/): the box is fitted turned by the bearing, and fitBounds applies the offset twice.
        const m1319 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style, center: [10, 45], zoom: 4, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const out = [], box = [[5, 40], [15, 48]], cam = c => out.push(c.center.lng, c.center.lat, c.zoom, c.bearing);
                const camera = () => out.push(m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getBearing());
                cam(m.cameraForBounds(box, {bearing: 30}));
                cam(m.cameraForBounds(box, {offset: [40, -20]}));
                cam(m.cameraForBounds(box, {bearing: -120, offset: {x: -15, y: 25}, padding: {top: 10, bottom: 25, left: 40, right: 5}}));
                m.fitBounds(box, {bearing: 30, offset: [40, -20], duration: 0}); camera();
                m.fitBounds(box, {bearing: 75, offset: [-30, 10], padding: 12, linear: true, duration: 0}); camera();
                m.setPadding({top: 20, right: 0, bottom: 0, left: 50});
                cam(m.cameraForBounds(box, {bearing: 45, offset: [10, 10], padding: 5}));
                m.fitBounds(box, {bearing: 45, offset: [10, 10], padding: 5, duration: 0}); camera();
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: cameraForBounds and fitBounds with bearing and offset agree with MapLibre (#1319)',
            m1319.ml.length === m1319.compat.length && m1319.ml.every((v, i) => Math.abs(v - m1319.compat[i]) < 1e-4), JSON.stringify(m1319));
        // #1018: calculateCameraOptionsFromTo, calculateCameraOptionsFromCameraLngLatAltRotation and
        // calculateAnchoredCameraOptions give the results of MapLibre GL JS (served at /ml/) for the same inputs.
        const m1018 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const out = [], put = c => out.push(c.center.lng, c.center.lat, c.zoom, c.elevation ?? null, c.pitch ?? null, c.bearing ?? null, c.roll ?? null);
                put(m.calculateCameraOptionsFromTo(new lib.LngLat(1, 0), 1000, new lib.LngLat(1, 1), 0));
                put(m.calculateCameraOptionsFromTo([10, 45], 5000, [10.2, 45.1], 200));
                put(m.calculateCameraOptionsFromTo({lng: -30, lat: 60}, 100, {lng: -30.01, lat: 60.02}));
                put(m.calculateCameraOptionsFromTo([5, 5], 10, [5, 5], -300));
                try { m.calculateCameraOptionsFromTo([5, 5], 10, [5, 5], 10); out.push('no error'); } catch { out.push('error'); }
                put(m.calculateCameraOptionsFromCameraLngLatAltRotation(new lib.LngLat(1, 0), 1000, 90, 30, 45));
                put(m.calculateCameraOptionsFromCameraLngLatAltRotation([10, 45], 2000, 0, 0));
                put(m.calculateCameraOptionsFromCameraLngLatAltRotation([10, 45], 500, 20, 95));
                put(m.calculateCameraOptionsFromCameraLngLatAltRotation([10, 70], 1e6, -150, 60));
                put(m.calculateAnchoredCameraOptions({anchorLocation: [11, 46], anchorScreenPoint: [50, 60], zoom: 5}));
                put(m.calculateAnchoredCameraOptions({anchorLocation: new lib.LngLat(9, 44), anchorScreenPoint: {x: 200, y: 100}}));
                m.jumpTo({bearing: 30, pitch: 40});
                put(m.calculateAnchoredCameraOptions({anchorLocation: m.unproject([100, 150]), anchorScreenPoint: [140, 90], zoom: 4.5}));
                out.push(m.getZoom(), m.getCenter().lng);
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: calculateCameraOptionsFromTo, calculateCameraOptionsFromCameraLngLatAltRotation and calculateAnchoredCameraOptions agree with MapLibre to 1e-9 (#1018)',
            m1018.ml.length === m1018.compat.length && m1018.ml.every((v, i) => typeof v === 'number' ? Math.abs(v - m1018.compat[i]) <= 1e-9 * Math.max(1, Math.abs(v)) : v === m1018.compat[i]), JSON.stringify(m1018));
        // #1744: on a globe (zoom 2 and 5), the same three methods give the results of MapLibre GL JS, which follows the
        // sphere for calculateCameraOptionsFromTo and calculateAnchoredCameraOptions.
        const m1744 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async (lib, zoom) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const out = [], put = c => out.push(c.center.lng, c.center.lat, c.zoom, c.elevation ?? null, c.pitch ?? null, c.bearing ?? null);
                put(m.calculateCameraOptionsFromTo([1, 0], 1000, [1, 1], 0));
                put(m.calculateCameraOptionsFromTo([10, 45], 5e5, [12, 47], 200));
                put(m.calculateCameraOptionsFromTo([-30, 60], 3e6, [-30, 50]));
                try { m.calculateCameraOptionsFromTo([5, 5], 10, [5, 5], 10); out.push('no error'); } catch { out.push('error'); }
                put(m.calculateCameraOptionsFromCameraLngLatAltRotation([10, 45], 5e5, 20, 40));
                put(m.calculateAnchoredCameraOptions({anchorLocation: [11, 46], anchorScreenPoint: [50, 60]}));
                put(m.calculateAnchoredCameraOptions({anchorLocation: [30, 30], anchorScreenPoint: [200, 100], zoom: zoom + 1}));
                m.remove(); el.remove();
                return out;
            };
            return {ml: [...await run(ml, 2), ...await run(ml, 5)], compat: [...await run(compat, 2), ...await run(compat, 5)]};
        });
        check('[main] maplibre-compat: the three calculate…CameraOptions methods agree with MapLibre on a globe to 1e-9 (#1744)',
            m1744.ml.length === m1744.compat.length && m1744.ml.every((v, i) => typeof v === 'number' ? Math.abs(v - m1744.compat[i]) <= 1e-9 * Math.max(1, Math.abs(v)) : v === m1744.compat[i]), JSON.stringify(m1744));
        // #1020: setTransformConstrain and the option transformConstrain limit the camera as in MapLibre GL JS (served at /ml/).
        const m1020 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const free = (lngLat, zoom) => ({center: lngLat, zoom: zoom ?? 0});
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
                const out = [], put = m => out.push(+m.getZoom().toFixed(6), +m.getCenter().lng.toFixed(6), +m.getCenter().lat.toFixed(6));
                // The example page of MapLibre GL JS: under the zoom at which the world fills the view, and past the bounds.
                let m = new lib.Map({container: el, style, transformConstrain: free, zoom: -2, center: [360, 0], fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                put(m);
                m.jumpTo({center: [20, 89], zoom: -1}); put(m);
                m.remove();
                m = new lib.Map({container: el, renderer: 'main', style, center: [10, 45], zoom: 2, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                // A function that keeps the zoom at 3 or less and the centre east of 0.
                m.setTransformConstrain((lngLat, zoom) => ({center: new lib.LngLat(Math.max(0, lngLat.lng), lngLat.lat), zoom: Math.min(zoom, 3)}));
                m.jumpTo({center: [-20, 10], zoom: 6}); put(m);
                await new Promise(r => { m.once('moveend', r); m.easeTo({center: [-5, 20], zoom: 5, duration: 100}); });
                put(m);
                m.setTransformConstrain(null);
                m.jumpTo({center: [-20, 10], zoom: 6}); put(m);
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: setTransformConstrain and transformConstrain limit the camera as in MapLibre (#1020)',
            m1020.ml.length === m1020.compat.length && m1020.ml.every((v, i) => Math.abs(v - m1020.compat[i]) < 1e-6), JSON.stringify(m1020));
        // On a map that draws in a worker, the function has no effect and warns once; it fires no error (#1020).
        const w1020 = await page.evaluate(async () => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new compat.Map({container: el, renderer: 'worker', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 2});
            const warnings = [], errors = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
            m.on('error', e => errors.push(e.error?.message));
            const fn = (lngLat, zoom) => ({center: lngLat, zoom: Math.min(zoom, 1)});
            m.setTransformConstrain(fn); m.setTransformConstrain(fn);
            console.warn = warn;
            const zoom = m.getZoom();
            m.remove(); el.remove();
            return {warnings: warnings.filter(w => w.includes('setTransformConstrain')), errors, zoom};
        });
        check('[main] maplibre-compat: setTransformConstrain on a map that draws in a worker warns once and fires no error (#1020)',
            w1020.warnings.length === 1 && w1020.warnings[0].includes("renderer: 'main'") && !w1020.errors.length && w1020.zoom === 2, JSON.stringify(w1020));
        // A worker map that fell back to the main thread (E798; NO_WORKER_WEBGL=1) takes the function, as a main map does (#3807).
        if (await workerRenders(page)) skip('[main] maplibre-compat: setTransformConstrain on a worker map that fell back to the main thread limits the camera (#3807)', noWorkerRender);
        else {
            const f3807 = await page.evaluate(async () => {
                const compat = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new compat.Map({container: el, renderer: 'worker', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 2, fadeDuration: 0});
                const warnings = [], warn = console.warn;
                console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
                await new Promise(r => m.loaded() ? r() : m.once('load', r));
                m.setTransformConstrain((lngLat, zoom) => ({center: lngLat, zoom: Math.min(zoom, 3)}));
                m.jumpTo({zoom: 6});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
                console.warn = warn;
                const zoom = m.getZoom();
                m.remove(); el.remove();
                return {zoom, renderer: m.renderer, warnings: warnings.filter(w => w.includes('E1020'))};
            });
            check('[main] maplibre-compat: setTransformConstrain on a worker map that fell back to the main thread limits the camera and does not warn (#3807)',
                f3807.zoom === 3 && !f3807.warnings.length, JSON.stringify(f3807));
        }
        // #1050: after a lost WebGL context, the new engine keeps the constrain function and the padding that calls set.
        const l1050 = await page.evaluate(async () => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new compat.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 2, fadeDuration: 0});
            await new Promise(r => m.loaded() ? r() : m.once('load', r));
            m.setTransformConstrain((lngLat, zoom) => ({center: lngLat, zoom: Math.min(zoom, 3)}));
            m.setPadding({top: 0, right: 0, bottom: 0, left: 40});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            const restored = new Promise(r => { m.once('webglcontextrestored', r); setTimeout(r, 15000); });
            m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            await restored;
            await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            const padding = m.getPadding().left;
            // (The engine reports the camera that it has: a zoom past 3 shows that it has lost the function.)
            await new Promise(r => { m.once('moveend', r); m.easeTo({zoom: 6, duration: 100}); setTimeout(r, 5000); });
            await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            const zoom = m.getZoom();
            m.remove(); el.remove();
            return {zoom, padding};
        });
        check('[main] maplibre-compat: after a lost WebGL context the camera keeps the constrain function and the padding (#1050)',
            Math.abs(l1050.zoom - 3) < 1e-9 && l1050.padding === 40, JSON.stringify(l1050));
        // #1022: coveringTiles gives the tiles of MapLibre GL JS (served at /ml/) for the same view and options.
        const m1022 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [179.9, 45], zoom: 4.6, fadeDuration: 0, maxPitch: 85});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const cover = o => m.coveringTiles(o).map(t => `${t.overscaledZ}/${t.wrap}/${t.canonical.z}/${t.canonical.x}/${t.canonical.y}`).sort().join(' ');
                const out = {};
                for (const [name, o] of Object.entries({flat: {tileSize: 512}, small: {tileSize: 256}, round: {tileSize: 512, roundZoom: true}, max: {tileSize: 512, maxzoom: 3}, min: {tileSize: 512, minzoom: 6}})) out[name] = cover(o);
                m.jumpTo({pitch: 60, bearing: 20});
                out.pitched = cover({tileSize: 512, maxzoom: 14});
                // #1045: views where the cover of MapLibre GL JS has no tile outside the view (its test of a tile against the
                // frustum is looser than the test here), so both give the same tiles: a constant zoom at pitch 60, and a zoom
                // that varies with the distance above it.
                el.style.width = '800px'; el.style.height = '600px'; m.resize();
                m.jumpTo({center: [11.5, 48.1], zoom: 9.3, pitch: 60, bearing: 0});
                out.p60 = cover({tileSize: 512, maxzoom: 14});
                for (const [pitch, bearing] of [[75, 0], [75, 135], [85, 20]]) { m.jumpTo({pitch, bearing}); out[`p${pitch}b${bearing}`] = cover({tileSize: 512, maxzoom: 14}); }
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        // Pitched, MapLibre GL JS can take one more tile at the edge of the view (4/0/6 here): the compat tiles are a part of its tiles.
        const pitchedML = m1022.ml.pitched?.split(' ') ?? [];
        check('[main] maplibre-compat: coveringTiles gives the tiles of MapLibre (flat, tileSize, roundZoom, minzoom, maxzoom; pitched within them) (#1022)',
            ['flat', 'small', 'round', 'max', 'min'].every(k => m1022.ml[k] === m1022.compat[k]) && m1022.compat.pitched?.split(' ').every(t => pitchedML.includes(t)) && m1022.compat.pitched.length > 0, JSON.stringify(m1022));
        check('[main] maplibre-compat: coveringTiles of a pitched view gives the tiles of MapLibre GL JS: one zoom at pitch 60, a zoom by distance above it (#1045)',
            ['p60', 'p75b0', 'p75b135', 'p85b20'].every(k => m1022.ml[k] && m1022.ml[k] === m1022.compat[k]), JSON.stringify(['p60', 'p75b0', 'p75b135', 'p85b20'].map(k => [m1022.ml[k], m1022.compat[k]])));
        // #1021: setSourceTileLodParams changes the tiles of a view at pitch 80 as in MapLibre GL JS (served at /ml/), with
        // the engine on the main thread and in a worker. (A tile that a requested deeper tile covers is a placeholder and is left out.)
        const m1021 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const png = await (await fetch('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')).arrayBuffer();
            const leaves = a => a.filter(t => { const [z, x, y] = t.split('/').map(Number); return !a.some(u => { const [c, i, j] = u.split('/').map(Number); return c > z && i >> (c - z) === x && j >> (c - z) === y; }); }).sort().join(' ');
            const run = async (lib, lod, renderer, readd) => {
                const seen = new Set();
                lib.addProtocol('lod', async p => { seen.add(p.url.slice(6).split('?')[0]); return {data: png.slice(0)}; });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                const m = new lib.Map({container: el, renderer, style: {version: 8, sources: {}, layers: []}, center: [10, 45], zoom: 10, pitch: 80, maxPitch: 85, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                m.addSource('s', {type: 'raster', tiles: ['lod://{z}/{x}/{y}'], tileSize: 256});
                if (lod) m.setSourceTileLodParams(...lod, 's');
                m.addLayer({id: 'r', type: 'raster', source: 's'});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: setSourceTileLodParams gives the tiles of MapLibre at"')), 30000); });
                if (readd === 'setStyle') {
                    // #1059: setStyle replaces the source with one of the same id, which starts with the default values.
                    seen.clear();
                    m.setStyle({version: 8, sources: {s: {type: 'raster', tiles: ['lod://{z}/{x}/{y}?again'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 's'}]});
                    await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: setSourceTileLodParams gives the tiles of MapLibre at"')), 30000); });
                } else if (readd) {
                    // #1059: a source added again with the same id starts with the default values.
                    m.removeLayer('r'); m.removeSource('s'); seen.clear();
                    m.addSource('s', {type: 'raster', tiles: ['lod://{z}/{x}/{y}?again'], tileSize: 256});
                    m.addLayer({id: 'r', type: 'raster', source: 's'});
                    await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: setSourceTileLodParams gives the tiles of MapLibre at"')), 30000); });
                }
                m.remove(); el.remove(); lib.removeProtocol('lod');
                return leaves([...seen]);
            };
            const out = {};
            for (const lod of [[2, 1], [12, 5]]) out[lod] = {ml: await run(ml, lod), main: await run(compat, lod, 'main'), worker: await run(compat, lod)};
            out.readd = {ml: await run(ml, [2, 1], undefined, true), base: await run(ml, null), cbase: await run(compat, null, 'main'), main: await run(compat, [2, 1], 'main', true), worker: await run(compat, [2, 1], undefined, true)};
            out.restyle = {ml: await run(ml, [2, 1], undefined, 'setStyle'), main: await run(compat, [2, 1], 'main', 'setStyle'), worker: await run(compat, [2, 1], undefined, 'setStyle')};
            return out;
        });
        check('[main] maplibre-compat: setSourceTileLodParams gives the tiles of MapLibre at pitch 80 for two values, on the main thread and in a worker (#1021)',
            m1021['2,1'].ml !== m1021['12,5'].ml && [m1021['2,1'], m1021['12,5']].every(r => r.ml && r.main === r.ml && r.worker === r.ml), JSON.stringify(m1021));
        check('[main] maplibre-compat: a source removed and added again with the same id uses the default setSourceTileLodParams values, as in MapLibre GL JS (#1059)',
            // The compat tiles with the default values are compared with the compat tiles of a new map, because they differ from MapLibre's at pitch 80 (a separate fault).
            m1021.readd.ml === m1021.readd.base && m1021.readd.ml !== m1021['2,1'].ml && m1021.readd.main === m1021.readd.cbase && m1021.readd.worker === m1021.readd.cbase && m1021.readd.cbase !== m1021['2,1'].main, JSON.stringify(m1021.readd));
        check('[main] maplibre-compat: setStyle that replaces a source with one of the same id drops its setSourceTileLodParams values, as in MapLibre GL JS (#1059)',
            m1021.restyle.ml === m1021.readd.base && m1021.restyle.main === m1021.readd.cbase && m1021.restyle.worker === m1021.readd.cbase, JSON.stringify(m1021.restyle));
        // #1242: zoomIn and zoomOut take 500 ms and resetNorth and resetNorthPitch 1000 ms by default, as in MapLibre GL JS (served at /ml/).
        const m1242 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const time = async f => { const t = performance.now(); const end = new Promise(r => m.once('moveend', r)); f(); await end; return performance.now() - t; };
                const out = [await time(() => m.zoomIn()), await time(() => m.zoomOut())];
                m.jumpTo({bearing: 40}); out.push(await time(() => m.resetNorth()));
                m.jumpTo({bearing: 40, pitch: 30}); out.push(await time(() => m.resetNorthPitch()));
                m.remove(); el.remove();
                return out.map(Math.round);
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        // The times are at least the duration (the old defaults were 300 and 500 ms) and less than twice it, for a loaded machine.
        check('[main] maplibre-compat: zoomIn and zoomOut take 500 ms and resetNorth and resetNorthPitch 1000 ms by default, as in MapLibre GL JS (#1242)',
            [m1242.ml, m1242.compat].every(t => [500, 500, 1000, 1000].every((d, i) => t[i] >= d - 20 && t[i] < 2 * d)), JSON.stringify(m1242));
        // #3141: while setNow freezes the time, an easeTo and a paint transition are drawn at that time in each frame, as in
        // MapLibre GL JS (served at /ml/): nothing moves while the time stands, and each later time draws its part of both.
        const m3141 = {};
        for (const lib of ['ml', 'main', 'worker']) {
            const red = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return c.getImageData(0, 0, 1, 1).data[0]; }, (await page.screenshot({clip: {x: 50, y: 40, width: 1, height: 1}})).toString('base64'));
            // (A step sets the time, waits 400 ms of the browser and reads the longitude of the center and the red of the map.)
            const step = async ms => {
                await page.evaluate(async ms => { if (ms !== null) window.m3141lib.setNow(window.m3141t + ms); window.m3141.triggerRepaint(); await new Promise(r => setTimeout(r, 400)); }, ms);
                return [await page.evaluate(() => +window.m3141.getCenter().lng.toFixed(2)), await red()];
            };
            const out = m3141[lib] = {};
            try {
                await page.evaluate(async lib => {
                    const mod = window.m3141lib = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px;z-index:99999'}));
                    const m = window.m3141 = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 1,
                        style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000', 'background-color-transition': {duration: 1000, delay: 0}}}]}});
                    // (MapLibre GL JS can fire the first `idle` in the frame of `load`: the listener is added at once.)
                    if (!await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); })) throw new Error('no first idle within 20 s');
                    mod.setNow(window.m3141t = performance.now());
                    m.easeTo({center: [40, 0], duration: 2000});
                    m.setPaintProperty('bg', 'background-color', '#f00');
                }, lib);
                out.frozen = await step(null);
                out.half = await step(500);
                out.still = await step(null);
                out.end = await step(2000);
            } catch (e) { out.error = String(e); }
            await page.evaluate(() => { window.m3141lib?.restoreNow(); const m = window.m3141; if (m) { const el = m.getContainer(); m.remove(); el.remove(); } window.m3141 = undefined; }).catch(() => {});
        }
        const near3141 = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) < 0.3 && Math.abs(a[1] - b[1]) <= 8;
        check('[main] maplibre-compat: while setNow freezes the time, easeTo and a paint transition are drawn at that time in each frame, as in MapLibre GL JS, on both renderers (#3141)',
            ['ml', 'main', 'worker'].every(k => { const r = m3141[k]; return r.frozen?.[0] === 0 && r.frozen[1] === 0 && r.half[0] > 1 && r.half[0] < 39 && r.half[1] > 60 && r.half[1] < 200 && near3141(r.still, r.half) && r.end?.[0] === 40 && r.end[1] === 255; })
            && near3141(m3141.main.half, m3141.ml.half) && near3141(m3141.worker.half, m3141.ml.half), JSON.stringify(m3141));
        // #4523: the times that cross between the page and the worker are ms since 1970 by `Date.now()`, which a step of the
        // system clock moves on both threads together. `performance.timeOrigin` of each thread is fixed when it starts, so a step
        // between the start of the page and the start of the worker shifts the two by the step. The test makes the step of +800 ms:
        // `Date.now()` is 800 ms ahead on the page and in the worker, and the `timeOrigin` of the worker is 800 ms ahead of the page's.
        // A live point with `extrapolate` is drawn at its true position (the error was 4 m at 5 m/s), and an easeTo of 2000 ms that
        // started 100 ms ago and is frozen at 500 ms by `setNow` is drawn at that time (it stayed at its start).
        if (await workerRenders(page)) {
            // (A page of its own, so that the workers of the step do not stay in the pool of the page of the other checks.)
            const stepPage = await browser.newPage();
            await stepPage.goto(page.url());
            const steps4523 = await stepPage.evaluate(async () => {
                const res = {}, dateNow = Date.now, RealWorker = Worker, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                Date.now = () => dateNow.call(Date) + 800;
                // (Each worker of the page starts with the clock stepped.)
                window.Worker = class extends RealWorker {
                    constructor(url, options) {
                        const code = `const d = Date.now.bind(Date); Date.now = () => d() + 800; const o = performance.timeOrigin; Object.defineProperty(performance, 'timeOrigin', {get: () => o + 800}); importScripts(${JSON.stringify(new URL(url, location.href).href)});`;
                        super(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})), options);
                        // (The worker handles each command 300 ms after the call, in order, as a busy worker does: an ease still starts at the call, #4765. A message with a canvas or a port goes at once.)
                        const post = this.postMessage;
                        this.postMessage = function (m, t) { if (m?.type && !m.role && !t?.length) setTimeout(() => post.call(this, m, t), 300); else post.call(this, m, t); };
                    }
                };
                try {
                    const lib = await import('/dist/map-jr-gl.js'), LNG = 10, LAT = 40, SPEED = 5, M = 40075016.686 / 360;
                    let T0 = 0;
                    const truth = now => LAT + SPEED * (now - T0) / 1000 / M;
                    const located = () => ({type: 'Feature', id: 'car', properties: {speed: SPEED, heading: 0}, geometry: {type: 'Point', coordinates: [LNG, truth(performance.now())]}});
                    const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer: 'worker', attribution: false, initialView: {center: [LNG, LAT], zoom: 18},
                        sources: {car: {type: 'geojson', live: {glide: 1000, extrapolate: 3000}}}, layers: [{id: 'car', type: 'circle', source: 'car'}], data: {car: {type: 'FeatureCollection', features: []}}, follow: {source: 'car', id: 'car'}});
                    await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('no idle within 20 s')), 20000), off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); off(); resolve(); } }); if (host.state.get().idle) { clearTimeout(t); resolve(); } });
                    T0 = performance.now();
                    host.patch({data: {car: located()}});
                    const timer = setInterval(() => host.patch({data: {car: located()}}), 1000), errors = [];
                    // (The error is against the true position at the time of the frame of the report (`cameraAt`), as in the checks of
                    // #4492 in test/host.mjs: a loaded page reads the report up to 1.6 s after its frame, which is 8 m at 5 m/s; #4600.)
                    const off = host.state.subscribe(s => s.view.center, c => { const at = host._map.cameraAt - Date.now() + performance.now(); if (at - T0 > 1500) errors.push(Math.abs(c[1] - truth(at)) * M); });
                    await new Promise(r => setTimeout(r, 3500));
                    // (A loaded runner draws a few frames in 2 s, so the check waits for 20 reports, at most 15 s more: #4718.)
                    for (const end = performance.now() + 15000; errors.length < 20 && performance.now() < end;) await new Promise(r => setTimeout(r, 100));
                    clearInterval(timer); off(); host.destroy();
                    res.frames = errors.length; res.most = +Math.max(...errors).toFixed(2);
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const m = new mod.Map({container: el, renderer: 'worker', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                    if (!await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); })) throw new Error('no first idle within 20 s');
                    m.easeTo({center: [40, 0], duration: 2000});
                    await new Promise(r => setTimeout(r, 100));
                    mod.setNow(performance.now() + 400);
                    m.triggerRepaint();
                    await new Promise(r => setTimeout(r, 600));
                    res.lng = +m.getCenter().lng.toFixed(2); res.renderer = m.renderer;
                    mod.restoreNow(); m.remove();
                } catch (e) { res.error = String(e); } finally { Date.now = dateNow; window.Worker = RealWorker; el.remove(); }
                return res;
            });
            await stepPage.close();
            // (An easeTo of 2000 ms is at 16.4° after 500 ms with the default easing, and at 0° when the time is 800 ms early.)
            check('[main] maplibre-compat: a live point with extrapolate and a frozen setNow time are drawn at their time when the clock of the system steps 800 ms between the page and the worker (#4523)',
                steps4523.renderer === 'worker' && steps4523.frames >= 20 && steps4523.most < 2 && steps4523.lng > 8 && steps4523.lng < 30, JSON.stringify(steps4523));
        } else skip('[main] maplibre-compat: a live point with extrapolate and a frozen setNow time are drawn at their time when the clock of the system steps 800 ms between the page and the worker (#4523)', noWorkerRender);
        // #4512: a camera that follows a live point and the point itself are placed at one time in each frame. The frame
        // callback of the engine here runs 40 ms after the time that the browser gives it, as it does behind a slow callback
        // of the page in the same frame: each `requestAnimationFrame` of the page and of the workers waits 40 ms before it
        // calls its callback. The point drives north at about 800 px/s, so a camera at the time of the browser and a point at
        // the time of the drawing put the dot 30 px or more off the center. The dot is read in three images of `toBlob`, and the
        // center moves between the first two (the point still moves there).
        const follow4512 = {};
        for (const renderer of ['main', 'worker']) {
            if (renderer === 'worker' && !await workerRenders(page)) { follow4512.worker = noWorkerRender; continue; }
            const p = await browser.newPage();
            await p.goto(page.url());
            follow4512[renderer] = await p.evaluate(async renderer => {
                const res = {}, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const slow = 'const r = self.requestAnimationFrame; if (r) self.requestAnimationFrame = cb => r.call(self, t => { const end = performance.now() + 40; while (performance.now() < end); cb(t); });';
                new Function(slow)();
                const RealWorker = Worker;
                window.Worker = class extends RealWorker {
                    constructor(url, options) { super(URL.createObjectURL(new Blob([`${slow} importScripts(${JSON.stringify(new URL(url, location.href).href)});`], {type: 'text/javascript'})), options); }
                };
                try {
                    const lib = await import('/dist/map-jr-gl.js');
                    const pt = lat => ({type: 'Feature', id: 'car', properties: {}, geometry: {type: 'Point', coordinates: [10, lat]}});
                    const host = lib.createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}, renderer, attribution: false, initialView: {center: [10, 40], zoom: 18},
                        sources: {car: {type: 'geojson', live: {glide: 3000}}}, layers: [{id: 'car', type: 'circle', source: 'car', paint: {'circle-radius': 8, 'circle-color': '#0c0'}}], data: {car: pt(40)}, follow: {source: 'car', id: 'car'}});
                    await new Promise((resolve, reject) => { const t = setTimeout(() => reject(new Error('no idle within 20 s')), 20000), off = host.state.subscribe(s => s.idle, v => { if (v) { clearTimeout(t); off(); resolve(); } }); if (host.state.get().idle) { clearTimeout(t); resolve(); } });
                    const T0 = performance.now(), reports = [{at: 0, lat: host.state.get().view.center[1]}];
                    // (Each report is placed at the time of its frame (`cameraAt`), as in the checks of #4523. A timer can read the same late report twice when the page is busy, #4707.)
                    const off = host.state.subscribe(s => s.view.center, c => reports.push({at: host._map.cameraAt - Date.now() + performance.now() - T0, lat: c[1]}));
                    host.patch({data: {car: pt(40.01)}});
                    res.offsets = [];
                    for (const wait of [500, 300, 300]) {
                        await new Promise(r => setTimeout(r, wait));
                        const b = await createImageBitmap(await host.toBlob()), c = Object.assign(document.createElement('canvas'), {width: b.width, height: b.height}).getContext('2d');
                        c.drawImage(b, 0, 0);
                        const d = c.getImageData(0, 0, b.width, b.height).data;
                        let n = 0, sx = 0, sy = 0;
                        for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 120 && d[i] < 100) { n++; sx += i / 4 % b.width; sy += Math.floor(i / 4 / b.width); }
                        res.offsets.push(n ? +Math.hypot(sx / n + 0.5 - b.width / 2, sy / n + 0.5 - b.height / 2).toFixed(1) : null);
                    }
                    await new Promise(r => setTimeout(r, 2000));
                    off();
                    // (The latitude of the last report of a frame at or before 500, 1200 and 1900 ms after the patch.)
                    res.lats = [500, 1200, 1900].map(t => { const r = reports.filter(r => r.at <= t).pop(); return r ? +r.lat.toFixed(5) : null; });
                    res.renderer = host.state.get().renderer;
                    host.destroy();
                } catch (e) { res.error = String(e); } finally { window.Worker = RealWorker; el.remove(); }
                return res;
            }, renderer);
            await p.close();
        }
        // (The images are in device pixels; the page of the demo has a device pixel ratio of 1.)
        check('[main] a camera that follows a live point and the point are placed at one time in each frame: the dot is within 2 px of the center when the frame runs 40 ms after its time, on both renderers (#4512)',
            ['main', 'worker'].every(k => follow4512[k] === noWorkerRender || follow4512[k]?.renderer === k && follow4512[k].offsets.length === 3 && follow4512[k].offsets.every(o => o !== null && o <= 2) && follow4512[k].lats[0] !== null && follow4512[k].lats[1] > follow4512[k].lats[0]), JSON.stringify(follow4512));
        // #3513: the fade-in of raster tiles (`raster-fade-duration`) runs on the time of setNow. A red tile that arrives while
        // the time is frozen shows at once and stays, as in MapLibre GL JS (served at /ml/): its fade of 0 at the frozen time
        // ends there. A tile that fades in when setNow freezes the time keeps its opacity until the time moves, and then
        // fades by the step of the time. (The second part runs in this library only. A layer added with addLayer fades only
        // after setPaintProperty gives its source a new raster-fade-duration, as in MapLibre GL JS: see #3535.) The map and the tile of zoom 0 are black, the tiles of zoom 1 red, and the
        // red of the middle of the map at zoom 1 is read. (Each read waits for what it needs, and not a fixed time, because a
        // tile or a frame can take longer than 400 ms on a loaded machine: `seen` is the first red that shows, which is all of it
        // for a tile that does not fade; #5243.)
        await page.route(/\/t3513\//, route => route.fulfill({contentType: 'image/png', body: solidPNG(256, /\/t3513\/0\//.test(route.request().url()) ? [0, 0, 0] : [255, 0, 0])}));
        const m3513 = {};
        for (const [lib, part] of [['ml', 'new'], ['main', 'new'], ['worker', 'new'], ['main', 'fading'], ['worker', 'fading']]) {
            const red = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return c.getImageData(0, 0, 1, 1).data[0]; }, (await page.screenshot({clip: {x: 50, y: 40, width: 1, height: 1}})).toString('base64'));
            // (A step sets the time, waits 400 ms of the browser and reads the red of the map.)
            const step = async ms => { await page.evaluate(async ms => { if (ms !== null) window.m3513lib.setNow(window.m3513t + ms); window.m3513.triggerRepaint(); await new Promise(r => setTimeout(r, 400)); }, ms); return red(); };
            const out = m3513[lib + ' ' + part] = {};
            const seen = async () => { for (const end = Date.now() + 30000; (out.seen = await red()) <= 20 && Date.now() < end;) await page.waitForTimeout(25); };
            try {
                await page.evaluate(async ([lib, part]) => {
                    const mod = window.m3513lib = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    // (The container is black: in Firefox the canvas of the worker renderer can show after `idle`, and until then the
                    // light demo map behind it was taken for the tile (a first red of 249 or 251 in each failure on CI); #4987.)
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px;z-index:99999;background:#000'}));
                    const m = window.m3513 = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 1,
                        style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}]}});
                    if (!await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); })) throw new Error('no first idle within 20 s');
                    if (part === 'new') mod.setNow(window.m3513t = performance.now());
                    m.addSource('r', {type: 'raster', tiles: [location.origin + `/t3513/{z}/{x}/{y}.png?${lib}-${part}`], tileSize: 256});
                    m.addLayer({id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': part === 'new' ? 1000 : 9999}});
                    if (part === 'fading') m.setPaintProperty('r', 'raster-fade-duration', 10000);
                }, [lib, part]);
                if (part === 'fading') {
                    // (The time is frozen once the tile has begun to show: over 10 s, it is far from the end.)
                    await seen();
                    await page.evaluate(() => window.m3513lib.setNow(window.m3513t = performance.now()));
                } else await seen();
                // (A frame from before the time was frozen can still arrive: the read is right when the next one is the same. A
                // fade that goes on has no two equal reads before its end.)
                out.frozen = await step(null);
                for (let i = 0; i < 25 && Math.abs((out.still = await step(null)) - out.frozen) > 2; i++) out.frozen = out.still;
                out.later = await step(500);
                for (let i = 0; i < 25 && part === 'fading' && out.later <= out.still + 5; i++) out.later = await step(null);
                out.stillLater = await step(null);
            } catch (e) { out.error = String(e); }
            await page.evaluate(() => { window.m3513lib?.restoreNow(); const m = window.m3513; if (m) { const el = m.getContainer(); m.remove(); el.remove(); } window.m3513 = undefined; }).catch(() => {});
        }
        check('[main] maplibre-compat: while setNow freezes the time, a raster tile that arrives shows at once as in MapLibre GL JS, and a tile that fades in keeps its opacity until the time moves, on both renderers (#3513)',
            ['ml new', 'main new', 'worker new'].every(k => { const r = m3513[k]; return [r.seen, r.frozen, r.still, r.later, r.stillLater].every(v => v === 255); })
            && ['main fading', 'worker fading'].every(k => { const r = m3513[k]; return r.frozen > 10 && r.frozen < 245 && Math.abs(r.still - r.frozen) <= 2 && r.later > r.still + 5 && Math.abs(r.stillLater - r.later) <= 2; }), JSON.stringify(m3513));
        // #3535: as in MapLibre GL JS 6.20, the fade of raster tiles belongs to the source. A source that addSource adds has
        // none, so the tiles of a layer that addLayer adds show at once: the first tiles, and the tiles of the next zoom
        // level after a jump. setPaintProperty with a new raster-fade-duration gives the source that fade. The tiles of
        // zoom 2 (the first tiles) are red, deeper tiles green, and the tiles above them black, so that a tile does not fade in
        // over a parent of its own color. In MapLibre GL JS and the main renderer, the middle of the
        // map is read with readPixels in each `render` event, where the frame is still in the drawing buffer, and a frame
        // whose red or green is between 10 and 245 is a frame of a fade. (drawImage of the canvas there does not give the
        // frame of a fade over nothing.) The worker renderer has no drawing buffer on the page, so its frames from the
        // change to `idle` are counted: a few without a fade, one for each step of a fade of 3 s.
        await page.route(/\/t3535\//, route => route.fulfill({contentType: 'image/png', body: solidPNG(256, [[0, 0, 0], [0, 0, 0], [255, 0, 0]][+route.request().url().split('/t3535/')[1].split('/')[0]] ?? [0, 255, 0])}));
        const m3535 = {};
        // (The six runs are independent, each with a map of its own, and they run at the same time.)
        await Promise.all(['ml', 'main', 'worker'].flatMap(lib => ['added', 'set'].map(async part => {
            m3535[lib + ' ' + part] = await page.evaluate(async ([lib, part]) => {
                const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, attributionControl: false, center: [0, 0], zoom: 1,
                    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}]}});
                const idle = () => new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 15000); });
                let fading = 0, drawn = 0, frames = 0;
                m.on('render', () => {
                    frames++;
                    if (lib === 'worker') return;
                    const c = m.getCanvas(), gl = c.getContext('webgl2') || c.getContext('webgl'), p = new Uint8Array(4);
                    gl.readPixels(c.width >> 1, c.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
                    const [r, g] = p;
                    if (r > 10 || g > 10) drawn++;
                    if ((r > 10 && r < 245) || (g > 10 && g < 245)) fading++;
                });
                const out = {loaded: await idle()};
                const phase = async (name, act) => { fading = drawn = frames = 0; const done = idle(); act(); out[name + 'Idle'] = await done; out[name] = fading; out[name + 'Drawn'] = drawn; out[name + 'Frames'] = frames; };
                await phase('first', () => {
                    m.addSource('r', {type: 'raster', tiles: [location.origin + `/t3535/{z}/{x}/{y}.png?${lib}-${part}`], tileSize: 256});
                    m.addLayer({id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': part === 'set' ? 2999 : 3000}});
                    if (part === 'set') m.setPaintProperty('r', 'raster-fade-duration', 3000);
                });
                await phase('zoom', () => m.jumpTo({zoom: 2}));
                m.remove(); el.remove();
                return out;
            }, [lib, part]).catch(e => ({error: String(e)}));
        })));
        check('[main] maplibre-compat: the tiles of a raster layer added with addLayer show at once, also after a zoom, and fade after setPaintProperty of raster-fade-duration, as in MapLibre GL JS, on both renderers (#3535)',
            Object.values(m3535).every(r => r.loaded && r.firstIdle && r.zoomIdle)
            && ['ml', 'main'].every(lib => [m3535[lib + ' added'], m3535[lib + ' set']].every(r => r.firstDrawn > 0 && r.zoomDrawn > 0) && m3535[lib + ' added'].first === 0 && m3535[lib + ' added'].zoom === 0 && m3535[lib + ' set'].first >= 5 && m3535[lib + ' set'].zoom >= 5)
            && m3535['worker added'].firstFrames <= 15 && m3535['worker added'].zoomFrames <= 15 && m3535['worker set'].firstFrames >= 25 && m3535['worker set'].zoomFrames >= 25, JSON.stringify(m3535));
        // #1724: the option bearingSnap sets the threshold of snapToNorth and of the end of a rotate drag and a pan, as in MapLibre GL JS (served at /ml/).
        const m1724 = {};
        for (const lib of ['ml', 'compat']) for (const snapAt of [0, 20]) {
            await page.evaluate(async ([lib, snapAt]) => {
                const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = window.m1724 = new mod.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: 15, bearingSnap: snapAt});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                await new Promise(r => { m.once('moveend', r); m.snapToNorth({duration: 0}); setTimeout(r, 300); });
                window.m1724out = [+m.getBearing().toFixed(1)];
                m.jumpTo({bearing: 0});
            }, [lib, snapAt]);
            // A slow rotate drag of a few degrees, released without inertia.
            await page.mouse.move(200, 150); await page.mouse.down({button: 'right'});
            for (let i = 1; i <= 10; i++) { await page.mouse.move(200 + i * 1.5, 150); await page.waitForTimeout(40); }
            await page.waitForTimeout(300); await page.mouse.up({button: 'right'});
            await page.evaluate(async () => { await new Promise(r => setTimeout(r, 1500)); window.m1724out.push(+window.m1724.getBearing().toFixed(1)); window.m1724.jumpTo({bearing: 3}); });
            // A slow pan with the left button at bearing 3, released without inertia.
            await page.mouse.move(200, 150); await page.mouse.down();
            for (let i = 1; i <= 10; i++) { await page.mouse.move(200 + i * 5, 150 + i * 3); await page.waitForTimeout(40); }
            await page.waitForTimeout(300); await page.mouse.up();
            m1724[lib + snapAt] = await page.evaluate(async () => {
                const m = window.m1724;
                await new Promise(r => setTimeout(r, 1500));
                const out = [...window.m1724out, +m.getBearing().toFixed(1)];
                const el = m.getContainer(); m.remove(); el.remove();
                return out;
            });
        }
        // [bearing after snapToNorth from 15, after the rotate drag, after the pan from bearing 3]: 0 keeps all three; 20 turns all north.
        check('[main] maplibre-compat: the option bearingSnap sets the threshold of snapToNorth and of the end of a rotate drag and a pan, as in MapLibre GL JS (#1724)',
            ['ml', 'compat'].every(l => m1724[l + 0][0] === 15 && m1724[l + 0][1] !== 0 && m1724[l + 0][2] === 3 && m1724[l + 20].every(b => b === 0))
            && Math.abs(m1724.ml0[1]) < 20 && Math.abs(m1724.compat0[1]) < 20, JSON.stringify(m1724));
        // #1873: a rotate drag with the right button that pauses for 16 to 50 ms with the button down fires one
        // `rotateend` and one `moveend`, at the release, as in MapLibre GL JS (served at /ml/).
        const m1873 = {};
        for (const [lib, renderer] of [['ml', 'main'], ['compat', 'main'], ['compat', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = window.m1873 = new mod.Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: 40});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                await new Promise(r => setTimeout(r, 300));
                window.m1873n = {rotateend: 0, moveend: 0};
                for (const t of ['rotateend', 'moveend']) m.on(t, () => { window.m1873n[t]++; });
            }, [lib, renderer]);
            await page.mouse.move(200, 150); await page.mouse.down({button: 'right'});
            for (let i = 1; i <= 12; i++) { await page.mouse.move(200 + i * 4, 150); await page.waitForTimeout([16, 30, 50][i % 3]); }
            await page.waitForTimeout(300); await page.mouse.up({button: 'right'});
            m1873[lib + '-' + renderer] = await page.evaluate(async () => {
                const m = window.m1873;
                await new Promise(r => setTimeout(r, 1500));
                const out = {...window.m1873n, bearing: +m.getBearing().toFixed(1)};
                const el = m.getContainer(); m.remove(); el.remove();
                return out;
            });
        }
        check('[main] maplibre-compat: a rotate drag with short pauses fires one rotateend and one moveend, as in MapLibre GL JS (#1873)',
            Object.values(m1873).every(r => r.rotateend === 1 && r.moveend === 1 && r.bearing !== 40), JSON.stringify(m1873));
        // #1834: a fast pan released with inertia at bearing 3 turns north during the inertia, in one movement (one
        // `moveend`), as in MapLibre GL JS (served at /ml/), and not in a second movement after it.
        const m1834 = {};
        // A throw that a loaded machine releases too late for inertia (the map does not move after `dragend`) is thrown
        // again, up to three times.
        for (const lib of ['ml', 'compat']) for (let i = 0; i < 3 && !(m1834[lib]?.glide > 0.05); i++) {
            await page.evaluate(async lib => {
                const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = window.m1834 = new mod.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: 3});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                window.m1834ends = [];
                m.on('dragend', () => { window.m1834drag = m.getCenter().lng; });
                m.on('moveend', () => window.m1834ends.push(+m.getBearing().toFixed(1)));
            }, lib);
            m1834[lib] = await page.evaluate(async () => {
                // (The page sends the moves, one in each frame: those of Playwright came too far apart on the macOS runner, and three
                // throws in a row had no inertia, with either library.)
                const m = window.m1834, send = (type, x, buttons) => { const o = {bubbles: true, cancelable: true, clientX: x, clientY: 150, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window}; for (const e of [new PointerEvent('pointer' + type, o), new MouseEvent('mouse' + type, o)]) m.getCanvas().dispatchEvent(e); };
                send('down', 100, 1);
                for (let i = 1; i <= 8; i++) { send('move', 100 + i * 25, 1); await new Promise(requestAnimationFrame); }
                send('up', 300, 0);
                await new Promise(r => setTimeout(r, 2500));
                const out = {ends: window.m1834ends, bearing: +m.getBearing().toFixed(1), glide: +(window.m1834drag - m.getCenter().lng).toFixed(2)};
                const el = m.getContainer(); m.remove(); el.remove();
                return out;
            });
        }
        // Both throws glide past the end of the drag and end at bearing 0 with one `moveend`.
        check('[main] maplibre-compat: the inertia of a pan that ends within bearingSnap of north turns north in one movement, as in MapLibre GL JS (#1834)',
            ['ml', 'compat'].every(l => m1834[l].glide > 0.05 && m1834[l].ends.length === 1 && m1834[l].ends[0] === 0 && m1834[l].bearing === 0), JSON.stringify(m1834));
        // #1834: a rotate drag from bearing -30 that turns by 8 degrees at about 100 degrees per second (-22 at the release,
        // outside bearingSnap) and turns on with the friction of MapLibre GL JS 6.21 (#3650) by about 20 degrees toward -2 ends at bearing 0 in one movement (one `moveend`), as MapLibre GL JS sets the
        // bearing of its inertia to 0 (`HandlerManager._onMoveEnd`). The events are synthetic and 10 ms apart in one
        // task, because the moves of Playwright on a loaded machine come hundreds of ms apart and give no inertia here or
        // in MapLibre GL JS (which also needs frames between the moves, so it is not compared here). A throw that was too slow
        // to turn the map to within bearingSnap (7 degrees) of north (the map stays at -22 or ends outside bearingSnap, as -7.8 did on
        // a loaded machine, #4415) is thrown again, up to five times: the map snaps only inside bearingSnap, so such a throw does not test the snap.
        let m1834r;
        for (let i = 0; i < 5 && !(m1834r && Math.abs(m1834r.bearing + 22) > 0.5 && Math.abs(m1834r.ends[0]) < 7); i++) m1834r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:500px;z-index:99'}));
            const m = new mod.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: -30});
            await new Promise(r => m.loaded() ? r() : m.once('load', r));
            const ends = [];
            m.on('moveend', () => ends.push(+m.getBearing().toFixed(1)));
            const canvas = m.getCanvas();
            const fire = (type, x, buttons) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: 250, button: 2, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true};
                canvas.dispatchEvent(new PointerEvent('pointer' + type, o)); canvas.dispatchEvent(new MouseEvent('mouse' + type, o));
            };
            fire('down', 250, 2);
            for (let k = 1; k <= 8; k++) { const t0 = performance.now(); while (performance.now() - t0 < 10); fire('move', 250 + k * 1.25, 2); }
            fire('up', 260, 0);
            await new Promise(r => setTimeout(r, 2500));
            const out = {ends, bearing: +m.getBearing().toFixed(1)};
            m.remove(); el.remove();
            return out;
        });
        check('[main] maplibre-compat: the inertia of a rotate drag that ends within bearingSnap of north turns north in one movement, as in MapLibre GL JS (#1834)',
            m1834r.ends.length === 1 && m1834r.ends[0] === 0 && m1834r.bearing === 0, JSON.stringify(m1834r));
        // #2715: with `rollEnabled`, a drag with Ctrl and the right button rolls the map by 0.3 degrees for each pixel sideways
        // (positive below the center, negative above it), as in MapLibre GL JS, and it leaves the bearing alone. Without the
        // option the drag only tilts the map: it leaves the bearing and the roll at 0 (#3882).
        const m2715 = {};
        // (The four runs are independent, each with a map of its own, and they run at the same time.)
        await Promise.all(['main', 'worker'].flatMap(renderer => [true, false].map(async rollEnabled => m2715[`${renderer} ${rollEnabled}`] = await page.evaluate(async ([renderer, rollEnabled]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:500px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, rollEnabled, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
            await new Promise(r => m.loaded() ? r() : m.once('load', r));
            await new Promise(r => setTimeout(r, 300));
            const canvas = m.getCanvas(), wait = ms => new Promise(r => setTimeout(r, ms));
            const fire = (type, x, y, buttons) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2, buttons, ctrlKey: true, pointerId: 1, pointerType: 'mouse', isPrimary: true};
                canvas.dispatchEvent(new PointerEvent('pointer' + type, o)); canvas.dispatchEvent(new MouseEvent('mouse' + type, o));
            };
            const drag = async y => {
                fire('down', 100, y, 2);
                for (let k = 1; k <= 8; k++) { await wait(30); fire('move', 100 + k * 5, y - k * 2, 2); }
                await wait(300); fire('up', 140, y - 16, 0);
                await wait(800);
                return [+m.getRoll().toFixed(1), +m.getBearing().toFixed(1), +m.getPitch().toFixed(1)];
            };
            const below = await drag(400); m.jumpTo({roll: 0, bearing: 0, pitch: 0}); await wait(300);
            const above = await drag(100);
            m.remove(); el.remove();
            return {below, above};
        }, [renderer, rollEnabled]))));
        check('[main] maplibre-compat: rollEnabled rolls the map with a drag with Ctrl and the right button, 0.3 degrees for each pixel, and without it the drag only tilts the map, as MapLibre GL JS does (#2715, #3882)',
            ['main', 'worker'].every(r => { const on = m2715[`${r} true`], off = m2715[`${r} false`]; return Math.abs(on.below[0] - 12) < 0.5 && on.below[1] === 0 && Math.abs(on.above[0] + 12) < 0.5 && on.above[1] === 0 && on.below[2] > 0 && off.below[0] === 0 && off.below[1] === 0 && off.below[2] > 0 && off.above[1] === 0 && off.above[2] > 0; }), JSON.stringify(m2715));
        // #1954: a rotate drag from bearing -24 to about -3 whose moves and release come in one task (no frame between
        // them, so no `move` while the button is down) and that pauses 200 ms before the release (no inertia) turns
        // north after its `moveend`, as MapLibre GL JS does after every gesture (`HandlerManager._onMoveEnd`). With the worker
        // renderer the camera of the moves can come after the release (#2152), and in more than one `moveend`.
        const m1954 = {};
        for (const renderer of ['main', 'worker']) m1954[renderer] = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:500px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: -24});
            await new Promise(r => m.loaded() ? r() : m.once('load', r));
            await new Promise(r => setTimeout(r, 300));
            const ends = [];
            m.on('moveend', () => ends.push(+m.getBearing().toFixed(1)));
            const canvas = m.getCanvas();
            const fire = (type, x, buttons) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: 250, button: 2, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true};
                canvas.dispatchEvent(new PointerEvent('pointer' + type, o)); canvas.dispatchEvent(new MouseEvent('mouse' + type, o));
            };
            const wait = ms => { const t0 = performance.now(); while (performance.now() - t0 < ms); };
            fire('down', 250, 2);
            for (let k = 1; k <= 8; k++) { wait(10); fire('move', 250 + k * 3.3, 2); }
            wait(200);
            fire('up', 276.4, 0);
            await new Promise(r => setTimeout(r, 2500));
            // A rotate drag that ends where it started gives no camera report, and an ease after it to -3 does not snap
            // north (#2152).
            const bearing = +m.getBearing().toFixed(1), snapEnds = [...ends];
            m.jumpTo({bearing: -24}); await new Promise(r => setTimeout(r, 300));
            fire('down', 250, 2);
            for (let k = 1; k <= 4; k++) { wait(10); fire('move', 250 + (k % 2) * 3, 2); }
            wait(200); fire('up', 250, 0);
            await new Promise(r => setTimeout(r, 1500));
            m.easeTo({bearing: -3, duration: 100});
            await new Promise(r => setTimeout(r, 1500));
            const eased = +m.getBearing().toFixed(1);
            // The same with the ease right after the lift: a call of the page ends the gesture, so its `moveend` does not
            // snap (#2246; MapLibre GL JS snaps only at the end of a gesture).
            m.jumpTo({bearing: -24}); await new Promise(r => setTimeout(r, 300));
            fire('down', 250, 2);
            for (let k = 1; k <= 4; k++) { wait(10); fire('move', 250 + (k % 2) * 3, 2); }
            wait(200); fire('up', 250, 0);
            m.easeTo({bearing: -3, duration: 100});
            await new Promise(r => setTimeout(r, 1500));
            const out = {ends: snapEnds, bearing, eased, soon: +m.getBearing().toFixed(1)};
            m.remove(); el.remove();
            return out;
        }, renderer);
        check('[main] maplibre-compat: a rotate drag whose moves come with no frame between them and that ends within bearingSnap of north turns north, as in MapLibre GL JS (#1954)',
            Object.values(m1954).every(r => r.ends.length >= 2 && Math.abs(r.ends.at(-2)) > 0.5 && Math.abs(r.ends.at(-2)) < 7 && r.ends.at(-1) === 0 && r.bearing === 0 && r.eased === -3 && r.soon === -3), JSON.stringify(m1954));
        // #2163: a rotate drag with a frame between its moves, released after a pause (no inertia), ends with the `moveend`
        // events of MapLibre GL JS: one for the drag and, when it ends within bearingSnap of north, one for the snap. With the
        // worker renderer the reports of the last turns came after the release, and each ended a move of its own.
        const m2163 = {};
        for (const [lib, renderer] of [['ml'], ['compat', 'main'], ['compat', 'worker']]) for (const [start, pause] of [[-24, 200], [-40, 200], [-24, 600]]) (m2163[[lib, renderer ?? 'own', start, pause].join('/')] = await page.evaluate(async ([lib, renderer, start, pause]) => {
            let mod;
            if (lib === 'ml') { mod = await import('/ml/maplibre-gl.mjs'); mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href); } else mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:500px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, bearing: start});
            await new Promise(r => m.loaded() ? r() : m.once('load', r));
            await new Promise(r => setTimeout(r, 300));
            let ends = 0;
            m.on('moveend', () => ends++);
            const canvas = m.getCanvas();
            const fire = (type, x, buttons) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: 250, button: 2, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true};
                canvas.dispatchEvent(new PointerEvent('pointer' + type, o)); canvas.dispatchEvent(new MouseEvent('mouse' + type, o));
            };
            let x = 250;
            fire('down', x, 2);
            for (let k = 1; k <= (start === -24 ? 8 : 10); k++) { await new Promise(requestAnimationFrame); fire('move', x += 3.3, 2); }
            await new Promise(r => setTimeout(r, pause));
            fire('up', x, 0);
            // (Wait until the snap, if any, has ended.)
            await new Promise(r => setTimeout(r, 2500));
            m.remove(); el.remove();
            return ends;
        }, [lib, renderer, start, pause]));
        check('[main] maplibre-compat: a rotate drag released after a pause fires as many moveend events as in MapLibre GL JS, with both renderers (#2163)',
            Object.entries(m2163).every(([k, n]) => n === m2163['ml/own/' + k.split('/').slice(2).join('/')] && n > 0), JSON.stringify(m2163));
        // #1245: setMinPitch throws for a value below 0 or above the largest pitch, and null restores 0, as in MapLibre GL JS (served at /ml/).
        const m1245 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const out = [];
                for (const p of [-5, 70]) { try { m.setMinPitch(p); out.push(m.getMinPitch()); } catch { out.push('threw'); } }
                m.setMinPitch(20); out.push(m.getMinPitch());
                m.setMinPitch(null); out.push(m.getMinPitch());
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: setMinPitch throws for a value out of range and null restores 0, as in MapLibre GL JS (#1245)',
            JSON.stringify(m1245.ml) === '["threw","threw",20,0]' && JSON.stringify(m1245.compat) === JSON.stringify(m1245.ml), JSON.stringify(m1245));
        // #1246: setMinZoom(null) and setMaxZoom(null) restore the defaults, as in MapLibre GL JS (served at /ml/).
        const m1246 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, minZoom: 1, maxZoom: 10});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                m.setMinZoom(null); m.setMaxZoom(null);
                const out = [m.getMinZoom(), m.getMaxZoom()];
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: setMinZoom(null) and setMaxZoom(null) restore -2 and 22, as in MapLibre GL JS (#1246)',
            JSON.stringify(m1246.ml) === '[-2,22]' && JSON.stringify(m1246.compat) === '[-2,22]', JSON.stringify(m1246));
        // #1019: zoomSnap (the option and setZoomSnap) and setEventedParent work as in MapLibre GL JS (served at /ml/).
        const m1019 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4.3, zoomSnap: 0.5, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const out = [m.getZoom(), m.getZoomSnap()];
                m.setZoom(3.2); out.push(m.getZoom());
                m.jumpTo({zoom: 3.3}); out.push(m.getZoom());
                m.easeTo({zoom: 5.74, duration: 0}); out.push(m.getZoom());
                m.zoomIn({duration: 0}); out.push(m.getZoom());
                m.setZoomSnap(0.25);
                out.push(m.cameraForBounds([[0, 0], [10, 10]]).zoom);
                m.fitBounds([[0, 0], [10, 10]], {duration: 0}); out.push(m.getZoom());
                m.setZoomSnap(0); out.push(m.getZoomSnap()); m.setZoom(3.3); out.push(m.getZoom());
                const wait = () => new Promise(r => setTimeout(r, 100));
                // (MapLibre GL JS passes the parent every event that the map listens to, and its own listeners are many. An
                // Evented parent drops the events that it has no listener for, and so does this one.)
                const parent = {got: [], listens: t => t === 'custom' || t === 'zoomend', fire(e) { if (this.listens(e.type)) this.got.push([e.type, e.a ?? null, e.extra ?? null, e.target === m]); }};
                out.push(m.listens('custom'));
                m.setEventedParent(parent, {extra: 7}); out.push(m.listens('custom'), m.listens('other'));
                m.fire('custom', {a: 1}); m.fire('other', {a: 2});
                m.setZoom(4); await wait();
                m.setEventedParent(parent, () => ({extra: 8})); m.fire('custom', {a: 3});
                m.setEventedParent(null); m.fire('custom', {a: 4}); out.push(m.listens('custom'));
                await wait();
                out.push(JSON.stringify(parent.got));
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: zoomSnap snaps the zoom of camera calls and fitBounds, and setEventedParent passes events to the parent, as in MapLibre (#1019)',
            m1019.ml.length === m1019.compat.length && m1019.ml.every((v, i) => typeof v === 'number' ? Math.abs(v - m1019.compat[i]) < 1e-9 : v === m1019.compat[i]), JSON.stringify(m1019));
        // #1040: with zoomSnap, a turn of a mouse wheel ends at the next multiple in its direction, and a trackpad does not
        // snap, as in MapLibre GL JS (served at /ml/).
        const m1040 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4.3, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                m.setZoomSnap(0.5);
                // (A deltaY that is a multiple of 4.000244140625 is a mouse wheel in both libraries, and one below 4 a trackpad.)
                const turn = async deltaY => {
                    const end = new Promise(r => m.once('moveend', r));
                    m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY, clientX: 150, clientY: 100, bubbles: true, cancelable: true}));
                    await Promise.race([end, new Promise(r => setTimeout(r, 2000))]);
                    await new Promise(r => setTimeout(r, 500));
                    return m.getZoom();
                };
                const out = [m.getZoom()];
                out.push(await turn(-4.000244140625 * 10), await turn(4.000244140625 * 25), await turn(-4.000244140625 * 100));
                m.setZoomSnap(0); out.push(await turn(-4.000244140625 * 10));
                m.setZoomSnap(0.5); out.push(await turn(-3));
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: with zoomSnap, the mouse wheel ends at a multiple of it and a trackpad does not snap, as in MapLibre (#1040)',
            m1040.ml.length === m1040.compat.length && m1040.ml.every((v, i) => Math.abs(v - m1040.compat[i]) < 1e-6) && m1040.compat.slice(1, 4).every(z => Math.abs(z * 2 - Math.round(z * 2)) < 1e-9), JSON.stringify(m1040));
        // #5194: with zoomSnapOffset, the zoom after each kind of step is that of MapLibre GL JS 6.23 (served at /ml/), for a
        // snap below and above 1. (A double tap and a pinch are touch events in MapLibre GL JS and pointer events here: a double
        // tap moves as a double click does, and the inertia of a pinch ends on a step in its direction.)
        const run5194 = async (lib, snap, offset) => {
            await page.evaluate(async ([lib, snap, offset]) => {
                if (lib === 'ml') (await import('/ml/maplibre-gl.mjs')).setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                const add = (id, top) => document.body.appendChild(Object.assign(document.createElement('div'), {id, style: `position:fixed;left:0;top:${top}px;width:300px;height:200px;z-index:99999`}));
                const options = {renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, zoomSnap: snap, zoomSnapOffset: offset, fadeDuration: 0, attributionControl: false};
                const b = new mod.Map({container: add('b5194', 200), bounds: [[0, 0], [10, 10]], ...options});
                const m = window.m5194 = new mod.Map({container: add('m5194', 0), center: [10, 45], zoom: 4.3, ...options});
                await Promise.all([b, m].map(x => new Promise(r => x.loaded?.() ? r() : x.once('load', r))));
                window.bounds5194 = b.getZoom(); b.remove(); document.getElementById('b5194').remove();
                m.addControl(new mod.NavigationControl());
            }, [lib, snap, offset]);
            const out = await page.evaluate(() => [window.m5194.getZoomSnapOffset?.(), window.m5194.getZoom(), window.bounds5194]);
            const step = async act => {
                await page.evaluate(snap => { const m = window.m5194; m.stop(); m.setZoomSnap(0); m.jumpTo({zoom: 4.3, center: [10, 45]}); m.setZoomSnap(snap); window.z5194 = undefined; }, snap);
                await act();
                await page.waitForFunction(() => {
                    const z = window.m5194.getZoom(), now = performance.now();
                    if (z !== window.z5194 || window.m5194.isMoving()) { window.z5194 = z; window.at5194 = now; }
                    return now - window.at5194 > 500;
                }, null, {polling: 50});
                return page.evaluate(() => window.m5194.getZoom());
            };
            const call = (f, arg) => () => page.evaluate(`(${f})(window.m5194, ${JSON.stringify(arg)})`);
            const key = k => async () => { await page.evaluate(() => window.m5194.getCanvas().focus()); await page.keyboard.press(k); };
            const shift = act => async () => { await page.keyboard.down('Shift'); await act(); await page.keyboard.up('Shift'); };
            const wheel = deltaY => call((m, deltaY) => m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY, clientX: 150, clientY: 100, bubbles: true, cancelable: true})), deltaY);
            const drag = async () => { await page.mouse.move(80, 60); await page.mouse.down(); await page.mouse.move(200, 140, {steps: 5}); await page.mouse.up(); };
            for (const act of [
                call(m => m.jumpTo({zoom: 3.3})), call(m => m.easeTo({zoom: 5.74, duration: 100})), call(m => m.flyTo({zoom: 5.74, duration: 100})),
                call(m => m.fitBounds([[0, 0], [10, 10]], {duration: 100})), call(m => m.zoomIn({duration: 100})), call(m => m.zoomOut({duration: 100})),
                call(() => document.querySelector('#m5194 .maplibregl-ctrl-zoom-in').click()), call(() => document.querySelector('#m5194 .maplibregl-ctrl-zoom-out').click()),
                key('Equal'), key('Minus'), () => page.mouse.dblclick(150, 100), shift(() => page.mouse.dblclick(150, 100)), shift(drag),
                wheel(-4.000244140625 * 10), wheel(4.000244140625 * 25),
            ]) out.push(await step(act));
            const touch = [];
            if (lib === 'ours') {
                // (A double tap, and a tap of two fingers.)
                const tap = ids => call((m, ids) => { for (const type of ['pointerdown', 'pointerup']) for (const id of ids) m.getCanvas().dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', clientX: 130 + id % 2 * 40, clientY: 100, bubbles: true, cancelable: true})); }, ids);
                touch.push(await step(async () => { await tap([61])(); await page.waitForTimeout(80); await tap([63])(); }), await step(tap([65, 66])));
                // (The pinch has inertia only when its moves are recent at the release, which a loaded machine can miss: it runs again.)
                for (const [from, to] of [[40, 100], [100, 40]]) {
                    let z, flung = false;
                    for (let i = 0; i < 5 && !flung; i++) z = await step(async () => {
                        flung = await page.evaluate(async ([from, to]) => {
                            const m = window.m5194, c = m.getCanvas(), easeTo = m.easeTo;
                            let flung = false;
                            m.easeTo = function (o, data) { flung ||= !!o.zoomBy; return easeTo.call(this, o, data); };
                            const send = (type, id, x) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', clientX: x, clientY: 100, bubbles: true, cancelable: true}));
                            send('pointerdown', 71, 150 - from); send('pointerdown', 72, 150 + from);
                            for (let i = 1; i <= 8; i++) { await new Promise(r => setTimeout(r, 20)); const d = from + (to - from) * i / 8; send('pointermove', 71, 150 - d); send('pointermove', 72, 150 + d); }
                            send('pointerup', 71, 150 - to); send('pointerup', 72, 150 + to);
                            await new Promise(r => setTimeout(r, 50));
                            m.easeTo = easeTo;
                            return flung;
                        }, [from, to]);
                    });
                    touch.push(z, flung);
                }
            }
            await page.evaluate(() => { window.m5194.remove(); document.getElementById('m5194').remove(); });
            return {out, touch};
        };
        const m5194 = [];
        for (const [snap, offset] of [[0.25, -0.3], [2, 0.25]]) m5194.push({snap, offset, ml: await run5194('ml', snap, offset), ours: await run5194('ours', snap, offset)});
        const on5194 = (z, snap, offset) => Math.abs((z - offset) / snap - Math.round((z - offset) / snap)) < 1e-6;
        check('[main] maplibre-compat: with zoomSnapOffset, the zoom after each kind of step is that of MapLibre GL JS, with a snap below and above 1 (#5194)',
            m5194.every(({snap, offset, ml, ours}) => {
                // (The double clicks of `ml` are its values 13 and 14: after the three of the start come 15 steps.)
                const [doubleTap, twoFingers, zoomedIn, flungIn, zoomedOut, flungOut] = ours.touch;
                return ml.out.length === ours.out.length && ml.out.every((v, i) => Math.abs(v - ours.out[i]) < 1e-6)
                    && Math.abs(doubleTap - ml.out[13]) < 1e-6 && Math.abs(twoFingers - ml.out[14]) < 1e-6
                    && flungIn && flungOut && on5194(zoomedIn, snap, offset) && on5194(zoomedOut, snap, offset) && zoomedIn > 5.6 && zoomedOut < 3;
            }), JSON.stringify(m5194));
        // #5285: with Shift, the plus and the minus key zoom two levels, as in MapLibre GL JS 6.23 (served at /ml/), also the keys of the number pad.
        const run5285 = async lib => {
            await page.evaluate(async lib => {
                if (lib === 'ml') (await import('/ml/maplibre-gl.mjs')).setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'm5285', style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
                const m = window.m5285 = new mod.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, attributionControl: false});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
            }, lib);
            const out = [];
            for (const key of ['Shift+Equal', 'Shift+Minus', 'Equal', 'Minus', 'Shift+NumpadAdd', 'Shift+NumpadSubtract']) {
                await page.evaluate(() => { const m = window.m5285; m.jumpTo({zoom: 4}); m.getCanvas().focus(); window.end5285 = new Promise(r => { m.once('moveend', () => r(true)); setTimeout(() => r(false), 3000); }); });
                await page.keyboard.press(key);
                out.push(await page.evaluate(async () => await window.end5285 && +window.m5285.getZoom().toFixed(6)));
            }
            await page.evaluate(() => { window.m5285.remove(); document.getElementById('m5285').remove(); });
            return out.join();
        };
        const m5285 = {ml: await run5285('ml'), ours: await run5285('ours')};
        check('[main] maplibre-compat: Shift with the plus and the minus key zooms two levels, as in MapLibre GL JS (#5285)', m5285.ours === '6,2,5,3,6,2' && m5285.ml === m5285.ours, JSON.stringify(m5285));
        // panBy() with a center in the air moves on the plane of the center, as in MapLibre GL JS, and not to the ground behind it (#5339).
        const panned = await page.evaluate(async () => {
            const out = {};
            for (const lib of ['ml', 'main', 'worker']) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 12, pitch: 60, attributionControl: false, centerClampedToGround: false, elevation: 3000});
                await new Promise(r => m.once('load', r));
                m.setCenterElevation(3000);
                out[lib] = [];
                for (const by of [[100, 0], [-50, 0]]) {
                    await new Promise(r => { m.once('moveend', r); m.panBy(by, {duration: 50}); });
                    out[lib].push([m.getCenter().lng, m.getCenter().lat, m.getCenterElevation()]);
                }
                m.remove(); el.remove();
            }
            return out;
        });
        for (const renderer of ['main', 'worker']) check(`[${renderer}] maplibre-compat: panBy() with a center in the air moves as in MapLibre GL JS (#5339)`,
            panned.ml[0][0] > 10.01 && panned[renderer].every((r, i) => r.every((v, j) => Math.abs(v - panned.ml[i][j]) < 1e-6)), JSON.stringify(panned));
        // On a tilted map, panBy() and the arrow keys move the center up and down as far as in MapLibre GL JS (#5321).
        const tilted = await page.evaluate(async () => {
            const out = {};
            for (const lib of ['ml', 'main', 'worker']) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [179.99, 45], zoom: 12, pitch: 60, bearing: 30, attributionControl: false});
                await new Promise(r => m.once('load', r));
                out[lib] = [];
                for (const by of [[0, -50], [40, 60], 'ArrowUp', 'ArrowDown', 'ArrowRight']) {
                    m.jumpTo({center: [179.99, 45]});
                    await new Promise(r => {
                        m.once('moveend', r);
                        if (typeof by !== 'string') m.panBy(by, {duration: 50});
                        else m.getCanvas().dispatchEvent(new KeyboardEvent('keydown', {key: by, keyCode: {ArrowUp: 38, ArrowDown: 40, ArrowRight: 39}[by], bubbles: true, cancelable: true}));
                    });
                    out[lib].push([(m.getCenter().lng + 360) % 360, m.getCenter().lat]);
                }
                m.remove(); el.remove();
            }
            return out;
        });
        for (const renderer of ['main', 'worker']) check(`[${renderer}] maplibre-compat: on a tilted map, panBy() and the arrow keys move as far as in MapLibre GL JS (#5321)`,
            tilted.ml[0][1] > 45.005 && tilted[renderer].every((r, i) => r.every((v, j) => Math.abs(v - tilted.ml[i][j]) < 1e-5)), JSON.stringify(tilted));
        // #5286: a tap and drag has the rate (128 px for a level) and the inertia of MapLibre GL JS 6.23, one `movestart` and one `moveend`,
        // and with a zoomSnap its inertia ends on a step. (Measured with real touches of Chromium, both libraries end a drag of 96 px
        // from zoom 4 within 0.02 levels of each other, and with a zoomSnap of 1 at 5, 3 (up) and 4.75 (after a stop).)
        for (const renderer of ['main', 'worker']) {
            const r = await page.evaluate(async renderer => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'}));
                const m = new Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, attributionControl: false}), log = [];
                await new Promise(r => m.once('load', r));
                for (const t of ['movestart', 'moveend']) m.on(t, () => log.push(t));
                // The inertia follows from the times of the moves, and the frames of a runner can be 3 ms or 60 ms apart. So
                // `performance.now()` of the page goes on by 16 ms in each frame of the gesture, and the zoom at the end is known.
                const now = performance.now;
                let clock;
                const frame = async () => { await new Promise(r => requestAnimationFrame(r)); clock += 16; }, out = [];
                const send = (type, y) => m.getCanvas().dispatchEvent(new PointerEvent(type, {pointerId: 81, pointerType: 'touch', clientX: 150, clientY: y, bubbles: true, cancelable: true}));
                for (const [snap, dy, stop] of [[0, 64], [0, -64], [0, 64, true], [1, 64], [1, -64], [1, 64, true]]) {
                    // (The test can miss the movement on a loaded machine: it runs again.)
                    let flung;
                    for (let i = 0; i < 6 && !flung; i++) {
                        m.setZoomSnap(0); m.jumpTo({zoom: 4, center: [10, 45]}); m.setZoomSnap(snap);
                        await new Promise(r => setTimeout(r, 400));
                        log.length = 0;
                        const easeTo = m.easeTo, end = new Promise(r => m.once('moveend', r));
                        m.easeTo = function (o, data) { flung ||= !!o.zoomBy; return easeTo.call(this, o, data); };
                        clock = performance.now(); performance.now = () => clock;
                        send('pointerdown', 150); send('pointerup', 150); send('pointerdown', 150);
                        for (let i = 1; i <= 8; i++) { await frame(); send('pointermove', 150 + dy * i / 8); }
                        if (stop) { await frame(); clock += 500; }
                        send('pointerup', 150 + dy);
                        await frame(); await frame();
                        performance.now = now;
                        await Promise.race([end, new Promise(r => setTimeout(r, 5000))]);
                        await frame(); await frame();
                        m.easeTo = easeTo;
                        if (stop) break;
                    }
                    out.push({zoom: m.getZoom(), flung: !!flung, log: log.join()});
                }
                m.remove(); el.remove();
                return out;
            }, renderer);
            const [fast, up, stop, snap, snapUp, snapStop] = r.map(x => x.zoom), near = (a, b) => Math.abs(a - b) < 1e-6;
            // (The last 48 ms zoom by 3 / 16 levels: `zoomInertia` of src/geo/geo.ts, as `HandlerInertia` of MapLibre GL JS.)
            const glide = (3 / 16 * 300 / 48) ** 2 / 12;
            check(`[${renderer}] maplibre-compat: a tap and drag ends with inertia, on a step of zoomSnap, and with one movestart and one moveend, as in MapLibre GL JS (#5286)`,
                near(fast, 4.5 + glide) && near(up, 3.5 - glide) && near(stop, 4.5) && near(snap, 5) && near(snapUp, 3) && near(snapStop, 4.5)
                && r.every((x, i) => x.flung === (i % 3 !== 2) && x.log === 'movestart,moveend'), JSON.stringify(r));
        }
        // #5321: a tap and drag zooms around the center of the map, starts up to 500 ms after the tap, and pans with `touchZoomRotate`
        // off, as in MapLibre GL JS 6.23.1 (measured there with real touches of Chromium at gaps of 136, 404 and 618 ms).
        {
            const r = await page.evaluate(async () => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'}));
                const m = new Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, attributionControl: false}), out = {};
                await new Promise(r => m.once('load', r));
                const frame = () => new Promise(r => requestAnimationFrame(r));
                const send = (type, y) => m.getCanvas().dispatchEvent(new PointerEvent(type, {pointerId: 82, pointerType: 'touch', clientX: 60, clientY: y, bubbles: true, cancelable: true}));
                for (const [name, gap, on] of [['near', 0, true], ['late', 380, true], ['tooLate', 520, true], ['off', 0, false]]) for (let i = 0; i < 6; i++) {
                    m.stop(); m.jumpTo({zoom: 4, center: [10, 45]});
                    m.touchZoomRotate[on ? 'enable' : 'disable']();
                    await new Promise(r => setTimeout(r, 600));
                    send('pointerdown', 100); send('pointerup', 100);
                    const up = performance.now();
                    while (performance.now() - up < gap) await new Promise(r => setTimeout(r, 5));
                    const waited = performance.now() - up;
                    send('pointerdown', 100);
                    for (let k = 1; k <= 8; k++) { await frame(); send('pointermove', 100 + 8 * k); }
                    await new Promise(r => setTimeout(r, 300));
                    send('pointerup', 164);
                    await new Promise(r => setTimeout(r, 300));
                    const c = m.getCenter();
                    out[name] = [m.getZoom().toFixed(2), Math.abs(c.lng - 10) < 1e-6 && Math.abs(c.lat - 45) < 1e-6 ? 'stays' : 'moved'].join();
                    if (name !== 'late' || waited < 480) break; // (a loaded machine can make the gap too long: the gesture runs again)
                }
                m.remove(); el.remove();
                return out;
            });
            check('[main] maplibre-compat: a tap and drag zooms around the center of the map, up to 500 ms after the tap, and pans with touchZoomRotate off (#5321)',
                r.near === '4.50,stays' && r.late === '4.50,stays' && r.tooLate === '4.00,moved' && r.off === '4.00,moved', JSON.stringify(r));
        }
        // #4274: a press of the mouse on the canvas during a wheel zoom leaves the zoom running to its target, with `dragPan` on and
        // off and with both renderers, as in MapLibre GL JS (served at /ml/), whose press only calls `camera.stop()`.
        // (Real input of the page: the wheel steps and the press come as the browser sends them. Each step waits until the zoom has
        // moved and then stood still, so that each step is a batch of its own and every run has the same target: steps that come
        // in one frame add up to a smaller zoom than steps in separate frames, and Chromium on macOS grouped three quick steps
        // differently from run to run; #4401. A step is 50 notches of a mouse wheel (a multiple of 4.000244140625), so that Chromium
        // and Firefox send it to the map at once and not after the wait of 40 ms for a step that could be a trackpad; WebKit rounds
        // the delta and waits. The press comes as soon as `scrollZoom.isActive()` says that the map has the third step, before its
        // zoom has gone far: a press that waited for the zoom to move came near the end of the zoom on a macOS runner.)
        const run4274 = async (lib, renderer, dragPan, click) => {
            await page.evaluate(async ([lib, renderer, dragPan]) => {
                if (lib === 'ml') (await import('/ml/maplibre-gl.mjs')).setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'm4274', style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
                const m = window.m4274 = new mod.Map({container: el, renderer, dragPan, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 2, fadeDuration: 0, attributionControl: false});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                el.addEventListener('pointerdown', () => { window.atPress4274 = m.getZoom(); }, true);
            }, [lib, renderer, dragPan]);
            const step = async press => {
                const before = await page.evaluate(() => { window.z4274 = undefined; return window.m4274.getZoom(); });
                await page.mouse.wheel(0, -4.000244140625 * 50);
                if (press) { await page.waitForFunction(() => window.m4274.scrollZoom.isActive(), null, {polling: 10}); await page.mouse.down(); await page.mouse.up(); } else await page.waitForFunction(before => window.m4274.getZoom() > before, before, {polling: 'raf'});
                await page.waitForFunction(() => {
                    const z = window.m4274.getZoom(), now = performance.now();
                    if (z !== window.z4274) { window.z4274 = z; window.zAt4274 = now; }
                    return now - window.zAt4274 > 300 && !window.m4274.scrollZoom.isActive();
                }, null, {polling: 20});
            };
            await page.mouse.move(150, 100);
            await step(false); await step(false); await step(click);
            return page.evaluate(() => { const out = {end: window.m4274.getZoom(), atPress: window.atPress4274}; delete window.atPress4274; window.m4274.remove(); document.getElementById('m4274').remove(); return out; });
        };
        // (On a loaded machine the press can come when the zoom is near its end, `atPress` less than 0.05 below it, and then the run does not
        // test the press: it runs again, up to five times. A zoom that the press stops ends at `atPress`, so it never has a run with
        // room before its end and still fails the check; #4726.)
        const pressed = async (...args) => { let out; for (let i = 0; i < 5 && (!out || !(out.atPress < out.end - 0.05)); i++) out = await run4274(...args); return out; };
        const m4274 = {ml: await run4274('ml', undefined, true, true)};
        for (const renderer of ['main', 'worker']) for (const dragPan of [true, false]) m4274[renderer + dragPan] = [await pressed('ours', renderer, dragPan, true), await run4274('ours', renderer, dragPan, false)];
        // (The press came before the zoom was near its end, `atPress` more than 0.05 below it, and the zoom ended where it ends without it.)
        check('[main] maplibre-compat: a press of the mouse during a wheel zoom leaves the zoom running to its target, with both renderers and with dragPan on and off, as in MapLibre (#4274)',
            ['main', 'worker'].every(r => [true, false].every(d => { const [press, none] = m4274[r + d]; return press.atPress < press.end - 0.05 && Math.abs(press.end - none.end) < 0.05; })) && m4274.ml.end > 2.3, JSON.stringify(m4274));
        // #1198: fitBounds and fitScreenCoordinates with `pitch` end at that pitch and fit the box as seen from above, and
        // without `pitch` keep the pitch of the map, as in MapLibre GL JS (served at /ml/).
        const m1198 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const view = () => [m.getCenter().lng, m.getCenter().lat, m.getZoom(), m.getPitch(), m.getBearing()];
                const out = [];
                m.fitBounds([[0, 40], [10, 50]], {pitch: 30, padding: 10, duration: 0}); out.push(view());
                m.fitBounds([[5, 40], [20, 45]], {duration: 0}); out.push(view());
                m.jumpTo({center: [10, 45], zoom: 4, pitch: 0});
                m.fitScreenCoordinates([50, 40], [250, 160], 20, {pitch: 40, duration: 0}); out.push(view());
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: fitBounds and fitScreenCoordinates end at the pitch of the options, or keep the pitch, as in MapLibre GL JS (#1198)',
            m1198.ml.length === 3 && m1198.ml.every((v, i) => v.every((x, j) => Math.abs(x - m1198.compat[i][j]) < 1e-4)), JSON.stringify(m1198));
        // #1235: fitBounds flies as flyTo does, with a duration from `speed`, and eases as easeTo does with `linear`, as in
        // MapLibre GL JS (served at /ml/).
        const m1235 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
                const m = new lib.Map({container: el, renderer: 'main', style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [0, 0], zoom: 5, fadeDuration: 0});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                const fit = async (bounds, o) => {
                    let low = m.getZoom();
                    const onMove = () => { low = Math.min(low, m.getZoom()); };
                    m.on('move', onMove);
                    const t0 = performance.now();
                    const end = new Promise(r => m.once('moveend', r));
                    m.fitBounds(bounds, o);
                    await end;
                    m.off('move', onMove);
                    return {ms: performance.now() - t0, low, end: [m.getCenter().lng, m.getCenter().lat, m.getZoom()]};
                };
                const out = {fly: await fit([[38, -2], [42, 2]], {speed: 4}), linear: await fit([[-2, -2], [2, 2]], {linear: true})};
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        // Each fit ends where MapLibre GL JS ends. The flight and its duration are compared with the formula of `flyTo` in
        // MapLibre GL JS (van Wijk and Nuij, with the curve 1.42 and the duration 1000 * S / speed), and not with the zoom
        // and the time that its map shows: the lowest zoom of the frames of a loaded runner was up to 0.25 levels above the
        // lowest zoom of the flight, because no frame fell at the middle (#3017). The flight reaches no zoom below the
        // lowest of the formula, dips more than one zoom level below its end, and lasts its duration (less than twice
        // that; the default speed 1.2 would take 3.3 times as long). The linear fit moves 40 degrees at one zoom, does not
        // dip, and lasts the 500 ms of easeTo.
        const flight = (() => {
            const z0 = 5, z1 = m1235.ml.fly.end[2], w0 = 400, w1 = w0 / 2 ** (z1 - z0), u1 = 40 / 360 * 512 * 2 ** z0, rho = 1.42, rho2 = rho * rho;
            const r = descent => { const b = (w1 * w1 - w0 * w0 + (descent ? -1 : 1) * rho2 * rho2 * u1 * u1) / (2 * (descent ? w1 : w0) * rho2 * u1); return Math.log(Math.sqrt(b * b + 1) - b); };
            const r0 = r(false), S = (r(true) - r0) / rho;
            return {low: z0 - Math.log2(Math.cosh(r0)), ms: 1000 * S / 4};
        })();
        const {fly, linear} = m1235.compat;
        check('[main] maplibre-compat: fitBounds flies with a duration from speed, and eases with linear, as in MapLibre GL JS (#1235)',
            ['fly', 'linear'].every(k => m1235.ml[k].end.every((x, i) => Math.abs(x - m1235.compat[k].end[i]) < 1e-4))
            && fly.low > flight.low - 0.01 && fly.low < fly.end[2] - 1 && fly.ms > flight.ms - 20 && fly.ms < flight.ms * 2
            && linear.low > linear.end[2] - 0.01 && linear.ms > 480 && linear.ms < 1000, JSON.stringify({...m1235, flight}));
        // #565: isSourceLoaded(id) answers for one source and fires `error` for an id that the style does not have, and
        // isActive() of a handler is true during its gesture, as in MapLibre GL JS (served at /ml/).
        const m565 = {};
        for (const name of ['ml', 'compat']) {
            const sources = await page.evaluate(async name => {
                const lib = await import(name === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (name === 'ml') lib.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
                const point = lng => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, 45]}});
                const style = {version: 8, sources: {a: {type: 'geojson', data: point(10)}, b: {type: 'geojson', data: point(11)}},
                    layers: [{id: 'bg', type: 'background'}, {id: 'a', type: 'circle', source: 'a'}, {id: 'b', type: 'circle', source: 'b'}]};
                const m = window.m565 = new lib.Map({container: el, renderer: 'main', style, center: [10, 45], zoom: 4, fadeDuration: 0});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: isSourceLoaded answers for one source and fires error"')), 30000); });
                const errors = [];
                m.on('error', e => errors.push(e.error));
                let missing;
                try { missing = m.isSourceLoaded('nope'); } catch { missing = 'threw'; }
                const out = [String(missing), errors.length, errors[0] instanceof Error, m.isSourceLoaded('a'), m.isSourceLoaded('b')];
                m.getSource('a').setData(point(12));
                out.push(m.isSourceLoaded('a'), m.isSourceLoaded('b'), m.getSource('a').loaded(), m.getSource('b').loaded());
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: isSourceLoaded answers for one source and fires error"')), 30000); });
                out.push(m.isSourceLoaded('a'), errors.length);
                return out.join();
            }, name);
            const active = () => page.evaluate(() => ['dragPan', 'dragRotate', 'boxZoom', 'touchZoomRotate', 'touchPitch', 'scrollZoom'].map(h => +window.m565[h].isActive()).join(''));
            const gesture = async (button, key) => {
                await page.mouse.move(150, 100);
                if (key) await page.keyboard.down(key);
                await page.mouse.down({button});
                const before = await active();
                await page.mouse.move(180, 120, {steps: 5});
                const during = await active();
                await page.mouse.up({button});
                if (key) await page.keyboard.up(key);
                const after = await active();
                await page.waitForTimeout(500);
                return [before, during, after].join('>');
            };
            // #1726: scrollZoom is active from a wheel event until 200 ms after the zoom ends; keyboard is never active, as in MapLibre GL JS.
            const handler = h => page.evaluate(h => +window.m565[h].isActive(), h);
            const wheel = async () => {
                await page.mouse.move(150, 100);
                // The page measures when the handler rests, from the wheel event. A mouse wheel eases its zoom over 200 ms, and
                // MapLibre waits 200 ms more after the ease, so about 400 ms: 200 ms after the event is too short. (Frames are
                // slow in software here, so the time of MapLibre is reported and not compared.)
                const watch = page.evaluate(() => new Promise(done => {
                    const m = window.m565, t0 = performance.now();
                    let wheel = 0, seen = false;
                    m.getCanvas().addEventListener('wheel', () => { wheel = performance.now(); }, {capture: true, once: true});
                    const poll = () => {
                        const on = m.scrollZoom.isActive(), t = performance.now();
                        seen ||= on;
                        if (!on && seen) return done(t - wheel);
                        if (t - t0 > 3000) return done('never');
                        setTimeout(poll, 10);
                    };
                    poll();
                }));
                await page.mouse.wheel(0, -100);
                const ms = await watch;
                await page.waitForTimeout(300);
                (m565.wheelMs ??= {})[name] = typeof ms === 'number' ? Math.round(ms) : ms;
                return name === 'ml' || (ms >= 300 && ms < 1500) ? 'rest' : 'wrong';
            };
            const keys = async () => {
                await page.evaluate(() => window.m565.getCanvas().focus());
                await page.keyboard.down('ArrowRight');
                const during = await handler('keyboard');
                await page.keyboard.up('ArrowRight');
                await page.waitForTimeout(500);
                return `${during}>${await handler('keyboard')}`;
            };
            m565[name] = [sources, await gesture('left'), await gesture('right'), await gesture('left', 'Shift'), await wheel(), await keys()].join(' ');
            // (Chromium has no touch input here: the two-finger gestures are checked for the compat entry alone.)
            if (name === 'compat') m565.touch = await page.evaluate(async () => {
                const m = window.m565, c = m.getCanvas(), out = [];
                const send = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true}));
                const read = () => out.push(['touchZoomRotate', 'touchPitch', 'dragPan'].map(h => +m[h].isActive()).join(''));
                send('pointerdown', 11, 100, 100); send('pointerdown', 12, 200, 100);
                for (let i = 1; i <= 3; i++) { send('pointermove', 11, 100 - i * 15, 100); send('pointermove', 12, 200 + i * 15, 100); }
                read();
                send('pointerup', 11, 55, 100); read(); send('pointerup', 12, 245, 100);
                send('pointerdown', 13, 120, 60); send('pointerdown', 14, 180, 60);
                for (let i = 1; i <= 3; i++) { send('pointermove', 13, 120, 60 + i * 10); send('pointermove', 14, 180, 60 + i * 10); }
                read();
                m.touchPitch.disable(); read(); m.touchPitch.enable();
                send('pointerup', 13, 120, 90); send('pointerup', 14, 180, 90); read();
                // #1726: a double tap makes doubleClickZoom active until the next task; a tap and a drag zooms with touchZoomRotate.
                const dbl = () => +m.doubleClickZoom.isActive();
                send('pointerdown', 15, 150, 100); send('pointerup', 15, 150, 100);
                send('pointerdown', 16, 150, 100); send('pointerup', 16, 150, 100);
                out.push(dbl());
                await new Promise(r => setTimeout(r, 50));
                out.push(dbl());
                await new Promise(r => setTimeout(r, 400));
                send('pointerdown', 17, 150, 100); send('pointerup', 17, 150, 100);
                send('pointerdown', 18, 150, 100);
                for (let i = 1; i <= 3; i++) send('pointermove', 18, 150, 100 + i * 10);
                out.push(+m.touchZoomRotate.isActive());
                send('pointerup', 18, 150, 130); out.push(+m.touchZoomRotate.isActive());
                await new Promise(r => setTimeout(r, 400));
                return out.join();
            });
            await page.evaluate(() => { const el = window.m565.getContainer(); window.m565.remove(); el.remove(); delete window.m565; });
        }
        check('[main] maplibre-compat: isSourceLoaded answers for one source and fires error for an unknown id, and isActive of dragPan, dragRotate and boxZoom is true during the gesture, scrollZoom while a wheel zooms, and keyboard never, as in MapLibre (#565, #1726)',
            m565.compat.replace('wrong', 'rest') === m565.ml && m565.compat.startsWith('undefined,1,true,true,true,false,true,false,true,true,1 100000>100000>000000 000000>010000>000000 001000>001000>000000 rest 0>0'), JSON.stringify(m565));
        check('[main] maplibre-compat: isActive of touchZoomRotate and dragPan is true during a pinch, of touchPitch during a tilt, of doubleClickZoom at a double tap and of touchZoomRotate during a tap and drag, and false after (#565, #1726)',
            m565.touch === '101,000,010,000,000,1,0,1,0', JSON.stringify(m565));
        // #606: a GeoJSON feature without an id that several tiles hold is given one time. [0, 0] is the corner of four
        // tiles at zoom 2, and each of them has the three points in its buffer. MapLibre GL JS (served at /ml/) gives the
        // points one time too. It gives the square once for each tile, and this library gives it one time.
        const m606 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const style = {version: 8, sources: {points: {type: 'geojson', data: {type: 'FeatureCollection', features: [point, point, point]}}, square: {type: 'geojson', data: square}},
                layers: [{id: 'square', type: 'fill', source: 'square'}, {id: 'points', type: 'circle', source: 'points'}]};
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style, center: [0, 0], zoom: 2});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
                const box = [[140, 90], [160, 110]], out = {};
                for (const layer of ['points', 'square']) {
                    const found = [await m.queryRenderedFeatures([150, 100], {layers: [layer]}), await m.queryRenderedFeatures(box, {layers: [layer]}), await m.queryRenderedFeatures({layers: [layer]})];
                    out[layer] = found.map(f => f.length);
                    out.keys = out.keys !== false && found.flat().every(f => !('index' in f));
                }
                // (The array is read at once. The promise is awaited so that the map is not removed while the question is open.)
                const atOnce = m.queryRenderedFeatures(box, {layers: ['points']});
                out.atOnce = [...atOnce].length;
                await atOnce;
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: queryRenderedFeatures gives a GeoJSON feature without an id one time when several tiles hold it, as MapLibre gives three points at the corner of four tiles (#606)',
            m606.ml.points.join() === '3,3,3' && m606.compat.points.join() === '3,3,3' && m606.compat.atOnce === 3 && m606.ml.atOnce === 3 && m606.compat.square.join() === '1,1,1' && m606.compat.keys, JSON.stringify(m606));
        // #659: two GeoJSON features with the same id are two results, as in MapLibre GL JS (served at /ml/). Three points
        // share the id 12, one point has no id, and a square crosses the borders of four tiles at zoom 2.
        const m659 = await page.evaluate(async () => {
            const ml = await import('/ml/maplibre-gl.mjs');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const point = (id, c) => ({type: 'Feature', ...(id === undefined ? {} : {id}), properties: {}, geometry: {type: 'Point', coordinates: c}});
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const style = {version: 8, sources: {points: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(12, [-10, 5]), point(12, [10, 5]), point(12, [10, -5]), point(undefined, [-10, -5])]}}, square: {type: 'geojson', data: square}},
                layers: [{id: 'square', type: 'fill', source: 'square'}, {id: 'points', type: 'circle', source: 'points'}]};
            const run = async lib => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new lib.Map({container: el, renderer: 'main', style, center: [0, 0], zoom: 2});
                await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
                await new Promise(r => { m.once('idle', r); setTimeout(r, 3000); });
                const at = m.project([10, 5]), out = {};
                for (const layer of ['points', 'square']) out[layer] = [(await m.queryRenderedFeatures([at.x, at.y], {layers: [layer]})).length, (await m.queryRenderedFeatures([[0, 0], [300, 200]], {layers: [layer]})).length];
                out.source = [(await m.querySourceFeatures('points')).length, (await m.querySourceFeatures('square')).length];
                m.remove(); el.remove();
                return out;
            };
            return {ml: await run(ml), compat: await run(compat)};
        });
        check('[main] maplibre-compat: queryRenderedFeatures gives each GeoJSON feature that shares an id with another, as MapLibre does (#659)',
            JSON.stringify(m659.ml.points) === JSON.stringify(m659.compat.points) && m659.compat.points.join() === '1,4' && m659.compat.square.join() === '1,1', JSON.stringify(m659));
        // #261: the eventData argument of a camera method is on the events of that move, and not on the next move.
        const tagged = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [5, 45], zoom: 4, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const seen = [];
            for (const t of ['movestart', 'move', 'moveend', 'zoomstart', 'zoomend']) m.on(t, e => seen.push(t + ':' + e.automated));
            const end = f => new Promise(r => { m.once('moveend', () => setTimeout(r, 50)); f(); });
            const out = {};
            for (const [name, f] of [
                ['fitBounds', () => m.fitBounds([[0, 40], [10, 50]], {duration: 100}, {automated: true})],
                ['flyTo', () => m.flyTo({zoom: 6, duration: 100}, {automated: true})],
                ['jumpTo', () => m.jumpTo({zoom: 3}, {automated: true})],
                ['setCenter', () => m.setCenter([1, 1], {automated: true})],
                ['plain', () => m.easeTo({zoom: 5, duration: 100})],
            ]) { seen.length = 0; await end(f); out[name] = [...seen]; }
            // A jumpTo that does not move the camera, then a drag: the drag's events have no eventData fields.
            m.jumpTo({center: m.getCenter()}, {automated: true});
            await new Promise(r => setTimeout(r, 100));
            seen.length = 0;
            const c = m.getCanvas(), at = (type, x) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: 100, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, isPrimary: true}));
            await end(() => { at('pointerdown', 150); for (let x = 160; x <= 220; x += 10) at('pointermove', x); at('pointerup', 220); });
            out.drag = [...seen];
            m.remove(); el.remove();
            return out;
        });
        const tags = list => [...new Set(list.map(s => s.split(':')[1]))].join();
        check('[main] maplibre-compat: the eventData of fitBounds, flyTo, jumpTo and setCenter is on the events of that move only, and not on a later drag (#261)',
            ['fitBounds', 'flyTo', 'jumpTo', 'setCenter'].every(k => tagged[k].includes('moveend:true') && tags(tagged[k]) === 'true')
            && tagged.fitBounds.includes('zoomend:true') && tags(tagged.plain) === 'undefined' && tagged.drag.includes('moveend:undefined') && tags(tagged.drag) === 'undefined', JSON.stringify(tagged));
    }
    {
        // #479: the inertia of a pan goes as far as in MapLibre GL JS (served at /ml/), after a fast drag and after a slow one
        // whose moves are more than 60 ms apart. (The distance is how far the map goes after `dragend`, in pixels.) With the
        // worker renderer, the camera of the page at `dragend` was a frame or two behind the drag, and the map seemed to
        // glide twice as far (#2151).
        // The distance is compared with the formula of MapLibre GL JS, and not with a map of MapLibre GL JS, whose own
        // distance went from 5 to 211 px between runs on the runners, because it depends on where the frames fall (#3018).
        // Each move is 800 px, so that the speed of the release is above the limit of 1400 px/s however the frames fall
        // (up to 170 ms between the last two samples). The glide is then 1400² / (2 * 2500 * 0.3) px (the deceleration 2500
        // px/s² and the linearity 0.3 of MapLibre GL JS). The fast drag has one move in each frame, and the slow one a move
        // each 70 ms. The release comes with the last move. Before #479 the slow one had no inertia, and before #2151 the
        // worker renderer glided from a camera a frame or two behind the drag, which adds a move of 800 px.
        const m479 = {}, glide = 1400 ** 2 / (2 * 2500 * 0.3);
        // (`span`: the time from the sample of the last move but one to the frame after the release. Samples older than 160 ms do
        // not count, as in MapLibre GL JS, so a drag with a longer span has no inertia. Such a drag is made again, up to four
        // times, and when each one is too slow the check prints SKIP. That depends on the times of the page only; #4929.)
        const span479 = {};
        for (const gap of [16, 70]) for (let k = 0; k < 4 && !(span479[gap] <= 150); k++) {
            [m479[gap], span479[gap]] = await page.evaluate(async ([renderer, gap]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const m = new mod.Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 6});
                await new Promise(r => m.loaded() ? r() : m.once('load', r));
                await new Promise(r => setTimeout(r, 300));
                let at, sample;
                m.once('dragend', () => { at = m.project([10, 45]).x; });
                const c = m.getCanvas(), send = (type, x) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: 150, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
                send('pointerdown', 20);
                for (let i = 1; i <= 8; i++) {
                    await (gap === 16 ? new Promise(r => requestAnimationFrame(r)) : new Promise(r => setTimeout(r, gap)));
                    send('pointermove', 20 + i * 800);
                    if (i === 7) requestAnimationFrame(() => { sample = performance.now(); });
                }
                send('pointerup', 20 + 8 * 800);
                const span = await new Promise(r => requestAnimationFrame(() => r(Math.round(performance.now() - sample))));
                // (The glide lasts 1.9 s. It has ended when the camera has not changed for 300 ms.)
                let seen, quiet = performance.now();
                for (const until = performance.now() + 10000; performance.now() < until && (m.isMoving() || performance.now() - quiet < 300); ) {
                    await new Promise(r => setTimeout(r, 20));
                    const x = m.project([10, 45]).x;
                    if (x !== seen) { seen = x; quiet = performance.now(); }
                }
                const d = at === undefined ? null : Math.round(m.project([10, 45]).x - at);
                m.remove(); el.remove();
                return [d, span];
            }, [mode, gap]);
        }
        const name479 = `[${mode}] maplibre-compat: the inertia of a fast and of a slow pan goes as far as in MapLibre GL JS (#479, #2151)`;
        if (Object.values(span479).some(s => s > 150)) skip(name479, `the events of this runner are too far apart for inertia: ${JSON.stringify(span479)} ms from the last move but one to the frame after the release, and at most 160 ms count (#4929)`);
        else check(name479, [16, 70].every(g => Math.abs(m479[g] - glide) < 3), JSON.stringify({...m479, glide: Math.round(glide), span: span479}));
        // #3010: WebKit gives the last move and the release in one frame. At `dragend` the camera has that move, as in
        // MapLibre GL JS: with the main renderer it lacked it, and the inertia measured from there went 40 px further.
        const last3010 = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
            await new Promise(r => m.loaded?.() ? r() : m.once('load', r));
            const x0 = m.project([10, 45]).x, c = m.getCanvas(), frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
            const at = (type, x) => c.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX: x, clientY: 150, pointerId: 1, pointerType: 'mouse', button: 0, buttons: type === 'pointerup' ? 0 : 1, isPrimary: true}));
            let end;
            m.once('dragend', () => { end = m.project([10, 45]).x - x0; });
            at('pointerdown', 20);
            for (const x of [60, 100, 140]) { at('pointermove', x); await frame(); }
            at('pointermove', 180); at('pointerup', 180);
            await frame();
            m.remove(); el.remove();
            return Math.round(end);
        }, mode);
        check(`[${mode}] maplibre-compat: at dragend the camera has the move of the frame of the release (#3010)`, last3010 === 160, String(last3010));
        // #4477: a page that calls jumpTo in each frame from `new Map()` gets `load` and `idle`, as in MapLibre GL JS, which
        // fires both while the camera jumps. The engine waited for the camera to settle, and the page never got them.
        const jumping = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const run = async jump => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const t0 = performance.now();
                const m = new mod.Map({container: el, renderer, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
                const at = {};
                const seen = new Promise(r => { for (const type of ['load', 'idle']) m.once(type, () => { at[type] = Math.round(performance.now() - t0); if (at.load !== undefined && at.idle !== undefined) r(); }); });
                let i = 0, on = true;
                const step = () => { if (!on) return; if (jump) m.jumpTo({center: [10 + (++i) * 0.01, 45]}); requestAnimationFrame(step); };
                step();
                await Promise.race([seen, new Promise(r => setTimeout(r, 15000))]);
                on = false; m.remove(); el.remove();
                return at;
            };
            const still = await run(false), moving = await run(true);
            return {still, moving};
        }, mode);
        check(`[${mode}] maplibre-compat: load and idle fire while the page calls jumpTo in each frame from the start (#4477)`,
            jumping.moving.load !== undefined && jumping.moving.idle !== undefined && jumping.moving.load <= jumping.still.load + 2000 && jumping.moving.idle <= jumping.still.idle + 2000, JSON.stringify(jumping));
        // #5690: the two orders of messages in which the first `idle` of the worker was lost for as long as the page jumped. (jump) The
        // worker takes each jump after its frame and before the task that sends `idle`. (command) The page sends a command that is
        // not a jump while an `idle` before `load` is on its way. The worker or the page makes the order itself, so it does not depend on time.
        if (mode === 'worker' && !await workerRenders(page)) skip(`[${mode}] maplibre-compat: load and idle fire with a jumpTo in each frame, whatever the order of the messages (#5690)`, noWorkerRender);
        else if (mode === 'worker') for (const order of ['jump', 'command']) {
            const r = await page.evaluate(async order => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const probe = `(() => { let on, frames = 0; const held = [], raf = self.requestAnimationFrame.bind(self);
                    const flush = () => { for (const e of held.splice(0)) on.call(self, e); };
                    Object.defineProperty(self, 'onmessage', {get: () => on, set: f => { on = f; }});
                    // (With no frame to come, the jump asks for one, so it goes at once.)
                    self.addEventListener('message', e => { if (frames && (held.length || e.data?.type === 'jump')) held.push(e); else on?.call(self, e); });
                    self.requestAnimationFrame = f => { frames++; return raf(t => { frames--; f(t); if (held.length) self.postMessage('held'); flush(); }); }; })();`;
                const url = URL.createObjectURL(new Blob([`${order === 'jump' ? probe : ''} importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const at = {forced: 0}, t0 = performance.now();
                const createWorker = () => {
                    const w = new Worker(url);
                    // (This listener comes before the one of the library. Five times: before its first frame of a jump, the engine sends another `idle` by itself.)
                    w.addEventListener('message', e => {
                        if (e.data === 'held') { at.forced++; e.stopImmediatePropagation(); }
                        else if (order === 'command' && e.data?.type === 'idle' && at.forced < 5) { at.forced++; m.triggerRepaint(); }
                    });
                    return w;
                };
                const m = new mod.Map({container: el, renderer: 'worker', createWorker, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, 45], zoom: 4});
                const seen = Promise.all(['load', 'idle'].map(type => new Promise(r => m.once(type, () => { at[type] = Math.round(performance.now() - t0); r(); }))));
                let i = 0, on = true;
                const step = () => { if (!on) return; m.jumpTo({center: [10 + (++i) * 0.01, 45]}); requestAnimationFrame(step); };
                step();
                await Promise.race([seen, new Promise(r => setTimeout(r, 15000))]);
                on = false; m.remove(); el.remove(); URL.revokeObjectURL(url);
                return {...at, jumps: i};
            }, order);
            check(`[${mode}] maplibre-compat: load and idle fire with a jumpTo in each frame, ${order === 'jump' ? 'when each jump comes between a frame and its idle' : 'when the first idle crosses a command of the page'} (#5690)`,
                r.forced > 0 && r.load !== undefined && r.idle !== undefined, JSON.stringify(r));
        }
    }

    // #5698: `load` comes while the page sends new data or asks for a repaint in each frame. In a worker, the page makes the call just before the library
    // takes each `idle`, and on the page each frame of the page starts before the frame of the engine: the map then never shows the newest data.
    // With one call (`once`), `load` waits for its data: a green square that covers the map, over red.
    if (mode === 'worker' && !await workerRenders(page)) skip(`[${mode}] maplibre-compat: load fires while the page calls setData or triggerRepaint in each frame (#5698)`, noWorkerRender);
    else for (const call of ['setData', 'triggerRepaint', 'once']) {
        const r = await page.evaluate(async ([renderer, call, code]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const data = x => ({type: 'FeatureCollection', features: x === undefined ? [] : [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-60 + x, -60], [80, -60], [80, 80], [-60 + x, 80], [-60 + x, -60]]]}}]});
            const at = {calls: 0};
            let on = true, drawn;
            const act = () => {
                if (!on || !m?.getSource('g') || call === 'once' && at.calls) return;
                at.calls++;
                if (call === 'triggerRepaint') m.triggerRepaint(); else m.getSource('g').setData(data(at.calls % 10));
            };
            const createWorker = renderer !== 'worker' ? undefined : () => {
                const w = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})));
                w.addEventListener('message', e => { if (e.data?.type === 'idle') { drawn = e.data.drawn; act(); } });
                return w;
            };
            const m = new mod.Map({container: el, renderer, createWorker, center: [10, 45], zoom: 4, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, sources: {g: {type: 'geojson', data: data(call === 'once' ? undefined : 0)}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#0f0'}}]}});
            const load = new Promise(r => m.once('load', () => {
                at.during = on;
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d');
                c.drawImage(m.getCanvas(), 0, 0, 400, 300);
                at.load = (drawn?.[0] ?? [...c.getImageData(200, 150, 1, 1).data]).slice(0, 2);
                r();
            }));
            const step = () => { if (!on) return; requestAnimationFrame(step); if (renderer === 'main' || call !== 'once') act(); if (call !== 'once') m.jumpTo({center: [10 + at.calls % 10 * 0.01, 45]}); };
            step();
            await Promise.race([load, new Promise(r => setTimeout(r, 8000))]);
            on = false;
            const idle = new Promise(r => m.once('idle', () => r(true)));
            m.triggerRepaint();
            at.idle = await Promise.race([idle, new Promise(r => setTimeout(r, 8000))]);
            m.remove(); el.remove();
            return at;
        }, [mode, call, drawnWorker([[200, 150]])]);
        check(`[${mode}] maplibre-compat: ${call === 'once' ? 'load waits for the data of a setData before it' : `load fires while the page calls ${call} and jumpTo in each frame, and idle after that`} (#5698)`,
            r.calls > 0 && r.during === true && r.load[0] < 50 && r.load[1] > 200 && r.idle === true, JSON.stringify(r));
    }

    // #5740: `load` comes while the page changes feature state or an image in each frame, and not before the tiles and a second source, which answer late,
    // are drawn. In a worker, the page also makes the call just before the library takes each `idle`. The left half of the map has the feature 1, whose state
    // changes in each frame (red is its number), and the right half the feature 2, whose state is set once, just before `load` can come: `load` waits
    // for that one. With `once`, only the feature 2 gets a state. With `zoom`, one jump goes to a zoom at which the tile is built again: the background
    // `z` starts at that zoom and covers the tile, and the layer `q` over it is only in the new build. `load` waits for that build. (The second source is
    // then a raster tile: new GeoJSON would build the vector tile again by itself.)
    // With `another feature` and `three features` (#5891), the first call sets the states of the features 1 and 2, and `load` waits for them.
    // With a worker, the picture is the one that the worker had drawn at its last `idle` (`drawnWorker`).
    if (mode === 'worker' && !await workerRenders(page)) skip(`[${mode}] maplibre-compat: load fires while the page calls setFeatureState in each frame (#5740)`, noWorkerRender);
    else for (const call of ['setFeatureState', 'removeFeatureState', 'a state that no layer reads', 'updateImage', 'once', 'zoom', 'another feature each time', 'three features in turn']) {
        const spots = [[100, 140], [300, 140], [200, 180]], r = await page.evaluate(async ([renderer, call, png, spots, code]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const wait = ms => new Promise(r => setTimeout(r, ms)), scheme = `late5740${renderer}${call.replace(/\W/g, '').toLowerCase()}`;
            // A vector tile 0/0/0 with the layer "a": the feature 1 west of the meridian 0, and the feature 2 east of it.
            const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; }, z = n => v((n << 1) ^ (n >> 31)), len = a => [...v(a.length), ...a];
            const half = (id, x) => [0x12, ...len([8, id, 0x18, 3, 0x22, ...len([9, ...z(x), 0, 26, ...z(2048), 0, 0, ...z(4096), ...z(-2048), 0, 15])])];
            const tile = new Uint8Array([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, ...half(1, 0), ...half(2, 2048), 0x28, 0x80, 0x20])]).buffer;
            const at = {calls: 0, answered: 0, once: false};
            mod.addProtocol(scheme, async p => {
                await wait(p.url.endsWith('second') ? 700 : 300);
                if (++at.answered === 2 && call === 'zoom') { at.once = true; m.jumpTo({zoom: 2.5}); }
                return {data: p.url.endsWith('second') ? call === 'zoom' ? new Uint8Array(png).buffer : {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-60, -30], [60, -30], [60, -10], [-60, -10], [-60, -30]]]}} : tile.slice(0)};
            });
            let on = true;
            const image = i => ({width: 8, height: 8, data: new Uint8Array(256).fill(i % 200)}), feature = id => ({source: 'v', sourceLayer: 'a', id});
            const pixels = () => {
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d');
                c.drawImage(m.getCanvas(), 0, 0, 400, 300);
                return spots.map(([x, y]) => [...c.getImageData(x, y, 1, 1).data.slice(0, 3)]);
            };
            let drawn;
            const picture = () => renderer === 'worker' ? drawn : pixels();
            // (`idle`: just before the library takes one. In a worker, the state of the feature 2 comes at the first one after the frame with both sources: a
            // `load` that does not wait for it would come from that report.)
            const act = idle => {
                if (!on || !m?.getSource('v')) return;
                const i = ++at.calls;
                if (call === 'updateImage') return m.hasImage('i') ? m.updateImage('i', image(i)) : m.addImage('i', image(i));
                const turn = call.startsWith('another') ? 10 + i : call.startsWith('three') ? [1, 3, 4][i % 3] : 1;
                if (turn > 1 && !at.once) { at.once = true; m.setFeatureState(feature(1), {n: 100}); m.setFeatureState(feature(2), {n: 200}); }
                if (call !== 'zoom' && !at.once && at.answered === 2 && (renderer === 'main' || idle && picture()[2][0] > 200)) { at.once = true; m.setFeatureState(feature(2), {n: 200}); }
                if (call === 'once') return;
                if (call === 'removeFeatureState') m.removeFeatureState(feature(1));
                m.setFeatureState(feature(turn), {n: 1 + i % 199});
            };
            const createWorker = renderer !== 'worker' ? undefined : () => {
                const w = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})));
                w.addEventListener('message', e => { if (e.data?.type === 'idle') { drawn = e.data.drawn; act(true); } });
                return w;
            };
            const n = /reads|updateImage/.test(call) ? 0 : ['to-number', ['feature-state', 'n'], 0];
            const m = new mod.Map({container: el, renderer, createWorker, center: [0, 0], zoom: 1, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [`${scheme}://{z}/{x}/{y}`], maxzoom: 0}, second: call === 'zoom' ? {type: 'raster', tiles: [`${scheme}://{z}/{x}/{y}/second`], tileSize: 512, maxzoom: 0} : {type: 'geojson', data: `${scheme}://second`}, p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 30]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'f', type: 'fill', source: 'v', 'source-layer': 'a', paint: {'fill-color': ['rgb', n, 255, 0], 'fill-antialias': false}},
                    ...call === 'zoom' ? [{id: 'z', type: 'background', minzoom: 2, paint: {'background-color': '#0ff'}}, {id: 'q', type: 'fill', source: 'v', 'source-layer': 'a', filter: ['>=', ['zoom'], 2], paint: {'fill-color': '#fff', 'fill-antialias': false}}] : [],
                    call === 'zoom' ? {id: 's', type: 'raster', source: 'second', paint: {'raster-opacity': 0.01}} : {id: 's', type: 'fill', source: 'second', paint: {'fill-color': '#fff'}}, {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'i'}}]}});
            const load = new Promise(r => m.once('load', () => {
                at.during = on; at.load = at.answered; at.set = at.once;
                [at.left, at.right, at.second] = picture();
                r();
            }));
            const step = () => { if (!on) return; requestAnimationFrame(step); act(); };
            step();
            await Promise.race([load, wait(8000)]);
            on = false;
            const idle = new Promise(r => m.once('idle', () => r(true)));
            m.triggerRepaint();
            at.idle = await Promise.race([idle, wait(8000)]);
            m.remove(); el.remove(); mod.removeProtocol(scheme);
            return at;
        }, [mode, call, [...solidPNG(256, [255, 255, 255])], spots, drawnWorker(spots)]);
        const reads = !/reads|updateImage/.test(call), drawn = r.load === 2 && r.left[1] > 200 && r.right[1] > 200 && r.second.every(x => x > 200);
        check(`[${mode}] maplibre-compat: ${call === 'once' ? 'load waits for a setFeatureState before it' : call === 'zoom' ? 'load waits for the tiles of a new zoom while the page calls setFeatureState in each frame' : `load fires while the page calls ${call.includes(' ') ? `setFeatureState (${call})` : call} in each frame, once both sources are drawn, and idle after that`} (${/feature(s in| each)/.test(call) ? '#5891' : '#5740'})`,
            r.calls > 0 && r.during === true && drawn && (call === 'zoom' ? r.left.concat(r.right).every(x => x > 200) : !reads || (Math.abs(r.right[0] - 200) < 3) === r.set && (call === 'once' ? r.set : r.left[0] > 0)) && r.idle === true, JSON.stringify(r));
    }

    // #5698: data that comes at intervals is no stream: `load` waits for the newest data that the page set before it, also when a build takes longer than
    // the interval. The color of the square in the middle is the number of the call. The squares under it make the build slow.
    // (Fewer calls than the 15 that make a stream: on a slow runner, whose frames are as far apart as the calls, they would be one.)
    if (mode === 'worker' && !await workerRenders(page)) skip(`[${mode}] maplibre-compat: load waits for data that comes at intervals (#5698)`, noWorkerRender);
    else for (const [ms, features, calls] of [[150, 15000, 14], [300, 30000, 8], [500, 50000, 5]]) {
        const r = await page.evaluate(async ([renderer, ms, features, calls, code]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
            const square = (x, y, size, c) => ({type: 'Feature', properties: {c}, geometry: {type: 'Polygon', coordinates: [[[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]]]}});
            const under = Array.from({length: features}, (_, i) => square(-60 + i % 200 * 0.6, -40 + Math.floor(i / 200) * 0.3, 0.2, '#00f'));
            const data = i => ({type: 'FeatureCollection', features: i ? [...under, square(-20, -20, 40, `rgb(${i * 10},0,0)`)] : []});
            let drawn;
            const createWorker = renderer !== 'worker' ? undefined : () => { const w = new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'}))); w.addEventListener('message', e => { if (e.data?.type === 'idle') drawn = e.data.drawn; }); return w; };
            const m = new mod.Map({container: el, renderer, createWorker, center: [0, 0], zoom: 2, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, sources: {g: {type: 'geojson', data: data(0)}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'f', type: 'fill', source: 'g', paint: {'fill-color': ['get', 'c'], 'fill-antialias': false}}]}});
            const at = {set: 0};
            const load = new Promise(r => m.once('load', () => {
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d');
                c.drawImage(m.getCanvas(), 0, 0, 400, 300);
                at.pixel = drawn?.[0] ?? [...c.getImageData(200, 150, 1, 1).data.slice(0, 3)];
                at.load = at.set;
                r();
            }));
            const act = () => { if (at.pixel || at.set === calls) return clearInterval(timer); m.getSource('g')?.setData(data(++at.set)); };
            const timer = setInterval(act, ms);
            m.once('styledata', act);
            await Promise.race([load, new Promise(r => setTimeout(r, 30000))]);
            clearInterval(timer);
            m.remove(); el.remove();
            return at;
        }, [mode, ms, features, calls, drawnWorker([[200, 150]])]);
        check(`[${mode}] maplibre-compat: load waits for the newest data of a setData call each ${ms} ms (#5698)`,
            r.load > 0 && Math.abs(r.pixel[0] - r.load * 10) < 4 && r.pixel[2] < 4, JSON.stringify(r));
    }

    // #5690: on the page, the first `idle` does not fire inside a call of the application. A `resize()` draws a frame whose `idle`
    // waits for a task, and a jump in the same task must not send it: the jump would then replace one that a `load` listener made.
    if (mode === 'main') {
        // (The map is the first of its page: only then does the frame of a `resize()` draw the first complete picture.)
        const p = await browser.newPage(), errors = [];
        p.on('pageerror', e => errors.push(e.message));
        await p.goto(`${origin}/no-such-5690`);
        const r = await p.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
            const half = (a, b) => ({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[a, -60], [b, -60], [b, 60], [a, 60], [a, -60]]]}});
            const m = new mod.Map({container: el, renderer: 'main', center: [10, 0], zoom: 4, style: {version: 8, sources: {half: {type: 'geojson', data: half(90, 180)}}, layers: [{id: 'bg', type: 'background'}, {id: 'half', type: 'fill', source: 'half'}]}});
            const at = {inside: [], fired: []};
            let inCall = false, n = 0;
            for (const type of ['load', 'idle']) m.on(type, () => { at.fired.push(type); if (inCall) at.inside.push(type); });
            m.once('load', () => m.jumpTo({center: [135, 0]}));
            while (!at.fired.includes('load') && n < 200) {
                el.style.width = `${400 + ++n % 2}px`;
                inCall = true; m.resize(); m.jumpTo({center: [10 + n * 0.01, 0]}); inCall = false;
                if (!at.fired.includes('load')) await new Promise(r => requestAnimationFrame(r));
            }
            await new Promise(r => m.loaded() ? r() : m.once('idle', r));
            at.center = m.getCenter().lng;
            at.drawn = (await m.queryRenderedFeatures([200, 150], {layers: ['half']})).length;
            m.remove();
            return at;
        });
        await p.close();
        r.errors = errors;
        check(`[${mode}] maplibre-compat: resize() and jumpTo() before load fire no load and no idle inside the call (#5690)`, r.fired.includes('load') && !r.inside.length && !errors.length, JSON.stringify(r));
        check(`[${mode}] maplibre-compat: a jumpTo in a load listener is the camera at the end, with resize() and jumpTo() before load (#5690)`, Math.abs(r.center - 135) < 0.01 && r.drawn > 0, JSON.stringify(r));
    }

    // #4431: a jumpTo in each frame over loaded data keeps loaded() true, also with new data of a GeoJSON source once in a while, as in MapLibre GL JS, where a move needs no new tile.
    for (const labels of [false, true]) {
        const r = await page.evaluate(async ([renderer, labels]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), base = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, style: {version: 8, glyphs: base.glyphs, sources: {line: {type: 'geojson', data: {type: 'LineString', coordinates: [[9, 44], [11, 46]]}}}, layers: [{id: 'bg', type: 'background'}, {id: 'line', type: 'line', source: 'line'}, ...labels ? [{id: 'label', type: 'symbol', source: 'line', layout: {'text-field': 'Label', 'text-font': base.layers.find(l => l.layout?.['text-font']).layout['text-font'], 'symbol-placement': 'line'}}] : []]}});
            await new Promise(r => m.once('load', r));
            await new Promise(r => m.loaded() && !m.isMoving() ? r() : m.once('idle', r));
            // (As in MapLibre GL JS, right after a jumpTo the map is not loaded until its next frame.)
            m.jumpTo({zoom: 6});
            const sync = m.loaded() || m.areTilesLoaded();
            await new Promise(r => m.once('idle', r));
            m.jumpTo({zoom: 4});
            await new Promise(r => m.once('idle', r));
            let n = 0, ok = 0;
            for (const until = performance.now() + 3000; performance.now() < until; n++) {
                await new Promise(r => requestAnimationFrame(r));
                if (m.loaded()) ok++;
                // (New data once a second, as the example `animation.compat.js` sets its trail.)
                if (n % 60 === 59) m.getSource('line').setData({type: 'LineString', coordinates: [[9, 44], [11, 46 - n / 1e4]]});
                m.jumpTo({center: [10 + (n % 2) * 1e-4, 45]});
            }
            m.remove(); el.remove();
            return {n, ok, sync};
        }, [mode, labels]);
        check(`[${mode}] maplibre-compat: loaded() and areTilesLoaded() are false right after a jumpTo (#4431)`, r.sync === false, JSON.stringify(r));
        check(`[${mode}] maplibre-compat: loaded() stays true while jumpTo moves the camera in each frame over loaded data${labels ? ' with labels' : ''}, with new data once a second (#4431)`, r.n > 5 && r.ok >= 0.8 * r.n, JSON.stringify(r));
    }

    // #4114: `preload` of the compat entry, which MapLibre GL JS does not have. Each tile answers `late` ms late, and
    // `Infinity` holds it until the end. (1) After `map.preload(view)` resolves `true`, a jumpTo there requests no tile.
    // (2) A jumpTo and (3) an easeTo with `preload` start when the tiles of their end view have arrived. (4) A flyTo with
    // `preload: true` waits 1000 ms for tiles that do not arrive. (5) A fitBounds with `preload` during an easeTo starts at once.
    {
        const p = await browser.newPage({viewport: {width: 900, height: 600}}), asked = [], released = [], gates = [];
        let late = 600;
        try {
            await p.goto(`${origin}/bench`);
            await p.route(/\/tiles\/\d+\/\d+\/\d+\.pbf/, async route => {
                asked.push(Date.now());
                await new Promise(r => { if (late === Infinity) gates.push(r); else setTimeout(r, late); });
                released.push(Date.now()); route.continue().catch(() => {});
            });
            await p.evaluate(async renderer => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                const m = window.m4114 = new mod.Map({container: el, renderer, style, center: [-74.0065, 40.7085], zoom: 13, attributionControl: false});
                await new Promise(r => m.once('load', r));
                await new Promise(r => m.loaded() && !m.isMoving() ? r() : m.once('idle', r));
                // (`moved`: the time, as Date.now(), at which the center first leaves where it was at `watch`; `arrived`, at which it reaches `lng`.)
                window.watch = lng => { const at = m.getCenter().lng; window.moved = window.arrived = 0; m.off('move', window.onMove4114); m.on('move', window.onMove4114 = () => { const c = m.getCenter().lng; if (!window.moved && Math.abs(c - at) > 1e-6) window.moved = Date.now(); if (!window.arrived && Math.abs(c - lng) < 1e-6) window.arrived = Date.now(); }); };
            }, mode);
            const poll = async (what, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end && !(await p.evaluate(what)); ) await p.waitForTimeout(25); return p.evaluate(what); };
            const idle = () => p.evaluate(() => new Promise(r => window.m4114.loaded() && !window.m4114.isMoving() ? r() : window.m4114.once('idle', r)));
            const got = await p.evaluate(() => window.m4114.preload({center: [-73.0065, 40.7085]}, {timeout: 20000}));
            const before = asked.length;
            await p.evaluate(() => window.m4114.jumpTo({center: [-73.0065, 40.7085]}));
            await idle();
            check(`[${mode}] maplibre-compat: after map.preload resolves, a jumpTo to its view requests no tile (#4114)`, got === true && before > 0 && asked.length === before, JSON.stringify({got, preloaded: before, after: asked.length - before}));
            for (const [method, lng] of [['jumpTo', -72.0065], ['easeTo', -71.0065]]) {
                await p.evaluate(lng => window.watch(lng), lng);
                const t0 = Date.now(), n0 = asked.length, r0 = released.length;
                await p.evaluate(([method, lng]) => window.m4114[method]({center: [lng, 40.7085], duration: method === 'easeTo' ? 300 : undefined, preload: 10000}), [method, lng]);
                const at = await poll(() => window.moved);
                await idle();
                const ahead = asked.slice(n0).filter(a => !at || a < at).length, done = released.slice(r0, r0 + ahead);
                check(`[${mode}] maplibre-compat: ${method} with preload starts when the tiles of its end view have arrived (#4114)`, at > 0 && ahead > 0 && at >= Math.max(...done), JSON.stringify({moved: at && at - t0, ahead, lastArrived: Math.max(0, ...done) - t0}));
            }
            late = Infinity;
            {
                await p.evaluate(() => window.watch(-70.0065));
                const t0 = Date.now(), r0 = released.length;
                await p.evaluate(() => window.m4114.flyTo({center: [-70.0065, 40.7085], duration: 300, preload: true}));
                const at = await poll(() => window.arrived);
                check(`[${mode}] maplibre-compat: flyTo with preload true waits 1000 ms when the tiles do not arrive (#4114)`, at - t0 >= 900 && released.length === r0, JSON.stringify({arrived: at && at - t0, released: released.length - r0}));
            }
            {
                await p.evaluate(() => window.m4114.easeTo({center: [-69.0065, 40.7085], duration: 4000}));
                await p.waitForTimeout(300);
                const b = [[-68.1, 40.6], [-67.9, 40.8]];
                await p.evaluate(() => window.watch(-68));
                const t0 = Date.now(), r0 = released.length;
                await p.evaluate(b => window.m4114.fitBounds(b, {duration: 0, preload: 10000}), b);
                const at = await poll(() => window.arrived, 5000);
                check(`[${mode}] maplibre-compat: fitBounds with preload during an easeTo starts at once (#4114)`, at > 0 && released.length === r0, JSON.stringify({arrived: at && at - t0, released: released.length - r0}));
            }
            {
                // #5627: the camera does not move when the tiles of a move with preload arrive while setNow freezes the time.
                const n0 = asked.length;
                await p.evaluate(async () => { (await import('/dist/map-jr-gl-maplibre-compat.js')).setNow(performance.now()); window.watch(-60); window.m4114.easeTo({center: [-60, 40.7085], duration: 300, preload: 10000}); });
                await p.waitForTimeout(300);
                late = 0;
                for (const g of gates.splice(0)) g();
                await p.waitForTimeout(1000);
                const frozen = await p.evaluate(() => [window.moved, window.m4114.getCenter().lng]);
                await p.evaluate(async () => (await import('/dist/map-jr-gl-maplibre-compat.js')).restoreNow());
                const at = await poll(() => window.arrived, 5000);
                check(`[${mode}] maplibre-compat: a move with preload stays at its start while setNow freezes the time, also when its tiles arrive (#5627)`, asked.length > n0 && !frozen[0] && at > 0, JSON.stringify({asked: asked.length - n0, frozen, arrived: at}));
            }
        } catch (e) { check(`[${mode}] maplibre-compat: the checks of preload were completed (#4114)`, false, String(e.message).split('\n')[0]); }
        for (const g of gates.splice(0)) g();
        await p.close();
    }

    // #4431: after a jumpTo the map fires `render` when the frame ends loaded() = false, so a page that waits for loaded() on `render` goes on (the render tests do).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, style: {version: 8, sources: {line: {type: 'geojson', data: {type: 'LineString', coordinates: [[9, 44], [11, 46]]}}}, layers: [{id: 'bg', type: 'background'}, {id: 'line', type: 'line', source: 'line'}]}});
            await new Promise(r => m.once('load', r));
            await new Promise(r => m.loaded() && !m.isMoving() ? r() : m.once('idle', r));
            m.jumpTo({center: [10.0001, 45]});
            const sync = m.loaded();
            const limit = new Promise(r => setTimeout(r, 3000, 'timeout'));
            const got = await Promise.race([new Promise(r => { const on = () => { if (m.loaded()) { m.off('render', on); r(true); } }; m.on('render', on); }), limit]);
            m.remove(); el.remove();
            return {sync, got};
        }, mode);
        check(`[${mode}] maplibre-compat: loaded() is false after a jumpTo and true at a render event (#4431)`, r.sync === false && r.got === true, JSON.stringify(r));
        // #6094: a page that jumps in each frame got two `render` events for each drawn frame. MapLibre GL JS 6.23 fires 60 for 60 jumps, each with loaded() = true. (A frame of the worker can come after the next jump, and the map is not loaded then.)
        const twice = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, style: {version: 8, sources: {line: {type: 'geojson', data: {type: 'LineString', coordinates: [[9, 44], [11, 46]]}}}, layers: [{id: 'bg', type: 'background'}, {id: 'line', type: 'line', source: 'line'}]}});
            await new Promise(r => m.once('load', r));
            await new Promise(r => m.loaded() && !m.isMoving() ? r() : m.once('idle', r));
            let renders = 0, loaded = 0;
            m.on('render', () => { renders++; if (m.loaded()) loaded++; });
            await new Promise(r => setTimeout(r, 300));
            renders = loaded = 0;
            for (let i = 0; i < 60; i++) { m.jumpTo({center: [10 + (i % 2) * 1e-3, 45]}); await new Promise(r => requestAnimationFrame(r)); }
            m.remove(); el.remove();
            return {renders, loaded};
        }, mode);
        check(`[${mode}] maplibre-compat: a jumpTo in each of 60 frames fires about one render for each, and loaded() is true in them (#6094)`, twice.renders > 0 && twice.renders <= 72 && twice.loaded >= (mode === 'main' ? 0.8 : 0.1) * twice.renders, JSON.stringify(twice));
        // #4263: getMaxBounds() is a LngLatBounds and cameraForBounds().center is a LngLat, as in MapLibre GL JS.
        const types = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', maxBounds: [[-50, -50], [50, 50]], style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            try {
                const b = m.getMaxBounds(), c = m.cameraForBounds([[-10, -10], [10, 10]]).center;
                return {bounds: b instanceof mod.LngLatBounds, center: b.getCenter().toArray(), has: b.contains([0, 0]), lngLat: c instanceof mod.LngLat, arr: c.toArray()};
            } catch (e) { return {error: e.message}; } finally { m.remove(); el.remove(); }
        });
        check(`[${mode}] maplibre-compat: getMaxBounds() is a LngLatBounds and cameraForBounds().center is a LngLat (#4263)`,
            types.bounds && types.lngLat && types.has && types.center[0] === 0 && types.arr[0] === 0, JSON.stringify(types));
    }

    // #5491: a new limit moves the camera at once, as in MapLibre GL JS: getZoom() and getPitch() are inside it right after the call,
    // the events of the movement fire, and the engine draws that camera.
    {
        const run = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [10, 20], zoom: 3, pitch: 50, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}), out = {};
            await new Promise(r => m.once('idle', r));
            const see = () => [m.getZoom(), m.getPitch(), m.getCenter().lng, m.getCenter().lat].map(v => +v.toFixed(6)).join();
            for (const [name, value] of [['setMinZoom', 5], ['setMaxZoom', 5.5], ['setMaxPitch', 20], ['setMinPitch', 10], ['setMaxZoom', 5], ['setMinPitch', 20]]) {
                const events = new Set(), note = e => events.add(e.type), types = ['movestart', 'move', 'moveend'];
                for (const t of types) m.on(t, note);
                const before = see();
                m[name](value);
                const now = see();
                // (This library fires the events with the report of the engine, which a slow runner gets late: a call that
                // moved the camera waits for its `moveend` (#5730). A call that moved nothing has no event to wait for.)
                for (let i = 0; i < 500 && now !== before && !events.has('moveend'); i++) await new Promise(r => setTimeout(r, 20));
                await new Promise(r => setTimeout(r, 250));
                for (const t of types) m.off(t, note);
                out[`${name}(${value})`] = `${now} ${see() === now} ${[...events].sort()}`;
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] maplibre-compat: setMinZoom, setMaxZoom, setMinPitch and setMaxPitch move the camera at once, with the events, as in MapLibre GL JS (#5491)`,
            JSON.stringify(ours) === JSON.stringify(ml) && ours['setMinZoom(5)'].startsWith('5,50'), JSON.stringify({ours, ml}));
    }
}
