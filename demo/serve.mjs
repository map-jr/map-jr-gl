/** Demo server: client-only page, server-rendered page with hydration, and a caching tile proxy. */
import http from 'node:http';
import https from 'node:https';
import {networkInterfaces} from 'node:os';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {existsSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import makeStyle from './style.mjs';
import {markers, images, view, asSpec} from './markers.mjs';
import {shield} from './shields.mjs';
import {renderToSVG, renderToImage} from '../dist/server.js';
import {Renderer} from '@takumi-rs/core';
import {survive} from '../scripts/undici-assert.mjs';

const rasteriser = new Renderer();

// An upstream fetch can fail inside Node's undici with an assertion thrown from a socket event, which no `try` around
// the fetch catches (#880, #2289). The server logs that one error and goes on, so that one bad answer of the tile host
// does not end a test run. Any other uncaught error ends the server with code 1 (#2331).
survive('demo');

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port = +(process.env.PORT || 8080), origin = `http://localhost:${port}`;
const cache = path.join(root, '.cache/tiles');
const caFile = process.env.HTTPS_CA || (process.env.HTTPS_CERT ? path.join(path.dirname(process.env.HTTPS_CERT), 'ca.crt') : null);
const tilejson = await (await fetch('https://tiles.openfreemap.org/planet')).json();
const style = makeStyle(`${origin}/tiles/{z}/{x}/{y}.pbf`, tilejson.attribution);

async function tile(z, x, y) {
    const file = path.join(cache, `${z}-${x}-${y}.pbf`);
    try { return await readFile(file); } catch {}
    const res = await fetch(tilejson.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y));
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    await mkdir(cache, {recursive: true});
    await writeFile(file, buf);
    return buf;
}

const page = (body, head = '') => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Map Jr. GL demo</title>${head}<style>html,body{margin:0;height:100%;font-family:system-ui,sans-serif}#map{position:absolute;inset:0}
#hud{position:absolute;left:8px;top:8px;z-index:2;background:#fff;padding:6px 10px;border-radius:6px;font-size:12px;box-shadow:0 1px 4px #0003}</style></head>
<body>${body}</body></html>`;

const stylesClient = `<script type="module">
import {createMap} from '/dist/map-jr-gl.js';
import {navigation, styles} from '/dist/controls.js';
const q = new URLSearchParams(location.search), base = 'https://styles.map-jr.org/1/';
// (Elevation flat and Radar use one style with other terrain or global state, #1505.)
const entries = [{label: 'Elevation', style: base + 'elevation.json'}, {label: 'Elevation flat', style: base + 'elevation.json', terrain: null},
  {label: 'Elevation zero', style: base + 'elevation-zero.json'}, {label: 'Radar', style: base + 'elevation-radar.json', globalState: {relief: false}}].map(e => ({...e, colorSchemes: true}));
entries.push({label: 'Positron and Dark', style: {light: base + 'openfreemap-positron.json', dark: base + 'openfreemap-dark.json'}});
const hud = document.getElementById('hud');
const map = window.map = createMap('map', {style: entries[0].style, initialView: {center: [8.33, 47.03], zoom: 11}, renderer: q.get('renderer') || undefined,
  controls: [styles({entries, onStyleChange: e => { hud.textContent = 'style: ' + e.label; }}), navigation()]});
map.state.subscribe(s => s.renderer, r => { if (r) hud.textContent = 'renderer: ' + r; });
</script>`;
const client = (q) => `<script type="module">
// ?standalone loads the single-file build (worker embedded); ?from=<origin> loads the library from another origin, as a CDN would serve it.
const params = new URLSearchParams(location.search);
const {Map, Popup, NavigationControl, ScaleControl} = await import((params.get('from') ?? '') + (params.has('standalone') ? '/dist/map-jr-gl-maplibre-compat-standalone.js' : '/dist/map-jr-gl-maplibre-compat.js'));
import {markers, view, photos, manyMarkers, addImages, addMarkers} from '/demo/markers.mjs';
import {shield} from '/demo/shields.mjs';
const q = new URLSearchParams(location.search);
const map = window.map = new Map({container: 'map', style: q.get('style') || ('/style.json' + (q.has('local') ? '?local' : '')), ...view,
  ...(q.has('zoom') ? {zoom: +q.get('zoom')} : {}), ...(q.has('bearing') ? {bearing: +q.get('bearing')} : {}), ...(q.has('pitch') ? {pitch: +q.get('pitch'), maxPitch: Math.max(60, +q.get('pitch'))} : {}),
  ...(q.has('center') ? {center: q.get('center').split(',').map(Number)} : {}), renderer: q.get('renderer') || 'auto', antialias: q.has('msaa'),
  // Styles naming Open Sans get the real font; it loads on the rendering thread, so it works with worker rendering.
  // (One variable font file for each style gives every weight; the checks of test/interact.mjs measure labels in it. The files
  // are those of a pinned npm package: jsDelivr answered some requests of CI with a challenge, and its version "latest" changed.)
  fonts: q.has('nofonts') ? {} : Object.fromEntries(['Light', 'Regular', 'Medium', 'Semibold', 'Bold', 'Extrabold'].flatMap(w => ['normal', 'italic'].map(style =>
    ['Open Sans ' + w + (style === 'italic' ? ' Italic' : ''), location.origin + '/fonts/open-sans-latin-wght-' + style + '.woff2'])))});
// ?sky draws the sky of the style specification with its default colours (for a look at a pitch above about 64).
if (q.has('sky')) map.on('style.load', () => map.setSky({'sky-color': '#88c6fc', 'horizon-color': '#ffffff', 'sky-horizon-blend': 0.8}));
map.setMissingStyleImageResolver(id => { const s = shield(id); if (s) return map.addImage(id, s.svg, s); });
if (!q.has('nocontrols')) map.addControl(new NavigationControl()).addControl(new ScaleControl(), 'bottom-left');
// The markers are symbol layers with an image that is an SVG template. The pointer over a pin sets the state "hover"
// of its feature, and the template gets its stroke from that state.
const hover = ['boolean', ['feature-state', 'hover'], false];
addImages(map);
window.addMarkers = addMarkers; // (for the benchmark scripts, which add marker layers to this page)
map.once('load', () => {
  if (!q.has('nomarkers')) addMarkers(map, markers, {'icon-image': ['image', 'pin', {params: {stroke: ['case', hover, '#222', '#fff'], strokeWidth: ['case', hover, 3, 1.5]}}]});
  // ?photos adds markers with a photograph inside the SVG; ?markers=50000 adds that many pins to pan around.
  if (q.has('photos')) addMarkers(map, photos);
  if (q.has('markers')) { const t0 = performance.now(); addMarkers(map, manyMarkers(+q.get('markers'))); window.manyMs = performance.now() - t0; }
});
const hud = document.getElementById('hud');
let stats = '';
const show = () => hud.textContent = 'renderer: ' + map.renderer + ' | zoom ' + map.getZoom().toFixed(2) + stats + (map.loaded() ? '' : ' | loading');
map.on('stats', e => { stats = ' | ' + e.fps.toFixed(0) + ' fps, ' + e.frameMs.toFixed(1) + ' ms/frame'; show(); });
map.on('move', show); map.on('load', () => { show(); window.mapLoaded = true; window.loadedAt = performance.now(); }); map.on('idle', () => window.mapIdle = (window.mapIdle || 0) + 1);
let over = null;
const setHover = id => {
  if (over !== null) map.setFeatureState({source: 'places', id: over}, {hover: false});
  if ((over = id) !== null) map.setFeatureState({source: 'places', id}, {hover: true});
  map.getCanvas().style.cursor = id === null ? '' : 'pointer';
};
map.on('mousemove', 'places', e => { if (e.features[0].id !== over) setHover(e.features[0].id); });
map.on('mouseleave', 'places', () => setHover(null));
map.on('click', async e => {
  // A click on a pin: a popup points at the pin, above it.
  const pins = await map.queryRenderedFeatures(e.point, {layers: ['places', 'photos'].filter(id => map.getLayer(id))});
  if (pins.length) {
    const {properties, geometry} = pins[0];
    window.lastMarkerClick = properties.label;
    hud.textContent = 'clicked marker ' + (properties.label ?? properties.name);
    const body = document.createElement('div');
    body.innerHTML = '<strong></strong><div style="color:#666;margin-top:2px"></div>';
    body.firstChild.textContent = properties.name ?? 'Marker ' + properties.label;
    body.lastChild.textContent = geometry.coordinates.map(v => v.toFixed(4)).join(', ');
    window.popup?.remove();
    window.popup = new Popup({offset: {bottom: [0, -46], top: [0, 4]}}).setLngLat(geometry.coordinates).setDOMContent(body).addTo(map);
    return;
  }
  const [features, elevation] = await Promise.all([map.queryFeatures(e.lngLat, {sources: Object.keys(map.getStyle().sources)}), map.queryElevation(e.lngLat).catch(() => null)]);
  hud.textContent = (elevation === null ? '' : elevation.toFixed(0) + ' m | ') + features.map(f => f.sourceLayer + (f.properties.name ? ' "' + f.properties.name + '"' : '')).join(', ');
});
map.on('error', e => { (window.mapErrors ||= []).push(String(e.error?.message || e.error)); });
</script>`;

async function handle(req, res) {
    const url = new URL(req.url, origin);
    // no-store: the demo should always run the code that is on disk, never a cached copy from before a rebuild.
    const send = (status, type, body, extra = {}) => { res.writeHead(status, {'content-type': type, 'access-control-allow-origin': '*', 'cache-control': 'no-store', ...extra}); res.end(body); };
    try {
        const t = /^\/tiles\/(\d+)\/(\d+)\/(\d+)\.pbf$/.exec(url.pathname);
        if (t) {
            // ?etag serves the tile with an ETag that expires after 1 s, and answers a request that names it with
            // 304, as a tile server does (a check of test/interact.mjs reloads an unchanged tile this way, #2136).
            const etag = url.searchParams.has('etag') && `"${t.slice(1).join('-')}"`;
            if (etag && req.headers['if-none-match'] === etag) { res.writeHead(304, {'access-control-allow-origin': '*', 'cache-control': 'max-age=1', etag}); return res.end(); }
            // ?delay=<ms> holds the answer for that long. The tile workers' requests meet it too, which `page.route` of
            // Playwright does not catch (#4467). `/style.json?delay=<ms>` puts it on each tile URL of the style.
            const delay = Math.min(+url.searchParams.get('delay') || 0, 60000);
            if (delay > 0) await new Promise(r => setTimeout(r, delay));
            const buf = await tile(t[1], t[2], t[3]);
            if (etag && buf) return send(200, 'application/x-protobuf', buf, {'cache-control': 'max-age=1', etag, 'access-control-expose-headers': 'etag'});
            return buf ? send(200, 'application/x-protobuf', buf, {'cache-control': 'max-age=3600'}) : send(204, 'text/plain', '');
        }
        // ?local labels places in their local script instead of English, to exercise non-Latin text.
        // (The tile URLs name the host that the page came through, so that a phone sees the tiles through a tunnel too.)
        if (url.pathname === '/style.json') return send(200, 'application/json', JSON.stringify(style).replaceAll('.pbf"', url.searchParams.has('delay') ? `.pbf?delay=${+url.searchParams.get('delay') || 0}"` : '.pbf"').replaceAll(origin, req.headers.host ? `${req.headers['x-forwarded-proto'] ?? (req.socket.encrypted ? 'https' : 'http')}://${req.headers.host}` : origin).replaceAll(url.searchParams.has('local') ? '["get","name:en"],' : '\u0000', ''));
        // The experiment of #1870 (animations in the renderer): a location dot with a simulated GPS.
        if (url.pathname === '/animation') return send(200, 'text/html', await readFile(path.join(root, 'demo/animation.html')));
        if (url.pathname === '/bench') return send(200, 'text/html', await readFile(path.join(root, 'demo/bench.html')));
        // The look of the controls of the main API, to compare live (#541).
        if (url.pathname === '/controls-preview.html') return send(200, 'text/html', await readFile(path.join(root, 'demo/controls-preview.html')));
        // The public certificate of the local authority of scripts/local-ca.mjs, for a phone to install (never a key).
        if (caFile && (url.pathname === '/ca.crt' || url.pathname === '/ca.mobileconfig')) {
            const file = url.pathname === '/ca.crt' ? caFile : caFile.replace(/\.crt$/, '.mobileconfig');
            if (!existsSync(file)) return send(404, 'text/plain', 'Not found');
            return send(200, url.pathname === '/ca.crt' ? 'application/x-x509-ca-cert' : 'application/x-apple-aspen-config', await readFile(file),
                {'content-disposition': `attachment; filename="map-jr-dev-ca.${url.pathname === '/ca.crt' ? 'crt' : 'mobileconfig'}"`});
        }
        // The web font of the demo page (see `fonts` in `client`).
        if (/^\/fonts\/open-sans-latin-wght-(normal|italic)\.woff2$/.test(url.pathname)) return send(200, 'font/woff2', await readFile(path.join(root, 'node_modules/@fontsource-variable/open-sans/files', path.basename(url.pathname))));
        // MapLibre GL JS itself, for the side-by-side benchmark page.
        if (url.pathname.startsWith('/ml/')) {
            const file = path.join(root, 'node_modules/maplibre-gl/dist', path.basename(url.pathname));
            if (!existsSync(file)) return send(404, 'text/plain', 'Not found');
            return send(200, file.endsWith('.css') ? 'text/css' : 'text/javascript', await readFile(file));
        }
        // The static pages that `pnpm site` builds into site-dist/: the harness page of the examples at /site/examples/run.html,
        // and the benchmark page at /site/bench/ (a folder is its index.html), as the docs site publishes it.
        if (url.pathname.startsWith('/site/')) {
            const file = path.join(root, 'site-dist', path.normalize(url.pathname.slice(6).replace(/\/$/, '/index.html')));
            if (!file.startsWith(path.join(root, 'site-dist'))) return send(403, 'text/plain', 'Forbidden');
            // A folder without its slash (/site/bench) goes to the folder, whose relative URLs need the slash.
            if (!existsSync(file)) return send(404, 'text/plain', 'Not found');
            if (!url.pathname.endsWith('/') && statSync(file).isDirectory()) { res.writeHead(302, {location: url.pathname + '/' + url.search}); return res.end(); }
            const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.css': 'text/css'};
            return send(200, types[path.extname(file)] ?? 'application/octet-stream', await readFile(file));
        }
        // /?styles is a map of the main API with the control styles() (#1504) and five entries, each with a light and a dark form (#1505, #1506); ?renderer=main or
        // ?renderer=worker chooses the renderer.
        if (url.pathname === '/' && url.searchParams.has('styles')) return send(200, 'text/html', page(`<div id="map"></div><div id="hud"></div>${stylesClient}`));
        if (url.pathname === '/') return send(200, 'text/html', page(`<div id="map"></div><div id="hud"></div>${client()}`));
        if (url.pathname === '/map.jpg') {
            const q = url.searchParams, ratio = +(q.get('ratio') || 1);
            const {image, contentType} = await renderToImage({style, ...view, zoom: +(q.get('zoom') || view.zoom), bearing: +(q.get('bearing') || 0),
                width: +(q.get('w') || 1000), height: +(q.get('h') || 700), resolveImage: shield, images, ...(q.has('nomarkers') ? {} : asSpec(markers)), rasteriser, pixelRatio: ratio});
            return send(200, contentType, image, {'cache-control': 'max-age=3600'});
        }
        if (url.pathname === '/ssr' || url.pathname === '/ssr.svg' || url.pathname === '/static') {
            const width = +(url.searchParams.get('w') || 1000), height = +(url.searchParams.get('h') || 700);
            const zoom = +(url.searchParams.get('zoom') || view.zoom), bearing = +(url.searchParams.get('bearing') || view.bearing);
            const t0 = performance.now();
            const {svg, tiles} = await renderToSVG({style, ...view, zoom, bearing, width, height, resolveImage: shield, ...(url.searchParams.has('full') ? {overrides: false} : {}), images, ...(url.searchParams.has('nomarkers') ? {} : asSpec(markers))});
            const ms = (performance.now() - t0).toFixed(0);
            if (url.pathname === '/ssr.svg') return send(200, 'image/svg+xml', svg, {'x-render-ms': ms});
            const preload = tiles.map(u => `<link rel="preload" as="fetch" crossorigin href="${u}">`).join('');
            // ?image swaps the inline SVG for a server-rendered JPEG: a fixed payload however dense the data is.
            const first = url.searchParams.has('image')
                ? `<img data-map-jr-ssr alt="" src="/map.jpg?${url.searchParams}&w=${width}&h=${height}" style="position:absolute;inset:0;width:100%;height:100%">` : svg;
            const frame = `<div id="map" style="position:relative;width:${width}px;height:${height}px;inset:auto">${first}</div><div id="hud">server render ${ms} ms, ${(svg.length / 1024).toFixed(0)} KB SVG</div>`;
            // /static shows the server output alone; /ssr also loads the client, which takes over the same element.
            return send(200, 'text/html', page(frame + (url.pathname === '/ssr' ? client() : ''), url.pathname === '/ssr' ? preload : ''));
        }
        // (DIST names another folder of built files, so that test/bench/compare.mjs can serve two builds side by side.)
        if (url.pathname.startsWith('/dist/') && process.env.DIST) return send(200, 'text/javascript', await readFile(path.join(process.env.DIST, path.normalize(url.pathname.slice(6)))));
        if (url.pathname.startsWith('/dist/') || url.pathname.startsWith('/demo/')) {
            return send(200, 'text/javascript', await readFile(path.join(root, url.pathname)));
        }
        send(404, 'text/plain', 'Not found');
    } catch (err) {
        console.error(err);
        send(500, 'text/plain', String(err.stack));
    }
}

// The server listens on every interface, so that a phone on the same network reaches it at the address of this machine.
const lan = Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address);
http.createServer(handle).listen(port, () => console.log(`Demo at ${origin}  (also /ssr, /static, /ssr.svg)`));
// HTTPS_CERT and HTTPS_KEY (PEM files, from scripts/local-ca.mjs) add an https server on HTTPS_PORT (default 8443), so
// that a phone measures in a secure context (#3069). HTTPS_CA names the CA certificate that /ca.crt serves; the default
// is ca.crt next to HTTPS_CERT.
if (process.env.HTTPS_CERT || process.env.HTTPS_KEY) {
    if (!process.env.HTTPS_CERT || !process.env.HTTPS_KEY) throw new Error('[map-jr-gl] demo: set both HTTPS_CERT and HTTPS_KEY (run node scripts/local-ca.mjs for the files), or neither.');
    const httpsPort = +(process.env.HTTPS_PORT || 8443);
    https.createServer({cert: await readFile(process.env.HTTPS_CERT), key: await readFile(process.env.HTTPS_KEY)}, handle)
        .listen(httpsPort, () => console.log(`Demo over https at ${['localhost', ...lan].map(h => `https://${h}:${httpsPort}`).join(', ')}` +
            (caFile && existsSync(caFile) ? `\nCA certificate for a phone at ${lan.map(h => `http://${h}:${port}/ca.crt`).join(', ')} (and /ca.mobileconfig)` : '')));
}
