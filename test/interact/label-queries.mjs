// The checks of idle after a change of data, and queryRenderedFeatures of labels, icons and placement (main
// renderer). test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {browser, check, origin} from './setup.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {browserName} from '../launch.mjs';

export default async function labelQueries({page, mode, workerCan}) {
    // The filter of a symbol layer can read `["distance-from-camera"]`: the placement evaluates it, and again when only the center, the
    // zoom or the pitch changes. A query finds the symbols that pass it (also those farther than the center, which `far` keeps),
    // and each set is that of MapLibre GL JS (#4500). The 25 points are in a column, from the bottom of the screen (0) up.
    const distance = await page.evaluate(async renderer => {
        const views = async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            // (Every elevation tile has the same picture, so the source has one zoom that both libraries read: the ground rises 100 m each 0.6 km.)
            const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), c = dem.getContext('2d');
            for (let y = 0; y < 256; y++) { const h = 32768 + 100 * Math.min(y, 256 - y); c.fillStyle = `rgb(${h >> 8},${h & 255},0)`; c.fillRect(0, y, 256, 1); }
            const layer = (id, filter) => ({id, type: 'symbol', source: 'p', filter, layout: {'icon-image': 'dot', 'icon-allow-overlap': true, 'icon-ignore-placement': true}});
            const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer}, center: [0.044, 10.04], zoom: 12, maxPitch: 85, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 512, maxzoom: 8},
                    p: {type: 'geojson', data: {type: 'FeatureCollection', features: Array.from({length: 25}, (_, n) => ({type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [0.044, 10.04 + (n - 8) * 0.0049]}}))}}},
                layers: [layer('near', ['<=', ['distance-from-camera'], 1.5]), layer('far', ['>', ['distance-from-camera'], 1.22]), layer('mix', ['all', ['<=', ['distance-from-camera'], 1.12], ['>', ['pitch'], 20]])]}});
            m.once('style.load', () => { m.addImage('dot', {width: 10, height: 10, data: new Uint8Array(400).fill(200)}); });
            // (One query for each view: the `idle` after a change is of the new view, #5278.)
            const out = {}, read = async (name, change) => {
                const idle = new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                change?.();
                await idle;
                const found = await m.queryRenderedFeatures({layers: ['near', 'far', 'mix']});
                out[name] = ['near', 'far', 'mix'].map(id => found.filter(f => f.layer.id === id).map(f => f.properties.n).sort((a, b) => a - b).join()).join(' | ');
            };
            await read('flat');
            await read('pitch', () => m.jumpTo({pitch: 60}));
            await read('center', () => m.jumpTo({center: [0.044, 10.065]}));
            await read('zoom', () => m.jumpTo({zoom: 11.5}));
            await read('lower', () => m.jumpTo({pitch: 50}));
            await read('terrain', () => m.setTerrain({source: 'dem', exaggeration: 1}));
            m.remove(); el.remove();
            return out;
        };
        return {ml: await views('ml'), ours: await views('ours')};
    }, mode);
    check(`[${mode}] the filter of a symbol layer reads ["distance-from-camera"] flat, tilted, after a move of the center or the zoom alone and on 3D terrain, as in MapLibre GL JS (#4500)`,
        Object.keys(distance.ml).every(k => distance.ours[k] === distance.ml[k]) && new Set(Object.values(distance.ml)).size === 6 && distance.ml.zoom.split(' | ').every(s => s.includes(',')), JSON.stringify(distance));
    // The labels of a layer with `map` alignment on a tilted map reach some hundred pixels, so a query of the whole map is
    // asked with a rectangle that reaches near the horizon. The query gives the labels that MapLibre GL JS gives, and
    // does not throw "The query covers too many tiles" (#5723).
    const wide = await page.evaluate(async renderer => {
        const run = async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
            const features = [];
            for (let i = -60; i <= 60; i += 2) for (let j = -20; j <= 60; j += 2) features.push({type: 'Feature', id: features.length + 1, properties: {}, geometry: {type: 'Point', coordinates: [i, j]}});
            const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer}, center: [0, 10], zoom: 5, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'dot', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-allow-overlap': true}}]}});
            m.once('style.load', () => m.addImage('dot', {width: 32, height: 32, data: new Uint8Array(4096).fill(200)}));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 30000); });
            try { return (await m.queryRenderedFeatures({layers: ['s']})).map(f => f.id).sort((a, b) => a - b).join(); }
            catch (e) { return e.message; }
            finally { m.remove(); el.remove(); }
        };
        return {ml: await run('ml'), ours: await run('ours')};
    }, mode);
    check(`[${mode}] queryRenderedFeatures of the whole tilted map answers for labels that reach near the horizon, as MapLibre GL JS does (#5723)`,
        wide.ours === wide.ml && wide.ml.split(',').length > 100, JSON.stringify({ml: wide.ml.split(',').length, ours: wide.ours.slice(0, 200)}));
    // The first answer to a question that the array lacked fires `idle` again, in a timer. A jumpTo before that timer got this
    // `idle`, and its listener read the labels of the view before (#5278). Now the `idle` after a jumpTo is the one of the engine: it has
    // the labels of the new view, and it comes once, also for a jump to the same camera, with new data, and after a move to this thread.
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {labels: [], idles: {}};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const data = n => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [0, 0]}}]});
            const layer = (id, filter) => ({id, type: 'symbol', source: 'p', filter, layout: {'icon-image': 'dot', 'icon-allow-overlap': true}});
            // (`auto` is the worker here too, and only a map with `auto` moves to this thread for a marker.)
            const m = new mod.Map({container: el, renderer: renderer === 'worker' ? 'auto' : renderer, center: [0, 0], zoom: 5, maxPitch: 85, attributionControl: false, fadeDuration: 0,
                style: {version: 8, sources: {p: {type: 'geojson', data: data(0)}}, layers: [layer('flat', ['<', ['pitch'], 30]), layer('tilted', ['>', ['pitch'], 30])]}});
            m.once('style.load', () => m.addImage('dot', {width: 10, height: 10, data: new Uint8Array(400).fill(200)}));
            const wait = ms => new Promise(r => setTimeout(r, ms)), idle = () => Promise.race([new Promise(r => m.once('idle', () => r('idle'))), wait(15000).then(() => 'no idle within 15 s')]);
            const shown = async () => [...new Set((await m.queryRenderedFeatures({layers: ['flat', 'tilted']})).map(f => f.layer.id))].join();
            // Asks a new question, and calls `change` directly after the answer. A frame of the page comes before the timer: that is so
            // in about one jump of five, and here in each, because the first animation frame that `change` asks for runs at once.
            let size = 0;
            const answered = async change => {
                await m.queryRenderedFeatures([[0, 0], [299 - size++, 199]], {layers: ['flat', 'tilted']});
                const raf = window.requestAnimationFrame;
                window.requestAnimationFrame = f => { window.requestAnimationFrame = raf; queueMicrotask(() => f(performance.now())); return 0; };
                try { change(); } finally { window.requestAnimationFrame = raf; }
            };
            // The count of the `idle` events from `change` until 700 ms after the first one.
            const count = async change => {
                let n = 0;
                const on = () => { n++; };
                await answered(() => { change(); m.on('idle', on); });
                const got = n ? 'idle' : await idle();
                await wait(700); m.off('idle', on);
                return got === 'idle' ? n : got;
            };
            out.first = await idle();
            for (let i = 0; i < 8; i++) {
                const pitch = i % 2 ? 0 : 60 - i;
                let next;
                await answered(() => { m.jumpTo({pitch}); next = idle(); });
                const got = await next, found = await shown();
                out.labels.push(got === 'idle' ? found === (pitch ? 'tilted' : 'flat') : got);
            }
            await wait(500);
            out.idles.jump = await count(() => m.jumpTo({pitch: 40}));
            out.idles.same = await count(() => m.jumpTo({pitch: 40}));
            out.idles.data = await count(() => { m.jumpTo({pitch: 10}); m.getSource('p').setData(data(1)); });
            if (renderer === 'worker') {
                out.was = m.renderer;
                new mod.Marker().setLngLat([0, 0]).addTo(m);
                for (const end = performance.now() + 15000; m.renderer !== 'main' && performance.now() < end;) await wait(20);
                out.now = m.renderer;
                m.jumpTo({pitch: 50});
                out.moved = [await idle(), await shown()];
                await wait(500);
                out.idles.moved = await count(() => m.jumpTo({pitch: 20}));
            }
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] maplibre-compat: the idle after a jumpTo that follows the first answer of a query has the labels of the new view, and it comes once (#5278)`,
            r.first === 'idle' && r.labels.length === 8 && r.labels.every(l => l === true) && Object.values(r.idles).every(n => n === 1) && (mode === 'main' || r.was === (workerCan ? 'worker' : 'main') && r.now === 'main' && r.moved.join() === 'idle,tilted'), JSON.stringify(r));
    }
    // With the engine on this thread, a `jumpTo` or an `easeTo` in a `render` listener runs in the middle of a frame, and that frame
    // sent an `idle` of the view before with the number of the new command (#5297). The `idle` after it now comes after a frame of the
    // new view, once. A map whose camera jumps in each frame from its start still gets `load` and `idle` (#4477).
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js'), out = {};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'c', type: 'circle', source: 'p'}]};
            const options = {container: el, renderer, center: [0, 0], zoom: 5, maxPitch: 85, attributionControl: false, style};
            const wait = ms => new Promise(r => setTimeout(r, ms)), until = async done => { for (const end = performance.now() + 15000; !done() && performance.now() < end;) await wait(20); };
            for (const entry of ['main', 'compat']) {
                let on, jump, ease, frame, pitch, remove, now, n = 0;
                if (entry === 'compat') {
                    const m = new compat.Map(options);
                    on = (type, f) => { m.on(type, f); return () => m.off(type, f); };
                    jump = p => m.jumpTo({pitch: p}); ease = p => m.easeTo({pitch: p, duration: 300}); frame = () => m.triggerRepaint();
                    pitch = () => m.getPitch(); remove = () => m.remove(); now = () => m.renderer;
                } else {
                    const m = main.createMap(el, {style, renderer, initialView: {center: [0, 0], zoom: 5}, maxPitch: 85, attribution: false});
                    on = (type, f) => m.listen(type, f);
                    jump = p => m.moveTo({pitch: p}); ease = p => m.moveTo({pitch: p, duration: 300}); frame = () => m.setFeatureState({source: 'p', id: 1}, {n: n++});
                    pitch = () => m.state.get().view.pitch; remove = () => m.destroy(); now = () => m.state.get().renderer;
                }
                let first = 0;
                const offFirst = on('idle', () => first++);
                await until(() => first);
                await wait(700); offFirst();
                // Draws one frame, moves the camera in its `render`, and notes each `idle` after that: whether a frame of the new view
                // came before it, and whether the camera is where the move ends.
                const after = async (move, to) => {
                    let moved = false, frames = 0;
                    const idles = [];
                    const offRender = on('render', () => { if (moved) frames++; else { moved = true; move(to); } });
                    const offIdle = on('idle', () => { if (moved) idles.push(frames > 0 && Math.abs(pitch() - to) < 0.01); });
                    frame();
                    await until(() => idles.length);
                    await wait(700); offRender(); offIdle();
                    return idles.join();
                };
                const got = out[entry] = {first: first > 0, renderer: now(), jumps: []};
                for (const p of [50, 0, 40, 10, 30]) got.jumps.push(await after(jump, p));
                got.same = await after(jump, 30);
                got.ease = await after(ease, 45);
                remove();
            }
            // A jump in each `render` from the start of the map.
            const m = new compat.Map(options);
            let loaded = false, idle = false;
            m.on('load', () => loaded = true); m.on('idle', () => idle = true);
            m.on('render', () => m.jumpTo({bearing: m.getBearing() + 1}));
            await until(() => loaded && idle);
            out.jumping = [loaded, idle];
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] the idle after a jumpTo or an easeTo in a render listener is of the new view and comes once, and a map that jumps in each frame gets its first idle (#5297)`,
            [r.main, r.compat].every(e => e.first && e.renderer === (workerCan ? mode : 'main') && [...e.jumps, e.same, e.ease].every(i => i === 'true')) && r.jumping.every(Boolean), JSON.stringify(r));
    }
    // `idle` comes after changed data is drawn, not before. With the engine on the main thread, a listener can read the
    // canvas in the event: it must show the new picture. A source is not loaded directly after its data changed.
    await overzoomedVector(mode);
    await polygonLabels(mode);
    await circlesOfNoSize(mode);
    await symbolOffsets(mode);
    await iconsInOrder(mode);
    await farIcons(mode);
    await groundOffsets(mode);
    await symbolUnits(mode);
    await emptyText(mode);
    if (mode === 'main') {
        const late = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const square = id => ({type: 'Feature', id, properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}});
            const full = {type: 'FeatureCollection', features: [square(1)]}, empty = {type: 'FeatureCollection', features: []};
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {g: {type: 'geojson', data: full}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#00f', '#f00']}}]}});
            await new Promise(r => m.once('load', r));
            const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            // The colour of the middle of the map in the next `idle` event, as 'r,g,b'.
            const atIdle = () => new Promise(r => { m.once('idle', () => { const c = m.getCanvas(); pad.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1); r([...pad.getImageData(0, 0, 1, 1).data].slice(0, 3).join()); }); setTimeout(() => r('no idle'), 5000); });
            const out = {};
            let wait = atIdle(); m.getSource('g').setData(empty); out.loadedAfterSetData = m.isSourceLoaded('g'); out.setData = await wait;
            wait = atIdle(); m.getSource('g').setData(full); out.back = await wait;
            wait = atIdle(); m.setFeatureState({source: 'g', id: 1}, {on: true}); out.featureState = await wait;
            wait = atIdle(); m.setFilter('fill', ['==', ['id'], 2]); out.setFilter = await wait;
            wait = atIdle(); m.setFilter('fill', null); m.refreshTiles('g'); out.loadedAfterRefresh = m.isSourceLoaded('g'); out.refreshTiles = await wait;
            m.remove(); el.remove();
            return out;
        });
        check('[main] idle comes after changed data is drawn (setData, setFeatureState, setFilter, refreshTiles), and the source is not loaded before that',
            late.setData === '255,255,255' && late.back === '255,0,0' && late.featureState === '0,0,255' && late.setFilter === '255,255,255' && late.refreshTiles === '0,0,255' && !late.loadedAfterSetData && !late.loadedAfterRefresh, JSON.stringify(late));

        // The glyph file of the checks below (the range 0-255 of Open Sans Semibold, a file of the repository) is served for the address /test-glyphs-2942/: a style needs `glyphs` to draw text (#3641).
        const curvyGlyphs = readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url));
        await page.route(/\/test-glyphs-2942\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: curvyGlyphs}));
        // A query finds text on a line on the boxes of its glyphs, as MapLibre GL JS does: along the whole text, and not
        // on the rest of the line. A label whose text does not fit its line is not shown, and a query does not find it (#1735).
        const onLine = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:200px'}));
            const line = (y, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: [[-40, y], [40, y]]}});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line(0, 'A long label along the line'), line(-10, 'This label is far too long to fit on its short line at all, ever')]}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-size': 16}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const ask = async (x, y) => (await m.queryRenderedFeatures([x, y], {layers: ['t']})).map(f => f.properties.name[0]).join();
            // The points of the line every 10 pixels, from one end to the other. Since #1095 the line of about 455 pixels
            // carries two labels, one every `symbol-spacing` (250 pixels) as in MapLibre GL JS, and the text of each covers
            // a run of about 175 pixels.
            const a = m.project([-40, 0]), b = m.project([40, 0]), hidden = m.project([0, -10]), found = [];
            for (let x = a.x + 5; x < b.x; x += 10) if (await ask(x, a.y) === 'A') found.push(x);
            // The runs of points where text is found, one for each label, as their numbers of points.
            const runs = [];
            // (The text is found on circles that leave gaps of a few pixels between them, so a run goes on over a gap of up to 20 pixels, and its size is its span in steps.)
            for (let i = 0, start = 0; i < found.length; i++) { if (!i || found[i] - found[i - 1] > 20) { start = found[i]; runs.push(1); } else runs[runs.length - 1] = (found[i] - start) / 10 + 1; }
            const out = {found: found.length, runs, points: Math.floor((b.x - a.x) / 10), hidden: await ask(hidden.x, hidden.y) + await ask(hidden.x + 60, hidden.y)};
            m.remove(); el.remove();
            return out;
        });
        check('[main] queryRenderedFeatures finds text on a line along all of its glyphs and not on the rest of the line, and does not find a label that is not shown (#1735)',
            onLine.runs.length === 2 && onLine.runs.every(n => n >= 15 && n <= 21) && onLine.found < onLine.points - 2 && onLine.hidden === '', JSON.stringify(onLine));
        // Texts with a halo that overlap look as in MapLibre GL JS (#5323): with a halo of at most a pixel, each glyph is drawn with its
        // halo at once, and with a wider one the halos come before the texts, for each `symbol-sort-key` by itself. `off` is the
        // number of pixels that differ by more than 60 of 255, and `calls` the draw calls of the last frame. (The page routes the
        // glyphs, so that both libraries have the same.)
        const overlaps = {};
        for (const [name, width, key] of [['thin', 1, false], ['wide', 2, false], ['keyed', 2, true]]) {
            const run = lib => page.evaluate(async ([lib, width, key]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
                // (All in one tile: MapLibre GL JS draws the texts of each tile by themselves.)
                const features = Array.from({length: 8}, (_, i) => ({type: 'Feature', properties: {t: 'Label ' + 'ABCDEFGH'[i], k: i * 3 % 8}, geometry: {type: 'Point', coordinates: [28.8 + i * 0.35, 29.6 + i % 4 * 0.25]}}));
                const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: 'main'}, center: [30, 30], zoom: 5, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 't'], 'text-size': 28, 'text-allow-overlap': true, 'text-ignore-placement': true, ...key && {'symbol-sort-key': ['get', 'k']}}, paint: {'text-color': '#c00', 'text-halo-color': '#00f', 'text-halo-width': width}}]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d', {willReadFrequently: true}), P = WebGL2RenderingContext.prototype, draw = P.drawArrays;
                let calls = 0;
                P.drawArrays = function (...a) { if (this.canvas === m.getCanvas()) calls++; return draw.apply(this, a); };
                try { await new Promise(r => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0); r(); }); m.triggerRepaint(); }); } finally { P.drawArrays = draw; }
                m.remove(); el.remove();
                return {calls, data: Array.from(c.getImageData(0, 0, 400, 300).data)};
            }, [lib, width, key]);
            const ours = await run('ours'), ml = await run('ml');
            let off = 0, text = 0;
            for (let i = 0; i < ml.data.length; i += 4) { if (ml.data[i + 1] < 128) text++; if ([0, 1, 2].some(k => Math.abs(ml.data[i + k] - ours.data[i + k]) > 60)) off++; }
            overlaps[name] = {off, text, calls: ours.calls};
        }
        check('[main] compat: overlapping texts with a halo cover each other as in MapLibre GL JS, with a thin halo, a wide one and a sort key, and a thin halo takes one draw call less (#5323)',
            Object.values(overlaps).every(o => o.text > 2000 && o.off < 50) && overlaps.thin.calls === overlaps.wide.calls - 1, JSON.stringify(overlaps));
        // Text along a line looks as in MapLibre GL JS: `text-rotate` turns each letter in its place (#5541),
        // each row of a text follows the line on the ground of a tilted map (#5535), and a list of anchors turns
        // `text-offset` off (#5546) and `text-justify` has no effect (#5556). An icon that is fitted to text with a list of anchors stays around it with
        // `icon-translate` (#5547). `off` is the number of pixels that differ by more than half, and `text` the number of dark pixels.
        const alongLine = {};
        for (const [name, layout, camera, paint = {}] of [['rotate', {'text-field': 'Label', 'text-rotate': 30}, {}], ['two rows, tilted', {'text-field': 'TWO\nLINES'}, {pitch: 60, bearing: 45}],
            ['anchors', {'text-field': 'Label', 'text-variable-anchor': ['top'], 'text-offset': [0.5, 1.5]}, {}],
            ['justified', {'text-field': 'LINES\nA', 'text-justify': 'left', 'text-anchor': 'top'}, {}],
            ['fitted', {'symbol-placement': 'point', 'text-field': 'Label', 'text-size': 24, 'text-variable-anchor': ['left'], 'text-radial-offset': 1, 'icon-image': 'blue', 'icon-text-fit': 'both'}, {}, {'icon-translate': [30, 60]}]]) {
            const run = lib => page.evaluate(async ([lib, layout, camera, paint]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:300px'}));
                const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: 'main'}, center: [30, 30], zoom: 4, ...camera, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[24, 28], [36, 32]]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-size': 40, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], ...layout}, paint}]}});
                m.once('style.load', () => { m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}); });
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                const c = Object.assign(document.createElement('canvas'), {width: 300, height: 300}).getContext('2d', {willReadFrequently: true});
                await new Promise(r => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0); r(); }); m.triggerRepaint(); });
                m.remove(); el.remove();
                return [...c.getImageData(0, 0, 300, 300).data].filter((_, i) => i % 4 === 0);
            }, [lib, layout, camera, paint]);
            const ours = await run('ours'), ml = await run('ml');
            alongLine[name] = {off: ml.filter((v, i) => Math.abs(v - ours[i]) > 128).length, text: ml.filter(v => v < 128).length};
        }
        check('[main] compat: text along a line looks as in MapLibre GL JS with text-rotate, with two rows on a tilted map, with a list of anchors and with text-justify, and so does an icon fitted to text with such a list (#5541, #5535, #5546, #5547, #5556)',
            Object.values(alongLine).every(o => o.text > 300 && o.off < o.text * 0.1), JSON.stringify(alongLine));
        // `text-rotate` turns an image inside text along a line as in MapLibre GL JS (#5602): `move` is how far the middle of the
        // red image goes, in pixels, from `text-rotate` 0 to 180, on a flat map and on a tilted one. The image is also at the
        // place of MapLibre GL JS (`off`, its distance in pixels), at two sizes of the text (#5936).
        const imageMoves = {}, imagePlaces = {};
        for (const pitch of [0, 60]) for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            const at = [];
            for (const [rotate, size] of [[0, 40], [180, 40], [0, 24]]) {
                await page.evaluate(async ([lib, renderer, pitch, rotate, size]) => {
                    const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:10'}));
                    const m = new mod.Map({container: el, ...renderer && {renderer}, center: [30, 30], zoom: 4, pitch, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                        sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[24, 28], [36, 32]]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                            {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-size': size, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-rotate': rotate, 'text-field': ['format', 'AB', {}, ['image', 'red'], {}, 'CD', {}]}}]}});
                    m.once('style.load', () => m.addImage('red', {width: 30, height: 20, data: new Uint8Array(2400).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)}));
                    await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                    window.imageMap = m;
                }, [lib, renderer, pitch, rotate, size]);
                const png = (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})).toString('base64');
                at.push(await page.evaluate(async png => {
                    window.imageMap.getContainer().remove(); window.imageMap.remove(); delete window.imageMap;
                    const c = Object.assign(document.createElement('canvas'), {width: 300, height: 300}).getContext('2d', {willReadFrequently: true});
                    c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                    let x = 0, y = 0, n = 0;
                    c.getImageData(0, 0, 300, 300).data.forEach((v, i, d) => { if (i % 4 === 0 && v > 150 && d[i + 1] < 100 && d[i + 2] < 100) { x += i / 4 % 300; y += Math.floor(i / 1200); n++; } });
                    return {x: x / n, y: y / n, n};
                }, png));
            }
            imagePlaces[`${pitch} ${renderer ?? lib}`] = [at[0], at[2]];
            imageMoves[`${pitch} ${renderer ?? lib}`] = {move: [at[1].x - at[0].x, at[1].y - at[0].y].map(v => Math.round(v * 10) / 10), n: Math.min(at[0].n, at[1].n)};
        }
        check('[main] compat: text-rotate turns an image inside text along a line as in MapLibre GL JS, in both renderers (#5602)',
            [0, 60].every(p => ['main', 'worker'].every(r => { const a = imageMoves[`${p} ml`], b = imageMoves[`${p} ${r}`]; return a.n > 100 && b.n > 100 && Math.hypot(...a.move) > 10 && Math.hypot(a.move[0] - b.move[0], a.move[1] - b.move[1]) < 3; })), JSON.stringify(imageMoves));
        const off = [0, 60].flatMap(p => ['main', 'worker'].flatMap(r => imagePlaces[`${p} ${r}`].map((a, i) => { const b = imagePlaces[`${p} ml`][i]; return a.n > 50 && b.n > 50 ? Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 10) / 10 : 99; })));
        check('[main] compat: an image inside text along a line is at the place of MapLibre GL JS, at two sizes of the text, flat and tilted, in both renderers (#5936)',
            off.every(d => d < 1), JSON.stringify(off));
        // The edges of an image inside text along a line that is not level fade into the ground, as in MapLibre GL JS (#5938). `soft` is the
        // number of pixels between the red of the image and the white ground. `green` is the number of pixels with the color of the image
        // that is beside it in the sprite sheet. On a level line the image has no soft pixels.
        const sheet = new PNG({width: 60, height: 40}), imageEdges = {};
        for (let i = 0; i < 2400; i++) sheet.data.set(i % 60 < 30 && i < 1200 ? [255, 0, 0, 255] : [0, 255, 0, 255], i * 4);
        await page.route(/\/sprite-5938\./, route => route.request().url().includes('.json')
            ? route.fulfill({json: {red: {x: 0, y: 0, width: 30, height: 20, pixelRatio: 1}}}) : route.fulfill({contentType: 'image/png', body: PNG.sync.write(sheet)}));
        for (const [name, line, pitch] of [['level', [[20, 30], [40, 30]], 0], ['slope', [[24, 28], [36, 32]], 0], ['tilted', [[24, 28], [36, 32]], 60]]) for (const renderer of ['main', 'worker']) {
            await page.evaluate(async ([line, pitch, renderer]) => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:10'}));
                const m = window.imageMap = new Map({container: el, renderer, center: [30, 30], zoom: 4, pitch, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf', sprite: location.origin + '/sprite-5938',
                    sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: line}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-size': 40, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', 'AB', {}, ['image', 'red'], {}, 'CD', {}]}}]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error('no idle in 30 s')), 30000); });
            }, [line, pitch, renderer]);
            const {data} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})), n = imageEdges[`${name} ${renderer}`] = {red: 0, soft: 0, green: 0};
            for (let i = 0; i < data.length; i += 4) {
                const [r, g, b] = data.subarray(i, i + 3);
                if (r > 250 && g < 5 && b < 5) n.red++; else if (r > 250 && g < 250 && Math.abs(g - b) < 8) n.soft++; else if (g > r + 20 && g > b + 20) n.green++;
            }
            await page.evaluate(() => { window.imageMap.getContainer().remove(); window.imageMap.remove(); delete window.imageMap; });
        }
        check('[main] compat: an image inside text along a line has soft edges where the line is not level, without the color of the next image of the sprite, in both renderers (#5938)',
            Object.entries(imageEdges).every(([name, n]) => n.red > 200 && !n.green && (name.startsWith('level') ? !n.soft : n.soft > 30)), JSON.stringify(imageEdges));
        // The same for an image inside text at a point (#6063): its edges fade into the ground on a tilted map and in text that is turned
        // on the ground. In level text on a map without a tilt the image keeps its 600 pixels. `soft`, `red` and `green` are as above.
        const pointEdges = {}, turnedOnMap = {'text-rotate': 30, 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'map'};
        for (const projection of ['mercator', 'globe', 'equal-earth']) for (const renderer of projection === 'mercator' ? ['main', 'worker'] : ['main']) for (const pitch of [0, 60]) for (const [name, layout] of [['level', {}], ['turned', turnedOnMap]]) {
            await page.evaluate(async ([projection, renderer, pitch, layout]) => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:10'}));
                const m = window.imageMap = new Map({container: el, renderer, center: [30, 30], zoom: 3, pitch, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, projection: {type: projection}, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf', sprite: location.origin + '/sprite-5938',
                    sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [33.3, 31.7]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'p', layout: {'text-size': 40, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', 'AB', {}, ['image', 'red'], {}, 'CD', {}], ...layout}}]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error('no idle in 30 s')), 30000); });
            }, [projection, renderer, pitch, layout]);
            const {data} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})), n = pointEdges[`${projection} ${renderer} ${pitch} ${name}`] = {red: 0, soft: 0, green: 0};
            for (let i = 0; i < data.length; i += 4) {
                const [r, g, b] = data.subarray(i, i + 3);
                if (r > 250 && g < 5 && b < 5) n.red++; else if (r > 250 && g < 250 && Math.abs(g - b) < 8) n.soft++; else if (g > r + 20 && g > b + 20) n.green++;
            }
            await page.evaluate(() => { window.imageMap.getContainer().remove(); window.imageMap.remove(); delete window.imageMap; });
        }
        check('[main] compat: an image inside text at a point has soft edges on a tilted map and in text that is turned on the ground, and keeps its pixels in level text on a map without a tilt, in both renderers (#6063)',
            Object.entries(pointEdges).every(([name, n]) => !n.green && (name.endsWith(' 0 level') ? n.red === 600 && !n.soft : n.red > 200 && n.soft > 25)), JSON.stringify(pointEdges));
        // An image beside text with a font-scale of 0.5, 1 and 2 (the rows) is at the height of MapLibre GL JS, at a point (the left column) and
        // along a line (the right one). `y` is the middle of each red image, in pixels (#5945).
        const scaledImages = {};
        for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:10'}));
                const features = [0.5, 1, 2].flatMap((s, i) => { const lat = [33.7, 30, 26.1][i]; return [{type: 'Point', coordinates: [26.7, lat]}, {type: 'LineString', coordinates: [[30.3, lat], [36.3, lat]]}].map(geometry => ({type: 'Feature', properties: {s}, geometry})); });
                const layer = (id, placement, type) => ({id, type: 'symbol', source: 'l', filter: ['==', ['geometry-type'], type], layout: {'symbol-placement': placement, 'text-size': 24, 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', 'A', {'font-scale': ['get', 's']}, ['image', 'red'], {}]}});
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [30, 30], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, layer('p', 'point', 'Point'), layer('l', 'line-center', 'LineString')]}});
                m.once('style.load', () => m.addImage('red', {width: 30, height: 20, data: new Uint8Array(2400).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)}));
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                window.imageMap = m;
            }, [lib, renderer]);
            const png = (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})).toString('base64');
            scaledImages[renderer ?? lib] = await page.evaluate(async png => {
                window.imageMap.getContainer().remove(); window.imageMap.remove(); delete window.imageMap;
                const c = Object.assign(document.createElement('canvas'), {width: 300, height: 300}).getContext('2d', {willReadFrequently: true});
                c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                return [0, 1, 2, 3, 4, 5].map(k => {
                    let y = 0, n = 0;
                    c.getImageData(k % 2 * 150, (k >> 1) * 100, 150, 100).data.forEach((v, i, d) => { if (i % 4 === 0 && v > 150 && d[i + 1] < 100 && d[i + 2] < 100) { y += Math.floor(i / 600); n++; } });
                    return {y: Math.round(y / n * 10) / 10, n};
                });
            }, png);
        }
        check('[main] compat: an image inside text beside a font-scale of 0.5, 1 and 2 is at the height of MapLibre GL JS, at a point and along a line, in both renderers (#5945)',
            ['main', 'worker'].every(r => scaledImages[r].every((a, i) => { const b = scaledImages.ml[i]; return a.n > 400 && b.n > 400 && Math.abs(a.y - b.y) < 1; })), JSON.stringify(scaledImages));
        // Along a line, an image in a later row of text takes the scale of its own row (#5946). Each row has two images, red in
        // the first and blue in the last. The larger letter is in the first row (left), in the last (middle), and in the first
        // with an empty row below it (right). `y` is the middle of each color of each label, in pixels.
        const rowImages = {};
        for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:450px;height:300px;z-index:10'}));
                const row = (image, scale) => [['image', image], {}, ['image', image], {}, 'A', {'font-scale': scale}];
                const cases = [[2, 1, '\n'], [1, 2, '\n'], [2, 1, '\n\n']];
                const features = cases.map((_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'LineString', coordinates: [[30 + (i - 1) * 6.6 - 2.8, 30], [30 + (i - 1) * 6.6 + 2.8, 30]]}}));
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [30, 30], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...cases.map(([a, b, gap], i) => ({id: 't' + i, type: 'symbol', source: 'l', filter: ['==', ['get', 'i'], i],
                        layout: {'symbol-placement': 'line-center', 'text-size': 24, 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', ...row('red', a), gap, {'font-scale': a}, ...row('blue', b)]}}))]}});
                m.once('style.load', () => ['red', 'blue'].forEach((name, n) => m.addImage(name, {width: 20, height: 14, data: new Uint8Array(1120).map((_, i) => i % 4 === n * 2 || i % 4 === 3 ? 255 : 0)})));
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                window.imageMap = m;
            }, [lib, renderer]);
            const png = (await page.screenshot({clip: {x: 0, y: 0, width: 450, height: 300}})).toString('base64');
            rowImages[renderer ?? lib] = await page.evaluate(async png => {
                window.imageMap.getContainer().remove(); window.imageMap.remove(); delete window.imageMap;
                const c = Object.assign(document.createElement('canvas'), {width: 450, height: 300}).getContext('2d', {willReadFrequently: true});
                c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                return [0, 1, 2, 3, 4, 5].map(k => {
                    const ch = k % 2 * 2;
                    let y = 0, n = 0;
                    c.getImageData((k >> 1) * 150, 0, 150, 300).data.forEach((v, i, d) => { if (i % 4 === 0 && d[i + ch] > 150 && d[i + 2 - ch] < 100 && d[i + 1] < 100) { y += Math.floor(i / 600); n++; } });
                    return {y: Math.round(y / n * 10) / 10, n};
                });
            }, png);
        }
        check('[main] compat: an image in a later row of text along a line is at the height of MapLibre GL JS when the rows differ in font-scale, in both renderers (#5946)',
            ['main', 'worker'].every(r => rowImages[r].every((a, i) => { const b = rowImages.ml[i]; return a.n > 300 && b.n > 300 && Math.abs(a.y - b.y) < 1; })), JSON.stringify(rowImages));
        // Text with a font-scale of 0.5, 1 and 2 (the rows) at a line height of 1, 1.2 and 1.8 (the columns) is at the height of MapLibre GL JS, at a
        // point (the upper half) and along a line (the lower one). `y` is the middle of the ink of each label, in pixels (#6007).
        const scaledText = {};
        for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:600px;z-index:10'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = (x, y) => [(x - 150) / 8192 * 360, Math.atan(Math.sinh((300 - y) / 8192 * 2 * Math.PI)) * 180 / Math.PI];
                const features = Array.from({length: 18}, (_, k) => {
                    const x = k % 3 * 100 + 50, y = Math.floor(k / 3) * 100 + 50;
                    return {type: 'Feature', properties: {s: [0.5, 1, 2][Math.floor(k / 3) % 3], k}, geometry: k < 9 ? {type: 'Point', coordinates: at(x, y)} : {type: 'LineString', coordinates: [at(x - 45, y), at(x + 45, y)]}};
                });
                const layers = [1, 1.2, 1.8].flatMap((height, i) => ['point', 'line-center'].map((placement, j) => ({id: `${placement} ${height}`, type: 'symbol', source: 'l', filter: ['all', ['==', ['%', ['get', 'k'], 3], i], [j ? '>=' : '<', ['get', 'k'], 9]],
                    layout: {'symbol-placement': placement, 'text-size': 24, 'text-line-height': height, 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', 'A', {'font-scale': ['get', 's']}]}})));
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                window.textMap = m;
            }, [lib, renderer]);
            const png = (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 600}})).toString('base64');
            scaledText[renderer ?? lib] = await page.evaluate(async png => {
                window.textMap.getContainer().remove(); window.textMap.remove(); delete window.textMap;
                const c = Object.assign(document.createElement('canvas'), {width: 300, height: 600}).getContext('2d', {willReadFrequently: true});
                c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                return Array.from({length: 18}, (_, k) => {
                    let y = 0, n = 0;
                    c.getImageData(k % 3 * 100, Math.floor(k / 3) * 100, 100, 100).data.forEach((v, i) => { if (i % 4 === 0) { const ink = (255 - v) / 255; y += ink * Math.floor(i / 400); n += ink; } });
                    return {y: Math.round(y / n * 10) / 10, n: Math.round(n)};
                });
            }, png);
        }
        check('[main] compat: text with a font-scale of 0.5, 1 and 2 is at the height of MapLibre GL JS at a line height of 1, 1.2 and 1.8, at a point and along a line, in both renderers (#6007)',
            ['main', 'worker'].every(r => scaledText[r].every((a, i) => { const b = scaledText.ml[i]; return a.n > 20 && b.n > 20 && Math.abs(a.y - b.y) < 1; })), JSON.stringify(scaledText));
        // Text with a font-scale of 0.5 and an empty line between its two lines is at the height of MapLibre GL JS at a line height of 1, 1.2 and 1.8
        // (the columns) and at four anchors (the rows). `y` is the middle of the ink of each label, in pixels (#6046).
        const emptyLine = {};
        for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:640px;z-index:10'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = (x, y) => [(x - 150) / 8192 * 360, Math.atan(Math.sinh((320 - y) / 8192 * 2 * Math.PI)) * 180 / Math.PI];
                const features = Array.from({length: 12}, (_, k) => ({type: 'Feature', properties: {k}, geometry: {type: 'Point', coordinates: at(k % 3 * 100 + 50, Math.floor(k / 3) * 160 + 80)}}));
                const layers = features.map((_, k) => ({id: `l${k}`, type: 'symbol', source: 'l', filter: ['==', ['get', 'k'], k],
                    layout: {'text-size': 20, 'text-line-height': [1, 1.2, 1.8][k % 3], 'text-anchor': ['center', 'top', 'bottom', 'top-left'][Math.floor(k / 3)], 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['format', 'AA\n\nAA', {'font-scale': 0.5}]}}));
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                window.textMap = m;
            }, [lib, renderer]);
            const png = (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 640}})).toString('base64');
            emptyLine[renderer ?? lib] = await page.evaluate(async png => {
                window.textMap.getContainer().remove(); window.textMap.remove(); delete window.textMap;
                const c = Object.assign(document.createElement('canvas'), {width: 300, height: 640}).getContext('2d', {willReadFrequently: true});
                c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                return Array.from({length: 12}, (_, k) => {
                    let y = 0, n = 0;
                    c.getImageData(k % 3 * 100, Math.floor(k / 3) * 160, 100, 160).data.forEach((v, i) => { if (i % 4 === 0) { const ink = (255 - v) / 255; y += ink * Math.floor(i / 400); n += ink; } });
                    return {y: Math.round(y / n * 10) / 10, n: Math.round(n)};
                });
            }, png);
        }
        check('[main] compat: text with a font-scale of 0.5 and an empty line is at the height of MapLibre GL JS at a line height of 1, 1.2 and 1.8 and at four anchors, in both renderers (#6046)',
            ['main', 'worker'].every(r => emptyLine[r].every((a, i) => { const b = emptyLine.ml[i]; return a.n > 20 && b.n > 20 && Math.abs(a.y - b.y) < 1; })), JSON.stringify(emptyLine));
        // Text with empty lines at its start and at its end is at the height of MapLibre GL JS at four anchors (the columns): two at the start,
        // two at the end, and one at each with spaces and a tab around the text (the rows). `y` is the middle of the ink, in pixels (#6053).
        const outerLines = {};
        for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
            await page.evaluate(async ([lib, renderer]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:660px;z-index:10'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = (x, y) => [(x - 200) / 8192 * 360, Math.atan(Math.sinh((330 - y) / 8192 * 2 * Math.PI)) * 180 / Math.PI];
                const features = Array.from({length: 12}, (_, k) => ({type: 'Feature', properties: {k}, geometry: {type: 'Point', coordinates: at(k % 4 * 100 + 50, Math.floor(k / 4) * 220 + 110)}}));
                const layers = features.map((_, k) => ({id: `l${k}`, type: 'symbol', source: 'l', filter: ['==', ['get', 'k'], k],
                    layout: {'text-size': 20, 'text-line-height': 1.8, 'text-anchor': ['center', 'top', 'bottom', 'top-left'][k % 4], 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-field': ['\n\nAA', 'AA\n\n', ' \n AA \n \t '][Math.floor(k / 4)]}}));
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
                await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                window.textMap = m;
            }, [lib, renderer]);
            const png = (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 660}})).toString('base64');
            outerLines[renderer ?? lib] = await page.evaluate(async png => {
                window.textMap.getContainer().remove(); window.textMap.remove(); delete window.textMap;
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 660}).getContext('2d', {willReadFrequently: true});
                c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                return Array.from({length: 12}, (_, k) => {
                    let y = 0, n = 0;
                    c.getImageData(k % 4 * 100, Math.floor(k / 4) * 220, 100, 220).data.forEach((v, i) => { if (i % 4 === 0) { const ink = (255 - v) / 255; y += ink * Math.floor(i / 400); n += ink; } });
                    return {y: Math.round(y / n * 10) / 10, n: Math.round(n)};
                });
            }, png);
        }
        check('[main] compat: text with empty lines at its start and at its end is at the height of MapLibre GL JS at four anchors, in both renderers (#6053)',
            ['main', 'worker'].every(r => outerLines[r].every((a, i) => { const b = outerLines.ml[i]; return a.n > 20 && b.n > 20 && Math.abs(a.y - b.y) < 1; })), JSON.stringify(outerLines));
        // The collision box of a size that depends on the zoom has the size at the zoom of the tile plus 1, as in MapLibre GL JS
        // (#5464). Each row has two symbols, half a pixel farther apart than in the row before: `at` is the number of the first
        // row that shows both. The labels are queried with their icons, on the ground and with a property in the size too.
        const apart = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), out = {};
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const grow = (a, b) => ['interpolate', ['linear'], ['zoom'], 13, a, 15, b], text = {'text-field': 'Label', 'text-padding': 0};
            for (const [name, layout, from] of [['icon', {'icon-image': 'box', 'icon-size': grow(0.5, 1), 'icon-padding': 0}, 20], ['text', {...text, 'text-size': grow(10, 20)}, 30], ['feature', {...text, 'text-size': grow(['get', 's'], 20)}, 30],
                ['anchor', {...text, 'text-size': grow(10, 20), 'text-variable-anchor': ['left'], 'text-radial-offset': 1}, 30], ['fit', {...text, 'text-size': grow(10, 20), 'icon-image': 'box', 'icon-text-fit': 'both', 'icon-padding': 0}, 30],
                ['fixed', {...text, 'text-size': 16}, 30]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:900px;height:900px'})), px = 360 / 512 / 2 ** 14.6, features = [];
                // (All in one tile, with 80 rows in 4 columns; each row is 40 pixels high.)
                for (let i = 0; i < 80; i++) for (const k of [0, 1]) features.push({type: 'Feature', properties: {i, s: 10}, geometry: {type: 'Point', coordinates: [0.0005 + ((i / 20 | 0) * 180 + 10 + k * (from + i / 2)) * px, -0.0005 - (i % 20) * 40 * px]}});
                const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: 'main'}, center: [0.0005 + 400 * px, -0.0005 - 400 * px], zoom: 14.6, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', buffer: 512, maxzoom: 14, data: {type: 'FeatureCollection', features}}}, layers: []}});
                const idle = () => new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s (${name})`)), 30000); });
                await idle();
                m.addImage('box', {width: 40, height: 20, data: new Uint8Array(3200).fill(255)});
                m.addLayer({id: 't', type: 'symbol', source: 'p', layout});
                await idle();
                const rows = {};
                for (const f of await m.queryRenderedFeatures([[-100, -100], [1000, 1000]], {layers: ['t']})) (rows[f.properties.i] ??= new Set()).add(Math.round(f.geometry.coordinates[0] / px));
                out[name] = Object.keys(rows).map(Number).sort((a, b) => a - b).find(i => rows[i].size > 1) ?? -1;
                m.remove(); el.remove();
            }
            return out;
        }, lib);
        const near = {ours: await apart('ours'), ml: await apart('ml')};
        check('[main] compat: the collision box of a size that depends on the zoom has the size at the next zoom of the tile, as in MapLibre GL JS (#5464)',
            Object.keys(near.ml).every(k => near.ml[k] > 0 && Math.abs(near.ml[k] - near.ours[k]) <= 1), JSON.stringify(near));
        // The filter of a symbol layer can read `["pitch"]` and `["bearing"]`, and the placement evaluates it with the camera,
        // as MapLibre GL JS does. MapLibre GL JS shows 0 and 3 of the three points flat, and 3 and 0 at pitch 50 and bearing 45. A third layer adds `within` to the pitch: it shows the two points inside its polygon at pitch 50 (#3803).
        const camera = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
            const layout = {'text-field': ['get', 'name'], 'text-size': 14, 'text-allow-overlap': true, 'text-ignore-placement': true};
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 3, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(-5, 'a'), point(0, 'b'), point(5, 'c')]}}},
                layers: [{id: 'steep', type: 'symbol', source: 'p', filter: ['>', ['pitch'], 30], layout}, {id: 'north', type: 'symbol', source: 'p', filter: ['<', ['bearing'], 10], layout},
                    {id: 'inside', type: 'symbol', source: 'p', filter: ['all', ['>', ['pitch'], 30], ['within', {type: 'Polygon', coordinates: [[[-6, -5], [3, -5], [3, 5], [-6, 5], [-6, -5]]]}]], layout}]}});
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            await idle();
            const count = async () => { const f = await m.queryRenderedFeatures({layers: ['steep', 'north', 'inside']}); return ['steep', 'north', 'inside'].map(id => f.filter(x => x.layer.id === id).length).join(); };
            const out = {flat: await count()};
            m.jumpTo({pitch: 50, bearing: 45});
            await idle();
            out.turned = await count();
            m.remove(); el.remove();
            return out;
        });
        check('[main] the filter of a symbol layer reads ["pitch"] and ["bearing"] of the camera, as in MapLibre GL JS (#3803)',
            camera.flat === '0,3,0' && camera.turned === '3,0,2', JSON.stringify(camera));
        // A query finds turned text on the box of placement: `text-padding` is added before the box is turned, as in
        // MapLibre GL JS. At 45 degrees, a padding of 10 widens the box by 10 * (cos + sin), about 14 pixels, and not by 10 (#1734).
        const turned = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
            const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
            const layer = (id, padding) => ({id, type: 'symbol', source: 'p', filter: ['==', ['get', 'name'], id], layout: {'text-field': 'Turned', 'text-size': 16, 'text-rotate': 45, 'text-padding': padding, 'text-allow-overlap': true}});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(-30, 'a'), point(30, 'b')]}}},
                layers: [layer('a', 0), layer('b', 10)]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            // The half width of the box that a query finds, from the point of the label to the right, in pixels.
            const reach = async (lng, id) => {
                const c = m.project([lng, 0]);
                let x = 0;
                while (x < 150 && (await m.queryRenderedFeatures([c.x + x + 1, c.y], {layers: [id]})).length) x++;
                return x;
            };
            const out = {plain: await reach(-30, 'a'), padded: await reach(30, 'b')};
            m.remove(); el.remove();
            return out;
        });
        check('[main] queryRenderedFeatures finds turned text on its box with text-padding added before the turn (#1734)',
            turned.plain > 10 && turned.padded - turned.plain >= 13 && turned.padded - turned.plain <= 15.5, JSON.stringify(turned));
        // On a map with bearing 45, text with `text-rotate` 45 and `text-rotation-alignment` map is boxed at 45 degrees, and
        // that box is turned by the bearing, as in MapLibre GL JS: half of its width is about (width + height) / 2. Text at
        // 90 degrees that faces the viewport is drawn the same way and keeps a box of half its height (#2037).
        const withBearing = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
            const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
            const layer = (id, rotate, align) => ({id, type: 'symbol', source: 'p', filter: ['==', ['get', 'name'], id], layout: {'text-field': 'Turned', 'text-size': 16, 'text-rotate': rotate, 'text-rotation-alignment': align, 'text-padding': 0, 'text-allow-overlap': true}});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, bearing: 45, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(-30, 'a'), point(30, 'b')]}}},
                layers: [layer('a', 45, 'map'), layer('b', 90, 'viewport')]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const reach = async (lng, id) => {
                const c = m.project([lng, 0]);
                let x = 0;
                while (x < 150 && (await m.queryRenderedFeatures([c.x + x + 1, c.y], {layers: [id]})).length) x++;
                return x;
            };
            const out = {map: await reach(-30, 'a'), viewport: await reach(30, 'b')};
            m.remove(); el.remove();
            return out;
        });
        check('[main] queryRenderedFeatures finds map-aligned turned text on a map with bearing on the box of MapLibre GL JS (#2037)',
            withBearing.viewport > 3 && withBearing.map - withBearing.viewport >= 15, JSON.stringify(withBearing));
        // A line too short for its label shows no text, and a query does not find it anywhere along the line. With a
        // `symbol-spacing` that leaves one label, the line is found only on the glyphs of that label. (The lines lie inside one
        // tile, and the spacing is shorter than the line: see the Found lines of #1916.)
        const fewLabels = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) for (const [name, x0, spacing] of [['short', 25, 250], ['spacing', 40, 600]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:200px'}));
                const line = (y, text) => ({type: 'Feature', properties: {name: text}, geometry: {type: 'LineString', coordinates: [[45 - x0, y], [45 + x0, y]]}});
                const m = new mod.Map({container: el, renderer, center: [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line(0, name === 'short' ? 'This label is far too long to fit on its short line at all, ever' : 'A long label along the line')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'symbol-spacing': spacing, 'text-field': ['get', 'name'], 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const a = m.project([45 - x0, 0]), b = m.project([45 + x0, 0]);
                let found = 0, points = 0;
                for (let x = a.x + 5; x < b.x; x += 10, points++) if ((await m.queryRenderedFeatures([x, a.y], {layers: ['t']})).length) found++;
                out[`${renderer}-${name}`] = {found, points};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find a line whose label does not fit on it, and finds a line with one label only on its glyphs, with both renderers (#1916)',
            ['main', 'worker'].every(r => fewLabels[`${r}-short`].found === 0 && fewLabels[`${r}-spacing`].found >= 12 && fewLabels[`${r}-spacing`].found <= 24), JSON.stringify(fewLabels));
        // Text along four curvy lines on the ground of a map at pitch 60 (`text-pitch-alignment: map`, the default
        // `text-max-angle`, the Open Sans Semibold glyph file of the render tests) is placed where MapLibre GL JS places it (#2942).
        // The turns of the text are measured on the screen, as MapLibre GL JS does for a flat map: measured in the tile, the
        // most curved line lost a third of its labels (the first form of #2939). The labels of a line are counted by the
        // points along the line, 8 for each of its 200 segments, where a query finds its text.
        // (The glyph range 0-255 of Open Sans Semibold, the font of the render tests, is a file of the repository: MapLibre GL JS needs glyph files.)
        const curvy = (lib, renderer) => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:700px;height:700px'}));
            const feats = [];
            for (const [i, amp] of [0.1, 0.2, 0.35, 0.6].entries()) {
                const c = [];
                for (let k = 0; k <= 200; k++) { const x = -0.6 + k * 0.006; c.push([x * 20, (0.5 - i * 0.3 + Math.sin(x * 28) * amp * 0.12) * 20 - 1]); }
                feats.push({type: 'Feature', properties: {i}, geometry: {type: 'LineString', coordinates: c}});
            }
            const m = new mod.Map({container: el, renderer, center: [0, -1], zoom: 5, pitch: 60, fadeDuration: 0, attributionControl: false, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: feats}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'symbol-spacing': 150, 'text-field': 'Curvy road label', 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-size': 16, 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            await new Promise(r => setTimeout(r, 500));
            const found = [];
            for (const f of feats) {
                let n = 0;
                const pts = f.geometry.coordinates;
                for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < 8; s++) {
                    const a = m.project(pts[k]), b = m.project(pts[k + 1]), t = s / 8;
                    if ((await m.queryRenderedFeatures([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t], {layers: ['t']})).length) n++;
                }
                found.push(n);
            }
            m.remove(); el.remove();
            return found;
        }, [lib, renderer]).catch(e => String(e));
        const curvyMl = await curvy('ml', 'main');
        for (const renderer of ['main', 'worker']) {
            const ours = await curvy('ours', renderer);
            check(`[main] text along four curvy lines on the ground at pitch 60 is placed where MapLibre GL JS places it, with renderer ${renderer} (#2942)`,
                Array.isArray(curvyMl) && Array.isArray(ours) && curvyMl.every(n => n > 300) && ours.every((n, i) => Math.abs(n - curvyMl[i]) <= 0.12 * curvyMl[i]), JSON.stringify({ml: curvyMl, ours}));
        }
        // Text along four sine lines of a flat map at pitch 0 (amplitudes of 0.5 to 2 degrees, the default `text-max-angle`) is
        // placed where MapLibre GL JS places it (#1017). Two faults dropped labels of the most curved line: the points of the line
        // were rounded to whole tile units before the turns under the text were added up, and the turns between the glyphs were
        // tested again at each placement, which MapLibre GL JS does not do (it was 1 or 2 labels of the 4 of MapLibre GL JS). The
        // labels of a line are counted by the points along the line, 2 for each tenth of a degree, where a query finds its text.
        const sine = (lib, renderer) => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
            const feats = [];
            for (const [i, amp] of [0.5, 1, 1.5, 2].entries()) {
                const c = [];
                for (let k = 0; k <= 600; k++) { const x = -30 + k * 0.1; c.push([x, 12 - i * 8 + amp * Math.sin((x + 7.8) * 2 * Math.PI / 10.5)]); }
                feats.push({type: 'Feature', properties: {i}, geometry: {type: 'LineString', coordinates: c}});
            }
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3.3, fadeDuration: 0, attributionControl: false, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: feats}}},
                layers: [{id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'symbol-spacing': 150, 'text-field': 'Main Street Avenue', 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-size': 16, 'text-pitch-alignment': 'map'}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            await new Promise(r => setTimeout(r, 500));
            const found = [];
            for (const f of feats) {
                let n = 0;
                const pts = f.geometry.coordinates;
                for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < 2; s++) {
                    const a = m.project(pts[k]), b = m.project(pts[k + 1]), x = a.x + (b.x - a.x) * s / 2, y = a.y + (b.y - a.y) * s / 2;
                    if (x >= 0 && y >= 0 && x <= 800 && y <= 600 && (await m.queryRenderedFeatures([x, y], {layers: ['t']})).length) n++;
                }
                found.push(n);
            }
            m.remove(); el.remove();
            return found;
        }, [lib, renderer]).catch(e => String(e));
        const sineMl = await sine('ml', 'main');
        for (const renderer of ['main', 'worker']) {
            const ours = await sine('ours', renderer);
            check(`[main] text along four sine lines of a flat map is placed where MapLibre GL JS places it, with renderer ${renderer} (#1017)`,
                Array.isArray(sineMl) && Array.isArray(ours) && sineMl.every(n => n > 400) && ours.every((n, i) => Math.abs(n - sineMl[i]) <= 0.05 * sineMl[i]), JSON.stringify({ml: sineMl, ours}));
        }
        // A query of text along a line finds it on the circles of its collision boxes, as MapLibre GL JS does, and not on the
        // corners of the squares around them: on a grid of points over a map of 1000 x 700 pixels at zoom 4, the points where
        // each library finds the label differ by a few at most, for a line in one tile and for a line that crosses the border
        // of two tiles (#2571). (The row is `[points of MapLibre GL JS, points of the library, extra, missed]`.)
        const lineGrid = (lib, renderer, coordinates) => page.evaluate(async ([lib, renderer, coordinates]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:1000px;height:700px'}));
            const m = new mod.Map({container: el, renderer, center: [10, 0], zoom: 4, fadeDuration: 0, attributionControl: false, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': 'A long label along the line', 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-size': 16, 'text-rotation-alignment': 'map'}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            await new Promise(r => setTimeout(r, 500));
            const found = [];
            for (let x = 0; x < 1000; x += 8) for (let y = 0; y < 700; y += 8) if ((await m.queryRenderedFeatures([x, y], {layers: ['t']})).length) found.push(x + ',' + y);
            m.remove(); el.remove();
            return found;
        }, [lib, renderer, coordinates]).catch(e => String(e));
        for (const [name, coordinates] of [['in one tile', [[2, -8], [10, 4], [20, 0]]], ['across a tile border', [[-18, -6], [-2, 5], [14, -4]]]]) {
            const ml = await lineGrid('ml', 'main', coordinates);
            for (const renderer of ['main', 'worker']) {
                const ours = await lineGrid('ours', renderer, coordinates);
                const extra = Array.isArray(ours) && Array.isArray(ml) ? ours.filter(k => !ml.includes(k)).length : -1, missed = Array.isArray(ours) && Array.isArray(ml) ? ml.filter(k => !ours.includes(k)).length : -1;
                check(`[main] queryRenderedFeatures finds text along a line ${name} at the points where MapLibre GL JS finds it, with renderer ${renderer} (#2571)`,
                    Array.isArray(ml) && ml.length > 10 && extra >= 0 && extra <= 2 && missed >= 0 && missed <= 2, JSON.stringify([Array.isArray(ml) ? ml.length : ml, Array.isArray(ours) ? ours.length : ours, extra, missed]));
            }
        }
        // Of two point labels whose texts collide, the hidden one is not found at its own point, which lies under the
        // text of the shown one: MapLibre GL JS finds only placed symbols (#1968).
        const hiddenPoint = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
                const m = new mod.Map({container: el, renderer, center: [1.5, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(0, 'First label'), point(3, 'Second label')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const ask = async lng => (await m.queryRenderedFeatures(m.project([lng, 0]), {layers: ['t']})).map(f => f.properties.name).sort().join('/');
                out[renderer] = [await ask(0), await ask(3)];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find a point label whose text is hidden by collision, with both renderers (#1968)',
            ['main', 'worker'].every(r => hiddenPoint[r][0] === 'First label' && hiddenPoint[r][1] === 'First label'), JSON.stringify(hiddenPoint));
        // A polygon in a symbol layer has its label at a point inside it. A query finds the polygon on the box of that label
        // and not elsewhere in the polygon, as MapLibre GL JS does (#1969).
        const polygonLabel = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {name: 'Area'}, geometry: {type: 'Polygon', coordinates: [[[35, -10], [55, -10], [55, 10], [35, 10], [35, -10]]]}}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const c = m.project([45, 0]), corner = m.project([37, 8]);
                const ask = async p => (await m.queryRenderedFeatures(p, {layers: ['t']})).length;
                out[renderer] = [await ask([c.x, c.y]), await ask([c.x + 8, c.y]), await ask([c.x + 60, c.y]), await ask([corner.x, corner.y])];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds a polygon of a symbol layer on its shown point label and not elsewhere, with both renderers (#1969)',
            ['main', 'worker'].every(r => polygonLabel[r].join() === '1,1,0,0'), JSON.stringify(polygonLabel));
        // A feature of a symbol layer that has no icon and no text (the `name` property is missing) has no label, and a query does
        // not find it, as MapLibre GL JS does not: not on a polygon, nor at a point, nor along a line (#2688).
        const textless = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const f = (geometry, name) => ({type: 'Feature', properties: name ? {name} : {}, geometry});
                const m = new mod.Map({container: el, renderer, center: [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [
                        f({type: 'Polygon', coordinates: [[[35, -10], [55, -10], [55, 10], [35, 10], [35, -10]]]}),
                        f({type: 'Point', coordinates: [60, 0]}),
                        f({type: 'LineString', coordinates: [[35, 15], [55, 15]]}),
                        f({type: 'Point', coordinates: [30, 0]}, 'Shown')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const ask = async ll => { const c = m.project(ll); return (await m.queryRenderedFeatures([c.x, c.y], {layers: ['t']})).length; };
                out[renderer] = [await ask([45, 0]), await ask([60, 0]), await ask([45, 15]), await ask([30, 0])];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find a feature of a symbol layer that has no icon and no text, with both renderers (#2688)',
            ['main', 'worker'].every(r => textless[r].join() === '0,0,0,1'), JSON.stringify(textless));
        // A polygon of a symbol layer with an icon and no text is found on the box of its icon (32 pixels and the padding of 2) and
        // not elsewhere in it, as in MapLibre GL JS, also where it lies in two tiles (the equator divides it at zoom 2). Of two
        // small polygons whose icons collide, the hidden one is not found; with `icon-allow-overlap` both are shown and found (#3509).
        // (The values: the middle, 10 and 30 pixels right of it, a corner of the large polygon, and the middle of the two small ones.)
        const iconPolygon = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) for (const overlap of [false, true]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const square = (x0, x1) => ({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[x0, -10], [x1, -10], [x1, 10], [x0, 10], [x0, -10]]]}});
                const m = new mod.Map({container: el, renderer, center: [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [square(35, 55), square(10, 10.5), square(10.2, 10.7)]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'icon-image': 'sq', 'icon-allow-overlap': overlap}}]}});
                m.addImage('sq', {width: 32, height: 32, data: new Uint8Array(32 * 32 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const c = m.project([45, 0]), corner = m.project([37, 8]), pair = m.project([10.35, 0]);
                const ask = async p => (await m.queryRenderedFeatures(p, {layers: ['t']})).length;
                out[`${renderer}${overlap ? '-overlap' : ''}`] = [await ask([c.x, c.y]), await ask([c.x + 10, c.y]), await ask([c.x + 30, c.y]), await ask([corner.x, corner.y]), await ask([pair.x, pair.y])].join();
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds a polygon of a symbol layer with an icon and no text only on its icon, with both renderers (#3509)',
            ['main', 'worker'].every(r => iconPolygon[r] === '1,1,0,0,1' && iconPolygon[`${r}-overlap`] === '1,1,0,0,2'), JSON.stringify(iconPolygon));
        // The same, when the text of the label has a `{name}` token (#2324).
        const tokenLabel = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {name: 'Area'}, geometry: {type: 'Polygon', coordinates: [[[35, -10], [55, -10], [55, 10], [35, 10], [35, -10]]]}}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': '{name}', 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const c = m.project([45, 0]);
                const ask = async p => (await m.queryRenderedFeatures(p, {layers: ['t']})).length;
                out[renderer] = [await ask([c.x, c.y]), await ask([c.x + 60, c.y])];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds a polygon whose text-field has a {token} on its label, with both renderers (#2324)',
            ['main', 'worker'].every(r => tokenLabel[r].join() === '1,0'), JSON.stringify(tokenLabel));
        // A property that cannot become text (an object whose own "toString" and "valueOf" are not functions), read by a
        // `{name}` token of text-field, gives that feature no text: the source is drawn, the map has no error event, and the
        // page has no error (#4272). (The values: the circles found at the two points, the error events, the page errors.)
        const badToken = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {}, pageErrors = [], onError = e => pageErrors.push(String(e.message ?? e.reason?.message ?? e.reason));
            addEventListener('error', onError); addEventListener('unhandledrejection', onError);
            const warn = console.warn;
            console.warn = () => {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const point = (x, o) => ({type: 'Feature', properties: {o}, geometry: {type: 'Point', coordinates: [x, 0]}});
                const m = new mod.Map({container: el, renderer, center: [10, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(0, JSON.parse('{"toString": 1, "valueOf": 1}')), point(20, 'ok')]}}},
                    layers: [{id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 6}}, {id: 't', type: 'symbol', source: 'p', layout: {'text-field': '{o}', 'text-size': 16, 'text-offset': [0, 2]}}]}});
                const errors = [];
                m.on('error', e => errors.push(String(e.error?.message ?? e.error)));
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const ask = async lng => (await m.queryRenderedFeatures(m.project([lng, 0]), {layers: ['c']})).length;
                out[renderer] = [await ask(0), await ask(20), errors.join(' | ') || 0];
                m.remove(); el.remove();
            }
            console.warn = warn;
            removeEventListener('error', onError); removeEventListener('unhandledrejection', onError);
            out.page = pageErrors.join(' | ') || 0;
            return out;
        });
        check('[main] a {token} of text-field that reads a property that cannot become text leaves the source drawn, with no error, with both renderers (#4272)',
            ['main', 'worker'].every(r => badToken[r].join() === '1,1,0') && badToken.page === 0, JSON.stringify(badToken));
        // An icon with `icon-allow-overlap` whose text-field is a token that names a member of `Object.prototype` has no text,
        // as the tiles draw it, and the query finds it on its icon (#4268). (The values: the features found on each icon.)
        const protoToken = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {}, tokens = ['{constructor}', '{__proto__}', '{toString}', '{hasOwnProperty}', '{missing}'];
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [20, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: Object.fromEntries(tokens.map((_, i) => [`p${i}`, {type: 'geojson', data: {type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [i * 10, 0]}}}])),
                    layers: tokens.map((t, i) => ({id: `t${i}`, type: 'symbol', source: `p${i}`, layout: {'icon-image': 'dot', 'icon-allow-overlap': true, 'text-field': t}}))}});
                m.addImage('dot', {width: 12, height: 12, data: new Uint8Array(12 * 12 * 4).map((_, j) => j % 4 === 1 || j % 4 === 3 ? 255 : 0)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                out[renderer] = [];
                for (let i = 0; i < tokens.length; i++) out[renderer].push((await m.queryRenderedFeatures(m.project([i * 10, 0]), {layers: [`t${i}`]})).length);
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds an icon whose text-field is {constructor}, {__proto__}, {toString} or {hasOwnProperty}, with both renderers (#4268)',
            ['main', 'worker'].every(r => protoToken[r].join() === '1,1,1,1,1'), JSON.stringify(protoToken));
        // With `icon-optional`, the wide icon of B collides with the text of A and is hidden, and the text of B is shown. A
        // query at the point of A, under the hidden icon, finds only A, as MapLibre GL JS 6.17 does (#2089).
        const hiddenIcon = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
                const m = new mod.Map({container: el, renderer, center: [5, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(0, 'A'), point(10, 'B')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 16,
                        'icon-image': ['case', ['==', ['get', 'name'], 'B'], 'bar', ''], 'icon-optional': true}}]}});
                m.addImage('bar', {width: 160, height: 16, data: new Uint8Array(160 * 16 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const ask = async lng => (await m.queryRenderedFeatures(m.project([lng, 0]), {layers: ['t']})).map(f => f.properties.name).sort().join('/');
                out[renderer] = [await ask(0), await ask(10)];
                m.remove(); el.remove();
                // (A second label B at the point of A, with its text hidden and its icon shown, is still found on its icon,
                // 60 pixels right of the point: the shown text there is A's.)
                const el2 = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m2 = new mod.Map({container: el2, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(0, 'A'), point(0, 'B')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'name'], 'text-size': 16,
                        'icon-image': ['case', ['==', ['get', 'name'], 'B'], 'bar', ''], 'text-optional': true, 'icon-allow-overlap': true}}]}});
                m2.addImage('bar', {width: 160, height: 16, data: new Uint8Array(160 * 16 * 4).fill(255)});
                await new Promise(r => { m2.once('idle', r); setTimeout(r, 8000); });
                const c = m2.project([0, 0]);
                out[renderer].push((await m2.queryRenderedFeatures([c.x + 60, c.y], {layers: ['t']})).map(f => f.properties.name).sort().join('/'));
                m2.remove(); el2.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find a label on its icon that collision hid with icon-optional, and finds a shown icon under the text of another label, with both renderers (#2089)',
            ['main', 'worker'].every(r => hiddenIcon[r].join() === 'A,B,B'), JSON.stringify(hiddenIcon));
        // A query tests the collision boxes that placement made, each with its feature, as MapLibre GL JS does (#2586):
        // an icon that icon-text-fit stretches 40 px around the text "A" is found 35 px right of and below its point (#2070); of
        // two labels "Same" at one point whose icons collide, only the one whose icon is shown is found (#2098); and line text
        // with text-translate [0, 40] is found in a band 16 px high 40 px below its line and not in one on the line (#2546).
        const placedBoxes = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            const point = (name, text) => ({type: 'Feature', properties: {name, text}, geometry: {type: 'Point', coordinates: [0, 0]}});
            const make = async (renderer, data, layout, paint = {}) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data}}, layers: [{id: 't', type: 'symbol', source: 'p', layout, paint}]}});
                for (const name of ['a', 'b']) m.addImage(name, {width: 60, height: 20, data: new Uint8Array(60 * 20 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const c = m.project([0, 0]), ask = async (dx, dy, r = 0) => (await m.queryRenderedFeatures(r ? [[c.x + dx - 280, c.y + dy - r], [c.x + dx + 280, c.y + dy + r]] : [c.x + dx, c.y + dy], {layers: ['t']})).map(f => f.properties.name).sort().join('/') || '-';
                return {ask, done: () => { m.remove(); el.remove(); }};
            };
            for (const renderer of ['main', 'worker']) {
                const fit = await make(renderer, point('F', 'A'), {'text-field': ['get', 'text'], 'icon-image': 'a', 'icon-text-fit': 'both', 'icon-text-fit-padding': [40, 40, 40, 40]});
                out[renderer] = [await fit.ask(35, 0), await fit.ask(0, 35)];
                fit.done();
                const same = await make(renderer, {type: 'FeatureCollection', features: [point('a', 'Same'), point('b', 'Same')]}, {'text-field': ['get', 'text'], 'icon-image': ['get', 'name'], 'icon-optional': true});
                out[renderer].push(await same.ask(0, 0));
                same.done();
                const line = await make(renderer, {type: 'Feature', properties: {name: 'L'}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}}, {'text-field': 'Line text here', 'symbol-placement': 'line'}, {'text-translate': [0, 40]});
                out[renderer].push(await line.ask(0, 40, 8), await line.ask(0, 0, 8));
                line.done();
            }
            return out;
        });
        check('[main] queryRenderedFeatures tests the collision boxes of placement: a fitted icon, the feature of a label, translated line text, with both renderers (#2586)',
            ['main', 'worker'].every(r => placedBoxes[r].join() === 'F,F,a,L,-'), JSON.stringify(placedBoxes));
        // A label at pitch 60 with `text-pitch-alignment: map` and an image of 20 x 10 that `icon-text-fit: both` with a padding of 30
        // stretches around the text "A" is found on the box of the fitted icon, as MapLibre GL JS finds it, and not only on the box of the
        // image: on a grid of points, the points where each library finds it differ by a few at most, and a point 25 px left of the
        // label (outside the image, inside the fitted icon) is found (#3036). (The icon lies on the ground too: one that faces the screen is found where it is drawn, #5807.)
        const fittedGround = (lib, renderer) => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:400px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, pitch: 60, fadeDuration: 0, attributionControl: false, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'A', 'icon-image': 'a', 'icon-text-fit': 'both', 'icon-text-fit-padding': [30, 30, 30, 30], 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'}}]}});
            m.addImage('a', {width: 20, height: 10, data: new Uint8Array(20 * 10 * 4).fill(255)});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const c = m.project([0, 0]), found = [];
            let side = false;
            for (let dy = -60; dy <= 60; dy += 4) for (let dx = -60; dx <= 60; dx += 4) {
                const hit = (await m.queryRenderedFeatures([c.x + dx, c.y + dy], {layers: ['t']})).length > 0;
                if (hit) found.push(dx + ',' + dy);
                if (hit && dx === -24 && dy === 0) side = true;
            }
            m.remove(); el.remove();
            return {n: found.length, found, side};
        }, [lib, renderer]).catch(e => String(e));
        const fittedMl = await fittedGround('ml', 'main');
        for (const renderer of ['main', 'worker']) {
            const ours = await fittedGround('ours', renderer);
            const diff = typeof ours === 'object' && typeof fittedMl === 'object' ? ours.found.filter(x => !fittedMl.found.includes(x)).length + fittedMl.found.filter(x => !ours.found.includes(x)).length : -1;
            check(`[main] queryRenderedFeatures finds a fitted icon at pitch 60 on the box of icon-text-fit, as MapLibre GL JS does, with renderer ${renderer} (#3036)`,
                typeof fittedMl === 'object' && fittedMl.side && ours.side && fittedMl.n > 20 && diff >= 0 && diff <= 0.15 * fittedMl.n, JSON.stringify({ml: [fittedMl.n, fittedMl.side], ours: [ours.n, ours.side], diff}));
        }
        // `icon-text-fit-padding` is not multiplied by `icon-size`, as in MapLibre GL JS: with `icon-size: 3` and a padding of 30, the
        // fitted icon of an image of 20 x 10 around the text "A" has the width that MapLibre GL JS gives it, within 3 px (#4200).
        const fitSpan = (lib, renderer) => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, fadeDuration: 0, attributionControl: false, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'A', 'icon-image': 'a', 'icon-text-fit': 'both', 'icon-text-fit-padding': [30, 30, 30, 30], 'icon-size': 3}}]}});
            m.addImage('a', {width: 20, height: 10, data: new Uint8Array(20 * 10 * 4).fill(255)});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const c = m.project([0, 0]);
            let lo = Infinity, hi = -Infinity;
            for (let dx = -250; dx <= 250; dx += 2) if ((await m.queryRenderedFeatures([c.x + dx, c.y], {layers: ['t']})).length) { lo = Math.min(lo, dx); hi = Math.max(hi, dx); }
            m.remove(); el.remove();
            return hi - lo;
        }, [lib, renderer]).catch(e => String(e));
        const fitSpanMl = await fitSpan('ml', 'main');
        for (const renderer of ['main', 'worker']) {
            const ours = await fitSpan('ours', renderer);
            check(`[main] a fitted icon with icon-size 3 does not scale icon-text-fit-padding by it, as in MapLibre GL JS, with renderer ${renderer} (#4200)`,
                typeof ours === 'number' && typeof fitSpanMl === 'number' && fitSpanMl > 40 && Math.abs(ours - fitSpanMl) <= 3, JSON.stringify({ml: fitSpanMl, ours}));
        }
        // Of two icons without text whose boxes collide, the hidden one is not found, at its own point or over the whole
        // view: MapLibre GL JS finds only placed symbols (#2181).
        const hiddenIcons = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const point = (x, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [x, 0]}});
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [point(0, 'A'), point(0.5, 'B')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'icon-image': 'sq'}}]}});
                m.addImage('sq', {width: 32, height: 32, data: new Uint8Array(32 * 32 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const names = fs => fs.map(f => f.properties.name).sort().join('/');
                out[renderer] = [names(await m.queryRenderedFeatures({layers: ['t']})), names(await m.queryRenderedFeatures(m.project([0.5, 0]), {layers: ['t']}))];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find an icon that collision hid, with both renderers (#2181)',
            ['main', 'worker'].every(r => hiddenIcons[r].join() === 'A,A'), JSON.stringify(hiddenIcons));
        // Of two identical lines with an icon each, whose icons collide, the hidden one is not found over the view, and the
        // shown one is found on its icon and not along the whole line: MapLibre GL JS finds only placed symbols (#2243).
        const hiddenLineIcons = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const line = name => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: [[-30, 0], [30, 0]]}});
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line('A'), line('B')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'symbol-spacing': 250, 'icon-image': 'sq'}}]}});
                m.addImage('sq', {width: 32, height: 32, data: new Uint8Array(32 * 32 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const all = await m.queryRenderedFeatures({layers: ['t']}), a = m.project([-30, 0]), b = m.project([30, 0]);
                let found = 0, points = 0;
                for (let x = a.x + 5; x < b.x; x += 10, points++) if ((await m.queryRenderedFeatures([x, a.y], {layers: ['t']})).length) found++;
                out[renderer] = {all: all.length, found, points};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds a line with an icon only on its shown icon, with both renderers (#2243)',
            ['main', 'worker'].every(r => hiddenLineIcons[r].all >= 1 && hiddenLineIcons[r].found >= 2 && hiddenLineIcons[r].found <= 12), JSON.stringify(hiddenLineIcons));
        // A label of a layer with an icon belongs to the line that made it, as in MapLibre GL JS: a street V of the same
        // layer that crosses the label of A at its icon is not found on that icon or on a glyph of A. The text has a token (#2243).
        const crossedLabel = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const line = (c, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: c}});
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                // (Each line is shorter than `symbol-spacing`, so it has one label, with its point and its icon at the middle
                // of the line. A's middle is where V crosses, and V's middle is out of view to the north. Both lie in one tile.)
                const m = new mod.Map({container: el, renderer, center: [45, 20], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line([[25, 20], [65, 20]], 'Main street'), line([[45, 18], [45, 64]], 'V')]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': '{name}', 'text-size': 16, 'icon-image': 'dot',
                        'text-allow-overlap': true, 'icon-allow-overlap': true}}]}});
                m.addImage('dot', {width: 8, height: 8, data: new Uint8Array(256).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const c = m.project([45, 20]), ask = async x => (await m.queryRenderedFeatures([x, c.y], {layers: ['t']})).map(f => f.properties.name).sort().join('/');
                out[renderer] = [await ask(c.x), await ask(c.x - 20)];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures does not find a line with an icon on the label of a line that it crosses, with both renderers (#2243)',
            ['main', 'worker'].every(r => crossedLabel[r].join() === 'Main street,Main street'), JSON.stringify(crossedLabel));
        // The glyph boxes of text on a line stay on the line: long text does not widen the query of a line with an icon of
        // the same layer, a glyph belongs to the street under it and not to a street that crosses the label's middle, and
        // on a map tilted by 60 degrees the boxes are centered on the line (#1735). The text uses the Open Sans Semibold glyph
        // file of the repository (routed above), so its width is the same on every machine: the label fits on its line in each
        // of the two tiles with a few pixels to spare, as in MapLibre GL JS. (With the fonts of the system the width depended
        // on the machine: with DejaVu Sans as the only font it was 206 px, and MapLibre GL JS places no label then; #2419.)
        const lineText = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const line = (c, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: c}}), A = line([[-40, 0], [40, 0]], 'A long label along the line');
            const make = async (features, layout, pitch = 0) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, pitch, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf', sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold'], 'text-size': 16, ...layout}}]}});
                m.addImage('dot', {width: 8, height: 8, data: new Uint8Array(256).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                return {m, done: () => { m.remove(); el.remove(); }};
            };
            const ask = async (m, x, y) => (await m.queryRenderedFeatures([x, y], {layers: ['t']})).map(f => f.properties.name).sort().join('/');
            const out = {};
            let {m, done} = await make([A, line([[30, -30], [30, 30]], 'V')], {'icon-image': ['case', ['==', ['get', 'name'], 'V'], 'dot', ''], 'text-allow-overlap': true});
            const v = m.project([30, 0]);
            // (The icon of V is drawn at the anchor of its label, which is not at the middle of the line: find it on the line.)
            let at = 0;
            for (let dy = -140; dy <= 140 && !at; dy++) if (await ask(m, v.x, v.y + dy) === 'V') at = dy;
            out.icon = [await ask(m, v.x, v.y + at), await ask(m, v.x - 50, v.y + at)];
            done();
            ({m, done} = await make([A], {}));
            const a = m.project([-40, 0]), b = m.project([40, 0]), found = [];
            for (let x = a.x; x < b.x; x++) if (await ask(m, x, a.y)) found.push(x);
            done();
            // (The street B crosses at the middle of the text, where the label's point is.)
            const lng = ((found[0] + found.at(-1)) / 2 - a.x) / (b.x - a.x) * 80 - 40;
            ({m, done} = await make([A, line([[lng, -30], [lng, 30]], 'B')], {}));
            out.cross = await ask(m, found[0] + 3, a.y);
            done();
            ({m, done} = await make([A], {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'}, 60));
            // (The text is found on the circles of placement, which end a little inside its first and last glyph: the column is
            // the middle of the first circle that the row through the center of the map meets.)
            const c = m.project([0, 0]), across = [];
            let left = 0;
            while (left < 600 && !await ask(m, left, c.y)) left++;
            for (let dy = -30; dy <= 30; dy++) if (await ask(m, left + 8, c.y + dy)) across.push(dy);
            out.pitch = [across[0], across.at(-1)];
            done();
            return out;
        });
        check('[main] queryRenderedFeatures: text on a line does not widen the query of a line with an icon, a glyph belongs to the street under it, and at pitch 60 the glyph boxes are centered on the line (#1735)',
            lineText.icon[0] === 'V' && lineText.icon[1] === '' && lineText.cross === 'A long label along the line' && lineText.pitch[0] < -5 && Math.abs(lineText.pitch[0] + lineText.pitch[1]) <= 2, JSON.stringify(lineText));
        // A road that comes as three lines that meet end to end has one label, and the label belongs to one of the lines, as in
        // MapLibre GL JS (#2460). A query of the whole view finds that line once, and a query on a glyph finds it where the glyph is,
        // also over the part of the road that is another line. (The lines lie in one tile, and the label spans all three. The glyphs are the
        // Open Sans Semibold file of the repository, so that the result does not depend on the fonts of the machine.)
        const roadParts = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const line = (a, b) => ({type: 'Feature', properties: {name: 'A long label along the line'}, geometry: {type: 'LineString', coordinates: [a, b]}});
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line([-40, 0], [-13, 0]), line([-13, 0], [13, 0]), line([13, 0], [40, 0])]}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-size': 16}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                // (The row through the road is scanned from end to end, because the text is found on its circles, which leave a gap
                // between them and end inside its first and last glyph. `found` counts the hits in each of the three lines, and each line must have one.)
                const y = m.project([0, 0]).y, found = [0, 0, 0], a = m.project([-40, 0]).x, b = m.project([40, 0]).x;
                let most = 0;
                for (let x = a; x < b; x += 2) {
                    const n = (await m.queryRenderedFeatures([x, y], {layers: ['t']})).length, lng = -40 + (x - a) / (b - a) * 80;
                    most = Math.max(most, n);
                    if (n) found[lng < -13 ? 0 : lng < 13 ? 1 : 2]++;
                }
                out[renderer] = {all: (await m.queryRenderedFeatures({layers: ['t']})).length, most, found};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures finds the label of a road that comes as several lines once, with both renderers (#2460)',
            ['main', 'worker'].every(r => roadParts[r].all === 1 && roadParts[r].most === 1 && roadParts[r].found.every(n => n > 0)), JSON.stringify(roadParts));
        // On the globe a query finds text on a line where its glyphs are drawn, as MapLibre GL JS does: the line between
        // two of its points is a curve on the screen, and the glyphs lie on that curve (#1995). The map is cut into cells
        // of 25 pixels; each cell with dark pixels of the text must be found by a query of the cell, at zoom 2.5 and across
        // the antimeridian. (A cell next to the text can be found too, on the padding of a glyph box. Each line lies
        // in one tile of zoom 2, or crosses the antimeridian with 60 degrees on each side, so that its text fits. The glyphs are the
        // Open Sans Semibold file of the repository, so that the result does not depend on the fonts of the machine: in a
        // narrower font, such as FreeSans or Carlito in Chromium, "Antimeridian" covers four cells, fewer than the five that the check asks; #3906.)
        const globeText = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const [name, center, coordinates, field] of [['zoom', [45, 20], [[5, 35], [85, 35]], 'A label that follows'], ['antimeridian', [180, 20], [[120, 35], [240, 35]], 'Antimeridian']]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', center, zoom: 2.5, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'globe'}, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'text-field': field, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'text-size': 24}, paint: {'text-color': '#000'}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const bmp = await createImageBitmap(await m.toBlob()), k = bmp.width / 600, c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, dark = new Map();
                for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) {
                    const i = (y * bmp.width + x) * 4;
                    if (d[i + 3] > 200 && d[i] < 80 && d[i + 1] < 80 && d[i + 2] < 80) { const key = Math.floor(x / k / 25) + ',' + Math.floor(y / k / 25); dark.set(key, (dark.get(key) ?? 0) + 1); }
                }
                let text = 0, found = 0, others = 0;
                for (let x = 0; x < 600; x += 25) for (let y = 0; y < 400; y += 25) {
                    const hit = (await m.queryRenderedFeatures([[x, y], [x + 25, y + 25]], {layers: ['t']})).length > 0;
                    if ((dark.get(x / 25 + ',' + y / 25) ?? 0) > 3 * k * k) { text++; if (hit) found++; } else if (hit) others++;
                }
                out[name] = {text, found, others};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures on the globe finds text on a line in each cell where its glyphs are drawn, at zoom 2.5 and across the antimeridian (#1995)',
            Object.values(globeText).every(r => r.text >= 5 && r.found === r.text && r.others <= 2 * r.text), JSON.stringify(globeText));
        // On the globe without pitch, point text with `text-pitch-alignment: map` lies on the sphere (#2012), and a query
        // finds it where it is drawn: the row and the column through its point hit no farther than 10 pixels from its
        // dark pixels, with both renderers. (Its box for queries had the size of flat text, 16 pixels wider on each side.)
        const globePoint = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:600px'}));
                const m = new mod.Map({container: el, renderer, center: [0, -28.3], zoom: 1.5, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [28.3, 0]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'HHHHH', 'text-size': 24, 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'}, paint: {'text-color': '#000'}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const bmp = await createImageBitmap(await m.toBlob()), k = bmp.width / 600, c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                // (The dark pixels of the text, near its point: the space around the globe is not counted.)
                const p = m.project([28.3, 0]), d = c.getImageData(0, 0, bmp.width, bmp.height).data, drawn = [1e9, 1e9, -1e9, -1e9];
                for (let y = Math.round((p.y - 80) * k); y < (p.y + 80) * k; y++) for (let x = Math.round((p.x - 120) * k); x < (p.x + 120) * k; x++) {
                    const i = (y * bmp.width + x) * 4;
                    if (d[i + 3] > 200 && d[i] < 80 && d[i + 1] < 80 && d[i + 2] < 80) drawn.splice(0, 4, Math.min(drawn[0], x / k), Math.min(drawn[1], y / k), Math.max(drawn[2], x / k), Math.max(drawn[3], y / k));
                }
                const hit = async (x, y) => (await m.queryRenderedFeatures([x, y], {layers: ['t']})).length > 0, xs = [], ys = [];
                for (let x = Math.round(p.x) - 120; x <= p.x + 120; x++) if (await hit(x, p.y)) xs.push(x);
                for (let y = Math.round(p.y) - 80; y <= p.y + 80; y++) if (await hit(p.x, y)) ys.push(y);
                out[renderer] = {drawn: drawn.map(Math.round), x: [xs[0], xs.at(-1)], y: [ys[0], ys.at(-1)]};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures on the globe without pitch finds point text with text-pitch-alignment map where it is drawn, with both renderers (#2012)',
            Object.values(globePoint).every(r => r.drawn[2] - r.drawn[0] > 30 && r.drawn[2] - r.drawn[0] < 200 && r.x[0] >= r.drawn[0] - 10 && r.x[1] <= r.drawn[2] + 10 && r.y[0] >= r.drawn[1] - 10 && r.y[1] <= r.drawn[3] + 10 && r.x[1] - r.x[0] > 30),
            JSON.stringify(globePoint));
        // On the globe at pitch 50 the top corners of the canvas are off the sphere, at latitude 51, and the middle of the
        // top edge shows latitude 66: a query of the whole view finds the label at 60 that is drawn there, as a query at
        // its point does (#2446). (The tiles were asked with the rectangle around the four corners only.)
        const globeTop = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:600px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 30], zoom: 2, pitch: 50, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [[0, 45], [0, 60]].map(c => ({type: 'Feature', properties: {lat: c[1]}, geometry: {type: 'Point', coordinates: c}}))}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'HH', 'text-size': 24, 'text-pitch-alignment': 'map', 'text-allow-overlap': true}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const p = m.project([0, 60]);
                out[renderer] = {all: (await m.queryRenderedFeatures({layers: ['t']})).map(f => f.properties.lat).sort(), atPoint: (await m.queryRenderedFeatures([p.x, p.y], {layers: ['t']})).length, corner: Math.round(m.unproject([0, 0]).lat)};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] queryRenderedFeatures of the whole view on the globe at pitch 50 finds a label near the top edge that is past the latitude of the corners, with both renderers (#2446)',
            Object.values(globeTop).every(r => r.all.join() === '45,60' && r.atPoint === 1 && r.corner < 60), JSON.stringify(globeTop));
        // On the globe each corner of an icon on the ground goes through the sphere at its own place, as in MapLibre GL JS
        // 6.17 (served at /ml/): a red icon of 40 pixels off the center has the width and the height of MapLibre's within
        // 1 pixel (2 and 3 pixels more with one frame at the anchor, #2194). With `icon-offset` neither has the
        // perspective ratio (MapLibre's `u_is_offset`). Without it the icon is larger on the ground by the ratio, also at
        // pitch 0 (it was 4 to 6 pixels smaller without the ratio, #2012). (The width and the height are those of a
        // rectangle with the spread of the red, which each pixel adds by how much of it is red: the bound of the pixels
        // above a threshold of red grew by 2 pixels when one pixel of the antialiased edge crossed the threshold, with the
        // icon within 0.06 pixel of MapLibre's, #4579.)
        const globeIcon = await page.evaluate(async () => {
            const out = {};
            for (const lib of ['ml', 'mjr']) for (const at of [[60, 45], [-50, 50]]) for (const offset of [true, false]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:512px;height:512px'}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red', ...offset ? {'icon-offset': [0, 0]} : {}, 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map'}}]}});
                const red = new Uint8Array(40 * 40 * 4);
                for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
                m.addImage('red', {width: 40, height: 40, data: red});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const bmp = await createImageBitmap(await new Promise(r => m.getCanvas().toBlob(r))), k = bmp.width / 512, c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
                let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0;
                for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) {
                    const i = (y * bmp.width + x) * 4, a = Math.min(1, Math.max(0, (d[i] - d[i + 1]) / 255));
                    n += a; sx += a * x; sy += a * y; sxx += a * x * x; syy += a * y * y;
                }
                // (A rectangle of width w has the variance w² / 12 across it.)
                out[`${lib} ${at}${offset ? ' offset' : ''}`] = [Math.sqrt(12 * (sxx / n - (sx / n) ** 2)) / k, Math.sqrt(12 * (syy / n - (sy / n) ** 2)) / k].map(v => Math.round(v * 100) / 100);
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] on the globe an icon on the ground off the center has the width and the height of MapLibre GL JS within 1 pixel, with and without icon-offset (#2194, #2012)',
            ['60,45', '-50,50', '60,45 offset', '-50,50 offset'].every(at => globeIcon['ml ' + at].every((v, i) => v > 10 && Math.abs(v - globeIcon['mjr ' + at][i]) <= 1)), JSON.stringify(globeIcon));
        // On the globe at pitch 0 an icon that faces the viewer far from the center is smaller by the perspective ratio, as in
        // MapLibre GL JS 6.17: a red icon of 40 pixels 55 degrees from the center is 37 × 36 pixels there. Without the ratio it
        // was 40 × 40 (#2201). It is so with both renderers and for an icon that needs no place among the labels
        // (`icon-allow-overlap`, drawn by the GPU), and on Mercator at pitch 0 the icon keeps its 40 pixels.
        const globeFacing = await page.evaluate(async () => {
            const out = {};
            for (const [name, lib, proj, renderer, overlap] of [['ml globe', 'ml', 'globe', 'main', false], ['ml mercator', 'ml', 'mercator', 'main', false],
                ['main', 'mjr', 'globe', 'main', false], ['worker', 'mjr', 'globe', 'worker', false], ['overlap', 'mjr', 'globe', 'main', true], ['mercator', 'mjr', 'mercator', 'main', false]]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:512px;height:512px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: proj},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: proj === 'globe' ? [55, 0] : [40, 0]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red', ...overlap ? {'icon-allow-overlap': true, 'icon-ignore-placement': true} : {}}}]}});
                const red = new Uint8Array(40 * 40 * 4);
                for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
                m.addImage('red', {width: 40, height: 40, data: red});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const bmp = await createImageBitmap(await new Promise(r => m.getCanvas().toBlob(r))), k = bmp.width / 512, c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, box = [Infinity, Infinity, -Infinity, -Infinity];
                for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) {
                    const i = (y * bmp.width + x) * 4;
                    if (d[i] > 200 && d[i + 1] < 100 && d[i + 2] < 100) box.splice(0, 4, Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x + 1), Math.max(box[3], y + 1));
                }
                out[name] = [(box[2] - box[0]) / k, (box[3] - box[1]) / k];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] on the globe at pitch 0 an icon that faces the viewer 55 degrees from the center has the size of MapLibre GL JS within 1 pixel, and 40 pixels on Mercator (#2201)',
            globeFacing['ml globe'].every(v => v < 39) && ['main', 'worker', 'overlap'].every(n => globeFacing[n].every((v, i) => Math.abs(v - globeFacing['ml globe'][i]) <= 1))
            && globeFacing.mercator.every((v, i) => v === 40 && globeFacing['ml mercator'][i] === 40), JSON.stringify(globeFacing));
        // A large icon on the ground far from the center of the globe is drawn on the pixels where MapLibre GL JS 6.17 draws
        // it: of a red icon of 60 pixels at pitch 40, which the globe shows edge on near the horizon, and one of 100 pixels at
        // pitch 0, at most a tenth of the pixels that are at least half red in one library are not in the other, with both
        // renderers. (With corners from the frame at the center of the icon, they were 5 to 12 pixels larger, #2297. With
        // the quad of the image alone, without MapLibre's border of one pixel, which goes through the sphere too, and with
        // its texture interpolated on the screen, 55 of 73 and 112 of 337 pixels differed, #2575. The size of the edge-on
        // icon is no measure: it comes from a few faint pixels at its ends, and it was 2 to 4 pixels off in either direction.)
        const globeBigIcon = await page.evaluate(async () => {
            const out = {};
            for (const [lib, renderer] of [['ml', 'main'], ['mjr', 'main'], ['mjr', 'worker']]) for (const [at, pitch, size] of [[[-60, 20], 40, 60], [[-75, 30], 0, 100]]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:512px;height:512px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 1, pitch, attributionControl: false, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map'}}]}});
                const red = new Uint8Array(size * size * 4);
                for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
                m.addImage('red', {width: size, height: size, data: red});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const bmp = await createImageBitmap(await new Promise(r => m.getCanvas().toBlob(r))), k = bmp.width / 512, c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, shown = [];
                for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 128 && d[i + 2] < 128) shown.push(i / 4);
                out[`${lib} ${renderer} ${at}`] = shown;
                m.remove(); el.remove();
            }
            // (For each icon of map-jr-gl: the pixels of MapLibre's, and those that are in one of the two only.)
            const diff = {};
            for (const key of Object.keys(out).filter(key => key.startsWith('mjr'))) {
                const ml = new Set(out['ml main ' + key.split(' ')[2]]), mjr = new Set(out[key]);
                diff[key] = [ml.size, [...ml].filter(p => !mjr.has(p)).length + [...mjr].filter(p => !ml.has(p)).length];
            }
            return diff;
        });
        check('[main] on the globe a large icon on the ground far from the center is drawn on the pixels of MapLibre GL JS, also edge on, with both renderers (#2297, #2575)',
            Object.keys(globeBigIcon).length === 4 && Object.values(globeBigIcon).every(([n, off]) => n > 50 && off <= n / 10), JSON.stringify(globeBigIcon));
        // With `text-pitch-alignment: map` the query box of an icon on the ground has its corners where MapLibre GL JS 6.17
        // projects them: the edges of the box of a red icon of 100 pixels (left, up, right and down from its point, where
        // `queryRenderedFeatures` still finds it) are within 1 pixel of MapLibre's, on the globe at pitch 0, 40 and 30 with
        // a bearing, and on Mercator at pitch 40, with both renderers. It was the box that faces the viewer, off by up to
        // 20 pixels (#2336). With the default `text-pitch-alignment` the box faces the viewer in both libraries.
        const groundQuery = await page.evaluate(async () => {
            const out = {};
            const cases = [['globe', [-75, 30], 0, 0, 'map', 'viewport'], ['globe', [-60, 20], 40, 0, 'map', 'viewport'], ['globe', [-60, 20], 30, 30, 'map', 'map'],
                ['globe', [-60, 20], 30, 30, 'map', 'viewport'], ['mercator', [-30, 10], 40, 20, 'map', 'map'], ['globe', [-75, 30], 0, 0, 'auto', 'viewport']];
            for (const [lib, renderer] of [['ml', 'main'], ['mjr', 'main'], ['mjr', 'worker']]) for (const [proj, at, pitch, bearing, tp, ta] of cases) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:1024px;height:768px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: proj === 'globe' ? 1 : 3, pitch, bearing, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: proj},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at}}}},
                    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'text-pitch-alignment': tp, 'text-rotation-alignment': ta}}]}});
                m.addImage('red', {width: 100, height: 100, data: new Uint8Array(100 * 100 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const p = m.project(at), hit = async (x, y) => (await m.queryRenderedFeatures([x, y], {layers: ['s']})).length > 0;
                // (The last pixel from the point that finds the icon, in each direction: the box is convex.)
                const edge = async (dx, dy) => { let lo = 0, hi = 150; while (hi - lo > 1) { const d = (lo + hi) >> 1; if (await hit(p.x + dx * d, p.y + dy * d)) lo = d; else hi = d; } return lo; };
                out[`${lib} ${renderer} ${proj} ${at} ${pitch} ${bearing} ${tp} ${ta}`] = [await edge(-1, 0), await edge(0, -1), await edge(1, 0), await edge(0, 1)];
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] with text-pitch-alignment map the query box of an icon on the ground has the edges of MapLibre GL JS within 1 pixel, on the globe and on Mercator, with both renderers (#2336)',
            Object.keys(groundQuery).filter(k => k.startsWith('ml ')).every(k => groundQuery[k].every(v => v > 5) && ['main', 'worker'].every(r => groundQuery[k.replace('ml main', 'mjr ' + r)].every((v, i) => Math.abs(v - groundQuery[k][i]) <= 1))), JSON.stringify(groundQuery));
        // A point query finds an icon from the left edge of its collision box up to and without the right edge, and from
        // the top edge up to and without the bottom edge, as MapLibre GL JS tests a point in a box. A 60 x 24 icon
        // at the center of the view with icon-padding 2 has the box [-32, 32) x [-14, 14) at pitch 0 and 60, and with
        // icon-padding 0 the box [-30, 30) x [-12, 12). Before, a point on the right or the bottom edge found it too (#2507).
        const edgeQuery = await page.evaluate(async () => {
            const out = {};
            for (const [lib, renderer] of [['ml', 'main'], ['mjr', 'main'], ['mjr', 'worker']]) for (const [pitch, pad] of [[0, 2], [60, 2], [60, 0]]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:500px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, pitch, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'w', 'icon-pitch-alignment': 'map', 'icon-padding': pad}}]}});
                m.addImage('w', {width: 60, height: 24, data: new Uint8Array(60 * 24 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const w = 30 + pad, h = 12 + pad, hit = async (dx, dy) => (await m.queryRenderedFeatures([300 + dx, 250 + dy], {layers: ['s']})).length;
                // (Left, top, right and bottom edge, and the point just inside the right and the bottom edge.)
                out[`${lib} ${renderer} ${pitch} ${pad}`] = [await hit(-w, 0), await hit(0, -h), await hit(w, 0), await hit(0, h), await hit(w - 0.25, 0), await hit(0, h - 0.25)].join('');
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a point query finds an icon on the left and the top edge of its box and not on the right and the bottom edge, as MapLibre GL JS, with both renderers (#2507)',
            Object.values(edgeQuery).length === 9 && Object.values(edgeQuery).every(v => v === '110011'), JSON.stringify(edgeQuery));
        // While the map tilts, a query finds text on the ground and an icon with `icon-translate` where they are drawn (#5858). The place is the middle of the
        // pixels at rest at pitch 60. A jump to that pitch and the questions are in one task, so no placement comes between them: the symbol
        // is found at that place, and not at its place of pitch 30, where its box stayed before.
        const tiltQuery = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const kinds = {text: {'text-field': 'MMMM', 'text-size': 20, 'text-offset': [0, 7], 'text-pitch-alignment': 'map'}, icon: {'icon-image': 'w'}};
            for (const renderer of ['main', 'worker']) for (const kind in kinds) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:500px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                    layers: [{id: 's', type: 'symbol', source: 'p', layout: kinds[kind], paint: {'text-color': '#f00', 'icon-translate': [0, 140]}}]}});
                m.addImage('w', {width: 60, height: 24, data: new Uint8Array(60 * 24 * 4).fill(255)});
                const idle = () => new Promise((ok, no) => { m.once('idle', ok); setTimeout(() => no(Error('no idle')), 30000); });
                const middle = async () => {
                    const b = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: b.width, height: b.height}).getContext('2d');
                    c.drawImage(b, 0, 0);
                    const d = c.getImageData(0, 0, b.width, b.height).data;
                    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
                    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { const x = i / 4 % b.width, y = Math.floor(i / 4 / b.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                    return [(x0 + x1 + 1) / 2 * 600 / b.width, (y0 + y1 + 1) / 2 * 500 / b.height];
                };
                const ask = async p => (await m.queryRenderedFeatures(p, {layers: ['s']})).length;
                try {
                    await idle();
                    const at60 = await middle(), rest = await ask(at60);
                    let next = idle(); m.jumpTo({pitch: 30}); await next;
                    const at30 = await middle();
                    next = idle(); m.jumpTo({pitch: 60});
                    const [there, before] = await Promise.all([ask(at60), ask(at30)]);
                    await next;
                    out[`${renderer} ${kind}`] = {rest, there, before, moved: Math.round(at30[1] - at60[1])};
                } catch (e) { out[`${renderer} ${kind}`] = {error: e.message}; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] while the map tilts, a query finds text on the ground and an icon with a translate where they are drawn, with both renderers (#5858)',
            Object.values(tiltQuery).length === 4 && Object.values(tiltQuery).every(r => r.rest === 1 && r.there === 1 && r.before === 0 && r.moved > 25), JSON.stringify(tiltQuery));
        // In the middle of a transition of `text-translate` and `icon-translate` on a map at rest, a query finds text, an icon, an icon that may overlap and
        // an icon that is fitted to its text where they are drawn, and not where they were (#5989). `setNow` stops the time in the transition, and the
        // picture tells where the symbols are drawn. The query before the transition keeps the reach of the icons.
        const midway = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const colors = {text: [255, 0, 0], icon: [0, 160, 0], over: [0, 0, 255], fit: [255, 0, 255]}, names = Object.keys(colors);
            const g = Object.assign(document.createElement('canvas'), {width: 600, height: 500}).getContext('2d', {willReadFrequently: true});
            for (const renderer of ['main', 'worker']) for (const [kind, view, anchor] of [['flat', {}, 'map'], ['tilted', {pitch: 50, bearing: 40}, 'viewport']]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:500px'}));
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                // The middle of the pixels of each color.
                const drawn = async () => {
                    const next = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 500); g.drawImage(m.getCanvas(), 0, 0, 600, 500); });
                    m.triggerRepaint(); await next;
                    const px = g.getImageData(0, 0, 600, 500).data;
                    return names.map(id => {
                        const b = [1e9, 1e9, -1, -1];
                        for (let i = 0; i < px.length; i += 4) if (colors[id].every((v, c) => Math.abs(px[i + c] - v) < 30)) { const x = i / 4 % 600, y = Math.floor(i / 2400); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
                        return b[2] < 0 ? null : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
                    });
                };
                const ask = async at => { const found = []; for (const [i, id] of names.entries()) found.push((await m.queryRenderedFeatures(at[i], {layers: [id]})).length); return found.join(''); };
                try {
                    await event('idle');
                    for (const [i, id] of names.entries()) {
                        m.addImage(id, {width: 20, height: 20, data: new Uint8Array(1600).map((_, k) => k % 4 === 3 ? 255 : colors[id][k % 4])});
                        const c = m.unproject([90 + 140 * i, 180]), text = {'text-field': 'MM', 'text-size': 20}, icon = {'icon-image': id};
                        m.addSource(id, {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}});
                        m.addLayer({id, type: 'symbol', source: id, layout: id === 'text' ? text : id === 'icon' ? icon : id === 'over' ? {...icon, 'icon-allow-overlap': true, 'icon-ignore-placement': true} : {...text, ...icon, 'icon-text-fit': 'both'},
                            paint: {'text-color': `rgb(${colors[id]})`, 'text-translate-anchor': anchor, 'icon-translate-anchor': anchor, 'text-translate-transition': {duration: 10000}, 'icon-translate-transition': {duration: 10000}}});
                    }
                    await event('idle');
                    const start = await drawn(), rest = await ask(start), t = performance.now();
                    mod.setNow(t);
                    for (const id of names) for (const k of ['text-translate', 'icon-translate']) m.setPaintProperty(id, k, [0, 150]);
                    await drawn();
                    mod.setNow(t + 5000);
                    // (The picture is that of the stopped time once each symbol has moved and two readings are the same.)
                    let at = await drawn(), last = '';
                    for (const until = performance.now() + 30000; last !== JSON.stringify(at) || at.some((p, i) => !p || Math.hypot(p[0] - start[i][0], p[1] - start[i][1]) < 40);) {
                        if (performance.now() > until) throw Error('the symbols did not move: ' + JSON.stringify([start, at]));
                        last = JSON.stringify(at); at = await drawn();
                    }
                    out[`${renderer} ${kind}`] = `${rest} ${await ask(at)} ${await ask(start)}`;
                } catch (e) { out[`${renderer} ${kind}`] = e.message; } finally { mod.restoreNow(); }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] in the middle of a transition of text-translate and icon-translate, a query finds each symbol where it is drawn, with both renderers (#5989)',
            Object.keys(midway).length === 4 && Object.values(midway).every(v => v === '1111 1111 0000'), JSON.stringify(midway));
        // A query finds an icon that is fitted to text with another rotation or pitch alignment at each point and small area where it is drawn, and at none
        // beside it (#5807). The picture tells where the icon is. The text is transparent, and the layer `text` says where a query finds it alone.
        const fittedIcons = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, ground = {'text-pitch-alignment': 'map', 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport'};
            const g = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true});
            const cases = [['flat', {'icon-rotation-alignment': 'map'}, {bearing: 40}], ['text on the ground', {...ground, 'text-offset': [1, 1]}, {pitch: 60, bearing: 40}],
                ['icon on the ground', {'icon-rotation-alignment': 'map', 'icon-text-fit-padding': [5, 40, 5, 0], 'icon-rotate': 20}, {pitch: 50, bearing: 40}], ['globe', {'icon-rotation-alignment': 'map', 'icon-image': 'stretched'}, {bearing: 70, zoom: 2, projection: 'globe'}],
                ['anchors', {'icon-rotation-alignment': 'map', 'text-variable-anchor': ['left'], 'text-radial-offset': 1}, {bearing: 40}], ['hidden text', {'icon-rotation-alignment': 'map', 'text-allow-overlap': false, 'text-optional': true}, {bearing: 40}]];
            for (const renderer of ['main', 'worker']) for (const [name, layout, {projection = 'mercator', ...view}] of cases) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:400px'}));
                const text = {'text-field': 'A long label', 'text-size': 28, 'text-allow-overlap': true}, all = {...text, 'icon-image': 'blue', 'icon-text-fit': 'both', 'icon-allow-overlap': true, ...layout}, paint = {'text-opacity': 0};
                const m = new mod.Map({container: el, renderer, center: [30, 30], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [30, 30]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'icon', type: 'symbol', source: 'p', layout: all, paint},
                        {id: 'text', type: 'symbol', source: 'p', layout: {...text, ...Object.fromEntries(Object.entries(layout).filter(([k]) => /^text-(?!allow|optional)/.test(k)))}, paint}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    const image = n => ({width: n, height: n, data: new Uint8Array(n * n * 4).map((_, i) => i % 4 > 1 ? 255 : 0)});
                    m.once('style.load', () => { m.addImage('blue', image(10)); m.addImage('stretched', image(20), {stretchX: [[8, 12]], stretchY: [[8, 12]], content: [4, 4, 16, 16]}); });
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.drawImage(m.getCanvas(), 0, 0, 400, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 400, 400).data, blue = (x, y) => px[(y * 400 + x) * 4] < 128, r = {icon: 0, missed: 0, beside: 0, wrong: 0}, asks = [];
                    // (Each second question is about an area of 4 by 4 pixels. A point within 5 pixels of the edge of the icon is not asked.)
                    for (let y = 8; y < 392; y += 8) for (let x = 8; x < 392; x += 8) {
                        const seen = [[0, 0], [-5, -5], [5, -5], [-5, 5], [5, 5], [0, 5], [0, -5], [5, 0], [-5, 0]].filter(([a, b]) => blue(x + a, y + b)).length, at = (x + y) % 16 ? [x, y] : [[x - 2, y - 2], [x + 2, y + 2]];
                        if (seen === 9 || !seen) asks.push(Promise.all(['icon', 'text'].map(id => m.queryRenderedFeatures(at, {layers: [id]}))).then(([icon, text]) => {
                            if (seen) { r.icon++; if (!icon.length) r.missed++; } else if (name === 'hidden text' || !text.length) { r.beside++; if (icon.length) r.wrong++; }
                        }));
                    }
                    await Promise.all(asks);
                    out[`${renderer} ${name}`] = r;
                } catch (e) { out[`${renderer} ${name}`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds an icon that is fitted to text with another alignment where it is drawn, and not beside it, with both renderers (#5807)',
            Object.keys(fittedIcons).length === 12 && Object.values(fittedIcons).every(r => r.icon > 15 && r.beside > 500 && !r.missed && !r.wrong), JSON.stringify(fittedIcons));
        // Text on a line that runs to the left turns over (`text-keep-upright`). A query finds it, and the icon that is fitted to it, at the points where they
        // are drawn and not beside them, as for text that does not turn over (#5787). The picture tells where they are. In a case with an icon the text is transparent.
        const turnedOver = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, fit = {'icon-image': 'blue', 'icon-text-fit': 'both', 'icon-rotation-alignment': 'map'};
            const g = Object.assign(document.createElement('canvas'), {width: 600, height: 400}).getContext('2d', {willReadFrequently: true});
            const cases = [['text', {}, {}], ['text right', {'text-anchor': 'right', 'text-offset': [-2, 1]}, {}], ['icon', {...fit, 'text-offset': [3, 0]}, {}], ['tilted', {'text-offset': [1, 0], 'text-pitch-alignment': 'viewport'}, {pitch: 60}],
                ['globe', {}, {projection: 'globe'}], ['not turned', {...fit, 'text-offset': [3, 0]}, {right: true}]];
            for (const renderer of ['main', 'worker']) for (const [name, layout, {projection = 'mercator', right, ...view}] of cases) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer, center: [20, 20], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: right ? [[0, 20], [40, 20]] : [[40, 20], [0, 20]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-field': 'MMMMMMi', 'text-size': 18, 'text-anchor': 'left', ...layout}, paint: {'text-color': '#00f', 'text-opacity': layout['icon-image'] ? 0 : 1}}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    m.once('style.load', () => m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}));
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); g.drawImage(m.getCanvas(), 0, 0, 600, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 600, 400).data, r = {on: 0, missed: 0, beside: 0, wrong: 0}, asks = [];
                    const near = (x, y, d) => { for (let b = y - d; b <= y + d; b++) for (let a = x - d; a <= x + d; a++) if (px[(b * 600 + a) * 4] < 128) return true; return false; };
                    // (A point within 2 pixels of a letter is on the text, and a point of the icon is on the icon. The circles reach some pixels beyond it, so a point within 16 pixels is not beside it.)
                    for (let y = 20; y < 380; y += 8) for (let x = 20; x < 580; x += 8) {
                        const on = near(x, y, layout['icon-image'] ? 0 : 2);
                        if (on || !near(x, y, 16)) asks.push(m.queryRenderedFeatures([x, y], {layers: ['s']}).then(f => { if (on) { r.on++; if (!f.length) r.missed++; } else { r.beside++; if (f.length) r.wrong++; } }));
                    }
                    await Promise.all(asks);
                    out[`${renderer} ${name}`] = r;
                } catch (e) { out[`${renderer} ${name}`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds text on a line that turned over, and the icon that is fitted to it, where they are drawn and not beside them, with both renderers (#5787)',
            Object.keys(turnedOver).length === 12 && Object.values(turnedOver).every(r => r.on > 20 && r.beside > 1000 && r.missed * 6 <= r.on && !r.wrong), JSON.stringify(turnedOver));
        // An icon that is fitted to text on a line turns with the line. A query finds it at each point where it is drawn and at none beside it, on lines in several
        // directions and in the middle of a rotation (#6051). The picture tells where it is, and the text is transparent.
        // The layer `text` says where a query finds the text alone. `setNow` stops the time in the rotation.
        const lineIcons = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const g = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true});
            // (The direction of the line, in degrees clockwise from the right.)
            const cases = [['right', 0, {}], ['down', 50, {}], ['left', 180, {'text-keep-upright': false}], ['up', 250, {'text-keep-upright': false}], ['turned over', 150, {}],
                ['tilted', 30, {}, {pitch: 55}], ['globe', 60, {'text-pitch-alignment': 'viewport'}, {projection: 'globe'}], ['rotation', 20, {}, {turn: 60}], ['rotation to the left', 180, {'text-keep-upright': false}, {turn: 80, pitch: 40}]];
            for (const renderer of ['main', 'worker']) for (const [name, angle, layout, {projection = 'mercator', turn, ...view} = {}] of cases) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:400px'}));
                const c = Math.cos(angle * Math.PI / 180) * 15, s = Math.sin(angle * Math.PI / 180) * 15;
                const text = {'symbol-placement': 'line-center', 'text-field': 'A long label', 'text-size': 26, 'text-allow-overlap': true, 'icon-allow-overlap': true, ...layout}, paint = {'text-opacity': 0};
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-c, s], [c, -s]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'icon', type: 'symbol', source: 'l', layout: {...text, 'icon-image': 'blue', 'icon-text-fit': 'both', 'icon-rotation-alignment': 'map'}, paint}, {id: 'text', type: 'symbol', source: 'l', layout: text, paint}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                const picture = async () => {
                    const next = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.drawImage(m.getCanvas(), 0, 0, 400, 400); });
                    m.triggerRepaint(); await next;
                    return g.getImageData(0, 0, 400, 400).data.filter((_, i) => i % 4 === 0);
                };
                try {
                    m.once('style.load', () => m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}));
                    await event('idle');
                    let px = await picture();
                    if (turn) {
                        const differ = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0), start = px, t = performance.now();
                        mod.setNow(t); m.easeTo({bearing: turn, duration: 10000, easing: k => k}); mod.setNow(t + 5000);
                        // (The picture is that of the stopped time once the icon has turned and two readings are the same.)
                        for (let last = start, until = performance.now() + 30000; px = await picture(), differ(px, last) || differ(px, start) < 500; last = px) if (performance.now() > until) throw Error('the icon did not turn');
                        if (Math.abs(m.getBearing() - turn / 2) > 1) throw Error('the bearing is ' + m.getBearing());
                    }
                    const r = {on: 0, missed: 0, beside: 0, wrong: 0}, asks = [];
                    // (A point within 4 pixels of the edge of the icon is not asked, and one of four of the points beside it is.)
                    for (let y = 8; y < 392; y += 8) for (let x = 8; x < 392; x += 8) {
                        const seen = [-4, 0, 4].flatMap(b => [-4, 0, 4].map(a => px[(y + b) * 400 + x + a] < 128)).filter(Boolean).length;
                        if (seen === 9 || !seen && !(x % 16 || y % 16)) asks.push(Promise.all(['icon', 'text'].map(id => m.queryRenderedFeatures([x, y], {layers: [id]}))).then(([icon, text]) => { if (seen) { r.on++; if (!icon.length) r.missed++; } else if (!text.length) { r.beside++; if (icon.length) r.wrong++; } }));
                    }
                    await Promise.all(asks);
                    out[`${renderer} ${name}`] = r;
                } catch (e) { out[`${renderer} ${name}`] = e.message; } finally { mod.restoreNow(); }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds an icon that is fitted to text on a line where it is drawn, and not beside it, in each direction of the line and while the map turns, with both renderers (#6051)',
            Object.keys(lineIcons).length === 18 && Object.values(lineIcons).every(r => r.on > 15 && r.beside > 400 && !r.missed && !r.wrong), JSON.stringify(lineIcons));
        // `text-anchor` top or bottom puts text along a line below or above the line. A query finds it at its whole height and not on the other side of the
        // line (#6052). The picture tells where the letters are: points in the upper and in the lower part of each tall letter are asked.
        const besideLine = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const g = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true});
            const cases = [['right', 0, {}], ['down', 50, {}], ['turned over', 160, {}], ['left', 180, {'text-keep-upright': false}], ['tilted', 20, {}, {pitch: 50}], ['upright', 30, {'text-rotation-alignment': 'viewport-glyph'}], ['globe', 30, {}, {projection: 'globe'}]];
            for (const renderer of ['main', 'worker']) for (const anchor of ['top', 'bottom']) for (const [name, angle, layout, {projection = 'mercator', ...view} = {}] of cases) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:400px'}));
                const c = Math.cos(angle * Math.PI / 180) * 15, s = Math.sin(angle * Math.PI / 180) * 15;
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-c, s], [c, -s]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-field': 'HHHHHH', 'text-size': 40, 'text-anchor': anchor, ...layout}, paint: {'text-color': '#00f'}}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.drawImage(m.getCanvas(), 0, 0, 400, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 400, 400).data, r = {on: 0, missed: 0, beside: 0, wrong: 0}, asks = [];
                    const near = (x, y, d) => { for (let b = y - d; b <= y + d; b++) for (let a = x - d; a <= x + d; a++) if (px[(b * 400 + a) * 4] < 128) return true; return false; };
                    // (The circles reach some pixels beyond the letters, so a point within 20 pixels is not beside the text. They leave small gaps on a tilted map, as for text on the line.)
                    for (let y = 24; y < 376; y += 4) for (let x = 24; x < 376; x += 4) {
                        const on = px[(y * 400 + x) * 4] < 128;
                        if (on || !(x % 8 || y % 8 || near(x, y, 20))) asks.push(m.queryRenderedFeatures([x, y], {layers: ['s']}).then(f => { if (on) { r.on++; if (!f.length) r.missed++; } else { r.beside++; if (f.length) r.wrong++; } }));
                    }
                    await Promise.all(asks);
                    out[`${renderer} ${anchor} ${name}`] = r;
                } catch (e) { out[`${renderer} ${anchor} ${name}`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds text on a line with text-anchor top or bottom at its whole height, and not beside it, with both renderers (#6052)',
            Object.keys(besideLine).length === 28 && Object.values(besideLine).every(r => r.on > 40 && r.beside > 700 && r.missed * 6 <= r.on && !r.wrong), JSON.stringify(besideLine));
        // Text along a line keeps the empty lines at its start and at its end: its letters and the points where a query finds it are those of
        // MapLibre GL JS, for plain and for formatted text, on lines in four directions (#6064). `ink` is the middle of the letters and `found` that of the
        // points that a query finds, in pixels from the middle of the line.
        const emptyOnLine = await page.evaluate(async () => {
            const out = {}, g = Object.assign(document.createElement('canvas'), {width: 600, height: 400}).getContext('2d', {willReadFrequently: true});
            const fields = ['\n\nHHH', 'HHH\n\n\n', ['format', '\n', {'font-scale': 0.8}, 'HHH', {}], ['format', '\nHHH', {'text-color': '#00f'}], ['format', 'HHH\n', {}, '\n\n', {'font-scale': 0.8}], 'HHH'], angles = [0, 35, 80, 160, 0, 0];
            const places = fields.map((_, k) => [k % 3 * 200 + 100, k < 3 ? 100 : 300]);
            for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = (x, y) => [(x - 300) / 8192 * 360, Math.atan(Math.sinh((200 - y) / 8192 * 2 * Math.PI)) * 180 / Math.PI];
                const line = (k, [x, y] = places[k], c = Math.cos(angles[k] * Math.PI / 180) * 90, s = Math.sin(angles[k] * Math.PI / 180) * 90) => ({type: 'Feature', properties: {k}, geometry: {type: 'LineString', coordinates: [at(x - c, y - s), at(x + c, y + s)]}});
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: fields.map((_, k) => line(k))}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...fields.map((field, k) => ({id: `l${k}`, type: 'symbol', source: 'l', filter: ['==', ['get', 'k'], k],
                        layout: {'symbol-placement': 'line-center', 'text-field': field, 'text-size': 20, 'text-allow-overlap': true, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold']}, paint: {'text-color': '#00f'}}))]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); g.drawImage(m.getCanvas(), 0, 0, 600, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 600, 400).data;
                    out[renderer ?? lib] = await Promise.all(places.map(async ([x, y], k) => {
                        const middle = list => { const n = list.reduce((n, p) => n + p[2], 0); return [0, 1].map(i => Math.round(list.reduce((v, p) => v + p[i] * p[2], 0) / n * 10) / 10); }, ink = [], asks = [];
                        for (let b = -99; b < 100; b++) for (let a = -99; a < 100; a++) { const v = 255 - px[((y + b) * 600 + x + a) * 4]; if (v) ink.push([a, b, v]); }
                        for (let b = -96; b < 100; b += 8) for (let a = -96; a < 100; a += 8) asks.push((async () => (await m.queryRenderedFeatures([x + a, y + b], {layers: [`l${k}`]})).length && [a, b, 1])());
                        const found = (await Promise.all(asks)).filter(Boolean);
                        return {ink: middle(ink), found: middle(found), n: found.length};
                    }));
                } catch (e) { out[renderer ?? lib] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] text along a line keeps the empty lines at its start and at its end, plain and formatted, and a query finds it, as in MapLibre GL JS, with both renderers (#6064)',
            ['main', 'worker'].every(r => emptyOnLine.ml.length === 6 && emptyOnLine[r].length === 6 && emptyOnLine.ml.every((b, k) => { const a = emptyOnLine[r][k]; return a.n > 10 && Math.abs(a.n - b.n) <= b.n * 0.15 && [0, 1].every(i => Math.abs(a.ink[i] - b.ink[i]) < 1 && Math.abs(a.found[i] - b.found[i]) < 3); })), JSON.stringify(emptyOnLine));
        // A query finds the whole of text with several rows on a line, also the ends of its longest row, and nothing beside it (#6069).
        // The picture tells where the letters are.
        const longRow = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const g = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true});
            const cases = [['second', 0, 'HH\nHHHHHHHH'], ['first', 50, 'HHHHHHHH\nHH'], ['middle', 160, 'H\nHHHHHHHH\nH'], ['left', 0, 'H\nHHHHHH', {'text-anchor': 'left'}], ['tilted', 20, 'HH\nHHHHHHHH', {}, {pitch: 50}], ['globe', 30, 'HH\nHHHHHHHH', {}, {projection: 'globe'}]];
            for (const renderer of ['main', 'worker']) for (const [name, angle, field, layout, {projection = 'mercator', ...view} = {}] of cases) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:400px'}));
                const c = Math.cos(angle * Math.PI / 180) * 15, s = Math.sin(angle * Math.PI / 180) * 15;
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-c, s], [c, -s]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 's', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-field': field, 'text-size': 26, ...layout}, paint: {'text-color': '#00f'}}]}});
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.drawImage(m.getCanvas(), 0, 0, 400, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 400, 400).data, r = {on: 0, missed: 0, beside: 0, wrong: 0}, asks = [];
                    const near = (x, y, d) => { for (let b = y - d; b <= y + d; b++) for (let a = x - d; a <= x + d; a++) if (px[(b * 400 + a) * 4] < 128) return true; return false; };
                    // (The circles have half the height of the text as their radius, so a point within 40 pixels is not beside it.)
                    for (let y = 44; y < 356; y += 4) for (let x = 44; x < 356; x += 4) {
                        const on = px[(y * 400 + x) * 4] < 128;
                        if (on || !(x % 8 || y % 8 || near(x, y, 40))) asks.push(m.queryRenderedFeatures([x, y], {layers: ['s']}).then(f => { if (on) { r.on++; if (!f.length) r.missed++; } else { r.beside++; if (f.length) r.wrong++; } }));
                    }
                    await Promise.all(asks);
                    out[`${renderer} ${name}`] = r;
                } catch (e) { out[`${renderer} ${name}`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds text with several rows on a line up to both ends of its longest row, and not beside it, with both renderers (#6069)',
            Object.keys(longRow).length === 12 && Object.values(longRow).every(r => r.on > 40 && r.beside > 200 && !r.missed && !r.wrong), JSON.stringify(longRow));
        // A query finds the icon of a label at a point whose `text-field` has only whitespace, with and without `icon-allow-overlap`, as in MapLibre GL JS (#6065).
        const spaceText = await page.evaluate(async () => {
            const out = {};
            for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:200px'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = k => [(k * 100 - 150) / 8192 * 360, 0], texts = ['  ', ' \n\t', '{name}', ['get', 'name']];
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: texts.map((_, k) => ({type: 'Feature', properties: {k, name: '   '}, geometry: {type: 'Point', coordinates: at(k)}}))}}},
                    layers: [true, false].flatMap(overlap => texts.map((text, k) => ({id: `${overlap}${k}`, type: 'symbol', source: 'p', filter: ['==', ['get', 'k'], k], layout: {'icon-image': 'dot', 'text-field': text, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'icon-allow-overlap': overlap, 'icon-ignore-placement': overlap}})))}});
                m.once('style.load', () => m.addImage('dot', {width: 20, height: 20, data: new Uint8Array(1600).fill(200)}));
                try {
                    await new Promise((ok, no) => { m.once('idle', ok); setTimeout(() => no(Error('no idle')), 30000); });
                    const ids = async y => (await Promise.all(texts.map((_, k) => m.queryRenderedFeatures([50 + k * 100, y])))).map(f => f.map(f => f.layer.id).sort().join()).join(' ');
                    out[renderer ?? lib] = {on: await ids(106), beside: await ids(130)};
                } catch (e) { out[renderer ?? lib] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a query finds the icon of a point label with a text-field of only whitespace, with and without icon-allow-overlap, as in MapLibre GL JS, with both renderers (#6065)',
            ['ml', 'main', 'worker'].every(r => spaceText[r].on === 'false0,true0 false1,true1 false2,true2 false3,true3' && !spaceText[r].beside.trim()), JSON.stringify(spaceText));
        // `text-anchor` top and bottom move CJK text that stands in a column across its line, as in MapLibre GL JS, and a query finds the text
        // where it is drawn (#6073). `ink` is the middle of the text and `found` that of the points that a query finds, in pixels from the middle of the line.
        // (With a font that no system has, both libraries draw 東 in `sans-serif`, so that the glyphs are the same on each system; #6147.)
        const columnText = (cases, camera = {}) => page.evaluate(async ([cases, {projection = 'mercator', ...camera}]) => {
            const out = {}, g = Object.assign(document.createElement('canvas'), {width: 600, height: 400}).getContext('2d', {willReadFrequently: true});
            const places = cases.map((_, k) => [k % 3 * 200 + 100, k < 3 ? 100 : 300]);
            for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                // (At zoom 4 the world is 8192 px wide, and the middle of the map is at 0, 0.)
                const at = (x, y) => [(x - 300) / 8192 * 360, Math.atan(Math.sinh((200 - y) / 8192 * 2 * Math.PI)) * 180 / Math.PI];
                const line = (k, [x, y] = places[k], c = Math.cos(cases[k][1] * Math.PI / 180) * 90, s = Math.sin(cases[k][1] * Math.PI / 180) * 90) => ({type: 'Feature', properties: {k}, geometry: {type: 'LineString', coordinates: [at(x - c, y - s), at(x + c, y + s)]}});
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 4, ...camera, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type: projection}, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: cases.map((_, k) => line(k))}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...cases.map(([anchor,, field, extra], k) => ({id: `c${k}`, type: 'symbol', source: 'l', filter: ['==', ['get', 'k'], k],
                        layout: {'symbol-placement': 'line-center', 'text-field': field ?? '東京都', 'text-size': 20, 'text-anchor': anchor, 'text-allow-overlap': true, 'text-font': ['No Such Font Regular'], ...extra}, paint: {'text-color': '#00f'}}))]}});
                m.once('style.load', () => { for (const [name, width, height] of [['wide', 36, 16], ['tall', 16, 36], ['square', 30, 30]]) m.addImage(name, {width, height, data: new Uint8Array(width * height * 4)}); });
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    await event('idle');
                    const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); g.drawImage(m.getCanvas(), 0, 0, 600, 400); });
                    m.triggerRepaint(); await drawn;
                    const px = g.getImageData(0, 0, 600, 400).data;
                    out[renderer ?? lib] = await Promise.all(places.map(async (place, k) => {
                        const p = await m.project(at(...place)), x = Math.round(p.x), y = Math.round(p.y), tall = camera.pitch ? 40 : 99;
                        const middle = list => { const n = list.reduce((n, p) => n + p[2], 0); return [0, 1].map(i => Math.round(list.reduce((v, p) => v + p[i] * p[2], 0) / n * 10) / 10); }, ink = [], asks = [];
                        for (let b = -tall; b <= tall; b++) for (let a = -99; a < 100; a++) { const v = 255 - px[((y + b) * 600 + x + a) * 4]; if (v) ink.push([a, b, v]); }
                        for (let b = -60; b <= 60; b += 4) for (let a = -60; a <= 60; a += 4) asks.push((async () => (await m.queryRenderedFeatures([x + a, y + b], {layers: [`c${k}`]})).length && [a, b, 1])());
                        const found = (await Promise.all(asks)).filter(Boolean);
                        return {ink: middle(ink), found: middle(found), n: found.length};
                    }));
                } catch (e) { out[renderer ?? lib] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        }, [cases, camera]);
        // (On tilted ground the map draws each glyph with the perspective at one point of it, and MapLibre GL JS with that of each corner: up to 1.7 px apart.)
        const sameColumns = (t, tilted, far = 4) => ['main', 'worker'].every(r => t.ml.length === 6 && t[r].length === 6 && t.ml.every((b, k) => { const a = t[r][k]; return a.n > 25 && [0, 1].every(i => Math.abs(a.ink[i] - b.ink[i]) < (tilted ? 2 : 1) && Math.abs(a.found[i] - a.ink[i]) < far); }));
        const columnAnchors = await columnText([['top', 80], ['bottom', 80], ['center', 80], ['top', -70], ['bottom', -70], ['bottom', 80, 'A東b京']]);
        check('[compat] text-anchor top and bottom move CJK text in a column across its line, as in MapLibre GL JS, and a query finds it where it is drawn, with both renderers (#6073)',
            sameColumns(columnAnchors), JSON.stringify(columnAnchors));
        // `text-rotate` turns the characters that stand upright in a column about the point of MapLibre GL JS, and a query finds them there (#6096).
        const turnCases = [['center', 80, , {'text-rotate': 40}], ['center', 80, , {'text-rotate': 90}], ['top', 80, , {'text-rotate': -60}], ['center', -70, , {'text-rotate': 180}], ['bottom', -70, , {'text-rotate': 40}], ['center', 80, 'A東b京', {'text-rotate': 90}]];
        const columnTurns = [await columnText(turnCases), await columnText(turnCases, {pitch: 60, projection: 'globe'})];
        check('[compat] text-rotate turns CJK text in a column along a line about the same point as in MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6096)',
            columnTurns.every((t, tilted) => sameColumns(t, tilted)), JSON.stringify(columnTurns));
        // The characters that stand upright in a column beside a section of another `font-scale` have the place of MapLibre GL JS, and a query finds them there (#6097).
        const scaled = (...parts) => ['format', ...parts.flatMap(([text, scale = 1, more]) => [text, {'font-scale': scale, ...more}])], large = scaled(['東'], ['京', 1.4], ['都']);
        const scales = [['center', 80, large], ['top', 80, large], ['center', -70, large, {'text-rotate': 40}], ['center', 80, scaled(['東京', 0.7])], ['center', 80, large, {'text-line-height': 2}], ['center', -70, scaled(['東'], ['京', 1.4, {'vertical-align': 'top'}], ['都', 1, {'vertical-align': 'center'}])]];
        const columnScales = [await columnText(scales), await columnText(scales, {pitch: 60, projection: 'globe'})];
        check('[compat] CJK text in a column along a line with a section of another font-scale has the place of MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6097)',
            columnScales.every((t, tilted) => sameColumns(t, tilted)), JSON.stringify(columnScales));
        // A digit or a capital that stands upright at the end of a column does not move the column from its place in MapLibre GL JS (#6128). (The texts are the same from both ends, so that the middle of `ink` is that of the text.)
        const endCases = [['center', 80, '1東1'], ['center', -70, 'A東A'], ['left', 80, '1東1'], ['top', 80, '1東1', {'text-letter-spacing': 0.2}], ['center', -70, scaled(['1', 1.4], ['東'], ['1', 1.4])], ['center', 80, 'A東A', {'text-rotate': 90}]];
        const columnEnds = [await columnText(endCases), await columnText(endCases, {pitch: 60, projection: 'globe'})];
        check('[compat] CJK text in a column along a line that ends with an upright digit or capital has the place of MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6128)',
            columnEnds.every((t, tilted) => sameColumns(t, tilted)), JSON.stringify(columnEnds));
        // `text-rotate` turns a glyph that lies along the line in a section of another `font-scale` about the point of MapLibre GL JS (#6129).
        const turnedScales = [['center', 20, scaled(['HHH', 1.5]), {'text-rotate': 90}], ['center', 20, scaled(['HHH', 1.4]), {'text-rotate': 180}], ['center', -30, scaled(['H', 1.5], ['HH'], ['H', 1.5]), {'text-rotate': 40}], ['center', 20, scaled(['HHH', 0.6]), {'text-rotate': 90}], ['top', -30, scaled(['H', 0.6, {'vertical-align': 'top'}], ['HH'], ['H', 0.6, {'vertical-align': 'top'}]), {'text-rotate': -30}], ['center', 80, scaled(['東'], ['b', 1.5], ['東']), {'text-rotate': 90}]];
        const scaleTurns = [await columnText(turnedScales), await columnText(turnedScales, {pitch: 60, projection: 'globe'})];
        check('[compat] text-rotate turns a section of another font-scale along a line about the same point as in MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6129)',
            scaleTurns.every((t, tilted) => sameColumns(t, tilted)), JSON.stringify(scaleTurns));
        // An image wider than one em moves the characters that stand upright in its column across the line, as in MapLibre GL JS (#6130). (The images are transparent, so that `ink` is of the text. They stay on the line, and a query finds them too, so `found` is farther from `ink`.)
        const withImage = (name, scale = 1, align = 'bottom') => ['format', ...['東', ['image', name], '東'].flatMap((part, i) => [part, i === 1 ? {} : {'font-scale': scale, 'vertical-align': align}])], imageCases = [['center', 80, withImage('wide')], ['top', -70, withImage('wide')], ['center', 88, withImage('tall')], ['center', 80, withImage('square'), {'text-rotate': 40}], ['bottom', 80, withImage('wide', 1.4)], ['center', -70, withImage('wide'), {'text-rotate': 90}]];
        const columnImages = [await columnText(imageCases), await columnText(imageCases, {pitch: 60, projection: 'globe'})];
        check('[compat] CJK text in a column along a line with an image wider than one em has the place of MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6130)',
            columnImages.every((t, tilted) => sameColumns(t, tilted, 9)), JSON.stringify(columnImages));
        // `vertical-align` beside an image taller than one em does not move the characters that stand upright in a column, as in MapLibre GL JS (#6160).
        const alignCases = [['center', 80, withImage('tall', 1, 'top')], ['top', 80, withImage('square', 1, 'top')], ['center', -70, withImage('tall', 1, 'center')], ['center', 80, withImage('tall', 0.7, 'center')], ['center', -70, withImage('tall', 1.4, 'top')], ['center', 80, withImage('tall', 1, 'top'), {'text-rotate': 40}]];
        const columnAligns = [await columnText(alignCases), await columnText(alignCases, {pitch: 60, projection: 'globe'})];
        check('[compat] CJK text in a column along a line with vertical-align beside an image taller than one em has the place of MapLibre GL JS, flat and on a tilted globe, and a query finds it where it is drawn, with both renderers (#6160)',
            columnAligns.every((t, tilted) => sameColumns(t, tilted, 9)), JSON.stringify(columnAligns));
        // At pitch 0 and 1 a symbol that `symbol-height-offset` raises or lowers by 5 km has the size and the place of MapLibre GL JS, and a query finds it
        // there (#6070): text, text on the ground and icons, with a height of the layer and one of the data. `ink` is the middle of the symbol in
        // pixels from the middle of the map, `dark` its pixels, and `found` and `n` the middle and the count of the points that a query finds.
        const raisedFlat = await page.evaluate(async () => {
            const out = {}, g = Object.assign(document.createElement('canvas'), {width: 600, height: 400}).getContext('2d', {willReadFrequently: true});
            const text = {'text-field': 'HH', 'text-size': 24, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold']}, icon = {'icon-image': 'i'}, get = ['get', 'h'], ground = {'text-pitch-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'};
            // (Each symbol: the place of its point, its layout and its height. 5 km is half of the height of the camera or less: a raised symbol is about 1.4 times as large.)
            const cases = [[-100, -60, text, 5000], [0, -60, {...text, ...ground}, get], [100, -60, icon, 5000], [100, 60, {...icon, ...ground}, get], [0, 60, text, get], [-100, 60, text, -5000]];
            for (const [lib, renderer] of [['ml'], ['ours', 'main'], ['ours', 'worker']]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
                // (At zoom 12 the world is 2^21 px wide.)
                const at = (x, y) => [x / 2 ** 21 * 360, -y / 2 ** 21 * 360];
                const m = new mod.Map({container: el, ...renderer && {renderer}, center: [0, 0], zoom: 12, attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, glyphs: location.origin + '/test-glyphs-2942/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: cases.map(([x, y], k) => ({type: 'Feature', properties: {k, h: 5000}, geometry: {type: 'Point', coordinates: at(x, y)}}))}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...cases.map(([,, layout, h], k) => ({id: `r${k}`, type: 'symbol', source: 'p', filter: ['==', ['get', 'k'], k], layout: {...layout, 'symbol-height-offset': h}, paint: {'text-color': '#00f'}}))]}});
                m.on('style.load', () => m.addImage('i', {width: 24, height: 16, data: new Uint8Array(24 * 16 * 4).map((_, i) => i % 4 > 1 ? 255 : 0)}));
                const event = name => new Promise((ok, no) => { m.once(name, ok); setTimeout(() => no(Error('no ' + name)), 30000); });
                try {
                    await event('idle');
                    for (const pitch of [0, 1]) {
                        if (pitch) { const idle = event('idle'); m.jumpTo({pitch}); await idle; }
                        const drawn = event('render').then(() => { g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 400); g.drawImage(m.getCanvas(), 0, 0, 600, 400); });
                        m.triggerRepaint(); await drawn;
                        const px = g.getImageData(0, 0, 600, 400).data;
                        out[`${renderer ?? lib} ${pitch}`] = await Promise.all(cases.map(async ([x, y,, h], k) => {
                            // (A raised symbol is about 1.75 times as far from the middle of the map as its point, and a lowered one 0.7 times.)
                            const s = h === -5000 ? 0.7 : 1.75, X = Math.round(300 + x * s), Y = Math.round(200 + y * s), ink = [], asks = [];
                            const middle = list => { const n = list.reduce((n, p) => n + p[2], 0); return [0, 1].map(i => Math.round(list.reduce((v, p) => v + p[i] * p[2], 0) / n * 10) / 10); };
                            for (let b = Y - 36; b < Y + 36; b++) for (let a = X - 44; a < X + 44; a++) { const v = 255 - px[(b * 600 + a) * 4]; if (v) ink.push([a - 300, b - 200, v]); }
                            for (let b = Y - 36; b < Y + 36; b += 4) for (let a = X - 44; a < X + 44; a += 4) asks.push((async () => (await m.queryRenderedFeatures([a, b], {layers: [`r${k}`]})).length && [a - 300, b - 200, 1])());
                            const found = (await Promise.all(asks)).filter(Boolean);
                            return {ink: middle(ink), dark: Math.round(ink.reduce((n, p) => n + p[2], 0) / 255), found: middle(found), n: found.length};
                        }));
                    }
                } catch (e) { out[`${renderer ?? lib} 0`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] a symbol that symbol-height-offset raises or lowers has the size and the place of MapLibre GL JS at pitch 0 and 1, and a query finds it there, with both renderers (#6070)',
            ['main', 'worker'].every(r => [0, 1].every(pitch => { const want = raisedFlat[`ml ${pitch}`], got = raisedFlat[`${r} ${pitch}`]; return want?.length === 6 && got?.length === 6 && want.every((b, k) => { const a = got[k]; return b.dark > 100 && b.n > 20 && Math.abs(a.dark - b.dark) < b.dark * 0.06 && Math.abs(a.n - b.n) <= b.n * 0.2 && [0, 1].every(i => Math.abs(a.ink[i] - b.ink[i]) < 1 && Math.abs(a.found[i] - b.found[i]) < 3); }); })), JSON.stringify(raisedFlat));
        // After a transition of `text-translate` or `icon-translate` on a map at rest, a query finds the symbol where it is drawn, and not where the
        // placement before the end of the transition had it (#5980): a label of text, a label of an icon, and an icon that may overlap, which the query
        // asked during the transition. The map is idle once after each change.
        const moved = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:500px'}));
                const ids = {text: 'text-translate', icon: 'icon-translate', over: 'icon-translate'}, xs = {text: 150, icon: 300, over: 450};
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color-transition': {duration: 400}}}]}});
                const idle = () => new Promise((ok, no) => { m.once('idle', ok); setTimeout(() => no(Error('no idle')), 30000); });
                try {
                    await idle();
                    m.addImage('w', {width: 20, height: 20, data: new Uint8Array(1600).fill(255)});
                    for (const id in ids) {
                        const c = m.unproject([xs[id], 250]);
                        m.addSource(id, {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}});
                        m.addLayer({id, type: 'symbol', source: id, paint: {[ids[id] + '-transition']: {duration: 600}},
                            layout: id === 'text' ? {'text-field': 'MM', 'text-size': 20} : {'icon-image': 'w', ...id === 'over' && {'icon-allow-overlap': true, 'icon-ignore-placement': true}}});
                    }
                    await idle();
                    const ask = async move => {
                        const found = [];
                        for (const id in ids) found.push((await m.queryRenderedFeatures([xs[id] + move[0], 250 + move[1]], {layers: [id]})).length);
                        return found.join('');
                    };
                    let idles = 0;
                    m.on('idle', () => idles++);
                    const set = move => { for (const id in ids) m.setPaintProperty(id, ids[id], move); };
                    // (`at`: where the symbols are after the change, `was`: where they were before it.)
                    const change = async (name, change, at, was) => {
                        // (The queries before can end with an `idle` of their own.)
                        await new Promise(r => setTimeout(r, 1000));
                        idles = 0;
                        const next = idle();
                        await change();
                        await next;
                        await new Promise(r => setTimeout(r, 1500));
                        const n = idles;
                        out[`${renderer} ${name}`] = `${await ask(at)} ${was ? await ask(was) : '000'} ${n}`;
                    };
                    await change('moved', async () => { set([0, 100]); await ask([0, 0]); }, [0, 100], [0, 0]);
                    await change('same', () => set([0, 100]), [0, 100]);
                    await change('replaced', async () => { set([0, -100]); await new Promise(r => setTimeout(r, 150)); await ask([0, 0]); set([60, 0]); }, [60, 0], [0, -100]);
                    await change('other', () => m.setPaintProperty('bg', 'background-color', '#123456'), [60, 0]);
                } catch (e) { out[`${renderer} error`] = e.message; }
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] after a transition of text-translate or icon-translate, a query finds the symbol at its new place, and the map is idle once, with both renderers (#5980)',
            Object.keys(moved).length === 8 && Object.values(moved).every(v => v === '111 000 1'), JSON.stringify(moved));
        // The array that the compat queryRenderedFeatures returns at once has the features of a symbol layer of a GeoJSON
        // source from the answer of the engine, which knows placement: of 384 labels with text-padding 20 it has the 75 or
        // so that are shown and not the others, and a map-aligned icon of 60 pixels on the globe at pitch 30 is found at
        // the points where the awaited result finds it. Before, it tested the geometry: it had every label in the view, and
        // it found the icon at 17 of 225 points (#2587, #2277, #2345).
        const symbolsAtOnce = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            const names = fs => fs.map(f => f.properties.n).sort().join();
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
                const point = i => ({type: 'Feature', properties: {n: String(i)}, geometry: {type: 'Point', coordinates: [(i % 24 - 12) * 0.0007, (Math.floor(i / 24) - 8) * 0.0005]}});
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 16, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: Array.from({length: 384}, (_, i) => point(i))}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'n'], 'text-size': 14, 'text-padding': 20}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const first = m.queryRenderedFeatures({layers: ['t']}), awaited = await m.queryRenderedFeatures({layers: ['t']}), again = m.queryRenderedFeatures({layers: ['t']});
                out[renderer] = {first: first.length, awaited: awaited.length, again: again.length, same: names(again) === names(awaited), extra: first.filter(f => !awaited.some(a => a.properties.n === f.properties.n)).length};
                m.remove(); el.remove();
            }
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:1024px;height:768px'}));
                const at = [-20, 10], m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 1, pitch: 30, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at}}}},
                    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'map'}}]}});
                m.addImage('red', {width: 60, height: 60, data: new Uint8Array(60 * 60 * 4).fill(255)});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                const p = m.project(at), counts = {first: 0, awaited: 0, again: 0, differ: 0};
                for (let dx = -40; dx <= 40; dx += 8) for (let dy = -40; dy <= 40; dy += 8) {
                    const q = [p.x + dx, p.y + dy], first = m.queryRenderedFeatures(q, {layers: ['s']}).length > 0, awaited = (await m.queryRenderedFeatures(q, {layers: ['s']})).length > 0, again = m.queryRenderedFeatures(q, {layers: ['s']}).length > 0;
                    counts.first += first; counts.awaited += awaited; counts.again += again; counts.differ += again !== awaited || (first && !awaited);
                }
                out['globe ' + renderer] = counts;
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] queryRenderedFeatures at once has the shown labels of a GeoJSON symbol layer and finds a map-aligned icon on the globe where the awaited result does, with both renderers (#2587)',
            ['main', 'worker'].every(r => symbolsAtOnce[r].awaited > 20 && symbolsAtOnce[r].awaited < 200 && symbolsAtOnce[r].same && symbolsAtOnce[r].extra === 0
                && symbolsAtOnce['globe ' + r].awaited > 20 && symbolsAtOnce['globe ' + r].differ === 0), JSON.stringify(symbolsAtOnce));
        // While the camera zooms in, a symbol layer whose minzoom the zoom has just reached waits until the zoom passes it by a
        // quarter of a level or the camera stops, as MapLibre GL JS shows such a layer only with the tiles of its level. Before,
        // it showed at its minzoom with the labels of the tiles of the level before, and a bus stop of Liberty swapped to its
        // larger form for about 100 ms (#3057). The red icon of the layer `late` (minzoom 15) is read from the canvas in each
        // `render` event of a zoom from 14.5 to 15.6, and of a zoom from 14.5 to 15.1, after which it shows at rest. (An icon
        // that may overlap is drawn from the buffers of the tile and is not placed: it shows at the minzoom.)
        const minzoomWait = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, renderer, center: [10, 50], zoom: 14.5, attributionControl: false, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 50]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'late', type: 'symbol', source: 'p', minzoom: 15, layout: {'icon-image': 'red'}}]}});
                const red = new Uint8Array(40 * 40 * 4);
                for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
                m.addImage('red', {width: 40, height: 40, data: red});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                // (The zoom of each frame in which the icon shows, read in the frame's `render` event.)
                let moving = false, shown = [];
                const onRender = () => { const c = m.getCanvas(); pad.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1); if (moving && pad.getImageData(0, 0, 1, 1).data[1] < 230) shown.push(+m.getZoom().toFixed(3)); };
                m.on('render', onRender);
                const zoomTo = async zoom => {
                    shown = []; moving = true;
                    const ended = new Promise(r => m.once('moveend', r));
                    m.easeTo({zoom, duration: 2000, easing: t => t});
                    await ended; moving = false;
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                    const c = m.getCanvas(); pad.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1);
                    return {first: shown[0] ?? null, atRest: pad.getImageData(0, 0, 1, 1).data[1] < 230};
                };
                const far = await zoomTo(15.6);
                m.jumpTo({zoom: 14.5});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                out[renderer] = {far, near: await zoomTo(15.1)};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] while the camera zooms in, a symbol layer shows a quarter of a level past its minzoom or when the camera stops, and not at its minzoom, with both renderers (#3057)',
            ['main', 'worker'].every(r => minzoomWait[r].far.first >= 15.25 && minzoomWait[r].far.atRest && minzoomWait[r].near.first === null && minzoomWait[r].near.atRest), JSON.stringify(minzoomWait));
        // A tile of the deepest level of its source is built for the next level during a zoom, but the new build is shown only
        // once the zoom has been still for a moment (`CONTOUR_WAIT`, 250 ms), so that the labels do not swap at each level of
        // a fast zoom (#4292; MapLibre GL JS shows each level at once, #3067 is the gap that remains). It is then shown at once,
        // not built after the stop. The source has `maxzoom` 14, and the layer `deep` (minzoom 16) is in the tiles built for
        // 15 and up only: its red icon is read from the canvas in each `render` event of a zoom from 14.5 to 16.8, and then
        // until the first frame that shows it after the camera has stopped.
        const levelBuilt = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const out = {};
            const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            for (const renderer of ['main', 'worker']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, renderer, center: [10, 50], zoom: 14.5, attributionControl: false, style: {version: 8,
                    sources: {p: {type: 'geojson', maxzoom: 14, data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 50]}}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'deep', type: 'symbol', source: 'p', minzoom: 16, layout: {'icon-image': 'red'}}]}});
                const red = new Uint8Array(40 * 40 * 4);
                for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
                m.addImage('red', {width: 40, height: 40, data: red});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                let moving = true, atRest;
                const shown = [];
                m.on('render', () => { const c = m.getCanvas(); pad.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1); if (pad.getImageData(0, 0, 1, 1).data[1] < 230) { if (moving) shown.push(+m.getZoom().toFixed(3)); else atRest ??= performance.now(); } });
                const ended = new Promise(r => m.once('moveend', r));
                m.easeTo({zoom: 16.8, duration: 2000, easing: t => t});
                await ended; moving = false;
                const stopped = performance.now();
                for (let i = 0; i < 60 && atRest === undefined; i++) await new Promise(r => setTimeout(r, 50));
                out[renderer] = {during: shown[0] ?? null, after: atRest === undefined ? null : Math.round(atRest - stopped)};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[compat] while the camera zooms past the maxzoom of a source, the build of the next level is not shown, and it is shown within 700 ms of the stop, with both renderers (#4292)',
            ['main', 'worker'].every(r => levelBuilt[r].during === null && levelBuilt[r].after !== null && levelBuilt[r].after < 700), JSON.stringify(levelBuilt));
        // A label with an icon and text on a curved line draws both, as MapLibre GL JS does: the icon at the anchor and
        // the text bent along the line (#1732). The line is an arc of about 180 pixels radius with the label at its top
        // (`line-center`), inside one tile so that no tile cuts it, and the ends of the text are lower on the screen than its middle.
        const iconBent = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:300px'}));
            const arc = [];
            for (let i = 0; i <= 60; i++) { const t = Math.PI - i / 60 * Math.PI; arc.push([11.25 + 8 * Math.cos(t), -14 + 8 * Math.sin(t)]); }
            const m = new mod.Map({container: el, renderer: 'main', center: [11.25, -10], zoom: 4, attributionControl: false, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: arc}}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line-center', 'text-field': 'Bent text on an arc', 'text-size': 20, 'icon-image': 'dot'}, paint: {'text-color': '#000'}}]}});
            const red = new Uint8Array(16 * 16 * 4);
            for (let i = 0; i < red.length; i += 4) red.set([255, 0, 0, 255], i);
            m.addImage('dot', {width: 16, height: 16, data: red});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            const top = m.project([11.25, -6]), bmp = await createImageBitmap(await m.toBlob()), k = bmp.width / 600;
            const c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data, reds = [], middle = [], ends = [];
            for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) {
                const i = (y * bmp.width + x) * 4, px = x / k - top.x, py = y / k;
                if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) reds.push([px, py - top.y]);
                else if (d[i] < 100 && d[i + 1] < 100 && d[i + 2] < 100) (Math.abs(px) < 15 ? middle : Math.abs(px) > 70 ? ends : []).push(py);
            }
            const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
            m.remove(); el.remove();
            // (The red pixels as their count and their center from the top of the arc; the mean y of the dark pixels in the middle and at the ends.)
            return {red: reds.length, at: [mean(reds.map(p => p[0])), mean(reds.map(p => p[1]))].map(Math.round), middle: [middle.length, Math.round(mean(middle))], ends: [ends.length, Math.round(mean(ends))]};
        });
        check('[main] an icon with text on a curved line draws the icon at the anchor and the text bent along the line, as MapLibre GL JS does (#1732)',
            iconBent.red > 100 && iconBent.at.every(v => Math.abs(v) <= 4) && iconBent.middle[0] > 20 && iconBent.ends[0] > 50 && iconBent.ends[1] - iconBent.middle[1] > 8, JSON.stringify(iconBent));
        // A layer that comes after a symbol layer in the style draws over that layer's labels, as in MapLibre GL JS. The
        // label is a wide black halo in the middle; a red square after it covers it, and a square before it does not.
        const order = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const label = {id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'MMM', 'text-size': 24}, paint: {'text-color': '#000', 'text-halo-color': '#000', 'text-halo-width': 8}};
            const fill = {id: 'fill', type: 'fill', source: 's', paint: {'fill-color': '#f00'}};
            const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            const middle = async layers => {
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {p: {type: 'geojson', data: point}, q: {type: 'geojson', data: {...point, geometry: {type: 'Point', coordinates: [-10, 0]}}}, s: {type: 'geojson', data: square}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
                const colour = await new Promise(r => { m.once('idle', () => {
                    const c = m.getCanvas(), at = x => { pad.drawImage(c, x, c.height / 2, 1, 1, 0, 0, 1, 1); return [...pad.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); };
                    const centre = at(c.width / 2);
                    r(layers.length > 2 ? centre + '/' + at(m.project([-10, 0]).x * c.width / 200) : centre);
                }); setTimeout(() => r('no idle'), 8000); });
                m.remove();
                return colour;
            };
            // A second symbol layer after the fill, with its label on the left, also over the square (#885).
            const left = {id: 'left', type: 'symbol', source: 'q', layout: {'text-field': 'MMM', 'text-size': 24, 'text-allow-overlap': true, 'text-ignore-placement': true}, paint: {'text-color': '#000', 'text-halo-color': '#000', 'text-halo-width': 8}};
            const out = {fillAbove: await middle([label, fill]), fillBelow: await middle([fill, label]), fillBetween: await middle([label, fill, left])};
            el.remove();
            return out;
        });
        check('[main] a fill layer after a symbol layer draws over its labels, and a fill layer before it draws under them', order.fillAbove === '255,0,0' && order.fillBelow === '0,0,0', JSON.stringify(order));
        check('[main] a fill layer between two symbol layers draws over the labels of the first and under the labels of the second (#885)', order.fillBetween === '255,0,0/0,0,0', JSON.stringify(order));

        // refreshTiles with four tile workers: queries after it see the new tile, and each query goes to the worker
        // that loaded the tile, so the tile is requested one time before the refresh and one time after it.
        const fresh = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            // A vector tile with one layer "a" that has `n` points in the middle of the tile.
            const point = [0x18, 1, 0x22, 5, 9, 0x80, 0x20, 0x80, 0x20];
            const tile = n => { const layer = [0x78, 2, 0x0a, 1, 0x61, ...Array.from({length: n}, () => [0x12, point.length, ...point]).flat(), 0x28, 0x80, 0x20]; return new Uint8Array([0x1a, layer.length, ...layer]).buffer; };
            let points = 5, requests = 0;
            mod.addProtocol('fresh', async () => { requests++; return {data: tile(points)}; });
            // (A worker URL of its own gives this map its own tile workers: the other maps of the page keep theirs.)
            const m = new mod.Map({container: el, renderer: 'main', tileWorkers: 4, workerUrl: '/dist/map-jr-gl-worker.js?fresh', center: [0, 0], zoom: 1, attributionControl: false,
                style: {version: 8, sources: {v: {type: 'vector', tiles: ['fresh://{z}/{x}/{y}'], minzoom: 0, maxzoom: 0}}, layers: [{id: 'a', type: 'circle', source: 'v', 'source-layer': 'a'}]}});
            const idle = when => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s ${when} in the check "with four tile workers, queries after refreshTiles see the new tile"`)), 30000); });
            await idle('after the start');
            const counts = async () => { const out = []; for (let i = 0; i < 8; i++) out.push((await m.querySource('v', [0, 0], {radius: 5})).length, (await m.queryRenderedFeatures({layers: ['a']})).length); return out; };
            const before = await counts(), requestsBefore = requests;
            points = 1;
            m.refreshTiles('v');
            // Asked at once, while the new tile loads, and again when it is on the map.
            const during = await counts();
            if (!m.areTilesLoaded()) await idle('after refreshTiles');
            const requestsLoaded = requests, after = await counts();
            m.remove(); el.remove(); mod.removeProtocol('fresh');
            return {before, during, after, requestsBefore, requestsForQueries: requests - requestsLoaded};
        });
        check('[main] with four tile workers, queries after refreshTiles see the new tile, and a tile on the map is not requested again for a query',
            fresh.before.every(n => n === 5) && fresh.during.every(n => n === 1) && fresh.after.every(n => n === 1) && fresh.requestsBefore === 1 && fresh.requestsForQueries === 0, JSON.stringify(fresh));

        // Hebrew and Thai labels, drawn by this library and by MapLibre GL JS (served at /ml/) from the same glyph file, and compared by
        // the ink in a screenshot (#1796). The glyph file is made by the route below, so that no live glyph server is needed: every
        // character of a requested range is a box of 8 x 10 pixels at size 24 (a space is empty), 10 pixels wide. MapLibre GL JS
        // draws these boxes. This library rasterizes Hebrew and Thai with a font of the browser (documented in
        // docs/development/maplibre-behavior.md, "Text"), so the ink of those two scripts differs in shape and the checks
        // compare where it is (its box, its center) and not its pixels.
        const boxGlyphs = (id, range) => {
            const varint = n => { const b = []; while (n > 127) { b.push(n % 128 | 128); n = Math.floor(n / 128); } b.push(n); return b; };
            const field = (no, bytes) => [...varint(no << 3 | 2), ...varint(bytes.length), ...bytes];
            const num = (no, n) => [...varint(no << 3), ...varint(n)];
            const [from, to] = range.split('-').map(Number), glyphs = [];
            for (let c = from; c <= to; c++) {
                const space = c === 32, bitmap = space ? [] : Array.from({length: 14 * 16}, (_, i) => { const x = i % 14, y = i / 14 | 0; return x >= 3 && x < 11 && y >= 3 && y < 13 ? 255 : 0; });
                glyphs.push(...field(3, [...num(1, c), ...(space ? [] : field(2, bitmap)), ...num(3, space ? 0 : 8), ...num(4, space ? 0 : 10), ...num(5, 0), ...num(6, 8 * 2 - 1 + 0), ...num(7, space ? 5 : 10)]));
            }
            return Buffer.from(field(1, [...field(1, [...Buffer.from(id)]), ...field(2, [...Buffer.from(range)]), ...glyphs]));
        };
        await page.route(/\/test-glyphs-1796\//, route => { const m = /\/test-glyphs-1796\/([^/]+)\/(\d+-\d+)\.pbf/.exec(route.request().url()); return m ? route.fulfill({status: 200, contentType: 'application/x-protobuf', body: boxGlyphs(decodeURIComponent(m[1]), m[2])}) : route.abort(); });
        // The ink of a map that draws `layout` for `feature`, in a 400 x 300 container: the number of lines of ink, and the box of the ink.
        // A line of ink ends at three empty rows or more: a font can leave one or two empty rows between a Thai letter and the mark
        // above it (one row with the font of macOS, which made "ถนนสายหลัก" two lines in both libraries, #3925), and the lines of a
        // label at size 24 are at least 8 rows apart.
        // (`glyphs` names the route of the glyph files.)
        const inkOf = async (lib, feature, layout, glyphs = 'test-glyphs-1796') => {
            await page.evaluate(async ([lib, feature, layout, glyphs]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = window.inkEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const m = window.inkMap = new mod.Map({container: el, renderer: 'main', center: feature.geometry.type === 'Point' ? [0, 0] : [45, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + `/${glyphs}/{fontstack}/{range}.pbf`,
                    sources: {s: {type: 'geojson', data: feature}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 't', type: 'symbol', source: 's', layout: {'text-font': ['Box'], 'text-size': 24, 'text-allow-overlap': true, ...layout}, paint: {'text-color': '#fff'}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            }, [lib, feature, layout, glyphs]);
            // MapLibre GL JS draws after its idle event too, so the screenshot waits for a frame.
            await page.waitForTimeout(300);
            const shot = (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 300}})).toString('base64');
            return page.evaluate(async png => {
                const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, rows = new Set(); let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
                for (let i = 0; i < d.length; i += 4) if (d[i] > 128) { const x = i / 4 % bmp.width, y = Math.floor(i / 4 / bmp.width); rows.add(y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                let lines = 0; for (const y of rows) if (![1, 2, 3].some(k => rows.has(y - k))) lines++;
                window.inkMap.remove(); window.inkEl.remove();
                return {lines, x0, x1, y0, y1};
            }, shot);
        };
        const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
        const along = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[20, 0], [70, 0]]}};
        const centerX = r => (r.x0 + r.x1) / 2;
        const hebrew = 'שלום עולם שלום עולם שלום עולם שלום עולם', thai = 'ถนนสายหลักกรุงเทพมหานครประเทศไทย';
        // Hebrew that wraps: both libraries break it into the same lines, at the same place. This library draws Hebrew with the font of
        // the browser for the family "Box", and with a font of the system the widths of the lines, and so their number and the box,
        // depend on the machine (one line was 150 pixels wide on macOS and Windows, #3924). So the page has a web font "Box" for this
        // check whose Hebrew letters are the boxes of the glyph file, with its advances (test/fixtures/square-font.mjs): both
        // libraries then measure the same widths, and the lines and the box of the ink are those of MapLibre GL JS.
        const {hebrewBoxFont} = await import('../fixtures/square-font.mjs');
        await page.evaluate(async b64 => { const face = window.boxFace = new FontFace('Box', Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await face.load(); document.fonts.add(face); }, hebrewBoxFont('Box').toString('base64'));
        const wrap = {'text-field': hebrew, 'text-max-width': 6, 'text-anchor': 'center'};
        const hebrewWrapOurs = await inkOf('ours', point, wrap), hebrewWrapMl = await inkOf('ml', point, wrap);
        await page.evaluate(() => { document.fonts.delete(window.boxFace); delete window.boxFace; });
        const tall = r => r.y1 - r.y0 > 40;
        check('[main] Hebrew text that wraps breaks into the lines of MapLibre GL JS inside "text-max-width", at the same place, with a font of the advances of the glyph file (#1796, #3924)',
            hebrewWrapMl.lines === 3 && hebrewWrapOurs.lines === hebrewWrapMl.lines && hebrewWrapMl.x1 - hebrewWrapMl.x0 <= 6 * 24 && ['x0', 'x1', 'y0', 'y1'].every(k => Math.abs(hebrewWrapOurs[k] - hebrewWrapMl[k]) <= 2), JSON.stringify({hebrewWrapOurs, hebrewWrapMl}));
        // One label along a line: drawn once, around the same center of the line (the label of MapLibre GL JS is 10 pixels high and this one is a browser font).
        const oneLabel = (a, b) => a.lines === 1 && b.lines === 1 && Math.abs(centerX(a) - centerX(b)) <= 4 && Math.abs((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2) <= 6 && Math.abs((a.x1 - a.x0) - (b.x1 - b.x0)) <= 30;
        const lineHebrew = {'symbol-placement': 'line', 'text-field': 'שלום עולם'}, lineThai = {'symbol-placement': 'line', 'text-field': 'ถนนสายหลัก'};
        const hebrewLineOurs = await inkOf('ours', along, lineHebrew), hebrewLineMl = await inkOf('ml', along, lineHebrew);
        check('[main] Hebrew text along a line is drawn once, around the same center of the line as in MapLibre GL JS (#1796)',
            oneLabel(hebrewLineOurs, hebrewLineMl), JSON.stringify({hebrewLineOurs, hebrewLineMl}));
        const thaiLineOurs = await inkOf('ours', along, lineThai), thaiLineMl = await inkOf('ml', along, lineThai);
        check('[main] Thai text along a line is drawn once, around the same center of the line as in MapLibre GL JS (#1796)',
            oneLabel(thaiLineOurs, thaiLineMl), JSON.stringify({thaiLineOurs, thaiLineMl}));
        // Thai without spaces breaks between words in both libraries, so the box of the lines has the same size (a line of ink can have a few rows more for the marks of Thai).
        const breakThai = {'text-field': thai, 'text-max-width': 6, 'text-anchor': 'center'};
        const thaiBreakOurs = await inkOf('ours', point, breakThai), thaiBreakMl = await inkOf('ml', point, breakThai);
        check('[main] Thai text without spaces breaks between words into lines of the same box as in MapLibre GL JS (#1796)',
            tall(thaiBreakMl) && tall(thaiBreakOurs) && Math.abs(thaiBreakOurs.y1 - thaiBreakOurs.y0 - (thaiBreakMl.y1 - thaiBreakMl.y0)) <= 6
                && Math.abs(centerX(thaiBreakOurs) - centerX(thaiBreakMl)) <= 4 && Math.abs((thaiBreakOurs.x1 - thaiBreakOurs.x0) - (thaiBreakMl.x1 - thaiBreakMl.x0)) <= 12, JSON.stringify({thaiBreakOurs, thaiBreakMl}));
        // CJK in a style with glyphs: the glyph file of Open Sans Semibold (route /test-glyphs-2942/) does not have it, so both libraries
        // draw it from a local font, and MapLibre GL JS puts such a glyph 0.88 units of a 24 px em lower than a glyph of a file
        // (2.6 pixels at size 72). The top and the bottom of the ink are where MapLibre GL JS draws them, within 1 pixel (#4027).
        const cjk = {'text-field': '中国', 'text-size': 72, 'text-font': ['Open Sans Semibold']};
        const cjkOurs = await inkOf('ours', point, cjk, 'test-glyphs-2942'), cjkMl = await inkOf('ml', point, cjk, 'test-glyphs-2942');
        // Firefox on Windows draws the text 2 pixels lower (y 191 here, 189 in MapLibre GL JS; #4182). This library rasterizes a
        // local glyph at 24 px and MapLibre GL JS at 48 px, so at size 72 one pixel of the raster is 3 pixels on the screen, and
        // the rasterizer of that browser adds a row at 24 px. The other browsers and systems keep 1 pixel.
        const cjkTolerance = process.platform === 'win32' && browserName === 'firefox' ? 2 : 1;
        check(`[main] CJK text drawn from a local font in a style with glyphs has the height of MapLibre GL JS, within ${cjkTolerance} pixel${cjkTolerance > 1 ? 's' : ''} (#4027)`,
            cjkMl.lines === 1 && cjkMl.y1 - cjkMl.y0 > 40 && Math.abs(cjkOurs.y0 - cjkMl.y0) <= cjkTolerance && Math.abs(cjkOurs.y1 - cjkMl.y1) <= cjkTolerance, JSON.stringify({cjkOurs, cjkMl}));
    }
}

/**
 * A vector tile of zoom 14 on a map at zoom 20.3 (#5528): the sides of a collision box are whole units of the tile, 1/4 pixel for a vector source, and
 * were 4 pixels when a tile worker had built the tile. The pairs of labels are 9.8, 19.7 and 29.5 pixels apart, on lines (upright) and at points. A
 * box is 20.5 pixels high, or 16 with units of 4 pixels: only the last pair shows both labels.
 */
async function overzoomedVector(mode) {
    const own = await browser.newPage({viewport: {width: 600, height: 400}}), out = {};
    try {
        const varint = n => { const b = []; while (n > 127) { b.push(n % 128 | 128); n = Math.floor(n / 128); } b.push(n); return b; };
        const field = (no, bytes) => [...varint(no << 3 | 2), ...varint(bytes.length), ...bytes], text = t => [...Buffer.from(t)], zig = n => varint(n < 0 ? -2 * n - 1 : 2 * n);
        // (One unit of the tile is 9.8 pixels on the screen. The center of the tile is the center of the map.)
        const layer = (name, line) => field(3, [...field(1, text(name)), ...[1, 2, 3].flatMap((gap, pair) => [0, gap].flatMap((dy, k) => {
            const x = 2048 - 20 + pair * 18, y = 2048 + (line ? -10 : 10) + dy;
            return field(2, [...varint(8), ...varint(pair * 2 + k + 1), ...varint(24), line ? 2 : 1, ...field(4, [9, ...zig(x), ...zig(y), ...line ? [10, ...zig(10), ...zig(0)] : []])]);
        })), ...varint(5 << 3), ...varint(4096), ...varint(15 << 3), 2]);
        const tile = Buffer.from([...layer('line', true), ...layer('point', false)]), glyphs = readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url));
        await own.route('**/blank-5528.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0"><div id="m" style="width:600px;height:400px"></div></body>'}));
        await own.route('**/tiles-5528/**', r => r.fulfill({contentType: 'application/x-protobuf', body: tile}));
        await own.route('**/glyphs-5528/**', r => r.fulfill({contentType: 'application/x-protobuf', body: glyphs}));
        for (const lib of ['ours', 'no worker', 'ml']) {
            await own.goto(`${origin}/blank-5528.html`);
            out[lib] = await own.evaluate(async ([lib, renderer]) => {
                if (lib === 'no worker') window.Worker = function() { throw new Error('no worker'); };
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const n = 2 ** 14, center = [8300.5 / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * 6100.5 / n))) * 180 / Math.PI], layout = {'text-field': 'Label', 'text-font': ['Open Sans Semibold'], 'text-size': 14};
                const m = new mod.Map({container: 'm', ...lib === 'ours' && {renderer}, center, zoom: 20.3, fadeDuration: 0, attributionControl: false, style: {version: 8, glyphs: location.origin + '/glyphs-5528/{fontstack}/{range}.pbf',
                    sources: {s: {type: 'vector', tiles: [location.origin + '/tiles-5528/{z}/{x}/{y}'], minzoom: 14, maxzoom: 14}},
                    layers: [{id: 'line', type: 'symbol', source: 's', 'source-layer': 'line', layout: {...layout, 'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport'}}, {id: 'point', type: 'symbol', source: 's', 'source-layer': 'point', layout}]}});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s')), 30000); });
                const count = async id => { const pairs = [0, 0, 0]; for (const f of new Set((await m.queryRenderedFeatures({layers: [id]})).map(f => f.id))) pairs[(f - 1) >> 1]++; return pairs.join(); };
                return `${await count('line')} ${await count('point')}`;
            }, [lib, mode]);
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await own.close(); }
    check(`[${mode}] the labels of an over-zoomed vector tile collide as in MapLibre GL JS, with and without a tile worker (#5528)`, !out.error && ['ours', 'no worker', 'ml'].every(k => out[k] === '1,1,2 1,1,2'), JSON.stringify(out));
}

/**
 * Draws each picture of `cases` with MapLibre GL JS and with the compat entry, and compares the two: `off` is the number of
 * pixels that differ, and `dark` the number of dark pixels of MapLibre GL JS. A case is its name, the layout, the paint, the
 * paint of a layer with the same layout under it, the pitches and the view (`over`: the layout of a name over the label). The check says that `what` looks as in MapLibre
 * GL JS, and passes when all `count` pictures agree. (On a page of its own, because it takes screenshots.)
 */
async function offsetPictures(mode, what, count, cases) {
    const own = await browser.newPage({viewport: {width: 400, height: 400}}), out = {};
    try {
        await own.route(/\/test-glyphs-5583\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5583$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5583`);
        const show = (lib, layout, paint, pitch, below, view) => own.evaluate(async ([lib, layout, paint, pitch, below, view]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:400px;height:400px'}));
            const geometry = layout['symbol-placement'] ? {type: 'LineString', coordinates: view.line ?? [[24, 28], [36, 32]]} : {type: 'Point', coordinates: [30, 30]};
            const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: lib}, center: [30, 30], zoom: view.zoom ?? 4, pitch, bearing: view.bearing ?? 0, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, projection: {type: view.projection ?? 'mercator'}, glyphs: location.origin + '/test-glyphs-5583/{fontstack}/{range}.pbf',
                sources: {l: {type: 'geojson', data: geometry}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    // (`below`: the paint of a layer with the same layout under it.)
                    ...(below ? [below, paint] : [paint]).map((paint, i) => ({id: 't' + i, type: 'symbol', source: 'l', layout: {'text-field': 'Label', 'text-size': 30, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], ...layout}, paint})),
                    ...(view.over ? [{id: 'over', type: 'symbol', source: 'l', layout: {'text-size': 30, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], ...view.over}}] : [])]}});
            m.once('style.load', () => { m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}); });
            window.done = () => { m.remove(); el.remove(); };
            await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
        }, [lib, layout, paint, pitch, below, view]);
        // Keeps the red and the blue of each pixel of the page in `window[lib]`, and returns whether they are as in the read before.
        const read = async lib => own.evaluate(async ([lib, png]) => {
            const c = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true}), was = window[lib];
            c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
            const now = window[lib] = c.getImageData(0, 0, 400, 400).data.filter((_, i) => i % 2 === 0);
            return !!was && now.some(v => v < 128) && now.every((v, i) => v === was[i]);
        }, [lib, (await own.screenshot()).toString('base64')]);
        for (const [name, layout, paint = {}, below, pitches = [0, 60], view = {}] of cases) for (const pitch of pitches) {
            // (A screenshot can come before the frame that the map drew last is on the page: it is taken again until two are the same.)
            for (const lib of ['ml', mode]) {
                await show(lib, layout, paint, pitch, below, view);
                let same = false;
                for (let i = 0; i < 20 && !same; i++) { same = await read(lib); if (!same) await own.waitForTimeout(100); }
                if (!same) throw new Error(`the page of ${lib} does not settle (${name}, pitch ${pitch})`);
                await own.evaluate(() => window.done());
            }
            out[`${name}, pitch ${pitch}`] = await own.evaluate(mode => {
                const ml = window.ml, ours = window[mode];
                let off = 0, dark = 0;
                for (let i = 0; i < ml.length; i += 2) { if (ml[i] < 128) dark++; if (Math.abs(ml[i] - ours[i]) > 128 || Math.abs(ml[i + 1] - ours[i + 1]) > 128) off++; }
                delete window.ml; delete window[mode];
                return {off, dark};
            }, mode);
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await own.close(); }
    check(`[${mode}] compat: ${what} as in MapLibre GL JS`,
        !out.error && Object.keys(out).length === count && Object.values(out).every(o => o.dark > 200 && o.off < o.dark * 0.1), JSON.stringify(out));
}

/**
 * Text and fitted icons look as in MapLibre GL JS: with `text-radial-offset`, anchors and a translate (#5583 to #5664), along a
 * line of a turned and tilted map (#5645, #5676, #5587), and fitted icons along a line (#5617, #5710), on the ground (#5618,
 * #5558) and facing the screen (#5639, #5649, #5778). Each check draws at most 12 pictures, so that it ends in time on a loaded
 * runner (#5810: a Windows runner drew 39 pictures in 120 s, so 12 take about 40 s there).
 */
async function symbolOffsets(mode) {
    const long = [[15, 25], [45, 35]], back = [[36, 32], [24, 28]], line = {'symbol-placement': 'line-center'}, upright = {...line, 'text-rotation-alignment': 'viewport'}, fit = {'icon-image': 'blue', 'icon-text-fit': 'both', 'text-anchor': 'left'}, list = {...fit, 'text-variable-anchor': ['left']}, stand = {'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport'}, ground = {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'};
    const projections = ['mercator', 'globe'];
    await offsetPictures(mode, 'text-radial-offset and a list of anchors for upright text along a line, text-translate of a fitted icon and a label in two layers look (#5583, #5584, #5585, #5638)', 12, [
        ['radial', {...line, 'text-anchor': 'top', 'text-radial-offset': 1.5}], ['radial, upright', {...upright, 'text-anchor': 'top-left', 'text-radial-offset': 1.5}],
        ['anchors, upright', {...upright, 'text-variable-anchor': ['left'], 'text-radial-offset': 1, 'text-rotate': 30}], ['fitted', fit, {'text-translate': [30, 60]}],
        ['two layers', {}, {'text-translate': [60, 70]}, {}], ['two layers, fitted', list, {'text-translate': [60, 70]}, {}]]);
    await offsetPictures(mode, 'an icon-translate and a far translate on a tilted map look (#5586, #5660, #5661, #5664)', 6, [
        ['fitted, upright', {...upright, ...list}, {'icon-translate': [-40, 30]}, undefined, [0]],
        ['fitted, far', fit, {'icon-translate': [-40, -200]}, undefined, [60]], ['fitted, far, anchors', list, {'icon-translate': [-40, -200]}, undefined, [60]],
        ['fitted, text far', fit, {'text-translate': [40, -200]}, undefined, [60]],
        ['icon-offset, text far', {'icon-image': 'blue', 'icon-offset': [0, 60]}, {'text-translate': [40, -200]}, undefined, [60]],
        ['icon on a line, far', {...line, 'text-field': '', 'icon-image': 'blue', 'icon-size': 5, 'icon-pitch-alignment': 'viewport'}, {'icon-translate': [40, -200]}, undefined, [60]]]);
    // (Text on one side of its anchor, on a line that is steep on the screen; text upright on the ground; and two rows on the ground.)
    await offsetPictures(mode, 'text along a line of a turned and tilted map looks (#5645, #5676, #5587)', 7, [
        ['left, turned', {...line, 'text-anchor': 'left', 'text-pitch-alignment': 'viewport', 'icon-image': 'blue'}, {}, undefined, [60], {bearing: 50, line: long}],
        ...projections.flatMap(projection => [
            [`left, glyphs upright, ${projection}`, {...line, 'text-anchor': 'left', 'text-rotation-alignment': 'viewport-glyph'}, {}, undefined, [60], {bearing: 50, projection, line: long}],
            [`glyphs upright on the ground, ${projection}`, {...line, 'text-rotation-alignment': 'viewport-glyph', 'text-pitch-alignment': 'map'}, {}, undefined, [60], {projection}],
            [`two rows, ${projection}`, {...line, 'text-field': 'TWO\nLINES', 'text-anchor': 'top'}, {}, undefined, [60], {projection}]])]);
    await offsetPictures(mode, 'a fitted icon on text along a line, also on a line that runs to the left, looks (#5617, #5710)', 10, [
        // (Around text along a line the offset of the text turns with the icon: #5617, #5710.)
        ['fitted, on a line', {...line, ...fit, 'text-offset': [0, 1], 'icon-pitch-alignment': 'viewport'}],
        // (On a line that runs to the left the text turns over, and its `text-offset` keeps its side: the icon stays around it.)
        ...projections.flatMap(projection => [[3, 0], [0, 1.5]].map(offset => [`fitted, on a turned line, ${offset}, ${projection}`, {...line, 'icon-image': 'blue', 'icon-text-fit': 'both', 'text-offset': offset}, {}, undefined, [0, 50], {projection, line: back}]))]);
    // (A fitted icon that is aligned with the map lies on the ground.)
    await offsetPictures(mode, 'a fitted icon on the ground looks (#5618, #5558)', 12,
        projections.flatMap(projection => Object.entries({'at a point': {...ground, ...fit}, 'with anchors': {...ground, ...list, 'icon-rotate': 30}, 'icon-offset': {...ground, ...fit, 'icon-offset': [20, 15]}, 'without text': {...ground, ...fit, 'text-field': '', 'icon-size': 5},
            'on a line': {...line, ...fit}, 'two rows on a line': {...line, ...fit, 'text-field': 'TWO\nLINES', 'text-anchor': 'top', 'icon-text-fit-padding': [2, 20, 2, 0]}}).map(([name, layout]) => [`fitted, on the ground, ${name}, ${projection}`, layout, {}, undefined, [50], {bearing: 40, projection}])));
    // (A fitted icon that faces the screen has the size and the place of the layout, also around text on the ground, and turns with its own
    // alignment: #5639, #5649. With `text-rotate` or `icon-rotate` it has one place on a flat and on a tilted map: #5778.)
    await offsetPictures(mode, 'a fitted icon that faces the screen, and one whose alignment differs from that of its text, look (#5639, #5649)', 9, [
        ...projections.map(projection => [`fitted, standing on text on the ground, ${projection}`, {...ground, ...stand, ...fit}, {}, undefined, [60], {bearing: 30, projection}]),
        ['fitted, standing on upright text on a line', {...upright, ...stand, ...fit, 'text-pitch-alignment': 'map'}, {}, undefined, [60], {bearing: 30}],
        ['fitted, standing, icon-offset', {...ground, ...stand, ...fit, 'icon-offset': [20, 15]}, {}, undefined, [60], {bearing: 30}],
        ['fitted, the icon turns', {...fit, 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'map'}, {}, undefined, [0, 60], {bearing: 30}],
        ['fitted, the text turns', {...fit, ...stand, 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map'}, {}, undefined, [0, 60], {bearing: 30}],
        ['fitted, both turn, one-sided padding', {...ground, ...fit, 'text-anchor': 'center', 'icon-text-fit-padding': [0, 60, 0, 0], 'icon-rotate': 20}, {}, undefined, [0], {bearing: 30}]]);
    await offsetPictures(mode, 'a fitted icon with text-rotate or icon-rotate looks (#5778)', 6,
        ['text-rotate', 'icon-rotate'].map(name => [`fitted, ${name}`, {...fit, 'text-anchor': 'center', [name]: 30, 'text-offset': [4, 0]}, {}, undefined, [0, 1, 50]]));
    // (The text shows, and no icon: `iconAt`.)
    await offsetPictures(mode, 'the text of a fitted icon with an icon-size of 0 looks (#5769)', 6,
        [['fixed anchor', {...fit, 'icon-size': 0}], ['list of anchors', {...list, 'icon-size': 0}], ['0 at this zoom', {...fit, 'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0, 6, 1]}]]);
    // (The icon turns with the line only where the text does.)
    await offsetPictures(mode, 'an icon on a line whose text is upright looks (#5655)', 12, projections.flatMap(projection => Object.entries({'one anchor': {}, 'list of anchors': {'text-variable-anchor': ['left'], 'text-radial-offset': 1}, 'on the ground': {'icon-pitch-alignment': 'map'}})
        .map(([name, layout]) => [`${name}, ${projection}`, {...upright, 'text-offset': [0, 2], 'icon-image': 'blue', 'icon-size': 5, 'icon-pitch-alignment': 'viewport', ...layout}, {}, undefined, [0, 60], {projection, line: [[26, 24], [34, 36]]}])));
    // (So also where the glyphs are upright along the line, with and without text.)
    await offsetPictures(mode, 'an icon on a line whose glyphs are upright looks (#5871)', 12, projections.flatMap(projection => Object.entries({'without text': {'text-field': '', 'icon-size': 5}, 'with text': {'text-offset': [0, 2], 'icon-size': 5}, 'fitted': {...fit, 'icon-text-fit-padding': [0, 40, 0, 40]}})
        .map(([name, layout]) => [`${name}, ${projection}`, {...line, 'text-rotation-alignment': 'viewport-glyph', 'icon-image': 'blue', 'icon-pitch-alignment': 'viewport', ...layout}, {}, undefined, [0, 60], {projection, line: [[26, 24], [34, 36]]}])));
    // (The last case: the icon has the box of its size at the next level, so the name beside it hides the label.)
    const grow = [['interpolate', ['linear'], ['zoom'], 4, 0, 6, 10], ['step', ['zoom'], 0, 5, 5], ['interpolate', ['linear'], ['zoom'], 4, ['case', ['has', 'none'], 1, 0], 6, 10]].map(size => ({'icon-image': 'blue', 'icon-size': size}));
    await offsetPictures(mode, 'the text of a label whose icon-size is 0 and larger at the next level looks (#5874)', 12, [['0 at this level', grow[0]], ['between two levels', grow[1], {zoom: 4.5}], ['a size for each feature', grow[2]], ['on a line', {...line, ...grow[0]}], ['on a line on the globe', {...line, ...grow[1]}, {zoom: 4.5, projection: 'globe'}],
        ['the box', {...grow[0], 'text-offset': [3, 0]}, {over: {'text-field': 'OO', 'text-offset': [0, 1.2]}}]].map(([name, layout, view]) => [name, layout, {}, undefined, [0, 60], view]));
    // (The icon keeps the size that fits the text. With a list of anchors it is not drawn, because its text has no anchor.)
    const hidden = {...fit, 'text-optional': true, 'icon-allow-overlap': true, 'icon-size': 5, 'icon-text-fit-padding': [10, 10, 10, 10]}, over = {'text-field': 'OO', 'text-allow-overlap': true};
    await offsetPictures(mode, 'a fitted icon whose optional text a collision hides looks (#5665)', 12, projections.flatMap(projection => Object.entries({'fixed anchor': hidden, 'on the ground': {...ground, ...hidden}, 'list of anchors': {...hidden, 'text-variable-anchor': ['left']}})
        .map(([name, layout]) => [`${name}, ${projection}`, layout, {}, undefined, [0, 60], {projection, over}])));
    // (Text that follows its line: under a name, and on a tilted map where the line is too short for it.)
    const shown = {...line, 'icon-image': 'blue', 'icon-size': 5, 'text-optional': true, 'icon-allow-overlap': true}, fitted = {...shown, 'icon-text-fit': 'both', 'icon-text-fit-padding': [10, 10, 10, 10]}, screen = {'text-pitch-alignment': 'viewport', 'icon-pitch-alignment': 'viewport'};
    await offsetPictures(mode, 'an icon on a line whose optional text is hidden looks (#5870)', 12, projections.flatMap(projection => [
        ...Object.entries({icon: shown, fitted}).map(([name, layout]) => [`${name}, a collision, ${projection}`, layout, {}, undefined, [0, 60], {projection, over: {...upright, ...over}}]),
        ...Object.entries({icon: shown, fitted}).map(([name, layout]) => [`${name}, no room, ${projection}`, {...layout, ...screen}, {}, undefined, [60], {projection, bearing: 90, line: [[28.2, 30], [31.8, 30]]}])]));
}

/**
 * An icon without text of a layer with `icon-allow-overlap` takes its space in the order of the features, as in MapLibre GL JS (#5719):
 * the name of a feature before it shows, and that of a feature after it does not. A query finds the same names. (On a page of its own.)
 */
async function iconsInOrder(mode) {
    const own = await browser.newPage({viewport: {width: 300, height: 300}}), out = {}, errors = [];
    own.on('pageerror', e => errors.push(String(e)));
    try {
        await own.route(/\/test-glyphs-5719\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5719$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5719`);
        // (The points of `many` are in several tiles, and about one of three has a name.)
        const two = [[30, 30, 'One'], [30, 30]], near = [[30, 30, 'One'], [30.7, 30.2]], many = Array.from({length: 90}, (_, i) => [22 + i * 7.3 % 16, 24 + i * 4.7 % 12, ...i % 3 ? [] : ['N' + i]]);
        const cases = {'one point': [two], 'one point, the icon first': [[...two].reverse()], near: [near], 'near, the icon first': [[...near].reverse()], many: [many],
            'many, viewport-y': [many, {'symbol-z-order': 'viewport-y'}, {bearing: 40}], 'many, tilted globe': [many, {}, {pitch: 60}, 'globe'], 'many, tilted': [many, {}, {pitch: 60}]};
        for (const [name, [points, layout = {}, view = {}, projection = 'mercator']] of Object.entries(cases)) {
            const names = {};
            for (const lib of ['ml', mode]) names[lib] = await own.evaluate(async ([lib, points, layout, view, projection]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:300px'}));
                const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: lib}, center: [30, 30], zoom: 4.3, ...view, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, projection: {type: projection}, glyphs: location.origin + '/test-glyphs-5719/{fontstack}/{range}.pbf',
                    sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: points.map(([x, y, n]) => ({type: 'Feature', properties: n ? {n} : {}, geometry: {type: 'Point', coordinates: [x, y]}}))}}},
                    layers: [{id: 's', type: 'symbol', source: 's', layout: {'text-field': ['get', 'n'], 'text-size': 14, 'text-font': ['Open Sans Semibold'], 'icon-image': 'blue', 'icon-size': 1.5, 'icon-allow-overlap': true, ...layout}}]}});
                try {
                    m.once('style.load', () => m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}));
                    await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                    return [...new Set([...await m.queryRenderedFeatures({layers: ['s']})].map(f => f.properties.n).filter(Boolean))].sort().join();
                } finally { m.remove(); el.remove(); }
            }, [lib, points, layout, view, projection]);
            out[name] = [names.ml, names[mode]];
        }
    } catch (e) { errors.push(String(e.message).split('\n')[0]); } finally { await own.close(); }
    check(`[${mode}] compat: an icon without text that may overlap takes its space in the order of the features, and hides the names that it hides in MapLibre GL JS (#5719)`,
        !errors.length && Object.keys(out).length === 8 && out['one point'][0] === 'One' && out['one point, the icon first'][0] === '' && Object.values(out).every(([ml, ours]) => ml === ours), JSON.stringify({errors, out}));
}

/**
 * On a tilted map, the icons far away are drawn as in MapLibre GL JS where they may overlap and have a color from the data (#5753), and a
 * query at each drawn icon finds it. Each icon has a color of its own, so that the picture says which are drawn. The first row is behind the
 * camera. (On a page of its own.)
 */
async function farIcons(mode) {
    const own = await browser.newPage({viewport: {width: 600, height: 400}}), out = {}, errors = [];
    own.on('pageerror', e => errors.push(String(e)));
    try {
        await own.route(/\/test-glyphs-5753\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5753$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5753`);
        const over = {'icon-allow-overlap': true}, text = {'text-field': 'W', 'text-size': 10, 'text-anchor': 'bottom', 'text-offset': [0, -1.2], 'text-font': ['Open Sans Semibold']};
        // (The count of icons that MapLibre GL JS draws: 4 rows are near, and 2 are far.)
        const cases = {overlap: [over, 24], 'globe, a size from the data': [{...over, 'icon-size': ['get', 'size']}, 24, 'globe'], 'no overlap': [{'icon-ignore-placement': true}, 16],
            'required text': [{...text, ...over}, 16], 'optional text': [{...text, ...over, 'text-optional': true}, 24]};
        for (const [name, [layout, count, projection = 'mercator']] of Object.entries(cases)) {
            const drawn = {};
            for (const lib of ['ml', mode]) drawn[lib] = await own.evaluate(async ([lib, layout, projection]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                // (600 pixels: the distance of the camera. A point is `y` times as far north of the center, and `x` pixels from the middle of the screen.)
                const px = 360 / (512 * 2 ** 14), features = [-2, 0, 0.5, 1.2, 3, 5, 6].flatMap(y => [-150, -50, 50, 150].map(x => [x * Math.abs(1 + y * Math.sin(75 * Math.PI / 180)) * px, y * 600 * px]))
                    .map((coordinates, i) => ({type: 'Feature', properties: {i, size: i % 2 ? 1 : 1.2, color: `rgb(${[0, 1, 2].map(k => 60 + (i >> k * 2 & 3) * 60)})`}, geometry: {type: 'Point', coordinates}}));
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, ...lib === 'ml' ? {canvasContextAttributes: {preserveDrawingBuffer: true}} : {renderer: lib}, center: [0, 0], zoom: 14, pitch: 75, maxPitch: 85, attributionControl: false, fadeDuration: 0, pixelRatio: 1,
                    style: {version: 8, projection: {type: projection}, glyphs: location.origin + '/test-glyphs-5753/{fontstack}/{range}.pbf', sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                        layers: [{id: 'b', type: 'background', paint: {'background-color': '#000'}}, {id: 's', type: 'symbol', source: 's', layout: {'icon-image': 'sq', ...layout}, paint: {'icon-color': ['get', 'color'], 'text-color': '#f00'}}]}});
                try {
                    m.once('style.load', () => m.addImage('sq', {width: 24, height: 24, data: new Uint8Array(24 * 24 * 4).fill(255)}, {sdf: true}));
                    await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                    const ctx = Object.assign(document.createElement('canvas'), {width: 600, height: 400}).getContext('2d'), seen = new Map();
                    ctx.drawImage(await createImageBitmap(lib === 'ml' ? m.getCanvas() : await m.toBlob()), 0, 0);
                    const {data} = ctx.getImageData(0, 0, 600, 400);
                    for (let i = 0; i < data.length; i += 4) { const color = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`; seen.set(color, (seen.get(color) ?? 0) + 1); }
                    const icons = features.filter(f => seen.get(f.properties.color) > 3), missed = [];
                    if (lib !== 'ml') for (const f of icons) if (!(await m.queryRenderedFeatures(m.project(f.geometry.coordinates), {layers: ['s']})).some(q => q.properties.i === f.properties.i)) missed.push(f.properties.i);
                    return {icons: icons.map(f => f.properties.i).join(), missed};
                } finally { m.remove(); el.remove(); }
            }, [lib, layout, projection]);
            out[name] = {ml: drawn.ml.icons, ours: drawn[mode].icons, missed: drawn[mode].missed, count};
        }
    } catch (e) { errors.push(String(e.message).split('\n')[0]); } finally { await own.close(); }
    check(`[${mode}] compat: on a tilted map, the far icons that may overlap and have a color from the data are drawn as in MapLibre GL JS, and a query finds each drawn icon (#5753)`,
        !errors.length && Object.keys(out).length === 5 && Object.values(out).every(({ml, ours, missed, count}) => ml.split(',').length === count && ml === ours && !missed.length), JSON.stringify({errors, out}));
}

/**
 * A symbol on the ground with an offset stays at its place while a tilted map turns (#5809) or tilts (#5680): the frame of a camera has it
 * where the placement for that camera puts it. Two jumps follow each other at once, so that the second one moves the label of the first
 * without a placement. (Each reading is one camera, so a slow runner cannot add a step.)
 */
async function groundOffsets(mode) {
    const own = await browser.newPage({viewport: {width: 400, height: 400}}), out = {}, errors = [];
    own.on('pageerror', e => errors.push(String(e)));
    try {
        await own.route(/\/test-glyphs-5809\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5809$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5809`);
        const turns = [[50, 0], [50, 20], [50, 40], [50, 60], [50, 80]], tilts = [[20, 0], [60, 0], [30, 0], [55, 0], [10, 0]];
        const cases = {'an icon fitted to upright text on a line': [{'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-offset': [5, 0], 'icon-image': 'blue', 'icon-text-fit': 'both', 'icon-text-fit-padding': [4, 4, 4, 4]}, 'rgba(0,0,0,0)', turns],
            'text on the ground': [{'text-pitch-alignment': 'map', 'text-offset': [0, 5]}, '#00f', tilts]};
        for (const [name, [layout, color, views]] of Object.entries(cases)) out[name] = await own.evaluate(async ([mode, layout, color, views]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:400px;height:400px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [30, 30], zoom: 5, pitch: views[0][0], bearing: views[0][1], attributionControl: false, fadeDuration: 0, pixelRatio: 1, canvasContextAttributes: {antialias: true}, style: {version: 8, glyphs: location.origin + '/test-glyphs-5809/{fontstack}/{range}.pbf',
                sources: {s: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: layout['symbol-placement'] ? {type: 'LineString', coordinates: [[27, 30], [33, 30]]} : {type: 'Point', coordinates: [30, 30]}}}, mark: {type: 'geojson', data: {type: 'Point', coordinates: [27, 32]}}},
                layers: [{id: 'b', type: 'background', paint: {'background-color': '#fff'}}, {id: 'mark', type: 'circle', source: 'mark', paint: {'circle-color': '#f00', 'circle-radius': 6}}, {id: 's', type: 'symbol', source: 's', layout: {'text-field': 'ONE', 'text-size': 16, 'text-font': ['Open Sans Semibold'], ...layout}, paint: {'text-color': color}}]}});
            const ctx = Object.assign(document.createElement('canvas'), {width: 400, height: 400}).getContext('2d', {willReadFrequently: true}), frame = () => new Promise(r => requestAnimationFrame(r));
            const idle = () => new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error('no idle in 30 s')), 30000); });
            // The center of the blue pixels (the symbol), and of the red ones (a circle, which says for which camera the picture is).
            const read = () => {
                ctx.clearRect(0, 0, 400, 400); ctx.drawImage(m.getCanvas(), 0, 0, 400, 400);
                const {data} = ctx.getImageData(0, 0, 400, 400);
                return [0, 2].map(c => {
                    let n = 0, x = 0, y = 0;
                    for (let i = 0; i < data.length; i += 4) { const w = data[i + 3] && 255 - data[i + c]; if (w > 20) { n += w; x += w * (i / 4 % 400); y += w * Math.floor(i / 1600); } }
                    return n > 2000 ? [x / n, y / n] : null;
                });
            };
            const far = (a, b) => !a || !b ? 1e3 : Math.hypot(a[0] - b[0], a[1] - b[1]);
            try {
                m.once('style.load', () => m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}));
                await idle();
                const steps = [], moved = [];
                for (let i = 1; i < views.length; i++) {
                    const [p0, b0] = views[i - 1], [pitch, bearing] = views[i];
                    // (This jump places the labels, because the last placement is some time ago, and the next one comes before another placement.)
                    m.jumpTo({pitch: p0 + 0.01, bearing: b0 + 0.01}); await new Promise(r => m.once('render', r));
                    const [from, mark] = read(); let now;
                    m.jumpTo({pitch, bearing});
                    for (const t = performance.now(); !(now = read())[0] || !now[1] || far(now[1], mark) < 5;) { if (performance.now() - t > 20000) throw new Error(`no picture of ${pitch}, ${bearing} in 20 s`); await frame(); }
                    m.triggerRepaint(); await idle(); await frame(); await frame();
                    const [rest] = read(); steps.push(+far(now[0], rest).toFixed(2)); moved.push(Math.round(far(from, rest)));
                }
                return {steps, moved};
            } finally { m.remove(); el.remove(); }
        }, [mode, layout, color, views]);
    } catch (e) { errors.push(String(e.message).split('\n')[0]); } finally { await own.close(); }
    check(`[${mode}] compat: text and a fitted icon on the ground with an offset are at most 2 px off the place of their next placement while a tilted map turns or tilts (#5809, #5680)`,
        !errors.length && Object.keys(out).length === 2 && Object.values(out).every(o => o.steps.length === 4 && o.steps.every(s => s <= 2) && o.moved.every(d => d > 5)), JSON.stringify({errors, out}));
}

/**
 * Symbol layers with the same source, filter, zoom range and layout are placed as one unit, in the turn of the lowest of them, as in
 * MapLibre GL JS (#5654): the map and the layers that a query finds at a grid of points are the same, on a flat and on a tilted map.
 * (On a page of its own, because it takes screenshots.)
 */
async function symbolUnits(mode) {
    const own = await browser.newPage({viewport: {width: 300, height: 300}}), out = {};
    try {
        await own.route(/\/test-glyphs-5654\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5654$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5654`);
        const text = {'text-field': 'Label', 'text-size': 30, 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold']}, icon = {'icon-image': 'blue', 'icon-size': 3}, line = {...text, 'symbol-placement': 'line-center'};
        const a = {layout: text, paint: {'text-color': '#d00'}}, b = {layout: text, paint: {'text-color': '#00c', 'text-translate': [12, 9]}}, z = {layout: {...text, 'text-padding': 3}, paint: {'text-color': '#080'}}, on = (l, layout) => ({...l, layout});
        const turned = Object.fromEntries(Object.entries(text).reverse()), icons = [{layout: icon, paint: {}}, {layout: icon, paint: {'icon-translate': [12, 9]}}];
        const cases = {'a layer between the two': [a, z, b], 'along a line': [a, z, b].map(l => on(l, {...line, 'text-padding': l === z ? 3 : 2})), 'the lowest has a translate': [b, a], 'keys in another order': [a, on(b, turned)], icons, 'a layer under the two': [z, a, b]};
        // (Features with a name and without: the paint puts icons of one layer only into the buffers of the tile.)
        const mixed = {...text, ...icon, 'text-field': ['get', 'n'], 'text-anchor': 'top', 'icon-size': 2, 'icon-allow-overlap': true}, halo = width => ({'icon-halo-width': width, 'icon-halo-color': '#000'});
        cases['some without text, a halo on one'] = [{layout: mixed, paint: {...a.paint, ...halo(2)}}, on(b, mixed)];
        cases['some without text, a halo by the data'] = [0, 1].map(k => ({layout: mixed, paint: {...[a, b][k].paint, ...halo(['case', ['==', ['get', 'k'], k], 2, 0])}}));
        for (const [name, layers] of Object.entries(cases)) for (const pitch of [0, 60]) {
            for (const lib of ['ml', mode]) {
                await own.evaluate(async ([lib, layers, pitch, name]) => {
                    const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:300px'}));
                    const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: lib}, center: [30, 30], zoom: 4, pitch, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-5654/{fontstack}/{range}.pbf',
                        sources: {s: {type: 'geojson', data: name === 'along a line' ? {type: 'LineString', coordinates: [[24, 28], [36, 32]]} : !name.startsWith('some') ? {type: 'Point', coordinates: [30, 30]}
                            : {type: 'FeatureCollection', features: [{n: 'One'}, {k: 0}, {n: 'Two'}, {k: 1}, {n: 'Six'}].map((properties, i) => ({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [25 + i * 2.5, i % 2 ? 27.5 : 32]}}))}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers.map((l, i) => ({id: 't' + i, type: 'symbol', source: 's', ...l}))]}});
                    m.once('style.load', () => { m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}); });
                    await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                    const found = [];
                    for (let y = 5; y < 300; y += 10) for (let x = 5; x < 300; x += 10) found.push(m.queryRenderedFeatures([x, y], {layers: layers.map((_, i) => 't' + i)}));
                    (window.found ??= {})[lib] = (await Promise.all(found)).map(f => [...f].map(f => f.layer.id).sort().join());
                    window.done = () => { m.remove(); el.remove(); };
                }, [lib, layers, pitch, name]);
                // (A screenshot can come before the frame that the map drew last is on the page: it is taken again until two are the same.)
                let same = false;
                for (let i = 0; i < 20 && !same; i++) {
                    same = await own.evaluate(async ([lib, png]) => {
                        const c = Object.assign(document.createElement('canvas'), {width: 300, height: 300}).getContext('2d', {willReadFrequently: true}), was = window[lib];
                        c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                        const now = window[lib] = c.getImageData(0, 0, 300, 300).data;
                        return !!was && now.some(v => v < 128) && now.every((v, i) => v === was[i]);
                    }, [lib, (await own.screenshot()).toString('base64')]);
                    if (!same) await own.waitForTimeout(100);
                }
                if (!same) throw new Error(`the page of ${lib} does not settle (${name}, pitch ${pitch})`);
                await own.evaluate(() => window.done());
            }
            out[`${name}, pitch ${pitch}`] = await own.evaluate(mode => {
                const ml = window.ml, ours = window[mode], found = window.found;
                let off = 0, ink = 0;
                for (let i = 0; i < ml.length; i += 4) { if (Math.min(ml[i], ml[i + 1], ml[i + 2]) < 128) ink++; if ([0, 1, 2].some(k => Math.abs(ml[i + k] - ours[i + k]) > 128)) off++; }
                const r = {off, ink, found: found.ml.filter(f => f).length, other: found.ml.filter((f, i) => f !== found[mode][i]).length};
                delete window.ml; delete window[mode];
                return r;
            }, mode);
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await own.close(); }
    check(`[${mode}] compat: symbol layers with the same layout are placed as one unit in the turn of the lowest of them, and a query finds them, as in MapLibre GL JS (#5654)`,
        !out.error && Object.keys(out).length === 16 && Object.values(out).every(o => o.ink > 150 && o.off < o.ink * 0.05 && o.found > 5 && o.other <= 1), JSON.stringify(out));
}

/**
 * Text of size 0 is placed as in MapLibre GL JS (#5716): its box is `text-padding` around the anchor. Of two labels whose icons collide,
 * `icon-optional` keeps the second without its icon, a label whose text collides goes with its icon, and the box has the size at the next zoom level.
 * (On a page of its own, because it takes screenshots.)
 */
async function emptyText(mode) {
    const own = await browser.newPage({viewport: {width: 300, height: 300}}), out = {};
    try {
        await own.route(/\/test-glyphs-5716\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url))}));
        await own.route(/\/blank-5716$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await own.goto(`${origin}/blank-5716`);
        // (The pixels between the two points, the labels that show, and the layout. The icon is 30 pixels wide.)
        const cases = {'icon-optional': [22, 'one two', {'text-size': 0, 'icon-optional': true}], 'both optional': [22, 'one two', {'text-size': ['step', ['zoom'], 0, 6, 20], 'icon-optional': true, 'text-optional': true}],
            'none optional': [22, 'one', {'text-size': 0}], 'the text collides': [3, 'one', {'text-size': 0, 'icon-allow-overlap': true}], 'the size of the next level': [32, 'one', {'text-size': ['interpolate', ['linear'], ['zoom'], 4, 0, 5, 30]}]};
        for (const [name, [apart, want, layout]] of Object.entries(cases)) for (const pitch of [0, 60]) {
            const r = out[`${name}, pitch ${pitch}`] = {want};
            for (const lib of ['ml', mode]) {
                r[lib === 'ml' ? 'ml' : 'ours'] = await own.evaluate(async ([lib, layout, apart, pitch]) => {
                    const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:300px'}));
                    const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer: lib}, center: [0, 0], zoom: 4, pitch, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, glyphs: location.origin + '/test-glyphs-5716/{fontstack}/{range}.pbf',
                        sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: ['one', 'two'].map((n, i) => ({type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [i * apart * 360 / 8192, 0]}}))}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 't', type: 'symbol', source: 's', layout: {'text-field': ['get', 'n'], 'text-font': ['Open Sans Semibold,Arial Unicode MS Bold'], 'icon-image': 'blue', 'icon-size': 3, ...layout}}]}});
                    m.once('style.load', () => { m.addImage('blue', {width: 10, height: 10, data: new Uint8Array(400).map((_, i) => i % 4 > 1 ? 255 : 0)}); });
                    await new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s`)), 30000); });
                    window.done = () => { m.remove(); el.remove(); };
                    return [...new Set((await m.queryRenderedFeatures({layers: ['t']})).map(f => f.properties.n))].sort().join(' ');
                }, [lib, layout, apart, pitch]);
                // (A screenshot can come before the frame that the map drew last is on the page: it is taken again until two are the same.)
                let same = false;
                for (let i = 0; i < 20 && !same; i++) {
                    same = await own.evaluate(async ([lib, png]) => {
                        const c = Object.assign(document.createElement('canvas'), {width: 300, height: 300}).getContext('2d', {willReadFrequently: true}), was = window[lib];
                        c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
                        const now = window[lib] = c.getImageData(0, 0, 300, 300).data;
                        return !!was && now.some(v => v < 128) && now.every((v, i) => v === was[i]);
                    }, [lib, (await own.screenshot()).toString('base64')]);
                    if (!same) await own.waitForTimeout(100);
                }
                if (!same) throw new Error(`the page of ${lib} does not settle (${name}, pitch ${pitch})`);
                await own.evaluate(() => window.done());
            }
            Object.assign(r, await own.evaluate(mode => {
                const ml = window.ml, ours = window[mode];
                let off = 0, ink = 0;
                for (let i = 0; i < ml.length; i += 4) { if (ml[i] < 128) ink++; if ([0, 1, 2].some(k => Math.abs(ml[i + k] - ours[i + k]) > 128)) off++; }
                delete window.ml; delete window[mode];
                return {off, ink};
            }, mode));
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await own.close(); }
    check(`[${mode}] compat: a label with a text-size of 0 is placed by the box of its text-padding, and icon-optional keeps it without its icon, as in MapLibre GL JS (#5716)`,
        !out.error && Object.keys(out).length === 10 && Object.values(out).every(o => o.ml === o.want && o.ours === o.want && o.ink > 300 && o.off < o.ink * 0.05), JSON.stringify(out));
}

/**
 * A size that is 0 at the next zoom level, along a line without `text-padding`, gives circles of no size on a path of the width of the
 * text: their count has a bound, so the tab does not run out of memory (#5716). (On a page of its own for each case, which a crash ends.)
 */
async function circlesOfNoSize(mode) {
    const zoom = ['zoom'], fall = from => ['interpolate', ['linear'], zoom, 5, from, 6, 0];
    const cases = {interpolate: [fall(12)], 'from the data': [fall(['get', 's'])], step: [['step', zoom, 12, 6, 0]], 'legacy stops': [{stops: [[5, 12], [6, 0]]}], 'on a tilted globe': [fall(12), true]}, out = {};
    for (const [name, [size, globe]] of Object.entries(cases)) {
        const own = await browser.newPage({viewport: {width: 400, height: 300}});
        let timer;
        try {
            await own.route(/\/blank-5716$/, route => route.fulfill({status: 200, contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
            await own.goto(`${origin}/blank-5716`);
            out[name] = await Promise.race([own.evaluate(async ([renderer, size, globe]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
                const m = new mod.Map({container: el, renderer, center: [5, 0], zoom: 5.5, pitch: globe ? 45 : 0, attributionControl: false, fadeDuration: 0, style: {version: 8, ...globe && {projection: {type: 'globe'}},
                    sources: {s: {type: 'geojson', data: {type: 'Feature', properties: {s: 12}, geometry: {type: 'LineString', coordinates: [[1, 0], [9, 0]]}}}},
                    layers: [{id: 't', type: 'symbol', source: 's', layout: {'symbol-placement': 'line-center', 'text-field': 'A long road name', 'text-size': size, 'text-padding': 0}}]}});
                await new Promise(r => m.once('idle', r));
                return (await m.queryRenderedFeatures({layers: ['t']})).length;
            }, [mode, size, !!globe]), new Promise((_, no) => { timer = setTimeout(() => no(new Error('no idle in 30 s')), 30000); })]);
        } catch (e) { out[name] = String(e.message).split('\n')[0]; } finally { clearTimeout(timer); await own.close(); }
    }
    check(`[${mode}] compat: a label along a line whose size is 0 at the next zoom level shows without text-padding, and the page lives (#5716)`,
        Object.values(out).every(found => found === 1), JSON.stringify(out));
}

/**
 * The place of the icon of a polygon is that of MapLibre GL JS (#5533): on a ring and not in its hole, on a U and not in its opening, at the
 * centroid of a convex polygon, and one on each polygon of a MultiPolygon, for GeoJSON and for a vector tile, which zoom 7 shows over-zoomed.
 */
async function polygonLabels(mode) {
    const own = await browser.newPage({viewport: {width: 1024, height: 1024}}), out = {};
    try {
        // (Points in units of the tile 4/8/7, which fills the page at zoom 4: 8 units are a pixel. Outer rings, then holes, in the turn of vector tiles.)
        const box = (x, y, x1, y1) => [[x, y], [x1, y], [x1, y1], [x, y1]], hole = (...b) => box(...b).reverse();
        const shapes = [[[box(100, 100, 1948, 1948), hole(300, 300, 1400, 1400)]], [[[[2200, 100], [2500, 100], [2500, 1300], [3400, 1300], [3400, 100], [3900, 100], [3900, 1948], [2200, 1948]]]],
            [[[[200, 2300], [1700, 2500], [1500, 3800], [400, 3600]]]], [[box(2700, 2700, 3200, 3900)], [box(3300, 2700, 3900, 3900), hole(3400, 2800, 3700, 3500)]], [[[[2100, 2100], [2200, 2100], [2200, 2380], [2500, 2380], [2500, 2500], [2100, 2500]]]]];
        // (The tile 4/9/7: water over the whole tile with a small and a large island, and a building on the large one across an edge of the squares, #5549.)
        const large = [[[box(-64, -64, 4160, 4160), hole(1180, 1230, 1290, 1330), hole(2400, 2400, 3700, 3700)]], [[box(2900, 2900, 3250, 3200)]]];
        const varint = n => { const b = []; while (n > 127) { b.push(n % 128 | 128); n = Math.floor(n / 128); } b.push(n); return b; };
        const field = (no, bytes) => [...varint(no << 3 | 2), ...varint(bytes.length), ...bytes];
        const geometry = rings => { let px = 0, py = 0; const to = ([x, y]) => { const d = [x - px, y - py].flatMap(v => varint(v < 0 ? -2 * v - 1 : 2 * v)); px = x; py = y; return d; }; return rings.flatMap(r => [9, ...to(r[0]), ...varint((r.length - 1) << 3 | 2), ...r.slice(1).flatMap(to), 15]); };
        const tileOf = shapes => Buffer.from(field(3, [...field(1, [...Buffer.from('l')]), ...shapes.flatMap(polygons => field(2, [24, 3, ...field(4, geometry(polygons.flat()))])), ...varint(5 << 3), ...varint(4096), ...varint(15 << 3), 2]));
        const at = ([x, y]) => [(8 + x / 4096) / 16 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (7 + y / 4096) / 16))) * 180 / Math.PI];
        const data = {type: 'FeatureCollection', features: shapes.map(polygons => ({type: 'Feature', properties: {}, geometry: {type: 'MultiPolygon', coordinates: polygons.map(rings => rings.map(r => [...r, r[0]].map(at)))}}))};
        await own.route('**/blank-5533.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0"><div id="m"></div></body>'}));
        await own.route('**/tiles-5533/**', r => { const shown = r.request().url().endsWith('/4/8/7') ? shapes : r.request().url().endsWith('/4/9/7') && large; return shown ? r.fulfill({contentType: 'application/x-protobuf', body: tileOf(shown)}) : r.fulfill({status: 204}); });
        const views = ['geojson', 'vector'].flatMap(type => [[`${type} 4`, type, 4, at([2048, 2048]), 512], [`${type} 7`, type, 7, at([2300, 2300]), 512]]);
        // (Zoom 7 has 8 by 8 squares of 512 pixels: the page shows four of water, or the building.)
        views.push(['water', 'vector', 7, at([4096 + 1024, 1024]), 1024], ['building', 'vector', 7, at([4096 + 3072, 3072]), 1024]);
        for (const [name, type, zoom, center, size] of views) for (const lib of ['ours', 'ml']) {
            await own.goto(`${origin}/blank-5533.html`);
            const features = await own.evaluate(async ([lib, renderer, type, data, zoom, center, size]) => {
                Object.assign(document.getElementById('m').style, {width: size + 'px', height: size + 'px'});
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const m = new mod.Map({container: 'm', ...lib === 'ours' && {renderer}, center, zoom, fadeDuration: 0, attributionControl: false, style: {version: 8,
                    sources: {s: type === 'geojson' ? {type, data} : {type, tiles: [location.origin + '/tiles-5533/{z}/{x}/{y}'], minzoom: 4, maxzoom: 4}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}]}});
                const idle = () => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s')), 30000); });
                await idle();
                m.addImage('dot', {width: 10, height: 10, data: new Uint8Array(400).fill(255)});
                m.addLayer({id: 'i', type: 'symbol', source: 's', ...type === 'vector' && {'source-layer': 'l'}, layout: {'icon-image': 'dot', 'icon-allow-overlap': true}});
                await idle();
                return (await m.queryRenderedFeatures({layers: ['i']})).length;
            }, [lib, mode, type, data, zoom, center, size]);
            // MapLibre GL JS draws after its idle event too, so the screenshot waits for a frame.
            await own.waitForTimeout(300);
            const shot = (await own.screenshot({clip: {x: 0, y: 0, width: size, height: size}})).toString('base64');
            // The center of each dot, from the top.
            if (lib === 'ours') (out.features ??= {})[name] = features;
            (out[name] ??= {})[lib] = await own.evaluate(async ([png, size]) => {
                const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: size, height: size}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, size, size).data, dots = [];
                for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
                    const v = d[(y * size + x) * 4];
                    if (!v) continue;
                    let dot = dots.find(o => Math.abs(o.x - x) < 14 && Math.abs(o.y - y) < 14);
                    if (!dot) dots.push(dot = {x, y, v: 0, sx: 0, sy: 0});
                    dot.v += v; dot.sx += v * x; dot.sy += v * y;
                }
                return dots.map(o => [o.sx / o.v, o.sy / o.v].map(n => Math.round(n * 10) / 10));
            }, [shot, size]);
        }
    } catch (e) { out.error = String(e.message).split('\n')[0]; } finally { await own.close(); }
    const near = ({ours, ml}, n) => ours.length === n && ml.length === n && ml.every(p => ours.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1));
    check(`[${mode}] the icon of a polygon with a hole, of a U, of a convex polygon and of each polygon of a MultiPolygon is at the place of MapLibre GL JS, for GeoJSON and a vector tile (#5533)`,
        !out.error && near(out['geojson 4'], 6) && near(out['vector 4'], 6) && near(out['geojson 7'], 1) && near(out['vector 7'], 1), JSON.stringify(out));
    // (Only a polygon larger than about one screen has several icons: MapLibre GL JS also has two on the building.)
    check(`[${mode}] on an over-zoomed vector tile, large water has an icon for each square, at the places of MapLibre GL JS, and is one feature of a query, and a building across an edge of the squares has one icon (#5549)`,
        !out.error && near(out.water, 4) && out.features.water === 1 && out.building.ours.length === 1 && out.building.ml.length > 1, JSON.stringify([out.error, out.features, out.water, out.building]));
}
