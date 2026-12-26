// Runs the example pages of MapLibre GL JS (the pages of its documentation) two times: with MapLibre GL JS, and with
// this library in its place. For each page it records the errors and how much the two images differ.
//   node test/conformance/examples.mjs [out-dir] [--filter=<regex of the page name without .html>] [--write] [--fail=<regex of a URL>] [--abort=<regex of a URL>]      (--write puts the results in docs/ecosystem.md)
//   --fail answers the requests whose URL matches with status 404, and --abort aborts them (to check that a failed request is recorded).
//   --again uses the images and errors of the last run (to write the results again without a browser).
//   --renderer=main gives each map of this library `renderer: 'main'` (custom layers need it); --write is then ignored.
// The pages come from the checkout of maplibre/maplibre-gl-js at .cache/maplibre-gl-js, which the tool clones when it is
// missing. The comparison of the images runs in the browser (canvas), so the tool needs nothing besides Playwright.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {launch} from '../launch.mjs';
import {solidPNG} from '../png.mjs';
import {examplesBlock} from './report.mjs';
import {ensureCheckout} from './maplibre-checkout.mjs';
import {withoutGlyph404} from './glyph-404.mjs';

const known = /^--(filter|renderer|fail|abort)=|^--(write|again)$/;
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
const failUrl = process.argv.find(a => a.startsWith('--fail='))?.slice(7), abortUrl = process.argv.find(a => a.startsWith('--abort='))?.slice(8);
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
        // MapLibre GL JS gets its default attribution without its own credit, a link to maplibre.org, and no logo, because
        // this library adds neither (decisions of #4572 and "no logo" in docs/development/maplibre-behavior.md). The default
        // stays compact, and the credits of the sources and of a page's own `attributionControl` stay as they are.
        if (p === '/maplibre/dist/maplibre-gl-dev.mjs') return send(keep('/ml/maplibre-gl.mjs', '{attributionControl: {compact: true}, ...options, maplibreLogo: false}') + `lib.setWorkerUrl('/ml/maplibre-gl-worker.mjs');`, 'text/javascript');
        if (p === '/mapjr/dist/maplibre-gl-dev.mjs') return send(keep('/dist/map-jr-gl-maplibre-compat.js', renderer ? `{renderer: '${renderer}', ...options}` : undefined) + `export {default} from '/dist/map-jr-gl-maplibre-compat.js';`, 'text/javascript');
        const file = p.startsWith('/ml/') ? path.join(root, 'node_modules/maplibre-gl/dist', p.slice(4)) : p.startsWith('/dist/') ? path.join(root, p)
            : /^\/(maplibre|mapjr)\/dist\/maplibre-gl\.css$/.test(p) ? path.join(root, 'node_modules/maplibre-gl/dist/maplibre-gl.css')
            : path.join(root, '.cache/maplibre-gl-js', p.replace(/^\/(maplibre|mapjr)\//, '')); // other files of the repository that a page uses
        send(readFileSync(file), types[path.extname(file)] ?? 'application/octet-stream');
    } catch { res.writeHead(404, {'access-control-allow-origin': '*'}); res.end(); }
}).listen(0);
const origin = `http://localhost:${server.address().port}`;

const names = readdirSync(pages).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5)).filter(n => filter.test(n)); // the filter sees the name without ".html"
/** Pages that turn the camera by the timestamp that `requestAnimationFrame` passes (`rotateTo(timestamp / 100 % 360)`). */
const fixedClock = new Set(['animate-map-camera-around-a-point']);
/** Pages that move their data in each frame: the name of the function that does it, and the number of its frames in both libraries. */
const animated = {'update-geojson-polygons': ['animate', 60]};
/** Pages whose 3D tiles model draws some seconds after the map is at rest (see the wait before the capture). */
const streams = new Set(['raycast-3d-tiles-using-threejs']);
const again = process.argv.includes('--again');
const browser = again ? null : await launch(), rows = again ? JSON.parse(readFileSync(path.join(out, 'result.json'), 'utf8')) : [], queue = again ? [] : [...names];
/** Loads one variant of a page, waits until the network is quiet and the map has had time to draw, and takes an image. */
async function shoot(context, name, variant) {
    const page = await context.newPage(), errors = [];
    let wait, glyphs;
    page.on('pageerror', e => errors.push(String(e.message).split('\n')[0]));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|favicon/.test(m.text())) errors.push(m.text().split('\n')[0]); });
    // A request for data (not the page, its scripts and styles) that fails or is answered with status 400 or more is an
    // error, because the image then shows a map without that data (#2274). A request that the page cancels itself
    // (net::ERR_ABORTED, as when a map drops the tiles of a view that it has left) is not one, and neither is the icon.
    const isData = r => !['document', 'script', 'stylesheet', 'font'].includes(r.resourceType()) && !/\/favicon\.ico$/.test(r.url());
    page.on('requestfailed', r => { if (isData(r) && !/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(`request failed (${r.failure()?.errorText}): ${r.url().slice(0, 120)}`); });
    page.on('response', r => { if (r.status() >= 400 && isData(r.request())) errors.push({status: r.status(), url: r.url(), text: `request answered ${r.status()}: ${r.url().slice(0, 120)}`}); });
    const file = path.join(out, `${name}-${variant}.png`);
    try {
        if (failUrl) await page.route(new RegExp(failUrl), r => r.fulfill({status: 404, headers: {'access-control-allow-origin': '*'}}));
        if (abortUrl) await page.route(new RegExp(abortUrl), r => r.abort());
        // A page that asks random.org for numbers (add-live-realtime-data) gets the same numbers in both runs, so that
        // both images show the same place (#669).
        await page.route(/^https:\/\/(www\.)?random\.org\//, r => r.fulfill({status: 200, contentType: 'text/plain', headers: {'access-control-allow-origin': '*'}, body: '0.3141592654\n0.2718281828'}));
        // The random photos of picsum.photos (add-custom-icons-with-markers) are one color in both runs.
        await page.route(/^https:\/\/([\w-]+\.)?picsum\.photos\//, r => r.fulfill({status: 200, contentType: 'image/png', headers: {'access-control-allow-origin': '*'}, body: solidPNG(60, [200, 40, 120])}));
        // `Math.random` gives a page the same numbers in both runs. Only the calls of the page itself get them, because MapLibre
        // GL JS calls it too and would change which number the page gets.
        await page.addInitScript(() => {
            const random = Math.random;
            let seed = 1;
            Math.random = () => {
                const caller = new Error().stack.split('\n').find(l => l.includes('://'));
                if (!caller?.includes('/test/examples/')) return random();
                seed = Math.imul(seed, 48271) % 2147483647;
                return (seed >>> 0) / 4294967296;
            };
        });
        // The function of a page that moves its data in each frame stops at the same frame in both runs.
        if (animated[name]) await page.addInitScript(([fn, frames]) => {
            const raf = window.requestAnimationFrame.bind(window);
            window.framesLeft = frames;
            window.requestAnimationFrame = callback => callback.name !== fn ? raf(callback) : window.framesLeft-- > 0 ? raf(callback) : 0;
        }, animated[name]);
        // A page whose animation takes its camera from the timestamp of `requestAnimationFrame` is captured at one moment in
        // both libraries (#4152). Otherwise each library is captured at another bearing, because the two pages load and
        // wait for different times.
        if (fixedClock.has(name)) await page.addInitScript(time => {
            const raf = window.requestAnimationFrame.bind(window);
            window.requestAnimationFrame = callback => raf(() => callback(time));
        }, 20000);
        await page.goto(`${origin}/${variant}/test/examples/${name}.html`, {waitUntil: 'load', timeout: 30000});
        await page.waitForLoadState('networkidle', {timeout: 15000}).catch(() => {});
        // The map has loaded, all its tiles are there and it does not move. The first wait (for a map that has loaded, or
        // whose camera moves, also by jumpTo) is long, because a map with terrain and a GeoJSON source can take 20 s to
        // load in software WebGL while the other context runs too, and an image taken before that shows flat terrain
        // (#2693). The second wait is short, because a page that animates the map never gets there: its image is taken
        // after that time limit. `wait` records a time limit that was reached.
        const until = (test, timeout) => page.waitForFunction(test, null, {timeout, polling: 250}).then(() => true, () => false);
        if (animated[name] && !await until(() => window.framesLeft < 0, 60000)) errors.push('the animation of the page did not end');
        wait = !await until(() => {
            const m = window.shownMap, camera = m && JSON.stringify([m.getCenter(), m.getZoom(), m.getBearing(), m.getPitch()]);
            const moved = window.shownCamera !== undefined && window.shownCamera !== camera;
            window.shownCamera = camera;
            return m && (moved || m.isMoving() || m.loaded() && m.areTilesLoaded());
        }, 60000) ? 'loading'
            : !await until(() => { const m = window.shownMap; return m.loaded() && m.areTilesLoaded() && !m.isMoving(); }, 20000) ? 'moving' : undefined;
        await page.waitForTimeout(2500);
        // A page whose 3D tiles model streams in after the map has loaded (the model is not there 2.5 s after the map is at rest, and
        // the map reports no state for it) is captured when its image has changed from the first one and then stays the same
        // for two shots, 3 s apart (#4162). When that does not happen within 60 s, `wait` records 'drawing'.
        if (streams.has(name)) {
            const first = await page.screenshot();
            let last = first, same = 0;
            for (let i = 0; i < 20 && same < 2; i++) {
                await page.waitForTimeout(3000);
                const now = await page.screenshot();
                same = now.equals(last) && !now.equals(first) ? same + 1 : 0;
                last = now;
            }
            if (same < 2) wait ??= 'drawing';
        }
        await page.screenshot({path: file});
        glyphs = await page.evaluate(() => window.shownMap?.getStyle()?.glyphs);
    } catch (e) { errors.push('the page did not load: ' + String(e.message).split('\n')[0]); }
    await page.close();
    // (`counted` leaves out the 404 of one glyph file, which this library can ask for early; #5499.)
    const texts = list => [...new Set(list.map(e => e.text ?? e))];
    return {file: existsSync(file) ? file : null, errors: texts(errors), counted: texts(withoutGlyph404(errors, glyphs)), wait};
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

// For the two images of a page: `share`, the share of pixels that differ clearly, in percent with one decimal, and
// `cluster`, the size in pixels of the largest compact region that differs (see below). The result is null when an
// image cannot be read or the sizes differ. A pixel differs when the gray value (ITU-R 601, as Pillow's "L") of the
// difference of its channels is above 40. The browser decodes the images, so the tool needs no image library.
// A cluster is a group of touching blocks of 8 by 8 pixels in which at least half of the pixels differ. Text and thin
// lines that differ by a pixel or two (antialiasing, glyph shapes) leave no block that dense, and a missing icon, a
// fill or a layer that is drawn in another color does. The share alone cannot tell the two cases apart (#2802). The
// bottom 48 pixels are left out of the clusters, because the attribution and the logo of the two libraries differ on
// every page (the share still counts them).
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
        const B = 8, bw = Math.ceil(p.width / B), bh = Math.ceil(p.height / B), blocks = new Uint16Array(bw * bh);
        let n = 0;
        for (let i = 0; i < p.data.length; i += 4) {
            const l = (Math.abs(p.data[i] - q.data[i]) * 19595 + Math.abs(p.data[i + 1] - q.data[i + 1]) * 38470 + Math.abs(p.data[i + 2] - q.data[i + 2]) * 7471 + 0x8000) >> 16;
            if (l > 40) { n++; if (i / 4 / p.width < p.height - 48) blocks[(Math.floor(i / 4 / p.width / B)) * bw + Math.floor((i / 4 % p.width) / B)]++; }
        }
        // The largest group of touching dense blocks (flood fill, four neighbors), counted in differing pixels.
        const dense = i => blocks[i] >= B * B / 2, seen = new Uint8Array(bw * bh);
        let cluster = 0;
        for (let s = 0; s < blocks.length; s++) {
            if (seen[s] || !dense(s)) continue;
            let sum = 0;
            const stack = [s];
            seen[s] = 1;
            while (stack.length) {
                const i = stack.pop(), x = i % bw;
                sum += blocks[i];
                for (const j of [x > 0 ? i - 1 : -1, x < bw - 1 ? i + 1 : -1, i - bw, i + bw]) if (j >= 0 && j < blocks.length && !seen[j] && dense(j)) { seen[j] = 1; stack.push(j); }
            }
            cluster = Math.max(cluster, sum);
        }
        return {share: Math.round(1000 * n / (p.width * p.height)) / 10, cluster};
    };
    try {
        for (const [x, y] of pairs) out.push(await page.evaluate(run, [readFileSync(x).toString('base64'), readFileSync(y).toString('base64')]).catch(() => null));
    } finally { await page.close(); if (!browser) await b.close(); }
    return out;
}
const diffs = await compare(both.map(r => [r.theirs.file, r.ours.file]));
await browser?.close();
both.forEach((r, i) => { r.diff = diffs[i]?.share ?? diffs[i]; r.cluster = diffs[i]?.cluster; });
rows.sort((a, b) => a.name < b.name ? -1 : 1);
// A page works when this library gives no error that MapLibre does not give, the images are near to each other, and no
// compact region differs. LIMIT is the share of differing pixels. CLUSTER is the size in pixels of the largest compact
// region that differs: 1,500 pixels is about a square of 39 by 39, the size of a marker or an icon, and it is above
// what the pages that match show (measured: the largest cluster of the pages that work is below that, see #2802).
const LIMIT = 12, CLUSTER = 1500;
for (const r of rows) {
    // (The two libraries word the same error differently, so the numbers of errors are compared, not their texts.)
    // (The 404 of one glyph file does not count, and the list of failed requests below still has it; #5499.)
    const [ours, theirs] = [r.ours, r.theirs].map(side => side.counted ?? side.errors);
    r.newErrors = ours.length > theirs.length ? ours.filter(e => !r.theirs.errors.includes(e)) : [];
    r.state = r.theirs.errors.length && !r.theirs.file ? 'not run' : r.newErrors.length ? 'error' : r.diff === undefined || r.diff === null ? 'no image' : r.diff > LIMIT || r.cluster >= CLUSTER ? 'differs' : 'works';
}
writeFileSync(path.join(out, 'result.json'), JSON.stringify(rows, null, 1));
const count = s => rows.filter(r => r.state === s).length;
console.log(`${rows.length} example pages: ${count('works')} work, ${count('differs')} draw a different image, ${count('error')} give an error, ${count('no image') + count('not run')} were not compared`);
// (A page whose image was taken at a time limit says which map was still loading or moving: its image can be incomplete.)
const late = r => [['MapLibre', r.theirs.wait], ['map-jr', r.ours.wait]].filter(([, w]) => w).map(([who, w]) => `(${who} still ${w}) `).join('');
for (const r of rows.filter(r => r.state !== 'works')) console.log(`${r.state.padEnd(8)} ${r.name} ${r.diff ?? ''}${r.diff != null ? '% ' : ''}${r.cluster ? `(cluster ${r.cluster} px) ` : ''}${late(r)}${r.newErrors[0]?.slice(0, 140) ?? ''}`);
// (A request that failed on both sides leaves the two images equal, so the page can still count as working: list it.)
const isFailed = e => /^request (failed|answered)/.test(e);
for (const r of rows) for (const [who, side] of [['MapLibre', r.theirs], ['map-jr', r.ours]]) for (const e of side.errors.filter(isFailed)) console.log(`failed   ${r.name} (${who}) ${e}`);

if (process.argv.includes('--write') && !process.argv.some(a => a.startsWith('--filter=')) && !renderer) {
    const file = path.join(root, 'docs/ecosystem.md'), doc = readFileSync(file, 'utf8'), block = examplesBlock(rows, LIMIT, CLUSTER);
    writeFileSync(file, doc.includes('<!-- examples:start -->') ? doc.replace(/<!-- examples:start -->[\s\S]*<!-- examples:end -->/, block) : doc.replace('## What is missing most often', block + '\n\n## What is missing most often'));
}
