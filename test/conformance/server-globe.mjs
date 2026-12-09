// Compares the first view of a globe that the server render writes (dist/server.js) with the map in Chromium (#3216).
//   node test/conformance/server-globe.mjs [out-dir] [--public]      (needs pnpm build; no demo server)
// Each view is drawn by the map (dist/map-jr-gl-standalone.js) and as the SVG of `renderToSVG`, which Chromium draws
// too. The number of a view is the percentage of pixels whose colors differ by more than 32 of 255 in a channel. The
// SVG of the same view in Mercator is measured too: the globe of the server must not be farther from the map than Mercator,
// by more than MARGIN points. The run fails when a view differs by more than LIMIT percent or Mercator is nearer than the
// globe by more than MARGIN. The images go
// into out-dir (default .cache/server-globe): <view>-map.png, <view>-server.png and <view>-mercator.png.
// The views of a style of GeoJSON need no network. --public adds views of the style of demotiles.maplibre.org, whose
// labels differ between the two (glyph files in the map, a font of the system in the SVG): they have no limit.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {launch} from '../launch.mjs';

const root = path.resolve(import.meta.dirname, '../..'), out = process.argv.slice(2).find(a => !a.startsWith('--')) ?? path.join(root, '.cache/server-globe');
const LIMIT = 3, W = 600, H = 400;
// From zoom 8 on, the globe and Mercator of the server are within a pixel of each other, and their numbers differ only by
// the rounding along the edges of a line: at zoom 10 with pitch 60 the line of the globe, which curves, steps down by a
// quarter of a pixel at x = 542, where the line of Mercator stays straight, and that is 116 pixels, or 0.03 points
// (#3404). Most of the difference of both from the map there is the map's line, which the pitch makes 1.5 px wide and
// which MapLibre GL JS draws at the same place. MARGIN (0.1 points, 240 pixels) allows that rounding, and it is less than
// an eighth of the smallest gap of a view where the globe matters (zoom 5: 0.72 against 1.55).
const MARGIN = 0.1;
const box = (w, s, e, n) => [[[w, s], [e, s], [e, n], [w, n], [w, s]]];
const style = {
    version: 8, projection: {type: 'globe'},
    sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {k: 'land'}, geometry: {type: 'Polygon', coordinates: box(-170, -60, 170, 60)}},
        {type: 'Feature', properties: {k: 'area'}, geometry: {type: 'Polygon', coordinates: box(-10, 35, 40, 60)}},
        {type: 'Feature', properties: {k: 'area'}, geometry: {type: 'Polygon', coordinates: box(5, 42, 12, 48)}},
        {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-179, 0], [-90, 0], [0, 0], [90, 0], [179, 0]]}},
        {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0, -80], [0, 80]]}},
        {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0, 45], [20, 45]]}},
        {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 10]}},
        {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [8, 45]}},
        {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [180, 0]}},
    ]}}},
    layers: [
        {id: 'background', type: 'background', paint: {'background-color': '#bcd'}},
        {id: 'land', type: 'fill', source: 'g', filter: ['==', ['get', 'k'], 'land'], paint: {'fill-color': '#9c9'}},
        {id: 'area', type: 'fill', source: 'g', filter: ['==', ['get', 'k'], 'area'], paint: {'fill-color': '#c33'}},
        {id: 'line', type: 'line', source: 'g', filter: ['==', ['geometry-type'], 'LineString'], paint: {'line-color': '#00f', 'line-width': 4}},
        {id: 'point', type: 'circle', source: 'g', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-radius': 8, 'circle-color': '#f0f'}},
    ],
};
const views = [['zoom-1', style, {center: [0, 20], zoom: 1}], ['zoom-5', style, {center: [8, 45], zoom: 5}], ['atmosphere', {...style, sky: {'atmosphere-blend': 0.8}}, {center: [0, 20], zoom: 1}],
    // (With pitch, the circle of the horizon passes behind the camera from zoom 6 on: the ground must stay out of the sky.)
    ['zoom-6-pitch-60', style, {center: [8, 45], zoom: 6, pitch: 60}], ['zoom-8-pitch-30', style, {center: [8, 45], zoom: 8, pitch: 30}],
    ['zoom-10-pitch-60', style, {center: [8, 45], zoom: 10, pitch: 60}]];
if (process.argv.includes('--public')) {
    const demo = {...await (await fetch('https://demotiles.maplibre.org/style.json')).json(), projection: {type: 'globe'}};
    views.push(['demotiles-zoom-1', demo, {center: [-60, 10], zoom: 1}, Infinity], ['demotiles-zoom-5', demo, {center: [10, 50], zoom: 5}, Infinity],
        ['demotiles-pitch', demo, {center: [100, 40], zoom: 1.5, pitch: 40, bearing: 30}, Infinity]);
}

const {renderToSVG} = await import(path.join(root, 'dist/server.js'));
const browser = await launch(), page = await browser.newPage({viewport: {width: W, height: H}});
await page.route('http://map.test/**', route => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file) return route.fulfill({contentType: 'text/html', body: `<body style="margin:0"><div id="map" style="width:${W}px;height:${H}px"></div></body>`});
    return route.fulfill({contentType: 'text/javascript', body: readFileSync(path.join(root, 'dist', path.basename(file)))});
});
page.on('console', m => console.log('page:', m.text()));
await page.goto('http://map.test/');
mkdirSync(out, {recursive: true});
// The pixels of a PNG (base64) over white, as RGBA, read in the page. (The map is transparent off the globe, and its page is white.)
const pixels = png => page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, img.width, img.height); g.drawImage(img, 0, 0);
    return [...g.getImageData(0, 0, img.width, img.height).data];
}, png.toString('base64'));
// The SVG drawn by Chromium over the color of the page (white, as the map's page is).
const drawSVG = async svg => {
    const p = await browser.newPage({viewport: {width: W, height: H}});
    await p.setContent(`<body style="margin:0;background:#fff">${svg}</body>`);
    const png = await p.screenshot(); await p.close(); return png;
};
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(...[0, 1, 2].map(k => Math.abs(a[i + k] - b[i + k]))) > 32) n++; return +(n / (a.length / 4) * 100).toFixed(2); };

let failed = false;
for (const [name, style, view, limit = LIMIT] of views) {
    const map = await page.evaluate(async ({style, view}) => {
        const {createMap} = await import('http://map.test/map-jr-gl-standalone.js');
        const el = document.getElementById('map'); el.replaceChildren();
        const m = createMap(el, {style, view, attribution: false});
        await m.once('idle');
        const blob = await m.toBlob(), bytes = new Uint8Array(await blob.arrayBuffer());
        m.destroy?.();
        let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
        return btoa(bin);
    }, {style, view});
    const mapPng = Buffer.from(map, 'base64');
    const globe = await drawSVG((await renderToSVG({style, ...view, width: W, height: H})).svg);
    const flat = await drawSVG((await renderToSVG({style: {...style, projection: {type: 'mercator'}}, ...view, width: W, height: H})).svg);
    writeFileSync(path.join(out, `${name}-map.png`), mapPng); writeFileSync(path.join(out, `${name}-server.png`), globe); writeFileSync(path.join(out, `${name}-mercator.png`), flat);
    const m = await pixels(mapPng), g = diff(m, await pixels(globe)), f = diff(m, await pixels(flat));
    const ok = g <= limit && g <= f + MARGIN;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: the server's globe differs from the map in ${g}% of the pixels, its Mercator in ${f}%${limit < Infinity ? ` (limit ${limit}%)` : ''}`);
}
await browser.close();
console.log(`images: ${out}`);
process.exit(failed ? 1 : 0);
