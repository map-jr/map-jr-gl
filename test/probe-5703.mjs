// Temporary probe of #5703 (not for merge): the time to the first idle with 3D terrain, with and without the fix, on one runner.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import os from 'node:os'; import {fileURLToPath} from 'node:url'; import {execFileSync} from 'node:child_process';
import {launch} from './launch.mjs';
const WT = path.dirname(path.dirname(fileURLToPath(import.meta.url))), CACHE = path.join(WT, '.cache/p5703'); fs.mkdirSync(CACHE, {recursive: true});
const say = s => console.log('PASS  P5703 ' + s);
// dist-fix: this branch. dist-main: the three lines of the fix taken back.
const dists = [path.join(WT, '.cache/dist-main'), path.join(WT, '.cache/dist-fix')];
fs.cpSync(path.join(WT, 'dist'), dists[1], {recursive: true});
{
    const f = path.join(WT, 'src/engine/engine.ts'); let s = fs.readFileSync(f, 'utf8');
    const back = (a, b) => { if (s.split(a).length !== 2) throw new Error('no place for ' + a); s = s.replace(a, () => b); };
    back('const draws = work || animating && !this.followOnly && !this.holding,', 'const draws = work || demWaits || animating && !this.followOnly && !this.holding,');
    back('|| centreWaits && !demWaits;', '|| centreWaits;');
    fs.writeFileSync(f, s); execFileSync(process.execPath, ['build.mjs'], {cwd: WT, stdio: 'ignore'});
    fs.cpSync(path.join(WT, 'dist'), dists[0], {recursive: true});
}
const rule = s => s ? (i => [new RegExp(s.slice(0, i)), +s.slice(i + 1)])(s.lastIndexOf(':')) : null;
const delay = rule(process.env.DELAY), fail = rule(process.env.FAIL); let failed = new Map(), log = [], t0 = 0;
const type = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html'};
const server = http.createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/p.html') { r.writeHead(200, {'content-type': 'text/html'}); return r.end('<!doctype html><body style="margin:0"><div id=m style="position:absolute;inset:0"></div>'); }
    if (u.startsWith('/c/')) {
      const url = q.url.slice(3), f = path.join(CACHE, crypto.createHash('md5').update(url).digest('hex')), at = Date.now() - t0;
      if (!fs.existsSync(f)) { const a = await fetch(decodeURI(url)); fs.writeFileSync(f + '.j', JSON.stringify({s: a.status, t: a.headers.get('content-type'), url})); fs.writeFileSync(f, Buffer.from(await a.arrayBuffer())); }
      const j = JSON.parse(fs.readFileSync(f + '.j')); let b = fs.readFileSync(f);
      if (/json/.test(j.t) || url.includes('styles/')) b = Buffer.from(b.toString().replaceAll('https://', `http://localhost:${port}/c/https://`));
      if (delay?.[0].test(url)) await new Promise(k => setTimeout(k, delay[1]));
      const n = failed.get(url) ?? 0; if (fail?.[0].test(url) && n < fail[1]) { failed.set(url, n + 1); log.push([at, 'FAIL', url]); r.writeHead(503, {'access-control-allow-origin': '*'}); return r.end(); }
      log.push([at, Date.now() - t0, url]);
      r.writeHead(j.s, {'content-type': j.t ?? 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-store'}); return r.end(b);
    }
    const f = u.startsWith('/ml/') ? WT + '/node_modules/maplibre-gl/dist/' + u.slice(4) : dists[+u[2]] + u.slice(3);
    const body = fs.readFileSync(f); r.writeHead(200, {'content-type': type[path.extname(f)] ?? 'application/octet-stream'}); r.end(body);
  } catch (e) { if (!r.headersSent) r.writeHead(404); r.end(String(e)); }
});
await new Promise(k => server.listen(0, k)); const port = server.address().port;

const browser = await launch(), end = Date.now() + 50 * 60000;
say(`cpu ${os.cpus()[0]?.model} x${os.cpus().length}`);
const run = async (scene, direct, lib, d, note) => {
    const page = await browser.newPage({viewport: scene === 'bench' ? {width: 1280, height: 720} : {width: 1000, height: 700}}), errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${port}/p.html`); failed = new Map(); log = []; t0 = Date.now();
    const r = await page.evaluate(async ([scene, direct, lib, d, port]) => {
        const c = direct ? '' : `http://localhost:${port}/c/`;
        const M = lib === 'ml' ? await import('/ml/maplibre-gl.mjs') : await import(`/d${d}/map-jr-gl-maplibre-compat.js`);
        if (lib === 'ml') M.setWorkerUrl(new URL('/ml/maplibre-gl-worker.mjs', location.href).href);
        let style, view;
        if (scene === 'bench') {
            style = await (await fetch(c + 'https://tiles.openfreemap.org/styles/liberty')).json();
            style.sources.benchdem = {type: 'raster-dem', tiles: [c + 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'], encoding: 'terrarium', tileSize: 512, maxzoom: 12};
            style.layers.splice(style.layers.findIndex(l => l.type === 'symbol'), 0, {id: 'bench-relief', type: 'hillshade', source: 'benchdem', paint: {'hillshade-exaggeration': 0.4}});
            style.terrain = {source: 'benchdem', exaggeration: 1.5};
            view = {center: [7.70, 45.99], zoom: 12, pitch: 60, bearing: 20};
        } else { style = c + 'https://styles.map-jr.org/1/elevation.json'; view = {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, maxPitch: 85, bearing: 30}; }
        const s = performance.now(), ev = [], tiles = {}; let frames = 0, first, last = 0, gap = 0;
        const map = new M.Map({container: 'm', style, ...view, attributionControl: false, ...(lib === 'ml' ? {} : {renderer: lib})});
        map.on('render', () => { const n = performance.now() - s; frames++; first ??= n; gap = Math.max(gap, n - (last || n)); last = n; });
        map.on('error', e => ev.push(String(e.error?.message).slice(0, 120)));
        // (The times of each tile: requested, answered, uploaded.)
        map._tileReport?.(true); map.on('tile', e => { for (const k of [e.key].flat()) if (e.kind !== 'frame' && typeof k === 'string') (tiles[k] ??= []).push(e.kind + Math.round(e.t - s)); });
        const ok = await Promise.race([new Promise(k => map.once('idle', () => k(true))), new Promise(k => setTimeout(k, 50000))]);
        const ms = Math.round(performance.now() - s);
        return {ms, ok: !!ok, first: Math.round(first), frames, gap: Math.round(gap), ev, tiles};
    }, [scene, direct, lib, d, port]).catch(e => ({ms: -1, ev: [String(e.message).split('\n')[0]], tiles: {}}));
    await page.close();
    const srv = log.filter(l => l[1] !== 'FAIL').map(l => l[1] - l[0]);
    say(`${note ?? ''}${scene} ${direct ? 'direct' : 'proxy'} ${lib}${lib === 'ml' ? '' : d ? '+fix' : '-main'} idle ${r.ok ? r.ms : 'NONE ' + r.ms} first ${r.first} frames ${r.frames} gap ${r.gap} reqs ${log.length} served max ${Math.max(0, ...srv)} last ${Math.max(0, ...log.map(l => l[1]).filter(Number.isFinite))} ${[...new Set([...r.ev, ...errs])].slice(0, 2).join(' | ')}`);
    if (r.ms > 9000 && lib !== 'ml') { const t = Object.entries(r.tiles), text = t.map(([k, v]) => k.replace(/benchdem|terrarium/, 'D').replace('openmaptiles', 'v') + ':' + v.join(',')).join(' '); for (let i = 0; i < Math.min(text.length, 4000); i += 560) say('  tiles ' + text.slice(i, i + 560)); }
};
for (const scene of ['bench', 'elev']) await run(scene, false, 'main', 1, 'warm-up ');
for (let n = 0; n < +(process.env.ROUNDS ?? 6) && Date.now() < end; n++) for (const scene of ['bench', 'elev']) for (const direct of [false, true]) {
    const order = n % 2 ? [1, 0] : [0, 1];
    for (const lib of ['main', 'worker']) for (const d of order) await run(scene, direct, lib, d);
    if (scene === 'bench') await run(scene, direct, 'ml', 0);
}
await browser.close(); server.close(); process.exit(0);
