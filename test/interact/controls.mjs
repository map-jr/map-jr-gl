// The checks of the class names of MapLibre GL JS, control buttons and corners, the development errors of a style,
// validate, LogoControl, TerrainControl. test/interact.mjs runs them in each renderer, on the page of the demo
// (see docs/development.md).
import {check} from './setup.mjs';

export default async function controls({page, mode}) {
    // Class names of MapLibre GL JS: stylesheets and end-to-end tests written for that library select by them.
    if (mode === 'main') {
        const names = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:1000'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            for (const control of [new mod.NavigationControl(), new mod.FullscreenControl(), new mod.GeolocateControl(), new mod.TerrainControl({source: 'none'}), new mod.ScaleControl()]) m.addControl(control);
            new mod.Marker().setLngLat([0, 0]).setPopup(new mod.Popup().setText('A popup')).addTo(m).togglePopup();
            await new Promise(r => m.once('load', r));
            const expected = ['div.maplibregl-map', 'canvas.maplibregl-canvas', '.maplibregl-ctrl-top-right', '.maplibregl-ctrl-bottom-right',
                '.maplibregl-ctrl.maplibregl-ctrl-group', 'button.maplibregl-ctrl-zoom-in', 'button.maplibregl-ctrl-zoom-out', 'button.maplibregl-ctrl-compass', 'button.maplibregl-ctrl-fullscreen',
                'button.maplibregl-ctrl-geolocate', 'button.maplibregl-ctrl-terrain', '.maplibregl-ctrl.maplibregl-ctrl-scale', '.maplibregl-ctrl.maplibregl-ctrl-attrib', '.maplibregl-ctrl-attrib-inner',
                'button.maplibregl-ctrl-attrib-button', '.maplibregl-marker', '.maplibregl-popup', '.maplibregl-popup-content', '.maplibregl-popup-tip', 'button.maplibregl-popup-close-button'];
            const missing = expected.filter(selector => !el.matches(selector) && !el.querySelector(selector));
            const canvasInMap = m.getCanvas().matches('.maplibregl-map > .maplibregl-canvas');
            m.remove();
            const left = el.classList.contains('maplibregl-map');
            el.remove();
            return {missing, canvasInMap, left};
        });
        check('[main] maplibre-compat: the container, the canvas, the controls, their buttons, markers and popups have their maplibregl-* class names, and remove() takes the name from the container',
            names.missing.length === 0 && names.canvasInMap && !names.left, JSON.stringify(names));
        // #4571: with no attributionControl, the credits of a compat map are compact and open at the start at every width,
        // as in MapLibre GL JS 6.21 (`compact: true` is its default); `attributionControl: {}` and a map of the main API keep the 640-px rule.
        const wide = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), compat = await import('/dist/map-jr-gl-maplibre-compat.js');
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:300px'}));
            const els = [box(), box(), box()];
            const maps = [new compat.Map({container: els[0], renderer: 'main', style, center: [0, 0], zoom: 2, attributionControl: {customAttribution: 'Credits'}}),
                new compat.Map({container: els[1], renderer: 'main', style, center: [0, 0], zoom: 2})];
            const host = lib.createMap(els[2], {renderer: 'main', style, initialView: {center: [0, 0], zoom: 2}, attribution: {customAttribution: 'Credits'}});
            await Promise.all(maps.map(m => new Promise(r => m.once('load', r))));
            await new Promise(r => setTimeout(r, 300));
            const state = el => { const a = el.querySelector('.map-jr-ctrl-attrib'); return a ? [a.classList.contains('map-jr-compact'), a.classList.contains('map-jr-compact-show'), a.classList.contains('maplibregl-compact')] : null; };
            const out = {empty: state(els[0]), none: state(els[1]), host: state(els[2])};
            maps.forEach(m => m.remove()); host.destroy(); els.forEach(el => el.remove());
            return out;
        });
        check('[main] maplibre-compat: with no attributionControl, the credits of an 800-px map are compact and open, as in MapLibre GL JS; {} and the main API keep the 640-px rule (#4571)',
            String(wide.none) === 'true,true,true' && String(wide.empty) === 'false,false,false' && String(wide.host) === 'false,false,false', JSON.stringify(wide));
        // #722: the names of MapLibre GL JS are per map. A map of the main API and a compat map on the same page: only the
        // elements of the compat map have them, also those made after the start (a popup, the geolocate dot, a state class).
        const two = await page.evaluate(async () => {
            const lib = await import('/dist/map-jr-gl.js'), compat = await import('/dist/map-jr-gl-maplibre-compat.js'), c = await import('/dist/controls.js');
            const box = left => document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${left}px;top:0;width:300px;height:200px;z-index:1000`}));
            const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]};
            const elA = box(0), elB = box(310);
            const host = lib.createMap(elA, {renderer: 'main', style, initialView: {center: [0, 0], zoom: 2}, cooperativeGestures: true, attribution: {customAttribution: 'Credits', compact: true},
                controls: [c.navigation(), c.scale(), c.fullscreen(), c.geolocate(), c.globe(), c.custom({key: 'own', element: Object.assign(document.createElement('div'), {textContent: 'own'})})]});
            const m = new compat.Map({container: elB, renderer: 'main', style, center: [0, 0], zoom: 2, cooperativeGestures: true, attributionControl: {customAttribution: 'Credits', compact: true}});
            for (const control of [new compat.NavigationControl(), new compat.ScaleControl(), new compat.FullscreenControl(), new compat.GeolocateControl(), new compat.GlobeControl()]) m.addControl(control);
            new compat.Marker().setLngLat([0, 0]).setPopup(new compat.Popup().setText('A popup')).addTo(m).togglePopup();
            host.overlay(Object.assign(document.createElement('div'), {textContent: 'A marker'}), {lngLat: [0, 0]});
            host.overlay(Object.assign(document.createElement('div'), {textContent: 'A popup'}), {lngLat: [10, 0], popup: true, onClose() {}});
            await new Promise(r => m.once('load', r));
            for (let i = 0; i < 50 && !(elA.querySelector('.map-jr-ctrl-compass') && elA.querySelector('.map-jr-popup')); i++) await new Promise(r => setTimeout(r, 100));
            // Elements and classes that come later: the expanded credits, and the class of the globe button.
            for (const el of [elA, elB]) { el.querySelector('.map-jr-ctrl-attrib-button')?.click(); el.querySelector('.map-jr-ctrl-globe')?.click(); }
            await new Promise(r => setTimeout(r, 300));
            const names = el => [el, ...el.querySelectorAll('*')].flatMap(e => [...e.classList].filter(n => n.startsWith('maplibregl-')));
            const out = {main: [...new Set(names(elA))], compat: names(elB).length, mainJr: elA.querySelectorAll('.map-jr-ctrl-globe-enabled,.map-jr-ctrl-attrib,.map-jr-popup,.map-jr-marker,.map-jr-ctrl-compass').length,
                compatPairs: ['ctrl-globe-enabled', 'ctrl-attrib', 'popup', 'marker', 'ctrl-compass', 'ctrl-top-right', 'map', 'cooperative-gesture-screen', 'ctrl-scale'].filter(n => !elB.querySelector(`.maplibregl-${n}.map-jr-${n}`) && !elB.matches(`.maplibregl-${n}`))};
            host.destroy(); m.remove(); elA.remove(); elB.remove();
            return out;
        });
        check('[main] a map of the main API has no maplibregl-* class name, and a compat map on the same page has them next to the map-jr-* names (#722)',
            two.main.length === 0 && two.mainJr === 5 && two.compat > 20 && two.compatPairs.length === 0, JSON.stringify(two));
    }
    // Each button has a span maplibregl-ctrl-icon, and a page that sets a background-image on it sees that image in place of the library's icon (#758).
    if (mode === 'main') {
        const icons = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const css = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: '.icon758 .maplibregl-ctrl button.maplibregl-ctrl-zoom-in .maplibregl-ctrl-icon,.icon758 .maplibregl-ctrl-compass .maplibregl-ctrl-icon{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27/%3E")}'}));
            const run = async (styled) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px', className: styled ? 'icon758' : ''}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
                m.addControl(new mod.NavigationControl());
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                m.setBearing(30);
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const out = ['zoom-in', 'zoom-out', 'compass'].map(n => {
                    const span = el.querySelector(`.maplibregl-ctrl-${n} > .maplibregl-ctrl-icon`);
                    return span && {image: getComputedStyle(span).backgroundImage !== 'none', svg: getComputedStyle(span.querySelector('svg')).color, w: span.offsetWidth, turn: span.style.transform};
                });
                m.remove(); el.remove();
                return out;
            };
            const r = {plain: await run(false), styled: await run(true)};
            css.remove();
            // A stylesheet that arrives after the control is added still replaces the icon (#770), also for a control that was
            // removed and added again (#5325).
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px', className: 'icon758'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const nav = new mod.NavigationControl();
            m.addControl(nav);
            m.removeControl(nav);
            m.addControl(nav);
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            const late = document.head.appendChild(Object.assign(document.createElement('style'), {textContent: css.textContent}));
            const span = el.querySelector('.maplibregl-ctrl-zoom-in > .maplibregl-ctrl-icon');
            for (let i = 0; i < 50 && getComputedStyle(span.querySelector('svg')).color !== 'rgba(0, 0, 0, 0)'; i++) await new Promise(r => requestAnimationFrame(r));
            r.late = getComputedStyle(span.querySelector('svg')).color;
            late.remove();
            m.remove(); el.remove();
            return r;
        });
        const hidden = c => c === 'rgba(0, 0, 0, 0)';
        check('[main] maplibre-compat: the navigation buttons have a span maplibregl-ctrl-icon; a page background-image on it, also one that loads after the control, replaces the icon of the library, the compass span turns with the bearing, and without such CSS the icons show',
            icons.plain.every(i => i && !i.image && !hidden(i.svg) && i.w > 0) && icons.styled[0]?.image && hidden(icons.styled[0].svg) && !hidden(icons.styled[1]?.svg) && icons.styled[2]?.image && hidden(icons.styled[2].svg) && /rotate\(-30deg\)/.test(icons.styled[2].turn) && !icons.plain[2].turn && hidden(icons.late), JSON.stringify(icons));
    }
    // A control added without a position goes to the corner that MapLibre GL JS uses for it (#257).
    if (mode === 'main') {
        const corners = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            const controls = {NavigationControl: new mod.NavigationControl(), GeolocateControl: new mod.GeolocateControl(), FullscreenControl: new mod.FullscreenControl(), TerrainControl: new mod.TerrainControl({source: 'none'}),
                GlobeControl: new mod.GlobeControl(), ScaleControl: new mod.ScaleControl(), AttributionControl: new mod.AttributionControl(), LogoControl: new mod.LogoControl()};
            const found = {};
            for (const [name, c] of Object.entries(controls)) {
                const before = new Set(el.querySelectorAll('*'));
                m.addControl(c);
                const added = [...el.querySelectorAll('*')].find(n => !before.has(n));
                const corner = added?.parentElement?.className.match(/ctrl-((top|bottom)-(left|right))/);
                found[name] = corner ? corner[1] : 'none';
            }
            m.remove(); el.remove();
            return found;
        });
        const want = {NavigationControl: 'top-right', GeolocateControl: 'top-right', FullscreenControl: 'top-right', TerrainControl: 'top-right', GlobeControl: 'top-right', ScaleControl: 'bottom-left', AttributionControl: 'bottom-right', LogoControl: 'bottom-left'};
        check('[main] maplibre-compat: each control class added without a position goes to the corner that MapLibre GL JS uses', JSON.stringify(corners) === JSON.stringify(want), JSON.stringify(corners));
    }
    // addLayer with a layer type that the library does not draw warns once for each type, as a loaded style does (#1140).
    // (The first layer is refused for its id, and the type still warns for the next one.)
    if (mode === 'main') {
        const unknown = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const warnings = [], warn = console.warn;
            let afterRefused;
            m.on('error', () => {}); // (the refusal of the duplicate id is an error event; handled, it is no page error)
            console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
            try {
                m.addLayer({id: 'bg', type: 'no-such-type'}); afterRefused = warnings.length; m.addLayer({id: 'a', type: 'no-such-type'}); m.addLayer({id: 'b', type: 'no-such-type'}); m.addLayer({id: 'c', type: 'background'});
            } finally { console.warn = warn; }
            m.remove(); el.remove();
            return {afterRefused, warnings: warnings.filter(w => w.startsWith('[map-jr-gl] E1593 '))};
        });
        check('[main] maplibre-compat: addLayer with an unknown layer type warns once for the type, as a loaded style does',
            unknown.afterRefused === 0 && unknown.warnings.length === 1 && unknown.warnings[0] === '[map-jr-gl] E1593 https://map-jr.org/e/1593 type="no-such-type"', JSON.stringify(unknown));
    }
    // An expression whose ["zoom"] MapLibre GL JS rejects fires `error` with MapLibre's text in the development build, once
    // for each layer, property and value, and the map still draws it (#1087). The production build fires none.
    if (mode === 'main') {
        const zoom = await page.evaluate(async () => {
            const out = {};
            for (const file of ['map-jr-gl-maplibre-compat.dev.js', 'map-jr-gl-maplibre-compat.js']) {
                const mod = await import('/dist/' + file);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const curve = ['interpolate', ['linear'], ['zoom'], 0, 1, 10, 5];
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-radius': ['*', 2, curve]}}]}});
                const errors = [];
                m.on('error', e => errors.push(e.error.message));
                await new Promise(r => m.once('load', r));
                m.setPaintProperty('c', 'circle-opacity', ['/', ['zoom'], 10]);
                m.setPaintProperty('c', 'circle-blur', ['case', ['has', 'a'], curve, curve]);
                m.setPaintProperty('c', 'circle-stroke-width', curve);
                m.setPaintProperty('c', 'circle-color', 'red');
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: the development build fires error with the text of"')), 30000); });
                out[file] = {errors, radius: m.getPaintProperty('c', 'circle-radius')?.[0]};
                m.remove(); el.remove();
            }
            return out;
        });
        const dev = zoom['map-jr-gl-maplibre-compat.dev.js'], prod = zoom['map-jr-gl-maplibre-compat.js'];
        const nested = '"zoom" expression may only be used as input to a top-level "step" or "interpolate" expression.', one = 'Only one zoom-based "step" or "interpolate" subexpression may be used in an expression.';
        check('[main] maplibre-compat: the development build fires error with the text of MapLibre GL JS for a nested, repeated or bare ["zoom"], once each, and keeps the value; the production build fires none',
            dev.errors.length === 3 && dev.errors[0].startsWith(`[map-jr-gl] E1057 layers.c.paint.circle-radius: ${nested}`) && dev.errors[1].startsWith(`[map-jr-gl] E1057 layers.c.paint.circle-opacity: ${nested}`) && dev.errors[2].startsWith(`[map-jr-gl] E1057 layers.c.paint.circle-blur: ${one}`)
            && dev.radius === '*' && prod.errors.length === 0, JSON.stringify(zoom));
    }
    // A paint or layout property that the style specification does not have for the type of the layer fires `error` with
    // MapLibre's text ("unknown property") in the development build, once for each layer and property, also when
    // setPaintProperty sets it. The production build fires none (#1139).
    if (mode === 'main') {
        const unknown = await page.evaluate(async () => {
            const out = {};
            for (const file of ['map-jr-gl-maplibre-compat.dev.js', 'map-jr-gl-maplibre-compat.js']) {
                const mod = await import('/dist/' + file);
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
                const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-colour': 'red'}}]}});
                const errors = [];
                m.on('error', e => errors.push(e.error.message));
                await new Promise(r => m.once('load', r));
                m.setPaintProperty('c', 'circle-opacityy', 0.5);
                m.setPaintProperty('c', 'circle-radius', 3);
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: the development build fires error with unknown"')), 30000); });
                out[file] = errors;
                m.remove(); el.remove();
            }
            return out;
        });
        const dev = unknown['map-jr-gl-maplibre-compat.dev.js'], prod = unknown['map-jr-gl-maplibre-compat.js'];
        check('[main] maplibre-compat: the development build fires error with "unknown property" and the nearest name for a property that the layer type does not have, once each; the production build fires none',
            dev.length === 2 && dev[0].startsWith('[map-jr-gl] E11139 layers.c.paint.circle-colour: unknown property "circle-colour".') && dev[0].endsWith('Write "circle-color".')
            && dev[1].startsWith('[map-jr-gl] E11139 layers.c.paint.circle-opacityy: unknown property "circle-opacityy".') && dev[1].endsWith('Write "circle-opacity".') && prod.length === 0, JSON.stringify(unknown));
    }
    // The style of `new Map({style})` is checked when it loads, before `load`, as in MapLibre GL JS, and not only after a
    // later change of the style (#3843). A listener added right after `new Map()` gets each error.
    {
        const atLoad = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {s: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'l', type: 'line', source: 's', paint: {'line-width': -1}, layout: {'line-cap': 'foo'}}]}});
            const errors = [];
            m.on('error', e => errors.push(e.error.message));
            await new Promise((r, j) => { m.once('load', r); setTimeout(() => j(new Error('no load within 30 s before the check "maplibre-compat: the development build checks the style of new Map({style}) when it loads"')), 30000); });
            m.remove(); el.remove();
            return errors;
        }, mode);
        check(`[${mode}] maplibre-compat: the development build checks the style of new Map({style}) when it loads, before load, with E1748 for each invalid value (#3843)`,
            atLoad.length === 2 && atLoad[0].startsWith('[map-jr-gl] E1748 layers[0].paint.line-width: ') && atLoad[1].startsWith('[map-jr-gl] E1748 layers[0].layout.line-cap: '), JSON.stringify(atLoad));
    }
    // `validate` of setStyle wins over the option of `new Map()` for that style, in the development build (#1748).
    if (mode === 'main') {
        const v = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const style = id => ({version: 8, sources: {}, layers: [{id, type: 'fill'}]});
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            const errors = [];
            m.on('error', e => errors.push(e.error.message));
            await new Promise(r => m.once('load', r));
            const out = {};
            for (const [id, options] of [['a', {validate: false}], ['b', {}], ['c', {validate: false, diff: false}]]) {
                errors.length = 0;
                m.setStyle(style(id), options);
                await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: new Map({validateStyle: false}) skips the check of"')), 30000); });
                out[id] = errors.filter(e => e.includes('missing required property')).length;
            }
            m.remove();
            // The map option is `validateStyle`, as in MapLibre GL JS (#2121); `validate` is not a map option.
            for (const [id, options] of [['d', {validateStyle: false}], ['e', {validate: false}]]) {
                const n = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, ...options, style: {version: 8, sources: {}, layers: []}});
                n.on('error', e => errors.push(e.error.message));
                await new Promise(r => n.once('load', r));
                errors.length = 0;
                n.setStyle(style(id));
                await new Promise((r, j) => { n.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: new Map({validateStyle: false}) skips the check of"')), 30000); });
                out[id] = errors.filter(e => e.includes('missing required property')).length;
                n.remove();
            }
            el.remove();
            return out;
        });
        check('[main] maplibre-compat: new Map({validateStyle: false}) skips the check of each style and new Map({validate: false}) does not (#2121)',
            v.d === 0 && v.e === 1, JSON.stringify(v));
        check('[main] maplibre-compat: setStyle(style, {validate: false}) skips the check of the style in the development build, and a later setStyle without it checks again',
            v.a === 0 && v.b === 1 && v.c === 0, JSON.stringify(v));
    }
    // `new LogoControl({compact})` is accepted as in MapLibre GL JS, and `compact` warns once, because it has no effect (#671).
    if (mode === 'main') {
        const logo = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
            const warnings = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(String(a[0])); warn(...a); };
            try {
                const a = new mod.LogoControl({compact: true});
                new mod.LogoControl({compact: false}); new mod.LogoControl();
                return {compact: a.options.compact, warnings: warnings.filter(w => w.includes('LogoControl'))};
            } finally { console.warn = warn; }
        });
        check('[main] maplibre-compat: new LogoControl({compact}) keeps the options and warns once that compact has no effect',
            logo.compact === true && logo.warnings.length === 1 && logo.warnings[0].startsWith('[map-jr-gl] E10090 LogoControl: the option compact has no effect.'), JSON.stringify(logo));
    }
    // The label of TerrainControl says what a click does, with the texts of MapLibre GL JS (#1234).
    if (mode === 'main') {
        const labels = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['data:,'], tileSize: 256}}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => m.once('load', r));
            const control = new mod.TerrainControl({source: 'dem'});
            m.addControl(control);
            const b = el.querySelector('.maplibregl-ctrl-terrain');
            const cl = () => b.classList.contains('maplibregl-ctrl-terrain-enabled') + '/' + b.classList.contains('map-jr-ctrl-terrain-enabled') + '/' + b.classList.contains('maplibregl-ctrl-terrain');
            const off = b.title, offClass = cl();
            b.click();
            const on = b.title, aria = b.getAttribute('aria-label'), onClass = cl();
            // The label follows setTerrain and setStyle calls of the app (#1689).
            m.setTerrain(null);
            const appOff = b.title, appOffClass = cl();
            m.setTerrain({source: 'dem'});
            const appOn = b.title, appOnClass = cl();
            const restyled = new Promise(r => m.once('styledata', r));
            m.setStyle({version: 8, sources: {dem: {type: 'raster-dem', tiles: ['data:,'], tileSize: 256}}, layers: [{id: 'bg', type: 'background'}]});
            await restyled;
            const styleOff = b.title, styleOffClass = cl();
            // A removed control no longer listens.
            m.removeControl(control);
            m.setTerrain({source: 'dem'});
            const removed = b.title;
            m.remove(); el.remove();
            return {off, on, aria, appOff, appOn, styleOff, removed, offClass, onClass, appOffClass, appOnClass, styleOffClass};
        });
        check('[main] maplibre-compat: TerrainControl is labeled "Enable terrain" and, with terrain on, "Disable terrain"',
            labels.off === 'Enable terrain' && labels.on === 'Disable terrain' && labels.aria === 'Disable terrain', JSON.stringify(labels));
        check('[main] maplibre-compat: TerrainControl follows setTerrain(null), setTerrain({source}) and setStyle of the app (#1689)',
            labels.appOff === 'Enable terrain' && labels.appOn === 'Disable terrain' && labels.styleOff === 'Enable terrain' && labels.removed === 'Enable terrain', JSON.stringify(labels));
        // As in MapLibre GL JS, the button has the class `maplibregl-ctrl-terrain-enabled` while terrain is on (#1716).
        check('[main] maplibre-compat: the TerrainControl button has the class ctrl-terrain-enabled exactly while terrain is on (#1716)',
            labels.offClass === 'false/false/true' && labels.onClass === 'true/true/false' && labels.appOffClass === 'false/false/true' && labels.appOnClass === 'true/true/false' && labels.styleOffClass === 'false/false/true', JSON.stringify(labels));
    }
}
