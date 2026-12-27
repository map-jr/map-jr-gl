// Tests of the web component (`@map-jr/map-jr-gl/element`): the element <map-jr> in a browser, and the markup of
// `renderElement` from the server entry, which the element takes over.   node test/element.mjs   (after pnpm build)
import http from 'node:http';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {launch, noWorkerWebGLOn} from './launch.mjs';
import {watchdog} from './watchdog.mjs';
import makeStyle from '../demo/style.mjs';
import {renderElement, renderFirstView, renderToSVG} from '../dist/server.js';
import {navigation, scale, fullscreen, geolocate, globe, terrain, colorScheme} from '../dist/controls.js';

const root = path.resolve(import.meta.dirname, '..');
let failed = 0;
let finished = () => {};
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; finished(name); };
// The pixels of a screenshot, decoded here and not in the page: in Firefox a `page.evaluate` that awaits never settles in a
// page whose scripts are off (javaScriptEnabled: false), and the suite waited for it for hours (#3230). `at(x, y)` is [r, g, b, a].
const pixels = shot => { const {width, height, data} = PNG.sync.read(shot); return {width, height, data, at: (x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)]}; };
const hex = ([r, g, b]) => [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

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
const style = makeStyle(tiles, 'Example tiles');
const point = {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]}}]};
const dot = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 30, 'circle-color': '#123456'}}];

/** A style with no request, for a check that needs no tile. */
const plainStyle = {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}]};
/** The pages of the test, by path. `ssr` is set when the server has rendered the element. */
const pages = {
    // Attributes only, with a listener on the document for each event (they bubble), before the element is defined.
    '/attributes': `<map-jr id="a" map-style="/style.json" center="-74.0065,40.7085" zoom="14" min-zoom="2" interactive-layers="dot water" hover-state cursor="crosshair" style="width:600px;height:400px"></map-jr>
<script type="module">
  window.seen = [];
  const a = document.getElementById('a');
  const record = e => window.seen.push({name: e.type, target: e.target.id, detail: e.detail});
  // (Every event bubbles to the document, whoever listens and whenever the listener was added: #1257.)
  document.addEventListener('map-ready', record);
  // (Properties before the element is defined: the data and the layer, and a property that wins over its attribute.)
  a.data = {dot: ${JSON.stringify(point)}};
  a.layers = ${JSON.stringify(dot)};
  a.minZoom = 3;
  await import('/dist/element.js');
  // (The listeners of the other events are added to the document after the element has made its map.)
  await new Promise(r => setTimeout(r));
  window.startedFirst = !!a.map;
  for (const name of ['map-load', 'map-idle', 'map-click', 'map-hover', 'map-viewchange', 'map-moveend', 'map-styleload']) document.addEventListener(name, record);
  window.ready = true;
</script>`,
    // The attribute `start-on-visible`: the element makes its map when it is in the viewport (#4743).
    '/lazy': `<div style="height:3000px"></div>
<map-jr id="a" start-on-visible map-style="/style.json" center="-74.0065,40.7085" zoom="14" style="width:400px;height:300px"></map-jr>
<script type="module">
  const a = document.getElementById('a');
  window.readyEvents = 0;
  a.addEventListener('map-ready', () => window.readyEvents++);
  await import('/dist/element.js');
  window.ready = true;
</script>`,
    // Two elements on one page.
    '/two': `<map-jr id="a" map-style="/style.json" center="-74.0065,40.7085" zoom="14" style="width:400px;height:300px"></map-jr>
<map-jr id="b" map-style="/style.json" center="13.4,52.52" zoom="10" style="width:400px;height:300px"></map-jr>
<script type="module">
  window.seen = [];
  for (const id of ['a', 'b']) for (const name of ['map-load', 'map-click', 'map-viewchange']) document.getElementById(id).addEventListener(name, e => window.seen.push({name, on: id, target: e.target.id}));
  await import('/dist/element.js');
  window.ready = true;
</script>`,
    // An element made by script, with properties set after it was created.
    '/script': `<div id="box"></div>
<script type="module">
  const {MapJrElement} = await import('/dist/element.js');
  window.Element_ = MapJrElement;
  window.ready = true;
</script>`,
    // The boolean attributes of #1258: `no-` for a field that is on by default, and `attribution-compact`.
    '/booleans': `<map-jr id="a" map-style="/style.json" center="-74.0065,40.7085" zoom="14" no-interactive antialias no-attribution style="width:400px;height:300px"></map-jr>
<map-jr id="b" map-style="/style.json" center="-74.0065,40.7085" zoom="14" attribution-compact style="width:400px;height:300px"></map-jr>
<script type="module">await import('/dist/element.js'); window.ready = true;</script>`,
    // The development build: attributes that cannot be read, and an element without a style.
    '/dev': `<map-jr id="a" map-style="/style.json" center="Berlin" zoom="near" hover-state="false" no-attribution="false" projection="flat" style="width:400px;height:300px"></map-jr>
<map-jr id="b" style="width:400px;height:300px"></map-jr>
<map-jr id="c" map-style="/style.json" center="0,0" zoom="1" projection="equal-earth" style="width:400px;height:300px"></map-jr>
<map-jr id="d" map-style="/style.json" center="0,0" zoom="1" projection="mercator" style="width:400px;height:300px"></map-jr>
<script type="module">await import('/dist/element.dev.js'); window.ready = true;</script>`,
};

const types = {'.js': 'text/javascript', '.json': 'application/json', '.map': 'application/json'};
let ssrPage = '', controlsPage = '', darkPage = '', textPage = '';
// Labels in the glyph file of a fixture, which the server measures and the map draws with (#3688): one in letter spacing and one in capitals.
const textNames = [['Philadelphia'], ['Rittenhouse Square'], ['Schuylkill Expressway', {'text-letter-spacing': 0.1, 'text-max-width': 30}], ['washington', {'text-transform': 'uppercase'}], ['Zürich'], ['Reykjavík']];
const textStyle = origin => ({version: 8, glyphs: origin + '/fonts/{fontstack}/{range}.pbf', sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f4f1ea'}},
    ...textNames.map(([name, layout], i) => ({id: 'name' + i, type: 'symbol', source: 'names', layout: {'text-field': ['get', 'name'], 'text-font': ['Open Sans Semibold'], 'text-size': 20, 'text-padding': 0, 'text-allow-overlap': true, ...layout}, filter: ['==', ['get', 'name'], name]}))]});
// The same labels without glyph files, in the fonts of the system at 11 and 16 px (#3691): San Francisco, `system-ui` on macOS,
// is wider at a small size than at the 24 px at which the map draws its glyphs. Each label keeps its `text-max-width`, so that
// "Schuylkill Expressway" stays one line in both: the server breaks lines by its table of widths and the map by the font that the
// browser has, and with DejaVu Sans on the Linux runner of CI the map broke it at the default of 10 ems (110 px at 11 px) and the
// first view did not, so the check compared one line with two. The server cannot know the font of the visitor: see #3834.
const systemStyle = () => ({version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f4f1ea'}},
    ...textNames.map(([name, layout], i) => ({id: 'name' + i, type: 'symbol', source: 'names', layout: {'text-field': ['get', 'name'], 'text-font': ['system-ui Regular', 'Segoe UI Regular', 'Roboto Regular', 'sans-serif'], 'text-size': i % 2 ? 16 : 11, 'text-padding': 0, 'text-allow-overlap': true, ...layout?.['text-max-width'] && {'text-max-width': layout['text-max-width']}}, filter: ['==', ['get', 'name'], name]}))]});
const textData = {type: 'FeatureCollection', features: textNames.map(([name], i) => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [-60 + (i % 2) * 120, 45 - Math.floor(i / 2) * 45]}}))};
// A style whose background reads the global state `color-scheme`, for the take-over of a page that is dark by a class (#3232).
const schemeStyle = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['case', ['==', ['global-state', 'color-scheme'], 'dark'], '#101010', '#f0f0f0']}}]};
// A map whose first view the server and the browser draw the same (one colour), so a screenshot compares the controls (#1396).
const blank = {version: 8, sources: {credited: {type: 'geojson', data: {type: 'FeatureCollection', features: []}, attribution: '<a href="https://example.com/credits">Test credits</a> &amp; more'}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#dde8d4'}}, {id: 'edge', type: 'line', source: 'credited'}]};
const controlList = () => [navigation(), scale(), fullscreen(), geolocate(), globe(), terrain({source: 'dem'}), colorScheme()];
const controlNames = 'navigation(), scale(), fullscreen(), geolocate(), globe(), terrain({source: "dem"}), colorScheme()';
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), send = (body, type) => { res.writeHead(200, {'content-type': type}); res.end(body); };
    try {
        if (url.pathname === '/style.json') return send(JSON.stringify(style), 'application/json');
        if (url.pathname === '/blank.json') return send(JSON.stringify(blank), 'application/json');
        if (url.pathname === '/ssrc') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0">${controlsPage}<script type="module">
  const {navigation, scale, fullscreen, geolocate, globe, terrain, colorScheme} = await import('/dist/controls.js');
  const a = document.querySelector('map-jr');
  // Each frame from now on: the buttons that are visible, and where the zoom buttons are.
  window.frames = [];
  const names = {'zoom-in': '.map-jr-ctrl-zoom-in', 'zoom-out': '.map-jr-ctrl-zoom-out', compass: '.map-jr-ctrl-compass', scale: '.map-jr-ctrl-scale', fullscreen: '.map-jr-ctrl-fullscreen', geolocate: '.map-jr-ctrl-geolocate', globe: '.map-jr-ctrl-globe, .map-jr-ctrl-globe-enabled', terrain: '.map-jr-ctrl-terrain', 'color-scheme': '.map-jr-ctrl-color-scheme', attribution: '.map-jr-ctrl-attrib'};
  const watch = () => {
    const missing = [], at = [];
    for (const [name, selector] of Object.entries(names)) {
      const v = [...a.querySelectorAll(selector)].filter(b => getComputedStyle(b).visibility === 'visible' && b.getClientRects().length);
      if (v.length !== 1) missing.push(name + ':' + v.length); else { const r = v[0].getBoundingClientRect(); at.push([name, r.x, r.y, r.width, r.height].join()); }
    }
    // The stage: the server picture and the canvas never show together (the canvas is hidden until the picture goes), and no frame has neither.
    const svg = !!a.querySelector(':scope > [data-map-jr-ssr] > svg[data-map-jr-ssr]'), canvas = a.querySelector(':scope > canvas'), hidden = !!canvas && getComputedStyle(canvas).visibility === 'hidden';
    window.frames.push({n: missing.length ? 0 : 1, missing, at: at.join(';'), svg, canvas: !!canvas, hidden});
    requestAnimationFrame(watch);
  };
  watch();
  window.idle = false;
  a.addEventListener('map-idle', () => { window.idle = true; });
  a.controls = [${controlNames}];
  await import('/dist/element.js');
  window.ready = true;
</script>`, 'text/html');
        if (url.pathname === '/scheme.json') return send(JSON.stringify(schemeStyle), 'application/json');
        if (url.pathname === '/text.json') return send(JSON.stringify(textStyle(`http://${req.headers.host}`)), 'application/json');
        if (url.pathname === '/system-text.json') return send(JSON.stringify(systemStyle()), 'application/json');
        if (url.pathname.startsWith('/fonts/')) { if (!url.pathname.endsWith('/0-255.pbf')) throw 404; return send(readFileSync(path.join(root, 'test/fixtures/glyphs/open-sans-semibold-0-255.pbf')), 'application/x-protobuf'); }
        // (The width of each line of the first view on the page, then that of the box of its label in the map, from the edges where a query finds it.
        // The text of a label is drawn at 24 px and scaled by its transform, so the width is that in its own units times the scale; #3691.)
        if (url.pathname === '/ssrtext') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0">${textPage}<script type="module">
  const a = document.querySelector('map-jr');
  window.lines = [...a.querySelectorAll('[data-map-jr-ssr] text')].map(t => {
    const n = t.getNumberOfChars(), box = t.getBoundingClientRect(), m = t.getCTM();
    return {text: t.textContent, textLength: t.getAttribute('textLength'), x: box.x + box.width / 2, y: box.y + box.height / 2, first: Math.abs(t.getEndPositionOfChar(n - 1).x - t.getStartPositionOfChar(0).x) * Math.hypot(m.a, m.b), box: [box.x, box.y, box.width, box.height]};
  });
  a.data = {names: ${JSON.stringify(textData)}};
  a.addEventListener('map-idle', async () => {
    const at = async (x, y, name) => (await a.map.queryFeatures({x, y}, {radius: 0})).some(f => f.properties.name === name);
    const edge = async (inside, outside, y, name) => { for (let i = 0; i < 16; i++) { const m = (inside + outside) / 2; if (await at(m, y, name)) inside = m; else outside = m; } return inside; };
    for (const l of window.lines) {
      const name = l.text === 'WASHINGTON' ? 'washington' : l.text;
      l.map = await at(l.x, l.y, name) ? await edge(l.x, 900, l.y, name) - await edge(l.x, 0, l.y, name) : null;
    }
    window.measured = true;
  }, {once: true});
  await import('/dist/element.js');
  window.ready = true;
</script>`, 'text/html');
        // (A page that is dark by the class of its root, whatever the scheme of the browser is. Each frame of the map records the color of the center of the canvas, read in the event of the frame: the frames while the first view is shown too, because the map removes it after its first frame and an idle map draws no more.)
        if (url.pathname === '/ssrdark') return send(`<!doctype html><html class="dark"><meta charset="utf-8"><body style="margin:0">${darkPage}<script type="module">
  const a = document.querySelector('map-jr');
  window.frames = [];
  const c = Object.assign(document.createElement('canvas'), {width: 1, height: 1}), g = c.getContext('2d', {willReadFrequently: true});
  a.addEventListener('map-render', () => {
    const canvas = a.querySelector(':scope > canvas');
    if (!canvas) return;
    g.clearRect(0, 0, 1, 1);
    g.drawImage(canvas, canvas.width / 2, canvas.height / 2, 1, 1, 0, 0, 1, 1);
    const p = g.getImageData(0, 0, 1, 1).data;
    window.frames.push(p[3] ? [...p.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join('') : 'empty');
  });
  await import('/dist/element.js');
  window.ready = true;
</script>`, 'text/html');
        if (url.pathname === '/ssr') return send(`<!doctype html><meta charset="utf-8"><body style="margin:0">${ssrPage}<p id="after">after</p><script type="module">
  const a = document.querySelector('map-jr');
  window.seen = [];
  a.addEventListener('map-load', () => window.seen.push('load'));
  a.layers = ${JSON.stringify(dot)}; a.data = {dot: ${JSON.stringify(point)}};
  await import('/dist/element.js');
  window.ready = true;
</script>`, 'text/html');
        if (url.pathname === '/plain.json') return send(JSON.stringify(plainStyle), 'application/json');
        if (pages[url.pathname]) return send(`<!doctype html><meta charset="utf-8"><body style="margin:0">${pages[url.pathname]}`, 'text/html');
        send(readFileSync(path.join(root, url.pathname)), types[path.extname(url.pathname)] ?? 'application/octet-stream');
    } catch { res.writeHead(404); res.end(); }
}).listen(0);
const origin = `http://localhost:${server.address().port}`, browser = await launch();
finished = watchdog(browser, message => { console.log(`FAIL  ${message}`); failed++; });
const open = async (p, {noWorkerWebGL, ...options} = {}) => {
    const page = await browser.newPage({viewport: {width: 900, height: 700}, ...options});
    if (noWorkerWebGL && !process.env.NO_WORKER_WEBGL) await noWorkerWebGLOn(page); // (the variable already does it)
    page.errors = []; page.warnings = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') page.warnings.push(m.text()); });
    await page.goto(origin + p);
    if (options.javaScriptEnabled !== false) await page.waitForFunction(() => window.ready, null, {timeout: 30000});
    return page;
};
try {
    // 1. The server: the markup of the element, with the attributes from the description and the first view.
    const description = {style: origin + '/style.json', initialView: {center: [-74.0065, 40.7085], zoom: 14}, interactiveLayers: ['dot', 'water'], hoverState: true, cooperativeGestures: false, projection: {type: 'globe'}, padding: {top: 10},
        layers: dot, data: {dot: point}, attribution: false};
    ssrPage = await renderElement(description, {width: 600, height: 400, attributes: {id: 'a', 'data-x': 'a"b', style: 'width:600px;height:400px'}});
    const open_ = ssrPage.slice(0, ssrPage.indexOf('>'));
    check('server: renderElement writes the attributes of the description, escaped, and leaves out objects and false booleans',
        open_ === `<map-jr map-style="${origin}/style.json" center="-74.0065,40.7085" zoom="14" interactive-layers="dot water" projection="globe" hover-state no-attribution id="a" data-x="a&quot;b" style="display:block;position:relative;overflow:hidden;width:600px;height:400px"`, open_);
    check('server: the first view is the children of the element, with the layers and the data of the description', /<map-jr[^>]*><style data-map-jr-ssr="">[\s\S]*?<\/style><span [^>]*data-map-jr-ssr=""[^>]*><svg[^>]*data-map-jr-ssr/.test(ssrPage) && ssrPage.includes('#123456') && ssrPage.endsWith('</map-jr>'), `${(ssrPage.length / 1024).toFixed(0)} KB`);
    let thrown = '';
    try { await renderElement(description, {attributes: {'on click': 'x'}}); } catch (e) { thrown = e.message; }
    check('server: an attribute name that is not one throws a message', thrown.startsWith('[map-jr-gl] E50826 renderElement(): "on click"'), thrown);
    thrown = '';
    try { await renderElement(description, {attributes: {onload: 'alert(1)'}}); } catch (e) { thrown = e.message; }
    check('server: an event handler attribute throws a message', thrown.includes('"onload" is not the name of an attribute that the element can have'), thrown);
    const logged = [], error = console.error;
    console.error = m => logged.push(m);
    const failedRender = await renderElement({style: 'http://127.0.0.1:1/style.json', initialView: {zoom: 2}}, {timeout: 3000}).finally(() => { console.error = error; });
    check('server: a render that fails gives the element without the first view, and one message', failedRender.startsWith('<map-jr ') && !failedRender.includes('<svg') && logged.length === 1 && logged[0].startsWith('[map-jr-gl] E40826 renderElement():'), failedRender.slice(0, 120) + ' | ' + String(logged[0]).slice(0, 120));

    // 2. The markup of the server in a browser: shown without scripts, then the element takes it over.
    let page = await open('/ssr', {javaScriptEnabled: false});
    const before = await page.evaluate(() => ({svg: !!document.querySelector('map-jr > [data-map-jr-ssr] > svg[data-map-jr-ssr]'), height: document.querySelector('map-jr').getBoundingClientRect().height, after: Math.round(document.getElementById('after').getBoundingClientRect().top)}));
    await page.close();
    page = await open('/ssr');
    const early = await page.evaluate(() => !!document.querySelector('map-jr > [data-map-jr-ssr] > svg[data-map-jr-ssr]'));
    await page.waitForFunction(() => window.seen.includes('load'), null, {timeout: 60000});
    await page.waitForTimeout(500);
    const late = await page.evaluate(() => { const a = document.querySelector('map-jr'); return {svg: !!a.querySelector('[data-map-jr-ssr]'), canvas: !!a.querySelector(':scope > canvas'), layers: a.map.description.layers?.length, hover: a.map.description.hoverState, projection: a.map.description.projection, after: Math.round(document.getElementById('after').getBoundingClientRect().top)}; });
    check('browser: the first view of renderElement shows without scripts, at the size of the element', before.svg && before.height === 400, JSON.stringify(before));
    check('browser: the element takes over the markup of the server: the map removes the first view after its first frame, and nothing moves', early && !late.svg && late.canvas && late.layers === 1 && late.hover === true && late.projection?.type === 'globe' && late.after === before.after && !page.errors.length, JSON.stringify({early, late, errors: page.errors}));
    await page.close();

    // Under a policy with a nonce, the element has its display and position without a `style` attribute, before its script runs (#5365).
    {
        const element = await renderElement({style: {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}]}, initialView: {center: [10, 20], zoom: 4}, nonce: 'n5365'}, {width: 600, height: 200, attributes: {id: 'a', class: 'box'}});
        const p = await browser.newPage({viewport: {width: 900, height: 600}, javaScriptEnabled: false});
        await p.route(origin + '/csp', r => r.fulfill({contentType: 'text/html', headers: {'content-security-policy': "style-src 'nonce-n5365'"}, body: `<!doctype html><meta charset="utf-8"><style nonce="n5365">.box{width:600px;height:200px}</style>${element}`}));
        await p.goto(origin + '/csp');
        const box = await p.locator('#a svg[data-map-jr-ssr]').boundingBox();
        check('server: with a nonce, the first view of renderElement has the size of the element without scripts, and the HTML has no style attribute (#5365)', box?.width === 600 && box.height === 200 && !/ style="/.test(element), JSON.stringify({box, styles: element.match(/ style="[^"]*"/g)?.slice(0, 3)}));
        await p.close();
    }

    // In a shadow root, the element has `display: block` as in the document, so its height in CSS counts (#5321).
    pages['/shadow'] = `<div id="h"></div><script type="module">
  const root = document.getElementById('h').attachShadow({mode: 'open'});
  root.innerHTML = '<map-jr map-style="/plain.json" center="10,20" zoom="4" style="width:500px;height:300px"></map-jr>';
  window.a = root.firstChild;
  await import('/dist/element.js');
  window.ready = true;
</script>`;
    {
        const p = await open('/shadow');
        await p.waitForFunction(() => window.a.state?.get().loaded, null, {timeout: 60000});
        const seen = await p.evaluate(() => { const c = window.a.querySelector('canvas').getBoundingClientRect(); return {display: getComputedStyle(window.a).display, canvas: Math.round(c.width) + 'x' + Math.round(c.height)}; });
        check('browser: an element in a shadow root is a block with its height (#5321)', seen.display === 'block' && seen.canvas === '500x300', JSON.stringify(seen));
        await p.close();
    }

    // A first view in a paragraph, as a template of Markdown writes it, stays inside the element, and the map removes it (#5321).
    {
        const inside = await renderElement({style: origin + '/plain.json', initialView: {center: [10, 20], zoom: 4}, controls: [navigation(), scale()]}, {width: 600, height: 300, attribution: '<a href="/x">Credits</a>', attributes: {id: 'a', style: 'width:600px;height:300px'}});
        pages['/paragraph'] = `<p id="p">Before ${inside} after</p><p>Next</p><script type="module">window.go = async () => { const {navigation, scale} = await import('/dist/controls.js'); document.getElementById('a').controls = [navigation(), scale()]; await import('/dist/element.js'); }; window.ready = true;</script>`;
        const p = await open('/paragraph'), look = () => p.evaluate(() => { const a = document.getElementById('a'), all = [...document.querySelectorAll('[data-map-jr-ssr]')], r = document.querySelector('svg[data-map-jr-ssr]')?.getBoundingClientRect(), b = a.getBoundingClientRect(); return {parent: a.parentElement.id, first: all.length, out: all.filter(e => !a.contains(e)).length, fits: r && Math.round(r.width) === 600 && Math.round(r.height) === 300 && Math.round(r.x - b.x) === 0, zoom: (e => e && [e.x - b.x, e.y - b.y, e.width, e.height].map(Math.round).join())(a.querySelector('.map-jr-ctrl-zoom-in')?.getBoundingClientRect())}; });
        const before = await look();
        await p.evaluate(() => window.go());
        await p.waitForFunction(() => document.getElementById('a').state?.get().idle, null, {timeout: 60000});
        const after = await look();
        check('browser: the first view of renderElement in a paragraph stays in the element, with its controls in place, and the map removes it (#5321)', before.parent === 'p' && before.out === 0 && before.fits && !!before.zoom && before.zoom === after.zoom && after.first === 0, JSON.stringify({before, after}));
        await p.close();
    }

    // `setAttribute` with the value that a view attribute has moves the map back there after the user moved it (#5321).
    pages['/again'] = `<map-jr id="a" map-style="/plain.json" center="10,20" zoom="4" style="width:500px;height:300px"></map-jr><script type="module">await import('/dist/element.js'); window.ready = true;</script>`;
    {
        const p = await open('/again');
        await p.waitForFunction(() => document.getElementById('a').state?.get().loaded, null, {timeout: 60000});
        const views = await p.evaluate(async () => {
            const a = document.getElementById('a'), out = [], view = () => { const v = a.state.get().view; out.push([...v.center, v.zoom].map(n => +n.toFixed(3)).join()); }, until = async z => { for (let i = 0; i < 100 && a.state.get().view.zoom !== z; i++) await new Promise(r => setTimeout(r, 50)); view(); };
            a.map.moveTo({center: [50, 50], zoom: 7}); await until(7);
            a.setAttribute('cursor', 'help'); await new Promise(r => setTimeout(r, 200)); view();
            a.setAttribute('center', '10,20'); a.setAttribute('zoom', '4'); await until(4);
            return out;
        });
        check('browser: setAttribute with the center and the zoom that the attributes have moves the map back, and another attribute does not (#5321)', views.join(' ') === '50,50,7 50,50,7 10,20,4', JSON.stringify(views));
        await p.close();
    }

    // `dark-mode-selector` finds a class on the host of a shadow root and above it, and follows its changes (#5321).
    pages['/dark-shadow'] = `<section class="dark"><div id="h"></div></section><script type="module">
  const root = document.getElementById('h').attachShadow({mode: 'open'});
  root.innerHTML = '<map-jr map-style="/plain.json" color-scheme="auto" dark-mode-selector=".dark" style="width:500px;height:300px"></map-jr>';
  window.a = root.firstChild;
  await import('/dist/element.js');
  window.ready = true;
</script>`;
    {
        const p = await open('/dark-shadow');
        await p.waitForFunction(() => window.a.state?.get().loaded, null, {timeout: 60000});
        const schemes = await p.evaluate(async () => {
            const out = [], host = document.getElementById('h'), section = host.parentElement, see = async want => { for (let i = 0; i < 40 && window.a.state.get().colorScheme !== want; i++) await new Promise(r => setTimeout(r, 50)); out.push(window.a.state.get().colorScheme); };
            await see('dark'); section.className = ''; await see('light'); host.className = 'dark'; await see('dark'); host.className = ''; await see('light');
            return out;
        });
        check('browser: dark-mode-selector finds the host of a shadow root and its ancestors, and follows their classes (#5321)', schemes.join() === 'dark,light,dark,light', schemes.join());
        await p.close();
    }

    // The events cross the border of a shadow root, as `click` of the browser does (#5321).
    {
        const p = await open('/shadow');
        await p.waitForFunction(() => window.a.state?.get().loaded, null, {timeout: 60000});
        const heard = await p.evaluate(async () => { const seen = []; document.addEventListener('map-moveend', e => seen.push(e.target.id + ' ' + e.detail.type)); window.a.map.moveTo({zoom: 6}); for (let i = 0; i < 100 && !seen.length; i++) await new Promise(r => setTimeout(r, 50)); return seen; });
        check('browser: a listener on the document hears the events of an element in a shadow root (#5321)', heard[0] === 'h moveend', JSON.stringify(heard));
        await p.close();
    }

    // The development build names an attribute or a property that the element does not have, when it looks like a field (#5321).
    pages['/unknown'] = `<map-jr id="a" map-style="/plain.json" max-bounds="1,2,3,4" min-zom="3" maxzoom="9" interactive controls="navigation" data-x="1" aria-label="x" title="t" lang="en" hidden-by="y" _ngcontent-abc role="region" style="width:500px;height:300px"></map-jr><script type="module">await import('/dist/element.dev.js'); document.getElementById('a').minZom = 3; window.ready = true;</script>`;
    {
        const p = await open('/unknown');
        await p.waitForFunction(() => document.getElementById('a').state?.get().loaded, null, {timeout: 60000});
        for (let i = 0; i < 40 && p.warnings.length < 6; i++) await p.waitForTimeout(50);
        const names = p.warnings.map(w => /E[123]?5321 .*?"([^"]+)".*?"([^"]+)"/.exec(w)?.slice(1).join('>') ?? w).sort();
        check('browser: the development build warns about an attribute and a property that the element does not have, and not about those of HTML or a framework (#5321)', names.join() === 'controls>controls,interactive>no-interactive,max-bounds>maxBounds,maxzoom>max-zoom,min-zom>min-zoom,minZom>minZoom', JSON.stringify(names));
        await p.close();
    }

    // The message of a browser without WebGL2 is a text of `locale` (#5321).
    pages['/no-webgl'] = `<script>HTMLCanvasElement.prototype.getContext = () => null; delete self.OffscreenCanvas;</script><map-jr id="a" map-style="/plain.json" style="width:500px;height:300px"></map-jr><script type="module">document.getElementById('a').locale = {'Map.Unavailable': 'Keine Karte'}; await import('/dist/element.js'); window.ready = true;</script>`;
    {
        const p = await open('/no-webgl');
        const text = await p.waitForSelector('.map-jr-unavailable', {timeout: 30000}).then(e => e.textContent(), () => null);
        check('browser: without WebGL2, the message is the text Map.Unavailable of locale (#5321)', text === 'Keine Karte', JSON.stringify(text));
        await p.close();
    }

    // `<map-jr-marker>` and `<map-jr-popup>`, and the fallback of the element (#5321). The map is 600 by 400 at the zoom 4 around [10, 20].
    pages['/marks'] = `<style>map-jr{width:600px;height:400px}.tag{width:60px;height:20px;background:#fff}map-jr-marker:not(:defined),map-jr-popup:not(:defined){display:none}</style><map-jr id="a" map-style="/plain.json" center="10,20" zoom="4">
  <map-jr-marker id="pin" lng-lat="10,20"><map-jr-popup id="inpin"><a href="#x" id="link">Text of the pin</a></map-jr-popup></map-jr-marker>
  <map-jr-marker id="own" lng-lat="5,20" anchor="bottom"><div class="tag">Own</div></map-jr-marker>
  <map-jr-popup id="free" lng-lat="15,15" anchor="top">Free</map-jr-popup>
  <p id="back" slot="fallback">No map here: <a id="call" href="#call">call us</a></p>
  <div id="legend" style="position:absolute;left:10px;top:50px;z-index:1">Legend</div>
</map-jr><script type="module">
  window.wait = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 30)); return !!f(); };
  window.$ = id => document.getElementById(id);
  // (The box of an element from the corner of the map, and whether it shows.)
  // (A marker and a popup have no box of their own: the part that shows is in the shadow root.)
  window.part = e => e?.shadowRoot ? e.shadowRoot.querySelector('.map-jr-marker,.map-jr-popup-content') : e;
  window.box = e => { const m = $('a').getBoundingClientRect(), r = part(e)?.getBoundingClientRect(); return r?.width ? [r.x - m.x, r.y - m.y, r.width, r.height].map(Math.round) : null; };
  window.log = [];
  for (const n of ['marker-dragstart', 'marker-drag', 'marker-dragend', 'popup-close']) document.addEventListener(n, e => window.log.push(n + ':' + e.target.id + (e.detail ? ':' + e.detail.map(v => +v.toFixed(1)) : '')));
  window.go = async () => { await import('/dist/element.dev.js'); await wait(() => $('a').state?.get().loaded); };
  window.ready = true;
</script>`;
    {
        const p = await open('/marks');
        const before = await p.evaluate(() => ['pin', 'own', 'free', 'back'].map(id => !!box($(id))).join());
        await p.evaluate(() => window.go());
        const placed = await p.evaluate(async () => {
            await wait(() => box($('free')));
            const pin = $('pin').shadowRoot.querySelector('svg'), at = $('a').map.project([10, 20]), own = $('a').map.project([5, 20]);
            return {at: [at.x, at.y].map(Math.round), pin: box(pin), own: box($('own').firstElementChild), ownAt: [own.x, own.y].map(Math.round), free: box($('free')), hidden: [box($('inpin')), box($('back'))], text: $('a').innerText.replace(/\s+/g, ' ').trim(), parents: ['pin', 'own', 'inpin'].map(id => $(id).parentElement.id).join()};
        });
        const {at, pin, own, ownAt} = placed;
        check('browser: a marker without content is a pin with its tip at lng-lat, a marker with content has its anchor there, a popup of the map is open, a child with slot="fallback" is hidden, and another child stays (#5321)',
            before === 'false,false,false,true' && Math.abs(pin[0] + pin[2] / 2 - at[0]) <= 1 && Math.abs(pin[1] + pin[3] - at[1]) <= 1 && Math.abs(own[0] + 30 - ownAt[0]) <= 1 && Math.abs(own[1] + 20 - ownAt[1]) <= 1
            && !!placed.free && placed.hidden.every(b => b === null) && !/No map|Text of/.test(placed.text) && /Legend/.test(placed.text) && placed.parents === 'a,a,pin', JSON.stringify({before, ...placed}));

        // The popup of a marker: a click opens it above the pin and closes it, the keyboard too, and the focus comes back.
        const role = () => p.evaluate(() => ({role: part($('pin')).getAttribute('role'), name: part($('pin')).getAttribute('aria-label'), tab: part($('pin')).tabIndex, expanded: part($('pin')).getAttribute('aria-expanded'), open: $('inpin').open, box: box($('inpin')), home: $('inpin').parentElement?.id, focus: document.activeElement.id || document.activeElement.className}));
        const closed = await role();
        await p.mouse.click(at[0] + 8, at[1] - 28 + 8);
        await p.waitForTimeout(300);
        const clicked = await role();
        await p.mouse.click(at[0] + 8, at[1] - 28 + 8);
        await p.evaluate(() => wait(() => !box($('inpin')))); // (the box fades out)
        const again = await role();
        await p.evaluate(() => $('pin').focus()); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
        const keyed = await role();
        await p.keyboard.press('Escape'); await p.waitForTimeout(500);
        const escaped = await role(), log = await p.evaluate(() => window.log.splice(0));
        check('browser: a click or Enter on a marker opens its popup above it, and a click or Escape closes it; the marker is a button with its state, and gets the focus back (#5321)',
            closed.role === 'button' && closed.name === 'Map marker' && closed.tab === 0 && closed.expanded === 'false' && !closed.box && clicked.open && clicked.expanded === 'true' && clicked.box && clicked.box[1] + clicked.box[3] <= at[1] - 41 && !again.open && again.home === 'pin' && !again.box
            && keyed.open && keyed.focus === 'link' && !escaped.open && escaped.expanded === 'false' && escaped.focus === 'pin' && escaped.home === 'pin' && log.join() === 'popup-close:inpin', JSON.stringify({closed, clicked, again, keyed, escaped, log}));

        // Attributes that change, elements that come and go, and a drag.
        const live = await p.evaluate(async () => {
            const a = $('a'), out = {}, next = () => new Promise(r => setTimeout(r, 60)), pinAt = e => { const b = box(e.shadowRoot.querySelector('svg')); return b && [b[0] + b[2] / 2, b[1] + b[3]].map(Math.round); }, want = l => { const q = a.map.project(l); return [q.x, q.y].map(Math.round); }, near = (x, y) => !!x && Math.hypot(x[0] - y[0], x[1] - y[1]) <= 2;
            $('pin').setAttribute('lng-lat', '12,22'); $('pin').setAttribute('color', 'rgb(1, 2, 3)'); await next();
            out.moved = near(pinAt($('pin')), want([12, 22])); out.color = $('pin').shadowRoot.querySelector('path').getAttribute('fill');
            const late = document.createElement('map-jr-marker'); late.id = 'late'; late.lngLat = [8, 18]; a.append(late); await next();
            out.late = near(pinAt(late), want([8, 18])) && late.getAttribute('lng-lat') === '8,18';
            late.append('Text'); await next(); out.content = pinAt(late); late.textContent = ''; await next(); out.pinAgain = near(pinAt(late), want([8, 18]));
            late.setAttribute('anchor', 'top'); await next(); out.anchor = Math.abs(box(late.shadowRoot.querySelector('svg'))[1] - want([8, 18])[1]) <= 1;
            const pop = document.createElement('map-jr-popup'); pop.textContent = 'Late'; late.append(pop); pop.open = true; await next(); out.pop = !!box(pop); late.remove(); await new Promise(r => setTimeout(r, 500));
            out.gone = !late.isConnected && !pop.isConnected && pop.parentNode === late && !a.innerText.includes('Late'); a.append(late); await next(); out.back = !!pinAt(late) && !!box(pop); late.remove();
            $('free').remove(); await new Promise(r => setTimeout(r, 500)); out.free = !$('free') && a.map._map.overlays.size;
            return out;
        });
        check('browser: markers and popups follow their attributes and their content, and come and go with the element (#5321)', live.moved && live.color === 'rgb(1, 2, 3)' && live.late && live.content === null && live.pinAgain && live.anchor && live.pop && live.gone && live.back && live.free === 2, JSON.stringify(live));

        await p.evaluate(async () => { $('own').setAttribute('draggable', 'true'); await new Promise(r => setTimeout(r, 100)); });
        const from = await p.evaluate(() => { const r = part($('own')).getBoundingClientRect(); return [r.x + 30, r.y + 10]; });
        await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move(from[0] + 20, from[1] + 20, {steps: 4}); await p.mouse.move(from[0] + 50, from[1] + 40, {steps: 4}); await p.mouse.up();
        const drag = await p.evaluate(async () => {
            await new Promise(r => setTimeout(r, 100));
            const own = $('own'), q = $('a').map.project(own.lngLat), log = window.log.splice(0), dropped = own.lngLat.map(v => +v.toFixed(1)).join();
            own.setAttribute('anchor', 'top'); await new Promise(r => setTimeout(r, 100)); const kept = own.lngLat.map(v => +v.toFixed(1)).join() === dropped && Math.abs(box(own)[1] - q.y) <= 1;
            own.setAttribute('lng-lat', '5,20'); await new Promise(r => setTimeout(r, 100));
            return {first: log[0], last: log.at(-1), dropped, kept, back: own.lngLat.join()};
        });
        check('browser: a draggable marker fires marker-dragstart, marker-drag and marker-dragend, lngLat is where it was dropped, and lng-lat moves it back (#5321)', /^marker-dragstart:own/.test(drag.first) && drag.last === 'marker-dragend:own:' + drag.dropped && drag.dropped !== '5,20' && drag.kept && drag.back === '5,20', JSON.stringify(drag));

        // The element leaves the page and comes back: a new map gets the same markers.
        const returned = await p.evaluate(async () => { const a = $('a'), parent = a.parentNode; a.remove(); await new Promise(r => setTimeout(r, 300)); const kept = a.querySelectorAll('map-jr-marker').length; parent.prepend(a); await wait(() => a.state?.get().loaded); await new Promise(r => setTimeout(r, 200)); return {kept, pin: !!box($('pin').shadowRoot.querySelector('svg')), own: !!box($('own')), back: box($('back'))}; });
        check('browser: an element that leaves the page and comes back places its markers on the new map (#5321)', returned.kept === 2 && returned.pin && returned.own && returned.back === null, JSON.stringify(returned));

        p.warnings.length = 0;
        await p.evaluate(async () => { const m = (l, id) => { const e = document.createElement('map-jr-marker'); if (l) e.setAttribute('lng-lat', l); e.id = id; $('a').append(e); }; m('52.52;13.4', 'bad'); m('13.4,152', 'far'); m('', 'none'); const o = document.createElement('map-jr-marker'); o.setAttribute('lng-lat', '1,2'); document.body.append(o); });
        for (let i = 0; i < 40 && p.warnings.length < 4; i++) await p.waitForTimeout(50);
        const shown = await p.evaluate(() => ['bad', 'far', 'none'].map(id => !!box($(id))).join());
        check('browser: a marker with a lng-lat that cannot be read, with none, or outside of a map does not show, and the development build says so (#5321)', shown === 'false,false,false' && p.warnings.filter(w => w.includes('E45321')).length === 2 && p.warnings.filter(w => w.includes('E55321')).length === 2 && p.warnings.some(w => w.includes('52.52;13.4')) && !p.errors.length, JSON.stringify({shown, warnings: p.warnings.map(w => w.slice(0, 160)), errors: p.errors}));
        await p.close();
    }
    // What a framework does with the children, while popups are open: `insertBefore` and `removeChild` on the parent that the page used. The
    // elements stay in their place in the page, open or closed, so that the framework finds them (the review of the third bundle, #5321).
    pages['/marks-framework'] = pages['/marks'];
    {
        const p = await open('/marks-framework');
        await p.evaluate(() => window.go());
        const seen = await p.evaluate(async () => {
            const a = $('a'), pin = $('pin'), inpin = $('inpin'), free = $('free'), out = {}, later = (ms = 60) => new Promise(r => setTimeout(r, ms)), live = () => a.map._map.overlays.size, make = (tag, at, text) => { const e = document.createElement(tag); e.setAttribute('lng-lat', at); if (text) e.append(text); return e; };
            const order = () => [...a.children].filter(e => /marker|popup/.test(e.localName)).map(e => e.id || e.textContent).join(), attempt = f => { try { f(); return 'ok'; } catch (e) { return e.name; } };
            part(pin).click(); await wait(() => box(inpin) && box(free));
            out.start = [order(), inpin.parentNode === pin, live()].join(' ');
            // A marker and a popup in front of an open popup.
            const m = make('map-jr-marker', '2,18', 'M'), q = make('map-jr-popup', '15,25', 'Q');
            out.insert = [attempt(() => a.insertBefore(m, free)), attempt(() => a.insertBefore(q, free))].join(); await later();
            out.inserted = [order(), !!box(m), !!box(q), !!box(free)].join(' ');
            // New content of an open popup: a changed text, an element that comes in front of a node and goes.
            const width = box(free)[2], text = free.firstChild, strong = document.createElement('strong'); strong.textContent = 'A longer text';
            free.insertBefore(strong, text); await later(); out.wider = box(free)[2] > width + 40 && !!box(strong); text.data = 'New'; free.removeChild(strong); await later(); out.text = a.innerText.includes('New') && !a.innerText.includes('longer') && box(free)[2] < width + 40;
            // The colors of the map reach the box, and its content takes the clicks.
            const color = () => getComputedStyle(part(free)).color, light = color(); a.colorScheme = 'dark'; await wait(() => color() !== light); out.dark = light + ' ' + color();
            const b = box(free), r = a.getBoundingClientRect(); out.hit = document.elementFromPoint(r.x + b[0] + 14, r.y + b[1] + b[3] / 2)?.id;
            // The popup of a marker, and the popups of the element, go.
            out.remove = [attempt(() => pin.removeChild(inpin)), attempt(() => a.removeChild(free)), attempt(() => a.removeChild(q)), attempt(() => a.removeChild(m))].join(); await later(600);
            out.left = [order(), live(), part(pin).getAttribute('role'), /New|Q|Text of/.test(a.innerText)].join(' ');
            // The same popup comes back, in another place, and the close button closes it there.
            a.insertBefore(free, pin); await later(); out.again = [order(), !!box(free)].join(' '); free.shadowRoot.querySelector('.map-jr-popup-close-button').click(); await later(500);
            out.closed = [order(), free.open, box(free), live(), window.log.join()].join(' ');
            return out;
        });
        const want = {start: 'pin,own,free true 4', insert: 'ok,ok', inserted: 'pin,own,M,Q,free true true true', wider: true, text: true, dark: 'rgb(34, 34, 34) rgb(230, 230, 230)', hit: 'free', remove: 'ok,ok,ok,ok', left: 'pin,own 2 img false', again: 'free,pin,own true', closed: 'free,pin,own false  2 popup-close:free'};
        check('browser: an open popup stays in its place in the page: insertBefore and removeChild of a framework work, new content shows, and the map frees a popup that goes (#5321)', JSON.stringify(seen) === JSON.stringify(want) && !p.errors.length, JSON.stringify({seen, errors: p.errors}));
        await p.close();
    }
    // The review of the third bundle (#5321): content that is replaced while its popup is open, `close-on-click` in a marker, `hidden`,
    // `"false"` for an attribute that switches something on, and the order of a marker that loses its position and gets it again.
    pages['/marks-review'] = `<map-jr id="a" map-style="/plain.json" center="10,20" zoom="4" style="width:600px;height:400px">
  <map-jr-marker id="m" lng-lat="6,17"><map-jr-popup>One</map-jr-popup></map-jr-marker><map-jr-marker id="c" lng-lat="10,20"><map-jr-popup id="cp" close-on-click>Close</map-jr-popup></map-jr-marker>
  <map-jr-marker id="h" hidden lng-lat="14,20">Hidden</map-jr-marker><map-jr-popup id="hp" hidden lng-lat="14,15">Hidden</map-jr-popup>
  <map-jr-marker id="f" lng-lat="2,24" draggable="false"><map-jr-popup id="fp" open="false">Off</map-jr-popup></map-jr-marker><map-jr-popup id="sp" lng-lat="18,24" open="false" no-close-button="false">Alone</map-jr-popup>
</map-jr><map-jr id="b" hidden map-style="/plain.json" style="height:100px"></map-jr><script type="module">
  window.wait = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 30)); return !!f(); };
  window.part = e => e.shadowRoot.querySelector('.map-jr-marker,.map-jr-popup-content');
  await import('/dist/element.js'); await wait(() => a.state?.get().loaded && part(c)); window.ready = true;
</script>`;
    {
        const p = await open('/marks-review'), middle = id => p.evaluate(id => { const r = part(document.getElementById(id)).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id), out = {};
        out.off = await p.evaluate(() => [fp.open, !!part(fp), sp.open, !!part(sp), part(f).style.cursor].join());
        out.hidden = await p.evaluate(() => [h, hp, b].map(e => getComputedStyle(e).display).join());
        out.on = await p.evaluate(async () => { sp.open = true; h.hidden = false; await wait(() => part(sp)); return [!!part(sp)?.querySelector('.map-jr-popup-close-button'), part(h).getClientRects().length].join(); });
        await p.evaluate(async () => { sp.open = false; await wait(() => !part(sp)); }); // (the box fades out)
        await p.mouse.click(...await middle('m'));
        out.one = await p.evaluate(async () => { await wait(() => part(m.firstElementChild)); const with1 = a.map._map.overlays.size; m.innerHTML = '<map-jr-popup>Two</map-jr-popup>'; await wait(() => a.map._map.overlays.size < with1); return [with1 - a.map._map.overlays.size, a.innerText.includes('One')].join(); });
        await p.mouse.click(...await middle('m'));
        out.two = await p.evaluate(async () => { await wait(() => part(m.firstElementChild)); return [a.innerText.includes('One'), a.innerText.includes('Two')].join(); });
        await p.mouse.click(...await middle('c'));
        out.opened = await p.evaluate(async () => wait(() => part(cp)));
        await p.waitForTimeout(100);
        await p.mouse.click(...await middle('c'));
        await p.waitForTimeout(600);
        out.closed = await p.evaluate(() => [cp.open, !!part(cp)].join());
        out.order = await p.evaluate(async () => { m.removeAttribute('lng-lat'); await wait(() => !part(m)); m.setAttribute('lng-lat', '6,17'); await wait(() => part(m)); return [...a.querySelectorAll('map-jr-marker')].map(e => e.id).join(); });
        const want = {off: 'false,false,false,false,', hidden: 'none,none,none', on: 'true,1', one: '1,false', two: 'false,true', opened: true, closed: 'false,false', order: 'm,c,h,f'};
        check('browser: a marker whose popup is replaced shows only the new one, a second click closes a popup with close-on-click, hidden hides, "false" is off, and a marker keeps its place (#5321)', JSON.stringify(out) === JSON.stringify(want) && !p.errors.length, JSON.stringify({out, errors: p.errors}));
        await p.close();
    }
    // In a shadow root.
    pages['/marks-shadow'] = `<div id="h"></div><script type="module">
  const root = document.getElementById('h').attachShadow({mode: 'open'});
  root.innerHTML = '<map-jr map-style="/plain.json" center="10,20" zoom="4" style="width:500px;height:300px"><map-jr-marker lng-lat="10,20"><map-jr-popup>In the shadow</map-jr-popup></map-jr-marker><p slot="fallback">Other</p></map-jr>';
  window.a = root.firstChild; await import('/dist/element.js'); window.ready = true;
</script>`;
    {
        const p = await open('/marks-shadow');
        await p.waitForFunction(() => window.a.state?.get().loaded, null, {timeout: 60000});
        const seen = await p.evaluate(async () => {
            const a = window.a, m = a.querySelector('map-jr-marker'), pop = a.querySelector('map-jr-popup'), shows = e => (e.shadowRoot ? e.shadowRoot.querySelector('.map-jr-marker,.map-jr-popup-content') : e)?.getClientRects().length > 0, first = [shows(m), shows(pop), shows(a.querySelector('p'))];
            let heard = 0; document.addEventListener('popup-close', () => heard++);
            m.shadowRoot.querySelector('.map-jr-marker').click(); await new Promise(r => setTimeout(r, 300)); const open = shows(pop); pop.shadowRoot.querySelector('.map-jr-popup-close-button').click(); await new Promise(r => setTimeout(r, 400));
            return {first, open, closed: !shows(pop) && pop.parentNode === m, heard};
        });
        check('browser: a marker with a popup and the fallback work in a shadow root (#5321)', seen.first.join() === 'true,false,false' && seen.open && seen.closed && seen.heard === 1, JSON.stringify(seen));
        await p.close();
    }
    // The first view from the server, with a marker that the page puts into the element: it does not show before the script runs.
    {
        const element = await renderElement({style: plainStyle, initialView: {center: [10, 20], zoom: 4}}, {width: 600, height: 400, attributes: {id: 'a', style: 'width:600px;height:400px'}});
        pages['/marks-server'] = `${element.replace('</map-jr>', '<map-jr-marker id="m" lng-lat="10,20">Content</map-jr-marker></map-jr>')}<script type="module">document.getElementById('a').mapStyle = '/plain.json'; window.go = () => import('/dist/element.js'); window.ready = true;</script>`;
        const p = await open('/marks-server'), shows = () => p.evaluate(() => { const m = document.getElementById('m'), e = m.shadowRoot ? m.shadowRoot.querySelector('.map-jr-marker') : m; return !!e && e.getClientRects().length > 0; });
        const early = await shows();
        await p.evaluate(() => window.go());
        await p.waitForFunction(() => document.getElementById('a').state?.get().loaded, null, {timeout: 60000});
        check('browser: a marker in the markup of renderElement does not show until the map places it (#5321)', !early && await shows(), JSON.stringify({early}));
        await p.close();
    }
    // Without WebGL2, the other content shows in place of the message, its link can be clicked, and no marker shows.
    pages['/marks-none'] = pages['/marks'].replace('<style>', `<script>HTMLCanvasElement.prototype.getContext = () => null; delete self.OffscreenCanvas;</script><style>`);
    {
        const p = await open('/marks-none');
        p.evaluate(() => window.go()).catch(() => {});
        await p.waitForFunction(() => document.getElementById('a').map, null, {timeout: 30000});
        await p.waitForTimeout(1500);
        const seen = await p.evaluate(() => { const r = $('call').getBoundingClientRect(); return {text: $('a').innerText.replace(/\s+/g, ' ').trim(), hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id, message: !!document.querySelector('.map-jr-unavailable'), marks: [box($('pin')), box($('own')), box($('free'))]}; });
        check('browser: without WebGL2, the child with slot="fallback" shows in place of the message, and no marker (#5321)', seen.text === 'No map here: call us Legend' && seen.hit === 'call' && !seen.message && seen.marks.every(b => b === null), JSON.stringify(seen));
        await p.close();
    }

    // The canvas is hidden until `load` only while the first view has a picture: over a first view of the controls it shows the
    // first frame, although a tile has not come yet (#4927). (The tiles of the map answer when the check has read the canvas.)
    {
        const slow = {version: 8, sources: {t: {type: 'raster', tiles: [origin + '/slow/{z}/{x}/{y}.png'], tileSize: 512}}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}, {id: 't', type: 'raster', source: 't'}]};
        const tile = PNG.sync.write(Object.assign(new PNG({width: 1, height: 1}), {data: Buffer.from([0, 128, 0, 255])})), seen = {};
        for (const controlsOnly of [true, false]) {
            const view = {center: [10, 20], zoom: 4}, {html} = await renderFirstView({style: slow, ...view, controls: [navigation()], width: 600, height: 200, controlsOnly, fetch: async () => new Response(tile, {headers: {'content-type': 'image/png'}})});
            const p = await browser.newPage({viewport: {width: 900, height: 600}});
            let answer;
            const held = new Promise(resolve => { answer = resolve; });
            await p.route(origin + '/slow/**', async r => { await held; await r.fulfill({contentType: 'image/png', body: tile}).catch(() => {}); });
            await p.route(origin + '/hidden', r => r.fulfill({contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><div id="a" style="position:relative;width:600px;height:200px">${html}</div><script type="module">
                import {createMap} from '/dist/map-jr-gl.js'; import {navigation} from '/dist/controls.js';
                window.loads = 0;
                const map = createMap(document.getElementById('a'), {style: ${JSON.stringify(slow)}, initialView: ${JSON.stringify(view)}, controls: [navigation()]});
                map._map.on('load', () => window.loads++); map._map.on('render', () => { window.drawn = true; });</script>`}));
            // (The picture links the tiles, so the page itself is not loaded yet.)
            await p.goto(origin + '/hidden', {waitUntil: 'domcontentloaded'});
            await p.waitForFunction(() => window.drawn, null, {timeout: 60000});
            const read = () => p.evaluate(() => ({canvas: getComputedStyle(document.querySelector('#a > canvas')).visibility, loads: window.loads}));
            const before = await read();
            // (The browser shows the frame a moment after `render`: up to 5 s for the color of the background. Not over the picture: a
            // screenshot of WebKit waits for the images of the page, which are the tiles that wait here.)
            let color;
            for (const end = Date.now() + 5000; controlsOnly;) { color = hex(pixels(await p.screenshot()).at(300, 100)); if (color === 'aabbcc' || Date.now() >= end) break; await p.waitForTimeout(50); }
            answer();
            await p.waitForFunction(() => window.loads, null, {timeout: 60000});
            seen[controlsOnly ? 'controls' : 'picture'] = {before, color, after: await read()};
            await p.close();
        }
        const {controls: c, picture: v} = seen;
        check('browser: over a first view of the controls only, the canvas shows its first frame before load, and over a picture it stays hidden until load (#4927)',
            c.before.canvas === 'visible' && !c.before.loads && c.color === 'aabbcc' && v.before.canvas === 'hidden' && !v.before.loads && v.after.canvas === 'visible', JSON.stringify(seen));
    }

    // #3227: an SVG image of `images` or of the style comes from another party, and nothing of it runs or loads a
    // document in the page: not in the first view of renderFirstView and of renderElement, not in a document of
    // renderToSVG, and not in the map of the main API, of the element and of the compat entry. Each vector sets a
    // global of its own when it runs, and none of its elements may be in the document.
    {
        const vectors = ['<script>window.r1=1</script>', '<SCRIPT>window.r2=1</SCRIPT>', '<svg:script xmlns:svg="http://www.w3.org/2000/svg">window.r3=1</svg:script>',
            '<svg onload="window.r4=1"/>', '<image href="data:," onerror="window.r5=1"/>', '<foreignObject width="9" height="9"><img xmlns="http://www.w3.org/1999/xhtml" src="data:," onerror="window.r6=1"/></foreignObject>',
            '<foreignObject width="9" height="9"><iframe xmlns="http://www.w3.org/1999/xhtml" src="javascript:parent.r7=1"></iframe></foreignObject>', '<p><img src="data:," onerror="window.r8=1"/></p>',
'<a href="javascript:window.r10=1"><rect width="9" height="9"/></a>', '<image href="javascript:window.r11=1"/>',
            '<use href="data:image/svg+xml,%3Csvg%20id=%22x%22/%3E#x"/>', '<feImage href="https://example.com/a.svg"/>', '<embed src="data:text/html,x"/>', '<object data="data:text/html,x"></object>',
            '<set attributeName="href" to="javascript:window.r12=1"/>', '<animate attributeName="href" values="javascript:window.r13=1"/>', '<style>@import url(https://example.com/x.css);</style>'];
        const hostile = list => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/>${list.join('')}</svg>`;
        // (The map leaves out an image of the style that refers to another file, so the style has the other vectors.)
        // (An image that closes the elements around it is not XML, and the map cannot draw it: it is an image of its own.)
        const images = {all: hostile(vectors), cut: hostile(['<title>t</title></g></symbol></defs></svg><img src="data:," onerror="window.r9=1"/>'])}, styled = {version: 8, metadata: {'map-jr:images': {own: hostile(vectors.filter(v => !/href=|url\(/.test(v)))}},
            sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [['all', -20], ['own', 20], ['cut', 0]].map(([i, x]) => ({type: 'Feature', properties: {i}, geometry: {type: 'Point', coordinates: [x, 0]}}))}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}, {id: 'i', type: 'symbol', source: 'p', layout: {'icon-image': ['get', 'i'], 'icon-allow-overlap': true}}]};
        const view = {center: [0, 0], zoom: 2, width: 400, height: 300, attribution: false}, warn = console.warn;
        console.warn = () => {}; // (the server says that the image "own" of the style is left out where it refers to another file)
        const first = (await renderFirstView({style: styled, images, ...view})).html, element = await renderElement({style: styled, images, initialView: {center: [0, 0], zoom: 2}, attribution: false}, {width: 400, height: 300, attributes: {style: 'width:400px;height:300px'}});
        const svgDoc = (await (await import('../dist/server.js')).renderToSVG({style: styled, images, ...view})).svg;
        console.warn = warn;
        // (What runs sets window.r1 and the others; `scan` lists what of the vectors is in the document.)
        const scan = `window.scan = () => [...document.querySelectorAll('*')].flatMap(e => [
            ...['script', 'foreignObject', 'iframe', 'embed', 'object', 'a', 'set', 'animate', 'feImage', 'p', 'img'].includes(e.localName) && !e.hasAttribute('data-page') ? [e.localName] : [],
            ...e.localName === 'style' && !e.hasAttribute('data-map-jr-ssr') ? ['style'] : [],
            ...[...e.attributes].filter(a => /^on/i.test(a.name) || /href/.test(a.name) && !/^(#|https?:|data:image\\/(png|jpeg|webp))/.test(a.value)).map(a => e.localName + ' ' + a.name + '=' + a.value.slice(0, 20))]);
          window.ran = () => Object.keys(window).filter(k => /^r\\d+$/.test(k));`;
        // (The text of the images goes into a script of the page, where a "</script>" in it would end the script.)
        const js = v => JSON.stringify(v).replace(/</g, '\\u003c');
        const maps = {
            first: `<div id="c" style="position:relative;width:400px;height:300px">${first}</div><script data-page type="module">${scan}
  window.before = scan();
  const lib = await import('/dist/map-jr-gl.js'), host = lib.createMap(document.getElementById('c'), {style: ${js(styled)}, images: ${js(images)}, initialView: {center: [0, 0], zoom: 2}, attribution: false});
  host.state.subscribe(s => { if (s.loaded) window.done = true; });
  window.has = () => ['all', 'own'].map(n => host._map.hasImage(n));
  window.ready = true;
</script>`,
            element: `${element}<script data-page type="module">${scan}
  window.before = scan();
  const a = document.querySelector('map-jr');
  a.mapStyle = ${js(styled)}; a.images = ${js(images)};
  a.addEventListener('map-idle', () => { window.done = true; });
  await import('/dist/element.js');
  window.has = () => ['all', 'own'].map(n => a.map._map.hasImage(n));
  window.ready = true;
</script>`,
            compat: `<div id="c" style="width:400px;height:300px"></div><script data-page type="module">${scan}
  window.before = scan();
  const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), map = new Map({container: 'c', style: ${js(styled)}, center: [0, 0], zoom: 2, attributionControl: false});
  const images = ${js(images)};
  // (The image "cut" is not XML, and its promise rejects.)
  map.on('styleimagemissing', e => { if (images[e.id]) map.addImage(e.id, images[e.id]).catch(() => {}); });
  map.on('idle', () => { window.done = true; });
  window.has = () => ['all', 'own'].map(n => map.hasImage(n));
  window.ready = true;
</script>`,
        };
        const results = {};
        for (const [name, body] of Object.entries(maps)) {
            pages['/hostile-' + name] = body;
            const p = await open('/hostile-' + name);
            await p.waitForFunction(() => window.done, null, {timeout: 60000}).catch(() => {});
            await p.waitForTimeout(1000);
            results[name] = await p.evaluate(() => ({before: window.before, after: window.scan(), ran: window.ran(), done: !!window.done, has: window.has()}));
            await p.close();
        }
        // A document of renderToSVG (the SVG as a file): `svg:script` is a script there.
        const p = await browser.newPage();
        await p.route('**/hostile.svg', route => route.fulfill({contentType: 'image/svg+xml', body: svgDoc}));
        await p.goto(origin + '/hostile.svg');
        await p.waitForTimeout(1000);
        results.svg = await p.evaluate(`(() => { ${scan}; return {before: [], after: scan(), ran: ran(), done: true, has: [true, true]}; })()`);
        await p.close();
        check('browser: no part of an SVG image of images or of the style runs or is in the document, in the first view of renderFirstView, renderElement and renderToSVG and in the map of the main API, the element and the compat entry (#3227)',
            Object.values(results).every(r => !r.before.length && !r.after.length && !r.ran.length && r.done) && Object.values(results).every(r => r.has.every(Boolean)), JSON.stringify(results));
    }

    // With initialView.bounds, the element starts at the view of the fit, so the dot stays where the first view drew it (#1669).
    // (The box does not have the dot at its center, so a start at another view moves the dot.)
    ssrPage = await renderElement({style: origin + '/blank.json', initialView: {bounds: [-74.03, 40.69, -73.99, 40.72], fitPadding: 20}, layers: dot, data: {dot: point}, attribution: false},
        {width: 600, height: 400, attributes: {style: 'width:600px;height:400px'}});
    check('server: with initialView.bounds, renderElement writes the center and the zoom of the fit', /^<map-jr [^>]*center="-74\.0\d+,40\.70\d+" zoom="1[23]\.\d+"/.test(ssrPage), ssrPage.slice(0, ssrPage.indexOf('>')));
    const capped = await renderElement({style: origin + '/blank.json', initialView: {bounds: [-74.03, 40.69, -73.99, 40.72], fitMaxZoom: 10}}, {width: 600, height: 400});
    check('server: renderElement fits initialView.bounds up to fitMaxZoom, as the map does', capped.includes(' zoom="10"'), capped.slice(0, capped.indexOf('>')));
    page = await open('/ssr', {javaScriptEnabled: false});
    const drawn = await page.evaluate(() => { const r = document.querySelector('map-jr [data-map-jr-ssr] svg [fill="#123456"]')?.getBoundingClientRect(); return r && [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; });
    await page.close();
    page = await open('/ssr');
    await page.waitForFunction(() => window.seen.includes('load'), null, {timeout: 60000});
    const live = await page.evaluate(() => { const a = document.querySelector('map-jr'), p = a.map.project([-74.0065, 40.7085]), r = a.getBoundingClientRect(); return [Math.round(r.x + p.x), Math.round(r.y + p.y)]; });
    check('browser: with initialView.bounds, the dot is at the same place in the first view and in the map', !!drawn && Math.hypot(drawn[0] - live[0], drawn[1] - live[1]) <= 2 && !page.errors.length, JSON.stringify({drawn, live, errors: page.errors}));
    await page.close();

    // In the first view, a label from glyph files is as wide as the map draws it (`textLength`), whatever font of the system the
    // browser draws it with (#3688). (Without it, the system fonts are 3% to 14% narrower or wider than the glyph files.)
    textPage = await renderElement({style: origin + '/text.json', initialView: {center: [0, 10], zoom: 1.2}, data: {names: textData}, attribution: false}, {width: 900, height: 600, attributes: {style: 'width:900px;height:600px'}});
    page = await open('/ssrtext');
    await page.waitForFunction(() => window.measured, null, {timeout: 60000});
    const textLines = await page.evaluate(() => window.lines.map(l => ({...l, off: l.map ? +(l.first / l.map - 1).toFixed(4) : null})));
    check('browser: each label of the first view is within 1% of the width of the same label in the map, with letter spacing and text-transform (#3688)',
        textLines.length === textNames.length && textLines.every(l => l.textLength && l.map && Math.abs(l.off) <= 0.01) && !page.errors.length, JSON.stringify(textLines.map(l => [l.text, l.textLength, +l.first.toFixed(1), l.map && +l.map.toFixed(1), l.off])));
    await page.close();
    // Without glyph files, the first view draws a label of a font of the system as wide as the map does at 11 and 16 px, because both draw
    // its glyphs at 24 px and scale them (#3691). (Without it, `system-ui` on macOS was 5% to 11% wider in the first view; the fonts of
    // Linux have the same width at each size, so the check shows the fault on macOS only.)
    textPage = await renderElement({style: origin + '/system-text.json', initialView: {center: [0, 10], zoom: 1.2}, data: {names: textData}, attribution: false}, {width: 900, height: 600, attributes: {style: 'width:900px;height:600px'}});
    page = await open('/ssrtext');
    await page.waitForFunction(() => window.measured, null, {timeout: 60000});
    const systemLines = await page.evaluate(() => window.lines.map(l => ({...l, off: l.map ? +(l.first / l.map - 1).toFixed(4) : null})));
    check('browser: each label of a font of the system in the first view is within 2% of the width of the same label in the map, at 11 and 16 px (#3691)',
        systemLines.length === textNames.length && systemLines.every(l => l.map && Math.abs(l.off) <= 0.02) && !page.errors.length, JSON.stringify(systemLines.map(l => [l.text, +l.first.toFixed(1), l.map && +l.map.toFixed(1), l.off])));
    await page.close();

    // With padding, the first view draws the center in the middle of the part that the padding leaves free, as the map does,
    // so the dot at the center does not move when the map takes over (#3184). (Without it, the first view draws the dot 150 pixels further left.)
    // With `maxBounds` too, the map keeps its first camera inside the box as if it had no padding, and the first view does the same.
    // (Without that, the first view draws the dot 150 pixels further right: at 382 and not at 232.)
    const padCases = {
        pad: [{initialView: {center: [-74.0065, 40.7085], zoom: 14}, padding: {left: 300}}, 450],
        'pad-bounds': [{initialView: {center: [-74.03, 40.7085], zoom: 14}, padding: {left: 300}, maxBounds: [[-74.01, 40.69], [-73.98, 40.73]]}, 232],
    };
    for (const [name, [fields, x]] of Object.entries(padCases)) {
        pages['/' + name] = await renderElement({style: origin + '/blank.json', ...fields, layers: dot, data: {dot: point}, attribution: false},
            {width: 600, height: 400, attributes: {style: 'width:600px;height:400px'}}) + `<script type="module">
  const a = document.querySelector('map-jr');
  a.addEventListener('map-idle', () => { window.idle = true; });
  Object.assign(a, ${JSON.stringify(fields)}); a.layers = ${JSON.stringify(dot)}; a.data = {dot: ${JSON.stringify(point)}};
  await import('/dist/element.js');
  window.ready = true;
</script>`;
        page = await open('/' + name, {javaScriptEnabled: false});
        const drawn = await page.evaluate(() => { const r = document.querySelector('map-jr [data-map-jr-ssr] svg [fill="#123456"]')?.getBoundingClientRect(); return r && [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; });
        await page.close();
        // (The map also falls back from a worker without WebGL, as in WebKit on Linux: the jumps that the worker got do not move the view again, #5609.)
        for (const noWorkerWebGL of [false, true]) {
            page = await open('/' + name, {noWorkerWebGL});
            await page.waitForFunction(() => window.idle && !document.querySelector('map-jr [data-map-jr-ssr]'), null, {timeout: 60000});
            const live = await page.evaluate(() => { const a = document.querySelector('map-jr'), p = a.map.project([-74.0065, 40.7085]), r = a.getBoundingClientRect(); return [Math.round(r.x + p.x), Math.round(r.y + p.y)]; });
            check(`browser: with ${JSON.stringify(fields).slice(0, 200)}, the dot is at the same place in the first view and in the map${noWorkerWebGL ? ' that falls back to the main thread' : ''}`, !!drawn && Math.hypot(drawn[0] - live[0], drawn[1] - live[1]) <= 2 && Math.abs(live[0] - x) <= 2 && !page.errors.length, JSON.stringify({drawn, live, errors: page.errors}));
            await page.close();
        }
    }

    // With a pitch, the first view draws the view as the map does, so that nothing moves when the map takes over (#395): the pixels of a
    // square on the ground and of a dot in a screenshot of the first view (without scripts) and of the map after its first frames.
    const tiltData = {square: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-74.009, 40.707], [-74.004, 40.707], [-74.004, 40.71], [-74.009, 40.71], [-74.009, 40.707]]]}}, dot: point};
    const tiltLayers = [{id: 'square', type: 'fill', source: 'square', paint: {'fill-color': '#ff0000'}}, ...dot];
    pages['/tilt'] = await renderElement({style: origin + '/blank.json', initialView: {center: [-74.0065, 40.7085], zoom: 15, bearing: 30, pitch: 60}, layers: tiltLayers, data: tiltData, attribution: false},
        {width: 600, height: 400, attributes: {style: 'width:600px;height:400px'}}) + `<script type="module">
  const a = document.querySelector('map-jr');
  a.addEventListener('map-idle', () => { window.idle = true; });
  a.layers = ${JSON.stringify(tiltLayers)}; a.data = ${JSON.stringify(tiltData)};
  await import('/dist/element.js');
  window.ready = true;
</script>`;
    const masks = async page => {
        const px = pixels(await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 400}})).data, red = [], navy = [];
        for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] < 60) red.push(i / 4);
            if (Math.abs(px[i] - 0x12) < 20 && Math.abs(px[i + 1] - 0x34) < 20 && Math.abs(px[i + 2] - 0x56) < 20) navy.push(i / 4);
        }
        return {red, navy};
    };
    page = await open('/tilt', {javaScriptEnabled: false});
    const firstTilt = await masks(page);
    await page.close();
    page = await open('/tilt');
    await page.waitForFunction(() => window.idle && !document.querySelector('map-jr [data-map-jr-ssr]'), null, {timeout: 60000});
    const liveTilt = await masks(page);
    // The share of the pixels of either picture that both have (intersection over union). A square drawn from straight above has less than half.
    const overlap = (a, b) => { const s = new Set(a), both = b.filter(i => s.has(i)).length; return +(both / (a.length + b.length - both || 1)).toFixed(3); };
    const tiltOverlap = {square: overlap(firstTilt.red, liveTilt.red), dot: overlap(firstTilt.navy, liveTilt.navy), pixels: [firstTilt.red.length, liveTilt.red.length, firstTilt.navy.length, liveTilt.navy.length]};
    check('browser: with initialView.pitch, the first view draws the square and the dot where the map draws them', tiltOverlap.square >= 0.9 && tiltOverlap.dot >= 0.8 && liveTilt.red.length > 1000 && !page.errors.length, JSON.stringify({...tiltOverlap, errors: page.errors}));
    await page.close();

    // At pitch 60 the first view draws the dashes of a dashed line on the ground and a circle with circle-pitch-alignment "map"
    // as an ellipse on the ground, and renderToSVG draws a long line thinner farther from the camera, as the map does (#2570):
    // the share of the pixels of each that a screenshot of the render and one of the map both have. (The first view draws a
    // line with one width, the owner's decision in #3411, so `firstLong` is only reported.)
    {
        // A point `f` meters forward along the bearing of 30 degrees and `r` meters to the right of the center.
        const at = (f, r) => [-74.0065 + (f * 0.5 + r * 0.866) / 84400, 40.7085 + (f * 0.866 - r * 0.5) / 111000];
        const feature = coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}});
        const data = {long: feature([at(-400, -90), at(1500, -90)]), dashed: feature([at(-400, 90), at(1500, 90)]), ground: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at(150, 0)}}};
        const layers = [{id: 'long', type: 'line', source: 'long', paint: {'line-color': '#ff0000', 'line-width': 16}},
            {id: 'dashed', type: 'line', source: 'dashed', paint: {'line-color': '#00c800', 'line-width': 8, 'line-dasharray': [3, 2]}},
            {id: 'ground', type: 'circle', source: 'ground', paint: {'circle-radius': 40, 'circle-color': '#123456', 'circle-pitch-alignment': 'map'}}];
        pages['/tilt-shapes'] = await renderElement({style: origin + '/blank.json', initialView: {center: [-74.0065, 40.7085], zoom: 15, bearing: 30, pitch: 60}, layers, data, attribution: false},
            {width: 600, height: 400, attributes: {style: 'width:600px;height:400px'}}) + `<script type="module">
  const a = document.querySelector('map-jr');
  a.addEventListener('map-idle', () => { window.idle = true; });
  a.layers = ${JSON.stringify(layers)}; a.data = ${JSON.stringify(data)};
  await import('/dist/element.js');
  window.ready = true;
</script>`;
        const shapes = async page => {
            const px = pixels(await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 400}})).data, out = {long: [], dashed: [], ground: []};
            for (let i = 0; i < px.length; i += 4) {
                if (px[i] > 200 && px[i + 1] < 60 && px[i + 2] < 60) out.long.push(i / 4);
                if (px[i] < 60 && px[i + 1] > 150 && px[i + 2] < 60) out.dashed.push(i / 4);
                if (Math.abs(px[i] - 0x12) < 20 && Math.abs(px[i + 1] - 0x34) < 20 && Math.abs(px[i + 2] - 0x56) < 20) out.ground.push(i / 4);
            }
            return out;
        };
        page = await open('/tilt-shapes', {javaScriptEnabled: false});
        const first = await shapes(page);
        await page.close();
        const svgStyle = {version: 8, sources: {long: {type: 'geojson', data: data.long}}, layers: [layers[0]]};
        pages['/tilt-svg'] = `<div style="position:relative;width:600px;height:400px">${(await renderToSVG({style: svgStyle, center: [-74.0065, 40.7085], zoom: 15, bearing: 30, pitch: 60, width: 600, height: 400})).svg}</div>`;
        page = await open('/tilt-svg', {javaScriptEnabled: false});
        const svgLong = (await shapes(page)).long;
        await page.close();
        page = await open('/tilt-shapes');
        await page.waitForFunction(() => window.idle && !document.querySelector('map-jr [data-map-jr-ssr]'), null, {timeout: 60000});
        const live = await shapes(page), share = {};
        for (const k of ['dashed', 'ground']) share[k] = [overlap(first[k], live[k]), first[k].length, live[k].length];
        share.long = [overlap(svgLong, live.long), svgLong.length, live.long.length];
        share.firstLong = [overlap(first.long, live.long), first.long.length];
        check('browser: at pitch 60 renderToSVG draws a long line, and the first view a dashed line and a circle of circle-pitch-alignment "map", where and as the map draws them (#2570)',
            share.long[0] >= 0.85 && share.dashed[0] >= 0.6 && share.ground[0] >= 0.85 && live.long.length > 1000 && !page.errors.length, JSON.stringify({share, errors: page.errors}));
        await page.close();
        delete pages['/tilt-shapes']; delete pages['/tilt-svg'];
    }

    // A raster layer of a view with pitch covers the screen without a line of the background between its tiles and cells (#2569):
    // tiles of one green over a magenta background, at zoom 4 and 15 and bearing 0 and 30, at the largest pitch of the map.
    {
        const {rgbaPNG} = await import('./png.mjs');
        const green = rgbaPNG(256, 256, () => [0, 200, 0, 255]);
        const rasterStyle = {version: 8, sources: {r: {type: 'raster', tiles: ['https://example.test/{z}/{x}/{y}.png'], tileSize: 256}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ff00ff'}}, {id: 'r', type: 'raster', source: 'r'}]};
        const gaps = {};
        for (const [zoom, bearing] of [[4, 0], [4, 30], [15, 0], [15, 30]]) {
            pages['/raster-tilt'] = `<div style="position:relative;width:600px;height:400px">${(await renderFirstView({style: rasterStyle, center: [-74.0065, 40.7085], zoom, bearing, pitch: 60, width: 600, height: 400, attribution: false, inlineImages: true, fetch: async () => new Response(green, {headers: {'content-type': 'image/png'}})})).html}</div>`;
            page = await open('/raster-tilt', {javaScriptEnabled: false});
            const px = pixels(await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 400}})).data;
            // The pixels that are not the green of the tiles (the view at pitch 60 shows no sky, so the raster covers all of it).
            let n = 0;
            for (let i = 0; i < px.length; i += 4) if (!(px[i] < 20 && px[i + 1] > 180 && px[i + 2] < 20)) n++;
            gaps[`z${zoom}b${bearing}`] = n;
            if (page.errors.length) gaps.errors = page.errors;
            await page.close();
        }
        delete pages['/raster-tilt'];
        check('browser: the first view of a raster layer at pitch 60 shows no pixel of the background between tiles or cells (#2569)', Object.values(gaps).every(n => n === 0), JSON.stringify(gaps));
    }

    // The first view turns a sprite icon by its icon-rotate in every browser (#3251): WebKit does not apply a transform on a
    // nested <svg>, and drew the icon upright. The icon is a red bar of 8 by 32 pixels, which icon-rotate 90 lays on its side.
    {
        const {rgbaPNG} = await import('./png.mjs');
        const bar = rgbaPNG(8, 32, () => [255, 0, 0, 255]);
        const spriteFetch = async url => String(url).endsWith('.json') ? new Response(JSON.stringify({bar: {x: 0, y: 0, width: 8, height: 32, pixelRatio: 1}}))
            : String(url).endsWith('.png') ? new Response(bar, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404});
        const barStyle = {version: 8, sprite: 'https://example.test/sprite', sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'bar', 'icon-rotate': 90}}]};
        pages['/rotate'] = `<div style="position:relative;width:200px;height:200px">${(await renderFirstView({style: barStyle, center: [0, 0], zoom: 2, width: 200, height: 200, attribution: false, inlineImages: true, fetch: spriteFetch})).html}</div>`;
        page = await open('/rotate', {javaScriptEnabled: false});
        const {at} = pixels(await page.screenshot({clip: {x: 0, y: 0, width: 200, height: 200}}));
        // Red at 12 pixels right and left of the center, where the turned bar lies, and white at 12 pixels above and below it.
        const red = (x, y) => { const [r, gr, b] = at(x, y); return r > 200 && gr < 60 && b < 60; };
        const px = {right: red(112, 100), left: red(88, 100), above: red(100, 88), below: red(100, 112)};
        check('browser: the first view draws a sprite icon of icon-rotate 90 turned (#3251)', px.right && px.left && !px.above && !px.below && !page.errors.length, JSON.stringify({...px, errors: page.errors}));
        await page.close();
    }

    // The edge of a distance-field icon of icon-size 2 from the @2x sheet of highDensity is smooth at a device pixel ratio of 2 (#3252):
    // WebKit cut the field on the pixels of the image, two device pixels each, and drew the edge in steps. The icon is a black disc of
    // radius 22 pixels on white. On each row through its middle, the left edge has a gray pixel, and the place where the edge crosses
    // the middle gray is within 0.2 device pixels of the circle. (WebKit and Safari 27.2 had 14 of 61 rows without a gray pixel, and
    // places 0.38 pixels from the circle; Chromium has 0.07 with and without the change.)
    {
        const {rgbaPNG} = await import('./png.mjs');
        const disc = rgbaPNG(64, 64, (x, y) => [255, 255, 255, Math.round(255 * Math.min(1, Math.max(0, 0.75 + (22 - Math.hypot(x + 0.5 - 32, y + 0.5 - 32)) / 8)))]);
        const sdfFetch = async url => String(url).endsWith('.json') ? new Response(JSON.stringify({disc: {x: 0, y: 0, width: 64, height: 64, pixelRatio: 2, sdf: true}}))
            : String(url).endsWith('.png') ? new Response(disc, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404});
        const discStyle = {version: 8, sprite: 'https://example.test/sprite', sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'disc', 'icon-size': 2}, paint: {'icon-color': '#000000'}}]};
        pages['/sdf-edge'] = `<div style="position:relative;width:200px;height:200px">${(await renderFirstView({style: discStyle, center: [0, 0], zoom: 2, width: 200, height: 200, attribution: false, inlineImages: true, highDensity: true, fetch: sdfFetch})).html}</div>`;
        page = await open('/sdf-edge', {javaScriptEnabled: false, deviceScaleFactor: 2});
        const {at} = pixels(await page.screenshot({clip: {x: 0, y: 0, width: 200, height: 200}}));
        // (The center and the radius of the disc in device pixels, from its area of dark.)
        let area = 0, sx = 0, sy = 0;
        for (let y = 100; y < 300; y++) for (let x = 100; x < 300; x++) { const a = 1 - at(x, y)[0] / 255; area += a; sx += a * (x + 0.5); sy += a * (y + 0.5); }
        const cx = sx / area, cy = sy / area, r = Math.sqrt(area / Math.PI);
        let rows = 0, hard = 0, worst = 0;
        for (let y = Math.ceil(cy - 0.7 * r); y <= cy + 0.7 * r; y++, rows++) {
            let x = Math.floor(cx - r - 3);
            while (x < cx && at(x, y)[0] > 128) x++;
            const a = at(x - 1, y)[0], b = at(x, y)[0];
            worst = Math.max(worst, Math.abs(x - 0.5 + (a - 128) / (a - b) - (cx - Math.sqrt(r * r - (y + 0.5 - cy) ** 2))));
            if (![x - 2, x - 1, x, x + 1].some(q => at(q, y)[0] >= 20 && at(q, y)[0] <= 235)) hard++;
        }
        check('browser: the edge of a distance-field icon of icon-size 2 is smooth at a device pixel ratio of 2, with no steps of two pixels (#3252)',
            Math.abs(r - 44) < 1 && rows > 50 && hard === 0 && worst < 0.2 && !page.errors.length, JSON.stringify({r: +r.toFixed(2), rows, hard, worst: +worst.toFixed(2), errors: page.errors}));
        await page.close();
        delete pages['/sdf-edge'];
    }

    // The first view of colorScheme 'auto' is one SVG with both schemes: a page with a dark color scheme shows the dark one
    // with no script, and a page with a light one the light one (#1425). The pair of styles has a layer for each scheme.
    {
        const land = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-5, -5], [5, -5], [5, 5], [-5, 5], [-5, -5]]]}};
        const byScheme = (dark, light) => ['case', ['==', ['global-state', 'color-scheme'], 'dark'], dark, light];
        const stateStyle = {version: 8, sources: {g: {type: 'geojson', data: land}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': byScheme('#101010', '#f0f0f0')}}, {id: 'land', type: 'fill', source: 'g', paint: {'fill-color': byScheme('#003300', '#00cc00')}}]};
        const one = (bg, fill, extra) => ({version: 8, sources: {g: {type: 'geojson', data: land}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': bg}}, {id: extra, type: 'fill', source: 'g', paint: {'fill-color': fill}}]});
        const views = [];
        for (const style of [stateStyle, {light: one('#f0f0f0', '#00cc00', 'day'), dark: one('#101010', '#003300', 'night')}])
            for (const options of [{}, {nonce: 'n1'}, {darkModeSelector: '.night'}]) views.push((await renderFirstView({style, colorScheme: 'auto', center: [0, 0], zoom: 2, width: 200, height: 200, attribution: false, ...options})).html);
        const seen = {};
        for (const scheme of ['light', 'dark']) {
            const p = await browser.newPage({viewport: {width: 700, height: 500}, colorScheme: scheme, javaScriptEnabled: false});
            // (The page of the third and the sixth view is dark by its class, whatever the scheme of the browser is.)
            await p.setContent(`<body style="margin:0">${views.map((v, i) => `<div ${i % 3 === 2 ? 'class="night" ' : ''}style="position:absolute;left:${i * 100}px;top:0;width:100px;height:100px">${v}</div>`).join('')}</body>`);
            const {at} = pixels(await p.screenshot());
            // The center of each view is land, and its corner is background.
            const svgs = await p.evaluate(() => [...document.body.children].map(el => el.querySelectorAll('svg').length));
            seen[scheme] = svgs.map((n, i) => hex(at(i * 100 + 50, 50)) + ' ' + hex(at(i * 100 + 3, 3)) + ' ' + n);
            await p.close();
        }
        const light = '00cc00 f0f0f0 1', dark = '003300 101010 1';
        check('browser: the first view of colorScheme "auto" is one SVG that shows the dark scheme on a dark page and the light scheme on a light page, for a style that reads the global state and for a pair of styles, also with a nonce; with darkModeSelector the class of the page decides',
            JSON.stringify(seen.light) === JSON.stringify([light, light, dark, light, light, dark]) && JSON.stringify(seen.dark) === JSON.stringify([dark, dark, dark, dark, dark, dark]), JSON.stringify(seen));
    }

    // With darkModeSelector, the controls and the attribution of the first view follow the selector as the picture does, with
    // and without controls and with a nonce, and two first views with other selectors, or without one, on one page do not take each other's rules (#3205).
    {
        const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': ['case', ['==', ['global-state', 'color-scheme'], 'dark'], '#101010', '#f0f0f0']}}]};
        const view = async options => (await renderFirstView({style, colorScheme: 'auto', center: [0, 0], zoom: 2, width: 300, height: 120, attribution: 'Credits', ...options})).html;
        const controls = [navigation(), colorScheme()];
        const withControls = await view({controls, darkModeSelector: '.dark'}), plain = await view({darkModeSelector: '.dark'}), nonce = await view({darkModeSelector: '.dark', nonce: 'n1'});
        const media = await view({controls}), other = await view({controls, darkModeSelector: '.b'});
        // (A list whose second selector starts with `[`: the nested rule of the glass look takes its `&` before the attribute of the layer.)
        const list = await view({controls, darkModeSelector: '.x, [class="dark"]'});
        // (Each entry is the class of the wrapper and the first view in it.)
        const boxes = [['dark', withControls], ['', withControls], ['dark', plain], ['', plain], ['dark', nonce], ['', nonce], ['', media], ['dark', other], ['b', other], ['dark', list], ['', list]];
        const seen = {};
        for (const scheme of ['light', 'dark']) {
            const p = await browser.newPage({viewport: {width: 400, height: 1300}, colorScheme: scheme, javaScriptEnabled: false});
            await p.setContent(`<body style="margin:0">${boxes.map(([c, v]) => `<div class="${c}"><div style="position:relative;width:300px;height:120px;margin-bottom:10px">${v}</div></div>`).join('')}</body>`);
            // `d` or `l` for the background of the group of buttons, of the attribution, and for the icon of the color scheme control that shows.
            seen[scheme] = await p.evaluate(() => [...document.body.children].map(el => {
                const tone = node => node ? (getComputedStyle(node).backgroundColor.startsWith('rgba(30') ? 'd' : 'l') : '-';
                const moon = el.querySelector('.map-jr-ssr-moon');
                return tone(el.querySelector('.map-jr-ctrl-group')) + tone(el.querySelector('.map-jr-ctrl-attrib') ?? el.querySelector('div[data-map-jr-ssr]:last-child'))
                    + (moon ? getComputedStyle(moon).display !== 'none' && getComputedStyle(el.querySelector('.map-jr-ssr-sun')).display === 'none' ? 'd' : 'l' : '-');
            }));
            await p.close();
        }
        const want = mediaTone => ['ddd', 'lll', '-d-', '-l-', '-d-', '-l-', mediaTone, 'lll', 'ddd', 'ddd', 'lll'];
        check('browser: with darkModeSelector, the controls and the attribution of the first view are dark inside an element that matches it and light outside it, whatever the scheme of the browser is, with and without controls, and next to a first view with another selector or none',
            JSON.stringify(seen.light) === JSON.stringify(want('lll')) && JSON.stringify(seen.dark) === JSON.stringify(want('ddd')), JSON.stringify(seen));
    }

    // The style sheet of the live map loads while the first view still shows, and it comes after the sheet of the first view: the
    // dark controls of a first view of colorScheme 'auto' stay dark, by darkModeSelector and by the media query, and a rule of the
    // page with one class still wins over both sheets (#3707).
    {
        const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#101010'}}]};
        const view = async options => (await renderFirstView({style, colorScheme: 'auto', center: [0, 0], zoom: 2, width: 300, height: 120, attribution: false, controls: [navigation()], ...options})).html;
        const boxes = [['dark', await view({darkModeSelector: '.dark'})], ['', await view({})]];
        const seen = {};
        for (const own of [false, true]) {
            const p = await open('/script', {colorScheme: 'dark'});
            // The icon of zoom in, and the line between the two buttons. (Each read waits for the value: the map adds its sheets when it starts.)
            seen[own ? 'page' : 'map'] = await p.evaluate(async ({boxes, own}) => {
                document.body.innerHTML = (own ? '<style>.map-jr-ctrl{color:rgb(255,0,0)}</style>' : '') + boxes.map(([c, v]) => `<div class="${c}"><div style="position:relative;width:300px;height:120px">${v}</div></div>`).join('');
                const read = () => [...document.body.querySelectorAll(':scope > div')].map(el => getComputedStyle(el.querySelector('.map-jr-ctrl-zoom-in svg')).color + ' ' + getComputedStyle(el.querySelector('.map-jr-ctrl-zoom-out')).borderTopColor);
                const before = read();
                const map = Object.assign(document.createElement('map-jr'), {style: 'display:block;width:100px;height:100px'});
                map.setAttribute('map-style', '/style.json');
                document.body.append(map);
                // (The two sheets of the map: the controls, and the glass look.)
                const sheets = () => document.adoptedStyleSheets.filter(s => [...s.cssRules].some(r => r.cssText.includes('map-jr-ctrl'))).length;
                for (let i = 0; i < 100 && sheets() < 2; i++) await new Promise(r => setTimeout(r, 50));
                return {before, after: read(), sheets: sheets()};
            }, {boxes, own});
            await p.close();
        }
        const dark = 'rgb(230, 230, 230) rgba(255, 255, 255, 0.15)', red = 'rgb(255, 0, 0) rgba(255, 255, 255, 0.15)';
        check('browser: the controls of a first view of colorScheme "auto" stay dark when the style sheet of the map loads, with darkModeSelector and with the media query, and a rule of the page with one class still wins',
            seen.map.sheets === 2 && [...seen.map.before, ...seen.map.after].every(c => c === dark) && [...seen.page.before, ...seen.page.after].every(c => c === red), JSON.stringify(seen));
    }

    // The take-over from the first view of renderElement on a page that is dark by the class of its root, in a light browser
    // (#3232): darkModeSelector of the description reaches the first view and the attribute of the element, and the first view
    // and each frame of the map show the dark scheme, so the scheme does not change when the map takes over.
    {
        darkPage = await renderElement({style: origin + '/scheme.json', initialView: {center: [0, 0], zoom: 2}, colorScheme: 'auto', darkModeSelector: '.dark', attribution: false},
            {width: 300, height: 200, attributes: {style: 'width:300px;height:200px'}});
        const written = darkPage.slice(0, darkPage.indexOf('>'));
        let p = await open('/ssrdark', {colorScheme: 'light', javaScriptEnabled: false});
        const first = hex(pixels(await p.screenshot({clip: {x: 150, y: 100, width: 1, height: 1}})).at(0, 0));
        await p.close();
        p = await open('/ssrdark', {colorScheme: 'light'});
        await p.waitForFunction(() => document.querySelector('map-jr').map?.state.get().idle && !document.querySelector('[data-map-jr-ssr]') && window.frames.some(f => f !== 'empty'), null, {timeout: 60000}).catch(() => {});
        const live = await p.evaluate(() => { const a = document.querySelector('map-jr'); return {frames: [...new Set(window.frames)], scheme: a.map?.state.get().colorScheme, dark: a.classList.contains('map-jr-dark')}; });
        const errors = p.errors;
        await p.close();
        const drawn = live.frames.filter(f => f !== 'empty');
        check('browser: on a page that is dark by a class, in a light browser, the first view of renderElement with darkModeSelector is dark and every frame of the map after the take-over is dark, so the scheme does not change',
            written.includes(' dark-mode-selector=".dark"') && first === '101010' && drawn.length > 0 && drawn.every(f => f === '101010') && live.scheme === 'dark' && live.dark && !errors.length, JSON.stringify({written: written.slice(-120), first, live, errors}));
    }

    // A later first view with controls repeats the style sheet of the controls, and its light rules must not win over the dark rules of an
    // earlier one: each first view keeps its own scheme, in the order dark then light and selector then another selector (#3231).
    {
        const style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f0f0f0'}}]};
        const view = async options => (await renderFirstView({style, center: [0, 0], zoom: 2, width: 300, height: 120, attribution: false, controls: [navigation()], ...options})).html;
        const dark = await view({colorScheme: 'dark'}), light = await view({colorScheme: 'light'}), auto = await view({colorScheme: 'auto'});
        const a = await view({colorScheme: 'auto', darkModeSelector: '.a'}), b = await view({colorScheme: 'auto', darkModeSelector: '.b'});
        // (Each entry is the class of the wrapper, the first view in it and the scheme that it must show.)
        const boxes = [['', dark, 'd'], ['', light, 'l'], ['', light, 'l'], ['', dark, 'd'], ['', auto, 'AUTO'], ['', light, 'l'], ['a', a, 'd'], ['a', b, 'l'], ['b', a, 'l'], ['b', b, 'd'], ['', a, 'l'], ['', b, 'l']];
        const seen = {};
        for (const scheme of ['light', 'dark']) {
            const p = await browser.newPage({viewport: {width: 400, height: 1700}, colorScheme: scheme, javaScriptEnabled: false});
            // (The page has an unlayered reset, as Tailwind preflight and normalize.css have: it must not change which scheme a control shows.)
            await p.setContent(`<style>button{background-color:transparent;background-image:none}*,::before,::after{border:0 solid}</style><body style="margin:0">${boxes.map(([c, v]) => `<div class="${c}"><div style="position:relative;width:300px;height:120px;margin-bottom:10px">${v}</div></div>`).join('')}</body>`);
            // `d` for light text on a dark group of buttons, `l` for dark text on a light one, `x` for a mix.
            seen[scheme] = await p.evaluate(() => [...document.body.children].map(el => {
                const lum = css => { const m = css.match(/[\d.]+/g).map(Number); return (m[0] + m[1] + m[2]) / 3; };
                const text = lum(getComputedStyle(el.querySelector('.map-jr-ctrl')).color) > 128, back = lum(getComputedStyle(el.querySelector('.map-jr-ctrl-group')).backgroundColor) < 128;
                return text === back ? (text ? 'd' : 'l') : 'x';
            }));
            await p.close();
        }
        const want = browserTone => boxes.map(([, , w]) => w === 'AUTO' ? browserTone : w);
        check('browser: a first view with controls keeps its own scheme after an earlier first view with another scheme or another darkModeSelector on the page (dark then light, selector then selector)',
            JSON.stringify(seen.light) === JSON.stringify(want('l')) && JSON.stringify(seen.dark) === JSON.stringify(want('d')), JSON.stringify(seen));
    }

    // The first view of 200 by 200 in elements of another shape and size: drawn at 1:1 and centered, cropped by a smaller
    // element, and scaled up as little as covers a larger one, with no band of the page and no overflow (#1427).
    // With `bounds` the map fits them to the element, so the first view is scaled as the fit is: the bounds of 40 by 20 degrees
    // fill the width of the render, half of it in an element of 100 x 100 and twice of it in one of 400 x 200.
    const shapeStyle = {version: 8, sources: {c: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#00aa00'}}, {id: 'c', type: 'circle', source: 'c', paint: {'circle-radius': 20, 'circle-color': '#0000ff'}}]};
    const shapeView = (await renderFirstView({style: shapeStyle, center: [0, 0], zoom: 2, width: 200, height: 200, attribution: false})).html;
    const fitView = (await renderFirstView({style: shapeStyle, bounds: [[-20, -10], [20, 10]], width: 200, height: 200, attribution: false})).html;
    const boxes = [{w: 400, h: 200, scale: 2}, {w: 200, h: 400, scale: 2}, {w: 120, h: 160, scale: 1}, {w: 100, h: 100, scale: 0.5, fit: true}, {w: 400, h: 200, scale: 2, fit: true}];
    page = await browser.newPage({viewport: {width: 600, height: 1300}});
    await page.setContent(`<body style="margin:0;background:#ff00ff">${boxes.map(b => `<div style="position:relative;width:${b.w}px;height:${b.h}px;margin-bottom:20px">${b.fit ? fitView : shapeView}</div>`).join('')}</body>`);
    const shot = (await page.screenshot()).toString('base64');
    const shape = await page.evaluate(async ({shot, boxes}) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + shot;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width; c.height = img.height;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        const px = g.getImageData(0, 0, c.width, c.height).data, at = (x, y) => px.slice((y * c.width + x) * 4, (y * c.width + x) * 4 + 3);
        const page_ = ([r, gr, b]) => r > 200 && gr < 60 && b > 200, blue = ([r, gr, b]) => r < 60 && gr < 60 && b > 200;
        return [...document.body.children].map((el, i) => {
            const r = el.getBoundingClientRect(), m = el.querySelector('svg').getScreenCTM();
            let band = 0, n = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (let y = Math.ceil(r.top); y < r.bottom; y++) for (let x = Math.ceil(r.left); x < r.right; x++) {
                const p = at(x, y);
                if (page_(p)) band++;
                if (blue(p)) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            }
            return {box: `${boxes[i].w}x${boxes[i].h}${boxes[i].fit ? ' bounds' : ''}`, scale: +m.a.toFixed(3), offset: [Math.round(m.e + 100 * m.a - (r.left + r.width / 2)), Math.round(m.f + 100 * m.d - (r.top + r.height / 2))], band,
                dot: n ? {size: x1 - x0 + 1, offset: [Math.round((x0 + x1 + 1) / 2 - (r.left + r.width / 2)), Math.round((y0 + y1 + 1) / 2 - (r.top + r.height / 2))]} : null,
                outside: page_(at(Math.round(r.right) + 5, Math.round(r.top + r.height / 2)))};
        }).concat([{scrollWidth: document.documentElement.scrollWidth, innerWidth}]);
    }, {shot, boxes});
    const pageSize = shape.pop();
    check('browser: the first view of 200 x 200 in elements of 400 x 200, 200 x 400 and 120 x 160 is centered, at 1:1 or scaled up as little as covers the element, and with bounds scaled as the fit to the element, with no band of the page', shape.every((s, i) => s.scale === boxes[i].scale && s.offset.every(d => Math.abs(d) <= 1) && s.band === 0
        && s.dot && Math.abs(s.dot.size - 40 * boxes[i].scale) <= 3 && s.dot.offset.every(d => Math.abs(d) <= 2) && s.outside) && pageSize.scrollWidth === pageSize.innerWidth, JSON.stringify(shape) + ' ' + JSON.stringify(pageSize));
    await page.close();

    // 3. Attributes, properties set before the element was defined, events.
    page = await open('/attributes');
    await page.waitForFunction(() => window.seen.some(e => e.name === 'map-idle'), null, {timeout: 60000});
    const first = await page.evaluate(() => {
        const a = document.getElementById('a'), d = a.map.description;
        return {style: d.style, initialView: d.initialView, interactiveLayers: d.interactiveLayers, hoverState: d.hoverState, cursor: d.cursor, minZoom: d.minZoom, layers: d.layers?.length, data: !!d.data?.dot,
            own: Object.hasOwn(a, 'layers'), zoom: +a.state.get().view.zoom.toFixed(2), names: window.seen.map(e => e.name), ready: window.seen[0].detail === a.map, startedFirst: window.startedFirst, load: window.seen.find(e => e.name === 'map-load').detail === a.map, idle: window.seen.find(e => e.name === 'map-idle').detail};
    });
    check('browser: the attributes become the description', first.style === '/style.json' && JSON.stringify(first.initialView) === '{"center":[-74.0065,40.7085],"zoom":14}' && first.interactiveLayers.join() === 'dot,water' && first.hoverState === true && first.cursor === 'crosshair' && first.zoom === 14, JSON.stringify(first));
    check('browser: properties set before the element was defined are taken over, and a property wins over its attribute', first.layers === 1 && first.data && !first.own && first.minZoom === 3, JSON.stringify(first));
    check('browser: map-ready and map-load have the map as detail, map-idle has null, and the style loads once', first.startedFirst && first.ready && first.load && first.idle === null && first.names[0] === 'map-ready' && first.names.indexOf('map-load') < first.names.indexOf('map-idle') && first.names.filter(n => n === 'map-styleload').length === 1, JSON.stringify(first.names.slice(0, 6)));

    // One update for the changes of one task.
    const batch = await page.evaluate(async () => {
        const a = document.getElementById('a'), map = a.map, update = map.update;
        let calls = 0;
        map.update = spec => { calls++; return update(spec); };
        a.cursor = 'wait'; a.maxZoom = 18; a.globalState = {season: 'winter'}; a.setAttribute('color-scheme', 'dark');
        const sync = calls;
        await Promise.resolve(); await Promise.resolve();
        map.update = update;
        return {sync, calls, d: {cursor: map.description.cursor, maxZoom: map.description.maxZoom, season: map.description.globalState?.season, colorScheme: map.description.colorScheme}, dark: a.classList.contains('map-jr-dark')};
    });
    check('browser: four changes in one task give one update, one microtask later', batch.sync === 0 && batch.calls === 1 && batch.d.cursor === 'wait' && batch.d.maxZoom === 18 && batch.d.season === 'winter' && batch.d.colorScheme === 'dark' && batch.dark, JSON.stringify(batch));

    // The attribute `pixel-ratio` sets the pixels of the canvas, and without it the map follows the screen again (#5511).
    const ratios = await page.evaluate(async () => {
        const a = document.getElementById('a'), k = async () => { await Promise.resolve(); await Promise.resolve(); return (await createImageBitmap(await a.map.toBlob())).width / a.clientWidth; };
        a.setAttribute('pixel-ratio', '2.5'); const set = await k();
        a.removeAttribute('pixel-ratio'); return {set, off: await k(), screen: devicePixelRatio};
    });
    check('browser: the attribute pixel-ratio sets the pixels of the map for each CSS pixel (#5511)', Math.abs(ratios.set - 2.5) < 0.01 && Math.abs(ratios.off - ratios.screen) < 0.01, JSON.stringify(ratios));

    // The event map-hover has {point, lngLat, features} when the pointer moves onto the point of the layer `dot` (#215).
    await page.evaluate(() => { window.seen.length = 0; });
    await page.mouse.move(300, 200);
    await page.waitForFunction(() => window.seen.some(e => e.name === 'map-hover' && e.detail?.features?.length), null, {timeout: 10000}).catch(() => {});
    const hover = await page.evaluate(() => window.seen.find(e => e.name === 'map-hover' && e.detail?.features?.length));
    check('browser: map-hover has {point, lngLat, features}, with the position of the pointer', hover?.target === 'a' && !Array.isArray(hover.detail) && Math.abs(hover.detail.point.x - 300) < 1 && Math.abs(hover.detail.point.y - 200) < 1 && Math.abs(hover.detail.lngLat[0] + 74.0065) < 0.001 && hover.detail.features[0].layer?.id === 'dot', JSON.stringify(hover));
    // map-hover comes at each move within the point, with the new position, and once with no features when the pointer leaves the map (#5006).
    await page.evaluate(() => { window.seen.length = 0; });
    for (const x of [308, 316]) { await page.mouse.move(x, 200); await page.waitForTimeout(400); }
    await page.mouse.move(800, 600);
    await page.waitForFunction(() => window.seen.filter(e => e.name === 'map-hover').at(-1)?.detail.features.length === 0, null, {timeout: 5000}).catch(() => {});
    await page.waitForTimeout(400);
    const follow = await page.evaluate(() => window.seen.filter(e => e.name === 'map-hover').map(e => ({x: Math.round(e.detail.point.x), n: e.detail.features.length})));
    check('browser: map-hover comes at each move within one feature with the new point, and once with no features when the pointer leaves the map (#5006)',
        follow.length === 3 && follow[0].x === 308 && follow[1].x === 316 && follow[0].n > 0 && follow[1].n > 0 && follow[2].n === 0, JSON.stringify(follow));
    // Each map-hover has the features that the map finds at its own position (#5006): a move off the point waits for the
    // query of the new position, and does not send the features of the old one.
    await page.evaluate(() => { window.seen.length = 0; });
    for (const x of [300, 345]) { await page.mouse.move(x, 200); await page.waitForTimeout(400); }
    const paired = await page.evaluate(async () => {
        const a = document.getElementById('a'), names = list => list.map(f => f.layer?.id).join();
        return Promise.all(window.seen.filter(e => e.name === 'map-hover').map(async e => ({x: Math.round(e.detail.point.x), sent: names(e.detail.features), there: names(await a.map.queryFeatures(e.detail.point, {layers: ['dot', 'water']}))})));
    });
    check('browser: each map-hover pairs its features with the position where the map finds them, also when the pointer leaves the point (#5006)',
        paired.length >= 2 && paired[0].sent.startsWith('dot') && paired.every(p => p.sent === p.there) && paired.at(-1).x === 345, JSON.stringify(paired));

    // A click on the point of the layer `dot`, which is in `interactive-layers`.
    await page.evaluate(() => { window.seen.length = 0; });
    await page.mouse.click(300, 200);
    await page.waitForFunction(() => window.seen.some(e => e.name === 'map-click'), null, {timeout: 10000}).catch(() => {});
    const click = await page.evaluate(() => window.seen.find(e => e.name === 'map-click'));
    check('browser: map-click bubbles to a listener on the document, added after the map started, with {point, lngLat, features}', click?.target === 'a' && Math.abs(click.detail.point.x - 300) < 1 && Math.abs(click.detail.lngLat[0] + 74.0065) < 0.001 && click.detail.features?.[0]?.layer?.id === 'dot', JSON.stringify(click && {point: click.detail.point, lngLat: click.detail.lngLat, layer: click.detail.features?.[0]?.layer?.id}));

    // A change of the attribute `zoom` moves the map; map-viewchange and map-moveend come with it.
    await page.evaluate(() => { window.seen.length = 0; document.getElementById('a').setAttribute('zoom', '12'); });
    await page.waitForFunction(() => window.seen.some(e => e.name === 'map-moveend'), null, {timeout: 20000}).catch(() => {});
    const moved = await page.evaluate(() => { const a = document.getElementById('a'), v = window.seen.filter(e => e.name === 'map-viewchange').at(-1); return {zoom: +a.state.get().view.zoom.toFixed(2), center: a.state.get().view.center.map(n => +n.toFixed(4)), view: v?.detail.zoom, moveend: window.seen.find(e => e.name === 'map-moveend')?.detail?.type}; });
    check('browser: a change of the attribute zoom moves the map, and keeps the center', moved.zoom === 12 && moved.center.join() === '-74.0065,40.7085', JSON.stringify(moved));
    check('browser: map-viewchange has the view and map-moveend the event of the map as detail', Math.abs(moved.view - 12) < 0.01 && moved.moveend === 'moveend', JSON.stringify(moved));

    // Moved in the page: the same map. Removed: the map goes.
    const removal = await page.evaluate(async () => {
        const a = document.getElementById('a'), map = a.map, box = document.createElement('div');
        document.body.append(box);
        box.append(a); // (removed and put back in one task)
        await Promise.resolve(); await Promise.resolve();
        const kept = a.map === map && !!a.querySelector(':scope > canvas');
        let removed = false;
        a.addEventListener('map-remove', () => { removed = true; });
        a.remove();
        const sync = a.map === map;
        await Promise.resolve(); await Promise.resolve();
        return {kept, sync, gone: a.map === null && a.state === null && !a.querySelector(':scope > canvas'), removed};
    });
    check('browser: an element that is moved keeps its map, and one that is removed destroys it one microtask later, with map-remove', removal.kept && removal.sync && removal.gone && removal.removed, JSON.stringify(removal));
    check('browser: no page errors on the page with attributes', !page.errors.length, page.errors.slice(0, 2).join(' | '));
    await page.close();

    // 4. Two elements on one page.
    // 1b. `start-on-visible`: no map while the element is below the viewport, a map when the page scrolls to it, and none for an element that is removed first.
    page = await open('/lazy');
    await page.waitForTimeout(1500);
    const waiting = await page.evaluate(() => ({map: !!document.getElementById('a').map, canvas: !!document.querySelector('canvas'), ready: window.readyEvents, property: document.getElementById('a').startOnVisible}));
    await page.evaluate(() => document.getElementById('a').scrollIntoView());
    await page.waitForFunction(() => window.readyEvents === 1 && document.getElementById('a').map, null, {timeout: 15000});
    const started = await page.evaluate(() => !!document.querySelector('map-jr canvas'));
    check('browser: an element with start-on-visible makes its map when it is in the viewport and not before, and the property startOnVisible reads the attribute (#4743)',
        !waiting.map && !waiting.canvas && waiting.ready === 0 && waiting.property === true && started, JSON.stringify({waiting, started}));
    await page.close();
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
    page = await open('/lazy');
    await page.evaluate(trailCode);
    const trails = await page.evaluate(async () => {
        const t = window.trailOf, el = document.getElementById('a');
        for (const name of ['map-style', 'center', 'zoom']) el.removeAttribute(name);
        Object.assign(el, {mapStyle: t.mapStyle, ...t.spec, data: t.first});
        await t.wait(200);
        el.data = t.next;
        await t.wait(200);
        const waits = !el.map;
        el.scrollIntoView();
        await t.until(() => el.map?.state.get().idle);
        return {waits, red: await t.red(el.map)};
    });
    check('browser: a trail that is sent before an element with start-on-visible starts is drawn (#5349)', trails.waits && trails.red > 1000, JSON.stringify(trails));
    await page.close();
    page = await open('/two');
    await page.waitForFunction(() => window.seen.filter(e => e.name === 'map-load').length === 2, null, {timeout: 60000});
    const firstViews = await page.evaluate(() => window.seen.filter(e => e.name === 'map-viewchange').map(e => e.on).join());
    check('browser: each element reports its first view once with map-viewchange, before any move (#1135)', firstViews === 'a,b' || firstViews === 'b,a', firstViews);
    const two = await page.evaluate(async () => {
        const a = document.getElementById('a'), b = document.getElementById('b');
        window.seen.length = 0;
        a.setAttribute('zoom', '13');
        b.cursor = 'wait';
        await new Promise(r => setTimeout(r, 1500));
        return {different: a.map !== b.map, za: +a.state.get().view.zoom.toFixed(2), zb: +b.state.get().view.zoom.toFixed(2), cb: b.map.description.cursor, ca: a.map.description.cursor, views: [...new Set(window.seen.filter(e => e.name === 'map-viewchange').map(e => e.on + e.target))]};
    });
    check('browser: two elements on one page have two maps, and a change of one does not reach the other', two.different && two.za === 13 && two.zb === 10 && two.cb === 'wait' && two.ca === undefined && two.views.join() === 'aa', JSON.stringify(two));
    check('browser: no page errors with two elements', !page.errors.length, page.errors.slice(0, 2).join(' | '));
    await page.close();

    // 5. An element made by script; a listener added after the map is made.
    page = await open('/script');
    const scripted = await page.evaluate(async () => {
        const a = document.createElement('map-jr');
        a.style.cssText = 'width:400px;height:300px';
        a.mapStyle = '/style.json';
        a.initialView = {center: [-74.0065, 40.7085], zoom: 13};
        document.getElementById('box').append(a);
        a.layers = [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 5}}];
        a.data = {dot: {type: 'FeatureCollection', features: []}};
        const ready = await new Promise(r => a.addEventListener('map-ready', e => r(e.detail), {once: true}));
        const display = getComputedStyle(a).display, layers = ready.description.layers?.length;
        await new Promise(r => a.addEventListener('map-load', r, {once: true}));
        let moves = 0;
        a.addEventListener('map-moveend', () => moves++);
        a.map.moveTo({zoom: 12, duration: 0});
        await new Promise(r => setTimeout(r, 500));
        return {display, layers, moves, isElement: a instanceof window.Element_, defined: customElements.get('map-jr') === window.Element_};
    });
    check('browser: an element made by script is a block, gets its properties of the same task in its first description, and passes on an event whose listener came later', scripted.display === 'block' && scripted.layers === 1 && scripted.moves === 1 && scripted.isElement && scripted.defined, JSON.stringify(scripted));
    // A second import of the entry, and a second name with the exported class.
    const again = await page.evaluate(async () => {
        await import('/dist/element.js?again');
        customElements.define('city-map', class extends window.Element_ {});
        return customElements.get('map-jr') === window.Element_ && !!customElements.get('city-map');
    });
    check('browser: a second import of the entry does not define map-jr again, and the class defines another name', again && !page.errors.length, page.errors.slice(0, 2).join(' | '));
    // Errors: two GeoJSON sources whose URLs answer 404, for each way of listening to map-error.
    const errors = await page.evaluate(async () => {
        const logged = [], error = console.error;
        console.error = (...args) => { if (/^(Error: )?\[map-jr-gl\]/.test(String(args[0]))) logged.push(String(args[0])); return error(...args); };
        const run = async listen => {
            const a = document.createElement('map-jr');
            a.style.cssText = 'width:200px;height:150px';
            a.mapStyle = '/style.json';
            document.getElementById('box').append(a);
            await new Promise(r => a.addEventListener('map-load', r, {once: true}));
            let events = 0; const ids = [];
            const listener = e => { events++; ids.push(e.detail?.sourceId); if (listen === 'prevent') e.preventDefault(); };
            if (listen === 'once') a.addEventListener('map-error', listener, {once: true});
            if (listen === 'removed' || listen === 'prevent') a.addEventListener('map-error', listener);
            if (listen === 'removed') a.removeEventListener('map-error', listener);
            const before = logged.length, n = Math.random();
            a.sources = {m1: {type: 'geojson', data: '/missing-1.json?' + n}};
            await new Promise(r => setTimeout(r, 1500));
            a.sources = {m1: a.sources.m1, m2: {type: 'geojson', data: '/missing-2.json?' + n}};
            await new Promise(r => setTimeout(r, 1500));
            a.remove();
            return {events, ids, console: logged.length - before};
        };
        const out = {};
        for (const listen of ['none', 'once', 'removed', 'prevent']) out[listen] = await run(listen);
        console.error = error;
        return out;
    });
    check('browser: an error goes to the console unless a listener of map-error calls preventDefault(), also after a {once} listener has fired or a listener was removed',
        errors.none.events === 0 && errors.none.console === 2 && errors.once.events === 1 && errors.once.console === 2 && errors.removed.events === 0 && errors.removed.console === 2 && errors.prevent.events === 2 && errors.prevent.console === 0, JSON.stringify(errors));
    check('browser: the Error in the detail of map-error has the sourceId of the source that failed', errors.prevent.ids.join() === 'm1,m2', JSON.stringify(errors.prevent.ids));
    await page.close();

    // 6. The boolean attributes of #1258.
    const written = (await renderElement({style: 'http://127.0.0.1:1/s.json', interactive: false, antialias: true, attribution: {compact: true}}, {timeout: 1}).catch(() => '')).match(/^<map-jr[^>]*/)?.[0] ?? '';
    check('server: renderElement writes no-interactive, antialias and attribution-compact', written.includes(' no-interactive') && written.includes(' antialias') && written.includes(' attribution-compact') && !written.includes('no-attribution'), written);
    page = await open('/booleans');
    await page.waitForFunction(() => ['a', 'b'].every(id => document.getElementById(id).map?.state.get().loaded), null, {timeout: 60000});
    const fields = await page.evaluate(() => ['a', 'b'].map(id => { const d = document.getElementById(id).map.description; return {interactive: d.interactive, antialias: d.antialias, attribution: d.attribution}; }));
    check('browser: no-interactive, antialias, no-attribution and attribution-compact set their fields', JSON.stringify(fields) === JSON.stringify([{interactive: false, antialias: true, attribution: false}, {attribution: {compact: true}}]), JSON.stringify(fields));
    const centerOf = () => page.evaluate(() => JSON.stringify(document.getElementById('a').map.state.get().view.center));
    const c0 = await centerOf();
    await page.mouse.move(200, 150); await page.mouse.down(); await page.mouse.move(300, 220, {steps: 8}); await page.mouse.up();
    await page.waitForTimeout(300);
    check('browser: no-interactive turns the gestures off: a drag does not move the map', c0 === await centerOf(), c0);
    await page.close();

    // 7. The development build warns once for each attribute that cannot be read, and for an element with no style.
    page = await open('/dev');
    await page.waitForFunction(() => document.getElementById('a').map?.state.get().loaded, null, {timeout: 60000});
    await page.evaluate(() => { const a = document.getElementById('a'); a.cursor = 'wait'; a.removeAttribute('map-style'); setTimeout(() => { a.maxZoom = 18; }, 100); });
    await page.waitForTimeout(1500);
    const warned = page.warnings.filter(w => w.includes('<map-jr>'));
    const expected = ['center="Berlin"', 'zoom="near"', 'projection="flat"'];
    check('browser, development build: each attribute that cannot be read warns once, with what to write', expected.every(a => warned.filter(w => w.includes(`the attribute ${a} cannot be read`)).length === 1) && warned.some(w => w.includes('zoom="near" cannot be read, so the element ignores it. Write a number')),
        JSON.stringify(warned.map(w => w.slice(0, 110))));
    check('browser, development build: hover-state="false" and no-attribution="false" warn once each with the form to write, and the attributes take effect',
        warned.filter(w => w.includes('hover-state="false" switches the option on all the same') && w.includes('remove hover-state.')).length === 1 && warned.filter(w => w.includes('no-attribution="false" switches the option off')).length === 1
        && !warned.some(w => w.includes('hover-state="false" cannot be read')) && await page.evaluate(() => { const d = document.getElementById('a').map.description; return d.hoverState === true && d.attribution === false; }), JSON.stringify(warned.map(w => w.slice(0, 110))));
    // The attribute projection reads every name of the description (#2842): equal-earth draws Equal Earth, whose
    // latitude 80 is 0.95 times as far from the equator as longitude 90 from the meridian (1.55 in Mercator), and it
    // does not warn.
    await page.waitForFunction(() => ['c', 'd'].every(id => document.getElementById(id).map?.state.get().loaded), null, {timeout: 60000});
    const flat = await page.waitForFunction(() => {
        const shape = id => { const m = document.getElementById(id).map, o = m.project([0, 0]); return (o.y - m.project([0, 80]).y) / (m.project([90, 0]).x - o.x); };
        const c = shape('c'), d = shape('d');
        return c < 1.2 && d > 1.4 && {type: document.getElementById('c').map.description.projection?.type, c, d};
    }, null, {timeout: 20000}).then(h => h.jsonValue(), e => String(e).slice(0, 200));
    check('browser, development build: projection="equal-earth" sets the projection, draws Equal Earth and does not warn (#2842)',
        flat?.type === 'equal-earth' && !warned.some(w => w.includes('projection="equal-earth"') || w.includes('projection="mercator"')), JSON.stringify(flat));
    check('browser, development build: an element with no style warns', warned.filter(w => w.includes('the element has no style')).length === 1, '');
    check('browser, development build: removing map-style from an element with a map warns once, and the map keeps its style', warned.filter(w => w.includes('"map-style" was removed')).length === 1 && await page.evaluate(() => document.getElementById('a').map.description.style === '/style.json'), '');
    await page.close();

    // 8. The controls in the first view of the server (#1396): the same places and look as the controls of the map.
    const desc = {style: origin + '/blank.json', initialView: {center: [7.4, 46.9], zoom: 9}, controls: controlList()};
    controlsPage = await renderElement(desc, {width: 600, height: 400, attributes: {id: 'a', style: 'width:600px;height:400px'}});
    check('server: renderElement puts the style sheet, the controls and the attribution into the first view', controlsPage.includes('<style data-map-jr-ssr=""') && ['zoom-in', 'compass', 'fullscreen', 'geolocate', 'globe', 'terrain', 'color-scheme'].every(n => controlsPage.includes(`map-jr-ctrl-${n}"`)) && controlsPage.includes('map-jr-ctrl-scale') && controlsPage.includes('ctrl-attrib-inner'), `${(controlsPage.length / 1024).toFixed(1)} KB`);
    const png = async buffer => `data:image/png;base64,${buffer.toString('base64')}`;
    page = await open('/ssrc', {javaScriptEnabled: false});
    const shotServer = await page.locator('map-jr').screenshot();
    const dom = await page.evaluate(() => document.querySelector('map-jr').getBoundingClientRect().height);
    await page.close();
    page = await open('/ssrc');
    await page.waitForFunction(() => window.idle, null, {timeout: 60000});
    await page.waitForTimeout(500);
    const state = await page.evaluate(() => ({svg: !!document.querySelector('[data-map-jr-ssr]'), style: !!document.querySelector('style[data-map-jr-ssr]'), buttons: document.querySelectorAll('map-jr button').length, frames: window.frames}));
    const shotMap = await page.locator('map-jr').screenshot();
    // Compare the corners of the two screenshots: the number of pixels that differ by more than 24 in a channel.
    // (The pixels are read with a canvas of the page, because WebKit on Windows has no OffscreenCanvas, #2875.)
    const diff = await page.evaluate(async ([a, b]) => {
        const load = async src => { const img = new Image(); img.src = src; await img.decode(); const c = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
        const [one, two] = [await load(a), await load(b)], size = 200, out = {};
        const box = {'top-left': [0, 0], 'top-right': [one.width - size, 0], 'bottom-left': [0, one.height - size], 'bottom-right': [one.width - size, one.height - size]};
        for (const [name, [x0, y0]] of Object.entries(box)) {
            let n = 0, ink = 0; const at = [];
            for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) { const i = (y * one.width + x) * 4; if (Math.max(...[0, 1, 2].map(k => Math.abs(one.data[i + k] - two.data[i + k]))) > 24) { n++; if (at.length < 40) at.push(`${x},${y}:${one.data[i]}/${two.data[i]}`); } if (Math.abs(one.data[i] - 0xdd) > 24) ink++; }
            out[name] = {differ: n, ink, ...n > 20 && {at}};
        }
        return {size: [one.width, one.height, two.width, two.height], ...out};
    }, [await png(shotServer), await png(shotMap)]);
    // (DUMP=<prefix> writes both screenshots, to look at a difference.)
    if (process.env.DUMP) { const {writeFileSync} = await import('node:fs'); writeFileSync(process.env.DUMP + '-server.png', shotServer); writeFileSync(process.env.DUMP + '-map.png', shotMap); }
    const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
    const frames = state.frames, shown = frames.filter(f => f.n === 1), at = new Set(shown.map(f => f.at));
    check('browser: the corners of the first view with controls and of the idle map are equal (up to 20 of the 40,000 pixels of each 200 by 200 corner)', corners.every(c => diff[c].differ <= 20) && diff['top-right'].ink > 500 && diff['bottom-right'].ink > 100 && diff['bottom-left'].ink > 100, JSON.stringify(diff));
    check('browser: the controls are visible in every frame from the page script on, once each (zoom in and out, compass, scale, fullscreen, geolocate, globe, terrain, colour scheme, attribution), and none of them moves', frames.length > 5 && frames.every(f => f.n === 1) && at.size === 1, JSON.stringify({frames: frames.length, none: frames.filter(f => f.n !== 1).length, missing: frames.find(f => f.n !== 1)?.missing, at: at.size}));
    check('browser: the attribution of the first view has its own width limit in each of two maps on one page', await (async () => {
        const long = {...desc, attribution: {compact: false, customAttribution: 'A long line of credits that needs more than three hundred pixels to fit on one line'}};
        const wide = await renderElement(long, {width: 900, height: 200, attributes: {id: 'w', style: 'width:900px;height:200px'}});
        const narrow = await renderElement(long, {width: 300, height: 200, attributes: {id: 'n', style: 'width:300px;height:200px'}});
        const two = await browser.newPage({viewport: {width: 1000, height: 600}, javaScriptEnabled: false});
        await two.setContent(`<body style="margin:0">${wide}${narrow}`);
        const widths = await two.evaluate(() => ['w', 'n'].map(id => Math.round(document.querySelector(`#${id} .map-jr-ctrl-attrib`).getBoundingClientRect().width)));
        await two.close();
        return widths[1] <= 283 && widths[0] > 400 ? true : (console.log(widths), false);
    })(), '');
    // A first view rendered at 1000 pixels shows the credits in the form that the map has at the width of its element (#3646).
    const forms = await (async () => {
        const html = await renderElement(desc, {width: 1000, height: 300, attributes: {id: 'x', style: 'width:100%;height:300px'}});
        const two = await browser.newPage({viewport: {width: 1000, height: 600}, javaScriptEnabled: false});
        await two.setContent(`<body style="margin:0"><div style="width:390px">${html}</div><div style="width:1000px">${html.replace('id="x"', 'id="y"')}</div>`);
        const seen = await two.evaluate(() => ['x', 'y'].map(id => [...document.querySelectorAll(`#${id} .map-jr-ctrl-attrib`)].filter(e => e.getClientRects().length)
            .map(e => `${e.classList.contains('map-jr-compact') ? 'folded' : 'full'}:${Math.round(e.getBoundingClientRect().width)}`).join()));
        await two.close();
        return seen;
    })();
    check('browser: a first view rendered at 1000 pixels shows the folded credits in an element of 390 pixels, and the full credits in one of 1000 pixels (#3646)',
        /^folded:\d+$/.test(forms[0]) && /^full:\d+$/.test(forms[1]) && +forms[0].split(':')[1] < 360, JSON.stringify(forms));
    // From the first view to the idle map, the credits and the scale stay where they are: above 640 pixels (the map's rule of folded credits must
    // not see the hidden folded form), at a width a fraction above 640 (the map compares the rounded width), and at 390 pixels.
    const still = {};
    for (const w of [1000, 640.4, 640.5, 390]) {
        const html = await renderElement(desc, {width: 1000, height: 300, attributes: {id: 'a', style: `width:${w}px;height:300px`}});
        pages['/credits-frames'] = `${html}<script type="module">
  const a = document.querySelector('map-jr'), seen = window.seen = new Set();
  const box = sel => [...a.querySelectorAll(sel)].filter(e => getComputedStyle(e).visibility === 'visible' && e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(';');
  const watch = () => { seen.add(box('.map-jr-ctrl-attrib') + ' | ' + box('.map-jr-ctrl-scale') + (a.querySelector('svg[data-map-jr-ssr]') ? '' : ' live')); requestAnimationFrame(watch); };
  watch();
  a.addEventListener('map-idle', () => { window.idle = true; });
  const {${controlNames.replace(/\(.*?\)/g, '')}} = await import('/dist/controls.js');
  a.controls = [${controlNames}];
  await import('/dist/element.js');
  window.ready = true;
</script>`;
        page = await open('/credits-frames');
        await page.waitForFunction(() => window.idle, null, {timeout: 60000});
        await page.waitForTimeout(300);
        still[w] = await page.evaluate(() => [...new Set([...window.seen].map(s => s.replace(' live', '')))]);
        await page.close();
    }
    delete pages['/credits-frames'];
    check('browser: the credits and the scale of a first view rendered at 1000 pixels do not move when the map takes over, at 1000, 640.4, 640.5 and 390 pixels (#3646)',
        Object.values(still).every(s => s.length === 1 && !s[0].startsWith(' |') && !s[0].includes(';')), JSON.stringify(still));
    check('browser: in every frame the server picture is shown with the canvas hidden, or the canvas is shown with no picture: the canvas never draws over the picture',
        frames.some(f => f.svg) && frames.some(f => !f.svg) && frames.every(f => f.svg ? !f.canvas || f.hidden : f.canvas && !f.hidden), JSON.stringify({svg: frames.filter(f => f.svg).length, none: frames.filter(f => !f.svg).length, bad: frames.filter(f => f.svg ? f.canvas && !f.hidden : !f.canvas || f.hidden).length}));
    check('browser: the map removes the first view with its style sheet, and its own controls remain', !state.svg && !state.style && state.buttons >= 7 && !page.errors.length, JSON.stringify({...state, frames: undefined, errors: page.errors}));
    await page.close();
} catch (e) { check('the test run was completed', false, String(e.message).split('\n')[0]); }
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
