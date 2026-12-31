// The checks of the compat Map: options with no effect, on and off, easeTo and flyTo, Marker, setStyle, addControl,
// toBlob, the images of the style, the textures of color ramps. test/interact.mjs runs them in each renderer, on the
// page of the demo (see docs/development.md).
import {browser, check, skip, origin} from './setup.mjs';
import {noWorkerRender, noWorkerWebGLOn, browserName} from '../launch.mjs';
import {solidPNG} from '../png.mjs';

export default async function compatApi({page, mode, errors, canWorker, workerCan}) {
    // Before the map has loaded, `map.renderer` of the compat entry is `undefined`, as `state.renderer` of the main API is (#1222).
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const before = m.renderer;
            await new Promise(res => { m.on('load', res); setTimeout(res, 15000); });
            const out = {before: before === undefined ? 'undefined' : before, after: m.renderer};
            m.remove(); el.remove();
            return out;
        });
        check('maplibre-compat: map.renderer is undefined before the map has loaded and \'worker\' or \'main\' after (#1222)',
            r.before === 'undefined' && (r.after === 'worker' || r.after === 'main'), JSON.stringify(r));
    }
    // #5229: setSky and setStyle with `diff` draw each value of the sky that was given until another replaces it, and getSky
    // returns the object of the last call, as in MapLibre GL JS. The `sky` of the main API, also with `plugins`, replaces it.
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js'), ml = await import('/ml/maplibre-gl.mjs');
            const sky = {'sky-color': '#0000ff', 'horizon-color': '#00ff00', 'sky-horizon-blend': 0.5};
            const style = given => ({version: 8, sources: {}, transition: {duration: 0}, ...(given && {sky: given}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff0000'}}]});
            const element = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const view = {center: [0, 0], zoom: 3, pitch: 80, maxPitch: 85, attributionControl: false};
            // Three pixels of the sky, over black.
            const pixels = async blob => {
                const img = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}), x = c.getContext('2d');
                x.fillStyle = '#000'; x.fillRect(0, 0, img.width, img.height); x.drawImage(img, 0, 0);
                return [1, 20, 35].map(y => [...x.getImageData(img.width / 2, y * img.height / 150, 1, 1).data].slice(0, 3).join(',')).join(' ');
            };
            // (Linux WebKit is off by a level between the two libraries.)
            const same = (a, b) => { const [p, q] = [a, b].map(s => s.split(/[ ,]/).map(Number)); return p.every((v, i) => Math.abs(v - q[i]) <= 3); };
            const maps = [];
            for (const [lib, extra] of [[ml, {canvasContextAttributes: {preserveDrawingBuffer: true}}], [compat, {renderer}]]) {
                const el = element(), map = new lib.Map({container: el, style: style(sky), ...view, ...extra});
                // (MapLibre GL JS reports the value of undefined as an error, and so does the library.)
                map.on('error', () => {});
                await new Promise(res => { map.on('load', res); setTimeout(res, 15000); });
                maps.push({map, el, draw: async () => pixels(map.toBlob && lib === compat ? await map.toBlob() : await new Promise(res => { map.once('render', () => map.getCanvas().toBlob(res)); map.triggerRepaint(); }))});
            }
            const steps = {
                'one property': m => m.setSky({'sky-color': '#ff00ff'}),
                'a second call': m => m.setSky({'horizon-color': '#ffff00'}),
                'a value of undefined': m => m.setSky({'horizon-color': undefined}),
                'setStyle': m => m.setStyle(style({'sky-color': '#00ffff'})),
                'setStyle(getStyle())': m => m.setStyle(m.getStyle()),
                'no sky': m => m.setSky(),
                'one property after no sky': m => m.setSky({'horizon-color': '#ffffff'}),
            };
            const out = [];
            for (const [name, step] of Object.entries(steps)) {
                const got = [];
                for (const {map} of maps) await step(map);
                // (The library under test is read until it shows what MapLibre GL JS shows, for 10 s at most.)
                await new Promise(res => setTimeout(res, 300));
                const want = await maps[0].draw();
                let have;
                for (const end = Date.now() + 10000; !same(have = await maps[1].draw(), want) && Date.now() < end;) await new Promise(res => setTimeout(res, 100));
                for (const {map} of maps) got.push(JSON.stringify([map.getSky() ?? null, map.getStyle().sky ?? null]));
                if (!same(have, want) || got[0] !== got[1]) out.push({name, want, have, ml: got[0], compat: got[1]});
            }
            for (const {map, el} of maps) { map.remove(); el.remove(); }
            const el = element(), states = [];
            const description = given => ({style: style(), sky: given, center: [0, 0], zoom: 3, renderer, plugins: [compat.plugin(() => {})]});
            const made = main.createMap(el, description(sky)), loaded = () => new Promise(res => { made.state.subscribe(s => s.loaded, l => l && res()); setTimeout(res, 15000); });
            await loaded();
            made.update(description({'sky-color': '#ff00ff'}));
            states.push(made.getResolvedDescription().style.sky);
            made.update({...description({'sky-color': '#00ffff'}), style: {...style(sky), sources: {marker: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}}});
            // (The new style has come when its source is there.)
            for (const end = Date.now() + 10000; made.getResolvedDescription().style.sources.marker === undefined && Date.now() < end;) await new Promise(res => setTimeout(res, 50));
            states.push(made.getResolvedDescription().style.sky);
            made.destroy(); el.remove();
            return {out, states: JSON.stringify(states)};
        }, mode);
        check(`${mode}: maplibre-compat setSky and setStyle keep drawing the properties of the sky that they leave out, and getSky returns the last object, as MapLibre GL JS does (#5229)`,
            r.out.length === 0, JSON.stringify(r.out));
        check(`${mode}: the sky of the main API with plugins replaces the whole sky (#5229)`, r.states === JSON.stringify([{'sky-color': '#ff00ff'}, {'sky-color': '#00ffff'}]), r.states);
    }
    // #5466: the sources and the layers of a style object are there when setStyle returns, as in MapLibre GL JS with `diff`.
    {
        const run = renderer => page.evaluate(async renderer => {
            const isML = renderer === 'ml', mod = await import(isML ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (isML) mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const src = () => ({type: 'geojson', data: {type: 'FeatureCollection', features: []}}), style = (...ids) => ({version: 8, sources: Object.fromEntries(ids.map(id => [id, src()])), layers: [{id: 'l-' + ids[0], type: 'circle', source: ids[0]}]});
            const map = new mod.Map({container: el, style: style('a', 'old'), attributionControl: false, ...isML ? {} : {renderer}}), out = [];
            map.on('error', e => out.push(e.error.message));
            await new Promise(r => map.once('load', r));
            const state = () => { const s = map.getStyle(); return Object.keys(s.sources).sort().join() + ' ' + s.layers.map(l => l.id).join(); };
            const attempt = fn => { try { fn(); } catch (e) { out.push('threw ' + e.message); } };
            map.setStyle(style('b', 'new'));
            attempt(() => map.addSource('old', src()));
            attempt(() => map.removeSource('new'));
            attempt(() => map.addLayer({id: 'mine', type: 'line', source: 'old'}));
            out.push(state());
            await new Promise(r => setTimeout(r, 500));
            out.push(state());
            // (Two styles in one task: the last one wins.)
            map.setStyle(style('c')); map.setStyle(style('d'));
            out.push(state());
            await new Promise(r => setTimeout(r, 500));
            out.push(state());
            map.remove(); el.remove();
            return out.join('|');
        }, renderer);
        const [ml, ours] = await Promise.all([run('ml'), run(mode)]);
        check(`${mode}: maplibre-compat setStyle with an object replaces the sources and the layers at once, as MapLibre GL JS does (#5466)`,
            ml === 'b,old l-b,mine|b,old l-b,mine|d l-d|d l-d' && ours === ml, JSON.stringify({ml, ours}));
    }
    // #5239: a setSky call with a wrong value or an unknown property fires `error` and changes nothing, as in MapLibre GL JS. (The development build: the production build has no such check, #2861.)
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), ml = await import('/ml/maplibre-gl.mjs');
            const sky = {'sky-color': '#0000ff', 'horizon-color': '#00ff00'};
            const wrong = [{'sky-color': 'nope'}, {'sky-color': 'currentcolor'}, {'fog-color': 'hwb(0 0% 0%)'}, {'sky-color': 5}, {'sky-color': [1, 2, 3]}, {'fog-ground-blend': 2}, {'atmosphere-blend': '1'}, {'sky-color': '#ff0000', 'sky-colour': '#ff0000'}, {'sky-color-transition': 5}, 'blue', [1], false,
                // #5421: an operator that does not exist, a transition that is none, and an expression that reads a feature.
                {'fog-ground-blend': ['nope']}, {'sky-color': ['case', true, ['nope'], 'red']}, {'sky-color-transition': {duration: -1}}, {'sky-color-transition': {foo: 1}}, {'sky-color': ['get', 'x']}, {'fog-ground-blend': ['+', 0.1, ['id']]}, {'fog-ground-blend': {type: 'identity', property: 'x'}},
                // #5321: the zoom outside a `step` or an `interpolate` at the top, and a literal of another type.
                {'fog-ground-blend': ['zoom']}, {'fog-ground-blend': ['*', ['zoom'], 0.1]}, {'fog-ground-blend': ['+', 0.1, ['step', ['zoom'], 0, 5, 1]]}, {'fog-ground-blend': ['interpolate', ['linear'], ['*', ['zoom'], 1], 0, 0, 10, 1]}, {'fog-ground-blend': ['let', 'a', ['zoom'], ['var', 'a']]}, {'fog-ground-blend': ['literal', ['x']]}, {'sky-color': ['literal', ['red']]}, {'sky-color': ['case', ['>', ['zoom'], 3], 'red', 'blue']},
                // #5480: a `coalesce` around the zoom with an argument of another type than the property.
                ...[['red'], [['literal', 'red']], [['concat', 'r', 'ed']], [['global-state', 'x']], [['coalesce', ['rgb', 1, 2, 3], 'red']]].map(a => ({'sky-color': ['coalesce', ['step', ['zoom'], 'red', 5, 'blue'], ...a]})),
                {'fog-ground-blend': ['coalesce', ['step', ['zoom'], 0, 5, 1], ['global-state', 'x']]}, {'fog-ground-blend': ['coalesce', ['step', ['zoom'], 0, 5, 1], 'a']}];
            const right = [{'sky-color-transition': {duration: 0}}, {'fog-color': 'RebeccaPurple'}, {'fog-color': 'rgb(1 2 3 / 50%)'}, {'fog-color': 'hsl(10,20%,30%)'}, {'fog-color': '#abcd'}, {'sky-color': ['interpolate', ['linear'], ['zoom'], 0, 'red', 10, 'black']}, {'horizon-color': {stops: [[0, '#ff0'], [10, '#000']]}}, {'fog-ground-blend': 1}, {'sky-color': ['match', 'nope', ['nope', 'x'], 'red', 'blue']}, {'fog-ground-blend': ['number', ['get', 'x', ['literal', {x: 0.5}]]]}, {'fog-ground-blend': ['let', 'a', 0.5, ['step', ['zoom'], 0, 5, ['var', 'a']]]}, {'fog-ground-blend': ['coalesce', ['step', ['zoom'], 0, 5, 1], 0.5]}, {'fog-ground-blend': ['literal', 0.5]}, {'fog-ground-blend': ['match', 'zoom', ['zoom', 'x'], 0.5, 0.2]},
                {'sky-color': ['coalesce', ['step', ['zoom'], 'red', 5, 'blue'], ['rgb', 1, 2, 3]]}, {'sky-color': ['coalesce', ['step', ['zoom'], 'red', 5, 'blue'], ['case', true, 'red', 'blue']]}, {'sky-color': ['coalesce', 'red', 'blue']}]; // (#5480)
            const got = [];
            for (const [lib, extra] of [[ml, {}], [compat, {renderer}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const map = new lib.Map({container: el, style: {version: 8, sources: {}, sky, layers: []}, attributionControl: false, ...extra});
                let errors = 0;
                map.on('error', () => errors++);
                await new Promise(res => { map.on('load', res); setTimeout(res, 15000); });
                const out = [];
                for (const value of [...wrong, ...right]) {
                    errors = 0;
                    // (MapLibre GL JS throws the error of an expression that reads a feature.)
                    try { map.setSky(value); } catch { errors++; }
                    out.push(JSON.stringify([value, !!errors, map.getSky(), map.getStyle().sky]));
                }
                got.push(out);
                map.remove(); el.remove();
            }
            return got[0].flatMap((want, i) => want === got[1][i] ? [] : [{ml: want, compat: got[1][i]}]);
        }, mode);
        check(`${mode}: maplibre-compat setSky refuses a wrong value or an unknown property with an error and changes nothing, as MapLibre GL JS does (#5239)`, r.length === 0, JSON.stringify(r));
    }
    // #5240: the light keeps each value that a call or a new style with `diff` gave until another replaces it, also after a
    // style with no light, and a setLight call with a property without a value changes nothing, as in MapLibre GL JS.
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js'), ml = await import('/ml/maplibre-gl.mjs');
            const light = {anchor: 'map', color: '#ff0000', intensity: 0.8, position: [1.5, 90, 40]};
            const sources = {s: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}}};
            const style = (given, name) => ({version: 8, name, sources, transition: {duration: 0}, ...(given && {light: given}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#808080', 'fill-extrusion-height': 800000, 'fill-extrusion-vertical-gradient': false}}]});
            const element = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            // The roof and a wall of the building.
            const pixels = async blob => {
                const img = await createImageBitmap(blob), x = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d');
                x.drawImage(img, 0, 0);
                return [60, 100].map(y => [...x.getImageData(img.width / 2, y * img.height / 200, 1, 1).data].slice(0, 3).join(',')).join(' ');
            };
            const same = (a, b) => { const [p, q] = [a, b].map(s => s.split(/[ ,]/).map(Number)); return p.every((v, i) => Math.abs(v - q[i]) <= 3); };
            const maps = [];
            for (const [lib, extra] of [[ml, {canvasContextAttributes: {preserveDrawingBuffer: true}}], [compat, {renderer}]]) {
                const el = element(), map = new lib.Map({container: el, style: style(light), center: [0, 0], zoom: 2, pitch: 70, maxPitch: 85, attributionControl: false, fadeDuration: 0, ...extra});
                map.on('error', () => {});
                await new Promise(res => { map.once('idle', res); setTimeout(res, 15000); });
                // (MapLibre GL JS fires the error of a refused light on its Light, which has no parent: with no listener it goes to the console.)
                if (lib === ml) map.style.light.on('error', () => {});
                maps.push({map, el, draw: async () => pixels(lib === compat ? await map.toBlob() : await new Promise(res => { map.once('render', () => map.getCanvas().toBlob(res)); map.triggerRepaint(); }))});
            }
            const steps = {
                'a color of undefined': m => m.setLight({color: undefined, intensity: 0.2}),
                'a color of null': m => m.setLight({color: null}),
                'setStyle with no light': m => m.setStyle(style()),
                'setStyle(getStyle())': m => m.setStyle(m.getStyle()),
                'setStyle with a color': m => m.setStyle(style({color: '#0000ff'})),
                'a second style with no light': m => m.setStyle(style(undefined, 'b')),
                'setLight': m => m.setLight({intensity: 0.4}),
                'setStyle with transformStyle': m => m.setStyle(style(), {transformStyle: (previous, next) => ({...next, light: previous.light})}),
                'setStyle without diff': m => m.setStyle(style(), {diff: false}),
            };
            const out = [];
            for (const [name, step] of Object.entries(steps)) {
                for (const {map} of maps) await step(map);
                await new Promise(res => setTimeout(res, 300));
                const want = await maps[0].draw();
                let have;
                for (const end = Date.now() + 10000; !same(have = await maps[1].draw(), want) && Date.now() < end;) await new Promise(res => setTimeout(res, 100));
                const got = maps.map(({map}) => JSON.stringify([map.getLight(), map.getStyle().light ?? null]));
                if (!same(have, want) || got[0] !== got[1]) out.push({name, want, have, ml: got[0], compat: got[1]});
            }
            for (const {map, el} of maps) { map.remove(); el.remove(); }
            // The field `light` of the main API replaces the whole light.
            const el = element(), description = given => ({style: style(), light: given, center: [0, 0], zoom: 2, renderer, plugins: [compat.plugin(() => {})]});
            const made = main.createMap(el, description(light));
            await new Promise(res => { made.state.subscribe(s => s.loaded, l => l && res()); setTimeout(res, 15000); });
            made.update({...description({color: '#0000ff'}), style: {...style(light), sources: {...sources, marker: sources.s}}});
            for (const end = Date.now() + 10000; made.getResolvedDescription().style.sources.marker === undefined && Date.now() < end;) await new Promise(res => setTimeout(res, 50));
            const replaced = JSON.stringify(made.getResolvedDescription().style.light);
            made.destroy(); el.remove();
            return {out, replaced};
        }, mode);
        check(`${mode}: maplibre-compat setStyle and setLight keep the values of the light that MapLibre GL JS keeps, in getLight and in the picture of a building (#5240)`,
            r.out.length === 0, JSON.stringify(r.out));
        check(`${mode}: the light of the main API with plugins replaces the whole light (#5240)`, r.replaced === JSON.stringify({color: '#0000ff'}), r.replaced);
    }
    // #5304: a setLight call with a wrong value or an unknown property fires `error` and changes nothing, as in MapLibre GL JS. (The development build: the production build has no such check, #2861.)
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), ml = await import('/ml/maplibre-gl.mjs');
            const light = {anchor: 'map', color: '#ff0000', intensity: 0.8, position: [1.5, 90, 40]};
            const sources = {s: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}}};
            const style = {version: 8, sources, light, transition: {duration: 0}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#808080', 'fill-extrusion-height': 800000, 'fill-extrusion-vertical-gradient': false}}]};
            // Calls that are refused, or that change nothing.
            const wrong = [{anchor: 'screen'}, {position: [1, 2]}, {position: [1, 2, 3, 4]}, {position: ['1', '2', '3']}, {position: [NaN, 2, 3]}, {position: 'up'}, {position: ['literal', [1, 2]]},
                {color: 'nope'}, {color: 'currentcolor'}, {color: 5}, {intensity: 5}, {intensity: -0.1}, {intensity: '0.5'}, {intensity: NaN}, {intensity: []}, {intensity: {}}, {intensity: {stops: [[0, 5]]}}, {intensity: {property: 'x', stops: [[0, 0.5]]}},
                {'ambient-color': 'nope'}, {'ambient-intensity': 2}, {'shadow-intensity': 2}, {'color-transition': 5}, {'color-transition': {duration: -1}}, {'color-transition': {foo: 1}}, {'anchor-transition': {duration: 0}},
                {intensity: ['nope']}, {color: ['case', true, ['nope'], 'red']}, {color: ['get', 'x']}, {intensity: ['+', 0.1, ['id']]}, {anchor: ['get', 'x']}, {position: ['get', 'x']}, // (#5421)
                {intensity: ['zoom']}, {intensity: ['literal', ['x']]}, {color: ['literal', ['red']]}, {position: ['zoom']}, // (#5321)
                {color: ['coalesce', ['step', ['zoom'], 'red', 5, 'blue'], 'red']}, {intensity: ['coalesce', ['step', ['zoom'], 0, 5, 1], ['global-state', 'x']]}, {anchor: ['coalesce', ['step', ['zoom'], 'map', 5, 'viewport'], ['global-state', 'x']]}, // (#5480)
                {colour: 'red'}, {intensity: 0.2, colour: 'red'}, {intensity: 0.2, color: undefined}, {anchor: 'map', colour: undefined}, 'blue', [1],
                {colour: undefined}, {'ambient-color': undefined}, {'color-transition': undefined}, {anchor: 'map', intensity: 0.8}, {}, '', 5, null, undefined];
            const right = [{anchor: 'viewport'}, {position: [1.5, 200, 60]}, {color: 'RebeccaPurple'}, {color: ['rgb', 0, 0, 255]}, {intensity: ['interpolate', ['linear'], ['zoom'], 0, 0.2, 9, 0.4]},
                {position: ['literal', [1.5, 90, 40]]}, {intensity: {stops: [[0, 0.3]]}}, {'ambient-color': 'white', 'ambient-intensity': 0.2}, {'shadow-intensity': 0.3},
                {'color-transition': {duration: 0, delay: undefined}}, {intensity: ['coalesce', ['step', ['zoom'], 0.3, 5, 1], 0.5]}, {color: ['coalesce', ['step', ['zoom'], 'red', 5, 'blue'], ['rgb', 1, 2, 3]]}]; // (the last two: #5480)
            // The roof and a wall of the building.
            const pixels = async blob => {
                const img = await createImageBitmap(blob), x = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d');
                x.drawImage(img, 0, 0);
                return [60, 100].map(y => [...x.getImageData(img.width / 2, y * img.height / 200, 1, 1).data].slice(0, 3).join(',')).join(' ');
            };
            const same = (a, b) => { const [p, q] = [a, b].map(s => s.split(/[ ,]/).map(Number)); return p.every((v, i) => Math.abs(v - q[i]) <= 3); };
            const maps = [];
            for (const [lib, extra] of [[ml, {canvasContextAttributes: {preserveDrawingBuffer: true}}], [compat, {renderer}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
                const map = new lib.Map({container: el, style, center: [0, 0], zoom: 2, pitch: 70, maxPitch: 85, attributionControl: false, fadeDuration: 0, ...extra});
                const m = {map, el, errors: 0, draw: async () => pixels(lib === compat ? await map.toBlob() : await new Promise(res => { map.once('render', () => map.getCanvas().toBlob(res)); map.triggerRepaint(); }))};
                map.on('error', () => m.errors++);
                await new Promise(res => { map.once('idle', res); setTimeout(res, 15000); });
                // (MapLibre GL JS fires the error of a refused light on its Light, which has no parent.)
                if (lib === ml) map.style.light.on('error', () => m.errors++);
                maps.push(m);
            }
            const out = [];
            const call = value => maps.map(m => {
                m.errors = 0;
                try { m.map.setLight(value); } catch { m.errors++; }
                return JSON.stringify([!!m.errors, Object.entries(m.map.getLight()).sort()]);
            });
            const picture = async name => {
                await new Promise(res => setTimeout(res, 300));
                const want = await maps[0].draw();
                let have;
                for (const end = Date.now() + 10000; !same(have = await maps[1].draw(), want) && Date.now() < end;) await new Promise(res => setTimeout(res, 100));
                if (!same(have, want)) out.push({name, want, have});
            };
            for (const [i, value] of [...wrong, ...right].entries()) {
                const [want, have] = call(value);
                if (want !== have) out.push({value: String(JSON.stringify(value)), ml: want, compat: have});
                // (The picture after all the calls that change nothing, and after each of the others.)
                if (i >= wrong.length - 1) await picture(JSON.stringify(value));
            }
            for (const {map, el} of maps) { map.remove(); el.remove(); }
            return out;
        }, mode);
        check(`${mode}: maplibre-compat setLight refuses a wrong value or an unknown property with an error and changes nothing, as MapLibre GL JS does (#5304)`, r.length === 0, JSON.stringify(r).slice(0, 2000));
    }
    // #2861: the production build does not refuse a wrong value of setSky and setLight (only undefined and null). It must not stop the map: no call throws, the
    // map still draws, and the next correct value is drawn.
    {
        const r = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const sources = {s: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}}};
            const map = new Map({container: el, renderer, center: [0, 0], zoom: 2, pitch: 80, maxPitch: 85, attributionControl: false, fadeDuration: 0, style: {version: 8, sources, transition: {duration: 0}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#808080', 'fill-extrusion-height': 800000}}]}});
            map.on('error', () => {}); // (A value of null fires `error` in this build too.)
            await new Promise(res => { map.once('idle', res); setTimeout(res, 15000); });
            const draw = async () => {
                const blob = await Promise.race([map.toBlob(), new Promise((_, no) => setTimeout(no, 5000, new Error('toBlob() did not end')))]), img = await createImageBitmap(blob);
                const x = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d');
                x.drawImage(img, 0, 0);
                return [2, 100].map(y => [...x.getImageData(img.width / 2, y * img.height / 200, 1, 1).data].join(',')).join(' ');
            };
            const sky = {'sky-color': '#0000ff', 'horizon-color': '#0000ff', 'fog-color': '#0000ff', 'fog-ground-blend': 1, 'sky-horizon-blend': 0.5}, light = {anchor: 'viewport', color: '#ff0000', intensity: 0.5, position: [1.15, 210, 30]};
            const right = async () => { map.setSky(sky); map.setLight(light); return draw(); }, want = await right();
            const wrong = {
                setSky: [{'sky-color': 'nope'}, {'sky-color': 5}, {'sky-color': [1, 2, 3]}, {'sky-color': null}, {'fog-ground-blend': 2}, {'fog-ground-blend': NaN}, {'fog-ground-blend': ['nope']}, {'sky-color': ['get', 'x']}, {'fog-ground-blend': {}}, {'sky-colour': 'red'}, {'sky-color-transition': 5}, 'blue', [1], 5],
                setLight: [{anchor: 'screen'}, {position: [1, 2]}, {position: 'up'}, {position: null}, {position: ['literal', [1, 2]]}, {color: 'nope'}, {color: 5}, {color: undefined}, {intensity: 'x'}, {intensity: {}}, {intensity: ['nope']}, {color: ['get', 'x']}, {colour: 'red'}, 'blue', [1], 5],
            };
            for (const method in wrong) for (const value of wrong[method]) {
                const name = method + ' ' + JSON.stringify(value);
                try { map[method](value); await draw(); const have = await right(); if (have !== want) out.push({name, want, have}); } catch (error) { out.push({name, error: String(error)}); }
            }
            const same = map.renderer === renderer;
            map.remove(); el.remove();
            return {out, same, want};
        }, mode);
        check(`${mode}: maplibre-compat, production build: a wrong value of setSky or setLight does not stop the map, and the next correct value is drawn (#2861)`, (r.same || mode === 'worker' && !canWorker) && !r.out.length, JSON.stringify(r).slice(0, 2000));
    }
    // #4062: getCanvas().clientWidth and clientHeight are the size of the container at a pixel ratio of 2, as in MapLibre GL JS.
    {
        const pg = await browser.newPage({viewport: {width: 400, height: 300}, deviceScaleFactor: 2});
        await pg.goto(page.url());
        const r = await pg.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(res => { m.on('load', res); setTimeout(res, 15000); });
            const c = m.getCanvas(), out = {w: c.clientWidth, h: c.clientHeight, bw: c.width, dpr: devicePixelRatio};
            m.remove(); el.remove();
            return out;
        }, mode);
        await pg.close();
        check(`${mode}: maplibre-compat getCanvas().clientWidth and clientHeight are the size of the container at a pixel ratio of 2 (#4062)`,
            r.dpr === 2 && r.w === 200 && r.h === 150 && r.bw === 400, JSON.stringify(r));
    }
    // #4062: after the fallback to the main renderer, which replaces the canvas with a clone, clientWidth is still the container's.
    // (Where the worker cannot draw, the map starts on the main renderer and no canvas is swapped; #4674.)
    if (mode === 'worker' && !canWorker) skip('worker: maplibre-compat getCanvas().clientWidth is the size of the container after the fallback to the main renderer swaps the canvas (#4062)', noWorkerRender);
    else if (mode === 'worker') {
        const pg = await browser.newPage({viewport: {width: 400, height: 300}, deviceScaleFactor: 2});
        await noWorkerWebGLOn(pg);
        await pg.goto(page.url());
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const before = m.getCanvas();
            await new Promise(res => { m.on('load', res); setTimeout(res, 15000); });
            await new Promise(res => { const t = Date.now(), f = () => m.getCanvas() !== before || Date.now() - t > 10000 ? res() : setTimeout(f, 50); f(); });
            const c = m.getCanvas(), out = {swapped: c !== before, renderer: m.renderer, w: c.clientWidth, h: c.clientHeight};
            m.remove(); el.remove();
            return out;
        });
        await pg.close();
        check('worker: maplibre-compat getCanvas().clientWidth is the size of the container after the fallback to the main renderer swaps the canvas (#4062)',
            r.swapped && r.w === 200 && r.h === 150, JSON.stringify(r));
    }
    // once('idle') inside a `load` listener that adds a source (#247): the idle comes after the source is loaded, and
    // a query then finds its feature, as in MapLibre GL JS.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-60, -40], [60, -40], [60, 40], [-60, 40], [-60, -40]]]}}]};
            const out = await new Promise(res => {
                m.on('load', () => {
                    m.addSource('areas', {type: 'geojson', data});
                    m.addLayer({id: 'areas', type: 'fill', source: 'areas'});
                    m.once('idle', async () => res({tiles: m.areTilesLoaded(), loaded: m.isSourceLoaded('areas'), found: (await m.queryRenderedFeatures([100, 75], {layers: ['areas']})).length}));
                });
                setTimeout(() => res({timeout: true}), 15000);
            });
            m.remove(); el.remove();
            return out;
        });
        check('once(\'idle\') in a load listener that adds a source fires after the source is loaded, and a query finds its feature',
            r.tiles === true && r.loaded === true && r.found === 1, JSON.stringify(r));
    }
    // setWorkerUrl with the worker file of MapLibre GL JS (#219): the URL is ignored with one warning, and the map
    // keeps the worker of this library.
    if (!canWorker) skip('setWorkerUrl with the worker file of MapLibre GL JS is ignored with one warning, and the map keeps its own worker', noWorkerRender);
    else {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            mod.setWorkerUrl('/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs');
            mod.setWorkerUrl('https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl-csp-worker.js');
            console.warn = warn;
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:100px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(res => m.once('idle', res));
            const out = {renderer: m.renderer, url: mod.getWorkerUrl(), warns: warns.filter(w => w.includes('setWorkerUrl'))};
            m.remove(); el.remove(); mod.configure({workerUrl: undefined});
            return out;
        });
        check('setWorkerUrl with the worker file of MapLibre GL JS is ignored with one warning, and the map keeps its own worker',
            r.renderer === 'worker' && r.url === '' && r.warns.length === 1 && r.warns[0].startsWith('[map-jr-gl] E241 setWorkerUrl():'), JSON.stringify(r));
    }
    // Options that are accepted and have no effect (#262): each warns once, also when it is given twice. The map warns
    // once per map, and a control once per page, so this runs in one mode. (GeolocateControl is checked further down.)
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:100px'}));
            let m;
            try {
                m = new mod.Map({container: el, center: [0, 0], zoom: 1, attributionControl: false, logoPosition: 'top-left', validateStyle: false, fadeDuration: 0, pitchWithRotate: false, crossSourceCollisions: false, style: {version: 8, sources: {}, layers: []}});
                for (let i = 0; i < 2; i++) {
                    new mod.NavigationControl({visualizePitch: true});
                    new mod.Popup({locationOccludedOpacity: 0.5});
                    new mod.Marker({opacityWhenCovered: '0.2'});
                }
                // (The default values write no warning.)
                new mod.Map({container: el, attributionControl: false, fadeDuration: 300, pitchWithRotate: true, crossSourceCollisions: true, style: {version: 8, sources: {}, layers: []}}).remove();
            } finally { console.warn = warn; }
            m.remove(); el.remove();
            const names = ['logoPosition', 'validateStyle', 'visualizePitch', 'fadeDuration', 'pitchWithRotate', 'crossSourceCollisions', 'locationOccludedOpacity', 'opacityWhenCovered'];
            return Object.fromEntries(names.map(n => [n, warns.filter(w => w.startsWith('[map-jr-gl]') && w.toLowerCase().includes('the option ' + n.toLowerCase())).length]));
        });
        // visualizePitch of NavigationControl (#42) and opacityWhenCovered of Marker (the globe, #463) have an effect in
        // this entry, so they write no warning.
        // crossSourceCollisions: false has an effect (#1728): the render tests `*-no-cross-source-collision` show it.
        check('maplibre-compat: options with no effect (logoPosition, fadeDuration, pitchWithRotate and locationOccludedOpacity of Popup) each warn once, and validateStyle (#1748), visualizePitch, crossSourceCollisions (#1728) and opacityWhenCovered do not warn',
            Object.entries(r).every(([k, n]) => n === (k === 'validateStyle' || k === 'visualizePitch' || k === 'opacityWhenCovered' || k === 'crossSourceCollisions' ? 0 : 1)), JSON.stringify(r));
    }
    // #1925: the handler classes of MapLibre GL JS that `@maptiler/sdk` imports. `instanceof` is true for the handler of
    // the map with the same name, and `new` of a class and the methods of an instance warn once in the development build.
    {
        const r = await page.evaluate(async () => {
            const names = ['DragPanHandler', 'DragRotateHandler', 'DoubleClickZoomHandler', 'KeyboardHandler', 'ScrollZoomHandler', 'BoxZoomHandler', 'CooperativeGesturesHandler',
                'TwoFingersTouchPitchHandler', 'TwoFingersTouchRotateHandler', 'TwoFingersTouchZoomHandler', 'TwoFingersTouchZoomRotateHandler', 'Style'];
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), dev = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const handlers = {DragPanHandler: m.dragPan, DragRotateHandler: m.dragRotate, DoubleClickZoomHandler: m.doubleClickZoom, KeyboardHandler: m.keyboard, ScrollZoomHandler: m.scrollZoom,
                BoxZoomHandler: m.boxZoom, CooperativeGesturesHandler: m.cooperativeGestures, TwoFingersTouchPitchHandler: m.touchPitch, TwoFingersTouchZoomRotateHandler: m.touchZoomRotate};
            const out = {missing: names.filter(n => typeof mod[n] !== 'function'), wrong: [], noEffect: []};
            for (const [n, h] of Object.entries(handlers)) for (const k of names) if ((h instanceof mod[k]) !== (k === n)) out.wrong.push(n + ' ' + k);
            for (const n of ['TwoFingersTouchRotateHandler', 'TwoFingersTouchZoomHandler', 'Style']) if (m.touchZoomRotate instanceof mod[n] || {} instanceof mod[n]) out.noEffect.push(n);
            out.made = new mod.DragPanHandler() instanceof mod.DragPanHandler;
            m.remove(); el.remove();
            const warns = [], warn = console.warn;
            console.warn = (...a) => warns.push(String(a[0]));
            try {
                for (const n of names) { const x = new dev[n](); x.enable?.(); x.disable?.(); x.isEnabled?.(); new dev[n](); }
            } finally { console.warn = warn; }
            out.warns = names.map(n => warns.filter(w => w.includes('E1925') && w.includes(n + '(')).length).join('');
            return out;
        });
        check('maplibre-compat: the handler classes of MapLibre GL JS and Style are exported, instanceof matches the handler of the map with the same name, and a class warns once in the development build (#1925)',
            !r.missing.length && !r.wrong.length && !r.noEffect.length && r.made && r.warns === '111111111111', JSON.stringify(r));
    }
    // #1925: the classes of the pointer events that `@maptiler/sdk` imports. `instanceof` holds for the events that the map fires, by their type.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const got = [];
            for (const t of ['click', 'mousemove', 'touchstart', 'wheel']) m.on(t, e => got.push(t + ':' + [e instanceof mod.MapMouseEvent, e instanceof mod.MapTouchEvent, e instanceof mod.MapWheelEvent].map(Number).join('')));
            for (const t of ['click', 'mousemove', 'touchstart', 'wheel']) m.fire(t, {});
            const made = new mod.MapMouseEvent('click', {x: 1}), out = {got: got.join(' '), made: made.type + made.x + (made instanceof mod.MapMouseEvent), plain: ({type: 'load'}) instanceof mod.MapMouseEvent};
            m.remove(); el.remove();
            return out;
        });
        check('maplibre-compat: MapMouseEvent, MapTouchEvent and MapWheelEvent are exported and instanceof follows the type of the event (#1925)',
            r.got === 'click:100 mousemove:100 touchstart:010 wheel:001' && r.made === 'click1true' && !r.plain, JSON.stringify(r));
    }
    // #1925: `@maptiler/sdk` re-exports addSourceType. It adds no source type, resolves, and warns once in the development build.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), dev = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const warns = [], warn = console.warn;
            console.warn = (...a) => warns.push(String(a[0]));
            try { await dev.addSourceType('x', class {}); await dev.addSourceType('y', class {}); } finally { console.warn = warn; }
            return {type: typeof mod.addSourceType, warns: warns.filter(w => w.includes('E1926') && w.includes('"x"')).length, all: warns.length};
        });
        check('maplibre-compat: addSourceType is exported, resolves, and warns once in the development build (#1925)', r.type === 'function' && r.warns === 1 && r.all === 1, JSON.stringify(r));
    }
    // #4935: setWorkerUrl ignores a blob: URL (`@maptiler/sdk` passes a blob that imports the worker of MapLibre GL JS) and warns once.
    {
        const r = await page.evaluate(async () => {
            const dev = await import('/dist/map-jr-gl-maplibre-compat.dev.js?blob');
            const warns = [], warn = console.warn;
            console.warn = (...a) => warns.push(String(a[0]));
            try { dev.setWorkerUrl(URL.createObjectURL(new Blob(['import "https://example.com/maplibre-gl-worker.mjs";']))); dev.setWorkerUrl('blob:http://x/2'); } finally { console.warn = warn; }
            return {url: dev.getWorkerUrl(), warns: warns.filter(w => w.includes('E241')).length};
        });
        check('maplibre-compat: setWorkerUrl ignores a blob: URL and warns once (#4935)', r.url === '' && r.warns === 1, JSON.stringify(r));
    }
    // #4934: a wrapper that overrides getProjection() as this.style.getProjection() (`@maptiler/sdk`) must not recurse through the style getter.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            class Wrapped extends mod.Map { getProjection() { return this.style.getProjection(); } }
            const m = new Wrapped({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: [], projection: {type: 'globe'}}}), out = {};
            await new Promise(r => m.once('load', r));
            try { out.type = m.getProjection()?.type; out.granularity = typeof m.style.projection.subdivisionGranularity.fill.getGranularityForZoomLevel(2); } catch (e) { out.error = e.message; }
            m.remove(); el.remove();
            return out;
        });
        check('maplibre-compat: the style getter does not recurse into an overridden getProjection, and map.style.getProjection() returns the projection (#4934)', r.type === 'globe' && r.granularity === 'number', JSON.stringify(r));
    }
    // #3136: fire() leaves the `points` of a custom event as they are when they are not coordinates (mapbox-gl-draw fires
    // `draw.selectionchange` with GeoJSON features), and still turns a list of [x, y] into Points.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const feature = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [1, 2]}}, out = {};
            m.on('draw.selectionchange', e => { out.same = e.points[0] === feature; });
            m.on('pts', e => { out.point = e.points[0] instanceof mod.Point; });
            try { m.fire('draw.selectionchange', {features: [feature], points: [feature]}); m.fire('pts', {points: [[1, 2]]}); } catch (e) { out.error = e.message; }
            m.remove(); el.remove();
            return out;
        });
        check('maplibre-compat: fire() passes the `points` of a custom event unchanged when they are not coordinates, and converts [x, y] to Points (#3136)', r.same === true && r.point === true && !r.error, JSON.stringify(r));
    }
    // #675: `on` of maplibre-compat returns a Subscription whose `unsubscribe()` removes the listener, as in MapLibre GL JS
    // 6.17; `once` with a listener returns the map, also with a layer id.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const heard = [], s = m.on('ping', () => heard.push('on')), layer = m.on('click', 'water', () => {});
            const out = {notMap: s !== m, keys: Object.keys(s), layerKeys: Object.keys(layer), once: m.once('ping', () => heard.push('once')) === m, onceLayer: m.once('click', 'water', () => {}) === m};
            m.fire('ping', {}); s.unsubscribe(); layer.unsubscribe(); m.fire('ping', {});
            out.heard = heard;
            m.remove(); el.remove();
            return out;
        });
        check('maplibre-compat: on returns a Subscription (with and without a layer id) whose unsubscribe() removes the listener, and once with a listener returns the map (#675)',
            r.notMap && String(r.keys) === 'unsubscribe' && String(r.layerKeys) === 'unsubscribe' && r.once && r.onceLayer && String(r.heard) === 'on,once', JSON.stringify(r));
    }
    // #1902: `off` and `unsubscribe` of a layer listener remove the first match only, and compare the layer ids without their order (as MapLibre GL JS 6.17).
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}}), f = () => {};
            const s = m.on('click', ['a', 'b'], f); m.on('click', ['a', 'b'], f);
            s.unsubscribe(); const afterOne = m.listens('click');
            m.off('click', ['b', 'a'], f); const afterReordered = m.listens('click');
            m.on('click', ['a', 'b'], f); m.off('click', ['a'], f); const subsetKept = m.listens('click');
            m.off('click', ['b', 'a'], f);
            m.remove(); el.remove();
            return {afterOne, afterReordered, subsetKept, end: true};
        });
        check('maplibre-compat: unsubscribe() of a layer listener added twice removes one, and off() matches layer ids in any order, not a subset (#1902)',
            r.afterOne === true && r.afterReordered === false && r.subsetKept === true, JSON.stringify(r));
    }
    // #43: easeTo and flyTo of maplibre-compat use `offset` (also with bearing and pitch) and a custom `easing`, without a warning.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(res => m.once('load', res));
            const out = {};
            try {
                m.easeTo({center: [10, 20], offset: [0, -100], bearing: 90, pitch: 30, duration: 0});
                out.jump = m.project([10, 20]);
                m.easeTo({center: [10, 20], bearing: 0, pitch: 0, duration: 0});
                // A step: nothing moves in the first half of the time, then the map is at the end.
                m.flyTo({center: [-30, 5], offset: {x: 50, y: 0}, easing: t => t < 0.5 ? 0 : 1, duration: 1600});
                await new Promise(res => setTimeout(res, 400));
                out.early = m.getCenter().lng;
                await new Promise(res => m.once('moveend', res));
                out.end = m.project([-30, 5]);
            } finally { console.warn = warn; }
            out.warns = warns.filter(w => w.startsWith('[map-jr-gl]') && /offset|easing/.test(w)).length;
            m.remove(); el.remove();
            return out;
        });
        const near = (p, x, y) => Math.abs(p.x - x) < 1 && Math.abs(p.y - y) < 1;
        check(`maplibre-compat (${mode}): easeTo and flyTo put the center at the offset and use a custom easing (#43)`,
            near(r.jump, 200, 50) && Math.abs(r.early - 10) < 1e-6 && near(r.end, 250, 150) && r.warns === 0, JSON.stringify(r));
    }
    // An easeTo() with a custom easing in a callback of requestAnimationFrame: the frame of the engine in the same tick has a
    // time before the start of the ease, and its zoom was NaN (the zoom inertia of a pinch starts this way, #2606).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            // (At `idle` the engine has no frame waiting, so that the frame of triggerRepaint() comes after the callback.)
            await new Promise(res => m.once('load', res)); await new Promise(res => { m.once('idle', res); setTimeout(res, 5000); });
            const zooms = [], end = new Promise(res => { m.on('move', () => zooms.push(m.getZoom())); m.once('moveend', res); });
            // (The callback goes first, and the frame that triggerRepaint() asks for runs after it in the same tick.)
            requestAnimationFrame(() => m.easeTo({zoom: 4, duration: 300, easing: t => t}));
            m.triggerRepaint();
            await Promise.race([end, new Promise(res => setTimeout(res, 5000))]);
            const out = {notFinite: zooms.filter(z => !Number.isFinite(z)).length, moves: zooms.length, end: m.getZoom()};
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`maplibre-compat (${mode}): an easeTo() with a custom easing that starts in a frame callback has a finite zoom in each frame (#2606)`,
            r.notFinite === 0 && r.moves > 0 && r.end === 4, JSON.stringify(r));
    }
    // A triggerRepaint() in each frame of the page draws a frame in each. With the worker renderer, WebKit drew about 5 of 6
    // (0.81 to 0.86 on an M4), because the animation frame that the engine asked for to send `idle` ran before the message
    // of the page (#3172). (The map is on the screen: a browser may not run the frames of a canvas outside the view.)
    // The count runs in WebKit only: Chromium draws 122 of 121 with that fault too, and loses frames only when its runner
    // is slow (#3356). The check after this one tests the cause in the other browsers.
    if (browserName !== 'webkit') skip(`maplibre-compat (${mode}): a triggerRepaint() in each frame of the page renders a frame in each (#3172)`, `the count catches #3172 only in WebKit (#3356); in ${browserName} the next check tests its cause with the worker renderer`);
    else {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:10'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
            await new Promise(res => m.once('load', res)); await new Promise(res => { m.once('idle', res); setTimeout(res, 5000); });
            let frames = 0, renders = 0;
            m.on('render', () => renders++);
            await new Promise(res => { const t0 = performance.now(); const loop = () => { if (performance.now() - t0 > 2000) return res(); frames++; m.triggerRepaint(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
            await new Promise(res => setTimeout(res, 100));
            const out = {frames, renders};
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`maplibre-compat (${mode}): a triggerRepaint() in each frame of the page renders a frame in each (#3172)`,
            r.frames > 30 && r.renders >= 0.93 * r.frames, JSON.stringify(r));
    }
    // The cause of #3172 itself: while the page calls triggerRepaint() in each of its frames, a frame of the worker engine
    // does not ask for an animation frame at once to send `idle` (it asks 34 ms later, and the next frame that the page
    // asks for sends it first). A page of its own wraps requestAnimationFrame in each worker and counts the calls made
    // inside an animation frame: about 1 in each frame of the page with the fault, and 1 for the first frame of the run
    // without it.
    if (mode !== 'worker' || !canWorker) skip(`maplibre-compat (${mode}): while the page repaints in each frame, the worker engine asks for no animation frame at once to send idle (#3172)`, mode !== 'worker' ? 'the main renderer sends idle at once' : noWorkerRender);
    else {
        const own = await browser.newPage({viewport: {width: 1000, height: 700}});
        try {
            await own.addInitScript(() => {
                const patch = `(() => { const raf = self.requestAnimationFrame; if (!raf) return; const bc = new BroadcastChannel('raf3172'); let depth = 0;
                    self.requestAnimationFrame = function (cb) { if (depth) bc.postMessage(1); return raf.call(self, t => { depth++; try { cb(t); } finally { depth--; } }); }; })();`;
                const Real = window.Worker;
                window.Worker = function (url, opts) {
                    const src = opts?.type === 'module' ? `${patch}\nawait import(${JSON.stringify(String(new URL(url, location.href)))});` : `${patch}\nimportScripts(${JSON.stringify(String(new URL(url, location.href)))});`;
                    return new Real(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})), opts);
                };
                window.raf3172 = 0;
                new BroadcastChannel('raf3172').onmessage = () => window.raf3172++;
            });
            await own.goto(`${origin}/style.json`);
            const r = await own.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:10'}));
                const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
                await new Promise(res => m.once('load', res)); await new Promise(res => { m.once('idle', res); setTimeout(res, 5000); });
                await new Promise(res => setTimeout(res, 200));
                const before = window.raf3172;
                let frames = 0, renders = 0;
                m.on('render', () => renders++);
                await new Promise(res => { const t0 = performance.now(); const loop = () => { if (performance.now() - t0 > 2000) return res(); frames++; m.triggerRepaint(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
                await new Promise(res => setTimeout(res, 200));
                const out = {frames, renders, renderer: m.renderer, atOnce: window.raf3172 - before};
                m.remove(); el.remove();
                return out;
            });
            check(`maplibre-compat (${mode}): while the page repaints in each frame, the worker engine asks for no animation frame at once to send idle (#3172)`,
                r.renderer === 'worker' && r.frames > 30 && r.renders > 30 && r.atOnce <= 0.1 * r.frames, JSON.stringify(r));
        } catch (e) { check(`maplibre-compat (${mode}): while the page repaints in each frame, the worker engine asks for no animation frame at once to send idle (#3172)`, false, String(e.message).split('\n')[0]); }
        await own.close();
    }
    // The `idle` after a change that the page asks for once comes in the next frame after the frame that shows it, not
    // two frames later: the worker renderer waited 34 ms before it asked for that frame after any change, which made each
    // `idle` 35 to 40 ms later (#3477). The count is of the frames of the page between the last `render` and `idle` (with no
    // paint transition): 2 with the fix and 3 without it in Chromium on an M4. The smallest of 9 is checked, so that a step
    // that a loaded machine slows does not count. (The steps are one frame apart: after a pause of 100 ms the engine draws
    // one more frame, which sends `idle` in the next frame without the fix too.)
    if (!workerCan) skip(`maplibre-compat (${mode}): the idle after one setPaintProperty() comes at most two frames of the page after its render (#3477)`, noWorkerRender);
    else {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:10'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, transition: {duration: 0, delay: 0}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
            await new Promise(res => m.once('load', res)); await new Promise(res => { m.once('idle', res); setTimeout(res, 5000); });
            let frames = 0, run = true;
            const loop = () => { frames++; if (run) requestAnimationFrame(loop); };
            requestAnimationFrame(loop);
            const counts = [];
            for (let i = 0; i < 9; i++) {
                let at = -1;
                const onRender = () => { at = frames; };
                m.on('render', onRender);
                const idle = new Promise(res => m.once('idle', res));
                m.setPaintProperty('bg', 'background-color', i % 2 ? '#abc' : '#cba');
                await idle;
                m.off('render', onRender);
                counts.push(at < 0 ? 99 : frames - at);
                await new Promise(res => requestAnimationFrame(res));
            }
            run = false; m.remove(); el.remove();
            return {counts, least: Math.min(...counts)};
        }, mode);
        check(`maplibre-compat (${mode}): the idle after one setPaintProperty() comes at most two frames of the page after its render (#3477)`,
            r.least <= 2, JSON.stringify(r));
    }
    // The same after a run of triggerRepaint() in each frame: a change with a triggerRepaint() in one task after the `idle`
    // of the run is not part of the run, and its `idle` does not wait 34 ms either. The engine counted frames in a row with
    // a repaint without regard to the time between them, so that this frame counted as the second of a run (#3492).
    if (!workerCan) skip(`maplibre-compat (${mode}): the idle after a triggerRepaint() that follows a run of them comes at most two frames of the page after its render (#3492)`, noWorkerRender);
    else {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:10'}));
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, transition: {duration: 0, delay: 0}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
            await new Promise(res => m.once('load', res)); await new Promise(res => { m.once('idle', res); setTimeout(res, 5000); });
            let frames = 0, run = true;
            const loop = () => { frames++; if (run) requestAnimationFrame(loop); };
            requestAnimationFrame(loop);
            const counts = [];
            for (let i = 0; i < 9; i++) {
                await new Promise(res => { let n = 0; const step = () => { if (++n > 10) return res(); m.triggerRepaint(); requestAnimationFrame(step); }; requestAnimationFrame(step); });
                await new Promise(res => { m.once('idle', res); setTimeout(res, 2000); });
                let at = -1;
                const onRender = () => { at = frames; };
                m.on('render', onRender);
                const idle = new Promise(res => m.once('idle', res));
                m.setPaintProperty('bg', 'background-color', i % 2 ? '#abc' : '#cba');
                m.triggerRepaint();
                await idle;
                m.off('render', onRender);
                counts.push(at < 0 ? 99 : frames - at);
            }
            run = false; m.remove(); el.remove();
            return {counts, least: Math.min(...counts)};
        }, mode);
        check(`maplibre-compat (${mode}): the idle after a triggerRepaint() that follows a run of them comes at most two frames of the page after its render (#3492)`,
            r.least <= 2, JSON.stringify(r));
    }
    // With the worker renderer, `idle` does not wait for an animation frame of the worker or of the page. When those
    // frames came late (Chromium with WebGL in software on a loaded machine: 100 to 1,500 ms), a timer of 100 ms in the
    // worker or one in the page sent it, about 100 ms after the frame of the map (#3901). A page of its own holds, after
    // each change, the animation frames and the timers of 50 ms or more that the worker asks for inside an animation frame,
    // and those that the page asks for after the `render` of the change. `idle` must come while they are held, in 10 of 10
    // changes. (Without the fix no `idle` comes until they are let go.)
    if (mode !== 'worker' || !canWorker) skip(`maplibre-compat (${mode}): with the worker renderer, idle comes while the animation frames of the worker and of the page are held, in 10 of 10 changes (#3901)`, mode !== 'worker' ? 'the main renderer sends idle at once' : noWorkerRender);
    else {
        const own = await browser.newPage({viewport: {width: 1000, height: 700}});
        try {
            await own.addInitScript(() => {
                const patch = `(() => { const raf = self.requestAnimationFrame, later = self.setTimeout; if (!raf) return;
                    const bc = new BroadcastChannel('hold3901'), held = []; let hold = false, depth = 0;
                    bc.onmessage = e => { if (typeof e.data !== 'boolean') return; hold = e.data; if (!hold) for (const f of held.splice(0)) f(); bc.postMessage('ack'); };
                    self.requestAnimationFrame = function (cb) { if (hold && depth) { held.push(() => self.requestAnimationFrame(cb)); return 0; } return raf.call(self, t => { depth++; try { cb(t); } finally { depth--; } }); };
                    self.setTimeout = function (cb, ms, ...a) { if (hold && depth && ms >= 50) { held.push(() => later.call(self, cb, ms, ...a)); return 0; } return later.call(self, cb, ms, ...a); }; })();`;
                const Real = window.Worker;
                window.Worker = function (url, opts) {
                    const src = opts?.type === 'module' ? `${patch}\nawait import(${JSON.stringify(String(new URL(url, location.href)))});` : `${patch}\nimportScripts(${JSON.stringify(String(new URL(url, location.href)))});`;
                    return new Real(URL.createObjectURL(new Blob([src], {type: 'text/javascript'})), opts);
                };
                // (The page's own functions, for the waits of the check, and the held calls of the page.)
                const raf = window.requestAnimationFrame, later = window.setTimeout, held = [];
                window.hold3901 = {page: false, round: false, raf, later, release() { this.page = false; for (const f of held.splice(0)) f(); }};
                window.requestAnimationFrame = function (cb) { if (window.hold3901.page) { held.push(() => raf.call(window, cb)); return 0; } return raf.call(window, cb); };
                window.setTimeout = function (cb, ms, ...a) { if (window.hold3901.page && ms >= 50) { held.push(() => later.call(window, cb, ms, ...a)); return 0; } return later.call(window, cb, ms, ...a); };
            });
            await own.goto(`${origin}/style.json`);
            const r = await own.evaluate(async () => {
                const H = window.hold3901, wait = ms => new Promise(res => H.later.call(window, res, ms));
                const bc = new BroadcastChannel('hold3901');
                let acks = 0;
                bc.onmessage = () => acks++;
                const setWorkers = async on => { const n = acks; bc.postMessage(on); while (acks === n) await wait(10); await wait(100); };
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:10'}));
                const m = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 3, attributionControl: false, style: {version: 8, transition: {duration: 0, delay: 0}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abc'}}]}});
                // (The `render` listener stays for the whole check: adding one sends a command to the engine.)
                let rendered = false, idle = false;
                m.on('render', () => { rendered = true; if (H.round) H.page = true; });
                await new Promise(res => { m.once('load', res); H.later.call(window, res, 15000); });
                await wait(500);
                const rounds = [];
                for (let i = 0; i < 10; i++) {
                    await setWorkers(true);
                    rendered = idle = false; H.round = true;
                    const once = new Promise(res => m.once('idle', () => { idle = true; res(); }));
                    m.setPaintProperty('bg', 'background-color', i % 2 ? '#abc' : '#cba');
                    await Promise.race([once, wait(2000)]);
                    rounds.push(rendered && idle ? 'idle' : rendered ? 'held' : 'no render');
                    H.round = false; H.release(); await setWorkers(false);
                    await Promise.race([once, wait(5000)]);
                    await wait(300);
                    // (Without the fix each change waits 2 s: one is enough to show it.)
                    if (rounds.at(-1) !== 'idle') break;
                }
                const out = {renderer: m.renderer, rounds: rounds.join()};
                m.remove(); el.remove();
                return out;
            });
            check(`maplibre-compat (${mode}): with the worker renderer, idle comes while the animation frames of the worker and of the page are held, in 10 of 10 changes (#3901)`,
                r.renderer === 'worker' && r.rounds === Array(10).fill('idle').join(), JSON.stringify(r));
        } catch (e) { check(`maplibre-compat (${mode}): with the worker renderer, idle comes while the animation frames of the worker and of the page are held, in 10 of 10 changes (#3901)`, false, String(e.message).split('\n')[0]); }
        await own.close();
    }
    // #43: flyTo zooms out and back in on the way (van Wijk and Nuij, as MapLibre GL JS), and without `duration` it takes
    // the time that follows from the distance and `speed`. `maxDuration` makes a long flight a jump.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 5, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(res => m.once('load', res));
            const out = {low: 99, warns: 0};
            const warn = console.warn;
            console.warn = (...a) => { if (String(a[0]).startsWith('[map-jr-gl]')) out.warns++; };
            try {
                const onMove = () => { out.low = Math.min(out.low, m.getZoom()); };
                m.on('move', onMove);
                const t0 = performance.now();
                m.flyTo({center: [40, 0], zoom: 5, curve: 1.42, speed: 4});
                await new Promise(res => m.once('moveend', res));
                out.ms = performance.now() - t0;
                m.off('move', onMove);
                out.end = [+m.getCenter().lng.toFixed(4), m.getZoom()];
                const t1 = performance.now();
                m.flyTo({center: [-40, 0], maxDuration: 10});
                await new Promise(res => m.once('moveend', res));
                out.jumpMs = performance.now() - t1;
                out.jump = +m.getCenter().lng.toFixed(4);
            } finally { console.warn = warn; }
            m.remove(); el.remove();
            return out;
        });
        // (1820 pixels at zoom 5 in a view of 400 pixels: S is 3.14, so the flight takes 785 ms at speed 4, and its lowest
        // zoom is 2.77, as the formula of MapLibre GL JS gives.)
        check(`maplibre-compat (${mode}): flyTo zooms out on the way, takes its duration from speed, and maxDuration jumps (#43)`,
            r.low < 3.2 && r.end[0] === 40 && r.end[1] === 5 && r.ms > 700 && r.ms < 3000 && r.jump === -40 && r.jumpMs < 500 && r.warns === 0, JSON.stringify(r));
    }
    // #3936: flyTo requests the coarse tiles of the path of a flight that zooms out by 5 zoom levels or more, at most 20,
    // at its start. The flight goes 0.3 degrees east at zoom 13 in 20 s, and `minZoom` sets its top. In the first 500 ms
    // the view stays above zoom 12, so the tiles of the view and their overview are of zoom 9 and more: with `minZoom`
    // 9.5 (3.5 levels) nothing of zoom 8 and less is requested, and with `minZoom` 7 (6 levels) tiles of zoom 7 and less.
    {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), base = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const asked = [], from = [-74.0065, 40.7085];
            const m = new mod.Map({container: el, center: from, zoom: 13, attributionControl: false,
                transformRequest: u => { const t = /\/(\d+)\/\d+\/\d+\.pbf/.exec(u); if (t) asked.push(+t[1]); return {url: u}; },
                style: {version: 8, sources: {omt: {type: 'vector', tiles: [base.sources.omt.tiles[0]], maxzoom: 14}}, layers: [{id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water'}]}});
            await new Promise(res => m.once('idle', res));
            const out = {};
            for (const minZoom of [9.5, 7]) {
                const before = asked.length;
                m.flyTo({center: [from[0] + 0.3, from[1]], zoom: 13, duration: 20000, minZoom});
                await new Promise(res => setTimeout(res, 500));
                out[minZoom] = {coarse: asked.slice(before).filter(z => z <= (minZoom < 8 ? 7 : 8)).length, zoom: +m.getZoom().toFixed(2)};
                m.jumpTo({center: from, zoom: 13});
                await new Promise(res => m.once('idle', res));
            }
            m.remove(); el.remove();
            return out;
        });
        check(`maplibre-compat (${mode}): flyTo requests at most 20 coarse tiles of the path of a flight that zooms out by 6 levels, and none for 3.5 levels (#3936)`,
            r[9.5].zoom > 12 && r[9.5].coarse === 0 && r[7].zoom > 12 && r[7].coarse > 0 && r[7].coarse <= 20, JSON.stringify(r));
    }
    // A marker with `pitchAlignment: 'map'` lies on the ground of a map with pitch: its transform is that of MapLibre GL JS
    // 6.17, and `auto` takes the value of `rotationAlignment` (#1714).
    if (mode === 'main') {
        const run = lib => page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, center: [0, 0], zoom: 2, pitch: 50, bearing: 30, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            await new Promise(r => m.once('load', r));
            const dot = () => Object.assign(document.createElement('div'), {style: 'width:20px;height:20px'});
            const marks = [
                new mod.Marker({element: dot(), pitchAlignment: 'map'}),
                new mod.Marker({element: dot(), rotationAlignment: 'map', rotation: 10}),
                new mod.Marker({element: dot()}),
                new mod.Marker({element: dot()}).setPitchAlignment('map'),
            ].map(k => k.setLngLat([5, 5]).addTo(m));
            const matrix = k => (getComputedStyle(k.getElement()).transform.replace(/^\w+\(/, '').match(/-?[\d.e-]+/g) ?? []).map(Number);
            const out = {align: marks.map(k => k.getPitchAlignment()), matrices: marks.map(matrix)};
            m.remove(); el.remove();
            return out;
        }, lib);
        const ours = await run('ours'), ml = await run('ml');
        const same = ours.matrices.every((a, i) => a.length === ml.matrices[i].length && a.every((v, j) => Math.abs(v - ml.matrices[i][j]) < (Math.abs(v) > 10 ? 1.01 : 1e-3)));
        check('maplibre-compat: Marker pitchAlignment map lays the marker on the ground with the transform of MapLibre GL JS, and auto follows rotationAlignment (#1714)',
            same && JSON.stringify(ours.align) === JSON.stringify(ml.align) && ours.matrices[0].length === 16, JSON.stringify({ours, ml}));
    }
    // #208: Marker takes offset as {x, y}; getImage gives RGBA pixels.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:100px'}));
            const out = {};
            const m = new mod.Map({container: el, center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            try {
                out.offset = new mod.Marker({offset: {x: 3, y: -4}}).getOffset();
                const px = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128]);
                await m.addImage('raw', {width: 2, height: 1, data: px});
                const raw = m.getImage('raw').data;
                out.raw = [raw.width, raw.height, raw.data instanceof Uint8Array, [...(raw.data ?? [])].join()];
                const c = Object.assign(document.createElement('canvas'), {width: 2, height: 2}), g = c.getContext('2d');
                g.fillStyle = '#0000ff'; g.fillRect(0, 0, 2, 2);
                await m.addImage('canvas', c);
                const cv = m.getImage('canvas').data;
                out.canvas = [cv.width, cv.height, cv.data instanceof Uint8Array, [...(cv.data?.slice?.(0, 4) ?? [])].join()];
            } finally {
                m.remove(); el.remove();
            }
            return out;
        });
        check('maplibre-compat: Marker offset {x, y}, getImage returns RGBA pixels',
            r.offset?.x === 3 && r.offset?.y === -4 && r.raw?.join('|') === '2|1|true|255,0,0,255,0,255,0,128'
            && r.canvas?.join('|') === '2|2|true|0,0,255,255', JSON.stringify(r));
    }
    // Two styles that are asked for one after the other: the last one wins, also when the first answers later, and
    // also when the first is the style of the constructor. The style, the layers and the pixels agree.
    {
        const styleOf = (name, color) => JSON.stringify({version: 8, name, sources: {}, layers: [{id: name.toLowerCase(), type: 'background', paint: {'background-color': color}}]});
        await page.route('**/test-order-a.json', async r => { await new Promise(res => setTimeout(res, 700)); r.fulfill({contentType: 'application/json', body: styleOf('A', '#f00')}); });
        await page.route('**/test-order-b.json', r => r.fulfill({contentType: 'application/json', body: styleOf('B', '#00f')}));
        const clip = {x: 0, y: 0, width: 200, height: 150};
        const make = style => page.evaluate(async ([style, mode]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            window.orderEl?.remove(); window.orderMap?.remove();
            const el = window.orderEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:1000'}));
            const m = window.orderMap = new mod.Map({container: el, style, renderer: mode, attributionControl: false});
            window.orderErrors = [];
            m.on('error', e => window.orderErrors.push(String(e.error?.message ?? e.error)));
        }, [style, mode]);
        const state = async () => {
            await page.waitForTimeout(1800);
            const s = await page.evaluate(() => { const m = window.orderMap; m.setPaintProperty('b', 'background-color', '#00f'); return {name: m.getStyle()?.name, layers: m.getStyle()?.layers.map(l => l.id).join(), errors: window.orderErrors}; });
            await page.waitForTimeout(300);
            return {...s, shot: await page.screenshot({clip})};
        };
        await make('/test-order-b.json');
        await page.waitForTimeout(1200);
        const wanted = await page.screenshot({clip});
        await page.evaluate(() => { window.orderMap.setStyle('/test-order-a.json'); window.orderMap.setStyle('/test-order-b.json'); });
        const later = await state();
        await make('/test-order-a.json');
        await page.evaluate(() => { window.orderMap.setStyle('/test-order-b.json'); });
        const first = await state();
        await page.evaluate(() => { window.orderEl.remove(); window.orderMap.remove(); });
        await page.unroute('**/test-order-a.json'); await page.unroute('**/test-order-b.json');
        const ok = s => s.name === 'B' && s.layers === 'b' && !s.errors.length && s.shot.equals(wanted);
        check(`[${mode}] setStyle two times, the first answer last: the last style is the style, in getStyle, the layers and the pixels`, ok(later), JSON.stringify({...later, shot: later.shot.equals(wanted)}));
        check(`[${mode}] setStyle before the style of the constructor has come: the new style takes its place`, ok(first), JSON.stringify({...first, shot: first.shot.equals(wanted)}));
    }
    // #4101: a style with other layer ids on the same vector source, or with another `geometrySeed`, keeps the picture
    // before it until its tiles are built. The map showed the new background (magenta) alone for a few frames: the
    // tiles on screen had nothing for the new layers, and a change of the seed started the source over. Each frame
    // after `setStyle` has the old picture or the new one, in which the water (blue) covers about half of the view. The
    // new water is blue only where the tile was built with the seed of the new style (green otherwise), so a seed that
    // stays from the style before fails. The one tile of the source (`maxzoom` 0) is requested once: the new seed builds
    // it again from the bytes that it has. (A style with new layer ids has 50 more layers of lines on the water, so that
    // its build takes several frames: with two layers it took less than one frame in the worker, and the check passed
    // without the hold.)
    for (const [what, ids, from, to] of [['other layer ids', true, false, false], ['geometrySeed turned off', false, true, false],
        ['geometrySeed turned on', false, false, true], ['other layer ids and geometrySeed turned off', true, true, false]]) {
        const tag = `s4101=${mode}-${ids}-${from}-${to}`;
        let asked = 0;
        const count = q => { if (q.url().includes(tag)) asked++; };
        page.on('request', count);
        const r = await page.evaluate(async ([mode, ids, from, to, tag]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:1000'}));
            const style = (k, bg, water, seeded, more) => ({version: 8, sources: {v: {type: 'vector', tiles: [location.origin + '/tiles/{z}/{x}/{y}.pbf?' + tag], maxzoom: 0, ...seeded ? {geometrySeed: true} : {}}},
                layers: [{id: k + 'bg', type: 'background', paint: {'background-color': bg}}, ...Array.from({length: more}, (_, i) => ({id: k + 'line' + i, type: 'line', source: 'v', 'source-layer': 'water', paint: {'line-color': '#00f', 'line-width': 0}})),
                    {id: k + 'water', type: 'fill', source: 'v', 'source-layer': 'water', paint: {'fill-color': ['case', ['has', '$seed'], seeded ? water : '#0f0', seeded ? '#0f0' : water]}}]});
            const m = new mod.Map({container: el, style: style('a', '#fff', '#f00', from, 0), center: [0, 20], zoom: 1, renderer: mode, attributionControl: false});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 20000); });
            const c = Object.assign(document.createElement('canvas'), {width: 100, height: 75}), cx = c.getContext('2d', {willReadFrequently: true}), frames = [];
            // The shares of the new background, of the new water and of the old water (red) in the picture, or `null` for
            // an empty read: a canvas with no opaque pixel. (The page reads the canvas of a worker in its own frames, and
            // the canvas of the main renderer in the event `render`, before the browser clears it.)
            const read = () => {
                cx.clearRect(0, 0, 100, 75); cx.drawImage(m.getCanvas(), 0, 0, 100, 75);
                const d = cx.getImageData(0, 0, 100, 75).data, n = d.length / 4; let bg = 0, water = 0, old = 0, opaque = 0;
                for (let i = 0; i < d.length; i += 4) {
                    if (d[i + 3]) opaque++;
                    if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] > 200) bg++; else if (d[i] < 60 && d[i + 1] < 60 && d[i + 2] > 200) water++; else if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) old++;
                }
                return opaque ? [+(bg / n).toFixed(2), +(water / n).toFixed(2), +(old / n).toFixed(2)] : null;
            };
            const worker = m.renderer === 'worker';
            // The check reads the old picture before `setStyle`, so that each read after it has a picture to read.
            let before = null;
            const onRender = () => { before = read() ?? before; };
            if (!worker) { m.on('render', onRender); m.triggerRepaint(); }
            for (const t = performance.now(); !(before?.[2] > 0.3) && performance.now() - t < 20000;) await new Promise(res => requestAnimationFrame(() => { if (worker) onRender(); res(); }));
            m.off('render', onRender);
            let done = false, idle = false, empty = 0, after = 0;
            const sample = () => {
                const f = read();
                if (!f) { empty++; return; }
                frames.push(f);
                // (`after` counts the frames with a new picture that the page reads after `idle`.)
                if (idle && f[0] + f[1] > 0) after++;
            };
            m.on('render', () => { if (!done && !worker) sample(); });
            const tick = () => { if (done) return; if (worker) sample(); requestAnimationFrame(tick); };
            m.setStyle(style(ids ? 'b' : 'a', '#f0f', '#00f', to, ids ? 50 : 0), {diff: true});
            requestAnimationFrame(tick);
            m.once('idle', () => idle = true);
            // The check reads until it has some frames of the new picture after `idle`. (A loaded machine delays the frames
            // of the page: `idle` came more than 500 ms after `setStyle` and before the next frame of the page, which had
            // then read the old picture only: #5842.) The main renderer draws no frame after `idle`.
            const t0 = performance.now();
            await new Promise(res => { const wait = () => idle && performance.now() - t0 > 500 && (!worker || after >= 5) || performance.now() - t0 > 20000 ? res() : setTimeout(wait, 50); wait(); });
            done = true;
            m.remove(); el.remove();
            const last = frames[frames.length - 1] ?? [0, 0];
            const unread = !(before?.[2] > 0.3) ? 'the page read no frame of the old picture before setStyle' : empty ? `${empty} reads of the canvas were empty, which is no reading of a frame` : '';
            return {idle, unread, last, flashes: frames.filter(f => f[0] > last[0] + 0.15).length, frames: frames.map(f => f[0] + '/' + f[1]).join(' ')};
        }, [mode, ids, from, to, tag]);
        page.off('request', count);
        check(`[${mode}] setStyle with ${what} on the same vector source: no frame shows the new background alone between the old picture and the new, the new water has the new seed, and the tile is requested once (#4101)`,
            r.idle && !r.unread && r.last[1] > 0.3 && asked === 1 && !r.flashes, JSON.stringify({...r, asked}));
    }
    // #3577: the style before that `transformStyle` gets has ordinary objects, as in MapLibre GL JS, although the map
    // keeps its sources in an object without a prototype.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const empty = {type: 'geojson', data: {type: 'FeatureCollection', features: []}};
            const m = new mod.Map({container: el, style: {version: 8, sources: {a: empty}, layers: []}, renderer: mode, attributionControl: false});
            await new Promise(res => { m.once('load', res); setTimeout(res, 10000); });
            const out = {};
            m.setStyle({version: 8, sources: {b: empty}, layers: []}, {transformStyle: (prev, next) => {
                try { out.has = prev.sources.hasOwnProperty('a'); out.text = `${prev.sources}`; } catch (e) { out.error = e.message; }
                return {...next, sources: {...prev.sources, ...next.sources}};
            }});
            await new Promise(res => { m.once('idle', res); setTimeout(res, 10000); });
            out.sources = Object.keys(m.getStyle().sources).join();
            m.remove(); el.remove();
            return out;
        }, mode);
        check(`[${mode}] the style before that transformStyle gets has a sources object with the methods of an object (#3577)`,
            r.has === true && r.text === '[object Object]' && !r.error && r.sources === 'a,b', JSON.stringify(r));
    }
    // #259: addControl with a value that is not a control fires `error` and returns the map, as in MapLibre GL JS.
    // A position that does not exist throws.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, renderer: mode, attributionControl: false});
            const errors = [];
            m.on('error', e => errors.push(String(e.error?.message)));
            const out = {};
            try { out.same = m.addControl(undefined) === m && m.addControl({}, 'top-left') === m; } catch (e) { out.threw = String(e); }
            try { m.addControl(new mod.NavigationControl(), 'middle'); } catch (e) { out.bad = String(e.message); }
            m.remove(); el.remove();
            return {...out, errors};
        }, mode);
        check(`[${mode}] compat addControl(undefined) and addControl({}): error event, returns the map; a bad position throws`,
            r.same === true && r.errors.length === 2 && r.errors.every(e => e === '[map-jr-gl] E259 https://map-jr.org/e/259') && r.bad === '[map-jr-gl] E269 https://map-jr.org/e/269 pos="middle"', JSON.stringify(r));
    }
    // #44: in the compat entry, toBlob gives the drawn map, and getCanvas().toDataURL() in a `render` listener is not blank.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0f0'}}]}});
            const centre = async src => { const bmp = await createImageBitmap(src), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d'); g.drawImage(bmp, 0, 0); return Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data); };
            const b = await Promise.race([m.toBlob(), new Promise(res => setTimeout(() => res(null), 10000))]);
            const blob = b ? await centre(b) : null;
            const url = await new Promise(res => { m.once('render', () => res(m.getCanvas().toDataURL())); m.triggerRepaint(); setTimeout(() => res(null), 5000); });
            const fromUrl = url ? await centre(await (await fetch(url)).blob()) : null;
            m.remove(); el.remove();
            return {blob, fromUrl};
        }, mode);
        check(`[${mode}] compat: toBlob and toDataURL in a render listener give the drawn map (#44)`, r.blob?.[1] > 200 && r.blob[0] < 50 && r.fromUrl?.[1] > 200 && r.fromUrl[0] < 50, JSON.stringify(r));
    }
    // #5511: toBlob with a size gives the picture of a map of that size, on the globe too, with an image that a listener of `styleimagemissing` adds,
    // and with the state that calls have set. It has no custom layer, and says so.
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), made = [], said = [], warn = console.warn;
            console.warn = (...a) => { /E35511/.test(a[0]) ? said.push(a[0].slice(0, 20)) : warn(...a); };
            const make = (w, h, more) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:absolute;left:0;top:0;width:${w}px;height:${h}px`}));
                // (A class of the application with other arguments.)
                const m = new (class extends mod.Map { constructor(name, options) { super(options); this.own = name; } })('own', {container: el, renderer: mode, attributionControl: false, center: [20, 30], zoom: 1.2, bearing: 15, ...more, style: {version: 8, projection: {type: 'globe'}, center: [90, 0], sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [[0, 20], [30, 40]].map((c, i) => ({type: 'Feature', id: i + 1, properties: {}, geometry: {type: 'Point', coordinates: c}}))}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0f0'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 30, 'circle-color': ['case', ['boolean', ['feature-state', 'on'], false], '#00f', '#ff0']}}, {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': 'late', 'icon-allow-overlap': true}}]}});
                m.on('styleimagemissing', e => { if (!m.hasImage(e.id)) m.addImage(e.id, {width: 20, height: 20, data: new Uint8Array(1600).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)}); });
                made.push([m, el]);
                return m.once('load').then(() => { m.setFeatureState({source: 'p', id: 1}, {on: true}); m.setPaintProperty('bg', 'background-color', '#0c0'); return m; });
            };
            const pixels = async blob => { const b = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), {width: b.width, height: b.height}).getContext('2d'); c.drawImage(b, 0, 0); return {w: b.width, h: b.height, d: c.getImageData(0, 0, b.width, b.height).data}; };
            try {
                const m = await make(300, 200), big = await make(500, 420, {pixelRatio: 1.5}), size = {width: 500, height: 420, pixelRatio: 1.5};
                const a = await pixels(await m.toBlob(size)), b = await pixels(await big.toBlob());
                let n = 0, red = 0, blue = 0;
                for (let i = 0; i < a.d.length; i += 4) { if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 60) n++; if (a.d[i] > 250 && !a.d[i + 1]) red++; if (a.d[i + 2] > 250 && !a.d[i]) blue++; }
                m.addLayer({id: 'own', type: 'custom', onAdd() {}, render() {}});
                await m.once('idle');
                const own = await m.toBlob({width: 100, height: 100, pixelRatio: 1}).then(b => b.size > 0, e => e.message);
                return {size: [a.w, a.h, b.w, b.h] + '', differ: n / a.d.length * 4, red: red > 500, blue: blue > 500, own, said, center: m.getCenter().lng};
            } finally { console.warn = warn; for (const [m, el] of made) { m.remove(); el.remove(); } }
        }, mode);
        check(`[${mode}] compat: toBlob with a size gives the picture of a map of that size on the globe, with an image of styleimagemissing and the feature state, and warns about a custom layer (#5511)`,
            r.size === '750,630,750,630' && r.differ < 0.002 && r.red && r.blue && r.own === true && r.said.length === 1 && r.center === 20, JSON.stringify(r));
    }
    // #759: the compat entry draws the images in metadata["map-jr:images"] of the style: a template with `params`, and
    // an image when a layer asks for it. setStyle to a style without the key removes them.
    // (In worker mode it also runs with a worker that has no WebGL2: the images of the style stay images of the style
    // after the fall back to the main thread; #853.)
    // (The style has a sprite with a yellow image "box" too: the image of the style takes its place, #1199.)
    // (It also runs on a page of its own where the code of the images of the style comes 1.5 s late, after the first tile
    // has asked for "pin": the resolver of the page still does not get "pin"; #3025.)
    const sprite1199 = pg => pg.route(/\/test-sprite-1199\//, r => r.request().url().includes('.json') ? r.fulfill({contentType: 'application/json', body: JSON.stringify({box: {x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}})})
        : r.fulfill({contentType: 'image/png', body: solidPNG(40, [0xff, 0xff, 0x00])}));
    await sprite1199(page);
    for (const [fall, late] of mode === 'worker' ? [[false, false], [true, false], [false, true]] : [[false, false], [false, true]]) {
        const pg = late ? await browser.newPage() : page;
        if (late) {
            await sprite1199(pg);
            await pg.route(/map-jr-gl-compat-style-images-/, async r => { await new Promise(res => setTimeout(res, 1500)); await r.continue(); });
            await pg.goto(page.url());
        }
        const r = await pg.evaluate(async ([mode, fall]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const bg = {id: 'bg', type: 'background', paint: {'background-color': '#fff'}};
            const icon = (id, image) => ({id, type: 'symbol', source: 'spot', layout: {'icon-image': image, 'icon-allow-overlap': true, 'icon-ignore-placement': true}});
            const style = {version: 8, metadata: {'map-jr:images': {pin: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="{{c}}"/></svg>', box: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#00f"/></svg>', unused: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>'}}, sprite: location.origin + '/test-sprite-1199/s',
                sources: {spot: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [bg, icon('pin', ['image', 'pin', {params: {c: '#f00'}}]), {...icon('box', 'box'), layout: {...icon('box', 'box').layout, 'icon-offset': [0, 40]}}, {...icon('other', 'other'), layout: {...icon('other', 'other').layout, 'icon-offset': [0, -40]}}]};
            const code = `if (self.OffscreenCanvas) { const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; } importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`;
            const failing = fall && {createWorker: () => new Worker(URL.createObjectURL(new Blob([code], {type: 'text/javascript'})))};
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style, ...failing}), resolved = [];
            const square = c => `<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${c}"/></svg>`;
            // (A resolver of the page gets a name that the style does not have, and not one that it has.)
            m.setMissingStyleImageResolver(name => { resolved.push(name); if (name === 'other') return m.addImage('other', square('#0f0')); });
            const at = async (dy) => { const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d'); g.drawImage(bmp, 0, 0); const k = bmp.width / 200; return Array.from(g.getImageData(bmp.width >> 1, (bmp.height >> 1) + dy * k, 1, 1).data).slice(0, 3).join(); };
            // (Each step waits for what it expects, up to 20 s, and the check gives the last value: a busy CPU can draw
            // late, and a fixed time made the check fail in some runs; #795.)
            const took = {}, until = async (name, read, ok) => { const t0 = performance.now(); let v = await read(); while (!ok(v) && performance.now() - t0 < 20000) { await wait(100); v = await read(); } took[name] = Math.round(performance.now() - t0); return v; };
            let [pin, box] = await until('pin', async () => [await at(0), await at(40)], ([p, b]) => p === '255,0,0' && b === '0,0,255');
            const had = ['pin', 'box', 'unused'].map(n => m.hasImage(n));
            const other = await until('other', () => at(-40), v => v === '0,255,0');
            // (An image that the page adds under the name of an image of the style wins, and a new style keeps it.)
            await m.addImage('box', square('#f0f'));
            box = await until('addImage', () => at(40), v => v === '255,0,255');
            m.setStyle({version: 8, sources: {}, layers: [bg]});
            await until('setStyle', async () => m.hasImage('pin'), v => !v); // (the image of addImage, box, stays)
            const after = ['pin', 'box', 'other'].map(n => m.hasImage(n));
            m.remove(); el.remove();
            return {renderer: m.renderer, pin, box, other, had, after, resolved, took};
        }, [mode, fall]).finally(() => late && pg.close());
        check(`[${mode}${fall ? ', fell back' : ''}${late ? ', the code of the images late' : ''}] compat: the images in metadata["map-jr:images"] of the style are drawn (a template with params, an image on demand), an image of the style wins over the sprite image of the same name (#1199), an image of addImage wins, a resolver of the page gets only other names, and setStyle without the key removes them (#759)`,
            (!fall || r.renderer === 'main') && r.pin === '255,0,0' && r.box === '255,0,255' && r.other === '0,255,0' && r.had.join() === 'true,true,false' && r.after.join() === 'false,true,true' && r.resolved.join() === 'other', JSON.stringify(r));
    }
    // #5718: the images of the old style stay until the new style is drawn, and go then. The new style waits 600 ms for a source, and the color in the
    // middle is read in each frame: a frame of the old style without its image has the white of its background.
    await page.route(/\/test-5718\/slow\.json/, async r => { await new Promise(res => setTimeout(res, 600)); await r.fulfill({json: {tiles: [origin + '/test-5718/{z}/{x}/{y}.pbf'], maxzoom: 0}}); });
    await page.route('**/test-5718/0/**', r => r.fulfill({status: 204, body: ''}));
    const swaps = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), icon = c => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${c}"/></svg>`, out = {};
        const style = (color, images, name) => ({version: 8, metadata: {'map-jr:images': images}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}, ...color !== '#ffffff' && {slow: {type: 'vector', url: location.origin + '/test-5718/slow.json?' + Math.random()}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': color, 'background-color-transition': {duration: 0}}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': name, 'icon-allow-overlap': true}}]});
        for (const name of ['next', 'old']) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:100'})), seen = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: style('#ffffff', {old: icon('#ff0000')}, 'old')});
            const g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            let on = false;
            // (The main thread clears its drawing buffer after a frame, so the color is read in the `render` event there.)
            // (A map that moves to the main thread gets another canvas, so each reading asks for the canvas of the map; #5826.)
            const read = () => { if (!on) return; const c = m.getCanvas(); g.clearRect(0, 0, 1, 1); g.drawImage(c, c.width >> 1, c.height >> 1, 1, 1, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data, v = '#' + [...d.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); if (d[3] === 255 && seen.at(-1) !== v) seen.push(v); };
            // (A map at rest draws no frame, and the main thread has cleared its picture: there the page asks for each frame.)
            const frame = () => { if (m.renderer === 'worker') read(); else m.triggerRepaint(); if (on) requestAnimationFrame(frame); };
            m.on('render', read);
            await m.once('idle'); await m.toBlob();
            on = true; frame();
            for (let i = 0; i < 100 && !seen.length; i++) await wait(100);
            m.setStyle(style('#dddddd', {[name]: icon('#0000ff')}, name));
            for (let i = 0; i < 200 && seen.at(-1) !== '#0000ff'; i++) await wait(100);
            on = false;
            for (let i = 0; i < 200 && !m.loaded(); i++) await wait(100);
            out[name] = [seen[0], seen.includes('#ffffff'), seen.at(-1), m.loaded(), m.hasImage('old')].join(' ');
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: a new style that waits for a source leaves the old one its images until it is drawn, and removes them then (#5718)`,
        JSON.stringify(swaps) === '{"next":"#ff0000 false #0000ff true false","old":"#ff0000 false #0000ff true true"}', JSON.stringify(swaps));
    // (For the page the images of the old style are gone at once, so its own image of the name wins, whenever it adds it.)
    // Then the limit of 10 s: the tiles of the new style never come, so the map is at rest, and in the second run a filter changes every 2 s.
    await page.route('**/test-5718/hang/**', () => {});
    const own = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), icon = c => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${c}"/></svg>`, out = {};
        const style = (color, images, more = []) => ({version: 8, ...images && {metadata: {'map-jr:images': images}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}, ...more.length && {hang: {type: 'vector', tiles: [location.origin + '/test-5718/hang/{z}/{x}/{y}.pbf']}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': color, 'background-color-transition': {duration: 0}}}, ...more, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]});
        const make = async () => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:150px;z-index:100'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: style('#ffffff', {pin: icon('#ff0000')})});
            const g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
            // (The canvas of the map at the time of the reading; #5826.)
            const read = () => { const c = m.getCanvas(); g.clearRect(0, 0, 1, 1); g.drawImage(c, c.width >> 1, c.height >> 1, 1, 1, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); };
            // (The main thread clears its drawing buffer after a frame, so the color is read in the `render` event there. No frame is asked for.)
            let last = '';
            m.on('render', () => { if (m.renderer !== 'worker') last = read(); });
            const color = () => m.renderer === 'worker' ? read() : last;
            await m.once('idle');
            const until = async (v, n = 100) => { for (let i = 0; i < n && color() !== v; i++) await wait(100); return color(); };
            return {m, color, until, end: () => { m.remove(); el.remove(); }};
        };
        const add = m => { if (!m.hasImage('pin')) m.addImage('pin', {width: 60, height: 60, data: new Uint8Array(Array.from({length: 3600}, () => [0, 255, 0, 255]).flat())}); };
        for (const when of ['task', 'styledata', 'style.load']) {
            const t = await make();
            if (when !== 'task') t.m.once(when, () => add(t.m));
            t.m.setStyle(style('#dddddd'));
            if (when === 'task') add(t.m);
            await t.m.once('idle');
            out[when] = await t.until('#00ff00');
            t.end();
        }
        const run = async filters => {
            const t = await make(), layer = {id: 'h', type: 'fill', source: 'hang', 'source-layer': 'x'};
            const t0 = performance.now();
            t.m.setStyle(style('#dddddd', null, [layer]));
            let gone = 0;
            for (let i = 0; i < 250 && !gone; i++) { await wait(100); if (t.color() === '#dddddd') gone = performance.now() - t0; if (filters && i % 20 === 19) t.m.setFilter('h', ['==', ['get', 'a'], i]); }
            const result = gone > 9000;
            t.end();
            return result;
        };
        out.rest = await run(false);
        out.filters = await run(true);
        // (A removal by the page does not wait for the tiles of a new layer: a map at rest would keep the image.)
        const t = await make();
        t.m.addSource('hang', {type: 'vector', tiles: [location.origin + '/test-5718/hang/{z}/{x}/{y}.pbf']});
        t.m.addLayer({id: 'h', type: 'fill', source: 'hang', 'source-layer': 'x'}, 'spot');
        await wait(1000);
        t.m.removeImage('pin');
        out.page = await t.until('#ffffff', 40);
        t.end();
        // (A custom layer moves a map of the worker renderer to the main thread: the new engine gets the images of the style.)
        const moved = await make();
        moved.m.addLayer({id: 'c', type: 'custom', render() {}});
        await wait(3000);
        moved.m.triggerRepaint();
        await wait(500);
        out.moved = moved.color();
        moved.end();
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: hasImage() is false for an image of the old style at once, so that the image that the page then adds is drawn, in the same task, in styledata and in style.load (#5718)`,
        ['task', 'styledata', 'style.load'].every(k => own[k] === '#00ff00'), JSON.stringify(own));
    check(`[${mode}] compat: an image of the old style goes after 10 s when the tiles of the new style do not come, on a map at rest and with a filter that changes every 2 s, and removeImage() of the page does not wait (#5718)`,
        own.rest === true && own.filters === true && own.page === '#ffffff', JSON.stringify(own));
    check(`[${mode}] compat: the images in metadata["map-jr:images"] stay when a custom layer moves the map to the main thread (#5718)`, own.moved === '#ff0000', JSON.stringify(own));
    // #5718: an image that the page adds under a name of the new style and that fails late leaves the style its image, as when the page adds none.
    await page.route('**/test-5718/late.svg', async r => { await new Promise(res => setTimeout(res, 2000)); await r.fulfill({contentType: 'image/svg+xml', body: 'no picture'}); });
    await page.route('**/test-5718/bad.svg', r => r.fulfill({contentType: 'image/svg+xml', body: 'no picture'}));
    await page.route('**/test-5718/slow.svg', async r => { await new Promise(res => setTimeout(res, 2000)); await r.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#00ff00"/></svg>'}); });
    const late = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), icon = c => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${c}"/></svg>`, out = {};
        const style = (color, images) => ({version: 8, ...images && {metadata: {'map-jr:images': images}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': color, 'background-color-transition': {duration: 0}}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]});
        const old = {pin: icon('#ff0000')}, next = {pin: icon('#0000ff')};
        await Promise.all([['no old image', null, next, 'late'], ['same name', old, next, 'late'], ['name left out', old, {other: icon('#0000ff')}, 'late'], ['first style', undefined, next, 'late'], ['loads', old, next, 'slow']].map(async ([name, from, to, file]) => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: from === undefined ? style('#dddddd', to) : style('#ffffff', from)});
            if (from !== undefined) { await m.once('idle'); m.setStyle(style('#dddddd', to)); }
            await m.addImage('pin', `${location.origin}/test-5718/${file}.svg`).catch(() => {});
            const color = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); g.drawImage(bmp, bmp.width >> 1, bmp.height >> 1, 1, 1, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); };
            const want = file === 'slow' ? '#00ff00' : to.pin ? '#0000ff' : '#dddddd';
            let v = await color();
            for (let i = 0; i < 100 && v !== want; i++) { await wait(100); v = await color(); }
            out[name] = `${v === want} ${m.hasImage('pin') === !!to.pin}`;
            m.remove(); el.remove();
        }));
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: an image of the page that fails late leaves the new style its image of the name, and one that loads late wins (#5718)`,
        Object.keys(late).length === 5 && Object.values(late).every(v => v === 'true true'), JSON.stringify(late));
    // #5813: `styleimagemissing` waits for an image that is on its way under a name of the style, of the page (`file`) or of the style (a URL). It fires
    // once when none of them loads, and not for a name of a style that a newer one replaced. (`old` counts the events of the style before, which has no image.)
    const asked = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), url = file => `${location.origin}/test-5718/${file}.svg`, out = {};
        const icon = c => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${c}"/></svg>`;
        const style = (images, name = 'pin') => ({version: 8, ...images && {metadata: {'map-jr:images': images}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': name, 'icon-allow-overlap': true}}]});
        const a = {pin: icon('#ff0000')}, b = {pin: icon('#0000ff')};
        await Promise.all([['page fails', null, b, 'late'], ['page fails, old image', a, b, 'late'], ['page fails, first style', undefined, b, 'late'], ['page loads', null, b, 'slow'], ['style loads', null, {pin: url('slow')}],
            ['both fail', null, {pin: url('bad')}, 'late'], ['not in the style', null, {other: b.pin}, 'late'], ['replaced', null, {pin: url('late')}, undefined, style({end: b.pin}, 'end')]].map(async ([name, from, to, file, last]) => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), ids = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: style(from === undefined ? to : from)});
            m.on('styleimagemissing', e => ids.push(e.id)); m.on('error', () => {});
            if (from !== undefined) { await m.once('idle'); out.old = Math.max(out.old ?? 0, from ? 0 : ids.length); ids.length = 0; m.setStyle(style(to)); }
            const added = file && m.addImage('pin', url(file)).catch(() => {});
            if (last) { await wait(1000); m.setStyle(last); }
            await added;
            // (Each request has its answer 2 s after it was made: the image of the style is there, or its failure.)
            const has = last ? 'end' : 'pin', gone = name === 'both fail' || name === 'not in the style';
            for (let i = 0; i < 150 && !(gone ? ids.length : m.hasImage(has)); i++) await wait(100);
            await wait(last ? 2500 : 500);
            out[name] = `${ids.join()} ${m.hasImage(has)}`;
            m.remove(); el.remove();
        }));
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: styleimagemissing waits for an image of the page or of the style that loads, and fires once when none loads (#5813)`,
        asked.old === 1 && ['page fails', 'page fails, old image', 'page fails, first style', 'page loads', 'style loads', 'replaced'].every(k => asked[k] === ' true') && asked['both fail'] === 'pin false' && asked['not in the style'] === 'pin false', JSON.stringify(asked));
    // #5860: an image of the style that the page removes stays away, also when the engine asks for its name again. `styleimagemissing` says that the map has
    // given its answer.
    const taken = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), out = {};
        const icon = c => `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="${c}"/></svg>`;
        const style = pin => ({version: 8, metadata: {'map-jr:images': {pin}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]});
        await Promise.all(['of the style', 'of the page'].map(async name => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), ids = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: style(icon('#ff0000'))});
            m.on('styleimagemissing', e => ids.push(e.id));
            const color = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); g.drawImage(bmp, bmp.width >> 1, bmp.height >> 1, 1, 1, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); };
            const until = async v => { let c = await color(); for (let i = 0; i < 100 && c !== v; i++) { await wait(100); c = await color(); } return c; };
            const given = () => m.addImage('pin', {width: 60, height: 60, data: new Uint8Array(Array.from({length: 3600}, () => [0, 255, 0, 255]).flat())});
            await until('#ff0000');
            if (name === 'of the page') { m.removeImage('pin'); given(); await until('#00ff00'); }
            ids.length = 0;
            m.removeImage('pin');
            for (let i = 0; i < 100 && !ids.length; i++) await wait(100);
            await wait(500);
            out[name] = [ids.join(), m.hasImage('pin'), await color()].join(' ');
            // (A new style gives its image of the name again.)
            if (name === 'of the style') { m.setStyle(style(icon('#0000ff'))); out.next = await until('#0000ff'); }
            m.remove(); el.remove();
        }));
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: an image of the style that removeImage() takes away stays away and fires styleimagemissing, also when the page had replaced it, and a new style gives its own (#5860)`,
        ['of the style', 'of the page'].every(k => taken[k] === 'pin false #ffffff') && taken.next === '#0000ff', JSON.stringify(taken));
    // #5862: after `removeImage()` of an image that the engine once asked for, a layer that uses it asks again: `styleimagemissing` fires once, or the resolver
    // of the page is asked once. A tile that loads while the image is gone gets the image that comes later. An image that is added again at once and still
    // loads is not missing.
    const slow = async r => { await new Promise(res => setTimeout(res, 1500)); await r.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#0000ff"/></svg>'}); };
    await page.route('**/test-5862/slow.svg*', slow);
    const bad = async r => { await new Promise(res => setTimeout(res, 500)); await r.fulfill({contentType: 'image/svg+xml', body: '<svg nope'}); };
    await page.route('**/test-5862/bad.svg*', bad);
    const again = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), out = {};
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
        const features = [[0, 0], [-40, 25], [40, 25], [-40, -25], [40, -25]].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}));
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {spot: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]}});
        const color = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); g.drawImage(bmp, bmp.width >> 1, bmp.height >> 1, 1, 1, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); };
        const until = async v => { let c = await color(); for (let i = 0; i < 100 && c !== v; i++) { await wait(100); c = await color(); } return c; };
        const pixels = () => ({width: 60, height: 60, data: new Uint8Array(Array.from({length: 3600}, () => [0, 255, 0, 255]).flat())});
        const ids = [];
        let give = true;
        m.on('styleimagemissing', e => { ids.push(e.id); if (give) m.addImage(e.id, pixels()); });
        const step = async (name, act, want) => {
            ids.length = 0;
            await act();
            const c = await until(want);
            await wait(500);
            out[name] = `${ids.join()} ${c}`;
        };
        // (The map is white before the event comes: a step that ends without an image waits for the event.)
        const event = async () => { for (let i = 0; i < 100 && !ids.length; i++) await wait(100); };
        await step('first', () => {}, '#00ff00');
        await step('given by the listener', () => m.removeImage('pin'), '#00ff00');
        give = false;
        await step('gone', () => { m.removeImage('pin'); return event(); }, '#ffffff');
        // (New tiles are built while the image is gone.)
        await step('added later', async () => { m.setZoom(3); await m.once('idle'); m.addImage('pin', pixels()); }, '#00ff00');
        await step('added again, still loads', () => { m.removeImage('pin'); m.addImage('pin', `${location.origin}/test-5862/slow.svg`); }, '#0000ff');
        let asked = 0;
        m.setMissingStyleImageResolver(id => { asked++; m.addImage(id, pixels()); });
        await step('resolver', () => m.removeImage('pin'), '#00ff00');
        out.asked = asked;
        // (An image that the page gives again is not asked of its resolver, which would replace it. One that does not load is.)
        m.on('error', () => {});
        let give2 = true;
        asked = 0;
        m.setMissingStyleImageResolver(id => { asked++; if (give2) m.addImage(id, pixels()); });
        const counted = async (name, act, want) => { asked = 0; await step(name, act, want); out[name] += ` ${asked}`; };
        const url = file => `${location.origin}/test-5862/${file}.svg`;
        await counted('given again', () => { m.removeImage('pin'); m.addImage('pin', url('slow') + '?again'); }, '#0000ff');
        await counted('template', () => { m.updateImage('pin', '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#ff00ff"/><rect width="1" height="1" fill="{{c}}"/></svg>'); }, '#ff00ff');
        await counted('load fails', () => { m.removeImage('pin'); m.addImage('pin', url('bad')).catch(() => {}); }, '#00ff00');
        give2 = false;
        await counted('load fails, none given', () => { m.removeImage('pin'); m.addImage('pin', url('bad') + '?none').catch(() => {}); return event(); }, '#ffffff');
        m.remove(); el.remove();
        return out;
    }, mode).catch(e => ({error: String(e)}));
    await page.unroute('**/test-5862/slow.svg*', slow);
    await page.unroute('**/test-5862/bad.svg*', bad);
    check(`[${mode}] compat: after removeImage() of an image that was asked for, styleimagemissing and the resolver are asked for it once again, and not while it is added again (#5862)`,
        JSON.stringify(again) === JSON.stringify({first: 'pin #00ff00', 'given by the listener': 'pin #00ff00', gone: 'pin #ffffff', 'added later': ' #00ff00', 'added again, still loads': ' #0000ff', resolver: ' #00ff00', asked: 1, 'given again': ' #0000ff 0', template: ' #ff00ff 0', 'load fails': ' #00ff00 1', 'load fails, none given': 'pin #ffffff 1'}), JSON.stringify(again));
    // #5790: `load` and `idle` wait for the answer of the resolver of missing images, as in MapLibre GL JS, and at most 10 s, which has no
    // counterpart there. The maps are on the page together, so that each shows that it waits only for its own resolver.
    const waited = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
        const pixels = {width: 8, height: 8, data: new Uint8ClampedArray(256).fill(255)};
        const style = (...names) => ({version: 8, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: names.map(name => ({id: name, type: 'symbol', source: 'spot', layout: {'icon-image': name, 'icon-allow-overlap': true}}))});
        const run = async (first, resolver, next) => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'})), log = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: first});
            const idle = () => new Promise(res => { m.once('idle', () => res()); setTimeout(() => { log.push('no idle in 30 s'); res(); }, 30000); });
            for (const type of ['load', 'idle', 'error']) m.on(type, () => log.push(type));
            m.on('styleimagemissing', e => log.push(`missing ${e.id}`));
            m.setMissingStyleImageResolver(async name => { await resolver(name, m); log.push(`answer ${name}`); });
            await idle();
            if (next) { log.push('setStyle'); m.setStyle(next); await idle(); }
            const out = log.join(', ');
            m.remove(); el.remove();
            return out;
        };
        const add = async (name, m) => { await wait(name === 'b' ? 1500 : 700); m.addImage(name, pixels); }, never = () => new Promise(() => {});
        const cases = {
            'first load': run(style('b'), add), 'new style': run(style(), add, style('b')), 'two images': run(style('a', 'b'), add),
            'gives nothing': run(style('a'), () => wait(700)), rejects: run(style('a'), async () => { await wait(700); throw new Error('no image'); }),
            'never answers': run(style('a'), never), 'never answers for the style before': run(style('a'), name => name === 'a' ? never() : wait(700), style('c')),
        };
        return Object.fromEntries(await Promise.all(Object.entries(cases).map(async ([name, log]) => [name, await log])));
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: load and idle wait for the answer of the resolver of missing images, and not for ever (#5790)`, JSON.stringify(waited) === JSON.stringify({
        'first load': 'answer b, load, idle', 'new style': 'load, idle, setStyle, answer b, idle', 'two images': 'answer a, answer b, load, idle',
        'gives nothing': 'answer a, missing a, load, idle', rejects: 'error, missing a, load, idle',
        'never answers': 'load, idle', 'never answers for the style before': 'load, idle, setStyle, answer c, missing c, idle',
    }), JSON.stringify(waited));
    // #5928: toBlob with a size asks the resolver too, and waits for it at most 10 s: then the image has no icon. The maps wait at the same time.
    const sized = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
        const run = async resolver => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'})), missing = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'a', 'icon-allow-overlap': true}}]}});
            m.on('styleimagemissing', e => missing.push(e.id));
            m.setMissingStyleImageResolver(name => resolver(name, m));
            const blob = await Promise.race([m.toBlob({width: 100, height: 100, pixelRatio: 1}), wait(45000)]);
            let red = 'no end';
            if (blob) { const g = Object.assign(document.createElement('canvas'), {width: 100, height: 100}).getContext('2d'); g.drawImage(await createImageBitmap(blob), 0, 0); red = g.getImageData(50, 50, 1, 1).data[0]; }
            m.remove(); el.remove();
            return [red, ...missing];
        };
        const [never, slow] = await Promise.all([run(() => new Promise(() => {})), run(async (name, m) => { await wait(1500); if (!m.hasImage(name)) m.addImage(name, {width: 8, height: 8, data: new Uint8ClampedArray(256).fill(255)}); })]);
        return {never, slow};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: toBlob with a size does not wait for ever for the resolver of missing images (#5928)`, JSON.stringify(sized) === '{"never":[0],"slow":[255]}', JSON.stringify(sized));
    // #5863: `updateImage()` with an SVG template keeps the options of `addImage()`: the icon stays 30 pixels wide, where the picture is 90.
    const wide = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {spot: {type: 'geojson', data: {type: 'Feature', properties: {c: '#ff0000'}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]}});
        // (The colors at the center and 25 pixels to its right, outside an icon of 30 pixels.)
        const colors = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'), k = bmp.width / 200;
            return [0, 25].map(dx => { g.drawImage(bmp, (bmp.width >> 1) + Math.round(dx * k), bmp.height >> 1, 1, 1, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join(''); }).join(' '); };
        const until = async v => { let c = await colors(); for (let i = 0; i < 100 && c !== v; i++) { await wait(100); c = await colors(); } return c; };
        const template = shape => `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90">${shape}</svg>`;
        await m.addImage('pin', template('<rect width="90" height="90" fill="{{c}}"/>'), {width: 30});
        const before = await until('#ff0000 #ffffff');
        // (The new picture has a blue square under the color of the feature.)
        await m.updateImage('pin', template('<rect width="90" height="90" fill="#0000ff"/><rect width="90" height="45" fill="{{c}}"/>'));
        await m.once('idle');
        const after = await until('#0000ff #ffffff');
        m.remove(); el.remove();
        return [before, after];
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: updateImage() with an SVG template keeps the width of the image (#5863)`,
        wide[0] === '#ff0000 #ffffff' && wide[1] === '#0000ff #ffffff', JSON.stringify(wide));
    // (A name that both styles have is added at once and asked for again by a layer: its failure is one message.)
    const once = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), out = {};
        const style = pin => ({version: 8, metadata: {'map-jr:images': {pin}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': 'pin', 'icon-allow-overlap': true}}]});
        for (const [name, bad] of [['svg', '<svg nope'], ['url', location.origin + '/test-5718/bad.svg']]) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})), errors = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: style('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')});
            m.on('error', e => errors.push(String(e.error?.message)));
            await m.once('idle');
            m.setStyle(style(bad));
            for (let i = 0; i < 100 && !errors.length; i++) await wait(100);
            await wait(1000);
            out[name] = errors.filter(e => e.includes('E121')).length;
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: an image of a new style that does not load gives E121 once when the old style had the name (#5718)`, once.svg === 1 && once.url === 1, JSON.stringify(once));
    // (The code of a projection of addProjection does not load: the resolve of the new style rejects, and the wait for that style ends.)
    {
        const pg = await browser.newPage();
        await pg.route(/\/map-jr-gl-crs-/, r => r.abort());
        await pg.goto(page.url());
        const asked = await pg.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms)), asked = [];
            const style = {version: 8, metadata: {'map-jr:images': {pin: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>'}}, sources: {spot: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'spot', type: 'symbol', source: 'spot', layout: {'icon-image': ['step', ['zoom'], 'pin', 3, 'other']}}]};
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style});
            m.on('error', () => {});
            m.setMissingStyleImageResolver(name => { asked.push(name); });
            await m.once('idle');
            mod.addProjection('test:5718', {definition: '+proj=laea +lat_0=52 +lon_0=10', extent: [-1e6, -1e6, 1e6, 1e6], tileMatrixSet: {tileMatrices: []}});
            m.setStyle({...style, projection: {type: 'test:5718'}});
            await wait(1000);
            m.jumpTo({zoom: 4});
            for (let i = 0; i < 100 && !asked.length; i++) await wait(100);
            m.remove(); el.remove();
            return asked;
        }, mode).catch(e => [String(e)]);
        await pg.close();
        check(`[${mode}] compat: the resolver of missing images still gets a name after a new style whose resolve fails (#5718)`, asked.join() === 'other', JSON.stringify(asked));
    }
    // #4073: a picture that a template takes in through a slot (`<image href="{{u}}">`, the URL from a feature) is fetched
    // through transformRequest with the kind `Image`, as the other images of the map are.
    {
        await page.route(/\/test-4073\//, r => r.fulfill({contentType: 'image/png', body: solidPNG(4, [0, 0, 255])}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const asked = [];
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, transformRequest: (url, kind) => { if (url.includes('test-4073')) asked.push(kind); return {url}; },
                style: {version: 8, sources: {spot: {type: 'geojson', data: {type: 'Feature', properties: {u: '/test-4073/pic.png'}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                    layers: [{id: 'pic', type: 'symbol', source: 'spot', layout: {'icon-image': ['image', 'tpl', {params: {u: ['get', 'u']}}], 'icon-allow-overlap': true}}]}});
            m.addImage('tpl', '<svg viewBox="0 0 4 4"><image href="{{u}}" width="4" height="4"/></svg>');
            for (let i = 0; i < 50 && !asked.length; i++) await new Promise(res => setTimeout(res, 100));
            m.remove(); el.remove();
            return asked;
        }, mode);
        check(`[${mode}] compat: a picture that a template takes from a feature goes through transformRequest (#4073)`, r.join() === 'Image', JSON.stringify(r));
    }
    // #4073: addImage of an image of another origin without CORS, whose pixels cannot be read, fires `error` and leaves no
    // unhandled rejection. (WebKit also writes its own console error for the read that the map catches, "Unable to get image
    // data from canvas because the canvas has been tainted by cross-origin data"; this check takes that one line out of the
    // page errors, #4167.)
    {
        const before = errors.length;
        await page.route('https://cross-4073.test/pic.png', r => r.fulfill({contentType: 'image/png', body: solidPNG(4, [0, 0, 255])}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
            const img = new Image();
            img.src = 'https://cross-4073.test/pic.png';
            await img.decode();
            const errors = [], unhandled = [];
            const caught = e => unhandled.push(String(e.reason?.message ?? e.reason));
            addEventListener('unhandledrejection', caught);
            m.on('error', e => errors.push(e.error.message));
            await Promise.resolve(m.addImage('cross', img)).catch(e => unhandled.push('rejected: ' + e.message));
            await new Promise(res => setTimeout(res, 300));
            removeEventListener('unhandledrejection', caught);
            const has = m.hasImage('cross');
            m.remove(); el.remove();
            return {errors, unhandled, has};
        }, mode);
        for (let i = errors.length - 1; i >= before; i--) if (errors[i].startsWith('Unable to get image data from canvas because the canvas has been tainted')) errors.splice(i, 1);
        check(`[${mode}] compat: addImage of an image of another origin without CORS fires error (#4073)`, r.errors.length === 1 && r.errors[0].startsWith('[map-jr-gl] E24073 ') && r.errors[0].includes('cross') && !r.unhandled.length && !r.has, JSON.stringify(r));
    }
    // #2381: hasImage and listImages count the icons of the sprites, with the prefix of the id for a sheet that is not `default`.
    {
        await page.route(/\/sprite2381\//, r => r.request().url().includes('.json') ? r.fulfill({contentType: 'application/json', body: JSON.stringify({box: {x: 0, y: 0, width: 4, height: 4, pixelRatio: 1}})}) : r.fulfill({contentType: 'image/png', body: solidPNG(4, [255, 0, 0])}));
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const o = location.origin + '/sprite2381/';
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, style: {version: 8, sprite: [{id: 'default', url: o + 'd'}, {id: 'a', url: o + 'a'}], sources: {}, layers: []}});
            const read = () => [m.hasImage('box'), m.hasImage('a:box'), m.hasImage('zz'), m.listImages().join('+')].join();
            const t0 = performance.now(); let v = read();
            while (!v.startsWith('true') && performance.now() - t0 < 20000) { await new Promise(res => setTimeout(res, 100)); v = read(); }
            m.setStyle({version: 8, sources: {}, layers: []});
            const t1 = performance.now(); while (m.hasImage('box') && performance.now() - t1 < 20000) await new Promise(res => setTimeout(res, 100));
            const out = [v, read()]; m.remove(); el.remove(); return out;
        }, mode);
        check(`[${mode}] compat: hasImage and listImages count the icons of the sprites, and a style without a sprite removes them (#2381)`, r[0] === 'true,true,false,box+a:box' && r[1] === 'false,false,false,', JSON.stringify(r));
    }
    // #591: the textures of colour ramps (heatmap, line-gradient, color-relief) are deleted when their layer goes. The
    // probe counts live textures whose image is one pixel high (only ramps are), in the page or in the drawing worker.
    if (!workerCan) skip(`[${mode}] the textures of colour ramps are deleted when their layers are removed or the style changes (#591)`, noWorkerRender);
    else {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const probe = `(() => { const P = WebGL2RenderingContext.prototype, live = new Set(), bound = new WeakMap(), ch = new BroadcastChannel('ramps-591-${mode}');
                const bind = P.bindTexture, img = P.texImage2D, del = P.deleteTexture;
                P.bindTexture = function (t, x) { bound.set(this, x); return bind.call(this, t, x); };
                P.texImage2D = function (...a) { const x = bound.get(this); if (x && a.length >= 9) { if (a[4] === 1) live.add(x); else live.delete(x); } return img.apply(this, a); };
                P.deleteTexture = function (x) { live.delete(x); return del.call(this, x); };
                ch.onmessage = e => { if (e.data === 'ask') ch.postMessage(live.size); }; })();`;
            if (mode === 'main') (0, eval)(probe);
            const url = URL.createObjectURL(new Blob([`${probe} importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
            const ch = new BroadcastChannel(`ramps-591-${mode}`);
            // (The tile workers load the same file and answer too, with 0: the largest answer is the one of the drawing context.)
            const ask = () => new Promise(res => { let n = null; ch.onmessage = e => { n = Math.max(n ?? 0, e.data); }; ch.postMessage('ask'); setTimeout(() => res(n), 300); });
            // (The worker draws a new style some frames after `idle` can fire, so the count is read until it is as expected.)
            const count = async want => { let n; for (let i = 0; i < 25 && (n = await ask()) !== want; i++) { m.triggerRepaint(); await new Promise(f => setTimeout(f, 200)); } return n; };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const pts = {type: 'FeatureCollection', features: [[0, 0], [5, 5]].map(c => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: c}}))};
            const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-20, 0], [20, 0]]}};
            const style = () => ({version: 8, sources: {p: {type: 'geojson', data: pts}, l: {type: 'geojson', data: line, lineMetrics: true}}, layers: [
                {id: 'heat', type: 'heatmap', source: 'p'},
                {id: 'grad', type: 'line', source: 'l', paint: {'line-width': 8, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f']}}]});
            const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 2, style: style(), ...(mode === 'worker' ? {createWorker: () => new Worker(url)} : {})});
            const idle = () => new Promise(res => { m.once('idle', res); m.triggerRepaint(); setTimeout(res, 10000); });
            await idle();
            const out = {renderer: m.renderer, start: await count(2)};
            m.removeLayer('heat'); m.removeLayer('grad'); await idle(); out.removed = await count(0);
            for (let i = 0; i < 3; i++) { m.setStyle(style()); await idle(); }
            out.restyled = await count(2);
            m.setStyle({version: 8, sources: {}, layers: []}); await idle(); out.empty = await count(0);
            m.remove(); el.remove(); ch.close();
            return out;
        }, mode);
        check(`[${mode}] the textures of colour ramps are deleted when their layers are removed or the style changes (#591)`,
            r.renderer === mode && r.start === 2 && r.removed === 0 && r.restyled === 2 && r.empty === 0, JSON.stringify(r));
    }
}
