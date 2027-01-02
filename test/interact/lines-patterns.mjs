// The checks of lines, fills and patterns as MapLibre GL JS draws them, SDF images, updateImage, video and canvas
// sources, coalesce of images. test/interact.mjs runs them in each renderer, on the page of the demo (see
// docs/development.md).
import {browser, check, skip, origin} from './setup.mjs';
import {browserName, noWorkerRender} from '../launch.mjs';
import {PNG} from 'pngjs';

/**
 * The share of the pixels of a line layer (`layout`, `paint` and the lines `features`) that differ from MapLibre GL JS by
 * more than 30 of 255, among its pixels that are not white, and the number of those (`drawn`).
 */
const besideLines = async (page, mode, features, layout, paint) => {
    const [ml, ours] = await page.evaluate(async ([mode, features, layout, paint]) => {
        const out = [];
        for (const lib of ['ml', mode]) {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const data = {type: 'FeatureCollection', features: features.map(([properties, ...coordinates]) => ({type: 'Feature', properties, geometry: {type: 'LineString', coordinates}}))};
            const m = new mod.Map({container: el, ...lib !== 'ml' && {renderer: lib}, center: [2.8, 2.75], zoom: 6, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, sources: {l: {type: 'geojson', data}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'line', source: 'l', layout, paint: {'line-color': '#000', ...paint}}]}});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle of ${lib} within 30 s in a check of lines beside MapLibre GL JS`)), 30000); });
            const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d', {willReadFrequently: true});
            if (lib === 'ml') await new Promise(r => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0); r(); }); m.triggerRepaint(); });
            else c.drawImage(await createImageBitmap(await m.toBlob()), 0, 0);
            out.push(Array.from(c.getImageData(0, 0, 400, 300).data.filter((_, i) => i % 4 === 1)));
            m.remove(); el.remove();
        }
        return out;
    }, [mode, features, layout, paint]);
    const drawn = ml.filter(g => g < 250).length;
    return {drawn, off: Math.round(ml.filter((g, i) => Math.abs(g - ours[i]) > 30).length / drawn * 1000) / 1000};
};

export default async function linesPatterns({page, mode, canWorker}) {
    // #5092: a uniform is set only when its value changes. These calls were most of the WebGL calls of a frame. The view has
    // fills with outlines, buildings, lines, circles and several tiles, and it is drawn again without a change.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
            const features = [];
            for (let x = -4; x < 4; x++) for (let y = -3; y < 3; y++) {
                const a = x / 100, b = y / 100, ring = [[a, b], [a + 0.006, b], [a + 0.006, b + 0.006], [a, b + 0.006], [a, b]];
                features.push({type: 'Feature', properties: {k: 'area'}, geometry: {type: 'Polygon', coordinates: [ring]}}, {type: 'Feature', properties: {k: 'line'}, geometry: {type: 'LineString', coordinates: [[a, b], [a + 0.01, b + 0.01]]}}, {type: 'Feature', properties: {k: 'point'}, geometry: {type: 'Point', coordinates: [a, b]}});
            }
            const of = (type, k, paint) => ({id: type, type, source: 's', filter: ['==', ['get', 'k'], k], paint});
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 13.4, pitch: 50, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, of('fill', 'area', {'fill-color': '#8c8', 'fill-outline-color': '#484'}), of('line', 'line', {'line-width': 3, 'line-color': '#c60'}),
                {...of('line', 'line', {'line-width': 2, 'line-color': '#00c', 'line-dasharray': [2, 2]}), id: 'dashes'}, of('circle', 'point', {'circle-radius': 5, 'circle-color': '#c00'}), of('fill-extrusion', 'area', {'fill-extrusion-height': 200, 'fill-extrusion-color': '#88c'})]}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            const P = WebGL2RenderingContext.prototype, names = ['uniform1i', 'uniform1f', 'uniform2f', 'uniform3f', 'uniform4f'], own = names.map(n => P[n]), has = new Map();
            let calls = 0, repeated = 0, counting = false;
            names.forEach((n, i) => { P[n] = function (l, ...v) {
                if (l && this.canvas === m.getCanvas()) { const k = v.join(); if (counting) { calls++; if (has.get(l) === k) repeated++; } has.set(l, k); }
                return own[i].call(this, l, ...v);
            }; });
            const draw = () => new Promise(res => { m.once('render', res); m.triggerRepaint(); });
            try { await draw(); counting = true; await draw(); await draw(); } finally { names.forEach((n, i) => { P[n] = own[i]; }); }
            m.remove(); el.remove();
            return {calls, repeated};
        });
        check('[main] a frame sets a uniform only when its value changes (#5092)', r.calls > 20 && r.repeated === 0, JSON.stringify(r));
    }
    // #1698: line-gradient on a GeoJSON source is drawn whether `lineMetrics` is true, false or missing (the library
    // measures the line for each source that a gradient uses). MapLibre GL JS rejects the style without `lineMetrics: true`.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
            const out = {};
            for (const lineMetrics of [true, false, undefined]) {
                const src = {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}}, ...(lineMetrics === undefined ? {} : {lineMetrics})};
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {l: src}, layers: [
                    {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'g', type: 'line', source: 'l', paint: {'line-width': 8, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f']}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                const c = Object.assign(document.createElement('canvas'), {width: 200, height: 100}).getContext('2d');
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                c.drawImage(m.getCanvas(), 0, 0, 200, 100);
                const px = x => [...c.getImageData(x, 50, 1, 1).data.slice(0, 3)];
                out[String(lineMetrics)] = [px(60), px(140)];
                m.remove();
            }
            el.remove();
            return out;
        });
        // (Red is greater than blue at the start of the line, and the other way round at its end.)
        const grad = ([a, b]) => a[0] > a[2] + 100 && b[2] > b[0] + 100;
        check('[main] compat: line-gradient on a GeoJSON source is drawn along the line with lineMetrics true, false and missing (#1698)',
            grad(r.true) && grad(r.false) && grad(r.undefined), JSON.stringify(r));
    }
    // #3242: a line-opacity from a property on a layer with line-gradient draws each line with its own opacity, as the
    // lineGradient shader of MapLibre GL JS does. A red line of opacity 0.2 on white leaves green near 204.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
            const line = (o, y) => ({type: 'Feature', properties: {o}, geometry: {type: 'LineString', coordinates: [[-20, y], [20, y]]}});
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
                sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'FeatureCollection', features: [line(0.2, 10), line(1, -10)]}}}, layers: [
                    {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'g', type: 'line', source: 'l', paint: {'line-width': 8, 'line-opacity': ['get', 'o'], 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#f00']}}]}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            const cv = m.getCanvas(), k = cv.height / 100, c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
            await new Promise(res => { m.once('render', () => { c.drawImage(cv, 0, 0); res(); }); m.triggerRepaint(); });
            // (The middle of each line: 10 degrees of latitude is 28.6 px from the equator at zoom 1, in a world of 1024 px.)
            const px = y => [...c.getImageData(cv.width >> 1, Math.round(y * k), 1, 1).data.slice(0, 3)];
            const out = {faint: px(50 - 28.6), solid: px(50 + 28.6)};
            m.remove(); el.remove();
            return out;
        });
        check('[main] compat: line-gradient draws a line-opacity from a property, 0.2 and 1, for each line (#3242)',
            r.faint[0] > 240 && Math.abs(r.faint[1] - 204) < 20 && r.solid[0] > 240 && r.solid[1] < 20, JSON.stringify(r));
    }
    // #4918: a line with line-gradient and a constant line-pattern draws the pattern, as MapLibre GL JS does (its program
    // `linePattern` wins whenever line-pattern is set), with an image of the sprite and with an added image, and also
    // with a `step` gradient. The gradient is red, the image of the sprite green and the added image blue. Without the
    // fix the sprite image and the step gradient drew red or white, and the added image white.
    {
        const sheet = new PNG({width: 16, height: 16});
        for (let i = 0; i < 16 * 16 * 4; i += 4) sheet.data.set([0, 255, 0, 255], i);
        const sheetPng = PNG.sync.write(sheet), sheetJson = JSON.stringify({g: {x: 0, y: 0, width: 16, height: 16, pixelRatio: 1}});
        await page.route('**/sprite-4918*', r => r.fulfill(r.request().url().endsWith('.json') ? {status: 200, contentType: 'application/json', body: sheetJson} : {status: 200, contentType: 'image/png', body: sheetPng}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
            const smooth = ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#f00'], step = ['step', ['line-progress'], '#f00', 0.5, '#f00'];
            for (const [key, image, gradient] of [['sprite', 'g', smooth], ['added', 'b', smooth], ['step', 'b', step]]) {
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sprite: location.origin + '/sprite-4918',
                    sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'g', type: 'line', source: 'l', paint: {'line-width': 12, 'line-gradient': gradient, 'line-pattern': image}}]}});
                const data = new Uint8Array(16 * 16 * 4);
                for (let i = 0; i < data.length; i += 4) data.set([0, 0, 255, 255], i);
                m.addImage('b', {width: 16, height: 16, data});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
                await new Promise(res => { m.once('render', () => { c.drawImage(cv, 0, 0); res(); }); m.triggerRepaint(); setTimeout(res, 5000); });
                out[key] = [...c.getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data.slice(0, 3)];
                m.remove();
            }
            el.remove();
            return out;
        }, mode);
        check(`[${mode}] compat: a line with line-gradient and a constant line-pattern draws the pattern, of the sprite and added (#4918)`,
            r.sprite?.[1] > 200 && r.sprite[0] < 60 && r.added?.[2] > 200 && r.added[0] < 60 && r.step?.[2] > 200 && r.step[0] < 60, JSON.stringify(r));
    }
    // #5567: a line with a line-color for each feature and a line-pattern that ends, or starts, at a zoom between two levels has its
    // colors where it has no image, also in the far tiles of a tilted map, whose level is lower. The image takes no alpha of the color (#5538).
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {}, data = new Uint8Array(16 * 16 * 4).map((_, i) => i % 4 % 2 ? 255 : 0);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const line = (k, lng) => ({type: 'Feature', properties: {k}, geometry: {type: 'LineString', coordinates: [[lng, -40], [lng, 60]]}}), ends = ['step', ['zoom'], 'b', 6.2, ''], starts = ['step', ['zoom'], '', 6.2, 'b'];
            for (const [key, pattern, zoom, pitch] of [['image', ends, 6.1, 0], ['color', ends, 6.4, 0], ['later', starts, 6.4, 0], ['far', ['step', ['zoom'], 'b', 6, ''], 6.4, 75]]) {
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom, pitch, maxPitch: 85, style: {version: 8, sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: [line(0, -0.5), line(1, 0.5)]}}}, layers: [
                    {id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                    {id: 'l', type: 'line', source: 'l', paint: {'line-width': 24, 'line-pattern': pattern, 'line-color': ['match', ['get', 'k'], 0, '#f00', 'rgba(255, 0, 0, 0.4)']}}]}});
                m.addImage('b', {width: 16, height: 16, data});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d'), k = cv.width / 200;
                await new Promise(res => { m.once('render', () => { c.drawImage(cv, 0, 0); res(); }); m.triggerRepaint(); setTimeout(res, 5000); });
                // (The middle of each line at the center of the map, and with a pitch each pixel of the first line that is in view.)
                const at = (lng, lat) => { const p = m.project([lng, lat]); return [...c.getImageData(Math.round(p.x * k), Math.round(p.y * k), 1, 1).data.slice(0, 3)]; };
                out[key] = pitch ? {far: [2, 3, 4, 5, 6].map(lat => at(-0.5, lat)), y: m.project([-0.5, 6]).y} : [at(-0.5, 0), at(0.5, 0)];
                m.remove();
            }
            el.remove();
            return out;
        }, mode);
        const like = (p, ...c) => c.every((v, i) => Math.abs(p[i] - v) < 12);
        check(`[${mode}] compat: a line with a color for each feature has its colors where its line-pattern has ended, and the image has no alpha of them (#5567)`,
            [...r.image, ...r.later].every(p => like(p, 0, 255, 0)) && like(r.color[0], 255, 0, 0) && like(r.color[1], 102, 0, 0) && r.far.y > 0 && r.far.far.every(p => like(p, 255, 0, 0)), JSON.stringify(r));
    }
    // #1949: with line-gap-width and line-blur, the inner edge of the gap fades as the outer edge does, as in MapLibre
    // GL JS. A gap of 10 px, a width of 6 px and a blur of 4 px fade the inner edge from 0.5 px to 5.5 px from the middle.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:100px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
                sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}}}}, layers: [
                    {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'g', type: 'line', source: 'l', paint: {'line-color': '#000', 'line-width': 6, 'line-gap-width': 10, 'line-blur': 4}}]}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            m.triggerRepaint(); await new Promise(res => m.once('render', res));
            const cv = m.getCanvas(), k = cv.height / 100, c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
            c.drawImage(cv, 0, 0);
            // (The gray of each row from 2 px above the middle to 14 px below it.)
            const out = [];
            for (let dy = -2; dy <= 14; dy++) out.push(c.getImageData(cv.width >> 1, Math.floor((50 + dy) * k), 1, 1).data[1]);
            m.remove(); el.remove();
            return out;
        });
        // (Rows 2 and 3 below the middle are in the inner fade; the middle row stays white.)
        check('[main] compat: line-gap-width with line-blur fades the inner edge of the gap as the outer edge (#1949)',
            r[2] > 235 && r[4] < 225 && r[5] < 200, JSON.stringify(r));
    }
    // #5545: a line-blur larger than the line-width fades both edges of a line with a gap over each other. The nearer edge
    // counts, as in MapLibre GL JS, and the line is not lighter. (Before the fix, the darkest gray was 142 and not 96.)
    {
        const r = await besideLines(page, mode, [[{}, [1, 2], [4.4, 2]]], {}, {'line-width': 3, 'line-gap-width': 12, 'line-blur': 8});
        check(`[${mode}] compat: a line-blur larger than the line-width is as dark with a line-gap-width as in MapLibre GL JS (#5545)`, r.drawn > 1000 && r.off < 0.03, JSON.stringify(r));
    }
    // #2063: at a device pixel ratio of 2 the soft edge of a line is one device pixel wide and reaches half a device
    // pixel out, as ANTIALIASING in MapLibre GL JS. A line 4 px wide along the middle row has at most one partly
    // covered device pixel at each edge (with an edge of one CSS pixel it had two). The inner edge of a gap is the same.
    if (mode === 'main') {
        const dpr2 = await browser.newPage({viewport: {width: 400, height: 300}, deviceScaleFactor: 2});
        await dpr2.goto(page.url());
        const r = await dpr2.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const profile = async paint => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:100px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
                    sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', paint: {'line-color': '#000', ...paint}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
                c.drawImage(cv, 0, 0);
                // (The green of each device pixel row from the middle down, 16 rows.)
                const out = [];
                for (let y = cv.height >> 1; y < (cv.height >> 1) + 16; y++) out.push(c.getImageData(cv.width >> 1, y, 1, 1).data[1]);
                m.remove(); el.remove();
                return {dpr: cv.width / 200, out};
            };
            return {line: await profile({'line-width': 4}), gap: await profile({'line-width': 2, 'line-gap-width': 6})};
        });
        await dpr2.close();
        const partial = p => p.out.filter(g => g > 12 && g < 243).length;
        check('[main] compat: at DPR 2 the soft edge of a line and of the inner edge of a gap is one device pixel, as in MapLibre GL JS (#2063)',
            r.line.dpr === 2 && partial(r.line) <= 1 && r.line.out[0] < 12 && partial(r.gap) <= 2 && r.gap.out[0] > 243, JSON.stringify(r));
    }
    // #5543: at a device pixel ratio of 3 the soft edge of a circle is one device pixel wide, as in MapLibre GL JS, which
    // has one gray pixel on each side of the row through the center. An edge of one CSS pixel has three.
    {
        const grays = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:100px'}));
            const m = new mod.Map({container: el, renderer: mode, pixelRatio: 3, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 30}}]}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            const image = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: image.width, height: image.height}).getContext('2d');
            c.drawImage(image, 0, 0);
            const row = [...c.getImageData(0, image.height >> 1, image.width, 1).data].filter((_, i) => i % 4 === 0);
            m.remove(); el.remove();
            return {width: image.width, black: row.filter(v => v < 8).length, grays: row.filter(v => v >= 8 && v < 248)};
        }, mode);
        check(`[${mode}] compat: at DPR 3 the soft edge of a circle is one device pixel, as in MapLibre GL JS (#5543)`,
            grays.width === 300 && grays.black > 170 && grays.grays.length === 2, JSON.stringify(grays));
    }
    // #2064: on a pitched map the soft edge of a line is as wide on the screen as MapLibre GL JS draws it (v_gamma_scale),
    // whichever way the line runs. Near the camera at a pitch of 60, line-blur 5 and the antialiasing fade each edge over
    // 6 screen pixels: the near edge of a line across the view and the edge of a line toward the camera have 7 to 9
    // partly covered pixels each, with and without a gap, as in MapLibre GL JS 6.17. Before the fix the line across the
    // view, which the pitch draws thinner, had 4 (and the line toward the camera 5 or 6).
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            // The partly covered pixels from the edge of the canvas inward, up to the first fully dark pixel: down the
            // middle column from the bottom for the line across the view, and along the row of that line from the right
            // for the line toward the camera.
            const edges = async gap => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:240px;height:240px'}));
                const line = coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}});
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 16, pitch: 60, style: {version: 8,
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: [line([[-0.01, -0.0012], [-0.0004, -0.0012]]), line([[0, -0.01], [0, 0.01]])]}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', paint: {'line-color': '#000', 'line-width': 30, 'line-blur': 5, 'line-gap-width': gap}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
                c.drawImage(cv, 0, 0);
                const g = (x, y) => c.getImageData(x, y, 1, 1).data[1];
                const run = (x, y, dx, dy) => { let n = 0; while (x >= 0 && y >= 0 && g(x, y) > 243) { x += dx; y += dy; } for (; x >= 0 && y >= 0 && g(x, y) >= 12; x += dx, y += dy) n++; return {n, x, y}; };
                const across = run(cv.width >> 2, cv.height - 1, 0, -1), toward = run(cv.width - 1, across.y - 3, -1, 0);
                m.remove(); el.remove();
                return {across: across.n, toward: toward.n, y: across.y};
            };
            return {line: await edges(0), gap: await edges(4)};
        });
        const same = e => e.across >= 6 && e.toward >= 6 && Math.abs(e.across - e.toward) <= 1;
        check('[main] compat: on a pitched map the soft edge of a line is as wide on the screen whichever way the line runs, as in MapLibre GL JS (#2064)',
            same(r.line) && same(r.gap), JSON.stringify(r));
    }
    // #2144: a square cap does not lengthen the dashes of a line, as in MapLibre GL JS (its line atlas draws butt dashes for
    // every cap but round). Away from the ends of the line, the middle row of a dashed line with a square cap has as many
    // dark pixels as with a butt cap, within 10%, at DPR 1 and 2. (The phase differs: as in MapLibre, the distance along
    // the line starts at the end of the cap.) Before the fix each dash was the line width longer, about 50% more dark.
    if (mode === 'main') {
        const rows = {};
        for (const dpr of [1, 2]) {
            const pg = await browser.newPage({viewport: {width: 400, height: 300}, deviceScaleFactor: dpr});
            await pg.goto(page.url());
            rows[dpr] = await pg.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const row = async cap => {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:100px'}));
                    const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
                        sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-100, 0], [100, 0]]}}}}, layers: [
                            {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                            {id: 'l', type: 'line', source: 'l', layout: {'line-cap': cap}, paint: {'line-color': '#000', 'line-width': 6, 'line-dasharray': [2, 2]}}]}});
                    await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                    m.triggerRepaint(); await new Promise(res => m.once('render', res));
                    const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
                    c.drawImage(cv, 0, 0);
                    // (The green of the middle row, without the quarter of the width at each end.)
                    const d = c.getImageData(cv.width >> 2, cv.height >> 1, cv.width >> 1, 1).data, out = [];
                    for (let i = 1; i < d.length; i += 4) out.push(d[i]);
                    m.remove(); el.remove();
                    return out;
                };
                const square = await row('square'), butt = await row('butt');
                return {square: square.filter(g => g < 128).length, butt: butt.filter(g => g < 128).length};
            });
            await pg.close();
        }
        check('[main] compat: a square cap does not lengthen the dashes of a dashed line, as in MapLibre GL JS (#2144)',
            [1, 2].every(d => rows[d].butt > 0 && Math.abs(rows[d].square - rows[d].butt) <= rows[d].butt * 0.1), JSON.stringify(rows));
    }
    // #5214: with line-offset, a sharp corner does not fold back, the dashes are measured along the moved line, and the ends
    // of a polygon ring meet. The dashes of a line and of a ring have nearly the pixels of MapLibre GL JS, with an offset
    // from the data, with an offset that setPaintProperty changes from 0 to 14 and back, and on the globe. `off` is the
    // share of the dark pixels that differ. (Before the fix it was more than 0.5 with an offset.)
    {
        const run = (lib, start) => page.evaluate(async ([lib, mode, start]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const feature = (o, type, coordinates) => ({type: 'Feature', properties: {o}, geometry: {type, coordinates}});
            // (All of it is in one tile, away from its edges.)
            const features = [feature(14, 'LineString', [[1, 1.3], [2.8, 1.3], [2.2, 2.6], [4.2, 2], [4.6, 1.1]]), feature(-12, 'Polygon', [[[1.4, 3.1], [3.9, 3.1], [3.9, 4.1], [1.4, 4.1], [1.4, 3.1]]])];
            const m = new mod.Map({container: el, renderer: mode, center: [2.8, 2.75], zoom: 6, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, transition: {duration: 0},
                sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 'l', type: 'line', source: 'l', paint: {'line-color': '#000', 'line-width': 6, 'line-dasharray': [2, 1], 'line-offset': start}}]}});
            const idle = step => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle of ${lib} within 30 s at "${step}" of the check of line-offset with dashes (#5214)`)), 30000); });
            const steps = {data: null, zero: () => m.setPaintProperty('l', 'line-offset', 0), set: () => m.setPaintProperty('l', 'line-offset', 14), back: () => m.setPaintProperty('l', 'line-offset', 0),
                globe: () => { m.setProjection({type: 'globe'}); m.setPaintProperty('l', 'line-offset', ['get', 'o']); }};
            const out = {};
            for (const [step, change] of start === 14 ? [['set', null]] : Object.entries(steps)) {
                const still = idle(step); change?.(); await still;
                const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}).getContext('2d', {willReadFrequently: true});
                const pixels = () => Array.from(c.getImageData(0, 0, 400, 300).data.filter((_, i) => i % 4 === 1));
                if (lib === 'ml') {
                    // (On a slow machine MapLibre GL JS can fire `idle` before its tiles have the new offset. So the picture
                    // counts when three reads in a row, 150 ms apart, are the same, #5599.)
                    for (let same = 0, last = '', t0 = performance.now(); same < 2 && performance.now() - t0 < 15000;) {
                        await new Promise(r => { m.once('render', () => { c.drawImage(m.getCanvas(), 0, 0); r(); }); m.triggerRepaint(); });
                        const now = pixels().join();
                        same = now === last && m.loaded() ? same + 1 : 0; last = now;
                        if (same < 2) await new Promise(r => setTimeout(r, 150));
                    }
                } else c.drawImage(await createImageBitmap(await m.toBlob()), 0, 0);
                out[step] = pixels();
            }
            m.remove(); el.remove();
            return out;
        }, [lib, mode, start]);
        // (MapLibre GL JS keeps the dashes of the line without an offset when setPaintProperty changes the offset from 0, until
        // its tiles load again. So that step is compared with a map of MapLibre GL JS that starts with the offset.)
        const ours = await run('ours', ['get', 'o']), ml = {...await run('ml', ['get', 'o']), ...await run('ml', 14)}, r = {};
        for (const step in ml) {
            const dark = ml[step].filter(g => g < 128).length;
            r[step] = {dark, ours: ours[step].filter(g => g < 128).length, off: Math.round(ml[step].filter((g, i) => Math.abs(g - ours[step][i]) > 100).length / dark * 1000) / 1000};
        }
        check(`[${mode}] compat: line-offset keeps sharp corners, even dashes and the ends of a ring, from the data, after setPaintProperty and on the globe, as MapLibre GL JS (#5214)`,
            Object.values(r).every(s => s.dark > 2000 && s.off < 0.15), JSON.stringify(r));
    }
    // #5542: with a line-cap and a line-dasharray for each feature, the dashes of a feature with a round cap have round ends, and
    // a dash of length 0 is a dot, as in MapLibre GL JS. (Before the fix, `off` was about 0.38.)
    {
        const line = (cap, d, y) => [{cap, d}, [1, y], [4.4, y]];
        const r = await besideLines(page, mode, [line('round', 'dots', 1.5), line('butt', 'dots', 2.2), line('round', 'dashes', 2.9), line('square', 'dashes', 3.6)], {'line-cap': ['get', 'cap']},
            {'line-width': 10, 'line-dasharray': ['match', ['get', 'd'], 'dots', ['literal', [0, 2]], ['literal', [2, 2]]]});
        check(`[${mode}] compat: line-cap and line-dasharray for each feature draw round dashes and dots for a round cap, as in MapLibre GL JS (#5542)`, r.drawn > 1000 && r.off < 0.03, JSON.stringify(r));
    }
    // #5548: line-offset moves the square ends of a line along its normal, as in MapLibre GL JS: the ends are not slanted, and
    // the dashes start at the same place. (Before the fix, `off` was more than 0.03 without dashes and about 0.7 with them.)
    {
        const lines = [[{}, [1, 1.5], [4.4, 2.5]], [{}, [1, 3], [4.4, 3]]], r = {};
        for (const [name, paint] of Object.entries({solid: {'line-offset': 12}, dashes: {'line-offset': 12, 'line-dasharray': [2, 1]}, left: {'line-offset': -12, 'line-dasharray': [2, 1]}}))
            r[name] = await besideLines(page, mode, lines, {'line-cap': 'square'}, {'line-width': 8, ...paint});
        check(`[${mode}] compat: line-offset keeps the square ends and the dashes of a line with line-cap square where MapLibre GL JS draws them (#5548)`, Object.values(r).every(v => v.drawn > 1000 && v.off < 0.01), JSON.stringify(r));
    }
    // #4420: a line-dasharray of more than four values draws all of them (up to 16), as in MapLibre GL JS. The middle row of
    // a line of width 2 has the share of dark pixels of the whole pattern: [4, 2, 1, 2] is 5 of 9 (0.56), and
    // [4, 2, 1, 2, 4, 8] is 9 of 21 (0.43). Before the fix the second drew only its first four values, so 0.56 too.
    if (mode === 'main') {
        const share = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const dash of [[4, 2, 1, 2], [4, 2, 1, 2, 4, 8]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:100px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
                    sources: {l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-100, 0], [100, 0]]}}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', paint: {'line-color': '#000', 'line-width': 2, 'line-dasharray': dash}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
                c.drawImage(cv, 0, 0);
                const d = c.getImageData(cv.width >> 2, cv.height >> 1, cv.width >> 1, 1).data;
                let dark = 0;
                for (let i = 1; i < d.length; i += 4) if (d[i] < 128) dark++;
                out[dash.length] = dark / (d.length / 4);
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] compat: a line-dasharray of six values draws all six, not the first four (#4420)',
            Math.abs(share[4] - 5 / 9) < 0.06 && Math.abs(share[6] - 9 / 21) < 0.06, JSON.stringify(share));
    }
    // #5616: a line-dasharray [3, 2] at width 8 repeats every 40 px, with and without line-gradient, at zoom 4 and 8 and on a
    // line of 120 px. Each line is in one tile. `periods` are the distances between the starts of the dashes in the middle row,
    // from the last light and the first dark pixel. (Before the fix, a gradient gave 78 px, 78 px and about 2 px.)
    {
        const periods = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            // (The center is in the middle of a tile at zoom 8, and near the middle of one at zoom 4.)
            const lng = 11.953125, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * 120.5 / 256))) * 180 / Math.PI;
            for (const [name, zoom, px] of [['zoom 4', 4, 4000], ['zoom 8', 8, 4000], ['short', 8, 120]]) for (const gradient of [false, true]) {
                const half = px / 2 * 360 / 512 / 2 ** zoom, el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:100px'}));
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, fadeDuration: 0, pixelRatio: 1, center: [lng, lat], zoom, style: {version: 8,
                    sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[lng - half, lat], [lng + half, lat]]}}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', paint: {'line-width': 8, 'line-dasharray': [3, 2], ...gradient ? {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f']} : {'line-color': '#f00'}}}]}});
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s at "${name}" of the check of the dashes of a gradient (#5616)`)), 30000); });
                const c = Object.assign(document.createElement('canvas'), {width: 300, height: 100}).getContext('2d');
                c.drawImage(await createImageBitmap(await m.toBlob()), 0, 0);
                // (The green is 255 beside the line and 0 on it, in each color of the gradient.)
                const d = c.getImageData(0, 50, 300, 1).data, starts = [];
                for (let x = 1; x < 300; x++) { const a = d[x * 4 - 3], b = d[x * 4 + 1]; if (a >= 128 && b < 128) starts.push(x - 1 + (a - 128) / (a - b)); }
                out[name + (gradient ? ', gradient' : '')] = starts.slice(1).map((x, i) => Math.round((x - starts[i]) * 10) / 10);
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] compat: the dashes of a line have the size of the style with line-gradient too, at two zooms and on a short line (#5616)`,
            Object.values(periods).every(p => p.length >= 2 && p.every(v => Math.abs(v - 40) < 1)), JSON.stringify(periods));
    }
    // #5616: the dashes of a line with line-gradient go on across the edges of the tiles: along a line of 120 degrees each period is
    // 40 px in three views of 1000 px, each across an edge or two, at zoom 5, 12 and 16, in a tile past the maxzoom of the source, and
    // with a round cap. (Without the distance of the line before the tile, a period at an edge was up to 8 px off.)
    {
        const cuts = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const [zoom, source, layout] of [[5, {}, {}], [12, {}, {}], [16, {}, {}], [12, {maxzoom: 11}, {}], [12, {}, {'line-cap': 'round'}]]) {
                const name = JSON.stringify([zoom, source, layout]), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:1000px;height:100px'}));
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, fadeDuration: 0, pixelRatio: 1, center: [10, 10], zoom, style: {version: 8,
                    sources: {l: {type: 'geojson', lineMetrics: true, ...source, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 10], [60, 10]]}}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', layout, paint: {'line-width': 8, 'line-dasharray': [3, 2], 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f']}}]}});
                out[name] = [];
                for (const k of [0, 1, 2]) {
                    const idle = new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s at ${name}, view ${k}, of the check of the dashes across tiles (#5616)`)), 30000); });
                    if (k) m.jumpTo({center: [10 + k * 700 * 360 / 512 / 2 ** zoom, 10]});
                    await idle;
                    const c = Object.assign(document.createElement('canvas'), {width: 1000, height: 100}).getContext('2d');
                    c.drawImage(await createImageBitmap(await m.toBlob()), 0, 0);
                    const d = c.getImageData(0, 50, 1000, 1).data, starts = [];
                    for (let x = 1; x < 1000; x++) { const a = d[x * 4 - 3], b = d[x * 4 + 1]; if (a >= 128 && b < 128) starts.push(x - 1 + (a - 128) / (a - b)); }
                    out[name].push(starts.length, ...starts.slice(1).map((x, i) => Math.round((x - starts[i]) * 10) / 10).filter(v => Math.abs(v - 40) > 1));
                }
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] compat: the dashes of a line with line-gradient are not cut where two tiles meet (#5616)`,
            Object.values(cuts).every(v => v.length === 3 && v.every(n => n === 24 || n === 25)), JSON.stringify(cuts));
    }
    // #2443: on a pitched map, each pixel of a line across a tile edge is drawn by one tile, as with the stencil of
    // MapLibre GL JS. Six lines of width 16 and opacity 0.5 cross several tiles at zoom 4, DPR 2, in four views of pitch
    // 50 to 60. A pixel inside a line (as gray as the line 3 pixels away in all four directions) that is lighter is a
    // hole, and one that is darker is drawn twice. Before the fix the views had 5 holes and 5 pixels drawn twice.
    if (mode === 'main') {
        const pg = await browser.newPage({viewport: {width: 600, height: 400}, deviceScaleFactor: 2});
        await pg.goto(page.url());
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const features = [0, 1, 2, 3, 4, 5].map(i => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20 + i * 2, -8 + i * 4], [20 - i * 3, -8 + i * 4 + (i % 2) * 3]]}}));
            for (const [pitch, bearing] of [[60, -40], [60, 200], [60, 250], [50, 300]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 4, pitch, bearing, style: {version: 8,
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'l', type: 'line', source: 'l', layout: {'line-cap': 'butt'}, paint: {'line-color': '#000', 'line-width': 16, 'line-opacity': 0.5}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                const cv = m.getCanvas(), w = cv.width, h = cv.height, c = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d');
                c.drawImage(cv, 0, 0);
                const d = c.getImageData(0, 0, w, h).data, g = (x, y) => d[(y * w + x) * 4 + 1], near = v => Math.abs(v - 128) <= 2;
                let holes = 0, twice = 0, inside = 0;
                for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
                    if (!(near(g(x - 3, y)) && near(g(x + 3, y)) && near(g(x, y - 3)) && near(g(x, y + 3)))) continue;
                    inside++;
                    if (g(x, y) > 148) holes++; else if (g(x, y) < 108) twice++;
                }
                out.push({pitch, bearing, inside, holes, twice});
                m.remove(); el.remove();
            }
            return out;
        });
        await pg.close();
        check('[main] compat: on a pitched map a line across a tile edge has each pixel drawn once, with no hole and no pixel drawn twice (#2443)',
            r.every(v => v.inside > 10000 && !v.holes && !v.twice), JSON.stringify(r));
    }
    // #2464: the same for a fill (with its antialiased edges) and a fill-pattern. Three polygons that do not overlap cross
    // the tile edges of zoom 4 at opacity 0.5, DPR 2. Before the fix the four views had holes and pixels drawn twice.
    if (mode === 'main') {
        const pg = await browser.newPage({viewport: {width: 600, height: 400}, deviceScaleFactor: 2});
        await pg.goto(page.url());
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const features = [0, 1, 2].map(i => [-32 + i * 22, -20 + i * 9]).map(([x, y]) => ({type: 'Feature', properties: {},
                geometry: {type: 'Polygon', coordinates: [[[x, y], [x + 18, y + 3], [x + 17, y + 25], [x + 2, y + 20], [x, y]]]}}));
            const black = {width: 8, height: 8, data: new Uint8Array(256).map((_, i) => i % 4 === 3 ? 255 : 0)};
            for (const paint of [{'fill-color': '#000', 'fill-opacity': 0.5}, {'fill-pattern': 'p', 'fill-opacity': 0.5}]) for (const [pitch, bearing] of [[60, -40], [60, 200], [60, 250], [50, 300]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 4, pitch, bearing, style: {version: 8,
                    sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}}, layers: [
                        {id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'fill', source: 'l', paint}]}});
                m.addImage('p', black);
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                m.triggerRepaint(); await new Promise(res => m.once('render', res));
                const cv = m.getCanvas(), w = cv.width, h = cv.height, c = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d');
                c.drawImage(cv, 0, 0);
                const d = c.getImageData(0, 0, w, h).data, g = (x, y) => d[(y * w + x) * 4 + 1], near = v => Math.abs(v - 128) <= 2;
                let holes = 0, twice = 0, inside = 0;
                for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
                    if (!(near(g(x - 3, y)) && near(g(x + 3, y)) && near(g(x, y - 3)) && near(g(x, y + 3)))) continue;
                    inside++;
                    if (g(x, y) > 148) holes++; else if (g(x, y) < 108) twice++;
                }
                out.push({pattern: !!paint['fill-pattern'], pitch, bearing, inside, holes, twice});
                m.remove(); el.remove();
            }
            return out;
        });
        await pg.close();
        check('[main] compat: on a pitched map a fill and a fill-pattern across a tile edge have each pixel drawn once, with no hole and no pixel drawn twice (#2464)',
            r.every(v => v.inside > 10000 && !v.holes && !v.twice), JSON.stringify(r));
    }
    // #2470: the same for a raster layer. The tiles are black at
    // raster-opacity 0.5 on white, at zoom 4 and DPR 2. Before the fix the four views had 13 to 32 holes (white pixels).
    if (mode === 'main') {
        const pg = await browser.newPage({viewport: {width: 600, height: 400}, deviceScaleFactor: 2});
        await pg.goto(page.url());
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const tile = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), t = tile.getContext('2d');
            t.fillRect(0, 0, 256, 256);
            const url = tile.toDataURL('image/png');
            for (const [pitch, bearing] of [[50, 300], [58, 100], [60, -40], [60, 250]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [3, 2], zoom: 4, pitch, bearing, style: {version: 8,
                    sources: {r: {type: 'raster', tiles: [url], tileSize: 256}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'r', type: 'raster', source: 'r', paint: {'raster-opacity': 0.5, 'raster-fade-duration': 0}}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                const bmp = await createImageBitmap(await m.toBlob()), w = bmp.width, h = bmp.height;
                const c = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, w, h).data, g = (x, y) => d[(y * w + x) * 4 + 1], near = v => Math.abs(v - 128) <= 2;
                let holes = 0, twice = 0, inside = 0;
                for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
                    if (!(near(g(x - 3, y)) && near(g(x + 3, y)) && near(g(x, y - 3)) && near(g(x, y + 3)))) continue;
                    inside++;
                    if (g(x, y) > 148) holes++; else if (g(x, y) < 108) twice++;
                }
                out.push({pitch, bearing, w, inside, holes, twice});
                m.remove(); el.remove();
            }
            return out;
        });
        await pg.close();
        check('[main] compat: on a pitched map each pixel at the edge of two raster tiles is drawn once, with no hole and no pixel drawn twice (#2470)',
            r.every(v => v.w === 1200 && v.inside > 100000 && !v.holes && !v.twice), JSON.stringify(r));
    }
    // #3580: the same for a hillshade and a color-relief layer, which draw half-black on white over a flat elevation tile
    // (terrarium, elevation 0). Before the fix SwiftShader (CI, or SWIFTSHADER=1 on macOS) gave 13 to 32 holes in each view;
    // the GPU of a Mac gives 0 or 1, so the check shows the fault only in software GL.
    const demEdgeName = '[main] compat: on a pitched map each pixel at the edge of two hillshade or color-relief tiles is drawn once, with no hole and no pixel drawn twice (#3580)';
    if (mode === 'main') {
        const pg = await browser.newPage({viewport: {width: 600, height: 400}, deviceScaleFactor: 2});
        await pg.goto(page.url());
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const tile = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), t = tile.getContext('2d');
            t.fillStyle = 'rgb(128,0,0)'; t.fillRect(0, 0, 256, 256);
            const url = tile.toDataURL('image/png'), half = 'rgba(0,0,0,0.5)';
            const layers = {
                hillshade: {'hillshade-method': 'basic', 'hillshade-illumination-altitude': 90, 'hillshade-highlight-color': half, 'hillshade-shadow-color': half},
                'color-relief': {'color-relief-color': ['interpolate', ['linear'], ['elevation'], -100, '#000', 100, '#000'], 'color-relief-opacity': 0.5}};
            for (const [type, paint] of Object.entries(layers)) for (const [pitch, bearing] of [[50, 300], [55, 20], [58, 100], [60, -40], [60, 250]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:600px;height:400px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [3, 2], zoom: 4, pitch, bearing, style: {version: 8,
                    sources: {r: {type: 'raster-dem', tiles: [url], tileSize: 256, encoding: 'terrarium', maxzoom: 14}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'r', type, source: 'r', paint}]}});
                await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
                // (The canvas is read in the render event, where the frame is still in it.)
                const c = await new Promise(res => { m.once('render', () => {
                    const cv = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d', {willReadFrequently: true});
                    c.drawImage(cv, 0, 0); res(c);
                }); m.triggerRepaint(); });
                const w = c.canvas.width, h = c.canvas.height;
                const d = c.getImageData(0, 0, w, h).data, g = (x, y) => d[(y * w + x) * 4 + 1], near = v => Math.abs(v - 128) <= 2;
                let holes = 0, twice = 0, inside = 0;
                for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
                    if (!(near(g(x - 3, y)) && near(g(x + 3, y)) && near(g(x, y - 3)) && near(g(x, y + 3)))) continue;
                    inside++;
                    if (g(x, y) > 148) holes++; else if (g(x, y) < 108) twice++;
                }
                out.push({type, pitch, bearing, w, inside, holes, twice});
                m.remove(); el.remove();
            }
            return out;
        });
        await pg.close();
        check(demEdgeName,
            r.length === 10 && r.every(v => v.w === 1200 && v.inside > 100000 && !v.holes && !v.twice), JSON.stringify(r));
    }
    // #1450: a removed image source frees its picture and its texture. The probe counts live textures that hold a 3x5
    // image (only the pictures of this check do), on the main thread. The last sources have ids that every object has (#3577).
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const P = WebGL2RenderingContext.prototype, live = new Set(), bound = new WeakMap();
            const bind = P.bindTexture, img = P.texImage2D, del = P.deleteTexture;
            P.bindTexture = function (t, x) { bound.set(this, x); return bind.call(this, t, x); };
            P.texImage2D = function (...a) { const x = bound.get(this), s = a[a.length - 1]; if (x) { if (s?.width === 3 && s?.height === 5) live.add(x); else live.delete(x); } return img.apply(this, a); };
            P.deleteTexture = function (x) { live.delete(x); return del.call(this, x); };
            try {
                const c = Object.assign(document.createElement('canvas'), {width: 3, height: 5}), url = c.toDataURL('image/png');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: []}});
                const idle = () => new Promise(res => { m.once('idle', res); m.triggerRepaint(); setTimeout(res, 10000); });
                await idle();
                let most = 0;
                const ids = [...Array.from({length: 20}, (_, i) => `pic${i}`), 'toString', 'constructor', '__proto__'];
                for (const [i, id] of ids.entries()) {
                    m.addSource(id, {type: 'image', url: `${url}#${i}`, coordinates: [[-10, 10], [10, 10], [10, -10], [-10, -10]]});
                    m.addLayer({id, type: 'raster', source: id});
                    await idle(); most = Math.max(most, live.size);
                    m.removeLayer(id); m.removeSource(id);
                    await idle();
                }
                const out = {renderer: m.renderer, most, left: live.size};
                m.remove(); el.remove();
                return out;
            } finally { Object.assign(P, {bindTexture: bind, texImage2D: img, deleteTexture: del}); }
        });
        check('[main] a removed image source frees its picture and its texture: 23 sources added and removed, the last "toString", "constructor" and "__proto__", leave no texture (#1450, #3577)',
            r.renderer === 'main' && r.most === 1 && r.left === 0, JSON.stringify(r));
    }
    // #46: an image added with `sdf: true` is a signed distance field, and `icon-color` recolours it, as in MapLibre GL JS.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            // A white disc whose alpha falls from 255 at the centre to 0 at the edge: 191 (0.75) is the outline.
            const n = 32, data = new Uint8Array(n * n * 4);
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2); data.fill(255, i, i + 3); data[i + 3] = Math.max(0, Math.min(255, 255 - d * 8)); }
            await m.addImage('dot', {width: n, height: n, data}, {sdf: true});
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            m.addLayer({id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'dot'}, paint: {'icon-color': '#f00'}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
            const url = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
            let px = null;
            if (url) { const bmp = await createImageBitmap(url), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d'); g.drawImage(bmp, 0, 0); px = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data); }
            const meta = m.getImage('dot');
            m.remove(); el.remove();
            return {px, sdf: meta?.sdf};
        }, mode);
        check(`[${mode}] compat: addImage with sdf: true is recoloured by icon-color (#46)`, r.px?.[0] > 200 && r.px[1] < 60 && r.px[2] < 60 && r.sdf === true, JSON.stringify(r));
    }
    // #3222: the halo of an SDF icon stops where its fill starts, as in MapLibre GL JS, so a red icon with a blue halo
    // and icon-opacity 0.5 is pink at its center, with no blue under the fill ([191, 64, 128] before the fix).
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const n = 32, data = new Uint8Array(n * n * 4);
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2); data.fill(255, i, i + 3); data[i + 3] = Math.max(0, Math.min(255, 255 - d * 8)); }
            await m.addImage('dot', {width: n, height: n, data}, {sdf: true});
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            m.addLayer({id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'dot'}, paint: {'icon-color': '#f00', 'icon-halo-color': '#00f', 'icon-halo-width': 2, 'icon-opacity': 0.5}});
            let px = null;
            for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                px = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
                if (px[0] < 250 || px[1] < 250) break;
                await new Promise(res => setTimeout(res, 100));
            }
            m.remove(); el.remove();
            return {px};
        }, mode);
        check(`[${mode}] compat: the halo of an SDF icon is not drawn under its fill, so icon-opacity 0.5 shows no halo color (#3222)`,
            r.px?.[0] > 240 && Math.abs(r.px[1] - 127) < 20 && Math.abs(r.px[2] - r.px[1]) < 12, JSON.stringify(r));
    }
    // #4201: the halo of an SDF icon that icon-text-fit stretches fades as in MapLibre GL JS, whose edge has a width fixed
    // in units of the distance field, so that the stretch widens it. On the row through the anchor, the outer edge of a
    // halo of 3 px around a field of 0.125 for each pixel of the image has the levels 232, 176, 107, 44 and 5 of red and
    // green there (MapLibre GL JS in headless Chromium); before the fix it went from 250 to 26 in one pixel.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
            const font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, fadeDuration: 0, style: {version: 8, glyphs: style.glyphs,
                sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const n = 40, data = new Uint8Array(n * n * 4);
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
                const d = -Math.max(12 - (x + 0.5), x + 0.5 - 28, 12 - (y + 0.5), y + 0.5 - 28);
                data[(y * n + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(192 + 32 * d)));
            }
            await m.addImage('sq', {width: n, height: n, data}, {sdf: true});
            m.addLayer({id: 's', type: 'symbol', source: 'p', layout: {'text-field': 'MMMM', 'text-font': font, 'text-size': 20, 'icon-image': 'sq', 'icon-text-fit': 'both',
                'icon-text-fit-padding': [14, 30, 14, 30], 'icon-allow-overlap': true, 'text-allow-overlap': true}, paint: {'icon-color': '#f00', 'icon-halo-color': '#00f', 'icon-halo-width': 3, 'text-opacity': 0}});
            let ramp = null;
            for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                const row = g.getImageData(0, bmp.height >> 1, bmp.width, 1).data, x0 = [...Array(bmp.width).keys()].find(x => row[x * 4] < 250);
                // (The text is shaped once its glyphs load: the icon is stretched then, and its halo is blue in the middle of its edge.)
                if (x0 !== undefined && x0 < bmp.width / 2 - 30) { ramp = [0, 1, 2, 3, 4].map(k => row[(x0 + k) * 4]); break; }
                await new Promise(res => setTimeout(res, 100));
            }
            m.remove(); el.remove();
            return {ramp};
        }, mode);
        check(`[${mode}] compat: the halo of an SDF icon that icon-text-fit stretches fades over about 5 px, as in MapLibre GL JS (#4201)`,
            !!r.ramp && [232, 176, 107, 44, 5].every((v, k) => Math.abs(r.ramp[k] - v) <= 20), JSON.stringify(r));
    }
    // #4382: the halo of an SDF icon is measured against icon-size, as in MapLibre GL JS (`fontScale`), not against the
    // pixelRatio of the image. A circle with the same field for each pixel of the screen at pixelRatio 1 and 2 and
    // icon-halo-width 2 has 4 red pixels across its middle row at both (MapLibre GL JS); before the fix the image with
    // pixelRatio 2 had 8.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), red = {};
            for (const pr of [1, 2]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, fadeDuration: 0, pixelRatio: 1, style: {version: 8,
                    sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                await new Promise(res => m.once('load', res));
                const n = 48 * pr, data = new Uint8Array(n * n * 4);
                for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
                    const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) - 10 * pr;
                    data[(y * n + x) * 4 + 3] = Math.max(0, Math.min(255, Math.round(192 - d * 32 / pr)));
                }
                await m.addImage('dot', {width: n, height: n, data}, {sdf: true, pixelRatio: pr});
                m.addLayer({id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'dot', 'icon-allow-overlap': true}, paint: {'icon-color': '#000', 'icon-halo-color': '#f00', 'icon-halo-width': 2}});
                for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                    const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const row = g.getImageData(0, bmp.height >> 1, bmp.width, 1).data;
                    let dark = 0, hits = 0;
                    for (let x = 0; x < bmp.width; x++) { const R = row[x * 4], G = row[x * 4 + 1]; if (R < 100 && G < 100) dark++; else if (R > 150 && G < 100) hits++; }
                    // (The icon is drawn once its image is placed: its fill is dark across the middle of the row then.)
                    if (dark > 10) { red[pr] = hits; break; }
                    await new Promise(res => setTimeout(res, 100));
                }
                m.remove(); el.remove();
            }
            return red;
        }, mode);
        check(`[${mode}] compat: the halo of an SDF icon is as wide from an image with pixelRatio 2 as with pixelRatio 1, as in MapLibre GL JS (#4382)`,
            r[1] > 0 && r[1] <= 6 && Math.abs(r[2] - r[1]) <= 1, JSON.stringify(r));
    }
    // #1433: a distance-field image as fill-pattern is drawn in fill-color, also a fill-color for each feature, as in
    // MapLibre GL JS (its shader fillPattern with u_sdf_pattern). The image is inside its outline everywhere.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const data = new Uint8Array(16 * 16 * 4).fill(255);
            await m.addImage('sdf', {width: 16, height: 16, data}, {sdf: true});
            const box = (x0, x1, c) => ({type: 'Feature', properties: {c}, geometry: {type: 'Polygon', coordinates: [[[x0, -60], [x1, -60], [x1, 60], [x0, 60], [x0, -60]]]}});
            m.addSource('l', {type: 'geojson', data: box(-170, 0, '#0f0')});
            m.addSource('r', {type: 'geojson', data: box(0, 170, '')});
            m.addLayer({id: 'l', type: 'fill', source: 'l', paint: {'fill-pattern': 'sdf', 'fill-color': ['get', 'c']}});
            m.addLayer({id: 'r', type: 'fill', source: 'r', paint: {'fill-pattern': 'sdf', 'fill-color': '#f00'}});
            // (The image is taken until both halves have the expected color or 30 s pass. `toBlob` waits for `idle` itself;
            // on a loaded runner one image can take more than 5 s, which a fixed race read as null; #2092.)
            let left = null, right = null;
            for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                left = Array.from(g.getImageData(bmp.width >> 2, bmp.height >> 1, 1, 1).data);
                right = Array.from(g.getImageData(bmp.width * 3 >> 2, bmp.height >> 1, 1, 1).data);
                if (left[1] > 200 && left[0] < 60 && left[2] < 60 && right[0] > 200 && right[1] < 60 && right[2] < 60) break;
                await new Promise(res => setTimeout(res, 100));
            }
            m.remove(); el.remove();
            return {left, right};
        }, mode);
        check(`[${mode}] compat: a distance-field image as fill-pattern takes fill-color, also for each feature (#1433)`,
            r.left?.[1] > 200 && r.left[0] < 60 && r.left[2] < 60 && r.right?.[0] > 200 && r.right[1] < 60 && r.right[2] < 60, JSON.stringify(r));
    }
    // #2722: an image that is not a distance field ignores fill-color, so a translucent fill-color for each feature does not
    // fade it, and a fill-opacity for each feature still does (the same image on both halves, over a white background).
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const data = new Uint8Array(16 * 16 * 4);
            for (let i = 0; i < data.length; i += 4) data.set([255, 0, 0, 255], i);
            await m.addImage('plain', {width: 16, height: 16, data});
            const box = (x0, x1, a) => ({type: 'Feature', properties: {c: 'rgba(0,0,255,0.2)', a}, geometry: {type: 'Polygon', coordinates: [[[x0, -60], [x1, -60], [x1, 60], [x0, 60], [x0, -60]]]}});
            m.addSource('l', {type: 'geojson', data: box(-170, 0, 1)});
            m.addSource('r', {type: 'geojson', data: box(0, 170, 0.5)});
            m.addLayer({id: 'l', type: 'fill', source: 'l', paint: {'fill-pattern': 'plain', 'fill-color': ['get', 'c']}});
            m.addLayer({id: 'r', type: 'fill', source: 'r', paint: {'fill-pattern': 'plain', 'fill-color': ['get', 'c'], 'fill-opacity': ['get', 'a']}});
            let left = null, right = null;
            for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                left = Array.from(g.getImageData(bmp.width >> 2, bmp.height >> 1, 1, 1).data);
                right = Array.from(g.getImageData(bmp.width * 3 >> 2, bmp.height >> 1, 1, 1).data);
                if (left[0] > 200 && left[1] < 60 && right[0] > 200 && right[1] > 90 && right[1] < 170) break;
                await new Promise(res => setTimeout(res, 100));
            }
            m.remove(); el.remove();
            return {left, right};
        }, mode);
        check(`[${mode}] compat: an image as fill-pattern ignores a translucent fill-color for each feature and takes fill-opacity for each feature (#2722)`,
            r.left?.[0] > 200 && r.left[1] < 60 && r.left[2] < 60 && r.right?.[0] > 200 && r.right[1] > 90 && r.right[1] < 170 && r.right[2] > 90 && r.right[2] < 170, JSON.stringify(r));
    }
    // #1469: with fill-antialias true and no fill-outline-color, a fill-pattern layer draws its edges in the pattern,
    // as in MapLibre GL JS (its program fillOutlinePattern). The fill starts 0.3 pixels left of the middle of the canvas,
    // so the edge line runs through the column left of the middle, which the fill does not cover. With fill-antialias
    // false that column stays white, also with a fill-outline-color.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const data = new Uint8Array(16 * 16 * 4);
            for (let i = 0; i < data.length; i += 4) { data[i] = 255; data[i + 3] = 255; }
            await m.addImage('red', {width: 16, height: 16, data});
            const box = (y0, y1) => ({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.1, y0], [170, y0], [170, y1], [-0.1, y1], [-0.1, y0]]]}});
            m.addSource('a', {type: 'geojson', data: box(3, 60)});
            m.addSource('b', {type: 'geojson', data: box(-60, -3)});
            m.addLayer({id: 'a', type: 'fill', source: 'a', paint: {'fill-pattern': 'red', 'fill-color': '#00f'}});
            m.addLayer({id: 'b', type: 'fill', source: 'b', paint: {'fill-pattern': 'red', 'fill-color': '#00f', 'fill-outline-color': '#0f0', 'fill-antialias': false}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
            const url = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
            let on = null, off = null;
            if (url) {
                const bmp = await createImageBitmap(url), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                on = Array.from(g.getImageData((bmp.width >> 1) - 1, bmp.height >> 2, 1, 1).data);
                off = Array.from(g.getImageData((bmp.width >> 1) - 1, bmp.height * 3 >> 2, 1, 1).data);
            }
            m.remove(); el.remove();
            return {on, off};
        }, mode);
        check(`[${mode}] compat: fill-antialias draws the edges of a fill-pattern in the pattern, and false draws none, also with fill-outline-color (#1469)`,
            r.on?.[0] > 200 && r.on[1] < 230 && Math.abs(r.on[1] - r.on[2]) < 20 && r.off?.every(v => v > 245), JSON.stringify(r));
    }
    // #2736: a fill-outline-color that the style sets to a transparent color draws no edges, and without the property the
    // edges take the fill color (the fill or its pattern), as in MapLibre GL JS. The fill starts 0.3 pixels left of the middle of
    // the canvas, so the edge line runs through the column left of the middle. Rows: no outline color, a transparent one, and
    // the same two with a fill-pattern.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const data = new Uint8Array(16 * 16 * 4);
            for (let i = 0; i < data.length; i += 4) { data[i] = 255; data[i + 3] = 255; }
            await m.addImage('red', {width: 16, height: 16, data});
            const rows = [[3, 10], [12, 19], [-10, -3], [-19, -12]], none = 'rgba(0,0,0,0)';
            const paints = [{}, {'fill-outline-color': none}, {'fill-pattern': 'red'}, {'fill-pattern': 'red', 'fill-outline-color': none}];
            paints.forEach((p, i) => {
                const [y0, y1] = rows[i];
                m.addSource('s' + i, {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.1, y0], [170, y0], [170, y1], [-0.1, y1], [-0.1, y0]]]}}});
                m.addLayer({id: 'l' + i, type: 'fill', source: 's' + i, paint: {'fill-color': '#00f', ...p}});
            });
            await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
            const url = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
            let px = null;
            if (url) {
                const bmp = await createImageBitmap(url), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                px = rows.map(([a, b]) => Array.from(g.getImageData((bmp.width >> 1) - 1, Math.round(bmp.height / 2 - (a + b) / 2 * 2.84), 1, 1).data));
            }
            m.remove(); el.remove();
            return px;
        }, mode);
        check(`[${mode}] compat: a transparent fill-outline-color draws no edges, and none leaves the edges in the fill color or the pattern (#2736)`,
            r?.[0][2] > 200 && r[0][0] < 100 && r[1].slice(0, 3).every(v => v > 245) && r[2][0] > 200 && r[2][1] < 100 && r[3].slice(0, 3).every(v => v > 245), JSON.stringify(r));
    }
    // #2045: the edges of a fill-pattern layer are drawn after the fills of all its batches, as in MapLibre GL JS
    // (drawFill). With fill-sort-key and two images, the red square (key 1) and the blue one (key 2) are two batches.
    // The left edge of the red square runs through the column left of the middle, inside the blue square, so that
    // column is a mix of red and blue. With the edges drawn after each batch, the blue fill covered it.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const solid = c => { const data = new Uint8Array(16 * 16 * 4); for (let i = 0; i < data.length; i += 4) data.set(c, i); return {width: 16, height: 16, data}; };
            await m.addImage('red', solid([255, 0, 0, 255]));
            await m.addImage('blue', solid([0, 0, 255, 255]));
            const box = (x0, x1, img, k) => ({type: 'Feature', properties: {img, k}, geometry: {type: 'Polygon', coordinates: [[[x0, -60], [x1, -60], [x1, 60], [x0, 60], [x0, -60]]]}});
            m.addSource('s', {type: 'geojson', data: {type: 'FeatureCollection', features: [box(-0.1, 170, 'red', 1), box(-100, 15, 'blue', 2)]}});
            m.addLayer({id: 'p', type: 'fill', source: 's', layout: {'fill-sort-key': ['get', 'k']}, paint: {'fill-pattern': ['get', 'img']}});
            // (The image is taken until both fills are drawn or 30 s pass; the edge is in the same image.)
            let edge = null, blue = null, red = null;
            for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                const at = x => Array.from(g.getImageData(x, bmp.height >> 1, 1, 1).data);
                edge = at((bmp.width >> 1) - 1); blue = at(bmp.width * 5 >> 3); red = at(bmp.width * 7 >> 3);
                if (blue[2] > 200 && blue[0] < 30 && red[0] > 200 && red[2] < 30) break;
                await new Promise(res => setTimeout(res, 100));
            }
            m.remove(); el.remove();
            return {edge, blue, red};
        }, mode);
        check(`[${mode}] compat: the edges of a fill-pattern layer are drawn after the fills of all its batches (#2045)`,
            r.blue?.[2] > 200 && r.red?.[0] > 200 && r.edge?.[0] > 120 && r.edge[1] < 60, JSON.stringify(r));
    }
    // #949: updateImage replaces the pixels in place and keeps the options of the image (here `sdf`), as in MapLibre
    // GL JS. The icon is drawn with the new pixels. An image of another size fires an `error` event and changes nothing (#2242).
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const square = (n, r, g, b) => { const data = new Uint8Array(n * n * 4); for (let i = 0; i < data.length; i += 4) data.set([r, g, b, 255], i); return {width: n, height: n, data}; };
            // (The pixel at the center, taken until it has the expected color or 30 s pass. `toBlob` waits for `idle`
            // itself; on a loaded runner one image can take more than 5 s, which a fixed race read as null; #2091.)
            const centre = async want => {
                let px = null;
                for (const t0 = performance.now(); performance.now() - t0 < 30000;) {
                    const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    px = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
                    if (want(px)) break;
                    await new Promise(res => setTimeout(res, 100));
                }
                return px;
            };
            const red = px => px[0] > 200 && px[2] < 60, blue = px => px[2] > 200 && px[0] < 60, green = px => px[1] > 200 && px[0] < 60;
            await m.addImage('sq', square(16, 255, 0, 0));
            await m.addImage('dot', square(16, 255, 255, 255), {sdf: true});
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            m.addLayer({id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'sq'}});
            const before = await centre(red);
            await m.updateImage('sq', square(16, 0, 0, 255));
            const after = await centre(blue);
            const errors = [];
            m.on('error', e => errors.push(String(e.error?.message)));
            await m.updateImage('sq', square(24, 0, 255, 0));
            const resized = await centre(blue);
            let thrown = null;
            try { await m.updateImage('nope', square(16, 0, 0, 0)); } catch (e) { thrown = String(e.message); }
            await m.updateImage('dot', square(16, 255, 255, 255));
            const sdf = m.getImage('dot')?.sdf;
            m.remove(); el.remove();
            return {before, after, resized, sdf, errors, thrown};
        }, mode);
        check(`[${mode}] compat: updateImage draws the new pixels, keeps the options of the image, and an image of another size or of an unknown name is an error that changes nothing (#949, #2242, #2417)`,
            r.before?.[0] > 200 && r.before[2] < 60 && r.after?.[2] > 200 && r.after[0] < 60 && r.resized?.[2] > 200 && r.resized[0] < 60 && r.sdf === true && r.errors?.length === 2 && r.errors[0].startsWith('[map-jr-gl] E2242 https://map-jr.org/e/2242 ') && r.errors[1] === 'The map has no image with that id. If you are adding a new image use `map.addImage(...)` instead.' && r.thrown === null, JSON.stringify(r));
    }
    // #1434: a video source draws the frames of its video, and `play`, `pause` and `getVideo` work as in MapLibre GL JS.
    // The video is made here: half a second of red, then half a second of blue. Its code loads only with a video source.
    {
        const r = await page.evaluate(async mode => {
            // WebKit on Linux and Windows has no MediaRecorder, so the test video cannot be made there (#1471).
            if (typeof MediaRecorder !== 'function' || !MediaRecorder.isTypeSupported?.('video/webm')) return {unsupported: 'no MediaRecorder for video/webm'};
            if (typeof HTMLCanvasElement.prototype.captureStream !== 'function') return {unsupported: 'no canvas captureStream'};
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const paint = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), pg = paint.getContext('2d');
            const recorder = new MediaRecorder(paint.captureStream(30), {mimeType: 'video/webm'}), parts = [];
            recorder.ondataavailable = e => parts.push(e.data);
            const fill = colour => { pg.fillStyle = colour; pg.fillRect(0, 0, 64, 64); };
            fill('#f00');
            const drawn = setInterval(() => fill(pg.fillStyle), 20);
            recorder.start();
            await new Promise(res => setTimeout(res, 600));
            fill('#00f');
            await new Promise(res => setTimeout(res, 600));
            recorder.stop();
            await new Promise(res => { recorder.onstop = res; });
            clearInterval(drawn);
            const url = URL.createObjectURL(new Blob(parts, {type: 'video/webm'}));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            // The page is shared by the areas before this one, and the buffer of resource timing keeps 250 entries: in
            // WebKit on macOS the main renderer fills it, and the request of the chunk was not in it (#3917). An observer
            // gets each entry even when the buffer is full.
            const chunkName = /map-jr-gl-video-/, buffered = performance.getEntriesByType('resource').length;
            const early = performance.getEntriesByType('resource').some(e => chunkName.test(e.name));
            let fetched = false;
            const observer = new PerformanceObserver(list => { if (list.getEntries().some(e => chunkName.test(e.name))) fetched = true; });
            observer.observe({type: 'resource'});
            const chunk = () => fetched;
            const centre = async () => {
                const blob = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                if (!blob) return null;
                const bmp = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
            };
            m.addSource('v', {type: 'video', urls: [url], coordinates: [[-60, 50], [60, 50], [60, -50], [-60, -50]]});
            m.addLayer({id: 'v', type: 'raster', source: 'v'});
            const seen = new Set();
            for (const t0 = performance.now(); performance.now() - t0 < 15000 && seen.size < 2;) {
                const px = await centre();
                if (px?.[0] > 200 && px[1] < 60 && px[2] < 60) seen.add('red');
                if (px?.[2] > 200 && px[0] < 60 && px[1] < 60) seen.add('blue');
                await new Promise(res => setTimeout(res, 50));
            }
            // As in MapLibre GL JS, the map is not loaded() and fires no `idle` while the video plays, and it does after a pause.
            let idles = 0;
            m.on('idle', () => idles++);
            await new Promise(res => setTimeout(res, 1000));
            const whilePlaying = {idles, loaded: m.loaded(), moving: m.isMoving()};
            const video = m.getSource('v').getVideo();
            const idleAfter = new Promise(res => { m.once('idle', () => res(m.loaded())); setTimeout(() => res('none'), 5000); });
            m.getSource('v').pause();
            const afterPause = await idleAfter;
            await new Promise(res => setTimeout(res, 300));
            const paused = await centre();
            await new Promise(res => setTimeout(res, 700));
            const still = await centre();
            observer.disconnect();
            const result = {buffered, early, whilePlaying, afterPause, loaded: chunk(), seen: [...seen], isVideo: video instanceof HTMLVideoElement, wasPaused: video?.paused, paused, still};
            m.remove(); el.remove(); URL.revokeObjectURL(url);
            result.stopped = video?.paused && !video.childElementCount;
            return result;
        }, mode);
        const name = `[${mode}] compat: a video source draws its frames, and pause() keeps the frame that it shows; no idle while it plays (#1434)`;
        if (r.unsupported) skip(name, `${browserName} has ${r.unsupported}`);
        else check(name,
            r.whilePlaying.idles === 0 && !r.whilePlaying.loaded && !r.whilePlaying.moving && r.afterPause === true && !r.early && r.loaded && r.seen.length === 2 && r.isVideo && r.wasPaused && r.paused && String(r.paused) === String(r.still) && r.stopped, JSON.stringify(r));
    }
    // #1435: a canvas source copies its canvas in each frame while it plays (`animate`, default true), and once with
    // `animate: false`, as in MapLibre GL JS. While it plays the map fires no `idle`; a pause copies it one more time.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const paint = document.body.appendChild(Object.assign(document.createElement('canvas'), {id: 'canvas-1435', width: 32, height: 32, style: 'display:none'}));
            const fill = colour => { const g = paint.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 32, 32); };
            fill('#f00');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const errors = [];
            m.on('error', e => errors.push(String(e.error?.message)));
            const centre = async () => {
                const blob = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                if (!blob) return null;
                const bmp = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
            };
            const colour = px => !px ? 'none' : px[0] > 200 && px[1] < 60 && px[2] < 60 ? 'red' : px[2] > 200 && px[0] < 60 && px[1] < 60 ? 'blue' : px[1] > 200 && px[0] < 60 && px[2] < 60 ? 'green' : px.join();
            const until = async want => { let got; for (const t0 = performance.now(); performance.now() - t0 < 8000;) { got = colour(await centre()); if (got === want) break; await new Promise(res => setTimeout(res, 50)); } return got; };
            const coordinates = [[-60, 50], [60, 50], [60, -50], [-60, -50]];
            m.addSource('c', {type: 'canvas', canvas: 'canvas-1435', coordinates});
            m.addLayer({id: 'c', type: 'raster', source: 'c'});
            // (toBlob() waits for `idle`, which a canvas that plays keeps away: it takes the image once the canvas plays.)
            const t0 = performance.now(), shot = await Promise.race([m.toBlob().then(() => Math.round(performance.now() - t0)), new Promise(res => setTimeout(() => res('none'), 4000))]);
            const first = await until('red');
            fill('#00f');
            const second = await until('blue');
            let idles = 0;
            m.on('idle', () => idles++);
            await new Promise(res => setTimeout(res, 1000));
            const whilePlaying = {idles, loaded: m.loaded()};
            const isCanvas = m.getSource('c').getCanvas() === paint;
            const idleAfter = new Promise(res => { m.once('idle', () => res(m.loaded())); setTimeout(() => res('none'), 5000); });
            m.getSource('c').pause();
            const afterPause = await idleAfter;
            fill('#0f0');
            await new Promise(res => setTimeout(res, 500));
            // (A toBlob() that takes more than 5 s under CPU throttling reads "none", which is no reading: read again, #4717.)
            const read = async () => { let got = colour(await centre()); for (let i = 0; i < 3 && got === 'none'; i++) got = colour(await centre()); return got; };
            const paused = await read();
            // animate: false copies the canvas once.
            m.removeLayer('c'); m.removeSource('c');
            m.addSource('s', {type: 'canvas', canvas: paint, animate: false, coordinates});
            m.addLayer({id: 's', type: 'raster', source: 's'});
            const still = await until('green');
            fill('#f00');
            await new Promise(res => setTimeout(res, 500));
            const stillAfter = await read();
            m.addSource('x', {type: 'canvas', canvas: 'no-such-canvas', coordinates});
            await new Promise(res => setTimeout(res, 300));
            m.remove(); el.remove(); paint.remove();
            return {shot, first, second, whilePlaying, isCanvas, afterPause, paused, still, stillAfter, errors};
        }, mode);
        check(`[${mode}] compat: a canvas source copies its canvas while it plays, once with animate: false, and fires no idle while it plays (#1435)`,
            typeof r.shot === 'number' && r.first === 'red' && r.second === 'blue' && r.whilePlaying.idles === 0 && !r.whilePlaying.loaded && r.isCanvas && r.afterPause === true && r.paused === 'blue'
            && r.still === 'green' && r.stillAfter === 'green' && r.errors.length === 1 && /no-such-canvas/.test(r.errors[0]), JSON.stringify(r));
    }
    // #6095: the first `render` with `loaded()` true after a canvas source has its picture, as in MapLibre GL JS. (On the first map the code of these sources can still load.)
    {
        const wrong = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const canvas = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), g = canvas.getContext('2d');
            g.fillStyle = '#080'; g.fillRect(0, 0, 64, 64);
            const probe = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            for (let i = 0; i < 6; i++) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                await new Promise(res => m.once('idle', res));
                await new Promise(res => setTimeout(res, 300));
                const seen = new Promise(res => m.on('render', () => { if (m.loaded()) { const c = m.getCanvas(); probe.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1); res(Array.from(probe.getImageData(0, 0, 1, 1).data)); } }));
                m.addSource('c', {type: 'canvas', canvas, animate: false, coordinates: [[-60, 50], [60, 50], [60, -50], [-60, -50]]});
                m.addLayer({id: 'c', type: 'raster', source: 'c'});
                const px = await Promise.race([seen, new Promise(res => setTimeout(res, 8000, 'no render'))]);
                if (px[0] !== 0 || px[1] < 100) out.push(String(px));
                m.remove(); el.remove();
            }
            return out;
        }, mode);
        check(`[${mode}] compat: the first render with loaded() true after a canvas source has the picture of the canvas (#6095)`, !wrong.length, JSON.stringify(wrong));
    }
    // #6118: a custom layer moves a map of the worker renderer to this thread. A canvas source keeps its element.
    const name6118 = '[worker] compat: a canvas source with an element keeps it when a custom layer moves the map out of the worker (#6118)';
    if (mode === 'worker' && !canWorker) skip(name6118, noWorkerRender);
    else if (mode === 'worker') {
        const own = await browser.newPage();
        await own.goto(`${origin}/?renderer=worker`);
        const r = await own.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const paint = document.body.appendChild(Object.assign(document.createElement('canvas'), {width: 32, height: 32, style: 'display:none'}));
            const fill = colour => { const g = paint.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 32, 32); };
            fill('#f00');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'worker', attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const errors = [];
            m.on('error', e => errors.push(String(e.error?.message)));
            m.addSource('s', {type: 'canvas', canvas: paint, animate: false, coordinates: [[-60, 50], [60, 50], [60, -50], [-60, -50]]});
            m.addLayer({id: 's', type: 'raster', source: 's'});
            // (A toBlob() that takes more than 5 s is no reading: read again, #4717.)
            const until = async want => {
                let got;
                for (const t0 = performance.now(); performance.now() - t0 < 15000 && got !== want;) {
                    const blob = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                    if (!blob) continue;
                    const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    const [red, green, blue] = g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data;
                    got = `${red > 200 ? 'r' : ''}${green > 200 ? 'g' : ''}${blue > 200 ? 'b' : ''}`;
                    if (got !== want) await new Promise(res => setTimeout(res, 50));
                }
                return got;
            };
            const before = await until('r'), renderer = m.renderer, held = m.getSource('s');
            m.addLayer({id: 'custom', type: 'custom', render() {}});
            for (const t0 = performance.now(); m.renderer !== 'main' && performance.now() - t0 < 15000;) await new Promise(res => setTimeout(res, 50));
            fill('#00f');
            held.play();
            const after = await until('b');
            const result = {before, after, renderers: [renderer, m.renderer], kept: m.getSource('s').getCanvas?.() === paint, errors};
            m.remove(); el.remove(); paint.remove();
            return result;
        });
        await own.close();
        check(name6118, r.before === 'r' && r.after === 'b' && String(r.renderers) === 'worker,main' && r.kept && !r.errors.length, JSON.stringify(r));
    }
    // #6125: a handle of an image, video or canvas source that the page holds still works after the engine starts again
    // (a custom layer moves the map out of the worker; a lost context on the main thread).
    const name6125 = `[${mode}] compat: a held handle of an image, video or canvas source works after the engine starts again (#6125)`;
    if (mode === 'worker' && !canWorker) skip(name6125, noWorkerRender);
    else {
        const own = await browser.newPage();
        await own.goto(`${origin}/?renderer=${mode}`);
        const r = await own.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const canvasOf = colour => { const c = Object.assign(document.createElement('canvas'), {width: 32, height: 32}), g = c.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 32, 32); return c; };
            const red = canvasOf('#f00');
            // (WebKit on Linux and Windows has no MediaRecorder, so the test video cannot be made there, #1471.)
            let video;
            if (typeof MediaRecorder === 'function' && MediaRecorder.isTypeSupported?.('video/webm')) {
                const paint = canvasOf('#f00'), drawn = setInterval(() => paint.getContext('2d').fillRect(0, 0, 32, 32), 30);
                const recorder = new MediaRecorder(paint.captureStream(30), {mimeType: 'video/webm'}), parts = [];
                recorder.ondataavailable = e => parts.push(e.data);
                recorder.start();
                await new Promise(res => setTimeout(res, 600));
                recorder.stop();
                await new Promise(res => recorder.onstop = res);
                clearInterval(drawn);
                video = URL.createObjectURL(new Blob(parts, {type: 'video/webm'}));
            }
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const errors = [];
            m.on('error', e => errors.push(String(e.error?.message)));
            // (Each source has its own column, in the upper half of the map, and moves to the lower half.)
            const columns = {image: -20, ...video && {video: 0}, canvas: 20}, at = (x, y) => [[x - 8, y + 7], [x + 8, y + 7], [x + 8, y - 7], [x - 8, y - 7]];
            const specs = {image: {type: 'image', url: red.toDataURL()}, video: {type: 'video', urls: [video]}, canvas: {type: 'canvas', canvas: red, animate: false}};
            for (const id in columns) { m.addSource(id, {...specs[id], coordinates: at(columns[id], 12)}); m.addLayer({id, type: 'raster', source: id, paint: {'raster-fade-duration': 0}}); }
            // (A toBlob() that takes more than 5 s is no reading: read again, #4717.)
            const until = async (y, want) => {
                let got;
                for (const t0 = performance.now(); performance.now() - t0 < 15000 && got !== want;) {
                    const blob = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                    if (!blob) continue;
                    const bmp = await createImageBitmap(blob), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    g.drawImage(bmp, 0, 0);
                    got = Object.values(columns).map(x => {
                        const p = m.project([x, y]), [red, green, blue] = g.getImageData(Math.round(p.x * bmp.width / 200), Math.round(p.y * bmp.height / 150), 1, 1).data;
                        return red > 200 && green > 200 && blue > 200 ? 'w' : red > 180 && blue < 90 ? 'r' : blue > 180 && red < 90 ? 'b' : '?';
                    }).join('');
                    if (got !== want) await new Promise(res => setTimeout(res, 50));
                }
                return got;
            };
            const all = colour => colour.repeat(Object.keys(columns).length);
            const before = await until(12, all('r'));
            const held = Object.fromEntries(Object.keys(columns).map(id => [id, m.getSource(id)])), old = m.getCanvas();
            if (mode === 'main') old.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); else m.addLayer({id: 'custom', type: 'custom', render() {}});
            for (const t0 = performance.now(); m.getCanvas() === old && performance.now() - t0 < 15000;) await new Promise(res => setTimeout(res, 50));
            const restarted = await until(12, all('r'));
            for (const id in columns) held[id].setCoordinates(at(columns[id], -12));
            const moved = [await until(12, all('w')), await until(-12, all('r'))];
            const places = Object.entries(columns).filter(([id, x]) => String(m.getStyle().sources[id].coordinates) !== String(at(x, -12))).map(([id]) => id);
            held.image.updateImage({url: canvasOf('#00f').toDataURL()});
            const updated = await until(-12, 'b' + all('r').slice(1));
            const result = {before, restarted, new: m.getCanvas() !== old, moved, places, updated, errors};
            m.remove(); el.remove();
            return result;
        }, mode);
        await own.close();
        const n = r.before?.length, all = colour => colour.repeat(n);
        check(name6125, n >= 2 && r.before === all('r') && r.new && r.restarted === all('r') && String(r.moved) === `${all('w')},${all('r')}`
            && !r.places.length && r.updated === 'b' + all('r').slice(1) && !r.errors.length, JSON.stringify(r));
    }
    // #979: 500 × updateImage of a 64 × 64 image in one task send the pixels once (16 KB), not 500 times, and the
    // icon shows the pixels of the last call. (Each call sent its pixels, 8 MB in all, and at a pixel ratio of 3 the
    // pixels went at 192 × 192: the bench scenario `images` ended the Safari page on an iPhone.)
    // The count reads the messages to the engine worker, so the part of the worker renderer needs a map that draws in a
    // worker: it skips where the browser cannot (WebKit on Linux and Windows), and runs on its own page, because on the
    // page of the demo an engine worker of an earlier check that drew no first frame within 5 seconds (Firefox) makes
    // each later map draw on the main thread (#4196), and the check counted 0 bytes and passed (#4375).
    const name979 = `[${mode}] compat: 500 × updateImage in one task send the pixels once and draw the last ones (#979)`;
    if (mode === 'worker' && !canWorker) skip(name979, noWorkerRender);
    else {
        const own = mode === 'worker' && await browser.newPage();
        const on = own || page;
        if (own) await own.goto(`${new URL(page.url()).origin}/style.json`);
        const r = await on.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const square = (r, g, b) => { const data = new Uint8Array(64 * 64 * 4); for (let i = 0; i < data.length; i += 4) data.set([r, g, b, 255], i); return {width: 64, height: 64, data}; };
            await m.addImage('sq', square(255, 0, 0));
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            m.addLayer({id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'sq'}});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
            const red = square(255, 0, 0), blue = square(0, 0, 255);
            let bytes = 0;
            const posts = [Worker.prototype.postMessage, MessagePort.prototype.postMessage];
            for (const C of [Worker, MessagePort]) { const p = C.prototype.postMessage; C.prototype.postMessage = function (msg, t) { for (const c of [msg].flat()) if (c?.type === 'image') bytes += c.data.byteLength; return p.call(this, msg, t); }; }
            try {
                for (let i = 0; i < 500; i++) { m.updateImage('sq', i === 499 ? blue : i % 2 ? blue : red); m.triggerRepaint(); }
                await new Promise(res => setTimeout(res, 0));
            } finally { [Worker.prototype.postMessage, MessagePort.prototype.postMessage] = posts; }
            await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
            const url = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
            let px = null;
            if (url) {
                const bmp = await createImageBitmap(url), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                px = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
            }
            const renderer = m.renderer;
            m.remove(); el.remove();
            return {bytes, px, renderer};
        }, mode).catch(e => ({error: String(e)})).finally(() => own && own.close());
        // (In the worker renderer the pixels go once: 16 KB, and at most twice that. 0 bytes means that nothing was counted.)
        check(name979, (mode !== 'worker' || r.renderer === 'worker' && r.bytes > 0 && r.bytes <= 2 * 64 * 64 * 4) && r.px?.[2] > 200 && r.px[0] < 60, JSON.stringify(r));
    }
    // #1739: a raster image (a PNG file, a canvas) is stored at its own size, as in MapLibre GL JS, also when its pixel
    // ratio is not the map's. Drawn first at the size of the screen (20 × 20 here), it was filtered twice and drew
    // blurred (line-pattern/3x-on-2x-add-image). SVG is still drawn at the size of the screen. The check reads the messages
    // to the worker, so it needs a browser that renders in a worker: in WebKit on Linux and Windows the map falls back to the
    // main thread and sends none (#4042). The check has its own page: on the page of the demo, an engine worker of an
    // earlier check that drew no first frame within 5 seconds (Firefox on the runners of CI) makes each later map of the
    // page draw on the main thread (#4196), and the check read no message (#4349).
    const name1739 = 'compat: addImage stores a PNG file and a canvas at their own size, and SVG at the size of the screen (#1739)';
    if (mode === 'worker' && !canWorker) skip(name1739, noWorkerRender);
    else if (mode === 'worker') {
        const own = await browser.newPage();
        const r = await own.goto(`${origin}/style.json`).then(() => own.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'worker', pixelRatio: 2, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
            await new Promise(res => m.once('load', res));
            const sizes = {};
            const posts = [Worker.prototype.postMessage, MessagePort.prototype.postMessage];
            for (const C of [Worker, MessagePort]) { const p = C.prototype.postMessage; C.prototype.postMessage = function (msg, t) { for (const c of [msg].flat()) if (c?.type === 'image') sizes[c.name] = [c.w, c.h]; return p.call(this, msg, t); }; }
            try {
                const canvas = Object.assign(document.createElement('canvas'), {width: 30, height: 30});
                canvas.getContext('2d').fillRect(0, 0, 30, 30);
                await m.addImage('canvas', canvas, {pixelRatio: 3});
                await m.addImage('png', canvas.toDataURL('image/png'), {pixelRatio: 3});
                await m.addImage('svg', '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');
            } finally { [Worker.prototype.postMessage, MessagePort.prototype.postMessage] = posts; }
            sizes.renderer = m.renderer;
            m.remove(); el.remove();
            return sizes;
        })).catch(e => ({error: String(e)})).finally(() => own.close());
        check(name1739, r.renderer === 'worker' && String(r.canvas) === '30,30' && String(r.png) === '30,30' && String(r.svg) === '20,20', JSON.stringify(r));
    }
    // `coalesce` with images: the icon is the first image that the map has. The map has only the second image (blue)
    // when the layer is added, and it gets the first image (red) after that.
    // The map asks for no image (`styleimagemissing`), because one of the two is there.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(res => m.once('load', res));
            const asked = [];
            m.on('styleimagemissing', e => asked.push(e.id));
            const square = (r, g, b) => { const data = new Uint8Array(16 * 16 * 4); for (let i = 0; i < data.length; i += 4) data.set([r, g, b, 255], i); return {width: 16, height: 16, data}; };
            const centre = async () => {
                await new Promise(res => { m.once('idle', res); setTimeout(res, 8000); });
                const url = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 5000))]);
                if (!url) return null;
                const bmp = await createImageBitmap(url), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
                g.drawImage(bmp, 0, 0);
                return Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data);
            };
            await m.addImage('second', square(0, 0, 255));
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
            m.addLayer({id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': ['coalesce', ['image', 'first'], ['image', 'second']]}});
            const before = await centre();
            await m.addImage('first', square(255, 0, 0));
            const after = await centre();
            m.remove(); el.remove();
            return {before, after, asked};
        }, mode);
        check(`[${mode}] compat: coalesce with images draws the first image that the map has, also one that is added after the layer (#584)`,
            r.before?.[2] > 200 && r.before[0] < 60 && r.after?.[0] > 200 && r.after[2] < 60 && r.asked.length === 0, JSON.stringify(r));
    }
    // #2827: a `coalesce` of images draws an image of metadata["map-jr:images"] that only its second part names (no other
    // layer asks for it). As in MapLibre GL JS, the resolver of the page and `styleimagemissing` get only the first name.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const style = {version: 8, metadata: {'map-jr:images': {plate: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#00f"/></svg>'}},
                sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': ['coalesce', ['image', 'first'], ['image', 'plate']], 'icon-allow-overlap': true}}]};
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style}), asked = [], resolved = [];
            m.on('styleimagemissing', e => asked.push(e.id));
            m.setMissingStyleImageResolver(name => { resolved.push(name); });
            const at = async () => { const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d'); g.drawImage(bmp, 0, 0); return Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data).slice(0, 3).join(); };
            await new Promise(res => m.once('load', res));
            const t0 = performance.now(); let centre = await at();
            while (centre !== '0,0,255' && performance.now() - t0 < 20000) { await wait(100); centre = await at(); }
            m.remove(); el.remove();
            return {centre, asked, resolved};
        }, mode);
        check(`[${mode}] compat: coalesce of images draws an image of metadata["map-jr:images"] that only its second part names, and the page hears only of the first name (#2827)`,
            r.centre === '0,0,255' && r.asked.join() === 'first' && r.resolved.join() === 'first', JSON.stringify(r));
    }
}
