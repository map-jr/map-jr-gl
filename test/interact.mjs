// Drives the demo in Chromium and checks behavior in both renderer modes: node test/interact.mjs [outDir] [--area=name,…]
// (outDir is the directory for the screenshots, default .cache/shots.)
//
// The checks are in the files of test/interact/, one for each area (#1864). This file runs the areas of `areas` in each
// renderer, one after the other on one page of the demo, and then the areas of `after` once. An error that stops an area
// prints one FAIL and the next area goes on, on a new page, and so does a check that hangs (the watchdog closes the
// pages after CHECK_TIMEOUT).
// `--area=globe,queries` runs only the areas that it names, and `--except=globe,queries` runs all areas but those (CI
// splits the slow areas into a job of their own with these two, #3115); without either the run has the floor of `tally` below.
// `--floor=N` sets the floor of results for such a run (CI gives each of the two parts its own, which add up to the floor of a whole run).
// When an option is given more than once, the last one counts (the rerun of CI adds `--area=` for the failed areas).
import {browser, check, shared, tally, only, renderers, openDemo, moves} from './interact/setup.mjs';
import {workerRenders} from './launch.mjs';

// The areas that run in each renderer, in this order. A new check goes into the area of its feature.
const areas = ['drawing', 'globe', 'globe-drawing', 'camera-events', 'demo-map', 'images', 'gestures', 'geojson', 'events', 'requests',
    'lost-context', 'queries', 'terrain', 'label-queries', 'compat-api', 'lines-patterns', 'style-and-errors', 'raster',
    'worker-fallback', 'compat-warnings', 'terrain-queries', 'cooperative-gestures', 'controls', 'compat-projection',
    'compat-controls', 'compat-camera', 'popups-markers', 'elevation-and-hash', 'beside-maplibre'];
// The areas that run once after the renderers, with RENDERER=main or without RENDERER. Their checks open pages of their own.
const after = ['pages-compat', 'pages-terrain', 'pages-restart', 'pages-on-demand'];

const option = prefix => process.argv.findLast(a => a.startsWith(prefix))?.slice(prefix.length).split(',');
const chosen = option('--area='), except = option('--except=');
for (const [flag, list] of [['--area', chosen], ['--except', except]]) {
    const unknown = list?.filter(name => !areas.includes(name) && !after.includes(name));
    if (unknown?.length) {
        console.log(`FAIL  ${flag}: there is no area "${unknown.join('", "')}". Write one or more of ${[...areas, ...after].join(', ')}, separated by commas.`);
        process.exit(1);
    }
}
const runs = name => (!chosen || chosen.includes(name)) && !except?.includes(name);
// The areas that printed a FAIL, for the second run of CI (#3053). A failure that no area owns (the floor, the page errors)
// makes the list "all".
const failedAreas = new Set();
let owned = 0;
const inArea = async (name, run) => {
    const before = shared.failed, started = Date.now();
    try { await run(); } finally {
        console.log(`TIME  [${name}] ${((Date.now() - started) / 1000).toFixed(1)} s`);
        if (shared.failed > before) { failedAreas.add(name); owned += shared.failed - before; }
    }
};
const message = err => String(err?.message ?? err).split('\n')[0];

for (const mode of renderers) {
    const errors = [];
    let page;
    try {
        page = await openDemo(mode, errors);
        // Some browsers cannot make a WebGL context in a worker (WebKit on Linux and Windows, Safari before 16.4). The map
        // must then render on the main thread, and the tests of the worker have nothing to test.
        const canWorker = await workerRenders(page), workerCan = mode !== 'worker' || canWorker;
        if (!workerCan) console.log('INFO  [worker] this browser cannot render in a worker: the map must use the main thread');
        check(`[${mode}] loads with requested renderer`, await page.evaluate(() => window.map.renderer) === (workerCan ? mode : 'main'));
        // A page error belongs to the area that ran when it arrived, so the second run of CI takes only that area (#4939).
        const errorAreas = new Set();
        let seen = errors.length, lastArea;
        const ownErrors = name => { lastArea = name; if (errors.length > seen) { errorAreas.add(name); seen = errors.length; } };
        for (const name of areas.filter(runs)) {
            try {
                // (The areas share the page, as the checks did when they were one file: a new page for each area made a
                // check of #759 fail in two of three runs. After an area that failed, the next one gets a new page.)
                if (!page || page.isClosed()) page = await openDemo(mode, errors);
                const movedBefore = moves.on(page);
                await inArea(name, async () => (await import(`./interact/${name}.mjs`)).default({page, mode, errors, canWorker, workerCan}));
                // After the watch of a map of the page moved it to the main thread, each later map of that page starts on the
                // main thread (#4196), so the next area gets a new page and runs its [worker] checks in a worker again (#4549).
                if (moves.on(page) > movedBefore) {
                    console.log(`INFO  [${mode}] the watch moved a map of the page to the main thread in the area ${name}: the next area runs on a new page`);
                    await page.close().catch(() => {});
                    page = undefined;
                }
            } catch (err) {
                // A browser that stops the area (a timeout, a feature that is not there) is reported as one failure.
                // (An answer of the page brings the warnings that it printed before: a query fails just before the watch says that it
                // moved the map, and that warning then counted against the first check of the next area, #5797.)
                await Promise.race([page?.evaluate(() => 0).catch(() => {}), new Promise(r => setTimeout(r, 2000))]);
                const before = shared.failed;
                check(`[${mode}] the test run was completed`, false, `(area ${name}) ${message(err)}`);
                failedAreas.add(name); owned += shared.failed - before;
                await page?.close().catch(() => {});
                page = undefined;
            }
            ownErrors(name);
        }
        await page?.close().catch(() => {});
        // An error that arrives after the last area ended (while the page closes) belongs to the last area.
        if (lastArea) ownErrors(lastArea);
        const failedBefore = shared.failed;
        check(`[${mode}] no page errors`, errors.length === 0, errors.slice(0, 3).join(' | ') + (errorAreas.size ? ` (in the areas ${[...errorAreas].join(', ')})` : ''));
        if (shared.failed > failedBefore && errorAreas.size) { for (const name of errorAreas) failedAreas.add(name); owned += shared.failed - failedBefore; }
    } catch (err) {
        check(`[${mode}] the test run was completed`, false, message(err));
        await page?.close().catch(() => {});
    }
}
if (only !== 'worker') {
    for (const name of after.filter(runs)) {
        try {
            await inArea(name, async () => (await import(`./interact/${name}.mjs`)).default());
        } catch (err) {
            const before = shared.failed;
            check('[main] the test run was completed', false, `(area ${name}) ${message(err)}`);
            failedAreas.add(name); owned += shared.failed - before;
        }
    }
}

// (Chromium on 2026-11-19 printed 218 results with RENDERER=main and 160 with RENDERER=worker. A run of some areas
// with --area or --except has no floor.)
tally(Number(option('--floor=')?.[0]) || (chosen || except ? 0 : (renderers.includes('main') ? 199 : 0) + (renderers.includes('worker') ? 147 : 0)));
await browser.close();
// The last line for the CI rerun: the areas with a failure, or "all" when a failure belongs to no area.
if (shared.failed) console.log(`AREAS-FAILED: ${shared.failed > owned ? 'all' : [...failedAreas].join(',')}`);
process.exit(shared.failed ? 1 : 0);
