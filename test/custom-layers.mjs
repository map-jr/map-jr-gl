// Custom layers of the compat entry (#45): test/interact.mjs runs these checks, and a script can run them in a browser
// with a GPU (Chromium with a window). `page` is a page of the demo server.

/** Runs the page part and reports each check with `check(name, ok, detail)`. */
export async function checkCustomLayers(page, check, label = '[main]', {workerCan = true, skip} = {}) {
    // (`workerCan` is false in a browser whose worker cannot make a WebGL context: a map that asks for the worker renderer
    // draws on the main thread from the start, so no move to the main thread happens and #1993 has nothing to test; #3806.)
    const r = await page.evaluate(run, workerCan);
    // (The values of MercatorCoordinate are those of MapLibre GL JS 6.17 for the same calls.)
    const near = (a, b, d = 1e-9) => Math.abs(a - b) <= d * Math.max(1, Math.abs(b));
    check(`${label} maplibre-compat: a custom layer between two style layers draws in its place, with the matrix of MapLibre GL JS (flat, and with bearing and pitch)`,
        r.flat.inside === 'red' && r.flat.covered === 'blue' && r.flat.outside === 'white' && r.flat.edgeIn === 'red' && r.flat.edgeOut === 'white' && r.flat.fillOnly === 'blue'
        && r.tilted.inside.every(c => c === 'red') && r.tilted.outside.every(c => c === 'white') && r.tilted.covered === 'blue' && r.matrix < 0.05 && r.close < 0.05, JSON.stringify({flat: r.flat, tilted: r.tilted, matrix: r.matrix, close: r.close}));
    check(`${label} maplibre-compat: the custom layer is in the order of the style, getStyle() leaves it out, and getLayer() gives its implementation`,
        r.order === 'bg,red,top' && r.style === 'bg,top' && r.implementation, JSON.stringify({order: r.order, style: r.style, implementation: r.implementation}));
    check(`${label} maplibre-compat: onAdd runs once with the context, prerender comes before render, triggerRepaint draws again, and the state of the user does not reach the map`,
        r.calls.onAdd === 1 && r.sameGl && r.calls.firstTwo === 'prerender,render' && r.repainted && r.args.fov > 0.64 && r.args.fov < 0.65 && r.args.nearZ > 0 && r.args.farZ > r.args.nearZ
        && r.args.variant === 'mercator' && r.args.prelude && r.args.f64 && r.args.tile, JSON.stringify({calls: r.calls, sameGl: r.sameGl, repainted: r.repainted, args: r.args}));
    check(`${label} maplibre-compat: after a lost WebGL context the custom layer keeps its place, gets onAdd with the new context, and draws again`,
        r.lost.onAdd === 2 && r.lost.onRemove === 0 && r.lost.newGl && r.lost.implementation && r.lost.order === 'bg,red,top' && r.lost.colours === 'red,blue', JSON.stringify(r.lost));
    check(`${label} maplibre-compat: setStyle keeps a custom layer in its place with diff (the default) and drops it with diff: false, without onRemove, as MapLibre GL JS`,
        r.diff.onRemove === 0 && r.diff.order === 'bg,red,top' && r.diff.colours === 'red,blue' && r.noDiff.onRemove === 0 && r.noDiff.order === 'bg,top', JSON.stringify({diff: r.diff, noDiff: r.noDiff}));
    check(`${label} maplibre-compat: removeLayer() calls onRemove and the layer is gone from the picture, and remove() calls onRemove of the layers that are left`,
        r.removed.calls === 1 && r.removed.gl && r.removed.after === 'white' && r.removed.order === 'bg,top' && r.removedByMap === 1, JSON.stringify({removed: r.removed, removedByMap: r.removedByMap}));
    check(`${label} maplibre-compat: with the worker renderer (asked for, and the default), the first custom layer moves the map to the main thread; onAdd runs once with its context, the layer draws, and the camera, image, feature state, sky, marker and listeners stay (#1730), and isStyleLoaded() stays true (#1992)`,
        r.worker.length === 2 && r.worker.every(w => w.after === 'main' && !w.errors.length && !w.events.length && w.order === 'bg,red,top' && w.adds === 1 && w.sameGl && w.inside === 'red' && w.covered === 'blue'
            && w.camera === '2,1,10' && w.image && w.state && w.sky && w.marker && w.moves > 0 && w.notLoaded === 0), JSON.stringify(r.worker));
    check(`${label} maplibre-compat: the first idle after addLayer of a custom layer that moves the map to the main thread follows a frame that drew the layer (#2134)`,
        r.firstIdle.atIdle > 0 && r.firstIdle.renderer === 'main', JSON.stringify(r.firstIdle));
    const retryName = `${label} maplibre-compat: a context lost before the first frame after the move to the main thread for a custom layer restarts the map once more, and it draws (#1993)`;
    if (!workerCan) skip(retryName, 'this browser cannot render in a worker: no move to the main thread happens');
    else check(retryName,
        !r.retry.errors.length && r.retry.events === 'webglcontextlost,webglcontextrestored' && r.retry.renderer === 'main' && r.retry.renders > 0, JSON.stringify(r.retry));
    check(`${label} maplibre-compat: a query of rendered features that the worker engine has not answered when a custom layer moves the map to the main thread gets the features from the new engine (#1998)`,
        !r.pendingQuery.error && r.pendingQuery.ids === 'top' && r.pendingQuery.renderer === 'main' && !r.pendingQuery.errors.length, JSON.stringify(r.pendingQuery));
    const f = r.flatProjection;
    check(`${label} maplibre-compat: in Equal Earth a custom layer that projects with the prelude of shaderData lands within 2 px of project(), and calculateCameraOptionsFromTo gives a camera that looks at its target, from any zoom of the map (#2777)`,
        f.points.every(p => p.found && p.d <= 2) && f.variant === 'globe' && f.plane && f.camera.every(c => c.d <= 2 && c.pitch > 0 && c.pitch < 90 && c.zoom > 0) && f.sameCamera, JSON.stringify(f));
    // (With the matrix from the center of the globe, the layer was up to 35 px off at zoom 12, or not drawn. #5314)
    const places = await page.evaluate(preludePlaces);
    check(`${label} maplibre-compat: a custom layer that projects a tile with the prelude of shaderData is on the pixels of MapLibre GL JS from zoom 2 to 18, with vertical-perspective, on the globe and in Mercator (#5314)`,
        places.every(p => !p.error && p.ml > 1000 && p.off <= p.ml * 0.03), JSON.stringify(places));
    // (A layer that sets every uniform of MapLibre GL JS spreads both fields, so they are arrays in every view.)
    check(`${label} maplibre-compat: tileOrigin and tileOriginPosition of getProjectionData and defaultProjectionData have the values of MapLibre GL JS, with vertical-perspective, on the globe and in Mercator (#5314)`,
        places.every(p => p.origins.mjr?.length === 12 && p.origins.ml?.length === 12 && p.origins.ml.every((v, i) => near(p.origins.mjr[i], v)))
        && places.some(p => p.origins.ml[3] === 1) && places.some(p => p.origins.ml[3] === 0), JSON.stringify(places.map(p => ({view: p.view, ...p.origins}))));
    // (The walls of buildings come from a texture on unit 5. A sampler that filters makes a texture of integers read as 0.)
    check(`${label} maplibre-compat: a building without a roof draws its walls, also over a custom layer that leaves samplers on the texture units (#5038)`,
        r.walls.plain !== 'white' && r.walls.plain !== 'no idle' && r.walls.samplers === r.walls.plain && r.walls.rendered > 0, JSON.stringify(r.walls));
    const m = r.mercator;
    check(`${label} maplibre-compat: MercatorCoordinate gives the values of MapLibre GL JS`,
        near(m.origin[0], 0.5) && near(m.origin[1], 0.5) && m.origin[2] === 0 && near(m.ny[0], 0.29444444444444445) && near(m.ny[1], 0.3760277015186852) && near(m.ny[2], 3.295078460614361e-6)
        && near(m.altitude, 100) && near(m.back[0], -74) && near(m.back[1], 40.7) && near(m.meter, 3.295078460614361e-8), JSON.stringify(m));
}

/**
 * In the page. A square on the ground or an upright wall, about 60 px wide, in the units of the tile at the center, which
 * a custom layer draws with the prelude and `getProjectionData` here and in MapLibre GL JS. The answer has the pixels of
 * MapLibre GL JS, the number of pixels that differ, and the origins of the projection data of both.
 */
async function preludePlaces() {
    const libs = {mjr: await import('/dist/map-jr-gl-maplibre-compat.js'), ml: await import('/ml/maplibre-gl.mjs')}, W = 300, H = 200;
    libs.ml.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
    const city = [8.5, 47.4], edge = [179.9999, 10], north = [20, 80];
    const views = [['vertical-perspective', city, 2, 'projectTile'], ['vertical-perspective', city, 6, 'projectTileFor3D'],
        ['vertical-perspective', city, 10, 'projectTileFor3D'], ['vertical-perspective', city, 12, 'projectTileFor3D'], ['vertical-perspective', edge, 14, 'projectTileFor3D'],
        ['vertical-perspective', city, 10, 'projectTile'], ['vertical-perspective', edge, 12, 'projectTile'], ['vertical-perspective', north, 14, 'projectTile'],
        ['vertical-perspective', city, 14, 'projectTileWithElevation'], ['vertical-perspective', edge, 18, 'projectTileWithElevation'], ['vertical-perspective', north, 18, 'projectTileWithElevation'],
        ['globe', city, 6, 'projectTileFor3D'], ['globe', edge, 11.5, 'projectTile'], ['globe', city, 14, 'projectTileFor3D']]
        .map(([type, at, zoom, fn]) => ({type, at, zoom, fn}));
    const masks = {mjr: [], ml: []};
    for (const lib in libs) {
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:absolute;left:0;top:0;width:${W}px;height:${H}px`}));
        const map = new libs[lib].Map({container: el, renderer: 'main', center: [0, 0], zoom: 2, attributionControl: false,
            style: {version: 8, projection: {type: views[0].type}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
        let view, buffer, draws = 0, mask, origins, type = views[0].type, error;
        const programs = {};
        const layer = {id: 'c', type: 'custom', onAdd(_, gl) { buffer = gl.createBuffer(); }, render(gl, args) {
            const {vertexShaderPrelude, define, variantName} = args.shaderData, flat = view.fn === 'projectTile';
            const program = programs[variantName + view.fn] ??= (() => {
                const p = gl.createProgram();
                for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es\n${vertexShaderPrelude}\n${define}\nin vec3 a_pos; void main() { gl_Position = ${view.fn}(a_pos.xy${flat ? '' : ', a_pos.z'}); }`],
                    [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(1.0, 0.0, 0.0, 1.0); }']]) {
                    const s = gl.createShader(kind);
                    gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
                    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) error = gl.getShaderInfoLog(s);
                }
                gl.bindAttribLocation(p, 0, 'a_pos'); gl.linkProgram(p);
                return p;
            })();
            const n = 2 ** Math.floor(view.zoom), lat = view.at[1] * Math.PI / 180, x = (view.at[0] / 360 + 0.5) * n, y = (0.5 - Math.asinh(Math.tan(lat)) / 2 / Math.PI) * n;
            const canonical = {z: Math.floor(view.zoom), x: Math.floor(x), y: Math.floor(y)}, half = 30 / 512 * 8192 * n / 2 ** view.zoom, top = 40075017 * Math.cos(lat) * 45 / 512 / 2 ** view.zoom;
            const d = args.getProjectionData({tileID: {canonical, wrap: 0}, applyGlobeMatrix: true}), at = name => gl.getUniformLocation(program, name);
            origins = [d, args.defaultProjectionData].flatMap(p => [...p.tileOrigin ?? [], ...p.tileOriginPosition ?? []]);
            const cx = (x - canonical.x) * 8192, cy = (y - canonical.y) * 8192;
            gl.useProgram(program);
            gl.uniformMatrix4fv(at('u_projection_matrix'), false, d.mainMatrix);
            gl.uniformMatrix4fv(at('u_projection_fallback_matrix'), false, d.fallbackMatrix);
            gl.uniform4f(at('u_projection_tile_mercator_coords'), ...d.tileMercatorCoords);
            gl.uniform4f(at('u_projection_clipping_plane'), ...d.clippingPlane);
            gl.uniform4f(at('u_projection_tile_origin'), ...d.tileOrigin ?? [0, 0, 0, 0]);
            gl.uniform2f(at('u_projection_tile_origin_position'), ...d.tileOriginPosition ?? [0, 0]);
            gl.uniform1f(at('u_projection_transition'), d.projectionTransition);
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1].flatMap(j => [-1, 1].flatMap(i => [cx + i * half, flat ? cy + j * half : cy, !flat && j > 0 ? top : 0]))), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
            mask = Array.from({length: w * h}, (_, i) => px[i * 4] > 200 && px[i * 4 + 1] < 60);
            draws++;
        }};
        await new Promise(r => map.once('load', r));
        for (const [i, v] of views.entries()) {
            view = v;
            if (v.type !== type) map.setProjection({type: type = v.type});
            map.jumpTo({center: v.at, zoom: v.zoom, pitch: v.fn === 'projectTile' ? 0 : 50});
            if (!i) map.addLayer(layer);
            // (The frames after the jump have the new camera. A new projection can need a file.)
            if (map.isStyleLoaded() === false) await new Promise(r => map.once('idle', r));
            const until = performance.now() + 30000;
            for (const from = draws; draws < from + 2;) {
                if (performance.now() > until) { error = `no frame within 30 s in ${lib}, view ${i}`; break; }
                map.triggerRepaint();
                await new Promise(r => setTimeout(r, 20));
            }
            masks[lib][i] = {mask, origins, error};
        }
        map.remove(); el.remove();
    }
    return views.map((v, i) => {
        const a = masks.mjr[i], b = masks.ml[i];
        return {view: `${v.type} ${v.at} ${v.zoom} ${v.fn}`, ml: b.mask?.filter(Boolean).length, off: b.mask?.filter((on, k) => on !== a.mask?.[k]).length, origins: {mjr: a.origins, ml: b.origins}, error: a.error ?? b.error};
    });
}

/** In the page. A white background, the custom layer with a red square, and a blue fill over the east part of the square. */
async function run(workerCan) {
    const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const square = [[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]];
    const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[5, -60], [60, -60], [60, 60], [5, 60], [5, -60]]]}}}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'top', type: 'fill', source: 'g', paint: {'fill-color': '#00f', 'fill-antialias': false}}]};
    const make = renderer => {
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
        return new mod.Map({container: el, ...(renderer && {renderer}), center: [0, 0], zoom: 1, attributionControl: false, fadeDuration: 0, style});
    };
    const pad = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
    const name = ([r, g, b]) => r > 200 && g < 60 && b < 60 ? 'red' : r < 60 && g < 60 && b > 200 ? 'blue' : r > 200 && g > 200 && b > 200 ? 'white' : `${r},${g},${b}`;
    // The colour at a position in the next `idle` event (the drawing buffer can be cleared after a frame).
    const colours = (m, where) => new Promise(resolve => {
        m.once('idle', () => {
            const c = m.getCanvas(), k = c.width / m.getContainer().clientWidth;
            resolve(where.map(p => { const q = Array.isArray(p) ? m.project(p) : p; pad.drawImage(c, Math.floor(q.x * k), Math.floor(q.y * k), 1, 1, 0, 0, 1, 1); return name(pad.getImageData(0, 0, 1, 1).data); }));
        });
        m.triggerRepaint();
        setTimeout(() => resolve(['no idle']), 8000);
    });

    const calls = {onAdd: 0, onRemove: 0, log: []}, out = {};
    let addGl, removeGl, lastArgs, renders = 0;
    const layer = {
        id: 'red', type: 'custom',
        onAdd(map, gl) {
            calls.onAdd++; addGl = gl;
            const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
            this.program = gl.createProgram();
            gl.attachShader(this.program, shader(gl.VERTEX_SHADER, '#version 300 es\nuniform mat4 u_matrix; in vec2 a_pos; void main() { gl_Position = u_matrix * vec4(a_pos, 0.0, 1.0); }'));
            gl.attachShader(this.program, shader(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 colour; void main() { colour = vec4(1.0, 0.0, 0.0, 1.0); }'));
            gl.linkProgram(this.program);
            const [a, b] = [mod.MercatorCoordinate.fromLngLat([-20, -20]), mod.MercatorCoordinate.fromLngLat([20, 20])];
            this.vao = gl.createVertexArray();
            gl.bindVertexArray(this.vao);
            this.buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([a.x, a.y, b.x, a.y, a.x, b.y, b.x, b.y]), gl.STATIC_DRAW);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.bindAttribLocation(this.program, 0, 'a_pos');
            gl.linkProgram(this.program);
        },
        prerender() { calls.log.push('prerender'); },
        render(gl, args) {
            calls.log.push('render'); renders++; lastArgs = args;
            gl.useProgram(this.program);
            gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'u_matrix'), false, args.defaultProjectionData.mainMatrix);
            gl.bindVertexArray(this.vao);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            // State that three.js and other libraries leave behind: the map must not draw with it.
            gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT_AND_BACK); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1);
            gl.blendFunc(gl.ZERO, gl.ZERO); gl.colorMask(true, false, true, false); gl.depthMask(false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.NEVER, 1, 255);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 8); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.activeTexture(gl.TEXTURE3); gl.viewport(0, 0, 2, 2);
        },
        onRemove(map, gl) { calls.onRemove++; removeGl = gl; },
    };

    const m = make('main');
    await new Promise(r => m.once('load', r));
    m.addLayer(layer, 'top');
    out.order = m.getLayersOrder().join();
    out.style = m.getStyle().layers.map(l => l.id).join();
    out.implementation = m.getLayer('red').implementation === layer;
    await wait(300);
    let [inside, covered, outside, edgeIn, edgeOut, fillOnly] = await colours(m, [[-10, 0], [12, 0], [-40, 0], [-19, 0], [-21, 0], [12, 25]]);
    out.flat = {inside, covered, outside, edgeIn, edgeOut, fillOnly};
    // The matrix maps a position to the same pixel as project() (in pixels of the map).
    const clip = (M, x, y) => { const v = [0, 1, 2, 3].map(i => M[i] * x + M[4 + i] * y + M[12 + i]); return {x: (v[0] / v[3] + 1) / 2 * 300, y: (1 - v[1] / v[3]) / 2 * 200}; };
    const err = (M, lngLat) => { const c = mod.MercatorCoordinate.fromLngLat(lngLat), a = clip(M, c.x, c.y), b = m.project(lngLat); return Math.hypot(a.x - b.x, a.y - b.y); };
    const mvp = (lngLat) => { const c = mod.MercatorCoordinate.fromLngLat(lngLat), ws = 512 * 2 ** m.getZoom(), a = clip(lastArgs.modelViewProjectionMatrix, c.x * ws, c.y * ws), b = m.project(lngLat); return Math.hypot(a.x - b.x, a.y - b.y); };
    out.matrix = Math.max(err(lastArgs.defaultProjectionData.mainMatrix, [-20, 10]), err(lastArgs.defaultProjectionData.mainMatrix, [30, -15]), mvp([-20, 10]));
    out.calls = {onAdd: calls.onAdd, firstTwo: calls.log.slice(0, 2).join()};
    out.sameGl = addGl === m.getCanvas().getContext('webgl2');
    const tile = lastArgs.getProjectionData({tileID: {canonical: {z: 1, x: 0, y: 1}}});
    out.args = {fov: lastArgs.fov, nearZ: lastArgs.nearZ, farZ: lastArgs.farZ, variant: lastArgs.shaderData.variantName, prelude: lastArgs.shaderData.vertexShaderPrelude.includes('vec4 projectTile(vec2 p)'),
        f64: lastArgs.defaultProjectionData.mainMatrix instanceof Float64Array && lastArgs.projectionMatrix instanceof Float64Array,
        // (The south-west tile of zoom 1: its corner 8192, 0 in tile units is the position 0, 0.)
        tile: tile.mainMatrix instanceof Float32Array && Math.abs(clip(tile.mainMatrix, 8192, 0).x - m.project([0, 0]).x) < 0.05 && String(tile.tileMercatorCoords) === String([0, 0.5, 1 / 2 / 8192, 1 / 2 / 8192])};
    const before = renders;
    m.triggerRepaint();
    await wait(200);
    out.repainted = renders > before;

    // With bearing and pitch: the corners of the square, a little inside and a little outside.
    m.jumpTo({bearing: 30, pitch: 40});
    await wait(100);
    const inner = [[-17, -17], [-17, 17], [3, 17], [3, -17]], outer = [[-23, -23], [-23, 23], [0, 23], [0, -23]];
    const tilted = await colours(m, [...inner, ...outer, [12, 0]]);
    out.tilted = {inside: tilted.slice(0, 4), outside: tilted.slice(4, 8), covered: tilted[8]};
    // At zoom 18 the matrix is still exact to a small part of a pixel (MapLibre GL JS gives 64-bit matrices for this).
    m.jumpTo({center: [-74.0060, 40.7128], zoom: 18, bearing: 20, pitch: 50});
    await colours(m, [[0, 0]]);
    out.close = Math.max(err(lastArgs.defaultProjectionData.mainMatrix, [-74.0058, 40.7129]), err(lastArgs.defaultProjectionData.mainMatrix, [-74.0063, 40.7126]));
    m.jumpTo({center: [0, 0], zoom: 1, bearing: 0, pitch: 0});

    // A lost WebGL context: the map restores it, the layer keeps its place, gets onAdd with the new context, and draws again.
    const oldGl = addGl, restored = new Promise(r => m.once('webglcontextrestored', r));
    oldGl.getExtension('WEBGL_lose_context').loseContext();
    await Promise.race([restored, wait(15000)]);
    await wait(300);
    out.lost = {onAdd: calls.onAdd, onRemove: calls.onRemove, newGl: addGl !== oldGl && addGl === m.getCanvas().getContext('webgl2'), implementation: m.getLayer('red')?.implementation === layer,
        order: m.getLayersOrder().join(), colours: (await colours(m, [[-10, 0], [12, 0]])).join()};
    // setStyle keeps the custom layer with diff (the default) and drops it with diff: false, without onRemove both times (as MapLibre GL JS 6.17).
    await new Promise(r => { m.once('style.load', r); m.setStyle({...JSON.parse(JSON.stringify(style)), metadata: {changed: 1}}); });
    await wait(300);
    out.diff = {onRemove: calls.onRemove, order: m.getLayersOrder().join(), colours: (await colours(m, [[-10, 0], [12, 0]])).join()};

    m.removeLayer('red');
    await wait(100);
    out.removed = {calls: calls.onRemove, gl: removeGl === addGl, order: m.getLayersOrder().join(), after: (await colours(m, [[-10, 0]]))[0]};
    let dropped = 0;
    m.addLayer({id: 'dropped', type: 'custom', render() {}, onRemove() { dropped++; }});
    await wait(300);
    await new Promise(r => { m.once('style.load', r); m.setStyle(JSON.parse(JSON.stringify(style)), {diff: false}); });
    await wait(300);
    out.noDiff = {onRemove: dropped, order: m.getLayersOrder().join()};
    // remove() calls onRemove of the custom layers that the map still has.
    let removedByMap = 0;
    m.addLayer({id: 'other', type: 'custom', render() {}, onRemove() { removedByMap++; }});
    await wait(300);
    const el = m.getContainer(); m.remove(); el.remove();
    out.removedByMap = removedByMap;

    // The worker renderer (asked for, and the default): the first custom layer moves the engine to the main thread, as
    // after a lost context, and the map keeps its camera, style, images, feature state, sky, markers and listeners (#1730).
    out.worker = [];
    for (const renderer of ['worker', undefined]) {
        const w = make(renderer), errors = [], events = [];
        w.on('error', e => errors.push(e.error.message));
        await new Promise(r => w.once('load', r));
        const before = w.renderer;
        w.jumpTo({center: [2, 1], zoom: 1.5, bearing: 10});
        w.addImage('dot', {width: 1, height: 1, data: new Uint8Array([255, 0, 0, 255])});
        w.setFeatureState({source: 'g', id: 1}, {hover: true});
        w.setSky({'sky-color': '#123456'});
        const marker = new mod.Marker().setLngLat([0, 0]).addTo(w);
        let moves = 0;
        w.on('move', () => moves++);
        for (const type of ['webglcontextlost', 'webglcontextrestored']) w.on(type, () => events.push(type));
        let adds = 0, gl;
        w.addLayer({...layer, onAdd(map, g) { adds++; gl = g; layer.onAdd.call(this, map, g); }}, 'top');
        const order = w.getLayersOrder().join();
        // (isStyleLoaded() stays true through the move, as in MapLibre GL JS, where a custom layer does not change it: no
        // `style.load` follows the move, so code that waits for one after a false would wait for ever; #1992.)
        // (The false window is a few ms: a timer of 5 ms can miss it. A message loop samples between every two tasks.)
        let notLoaded = 0, sampling = true;
        const ch = new MessageChannel();
        ch.port1.onmessage = () => { if (!w.isStyleLoaded()) notLoaded++; if (sampling) ch.port2.postMessage(0); };
        ch.port2.postMessage(0);
        await new Promise(r => w.once('idle', r));
        await wait(300);
        sampling = false; ch.port1.close();
        const [inside, covered] = await colours(w, [[-10, 0], [12, 0]]);
        w.jumpTo({zoom: 1.6});
        out.worker.push({renderer: renderer ?? 'default', before, after: w.renderer, errors, events, order, adds, sameGl: !!gl && gl === w.getCanvas().getContext('webgl2'), inside, covered,
            camera: [w.getCenter().lng, w.getCenter().lat, w.getBearing()].map(v => Math.round(v * 100) / 100).join(), image: w.hasImage('dot'), state: w.getFeatureState({source: 'g', id: 1}).hover === true,
            sky: w.getSky()?.['sky-color'] === '#123456', marker: w.getContainer().contains(marker.getElement()), moves, notLoaded});
        const e = w.getContainer(); w.remove(); e.remove();
    }
    // #2134: as in MapLibre GL JS, the first `idle` after addLayer of a first custom layer follows a frame that drew the
    // layer, also when the layer moves the map from the worker to the main thread.
    {
        // (A style without sources: the worker engine reports `idle` at once, before the move.)
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
        const w = new mod.Map({container: el, renderer: 'worker', center: [0, 0], zoom: 1, attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
        await new Promise(r => w.once('load', r));
        let drawn = 0;
        w.addLayer({id: 'first', type: 'custom', render() { drawn++; }});
        const atIdle = await new Promise(r => { w.once('idle', () => r(drawn)); setTimeout(() => r('no idle'), 15000); });
        out.firstIdle = {atIdle, renderer: w.renderer};
        w.remove(); el.remove();
    }
    // #1993: the move for a custom layer is not a lost context, so it does not use up the one restart after a loss.
    // (The context of the new canvas is lost at once, before the engine on this thread draws its first frame.)
    if (workerCan) {
        const w = make('worker'), errors = [], events = [];
        w.on('error', e => errors.push(e.error.message));
        for (const type of ['webglcontextlost', 'webglcontextrestored']) w.on(type, () => events.push(type));
        await new Promise(r => w.once('load', r));
        const get = HTMLCanvasElement.prototype.getContext;
        let armed = true, renders = 0;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
            const gl = get.call(this, kind, ...rest);
            if (armed && gl && /webgl/.test(kind)) { armed = false; gl.getExtension('WEBGL_lose_context').loseContext(); }
            return gl;
        };
        try {
            w.addLayer({id: 'retry', type: 'custom', render() { renders++; }}, 'top');
            const until = Date.now() + 15000;
            while (Date.now() < until && !errors.length && !(events.length === 2 && renders)) await wait(100);
        } finally { HTMLCanvasElement.prototype.getContext = get; }
        out.retry = {errors, events: events.join(), renderer: w.renderer, renders};
        const e = w.getContainer(); w.remove(); e.remove();
    }
    // #1998: a query that the worker engine has not answered when the move begins is answered by the new engine. (The
    // worker here answers a query only after a second, as a slow worker would: the move comes first.)
    {
        const slow = URL.createObjectURL(new Blob([`self.addEventListener('message', e => { let text = ''; try { text = JSON.stringify(e.data); } catch {} if (!e.late && text.includes('"type":"queryRendered"')) { e.stopImmediatePropagation(); setTimeout(() => { const later = new MessageEvent('message', {data: e.data}); later.late = true; self.dispatchEvent(later); }, 1000); } }); importScripts(${JSON.stringify(location.origin + '/dist/map-jr-gl-worker.js')});`], {type: 'text/javascript'}));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
        const w = new mod.Map({container: el, renderer: 'worker', createWorker: () => new Worker(slow), center: [0, 0], zoom: 1, attributionControl: false, fadeDuration: 0, style}), errors = [];
        w.on('error', e => errors.push(e.error.message));
        await new Promise(r => w.once('load', r));
        await new Promise(r => { w.once('idle', r); setTimeout(r, 5000); });
        const query = Promise.resolve(w.queryRenderedFeatures(w.project([30, 0])));
        w.addLayer({id: 'moved', type: 'custom', render() {}});
        let ids, error;
        try { ids = (await Promise.race([query, wait(15000).then(() => 'no answer')])); ids = Array.isArray(ids) ? ids.map(f => f.layer.id).join() : ids; } catch (e) { error = e.message; }
        out.pendingQuery = {ids, error, errors, renderer: w.renderer};
        w.remove(); el.remove(); URL.revokeObjectURL(slow);
    }
    // A custom layer in Equal Earth (#2777): a point at known places, drawn with the prelude of `shaderData`, lands where project() puts it.
    {
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
        const places = [[40, 30], [-60, -20], [0, 0]], shown = {};
        const plain = {version: 8, projection: {type: 'equal-earth'}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
        const e = new mod.Map({container: el, renderer: 'main', center: [0, 0], zoom: 1, attributionControl: false, fadeDuration: 0, style: plain});
        let program, buffer, vao, used = 0;
        e.on('error', () => {});
        await new Promise(r => e.once('load', r));
        e.addLayer({id: 'points', type: 'custom',
            onAdd(map, gl) { buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(places.flatMap(p => { const c = mod.MercatorCoordinate.fromLngLat(p); return [c.x, c.y]; })), gl.STATIC_DRAW); },
            render(gl, a) {
                if (!program) {
                    const sh = (type, text) => { const q = gl.createShader(type); gl.shaderSource(q, text); gl.compileShader(q); shown.shader = (shown.shader ?? '') + gl.getShaderInfoLog(q); return q; };
                    program = gl.createProgram();
                    gl.attachShader(program, sh(gl.VERTEX_SHADER, '#version 300 es\n' + a.shaderData.vertexShaderPrelude + '\nin vec2 a_pos; void main() { gl_Position = projectTile(a_pos); gl_PointSize = 7.0; }'));
                    gl.attachShader(program, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 colour; void main() { colour = vec4(1.0, 0.0, 0.0, 1.0); }'));
                    gl.linkProgram(program);
                    shown.log = gl.getProgramInfoLog(program);
                    shown.variant = a.shaderData.variantName;
                }
                const d = a.defaultProjectionData;
                gl.useProgram(program);
                gl.uniformMatrix4fv(gl.getUniformLocation(program, 'u_projection_matrix'), false, d.mainMatrix);
                gl.uniformMatrix4fv(gl.getUniformLocation(program, 'u_projection_fallback_matrix'), false, d.fallbackMatrix);
                gl.uniform4f(gl.getUniformLocation(program, 'u_projection_tile_mercator_coords'), ...d.tileMercatorCoords);
                gl.uniform4f(gl.getUniformLocation(program, 'u_projection_clipping_plane'), ...d.clippingPlane);
                gl.uniform1f(gl.getUniformLocation(program, 'u_projection_transition'), d.projectionTransition);
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                const at = gl.getAttribLocation(program, 'a_pos');
                gl.enableVertexAttribArray(at);
                gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
                gl.drawArrays(gl.POINTS, 0, places.length);
                used++;
            }});
        await colours(e, [[0, 0]]);
        const k = e.getCanvas().width / 300, probe = Object.assign(document.createElement('canvas'), {width: 40, height: 40}).getContext('2d', {willReadFrequently: true});
        const points = places.map(p => {
            const q = e.project(p);
            probe.clearRect(0, 0, 40, 40);
            probe.drawImage(e.getCanvas(), Math.round(q.x * k) - 20, Math.round(q.y * k) - 20, 40, 40, 0, 0, 40, 40);
            const px = probe.getImageData(0, 0, 40, 40).data;
            let n = 0, sx = 0, sy = 0;
            for (let i = 0; i < 1600; i++) if (px[i * 4] > 200 && px[i * 4 + 1] < 60 && px[i * 4 + 2] < 60) { n++; sx += i % 40; sy += Math.floor(i / 40); }
            return {place: p, found: n > 0, d: n ? Math.hypot(sx / n + 0.5 - 20, sy / n + 0.5 - 20) / k : null};
        });
        const camera = [];
        for (const [from, alt, to] of [[[40, 30], 5000, [10, 20]], [[-60, -20], 3000000, [0, 0]]]) {
            const o = e.calculateCameraOptionsFromTo(from, alt, to, 0), box = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
            const t = new mod.Map({container: box, renderer: 'main', center: o.center, zoom: o.zoom, pitch: 0, bearing: o.bearing, attributionControl: false, style: plain});
            await new Promise(r => t.once('load', r));
            const q = t.project(to);
            camera.push({d: Math.hypot(q.x - 150, q.y - 100), pitch: o.pitch, zoom: o.zoom});
            t.remove(); box.remove();
        }
        // The camera for a view that lies in the zoom of Mercator is the same from a map at zoom 1 and from a map at zoom 11, where the plane does not apply.
        const deep = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'}));
        const z = new mod.Map({container: deep, renderer: 'main', center: [10, 50], zoom: 11, attributionControl: false, style: plain});
        await new Promise(r => z.once('load', r));
        const a1 = e.calculateCameraOptionsFromTo([10.02, 50], 3000, [10, 50.01], 0), a2 = z.calculateCameraOptionsFromTo([10.02, 50], 3000, [10, 50.01], 0);
        const sameCamera = Math.abs(a1.bearing - a2.bearing) < 1e-6 && Math.abs(a1.pitch - a2.pitch) < 1e-6 && Math.abs(a1.zoom - a2.zoom) < 1e-6;
        z.remove(); deep.remove();
        out.flatProjection = {sameCamera, points, variant: shown.variant, plane: shown.log === '' && used > 0, camera, log: shown.log + shown.shader};
        e.remove(); el.remove();
    }
    {
        // A fence that is drawn as a line and back: it has walls and no roof.
        const e = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;top:0;width:300px;height:200px'})), d = 0.002;
        const w = new mod.Map({container: e, renderer: 'main', center: [0, 0], zoom: 16, pitch: 60, attributionControl: false, fadeDuration: 0, style: {version: 8,
            sources: {f: {type: 'geojson', tolerance: 0, data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-d, 0], [0, 0], [d, 0], [0, 0], [-d, 0]]]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'fence', type: 'fill-extrusion', source: 'f', paint: {'fill-extrusion-color': '#00f', 'fill-extrusion-height': 60}}]}});
        await new Promise(r => w.once('load', r));
        const at = {x: 170, y: 85}, plain = (await colours(w, [at]))[0];
        let rendered = 0;
        w.addLayer({id: 'samplers', type: 'custom', renderingMode: '3d', render(gl) {
            const q = gl.createSampler();
            rendered++;
            gl.samplerParameteri(q, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.samplerParameteri(q, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            for (let i = 0; i < 8; i++) gl.bindSampler(i, q);
        }}, 'fence');
        await wait(300);
        out.walls = {plain, samplers: (await colours(w, [at]))[0], rendered};
        w.remove(); e.remove();
    }
    const c = mod.MercatorCoordinate.fromLngLat([-74, 40.7], 100);
    out.mercator = {origin: Object.values(mod.MercatorCoordinate.fromLngLat({lng: 0, lat: 0})), ny: [c.x, c.y, c.z], altitude: c.toAltitude(), back: c.toLngLat().toArray(), meter: c.meterInMercatorCoordinateUnits()};
    return out;
}
