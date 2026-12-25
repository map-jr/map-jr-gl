// After the renderers, on pages of their own: a restart after a lost context, refreshExpiredTiles, the
// server-rendered SVG. test/interact.mjs runs these checks once, after the areas of each renderer (see
// docs/development.md).
import {browser, origin, out, check, renderers} from './setup.mjs';

export default async function pagesRestart() {
    // A lost WebGL context when the style came from a URL in another folder. The relative URLs of the style still belong
    // to that folder after the restart, and a source that is loaded says so before the tiles of the other sources are there.
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        const style = (await (await fetch(origin + '/style.json')).text()).replaceAll(origin + '/tiles/', 'rel/');
        const paths = [];
        let wait = 0;
        // (Patterns for the path only: the address of the page names the style as well.)
        await page.route(u => u.pathname === '/elsewhere/style.json', r => r.fulfill({contentType: 'application/json', body: style}));
        await page.route(u => /^\/(elsewhere\/)?rel\//.test(u.pathname), async r => {
            const u = new URL(r.request().url());
            paths.push(u.pathname);
            if (!u.pathname.startsWith('/elsewhere/')) return r.fulfill({status: 404, body: ''}).catch(() => {});
            // (The page can close while a slow tile waits here; the request is then gone, and that is not a fault.)
            try {
                const response = await r.fetch({url: origin + u.pathname.replace('/elsewhere/rel/', '/tiles/')});
                await new Promise(res => setTimeout(res, wait)); // after the restart the tiles are slow, so that the map is not idle at once
                await r.fulfill({response});
            } catch {}
        });
        await page.goto(origin + '/?renderer=main&nomarkers&style=/elsewhere/style.json');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const before = paths.length;
        wait = 500;
        const lost = await page.evaluate(async () => {
            const m = window.map;
            m.addSource('here', {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: m.getCenter().toArray()}}});
            m.addLayer({id: 'here', type: 'circle', source: 'here'});
            await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
            let restored = false, atRestored, early = false, idle = false;
            m.on('webglcontextrestored', () => { restored = true; atRestored = m.isSourceLoaded('omt'); m.once('idle', () => idle = true); });
            m.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            for (let i = 0; i < 600 && !idle; i++) { await new Promise(r => setTimeout(r, 25)); early ||= restored && !m.areTilesLoaded() && !m.isSourceLoaded('omt') && m.isSourceLoaded('here'); }
            return {restored, idle, atRestored, early, loaded: m.isSourceLoaded('omt')};
        });
        const after = paths.slice(before), wrong = after.filter(p => !p.startsWith('/elsewhere/'));
        check('[main] a lost WebGL context: the tiles of a style from another folder are still requested from that folder', lost.restored && lost.idle && after.length > 0 && !wrong.length, `${after.length} requests, wrong: ${wrong.slice(0, 2).join(' ') || 'none'}`);
        check('[main] a lost WebGL context: no source is loaded at the restart, and a GeoJSON source is loaded before the tiles of the others', lost.atRestored === false && lost.early && lost.loaded, JSON.stringify(lost));
        await page.close();
    }

    // A style from another origin (#5094). A relative URL that the application gives to the compat entry belongs to the page,
    // and one of the style to the style, also after `setStyle` with `transformStyle` and after a lost context.
    {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        const asked = [], other = origin.replace('localhost', '127.0.0.1');
        await page.route(u => u.pathname.startsWith('/p5094/'), r => {
            const u = new URL(r.request().url()), style = u.pathname.endsWith('style.json');
            if (!style) asked.push(`${u.origin === origin ? 'page' : 'style'}:${u.pathname.slice(7)}`);
            return r.fulfill({headers: {'access-control-allow-origin': '*'}, json: style ? {version: 8, sources: {own: {type: 'geojson', data: 'own'}}, layers: [{id: 'own', type: 'circle', source: 'own'}]} : {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}).catch(() => {});
        });
        await page.goto(`${origin}/bench`);
        const result = await page.evaluate(async other => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const circle = id => ({id, type: 'circle', source: id}), url = n => `/p5094/${n}`, style = `${other}/p5094/style.json`;
            const map = new Map({renderer: 'main', attributionControl: false, style,
                container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}))});
            const idle = () => new Promise(r => { map.once('idle', r); setTimeout(r, 15000); });
            const found = async () => [...new Set((await map.queryRenderedFeatures([150, 100])).map(f => f.source))].sort().join();
            await idle();
            map.addSource('add', {type: 'geojson', data: url('add')});
            map.addSource('set', {type: 'geojson', data: {type: 'FeatureCollection', features: []}});
            map.addLayer(circle('add'));
            map.addLayer(circle('set'));
            map.addLayer({id: 'inline', type: 'circle', source: {type: 'geojson', data: url('inline')}});
            map.getSource('set').setData(url('set'));
            await idle();
            const added = await found(), given = map.getStyle().sources.add.data;
            const loaded = new Promise(r => map.once('style.load', r));
            map.setStyle(`${style}?next`, {transformStyle: (before, next) => ({...next, sources: {...next.sources, add: before.sources.add, transform: {type: 'geojson', data: url('transform')}}, layers: [...next.layers, circle('add'), circle('transform')]})});
            await loaded;
            await idle();
            const switched = await found();
            const restored = new Promise(r => map.once('webglcontextrestored', r));
            map.getCanvas().getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
            await restored;
            await idle();
            const out = {added, given, switched, restarted: await found()};
            map.remove();
            return out;
        }, other);
        const got = [...new Set(asked)].sort().join(), want = 'page:add,page:inline,page:set,page:transform,style:own';
        check('[main] a relative URL of the application belongs to the page when the style comes from another origin, also after a new style and a lost context (#5094)',
            result.added === 'add,inline,own,set' && result.switched === 'add,own,transform' && result.restarted === result.switched && result.given === '/p5094/add' && got === want, JSON.stringify({result, asked}));
        await page.close();
    }

    // The same for sprites (#5166): the page's URL of `setSprite` and `addSprite` belongs to the page, and the sprite of the
    // style to the style, also when `addSprite`, `removeSprite` or a list from `getSprite` sets it again.
    {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        const asked = [], other = origin.replace('localhost', '127.0.0.1');
        await page.route(u => u.pathname.startsWith('/p5166/'), r => {
            const u = new URL(r.request().url()), headers = {'access-control-allow-origin': '*'}, name = u.pathname.slice(7).replace(/(@2x)?\.\w+$/, '');
            if (name === 'style') return r.fulfill({headers, json: {version: 8, sprite: 'own', sources: {}, layers: []}}).catch(() => {});
            asked.push(`${u.origin === origin ? 'page' : 'style'}:${name}`);
            return r.fulfill(u.pathname.endsWith('.json') ? {headers, json: {[name]: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}}}
                : {headers, contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')}).catch(() => {});
        });
        await page.goto(`${origin}/bench`);
        const images = await page.evaluate(async other => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const map = new Map({renderer: 'main', attributionControl: false, style: `${other}/p5166/style.json`,
                container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}))});
            const out = [], has = async (...names) => {
                const want = names.sort().join(), now = () => map.listImages().sort().join();
                for (let i = 0; i < 300 && now() !== want; i++) await new Promise(r => setTimeout(r, 50));
                out.push(now());
            };
            await has('own');
            map.addSprite('a', '/p5166/add');
            await has('own', 'a:add');
            map.removeSprite('a');
            await has('own');
            map.setSprite([...map.getSprite(), {id: 'l', url: '/p5166/list'}]);
            await has('own', 'l:list');
            map.setSprite('/p5166/set');
            await has('set', 'l:list');
            // (#5248: a URL that `transformStyle` adds is the application's, and one of the new style is the style's.)
            map.setStyle(`${other}/p5166/style.json`, {transformStyle: (previous, style) => ({...style, sprite: [{id: 'default', url: style.sprite}, {id: 't', url: '/p5166/transform'}]})});
            await has('own', 't:transform');
            map.setStyle(`${other}/p5166/style.json`, {diff: false, transformStyle: (previous, style) => ({...style, sprite: '/p5166/whole'})});
            await has('whole');
            map.remove();
            return out;
        }, other);
        const got = [...new Set(asked)].sort().join();
        check('[main] a relative URL of setSprite, addSprite and transformStyle belongs to the page, and the sprite of the style to the style, when the style comes from another origin (#5166, #5248)',
            images.join(' ') === 'own a:add,own own l:list,own l:list,set own,t:transform whole' && got === 'page:add,page:list,page:set,page:transform,page:whole,style:own', JSON.stringify({images, asked}));
        await page.close();
    }

    // #5249: addSprite and removeSprite request only the sheets that the map does not have, as in MapLibre GL JS. A sheet
    // that failed is asked for again with the next change.
    for (const renderer of renderers) {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        const asked = [];
        await page.route(u => u.pathname.startsWith('/p5249/'), r => {
            const file = new URL(r.request().url()).pathname.slice(7), name = file.replace(/(@2x)?\.\w+$/, '');
            asked.push(file);
            if (name === 'bad') return r.fulfill({status: 404}).catch(() => {});
            return r.fulfill(file.endsWith('.json') ? {json: {[name]: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}}}
                : {contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')}).catch(() => {});
        });
        await page.goto(`${origin}/bench`);
        const steps = await page.evaluate(async renderer => {
            const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
            const map = new Map({renderer, attributionControl: false, style: {version: 8, sprite: `${location.origin}/p5249/own`, sources: {}, layers: []},
                container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}))});
            map.on('error', () => {});
            const out = [], has = async (...names) => {
                const want = names.sort().join(), now = () => map.listImages().sort().join();
                for (let i = 0; i < 300 && now() !== want; i++) await new Promise(r => setTimeout(r, 50));
                out.push(now());
            };
            await has('own');
            map.addSprite('a', '/p5249/a');
            await has('own', 'a:a');
            // (Two calls at once: the first sheet is still on its way for the second.)
            map.addSprite('b', '/p5249/b');
            map.addSprite('c', '/p5249/c');
            await has('own', 'a:a', 'b:b', 'c:c');
            map.removeSprite('a');
            await has('own', 'b:b', 'c:c');
            map.addSprite('x', '/p5249/bad');
            await new Promise(r => setTimeout(r, 500));
            map.addSprite('a', '/p5249/a');
            await has('own', 'a:a', 'b:b', 'c:c');
            await new Promise(r => setTimeout(r, 500));
            map.remove();
            return out;
        }, renderer);
        const got = ['own', 'a', 'b', 'c', 'bad'].map(name => asked.filter(f => f.replace(/(@2x)?\.\w+$/, '') === name).length);
        // (`a` is requested again after removeSprite has removed it, and `bad` after each change since it failed.)
        check(`[${renderer}] addSprite and removeSprite do not request the sprites that stay again (#5249)`,
            steps.join(' ') === 'own a:a,own a:a,b:b,c:c,own b:b,c:c,own a:a,b:b,c:c,own' && got.join() === '2,4,2,2,4', JSON.stringify({steps, asked, got}));
        await page.close();
    }

    // #5468: setSprite keeps the images of the sprites that it does not name, and getSprite and getStyle give the new value only, as in
    // MapLibre GL JS.
    {
        const page = await browser.newPage({viewport: {width: 600, height: 400}});
        await page.route(u => u.pathname.startsWith('/p5468/'), r => {
            const file = new URL(r.request().url()).pathname.slice(7), name = file.replace(/(@2x)?\.\w+$/, '');
            return r.fulfill(file.endsWith('.json') ? {json: {[name]: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}}}
                : {contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')}).catch(() => {});
        });
        await page.goto(`${origin}/bench`);
        const run = renderer => page.evaluate(async renderer => {
            const ml = renderer === 'ml', mod = await import(ml ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js'), base = `${location.origin}/p5468/`;
            if (ml) mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            const map = new mod.Map({...ml ? {} : {renderer}, attributionControl: false, style: {version: 8, sprite: base + 'own', sources: {}, layers: []},
                container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px'}))});
            await new Promise(r => map.once('load', r));
            const out = [], step = async (act, ...names) => {
                act();
                const want = names.sort().join(), now = () => map.listImages().sort().join();
                for (let i = 0; i < 100 && now() !== want; i++) await new Promise(r => setTimeout(r, 50));
                out.push([now(), map.getSprite().map(s => s.id + '=' + s.url.replace(base, '')).join('+'), JSON.stringify(map.getStyle().sprite ?? null).replaceAll(base, '')].join(' '));
            };
            await step(() => map.addSprite('a', base + 'a'), 'own', 'a:a');
            await step(() => map.setSprite(base + 'new'), 'new', 'a:a');
            await step(() => map.addSprite('b', base + 'b'), 'new', 'a:a', 'b:b');
            await step(() => map.removeSprite('b'), 'new', 'a:a');
            await step(() => map.setSprite([{id: 'c', url: base + 'c'}]), 'new', 'a:a', 'c:c');
            await step(() => map.setSprite(null));
            map.remove();
            return out;
        }, renderer);
        const [ml, ...ours] = await Promise.all(['ml', 'main', 'worker'].map(run));
        check('[main] maplibre-compat: setSprite keeps the images of the sprites that addSprite added, as in MapLibre GL JS (#5468)',
            ml[1] === 'a:a,new default=new "new"' && ours.every(o => o.join('|') === ml.join('|')), JSON.stringify({maplibre: ml, ours}));
        await page.close();
    }

    // `refreshExpiredTiles: false` of the compat entry keeps a tile when it expires, as in MapLibre GL JS 6.17, and warns
    // nothing (#687). The other map on the same page has the default and requests its tile with `max-age=1` again.
    if (renderers.includes('main')) {
        const page = await browser.newPage({viewport: {width: 900, height: 400}});
        const seen = {off: 0, on: 0}, warnings = [], png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
        page.on('console', m => { if (m.type() === 'warning' && /refreshExpiredTiles/.test(m.text())) warnings.push(m.text()); });
        await page.route(/\/exp687(off|on)\//, route => { seen[/off/.test(route.request().url()) ? 'off' : 'on']++; return route.fulfill({status: 200, contentType: 'image/png', body: png, headers: {'access-control-allow-origin': '*', 'cache-control': 'max-age=1'}}).catch(() => {}); });
        await page.goto(`${origin}/bench`);
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const make = (left, name, refresh) => new mod.Map({renderer: 'main', attributionControl: false, refreshExpiredTiles: refresh, center: [0, 0], zoom: 0,
                container: document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:${left}px;top:0;width:256px;height:256px;z-index:99`})),
                style: {version: 8, sources: {r: {type: 'raster', tiles: [`${location.origin}/exp687${name}/{z}/{x}/{y}.png`], tileSize: 256, maxzoom: 0}}, layers: [{id: 'r', type: 'raster', source: 'r'}]}});
            window.exp687 = [make(0, 'off', false), make(300, 'on', undefined)];
        });
        await page.waitForTimeout(5000);
        await page.evaluate(() => window.exp687.forEach(m => m.remove()));
        check('[main] refreshExpiredTiles: false keeps an expired tile without a warning, and the other map on the page requests its tile again (#687)',
            seen.off === 1 && seen.on >= 3 && !warnings.length, JSON.stringify({seen, warnings}));
        await page.close();
    }

    // Hydration: server markup is visible before the client runs, then replaced once the canvas shows the same view.
    const page = await browser.newPage({viewport: {width: 1000, height: 700}});
    await page.route('**/dist/map-jr-gl-maplibre-compat.js', async r => { await new Promise(res => setTimeout(res, 800)); r.continue(); });
    await page.goto(`${origin}/ssr`, {waitUntil: 'domcontentloaded'});
    check('[ssr] server SVG is in the initial HTML', await page.evaluate(() => !!document.querySelector('#map > svg[data-map-jr-ssr]')));
    await page.screenshot({path: `${out}/ssr-before.png`});
    await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
    await page.waitForTimeout(300);
    check('[ssr] SVG removed after the client takes over', await page.evaluate(() => !document.querySelector('[data-map-jr-ssr]') && !!document.querySelector('#map > canvas')));
    await page.screenshot({path: `${out}/ssr-after.png`});
    const preloads = await page.evaluate(() => document.querySelectorAll('link[rel=preload]').length);
    check('[ssr] tile preload links emitted', preloads > 0, `${preloads} links`);
}
