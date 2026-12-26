// The checks of what the compat entry warns about or refuses (strict), and custom layers. test/interact.mjs runs
// them in each renderer, on the page of the demo (see docs/development.md).
import {check, skip} from './setup.mjs';
import {checkCustomLayers} from '../custom-layers.mjs';

export default async function compatWarnings({page, mode, canWorker}) {
    // maplibre-compat does not accept in silence what it cannot do: options with no effect warn, style calls that MapLibre
    // refuses fire `error`, and `strict: true` throws.
    if (mode === 'main') {
        // A type that the map never sends to a layer warns once for each type, and the types that it sends do not (#4873).
        const layerTypes = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            try {
                for (const t of ['click', 'mousedown', 'touchend']) m.on(t, 'bg', () => {});
                const sent = warnings.splice(0).length;
                for (const t of ['touchmove', 'touchmove', 'mouseover']) m.on(t, 'bg', () => {});
                return {sent, warnings};
            } finally { console.warn = warn; m.remove(); el.remove(); }
        });
        check('[main] maplibre-compat: on(type, layerId, fn) for a type that is not sent to layers warns once for each type', layerTypes.sent === 0 && layerTypes.warnings.length === 2 && layerTypes.warnings[0].includes('E4873') && layerTypes.warnings[0].includes('"touchmove"') && layerTypes.warnings[1].includes('"mouseover"'), JSON.stringify(layerTypes));
        const quiet = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => warnings.push(a.join(' '));
            const make = options => { const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})); return new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'bg', type: 'background'}]}, ...options}); };
            const m = make({locale: {x: 'y'}, canvasContextAttributes: {antialias: true, preserveDrawingBuffer: true}, center: [50, 50], zoom: 3, maxBounds: [[-10, -10], [10, 10]]});
            // The view is inside maxBounds directly after the constructor, before the engine reports the camera (MapLibre GL JS 6.17 gives [1.2109, 3.4573]).
            const clamped = m.getCenter().toArray();
            const options = warnings.splice(0), errors = [];
            m.on('error', e => errors.push(e.error.message));
            await new Promise(r => m.once('load', r));
            // (A custom layer works on this map, made with renderer: 'main': it gives no warning. See test/custom-layers.mjs.)
            m.addLayer({id: 'custom', type: 'custom', render() {}});
            const custom = warnings.splice(0);
            m.addLayer({id: 'bg', type: 'background'});
            m.addLayer({id: 'lost', type: 'fill', source: 'nowhere'});
            // As in MapLibre GL JS 6.23, these throw, and fire no `error` (#5407).
            const message = fn => { try { fn(); return 'no throw'; } catch (e) { return e.message; } };
            const throws = [() => m.addSource('g', {type: 'geojson', data: {type: 'FeatureCollection', features: []}}), () => m.addSource('n', {}), () => m.removeSource('zz')].map(message);
            m.addLayer({id: 'uses-g', type: 'fill', source: 'g'});
            m.removeSource('g');
            await wait(300);
            const out = {throws, options, custom, errors: errors.slice(), layers: m.getStyle().layers.map(l => l.id).join(), source: !!m.getSource('g'), bounds: m.getMaxBounds()?.toArray(), clamped, later: m.getCenter().toArray()};
            // A source object in the layer becomes a source with the id of the layer, as in MapLibre GL JS (#469).
            const line = {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-8, -8], [8, 8]]}}};
            const given = {id: 'inline', type: 'line', source: line, paint: {'line-width': 10}};
            m.addLayer(given);
            m.addLayer({id: 'inline-2', type: 'circle', source: 'inline'});
            throws.push(message(() => m.addLayer({id: 'g', type: 'line', source: line})));
            await wait(600);
            out.inline = {errors: errors.slice(3), layers: m.getStyle().layers.map(l => l.id).join(), source: m.getStyle().sources.inline?.type, of: m.getStyle().layers.find(l => l.id === 'inline')?.source,
                drawn: m.queryRenderedFeatures({layers: ['inline']}).length, kept: given.source === line};
            // The option projection has no effect, as in MapLibre GL JS 6.17 (#463): one warning, and Mercator.
            const projected = make({projection: {type: 'globe'}});
            await new Promise(r => projected.once('load', r));
            out.projected = [projected.getProjection()?.type ?? 'none', warnings.splice(0).filter(w => w.includes('the option projection has no effect')).length];
            // The debug drawing is drawn (#3075): showCollisionBoxes = true and showTileBoundaries = false do not warn, and the value reads back.
            projected.showTileBoundaries = false;
            projected.showCollisionBoxes = true; projected.showCollisionBoxes = true;
            out.debugDraw = [projected.showCollisionBoxes, projected.showTileBoundaries, warnings.splice(0).filter(w => w.startsWith('[map-jr-gl] ')).length];
            // The options of the drag handlers have no effect (#673): one warning each, and the handlers are on.
            const dragged = make({dragPan: {linearity: 0.5}, dragRotate: {around: 'center'}, rotateSpeed: 2, pitchSpeed: 1, aroundCenter: false});
            dragged.dragPan.disable(); dragged.dragPan.enable({maxSpeed: 1}); dragged.dragPan.enable({maxSpeed: 1}); dragged.dragRotate.enable({movement: 'linear'}); dragged.dragRotate.enable();
            out.drag = [dragged.dragPan.isEnabled(), dragged.dragRotate.isEnabled(), warnings.splice(0).filter(w => /^\[map-jr-gl\] .*(dragPan|dragRotate|rotateSpeed|pitchSpeed|aroundCenter).* has no effect/.test(w)).length, warnings.length];
            const draggedPlain = make({dragPan: true, rotateSpeed: 0.8, pitchSpeed: -0.5, aroundCenter: true});
            draggedPlain.dragPan.enable(); draggedPlain.dragRotate.enable(true);
            out.drag.push(warnings.splice(0).length);
            // A misspelled option of MapLibre GL JS warns once with the closest name, and the props of a wrapper (react-map-gl) do not warn (#2272); a number as terrainSkirtLength (#1788, #3073) and localIdeographFontFamily (#1789) have no effect and warn once.
            const unknown = make({children: [], initialViewState: {zoom: 1}, mapLib: 1, mapStyle: 'x', onLoad: () => {}, fadeDuraton: 5, terrainSkirtLength: 500, localIdeographFontFamily: 'monospace'});
            unknown.setStyle({version: 8, sources: {}, layers: []}, {localIdeographFontFamily: false});
            unknown.setStyle({version: 8, sources: {}, layers: []}, {localIdeographFontFamily: false});
            const own = warnings.splice(0).filter(w => w.startsWith('[map-jr-gl] '));
            const knownPlain = make({terrainSkirtLength: 'auto', localIdeographFontFamily: 'sans-serif', centerClampedToGround: true, strict: false});
            knownPlain.setStyle({version: 8, sources: {}, layers: []}, {localIdeographFontFamily: 'sans-serif'});
            const noSkirt = make({terrainSkirtLength: 'none'});
            out.unknown = {own, plain: warnings.splice(0).length};
            // `fonts` and `addFonts()` take an object of font faces: an array warns once with the object to write, and an object does not (#2265).
            const fonts = make({fonts: [{family: 'Open Sans', src: '/x.woff2'}]});
            fonts.addFonts([{family: 'Open Sans', src: '/x.woff2'}]); fonts.addFonts('/x.woff2'); fonts.addFonts({'Open Sans': '/x.woff2'});
            const fontsGood = make({fonts: {'Open Sans': [{url: '/x.woff2', 'unicode-range': ['U+0000-00FF']}]}});
            fontsGood.addFonts({'Open Sans': '/y.woff2'});
            out.fonts = {own: warnings.splice(0).filter(w => w.includes('E2265')), good: warnings.length};
            for (const x of [fonts, fontsGood]) { x.getContainer().remove(); x.remove(); }
            for (const x of [unknown, knownPlain, noSkirt]) { x.getContainer().remove(); x.remove(); }
            for (const x of [dragged, draggedPlain]) { x.getContainer().remove(); x.remove(); }
            projected.getContainer().remove(); projected.remove();
            // Options that the map does not have: one warning each, and an error with strict: true; the defaults of MapLibre GL JS give none (#5120).
            const absent = {maplibreLogo: true, trackResize: false, clickTolerance: 10, reduceMotion: false, maxTileCacheSize: 100, transformCameraUpdate: () => ({})};
            warnings.splice(0);
            out.absent = Object.entries(absent).map(([k, v]) => {
                const x = make({[k]: v}), own = warnings.splice(0);
                x.getContainer().remove(); x.remove();
                let code;
                try { make({strict: true, [k]: v}); } catch (e) { code = e.code; }
                return [k, own.length, own[0]?.includes(' ' + k), code];
            });
            const defaults = make({maplibreLogo: false, trackResize: true, clickTolerance: 3, reduceMotion: undefined, maxTileCacheSize: null, transformCameraUpdate: null, strict: true});
            out.absentDefaults = warnings.splice(0);
            defaults.getContainer().remove(); defaults.remove();
            // The defaults give no warning.
            const plain = make({projection: {type: 'mercator'}, renderWorldCopies: true, canvasContextAttributes: {antialias: false}});
            out.plain = warnings.splice(0);
            let thrown = '';
            let thrownCode;
            try { make({strict: true, canvasContextAttributes: {depth: false}}); } catch (e) { thrown = e.message; thrownCode = e.code; }
            const strict = make({strict: true});
            await new Promise(r => strict.once('load', r));
            let thrownCall = '';
            let thrownCallCode;
            try { strict.addLayer({id: 'bg', type: 'background'}); } catch (e) { thrownCall = e.message; thrownCallCode = e.code; }
            console.warn = warn;
            for (const x of [m, plain, strict]) { const el = x.getContainer(); x.remove(); el.remove(); }
            return {...out, thrown, thrownCall, thrownCode, thrownCallCode};
        });
        check('[main] maplibre-compat: showCollisionBoxes = true and showTileBoundaries = false give no warning and read back (#3075)',
            JSON.stringify(quiet.debugDraw) === '[true,false,0]', JSON.stringify(quiet.debugDraw));
        check('[main] maplibre-compat: the options of dragPan and dragRotate, rotateSpeed, pitchSpeed and aroundCenter give one warning each, and the defaults none (#673)',
            JSON.stringify(quiet.drag) === '[true,true,7,0,0]', JSON.stringify(quiet.drag));
        check('[main] maplibre-compat: maplibreLogo, trackResize, clickTolerance, reduceMotion, maxTileCacheSize and transformCameraUpdate warn once each and throw with strict: true, and their defaults do not (#5120)',
            quiet.absent.every(([k, n, named, code]) => n === 1 && named && code === (k === 'transformCameraUpdate' ? 'E5120' : 'E2145')) && quiet.absentDefaults.length === 0, JSON.stringify([quiet.absent, quiet.absentDefaults]));
        // A map that strict: true refuses in the constructor is removed, because the page has no map to remove (#5234): it leaves no
        // canvas in its container and makes no WebGL context, in both builds. (A map made after it has loaded, so the refused one had its time.)
        const refused = await page.evaluate(async () => {
            const out = {}, get = HTMLCanvasElement.prototype.getContext, made = new Set();
            HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { if (/webgl/.test(kind)) made.add(this); return get.call(this, kind, ...rest); };
            try {
                for (const build of ['.dev', '']) {
                    const mod = await import(`/dist/map-jr-gl-maplibre-compat${build}.js`);
                    const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                    const options = {renderer: 'main', attributionControl: false, strict: true, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}};
                    const el = box(), other = box();
                    made.clear();
                    let threw = false;
                    try { new mod.Map({...options, container: el, maplibreLogo: true}); } catch { threw = true; }
                    const m = new mod.Map({...options, container: other});
                    const loaded = await new Promise(r => { m.once('load', () => r(true)); setTimeout(() => r(false), 20000); });
                    out[build || 'production'] = {threw, loaded, canvases: el.querySelectorAll('canvas').length, contexts: made.size, own: made.has(m.getCanvas())};
                    m.remove(); el.remove(); other.remove();
                }
            } finally { HTMLCanvasElement.prototype.getContext = get; }
            return out;
        });
        check('[main] maplibre-compat: a map that strict: true refuses in the constructor leaves no canvas and no WebGL context, in both builds (#5234)',
            Object.values(refused).every(r => r.threw && r.loaded && r.canvases === 0 && r.contexts === 1 && r.own), JSON.stringify(refused));
        check('[main] maplibre-compat: fonts and addFonts() as an array warn once each with the object to write, and an object of font faces does not warn (#2265)',
            quiet.fonts.own.length === 2 && quiet.fonts.good === 0 && /E2265 new Map\(\): the option fonts: \[\{"family":"Open Sans".*\{"Open Sans": "https:\/\/example\.com\/open-sans\.woff2"\}/.test(quiet.fonts.own[0])
            && quiet.fonts.own[1].startsWith('[map-jr-gl] E2265 addFonts(): [{"family"'), JSON.stringify(quiet.fonts));
        check('[main] maplibre-compat: a misspelled option of new Map() warns once with the closest name, the props of a wrapper do not warn, a number as terrainSkirtLength and localIdeographFontFamily (also of setStyle) warn once, and terrainSkirtLength "auto" and "none" do not (#2272, #1788, #1789, #3073)',
            quiet.unknown.own.length === 4 && quiet.unknown.plain === 0 && quiet.unknown.own.filter(w => /E2272/.test(w)).length === 1
            && /"fadeDuraton" is not an option.* Did you mean "fadeDuration"\?/.test(quiet.unknown.own[0])
            && quiet.unknown.own.filter(w => /terrainSkirtLength has no effect/.test(w)).length === 1 && quiet.unknown.own.filter(w => /localIdeographFontFamily has no effect/.test(w)).length === 1
            && quiet.unknown.own.filter(w => /localIdeographFontFamily of setStyle has no effect/.test(w)).length === 1, JSON.stringify(quiet.unknown));
        check('[main] maplibre-compat: each option with no effect gives one warning, the defaults give none, the option projection has no effect, and maxBounds works',
            quiet.options.length === 1 && ['E387 new Map(): canvasContextAttributes.preserveDrawingBuffer has no effect. Read the canvas with map.toBlob()'].every(n => quiet.options.some(w => w.startsWith('[map-jr-gl] ' + n))) && quiet.plain.length === 0 && String(quiet.bounds) === '-10,-10,10,10' && quiet.clamped.every((v, i) => Math.abs(v - [1.2109, 3.4573][i]) < 1e-3) && quiet.later.every((v, i) => Math.abs(v - [1.2109, 3.4573][i]) < 1e-3)
            && quiet.custom.length === 0 && quiet.projected?.join() === 'none,1', JSON.stringify({options: quiet.options, plain: quiet.plain, bounds: quiet.bounds, clamped: quiet.clamped, later: quiet.later, custom: quiet.custom, projected: quiet.projected}));
        check('[main] maplibre-compat: a layer id that exists, a layer whose source is not there, and a source in use fire error and change nothing',
            quiet.errors.length === 3 && /addLayer: the style has a layer with the id "bg"/.test(quiet.errors[0]) && /names the source "nowhere"/.test(quiet.errors[1]) && /removeSource: the layer "uses-g" uses the source "g"/.test(quiet.errors[2]) && quiet.layers === 'bg,uses-g' && quiet.source, JSON.stringify({errors: quiet.errors, layers: quiet.layers, source: quiet.source}));
        check('[main] maplibre-compat: addSource with an id that exists or with no type, removeSource of a source that is not there, and addLayer with a source object whose id exists throw (#5407)',
            quiet.throws.length === 4 && ['E20070 addSource: the style has a source with the id "g"', 'E5407 addSource: the source "n" has no "type"', 'E15407 removeSource: the style has no source with the id "zz"', 'E469 addLayer: the layer "g" has a source object'].every((t, i) => quiet.throws[i].startsWith('[map-jr-gl] ' + t)), JSON.stringify(quiet.throws));
        check('[main] maplibre-compat: addLayer with a source object adds the source under the id of the layer',
            quiet.inline.errors.length === 0 && quiet.inline.layers === 'bg,uses-g,inline,inline-2'
            && quiet.inline.source === 'geojson' && quiet.inline.of === 'inline' && quiet.inline.drawn > 0 && quiet.inline.kept, JSON.stringify(quiet.inline));
        check('[main] maplibre-compat: strict: true throws for an option with no effect and for a refused style call',
            quiet.thrown.startsWith('[map-jr-gl] E2145 The option canvasContextAttributes (but for antialias) has no effect') && /addLayer: the style has a layer with the id "bg"/.test(quiet.thrownCall), JSON.stringify({thrown: quiet.thrown, thrownCall: quiet.thrownCall}));
        check('[main] maplibre-compat: a refused style call under strict: true throws an error with its code in the field code (#2148)',
            quiet.thrownCallCode === 'E70' && quiet.thrownCode === 'E2145', JSON.stringify({call: quiet.thrownCallCode, option: quiet.thrownCode}));
        // #2133: the production build writes none of these warnings; strict: true still throws there, with a short text.
        const prod = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), warnings = [], warn = console.warn, maps = [];
            console.warn = (...a) => warnings.push(String(a[0]));
            const make = options => { const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'})); const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: []}, ...options}); maps.push(m); return m; };
            let thrown = '', thrownCode;
            const strictOptions = [];
            try {
                const m = make({fadeDuration: 0, projection: {type: 'globe'}, locale: 'fr', canvasContextAttributes: {preserveDrawingBuffer: true}, dragPan: {linearity: 0.5}, rotateSpeed: 2});
                m.setRoll(10); m.showCollisionBoxes = true; m.setCenterElevation(100); m.setFeatureState({source: 's'}, {});
                new mod.LogoControl({compact: true}); new mod.Popup({locationOccludedOpacity: 0.5}); mod.setWorkerUrl('https://unpkg.com/maplibre-gl/dist/maplibre-gl-csp-worker.js');
                try { make({strict: true, fadeDuration: 0}); } catch (e) { thrown = e.message; thrownCode = e.code; }
                // #2366: the two options that MapLibre GL JS reads throw too, in new Map() and in setStyle().
                for (const options of [{terrainSkirtLength: 5}, {localIdeographFontFamily: 'serif'}]) {
                    try { make({strict: true, ...options}); strictOptions.push('no throw ' + Object.keys(options)); } catch (e) { strictOptions.push(e.code + ' ' + e.message.split('key=')[1]); }
                }
                // #3274: a fov that is not a number warns in the production build too, with the short text.
                make({}).setVerticalFieldOfView(NaN);
                const sm = make({strict: true});
                try { sm.setStyle({version: 8, sources: {}, layers: []}, {localIdeographFontFamily: 'serif'}); strictOptions.push('no throw setStyle'); } catch (e) { strictOptions.push(e.code + ' ' + e.message.split('key=')[1]); }
                make({strict: true, terrainSkirtLength: 'auto', localIdeographFontFamily: 'sans-serif'}).setStyle({version: 8, sources: {}, layers: []}, {localIdeographFontFamily: 'sans-serif'});
            } finally { console.warn = warn; }
            for (const m of maps) { const el = m.getContainer(); m.remove(); el.remove(); }
            return {warnings: warnings.filter(w => w.startsWith('[map-jr-gl]') && !w.includes('E1709')), fov: warnings.filter(w => w.startsWith('[map-jr-gl] E1709')), thrown, thrownCode, strictOptions};
        });
        check('[main] maplibre-compat: strict: true throws E90 in the production build for terrainSkirtLength and localIdeographFontFamily, and not for their defaults (#2366)',
            JSON.stringify(prod.strictOptions) === JSON.stringify(['E90 "A number as the option terrainSkirtLength"', 'E90 "The option localIdeographFontFamily"', 'E90 "The option localIdeographFontFamily of setStyle"']), JSON.stringify(prod.strictOptions));
        check('[main] maplibre-compat: setVerticalFieldOfView(NaN) warns E1709 once in the production build (#3274)',
            prod.fov.length === 1 && prod.fov[0].startsWith('[map-jr-gl] E1709 '), JSON.stringify(prod.fov));
        check('[main] maplibre-compat: the production build writes no warning for a mistake or an option with no effect, and strict: true throws the code, its link and the option (#2133, #2148)',
            prod.warnings.length === 0 && prod.thrown === '[map-jr-gl] E90 https://map-jr.org/e/90 key="The option fadeDuration"' && prod.thrownCode === 'E90', JSON.stringify(prod));
    }
    // #1431: on the globe a '3d' custom layer shares the depth of the fill-extrusion layers below it: a quad at 1000 m
    // is hidden inside a building 3000 m tall and shows above a building 300 m tall. (The building is small: the roof
    // of an extrusion on the globe is flat between its corners, so a wide one stands kilometres above the sphere.)
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const out = {};
            for (const height of [3000, 300]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
                const box = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-0.02, -0.02], [0.02, -0.02], [0.02, 0.02], [-0.02, 0.02], [-0.02, -0.02]]]}};
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 9, pitch: 30, canvasContextAttributes: {preserveDrawingBuffer: true},
                    style: {version: 8, projection: {type: 'globe'}, sources: {b: {type: 'geojson', data: box}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                        {id: 'x', type: 'fill-extrusion', source: 'b', paint: {'fill-extrusion-color': '#f00', 'fill-extrusion-height': height}}]}});
                let program, buffer, pixel = null, error = null;
                const layer = {id: 'c', type: 'custom', renderingMode: '3d', onAdd(map, gl) { buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([4095, 4095, 4097, 4095, 4095, 4097, 4097, 4097]), gl.STATIC_DRAW); },
                    render(gl, args) {
                        if (args.shaderData.variantName !== 'globe') return;
                        const t = args.getProjectionData({tileID: {canonical: {x: 0, y: 0, z: 0}, wrap: 0}, applyGlobeMatrix: true});
                        if (!program) {
                            const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) error = gl.getShaderInfoLog(s); return s; };
                            program = gl.createProgram();
                            gl.attachShader(program, sh(gl.VERTEX_SHADER, `#version 300 es\n${args.shaderData.define}\n${args.shaderData.vertexShaderPrelude}\nin vec2 a_pos; void main() { gl_Position = projectTileFor3D(a_pos, 1000.0); }`));
                            gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(0.0, 1.0, 0.0, 1.0); }'));
                            gl.bindAttribLocation(program, 0, 'a_pos'); gl.linkProgram(program);
                        }
                        gl.useProgram(program);
                        const u = n => gl.getUniformLocation(program, n);
                        gl.uniformMatrix4fv(u('u_projection_matrix'), false, t.mainMatrix); gl.uniformMatrix4fv(u('u_projection_fallback_matrix'), false, t.fallbackMatrix);
                        gl.uniform4f(u('u_projection_tile_mercator_coords'), ...t.tileMercatorCoords); gl.uniform4f(u('u_projection_clipping_plane'), ...t.clippingPlane);
                        gl.uniform1f(u('u_projection_transition'), t.projectionTransition);
                        gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
                        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                        const px = new Uint8Array(4); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); pixel = Array.from(px);
                    }};
                try {
                    await new Promise(r => m.once('load', r));
                    m.addLayer(layer);
                    await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: on the globe a"')), 30000); }); m.triggerRepaint(); await wait(300);
                    out[height] = {pixel, error};
                } finally { m.remove(); el.remove(); }
            }
            return out;
        });
        const hidden = r[3000]?.pixel, shown = r[300]?.pixel;
        check('[main] maplibre-compat: on the globe a \'3d\' custom layer and a fill-extrusion layer below it hide each other (#1431)',
            !r[3000]?.error && hidden?.[0] > 100 && hidden[1] < 50 && shown?.[1] > 200 && shown[0] < 50, JSON.stringify(r));
    }
    // #5391: `farZ` is a finite number on the globe, behind its far side (deck.gl draws nothing without one), and a layer that
    // builds the depth of its matrix from `nearZ` and `farZ` gets that of `mainMatrix`: a square at half the height of a
    // building is hidden in it, and one at one and a half times its height covers it. A square 20 m under the ground with no
    // building (`part` 0) shows: a layer that computes places on the ground in 32 bits is some meters off.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = [];
            for (const [zoom, part] of [[2, 0.5], [2, 1.5], [5, 0.5], [5, 1.5], [11.5, 0.5], [11.5, 1.5], [10, 0], [11.5, 0]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'})), d = 4 / 2 ** zoom, height = d * 60000;
                const square = (x, w) => [[x - w, 30 - w], [x + w, 30 - w], [x + w, 30 + w], [x - w, 30 + w], [x - w, 30 - w]];
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [10, 30], zoom, canvasContextAttributes: {preserveDrawingBuffer: true},
                    style: {version: 8, projection: {type: 'globe'}, sources: {b: {type: 'geojson', data: {type: 'Polygon', coordinates: [square(10, d)]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                        {id: 'x', type: 'fill-extrusion', source: 'b', paint: {'fill-extrusion-color': '#f00', 'fill-extrusion-height': height}}].slice(0, part ? 2 : 1)}});
                let program, buffer, seen;
                const at = ([lng, lat], k) => { const a = lng * Math.PI / 180, b = lat * Math.PI / 180; return [Math.sin(a) * Math.cos(b) * k, Math.sin(b) * k, Math.cos(a) * Math.cos(b) * k]; };
                const layer = {id: 'c', type: 'custom', renderingMode: '3d', onAdd(map, gl) {
                    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
                    program = gl.createProgram(); buffer = gl.createBuffer();
                    gl.attachShader(program, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec4 a; void main() { gl_Position = a; }'));
                    gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(0.0, 1.0, 0.0, 1.0); }'));
                    gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
                }, render(gl, {nearZ: n, farZ: f, modelViewProjectionMatrix: M}) {
                    let off = 0;
                    const clip = p => { const [x, y, z, w] = [0, 1, 2, 3].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]), own = (f + n) / (f - n) * w - 2 * f * n / (f - n); off = Math.max(off, Math.abs(own / w - z / w)); return [x, y, own, w]; };
                    const c = square(10, d / 4).map(p => clip(at(p, 1 + (part * height || -20) / 6371008.8)));
                    // (The far side of the globe: the distance to its center and a radius. `w` is the distance along the view, in pixels.)
                    const w = p => clip(p)[3], far = 2 * w([0, 0, 0]) - w(at([10, 30], 1));
                    seen = {n, f, far, off};
                    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([c[0], c[1], c[3], c[2]].flat()), gl.STREAM_DRAW);
                    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                }};
                const idle = () => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check of #5391')), 30000); m.triggerRepaint(); });
                try {
                    await new Promise(r => m.once('load', r));
                    m.addLayer(layer);
                    await idle();
                    const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                    c.drawImage(bmp, 0, 0);
                    out.push({zoom, part, ...seen, pixel: [...c.getImageData(bmp.width / 2, bmp.height / 2, 1, 1).data.slice(0, 3)]});
                } finally { m.remove(); el.remove(); }
            }
            return out;
        }).catch(e => [{error: String(e)}]);
        check('[main] maplibre-compat: on the globe farZ is a finite number behind the globe, and a layer with a matrix from nearZ and farZ and a building hide each other (#5391)',
            r.length === 8 && r.every(v => Number.isFinite(v.f) && v.f > v.far && v.off < 2 ** -23 && (v.part === 0.5 ? v.pixel[0] > 100 && v.pixel[1] < 50 : v.pixel[1] > 200 && v.pixel[0] < 50)), JSON.stringify(r));
    }
    // #3955: on the globe without 3D terrain the sphere hides a '3d' custom layer behind it, as in MapLibre GL JS, which
    // writes the depth of the tiles before its 3D layers. A quad 100 km above the antipode of the center is behind the
    // globe and does not show; the same quad above the center shows. (The quad is small, because a large flat quad sinks
    // into the sphere between its corners.)
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const out = {};
            for (const [side, x0] of [['far', 8160], ['near', 4064]]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, canvasContextAttributes: {preserveDrawingBuffer: true},
                    style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}}]}});
                let program, buffer, pixel = null, error = null;
                const layer = {id: 'c', type: 'custom', renderingMode: '3d', onAdd(map, gl) { buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, 4064, x0 + 64, 4064, x0, 4128, x0 + 64, 4128]), gl.STATIC_DRAW); },
                    render(gl, args) {
                        if (args.shaderData.variantName !== 'globe') return;
                        const t = args.getProjectionData({tileID: {canonical: {x: 0, y: 0, z: 0}, wrap: 0}, applyGlobeMatrix: true});
                        if (!program) {
                            const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) error = gl.getShaderInfoLog(s); return s; };
                            program = gl.createProgram();
                            gl.attachShader(program, sh(gl.VERTEX_SHADER, `#version 300 es\n${args.shaderData.define}\n${args.shaderData.vertexShaderPrelude}\nin vec2 a_pos; void main() { gl_Position = projectTileFor3D(a_pos, 100000.0); }`));
                            gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(0.0, 1.0, 0.0, 1.0); }'));
                            gl.bindAttribLocation(program, 0, 'a_pos'); gl.linkProgram(program);
                        }
                        gl.useProgram(program);
                        const u = n => gl.getUniformLocation(program, n);
                        gl.uniformMatrix4fv(u('u_projection_matrix'), false, t.mainMatrix); gl.uniformMatrix4fv(u('u_projection_fallback_matrix'), false, t.fallbackMatrix);
                        gl.uniform4f(u('u_projection_tile_mercator_coords'), ...t.tileMercatorCoords); gl.uniform4f(u('u_projection_clipping_plane'), ...t.clippingPlane);
                        gl.uniform1f(u('u_projection_transition'), t.projectionTransition);
                        gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
                        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                        const px = new Uint8Array(4); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); pixel = Array.from(px);
                    }};
                try {
                    await new Promise(r => m.once('load', r));
                    m.addLayer(layer);
                    await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "maplibre-compat: on the globe the sphere hides"')), 30000); }); m.triggerRepaint(); await wait(300);
                    out[side] = {pixel, error};
                } finally { m.remove(); el.remove(); }
            }
            return out;
        });
        const far = r.far?.pixel, near = r.near?.pixel;
        check('[main] maplibre-compat: on the globe the sphere hides a \'3d\' custom layer behind it, and a layer in front of it shows (#3955)',
            !r.far?.error && far?.[2] > 200 && far[1] < 50 && near?.[1] > 200 && near[2] < 50, JSON.stringify(r));
    }
    // Custom layers (#45): with renderer: 'main' they draw in their place; with the worker renderer they are an error.
    if (mode === 'main') await checkCustomLayers(page, check, '[main]', {workerCan: canWorker, skip});
    // #1431: on the globe a custom layer draws with the projection data of the globe, as in MapLibre GL JS 6.17, and
    // the map writes no warning; in Mercator it gets the Mercator data again.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const warnings = [], warn = console.warn;
            console.warn = (...a) => { if (String(a[0]).startsWith('[map-jr-gl]')) warnings.push(a.join(' ')); else warn(...a); };
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, projection: {type: 'globe'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}]}});
            const seen = [];
            let program, buffer, error = null, pixel = null;
            const layer = {id: 'c', type: 'custom', onAdd(map, gl) { buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([3696, 3696, 4496, 3696, 3696, 4496, 4496, 4496]), gl.STATIC_DRAW); },
                render(gl, args) {
                    const t = args.getProjectionData({tileID: {canonical: {x: 0, y: 0, z: 0}, wrap: 0}, applyGlobeMatrix: true}), d = args.defaultProjectionData, M = d.mainMatrix;
                    const w = M[11] + M[15];
                    seen.push({variant: args.shaderData.variantName, define: args.shaderData.define, transition: d.projectionTransition, tileTransition: t.projectionTransition,
                        plane: Array.from(d.clippingPlane).map(v => +v.toFixed(3)), coords: t.tileMercatorCoords, centre: [(M[8] + M[12]) / w, (M[9] + M[13]) / w, (M[10] + M[14]) / w].map(v => +v.toFixed(3)),
                        nearZ: args.nearZ, farZ: args.farZ, fallback: t.fallbackMatrix !== t.mainMatrix});
                    if (!program && args.shaderData.variantName === 'globe') {
                        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) error = gl.getShaderInfoLog(s); return s; };
                        program = gl.createProgram();
                        gl.attachShader(program, sh(gl.VERTEX_SHADER, `#version 300 es\n${args.shaderData.define}\n${args.shaderData.vertexShaderPrelude}\nin vec2 a_pos; void main() { gl_Position = projectTile(a_pos); }`));
                        gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(1.0, 0.0, 0.0, 1.0); }'));
                        gl.bindAttribLocation(program, 0, 'a_pos'); gl.linkProgram(program);
                    }
                    if (args.shaderData.variantName !== 'globe') return;
                    gl.useProgram(program);
                    const u = n => gl.getUniformLocation(program, n);
                    gl.uniformMatrix4fv(u('u_projection_matrix'), false, t.mainMatrix); gl.uniformMatrix4fv(u('u_projection_fallback_matrix'), false, t.fallbackMatrix);
                    gl.uniform4f(u('u_projection_tile_mercator_coords'), ...t.tileMercatorCoords); gl.uniform4f(u('u_projection_clipping_plane'), ...t.clippingPlane);
                    gl.uniform1f(u('u_projection_transition'), t.projectionTransition);
                    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                    const px = new Uint8Array(4); gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); pixel = Array.from(px);
                }};
            try {
                await new Promise(r => m.once('load', r));
                m.addLayer(layer);
                await wait(500); m.triggerRepaint(); await wait(300);
                const globe = seen.at(-1), globePixel = pixel;
                m.setProjection({type: 'mercator'});
                await wait(500); m.triggerRepaint(); await wait(300);
                return {globe, pixel: globePixel, error, mercator: seen.at(-1), warnings: warnings.filter(w => w.includes('ustom'))};
            } finally { console.warn = warn; m.remove(); el.remove(); }
        });
        const g = r.globe;
        check('[main] maplibre-compat: on the globe a custom layer gets the projection data of the globe, its prelude draws, and no warning (#1431)',
            g?.variant === 'globe' && g.define === '#define GLOBE' && g.transition === 1 && g.tileTransition === 1 && g.fallback && g.nearZ > 0 && g.farZ > g.nearZ && Number.isFinite(g.farZ)
            && Math.hypot(...g.plane.slice(0, 3)) > 0.99 && g.plane[3] < 0 && g.coords.join() === '0,0,0.0001220703125,0.0001220703125'
            && Math.abs(g.centre[0]) < 0.01 && Math.abs(g.centre[1]) < 0.01 && g.centre[2] > -1 && g.centre[2] < 1
            && !r.error && r.pixel?.[0] > 200 && r.pixel[1] < 50 && r.mercator?.variant === 'mercator' && r.mercator.transition === 0 && r.warnings.length === 0, JSON.stringify(r));
    }
    // #1787: with 3D terrain a custom layer with renderToTerrainTile draws into the ground tiles and not on the screen, as
    // in MapLibre GL JS: clip space (-1, -1) is the south-west corner of the tile. The layer fills the south half of each
    // tile, red, and green after its terrainTileRevision changes. Without terrain, render draws (blue).
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), d = dem.getContext('2d');
            d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}},
                    terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            const tiles = [], calls = {render: 0, tile: 0};
            let program, error = null;
            const quad = (gl, color, y0) => {
                if (!program) {
                    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) error = gl.getShaderInfoLog(s); return s; };
                    program = gl.createProgram();
                    gl.attachShader(program, sh(gl.VERTEX_SHADER, '#version 300 es\nuniform float u_y0; void main() { vec2 p = vec2(gl_VertexID % 2, gl_VertexID / 2); gl_Position = vec4(p.x * 2.0 - 1.0, mix(u_y0, 0.0, p.y), 0.0, 1.0); }'));
                    gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform vec4 u_c; out vec4 c; void main() { c = u_c; }'));
                    gl.linkProgram(program);
                }
                gl.useProgram(program);
                gl.uniform4fv(gl.getUniformLocation(program, 'u_c'), color); gl.uniform1f(gl.getUniformLocation(program, 'u_y0'), y0);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            };
            const layer = {id: 'c', type: 'custom', terrainTileRevision: 0,
                render(gl) { calls.render++; quad(gl, [0, 0, 1, 1], -1); },
                renderToTerrainTile(gl, {tileID, width, height}) {
                    calls.tile++; tiles.push({...tileID.canonical, wrap: tileID.wrap, width, height, fb: !!gl.getParameter(gl.FRAMEBUFFER_BINDING), depth: gl.isEnabled(gl.DEPTH_TEST), stencil: gl.isEnabled(gl.STENCIL_TEST)});
                    quad(gl, this.terrainTileRevision ? [0, 1, 0, 1] : [1, 0, 0, 1], -1);
                }};
            // (The canvas is read in a `render` listener, while it holds the frame.)
            const pixels = async () => {
                const c = Object.assign(document.createElement('canvas'), {width: 200, height: 200}), g = c.getContext('2d');
                await new Promise(res => { m.once('render', () => { g.drawImage(m.getCanvas(), 0, 0, 200, 200); res(); }); m.triggerRepaint(); });
                const at = y => Array.from(g.getImageData(100, y, 1, 1).data.slice(0, 3)).join();
                return {north: at(70), south: at(130)};
            };
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            try {
                await new Promise(r => m.once('load', r));
                m.addLayer(layer);
                await wait(300); m.triggerRepaint(); await idle(); await wait(200);
                const draped = {...await pixels(), calls: {...calls}, tile: tiles[0]};
                layer.terrainTileRevision = 1; m.triggerRepaint();
                await wait(300); await idle();
                const revised = {...await pixels(), calls: {...calls}};
                m.setTerrain(null); await wait(300); m.triggerRepaint(); await idle(); await wait(200);
                const flat = {...await pixels(), render: calls.render};
                return {draped, revised, flat, error};
            } finally { m.remove(); el.remove(); }
        });
        const {draped, revised, flat} = r;
        check('[main] maplibre-compat: with 3D terrain a custom layer draws with renderToTerrainTile into the ground tiles, south at clip y -1, again after terrainTileRevision changes, and not with render (#1787)',
            !r.error && draped.calls.render === 0 && draped.calls.tile > 0 && draped.tile?.z === 0 && draped.tile.x === 0 && draped.tile.y === 0 && Number.isInteger(draped.tile.wrap)
            && draped.tile.width > 0 && draped.tile.width === draped.tile.height && draped.tile.fb && !draped.tile.depth && !draped.tile.stencil
            && draped.south === '255,0,0' && draped.north === '255,255,255' && revised.calls.tile > draped.calls.tile && revised.south === '0,255,0' && revised.north === '255,255,255'
            && flat.render > 0 && flat.south === '0,0,255', JSON.stringify(r));
    }
    // #1731: with 3D terrain, prerender of a custom layer gets renderTerrainHeightMap, as in MapLibre GL JS. It draws the
    // heights into a float texture: red is the height in meters with the exaggeration, alpha is 1, and the first row is
    // the south edge. The elevation tile is 1000 m in its north half and 0 m in its south half, with the exaggeration 2.
    // render does not get the function, and prerender does not get it without terrain.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const dem = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), d = dem.getContext('2d');
            // (Terrarium: R * 256 + G + B / 256 - 32768 meters.)
            d.fillStyle = 'rgb(131,232,0)'; d.fillRect(0, 0, 256, 128); d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 128, 256, 128);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 0,
                style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}},
                    terrain: {source: 'dem', exaggeration: 2}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            const seen = {pre: [], render: []};
            let rows = null;
            const layer = {id: 'h', type: 'custom',
                onAdd(map, gl) {
                    gl.getExtension('EXT_color_buffer_float');
                    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 4, 4);
                    this.fb = gl.createFramebuffer();
                },
                prerender(gl, args) {
                    seen.pre.push(typeof args.renderTerrainHeightMap);
                    if (!args.renderTerrainHeightMap) return;
                    args.renderTerrainHeightMap({texture: this.tex, width: 4, height: 4, bounds: [0, 0, 1, 1]});
                    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
                    const px = new Float32Array(64);
                    gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.FLOAT, px);
                    // (Red and alpha of the first column, row by row from the first row.)
                    rows = [0, 1, 2, 3].map(y => [Math.round(px[y * 16]), px[y * 16 + 3]]);
                },
                render(gl, args) { seen.render.push(typeof args.renderTerrainHeightMap); }};
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
            try {
                await new Promise(r => m.once('load', r));
                m.addLayer(layer);
                await wait(300); m.triggerRepaint(); await idle(); await wait(200);
                m.triggerRepaint(); await idle();
                const terrain = {rows, pre: [...new Set(seen.pre)], render: [...new Set(seen.render)]};
                seen.pre = [];
                m.setTerrain(null); await wait(300); m.triggerRepaint(); await idle();
                return {terrain, flat: [...new Set(seen.pre)]};
            } finally { m.remove(); el.remove(); }
        });
        const rows = r.terrain.rows;
        check('[main] maplibre-compat: with 3D terrain prerender of a custom layer gets renderTerrainHeightMap, which draws the heights with the exaggeration into a float texture, south in the first row (#1731)',
            rows?.length === 4 && rows[0][0] === 0 && rows[1][0] === 0 && rows[2][0] === 2000 && rows[3][0] === 2000 && rows.every(([, a]) => a === 1)
            && r.terrain.pre.join() === 'function' && r.terrain.render.join() === 'undefined' && r.flat.join() === 'undefined', JSON.stringify(r));
    }
    // #4564: the size of the picture of a ground tile follows MapLibre GL JS. With elevation tiles of 512 pixels it covers
    // the ground with tiles of 1024 pixels and draws each at 2048 (`rttSize`): in a tilted view, the ground away from the
    // center has tiles of the same level as here, so their pictures here are 2048 pixels and the others 1024. Without a
    // tilt, and with elevation tiles of 256 pixels, all are 1024.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const sizes = async (tileSize, pitch) => {
                const dem = Object.assign(document.createElement('canvas'), {width: tileSize, height: tileSize}), d = dem.getContext('2d');
                d.fillStyle = 'rgb(128,0,0)'; d.fillRect(0, 0, tileSize, tileSize); // 0 m in the terrarium encoding
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:400px;height:300px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [10, 45], zoom: 9.5, pitch, maxPitch: 85,
                    style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: [dem.toDataURL('image/png')], encoding: 'terrarium', tileSize, maxzoom: 14}},
                        terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                let got = new Map();
                const layer = {id: 'c', type: 'custom', terrainTileRevision: 0, render() {}, renderToTerrainTile(gl, {tileID, width}) { got.set(`${tileID.canonical.z}/${tileID.canonical.x}/${tileID.canonical.y}`, width); }};
                const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 8000); });
                try {
                    await new Promise(r => m.once('load', r));
                    m.addLayer(layer);
                    await wait(300); m.triggerRepaint(); await idle();
                    // (Drawn again for the current tiles only: the pictures made while the map loaded can be of other tiles.)
                    got = new Map(); layer.terrainTileRevision = 1; m.triggerRepaint(); await wait(300); await idle();
                    const all = [...got.values()];
                    return {big: all.filter(w => w === 2048).length, normal: all.filter(w => w === 1024).length, other: all.filter(w => w !== 2048 && w !== 1024)};
                } finally { m.remove(); el.remove(); }
            };
            return {tilted: await sizes(512, 70), flat: await sizes(512, 0), small: await sizes(256, 70)};
        });
        check('[main] maplibre-compat: with 3D terrain of 512-pixel elevation tiles, the pictures of a tilted view are 2048 pixels away from the center and 1024 elsewhere, and 1024 without a tilt or with 256-pixel elevation tiles (#4564)',
            r.tilted.big > 0 && r.tilted.normal > 0 && !r.tilted.other.length && r.flat.big === 0 && r.flat.normal > 0 && !r.flat.other.length
            && r.small.big === 0 && r.small.normal > 0 && !r.small.other.length, JSON.stringify(r));
    }
    // #4151: the GL state that onAdd of a custom layer leaves (new THREE.WebGLRenderer enables culling and the depth test)
    // does not reach the draws of the map. With 3D terrain, the first pictures of the ground tiles were drawn with it,
    // stayed empty and were kept, so the ground was missing. The custom layer is added before `load`, so that onAdd runs
    // before the first pictures.
    if (mode === 'main') {
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
            const tile = color => { const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 256, 256); return c.toDataURL('image/png'); };
            const run = async withLayer => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:200px;height:200px'}));
                const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, pitch: 30, canvasContextAttributes: {preserveDrawingBuffer: true},
                    style: {version: 8, terrain: {source: 'dem'}, sources: {
                        dem: {type: 'raster-dem', tiles: [tile('rgb(128,0,0)')], encoding: 'terrarium', tileSize: 256, maxzoom: 10}, // 0 m in the terrarium encoding
                        red: {type: 'raster', tiles: [tile('#f00')], tileSize: 256}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'red', type: 'raster', source: 'red'}]}});
                try {
                    if (withLayer) m.addLayer({id: 'c', type: 'custom', renderingMode: '3d', render() {},
                        onAdd(map, gl) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); }});
                    await new Promise(r => m.once('load', r));
                    await wait(300); await new Promise(r => { m.once('idle', r); setTimeout(r, 8000); }); await wait(200);
                    // (The canvas is read in a `render` listener, while it holds the frame.)
                    const c = Object.assign(document.createElement('canvas'), {width: 200, height: 200}), g = c.getContext('2d');
                    await new Promise(res => { m.once('render', () => { g.drawImage(m.getCanvas(), 0, 0, 200, 200); res(); }); m.triggerRepaint(); });
                    return Array.from(g.getImageData(100, 100, 1, 1).data).join();
                } finally { m.remove(); el.remove(); }
            };
            return {without: await run(false), with: await run(true)};
        });
        check('[main] maplibre-compat: with 3D terrain, the GL state that onAdd of a custom layer leaves does not empty the ground (#4151)',
            r.without === '255,0,0,255' && r.with === '255,0,0,255', JSON.stringify(r));
    }
}
