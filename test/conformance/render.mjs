// Runs MapLibre GL JS's render tests (a style and an expected image each) against this renderer and reports how many match.
// The status of each test is in render-tests.json; `pnpm status` computes the totals from that file. The labels for
// tests that differ by a decision are in render-expectations/, one file for each label (see "Render tests" in docs/development.md).
//   node test/conformance/render.mjs [--filter=<regex>] [--limit=<n>] [--list] [--save=<dir>] [--write [--lower=<id,id>]] [--maplibre]
// The run reads the pixels of each test with gl.readPixels, as MapLibre GL JS's harness does. It prints how many tests
// pass by MapLibre's criterion (pixelmatch with the test's "threshold", at most the test's "allowed" share of pixels).
// --maplibre runs MapLibre GL JS (the version in node_modules) in the same harness instead of this library, and prints
// its count by the same criterion; it does not compare with or write render-tests.json.
// The run fails when a test is worse than its line in render-tests.json (WORSE: lines), or when a full run has fewer
// matches than the file has lines "match". It prints a BETTER: line for each test that is better than its line.
// --write writes the status of each test of the run into render-tests.json (with --filter, only the lines of those tests;
// not with --limit). A line is the status that the render job of CI gives: a local run on another machine can differ for
// a test near a limit, so check such a test alone or take its line from CI. --write does not write when a test is worse
// than its line, unless --lower names that test; a pull request that lowers a line waits for the owner.
// --list prints each test of the run that is not a match, with its percentage of differing pixels; it needs --filter.
// A full run with --write also writes, in render-pass.json, whether each test passes by MapLibre's criterion, in the
// column of the library that ran (map-jr-gl, or maplibre-gl with --maplibre).
// An option that the script does not know stops it with this text, and --help prints it.
// The tests come from a checkout of maplibre/maplibre-gl-js at .cache/maplibre-gl-js (cloned on first use, not vendored).
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {execSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, statSync, mkdirSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {chromiumOptions, isPinnedBuild, pinnedRevision} from '../launch.mjs';
import {ensureCheckout} from './maplibre-checkout.mjs';
import {summarize, loadExpectations, report, changes, skipReason, compareWithTracked, linesToWrite} from './render-summary.mjs';
import {ensureFixtures} from './mvt-fixtures.mjs';
import {ensureFontsource} from './fontsource.mjs';
import {compareImages, encodePng, flipRows, passLines} from './render-compare.mjs';

// An option that this script does not know, or --list without --filter, stops here instead of starting the full run of
// about ten minutes (#1048). --help prints the comment above.
const known = /^--(filter|limit|save|lower)=.|^--(list|write|maplibre)$/;
const unknown = process.argv.slice(2).filter(a => !known.test(a));
if (unknown.length || (process.argv.includes('--list') && !process.argv.some(a => a.startsWith('--filter=')))) {
    const usage = readFileSync(import.meta.filename, 'utf8').split('\nimport ')[0].replace(/^\/\/ ?/gm, '');
    if (!process.argv.includes('--help')) console.error(unknown.length ? `[render] Unknown option ${unknown.join(' ')}. The options are:` : '[render] --list needs --filter=<regex>: without it the run is the full run, which takes about ten minutes. The options are:');
    console.error(usage);
    process.exit(process.argv.includes('--help') && unknown.length === 1 ? 0 : 2);
}
const root = path.resolve(import.meta.dirname, '../..'), repo = ensureCheckout();
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const filter = arg('filter') ? new RegExp(arg('filter')) : null, limit = +(arg('limit') ?? Infinity), saveDir = arg('save');
const testsDir = path.join(repo, 'test/integration/render/tests'), assets = path.join(repo, 'test/integration/assets');
// The tiles of the real-world tests, which MapLibre's harness serves on port 2901 (#665); null when they could not be fetched.
const fixtures = ensureFixtures();
// The library that draws: this library's compat entry, or MapLibre GL JS with --maplibre (#3130).
const engine = process.argv.includes('--maplibre') ? 'maplibre-gl' : 'map-jr-gl';
const maplibreDist = path.join(root, 'node_modules/maplibre-gl/dist');

// Serves this library's build, the tests' assets (what their styles call local://) and the expected images.
const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.pbf': 'application/x-protobuf', '.mvt': 'application/x-protobuf', '.geojson': 'application/json', '.html': 'text/html'};
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
    const file = p.startsWith('/dist/') ? path.join(root, p) : p.startsWith('/maplibre-gl/') ? path.join(maplibreDist, p.slice(13)) : p.startsWith('/fonts/') ? path.join(fontDir, p.slice(7)) : p.startsWith('/tests/') ? path.join(testsDir, p.slice(7)) : p.startsWith('/mvt-fixtures/') && fixtures ? path.join(fixtures, p.slice(14)) : p === '/' ? null : path.join(assets, p);
    if (!file) { res.writeHead(200, {'content-type': 'text/html'}); return res.end('<body style="margin:0;background:#fff"><div id="map"></div>'); }
    // A style or a TileJSON file of the assets names MapLibre's test servers (local://, port 2900, and port 2901 for the
    // tiles of @mapbox/mvt-fixtures): they get this server.
    try { let body = readFileSync(file); if (file.startsWith(assets) && file.endsWith('.json')) body = body.toString().replaceAll('local://', origin + '/').replaceAll('http://localhost:2900', origin).replaceAll('http://localhost:2901', origin + '/mvt-fixtures'); res.writeHead(200, {'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'access-control-allow-origin': '*'}); res.end(body); } catch { res.writeHead(p.includes('/sparse204/') ? 204 : 404, {'access-control-allow-origin': '*'}); res.end(); } // (204 for those tiles, as the test server of MapLibre answers)
}).listen(0);
const origin = `http://localhost:${server.address().port}`;

// MapLibre's tests draw text from glyph files for Open Sans and Noto Sans. This renderer uses web fonts, so the same
// typefaces are fetched once and handed to each test's style; otherwise every test with a label would differ by font.
const fontDir = path.join(root, '.cache/fonts');
const fontFiles = {'open-sans.woff2': 'https://fonts.gstatic.com/s/opensans/v44/memvYaGs126MiZpBA-UvWbX2vVnXBbObj2OVTS-muw.woff2', 'noto-sans.woff2': 'https://fonts.gstatic.com/s/notosans/v42/o-0mIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjcz6L1SoM-jCpoiyD9A-9a6VI.woff2'};
mkdirSync(fontDir, {recursive: true});
// The packages of @fontsource that the font-faces tests name with local://fonts/<package>/files/<file> (#2701).
ensureFontsource();
for (const [name, url] of Object.entries(fontFiles)) {
    if (existsSync(path.join(fontDir, name))) continue;
    try { execSync(`curl -sfL -o "${path.join(fontDir, name)}" "${url}"`); } catch { console.warn(`Could not fetch ${name}; text will be drawn in a fallback font`); }
}
const fontFaces = {};
if (existsSync(path.join(fontDir, 'open-sans.woff2'))) for (const n of ['Open Sans Semibold', 'Open Sans Bold', 'Open Sans Regular']) fontFaces[n] = `${origin}/fonts/open-sans.woff2`;
if (existsSync(path.join(fontDir, 'noto-sans.woff2'))) for (const n of ['Noto Sans Regular', 'Noto Sans Latin']) fontFaces[n] = `${origin}/fonts/noto-sans.woff2`;

// The custom layers of the operation addCustomLayer are classes of MapLibre's harness (customLayerImplementations in
// render.test.ts). They are read from the checkout and made JavaScript here, so that this repository has no copy (#666).
const harness = readFileSync(path.join(repo, 'test/integration/render/render.test.ts'), 'utf8');
const layerStart = harness.indexOf('class NullIsland'), layerEnd = harness.indexOf('};', harness.indexOf('const customLayerImplementations')) + 2;
if (layerStart < 0 || layerEnd < 2) throw new Error('[map-jr-gl] render.mjs: render.test.ts of MapLibre GL JS has no customLayerImplementations. Update the code that reads it.');
const {transformSync} = createRequire(import.meta.url)('esbuild');
const customLayers = transformSync(harness.slice(layerStart, layerEnd) + '\nwindow.customLayerImplementations = customLayerImplementations;', {loader: 'ts'}).code;

const tests = [];
const walk = dir => {
    for (const name of readdirSync(dir).sort()) {
        const p = path.join(dir, name);
        if (!statSync(p).isDirectory()) continue;
        if (existsSync(path.join(p, 'style.json'))) tests.push(path.relative(testsDir, p)); else walk(p);
    }
};
walk(testsDir);
const selected = tests.filter(t => !filter || filter.test(t)).slice(0, limit);

const {chromium} = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({...chromiumOptions(chromium), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const results = [];
async function worker(queue) {
    // One page for each pixel ratio: the page has the pixel ratio of the test, so that the drawing buffer has the pixels
    // of the expected image. The viewport is 2048 pixels high, the height of the tallest test, so that the whole map is
    // in the viewport (regressions/mapbox-gl-js#5911a; #3075).
    const pages = new Map();
    const pageFor = async ratio => {
        if (pages.has(ratio)) return pages.get(ratio);
        const context = await browser.newContext({viewport: {width: 1024, height: 2048}, deviceScaleFactor: ratio});
        const page = await context.newPage();
        pages.set(ratio, page);
        await open(page);
        return page;
    };
    const open = async page => {
    if (process.env.RENDER_DEBUG) { page.on('response', r => { if (r.status() !== 200) console.log('HTTP', r.status(), r.url()); }); page.on('requestfailed', r => console.log('request failed', r.url(), r.failure()?.errorText)); page.on('console', m => console.log('console', m.text().slice(0, 300))); page.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300))); }
    await page.goto(origin + '/');
    if (engine === 'maplibre-gl') await page.addScriptTag({type: 'module', content: `import * as m from '/maplibre-gl/maplibre-gl.mjs'; window.maplibregl = m;`});
    else await page.addScriptTag({type: 'module', content: `import * as t from '/dist/map-jr-gl-maplibre-compat.js'; window.mapjr = t;`});
    await page.waitForFunction(() => window.mapjr ?? window.maplibregl);
    await page.addScriptTag({content: `{${customLayers}}`});
    };
    for (let id; (id = queue.shift());) {
        const style = JSON.parse(readFileSync(path.join(testsDir, id, 'style.json'), 'utf8').replaceAll('local://', origin + '/')), meta = style.metadata?.test ?? {};
        // (MapLibre GL JS draws the text of the tests from their glyph files, as in its own harness.)
        const faces = engine === 'maplibre-gl' ? {} : fontFaces;
        if (engine !== 'maplibre-gl') style['font-faces'] = {...fontFaces, ...style['font-faces']};
        const width = meta.width ?? 512, height = meta.height ?? 512;
        // A test stays skipped when it has an operation that this run cannot do. The reason is the name of the operation.
        const why = skipReason(meta, name => { try { return readFileSync(path.join(assets, name), 'utf8'); } catch { return ''; } }, !!fixtures);
        if (why) { results.push({id, status: 'skipped', why}); continue; }
        // The time that the test waits by its own operations is added to the limit.
        const timeout = 8000 + (meta.operations ?? []).reduce((sum, o) => sum + ((o[0] === 'wait' || o[0] === 'sleep') && typeof o[1] === 'number' ? o[1] : 0), 0);
        try {
            const page = await pageFor(meta.pixelRatio ?? 1);
            const outcome = await page.evaluate(async ({style, width, height, meta, origin, fontFaces, timeout, engine}) => {
                // A fresh container per test, so nothing left behind by the previous map can affect this one.
                window.map?.remove();
                document.body.innerHTML = '<div id="map"></div>';
                const el = document.getElementById('map');
                Object.assign(el.style, {width: width + 'px', height: height + 'px', position: 'relative'});
                const errors = [];
                const image = async url => { const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; await img.decode(); return img; };
                // The canvas of a canvas source (`addFakeCanvas`, `updateFakeCanvas`), drawn from an image as in MapLibre's harness.
                const paint = async (id, file) => {
                    const img = await image(`${origin}/${file}`), c = document.getElementById(id) ?? document.body.appendChild(Object.assign(document.createElement('canvas'), {id}));
                    Object.assign(c, {width: img.naturalWidth, height: img.naturalHeight});
                    c.getContext('2d').drawImage(img, 0, 0);
                };
                if (meta.addFakeCanvas) await paint(meta.addFakeCanvas.id, meta.addFakeCanvas.image);
                // MapLibre's harness counts the time of `wait` with a clock of its own. Here, after a `wait` of a number of
                // ms, `performance.now()` stays at that much later than the time when the operations before it ran, until
                // the next operation, so that a paint transition is drawn at that point of its course (#960).
                const clock = window.clock ??= (() => { const real = performance.now.bind(performance), c = {at: null}; performance.now = () => c.at ?? real(); return c; })();
                clock.at = null;
                // The map options of the test, as MapLibre's harness gives them (render.test.ts). An option that the library does
                // not have warns once and has no effect; render-expectations/ gives those tests a label (#663).
                // The test's `antialias` goes to the canvas (#3130). MapLibre GL JS gets the options of its own harness, with
                // `preserveDrawingBuffer`; this run reads the pixels in the `render` event of a frame, so neither library needs it.
                const given = Object.fromEntries(['maxPitch', 'maxZoom', 'pixelRatio', 'fadeDuration', 'crossSourceCollisions', 'terrainSkirtLength', 'localIdeographFontFamily'].filter(k => meta[k] !== undefined).map(k => [k, meta[k]]));
                const map = window.map = engine === 'maplibre-gl'
                    ? new window.maplibregl.Map({container: el, style, interactive: false, attributionControl: false, maxPitch: meta.maxPitch, pixelRatio: meta.pixelRatio, canvasContextAttributes: {preserveDrawingBuffer: true, powerPreference: 'default', antialias: meta.antialias ?? false}, fadeDuration: meta.fadeDuration || 0, localIdeographFontFamily: meta.localIdeographFontFamily || false, crossSourceCollisions: meta.crossSourceCollisions ?? true, terrainSkirtLength: meta.terrainSkirtLength, maxCanvasSize: [8192, 8192], maxZoom: meta.maxZoom})
                    : new window.mapjr.Map({container: el, style, renderer: 'main', attributionControl: false, interactive: false, tileWorkers: 1, ...given, ...meta.antialias !== undefined && {canvasContextAttributes: {antialias: meta.antialias}}});
                if (meta.debug) map.showTileBoundaries = true;
                if (meta.showOverdrawInspector) map.showOverdrawInspector = true;
                if (meta.showPadding) map.showPadding = true;
                if (meta.collisionDebug) { map.showCollisionBoxes = true; meta.operations = [...(meta.operations ?? []), ['wait']]; }
                map.on('error', e => errors.push(String(e.error?.message ?? e.error)));
                let idle = false, at = '';
                map.on('idle', () => { idle = true; });
                const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                const sleep = ms => new Promise(r => setTimeout(r, ms));
                // MapLibre's harness draws without a stop and reads the pixels once the map has loaded. A video or canvas
                // source that plays keeps this map from `idle`, as it keeps MapLibre GL JS from it. So the run waits until
                // each such source has its methods and a picture, pauses it (a video at its first frame) and then waits for
                // `idle`. (`updateFakeCanvas` plays the canvas again.)
                const pictures = async () => {
                    for (const [id, src] of Object.entries(style.sources ?? {})) {
                        if (src.type !== 'video' && src.type !== 'canvas') continue;
                        let s;
                        while (!(s = map.getSource(id))?.pause) await frames();
                        if (src.type === 'video') {
                            const v = s.getVideo();
                            while (v.readyState < 2) await frames();
                            v.pause();
                            if (v.currentTime) { v.currentTime = 0; await new Promise(r => v.addEventListener('seeked', r, {once: true})); }
                        } else s.pause();
                    }
                };
                // The operations of the test, applied as the harness of MapLibre GL JS applies them (applyOperations in
                // test/integration/render/render.test.ts of that project). Two things are different. MapLibre's harness
                // draws without a stop (map.repaint) and reads the pixels at once; this run lets the map draw two frames
                // after the last operation. And a method that the map does not have is an error here, where MapLibre's
                // harness goes on to the next operation.
                const operate = async () => {
                    for (const op of meta.operations ?? []) {
                        at = ` in the operation ${op[0]}`;
                        const from = performance.now();
                        if (!(op[0] === 'wait' && op.length > 1)) clock.at = null;
                        if (op[0] === 'wait') {
                            if (op.length <= 1) while (!map.loaded()) await Promise.race([map.once('render'), map.once('idle')]); // (`idle` can come after the last frame, for example at the end of a paint transition)
                            else { await sleep(op[1]); clock.at = from + op[1]; map._render(); }
                        } else if (op[0] === 'idle') {
                            // MapLibre's harness waits for the next "idle" event, which its map fires when the harness stops
                            // the drawing without a stop. Here the wait ends also when the map fired the event after the last
                            // change, or when the map is loaded and still after two frames.
                            if (!idle) await Promise.race([map.once('idle'), frames().then(async () => { while (!map.loaded() || map.isMoving()) await frames(); })]);
                        } else if (op[0] === 'sleep') await sleep(op[1]);
                        else if (op[0] === 'updateFakeCanvas') {
                            // As in MapLibre's harness: a change while the source plays is drawn, a change after the pause is not.
                            idle = false;
                            map.getSource(op[1]).play();
                            await paint(meta.addFakeCanvas.id, op[2]);
                            await frames();
                            map.getSource(op[1]).pause();
                            await paint(meta.addFakeCanvas.id, op[3]);
                        } else {
                            idle = false;
                            if (op[0] === 'addImage') map.addImage(op[1], await image(`${origin}/${op[2]}`), op[3] || {});
                            else if (op[0] === 'addCustomLayer') map.addLayer(new window.customLayerImplementations[op[1]](), op[2]);
                            else if (op[0] === 'setStyle') {
                                // A style by URL is fetched here, so that it gets the font-faces of the run as a style object does (#664).
                                const next = typeof op[1] === 'string' ? await (await fetch(op[1].replace('local://', origin + '/'))).json() : op[1];
                                map.setStyle(typeof next === 'object' && next && engine !== 'maplibre-gl' ? {...next, 'font-faces': {...fontFaces, ...next['font-faces']}} : next, {localIdeographFontFamily: false});
                            }
                            else if (typeof map[op[0]] === 'function') map[op[0]](...op.slice(1));
                            else throw new Error(`map.${op[0]} is not a function`);
                        }
                    }
                    at = '';
                };
                // The pixels of the drawing buffer, read with gl.readPixels as MapLibre's harness reads them (premultiplied, the
                // bottom row first). They are read in the `render` event of one more frame: the buffer of a canvas without
                // `preserveDrawingBuffer` is cleared once the frame is shown, and this library does not take that option.
                const capture = () => new Promise(resolve => {
                    map.once('render', () => {
                        const gl = map.getCanvas().getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, data = new Uint8Array(w * h * 4);
                        const bound = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
                        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
                        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
                        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound);
                        let text = '';
                        for (let i = 0; i < data.length; i += 0x8000) text += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
                        resolve({width: w, height: h, pixels: btoa(text)});
                    });
                    map.triggerRepaint();
                });
                const shot = await Promise.race([
                    (Object.values(style.sources ?? {}).some(s => s.type === 'video' || s.type === 'canvas') ? map.once('load').then(pictures).then(() => idle || map.once('idle')) : new Promise(r => map.once('idle', r))).then(operate).then(frames).then(capture),
                    new Promise((_, rej) => setTimeout(() => rej(new Error('timed out' + at + (errors.length ? ': ' + errors[0] : ''))), timeout)),
                ]);
                return {errors, shot, view: `zoom ${style.zoom} -> ${map.getZoom().toFixed(3)}, centre ${JSON.stringify(style.center)} -> ${map.getCenter().lng.toFixed(5)},${map.getCenter().lat.toFixed(5)}`};
            }, {style, width, height, meta, origin, fontFaces: faces, timeout, engine});
            if (process.env.RENDER_DEBUG) console.log(id, outcome.view);
            const expected = readdirSync(path.join(testsDir, id)).filter(f => /^expected.*\.png$/.test(f)).map(f => readFileSync(path.join(testsDir, id, f)));
            // Compare against each accepted image and keep the best of each measure (see render-compare.mjs). The size of
            // the comparison is the size of the drawing buffer, which is the size of the test times its pixel ratio.
            const {width: w, height: h} = outcome.shot, pixels = flipRows(new Uint8Array(Buffer.from(outcome.shot.pixels, 'base64')), w, h);
            const {diff, maplibreDiff, pass, actual} = compareImages(pixels, w, h, expected, meta);
            results.push({id, status: diff <= 0.01 ? 'match' : diff <= 0.05 ? 'near' : 'differ', diff, maplibreDiff, pass, errors: outcome.errors});
            if (saveDir) { mkdirSync(path.join(saveDir, id), {recursive: true}); writeFileSync(path.join(saveDir, id, 'actual.png'), encodePng(actual, w, h)); }
        } catch (err) {
            results.push({id, status: 'error', why: String(err.message).split('\n')[0].slice(0, 120)});
        }
    }
    for (const page of pages.values()) await page.context().close();
}
const queue = [...selected];
await Promise.all(Array.from({length: 4}, () => worker(queue)));
// A test whose status is not the one in render-tests.json runs again alone, and the second result counts. Four tests
// at once load the machine, and a test near a limit can move under that load only (text-field/formatted-arabic gave
// differ in full runs and 4.8%, near, in each of five runs alone, #1036). A change that the library causes shows alone
// too. At most 50 tests run again, so that a change of many tests is not hidden and does not double the time.
const perTest = path.join(root, 'test/conformance/render-tests.json');
const committed = existsSync(perTest) ? JSON.parse(readFileSync(perTest, 'utf8')) : {};
const moved = engine === 'maplibre-gl' ? [] : results.filter(r => r.status !== 'skipped' && committed[r.id.split(path.sep).join('/')] !== undefined && committed[r.id.split(path.sep).join('/')] !== r.status);
if (moved.length && moved.length <= 50) {
    const first = new Map(moved.map(r => [r.id, r]));
    for (const r of moved) results.splice(results.indexOf(r), 1);
    await worker(moved.map(r => r.id));
    for (const r of results) if (first.has(r.id) && first.get(r.id).status !== r.status) console.log(`AGAIN: ${r.id.split(path.sep).join('/')} was ${first.get(r.id).status} with other tests at once and is ${r.status} alone; the second result counts.`);
}
await browser.close();
server.close();
// The ids have "/" between their parts on each system, so that the tracked files are the same everywhere.
for (const r of results) r.id = r.id.split(path.sep).join('/');
const dir = path.join(root, 'test/conformance'), allIds = tests.map(t => t.split(path.sep).join('/'));
const summary = summarize(results, loadExpectations(pathToFileURL(dir + '/')), allIds);
// (A run with --maplibre prints only the counts of its statuses: the labels, their advice and the totals of
// render-expectations/ are about this library.)
const lines = engine === 'maplibre-gl' ? [] : report(summary);
const count = s => results.filter(r => r.status === s).length;
console.log(lines[0] ?? `MapLibre GL JS in this harness: ${count('match')} match, ${count('near')} near, ${count('differ')} differ, ${count('error')} errored, ${count('skipped')} skipped.`);
const groups = {};
for (const r of results) { const g = groups[r.id.split('/')[0]] ??= {match: 0, near: 0, differ: 0, error: 0, skipped: 0}; g[r.status]++; }
console.log('By group (match/run): ' + Object.entries(groups).filter(([, g]) => g.match + g.near + g.differ + g.error).map(([name, g]) => `${name} ${g.match}/${g.match + g.near + g.differ + g.error}`).join(', '));
const reasons = {};
for (const r of results) if (r.status === 'skipped') reasons[r.why] = (reasons[r.why] ?? 0) + 1;
if (count('skipped')) console.log('Skipped, by reason: ' + Object.entries(reasons).map(([why, n]) => `${why} ${n}`).join(', '));
for (const line of lines.slice(1)) console.log(line);
// MapLibre's criterion: a test passes when pixelmatch counts at most its `allowed` share of pixels (#3130).
const ran = results.filter(r => r.status !== 'skipped'), passed = ran.filter(r => r.pass).length;
console.log(`By MapLibre's criterion (${engine === 'maplibre-gl' ? `MapLibre GL JS ${JSON.parse(readFileSync(path.join(maplibreDist, '../package.json'), 'utf8')).version}` : 'this library'}; pixelmatch with each test's "threshold" and "allowed"): ${passed} of ${ran.length} tests that ran pass (${ran.length ? (passed / ran.length * 100).toFixed(1) : 0}%).`);
const passFile = path.join(dir, 'render-pass.json');
if (process.argv.includes('--write') && !filter && limit === Infinity && isPinnedBuild(chromiumOptions(chromium).executablePath, pinnedRevision(chromium)))
    writeFileSync(passFile, passLines(existsSync(passFile) ? JSON.parse(readFileSync(passFile, 'utf8')) : {}, results, engine));
if (engine === 'maplibre-gl') {
    if (process.argv.includes('--list')) for (const r of results.filter(r => r.status !== 'skipped' && !r.pass)) console.log(`fail   ${r.id} ${r.maplibreDiff !== undefined ? (r.maplibreDiff * 100).toFixed(3) + '%' : r.why}`);
    process.exit(0);
}
// The tests whose status is not the one in the tracked file. A test near a limit can change with the machine.
if (existsSync(perTest)) for (const line of changes(committed, summary.tests)) console.log(line);
if (process.argv.includes('--list')) for (const r of results.filter(r => r.status !== 'match' && r.status !== 'skipped')) console.log(`${r.status.padEnd(6)} ${r.id} ${r.diff !== undefined ? (r.diff * 100).toFixed(1) + '%' : r.why}${r.maplibreDiff !== undefined ? ` (by MapLibre's criterion ${(r.maplibreDiff * 100).toFixed(3)}%, ${r.pass ? 'pass' : 'fail'})` : ''}${r.errors?.length ? ' [' + r.errors[0].slice(0, 80) + ']' : ''}`);
// The floor is the count of lines "match" of the tracked file, and each test is held to its own line (#1915).
const verdict = compareWithTracked(committed, summary.tests, !filter && limit === Infinity);
for (const line of verdict.lines) (line.startsWith('FAIL') ? console.error : console.log)(line);
// --write records the status of each test of the run, from which `pnpm status` computes the totals. The file has no
// percentages, is sorted by id and has one line for each test, so that a pull request changes only the lines of the
// tests that it moves (#1915). It is written only from Playwright's own build of Chromium, which CI runs: another build
// draws some tests a little differently (text-local-glyphs/cjk is a match in the cloud VM image's build, #1462).
if (process.argv.includes('--write')) {
    const pinned = isPinnedBuild(chromiumOptions(chromium).executablePath, pinnedRevision(chromium));
    const w = limit !== Infinity ? {error: '[render] Not writing render-tests.json: a run with --limit leaves out tests.'}
        : !pinned ? {error: `[render] Not writing render-tests.json: this run used ${chromiumOptions(chromium).executablePath}, not the Chromium of Playwright that CI runs. Install it with \`pnpm exec playwright install chromium\` and run again.`}
        : linesToWrite(committed, summary.tests, verdict, (arg('lower') ?? '').split(',').filter(Boolean));
    if (w.error) console.error(w.error); else writeFileSync(perTest, w.text);
}
if (verdict.fail) process.exit(1);
