// Runs the example pages of MapLibre GL JS (the pages of its documentation) two times: with MapLibre GL JS, and with
// this library in its place. For each page it records the errors and how much the two images differ.
//   node test/conformance/examples.mjs [out-dir] [--filter=<regex of the page name without .html>] [--write]      (--write puts the results in docs/ecosystem.md)
//   --again uses the images and errors of the last run (to write the results again without a browser).
//   --renderer=main gives each map of this library `renderer: 'main'` (custom layers need it); --write is then ignored.
// The pages come from the checkout of maplibre/maplibre-gl-js at .cache/maplibre-gl-js, which the tool clones when it is
// missing. The comparison of the images runs in the browser (canvas), so the tool needs nothing besides Playwright.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {launch} from '../launch.mjs';
import {examplesBlock} from './report.mjs';
import {ensureCheckout} from './maplibre-checkout.mjs';

const known = /^--(filter|renderer)=|^--(write|again)$/;
const bad = process.argv.slice(2).filter(a => a.startsWith('-') && !known.test(a));
if (bad.length) {
    const usage = readFileSync(import.meta.filename, 'utf8').split('\n').slice(2, 5).map(l => l.replace(/^\/\/ ?/, '')).join('\n');
    console.log(`${/^(--help|-h)$/.test(bad[0]) ? '' : `Unknown option ${bad[0]}.\n`}${usage}`);
    process.exit(/^(--help|-h)$/.test(bad[0]) ? 0 : 1);
}

const root = path.resolve(import.meta.dirname, '../..'), pages = path.join(ensureCheckout(), 'test/examples');
const out = process.argv.slice(2).find(a => !a.startsWith('--')) ?? path.join(root, '.cache/examples');
const filter = new RegExp(process.argv.find(a => a.startsWith('--filter='))?.slice(9) ?? '');
const renderer = process.argv.find(a => a.startsWith('--renderer='))?.slice(11);
mkdirSync(out, {recursive: true});

// One server for the two variants of each page. A page imports `../../dist/maplibre-gl-dev.mjs`; that import goes to
// MapLibre GL JS (with its worker) or to this library. The style sheet of MapLibre is left out for this library,
// which brings its own styles.
const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png'};
const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
    const send = (body, type) => { res.writeHead(200, {'content-type': type, 'access-control-allow-origin': '*'}); res.end(body); };
    try {
        const page = /^\/(maplibre|mapjr)\/test\/examples\/([\w-]+\.html)$/.exec(p);
        if (page) {
            let html = readFileSync(path.join(pages, page[2]), 'utf8');
            if (page[1] === 'mapjr') html = html.replace(/<link[^>]*maplibre-gl\.css[^>]*>/g, '');
            return send(html, 'text/html');
        }
        // (The map of the page is kept in `window.shownMap`, so that the runner can wait until it has loaded.)
        const keep = (lib, options = 'options') => `import * as lib from '${lib}';\nexport * from '${lib}';\nexport class Map extends lib.Map { constructor(options) { super(${options}); window.shownMap = this; } }\n`;
        if (p === '/maplibre/dist/maplibre-gl-dev.mjs') return send(keep('/ml/maplibre-gl.mjs') + `lib.setWorkerUrl('/ml/maplibre-gl-worker.mjs');`, 'text/javascript');
        if (p === '/mapjr/dist/maplibre-gl-dev.mjs') return send(keep('/dist/map-jr-gl-maplibre-compat.js', renderer ? `{renderer: '${renderer}', ...options}` : undefined) + `export {default} from '/dist/map-jr-gl-maplibre-compat.js';`, 'text/javascript');
        const file = p.startsWith('/ml/') ? path.join(root, 'node_modules/maplibre-gl/dist', p.slice(4)) : p.startsWith('/dist/') ? path.join(root, p)
            : /^\/(maplibre|mapjr)\/dist\/maplibre-gl\.css$/.test(p) ? path.join(root, 'node_modules/maplibre-gl/dist/maplibre-gl.css')
            : path.join(root, '.cache/maplibre-gl-js', p.replace(/^\/(maplibre|mapjr)\//, '')); // other files of the repository that a page uses
        send(readFileSync(file), types[path.extname(file)] ?? 'application/octet-stream');
    } catch { res.writeHead(404, {'access-control-allow-origin': '*'}); res.end(); }
}).listen(0);
const origin = `http://localhost:${server.address().port}`;

const names = readdirSync(pages).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5)).filter(n => filter.test(n)); // the filter sees the name without ".html"
const again = process.argv.includes('--again');
const browser = again ? null : await launch(), rows = again ? JSON.parse(readFileSync(path.join(out, 'result.json'), 'utf8')) : [], queue = again ? [] : [...names];
/** Loads one variant of a page, waits until the network is quiet and the map has had time to draw, and takes an image. */
async function shoot(context, name, variant) {
    const page = await context.newPage(), errors = [];
    let wait;
    page.on('pageerror', e => errors.push(String(e.message).split('\n')[0]));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/.test(m.text())) errors.push(m.text().split('\n')[0]); });
    const file = path.join(out, `${name}-${variant}.png`);
    try {
        // A page that asks random.org for numbers (add-live-realtime-data) gets the same numbers in both runs, so that
        // both images show the same place (#669).
        await page.route(/^https:\/\/(www\.)?random\.org\//, r => r.fulfill({status: 200, contentType: 'text/plain', headers: {'access-control-allow-origin': '*'}, body: '0.3141592654\n0.2718281828'}));
        await page.goto(`${origin}/${variant}/test/examples/${name}.html`, {waitUntil: 'load', timeout: 30000});
        await page.waitForLoadState('networkidle', {timeout: 15000}).catch(() => {});
        // The map has loaded, all its tiles are there and it does not move. The first wait (for a map that has loaded, or
        // whose camera moves, also by jumpTo) is long, because a map with terrain and a GeoJSON source can take 20 s to
        // load in software WebGL while the other context runs too, and an image taken before that shows flat terrain
        // (#2693). The second wait is short, because a page that animates the map never gets there: its image is taken
        // after that time limit. `wait` records a time limit that was reached.
        const until = (test, timeout) => page.waitForFunction(test, null, {timeout, polling: 250}).then(() => true, () => false);
        wait = !await until(() => {
            const m = window.shownMap, camera = m && JSON.stringify([m.getCenter(), m.getZoom(), m.getBearing(), m.getPitch()]);
            const moved = window.shownCamera !== undefined && window.shownCamera !== camera;
            window.shownCamera = camera;
            return m && (moved || m.isMoving() || m.loaded() && m.areTilesLoaded());
        }, 60000) ? 'loading'
            : !await until(() => { const m = window.shownMap; return m.loaded() && m.areTilesLoaded() && !m.isMoving(); }, 20000) ? 'moving' : undefined;
        await page.waitForTimeout(2500);
        await page.screenshot({path: file});
    } catch (e) { errors.push('the page did not load: ' + String(e.message).split('\n')[0]); }
    await page.close();
    return {file: existsSync(file) ? file : null, errors: [...new Set(errors)], wait};
}
if (browser) await Promise.all(Array.from({length: 2}, async () => {
    const context = await browser.newContext({viewport: {width: 800, height: 500}});
    for (let name; (name = queue.shift());) {
        const theirs = await shoot(context, name, 'maplibre'), ours = await shoot(context, name, 'mapjr');
        rows.push({name, theirs, ours});
    }
    await context.close();
}));
server.close();

// The share of pixels that differ clearly between the two images of a page, in percent with one decimal, or null when an
// image cannot be read or the sizes differ. A pixel differs when the gray value (ITU-R 601, as Pillow's "L") of the
// difference of its channels is above 40. The browser decodes the images, so the tool needs no image library.
const both = rows.filter(r => r.theirs.file && r.ours.file);
async function compare(pairs) {
    if (!pairs.length) return [];
    const b = browser ?? await launch(), page = await b.newPage(), out = [];
    // One call for each pair, so that a large run does not pass one huge message to the browser, and a failure gives null for its pair only.
    const run = async ([x, y]) => {
        const read = async base64 => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + base64)).blob());
            const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d');
            c.drawImage(bmp, 0, 0);
            return c.getImageData(0, 0, bmp.width, bmp.height);
        };
        const p = await read(x), q = await read(y);
        if (p.width !== q.width || p.height !== q.height) return null;
        let n = 0;
        for (let i = 0; i < p.data.length; i += 4) {
            const l = (Math.abs(p.data[i] - q.data[i]) * 19595 + Math.abs(p.data[i + 1] - q.data[i + 1]) * 38470 + Math.abs(p.data[i + 2] - q.data[i + 2]) * 7471 + 0x8000) >> 16;
            if (l > 40) n++;
        }
        return Math.round(1000 * n / (p.width * p.height)) / 10;
    };
    try {
        for (const [x, y] of pairs) out.push(await page.evaluate(run, [readFileSync(x).toString('base64'), readFileSync(y).toString('base64')]).catch(() => null));
    } finally { await page.close(); if (!browser) await b.close(); }
    return out;
}
const diffs = await compare(both.map(r => [r.theirs.file, r.ours.file]));
await browser?.close();
both.forEach((r, i) => { r.diff = diffs[i]; });
rows.sort((a, b) => a.name < b.name ? -1 : 1);
// A page works when this library gives no error that MapLibre does not give, and the images are near to each other.
const LIMIT = 12;
for (const r of rows) {
    // (The two libraries word the same error differently, so the numbers of errors are compared, not their texts.)
    r.newErrors = r.ours.errors.length > r.theirs.errors.length ? r.ours.errors.filter(e => !r.theirs.errors.includes(e)) : [];
    r.state = r.theirs.errors.length && !r.theirs.file ? 'not run' : r.newErrors.length ? 'error' : r.diff === undefined || r.diff === null ? 'no image' : r.diff > LIMIT ? 'differs' : 'works';
}
writeFileSync(path.join(out, 'result.json'), JSON.stringify(rows, null, 1));
const count = s => rows.filter(r => r.state === s).length;
console.log(`${rows.length} example pages: ${count('works')} work, ${count('differs')} draw a different image, ${count('error')} give an error, ${count('no image') + count('not run')} were not compared`);
// (A page whose image was taken at a time limit says which map was still loading or moving: its image can be incomplete.)
const late = r => [['MapLibre', r.theirs.wait], ['map-jr', r.ours.wait]].filter(([, w]) => w).map(([who, w]) => `(${who} still ${w}) `).join('');
for (const r of rows.filter(r => r.state !== 'works')) console.log(`${r.state.padEnd(8)} ${r.name} ${r.diff ?? ''}${r.diff != null ? '% ' : ''}${late(r)}${r.newErrors[0]?.slice(0, 140) ?? ''}`);

if (process.argv.includes('--write') && !process.argv.some(a => a.startsWith('--filter=')) && !renderer) {
    const file = path.join(root, 'docs/ecosystem.md'), doc = readFileSync(file, 'utf8'), block = examplesBlock(rows, LIMIT);
    writeFileSync(file, doc.includes('<!-- examples:start -->') ? doc.replace(/<!-- examples:start -->[\s\S]*<!-- examples:end -->/, block) : doc.replace('## What is missing most often', block + '\n\n## What is missing most often'));
}
