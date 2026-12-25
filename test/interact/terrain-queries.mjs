// The checks of 3D terrain with circles and fills, the globe with terrain, and the queries of a pitched map.
// test/interact.mjs runs them in each renderer, on the page of the demo (see docs/development.md).
import {check, origin, browser} from './setup.mjs';

export default async function terrainQueries({page, mode}) {
    // #1430: with 3D terrain a circle stands on the ground, and the ground in front of its centre hides it, as in MapLibre
    // GL JS. The ground is 1000 m with a ridge of 1500 m along lng 0.01: a circle behind the ridge is hidden (0 px), and
    // one in front of it is whole (about 1176 px for a radius of 20).
    // (The page makes the elevation tiles with a canvas element: WebKit on Windows has no OffscreenCanvas, #4995.)
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), proto = 'ridge' + renderer;
            // The pixels of the canvas, read in the frame that draws them (the canvas keeps no picture after its frame).
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            mod.addProtocol(proto, async p => {
                const [z, x] = p.url.split('://')[1].split('/').map(Number), c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), img = g.createImageData(256, 256);
                for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                    const lng = (x + (i + 0.5) / 256) / 2 ** z * 360 - 180, v = 1000 + 1500 * Math.exp(-(((lng - 0.01) / 0.003) ** 2)) + 32768, k = (j * 256 + i) * 4;
                    img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v % 256); img.data[k + 2] = Math.round(v % 1 * 256); img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await fetch(c.toDataURL())).arrayBuffer()};
            });
            const red = async (point, view, want) => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:700px;z-index:60'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [proto + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}, p: {type: 'geojson', data: {type: 'Point', coordinates: point}}},
                    terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 20}}]};
                const map = new mod.Map({container: el, style, center: [0, 0], bearing: 90, ...view, renderer, attributionControl: false});
                try {
                    await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain: a circle behind a ridge is hidden, and a circle in front"')), 30000); });
                    // Read when the ridge has its height (and for the circle in front, when the circle is drawn), for up to 10 s.
                    let n = 0;
                    for (let t = 0; t < 50; t++) {
                        await new Promise(r => setTimeout(r, 200));
                        const d = await shot(map, 900, 700); n = 0;
                        for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 80 && d[i + 2] < 80) n++;
                        if ((map.queryTerrainElevation([0.01, 0]) ?? 0) > 2000 && (want === 'none' || n > 1100)) break;
                    }
                    return n;
                } finally { map.remove(); el.remove(); }
            };
            return {behind: await red([0.02, 0], {zoom: 14, pitch: 80}, 'none'), front: await red([0, 0], {zoom: 13, pitch: 60}, 'whole')};
        }, mode);
        check(`[${mode}] 3D terrain: a circle behind a ridge is hidden, and a circle in front of it is whole (#1430)`, r.behind === 0 && r.front > 1100, JSON.stringify(r));
    }
    // #4104: a marker behind the same ridge takes `occludedOpacity` of overlay() in the main API (here 0.5, and 1 after
    // patch), and `opacityWhenCovered` (default 0.2) of the compat Marker, as in MapLibre GL JS. A marker in front of the
    // ridge keeps its full opacity. (Before #4104 3D terrain covered no marker: all four were 1.) The elevation tiles under
    // the markers (the quarter east and south of lng 0, lat 0) come 1.5 s after the others: until they arrive the height of
    // the markers is not known, and the marker in front stays whole all the time (`frontMin`; it took 0.5 then, #4386).
    {
        const r = await page.evaluate(async renderer => {
            const compat = await import('/dist/map-jr-gl-maplibre-compat.js'), main = await import('/dist/map-jr-gl.js'), proto = 'ridgemarker' + renderer;
            const ridge = async p => {
                const [z, x, y] = p.url.split('://')[1].split('/').map(Number);
                if (2 * x >= 2 ** z && 2 * y >= 2 ** z) await new Promise(r => setTimeout(r, 1500));
                const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), img = g.createImageData(256, 256);
                for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                    const lng = (x + (i + 0.5) / 256) / 2 ** z * 360 - 180, v = 1000 + 1500 * Math.exp(-(((lng - 0.01) / 0.003) ** 2)) + 32768, k = (j * 256 + i) * 4;
                    img.data[k] = Math.floor(v / 256); img.data[k + 1] = Math.floor(v % 256); img.data[k + 2] = Math.round(v % 1 * 256); img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await fetch(c.toDataURL())).arrayBuffer()};
            };
            compat.addProtocol(proto, ridge); main.addProtocol(proto, ridge);
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [proto + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}},
                terrain: {source: 'dem'}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
            const view = {center: [0, 0], bearing: 90, zoom: 14, pitch: 80}, box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:900px;height:700px;z-index:60'}));
            const opacity = el => getComputedStyle(el).opacity, frame = () => new Promise(r => requestAnimationFrame(() => r()));
            // (Waits for the values of both markers together: the ridge has its height when its elevation tile has arrived, and
            // the marker in front can be covered for a moment while only some elevation tiles have arrived.)
            const until = async (f, want) => { let v; for (let t = 0; t < 100; t++) { v = f(); if (v === want) break; await new Promise(r => setTimeout(r, 100)); } return v; };
            const out = {};
            {
                const el = box(), map = main.createMap(el, {style, renderer, initialView: view});
                try {
                    const [behind, front] = [0, 1].map(() => Object.assign(document.createElement('div'), {style: 'width:20px;height:20px;background:red'}));
                    let frontMin = 1;
                    const seen = new MutationObserver(() => { frontMin = Math.min(frontMin, +(front.style.opacity || 1)); });
                    seen.observe(front, {attributes: true, attributeFilter: ['style']});
                    const o = map.overlay(behind, {lngLat: [0.02, 0], occludedOpacity: 0.5}); map.overlay(front, {lngLat: [0, 0], occludedOpacity: 0.5});
                    out.main = (await until(() => opacity(behind) + ',' + opacity(front), '0.5,1')).split(',');
                    seen.disconnect(); out.frontMin = frontMin;
                    o.patch({occludedOpacity: 1}); await frame();
                    out.patched = opacity(behind);
                } finally { map.destroy(); el.remove(); }
            }
            {
                const el = box(), map = new compat.Map({container: el, style, ...view, renderer, attributionControl: false});
                try {
                    const behind = new compat.Marker().setLngLat([0.02, 0]).addTo(map), front = new compat.Marker().setLngLat([0, 0]).addTo(map);
                    out.compat = (await until(() => [opacity(behind.getElement()), opacity(front.getElement()), behind.getElement().classList.contains('maplibregl-marker-covered')].join(), '0.2,1,true')).split(',').map(v => v === 'true' || v);
                } finally { map.remove(); el.remove(); }
            }
            return out;
        }, mode);
        check(`[${mode}] 3D terrain: a marker behind a ridge takes occludedOpacity (main API) and opacityWhenCovered (compat), one in front is whole (#4104)`,
            JSON.stringify(r) === '{"main":["0.5","1"],"frontMin":1,"patched":"1","compat":["0.2","1",true]}', JSON.stringify(r));
    }
    // #2946, #2952: the camera, the queries and the first elevation requests use the level that the mesh of the ground draws
    // from (one level above the ground tile). The terrain has ridges of about 2 pixels of a tile of level 11, so that each level
    // has other heights. At zoom 12.5 and pitch 60, the ground tile at the center is of level 13, as the tile of MapLibre GL JS
    // there is (#4849), so the height at the center is that of the bilinear read of the tile of level 12. The center has that
    // height when the map is idle (the elevation tiles of level 12 come 800 ms late, and the coarser ones at once), and no
    // elevation tile of a level above 12 is requested: the tiles of the level of the view (13 there) that `demFirst` asked for
    // before are not read. (The map is small: with WebGL in software on a loaded machine, a map of 900 x 700 px with 3D terrain
    // took 10 to more than 30 s to go idle, and one of 300 x 240 px takes 2 to 5 s with the same levels at the center; #5228.)
    {
        // The code of 3D terrain arrives 1.5 s late, so that the requests that the map makes before it has it (`demFirst`) are the same in each run.
        const late = async route => { await new Promise(r => setTimeout(r, 1500)); await route.continue().catch(() => {}); };
        // (A new page: a page that has loaded the code of 3D terrain once does not ask for it again.)
        const fresh = await browser.newPage();
        await fresh.goto(origin + '/dist/map-jr-gl-worker-vertical.js'); // (a page of the demo without a map)
        await fresh.route(/map-jr-gl-(worker-)?dem[-.]/, late);
        const r = await fresh.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), proto = 'level' + renderer;
            const f = (lng, lat) => 800 + 600 * Math.sin(lng * 40) * Math.cos(lat * 37) + 150 * Math.sin(lng * 4000) * Math.cos(lat * 1300);
            const lngAt = (z, x, i) => (x + i / 256) / 2 ** z * 360 - 180, latAt = (z, y, j) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + j / 256) / 2 ** z))) * 180 / Math.PI;
            const asked = new Map();
            mod.addProtocol(proto, async p => {
                const [z, x, y] = p.url.split('://')[1].split('/').map(Number), c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), img = g.createImageData(256, 256);
                asked.set(z, (asked.get(z) ?? 0) + 1);
                // The tiles that the mesh reads at the center come after the coarser ones, so that the center must wait for them (#820, #3056, #2946).
                if (z === 12) await new Promise(r => setTimeout(r, 800));
                for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
                    const q = Math.round((f(lngAt(z, x, i + 0.5), latAt(z, y, j + 0.5)) + 32768) * 256), k = (j * 256 + i) * 4;
                    img.data[k] = q >> 16; img.data[k + 1] = (q >> 8) & 255; img.data[k + 2] = q & 255; img.data[k + 3] = 255;
                }
                g.putImageData(img, 0, 0);
                return {data: await (await fetch(c.toDataURL())).arrayBuffer()};
            });
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:300px;height:240px;z-index:60'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [proto + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 14}}, terrain: {source: 'dem'},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]};
            const center = [8.3, 46.8], map = new mod.Map({container: el, style, center, zoom: 12.5, pitch: 60, renderer, attributionControl: false});
            try {
                await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain: the height at the center and the requested tiles are those of the level that the mesh reads"')), 30000); });
                const atIdle = map.getCenterElevation();
                // The bilinear read of the tile of level 12 at the center, as the mesh reads it.
                const n = 2 ** 12, mx = (center[0] + 180) / 360, my = (1 - Math.log(Math.tan(Math.PI / 4 + center[1] * Math.PI / 360)) / Math.PI) / 2;
                const tx = Math.floor(mx * n), ty = Math.floor(my * n), fx = (mx * n - tx) * 256 - 0.5, fy = (my * n - ty) * 256 - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
                const cl = v => Math.min(255, Math.max(0, v)), H = (i, j) => f(lngAt(12, tx, cl(i) + 0.5), latAt(12, ty, cl(j) + 0.5)); // (a read past the edge of the tile takes the sample on the edge)
                const want = (H(x0, y0) * (1 - ax) + H(x0 + 1, y0) * ax) * (1 - ay) + (H(x0, y0 + 1) * (1 - ax) + H(x0 + 1, y0 + 1) * ax) * ay;
                // The height reaches the value that is wanted (the elevation tile of level 12 is loaded) for up to 10 s.
                let got = null;
                for (let t = 0; t < 50; t++) { got = map.queryTerrainElevation(center); if (got !== null && Math.abs(got - want) < 0.05) break; await new Promise(r => setTimeout(r, 200)); }
                return {got, want, atIdle, requests: [...asked.values()].reduce((a, b) => a + b, 0), levels: Object.fromEntries([...asked].sort((a, b) => a[0] - b[0]))};
            } finally { map.remove(); el.remove(); }
        }, mode);
        await fresh.close();
        check(`[${mode}] 3D terrain: the height at the center and the requested tiles are those of the level that the mesh reads (#2946, #2952)`,
            r.got !== null && Math.abs(r.got - r.want) < 0.05 && Math.abs(r.atIdle - r.want) < 0.5 && Math.max(...Object.keys(r.levels)) <= 12, JSON.stringify(r));
    }
    // #4857: queryTerrainElevation reads the elevation tile that is drawn at the point, as MapLibre GL JS does: with a steep
    // pitch the ground near the horizon is drawn from a coarser level than the center. Each elevation tile here is flat at
    // 10 m times its level, so a height says which level was read. (The same map in MapLibre GL JS gives 100 at the center and
    // 80 near the horizon; before the fix it was 90, the level of a tile that was loaded further up.)
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), proto = 'levels' + renderer;
            mod.addProtocol(proto, async p => {
                const z = +p.url.split('://')[1].split('/')[0], c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), img = g.createImageData(256, 256), q = (z * 10 + 32768) * 256;
                for (let k = 0; k < 256 * 256 * 4; k += 4) { img.data[k] = q >> 16; img.data[k + 1] = (q >> 8) & 255; img.data[k + 2] = q & 255; img.data[k + 3] = 255; }
                g.putImageData(img, 0, 0);
                return {data: await (await fetch(c.toDataURL())).arrayBuffer()};
            });
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:800px;height:600px;z-index:60'}));
            const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [proto + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 512, maxzoom: 12}}, terrain: {source: 'dem'},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ccc'}}]};
            const map = new mod.Map({container: el, style, center: [7.6586, 45.9763], zoom: 12.4, pitch: 75, renderer, attributionControl: false});
            try {
                await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain: queryTerrainElevation near the horizon reads the coarser level"')), 30000); });
                const at = [map.unproject([400, 300]), map.unproject([400, 20])];
                // Read when the coarse and the fine tiles are both loaded (the heights are 100 and 80), for up to 10 s.
                let got = [null, null];
                for (let t = 0; t < 50; t++) { got = at.map(ll => map.queryTerrainElevation(ll)); if (got[0] === 100 && got[1] === 80) break; await new Promise(r => setTimeout(r, 200)); }
                return got;
            } finally { map.remove(); el.remove(); }
        }, mode);
        check(`[${mode}] 3D terrain: queryTerrainElevation near the horizon reads the coarser level that is drawn there (#4857)`, r[0] === 100 && r[1] === 80, JSON.stringify(r));
    }
    // #2954: below the `minzoom` of the terrain source (zoom 3, minzoom 5) no elevation tile is requested and the ground is
    // flat, so the map is idle as soon as its other tiles are drawn. Before, it waited 3 s for a center height that never came.
    // The time to idle of the map with terrain is compared with that of the same map without terrain, made just before it.
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js'), asked = [];
            mod.addProtocol('below' + renderer, async p => { asked.push(p.url); return {data: new ArrayBuffer(0)}; });
            const idleAfter = async terrain => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:60'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['below' + renderer + '://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, minzoom: 5, maxzoom: 12},
                    p: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}}}, ...terrain ? {terrain: {source: 'dem'}} : {},
                    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'f', type: 'fill', source: 'p', paint: {'fill-color': '#0a0'}}]};
                const t0 = performance.now(), map = new mod.Map({container: el, style, center: [0, 0], zoom: 3, pitch: 40, renderer, attributionControl: false});
                try {
                    await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain below the minzoom of its source: idle comes as soon as without terrain"')), 30000); });
                    return {ms: Math.round(performance.now() - t0), elevation: map.getCenterElevation()};
                } finally { map.remove(); el.remove(); }
            };
            // (The first map with terrain loads the code of 3D terrain, which this check does not measure.)
            await idleAfter(true);
            const flat = await idleAfter(false), withTerrain = await idleAfter(true);
            return {flat: flat.ms, terrain: withTerrain.ms, elevation: withTerrain.elevation, asked: asked.length};
        }, mode);
        check(`[${mode}] 3D terrain below the minzoom of its source: idle comes as soon as without terrain, and the center is at sea level (#2954)`,
            r.terrain < r.flat + 1500 && r.elevation === 0 && r.asked === 0, JSON.stringify(r));
    }
    // #1430: on the globe with 3D terrain, project() gives the place where a circle is drawn, and queryRenderedFeatures
    // finds it there. The ground is 3000 m everywhere (before, project() took the place at sea level, 15 px off).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            // The pixels of the canvas, read in the frame that draws them (the canvas keeps no picture after its frame).
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(140,184,0)'; g.fillRect(0, 0, 256, 256); // 3000 m in the terrarium encoding
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:60'}));
            const style = {version: 8, projection: {type: 'globe'}, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 10},
                p: {type: 'geojson', data: {type: 'Point', coordinates: [0.005, 0.003]}}}, terrain: {source: 'dem'},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 15}}]};
            const map = new mod.Map({container: el, style, center: [0, 0], zoom: 11.6, pitch: 60, bearing: 90, renderer, attributionControl: false});
            try {
                await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "the globe with 3D terrain: project() gives the place where a circle is"')), 30000); });
                // (The check waits for the circle itself, for up to 10 s: on a slow machine the frame with it can come later.)
                let n = 0, sx = 0, sy = 0;
                for (let t = 0; t < 50 && n < 100; t++) {
                    await new Promise(r => setTimeout(r, 200));
                    const d = await shot(map, 600, 500); n = 0; sx = 0; sy = 0;
                    for (let y = 0; y < 500; y++) for (let x = 0; x < 600; x++) { const i = (y * 600 + x) * 4; if (d[i] > 200 && d[i + 1] < 80) { n++; sx += x; sy += y; } }
                }
                const p = map.project([0.005, 0.003]);
                return {n, x: Math.round(sx / n), y: Math.round(sy / n), px: Math.round(p.x), py: Math.round(p.y), found: (await map.queryRenderedFeatures(p, {layers: ['c']})).length};
            } finally { map.remove(); el.remove(); }
        }, mode);
        check(`[${mode}] the globe with 3D terrain: project() gives the place where a circle is drawn, and queryRenderedFeatures finds it there (#1430)`,
            r.n > 100 && Math.hypot(r.x - r.px, r.y - r.py) < 6 && r.found === 1, JSON.stringify(r));
    }
    // #1984: on the globe with 3D terrain the area at the pole is drawn, as it is without terrain. The ground is flat
    // (0 m), so the globe covers the same pixels with and without terrain (before, about 2,500 px at the pole were clear).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const red = async terrain => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px;z-index:60'}));
                const style = {version: 8, projection: {type: 'globe'}, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 4}},
                    ...(terrain ? {terrain: {source: 'dem'}} : {}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}]};
                const map = new mod.Map({container: el, style, center: [0, 80], zoom: 1.5, pitch: 30, renderer, attributionControl: false});
                try {
                    await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "the globe with 3D terrain: the area at the pole is drawn"')), 30000); });
                    const d = await shot(map, 500, 400);
                    let n = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 80 && d[i + 3] > 200) n++;
                    return n;
                } finally { map.remove(); el.remove(); }
            };
            return {flat: await red(false), terrain: await red(true)};
        }, mode);
        check(`[${mode}] the globe with 3D terrain: the area at the pole is drawn (#1984)`, r.flat > 50000 && Math.abs(r.terrain - r.flat) < r.flat * 0.01, JSON.stringify(r));
    }
    // #2013: with 3D terrain on flat ground (0 m), fill-translate draws as without terrain: a square across the corner of
    // four tiles is moved 100 px down the screen (anchor viewport, bearing 45, pitch 30, a zoom between levels), whole.
    // Before, the picture of each ground tile moved it by pixels of the picture and along the axes of the map (75 px off).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const blue = async terrain => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px;z-index:60'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 4},
                    sq: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[-6, -6], [6, -6], [6, 6], [-6, 6], [-6, -6]]]}}},
                    ...(terrain ? {terrain: {source: 'dem'}} : {}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f', 'fill-antialias': false, 'fill-translate': [0, 100], 'fill-translate-anchor': 'viewport'}}]};
                const map = new mod.Map({container: el, style, center: [0, 8], zoom: 2.4, bearing: 45, pitch: 30, renderer, attributionControl: false, fadeDuration: 0});
                try {
                    await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain: fill-translate across a tile edge draws as without"')), 30000); });
                    const d = await shot(map, 500, 400);
                    let n = 0, sx = 0, sy = 0;
                    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 200 && d[i] < 60 && d[i + 1] < 60) { n++; sx += (i / 4) % 500; sy += Math.floor(i / 4 / 500); }
                    return {n, x: Math.round(sx / n), y: Math.round(sy / n)};
                } finally { map.remove(); el.remove(); }
            };
            return {flat: await blue(false), terrain: await blue(true)};
        }, mode);
        check(`[${mode}] 3D terrain: fill-translate across a tile edge draws as without terrain, whole and in the same place (#2013)`,
            r.flat.n > 1000 && Math.abs(r.terrain.n - r.flat.n) < r.flat.n * 0.03 && Math.hypot(r.terrain.x - r.flat.x, r.terrain.y - r.flat.y) < 2, JSON.stringify(r));
    }
    // #3093: with 3D terrain on flat ground (0 m), a checkerboard of squares of 4 px is as dark as without terrain (0.349
    // and 0.341). The picture of a ground tile has 1024 pixels a side, as in MapLibre GL JS. With a smaller picture, the
    // antialiased edge of each square was wider on the screen, and the board was darker (0.32).
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d');
            g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, 256, 256); // 0 m in the terrarium encoding
            const squares = [], s = 0.0125;
            for (let i = -56; i < 56; i++) for (let j = -48; j < 48; j++) if ((i + j) & 1) squares.push([[[i * s, j * s], [i * s + s, j * s], [i * s + s, j * s + s], [i * s, j * s + s], [i * s, j * s]]]);
            const dark = async terrain => {
                const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:500px;height:400px;z-index:60'}));
                const style = {version: 8, sources: {dem: {type: 'raster-dem', tiles: [c.toDataURL('image/png')], encoding: 'terrarium', tileSize: 256, maxzoom: 4},
                    sq: {type: 'geojson', data: {type: 'MultiPolygon', coordinates: squares}}},
                    ...(terrain ? {terrain: {source: 'dem'}} : {}), layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}},
                        {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#000'}}]};
                const map = new mod.Map({container: el, style, center: [0, 0], zoom: 7.95, renderer, attributionControl: false, fadeDuration: 0});
                try {
                    await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "3D terrain: a checkerboard of fills is as dark as without terrain"')), 30000); });
                    const d = await shot(map, 500, 400);
                    let sum = 0;
                    for (let i = 0; i < d.length; i += 4) sum += d[i];
                    return Math.round(sum / (d.length / 4) / 255 * 1000) / 1000;
                } finally { map.remove(); el.remove(); }
            };
            return {flat: await dark(false), terrain: await dark(true)};
        }, mode);
        check(`[${mode}] 3D terrain: a checkerboard of fills is as dark as without terrain (#3093)`, r.flat > 0.3 && r.flat < 0.4 && Math.abs(r.terrain - r.flat) < 0.012, JSON.stringify(r));
    }
    // #670: on a tilted map queryRenderedFeatures finds a circle where it is drawn: smaller far from the camera
    // (circle-pitch-scale: map), and an ellipse on the ground with circle-pitch-alignment: map. Both the array and the promise.
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const shot = (map, w, h) => new Promise(r => { map.once('render', () => { const k = Object.assign(document.createElement('canvas'), {width: w, height: h}).getContext('2d'); k.drawImage(map.getCanvas(), 0, 0, w, h); r(k.getImageData(0, 0, w, h).data); }); map.triggerRepaint(); });
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:60'}));
            const out = {};
            try {
                for (const align of ['viewport', 'map']) {
                    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0.02]}}},
                        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'c', type: 'circle', source: 'p', paint: {'circle-color': '#f00', 'circle-radius': 20, 'circle-pitch-alignment': align}}]};
                    const map = new mod.Map({container: el, style, center: [0, 0], zoom: 13, pitch: 70, renderer, attributionControl: false, fadeDuration: 0});
                    try {
                        await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a tilted map: queryRenderedFeatures finds a circle at its drawn edge"')), 30000); });
                        const p = map.project([0, 0.02]), cx = Math.round(p.x), cy = Math.round(p.y);
                        // The drawn half width and half height of the circle, waited for (up to 10 s).
                        let rx = 0, ry = 0;
                        for (let t = 0; t < 50 && !rx; t++) {
                            await new Promise(r => setTimeout(r, 200));
                            const d = await shot(map, 600, 500), red = (x, y) => x >= 0 && y >= 0 && x < 600 && y < 500 && d[(y * 600 + x) * 4] > 200 && d[(y * 600 + x) * 4 + 1] < 120;
                            rx = 0; ry = 0;
                            while (red(cx + rx + 1, cy)) rx++;
                            while (red(cx, cy - ry - 1)) ry++;
                        }
                        const at = (x, y) => { const now = map.queryRenderedFeatures([x, y], {layers: ['c']}); return now.then(f => [now.length, f.length]); };
                        out[align] = {rx, ry, inX: await at(cx + rx - 2, cy), outX: await at(cx + rx + 3, cy), inY: await at(cx, cy - ry + 2), outY: await at(cx, cy - ry - 3)};
                    } finally { map.remove(); }
                }
            } finally { el.remove(); }
            return out;
        }, mode);
        const ok = o => o && o.rx > 3 && o.rx < 17 && [o.inX, o.inY].every(v => v.join() === '1,1') && [o.outX, o.outY].every(v => v.join() === '0,0');
        check(`[${mode}] a tilted map: queryRenderedFeatures finds a circle at its drawn edge and not outside it, for both circle-pitch-alignment values (#670)`,
            ok(r.viewport) && ok(r.map) && r.map.ry < r.map.rx - 2, JSON.stringify(r));
    }
    // #670: on a steep map a circle query with a box that reaches into the sky does not throw, does not return a circle
    // behind the camera or beyond the horizon, and still returns the circle under the point.
    {
        const r = await page.evaluate(async renderer => {
            const mod = await import('/dist/map-jr-gl-maplibre-compat.js');
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:60'}));
            const out = {};
            try {
                for (const align of ['viewport', 'map']) for (const pitch of [80, 85]) {
                    const pt = (id, lat) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates: [0, lat]}});
                    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [pt(1, 0), pt(2, -0.5), pt(3, 30)]}}},
                        layers: [{id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 20, 'circle-pitch-alignment': align}}]};
                    const map = new mod.Map({container: el, style, center: [0, 0], zoom: 13, pitch, maxPitch: 85, renderer, attributionControl: false, fadeDuration: 0});
                    try {
                        await new Promise((r, j) => { map.once('idle', r); setTimeout(() => j(new Error('no idle within 30 s before the check "a steep map: a circle query with a box in the sky returns no circle"')), 30000); });
                        const ids = async q => { const now = q(); const f = await now; return [now.map(f => f.id).sort().join(), f.map(f => f.id).sort().join()]; };
                        const p = map.project([0, 0]);
                        out[align + pitch] = {sky: await ids(() => map.queryRenderedFeatures([[0, 0], [600, 40]], {layers: ['c']})),
                            near: await ids(() => map.queryRenderedFeatures([p.x, p.y], {layers: ['c']}))};
                    } catch (e) { out[align + pitch] = String(e); } finally { map.remove(); }
                }
            } finally { el.remove(); }
            return out;
        }, mode);
        check(`[${mode}] a steep map: a circle query with a box in the sky returns no circle behind the camera or beyond the horizon, and finds the circle under the point (#670)`,
            Object.keys(r).length === 4 && Object.values(r).every(o => o.sky?.join() === ',' && o.near?.join() === '1,1'), JSON.stringify(r));
    }
    // #5279: on steep 3D terrain, a query of the whole view finds the icons without text that MapLibre GL JS finds. (The elevation has one
    // tile for a large area, so the ground has long slopes. An icon at the edge of the view can be in one of the two results.)
    {
        const r = await page.evaluate(async renderer => {
            const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'), out = {};
            for (let y = 0; y < 256; y++) { const h = 32768 + 100 * Math.min(y, 256 - y); g.fillStyle = `rgb(${h >> 8},${h & 255},0)`; g.fillRect(0, y, 256, 1); }
            const dem = c.toDataURL('image/png');
            for (const [name, camera] of Object.entries({north: {center: [0.044, 10.04], zoom: 12, pitch: 85}, east: {center: [0.044, 10.065], zoom: 11.5, pitch: 85, bearing: 90}})) {
                const features = [], found = {};
                for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) features.push({type: 'Feature', properties: {n: `${i}/${j}`}, geometry: {type: 'Point', coordinates: [camera.center[0] + i * 0.0049, camera.center[1] + j * 0.0049]}});
                for (const lib of ['ml', 'ours']) {
                    const mod = await import(lib === 'ml' ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
                    if (lib === 'ml') mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
                    const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:-2000px;top:0;width:800px;height:600px'}));
                    const m = new mod.Map({container: el, ...lib === 'ml' ? {} : {renderer}, ...camera, maxPitch: 85, attributionControl: false, fadeDuration: 0, style: {version: 8, terrain: {source: 'dem'},
                        sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}, dem: {type: 'raster-dem', encoding: 'terrarium', tileSize: 512, maxzoom: 8, tiles: [dem]}}, layers: [{id: 'p', type: 'symbol', source: 'p', layout: {'icon-image': 'dot', 'icon-allow-overlap': true}}]}});
                    m.once('style.load', () => { m.addImage('dot', {width: 12, height: 12, data: new Uint8Array(576).fill(200)}); });
                    await new Promise(r => { m.once('idle', r); setTimeout(r, 15000); });
                    found[lib] = await Promise.resolve(m.queryRenderedFeatures({layers: ['p']})).then(l => l.map(f => f.properties.n), e => [String(e)]);
                    if (lib === 'ours') found.x = Object.fromEntries(features.map(f => [f.properties.n, Math.round(m.project(f.geometry.coordinates).x)]));
                    m.remove(); el.remove();
                }
                const only = (a, b) => a.filter(n => !b.includes(n) && !(found.x[n] < 15 || found.x[n] > 785));
                out[name] = {ml: found.ml.length, ours: found.ours.length, missing: only(found.ml, found.ours).slice(0, 5), more: only(found.ours, found.ml).slice(0, 5)};
            }
            return out;
        }, mode);
        check(`[${mode}] steep 3D terrain: queryRenderedFeatures finds the icons that MapLibre GL JS finds (#5279)`,
            Object.values(r).every(o => o.ml > 300 && !o.missing.length && !o.more.length), JSON.stringify(r));
    }
}
