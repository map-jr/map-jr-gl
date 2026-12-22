// Measures how far an HTML marker trails the map in each motion (#38, #4960). A page draws a magenta `circle` layer at a
// point and puts a cyan marker element 24 px below the same point. A screencast of Chromium (`Page.startScreencast`, one
// image for each frame of the compositor) records each motion. In each image the script finds the circle and the marker,
// and the lag is the gap between the two (along the motion of the circle) divided by the speed of the circle, in frames.
// A positive lag means that the marker trails the map. Each figure is the median over the images in which the circle moves.
// For a drag it also gives how far the map trails the pointer, in frames, from the time at which the script sent each
// pointer event: this includes the time of the DevTools protocol, so it compares two builds or two renderers on one machine.
// The motions are a mouse drag, a throw (only the frames after the release count), a pinch with two touch points, a mouse
// wheel, a trackpad (small wheel steps), `easeTo` and `flyTo`; the scenes are a flat map, the globe, and 3D terrain at a
// pitch of 55 degrees (`elevation.json`, whose terrain has the exaggeration 0.5).
//
//   node test/bench/marker-lag.mjs [--entry=main,compat] [--renderer=worker,main,auto] [--scene=flat,globe,terrain]
//       [--motion=drag,fling,pinch,wheel,trackpad,ease,fly] [--runs=1] [--dist=<folder>] [--headless] [--json=<file>]
//
// `--renderer=auto` measures the default: the map draws in a worker until the marker is added, and then on the main thread.
// It needs `pnpm build` (or `--dist` with a built folder), and the network for the terrain scene (styles.map-jr.org).
// It opens a window of Chromium on the GPU, as `test/launch.mjs` finds it: frame timing in a headless browser or in a
// hidden window says little. Keep the window in front while it runs.
import http from 'node:http';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {PNG} from 'pngjs';
import {chromiumOptions} from '../launch.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const list = (name, fallback) => arg(name, fallback).split(',').filter(Boolean);
const entries = list('entry', 'main,compat'), renderers = list('renderer', 'worker,main'), scenes = list('scene', 'flat,globe,terrain');
const motions = list('motion', 'drag,fling,pinch,wheel,trackpad,ease,fly'), runs = +arg('runs', '1');
const dist = path.resolve(arg('dist', path.join(root, 'dist')));
const W = 900, H = 600, OFFSET = 24;

const pageHtml = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%}#map{position:absolute;inset:0}</style></head>
<body><div id="map"></div><script type="module">
const q = new URLSearchParams(location.search), entry = q.get('entry'), renderer = q.get('renderer'), scene = q.get('scene');
const views = {flat: {center: [10, 45], zoom: 6, pitch: 0}, globe: {center: [10, 45], zoom: 2.2, pitch: 0}, terrain: {center: [8.33, 46.6], zoom: 11, pitch: 55}};
const v = views[scene];
// The point is about 150 px right of and 80 px below the center (so that a zoom around the center moves it).
const scale = 512 * 2 ** v.zoom / 360, lat0 = v.center[1] * Math.PI / 180;
const at = [v.center[0] + 150 / scale, v.center[1] - 80 / scale * Math.cos(lat0) * (scene === 'terrain' ? 0.5 : 1)];
const circle = {type: 'circle', source: 'lagpoint', paint: {'circle-color': '#ff00ff', 'circle-radius': 7}};
let style;
if (scene === 'terrain') {
  style = await (await fetch('https://styles.map-jr.org/1/elevation.json')).json();
  style.layers = style.layers.filter(l => l.type !== 'symbol');
} else style = {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#808080'}}]};
if (scene === 'globe') style.projection = {type: 'globe'};
style.sources.lagpoint = {type: 'geojson', data: {type: 'Point', coordinates: at}};
style.layers.push({id: 'lagpoint', ...circle});
const el = document.createElement('div');
el.style.cssText = 'width:14px;height:14px;background:#00ffff';
const W = innerWidth, H = innerHeight;
let api;
if (entry === 'main') {
  const {createMap} = await import('/dist/map-jr-gl.js');
  const map = createMap('map', {style, initialView: v, renderer});
  await map.once('idle');
  map.overlay(el, {lngLat: at, anchor: 'center', offset: [0, ${OFFSET}]});
  const there = (dx, dy) => map.unproject({x: W / 2 + dx, y: H / 2 + dy});
  api = {map, ease: () => map.moveTo({center: there(-0.45 * W, 0), duration: 2000}), fly: () => map.moveTo({center: there(400, 0), zoom: v.zoom - 1, duration: 2500, fly: true}),
    renderer: () => map.state.get().renderer, onIdle: f => map.listen('idle', f), onRender: f => map.listen('render', f)};
} else {
  const {Map, Marker} = await import('/dist/map-jr-gl-maplibre-compat.js');
  const map = new Map({container: 'map', style, ...v, renderer});
  await new Promise(r => map.once('load', r));
  new Marker({element: el, anchor: 'center', offset: [0, ${OFFSET}]}).setLngLat(at).addTo(map);
  const there = (dx, dy) => map.unproject([W / 2 + dx, H / 2 + dy]);
  api = {map, ease: () => map.easeTo({center: there(-0.45 * W, 0), duration: 2000, easing: t => t}), fly: () => map.flyTo({center: there(400, 0), zoom: v.zoom - 1, duration: 2500}),
    renderer: () => map.renderer, onIdle: f => map.on('idle', f), onRender: f => { map.on('render', f); return () => map.off('render', f); }};
}
const idle = () => new Promise(r => { let t; const done = () => { clearTimeout(t); t = setTimeout(r, 400); }; api.onIdle(done); done(); });
const frame = () => new Promise(r => { const d = []; let last = 0; const f = t => { if (last) d.push(t - last); last = t; if (d.length < 60) requestAnimationFrame(f); else r(d.sort((a, b) => a - b)[30]); }; requestAnimationFrame(f); });
// (The frames that the map draws during a motion: \`render\` events, from the first to the last.)
let stamps = [], stop;
const record = () => { stamps = []; stop = api.onRender(() => stamps.push(performance.now())); };
const frames = () => { stop(); const gaps = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b); return {frames: stamps.length, fps: stamps.length > 1 ? (stamps.length - 1) / (stamps.at(-1) - stamps[0]) * 1000 : 0, worst: gaps.at(-1) ?? 0}; };
window.lag = {...api, idle, frame, record, frames};
window.lagReady = true;
</script></body></html>`;

function serve() {
    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, 'http://x');
        if (url.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
        if (url.pathname === '/lag.html') { res.writeHead(200, {'content-type': 'text/html'}); res.end(pageHtml); return; }
        if (url.pathname.startsWith('/dist/')) {
            const file = path.join(dist, path.normalize(url.pathname.slice(6)));
            if (!file.startsWith(dist)) { res.writeHead(403); res.end(); return; }
            try { const body = await readFile(file); res.writeHead(200, {'content-type': file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'}); res.end(body); } catch { res.writeHead(404); res.end(); }
            return;
        }
        res.writeHead(404); res.end();
    });
    return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
// Runs `step(i)` every `every` ms for `count` steps, on a schedule that does not drift.
async function paced(count, every, step) {
    const t0 = performance.now();
    for (let i = 0; i < count; i++) { await step(i); const wait = t0 + (i + 1) * every - performance.now(); if (wait > 0) await sleep(wait); }
}

// Each motion returns the time window (screencast clock, seconds) in which the lag is read, or null for the whole run.
const motionsDef = {
    async drag(cdp) {
        // (`track` has the time and the place of each pointer event, for the lag of the map behind the pointer.)
        const track = [], mouse = (type, x, y) => { track.push([Date.now() / 1000, x, y]); return cdp.send('Input.dispatchMouseEvent', {type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1}); };
        await mouse('mousePressed', 250, 300);
        await paced(150, 8, i => mouse('mouseMoved', 250 + 3 * (i + 1), 300 + 0.6 * (i + 1)));
        await sleep(400);
        await mouse('mouseReleased', 700, 390);
        return {track};
    },
    async fling(cdp) {
        const mouse = (type, x, y) => cdp.send('Input.dispatchMouseEvent', {type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1});
        // (A throw to the left, so that the point crosses the view.)
        await mouse('mousePressed', 700, 300);
        await paced(8, 8, i => mouse('mouseMoved', 700 - 30 * (i + 1), 300 + 2 * (i + 1)));
        await mouse('mouseReleased', 460, 316);
        const t = Date.now() / 1000;
        await sleep(1500);
        return [t + 0.03, Infinity];
    },
    async pinch(cdp) {
        const touch = (type, d) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: 450 - d, y: 300, id: 1}, {x: 450 + d, y: 300, id: 2}]});
        await touch('touchStart', 60);
        await paced(120, 8, i => touch('touchMove', 60 + 1.2 * (i + 1)));
        await sleep(400);
        await touch('touchEnd');
        return null;
    },
    async wheel(cdp) {
        // A mouse wheel: steps of 100, which the map eases.
        await cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 450, y: 300});
        await paced(5, 120, () => cdp.send('Input.dispatchMouseEvent', {type: 'mouseWheel', x: 450, y: 300, deltaX: 0, deltaY: -100}));
        await sleep(800);
        return null;
    },
    async trackpad(cdp) {
        // A trackpad: small steps at the rate of the input, which the map applies at once.
        await cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: 450, y: 300});
        await paced(120, 8, () => cdp.send('Input.dispatchMouseEvent', {type: 'mouseWheel', x: 450, y: 300, deltaX: 0, deltaY: -2}));
        await sleep(400);
        return null;
    },
    async ease(cdp, page) { await page.evaluate(() => lag.ease()); await sleep(2300); return null; },
    async fly(cdp, page) { await page.evaluate(() => lag.fly()); await sleep(2800); return null; },
};

// The centroid of the pixels that `test` accepts, in pixels of the image.
function centroid(png, test) {
    let n = 0, sx = 0, sy = 0;
    const {width, height, data} = png;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (test(data[i], data[i + 1], data[i + 2])) { n++; sx += x; sy += y; }
    }
    return n >= 12 ? {x: sx / n, y: sy / n, n} : null;
}
const isCircle = (r, g, b) => r > 200 && g < 70 && b > 200, isMarker = (r, g, b) => r < 70 && g > 200 && b > 200;

function analyse(frames, frameMs, run) {
    const win = Array.isArray(run) ? run : null, track = run?.track;
    const pts = frames.map(f => {
        const png = PNG.sync.read(Buffer.from(f.data, 'base64')), k = W / png.width;
        const c = centroid(png, isCircle), m = centroid(png, isMarker);
        return c && m ? {t: f.t, c: {x: c.x * k, y: c.y * k}, m: {x: m.x * k, y: m.y * k - OFFSET}} : {t: f.t};
    });
    const lags = [], behind = [];
    // (Where the pointer was at the time `t`, from the events of `track`.)
    const pointer = t => { let k = track.findIndex(e => e[0] > t); if (k < 0) k = track.length; if (k === 0) return null; const e = track[k - 1]; return {x: e[1], y: e[2]}; };
    const rest = track && pts.find(p => p.c && p.t < track[0][0]), d0 = rest && {x: rest.c.x - track[0][1], y: rest.c.y - track[0][2]};
    for (let i = 1; i < pts.length - 1; i++) {
        const a = pts[i - 1], p = pts[i], b = pts[i + 1];
        if (!a.c || !p.c || !b.c) continue;
        if (win && (p.t < win[0] || p.t > win[1])) continue;
        const dt = b.t - a.t, vx = (b.c.x - a.c.x) / dt, vy = (b.c.y - a.c.y) / dt, v2 = vx * vx + vy * vy;
        if (dt <= 0 || dt > 0.1 || Math.sqrt(v2) < 60) continue;
        const gx = p.m.x - p.c.x, gy = p.m.y - p.c.y;
        lags.push(-(gx * vx + gy * vy) / v2 * 1000 / frameMs);
        // The map behind the pointer: the circle keeps its distance from the pointer `d0` when the map follows it at once.
        const at = d0 && pointer(p.t);
        if (at) { const hx = p.c.x - d0.x - at.x, hy = p.c.y - d0.y - at.y; behind.push(-(hx * vx + hy * vy) / v2 * 1000 / frameMs); }
    }
    behind.sort((x, y) => x - y);
    lags.sort((x, y) => x - y);
    const q = f => lags.length ? lags[Math.min(lags.length - 1, Math.floor(f * lags.length))] : NaN;
    return {median: q(0.5), p10: q(0.1), p90: q(0.9), n: lags.length, images: frames.length, input: behind.length ? behind[behind.length >> 1] : undefined};
}

const server = await serve(), port = server.address().port;
const browser = await chromium.launch({headless: !!process.argv.includes('--headless'), args: ['--ignore-gpu-blocklist', '--enable-gpu', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'], ...chromiumOptions(chromium)});
const results = [];
try {
    for (const entry of entries) for (const renderer of renderers) for (const scene of scenes) {
        const context = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1, hasTouch: true});
        const page = await context.newPage();
        page.on('pageerror', e => console.error('page error:', e.message)); page.on('console', m => process.env.LAG_DEBUG && console.error('console:', m.text()));
        await page.goto(`http://127.0.0.1:${port}/lag.html?entry=${entry}&renderer=${renderer}&scene=${scene}`);
        await page.waitForFunction(() => window.lagReady, null, {timeout: 60000});
        await page.evaluate(() => lag.idle());
        const frameMs = await page.evaluate(() => lag.frame()), drew = await page.evaluate(() => lag.renderer());
        const cdp = await context.newCDPSession(page);
        for (const motion of motions) for (let run = 0; run < runs; run++) {
            // Each run starts from the same view.
            await page.reload();
            await page.waitForFunction(() => window.lagReady, null, {timeout: 60000});
            await page.evaluate(() => lag.idle());
            const frames = [];
            const onFrame = f => { frames.push({t: f.metadata.timestamp, data: f.data}); cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); };
            cdp.on('Page.screencastFrame', onFrame);
            await cdp.send('Page.startScreencast', {format: 'png', everyNthFrame: 1, maxWidth: W, maxHeight: H});
            await sleep(300);
            await page.evaluate(() => lag.record());
            const win = await motionsDef[motion](cdp, page);
            const drawn = await page.evaluate(() => lag.frames());
            await cdp.send('Page.stopScreencast');
            cdp.off('Page.screencastFrame', onFrame);
            if (process.env.LAG_SAVE) for (const [i, f] of frames.entries()) if (i % 20 == 0) await writeFile(`${process.env.LAG_SAVE}-${motion}-${i}.png`, Buffer.from(f.data, 'base64'));
            const r = {entry, renderer: drew, scene, motion, frameMs: +frameMs.toFixed(2), ...analyse(frames, frameMs, win), fps: drawn.fps, worst: drawn.worst};
            results.push(r);
            console.log(`${entry.padEnd(6)} ${String(drew).padEnd(6)} ${scene.padEnd(7)} ${motion.padEnd(8)} lag ${r.median.toFixed(2).padStart(5)} frames (p10 ${r.p10.toFixed(2)}, p90 ${r.p90.toFixed(2)}; ${r.n} of ${r.images} images; frame ${r.frameMs} ms; ${r.fps.toFixed(0)} fps, worst gap ${r.worst.toFixed(0)} ms)${r.input === undefined ? '' : `; map behind the pointer ${r.input.toFixed(2)} frames`}`);
        }
        await context.close();
    }
} finally {
    await browser.close();
    server.close();
}
const out = arg('json');
if (out) await writeFile(out, JSON.stringify(results, null, 1));
