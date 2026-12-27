// The checks of GeolocateControl, the members that wrappers read, locale, FullscreenControl. test/interact.mjs runs
// them in each renderer, on the page of the demo (see docs/development.md).
import {readFileSync} from 'node:fs';
import {check} from './setup.mjs';

const versionOf = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')).version;

export default async function compatControls({page, mode}) {
    // #4924: the links of the attribution have no underline in the compat entry (as in MapLibre GL JS), and the main API keeps its underline.
    if (mode === 'main') {
        const u = await page.evaluate(async () => {
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const credit = '<a href="https://example.com/">Credit</a>';
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:700px;height:200px'}));
            const line = async el => { await new Promise(r => setTimeout(r, 300)); const a = el.querySelector('.map-jr-ctrl-attrib-inner a'); return a && getComputedStyle(a).textDecorationLine; };
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js');
            const e1 = box(), m1 = new compat.Map({container: e1, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 2, style});
            m1.addControl(new compat.AttributionControl({customAttribution: credit}));
            const e2 = box(), m2 = main.createMap(e2, {style, view: {center: [0, 0], zoom: 2}, renderer: 'main', attribution: {customAttribution: credit, compact: false}});
            const r = {compat: await line(e1), main: await line(e2)};
            m1.remove(); m2.destroy(); e1.remove(); e2.remove();
            return r;
        });
        check('[main] maplibre-compat: the links of the attribution have no underline, and the main API keeps its underline (#4924)', u.compat === 'none' && u.main === 'underline', JSON.stringify(u));
    }
    // #5403: the icon of a plugin's button, from a rule with one class, stays at rest and under the pointer, also in a dark map.
    if (mode === 'main') {
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'icon-5403', style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:9'}));
            const css = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: `.plugin-5403{background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>") center/70% no-repeat}`}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: []}});
            m.addControl({onAdd() { const d = document.createElement('div'); d.className = 'maplibregl-ctrl maplibregl-ctrl-group'; d.innerHTML = '<button type="button" class="plugin-5403"></button>'; return d; }, onRemove() {}}, 'top-left');
            window.end5403 = () => { m.remove(); el.remove(); css.remove(); };
        });
        const look = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('.plugin-5403')); return [s.backgroundImage.startsWith('url('), s.backgroundRepeat, s.backgroundSize, s.backgroundColor].join(); });
        await page.mouse.move(600, 600);
        const rest = await look();
        await page.hover('.plugin-5403');
        const hover = await look();
        await page.evaluate(() => document.querySelector('#icon-5403').classList.add('map-jr-dark'));
        const dark = await look();
        await page.evaluate(() => window.end5403());
        check('[main] maplibre-compat: the icon of a plugin button from a rule with one class shows at rest and under the pointer (#5403)',
            [rest, hover, dark].every(l => l.startsWith('true,no-repeat,70%')) && rest.endsWith('rgba(0, 0, 0, 0)') && new Set([rest, hover, dark]).size === 3, JSON.stringify({rest, hover, dark}));
    }
    // #5447: an element with the classes of MapLibre GL JS that the app puts into a corner itself is styled and takes clicks.
    if (mode === 'main') {
        const own = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:9'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: []}});
            const d = Object.assign(document.createElement('div'), {className: 'maplibregl-ctrl maplibregl-ctrl-group', innerHTML: '<button type="button">+</button>'});
            el.querySelector('.maplibregl-ctrl-top-right').append('text', d);
            await new Promise(r => requestAnimationFrame(r));
            const s = getComputedStyle(d), b = d.firstChild.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === d.firstChild;
            const out = {pointer: s.pointerEvents, background: s.backgroundColor, size: [b.width, b.height].join(), hit};
            m.remove(); el.remove();
            return out;
        });
        check('[main] maplibre-compat: an element that the app puts into a corner itself has the style of a control and takes clicks (#5447)',
            own.pointer === 'auto' && own.background === 'rgb(255, 255, 255)' && own.size === '32,32' && own.hit, JSON.stringify(own));
    }
    // #5455: the line height in a map of the compat entry is 20 px, as in MapLibre GL JS, also with a reset of the page. The scale, the
    // attribution and a map of the main API with a plugin keep theirs.
    if (mode === 'main') {
        const lines = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), ml = await import('/ml/maplibre-gl.mjs'), {createMap} = await import('/dist/map-jr-gl.js');
            ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const mlCss = document.head.appendChild(Object.assign(document.createElement('link'), {rel: 'stylesheet', href: '/ml/maplibre-gl.css'}));
            await new Promise(r => { mlCss.onload = r; });
            const style = {version: 8, sources: {}, layers: []}, html = 'one<br>two<br>three', out = {};
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px'}));
            // (WebKit gives 1.4 times 12 px as 16.799999px.)
            const height = el => el.querySelector('.maplibregl-popup-content').offsetHeight, line = el => `${+parseFloat(getComputedStyle(el).lineHeight).toFixed(3)}px`;
            const theirs = box(), t = new ml.Map({container: theirs, style, center: [0, 0], zoom: 2});
            new ml.Popup().setLngLat([0, 0]).setHTML(html).addTo(t);
            out.maplibre = height(theirs);
            t.remove(); theirs.remove(); mlCss.remove();
            const el = box(), m = new mod.Map({container: el, renderer: 'main', style, center: [0, 0], zoom: 2, attributionControl: {compact: false, customAttribution: 'credit'}});
            m.addControl(new mod.ScaleControl(), 'bottom-left');
            new mod.Popup().setLngLat([0, 0]).setHTML(html).addTo(m);
            await new Promise(r => m.once('load', r));
            out.ours = height(el);
            const reset = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: 'div{line-height:1}'}));
            out.reset = line(el);
            reset.remove();
            out.own = [line(el.querySelector('.maplibregl-ctrl-scale')), line(el.querySelector('.maplibregl-ctrl-attrib'))].join();
            m.remove(); el.remove();
            const main = box(), h = createMap(main, {renderer: 'main', style, plugins: [mod.plugin(() => {})]});
            out.main = [main.classList.contains('maplibregl-map'), line(main)].join();
            h.destroy(); main.remove();
            return out;
        });
        check('[main] maplibre-compat: a popup with three lines has the height of MapLibre GL JS, and the scale, the attribution and the main API keep their line height (#5455)',
            lines.maplibre === 90 && lines.ours === 90 && lines.reset === '20px' && lines.own === '13px,16.8px' && lines.main === 'true,15.6px', JSON.stringify(lines));
    }
    // GeolocateControl is an event emitter, as react-map-gl 8 expects (#194), with a mocked navigator.geolocation.
    if (mode === 'main') {
        const geo = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            let answer;
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: (ok, fail) => setTimeout(() => answer(ok, fail), 0)}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(String(a[0]));
            const gc = new mod.GeolocateControl({showAccuracyCircle: true});
            console.warn = warn;
            const notAdded = gc.trigger();
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            const events = [];
            for (const t of ['geolocate', 'error', 'outofmaxbounds', 'trackuserlocationstart', 'trackuserlocationend']) gc.on(t, e => events.push(t + ':' + (e.target === gc)));
            const onMap = [];
            m.on('geolocate', () => onMap.push('geolocate'));
            m.on('error', () => onMap.push('error'));
            const step = f => new Promise(r => { answer = (ok, fail) => { f(ok, fail); setTimeout(r, 0); }; });
            let s = step(ok => ok({coords: {longitude: 10, latitude: 20}, timestamp: 1}));
            // (The code that takes the position loads at the first click, #2861.)
            const first = new Promise(r => gc.once('geolocate', r)), triggered = gc.trigger();
            await s; await first;
            s = step((ok, fail) => fail({code: 1, message: 'denied'}));
            gc.trigger(); await s;
            m.setMaxBounds([[-5, -5], [5, 5]]);
            s = step(ok => ok({coords: {longitude: 50, latitude: 50}, timestamp: 2}));
            gc.trigger(); await s;
            const off = () => events.push('off');
            gc.once('geolocate', off);
            m.setMaxBounds(null);
            s = step(ok => ok({coords: {longitude: 1, latitude: 1}, timestamp: 3}));
            gc.trigger(); await s;
            s = step(ok => ok({coords: {longitude: 1, latitude: 1}, timestamp: 4}));
            gc.trigger(); await s;
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return {notAdded, triggered, events, onMap, warnings};
        });
        check('[main] maplibre-compat: GeolocateControl has on/once/trigger() and fires geolocate, error and outofmaxbounds on itself, fires no error on the map (#5456), and does not warn for showAccuracyCircle (#1721)',
            geo.notAdded === false && geo.triggered === true && geo.events.join() === 'geolocate:true,error:true,outofmaxbounds:true,geolocate:true,off,geolocate:true' && geo.onMap.join() === 'geolocate,geolocate,geolocate'
            && geo.warnings.length === 0, JSON.stringify(geo));
        // `onError` of the main API gets a denied location, which the compat entry fires on the control only (#5456).
        const denied = await page.evaluate(async () => {
            const {createMap} = await import('/dist/map-jr-gl.js'), {geolocate} = await import('/dist/controls.js');
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation'), errors = [];
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: (ok, fail) => setTimeout(() => fail(errors.length ? {code: 2, message: ''} : {code: 1, message: 'denied'}), 0)}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const map = createMap(el, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, renderer: 'main', attribution: false, controls: [geolocate()], onError: e => errors.push([e.message, e.cause?.code])});
            for (let i = 0; i < 100 && !el.querySelector('.map-jr-ctrl-geolocate'); i++) await new Promise(r => setTimeout(r, 50));
            // (The second click: no position, and a browser that gives no message for it, #5321.)
            for (const n of [1, 2]) {
                el.querySelector('.map-jr-ctrl-geolocate')?.click();
                for (let i = 0; i < 100 && errors.length < n; i++) await new Promise(r => setTimeout(r, 20));
            }
            map.destroy(); el.remove();
            if (real) delete navigator.geolocation;
            return errors;
        });
        check('[main] geolocate() of the main API: a denied location goes to onError (#5456), with the error of the browser as its cause, and never with an empty message (#5321)',
            denied.length === 2 && denied[0].join() === 'denied,1' && /^\[map-jr-gl\] E95321 /.test(denied[1][0]) && denied[1][1] === 2, JSON.stringify(denied));
        // Without `trackUserLocation`, the position of a click shows the dot and the accuracy circle, as in MapLibre GL JS (#5446).
        const once = {};
        for (const lib of ['ml', 'jr']) once[lib] = await page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation'), out = {};
            let answer = ok => ok({coords: {longitude: 3, latitude: 50, accuracy: 300}, timestamp: 1});
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: (ok, fail) => setTimeout(() => answer(ok, fail), 0)}});
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            for (const [name, options] of [['default', {}], ['no circle', {showAccuracyCircle: false}], ['no dot', {showUserLocation: false}]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
                const m = new mod.Map({container: el, ...(lib === 'jr' ? {renderer: 'main'} : {}), center: [0, 0], zoom: 2, style}), count = () => ['dot', 'accuracy-circle'].map(k => el.querySelectorAll('.maplibregl-user-location-' + k).length).join();
                const gc = new mod.GeolocateControl({...options, fitBoundsOptions: {maxZoom: 15, duration: 0}});
                m.addControl(gc);
                await new Promise(r => m.once('load', r));
                // (The first position also waits for the code of the control, which a slow runner can take seconds to load. 'none' waits 1 s for no element.)
                const wait = async want => { for (let i = 0; i < (want === 'none' ? 40 : 400) && count() !== want; i++) await new Promise(r => setTimeout(r, 25)); return count(); };
                answer = ok => ok({coords: {longitude: 3, latitude: 50, accuracy: 300}, timestamp: 1});
                gc.trigger();
                out[name] = [await wait(name === 'default' ? '1,1' : name === 'no circle' ? '1,0' : 'none')];
                if (name === 'default') {
                    const c = m.getCanvasContainer().getBoundingClientRect(), d = el.querySelector('.maplibregl-user-location-dot')?.getBoundingClientRect();
                    out.middle = d && [d.left + d.width / 2 - c.left, d.top + d.height / 2 - c.top].map(Math.round).join();
                    answer = (ok, fail) => fail({code: 2, message: 'unavailable'});
                    gc.trigger(); await new Promise(r => setTimeout(r, 200));
                    out.stale = !!el.querySelector('.maplibregl-user-location-dot-stale');
                    m.setMaxBounds([[-5, -5], [5, 5]]); answer = ok => ok({coords: {longitude: 50, latitude: 50, accuracy: 300}, timestamp: 2});
                    gc.trigger(); out[name].push(await wait('0,0'));
                }
                m.removeControl(gc); await new Promise(r => setTimeout(r, 50)); out[name].push(count());
                m.remove(); el.remove();
            }
            if (real) delete navigator.geolocation;
            return out;
        }, lib);
        check('[main] maplibre-compat: GeolocateControl without trackUserLocation shows the dot and the accuracy circle at the position, as MapLibre GL JS does (#5446)',
            // (MapLibre GL JS keeps an element with no size for a circle that is off, so only the default options are compared.)
            once.jr.default.join(' ') === '1,1 0,0 0,0' && once.ml.default.join(' ') === once.jr.default.join(' ') && once.jr.stale && once.ml.stale && once.jr.middle === '150,100'
            && once.jr['no circle'].join(' ') === '1,0 0,0' && once.jr['no dot'].join(' ') === '0,0 0,0', JSON.stringify(once));
        // Without `zoom`, the control fits the position with fitBounds and all of fitBoundsOptions: maxZoom and padding (#677, #1722).
        const fit = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: ok => setTimeout(() => ok({coords: {longitude: 3, latitude: 4}, timestamp: 1}), 0)}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(String(a[0]));
            const gc = new mod.GeolocateControl({fitBoundsOptions: {maxZoom: 9, linear: true, padding: {left: 100, top: 0, right: 0, bottom: 0}}});
            console.warn = warn;
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            gc.trigger();
            await new Promise(r => m.once('moveend', r));
            const zoom = m.getZoom(), lng = m.getCenter().lng;
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return {zoom, lng, warnings: warnings.filter(w => w.includes('GeolocateControl'))};
        });
        // padding.left 100 puts the position 50 px right of the middle, so the center is 50 px (at zoom 9) west of it.
        check('[main] maplibre-compat: GeolocateControl fits the position with fitBoundsOptions (maxZoom and padding), and warns for none of them',
            Math.abs(fit.zoom - 9) < 1e-6 && Math.abs(fit.lng - (3 - 50 * 360 / (512 * 512))) < 1e-3 && fit.warnings.length === 0, JSON.stringify(fit));
        // An accuracy of 5000 m and no fitBoundsOptions: the fitted box gives the zoom of MapLibre GL JS 6.17 (#1722).
        const acc = {};
        for (const lib of ['ml', 'jr']) acc[lib] = await page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: ok => setTimeout(() => ok({coords: {longitude: 3, latitude: 50, accuracy: 5000}, timestamp: 1}), 0)}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, ...(lib === 'jr' ? {renderer: 'main'} : {}), center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const gc = new mod.GeolocateControl({});
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            gc.trigger();
            await new Promise(r => m.once('moveend', r));
            const zoom = m.getZoom(), c = m.getCenter();
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return {zoom, lng: c.lng, lat: c.lat};
        }, lib);
        check('[main] maplibre-compat: GeolocateControl fits an accuracy of 5000 m to the zoom of MapLibre GL JS',
            acc.ml.zoom < 15 && Math.abs(acc.jr.zoom - acc.ml.zoom) < 0.01 && Math.abs(acc.jr.lng - acc.ml.lng) < 1e-4 && Math.abs(acc.jr.lat - acc.ml.lat) < 1e-4, JSON.stringify(acc));
        // zoomToUserAccuracy: false keeps the zoom and moves to the position with easeTo (linear) or flyTo, as MapLibre GL JS 6.17 does (#1893).
        const keep = {};
        for (const lib of ['ml', 'jr']) for (const linear of [true, false]) keep[lib + linear] = await page.evaluate(async ([lib, linear]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition: ok => setTimeout(() => ok({coords: {longitude: 3, latitude: 50, accuracy: 5000}, timestamp: 1}), 0)}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, ...(lib === 'jr' ? {renderer: 'main'} : {}), center: [0, 0], zoom: 4, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const warnings = [], warn = console.warn, called = [];
            console.warn = (...a) => warnings.push(String(a[0]));
            for (const k of ['easeTo', 'flyTo', 'fitBounds']) { const f = m[k]; m[k] = function (...a) { called.push(k); return f.apply(this, a); }; }
            const gc = new mod.GeolocateControl({zoomToUserAccuracy: false, fitBoundsOptions: {linear, duration: 50}});
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            gc.trigger();
            await new Promise(r => m.once('moveend', r));
            console.warn = warn;
            const zoom = m.getZoom(), c = m.getCenter();
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return {zoom, lng: c.lng, lat: c.lat, first: called[0], warnings: warnings.filter(w => w.includes('map-jr-gl'))};
        }, [lib, linear]);
        check('[main] maplibre-compat: GeolocateControl with zoomToUserAccuracy false keeps the zoom and moves with easeTo or flyTo as MapLibre GL JS does',
            [true, false].every(l => keep['ml' + l].first === keep['jr' + l].first && Math.abs(keep['jr' + l].zoom - keep['ml' + l].zoom) < 1e-6 && Math.abs(keep['jr' + l].zoom - 4) < 1e-6
                && Math.abs(keep['jr' + l].lng - 3) < 1e-4 && Math.abs(keep['jr' + l].lat - 50) < 1e-4 && keep['jr' + l].warnings.length === 0), JSON.stringify(keep));
        // The accuracy circle of trackUserLocation (#1721): an accuracy of 500 m at latitude 50 gives the diameter of MapLibre GL JS 6.17 at two zooms.
        const circle = {};
        for (const lib of ['ml', 'jr']) circle[lib] = await page.evaluate(async lib => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            let ok;
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition() {}, watchPosition: a => { ok = a; return 3; }, clearWatch() {}}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, ...(lib === 'jr' ? {renderer: 'main'} : {}), center: [3, 50], zoom: 12, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const gc = new mod.GeolocateControl({trackUserLocation: true, fitBoundsOptions: {maxZoom: 12, linear: true, duration: 0}});
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            const b = el.querySelector('button.maplibregl-ctrl-geolocate');
            // One click: the tracking code loads on demand, and a second click before it has loaded turns tracking off again.
            b.click();
            for (let i = 0; i < 100 && !ok; i++) await new Promise(r => setTimeout(r, 20));
            ok?.({coords: {longitude: 3, latitude: 50, accuracy: 500}, timestamp: 1});
            const size = async z => {
                m.jumpTo({center: [3, 50], zoom: z});
                await new Promise(r => setTimeout(r, 50));
                const c = el.querySelector('.maplibregl-user-location-accuracy-circle');
                return c ? parseFloat(c.style.width) : 0;
            };
            const out = {called: !!ok, z12: await size(12), z14: await size(14), jrClass: !!el.querySelector('.map-jr-user-location-accuracy-circle')};
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return out;
        }, lib);
        check('[main] maplibre-compat: GeolocateControl with trackUserLocation draws the accuracy circle at the size of MapLibre GL JS at zooms 12 and 14 (#1721)',
            circle.ml.z12 > 10 && Math.abs(circle.jr.z12 - circle.ml.z12) < 0.5 && Math.abs(circle.jr.z14 - circle.ml.z14) < 0.5 && circle.jr.z14 > 3 * circle.jr.z12 && circle.jr.jrClass, JSON.stringify(circle));
        // trackUserLocation (#42): the states and events of MapLibre GL JS 6.17, the dot, and clearWatch, with a mocked watchPosition.
        const track = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const real = Object.getOwnPropertyDescriptor(Navigator.prototype, 'geolocation');
            let ok, fail, cleared = 0;
            Object.defineProperty(navigator, 'geolocation', {configurable: true, value: {getCurrentPosition() {}, watchPosition: (a, b) => { ok = a; fail = b; return 7; }, clearWatch: id => { cleared = id; }}});
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const gc = new mod.GeolocateControl({trackUserLocation: true});
            m.addControl(gc);
            await new Promise(r => m.once('load', r));
            const events = [], b = el.querySelector('button.maplibregl-ctrl-geolocate');
            for (const t of ['geolocate', 'error', 'trackuserlocationstart', 'trackuserlocationend', 'userlocationfocus', 'userlocationlostfocus']) gc.on(t, () => events.push(t));
            const cls = () => [...b.classList].filter(c => c.startsWith('maplibregl-ctrl-geolocate-')).join(' ') || 'off';
            const idle = () => new Promise(r => { const t = () => m.isMoving() ? setTimeout(t, 50) : r(); setTimeout(t, 50); });
            const states = [];
            // The code of tracking loads at the first click (geolocate-track.ts), so each click acts after a task.
            const press = async () => { b.click(); for (let i = 0; i < 100 && !ok; i++) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 0)); };
            await press(); states.push(cls());
            ok({coords: {longitude: 10, latitude: 20, accuracy: 5}, timestamp: 1}); states.push(cls());
            await idle();
            const centred = Math.round(m.getCenter().lng) === 10;
            const dot = !!el.querySelector('.maplibregl-user-location-dot');
            m.jumpTo({center: [0, 0]}); await idle(); states.push(cls());
            ok({coords: {longitude: 11, latitude: 20, accuracy: 5}, timestamp: 2}); await idle();
            const stayed = Math.round(m.getCenter().lng) === 0;
            await press(); states.push(cls());
            // The flight back from zoom 15 (the default maxZoom of fitBoundsOptions) can take more than 3 s.
            for (let i = 0; i < 200 && Math.round(m.getCenter().lng) !== 11; i++) await new Promise(r => setTimeout(r, 50));
            const back = Math.round(m.getCenter().lng) === 11;
            await press(); states.push(cls());
            const dotGone = !el.querySelector('.maplibregl-user-location-dot');
            m.remove(); el.remove();
            if (real) delete navigator.geolocation;
            return {states, events, centred, dot, stayed, back, dotGone, cleared};
        });
        check('[main] maplibre-compat: GeolocateControl with trackUserLocation follows the position, goes to the background when the map moves, and turns off with the events of MapLibre GL JS',
            track.states.join() === 'maplibregl-ctrl-geolocate-waiting,maplibregl-ctrl-geolocate-active,maplibregl-ctrl-geolocate-background,maplibregl-ctrl-geolocate-active,off'
            && track.events.join() === 'trackuserlocationstart,geolocate,trackuserlocationend,userlocationlostfocus,geolocate,trackuserlocationstart,userlocationfocus,trackuserlocationend'
            && track.centred && track.dot && track.stayed && track.back && track.dotGone && track.cleared === 7, JSON.stringify(track));
    }
    // #254: members and exports that Vue wrappers and apps read on the compat entry.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.MapLibreMap({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const marker = new mod.Marker().setLngLat([3, 4]), before = marker._map;
            marker.addTo(m);
            const fc = new mod.FullscreenControl(), nav = new mod.NavigationControl(), events = [];
            m.addControl(fc); m.addControl(nav); m.removeControl(nav);
            fc.on('fullscreenstart', e => events.push('start:' + (e.target === fc))); fc.on('fullscreenend', () => events.push('end'));
            const set = v => { Object.defineProperty(document, 'fullscreenElement', {configurable: true, get: () => v}); document.dispatchEvent(new Event('fullscreenchange')); };
            set(el); set(null); delete document.fullscreenElement;
            const p = mod.Point.convert([3, 4]);
            const out = {sameMap: mod.MapLibreMap === mod.Map && mod.default.MapLibreMap === mod.Map && mod.default.Point === mod.Point, before: before === undefined, map: marker._map === m, lngLat: marker._lngLat.toArray().join(),
                controls: m._controls.map(c => c.constructor.name).join(), controlFc: m._controls.includes(fc) && !m._controls.includes(nav), version: m.version === mod.getVersion() && [m.version, mod.libraryVersion].join(), events: events.join(),
                point: [p.mag(), p.add({x: 1, y: 1}).x, p.sub(new mod.Point(1, 1)).y, p.mult(2).x, p.div(2).y, p.dist({x: 0, y: 0}), p.equals(p.clone()), p.round().x].join()};
            m.remove(); el.remove();
            return out;
        });
        check('[main] maplibre-compat: Marker._map/_lngLat, Map._controls/version, FullscreenControl events, Point and MapLibreMap exist (#254)',
            r.sameMap && r.before && r.map && r.lngLat === '3,4' && r.controlFc && r.version && r.events === 'start:true,end'
            && r.point === '5,4,3,6,2,5,true,3', JSON.stringify(r));
        // `map.version` and `getVersion()` give the version of MapLibre GL JS that the entry follows, which plugins compare, and `libraryVersion` that of this library (#5405).
        const versions = [versionOf('../../node_modules/maplibre-gl/package.json'), versionOf('../../package.json')].join();
        check('[main] maplibre-compat: map.version and getVersion() are the version of the installed maplibre-gl, and libraryVersion is the version of this library (#5405)', r.version === versions, `${r.version} against ${versions}`);
    }
    if (mode === 'main') {
        // #42: the option `locale` of the compat entry names the controls and the hint of cooperativeGestures with the
        // keys of MapLibre GL JS; a key that is missing keeps MapLibre's English text. Without the Fullscreen API
        // (Safari on iPhone), FullscreenControl falls back to the class `maplibregl-pseudo-fullscreen`.
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            // (An own property hides the Fullscreen API of the prototype, as on an iPhone.)
            el.requestFullscreen = undefined;
            const locale = {'NavigationControl.ZoomIn': 'Zoom avant', 'FullscreenControl.Enter': 'Plein écran', 'FullscreenControl.Exit': 'Quitter le plein écran',
                'ScaleControl.Kilometers': 'kilomètres', 'AttributionControl.ToggleAttribution': 'Attributions', 'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + molette', 'CooperativeGesturesHandler.MacHelpText': '⌘ + molette', 'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts',
                'Popup.Close': 'Fermer', 'Marker.Title': 'Repère', 'Map.Title': 'Carte'};
            const m = new mod.Map({container: el, renderer: 'main', locale, cooperativeGestures: true, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const nav = new mod.NavigationControl(), scale = new mod.ScaleControl(), fc = new mod.FullscreenControl(), events = [];
            m.addControl(nav); m.addControl(scale); m.addControl(fc);
            fc.on('fullscreenstart', () => events.push('start')); fc.on('fullscreenend', () => events.push('end'));
            await new Promise(res => m.once('load', res));
            await wait(100);
            const q = s => el.querySelector(s), fb = q('.maplibregl-ctrl-fullscreen');
            const shrink = () => fb.classList.contains('maplibregl-ctrl-shrink') + '/' + fb.classList.contains('map-jr-ctrl-shrink') + '/' + fb.classList.contains('maplibregl-ctrl-fullscreen');
            const out = {shrinkBefore: shrink(), zoomIn: q('.maplibregl-ctrl-zoom-in').title, zoomOut: q('.maplibregl-ctrl-zoom-out').title, compass: q('.maplibregl-ctrl-compass').title,
                scale: q('.maplibregl-ctrl-scale').textContent, attrib: q('.maplibregl-ctrl-attrib-button')?.getAttribute('aria-label'), enter: fb.title, uiString: m._getUIString('Popup.Missing')};
            // The close button of Popup and the name of Marker take the locale when they are added to the map.
            const marker = new mod.Marker().setLngLat([0, 0]).addTo(m), popup = new mod.Popup().setLngLat([0, 0]).setText('x').addTo(m);
            out.marker = marker.getElement().getAttribute('aria-label'); out.close = popup.getElement().querySelector('.maplibregl-popup-close-button')?.getAttribute('aria-label');
            // The popup has the look of MapLibre GL JS: corners, padding, shadow, and a close button of the size of its text (#2941).
            const pc = getComputedStyle(popup.getElement().querySelector('.maplibregl-popup-content')), pb = getComputedStyle(popup.getElement().querySelector('.maplibregl-popup-close-button'));
            out.popupLook = [pc.borderTopLeftRadius, pc.padding, pc.boxShadow, pc.fontSize, pb.top, pb.right, pb.backgroundColor].join('|');
            popup.remove(); marker.remove();
            m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY: -100, clientX: 150, clientY: 100, bubbles: true, cancelable: true}));
            out.hint = q('.maplibregl-cooperative-gesture-screen')?.textContent;
            fb.click();
            out.pseudo = el.classList.contains('maplibregl-pseudo-fullscreen') && el.classList.contains('map-jr-pseudo-fullscreen');
            out.position = getComputedStyle(el).position;
            out.exit = fb.title; out.pressed = fb.getAttribute('aria-pressed'); out.shrinkFull = shrink();
            // As in MapLibre GL JS, cooperativeGestures is off while the map fills the screen, and on again after.
            out.gesturesFull = m.cooperativeGestures.isEnabled();
            fb.click();
            out.gesturesAfter = m.cooperativeGestures.isEnabled();
            out.shrinkAfter = shrink(); out.after = el.className.includes('pseudo-fullscreen'); out.enterAgain = fb.title; out.events = events.join();
            out.warnings = warnings.filter(w => /locale/.test(w));
            console.warn = warn;
            out.canvasLabel = m.getCanvas().getAttribute('aria-label');
            m.remove(); el.remove();
            // A map of the main API keeps its own English names.
            const core = await import('/dist/map-jr-gl.js');
            const el2 = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const {navigation} = await import('/dist/controls.js');
            const m2 = core.createMap(el2, {style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}, controls: [navigation()]});
            for (let i = 0; i < 50 && !el2.querySelector('.map-jr-ctrl-compass'); i++) await wait(100);
            out.coreCompass = el2.querySelector('.map-jr-ctrl-compass')?.title;
            out.coreCanvasLabel = m2.getCanvas?.().getAttribute('aria-label') ?? el2.querySelector('canvas')?.getAttribute('aria-label');
            m2.destroy(); el2.remove();
            return out;
        });
        check('[main] maplibre-compat: locale names the controls and the hint of cooperativeGestures; Popup and Marker take it; FullscreenControl falls back to pseudo fullscreen without the Fullscreen API and turns off cooperativeGestures there (#42)',
            r.zoomIn === 'Zoom avant' && r.zoomOut === 'Zoom out' && r.compass === 'Reset bearing to north' && /kilomètres$/.test(r.scale) && r.attrib === 'Attributions'
            && r.enter === 'Plein écran' && r.uiString === undefined && r.marker === 'Repère' && r.close === 'Fermer' && r.gesturesFull === false && r.gesturesAfter === true && ['Ctrl + molette', '⌘ + molette', 'Deux doigts'].includes(r.hint)
            && r.pseudo && r.position === 'fixed' && r.exit === 'Quitter le plein écran' && r.pressed === 'true' && !r.after && r.enterAgain === 'Plein écran' && r.events === 'start,end'
            && r.canvasLabel === 'Carte' && r.coreCanvasLabel === 'Map'
            && r.warnings.length === 0 && r.coreCompass === 'Reset bearing to north', JSON.stringify(r));
        check('[main] maplibre-compat: the popup has the look of MapLibre GL JS, not of the main API (#2941)',
            r.popupLook === '3px|15px 10px|rgba(0, 0, 0, 0.1) 0px 1px 2px 0px|12px|0px|0px|rgba(0, 0, 0, 0)', r.popupLook);
        // As in MapLibre GL JS, the button has the class `maplibregl-ctrl-shrink` while the map fills the screen (#1716).
        check('[main] maplibre-compat: the FullscreenControl button has the class ctrl-shrink exactly while the map fills the screen (#1716)',
            r.shrinkBefore === 'false/false/true' && r.shrinkFull === 'true/true/false' && r.shrinkAfter === 'false/false/true', JSON.stringify(r));
    }
    if (mode === 'main') {
        // #1723: as in MapLibre GL JS, the option `container` of FullscreenControl is the element that goes fullscreen,
        // with the Fullscreen API and with the pseudo fullscreen.
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(String(a[0]));
            const outer = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const el = outer.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const requested = [];
            outer.requestFullscreen = function () { requested.push(this === outer ? 'outer' : 'other'); return Promise.resolve(); };
            el.requestFullscreen = () => { requested.push('map'); return Promise.resolve(); };
            const fc = new mod.FullscreenControl({container: outer}), events = [];
            fc.on('fullscreenstart', () => events.push('start')); fc.on('fullscreenend', () => events.push('end'));
            m.addControl(fc);
            const fb = el.querySelector('.map-jr-ctrl-fullscreen');
            fb.click();
            const set = v => { Object.defineProperty(document, 'fullscreenElement', {configurable: true, get: () => v}); document.dispatchEvent(new Event('fullscreenchange')); };
            set(el); const afterMap = events.join(); set(outer); set(null); delete document.fullscreenElement;
            const out = {requested: requested.join(), afterMap, events: events.join()};
            m.removeControl(fc);
            // The pseudo fullscreen puts the class on the element of `container`, and removing the control takes it off.
            const pc = new mod.FullscreenControl({container: outer, pseudo: true});
            m.addControl(pc);
            el.querySelector('.map-jr-ctrl-fullscreen').click();
            out.pseudoOuter = outer.classList.contains('map-jr-pseudo-fullscreen') && outer.classList.contains('maplibregl-pseudo-fullscreen');
            out.pseudoMap = el.classList.contains('map-jr-pseudo-fullscreen');
            m.removeControl(pc);
            out.pseudoRemoved = !outer.className.includes('pseudo-fullscreen');
            console.warn = warn;
            out.warnings = warnings.filter(w => /FullscreenControl/.test(w));
            m.remove(); outer.remove();
            return out;
        });
        check('[main] maplibre-compat: FullscreenControl puts the element of its option container into fullscreen and pseudo fullscreen, without a warning (#1723)',
            r.requested === 'outer' && r.afterMap === '' && r.events === 'start,end' && r.pseudoOuter && !r.pseudoMap && r.pseudoRemoved && r.warnings.length === 0, JSON.stringify(r));
    }
    if (mode === 'main') {
        // #684: with `pseudo: true`, the wheel alone zooms the map while it fills the window, because cooperativeGestures
        // is off then, as in MapLibre GL JS. Before and after, the wheel alone only shows the hint.
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(res => setTimeout(res, ms));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', cooperativeGestures: true, center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(res => m.once('load', res));
            m.addControl(new mod.FullscreenControl({pseudo: true}));
            const wheel = async () => {
                const z = m.getZoom();
                const box = el.getBoundingClientRect();
                m.getCanvas().dispatchEvent(new WheelEvent('wheel', {deltaY: -100, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, bubbles: true, cancelable: true}));
                for (let i = 0; i < 20 && m.getZoom() === z; i++) await wait(50);
                await wait(300);
                return +(m.getZoom() - z).toFixed(2);
            };
            const fb = el.querySelector('.map-jr-ctrl-fullscreen');
            const out = {before: await wheel()};
            fb.click();
            out.full = el.classList.contains('map-jr-pseudo-fullscreen');
            out.during = await wheel();
            fb.click();
            out.after = await wheel();
            m.remove(); el.remove();
            return out;
        });
        check('[main] maplibre-compat: FullscreenControl with pseudo: true turns cooperativeGestures off, so the wheel alone zooms the map while it fills the window (#684)',
            r.full && r.before === 0 && r.during > 0 && r.after === 0, JSON.stringify(r));
    }
}
