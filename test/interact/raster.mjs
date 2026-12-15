// The checks of the requests of the first style, raster sources (setTiles, decoding, fade, GPU upload, anisotropic
// filtering), the members of map.style, overview tiles. test/interact.mjs runs them in each renderer, on the page
// of the demo (see docs/development.md).
import {check as report, skip, moves as watched} from './setup.mjs';
import {solidPNG} from '../png.mjs';

export default async function raster({page, mode}) {
    // A worker map that has not drawn within 5 seconds goes to the main thread (the watchdog of #119) and warns with E798.
    // Under load that can happen to a map of this area: on this machine with CPU_THROTTLE=4, the worker engine of the next
    // map started 10 to 20 seconds late after the removal of the rotating map of #326, below. A check would then test the
    // main renderer under the name [worker], or fail when the move rejects a query that waits (E10022). So in the worker
    // renderer, each block of checks runs in `fresh`: a block in which a map moved to the main thread runs again with new
    // maps, up to three times, and its checks are skipped with the reason when the maps of each run moved (#3612).
    let moved = 0, pending = null;
    page.on('console', m => { if (m.text().includes('] E798 ')) moved++; });
    const check = (...result) => pending ? pending.push(result) : report(...result);
    const fresh = async block => {
        if (mode !== 'worker') return block();
        for (let run = 1; ; run++) {
            const before = moved;
            pending = [];
            watched.skip(); // (the moves of an earlier run of the block do not count against this run)
            let error;
            try { await block(); } catch (e) { error = e; }
            const results = pending;
            pending = null;
            if (moved === before) { for (const result of results) report(...result); if (error) throw error; return; }
            console.log(`INFO  [worker] a map went to the main thread (E798) in run ${run} of 3 of the block of "${results[0]?.[0] ?? '(no result)'}"${error ? ', which threw: ' + error.message : ''}`);
            if (run < 3) continue;
            if (error && !results.length) throw error;
            for (const [name] of results) skip(name, 'in each of 3 runs a map went to the main thread under load, #3612');
            return;
        }
    };
    // The sources of the first style go through transformRequest and addProtocol, as those of a later addSource do.
    await fresh(async () => {
        await page.route('**/test-first-tiles.json*', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({tilejson: '2.2.0', tiles: [new URL('/test-first/{z}/{x}/{y}.pbf', page.url()).href], minzoom: 0, maxzoom: 14})}));
        // (The URLs that the route answered: WebKit gives no resource-timing entry for a request that a route answers.)
        const routed = [];
        await page.route('**/test-first-tiles.json*', route => { routed.push(route.request().url()); return route.fallback(); });
        const first = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = [], errors = [];
            mod.addProtocol('first', async request => ({data: {type: 'Feature', properties: {from: request.url}, geometry: {type: 'Point', coordinates: [0, 0]}}}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                transformRequest: (url, kind) => { asked.push([kind, url.replace(location.origin, '')]); return {url: url + (url.includes('?') ? '&' : '?') + 'seen=1'}; },
                style: {version: 8, sources: {t: {type: 'vector', url: '/test-first-tiles.json'}, g: {type: 'geojson', data: 'first://point'}},
                    layers: [{id: 'point', type: 'circle', source: 'g', paint: {'circle-radius': 6}}]}});
            m.on('error', e => errors.push(String(e.error?.message ?? e.error)));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const found = await Promise.race([m.queryRenderedFeatures({layers: ['point']}), new Promise(r => setTimeout(() => r([]), 4000))]);
            m.remove(); el.remove(); mod.removeProtocol('first');
            return {asked, errors, from: found[0]?.properties.from};
        }, mode);
        await page.unroute('**/test-first-tiles.json*');
        first.tileJson = routed.some(u => u.includes('/test-first-tiles.json?seen=1'));
        const kind = url => first.asked.find(a => a[1] === url)?.[0];
        check(`[${mode}] the sources of the first style: transformRequest gets the TileJSON and the GeoJSON as Source, and addProtocol supplies the GeoJSON`,
            kind('/test-first-tiles.json') === 'Source' && kind('first://point') === 'Source' && first.tileJson && first.from === 'first://point?seen=1' && !first.errors.length, JSON.stringify(first));
    });
    // setTiles and setUrl on a raster source replace its tiles, and the map loads the new ones (#255).
    await fresh(async () => {
        await page.route('**/test-255.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({tilejson: '2.2.0', tiles: [new URL('/t255c/{z}/{x}/{y}.png', page.url()).href], minzoom: 0, maxzoom: 14})}));
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
        await page.route(/\/t255[abc]\//, route => route.fulfill({contentType: 'image/png', body: png}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                transformRequest: url => { asked.push(url.replace(location.origin, '')); return {url}; },
                style: {version: 8, sources: {r: {type: 'raster', tiles: ['/t255a/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]}});
            m.on('error', () => {});
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            const seen = p => asked.some(u => u.startsWith(p));
            await idle();
            const a = seen('/t255a/'), source = m.getSource('r');
            const same = source.setTiles(['/t255b/{z}/{x}/{y}.png']) === source;
            await idle();
            const b = seen('/t255b/');
            m.getSource('r').setUrl('/test-255.json');
            await idle();
            const c = seen('/t255c/'), spec = m.getStyle().sources.r;
            let message = '';
            try { m.getSource('r').setTiles('/t255d/{z}/{x}/{y}.png'); } catch (e) { message = e.message; }
            m.remove(); el.remove();
            return {a, b, c, same, url: spec.url, tiles: spec.tiles, message};
        }, mode);
        // (The route of the tiles stays: a request that the map started before `remove()` can reach the server after
        // an unroute, and its 404 is a page error, #517.)
        await page.unroute('**/test-255.json');
        check(`[${mode}] raster source: setTiles and setUrl load tiles from the new URLs, and a wrong argument gives a message`,
            r.a && r.b && r.c && r.same && r.url === '/test-255.json' && !r.tiles && r.message === '[map-jr-gl] E10255 https://map-jr.org/e/10255 id="r"', JSON.stringify(r));
    });
    // Raster tiles are fetched and decoded in the tile workers, and the thread that draws only sends the images to the
    // GPU (#2068). In WebKit a decode runs on the thread that asks for it, and decodes on the thread that draws held its
    // frames for up to 230 ms in a fast zoom. The page and each worker count their calls of `createImageBitmap` with a
    // Blob and of `texImage2D` with an image while a map loads the raster tiles of a new zoom.
    await fresh(async () => {
        const png = solidPNG(256, [0, 0, 255]);
        await page.route(/\/t2068\//, route => route.fulfill({contentType: 'image/png', body: png}));
        const made = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = window.m2068 = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                style: {version: 8, sources: {r: {type: 'raster', tiles: ['/t2068/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            return new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 10000); });
        }, mode);
        const hook = () => {
            const g = globalThis, cib = g.createImageBitmap, proto = g.WebGL2RenderingContext?.prototype, tex = proto?.texImage2D;
            g.count2068 = {decoded: 0, sent: 0};
            g.createImageBitmap = (s, ...a) => { if (s instanceof Blob) g.count2068.decoded++; return cib.call(g, s, ...a); };
            if (proto) proto.texImage2D = function (...a) { if (a[a.length - 1] instanceof ImageBitmap) g.count2068.sent++; return tex.apply(this, a); };
            g.undo2068 = () => { g.createImageBitmap = cib; if (proto) proto.texImage2D = tex; };
        };
        // (`page.workers()` still lists the workers of maps that earlier checks removed, and one can close before or while
        // it is hooked: a thread that cannot be hooked is left out, and the page and the workers of this map remain.)
        const threads = (await Promise.all([page, ...page.workers()].map(t => t.evaluate(hook).then(() => t, () => null)))).filter(Boolean);
        const idle2068 = await page.evaluate(() => new Promise(r => { const m = window.m2068; m.once('idle', () => r(true)); setTimeout(() => r(false), 10000); m.jumpTo({zoom: 3}); }));
        const counts = await Promise.all(threads.map(t => t.evaluate(() => { const c = globalThis.count2068; globalThis.undo2068(); return c; }).catch(() => null)));
        await page.evaluate(() => { const m = window.m2068; m.getContainer().remove(); m.remove(); });
        const drawing = counts.filter(c => c?.sent), others = counts.filter(c => c && !c.sent);
        check(`[${mode}] raster tiles are decoded in the tile workers, and the thread that draws decodes none (#2068)`,
            made && idle2068 && drawing.length > 0 && drawing.every(c => c.decoded === 0) && others.reduce((n, c) => n + c.decoded, 0) >= 4, JSON.stringify({made, idle2068, counts}));
    });
    // raster-fade-duration: a raster tile that arrives over its loaded parent fades in over it, and `idle` waits for the
    // fade, drawing frames meanwhile, as in MapLibre GL JS 6.17; with 0 it shows at once, and a layer that gives none fades over 300 ms in this entry (#1694). (`toBlob` waits for
    // `idle`, so the frames of the fade are counted, not read.) The parent (tile zoom 1, map zoom 0 with tiles of 256 px) is red, its children blue.
    // The children are held until the map has asked for one, and the check reads at `idle` how many children had
    // arrived, the time since the last one, and the frames since they were let go. (With 0, `idle` can come within
    // half a millisecond of the release on a loaded runner, so a time above 0 is no proof of the wait; #2020.)
    await fresh(async () => {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const middle = async m => { const blob = await Promise.race([m.toBlob(), new Promise(r => setTimeout(r, 8000))]); if (!blob) return ['no image']; const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d'); g.drawImage(bmp, 0, 0); return [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data]; };
            for (const fade of [2000, 0, undefined]) {
                let release, held = new Promise(r => release = r), asked = 0, given = 0, last = 0;
                const name = 'fade1694x' + (fade ?? 'none');
                mod.addProtocol(name, async request => {
                    const z = +request.url.split('/')[2], c = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), g = c.getContext('2d');
                    if (z > 1) { asked++; await held; }
                    g.fillStyle = z > 1 ? '#0000ff' : '#ff0000'; g.fillRect(0, 0, 64, 64);
                    const data = await createImageBitmap(c);
                    if (z > 1) { given++; last = performance.now(); }
                    return {data};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [10, 10], zoom: 0,
                    style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r', ...(fade !== undefined && {paint: {'raster-fade-duration': fade}})}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
                const before = await middle(m);
                m.jumpTo({zoom: 1});
                for (let i = 0; i < 400 && !asked; i++) await new Promise(r => setTimeout(r, 20));
                let frames = 0, idle;
                const count = () => frames++;
                m.on('render', count);
                m.once('idle', () => idle = {asked, given, ms: Math.round(performance.now() - last), frames});
                release();
                for (let i = 0; i < 400 && !idle; i++) await new Promise(r => setTimeout(r, 20));
                m.off('render', count);
                const after = await middle(m);
                out[fade ?? 'none'] = {before: before.slice(0, 3).join(), after: after.slice(0, 3).join(), ...idle};
                m.remove(); el.remove(); mod.removeProtocol(name);
            }
            return out;
        }, mode);
        // (`idle` comes once every child that the map asked for has arrived, and with a fade, that long after the last one.)
        const waited = x => x.asked > 0 && x.given === x.asked && x.ms >= 0;
        check(`[${mode}] raster-fade-duration: a raster tile fades in over its parent and idle waits for the fade; with 0 it shows at once; the default of the compat entry is 300 ms (#1694)`,
            r[2000].before === '255,0,0' && r[2000].after === '0,0,255' && waited(r[2000]) && r[2000].ms >= 1900 && r[2000].frames > 10
            && r[0].after === '0,0,255' && waited(r[0]) && r[0].frames < r[2000].frames
            && r.none.after === '0,0,255' && waited(r.none) && r.none.ms >= 280, JSON.stringify(r));
    });
    // Raster tiles that arrive together go to the GPU over several frames (#2068). WebKit takes 1.4 to 5 ms to send one
    // image to the GPU, and a fast zoom brought dozens in one frame. Here each upload of an image is made to take 5 ms
    // (a hook on `texImage2D`), the tiles of zoom 3 are held and then let go at once, and the uploads are counted between
    // two animation frames. A frame sends up to 24 ms of them (4 ms while the camera moves) and at least one, so no frame
    // has more than 6. (The hook is on the page's WebGL, so the check runs with the main renderer; the worker runs the same engine.)
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), name = 'burst2068';
            let release, held = new Promise(r => release = r), asked = 0;
            mod.addProtocol(name, async request => {
                const z = +request.url.split('/')[2], c = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), g = c.getContext('2d');
                if (z > 1) { asked++; await held; }
                g.fillStyle = z > 1 ? '#0000ff' : '#ff0000'; g.fillRect(0, 0, 64, 64);
                return {data: await createImageBitmap(c)};
            });
            const proto = WebGL2RenderingContext.prototype, original = proto.texImage2D;
            let uploads = 0;
            proto.texImage2D = function (...a) {
                if (a[a.length - 1] instanceof ImageBitmap) { uploads++; const t = performance.now(); while (performance.now() - t < 5); }
                return original.apply(this, a);
            };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:512px;height:384px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [10, 10], zoom: 1, pixelRatio: 1,
                style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 128}}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            m.jumpTo({zoom: 3});
            // (The map asks for all the tiles of the view in its next frame; the wait ends when the count is still.)
            for (let i = 0, last = -1; i < 400 && (!asked || asked !== last); i++) { last = asked; await new Promise(r => setTimeout(r, 50)); }
            const perFrame = [];
            let idle = false, running = true;
            m.once('idle', () => idle = true);
            const tick = () => { perFrame.push(uploads); uploads = 0; if (running) requestAnimationFrame(tick); };
            uploads = 0;
            requestAnimationFrame(tick);
            release();
            for (let i = 0; i < 400 && !idle; i++) await new Promise(r => setTimeout(r, 20));
            running = false;
            await new Promise(r => requestAnimationFrame(r));
            proto.texImage2D = original;
            m.remove(); el.remove(); mod.removeProtocol(name);
            return {asked, idle, total: perFrame.reduce((a, b) => a + b, 0), max: Math.max(...perFrame), frames: perFrame.filter(n => n).length};
        });
        check(`[${mode}] raster tiles that arrive together are sent to the GPU over several frames, at most 24 ms of uploads a frame (#2068)`,
            r.idle && r.total >= 16 && r.max <= 6, JSON.stringify(r));
        // remove() while raster tiles wait for their turn: the waiting images are closed and none is sent to the GPU later.
        // (All the tiles of the first view are held and then let go at once, so that none is dropped before its turn.)
        const gone = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), name = 'gone2068';
            let release, held = new Promise(r => release = r), asked = 0;
            // (The library copies an image that a protocol gives, and the copy goes to a tile worker, which sends it back to
            // the engine (#2068): the images that come back are the images that wait. A copy that went to a worker is detached.)
            const made = new Set(), copies = new Set(), back = new Set(), closed = new Set(), close = ImageBitmap.prototype.close, copy = window.createImageBitmap;
            ImageBitmap.prototype.close = function () { closed.add(this); return close.call(this); };
            window.createImageBitmap = async function (from, ...rest) { const b = await copy.call(this, from, ...rest); if (made.has(from)) copies.add(b); return b; };
            const onmessage = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage');
            Object.defineProperty(MessagePort.prototype, 'onmessage', {configurable: true, get() { return onmessage.get.call(this); },
                set(fn) { onmessage.set.call(this, fn && (e => { const b = e.data?.result?.image; if (b instanceof ImageBitmap) back.add(b); return fn(e); })); }});
            mod.addProtocol(name, async request => {
                const z = +request.url.split('/')[2], c = Object.assign(document.createElement('canvas'), {width: 64, height: 64});
                asked++; await held;
                c.getContext('2d').fillRect(0, 0, 64, 64);
                const data = await createImageBitmap(c);
                made.add(data);
                return {data};
            });
            const proto = WebGL2RenderingContext.prototype, original = proto.texImage2D;
            let uploads = 0;
            proto.texImage2D = function (...a) {
                if (a[a.length - 1] instanceof ImageBitmap) { uploads++; const t = performance.now(); while (performance.now() - t < 10); }
                return original.apply(this, a);
            };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:512px;height:384px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [10, 10], zoom: 3, pixelRatio: 1,
                style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 128}}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            for (let i = 0, last = -1; i < 400 && (!asked || asked !== last); i++) { last = asked; await new Promise(r => setTimeout(r, 50)); }
            release();
            for (let i = 0; i < 200 && Math.max(copies.size, back.size) < asked; i++) await new Promise(r => setTimeout(r, 5));
            await new Promise(r => setTimeout(r, 20)); // (the images reach the queue)
            const before = uploads;
            m.remove();
            await new Promise(r => setTimeout(r, 300));
            const after = uploads - before;
            proto.texImage2D = original; ImageBitmap.prototype.close = close; window.createImageBitmap = copy; Object.defineProperty(MessagePort.prototype, 'onmessage', onmessage);
            el.remove(); mod.removeProtocol(name);
            // (An image is open when it was neither closed nor sent to a worker: both leave it with a width of 0.)
            return {asked, made: Math.max(copies.size, back.size), sent: before, open: [...copies, ...back].filter(b => !closed.has(b) && b.width).length, after};
        });
        check(`[${mode}] remove() while raster tiles wait for the GPU closes their images and sends none later (#2068)`,
            gone.made >= 16 && gone.sent < gone.made && gone.open === 0 && gone.after === 0, JSON.stringify(gone));
    }
    // setAnisotropicFilterPitch: above that pitch (20 by default) raster tiles are filtered anisotropically, as in MapLibre
    // GL JS (#1713). The tiles have vertical stripes 4 px wide. At a pitch of 75 the far ground is squeezed from top to
    // bottom: anisotropic filtering keeps the stripes there, and filtering with mipmaps alone (a pitch of 80 set) blurs
    // them to gray. The check compares the contrast across rows of the far ground; the browsers of the tests have the extension.
    await fresh(async () => {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const name = 'aniso1713' + mode;
            mod.addProtocol(name, async () => {
                const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#000';
                for (let x = 0; x < 256; x += 8) g.fillRect(x, 0, 4, 256);
                return {data: await createImageBitmap(c)};
            });
            const contrast = async m => {
                const blob = await Promise.race([m.toBlob(), new Promise(r => setTimeout(r, 8000))]);
                if (!blob) return -1;
                const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                let sum = 0, n = 0;
                for (const f of [0.3, 0.35, 0.4]) {
                    const row = g.getImageData(0, Math.round(bmp.height * f), bmp.width, 1).data, v = [];
                    for (let i = 0; i < row.length; i += 4) v.push(row[i]);
                    const mean = v.reduce((a, b) => a + b, 0) / v.length;
                    sum += Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length); n++;
                }
                return Math.round(sum / n);
            };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 3, pitch: 75, maxPitch: 85,
                style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            out.pitch = m.getAnisotropicFilterPitch();
            out.on = await contrast(m);
            out.set = m.setAnisotropicFilterPitch(80) === m && m.getAnisotropicFilterPitch();
            out.off = await contrast(m);
            out.reset = m.setAnisotropicFilterPitch(null).getAnisotropicFilterPitch();
            try { m.setAnisotropicFilterPitch(200); } catch (e) { out.error = e.message; }
            m.remove(); el.remove(); mod.removeProtocol(name);
            return out;
        }, mode);
        check(`[${mode}] setAnisotropicFilterPitch: raster tiles are filtered anisotropically above the pitch (20 by default), and a pitch above 180 throws (#1713)`,
            r.pitch === 20 && r.set === 80 && r.reset === 20 && r.on > r.off + 10 && r.error === '[map-jr-gl] E2011 https://map-jr.org/e/2011 pitch=200', JSON.stringify(r));
    });
    // With 3D terrain, the picture of the ground (the drape) is filtered anisotropically at any pitch, as in MapLibre GL
    // JS (#2017). The stripes of the check above lie on flat terrain at a pitch of 75: the far ground keeps its contrast,
    // where the same tiles with mipmaps alone (no terrain, setAnisotropicFilterPitch(80)) blur to gray.
    await fresh(async () => {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const name = 'aniso2017' + mode;
            mod.addProtocol(name, async () => {
                const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#000';
                for (let x = 0; x < 256; x += 8) g.fillRect(x, 0, 4, 256);
                return {data: await createImageBitmap(c)};
            });
            const contrast = async m => {
                const blob = await Promise.race([m.toBlob(), new Promise(r => setTimeout(r, 8000))]);
                if (!blob) return -1;
                const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                let sum = 0, n = 0;
                for (const f of [0.3, 0.35, 0.4]) {
                    const row = g.getImageData(0, Math.round(bmp.height * f), bmp.width, 1).data, v = [];
                    for (let i = 0; i < row.length; i += 4) v.push(row[i]);
                    const mean = v.reduce((a, b) => a + b, 0) / v.length;
                    sum += Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length); n++;
                }
                return Math.round(sum / n);
            };
            const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), d = dem.getContext('2d');
            d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 3, pitch: 75, maxPitch: 85,
                style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 256},
                    dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}},
                terrain: {source: 'dem'}, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            try {
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                out.terrain = !!m.getTerrain();
                out.drape = await contrast(m);
                m.setTerrain(null).setAnisotropicFilterPitch(80);
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                out.mipmaps = await contrast(m);
            } finally { m.remove(); el.remove(); mod.removeProtocol(name); }
            return out;
        }, mode);
        check(`[${mode}] 3D terrain: the drape is filtered anisotropically, so the far ground of a pitch of 75 keeps its contrast (#2017)`,
            r.terrain && r.drape > r.mipmaps + 10, JSON.stringify(r));
    });
    // With 3D terrain, the raster tiles of a world copy are drawn into the pictures of the ground of that copy. A view
    // centered on the antimeridian has the world of wrap 0 on the left and the copy of wrap 1 on the right: both are red.
    // (The tiles of the copy fell a world beside its pictures, which stayed empty: the relief of Natural Earth showed on
    // one side of the antimeridian only.)
    await fresh(async () => {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const name = 'copies' + mode;
            mod.addProtocol(name, async () => {
                const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
                g.fillStyle = '#f00'; g.fillRect(0, 0, 256, 256);
                return {data: await createImageBitmap(c)};
            });
            const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), d = dem.getContext('2d');
            d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [180, 0], zoom: 1, pixelRatio: 1,
                style: {version: 8, sources: {r: {type: 'raster', tiles: [name + '://{z}/{x}/{y}'], tileSize: 256},
                    dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}},
                terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'r', type: 'raster', source: 'r', paint: {'raster-fade-duration': 0}}]}});
            try {
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const blob = await Promise.race([m.toBlob(), new Promise(r => setTimeout(r, 8000))]);
                if (!blob) return {blob: false};
                const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                const at = f => [...g.getImageData(Math.round(bmp.width * f), bmp.height >> 1, 1, 1).data.slice(0, 3)].join();
                return {terrain: !!m.getTerrain(), left: at(0.25), right: at(0.75)};
            } finally { m.remove(); el.remove(); mod.removeProtocol(name); }
        }, mode);
        check(`[${mode}] 3D terrain: the raster tiles of a world copy are drawn on the ground of that copy`,
            r.terrain && r.left === '255,0,0' && r.right === '255,0,0', JSON.stringify(r));
    });
    // Maputnik reads the source layers of each vector source from `map.style.tileManagers[id]._source.vectorLayerIds`
    // (`sourceCaches` in MapLibre GL JS 5), which come from `vector_layers` of the TileJSON (#766).
    await fresh(async () => {
        await page.route('**/test-766.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({tilejson: '2.2.0', tiles: [new URL('/t766/{z}/{x}/{y}.pbf', page.url()).href], vector_layers: [{id: 'roads', fields: {}}, {id: 'water', fields: {}}]})}));
        await page.route(/\/t766\//, route => route.fulfill({status: 404}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1,
                style: {version: 8, sources: {v: {type: 'vector', url: '/test-766.json'}, g: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: []}});
            m.on('error', () => {});
            await new Promise(r => { m.once('load', r); setTimeout(r, 5000); });
            const gr = () => { const x = m.style.projection.subdivisionGranularity; return [x.tile.getGranularityForZoomLevel(0), x.tile.getGranularityForZoomLevel(3), x.fill.getGranularityForZoomLevel(9), x.circle]; };
            const merc = gr(); m.setProjection({type: 'globe'}); const globe = gr();
            const s = m.style, out = {merc, globe, ids: Object.keys(s.tileManagers).sort(), layers: s.tileManagers.v?._source.vectorLayerIds, geo: s.tileManagers.g?._source.vectorLayerIds, same: s.sourceCaches === s.tileManagers};
            m.remove(); el.remove();
            return out;
        }, mode);
        await page.unroute('**/test-766.json'); await page.unroute(/\/t766\//);
        check(`[${mode}] compat map.style.tileManagers gives the vector_layers ids of each vector source (#766)`,
            r.ids.join() === 'g,v' && r.layers?.join() === 'roads,water' && r.geo === undefined && r.same, JSON.stringify(r));
        // The example page "Add a custom layer with tiles to a globe" reads map.style.projection.subdivisionGranularity (#1453).
        check(`[${mode}] compat map.style.projection.subdivisionGranularity has the values of MapLibre GL JS (#1453)`,
            r.merc.join() === '1,1,1,1' && r.globe.join() === '128,32,2,3', JSON.stringify(r));
    });
    // svelte-maplibre-gl reads `map.style._loaded` before the style has loaded, and the camera in `map.transform` (and
    // `getTransformForUpdate()`) on each `move` (#1375).
    await fresh(async () => {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [10, 20], zoom: 3, style: {version: 8, sources: {}, layers: []}});
            const before = {style: !!m.style, loaded: m.style?._loaded};
            await new Promise(r => { m.once('load', r); setTimeout(r, 5000); });
            m.jumpTo({center: [11, 21], zoom: 4, bearing: 30, pitch: 20, padding: {top: 5}});
            const t = m.getTransformForUpdate(), u = m._getTransformForUpdate();
            const out = {before, loaded: m.style._loaded, center: [t.center.lng, t.center.lat], zoom: t.zoom, bearing: t.bearing, pitch: t.pitch, roll: t.roll, elevation: t.elevation,
                padA: t.isPaddingEqual({top: 5}), padB: t.isPaddingEqual(5), same: u.zoom === t.zoom && m.transform.zoom === 4, stopped: m._stop(true) === m};
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] compat map.style exists before the style has loaded, and map.transform has the camera (#1375)`,
            r.before.style && r.before.loaded === false && r.loaded === true && r.center.join() === '11,21' && r.zoom === 4 && r.bearing === 30 && r.pitch === 20 && r.roll === 0
            && r.elevation === 0 && r.padA && !r.padB && r.same && r.stopped, JSON.stringify(r));
    });
    // The other members of a source of the compat entry: the cluster options and the bounds of a GeoJSON source, and
    // `reload` and the values of the TileJSON of a tile source (#566).
    await fresh(async () => {
        await page.route('**/test-566.json', route => route.fulfill({contentType: 'application/json', body: JSON.stringify({tilejson: '2.2.0', tiles: [new URL('/t566/{z}/{x}/{y}.png', page.url()).href], minzoom: 1, maxzoom: 9})}));
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
        await page.route(/\/t566\//, route => route.fulfill({contentType: 'image/png', body: png}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const point = (lng, lat) => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat, 5, 7]}});
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [20, 20], zoom: 2,
                transformRequest: url => { asked.push(url.replace(location.origin, '')); return {url}; },
                style: {version: 8, sources: {
                    r: {type: 'raster', url: '/test-566.json', tileSize: 256},
                    g: {type: 'geojson', cluster: true, data: {type: 'FeatureCollection', features: [point(20, 20), point(20.001, 20.002), point(19.997, 20.001)]}},
                }, layers: [{id: 'r', type: 'raster', source: 'r'}, {id: 'g', type: 'circle', source: 'g', paint: {'circle-radius': 10}}]}});
            m.on('error', () => {});
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            const tiles = () => asked.filter(u => u.startsWith('/t566/')).length;
            const found = async () => { let f = []; for (let i = 0; i < 40 && !f.length; i++) { await new Promise(r => setTimeout(r, 100)); f = await m.queryRenderedFeatures({layers: ['g']}); } return f; };
            const shown = async () => (await found()).map(f => f.properties.point_count ?? 1);
            await idle();
            const g = m.getSource('g'), before = {options: g.getClusterOptions(), shown: await shown(), zoom: await g.getClusterExpansionZoom((await found())[0]?.properties.cluster_id).catch(e => e.message)};
            const promise = g.setClusterOptions({cluster: false, clusterRadius: 20});
            await promise;
            await idle();
            for (let i = 0; i < 40 && (await shown()).length < 3; i++) await new Promise(r => setTimeout(r, 100));
            const g2 = m.getSource('g'), after = {options: g2.getClusterOptions(), shown: await shown(), spec: m.getStyle().sources.g.cluster, zoom: await g2.getClusterExpansionZoom(1).catch(e => e.message)};
            const bounds = (await g2.getBounds()).toArray();
            const message = await g2.setClusterOptions(true).catch(e => e.message);
            const t = m.getSource('r'), had = tiles(), loaded = t.loaded(), serialized = t.serialize();
            const result = t.reload();
            await idle();
            const out = {before, after, bounds, message, isPromise: promise instanceof Promise, had, again: tiles(), loaded, serialized, result,
                minzoom: t.minzoom, maxzoom: t.maxzoom, tiles: t.tiles, geoLoaded: g2.loaded(), geoSerialized: Object.keys(g2.serialize()).sort().join()};
            m.remove(); el.remove();
            return out;
        }, mode);
        // (The route of the tiles stays, as for #255 above.)
        await page.unroute('**/test-566.json');
        check(`[${mode}] GeoJSON source: setClusterOptions builds the clusters again, getClusterOptions gives the options, and getBounds gives the bounds of the data`,
            r.isPromise && JSON.stringify(r.before.options) === '{"cluster":true,"clusterMaxZoom":17,"clusterRadius":50}' && r.before.shown.join() === '3' && r.before.zoom > 2
            && JSON.stringify(r.after.options) === '{"cluster":false,"clusterMaxZoom":17,"clusterRadius":20}' && r.after.shown.join() === '1,1,1' && r.after.spec === false && /no clusters/.test(r.after.zoom)
            && JSON.stringify(r.bounds) === '[[19.997,20],[20.001,20.002]]' && r.message === '[map-jr-gl] E566 https://map-jr.org/e/566 id="g"' && r.geoLoaded && r.geoSerialized === 'cluster,clusterRadius,data,type', JSON.stringify(r));
        check(`[${mode}] raster source: reload loads the tiles again, and the source has the zoom range and the tiles of its TileJSON`,
            r.had > 0 && r.again > r.had && r.result === undefined && r.loaded && r.minzoom === 1 && r.maxzoom === 9 && /\/t566\/\{z\}/.test(r.tiles?.[0]) && JSON.stringify(r.serialized) === '{"type":"raster","url":"/test-566.json","tileSize":256}', JSON.stringify(r));
    });
    // The coarse overview tiles (zoom 11 for a view at zoom 14.3) are not drawn while the tiles of the view are there.
    // Their arrival does not place the labels again: the map fires no second `idle`, and before the first `idle` it
    // does not wait for another placement. They are requested only after the first `idle` (#326).
    await fresh(async () => {
        let late = 0, first = 0;
        const slow = async r => { first ||= Date.now(); await new Promise(res => setTimeout(res, 2000)); late++; r.continue(); };
        await page.route('**/tiles/11/**', slow);
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:1000px;height:700px'}));
            // (A view with many labels: their fade keeps frames coming after the overview is requested.)
            const m = new mod.Map({container: el, renderer: mode, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14.3, attributionControl: false});
            window.overview = {m, el, idles: 0};
            m.on('idle', () => { window.overview.idles++; window.overview.at ||= Date.now(); });
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        }, mode);
        for (let i = 0; i < 100 && !late; i++) await page.waitForTimeout(100);
        await page.waitForTimeout(1500); // (the tiles arrive and are built, and a frame would place the labels)
        const {idles, at} = await page.evaluate(() => { const {m, el, idles, at} = window.overview; m.remove(); el.remove(); return {idles, at}; });
        await page.unroute('**/tiles/11/**', slow);
        // (A first request up to one worker frame before the page gets `idle` passes: the worker sends `idle` after its
        // frame has gone to the page, and its next frame, which requests the overview, can run first (#555, #756,
        // src/engine/engine.ts:1753-1762). Both times are `Date.now()` of one machine (#789).)
        check(`[${mode}] the overview tiles are requested after the first idle and arrive with no second idle`, late > 0 && idles === 1 && at > 0 && first >= at - 50,
            `idle events=${idles}, late tiles=${late}, first request ${first - at} ms after the first idle`);
    });
    // A map that never becomes idle (here one that keeps rotating from the start) still requests its overview tiles (#326).
    await fresh(async () => {
        let asked = 0;
        const count = r => { asked++; r.continue(); };
        await page.route('**/tiles/11/**', count);
        await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const m = new mod.Map({container: el, renderer: mode, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14.3, attributionControl: false});
            m.easeTo({bearing: 170, duration: 60000, easing: t => t});
            window.spinning = {m, el, idles: 0};
            m.on('idle', () => window.spinning.idles++);
        }, mode);
        for (let i = 0; i < 150 && !asked; i++) await page.waitForTimeout(100);
        const idles = await page.evaluate(() => { const {m, el, idles} = window.spinning; m.remove(); el.remove(); return idles; });
        await page.unroute('**/tiles/11/**', count);
        check(`[${mode}] a map that keeps moving from the start still requests its overview tiles`, asked > 0 && idles === 0, `requests=${asked}, idle events=${idles}`);
    });
    // After the first idle, a move to another overview tile requests that tile while the tiles of the view are still on
    // their way, so that the new area shows blurry map and not the background (#360).
    await fresh(async () => {
        const held = [], hold = r => { held.push(r); };
        let asked = 0;
        const count = r => { asked++; r.continue(); };
        // (The check needs the first `idle`. Under load, a worker that shows no frame in its first 5 s counts as one
        // without a WebGL context, and the map starts again on the main thread (#119): the first `idle` then came after 22
        // and 28 s, and with a wait of 15 s the move came before it and requested no overview (#3581).)
        const idle = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const m = new mod.Map({container: el, renderer: mode, style: '/style.json', center: [-74.0065, 40.7085], zoom: 14.3, attributionControl: false});
            window.moved = {m, el};
            const start = Date.now();
            return await new Promise(r => { m.once('idle', () => r(Date.now() - start)); setTimeout(() => r(null), 60000); });
        }, mode);
        // (The view at -73.80 is in the overview tile 11/604/769; the start is in 11/602/769.)
        await page.route('**/tiles/14/**', hold);
        await page.route('**/tiles/11/604/**', count);
        await page.evaluate(() => window.moved.m.jumpTo({center: [-73.80, 40.7085]}));
        for (let i = 0; i < 50 && !asked; i++) await page.waitForTimeout(100);
        await page.unroute('**/tiles/11/604/**', count);
        await page.unroute('**/tiles/14/**', hold);
        for (const r of held) r.continue().catch(() => {});
        await page.evaluate(() => { const {m, el} = window.moved; m.remove(); el.remove(); });
        check(`[${mode}] after the first idle, a move requests the new overview tile before the tiles of the view arrive`, idle !== null && asked > 0 && held.length > 0, `first idle after ${idle} ms, overview requests=${asked}, held tiles=${held.length}`);
    });
}
