// After the renderers, on pages of their own: pixelRatio, unsupported layer types, a null source, loseContext()
// twice, input before the chunk of the gestures arrives. test/interact.mjs runs these checks once, after the areas of
// each renderer (see docs/development.md).
import {browser, origin, check, renderers} from './setup.mjs';

export default async function pagesCompat() {
    // The compat constructor option pixelRatio sets the size of the canvas, as in MapLibre GL JS (#662).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, pixelRatio: 2.5, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('load', r); setTimeout(r, 10000); });
            const out = {ratio: m.getPixelRatio(), width: m.getCanvas().width, height: m.getCanvas().height};
            m.remove(); el.remove();
            return out;
        });
        check('[main] compat option pixelRatio: 2.5 gives a canvas of 500 by 375 for a map of 200 by 150', r.ratio === 2.5 && r.width === 500 && r.height === 375, JSON.stringify(r));
        await page.close();
    }
    // A change of style that has a layer type the map does not support warns, one time for each new set of types (#1594).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const warnings = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const told = [], warn = console.warn;
            console.warn = (...a) => { if (String(a[0]).startsWith('[map-jr-gl] E1618 ')) told.push(String(a[0])); return warn.apply(console, a); };
            const style = types => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}, ...types.map((type, i) => ({id: 'x' + i, type}))]});
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: style([])});
            await new Promise(r => { m.once('load', r); setTimeout(r, 10000); });
            const idle = () => new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
            for (const types of [['foo'], ['foo'], ['foo', 'bar']]) { m.setStyle(style(types)); await idle(); }
            console.warn = warn;
            m.remove(); el.remove();
            return told;
        });
        check('[main] setStyle with an unsupported layer type warns, one time for each new set of types',
            JSON.stringify(warnings) === JSON.stringify(['[map-jr-gl] E1618 https://map-jr.org/e/1618 list="foo"', '[map-jr-gl] E1618 https://map-jr.org/e/1618 list="foo, bar"']), JSON.stringify(warnings));
        await page.close();
    }
    // The compat Map with a style that has a null source and a null layer: each is reported, the rest loads, and the methods
    // that read the raw style do not throw (#653).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const r = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const errors = [], thrown = [];
            const onError = e => thrown.push(String(e.message ?? e.reason));
            addEventListener('error', onError); addEventListener('unhandledrejection', onError);
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false,
                style: {version: 8, sources: {a: null, b: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'bg', type: 'background'}, null]}});
            m.on('error', e => errors.push(e.error?.message));
            const loaded = await new Promise(r => { m.once('load', () => r(true)); setTimeout(() => r(false), 10000); });
            let order, removed;
            try { order = m.getLayersOrder(); m.removeSource('b'); removed = !m.getSource('b'); } catch (e) { thrown.push(String(e)); }
            removeEventListener('error', onError); removeEventListener('unhandledrejection', onError);
            m.remove(); el.remove();
            return {loaded, errors, thrown, order, removed};
        });
        check('[main] compat Map: a null source and a null layer are reported, the style loads, and getLayersOrder and removeSource work',
            r.loaded && r.thrown.length === 0 && r.errors.length === 2 && r.errors.every(t => t?.startsWith('[map-jr-gl]')) && JSON.stringify(r.order) === '["bg"]' && r.removed, JSON.stringify(r));
        await page.close();
    }
    // remove() on a map whose WebGL context is lost does not lose it a second time: WebKit reports that as an error (#776).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        // (Every call of loseContext() on the page is counted, and those on a context that is already lost.)
        await page.addInitScript(() => {
            const calls = window.loseCalls = {all: 0, whileLost: 0}, get = WebGL2RenderingContext.prototype.getExtension;
            WebGL2RenderingContext.prototype.getExtension = function (name) {
                const ext = get.call(this, name), gl = this;
                if (ext && name === 'WEBGL_lose_context' && !ext.counted) {
                    const lose = ext.loseContext.bind(ext);
                    ext.loseContext = () => { calls.all++; if (gl.isContextLost()) calls.whileLost++; lose(); };
                    ext.counted = true;
                }
                return ext;
            };
        });
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const calls = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
            const m = new mod.Map({container: el, renderer: 'main', attributionControl: false, style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background'}]}});
            await new Promise(r => { m.once('load', r); setTimeout(r, 10000); });
            const gl = m.getCanvas().getContext('webgl2'), before = {...window.loseCalls};
            const restored = new Promise(r => { m.once('webglcontextrestored', () => r(true)); setTimeout(() => r(false), 10000); });
            gl.getExtension('WEBGL_lose_context').loseContext();
            const lost = gl.isContextLost();
            // (The map starts again on a new canvas after a moment, and remove() then loses that new context. The check
            // waits for `webglcontextrestored`, up to 10 s, and not a fixed time: the restart can take longer on a loaded
            // runner, #1656.)
            const restart = await restored;
            m.remove(); el.remove();
            await new Promise(r => setTimeout(r, 300)); // (a window for a late second call on the lost context)
            return {lost, restart, all: window.loseCalls.all - before.all, whileLost: window.loseCalls.whileLost - before.whileLost};
        });
        check('[main] after a lost WebGL context the map does not call loseContext() on the lost context, and remove() loses the new one', calls.lost && calls.restart && calls.whileLost === 0 && calls.all === 2, JSON.stringify(calls));
        await page.close();
    }
    // The gestures are a chunk that the map fetches with its style (#3970). Input that arrives before the chunk is kept and
    // given to it in order, and a handler that the page turns off before the chunk arrives is off for that input. (A fresh
    // page for each run: the browser keeps a module that it has loaded.)
    for (const mode of renderers) {
        const run = async (held, off) => {
            const page = await browser.newPage({viewport: {width: 900, height: 600}});
            let release, asked = 0;
            const gate = new Promise(r => { release = r; });
            if (held) await page.route(/map-jr-gl-input-/, async route => { asked++; await gate; await route.continue(); });
            try {
                await page.goto(origin + '/bench');
                await page.evaluate(async ([mode, off]) => {
                    const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'host', style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                    const m = window.m = new mod.Map({container: el, style, center: [-74.0065, 40.7085], zoom: 14.3, renderer: mode, attributionControl: false});
                    if (off) { m.dragPan.disable(); m.keyboard.disable(); }
                    await new Promise((resolve, reject) => { m.once('load', resolve); setTimeout(() => reject(new Error('the map did not load in 20 s')), 20000); });
                }, [mode, off]);
                await page.mouse.move(450, 300); await page.mouse.down(); await page.mouse.move(600, 400, {steps: 8}); await page.waitForTimeout(300); await page.mouse.up();
                await page.waitForTimeout(500);
                await page.mouse.wheel(0, -300); await page.waitForTimeout(800);
                await page.focus('#host canvas'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
                const before = await page.evaluate(() => ({center: window.m.getCenter().toArray(), zoom: window.m.getZoom()}));
                release();
                // (Until the map has stopped and its center stays the same for 300 ms.)
                const view = await page.evaluate(async () => {
                    const m = window.m, view = () => ({center: m.getCenter().toArray(), zoom: m.getZoom()});
                    for (let i = 0, last = ''; i < 150; i++) { const now = JSON.stringify(view()); if (!m.isMoving() && now === last) break; last = now; await new Promise(r => setTimeout(r, 300)); }
                    return {...view(), dragPan: m.dragPan.isEnabled()};
                });
                return {asked, before, ...view};
            } finally { await page.close(); }
        };
        try {
            const start = {center: [-74.0065, 40.7085], zoom: 14.3}, plain = await run(false, false), held = await run(true, false), off = await run(true, true);
            const same = (a, b) => Math.abs(a.zoom - b.zoom) < 1e-6 && Math.abs(a.center[0] - b.center[0]) < 1e-7 && Math.abs(a.center[1] - b.center[1]) < 1e-7;
            check(`[${mode}] compat: a drag, a wheel and a key before the chunk of the gestures arrives move the map, after it arrives, to where they move it without the wait`,
                held.asked === 1 && same(held.before, start) && !same(plain, start) && same(held, plain), JSON.stringify({plain, held}));
            // (Only the wheel zooms, around the pointer: the center that it gives is the same as without the drag and the key.)
            const wheelOnly = await (async () => {
                const page = await browser.newPage({viewport: {width: 900, height: 600}});
                try {
                    await page.goto(origin + '/bench');
                    await page.evaluate(async mode => {
                        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), style = await (await fetch('/style.json')).json();
                        const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'host', style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
                        const m = window.m = new mod.Map({container: el, style, center: [-74.0065, 40.7085], zoom: 14.3, renderer: mode, attributionControl: false});
                        await new Promise(r => m.once('load', r));
                    }, mode);
                    await page.mouse.move(600, 400); await page.mouse.wheel(0, -300);
                    return await page.evaluate(async () => {
                        const m = window.m, view = () => ({center: m.getCenter().toArray(), zoom: m.getZoom()});
                        for (let i = 0, last = ''; i < 150; i++) { const now = JSON.stringify(view()); if (!m.isMoving() && now === last) break; last = now; await new Promise(r => setTimeout(r, 300)); }
                        return view();
                    });
                } finally { await page.close(); }
            })();
            check(`[${mode}] compat: dragPan.disable() and keyboard.disable() before the chunk of the gestures arrives stop the drag and the key that come before it, and the wheel still zooms`,
                off.asked === 1 && !off.dragPan && same(off, wheelOnly) && !same(off, start), JSON.stringify({off, wheelOnly}));
        } catch (e) { check(`[${mode}] compat: the test of input before the chunk of the gestures was completed`, false, String(e.message).split('\n')[0]); }
    }
}
