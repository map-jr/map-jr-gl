// After the renderers, on pages of their own: 3D terrain (the camera over a plateau, getBounds, buildings on
// slopes, idle and the pictures of the ground). test/interact.mjs runs these checks once, after the areas of each
// renderer (see docs/development.md).
import {browser, origin, check, skip, renderers} from './setup.mjs';
import {inWorker} from '../launch.mjs';

export default async function pagesTerrain() {
    // Each check below makes its elevation tiles with OffscreenCanvas in the page, and the tile workers decode them with
    // OffscreenCanvas. WebKit on Windows has neither: the checks then print SKIP, and the run goes on (#2875).
    {
        const page = await browser.newPage();
        await page.goto(origin + '/?renderer=main&nomarkers');
        const has = await page.evaluate(() => typeof OffscreenCanvas !== 'undefined') && await inWorker(page, 'typeof OffscreenCanvas !== "undefined" && typeof createImageBitmap !== "undefined"');
        await page.close();
        if (!has) {
            const reason = 'no OffscreenCanvas in the page or in workers';
            for (const name of ['the camera above the ground (#1480, #1486, #1489)', 'the near plane with a roll (#3549)', 'getBounds at a high pitch (#898)']) skip(`[main] 3D terrain: ${name}`, reason);
            for (const mode of renderers) for (const name of ['a building in the buffer of a tile (#2287)', 'the ground past the edge of an elevation tile (#2319)', 'the walls of a building on a slope (#2341)', 'idle and the tiles of the ground pictures (#1493)', 'the center at the first idle (#3056)', 'render during the hold (#3946)']) skip(`[${mode}] 3D terrain: ${name}`, reason);
            return;
        }
    }
    // 3D terrain: the camera is kept above the ground as MapLibre GL JS 6.17 keeps it (#1480, #1486). A pitch drag and a rotate
    // drag keep the pitch and the zoom that they edit (the centre's height rises instead), and a jumpTo whose camera would be
    // inside a cone solves the pitch and the zoom again. (The MapLibre values were measured with the same terrain.)
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const open = kind => page.evaluate(async ([kind]) => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            // A plateau 3000 m high that starts 3 km south of the centre, or a cone 4000 m high with a radius of 6 km.
            const heightAt = kind === 'plateau' ? (lng, lat) => Math.max(0, Math.min(3000, (-lat * 110540 - 3000) * 1.5))
                : (lng, lat) => Math.max(0, 4000 * (1 - Math.hypot(lng * 111320 * Math.cos(lat * Math.PI / 180), (lat + 0.0747) * 110540) / 6000));
            try { mod.removeProtocol('dem1480'); } catch { /* not added yet */ }
            mod.addProtocol('dem1480', async request => {
                const [z, x, y] = request.url.slice(10).split('/').map(Number), n = 2 ** z, c = new OffscreenCanvas(256, 256), g = c.getContext('2d'), img = g.createImageData(256, 256);
                for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                    const mx = (x + (i + 0.5) / 256) / n, my = (y + (j + 0.5) / 256) / n, lat = 360 / Math.PI * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90;
                    const v = heightAt(mx * 360 - 180, lat) + 32768, k = (j * 256 + i) * 4;
                    img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v) % 256; img.data[k + 2] = Math.floor((v % 1) * 256); img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await c.convertToBlob()).arrayBuffer()};
            });
            window.liftEl?.remove(); window.liftMap?.remove();
            const el = window.liftEl = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:9'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem1480://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', maxzoom: 14}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#9c9'}}], terrain: {source: 'dem', exaggeration: 1}};
            const m = window.liftMap = new mod.Map({container: el, renderer: 'main', style, center: [0, 0], zoom: 13, pitch: 0, maxPitch: 85, attributionControl: false});
            await new Promise(r => m.once('load', r));
        }, [kind]);
        const settle = () => page.evaluate(() => new Promise(r => { const t = setTimeout(r, 4000); window.liftMap.once('idle', () => { clearTimeout(t); setTimeout(r, 700); }); window.liftMap.triggerRepaint(); }));
        const snap = () => page.evaluate(() => [window.liftMap.getZoom(), window.liftMap.getPitch()].map(v => +v.toFixed(3)));
        try {
            await open('plateau');
            await page.evaluate(() => window.liftMap.jumpTo({pitch: 60})); await settle();
            await page.mouse.move(400, 300); await page.mouse.down({button: 'right'});
            for (let i = 1; i <= 30; i++) { await page.mouse.move(400, 300 - i * 6); await page.waitForTimeout(50); }
            const dragged = await snap();
            await page.mouse.up({button: 'right'});
            check('[main] 3D terrain: a pitch drag over a plateau keeps the zoom and reaches the maximum pitch, as in MapLibre GL JS (#1480)', dragged[0] === 13 && dragged[1] > 84.9, JSON.stringify(dragged));
            await open('plateau');
            await page.evaluate(() => window.liftMap.jumpTo({pitch: 72, bearing: 120})); await settle();
            await page.mouse.move(100, 300); await page.mouse.down({button: 'right'});
            await page.evaluate(() => addEventListener('pointermove', () => { window.lastMove1489 = performance.now(); }, true));
            for (let i = 1; i <= 30; i++) { await page.mouse.move(100 + i * 20, 300); await page.waitForTimeout(40); }
            // The release comes after the page has seen no move for 200 ms, longer than the 160 ms of samples that inertia
            // reads, so the bearing is that of the drag alone. A release soon after the page handles the last move turns the
            // map further by inertia, and on a loaded runner the moves reach the page late: it ended at -117.8 (#2079).
            await page.waitForFunction(() => performance.now() - window.lastMove1489 > 200);
            await page.mouse.up({button: 'right'}); await settle();
            const turned = await snap(), turnedTo = await page.evaluate(() => +window.liftMap.getBearing().toFixed(1));
            check('[main] 3D terrain: a rotate drag over a plateau keeps the pitch and the zoom, as in MapLibre GL JS (#1480)', turned[0] === 13 && turned[1] === 72, JSON.stringify(turned));
            // The drag passes through the point the camera looks at, so it turns by 0.8 degrees for each pixel: MapLibre GL JS
            // 6.17 ends at -120 (measured with the same terrain and drag). Before #1489 the map turned around the projected
            // center position, which terrain moves away from that point, and ended at 24.
            check('[main] 3D terrain: a rotate drag over a plateau ends at the bearing of MapLibre GL JS (-120; #1489)', Math.abs(turnedTo + 120) < 1, String(turnedTo));
            await open('cone');
            await page.evaluate(() => window.liftMap.jumpTo({pitch: 75})); await settle();
            const cone = await snap();
            check('[main] 3D terrain: jumpTo with the camera inside a cone solves the pitch and the zoom as MapLibre GL JS does (64.349, 12.9003; #1486)', Math.abs(cone[0] - 12.9003) < 0.05 && Math.abs(cone[1] - 64.349) < 1, JSON.stringify(cone));
        } catch (e) { check('[main] 3D terrain: the checks of the camera above the ground ran (#1480)', false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: the near clipping plane turns with the roll (#3549). A wall 416 m high stands from 20 to 400 m in front
    // of a camera at zoom 15 and pitch 80, which is 435 m above the ground. At a roll of 0 the lowest points of the near
    // plane are at 418 m and the camera stays; at a roll of 30 a corner of the plane is at 413 m and the camera rises.
    // MapLibre GL JS 6.20 gives the same (pitch 80, and 79.925 at the roll of 30, with the elevation tiles loaded).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 800}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        try {
            const pitches = await page.evaluate(async () => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const Z = 15, P = 80, h = 700, H = 416, ppm = 512 * 2 ** Z / 40075016.686;
                const camLat = -1.5 * h * Math.sin(P * Math.PI / 180) / ppm / 111319.49;
                const latAt = (z, y, j) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + j / 256) / 2 ** z))) * 180 / Math.PI;
                const wall = lat => { const m = (lat - camLat) * 111319.49; return m > 20 && m < 400 ? H : 0; };
                mod.addProtocol('dem3549', async request => {
                    const [z, , y] = request.url.split('://')[1].split('/').map(Number), c = new OffscreenCanvas(256, 256), g = c.getContext('2d'), img = g.createImageData(256, 256);
                    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                        const q = Math.round((wall(latAt(z, y, j + 0.5)) + 32768) * 256), k = (j * 256 + i) * 4;
                        img.data[k] = q >> 16; img.data[k + 1] = (q >> 8) & 255; img.data[k + 2] = q & 255; img.data[k + 3] = 255;
                    }
                    g.putImageData(img, 0, 0);
                    return {data: await (await c.convertToBlob({type: 'image/png'})).arrayBuffer()};
                });
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem3549://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 15}},
                    terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
                const out = [];
                for (const roll of [0, 30]) {
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:900px;height:${h}px;z-index:9`}));
                    const map = new mod.Map({container: el, style, center: [0, 0], zoom: Z - 3, pitch: 0, maxPitch: 85, attributionControl: false, renderer: 'main'});
                    await new Promise(r => map.once('idle', r));
                    map.jumpTo({center: [0, 0], zoom: Z, pitch: P, bearing: 0, roll});
                    await new Promise(r => map.once('idle', r));
                    await new Promise(r => setTimeout(r, 400));
                    if (map.isMoving() || !map.areTilesLoaded()) await new Promise(r => map.once('idle', r));
                    out.push(+map.getPitch().toFixed(3));
                    map.remove(); el.remove();
                }
                return out;
            });
            check('[main] 3D terrain: a roll turns the near plane, so ground near a rolled camera lifts it as in MapLibre GL JS (80, 79.925; #3549)', pitches[0] === 80 && Math.abs(pitches[1] - 79.925) < 0.03, JSON.stringify(pitches));
        } catch (e) { check('[main] 3D terrain: the check of the near plane with a roll ran (#3549)', false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: getBounds at a high pitch has the far ground at the top of the screen, as in MapLibre GL JS 6.17 (served at
    // /ml/), which takes the top edge at the horizon on the plane of the map center (#898). Both maps look over a mountain.
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + '/?renderer=main&nomarkers');
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        const bounds = lib => page.evaluate(async ([lib]) => {
            const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
            if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
            // A mountain 3000 m high with a radius of 8 km, 2 km north of the center.
            const heightAt = (lng, lat) => Math.max(0, 3000 * (1 - Math.hypot(lng * 111320, (lat - 0.018) * 110540) / 8000));
            try { mod.removeProtocol('dem898'); } catch { /* not added yet */ }
            mod.addProtocol('dem898', async request => {
                const [z, x, y] = request.url.slice(9).split('/').map(Number), n = 2 ** z, c = new OffscreenCanvas(256, 256), g = c.getContext('2d'), img = g.createImageData(256, 256);
                for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                    const mx = (x + (i + 0.5) / 256) / n, my = (y + (j + 0.5) / 256) / n, lat = 360 / Math.PI * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90;
                    const v = heightAt(mx * 360 - 180, lat) + 32768, k = (j * 256 + i) * 4;
                    img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v) % 256; img.data[k + 2] = Math.floor((v % 1) * 256); img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await c.convertToBlob()).arrayBuffer()};
            });
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:9'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem898://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', maxzoom: 14}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#9c9'}}], terrain: {source: 'dem', exaggeration: 1}};
            const m = new mod.Map({container: el, renderer: 'main', style, center: [0, 0], zoom: 13, pitch: 0, maxPitch: 85, attributionControl: false});
            await new Promise(r => m.once('load', r));
            const out = [];
            for (const pitch of [60, 85]) {
                m.jumpTo({pitch});
                await new Promise(r => { const t = setTimeout(r, 4000); m.once('idle', () => { clearTimeout(t); setTimeout(r, 500); }); m.triggerRepaint(); });
                out.push(m.getBounds().toArray().flat().map(v => +v.toFixed(4)));
            }
            m.remove(); el.remove();
            return out;
        }, [lib]);
        try {
            const ours = await bounds('ours'), ml = await bounds('ml');
            const off = Math.max(...ours.flat().map((v, i) => Math.abs(v - ml.flat()[i])));
            check('[main] 3D terrain: getBounds at pitch 60 and 85 over a mountain gives the box of MapLibre GL JS 6.17 within 0.01° (#898)', off < 0.01, JSON.stringify({ours, ml}));
        } catch (e) { check('[main] 3D terrain: the check of getBounds at a high pitch ran (#898)', false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: a fill-extrusion polygon that lies wholly in the buffer of a tile is drawn only by the tile that holds it, as
    // in MapLibre GL JS (`isEntirelyOutside`). A tile of zoom 10 to the north holds the north edge of this building in its
    // buffer. It drew a copy that stood on the ground at the edge of its elevation tile, kilometers up the slope, so the copy
    // floated above the roof (#2287).
    for (const mode of renderers) {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + `/?renderer=${mode}&nomarkers`);
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        try {
            await page.evaluate(async ([mode]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                // A slope that rises 3 m for each 100 m to the north.
                try { mod.removeProtocol('dem2287'); } catch { /* not added yet */ }
                mod.addProtocol('dem2287', async request => {
                    const [z, x, y] = request.url.slice(10).split('/').map(Number), n = 2 ** z, c = new OffscreenCanvas(512, 512), g = c.getContext('2d'), img = g.createImageData(512, 512);
                    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
                        const my = (y + (j + 0.5) / 512) / n, lat = 360 / Math.PI * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90;
                        const v = 2000 + (lat - 46.01) * 110540 * 0.03 + 32768, k = (j * 512 + i) * 4;
                        img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v) % 256; img.data[k + 2] = Math.floor((v % 1) * 256); img.data[k + 3] = 255;
                    }
                    g.putImageData(img, 0, 0);
                    return {data: await (await c.convertToBlob()).arrayBuffer()};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'map2287', style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:9;background:#fff'}));
                const poly = {type: 'Polygon', coordinates: [[[7.766, 46.0075], [7.774, 46.0075], [7.774, 46.0125], [7.766, 46.0125], [7.766, 46.0075]]]};
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem2287://{z}/{x}/{y}'], tileSize: 512, encoding: 'terrarium', maxzoom: 12}, b: {type: 'geojson', data: poly}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'x', type: 'fill-extrusion', source: 'b', paint: {'fill-extrusion-color': '#f00', 'fill-extrusion-height': 40, 'fill-extrusion-vertical-gradient': false}}],
                    terrain: {source: 'dem', exaggeration: 1}};
                const m = new mod.Map({container: el, renderer: mode, style, center: [7.77, 46.01], zoom: 15, pitch: 65, attributionControl: false});
                await new Promise(r => m.once('load', r));
                await new Promise(r => { const t = setTimeout(r, 8000); m.once('idle', () => { clearTimeout(t); setTimeout(r, 500); }); m.triggerRepaint(); });
            }, [mode]);
            // Each column of the picture crosses the building once: a copy above the roof makes a second run of red pixels.
            const png = (await page.locator('#map2287').screenshot()).toString('base64');
            const roof = await page.evaluate(async png => {
                const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
                const g = new OffscreenCanvas(bm.width, bm.height).getContext('2d'); g.drawImage(bm, 0, 0);
                const d = g.getImageData(0, 0, bm.width, bm.height).data;
                const count = [];
                for (let x = 0; x < bm.width; x++) {
                    let n = 0, was = false;
                    for (let y = 0; y < bm.height; y++) { const k = (y * bm.width + x) * 4, red = d[k] > 100 && d[k + 1] < 90 && d[k + 2] < 90; if (red && !was) n++; was = red; }
                    count.push(n);
                }
                // (The middle three fifths of the building: at its corners a wall can stand apart from the roof.)
                const cols = count.map((n, x) => n ? x : -1).filter(x => x >= 0), a = cols[0], w = cols.at(-1) - a, columns = cols.length;
                const runs = Math.max(...count.slice(Math.round(a + w / 5), Math.round(a + w * 4 / 5)));
                return {runs, columns};
            }, png);
            check(`[${mode}] 3D terrain: a tile that holds a building only in its buffer draws no copy of it above the roof (#2287)`, roof.columns > 100 && roof.runs === 1, JSON.stringify(roof));
        } catch (e) { check(`[${mode}] 3D terrain: the check of a building in the buffer of a tile ran (#2287)`, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: the ground under a building whose centroid lies past the edge of its elevation tile (here the piece of
    // the building of #2287 in the tile of zoom 14 to the north) is read from the neighbor tile, as in MapLibre GL JS: the
    // texture of an elevation tile has a border of 2 pixels from its neighbors. Clamped to the last row of its own tile, the
    // ground was 2 pixels too far north on a slope, and the roof line stood 6 px above that of MapLibre GL JS (#2319).
    // The same building on the real ground (mapterhorn) has walls that stand partly above the ground: only the outside of
    // a wall is drawn, as in MapLibre GL JS (`CullFaceMode.backCCW`). The inside of the side walls showed below the near
    // corners, down to 26 px below the lowest edge of MapLibre GL JS (#2341).
    {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        const roofLine = async (lib, tiles = 'dem2319://{z}/{x}/{y}') => {
            await page.goto(origin + '/?renderer=main&nomarkers');
            await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
            await page.evaluate(async ([lib, tiles]) => {
                const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                // A slope that rises 50 m for each 100 m to the north.
                try { mod.removeProtocol('dem2319'); } catch { /* not added yet */ }
                mod.addProtocol('dem2319', async request => {
                    const [z, x, y] = request.url.slice(10).split('/').map(Number), n = 2 ** z, c = new OffscreenCanvas(512, 512), g = c.getContext('2d'), img = g.createImageData(512, 512);
                    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) {
                        const my = (y + (j + 0.5) / 512) / n, lat = 360 / Math.PI * Math.atan(Math.exp((180 - my * 360) * Math.PI / 180)) - 90;
                        const v = 2000 + (lat - 46.01) * 110540 * 0.5 + 32768, k = (j * 512 + i) * 4;
                        img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v) % 256; img.data[k + 2] = Math.floor((v % 1) * 256); img.data[k + 3] = 255;
                    }
                    g.putImageData(img, 0, 0);
                    return {data: await (await c.convertToBlob()).arrayBuffer()};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'map2319', style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:9;background:#fff'}));
                const poly = {type: 'Polygon', coordinates: [[[7.766, 46.0075], [7.774, 46.0075], [7.774, 46.0125], [7.766, 46.0125], [7.766, 46.0075]]]};
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [tiles], tileSize: 512, encoding: 'terrarium', maxzoom: 12}, b: {type: 'geojson', data: poly}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'x', type: 'fill-extrusion', source: 'b', paint: {'fill-extrusion-color': '#f00', 'fill-extrusion-height': 40, 'fill-extrusion-vertical-gradient': false}}],
                    terrain: {source: 'dem', exaggeration: 1}};
                const opts = {container: el, style, center: [7.77, 46.01], zoom: 15, pitch: 65, attributionControl: false};
                if (lib !== 'ml') opts.renderer = lib;
                const m = new mod.Map(opts);
                await new Promise(r => m.once('load', r));
                await new Promise(r => { const t = setTimeout(r, 8000); m.once('idle', () => { clearTimeout(t); setTimeout(r, 500); }); m.triggerRepaint(); });
            }, [lib, tiles]);
            // The topmost and the lowest red pixel of each column.
            const png = (await page.locator('#map2319').screenshot()).toString('base64');
            return page.evaluate(async png => {
                const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
                const g = new OffscreenCanvas(bm.width, bm.height).getContext('2d'); g.drawImage(bm, 0, 0);
                const d = g.getImageData(0, 0, bm.width, bm.height).data, top = [], bottom = [];
                for (let x = 0; x < bm.width; x++) {
                    let t = -1, b = -1;
                    for (let y = 0; y < bm.height; y++) { const k = (y * bm.width + x) * 4; if (d[k] > 100 && d[k + 1] < 90 && d[k + 2] < 90) { if (t < 0) t = y; b = y; } }
                    top.push(t); bottom.push(b);
                }
                return {top, bottom};
            }, png);
        };
        try {
            const {top: ml} = await roofLine('ml');
            for (const mode of renderers) {
                const {top: ours} = await roofLine(mode);
                // (The middle three fifths of the building: at its corners the roof line is a slanted edge.)
                const cols = ml.map((t, x) => t >= 0 ? x : -1).filter(x => x >= 0), a = cols[0], w = cols.at(-1) - a;
                let off = 0, at = -1;
                for (let x = Math.round(a + w / 5); x < Math.round(a + w * 4 / 5); x++) if (Math.abs(ours[x] - ml[x]) > off) off = Math.abs(ours[x] - ml[x]), at = x;
                check(`[${mode}] 3D terrain: a building whose centroid lies past the edge of its elevation tile stands on the ground of the neighbor tile, as in MapLibre GL JS (#2319)`, cols.length > 100 && off <= 1, JSON.stringify({off, at, ours: ours[at], ml: ml[at], columns: cols.length}));
            }
        } catch (e) { check('[main] 3D terrain: the check of the ground past the edge of an elevation tile ran (#2319)', false, String(e.message).split('\n')[0]); }
        try {
            const real = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp', {bottom: ml} = await roofLine('ml', real);
            for (const mode of renderers) {
                const {bottom: ours} = await roofLine(mode, real);
                // (All columns of the building, the corners too.)
                let off = 0, at = -1;
                ml.forEach((b, x) => { if (b >= 0 && Math.abs(ours[x] - b) > off) off = Math.abs(ours[x] - b), at = x; });
                check(`[${mode}] 3D terrain: the inside of the walls of a building on a slope is not drawn, so its lowest edge is that of MapLibre GL JS (#2341)`, ml.filter(b => b >= 0).length > 100 && off <= 3, JSON.stringify({off, at, ours: ours[at], ml: ml[at]}));
            }
        } catch (e) { check('[main] 3D terrain: the check of the walls of a building on the real ground ran (#2341)', false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: `idle` waits for the raster tiles that only the pictures of the ground draw (#1493). Those tiles answer
    // after 1.5 s, which is more than the half second for which an incomplete picture held `idle` back before. One tile
    // fails, and `idle` still comes.
    for (const mode of renderers) {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + `/?renderer=${mode}&nomarkers`);
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        try {
            const got = await page.evaluate(async ([mode]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const png = async colour => { const c = new OffscreenCanvas(256, 256), g = c.getContext('2d'); g.fillStyle = colour; g.fillRect(0, 0, 256, 256); return (await c.convertToBlob()).arrayBuffer(); };
                const flat = await png('rgb(128,0,0)'), red = await png('#f00');
                const state = window.state1493 = {asked: 0, answered: 0, failed: 0};
                for (const p of ['dem1493', 'slow1493']) try { mod.removeProtocol(p); } catch { /* not added yet */ }
                mod.addProtocol('dem1493', async () => ({data: flat.slice(0)}));
                mod.addProtocol('slow1493', async request => {
                    const n = ++state.asked;
                    await new Promise(r => setTimeout(r, 1500));
                    // (One tile of the view fails: it must not hold `idle` back for ever.)
                    if (n === 2) { state.failed++; state.answered++; throw new Error('tile 1493 failed'); }
                    state.answered++;
                    return {data: red.slice(0)};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:9'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem1493://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', maxzoom: 12},
                    r: {type: 'raster', tiles: ['slow1493://{z}/{x}/{y}'], tileSize: 256}},
                    layers: [{id: 'r', type: 'raster', source: 'r'}], terrain: {source: 'dem', exaggeration: 1}};
                const m = new mod.Map({container: el, renderer: mode, style, center: [10, 45], zoom: 13, pitch: 60, attributionControl: false});
                m.on('error', () => {});
                const start = performance.now();
                const idle = await new Promise(r => { m.once('idle', () => r(true)); setTimeout(() => r(false), 20000); });
                const at = {idle, ms: Math.round(performance.now() - start), asked: state.asked, answered: state.answered, failed: state.failed};
                m.remove(); el.remove();
                return at;
            }, [mode]);
            check(`[${mode}] 3D terrain: idle waits for the raster tiles of the ground pictures, and a tile that fails does not hold it back (#1493)`, got.idle && got.asked > 1 && got.failed === 1 && got.answered === got.asked, JSON.stringify(got));
        } catch (e) { check(`[${mode}] 3D terrain: the check of idle and the tiles of the ground pictures ran (#1493)`, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: the first `idle` comes with the center on the ground (#3056). The elevation tile under the center at the
    // level that the center waits for fails, so the center takes its height from the level above once no elevation tile
    // of the view is loading. Before, the frame in which the last elevation tile arrived could fire `idle` with the
    // center still at sea level; the next frame raised the camera and showed far ground and the tiles on it after `idle`.
    // The elevation tiles answer late, so that one of them is the last tile of the map, which is when that happened.
    for (const mode of renderers) {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + `/?renderer=${mode}&nomarkers`);
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        try {
            const got = await page.evaluate(async ([mode]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                // Terrarium: (R * 256 + G + B / 256) - 32768 is 2000 m everywhere.
                const c = new OffscreenCanvas(256, 256), g = c.getContext('2d');
                g.fillStyle = 'rgb(135,208,0)'; g.fillRect(0, 0, 256, 256);
                const ground = await (await c.convertToBlob()).arrayBuffer();
                const lng = 10, lat = 45, n = 2 ** 12, cx = Math.floor((lng + 180) / 360 * n);
                const cy = Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * n);
                try { mod.removeProtocol('dem3056'); } catch { /* not added yet */ }
                mod.addProtocol('dem3056', async request => {
                    await new Promise(r => setTimeout(r, 300));
                    const [z, x, y] = request.url.slice('dem3056://'.length).split('/').map(Number);
                    if (z === 12 && x === cx && y === cy) throw new Error('no tile 3056');
                    return {data: ground.slice(0)};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:9'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem3056://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', maxzoom: 12}},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}], terrain: {source: 'dem', exaggeration: 1}};
                const m = new mod.Map({container: el, renderer: mode, style, center: [lng, lat], zoom: 13, pitch: 60, attributionControl: false});
                m.on('error', () => {});
                const elevation = await new Promise(r => { m.once('idle', () => r(m.getCenterElevation())); setTimeout(() => r(null), 20000); });
                m.remove(); el.remove();
                return {elevation};
            }, [mode]);
            check(`[${mode}] 3D terrain: the first idle comes with the center on the ground, also when the elevation tile under the center fails (#3056)`, got.elevation !== null && Math.abs(got.elevation - 2000) < 1, JSON.stringify(got));
        } catch (e) { check(`[${mode}] 3D terrain: the check of the center at the first idle ran (#3056)`, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // 3D terrain: while the map keeps the old picture for the elevation tile under the center (a jump, with the tiles slow),
    // it draws nothing, so it fires no `render` event and no `idle` event, as MapLibre GL JS fires `render` only for a frame
    // that it drew. Before, `render` came in each frame of the hold, about 60 times a second (#3946).
    for (const mode of renderers) {
        const page = await browser.newPage({viewport: {width: 1000, height: 700}});
        await page.goto(origin + `/?renderer=${mode}&nomarkers`);
        await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
        try {
            const got = await page.evaluate(async ([mode]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
                const c = new OffscreenCanvas(256, 256), g = c.getContext('2d');
                g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 256, 256);
                const flat = await (await c.convertToBlob()).arrayBuffer();
                try { mod.removeProtocol('dem3946'); } catch { /* not added yet */ }
                mod.addProtocol('dem3946', async () => { await new Promise(r => setTimeout(r, 7000)); return {data: flat.slice(0)}; });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:400px;z-index:9'}));
                const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]};
                const m = new mod.Map({container: el, renderer: mode, style, center: [8, 44], zoom: 6, attributionControl: false});
                m.on('error', () => {});
                await new Promise(r => m.once('load', r)); await new Promise(r => { m.once('idle', r); setTimeout(r, 5000); });
                const events = [], t0 = performance.now();
                m.on('render', () => events.push(['render', performance.now() - t0]));
                m.on('idle', () => events.push(['idle', performance.now() - t0]));
                m.addSource('dem', {type: 'raster-dem', tiles: ['dem3946://{z}/{x}/{y}'], tileSize: 256, encoding: 'terrarium', maxzoom: 4});
                m.setTerrain({source: 'dem'});
                m.jumpTo({center: [20, 47], pitch: 50});
                // The hold lasts 3 s: the window from 0.5 to 2.5 s is inside it. (After it, a map that still waits for elevation tiles
                // draws one frame and no more, #5703.)
                await new Promise(r => setTimeout(r, 4500));
                m.remove(); el.remove();
                const held = events.filter(([, t]) => t > 500 && t < 2500);
                return {held: held.length, kinds: [...new Set(held.map(([k]) => k))], after: events.filter(([k, t]) => k === 'render' && t >= 2500).length};
            }, [mode]);
            check(`[${mode}] 3D terrain: while the map keeps the old picture for a slow elevation tile, it fires no render and no idle, and it draws again after the hold (#3946)`, got.held === 0 && got.after > 0, JSON.stringify(got));
        } catch (e) { check(`[${mode}] 3D terrain: the check of render during the hold ran (#3946)`, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
    // #5963: gestures and animations that begin in the sky, on a peak and on a slope about as high as the camera move the center about as far as in
    // MapLibre GL JS 6.23.1 (`px`: to the north, in pixels at zoom 13; `main` moved it by 1,000 to 5,000 px), and a drag through the sky and back ends
    // where it began. An animation about such a place keeps the center: MapLibre GL JS moves it by 0 to 330 px.
    for (const mode of renderers) for (const flat of [false, true]) {
        const page = await browser.newPage({viewport: {width: 400, height: 300}}), name = `[${mode}] 3D terrain: ${flat ? 'on a flat map a drag through the sky and back ends where it began' : 'a gesture or an animation in the sky or on a mountain as high as the camera moves the map as in MapLibre GL JS'} (#5963)`;
        try {
            await page.goto(origin + `/?renderer=${mode}&nomarkers`);
            await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
            await page.evaluate(async ([mode, flat]) => {
                const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), hill = (lng, lat, m, at) => m * Math.exp(-((lng / 0.015) ** 2) - ((lat - at) / 0.015) ** 2);
                mod.addProtocol('dem5963', async request => {
                    const [z, x, y] = request.url.split('://')[1].split('/').map(Number), n = 2 ** z, c = new OffscreenCanvas(64, 64), g = c.getContext('2d'), img = g.createImageData(64, 64);
                    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
                        // (The center of the map is on a hill of 800 m, with a peak of 4,000 m north of it.)
                        const lng = ((x + (i + 0.5) / 64) / n - 0.5) * 360, lat = (0.5 - (y + (j + 0.5) / 64) / n) * 360, v = Math.round(hill(lng, lat, 4000, 0.09) + hill(lng, lat, 800, 0.05)) + 32768, k = (j * 64 + i) * 4;
                        img.data[k] = v >> 8; img.data[k + 1] = v & 255; img.data[k + 3] = 255;
                    }
                    g.putImageData(img, 0, 0);
                    return {data: await (await c.convertToBlob()).arrayBuffer()};
                });
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:400px;height:300px;z-index:99'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['dem5963://{z}/{x}/{y}'], tileSize: 64, encoding: 'terrarium', maxzoom: 11}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#9c9'}}], ...!flat && {terrain: {source: 'dem'}}};
                const m = window.m63 = new mod.Map({container: el, renderer: mode, style, center: [0, 0.05], zoom: 13, pitch: 75, maxPitch: 85, attributionControl: false});
                await new Promise(r => m.once('load', r));
            }, [mode, flat]);
            const run = async (zoom, pitch, act) => {
                await page.evaluate(async v => { const m = window.m63; m.jumpTo({center: [0, 0.05], ...v}); await new Promise(r => { m.once('idle', r); m.triggerRepaint(); setTimeout(r, 5000); }); }, {zoom, pitch});
                await act();
                return page.evaluate(async () => {
                    const m = window.m63, wait = n => new Promise(r => setTimeout(r, n));
                    await wait(250);
                    for (let i = 0; i < 100 && m.isMoving(); i++) await wait(50);
                    await wait(250);
                    const c = m.getCenter();
                    return Math.round((c.lat - 0.05) * 512 * 2 ** 13 / 360);
                });
            };
            const drag = (x, ys) => async () => {
                await page.mouse.move(x, ys[0]); await page.mouse.down();
                for (const y of ys.slice(1)) { await page.mouse.move(x, y); await page.waitForTimeout(30); }
                await page.waitForTimeout(250); // (no inertia)
                await page.mouse.up();
            };
            const wheel = (x, y) => async () => { await page.mouse.move(x, y); await page.mouse.wheel(0, -300); await page.waitForTimeout(100); };
            const ease = (y, o) => () => page.evaluate(([y, o]) => { const m = window.m63; m.easeTo({zoom: m.getZoom() + (o.zoom ?? 0), pitch: m.getPitch() + (o.pitch ?? 0), around: m.unproject([200, y]), duration: 100}); }, [y, o]);
            const sky = [200, [250, 180, 100, 50, 4, 4, 4, 4, 4, 4, 4, 50, 100, 180, 250]], down = y => [200, [y, y + 4, y + 8, y + 12]];
            const cases = flat ? [['sky and back', 80, 0, 3, drag(...sky)]] : [
                // [name, pitch, px, tolerance, act]
                ['sky and back', 80, 0, 3, drag(...sky)],
                ['drag from the peak', 80, 202, 60, drag(...down(8)), 12], ['drag from the slope', 75, 238, 60, drag(...down(56))],
                ['wheel on the peak', 75, 0, 3, wheel(200, 8)], ['wheel on the slope', 75, 260, 60, wheel(200, 56)], ['wheel in the sky', 80, 0, 3, wheel(60, 8)],
                ['zoom in on the slope', 75, 0, 3, ease(56, {zoom: 1})], ['zoom out from the peak', 75, 0, 3, ease(8, {zoom: -1})], ['zoom out from the slope', 75, 0, 3, ease(36, {zoom: -1})],
                ['tilt about the slope', 80, 0, 3, ease(50, {pitch: -20}), 12], ['zoom in on the lower slope', 75, 231, 60, ease(90, {zoom: 1})],
            ], got = {}, wrong = [];
            for (const [name, pitch, px, tolerance, act, zoom = 13] of cases) { got[name] = await run(zoom, pitch, act); if (!(Math.abs(got[name] - px) <= tolerance)) wrong.push(`${name}: ${got[name]}, not ${px}`); }
            check(name, !wrong.length, JSON.stringify({wrong, got}));
        } catch (e) { check(name, false, String(e.message).split('\n')[0]); }
        await page.close();
    }
}
