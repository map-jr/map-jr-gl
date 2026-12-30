// The checks of queryRenderedFeatures and querySourceFeatures of circles, lines and fills, sparse vector tiles,
// GeoJSON clusters. test/interact.mjs runs them in each renderer, on the page of the demo (see
// docs/development.md).
import {browser, check, idle} from './setup.mjs';

export default async function queries({page, mode}) {
    // queryRenderedFeatures, as in MapLibre but with a promise: at a point, in a box, and with a list of layers.
    // (The second point is 0.01° to the east and must be on the screen, so the check sets its view and puts back the
    // one that the areas before it left; #5760.)
    const left = await page.evaluate(() => {
        const m = window.map, c = m.getCenter(), view = {center: [c.lng, c.lat], zoom: m.getZoom(), bearing: m.getBearing(), pitch: m.getPitch()};
        m.jumpTo({center: [-74.0065, 40.7085], zoom: 14.3, bearing: 0, pitch: 0});
        return view;
    });
    await idle(page);
    const rendered = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), p = m.project(c);
        m.addSource('asked', {type: 'geojson', data: {type: 'FeatureCollection', features: [
            {type: 'Feature', id: 7, properties: {kind: 'spot'}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}},
            {type: 'Feature', id: 8, properties: {kind: 'far'}, geometry: {type: 'Point', coordinates: [c.lng + 0.01, c.lat]}}]}});
        m.addLayer({id: 'asked', type: 'circle', source: 'asked', paint: {'circle-radius': 6}});
        let at = [];
        for (let i = 0; i < 100 && !at.length; i++) { await new Promise(r => setTimeout(r, 100)); at = await m.queryRenderedFeatures(p, {layers: ['asked']}); }
        const far = m.project([c.lng + 0.01, c.lat]);
        const box = await m.queryRenderedFeatures([[p.x - 5, p.y - 20], [far.x + 5, p.y + 20]], {layers: ['asked']});
        const all = await m.queryRenderedFeatures(), filtered = await m.queryRenderedFeatures({layers: ['asked'], filter: ['==', ['get', 'kind'], 'far']});
        const source = await m.querySourceFeatures('asked');
        const out = {point: at.map(f => f.id), layer: at[0]?.layer?.id, geometry: at[0]?.geometry?.type, box: box.map(f => f.id).sort(), all: all.length, top: all[0]?.layer?.id, filtered: filtered.map(f => f.id), source: source.length};
        // A layer removed while a query is in flight: its features are left out, so every feature has a `layer` (#705).
        const pending = m.queryRenderedFeatures(p, {layers: ['asked']});
        m.removeLayer('asked');
        const gone = await pending;
        out.removed = gone.length; out.noLayer = gone.filter(f => !f.layer).length;
        m.removeSource('asked');
        return out;
    });
    await page.evaluate(view => window.map.jumpTo(view), left);
    check(`[${mode}] queryRenderedFeatures: a point, a box, all layers (top layer first), a filter; querySourceFeatures; a layer removed during a query`,
        rendered.removed === 0 && rendered.noLayer === 0 && rendered.point.join() === '7' && rendered.layer === 'asked' && rendered.geometry === 'Point' && rendered.box.join() === '7,8' && rendered.all > 10 && rendered.top === 'asked' && rendered.filtered.join() === '8' && rendered.source === 2, JSON.stringify(rendered));

    // A circle layer finds a polygon at its vertices only, and a fill layer never finds a point, as in MapLibre (#4256).
    const byType = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), d = 0.002, p = m.project(c), v = m.project([c.lng + d, c.lat + d]);
        m.addSource('typed', {type: 'geojson', data: {type: 'FeatureCollection', features: [
            {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}},
            {type: 'Feature', id: 2, properties: {}, geometry: {type: 'Polygon', coordinates: [[[c.lng - d, c.lat - d], [c.lng + d, c.lat - d], [c.lng + d, c.lat + d], [c.lng - d, c.lat + d], [c.lng - d, c.lat - d]]]}}]}});
        m.addLayer({id: 'typed-circle', type: 'circle', source: 'typed', paint: {'circle-radius': 4}});
        m.addLayer({id: 'typed-fill', type: 'fill', source: 'typed'});
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures(p, {layers: ['typed-circle']}); }
        const ids = async (at, layer) => (await m.queryRenderedFeatures(at, {layers: [layer]})).map(f => f.id).sort().join();
        const inside = {x: p.x + (v.x - p.x) / 2, y: p.y + (v.y - p.y) / 2};
        const out = {center: await ids(p, 'typed-circle'), inside: await ids(inside, 'typed-circle'), vertex: await ids(v, 'typed-circle'), fillCenter: await ids(p, 'typed-fill'), fillInside: await ids(inside, 'typed-fill')};
        m.removeLayer('typed-circle'); m.removeLayer('typed-fill'); m.removeSource('typed');
        return out;
    });
    check(`[${mode}] queryRenderedFeatures: a circle layer finds a polygon at its vertices and not inside it, and a fill layer finds no point`,
        byType.center === '1' && byType.inside === '' && byType.vertex === '2' && byType.fillCenter === '2' && byType.fillInside === '2', JSON.stringify(byType));

    // A heatmap layer finds a feature within its `heatmap-radius` (30 pixels by default), as MapLibre GL JS does (#4770).
    const heat = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), p = m.project(c);
        m.addSource('heat', {type: 'geojson', data: {type: 'FeatureCollection', features: [
            {type: 'Feature', id: 1, properties: {r: 20}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}]}});
        m.addLayer({id: 'heat-default', type: 'heatmap', source: 'heat'});
        m.addLayer({id: 'heat-data', type: 'heatmap', source: 'heat', paint: {'heatmap-radius': ['get', 'r']}});
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures(p, {layers: ['heat-default']}); }
        const ids = async (dx, layer) => (await m.queryRenderedFeatures([p.x + dx, p.y], {layers: [layer]})).map(f => f.layer.id + ':' + f.id).join();
        const out = {at: await ids(0, 'heat-default'), near: await ids(25, 'heat-default'), far: await ids(35, 'heat-default'), dataNear: await ids(15, 'heat-data'), dataFar: await ids(25, 'heat-data')};
        m.removeLayer('heat-default'); m.removeLayer('heat-data'); m.removeSource('heat');
        return out;
    });
    check(`[${mode}] queryRenderedFeatures: a heatmap layer finds a feature within heatmap-radius, also from a property (#4770)`,
        heat.at === 'heat-default:1' && heat.near === 'heat-default:1' && heat.far === '' && heat.dataNear === 'heat-data:1' && heat.dataFar === '', JSON.stringify(heat));


    // A circle whose `circle-radius` is an expression is found within its own radius, as in MapLibre (#1911): a
    // radius of 30 pixels from a property, and one of 30 pixels by zoom, are found at 20 pixels from the center.
    const sized = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), p = m.project(c), z = m.getZoom();
        m.addSource('sized', {type: 'geojson', data: {type: 'FeatureCollection', features: [
            {type: 'Feature', id: 1, properties: {r: 30}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}},
            {type: 'Feature', id: 2, properties: {r: 4}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}]}});
        m.addLayer({id: 'by-data', type: 'circle', source: 'sized', paint: {'circle-radius': ['get', 'r']}});
        m.addLayer({id: 'by-zoom', type: 'circle', source: 'sized', filter: ['==', ['id'], 1], paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 30, 24, 30]}});
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures(p, {layers: ['by-data']}); }
        // The array that the call gives at once (from the GeoJSON on the page) uses the same radius.
        const now = [...m.queryRenderedFeatures([p.x + 20, p.y], {layers: ['by-data', 'by-zoom']})];
        const near = await m.queryRenderedFeatures([p.x + 20, p.y], {layers: ['by-data', 'by-zoom']});
        // The same on a map with pitch 45, where a circle is tested on the screen (#1942).
        const pitch = m.getPitch();
        m.jumpTo({pitch: 45});
        const q = m.project(c), tiltedNow = [...m.queryRenderedFeatures([q.x + 20, q.y], {layers: ['by-data', 'by-zoom']})];
        const tilted = await m.queryRenderedFeatures([q.x + 20, q.y], {layers: ['by-data', 'by-zoom']});
        m.jumpTo({pitch});
        m.removeLayer('by-data'); m.removeLayer('by-zoom'); m.removeSource('sized');
        return {zoom: z, near: near.map(f => `${f.layer.id}:${f.id}`).sort(), now: now.map(f => `${f.layer.id}:${f.id}`).sort(),
            tilted: tilted.map(f => `${f.layer.id}:${f.id}`).sort(), tiltedNow: tiltedNow.map(f => `${f.layer.id}:${f.id}`).sort()};
    });
    check(`[${mode}] queryRenderedFeatures: a circle-radius from a property or the zoom is the radius of the query, also in the array at once`, sized.near.join() === 'by-data:1,by-zoom:1' && sized.now.join() === 'by-data:1,by-zoom:1', JSON.stringify(sized));
    check(`[${mode}] queryRenderedFeatures: on a tilted map a circle-radius from a property or the zoom is the radius of the query, also in the array at once (#1942)`,
        sized.tilted.join() === 'by-data:1,by-zoom:1' && sized.tiltedNow.join() === 'by-data:1,by-zoom:1', JSON.stringify(sized));

    // A circle whose center lies in the next tile is found at its edge, as in MapLibre (#2024): the choice of tiles grows
    // by the largest radius of the layer, from a constant or the zoom (a size from the data: below). Circles of 170 pixels 150 pixels east
    // of a tile edge are queried 15 pixels west of it, flat and with pitch 45.
    const neighbor = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:800px;height:600px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: []}});
        await new Promise(r => m.once('load', r));
        const b = m.project([0, 0]), pt = m.unproject([b.x + 150, b.y]);
        m.addSource('s', {type: 'geojson', data: {type: 'Feature', id: 1, properties: {r: 170}, geometry: {type: 'Point', coordinates: [pt.lng, pt.lat]}}});
        m.addLayer({id: 'zoom', type: 'circle', source: 's', paint: {'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 170, 24, 170]}});
        m.addLayer({id: 'const', type: 'circle', source: 's', paint: {'circle-radius': 170}});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "querySourceFeatures finds the features of a source while the layers of"')), 30000); });
        const out = {};
        for (const pitch of [0, 45]) {
            m.jumpTo({pitch});
            const c = m.project([0, 0]), q = [c.x - 15, c.y];
            out[pitch] = {now: [...m.queryRenderedFeatures(q)].map(f => f.layer.id).sort().join(), later: (await m.queryRenderedFeatures(q)).map(f => f.layer.id).sort().join()};
        }
        // (A query of all features of the source has no reach that bounds it, and still finds the feature.)
        out.source = {now: m.querySourceFeatures('s').length, later: (await m.querySourceFeatures('s')).length};
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] querySourceFeatures finds the features of a source while the layers of the source have large circles (#2024)`,
        neighbor.source.now === 1 && neighbor.source.later === 1, JSON.stringify(neighbor.source));
    check(`[${mode}] queryRenderedFeatures: a large circle whose center lies in the next tile is found at its edge, flat and tilted, also in the array at once (#2024)`,
        [0, 45].every(p => neighbor[p].now === 'const,zoom' && neighbor[p].later === 'const,zoom'), JSON.stringify(neighbor));

    // A circle whose size comes from the data reaches as far as its largest size in the data, as MapLibre takes the largest
    // value of each bucket (`getMaximumPaintValue`; #2190). A circle of 700 pixels from `get`, and one of 10 pixels with
    // a stroke of 690 pixels from `get`, and one of 700 pixels from the state of a promoted id, 600 pixels east of a tile edge, are queried 15 pixels west of it, flat and with pitch 45.
    // (The map is 1400 pixels wide, so that it draws the tile of the point: it draws no feature of another tile, and a query finds none, #5772.)
    const farData = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:1400px;height:600px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: []}});
        await new Promise(r => m.once('load', r));
        const b = m.project([0, 0]), pt = m.unproject([b.x + 600, b.y]);
        m.addSource('s', {type: 'geojson', data: {type: 'Feature', id: 1, properties: {r: 700}, geometry: {type: 'Point', coordinates: [pt.lng, pt.lat]}}});
        m.addLayer({id: 'radius', type: 'circle', source: 's', paint: {'circle-radius': ['get', 'r']}});
        m.addLayer({id: 'stroke', type: 'circle', source: 's', paint: {'circle-radius': 10, 'circle-stroke-width': ['-', ['get', 'r'], 10]}});
        // (A size from the feature state of a source with `promoteId`.)
        m.addSource('p', {type: 'geojson', promoteId: 'key', data: {type: 'Feature', properties: {key: 'a'}, geometry: {type: 'Point', coordinates: [pt.lng, pt.lat]}}});
        m.addLayer({id: 'state', type: 'circle', source: 'p', paint: {'circle-radius': ['coalesce', ['feature-state', 'r'], 5]}});
        m.setFeatureState({source: 'p', id: 'a'}, {r: 700});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a circle of 700 pixels from the data whose"')), 30000); });
        const out = {};
        for (const pitch of [0, 45]) {
            m.jumpTo({pitch});
            const c = m.project([0, 0]), q = [c.x - 15, c.y];
            out[pitch] = {now: [...m.queryRenderedFeatures(q)].map(f => f.layer.id).sort().join(), later: (await m.queryRenderedFeatures(q)).map(f => f.layer.id).sort().join()};
        }
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] queryRenderedFeatures: a circle of 700 pixels from the data whose center lies in the next tile is found at its edge, flat and tilted, also in the array at once (#2190)`,
        [0, 45].every(p => farData[p].now === 'radius,state,stroke' && farData[p].later === 'radius,state,stroke'), JSON.stringify(farData));

    // A line whose `line-width`, `line-gap-width` or `line-offset` comes from the data reaches as far as its largest value
    // in the data, as MapLibre takes the largest value of each bucket (`getMaximumPaintValue`; #2268). A line 600 pixels
    // east of a tile edge, 1300 pixels wide, with a gap of 1300 pixels, or moved 600 pixels west by its offset, is queried
    // 15 pixels west of the edge, flat and with pitch 45, on a map that is wide enough to draw the tile of the line.
    const farLine = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:1400px;height:600px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: []}});
        await new Promise(r => m.once('load', r));
        const b = m.project([0, 0]), s = m.unproject([b.x + 600, b.y + 200]), n = m.unproject([b.x + 600, b.y - 200]);
        m.addSource('s', {type: 'geojson', data: {type: 'Feature', properties: {w: 1300, g: 1300, o: 600}, geometry: {type: 'LineString', coordinates: [[n.lng, n.lat], [s.lng, s.lat]]}}});
        m.addLayer({id: 'width', type: 'line', source: 's', paint: {'line-width': ['get', 'w']}});
        m.addLayer({id: 'gap', type: 'line', source: 's', paint: {'line-width': 2, 'line-gap-width': ['get', 'g']}});
        m.addLayer({id: 'offset', type: 'line', source: 's', paint: {'line-width': 40, 'line-offset': ['get', 'o']}});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a line whose width, gap or offset from the data"')), 30000); });
        const out = {};
        for (const pitch of [0, 45]) {
            m.jumpTo({pitch});
            const c = m.project([0, 0]), q = [c.x - 15, c.y];
            out[pitch] = {now: [...m.queryRenderedFeatures(q)].map(f => f.layer.id).sort().join(), later: (await m.queryRenderedFeatures(q)).map(f => f.layer.id).sort().join()};
        }
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] queryRenderedFeatures: a line whose width, gap or offset from the data reaches past its tile is found, flat and tilted, also in the array at once (#2268)`,
        [0, 45].every(p => farLine[p].now === 'gap,offset,width' && farLine[p].later === 'gap,offset,width'), JSON.stringify(farLine));

    // A circle of a steep or rolled map grows toward the camera: the circle of a feature below the screen covers points far up,
    // also above the horizon, and the query finds it there, at once and from the tiles. A point of the sky that no circle covers
    // has nothing. (MapLibre GL JS draws these circles and finds none of them at these points.)
    const fromBelow = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
        // (The middle of a tile: the features lie below the screen.)
        const at = (x, y, z) => [(x + 0.5) / 2 ** z * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / 2 ** z))) * 180 / Math.PI];
        for (const [view, places, radius, points] of [
            [{center: [8, 47], zoom: 12, pitch: 85}, [at(8555, 5768, 14), at(8556, 5768, 14)], 100, [[10, 110, '0'], [10, 160, '0'], [730, 130, '1'], [10, 300, '0'], [400, 40, '']]],
            [{center: [8, 47], zoom: 8, pitch: 85, roll: 25}, [at(1069, 732, 11), at(1070, 732, 11)], 60, [[250, 510, '0'], [330, 470, '0'], [710, 290, '1'], [790, 230, '1'], [100, 100, '']]]]) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:800px;height:600px'}));
            const m = new mod.Map({container: el, renderer, attributionControl: false, maxPitch: 85, ...view, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection',
                features: places.map((coordinates, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates}}))}}}, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-radius': radius}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: the circle of a feature below the screen"')), 30000); });
            const names = found => [...found].map(f => f.properties.i).sort().join();
            for (const [x, y, want] of points) out.push({x, y, want, now: names(m.queryRenderedFeatures([x, y])), later: names(await m.queryRenderedFeatures([x, y]))});
            m.remove(); el.remove();
        }
        return out;
    }, mode);
    check(`[${mode}] queryRenderedFeatures: the circle of a feature below the screen is found where it is drawn on a steep or rolled map, also above the horizon (#5772)`,
        fromBelow.length === 10 && fromBelow.every(p => p.now === p.want && p.later === p.want), JSON.stringify(fromBelow));

    // The reach of a circle whose size comes from the data follows the paint of the tiles held now, as MapLibre takes the
    // largest value of the buckets it has (#2269). The circle grows from 7 to 700 pixels with `setPaintProperty` and
    // shrinks again, and a new layer starts at 700 pixels and shrinks. Where the engine runs on the page, the queries that
    // reach the tile workers are counted: a small circle asks as few tiles as before it grew.
    const followPaint = await page.evaluate(async renderer => {
        let n = 0; const post = MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage = function (msg, ...rest) { if (msg?.type === 'query') n++; return post.call(this, msg, ...rest); };
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:800px;height:600px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: []}});
        await new Promise(r => m.once('load', r));
        const b = m.project([0, 0]), pt = m.unproject([b.x + 600, b.y + 100]), small = ['*', 0.01, ['get', 'r']];
        m.addSource('s', {type: 'geojson', data: {type: 'Feature', properties: {r: 700}, geometry: {type: 'Point', coordinates: [pt.lng, pt.lat]}}});
        m.addLayer({id: 'c', type: 'circle', source: 's', paint: {'circle-radius': small}});
        const idle = () => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: the reach of a circle whose size comes from the"')), 30000); }), c = m.project([0, 0]), q = [c.x - 15, c.y + 100], out = {main: m.renderer === 'main'};
        const ask = async k => { await idle(); n = 0; out[k] = [(await m.queryRenderedFeatures(q)).length, n]; };
        await ask('small');
        m.setPaintProperty('c', 'circle-radius', ['get', 'r']); await ask('large');
        m.setPaintProperty('c', 'circle-radius', small); await ask('smallAgain');
        m.removeLayer('c'); m.addLayer({id: 'd', type: 'circle', source: 's', paint: {'circle-radius': ['get', 'r']}}); await ask('newLarge');
        m.setPaintProperty('d', 'circle-radius', small); await ask('newSmall');
        MessagePort.prototype.postMessage = post;
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] queryRenderedFeatures: the reach of a circle whose size comes from the data follows setPaintProperty, larger and smaller (#2269)`,
        followPaint.large[0] === 1 && followPaint.newLarge[0] === 1 && followPaint.small[0] === 0 && followPaint.newSmall[0] === 0
        && (!followPaint.main || followPaint.large[1] > followPaint.small[1] && followPaint.smallAgain[1] === followPaint.small[1] && followPaint.newSmall[1] === followPaint.small[1]),
        JSON.stringify(followPaint));

    // A circle with a radius far larger than the map is found on a tilted map, as in MapLibre (#2230): the rectangle
    // that chooses the tiles is cut to the canvas and one tile. Ten circles, pitch 60, a point and a box.
    const huge = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
        const features = Array.from({length: 10}, (_, i) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [i * 0.005, Math.sin(i) * 0.02]}}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, pitch: 60, style: {version: 8,
            sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'huge', type: 'circle', source: 's', paint: {'circle-radius': 100000}}]}});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a circle-radius of 100000 on a map with pitch"')), 30000); });
        const c = m.project([0, 0]), out = {};
        out.point = {now: m.queryRenderedFeatures([c.x, c.y]).length, later: (await m.queryRenderedFeatures([c.x, c.y])).length};
        out.box = {now: m.queryRenderedFeatures([[0, 0], [400, 300]]).length, later: (await m.queryRenderedFeatures([[0, 0], [400, 300]])).length};
        m.remove(); el.remove();
        return out;
    }, mode);
    check(`[${mode}] queryRenderedFeatures: a circle-radius of 100000 on a map with pitch 60 finds every feature, by a point and by a box, also in the array at once (#2230)`,
        [huge.point, huge.box].every(r => r.now === 10 && r.later === 10), JSON.stringify(huge));

    // A size from `feature-state` is the size of the query with the state of the feature, as in MapLibre (#1959): a
    // state makes a circle 30 pixels wide, a stroke reach 30 pixels and a line 20 pixels wide, and each is found at
    // (20, 8) pixels from the center, flat and on a tilted map.
    const stated = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), p = m.project(c), a = m.unproject([p.x - 100, p.y]), b = m.unproject([p.x + 100, p.y]), big = ['boolean', ['feature-state', 'big'], false];
        m.addSource('st-p', {type: 'geojson', data: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}});
        m.addSource('st-l', {type: 'geojson', data: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'LineString', coordinates: [[a.lng, a.lat], [b.lng, b.lat]]}}});
        m.addLayer({id: 'st-r', type: 'circle', source: 'st-p', paint: {'circle-radius': ['case', big, 30, 4]}});
        m.addLayer({id: 'st-s', type: 'circle', source: 'st-p', paint: {'circle-radius': 4, 'circle-stroke-width': ['case', big, 26, 0]}});
        m.addLayer({id: 'st-w', type: 'line', source: 'st-l', paint: {'line-width': ['case', big, 20, 4]}});
        m.setFeatureState({source: 'st-p', id: 1}, {big: true}); m.setFeatureState({source: 'st-l', id: 1}, {big: true});
        const layers = ['st-r', 'st-s', 'st-w'], ids = found => found.map(f => f.layer.id).sort().join();
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures(p, {layers}); }
        const now = ids([...m.queryRenderedFeatures([p.x + 20, p.y + 8], {layers})]), later = ids(await m.queryRenderedFeatures([p.x + 20, p.y + 8], {layers}));
        const pitch = m.getPitch();
        m.jumpTo({pitch: 45});
        const q = m.project(c), tiltedNow = ids([...m.queryRenderedFeatures([q.x + 20, q.y], {layers: ['st-r', 'st-s']})]), tilted = ids(await m.queryRenderedFeatures([q.x + 20, q.y], {layers: ['st-r', 'st-s']}));
        m.jumpTo({pitch});
        for (const id of layers) m.removeLayer(id);
        m.removeSource('st-p'); m.removeSource('st-l');
        return {now, later, tiltedNow, tilted};
    });
    check(`[${mode}] queryRenderedFeatures: a circle-radius, circle-stroke-width or line-width from feature-state is the size of the query, flat and tilted, also in the array at once (#1959)`,
        stated.now === 'st-r,st-s,st-w' && stated.later === 'st-r,st-s,st-w' && stated.tiltedNow === 'st-r,st-s' && stated.tilted === 'st-r,st-s', JSON.stringify(stated));

    // A line whose `line-width` is an expression is found within half of its own width, as in MapLibre (#1941): a width
    // of 20 pixels from a property, one of 20 pixels by zoom, and a gap of 16 pixels between two lines of 2 pixels are
    // found at 8 pixels from the center line; a line of 4 pixels from a property is not.
    const wide = await page.evaluate(async () => {
        const m = window.map, p = m.project(m.getCenter()), a = m.unproject([p.x - 100, p.y]), b = m.unproject([p.x + 100, p.y]);
        const line = (id, properties) => ({type: 'Feature', id, properties, geometry: {type: 'LineString', coordinates: [[a.lng, a.lat], [b.lng, b.lat]]}});
        m.addSource('wide', {type: 'geojson', data: {type: 'FeatureCollection', features: [line(1, {w: 20, g: 16}), line(2, {w: 4, g: 0})]}});
        m.addLayer({id: 'w-data', type: 'line', source: 'wide', paint: {'line-width': ['get', 'w']}});
        m.addLayer({id: 'w-zoom', type: 'line', source: 'wide', filter: ['==', ['id'], 1], paint: {'line-width': ['interpolate', ['linear'], ['zoom'], 0, 20, 24, 20]}});
        m.addLayer({id: 'w-gap', type: 'line', source: 'wide', paint: {'line-width': 2, 'line-gap-width': ['get', 'g']}});
        const layers = ['w-data', 'w-zoom', 'w-gap'];
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures(p, {layers: ['w-data']}); }
        const now = [...m.queryRenderedFeatures([p.x, p.y + 8], {layers})];
        const near = await m.queryRenderedFeatures([p.x, p.y + 8], {layers});
        layers.forEach(l => m.removeLayer(l)); m.removeSource('wide');
        return {near: near.map(f => `${f.layer.id}:${f.id}`).sort(), now: now.map(f => `${f.layer.id}:${f.id}`).sort()};
    });
    check(`[${mode}] queryRenderedFeatures: a line-width or line-gap-width from a property or the zoom is the width of the query, also in the array at once`, wide.near.join() === 'w-data:1,w-gap:1,w-zoom:1' && wide.now.join() === 'w-data:1,w-gap:1,w-zoom:1', JSON.stringify(wide));

    // A thin line is found only within half of its width, with no minimum, as in MapLibre GL JS (#2003): a line of
    // 1 pixel (a number, and from a property) is found on its center line and not 2 pixels away.
    const thin = await page.evaluate(async () => {
        const m = window.map, p = m.project(m.getCenter()), a = m.unproject([p.x - 100, p.y]), b = m.unproject([p.x + 100, p.y]);
        m.addSource('thin', {type: 'geojson', data: {type: 'Feature', id: 1, properties: {w: 1}, geometry: {type: 'LineString', coordinates: [[a.lng, a.lat], [b.lng, b.lat]]}}});
        m.addLayer({id: 't-number', type: 'line', source: 'thin', paint: {'line-width': 1}});
        m.addLayer({id: 't-data', type: 'line', source: 'thin', paint: {'line-width': ['get', 'w']}});
        const layers = ['t-number', 't-data'], ids = fs => fs.map(f => f.layer.id).sort().join();
        let on = [];
        for (let i = 0; i < 100 && on.length < 2; i++) { await new Promise(r => setTimeout(r, 100)); on = await m.queryRenderedFeatures(p, {layers}); }
        const off = await m.queryRenderedFeatures([p.x, p.y + 2], {layers});
        layers.forEach(l => m.removeLayer(l)); m.removeSource('thin');
        return {on: ids(on), off: ids(off)};
    });
    check(`[${mode}] queryRenderedFeatures: a line of 1 pixel is found on its center line and not 2 pixels away (#2003)`, thin.on === 't-data,t-number' && thin.off === '', JSON.stringify(thin));

    // A line layer without `line-width` is queried with the default of the style specification, 1 pixel, as in MapLibre
    // GL JS 6.17 (#2002). With a `line-gap-width` of 4 the line reaches 3 pixels from its center line, so a point 4.5
    // pixels away misses it (a width of 4 reached 6). (Without a gap the 3-pixel minimum of #2003 hides the default.)
    if (mode === 'main') {
        const run = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const coordinates = [[-20, 0], [20, 0]];
            const m = new mod.Map({container: el, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}}},
                layers: [{id: 'gap', type: 'line', source: 'l', paint: {'line-gap-width': 4}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: a line without line-width is queried with the width"')), 30000); });
            const p = m.project([0, 0]), hit = async dy => (await m.queryRenderedFeatures([p.x, p.y + dy], {layers: ['gap']})).length > 0;
            const out = {at2: await hit(2), at4_5: await hit(4.5)};
            m.remove(); el.remove();
            return out;
        }, lib);
        const ours = await run('ours'), ml = await run('ml');
        check('maplibre-compat: a line without line-width is queried with the width of 1 pixel of the style specification, as MapLibre GL JS (#2002)',
            ours.at2 && !ours.at4_5 && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // A circle with `circle-translate` is found where it is drawn and not at its feature, as in MapLibre (#1910). With
    // the anchor `map` the translation turns with the bearing: [60, 0] at a bearing of 90 is 60 pixels up.
    const translated = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter(), bearing = m.getBearing();
        m.addSource('moved', {type: 'geojson', data: {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}]}});
        m.addLayer({id: 'moved-view', type: 'circle', source: 'moved', paint: {'circle-radius': 5, 'circle-translate': [60, 0], 'circle-translate-anchor': 'viewport'}});
        m.addLayer({id: 'moved-map', type: 'circle', source: 'moved', paint: {'circle-radius': 5, 'circle-translate': [60, 0]}});
        m.jumpTo({bearing: 90});
        const p = m.project(c), layers = ['moved-view', 'moved-map'], ids = fs => fs.map(f => f.layer.id).sort().join();
        let ready = [];
        for (let i = 0; i < 100 && !ready.length; i++) { await new Promise(r => setTimeout(r, 100)); ready = await m.queryRenderedFeatures([p.x + 60, p.y], {layers}); }
        const out = {right: ids(ready), up: ids(await m.queryRenderedFeatures([p.x, p.y - 60], {layers})), at: ids(await m.queryRenderedFeatures(p, {layers})),
            nowRight: ids([...m.queryRenderedFeatures([p.x + 60, p.y], {layers})]), nowUp: ids([...m.queryRenderedFeatures([p.x, p.y - 60], {layers})]), nowAt: ids([...m.queryRenderedFeatures(p, {layers})])};
        m.removeLayer('moved-view'); m.removeLayer('moved-map'); m.removeSource('moved'); m.jumpTo({bearing});
        return out;
    });
    check(`[${mode}] queryRenderedFeatures: a circle with circle-translate is found where it is drawn, also in the array at once`,
        translated.right === 'moved-view' && translated.up === 'moved-map' && translated.at === '' && translated.nowRight === 'moved-view' && translated.nowUp === 'moved-map' && translated.nowAt === '', JSON.stringify(translated));

    // A fill, a line and a fill extrusion are found where `fill-translate`, `line-translate` and
    // `fill-extrusion-translate` draw them and not at their features, as in MapLibre GL JS 6.17 (#1975). At a bearing of
    // 90 the fill ([60, 0], viewport) is 60 pixels right, the line ([60, 0], anchor map) 60 pixels up and the extrusion
    // ([0, 60], viewport) 60 pixels down.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-2, -2], [2, -2], [2, 2], [-2, 2], [-2, -2]]]}};
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-2, 0], [2, 0]]}};
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, bearing: 90, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {a: {type: 'geojson', data: square}, l: {type: 'geojson', data: line}},
                layers: [
                    {id: 'fill', type: 'fill', source: 'a', paint: {'fill-translate': [60, 0], 'fill-translate-anchor': 'viewport'}},
                    {id: 'line', type: 'line', source: 'l', paint: {'line-width': 4, 'line-translate': [60, 0]}},
                    {id: 'extrusion', type: 'fill-extrusion', source: 'a', paint: {'fill-extrusion-translate': [0, 60], 'fill-extrusion-translate-anchor': 'viewport'}},
                ]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a fill, line and fill extrusion with"')), 30000); });
            // (MapLibre GL JS gives a feature without an id once per tile: the check compares the names of the layers.)
            const p = m.project([0, 0]), ids = fs => [...new Set([...fs].map(f => f.layer.id))].sort().join();
            const out = {};
            for (const [name, pt] of Object.entries({right: [p.x + 60, p.y], up: [p.x, p.y - 60], down: [p.x, p.y + 60], at: [p.x, p.y]})) {
                out[name] = ids(await m.queryRenderedFeatures(pt));
                out[`now-${name}`] = ids(m.queryRenderedFeatures(pt));
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures: a fill, line and fill extrusion with *-translate are found where they are drawn, as MapLibre GL JS, also in the array at once (#1975)`,
            ours.right === 'fill' && ours.up === 'line' && ours.down === 'extrusion' && ours.at === '' && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // On a pitched map `fill-translate`, `line-translate` and `fill-extrusion-translate` move the layer in tile units, as
    // MapLibre GL JS does (#2438): [0, 150] at a pitch of 60 is not 150 pixels of the screen, so the layers are found
    // where they are drawn. A column of points is queried, with both anchors at a bearing of 0 and of 30, and with the
    // array at once and the promise; the rows that find each layer must be the same as in MapLibre GL JS.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const poly = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.3, -0.05], [0.3, -0.05], [0.3, 0.05], [-0.3, 0.05], [-0.3, -0.05]]]}};
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-0.3, 0], [0.3, 0]]}};
            const out = {};
            for (const [bearing, anchor] of [[0, 'map'], [30, 'map'], [30, 'viewport']]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:600px'}));
                const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 9, pitch: 60, bearing, attributionControl: false, fadeDuration: 0, style: {version: 8,
                    sources: {a: {type: 'geojson', data: poly}, l: {type: 'geojson', data: line}},
                    layers: [
                        {id: 'fill', type: 'fill', source: 'a', paint: {'fill-translate': [0, 150], 'fill-translate-anchor': anchor}},
                        {id: 'extrusion', type: 'fill-extrusion', source: 'a', paint: {'fill-extrusion-height': 10, 'fill-extrusion-translate': [0, 150], 'fill-extrusion-translate-anchor': anchor}},
                        {id: 'line', type: 'line', source: 'l', paint: {'line-width': 30, 'line-translate': [0, 150], 'line-translate-anchor': anchor}},
                    ]}});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a pitched map: fill-translate"')), 30000); });
                const p = m.project([0, 0]), rows = {};
                for (let y = 0; y < 600; y += 6) {
                    const pt = [p.x, y];
                    for (const [key, fs] of [['array', m.queryRenderedFeatures(pt)], ['promise', await m.queryRenderedFeatures(pt)]]) {
                        for (const id of new Set([...fs].map(f => f.layer.id))) (rows[`${key} ${id}`] ??= []).push(y);
                    }
                }
                out[`${bearing} ${anchor}`] = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, `${v[0]}..${v[v.length - 1]} (${v.length})`]));
                m.remove(); el.remove();
            }
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] a pitched map: queryRenderedFeatures finds a fill, line and fill extrusion moved by *-translate in tile units, as MapLibre GL JS (#2438)`,
            JSON.stringify(ours) === JSON.stringify(ml) && Object.values(ours).every(o => Object.keys(o).length === 6), JSON.stringify({ours, ml}));
    }

    // A line of a vector source without an id that crosses the edge of two tiles is found once for each tile that holds a
    // part of it, as in MapLibre GL JS 6.17 (#2088): two times in a box over both tiles, and one time in a box over one
    // tile, although the buffer of the other tile reaches into it.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            // A vector tile with one layer "a" and one line without id at y = 2048, from x0 to x1.
            const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
            const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a];
            const tile = (x0, x1) => {
                const feature = [0x18, 2, 0x22, ...len([9, ...v(zz(x0)), ...v(zz(2048)), 10, ...v(zz(x1 - x0)), 0])];
                return new Uint8Array([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(feature), 0x28, 0x80, 0x20])]).buffer;
            };
            const empty = new Uint8Array([0x1a, 5, 0x78, 2, 0x0a, 1, 0x61]).buffer, scheme = `edge${lib}${mode}`;
            // Tile 1/0/0 holds the line from its middle to its right edge and 64 units of buffer; tile 1/1/0 the rest.
            mod.addProtocol(scheme, async p => { const [, x, y] = p.url.split('://')[1].split('/').map(Number); return {data: y ? empty : x ? tile(-64, 2048) : tile(2048, 4160)}; });
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 66.5], zoom: 1, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [`${scheme}://{z}/{x}/{y}`], minzoom: 1, maxzoom: 1}},
                layers: [{id: 'edge', type: 'line', source: 'v', 'source-layer': 'a', paint: {'line-width': 4}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a vector line without id over a tile edge is"')), 30000); });
            const p = m.project([0, 66.51]), both = [[p.x - 60, p.y - 10], [p.x + 60, p.y + 10]], one = [[p.x - 60, p.y - 10], [p.x - 20, p.y + 10]];
            const out = {both: (await m.queryRenderedFeatures(both)).length, one: (await m.queryRenderedFeatures(one)).length,
                bothNow: [...m.queryRenderedFeatures(both)].length, oneNow: [...m.queryRenderedFeatures(one)].length};
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures: a vector line without id over a tile edge is found once per tile that holds a part of it, as MapLibre GL JS, also in the array at once (#2088)`,
            ours.both === 2 && ours.one === 1 && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // A tile that cannot be read (a server that answers with a page of HTML) has no features, and a query still finds the
    // features of the other sources, in both entries (#5487).
    {
        const path = `/html5487-${mode}/`;
        await page.route(u => u.pathname.startsWith(path), r => r.fulfill({status: 200, contentType: 'text/html', body: '<!DOCTYPE html><html><body>Not found</body></html>'}));
        const found = await page.evaluate(async ([path, mode]) => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js'), out = {};
            const style = {version: 8, sources: {
                bad: {type: 'vector', tiles: [`${location.origin}${path}{z}/{x}/{y}.pbf`]},
                good: {type: 'geojson', data: {type: 'Feature', id: 7, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bad', type: 'circle', source: 'bad', 'source-layer': 'a'}, {id: 'good', type: 'circle', source: 'good', paint: {'circle-radius': 8}}]};
            for (const entry of ['compat', 'main']) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
                const made = entry === 'main' ? main.createMap(el, {style, view: {center: [0, 0], zoom: 2}, renderer: mode, onError: () => {}}) : new compat.Map({container: el, style, center: [0, 0], zoom: 2, renderer: mode});
                if (entry === 'compat') made.on('error', () => {});
                const ask = () => entry === 'main' ? made.queryFeatures({x: 100, y: 100}) : made.queryRenderedFeatures([100, 100]);
                let last;
                for (let i = 0; i < 60; i++) {
                    await new Promise(r => setTimeout(r, 100));
                    last = await Promise.resolve(ask()).then(f => f.map(x => x.id).join(), e => String(e.message));
                    if (last) break;
                }
                out[entry] = last;
                if (entry === 'main') made.destroy(); else made.remove();
                el.remove();
            }
            return out;
        }, [path, mode]);
        check(`[${mode}] a query finds the feature of a source while the tiles of another source are pages of HTML, in both entries (#5487)`, found.compat === '7' && found.main === '7', JSON.stringify(found));
    }

    // A vector source with `sparse: true` draws the nearest tile above a tile that the server does not have (404), as MapLibre GL
    // JS 6.20 does (#2761). A 204 is empty on purpose and draws nothing. Only tile 0/0/0 has a polygon over the whole tile, and
    // the tiles of zoom 2 answer 204 or 404. A source without `sparse` leaves the map blank there.
    for (const status of [204, 404]) {
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
        const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a];
        const feature = [0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
        const body = Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(feature), 0x28, 0x80, 0x20])]);
        const path = `/sparse2761-${status}-${mode}/`;
        await page.route(u => u.pathname.startsWith(path), r => r.request().url().includes('/0/0/0.') ? r.fulfill({status: 200, contentType: 'application/x-protobuf', body}) : r.fulfill({status}));
        const draw = sparse => page.evaluate(async ([path, sparse, mode]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 2, ...sparse && {sparse}}},
                layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a', paint: {'fill-color': '#f00'}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a vector source with sparse: true draws"')), 30000); });
            const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const out = Array.from(g.getImageData(Math.round(bmp.width * 0.4), Math.round(bmp.height * 0.4), 1, 1).data);
            m.remove(); el.remove();
            return out;
        }, [path, sparse, mode]);
        const on = await draw(true), off = await draw(false);
        check(`[${mode}] a vector source with sparse: true ${status === 404 ? 'draws the nearest tile above a tile that answers 404' : 'draws nothing for a tile that answers 204'}, and one without it draws nothing (#2761)`,
            (status === 404 ? on[0] > 200 && on[1] < 50 && on[3] === 255 : on[3] === 0) && off[3] === 0, JSON.stringify({on, off}));
    }

    // On a pitched map a building is found on its drawn roof and walls, and the nearest building first, as in MapLibre GL JS
    // (#5236). A grid of points over three towers and a bridge is queried in both entries, and in the compat entry also at
    // once. `beside` counts the points that find a building beside its outline on the ground.
    {
        const run = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : lib === 'main' ? '/dist/map-jr-gl.js' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            // (All in the middle of one tile: MapLibre GL JS gives a building over the edge of a tile two times.)
            const o = 0.00275, house = (id, x, y, h, b = 0) => ({type: 'Feature', id, properties: {h, b}, geometry: {type: 'Polygon', coordinates: [[[x, y], [x + 0.0006, y], [x + 0.0006, y + 0.0004], [x, y + 0.0004], [x, y]].map(([a, b]) => [a + o, b + o])]}});
            const data = {type: 'FeatureCollection', features: [house(1, -0.0003, -0.0002, 120), house(2, -0.0003, 0.0006, 150), house(3, 0.0006, -0.0002, 60), house(4, -0.0012, -0.0002, 100, 70)]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:600px'}));
            const view = {center: [o, o], zoom: 16, pitch: 60, bearing: 20}, style = {version: 8, sources: {a: {type: 'geojson', data}}, layers: [
                {id: 'tall', type: 'fill-extrusion', source: 'a', filter: ['!=', ['id'], 3], paint: {'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': ['get', 'b']}},
                {id: 'outline', type: 'fill', source: 'a'},
                {id: 'low', type: 'fill-extrusion', source: 'a', filter: ['==', ['id'], 3], paint: {'fill-extrusion-height': ['get', 'h']}}]};
            const m = lib === 'main' ? mod.createMap(el, {renderer, attribution: false, maxPitch: 85, initialView: view, style}) : new mod.Map({container: el, renderer, ...view, maxPitch: 85, attributionControl: false, fadeDuration: 0, style});
            await new Promise((r, j) => { if (lib === 'main') { let off; off = m.state.subscribe(s => { if (s.idle) { off?.(); r(); } }); } else m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a building is found on its roof and its walls"')), 30000); });
            const out = {found: [], once: [], beside: 0, high: [], highOnce: []}, name = f => f.layer.id + f.id;
            for (let y = 15; y < 600; y += 30) for (let x = 15; x < 600; x += 30) {
                const q = lib === 'main' ? m.queryFeatures({x, y}) : m.queryRenderedFeatures([x, y]), once = lib === 'main' ? [] : [...q].map(name), all = (await q).map(name);
                out.found.push(all.join()); out.once.push(once.join());
                if (all.some(n => !n.startsWith('outline') && !all.includes('outline' + n.slice(-1)))) out.beside++;
            }
            // (At a high pitch, a rectangle over the horizon and the whole map find the buildings below the horizon too. MapLibre GL JS finds none in a rectangle that reaches far above the horizon.)
            const high = {...view, pitch: 72};
            if (lib === 'main') { m.update({attribution: false, maxPitch: 85, style, view: high}); } else m.jumpTo(high);
            const pitch = () => lib === 'main' ? m.state.get().view.pitch : m.getPitch();
            for (let i = 0; i < 400 && Math.abs(pitch() - 72) > 0.01; i++) await new Promise(r => setTimeout(r, 50));
            if (Math.abs(pitch() - 72) > 0.01) throw new Error(`the map has the pitch ${pitch()} and not 72 after 20 s`);
            for (const box of [[[0, 0], [600, 600]], [[100, 20], [500, 320]]]) {
                const q = lib === 'main' ? m.queryFeatures(box.map(([x, y]) => ({x, y}))) : m.queryRenderedFeatures(box), ids = l => [...new Set(l.filter(f => f.layer.id !== 'outline').map(name))].sort().join(), once = lib === 'main' ? '' : ids([...q]);
                out.high.push(ids(await q)); out.highOnce.push(once);
            }
            if (lib === 'main') m.destroy(); else m.remove();
            el.remove();
            return out;
        }, [lib, mode]);
        const ml = await run('ml'), compat = await run('compat'), main = await run('main'), same = a => a.join('|') === ml.found.join('|'), differ = a => a.map((v, i) => v === ml.found[i] ? '' : `${i}: ${v} (${ml.found[i]})`).filter(Boolean).slice(0, 4);
        check(`[${mode}] a pitched map: a building is found on its drawn roof and walls, the nearest first, as MapLibre GL JS, in both entries and also in the array at once (#5236)`,
            ml.beside > 10 && same(compat.found) && same(compat.once) && same(main.found), JSON.stringify({beside: ml.beside, compat: differ(compat.found), once: differ(compat.once), main: differ(main.found)}));
        check(`[${mode}] at pitch 72, a rectangle over the horizon and the whole map find each building in view, also at once (#5236)`,
            [compat.high, compat.highOnce, main.high].every(h => h.length === 2 && h.every(v => v === 'low3,tall1,tall2,tall4')), JSON.stringify({ml: ml.high, compat: compat.high, once: compat.highOnce, main: main.high}));
    }
    // In the main entry a vector source is sparse unless the style or its TileJSON sets `sparse: false` (#4316): without `sparse`
    // the tile of zoom 2 that answers 404 draws its ancestor 0/0/0 (red), and `sparse: false`, in the style or in the TileJSON
    // of a `url`, draws nothing there. (The check of #2761 above shows that the compat entry draws nothing without `sparse`.)
    {
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
        const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a];
        const feature = [0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
        const body = Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(feature), 0x28, 0x80, 0x20])]);
        const path = `/sparse4316-${mode}/`;
        await page.route(u => u.pathname.startsWith(path), r => {
            const url = r.request().url();
            if (url.endsWith('/tiles.json')) return r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({tilejson: '3.0.0', tiles: [url.replace('tiles.json', '{z}/{x}/{y}.pbf')], minzoom: 0, maxzoom: 2, sparse: false})});
            return url.includes('/0/0/0.') ? r.fulfill({status: 200, contentType: 'application/x-protobuf', body}) : r.fulfill({status: 404});
        });
        const draw = source => page.evaluate(async ([path, source, renderer]) => {
            const {createMap} = await import('/dist/map-jr-gl.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const tiles = {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 2};
            const src = source === 'tilejson' ? {type: 'vector', url: location.origin + path + 'tiles.json'} : source === false ? {...tiles, sparse: false} : tiles;
            const m = createMap(el, {renderer, attribution: false, initialView: {center: [0, 0], zoom: 2}, style: {version: 8, sources: {v: src},
                layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a', paint: {'fill-color': '#f00'}}]}});
            await new Promise((r, j) => { let off; off = m.state.subscribe(s => { if (s.idle) { off?.(); r(); } }); setTimeout(() => j(new Error('no idle within 30 s before the check "main entry: a vector source is sparse by default"')), 30000); });
            const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const out = Array.from(g.getImageData(Math.round(bmp.width * 0.4), Math.round(bmp.height * 0.4), 1, 1).data);
            m.destroy(); el.remove();
            return out;
        }, [path, source, mode]);
        const unset = await draw(undefined), off = await draw(false), tilejson = await draw('tilejson');
        check(`[${mode}] main entry: a vector source without sparse draws the nearest tile above a tile that answers 404, and sparse: false in the style or the TileJSON draws nothing (#4316)`,
            unset[0] > 200 && unset[1] < 50 && unset[3] === 255 && off[3] === 0 && tilejson[3] === 0, JSON.stringify({unset, off, tilejson}));
    }

    // A sparse vector tile that expires and answers 404 on its reload draws the nearest tile above it, as a tile that answers
    // 404 at its first load does (#2849). Tile 0/0/0 has layer `a` (red); the tiles of zoom 2 answer once with layer `b` (blue)
    // and `max-age=1`, and then 404. The pixel is blue first and red after the reload. (MapLibre GL JS 6.20 requests the tiles
    // above after the 404 but draws a transparent pixel; the check follows the documented behavior of `sparse`.)
    {
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
        const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a];
        const feature = [0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
        const tileOf = name => Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, name.charCodeAt(0), 0x12, ...len(feature), 0x28, 0x80, 0x20])]);
        const path = `/sparse2849-${mode}/`, answered = new Set();
        await page.route(u => u.pathname.startsWith(path), r => {
            const url = r.request().url();
            if (url.includes('/0/0/0.')) return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: tileOf('a')});
            if (answered.has(url) || !url.includes('/2/')) return r.fulfill({status: 404});
            answered.add(url);
            return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: tileOf('b'), headers: {'cache-control': 'max-age=1'}});
        });
        const out = await page.evaluate(async ([path, mode]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 2, sparse: true}},
                layers: [{id: 'a', type: 'fill', source: 'v', 'source-layer': 'a', paint: {'fill-color': '#f00'}}, {id: 'b', type: 'fill', source: 'v', 'source-layer': 'b', paint: {'fill-color': '#00f'}}]}});
            const pixel = async () => {
                const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                return Array.from(g.getImageData(Math.round(bmp.width * 0.4), Math.round(bmp.height * 0.4), 1, 1).data);
            };
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a sparse tile that reloads as 404"')), 30000); });
            const before = await pixel();
            let after = before;
            for (let i = 0; i < 100 && !(after[0] > 200 && after[2] < 50); i++) { await new Promise(r => setTimeout(r, 300)); m.triggerRepaint(); after = await pixel(); }
            m.remove(); el.remove();
            return {before, after};
        }, [path, mode]);
        check(`[${mode}] a sparse vector tile that expires and reloads as 404 draws the nearest tile above it (#2849)`,
            out.before[2] > 200 && out.before[0] < 50 && out.after[0] > 200 && out.after[2] < 50 && out.after[3] === 255, JSON.stringify(out));
    }

    // A sparse vector tile that stands in for a 404 tile asks the server for its own URL when it expires, and draws the real
    // tile when the server has it by then (#2936). Tile 0/0/0 has layer `a` (red) and `max-age=1`, which the tiles cut from it
    // inherit. Each tile of zoom 2 answers 404 until the check has read the red pixel, and then answers with layer `b` (blue).
    // (With one 404 for each tile, the tile expired and the blue one came before that read on a slow runner, #5707.)
    {
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
        const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a];
        const feature = [0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
        const tileOf = name => Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, name.charCodeAt(0), 0x12, ...len(feature), 0x28, 0x80, 0x20])]);
        const path = `/sparse2936-${mode}/`;
        let redRead = false;
        await page.exposeFunction(`redRead2936_${mode}`, () => { redRead = true; });
        await page.route(u => u.pathname.startsWith(path), r => {
            const url = r.request().url();
            if (url.includes('/0/0/0.')) return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: tileOf('a'), headers: {'cache-control': 'max-age=1'}});
            if (!url.includes('/2/')) return r.fulfill({status: 404});
            if (!redRead) return r.fulfill({status: 404});
            return r.fulfill({status: 200, contentType: 'application/x-protobuf', body: tileOf('b')});
        });
        const out = await page.evaluate(async ([path, mode]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 2, sparse: true}},
                layers: [{id: 'a', type: 'fill', source: 'v', 'source-layer': 'a', paint: {'fill-color': '#f00'}}, {id: 'b', type: 'fill', source: 'v', 'source-layer': 'b', paint: {'fill-color': '#00f'}}]}});
            const pixel = async () => {
                const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                return Array.from(g.getImageData(Math.round(bmp.width * 0.4), Math.round(bmp.height * 0.4), 1, 1).data);
            };
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a sparse stand-in tile asks for its own URL"')), 30000); });
            const before = await pixel();
            await window[`redRead2936_${mode}`]();
            let after = before;
            for (let i = 0; i < 100 && !(after[2] > 200 && after[0] < 50); i++) { await new Promise(r => setTimeout(r, 300)); m.triggerRepaint(); after = await pixel(); }
            m.remove(); el.remove();
            return {before, after};
        }, [path, mode]);
        check(`[${mode}] a sparse vector tile that stands in for a 404 tile asks the server for its own URL when it expires (#2936)`,
            out.before[0] > 200 && out.before[2] < 50 && out.after[2] > 200 && out.after[0] < 50 && out.after[3] === 255, JSON.stringify(out));
    }

    // A sparse vector tile that answers 404 is cut from its nearest ancestor and built at its own zoom, as in MapLibre GL JS
    // 6.20 (`_loadFromNearestAncestor`, #2850). Only tile 0/0/0 answers: layer `a` has a polygon over the whole tile, layer
    // `p` a point named "Map" with an icon. At zoom 2.5 the fill and the icon have the filter zoom >= 2, which the tiles of
    // zoom 2 meet and tile 0/0/0 does not. The fill is red, the icon is found, and querySourceFeatures gives the polygon
    // once for each of the four tiles of the view, as in MapLibre GL JS. (The demo style has no glyphs for MapLibre GL JS, so the label is an icon.)
    {
        const v = n => { const o = []; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); return o; };
        const zz = n => (n << 1) ^ (n >> 31), len = a => [...v(a.length), ...a], text = s => [...s].map(c => c.charCodeAt(0));
        const square = [0x18, 3, 0x22, ...len([9, ...v(zz(0)), ...v(zz(0)), 26, ...v(zz(4096)), ...v(zz(0)), ...v(zz(0)), ...v(zz(4096)), ...v(zz(-4096)), ...v(zz(0)), 15])];
        const point = [0x12, ...len([0, 0]), 0x18, 1, 0x22, ...len([9, ...v(zz(2100)), ...v(zz(2000))])];
        const body = Buffer.from([0x1a, ...len([0x78, 2, 0x0a, 1, 0x61, 0x12, ...len(square), 0x28, 0x80, 0x20]),
            0x1a, ...len([0x78, 2, 0x0a, 1, 0x70, 0x12, ...len(point), 0x1a, ...len(text('name')), 0x22, ...len([0x0a, ...len(text('Map'))]), 0x28, 0x80, 0x20])]);
        const path = `/sparse2850-${mode}/`;
        await page.route(u => u.pathname.startsWith(path), r => r.request().url().includes('/0/0/0.') ? r.fulfill({status: 200, contentType: 'application/x-protobuf', body}) : r.fulfill({status: 404}));
        const run = lib => page.evaluate(async ([lib, path, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), at2 = ['>=', ['zoom'], 2];
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2.5, attributionControl: false, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true}, style: {version: 8,
                sources: {v: {type: 'vector', tiles: [location.origin + path + '{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 4, sparse: true}},
                layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'a', filter: at2, paint: {'fill-color': '#f00'}},
                    {id: 's', type: 'symbol', source: 'v', 'source-layer': 'p', filter: at2, layout: {'icon-image': 'sq', 'icon-allow-overlap': true}}]}});
            await new Promise(r => m.once('load', r));
            m.addImage('sq', {width: 8, height: 8, data: new Uint8Array(256).fill(255)});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a sparse vector tile that answers 404 is cut from its nearest ancestor"')), 30000); });
            const bmp = await createImageBitmap(lib === 'ml' ? m.getCanvas() : await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const px = g.getImageData(Math.round(bmp.width * 0.2), Math.round(bmp.height * 0.8), 1, 1).data;
            const out = {red: px[0] > 200 && px[1] < 50 && px[3] === 255, icons: (await m.queryRenderedFeatures({layers: ['s']})).map(f => f.properties.name), polygons: (await m.querySourceFeatures('v', {sourceLayer: 'a'})).length};
            m.remove(); el.remove();
            return out;
        }, [lib, path, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] a sparse vector tile that answers 404 is cut from its nearest ancestor at its own zoom: its filter, label and queries are those of MapLibre GL JS (#2850)`,
            ours.red && ours.icons.join() === 'Map' && ours.polygons === 4 && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // A `*-translate` that is an expression or a function of the zoom is evaluated at the zoom of the map, as in
    // MapLibre GL JS (#1976). At zoom 2 the circle's interpolation gives [60, 0] (60 pixels right) and the line's
    // function with stops gives [0, 60] (60 pixels down).
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}};
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-2, 0], [2, 0]]}};
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: point}, l: {type: 'geojson', data: line}},
                layers: [
                    {id: 'circle', type: 'circle', source: 'p', paint: {'circle-radius': 5, 'circle-translate': ['interpolate', ['linear'], ['zoom'], 0, ['literal', [0, 0]], 4, ['literal', [120, 0]]]}},
                    {id: 'line', type: 'line', source: 'l', paint: {'line-width': 4, 'line-translate': {stops: [[0, [0, 0]], [4, [0, 120]]]}}},
                ]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a circle-translate and a line-translate that"')), 30000); });
            const p = m.project([0, 0]), ids = fs => [...new Set([...fs].map(f => f.layer.id))].sort().join();
            const out = {};
            for (const [name, pt] of Object.entries({right: [p.x + 60, p.y], down: [p.x, p.y + 60], at: [p.x, p.y]})) {
                out[name] = ids(await m.queryRenderedFeatures(pt));
                out[`now-${name}`] = ids(m.queryRenderedFeatures(pt));
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures: a circle-translate and a line-translate that depend on the zoom are evaluated at the zoom of the map, as MapLibre GL JS (#1976)`,
            ours.right === 'circle' && ours.down === 'line' && ours.at === '' && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // A line with `line-offset` is found where it is drawn and not at its geometry, as in MapLibre GL JS 6.17 (#2001). A
    // positive offset moves a line to the right of its direction: a line drawn east with an offset of 20 is 20 pixels
    // down, and one with an offset of -20 from a property is 20 pixels up.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const line = {type: 'Feature', properties: {o: -20}, geometry: {type: 'LineString', coordinates: [[-2, 0], [2, 0]]}};
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {l: {type: 'geojson', data: line}},
                layers: [
                    {id: 'down', type: 'line', source: 'l', paint: {'line-width': 4, 'line-offset': 20}},
                    {id: 'up', type: 'line', source: 'l', paint: {'line-width': 4, 'line-offset': ['get', 'o']}},
                ]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a line with line-offset, also from a property"')), 30000); });
            const p = m.project([0, 0]), ids = fs => [...new Set([...fs].map(f => f.layer.id))].sort().join();
            const out = {};
            for (const [name, pt] of Object.entries({down: [p.x, p.y + 20], up: [p.x, p.y - 20], at: [p.x, p.y]})) {
                out[name] = ids(await m.queryRenderedFeatures(pt));
                out[`now-${name}`] = ids(m.queryRenderedFeatures(pt));
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures: a line with line-offset, also from a property, is found where it is drawn, as MapLibre GL JS, also in the array at once (#2001)`,
            ours.down === 'down' && ours.up === 'up' && ours.at === '' && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }
    // A line layer over a polygon draws its rings, so a query finds it near a ring and not inside the polygon, and a
    // `line-offset` moves the rings too, as in MapLibre GL JS 6.17 (#2094, #2095). The square has a ring of 4 pixels; its
    // east side is queried at its middle, 15 pixels to the west and 15 pixels to the east.
    {
        const run = lib => page.evaluate(async ([lib, mode]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}};
            const m = new mod.Map({container: el, renderer: mode, center: [10, 10], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: square}},
                layers: [
                    {id: 'fill', type: 'fill', source: 'p'},
                    {id: 'ring', type: 'line', source: 'p', paint: {'line-width': 4}},
                    {id: 'off', type: 'line', source: 'p', paint: {'line-width': 4, 'line-offset': 15}},
                ]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "queryRenderedFeatures: a line layer over a polygon finds the ring and"')), 30000); });
            const e = m.project([20, 10]), c = m.project([10, 10]), only = (pt, id) => [...new Set([...m.queryRenderedFeatures(pt, {layers: [id]})].map(f => f.layer.id))].join();
            const out = {};
            for (const id of ['ring', 'off']) for (const [name, pt] of Object.entries({inside: [c.x, c.y], edge: [e.x, e.y], west: [e.x - 15, e.y], east: [e.x + 15, e.y]})) {
                out[`${id}-${name}`] = only(pt, id);
                out[`later-${id}-${name}`] = [...new Set((await m.queryRenderedFeatures(pt, {layers: [id]})).map(f => f.layer.id))].join();
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures: a line layer over a polygon finds the ring and not the inside, and line-offset moves the ring, as MapLibre GL JS (#2094, #2095)`,
            ours['ring-inside'] === '' && ours['ring-edge'] === 'ring' && (ours['off-west'] === 'off') !== (ours['off-east'] === 'off') && ours['off-edge'] === '' && JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }

    // A polygon over four tiles, whose corners turn up to 152 degrees, with an offset to each side: a query finds the line
    // where it is drawn (`missed`: places of a grid of 4 pixels where it does not) and finds it at no more places without a
    // line than MapLibre GL JS does (`extra`; #5318, #5319).
    {
        const run = (lib, offset) => page.evaluate(async ([lib, mode, offset]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:500px;height:300px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 6, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-2, 0], [2, 1], [2, -1], [-2, 0]]]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'line', source: 'p', paint: {'line-color': '#000', 'line-width': 6, 'line-offset': offset}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check of a query with line-offset (#5318)')), 30000); });
            const c = Object.assign(document.createElement('canvas'), {width: 500, height: 300}).getContext('2d', {willReadFrequently: true});
            if (lib === 'ml') await new Promise(r => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0); r(); }); m.triggerRepaint(); });
            else c.drawImage(await createImageBitmap(await m.toBlob()), 0, 0);
            const {data} = c.getImageData(0, 0, 500, 300), out = {found: 0, missed: 0, extra: 0}, asked = [];
            for (let y = 4; y < 296; y += 4) for (let x = 4; x < 496; x += 4) {
                // (A place at the edge of the line, with dark and light pixels around it, is not counted.)
                let dark = 0;
                for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (data[((y + v) * 500 + x + u) * 4] < 250) dark++;
                if (dark === 0 || dark === 25) asked.push(Promise.resolve(m.queryRenderedFeatures([x, y], {layers: ['l']})).then(f => { if (dark) out[f.length ? 'found' : 'missed']++; else if (f.length) out.extra++; }));
            }
            await Promise.all(asked);
            m.remove(); el.remove();
            return out;
        }, [lib, mode, offset]);
        const r = {};
        for (const offset of [30, -30]) for (const lib of ['ours', 'ml']) r[lib + offset] = await run(lib, offset);
        check(`[${mode}] queryRenderedFeatures: line-offset on a polygon over several tiles with sharp corners is found where it is drawn, and nowhere else (#5318, #5319)`,
            [30, -30].every(o => { const q = r['ours' + o]; return q.found > 50 && q.missed <= 1 && q.extra <= Math.max(5, r['ml' + o].extra); }), JSON.stringify(r));
    }

    // #2217: with line-offset, a miter join longer than 2 (line-miter-limit 4, a turn of 133 degrees, miter 2.5) moves
    // twice the offset along the miter, as MAX_OFFSET_MITER_LENGTH of MapLibre GL JS does. Before, it moved the full
    // miter, and the tip reached about 4 px farther. (The bisector of the corner lies near a diagonal of the tile, so
    // that MapLibre can store the extrusion of this miter in its bytes.) `tip` is the farthest dark pixel along the
    // outer bisector, in pixels from the corner.
    if (mode === 'main') {
        const run = (lib, off) => page.evaluate(async ([lib, off]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const d = 0.003, r = -21.6 * Math.PI / 180, a = r + 133 * Math.PI / 180;
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-d * Math.cos(r), -d * Math.sin(r)], [0, 0], [d * Math.cos(a), d * Math.sin(a)]]}};
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 15, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8,
                sources: {l: {type: 'geojson', data: line}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'l', type: 'line', source: 'l', layout: {'line-join': 'miter', 'line-miter-limit': 4}, paint: {'line-color': '#000', 'line-width': 10, 'line-offset': off}}]}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            const c = Object.assign(document.createElement('canvas'), {width: 300, height: 200}).getContext('2d', {willReadFrequently: true});
            await new Promise(res => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0, 300, 200); res(); }); m.triggerRepaint(); });
            const p = m.project([0, 0]), data = c.getImageData(0, 0, 300, 200).data;
            let bx = Math.cos(r) - Math.cos(a), by = Math.sin(a) - Math.sin(r), tip = -1e9;
            const bl = Math.hypot(bx, by); bx /= bl; by /= bl;
            for (let y = 0; y < 200; y++) for (let x = 0; x < 300; x++) if (data[(y * 300 + x) * 4] < 128) tip = Math.max(tip, (x + 0.5 - p.x) * bx + (y + 0.5 - p.y) * by);
            m.remove(); el.remove();
            return Math.round(tip * 10) / 10;
        }, [lib, off]);
        const r = {};
        for (const off of [0, 8]) for (const lib of ['ours', 'ml']) r[`${lib}${off}`] = await run(lib, off);
        check('[main] compat: line-offset moves a miter join longer than 2 by twice the offset along the miter, as MapLibre GL JS (#2217)',
            r.ml8 > r.ml0 + 10 && Math.abs(r.ours0 - r.ml0) <= 1.5 && Math.abs(r.ours8 - r.ml8) <= 1.5, JSON.stringify(r));
    }

    // querySourceFeatures reads the tile data of the source, as in MapLibre: also features that no layer draws
    // (a layer with `circle-radius: 0`, used for HTML markers) and features in a tile under the view but outside the
    // view. The array at once and the awaited result agree, and an awaited call does not warn (#252).
    const unseen = await page.evaluate(async () => {
        // (Point 2 is 3 pixels right of the view, in the tile of the right edge of the view.)
        const m = window.map, c = m.getCenter(), right = m.getCanvas().clientWidth, cy = m.getCanvas().clientHeight / 2, beyond = m.unproject([right + 3, cy]);
        const point = (id, lng, lat) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}});
        m.addSource('unseen', {type: 'geojson', data: {type: 'FeatureCollection', features: [point(1, c.lng, c.lat), point(2, beyond.lng, beyond.lat)]}});
        m.addLayer({id: 'unseen', type: 'circle', source: 'unseen', paint: {'circle-radius': 0}});
        const warnings = [], warn = console.warn;
        console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
        let found = [], now = [];
        try {
            for (let i = 0; i < 50 && found.length < 2; i++) { await new Promise(r => setTimeout(r, 100)); found = await m.querySourceFeatures('unseen'); }
            now = m.querySourceFeatures('unseen'); await now;
        } finally { console.warn = warn; }
        const outside = m.project(beyond).x > right;
        m.removeLayer('unseen'); m.removeSource('unseen');
        return {found: found.map(f => f.id).sort(), now: [...now].map(f => f.id).sort(), outside, warnings: warnings.filter(w => w.includes('querySourceFeatures'))};
    });
    check(`[${mode}] querySourceFeatures: features that no layer draws and features outside the view, the same at once and awaited, no warning`,
        unseen.found.join() === '1,2' && unseen.now.join() === '1,2' && unseen.outside && !unseen.warnings.length, JSON.stringify(unseen));

    // A vector source: without `await`, the array has the last answer for the same source and options, as Maputnik
    // reads it every 5 seconds (#804).
    const vectorSource = await page.evaluate(async () => {
        const m = window.map, id = Object.keys(m.getStyle().sources).find(s => m.getStyle().sources[s].type === 'vector');
        let all = [];
        for (let i = 0; i < 50 && !all.length; i++) { await new Promise(r => setTimeout(r, 100)); all = await m.querySourceFeatures(id); }
        const sourceLayer = all[0]?.sourceLayer, awaited = await m.querySourceFeatures(id, {sourceLayer});
        const now = [...m.querySourceFeatures(id, {sourceLayer})], other = [...m.querySourceFeatures(id, {sourceLayer: 'no-such-layer'})];
        return {sourceLayer, awaited: awaited.length, now: now.length, same: now.every(f => f.sourceLayer === sourceLayer), other: other.length};
    });
    check(`[${mode}] querySourceFeatures on a vector source: a call without await has the last answer for the same source and options (#804)`,
        vectorSource.awaited > 0 && vectorSource.now === vectorSource.awaited && vectorSource.same && vectorSource.other === 0, JSON.stringify(vectorSource));

    // MapLibre code reads the result of queryRenderedFeatures at once. The features of tiles are there when the code
    // asks in a click listener, and when it asks on `idle`.
    {
        await page.evaluate(async () => {
            const m = window.map, c = m.getCanvas(), tiles = p => [...m.queryRenderedFeatures(p)].filter(f => f.sourceLayer).length;
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            window.atOnce = {idle: [], click: -1};
            window.atOnceIdle = () => window.atOnce.idle.push(tiles([c.clientWidth / 2, c.clientHeight / 2]));
            m.on('idle', window.atOnceIdle); window.atOnceIdle();
            m.once('click', e => { window.atOnce.click = tiles(e.point); });
        });
        await page.waitForTimeout(1500);
        const box = await page.locator('canvas').first().boundingBox();
        await page.mouse.click(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40);
        await page.waitForTimeout(1000);
        const atOnce = await page.evaluate(() => { window.map.off('idle', window.atOnceIdle); return window.atOnce; });
        check(`[${mode}] queryRenderedFeatures read at once has the features of tiles: in a click listener, and on idle`, atOnce.click > 0 && atOnce.idle.at(-1) > 0 && atOnce.idle.length <= 3, JSON.stringify(atOnce));
    }
    // Many different questions on `idle` (30, fewer than the 64 answers that the map keeps) must not make the map fire
    // `idle` without end: after the first answers, the count of `idle` events stops growing (#717). The check uses a
    // page of its own, because its answers fill the store of the map that the next checks read.
    {
        const own = await browser.newPage({viewport: {width: 1000, height: 700}});
        await own.goto(page.url());
        await own.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const many = await own.evaluate(async () => {
            const m = window.map, c = m.getCanvas();
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            let idles = 0;
            const ask = () => { idles++; for (let i = 0; i < 30; i++) m.queryRenderedFeatures([(i * 7) % c.clientWidth, (i * 13) % c.clientHeight]); };
            m.on('idle', ask); ask();
            const counts = [];
            for (let t = 0; t < 20 && !(counts.length >= 4 && counts.at(-1) === counts.at(-4)); t++) { await new Promise(r => setTimeout(r, 500)); counts.push(idles); }
            m.off('idle', ask);
            // Then the array that each question gives at once is the kept answer: it has as many features as the
            // promise. Without kept answers, each array is empty, and the count also stops growing in the worker
            // renderer, so the count alone cannot tell the two apart (#1836).
            const points = Array.from({length: 30}, (_, i) => [(i * 7) % c.clientWidth, (i * 13) % c.clientHeight]);
            const now = points.map(p => m.queryRenderedFeatures(p).length);
            const later = (await Promise.all(points.map(p => m.queryRenderedFeatures(p)))).map(f => f.length);
            return {counts, atOnce: now.join(), awaited: later.join()};
        });
        await own.close();
        // The count must stop growing within 10 seconds: four samples in a row (1.5 seconds) are equal.
        check(`[${mode}] queryRenderedFeatures: 30 different questions on idle do not make the map fire idle without end, and then answer at once`,
            many.counts.at(-1) === many.counts.at(-4) && many.atOnce === many.awaited && many.awaited.split(',').some(n => +n > 0), JSON.stringify(many));
    }
    // react-map-gl 8 drives `onMouseEnter` and `cursor` with `queryRenderedFeatures(e.point, {layers})`, read at once in
    // its `mousemove` listener (#195). One move of the mouse onto features of tiles must reach the enter state.
    {
        // (The point is one where an awaited query finds a feature, so that the check does not depend on a thin line
        // within 3 pixels, which neither this library nor MapLibre GL JS finds; #2003.)
        const spot = await page.evaluate(async () => {
            const m = window.map, c = m.getCanvas(), layers = m.getStyle().layers.filter(l => l.source && l.type !== 'raster').map(l => l.id);
            for (let d = 0; d < 200; d += 10) for (const [dx, dy] of [[-70 - d, -30], [-70 + d, -30], [-70, -30 - d], [-70, -30 + d]])
                if ((await m.queryRenderedFeatures([c.clientWidth / 2 + dx, c.clientHeight / 2 + dy], {layers})).length) return [dx, dy];
            return [-70, -30];
        });
        await page.evaluate(() => {
            const m = window.map, layers = m.getStyle().layers.filter(l => l.source && l.type !== 'raster').map(l => l.id);
            window.hover = {enter: 0, moves: 0};
            window.hoverMove = e => { window.hover.moves++; const f = m.queryRenderedFeatures(e.point, {layers}); if (f.length && !window.hover.on) { window.hover.on = true; window.hover.enter++; } };
            m.on('mousemove', window.hoverMove);
        });
        const box = await page.locator('canvas').first().boundingBox();
        await page.mouse.move(box.x + box.width / 2 + spot[0], box.y + box.height / 2 + spot[1]);
        await page.waitForTimeout(1500);
        const hover = await page.evaluate(() => { window.map.off('mousemove', window.hoverMove); return window.hover; });
        check(`[${mode}] react-map-gl hover: a mousemove listener that reads queryRenderedFeatures with layers at once gets the features`, hover.enter === 1, JSON.stringify(hover));
    }
    // The colour of a marker can come from data: it cannot bring HTML into the page.
    {
        const marker = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl-maplibre-compat.js'), m = window.map;
            const one = new lib.Marker({color: '"/></svg><img src=x onerror="window.markerScript=1">'}).setLngLat(m.getCenter()).addTo(m);
            await new Promise(r => setTimeout(r, 300));
            const out = {ran: !!window.markerScript, images: one.getElement().querySelectorAll('img').length, paths: one.getElement().querySelectorAll('path').length};
            one.remove();
            return out;
        });
        check(`[${mode}] a marker colour with HTML in it stays an attribute`, !marker.ran && marker.images === 0 && marker.paths === 1, JSON.stringify(marker));
    }


    const clusters = await page.evaluate(async () => {
        const m = window.map, c = m.getCenter();
        const point = (dx, n) => ({type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [c.lng + dx, c.lat]}});
        m.addSource('grouped', {type: 'geojson', cluster: true, data: {type: 'FeatureCollection', features: [point(0, 1), point(0.00001, 2), point(0.00002, 3)]}});
        m.addLayer({id: 'grouped', type: 'circle', source: 'grouped', paint: {'circle-radius': 10}});
        let found = [];
        for (let i = 0; i < 40 && !found.length; i++) { await new Promise(r => setTimeout(r, 100)); found = await m.querySource('grouped', c, {radius: 10}); }
        const id = found[0]?.properties.cluster_id, source = m.getSource('grouped');
        const out = {count: found[0]?.properties.point_count, zoom: await source.getClusterExpansionZoom(id), leaves: (await source.getClusterLeaves(id)).length};
        m.removeLayer('grouped'); m.removeSource('grouped');
        return out;
    });
    check(`[${mode}] GeoJSON clusters: a cluster in the tiles, and its expansion zoom and points from the source`, clusters.count === 3 && clusters.zoom > 14 && clusters.leaves === 3, JSON.stringify(clusters));

    // #5493: a feature of a query has `toJSON()`, and its layer has `paint` and `layout`, also when the style gives none, as in MapLibre GL JS.
    {
        const run = lib => page.evaluate(async ([lib, renderer]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, fadeDuration: 0, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', id: 3, properties: {a: 1}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 'p', type: 'circle', source: 'p'}, {id: 'q', type: 'circle', source: 'p', layout: {visibility: 'visible'}}]}});
            await new Promise(r => m.once('idle', r));
            const clicked = new Promise(r => { m.once('click', 'p', e => r(e.features[0])); setTimeout(r, 5000); });
            const drawn = await m.queryRenderedFeatures([150, 100]), source = await m.querySourceFeatures('p');
            for (const type of ['mousedown', 'mouseup', 'click']) m.getCanvas().dispatchEvent(new (type === 'click' || lib === 'ml' ? MouseEvent : PointerEvent)(lib === 'ml' || type === 'click' ? type : type.replace('mouse', 'pointer'), {clientX: 150, clientY: 100, button: 0, bubbles: true, pointerId: 1, pointerType: 'mouse'}));
            const event = await clicked, json = f => { const j = f.toJSON(); return [['type', 'id', 'geometry', 'properties', 'layer'].filter(k => j[k] !== undefined).join(), JSON.stringify(j.properties), j.type, j.geometry.type, Object.hasOwn(f, 'toJSON'), Object.getPrototypeOf(j) === Object.prototype].join(' '); };
            const out = {layers: drawn.map(f => [f.layer.id, typeof f.layer.layout, typeof f.layer.paint].join()), drawn: json(drawn[0]), source: json(source[0]), event: event && json(event) + ' ' + event.layer.layout.visibility, style: 'layout' in m.getStyle().layers[0]};
            m.remove(); el.remove();
            return out;
        }, [lib, mode]);
        const ours = await run('ours'), ml = await run('ml');
        check(`[${mode}] queryRenderedFeatures, querySourceFeatures and a layer event of maplibre-compat: toJSON() of a feature, and layout and paint of its layer, as in MapLibre GL JS (#5493)`,
            JSON.stringify(ours) === JSON.stringify(ml), JSON.stringify({ours, ml}));
    }
}
