// The checks of getProjection and setProjection, addProjection, getFontFaces, getLight, ScaleControl,
// setTransformCameraUpdate. test/interact.mjs runs them in each renderer, on the page of the demo (see
// docs/development.md).
import {browser, check, openDemo, skip} from './setup.mjs';
import {workerRenders} from '../launch.mjs';

export default async function compatProjection({page, mode, workerCan}) {
    // A globe at `style.load`: MapLibre GL JS changes `project` and `unproject` within the call. Here the code of the
    // globe loads on demand, so one `move` comes before `load`, and they give the values of MapLibre GL JS from it on.
    const atStyleLoad = await page.evaluate(async renderer => {
        const out = {};
        for (const lib of ['ml', 'mj']) {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            try {
                const map = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                const width = () => Math.round(Math.abs(map.unproject([100, 256]).lng - map.unproject([400, 256]).lng) * 100) / 100;
                const events = [], o = out[lib] = {events};
                for (const type of ['move', 'projectiontransition', 'style.load', 'load']) map.on(type, () => events.push(type));
                map.on('move', () => { o.atMove = width(); });
                map.once('style.load', () => { map.setProjection({type: 'globe'}); o.atCall = width(); });
                await new Promise(res => map.once('load', res));
                map.remove();
            } finally { el.remove(); }
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    const {ml, mj} = atStyleLoad;
    check(`[${mode}] maplibre-compat: setProjection({type: "globe"}) at style.load fires one move before load, and unproject gives the result of MapLibre GL JS from then on (#5632)`,
        !!mj && ml.events.join() === 'projectiontransition,style.load,projectiontransition,load' && mj.events.join() === 'projectiontransition,style.load,projectiontransition,move,load'
            && ml.atCall !== 52.73 && mj.atCall === 52.73 && mj.atMove === ml.atCall, JSON.stringify(atStyleLoad));
    // The projection in the API of MapLibre GL JS (#463): getProjection() gives what the style has, setProjection()
    // changes it and fires projectiontransition when the name changes, and GlobeControl switches it. A globe writes no
    // warning (#463).
    if (mode === 'main') {
        const projection = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
            try {
                const out = {};
                const plain = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                const first = [];
                plain.on('projectiontransition', e => first.push(e.newProjection));
                await new Promise(r => plain.once('load', r));
                out.none = plain.getProjection() ?? 'undefined';
                out.first = first.slice();
                const events = [];
                plain.on('projectiontransition', e => events.push(e.newProjection));
                const spec = {type: 'globe'};
                plain.setProjection(spec);
                out.same = plain.getProjection() === spec;
                plain.setProjection({type: 'globe'});
                plain.setProjection({type: 'vertical-perspective'});
                plain.setProjection(null);
                out.after = plain.getProjection() ?? 'undefined';
                out.events = events.slice();
                const c = new mod.GlobeControl();
                plain.addControl(c);
                const b = el.querySelector('button.maplibregl-ctrl-globe');
                out.button = [!!b, b?.title, b?.getAttribute('aria-pressed')];
                b?.click();
                out.clicked = [plain.getProjection()?.type, b?.classList.contains('maplibregl-ctrl-globe-enabled'), b?.classList.contains('map-jr-ctrl-globe-enabled'), b?.classList.contains('maplibregl-ctrl-globe'), b?.title, b?.getAttribute('aria-pressed')];
                b?.click();
                out.back = [plain.getProjection()?.type, b?.classList.contains('maplibregl-ctrl-globe')];
                plain.remove();
                const styled = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => styled.once('load', r));
                out.style = styled.getProjection();
                styled.remove();
                out.warnings = warnings.filter(w => w.includes('projection')).length;
                return out;
            } finally { console.warn = warn; el.remove(); }
        }).catch(e => ({error: String(e)}));
        const want = {none: 'undefined', first: ['mercator'], same: true, after: 'undefined', events: ['globe', 'vertical-perspective', 'mercator'],
            button: [true, 'Enable globe', 'false'], clicked: ['globe', true, true, false, 'Disable globe', 'true'], back: ['mercator', true], style: {type: 'globe'}, warnings: 0};
        check('[main] maplibre-compat: getProjection, setProjection, projectiontransition and GlobeControl follow MapLibre GL JS, and a globe writes no warning', JSON.stringify(projection) === JSON.stringify(want), JSON.stringify(projection));
        // The projection `identity` of MapLibre GL JS 6 (#1729): setProjection switches to it and back, fires
        // projectiontransition with its name, writes no warning, and project, unproject and fitBounds take its grid
        // (tile 0/0/0 spans -90..90 on both axes, so the center may be at 85.6, past the edge of Mercator).
        const identity = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
            const r = v => Math.round(v * 100) / 100;
            try {
                const map = new mod.Map({container: el, renderer: 'main', center: [45, 45], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(res => map.once('load', res));
                const events = [], out = {};
                map.on('projectiontransition', e => events.push(e.newProjection));
                out.mercator = [map.project([0, 0]).x, map.project([0, 0]).y].map(r);
                map.setProjection({type: 'identity'});
                out.identity = [map.project([0, 0]).x, map.project([0, 0]).y, map.unproject([256, 128]).lng, map.unproject([256, 128]).lat].map(r);
                map.jumpTo({center: [-56.667, 85.583], zoom: 11});
                out.north = [map.getCenter().lat].map(r);
                const c = map.cameraForBounds([[0, 0], [90, 90]]);
                out.fit = [c.center.lng, c.center.lat, c.zoom].map(r);
                map.setProjection(null);
                out.events = events;
                out.warnings = warnings.filter(w => w.includes('projection')).length;
                map.remove();
                return out;
            } finally { console.warn = warn; el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: setProjection({type: "identity"}) draws the identity grid of MapLibre GL JS 6 and fires projectiontransition (#1729)',
            JSON.stringify(identity) === JSON.stringify({mercator: [128, 399.64], identity: [0, 512, 45, 67.5], north: [85.58], fit: [45, 45, 1], events: ['identity', 'mercator'], warnings: 0}), JSON.stringify(identity));
        // `project` and `unproject` change when the code of a globe or of a flat projection has loaded (it loads on
        // demand), and `move` fires then, so that the scale control reads them again (#2793).
        const lateProjection = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            const r = v => Math.round(v * 100) / 100;
            try {
                const map = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(res => map.once('load', res));
                const width = () => r(Math.abs(map.unproject([100, 256]).lng - map.unproject([400, 256]).lng));
                const out = {}, seen = [];
                map.on('move', () => seen.push(width()));
                map.setProjection({type: 'equal-earth'});
                // (The change of the width is read at the first `move`, and `seen` must not be empty at the end.)
                for (let i = 0; i < 200 && !seen.length; i++) await new Promise(res => setTimeout(res, 20));
                out.event = seen[0];
                out.settled = width();
                map.remove();
                return out;
            } finally { el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: setProjection fires move when the code of the projection has loaded, and unproject gives the new projection then (#2793)',
            lateProjection.event !== undefined && lateProjection.event === lateProjection.settled && lateProjection.event !== 52.73, JSON.stringify(lateProjection));
        // The synchronous results of queryRenderedFeatures and querySourceFeatures for a GeoJSON source are cut and
        // given back in the projection of the map: on an identity map the point is found at its own place.
        const identityQuery = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            const r = v => Math.round(v * 100) / 100;
            try {
                const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'p'}, geometry: {type: 'Point', coordinates: [40, 10]}}]};
                const map = new mod.Map({container: el, renderer: 'main', center: [40, 10], zoom: 3, attributionControl: false,
                    style: {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'c', type: 'circle', source: 'g'}]}});
                await new Promise(res => map.once('load', res));
                const at = () => { const p = map.project([40, 10]); return [[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]]; };
                // (The page loads the synchronous query on demand: wait until the Mercator map answers at once.)
                for (let i = 0; i < 100 && !map.queryRenderedFeatures(at(), {layers: ['c']}).length; i++) await new Promise(res => setTimeout(res, 20));
                const out = {mercator: map.queryRenderedFeatures(at(), {layers: ['c']}).length};
                map.setProjection({type: 'identity'});
                out.rendered = [...map.queryRenderedFeatures(at(), {layers: ['c']})].map(f => f.geometry.coordinates.map(r));
                out.source = [...map.querySourceFeatures('g')].map(f => f.geometry.coordinates.map(r));
                map.remove();
                return out;
            } finally { el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: on an identity map the synchronous queryRenderedFeatures and querySourceFeatures find a GeoJSON point at its place (#1729)',
            JSON.stringify(identityQuery) === JSON.stringify({mercator: 1, rendered: [[40, 10]], source: [[40, 10]]}), JSON.stringify(identityQuery));
        // A projection of addProjection (#1729): the map draws on the main thread, a marker added before the style
        // moves into the projection, the tile workers cut a GeoJSON source with the projection handler that a script of
        // importScriptInWorkers sets, and the query of the engine gives the point back at its lng/lat (within the
        // precision of a tile of zoom 1: 0.05 degrees).
        const crs = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            const r = v => Math.round(v * 100) / 100;
            // (A polar stereographic projection of the north pole on a sphere, written out: the same text runs in the workers.)
            const polar = `({forward: ([lng, lat]) => { const r = 12756274 * Math.tan(Math.PI / 4 - lat * Math.PI / 360), a = (lng + 45) * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; },
                inverse: ([x, y]) => [Math.atan2(x, -y) * 180 / Math.PI - 45, 90 - Math.atan(Math.hypot(x, y) / 12756274) * 360 / Math.PI]})`;
            try {
                await mod.importScriptInWorkers(URL.createObjectURL(new Blob([`self.setProjectionHandler(() => ${polar});`], {type: 'text/javascript'})));
                try { mod.addProjection({name: 'test:polar', definition: 'polar', projection: (0, eval)(polar), tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608}}); } catch { /* registered by an earlier run on this page */ }
                const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'Longyearbyen'}, geometry: {type: 'Point', coordinates: [15.63, 78.22]}}]};
                // (The page writes the GeoJSON data as text once, for the tile workers, and not also for an engine worker that this map does not use; #3903.)
                const stringify = JSON.stringify;
                let written = 0;
                JSON.stringify = (v, ...rest) => { const s = stringify(v, ...rest); if (v?.type === 'FeatureCollection' && s.includes('Longyearbyen')) written++; return s; };
                const map = new mod.Map({container: el, center: [-40, 78], zoom: 1.2, attributionControl: false,
                    style: {version: 8, projection: {type: 'test:polar'}, sources: {g: {type: 'geojson', data}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'g'}]}});
                const marker = new mod.Marker().setLngLat([15.63, 78.22]).addTo(map);
                await new Promise(res => map.once('load', res));
                JSON.stringify = stringify;
                const p = map.project([15.63, 78.22]), [, mx, my] = /translate\(([-\d.]+)px, ?([-\d.]+)px\)/.exec(marker.getElement().style.transform).map(Number);
                let found = [];
                for (let i = 0; i < 50 && !found.length; i++) { found = await map.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], {layers: ['c']}); if (!found.length) await new Promise(res => setTimeout(res, 100)); }
                const out = {renderer: map.renderer, marker: [r(mx - p.x), r(my - p.y)], found: found.map(f => f.geometry.coordinates.map(r)), back: [map.unproject(p).lng, map.unproject(p).lat].map(r), written};
                map.remove();
                return out;
            } finally { el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: a projection of addProjection draws on the main thread, moves a marker, and the tile workers cut a GeoJSON source with the handler of importScriptInWorkers (#1729), and writes the GeoJSON data as text once (#3903)',
            crs.renderer === 'main' && Math.abs(crs.marker?.[0]) < 1 && Math.abs(crs.marker?.[1]) < 15 && crs.found?.length === 1 && Math.abs(crs.found[0][0] - 15.63) < 0.05 && Math.abs(crs.found[0][1] - 78.22) < 0.05 && JSON.stringify(crs.back) === '[15.63,78.22]' && crs.written === 1, JSON.stringify(crs));
        // setProjection right after addProjection, before the code of projections has loaded (a page of its own, where
        // it has not loaded yet), takes the projection: `projectiontransition` gives its name, `move` fires when the
        // code has loaded, and the center then stays inside the world square of the projection.
        const own = await browser.newPage({viewport: {width: 1000, height: 700}});
        const early = await own.goto(page.url()).then(() => own.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:512px;height:512px'}));
            const polar = {forward: ([lng, lat]) => { const r = 12756274 * Math.tan(Math.PI / 4 - lat * Math.PI / 360), a = (lng + 45) * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; },
                inverse: ([x, y]) => [Math.atan2(x, -y) * 180 / Math.PI - 45, 90 - Math.atan(Math.hypot(x, y) / 12756274) * 360 / Math.PI]};
            const map = new mod.Map({container: el, center: [-40, 78], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            try {
                await new Promise(res => map.once('load', res));
                const names = [];
                map.on('projectiontransition', e => names.push(e.newProjection));
                mod.addProjection({name: 'test:early', projection: polar, tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608}});
                map.setProjection({type: 'test:early'});
                await new Promise((res, rej) => { map.once('move', res); setTimeout(() => rej(new Error('no move')), 10000); });
                map.jumpTo({center: [100, -60]});
                return {names, lat: Math.round(map.getCenter().lat)};
            } finally { map.remove(); el.remove(); }
        })).catch(e => ({error: String(e)})).finally(() => own.close());
        check('[main] maplibre-compat: setProjection right after addProjection takes the projection when its code has loaded and fires move (#1729)',
            JSON.stringify(early) === JSON.stringify({names: ['test:early'], lat: 40}), JSON.stringify(early));
    }
    // getFontFaces() returns null for a style without font-faces, as MapLibre GL JS does (#1244).
    if (mode === 'main') {
        const faces = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            try {
                await new Promise(r => m.once('load', r));
                const none = m.getFontFaces();
                m.setFontFaces({Demo: 'https://example.com/demo.woff2'});
                const set = m.getFontFaces();
                m.setFontFaces(null);
                return [none, set, m.getFontFaces()];
            } finally { m.remove(); el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: getFontFaces() returns null without font-faces, as MapLibre GL JS does', JSON.stringify(faces) === JSON.stringify([null, {Demo: 'https://example.com/demo.woff2'}, null]), JSON.stringify(faces));
    }
    // getLight() returns only the fields of the light that the style sets, as MapLibre GL JS does (#1243).
    if (mode === 'main') {
        const lights = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            try {
                await new Promise(r => m.once('load', r));
                const none = m.getLight();
                m.setLight({anchor: 'map', intensity: 0.3});
                return [none, m.getLight()];
            } finally { m.remove(); el.remove(); }
        }).catch(e => ({error: String(e)}));
        check('[main] maplibre-compat: getLight() returns only the fields that the style sets, as MapLibre GL JS does', JSON.stringify(lights) === JSON.stringify([{}, {anchor: 'map', intensity: 0.3}]), JSON.stringify(lights));
    }
    // ScaleControl.setUnit() changes the unit, and 'nautical' shows nautical miles, as in MapLibre GL JS (#204).
    if (mode === 'main') {
        const texts = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const c = new mod.ScaleControl({unit: 'nautical'});
            m.addControl(c);
            const bar = el.querySelector('.map-jr-ctrl-scale'), out = [bar.textContent];
            for (const unit of ['imperial', 'metric', 'nautical']) { c.setUnit(unit); out.push(bar.textContent); }
            m.remove(); el.remove();
            return out;
        }).catch(e => [String(e)]);
        check('[main] maplibre-compat: ScaleControl takes the unit nautical and setUnit() changes the unit', JSON.stringify(texts) === JSON.stringify(['1000\u00a0nm', '1000\u00a0mi', '1000\u00a0km', '1000\u00a0nm']), JSON.stringify(texts));
    }
    // The bar of ScaleControl has the width that MapLibre GL JS 6.17 gives it, which measures with the mean radius of the
    // earth (6,371,008.8 m) and not the equatorial one (#1039: the bar was 0.11% shorter, 204.42 px against 204.65 px).
    if (mode === 'main') {
        const run = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(r => m.once('load', r));
            m.addControl(new mod.ScaleControl({maxWidth: 300}));
            const out = [];
            for (const [lng, lat, zoom] of [[0, 0, 3], [11.4, 47.3, 12], [139.7, 65.6, 9]]) {
                m.jumpTo({center: [lng, lat], zoom});
                await new Promise(r => setTimeout(r, 50));
                const bar = el.querySelector('.maplibregl-ctrl-scale');
                out.push([parseFloat(bar.style.width), bar.textContent]);
            }
            m.remove(); el.remove();
            return out;
        }, lib).catch(e => [String(e)]);
        const ours = await run('ours'), ml = await run('ml');
        check('[main] maplibre-compat: the ScaleControl bar has the width of MapLibre GL JS (#1039)',
            ml.length === 3 && ours.every((o, i) => o[1] === ml[i][1] && Math.abs(o[0] - ml[i][0]) < 0.01), JSON.stringify({ours, ml}));
    }
    // The bar of ScaleControl measures the distance between the positions at its two ends, as MapLibre GL JS does, so it
    // agrees under the projection `identity` and on the globe, where the Mercator formula at the center is wrong (#2751).
    if (mode === 'main') {
        const run = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(r => m.once('load', r));
            m.addControl(new mod.ScaleControl({maxWidth: 200}));
            // (The globe loads on demand the first time a map has it; a bar that is read before then is not the one to compare.)
            m.setProjection({type: 'globe'});
            await new Promise(r => setTimeout(r, 1000));
            const out = [];
            for (const [type, lng, lat, zoom] of [['identity', 0, 0, 3], ['identity', 60, 40, 2], ['globe', 0, 60, 2], ['globe', 0, 0, 4]]) {
                m.setProjection({type});
                await new Promise(r => setTimeout(r, 300));
                m.jumpTo({center: [lng, lat], zoom});
                await new Promise(r => setTimeout(r, 100));
                const bar = el.querySelector('.maplibregl-ctrl-scale');
                out.push([type, parseFloat(bar.style.width), bar.textContent]);
            }
            m.remove(); el.remove();
            return out;
        }, lib).catch(e => [String(e)]);
        const ours = await run('ours'), ml = await run('ml');
        check('[main] maplibre-compat: the ScaleControl bar has the width of MapLibre GL JS under identity and on the globe (#2751)',
            ml.length === 4 && ours.every((o, i) => o[2] === ml[i][2] && Math.abs(o[1] - ml[i][1]) < 0.5), JSON.stringify({ours, ml}));
    }
    // A function of setTransformCameraUpdate that returns NaN or throws never puts a wrong camera on the map, and gets
    // one warning that names the method (#3261).
    {
        const bad = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const res = {};
            const fns = {nan: () => ({bearing: NaN}), center: () => ({center: [NaN, NaN]}), throws: () => { throw new Error('boom'); }};
            for (const [name, fn] of Object.entries(fns)) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, renderer, center: [3, 4], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                const warnings = [], warn = console.warn;
                console.warn = (...a) => warnings.push(String(a[0]));
                try {
                    await new Promise(r => m.once('load', r));
                    const moved = () => new Promise(r => m.once('moveend', () => setTimeout(r, 100)));
                    m.setTransformCameraUpdate(fn);
                    let done = moved(); m.jumpTo({center: [10, 5], zoom: 3}); await done;
                    done = moved(); m.easeTo({bearing: 20, duration: 100}); await done;
                    const c = m.getCenter();
                    res[name] = {finite: [c.lng, c.lat, m.getZoom(), m.getBearing(), m.getPitch()].every(Number.isFinite), lng: c.lng,
                        warnings: warnings.filter(w => w.startsWith('[map-jr-gl] E3261 setTransformCameraUpdate')).length};
                } finally { console.warn = warn; m.remove(); el.remove(); }
            }
            return res;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] maplibre-compat: a function of setTransformCameraUpdate that returns NaN or throws leaves a finite camera and gets one warning (#3261)`,
            ['nan', 'center', 'throws'].every(k => bad[k]?.finite && Math.abs(bad[k].lng - 10) < 1e-6 && bad[k].warnings === 1), JSON.stringify(bad));
    }
    // react-map-gl 8 gives every map a function with setTransformCameraUpdate (#210). With the worker renderer the map
    // warns only when the function changes the camera, and goes to the camera that it returns when a movement ends (#1962); on the main thread it draws the camera that the function returns,
    // as MapLibre GL JS does (#1711): no move event, and so no frame, has a latitude past the limit.
    // A worker map that fell back to the main thread (E798, as in WebKit on Linux; NO_WORKER_WEBGL=1) draws the camera the same way (#3807).
    {
        const fell = mode === 'worker' && !(await workerRenders(page));
        const hook = await page.evaluate(async ([renderer, fell]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const warnings = [], warn = console.warn, out = {};
            console.warn = (...a) => warnings.push(String(a[0]));
            try {
                await new Promise(r => m.once('load', r));
                const moved = () => new Promise(r => m.once('moveend', () => setTimeout(r, 50)));
                if (renderer === 'main' || fell) {
                    // A controlled map that limits the latitude to 30 and the zoom to 5.
                    let maxLat = -90;
                    m.on('move', () => { maxLat = Math.max(maxLat, m.getCenter().lat); });
                    m.setTransformCameraUpdate(tr => ({center: {lng: tr.center.lng, lat: Math.min(tr.center.lat, 30)}, zoom: Math.min(tr.zoom, 5)}));
                    let done = moved(); m.easeTo({center: [10, 60], zoom: 7, duration: 300}); await done;
                    out.applied = {lat: m.getCenter().lat, zoom: m.getZoom(), maxLat};
                    m.setTransformCameraUpdate(null);
                    done = moved(); m.jumpTo({center: [0, 50]}); await done;
                    out.cleared = m.getCenter().lat;
                    // A function that always changes the camera runs only when the camera changed, as in MapLibre GL
                    // JS, and so the map still goes idle (#1970).
                    let turns = 0;
                    m.setTransformCameraUpdate(tr => { turns++; return {bearing: tr.bearing + 1}; });
                    const idle = new Promise(r => m.once('idle', () => r(true)));
                    m.jumpTo({center: [5, 5]});
                    out.idle = await Promise.race([idle, new Promise(r => setTimeout(() => r(false), 5000))]);
                    out.turns = turns;
                    // A change of the padding alone calls the function too.
                    const before = turns;
                    done = moved(); m.easeTo({padding: {left: 100}, duration: 100}); await done;
                    out.padded = turns - before;
                    m.setTransformCameraUpdate(null);
                    // A page that sets the function again in each `moveend` listener moves once, as in MapLibre GL JS (#3263).
                    let ends = 0;
                    m.jumpTo({bearing: 0}); await new Promise(r => setTimeout(r, 100));
                    m.on('moveend', () => { ends++; m.setTransformCameraUpdate(tr => ({bearing: tr.bearing + 1})); });
                    m.setTransformCameraUpdate(tr => ({bearing: tr.bearing + 1}));
                    m.jumpTo({center: [6, 6]}); await new Promise(r => setTimeout(r, 1000));
                    out.loop = {ends, bearing: m.getBearing()};
                    m.setTransformCameraUpdate(null);
                } else {
                    // A controlled map whose state is one move behind: the function returns the camera before.
                    let last = null, calls = 0;
                    m.setTransformCameraUpdate(tr => { calls++; const r = last ?? {}; last = {center: tr.center, zoom: tr.zoom}; return r; });
                    let done = moved(); m.jumpTo({center: [10, 5], zoom: 3}); await done;
                    done = moved(); m.jumpTo({center: [20, 5], zoom: 4}); await done;
                    out.lagging = {calls, warnings: warnings.length};
                    // A function that changes the zoom.
                    m.setTransformCameraUpdate(() => ({zoom: 1}));
                    done = moved(); m.jumpTo({zoom: 5}); await done;
                    done = moved(); m.jumpTo({zoom: 6}); await done;
                    out.zoomed = m.getZoom();
                    // A function that limits the latitude: the map goes to the limit when the movement ends (#1962).
                    m.setTransformCameraUpdate(tr => ({center: {lng: tr.center.lng, lat: Math.min(tr.center.lat, 30)}}));
                    done = moved(); m.easeTo({center: [10, 60], duration: 300}); await done;
                    await new Promise(r => setTimeout(r, 300));
                    out.limited = m.getCenter().lat;
                    m.setTransformCameraUpdate(null);
                }
                out.warnings = warnings.filter(w => w.startsWith('[map-jr-gl] E210 setTransformCameraUpdate')).length;
            } finally { console.warn = warn; m.remove(); el.remove(); }
            return out;
        }, [mode, fell]).catch(e => ({error: String(e)}));
        if (mode === 'main' || fell) check(`[${mode}] maplibre-compat: setTransformCameraUpdate draws the camera that its function returns when the camera changed, goes idle, and null removes the function (#1711, #1970, #3807)`,
            Math.abs(hook.applied?.lat - 30) < 1e-6 && hook.applied.zoom === 5 && hook.applied.maxLat <= 30 + 1e-9 && Math.abs(hook.cleared - 50) < 1e-6 && hook.warnings === 0 && hook.idle === true && hook.turns < 10 && hook.padded > 0 && hook.loop.ends === 1 && hook.loop.bearing === 1, JSON.stringify(hook));
        else if (!workerCan) skip('[worker] maplibre-compat: setTransformCameraUpdate warns once when its function changes the camera, not when it returns an earlier camera, and the map goes to the camera that it returns when a movement ends (#1962)', 'this browser cannot render in a worker: the map draws on the main thread');
        else check(`[${mode}] maplibre-compat: setTransformCameraUpdate warns once when its function changes the camera, not when it returns an earlier camera, and the map goes to the camera that it returns when a movement ends (#1962)`,
            hook.lagging?.calls > 0 && hook.lagging.warnings === 0 && hook.warnings === 1 && hook.zoomed === 1 && Math.abs(hook.limited - 30) < 1e-6, JSON.stringify(hook));
    }
    // On the main thread a drag also ends at the camera that the engine drew after the function changed it: the release
    // put the camera of the page where the drag asked, and its `move` and `dragend` had a latitude past the limit of a
    // controlled react-map-gl map (#3154). A function that turns the map on each call (as in the section
    // `setTransformCameraUpdate` of maplibre-behavior.md) runs once for each `move` of the drag, as in MapLibre GL JS, and a point from
    // `unproject` is drawn where `project` says.
    if (mode === 'main') {
        const drag = async (lib, fn) => {
            await page.evaluate(async ({lib, fn}) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.dev.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, canvasContextAttributes: {preserveDrawingBuffer: true},
                    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                await new Promise(r => m.once('load', r));
                const out = {maxLat: -90, calls: 0, moves: 0}, f = fn === 'limit' ? tr => ({center: {lng: tr.center.lng, lat: Math.min(tr.center.lat, 0)}}) : tr => ({bearing: tr.bearing + 1});
                m.setTransformCameraUpdate(tr => { out.calls++; return f(tr); });
                m.on('move', () => { out.moves++; out.maxLat = Math.max(out.maxLat, m.getCenter().lat); });
                m.on('dragend', () => { out.dragend = m.getCenter().lat; out.callsAtEnd = out.calls; out.movesAtEnd = out.moves; });
                window.__drop = {m, el, out, end: new Promise(r => m.once('moveend', () => setTimeout(r, 100)))};
            }, {lib, fn});
            // (A drag downwards moves the map north, past the limit; it pauses before the release, so that no inertia follows.)
            await page.mouse.move(150, 50); await page.mouse.down();
            await page.mouse.move(150, 100, {steps: 4}); await page.mouse.move(150, 150, {steps: 4});
            await page.waitForTimeout(300); await page.mouse.up();
            return page.evaluate(async () => {
                const {m, el, out, end} = window.__drop;
                await Promise.race([end, new Promise(r => setTimeout(r, 3000))]);
                out.lat = m.getCenter().lat; out.bearing = m.getBearing(); out.calls -= out.callsAtEnd;
                // A black circle at the position under (250, 40), away from the center: where is it drawn?
                const p = m.unproject([250, 40]);
                m.setTransformCameraUpdate(null);
                m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [p.lng, p.lat]}});
                m.addLayer({id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 5, 'circle-color': '#000'}});
                await new Promise(r => m.once('idle', r));
                const shown = m.getCanvas(), c = Object.assign(document.createElement('canvas'), {width: shown.width, height: shown.height}), g = c.getContext('2d');
                g.drawImage(shown, 0, 0);
                const d = g.getImageData(0, 0, c.width, c.height).data, k = c.width / 300;
                let sx = 0, sy = 0, n = 0;
                for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4] < 80) { sx += x; sy += y; n++; }
                const at = m.project(p);
                out.drawn = n ? [+(sx / n / k - at.x).toFixed(2), +(sy / n / k - at.y).toFixed(2)] : null;
                m.remove(); el.remove(); delete window.__drop;
                return out;
            }).catch(e => ({error: String(e)}));
        };
        const limit = await drag('ours', 'limit'), turn = await drag('ours', 'turn'), ml = await drag('ml', 'turn');
        const close = r => r.drawn && Math.hypot(...r.drawn) < 1;
        // (Each library runs the function once for each camera that it draws, so the calls of a drag equal the `move` events
        // of the same drag, give or take the one at its start. The count of frames that 8 pointer moves span differs from one
        // drag to the next, and so a count of one library does not match the count of the other; #3810.)
        const oncePerMove = r => r.callsAtEnd > 0 && Math.abs(r.callsAtEnd - r.movesAtEnd) <= 1;
        check('[main] maplibre-compat: a drag ends at the camera that the function of setTransformCameraUpdate returns, no move event has a latitude past its limit, and the function runs once for each `move` of the drag, as in MapLibre GL JS (#3154)',
            limit.maxLat <= 1e-9 && limit.dragend <= 1e-9 && limit.lat <= 1e-9 && close(limit) && close(turn) && oncePerMove(turn) && oncePerMove(ml), JSON.stringify({limit, turn, ml}));
        // A function that adds to the bearing turns the map once for the camera that the drag asked for, and not once for each step
        // of the drag: the bearing was 9 after this drag, and MapLibre GL JS 6.20 gives about 1.9 (the two end the drag differently,
        // and its own runs give 1.5 to 2, so the check allows 1.5 degrees; #3255).
        check('[main] maplibre-compat: a function of setTransformCameraUpdate that adds to the bearing turns the map by that amount once during a drag, as in MapLibre GL JS (#3255)',
            Math.abs(turn.bearing - ml.bearing) <= 1.5 && turn.bearing >= 0.9 && turn.bearing < 3, JSON.stringify({turn: turn.bearing, ml: ml.bearing}));
    }
    // A controlled react-map-gl map keeps its state in the function of setTransformCameraUpdate and sets it from the camera that
    // the function was given last, a little after each `move`. With the main renderer the function set the camera back to the
    // old state, the engine reported no move, and the state stopped after the first move of a drag (#3605).
    if (mode === 'main') {
        const followed = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            let state = {lng: 0, lat: 0}, proposed = null;
            m.setTransformCameraUpdate(tr => { proposed = {lng: tr.center.lng, lat: tr.center.lat}; return {center: state}; });
            m.on('move', () => { const p = proposed; setTimeout(() => { state = p; }, 0); });
            window.__follow = {m, el, state: () => state};
        });
        // (Each step of the drag waits for two frames. WebKit took all of the steps and the release in one frame, so that the
        // last `move` and the `moveend` fired in one task and the state, set a task later, came after the `moveend`: the map
        // stayed at 0, and MapLibre GL JS 6.21 does the same with this page. react-map-gl calls jumpTo then; this page does not; #3918.)
        await page.mouse.move(150, 100); await page.mouse.down();
        for (let x = 137.5; x >= 50; x -= 12.5) {
            await page.mouse.move(x, 100);
            await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        }
        // (The state before the release: without the move of each step it stayed at 0 until the release, and caught up only
        // with the inertia, so that the map still ended at the state; #4209.)
        const during = await page.evaluate(() => window.__follow.state().lng);
        await page.mouse.up();
        await page.waitForTimeout(1500);
        const out = await page.evaluate(during => {
            const {m, el, state} = window.__follow, c = m.getCenter(), s = state();
            const r = {during, map: c.lng, state: s.lng};
            m.remove(); el.remove(); delete window.__follow;
            return r;
        }, during);
        check('[main] maplibre-compat: a controlled map whose state follows the camera of each move ends the drag at its state (#3605)',
            out.during > 1 && out.state > 1 && Math.abs(out.map - out.state) < 1e-6, JSON.stringify(out));
        // A wheel zoom and an ease end at the state too: their last frame drew the old state, and the state that the
        // listener of their last `move` set arrived after that frame (#3892). (The last `move` and the `moveend` of an ease
        // fire in one task, so this state changes in the listener; a state set a task later arrives after the `moveend`.)
        // The ease starts at the camera of the jump that ended the wheel zoom: the reports of the engine at that camera,
        // where the function held it, fired no `move`, and the ease did not move.
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            let state = {center: {lng: 0, lat: 0}, zoom: 2}, proposed = null;
            m.setTransformCameraUpdate(tr => { proposed = {center: {lng: tr.center.lng, lat: tr.center.lat}, zoom: tr.zoom}; return state; });
            m.on('move', () => { state = proposed; });
            window.__follow = {m, el, state: () => state};
        });
        const ended = () => page.evaluate(() => {
            const {m, state} = window.__follow, c = m.getCenter(), s = state();
            return {map: [c.lng, c.lat, m.getZoom()], state: [s.center.lng, s.center.lat, s.zoom]};
        });
        await page.mouse.move(200, 100);
        for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(30); }
        await page.waitForTimeout(1500);
        const wheel = await ended();
        await page.evaluate(() => window.__follow.m.easeTo({center: [20, 10], zoom: 4, duration: 300}));
        await page.waitForTimeout(1500);
        const ease = await ended();
        await page.evaluate(() => { const {m, el} = window.__follow; m.remove(); el.remove(); delete window.__follow; });
        const atState = o => o.state[2] !== 2 && o.map.every((v, i) => Math.abs(v - o.state[i]) < 1e-6);
        check('[main] maplibre-compat: a controlled map whose state follows the camera of each move ends a wheel zoom and an ease at its state (#3892)',
            atState(wheel) && atState(ease) && Math.abs(ease.state[2] - 4) < 1e-6, JSON.stringify({wheel, ease}));
        // A wheel zoom starts each frame from the camera that the wheel asked for, and the function is applied to the result:
        // a function that adds 1 degree to the longitude moves the center 1 degree in all, not once in each frame (#4096).
        const wheelCenter = async lib => {
            await page.evaluate(async lib => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.dev.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                m.setTransformCameraUpdate(tr => ({center: {lng: tr.center.lng + 1, lat: tr.center.lat}}));
                const at = [];
                el.addEventListener('wheel', () => at.push(performance.now()), {capture: true, passive: true});
                window.__wheel4096 = {m, el, at};
            }, lib);
            // (The page sends the events: with a round trip of Playwright for each, they came 350 ms apart on the macOS runner.)
            // Two wheel events that one frame takes together zoom less than two that it takes apart, in both libraries. So
            // each event waits until a frame has taken the one before (#5031): the library holds the first event for 40 ms.
            await page.evaluate(async () => {
                for (let i = 0; i < 5; i++) {
                    window.__wheel4096.m.getCanvas().dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: 250, clientY: 100, deltaY: -100, view: window}));
                    await new Promise(r => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 50));
                }
            });
            await page.waitForFunction(() => { const {m} = window.__wheel4096; return !m.isMoving() && !m.scrollZoom.isActive(); });
            return page.evaluate(() => { const {m, el, at} = window.__wheel4096, r = {lng: m.getCenter().lng, zoom: m.getZoom(), pause: Math.max(...at.slice(1).map((t, i) => t - at[i]))}; m.remove(); el.remove(); delete window.__wheel4096; return r; });
        };
        // A pause of 400 ms between two events ends the gesture, and the next one adds its own degree. A run of a busy
        // machine with such a pause is not one gesture, so it is made again.
        const oneGesture = async lib => { let r; for (let i = 0; i < 10; i++) if ((r = await wheelCenter(lib)).pause < 350) break; return r; };
        const wheelMain = await oneGesture('main'), wheelMl = await oneGesture('ml');
        check('[main] maplibre-compat: a wheel zoom with a function of setTransformCameraUpdate that adds to the center moves the center as MapLibre GL JS does (#4096)',
            wheelMain.pause < 350 && wheelMl.pause < 350 && Math.abs(wheelMain.lng - wheelMl.lng) < 0.01 && Math.abs(wheelMain.zoom - wheelMl.zoom) < 0.01,
            (Math.max(wheelMain.pause, wheelMl.pause) < 350 ? '' : 'the wheel events had a pause of 350 ms or more in each of 10 runs, so they were not one gesture: ') + JSON.stringify({wheelMain, wheelMl}));
        // The function applies once for each gesture, however long the gesture rests or the page is blocked in it: the engine
        // took 300 ms without a frame for the end (#5042). A function that adds 1 degree to the bearing counts the gestures. And it
        // does not apply when it is set, which moved a map at rest and fired a `movestart` and a `moveend` of its own (#5047).
        // The events are dispatched in the page, so that the pauses are those of the page and not of the test.
        const gestures = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.dev.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            // (`still`: a pointer that rested for 300 ms before its release gives no inertia, which in MapLibre GL JS applies the function again.)
            const wait = ms => new Promise(r => setTimeout(r, ms)), still = () => wait(300), frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            const run = async (play, fn = tr => ({bearing: tr.bearing + 1})) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                const m = new mod.Map({container: el, ...(lib === 'main' && {renderer: 'main'}), center: [0, 0], zoom: 3, bearing: 20, bearingSnap: 0, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                const events = [], zooms = [], c = m.getCanvas();
                const point = (type, x, buttons, id = 1, pointerType = 'mouse') => {
                    const o = {bubbles: true, cancelable: true, clientX: x, clientY: 100, buttons, button: 0, pointerId: id, pointerType, isPrimary: id === 1, view: window};
                    c.dispatchEvent(new PointerEvent('pointer' + type, o));
                    if (pointerType === 'mouse') c.dispatchEvent(new MouseEvent('mouse' + type, o));
                };
                // (A multiple of 4.000244140625 is a turn of a mouse wheel at once, with no wait of 40 ms.)
                const wheel = () => { c.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: 200, clientY: 100, deltaY: -100.006103515625})); return performance.now(); };
                const drag = async (from, to, step = 5) => { for (let x = from; from < to ? x <= to : x >= to; x += from < to ? step : -step) { point('move', x, 1); await frames(); } };
                // (A throw has one frame for each move: only the last 160 ms count for the inertia, and with two frames for each
                // move the macOS runner gave none in ten tries, with either library.)
                const throwIt = async () => { point('down', 20, 1); for (let x = 45; x <= 245; x += 25) { point('move', x, 1); await new Promise(requestAnimationFrame); } point('up', 245, 0); await frames(); await frames(); };
                const rest = async () => { for (let since = performance.now(); performance.now() - since < 150;) { await wait(10); if (m.isMoving() || m.scrollZoom.isActive()) since = performance.now(); } await frames(); };
                try {
                    await new Promise(r => m.once('load', r));
                    await rest();
                    for (const type of ['movestart', 'moveend']) m.on(type, () => events.push(type));
                    m.on('move', () => zooms.push(m.getZoom()));
                    if (fn) m.setTransformCameraUpdate(fn);
                    const met = await play({m, point, wheel, drag, throwIt, rest});
                    await rest();
                    return {turns: Math.round(m.getBearing() * 1e6) / 1e6 - 20, events: events.join(), back: Math.max(0, ...zooms.slice(1).map((z, i) => zooms[i] - z)), met: met !== false};
                } finally { m.remove(); el.remove(); }
            };
            // (A gesture whose own condition a busy machine did not meet, such as the length of a pause, is made again.)
            const met = async (...a) => { let r; for (let i = 0; i < 10; i++) if ((r = await run(...a)).met) break; return r; };
            const five = async ({wheel}) => { let last = wheel(), most = 0; for (let i = 0; i < 4; i++) { await wait(90); const now = wheel(); most = Math.max(most, now - last); last = now; } return most < 180; };
            const out = {
                set: await run(() => wait(400)),
                dragRests: await run(async ({point, drag}) => { point('down', 100, 1); await drag(105, 125); await wait(500); await drag(130, 150); await still(); point('up', 150, 0); }),
                twoDrags: await run(async ({m, point, drag}) => { for (let i = 0; i < 2; i++) { const end = new Promise(r => m.once('moveend', r)); point('down', 100, 1); await drag(105, 125); await still(); point('up', 125, 0); await end; } }),
                jumpInDrag: await run(async ({m, point, drag}) => { point('down', 100, 1); await drag(105, 125); m.jumpTo({center: [20, 0]}); await frames(); await drag(130, 150); await still(); point('up', 150, 0); }),
                wheelPause: await met(async ({wheel}) => { const at = wheel(); await wait(350); const pause = wheel() - at; return pause < 385; }),
                // (A throw needs a release right after the last move: a run whose center stayed where the drag ended is made again.)
                thrown: await met(async ({m, throwIt, rest}) => { let at; m.once('dragend', () => { at = m.getCenter().lng; }); await throwIt(); await rest(); return Math.abs(m.getCenter().lng - at) > 0.05; }),
                wheelBlocked: await run(async ({m, wheel}) => { const moved = new Promise(r => m.once('move', r)); wheel(); await moved; for (const at = performance.now(); performance.now() - at < 400;); wheel(); }),
                wheelFive: await met(five),
                wheelFivePlain: await met(five, null),
                wheelZoomed: await met(five, tr => ({zoom: tr.zoom + 0.5}))
            };
            // (MapLibre GL JS reads touch events, which a page cannot make in each browser, and the inertia of its drag has another length.)
            if (lib === 'main') {
                out.pinchRests = await run(async ({point}) => {
                    const both = async d => { point('move', 120 - d, 1, 1, 'touch'); point('move', 180 + d, 1, 2, 'touch'); await frames(); };
                    point('down', 120, 1, 1, 'touch'); point('down', 180, 1, 2, 'touch');
                    for (let d = 5; d <= 25; d += 5) await both(d);
                    await wait(500);
                    for (let d = 30; d <= 40; d += 5) await both(d);
                    await still();
                    point('up', 80, 0, 1, 'touch'); point('up', 220, 0, 2, 'touch');
                });
                // A press during the inertia whose drag begins before the next frame.
                out.dragInInertia = await met(async ({m, point, throwIt}) => {
                    await throwIt();
                    const gliding = m.isMoving();
                    point('down', 100, 1); point('move', 105, 1); point('move', 110, 1);
                    await frames(); await still(); point('up', 110, 0);
                    return gliding;
                });
            }
            return out;
        }, lib).catch(e => ({error: String(e)}));
        const ownGestures = await gestures('main'), mlGestures = await gestures('ml');
        const turnsAre = (r, want) => Object.entries(want).every(([k, n]) => r[k]?.met && r[k].turns === n);
        const each = {set: 0, dragRests: 1, twoDrags: 2, jumpInDrag: 2, wheelPause: 1, thrown: 2, wheelBlocked: 1, wheelFive: 1, wheelFivePlain: 0};
        check('[main] maplibre-compat: a function of setTransformCameraUpdate applies once for each gesture, also after a rest or a blocked page, as in MapLibre GL JS (#5042), and once more for the inertia of a drag (#5065)',
            turnsAre(ownGestures, {...each, pinchRests: 1, dragInInertia: 3}) && turnsAre(mlGestures, each), JSON.stringify({ownGestures, mlGestures}));
        check('[main] maplibre-compat: a wheel zoom fires one movestart and one moveend, with and without a function of setTransformCameraUpdate, and setting the function fires none, as in MapLibre GL JS (#5047)',
            [ownGestures, mlGestures].every(r => r.set?.events === '' && r.wheelFive?.events === 'movestart,moveend' && r.wheelFivePlain?.events === 'movestart,moveend'), JSON.stringify([ownGestures, mlGestures].map(r => [r.set, r.wheelFive, r.wheelFivePlain])));
        // (A mouse wheel eases its zoom over 200 ms, and the zoom ends 200 ms later: an event after a pause of 350 ms goes on with it.)
        const paused = Object.fromEntries(await Promise.all(['main', 'worker'].map(async r => [r, await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${renderer === 'main' ? 0 : 300}px;top:0;width:300px;height:200px;z-index:1000`}));
            const m = new Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            let events = [];
            for (const type of ['movestart', 'zoomstart', 'zoomend', 'moveend', 'idle']) m.on(type, () => events.push(type));
            const wait = ms => new Promise(r => setTimeout(r, ms)), wheel = () => { m.getCanvas().dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: m.getContainer().offsetLeft + 200, clientY: 100, deltaY: -100.006103515625})); return performance.now(); };
            // (A pause that a busy machine made longer is made again. The last wheel turns at the largest zoom, which the first one reaches.)
            for (const limit of [false, true]) for (let i = 0, pause = Infinity; i < 10 && pause > 350; i++) {
                m.setMaxZoom(limit ? 3.1 : 22); m.jumpTo({zoom: 3}); await wait(1200);
                events = [];
                const at = wheel(); await wait(300); pause = wheel() - at;
                for (let i = 0; i < 100 && !events.includes('idle'); i++) await wait(50);
                await wait(300);
                out[+limit] = events.join();
            }
            m.remove(); el.remove();
            return out;
        }, r)])));
        check('maplibre-compat: a wheel zoom with a pause of 300 ms fires one movestart and one moveend, and then idle, on both renderers, as in MapLibre GL JS (#5064)',
            ownGestures.wheelPause?.events === 'movestart,moveend' && mlGestures.wheelPause?.events === 'movestart,moveend' && Object.values(paused).every(r => r.every(e => e === 'movestart,zoomstart,zoomend,moveend,idle')), JSON.stringify({paused, own: ownGestures.wheelPause, ml: mlGestures.wheelPause}));
        // (Each event started its ease at the zoom that the function had changed: the map jumped by 0.5 and went back.)
        check('[main] maplibre-compat: a wheel zoom in with a function of setTransformCameraUpdate that adds to the zoom never zooms out, as in MapLibre GL JS (#5042)',
            [ownGestures, mlGestures].every(r => r.wheelZoomed?.met && r.wheelZoomed.back < 1e-6), JSON.stringify([ownGestures.wheelZoomed, mlGestures.wheelZoomed]));
    }
    // With the worker renderer, a function that turns the map on each call turns it once at the end of a jump and once at
    // the end of a drag: the jump to its camera fired a `moveend` that called it again, without end, and the page hung
    // (#3253). As in MapLibre GL JS, a jump to the same camera and a change of the padding or the roll turn it once
    // more, and a function that reads a limit from the page sees a new limit at a jump to the same camera. The check has
    // a page of its own, which it stops waiting for when the page does not answer.
    if (mode === 'worker') {
        const errs = [], pg = await openDemo('worker', errs);
        const answer = (f, arg) => Promise.race([pg.evaluate(f, arg), new Promise(r => setTimeout(() => r({error: 'the page did not answer in 10 s'}), 10000))]);
        let out;
        try {
            out = await answer(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
                const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                await new Promise(r => m.once('load', r));
                const warn = console.warn, out = {calls: 0};
                console.warn = () => {};
                m.setTransformCameraUpdate(tr => { out.calls++; return {bearing: tr.bearing + 1}; });
                const t0 = performance.now();
                m.jumpTo({center: [1, 1]});
                await new Promise(r => setTimeout(r, 0));
                Object.assign(out, {renderer: m.renderer, answered: performance.now() - t0});
                await new Promise(r => setTimeout(r, 300));
                out.jumped = m.getBearing(); out.jumpCalls = out.calls;
                window.__turn = {m, warn, out, end: new Promise(r => m.once('dragend', () => setTimeout(r, 500)))};
                return out;
            });
            if (!out.error) {
                await pg.mouse.move(150, 50); await pg.mouse.down();
                await pg.mouse.move(150, 100, {steps: 4}); await pg.mouse.move(150, 150, {steps: 4});
                await pg.waitForTimeout(300); await pg.mouse.up();
                out = await answer(async () => {
                    const {m, warn, out, end} = window.__turn, wait = () => new Promise(r => setTimeout(r, 300));
                    await Promise.race([end, new Promise(r => setTimeout(r, 3000))]);
                    const t0 = performance.now();
                    await new Promise(r => setTimeout(r, 0));
                    out.answeredAfterDrag = performance.now() - t0; out.dragged = m.getBearing(); out.lat = m.getCenter().lat;
                    m.jumpTo({center: m.getCenter(), bearing: m.getBearing()}); await wait(); out.same = m.getBearing();
                    m.setPadding({left: 100, top: 0, right: 0, bottom: 0}); await wait(); out.padded = m.getBearing();
                    m.setRoll(10); await wait(); out.rolled = m.getBearing();
                    // A limit of the latitude that the page changes, as react-map-gl reads its props.
                    let maxLat = 10;
                    m.setTransformCameraUpdate(tr => ({center: {lng: tr.center.lng, lat: Math.min(tr.center.lat, maxLat)}}));
                    m.jumpTo({center: [1, 5]}); await wait(); out.limited = [m.getCenter().lat];
                    maxLat = 0; m.jumpTo({center: m.getCenter()}); await wait(); out.limited.push(m.getCenter().lat);
                    console.warn = warn; m.remove();
                    return out;
                });
            }
            // A page that sets the function again during the jump to its camera: in the function, in a `move` listener
            // or in a `moveend` listener, as a watcher of a framework can. MapLibre GL JS ends at bearing 1 with 1 call.
            // The page stops setting it after 50 calls, so that the check ends without the fix too. Then `null` during
            // that jump, and a new function afterwards that turns the map at the next jump.
            if (!out.error) Object.assign(out, await answer(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), warn = console.warn, again = {};
                console.warn = () => {};
                for (const where of ['body', 'move', 'moveend', 'null']) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                    const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                    await new Promise(r => m.once('load', r));
                    let calls = 0;
                    const set = () => { if (calls < 50) m.setTransformCameraUpdate(f); };
                    const f = tr => { calls++; if (where === 'body') set(); return {bearing: tr.bearing + 1}; };
                    m.setTransformCameraUpdate(f);
                    if (where === 'move' || where === 'moveend') m.on(where, set);
                    if (where === 'null') m.on('move', function clear() { if (m.getBearing() !== 0) m.off('move', clear).setTransformCameraUpdate(null); });
                    m.jumpTo({center: [1, 1]});
                    await new Promise(r => setTimeout(r, 300));
                    again[where] = [m.getBearing(), calls];
                    if (where === 'null') {
                        m.setTransformCameraUpdate(tr => ({bearing: tr.bearing + 1}));
                        m.jumpTo({center: [2, 2]});
                        await new Promise(r => setTimeout(r, 300));
                        again[where].push(m.getBearing());
                    }
                    m.remove(); el.remove();
                }
                console.warn = warn;
                return {again};
            }));
        } catch (e) { out = {error: String(e)}; }
        await Promise.race([pg.close(), new Promise(r => setTimeout(r, 5000))]);
        out.errors = errs.slice(0, 3);
        const near = (a, b) => Math.abs(a - b) < 1e-9;
        if (out.renderer && out.renderer !== 'worker') skip('[worker] maplibre-compat: a function of setTransformCameraUpdate that turns the map on each call turns it once at the end of each movement, also of a movement to the same camera, and the page answers (#3253)', 'the map draws on the main thread');
        else check('[worker] maplibre-compat: a function of setTransformCameraUpdate that turns the map on each call turns it once at the end of each movement, also of a movement to the same camera, and the page answers (#3253)',
            out.answered < 1000 && out.answeredAfterDrag < 1000 && out.jumpCalls <= 2 && near(out.jumped, 1) && near(out.dragged, 2) && out.lat > 1 && near(out.same, 3) && near(out.padded, 4) && near(out.rolled, 5) &&
            near(out.limited?.[0], 5) && near(out.limited[1], 0) && errs.length === 0, JSON.stringify(out));
        const again = out.again ?? {};
        if (!out.renderer || out.renderer === 'worker') check('[worker] maplibre-compat: a page that sets the function of setTransformCameraUpdate again during the jump to its camera (in the function, at move, at moveend) gets one turn, and a new function after null turns the map at the next jump (#3253)',
            ['body', 'move', 'moveend'].every(k => near(again[k]?.[0], 1) && again[k][1] <= 3) && near(again.null?.[0], 1) && near(again.null[2], 2), JSON.stringify(again));
    }
    // A `moveend` listener that jumps three more times, with a function that turns the map on each call: MapLibre GL
    // JS 6.20 applies the function inside each jump and fires 4 `moveend` events, and ends at bearing 4. With the worker
    // renderer the map applied it at each `moveend` with a jump of its own, and fired 11 events (#3266).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const warn = console.warn;
            console.warn = () => {};
            try {
                await new Promise(res => m.once('load', res));
                let ends = 0, jumps = 0;
                m.setTransformCameraUpdate(tr => ({bearing: tr.bearing + 1}));
                m.on('moveend', () => { ends++; if (jumps < 3) { jumps++; m.jumpTo({center: [jumps, jumps]}); } });
                m.jumpTo({center: [0.5, 0.5]});
                await new Promise(res => setTimeout(res, 1000));
                return {renderer: m.renderer, ends, bearing: m.getBearing(), lng: m.getCenter().lng};
            } finally { console.warn = warn; m.remove(); el.remove(); }
        }, mode).catch(e => ({error: String(e)}));
        // (With the main renderer the engine applies the function once in the frame after the four jumps, so the
        // bearing is 1 there; only the count of the events is checked.)
        check(`[${mode}] maplibre-compat: jumps from a moveend listener with a function of setTransformCameraUpdate fire one moveend each, as in MapLibre GL JS (#3266)`,
            r.ends === 4 && r.lng === 3 && (r.renderer !== 'worker' || r.bearing === 4), JSON.stringify(r));
    }
}
