// The checks of the globe, Equal Earth and addProjection: drawing, queries, drags and pinches. test/interact.mjs
// runs them in each renderer, on the page of the demo (see docs/development.md).
import {browser, origin, check} from './setup.mjs';
import {browserName} from '../launch.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';

export default async function globe({page, mode, workerCan}) {
    // #4104: in the main API, a marker of overlay() on the far side of the globe takes `occludedOpacity` (default 0.2, here
    // 0.5 and then 0.3 after update()), and one on the near side keeps its full opacity.
    {
        const r = await page.evaluate(async renderer => {
            const {createMap} = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:50'}));
            const map = createMap(el, {renderer, attribution: false, projection: {type: 'globe'}, initialView: {center: [10, 30], zoom: 1.5},
                style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ddd'}}]}});
            try {
                // (The code of the globe loads on demand: wait until the far marker is covered, for up to 10 s.)
                const [far, near, plain] = [0, 1, 2].map(() => Object.assign(document.createElement('div'), {style: 'width:20px;height:20px;background:red'}));
                const o = map.overlay(far, {lngLat: [-140, 0], occludedOpacity: 0.5}); map.overlay(near, {lngLat: [10, 30], occludedOpacity: 0.5}); map.overlay(plain, {lngLat: [-140, 0]});
                const opacity = e => getComputedStyle(e).opacity;
                for (let t = 0; t < 100 && opacity(far) !== '0.5'; t++) await new Promise(r => setTimeout(r, 100));
                const first = [opacity(far), opacity(near), opacity(plain)];
                o.update({lngLat: [-140, 0], occludedOpacity: 0.3});
                return [...first, opacity(far)];
            } finally { map.destroy(); el.remove(); }
        }, mode);
        check(`[${mode}] the globe: a marker of overlay() on the far side takes occludedOpacity (default 0.2), and one on the near side is whole (#4104)`,
            JSON.stringify(r) === '["0.5","1","0.2","0.3"]', JSON.stringify(r));
    }
    // #5895: on the globe, cameraForBounds gives the camera of MapLibre GL JS for a box of any width, with bearing, padding, offset and
    // maxZoom, also of a pitched map with a padding of its own and in the zooms that mix the globe with Mercator, and fitBounds ends there.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const style = {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}, out = {};
            for (const lib of ['ml', 'mj']) {
                const L = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), o = out[lib] = [];
                if (lib === 'ml') L.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                for (const [width, height] of [[400, 400], [800, 600]]) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${width}px;height:${height}px`}));
                    const m = new L.Map({container: el, renderer: 'main', style, center: [-74, 40.7], zoom: 2, fadeDuration: 0, attributionControl: false});
                    await new Promise(res => m.once('load', res));
                    const cam = c => o.push([((c.center.lng + 540) % 360) - 180, c.center.lat, c.zoom, c.bearing]);
                    const boxes = [1, 20, 67, 120, 240, 340].map(w => [[-w / 2, 10], [w / 2, 50]]), rest = [{bearing: 60}, {padding: {top: 20, right: 60, bottom: 100, left: 10}}, {offset: [40, -30], bearing: -135}, {maxZoom: 1}];
                    for (const box of boxes) for (const options of [{}, ...rest]) cam(m.cameraForBounds(box, options));
                    cam(m.cameraForBounds([[170, -40], [-160, 10]]));
                    m.fitBounds(boxes[5], {duration: 0}); cam({center: m.getCenter(), zoom: m.getZoom(), bearing: m.getBearing()});
                    m.jumpTo({center: [10, 40], zoom: 11.5, pitch: 50, bearing: 30, padding: {top: 0, right: 100, bottom: 0, left: 20}});
                    for (const box of boxes) cam(m.cameraForBounds(box, {padding: 10}));
                    m.remove(); el.remove();
                }
            }
            return out;
        }).catch(e => ({error: String(e)}));
        const off = r.error ? [r.error] : r.ml.flatMap((a, i) => a.every((v, k) => Math.abs(v - r.mj[i][k]) < 1e-3) ? [] : [[i, a, r.mj[i]]]);
        check(`[${mode}] the globe: cameraForBounds and fitBounds give the camera of MapLibre GL JS for boxes 1 to 340 degrees wide (#5895)`, !off.length && r.ml.length === 76, JSON.stringify([off.length, r.ml?.length, off.slice(0, 5)]));
    }
    // #5204: a layer without `minzoom` or `maxzoom` is drawn, queried and attributed at every zoom, as in MapLibre GL JS
    // 6.23. A `minzoom` of 0 is no limit there either, and a `maxzoom` of 24 still hides the layer above it.
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:50'}));
            const fill = (d, limits) => ({version: 8, projection: {type: 'globe'}, sources: {a: {type: 'geojson', attribution: 'A', data: {type: 'Polygon', coordinates: [[[-d, -d], [d, -d], [d, d], [-d, d], [-d, -d]]]}}},
                layers: [{id: 'f', type: 'fill', source: 'a', paint: {'fill-color': '#f00'}, ...limits}]});
            const out = [];
            for (const [zoom, d, limits] of [[-3, 60, {}], [-3, 60, {minzoom: 0}], [-3, 60, {minzoom: 1}], [24.5, 0.01, {}], [24.5, 0.01, {maxzoom: 24}]]) {
                const map = new mod.Map({container: el, style: fill(d, limits), center: [0, 0], zoom, minZoom: -4, maxZoom: 26, renderer, attributionControl: false});
                await new Promise(res => { map.once('idle', res); setTimeout(res, 15000); });
                const bmp = await createImageBitmap(await map.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                out.push([c.getImageData(bmp.width / 2, bmp.height / 2, 1, 1).data[0] > 200, (await map.queryRenderedFeatures([200, 200])).length, map.getAttributions().length]);
                map.remove();
            }
            el.remove();
            return out;
        }, mode);
        check(`[${mode}] the globe: a layer without minzoom or maxzoom is drawn at zoom -3 and 24.5 (#5204)`,
            JSON.stringify(r) === '[[true,1,1],[true,1,1],[false,0,0],[true,1,1],[false,0,0]]', JSON.stringify(r));
    }
    // #5393: the globe draws tiles of a lower level than the zoom of the map (level 1 at zoom 2 to 3). They also have the
    // symbol layers that start between the two: at each zoom the layer of minzoom 2 has the labels of the layer of minzoom 1,
    // in the first view and after a zoom in. The source `high` also has a building height that reads the zoom and a property, for
    // which its tiles are built at each zoom (#5259). (Labels that go through the placement: a query finds those that are drawn.)
    {
        const got = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const features = [];
            for (let lng = -175; lng < 180; lng += 10) for (let lat = -75; lat <= 75; lat += 10) features.push({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}});
            const layer = (id, source, more) => ({id, source, type: 'symbol', layout: {'icon-image': 'dot'}, ...more});
            const out = {};
            for (const lat of [0, 52]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px;z-index:50'}));
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, lat], zoom: 1.5, style: {version: 8, projection: {type: 'globe'},
                    sources: Object.fromEntries(['one', 'two', 'short', 'high'].map(id => [id, {type: 'geojson', data: {type: 'FeatureCollection', features}}])),
                    layers: [layer('one', 'one', {minzoom: 1}), layer('two', 'two', {minzoom: 2}), layer('short', 'short', {minzoom: 2, maxzoom: 2.3}), layer('high', 'high', {minzoom: 2}),
                        {id: 'tall', type: 'fill-extrusion', source: 'high', paint: {'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 1, 0, 5, ['to-number', ['get', 'h']]]}}]}});
                m.addImage('dot', {width: 2, height: 2, data: new Uint8Array(16).fill(255)});
                const idle = () => new Promise(r => { m.once('idle', () => r(true)); m.triggerRepaint(); setTimeout(() => r(false), 20000); });
                // (The placement leaves out what overlaps, so that each layer is counted alone.)
                const count = async (id, zoom) => {
                    for (const l of ['one', 'two', 'short', 'high']) m.setLayoutProperty(l, 'visibility', l === id ? 'visible' : 'none');
                    m.jumpTo({zoom});
                    let n = -1;
                    for (let i = 0; i < 40; i++) { if (!await idle()) return 'no idle'; const now = (await m.queryRenderedFeatures({layers: [id]})).length; if (now === n && now) break; n = now; if (i > 6 && !n) break; await new Promise(r => setTimeout(r, 100)); }
                    return n;
                };
                await idle();
                for (const zoom of [2.05, 2.5, 3]) out[`${lat} ${zoom}`] = [await count('one', zoom), await count('two', zoom), await count('short', zoom), await count('high', zoom)];
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] the globe: a symbol layer of minzoom 2 has its labels at zoom 2.05, 2.5 and 3, at latitude 0 and 52, and none past its maxzoom (#5393)`,
            Object.entries(got).every(([at, [one, two, short, high]]) => one > 5 && two === one && high === one && short === (at.endsWith('2.05') ? one : 0)), JSON.stringify(got));
    }
    // #5471: the same for circle, line and fill layers of minzoom 2: they cover the pixels that they cover in MapLibre GL JS,
    // and a query finds a feature where it is drawn and nothing between the features.
    {
        const got = {};
        for (const [lat, zoom] of [[0, 2.05], [0, 3], [52, 2.5]]) for (const lib of ['ml', 'jr']) {
            await page.evaluate(async ({lib, lat, zoom, mode}) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const places = [], shape = {circle: (x, y) => ({type: 'Point', coordinates: [x, y]}), line: (x, y) => ({type: 'LineString', coordinates: [[x - 2, y], [x + 2, y]]}),
                    fill: (x, y) => ({type: 'Polygon', coordinates: [[[x - 2, y - 2], [x + 2, y - 2], [x + 2, y + 2], [x - 2, y + 2], [x - 2, y - 2]]]})};
                for (let x = -175; x < 180; x += 10) for (let y = -75; y <= 75; y += 10) places.push([x, y]);
                const paint = {circle: {'circle-radius': 4, 'circle-color': '#f00'}, line: {'line-width': 4, 'line-color': '#f00'}, fill: {'fill-color': '#f00'}};
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px;z-index:50;background:#fff'}));
                const m = new mod.Map({container: el, ...lib === 'jr' && {renderer: mode}, attributionControl: false, center: [0, lat], zoom, style: {version: 8, projection: {type: 'globe'},
                    sources: Object.fromEntries(Object.keys(shape).map(type => [type, {type: 'geojson', data: {type: 'FeatureCollection', features: places.map(([x, y]) => ({type: 'Feature', properties: {at: x + ',' + y}, geometry: shape[type](x, y)}))}}])),
                    layers: Object.keys(shape).map(type => ({id: type, type, source: type, minzoom: 2, layout: {visibility: 'none'}, paint: paint[type]}))}});
                window.low5471 = {m, el, places, lat, show: async type => {
                    for (const t in shape) m.setLayoutProperty(t, 'visibility', t === type ? 'visible' : 'none');
                    await new Promise(r => { m.once('idle', r); m.triggerRepaint(); setTimeout(r, 20000); });
                }};
                await new Promise(r => { m.once('load', r); setTimeout(r, 20000); });
            }, {lib, lat, zoom, mode});
            for (const type of ['circle', 'line', 'fill']) {
                const key = `${type} ${lat} ${zoom}`, want = got[key]?.ml;
                await page.evaluate(type => window.low5471.show(type), type);
                // (The frame can reach the screen after `idle`: the count is read until it is there and is the same twice, for up to 10 s.)
                let red = -1;
                for (let i = 0; i < 40; i++) {
                    const {data: d} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 500, height: 400}}));
                    let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 200 && d[k + 1] < 130) n++;
                    if (n && n === red && (want === undefined || Math.abs(n / want - 1) < 0.03)) break;
                    red = n;
                    await page.waitForTimeout(250);
                }
                (got[key] ??= {})[lib] = red;
                if (lib === 'jr') Object.assign(got[key], await page.evaluate(async type => {
                    const {m, places, lat} = window.low5471, rad = Math.PI / 180, r = {found: 0, of: 0, between: 0};
                    for (const [x, y] of places) {
                        if (Math.sin(lat * rad) * Math.sin(y * rad) + Math.cos(lat * rad) * Math.cos(y * rad) * Math.cos(x * rad) < 0.5) continue;
                        const at = async (lng, lat) => { const p = m.project([lng, lat]); return p.x < 5 || p.y < 5 || p.x > 495 || p.y > 395 ? null : (await m.queryRenderedFeatures([p.x, p.y], {layers: [type]})).map(f => f.properties.at); };
                        const here = await at(x, y), gap = await at(x + 5, y + 5);
                        if (here) { r.of++; if (here.length === 1 && here[0] === x + ',' + y) r.found++; }
                        r.between += gap?.length ?? 0;
                    }
                    return r;
                }, type));
            }
            await page.evaluate(() => { window.low5471.m.remove(); window.low5471.el.remove(); delete window.low5471; });
        }
        check(`[${mode}] the globe: circle, line and fill layers of minzoom 2 are drawn at zoom 2.05, 2.5 and 3 as in MapLibre GL JS, and a query finds what is drawn (#5471)`,
            Object.values(got).every(r => r.ml > 500 && Math.abs(r.jr / r.ml - 1) < 0.03 && r.of > 10 && r.found === r.of && !r.between), JSON.stringify(got));
    }
    // On a tilted globe, ground far from the camera has only the layers of the lower zoom that it is drawn at, as in MapLibre GL JS
    // (from zoom 5): a symbol layer of minzoom 5 or 6 shows its labels on the near ground. The source `high` also has a building
    // height that reads the zoom and a property (#5259).
    {
        const got = {};
        for (const [lat, zoom, pitch] of [[52, 5.2, 60], [0, 6, 60], [52, 5.2, 0]]) got[`${lat} ${zoom} ${pitch}`] = await page.evaluate(async ({lat, zoom, pitch, mode}) => {
            const features = [], step = 80 / 2 ** Math.floor(zoom), counts = {};
            for (let x = -60 + step / 2; x < 60; x += step) for (let y = -80; y <= 80; y += step) features.push({type: 'Feature', properties: {at: x + ',' + y}, geometry: {type: 'Point', coordinates: [x, y]}});
            for (const lib of ['ml', 'plain', 'high']) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:700px;height:500px;z-index:50'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer: mode}, attributionControl: false, center: [0, lat], zoom, pitch, style: {version: 8, projection: {type: 'globe'},
                    sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
                    layers: lib === 'high' ? [{id: 'tall', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 1, 0, 9, ['to-number', ['get', 'h']]]}}] : []}});
                await new Promise(r => { m.once('load', r); setTimeout(r, 20000); });
                m.addImage('dot', {width: 3, height: 3, data: new Uint8Array(36).fill(255)});
                m.addLayer({id: 'l', type: 'symbol', source: 's', minzoom: Math.floor(zoom), layout: {'icon-image': 'dot', 'icon-padding': 0}});
                let n = -1;
                for (let i = 0; i < 40; i++) {
                    await new Promise(r => { m.once('idle', r); m.triggerRepaint(); setTimeout(r, 20000); });
                    const now = new Set((await m.queryRenderedFeatures({layers: ['l']})).map(f => f.properties.at)).size;
                    if (now && now === n) break;
                    n = now;
                    await new Promise(r => setTimeout(r, 200));
                }
                counts[lib] = n;
                m.remove(); el.remove();
            }
            return counts;
        }, {lat, zoom, pitch, mode});
        check(`[${mode}] the globe: at pitch 60 a symbol layer of minzoom 5 or 6 shows as many labels as in MapLibre GL JS, and not those of the far ground (#5393)`,
            Object.values(got).every(c => c.ml > 5 && Math.abs(c.plain - c.ml) <= 2 && c.high === c.plain), JSON.stringify(got));
    }
    // The globe (#463): a map with the projection globe draws a sphere (the corners of the canvas stay empty), places
    // a point where `project` says, turns under a drag as in MapLibre GL JS, and turns into Mercator at zoom 12.
    // A second map on the page with Mercator is not affected.
    {
        const globe = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
            const box = (left) => document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${left}px;top:0;width:400px;height:400px;z-index:50;background:#fff`}));
            const a = box(0), b = box(450), idle = m => new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const g = window.globeMap = new mod.Map({container: a, style: {...style, projection: {type: 'globe'}}, center: [10, 45], zoom: 1, renderer, attributionControl: false});
            const m = window.flatMap = new mod.Map({container: b, style, center: [10, 45], zoom: 1, renderer, attributionControl: false});
            await Promise.all([idle(g), idle(m)]);
            const pixels = async map => { const blob = await map.toBlob(); const bmp = await createImageBitmap(blob), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); c.drawImage(bmp, 0, 0); const at = (x, y) => [...c.getImageData(x * bmp.width, y * bmp.height, 1, 1).data]; return {corner: at(0.02, 0.02), middle: at(0.5, 0.5)}; };
            const p = g.project([10, 45]), q = g.project([-60, 10]), back = g.unproject([q.x, q.y]).toArray().map(v => +v.toFixed(3));
            // getBounds has the visible edge of the globe and a pole in view (MapLibre GL JS 6.17: -180, -46.81, 180, 90),
            // and a Marker on the far side takes opacityWhenCovered and the covered class (MapLibre: 0.2).
            g.jumpTo({center: [10, 30], zoom: 1.5});
            const near = new mod.Marker().setLngLat([10, 30]).addTo(g), far = new mod.Marker().setLngLat([-140, 0]).addTo(g);
            const markers = [near, far].map(k => [k.getElement().style.opacity || '1', k.getElement().classList.contains('maplibregl-marker-covered')]);
            near.remove(); far.remove();
            return {globe: await pixels(g), flat: await pixels(m), centre: [p.x, p.y].map(Math.round), q: [q.x, q.y], back,
                bounds: g.getBounds().toArray().flat().map(v => +v.toFixed(2)), markers};
        }, mode);
        check(`[${mode}] the globe: the corners stay empty on the globe and not on Mercator, project and unproject agree, getBounds reaches the pole, and a marker on the far side is faint`,
            globe.globe.corner[3] === 0 && globe.globe.middle[3] === 255 && globe.flat.corner[3] === 255 && globe.centre.join() === '200,200' && Math.abs(globe.back[0] + 60) < 0.01 && Math.abs(globe.back[1] - 10) < 0.01
            && JSON.stringify(globe.markers) === '[["1",false],["0.2",true]]' && globe.bounds[0] === -180 && globe.bounds[2] === 180 && globe.bounds[3] === 90 && globe.bounds[1] < -20, JSON.stringify(globe));
        // A drag on the globe turns it as MapLibre GL JS 6.17 does: the place under the pointer at the start ends
        // at (180.39, 163.47), 3.5 px from the pointer, with the centre at (31.885, 27.12) and zoom 1.332 (measured with MapLibre).
        await page.mouse.move(250, 230); await page.mouse.down(); await page.mouse.move(180, 160, {steps: 10}); await page.mouse.up();
        await page.waitForTimeout(400);
        const dragged = await page.evaluate(async () => {
            const g = window.globeMap;
            return {centre: g.getCenter().toArray(), zoom: g.getZoom()};
        });
        const follow = await page.evaluate(async () => {
            const g = window.globeMap;
            g.jumpTo({center: [10, 45], zoom: 1});
            const at = g.unproject([250, 230]);
            return [at.lng, at.lat];
        });
        // Each of the ten moves comes in a frame of its own, because the moves of one frame turn the globe once (#479):
        // Playwright's WebKit sends all ten in one frame, and Chromium and Firefox send one in each frame. MapLibre GL JS
        // gives the same numbers with these moves in all three browsers (#2872).
        await page.mouse.move(250, 230); await page.mouse.down();
        for (let i = 1; i <= 10; i++) { await page.mouse.move(250 - 7 * i, 230 - 7 * i); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r()))); }
        // (The worker reports the camera a frame later.)
        await page.waitForTimeout(200);
        const held = await page.evaluate(([lng, lat]) => { const p = window.globeMap.project([lng, lat]); const c = window.globeMap.getCenter(); return [p.x, p.y, c.lng, c.lat, window.globeMap.getZoom()]; }, follow);
        await page.mouse.up();
        // easeTo to the north without a zoom keeps the size of the globe on the screen along the way, and the zoom
        // changes instead (MapLibre GL JS 6.17 ends at zoom -0.048). A slow runner draws 2 or 3 frames in the time of an ease
        // (#4997), so the check reads the ease at fixed parts of it, as it reads the flight below.
        const kept = await page.evaluate(async () => {
            const g = window.globeMap, size = () => { const c = g.getCenter(), a = g.project([c.lng, c.lat - 0.05]), b = g.project([c.lng, c.lat + 0.05]); return Math.hypot(a.x - b.x, a.y - b.y) / 0.1; };
            const sizes = [], lats = [];
            let s0;
            for (const part of [0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
                // (After each jump, the map is idle first: with the worker renderer, the end of the jump comes later.)
                g.jumpTo({center: [10, 0], zoom: 1.5});
                await new Promise(r => { g.once('idle', r); setTimeout(r, 15000); });
                s0 ??= size();
                await new Promise(r => { g.once('moveend', r); setTimeout(r, 15000); g.easeTo({center: [10, 70], duration: 1, easing: () => part}); });
                sizes.push(size()); lats.push(g.getCenter().lat);
            }
            const zoom = g.getZoom(), lat = g.getCenter().lat;
            // flyTo on the globe from New York to Tokyo at zoom 10 goes out to zoom 1.171 in MapLibre GL JS 6.17 in this view of
            // 400 by 400 pixels (the curve does not depend on the speed or the easing). The lowest zoom of the drawn frames
            // depends on which frames are drawn (1.3135 and 1.2297 in CI, #517), so the test reads the curve at fixed
            // parts of the flight instead: an easing that is constant puts every frame, the last one included, at that part.
            // The lowest point is at the middle of the way (part 0.5); the parts 0.4 to 0.6 in steps of 0.005 find it to
            // within 0.001.
            g.jumpTo({center: [-74, 40.7], zoom: 10});
            await new Promise(r => { g.once('idle', r); setTimeout(r, 15000); });
            const zooms = [];
            for (let i = 80; i <= 120; i++) {
                const part = i / 200;
                g.jumpTo({center: [-74, 40.7], zoom: 10});
                await new Promise(r => { g.once('moveend', r); setTimeout(r, 15000); g.flyTo({center: [139.7, 35.7], zoom: 10, duration: 1, easing: () => part}); });
                zooms.push(g.getZoom());
            }
            return {s0, min: Math.min(...sizes), max: Math.max(...sizes), lats: lats.map(v => +v.toFixed(2)), zoom, lat, flyMin: Math.min(...zooms)};
        });
        check(`[${mode}] the globe: easeTo to the north without a zoom keeps the size of the globe, the zoom changes, and flyTo has the curve of MapLibre GL JS`,
            kept.lats.every((v, i) => v > (kept.lats[i - 1] ?? 0)) && kept.min > kept.s0 * 0.99 && kept.max < kept.s0 * 1.01 && Math.abs(kept.zoom - -0.048) < 0.002 && Math.abs(kept.lat - 70) < 1e-6 && Math.abs(kept.flyMin - 1.171) < 0.05, JSON.stringify(kept));
        // A label that turns behind the globe is not drawn in the next frame (not only after the next placement and its
        // fade, as before, when labels showed through the globe during a fast drag).
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60;background:#fff'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0000ff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': 'WWW', 'text-size': 28, 'text-allow-overlap': true}, paint: {'text-color': '#ff0000'}}]};
            const map = window.farMap = new mod.Map({container: el, style, center: [10, 0], zoom: 1, renderer, attributionControl: false});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
        }, mode);
        const redPixels = async () => page.evaluate(async b64 => {
            const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(img.width, img.height) : Object.assign(document.createElement('canvas'), {width: img.width, height: img.height})).getContext('2d');
            c.drawImage(img, 0, 0);
            const d = c.getImageData(0, 0, img.width, img.height).data;
            let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i + 1] < 60) n++;
            return n;
        }, (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 400}})).toString('base64'));
        const front = await redPixels();
        // (The first frame of the new camera, then two frames of the page to show it: in WebKit the frame of the worker
        // renderer can come later than two frames of the page after jumpTo; #965.)
        await page.evaluate(() => new Promise(r => { window.farMap.once('render', () => requestAnimationFrame(() => requestAnimationFrame(r))); window.farMap.jumpTo({center: [170, 0]}); }));
        const back = await redPixels();
        await page.evaluate(() => { const el = window.farMap.getContainer(); window.farMap.remove(); el.remove(); });
        check(`[${mode}] the globe: a label that turns behind the globe is not drawn in the next frame`, front > 50 && back === 0, JSON.stringify({front, back}));
        // #6025: a symbol that `symbol-height-offset` raises to 500 km is drawn where MapLibre GL JS draws it while the ground of its
        // tile is out of view, also with a height from the data (known once its tile was in view), and a query finds it. The fill
        // of the same tile is not drawn, because its ground is behind the horizon. With the height 0 the symbol is gone too.
        // #6032: the same on a flat map with a pitch, for a height of 5 km and a tile below the bottom edge of the view.
        for (const {type, name, issue, high, half, near, cameras} of [
            {type: 'globe', name: 'the globe', issue: 6025, high: 5e5, half: 1, near: 4, cameras: [[[2.3522, 52.0566], 4.3, 179.9, 95], [[-6, 46], 4.3, 90, 95], [[12, 42], 4.5, -60, 93], [[2.3, 39], 4.2, 0, 95]]},
            {type: 'mercator', name: 'a flat map with a pitch', issue: 6032, high: 5000, half: 0.01, near: 12, cameras: [[[2.468, 45.985], 11.2, 54, 62], [[2.528, 45.898], 10.9, 104, 68], [[2.56, 46.052], 10.3, 46, 72], [[2.594, 45.734], 10.4, 137, 80]]}]) {
            const got = {};
            for (const lib of ['ml', 'jr']) got[lib] = await page.evaluate(async ({lib, mode, cameras, type, high, half, near}) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:500px;z-index:60'})), [x, y] = [2.3522, 45.9188];
                const map = new mod.Map({container: el, ...lib === 'jr' && {renderer: mode}, attributionControl: false, fadeDuration: 0, pixelRatio: 1, maxPitch: 179, center: [100, 0], zoom: 4,
                    canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8, projection: {type}, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: [
                        {type: 'Feature', properties: {h: high}, geometry: {type: 'Point', coordinates: [x, y]}},
                        {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half], [x - half, y - half]]]}}]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'fill', type: 'fill', source: 's', filter: ['!', ['has', 'h']], paint: {'fill-color': '#00f', 'fill-antialias': false}},
                        {id: 'air', type: 'symbol', source: 's', filter: ['has', 'h'], layout: {'icon-image': 'red', 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-height-offset': high, 'symbol-height-anchor': 'absolute'}}]}});
                map.addImage('red', {width: 24, height: 24, data: new Uint8Array(24 * 24 * 4).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)});
                const idle = () => new Promise(r => { map.once('idle', () => r(true)); map.triggerRepaint(); setTimeout(() => r(false), 20000); });
                const look = async (center, zoom, bearing, pitch) => {
                    map.jumpTo({center, zoom, bearing, pitch});
                    if (!await idle()) return 'no idle';
                    const img = await createImageBitmap(await (await fetch(map.getCanvas().toDataURL())).blob()), c = Object.assign(document.createElement('canvas'), {width: 500, height: 500}).getContext('2d');
                    c.drawImage(img, 0, 0);
                    const d = c.getImageData(0, 0, 500, 500).data;
                    let red = 0, blue = 0, sx = 0, sy = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 1] < 60) { if (d[i] > 200) red++, sx += i / 4 % 500, sy += Math.floor(i / 2000); else if (d[i + 2] > 200) blue++; }
                    const at = red ? [Math.round(sx / red), Math.round(sy / red)] : [0, 0];
                    return {red, blue, at, found: (await map.queryRenderedFeatures(at, {layers: ['air']})).length};
                };
                const out = {fixed: [], data: []};
                try {
                    await idle();
                    for (const c of cameras) out.fixed.push(await look(...c));
                    map.setLayoutProperty('air', 'symbol-height-offset', 0);
                    out.zero = await look(...cameras[1]);
                    map.setLayoutProperty('air', 'symbol-height-offset', ['get', 'h']);
                    out.above = await look([x, y], near, 0, 0);
                    for (const c of cameras) out.data.push(await look(...c));
                    return out;
                } finally { map.remove(); el.remove(); }
            }, {lib, mode, cameras, type, high, half, near});
            const same = (a, b) => a.red > 300 && a.found === 1 && a.blue === 0 && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) <= 2;
            check(`[${mode}] ${name}: a symbol raised by symbol-height-offset is drawn where MapLibre GL JS draws it, and a query finds it, while its tile is out of view (#${issue})`,
                got.jr.fixed.every((a, i) => same(a, got.ml.fixed[i])) && got.jr.data.every((a, i) => same(a, got.ml.data[i])) && got.jr.zero.red === 0 && got.jr.above.blue > 0, JSON.stringify(got));
        }
        // The atmosphere of a `sky` is drawn under the labels (#4097): a black label in the bright band of the atmosphere near
        // the edge of the globe keeps the pixels of its letters as they are without a sky. (With the atmosphere over the
        // labels, the letters were lighter by 119 of 255 on average, ran 2026-12-10.)
        {
            const shot = async sky => {
                const at = await page.evaluate(async ({renderer, sky}) => {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:600px;z-index:60;background:#fff'}));
                    const style = {version: 8, projection: {type: 'globe'}, ...sky ? {sky: {'atmosphere-blend': 1}} : {}, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [-51, 55]}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0000ff'}}, {id: 'l', type: 'symbol', source: 'p', layout: {'text-field': 'W', 'text-size': 32, 'text-allow-overlap': true}, paint: {'text-color': '#000000'}}]};
                    const map = window.haloMap = new mod.Map({container: el, style, center: [0, 0], zoom: 1.6, renderer, attributionControl: false});
                    await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                    const p = map.project([-51, 55]);
                    return [Math.round(p.x), Math.round(p.y)];
                }, {renderer: mode, sky});
                const png = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 600}}));
                await page.evaluate(() => { const el = window.haloMap.getContainer(); window.haloMap.remove(); el.remove(); });
                return {at, png};
            };
            const lit = await shot(true), plain = await shot(false);
            // (The pixels that are black or nearly black without the sky are the inside of the letter; its edges blend with
            // the color under them, which the atmosphere changes.)
            // (`band` is how much the sky lightens the blue ground around the letter: without it, the check proves nothing.)
            let n = 0, sum = 0, worst = 0, band = 0;
            const [cx, cy] = plain.at, w = plain.png.width;
            for (let y = cy - 20; y < cy + 20; y++) for (let x = cx - 20; x < cx + 20; x++) {
                const i = (y * w + x) * 4, was = plain.png.data.subarray(i, i + 3), now = lit.png.data.subarray(i, i + 3);
                if (was.join() === '0,0,255') band = Math.max(band, now[0] - was[0]);
                if (was[2] > 8) continue;
                const d = Math.max(...[0, 1, 2].map(k => now[k] - was[k]));
                n++; sum += d; worst = Math.max(worst, d);
            }
            check(`[${mode}] the globe: the atmosphere of a sky is drawn under the labels, so a label near the edge of the globe keeps its color (#4097)`,
                lit.at.join() === plain.at.join() && n > 50 && sum / n < 10 && band > 40, JSON.stringify({at: plain.at, n, mean: +(sum / n).toFixed(1), worst, band}));
        }
        // A fill-extrusion layer draws on the globe at zoom 4, with its height along the normal of the sphere, and not
        // when it is on the far side (#1429).
        const towers = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
            const box = [[[8, -2], [12, -2], [12, 2], [8, 2], [8, -2]]], said = [], log = console.warn;
            console.warn = (...a) => said.push(a.join(' '));
            const style = {version: 8, projection: {type: 'globe'}, sources: {p: {type: 'geojson', data: {type: 'Polygon', coordinates: box}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0000ff'}}, {id: 'x', type: 'fill-extrusion', source: 'p', paint: {'fill-extrusion-color': '#ff0000', 'fill-extrusion-height': 300000}}]};
            const map = new mod.Map({container: el, style, center: [10, 0], zoom: 4, pitch: 50, renderer, attributionControl: false});
            const idle = () => new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const red = async () => {
                const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
                let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i] > 2 * d[i + 2]) n++;
                return n;
            };
            await idle();
            const front = await red();
            map.jumpTo({center: [-170, 0], zoom: 1, pitch: 0});
            await idle();
            const back = await red();
            console.warn = log;
            map.remove(); el.remove();
            return {front, back, said: said.filter(w => w.includes('globe'))};
        }, mode);
        check(`[${mode}] the globe: a fill-extrusion layer draws at zoom 4 without a warning, and not on the far side (#1429)`, towers.front > 2000 && towers.back === 0 && towers.said.length === 0, JSON.stringify(towers));
        // A building whose ground is behind the horizon shows the part of it that stands above the horizon, as in MapLibre
        // GL JS (#3553): the map of the render test projection/globe/custom/tent-3d-globe-occlusion, without the tent.
        const raised = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:512px;height:256px;z-index:60'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {p: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, 0], [-10, 10], [10, 10], [10, 0], [-10, 0]]]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00ff00'}}, {id: 'x', type: 'fill-extrusion', source: 'p', paint: {'fill-extrusion-color': '#ff0000', 'fill-extrusion-height': 200000}}]};
            const map = new mod.Map({container: el, style, center: [25, -25], zoom: 3, pitch: 60, bearing: -35, renderer, attributionControl: false});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data, scale = bmp.width / 512;
            let red = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i + 1] < 60) red++;
            map.remove(); el.remove();
            return {red: Math.round(red / scale / scale)};
        }, mode);
        check(`[${mode}] the globe: a fill-extrusion whose ground is behind the horizon draws its part above the horizon (#3553)`, raised.red > 300, JSON.stringify(raised));
        // A fill-extrusion-opacity with a value for each feature makes that building translucent, as in MapLibre GL JS,
        // and does not darken it (#2760): over white, a red building of opacity 0.2 is light red, and of 1 is red.
        const ddOpacity = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:200px;z-index:60'}));
            const box = (x, o) => ({type: 'Feature', properties: {o}, geometry: {type: 'Polygon', coordinates: [[[x, -1], [x + 2, -1], [x + 2, 1], [x, 1], [x, -1]]]}});
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [box(-3, 0.2), box(1, 1)]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'x', type: 'fill-extrusion', source: 'p', paint: {'fill-extrusion-color': '#ff0000', 'fill-extrusion-height': 10, 'fill-extrusion-opacity': ['get', 'o']}}]};
            const map = new mod.Map({container: el, style, center: [0, 0], zoom: 6, renderer, attributionControl: false});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const at = lng => { const p = map.project([lng, 0]); return [...c.getImageData(Math.round(p.x * bmp.width / 400), Math.round(p.y * bmp.height / 200), 1, 1).data]; };
            const out = {faint: at(-2), solid: at(2)};
            map.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] fill-extrusion-opacity for each feature: the building of 0.2 is light and not dark, the one of 1 is solid (#2760)`,
            ddOpacity.faint[0] > 200 && ddOpacity.faint[1] > 130 && ddOpacity.faint[1] < 240 && ddOpacity.solid[0] > 150 && ddOpacity.solid[1] < 60, JSON.stringify(ddOpacity));
        // #5279: on a tilted globe, a query of the whole view finds the icons without text that MapLibre GL JS finds, and none behind the horizon.
        const beyond = await page.evaluate(async renderer => {
            const ids = async lib => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'})), features = [];
                for (let lng = -90; lng <= 90; lng += 6) for (let lat = -46; lat <= 84; lat += 5) features.push({type: 'Feature', properties: {n: `${lng}/${lat}`}, geometry: {type: 'Point', coordinates: [lng, lat]}});
                const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer}, center: [0, 20], zoom: 2, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'globe'},
                    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'dot', 'icon-allow-overlap': true}}]}});
                m.once('style.load', () => { m.addImage('dot', {width: 12, height: 12, data: new Uint8Array(576).fill(200)}); });
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                const found = (await m.queryRenderedFeatures({layers: ['p']})).map(f => f.properties.n).sort();
                m.remove(); el.remove();
                return found;
            };
            const ml = await ids('ml'), ours = await ids('ours');
            return {ml: ml.length, ours: ours.length, same: ml.join() === ours.join(), more: ours.filter(n => !ml.includes(n)).length};
        }, mode);
        check(`[${mode}] a tilted globe: queryRenderedFeatures finds the icons that MapLibre GL JS finds, and none behind the horizon (#5279)`, beyond.ml > 50 && beyond.same, JSON.stringify(beyond));
        // #5501: on the globe, a query of a rectangle of the screen finds each feature that is drawn there and none outside it or behind the
        // horizon, also next to the antimeridian while the globe is mixed with Mercator, and a query at a point beside the middle of a circle or a line finds it, also near the horizon.
        const sight = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), RAD = Math.PI / 180, out = {};
            const shape = {circle: (x, y) => ({type: 'Point', coordinates: [x, y]}), line: (x, y) => ({type: 'LineString', coordinates: [[x - 1, y], [x + 1, y]]}),
                fill: (x, y) => ({type: 'Polygon', coordinates: [[[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1], [x - 1, y - 1]]]})};
            const paint = {circle: {'circle-radius': 6}, line: {'line-width': 12}, fill: {}};
            for (const view of [{center: [0, 52], zoom: 3}, {center: [0, 52], zoom: 1.5}, {center: [170, 40], zoom: 2, pitch: 50, bearing: 30}, {center: [170, 20], zoom: 2.9, mix: true}]) for (const type in shape) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'})), features = [];
                for (let x = -175; x < 180; x += 10) for (let y = -75; y <= 80; y += 5) features.push({type: 'Feature', properties: {n: `${x}/${y}`}, geometry: shape[type](x, y)});
                const m = new mod.Map({container: el, renderer, ...view, attributionControl: false, style: {version: 8, projection: {type: view.mix ? ['interpolate', ['linear'], ['zoom'], 0, 'mercator', 30, 'vertical-perspective'] : 'globe'}, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'p', type, source: 'p', paint: paint[type]}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                // (The side of the horizon: negative behind it.)
                const limit = m.tr.globe.frame(m.tr).horizon, side = (x, y) => Math.sin(x * RAD) * Math.cos(y * RAD) * limit[0] + Math.sin(y * RAD) * limit[1] + Math.cos(x * RAD) * Math.cos(y * RAD) * limit[2] + limit[3];
                const r = out[`${type} ${view.zoom}`] = {drawn: 0, missed: 0, wrong: 0, now: 0, beside: 0, of: 0};
                for (const [x0, y0, x1, y1] of [[0, 0, 800, 600], [250, 60, 420, 300]]) {
                    const q = m.queryRenderedFeatures([[x0, y0], [x1, y1]], {layers: ['p']}), now = new Set([...q].map(f => f.properties.n)), found = new Set((await q).map(f => f.properties.n));
                    for (const {properties: {n}} of features) {
                        const [x, y] = n.split('/').map(Number), at = [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => type === 'circle' ? [x, y] : [x + i, type === 'fill' ? y + j : y])).map(([a, b]) => { const p = m.project([a, b]); return [p.x, p.y, side(a, b)]; });
                        const inside = at.some(([a, b, s]) => s > 0.002 && a > x0 + 1 && a < x1 - 1 && b > y0 + 1 && b < y1 - 1), away = at.every(([, , s]) => s < -0.002) || at.every(([a]) => a < x0 - 8) || at.every(([a]) => a > x1 + 8) || at.every(([, b]) => b < y0 - 8) || at.every(([, b]) => b > y1 + 8);
                        if (inside) { r.drawn++; if (!found.has(n)) r.missed++; if (!now.has(n)) r.now++; }
                        if (away && (found.has(n) || now.has(n))) r.wrong++;
                    }
                }
                if (type === 'circle') for (const {properties: {n}} of features) {
                    const [x, y] = n.split('/').map(Number), p = m.project([x, y]);
                    if (side(x, y) < 0.002 || p.x < 10 || p.y < 10 || p.x > 790 || p.y > 590) continue;
                    for (const [dx, dy] of [[4, 0], [0, 4], [-4, 0], [0, -4]].map(d => view.pitch ? d.map(v => v / 4) : d)) {
                        const q = m.queryRenderedFeatures([p.x + dx, p.y + dy], {layers: ['p']});
                        r.of++; if ([...q].some(f => f.properties.n === n) && (await q).some(f => f.properties.n === n)) r.beside++;
                    }
                }
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] the globe: queryRenderedFeatures of a rectangle finds the circles, lines and fills that are drawn in it and no other, and a point in a circle finds it near the horizon (#5501)`,
            Object.values(sight).every(r => r.drawn > 40 && !r.missed && !r.now && !r.wrong && r.beside === r.of), JSON.stringify(sight));
        // #5759: at zoom 2 the globe draws tiles of zoom 1, and a query of the data of a source read and requested tiles of
        // zoom 2. Each tile has one polygon, named after the tile. The center is on the antimeridian, so a rectangle there has
        // a tile on each side.
        {
            const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
            const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a], text = s => [...s].map(c => c.charCodeAt(0));
            const square = [0x12, ...len([0, 0]), 0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
            const path = `/globe5759-${mode}/`, requests = [];
            await page.route(u => u.pathname.startsWith(path), r => {
                const name = r.request().url().split(path)[1].replace('.pbf', '');
                requests.push(name);
                return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(square), 0x1a, 1, 0x74, 0x22, ...len([0x0a, ...len(text(name))]), 0x28, 0x80, 0x20])])});
            });
            await page.evaluate(async ([path, renderer]) => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
                const m = window.map5759 = new Map({container: el, renderer, center: [180, 0], zoom: 2, attributionControl: false, style: {version: 8, projection: {type: 'globe'},
                    sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf']}, g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a'}]}});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "the globe: a query of the data of a source reads the tiles that the map draws"')), 30000); });
            }, [path, mode]);
            const drawn = [...requests];
            const got = await page.evaluate(async () => {
                const m = window.map5759, names = found => [...new Set(found.map(f => f.properties.t))].sort();
                const out = {all: names(await m.querySourceFeatures('v', {sourceLayer: 'a'})), data: names(await m.querySource('v', {sourceLayers: ['a']})),
                    middle: names(await m.querySource('v', [{x: 190, y: 140}, {x: 210, y: 160}], {sourceLayers: ['a']}))};
                // (The point of the GeoJSON source is behind the globe, in a tile of zoom 1 that the map draws: at once and awaited.)
                const now = m.querySourceFeatures('g'), atOnce = now.length;
                out.geojson = [atOnce, (await now).length];
                m.remove(); m.getContainer().remove(); delete window.map5759;
                return out;
            });
            // (The map can ask for tile 0/0/0 on its own.)
            const beyond = requests.slice(drawn.length).filter(t => !drawn.includes(t) && t !== '0/0/0');
            check(`[${mode}] the globe: querySourceFeatures and querySource at zoom 2 read the tiles that the map draws and request no other (#5759)`,
                !beyond.length && [got.all, got.data].every(a => a.length >= 4 && a.every(t => drawn.includes(t))) && got.middle.join() === '1/0/0,1/0/1,1/1/0,1/1/1' && got.geojson.join() === '1,1', JSON.stringify({drawn, beyond, got}));
        }
        // #5772, #5737: a query took its tiles from the zoom of the map. Here each tile has one polygon, named after the tile. The tiles that the map
        // requests are those that it draws and its overview (tiles above those), and a query gives the first alone. At points of the
        // screen, the answer is the drawn tile that has the place.
        {
            const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
            const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a], text = s => [...s].map(c => c.charCodeAt(0));
            const square = [0x12, ...len([0, 0]), 0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
            const above = (a, b) => { const [z, x, y] = a.split('/').map(Number), [Z, X, Y] = b.split('/').map(Number); return z < Z && X >> Z - z === x && Y >> Z - z === y; };
            for (const [name, view, minzoom, points] of [
                ['the globe at zoom 2', {projection: 'globe', center: [10, 20], zoom: 2}, 0, 5], ['the globe at zoom 13, tilted', {projection: 'globe', center: [8, 47], zoom: 13, pitch: 70}, 0, 5],
                ['Mercator with pitch 75', {center: [8, 47], zoom: 10, pitch: 75, bearing: 30}, 0, 5], ['Mercator with pitch 85', {center: [8, 47], zoom: 10, pitch: 85}, 0, 5], ['Mercator with pitch 78 and a minzoom', {center: [8, 47], zoom: 10.2, pitch: 78}, 9, 1],
                ['Mercator below the minzoom', {center: [8, 47], zoom: 4}, 6, 0]]) {
                const path = `/tiles5772-${mode}-${name.replace(/\W/g, '')}/`, requests = [];
                await page.route(u => u.pathname.startsWith(path), r => {
                    const tile = r.request().url().split(path)[1].replace('.pbf', '');
                    requests.push(tile);
                    return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(square), 0x1a, 1, 0x74, 0x22, ...len([0x0a, ...len(text(tile))]), 0x28, 0x80, 0x20])])});
                });
                const idle = await page.evaluate(async ([path, renderer, {projection = 'mercator', ...view}, minzoom]) => {
                    const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
                    const m = window.map5772 = new Map({container: el, renderer, maxPitch: 85, attributionControl: false, ...view, style: {version: 8, projection: {type: projection},
                        sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom, maxzoom: 14}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a'}]}});
                    return Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(r, 30000, false))]);
                }, [path, mode, view, minzoom]);
                // (A map that is idle late has asked for the overview too.)
                const drawn = requests.filter((t, _, all) => !all.some(d => above(t, d)));
                const count = requests.length;
                const got = await page.evaluate(async () => {
                    const m = window.map5772, names = found => [...new Set(found.map(f => f.properties.t))], points = [];
                    for (let x = 80; x < 800; x += 160) for (let y = 20; y < 600; y += 80) {
                        const {lng, lat} = m.unproject([x, y]), at = m.project([lng, lat]);
                        // (A point in the sky, or beside the globe, has no place.)
                        if (Math.hypot(at.x - x, at.y - y) > 1) continue;
                        points.push({x, y, mx: lng / 360 + 0.5, my: 0.5 - Math.asinh(Math.tan(lat * Math.PI / 180)) / 2 / Math.PI, found: names(await m.queryRenderedFeatures([x, y], {layers: ['f']}))});
                    }
                    const out = {view: names(await m.queryRenderedFeatures({layers: ['f']})), data: names(await m.querySourceFeatures('v', {sourceLayer: 'a'})), points};
                    m.remove(); m.getContainer().remove(); delete window.map5772;
                    return out;
                });
                const beyond = requests.slice(count).filter(t => !drawn.includes(t) && !drawn.some(d => above(t, d))), stray = [...got.view, ...got.data].filter(t => !drawn.includes(t));
                // (Far ground whose tile would be below the `minzoom` has no tile, and the answer there is empty.)
                const wrong = got.points.filter(({mx, my, found}) => { const has = drawn.filter(t => { const [z, x, y] = t.split('/').map(Number), n = 2 ** z; return Math.floor((mx % 1 + 1) % 1 * n) === x && Math.floor(my * n) === y; }); return found.length > 1 || (found.length ? !has.includes(found[0]) || !got.view.includes(found[0]) || !got.data.includes(found[0]) : has.length); });
                check(`[${mode}] ${name}: queryRenderedFeatures and querySourceFeatures give the features of the tiles that the map draws and request no other (#5772, #5737)`,
                    idle && !beyond.length && !stray.length && !wrong.length && got.points.filter(p => p.found.length).length >= points && (points ? got.view.length > 0 : !drawn.length && !requests.length), JSON.stringify({idle, drawn, beyond, stray, wrong: wrong.slice(0, 5), points: got.points.length}));
            }
            // A new projection can leave the camera as it is: a query then gives what a map that starts with that projection gives.
            const path = `/tiles5772-${mode}-switch/`;
            await page.route(u => u.pathname.startsWith(path), r => {
                const tile = r.request().url().split(path)[1].replace('.pbf', '');
                return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(square), 0x1a, 1, 0x74, 0x22, ...len([0x0a, ...len(text(tile))]), 0x28, 0x80, 0x20])])});
            });
            const switched = await page.evaluate(async ([path, renderer]) => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
                const idle = m => Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(r, 30000, false))]);
                const make = async type => {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
                    const m = new Map({container: el, renderer, attributionControl: false, center: [10, 0], zoom: 3, style: {version: 8, projection: {type},
                        sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], maxzoom: 14}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a'}]}});
                    await idle(m);
                    return m;
                };
                const answers = async m => {
                    const out = [];
                    for (const at of [[400, 300], [60, 60], [740, 300], [200, 500]]) out.push((await m.queryRenderedFeatures(at)).map(f => f.properties.t).sort().join());
                    return out.join(' ');
                };
                const remove = m => { const el = m.getContainer(); m.remove(); el.remove(); };
                const m = await make('equal-earth'), out = [];
                await answers(m);
                for (const type of ['globe', 'equal-earth', 'equirectangular', 'globe']) {
                    const done = idle(m);
                    m.setProjection({type});
                    await done;
                    const got = await answers(m), fresh = await make(type);
                    out.push({type, got, want: await answers(fresh)});
                    remove(fresh);
                }
                remove(m);
                return out;
            }, [path, mode]);
            check(`[${mode}] setProjection with the camera still: queryRenderedFeatures reads the tiles of the new projection (#5772)`, switched.every(a => a.got === a.want && a.want.trim()), JSON.stringify(switched));
        }
        // #5566: on the globe, a query at a point finds the round end and the round corner of a line, at once on the page and from the tiles, and a flat end stays exact.
        const capped = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            for (const shape of ['round', 'flat']) {
                const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-8, 0], [8, 0], [8, 8]]}}}},
                    layers: [{id: 'l', type: 'line', source: 'l', layout: shape === 'round' ? {'line-cap': 'round', 'line-join': 'round'} : {'line-join': 'bevel'}, paint: {'line-width': 30}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                const end = m.project([-8, 0]), corner = m.project([8, 0]);
                out[shape] = [];
                for (const p of [[end.x + 4, end.y], [end.x - 10, end.y], [corner.x + 9, corner.y + 9], [end.x - 19, end.y]]) { const q = m.queryRenderedFeatures(p, {layers: ['l']}), now = q.length; out[shape].push(`${now}${(await q).length}`); }
                m.remove();
            }
            el.remove();
            return out;
        }, mode);
        check(`[${mode}] the globe: queryRenderedFeatures finds the round cap and the round join of a line, and a flat end is exact (#5566)`, capped.round.join() === '11,11,11,00' && capped.flat.join() === '11,00,00,00', JSON.stringify(capped));
        // While the projection is mixed with Mercator over many zooms, a query finds each circle at the place that `project` gives, and `unproject` gives the place back.
        const mixed = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'})), features = [];
            for (let lng = -150; lng <= 170; lng += 20) for (let lat = -80; lat <= 80; lat += 20) features.push({type: 'Feature', properties: {n: `${lng}/${lat}`}, geometry: {type: 'Point', coordinates: [lng, lat]}});
            const map = new mod.Map({container: el, renderer, center: [10, 20], zoom: 1.2, attributionControl: false, style: {version: 8, projection: {type: ['interpolate', ['linear'], ['zoom'], 0, 'mercator', 30, 'vertical-perspective']},
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': 5}}]}}), out = {};
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            for (const pitch of [0, 40]) {
                map.jumpTo({pitch}); await new Promise(r => { map.once('idle', r); setTimeout(r, 5000); });
                const o = out[pitch] = {asked: 0, found: 0, back: 0};
                for (const f of features) {
                    const q = map.project(f.geometry.coordinates), at = map.unproject(q);
                    if (q.x < 5 || q.y < 5 || q.x > 795 || q.y > 595) continue;
                    o.asked++;
                    if (Math.hypot(at.lng - f.geometry.coordinates[0], at.lat - f.geometry.coordinates[1]) < 0.01) o.back++;
                    if ((await map.queryRenderedFeatures(q, {layers: ['p']})).some(g => g.properties.n === f.properties.n)) o.found++;
                }
            }
            map.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] a projection between mercator and vertical-perspective: queryRenderedFeatures finds each circle at project(), and unproject() gives its place`,
            Object.values(mixed).every(o => o.asked > 40 && o.found === o.asked && o.back === o.asked), JSON.stringify(mixed));
        // On the globe at a pitch, queryRenderedFeatures finds an icon moved by `icon-translate` where it is drawn: the point
        // moved in tile units, as in MapLibre GL JS (#1822). The place of a move in screen pixels is 27 pixels further down.
        // An icon on the ground (`icon-pitch-alignment: map`) is drawn at the same moved anchor; it stayed at the anchor (#4653).
        const iconMoved = align => page.evaluate(async ([renderer, align]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10, 45]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'sq', 'icon-allow-overlap': true, 'icon-pitch-alignment': align}, paint: {'icon-translate': [0, 60]}}]};
            const map = new mod.Map({container: el, style, center: [10, 45], zoom: 5, pitch: 60, renderer, attributionControl: false});
            map.addImage('sq', {width: 16, height: 16, data: new Uint8Array(16 * 16 * 4).map((_, i) => i % 4 === 0 ? 0 : 255)});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data, k = bmp.width / 400;
            let sx = 0, sy = 0, n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 2] > 200) { sx += (i / 4) % bmp.width; sy += Math.floor(i / 4 / bmp.width); n++; }
            const x = sx / n / k, y = sy / n / k, found = async (px, py) => (await map.queryRenderedFeatures([[px - 2, py - 2], [px + 2, py + 2]], {layers: ['i']})).length;
            const result = {drawn: [Math.round(x), Math.round(y)], atDrawn: await found(x, y), atScreen: await found(200, 260)};
            map.remove(); el.remove();
            return result;
        }, [mode, align]);
        const moved = await iconMoved('auto'), ground = await iconMoved('map');
        check(`[${mode}] the globe: queryRenderedFeatures finds an icon moved by icon-translate where it is drawn (#1822)`, moved.drawn[1] > 220 && moved.drawn[1] < 245 && moved.atDrawn === 1 && moved.atScreen === 0, JSON.stringify(moved));
        check(`[${mode}] the globe: an icon on the ground is drawn at its anchor moved by icon-translate (#4653)`, ground.drawn[1] > 220 && ground.drawn[1] < 245 && Math.abs(ground.drawn[0] - 200) < 3, JSON.stringify(ground));
        // A line at 88° N or S is clamped to the edge of the world at 85.05°, and on the globe the tile of the first or the
        // last row also draws the half of its width that lies in the cap of the pole, as MapLibre GL JS 6.17 does (#2307).
        // The line was half as wide before (396 pixels of ink, and 797 in MapLibre). On Mercator the edge of the world
        // still clips it, and a line at 84° is not affected.
        const poleLine = (lib, proj, lat) => page.evaluate(async ([lib, renderer, proj, lat]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:60'}));
            const coords = Array.from({length: 73}, (_, i) => [-180 + i * 5, lat]);
            const style = {version: 8, projection: {type: proj}, sources: {s: {type: 'geojson', data: {type: 'LineString', coordinates: coords}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'l', type: 'line', source: 's', paint: {'line-color': '#fff', 'line-width': 2}}]};
            const map = new mod.Map({container: el, style, center: [0, Math.sign(lat) * 85], zoom: 2, renderer, attributionControl: false, canvasContextAttributes: {preserveDrawingBuffer: true}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const blob = lib === 'ml' ? await (await fetch(map.getCanvas().toDataURL())).blob() : await map.toBlob();
            const bmp = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
            let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60) n++;
            map.remove(); el.remove();
            return n;
        }, [lib, mode, proj, lat]).catch(e => String(e));
        const poleInk = {};
        // (The first count of MapLibre GL JS in a pass moved on the macOS runner of Firefox, 745 and 737 against 792 and 717 for the
        // next counts, #4508. A count is the reference only when a second count of the same map gives the same number.)
        for (const [proj, lat] of [['globe', 88], ['globe', -88], ['globe', 84], ['mercator', 88]]) for (const lib of ['ours', 'ml']) {
            let n = await poleLine(lib, proj, lat);
            if (lib === 'ml') for (let i = 0; i < 3; i++) { const again = await poleLine(lib, proj, lat); if (again === n) break; n = again; }
            poleInk[`${lib} ${proj} ${lat}`] = n;
        }
        check(`[${mode}] the globe: a line north of 85.05° N or south of 85.05° S has the width of MapLibre GL JS within 2%, and Mercator clips it at the edge of the world (#2307)`,
            ['globe 88', 'globe -88', 'globe 84', 'mercator 88'].every(k => poleInk['ml ' + k] > 200 && Math.abs(poleInk['ours ' + k] - poleInk['ml ' + k]) <= poleInk['ml ' + k] * 0.02)
            && poleInk['ml globe 88'] > poleInk['ml mercator 88'] * 2, JSON.stringify(poleInk));
        // The shader of the globe takes the longitude relative to the center, so that an imprecise cos on the GPU does
        // not move features near the center: a line at the latitude of the center at lat 47, lng 8, zoom 10 is drawn at
        // y 200. Before, SwiftShader (the WebGL of CI on Linux) drew it at y 188.8, because its cos(8°) is off by -1.87e-4
        // (#3455). A GPU with a precise cos drew it at y 199.9 before and after.
        const middle = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {s: {type: 'geojson', data: {type: 'LineString', coordinates: [[7.9, 47], [8.1, 47]]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'l', type: 'line', source: 's', paint: {'line-color': '#fff', 'line-width': 2}}]};
            const map = new mod.Map({container: el, style, center: [8, 47], zoom: 10, renderer, attributionControl: false});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await map.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const k = bmp.width / 400, d = c.getImageData(Math.round(190 * k), 0, Math.round(20 * k), bmp.height).data;
            let sy = 0, sw = 0;
            for (let i = 0; i < d.length; i += 4) { const w = d[i] / 255; sy += w * (Math.floor(i / 4 / Math.round(20 * k)) + 0.5); sw += w; }
            const p = map.project([8, 47]);
            map.remove(); el.remove();
            return {drawn: sw ? +(sy / sw / k).toFixed(2) : null, projected: [p.x, p.y].map(v => +v.toFixed(2))};
        }, mode);
        check(`[${mode}] the globe: a line at the latitude of the center at lat 47, lng 8, zoom 10 is drawn within 1 px of the middle (#3455)`,
            middle.drawn !== null && Math.abs(middle.drawn - 200) <= 1 && Math.abs(middle.projected[1] - 200) <= 0.01, JSON.stringify(middle));
        // Two raster tiles of one zoom that meet on the globe leave no pixel of their edge empty, as in MapLibre GL JS: a
        // map of tiles of one color each over a magenta page, at [0, 75] zoom 2.5 and [0, 85] zoom 3, in a view of 1000 by
        // 700 pixels. Before, each tile discarded the pixels of the edge where its interpolated tile position passed the
        // edge by a little, and both tiles did so at some pixels: 3 holes in the first view and 2 in the second (#2663).
        {
            const own = await browser.newPage({viewport: {width: 1000, height: 700}});
            const color = (z, x, y) => { const p = new PNG({width: 256, height: 256}), c = [60 + x * 50 % 150, 90 + y * 70 % 150, 120 + z * 20, 255]; for (let i = 0; i < p.data.length; i += 4) p.data.set(c, i); return PNG.sync.write(p); };
            await own.route('**/tile-2663/**', r => { const [z, x, y] = r.request().url().match(/(\d+)\/(\d+)\/(\d+)\.png$/).slice(1).map(Number); r.fulfill({contentType: 'image/png', body: color(z, x, y)}); });
            await own.goto(`${origin}/?renderer=${mode}`);
            const holes = {};
            for (const [center, zoom] of [[[0, 75], 2.5], [[0, 85], 3]]) {
                await own.evaluate(async ([renderer, center, zoom]) => {
                    window.holeMap?.remove();
                    document.body.replaceChildren();
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;inset:0;background:#f0f'}));
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const style = {version: 8, projection: {type: 'globe'}, sources: {r: {type: 'raster', tiles: [location.origin + '/tile-2663/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
                    const map = window.holeMap = new mod.Map({container: el, style, center, zoom, renderer, attributionControl: false, fadeDuration: 0});
                    await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
                }, [mode, center, zoom]);
                // A hole is a magenta pixel with no magenta 4 px to the left, right, above or below it: the page around the globe is not one.
                const {width, height, data} = PNG.sync.read(await own.screenshot()), magenta = (x, y) => { const i = (y * width + x) * 4; return data[i] > 200 && data[i + 1] < 60 && data[i + 2] > 200; }, found = [];
                for (let y = 4; y < height - 4; y++) for (let x = 4; x < width - 4; x++) if (magenta(x, y) && !magenta(x - 4, y) && !magenta(x + 4, y) && !magenta(x, y - 4) && !magenta(x, y + 4)) found.push([x, y]);
                holes[`${center} z${zoom}`] = found;
            }
            await own.close();
            check(`[${mode}] the globe: raster tiles of one zoom leave no pixel of their edges empty (#2663)`, Object.values(holes).every(h => h.length === 0), JSON.stringify(holes));
        }
        // On a pitched Mercator map icon-translate moves the point in tile units, as in MapLibre GL JS: [0, 60] at pitch 60
        // moves the icon about 27 pixels down the screen, not 60 (#2021). The anchor `viewport` does the same.
        const pitched = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const anchor of ['map', 'viewport']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10, 45]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'sq', 'icon-allow-overlap': true}, paint: {'icon-translate': [0, 60], 'icon-translate-anchor': anchor}}]};
                const map = new mod.Map({container: el, style, center: [10, 45], zoom: 12, pitch: 60, renderer, attributionControl: false});
                map.addImage('sq', {width: 16, height: 16, data: new Uint8Array(16 * 16 * 4).map((_, i) => i % 4 === 0 ? 0 : 255)});
                await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
                const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, k = bmp.width / 400;
                let sx = 0, sy = 0, n = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 2] > 200) { sx += (i / 4) % bmp.width; sy += Math.floor(i / 4 / bmp.width); n++; }
                const x = sx / n / k, y = sy / n / k, found = async (px, py) => (await map.queryRenderedFeatures([[px - 2, py - 2], [px + 2, py + 2]], {layers: ['i']})).length;
                out[anchor] = {drawn: [Math.round(x), Math.round(y)], atDrawn: await found(x, y), atPixels: await found(200, 260)};
                map.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] a pitched Mercator map: icon-translate moves an icon in tile units, and queryRenderedFeatures finds it there (#2021)`, Object.values(pitched).every(m => Math.abs(m.drawn[0] - 200) < 3 && m.drawn[1] > 220 && m.drawn[1] < 245 && m.atDrawn === 1 && m.atPixels === 0), JSON.stringify(pitched));
        // Near the bottom of a map with pitch 85 the ground is near the camera, and icon-translate [20, 20] moves an icon
        // by about 80 pixels to the right: queryRenderedFeatures finds it there too (#2021).
        const near = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:700px;z-index:60'}));
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10, 45]}}},
                layers: [{id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'sq', 'icon-allow-overlap': true}, paint: {'icon-translate': [20, 20]}}]};
            const map = new mod.Map({container: el, style, center: [10, 45], zoom: 14, pitch: 85, maxPitch: 85, renderer, attributionControl: false});
            map.addImage('sq', {width: 16, height: 16, data: new Uint8Array(16 * 16 * 4).fill(255)});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const at = map.unproject([200, 630]);
            map.getSource('p').setData({type: 'Point', coordinates: [at.lng, at.lat]});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            // (Where the GPU draws the icon: the point moved by tile units and projected again.)
            const ws = 512 * 2 ** 14, mx = (at.lng + 180) / 360 + 20 / ws, my = (1 - Math.log(Math.tan(Math.PI / 4 + at.lat * Math.PI / 360)) / Math.PI) / 2 + 20 / ws;
            const drawn = map.project([mx * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180 / Math.PI]);
            const result = {drawn: [Math.round(drawn.x), Math.round(drawn.y)], found: (await map.queryRenderedFeatures([drawn.x, drawn.y], {layers: ['i']})).length};
            map.remove(); el.remove();
            return result;
        }, mode);
        check(`[${mode}] a map with pitch 85: queryRenderedFeatures finds an icon moved by icon-translate near the bottom of the view (#2021)`, near.drawn[0] > 260 && near.found === 1, JSON.stringify(near));
        // #2638: on a pitched map, the query box of an icon along a line adds `icon-padding` on the ground, as MapLibre GL JS
        // does, so it is flatter than the padding on the screen. MapLibre GL JS (20 x 20 icon, padding 10, zoom 4, pitch 60) hits
        // 39 x 17 pixels for the line far from the camera and 42 x 22 pixels for the line near it.
        const linePad = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:60'}));
            const line = (name, lat) => ({type: 'Feature', properties: {name}, geometry: {type: 'LineString', coordinates: [[-2, lat], [2, lat]]}});
            const map = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [line('far', 4), line('near', -2)]}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'symbol-placement': 'line', 'symbol-spacing': 1000, 'icon-image': 'sq', 'icon-allow-overlap': true, 'icon-padding': 10}}]}});
            map.addImage('sq', {width: 20, height: 20, data: new Uint8Array(20 * 20 * 4).fill(255)});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const hit = async (x, y, n) => (await map.queryRenderedFeatures([x, y], {layers: ['t']})).some(f => f.properties.name === n);
            const out = {};
            for (const [n, lat] of [['far', 4], ['near', -2]]) {
                const c = map.project([0, lat]);
                let f = null;
                for (let dy = -30; dy <= 30 && !f; dy += 2) for (let dx = -40; dx <= 40 && !f; dx += 2) if (await hit(c.x + dx, c.y + dy, n)) f = [c.x + dx, c.y + dy];
                if (!f) { out[n] = null; continue; }
                let x0 = f[0], x1 = f[0], y0 = f[1], y1 = f[1];
                while (await hit(x0 - 1, f[1], n)) x0--; while (await hit(x1 + 1, f[1], n)) x1++;
                while (await hit(f[0], y0 - 1, n)) y0--; while (await hit(f[0], y1 + 1, n)) y1++;
                out[n] = [x1 - x0 + 1, y1 - y0 + 1];
            }
            map.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] compat: the query box of a line icon on a pitched map adds icon-padding on the ground, as MapLibre GL JS (#2638)`,
            linePad.far && linePad.near && Math.abs(linePad.far[0] - 39) <= 1 && Math.abs(linePad.far[1] - 17) <= 1 && Math.abs(linePad.near[0] - 42) <= 1 && Math.abs(linePad.near[1] - 22) <= 1, JSON.stringify(linePad));
        // A vertical label (`text-writing-mode`) is found at a point inside its column, below and above the point of the
        // feature, and not beside the column (#1009). The text is 4 ideographs of 24 pixels: a column 24 wide and 96 tall.
        const column = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
            const map = new mod.Map({container: el, renderer, center: [0, 0], zoom: 4, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {name: 'v'}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': '地図地図', 'text-size': 24, 'text-writing-mode': ['vertical'], 'text-allow-overlap': true}}]}});
            await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const c = map.project([0, 0]), hit = async (dx, dy) => (await map.queryRenderedFeatures([c.x + dx, c.y + dy], {layers: ['t']})).length;
            const out = {below: await hit(0, 40), above: await hit(0, -40), beside: await hit(40, 0)};
            map.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] compat: queryRenderedFeatures finds a vertical label in its column and not beside it (#1009)`, column.below === 1 && column.above === 1 && column.beside === 0, JSON.stringify(column));
        // On a pitched map circle-translate moves the center of a circle in tile units for both anchors, as MapLibre GL JS
        // does: [0, 60] at pitch 60 draws the circle about 32 pixels below its point, not 60 (#644). The places are those
        // that MapLibre GL JS 5 draws (measured): (200, 232.4) at bearing 0 with `map` and at bearing 30 with
        // `viewport`, and (232, 227.5) at bearing 30 with `map`.
        const circles = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const [bearing, anchor] of [[0, 'map'], [30, 'map'], [30, 'viewport']]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:60'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [10, 45]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 6, 'circle-color': '#0000ff', 'circle-translate': [0, 60], 'circle-translate-anchor': anchor}}]};
                const map = new mod.Map({container: el, style, center: [10, 45], zoom: 5, pitch: 60, bearing, renderer, attributionControl: false});
                await new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
                const bmp = await createImageBitmap(await map.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data, k = bmp.width / 400;
                let sx = 0, sy = 0, n = 0;
                for (let i = 0; i < d.length; i += 4) if (d[i] < 60 && d[i + 2] > 200) { sx += (i / 4) % bmp.width; sy += Math.floor(i / 4 / bmp.width); n++; }
                const x = sx / n / k, y = sy / n / k, found = async (px, py) => (await map.queryRenderedFeatures([[px - 2, py - 2], [px + 2, py + 2]], {layers: ['c']})).length;
                out[`${bearing} ${anchor}`] = {drawn: [+x.toFixed(1), +y.toFixed(1)], atDrawn: await found(x, y)};
                map.remove(); el.remove();
            }
            return out;
        }, mode);
        const near1 = ([x, y], [ex, ey]) => Math.abs(x - ex) < 1.5 && Math.abs(y - ey) < 1.5;
        check(`[${mode}] a pitched map: circle-translate moves a circle in tile units for both anchors, as MapLibre GL JS, and queryRenderedFeatures finds it there (#644)`,
            near1(circles['0 map'].drawn, [200, 232.4]) && near1(circles['30 map'].drawn, [232, 227.5]) && near1(circles['30 viewport'].drawn, [200, 232.4]) && Object.values(circles).every(m => m.atDrawn === 1), JSON.stringify(circles));
        // A loaded Mercator map that switches to the globe waits for the cut tiles, and then draws the globe.
        const switched = await page.evaluate(async () => {
            const m = window.flatMap, t0 = performance.now();
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            m.setProjection({type: 'globe'});
            await new Promise(r => setTimeout(r, 50));
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await m.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const corner = c.getImageData(2, 2, 1, 1).data[3];
            m.setProjection({type: 'mercator'});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            return {corner, ms: Math.round(performance.now() - t0)};
        });
        check(`[${mode}] the globe: a loaded Mercator map switches to the globe once its tiles are cut, and draws the globe`, switched.corner === 0, JSON.stringify(switched));
        const zoomed = await page.evaluate(async () => {
            const g = window.globeMap; g.jumpTo({center: [10, 45], zoom: 12.5}); await new Promise(r => { g.once('idle', r); setTimeout(r, 15000); });
            const p = g.project([10.01, 45]), m = window.flatMap; m.jumpTo({center: [10, 45], zoom: 12.5});
            const q = m.project([10.01, 45]);
            for (const map of [g, m]) { const el = map.getContainer(); map.remove(); el.remove(); }
            return Math.hypot(p.x - q.x, p.y - q.y);
        });
        check(`[${mode}] the globe: a drag turns the globe as in MapLibre GL JS, and at zoom 12.5 the globe is Mercator`,
            Math.hypot(held[0] - 180.39, held[1] - 163.47) < 0.5 && Math.hypot(held[2] - 31.885, held[3] - 27.12) < 0.05 && Math.abs(held[4] - 1.332) < 0.005 && dragged.centre[0] !== 10 && zoomed < 1e-6, JSON.stringify({held, dragged, zoomed}));
        // The pointer moves of one frame are applied together in the frame, as in MapLibre GL JS 6.17 (served at /ml/):
        // a drag near the edge of the globe with four moves per frame ends where MapLibre ends (it ended 1.27 degrees
        // away when each move turned the globe alone, #479).
        const edgeDrag = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 45], zoom: 1.3, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const c = m.getCanvas(), frame = () => new Promise(r => requestAnimationFrame(() => r()));
            // (MapLibre GL JS reads mouse events, and this library reads pointer events.)
            const send = (type, [x, y]) => {
                const o = {bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window};
                c.dispatchEvent(lib === 'ml' ? new MouseEvent(type.replace('pointer', 'mouse'), o) : new PointerEvent(type, o));
            };
            const path = Array.from({length: 25}, (_, i) => [95 + i * 6, 200 - i * 3]);
            send('pointerdown', path[0]);
            await frame();
            for (let i = 1; i < path.length; i += 4) { for (const p of path.slice(i, i + 4)) send('pointermove', p); await frame(); }
            // (A pause before the release, so that the drag ends without inertia.)
            await new Promise(r => setTimeout(r, 300));
            send('pointerup', path[24]);
            await new Promise(r => { m.once('idle', r); setTimeout(r, 2000); });
            const out = m.getCenter().toArray();
            m.remove(); el.remove();
            return out;
        }, [lib, mode]).catch(e => [String(e)]);
        const edgeOurs = await edgeDrag('ours'), edgeMl = await edgeDrag('ml');
        check(`[${mode}] the globe: the pointer moves of one frame turn the globe once, and a drag near its edge ends where MapLibre GL JS ends (#479)`,
            edgeOurs.length === 2 && edgeMl.length === 2 && Math.hypot(edgeOurs[0] - edgeMl[0], edgeOurs[1] - edgeMl[1]) < 0.1, JSON.stringify({edgeOurs, edgeMl}));
        // A trackpad pinch (Ctrl + wheel with small deltas, one event in each frame) with the pointer 3 px inside the edge
        // of the globe at zoom 1 zooms in at each frame. The exact turn swung the center between 49° and 10° of latitude
        // from one frame to the next, and the zoom that keeps the size of the planet went down to 0.57 and back up by
        // 1.07 in one frame (#4121); MapLibre GL JS moves the center toward the place there instead.
        const edgeZoom = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 1, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            let x = 200;
            while (x < 400) { const p = m.project(m.unproject([x + 1, 200])); if (Math.hypot(p.x - x - 1, p.y - 200) > 1) break; x++; }
            const c = m.getCanvas(), r = c.getBoundingClientRect(), frame = () => new Promise(f => requestAnimationFrame(() => f()));
            const zooms = [m.getZoom()];
            for (let i = 0; i < 40; i++) {
                c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ctrlKey: true, deltaY: -3, deltaMode: 0, clientX: r.left + x - 3, clientY: r.top + 200}));
                await frame();
                zooms.push(m.getZoom());
            }
            for (let i = 0; i < 10; i++) { await frame(); zooms.push(m.getZoom()); }
            m.remove(); el.remove();
            const steps = zooms.slice(1).map((z, i) => z - zooms[i]);
            return {edge: x, start: zooms[0], end: zooms.at(-1), down: Math.min(...steps), up: Math.max(...steps)};
        }, mode);
        check(`[${mode}] the globe: a trackpad pinch at the edge of the globe at zoom 1 zooms in at each frame, without a jump of the zoom (#4121)`,
            edgeZoom.end > edgeZoom.start + 0.5 && edgeZoom.down > -0.01 && edgeZoom.up < 0.2, JSON.stringify(edgeZoom));
        // The same pinch goes on from the zoom on screen when its first frame gets several events, as on a page that is held up: it never
        // steps back, and it is as fast as in MapLibre GL JS (#5056). The end is read when the zoom has stopped.
        const edgeSteps = await page.evaluate(async renderer => {
            const out = {};
            for (const lib of ['ml', 'jr']) for (const first of [1, 5]) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer}, center: [10, 30], zoom: 1, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                const c = m.getCanvas(), r = c.getBoundingClientRect(), frame = () => new Promise(f => requestAnimationFrame(() => f())), zooms = [m.getZoom()];
                for (let i = 0; i < 7; i++) {
                    for (let k = i ? 1 : first; k > 0; k--) c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ctrlKey: true, deltaY: -3, deltaMode: 0, clientX: r.left + 345, clientY: r.top + 200}));
                    await frame();
                    zooms.push(m.getZoom());
                }
                for (let still = 0; still < 30;) { await frame(); zooms.push(m.getZoom()); still = zooms.at(-1) === zooms.at(-2) ? still + 1 : 0; }
                m.remove(); el.remove();
                out[lib + first] = {end: +zooms.at(-1).toFixed(4), down: +Math.min(...zooms.slice(1).map((z, i) => z - zooms[i])).toFixed(4)};
            }
            return out;
        }, mode);
        check(`[${mode}] the globe: a trackpad pinch at its edge has no step back after a frame with five events, and ends within 0.02 of the zoom of MapLibre GL JS (#5056)`,
            [1, 5].every(n => edgeSteps['jr' + n].down > -0.001 && edgeSteps['jr' + n].end > 1.1 && Math.abs(edgeSteps['jr' + n].end - edgeSteps['ml' + n].end) < 0.02), JSON.stringify(edgeSteps));
        // The smallest zoom falls with the latitude, so that the smallest planet has one size on the screen, as in MapLibre GL JS
        // (#5885): each kind of move ends there, and a change to Mercator right after it comes back to the limits of Mercator. (The
        // button to zoom out is disabled there. In MapLibre GL JS 6.23 it is disabled only at the equator.)
        const lowest = await page.evaluate(async renderer => {
            const out = {}, wait = n => new Promise(f => setTimeout(f, n));
            for (const lib of ['ml', 'jr']) {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer}, center: [10, 0], zoom: 1, minZoom: 0, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                m.addControl(new mod.NavigationControl());
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                const c = m.getCanvas(), r = c.getBoundingClientRect(), z = () => +m.getZoom().toFixed(3), end = go => new Promise(f => { m.once('moveend', () => f(z())); go(); setTimeout(() => f('no moveend'), 10000); });
                for (const lat of [0, 30, -60]) {
                    const o = out[lib + lat] = {}, from = () => m.jumpTo({center: [10, lat], zoom: 0.5});
                    from(); m.jumpTo({zoom: -3}); o.jump = z();
                    await wait(100); if (lib !== 'ml') o.off = el.querySelector('.maplibregl-ctrl-zoom-out').disabled;
                    from(); o.ease = await end(() => m.easeTo({zoom: -3, duration: 100}));
                    from(); o.fly = await end(() => m.flyTo({center: [40, lat / 2], zoom: -3, duration: 100}));
                    from(); await wait(300);
                    for (let still = 0, was; still < 20; still = Math.abs(was - (was = m.getZoom())) < 1e-5 ? still + 1 : 0) {
                        if (!still) c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY: 100.006103515625, deltaMode: 0, clientX: r.left + 200, clientY: r.top + 200}));
                        await wait(20);
                    }
                    o.wheel = z();
                    from(); m.setMinZoom(1); o.raised = z(); m.setMinZoom(0);
                    m.jumpTo({center: [10, lat], zoom: -3}); m.setProjection({type: 'mercator'}); await wait(300); o.mercator = z(); m.setProjection({type: 'globe'}); await wait(300);
                }
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] the globe: each kind of move ends at the smallest zoom that MapLibre GL JS has at the latitude, and the button to zoom out is disabled there (#5885)`,
            [0, 30, -60].every(lat => { const {off, ...jr} = lowest['jr' + lat], ml = lowest['ml' + lat]; return off && Object.keys(ml).every(k => Math.abs(jr[k] - ml[k]) < 0.003); }) && lowest.jr30.jump < -0.2 && lowest['jr-60'].wheel < -0.99, JSON.stringify(lowest));
        // Two fingers on the globe move the camera once for each touch move, around the center of both, as in MapLibre GL JS (#5894): a
        // pinch or a turn about the middle of the map keeps its center, and it went toward the equator before. (The cameras are those of
        // MapLibre GL JS 6.23.1 for the same touches in Chromium: zoom, longitude, latitude, bearing.)
        const fingers = {
            in: [0.4125, 10, 30, 0], out: [4.5875, 10, 30, 0], turn: [2.5, 10, 30, -72.1927], pan: [2.3934, -0.3975, 36.4513, 0],
            corner: [4.02, 3.6146, 34.1178, 0], all: [3.6789, 7.3424, 26.9689, -34.3775], rest: [3.822, 9.0551, 29.9983, 0],
            // (Away from the middle, the globe turns about its center until the fingers also zoom, #5914.)
            away: [2.5, 10, 30, -34.3775], awayZoom: [2.9915, 7.6933, 35.7392, -34.3775],
        };
        const touched = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, wait = n => new Promise(f => setTimeout(f, n));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2.5, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const c = m.getCanvas(), r = c.getBoundingClientRect(), send = (type, id, [x, y]) => c.dispatchEvent(new PointerEvent(type, {pointerId: id, pointerType: 'touch', isPrimary: id === 41, clientX: r.left + x, clientY: r.top + y, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true}));
            // The two fingers at step i of 10, from the center of both, half their distance and their angle.
            const two = (x, y, d, a = 0) => [[x - d * Math.cos(a), y - d * Math.sin(a)], [x + d * Math.cos(a), y + d * Math.sin(a)]];
            const ways = {
                in: i => two(200, 200, 170 - 13 * i), out: i => two(200, 200, 40 + 13 * i), turn: i => two(200, 200, 90, 0.14 * i), pan: i => two(150 + 8 * i, 180 + 6 * i, 60),
                corner: i => two(130, 140, 30 + 6 * i, 0.6), all: i => two(180 + 4 * i, 220 - 3 * i, 50 + 6 * i, 0.1 * i), rest: i => [[160 - 8 * Math.min(i, 5), 200], [240 + 8 * i, 200]],
                away: i => two(120, 130, 60, 0.1 * i), awayZoom: i => two(120, 130, 60 + 6 * Math.max(0, i - 5), 0.1 * i),
            };
            for (const [name, at] of Object.entries(ways)) {
                m.jumpTo({center: [10, 30], zoom: 2.5, bearing: 0}); await wait(60);
                at(0).forEach((p, k) => send('pointerdown', 41 + k, p));
                for (let i = 1; i <= 10; i++) { at(i).forEach((p, k) => { if (String(p) !== String(at(i - 1)[k])) send('pointermove', 41 + k, p); }); await new Promise(requestAnimationFrame); }
                await wait(300);
                out[name] = [m.getZoom(), m.getCenter().lng, m.getCenter().lat, m.getBearing()].map(v => +v.toFixed(4));
                at(10).forEach((p, k) => send('pointerup', 41 + k, p)); await wait(60);
            }
            // One finger moves alone, and then both move. A browser sends the `pointermove` of each finger that moved, here the second
            // finger first, and one `touchmove` after them. `lags`: the frames from a touch move to its `zoom`.
            const lags = {}, log = [], ends = {};
            let frames = 0, sent = 0, on = true;
            const tick = () => { frames++; if (on) requestAnimationFrame(tick); };
            requestAnimationFrame(tick);
            m.on('zoom', () => { const p = m.project([10, 30]); log.push([frames - sent, Math.hypot(p.x - 200, p.y - 200)]); });
            for (const [name, at] of Object.entries({alone: i => [[160 - (i && 1) - 8 * Math.max(0, i - 1), 200], [240 + 8 * Math.max(0, i - 1), 200]], rests: i => [[160, 200], [220 + 6 * i, 200]]})) {
                m.jumpTo({center: [10, 30], zoom: 2.5, bearing: 0}); await wait(60);
                log.length = 0;
                at(0).forEach((p, k) => send('pointerdown', 41 + k, p));
                for (let i = 1; i <= 16; i++) {
                    await new Promise(requestAnimationFrame); await wait(0);
                    sent = frames;
                    for (const k of [1, 0]) if (String(at(i)[k]) !== String(at(i - 1)[k])) send('pointermove', 41 + k, at(i)[k]);
                    c.dispatchEvent(new Event('touchmove', {bubbles: true, cancelable: true}));
                    await new Promise(requestAnimationFrame);
                }
                await wait(300);
                lags[name] = log.map(l => l[0]).join('');
                ends[name] = [m.getZoom(), m.getCenter().lng, m.getCenter().lat, Math.max(...log.map(l => l[1]))].map(v => +v.toFixed(4));
                at(16).forEach((p, k) => send('pointerup', 41 + k, p)); await wait(60);
            }
            on = false;
            // One finger rests from the start, in both projections: the other one moves by 6 and by 2 px in each touch move, and toward it.
            // `late`: a tilt whose second finger starts after 12 px. `tap`: a tap of two fingers that moves by 6 px.
            // `slant`: a tilt with the fingers at a slant that rest for 150 ms after one of them has moved by 1 px.
            const rests = {}, resting = {fast: i => [[160, 200], [220 + 6 * i, 200]], slow: i => [[180, 200], [220 + 2 * i, 200]], closer: i => [[100, 200], [300 - 6 * i, 200]], late: i => [[150, 260 - 3 * i], [250, 260 - 3 * Math.max(0, i - 4)]], tap: i => [[150, 200], [250, 200 + Math.min(6, 2 * i)]], slant: i => [[156, 236 - 16 * Math.max(0, i - 1)], [244, 284 - (i && 1) - 16 * Math.max(0, i - 1)]]};
            for (const type of ['globe', 'mercator']) {
                m.setProjection({type});
                for (const [name, at] of Object.entries(resting)) {
                    m.jumpTo({center: [10, 30], zoom: 2.5, bearing: 0, pitch: 0}); await wait(60);
                    const steps = {fast: 16, slow: 30, closer: 10, late: 20, tap: 3, slant: 7}[name];
                    at(0).forEach((p, k) => send('pointerdown', 41 + k, p));
                    for (let i = 1; i <= steps; i++) {
                        at(i).forEach((p, k) => { if (String(p) !== String(at(i - 1)[k])) send('pointermove', 41 + k, p); });
                        c.dispatchEvent(new Event('touchmove', {bubbles: true, cancelable: true}));
                        if (name !== 'tap') await new Promise(requestAnimationFrame);
                        if (name === 'slant' && i === 1) await wait(150);
                    }
                    if (name !== 'tap') await wait(300);
                    const held = [m.getZoom(), m.getPitch()];
                    at(steps).forEach((p, k) => send('pointerup', 41 + k, p));
                    if (name === 'tap') { for (let i = 0; i < 100 && m.getZoom() > 1.501; i++) await wait(50); held[0] = m.getZoom(); }
                    await wait(60);
                    (rests[type] ??= {})[name] = held.map(v => +v.toFixed(4));
                }
            }
            // A pinch about a point near the visible edge, where each step of a zoom takes another way than one large step.
            const edges = {};
            m.setProjection({type: 'globe'});
            for (const [name, [camera, at]] of Object.entries({
                side: [{center: [10, 0], zoom: 0.7}, i => two(280, 280, 20 + 2 * i)], bottom: [{center: [10, 45], zoom: 0.7, bearing: 40}, i => two(212, 352, 20 + 2 * i)],
                out: [{center: [10, 45], zoom: 1.5}, i => two(100, 100, 48 - 2 * i)], pole: [{center: [10, -65], zoom: 0.7, bearing: 40}, i => two(120, 188, 48 - 2 * i)],
            })) {
                m.jumpTo({bearing: 0, pitch: 0, ...camera}); await wait(60);
                at(0).forEach((p, k) => send('pointerdown', 41 + k, p));
                for (let i = 1; i <= 14; i++) { at(i).forEach((p, k) => send('pointermove', 41 + k, p)); c.dispatchEvent(new Event('touchmove', {bubbles: true, cancelable: true})); await new Promise(requestAnimationFrame); }
                await wait(300);
                edges[name] = [m.getZoom(), m.getCenter().lng, m.getCenter().lat].map(v => +v.toFixed(4));
                at(14).forEach((p, k) => send('pointerup', 41 + k, p)); await wait(60);
            }
            // A third finger lands during a pinch with a turn and during a tilt, moves alone, and lifts before the others.
            const third = {};
            for (const [name, at] of Object.entries({turn: i => two(200, 200, 50 + 5 * i, .08 * i), tilt: i => [[150, 260 - 6 * i], [250, 260 - 6 * i]]})) {
                m.jumpTo({center: [10, 30], zoom: 2.5, bearing: 0, pitch: 0}); await wait(60);
                at(0).forEach((p, k) => send('pointerdown', 41 + k, p));
                for (let i = 1; i <= 12; i++) {
                    if (i === 6) send('pointerdown', 43, [330, 330]);
                    if (i === 8) send('pointermove', 43, [330, 320]);
                    if (i === 10) send('pointerup', 43, [330, 320]);
                    at(i).forEach((p, k) => send('pointermove', 41 + k, p)); c.dispatchEvent(new Event('touchmove', {bubbles: true, cancelable: true})); await new Promise(requestAnimationFrame);
                }
                await wait(300);
                third[name] = [m.getZoom(), m.getBearing(), m.getPitch()].map(v => +v.toFixed(4));
                at(12).forEach((p, k) => send('pointerup', 41 + k, p)); await wait(60);
            }
            m.remove(); el.remove();
            return {...out, lags, ends, rests, edges, third};
        }, mode);
        // (In MapLibre GL JS each touch move is drawn in the next frame, and the center goes 1.48 px away. Before, the changes came a frame late
        // and one finger at a time after the first finger had moved alone: 3.3 px, and the pinch ended at 10.0199, 29.9946.)
        check(`[${mode}] the globe: after one finger has moved alone, a pinch still moves the camera once for each touch move (#5894)`,
            touched.ends.alone.every((n, i) => Math.abs(n - [4.4866, 9.9535, 30, 1.48][i]) < 0.01), JSON.stringify(touched.ends));
        // (The zoom of MapLibre GL JS 6.23.1 for the same touches. The part before the gesture was decided was lost: `fast` ended at 3.2011.)
        check(`[${mode}] a pinch where one finger rests from the start keeps its beginning, a late second finger and a slanted pair tilt, and a tap of two fingers zooms out (#5913)`,
            ['globe', 'mercator'].every(type => Object.entries({fast: [3.8785, 0], slow: [3.7515, 0], closer: [2.0747, 0], late: [2.5, 27], tap: [1.5, 0], slant: [2.5, 48.25]}).every(([k, v]) => v.every((n, i) => Math.abs(touched.rests[type][k][i] - n) < 0.01))), JSON.stringify(touched.rests));
        // (The cameras of MapLibre GL JS 6.23.1 for the same touches. The moves before the gesture was decided came as one step: `bottom` ended at -6.3.)
        check(`[${mode}] the globe: a pinch near the visible edge or a pole ends at the camera of MapLibre GL JS (#5915)`,
            Object.entries({side: [1.8183, 45.4496, -25.2413], bottom: [2.4627, -12.0593, 1.2721], out: [0.4327, 46.9833, 39.0922], pole: [-2.7941, 31.0461, -85.5739]}).every(([k, v]) => v.every((n, i) => Math.abs(touched.edges[k][i] - n) < 0.01)), JSON.stringify(touched.edges));
        // (The zoom, the bearing and the pitch of MapLibre GL JS 6.23.1. The third finger stopped the gesture: the tilt ended at 15.)
        check(`[${mode}] a third finger does not stop a pinch, a turn or a tilt of the first two (#5961)`,
            Object.entries({turn: [3.6375, -27.502, 0], tilt: [2.5, 0, 36]}).every(([k, v]) => v.every((n, i) => Math.abs(touched.third[k][i] - n) < 0.01)), JSON.stringify(touched.third));
        if (mode === 'main') check(`[${mode}] a pinch is drawn in the frame after the touch move, also when one finger rests (#5894)`, /^1{8,}$/.test(touched.lags.alone) && /^1{8,}$/.test(touched.lags.rests), JSON.stringify(touched.lags));
        check(`[${mode}] the globe: a pinch, a turn and a pan of two fingers end at the camera of MapLibre GL JS, and a pinch or a turn keeps the center until it zooms away from the middle (#5894, #5914)`,
            Object.entries(fingers).every(([k, v]) => v.every((n, i) => Math.abs(touched[k][i] - n) < 0.01)), JSON.stringify(touched));
        // On the open part of the globe the same pinch keeps the place under the pointer, as MapLibre GL JS does: also
        // with a pitch and a bearing. (A change of zoom for the latitude after the turn moved the place by 15 and 21 px.)
        const keptPlace = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, 30], zoom: 1, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const c = m.getCanvas(), r = c.getBoundingClientRect(), frame = () => new Promise(f => requestAnimationFrame(() => f())), out = {};
            for (const [name, camera, [x, y]] of [['zoom 1', {zoom: 1}, [200, 140]], ['zoom 3, pitch 45, bearing 60', {zoom: 3, pitch: 45, bearing: 60}, [100, 120]]]) {
                m.jumpTo({center: [10, 30], bearing: 0, pitch: 0, ...camera});
                await new Promise(f => setTimeout(f, 300));
                const place = m.unproject([x, y]), zoom = m.getZoom();
                for (let i = 0; i < 40; i++) {
                    c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ctrlKey: true, deltaY: -3, deltaMode: 0, clientX: r.left + x, clientY: r.top + y}));
                    await frame();
                }
                await new Promise(f => setTimeout(f, 300));
                const p = m.project(place);
                out[name] = {zoomed: +(m.getZoom() - zoom).toFixed(3), off: +Math.hypot(p.x - x, p.y - y).toFixed(2)};
            }
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] the globe: a trackpad pinch on the open globe keeps the place under the pointer within 1 px, also with a pitch and a bearing (#4121)`,
            Object.values(keptPlace).every(k => k.zoomed > 0.5 && k.off < 1), JSON.stringify(keptPlace));
        // A pinch around a place past 85.05° of latitude (-85.19 here) zooms in at each frame and keeps the place under the
        // pointer, as MapLibre GL JS does (+0.018 in each frame, the center to -84.09). The turn measured the place through
        // Mercator, which ends at 85.05°: the first frame pulled the center to the clamp and dropped the zoom by 0.256 (#4132).
        const pastClamp = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
            const m = new mod.Map({container: el, renderer, center: [10, -84], zoom: 2.5, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const c = m.getCanvas(), r = c.getBoundingClientRect(), frame = () => new Promise(f => requestAnimationFrame(() => f()));
            const place = m.unproject([120, 300]), zooms = [m.getZoom()];
            for (let i = 0; i < 6; i++) {
                c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ctrlKey: true, deltaY: -3, deltaMode: 0, clientX: r.left + 120, clientY: r.top + 300}));
                await frame(); await frame();
                zooms.push(m.getZoom());
            }
            await new Promise(f => setTimeout(f, 300));
            const p = m.project(place), out = {placeLat: +place.lat.toFixed(3), down: Math.min(...zooms.slice(1).map((z, i) => z - zooms[i])), zoomed: +(m.getZoom() - zooms[0]).toFixed(3), lat: +m.getCenter().lat.toFixed(3), off: +Math.hypot(p.x - 120, p.y - 300).toFixed(2)};
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] the globe: a pinch around a place past 85.05° zooms in at each frame and keeps the place under the pointer (#4132)`,
            pastClamp.placeLat < -85.06 && pastClamp.down > -0.01 && pastClamp.zoomed > 0.05 && pastClamp.lat > -85 && pastClamp.off < 1, JSON.stringify(pastClamp));
        // A flat projection keeps the world in view as Mercator does, on a map as tall as a phone. A drag down by 200 px
        // at zoom 0 and 1, by mouse and by touch, leaves the zoom as it is (#2816: it went to -2, and the world grew). A
        // zoom out by wheel and by pinch from zoom 2, several times and after a pan, ends with the world as small as at
        // minZoom at the equator (#2815: the center went toward a pole, where the world at minZoom is up to 11 times as large).
        {
            await page.evaluate(async renderer => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:390px;height:680px;z-index:99'}));
                const m = window.flatLow = new mod.Map({container: el, renderer, center: [10, 30], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'equal-earth'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                window.flatLowWheels = 0;
                el.addEventListener('wheel', () => window.flatLowWheels++, {capture: true});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            }, mode);
            const cdp = browserName === 'chromium' && await page.context().newCDPSession(page);
            const rest = async () => { await page.waitForTimeout(300); await page.waitForFunction(() => !window.flatLow.isMoving(), null, {polling: 50, timeout: 10000}); };
            const state = () => page.evaluate(() => [+window.flatLow.getZoom().toFixed(3), +window.flatLow.getCenter().lat.toFixed(2)]);
            const jump = zoom => page.evaluate(zoom => window.flatLow.jumpTo({center: [10, 30], zoom}), zoom);
            const touch = async (from, to) => {
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: from(0)});
                for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: to(i / 10)}); await page.waitForTimeout(16); }
                await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
            };
            const drags = {};
            for (const zoom of [0, 1]) for (const by of cdp ? ['mouse', 'touch'] : ['mouse']) {
                await jump(zoom); await rest();
                const before = await state();
                if (by === 'mouse') { await page.mouse.move(195, 240); await page.mouse.down(); await page.mouse.move(195, 440, {steps: 10}); await page.mouse.up(); }
                else await touch(() => [{x: 195, y: 240}], t => [{x: 195, y: 240 + 200 * t}]);
                await rest();
                drags[`${by} at zoom ${zoom}`] = [before, await state()];
            }
            // A turn of the wheel by n steps over a point near the top, which moved the center toward the south pole. In Firefox
            // `mouse.wheel` returns before the page has the event (Juggler sends it and does not wait), so the turn waits until
            // the map has all of its events, and then for the end of the zoom (#3058).
            const turn = async n => {
                const before = await page.evaluate(() => window.flatLowWheels);
                await page.mouse.move(195, 60);
                for (let i = 0; i < n; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(30); }
                await page.waitForFunction(k => window.flatLowWheels >= k, before + n, {polling: 20, timeout: 10000}).catch(() => {});
                await rest();
            };
            const pan = async () => { await page.mouse.move(195, 340); await page.mouse.down(); await page.mouse.move(235, 400, {steps: 5}); await page.mouse.up(); await rest(); };
            const outs = {};
            for (const by of cdp ? ['wheel', 'pinch'] : ['wheel']) {
                await jump(2); await rest();
                outs[by] = [];
                for (let k = 0; k < 3; k++) {
                    // (15 steps zoom out by 4.28 levels when each step has a frame of its own, but less when several steps
                    // arrive in one frame, as in MapLibre GL JS: 1, 7 and 7 steps in three frames zoom out by 2.16 levels. So
                    // the wheel turns on, 5 steps at a time, until the zoom is at minZoom or stops changing; #3058.)
                    if (by === 'wheel') {
                        await turn(15);
                        for (let more = 0; more < 4; more++) { const [z] = await state(); if (z <= -2) break; await turn(5); if ((await state())[0] === z) break; }
                    } else for (let i = 0; i < 3; i++) { await touch(() => [{x: 45, y: 340, id: 1}, {x: 345, y: 340, id: 2}], t => [{x: 45 + 130 * t, y: 340, id: 1}, {x: 345 - 130 * t, y: 340, id: 2}]); await rest(); }
                    await rest();
                    outs[by].push(await state());
                    await pan();
                }
            }
            await page.evaluate(() => { const el = window.flatLow.getContainer(); window.flatLow.remove(); el.remove(); });
            check(`[${mode}] Equal Earth: a drag down at zoom 0 and 1 does not change the zoom (#2816)`, Object.values(drags).every(([a, b]) => Math.abs(a[0] - b[0]) < 0.01), JSON.stringify(drags));
            // (The world has the size of minZoom at the equator: a radius has 2 ** zoom / cos(lat) times the pixels of zoom 0.)
            check(`[${mode}] Equal Earth: a zoom out by wheel and by pinch reaches minZoom and the smallest world each time, also after a pan (#2815)`,
                Object.values(outs).every(s => s.every(([zoom, lat]) => zoom === -2 && Math.abs(Math.log2(Math.cos(lat * Math.PI / 180))) < 0.01)), JSON.stringify(outs));
        }
        // A drag of 200 px in one pointer move on an Equal Earth map: at zoom 4 the place under the pointer at the start ends
        // under it. At zoom 0 the world is less tall than the view and the center stays at the equator, so a diagonal drag
        // moves the map along the equator only, and the place ends near the x of the pointer. A move that the place could
        // not follow whole left the center where it was (#2819; WebKit sends the moves of `steps` in one frame).
        {
            const long = {}, landed = {};
            // (Firefox on the macOS runner shows 592 of the 700 px of the page, because its window does not fit the screen of
            // 1024 x 768. Playwright then scrolls the window to the point of each event, and the first move to a point that
            // needs a scroll reaches the page 108 px off: the drag to 341,59 arrived at 341,167 after a pointer near the
            // bottom (#4225). The pointer first goes to the end of the drag, until the page has seen it there.)
            await page.evaluate(() => { window.longSeen = null; addEventListener('pointermove', e => { window.longSeen = [e.clientX, e.clientY]; }, true); });
            const seenAt = (x, y) => page.evaluate(([x, y]) => window.longSeen?.[0] === x && window.longSeen?.[1] === y, [x, y]);
            const moveTo = async (x, y) => { for (let i = 0; i < 3 && !(await seenAt(x, y)); i++) { await page.mouse.move(x, y); await page.waitForFunction(([x, y]) => window.longSeen?.[0] === x && window.longSeen?.[1] === y, [x, y], {timeout: 1000}).catch(() => {}); } };
            for (const [zoom, x1, y1] of [[4, 341, 59], [4, 200, 400], [0, 341, 341], [0, 59, 59]]) {
                await page.evaluate(async ([renderer, zoom]) => {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:99'}));
                    const m = window.longDrag = new mod.Map({container: el, renderer, center: [10, 30], zoom, attributionControl: false, fadeDuration: 0, style: {version: 8, projection: {type: 'equal-earth'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                    window.longPlace = m.unproject([200, 200]);
                }, [mode, zoom]);
                await moveTo(x1, y1); await moveTo(200, 200);
                await page.mouse.down(); await page.mouse.move(x1, y1);
                await page.waitForFunction(([x1, y1]) => { const p = window.longDrag.project(window.longPlace); return Math.abs(p.x - 200) > 2 || Math.abs(p.y - 200) > 2; }, [x1, y1], {polling: 'raf', timeout: 3000}).catch(() => {});
                landed[`${x1},${y1}`] = await page.evaluate(() => window.longSeen);
                await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
                long[`zoom ${zoom} to ${x1},${y1}`] = await page.evaluate(() => { const p = window.longDrag.project(window.longPlace); return [+p.x.toFixed(1), +p.y.toFixed(1)]; });
                await page.mouse.up();
                await page.evaluate(() => { const el = window.longDrag.getContainer(); window.longDrag.remove(); el.remove(); });
            }
            // (The page must have seen the move of the drag where it was sent: `landed` names a move that the browser put elsewhere.)
            check(`[${mode}] Equal Earth: a drag of 200 px in one pointer move moves the map, and the place under the pointer follows it as far as the world allows (#2819)`,
                Object.entries(landed).every(([k, at]) => k === String(at)) &&
                Object.entries(long).every(([k, [x, y]]) => { const [z, x1, y1] = k.match(/[\d.]+/g).map(Number); return z === 4 ? Math.hypot(x - x1, y - y1) < 3 : Math.abs(x - x1) < 30; }), JSON.stringify({...long, landed}));
        }
        // An animation about a place keeps the size of the globe, as in MapLibre GL JS 6.23.1 (`end`: its zoom and center). Before, each frame
        // gave the globe the size of the zoom at another latitude: the center went to and fro, and the end depended on the times of the frames.
        {
            const cases = [
                // [center, zoom, to, around, end]
                [[10, 20], 2.5, 1.5, [70, 10], [0.761, -12.676, 55.739]], [[0, 65], 0.8, 1.8, [70, 10], [2.978, 46.667, 16.963]], [[10, -40], 1.5, 0.5, [30, 0], [-1.723, 0.814, -80.557]],
            ];
            const got = await page.evaluate(async ([mode, cases]) => {
                const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px'}));
                const m = new Map({container: el, renderer: mode, center: [10, 20], zoom: 1.5, minZoom: -2, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('idle', r));
                const out = [], cam = () => [m.getZoom(), m.getCenter().lng, m.getCenter().lat].map(v => +v.toFixed(3)), way = (a, b) => Math.hypot(((b[1] - a[1] + 540) % 360 + 360) % 360 - 180, b[2] - a[2]);
                for (const [center, zoom, to, around] of cases) for (const duration of [150, 330]) {
                    m.jumpTo({center, zoom});
                    await new Promise(r => { m.once('render', r); m.triggerRepaint(); });
                    const at = [cam()], move = () => at.push(cam());
                    m.on('move', move);
                    await new Promise(r => { m.once('moveend', r); m.zoomTo(to, {around, duration}); });
                    m.off('move', move);
                    // (`extra`: the way of the center, longer than the straight line, in degrees.)
                    out.push({end: at.at(-1), extra: Math.round(at.reduce((s, v, i) => s + (i ? way(at[i - 1], v) : 0), 0) - way(at[0], at.at(-1)))});
                }
                m.remove(); el.remove();
                return out;
            }, [mode, cases]).catch(e => String(e));
            check(`[${mode}] the globe: zoomTo with around moves the center in one direction, and ends at the camera of MapLibre GL JS at any speed (#5979)`,
                Array.isArray(got) && got.every((g, i) => g.extra < 10 && g.end.every((v, j) => Math.abs(v - cases[i >> 1][4][j]) < 0.05)), JSON.stringify(got));
        }
        // importScriptInWorkers on a page whose tile workers have started and have no map yet (#5156): the style of the map
        // is held until the script has run, so the code of the projections loads after the workers and before their first map.
        {
            const own = await browser.newPage({viewport: {width: 600, height: 400}});
            await own.route('**/blank-5156.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><div id="map" style="width:400px;height:300px"></div>'}));
            let release;
            const held = new Promise(r => release = r);
            await own.route('**/held-5156.json', async r => { await held; await r.fulfill({json: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}}).catch(() => {}); });
            await own.goto(`${origin}/blank-5156.html`);
            // (One tile worker, and one more worker for the engine where the page can give a canvas to a worker. That worker
            // starts also where it cannot use WebGL, as in WebKit on Linux, and the map then draws on the main thread, #5199.
            // `imported` counts the workers that ran the script: importScriptInWorkers also resolves when it asked none.)
            const late = await own.evaluate(async mode => {
                const all = mode === 'worker' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype && typeof OffscreenCanvas !== 'undefined' ? 2 : 1;
                let started = 0, imported = 0;
                window.Worker = class extends Worker { constructor(...a) { super(...a); this.addEventListener('message', e => { if (e.data?.type === 'hello') started++; if (e.data?.imported && !e.data.error) imported++; }); } };
                const {configure, createMap, importScriptInWorkers} = await import('/dist/map-jr-gl.js');
                configure({tileWorkers: 1});
                window.lateMap = createMap('map', {renderer: mode, style: '/held-5156.json'});
                for (let i = 0; i < 400 && started < all; i++) await new Promise(r => setTimeout(r, 50));
                const script = URL.createObjectURL(new Blob(['self.setProjectionHandler(() => null);'], {type: 'text/javascript'}));
                const ran = await importScriptInWorkers(script).then(() => 'ran', e => String(e.message));
                return {all, started, imported, script: ran};
            }, mode).catch(e => ({error: String(e)}));
            release();
            await own.close();
            check(`[${mode}] importScriptInWorkers runs its script in tile workers that started before the code of projections loaded and have no map yet (#5156)`,
                late.started === late.all && late.imported === 1 && late.script === 'ran', JSON.stringify(late));
        }
        // A file `.mjs` needs no `blob:` in the policy of the page (#5473).
        {
            const own = await browser.newPage({viewport: {width: 600, height: 400}});
            await own.route('**/blank-5473.html', r => r.fulfill({contentType: 'text/html', headers: {'Content-Security-Policy': "worker-src 'self'; script-src 'self'"}, body: '<!doctype html><div id="map" style="width:400px;height:300px"></div>'}));
            // (A worker has the policy of its own file, which a server sends with each file.)
            await own.route('**/dist/map-jr-gl-worker*.js*', async r => { const response = await r.fetch(); await r.fulfill({response, headers: {...response.headers(), 'content-security-policy': "worker-src 'self'; script-src 'self'"}}); });
            await own.route('**/module-5473.mjs', r => r.fulfill({contentType: 'text/javascript', body: "new BroadcastChannel('5473').postMessage(1); export {};"}));
            await own.goto(`${origin}/blank-5473.html`);
            const module = await own.evaluate(async mode => {
                const {createMap, importScriptInWorkers} = await import('/dist/map-jr-gl.js');
                let ran = 0, blobs = 0;
                new BroadcastChannel('5473').onmessage = () => ran++;
                document.addEventListener('securitypolicyviolation', e => { if (e.blockedURI === 'blob') blobs++; });
                const map = createMap('map', {renderer: mode, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await map.once('idle');
                const answer = await importScriptInWorkers('/module-5473.mjs').then(() => 'ran', e => String(e.message));
                for (let i = 0; i < 100 && !ran; i++) await new Promise(r => setTimeout(r, 50));
                map.destroy();
                return {answer, ran: ran > 0, refused: blobs > 0};
            }, mode).catch(e => ({error: String(e)}));
            await own.close();
            check(`[${mode}] importScriptInWorkers runs a file .mjs under a policy without blob: (#5473)`, module.answer === 'ran' && module.ran, JSON.stringify(module));
        }
        // When the library's own file for projections does not load, importScriptInWorkers rejects with the message about that
        // file, and does not blame the script of the user, which has not run (#5321).
        {
            const own = await browser.newPage({viewport: {width: 600, height: 400}});
            await own.route('**/blank-5321.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><div id="map" style="width:400px;height:300px"></div>'}));
            await own.route('**/map-jr-gl-worker-crs*.js*', r => r.fulfill({status: 404, body: ''}));
            await own.goto(`${origin}/blank-5321.html`);
            const said = await own.evaluate(async mode => {
                const {createMap, importScriptInWorkers} = await import('/dist/map-jr-gl.dev.js');
                const map = createMap('map', {renderer: mode, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => map.state.subscribe(s => s.loaded, v => v && r()));
                const run = code => importScriptInWorkers(URL.createObjectURL(new Blob([code], {type: 'text/javascript'}))).then(() => 'ran', e => String(e.message));
                return run('self.setProjectionHandler(() => null);');
            }, mode).catch(e => String(e));
            await own.close();
            check(`[${mode}] importScriptInWorkers names the file of the library that did not load, and not the script of the user (#5321)`,
                said.startsWith('[map-jr-gl] E31846 ') && said.includes('worker-crs') && !said.includes('E71729'), said);
        }
        // A projection of addProjection without a tile grid (#2825), Mollweide in meters with the radius of proj4, on a page
        // of its own (the registry is per page). The map renders in the mode that it asks for: in a worker, the handler of a
        // script of importScriptInWorkers makes the converter from the `definition`. It draws its outline (the ellipse
        // x² / 8 + y² / 2 = 1 in units of the radius), a circle where `project` puts it, and `project` gives the point of
        // `forward`, which `unproject` takes back. A projection without `definition`, or one that the handler refuses,
        // moves a map in a worker to the main thread with E798. GLSL that does not compile writes E42825 with the log of
        // the compiler of the map, and that map draws Mercator.
        {
            const own = await browser.newPage({viewport: {width: 1000, height: 700}}), said = [];
            // (Playwright's Firefox gives `m.text()` of a logged Error as only "Error", while the console of Firefox shows the message: read the Error of each argument, #3013.)
            own.on('console', async m => {
                if (m.type() !== 'error' && m.type() !== 'warning') return;
                const parts = await Promise.all(m.args().map(a => a.evaluate(v => v instanceof Error ? v.message : String(v)).catch(() => '')));
                said.push(parts.join(' ') || m.text());
            });
            await own.goto(`${origin}/?renderer=${mode}`);
            const fixture = await import('../fixtures/mollweide.mjs'), handler = fixture.mollweideHandler();
            const mollweide = readFileSync(new URL('../fixtures/mollweide.mjs', import.meta.url), 'utf8').replace('export const MOLLWEIDE =', 'window.MOLLWEIDE =').replace(/export const mollweideHandler[\s\S]*$/, '');
            const flat = await own.evaluate(async ([renderer, fixture, handler]) => {
                (0, eval)(fixture);
                const {createMap, addProjection, importScriptInWorkers} = await import('/dist/map-jr-gl.js'), r = v => Math.round(v * 1000) / 1000, M = window.MOLLWEIDE;
                addProjection(M);
                const script = URL.createObjectURL(new Blob([handler], {type: 'text/javascript'}));
                await importScriptInWorkers(script);
                addProjection({...M, name: 'custom:no-definition', definition: undefined});
                addProjection({...M, name: 'custom:refused', definition: '+proj=refused'});
                addProjection({...M, name: 'custom:broken', glsl: 'return vec2(nope);'});
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:99'}));
                const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [120, 50]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#00f', 'circle-radius': 4}}]};
                const idle = m => new Promise(res => { const off = m.state.subscribe(s => { if (s.idle) { off?.(); res(); } }); setTimeout(res, 15000); });
                const m = createMap(el, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 0}, projection: {type: M.name}, style});
                await idle(m);
                const pixels = async () => {
                    const bmp = await createImageBitmap(await m.toBlob()), k = bmp.width / 600, cv = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), cg = cv.getContext('2d', {willReadFrequently: true});
                    cg.drawImage(bmp, 0, 0);
                    return (x, y) => cg.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
                };
                let at = await pixels();
                const red = (x, y) => { const d = at(x, y); return d[0] > 128 && d[2] < 128 && d[3] > 128; }, blue = (x, y) => { const d = at(x, y); return d[2] > 128 && d[0] < 128; };
                // (The radius of the map at zoom 0 is 512 / 2π pixels, and the meters of forward() are read on 6,371,008.8 m:
                // the outline of a projection on 6,378,137 m is 0.11 % larger.)
                const R = 512 / (2 * Math.PI), k = 6378137 / 6371008.8, a = 2 * Math.SQRT2 * R * k, b = Math.SQRT2 * R * k, toPx = ([x, y]) => [300 + x / 6371008.8 * R, 200 - y / 6371008.8 * R];
                const out = {renderer: m.state.get().renderer, inside: [red(300, 200), red(300 + 0.97 * a, 200), red(300, 200 - 0.97 * b)], outside: [red(300 + 0.75 * a, 200 - 0.75 * b), red(300 + 1.03 * a, 200), red(300, 200 + 1.03 * b)]};
                const [fx, fy] = toPx(M.projection.forward([30, 40])), p = m.project([30, 40]), c = m.project([120, 50]);
                out.project = [r(p.x - fx), r(p.y - fy)];
                out.circle = [blue(c.x, c.y), red(c.x + 8, c.y), red(c.x - 8, c.y), red(c.x, c.y + 8), red(c.x, c.y - 8)];
                out.back = [[30, 40], [-120, -60], [170, 10]].map(ll => m.unproject(m.project(ll)).map((v, i) => r(v - ll[i])));
                // (The compat entry has a registry of its own. setProjection after the load keeps the renderer.)
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                mod.addProjection(M);
                await mod.importScriptInWorkers(script);
                const box = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:600px;height:400px'}));
                const cm = new mod.Map({container: box, renderer, center: [0, 0], zoom: 0, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(res => cm.once('load', res));
                const events = [];
                cm.on('projectiontransition', e => events.push(e.newProjection));
                cm.setProjection({type: M.name});
                for (let i = 0; i < 250 && Math.abs(cm.project([30, 40]).x - fx) > 0.01; i++) await new Promise(res => setTimeout(res, 20));
                out.compat = {renderer: cm.renderer, events, project: r(cm.project([30, 40]).x - fx)};
                cm.remove(); box.remove();
                // (Each of these moves a map in a worker to the main thread, and the map draws them there.)
                out.moves = [];
                for (const name of ['custom:no-definition', 'custom:refused']) {
                    const nbox = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:600px;height:400px'}));
                    const n = createMap(nbox, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 0}, projection: {type: name}, style});
                    await idle(n);
                    for (let i = 0; i < 200 && n.state.get().renderer !== 'main'; i++) await new Promise(res => setTimeout(res, 20));
                    const q = n.project([30, 40]);
                    out.moves.push([name, n.state.get().renderer, r(q.x - fx)]);
                    n.destroy(); nbox.remove();
                }
                m.update({renderer, attribution: false, initialView: {center: [0, 0], zoom: 0}, projection: {type: 'custom:broken'}, style});
                for (let i = 0; i < 300 && Math.abs(m.project([30, 40]).y - fy) < 1; i++) await new Promise(res => setTimeout(res, 20));
                // (Mercator fills the view with the background, also in the corner outside the outline of Mollweide.)
                for (let i = 0; i < 50 && !red(5, 5); i++) { at = await pixels(); if (!red(5, 5)) await new Promise(res => setTimeout(res, 100)); }
                out.broken = {corner: red(5, 5), project: r(m.project([0, 60]).y - (200 - R * Math.log(Math.tan(Math.PI / 4 + Math.PI / 6))))};
                m.destroy(); el.remove();
                return out;
            }, [mode, mollweide, handler]).catch(e => ({error: String(e)}));
            await own.close();
            // (A browser that cannot render in a worker draws the map of the worker mode on the main thread from the start,
            // so no map moves there and none writes E798; #2875.)
            const drawsIn = workerCan ? mode : 'main';
            const moved = (name, why) => flat.moves?.some(([n, renderer, dx]) => n === name && renderer === 'main' && Math.abs(dx) < 0.01) && (drawsIn === 'main' || said.some(t => t.includes('E798') && t.includes(name) && t.includes(why)));
            check(`[${mode}] addProjection without a tile grid: Mollweide renders in the ${mode} mode, draws its outline and a circle where project puts it, project gives the point of forward and unproject takes it back, also after setProjection in the compat entry (#2825)`,
                flat.renderer === drawsIn && flat.inside?.every(v => v) && flat.outside?.every(v => !v) && flat.project.every(v => Math.abs(v) < 0.01) && flat.circle[0] && flat.circle.slice(1).every(v => v) && flat.back.flat().every(v => Math.abs(v) < 0.001)
                && flat.compat?.renderer === drawsIn && JSON.stringify(flat.compat.events) === JSON.stringify([fixture.MOLLWEIDE.name]) && Math.abs(flat.compat.project) < 0.01, JSON.stringify({flat, said}));
            check(`[${mode}] addProjection without a tile grid: a projection without definition, or one that the handler refuses, moves a map in a worker to the main thread with E798 (#2825)`,
                moved('custom:no-definition', 'has no') && moved('custom:refused', 'unknown definition +proj=refused'), JSON.stringify({moves: flat.moves, said}));
            check(`[${mode}] addProjection without a tile grid: GLSL that does not compile writes E42825 once with the log of the compiler of the map, and the map draws Mercator (#2825)`,
                said.filter(t => t.includes('E42825')).length === 1 && said.some(t => t.includes('E42825') && t.includes('nope')) && !said.some(t => t.includes('E238')) && flat.broken?.corner && Math.abs(flat.broken.project) < 0.5, JSON.stringify({broken: flat.broken, said}));
        }
    }
}
