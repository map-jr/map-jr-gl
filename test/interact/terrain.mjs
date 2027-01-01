// The checks of 3D terrain on the demo map: drags, and turning it on and off. test/interact.mjs runs them in each
// renderer, on the page of the demo (see docs/development.md).
import {out, check, idle} from './setup.mjs';

export default async function terrain({page, mode}) {
    // 3D terrain, as people use it: a dragged point of ground stays under the pointer on a tilted map, and nothing
    // moves once the drag is over.
    await page.evaluate(() => { const m = window.map; m.jumpTo({center: [7.70, 45.99], zoom: 12, bearing: 20, pitch: 60}); m.setTerrain({source: 'dem', exaggeration: 1.5}); });
    await page.waitForTimeout(500);
    await idle(page);
    const from = {x: 640, y: 420}, held = await page.evaluate(q => window.map.unproject(q), from);
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    for (let i = 1; i <= 12; i++) { await page.mouse.move(from.x - i * 10, from.y - i * 5); await page.waitForTimeout(25); }
    // The worker may still be applying the last moves (software rendering is slow). With 3D terrain the camera of the
    // page is the one that the engine reports after it draws a frame, and on a loaded runner a frame can take longer
    // than any fixed quiet interval (#2619). The check waits for the value that it measures: the held point under the
    // pointer in two readings in a row, or 15 seconds.
    const during = await page.evaluate(async ([q, want]) => {
        let at = window.map.project([q.lng, q.lat]), near = 0;
        for (let i = 0; i < 100 && near < 2; i++) {
            await new Promise(r => setTimeout(r, 150));
            at = window.map.project([q.lng, q.lat]);
            near = Math.hypot(at.x - want.x, at.y - want.y) < 1.5 ? near + 1 : 0;
        }
        return at;
    }, [held, {x: from.x - 120, y: from.y - 60}]);
    await page.mouse.up();
    await page.waitForTimeout(1500);
    const peakAt = () => page.evaluate(() => window.map.project([7.6586, 45.9763]));
    const rest1 = await peakAt(); await page.waitForTimeout(1500); const rest2 = await peakAt();
    check(`[${mode}] 3D terrain: a dragged point stays under the pointer, and the view is still afterwards`,
        Math.hypot(during.x - (from.x - 120), during.y - (from.y - 60)) < 1.5 && Math.hypot(rest1.x - rest2.x, rest1.y - rest2.y) < 0.5, JSON.stringify({during, rest1, rest2}));
    // A drag over ground whose elevation tiles have not arrived (a slow connection) must still move the map, at each
    // step. (Reported from an iPhone: the map stopped panning at a tile with no terrain yet.)
    const slow = /mapterhorn/, late = async route => { await new Promise(r => setTimeout(r, 2500)); route.continue().catch(() => {}); };
    await page.route(slow, late);
    await page.evaluate(() => window.map.jumpTo({center: [8.45, 46.55], zoom: 12, bearing: 20, pitch: 60})); // ground that is not loaded
    await page.waitForTimeout(400);
    const centres = [];
    for (let k = 0; k < 3; k++) {
        await page.mouse.move(500, 200); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(500 + i * 4, 200 + i * 20); await page.waitForTimeout(30); }
        // (A slow test machine draws these frames slowly: the centre is read when it has changed, or after 3 seconds.)
        const last = centres[k - 1] ?? [8.45, 46.55];
        await page.waitForFunction(([lng, lat]) => { const c = window.map.getCenter(); return Math.hypot(c.lng - lng, c.lat - lat) > 0.01; }, last, {timeout: 3000, polling: 50}).catch(() => {});
        await page.waitForTimeout(250);
        centres.push(await page.evaluate(() => { const c = window.map.getCenter(); return [c.lng, c.lat]; }));
        await page.mouse.up(); await page.waitForTimeout(300);
    }
    await page.unroute(slow, late);
    // Each drag pulls the far ground towards the viewer by a good part of the view: the centre goes on each time.
    const moved = centres.map((c, i) => Math.hypot(c[0] - (i ? centres[i - 1][0] : 8.45), c[1] - (i ? centres[i - 1][1] : 46.55)));
    check(`[${mode}] 3D terrain: a drag moves the map over ground whose elevation has not arrived`, moved.every(d => d > 0.01), JSON.stringify(moved.map(d => +d.toFixed(4))));
    await idle(page).catch(() => {});
    await page.evaluate(() => window.map.setTerrain(null));
    // 3D terrain: the ground rises, so a summit's label position moves up the screen once the map is tilted.
    const terrain = await page.evaluate(async () => {
        const m = window.map, peak = [7.6586, 45.9763];
        m.jumpTo({center: [7.70, 45.99], zoom: 12, bearing: 0, pitch: 60});
        const flat = m.project(peak);
        m.setTerrain({source: 'dem', exaggeration: 1});
        for (let i = 0; i < 300 && !(m.areTilesLoaded() && i > 20); i++) await new Promise(r => setTimeout(r, 100));
        const centre = m.project(m.getCenter()), size = m.getContainer().getBoundingClientRect();
        // On the raised ground a summit appears higher up the screen, and screen points convert both ways.
        const lifted = m.project(peak), ground = m.unproject({x: 600, y: 300}), again = m.project(ground);
        const out = {on: m.getTerrain()?.source, lift: flat.y - lifted.y, roundTrip: Math.hypot(again.x - 600, again.y - 300), centre, mid: [size.width / 2, size.height / 2], loaded: m.areTilesLoaded()};
        m.setTerrain(null);
        m.jumpTo({pitch: 0});
        return {...out, off: m.getTerrain(), flat};
    });
    check(`[${mode}] 3D terrain turns on and off, keeping the map centre in the middle`, terrain.on === 'dem' && terrain.off === null && terrain.loaded && terrain.lift > 30 && terrain.roundTrip < 1 && Math.abs(terrain.centre.x - terrain.mid[0]) < 0.5 && Math.abs(terrain.centre.y - terrain.mid[1]) < 0.5, JSON.stringify(terrain));
    // #4300: with 3D terrain, the labels of a vector tile that arrives show in the same frame as its fills, which are
    // drawn into the picture of the ground tile. The tile of `u` arrives first, so that the picture has just been made,
    // and the tile of `v` (red water, blue labels) 150 ms later, while the tile of `w` never comes: the picture is not
    // complete, and a picture that is not complete waited up to half a second before it was made again. Each frame
    // counts the red and the blue pixels. (The page reads the canvas of the main renderer in the event `render`, and
    // that of a worker in its own frames.)
    {
        const tag = Math.random().toString(36).slice(2);
        let release, releaseU;
        const held = new Promise(r => release = r), heldU = new Promise(r => releaseU = r);
        const v = new RegExp('/tiles/0/0/0\\.pbf\\?v' + tag + '$'), u = new RegExp('/tiles/0/0/0\\.pbf\\?u' + tag + '$'), never = new RegExp('/never/' + tag + '/');
        const later = async route => { await held; route.continue().catch(() => {}); }, laterU = async route => { await heldU; route.continue().catch(() => {}); }, none = () => {};
        await page.route(v, later); await page.route(u, laterU); await page.route(never, none);
        const ended = page.waitForEvent('requestfailed', {predicate: r => never.test(r.url()), timeout: 40000}).catch(() => {});
        const run = page.evaluate(async ([mode, tag]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:100'}));
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), x = c.getContext('2d');
            x.fillStyle = 'rgb(128,0,0)'; x.fillRect(0, 0, 256, 256); // flat ground at 0 m (terrarium)
            const tiles = q => [location.origin + '/tiles/{z}/{x}/{y}.pbf?' + q + tag];
            const style = {version: 8, terrain: {source: 'dem', exaggeration: 1},
                sources: {v: {type: 'vector', tiles: tiles('v'), maxzoom: 0}, u: {type: 'vector', tiles: tiles('u'), maxzoom: 0}, w: {type: 'vector', tiles: [location.origin + '/never/' + tag + '/{z}/{x}/{y}.pbf'], maxzoom: 0},
                    dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 0}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'water', type: 'fill', source: 'v', 'source-layer': 'water', paint: {'fill-color': '#f00'}},
                    {id: 'other', type: 'line', source: 'u', 'source-layer': 'water', paint: {'line-color': '#0f0'}},
                    {id: 'never', type: 'line', source: 'w', 'source-layer': 'water'},
                    {id: 'names', type: 'symbol', source: 'v', 'source-layer': 'place', layout: {'text-field': 'XXXXXXXX', 'text-size': 24, 'text-allow-overlap': true, 'text-ignore-placement': true}, paint: {'text-color': '#00f'}}]};
            const m = new mod.Map({container: el, style, center: [0, 20], zoom: 1, renderer: mode, attributionControl: false, fadeDuration: 0});
            const cv = Object.assign(document.createElement('canvas'), {width: 100, height: 75}), cx = cv.getContext('2d', {willReadFrequently: true}), frames = [];
            const sample = () => {
                cx.clearRect(0, 0, 100, 75); cx.drawImage(m.getCanvas(), 0, 0, 100, 75);
                const d = cx.getImageData(0, 0, 100, 75).data;
                let water = 0, text = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 80 && d[i + 2] < 80) water++; else if (d[i] < 80 && d[i + 1] < 80 && d[i + 2] > 200) text++;
                frames.push([water, text]);
            };
            let done = false;
            m.on('render', () => { if (!done && m.renderer !== 'worker') sample(); });
            const tick = () => { if (done) return; if (m.renderer === 'worker') sample(); requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
            await new Promise(r => setTimeout(r, 2500)); // the elevation tile is there and the first picture is made
            window.go4300 = true;
            // (The frames are counted for 3 seconds, and then until a frame has the water and the labels, up to 20 seconds: a
            // slow runner (Firefox on Windows, #4352) drew the tile later than 3 seconds after it arrived.)
            const start = performance.now();
            const whole = () => { const f = frames.at(-1); return f && f[0] > 1000 && f[1] > 100; };
            while (performance.now() - start < 20000 && (performance.now() - start < 3000 || !whole())) await new Promise(r => setTimeout(r, 100));
            done = true;
            const out = {frames, renderer: m.renderer, ms: Math.round(performance.now() - start)};
            m.remove(); el.remove();
            return out;
        }, [mode, tag]);
        const go = await page.waitForFunction(() => window.go4300, null, {timeout: 20000}).then(() => true, () => false);
        releaseU(); await new Promise(r => setTimeout(r, 150)); release();
        const result = await run.catch(e => String(e)), frames = result?.frames ?? result;
        await page.evaluate(() => { window.go4300 = false; });
        // (The removal of the map ends the request that has no answer, #5742. Without a route it would go to the server.)
        await Promise.race([ended, new Promise(r => setTimeout(r, 5000))]);
        await page.unroute(v, later); await page.unroute(u, laterU); await page.unroute(never, none);
        const bad = Array.isArray(frames) ? frames.filter(([water, text]) => text > 20 && water < 50).length : -1, last = Array.isArray(frames) ? frames.at(-1) : frames;
        check(`[${mode}] 3D terrain: the labels of a vector tile that arrives show in the same frame as its fills, also while the picture of the ground tile waits for more data (#4300)`,
            go && bad === 0 && last?.[0] > 1000 && last?.[1] > 100, JSON.stringify({go, bad, frames: Array.isArray(frames) ? frames.length : 0, last, renderer: result?.renderer, ms: result?.ms}));
    }
    // #5996: with 3D terrain a changed paint value shows on the ground at `idle`, also with the default transition, as on a map
    // without terrain. Before, the pictures of the ground were made at the start of the transition and kept the old value, as in
    // MapLibre GL JS 6.23. Each step changes one value and compares five points with a map without terrain (`off`: the largest
    // difference), and `moved` is how much the points changed. The main renderer also counts the pictures, up to `idle` and after it.
    {
        const r = await page.evaluate(async renderer => {
            const [compat, {createMap}] = await Promise.all([import('/dist/map-jr-gl-maplibre-compat.js'), import('/dist/map-jr-gl.js')]);
            const wait = ms => new Promise(r => setTimeout(r, ms)), W = 300, H = 300;
            const image = paint => { const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}); paint(c.getContext('2d')); return c.toDataURL('image/png'); };
            const plain = color => image(g => { g.fillStyle = color; g.fillRect(0, 0, 256, 256); });
            // (Terrain at 0 m, and for the relief another source, whose ground falls 65 km to the east in each tile.)
            const slope = image(g => { for (let x = 0; x < 256; x++) { g.fillStyle = `rgb(${255 - x},0,0)`; g.fillRect(x, 0, 1, 256); } });
            const box = (x, y, w, h) => ({type: 'geojson', data: {type: 'Polygon', coordinates: [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]]}});
            const style = (ground, projection) => ({version: 8, projection: {type: projection}, ...ground && {terrain: {source: 'dem'}}, sources: {
                dem: {type: 'raster-dem', tiles: [plain('rgb(128,0,0)')], encoding: 'terrarium', tileSize: 256, maxzoom: 4}, slope: {type: 'raster-dem', tiles: [slope], encoding: 'terrarium', tileSize: 256, maxzoom: 4},
                photo: {type: 'raster', tiles: [plain('rgb(0,200,0)')], tileSize: 256, maxzoom: 4}, fill: box(2, 2, 5, 5), road: {type: 'geojson', data: {type: 'LineString', coordinates: [[-10, -4], [-1, -4]]}}, dot: {type: 'geojson', data: {type: 'Point', coordinates: [-4, 4]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'height', type: 'color-relief', source: 'slope', paint: {'color-relief-color': ['interpolate', ['linear'], ['elevation'], -32768, '#00f', 32768, '#00f'], 'color-relief-opacity': 0.2}},
                {id: 'photo', type: 'raster', source: 'photo', paint: {'raster-opacity': 0.2, 'raster-fade-duration': 0}},
                {id: 'relief', type: 'hillshade', source: 'slope', paint: {'hillshade-exaggeration': 0.5, 'hillshade-shadow-color': '#000', 'hillshade-highlight-color': '#000', 'hillshade-accent-color': '#000'}},
                {id: 'fill', type: 'fill', source: 'fill', paint: {'fill-color': '#f00', 'fill-antialias': false}}, {id: 'road', type: 'line', source: 'road', paint: {'line-color': '#f00', 'line-width': 40}},
                {id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 20, 'circle-color': '#f00'}}]});
            const P = WebGL2RenderingContext.prototype, mipmap = P.generateMipmap, out = {};
            let pictures = 0, counted;
            P.generateMipmap = function (...a) { if (this.canvas === counted) pictures++; return mipmap.apply(this, a); };
            // (`next`: the next `idle`. `idles` counts them.)
            const open = async (make, ground, projection) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:60`}));
                const m = {idles: 0, waits: []}, idle = () => { m.idles++; for (const ok of m.waits.splice(0)) ok(); };
                m.next = () => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no idle within 30 s')), 30000); m.waits.push(() => { clearTimeout(t); ok(); }); });
                Object.assign(m, make(el, style(ground, projection), idle));
                m.gone = () => { m.map.remove?.(); m.map.destroy?.(); el.remove(); };
                await m.next();
                m.canvas = el.querySelector('canvas');
                return m;
            };
            const g = Object.assign(document.createElement('canvas'), {width: W, height: H}).getContext('2d', {willReadFrequently: true});
            // The ground alone, the fill, the line and the place that the fill moves to and the circle, read in the frame that draws them.
            const points = image => { g.drawImage(image, 0, 0, W, H); return [[150, 150], [230, 60], [60, 241], [230, 170], [59, 59]].flatMap(([x, y]) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3)); };
            const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
            const scene = async (name, make, projection, steps) => {
                const maps = [];
                try {
                    for (const ground of [true, false]) maps.push(await open(make, ground, projection));
                    const [m, flat] = maps;
                    counted = m.canvas;
                    let before = await flat.read();
                    for (const [step, change] of Object.entries(steps)) {
                        await wait(300);
                        pictures = m.idles = 0;
                        const rest = Promise.all(maps.map(m => m.next()));
                        await Promise.all(maps.map(m => change(m.map)));
                        await rest;
                        const made = pictures;
                        await wait(500);
                        const idles = m.idles, late = pictures - made, want = await flat.read();
                        // (Read again for up to 3 s: a frame of the worker can reach the page late. The old value stays for good.)
                        let off = 255;
                        for (const end = performance.now() + 3000; off > 6 && performance.now() < end;) off = apart(await m.read(), want);
                        out[`${name}: ${step}`] = {off, moved: apart(want, before), made, late, idles};
                        before = want;
                    }
                } catch (e) { out[`${name}: error`] = String(e.message); }
                counted = undefined;
                for (const m of maps) m.gone();
            };
            const view = {center: [0, 0], zoom: 4}, set = (id, key, value) => m => { m.setPaintProperty(id, key, value); };
            const make = (container, style, idle) => {
                const map = new compat.Map({container, style, ...view, renderer, attributionControl: false, fadeDuration: 0});
                map.on('idle', idle);
                return {map, read: () => new Promise(ok => { map.once('render', () => ok(points(map.getCanvas()))); map.triggerRepaint(); })};
            };
            // (The main API: `paint` is an update() with the changed layer.)
            const makeMain = (el, style, idle) => {
                const map = createMap(el, {style, initialView: view, renderer});
                map.state.subscribe(s => s.idle, on => { if (on) idle(); });
                map.paint = (id, paint) => { style = {...style, layers: style.layers.map(l => l.id === id ? {...l, paint: {...l.paint, ...paint}} : l)}; map.update({style, initialView: view, renderer}); };
                return {map, read: async () => points(await createImageBitmap(await map.toBlob()))};
            };
            await scene('compat', make, 'mercator', {
                background: set('bg', 'background-color', '#f0f'), 'color-relief': set('height', 'color-relief-opacity', 0.7), raster: set('photo', 'raster-opacity', 0.6),
                hillshade: m => { for (const k of ['shadow', 'highlight', 'accent']) m.setPaintProperty('relief', `hillshade-${k}-color`, '#fff'); },
                fill: set('fill', 'fill-color', '#00f'), line: set('road', 'line-color', '#00f'), translate: set('fill', 'fill-translate', [0, 110]),
                replaced: async m => { m.setPaintProperty('fill', 'fill-color', '#ff0'); await wait(100); m.setPaintProperty('fill', 'fill-color', '#0ff'); },
                delay: m => { m.setPaintProperty('fill', 'fill-color-transition', {duration: 200, delay: 400}); m.setPaintProperty('fill', 'fill-color', '#f00'); },
                'delay alone': m => { m.setPaintProperty('fill', 'fill-color-transition', {duration: 0, delay: 400}); m.setPaintProperty('fill', 'fill-color', '#0f0'); },
                circle: set('dot', 'circle-color', '#00f'),
                'no transition': m => { m.setPaintProperty('fill', 'fill-color-transition', {duration: 0}); m.setPaintProperty('fill', 'fill-color', '#000'); },
            });
            await scene('globe', make, 'globe', {fill: set('fill', 'fill-color', '#00f'), background: set('bg', 'background-color', '#ff0')});
            await scene('update()', makeMain, 'mercator', {fill: m => m.paint('fill', {'fill-color': '#00f'}), background: m => m.paint('bg', {'background-color': '#ff0'})});
            P.generateMipmap = mipmap;
            return out;
        }, mode);
        const steps = Object.entries(r), one = r['compat: no transition']?.made;
        check(`[${mode}] 3D terrain: a changed paint value of each layer type shows on the ground at idle, as without terrain, with a transition, a delay and a replaced change, on the globe and with update() (#5996)`,
            steps.length === 16 && steps.every(([, v]) => v.off <= 6 && v.moved > 25), JSON.stringify(Object.fromEntries(steps.map(([k, v]) => [k, v.off === undefined ? v : [v.off, v.moved]]))));
        // (Two times for a delay and a replaced change, which also draw the value before, and for a translate, which waits for the tiles around.)
        if (mode === 'main') check('[main] 3D terrain: a transition draws each picture of the ground once, none after idle, and the map is idle once (#5996)',
            one > 0 && steps.every(([k, v]) => v.late === 0 && v.idles === 1 && (k === 'compat: circle' ? v.made === 0 : v.made > 0) && (!k.startsWith('compat') || v.made <= one * (/translate|replaced|delay/.test(k) ? 2 : 1))), JSON.stringify(Object.fromEntries(steps.map(([k, v]) => [k, [v.made, v.late, v.idles]]))));
    }
    // #6023: with 3D terrain on a map at rest, a changed paint value shows on the whole ground in one frame. Before, two ground tiles
    // in each frame took the new color. Each drawn frame is read at 48 points. A change of a circle, a symbol
    // and a fill-extrusion layer draws none of the pictures of the ground (`above`, counted in the main renderer, #6004).
    {
        const r = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const flat = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), c = flat.getContext('2d');
            c.fillStyle = 'rgb(128,0,0)'; c.fillRect(0, 0, 256, 256);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:700px;z-index:60'}));
            const map = new Map({container: el, renderer, center: [0, 0], zoom: 4.9, attributionControl: false, fadeDuration: 0, style: {version: 8, terrain: {source: 'dem'},
                sources: {dem: {type: 'raster-dem', tiles: [flat.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 4}, dot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00', 'background-color-transition': {duration: 0}}}, {id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 1, 'circle-color': '#f00', 'circle-opacity': 0, 'circle-radius-transition': {duration: 0}}},
                    {id: 'name', type: 'symbol', source: 'dot', layout: {'text-field': ''}}, {id: 'house', type: 'fill-extrusion', source: 'dot'}]}});
            await new Promise(ok => map.once('idle', ok));
            const g = Object.assign(document.createElement('canvas'), {width: 8, height: 6}).getContext('2d', {willReadFrequently: true}), frames = [];
            g.imageSmoothingEnabled = false;
            const read = () => { g.drawImage(map.getCanvas(), 0, 0, 8, 6); const d = g.getImageData(0, 0, 8, 6).data; let blue = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 128) blue++; frames.push(blue); };
            map.on('render', read);
            const all = [];
            for (const [color, want] of [['#00f', 48], ['#f00', 0], ['#00f', 48]]) {
                await new Promise(ok => setTimeout(ok, 300));
                frames.length = 0;
                map.setPaintProperty('bg', 'background-color', color);
                // (A frame of the worker can reach the page late: it is waited for.)
                for (const end = performance.now() + 5000; frames.at(-1) !== want && performance.now() < end;) await new Promise(ok => setTimeout(ok, 50));
                all.push([...frames]);
            }
            map.off('render', read);
            await new Promise(ok => setTimeout(ok, 300));
            const P = WebGL2RenderingContext.prototype, mipmap = P.generateMipmap, above = [];
            let pictures = 0;
            P.generateMipmap = function (...a) { if (this.canvas === map.getCanvas()) pictures++; return mipmap.apply(this, a); };
            map.on('render', () => { above.push(pictures); pictures = 0; });
            for (const [id, key, value] of [['dot', 'circle-radius', 2], ['name', 'text-opacity', 0.5], ['house', 'fill-extrusion-color', '#00f']]) { map.setPaintProperty(id, key, value); await new Promise(ok => setTimeout(ok, 600)); }
            P.generateMipmap = mipmap;
            map.remove(); el.remove();
            return {all, above};
        }, mode);
        check(`[${mode}] 3D terrain: a changed color shows on the whole ground in one frame on a map at rest (#6023)`,
            r.all.length === 3 && r.all.every((f, i) => f.at(-1) === (i % 2 ? 0 : 48) && f.every(n => n === 0 || n === 48)) && r.above.length > 0 && r.above.every(n => n === 0), JSON.stringify(r));
    }
    await page.screenshot({path: `${out}/terrain-${mode}.png`});
}
