// The checks that compare what the globe draws (fills, buildings, 3D terrain) with MapLibre GL JS or with the ground that
// must be covered. test/interact.mjs runs them in each renderer (see docs/development.md).
import {check} from './setup.mjs';

/**
 * Draws a view of `width` by `height` pixels (300 by default) in this library and in MapLibre GL JS of `node_modules`, and
 * gives the pixels of each that have the color `color` within 3 levels (`mjr`, `ml`), those that MapLibre GL JS has
 * and this library has not (`missing`), and those that differ by more than 2 levels (`off`). `only: 'mjr'` draws this library alone.
 */
const pair = (page, mode, view) => page.evaluate(async ({mode, view: {width = 300, height = 300, color, only, sources = {}, layers, projection = 'vertical-perspective', terrain, ...options}}) => {
    const draw = async lib => {
        const ml = lib === 'ml', mod = await import(ml ? '/ml/maplibre-gl.mjs' : '/dist/map-jr-gl-maplibre-compat.js');
        if (ml) mod.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:fixed;left:0;top:0;width:${width}px;height:${height}px;z-index:1000;background:#fff`}));
        const map = new mod.Map({container: el, attributionControl: false, fadeDuration: 0, maxPitch: 85, pixelRatio: 1, ...ml ? {canvasContextAttributes: {preserveDrawingBuffer: true}} : {renderer: mode}, ...options,
            style: {version: 8, projection: {type: projection}, ...terrain && {terrain}, sources: structuredClone(sources), layers: structuredClone(layers)}});
        try {
            await new Promise((r, no) => { map.once('idle', r); setTimeout(() => no(new Error(`${lib}: no idle in 30 s`)), 30000); });
            const bmp = await createImageBitmap(ml ? map.getCanvas() : await map.toBlob()), c = Object.assign(document.createElement('canvas'), {width, height}).getContext('2d');
            c.drawImage(bmp, 0, 0);
            return c.getImageData(0, 0, width, height).data;
        } finally { map.remove(); el.remove(); }
    };
    const a = await draw('mjr'), b = only ? a : await draw('ml'), out = {mjr: 0, ml: 0, missing: 0, off: 0};
    const has = (p, i) => !!color && color.every((v, k) => Math.abs(p[i + k] - v) <= 3);
    for (let i = 0; i < a.length; i += 4) {
        const x = has(a, i), y = has(b, i);
        out.mjr += x; out.ml += y; out.missing += y && !x; out.off += [0, 1, 2, 3].some(k => Math.abs(a[i + k] - b[i + k]) > 2);
    }
    return out;
}, {mode, view}).catch(e => ({error: String(e)}));
/** A square of GeoJSON around a place, `d` degrees to each side. */
const squareAt = ([x, y], d) => ({type: 'geojson', data: {type: 'Polygon', coordinates: [[[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d], [x - d, y - d]]]}});

export default async function globeDrawing({page, mode}) {
    // #5311: a building on the globe has the color of MapLibre GL JS: the distance of the light (1.15) does not count there.
    {
        const building = [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'x', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-color': '#c0a080', 'fill-extrusion-height': 100}}];
        const roofs = [], center = [8, 47];
        for (const pitch of [0, 60]) roofs.push(await pair(page, mode, {center, zoom: 15, pitch, bearing: 20, sources: {s: squareAt(center, 0.5)}, layers: building, color: [186, 156, 127]}));
        check(`[${mode}] the globe: a building has the color of MapLibre GL JS (#5311)`, roofs.every(r => r.ml > 80000 && r.off === 0), JSON.stringify(roofs));
    }
    // A `fill` of the world covers the ground.
    const world = maxzoom => ({type: 'geojson', maxzoom, data: {type: 'Polygon', coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]]}});
    const field = [{id: 'bg', type: 'background', paint: {'background-color': '#f0f'}}, {id: 'field', type: 'fill', source: 'w', paint: {'fill-color': '#4a8f4a'}}], green = [0x4a, 0x8f, 0x4a];
    // #5306: next to the antimeridian, both sides are drawn while the projection changes to Mercator.
    {
        const mixed = ['interpolate', ['linear'], ['zoom'], 0, 'mercator', 30, 'vertical-perspective'], sides = [];
        for (const [zoom, lng, projection] of [[14, -179.9999, mixed], [11.5, 179.9999, 'globe']])
            sides.push(await pair(page, mode, {center: [lng, 0.001], zoom, projection, sources: {w: world(18)}, layers: field, color: green}));
        check(`[${mode}] the globe: a fill is drawn on both sides of the antimeridian during the change to Mercator (#5306)`, sides.every(r => r.ml === 90000 && r.mjr === 90000), JSON.stringify(sides));
    }
    // #5305: a tile of a low zoom at a high zoom of the map is much larger than the view, and its triangles go behind the camera.
    {
        const views = [];
        for (const [maxzoom, zoom, pitch, center] of [[14, 22, 85, [8.5417, 47.3769]], [12, 21, 60, [8.5417, 47.3769]], [10, 20, 60, [20, 84.9]]])
            views.push(await pair(page, mode, {center, zoom, pitch, maxZoom: 24, width: 500, height: 400, sources: {w: world(maxzoom)}, layers: field, color: green}));
        check(`[${mode}] vertical-perspective: a large fill of a source with a low maxzoom covers the ground at zoom 20 to 22 (#5305)`, views.every(r => r.ml > 100000 && r.missing < 5), JSON.stringify(views));
    }
    // #5300: neighbor tiles of a fill meet with no pixel of the background between them, also where their levels differ.
    {
        const gaps = [], flat = [{id: 'bg', type: 'background', paint: {'background-color': '#f0f'}}, {id: 'field', type: 'fill', source: 'w', paint: {'fill-color': '#4a8f4a', 'fill-antialias': false}}];
        // (In each of these views the ground fills the screen.)
        for (const [zoom, pitch, center] of [[4, 0, [180, 80]], [7, 0, [20, 40]], [7, 50, [20, 40]], [14.3, 60, [8.5417, 47.3769]], [16.3, 60, [8.5417, 47.3769]], [20.3, 60, [8.5417, 47.3769]]])
            gaps.push(await pair(page, mode, {center, zoom, pitch, maxZoom: 24, width: 800, height: 600, bearing: zoom * 7 % 50, only: 'mjr', sources: {w: world(14)}, layers: flat, color: green}));
        check(`[${mode}] vertical-perspective: a fill has no gaps between its tiles from zoom 4 to 20 (#5300)`, gaps.every(r => r.mjr === 480000), JSON.stringify(gaps));
    }
    // #5301: 3D terrain at the Dead Sea (-400 m) and at 3,000 m is drawn at a high zoom, with tiles of the level of the zoom.
    {
        const views = [], center = [35.5, 31.5], ground = [{id: 'bg', type: 'background', paint: {'background-color': '#cca'}}, {id: 'field', type: 'fill', source: 's', paint: {'fill-color': '#4a8f4a'}}];
        for (const [height, zoom, pitch] of [[-400, 16, 60], [-400, 18, 0], [-400, 18, 60], [3000, 18, 60]]) {
            // (Elevation tiles of one color: the height plus 32768, in the terrarium encoding.)
            const dem = await page.evaluate(h => { const c = Object.assign(document.createElement('canvas'), {width: 256, height: 256}), g = c.getContext('2d'); g.fillStyle = `rgb(${h + 32768 >> 8}, ${h + 32768 & 255}, 0)`; g.fillRect(0, 0, 256, 256); return c.toDataURL(); }, height);
            views.push(await pair(page, mode, {center, zoom, pitch, maxZoom: 24, terrain: {source: 'd', exaggeration: 1}, sources: {d: {type: 'raster-dem', tiles: [dem], encoding: 'terrarium', tileSize: 256, maxzoom: 14}, s: squareAt(center, 20 / 2 ** zoom)}, layers: ground, color: [0xcc, 0xcc, 0xaa]}));
        }
        check(`[${mode}] vertical-perspective: 3D terrain below sea level and far above it is drawn at zoom 16 to 18, as in MapLibre GL JS (#5301)`,
            views.every(r => r.ml > 80000 && r.missing < 100 && r.off < 900), JSON.stringify(views));
    }
}
