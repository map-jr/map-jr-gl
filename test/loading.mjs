// Checks every supported way of loading the library in a real browser: node test/loading.mjs (demo server running)
import {existsSync, readFileSync as readFile} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {buildElementPages} from './consumer/build-element.mjs';
import {browserName, launch} from './launch.mjs';
const browser = await launch();
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) failed++; };

// An example loads its style, tiles, glyphs and sprites from other servers (styles.map-jr.org and others), which can
// answer slowly on a loaded CI runner. The wait for idle is 60 s: a page that is idle stops the wait at once, and a
// page that is not idle after 60 s is a fault (#2869). When the page is not idle, the detail says what it still waited
// for: the requests that had not answered (with their age), the requests that failed, the state of the map, and
// whether the page still ran frames.
const idleTimeout = 60000;
function watchRequests(page) {
    const pending = new Map(), failures = [], short = u => u.replace(/^https?:\/\/localhost:\d+/, '').replace(/\?.*$/, '?…');
    page.on('request', r => pending.set(r, Date.now()));
    page.on('requestfinished', r => { pending.delete(r); });
    page.on('requestfailed', r => { pending.delete(r); failures.push(`${short(r.url())} (${r.failure()?.errorText})`); });
    page.on('response', r => { if (r.status() >= 400) failures.push(`${short(r.url())} (HTTP ${r.status()})`); });
    return {
        describe() {
            const now = Date.now(), open = [...pending].map(([r, t]) => `${short(r.url())} ${now - t} ms`);
            return `pending=${open.length}${open.length ? ' [' + open.slice(0, 8).join(', ') + (open.length > 8 ? ', …' : '') + ']' : ''} failed=${failures.length}${failures.length ? ' [' + failures.slice(0, 8).join(', ') + ']' : ''}`;
        },
    };
}
async function waitIdle(page, requests, fn, arg) {
    const start = Date.now();
    const ok = await page.waitForFunction(fn, arg, {timeout: idleTimeout, polling: 100}).then(() => true, () => false);
    if (ok) return {ok, detail: `idle after ${Date.now() - start} ms`};
    const state = await page.evaluate(async () => {
        const m = window.map ?? document.querySelector('map-jr')?.map;
        let map = 'none';
        if (m?.state) { const s = m.state.get(); map = `loaded=${s.loaded} idle=${s.idle} moving=${s.moving} renderer=${s.renderer}`; }
        else if (m?.loaded) map = `loaded()=${m.loaded()} isStyleLoaded()=${m.isStyleLoaded()} areTilesLoaded()=${m.areTilesLoaded()} isMoving()=${m.isMoving()} renderer=${m.renderer}`;
        // The frame loop of the page: the count of animation frames in one second (0 when the page is hidden or stuck).
        const frames = await new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n); }; requestAnimationFrame(f); setTimeout(() => res(n), 3000); });
        return `${map} frames/s=${frames}`;
    }).catch(e => `state unreadable (${String(e.message).split('\n')[0]})`);
    return {ok, detail: `not idle after ${idleTimeout} ms: ${state} ${requests.describe()}`};
}

async function load(name, url, {expect, block} = {}) {
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    const requested = [], warnings = [];
    page.on('request', r => { if (/map-jr-gl/.test(r.url())) requested.push(r.url().split('/').pop().replace(/-[\w-]{8}\.js$/, '.js')); });
    page.on('console', m => { if (m.type() === 'warning') warnings.push(m.text()); });
    if (block) await page.route(block, r => r.abort());
    await page.goto(url);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}).then(() => true, () => false);
    const renderer = ok ? await page.evaluate(() => window.map.renderer) : 'did not load';
    const files = [...new Set(requested)].sort();
    check(name, ok && renderer === expect.renderer && expect.files.every(f => files.includes(f)) && !(expect.not ?? []).some(f => files.includes(f)) && (!expect.warns || warnings.some(w => w.includes(expect.warns))),
        `renderer=${renderer} files=${files.join(', ')}${warnings.length ? ' warnings=' + warnings.length : ''}`);
    await page.close();
}

const port = process.env.PORT || 8080; // (the demo server; PORT lets two runs use two servers)
const base = `http://localhost:${port}/?nomarkers&nocontrols&nofonts`;
await load('default: small entry, worker found beside it, no main-thread engine downloaded', base, {expect: {renderer: 'worker', files: ['map-jr-gl-maplibre-compat.js', 'map-jr-gl-worker.js'], not: ['map-jr-gl-engine-entry.js', 'map-jr-gl-maplibre-compat-standalone.js']}});
await load('renderer "main": the engine chunk is fetched on demand', base + '&renderer=main', {expect: {renderer: 'main', files: ['map-jr-gl-maplibre-compat.js', 'map-jr-gl-engine-entry.js', 'map-jr-gl-worker.js']}});
await load('standalone: one file, nothing else requested', base + '&standalone', {expect: {renderer: 'worker', files: ['map-jr-gl-maplibre-compat-standalone.js'], not: ['map-jr-gl-worker.js', 'map-jr-gl-maplibre-compat.js']}});
await load('served from another origin (as from a CDN): worker starts through a same-origin stub', base + `&from=http://127.0.0.1:${port}`, {expect: {renderer: 'worker', files: ['map-jr-gl-maplibre-compat.js', 'map-jr-gl-worker.js']}});
await load('worker file missing: falls back to the main thread and explains', base, {block: '**/map-jr-gl-worker.js', expect: {renderer: 'main', files: ['map-jr-gl-maplibre-compat.js', 'map-jr-gl-engine-entry.js'], warns: '[map-jr-gl] E22148 '}});

// Vite in development serves the development build from its dependency cache, which has no worker file (#387).
{
    const page = await browser.newPage(), warnings = [];
    page.on('console', m => { if (m.type() === 'warning') warnings.push(m.text()); });
    await page.route('**/node_modules/.vite/deps/**', r => /worker/.test(r.request().url()) ? r.abort() : r.continue({url: r.request().url().replace('/node_modules/.vite/deps/', '/dist/')}));
    await page.goto(`http://localhost:${port}/style.json`);
    await page.evaluate(async () => {
        const {Map} = await import('/node_modules/.vite/deps/map-jr-gl-maplibre-compat.dev.js');
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
        new Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
        await new Promise(r => setTimeout(r, 3000));
    });
    check('Vite dependency cache without the worker file: the warning names optimizeDeps', warnings.some(w => w.includes("Vite's dependency cache") && w.includes('optimizeDeps')), warnings.join(' | '));
    await page.close();
}

// Start-up in parallel: the map asks for the worker file while the style is still on its way, not after its answer.
// With the main renderer, the engine chunk is asked for at the same time too (#325).
for (const [what, file, query] of [['the worker file', /map-jr-gl-worker\.js/, ''], ['renderer "main": the engine chunk', /map-jr-gl-engine-entry-[\w-]{8}\.js/, '&renderer=main']]) {
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    let fileAsked = 0, styleAsked = 0, styleAnswered = 0;
    page.on('request', r => { if (file.test(r.url())) fileAsked ||= Date.now(); });
    await page.route(u => /style[^/]*\.json/.test(u.pathname) || /\/styles\//.test(u.pathname), async r => {
        styleAsked ||= Date.now();
        await new Promise(res => setTimeout(res, 700));
        styleAnswered ||= Date.now();
        r.continue().catch(() => {});
    });
    await page.goto(base + query);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}).then(() => true, () => false);
    check(`start-up: ${what} is asked for before the style has answered`, ok && !!styleAsked && !!fileAsked && fileAsked < styleAnswered, `loaded=${ok} asked ${fileAsked - styleAsked} ms after the style was asked; the style answered after ${styleAnswered - styleAsked} ms`);
    await page.close();
}
// The chunks of the page script load in one round: the entry names every chunk that it needs at start, also those that
// it reaches through another chunk, so the browser asks for all of them before any of them has answered (#325). The
// files are those of the library that the entry imports: the chunks with a hash in their name, and the file of the classes
// of the controls (map-jr-gl-controls-more.js, an entry of the build since #2861). The map is a chunk of its own, which the
// entry imports (and not code inside the entry): the check names it, so that a build that has no chunk to wait for does not pass.
// (Not the engine for the main thread, which only a map without the worker renderer needs, and not map-jr-gl-engine-change.js, which
// the map asks for after its first frame: the next check is for that file.)
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    const asked = {}, answered = {};
    await page.route(/\/map-jr-gl-(?!worker|engine-entry|engine-change|maplibre-compat[.-])[\w-]+\.js$/, async r => {
        const name = r.request().url().split('/').pop();
        asked[name] ??= Date.now();
        await new Promise(res => setTimeout(res, 400));
        answered[name] ??= Date.now();
        r.continue().catch(() => {});
    });
    await page.goto(base);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}).then(() => true, () => false);
    const names = Object.keys(asked), last = Math.max(...Object.values(asked)), first = Math.min(...Object.values(answered));
    check('start-up: the chunks of the page script are asked for in one round', ok && names.some(n => /^map-jr-gl-map-[\w-]{8}\.js$/.test(n)) && last < first, `loaded=${ok} chunks=${names.map(n => n.replace(/-[\w-]{8}\.js$/, '')).join(', ')}; the last was asked ${last - first} ms after the first answer`);
    await page.close();
}

// With the worker renderer, the code for a change of the engine (a lost WebGL context, a move to the page) is no file of the
// start: the map asks for it after its first frame, and it becomes idle without it (#2861). The file is held back here until
// the map is idle, or for 10 s.
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}}), file = /map-jr-gl-engine-change-[\w-]{8}\.js/;
    let release, asked = 0;
    const held = new Promise(res => { release = res; });
    await page.route(file, async r => { asked++; await held; r.continue().catch(() => {}); });
    await page.goto(`http://localhost:${port}/style.json`);
    await page.evaluate(async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js'), t = window.times = {};
        const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:300px;height:200px'}));
        const map = window.map = new Map({container: el, renderer: 'worker', attributionControl: false, style: await (await fetch('/style.json')).json()});
        map.once('render', () => { t.frame = performance.now(); });
        map.once('idle', () => { t.idle = performance.now(); });
    });
    await page.waitForFunction(() => window.times.idle, null, {timeout: 10000}).catch(() => {});
    const idle = await page.evaluate(() => !!window.times.idle);
    release();
    // (The browser gives the time of the request once the file has arrived.)
    const start = () => page.evaluate(f => performance.getEntriesByType('resource').find(e => new RegExp(f).test(e.name))?.startTime, file.source);
    for (let i = 0; i < 100 && !await start(); i++) await page.waitForTimeout(100);
    const at = await start(), {frame} = await page.evaluate(() => window.times), renderer = await page.evaluate(() => window.map.renderer);
    check('start-up: with the worker renderer, map-jr-gl-engine-change.js is asked for after the first frame, and the map is idle without it',
        renderer === 'worker' && idle && asked === 1 && at >= frame, `renderer=${renderer} idle while the file was held back=${idle} requests=${asked}; asked ${Math.round(at - frame)} ms after the first frame`);
    await page.close();
}

// The worker file is requested once, although the tile workers and the engine worker all start from it (#325).
for (const [what, query] of [['same origin', ''], ['another origin', `&from=http://127.0.0.1:${port}`]]) {
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    let asked = 0;
    page.on('request', r => { if (/map-jr-gl-worker\.js/.test(r.url())) asked++; });
    await page.goto(base + query);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}).then(() => true, () => false);
    const renderer = ok ? await page.evaluate(() => window.map.renderer) : 'did not load';
    check(`start-up (${what}): the worker file is requested once`, ok && renderer === 'worker' && asked === 1, `renderer=${renderer} requests=${asked}`);
    await page.close();
}
// A worker file that the page preloads, and that is still arriving when the map starts, is not requested again by each
// worker (#5131). A server of its own sends the file in pieces over about a second: a route of Playwright gives a body at
// once. (WebKit does not take a response without `Cache-Control` from the preload, so the page itself asks once more there.)
{
    let asked = 0;
    const server = http.createServer(async (q, r) => {
        const file = q.url.slice(1).replace(/[?#].*/, '');
        if (!file) return r.writeHead(200, {'content-type': 'text/html'}).end(`<!doctype html><link rel="preload" as="fetch" crossorigin href="/map-jr-gl-worker.js"><div id="map" style="height:300px"></div><script type="module">
            import {createMap} from '/map-jr-gl.js';
            const map = window.map = createMap('map', {style: {version: 8, sources: {}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#abc'}}]}, renderer: 'worker', initialView: {center: [0, 0], zoom: 1}});
        </script>`);
        const url = new URL(`../dist/${path.basename(file)}`, import.meta.url);
        if (!existsSync(url)) return r.writeHead(404).end();
        const body = readFile(url);
        r.writeHead(200, {'content-type': 'text/javascript', 'content-length': body.length});
        if (file === 'map-jr-gl-worker.js') {
            asked++;
            for (let i = 0; i < 10; i++) { r.write(body.subarray(i * body.length / 10, (i + 1) * body.length / 10)); await new Promise(res => setTimeout(res, 100)); }
        }
        r.end(file === 'map-jr-gl-worker.js' ? undefined : body);
    });
    await new Promise(res => server.listen(0, res));
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    await page.goto(`http://localhost:${server.address().port}/`);
    const ok = await page.waitForFunction(() => window.map?.state.get().loaded, null, {timeout: 30000}).then(() => true, () => false);
    const renderer = ok ? await page.evaluate(() => window.map.state.get().renderer) : 'did not load';
    check('start-up (a preload link for the worker file that is still arriving): no worker requests the file again', ok && renderer === 'worker' && asked <= (browserName === 'webkit' ? 2 : 1), `renderer=${renderer} requests=${asked}`);
    await page.close();
    server.close();
}
// A worker file that takes 9 s on the URL path (the blob worker fails under the policy): the map still starts the
// worker, because the timer of a worker from its URL is longer than the 8 s of a blob worker (#689).
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    const warnings = [], engine = [];
    page.on('console', m => { if (m.type() === 'warning' && /E22148/.test(m.text())) warnings.push(m.text()); });
    page.on('request', r => { if (/map-jr-gl-engine-entry/.test(r.url())) engine.push(r.url()); });
    await page.route(u => u.pathname === '/', async r => {
        const res = await r.fetch();
        await r.fulfill({response: res, headers: {...res.headers(), 'content-security-policy': "worker-src 'self'"}});
    });
    await page.route(u => /map-jr-gl-worker\.js$/.test(u.pathname), async r => { await new Promise(res => setTimeout(res, 9000)); await r.continue().catch(() => {}); });
    await page.goto(base);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 60000}).then(() => true, () => false);
    const renderer = ok ? await page.evaluate(() => window.map.renderer) : 'did not load';
    check('worker file delayed 9 s on the URL path: the map keeps the worker renderer and does not warn', ok && renderer === 'worker' && !warnings.length && !engine.length, `renderer=${renderer} warnings=${warnings.length} engineRequests=${engine.length}`);
    await page.close();
}
// A policy without blob: workers: each blob worker fails and starts from the URL (#325).
// (The demo server sends no-store, so each start-up worker requests the file, plus the one fetch for the blob.)
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    let asked = 0, blocked = 0;
    page.on('request', r => { if (/map-jr-gl-worker\.js$/.test(r.url())) asked++; });
    page.on('console', m => { if (m.type() === 'error' && /blob:/.test(m.text())) blocked++; });
    await page.route(u => u.pathname === '/', async r => {
        const res = await r.fetch();
        await r.fulfill({response: res, headers: {...res.headers(), 'content-security-policy': "worker-src 'self'"}});
    });
    await page.goto(base);
    const ok = await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000}).then(() => true, () => false);
    const renderer = ok ? await page.evaluate(() => window.map.renderer) : 'did not load';
    // The start-up workers are the tile workers (src/page/loader.ts: max(1, min(4, cores - 2))) and the engine worker.
    const cores = await page.evaluate(() => navigator.hardwareConcurrency || 4);
    const workers = Math.max(1, Math.min(4, cores - 2)) + 1;
    check('start-up under worker-src \'self\': one error at most per start-up worker, and one request more than the workers', ok && renderer === 'worker' && asked <= workers + 1 && blocked <= workers, `renderer=${renderer} cores=${cores} requests=${asked} errors=${blocked}`);
    await page.close();
}
// A blob URL of a worker is never revoked while a worker still loads it, and a map made after the revoke starts (#782).
// The page shortens the 10 s timers to 0 ms and records each blob URL that is revoked before its worker answered.
{
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
        const st = window.setTimeout, W = window.Worker, revoke = URL.revokeObjectURL, loading = new Map();
        window.setTimeout = (f, ms, ...a) => st(f, ms === 10000 ? 0 : ms, ...a);
        window.early = [];
        window.Worker = class extends W {
            constructor(u, o) {
                super(u, o);
                const k = String(u);
                if (!k.startsWith('blob:')) return;
                loading.set(k, (loading.get(k) ?? 0) + 1);
                let once = false; const done = () => { if (!once) { once = true; loading.set(k, loading.get(k) - 1); } };
                this.addEventListener('message', done); this.addEventListener('error', done);
            }
        };
        URL.revokeObjectURL = u => { if (loading.get(u) > 0) window.early.push(u); revoke.call(URL, u); };
    });
    await page.goto(`http://localhost:${port}/style.json`);
    const result = await page.evaluate(async () => {
        const {Map} = await import('/dist/map-jr-gl-maplibre-compat.js');
        const make = () => new Promise(res => {
            const el = document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'}));
            const m = new Map({container: el, attributionControl: false, style: {version: 8, sources: {}, layers: []}});
            m.on('load', () => res(m.renderer)); setTimeout(() => res('no load'), 20000);
        });
        const first = await make();
        await new Promise(r => setTimeout(r, 200));
        return {first, second: await make(), early: window.early.length};
    });
    check('worker blob URL: not revoked while a worker loads it, and a map made after the revoke starts', result.first === 'worker' && result.second === 'worker' && !result.early && !errors.length, `${JSON.stringify(result)} errors=${errors.join(' | ')}`);
    await page.close();
}
// The parts of the worker (#79): a GeoJSON style loads map-jr-gl-worker-geojson.js and draws its data with the default
// URLs, with a plain workerUrl, with a workerUrl that is a blob: URL (the parts come from next to the module), and in
// <map-jr>. (The requests of a worker are seen in Chromium only, so the files are not checked here: the drawn color is.)
for (const how of ['default URLs', 'plain workerUrl', 'blob: workerUrl', '<map-jr> element']) {
    const page = await browser.newPage({viewport: {width: 800, height: 500}}), pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));
    try {
        await page.goto(`http://localhost:${port}/style.json`);
        const r = await page.evaluate(async how => {
            const errors = [], warnings = [], warn = console.warn;
            console.warn = (...a) => { warnings.push(a.join(' ')); warn(...a); };
            const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-30, -30], [30, -30], [30, 30], [-30, 30], [-30, -30]]]}};
            const style = {version: 8, sources: {sq: {type: 'geojson', data: square}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#f00'}}, {id: 'sq', type: 'fill', source: 'sq', paint: {'fill-color': '#00f'}}]};
            const el = document.body.appendChild(Object.assign(document.createElement(how === '<map-jr> element' ? 'map-jr' : 'div'), {style: 'display:block;width:200px;height:150px'}));
            let host;
            if (how === '<map-jr> element') {
                await import('/dist/element.js');
                el.addEventListener('map-error', e => errors.push(e.detail?.message ?? String(e.detail)));
                el.initialView = {center: [0, 0], zoom: 1}; el.attribution = false; el.mapStyle = style;
                for (let i = 0; i < 50 && !el.map; i++) await new Promise(r => setTimeout(r, 100));
                host = el.map;
            } else {
                const lib = await import('/dist/map-jr-gl.js');
                if (how === 'plain workerUrl') lib.configure({workerUrl: '/dist/map-jr-gl-worker.js'});
                if (how === 'blob: workerUrl') lib.configure({workerUrl: URL.createObjectURL(await (await fetch('/dist/map-jr-gl-worker.js')).blob())});
                host = lib.createMap(el, {style, initialView: {center: [0, 0], zoom: 1}, attribution: false, onError: e => errors.push(e.message)});
            }
            if (!host) return {idle: false, errors, warnings};
            // subscribe() calls only at a change, so a map that is idle already (the element is polled for above) counts at once.
            const idle = host.state.get().idle || await new Promise(r => { host.state.subscribe(s => s.idle, v => v && r(true)); setTimeout(() => r(false), 15000); });
            const b = await host.toBlob(), bmp = await createImageBitmap(b), c = Object.assign(document.createElement('canvas'), {width: bmp.width, height: bmp.height}), g = c.getContext('2d');
            g.drawImage(bmp, 0, 0);
            const centre = Array.from(g.getImageData(bmp.width >> 1, bmp.height >> 1, 1, 1).data), renderer = host.renderer;
            el.remove();
            return {idle, centre, renderer, errors, warnings: warnings.filter(w => w.includes('[map-jr-gl]'))};
        }, how);
        check(`parts of the worker (#79), ${how}: a GeoJSON source draws, with no error or warning`,
            r.idle && r.centre?.[2] > 200 && r.centre[0] < 50 && !r.errors.length && !r.warnings.length && !pageErrors.length, JSON.stringify({...r, pageErrors}));
    } catch (e) { check(`parts of the worker (#79), ${how}: the test was completed`, false, String(e.message).split('\n')[0]); }
    await page.close();
}
// A part of the worker loads once for the page, in parallel with the worker file (#79): two maps on a page with two
// tile workers request map-jr-gl-worker-geojson.js once, and the request starts before the worker file has arrived (the
// route holds the worker file for 1.5 s). (The requests of a worker are seen in Chromium.)
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    const parts = [];
    let workerDone = 0;
    page.context().on('request', r => { if (/map-jr-gl-worker-geojson\.js/.test(r.url())) parts.push(Date.now()); });
    await page.route(/map-jr-gl-worker\.js$/, async r => { await new Promise(res => setTimeout(res, 1500)); workerDone ||= Date.now(); r.continue().catch(() => {}); });
    await page.goto(`http://localhost:${port}/style.json`);
    const r = await page.evaluate(async () => {
        const lib = await import('/dist/map-jr-gl.js'), errors = [];
        lib.configure({tileWorkers: 2});
        const style = {version: 8, sources: {sq: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'sq', type: 'circle', source: 'sq'}]};
        const hosts = [0, 1].map(() => lib.createMap(document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'})), {style, attribution: false, onError: e => errors.push(e.message)}));
        const idle = await Promise.all(hosts.map(h => new Promise(res => { h.state.subscribe(s => s.idle, v => v && res(true)); setTimeout(() => res(false), 15000); })));
        return {idle, errors};
    });
    check('parts of the worker (#79): two maps with two tile workers request the GeoJSON part once, before the worker file has arrived',
        r.idle.every(Boolean) && !r.errors.length && parts.length === 1 && workerDone > 0 && parts[0] < workerDone, JSON.stringify({...r, requests: parts.length, startedBeforeWorker: workerDone - parts[0]}));
    await page.close();
}
// A style that comes later (`update` with a new style, which is `setStyle` in the map) is prefetched too (#1856): a map
// that starts with a background style and then gets a GeoJSON source, with two tile workers, makes one request of the part.
{
    const page = await browser.newPage({viewport: {width: 800, height: 500}});
    const parts = [];
    page.context().on('request', r => { if (/map-jr-gl-worker-geojson\.js/.test(r.url())) parts.push(Date.now()); });
    await page.goto(`http://localhost:${port}/style.json`);
    const r = await page.evaluate(async () => {
        const lib = await import('/dist/map-jr-gl.js'), errors = [];
        lib.configure({tileWorkers: 2});
        const bg = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#eee'}}]};
        const gj = {version: 8, sources: {sq: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}}, layers: [{id: 'sq', type: 'circle', source: 'sq'}]};
        const host = lib.createMap(document.body.appendChild(Object.assign(document.createElement('div'), {style: 'width:200px;height:150px'})), {style: bg, attribution: false, onError: e => errors.push(e.message)});
        const idle = () => new Promise(res => { host.state.subscribe(s => s.idle, v => v && res(true)); setTimeout(() => res(false), 15000); });
        await idle();
        // The state may be `idle` before and after the update with no change in between, so the wait is for the tiles of
        // the new source (`sourcedata` with `isSourceLoaded`), and then for `idle` to be true.
        const loaded = new Promise(res => { host.listen('sourcedata', e => { if (e.sourceId === 'sq' && e.isSourceLoaded) res(true); }); setTimeout(() => res(false), 15000); });
        host.update({style: gj, attribution: false});
        const drawn = await loaded;
        const ok = drawn && (host.state.get().idle || await idle());
        return {idle: !!ok, errors};
    });
    await new Promise(res => setTimeout(res, 300));
    check('parts of the worker (#1856): a GeoJSON style set later with two tile workers requests the part once, from the page', r.idle && !r.errors.length && parts.length === 1, JSON.stringify({...r, requests: parts.length}));
    await page.close();
}
// The .js and .compat.js forms of the examples run as they are written: each is the module script of a bare page with
// <div id="map"> and an import map, and reaches idle with no page error (#1156). The route appends only
// `window.map = map` so that the test can read the map, and for a .compat.js form a listener that records the first
// `idle` event. A sample of `loaded()` can miss it: it is false from a `jumpTo` until the map has drawn it, and
// animation.compat.js calls `jumpTo` in each frame (#5104). No compat example awaits at its top level, so the listener
// is added before the map can send the event.
// (The example `plugins` imports deck.gl, which is not a package of the project: its forms run on the harness page when
// `node test/conformance/plugins.mjs` has installed it, and plugins.mjs --main runs the plugins; #267.)
const otherPackages = /^plugins\./;
// The examples `polar-map` and `three` import proj4 and three, development dependencies. The import maps name each as a data: URL of its bundle.
const bundled = async name => (await import('esbuild')).build({entryPoints: [name], absWorkingDir: path.resolve(import.meta.dirname, '..'), bundle: true, minify: true, format: 'esm', write: false, logLevel: 'silent'})
    .then(result => 'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'));
const [proj4, three] = await Promise.all(['proj4', 'three'].map(bundled));
{
    const {readdirSync, readFileSync} = await import('node:fs');
    const imports = {'@map-jr/map-jr-gl': '/dist/map-jr-gl.js', '@map-jr/map-jr-gl/maplibre-compat': '/dist/map-jr-gl-maplibre-compat.js', '@map-jr/map-jr-gl/controls': '/dist/controls.js', proj4, three};
    for (const file of readdirSync(new URL('../examples/', import.meta.url)).filter(f => f.endsWith('.js') && !otherPackages.test(f)).sort()) {
        const page = await browser.newPage({viewport: {width: 800, height: 600}}), errors = [], requests = watchRequests(page);
        page.on('pageerror', e => errors.push(e.message));
        const compat = file.endsWith('.compat.js');
        const appended = `\nwindow.map = map;\n${compat ? "map.once('idle', () => { window.mapIdle = true; });\n" : ''}`;
        await page.route(`**/example-page/${file}`, r => r.fulfill({contentType: 'text/javascript', body: readFileSync(new URL(`../examples/${file}`, import.meta.url), 'utf8') + appended}));
        await page.route('**/example-page/', r => r.fulfill({contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><script type="importmap">${JSON.stringify({imports})}</script><div id="map" style="height: 500px"></div><script type="module" src="./${file}"></script>`}));
        await page.goto(`http://localhost:${port}/example-page/`);
        const {ok, detail} = await waitIdle(page, requests, compat => compat ? window.mapIdle : window.map?.state.get().idle, compat);
        check(`example ${file} runs as written on a bare page and reaches idle`, ok && !errors.length, `idle=${ok} errors=${errors.join(' | ')} ${detail}`);
        await page.close();
    }
}
// The <map-jr> forms (.html) and the Svelte forms (.svelte) of the examples run too, and reach idle with no page error
// (#1115). A <map-jr> form is the page itself, with an import map put after its <meta charset>. A Svelte form is
// compiled with svelte/compiler and bundled with esbuild into a page that mounts it in <body>; its imports of the
// entry go to examples/harness/svelte.js, which keeps the map that the attachment makes. The Vue, Nuxt and React forms
// are only compiled (test/examples.mjs): running them needs an application of each framework.
{
    const {readdirSync, readFileSync} = await import('node:fs');
    const {build} = await import('esbuild'), {compile} = await import('svelte/compiler');
    const root = path.resolve(import.meta.dirname, '..'), dir = path.join(root, 'examples');
    const imports = {'@map-jr/map-jr-gl': '/dist/map-jr-gl.js', '@map-jr/map-jr-gl/maplibre-compat': '/dist/map-jr-gl-maplibre-compat.js', '@map-jr/map-jr-gl/controls': '/dist/controls.js', '@map-jr/map-jr-gl/element': '/dist/element.js', '@map-jr/map-jr-gl/svelte': '/dist/svelte.js', proj4, three};
    const importMap = `<script type="importmap">${JSON.stringify({imports})}</script>`, shim = path.join(dir, 'harness/svelte.js');
    const svelte = {
        name: 'svelte-examples',
        setup(b) {
            b.onResolve({filter: /^@map-jr\/map-jr-gl\/svelte$/}, args => args.importer.endsWith('.svelte') ? {path: shim} : {path: args.path, external: true});
            b.onResolve({filter: /^@map-jr\//}, args => ({path: args.path, external: true}));
            b.onLoad({filter: /\.svelte$/}, args => ({contents: compile(readFileSync(args.path, 'utf8'), {filename: args.path, generate: 'client', css: 'injected'}).js.code, loader: 'js', resolveDir: path.dirname(args.path)}));
        },
    };
    const files = readdirSync(dir).filter(f => ((f.endsWith('.html') && f !== 'run.html') || f.endsWith('.svelte')) && !otherPackages.test(f)).sort();
    for (const file of files) {
        let body;
        if (file.endsWith('.html')) {
            // The import map goes before the first script, so it follows the charset meta tag in any spelling, or else the opening of <head>.
            const html = readFileSync(path.join(dir, file), 'utf8'), anchor = /<meta\s+charset\s*=\s*["']?utf-8["']?\s*\/?>|<head(\s[^>]*)?>/i;
            if (!anchor.test(html)) throw new Error(`example ${file}: no <meta charset> or <head> to insert the import map after`);
            body = html.replace(anchor, m => m + importMap);
        }
        else {
            const entry = `import {mount, flushSync} from 'svelte'; import App from ${JSON.stringify(path.join(dir, file))}; import {made} from ${JSON.stringify(shim)};\nmount(App, {target: document.body}); flushSync(); window.map = made[0];`;
            const result = await build({stdin: {contents: entry, resolveDir: root, loader: 'js'}, bundle: true, format: 'esm', write: false, plugins: [svelte], logLevel: 'silent'});
            body = `<!doctype html><meta charset="utf-8">${importMap}<script type="module">${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>`;
        }
        const page = await browser.newPage({viewport: {width: 800, height: 600}}), errors = [], requests = watchRequests(page);
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/example-page/', r => r.fulfill({contentType: 'text/html', body}));
        await page.goto(`http://localhost:${port}/example-page/`);
        const {ok, detail} = await waitIdle(page, requests, () => (window.map ?? document.querySelector('map-jr')?.map)?.state.get().idle, null);
        // The line of text below the map, where the example has one, says what the map does.
        // The line can be written by a query that answers after idle (route-profile reads the elevation of tiles), so the
        // check waits up to 30 s for text where the example has a <p> (#4658).
        if (await page.evaluate(() => !!document.querySelector('p'))) await page.waitForFunction(() => document.querySelector('p')?.textContent?.trim(), null, {timeout: 30000, polling: 100}).catch(() => {});
        const text = await page.evaluate(() => document.querySelector('p')?.textContent ?? 'none');
        check(`example ${file} runs as written and reaches idle`, ok && !errors.length && text.trim() !== '', `idle=${ok} text="${text}" errors=${errors.join(' | ')} ${detail}`);
        if (file === 'color-scheme.html') {
            // The scheme that the button sets stays when the element sends its next description.
            await page.click('button[aria-label="Use dark colors"]');
            const dark = await page.waitForFunction(() => document.querySelector('.map-jr-dark'), null, {timeout: 5000}).then(() => true, () => false);
            await page.evaluate(() => { document.querySelector('map-jr').attribution = {compact: false}; });
            await page.waitForTimeout(500);
            const stays = await page.evaluate(() => !!document.querySelector('.map-jr-dark'));
            check('example color-scheme.html: the dark scheme of the button stays after another property changes', dark && stays, `dark=${dark} stays=${stays}`);
        }
        await page.close();
    }
}
// A page that only imports `@map-jr/map-jr-gl/element`, built with esbuild and with Vite against the built package,
// defines <map-jr> in the browser (#1256; `pnpm test:package` runs the same builds in Node against the tarball).
{
    const root = path.resolve(import.meta.dirname, '..');
    const dirs = await buildElementPages(root, path.join(root, '.cache/loading-element'));
    for (const [name, dir] of Object.entries(dirs)) {
        const page = await browser.newPage();
        await page.route(`**/element-page-${name}/**`, r => {
            const file = path.join(dir, new URL(r.request().url()).pathname.split(`/element-page-${name}/`)[1] || 'element.html');
            if (!file.startsWith(dir) || !existsSync(file)) return r.fulfill({status: 404});
            return r.fulfill({contentType: file.endsWith('.html') ? 'text/html' : 'text/javascript', body: readFile(file)});
        });
        await page.goto(`http://localhost:${port}/element-page-${name}/element.html`);
        const defined = await page.evaluate(() => Promise.race([customElements.whenDefined('map-jr').then(() => true), new Promise(r => setTimeout(() => r(false), 5000))]));
        check(`element: a page that only imports @map-jr/map-jr-gl/element, built with ${name}, defines <map-jr>`, defined);
        await page.close();
    }
}
// The benchmark page reports a page script that does not run (#3175): with demo/bench.mjs blocked, broken or silent,
// the page sets window.benchError and says so in its status. (The silent case waits for the 15 s timer of the page.)
for (const [name, handle, expected] of [
    ['a blocked script', r => r.abort(), /did not load/],
    ['a syntax error', r => r.fulfill({contentType: 'text/javascript', body: 'import {'}), /\S/],
    ['a script that never starts', r => r.fulfill({contentType: 'text/javascript', body: ''}), /did not run/],
]) {
    const page = await browser.newPage();
    await page.route('**/demo/bench.mjs', handle);
    await page.goto(`http://localhost:${port}/bench`);
    const got = await page.waitForFunction(() => window.benchError, null, {timeout: 20000}).then(h => h.jsonValue(), () => null);
    const status = await page.textContent('#status');
    check(`bench page: ${name} sets benchError and the status`, !!got && expected.test(got) && status.startsWith('Error: '), `(${got}; status ${status})`);
    await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
