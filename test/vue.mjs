// Tests of the Vue adapter (`@map-jr/map-jr-gl/vue`): the server render with Vue's own server renderer, then the same page in
// a browser, where Vue takes over the HTML and the map takes over the SVG.   node test/vue.mjs   (after pnpm build)
import http from 'node:http';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {createSSRApp, h} from 'vue';
import {renderToString} from 'vue/server-renderer';
import {launch} from './launch.mjs';
import makeStyle from '../demo/style.mjs';
import {MapJr, MapOverlay} from '../dist/vue.js';
import {navigation, scale} from '../dist/controls.js';
import {survive} from '../scripts/undici-assert.mjs';

// The assertion of undici from a socket event (#2289) is logged; any other uncaught error ends the run.
survive('vue');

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
const style = makeStyle(tiles, '<a href="https://example.com/credits" onclick="x()">Example <b>tiles</b></a>'), view = {center: [-74.0065, 40.7085], zoom: 14.3};
const disc = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="{{color}}"/></svg>';
// A point for each position, with the colour for the template, and the symbol layer that draws the image at each point.
const pinData = list => ({type: 'FeatureCollection', features: list.map(([lngLat, color]) => ({type: 'Feature', properties: {color}, geometry: {type: 'Point', coordinates: lngLat}}))});
const pins = {data: {pins: pinData([[view.center, '#d00']])}, layers: [{id: 'pins', type: 'symbol', source: 'pins', layout: {'icon-image': 'disc', 'icon-allow-overlap': true, 'icon-ignore-placement': true}}]};

// 1. On the server.
const html = await renderToString(createSSRApp({render: () => h('div', {id: 'frame', style: 'width:800px;height:500px'}, [h(MapJr, {mapStyle: style, initialView: view, images: {disc}, ...pins, ssr: {width: 800, height: 500}, attribution: false})])}));
check('server: the component renders the first view as SVG, with the marker from its image (a template with the colour of the marker)', /<svg[^>]*data-map-jr-ssr/.test(html) && html.length > 20000 && html.includes('map-jr-vue') && /<circle cx="12" cy="12" r="10" fill="#d00"/.test(html), `${(html.length / 1024).toFixed(0)} KB of HTML`);
const named = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, fontFamily: 'Own Sans', locale: {'Map.Title': 'Karte'}, ssr: {width: 800, height: 500}, attribution: false})}));
const labelled = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, locale: {'Map.Title': 'Karte'}, ssr: {width: 800, height: 500, label: 'Map of Bern'}, attribution: false})}));
check('server: the ssr prop passes the font family, and the label from ssr.label or the locale text Map.Title (#1203)', /<svg[^>]*aria-label="Karte"/.test(named) && /font-family="Own Sans"/.test(named) && /<svg[^>]*aria-label="Map of Bern"/.test(labelled), (named.match(/<svg[^>]*>/)?.[0] ?? '') + ' ' + (named.match(/font-family="[^"]*"/)?.[0] ?? 'no font-family'));
const credited = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, ssr: true})}));
check('server: the credits of the sources are in the page, as text and links only, in the attribution control', !html.includes('example.com/credits') && /<div class="map-jr-ctrl-attrib-inner[^"]*"><a href="https:\/\/example.com\/credits" target="_blank" rel="noopener noreferrer">Example tiles<\/a><\/div>/.test(credited), credited.match(/ctrl-attrib-inner.{0,160}/)?.[0] ?? 'no credits');
const withControls = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, controls: [navigation(), scale()], locale: {'NavigationControl.ZoomIn': 'Zoom avant'}, nonce: 'n2', ssr: {width: 800, height: 500, attribution: false}})}));
check('server: the controls of the description are in the first view, with the locale and the nonce of the description', /<style data-map-jr-ssr="" nonce="n2">/.test(withControls) && withControls.includes('map-jr-ctrl-zoom-in') && withControls.includes('title="Zoom avant"') && withControls.includes('map-jr-ctrl-scale') && !withControls.includes('class="map-jr-ctrl-attrib-inner'), `${(withControls.length / 1024).toFixed(0)} KB of HTML`);
const small = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, ssr: {width: 800, height: 500, overrides: {building: {hidden: true}, 'building-outline': {hidden: true}, road: {minzoom: 20}}, attribution: 'Own credits'}})}));
check('server: overrides for style layers make the render smaller, and the credits can be given', small.length < html.length * 0.8 && small.includes('>Own credits</div>'), `${(small.length / 1024).toFixed(0)} KB against ${(html.length / 1024).toFixed(0)} KB`);
const plain = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view})}));
const square = c => ({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[c[0] - 0.002, c[1] - 0.002], [c[0] + 0.002, c[1] - 0.002], [c[0] + 0.002, c[1] + 0.002], [c[0] - 0.002, c[1] + 0.002], [c[0] - 0.002, c[1] - 0.002]]]}}]});
const empty = {type: 'geojson', data: {type: 'FeatureCollection', features: []}};
const extended = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, attribution: false, ssr: {timeout: 20000, allowHosts: [new URL(tiles).host]},
    sources: {own: {type: 'geojson', data: square(view.center)}, live: empty}, layers: [{id: 'own', type: 'fill', source: 'own', paint: {'fill-color': '#123456'}}, {id: 'live', type: 'fill', source: 'live', paint: {'fill-color': '#654321'}}],
    data: {live: square([view.center[0] + 0.004, view.center[1]])}})}));
check('server: the SVG has the sources and layers of the description and the GeoJSON of data', extended.includes('#123456') && extended.includes('#654321'), JSON.stringify({layers: extended.includes('#123456'), data: extended.includes('#654321')}));
// The global state of the description sets the background, and `fitMaxZoom` stops the fit at zoom 5, where the layer
// with `maxzoom: 6` shows. A fit up to zoom 22 would hide that layer (#1752).
const stateStyle = {version: 8, state: {tone: {default: '#111111'}}, sources: {wide: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[6.44, 45.95], [8.44, 45.95], [8.44, 47.95], [6.44, 47.95], [6.44, 45.95]]]}}}},
    layers: [{id: 'bg', type: 'background', paint: {'background-color': ['global-state', 'tone']}}, {id: 'low', type: 'fill', source: 'wide', maxzoom: 6, paint: {'fill-color': '#abcdef'}}]};
const stated = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: stateStyle, globalState: {tone: '#fedcba'}, initialView: {bounds: [7.43, 46.94, 7.45, 46.96], fitMaxZoom: 5}, ssr: {width: 400, height: 300}, attribution: false})}));
check('server: the ssr prop passes globalState and initialView.fitMaxZoom to the server renderer', stated.includes('#fedcba') && !stated.includes('#111111') && stated.includes('#abcdef'), JSON.stringify({globalState: stated.includes('#fedcba'), fitMaxZoom: stated.includes('#abcdef')}));
// The component passes maxPitch, padding, renderWorldCopies, maxBounds and centerElevation to the server render: each one
// moves the dots as it does in the render of renderToSVG (#3184). (Pitch 80 with maxPitch 40 is drawn at pitch 40.)
const dotStyle = {version: 8, sources: {d: {type: 'geojson', data: {type: 'FeatureCollection', features: [[0, 0], [0, 0.005], [170, 0]].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))}}},
    layers: [{id: 'd', type: 'circle', source: 'd', paint: {'circle-radius': 5, 'circle-color': '#f00'}}]};
const dotsOf = html => [...html.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => `${(+m[1]).toFixed(1)},${(+m[2]).toFixed(1)}`).sort().join(' ');
const viewFields = {
    maxPitch: [{center: [0, 0], zoom: 14, pitch: 80}, 40], padding: [{center: [0, 0], zoom: 3}, {left: 300}], renderWorldCopies: [{center: [170, 0], zoom: 1}, false],
    maxBounds: [{center: [20, 0], zoom: 5}, [[-10, -10], [10, 10]]], centerElevation: [{center: [0, 0], zoom: 14, pitch: 60}, 2000],
};
const {renderToSVG, firstViewOptions} = await import('../dist/server.js');
const unpassed = [];
for (const [field, [initialView, value]] of Object.entries(viewFields)) {
    const vue = dotsOf(await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: dotStyle, initialView, [field]: value, ssr: {width: 800, height: 400}, attribution: false})})));
    const svg = async d => dotsOf((await renderToSVG(firstViewOptions({style: dotStyle, initialView, ...d}, {width: 800, height: 400}))).svg);
    const server = await svg({[field]: value}), without = await svg({});
    if (vue !== server || server === without) unpassed.push(`${field}: ${vue} | ${server} | without ${without}`);
}
check('server: the ssr prop passes maxPitch, padding, renderWorldCopies, maxBounds and centerElevation to the server renderer', !unpassed.length, unpassed.join(' || '));
// A render that fails: the page has no first view, the console has one message, and a listener of `error` gets the error.
const failing = async (props) => {
    const logged = [], emitted = [], thrown = [], error = console.error;
    console.error = (...args) => logged.push(args.join(' '));
    const app = createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, onError: e => emitted.push(e), ...props})});
    app.config.errorHandler = e => thrown.push(e.message);
    let page = '';
    try { page = await renderToString(app); } catch (e) { thrown.push(e.message); } finally { console.error = error; }
    return {page, logged, emitted, thrown};
};
const guarded = await failing({ssr: {allowHosts: ['other.example.com']}});
check('server: the ssr prop passes allowHosts to the server renderer', guarded.logged.length === 1 && guarded.logged[0].includes('allowHosts'), (guarded.logged[0] ?? guarded.thrown[0] ?? '').slice(0, 200));
// The `fetch` of `ssr` is the function of the render, and a key that `ssr` does not declare gets the warning E3303 of the server renderer, once (#3390).
const fetched = [], warned = [], warn = console.warn;
console.warn = (...args) => warned.push(args.join(' '));
const withFetch = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, attribution: false, ssr: {width: 800, height: 500, fetch: (url, init) => { fetched.push(String(url)); return fetch(url, init); }, fech: 1}})}));
console.warn = warn;
check('server: the fetch of the ssr prop is called, and an option that ssr does not declare gets one message with its name (#3390)', /<svg[^>]*data-map-jr-ssr/.test(withFetch) && fetched.length > 0 && warned.length === 1 && /^\[map-jr-gl\] E3303 .*"fech".*Did you mean "fetch"/.test(warned[0]), JSON.stringify({calls: fetched.length, svg: /<svg/.test(withFetch), warned: warned.map(w => w.slice(0, 60))}));
// `ssr: {terrain: null}` renders the first view flat, while the prop `terrain` is the terrain of the map (#3569): the elevation tiles are requested
// for the first view without the option and not with it.
{
    const demSources = {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14}}, relief = {source: 'dem', exaggeration: 1};
    const requested = [], dem = async (url, init) => String(url).startsWith('https://dem.test/') ? (requested.push(String(url)), new Response('no', {status: 404})) : fetch(url, init);
    const log = console.warn;
    console.warn = () => {};
    const render = async ssr => { requested.length = 0; await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: {...view, pitch: 50}, sources: demSources, terrain: relief, attribution: false, ssr: {width: 800, height: 500, fetch: dem, ...ssr}})})); return requested.length; };
    const raised = await render({}), flat = await render({terrain: null});
    console.warn = log;
    check('server: ssr.terrain: null renders the first view without the terrain of the prop terrain, and no option keeps it (#3569)', raised > 0 && flat === 0, JSON.stringify({elevationRequestsWithTerrain: raised, withTerrainNull: flat}));
}
// (A tile server that answers 500 for each tile, and a style whose source has its tiles there.)
const broken = http.createServer((req, res) => { res.writeHead(500); res.end(); });
await new Promise(resolve => broken.listen(0, '127.0.0.1', resolve));
const down = await failing({mapStyle: makeStyle(`http://127.0.0.1:${broken.address().port}/{z}/{x}/{y}.pbf`, 'Example tiles'), ssr: {width: 800, height: 500}});
const silent = await failing({mapStyle: makeStyle(`http://127.0.0.1:${broken.address().port}/{z}/{x}/{y}.pbf`, 'Example tiles'), ssr: true, onError: undefined});
broken.close();
check('server: a tile with status 500 gives the page without the first view, one message in the console and one error event (#706)',
    down.page.includes('map-jr-vue') && !down.page.includes('<svg') && !down.thrown.length && down.logged.length === 1 && down.logged[0].startsWith('[map-jr-gl] E706 https://map-jr.org/e/706 message="') && down.logged[0].includes('500') && down.emitted.length === 1 && down.emitted[0] instanceof Error && down.emitted[0].message === down.logged[0]
    && silent.page.includes('map-jr-vue') && !silent.thrown.length && silent.logged.length === 1,
    JSON.stringify({page: down.page.slice(0, 80), thrown: down.thrown, logged: down.logged.map(m => m.slice(0, 200)), emitted: down.emitted.length, silent: {thrown: silent.thrown, logged: silent.logged.length}}));
check('server: without the ssr prop the component renders an empty element', !plain.includes('<svg') && plain.includes('map-jr-vue'), plain.slice(0, 120));

// `ssr="controls"` renders the controls and the attribution with their style sheet, with no picture and no tile (#4753).
const onlyTiles = [], onlyControls = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, controls: [navigation(), scale()], ssr: 'controls', onTiles: list => onlyTiles.push(...list)})}));
const onlyAsked = [];
await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, controls: [navigation()], ssr: {controlsOnly: true, fetch: (url, init) => { onlyAsked.push(String(url)); return fetch(url, init); }}})}));
check('server: ssr="controls" renders the controls and the credits with their style sheet, and no picture and no tile (#4753)', !/<svg[^>]*data-map-jr-ssr/.test(onlyControls) && /<style data-map-jr-ssr="">/.test(onlyControls) && onlyControls.includes('map-jr-ssr-layer') && onlyControls.includes('map-jr-ctrl-zoom-in') && onlyControls.includes('map-jr-ctrl-scale') && onlyControls.includes('>Example tiles</a>') && !onlyTiles.length && !onlyAsked.length,
    JSON.stringify({kb: +(onlyControls.length / 1024).toFixed(1), tiles: onlyTiles.length, asked: onlyAsked.slice(0, 3)}));
const oddWarned = [], oddWarn = console.warn;
console.warn = m => oddWarned.push(String(m));
const odd = await renderToString(createSSRApp({render: () => h(MapJr, {mapStyle: style, initialView: view, ssr: 'controlz'})})).finally(() => { console.warn = oddWarn; });
check('server: another string in the prop ssr gives one message and no first view (#4753)', !odd.includes('data-map-jr-ssr') && oddWarned.length === 1 && oddWarned[0].includes('E4753'), JSON.stringify(oddWarned.map(m => m.slice(0, 160))));
const controlsPage = await renderToString(createSSRApp({render: () => h('div', {id: 'frame', style: 'width:800px;height:500px'}, [h(MapJr, {mapStyle: style, initialView: view, images: {disc}, ...pins, controls: [navigation(), scale({position: 'bottom-left'})], ssr: 'controls'})])}));
const bare = await renderToString(createSSRApp({render: () => h('div', {id: 'frame', style: 'width:800px;height:500px'}, [h(MapJr, {mapStyle: style, initialView: view, images: {disc}, ...pins, attribution: false})])}));

// Pages with a Content Security Policy that blocks `style` attributes, without and with a nonce (#5365). The CSS of the page sizes
// the box, and the application gives the second map a `style` of its own.
const cspStyle = {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}]}, CSP = {'/csp': "style-src 'self'", '/csp-nonce': "style-src 'self' 'nonce-n5365'"};
const cspApp = `const app = nonce => ({render: () => ['a', 'b'].map(id => h('div', {id, class: 'box'}, [h(MapJr, {mapStyle: ${JSON.stringify(cspStyle)}, initialView: {center: [10, 20], zoom: 4}, attribution: false, nonce, ssr: {width: 600, height: 200}, onLoad: () => globalThis.loads++, ...(id === 'b' && {startOnVisible: true, style: {width: '50%'}})}, id === 'a' ? {default: () => [h(MapOverlay, {lngLat: [10, 20], class: 'csp-overlay'}, () => 'here'), h('div', {class: 'legend'}, 'Legend')]} : undefined)]))})`;
const cspPages = {};
for (const path of Object.keys(CSP)) cspPages[path] = await renderToString(createSSRApp(new Function('h', 'MapJr', 'MapOverlay', `${cspApp}; return app;`)(h, MapJr, MapOverlay)(path === '/csp' ? undefined : 'n5365')));

// 2. In a browser: the page from the server, then Vue and the map.
const types = {'.js': 'text/javascript', '.json': 'application/json'};
const client = `import {createSSRApp, createApp, h, ref} from 'vue';
import {MapJr, MapOverlay, MapImage} from '/dist/vue.js';
import {navigation, scale} from '/dist/controls.js';
const style = await (await fetch('/style.json')).json();
const view = ref(${JSON.stringify(view)}), data = ref(${JSON.stringify(pins.data)}), pinLayers = ref(${JSON.stringify(pins.layers)}), layers = ref(['water', 'park', 'building']), images = ref({dot: '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>', disc: ${JSON.stringify(disc)}});
const tone = ref('#fff'), arrow = ref(true), twin = ref(false), full = ref(true), radius = ref(2);
// (A component inside the SVG of an image: its own change must reach the map.)
const Dot = {render: () => h('circle', {cx: 4, cy: 4, r: radius.value})};
const t = window.t = {view, data, pinLayers, layers, images, tone, arrow, twin, full, radius, moves: [], asked: [], clicks: [], drags: [], hovers: [], loads: 0, order: [], views: 0, map: ref(null), mode: ref('none'), many: ref(false), gone: ref(false), pin: ref([-74.0065, 40.7085]), tip: ref(true), closed: 0, home: ref([-74.01, 40.705]), dragged: [], projection: ref(null)};
const make = (create, ssr) => create({render: () => h('div', {id: 'frame', style: 'width:800px;height:500px'}, [h(MapJr, {ref: t.map, mapStyle: style, controls: [navigation(), scale({position: 'bottom-left'})], ...(ssr ? {initialView: view.value, ...(ssr === 'svg' ? {ssr: {width: 800, height: 500}} : {})} : {view: view.value, 'onUpdate:view': v => { t.views++; view.value = v; }, interactiveLayers: layers.value, onClick: e => t.clicks.push(e), onFeaturedrag: e => t.drags.push(e.phase + ':' + e.id + ':' + e.layer), onHover: e => t.hovers.push(e)}), data: data.value, layers: pinLayers.value, images: images.value, projection: t.projection.value, attribution: false, onLoad: host => { t.loads++; t.loadHost = host; t.order.push('load:' + t.map.value.state.get().idle); }, onIdle: () => t.order.push('idle'), onMoveend: e => t.moves.push(e.type + ' ' + typeof e.target.state.get().view.zoom),
  // An image that the style asks for and the map does not have: the application adds it to the prop images.
  onStyleimagemissing: e => { t.asked.push(e.id); if (!images.value[e.id]) images.value[e.id] = '<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>'; }}, ssr ? undefined : {default: () => (t.renders = (t.renders ?? 0) + 1, [h(MapOverlay, {lngLat: t.pin.value, anchor: 'bottom', 'data-own': '', class: 'own-class', style: 'color: rgb(255, 0, 0)'}, () => h('b', {id: 'own-pin'}, 'here')), arrow.value ? h(MapImage, {name: 'arrow', params: ['color']}, {default: ({color}) => h('svg', {viewBox: '0 0 8 8'}, [h('path', {d: 'M4 0 8 8 0 8z', fill: color, stroke: tone.value})])}) : null, twin.value ? h(MapImage, {name: 'arrow'}, () => h('svg', {viewBox: '0 0 8 8'}, [h('path', {d: 'M4 0 8 8 0 8z'})])) : null,
  h(MapImage, {name: 'maybe'}, () => full.value ? h('svg', {viewBox: '0 0 8 8'}, [h('style', 'p{color:rgb(1,2,3)}'), h('rect', {id: 'in-image', width: 8, height: 8})]) : null),
  h(MapImage, {name: 'nested'}, () => h('svg', {viewBox: '0 0 8 8'}, [h(Dot)])),
  h(MapImage, {name: 'photo', src: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%224%22 height=%224%22/%3E', width: 4, height: 4}), h(MapOverlay, {lngLat: [-74.002, 40.7095], anchor: 'bottom', color: '#d6453d'}, t.mode.value === 'content' ? () => h('i', {id: 'toggle-content'}) : t.mode.value === 'empty' ? () => [t.mode.value === 'x' ? h('b') : null] : undefined), h(MapOverlay, {lngLat: t.pin.value}, () => h('i', {id: 'bare-pin'}, 'bare')), h(MapOverlay, {lngLat: [-73.4, 41.3]}, () => t.many.value ? [h('i', {class: 'many'})] : []), h(MapOverlay, {lngLat: [-73.4, 41.4]}, t.many.value ? () => h('i', {class: 'many'}) : undefined), t.gone.value ? null : h(MapOverlay, {lngLat: [-73.4, 41.5]}, () => t.many.value ? [h('i', {class: 'many'})] : []), h(MapOverlay, {lngLat: [-73.4, 41.6]}, () => t.many.value ? [h('i', {class: 'many'})] : []), h(MapOverlay, {lngLat: t.home.value, draggable: true, onDragstart: p => t.dragged.push('start ' + p.length), onDragend: p => { t.dragged.push('end'); t.home.value = p; }, onClick: () => t.dragged.push('click')}, () => h('u', {id: 'drag-pin', style: 'display:block;width:16px;height:16px'}, '')), t.tip.value ? h(MapOverlay, {lngLat: t.pin.value, popup: true, 'pointer-events-none': '', onClose: () => { t.closed++; t.tip.value = false; }}, () => h('span', {id: 'own-tip'}, 'A popup')) : null])})])});
// (A page that allows only the policy map-jr-gl of Trusted Types: the component mounts without the policy vue, #2896.)
if (location.search === '?tt') createApp({render: () => h('div', {id: 'frame', style: 'width:800px;height:500px'}, [h(MapJr, {mapStyle: style, initialView: view.value, attribution: false, onLoad: () => t.loads++})])}).mount('#app'); else
if (location.search === '?ssr') make(createSSRApp, 'svg').mount('#app'); else if (location.search === '?bare' || location.search === '?controls') make(createSSRApp, 'bare').mount('#app'); else make(createApp, false).mount('#app');
window.ready = true;`;
// For the page of `ssr="controls"`: at each frame, the zoom-in buttons that the page shows and the place of the first one.
const SEEN = `<script>window.seen = []; (function look() { const shown = [...document.querySelectorAll('.map-jr-ctrl-zoom-in')].filter(b => b.getClientRects().length && getComputedStyle(b).visibility === 'visible'), r = shown[0]?.getBoundingClientRect(); const s = shown.length + (r ? ' at ' + Math.round(r.x) + ',' + Math.round(r.y) : ''); if (window.seen.at(-1)?.[0] !== s) window.seen.push([s, Math.round(performance.now())]); if (!window.stopSeen) requestAnimationFrame(look); })();</script>`;
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), send = (body, type) => { res.writeHead(200, {'content-type': type, ...url.search === '?tt' && type === 'text/html' ? {'content-security-policy': "require-trusted-types-for 'script'; trusted-types map-jr-gl"} : {}}); res.end(body); };
    try {
        if (url.pathname === '/') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0"><script type="importmap">{"imports": {"vue": "/vue.js"}}</script><script>window.shifts = []; try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.shifts.push(+e.value.toFixed(4)); }).observe({type: 'layout-shift', buffered: true}); } catch { window.shifts = null; }</script><div id="app">${url.search === '?ssr' ? html : url.search === '?bare' ? bare : url.search === '?controls' ? controlsPage : ''}</div>${url.search === '?controls' ? SEEN : ''}<p id="after">Text after the map</p><script type="module" src="/client.js${url.search}"></script>`, 'text/html');
        if (CSP[url.pathname]) {
            res.writeHead(200, {'content-type': 'text/html', 'content-security-policy': CSP[url.pathname]});
            return res.end(`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/box.css"><script type="importmap">{"imports": {"vue": "/vue.js"}}</script><div id="app">${cspPages[url.pathname]}</div><script type="module">import {createSSRApp, h} from 'vue'; import {MapJr, MapOverlay} from '/dist/vue.js'; window.loads = 0; ${cspApp}; createSSRApp(app(${url.pathname === '/csp' ? '' : "'n5365'"})).mount('#app');</script>`);
        }
        if (url.pathname === '/box.css') return send('.box{width:600px;height:200px}.legend{position:absolute;left:250px;top:50px;width:100px;height:100px;background:#fff}', 'text/css');
        if (url.pathname === '/client.js') return send(client, 'text/javascript');
        if (url.pathname === '/style.json') return send(JSON.stringify(style), 'application/json');
        if (url.pathname === '/vue.js') return send(readFileSync(path.join(root, 'node_modules/vue/dist/vue.esm-browser.js')), 'text/javascript'); // (the build with warnings)
        send(readFileSync(path.join(root, url.pathname)), types[path.extname(url.pathname)] ?? 'application/octet-stream');
    } catch { res.writeHead(404); res.end(); }
}).listen(0);
const origin = `http://localhost:${server.address().port}`, browser = await launch();
try {
    // The page from the server: the SVG is there before any script, Vue finds no difference, the map replaces the SVG.
    let page = await browser.newPage({viewport: {width: 900, height: 600}, javaScriptEnabled: false});
    await page.goto(origin + '/?ssr');
    check('browser, without scripts: the page shows the SVG of the server', await page.locator('svg[data-map-jr-ssr]').count() === 1);
    const afterBefore = await page.evaluate(() => Math.round(document.getElementById('after').getBoundingClientRect().top)).catch(() => null) ?? Math.round((await page.locator('#after').boundingBox()).y);
    await page.close();
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    const warnings = [], errors = [];
    page.on('console', m => { if (/warn|error/.test(m.type()) && /hydrat|mismatch/i.test(m.text())) warnings.push(m.text().split('\n')[0]); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/?ssr');
    await page.waitForFunction(() => window.ready);
    const early = await page.evaluate(() => ({svg: !!document.querySelector('svg[data-map-jr-ssr]')}));
    await page.waitForFunction(() => window.t.loads > 0, null, {timeout: 60000});
    await page.waitForTimeout(1000);
    const late = await page.evaluate(() => ({svg: !!document.querySelector('svg[data-map-jr-ssr]'), canvas: !!document.querySelector('#frame canvas'), loaded: window.t.map.value.state.get().loaded}));
    // No layout shift: the element of the map has its size from the page, and the takeover changes nothing around it.
    // (The browser reports shifts in Chromium only. The position of the text after the map is compared in each browser.)
    const shift = await page.evaluate(() => ({shifts: window.shifts, after: Math.round(document.getElementById('after').getBoundingClientRect().top), frame: (r => [r.width, r.height])(document.getElementById('frame').getBoundingClientRect())}));
    check('browser: no layout shift when the map takes over the server render', (shift.shifts === null || shift.shifts.length === 0) && shift.after === afterBefore && shift.frame.join() === '800,500', JSON.stringify({...shift, afterBefore}));
    check('browser: Vue takes over the HTML of the server without a difference, and the map takes over the SVG', early.svg && !late.svg && late.canvas && late.loaded && !warnings.length && !errors.length, JSON.stringify({early, late, warnings: warnings.slice(0, 2), errors: errors.slice(0, 2)}));
    const controlsWithSsr = await page.evaluate(() => document.querySelectorAll('#frame .map-jr-ctrl-group, #frame .map-jr-ctrl-scale').length);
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
        if (!await p.locator('.csp-overlay').isVisible()) problems.push('the overlay does not show');
        check(`browser: a server-rendered map has the size of its box under the policy ${CSP[path]} (#5365)`, sizes.join() === '600x200,300x200' && !problems.length, JSON.stringify({sizes, problems: problems.slice(0, 3)}));
        await p.close();
        if (path !== '/csp-nonce') continue;
        // With the nonce, the server HTML has no `style` attribute of its own, and the first view has its size with no script.
        const still = await browser.newPage({viewport: {width: 900, height: 600}, javaScriptEnabled: false});
        await still.goto(origin + path);
        const box = await still.locator('#a svg[data-map-jr-ssr]').boundingBox(), overlay = await still.locator('#a .csp-overlay').isVisible(), html = await still.locator('#a').innerHTML();
        check('server: with a nonce, the first view has the size of its box before the script runs, and the HTML has no style attribute (#5365)', box?.width === 600 && box.height === 200 && !/ style="/.test(html) && !overlay, JSON.stringify({box, overlay, styles: html.match(/ style="[^"]*"/g)?.slice(0, 3)}));
        await still.close();
    }
    // The page from a server without the ssr prop: an empty element from the server, then the map with its controls.
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    page.on('console', m => { if (/warn|error/.test(m.type()) && /hydrat|mismatch/i.test(m.text())) warnings.push(m.text().split('\n')[0]); });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/?bare');
    await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000});
    const controlsBare = await page.evaluate(() => document.querySelectorAll('#frame .map-jr-ctrl-group, #frame .map-jr-ctrl-scale').length);
    const bareShift = await page.evaluate(() => ({shifts: window.shifts, after: Math.round(document.getElementById('after').getBoundingClientRect().top)}));
    check('browser: no layout shift when the map starts in an empty element from the server', (bareShift.shifts === null || bareShift.shifts.length === 0) && bareShift.after === afterBefore, JSON.stringify(bareShift));
    check('browser: controls show on a page from a server, with the ssr prop and without it', controlsWithSsr >= 2 && controlsBare >= 2 && !warnings.length && !errors.length, JSON.stringify({controlsWithSsr, controlsBare, warnings: warnings.slice(0, 2), errors: errors.slice(0, 2)}));
    await page.close();
    // The page of `ssr="controls"` (#4753): the controls and the credits are there before any script, Vue finds no difference, and the
    // page shows one set of controls in one place at each frame until the map has taken over.
    page = await browser.newPage({viewport: {width: 900, height: 600}, javaScriptEnabled: false});
    await page.goto(origin + '/?controls');
    const staticControls = await page.evaluate(() => ({layer: document.querySelectorAll('.map-jr-ssr-layer .map-jr-ctrl-zoom-in').length, scale: document.querySelectorAll('.map-jr-ssr-layer .map-jr-ctrl-scale').length, credits: /Example tiles/.test(document.querySelector('.map-jr-ssr-layer .map-jr-ctrl-attrib-inner')?.textContent ?? ''), svg: document.querySelectorAll('svg[data-map-jr-ssr]').length}));
    await page.close();
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    const controlsWarnings = [], controlsErrors = [];
    page.on('console', m => { if (/warn|error/.test(m.type()) && /hydrat|mismatch/i.test(m.text())) controlsWarnings.push(m.text().split('\n')[0]); });
    page.on('pageerror', e => controlsErrors.push(e.message));
    await page.goto(origin + '/?controls');
    await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000});
    // (The frames after `load`, in which the live controls show.)
    await page.waitForTimeout(1000);
    const takeover = await page.evaluate(() => { window.stopSeen = true; return {seen: window.seen, left: document.querySelectorAll('[data-map-jr-ssr]').length, live: document.querySelectorAll('#frame .map-jr-ctrl-zoom-in').length}; });
    const states = new Set(takeover.seen.map(([s]) => s));
    check('browser: ssr="controls" shows the controls before any script, and the map takes over with one set of controls in one place at each frame (#4753)',
        staticControls.layer === 1 && staticControls.scale === 1 && staticControls.credits && !staticControls.svg && states.size === 1 && [...states][0].startsWith('1 at ') && !takeover.left && takeover.live === 1 && !controlsWarnings.length && !controlsErrors.length,
        JSON.stringify({staticControls, ...takeover, warnings: controlsWarnings.slice(0, 2), errors: controlsErrors.slice(0, 2)}));
    await page.close();
    // A page that requires Trusted Types and allows only the policy map-jr-gl: the component mounts with createApp (#2896).
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    const ttErrors = [];
    page.on('pageerror', e => ttErrors.push(e.message));
    await page.goto(origin + '/?tt');
    const ttLoaded = await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000}).then(() => true, () => false);
    check('browser: the component mounts on a page that allows only the Trusted Types policy map-jr-gl (#2896)', ttLoaded && !ttErrors.length, JSON.stringify({ttLoaded, errors: ttErrors.slice(0, 2)}));
    await page.close();

    // The component in the browser only: v-model:view, the points of data, the pointer, and the end.
    page = await browser.newPage({viewport: {width: 900, height: 600}});
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/');
    await page.waitForFunction(() => window.t?.loads > 0, null, {timeout: 60000});
    await page.waitForFunction(() => window.t.order.includes('idle'), null, {timeout: 60000});
    const order = await page.evaluate(() => window.t.order.slice(0, 2));
    check('browser: the component emits load before the first idle, and the map is not idle yet at load', order[0] === 'load:false' && order[1] === 'idle', JSON.stringify(order));
    // v-model:view gets the first view once, and the view that it gives back moves nothing: a move would report a second view (#1135).
    const firstView = await page.evaluate(() => ({views: window.t.views, zoom: window.t.view.value.zoom, bounds: !!window.t.view.value.bounds, }));
    check('browser: update:view comes once with the first view, and v-model:view giving it back moves nothing (#1135)', firstView.views === 1 && firstView.bounds, JSON.stringify(firstView));
    const exposed = await page.evaluate(() => { const r = window.t.map.value, m = window.t.loadHost; return {members: typeof r.queryFeatures === 'function' && typeof r.moveTo === 'function' && 'queryFeatures' in r, store: r.state === m.state && r.description === m.description, noMap: !('map' in r) && r.map === undefined, same: r.queryFeatures === r.queryFeatures, keys: Object.keys(r).includes('queryFeatures') && Object.keys(r).includes('state'), gives: typeof m.moveTo === 'function'}; });
    check('browser: the template ref exposes the members of the map that load gives, and has no member map (#265, #1151)', exposed.members && exposed.store && exposed.noMap && exposed.same && exposed.keys && exposed.gives, JSON.stringify(exposed));
    const model = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.value;
        host.moveTo({zoom: 15, duration: 200});
        for (let i = 0; i < 80 && !(t.view.value.zoom === 15 && !host.state.get().moving); i++) await wait(100);
        const followed = t.view.value.zoom;
        t.view.value = {center: [-74.0, 40.71], zoom: 13.5, bearing: 0, pitch: 0}; // the application moves the map
        await wait(800);
        const moved = host.state.get().view.zoom;
        t.view.value.zoom = 14.2; // a field of the view, in place
        await wait(800);
        const field = host.state.get().view.zoom;
        // (A point is a feature of the symbol layer "pins".)
        const at = async lngLat => (await host.queryFeatures(host.project(lngLat), {layers: ['pins']})).length ? 1 : 0;
        const pinData = list => ({type: 'FeatureCollection', features: list.map(([lngLat, color]) => ({type: 'Feature', properties: {color}, geometry: {type: 'Point', coordinates: lngLat}}))});
        // A change of the data of a source is a new object: a point more, a point replaced.
        t.data.value = {pins: pinData([[[-74.0065, 40.7085], '#d00'], [[-74.0, 40.71], '#00d']])};
        await wait(600);
        const pushed = await at([-74.0, 40.71]);
        t.data.value = {pins: pinData([[[-73.99, 40.71], '#0a0'], [[-74.0, 40.71], '#00d']])};
        await wait(600);
        const replaced = [await at([-74.0065, 40.7085]), await at([-73.99, 40.71])];
        // A key of `data` in place: the map gets the new object.
        t.data.value.pins = pinData([[[-74.0065, 40.7085], '#d00']]);
        await wait(600);
        const before = await at([-74.0065, 40.7085]);
        t.pinLayers.value = [];
        t.data.value = {};
        // An image of the prop `images`, and a change in place that removes it.
        const image = host._map.hasImage('dot');
        delete t.images.value.dot;
        await wait(600);
        return {events: t.moves[0], asked: t.asked.length, added: t.asked.length > 0 && t.asked.every(id => host._map.hasImage(id)), image, imageAfter: host._map.hasImage('dot'), followed, moved, field, views: t.views, pushed, replaced: replaced.join(), before, after: host._map.getLayer('pins') ? 1 : 0};
    });
    check('browser: an event of the map is an event of the component (moveend), and an image that the style asks for (styleimagemissing) is on the map after the listener adds it to the prop images', model.events === 'moveend number' && model.asked > 0 && model.added, JSON.stringify({events: model.events, asked: model.asked, added: model.added}));
    // The prop projection is the field `projection` of the description (#463).
    const projected = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.value, events = [];
        const stop = host.listen('projectiontransition', e => events.push(e.newProjection));
        t.projection.value = {type: 'globe'};
        await wait(300);
        const on = host._map.getProjection()?.type;
        t.projection.value = null;
        await wait(300);
        stop();
        return {on, off: host._map.getProjection()?.type ?? 'none', events};
    });
    check('browser: the prop projection sets the projection of the map, and null gives back that of the style', JSON.stringify(projected) === JSON.stringify({on: 'globe', off: 'none', events: ['globe', 'mercator']}), JSON.stringify(projected));
    check('browser: v-model:view follows the map and moves it; the points of data, the layers and the images follow their props', model.image && !model.imageAfter && model.followed === 15 && model.moved === 13.5 && model.field === 14.2 && model.views > 2 && model.pushed === 1 && model.replaced === '0,1' && model.before === 1 && model.after === 0, JSON.stringify(model));
    // A button that sets a field of v-model:view back to its value before a movement: the ref holds the object of the last report, which Vue changes in place, so the zoom
    // is read from the camera (#5091).
    const back = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.value, zoom = () => host._map.getZoom(), until = async test => { for (let i = 0; i < 100 && !test(); i++) await wait(100); };
        host.moveTo({zoom: 15, duration: 200});
        await until(() => t.view.value.zoom === 15 && !host.state.get().moving);
        const away = zoom(), marks = Object.getOwnPropertySymbols(host.description.view.center).length; // (the mark of the report, which tells an echo through another map)
        t.view.value.zoom = 14.2;
        await until(() => zoom() === 14.2 && host.state.get().view.zoom === 14.2); // (the report of the worker comes later than the camera)
        await wait(300);
        return {away, marks, zoom: zoom(), ref: t.view.value.zoom, state: host.state.get().view.zoom};
    });
    check('browser: a field of v-model:view set back to its value before a movement moves the map, and the description keeps the mark of the report (#5091)', back.away === 15 && back.marks === 1 && back.zoom === 14.2 && back.ref === 14.2 && back.state === 14.2, JSON.stringify(back));
    // A component without the prop terrain gives `undefined` to the description, which keeps the terrain of the style; `null` would make the map flat (#1104).
    const unsetTerrain = await page.evaluate(() => { const d = t.map.value.description; return d.terrain === undefined ? 'undefined' : JSON.stringify(d.terrain); });
    check('browser: without the prop terrain, the description has terrain undefined, so the map keeps the terrain of the style (#1104)', unsetTerrain === 'undefined', unsetTerrain);
    // An image as a child component: the SVG of its slot is a template of the map, and it follows the component.
    const child = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), map = t.map.value._map, add = map.addImage, given = [];
        const first = ['arrow', 'photo', 'maybe', 'nested'].map(name => map.hasImage(name)).join();
        // (The SVG is not in the page: its <style> is no style of the page, and its id is no id of the page.)
        const p = document.body.appendChild(document.createElement('p')), apart = !document.querySelector('svg[viewBox="0 0 8 8"]') && !document.getElementById('in-image') && getComputedStyle(p).color !== 'rgb(1, 2, 3)';
        p.remove();
        map.addImage = function (name, source, ...rest) { given.push(name + ' ' + source); return add.call(this, name, source, ...rest); };
        t.view.value = {...t.view.value}; // (a render with the same content gives the image no second time)
        await wait(300);
        const again = given.length;
        t.tone.value = '#00f';
        await wait(300);
        const changed = given.splice(0).join();
        // A change that a component inside the SVG makes.
        t.radius.value = 3;
        await wait(300);
        const nested = given.splice(0).join();
        // Two components with one name: the image stays while one of them is there.
        t.twin.value = true; await wait(300);
        t.arrow.value = false; await wait(300);
        const kept = map.hasImage('arrow');
        t.twin.value = false; await wait(300);
        const gone = !map.hasImage('arrow');
        // Content that becomes empty: the image goes.
        t.full.value = false; await wait(300);
        delete map.addImage;
        return {first, apart, again, changed, nested, kept, gone, emptied: !map.hasImage('maybe')};
    });
    check('browser: MapImage gives the SVG of its slot to the map as a template and keeps it out of the page; it gives it again only when it changes (also inside a nested component); the image stays while a second component has its name, and goes with its content',
        child.first === 'true,true,true,true' && child.apart && child.again === 0 && /^arrow <svg[^>]*viewBox="0 0 8 8"[^>]*><path d="M4 0 8 8 0 8z" fill="\{\{color\}\}" stroke="#00f"\/?>(<\/path>)?<\/svg>$/.test(child.changed)
        && /^nested <svg[^>]*><circle cx="4" cy="4" r="3"\/?>(<\/circle>)?<\/svg>$/.test(child.nested) && child.kept && child.gone && child.emptied, JSON.stringify(child));
    // Elements of the page on the map: a marker with own content and a popup, as child components.
    const overlays = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.value;
        // Waits until `ok()` is true, for at most 5 s (a fixed wait failed on a loaded machine, #711).
        const until = async ok => { for (const end = performance.now() + 5000; !ok() && performance.now() < end;) await wait(50); };
        const near = (el, lngLat, frame) => { const r = el?.getBoundingClientRect(), q = host.project(lngLat); return !!r?.width && Math.abs(r.x + r.width / 2 - frame.x - q.x) < 3 && Math.abs(r.bottom - frame.y - q.y) < 3; };
        const where = id => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.width ? [Math.round(r.x + r.width / 2), Math.round(r.bottom)] : null; };
        const frame = document.getElementById('frame').getBoundingClientRect();
        host.moveTo({center: [-74.0065, 40.7085], zoom: 14});
        await until(() => !host.state.get().moving && Math.abs(host.state.get().view.zoom - 14) < 1e-6 && near(document.getElementById('own-pin'), [-74.0065, 40.7085], frame) && !!document.querySelector('.map-jr-popup #own-tip'));
        const at = host.project([-74.0065, 40.7085]);
        const pin = where('own-pin'), tip = !!document.querySelector('.map-jr-popup #own-tip');
        t.pin.value = [-74.0, 40.71];
        await until(() => near(document.getElementById('own-pin'), [-74.0, 40.71], frame));
        // Attributes that are not props fall through to the element, and the content stays visible after a re-render (#161).
        const box = document.getElementById('own-pin')?.parentElement, tipShown = !!document.getElementById('own-tip')?.getClientRects().length;
        const attrsOk = !!box && box.hasAttribute('data-own') && box.classList.contains('own-class') && getComputedStyle(box).color === 'rgb(255, 0, 0)' && box.style.display !== 'none';
        const moved = where('own-pin'), expect = host.project([-74.0, 40.71]);
        // The overlay keeps position absolute and its place after re-renders, with and without fallthrough attributes (#243).
        const kept = [];
        for (const p of [[-74.003, 40.709], [-74.001, 40.711], [-74.0, 40.71]]) {
            t.pin.value = p;
            await until(() => { const b = document.getElementById('bare-pin')?.parentElement?.getBoundingClientRect(), q = host.project(p); return !!b?.width && Math.abs(b.x + b.width / 2 - frame.x - q.x) < 3 && Math.abs(b.y + b.height / 2 - frame.y - q.y) < 3; });
            const bare = document.getElementById('bare-pin')?.parentElement, own = document.getElementById('own-pin')?.parentElement, r = bare?.getBoundingClientRect(), q = host.project(p);
            kept.push(!!bare && !!own && getComputedStyle(bare).position === 'absolute' && getComputedStyle(own).position === 'absolute' && own.classList.contains('own-class')
                && Math.abs(r.x + r.width / 2 - frame.x - q.x) < 3 && Math.abs(r.y + r.height / 2 - frame.y - q.y) < 3);
        }
        const keptOk = kept.every(Boolean);
        // (The callback runs at the click, not after the fade: a busy page plays the fade late. See #172.)
        document.querySelector('.map-jr-popup-close-button')?.click();
        const atOnce = t.closed;
        await until(() => !document.getElementById('own-tip'));
        return {pinOk: !!pin && Math.abs(pin[0] - (frame.x + at.x)) < 3 && Math.abs(pin[1] - (frame.y + at.y)) < 3, tip, movedOk: !!moved && Math.abs(moved[0] - (frame.x + expect.x)) < 3, atOnce, closed: t.closed, tipGone: !document.getElementById('own-tip'), tipShown, attrsOk, keptOk, kept};
    });
    check('browser: MapOverlay puts own content and a popup at a position, follows its prop, and closes at the click', overlays.pinOk && overlays.tip && overlays.movedOk && overlays.atOnce === 1 && overlays.closed === 1 && overlays.tipGone && overlays.tipShown && overlays.attrsOk && overlays.keptOk, JSON.stringify(overlays));
    // A MapOverlay with no content shows the default pin, in the color of the prop `color`, with its tip at the position.
    const defaultPin = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), host = t.map.value, frame = document.getElementById('frame').getBoundingClientRect();
        host.moveTo({center: [-74.0065, 40.7085], zoom: 14});
        for (let i = 0; i < 100 && !(document.querySelector('#frame path[fill="#d6453d"]')?.ownerSVGElement.getBoundingClientRect().width && !host.state.get().moving); i++) await wait(50);
        await wait(200);
        const svg = document.querySelector('#frame path[fill="#d6453d"]')?.ownerSVGElement, r = svg?.getBoundingClientRect(), q = host.project([-74.002, 40.7095]);
        return {svg: !!svg, size: r && [Math.round(r.width), Math.round(r.height)], tip: r && Math.abs(r.x + r.width / 2 - frame.x - q.x) < 3 && Math.abs(r.bottom - frame.y - q.y) < 3, count: document.querySelectorAll('#frame path[fill="#d6453d"]').length};
    });
    check('browser: a MapOverlay with no content shows the default pin in the color of the prop color, with its tip at the position', defaultPin.svg && defaultPin.size?.join() === '27,41' && defaultPin.tip && defaultPin.count === 1, JSON.stringify(defaultPin));
    // The default pin follows the slot: content in place of the pin and back, and a slot that renders nothing shows the pin.
    const follows = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), pins = () => document.querySelectorAll('#frame path[fill="#d6453d"]').length, content = () => document.querySelectorAll('#toggle-content').length;
        const settle = async ok => { for (let i = 0; i < 100 && !ok(); i++) await wait(50); await wait(100); return pins() + '/' + content(); };
        const seen = [await settle(() => pins() === 1)];
        t.mode.value = 'content'; seen.push(await settle(() => content() === 1 && pins() === 0));
        t.mode.value = 'none'; seen.push(await settle(() => content() === 0 && pins() === 1));
        t.mode.value = 'empty'; seen.push(await settle(() => pins() === 1));
        t.mode.value = 'content'; seen.push(await settle(() => content() === 1 && pins() === 0));
        t.mode.value = 'empty'; seen.push(await settle(() => content() === 0 && pins() === 1));
        t.mode.value = 'none';
        await settle(() => pins() === 1);
        return seen;
    });
    // Several overlays whose slots go from empty to content, and one that is removed (#2383): the nodes that Vue keeps and the nodes that
    // the overlays put on the map must agree, so that Vue does not insert before a node that is no longer in its parent.
    const removal = await page.evaluate(async () => {
        const t = window.t, wait = ms => new Promise(r => setTimeout(r, ms)), errs = [], on = e => errs.push(e.message);
        window.addEventListener('error', on); const off = e => on({message: String(e.reason?.message ?? e.reason)}); window.addEventListener('unhandledrejection', off);
        const many = () => document.querySelectorAll('#frame .many').length;
        t.many.value = true; await wait(400); const added = many();
        t.gone.value = true; await wait(400); const removed = many();
        t.many.value = false; await wait(400); const back = many();
        window.removeEventListener('error', on); window.removeEventListener('unhandledrejection', off);
        return {added, removed, back, errs};
    });
    check('browser: removing a MapOverlay after the slots of several overlays went from empty to content causes no error', removal.added === 4 && removal.removed === 3 && removal.back === 0 && !removal.errs.length, JSON.stringify(removal));
    check('browser: the default pin of MapOverlay follows its slot: content in place of the pin and back, and a slot that renders nothing shows the pin', follows.join() === '1/0,0/1,1/0,1/0,0/1,1/0', JSON.stringify(follows));
    // A draggable MapOverlay (#167): a click is a click, and a drag emits dragstart and dragend with [lng, lat].
    const dragBox = async () => page.evaluate(() => { const r = document.getElementById('drag-pin').getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
    let db = await dragBox();
    await page.mouse.click(db.x, db.y); await page.waitForTimeout(200);
    const dragClick = await page.evaluate(() => window.t.dragged.splice(0).join(' '));
    await page.mouse.move(db.x, db.y); await page.mouse.down(); await page.mouse.move(db.x + 50, db.y + 30, {steps: 5}); await page.mouse.up(); await page.waitForTimeout(400);
    const dragVue = await page.evaluate(() => ({ev: window.t.dragged.join(' '), home: [...window.t.home.value]}));
    db = await dragBox();
    check('browser: a draggable MapOverlay keeps a click a click and emits dragstart and dragend with [lng, lat], and stays at the new position', dragClick === 'click' && dragVue.ev === 'start 2 end' && dragVue.home[0] > -74.01, JSON.stringify({dragClick, dragVue, db}));
    await page.evaluate(() => { window.t.pin.value = [-73.5, 41]; }); // (the element of the pin must not be under the click)
    await page.waitForTimeout(400);
    // (The state has the pointer, which changes at each move: the content of the component must not render at each move.)
    await page.mouse.move(400, 250); await page.waitForTimeout(300);
    const before = await page.evaluate(() => window.t.renders);
    for (let i = 1; i <= 20; i++) await page.mouse.move(400 + i, 250);
    await page.waitForTimeout(300);
    const moved = await page.evaluate(b => ({renders: window.t.renders - b, pointer: window.t.map.value.state.get().pointer}), before);
    check('browser: 20 moves of the pointer change state.pointer and do not render the content of the component again', moved.renders === 0 && moved.pointer?.point.x === 420, JSON.stringify(moved));
    await page.mouse.click(400, 250); await page.waitForTimeout(600);
    const click = await page.evaluate(() => ({clicks: window.t.clicks.length, features: Array.isArray(window.t.clicks[0]?.features)}));
    check('browser: a click is an event of the component, with the features there', click.clicks === 1 && click.features, JSON.stringify(click));
    // A draggable entry of `interactiveLayers` and the event `featuredrag` (#4875): a drag of the pin (at the center of the map) emits
    // start, move and end, and the map does not pan.
    const pin = await page.evaluate(async () => { const t = window.t, h = t.map.value; t.data.value = {pins: {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {color: '#d00'}, geometry: {type: 'Point', coordinates: h.state.get().view.center}}]}}; t.pinLayers.value = [{id: 'pins', type: 'circle', source: 'pins', paint: {'circle-radius': 20}}]; t.layers.value = [{layer: 'pins', draggable: true}]; await new Promise(r => setTimeout(r, 1000)); const p = h.project(h.state.get().view.center); return p; });
    const center = await page.evaluate(() => window.t.map.value.state.get().view.center.join());
    await page.mouse.move(pin.x, pin.y); await page.mouse.down(); await page.mouse.move(pin.x + 30, pin.y, {steps: 5}); await page.mouse.move(pin.x + 60, pin.y, {steps: 5}); await page.mouse.up();
    await page.waitForTimeout(600);
    const dragged = await page.evaluate(() => ({drags: window.t.drags, center: window.t.map.value.state.get().view.center.join()}));
    check('browser: a draggable entry of interactiveLayers emits featuredrag with start, move and end, and the map does not pan', dragged.drags[0]?.startsWith('start:') && dragged.drags.at(-1)?.startsWith('end:') && dragged.drags.every(d => d.endsWith(':pins')) && dragged.center === center, JSON.stringify({dragged, center}));
    await page.evaluate(() => { window.t.layers.value = ['water', 'park', 'building']; });
    // `interactive` as an object (#2412): the prop takes `{scrollZoom: false}` as well as a boolean.
    await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr} = await import('/dist/vue.js');
        const gestures = ref({scrollZoom: false}), map = ref(null);
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'gestures', style: 'position:fixed;inset:0;z-index:99;background:#fff'}));
        createApp({render: () => h(MapJr, {ref: map, mapStyle: '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 14.3}, attribution: false, interactive: gestures.value})}).mount(el);
        window.g = {gestures, map};
        await new Promise(r => { const i = setInterval(() => { if (map.value?.state.get().idle) { clearInterval(i); r(); } }, 100); });
    });
    // (Each gesture starts from an idle map. In headed Firefox under load, the thread of the engine worker can stop
    // for 2 s after a frame while the map is not idle, outside the code of the map, and a wheel in that time zooms when
    // the thread runs again (#4239). So a gesture that must move the map is waited for until the view changes. A gesture
    // that must not move it gets a fixed time, because a handler that is off sends nothing to the engine.)
    const gIdle = () => page.waitForFunction(() => window.g.map.value.state.get().idle, null, {polling: 50, timeout: 20000}).catch(() => {});
    // (How far the view is from `from`: the zoom for a wheel, the center for a drag.)
    const gFar = ([key, from, limit]) => { const v = window.g.map.value.state.get().view; return (key === 'zoom' ? Math.abs(v.zoom - from.zoom) : Math.abs(v.center[0] - from.center[0]) + Math.abs(v.center[1] - from.center[1])) > limit; };
    const gMoved = async (args, expect, rest) => {
        if (!expect) { await page.waitForTimeout(rest); return page.evaluate(gFar, args); }
        return page.waitForFunction(gFar, args, {polling: 50, timeout: 6000}).then(() => true, () => false);
    };
    const gView = () => page.evaluate(() => window.g.map.value.state.get().view);
    const gWheel = async expect => { await gIdle(); const from = await gView(); await page.mouse.move(450, 300); await page.mouse.wheel(0, -300); return gMoved(['zoom', from, 0.05], expect, 900); };
    const gDrag = async expect => { await gIdle(); const from = await gView(); await page.mouse.move(450, 300); await page.mouse.down(); await page.mouse.move(600, 400, {steps: 8}); await page.mouse.up(); return gMoved(['center', from, 1e-5], expect, 500); };
    // (The prop has reached the map when its handlers say so.)
    const gSet = (value, wheel, drag) => page.evaluate(async ([v, w, d]) => {
        window.g.gestures.value = v;
        const m = window.g.map.value._map;
        for (let i = 0; i < 250 && (m.scrollZoom.isEnabled() !== w || m.dragPan.isEnabled() !== d); i++) await new Promise(r => setTimeout(r, 20));
    }, [value, wheel, drag]);
    const objectOff = {wheel: await gWheel(false), drag: await gDrag(true)};
    await gSet({dragPan: false}, true, false);
    const dragOff = {wheel: await gWheel(true), drag: await gDrag(false)};
    await gSet(true, true, true);
    const allOn = {wheel: await gWheel(true), drag: await gDrag(true)};
    await page.evaluate(() => document.querySelector('#gestures').remove());
    check('browser: the prop interactive takes an object of gestures: {scrollZoom: false} stops the wheel and keeps the drag, {dragPan: false} the reverse, and true turns both on (#2412)',
        !objectOff.wheel && objectOff.drag && dragOff.wheel && !dragOff.drag && allOn.wheel && allOn.drag, JSON.stringify({objectOff, dragOff, allOn}));
    // The event of hover has the features and the position of the pointer, as the click has (#215).
    for (const [x, y] of [[450, 300], [300, 200], [600, 400], [200, 450], [700, 150]]) { await page.mouse.move(x, y); await page.waitForTimeout(400); }
    const hovered = await page.evaluate(() => { const h = window.t.hovers.find(e => e.features?.length); return {count: window.t.hovers.length, features: !!h, point: typeof h?.point?.x === 'number' && typeof h.point.y === 'number', lngLat: h?.lngLat?.length === 2, array: Array.isArray(window.t.hovers[0])}; });
    check('browser: the event hover has the features and the position of the pointer, not the array of features', hovered.features && hovered.point && hovered.lngLat && !hovered.array, JSON.stringify(hovered));
    // At each move within one feature, the event has the new position, and leaving the map gives one event with no features (#5006).
    const inside = await page.evaluate(async () => {
        const m = window.t.map.value, layers = m.description.interactiveLayers.map(l => l.layer ?? l), key = f => f && [f.layer?.id, f.source, f.id, JSON.stringify(f.properties)].join('|');
        for (let y = 60; y < 460; y += 40) for (let x = 60; x < 700; x += 40) {
            const a = await m.queryFeatures({x, y}, {layers}), b = await m.queryFeatures({x: x + 16, y}, {layers});
            if (a.length && a.length === b.length && a.every((f, i) => key(f) === key(b[i]))) return {x, y};
        }
        return null;
    });
    if (inside) {
        await page.mouse.move(inside.x, inside.y);
        // (The event of this move, and not one of an earlier point with features: it can come after the wait has started.)
        await page.waitForFunction(p => { const e = window.t.hovers.at(-1); return e?.features?.length && Math.round(e.point.x) === p.x && Math.round(e.point.y) === p.y; }, inside, {timeout: 5000}).catch(() => {});
        await page.evaluate(() => { window.t.hovers.length = 0; });
        for (const dx of [8, 16]) { await page.mouse.move(inside.x + dx, inside.y); await page.waitForTimeout(400); }
        await page.mouse.move(850, 550);
        await page.waitForFunction(() => window.t.hovers.at(-1)?.features?.length === 0, null, {timeout: 5000}).catch(() => {});
        await page.waitForTimeout(400);
    }
    const followed = await page.evaluate(() => window.t.hovers.map(e => ({x: Math.round(e.point.x), lng: e.lngLat[0], n: e.features.length})));
    check('browser: the event hover comes at each move within one feature with the new point and lngLat, and once with no features when the pointer leaves the map (#5006)',
        !!inside && followed.length === 3 && followed[0].x === inside.x + 8 && followed[1].x === inside.x + 16 && followed[0].lng < followed[1].lng && followed[0].n > 0 && followed[1].n > 0 && followed[2].n === 0, JSON.stringify({inside, followed}));
    // A listener of `hover` that the component gets after the map has started is called too (#5006): the event reads the
    // listeners of the current vnode, not those at the start.
    await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr} = await import('/dist/vue.js');
        const on = ref(false), map = ref(null), heard = [], all = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-75, 40], [-73, 40], [-73, 41.5], [-75, 41.5], [-75, 40]]]}};
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'late-hover', style: 'position:fixed;inset:0;z-index:99'}));
        const app = createApp({render: () => h(MapJr, {ref: map, mapStyle: '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 14}, attribution: false, sources: {all: {type: 'geojson', data: all}},
            layers: [{id: 'all', type: 'fill', source: 'all', paint: {'fill-color': '#f00'}}], interactiveLayers: ['all'], ...(on.value ? {onHover: e => heard.push(Math.round(e.point.x))} : {})})});
        app.mount(el);
        window.late = {on, map, heard, app, el};
        await new Promise(r => { const i = setInterval(() => { if (map.value?.state.get().idle) { clearInterval(i); r(); } }, 100); });
        on.value = true;
        await new Promise(r => setTimeout(r, 100));
    });
    for (const x of [100, 140]) { await page.mouse.move(x, 100); await page.waitForTimeout(400); }
    const lateHover = await page.evaluate(() => { const l = window.late; l.app.unmount(); l.el.remove(); return l.heard; });
    check('browser: a hover listener that the component gets after the map has started is called at each move (#5006)', lateHover.join() === '100,140', JSON.stringify(lateHover));
    // The prop `pixelRatio` reaches the map at the start and when it changes (#5511).
    const ratios = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr} = await import('/dist/vue.js'), pixelRatio = ref(2), map = ref(null), widths = [];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
        const app = createApp({render: () => h(MapJr, {ref: map, mapStyle: '/style.json', style: 'height:150px', attribution: false, pixelRatio: pixelRatio.value})});
        app.mount(el);
        for (const next of [2, 3.125, undefined]) {
            pixelRatio.value = next;
            await new Promise(r => setTimeout(r, 200));
            widths.push((await createImageBitmap(await map.value.toBlob())).width);
        }
        app.unmount(); el.remove();
        return {widths, screen: devicePixelRatio};
    });
    check('browser: the prop pixelRatio sets the pixels of the map for each CSS pixel, and a change of it does too (#5511)', ratios.widths + '' === [400, 625, 200 * ratios.screen] + '', JSON.stringify(ratios));
    // `startOnVisible`: a map in the browser waits for the viewport, and starts when the page scrolls to it (#4743). The element
    // is 3000 px below the top, so it is out of the viewport at the mount.
    const lazy = await page.evaluate(async () => {
        const {createApp, h} = await import('vue'), {MapJr} = await import('/dist/vue.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const spacer = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;top:3000px;left:0;width:200px;height:150px'}));
        const props = {mapStyle: '/style.json', attribution: false, startOnVisible: true, onLoad: () => { window.lazyLoaded = true; }};
        const app = createApp({render: () => h(MapJr, props)});
        app.mount(spacer);
        await wait(1500);
        const before = {canvas: !!spacer.querySelector('canvas'), loaded: !!window.lazyLoaded};
        spacer.scrollIntoView();
        const start = performance.now();
        while (!spacer.querySelector('canvas') && performance.now() - start < 10000) await wait(50);
        const after = !!spacer.querySelector('canvas');
        app.unmount(); spacer.remove();
        // Unmounted before it was visible: no map is made.
        const hidden = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;top:6000px;left:0;width:200px;height:150px'}));
        const gone = createApp({render: () => h(MapJr, props)});
        gone.mount(hidden);
        await wait(200);
        gone.unmount();
        hidden.scrollIntoView();
        await wait(500);
        const late = hidden.querySelector('canvas') !== null;
        hidden.remove(); window.scrollTo(0, 0);
        return {before, after, late};
    });
    check('browser: the prop startOnVisible starts no map until the element is in the viewport, then starts it, and an unmounted component starts none (#4743)',
        !lazy.before.canvas && !lazy.before.loaded && lazy.after && !lazy.late, JSON.stringify(lazy));
    // The same option of the Svelte action `mapJr`: `ready` is not called before the element is in the viewport (#4743).
    const action = await page.evaluate(async () => {
        const {mapJr} = await import('/dist/svelte.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const node = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'position:absolute;top:3000px;left:0;width:200px;height:150px'}));
        let ready = 0;
        const handle = mapJr(node, {description: {style: '/style.json', attribution: false}, ready: () => { ready++; }, startOnVisible: true});
        await wait(1000);
        const before = {ready, canvas: !!node.querySelector('canvas')};
        node.scrollIntoView();
        const start = performance.now();
        while (!ready && performance.now() - start < 10000) await wait(50);
        const after = {ready, canvas: !!node.querySelector('canvas')};
        handle.destroy(); node.remove(); window.scrollTo(0, 0);
        return {before, after};
    });
    check('browser: the option startOnVisible of the Svelte action mapJr makes the map when the element is in the viewport and not before (#4743)',
        action.before.ready === 0 && !action.before.canvas && action.after.ready === 1 && action.after.canvas, JSON.stringify(action));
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
    {
        const p = await browser.newPage({viewport: {width: 900, height: 600}});
        await p.route(origin + '/trail', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><script type="importmap">{"imports": {"vue": "/vue.js"}}</script>'}));
        // (The map code comes when the second update has been made.)
        let go;
        const held = new Promise(r => { go = r; });
        await p.exposeFunction('letGo', () => go());
        await p.route(/vue-host/, async r => { await held; await r.continue(); });
        await p.goto(origin + '/trail');
        await p.evaluate(trailCode);
        const trails = await p.evaluate(async () => {
            const {createApp, h, shallowRef, nextTick} = await import('vue'), {MapJr} = await import('/dist/vue.js'), {mapJr} = await import('/dist/svelte.js'), t = window.trailOf, out = {};
            const run = async (name, startOnVisible) => {
                const el = t.box(startOnVisible ? 3000 : 0), data = shallowRef(t.first), map = shallowRef(null);
                const app = createApp({render: () => h(MapJr, {ref: map, mapStyle: t.mapStyle, ...t.spec, data: data.value, startOnVisible})});
                app.mount(el);
                await t.wait(200);
                data.value = t.next;
                await nextTick();
                out[name + ' waits'] = !el.querySelector('canvas');
                if (startOnVisible) el.scrollIntoView(); else window.letGo();
                await t.until(() => map.value?.state?.get().idle);
                out[name] = await t.red(map.value);
                app.unmount(); el.remove(); window.scrollTo(0, 0);
            };
            await run('delayed', false);
            await run('visible', true);
            const el = t.box(3000);
            let map;
            const handle = mapJr(el, {description: {style: t.mapStyle, ...t.spec, data: t.first}, ready: m => { map = m; }, startOnVisible: true});
            await t.wait(200);
            handle.update({description: {style: t.mapStyle, ...t.spec, data: t.next}, ready: m => { map = m; }});
            out['svelte waits'] = !map;
            el.scrollIntoView();
            await t.until(() => map?.state.get().idle);
            out.svelte = await t.red(map);
            handle.destroy(); el.remove();
            return out;
        });
        check('browser: a trail that is sent before the map starts is drawn: in Vue while the map code loads, and with startOnVisible in Vue and Svelte (#5349)',
            trails['delayed waits'] && trails['visible waits'] && trails['svelte waits'] && trails.delayed > 1000 && trails.visible > 1000 && trails.svelte > 1000, JSON.stringify(trails));
        // `MapOverlay` with `{source, id}` of a live point as `lngLat` stays on the point (#5352).
        const pinned = await p.evaluate(async () => {
            const {createApp, h, shallowRef} = await import('vue'), {MapJr, MapOverlay} = await import('/dist/vue.js'), t = window.trailOf, el = t.box(0), data = shallowRef(t.first), map = shallowRef(null), warned = [], warn = console.warn;
            console.warn = (...a) => { warned.push(a.join(' ')); warn(...a); };
            const app = createApp({render: () => h(MapJr, {ref: map, mapStyle: t.mapStyle, ...t.spec, data: data.value}, () => h(MapOverlay, {lngLat: {source: 'bus', id: 1}}, () => h('b', {id: 'live-pin'}, 'x')))});
            app.mount(el);
            const x = () => { const r = document.getElementById('live-pin')?.getBoundingClientRect(); return r && r.x + r.width / 2 - el.getBoundingClientRect().x; };
            const on = lng => t.until(() => map.value?.state?.get().idle && Math.abs(x() - map.value.project([lng, 0]).x) < 1);
            const first = await on(0);
            data.value = t.next;
            const next = await on(3);
            console.warn = warn;
            app.unmount(); el.remove();
            return {first, next, warned};
        });
        check('browser: a MapOverlay with the source and the id of a live point is on the point, and moves with it (#5352)', pinned.first && pinned.next && !pinned.warned.length, JSON.stringify(pinned));
        await p.close();
    }
    // The attachment `{@attach mapJr(…)}` in a compiled Svelte component. Svelte runs it again for each new description:
    // the map stays, gets `update`, and goes only with the element (#5090).
    const {build} = await import('esbuild'), {compile} = await import('svelte/compiler');
    const component = `<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  let {log} = $props();
  let zoom = $state(12), shown = $state(true), other = $state(0);
  const description = $derived({style: '/style.json', attribution: false, view: {center: [-74.0065, 40.7085], zoom}});
  const ready = map => { log.maps.push(map); other; };
  export function set(name, value) { if (name === 'zoom') zoom = value; else if (name === 'shown') shown = value; else other = value; }
</script>
{#if shown}<div id="attached" style="width:200px;height:150px" {@attach mapJr({description, ready})}></div>{/if}`;
    const bundle = await build({stdin: {contents: "import {mount, flushSync} from 'svelte'; import App from 'app'; const log = {maps: []}; const app = mount(App, {target: document.body, props: {log}}); window.svelteApp = {log, set: (n, v) => { app.set(n, v); flushSync(); }};", resolveDir: root, loader: 'js'},
        bundle: true, format: 'esm', write: false, conditions: ['browser'], logLevel: 'silent', plugins: [{name: 'app', setup(b) {
            b.onResolve({filter: /^app$/}, () => ({path: 'app', namespace: 'app'}));
            b.onResolve({filter: /^@map-jr\/map-jr-gl\/svelte$/}, () => ({path: '/dist/svelte.js', external: true}));
            b.onLoad({filter: /.*/, namespace: 'app'}, () => ({contents: compile(component, {filename: 'App.svelte', generate: 'client'}).js.code, loader: 'js', resolveDir: root}));
        }}]});
    await page.addScriptTag({type: 'module', content: bundle.outputFiles[0].text});
    const attachment = await page.evaluate(async () => {
        const start0 = performance.now();
        while (!window.svelteApp && performance.now() - start0 < 10000) await new Promise(r => setTimeout(r, 20));
        const {log, set} = window.svelteApp, wait = ms => new Promise(r => setTimeout(r, ms));
        const until = async done => { const start = performance.now(); while (!done() && performance.now() - start < 10000) await wait(50); };
        const map = log.maps[0];
        await until(() => map?.state.get().loaded);
        // (The canvas is taken after the load: where a worker cannot use WebGL, the map moves to the main thread while it
        // starts, with a new canvas; #5208.)
        const canvas = document.querySelector('#attached canvas');
        set('zoom', 13);
        await until(() => map.state.get().view.zoom === 13);
        set('other', 1);
        await wait(200);
        const changed = {maps: log.maps.length, zoom: map.state.get().view.zoom, sameCanvas: !!canvas && document.querySelector('#attached canvas') === canvas};
        // (The element is kept here: a destroyed map takes its canvas out of the element.)
        const element = document.querySelector('#attached');
        set('shown', false);
        await wait(200);
        const gone = {element: element.isConnected, canvas: element.querySelector('canvas') !== null};
        set('shown', true);
        await until(() => log.maps.length === 2);
        const again = {maps: log.maps.length, canvas: !!document.querySelector('#attached canvas')};
        set('shown', false);
        return {changed, gone, again};
    });
    check('browser: the Svelte attachment mapJr keeps one map for a new description, and destroys it with the element (#5090)',
        attachment.changed.maps === 1 && attachment.changed.zoom === 13 && attachment.changed.sameCanvas && !attachment.gone.element && !attachment.gone.canvas && attachment.again.maps === 2 && attachment.again.canvas, JSON.stringify(attachment));
    // The event `error`: a component with a listener gets each error; without a listener the map writes it to the console.
    const failing = await page.evaluate(async () => {
        const {createApp, h} = await import('vue'), {MapJr} = await import('/dist/vue.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const logged = [], log = console.error;
        console.error = (...a) => logged.push(a.map(x => x?.message ?? String(x)).join(' '));
        const run = async props => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const app = createApp({render: () => h(MapJr, {mapStyle: '/no-such-style.json', attribution: false, ...props})});
            app.mount(el);
            await wait(1200);
            app.unmount(); el.remove();
        };
        const got = [], infos = [];
        await run({onError: (e, info) => { got.push(e.message); infos.push(info); }});
        const loggedWithListener = logged.length;
        await run({});
        // A source that fails: the second value has its `sourceId` (#2008).
        const sourceInfos = [];
        await run({mapStyle: {version: 8, sources: {broken: {type: 'geojson', data: '/no-such-data-2008.geojson'}}, layers: [{id: 'b', type: 'circle', source: 'broken'}]}, onError: (e, info) => sourceInfos.push(info)});
        console.error = log;
        return {got, loggedWithListener, logged, infos: JSON.stringify(infos), sourceInfos: JSON.stringify(sourceInfos)};
    });
    check('browser: the event error has {sourceId} as its second value for a source that fails, and {} for the style (#2008)',
        failing.infos === '[{}]' && failing.sourceInfos === '[{"sourceId":"broken"}]', JSON.stringify(failing));
    check('browser: the event error gets each error, and without a listener the error is written to the console',
        failing.got.length === 1 && /^\[map-jr-gl\] E63 https:\/\/map-jr\.org\/e\/63 style="\S*no-such-style\.json" status=404$/.test(failing.got[0]) && failing.loggedWithListener === 0 && failing.logged.length === 1 && /^\[map-jr-gl\] E63 https:\/\/map-jr\.org\/e\/63 style="\S*no-such-style\.json" status=404$/.test(failing.logged[0]), JSON.stringify(failing));
    // The warning for a container of height 0 names what the user wrote: `<MapJr>` or `useMapJr()`, not `createMap()` (#268).
    const flat = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr, useMapJr} = await import('/dist/vue.dev.js');
        const warned = [], warn = console.warn;
        console.warn = (...a) => { if (/height 0/.test(String(a[0]))) warned.push(String(a[0])); };
        const run = async component => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px'}));
            const app = createApp(component);
            app.mount(el);
            await new Promise(r => setTimeout(r, 2500));
            app.unmount(); el.remove();
        };
        await run({render: () => h(MapJr, {mapStyle: '/style.json', attribution: false, style: 'height:0'})});
        await run({setup() { const box = ref(null); useMapJr(box, {style: '/style.json', attribution: false}); return () => h('div', {ref: box, style: 'height:0'}); }});
        console.warn = warn;
        return warned;
    });
    check('browser: the warning for height 0 names <MapJr> and useMapJr()', flat.length === 2 && flat[0].startsWith('[map-jr-gl] E0 <MapJr>: the container has height 0') && flat[1].startsWith('[map-jr-gl] E0 useMapJr(): the container has height 0'), JSON.stringify(flat));
    // v-model:color-scheme keeps the value that the control colorScheme() sets (#541).
    const schemes = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr} = await import('/dist/vue.js'), {colorScheme} = await import('/dist/controls.js');
        const scheme = ref('light'), controls = [colorScheme()], seen = [];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const app = createApp({render: () => h(MapJr, {mapStyle: '/style.json', attribution: false, controls, colorScheme: scheme.value, 'onUpdate:colorScheme': v => { scheme.value = v; }, style: 'height:200px'})});
        app.mount(el);
        const wait = ms => new Promise(r => setTimeout(r, ms));
        for (let i = 0; i < 80 && !el.querySelector('.map-jr-ctrl-color-scheme'); i++) await wait(100);
        const box = () => el.querySelector('.map-jr-map');
        for (let i = 0; i < 2; i++) {
            el.querySelector('.map-jr-ctrl-color-scheme').click();
            await wait(100);
            seen.push(`${scheme.value}/${box().classList.contains('map-jr-dark') ? 'dark' : 'light'}`);
        }
        app.unmount(); el.remove();
        return seen.join(' ');
    });
    check('browser: v-model:color-scheme follows the control colorScheme(), and the map keeps the value', schemes === 'dark/dark light/light', schemes);
    // The prop dark-mode-selector (#3232): with color-scheme "auto", the class of an ancestor sets the scheme and a toggle of it moves the map;
    // the control colorScheme() sets the opposite of the class, and then "auto" again when a click lands on the scheme of the class.
    const selected = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr} = await import('/dist/vue.js'), {colorScheme} = await import('/dist/controls.js');
        const scheme = ref('auto'), controls = [colorScheme()], seen = [];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {className: 'dark', style: 'width:300px;height:200px'}));
        const app = createApp({render: () => h(MapJr, {mapStyle: '/style.json', attribution: false, controls, colorScheme: scheme.value, darkModeSelector: '.dark', 'onUpdate:colorScheme': v => { scheme.value = v; }, style: 'height:200px'})});
        app.mount(el);
        const wait = ms => new Promise(r => setTimeout(r, ms));
        for (let i = 0; i < 80 && !el.querySelector('.map-jr-ctrl-color-scheme'); i++) await wait(100);
        const look = () => `${scheme.value}/${el.querySelector('.map-jr-map').classList.contains('map-jr-dark') ? 'dark' : 'light'}`;
        seen.push(look());
        el.classList.remove('dark'); await wait(100); seen.push(look());
        for (let i = 0; i < 2; i++) { el.querySelector('.map-jr-ctrl-color-scheme').click(); await wait(100); seen.push(look()); }
        el.classList.add('dark'); await wait(100); seen.push(look());
        app.unmount(); el.remove();
        return seen.join(' ');
    });
    check('browser: the prop dark-mode-selector with color-scheme "auto" follows the class of an ancestor, and the control colorScheme() sets the opposite of the class and then "auto" again',
        selected === 'auto/dark auto/light dark/dark auto/light auto/dark', selected);
    // useMapFeatures gives what the style layers draw, and useMapSource the tile data of one source (#502).
    const kept = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), {MapJr, useMapFeatures, useMapSource} = await import('/dist/vue.js');
        const c = [-74.0065, 40.7085], data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {n: 1}, geometry: {type: 'Point', coordinates: c}}]};
        const out = {}, id = ref('pts');
        const Child = {setup() { const drawn = useMapFeatures(c, {layers: ['pts']}), raw = useMapSource(id, c, {radius: 10}); out.read = () => ({drawn: drawn.value.length, layer: drawn.value[0]?.layer?.id, raw: raw.value.length, type: raw.value[0]?.type}); return () => null; }};
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const app = createApp({render: () => h(MapJr, {mapStyle: '/style.json', initialView: {center: c, zoom: 14}, attribution: false, sources: {pts: {type: 'geojson', data}}, layers: [{id: 'pts', type: 'circle', source: 'pts'}], style: 'height:200px'}, () => h(Child))});
        app.mount(el);
        const wait = ms => new Promise(r => setTimeout(r, ms));
        for (let i = 0; i < 80 && !(out.read?.().drawn && out.read().raw); i++) await wait(100);
        const first = out.read();
        id.value = 'no-such-source';
        await wait(1500);
        const other = out.read();
        app.unmount(); el.remove();
        return {first, other};
    });
    check('browser: useMapFeatures gives what the style layers draw, and useMapSource the data of the source that a ref names',
        kept.first.drawn === 1 && kept.first.layer === 'pts' && kept.first.raw === 1 && kept.first.type === 'Point' && kept.other.raw === 0 && kept.other.drawn === 1, JSON.stringify(kept));
    // `:sources` written in the render and `:data` from a shallowRef (#857): new data is no new style, and the map does
    // not write the data into the source object of the render.
    const declared = await page.evaluate(async () => {
        const {createApp, h, ref, shallowRef} = await import('vue'), {MapJr} = await import('/dist/vue.js'), wait = ms => new Promise(r => setTimeout(r, ms));
        const c = [-74.0065, 40.7085], fc = coords => ({type: 'FeatureCollection', features: coords.map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))});
        const data = shallowRef({v: fc([c])}), mapRef = ref(), made = [];
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const app = createApp({render: () => { const sources = {v: {type: 'geojson', data: fc([])}}; made.push(sources.v); return h(MapJr, {ref: mapRef, mapStyle: '/style.json', initialView: {center: c, zoom: 14}, attribution: false, sources, data: data.value, layers: [{id: 'v', type: 'circle', source: 'v'}], style: 'height:200px'}); }});
        app.mount(el);
        for (let i = 0; i < 80 && !mapRef.value?.state?.get().loaded; i++) await wait(100);
        await wait(500);
        const map = mapRef.value._map;
        let restyled = 0;
        map.on('style.load', () => restyled++);
        data.value = {v: fc([c, [c[0] + 0.001, c[1]]])};
        await wait(1000);
        data.value = {v: fc([c])};
        await wait(1000);
        const unchanged = made.every(s => s.data.features.length === 0);
        app.unmount(); el.remove();
        return {restyled, unchanged, renders: made.length};
    });
    // Before the map has loaded (#1151): in the production build the members are undefined, as the ref of React is null;
    // in the development build a method throws a message that names it.
    const beforeLoad = await page.evaluate(async () => {
        const {createApp, h, ref} = await import('vue'), out = {};
        for (const file of ['vue.js', 'vue.dev.js']) {
            const {MapJr} = await import('/dist/' + file), mapRef = ref();
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
            const app = createApp({render: () => h(MapJr, {ref: mapRef, mapStyle: '/style.json', attribution: false})});
            app.mount(el);
            let threw = '';
            try { mapRef.value.moveTo({zoom: 1}); } catch (e) { threw = e.message; }
            out[file] = ['moveTo' in mapRef.value, typeof mapRef.value.moveTo, typeof mapRef.value.state, Object.keys(mapRef.value).length, threw].map(String);
            app.unmount(); el.remove();
        }
        return out;
    });
    check('browser: before the map has loaded, the members of the template ref are undefined, and in the development build a method throws a message that names it (#1151)',
        JSON.stringify(beforeLoad['vue.js'].slice(0, 4)) === JSON.stringify(['false', 'undefined', 'undefined', '0']) && JSON.stringify(beforeLoad['vue.dev.js'].slice(0, 4)) === JSON.stringify(['true', 'function', 'undefined', '0']) && beforeLoad['vue.dev.js'][4].startsWith('[map-jr-gl] E1151 <MapJr>: the template ref has no method "moveTo" until the map has loaded.'), JSON.stringify(beforeLoad));
    check('browser: :sources in the render and :data from a shallowRef: new data is no new style, and the source objects of the render are unchanged (#857)',
        declared.restyled === 0 && declared.unchanged && declared.renders >= 3, JSON.stringify(declared));
    // Reactive data (Vue proxies, #242): structured clone refuses a proxy, and the map copies it instead, in both entries
    // and with both renderers. The data must be drawn, getStyle() must work, and no error may be reported.
    const proxied = await page.evaluate(() => { let step = 'start'; return Promise.race([new Promise(r => setTimeout(() => r({timeout: 'no answer in 60 s at the step: ' + step}), 60000)), (async () => {
        const {reactive} = await import('vue'), {createMap} = await import('/dist/map-jr-gl.js'), {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
        const style = await (await fetch('/style.json')).json();
        const points = () => reactive({type: 'FeatureCollection', features: [{type: 'Feature', properties: {n: 1}, geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]}}]});
        const box = () => document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        for (const renderer of ['worker', 'main']) {
            const errs = [], el = box();
            const map = new Map({container: el, style: reactive(structuredClone(style)), center: [-74.0065, 40.7085], zoom: 14, renderer});
            map.on('error', e => errs.push(String(e.error?.message ?? e.error)));
            step = 'load of the compat map, ' + renderer;
            await new Promise(r => map.once('load', r));
            map.addSource('pts', {type: 'geojson', data: points()});
            map.addLayer({id: 'pts', type: 'circle', source: 'pts'});
            map.getSource('pts').setData(points());
            map.jumpTo({center: reactive([-74.0065, 40.7085])});
            let style2; try { style2 = !!map.getStyle().sources.pts; } catch (e) { style2 = e.message; }
            await wait(1500);
            const found = (await map.querySourceFeatures('pts')).length;
            // (A value that JSON cannot copy either, here a cycle, is an error event with a message, not an uncaught error.)
            const cycle = reactive({type: 'FeatureCollection', features: []}); cycle.self = cycle;
            map.getSource('pts').setData(cycle);
            await wait(500);
            // (After that error, new data of the source still goes to the engine: the source does not wait for an answer, #856.)
            map.getSource('pts').setData({type: 'FeatureCollection', features: [1, 2].map(n => ({type: 'Feature', properties: {n}, geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]}}))});
            await wait(1500);
            const after = (await map.querySourceFeatures('pts')).length;
            out['compat ' + renderer] = {found, style: style2, errs: errs.filter(m => !m.startsWith('[map-jr-gl] E242 ')), cycle: errs.length === 1, after};
            map.remove(); el.remove();
            step = 'main API map, ' + renderer;
            const herrs = [], hel = box();
            const host = createMap(hel, {style: reactive(structuredClone(style)), renderer, view: {center: [-74.0065, 40.7085], zoom: 14}, attribution: false, onError: e => herrs.push(e.message),
                sources: {pts: {type: 'geojson', data: points()}}, layers: [{id: 'pts', type: 'circle', source: 'pts'}]});
            await wait(2500);
            host.update({style: reactive(structuredClone(style)), renderer, view: {center: [-74.0065, 40.7085], zoom: 14}, attribution: false, onError: e => herrs.push(e.message),
                sources: {pts: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'pts', type: 'circle', source: 'pts'}], data: {pts: points()}});
            await wait(1500);
            step = 'queryFeatures of the main API, ' + renderer;
            out['main API ' + renderer] = {found: (await host.querySource('pts')).length, errs: herrs};
            host.destroy(); hel.remove();
        }
        return out;
    })()]); });
    check('browser: reactive GeoJSON and a reactive style (Vue proxies) are drawn in both entries and with both renderers, without errors, and data that cannot be copied is an error event (#242)',
        Object.values(proxied).every(r => r.found >= 1 && r.errs.length === 0 && (r.style ?? true) === true && (r.cycle ?? true) && (r.after ?? 2) === 2), JSON.stringify(proxied));

    // A reactive map-style whose paint value changes in place: the map edits the layer and loads no style (#858).
    const repainted = await page.evaluate(async () => {
        const {reactive, createApp, h, nextTick} = await import('vue'), {MapJr} = await import('/dist/vue.js');
        const wait = ms => new Promise(r => setTimeout(r, ms)), style = reactive(await (await fetch('/style.json')).json());
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        let loads = 0, host;
        const app = createApp({render: () => h(MapJr, {mapStyle: style, initialView: {center: [-74.0065, 40.7085], zoom: 14}, attribution: false, onLoad: m => { host = m; }, onStyleload: () => loads++})});
        app.mount(el);
        for (let i = 0; i < 100 && !host; i++) await wait(100);
        await wait(500);
        const before = loads, layer = style.layers.find(l => l.type === 'fill');
        layer.paint = {...layer.paint, 'fill-color': '#123456'};
        await nextTick(); await wait(500);
        const color = host?._map.getStyle().layers.find(l => l.id === layer.id)?.paint?.['fill-color'];
        app.unmount(); el.remove();
        return {loaded: !!host, loads: loads - before, color};
    });
    check('browser: a paint value that changes in a reactive map-style reaches the map without a new style (#858)', repainted.loaded && repainted.loads === 0 && repainted.color === '#123456', JSON.stringify(repainted));
    check('browser: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
    await page.close();
} catch (e) { check('the test run was completed', false, String(e.message).split('\n')[0]); }
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
