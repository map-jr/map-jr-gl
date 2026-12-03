// After the renderers, on pages of their own: pixelRatio, unsupported layer types, a null source, loseContext()
// twice. test/interact.mjs runs these checks once, after the areas of each renderer (see docs/development.md).
import {browser, origin, check} from './setup.mjs';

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
}
