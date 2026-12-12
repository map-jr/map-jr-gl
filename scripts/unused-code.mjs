// Runs a usual map in Chromium and says which code of the built files never ran: on the page and in each worker. It
// shows what a map downloads and does not use, and which functions that code is in (see scripts/size-by-function.mjs for
// the names of the lines). Run after `pnpm build`.
//
//   node scripts/unused-code.mjs [options]
//
//   --style=<url>       the style of the map (the Liberty style of OpenFreeMap)
//   --center=<lng,lat>  the center of the first view (-73.99,40.73)
//   --zoom=<n>          the zoom of the first view (12)
//   --renderer=<name>   worker or main; without it the map chooses, as on a page
//   --load              only loads the map and waits for `idle`, without the session below
//   --top=<n>           the number of lines for each built file (30)
//   --json=<file>       writes the ranges of each built file that never ran, and the lines
//
// The session after the load is what a visitor of a street map does: the wheel, a drag, `moveTo` with and without a
// flight, a tilt and a turn, the buttons of the navigation control, a drag with the right button, a double click, the
// arrow keys and a resize. Code for anything else counts as never run: an error, a method of the API that the session
// does not call, a layer type that the style does not have. So the result is an upper bound of what a map does not
// need, and a list of where to look, not a list of dead code.
//
// The page loads the built files of dist/ from a server that this script starts. An answer from another host (the
// style, tiles, glyphs, the sprite) is saved in .cache/unused-code at its first use and comes from there afterwards,
// so a second run needs no network. The coverage is the block coverage of V8, which makes the page slower: with
// --renderer=main and software WebGL a run can take minutes.
import http from 'node:http';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {piecesOf} from './size-by-function.mjs';

/**
 * Which characters of a script ran: 1 for each character that a block with a count above 0 contains. `functions` is
 * the result of `Profiler.takePreciseCoverage` for the script. A smaller range lies inside a larger one and decides
 * for its characters, so the ranges are applied from the largest to the smallest.
 */
export function ranOf(length, functions) {
    const ran = new Uint8Array(length);
    const ranges = functions.flatMap(f => f.ranges).sort((a, b) => (b.endOffset - b.startOffset) - (a.endOffset - a.startOffset));
    for (const r of ranges) ran.fill(r.count ? 1 : 0, r.startOffset, Math.min(r.endOffset, length));
    return ran;
}

/**
 * The lines of the report of one built file. `ran` has 1 for each character of `code` that ran on some thread, and
 * `pieces` is `piecesOf(code, map)`. Each line is `{name, min, unused}`, and the result also has the totals: `unused`
 * (characters that never ran), `gzip` (the gzip bytes that the file loses without them) and `whole` (the same two
 * numbers for the lines of which nothing ran).
 */
export function unusedOf(code, ran, pieces) {
    const lines = new Map();
    let kept = '', unused = 0;
    for (let i = 0; i < code.length; i++) if (ran[i]) kept += code[i]; else unused++;
    for (const p of pieces) {
        const line = lines.get(p.key) ?? {name: p.key, min: 0, unused: 0};
        lines.set(p.key, line);
        line.min += p.end - p.start;
        for (let i = p.start; i < p.end; i++) if (!ran[i]) line.unused++;
    }
    const all = gzipSync(code).length, never = new Set([...lines.values()].filter(l => l.unused === l.min && l.name !== '(no source)').map(l => l.name));
    let rest = '', wholeMin = 0, at = 0;
    for (const p of pieces) {
        rest += code.slice(at, p.start); at = p.end;
        if (never.has(p.key)) wholeMin += p.end - p.start; else rest += code.slice(p.start, p.end);
    }
    rest += code.slice(at);
    return {min: code.length, all, unused, gzip: all - gzipSync(kept).length, whole: {count: never.size, min: wholeMin, gzip: all - gzipSync(rest).length},
        lines: [...lines.values()].filter(l => l.unused > 0).sort((a, b) => b.unused - a.unused)};
}

/** A port of this machine that no server uses. */
const freePort = () => new Promise((resolve, reject) => { const s = createServer(); s.on('error', reject); s.listen(0, () => { const {port} = s.address(); s.close(() => resolve(port)); }); });

/** The server of the page: dist/, the page with the map, and the saved answers of other hosts below /net/<host>/. */
async function serve(root, cache, view) {
    await mkdir(cache, {recursive: true});
    const types = {'.js': 'text/javascript', '.json': 'application/json', '.map': 'application/json'};
    const port = await freePort(), local = `http://localhost:${port}/net/`;
    // (The style comes through this server too, so that its answer is saved.)
    const description = JSON.stringify({...view, style: view.style.replace(/^https:\/\//, local)});
    const page = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%}#map{position:absolute;inset:0}</style><div id="map"></div>
<script type="module">
import {createMap} from '/dist/map-jr-gl.js';
import {navigation} from '/dist/controls.js';
window.map = createMap('map', {...${description}, controls: [navigation()]});
</script>`;
    const server = http.createServer(async (req, res) => {
        try {
            const url = new URL(req.url, 'http://localhost');
            if (url.pathname === '/') { res.writeHead(200, {'content-type': 'text/html'}); return res.end(page); }
            if (url.pathname.startsWith('/dist/')) {
                const file = path.join(root, path.normalize(url.pathname));
                if (!file.startsWith(path.join(root, 'dist') + path.sep)) { res.writeHead(404); return res.end(); }
                res.writeHead(200, {'content-type': types[path.extname(file)] ?? 'application/octet-stream'});
                return res.end(await readFile(file));
            }
            const m = /^\/net\/([^/]+)(\/.*)$/.exec(url.pathname);
            if (!m) { res.writeHead(404); return res.end(); }
            const upstream = `https://${m[1]}${m[2]}${url.search}`, file = path.join(cache, createHash('sha1').update(upstream).digest('hex'));
            let body, type;
            try { body = await readFile(file); type = await readFile(file + '.type', 'utf8'); } catch {
                const answer = await fetch(upstream);
                if (!answer.ok) { res.writeHead(answer.status); return res.end(); }
                body = Buffer.from(await answer.arrayBuffer()); type = answer.headers.get('content-type') ?? 'application/octet-stream';
                await writeFile(file, body); await writeFile(file + '.type', type);
            }
            // (A style or a TileJSON names its tiles, glyphs and sprite by URL: they come through this server too.)
            if (/json/.test(type) || body[0] === 0x7b) body = Buffer.from(body.toString().replace(/https:\/\/([a-z0-9.-]+)\//g, `${local}$1/`));
            res.writeHead(200, {'content-type': type, 'access-control-allow-origin': '*'});
            res.end(body);
        } catch (err) { res.writeHead(502); res.end(String(err)); }
    });
    await new Promise(resolve => server.listen(port, resolve));
    return {server, origin: `http://localhost:${port}`};
}

/** What a visitor of a street map does after the load. Each step waits for `idle`. */
async function session(page, idle) {
    await page.mouse.move(640, 400);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(150); }
    await idle();
    await page.mouse.down();
    for (let i = 0; i < 20; i++) { await page.mouse.move(640 - i * 15, 400 - i * 8); await page.waitForTimeout(16); }
    await page.mouse.up();
    await idle();
    for (const view of [{zoom: 16, duration: 600}, {zoom: 9, duration: 600}, {center: [2.35, 48.86], zoom: 5, fly: true, duration: 1500}, {zoom: 2, duration: 500},
        {center: [139.76, 35.68], zoom: 14, duration: 0}, {pitch: 55, bearing: 40, duration: 600}, {zoom: 17, duration: 600}, {pitch: 0, bearing: 0, zoom: 13, duration: 600}]) {
        await page.evaluate(v => { window.map.moveTo(v); }, view);
        await page.waitForTimeout(view.duration + 100);
        await idle();
    }
    for (const selector of ['.map-jr-ctrl-zoom-in', '.map-jr-ctrl-zoom-out', '.map-jr-ctrl-compass']) {
        const button = await page.$(selector);
        if (button) { await button.click(); await page.waitForTimeout(400); await idle(); }
    }
    await page.mouse.move(640, 400);
    await page.mouse.down({button: 'right'});
    for (let i = 0; i < 15; i++) { await page.mouse.move(640 + i * 10, 400 - i * 6); await page.waitForTimeout(16); }
    await page.mouse.up({button: 'right'});
    await idle();
    await page.mouse.dblclick(600, 380);
    await page.waitForTimeout(500);
    await idle();
    for (const key of ['ArrowLeft', 'ArrowUp', 'Equal', 'Minus']) { await page.keyboard.press(key); await page.waitForTimeout(300); }
    await idle();
    await page.setViewportSize({width: 900, height: 700});
    await page.waitForTimeout(300);
    await idle();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2), option = (name, fallback) => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
    const known = ['style', 'center', 'zoom', 'renderer', 'load', 'top', 'json', 'help'], unknown = args.find(a => !a.startsWith('--') || !known.includes(a.slice(2).split('=')[0]));
    if (unknown || args.includes('--help')) {
        console.error(`${unknown ? `unused-code.mjs: the argument ${unknown} is not known.\n` : ''}Use: node scripts/unused-code.mjs [--style=<url>] [--center=<lng,lat>] [--zoom=<n>] [--renderer=worker|main] [--load] [--top=<n>] [--json=<file>]`);
        process.exit(unknown ? 1 : 0);
    }
    const root = process.cwd(), top = +option('top', 30), style = option('style', 'https://tiles.openfreemap.org/styles/liberty');
    const stop = message => { console.error(`unused-code.mjs: ${message}`); process.exit(1); };
    if (!(top >= 0)) stop(`--top=${option('top')} is not a number. Write a count of lines, for example --top=30.`);
    if (!(+option('zoom', 12) >= 0)) stop(`--zoom=${option('zoom')} is not a number. Write a zoom, for example --zoom=12.`);
    if (option('center', '0,0').split(',').map(Number).filter(v => Number.isFinite(v)).length !== 2) stop(`--center=${option('center')} is not a position. Write the longitude and the latitude, for example --center=-73.99,40.73.`);
    if (!['worker', 'main', undefined].includes(option('renderer'))) stop(`--renderer=${option('renderer')} is not known. Write --renderer=worker or --renderer=main.`);
    let files;
    try { files = readdirSync(path.join(root, 'dist')).filter(f => f.endsWith('.js')); } catch { console.error('unused-code.mjs: there is no folder dist/. Run `pnpm build` first.'); process.exit(1); }
    const view = {style, initialView: {center: option('center', '-73.99,40.73').split(',').map(Number), zoom: +option('zoom', 12)}, renderer: option('renderer')};
    const {server, origin} = await serve(root, path.join(root, '.cache/unused-code'), view);

    const {chromiumOptions} = await import('../test/launch.mjs');
    const {chromium} = createRequire(import.meta.url)('playwright');
    const debugPort = await freePort();
    const browser = await chromium.launch({args: [`--remote-debugging-port=${debugPort}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...chromiumOptions(chromium)});
    const page = await browser.newPage({viewport: {width: 1280, height: 800}});
    await page.goto('about:blank');
    // The coverage of the workers needs a session of the developer tools for each worker, which Playwright does not
    // give: the script talks to the page over the WebSocket of the developer tools itself.
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    const socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve); socket.addEventListener('error', reject); });
    let sent = 0;
    const waiting = new Map(), threads = new Map();
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++sent; waiting.set(id, {resolve, reject}); socket.send(JSON.stringify({id, method, params, sessionId})); });
    const start = async sessionId => {
        await send('Profiler.enable', {}, sessionId);
        await send('Profiler.startPreciseCoverage', {callCount: true, detailed: true}, sessionId);
        await send('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: true, flatten: true}, sessionId);
    };
    socket.addEventListener('message', async event => {
        const message = JSON.parse(event.data);
        if (message.id) { const w = waiting.get(message.id); waiting.delete(message.id); if (message.error) w.reject(new Error(message.error.message)); else w.resolve(message.result); return; }
        if (message.method !== 'Target.attachedToTarget') return;
        const {sessionId, targetInfo} = message.params;
        threads.set(sessionId, `${targetInfo.type} ${threads.size + 1}`);
        // (A worker waits until its coverage has started, so that the start of its script counts.)
        try { await start(sessionId); await send('Runtime.runIfWaitingForDebugger', {}, sessionId); } catch { /* a worker that ended at once */ }
    });
    await start();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(origin + '/');
    await page.waitForFunction(() => window.map);
    const idle = () => page.evaluate(() => window.map.once('idle'));
    await idle();
    if (!args.includes('--load')) await session(page, idle);
    const renderer = await page.evaluate(() => window.map.state.get().renderer);

    // A worker runs the worker file from a blob with one more line at its end, so the script of a blob is the built
    // file that is as long as the script or a little shorter.
    const lengths = files.map(f => [f, readFileSync(path.join(root, 'dist', f), 'utf8').length]);
    const fileOf = script => {
        if (script.url.includes('/dist/')) return script.url.replace(/^.*\/dist\//, '').replace(/[?#].*$/, '');
        if (!script.url.startsWith('blob:')) return null;
        const end = Math.max(...script.functions.flatMap(f => f.ranges.map(r => r.endOffset)));
        return lengths.find(([f, length]) => /worker/.test(f) && end >= length && end - length < 300)?.[0] ?? null;
    };
    const seen = new Map();
    const collect = async (thread, sessionId) => {
        let result;
        try { ({result} = await send('Profiler.takePreciseCoverage', {}, sessionId)); } catch { return; }
        for (const script of result) { const f = fileOf(script); if (f && files.includes(f)) seen.set(f, [...seen.get(f) ?? [], {thread, functions: script.functions}]); }
    };
    await collect('page');
    for (const [sessionId, thread] of threads) await collect(thread, sessionId);
    await browser.close();
    server.close();

    console.log(`${style}, renderer ${renderer}, ${args.includes('--load') ? 'load only' : 'load and session'}${errors.length ? `; ${errors.length} errors of the page, the first: ${errors[0]}` : ''}`);
    const json = [];
    for (const [f, list] of [...seen].sort((a, b) => b[1][0].functions.length - a[1][0].functions.length)) {
        const code = readFileSync(path.join(root, 'dist', f), 'utf8'), ran = new Uint8Array(code.length), shares = [];
        for (const {thread, functions} of list) {
            const mine = ranOf(code.length, functions);
            let n = 0;
            for (let i = 0; i < code.length; i++) if (mine[i]) { ran[i] = 1; n++; }
            shares.push(`${thread} ${(100 * n / code.length).toFixed(0)}%`);
        }
        let map;
        try { map = JSON.parse(readFileSync(path.join(root, 'dist', f + '.map'), 'utf8')); } catch { continue; } // (a file that only passes exports on has no map)
        const r = unusedOf(code, ran, piecesOf(code, map));
        console.log(`\n${f}: ${r.min} min, ${r.all} gzip. Never ran: ${r.unused} min (${(100 * r.unused / r.min).toFixed(1)}%), ${r.gzip} gzip. Of that, ${r.whole.count} whole lines: ${r.whole.min} min, ${r.whole.gzip} gzip.`);
        console.log(`  ran on each thread: ${shares.join(', ')}`);
        for (const l of r.lines.slice(0, top)) console.log(`${String(l.unused).padStart(8)} of ${String(l.min).padStart(6)} min never ran  ${l.name}`);
        json.push({file: f, ...r});
    }
    if (option('json')) writeFileSync(option('json'), JSON.stringify(json, null, 1));
    process.exit(0);
}
