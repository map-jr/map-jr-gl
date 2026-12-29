// node triage-labels-run.mjs <worktree with dist> [regex]: for each case the pixels that differ from MapLibre GL JS, the box of the
// blue icon and of the dark text, and a sheet of screenshots (triage-labels-sheet-<n>.png: MapLibre | main | worker).
import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {serve} from './triage-labels-serve.mjs';
const [, , W, re = '.', tag = 'x'] = process.argv, here = path.dirname(fileURLToPath(import.meta.url)), N = 300;
const {launch} = await import(W + '/test/launch.mjs'), {s, origin} = await serve(W), browser = await launch(), page = await browser.newPage({viewport: {width: N * 3, height: N}});
page.on('pageerror', e => console.log('pageerror', String(e).slice(0, 300)));
await page.goto(origin + '/page?run'); await page.waitForFunction(() => window.ready);
const names = (await page.evaluate(() => window.cases)).filter(n => new RegExp(re).test(n)), shots = [];
for (const name of names) try {
  for (const [i, lib] of ['ml', 'main', 'worker'].entries()) await page.evaluate(a => show(...a), [name, lib, i]);
  let png, last; for (let i = 0; i < 20; i++) { png = await page.screenshot(); if (last && png.equals(last)) break; last = png; await page.waitForTimeout(80); }
  shots.push([name, png.toString('base64')]);
  const r = await page.evaluate(async ([png, N, name]) => {
    const w = N * 3, c = Object.assign(document.createElement('canvas'), {width: w, height: N}).getContext('2d', {willReadFrequently: true}); c.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), 0, 0);
    const d = c.getImageData(0, 0, w, N).data, o = [];
    const ink = (i, f) => { let b = [999, 999, -1, -1], n = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * w + x + i * N) * 4; if (f(d[k], d[k + 1], d[k + 2])) { n++; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; } } return n ? `${n}@${b}` : '-'; };
    for (let i = 0; i < 3; i++) { let off = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (y * w + x) * 4, k = a + i * N * 4; if ([0, 1, 2].some(j => Math.abs(d[a + j] - d[k + j]) > 128)) off++; }
      o.push(`${['ml', 'main', 'worker'][i]}: ${i ? 'off ' + off + ' ' : ''}blue ${ink(i, (r, g, b) => b > 200 && r < 180 && g < 180)} dark ${ink(i, (r, g, b) => r < 128 && b < 128)}`); }
    if (name.startsWith('5787')) for (const [i, lib] of ['ml', 'main', 'worker'].entries()) { const f = await query(lib); let hit = 0, miss = 0, extra = 0, j = 0;
      for (let y = 5; y < N; y += 10) for (let x = 5; x < N; x += 10, j++) { let ink = false; for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const k = ((y + q) * w + x + p + i * N) * 4; ink ||= d[k] < 200; } if (ink && f[j]) hit++; else if (ink) miss++; else if (f[j]) extra++; }
      o[i] += ` query hit ${hit} miss ${miss} extra ${extra}`; }
    // (The names of the labels that a query of the whole view finds, and the levels of the tiles of MapLibre GL JS.)
    const names = {}; for (const lib of ['ml', 'main', 'worker']) names[lib] = [...await maps[lib].queryRenderedFeatures({layers: ['t']})].map(f => f.properties.n).filter(Boolean).sort();
    for (const [i, lib] of [[1, 'main'], [2, 'worker']]) { const a = names.ml.filter(n => !names[lib].includes(n)), b = names[lib].filter(n => !names.ml.includes(n)); if (names.ml.length || names[lib].length) o[i] += ` labels ${names[lib].length} of ${names.ml.length}, only ml: ${a} only ours: ${b}`; }
    const tm = maps.ml.style.tileManagers?.s; if (tm) o[0] += ' tiles ' + tm.getVisibleCoordinates().map(c => c.overscaledZ).sort();
    clear(); return o; }, [png.toString('base64'), N, name]);
  console.log(name + '\n   ' + r.join('\n   '));
} catch (e) { console.log(name, 'ERR', String(e).slice(0, 200)); await page.evaluate(() => clear()).catch(() => {}); }
console.log('errors', await page.evaluate(() => [...new Set(window.errs ?? [])].slice(0, 5)));
for (let n = 0; n * 12 < shots.length; n++) { const part = shots.slice(n * 12, n * 12 + 12), rows = Math.ceil(part.length / 2), p = await browser.newPage({viewport: {width: 1220, height: rows * 215}});
  await p.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;font:12px sans-serif">' + part.map(([n, b]) => `<div>${n}<br><img style="width:600px;border:1px solid #999" src="data:image/png;base64,${b}"></div>`).join('')); await p.waitForTimeout(200); await p.screenshot({path: `${here}/triage-labels-sheet-${tag}-${n}.png`}); await p.close(); }
await browser.close(); s.close();
