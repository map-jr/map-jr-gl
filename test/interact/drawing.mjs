// The checks of what the map draws at the start: a hidden container, image sources, paint transitions, text along
// lines, the array of queryRenderedFeatures after a paint change. test/interact.mjs runs them in each renderer, on
// the page of the demo (see docs/development.md).
import {check} from './setup.mjs';
import {browserName} from '../launch.mjs';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';

export default async function drawing({page, mode}) {
    // A custom layer that leaves a depth texture with a compare mode on the texture units of the engine, as a shadow map of
    // three.js does, changes nothing in the layers after it: the lines and the buildings are drawn (#5390).
    if (mode === 'main') {
        const left = await page.evaluate(async () => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), box = [[[-.002, -.002], [.002, -.002], [.002, .002], [-.002, .002], [-.002, -.002]]], out = {};
            for (const units of [0, 6]) {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const m = new Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 15, pitch: 45, style: {version: 8,
                    sources: {b: {type: 'geojson', data: {type: 'Polygon', coordinates: box}}, l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-.01, -.0026], [.01, -.0026]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'line', source: 'l', paint: {'line-color': '#f00', 'line-width': 10}},
                        {id: 'b', type: 'fill-extrusion', source: 'b', paint: {'fill-extrusion-color': '#00f', 'fill-extrusion-height': 40}}]}});
                await new Promise(r => m.once('load', r));
                let runs = 0;
                m.addLayer({id: 'c', type: 'custom', renderingMode: '3d', render(gl) {
                    runs++;
                    for (let i = 0; i < units; i++) {
                        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
                        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 4, 4, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
                        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
                        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                    }
                }}, 'l');
                for (let i = 0; i < 100 && !runs; i++) await new Promise(r => setTimeout(r, 50));
                const n = {line: 0, building: 0};
                await new Promise(r => { m.once('render', () => {
                    const gl = m.getCanvas().getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
                    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
                    for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] < 60) n.line++; else if (px[i] < 60 && px[i + 1] < 60 && px[i + 2] > 60) n.building++;
                    r();
                }); m.triggerRepaint(); });
                out[units] = {...n, runs: runs > 0};
                m.remove(); el.remove();
            }
            return out;
        });
        check('[main] a custom layer that leaves a depth texture with a compare mode bound: the line and the building after it are drawn (#5390)',
            left[0].line > 500 && left[0].building > 1000 && left[6].runs && left[6].line === left[0].line && left[6].building === left[0].building, JSON.stringify(left));
    }

    // A map in a `display: none` container fires `load` and `idle`, as in MapLibre GL JS 6.17, and after `display: block`
    // the map draws at its new size and fires `idle` again (#964).
    const hidden = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'display:none;width:300px;height:200px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}, renderer, attributionControl: false});
        const within = (type, ms) => new Promise(r => { m.once(type, () => r(true)); setTimeout(() => r(false), ms); });
        const [load, idle] = await Promise.all([within('load', 10000), within('idle', 10000)]);
        el.style.display = 'block';
        const shown = await within('idle', 10000), out = {load, idle, shown, width: m.getCanvas().width, want: Math.round(300 * devicePixelRatio)};
        m.remove(); el.remove();
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] a map in a display:none container fires load and idle, and draws once shown (#964)`, hidden.load && hidden.idle && hidden.shown && hidden.width === hidden.want, JSON.stringify(hidden));

    // The picture of an image source is part of the first complete picture: `idle` waits for it, as in MapLibre GL JS
    // 6.17 (`ImageSource.loaded()`). A picture that fails to load does not hold `idle` back, and the map says once what
    // failed (#1449). The server answers the picture 400 ms late, so that a map that does not wait is idle before it.
    const redPng = Buffer.from((await page.evaluate(() => { const c = Object.assign(document.createElement('canvas'), {width: 8, height: 8}), g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 8, 8); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
    await page.route('**/slow-1449.png', async r => { await new Promise(t => setTimeout(t, 400)); await r.fulfill({status: 200, contentType: 'image/png', body: redPng}); });
    const picture = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8,
            sources: {a: {type: 'image', url: location.origin + '/slow-1449.png', coordinates: [[-170, 80], [-10, 80], [-10, -80], [-170, -80]]}, b: {type: 'image', url: location.origin + '/no-such-1449.png', coordinates: [[10, 80], [170, 80], [170, -80], [10, -80]]}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'a', type: 'raster', source: 'a'}, {id: 'b', type: 'raster', source: 'b'}]}});
        const said = []; m.on('error', e => said.push(String(e.error?.message ?? e.message)));
        const idle = await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 15000); });
        const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
        g.drawImage(bmp, 0, 0);
        const px = Array.from(g.getImageData(Math.round(bmp.width * 0.25), Math.round(bmp.height / 2), 1, 1).data).slice(0, 3);
        m.remove(); el.remove();
        return {idle, px, said};
    }, mode).catch(e => ({error: String(e)}));
    await page.unroute('**/slow-1449.png');
    check(`[${mode}] the first idle comes after the picture of an image source has loaded, and a picture that fails says so once (#1449)`,
        picture.idle && picture.px?.[0] > 200 && picture.px[1] < 60 && picture.said?.length === 1 && picture.said[0].includes('no-such-1449.png'), JSON.stringify(picture));
    // The fog of the `sky` over the ground without 3D terrain, flat and on the globe, as MapLibre GL JS 6.23 draws it: under the
    // buildings, over the other layers (#5190). Each library draws the same views on the page, and the pictures are compared.
    {
        // With `then` (values for `setSky`) the result is two pictures, before and after that call on the same map.
        const fogShot = async (lib, view, fog, then) => {
            const [width, height] = view.hills ? [250, 200] : [500, 400], pictures = [];
            let drawn;
            const shoot = async () => { pictures.push(PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width, height}})).data); };
            try {
            drawn = await page.evaluate(async ({lib, view, fog, renderer, width, height}) => {
                const ml = lib === 'ml', mod = await import(ml ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (ml) mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                const el = window.fog5190El = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${width}px;height:${height}px;z-index:1000;background:#fff`}));
                const {globe, wide, bare, model, later, world, hills, turnOn, ...camera} = view, [lng, lat] = camera.center, u = 90 / 2 ** camera.zoom;
                const square = (x, y, w) => ({type: 'geojson', data: {type: 'Polygon', coordinates: [[[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]]]}});
                const style = {version: 8, ...globe && {projection: {type: globe}}, sky: {'sky-color': '#199ef3', 'horizon-color': '#f0f8ff', 'fog-color': '#ff8800', 'fog-ground-blend': fog ? 0.2 : 1, 'horizon-fog-blend': 0.6},
                    sources: {tower: square(lng - u / 2, lat + u, u / 2), field: wide ? square(lng - 80 * u, lat - 80 * u, 160 * u) : world ? {type: 'geojson', maxzoom: 14, data: {type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]]}} : square(lng + u / 2, lat, u)}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#cfe8c0'}},
                        {id: 'tower', type: 'fill-extrusion', source: 'tower', paint: {'fill-extrusion-color': '#8844cc', 'fill-extrusion-height': u * 111000}}, {id: 'field', type: 'fill', source: 'field', paint: {'fill-color': '#4a8f4a'}}].slice(0, bare ? 1 : 3)};
                // (3D terrain: hills of `hills` meters, the same picture for each elevation tile.)
                if (hills) {
                    const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), x = c.getContext('2d'), image = x.createImageData(256, 256);
                    for (let i = 0; i < 65536; i++) { const h = Math.round(hills / 2 * (1 + Math.sin(i % 256 / 128 * Math.PI) * Math.sin((i >> 8) / 128 * Math.PI))); image.data.set([128 + (h >> 8), h & 255, 0, 255], i * 4); }
                    x.putImageData(image, 0, 0);
                    style.sources.dem = {type: 'raster-dem', tiles: [c.toDataURL()], encoding: 'terrarium', tileSize: 256, maxzoom: Math.floor(camera.zoom)};
                    if (!turnOn) style.terrain = {source: 'dem'};
                }
                const map = window.fog5190 = new mod.Map({container: el, style, attributionControl: false, maxPitch: 85, ...ml ? {} : {renderer}, ...camera});
                const settled = () => new Promise(r => { map.once('idle', () => r(true)); setTimeout(() => r(false), 30000); });
                let idle = await settled();
                // (A `setSky` with one property: the fog keeps the other ones, #5229.)
                if (later && idle) { map.setSky(later); idle = await settled(); }
                if (turnOn && idle) { map.setTerrain({source: 'dem'}); idle = await settled(); }
                // (A '3d' custom layer before the layer `model.before`: a wall at `model.at` that draws with the prelude of each library.)
                if (model && idle) {
                    const x = l => (180 + l) / 360, y = l => (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360))) / 360;
                    const [a, b, d, h] = [x(lng + model.at[0] * u), x(lng + model.at[1] * u), y(lat + model.at[2] * u), model.at[3] * u];
                    let prog, buf;
                    map.addLayer({id: 'model', type: 'custom', renderingMode: '3d', onAdd(m, gl) { buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([a, d, 0, b, d, 0, a, d, h, b, d, h]), gl.STATIC_DRAW); },
                        render(gl, args) {
                            if (!prog) {
                                const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
                                prog = gl.createProgram();
                                gl.attachShader(prog, shader(gl.VERTEX_SHADER, `#version 300 es\n${args.shaderData.vertexShaderPrelude}\n${args.shaderData.define}\nin vec3 q; void main() { gl_Position = projectTileWithElevation(q.xy, q.z); }`));
                                gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 o; void main() { o = vec4(0.1, 0.1, 0.9, 1.0); }'));
                                gl.linkProgram(prog);
                            }
                            gl.useProgram(prog);
                            const data = args.defaultProjectionData, at = k => gl.getUniformLocation(prog, 'u_projection_' + k);
                            gl.uniformMatrix4fv(at('matrix'), false, data.mainMatrix); gl.uniformMatrix4fv(at('fallback_matrix'), false, data.fallbackMatrix);
                            gl.uniform4f(at('tile_mercator_coords'), ...data.tileMercatorCoords); gl.uniform4f(at('clipping_plane'), ...data.clippingPlane); gl.uniform1f(at('transition'), data.projectionTransition);
                            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
                            const q = gl.getAttribLocation(prog, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 3, gl.FLOAT, false, 0, 0);
                            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                        }}, model.before);
                    map.triggerRepaint();
                    idle = await settled();
                }
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                return idle;
            }, {lib, view, fog, renderer: mode, width, height});
            await shoot();
            if (then && drawn) {
                drawn = await page.evaluate(async sky => {
                    const idle = new Promise(r => { window.fog5190.once('idle', () => r(true)); setTimeout(() => r(false), 30000); });
                    window.fog5190.setSky(sky);
                    const done = await idle;
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                    return done;
                }, then);
                await shoot();
            }
            } finally { await page.evaluate(() => { window.fog5190?.remove(); window.fog5190El?.remove(); window.fog5190 = window.fog5190El = undefined; }); }
            if (!drawn) throw new Error(`the map of ${lib} was not idle in 30 s`);
            return then ? pictures : pictures[0];
        };
        // The share of the pixels, in percent, that differ by more than 12 of 255 in a channel.
        const differs = (a, b, i) => [0, 1, 2].some(k => Math.abs(a[i + k] - b[i + k]) > 12);
        const apart = (a, b, counts = () => true) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (counts(i) && differs(a, b, i)) n++; return n / a.length * 400; };
        // The share of the pixels, in percent, that have the color of the background and show no ground, or the reverse. A pixel
        // shows ground when its line of sight meets the sphere (in pixels, from the camera, with y up and the view along -z).
        const offGround = (pixels, {center, zoom, pitch}) => {
            const width = 500, height = 400, rad = Math.PI / 180, far = 1.5 * height, up = Math.cos(pitch * rad); // (1.5: the field of view of 36.87°)
            const radius = 512 * 2 ** zoom / (2 * Math.PI * Math.cos(center[1] * rad)), y0 = -radius * Math.sin(pitch * rad), z0 = -far - radius * up;
            let n = 0;
            for (let i = 0; i < pixels.length; i += 4) {
                const x = i / 4 % width + 0.5 - width / 2, y = height / 2 - Math.floor(i / 4 / width) - 0.5;
                const along = (y * y0 - far * z0) / Math.hypot(x, y, far), ground = along > 0 && along * along >= far * far + 2 * far * radius * up;
                if (ground !== [0xcf, 0xe8, 0xc0].every((c, k) => Math.abs(pixels[i + k] - c) <= 12)) n++;
            }
            return n / pixels.length * 400;
        };
        const fogs = {};
        try {
            for (const [name, view] of [['flat', {center: [0, 0], zoom: 12, pitch: 75}], ['turned', {center: [0, 40], zoom: 5, pitch: 66, bearing: 30, roll: 10}], ['globe', {center: [0, 0], zoom: 8, pitch: 70, globe: 'globe'}],
                // (Near the ground: cells of tiles of zoom 5 lie deeper under the sphere than this camera is above it.)
                ['near', {center: [8.5417, 47.3769], zoom: 16, pitch: 78, globe: 'vertical-perspective'}]]) {
                // (`sky`: the pixels that differ without fog too. In WebKit on Linux MapLibre GL JS draws another sky above the globe
                // than in Chromium, 15% to 18% of the picture, and this library does not. They are no fault of the fog.)
                const ml = await fogShot('ml', view, true), clear = await fogShot('ml', view, false), ours = await fogShot('mjr', view, false);
                fogs[name] = {off: apart(ml, await fogShot('mjr', view, true), i => !differs(clear, ours, i)), fog: apart(ml, clear), sky: apart(clear, ours)};
            }
            {
                const view = {center: [0, 0], zoom: 12, pitch: 75}, later = {'fog-ground-blend': 0.5}, ml = await fogShot('ml', {...view, later}, true);
                fogs.setSky = {off: apart(ml, await fogShot('mjr', {...view, later}, true)), before: apart(ml, await fogShot('ml', view, true))};
            }
            // A '3d' custom layer before the last ground layer stays clear of the fog, with a building below it and above it.
            for (const [name, before] of [['model', 'field'], ['modelUnderBuilding', 'tower']]) {
                const view = {center: [0, 0], zoom: 12, pitch: 75, model: {before, at: [-1.2, 0.4, 2, 90000]}};
                const ml = await fogShot('ml', view, true);
                fogs[name] = {off: apart(ml, await fogShot('mjr', view, true))};
            }
            // On the globe the depth of the sphere comes with such a layer, and the fog must not fight it: a wall behind the camera changes nothing.
            const globe = {center: [8.5417, 47.3769], zoom: 8, pitch: 75, globe: 'vertical-perspective', wide: true};
            fogs.sphere = {off: apart(await fogShot('mjr', globe, true), await fogShot('mjr', {...globe, model: {before: 'field', at: [0, 0.01, -60, 0]}}, true))};
            // The background covers the ground at a high zoom too (#5223): the first view needs small cells of the grid, and in
            // the last one the camera is 2 m above the ground, where rounding decided the side of the horizon. The reference is
            // the sphere itself and not the picture of MapLibre GL JS, whose sky is one flat color in WebKit on Linux: its shader
            // computes with distances of the globe in `mediump`, and in `highp` the sky is right (#5289). `ml` is only printed.
            for (const [center, zoom, pitch] of [[[8.5417, 47.3769], 16, 78], [[8.5417, 0], 18, 85], [[8.5417, 60], 20, 85]]) {
                const view = {center, zoom, pitch, globe: 'vertical-perspective', bare: true}, wrong = pixels => offGround(pixels, view);
                (fogs.ground ??= []).push({mjr: wrong(await fogShot('mjr', view, false)), ml: wrong(await fogShot('ml', view, false))});
            }
            // A building stays in front of the near plane (#5224), and it and a fill are at the place where MapLibre GL JS draws them (#5219).
            const building = pixels => { let n = 0; for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 2] > pixels[i + 1] + 40) n++; return n; };
            for (const [zoom, pitch] of [[16, 60], [17, 0], [20, 60]]) {
                const view = {center: [8.5417, 47.3769], zoom, pitch, globe: 'vertical-perspective'}, ours = await fogShot('mjr', view, false), ml = await fogShot('ml', view, false);
                (fogs.high ??= []).push({zoom, pitch, mjr: building(ours), ml: building(ml), off: apart(ours, ml)});
            }
            // A `fill` of the world covers the ground near the camera, in triangles much larger than the view that go behind the camera.
            const filled = pixels => { let n = 0; for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 90 && pixels[i + 1] > 120 && pixels[i + 2] < 90) n++; return n; };
            for (const [zoom, pitch] of [[20, 85], [22, 60], [22, 85]]) {
                const view = {center: [8.5417, 47.3769], zoom, pitch, globe: 'vertical-perspective', world: true};
                (fogs.large ??= []).push({zoom, pitch, mjr: filled(await fogShot('mjr', view, false)), ml: filled(await fogShot('ml', view, false))});
            }
            // Such a `fill` reaches the sky on a flat map too: at a high zoom the ground ends above the horizon, and the background was
            // in its place there, in up to 11 rows of pixels (#5475).
            const bare = pixels => { let n = 0; for (let i = 0; i < pixels.length; i += 4) if ([0xcf, 0xe8, 0xc0].every((c, k) => Math.abs(pixels[i + k] - c) <= 12)) n++; return n; };
            for (const zoom of [17, 18, 19, 20]) {
                const pixels = await fogShot('mjr', {center: [8.5417, 47.3769], zoom, pitch: 80, bearing: 20, world: true}, false);
                (fogs.edge ??= []).push({zoom, fill: filled(pixels), background: bare(pixels)});
            }
            // Where four tiles meet at the map center, no row or column of pixels between two tiles of that `fill` is left out (3,357 pixels were).
            const seam = {center: [-90, 66.51326044311186], zoom: 22, pitch: 60, globe: 'vertical-perspective', world: true};
            fogs.seam = {mjr: filled(await fogShot('mjr', seam, false)), ml: filled(await fogShot('ml', seam, false))};
        } catch (e) { fogs.error = String(e); }
        check(`[${mode}] vertical-perspective: buildings and fills at zoom 16 to 20 are drawn as in MapLibre GL JS (#5224, #5219)`,
            !fogs.error && fogs.high.every(v => v.ml > 500 && Math.abs(v.mjr - v.ml) < v.ml * 0.02 && v.off < 0.5), JSON.stringify(fogs.error ?? fogs.high));
        check(`[${mode}] vertical-perspective: a large fill covers the ground at zoom 20 and 22 and a high pitch (#5219)`,
            !fogs.error && fogs.large.every(v => v.ml > 100000 && Math.abs(v.mjr - v.ml) < v.ml * 0.01), JSON.stringify(fogs.error ?? fogs.large));
        check(`[${mode}] a large fill covers the ground up to the sky at zoom 17 to 20 and a high pitch (#5475)`,
            !fogs.error && fogs.edge.every(v => v.fill > 100000 && v.background === 0), JSON.stringify(fogs.error ?? fogs.edge));
        check(`[${mode}] vertical-perspective: a large fill has no gaps between its tiles at zoom 22 (#5219)`,
            !fogs.error && fogs.seam.ml > 100000 && Math.abs(fogs.seam.mjr - fogs.seam.ml) < 50, JSON.stringify(fogs.error ?? fogs.seam));
        check(`[${mode}] vertical-perspective: the background covers the ground at zoom 16 to 20 and a high pitch (#5223)`,
            !fogs.error && fogs.ground.every(off => off.mjr < 1), JSON.stringify(fogs.error ?? fogs.ground));
        check(`[${mode}] sky: the fog without 3D terrain, flat and on the globe, is that of MapLibre GL JS (#5190)`,
            !fogs.error && ['flat', 'turned', 'globe', 'near'].every(k => fogs[k].fog > 10 && fogs[k].off < 2 && fogs[k].sky < (browserName === 'webkit' ? 25 : 2)) && fogs.setSky.off < 1 && fogs.setSky.before > 5 && fogs.model.off < 1 && fogs.modelUnderBuilding.off < 1 && fogs.sphere.off < 0.1, JSON.stringify(fogs));
        // The same with 3D terrain, whose mesh draws the fog. (`off` leaves out the pixels that differ without fog too, as above.)
        // Each library uses one map for the pictures with and without fog. `turnOn`: this library's map gets its 3D terrain after
        // the first frames with fog, because that fog must not get into the pictures of the ground.
        for (const [name, issue, view] of [['3D terrain', 5209, {center: [0.01, 0.01], zoom: 12, pitch: 75, hills: 600}], ['3D terrain on the globe', 5210, {center: [0, 0.01], zoom: 8, pitch: 70, globe: 'globe', hills: 6000}]]) {
            let got;
            try {
                const noFog = {'fog-ground-blend': 1}, [ml, clear] = await fogShot('ml', view, true, noFog), [foggy, ours] = await fogShot('mjr', {...view, turnOn: true}, true, noFog);
                got = {off: apart(ml, foggy, i => !differs(clear, ours, i)), fog: apart(ml, clear), sky: apart(clear, ours)};
            } catch (e) { got = {error: String(e)}; }
            check(`[${mode}] sky: the fog on ${name} is that of MapLibre GL JS (#${issue})`, got.fog > 10 && got.off < 1 && got.sky < (browserName === 'webkit' ? 25 : 2), JSON.stringify(got));
        }
    }
    // #3945: the compat entry draws no grid on the tiles that have not arrived (the tiles of `v` never answer), unless
    // `setLoadingGrid(true)` or the option `loadingGrid` turns it on. The map is never idle, so `toBlob` would wait: the map
    // is read from screenshots of the page, once its corner has the color of the background (#f0e8d8).
    // The held requests are answered (an empty tile) before the route goes, so that none reaches the server: it would answer 404.
    const held = [];
    await page.route(/\/t3945c\//, route => { held.push(route); });
    const grid = {};
    try {
        const make = loadingGrid => page.evaluate(async ([renderer, loadingGrid]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            window.grid3945?.remove(); window.grid3945El ??= document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:200px;height:160px;z-index:1000;background:#000'}));
            const style = {version: 8, sources: {v: {type: 'vector', tiles: [location.origin + '/t3945c/{z}/{x}/{y}.pbf']}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f0e8d8'}}, {id: 'f', type: 'fill', source: 'v', 'source-layer': 'water'}]};
            window.grid3945 = new mod.Map({container: window.grid3945El, renderer, attributionControl: false, center: [0, 0], zoom: 1, style, ...loadingGrid && {loadingGrid}});
        }, [mode, loadingGrid]);
        // The pixels that differ from the background, or -1 while the corner does not have its color.
        const lines = async () => {
            const {data: d} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 200, height: 160}})), off = i => Math.abs(d[i] - 0xf0) + Math.abs(d[i + 1] - 0xe8) + Math.abs(d[i + 2] - 0xd8) > 12;
            if (off(0)) return -1;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (off(i)) n++;
            return n;
        };
        const until = async ok => { let n; for (const end = performance.now() + 20000; performance.now() < end; await new Promise(r => setTimeout(r, 100))) if (ok(n = await lines())) return n; return n; };
        await make();
        // (Half a second after the background shows: the grid of the main entry shows in the same frame as the background.)
        if (await until(n => n >= 0) >= 0) await new Promise(r => setTimeout(r, 500));
        grid.default = await lines();
        // (Each wait lasts up to 20 seconds: in Firefox the page sometimes stops for 10 seconds, its timers included, and a
        // frame that the worker drew with the grid shows only after that; #4351. `ms` says how long the grid took.)
        await page.evaluate(() => window.grid3945.setLoadingGrid(true));
        const asked = performance.now();
        grid.set = await until(n => n > 100) > 100;
        grid.ms = Math.round(performance.now() - asked);
        await make(true);
        grid.option = await until(n => n > 100) > 100;
    } catch (e) { grid.error = String(e); }
    await page.evaluate(() => { window.grid3945?.remove(); window.grid3945El?.remove(); window.grid3945 = window.grid3945El = undefined; });
    await Promise.all(held.map(route => route.fulfill({status: 200, body: ''}).catch(() => {})));
    await page.unroute(/\/t3945c\//);
    check(`[${mode}] the compat entry draws no grid where tiles have not arrived, unless setLoadingGrid(true) or the option loadingGrid turns it on (#3945)`,
        JSON.stringify({...grid, ms: undefined}) === JSON.stringify({default: 0, set: true, option: true}), JSON.stringify(grid));
    // #2346: at the `idle` after `setData` of another source, `getCanvas().toBlob()` in the `idle` listener and
    // `map.toBlob()` give the map with its symbols (a red icon at the center), on Mercator and on the globe, with
    // `preserveDrawingBuffer` as a page that reads the canvas writes it.
    const symbolsAtIdle = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
        const red = async blob => {
            const bmp = await createImageBitmap(blob), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            g.drawImage(bmp, 0, 0);
            const d = g.getImageData(0, 0, bmp.width, bmp.height).data;
            let n = 0;
            for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
            return Math.round(n / (bmp.width / 300) ** 2);
        };
        for (const projection of ['mercator', 'globe']) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 2, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, projection: {type: projection}, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}, o: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'o', type: 'circle', source: 'o', paint: {'circle-color': '#00f', 'circle-radius': 4}},
                        {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'red'}}]}});
            m.addImage('red', {width: 20, height: 20, data: new Uint8Array(20 * 20 * 4).map((_, i) => i % 4 === 0 || i % 4 === 3 ? 255 : 0)});
            const idleBlob = () => new Promise(r => { m.once('idle', () => m.getCanvas().toBlob(r)); setTimeout(() => r(null), 15000); });
            const first = await idleBlob();
            const row = out[projection] = {first: first && await red(first)};
            for (let k = 1; k <= 3; k++) {
                const wait = idleBlob();
                m.getSource('o').setData({type: 'Point', coordinates: [10 * k, 5 * k]});
                const b = await wait;
                row['canvas' + k] = b && await red(b);
                row['map' + k] = await red(await m.toBlob());
            }
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: at the idle after setData of another source, getCanvas().toBlob() and map.toBlob() give the map with its symbols, on Mercator and on the globe (#2346)`,
        !symbolsAtIdle.error && Object.values(symbolsAtIdle).every(row => Object.values(row).every(n => n >= 300 && n <= 500)), JSON.stringify(symbolsAtIdle));

    // #1983: an image source whose corners make a concave shape is drawn as in MapLibre GL JS 6.17, in Mercator and on
    // the globe: the picture is stretched bilinearly, and the parts that the stretch turns over are not drawn. For these
    // corners MapLibre draws only a small shape above the inner corner (0, 10): (0, 20) is red, while (0, -20) in the
    // lower point and (-30, 35) in the left arm stay white. Before the fix both arms of a V were drawn. With corners 0, 1
    // and 2 on one line, MapLibre culls the whole picture (a cross of 0 is not flipped in `hasWrongWindingOrder`), so
    // (-10, 20) stays white.
    const concave = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const c = Object.assign(document.createElement('canvas'), {width: 8, height: 8}), g = c.getContext('2d');
        g.fillStyle = '#f00'; g.fillRect(0, 0, 8, 8);
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:400px'})), out = {};
        const corners = {concave: [[-40, 50], [0, 10], [40, 50], [0, -40]], line: [[-30, 40], [-30, 0], [-30, -40], [30, 40]]};
        for (const type of ['mercator', 'globe']) for (const shape of ['concave', 'line']) {
            const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 5], zoom: 0.6, style: {version: 8, projection: {type},
                sources: {i: {type: 'image', url: c.toDataURL(), coordinates: corners[shape]}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'i', type: 'raster', source: 'i'}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await m.toBlob()), k = bmp.width / 400, cv = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), cg = cv.getContext('2d');
            cg.drawImage(bmp, 0, 0);
            const red = ll => { const p = m.project(ll); return cg.getImageData(Math.round(p.x * k), Math.round(p.y * k), 1, 1).data[1] < 100; };
            if (shape === 'line') out[type].line = red([-10, 20]);
            else out[type] = {inside: red([0, 20]), point: red([0, -20]), arm: red([-30, 35])};
            m.remove();
        }
        el.remove();
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: an image source with a concave shape of corners, or with corners 0, 1 and 2 on one line, is drawn as in MapLibre GL JS, in Mercator and on the globe (#1983)`,
        ['mercator', 'globe'].every(t => concave[t]?.inside && !concave[t].point && !concave[t].arm && concave[t].line === false), JSON.stringify(concave));
    // #1953: a pitched map at rest moves a raster image by less than a pixel onto the pixels of the screen, as MapLibre GL JS
    // (served at /ml/) does at any pitch. A checker of 4 texels with linear filtering shows a shift of half a pixel at
    // its edges: without the snap about 14 % of the pixels differ from MapLibre at pitch 30, with it almost none.
    const pitchSnap = await page.evaluate(async renderer => {
        const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
        g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff';
        for (let i = 0; i < 256; i += 4) for (let j = 0; j < 256; j += 4) if ((i + j) / 4 % 2) g.fillRect(i, j, 4, 4);
        const style = {version: 8, sources: {i: {type: 'image', url: c.toDataURL(), coordinates: [[-10, 10], [10, 10], [10, -10], [-10, -10]]}},
            layers: [{id: 'i', type: 'raster', source: 'i', paint: {'raster-fade-duration': 0}}]};
        const pixels = async lib => {
            const mod = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import('/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:301px;height:201px'}));
            const m = new mod.Map({container: el, renderer, attributionControl: false, pixelRatio: 1, canvasContextAttributes: {preserveDrawingBuffer: true},
                center: [0.37, 0.21], zoom: 3.17, pitch: 30, style});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(lib === 'ml' ? m.getCanvas() : await m.toBlob()), cv = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), cg = cv.getContext('2d');
            cg.drawImage(bmp, 0, 0);
            m.remove(); el.remove();
            return cg.getImageData(0, 0, cv.width, cv.height).data;
        };
        const a = await pixels('compat'), b = await pixels('ml');
        if (a.length !== b.length) return {error: `sizes ${a.length} and ${b.length}`};
        let differ = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 64) differ++;
        return {differ: +(400 * differ / a.length).toFixed(2)};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: a pitched map at rest draws a raster image on whole pixels, as MapLibre GL JS does (#1953)`,
        pitchSnap.differ < 1, JSON.stringify(pitchSnap));

    // #4078: while the map zooms and turns, an icon without text is drawn where it falls, as in MapLibre GL JS, and not
    // on whole device pixels, where each icon jumps at its own moment and the icons wiggle against the map. At rest it
    // is on whole device pixels again. The icon is a magenta square of 9 pixels in a white border on white, so its
    // center is the centroid of its magenta (a pixel between magenta and white counts by its share of magenta), and on
    // whole pixels that centroid is on the middle of a device pixel. Three layers are checked: icons that the GPU places
    // (`icon-allow-overlap` and `icon-ignore-placement`), icons that are placed among the labels, and the same image in
    // text (`format` with `image`), which sits a few pixels off its point, so that it is judged by how far that offset
    // moves over the frames of the move. Without the fix nearly every frame is more than 0.25 px off (about 0.75 px at
    // worst), and with it none was. Each frame is measured against the camera of its own `render` only. The worker posts each
    // `frame` in the task after its drawing in every browser, so a frame does not match the camera of the `render` before
    // (in WebKit a read of the canvas in a handler of `render` got the frame before, and those icons were up to 4.3 px
    // off; #4192, #4519). A few frames may still be over on a loaded machine.
    const iconGlide = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
        for (const kind of ['gpu', 'placed', 'text']) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:300px'}));
            const C = [-74.0065, 40.7085], feats = [];
            for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) feats.push({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [C[0] + i * 0.0011 + 0.00013 * j, C[1] + j * 0.0008 + 0.00007 * i]}});
            const m = new mod.Map({container: el, renderer, attributionControl: false, center: C, zoom: 14.3, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
                style: {version: 8, sources: {pts: {type: 'geojson', data: {type: 'FeatureCollection', features: feats}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(r => { m.once('load', r); setTimeout(r, 15000); });
            const r = devicePixelRatio, n = 11 * r, data = new Uint8Array(n * n * 4);
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data.set(x < r || y < r || x >= n - r || y >= n - r ? [255, 255, 255, 255] : [255, 0, 255, 255], (y * n + x) * 4);
            m.addImage('sq', {width: n, height: n, data}, {pixelRatio: r});
            m.addLayer({id: 'sq', type: 'symbol', source: 'pts', layout: kind === 'text' ? {'text-field': ['format', ['image', 'sq']], 'text-allow-overlap': true, 'text-ignore-placement': true}
                : {'icon-image': 'sq', ...kind === 'gpu' ? {'icon-allow-overlap': true, 'icon-ignore-placement': true} : {}}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const cv = m.getCanvas(), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(cv.width, cv.height) : Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height})).getContext('2d', {willReadFrequently: true}); // (WebKit on Windows has no OffscreenCanvas; #4180)
            /** The centroid of the magenta of each icon in device pixels, and its distance in CSS pixels from where `project()` puts its point. */
            const project = () => feats.map(f => m.project(f.geometry.coordinates));
            /** For each icon, `{n, cx, cy}` (`n` is the index of its point) and its offset in CSS pixels from its point (`d`, `[dx, dy]`) in the list of points `cam`. */
            const read = (cam = project()) => {
                g.clearRect(0, 0, cv.width, cv.height); g.drawImage(cv, 0, 0);
                return feats.map((f, n) => {
                    const p = cam[n], px = p.x * r, py = p.y * r, R = Math.ceil(12 * r), x0 = Math.round(px) - R, y0 = Math.round(py) - R;
                    if (x0 < 0 || y0 < 0 || x0 + 2 * R >= cv.width || y0 + 2 * R >= cv.height) return null;
                    const d = g.getImageData(x0, y0, 2 * R + 1, 2 * R + 1).data;
                    let sw = 0, sx = 0, sy = 0;
                    for (let y = 0; y <= 2 * R; y++) for (let x = 0; x <= 2 * R; x++) {
                        const k = (y * (2 * R + 1) + x) * 4, w = Math.max(0, (Math.min(d[k], d[k + 2]) - d[k + 1]) / 255);
                        sw += w; sx += w * (x0 + x + 0.5); sy += w * (y0 + y + 0.5);
                    }
                    return sw < 5 ? null : {n, cx: sx / sw, cy: sy / sw, d: [sx / sw / r - cam[n].x, sy / sw / r - cam[n].y]};
                });
            };
            // (Only the frames in which the zoom or the bearing changed: the first frame of the move draws the map as at rest.)
            const seen = [];
            let before = m.getZoom() + ',' + m.getBearing();
            const on = () => {
                const now = m.getZoom() + ',' + m.getBearing(), points = project();
                if (now !== before) seen.push(read(points).filter(Boolean));
                before = now;
            };
            m.on('render', on);
            m.easeTo({zoom: 15.2, bearing: 40, duration: 1000});
            await new Promise(r => { m.once('moveend', r); setTimeout(r, 5000); });
            m.off('render', on);
            // (An image in text is judged by how far its offset moved over the frames, the diagonal of the box of its offsets,
            // and not by its distance from a mean: WebKit on Linux gave distances of 2.445 px where the means and a box of at
            // most 0.11 px were right, which is what the subtraction gives with means of 0 (#5798). Two offsets in a box of at
            // most 0.25 px are at most 0.25 px apart, and so is each from their mean. Only an image whose box is larger has
            // frames that are over: those where it is more than 0.25 px from its median, the middle value of x and of y, so
            // that a few late frames do not fail the check. An image without a finite box fails it with a text of its own.)
            const offsets = feats.map((f, n) => seen.flat().filter(i => i.n === n).map(i => i.d));
            const ranges = offsets.map(all => all.length ? Math.hypot(...[0, 1].map(k => Math.max(...all.map(d => d[k])) - Math.min(...all.map(d => d[k])))) : NaN);
            const missing = kind === 'text' ? ranges.flatMap((v, n) => Number.isFinite(v) ? [] : [n]) : [];
            const medians = offsets.map((all, n) => kind === 'text' && ranges[n] > 0.25 ? [0, 1].map(k => all.map(d => d[k]).sort((a, b) => a - b)[all.length >> 1]) : null);
            const off = i => kind !== 'text' ? Math.hypot(...i.d) : medians[i.n] ? Math.hypot(i.d[0] - medians[i.n][0], i.d[1] - medians[i.n][1]) : 0;
            const offs = seen.map(frame => Math.max(0, ...frame.map(off))), frames = offs.length, over = offs.filter(v => v > 0.25).length, worst = Math.max(0, ...offs);
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            await new Promise(r => { m.once('render', r); m.triggerRepaint(); setTimeout(r, 2000); });
            const still = read().filter(Boolean), half = v => Math.abs(v - Math.floor(v) - 0.5);
            out[kind] = {frames, over, worst: +worst.toFixed(3), icons: still.length, restOff: +Math.max(...still.map(i => Math.max(half(i.cx), half(i.cy)))).toFixed(3)};
            if (kind === 'text') out[kind].moved = +Math.max(0, ...ranges.filter(Number.isFinite)).toFixed(3);
            // (What a failure needs to show which image moved: how far the offset of each image moved over the frames, the
            // medians of those that moved more than 0.25 px, and the offsets of image 13, which is the farthest from its point,
            // in each frame.)
            const pair = d => d && d.map(v => +v.toFixed(2));
            if (missing.length) out[kind].error = `no offset for the images ${missing.join(', ')}: they were found in no frame of the move, or their offset is not a number`;
            if (kind === 'text' && (missing.length || over > frames / 10)) Object.assign(out[kind], {medians: medians.map(pair), ranges: ranges.map(v => Number.isFinite(v) ? +v.toFixed(2) : null), image13: seen.map(frame => pair(frame.find(i => i.n === 13)?.d ?? null))});
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    // (The place of an image in text at rest is not what this check is about: only the icons are checked at rest.)
    check(`[${mode}] compat: icons and images in text follow their point within 0.25 px in the frames of a zoom with a turn, and icons are on whole device pixels at rest (#4078)`,
        ['gpu', 'placed', 'text'].every(k => iconGlide[k]?.frames > 5 && !iconGlide[k].error && iconGlide[k].over <= iconGlide[k].frames / 10 && iconGlide[k].icons >= 10 && (k === 'text' || iconGlide[k].restOff < 0.05)), JSON.stringify(iconGlide));

    // #3998: an image of the sprite in text at a point, turned with the map (`text-rotation-alignment: map` at bearing 30),
    // samples only its own rectangle of the sheet, as MapLibre GL JS does with the padding of its atlas. The sheet has a
    // white image "a" with red all around it, and the map has a blue background, so a pixel with more red than green is
    // the neighbor bleeding in. Without the fix 294 pixels had it (by up to 177 of 255), and with it none.
    const sheet = new PNG({width: 48, height: 48});
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) sheet.data.set(x >= 16 && x < 32 && y >= 16 && y < 32 ? [255, 255, 255, 255] : [255, 0, 0, 255], (y * 48 + x) * 4);
    const sheetPng = PNG.sync.write(sheet), sheetJson = JSON.stringify({a: {x: 16, y: 16, width: 16, height: 16, pixelRatio: 1}, b: {x: 0, y: 0, width: 48, height: 16, pixelRatio: 1}});
    await page.route('**/sprite-3998*', r => r.fulfill(r.request().url().endsWith('.json') ? {status: 200, contentType: 'application/json', body: sheetJson} : {status: 200, contentType: 'image/png', body: sheetPng}));
    const textImageBleed = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json(), font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'})), feats = [];
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) feats.push({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-15 + i * 10 + j * 0.37, -10 + j * 10 + i * 0.29]}});
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 2, bearing: 30, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
            style: {version: 8, glyphs: style.glyphs, sprite: location.origin + '/sprite-3998', sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: feats}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00f'}},
                    {id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['format', ['image', 'a']], 'text-font': font, 'text-size': 23, 'text-rotation-alignment': 'map', 'text-allow-overlap': true, 'text-ignore-placement': true}}]}});
        await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        await new Promise(r => { m.once('render', r); m.triggerRepaint(); setTimeout(r, 2000); });
        const cv = m.getCanvas(), g = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d', {willReadFrequently: true});
        g.drawImage(cv, 0, 0);
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        let white = 0, red = 0, most = 0;
        for (let i = 0; i < d.length; i += 4) { if (d[i] > 200 && d[i + 1] > 200) white++; if (d[i] - d[i + 1] > 24) { red++; most = Math.max(most, d[i] - d[i + 1]); } }
        m.remove(); el.remove();
        return {white, red, most};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: a turned image of the sprite in text at a point samples only its rectangle of the sheet (#3998)`,
        textImageBleed.white > 1000 && textImageBleed.red === 0, JSON.stringify(textImageBleed));

    // #4038: an image in text with a `text-size` that has a value for each feature and does not change with the zoom reads single
    // texels while the map pans, as in MapLibre GL JS (only a size that changes with the zoom is filtered). The image is a 16 px
    // checkerboard of black and white pixels on a green map, so a gray pixel (red, green and blue within 8 of each other, and
    // not near 0 or 255) is a filtered one. Without the fix 255 of the 256 pixels of the image were gray in a frame of the pan.
    const textImageSize = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json(), font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 2, fadeDuration: 0, canvasContextAttributes: {preserveDrawingBuffer: true},
            style: {version: 8, glyphs: style.glyphs, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {s: 16}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0f0'}},
                    {id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['format', ['image', 'c']], 'text-font': font, 'text-size': ['get', 's'], 'text-allow-overlap': true, 'text-ignore-placement': true}}]}});
        const d = new Uint8Array(16 * 16 * 4);
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) d.set((x + y) & 1 ? [255, 255, 255, 255] : [0, 0, 0, 255], (y * 16 + x) * 4);
        m.addImage('c', {width: 16, height: 16, data: d}, {pixelRatio: 1});
        await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        let gray = 0, sharp = 0, frames = 0;
        m.on('render', () => {
            if (!m.isMoving()) return;
            const cv = m.getCanvas(), g = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d', {willReadFrequently: true});
            g.drawImage(cv, 0, 0);
            const px = g.getImageData(0, 0, cv.width, cv.height).data;
            let bw = 0, mid = 0;
            for (let i = 0; i < px.length; i += 4) if (Math.abs(px[i] - px[i + 1]) < 8 && Math.abs(px[i] - px[i + 2]) < 8) { if (px[i] < 20 || px[i] > 235) bw++; else mid++; }
            frames++; gray = Math.max(gray, mid); sharp = Math.max(sharp, bw);
        });
        m.panBy([40.5, 20.3], {duration: 1500});
        await new Promise(r => setTimeout(r, 2200));
        m.remove(); el.remove();
        return {frames, gray, sharp};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] compat: an image in text with a size for each feature, constant over the zoom, reads single texels while the map pans (#4038)`,
        textImageSize.frames > 3 && textImageSize.sharp >= 200 && textImageSize.gray === 0, JSON.stringify(textImageSize));

    // Paint transitions (#960), as in MapLibre GL JS: setPaintProperty and setStyle with `diff` move a colour over the
    // layer's `*-transition` (here 3 s), `idle` waits for the end, and setStyle with `diff: false` changes it at once.
    // (`toBlob` waits for `idle`, so a screenshot of the page reads the colour in the middle.)
    const transitions = await (async () => {
        const red = async () => page.evaluate(async png => { const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d'); c.drawImage(bmp, 0, 0); return c.getImageData(0, 0, 1, 1).data[0]; }, (await page.screenshot({clip: {x: 50, y: 40, width: 1, height: 1}})).toString('base64'));
        const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
        // (`idled` is set by the first `idle` after a change. The listener goes on with the change, because a slow machine can
        // finish the transition before the next step of the check, and a listener added after that `idle` waits forever; #2138.)
        const idle = what => page.waitForFunction(() => window.idled, null, {polling: 50, timeout: 20000}).catch(() => { throw new Error(`no idle within 20 s after ${what}`); });
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const style = window.transitionStyle = c => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': c, 'background-color-transition': {duration: 3000, delay: 0}}}]});
            const el = window.transitionEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:100px;height:80px;z-index:99999'}));
            const m = window.transitionMap = new mod.Map({container: el, style: style('#000'), center: [0, 0], zoom: 1, renderer, attributionControl: false});
            if (!await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); })) throw new Error('no first idle within 20 s');
        }, mode);
        await wait(100);
        out.start = await red();
        await page.evaluate(() => { window.idled = false; window.transitionMap.setPaintProperty('bg', 'background-color', '#f00'); window.transitionMap.once('idle', () => window.idled = true); });
        await wait(1500);
        out.middle = await red(); out.idleInMiddle = await page.evaluate(() => window.idled);
        await idle('setPaintProperty'); await wait(100); out.end = await red();
        await page.evaluate(() => { window.idled = false; window.transitionMap.setStyle(window.transitionStyle('#000')); window.transitionMap.once('idle', () => window.idled = true); });
        await wait(1500); out.diffMiddle = await red();
        await idle('setStyle with diff');
        await page.evaluate(() => window.transitionMap.setStyle(window.transitionStyle('#f00'), {diff: false}));
        await wait(300); out.instant = await red();
        await page.evaluate(() => { window.transitionMap.remove(); window.transitionEl.remove(); });
        return out;
    })().catch(async e => { await page.evaluate(() => { window.transitionMap?.remove(); window.transitionEl?.remove(); }).catch(() => {}); return {error: String(e)}; });
    check(`[${mode}] paint transitions: setPaintProperty and setStyle with diff move a colour over its transition, idle waits, diff: false is at once (#960)`,
        transitions.start === 0 && transitions.middle > 40 && transitions.middle < 215 && !transitions.idleInMiddle && transitions.end === 255 && transitions.diffMiddle > 40 && transitions.diffMiddle < 215 && transitions.instant === 255, JSON.stringify(transitions));


    // Paint transitions of a symbol layer and of a fill-extrusion layer move over the transition and build no tiles again
    // (#972): `text-color` and `fill-extrusion-height` are read while they move over 12 s (the middle is the first picture with a red above 80). The text is on a black background,
    // so its largest red is its color; the extrusion (green) is counted in pixels.
    const layerTransitions = await (async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const stats = async () => page.evaluate(async png => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
            let max = 0, n = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] > max) max = d[i]; if (d[i + 1] > 60) n++; }
            return {max, n};
        }, (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})).toString('base64'));
        const out = {};
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = window.layerEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'}));
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-8, -8], [8, -8], [8, 8], [-8, 8], [-8, -8]]]}};
            const m = window.layerMap = new mod.Map({container: el, renderer, center: [0, 0], zoom: 3, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8,
                sources: {s: {type: 'geojson', data: square}, p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                    {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#0a0', 'fill-extrusion-height': 0, 'fill-extrusion-height-transition': {duration: 12000, delay: 0}}},
                    {id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'WWW', 'text-size': 60, 'text-allow-overlap': true, 'text-pitch-alignment': 'viewport'}, paint: {'text-color': '#200', 'text-color-transition': {duration: 12000, delay: 0}}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        }, mode);
        await wait(200);
        out.start = await stats();
        await page.evaluate(() => { const m = window.layerMap; window.layerIdled = false; m.once('idle', () => window.layerIdled = true); m.setPaintProperty('t', 'text-color', '#f00'); m.setPaintProperty('x', 'fill-extrusion-height', 100000); });
        for (let i = 0; i < 40; i++) { out.middle = await stats(); if (out.middle.max > 80) break; await wait(200); }
        await page.waitForFunction(() => window.layerIdled, null, {timeout: 30000});
        await wait(200);
        out.end = await stats();
        await page.evaluate(() => { window.layerMap.remove(); window.layerEl.remove(); });
        return out;
    })().catch(e => ({error: String(e)}));
    check(`[${mode}] paint transitions: text-color and fill-extrusion-height move over their transition (#972)`,
        layerTransitions.start?.max < 60 && layerTransitions.middle?.max > 80 && layerTransitions.middle.max < 235 && layerTransitions.end.max > 240
        && layerTransitions.middle.n > layerTransitions.start.n + 100 && layerTransitions.end.n > layerTransitions.middle.n + 100, JSON.stringify(layerTransitions));

    // `ambient-color` and `ambient-intensity` of the light color each face of a building, also a face that the light with a
    // direction does not reach, and take away the lower bound of the color (#5191). The colors of the roof and of the wall
    // at the front are those of MapLibre GL JS 6.23.1 for the same map.
    const ambient = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'}));
        const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-8, -8], [8, -8], [8, 8], [-8, 8], [-8, -8]]]}};
        const m = new mod.Map({container: el, renderer, center: [0, -6], zoom: 3, pitch: 60, attributionControl: false, style: {version: 8, transition: {duration: 0}, sources: {s: {type: 'geojson', data: square}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#808080', 'fill-extrusion-height': 800000, 'fill-extrusion-vertical-gradient': false}}]}});
        const idle = () => new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error('no idle in 20 s')), 20000); m.triggerRepaint(); });
        const read = async (rows = [50, 100]) => {
            await idle();
            const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d'), k = bmp.width / 300;
            c.drawImage(bmp, 0, 0);
            return rows.map(y => [...c.getImageData(150 * k, y * k, 1, 1).data.slice(0, 3)]);
        };
        try {
            const out = {none: await read()};
            // A base above the height draws the walls from the inside, also with a base for each feature (#5257).
            const heights = (base, height) => { m.setPaintProperty('x', 'fill-extrusion-base', base); m.setPaintProperty('x', 'fill-extrusion-height', height); };
            heights(800000, 100000); out.inside = [await read()];
            heights(['coalesce', ['get', 'none'], 800000], 100000); out.inside.push(await read());
            heights(0, 800000);
            // The color of the light is multiplied by its alpha (#5273).
            m.setLight({color: 'rgba(255, 200, 100, 0.5)'}); out.alpha = await read(); m.setLight({color: '#ffffff'});
            m.setLight({'ambient-color': '#0000ff', 'ambient-intensity': 0.9, intensity: 0.3}); out.both = await read();
            // `fill-extrusion-ambient-occlusion-wall-intensity` and `-wall-radius` take the ambient light from the foot of the
            // wall (#5192). The two rows are near the foot, below the rows of the other readings.
            m.setPaintProperty('x', 'fill-extrusion-ambient-occlusion-wall-intensity', 1); m.setPaintProperty('x', 'fill-extrusion-ambient-occlusion-wall-radius', 400000);
            out.foot = await read([50, 100, 145, 155]);
            return out;
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e)}));
    const nearColors = (a, b, by = 2) => a?.flat().every((v, i) => Math.abs(v - b.flat()[i]) <= by);
    check(`[${mode}] light: ambient-color and ambient-intensity color the roof and the walls of a building as in MapLibre GL JS (#5191)`,
        nearColors(ambient.none, [[135, 135, 135], [102, 102, 102]]) && nearColors(ambient.both, [[41, 41, 163], [20, 20, 142]]), JSON.stringify(ambient));
    check(`[${mode}] fill-extrusion: a building with a base above its height has walls, as in MapLibre GL JS (#5257)`,
        [0, 1].every(i => nearColors(ambient.inside?.[i], [[68, 68, 68], [135, 135, 135]])), JSON.stringify(ambient.inside ?? ambient));
    check(`[${mode}] light: a color with alpha is multiplied by its alpha, as in MapLibre GL JS (#5273)`,
        nearColors(ambient.alpha, [[68, 53, 62], [51, 47, 62]]), JSON.stringify(ambient.alpha ?? ambient));
    check(`[${mode}] fill-extrusion-ambient-occlusion-wall-*: the foot of a wall is darker, and its top and the roof are not, as in MapLibre GL JS (#5192)`,
        nearColors(ambient.foot, [[41, 41, 163], [20, 20, 142], [20, 20, 91], [20, 20, 51]], 5), JSON.stringify(ambient.foot ?? ambient));

    // The two libraries draw the same picture in three cases: a change of the light in the middle of its transition (#5272), a
    // building whose height depends on the zoom and on a property between two zoom levels (#5259; a query finds it there too),
    // and the gradient of the sky at a high zoom and pitch (#5211). `off` is the share of the pixels that differ by more than 4
    // of 255, and `was` the share by which the picture of MapLibre GL JS differs from one that must look different.
    {
        const run = (lib, name) => page.evaluate(async ([lib, renderer, name]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:240px;z-index:99999'}));
            const box = (x, h) => ({type: 'Feature', properties: {h}, geometry: {type: 'Polygon', coordinates: [[[x - 0.0003, -0.0003], [x + 0.0003, -0.0003], [x + 0.0003, 0.0003], [x - 0.0003, 0.0003], [x - 0.0003, -0.0003]]]}});
            const building = height => ({id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#888', 'fill-extrusion-height': height}});
            const [zoom, pitch, layers, sky] = {light: [16, 50, [building(['get', 'h'])]], height: [15.5, 60, [building(['interpolate', ['linear'], ['zoom'], 15, 0, 16, ['get', 'h']])]],
                sky: [17, 80, [], {'sky-color': '#0000ff', 'horizon-color': '#ff0000', 'fog-ground-blend': 1}]}[name];
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom, pitch, maxPitch: 85, attributionControl: false, fadeDuration: 0, pixelRatio: 1, style: {version: 8, transition: {duration: 1000, delay: 0}, ...sky && {sky},
                sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: [box(-0.0005, 60), box(0.0005, 120)]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, ...layers]}});
            const idle = () => new Promise((r, no) => { m.once('idle', r); setTimeout(() => no(new Error(`no idle of ${lib} in 30 s (${name})`)), 30000); });
            window.look5272 = {m, el, mod, t: performance.now(), idle};
            await idle();
            if (name === 'light') { mod.setNow(window.look5272.t); m.setLight({intensity: 0.05, color: '#ff8800', position: [1.5, 20, 70]}); }
        }, [lib, mode, name]).then(async () => {
            const pictures = [];
            for (const ms of name === 'light' ? [0, 400, 700, 1100] : [0]) {
                await page.evaluate(async ([ms, light]) => {
                    const {m, mod, t} = window.look5272;
                    if (light) mod.setNow(t + ms);
                    for (let i = 0; i < 3; i++) await new Promise(r => { m.once('render', r); m.triggerRepaint(); setTimeout(r, 2000); });
                    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                }, [ms, name === 'light']);
                pictures.push(PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 240}})).data);
            }
            const found = name === 'height' && await page.evaluate(() => { const {m} = window.look5272, at = []; for (let y = 60; y < 160; y += 4) at.push(+(m.queryRenderedFeatures([190, y], {layers: ['x']}).length > 0)); return at.join(''); });
            return {pictures, found};
        }).finally(() => page.evaluate(() => { const {m, el, mod} = window.look5272 ?? {}; mod?.restoreNow(); m?.remove(); el?.remove(); window.look5272 = undefined; }));
        const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(k => Math.abs(a[i + k] - b[i + k]) > 4)) n++; return Math.round(n / a.length * 40000) / 100; };
        const shots = {};
        try { for (const name of ['light', 'height', 'sky']) shots[name] = {ml: await run('ml', name), ours: await run('ours', name)}; } catch (e) { shots.error = String(e.message).split('\n')[0]; }
        const off = name => shots[name]?.ml && shots[name].ours?.pictures.map((p, i) => apart(p, shots[name].ml.pictures[i])), light = shots.light?.ml.pictures;
        check(`[${mode}] a change of the light goes over the transition of the style, as in MapLibre GL JS (#5272)`,
            !shots.error && off('light').every(v => v < 1) && apart(light[1], light[0]) > 5 && apart(light[1], light[3]) > 5, JSON.stringify({error: shots.error, off: off('light'), was: light && [apart(light[1], light[0]), apart(light[1], light[3])]}));
        check(`[${mode}] a building height from the zoom and a property is that of the zoom of the map between two levels, also for a query (#5259)`,
            !shots.error && off('height')[0] < 1 && shots.height.ours.found === shots.height.ml.found && /01+/.test(shots.height.ml.found), JSON.stringify({error: shots.error, off: off('height'), found: [shots.height?.ours?.found, shots.height?.ml.found]}));
        check(`[${mode}] the gradient of the sky at zoom 17 and pitch 80 starts where it does in MapLibre GL JS (#5211)`,
            !shots.error && off('sky')[0] < 1, JSON.stringify({error: shots.error, off: off('sky')}));
    }

    // A transition of `text-translate` and of `icon-translate` moves the text and the icon of a label in each frame, with no
    // camera move, as MapLibre GL JS draws them (#2478): before, both stayed where the last placement had put them. The text
    // is white and the icon green; each is found by the mean row of its pixels, and a sample between start and end must exist.
    const movedLabels = await (async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms));
        const rows = async () => page.evaluate(async png => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data, s = [0, 0], n = [0, 0];
            for (let i = 0; i < d.length; i += 4) { const k = d[i] > 128 ? 0 : d[i + 1] > 128 ? 1 : -1; if (k >= 0) { s[k] += Math.floor(i / 4 / bmp.width); n[k]++; } }
            return s.map((v, k) => n[k] ? Math.round(v / n[k]) : null);
        }, (await page.screenshot({clip: {x: 0, y: 0, width: 300, height: 300}})).toString('base64'));
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
            const el = window.translateEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:99999'}));
            const font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'], move = {duration: 2000, delay: 0};
            const m = window.translateMap = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: style.glyphs,
                sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                    {id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'WWW', 'text-font': font, 'text-size': 24, 'text-offset': [0, -2], 'icon-image': 'g', 'text-allow-overlap': true, 'icon-allow-overlap': true},
                        paint: {'text-color': '#fff', 'text-translate-transition': move, 'icon-translate-transition': move}}]}});
            m.addImage('g', {width: 16, height: 16, data: new Uint8Array(16 * 16 * 4).map((_, i) => i % 4 === 1 || i % 4 === 3 ? 255 : 0)});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        }, mode);
        await wait(300);
        const out = {start: await rows(), middle: [false, false]};
        await page.evaluate(() => { const m = window.translateMap; window.translateIdled = false; m.once('idle', () => window.translateIdled = true); m.setPaintProperty('t', 'text-translate', [0, 100]); m.setPaintProperty('t', 'icon-translate', [0, 100]); });
        while (!await page.evaluate(() => window.translateIdled) && !out.middle.every(Boolean)) {
            const r = await rows();
            out.middle = out.middle.map((was, k) => was || r[k] > out.start[k] + 20 && r[k] < out.start[k] + 80);
            await wait(50);
        }
        await page.waitForFunction(() => window.translateIdled, null, {timeout: 30000});
        await wait(200);
        out.end = await rows();
        await page.evaluate(() => { window.translateMap.remove(); window.translateEl.remove(); });
        return out;
    })().catch(e => ({error: String(e)}));
    check(`[${mode}] paint transitions: text-translate and icon-translate move a label over their transition with no camera move (#2478)`,
        movedLabels.start?.every(v => v !== null) && movedLabels.middle.every(Boolean) && movedLabels.end.every((v, k) => Math.abs(v - movedLabels.start[k] - 100) <= 2), JSON.stringify(movedLabels));

    // `text-translate` moves text that follows its line (`symbol-placement: line`) as it moves text at a point, as MapLibre
    // GL JS moves each point of the line by it (#2519): before, the glyphs along the line stayed in place. The white
    // text is found by the first and last row of its pixels, without and with a translate of 40 pixels down.
    const lineTranslate = await (async () => {
        const out = {};
        for (const t of [0, 40]) {
            await page.evaluate(async ([renderer, t]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
                const el = window.lineTextEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99999'}));
                const font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
                const m = window.lineTextMap = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: style.glyphs,
                    sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                        {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': 'WWWWW', 'text-font': font, 'text-size': 20, 'text-allow-overlap': true},
                            paint: {'text-color': '#fff', 'text-translate': [0, t]}}]}});
                await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            }, [mode, t]);
            await page.waitForTimeout(300);
            out[t] = await page.evaluate(async png => {
                const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                c.drawImage(bmp, 0, 0);
                const d = c.getImageData(0, 0, bmp.width, bmp.height).data; let y0 = null, y1 = null;
                for (let i = 0; i < d.length; i += 4) if (d[i] > 128) { const y = Math.floor(i / 4 / bmp.width); y0 ??= y; y1 = y; }
                window.lineTextMap.remove(); window.lineTextEl.remove();
                return [y0, y1];
            }, (await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 300}})).toString('base64'));
        }
        return out;
    })().catch(e => ({error: String(e)}));
    check(`[${mode}] text-translate moves text along a line as it moves text at a point (#2519)`,
        lineTranslate[0]?.[0] !== null && lineTranslate[40]?.every((v, k) => v !== null && Math.abs(v - lineTranslate[0][k] - 40) <= 1), JSON.stringify(lineTranslate));
    // Text along a line on the ground of a map at pitch 85 has the soft glyph edges of MapLibre GL JS 6.17, which widens the
    // edge by 1 / cos(pitch) (`u_gamma_scale`; #2668). The pixels brighter than 32 are about 2.6 times those brighter than
    // 128 there (631 and 241 with the glyphs below), and were 1.4 times before, as at pitch 0, where nothing changes.
    // The glyphs are the file of Open Sans Semibold of the repository, served for /test-glyphs-4802/, so that the ratios do not
    // depend on the fonts of the machine (#4802): with local fonts, Liberation Sans gave 1.37 where Inter and DejaVu Sans passed.
    const edgeGlyphs = readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url));
    await page.route(/\/test-glyphs-4802\//, route => route.fulfill({status: 200, contentType: 'application/x-protobuf', body: edgeGlyphs}));
    const groundEdge = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), font = ['Open Sans Semibold'], out = {};
        for (const pitch of [0, 85]) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, renderer, center: [0, pitch ? -1.5 : 0], zoom: 2, pitch, maxPitch: 85, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: location.origin + '/test-glyphs-4802/{fontstack}/{range}.pbf',
                sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                    {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': 'WWWWW', 'text-font': font, 'text-size': 20, 'text-allow-overlap': true, 'text-pitch-alignment': 'map'}, paint: {'text-color': '#fff'}}]}});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            const bmp = await createImageBitmap(await m.toBlob()), c = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d');
            c.drawImage(bmp, 0, 0);
            const d = c.getImageData(0, 0, bmp.width, bmp.height).data;
            let soft = 0, ink = 0;
            for (let i = 0; i < d.length; i += 4) { if (d[i] > 32) soft++; if (d[i] > 128) ink++; }
            out[pitch] = {ink, soft, ratio: +(soft / ink).toFixed(2)};
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] text along a line on the ground at pitch 85 has the soft glyph edges of MapLibre GL JS (#2668)`,
        groundEdge[0]?.ink > 300 && groundEdge[85]?.ink > 100 && groundEdge[85].ratio > 2 && groundEdge[0].ratio < 1.7, JSON.stringify(groundEdge));
    // The halo of a section of `format` with a font-scale is wider by that scale, as in MapLibre GL JS, whose `halo_edge`
    // comes from the size of the label and not from the font-scale of the section (#4028). The halo left of each green
    // "I" is the sum of its red, in pixels, on the row through the middle of the "I": 4.1 and 8.4 measured in Chromium and
    // in WebKit. With the glyphs of Open Sans from a server, MapLibre GL JS and this library both give 2.9 and 5.9. A sum
    // and not a count of pixels: the local glyphs of WebKit put the "I" a part of a pixel away from Chromium's, which
    // made a count of 4 and 6 there (#4168).
    // Before #4028, the "I" at scale 2 had 2 pixels of halo.
    const sectionHalo = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'}));
        const font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
        const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 2, attributionControl: false, fadeDuration: 0, style: {version: 8, glyphs: style.glyphs,
            sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}},
                {id: 't', type: 'symbol', source: 'p', layout: {'text-field': ['format', 'I    ', {}, 'I', {'font-scale': 2}], 'text-font': font, 'text-size': 24, 'text-allow-overlap': true},
                    paint: {'text-color': '#0f0', 'text-halo-color': '#f00', 'text-halo-width': 4}}]}});
        await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        // toBlob() and not the canvas: WebKit clears the canvas of the main renderer after it shows it (#4168).
        const c = await createImageBitmap(await m.toBlob()), w = c.width, h = c.height, cv = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d');
        cv.drawImage(c, 0, 0);
        const d = cv.getImageData(0, 0, w, h).data, at = (x, y, k) => d[(y * w + x) * 4 + k], cl = [];
        for (let x = 0; x < w; x++) {
            let n = 0, ys = 0;
            for (let y = 0; y < h; y++) if (at(x, y, 1) > 128) { n++; ys += y; }
            if (!n) continue;
            const last = cl.at(-1);
            if (last && x - last.x1 <= 2) { last.x1 = x; last.y.push(ys / n); } else cl.push({x0: x, x1: x, y: [ys / n]});
        }
        m.remove(); el.remove();
        return cl.map(({x0, y}) => {
            const row = Math.round(y.reduce((a, b) => a + b) / y.length);
            let x = x0 - 1, n = 0;
            while (x < w - 1 && at(x + 1, row, 1) <= at(x + 1, row, 0)) x++;
            for (; x >= 0 && at(x, row, 0) > 8; x--) n += at(x, row, 0) / 255;
            return +n.toFixed(2);
        });
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] the halo of a format section with font-scale 2 is twice as wide as at scale 1, as in MapLibre GL JS (#4028)`,
        sectionHalo.length === 2 && sectionHalo[0] > 0 && sectionHalo[1] >= sectionHalo[0] * 1.6, JSON.stringify(sectionHalo));
    // Text along a line on a pitched map that rotates stays along its line in each frame, as in MapLibre GL JS, which lays
    // it along the line in each frame (#3981). The bearing goes up by 3 degrees 20 times, and each picture is read two
    // frames later. The angle of the text (the main axis of its dark pixels) is that of the line on the screen within
    // 1.5 degrees (0.2 measured; MapLibre GL JS 0.4), or within that of the line of the bearing before, which the canvas of the
    // worker can still show. Before, the text turned by the turn of the map between placements,
    // which on a map at pitch 60 is not the turn of the line on the screen: it left its line by up to 7 degrees and came
    // back at each placement. (A picture without the text, or one that the browser has cleared, is not counted.)
    const seeSaw = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
        const font = style.layers.find(l => l.layout?.['text-font'])?.layout['text-font'];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:600px;height:400px'}));
        const dir = 25 * Math.PI / 180, ends = [[-Math.cos(dir) * 0.004, -Math.sin(dir) * 0.004], [Math.cos(dir) * 0.004, Math.sin(dir) * 0.004]];
        const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 16, pitch: 60, attributionControl: false, style: {version: 8, glyphs: style.glyphs,
            sources: {l: {type: 'geojson', data: {type: 'LineString', coordinates: ends}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                {id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-field': 'MMMMMMMMMMMMMMMMMMMM', 'text-font': font, 'text-size': 16, 'text-keep-upright': false}, paint: {'text-color': '#000'}}]}});
        await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        const pad = document.createElement('canvas').getContext('2d', {willReadFrequently: true}), frame = () => new Promise(r => requestAnimationFrame(r));
        const errors = [];
        let was;
        for (let i = 0; i < 20; i++) {
            m.setBearing(m.getBearing() + 3);
            await new Promise(r => { m.once('render', r); setTimeout(r, 1000); });
            await frame(); await frame();
            const cv = m.getCanvas();
            pad.canvas.width = cv.width; pad.canvas.height = cv.height; pad.drawImage(cv, 0, 0);
            const d = pad.getImageData(0, 0, cv.width, cv.height).data;
            let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
            for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4] < 100) { n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; }
            if (n < 50 || n > 0.9 * cv.width * cv.height) continue;
            const mx = sx / n, my = sy / n, text = 0.5 * Math.atan2(2 * (sxy / n - mx * my), sxx / n - mx * mx - (syy / n - my * my));
            const p = m.project(ends[0]), q = m.project(ends[1]), line = Math.atan2(q.y - p.y, q.x - p.x), off = a => { const e = (text - a) * 180 / Math.PI; return ((e % 180) + 270) % 180 - 90; };
            // (The canvas of the worker can still show the picture of the bearing before: the text is along the line of
            // this bearing or of the one before.)
            errors.push(+[off(line), off(was ?? line)].reduce((a, b) => Math.abs(a) < Math.abs(b) ? a : b).toFixed(2));
            was = line;
        }
        m.remove(); el.remove();
        return {frames: errors.length, most: Math.max(...errors.map(Math.abs)), errors};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] text along a line on a pitched map stays along its line in each frame while the map rotates, as in MapLibre GL JS (#3981)`,
        seeSaw.frames >= 14 && seeSaw.most < 1.5, JSON.stringify(seeSaw));

    // The array of queryRenderedFeatures that is read without `await` keeps its features after a change of the style that
    // does not change tile data (setPaintProperty, setStyle with a diff), as in MapLibre GL JS (#817).
    {
        const kept = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:50'}));
            const m = new mod.Map({container: el, style, center: [10, 45], zoom: 3, renderer, attributionControl: false});
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 15000); }), out = {};
            await idle();
            await m.queryRenderedFeatures(); // (the engine answers; the array of the next call has the answer)
            out.first = m.queryRenderedFeatures().length;
            const water = style.layers.find(l => l.type === 'fill');
            m.setPaintProperty(water.id, 'fill-color', '#f00'); out.paint = m.queryRenderedFeatures().length;
            await idle();
            m.setStyle(JSON.parse(JSON.stringify(style)), {diff: true}); out.diff = m.queryRenderedFeatures().length;
            // As in MapLibre GL JS, a filter takes effect when the tiles have loaded again: the array is the old one at once, and the new one after idle.
            const ids = [water.id], q = () => m.queryRenderedFeatures(undefined, {layers: ids});
            await idle(); await q(); out.before = q().length;
            m.setFilter(water.id, ['==', ['get', 'no-such-property'], 1]); out.filterNow = q().length;
            await idle(); out.filterIdle = q().length;
            // Data of another source drops only the answers that named that source; `refreshTiles` of the source drops its answers.
            m.setFilter(water.id, null); await idle(); await q(); out.again = q().length;
            m.addSource('other', {type: 'geojson', data: {type: 'FeatureCollection', features: []}});
            m.getSource('other').setData({type: 'FeatureCollection', features: []}); out.otherData = q().length;
            m.refreshTiles?.(Object.keys(style.sources).find(k => style.sources[k].type === 'vector')); out.refreshed = q().length;
            m.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] compat: the array of queryRenderedFeatures keeps its features after setPaintProperty and setStyle with a diff, and after setData of another source (#817)`,
            kept.first > 0 && kept.paint === kept.first && kept.diff === kept.first && kept.before > 0 && kept.filterNow === kept.before && kept.filterIdle === 0 && kept.again === kept.before && kept.otherData === kept.before && kept.refreshed === 0, JSON.stringify(kept));
    }

    // As in MapLibre GL JS, a layer that is hidden, or whose filter changes, keeps the features it was drawn with for a query
    // until the tiles have loaded again (idle); then the query answers with the new values (#2364).
    {
        const stale = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:400px;z-index:50'}));
            const m = new mod.Map({container: el, style, center: [10, 45], zoom: 3, renderer, attributionControl: false});
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 15000); }), out = {};
            const id = style.layers.find(l => l.type === 'fill').id, q = async () => (await m.queryRenderedFeatures(undefined, {layers: [id]})).length;
            await idle(); out.before = await q();
            m.setLayoutProperty(id, 'visibility', 'none'); out.hiddenNow = await q();
            await idle(); out.hiddenIdle = await q();
            m.setLayoutProperty(id, 'visibility', 'visible'); await idle(); out.shown = await q();
            m.setFilter(id, ['==', ['get', 'no-such-property'], 1]); out.filterNow = await q();
            await idle(); out.filterIdle = await q();
            m.remove(); el.remove();
            return out;
        }, mode).catch(e => ({error: String(e)}));
        check(`[${mode}] compat: queryRenderedFeatures after setLayoutProperty visibility and setFilter answers with the old values until idle (#2364)`,
            stale.before > 0 && stale.hiddenNow === stale.before && stale.hiddenIdle === 0 && stale.shown === stale.before && stale.filterNow === stale.before && stale.filterIdle === 0, JSON.stringify(stale));
    }

    // A labeled point that `setData` moves in each frame has text at full strength, and leaves none behind where it was: as in
    // MapLibre GL JS, the new labels of a tile whose data changed show at once (#5477). (Each picture is of the moving map.)
    {
        await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'moving', style: 'position:fixed;left:0;top:0;width:400px;height:200px;z-index:99999;background:#fff'}));
            const at = x => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [x, 0]}});
            const m = new mod.Map({container: el, renderer, center: [0, 0], zoom: 0, attributionControl: false, style: {version: 8, sources: {p: {type: 'geojson', data: at(-60)}}, layers: [
                {id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'MMMM', 'text-size': 30}, paint: {'text-color': '#000'}}]}});
            await new Promise(r => m.once('idle', r));
            let n = 0;
            window.moving = {m, el, go() { const step = () => { if (!window.moving) return; n++; m.getSource('p').setData(at(-60 + n % 120)); requestAnimationFrame(step); }; step(); }};
        }, mode);
        // (The share of black, and how many pixels are black.)
        const ink = async () => { const {data: d} = PNG.sync.read(await page.screenshot({clip: {x: 0, y: 0, width: 400, height: 200}})); let sum = 0, black = 0; for (let i = 0; i < d.length; i += 4) { sum += 1 - d[i] / 255; if (d[i] < 40) black++; } return {sum: Math.round(sum), black}; };
        const still = await ink(), moved = [];
        await page.evaluate(() => window.moving.go());
        await page.waitForTimeout(300);
        for (let i = 0; i < 6; i++) { moved.push(await ink()); await page.waitForTimeout(40); }
        await page.evaluate(() => { const {m, el} = window.moving; window.moving = null; m.remove(); el.remove(); });
        check(`[${mode}] compat: the text of a point that setData moves in each frame is at full strength, and none stays where it was, as in MapLibre GL JS (#5477)`,
            still.black > 200 && moved.every(o => o.black > still.black * 0.8 && Math.abs(o.sum - still.sum) < still.sum * 0.1), JSON.stringify({still, moved}));
    }
}
