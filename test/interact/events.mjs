// The checks of DOM marker and popup, PMTiles, resize, padding, feature state, setFilter, map events and handlers,
// dblclick, taps, the time of a click. test/interact.mjs runs them in each renderer, on the page of the demo (see
// docs/development.md).
import {check, skip, settle, idle} from './setup.mjs';
import {browserName, noWorkerRender} from '../launch.mjs';

export default async function events({page, mode, workerCan}) {
    // DOM marker and popup with MapLibre's API.
    const dom = await page.evaluate(async () => {
        const {Marker, Popup, Point} = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.map;
        const marker = new Marker({color: '#c00'}).setLngLat([-74.0065, 40.7085]).setPopup(new Popup({offset: 30}).setText('Hello')).addTo(m);
        marker.togglePopup();
        // The default pin of the compat entry has its tip 35 of 41 pixels from the top of its box, as in MapLibre GL JS (#4312).
        const box = marker.getElement().getBoundingClientRect(), tip = {left: box.left, right: box.right, bottom: box.top + box.height * 35 / 41}, at = m.project([-74.0065, 40.7085]);
        const open = document.querySelector('.maplibregl-popup-content')?.textContent;
        // `offset` is a `PointLike`: `{x, y}` moves the marker as `[x, y]` does (#208). It replaces the default offset
        // [0, -14] of the pin, as in MapLibre GL JS, so the marker moves by [7, -5] - [0, -14] = [7, 9].
        const moved = new Marker({color: '#c00', offset: {x: 7, y: -5}}).setLngLat([-74.0065, 40.7085]).addTo(m), r = moved.getElement().getBoundingClientRect();
        const shift = [(r.left + r.right) / 2 - (box.left + box.right) / 2, r.bottom - box.bottom], got = moved.setOffset([3, 4]).getOffset(), isPoint = got instanceof Point;
        moved.remove();
        marker.remove();
        // The popup plays a short closing animation before it is removed. (A slow machine can take longer than the animation.)
        for (let i = 0; i < 30 && document.querySelector('.maplibregl-marker, .maplibregl-popup'); i++) await new Promise(r => setTimeout(r, 100));
        return {dx: Math.abs((tip.left + tip.right) / 2 - at.x), dy: Math.abs(tip.bottom - at.y), shift, got, isPoint, open, gone: !document.querySelector('.maplibregl-marker, .maplibregl-popup')};
    });
    check(`[${mode}] DOM Marker and Popup`, dom.dx < 1 && dom.dy < 1 && Math.abs(dom.shift[0] - 7) < 1 && Math.abs(dom.shift[1] - 9) < 1 && dom.got.x === 3 && dom.got.y === 4 && dom.isPoint && dom.open.startsWith('Hello') && dom.gone, JSON.stringify(dom));
    // #672: a popup `offset` that is `{x, y}`, a `Point` or a point per anchor moves the popup as `[x, y]` does.
    const popOffset = await page.evaluate(async () => {
        const {Popup, Point} = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.map;
        const at = (offset) => { const p = new Popup({anchor: 'bottom', offset, closeOnClick: false}).setLngLat([-74.0065, 40.7085]).setText('x').addTo(m), r = p.getElement().getBoundingClientRect(); p.remove(); return [r.left, r.bottom]; };
        const base = at([0, 0]);
        return [[7, -5], {x: 7, y: -5}, new Point(7, -5), {bottom: {x: 7, y: -5}}, {bottom: new Point(7, -5)}].map(o => { const r = at(o); return [Math.round(r[0] - base[0]), Math.round(r[1] - base[1])]; });
    });
    check(`[${mode}] Popup offset as {x, y}, a Point or a point per anchor (#672)`, popOffset.every(([dx, dy]) => dx === 7 && dy === -5), JSON.stringify(popOffset));

    // A PMTiles archive as a vector source. The page builds the archive and serves it from a blob: URL, so that the
    // check needs no other host (#954). The archive has one tile 0/0/0 with one square over the whole tile, whose
    // property NAME is "New York", in the layer "county_features".
    const pm = await page.evaluate(async () => {
        const m = window.map, text = s => [...new TextEncoder().encode(s)];
        const varint = n => { const b = []; for (; n > 127; n = Math.floor(n / 128)) b.push(n % 128 | 128); b.push(n); return b; };
        const field = (no, bytes) => [...varint(no * 8 + 2), ...varint(bytes.length), ...bytes];
        // The square: MoveTo (0, 0), LineTo (4096, 0), (4096, 4096), (0, 4096), ClosePath, in zigzag deltas.
        const geometry = [9, 0, 0, 26, ...varint(8192), 0, 0, ...varint(8192), ...varint(8191), 0, 15];
        const feature = [...field(2, [0, 0]), 24, 3, ...field(4, geometry)];
        const layer = [...field(1, text('county_features')), ...field(2, feature), ...field(3, text('NAME')), ...field(4, field(1, text('New York'))), 40, ...varint(4096), 120, 2];
        const tile = field(3, layer);
        // PMTiles version 3: the header (127 bytes), the root directory (one entry: tile 0, run 1, its length, offset 0),
        // then the tile. Nothing is compressed, the type is MVT, and the zoom levels are 0 to 0.
        const dir = [1, 0, 1, ...varint(tile.length), 1], file = new Uint8Array(127 + dir.length + tile.length), v = new DataView(file.buffer);
        file.set(text('PMTiles')); file[7] = 3;
        v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true); v.setUint32(64, tile.length, true);
        file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 0; file[101] = 0;
        file.set(dir, 127); file.set(tile, 127 + dir.length);
        window.pmURL = URL.createObjectURL(new Blob([file])); window.pmBytes = [...file];
        m.addSource('admin', {type: 'vector', url: 'pmtiles://' + window.pmURL});
        m.addLayer({id: 'counties', type: 'line', source: 'admin', 'source-layer': 'county_features', paint: {'line-color': '#70c', 'line-width': 2}});
        // Adding the source first fetches the archive's header, so poll until the source answers queries.
        for (let i = 0; i < 40; i++) {
            const found = await m.querySource('admin', [-74.0065, 40.7085], {sourceLayers: ['county_features']});
            if (found.length) return found.map(f => f.properties.NAME);
            await new Promise(r => setTimeout(r, 250));
        }
        return [];
    });
    check(`[${mode}] PMTiles archive source`, pm.includes('New York'), JSON.stringify(pm));
    await page.evaluate(() => { window.map.removeLayer('counties'); window.map.removeSource('admin'); URL.revokeObjectURL(window.pmURL); });
    await idle(page);

    // The same archive at a URL that ends in `.pmtiles`, without `pmtiles://`, is read as an archive too (#4100).
    const pmBytes = Buffer.from(await page.evaluate(() => window.pmBytes));
    await page.route('**/t4100/a.pmtiles*', r => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec(r.request().headers().range ?? '') ?? [];
        r.fulfill(a ? {status: 206, contentType: 'application/octet-stream', headers: {'content-range': `bytes ${a}-${Math.min(+b, pmBytes.length - 1)}/${pmBytes.length}`}, body: pmBytes.subarray(+a, +b + 1)} : {status: 200, contentType: 'application/octet-stream', body: pmBytes});
    });
    const pmPlain = await page.evaluate(async () => {
        const m = window.map;
        m.addSource('plain', {type: 'vector', url: location.origin + '/t4100/a.pmtiles?v=1'});
        m.addLayer({id: 'plain-line', type: 'line', source: 'plain', 'source-layer': 'county_features', paint: {'line-color': '#70c', 'line-width': 2}});
        for (let i = 0; i < 40; i++) {
            const found = await m.querySource('plain', [-74.0065, 40.7085], {sourceLayers: ['county_features']});
            if (found.length) return found.map(f => f.properties.NAME);
            await new Promise(r => setTimeout(r, 250));
        }
        return [];
    });
    check(`[${mode}] A vector source with a plain .pmtiles URL reads the archive (#4100)`, pmPlain.includes('New York'), JSON.stringify(pmPlain));
    await page.evaluate(() => { window.map.removeLayer('plain-line'); window.map.removeSource('plain'); delete window.pmBytes; });
    await page.unroute('**/t4100/a.pmtiles*');
    await idle(page);

    // Resizing: the canvas ends up exactly covering the container, with the map centre still in the middle.
    await idle(page); // the camera must be at rest, or the centre legitimately changes underneath the comparison
    const centreBefore = await page.evaluate(() => window.map.getCenter());
    await page.setViewportSize({width: 820, height: 560});
    // The canvas follows the container in CSS at once, but the map reads the new size in its ResizeObserver, as MapLibre
    // GL JS does, and that runs in the next rendering step of the page, which a loaded runner can delay past 500 ms
    // (#3054). The check waits for project() to use the new size; a map that never reads it fails below.
    await page.waitForFunction(() => { const m = window.map, p = m.project(m.getCenter()); return Math.abs(p.x - 410) < 0.01 && Math.abs(p.y - 280) < 0.01; }, null, {polling: 50, timeout: 10000}).catch(() => {});
    const r = await page.evaluate(() => { const c = window.map.getCanvas(), b = c.getBoundingClientRect(), m = window.map.getContainer().getBoundingClientRect();
        return {css: [b.width, b.height, b.left, b.top], box: [m.width, m.height], mid: window.map.project(window.map.getCenter()), centre: window.map.getCenter()}; });
    check(`[${mode}] resize keeps the canvas matched to its container`, r.css[0] === 820 && r.css[1] === 560 && r.css[2] === 0 && r.css[3] === 0 && Math.abs(r.mid.x - 410) < 0.01 && Math.abs(r.mid.y - 280) < 0.01 && r.centre.lng === centreBefore.lng, JSON.stringify({css: r.css, mid: r.mid, before: centreBefore, after: r.centre}));
    await page.setViewportSize({width: 1000, height: 700});
    // (The observer must have run before the next check counts the events of `resize`.)
    await page.waitForFunction(() => { const m = window.map, p = m.project(m.getCenter()); return Math.abs(p.x - 500) < 0.01 && Math.abs(p.y - 350) < 0.01; }, null, {polling: 50, timeout: 10000}).catch(() => {});
    // resize() for the size that the canvas has draws no frame of its own. Five calls in one task fire `resize` five
    // times, and the frame that follows them is drawn once, with `idle` after it.
    await idle(page);
    const sameSize = await page.evaluate(async () => {
        const m = window.map, cv = m.getCanvas(), size = [cv.width, cv.height];
        let renders = 0, resizes = 0;
        const onRender = () => renders++, onResize = () => resizes++;
        m.on('render', onRender); m.on('resize', onResize);
        const done = Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 5000))]);
        for (let i = 0; i < 5; i++) m.resize();
        const idle = await done;
        await new Promise(r => setTimeout(r, 200));
        m.off('render', onRender); m.off('resize', onResize);
        return {renders, resizes, idle, same: cv.width === size[0] && cv.height === size[1]};
    });
    check(`[${mode}] five calls of resize() for an unchanged size do not draw a frame each`, sameSize.idle && sameSize.resizes === 5 && sameSize.same && sameSize.renders >= 1 && sameSize.renders <= 3, JSON.stringify(sameSize));
    // #4617: the engine worker reports each frame, and waits for the page's answer, only while a `render` listener
    // remains. The page answers a report with a number (its time, #4621); this counts the answers over a few repaints after each
    // way of adding and removing a listener.
    // (A browser whose worker cannot draw runs the map on the main thread, where no engine worker reports frames; #4674.)
    if (mode === 'worker' && !workerCan) skip(`[${mode}] the engine stops reporting frames after the last render listener goes by off, once or unsubscribe (#4617)`, noWorkerRender);
    else if (mode === 'worker') {
        await idle(page);
        const answers = await page.evaluate(async () => {
            const m = window.map, post = Worker.prototype.postMessage, wait = ms => new Promise(r => setTimeout(r, ms));
            let n = 0;
            Worker.prototype.postMessage = function (msg, ...rest) { if (typeof msg === 'number') n++; return post.call(this, msg, ...rest); };
            // (A report that the engine sent before the listener went away, and that the page answers after it, is not a report after
            // it. On a loaded machine that answer came later than a fixed wait of 100 ms, #4762. So each count first draws one frame and waits for
            // its `idle`: the page has then had every report of the frames before it, and has answered them. After the repaints, it waits for
            // `idle` again, so that a report that the engine sends late is counted too. A map that never goes idle is counted after 10 s.)
            const quiet = async () => { const idle = new Promise(r => m.once('idle', r)); m.triggerRepaint(); await Promise.race([idle, wait(10000)]); await wait(100); };
            const count = async () => { await quiet(); n = 0; for (let i = 0; i < 8; i++) { m.triggerRepaint(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); } await quiet(); return n; };
            const out = {};
            try {
                out.none = await count();
                const a = () => {}, b = () => {};
                m.on('render', a); m.on('render', b); out.two = await count();
                m.off('render', a); out.one = await count();
                m.off('render', b); out.off = await count();
                // (The first frame after `once` fires the listener, and the page must answer that frame: the worker holds the engine until it does.
                // The check counts the answers after that frame.)
                await new Promise(r => { m.once('render', r); m.triggerRepaint(); });
                out.onceFired = await count();
                const sub = m.on('render', () => {}); out.sub = await count();
                sub.unsubscribe(); out.unsubscribed = await count();
                await m.toBlob(); out.toBlob = await count();
            } finally { Worker.prototype.postMessage = post; }
            return out;
        });
        check(`[${mode}] the engine stops reporting frames after the last render listener goes by off, once or unsubscribe (#4617)`,
            answers.two > 0 && answers.one > 0 && answers.sub > 0 && answers.none === 0 && answers.off === 0 && answers.onceFired === 0 && answers.unsubscribed === 0 && answers.toBlob === 0, JSON.stringify(answers));
    }
    // Padding: with a panel over the left 300px, the map centre is drawn in the middle of what remains.
    const padded = await page.evaluate(async () => {
        const m = window.map;
        m.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
        m.setPadding({left: 300});
        await new Promise(r => setTimeout(r, 300));
        const size = m.getContainer().getBoundingClientRect(), at = m.project(m.getCenter()), pad = m.getPadding();
        m.setPadding(0);
        return {at, expected: [size.width / 2 + 150, size.height / 2], pad};
    });
    check(`[${mode}] setPadding moves the centre to the middle of the unpadded area`, Math.abs(padded.at.x - padded.expected[0]) < 0.5 && Math.abs(padded.at.y - padded.expected[1]) < 0.5 && padded.pad.left === 300, JSON.stringify(padded));

    // Feature state: set, read back and removed through the API, with tiles rebuilt in the background and no errors.
    // Tiles are built again only when a layer of the source reads feature state. (With the engine on the main thread,
    // the requests to the tile workers leave the page, so the test can count them.)
    const fs = await page.evaluate(async (mode) => {
        const m = window.map, f = {source: 'omt', sourceLayer: 'building', id: 1}, wait = ms => new Promise(r => setTimeout(r, ms));
        const post = MessagePort.prototype.postMessage;
        let rebuilds = 0;
        MessagePort.prototype.postMessage = function (message, ...rest) { if (message?.type === 'load' && message.req?.again) rebuilds++; return post.call(this, message, ...rest); };
        for (let i = 0; i < 5; i++) { m.setFeatureState(f, {hover: i % 2 === 0}); await wait(60); }
        m.removeFeatureState({source: 'omt'});
        // (The map is idle after a few frames. On a page that runs at a sixth of its speed, in software GL, that took from 0.5 s to 2.6 s
        // in 8 runs, so a wait of 3 s was too short, #4735. A map that never goes idle still fails, after 30 s.)
        const idle = await Promise.race([new Promise(r => m.once('idle', () => r(true))), wait(30000).then(() => false)]);
        await wait(400);
        const unread = rebuilds;
        m.setPaintProperty('building', 'fill-color', ['case', ['boolean', ['feature-state', 'hover'], false], '#f00', '#ddd']);
        await wait(1500);
        const edit = rebuilds;
        // (The check waits for the first rebuild, for at most 5 s: a tile that is still being built for the edit above
        // is built again when that build ends, which on a loaded machine came later than a fixed 600 ms, #328.)
        const asked = performance.now();
        m.setFeatureState(f, {hover: true});
        // (Only the renderer on the main thread can be counted here: the tile workers of the other one are in its worker, so
        // the count there stays at 0 and the wait would take the whole 5 s, #4735.)
        while (mode === 'main' && rebuilds === edit && performance.now() - asked < 5000) await wait(20);
        const read = rebuilds - edit, readMs = Math.round(performance.now() - asked);
        // The page sends only the features that changed: with 10,000 states, one call sends one state.
        for (let i = 0; i < 10000; i++) m.setFeatureState({source: 'omt', sourceLayer: 'building', id: 100000 + i}, {hover: true});
        await wait(0); // (the calls of one task go together, #5381)
        const sent = [];
        MessagePort.prototype.postMessage = function (message, ...rest) { if (message?.name === 'setFeatureState') sent.push(JSON.stringify(message.args[1]).length); return post.call(this, message, ...rest); };
        m.setFeatureState(f, {hover: false});
        await wait(200);
        m.removeFeatureState({source: 'omt'});
        MessagePort.prototype.postMessage = post;
        m.setFeatureState(f, {hover: true}); m.setFeatureState(f, {picked: 1});
        const both = m.getFeatureState(f);
        m.removeFeatureState(f, 'hover');
        const one = m.getFeatureState(f);
        m.removeFeatureState({source: 'omt'});
        await new Promise(r => setTimeout(r, 400));
        // A text id on a vector source has no effect: one warning (#207). A string of digits gives no warning.
        const warn = console.warn, warned = [];
        console.warn = msg => warned.push(String(msg));
        m.setFeatureState({source: 'omt', sourceLayer: 'building', id: '7'}, {hover: true});
        m.setFeatureState({source: 'omt', sourceLayer: 'building', id: 'abc'}, {hover: true});
        m.setFeatureState({source: 'omt', sourceLayer: 'building', id: 'def'}, {hover: true});
        console.warn = warn;
        m.removeFeatureState({source: 'omt'});
        return {both, one, none: m.getFeatureState(f), unread, read, readMs, idle, sent, warned};
    }, mode);
    check(`[${mode}] setFeatureState with a text id on a vector source warns once`, fs.warned.length === 1 && fs.warned[0].startsWith('[map-jr-gl] E294 https://map-jr.org/e/294 source="omt" id="'), JSON.stringify(fs.warned));
    check(`[${mode}] feature state is set, merged and removed, and the map is idle after a state that no layer reads`, fs.both.hover === true && fs.both.picked === 1 && !('hover' in fs.one) && fs.one.picked === 1 && Object.keys(fs.none).length === 0 && fs.idle, JSON.stringify(fs));
    // The calls of one task send one command for each source, and a query right after them sees the new state (#5381). The
    // radius of the points is 0 without the state, so the tile worker finds a point 10 px away only when it has the state.
    const many = await page.evaluate(async () => {
        const m = window.map, s = 'fs-many', c = m.getCenter(), at = m.project(c), posts = [];
        const data = {type: 'FeatureCollection', features: Array.from({length: 500}, (_, id) => ({type: 'Feature', id: id + 1, properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}))};
        m.addSource(s, {type: 'geojson', data}); m.addSource(s + '2', {type: 'geojson', data});
        m.addLayer({id: s, type: 'circle', source: s, paint: {'circle-radius': ['case', ['boolean', ['feature-state', 'on'], false], 20, 0]}});
        await new Promise(r => m.once('idle', r));
        const was = [Worker.prototype, MessagePort.prototype].map(p => [p, p.postMessage]);
        for (const [p, post] of was) p.postMessage = function (c, ...rest) { for (const x of c?.type === 'many' ? c.list : [c]) { const [source, states] = x?.type === 'featureState' ? [x.source, x.states] : x?.name === 'setFeatureState' ? x.args : []; if (states) posts.push([this, source, Object.keys(states).length]); } return post.call(this, c, ...rest); };
        const ask = () => m.queryFeatures({x: at.x + 10, y: at.y}, {layers: [s]});
        for (let id = 1; id <= 500; id++) for (const source of [s, s + '2']) m.setFeatureState({source, id}, {on: true, id});
        const found = await ask();
        for (let id = 1; id <= 499; id++) m.removeFeatureState({source: s, id});
        const left = await ask();
        // (A state that cannot be copied is reported, and the others of its task arrive.)
        let error = ''; m.once('error', e => error = e.error.message);
        const bad = {on: () => {}}; bad.self = bad; // (neither a structured clone nor JSON takes it)
        m.setFeatureState({source: s, id: 1}, bad); m.setFeatureState({source: s, id: 2}, {on: true});
        const rest = await ask();
        for (const [p, post] of was) p.postMessage = post;
        const to = posts[0]?.[0], first = posts.filter(p => p[0] === to).slice(0, 3).map(p => p.slice(1));
        for (const source of [s, s + '2']) m.removeFeatureState({source}); // (a later restart of this map does not send them again, #5663)
        m.removeLayer(s); m.removeSource(s); m.removeSource(s + '2');
        return {first, found: found.length, state: found.every(f => f.state.on && f.state.id === f.id), left: left.map(f => f.id), rest: rest.map(f => f.id).sort(), error};
    });
    check(`[${mode}] the setFeatureState and removeFeatureState calls of one task send one command for each source, and a query right after sees them (#5381)`,
        JSON.stringify(many.first) === '[["fs-many",500],["fs-many2",500],["fs-many",499]]' && many.found === 500 && many.state && many.left.join() === '500', JSON.stringify(many));
    check(`[${mode}] a feature state that cannot be copied does not stop the other states of its task (#5381)`, many.rest.join() === '2,500' && /E242/.test(many.error), JSON.stringify(many));
    // #5877: with removeFeatureState({source}) and setFeatureState() in one task, in each frame, no frame is without the state, `load` comes during the
    // calls, and a query right after them sees the new state. A vector source with the source layers "a" (west) and "b" (east) and a GeoJSON source
    // (south) are green where the state is on, and red else. (With `antialias` the canvas keeps its picture, so each frame of the page reads what is on screen.)
    const replaced = await page.evaluate(async (renderer) => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
        const wait = ms => new Promise(r => setTimeout(r, ms)), scheme = `replace5877${renderer}`;
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; }, z = n => v((n << 1) ^ (n >> 31)), len = a => [...v(a.length), ...a];
        // A layer of the tile 0/0/0 with one square, the feature 1.
        const layer = (name, x) => [0x1a, ...len([0x78, 2, 0x0a, 1, name.charCodeAt(0), 0x12, ...len([8, 1, 0x18, 3, 0x22, ...len([9, ...z(x), 0, 26, ...z(2048), 0, 0, ...z(2048), ...z(-2048), 0, 15])]), 0x28, 0x80, 0x20])];
        const tile = new Uint8Array([...layer('a', 0), ...layer('b', 2048)]).buffer;
        mod.addProtocol(scheme, async () => { await wait(300); return {data: tile.slice(0)}; });
        const a = {source: 'v', sourceLayer: 'a', id: 1}, b = {source: 'v', sourceLayer: 'b', id: 1}, g = {source: 'g', id: 1}, other = {source: 'v', sourceLayer: 'b', id: 9};
        const color = ['case', ['boolean', ['feature-state', 'on'], false], '#0f0', '#f00'], fill = {type: 'fill', paint: {'fill-color': color, 'fill-antialias': false}};
        const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 1, fadeDuration: 0, canvasContextAttributes: {antialias: true}, style: {version: 8,
            sources: {v: {type: 'vector', tiles: [`${scheme}://{z}/{x}/{y}`], maxzoom: 0}, g: {type: 'geojson', data: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Polygon', coordinates: [[[-60, -50], [60, -50], [60, -20], [-60, -20], [-60, -50]]]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}, {id: 'a', source: 'v', 'source-layer': 'a', ...fill}, {id: 'b', source: 'v', 'source-layer': 'b', ...fill}, {id: 'g', source: 'g', ...fill}]}});
        const points = {a: [130, 100], b: [270, 100], g: [200, 240]};
        const calls = () => {
            m.setFeatureState(a, {on: true});
            m.removeFeatureState({source: 'v'});
            m.setFeatureState(a, {on: true});
            m.setFeatureState(b, {on: true, k: 1});
            m.removeFeatureState(b, 'k');
            m.setFeatureState(other, {on: true});
            m.removeFeatureState({source: 'v', sourceLayer: 'a'});
            m.removeFeatureState(other);
            m.removeFeatureState({source: 'g'});
            m.setFeatureState(a, {on: true});
            m.setFeatureState(g, {on: true});
        };
        const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d', {willReadFrequently: true});
        const green = () => { c.clearRect(0, 0, 400, 300); c.drawImage(m.getCanvas(), 0, 0, 400, 300); return Object.entries(points).filter(([, [x, y]]) => c.getImageData(x, y, 1, 1).data[1] > 200).map(([id]) => id).join(''); };
        let on = true, loaded = false, shown = false, frames = 0;
        const without = [];
        m.once('load', () => { loaded = on; });
        const step = () => {
            if (!on) return;
            requestAnimationFrame(step);
            calls();
            // (Count from the first frame that has all three, which is the first one with the tiles.)
            const now = green();
            if (shown) { frames++; if (now !== 'abg') without.push(now); } else shown = now === 'abg';
        };
        step();
        const until = performance.now() + 30000;
        while (!(loaded && frames >= 40) && performance.now() < until) await wait(50);
        on = false;
        calls();
        const found = await m.queryFeatures(undefined, {layers: ['a', 'b', 'g']});
        const states = [...new Set(found.map(f => `${f.layer.id}:${JSON.stringify(f.state)}`))].sort().join(' ');
        const gone = JSON.stringify(m.getFeatureState(other));
        const idle = new Promise(r => m.once('idle', () => r(true)));
        m.triggerRepaint();
        const rested = await Promise.race([idle, wait(8000)]);
        m.remove(); el.remove(); mod.removeProtocol(scheme);
        return {loaded, frames, without: without.length, first: without.slice(0, 5), states, gone, rested};
    }, mode);
    check(`[${mode}] removeFeatureState of a source and setFeatureState in one task, in each frame, leave no frame without the state, and a query right after sees it (#5877)`,
        replaced.loaded && replaced.frames >= 40 && replaced.without === 0 && replaced.states === 'a:{"on":true} b:{"on":true} g:{"on":true}' && replaced.gone === '{}' && replaced.rested === true, JSON.stringify(replaced));
    // A GeoJSON feature with the id '12' has the id 12 (#528). The string and the number name the same feature state, as
    // in MapLibre GL JS 6.17.0, and '012' is another id there and here (#753).
    const digitId = await page.evaluate(async () => {
        const m = window.map, s = 'fs-digits', point = id => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}});
        m.addSource(s, {type: 'geojson', data: {type: 'FeatureCollection', features: [point('12')]}});
        m.setFeatureState({source: s, id: '12'}, {on: true});
        const r = {number: m.getFeatureState({source: s, id: 12}), string: m.getFeatureState({source: s, id: '12'}), padded: m.getFeatureState({source: s, id: '012'})};
        m.removeFeatureState({source: s, id: '12'}, 'on');
        r.removed = m.getFeatureState({source: s, id: 12});
        m.removeSource(s);
        return r;
    });
    check(`[${mode}] setFeatureState and removeFeatureState with the id '12' reach the GeoJSON feature whose id became 12 (#753)`,
        digitId.number.on === true && digitId.string.on === true && Object.keys(digitId.padded).length === 0 && Object.keys(digitId.removed).length === 0, JSON.stringify(digitId));
    // #5890: a state that is set during a zoom past the `maxzoom` of the source stays, also when a build with the old state was ready then and is
    // shown after the zoom. The state comes in the first frame of the ease at or past the zoom `at`. On the way back to the zoom of the start, a layer
    // that shows only there (`filter`) has no feature in the build for the other zoom. The order of the zooms matters: the first one shows the held
    // build, and the second one goes to a zoom that the tile was built for before. With `other`, a state of a feature that is not in the tile follows
    // while the build is held. A build that is held is also shown while the state changes faster than the tile is built, and not only after the last change.
    if (!workerCan) skip(`[${mode}] maplibre-compat: a feature state set during a zoom past the maxzoom of its source stays (#5890)`, noWorkerRender);
    else for (const kind of ['vector', 'geojson']) {
        const r = await page.evaluate(async ([renderer, kind]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), scheme = `held5890${renderer}${kind}`;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:200px;z-index:99'}));
            // The features 1 and 2: two squares of 256 units side by side in the middle of the tile 1/0/0.
            const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; }, z = n => v((n << 1) ^ (n >> 31)), len = a => [...v(a.length), ...a];
            const square = (id, x) => [0x12, ...len([8, id, 0x18, 3, 0x22, ...len([9, ...z(x), ...z(1920), 26, ...z(256), 0, 0, ...z(256), ...z(-256), 0, 15])])];
            // The feature 3: a long zigzag line outside the view, which makes a build of the layers `slow` take longer than a frame.
            const zigzag = Array.from({length: 3000}, (_, i) => [i % 300 * 4, 100 + i % 2 * 60 + Math.floor(i / 300) * 80]), steps = zigzag.slice(1).flatMap(([x, y], i) => [...z(x - zigzag[i][0]), ...z(y - zigzag[i][1])]);
            const long = [0x12, ...len([8, 3, 0x18, 2, 0x22, ...len([9, ...z(0), ...z(100), ...v(2999 << 3 | 2), ...steps])])];
            const tile = new Uint8Array([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, ...square(1, 1792), ...square(2, 2048), ...long, 0x28, 0x80, 0x20])]).buffer;
            const lng = x => x / 4096 * 180 - 180, lat = y => Math.atan(Math.sinh(Math.PI * (1 - y / 4096))) * 180 / Math.PI;
            const ring = x => [[x, 1920], [x, 2176], [x + 256, 2176], [x + 256, 1920], [x, 1920]].map(([a, b]) => [lng(a), lat(b)]);
            mod.addProtocol(scheme, async p => ({data: p.url.endsWith('/1/0/0') ? tile.slice(0) : new ArrayBuffer(0)}));
            const of = kind === 'vector' ? {source: 's', 'source-layer': 'a'} : {source: 's'}, feature = id => kind === 'vector' ? {source: 's', sourceLayer: 'a', id} : {source: 's', id};
            const color = on => ['case', ['boolean', ['feature-state', 'on'], false], on, '#00f'];
            const m = new mod.Map({container: el, renderer, center: [-90, lat(2048)], zoom: 1.2, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8,
                sources: {s: kind === 'vector' ? {type: 'vector', tiles: [`${scheme}://{z}/{x}/{y}`], minzoom: 1, maxzoom: 1} : {type: 'geojson', maxzoom: 1, data: {type: 'FeatureCollection', features: [1, 2, 3].map(id => ({type: 'Feature', id, properties: {}, geometry: id === 3 ? {type: 'LineString', coordinates: zigzag.map(([a, b]) => [lng(a), lat(b)])} : {type: 'Polygon', coordinates: [ring(1536 + 256 * id)]}}))}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'f', type: 'fill', ...of, paint: {'fill-antialias': false, 'fill-color': color('#f00')}},
                    {id: 'low', type: 'fill', ...of, filter: ['<', ['zoom'], 2], paint: {'fill-antialias': false, 'fill-color': color('#0f0')}}]}});
            // The colors of the two features, read in the frame of an event.
            const read = () => {
                const c = Object.assign(document.createElement('canvas'), {width: 200, height: 200}).getContext('2d');
                c.drawImage(m.getCanvas(), 0, 0, 200, 200);
                return [1920, 2176].map(x => { const p = m.project([lng(x), lat(2048)]); return [...c.getImageData(p.x, p.y, 1, 1).data.slice(0, 3)].map(n => n > 127 ? 1 : 0).join(''); }).join();
            };
            const colors = () => new Promise(done => {
                const late = setTimeout(() => done('no idle in 20 s'), 20000);
                m.once('idle', () => { clearTimeout(late); done(read()); });
            });
            await colors();
            const out = {};
            const state = on => { for (const id of [1, 2]) m.setFeatureState(feature(id), {on}); };
            const wait = ms => new Promise(r => setTimeout(r, ms));
            const past = (at, act) => new Promise(r => { const move = () => { if (m.getZoom() < at) return; m.off('move', move); act(); r(); }; m.on('move', move); });
            const run = async (name, wanted, at, back, other) => {
                const set = past(at, () => state(true));
                m.easeTo({zoom: other ? 2.9 : back ? 2.4 : 3.6, duration: other ? 1500 : back ? 300 : 700, easing: t => t});
                await set;
                // (The zoom goes on meanwhile, so that the build stays held.)
                if (other) { await wait(150); m.setFeatureState(feature(99), {on: true}); await wait(150); }
                if (back) m.easeTo({zoom: 1.2, duration: 100});
                let got = await colors();
                // (An `idle` that was on its way when the state came is of the picture before it: a wrong color must stay to count.)
                for (let i = 0; i < 2 && got !== wanted; i++) { const next = colors(); m.triggerRepaint(); got = await next; }
                out[name] = got === wanted ? 'ok' : `${got}, not ${wanted}`;
                // (The state goes at the end of the zoom: the build that the tile keeps for that zoom is then one without it.)
                const off = colors(); state(false); await off;
                const home = colors(); m.jumpTo({zoom: 1.21}); m.jumpTo({zoom: 1.2}); await home;
            };
            for (const at of [3.45, 2.5]) await run(`at ${at}`, '100,100', at);
            await run('back from 2.35', '010,010', 2.35, true);
            await run('back after a state of another feature', '010,010', 2.35, true, true);
            // The layer `high` reads no state, and only the build that is held has its features.
            const added = colors();
            m.addLayer({id: 'high', type: 'fill', ...of, filter: ['>=', ['zoom'], 3], paint: {'fill-antialias': false, 'fill-color': '#ff0'}});
            for (let i = 0; i < 20; i++) m.addLayer({id: `slow${i}`, type: 'line', ...of, filter: ['==', ['id'], 3], layout: {'line-join': 'round'}, paint: {'line-width': 4, 'line-color': color('#f00')}});
            await added;
            let timer, on = false;
            const begun = past(3.1, () => { timer = setInterval(() => m.setFeatureState(feature(1), {on: on = !on}), 4); });
            m.easeTo({zoom: 3.3, duration: 700, easing: t => t});
            await begun;
            out.high = await new Promise(done => {
                const late = setTimeout(() => done('not shown in 10 s of changes'), 10000);
                m.on('render', () => { if (read() === '110,110') { clearTimeout(late); done('ok'); } });
            });
            clearInterval(timer);
            m.remove(); el.remove(); mod.removeProtocol(scheme);
            return out;
        }, [mode, kind]);
        check(`[${mode}] maplibre-compat: a feature state set during a zoom past the maxzoom of its ${kind} source stays (#5890)`, Object.values(r).every(x => x === 'ok'), JSON.stringify(r));
    }
    if (mode === 'main') check('[main] setFeatureState builds tiles again only when a layer of the source reads feature state', fs.unread === 0 && fs.read > 0, JSON.stringify({unread: fs.unread, read: fs.read, readMs: fs.readMs}));
    if (mode === 'main') check('[main] setFeatureState sends the tile workers only the state that changed', fs.sent.length > 0 && fs.sent[0] < 200, JSON.stringify(fs.sent));

    // A new filter of one fill layer builds that layer of each tile again, and not each layer of each tile of the source.
    // The picture is that of the new filter, and the filter of before gives the picture of before. A new filter of a
    // symbol layer still builds each tile in full, because the labels of a tile are placed together.
    const refilter = await page.evaluate(async () => {
        const m = window.map, wait = ms => new Promise(r => setTimeout(r, ms)), settled = () => Promise.race([new Promise(r => m.once('idle', () => r(true))), wait(10000).then(() => false)]);
        const pixels = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); g.drawImage(bmp, 0, 0); return g.getImageData(0, 0, bmp.width, bmp.height).data; };
        const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
        let done = settled();
        m.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
        await done; await wait(400);
        const before = await pixels(), was = m.getFilter('water') ?? null, places = m.getFilter('place-city');
        // (With the engine on the main thread, the requests to the tile workers leave the page: `state.layers` names the layers of a build of some layers.)
        const post = MessagePort.prototype.postMessage;
        let loads = [];
        MessagePort.prototype.postMessage = function (message, ...rest) { if (message?.type === 'load' && message.req?.source === 'omt') loads.push(message.req.state ? message.req.state.layers.join() : 'all'); return post.call(this, message, ...rest); };
        const out = {};
        done = settled(); m.setFilter('water', ['==', ['get', 'no-such-property'], 1]); out.idle = await done;
        out.filtered = loads; loads = [];
        const none = await pixels();
        done = settled(); m.setFilter('water', was); out.idle &&= await done;
        out.back = loads; loads = [];
        const again = await pixels();
        // (The picture with a filter that no feature passes is that of the map with the layer hidden.)
        done = settled(); m.setLayoutProperty('water', 'visibility', 'none'); await done;
        const hidden = await pixels();
        done = settled(); m.setLayoutProperty('water', 'visibility', 'visible'); await done;
        loads = [];
        done = settled(); m.setFilter('place-city', ['==', ['get', 'class'], 'city']); await done;
        out.symbol = loads;
        done = settled(); m.setFilter('place-city', places); await done;
        MessagePort.prototype.postMessage = post;
        return {...out, changed: differ(before, none), asHidden: differ(none, hidden), restored: differ(before, again)};
    });
    check(`[${mode}] setFilter on a fill layer draws the new filter, and the filter of before draws the picture of before`, refilter.idle && refilter.changed > 2000 && refilter.asHidden === 0 && refilter.restored === 0, JSON.stringify({idle: refilter.idle, changed: refilter.changed, asHidden: refilter.asHidden, restored: refilter.restored}));
    if (mode === 'main') check('[main] setFilter on a fill layer builds that layer of each tile again, and a symbol layer builds each tile in full',
        refilter.filtered.length > 0 && refilter.filtered.every(l => l === 'water') && refilter.back.length > 0 && refilter.back.every(l => l === 'water') && refilter.symbol.length > 0 && refilter.symbol.every(l => l === 'all'), JSON.stringify({filtered: refilter.filtered, back: refilter.back, symbol: refilter.symbol}));

    // Map events and interaction handlers, as plugins for MapLibre use them: a listener can take a drag for itself
    // with preventDefault(), and a handler can be turned off.
    await page.evaluate(() => {
        const m = window.map; m.jumpTo({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0});
        window.seen = {types: [], renders: 0, sourcedata: 0};
        for (const t of ['mousedown', 'mouseup', 'mousemove', 'dblclick', 'contextmenu', 'wheel', 'mouseover', 'mouseout']) m.on(t, e => { if (!window.seen.types.includes(t)) window.seen.types.push(t); if (t === 'mousedown' && window.block) e.preventDefault(); if (t === 'wheel' && window.blockWheel) e.preventDefault(); });
        m.on('render', () => window.seen.renders++);
        m.on('sourcedata', e => { if (e.isSourceLoaded) window.seen.sourcedata++; });
    });
    await settle(page);
    const centre = () => page.evaluate(() => { const c = window.map.getCenter(); return [c.lng, c.lat, window.map.getZoom()]; });
    const drag = async () => { await page.mouse.move(500, 350); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(500 + i * 10, 350, {steps: 1}); await page.mouse.up(); await page.waitForTimeout(600); await settle(page); };
    const c0 = await centre();
    await page.evaluate(() => { window.block = true; }); await drag();
    const cBlocked = await centre();
    await page.evaluate(() => { window.block = false; window.map.dragPan.disable(); }); await drag();
    const cOff = await centre();
    // (A slow test machine can take longer than the wait in `drag` to start the movement: wait until the pose has changed.)
    const changed = from => page.waitForFunction(f => { const c = window.map.getCenter(); return [c.lng, c.lat, window.map.getZoom()].join() !== f.join(); }, from, {timeout: 5000, polling: 50}).catch(() => {});
    await page.evaluate(() => { window.map.dragPan.enable(); }); await drag(); await changed(cOff); await settle(page);
    const cMoved = await centre();
    await page.evaluate(() => { window.blockWheel = true; }); await page.mouse.wheel(0, -400); await page.waitForTimeout(500); await settle(page);
    const zBlocked = (await centre())[2];
    await page.evaluate(() => { window.blockWheel = false; }); await page.mouse.wheel(0, -400); await changed(await centre()); await page.waitForTimeout(700); await settle(page);
    const zMoved = (await centre())[2];
    await page.mouse.dblclick(500, 350); await page.mouse.click(500, 350, {button: 'right'}); await page.mouse.move(2000, 2000); await page.waitForTimeout(600); await settle(page);
    // Box zoom: shift and drag zooms to the box.
    const zBox0 = (await centre())[2];
    await page.mouse.move(400, 250); await page.keyboard.down('Shift'); await page.mouse.down(); await page.mouse.move(500, 320, {steps: 3}); await page.mouse.move(600, 400, {steps: 3}); await page.mouse.up(); await page.keyboard.up('Shift');
    await page.waitForTimeout(700); await settle(page);
    const zBox = (await centre())[2];
    await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14}));
    await settle(page);
    const ev = await page.evaluate(async () => {
        const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), b = m.getBounds();
        return {...window.seen, lngLat: m.getCenter() instanceof mod.LngLat, bounds: b instanceof mod.LngLatBounds && b.getWest() < b.getEast() && b.contains(m.getCenter()), handler: m.scrollZoom.isEnabled() && m.boxZoom.isEnabled()};
    });
    check(`[${mode}] map events and handlers: preventDefault and dragPan.disable stop a drag, a wheel event can be prevented, render and sourcedata fire`,
        cBlocked[0] === c0[0] && cOff[0] === c0[0] && cMoved[0] !== c0[0] && zBlocked === cMoved[2] && zMoved > zBlocked
        && ['mousedown', 'mouseup', 'mousemove', 'dblclick', 'contextmenu', 'wheel', 'mouseout'].every(t => ev.types.includes(t)) && ev.renders > 5 && ev.sourcedata > 0 && ev.lngLat && ev.bounds && ev.handler && zBox > zBox0 + 1,
        JSON.stringify({c0, cBlocked, cOff, cMoved, zBlocked, zMoved, zBox0, zBox, ...ev}));

    // #5977: a box zoom keeps the bearing, and ends at the camera of MapLibre GL JS, also with a pitch.
    {
        const run = async (lib, view) => {
            await page.evaluate(async ([lib, mode, view]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:1000'}));
                const m = new mod.Map({container: el, renderer: mode, center: [-74, 40.7], zoom: 9, ...view, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                window.boxed = {m, el};
                await new Promise(r => m.once('load', r));
            }, [lib, mode, view]);
            await page.mouse.move(250, 200); await page.keyboard.down('Shift'); await page.mouse.down(); await page.mouse.move(600, 450, {steps: 3});
            await page.evaluate(() => { const b = window.boxed; b.m.once('moveend', () => b.moved = true); });
            await page.mouse.up(); await page.keyboard.up('Shift');
            await page.waitForFunction(() => window.boxed.moved && !window.boxed.m.isMoving(), null, {polling: 50, timeout: 30000}).catch(() => {});
            return page.evaluate(() => { const {m, el, moved} = window.boxed, c = m.getCenter(), out = [c.lng, c.lat, m.getZoom(), m.getBearing(), m.getPitch(), moved ? 1 : 0]; m.remove(); el.remove(); return out; });
        };
        const got = [];
        for (const view of [{}, {bearing: -76.8}, {bearing: 40, pitch: 45}]) got.push({view, ml: await run('ml', view), jr: await run('jr', view)});
        check(`[${mode}] compat: a box zoom keeps the bearing, and ends at the center and zoom of MapLibre GL JS, also with a pitch (#5977)`,
            got.every(({ml, jr}) => ml[5] === 1 && ml.every((v, i) => Math.abs(v - jr[i]) < 0.01)), JSON.stringify(got));
    }

    // #5408: `sourcedataloading` fires once for each source of a new style and for `addSource`, before the first `sourcedata`
    // of the source, and `addSource` fires no `styledataloading`, as in MapLibre GL JS (which also fires one for each tile).
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const src = () => ({type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}});
            const style = (...ids) => ({version: 8, sources: Object.fromEntries(ids.map(id => [id, src()])), layers: ids.map(id => ({id, type: 'circle', source: id}))});
            const m = new mod.Map({container: el, style: style('a', 'b'), ...lib === 'ml' ? {} : {renderer: mode}, center: [0, 0], zoom: 1}), out = {};
            let log = [];
            for (const t of ['sourcedataloading', 'styledataloading', 'sourcedata']) m.on(t, e => { if (!e.tile) log.push([t, e.sourceId, e.dataType, e.isSourceLoaded]); });
            const step = async (name, act, ids) => {
                log = [];
                act();
                const until = performance.now() + 10000;
                while (performance.now() < until && !(ids.every(id => log.some(l => l[0] === 'sourcedata' && l[1] === id)) && m.loaded())) await new Promise(r => setTimeout(r, 50));
                const loading = log.filter(l => l[0] === 'sourcedataloading');
                out[name] = {loading: loading.map(l => l.slice(1).join()).sort().join(' '), first: ids.every(id => { const i = log.findIndex(l => l[1] === id); return log[i]?.[0] === 'sourcedataloading' && log.some(l => l[0] === 'sourcedata' && l[1] === id); }), style: log.some(l => l[0] === 'styledataloading')};
            };
            await step('first', () => {}, ['a', 'b']);
            await step('addSource', () => { m.addSource('c', src()); }, ['c']);
            await step('setStyle', () => { m.setStyle(style('a', 'd'), {diff: false}); }, ['a', 'd']);
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const [ours, ml] = await Promise.all([run('ours'), run('ml')]);
        check(`[${mode}] compat: sourcedataloading fires once for addSource and for each source of a new style, before its sourcedata, as in MapLibre GL JS (#5408)`,
            ours.first.loading === 'a,source,false b,source,false' && ours.addSource.loading === 'c,source,false' && !ours.addSource.style && Object.values(ours).every(s => s.first) && ['first', 'addSource', 'setStyle'].every(k => ours[k].loading === ml[k].loading), JSON.stringify({ours, maplibre: ml}));
    }

    // dragRotate.disable() during a rotation ends it, as in MapLibre GL JS: enable() and the release turn nothing, and `idle` comes after the `moveend` (#5321).
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), {Map} = mod, wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
            const m = new Map({container: el, ...lib === 'ours' && {renderer: mode}, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}), log = [];
            await new Promise(r => m.once('idle', r));
            for (const t of ['rotatestart', 'rotateend', 'pitchend', 'moveend', 'idle']) m.on(t, () => { if (t !== 'idle' || log.at(-1) === 'moveend') log.push(t); });
            // (MapLibre GL JS reads mouse events, and this library pointer events.)
            const send = (type, x) => {
                const o = {bubbles: true, cancelable: true, view: window, button: type === 'move' ? -1 : 2, buttons: type === 'up' ? 0 : 2, clientX: x, clientY: 250};
                m.getCanvas().dispatchEvent(lib === 'ours' ? new PointerEvent('pointer' + type, {...o, pointerId: 54, pointerType: 'mouse'}) : new MouseEvent('mouse' + type, {...o, button: type === 'move' ? 0 : 2}));
            };
            const moves = async (from, to) => { for (let x = from; x <= to; x += 10) { send('move', x); await wait(16); } await wait(200); };
            send('down', 200); await moves(210, 250);
            // (50 px turn the map by 40 degrees. The report of the last move can come late from the worker, #6108.)
            for (let i = 0; i < 500 && Math.abs(m.getBearing() - 40) > 0.01; i++) await wait(20);
            const turned = m.getBearing();
            m.dragRotate.disable();
            await moves(260, 280);
            for (let i = 0; i < 100 && !log.includes('idle'); i++) await wait(20);
            const off = {still: m.getBearing() === turned, moving: m.isMoving(), log: log.splice(0).join()};
            m.dragRotate.enable();
            await moves(290, 320); send('up', 320); await wait(500);
            const on = {still: m.getBearing() === turned, log: log.splice(0).join()};
            send('down', 200); await moves(210, 250); send('up', 250);
            for (let i = 0; i < 100 && !log.includes('idle'); i++) await wait(20);
            const next = {turned: Math.abs(m.getBearing() - turned) > 10, log: log.join()};
            // (An animation that starts after disable() in the same drag reaches its end, also over the release. MapLibre GL JS stops it.)
            send('down', 200); await moves(210, 250); m.dragRotate.disable(); m.easeTo({center: [20, 0], duration: 600}); await wait(100); send('up', 250);
            await Promise.race([new Promise(r => m.once('moveend', r)), wait(3000)]);
            const eased = {lng: +m.getCenter().lng.toFixed(3)};
            m.remove(); el.remove();
            return {turned: Math.abs(turned) > 10, off, on, next, eased};
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml').catch(e => String(e));
        check(`[${mode}] compat: dragRotate.disable() during a rotation ends it, and enable() in the same drag does not turn the map again, as in MapLibre GL JS (#5321)`,
            ours.turned && ours.off.still && !ours.off.moving && ours.off.log === 'rotatestart,rotateend,moveend,idle' && ours.on.still && ours.on.log === '' && ours.next.turned && ours.next.log === 'rotatestart,rotateend,moveend,idle' && ours.eased.lng === 20 && JSON.stringify({...ours, eased: 0}) === JSON.stringify({...ml, eased: 0}), JSON.stringify({ours, maplibre: ml}));
    }

    // A map of its own for the two checks below, with a mouse of the browser and a finger of synthetic pointer events.
    await page.evaluate(async mode => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = Object.assign(document.createElement('div'), {id: 'map5395'});
        el.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99999';
        document.body.appendChild(el);
        const m = window.m5395 = new Map({container: el, renderer: mode, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
        window.s5395 = {log: [], prevent: false};
        for (const t of ['dragend', 'moveend', 'click', 'dblclick']) m.on(t, () => s5395.log.push(t));
        for (const t of ['mousedown', 'touchstart']) m.on(t, e => { if (s5395.prevent) e.preventDefault(); });
        await new Promise(r => m.once('load', r));
    }, mode);
    const hand5395 = {
        mouse: {to: x => page.mouse.move(x, 200), down: () => page.mouse.down(), up: () => page.mouse.up()},
        touch: Object.fromEntries([['to', 'pointermove'], ['down', 'pointerdown'], ['up', 'pointerup']].map(([k, type]) => [k, x => page.evaluate(([type, x]) => {
            window.x5395 = x ?? window.x5395;
            if (type === 'pointermove' && !window.d5395) return;
            window.d5395 = type !== 'pointerup';
            m5395.getCanvas().dispatchEvent(new PointerEvent(type, {bubbles: true, cancelable: true, isPrimary: true, pointerType: 'touch', pointerId: 53, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: window.x5395, clientY: 200}));
        }, [type, x])])),
    };
    const now5395 = () => page.evaluate(() => ({lng: +m5395.getCenter().lng.toFixed(3), moving: m5395.isMoving(), log: s5395.log.splice(0).join()}));
    // dragPan.disable() during a drag ends it, as in MapLibre GL JS: the map stays where it is, also at the release and after
    // enable() in the same drag (#5395).
    for (const kind of ['mouse', 'touch']) {
        const hand = hand5395[kind];
        await page.evaluate(() => { m5395.jumpTo({center: [0, 0], zoom: 3}); s5395.log.length = 0; });
        await hand.to(400); await hand.down();
        for (let i = 1; i <= 5; i++) { await hand.to(400 - i * 10); await page.waitForTimeout(16); }
        await page.evaluate(() => m5395.dragPan.disable());
        for (let i = 6; i <= 15; i++) await hand.to(400 - i * 10);
        await page.waitForFunction(() => s5395.log.includes('moveend'), null, {timeout: 5000}).catch(() => {});
        const off = await now5395();
        await page.evaluate(() => m5395.dragPan.enable());
        for (let i = 16; i <= 20; i++) await hand.to(400 - i * 10);
        await page.waitForTimeout(200);
        const on = await now5395();
        await hand.up(); await page.waitForTimeout(500);
        const end = await now5395();
        await hand.to(400); await hand.down();
        for (let i = 1; i <= 5; i++) { await hand.to(400 - i * 10); await page.waitForTimeout(16); }
        await page.waitForTimeout(300); await hand.up(); await page.waitForTimeout(500);
        const next = await now5395();
        check(`[${mode}] dragPan.disable() during a drag (${kind}) ends it: dragend and moveend fire, and enable() and the release move nothing (#5395)`,
            Math.abs(off.lng - 4.395) < 0.01 && off.log === 'dragend,moveend' && !off.moving && on.lng === off.lng && on.log === '' && end.lng === off.lng && end.log === '' && Math.abs(next.lng - 8.789) < 0.01 && next.log === 'dragend,moveend', JSON.stringify({off, on, end, next}));
    }
    // A tap and drag that zooms is no pan: dragPan.disable() during it does not end it, as in MapLibre GL JS (#5395).
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
            const m = new mod.Map({container: el, ...lib === 'ours' && {renderer: mode}, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}), log = [];
            await new Promise(r => m.once('idle', r));
            for (const t of ['movestart', 'zoomstart', 'zoomend', 'moveend']) m.on(t, () => log.push(t));
            // (MapLibre GL JS reads touch events, and this library pointer events. WebKit on a desktop has no constructor of Touch, so the touches are plain objects.)
            const send = (type, y) => {
                const o = {bubbles: true, cancelable: true}, at = {clientX: 200, clientY: y}, c = m.getCanvas();
                if (lib === 'ours') return c.dispatchEvent(new PointerEvent({start: 'pointerdown', move: 'pointermove', end: 'pointerup'}[type], {...o, ...at, pointerId: 55, pointerType: 'touch', isPrimary: true}));
                const touch = {identifier: 1, target: c, ...at}, on = type === 'end' ? [] : [touch];
                c.dispatchEvent(Object.assign(new Event('touch' + type, o), {touches: on, targetTouches: on, changedTouches: [touch]}));
            };
            const moves = async (from, to) => { for (let y = from; y <= to; y += 8) { send('move', y); await wait(16); } };
            send('start', 150); send('end', 150); await wait(50); send('start', 150);
            await moves(158, 182);
            // (The zoom changes in the frame after a move, which can be late on a busy machine.)
            for (let i = 0; i < 150 && !(m.getZoom() > 3); i++) await wait(20);
            const zoom = m.getZoom();
            m.dragPan.disable();
            await moves(190, 214); await wait(400);
            const on = m.getZoom() > zoom + 0.1;
            send('end', 214); await wait(600);
            const r = {started: zoom > 3, on, log: log.join(), moving: m.isMoving()};
            m.remove(); el.remove();
            return r;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml').catch(e => String(e));
        check(`[${mode}] compat: dragPan.disable() during a tap and drag: the zoom goes on, with one movestart and one moveend, as in MapLibre GL JS (#5395)`,
            ours.started && ours.on && !ours.moving && ours.log === 'movestart,zoomstart,zoomend,moveend' && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, maplibre: ml}));
    }
    // A listener that prevents the press stops the pan and not the click, as in MapLibre GL JS (#5396).
    const prevented = {};
    await page.evaluate(() => { m5395.jumpTo({center: [0, 0]}); s5395.prevent = true; s5395.log.length = 0; });
    for (const kind of ['mouse', 'touch']) {
        const hand = hand5395[kind];
        // (More than 500 ms between two taps: otherwise they are a double tap.)
        await hand.to(300); await hand.down(); await hand.up(); await page.waitForTimeout(700);
        prevented[kind] = (await now5395()).log;
        await hand.to(300); await hand.down(); await hand.to(302); await hand.up(); await page.waitForTimeout(700);
        prevented[kind + ' 2 px'] = (await now5395()).log;
        await hand.to(300); await hand.down(); for (let i = 1; i <= 8; i++) await hand.to(300 + i * 5); await hand.up(); await page.waitForTimeout(400);
        const far = await now5395();
        prevented[kind + ' 40 px'] = far.log + (far.lng === 0 ? '' : ' moved');
    }
    await page.mouse.dblclick(300, 200); await page.waitForTimeout(400);
    prevented.double = (await now5395()).log.split(',').filter(t => t !== 'moveend').join();
    // A double tap whose touches a listener prevents, both or one of them, gives a `dblclick` and zooms in, and a prevented press that moves
    // 40 px and comes back gives a click, as in MapLibre GL JS (#5479). (There a finger that moves away gives none.)
    const back5479 = {};
    for (const [name, first, second] of [['both', true, true], ['first', true, false], ['second', false, true]]) {
        await page.evaluate(() => { m5395.jumpTo({center: [0, 0], zoom: 3}); s5395.log.length = 0; });
        for (const prevent of [first, second]) {
            await page.evaluate(prevent => { s5395.prevent = prevent; }, prevent);
            await hand5395.touch.to(300); await hand5395.touch.down(); await hand5395.touch.up();
        }
        await page.waitForTimeout(800);
        const log = (await now5395()).log.split(',');
        back5479[name] = log.filter(t => t === 'dblclick').length + ' ' + await page.evaluate(() => m5395.getZoom().toFixed(2));
    }
    await page.evaluate(() => { s5395.prevent = true; m5395.jumpTo({center: [0, 0], zoom: 3}); s5395.log.length = 0; });
    for (const kind of ['mouse', 'touch']) {
        const hand = hand5395[kind];
        await hand.to(300); await hand.down(); await hand.to(340); await hand.to(300); await hand.up(); await page.waitForTimeout(700);
        back5479[kind] = (await now5395()).log;
    }
    check(`[${mode}] preventDefault() on touchstart keeps the dblclick and the zoom of a double tap, and on mousedown the click of a press that comes back (#5479)`,
        ['both', 'first', 'second'].every(k => back5479[k] === '1 4.00') && back5479.mouse === 'click' && back5479.touch === '', JSON.stringify(back5479));
    await page.evaluate(() => { m5395.remove(); document.getElementById('map5395').remove(); });
    check(`[${mode}] preventDefault() on mousedown or touchstart keeps the click of a click and a tap, two of a double click, and none after a drag (#5396)`,
        prevented.mouse === 'click' && prevented['mouse 2 px'] === 'click' && prevented['mouse 40 px'] === '' && prevented.touch === 'click' && prevented['touch 2 px'] === 'click' && prevented['touch 40 px'] === '' && prevented.double === 'click,click,dblclick', JSON.stringify(prevented));

    // #765: as in MapLibre, `data` fires with `dataType: 'source'` and `e.tile` for each tile that loads.
    const tileEvents = await page.evaluate(async () => {
        const m = window.map, got = new Set(), drawn = new Set(), odd = 'a/b|c';
        let bad = 0, oddTiles = 0;
        m.addSource(odd, {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-73.98, 40.75]}}});
        m.addLayer({id: 'odd-765', type: 'circle', source: odd});
        const onData = e => { if (e.dataType !== 'source' || !e.tile) return; if (e.sourceId === odd) oddTiles++; if (e.sourceId === 'omt') got.add(e.tile.tileID.canonical.key); if (e.tile.tileID.canonical.key !== `${e.tile.tileID.canonical.z}/${e.tile.tileID.canonical.x}/${e.tile.tileID.canonical.y}`) bad++; };
        const onFrame = e => { if (e.kind === 'frame') { drawn.clear(); for (const k of [e.key].flat()) if (k.startsWith('omt|')) drawn.add(k.split('|')[1]); } };
        m.on('data', onData); m.on('tile', onFrame); m._tileReport(true);
        m.jumpTo({center: [-73.98, 40.75], zoom: 15});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "data events with dataType source carry e.tile for each tile that"')), 30000); });
        m._tileReport(false); m.off('data', onData); m.off('tile', onFrame);
        m.removeLayer('odd-765'); m.removeSource(odd);
        return {oddTiles, got: got.size, drawn: [...drawn], missing: [...drawn].filter(k => !got.has(k)), bad};
    });
    check(`[${mode}] data events with dataType "source" carry e.tile for each tile that loads, also for a source id with "/" and "|"`, tileEvents.drawn.length > 0 && tileEvents.missing.length === 0 && tileEvents.bad === 0 && tileEvents.oddTiles > 0, JSON.stringify(tileEvents));
    // #4774: as in MapLibre GL JS, `load` fires once the tiles of the first view have loaded. The final `sourcedata` of each
    // source (no `tile`, `isSourceLoaded: true`) comes before it, and isSourceLoaded() is true in the `load` listener.
    const loadOrder = await page.evaluate(async renderer => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
        const style = await (await fetch('/style.json?delay=300')).json(), ids = Object.keys(style.sources);
        const m = new Map({container: el, renderer, center: [-74.0065, 40.7085], zoom: 14, fadeDuration: 0, attributionControl: false, style});
        const out = {ids, tiles: 0, final: [], atLoad: null};
        m.on('sourcedata', e => { if (out.atLoad) return; if (e.tile) out.tiles++; else if (e.isSourceLoaded) out.final.push(e.sourceId); });
        m.once('load', () => { out.atLoad = {tiles: m.areTilesLoaded(), sources: Object.fromEntries(ids.map(id => [id, m.isSourceLoaded(id)]))}; });
        for (let i = 0; i < 300 && !out.atLoad; i++) await new Promise(r => setTimeout(r, 100));
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] maplibre-compat: load fires after the tiles of the first view have loaded and after the final sourcedata of each source (#4774)`,
        !!loadOrder.atLoad && loadOrder.tiles > 0 && loadOrder.atLoad.tiles && loadOrder.ids.every(id => loadOrder.atLoad.sources[id] && loadOrder.final.includes(id)), JSON.stringify(loadOrder));

    // #7: `dblclick` reaches the listener after a query of the engine. preventDefault() there still stops the zoom, and
    // without it the map zooms. The array of queryRenderedFeatures is not an answer from before setData.
    const dbl = async prevent => {
        await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14})); await settle(page);
        await page.evaluate(prevent => { window.dbl = 0; window.map.once('dblclick', e => { window.dbl++; if (prevent) e.preventDefault(); }); }, prevent);
        await page.mouse.dblclick(500, 350); await page.waitForFunction(() => window.dbl > 0, null, {timeout: 5000}).catch(() => {}); await page.waitForTimeout(700); await settle(page);
        return (await centre())[2];
    };
    const zPrevented = await dbl(true), zDouble = await dbl(false);
    check(`[${mode}] dblclick: preventDefault() in a listener stops the zoom, and without it the map zooms in`, zPrevented === 14 && Math.abs(zDouble - 15) < 0.01, JSON.stringify({zPrevented, zDouble}));
    // (A synthetic touch pointer on the canvas, as in gestures.mjs.)
    await page.evaluate(() => {
        const c = window.map.getCanvas();
        window.touch = (type, id, x, y) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true}));
    });
    // A touch double-tap whose touches a listener takes (only then the compat entry sends a `dblclick` before the zoom, as MapLibre GL JS
    // does, #5504): preventDefault() in a `dblclick` listener stops its zoom too, and `defaultPrevented` reads true.
    // The two taps count as a double tap only when the second pointerdown comes less than 500 ms after the first pointerup. A page
    // that is slow (a loaded runner, `CPU_THROTTLE`) can delay the timer between them, and the taps are then two taps (#4716). The
    // gap is read in the page, apart from the result, and the double tap is made again, up to five times, when it was too long.
    const tap2 = async prevent => {
        let r;
        for (let attempt = 1; attempt <= 5; attempt++) {
            await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14})); await settle(page);
            const gap = await page.evaluate(async prevent => {
                window.dbl = 0; window.dblSeen = null;
                const take = e => e.preventDefault();
                window.map.on('touchstart', take);
                window.map.once('dblclick', e => { window.dbl++; if (prevent) e.preventDefault(); window.dblSeen = e.defaultPrevented; });
                let up = 0, gap = 0;
                for (let i = 0; i < 2; i++) {
                    const down = performance.now(); if (i) gap = down - up;
                    window.touch('pointerdown', 11, 500, 350); window.touch('pointerup', 11, 500, 350); up = performance.now();
                    await new Promise(r => setTimeout(r, 60));
                }
                window.map.off('touchstart', take);
                return Math.round(gap);
            }, prevent);
            await page.waitForFunction(() => window.dbl > 0, null, {timeout: gap < 250 ? 5000 : 500}).catch(() => {}); await page.waitForTimeout(700); await settle(page);
            r = {z: (await centre())[2], seen: await page.evaluate(() => window.dblSeen), gap, attempt};
            if (gap < 250) break;
        }
        return r;
    };
    const tPrevented = await tap2(true), tDouble = await tap2(false);
    check(`[${mode}] touch double-tap: preventDefault() in a dblclick listener stops the zoom and sets defaultPrevented`, tPrevented.z === 14 && tPrevented.seen === true && Math.abs(tDouble.z - 15) < 0.01 && tDouble.seen === false, JSON.stringify({tPrevented, tDouble}));
    await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14})); await settle(page);
    // #7: a touch tap with no hover before it: the listener reads the features of tiles at once, and the time from
    // pointerdown to `click` is printed.
    const tap = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), r = {}, x = c.clientWidth / 2 - 70, y = c.clientHeight / 2 + 50;
        m.once('click', e => { r.ms = Math.round(performance.now() - r.t0); r.found = [...m.queryRenderedFeatures(e.point)].filter(f => f.sourceLayer).length; });
        // Tiles of the tap must be loaded before the tap (#2487): wait for them, and for a frame, without a query that would
        // fill the answers that the tap is to get by itself.
        for (let i = 0; i < 100 && !(m.areTilesLoaded() && !m.isMoving()); i++) await new Promise(f => setTimeout(f, 100));
        await new Promise(f => requestAnimationFrame(() => f()));
        await new Promise(f => setTimeout(f, 500)); r.t0 = performance.now(); window.touch('pointerdown', 11, x, y); await new Promise(f => setTimeout(f, 80)); window.touch('pointerup', 11, x, y);
        await new Promise(f => setTimeout(f, 1000)); delete r.t0;
        // The tap lands on a pin, so the demo opens a popup there that would cover the clicks of the tests below.
        window.popup?.remove(); return r;
    });
    check(`[${mode}] a touch tap with no hover: a click listener reads the features of tiles at once`, tap.found > 0, JSON.stringify(tap));
    // #5059: a worker of WebKit that rested sometimes takes no message for one second. Here each question goes out 700 ms late.
    const lateTap = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), r = {}, kept = [MessagePort, Worker].map(C => [C, C.prototype.postMessage]);
        // (A place with a feature of a tile, next to the one that the map was asked about: its own answer is not there yet.)
        let x, y; for (x = 200; x < c.clientWidth - 200; x += 40) { y = 200 + x % 170; if ((await m.queryRenderedFeatures([x, y])).some(f => f.sourceLayer && f.geometry.type.endsWith('Polygon'))) break; } x += 2;
        for (const [C, post] of kept) C.prototype.postMessage = function (d, ...rest) { if (d?.type === 'query' || d?.type === 'queryRendered') setTimeout(() => post.call(this, d, ...rest), 700); else post.call(this, d, ...rest); };
        const clicked = new Promise(f => m.once('click', e => { r.ms = Math.round(performance.now() - t0); r.found = [...m.queryRenderedFeatures(e.point)].filter(f => f.sourceLayer).length; f(); })), t0 = performance.now();
        window.touch('pointerdown', 11, x, y); await new Promise(f => setTimeout(f, 80)); window.touch('pointerup', 11, x, y); await clicked;
        for (const [C, post] of kept) C.prototype.postMessage = post;
        await new Promise(f => setTimeout(f, 1000)); window.popup?.remove(); return r;
    });
    check(`[${mode}] a tap whose features come after 700 ms: the click waits for them (#5059)`, lateTap.ms > 600 && lateTap.found > 0, JSON.stringify(lateTap));
    // #5962: a press loads no tile, so the map stays loaded from that task on, also while the engine has not answered. (Until the next
    // `idle`, so that a late report cannot say otherwise.)
    await page.waitForFunction(() => window.map.areTilesLoaded() && !window.map.isMoving(), null, {timeout: 30000});
    const pressed = await page.evaluate(async () => {
        const m = window.map, is = () => m.areTilesLoaded() && m.loaded(), r = {before: is()};
        const idle = new Promise(f => { m.once('idle', () => f(true)); setTimeout(f, 20000, false); }), timer = setInterval(() => { r.later &&= is(); }, 5);
        r.later = true; window.touch('pointerdown', 11, 300, 300); r.press = is();
        r.idle = await idle; clearInterval(timer);
        window.touch('pointercancel', 11, 300, 300); return r;
    });
    check(`[${mode}] a press on a map at rest keeps areTilesLoaded() and loaded() true (#5962)`, pressed.before && pressed.press && pressed.later && pressed.idle, JSON.stringify(pressed));
    // (No question gets an answer until `release`. The first click asks about a new place, and the answer for the place of the second
    // one is there. A timer of 1 s that starts with the double click says whether its wait is the short one, also on a slow machine.)
    const lateOrder = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), r = {order: []}, w = c.clientWidth, h = c.clientHeight, held = [], kept = [MessagePort, Worker].map(C => [C, C.prototype.postMessage]);
        const send = (type, x, y) => c.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, {pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, buttons: type === 'pointerup' ? 0 : 1, bubbles: true}) : new MouseEvent(type, {clientX: x, clientY: y, bubbles: true, cancelable: true}));
        const click = (x, y) => { for (const type of ['pointerdown', 'pointerup', 'click']) send(type, x, y); };
        const next = (type, n = 1) => new Promise(f => { const on = () => { if (!--n) { m.off(type, on); f(true); } }; m.on(type, on); setTimeout(f, 20000, false); });
        const release = () => { for (const go of held.splice(0)) go(); };
        let done = next('click'); click(w * 0.7, h * 0.6); await done;
        for (const [C, post] of kept) C.prototype.postMessage = function (d, ...rest) { if (d?.type === 'query' || d?.type === 'queryRendered') held.push(() => post.call(this, d, ...rest)); else post.call(this, d, ...rest); };
        let over = false; const seen = e => { r.order.push(e.type + (e.point.x < w / 2 ? ' first' : ' second')); if (e.type === 'dblclick') r.short = !over; };
        m.on('click', seen); m.on('dblclick', seen);
        done = next('click', 2); click(w * 0.31, h * 0.37); click(w * 0.7, h * 0.6); setTimeout(release, 200); r.clicks = await done;
        done = next('zoomstart'); click(w * 0.33, h * 0.41); click(w * 0.33, h * 0.41); send('dblclick', w * 0.33, h * 0.41); setTimeout(() => over = true, 1000);
        r.zoom = await done; r.held = held.length > 0;
        m.off('click', seen); m.off('dblclick', seen);
        for (const [C, post] of kept) C.prototype.postMessage = post;
        release(); window.popup?.remove(); m.jumpTo({center: [-74.0065, 40.7085], zoom: 14}); return r;
    });
    await settle(page);
    check(`[${mode}] clicks whose features come late keep their order, and a double click zooms after the short wait (#5059)`,
        lateOrder.order.join() === 'click first,click second,click first,click first,dblclick first' && lateOrder.clicks && lateOrder.zoom && lateOrder.held && lateOrder.short, JSON.stringify(lateOrder));
    // #5770: a press waits for the features of a layer with a `mousedown` listener. The clicks, the double click and the drag that come in that
    // time wait too, and keep their order. (The layer has no feature, so the press waits for the answers, which come after 150 ms.)
    const latePress = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), r = {}, w = c.clientWidth, h = c.clientHeight, kept = [MessagePort, Worker].map(C => [C, C.prototype.postMessage]), wait = ms => new Promise(f => setTimeout(f, ms)), none = () => {}; let late = 150, held;
        const send = (type, x, y, buttons = 1) => c.dispatchEvent(type.startsWith('pointer') ? new PointerEvent(type, {pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0, buttons, bubbles: true}) : new MouseEvent(type, {clientX: x, clientY: y, bubbles: true, cancelable: true}));
        const click = (x, y) => { send('pointerdown', x, y); send('pointerup', x, y, 0); send('click', x, y); };
        m.addLayer({id: 'none5770', type: 'line', source: 'omt', 'source-layer': 'building', filter: ['==', 1, 2]}); await new Promise(f => m.once('idle', f));
        m.on('mousedown', 'none5770', none);
        for (const [C, post] of kept) C.prototype.postMessage = function (d, ...rest) { const go = () => post.call(this, d, ...rest); if (d?.type !== 'query' && d?.type !== 'queryRendered') go(); else if (held) held.push(go); else setTimeout(go, late); };
        let order = []; const seen = e => { order.push(e.type + (e.point ? e.point.x < w / 2 ? ' first' : ' second' : '')); };
        for (const t of ['click', 'dblclick', 'dragstart', 'dragend']) m.on(t, seen);
        const until = async (...types) => { for (let i = 0; i < 200 && !types.every(t => order.some(o => o.startsWith(t))); i++) await wait(50); await wait(300); const o = order.join(); order = []; return o; };
        click(w * 0.3, h * 0.35); click(w * 0.71, h * 0.61); await wait(1200); r.two = await until('click second');
        const from = m.getCenter().lng;
        click(w * 0.32, h * 0.39); send('pointerdown', w * 0.7, h * 0.59); for (let i = 1; i <= 5; i++) send('pointermove', w * 0.7 - i * 20, h * 0.59); send('pointerup', w * 0.7 - 100, h * 0.59, 0); r.drag = await until('dragend', 'click'); r.moved = m.getCenter().lng > from;
        click(w * 0.34, h * 0.43); click(w * 0.34, h * 0.43); send('dblclick', w * 0.34, h * 0.43); r.double = await until('dblclick');
        // (A click can wait longer than its release, and a move and a drag do not wait for it: so the move is compared with the release.)
        for (const t of ['mouseup', 'mousemove', 'contextmenu']) m.on(t, seen);
        click(w * 0.36, h * 0.47); send('contextmenu', w * 0.36, h * 0.47); send('pointermove', w * 0.72, h * 0.47, 0); r.after = await until('contextmenu');
        for (const t of ['mouseup', 'mousemove', 'contextmenu']) m.off(t, seen);
        // (The second press waits again when its turn comes, because no answer comes in time. The double click stays after it.)
        late = 600; click(w * 0.33, h * 0.36); click(w * 0.34, h * 0.36); send('dblclick', w * 0.34, h * 0.36); r.slow = await until('dblclick'); late = 150;
        // (A press on a feature of a layer, right after a click elsewhere whose press waits: its question goes out when it comes, and
        // not at its turn. The check holds the questions back until it has seen that, so it does not depend on how long an answer takes.)
        // (The double clicks before it zoomed the map. While its tiles load, a query reads the tiles that the map draws until then, and a
        // building that it finds there can be gone at the press. So the point is looked for on a map at rest.)
        const atRest = () => !m.isMoving() && m.areTilesLoaded();
        for (let i = 0; i < 300 && !atRest(); i++) await wait(100);
        r.rest = atRest();
        let layer, x, y; for (x = 200; x < w - 200 && !layer; x += 40) { y = 200 + x % 170; layer = (await m.queryRenderedFeatures([x, y])).find(f => f.sourceLayer && f.geometry.type.endsWith('Polygon'))?.layer.id; } x -= 40;
        // (Only the press at `x` counts: the click before it can be on the layer too.)
        const pressed = [], hear = e => { if (Math.abs(e.point.x - x) < 1) pressed.push(e.features.length > 0); e.preventDefault(); }; m.on('mousedown', layer, hear);
        held = []; click(w * 0.35, h * 0.31); await wait(50); const p0 = pressed.length, n = held.length; send('pointerdown', x, y); r.early = pressed.length === p0;
        // (The new question can go out a task after the press. Without the early question it goes out after the 300 ms of the click before
        // it. With the main renderer the messages are those of the engine to its tile workers, so the check counts them.)
        for (const sent = performance.now(); held.length === n && performance.now() - sent < 100;) await wait(5);
        r.early &&= n > 0 && held.length > n;
        const asked = held; held = undefined; for (const go of asked) go(); await wait(900); r.pressed = pressed.slice(p0); send('pointerup', x, y, 0); m.off('mousedown', layer, hear); await until('click second');
        // (The waits of ten presses do not add up: each waits for 300 ms from its own time, also when no answer comes in time.)
        let ten = 0; const count = () => { ten++; }; m.on('click', count);
        late = 600; for (let i = 0; i < 10; i++) click(w * (0.3 + i * 0.03), h * (0.3 + i * 0.03));
        const t0 = performance.now(), pan = new Promise(f => m.once('dragstart', () => f(Math.round(performance.now() - t0))));
        send('pointerdown', w * 0.7, h * 0.55); for (let i = 1; i <= 5; i++) send('pointermove', w * 0.7 - i * 20, h * 0.55);
        r.pan = await pan; send('pointerup', w * 0.7 - 100, h * 0.55, 0); await until('dragend');
        for (let i = 0; i < 100 && ten < 10; i++) await wait(50);
        await wait(300); r.ten = ten; m.off('click', count);
        for (const t of ['click', 'dblclick', 'dragstart', 'dragend']) m.off(t, seen);
        for (const [C, post] of kept) C.prototype.postMessage = post;
        m.off('mousedown', 'none5770', none); m.stop(); m.removeLayer('none5770'); window.popup?.remove(); m.jumpTo({center: [-74.0065, 40.7085], zoom: 14}); return r;
    });
    await settle(page);
    check(`[${mode}] clicks, a drag and a double click that come while a press waits for the features of a layer keep their order (#5770)`,
        latePress.two === 'click first,click second' && latePress.drag.replace(/click first,?|,click first$| second/g, '') === 'dragstart,dragend' && latePress.drag.includes('click first') && latePress.moved && latePress.double === 'click first,click first,dblclick first'
        && ['mouseup first,mousemove second', 'click first,contextmenu first'].every(o => latePress.after.split(',').filter(e => o.includes(e)).join() === o)
        && latePress.slow === 'click first,click first,dblclick first' && latePress.rest && latePress.early && latePress.pressed.join() === 'true' && latePress.pan < 1500 && latePress.ten === 10, JSON.stringify(latePress));
    // #5770: a `click` listener that moves the camera makes each press that waits ask again for the new view. The waits still do not add up:
    // an event that is older than its own wait does not wait again. (Twenty clicks, 60 ms apart, with answers that come after 600 ms.)
    const piled = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), w = c.clientWidth, h = c.clientHeight, kept = [MessagePort, Worker].map(C => [C, C.prototype.postMessage]), wait = ms => new Promise(f => setTimeout(f, ms)), none = () => {};
        const send = (type, x, y, buttons) => c.dispatchEvent(new PointerEvent(type, {pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons, bubbles: true}));
        m.addLayer({id: 'none5770', type: 'line', source: 'omt', 'source-layer': 'building', filter: ['==', 1, 2]}); await new Promise(f => m.once('idle', f));
        let n = 0; const came = [], took = [], up = () => { took.push(performance.now() - came[took.length]); }, ease = () => { m.easeTo({center: [-74.0065 + (++n % 2 ? .01 : -.01), 40.7085], duration: 4000}); };
        m.on('mousedown', 'none5770', none); m.on('mouseup', up); m.on('click', ease);
        for (const [C, post] of kept) C.prototype.postMessage = function (d, ...rest) { if (d?.type === 'query' || d?.type === 'queryRendered') setTimeout(() => post.call(this, d, ...rest), 600); else post.call(this, d, ...rest); };
        for (let i = 0; i < 20; i++) { const x = w * (0.3 + i * 0.02); came.push(performance.now()); send('pointerdown', x, h * 0.4, 1); send('pointerup', x, h * 0.4, 0); await wait(60); }
        for (let i = 0; i < 200 && took.length < 20; i++) await wait(50);
        m.off('click', ease); await wait(1500);
        for (const [C, post] of kept) C.prototype.postMessage = post;
        m.off('mouseup', up); m.off('mousedown', 'none5770', none); m.stop(); m.removeLayer('none5770'); window.popup?.remove(); m.jumpTo({center: [-74.0065, 40.7085], zoom: 14});
        return {releases: took.length, longest: Math.round(Math.max(...took))};
    });
    await settle(page);
    check(`[${mode}] the waits of presses do not add up when a click listener moves the camera (#5770)`, piled.releases === 20 && piled.longest < 1500, JSON.stringify(piled));
    // #5444: a listener that reads the features of a box around the click at once, as maplibre-gl-inspect does. The map learns the
    // box from the first click (whose array can be incomplete), and the later clicks, at other places, have all its features.
    const boxed = await page.evaluate(async () => {
        const m = window.map, c = m.getCanvas(), x = c.clientWidth / 2, y = c.clientHeight / 2, got = [];
        const read = async e => { const found = m.queryRenderedFeatures([[e.point.x - 5, e.point.y - 5], [e.point.x + 5, e.point.y + 5]]), i = got.push([[...found].filter(f => f.sourceLayer).length]) - 1; got[i].push((await found).filter(f => f.sourceLayer).length); };
        m.on('click', read);
        for (const [dx, dy] of [[-120, 60], [130.4, 80.7], [-60, -90]]) {
            for (let i = 0; i < 100 && !(m.areTilesLoaded() && !m.isMoving()); i++) await new Promise(f => setTimeout(f, 100));
            window.touch('pointerdown', 11, x + dx, y + dy); await new Promise(f => setTimeout(f, 80)); window.touch('pointerup', 11, x + dx, y + dy);
            await new Promise(f => setTimeout(f, 1000));
            window.popup?.remove();
        }
        m.off('click', read);
        return got;
    });
    check(`[${mode}] compat: a click listener reads the features of a box around the point at once, from the second click on (#5444)`,
        boxed.length === 3 && boxed.slice(1).every(([now, later]) => later > 0 && now === later), JSON.stringify(boxed));
    const stale = await page.evaluate(async () => {
        const m = window.map, idle = () => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: the array is not the answer from before"')), 30000); }), at = [-74.0065, 40.7085];
        m.jumpTo({center: at, zoom: 14});
        m.addSource('stale', {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at}}});
        m.addLayer({id: 'stale-dot', type: 'circle', source: 'stale', paint: {'circle-radius': 8}});
        await idle();
        const p = m.project(at), ask = () => m.queryRenderedFeatures(p, {layers: ['stale-dot']});
        const first = (await ask()).length, kept = ask().length;
        let wait = idle(); m.getSource('stale').setData({type: 'FeatureCollection', features: []});
        const before = ask().length; await wait;
        const array = ask().length, awaited = (await ask()).length;
        m.removeLayer('stale-dot'); m.removeSource('stale');
        return {first, kept, before, array, awaited};
    });
    check(`[${mode}] queryRenderedFeatures: the array is not the answer from before setData`, stale.first === 1 && stale.kept === 1 && stale.before === 0 && stale.array === 0 && stale.awaited === 0, JSON.stringify(stale));
    await settle(page);
    // #7: `click` and `contextmenu` reach a map listener within 300 ms of the pointer event (the bounded wait for the
    // features), not after a query of any length.
    // The library's wait is a timer of 300 ms that it starts in the handler of the pointer event. The page starts a timer of
    // 300 ms after it, when the same event reaches `window` (bubbling), so that the library's timer fires first in any
    // load: a loaded machine delays both timers and a single wait for the features is not counted as late (#2486). A
    // listener that runs after the page's timer has waited for longer than 300 ms.
    // (In WebKit the limit is that of the library, 1.1 s: a worker that rested for 2 s sometimes takes no message for one
    // second, and the click waits for its features (#5059).)
    const limit = browserName === 'webkit' ? 1100 : 300;
    await page.evaluate(limit => {
        window.late = {};
        for (const [dom, ev] of [['pointerup', 'click'], ['contextmenu', 'contextmenu']]) {
            window.addEventListener(dom, () => { setTimeout(() => { window.late[ev + 'Ref'] = performance.now(); }, limit); }, {once: true});
            window.map.once(ev, () => { window.late[ev] = performance.now(); });
        }
    }, limit);
    await page.mouse.click(500, 350); await page.mouse.click(500, 350, {button: 'right'});
    await page.waitForFunction(() => ['click', 'contextmenu'].every(ev => window.late[ev + 'Ref'] > 0), null, {timeout: 10000}).catch(() => {});
    const lateness = await page.evaluate(() => { const l = window.late; return {click: l.click, clickRef: l.clickRef, contextmenu: l.contextmenu, contextmenuRef: l.contextmenuRef}; });
    check(`[${mode}] click and contextmenu: a map listener runs within ${limit} ms of the pointer event`,
        ['click', 'contextmenu'].every(ev => lateness[ev] !== undefined && lateness[ev + 'Ref'] > 0 && lateness[ev] <= lateness[ev + 'Ref']), JSON.stringify(lateness));
    await settle(page);
    // The same check with every tile answered 2 s late: `click` must not wait for the tiles (#718). A second check: a `click`
    // listener that calls `remove()` and then sends a second click inside the listener gives one click, no error of the page and
    // no `error` event. Both run on a map of their own, because the second removes its map.
    const slowPng = Buffer.from((await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), {width: 8, height: 8}), g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 8, 8); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
    // The route stays for the life of the page and answers at once after the checks, because `page.unroute` lets the requests that
    // are in flight or sent later (a removed map's tiles) reach the server, which answers 404 and gives a page error in WebKit (#3916).
    let slow718 = true;
    await page.route('**/slow-718/**', async r => { if (slow718) await new Promise(t => setTimeout(t, 2000)); await r.fulfill({status: 200, contentType: 'image/png', body: slowPng}).catch(() => {}); });
    // (A vector source too: a question about its tiles waits for them, and a raster source has no question, #5059.)
    await page.route('**/slow-718v/**', async r => { if (slow718) await new Promise(t => setTimeout(t, 2000)); await r.fulfill({status: 200, contentType: 'application/x-protobuf', body: ''}).catch(() => {}); });
    const make = () => page.evaluate(async renderer => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = Object.assign(document.createElement('div'), {id: 'map718'});
        el.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999';
        document.body.appendChild(el);
        window.m718 = new Map({container: el, renderer, center: [0, 0], zoom: 2, fadeDuration: 0, attributionControl: false, style: {version: 8,
            sources: {r: {type: 'raster', tiles: [location.origin + '/slow-718/{z}/{x}/{y}.png'], tileSize: 256}, v: {type: 'vector', tiles: [location.origin + '/slow-718v/{z}/{x}/{y}.pbf'], maxzoom: 14}}, layers: [{id: 'r', type: 'raster', source: 'r'}, {id: 'v', type: 'line', source: 'v', 'source-layer': 'v'}]}});
        await new Promise(r => m718.once('style.load', r));
        window.s718 = {errors: [], click: undefined, ref: undefined, clicks: 0};
        window.addEventListener('error', e => window.s718.errors.push(e.message));
        window.addEventListener('unhandledrejection', e => window.s718.errors.push(String(e.reason)));
        m718.on('error', e => window.s718.errors.push('error event: ' + e.error?.message));
    }, mode);
    await make();
    await page.evaluate(() => {
        window.addEventListener('pointerup', () => { setTimeout(() => { window.s718.ref = performance.now(); }, 300); }, {once: true});
        m718.once('click', () => { window.s718.click = performance.now(); });
    });
    await page.mouse.click(200, 150);
    await page.waitForFunction(() => window.s718.ref > 0, null, {timeout: 10000}).catch(() => {});
    const slow = await page.evaluate(() => ({click: s718.click, ref: s718.ref, loaded: m718.areTilesLoaded()}));
    check(`[${mode}] click with every tile 2 s late: a map listener runs within 300 ms of the pointer event, before the tiles are loaded (#718)`,
        slow.click !== undefined && slow.ref > 0 && slow.click <= slow.ref && slow.loaded === false, JSON.stringify(slow));
    await page.evaluate(() => { m718.remove(); document.getElementById('map718').remove(); });
    await make();
    await page.evaluate(() => {
        m718.on('click', () => {
            s718.clicks++;
            if (s718.clicks === 1) { m718.remove(); document.getElementById('map718').dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, clientX: 200, clientY: 150})); document.getElementById('map718').dispatchEvent(new PointerEvent('pointerup', {bubbles: true, clientX: 200, clientY: 150})); }
        });
    });
    await page.mouse.click(200, 150);
    await page.waitForTimeout(800);
    const removed = await page.evaluate(() => ({clicks: s718.clicks, errors: s718.errors}));
    check(`[${mode}] click: a listener that calls remove() and sends a second click gives one click and no error (#718)`,
        removed.clicks === 1 && removed.errors.length === 0, JSON.stringify(removed));
    await page.evaluate(() => document.getElementById('map718')?.remove());
    slow718 = false;
    await settle(page);
    // A click while a worker map falls back to the main thread (E798) reaches the map: its input listens again on the new canvas
    // at once, and does not wait for the engine chunk (#4705). A worker that cannot get WebGL also gets no error from the commands that
    // the page sent before it fell back. The page sends a click each few milliseconds from the start of the map and counts the answers.
    if (mode === 'worker' && !workerCan) {
        await page.evaluate(async () => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = Object.assign(document.createElement('div'), {id: 'map4705'});
            el.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999';
            document.body.appendChild(el);
            window.s4705 = {clicks: 0, errors: []};
            window.addEventListener('error', e => window.s4705.errors.push(e.message));
            window.m4705 = new Map({container: el, renderer: 'worker', fadeDuration: 0, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            m4705.on('click', () => s4705.clicks++);
        });
        // (The clicks before the first one that the map hears come before its input starts, which is not what this checks.)
        let sent = 0;
        for (let i = 0; i < 150; i++) { const first = await page.evaluate(() => s4705.clicks > 0); await page.mouse.click(200, 150); if (first) sent++; await page.waitForTimeout(2); }
        await page.waitForTimeout(500);
        const fell = await page.evaluate(() => ({...s4705, renderer: m4705.renderer}));
        check(`[${mode}] click: a click while the map falls back to the main thread reaches the map, and the page gets no error (#4705)`,
            fell.renderer === 'main' && fell.clicks - 1 === sent && fell.errors.length === 0, JSON.stringify({sent, ...fell}));
        await page.evaluate(() => { m4705.remove(); document.getElementById('map4705').remove(); });
    }
    // A page that changes a value without a transition in each animation frame gets each of these frames drawn. The main renderer
    // drew every second one, because the callback of the page ran before the one of the engine (#4173). A page that changes the size of
    // the container in each animation frame, which draws at once, gets one drawn frame in each, and not a second one of the engine
    // (`sizes`: the drawn frames of loops of 24 steps, begun in different places of an animation frame).
    const drawn = await page.evaluate(async renderer => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99999'}));
        const data = {type: 'Feature', id: 1, properties: {}, geometry: {type: 'LineString', coordinates: [[-10, 0], [10, 5]]}};
        const map = new Map({container: el, renderer, center: [0, 0], zoom: 3, fadeDuration: 0, attributionControl: false, style: {version: 8, sources: {a: {type: 'geojson', data}}, layers: [{id: 'l', type: 'line', source: 'a', paint: {'line-width': 5, 'line-width-transition': {duration: 0}}}]}});
        await new Promise(r => map.once('idle', r));
        const out = {};
        for (const [name, set] of Object.entries({paint: i => map.setPaintProperty('l', 'line-width', 5 + i % 9), state: i => map.setFeatureState({source: 'a', id: 1}, {n: i})})) {
            let frames = 0;
            const count = () => frames++;
            map.on('render', count);
            await new Promise(done => { let i = 0; const tick = () => { if (i === 60) return done(); set(i++); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
            map.off('render', count);
            out[name] = frames;
            await new Promise(r => setTimeout(r, 300));
        }
        out.sizes = [];
        out.idles = [];
        const frame = () => new Promise(r => requestAnimationFrame(r));
        for (const begin of [async () => {}, async () => map.triggerRepaint(), async () => { await frame(); map.triggerRepaint(); }, async () => { map.triggerRepaint(); await new Promise(r => map.once('render', r)); }]) {
            let frames = 0;
            const count = () => frames++;
            map.on('render', count);
            await new Promise(r => setTimeout(r, 200));
            await begin();
            frames = 0;
            await new Promise(done => { let i = 0; const tick = () => { if (i === 24) return done(); el.style.width = `${300 + i++}px`; map.resize(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
            map.off('render', count);
            out.sizes.push(frames);
            // (The last change of the size still ends with `idle`.)
            out.idles.push(await Promise.race([new Promise(r => { el.style.width = '290px'; map.resize(); map.once('idle', () => r(true)); }), new Promise(r => setTimeout(() => r(false), 3000))]));
        }
        await new Promise(r => setTimeout(r, 300));
        // (At rest the map draws nothing. A new listener of `render` draws one frame.)
        let rest = 0;
        map.on('render', () => rest++);
        await new Promise(r => setTimeout(r, 300));
        rest = 0;
        await new Promise(r => setTimeout(r, 300));
        map.remove(); el.remove();
        return {...out, rest};
    }, mode);
    // (A frame of the worker can reach a busy page late, so the worker has no number here.)
    check(`[${mode}] a paint value without a transition and a feature state that change in each animation frame are drawn in each frame, and the map rests afterwards (#4173)`,
        (mode !== 'main' || drawn.paint >= 54 && drawn.state >= 54) && drawn.sizes.every(n => n <= 32) && drawn.idles.every(Boolean) && drawn.rest === 0, JSON.stringify(drawn));

    // #6095: as in MapLibre GL JS, `loaded()` is true in the last `render` after a change, before `idle`: a page that waits for it in a `render` listener goes on. The listener removes itself in that event.
    const seen = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), frame = () => new Promise(r => requestAnimationFrame(r));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
        const canvas = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), scheme = 'late' + renderer;
        canvas.getContext('2d').fillRect(0, 0, 256, 256);
        const png = await (await new Promise(r => canvas.toBlob(r))).arrayBuffer();
        let delay = 0, missing = 0;
        // (Only the tiles of the view count. The map also asks for a tile of zoom 2, one frame later, that stands in for others, and `loaded()` does not wait for it.)
        mod.addProtocol(scheme, async ({url}) => { const view = url.includes('://5/') ? 1 : 0; missing += view; await new Promise(r => setTimeout(r, delay)); missing -= view; return {data: png.slice(0)}; });
        const raster = {type: 'raster', tiles: [scheme + '://{z}/{x}/{y}'], tileSize: 256};
        const map = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, fadeDuration: 0, style: {version: 8, sources: {line: {type: 'geojson', data: {type: 'LineString', coordinates: [[9, 44], [11, 46]]}}, tiles: raster}, layers: [{id: 'tiles', type: 'raster', source: 'tiles'}, {id: 'line', type: 'line', source: 'line'}]}});
        await new Promise(r => map.once('idle', r));
        // (What came first: a `render` with loaded() = true, or `idle`. Then whether `idle` still comes.)
        const first = async act => {
            let idle = false, off;
            const rest = new Promise(r => map.once('idle', () => { idle = true; r(true); }));
            const got = new Promise(r => { map.on('render', off = () => { if (map.loaded()) { map.off('render', off); r({idle, missing}); } }); });
            const late = ms => new Promise(r => setTimeout(r, ms, null));
            act();
            const r = await Promise.race([got, rest.then(() => late(300))]), rested = await Promise.race([rest, late(5000)]);
            map.off('render', off);
            return !r ? 'no render' : r.idle ? 'after idle' : r.missing ? r.missing + ' tiles missing' : rested ? 'ok' : 'no idle';
        };
        const out = {};
        for (let i = 1; i < 4; i++) for (const [name, act] of Object.entries({
            repaint: () => map.triggerRepaint(),
            resize: () => { el.style.width = 300 + i + 'px'; map.resize(); },
            paint: () => map.setPaintProperty('line', 'line-width', i + 1),
            data: () => map.getSource('line').setData({type: 'LineString', coordinates: [[9, 44], [11, 46 + i / 10]]}),
            paintAndData: () => { map.setPaintProperty('line', 'line-width', i + 2); map.getSource('line').setData({type: 'LineString', coordinates: [[9, 44], [11, 45 + i / 10]]}); },
            ease: () => map.easeTo({center: [10 + i / 10, 45], duration: 50}),
            jump: () => map.jumpTo({center: [10 + i * 30, 45]}),
            lateTiles: () => { delay = 300; map.addSource('late' + i, raster); map.addLayer({id: 'late' + i, type: 'raster', source: 'late' + i}); }
        })) { const r = await first(act); delay = 0; if (r !== 'ok') (out[name] ??= []).push(r); }
        let renders = 0, loaded = 0;
        map.on('render', () => { renders++; if (map.loaded()) loaded++; });
        for (let i = 0; i < 60; i++) { map.triggerRepaint(); await frame(); }
        map.remove(); el.remove(); mod.removeProtocol(scheme);
        return {wrong: out, renders, loaded};
    }, mode);
    check(`[${mode}] maplibre-compat: loaded() is true in a render event before idle after a repaint, a resize, a paint value, new data, an ease and a jump, and not while a tile is missing (#6095)`, !Object.keys(seen.wrong).length, JSON.stringify(seen));
    check(`[${mode}] maplibre-compat: loaded() stays true while the page calls triggerRepaint() in each frame (#6095)`, seen.renders > 5 && seen.loaded >= 0.9 * seen.renders, JSON.stringify(seen));

    // #6095: the picture of the first `render` with `loaded()` true is the one at rest. Each case changes the map, reads the canvas in that event and again when the map
    // rests, and counts the pixels that differ. `toBlob()` is compared in the same way. The custom layers come last:
    // they move a map of the worker to the main renderer. (A canvas source: see lines-patterns.mjs, as its code must not load before the check of the video there.)
    const early = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), W = 300, H = 220, wait = ms => new Promise(r => setTimeout(r, ms));
        const plain = (color, size) => { const c = Object.assign(document.createElement('canvas'), {width: size, height: size}), g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, size, size); return c; };
        const g = Object.assign(document.createElement('canvas'), {width: W, height: H}).getContext('2d', {willReadFrequently: true}), out = {};
        let map, el;
        const read = () => { g.clearRect(0, 0, W, H); g.drawImage(map.getCanvas(), 0, 0, W, H); return new Uint8ClampedArray(g.getImageData(0, 0, W, H).data); };
        const rest = () => Promise.race([new Promise(r => map.once('idle', r)), wait(8000)]);
        const open = async (sources, layers) => {
            el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:60`}));
            map = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
            map.once('style.load', () => map.addImage('dot', plain('#c00', 24).getContext('2d').getImageData(0, 0, 24, 24)));
            await rest(); await wait(300);
        };
        const one = async (name, act) => {
            let listen;
            const first = new Promise(r => { map.on('render', listen = () => { if (map.loaded()) { map.off('render', listen); r(read()); } }); });
            act();
            const seen = await Promise.race([first, wait(8000)]);
            await wait(200);
            const rested = rest();
            map.triggerRepaint(); await rested; await wait(300);
            const end = await new Promise(r => { map.once('render', () => r(read())); map.triggerRepaint(); });
            let n = 0;
            if (seen) for (let i = 0; i < end.length; i += 4) if ([0, 1, 2].some(k => Math.abs(end[i + k] - seen[i + k]) > 24)) n++;
            out[name] = seen ? n : 'no render';
        };
        const scheme = 'tilejson' + renderer, tile = plain('#0a0', 256).toDataURL();
        mod.addProtocol(scheme, async () => { await wait(300); return {data: {tilejson: '3.0.0', tiles: [tile]}}; });
        const points = lng => Array.from({length: 8}, (_, i) => ({type: 'Feature', properties: {i: i % 2}, geometry: {type: 'Point', coordinates: [lng - 6 + i % 4 * 4, 42 + (i >> 2) * 4]}}));
        const box = (id, x) => ({id, type: 'custom', render(gl) { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, 20, 80, 80); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); }});
        await open({land: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-60, 0], [60, 0], [60, 70], [-60, 70], [-60, 0]]]}}, dots: {type: 'geojson', data: {type: 'FeatureCollection', features: [...points(10), ...points(60)]}}},
            [{id: 'land', type: 'fill', source: 'land', paint: {'fill-color': '#ccf'}}, {id: 'dots', type: 'symbol', source: 'dots', layout: {'icon-image': 'dot', 'text-field': '国', 'text-size': 24, 'text-offset': [0, 1.5]}}]);
        // (After a plain jump `loaded()` is true once the jump is drawn, also while labels fade, as in MapLibre GL JS.)
        map.jumpTo({zoom: 1}); await rest(); await wait(300);
        await one('globe', () => map.setProjection({type: 'globe'}));
        await one('mercator', () => map.setProjection({type: 'mercator'}));
        await one('labels that fade in', () => map.jumpTo({zoom: 4}));
        await one('fitBounds', () => map.fitBounds([[50, 38], [70, 52]], {duration: 0}));
        map.jumpTo({center: [10, 45], zoom: 2, pitch: 50}); await rest(); await wait(300);
        await one('filter', () => map.setFilter('dots', ['==', 'i', 1]));
        map.jumpTo({zoom: 4, pitch: 0}); await rest(); await wait(300);
        // (The canvas of the page takes the new size when the frame of the worker arrives.)
        await one('a new width', () => { el.style.width = '220px'; map.resize(); });
        await one('the width of before', () => { el.style.width = `${W}px`; });
        // `toBlob()` waits for the map at rest, and not for `loaded()`: a color still changes, or the camera still moves.
        const image = async () => { const b = await createImageBitmap(await map.toBlob()); g.clearRect(0, 0, W, H); g.drawImage(b, 0, 0, W, H); return new Uint8ClampedArray(g.getImageData(0, 0, W, H).data); };
        const taken = async (name, act) => {
            const idle = () => {}; map.on('render', idle); // (a listener makes the engine report each frame)
            await act();
            const got = await image(); await wait(700);
            const end = await image(); map.off('render', idle);
            let n = 0;
            for (let i = 0; i < end.length; i += 4) if ([0, 1, 2].some(k => Math.abs(end[i + k] - got[i + k]) > 24)) n++;
            out[name] = n;
        };
        await taken('toBlob() during a transition', async () => { map.setPaintProperty('land', 'fill-color', '#f00'); await wait(100); });
        await taken('toBlob() during an ease', async () => {
            const seen = new Promise(r => { const f = () => { if (map.loaded()) { map.off('render', f); r(); } }; map.on('render', f); });
            map.easeTo({zoom: 2.5, duration: 600}); await seen;
        });
        map.jumpTo({zoom: 4}); await rest(); await wait(300);
        await one('TileJSON', () => { map.addSource('late', {type: 'raster', url: scheme + '://a', tileSize: 256}); map.addLayer({id: 'late', type: 'raster', source: 'late', paint: {'raster-opacity': 0.5}}, 'dots'); });
        await one('custom layer', () => map.addLayer(box('one', 20)));
        await one('second custom layer', () => map.addLayer(box('two', 180)));
        map.remove(); el.remove(); mod.removeProtocol(scheme);
        return out;
    }, mode);
    check(`[${mode}] maplibre-compat: the first render with loaded() true has the picture of the map at rest, after the globe, labels that fade, a filter, a new size, a TileJSON and a custom layer, and toBlob() has it too (#6095)`, Object.values(early).every(n => n < 60), JSON.stringify(early));
    // #6155: with a worker, a frame from before a jump can reach the page after the jump. `loaded()` was true in its `render`, and the canvas had the old picture. (The listener makes
    // the engine draw such a frame.) The labels can still fade in the first picture of the jump, so it must only be nearer to the picture at rest than to the old one.
    if (mode === 'worker') {
        const jumps = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), W = 300, H = 220, wait = ms => new Promise(r => setTimeout(r, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:60`}));
            const g = Object.assign(document.createElement('canvas'), {width: W, height: H}).getContext('2d', {willReadFrequently: true}), out = [];
            const points = lng => Array.from({length: 8}, (_, i) => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng - 6 + i % 4 * 4, 42 + (i >> 2) * 4]}}));
            const map = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, attributionControl: false, style: {version: 8, sources: {
                land: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-60, 0], [60, 0], [60, 70], [-60, 70], [-60, 0]]]}},
                dots: {type: 'geojson', data: {type: 'FeatureCollection', features: [...points(10), ...points(60)]}},
            }, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'land', type: 'fill', source: 'land', paint: {'fill-color': '#ccf'}}, {id: 'dots', type: 'symbol', source: 'dots', layout: {'icon-image': 'dot'}}]}});
            map.once('style.load', () => map.addImage('dot', {width: 24, height: 24, data: new Uint8Array(24 * 24 * 4).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)}));
            const rest = () => Promise.race([new Promise(r => map.once('idle', r)), wait(8000)]);
            const read = () => { g.clearRect(0, 0, W, H); g.drawImage(map.getCanvas(), 0, 0, W, H); return new Uint8ClampedArray(g.getImageData(0, 0, W, H).data); };
            const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(k => Math.abs(a[i + k] - b[i + k]) > 24)) n++; return n; };
            await rest();
            for (let i = 0; i < 10; i++) {
                map.jumpTo({center: [10, 45], zoom: 2, pitch: 50}); await rest();
                map.jumpTo({zoom: 4, pitch: 0}); await rest(); await wait(300);
                const old = read();
                const first = new Promise(r => { const listen = () => { if (map.loaded()) { map.off('render', listen); r(read()); } }; map.on('render', listen); });
                map.fitBounds([[50, 38], [70, 52]], {duration: 0});
                const seen = await Promise.race([first, wait(8000)]);
                await wait(500);
                const end = read();
                out.push(seen ? [apart(seen, end), apart(seen, old), apart(old, end)] : 'no render');
            }
            map.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] maplibre-compat: the first render with loaded() true after a jump that needs no new tile has the picture of the jump, 10 times (#6155)`, jumps.every(([end, old, all]) => all > 1000 && end < old), JSON.stringify(jumps));
    }
}
