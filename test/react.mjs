// Tests of the React adapter (`@map-jr/map-jr-gl/react`): the server render with React's own server renderer, then the same
// page in a browser, where React takes over the HTML and the map takes over the SVG.   node test/react.mjs   (after pnpm build)
import http from 'node:http';
import path from 'node:path';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createElement as h} from 'react';
import {renderToString} from 'react-dom/server';
import {launch} from './launch.mjs';
import makeStyle from '../demo/style.mjs';
import {MapJr, MapOverlay} from '../dist/react.js';
import {renderFirstView, firstViewOptions} from '../dist/server.js';

const root = path.resolve(import.meta.dirname, '..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; };

// The fetch is tried three times, 2 s apart: the server sometimes resets a connection, and one reset must not fail CI.
async function fetchJSON(url, tries = 3) {
    for (let i = 1; ; i++) {
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return await res.json();
        } catch (e) {
            if (i >= tries) throw new Error(`could not fetch ${url} after ${tries} tries: ${e.cause?.message ?? e.message}`);
            console.warn(`fetch ${url} failed (${e.cause?.message ?? e.message}); try ${i + 1} of ${tries} in 2 s`);
            await new Promise(r => setTimeout(r, 2000));
        }
    }
}
const tiles = (await fetchJSON('https://tiles.openfreemap.org/planet')).tiles[0];
const style = makeStyle(tiles, '<a href="https://example.com/credits">Example tiles</a>'), view = {center: [-74.0065, 40.7085], zoom: 14.3};
const disc = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="{{color}}"/></svg>';
// A point with the colour for the template, in `data`, and the symbol layer that draws the image at the point.
const pins = {data: {pins: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {color: '#d00'}, geometry: {type: 'Point', coordinates: view.center}}]}},
    layers: [{id: 'pins', type: 'symbol', source: 'pins', layout: {'icon-image': 'disc', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};

// 0. The files of the entry start with 'use client', so that a server component of Next.js can import MapJr (#1202).
for (const f of ['react.js', 'react.dev.js']) check(`dist/${f} starts with 'use client'`, readFileSync(path.join(root, 'dist', f), 'utf8').startsWith(`'use client';\n`));

// 1. On the server: the first view from the server entry, given to the component.
const firstView = (await renderFirstView({style, ...view, width: 800, height: 500, images: {disc}, ...pins, overrides: {building: {hidden: true}}})).html;
const frame = child => h('div', {id: 'frame', style: {width: 800, height: 500}}, child);
const html = renderToString(frame(h(MapJr, {mapStyle: style, initialView: view, images: {disc}, ...pins, firstView})));
check('server: the component renders the first view, with the marker from its image (a template with the colour of the marker)', /<svg[^>]*data-map-jr-ssr/.test(html) && html.includes('Example tiles') && html.includes('map-jr-react') && /<circle cx="12" cy="12" r="10" fill="#d00"/.test(html), `${(html.length / 1024).toFixed(0)} KB of HTML`);

// The first view of a page that keeps the terrain of the map: `firstViewOptions(description, {terrain: null})` renders it flat (#3569).
{
    const description = {style, initialView: {...view, pitch: 50}, sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14}}, terrain: {source: 'dem', exaggeration: 1}, attribution: false};
    const requested = [], dem = async (url, init) => String(url).startsWith('https://dem.test/') ? (requested.push(String(url)), new Response('no', {status: 404})) : fetch(url, init);
    const log = console.warn;
    console.warn = () => {};
    await renderFirstView(firstViewOptions(description, {fetch: dem}));
    const raised = requested.length;
    requested.length = 0;
    const {html: flatView} = await renderFirstView(firstViewOptions(description, {fetch: dem, terrain: null}));
    console.warn = log;
    check('server: firstViewOptions(description, {terrain: null}) gives the component a first view without terrain, and the first view has the map as a child (#3569)', raised > 0 && requested.length === 0 && renderToString(h(MapJr, {mapStyle: style, initialView: view, terrain: description.terrain, sources: description.sources, firstView: flatView})).includes('data-map-jr-ssr'), JSON.stringify({withTerrain: raised, flat: requested.length}));
}

// Pages with a Content Security Policy that blocks `style` attributes, without and with a nonce (#5365). The CSS of the page sizes
// the box, and the application gives the second map a `style` of its own.
const cspStyle = {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}]}, CSP = {'/csp': "style-src 'self'", '/csp-nonce': "style-src 'self' 'nonce-n5365'"};
const cspApp = `const app = (nonce, firstView) => ['a', 'b'].map(id => h('div', {id, key: id, className: 'box'}, h(MapJr, {mapStyle: ${JSON.stringify(cspStyle)}, initialView: {center: [10, 20], zoom: 4}, attribution: false, nonce, firstView, onLoad: () => globalThis.loads++, ...(id === 'b' && {startOnVisible: true, style: {width: 300}})}, id === 'a' ? [h(MapOverlay, {key: 1, lngLat: [10, 20]}, h('b', {className: 'csp-overlay'}, 'here')), h('div', {key: 2, className: 'legend'}, 'Legend')] : null)))`;
const cspPages = {};
for (const path of Object.keys(CSP)) {
    const nonce = path === '/csp' ? undefined : 'n5365', first = nonce && (await renderFirstView({style: cspStyle, center: [10, 20], zoom: 4, width: 600, height: 200, attribution: false, nonce})).html;
    cspPages[path] = {nonce, first, html: renderToString(new Function('h', 'MapJr', 'MapOverlay', `${cspApp}; return app;`)(h, MapJr, MapOverlay)(nonce, first))};
}

// 2. In a browser. React for the browser is made into module files one time (the package has no such files).
const esm = path.join(root, '.cache/react-esm'), require = createRequire(import.meta.url), entryPoints = {};
mkdirSync(esm, {recursive: true});
for (const [name, id] of [['react', 'react'], ['react-dom', 'react-dom'], ['react-dom-client', 'react-dom/client']]) {
    // (The package is CommonJS: a file for each module gives its values as named exports.)
    const names = Object.keys(require(id)).filter(n => n !== 'default' && /^[A-Za-z_$][\w$]*$/.test(n));
    writeFileSync(entryPoints[name] = path.join(esm, name + '.src.js'), `import m from '${id}';\nexport default m;\nexport const {${names.join(', ')}} = m;\n`);
}
// The React that Next.js 14.2 bundles for the app router (a canary of 18.3). It sets `innerHTML` again for each new
// `dangerouslySetInnerHTML` object, where React 19 compares the strings (#188).
const esm14 = path.join(root, '.cache/react-esm-next14'), entryPoints14 = {};
mkdirSync(esm14, {recursive: true});
for (const [name, id] of [['react', 'react-next14'], ['react-dom', 'react-dom-next14'], ['react-dom-client', 'react-dom-next14/client']]) {
    // (In Node, that react-dom would load React 19, so the names of its client module are written here.)
    const names = name === 'react' ? Object.keys(require(id)).filter(n => n !== 'default' && /^[A-Za-z_$][\w$]*$/.test(n)) : name === 'react-dom' ? ['createPortal', 'flushSync', 'version'] : ['createRoot', 'hydrateRoot'];
    writeFileSync(entryPoints14[name] = path.join(esm14, name + '.src.js'), `import m from '${id}';\nexport default m;\nexport const {${names.join(', ')}} = m;\n`);
}
await require('esbuild').build({entryPoints: entryPoints14, bundle: true, splitting: true, format: 'esm', outdir: esm14, absWorkingDir: root, alias: {react: 'react-next14', 'react-dom': 'react-dom-next14'}, define: {'process.env.NODE_ENV': '"development"'}, logLevel: 'silent'});
// A parent that renders again, in Strict Mode (double effects), and that removes and adds the map.
const client14 = `import {createElement as h, useState, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {MapJr} from '/dist/react.js';
const style = await (await fetch('/style.json')).json(), t = window.t = {loads: 0};
function App() {
    const [n, setN] = useState(0), [shown, setShown] = useState(true);
    Object.assign(t, {setN, setShown});
    return h('div', {id: 'frame', 'data-n': n, style: {width: 400, height: 300}}, shown && h(MapJr, {mapStyle: style, initialView: ${JSON.stringify(view)}, attribution: false, onLoad: () => t.loads++}));
}
createRoot(document.getElementById('app')).render(h(StrictMode, null, h(App)));
window.ready = true;`;
await require('esbuild').build({entryPoints, bundle: true, splitting: true, format: 'esm', outdir: esm, absWorkingDir: root, define: {'process.env.NODE_ENV': '"development"'}, logLevel: 'silent'});
const client = `import {createElement as h, useState, useRef, memo} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import {MapJr, MapOverlay, MapImage, useMapState} from '/dist/react.js';
import {navigation, scale, colorScheme} from '/dist/controls.js';
const style = await (await fetch('/style.json')).json();
const pins = ${JSON.stringify(pins)}, images = {disc: ${JSON.stringify(disc)}}, t = window.t = {drags: [], dragged: [], loads: 0, views: 0, clicks: [], hovers: [], closed: 0, renders: 0, moves: [], asked: [], objectRenders: 0, objectZooms: new Set()};
// (A map of its own in the element, for the checks of startOnVisible.)
// (A map whose scheme is a state of React: the button of the map must reach the state.)
function Scheme() { const [scheme, setScheme] = useState('light'); return h('div', null, h('p', {id: 'scheme'}, scheme), h('div', {style: {height: 200}}, h(MapJr, {mapStyle: style, attribution: false, colorScheme: scheme, controls: [colorScheme()], onColorSchemeChange: setScheme}))); }
t.mountScheme = el => { const root = createRoot(el); root.render(h(Scheme)); return root; };
t.mountLazy = (el, props) => { const root = createRoot(el); root.again = more => root.render(h(MapJr, {mapStyle: style, attribution: false, ...props, ...more})); root.again(); return root; };
function Zoom() { const zoom = useMapState(s => s.view.zoom); return h('p', {id: 'zoom'}, zoom === undefined ? '' : zoom.toFixed(1)); }
// (A selector that returns a new object at each call: one render for each change of the zoom, #1263.)
const ZoomObject = memo(function ZoomObject() { const part = useMapState(s => ({z: s.view.zoom})); t.objectRenders++; if (part) t.objectZooms.add(part.z); return h('i', {id: 'zoom-object'}, part ? part.z.toFixed(1) : ''); });
// (A component inside the SVG of an image: its own change must reach the map.)
function Dot() { const [r, setR] = useState(2); t.setRadius = setR; return h('circle', {cx: 4, cy: 4, r}); }
function App({ssr}) {
    const [view, setView] = useState(${JSON.stringify(view)}), [markers, setMarkers] = useState(pins), [pin, setPin] = useState([-74.0065, 40.7085]), [tip, setTip] = useState(true), [tone, setTone] = useState('#fff'), [arrow, setArrow] = useState(true), [twin, setTwin] = useState(false), [full, setFull] = useState(true), [more, setMore] = useState({}), [home, setHome] = useState([-74.01, 40.705]), map = useRef(null);
    Object.assign(t, {home, setView, setMarkers, setPin, setTone, setArrow, setTwin, setFull, map, view});
    t.renders++;
    // (The props are made again in each render, as React code does: the arrays of controls and layers, the functions.)
    return h('div', {id: 'frame', style: {width: 800, height: 500}}, ssr
        // (The tree that takes over the HTML of the server has an image too: it must not disturb the hydration.)
        ? h(MapJr, {ref: map, mapStyle: style, initialView: view, images, ...markers, controls: [navigation()], onLoad: () => t.loads++},
            h(MapImage, {name: 'hydrated', params: ['color']}, ({color}) => h('svg', {viewBox: '0 0 8 8'}, h('rect', {width: 8, height: 8, fill: color}))))
        : h(MapJr, {ref: map, mapStyle: style, view, onViewChange: v => { t.views++; setView(v); }, images: {...images, ...more}, ...markers, controls: [navigation(), scale({position: 'bottom-left'})], interactiveLayers: t.drag ? [{layer: 'pins', draggable: true}] : ['water', 'park', 'building'], onFeatureDrag: e => t.drags.push(e.phase + ':' + e.id + ':' + e.layer),
            onClick: e => t.clicks.push(e), onHover: e => t.hovers.push(e), onLoad: () => t.loads++, attribution: false, onMoveend: e => t.moves.push(e.type + ' ' + typeof e.target.state.get().view.zoom),
            // An image that the style asks for and the map does not have: the application adds it to the prop images.
            onStyleimagemissing: e => { t.asked.push(e.id); setMore(more => ({...more, [e.id]: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>'})); }},
            h(Zoom), h(ZoomObject), h(MapOverlay, {lngLat: pin, anchor: 'bottom'}, h('b', {id: 'own-pin'}, 'here')), h(MapOverlay, {lngLat: [-74.002, 40.7095], anchor: 'bottom', color: '#d6453d'}),
            h(MapOverlay, {lngLat: home, draggable: true, onDragStart: p => t.dragged.push('start ' + p.length), onDrag: () => setMore(m => m), onDragEnd: p => { t.dragged.push('end'); setHome(p); }}, h('u', {id: 'drag-pin', style: {display: 'block', width: 16, height: 16}, onClick: () => t.dragged.push('click')})),
            arrow && h(MapImage, {name: 'arrow', params: ['color']}, ({color}) => h('svg', {viewBox: '0 0 8 8'}, h('path', {d: 'M4 0 8 8 0 8z', fill: color, stroke: tone}))),
            twin && h(MapImage, {name: 'arrow'}, h('svg', {viewBox: '0 0 8 8'}, h('path', {d: 'M4 0 8 8 0 8z'}))),
            h(MapImage, {name: 'maybe'}, full && h('svg', {viewBox: '0 0 8 8'}, h('rect', {width: 8, height: 8}))),
            h(MapImage, {name: 'nested'}, h('svg', {viewBox: '0 0 8 8'}, h(Dot))),
            h(MapImage, {name: 'photo', src: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%224%22 height=%224%22/%3E', width: 4, height: 4}),
            tip && h(MapOverlay, {lngLat: pin, popup: true, onClose: () => { t.closed++; setTip(false); }}, h('span', {id: 'own-tip'}, 'A popup'))));
}
if (location.search === '?ssr') hydrateRoot(document.getElementById('app'), h(App, {ssr: true}), {onRecoverableError: e => (window.recovered ||= []).push(String(e.message))});
else createRoot(document.getElementById('app')).render(h(App, {}));
window.ready = true;`;
const types = {'.js': 'text/javascript', '.json': 'application/json'};
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), send = (body, type) => { res.writeHead(200, {'content-type': type}); res.end(body); };
    try {
        if (url.pathname === '/') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="importmap">{"imports": {"react": "/esm/react.js", "react-dom": "/esm/react-dom.js", "react-dom/client": "/esm/react-dom-client.js"}}</script><div id="app">${url.search === '?ssr' ? html : ''}</div><script type="module" src="/client.js${url.search}"></script>`, 'text/html');
        if (CSP[url.pathname]) {
            const {nonce, first, html} = cspPages[url.pathname], text = v => JSON.stringify(v ?? null).replace(/</g, '\\u003c');
            res.writeHead(200, {'content-type': 'text/html', 'content-security-policy': CSP[url.pathname]});
            return res.end(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/box.css"><script type="importmap">{"imports": {"react": "/esm/react.js", "react-dom": "/esm/react-dom.js", "react-dom/client": "/esm/react-dom-client.js"}}</script><div id="app">${html}</div><script type="module">import {createElement as h} from 'react'; import {hydrateRoot} from 'react-dom/client'; import {MapJr, MapOverlay} from '/dist/react.js'; window.loads = 0; ${cspApp}; hydrateRoot(document.getElementById('app'), app(${text(nonce)} ?? undefined, ${text(first)} ?? undefined));</script>`);
        }
        if (url.pathname === '/box.css') return send('.box{width:600px;height:200px}.legend{position:absolute;left:250px;top:50px;width:100px;height:100px;background:#fff}', 'text/css');
        if (url.pathname === '/next14') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="importmap">{"imports": {"react": "/esm14/react.js", "react-dom": "/esm14/react-dom.js", "react-dom/client": "/esm14/react-dom-client.js"}}</script><div id="app"></div><script type="module" src="/client14.js"></script>`, 'text/html');
        if (url.pathname === '/client14.js') return send(client14, 'text/javascript');
        if (url.pathname.startsWith('/esm14/')) return send(readFileSync(path.join(esm14, url.pathname.slice(7))), 'text/javascript');
        if (url.pathname === '/client.js') return send(client, 'text/javascript');
        if (url.pathname === '/style.json') return send(JSON.stringify(style), 'application/json');
        if (url.pathname.startsWith('/esm/')) return send(readFileSync(path.join(esm, url.pathname.slice(5))), 'text/javascript');
        send(readFileSync(path.join(root, url.pathname)), types[path.extname(url.pathname)] ?? 'application/octet-stream');
    } catch { res.writeHead(404); res.end(); }
}).listen(0);
const origin = `http://localhost:${server.address().port}`, browser = await launch();
try {
    let page = await browser.newPage({viewport: {width: 900, height: 600}});
    const warnings = [], errors = [];
    // (Only warnings and errors: a browser can write other lines with these words.)
    page.on('console', m => { if (/warn|error/.test(m.type()) && /hydrat|did not match|mismatch/i.test(m.text())) warnings.push(m.text().replace(/\s+/g, ' ').slice(0, 600)); });
    page.on('pageerror', e => errors.push(e.message));
    if (process.env.DEBUG) { page.on('console', m => console.log('console:', m.text().slice(0, 300))); page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 300))); page.on('requestfailed', r => console.log('failed:', r.url())); page.on('response', r => { if (r.status() >= 400) console.log(r.status(), r.url()); }); }
    await page.goto(origin + '/?ssr');
    await page.waitForFunction(() => window.ready);
    const early = await page.evaluate(() => !!document.querySelector('svg[data-map-jr-ssr]'));
    await page.waitForFunction(() => window.t.loads > 0, null, {timeout: 60000});
    await page.waitForTimeout(1000);
    const late = await page.evaluate(() => ({svg: !!document.querySelector('[data-map-jr-ssr]'), canvas: !!document.querySelector('#frame canvas'), controls: document.querySelectorAll('#frame .map-jr-ctrl-compass').length, recovered: window.recovered ?? []}));
    check('browser: React takes over the HTML of the server, the map takes over the SVG, and the controls show', early && !late.svg && late.canvas && late.controls === 1 && !late.recovered.length && !warnings.length && !errors.length, JSON.stringify({early, late, warnings: warnings.slice(0, 2), errors: errors.slice(0, 2)}));
    await page.close();
    // A server-rendered map has the size of its box under a policy that blocks `style` attributes, and the `style` of the application wins (#5365).
    for (const path of Object.keys(CSP)) {
        const p = await browser.newPage({viewport: {width: 900, height: 600}}), problems = [];
        p.on('console', m => { if (/warn|error/.test(m.type()) && /hydrat|did not match|mismatch/i.test(m.text())) problems.push(m.text().split('\n')[0]); });
        p.on('pageerror', e => problems.push(e.message));
        await p.goto(origin + path);
        await p.waitForFunction(() => window.loads === 2, null, {timeout: 60000}).catch(() => problems.push('not every map loaded'));
        const sizes = await p.evaluate(() => ['a', 'b'].map(id => { const c = document.querySelector(`#${id} canvas`)?.getBoundingClientRect(); return c && [c.width, c.height].map(Math.round).join('x'); }));
        // The content that the application puts over the map is on top of a marker at the same place (#5374).
        const top = await p.evaluate(() => { const m = document.querySelector('.csp-overlay')?.getBoundingClientRect(), at = m && document.elementFromPoint(m.x + m.width / 2, m.y + m.height / 2); return {marker: m && [m.x, m.y, m.width, m.height].map(Math.round), at: at?.className}; });
        check(`browser: the content over the map covers a marker (${path}, #5374)`, top.marker?.[2] > 0 && top.at === 'legend', JSON.stringify(top));
        check(`browser: a server-rendered map has the size of its box under the policy ${CSP[path]} (#5365)`, sizes.join() === '600x200,300x200' && !problems.length, JSON.stringify({sizes, problems: problems.slice(0, 3)}));
        await p.close();
        if (path !== '/csp-nonce') continue;
        // With the nonce, the server HTML has no `style` attribute of its own, and the first view has its size with no script.
        const still = await browser.newPage({viewport: {width: 900, height: 600}, javaScriptEnabled: false});
        await still.goto(origin + path);
        const box = await still.locator('#a svg[data-map-jr-ssr]').boundingBox(), html = await still.locator('#a').innerHTML();
        check('server: with a nonce, the first view has the size of its box before the script runs, and the HTML has no style attribute (#5365)', box?.width === 600 && box.height === 200 && !/ style="/.test(html), JSON.stringify({box, styles: html.match(/ style="[^"]*"/g)?.slice(0, 3)}));
        await still.close();
    }

    page = await browser.newPage({viewport: {width: 900, height: 600}});
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/');
    await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000});
    // onViewChange gets the first view once, and the view that the component gives back moves nothing: a move would report a second view (#1135).
    await page.waitForTimeout(500);
    const firstView = await page.evaluate(() => ({views: window.t.views}));
    check('browser: onViewChange comes once with the first view, and giving it back to view moves nothing (#1135)', firstView.views === 1, JSON.stringify(firstView));
    const model = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.current;
        const frame = document.getElementById('frame').getBoundingClientRect();
        const where = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width ? [Math.round(r.x + r.width / 2 - frame.x), Math.round(r.bottom - frame.y)] : null; };
        const near = (p, q) => !!p && Math.abs(p[0] - q.x) < 3 && Math.abs(p[1] - q.y) < 3;
        host.moveTo({zoom: 15, duration: 200});
        for (let i = 0; i < 80 && !(host.state.get().view.zoom === 15 && !host.state.get().moving); i++) await wait(100);
        await wait(300);
        // (The component is memo: it renders only for its state, once at the start and once for each zoom it shows.)
        const object = {text: document.getElementById('zoom-object')?.textContent, renders: t.objectRenders, zooms: t.objectZooms.size};
        const followed = t.view.zoom, shown = document.getElementById('zoom').textContent, controls = document.querySelectorAll('#frame .map-jr-ctrl-compass, #frame .map-jr-ctrl-scale').length;
        t.setView({center: [-74.0065, 40.7085], zoom: 14, bearing: 0, pitch: 0}); // the application moves the map
        for (let i = 0; i < 80 && host.state.get().view.zoom !== 14; i++) await wait(100);
        await wait(300);
        const moved = host.state.get().view.zoom, pinOk = near(where('own-pin'), host.project([-74.0065, 40.7085])), tip = !!document.querySelector('.map-jr-popup #own-tip');
        t.setPin([-74.0, 40.71]); await wait(400);
        const pinMoved = near(where('own-pin'), host.project([-74.0, 40.71]));
        document.querySelector('.map-jr-popup-close-button')?.click(); await wait(300);
        // (A point is a feature of the symbol layer "pins".)
        const before = (await host.queryFeatures(host.project([-74.0065, 40.7085]), {layers: ['pins']})).length ? 1 : 0;
        t.setMarkers({}); await wait(600);
        return {events: t.moves[0], asked: t.asked.length, added: t.asked.length > 0 && t.asked.every(id => host._map.hasImage(id)), followed, shown, controls, moved, pinOk, tip, pinMoved, closed: t.closed, tipGone: !document.getElementById('own-tip'), views: t.views, before, after: host._map.getLayer('pins') ? 1 : 0, object};
    });
    check('browser: an event of the map is a prop of the component (onMoveend), and an image that the style asks for (onStyleimagemissing) is on the map after the listener adds it to the prop images', model.events === 'moveend number' && model.asked > 0 && model.added, JSON.stringify({events: model.events, asked: model.asked, added: model.added}));
    check('browser: useMapState with a selector that returns a new object renders once for each change and keeps the tree (#1263)', model.object?.text === '15.0' && model.object.renders <= model.object.zooms + 1, JSON.stringify(model.object));
    check('browser: the view follows the map and moves it; useMapState, controls, overlays and markers follow React', model.followed === 15 && model.shown === '15.0' && model.controls === 2 && model.moved === 14 && model.pinOk && model.tip && model.pinMoved
        && model.closed === 1 && model.tipGone && model.views > 1 && model.before === 1 && model.after === 0, JSON.stringify(model));
    // A button that sets the view back to the zoom before a movement, in a copy of the last view (#5091).
    const back = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.current, zoom = () => host.state.get().view.zoom, until = async test => { for (let i = 0; i < 100 && !test(); i++) await wait(100); };
        host.moveTo({zoom: 15, duration: 200});
        await until(() => t.view.zoom === 15 && !host.state.get().moving);
        const away = zoom();
        t.setView({...t.view, zoom: 14});
        await until(() => zoom() === 14);
        await wait(300);
        return {away, zoom: zoom(), state: t.view.zoom};
    });
    check('browser: a copy of the view with the zoom from before a movement moves the map (#5091)', back.away === 15 && back.zoom === 14 && back.state === 14, JSON.stringify(back));
    // A MapOverlay with no content shows the default pin, in the color of the prop `color`, with its tip at the position.
    const defaultPin = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.current, frame = document.getElementById('frame').getBoundingClientRect();
        host.moveTo({center: [-74.0065, 40.7085], zoom: 14});
        for (let i = 0; i < 100 && !(document.querySelector('#frame path[fill="#d6453d"]')?.ownerSVGElement.getBoundingClientRect().width && !host.state.get().moving); i++) await wait(50);
        await wait(200);
        const svg = document.querySelector('#frame path[fill="#d6453d"]')?.ownerSVGElement, r = svg?.getBoundingClientRect(), q = host.project([-74.002, 40.7095]);
        return {svg: !!svg, size: r && [Math.round(r.width), Math.round(r.height)], tip: r && Math.abs(r.x + r.width / 2 - frame.x - q.x) < 3 && Math.abs(r.bottom - frame.y - q.y) < 3, count: document.querySelectorAll('#frame path[fill="#d6453d"]').length};
    });
    check('browser: a MapOverlay with no content shows the default pin in the color of the prop color, with its tip at the position', defaultPin.svg && defaultPin.size?.join() === '27,41' && defaultPin.tip && defaultPin.count === 1, JSON.stringify(defaultPin));
    // A draggable MapOverlay (#167): a click is a click, onDragStart and onDragEnd get [lng, lat], and renders during the
    // drag (onDrag sets state) do not move it back.
    const dragBox = () => page.evaluate(() => { const r = document.getElementById('drag-pin').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
    const db = await dragBox();
    await page.mouse.click(db.x, db.y); await page.waitForTimeout(200);
    const dragClick = await page.evaluate(() => window.t.dragged.splice(0).join(' '));
    await page.mouse.move(db.x, db.y); await page.mouse.down(); await page.mouse.move(db.x + 50, db.y + 30, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(400);
    const db2 = await dragBox(), dragReact = await page.evaluate(() => ({ev: window.t.dragged.join(' '), home: [...window.t.home]}));
    check('browser: a draggable MapOverlay keeps a click a click, calls onDragStart and onDragEnd with [lng, lat], and stays at the new position', dragClick === 'click' && dragReact.ev === 'start 2 end' && dragReact.home[0] > -74.01 && Math.abs(db2.x - db.x - 50) < 3 && Math.abs(db2.y - db.y - 30) < 3, JSON.stringify({dragClick, dragReact, db, db2}));
    await page.evaluate(() => window.t.setPin([-73.5, 41])); // (the element of the pin must not be under the click)
    await page.waitForTimeout(400);
    // (The state has the pointer, which changes at each move: the application must not render at each move.)
    await page.mouse.move(400, 250); await page.waitForTimeout(300);
    const before = await page.evaluate(() => window.t.renders);
    for (let i = 1; i <= 20; i++) await page.mouse.move(400 + i, 250);
    await page.waitForTimeout(300);
    const moved = await page.evaluate(b => ({renders: window.t.renders - b, pointer: window.t.map.current.state.get().pointer}), before);
    check('browser: 20 moves of the pointer change state.pointer and do not render the application again', moved.renders === 0 && moved.pointer?.point.x === 420, JSON.stringify(moved));
    await page.mouse.click(400, 250); await page.waitForTimeout(800);
    const click = await page.evaluate(() => ({clicks: window.t.clicks.length, features: Array.isArray(window.t.clicks[0]?.features)}));
    check('browser: a click calls onClick, with the features there', click.clicks === 1 && click.features, JSON.stringify(click));
    // A draggable entry of `interactiveLayers` and the prop `onFeatureDrag` (#4875): a drag of the pin at the center of the map calls
    // it with start, move and end, and the map does not pan.
    await page.evaluate(() => { const t = window.t, f = {type: 'Feature', id: 1, properties: {color: '#d00'}, geometry: {type: 'Point', coordinates: t.map.current.state.get().view.center}}; t.drag = true; t.setMarkers({data: {pins: {type: 'FeatureCollection', features: [f]}}, layers: [{id: 'pins', type: 'circle', source: 'pins', paint: {'circle-radius': 20}}]}); });
    await page.waitForTimeout(1000);
    const dragFrom = await page.evaluate(() => { const h = window.t.map.current; return {...h.project(h.state.get().view.center), center: h.state.get().view.center.join()}; });
    await page.mouse.move(dragFrom.x, dragFrom.y); await page.mouse.down(); await page.mouse.move(dragFrom.x + 30, dragFrom.y, {steps: 5}); await page.mouse.move(dragFrom.x + 60, dragFrom.y, {steps: 5}); await page.mouse.up();
    await page.waitForTimeout(600);
    const dragged = await page.evaluate(() => ({drags: window.t.drags, center: window.t.map.current.state.get().view.center.join()}));
    check('browser: a draggable entry of interactiveLayers calls onFeatureDrag with start, move and end, and the map does not pan', dragged.drags[0]?.startsWith('start:1') && dragged.drags.at(-1)?.startsWith('end:1') && dragged.drags.every(d => d.endsWith(':pins')) && dragged.center === dragFrom.center, JSON.stringify({dragged, dragFrom}));
    await page.evaluate(() => { window.t.drag = false; });
    // The control colorScheme() calls the prop onColorSchemeChange, so a scheme in the state of React follows the button (#5097).
    await page.evaluate(() => { const el = document.createElement('div'); el.id = 'scheme-map'; document.body.append(el); window.schemeRoot = window.t.mountScheme(el); });
    await page.waitForSelector('#scheme-map .map-jr-ctrl button');
    const schemes = await page.evaluate(async () => { const read = () => document.getElementById('scheme').textContent + ':' + !!document.querySelector('#scheme-map .map-jr-dark'), out = [read()]; for (let i = 0; i < 2; i++) { document.querySelector('#scheme-map .map-jr-ctrl button').click(); await new Promise(r => setTimeout(r, 300)); out.push(read()); } window.schemeRoot.unmount(); document.getElementById('scheme-map').remove(); return out; });
    check('browser: a click on the control colorScheme() calls the prop onColorSchemeChange, and the map keeps the scheme of the state', schemes.join() === 'light:false,dark:true,light:false', schemes.join());
    // The event of hover has the features and the position of the pointer, as the click has (#215).
    for (const [x, y] of [[450, 300], [300, 200], [600, 400], [200, 450], [700, 150]]) { await page.mouse.move(x, y); await page.waitForTimeout(400); }
    const hovered = await page.evaluate(() => { const h = window.t.hovers.find(e => e.features?.length); return {count: window.t.hovers.length, features: !!h, point: typeof h?.point?.x === 'number' && typeof h.point.y === 'number', lngLat: h?.lngLat?.length === 2, array: Array.isArray(window.t.hovers[0])}; });
    check('browser: onHover is called with the features and the position of the pointer, not with the array of features', hovered.features && hovered.point && hovered.lngLat && !hovered.array, JSON.stringify(hovered));
    // (A render after the drag gives back the layers water, park and building to `interactiveLayers`.)
    await page.evaluate(() => window.t.setMarkers(m => ({...m})));
    await page.waitForFunction(() => window.t.map.current.description.interactiveLayers[0] === 'water', null, {timeout: 5000}).catch(() => {});
    // At each move within one feature, the event has the new position, and leaving the map gives one event with no features (#5006).
    const inside = await page.evaluate(async () => {
        const m = window.t.map.current, layers = m.description.interactiveLayers.map(l => l.layer ?? l), key = f => f && [f.layer?.id, f.source, f.id, JSON.stringify(f.properties)].join('|');
        for (let y = 60; y < 460; y += 40) for (let x = 60; x < 700; x += 40) {
            const a = await m.queryFeatures({x, y}, {layers}), b = await m.queryFeatures({x: x + 16, y}, {layers});
            if (a.length && a.length === b.length && a.every((f, i) => key(f) === key(b[i]))) return {x, y};
        }
        return null;
    });
    if (inside) {
        await page.mouse.move(inside.x, inside.y);
        await page.waitForFunction(() => window.t.hovers.at(-1)?.features?.length, null, {timeout: 5000}).catch(() => {});
        await page.evaluate(() => { window.t.hovers.length = 0; });
        for (const dx of [8, 16]) { await page.mouse.move(inside.x + dx, inside.y); await page.waitForTimeout(400); }
        await page.mouse.move(850, 550);
        await page.waitForFunction(() => window.t.hovers.at(-1)?.features?.length === 0, null, {timeout: 5000}).catch(() => {});
        await page.waitForTimeout(400);
    }
    const followed = await page.evaluate(() => window.t.hovers.map(e => ({x: Math.round(e.point.x), lng: e.lngLat[0], n: e.features.length})));
    check('browser: onHover comes at each move within one feature with the new point and lngLat, and once with no features when the pointer leaves the map (#5006)',
        !!inside && followed.length === 3 && followed[0].x === inside.x + 8 && followed[1].x === inside.x + 16 && followed[0].lng < followed[1].lng && followed[0].n > 0 && followed[1].n > 0 && followed[2].n === 0, JSON.stringify({inside, followed}));
    // A component without the prop terrain gives `undefined` to the description, which keeps the terrain of the style; `null` would make the map flat (#1104).
    const unsetTerrain = await page.evaluate(() => { const d = t.map.current.description; return d.terrain === undefined ? 'undefined' : JSON.stringify(d.terrain); });
    check('browser: without the prop terrain, the description has terrain undefined, so the map keeps the terrain of the style (#1104)', unsetTerrain === 'undefined', unsetTerrain);
    // `startOnVisible`: the map waits for the viewport, and starts when the page scrolls to it; a component that unmounts first starts none (#4743).
    const lazy = await page.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), box = top => document.body.appendChild(Object.assign(document.createElement('div'), {style: `position:absolute;top:${top}px;left:0;width:200px;height:150px`}));
        const spacer = box(3000), root = window.t.mountLazy(spacer, {startOnVisible: true});
        await wait(1500);
        const before = !!spacer.querySelector('canvas');
        spacer.scrollIntoView();
        const start = performance.now();
        while (!spacer.querySelector('canvas') && performance.now() - start < 10000) await wait(50);
        const after = !!spacer.querySelector('canvas');
        root.unmount(); spacer.remove();
        const hidden = box(6000), gone = window.t.mountLazy(hidden, {startOnVisible: true});
        await wait(200);
        gone.unmount();
        hidden.scrollIntoView();
        await wait(500);
        const late = hidden.querySelector('canvas') !== null;
        hidden.remove(); window.scrollTo(0, 0);
        return {before, after, late};
    });
    check('browser: the prop startOnVisible starts no map until the element is in the viewport, then starts it, and an unmounted component starts none (#4743)',
        !lazy.before && lazy.after && !lazy.late, JSON.stringify(lazy));
    // A live point whose first data has its past positions (`trail`), and an update without them before the map starts: the map draws
    // the trail through all positions (#5349). `red` counts the pixels of the trail: about 1,200 with it, and 0 without.
    const trailCode = `window.trailOf = (() => {
        const bus = (lng, trail) => ({bus: {type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [lng, 0]}, ...trail && {trail}}});
        const spec = {sources: {bus: {type: 'geojson', live: {glide: 0, trail: {positions: 20}}}}, layers: [{id: 'trail', type: 'line', source: 'bus', paint: {'line-color': '#f00', 'line-width': 6}}], initialView: {center: [0, 0], zoom: 4}, attribution: false};
        const mapStyle = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
        const red = async map => {
            for (let i = 0, n = 0; ; i++) {
                const img = await createImageBitmap(await map.toBlob()), c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d');
                c.drawImage(img, 0, 0);
                const d = c.getImageData(0, 0, img.width, img.height).data;
                n = 0;
                for (let j = 0; j < d.length; j += 4) if (d[j] > 200 && d[j + 1] < 60) n++;
                if (n > 1000 || i > 30) return n;
                await new Promise(r => setTimeout(r, 100));
            }
        };
        const box = top => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;left:0;width:400px;height:200px;top:' + top + 'px'}));
        const until = async get => { for (let i = 0; i < 200 && !get(); i++) await new Promise(r => setTimeout(r, 50)); return get(); };
        return {first: bus(0, [[-6, 0], [-3, 0]]), next: bus(3), spec, mapStyle, red, box, until, wait: ms => new Promise(r => setTimeout(r, ms))};
    })();`;
    await page.evaluate(trailCode);
    const trails = await page.evaluate(async () => {
        const t = window.trailOf, el = t.box(3000), map = {current: null}, root = window.t.mountLazy(el, {ref: map, mapStyle: t.mapStyle, ...t.spec, data: t.first, startOnVisible: true});
        await t.wait(200);
        root.again({data: t.next});
        await t.wait(200);
        const waits = !map.current;
        el.scrollIntoView();
        await t.until(() => map.current?.state.get().idle);
        const red = await t.red(map.current);
        root.unmount(); el.remove(); window.scrollTo(0, 0);
        return {waits, red};
    });
    check('browser: a trail that is sent before a map with startOnVisible starts is drawn (#5349)', trails.waits && trails.red > 1000, JSON.stringify(trails));
    // `MapOverlay` with `{source, id}` of a live point as `lngLat` stays on the point (#5352).
    const pinned = await page.evaluate(async () => {
        const {createElement: h} = await import('react'), {MapOverlay} = await import('/dist/react.js'), t = window.trailOf, el = t.box(0), map = {current: null};
        const root = window.t.mountLazy(el, {ref: map, mapStyle: t.mapStyle, ...t.spec, data: t.first, children: h(MapOverlay, {lngLat: {source: 'bus', id: 1}}, h('b', {id: 'live-pin'}, 'x'))});
        const x = () => { const r = document.getElementById('live-pin')?.getBoundingClientRect(); return r && r.x + r.width / 2 - el.getBoundingClientRect().x; };
        const on = lng => t.until(() => map.current?.state.get().idle && Math.abs(x() - map.current.project([lng, 0]).x) < 1);
        const first = await on(0);
        root.again({data: t.next});
        const next = await on(3);
        root.unmount(); el.remove();
        return {first, next};
    });
    check('browser: a MapOverlay with the source and the id of a live point is on the point, and moves with it (#5352)', pinned.first && pinned.next, JSON.stringify(pinned));
    // An image as a child component: the SVG of its content is a template of the map, and it follows the component.
    const child = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), map = t.map.current._map, add = map.addImage, given = [];
        const first = ['arrow', 'photo', 'maybe', 'nested'].map(name => map.hasImage(name)).join(), apart = !document.querySelector('svg[viewBox="0 0 8 8"]');
        map.addImage = function (name, source, ...rest) { given.push(name + ' ' + source); return add.call(this, name, source, ...rest); };
        t.setPin([-74.0064, 40.7085]); // (a render with the same image gives the image no second time)
        await wait(300);
        const again = given.length;
        t.setTone('#00f');
        await wait(300);
        const changed = given.splice(0).join();
        // A change that a component inside the SVG makes.
        t.setRadius(3);
        await wait(300);
        const nested = given.splice(0).join();
        // Two components with one name: the image stays while one of them is there.
        t.setTwin(true); await wait(300);
        t.setArrow(false); await wait(300);
        const kept = map.hasImage('arrow');
        t.setTwin(false); await wait(300);
        const gone = !map.hasImage('arrow');
        // Content that becomes empty: the image goes.
        t.setFull(false); await wait(300);
        delete map.addImage;
        return {first, apart, again, changed, nested, kept, gone, emptied: !map.hasImage('maybe')};
    });
    check('browser: MapImage gives the SVG of its content to the map as a template and keeps it out of the page; it gives it again only when it changes (also inside a nested component); the image stays while a second component has its name, and goes with its content',
        child.first === 'true,true,true,true' && child.apart && child.again === 0 && /^arrow <svg[^>]*viewBox="0 0 8 8"[^>]*><path d="M4 0 8 8 0 8z" fill="\{\{color\}\}" stroke="#00f"\/?>(<\/path>)?<\/svg>$/.test(child.changed)
        && /^nested <svg[^>]*><circle cx="4" cy="4" r="3"\/?>(<\/circle>)?<\/svg>$/.test(child.nested) && child.kept && child.gone && child.emptied, JSON.stringify(child));
    // `onError` gets each error; without it the map writes the error to the console.
    const failing = await page.evaluate(async () => {
        const {createElement: h} = await import('react'), {createRoot} = await import('react-dom/client'), {MapJr} = await import('/dist/react.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const logged = [], log = console.error;
        console.error = (...a) => logged.push(a.map(x => x?.message ?? String(x)).join(' '));
        const run = async props => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const root = createRoot(el);
            root.render(h(MapJr, {mapStyle: '/no-such-style.json', attribution: false, ...props}));
            await wait(1500);
            root.unmount(); el.remove();
        };
        const got = [], infos = [];
        await run({onError: (e, info) => { got.push(e.message); infos.push(info); }});
        const loggedWithProp = logged.filter(l => l.includes('map-jr-gl')).length;
        await run({});
        // A source that fails: the second argument has its `sourceId` (#2008).
        const sourceInfos = [];
        await run({mapStyle: {version: 8, sources: {broken: {type: 'geojson', data: '/no-such-data-2008.geojson'}}, layers: [{id: 'b', type: 'circle', source: 'broken'}]}, onError: (e, info) => sourceInfos.push(info)});
        console.error = log;
        return {got, loggedWithProp, logged: logged.filter(l => l.includes('map-jr-gl')), infos: JSON.stringify(infos), sourceInfos: JSON.stringify(sourceInfos)};
    });
    check('browser: onError gets {sourceId} as its second argument for a source that fails, and {} for the style (#2008)',
        failing.infos === '[{}]' && failing.sourceInfos === '[{"sourceId":"broken"}]', JSON.stringify(failing));
    check('browser: onError gets each error, and without it the error is written to the console',
        failing.got.length === 1 && /^\[map-jr-gl\] E63 https:\/\/map-jr\.org\/e\/63 style="\S*no-such-style\.json" status=404$/.test(failing.got[0]) && failing.loggedWithProp === 0 && failing.logged.length === 1 && /^\[map-jr-gl\] E63 https:\/\/map-jr\.org\/e\/63 style="\S*no-such-style\.json" status=404$/.test(failing.logged[0]), JSON.stringify(failing));
    // The prop `pixelRatio` reaches the map at the start and when it changes (#5511).
    const ratios = await page.evaluate(async () => {
        const {createElement: h, createRef} = await import('react'), {createRoot} = await import('react-dom/client'), {MapJr} = await import('/dist/react.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'})), root = createRoot(el), ref = createRef(), widths = [];
        for (const pixelRatio of [2, 3.125, undefined]) {
            root.render(h(MapJr, {ref, mapStyle: '/style.json', style: {height: 150}, attribution: false, pixelRatio}));
            const until = performance.now() + 15000; while ((!ref.current || ref.current.description.pixelRatio !== pixelRatio) && performance.now() < until) await new Promise(r => setTimeout(r, 20));
            widths.push((await createImageBitmap(await ref.current.toBlob())).width);
        }
        root.unmount(); el.remove();
        return {widths, screen: devicePixelRatio};
    });
    check('browser: the prop pixelRatio sets the pixels of the map for each CSS pixel, and a change of it does too (#5511)', ratios.widths + '' === [400, 625, 200 * ratios.screen] + '', JSON.stringify(ratios));
    // A failed style is requested once, also when the component renders again with the same props (#2949: `update()` with the same URL retries).
    const rerender = await page.evaluate(async () => {
        const {createElement: h} = await import('react'), {createRoot} = await import('react-dom/client'), {MapJr} = await import('/dist/react.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'})), root = createRoot(el), errs = [];
        const view = () => h(MapJr, {mapStyle: '/no-such-style-2949.json', attribution: false, onError: e => errs.push(e.message)});
        root.render(view());
        await wait(1000);
        for (let n = 1; n < 4; n++) { root.render(view()); await wait(200); }
        await wait(500);
        root.unmount(); el.remove();
        return {errors: errs.length, requests: performance.getEntriesByType('resource').filter(r => r.name.includes('no-such-style-2949')).length};
    });
    check('browser: a failed style gives one error and one request when the component renders again with the same props (#2949)', rerender.errors === 1 && rerender.requests === 1, JSON.stringify(rerender));
    // #5620: the component takes layers whose `metadata` refers to itself, and new objects of them in a later render.
    const looped = await page.evaluate(async () => {
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'})), metadata = {}, ref = {current: null};
        const wait = async test => { for (let i = 0; i < 200 && !test(); i++) await new Promise(r => setTimeout(r, 100)); return test(); };
        metadata.self = metadata;
        const layers = color => [{id: 'loop', type: 'background', paint: {'background-color': color}, metadata}];
        const color = () => ref.current?._map.getStyle()?.layers.find(l => l.id === 'loop')?.paint['background-color'];
        const root = window.t.mountLazy(el, {ref, layers: layers('#f00')});
        const first = await wait(() => color() === '#f00');
        root.again({ref, layers: layers('#00f')});
        const second = await wait(() => color() === '#00f');
        root.unmount(); el.remove();
        return {first, second};
    });
    check('browser: the component takes a layer whose metadata refers to itself, and a change of it (#5620)', looped.first && looped.second, JSON.stringify(looped));
    check('browser: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await page.close();

    // The React of Next.js 14.2 in Strict Mode: the canvas survives a render of the parent, and an unmount and a remount
    // leave one map (#188).
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    const errors14 = [];
    page.on('pageerror', e => errors14.push(e.message));
    if (process.env.DEBUG) page.on('console', m => console.log('console14:', m.text().slice(0, 300)));
    await page.goto(origin + '/next14');
    await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000});
    const next14 = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), count = () => document.querySelectorAll('#frame canvas').length;
        const version = (await import('react')).version, first = count();
        t.setN(1); await wait(300); t.setN(2); await wait(300);
        const rendered = count();
        t.setShown(false); await wait(300);
        const removed = document.querySelectorAll('canvas').length;
        t.setShown(true); await wait(300); t.setN(3); await wait(300);
        return {version, first, rendered, removed, remounted: count()};
    });
    check('browser: under the React of Next.js 14.2 in Strict Mode, the canvas survives renders of the parent, and a remount gives one map',
        /canary/.test(next14.version) && next14.first === 1 && next14.rendered === 1 && next14.removed === 0 && next14.remounted === 1 && !errors14.length, JSON.stringify({...next14, errors: errors14.slice(0, 2)}));
    await page.close();
} catch (e) { check('the test run was completed', false, String(e.message).split('\n')[0]); }
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
