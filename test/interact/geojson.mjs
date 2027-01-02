// The checks of GeoJSON sources: setData, updateData, layer events, sourcedata of tiles, style edits.
// test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {out, check, settle} from './setup.mjs';
import {browserName} from '../launch.mjs';

export default async function geojson({page, mode, canWorker}) {
    // GeoJSON source added at runtime, hit through a layer-scoped click, then replaced with setData.
    await page.evaluate(() => window.map.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0}));
    const gj = await page.evaluate(async () => {
        const m = window.map, box = (w, s, e, n, name) => ({type: 'Feature', properties: {name}, geometry: {type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]]}});
        m.addSource('zones', {type: 'geojson', data: {type: 'FeatureCollection', features: [box(-74.012, 40.706, -74.004, 40.711, 'first')]}});
        m.addLayer({id: 'zones-fill', type: 'fill', source: 'zones', paint: {'fill-color': '#e11', 'fill-opacity': 0.5}});
        window.zoneClicks = [];
        m.on('click', 'zones-fill', e => window.zoneClicks.push(e.features[0].properties.name));
        // An array of layer ids, as in MapLibre GL JS (#245); a wrong second argument throws a message and breaks nothing.
        window.arrayEvents = [];
        const gone = () => window.arrayEvents.push('removed');
        m.on('click', ['missing-layer', 'zones-fill'], e => window.arrayEvents.push('click:' + e.features[0].properties.name));
        m.once('mouseenter', ['zones-fill'], () => window.arrayEvents.push('enter'));
        m.on('click', ['zones-fill'], gone); m.off('click', ['zones-fill'], gone);
        try { m.on('mouseenter', 42, () => {}); } catch (error) { window.arrayEvents.push(String(error.message) === '[map-jr-gl] E10278 https://map-jr.org/e/10278 type="mouseenter"' ? 'message' : error.message); }
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "GeoJSON source, layer click event and"')), 30000); });
        const inside = m.project([-74.008, 40.7085]), outside = m.project([-74.016, 40.7085]), found = await m.querySource('zones', inside);
        return {inside, outside, found: found.map(f => f.properties.name)};
    });
    await page.screenshot({path: `${out}/geojson-${mode}.png`});
    await page.mouse.move(760, 90); await page.mouse.move(gj.inside.x, gj.inside.y, {steps: 3});
    await page.waitForFunction(() => window.arrayEvents.includes('enter'), null, {timeout: 5000}).catch(() => {});
    await page.mouse.click(gj.inside.x, gj.inside.y);
    await page.mouse.click(760, 90); // outside the zone: must not fire
    await page.waitForFunction(() => window.zoneClicks.length > 0, null, {timeout: 5000}).catch(() => {});
    const gj2 = await page.evaluate(async () => {
        const m = window.map;
        m.getSource('zones').setData({type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'second'}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}}]});
        await new Promise(r => setTimeout(r, 600));
        return (await m.querySource('zones', [-74.008, 40.7085], {radius: 5})).map(f => f.type + ':' + f.properties.name);
    });
    check(`[${mode}] GeoJSON source, layer click event and setData`, gj.found[0] === 'first' && JSON.stringify(await page.evaluate(() => window.zoneClicks)) === '["first"]' && gj2[0] === 'Point:second', JSON.stringify({found: gj.found, clicks: await page.evaluate(() => window.zoneClicks), after: gj2}));
    await page.waitForFunction(() => window.arrayEvents.some(e => e.startsWith('click:')), null, {timeout: 5000}).catch(() => {});
    const arrayEvents = await page.evaluate(() => window.arrayEvents.join());
    check(`[${mode}] on, once and off with an array of layer ids; a wrong argument gives a message`, arrayEvents === 'message,enter,click:first', arrayEvents);
    // The pointer that leaves the canvas fires mouseleave for the layer that it was over, and the layer can be entered again (#1326).
    await page.evaluate(async () => { // (the data of the source is the point of setData above: put the polygon back)
        const box = {type: 'Feature', properties: {name: 'first'}, geometry: {type: 'Polygon', coordinates: [[[-74.012, 40.706], [-74.004, 40.706], [-74.004, 40.711], [-74.012, 40.711], [-74.012, 40.706]]]}};
        await window.map.getSource('zones').setData({type: 'FeatureCollection', features: [box]}); await new Promise(r => setTimeout(r, 800));
    });
    await page.evaluate(() => { window.leaves = []; window.map.on('mouseleave', 'zones-fill', e => window.leaves.push('leave:' + e.features.length)); window.map.on('mouseenter', 'zones-fill', () => window.leaves.push('enter')); });
    // (The last move puts the pointer on the point after the moves of the steps have answered.)
    const hoverTo = async () => { await page.mouse.move(760, 90); await page.mouse.move(gj.inside.x, gj.inside.y, {steps: 3}); await page.waitForTimeout(800); await page.mouse.move(gj.inside.x + 1, gj.inside.y); };
    await hoverTo();
    await page.waitForFunction(() => window.leaves.includes('enter'), null, {timeout: 5000}).catch(() => {});
    // (Read at once: without the fix the next mousemove, which finds nothing under the pointer, would fire the mouseleave late.)
    const atOnce = await page.evaluate(() => { window.map.getCanvas().dispatchEvent(new PointerEvent('pointerleave', {pointerId: window.mouseId ?? 1, pointerType: 'mouse', bubbles: false})); return window.leaves.join(); });
    await hoverTo();
    await page.waitForFunction(() => window.leaves.length >= 3, null, {timeout: 5000}).catch(() => {});
    const leaves = await page.evaluate(() => window.leaves.join());
    check(`[${mode}] layer mouseleave fires when the pointer leaves the canvas`, atOnce === 'enter,leave:0' && leaves === 'enter,leave:0,enter', atOnce + ' / ' + leaves);
    // A listener of `mousedown` (and of mouseup, dblclick, contextmenu) for a layer is called with the features, and its preventDefault() stops the drag pan (#4873).
    // (Only the left button: as in MapLibre GL JS, a right press with preventDefault() fires no contextmenu, #6043.)
    await page.evaluate(() => {
        window.pressed = []; window.map.dragPan.enable();
        const heard = window.heard = ['mousedown', 'mouseup', 'dblclick', 'contextmenu'].map(t => [t, 'zones-fill', e => { window.pressed.push(t + ':' + e.features[0].properties.name); if (t === 'mousedown' && !e.originalEvent.button) e.preventDefault(); }]);
        for (const h of heard) window.map.on(...h);
    });
    await page.mouse.move(gj.inside.x, gj.inside.y); await page.waitForTimeout(300);
    const centerBefore = await page.evaluate(() => window.map.getCenter().lng);
    await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(gj.inside.x - i * 10, gj.inside.y); await page.mouse.up(); await page.waitForTimeout(600); await settle(page);
    const centerAfter = await page.evaluate(() => window.map.getCenter().lng);
    await page.mouse.dblclick(gj.inside.x, gj.inside.y); await page.mouse.click(gj.inside.x, gj.inside.y, {button: 'right'});
    await page.waitForTimeout(600); await settle(page);
    const layerPress = await page.evaluate(([b, a]) => ({types: [...new Set(window.pressed.map(p => p.split(':')[0]))].join(), name: window.pressed[0], moved: Math.abs(a - b)}), [centerBefore, centerAfter]);
    check(`[${mode}] on('mousedown', layerId, fn) is called with the features and preventDefault() stops the drag pan`, layerPress.name === 'mousedown:first' && ['mousedown', 'mouseup', 'dblclick', 'contextmenu'].every(t => layerPress.types.includes(t.replace('dbl', '', 1))) && layerPress.moved < 1e-6, JSON.stringify(layerPress));
    // The same for a feature of a vector tile when the press comes at once after the pointer moved onto it: the engine has not answered
    // yet, so the map holds the drag for the answer (#4877).
    const quick = await page.evaluate(async () => {
        const m = window.map; m.jumpTo({center: [8.5417, 47.3769], zoom: 16, bearing: 0, pitch: 0});
        m.addLayer({id: 'probe-quick', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: {'fill-color': '#f00'}});
        await new Promise(r => m.once('idle', r));
        let hit = null;
        search: for (let r = 0; r <= 300; r += 10) for (let k = 0; k < 8; k++) {
            const x = 500 + Math.round(r * Math.cos(k * Math.PI / 4)), y = 350 + Math.round(r * Math.sin(k * Math.PI / 4));
            if ((await m.queryRenderedFeatures([x, y], {layers: ['probe-quick']})).length) { hit = [x, y]; break search; }
        }
        // (The query above kept its answer for this view. A view that is a hundredth of a pixel away has none and the same feature.)
        m.jumpTo({center: [8.5417 + 1e-7, 47.3769]});
        await new Promise(r => setTimeout(r, 300));
        window.quickCalls = 0; window.quickFrom = m.getCenter().lng;
        // (The listeners go at the end: a press of a later check would wait for them, #5770.)
        window.heard.push(['mousedown', 'probe-quick', e => { window.quickCalls += e.features.length ? 1 : 0; e.preventDefault(); }]); m.on(...window.heard.at(-1));
        return hit;
    });
    let quickResult = {error: 'no feature of the vector layer in view'};
    if (quick) {
        await page.mouse.move(20, 20); await page.mouse.move(quick[0], quick[1]);
        await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(quick[0] + i * 10, quick[1]); await page.mouse.up();
        await page.waitForTimeout(600); await settle(page);
        quickResult = await page.evaluate(() => ({calls: window.quickCalls, moved: Math.abs(window.map.getCenter().lng - window.quickFrom)}));
        await page.evaluate(async () => { const m = window.map; m.removeLayer('probe-quick'); m.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0}); await new Promise(r => m.once('idle', r)); });
    }
    await page.evaluate(() => { for (const h of window.heard) window.map.off(...h); });
    check(`[${mode}] on('mousedown', layerId, fn) for a vector-tile feature is called for a press at once after the pointer arrived, and stops the drag pan`, quickResult.calls === 1 && quickResult.moved < 1e-5, JSON.stringify(quickResult));
    // A drag that is released while the press still waits for the engine is not lost: the map pans by the whole distance (#4877).
    // The same when the release comes 500 ms after the last move, and a listener that prevents the press after that move stops the drag (#5025).
    for (const [n, kind] of ['at once', 'late', 'prevented'].entries()) {
        const flick = await page.evaluate(async ([n, kind]) => {
            const m = window.map; m.jumpTo({center: [8.5417, 47.3769], zoom: 16, bearing: 0, pitch: 0});
            m.addLayer({id: 'probe-flick', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: {'fill-color': '#f00'}});
            await new Promise(r => m.once('idle', r));
            let hit = null;
            search: for (let r = 0; r <= 300; r += 10) for (let k = 0; k < 8; k++) {
                const x = 500 + Math.round(r * Math.cos(k * Math.PI / 4)), y = 350 + Math.round(r * Math.sin(k * Math.PI / 4));
                if ((await m.queryRenderedFeatures([x, y], {layers: ['probe-flick']})).length) { hit = [x, y]; break search; }
            }
            // (Each kind has a view of its own, for which the map has no answer yet.)
            m.jumpTo({center: [8.5417 + 1e-7 * (n + 1), 47.3769]});
            await new Promise(r => setTimeout(r, 300));
            const w = window.flick = {calls: 0, dragstart: 0, dragend: 0, from: m.getCenter().lng, hit};
            w.press = e => { w.calls++; if (kind === 'prevented') e.preventDefault(); };
            w.start = () => { w.dragstart++; }; w.end = () => { w.dragend++; };
            m.on('mousedown', 'probe-flick', w.press); m.on('dragstart', w.start);
            m.on('dragend', w.end);
            return {hit};
        }, [n, kind]);
        if (flick.hit) {
            await page.mouse.move(20, 20); await page.mouse.move(flick.hit[0] + 1, flick.hit[1] + 1);
            // (A point that no query asked about, so that the press has no answer yet. Events of one task: the press, ten moves and the release come before the answer of the engine.)
            await page.evaluate(async ([x, y, late]) => {
                const canvas = window.map.getCanvas(), box = canvas.getBoundingClientRect();
                const ev = (type, dx, buttons) => new PointerEvent(type, {pointerId: 7, pointerType: 'mouse', clientX: box.left + x + dx, clientY: box.top + y, button: 0, buttons, bubbles: true, cancelable: true, isPrimary: true});
                canvas.dispatchEvent(ev('pointerdown', 0, 1));
                for (let i = 1; i <= 10; i++) canvas.dispatchEvent(ev('pointermove', i * 10, 1));
                window.flick.inTask = window.flick.dragstart;
                if (late) await new Promise(r => setTimeout(r, 500));
                window.flick.before = window.flick.dragstart;
                canvas.dispatchEvent(ev('pointerup', 100, 0));
            }, [flick.hit[0] + 1, flick.hit[1] + 1, kind !== 'at once']);
        }
        let flickResult = {error: 'no feature of the vector layer in view'};
        if (flick.hit) {
            await page.waitForTimeout(800); await settle(page);
            flickResult = await page.evaluate(() => { const {calls, inTask, before, dragend, from} = window.flick; return {calls, inTask, before, dragend, moved: Math.abs(window.map.getCenter().lng - from)}; });
            await page.evaluate(async () => { const m = window.map, w = window.flick; m.off('mousedown', 'probe-flick', w.press); m.off('dragstart', w.start); m.off('dragend', w.end); m.removeLayer('probe-flick'); m.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0}); await new Promise(r => m.once('idle', r)); });
        }
        if (kind === 'at once') check(`[${mode}] a press, a drag and the release before the engine answers still pan the map and fire dragend (a layer mousedown listener holds the press)`, flickResult.dragend === 1 && flickResult.moved > 1e-4, JSON.stringify(flickResult));
        else if (kind === 'late') check(`[${mode}] a press and a drag before the engine answers pan the map when the answer comes, before a late release (#5025)`, flickResult.inTask === 0 && flickResult.before === 1 && flickResult.dragend === 1 && flickResult.moved > 1e-4, JSON.stringify(flickResult));
        else check(`[${mode}] a layer mousedown listener that prevents the press after the last move of the drag stops the drag pan (#5025)`, flickResult.calls === 1 && flickResult.before === 0 && flickResult.dragend === 0 && flickResult.moved < 1e-5, JSON.stringify(flickResult));
    }
    // A hover query that is in flight when the pointer leaves the canvas fires no mouseenter after it left (#3670).
    await page.mouse.move(760, 90);
    await page.waitForFunction(() => window.leaves.at(-1) === 'leave:0', null, {timeout: 5000}).catch(() => {});
    await page.waitForTimeout(300); // (the query of the last move has answered)
    const inFlight = await page.evaluate(async ([x, y]) => {
        window.leaves = [];
        const canvas = window.map.getCanvas(), r = canvas.getBoundingClientRect(), id = window.mouseId ?? 1;
        // (In one task: the query of the move cannot answer before the pointer leaves.)
        canvas.dispatchEvent(new PointerEvent('pointermove', {pointerId: id, pointerType: 'mouse', buttons: 0, clientX: r.left + x, clientY: r.top + y, bubbles: true}));
        canvas.dispatchEvent(new PointerEvent('pointerleave', {pointerId: id, pointerType: 'mouse', bubbles: false}));
        await new Promise(r => setTimeout(r, 800));
        return window.leaves.join();
    }, [gj.inside.x, gj.inside.y]);
    check(`[${mode}] a hover query in flight when the pointer leaves the canvas fires no mouseenter`, inFlight === '', inFlight);
    // The last mousemove, which comes while the hover query of the move before it runs, counts: the pointer that moves off the
    // layer and stops fires mouseleave, as in MapLibre GL JS (#4220).
    const lastMove = await page.evaluate(async ([x, y, ox, oy]) => {
        window.leaves = [];
        const canvas = window.map.getCanvas(), r = canvas.getBoundingClientRect(), id = window.mouseId ?? 1;
        const move = (x, y) => canvas.dispatchEvent(new PointerEvent('pointermove', {pointerId: id, pointerType: 'mouse', buttons: 0, clientX: r.left + x, clientY: r.top + y, bubbles: true}));
        const until = (test, ms) => new Promise(resolve => { const t0 = performance.now(), poll = () => test() || performance.now() - t0 > ms ? resolve() : setTimeout(poll, 20); poll(); });
        move(x, y);
        await until(() => window.leaves.includes('enter'), 5000);
        // (In one task: the second move comes while the query of the first runs.)
        move(x + 1, y); move(ox, oy);
        await until(() => window.leaves.length >= 2, 5000);
        const got = window.leaves.join();
        canvas.dispatchEvent(new PointerEvent('pointerleave', {pointerId: id, pointerType: 'mouse', bubbles: false}));
        return got;
    }, [gj.inside.x, gj.inside.y, gj.outside.x, gj.outside.y]);
    check(`[${mode}] the last mousemove off a layer, while the hover query of the move before it runs, fires mouseleave`, lastMove === 'enter,leave:0', lastMove);
    // MapLibre's updateData: add, change and remove features of a GeoJSON source by their id.
    const diff = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), point = (id, name, lng) => ({type: 'Feature', id, properties: {name}, geometry: {type: 'Point', coordinates: [lng, 40.7085]}});
        await source.setData({type: 'FeatureCollection', features: [point(1, 'one', -74.008), point(2, 'two', -74.006)]});
        source.updateData({add: [point(3, 'three', -74.004)], remove: [2], update: [{id: 1, addOrUpdateProperties: [{key: 'name', value: 'changed'}], newGeometry: {type: 'Point', coordinates: [-74.007, 40.7085]}}]});
        const data = await m.getSource('zones').getData();
        await new Promise(r => setTimeout(r, 600));
        const drawn = (await m.querySource('zones', [-74.007, 40.7085], {radius: 5})).map(f => f.properties.name);
        return {names: data.features.map(f => f.properties.name).join(), at: data.features[0].geometry.coordinates[0], drawn};
    });
    check(`[${mode}] GeoJSON source: updateData adds, changes and removes features by id`, diff.names === 'changed,three' && diff.at === -74.007 && diff.drawn[0] === 'changed', JSON.stringify(diff));
    // #4263: an added feature without an id is refused with a message, and no feature is removed.
    const noId = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), point = (id, lng) => ({type: 'Feature', ...id === undefined ? {} : {id}, properties: {}, geometry: {type: 'Point', coordinates: [lng, 40.7085]}});
        await source.setData({type: 'FeatureCollection', features: [point(undefined, -74.008), point(7, -74.006)]});
        const error = await source.updateData({add: [point(undefined, -74.004)]}).then(() => '', e => e.message);
        return {error, count: (await m.getSource('zones').getData()).features.length};
    });
    check(`[${mode}] GeoJSON source: updateData with an added feature without an id rejects with a message and removes nothing (#4263)`, noId.error.startsWith('[map-jr-gl] E4263 ') && noId.count === 2, JSON.stringify(noId));
    // After setData, each tile of the view fires one `sourcedata` with `tile`, as in MapLibre GL JS 6.17 (#2051). (The check
    // reads the tiles of the zoom of the view; #2135 checks that the overview tile fires none.)
    if (mode === 'main') {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const point = lng => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, 0]}}]});
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {p: {type: 'geojson', data: point(0)}},
                layers: [{id: 'p', type: 'circle', source: 'p'}]}});
            // (Bounded: a wait that never ends would stop the suite.)
            const idle = await Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
            const tiles = [];
            m.on('sourcedata', e => { const c = e.tile?.tileID.canonical; if (e.sourceId === 'p' && c?.z === 2) tiles.push(`${c.z}/${c.x}/${c.y}`); });
            m.getSource('p').setData(point(10));
            for (let i = 0; i < 50 && (i < 10 || !m.isSourceLoaded('p')); i++) await new Promise(r => setTimeout(r, 100));
            m.remove(); el.remove();
            return (idle ? '' : 'no idle: ') + tiles.sort().join();
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check('maplibre-compat: after setData, each tile of the source fires sourcedata with its tile, as MapLibre GL JS (#2051)', ours !== '' && ours === ml, JSON.stringify({ours, ml}));
    }
    // Only the tiles of the view fire `sourcedata` with `tile`, as in MapLibre GL JS: the zoom-0 overview tile that the
    // engine requests after the first `idle` fires none (#2135). (The overview is requested after that `idle`, so the
    // check waits 3 s more; a vector source with a view at zoom 3 has an overview at zoom 0.)
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const tiles = new Set();
            const m = new mod.Map({container: el, renderer: mode, center: [10, 10], zoom: 3, attributionControl: false, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 10]}}]}}},
                layers: [{id: 'p', type: 'circle', source: 'p'}]}});
            m.on('sourcedata', e => { const c = e.tile?.tileID.canonical; if (e.sourceId === 'p' && c) tiles.add(`${c.z}/${c.x}/${c.y}`); });
            // (Bounded: a wait that never ends would stop the suite.)
            const idle = await Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
            await new Promise(r => setTimeout(r, 3000));
            m.remove(); el.remove();
            return (idle ? '' : 'no idle: ') + [...tiles].sort().join();
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] maplibre-compat: only the tiles of the view fire sourcedata with a tile, not the overview tile, as MapLibre GL JS (#2135)`, ours !== '' && ours === ml, JSON.stringify({ours, ml}));
    }
    // A reload of an expired vector tile that the server answers with 304 (not modified) fires no `sourcedata` with
    // `tile`, as in MapLibre GL JS (#2136). (`?etag` of the demo server gives the tile `max-age=1` and an `ETag`, and
    // answers the reload with 304; the browser gives that as a 200 with the same `ETag`. The check waits for two reloads.)
    // Ours must fire none in every browser. MapLibre GL JS fires `0/0/0` for each reload in WebKit, so the comparison with
    // it holds in the other browsers only.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:256px;height:256px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 0, renderWorldCopies: false, attributionControl: false, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [location.origin + '/tiles/{z}/{x}/{y}.pbf?etag'], maxzoom: 0}}, layers: [{id: 'w', type: 'fill', source: 'v', 'source-layer': 'water'}]}});
            const tiles = [];
            m.on('sourcedata', e => { const c = e.tile?.tileID.canonical; if (e.sourceId === 'v' && c) tiles.push(`${c.z}/${c.x}/${c.y}`); });
            // (Bounded: a wait that never ends would stop the suite.)
            const idle = await Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
            const first = tiles.length;
            await new Promise(r => setTimeout(r, 3500));
            m.remove(); el.remove();
            return (idle && first ? '' : 'no first load: ') + tiles.slice(first).join();
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] maplibre-compat: a reload of an expired tile that answers 304 fires no sourcedata with a tile, as MapLibre GL JS (#2136)`, ours === '' && (browserName === 'webkit' || ours === ml), JSON.stringify({ours, ml}));
    }
    // updateData on a source whose data is a URL: two diffs in a row both apply, and a newer setData is kept (#83).
    const urlDiff = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), point = (id, name) => ({type: 'Feature', id, properties: {name}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}});
        const url = URL.createObjectURL(new Blob([JSON.stringify({type: 'FeatureCollection', features: [point(1, 'one')]})], {type: 'application/json'}));
        await source.setData(url);
        await Promise.all([source.updateData({add: [point(2, 'two')]}), source.updateData({add: [point(3, 'three')]})]);
        const both = (await source.getData()).features.map(f => f.properties.name).join();
        await source.setData(url);
        const c = source.updateData({add: [point(4, 'four')]});
        source.setData({type: 'FeatureCollection', features: [point(5, 'newer')]});
        await c;
        const kept = (await source.getData()).features.map(f => f.properties.name).join();
        return {both, kept};
    });
    check(`[${mode}] GeoJSON source with a URL: updateData keeps both diffs and a newer setData`, urlDiff.both === 'one,two,three' && urlDiff.kept === 'newer', JSON.stringify(urlDiff));
    // setData with a URL: a newer setData aborts the older request, and getData uses the kept answer without a request (#83).
    const urlReq = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), real = window.fetch, seen = [];
        const blob = name => URL.createObjectURL(new Blob([JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}}]})], {type: 'application/json'}));
        const first = blob('first'), second = blob('second');
        window.fetch = (input, init) => { seen.push({url: String(input), signal: init?.signal}); return real(input, init); };
        try {
            const old = source.setData(first);
            await source.setData(second);
            await old;
            const names = [(await source.getData()).features[0].properties.name, (await source.getData()).features[0].properties.name].join();
            return {aborted: seen.find(s => s.url === first)?.signal?.aborted ?? null, requests: seen.filter(s => s.url === second).length, names};
        } finally { window.fetch = real; }
    });
    check(`[${mode}] GeoJSON source with a URL: a newer setData aborts the older request, and getData makes no request`, urlReq.aborted === true && urlReq.requests === 1 && urlReq.names === 'second,second', JSON.stringify(urlReq));
    // A source whose first URL failed draws the data that it gets later, with no change of the style by the page (#5795).
    {
        const answers = '**/no-such-5795-*';
        await page.route(answers, async route => {
            const name = /5795-(\w+)/.exec(route.request().url())[1];
            await new Promise(r => setTimeout(r, 100));
            await (name === 'offline' ? route.abort() : name === 'gone' ? route.fulfill({status: 404, body: 'none'})
                : route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({type: 'Feature', id: 1, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}})})).catch(() => {}); // (the page aborts a request that a newer one replaces)
        });
        const later = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
            const url = name => `${location.origin}/no-such-5795-${name}`, dot = name => ({type: 'Feature', id: name, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}});
            const source = data => ({type: 'geojson', data}), layer = id => ({id, type: 'circle', source: id, paint: {'circle-radius': 9}}), gone = {p: source(url('gone'))};
            // Each case: the sources of the style, the calls, the names drawn at the end, the number of errors. `failed(n)` waits for error n.
            const cases = {
                'a 404': [gone, async (p, failed) => { await failed(1); p().setData(dot('new')); }, 'new', 1],
                'no network': [{p: source(url('offline'))}, async (p, failed) => { await failed(1); p().setData(dot('new')); }, 'new', 1],
                'after idle': [gone, async (p, failed, m) => { await m.once('idle'); p().setData(dot('new')); }, 'new', 1],
                'in the listener of error': [gone, (p, failed, m) => { m.once('error', () => p().setData(dot('new'))); }, 'new', 1],
                'before and after the failure': [gone, async (p, failed) => { p().setData(dot('early')); await wait(400); p().setData(dot('new')); }, 'new'],
                'a second URL': [gone, async (p, failed) => { await failed(1); p().setData(url('second')); }, 'second', 1],
                'a second URL that fails': [gone, async (p, failed) => { await failed(1); p().setData(url('gone')); await failed(2); p().setData(dot('new')); }, 'new', 2],
                updateData: [gone, async (p, failed) => { await failed(1); await p().updateData({add: [dot('new')]}); await p().updateData({add: [dot('newer')]}); }, 'new,newer', 1],
                'two sources': [{...gone, q: source(url('other'))}, async (p, failed) => { await failed(1); p().setData(dot('new')); }, 'new,other', 1],
                addSource: [{}, async (p, failed, m) => { await m.once('load'); m.addSource('p', source(url('gone'))); m.addLayer(layer('p')); await failed(1); p().setData(dot('new')); }, 'new', 1],
            };
            for (const [name, [sources, calls, want, count]] of Object.entries(cases)) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources, layers: Object.keys(sources).map(layer)}});
                let errors = 0, drawn;
                m.on('error', () => errors++);
                while (sources.p && !m.getSource('p')) await wait(5);
                await calls(() => m.getSource('p'), async n => { for (let i = 0; i < 400 && errors < n; i++) await wait(25); }, m);
                for (let i = 0; i < 100 && drawn !== want; i++) { await wait(50); drawn = (await m.queryRenderedFeatures([150, 100])).map(f => f.properties.name).sort().join(); }
                out[name] = [drawn === want && errors === (count ?? errors), drawn, errors];
                m.remove(); el.remove();
            }
            return out;
        }, mode).catch(e => ({threw: [false, e.message]}));
        await page.unroute(answers);
        check(`[${mode}] GeoJSON source: after the first URL failed, setData() and updateData() are drawn with no change of the style (#5795)`, Object.values(later).every(([ok]) => ok), JSON.stringify(later));
    }
    // 50 calls of setData in a loop send only the last data to the tile workers (as many messages as one call), and
    // every promise resolves (#28).
    // (The map sends the next data of a source only when the tile workers have indexed the last, and setData resolves
    // before that. So the check waits until the data that it set is drawn, not for a fixed time: under load the update of
    // the check before this one can take longer than 100 ms, and the counts were 0 and 1, or 0 and 2; #2910.)
    const many = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), point = name => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}});
        const drawnNames = async () => (await m.querySource('zones', [-74.008, 40.7085], {radius: 5})).map(f => f.properties.name);
        const until = async name => { for (let i = 0; i < 200 && (await drawnNames()).join() !== name; i++) await new Promise(r => setTimeout(r, 50)); };
        let sent = 0;
        const protos = [Worker.prototype, MessagePort.prototype], real = protos.map(p => p.postMessage);
        protos.forEach((p, i) => { p.postMessage = function (msg, ...rest) { if (msg?.type === 'geojson' && msg.source === 'zones') sent++; return real[i].call(this, msg, ...rest); }; });
        try {
            await source.setData({type: 'FeatureCollection', features: [point('single')]});
            await until('single');
            const one = sent;
            sent = 0;
            const calls = [];
            for (let i = 0; i < 50; i++) calls.push(source.setData({type: 'FeatureCollection', features: [point('n' + i)]}));
            await Promise.all(calls);
            await until('n49');
            const drawn = await drawnNames();
            return {one, fifty: sent, drawn};
        } finally { protos.forEach((p, i) => { p.postMessage = real[i]; }); }
    });
    check(`[${mode}] GeoJSON source: 50 calls of setData in a loop send only the last data`, many.one > 0 && many.fifty === many.one && many.drawn.join() === 'n49', JSON.stringify(many));
    // The page sends the data of setData to an engine in a worker as the text of its JSON, not as a clone of its
    // objects, which the engine would read and write as text again (#2981). Data that JSON refuses (a cycle, a BigInt) still
    // gives one error each, and data after it is drawn. (A browser that cannot render in a worker has no engine worker.)
    const asText = await page.evaluate(async () => {
        const m = window.map, source = m.getSource('zones'), wait = ms => new Promise(r => setTimeout(r, ms));
        const point = name => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}});
        const posts = [], errors = [], onError = e => errors.push(String(e.error?.message ?? e.error).slice(0, 60));
        const real = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (msg, ...rest) { if (msg?.type === 'geojson') posts.push({json: typeof msg.json === 'string', data: msg.data !== undefined}); return real.call(this, msg, ...rest); };
        m.on('error', onError);
        try {
            await source.setData({type: 'FeatureCollection', features: [point('text')]});
            await wait(300);
            const drawn = (await m.querySource('zones', [-74.008, 40.7085], {radius: 5})).map(f => f.properties.name).join();
            const sent = posts.splice(0);
            const cycle = {type: 'FeatureCollection', features: [point('cycle')]}; cycle.features[0].properties.self = cycle;
            source.setData(cycle);
            await wait(500);
            source.setData({type: 'FeatureCollection', features: [{...point('big'), properties: {name: 'big', n: 1n}}]});
            await wait(500);
            await source.setData({type: 'FeatureCollection', features: [point('after')]});
            await wait(300);
            const after = (await m.querySource('zones', [-74.008, 40.7085], {radius: 5})).map(f => f.properties.name).join();
            return {sent, drawn, errors, after};
        } finally { Worker.prototype.postMessage = real; m.off('error', onError); }
    });
    check(`[${mode}] GeoJSON source: setData sends the text of its JSON to an engine worker, and data that JSON refuses gives an error (#2981)`,
        asText.drawn === 'text' && asText.after === 'after' && asText.errors.length === 2 && (mode !== 'worker' || !canWorker || asText.sent.length > 0 && asText.sent.every(p => p.json && !p.data)), JSON.stringify(asText));
    // The data of a GeoJSON source in the first style, and of a source that `addSource` adds, also goes to an engine
    // worker as the text of its JSON: a structured clone of a large FeatureCollection held back the first frame of the
    // worker renderer by about 300 ms (#2891). Data in a proxy (a Vue reactive object, #242) goes the same way.
    const startText = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        const point = name => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}}]});
        const posts = [], real = Worker.prototype.postMessage;
        Worker.prototype.postMessage = function (msg, ...rest) {
            if (msg?.role === 'engine') posts.push({role: 'engine', json: Object.keys(msg.options.json ?? {}).join(), data: msg.options.style.sources.p?.data !== undefined});
            else if (msg?.type === 'style' && 'q' in (msg.data ?? {})) posts.push({type: 'style', json: Object.keys(msg.json ?? {}).join(), data: msg.data.q !== undefined});
            return real.call(this, msg, ...rest);
        };
        let m;
        try {
            m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {p: {type: 'geojson', data: new Proxy(point('first'), {})}},
                layers: [{id: 'p', type: 'circle', source: 'p'}]}});
            const idle = () => Promise.race([new Promise(r => m.once('idle', () => r(true))), new Promise(r => setTimeout(() => r(false), 15000))]);
            const first = await idle();
            m.addSource('q', {type: 'geojson', data: point('added')});
            m.addLayer({id: 'q', type: 'circle', source: 'q'});
            const second = await idle();
            const names = async s => (await m.querySourceFeatures(s)).map(f => f.properties.name).join();
            return {first, second, p: await names('p'), q: await names('q'), renderer: m.renderer, posts};
        } finally { Worker.prototype.postMessage = real; m?.remove(); el.remove(); }
    }, mode);
    check(`[${mode}] GeoJSON source: the data of the first style and of addSource goes to an engine worker as the text of its JSON (#2891)`,
        startText.first && startText.second && startText.p === 'first' && startText.q === 'added' && (startText.renderer !== 'worker'
            || startText.posts.length === 2 && startText.posts.every(p => p.json === (p.role ? 'p' : 'q') && !p.data)), JSON.stringify(startText));
    // setData in the same task as addSource and addLayer is not lost: the data arrives before the engine knows the source (#244).
    const early = await page.evaluate(async () => {
        const m = window.map, point = name => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}});
        m.addSource('early', {type: 'geojson', data: {type: 'FeatureCollection', features: []}});
        m.addLayer({id: 'early', type: 'circle', source: 'early'});
        m.getSource('early').setData({type: 'FeatureCollection', features: [point('a')]});
        m.getSource('early').setData({type: 'FeatureCollection', features: [point('b')]});
        let names = [];
        for (let i = 0; i < 30 && !names.length; i++) { await new Promise(r => setTimeout(r, 100)); names = (await m.querySourceFeatures('early')).map(f => f.properties.name); }
        m.removeLayer('early'); m.removeSource('early');
        return names;
    });
    check(`[${mode}] GeoJSON source: setData right after addSource and addLayer is kept`, early.join() === 'b', JSON.stringify(early));
    // setData with the same object again, changed in place or not, sends the data again and the source loads (#8 review).
    const sameObject = await page.evaluate(async () => {
        const m = window.map, wait = ms => new Promise(r => setTimeout(r, ms)), x = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'a'}, geometry: {type: 'Point', coordinates: [-74.008, 40.7085]}}]};
        m.addSource('same', {type: 'geojson', data: {type: 'FeatureCollection', features: []}});
        m.addLayer({id: 'same', type: 'circle', source: 'same'});
        await wait(500);
        const names = async () => (await m.querySource('same', [-74.008, 40.7085], {radius: 5})).map(f => f.properties.name).join();
        const settled = async () => { for (let i = 0; i < 30 && !m.isSourceLoaded('same'); i++) await wait(100); return m.isSourceLoaded('same'); };
        m.getSource('same').setData(x);
        const first = [await settled(), await names()];
        x.features[0].properties.name = 'b';
        m.getSource('same').setData(x);
        const changed = [await settled(), await names()];
        m.getSource('same').setData(x);
        const again = [await settled(), await names()];
        m.removeLayer('same'); m.removeSource('same');
        return {first, changed, again};
    });
    check(`[${mode}] GeoJSON source: setData with the same object again sends its data and the source loads`, sameObject.first.join() === 'true,a' && sameObject.changed.join() === 'true,b' && sameObject.again.join() === 'true,b', JSON.stringify(sameObject));
    // A paint value that is the same for the whole layer sends no GeoJSON data, and nothing to the tile workers. A new
    // filter sends the rules of the layers to the tile workers, but not the data (#8).
    const edit = await page.evaluate(async () => {
        const m = window.map, count = {geojson: 0, data: 0, rules: 0, contours: 0};
        const protos = [Worker.prototype, MessagePort.prototype], real = protos.map(p => p.postMessage);
        protos.forEach((p, i) => { p.postMessage = function (msg, ...rest) {
            if (msg?.type === 'geojson') count.geojson++;
            if (msg?.type === 'style' && msg.style) count.data += Object.keys(msg.data ?? {}).length + Object.values(msg.style.sources).filter(s => s.data !== undefined).length;
            if (msg?.name === 'setStyle') count.rules++;
            if (msg?.name === 'setContours') count.contours++;
            return real[i].call(this, msg, ...rest);
        }; });
        const settle = () => new Promise(r => setTimeout(r, 300));
        try {
            await settle();
            for (const k in count) count[k] = 0;
            m.setPaintProperty('zones-fill', 'fill-color', '#0a0');
            await settle();
            const paint = {...count};
            for (const k in count) count[k] = 0;
            m.setFilter('zones-fill', ['has', 'name']);
            await settle();
            const filter = {...count};
            m.setFilter('zones-fill', null);
            await settle();
            // 100 edits in one task compare the rules of the layers once, as one edit does: count the calls of JSON.stringify.
            const stringify = JSON.stringify;
            let calls = 0;
            JSON.stringify = function (...a) { calls++; return stringify.apply(this, a); };
            try {
                m.setPaintProperty('zones-fill', 'fill-opacity', 0.4);
                await Promise.resolve(); await Promise.resolve();
                const one = calls;
                calls = 0;
                for (let i = 0; i < 100; i++) m.setPaintProperty('zones-fill', 'fill-opacity', 0.3 + i / 1000);
                await Promise.resolve(); await Promise.resolve();
                return {paint, filter, stringify: {one, hundred: calls}};
            } finally { JSON.stringify = stringify; await settle(); }
        } finally { protos.forEach((p, i) => { p.postMessage = real[i]; }); }
    });
    check(`[${mode}] A style edit sends no GeoJSON data, and the tile workers get only rules that changed`, Object.values(edit.paint).every(n => n === 0) && edit.filter.geojson === 0 && edit.filter.data === 0 && (mode === 'worker' || edit.filter.rules > 0), JSON.stringify(edit));
    check(`[${mode}] 100 style edits in one task compare the style once`, edit.stringify.one > 0 && edit.stringify.hundred < edit.stringify.one * 2, JSON.stringify(edit.stringify));
    // A tile past the `maxzoom` of its source keeps its build for the zoom before: a zoom that crosses one level back and
    // forth four times builds each tile once (for the new level), and the second crossing takes the old build again, as
    // MapLibre GL JS keeps a tile for each overscaled zoom (#4025). Before, each tile was built again at each settle.
    const {crossed, near, far} = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        const m = new mod.Map({container: el, renderer, center: [0.0005, 0.0005], zoom: 11.5, attributionControl: false, style: {version: 8,
            sources: {g: {type: 'geojson', maxzoom: 10, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0.0001, 0.0001], [0.0009, 0.0009]]}}}},
            layers: [{id: 'l', type: 'line', source: 'g', paint: {'line-width': 4}}]}});
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const idle = () => new Promise(r => { if (m.loaded()) return r(); m.once('idle', r); setTimeout(r, 8000); });
        try {
            await idle(); await wait(400);
            const builds = {};
            m._tileReport(true);
            m.on('tile', e => { if (e.kind === 'rebuild') for (const k of [e.key].flat()) builds[k] = (builds[k] ?? 0) + 1; });
            for (let i = 0; i < 4; i++) { m.jumpTo({zoom: i % 2 ? 11.5 : 12.5}); await wait(400); await idle(); }
            await wait(400);
            // (Then to a place two tiles away and back at the zoom before, and the same with a place 57 tiles away.)
            const total = () => Object.values(builds).reduce((a, b) => a + b, 0), crossed = {...builds}, trip = async (lng, zoom) => {
                const n = total();
                m.jumpTo({center: [lng, 0.0005]}); await wait(400); await idle();
                m.jumpTo({center: [0.0005, 0.0005], zoom}); await wait(400); await idle(); await wait(400);
                return total() - n;
            };
            return {crossed, near: await trip(0.7, 12.5), far: await trip(20, 11.5)};
        } finally { m._tileReport(false); m.remove(); el.remove(); }
    }, mode);
    check(`[${mode}] a zoom that crosses a level past the maxzoom of a source back and forth builds each tile once (#4025)`,
        Object.keys(crossed).length > 0 && Object.values(crossed).every(n => n === 1), JSON.stringify(crossed));
    // The build for the zoom before goes when the map is far away, so that its buffers do not stay on the GPU (#5085).
    check(`[${mode}] a tile keeps its build for the zoom before while the map is near, and builds again after the map was far away (#5085)`, near === 0 && far === Object.keys(crossed).length, JSON.stringify({near, far, crossed}));
    await page.evaluate(() => { window.map.removeLayer('zones-fill'); window.map.removeSource('zones'); });
    // #6127: as in MapLibre GL JS, `idle` and a `sourcedata` with `isSourceLoaded` wait for the URL of setData, whatever draws a frame meanwhile. A URL that fails, newer data and a source that is removed end the wait.
    const waits = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms)), scheme = 'slowdata' + renderer;
        const line = y => ({type: 'LineString', coordinates: [[9, 44], [12, y]]}), source = {type: 'geojson', data: line(46)};
        let answered = 0;
        mod.addProtocol(scheme, async ({url}) => { await wait(url.includes('later') ? 1500 : 250); answered++; if (url.includes('fail')) throw new Error('no data'); return {data: line(47)}; });
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
        const map = new mod.Map({container: el, renderer, center: [10, 45], zoom: 4, style: {version: 8, sources: {line: source, other: source}, layers: [{id: 'line', type: 'line', source: 'line'}, {id: 'other', type: 'line', source: 'other'}]}});
        map.on('error', () => {});
        await new Promise(r => map.once('idle', r));
        await wait(300);
        const out = {}, load = (what = '') => map.getSource('line').setData(`${scheme}://${what}`), drop = () => { map.removeLayer('line'); map.removeSource('line'); };
        for (const [name, act, answers] of [
            ['a repaint', () => { load(); map.triggerRepaint(); }, 1],
            ['a paint value', async () => { load(); await wait(50); map.setPaintProperty('other', 'line-width', 3); }, 1],
            ['a jump', async () => { load(); await wait(50); map.jumpTo({center: [11, 45]}); }, 1],
            ['a URL that fails', () => { load('fail'); map.triggerRepaint(); }, 1],
            ['newer data', async () => { load('later'); await wait(50); map.getSource('line').setData(line(48)); }, 0],
            ['a source that is removed', async () => { load('later'); await wait(50); drop(); }, 0]
        ]) {
            answered = 0;
            const early = [], data = e => { if (e.isSourceLoaded && e.sourceId === 'line' && answered < answers) early.push('sourcedata'); };
            const rest = new Promise(r => map.once('idle', () => { if (answered < answers) early.push('idle'); r(answered === answers || 'idle after ' + answered); }));
            map.on('sourcedata', data);
            await act();
            const idle = await Promise.race([rest, wait(5000).then(() => 'no idle')]);
            map.off('sourcedata', data);
            if (idle !== true || early.length || !map.loaded()) out[name] = {idle, early, loaded: map.loaded()};
            await wait(100);
        }
        map.remove(); el.remove(); mod.removeProtocol(scheme);
        return out;
    }, mode);
    check(`[${mode}] maplibre-compat: idle and sourcedata wait for the URL of setData, and a failed URL, newer data and a removed source end the wait (#6127)`, !Object.keys(waits).length, JSON.stringify(waits));
}
