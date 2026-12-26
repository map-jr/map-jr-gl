// Runs popular MapLibre plugins with this library in a browser, each in a short scenario (test/conformance/plugins/).
// The plugins import `maplibre-gl`; the page gives them this library in its place.
//   node test/conformance/plugins.mjs [--write] [name ...]      (--write puts the results in docs/ecosystem.md)
//   node test/conformance/plugins.mjs --uncovered      (lists the entries of the catalog of Make with MapLibre that no tool covers)
//   node test/conformance/plugins.mjs --main [name ...] (runs the scenarios of MAIN through `plugins` of the main API, in a map of
//                                                         createMap and of the Vue component MapJr; #267)
// The plugins are installed into .cache/plugins without their install scripts. Their code runs only in the browser.
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {launch} from '../launch.mjs';
import {pluginsBlock} from './report.mjs';
import {withoutGlyph404} from './glyph-404.mjs';
import {freeBasemaps, glJsPlugins, glJsWithoutNpm, loadCatalog} from './catalog.mjs';

const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, '.cache/plugins'), scenarios = path.join(import.meta.dirname, 'plugins');
const PACKAGES = {draw: '@mapbox/mapbox-gl-draw', 'terra-draw': 'terra-draw terra-draw-maplibre-gl-adapter', compare: '@maplibre/maplibre-gl-compare', 'sync-move': '@mapbox/mapbox-gl-sync-move',
    pmtiles: 'pmtiles', opacity: 'maplibre-gl-opacity', inspect: '@maplibre/maplibre-gl-inspect', export: '@watergis/maplibre-gl-export', react: '@vis.gl/react-maplibre react react-dom', 'react-controlled': '@vis.gl/react-maplibre react react-dom', vue: '@indoorequal/vue-maplibre-gl vue', deck: '@deck.gl/maplibre @deck.gl/layers @deck.gl/core', geocoder: '@maplibre/maplibre-gl-geocoder', directions: '@maplibre/maplibre-gl-directions', language: '@mapbox/mapbox-gl-language', geoman: '@geoman-io/maplibre-geoman-free', 'svelte-gl': 'svelte-maplibre-gl svelte esbuild-svelte',
    'react-components': 'maplibre-react-components react react-dom', contour: 'maplibre-contour', dates: '@openhistoricalmap/maplibre-gl-dates', diplomat: '@americana/diplomat', legend: '@watergis/maplibre-gl-legend', 'layer-control': 'maplibre-gl-layer-control',
    measures: 'maplibre-gl-measures', 'terradraw-control': '@watergis/maplibre-gl-terradraw', spiderfy: '@nazka/map-gl-js-spiderfy', mask: 'maplibre-gl-mask-plugin', 'svg-export': '@versatiles/maplibre-svg-export',
    transition: 'maplibre-transition', geogrid: 'geogrid-maplibre-gl', 'maptiler-sdk': '@maptiler/sdk'};
// The style sheet of a plugin that draws the icons of its buttons. The scenario checks them with `icons(selector)` (#5403).
const CSS = {draw: '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css', inspect: '@maplibre/maplibre-gl-inspect/dist/maplibre-gl-inspect.css', export: '@watergis/maplibre-gl-export/dist/maplibre-gl-export.css',
    legend: '@watergis/maplibre-gl-legend/dist/maplibre-gl-legend.css', 'terradraw-control': '@watergis/maplibre-gl-terradraw/dist/maplibre-gl-terradraw.css'};
const sheet = n => CSS[n] ? `<link rel="stylesheet" href="/css/${n}.css">` : '';
// The number of the buttons that `selector` finds and that have a background image, as text, and whether all of them do.
const ICONS = `const icons = selector => { const all = [...document.querySelectorAll(selector)], drawn = all.filter(b => getComputedStyle(b).backgroundImage !== 'none').length; return {ok: drawn > 0 && drawn === all.length, text: drawn + ' of ' + all.length + ' buttons have their icon'}; };`;
// The plugins of the catalog of Make with MapLibre (catalog.mjs) that no scenario runs, with the reason.
// `--uncovered` prints the plugins of the catalog that are in neither list.
const NOT_RUN = {
    'deck.gl': 'run as @deck.gl/maplibre (the scenario deck)',
    '@esri/maplibre-arcgis': 'needs an ArcGIS key',
    'maplibre-gl-indoorequal': 'needs a key of indoor=',
    '@maptoolkit/maplibre-style-control': 'switches between the styles of Maptoolkit, which need a key',
    '@maplibre/maplibre-gl-leaflet': 'puts a map into Leaflet; the scenario needs Leaflet and a page of its own',
    '@geoblocks/ol-maplibre-layer': 'puts a map into OpenLayers; the scenario needs OpenLayers and a page of its own',
    'maplibre-theme': 'only CSS for the controls; it has no code that calls the map',
    '@allmaps/maplibre': 'needs a Georeference Annotation of a IIIF server; no scenario yet',
    '@geomatico/maplibre-cog-protocol': 'needs a Cloud Optimized GeoTIFF on a server with range requests; no scenario yet',
    'maplibre-gl-lidar': 'needs a COPC or LAS file; no scenario yet',
    'maplibre-gl-panoramax': 'reads the pictures of a Panoramax server; no scenario yet',
    '@openmeteo/weather-map-layer': 'reads the weather files of Open-Meteo; no scenario yet',
    '@carbonplan/zarr-layer': 'needs a Zarr store; no scenario yet',
    '@dvt3d/maplibre-three-plugin': 'a custom layer with three.js; no scenario yet',
    'maplibre-gl-basemaps': 'no scenario yet',
    'maplibre-gl-temporal-control': 'no scenario yet',
    'maplibre-gl-video-export': 'records a video of the map; no scenario yet',
    'maplibre-image-plugins': 'no scenario yet',
    '@leoneljdias/maplibre-label-callout': 'no scenario yet',
};
if (process.argv.includes('--uncovered')) {
    const catalog = await loadCatalog(), run = new Set(Object.values(PACKAGES).flatMap(p => p.split(' ')));
    const left = glJsPlugins(catalog).filter(l => !run.has(l.name) && !NOT_RUN[l.name]);
    console.log(`The catalog has ${glJsPlugins(catalog).length} plugins for MapLibre GL JS on npm: ${glJsPlugins(catalog).filter(l => run.has(l.name)).length} run here, ${Object.keys(NOT_RUN).length} are listed with a reason in NOT_RUN.`);
    console.log(`Plugins in neither list: ${left.map(l => l.name).join(', ') || 'none'}`);
    for (const [name, why] of Object.entries(NOT_RUN)) if (!glJsPlugins(catalog).some(l => l.name === name)) console.log(`NOT_RUN names ${name}, which the catalog no longer lists as a plugin (${why})`);
    console.log(`Libraries for MapLibre GL JS that are not on npm (no tool reads them): ${glJsWithoutNpm(catalog).join(', ') || 'none'}`);
    console.log(`Free basemaps that styles.mjs draws: all ${freeBasemaps(catalog).length} (it reads the catalog).`);
    process.exit(0);
}
// The scenarios that take `add` and `remove`, which --main runs through `plugins` of the description.
const MAIN = ['deck', 'draw', 'terra-draw'], main = process.argv.includes('--main');
if (main && process.argv.includes('--write')) { console.log('--main does not write docs/ecosystem.md: run it without --write.'); process.exit(2); }
const only = process.argv.slice(2).filter(a => !a.startsWith('--')), names = Object.keys(PACKAGES).filter(n => (!only.length || only.includes(n)) && (!main || MAIN.includes(n)));
// (The folder also has shims/, which is not a scenario.)

mkdirSync(dir, {recursive: true});
if (!existsSync(path.join(dir, 'package.json'))) writeFileSync(path.join(dir, 'package.json'), '{"name":"plugins","private":true}');
const wanted = [...names.flatMap(n => PACKAGES[n].split(' ')), ...main ? ['vue'] : []].filter(p => !existsSync(path.join(dir, 'node_modules', p)));
if (wanted.length) execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--legacy-peer-deps', '--silent', ...wanted], {cwd: dir, stdio: 'inherit'});

// Each scenario is made into one file with its plugin. `maplibre-gl` stays an import: the page maps it to this library.
const {build} = createRequire(import.meta.url)('esbuild'), bundles = {};
// A scenario and its plugin must get the same copy of a framework: the one that was installed with the plugins. (The
// project has React and Vue also, for its own adapters.)
const one = Object.fromEntries(['react', 'react-dom', 'vue'].filter(n => existsSync(path.join(dir, 'node_modules', n))).map(n => [n, path.join(dir, 'node_modules', n)]));
// The Svelte wrappers ship .svelte files: esbuild-svelte compiles them (it is installed with the wrapper).
// (The scenario and the wrapper must get one copy of `svelte`, the one installed with the wrapper.)
const oneSvelte = {name: 'one-svelte', setup: b => b.onResolve({filter: /^svelte(\/|$)/}, async args => args.pluginData ? undefined : b.resolve(args.path, {resolveDir: dir, kind: args.kind, pluginData: 1}))};
const svelte = names.includes('svelte-gl') ? [oneSvelte, createRequire(path.join(dir, 'package.json'))('esbuild-svelte')({compilerOptions: {css: 'injected'}})] : [];
for (const n of names) {
    const out = await build({plugins: svelte, conditions: ['svelte', 'browser'], mainFields: ['svelte', 'browser', 'module', 'main'], entryPoints: [path.join(scenarios, n + '.js')], bundle: true, format: 'esm', write: false, external: ['maplibre-gl'], nodePaths: [path.join(dir, 'node_modules')], alias: {events: path.join(scenarios, 'shims/events.js'), ...one},
        loader: {'.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl'}, define: {'process.env.NODE_ENV': '"production"', global: 'globalThis'}, logLevel: 'silent'}).catch(e => ({error: e.message.split('\n')[0] + (e.errors?.[0] ? ' ' + e.errors[0].text + ' ' + e.errors[0].location?.file : '')}));
    bundles[n] = out.error ? out : out.outputFiles[0].text;
}

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
// The scenario gets `add` and `remove`: addControl and removeControl for an object, and for a function a call that returns
// its cleanup. The pages of --main (`form` 'createMap' or 'MapJr') pass them as `plugins` of the description instead.
const page = (n, form) => form ? mainPage(n, form) : `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>html,body{margin:0;height:100%}#stage{position:absolute;inset:0}#map{position:absolute;inset:0}</style>${sheet(n)}
<script type="importmap">{"imports": {"maplibre-gl": "/dist/map-jr-gl-maplibre-compat.js"}}</script>
<div id="stage"><div id="map"></div></div>
<script type="module">
import * as lib from '/dist/map-jr-gl-maplibre-compat.js';
window.errors = [];
addEventListener('error', e => window.errors.push(e.message));
addEventListener('unhandledrejection', e => window.errors.push(String(e.reason?.message ?? e.reason)));
const map = window.map = new lib.Map({container: 'map', style: ${JSON.stringify(STYLE)}, center: [-74.0065, 40.7085], zoom: 13});
map.on('error', e => window.errors.push('map: ' + (e.error?.message ?? '')));
await new Promise(r => map.once('load', r));
const {run} = await import('/scenario/${n}.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
${ICONS}
const offs = new Map(), add = p => { if (typeof p === 'function') offs.set(p, p(map)); else map.addControl(p); }, remove = p => { if (typeof p === 'function') offs.get(p)?.(); else map.removeControl(p); };
try { window.result = await run({lib, map, wait, icons, add, remove, style: ${JSON.stringify(STYLE)}, mouse: {click: window.mouseClick, drag: window.mouseDrag}}); }
catch (e) { window.result = {ok: false, detail: 'threw: ' + e.message}; }
</script>`;
// A map of the main API whose first description has a plugin that hands over the map, so that the scenario gets the map
// that each plugin receives. `add` and `remove` change `plugins` of the description, by `update` (createMap) or by the prop.
const mainPage = (n, form) => `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>html,body{margin:0;height:100%}#map,#map>div{position:absolute;inset:0}</style>${sheet(n)}
<script type="importmap">{"imports": {"maplibre-gl": "/dist/map-jr-gl-maplibre-compat.js", "vue": "/vue/vue.esm-browser.prod.js"}}</script>
<div id="map"></div>
<script type="module">
import * as lib from '/dist/map-jr-gl-maplibre-compat.js';
import {createMap} from '/dist/map-jr-gl.js';
window.errors = [];
addEventListener('error', e => window.errors.push(e.message));
addEventListener('unhandledrejection', e => window.errors.push(String(e.reason?.message ?? e.reason)));
let given;
const handed = new Promise(r => { given = m => { r(m); return () => {}; }; });
const description = {style: ${JSON.stringify(STYLE)}, initialView: {center: [-74.0065, 40.7085], zoom: 13}, onError: e => window.errors.push('map: ' + e.message)};
let list = [lib.plugin(given, {key: 'hand-over'})], set;
if (${JSON.stringify(form)} === 'createMap') {
    const host = window.host = createMap('map', {...description, plugins: list});
    set = () => host.update({...description, plugins: list});
} else {
    const {createApp, h, shallowRef, nextTick} = await import('vue'), {MapJr} = await import('/dist/vue.js');
    const plugins = shallowRef(list);
    createApp({setup: () => () => h(MapJr, {...description, mapStyle: description.style, plugins: plugins.value})}).mount('#map');
    set = () => { plugins.value = list; return nextTick(); };
}
const map = await handed;
if (!map.loaded()) await new Promise(r => map.once('load', r));
const add = p => { list = [...list, lib.plugin(p)]; return set(); }, remove = p => { list = list.filter(i => i.key !== p); return set(); };
const {run} = await import('/scenario/${n}.js');
const wait = ms => new Promise(r => setTimeout(r, ms));
${ICONS}
try { window.result = await run({lib, map, wait, icons, add, remove, style: ${JSON.stringify(STYLE)}, mouse: {click: window.mouseClick, drag: window.mouseDrag}}); }
catch (e) { window.result = {ok: false, detail: 'threw: ' + e.message}; }
</script>`;

const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), send = (type, body) => { res.writeHead(200, {'content-type': type}); res.end(body); };
    if (url.pathname.startsWith('/run/')) return send('text/html', page(url.pathname.slice(5), url.searchParams.get('form')));
    if (url.pathname === '/vue/vue.esm-browser.prod.js') return send('text/javascript', readFileSync(path.join(dir, 'node_modules/vue/dist/vue.esm-browser.prod.js')));
    if (url.pathname.startsWith('/css/')) return send('text/css', readFileSync(path.join(dir, 'node_modules', CSS[url.pathname.slice(5, -4)])));
    if (url.pathname.startsWith('/scenario/')) return send('text/javascript', bundles[url.pathname.slice(10, -3)]);
    if (url.pathname.startsWith('/dist/') && readdirSync(path.join(root, 'dist')).includes(url.pathname.slice(6))) return send('text/javascript', readFileSync(path.join(root, url.pathname)));
    res.writeHead(404); res.end();
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const browser = await launch(), results = [];
for (const [n, form] of names.flatMap(n => main ? [[n, 'createMap'], [n, 'MapJr']] : [[n]])) {
    const version = PACKAGES[n].split(' ').map(p => p + ' ' + JSON.parse(readFileSync(path.join(dir, 'node_modules', p, 'package.json'), 'utf8')).version).join(', ');
    if (bundles[n].error) { results.push({n, version, ok: false, detail: 'the scenario could not be built: ' + bundles[n].error, errors: []}); console.log(`FAIL  ${n} (${version}): ${results.at(-1).detail}`); continue; }
    const p = await browser.newPage({viewport: {width: 900, height: 600}});
    const consoleErrors = [];
    p.on('console', m => { if (m.type() === 'error') {
        // (The browser gives the status of a failed request only in this text.)
        const failed = /^Failed to load resource(?:.*status of (\d+))?/.exec(m.text());
        consoleErrors.push({text: m.text().split('\n')[0].slice(0, 160) + (failed ? ' ' + m.location().url : ''), url: failed ? m.location().url : undefined, status: Number(failed?.[1])});
    } });
    await p.exposeFunction('mouseClick', (x, y) => p.mouse.click(x, y));
    await p.exposeFunction('mouseDrag', async (x0, y0, x1, y1) => { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, {steps: 4}); await p.mouse.move(x1, y1, {steps: 4}); await p.mouse.up(); });
    let r;
    try {
        await p.goto(`${base}/run/${n}${form ? '?form=' + form : ''}`);
        await p.waitForFunction(() => window.result, null, {timeout: 60000});
        r = await p.evaluate(() => ({...window.result, errors: window.errors}));
    } catch (e) { r = {ok: false, detail: 'the scenario did not finish: ' + String(e.message).split('\n')[0], errors: await p.evaluate(() => window.errors ?? []).catch(() => [])}; }
    // The 404 of one glyph file, which this library can ask for before a label needs it, is not an error (#5499).
    const glyphs = await p.evaluate(() => window.map?.getStyle()?.glyphs).catch(() => undefined);
    r.errors = [...new Set([...r.errors, ...withoutGlyph404(consoleErrors, glyphs).map(e => e.text)])].slice(0, 4);
    results.push({n, version, ...r, ok: r.ok && !r.errors.length});
    console.log(`${r.ok && !r.errors.length ? 'PASS' : 'FAIL'}  ${n}${form ? ' in ' + form : ''} (${version}): ${r.detail}${r.errors.length ? ' | errors: ' + r.errors.join(' | ') : ''}`);
    await p.close();
}
await browser.close();
server.close();

if (process.argv.includes('--write')) {
    const file = path.join(root, 'docs/ecosystem.md'), doc = readFileSync(file, 'utf8'), block = pluginsBlock(results);
    writeFileSync(file, doc.includes('<!-- plugins:start -->') ? doc.replace(/<!-- plugins:start -->[\s\S]*<!-- plugins:end -->/, block) : doc.replace('## What is missing most often', block + '\n\n## What is missing most often'));
}
