// The checks of transformRequest, addProtocol, loadImage, glyphs and fonts, the development warnings for members of
// MapLibre GL JS, aborted requests, a detached container. test/interact.mjs runs them in each renderer, on the page(
// )of the demo (see docs/development.md).
import {browser, origin, check} from './setup.mjs';
import {readFileSync} from 'node:fs';

export default async function requests({page, mode}) {
    // transformRequest and addProtocol: the functions are on the page, and the requests are made in workers.
    const requests = await page.evaluate(async () => {
        const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), c = m.getCenter(), kinds = new Set();
        m.setTransformRequest((url, kind) => { kinds.add(kind); return {url: url + (url.includes('?') ? '&' : '?') + 'seen=1'}; });
        mod.addProtocol('made', async request => ({data: {type: 'Feature', id: 3, properties: {from: request.url}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}}));
        m.addSource('made', {type: 'geojson', data: 'made://point'});
        m.addLayer({id: 'made', type: 'circle', source: 'made', paint: {'circle-radius': 6}});
        m.jumpTo({center: [c.lng + 0.3, c.lat + 0.2]}); // a place with tiles that are not loaded, so that tile requests go through the transform
        let found = [];
        for (let i = 0; i < 50 && !kinds.has('Tile'); i++) await new Promise(r => setTimeout(r, 100));
        // Each tile of the new place must arrive. (The tile workers ask the page about each request. With more than one
        // worker, an answer went back with the wrong number, and some tiles never finished.)
        let arrived = false;
        for (let i = 0; i < 100 && !arrived; i++) { await new Promise(r => setTimeout(r, 100)); arrived = m.areTilesLoaded(); }
        m.jumpTo({center: c});
        for (let i = 0; i < 50 && !found.length; i++) { await new Promise(r => setTimeout(r, 100)); found = await m.queryRenderedFeatures({layers: ['made']}); }
        const tiles = performance.getEntriesByType('resource').filter(e => e.name.includes('seen=1')).length;
        m.removeLayer('made'); m.removeSource('made'); m.setTransformRequest(null); mod.removeProtocol('made');
        return {from: found[0]?.properties.from, kinds: [...kinds].sort(), tiles, arrived};
    });
    check(`[${mode}] transformRequest changes tile requests made in workers (each tile arrives), and addProtocol supplies data for a URL`,
        requests.from === 'made://point?seen=1' && requests.kinds.includes('Tile') && requests.kinds.includes('Source') && requests.arrived, JSON.stringify(requests));
    // `@watergis/maplibre-gl-export` reads `map._requestManager._transformRequestFn` and gives it to the map that it draws (#1830).
    const manager = await page.evaluate(() => {
        const m = window.map, fn = () => ({url: 'x'});
        m.setTransformRequest(fn);
        const set = m._requestManager?._transformRequestFn === fn, got = m.getTransformRequest() === fn;
        m.setTransformRequest(null);
        return {set, got, cleared: m._requestManager?._transformRequestFn === null, gotNull: m.getTransformRequest() === null};
    });
    check(`[${mode}] maplibre-compat: _requestManager._transformRequestFn and getTransformRequest() are the function of setTransformRequest, and null after it is removed (#1830, #2762)`, manager.set && manager.cleared && manager.got && manager.gotNull, JSON.stringify(manager));
    // A protocol named "pmtiles" (the pmtiles library's) is not used, because the library reads pmtiles:// itself: the
    // development build warns once (#250), and the production build does not warn (#2133).
    const pmWarns = await page.evaluate(async () => {
        const out = {};
        for (const file of ['map-jr-gl-maplibre-compat.dev.js', 'map-jr-gl-maplibre-compat.js']) {
            const mod = await import('/dist/' + file), warns = [], warn = console.warn;
            console.warn = (...a) => { warns.push(String(a[0])); };
            try { mod.addProtocol('pmtiles', async () => ({data: new ArrayBuffer(0)})); mod.addProtocol('pmtiles', async () => ({data: new ArrayBuffer(0)})); mod.addProtocol('other', async () => ({data: ''})); }
            finally { console.warn = warn; mod.removeProtocol('pmtiles'); mod.removeProtocol('other'); }
            out[file] = warns.filter(w => w.includes('addProtocol'));
        }
        return out;
    });
    const pmDev = pmWarns['map-jr-gl-maplibre-compat.dev.js'];
    check(`[${mode}] addProtocol('pmtiles') warns once in the development build that the library reads pmtiles:// itself, and not in the production build`,
        pmDev.length === 1 && pmDev[0].startsWith('[map-jr-gl]') && pmDev[0].includes('pmtiles://') && pmWarns['map-jr-gl-maplibre-compat.js'].length === 0, JSON.stringify(pmWarns));
    // #603: a protocol gets the request of a raster or raster-dem tile with the type `image` and an `accept` header, as in
    // MapLibre GL JS, and it can answer with an ImageBitmap, an HTMLImageElement or the bytes of an image file.
    const drawn = await page.evaluate(async () => {
        const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = {}, kept = [], urls = [];
        const colours = {bitmap: '#ff0000', element: '#00ff00', bytes: '#0000ff', dem: '#018000'};
        mod.addProtocol('drawn', async request => {
            const how = request.url.split('/')[2], c = Object.assign(document.createElement('canvas'), {width: 64, height: 64}), g = c.getContext('2d');
            if (how === 'https:') { urls.push(request.url); return {data: {type: 'FeatureCollection', features: []}}; }
            asked[how] = request.type + ' ' + request.headers?.accept;
            g.fillStyle = colours[how]; g.fillRect(0, 0, 64, 64);
            if (how === 'element') { const img = new Image(); img.src = c.toDataURL(); await img.decode(); return {data: img}; }
            if (how === 'bytes') return {data: await (await new Promise(r => c.toBlob(r))).arrayBuffer()};
            const data = await createImageBitmap(c);
            kept.push(data); // (the protocol keeps its image, as a protocol with a cache does)
            return {data};
        });
        const middle = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); g.drawImage(bmp, 0, 0); return [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data].slice(0, 3).join(); };
        const seen = {};
        try {
            for (const how of ['bitmap', 'element', 'bytes']) {
                m.addSource('drawn', {type: 'raster', tiles: [`drawn://${how}/{z}/{x}/{y}`], tileSize: 256});
                m.addLayer({id: 'drawn', type: 'raster', source: 'drawn', paint: {'raster-fade-duration': 0}});
                for (let i = 0; i < 80 && !(asked[how] && m.areTilesLoaded()); i++) await new Promise(r => setTimeout(r, 100));
                await new Promise(r => { m.once('idle', r); m.triggerRepaint(); setTimeout(r, 5000); });
                seen[how] = await middle();
                m.removeLayer('drawn'); m.removeSource('drawn');
            }
            m.addSource('drawn', {type: 'raster-dem', tiles: ['drawn://dem/{z}/{x}/{y}'], tileSize: 256});
            m.addLayer({id: 'drawn', type: 'hillshade', source: 'drawn'});
            // Wait for the raster-dem tile by the events of the map, not a fixed count of polls (#2524).
            seen.demTimedOut = !await new Promise(r => {
                const done = ok => { clearInterval(poll); clearTimeout(limit); m.off('data', test); m.off('idle', test); r(ok); };
                const test = () => asked.dem && m.areTilesLoaded() && done(true);
                const poll = setInterval(test, 250), limit = setTimeout(() => done(false), 30000);
                m.on('data', test); m.on('idle', test); test();
            });
            seen.demLoaded = m.areTilesLoaded();
            m.removeLayer('drawn'); m.removeSource('drawn');
            // The compat entry fetches the data of a GeoJSON source for querySourceFeatures: the URL of a protocol that has
            // another URL inside reaches the protocol as it is written.
            m.addSource('drawn', {type: 'geojson', data: 'drawn://https://example.com/points.json'});
            m.querySourceFeatures('drawn');
            for (let i = 0; i < 30 && urls.length < 2; i++) await new Promise(r => setTimeout(r, 100));
            m.removeSource('drawn');
        } finally { mod.removeProtocol('drawn'); }
        return {asked, seen, urls, keptWhole: kept.length > 0 && kept.every(b => b.width === 64)};
    });
    check(`[${mode}] addProtocol: a raster and a raster-dem tile have the request type image, and an ImageBitmap, an HTMLImageElement and bytes are drawn; querySourceFeatures asks for the URL of a GeoJSON source as written (#603)`,
        Object.values(drawn.asked).length === 4 && Object.values(drawn.asked).every(a => a === 'image image/webp,*/*') && drawn.seen.bitmap === '255,0,0' && drawn.seen.element === '0,255,0' && drawn.seen.bytes === '0,0,255' && drawn.seen.demLoaded && drawn.keptWhole && drawn.urls.length === 2 && drawn.urls.every(u => u === 'drawn://https://example.com/points.json'), JSON.stringify(drawn));
    // loadImage goes through the map's request path: a URL of addProtocol is answered by the protocol, and transformRequest
    // sees the request (with the request type Image) and can rewrite its URL (#650).
    {
        const r = await page.evaluate(async () => {
            const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = [], kinds = [];
            // (A canvas of the page where the browser has no OffscreenCanvas, as WebKit on Windows; #2875.)
            const c = Object.assign(document.createElement('canvas'), {width: 3, height: 2}), g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 3, 2);
            const png = await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer();
            mod.addProtocol('pic650', async request => { asked.push(request.url); return {data: png.slice(0)}; });
            m.setTransformRequest((url, kind) => { if (url.startsWith('pic650:') || url.startsWith('https://example.com/')) kinds.push(kind); return url.startsWith('https://example.com/') ? {url: 'pic650://from-transform'} : undefined; });
            const size = i => `${i.data.width}x${i.data.height}`;
            try {
                const direct = await m.loadImage('pic650://direct').then(size, e => String(e));
                const rewritten = await m.loadImage('https://example.com/icon.png').then(size, e => String(e));
                return {direct, rewritten, asked, kinds};
            } finally { m.setTransformRequest(null); mod.removeProtocol('pic650'); }
        });
        check(`[${mode}] loadImage uses addProtocol and transformRequest (#650)`,
            r.direct === '3x2' && r.rewritten === '3x2' && r.asked.join() === 'pic650://direct,pic650://from-transform' && r.kinds.join() === 'Image,Image', JSON.stringify(r));
    }
    // #651: an image of loadImage, of addImage by URL and of an image source, and a sprite image, reach a protocol with the
    // type `image` and the `accept` header, as in MapLibre GL JS, and an ImageBitmap that the protocol returns is drawn.
    {
        const r = await page.evaluate(async () => {
            const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = {}, errors = [];
            const fills = {add: '#ff0000', sheet: '#00ff00', pic: '#0000ff', load: '#ffffff'};
            mod.addProtocol('pic651', async request => {
                const what = request.url.slice(9).split(/[@.]/)[0];
                asked[request.url.slice(9).replace('@2x', '')] = request.type + ' ' + request.headers?.accept;
                if (request.url.endsWith('.json')) return {data: {s651: {x: 0, y: 0, width: 64, height: 64, pixelRatio: 1}}};
                const c = Object.assign(document.createElement('canvas'), {width: what === 'load' ? 3 : 64, height: what === 'load' ? 2 : 64}), g = c.getContext('2d');
                g.fillStyle = fills[what]; g.fillRect(0, 0, c.width, c.height);
                return {data: await createImageBitmap(c)};
            });
            const middle = async () => { const bmp = await createImageBitmap(await m.toBlob()), g = (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(bmp.width, bmp.height) : Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height})).getContext('2d'); g.drawImage(bmp, 0, 0); return [...g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data].slice(0, 3).join(); };
            const settle = async done => { for (let i = 0; i < 80 && !done(); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => { m.once('idle', r); m.triggerRepaint(); setTimeout(r, 5000); }); };
            const onError = e => errors.push(String(e.error?.message ?? e.error));
            const c = m.getCenter(), b = m.getBounds(), seen = {}, sprite = m.getStyle().sprite;
            m.on('error', onError);
            try {
                seen.load = await m.loadImage('pic651://load').then(i => `${i.data.width}x${i.data.height}`, e => String(e));
                m.addSource('p651', {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}});
                m.addImage('a651', 'pic651://add');
                m.addLayer({id: 'p651', type: 'symbol', source: 'p651', layout: {'icon-image': 'a651', 'icon-allow-overlap': true, 'icon-ignore-placement': true}});
                await settle(() => asked.add && m.hasImage('a651'));
                seen.add = await middle();
                m.setSprite('pic651://sheet');
                m.setLayoutProperty('p651', 'icon-image', 's651');
                await settle(() => asked['sheet.png']);
                seen.sheet = await middle();
                m.removeLayer('p651'); m.removeSource('p651');
                m.addSource('i651', {type: 'image', url: 'pic651://pic', coordinates: [[b.getWest(), b.getNorth()], [b.getEast(), b.getNorth()], [b.getEast(), b.getSouth()], [b.getWest(), b.getSouth()]]});
                m.addLayer({id: 'i651', type: 'raster', source: 'i651', paint: {'raster-fade-duration': 0}});
                await settle(() => asked.pic && m.areTilesLoaded());
                seen.pic = await middle();
                m.removeLayer('i651'); m.removeSource('i651');
            } finally { m.off('error', onError); m.removeImage('a651'); m.setSprite(sprite ?? null); mod.removeProtocol('pic651'); }
            return {asked, seen, errors};
        });
        const image = 'image image/webp,*/*';
        check(`[${mode}] addProtocol: loadImage, addImage by URL, an image source and a sprite image have the request type image, and an ImageBitmap of the protocol is used (#651)`,
            r.asked.load === image && r.asked.add === image && r.asked['sheet.png'] === image && r.asked.pic === image && r.asked['sheet.json']?.startsWith('json')
            && r.seen.load === '3x2' && r.seen.add === '255,0,0' && r.seen.sheet === '0,255,0' && r.seen.pic === '0,0,255' && !r.errors.length, JSON.stringify(r));
    }
    // #4068: an image source whose PNG header says 20000 x 20000 pixels fails alone with a message that names it, before it
    // is decoded, and the map stays idle.
    {
        const r = await page.evaluate(async () => {
            const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), errors = [];
            const head = new Uint8Array(33), v = new DataView(head.buffer);
            head.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
            v.setUint32(16, 20000); v.setUint32(20, 20000);
            mod.addProtocol('big4068', async () => ({data: head.buffer.slice(0)}));
            const onError = e => errors.push(String(e.error?.message ?? e.error));
            m.on('error', onError);
            const b = m.getBounds();
            try {
                m.addSource('i4068', {type: 'image', url: 'big4068://pic', coordinates: [[b.getWest(), b.getNorth()], [b.getEast(), b.getNorth()], [b.getEast(), b.getSouth()], [b.getWest(), b.getSouth()]]});
                m.addLayer({id: 'i4068', type: 'raster', source: 'i4068'});
                for (let i = 0; i < 80 && !errors.length; i++) await new Promise(r => setTimeout(r, 100));
                const idle = await new Promise(r => { m.once('idle', () => r(true)); m.triggerRepaint(); setTimeout(() => r(false), 10000); });
                m.removeLayer('i4068'); m.removeSource('i4068');
                return {errors, idle};
            } finally { m.off('error', onError); mod.removeProtocol('big4068'); }
        });
        check(`[${mode}] an image source of 20000 x 20000 pixels fails alone with a message that names it, and the map goes idle (#4068)`,
            r.errors.length === 1 && r.errors[0].includes('big4068://pic') && /20000 x 20000/.test(r.errors[0]) && r.idle, JSON.stringify(r));
    }
    // #1675: a range of glyphs and a font file of font-faces reach a protocol with the type `arrayBuffer`, as in MapLibre GL JS.
    {
        // The font file is a valid font, because Firefox reports a font that it rejects as a page error (#2260).
        const {squareFont} = await import('../fixtures/square-font.mjs');
        const r = await page.evaluate(async fontBytes => {
            const m = window.map, mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = {};
            mod.addProtocol('gly1675', async request => {
                const isFont = request.url.endsWith('.woff2');
                asked[isFont ? 'font' : 'glyphs'] ??= request.type;
                return {data: isFont ? new Uint8Array(fontBytes).buffer : new ArrayBuffer(0)};
            });
            const glyphs = m.getStyle().glyphs, faces = m.getFontFaces(), c = m.getCenter(), quiet = () => {};
            m.on('error', quiet);
            try {
                m.setGlyphs('gly1675://{fontstack}/{range}.pbf');
                m.setFontFaces({F1675: 'gly1675://f.woff2'});
                m.addSource('g1675', {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [c.lng, c.lat]}}});
                m.addLayer({id: 'g1675', type: 'symbol', source: 'g1675', layout: {'text-field': 'Ab', 'text-font': ['F1675', 'Noto Sans Regular']}});
                for (let i = 0; i < 80 && !(asked.font && asked.glyphs); i++) await new Promise(r => setTimeout(r, 100));
                m.removeLayer('g1675'); m.removeSource('g1675');
            } finally { m.setGlyphs(glyphs ?? null); m.setFontFaces(faces); m.off('error', quiet); mod.removeProtocol('gly1675'); }
            return asked;
        }, [...squareFont('F1675')]);
        check(`[${mode}] addProtocol: a range of glyphs and a font file have the request type arrayBuffer, as in MapLibre GL JS (#1675)`,
            r.glyphs === 'arrayBuffer' && r.font === 'arrayBuffer', JSON.stringify(r));
    }
    // #2951 (the owner's decision): a glyph file that fails fires no `error` in the compat entry, as in MapLibre GL JS. It
    // writes one warning for each file, which names the URL and the status, and the file is still requested again.
    if (mode === 'main') {
        const own = await browser.newPage({viewport: {width: 400, height: 300}});
        try {
            const asked = {}, warned = [];
            await own.route(/\/glyphs2951\//, route => { const u = new URL(route.request().url()).pathname; asked[u] = (asked[u] ?? 0) + 1; route.fulfill({status: 503, body: ''}); });
            own.on('console', m => { if (m.type() === 'warning' && m.text().includes('glyphs2951')) warned.push(m.text()); });
            await own.goto(`${origin}/style.json`);
            const errors = await own.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), errors = [];
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:60'}));
                const m = new mod.Map({container: el, center: [0, 0], zoom: 2, attributionControl: false, style: {version: 8, glyphs: '/glyphs2951/{fontstack}/{range}.pbf',
                    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'A\u0100', 'text-font': ['Test Sans']}}]}});
                m.on('error', e => errors.push(String(e.error?.message ?? e.error)));
                await new Promise(r => { m.once('idle', r); setTimeout(r, 20000); });
                // (The retries after 0.5 s, 1 s and 2 s have run after 4.5 s.)
                await new Promise(r => setTimeout(r, 4500));
                m.remove(); el.remove();
                return errors;
            });
            const files = Object.keys(asked);
            check('[compat] a glyph file that fails fires no error, warns once for each file with its URL and status, and is requested again (#2951)',
                !errors.length && files.length === 2 && files.every(f => asked[f] >= 3) && warned.length === 2
                && files.every(f => warned.filter(w => w.startsWith('[map-jr-gl]') && w.includes(f) && w.includes('503')).length === 1), JSON.stringify({errors, asked, warned}));
        } catch (e) { check('[compat] glyph file that fails: the test run was completed', false, String(e.message).split('\n')[0]); }
        await own.close();
    }
    // #1191: the option `fonts` and `addFonts` of the compat `Map` take an object of font faces by `text-font` name, as `fonts` of the main API.
    if (mode === 'main') {
        const asked = [];
        const {squareFont} = await import('../fixtures/square-font.mjs');
        await page.route(/\/fonts1191\//, route => { asked.push(new URL(route.request().url()).pathname); route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}); });
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}));
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}}, layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'Ab', 'text-font': ['F1191a Regular', 'F1191b Regular']}}]};
            const m = new mod.Map({container: el, style, center: [0, 0], zoom: 2, renderer: 'main', fonts: {'F1191a Regular': '/fonts1191/a.ttf'}});
            m.on('error', () => {});
            await new Promise(r => m.once('load', r));
            m.addFonts({'F1191b Regular': '/fonts1191/b.ttf'});
            await new Promise(r => setTimeout(r, 1500));
            m.remove(); el.remove();
            // (The faces stay in `document.fonts` after the map is removed: take them out, so that later checks do not see them.)
            for (const f of [...document.fonts]) if (f.family.includes('F1191')) document.fonts.delete(f);
        });
        await page.unroute(/\/fonts1191\//);
        check(`fonts: the option and addFonts of the compat Map take an object of font faces and fetch each file (#1191)`,
            asked.includes('/fonts1191/a.ttf') && asked.includes('/fonts1191/b.ttf'), JSON.stringify(asked));
    }
    // #2356: a relative URL of `fonts` and of `addFonts` is made absolute against the page, as the worker renderer cannot do it.
    if (mode === 'main') {
        const asked = [], errors = [];
        const {squareFont} = await import('../fixtures/square-font.mjs');
        await page.route(/\/fonts2356\//, route => { asked.push(new URL(route.request().url()).pathname); route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}); });
        await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:200px;z-index:99'}));
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}}, layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'Ab', 'text-font': ['F2356a Regular', 'F2356b Regular']}}]};
            const m = new mod.Map({container: el, style, center: [0, 0], zoom: 2, renderer: 'worker', fonts: {'F2356a Regular': 'fonts2356/a.ttf'}});
            m.on('error', e => window.errors2356 = [...(window.errors2356 ?? []), String(e.error?.message ?? e.message)]);
            await new Promise(r => m.once('load', r));
            m.addFonts({'F2356b Regular': 'fonts2356/b.ttf'});
            await new Promise(r => setTimeout(r, 1500));
            m.remove(); el.remove();
        });
        errors.push(...await page.evaluate(() => window.errors2356 ?? []));
        await page.unroute(/\/fonts2356\//);
        check(`fonts: a relative URL of the option and of addFonts of the compat Map is fetched on the worker renderer (#2356)`,
            asked.includes('/fonts2356/a.ttf') && asked.includes('/fonts2356/b.ttf') && !errors.length, JSON.stringify({asked, errors}));
    }
    // #3798: on the main renderer, the web fonts of one map do not change the labels of another map of the page, as on the
    // worker renderer, where each map has its own worker. The square font draws "HHHH" at text-size 20 about 88 pixels
    // wide, and a font of the device about 60: a query 38 pixels right of the point finds the label only in the square font.
    if (mode === 'main') {
        const {squareFont} = await import('../fixtures/square-font.mjs');
        await page.route(/\/fonts3798\//, route => route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}));
        const fonts3798 = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HHHH', 'text-size': 20, 'text-font': ['F3798 Regular']}}]};
            const make = fonts => new mod.Map({container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'})),
                style, center: [0, 0], zoom: 2, renderer: 'main', attributionControl: false, fadeDuration: 0, ...(fonts ? {fonts} : {})});
            const own = make({'F3798 Regular': '/fonts3798/square.ttf'});
            await new Promise(r => own.once('load', r));
            // (The label waits for the font: a query finds it in the square font once it is drawn with it.)
            const at = async m => { const c = m.project([0, 0]); return (await m.queryRenderedFeatures([c.x + 38, c.y], {layers: ['label']})).length; };
            for (let i = 0; i < 50 && !await at(own); i++) await new Promise(r => setTimeout(r, 100));
            // (CSS family names ignore case: a name of `fonts` in other case than the `text-font` name still draws the label.)
            const lower = make({'f3798 Regular': '/fonts3798/square.ttf'});
            await new Promise(r => lower.once('load', r));
            for (let i = 0; i < 50 && !await at(lower); i++) await new Promise(r => setTimeout(r, 100));
            const other = make(null);
            await new Promise(r => { other.once('idle', r); setTimeout(r, 8000); });
            const out = {own: await at(own), lower: await at(lower), other: await at(other)};
            for (const m of [own, lower, other]) { const el = m.getContainer(); m.remove(); el.remove(); }
            out.left = [...document.fonts].filter(f => f.family.includes('F3798')).length;
            return out;
        });
        await page.unroute(/\/fonts3798\//);
        check('fonts: on the main renderer, a web font of one map does not draw the labels of another map, and leaves the page when its map is removed (#3798)',
            fonts3798.own === 1 && fonts3798.lower === 1 && fonts3798.other === 0 && fonts3798.left === 0, JSON.stringify(fonts3798));
    }
    // #3907: a style that changes the `font-faces` of a family takes the old faces out and loads the new ones, and a style that
    // goes back loads the first ones again. The square font draws "HHHH" at text-size 20 about 88 pixels wide, a font of the
    // device about 60: a query 38 pixels right of the point finds the label only in the square font. Both renderers. (Firefox
    // keeps drawing a deleted face in a worker under its family name: `without` was 1 on the worker renderer there; #4183.)
    if (mode === 'main') {
        const {squareFont} = await import('../fixtures/square-font.mjs');
        await page.route(/\/fonts3907\//, route => route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}));
        const fonts3907 = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const style = faces => ({version: 8, 'font-faces': faces, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HHHH', 'text-size': 20, 'text-font': ['F3907 Regular']}}]});
            const square = {'F3907 Regular': '/fonts3907/square.ttf'};
            for (const renderer of ['main', 'worker']) {
                const m = new mod.Map({container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'})),
                    style: style(square), center: [0, 0], zoom: 2, renderer, attributionControl: false, fadeDuration: 0});
                const at = async () => { const c = m.project([0, 0]); return (await m.queryRenderedFeatures([c.x + 38, c.y], {layers: ['label']})).length; };
                // (Waits for `idle` and then for the same count in 5 reads in a row, 100 ms apart: 1 for the square font, 0 for the
                // font of the device. After setStyle the label is placed again, and a read can give 0 for a moment even while the
                // deleted face is still drawn; `idle` can come before that moment, so it alone is not enough; #4400.)
                const settle = async () => {
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
                    let last = await at(), same = 1;
                    for (let i = 0; i < 60 && same < 5; i++) { await new Promise(r => setTimeout(r, 100)); const n = await at(); same = n === last ? same + 1 : 1; last = n; }
                    return last;
                };
                await new Promise(r => m.once('load', r));
                const first = await settle();
                m.setStyle(style({}));
                const without = await settle(), kept = renderer === 'main' ? [...document.fonts].filter(f => f.family.includes('F3907')).length : 0;
                m.setStyle(style(square));
                const back = await settle();
                out[renderer] = {first, without, kept, back};
                const el = m.getContainer(); m.remove(); el.remove();
            }
            out.left = [...document.fonts].filter(f => f.family.includes('F3907')).length;
            return out;
        });
        await page.unroute(/\/fonts3907\//);
        const ok = r => r.first === 1 && r.without === 0 && r.kept === 0 && r.back === 1;
        check('fonts: a style with other font-faces takes the old faces out, and a style that goes back loads them again, on both renderers (#3907)',
            ok(fonts3907.main) && ok(fonts3907.worker) && fonts3907.left === 0, JSON.stringify(fonts3907));
    }
    // #4139: in a style with glyphs, a face of font-faces whose unicode-range covers a Latin letter draws it, and the glyph file of
    // that range is not requested, as in MapLibre GL JS. A face whose range does not cover it leaves it to the glyph file. The
    // square font draws "HHHH" at text-size 20 about 88 pixels wide, the glyph file of Open Sans Semibold about 64 (see #3907).
    if (mode === 'main') {
        const {squareFont} = await import('../fixtures/square-font.mjs');
        const pbf = readFileSync(new URL('../fixtures/glyphs/open-sans-semibold-0-255.pbf', import.meta.url)), asked = [];
        await page.route(/\/fonts4139\//, route => route.fulfill({status: 200, contentType: 'font/ttf', body: squareFont()}));
        await page.route(/\/glyphs4139\//, route => { asked.push(new URL(route.request().url()).pathname); route.fulfill({status: 200, contentType: 'application/x-protobuf', body: pbf}); });
        const fonts4139 = await page.evaluate(async () => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            const style = range => ({version: 8, glyphs: '/glyphs4139/{fontstack}/{range}.pbf', 'font-faces': {'Open Sans Semibold': [{url: '/fonts4139/square.ttf', 'unicode-range': [range]}]},
                sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
                layers: [{id: 'label', type: 'symbol', source: 'p', layout: {'text-field': 'HHHH', 'text-size': 20, 'text-font': ['Open Sans Semibold']}}]});
            for (const renderer of ['main', 'worker']) for (const range of ['U+0000-00FF', 'U+0400-04FF']) {
                const m = new mod.Map({container: document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:300px;height:200px'})),
                    style: style(range), center: [0, 0], zoom: 2, renderer, attributionControl: false, fadeDuration: 0});
                const at = async () => { const c = m.project([0, 0]); return (await m.queryRenderedFeatures([c.x + 38, c.y], {layers: ['label']})).length; };
                await new Promise(r => m.once('idle', r));
                // (Waits for the wanted result: 1 for the square font, 0 for the glyph file.)
                const want = range === 'U+0000-00FF' ? 1 : 0;
                for (let i = 0; i < 30 && await at() !== want; i++) await new Promise(r => setTimeout(r, 100));
                out[renderer + ' ' + range] = await at();
                const el = m.getContainer(); m.remove(); el.remove();
            }
            return out;
        });
        await page.unroute(/\/fonts4139\//); await page.unroute(/\/glyphs4139\//);
        // (Two maps of four have a face that does not cover "H": the file 0-255 is requested twice, once by each.)
        check('fonts: in a style with glyphs, a face of font-faces that covers a Latin letter draws it instead of the glyph file, on both renderers (#4139)',
            fonts4139['main U+0000-00FF'] === 1 && fonts4139['worker U+0000-00FF'] === 1 && fonts4139['main U+0400-04FF'] === 0 && fonts4139['worker U+0400-04FF'] === 0 && asked.length === 2,
            JSON.stringify({...fonts4139, asked}));
    }
    // map.painter (#205): the development build warns once per map with `strict: true`, and the value is undefined; the production build
    // does not warn, and neither does a map without `strict`, because react-map-gl reads every member of the map (#5454).
    const painter = await page.evaluate(async () => {
        const out = {}, warn = console.warn;
        for (const file of ['map-jr-gl-maplibre-compat.dev.js', 'map-jr-gl-maplibre-compat.js']) {
            const mod = await import('/dist/' + file), warns = [], maps = [];
            console.warn = (...a) => { warns.push(String(a[0])); };
            try {
                for (let i = 0; i < 2; i++) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:100px;height:100px'}));
                    maps.push(new mod.Map({container: el, attributionControl: false, strict: i > 0, style: {version: 8, sources: {}, layers: []}}));
                }
                out[file] = {values: maps.flatMap(m => [m.painter, m.painter]).map(v => v === undefined), warns: warns.filter(w => w.includes('painter'))};
            } finally { console.warn = warn; for (const m of maps) { const el = m.getContainer(); m.remove(); el.remove(); } }
        }
        return out;
    });
    const devP = painter['map-jr-gl-maplibre-compat.dev.js'], prodP = painter['map-jr-gl-maplibre-compat.js'];
    check(`[${mode}] map.painter is undefined; the development build warns once with strict: true and not without it, the production build does not warn (#5454)`,
        [...devP.values, ...prodP.values].every(Boolean) && devP.warns.length === 1 && devP.warns.every(w => w.startsWith('[map-jr-gl] E205 map.painter') && w.includes('supported()')) && prodP.warns.length === 0, JSON.stringify(painter));
    // A member of MapLibre GL JS that a class here does not have (#206): the development build warns once per name, and
    // a map that is used as usual, with controls, a marker and a popup, gives no such warning.
    const missing = await page.evaluate(async () => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.dev.js'), warns = [], warn = console.warn;
        console.warn = (...a) => { warns.push(String(a[0])); };
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
        let m;
        try {
            m = new mod.Map({container: el, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
            const attribution = new mod.AttributionControl(), scale = new mod.ScaleControl(), geo = new mod.GeolocateControl();
            m.addControl(new mod.NavigationControl()); m.addControl(scale); m.addControl(geo); m.addControl(attribution); m.addControl(new mod.FullscreenControl());
            const popup = new mod.Popup().setText('a'), marker = new mod.Marker().setLngLat([0, 0]).setPopup(popup).addTo(m);
            await new Promise(r => m.once('load', r));
            m.jumpTo({center: [1, 1], zoom: 2}); marker.togglePopup(); marker.togglePopup(); marker.setLngLat([1, 1]);
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "the development build warns once for each member of MapLibre GL JS"')), 30000); });
            // (Only the warnings about members, which name the entry: a browser with no WebGL2 adds a warning about the renderer.)
            const member = w => w.includes('in @map-jr/map-jr-gl/maplibre-compat'), usual = warns.filter(member);
            for (let i = 0; i < 2; i++) { void attribution.styleOwner; void scale.setUnit; void m.transform; void m.projectedCamera; void m.then; void m.$$typeof; void m.__v_skip; void m.toJSON; }
            return {usual, after: warns.filter(member)};
        } finally { console.warn = warn; m?.remove(); el.remove(); }
    });
    check(`[${mode}] the development build warns once for each member of MapLibre GL JS that a class here does not have, and not in usual use`,
        missing.usual.length === 0 && missing.after.length === 2 && missing.after.every(w => w.startsWith('[map-jr-gl] ')) &&
        ['AttributionControl.styleOwner', 'map.projectedCamera'].every(n => missing.after.some(w => w.includes(n))) && !missing.after.some(w => w.includes('map.transform')), JSON.stringify(missing));
    // The AbortController that a protocol gets is aborted when the request is no longer wanted: a newer setData, a newer
    // setData that drops the diffs of updateData, and the removal of the map (#92).
    const aborts = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), signals = {}, point = name => ({type: 'Feature', id: 1, properties: {name}, geometry: {type: 'Point', coordinates: [0, 0]}});
        // A protocol that answers only after 300 ms, and remembers the signal of each URL.
        mod.addProtocol('slow', (request, ac) => { signals[request.url] = ac.signal; return new Promise(r => setTimeout(() => r({data: {type: 'FeatureCollection', features: [point(request.url)]}}), 300)); });
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: []}});
        await new Promise(r => m.once('load', r));
        const source = m.getSource('g');
        try {
            // (2) setData with a URL of a protocol, then a newer setData.
            const old = source.setData('slow://a');
            await new Promise(r => setTimeout(r, 50));
            await source.setData('slow://b');
            await old;
            const name = (await source.getData()).features[0]?.properties.name;
            // (3) updateData while a URL loads (it shares the request, #5766), then a newer setData that drops its diff.
            source.setData('slow://d');
            const diff = source.updateData({add: [point('diff')]});
            await new Promise(r => setTimeout(r, 50));
            const diffSignal = signals['slow://d'];
            source.setData({type: 'FeatureCollection', features: [point('newer')]});
            await diff;
            // (1) A request that runs when the map is removed.
            source.setData('slow://c');
            await new Promise(r => setTimeout(r, 50));
            const removeSignal = signals['slow://c'];
            m.remove(); el.remove();
            return {setData: signals['slow://a']?.aborted ?? null, name, updateData: diffSignal?.aborted ?? null, remove: removeSignal?.aborted ?? null};
        } finally { mod.removeProtocol('slow'); }
    }, mode);
    check(`[${mode}] addProtocol: the controller is aborted by a newer setData, by a setData that drops the diffs of updateData, and by remove()`,
        aborts.setData === true && aborts.name === 'slow://b' && aborts.updateData === true && aborts.remove === true, JSON.stringify(aborts));
    // A newer setData() resolves an updateData() that waits for the request of the style, which this protocol holds back.
    const released = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        let answer;
        mod.addProtocol('held', () => new Promise(r => { answer = () => r({data: {type: 'FeatureCollection', features: []}}); }));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, style: {version: 8, sources: {g: {type: 'geojson', data: 'held://a'}}, layers: []}});
        try {
            while (!answer || !m.getSource('g')) await wait(10);
            const source = m.getSource('g'), diff = source.updateData({add: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]});
            await wait(50);
            source.setData({type: 'FeatureCollection', features: []});
            return await Promise.race([diff.then(() => 'resolved'), wait(10000).then(() => 'pending')]);
        } finally { answer?.(); m.remove(); el.remove(); mod.removeProtocol('held'); }
    }, mode);
    check(`[${mode}] maplibre-compat: a newer setData() resolves a waiting updateData() before the request of the style ends (#5766)`, released === 'resolved', released);
    // Data of a setData that waits behind an update in flight does not draw over newer data that a change of the style
    // carries: a source removed and added again, or setStyle (#856). D1 is large, so that it is still in flight when D2 waits.
    const waited = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
        const pts = (v, n) => ({type: 'FeatureCollection', features: Array.from({length: n}, (_, i) => ({type: 'Feature', properties: {v}, geometry: {type: 'Point', coordinates: [(i % 200 - 100) * 0.00005, ((i / 200 | 0) - 50) * 0.00005]}}))});
        const style = d => ({version: 8, sources: {s: {type: 'geojson', data: d}}, layers: [{id: 'c', type: 'circle', source: 's', paint: {'circle-radius': 2}}]});
        const task = () => new Promise(r => setTimeout(r, 0)), idle = m => new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
        for (const how of ['remove and add the source', 'setStyle']) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const m = new mod.Map({container: el, style: style(pts(0, 10)), center: [0, 0], zoom: 15, attributionControl: false, renderer: mode});
            await new Promise(r => m.once('load', r));
            m.getSource('s').setData(pts(1, 40000)); await task();
            m.getSource('s').setData(pts(2, 10)); await task();
            if (how === 'setStyle') m.setStyle(style(pts(3, 10)));
            else { m.removeLayer('c'); m.removeSource('s'); m.addSource('s', {type: 'geojson', data: pts(3, 10)}); m.addLayer({id: 'c', type: 'circle', source: 's', paint: {'circle-radius': 2}}); }
            await idle(m); await new Promise(r => setTimeout(r, 1500)); await idle(m);
            out[how] = [...new Set((await m.querySourceFeatures('s')).map(f => f.properties.v))].join(',');
            m.remove(); el.remove();
        }
        return out;
    }, mode);
    check(`[${mode}] setData that waits behind an update in flight does not draw over the data of a later setStyle or a source added again (#856)`,
        Object.values(waited).every(v => v === '3'), JSON.stringify(waited));

    // #1085: as in MapLibre GL JS, a GeoJSON source without `buffer` keeps 128 pixels past the edges of a tile, in the
    // options of the map, through setStyle and through addSource; a buffer that is given is kept. A line 40 pixels right
    // of a tile edge, 120 pixels wide, has its left part drawn by the tile to the left only when that tile keeps it.
    const buffers = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
        const source = buffer => ({type: 'geojson', data: {type: 'LineString', coordinates: [[14.06, 10], [14.06, 30]]}, ...buffer !== undefined && {buffer}});
        const style = (sources, line = true) => ({version: 8, sources, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#000'}}, ...line ? [{id: 'l', type: 'line', source: 'p', paint: {'line-width': 120, 'line-color': '#f00'}}] : []]});
        const red = async m => {
            const bmp = await createImageBitmap(await m.toBlob()), g = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}).getContext('2d');
            g.drawImage(bmp, 0, 0);
            return g.getImageData(bmp.width * 180 / 400, bmp.height * 92 / 300, 1, 1).data[0];
        };
        for (const how of ['options', 'setStyle', 'addSource', 'buffer 16']) {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:400px;height:300px'}));
            const first = how === 'options' ? style({p: source()}) : how === 'buffer 16' ? style({p: source(16)}) : style({}, false);
            const m = new mod.Map({container: el, style: first, center: [0, 0], zoom: 1, attributionControl: false, renderer: mode});
            await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a GeoJSON source without buffer keeps 128 pixels past the tile edge"')), 30000); });
            if (how === 'setStyle') { m.setStyle(style({p: source()})); await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a GeoJSON source without buffer keeps 128 pixels past the tile edge"')), 30000); }); }
            if (how === 'addSource') { m.addSource('p', source()); m.addLayer({id: 'l', type: 'line', source: 'p', paint: {'line-width': 120, 'line-color': '#f00'}}); await new Promise((r, j) => { m.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a GeoJSON source without buffer keeps 128 pixels past the tile edge"')), 30000); }); }
            out[how] = await red(m);
            m.remove(); el.remove();
        }
        return out;
    }, mode).catch(e => ({error: String(e)}));
    check(`[${mode}] a GeoJSON source without buffer keeps 128 pixels past the tile edge, from the options, setStyle and addSource, and a buffer that is given is kept (#1085)`,
        JSON.stringify(buffers) === JSON.stringify({options: 255, setStyle: 255, addSource: 255, 'buffer 16': 0}), JSON.stringify(buffers));

    // A map made in a container that is not yet in the page: the container is positioned and clips once it is attached (#201).
    const detached = await page.evaluate(async mode => {
        const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
        const el = Object.assign(document.createElement('div'), {style: 'width:100px;height:80px'});
        const m = new mod.Map({container: el, renderer: mode, attributionControl: false, center: [0, 0], zoom: 1, style: {version: 8, sources: {}, layers: []}});
        document.body.appendChild(el);
        const s = getComputedStyle(el), r = {position: s.position, overflow: s.overflow};
        m.remove();
        r.after = el.classList.contains('map-jr-map'); el.remove();
        return r;
    }, mode);
    check(`[${mode}] a map made in a detached container gets position: relative and overflow: hidden once attached`,
        detached.position === 'relative' && detached.overflow === 'hidden' && !detached.after, JSON.stringify(detached));

    // A protocol that answers `{data: null}` gives an empty tile: no `error`, and the map becomes idle, as in MapLibre GL JS (#5488).
    {
        const r = await page.evaluate(async mode => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), out = {};
            for (const type of ['vector', 'raster', 'raster-dem']) {
                const name = 'nothing' + type.replace('-', '');
                let asked = 0;
                mod.addProtocol(name, async () => { asked++; return {data: null}; });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:200px;height:150px'}));
                const layer = {vector: {type: 'fill', 'source-layer': 'a'}, raster: {type: 'raster'}, 'raster-dem': {type: 'hillshade'}}[type], errors = [];
                const m = new mod.Map({container: el, renderer: mode, center: [0, 0], zoom: 1, style: {version: 8, sources: {s: {type, tiles: [name + '://{z}/{x}/{y}']}}, layers: [{id: 'l', source: 's', ...layer}]}});
                m.on('error', e => errors.push(e.error.message));
                const idle = await Promise.race([m.once('idle').then(() => true), new Promise(r => setTimeout(r, 10000, false))]);
                out[type] = {idle, asked: asked > 0, errors};
                m.remove(); el.remove(); mod.removeProtocol(name);
            }
            return out;
        }, mode);
        check(`[${mode}] addProtocol: an answer without data (null) is an empty tile of a vector, a raster and an elevation source, without an error (#5488)`,
            Object.values(r).every(x => x.idle && x.asked && !x.errors.length), JSON.stringify(r));
    }
}
