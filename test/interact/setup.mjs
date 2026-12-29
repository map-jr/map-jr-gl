// The shared part of the browser checks of test/interact.mjs: the browser, the demo server, the result lines and the
// helpers that the areas of test/interact/ import. Each area is a function that test/interact.mjs calls.
import {launch, browserName, patchWorkersOn} from '../launch.mjs';
import {watchdog} from '../watchdog.mjs';
import {guard} from '../suite-guard.mjs';
import {trackMoves} from '../worker-moves.mjs';

/** The directory for the screenshots (the first argument that is not an option; Playwright creates it). */
export const out = process.argv.slice(2).find(a => !a.startsWith('--')) || '.cache/shots';
export const browser = await launch();
export const origin = `http://localhost:${process.env.PORT || 8080}`; // (the demo server; PORT lets two runs use two servers)
if (process.env.DIAG) { // DIAGNOSTIC of #5797, not for a merge
    const np = browser.newPage.bind(browser); let k = 0;
    const stamp = () => new Date().toISOString().slice(14, 23);
    const inWorker = `if (typeof OffscreenCanvas !== 'undefined') { const born = Math.round(performance.timeOrigin % 1e7), say = (...a) => console.log('NOTE W' + born, Math.round(performance.now()), ...a);
        let engine = false, beat = 0;
        const P = WebGL2RenderingContext.prototype;
        for (const name of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, name); if (typeof d.value !== 'function') continue; const f = d.value;
            P[name] = function (...a) { const t = performance.now(), r = f.apply(this, a), took = performance.now() - t; if (took > 150) say('slow', name, Math.round(took)); return r; }; }
        for (const name of ['getContext', 'convertToBlob']) { const f = OffscreenCanvas.prototype[name]; OffscreenCanvas.prototype[name] = function (...a) { engine = true; if (name === 'convertToBlob') say('start', name); const t = performance.now(), r = f.apply(this, a), took = performance.now() - t; if (took > 50 || name === 'convertToBlob') say('call', name, Math.round(took)); if (r?.then) r.then(() => say('done', name, Math.round(performance.now() - t))); return r; }; }
        const raf = self.requestAnimationFrame; let asked = 0;
        if (raf) self.requestAnimationFrame = f => { const t = performance.now(); return raf(at => { const w = performance.now() - t; if (w > 150) say('raf late', Math.round(w)); f(at); }); };
        let last = performance.now(); setInterval(() => { const n = performance.now(); if (engine && n - last > 600) say('timer late', Math.round(n - last)); last = n; if (engine && ++beat % 8 === 0) say('beat'); }, 250); }`;
    browser.newPage = async (...a) => { const page = await np(...a), id = ++k;
        page.on('console', m => { const t = m.text(); if (t.startsWith('NOTE')) console.log(`NOTE ${stamp()} p${id}${t.slice(4, 200)}`); else if (/E798|E10022/.test(t)) console.log(`NOTE ${stamp()} p${id} ${t.slice(0, 160)}`); });
        await patchWorkersOn(page, inWorker);
        await page.route(/\/dist\/map-jr-gl(-maplibre-compat)?\.js$/, r => r.fulfill({contentType: 'text/javascript', body: `export * from '${new URL(r.request().url()).pathname.replace('.js', '.dev.js')}';`}));
        await page.addInitScript(() => { globalThis.__mapJrDebug = {length: 0, push: e => { console.log('NOTE', e[0], e[1], JSON.stringify(e[2])); }};
            let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 600) console.log('NOTE page timer late', Math.round(n), Math.round(n - last)); last = n; }, 250); });
        return page; };
}
/** What the areas share over the renderers: the count of failures. */
export const shared = {failed: 0};
/** The moves of worker maps to the main thread that the watch makes: a check named [worker] during one fails and says so (#4549). */
export const moves = trackMoves(browser);
export const check = (name, ok, detail = '') => { [ok, detail] = moves.result(name, ok, detail); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (process.env.DIAG) console.log(`NOTE ${new Date().toISOString().slice(14, 23)} check ${name.slice(0, 90)}`); if (!ok) shared.failed++; counted(); finished(name); };
const finished = watchdog(browser, message => { console.log(`FAIL  ${message}`); shared.failed++; });
const {counted, tally} = guard(message => { console.log(`FAIL  ${message}`); shared.failed++; });
export {tally};
// A check that cannot run in this browser prints SKIP with the reason; it is neither passed nor failed.
export const skip = (name, reason) => { moves.skip(); console.log(`SKIP  ${name} (${reason})`); counted(); finished(name); };
export const noCDP = `${browserName} has no CDP session for touch events`;
// The map is settled when it does not move and the camera has been the same for a quarter of a second. (A browser
// can report that the mouse was released before the page has handled the events, so `isMoving()` alone can be
// false before a drag and its inertia have started.)
export const settle = (page) => page.waitForFunction(() => {
    const m = window.map, c = m.getCenter(), pose = [c.lng, c.lat, m.getZoom(), m.getBearing(), m.getPitch(), m.isMoving()].join();
    if (pose !== window.settlePose) { window.settlePose = pose; window.settleAt = performance.now(); }
    return !m.isMoving() && performance.now() - window.settleAt > 250;
}, null, {polling: 50});
export const idle = (page) => page.waitForFunction(() => window.map.areTilesLoaded() && !window.map.isMoving(), null, {polling: 50, timeout: 30000});

// RENDERER=main or RENDERER=worker runs the checks of one renderer, and CI runs each in its own job (#519). The areas
// that run after the renderers (`pages-*`) run with RENDERER=main. Without the variable the suite runs everything.
export const only = process.env.RENDERER;
if (only && only !== 'main' && only !== 'worker') { console.log(`FAIL  RENDERER is "${only}". Write RENDERER=main or RENDERER=worker, or leave it out.`); process.exit(1); }
export const renderers = only ? [only] : ['main', 'worker'];

/**
 * Opens a new page of the demo with the renderer `mode` and waits for its map. The errors of the page go into
 * `errors`, which the runner checks once for each renderer after all of its areas.
 */
export async function openDemo(mode, errors) {
    const page = await browser.newPage({viewport: {width: 1000, height: 700}});
    // CPU_THROTTLE=4 slows the CPU of the page four times (Chromium only), as a loaded CI runner does (#328).
    if (process.env.CPU_THROTTLE) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: Number(process.env.CPU_THROTTLE)});
    page.on('pageerror', e => errors.push(e.message));
    // (The browser's own line for a 404 that a test asks for on purpose, from `/no-such-…` or from `/sparse<number>-…`, can come after that test.)
    // (WebKit keeps a context that loseContext() released on its list of active contexts until the canvas is collected,
    // so a page that makes and removes more than 16 maps gets these two lines from WebKit itself, about contexts that
    // the library has already lost; #776.)
    const webkitList = m => browserName === 'webkit' && /too many active WebGL contexts|loseContext: context already lost/.test(m.text());
    page.on('console', m => { if (m.type() === 'error' && !webkitList(m) && !(m.text().startsWith('Failed to load resource') && (m.location().url?.includes('/no-such-') || /\/sparse\d+-/.test(m.location().url ?? '') || m.location().url?.endsWith('/favicon.ico')))) errors.push(m.text() + (m.location().url ? ' (' + m.location().url + ')' : '')); });
    await page.goto(`${origin}/?renderer=${mode}`);
    await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
    // (An area starts when the demo map has its tiles and stands still, as it did for the checks after the first ones when
    // all of them ran on one page. A map that loads its tiles takes time on the thread of the page.)
    await idle(page).catch(() => {});
    return page;
}
