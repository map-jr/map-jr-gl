// The shared part of the browser checks of test/interact.mjs: the browser, the demo server, the result lines and the
// helpers that the areas of test/interact/ import. Each area is a function that test/interact.mjs calls.
import {launch, browserName} from '../launch.mjs';
import {watchdog} from '../watchdog.mjs';
import {guard} from '../suite-guard.mjs';
import {trackMoves} from '../worker-moves.mjs';

/** The directory for the screenshots (the first argument that is not an option; Playwright creates it). */
export const out = process.argv.slice(2).find(a => !a.startsWith('--')) || '.cache/shots';
export const browser = await launch();
export const origin = `http://localhost:${process.env.PORT || 8080}`; // (the demo server; PORT lets two runs use two servers)
/** What the areas share over the renderers: the count of failures and the frames of the main renderer in a blocked page. */
export const shared = {failed: 0, mainFrames: 0};
/** The moves of worker maps to the main thread that the watch makes: a check named [worker] during one fails and says so (#4549). */
export const moves = trackMoves(browser);
export const check = (name, ok, detail = '') => { [ok, detail] = moves.result(name, ok, detail); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${detail}`); if (!ok) shared.failed++; counted(); finished(name); };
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
    // (A browser without OffscreenCanvas, as WebKit on Windows, cannot decode elevation tiles, and the map says so with
    // E2106 when the checks of the demo map turn on its terrain. The checks that need the heights print SKIP; #2875. In a
    // browser that has OffscreenCanvas, E2106 stays a page error.)
    let noOffscreen = false;
    const noDecoding = m => noOffscreen && /E2106 .*Elevation tiles need a browser or decodeImage/.test(m.text());
    page.on('console', m => { if (m.type() === 'error' && !webkitList(m) && !noDecoding(m) && !(m.text().startsWith('Failed to load resource') && (m.location().url?.includes('/no-such-') || /\/sparse\d+-/.test(m.location().url ?? '') || m.location().url?.endsWith('/favicon.ico')))) errors.push(m.text() + (m.location().url ? ' (' + m.location().url + ')' : '')); });
    await page.goto(`${origin}/?renderer=${mode}`);
    noOffscreen = await page.evaluate(() => typeof OffscreenCanvas === 'undefined');
    await page.waitForFunction(() => window.mapLoaded, null, {timeout: 30000});
    // (An area starts when the demo map has its tiles and stands still, as it did for the checks after the first ones when
    // all of them ran on one page. A map that loads its tiles takes time on the thread of the page.)
    await idle(page).catch(() => {});
    return page;
}
