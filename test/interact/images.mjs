// The checks of images of addImage: render() and renderWithWebGL, replacement, setStyle, wrong sizes, updateImage.
// test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {browser, check, origin} from './setup.mjs';
import {browserName} from '../launch.mjs';

export default async function images({page, mode}) {
    // #2784: an image whose data has renderWithWebGL (StyleImageWebGLData) draws into its place in the texture of the images
    // with the context of the map, as in MapLibre GL JS; the map moves to the main renderer for it. (A map of its own: the
    // move starts the map again.) The image paints its place red; the icon covers the center of a black map.
    const webgl = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'gl'}}]}});
        const idle = what => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s ${what} in the check "an image that draws with WebGL"`)), 30000); });
        await idle('at the start');
        const log = {targets: [], renders: 0, error: ''};
        m.on('error', e => { log.error = String(e.error?.message ?? e.error); });
        await m.addImage('gl', {width: 32, height: 32, render() { log.renders++; return false; }, data: {renderWithWebGL({gl, texture, x, y, width, height}) {
            log.targets.push({x, y, width, height, context: gl.canvas === m.getCanvas(), texture: gl.isTexture(texture)});
            const fb = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
            gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, width, height);
            gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
            gl.disable(gl.SCISSOR_TEST); gl.deleteFramebuffer(fb);
        }}});
        const t0 = performance.now();
        while (!log.targets.length && performance.now() - t0 < 20000) { m.triggerRepaint(); await new Promise(r => setTimeout(r, 100)); }
        m.triggerRepaint();
        await idle('after addImage');
        const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
        g.drawImage(bmp, 0, 0);
        const at = (fx, fy) => [...g.getImageData(Math.round(bmp.width * fx), Math.round(bmp.height * fy), 1, 1).data.slice(0, 3)];
        const result = {renderer: m.renderer, center: at(0.5, 0.5), corner: at(0.1, 0.1), ...log, targets: log.targets.slice(0, 2), drawn: log.targets.length};
        m.remove(); el.remove();
        return result;
    }, mode).catch(e => ({error: String(e.message)}));
    check(`[${mode}] an image that draws with WebGL (renderWithWebGL) draws into its place with the context of the map (#2784)`, webgl.renderer === 'main' && !webgl.error && webgl.renders >= 1
        && webgl.targets?.[0]?.width === 32 && webgl.targets[0].height === 32 && webgl.targets[0].context && webgl.targets[0].texture
        && webgl.center[0] > 200 && webgl.center[1] < 40 && webgl.corner.every(v => v < 40), JSON.stringify(webgl));
    // #2236: render() runs only for an image that a layer uses, as in MapLibre GL JS. The checks below use each image in a
    // transparent background layer (`useImage`).
    const unused = await page.evaluate(async () => {
        const m = window.map, frame = () => frames++;
        window.useImage = (name, on = true) => on ? m.addLayer({id: 'use-' + name, type: 'background', paint: {'background-pattern': name, 'background-opacity': 0}}) : m.removeLayer('use-' + name);
        let renders = 0, frames = 0;
        m.on('render', frame);
        await m.addImage('unused', {width: 1, height: 1, data: new Uint8Array(4), render() { renders++; return false; }});
        const t0 = performance.now();
        while (frames < 5 && performance.now() - t0 < 20000) { m.triggerRepaint(); await new Promise(r => setTimeout(r, 50)); }
        const before = renders;
        window.useImage('unused');
        while (renders < 2 && performance.now() - t0 < 20000) { m.triggerRepaint(); await new Promise(r => setTimeout(r, 50)); }
        window.useImage('unused', false); m.removeImage('unused'); m.off('render', frame);
        return {frames, before, used: renders - before};
    });
    check(`[${mode}] render() of an image that no layer uses is not called (#2236)`, unused.frames >= 5 && unused.before === 0 && unused.used >= 2, JSON.stringify(unused));
    // #1746: an image with render() (StyleImageInterface) gets onAdd, render before each frame (new pixels when it returns
    // true) and onRemove, as in MapLibre GL JS.
    const anim = await page.evaluate(async () => {
        const log = {add: 0, renders: 0, remove: 0, after: 0, id: ''};
        const image = {width: 2, height: 2, data: new Uint8Array(16), onAdd(m, id) { log.add++; log.id = id; }, onRemove() { log.remove++; },
            render() { log.renders++; this.data = new Uint8Array(16).fill(log.renders % 255); window.map.triggerRepaint(); return true; }};
        await window.map.addImage('pulse', image);
        window.useImage('pulse');
        const t0 = performance.now();
        while (log.renders < 3 && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 50));
        window.useImage('pulse', false); window.map.removeImage('pulse');
        const n = log.renders;
        window.map.triggerRepaint();
        await new Promise(r => setTimeout(r, 300));
        log.after = log.renders - n;
        // An image whose render() returns true and whose code does not repaint lets the map reach idle.
        await window.map.addImage('still', {width: 1, height: 1, data: new Uint8Array(4), render: () => true});
        window.useImage('still');
        window.map.triggerRepaint();
        log.idle = await new Promise(r => { window.map.once('idle', () => r(true)); setTimeout(() => r(false), 3000); });
        window.useImage('still', false); window.map.removeImage('still');
        return log;
    });
    check(`[${mode}] an image with render() gets onAdd, render each frame and onRemove (#1746)`, anim.add === 1 && anim.id === 'pulse' && anim.renders >= 3 && anim.remove === 1 && anim.after === 0 && anim.idle, JSON.stringify(anim));
    // #2279: new pixels from render() do not repaint, as in MapLibre GL JS: without triggerRepaint() the image does not keep
    // the map drawing. (A map of its own: the demo map draws for other reasons. The slow render() makes the pixels arrive
    // more than 100 ms after the frame, as on a loaded runner, where the frame that follows a pause called render() again.)
    const still = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#123'}}]}, renderer, attributionControl: false});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "new pixels of render() do not repaint the map"')), 30000); });
        let renders = 0, frames = 0;
        await m.addImage('new-pixels', {width: 1, height: 1, data: new Uint8Array(4), render() { renders++; for (const t = performance.now(); performance.now() - t < 150;); this.data = new Uint8Array(4).fill(renders % 255); return true; }});
        m.addLayer({id: 'use', type: 'background', paint: {'background-pattern': 'new-pixels', 'background-opacity': 0}});
        m.triggerRepaint();
        const t0 = performance.now();
        while (!renders && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 50));
        await new Promise(r => setTimeout(r, 1000));
        const r0 = renders;
        m.on('render', () => frames++);
        await new Promise(r => setTimeout(r, 1500));
        m.remove(); el.remove();
        return {first: r0, renders: renders - r0, frames};
    }, mode);
    check(`[${mode}] new pixels of render() do not repaint the map (#2279)`, still.first >= 1 && still.renders <= 3, JSON.stringify(still));
    // #2784: render() runs in the frame after the first frame that draws the image, so that an image whose render() calls
    // triggerRepaint() animates without another cause of frames (the event before a frame names the images of the frame
    // before it). The image comes before the layer that shows it, as on the example page "Animate an icon on the GPU".
    const starts = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
        await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "render() of a new image runs"')), 30000); });
        // (Slow frames, as with WebGL in software on a large map: with them, the main renderer called render() of an image
        // that a new tile shows not once before this fix.)
        m.on('render', () => { for (const t = performance.now(); performance.now() - t < 120;); });
        let renders = 0;
        await m.addImage('pulse', {width: 2, height: 2, data: new Uint8Array(16), render() { renders++; m.triggerRepaint(); return false; }});
        m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}});
        m.addLayer({id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'pulse'}});
        await new Promise(r => setTimeout(r, 2000));
        m.remove(); el.remove();
        return renders;
    }, mode).catch(e => String(e.message));
    check(`[${mode}] render() of an image that a new tile shows starts to run without another repaint (#2784)`, starts >= 3, String(starts));
    // #2128: on the main renderer render() of an image runs before the frame, as in MapLibre GL JS, so that its pixels are in
    // that frame (the worker renderer does not wait, by the decision on #2128). (The listener of `render` is added before the
    // image: a hook on `render` would run after it.)
    if (mode === 'main') {
        const renderOrder = await page.evaluate(async () => {
            await new Promise((r, j) => { if (window.map.loaded() && !window.map.isMoving()) return setTimeout(r, 300); window.map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "render() of an image runs before each frame"')), 30000); });
            const order = [], frame = () => order.push('F');
            window.map.on('render', frame);
            let n = 0;
            await window.map.addImage('early', {width: 1, height: 1, data: new Uint8Array(4), render() { order.push('R'); this.data = new Uint8Array(4).fill(++n); window.map.triggerRepaint(); return true; }});
            window.useImage('early');
            window.map.triggerRepaint();
            const t0 = performance.now();
            while (order.length < 6 && performance.now() - t0 < 5000) await new Promise(r => setTimeout(r, 20));
            window.useImage('early', false); window.map.removeImage('early'); window.map.off('render', frame);
            return order.join('');
        });
        check(`[${mode}] render() of an image runs before each frame (#2128)`, /^(RF)+R?$/.test(renderOrder), renderOrder);
    }
    // #2278: a throw of render() goes to `error` and does not stop the frames.
    const hookFaults = await page.evaluate(async () => {
        const m = window.map, order = [], errors = [], frame = () => order.push('F'), err = e => errors.push(String(e.error?.message));
        m.on('render', frame); m.on('error', err);
        await m.addImage('throws', {width: 1, height: 1, data: new Uint8Array(4), render() { order.push('T'); throw new Error('boom'); }});
        window.useImage('throws');
        // (It waits for three frames after the throws, not for a fixed time: a loaded runner draws fewer frames in it.)
        const count = () => [order.filter(o => o === 'F').length, errors.filter(e => e === 'boom').length];
        const t0 = performance.now();
        while ((count()[0] < 3 || count()[1] < 3) && performance.now() - t0 < 20000) { m.triggerRepaint(); await new Promise(r => setTimeout(r, 100)); }
        const frames = count()[0];
        window.useImage('throws', false); m.removeImage('throws'); m.off('render', frame); m.off('error', err);
        return {frames, errors: errors.filter(e => e === 'boom').length};
    });
    check(`[${mode}] a throw of render() fires error and does not stop the frames (#2278)`, hookFaults.frames >= 3 && hookFaults.errors >= 3, JSON.stringify(hookFaults));
    // #2235: map.remove() does not call onRemove of an image, as in MapLibre GL JS (a map of its own on the compat entry, in each renderer).
    const removed = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:100px;height:100px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, renderer, attributionControl: false});
        let calls = 0;
        await m.addImage('gone', {width: 1, height: 1, data: new Uint8Array(4), render: () => false, onRemove() { calls++; }});
        m.remove(); el.remove();
        return calls;
    }, mode).catch(e => String(e));
    check(`[${mode}] map.remove() does not call onRemove of an image with render() (#2235)`, removed === 0, String(removed));
    // #2234: a second addImage with the name of an image replaces it, calls onRemove of the old image and fires no error. MapLibre GL JS
    // 6.17 keeps the old image and fires "already exists"; the owner decided on 2026-11-26 to keep the difference.
    const again = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:100px;height:100px'}));
        const m = new mod.Map({container: el, style: {version: 8, sources: {}, layers: []}, renderer, attributionControl: false});
        const log = [], errors = [];
        m.on('error', e => errors.push(String(e.error?.message)));
        const make = n => ({width: 1, height: 1, data: new Uint8Array([n, 0, 0, 255]), onAdd() { log.push('onAdd' + n); }, onRemove() { log.push('onRemove' + n); }, render: () => false});
        await m.addImage('twice', make(1));
        await m.addImage('twice', make(2));
        const red = m.getImage('twice')?.data?.data?.[0];
        m.remove(); el.remove();
        return {log, errors, red};
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] a second addImage with an existing name replaces the image, calls onRemove of the old one and fires no error (#2234)`,
        JSON.stringify(again.log) === '["onAdd1","onRemove1","onAdd2"]' && again.errors?.length === 0 && again.red === 2, JSON.stringify(again));
    // #5841: an image of the page takes the place of a sprite icon that the tiles have in their buffers already ("icon-allow-overlap" and
    // "icon-ignore-placement"). The image comes after the red icon of the sprite is on the canvas, so the check does not depend on the time of a request.
    const png = Buffer.from(await page.evaluate(() => {
        const g = Object.assign(document.createElement('canvas'), {width: 60, height: 60}).getContext('2d');
        g.fillStyle = '#ff0000'; g.fillRect(0, 0, 60, 60);
        return g.canvas.toDataURL('image/png').split(',')[1];
    }), 'base64');
    const sheet = r => r.request().url().endsWith('.png') ? r.fulfill({contentType: 'image/png', body: png}) : r.fulfill({json: {pin: {x: 0, y: 0, width: 60, height: 60, pixelRatio: 1}}});
    await page.route('**/test-5841/sprite*', sheet);
    const covered = await page.evaluate(async renderer => {
        const [mod, host] = await Promise.all([import('/dist/map-jr-gl-maplibre-compat.js'), import('/dist/map-jr-gl.js')]), out = {};
        const style = {version: 8, sprite: `${location.origin}/test-5841/sprite`, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'pin', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};
        const green = () => ({width: 60, height: 60, data: Uint8Array.from({length: 14400}, (_, i) => i % 4 === 1 || i % 4 === 3 ? 255 : 0)});
        const color = async m => {
            const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d');
            g.drawImage(bmp, bmp.width >> 1, bmp.height >> 1, 1, 1, 0, 0, 1, 1);
            return Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)).join();
        };
        const until = async (m, want) => { let c = await color(m); for (let i = 0; i < 100 && c !== want; i++) { await new Promise(r => setTimeout(r, 100)); c = await color(m); } return c; };
        const compat = el => new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style});
        const description = {style, renderer, initialView: {center: [0, 0], zoom: 1}};
        for (const [name, make, act] of [
            ['addImage', compat, m => { m.addImage('pin', green()); }],
            ['removeImage, addImage', compat, m => { m.removeImage('pin'); m.addImage('pin', green()); }],
            ['images of update()', el => host.createMap(el, description), m => { m.update({...description, images: {pin: green()}}); }],
        ]) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'})), m = make(el);
            try { const before = await until(m, '255,0,0'); act(m); out[name] = `${before} > ${await until(m, '0,255,0')}`; } finally { (m.destroy ?? m.remove).call(m); el.remove(); }
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] an image of the page takes the place of a sprite icon that is drawn: addImage, removeImage and then addImage, and images of update() (#5841)`,
        Object.keys(covered).length === 3 && Object.values(covered).every(v => v === '255,0,0 > 0,255,0'), JSON.stringify(covered));
    // #5994, #5995: the compat entry cannot take away or update an icon of the sprite, and says so. The sheet is that of #5841.
    const kept = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sprite: `${location.origin}/test-5841/sprite`, sources: {}, layers: []}});
        const warnings = [], warn = console.warn;
        console.warn = (...a) => { warnings.push(a.join(' ')); };
        try {
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s')), 30000); });
            m.removeImage('pin');
            return {warnings: warnings.filter(w => w.includes('removeImage')), has: m.hasImage('pin'), list: m.listImages()};
        } finally { console.warn = warn; m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] removeImage() of a sprite icon warns that the icon stays (#5994)`,
        kept.warnings?.length === 1 && kept.warnings[0].includes('E5994 removeImage("pin")') && kept.has && kept.list.join() === 'pin', JSON.stringify(kept));
    const refused = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sprite: `${location.origin}/test-5841/sprite`, sources: {}, layers: []}});
        const errors = [];
        m.on('error', e => errors.push(String(e.error?.message)));
        try {
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s')), 30000); });
            await m.updateImage('pin', {width: 60, height: 60, data: new Uint8Array(14400)});
            await m.updateImage('none', {width: 1, height: 1, data: new Uint8Array(4)});
            return {errors};
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] updateImage() of a sprite icon says that the icon cannot be updated, not that the map has no such image (#5995)`,
        refused.errors?.length === 2 && /E5995 .*pin/.test(refused.errors[0]) && refused.errors[1].startsWith('The map has no image'), JSON.stringify(refused));
    await page.unroute('**/test-5841/sprite*', sheet);
    // #3654: an image that finds no free place makes the map place its images again in a larger texture (#27). An icon of
    // a layer with "icon-allow-overlap" shows its own image from the first frame after that, not the part of the texture
    // where its image was before (for a tenth of a second after the first `idle`). The magenta icon covers the center;
    // the larger cyan image takes the old place of the magenta one. The canvas is read in each `render` event.
    const moved = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'a', 'icon-allow-overlap': true}}]}});
        const square = (n, rgb) => ({width: n, height: n, data: Uint8Array.from({length: n * n * 4}, (_, i) => i % 4 === 3 ? 255 : rgb[i % 4])});
        const idle = what => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s ${what}`)), 30000); });
        const g = Object.assign(document.createElement('canvas'), {width: 200, height: 200}).getContext('2d', {willReadFrequently: true}), seen = [];
        try {
            await idle('at the start');
            await m.addImage('a', square(100, [255, 0, 255]));
            await idle('after the first image');
            m.on('render', () => { g.drawImage(m.getCanvas(), 0, 0, 200, 200); seen.push(Array.from(g.getImageData(100, 100, 1, 1).data.slice(0, 3)).join()); });
            await m.addImage('b', square(200, [0, 255, 255]));
            await idle('after the second image');
            return {renderer: m.renderer, seen: [...new Set(seen)]};
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e.message)}));
    check(`[${mode}] an icon shows its own image in each frame after the images move to a larger texture (#3654)`,
        moved.seen?.length > 0 && moved.seen.every(c => c === '255,0,255'), JSON.stringify(moved));
    // #3676: the same for an icon that the placement of labels draws (no "icon-allow-overlap") while the map zooms. The
    // placement runs only every so often then, and the icon kept the place of its image from the last placement, where
    // the cyan image lay for 1 to 5 frames. The canvas is read in each `render` event.
    const zoomed = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'a'}}]}});
        const square = (n, rgb) => ({width: n, height: n, data: Uint8Array.from({length: n * n * 4}, (_, i) => i % 4 === 3 ? 255 : rgb[i % 4])});
        const idle = what => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s ${what}`)), 30000); });
        const g = Object.assign(document.createElement('canvas'), {width: 200, height: 200}).getContext('2d', {willReadFrequently: true}), seen = [];
        try {
            await idle('at the start');
            await m.addImage('a', square(100, [255, 0, 255]));
            await idle('after the first image');
            m.easeTo({zoom: 5, duration: 3000});
            await new Promise(r => m.once('zoom', r));
            m.on('render', () => { g.drawImage(m.getCanvas(), 0, 0, 200, 200); seen.push(Array.from(g.getImageData(100, 100, 1, 1).data.slice(0, 3)).join()); });
            await m.addImage('b', square(200, [0, 255, 255]));
            const moving = m.isMoving();
            await idle('after the zoom');
            return {renderer: m.renderer, moving, seen: [...new Set(seen)]};
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e.message)}));
    check(`[${mode}] a placed icon shows its own image in each frame of a zoom after the images move to a larger texture (#3676)`,
        zoomed.moving && zoomed.seen?.length > 0 && zoomed.seen.every(c => c === '255,0,255'), JSON.stringify(zoomed));
    // #3857: addImage with the name of a shown image and another size, while the map zooms. The icon kept the old image
    // until the next placement, and drew the place and size of the old image in the texture, where the new image lies:
    // the top left of the new image (red) filled the icon. The icon shows the new image (cyan at its center), or nothing
    // until the labels are placed again. The canvas is read in each `render` event.
    const replaced = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, {id: 'icon', type: 'symbol', source: 'p', layout: {'icon-image': 'a'}}]}});
        // (The new image is cyan, with a red square in the part that the old image covered in the texture.)
        const image = (n, rgb, red = 0) => ({width: n, height: n, data: Uint8Array.from({length: n * n * 4}, (_, i) => {
            const p = i >> 2, inRed = p % n < red && Math.floor(p / n) < red;
            return i % 4 === 3 ? 255 : inRed ? [255, 0, 0][i % 4] : rgb[i % 4];
        })});
        const idle = what => new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error(`no idle within 30 s ${what}`)), 30000); });
        const g = Object.assign(document.createElement('canvas'), {width: 200, height: 200}).getContext('2d', {willReadFrequently: true}), seen = [];
        try {
            await idle('at the start');
            await m.addImage('a', image(100, [255, 0, 255]));
            await idle('after the first image');
            m.easeTo({zoom: 5, duration: 3000});
            await new Promise(r => m.once('zoom', r));
            m.on('render', () => { g.drawImage(m.getCanvas(), 0, 0, 200, 200); const c = Array.from(g.getImageData(100, 100, 1, 1).data.slice(0, 3)).join(); if (seen.at(-1) !== c) seen.push(c); });
            await m.addImage('a', image(200, [0, 255, 255], 90));
            const moving = m.isMoving();
            await idle('after the zoom');
            return {renderer: m.renderer, moving, seen};
        } finally { m.remove(); el.remove(); }
    }, mode).catch(e => ({error: String(e.message)}));
    check(`[${mode}] a placed icon shows no part of the texture outside its image after addImage replaces the image during a zoom (#3857)`,
        replaced.moving && replaced.seen?.at(-1) === '0,255,255' && !replaced.seen.includes('255,0,0'), JSON.stringify(replaced));
    // #431: in a browser whose 2D canvas adds noise to getImageData (Helium, a Chromium browser), the pixels of an icon of
    // addImage and of getImage come through WebGL and are exact, and the glyphs of local fonts (a style without
    // "glyphs") read no pixels back. A page of its own flips the lowest bit of red, green and blue in each getImageData
    // that the map makes, and records its size; the reads of the check itself set `exactRead`. The icon has a green top
    // and a red bottom, so that rows in the wrong order show. getImage of an SVG with a gradient equals the plain read of
    // getImageData without noise. Before the fix the icon and getImage were off by 1 and the map read the icon twice.
    if (mode === 'main') {
        const pg = await browser.newPage({viewport: {width: 400, height: 300}});
        await pg.addInitScript(() => {
            window.reads = [];
            for (const C of [CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D].filter(Boolean)) {
                const get = C.prototype.getImageData;
                C.prototype.getImageData = function (x, y, w, h, ...rest) {
                    const d = get.call(this, x, y, w, h, ...rest);
                    if (!window.exactRead) { window.reads.push(`${w}x${h}`); for (let k = 0; k < d.data.length; k++) if (k % 4 !== 3) d.data[k] ^= 1; }
                    return d;
                };
            }
        });
        await pg.route('**/noisy-canvas-431', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0"></body>'}));
        await pg.goto(`${origin}/noisy-canvas-431`);
        const r = await pg.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, center: [0, 0], zoom: 1, fadeDuration: 0, style: {version: 8,
                sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                    {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'sq', 'text-field': 'Wg', 'text-size': 24, 'text-offset': [0, 2], 'text-font': ['sans-serif']}, paint: {'text-color': '#000'}}]}});
            const c = Object.assign(document.createElement('canvas'), {width: 20, height: 20}), g = c.getContext('2d');
            g.fillStyle = 'rgb(10,200,30)'; g.fillRect(0, 0, 20, 10); g.fillStyle = 'rgb(200,30,10)'; g.fillRect(0, 10, 20, 10);
            await m.addImage('sq', c);
            const svg = new Image();
            svg.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16"><defs><linearGradient id="g" x2="0.3" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="1" stop-color="#540d6e" stop-opacity="0.4"/></linearGradient><linearGradient id="h"><stop offset="0" stop-color="#0e1428"/><stop offset="1" stop-color="#3bceac"/></linearGradient></defs><rect width="24" height="16" fill="url(#g)"/><rect width="24" height="6" fill="url(#h)"/></svg>');
            await svg.decode();
            await m.addImage('grad', svg);
            await new Promise((res, rej) => { m.once('idle', res); setTimeout(() => rej(new Error('no idle within 30 s')), 30000); });
            m.triggerRepaint(); await new Promise(res => m.once('render', res));
            window.exactRead = true;
            const cv = m.getCanvas(), k = cv.width / 200, read = Object.assign(document.createElement('canvas'), {width: cv.width, height: cv.height}).getContext('2d');
            read.drawImage(cv, 0, 0);
            const icon = [94, 106].map(y => [...read.getImageData(Math.round(100 * k), Math.round(y * k), 1, 1).data.slice(0, 3)].join()).join('|');
            const plain = Object.assign(document.createElement('canvas'), {width: 24, height: 16}).getContext('2d', {willReadFrequently: true});
            plain.drawImage(svg, 0, 0);
            const want = [...plain.getImageData(0, 0, 24, 16).data];
            const text = read.getImageData(0, Math.round(120 * k), cv.width, Math.round(60 * k)).data;
            let dark = 0;
            for (let i = 0; i < text.length; i += 4) if (text[i] < 100) dark++;
            window.exactRead = false;
            const image = [...m.getImage('sq').data.data.slice(0, 4)], got = [...m.getImage('grad').data.data];
            // (Values that differ, and the most that one differs by. WebKit's WebGL rounds the color of a translucent pixel
            // down where getImageData rounds it to the nearest: by 1, never on an opaque pixel.)
            const off = got.map((v, i) => [Math.abs(v - want[i]), want[i - i % 4 + 3]]).filter(([d]) => d), differ = got.length === want.length ? off.length : -1;
            const most = Math.max(0, ...off.map(([d]) => d)), opaque = off.filter(([, a]) => a === 255).length;
            const out = {icon, image, differ, most, opaque, dark, reads: window.reads};
            m.remove(); el.remove();
            return out;
        }).catch(e => ({error: String(e)}));
        await pg.close();
        check('[main] a canvas that adds noise to getImageData: icons and getImage are exact, and local glyphs read no pixels back (#431)',
            r.icon === '10,200,30|200,30,10' && r.image?.join() === '10,200,30,255' && (r.differ === 0 || browserName === 'webkit' && r.differ > 0 && r.most === 1 && r.opaque === 0) && r.dark > 20 && r.reads.every(s => s === '5x5'), JSON.stringify(r));
    }
    // #2309: setStyle with diff: false drops the images that addImage added, with no onRemove and no more render(), as MapLibre GL JS 6.17 does; the default diff keeps them.
    const swap = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:100px;height:100px'}));
        const style = {version: 8, sources: {}, layers: []};
        const m = new mod.Map({container: el, style, renderer, attributionControl: false});
        await new Promise(r => m.once('load', r));
        const calls = {removed: 0, rendered: 0};
        await m.addImage('drawn', {width: 1, height: 1, data: new Uint8Array(4), render() { calls.rendered++; return false; }, onRemove() { calls.removed++; }});
        await m.addImage('plain', {width: 1, height: 1, data: new Uint8Array(4)});
        // (A style equal to this one fires no event with `diff`, so the two styles below differ.)
        const wait = () => Promise.race([new Promise(r => m.once('style.load', r)), new Promise(r => setTimeout(r, 10000))]);
        const bg = id => ({...style, layers: [{id, type: 'background'}]});
        let w = wait(); m.setStyle(bg('a'), {diff: true}); await w;
        const kept = [m.hasImage('drawn'), m.hasImage('plain')];
        w = wait(); m.setStyle(bg('b'), {diff: false}); await w;
        await new Promise(r => setTimeout(r, 300));
        const out = {kept, dropped: [m.hasImage('drawn'), m.hasImage('plain')], names: m.listImages(), ...calls};
        m.remove(); el.remove();
        return out;
    }, mode).catch(e => String(e));
    check(`[${mode}] setStyle drops the images of addImage with diff: false and keeps them with diff, without onRemove (#2309)`, swap.kept?.every(Boolean) && swap.dropped?.every(h => !h) && !swap.names?.includes('drawn') && !swap.names?.includes('plain') && swap.removed === 0, JSON.stringify(swap));
    // #2233: pixels with the wrong length are an error of addImage. The compat entry throws at once, as MapLibre GL JS does, and
    // calls neither onAdd nor render; the main API rejects. The page gets no uncaught error.
    const size = await page.evaluate(async () => {
        const uncaught = [], onError = e => uncaught.push(e.message || String(e.reason)), seen = [];
        window.addEventListener('error', onError); window.addEventListener('unhandledrejection', onError);
        window.map.on('error', e => seen.push(String(e.error?.message)));
        const calls = {add: 0, render: 0}, out = {};
        try {
            const r = window.map.addImage('bad', {width: 1, height: 1, data: new Uint8Array(3), onAdd() { calls.add++; }, render() { calls.render++; return false; }});
            out.sync = false;
            await r;
        } catch (e) { out.message = String(e.message); }
        await new Promise(r => setTimeout(r, 500));
        window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onError);
        return {...out, calls, uncaught, seen, has: window.map.hasImage('bad')};
    });
    check(`[${mode}] addImage with pixels of the wrong length throws a clear error and calls nothing (#2233)`, size.message === '[map-jr-gl] E2233 https://map-jr.org/e/2233 method="addImage" image="bad" length=3 width=1 height=1 expected=4' && size.calls.add === 0 && size.calls.render === 0 && !size.uncaught.length && !size.has, JSON.stringify(size));
    // #4068: a width and height of an image, which a style can give, cannot make a canvas of gigabytes: the image fails
    // with E4068 before a canvas is made, and an image after it is added.
    const huge = await page.evaluate(async () => {
        const seen = [], onError = e => seen.push(String(e.error?.message));
        window.map.on('error', onError);
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="red"/></svg>', out = {};
        const t0 = performance.now();
        try { await window.map.addImage('huge', svg, {width: 20000, height: 20000}); } catch (e) { out.message = String(e.message); }
        out.ms = Math.round(performance.now() - t0);
        await window.map.addImage('small', svg);
        await new Promise(r => setTimeout(r, 300));
        window.map.off('error', onError);
        return {...out, seen, huge: window.map.hasImage('huge'), small: window.map.hasImage('small')};
    });
    check(`[${mode}] an image whose width and height need more than 8192 x 8192 pixels fails with E4068, and the next image is added (#4068)`, [huge.message, ...huge.seen].some(m => m?.includes('E4068')) && !huge.huge && huge.small, JSON.stringify(huge));
    // #2242: updateImage with pixels of the wrong length throws E2233 from the call, and one of another size fires an `error`
    // event and changes nothing, as MapLibre GL JS does. The page gets no uncaught error and no unhandled rejection.
    const upd = await page.evaluate(async () => {
        const uncaught = [], onError = e => uncaught.push(e.message || String(e.reason)), seen = [];
        window.addEventListener('error', onError); window.addEventListener('unhandledrejection', onError);
        window.map.on('error', e => seen.push(String(e.error?.message)));
        const out = {};
        await window.map.addImage('upd', {width: 2, height: 1, data: new Uint8Array(8)});
        try { window.map.updateImage('upd', {width: 2, height: 1, data: new Uint8Array(5)}); out.length = 'no throw'; } catch (e) { out.length = String(e.message); }
        try { await window.map.updateImage('upd', {width: 1, height: 1, data: new Uint8Array(4)}); out.size = 'no throw'; } catch (e) { out.size = String(e.message); }
        await new Promise(r => setTimeout(r, 500));
        window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onError);
        const image = window.map.getImage('upd');
        return {...out, seen, uncaught, width: image?.data?.width};
    });
    check(`[${mode}] updateImage with the wrong length throws and with another size fires an error, without an unhandled rejection (#2242)`, upd.length?.startsWith('[map-jr-gl] E2233 ') && upd.length.includes('updateImage') && upd.size === 'no throw' && upd.seen.length === 1 && upd.seen[0].includes('E2242') && !upd.uncaught.length && upd.width === 2, JSON.stringify(upd));
    // Raw pixels at the stored size are premultiplied as they are: no canvas is read back (#26).
    const reads = await page.evaluate(async () => {
        const proto = CanvasRenderingContext2D.prototype, get = proto.getImageData, draw = proto.drawImage;
        let n = 0;
        proto.getImageData = function (...a) { n++; return get.apply(this, a); };
        proto.drawImage = function (...a) { n++; return draw.apply(this, a); };
        try {
            const r = devicePixelRatio;
            for (let i = 0; i < 20; i++) await window.map.addImage('raw' + i, new ImageData(16 * r, 16 * r), {pixelRatio: r});
        } finally { proto.getImageData = get; proto.drawImage = draw; }
        return n;
    });
    check(`[${mode}] addImage with ImageData reads no canvas back`, reads === 0, `${reads} canvas reads for 20 images`);
    await iconsAtRest({page, mode});
    await scaledIcons({page, mode});
    await iconsAfterPixelRatio({page, mode});
}

// #3968: icons of a layer with `icon-allow-overlap` (and no text) are drawn by the buffered `icon` shader. At rest, an icon whose
// image is at the pixel ratio of the map reads single texels and its corner is on a whole device pixel; an icon whose image is not
// (a 2x image at pixel ratio 1) is drawn where it falls, as MapLibre GL JS draws it. A soft disc shows where the icon is: the
// centroid of the disc is the center of the icon.
async function iconsAtRest({page, mode}) {
    const res = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
        for (const ratio of [1, 2]) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:200px'}));
            const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 3, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
            await new Promise(r => m.once('load', r));
            const n = 20 * ratio, data = new Uint8Array(n * n * 4);
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) data.set([0, 0, 0, Math.round(255 * Math.exp(-((x + 0.5 - n / 2) ** 2 + (y + 0.5 - n / 2) ** 2) / (2 * (3 * ratio) ** 2)))], (y * n + x) * 4);
            await m.addImage('disc', {width: n, height: n, data}, {pixelRatio: ratio});
            const at = m.unproject([100.3, 100.6]);
            m.addSource('p', {type: 'geojson', data: {type: 'Point', coordinates: [at.lng, at.lat]}});
            m.addLayer({id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'disc', 'icon-allow-overlap': true}});
            await new Promise(r => setTimeout(r, 800));
            await new Promise(r => { m.once('idle', r); m.triggerRepaint(); });
            const bmp = await createImageBitmap(await m.toBlob()), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
            g.drawImage(bmp, 0, 0);
            const d = g.getImageData(0, 0, bmp.width, bmp.height).data, k = bmp.width / 200;
            let w = 0, sx = 0, sy = 0;
            for (let y = 0; y < bmp.height; y++) for (let x = 0; x < bmp.width; x++) { const v = 255 - d[(y * bmp.width + x) * 4]; w += v; sx += v * (x + 0.5); sy += v * (y + 0.5); }
            out[ratio] = [sx / w / k, sy / w / k, bmp.width];
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e.message)}));
    const [s, f] = [res[1], res[2]], near = (v, t) => Math.abs(v - t) < 0.07;
    check(`[${mode}] at rest, a buffered icon at the pixel ratio of the map is on a whole device pixel (#3968)`, !res.error && s?.[2] === 200 && near(s[0], 100) && near(s[1], 101), JSON.stringify(res));
    check(`[${mode}] at rest, a buffered icon whose image is not at the pixel ratio of the map is drawn where it falls (#3968)`, !res.error && near(f[0], 100.3) && near(f[1], 100.6), JSON.stringify(res));
}

// #5035: the edges of a scaled icon fade into a transparent border of one texel, as in MapLibre GL JS. Without the border they are cut
// at whole pixels, and at some fractions of a pixel one side is a column of pixels wider: the icon looks up to 0.24 px off its point
// (0.09 px with the border, the same as in MapLibre GL JS). One image has 20 icons at 20 fractions of a pixel for each of the two ways to draw
// an icon: from a buffer of the tile (`icon-allow-overlap`) and from the placement of the labels.
async function scaledIcons({page, mode}) {
    const res = await page.evaluate(async renderer => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:400px;height:160px'}));
        const m = new mod.Map({container: el, renderer, attributionControl: false, center: [0, 0], zoom: 5, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
        await new Promise(r => m.once('load', r));
        const data = new Uint8Array(12 * 12 * 4);
        for (let i = 3; i < data.length; i += 4) data[i] = 255;
        await m.addImage('square', {width: 12, height: 12, data});
        const cells = Array.from({length: 40}, (_, i) => ({col: i % 10, row: Math.floor(i / 10), x: i % 10 * 40 + 20 + i % 20 / 20, y: Math.floor(i / 10) * 40 + 20 + i % 20 / 20}));
        const points = part => ({type: 'geojson', data: {type: 'MultiPoint', coordinates: part.map(c => m.unproject([c.x, c.y]).toArray())}});
        for (const [id, part, overlap] of [['buffered', cells.slice(0, 20), true], ['placed', cells.slice(20), false]]) {
            m.addSource(id, points(part));
            m.addLayer({id, type: 'symbol', source: id, layout: {'icon-image': 'square', 'icon-size': 1.3, 'icon-allow-overlap': overlap}});
        }
        await new Promise(r => m.once('idle', r));
        const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d'), k = bmp.width / 400;
        g.drawImage(bmp, 0, 0);
        const off = cells.map(c => {
            const n = 40 * k, d = g.getImageData(c.col * n, c.row * n, n, n).data;
            let w = 0, sx = 0, sy = 0;
            for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = 255 - d[(y * n + x) * 4]; w += v; sx += v * (x + 0.5); sy += v * (y + 0.5); }
            return Math.max(Math.abs(c.col * 40 + sx / w / k - c.x), Math.abs(c.row * 40 + sy / w / k - c.y)); // (NaN when the cell has no icon)
        });
        m.remove(); el.remove();
        return {buffered: +Math.max(...off.slice(0, 20)).toFixed(3), placed: +Math.max(...off.slice(20)).toFixed(3)};
    }, mode).catch(e => ({error: String(e.message)}));
    for (const way of ['buffered', 'placed']) check(`[${mode}] a scaled icon (${way}) is centered on its point at each fraction of a pixel (#5035)`, res[way] < 0.15, JSON.stringify(res));
}

// #5035: the corners of the icons in the buffers of a tile are not written again when the pixel ratio of the map changes (browser zoom,
// another screen, `setPixelRatio`), so they must not depend on it: an icon whose image had the pixel ratio of the map was cut to a
// quarter after a change from 2 to 1, and read the next image of the texture after a change from 1 to 2. After the change, the map draws
// the pixels of a new map at that ratio, with both ways to draw an icon. (The second image is the neighbor of the first in the texture.)
async function iconsAfterPixelRatio({page, mode}) {
    for (const [from, to] of [[2, 1], [1, 2]]) {
        const res = await page.evaluate(async ([renderer, from, to]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const colors = [[255, 0, 0], [0, 160, 0], [0, 0, 255], [255, 192, 0]];
            const image = (color) => { const data = new Uint8Array(24 * 24 * 4); for (let i = 0; i < 24 * 24; i++) data.set([...color(i % 24, Math.floor(i / 24)), 255], i * 4); return {width: 24, height: 24, data}; };
            const draw = async (ratio, next) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:100px'}));
                const m = new mod.Map({container: el, renderer, pixelRatio: ratio, attributionControl: false, fadeDuration: 0, center: [0, 0], zoom: 5, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]}});
                await new Promise(r => m.once('load', r));
                await m.addImage('quarters', image((x, y) => colors[(y < 12 ? 0 : 2) + (x < 12 ? 0 : 1)]), {pixelRatio: from});
                await m.addImage('neighbor', image(() => [255, 0, 255]), {pixelRatio: from});
                for (const [id, x, overlap] of [['buffered', 50, true], ['placed', 150, false]]) {
                    m.addSource(id, {type: 'geojson', data: {type: 'Point', coordinates: m.unproject([x, 50]).toArray()}});
                    m.addLayer({id, type: 'symbol', source: id, layout: {'icon-image': 'quarters', 'icon-size': 2, 'icon-allow-overlap': overlap}});
                }
                await new Promise(r => m.once('idle', r));
                if (next) { m.setPixelRatio(next); await new Promise(r => { m.once('idle', r); m.triggerRepaint(); }); }
                const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
                g.drawImage(bmp, 0, 0);
                const d = g.getImageData(0, 0, bmp.width, bmp.height).data, k = bmp.width / 200;
                m.remove(); el.remove();
                return {d, k, width: bmp.width};
            };
            const changed = await draw(from, to), fresh = await draw(to), {d, k, width} = changed;
            const out = {width};
            for (const [way, cx] of [['buffered', 50], ['placed', 150]]) {
                // (The centers of the quarters of the icon of 48 / `from` pixels at size 2.)
                const q = 12 / from, quarters = [[-q, -q], [q, -q], [-q, q], [q, q]].map(([x, y], i) => { const o = (Math.round((50 + y) * k) * width + Math.round((cx + x) * k)) * 4; return colors[i].every((v, c) => Math.abs(d[o + c] - v) <= 8); });
                let off = 0;
                for (let y = 0; y < 100 * k; y++) for (let x = (cx - 50) * k; x < (cx + 50) * k; x++) { const o = (y * width + x) * 4; if ([0, 1, 2].some(c => Math.abs(d[o + c] - fresh.d[o + c]) > 8)) off++; }
                out[way] = {quarters: quarters.filter(Boolean).length, off};
            }
            return out;
        }, [mode, from, to]).catch(e => ({error: String(e.message)}));
        check(`[${mode}] after setPixelRatio from ${from} to ${to}, an icon has its four quarters and the pixels of a new map, with both ways to draw (#5035)`,
            res.width === 200 * to && ['buffered', 'placed'].every(way => res[way].quarters === 4 && res[way].off === 0), JSON.stringify(res));
    }
}
