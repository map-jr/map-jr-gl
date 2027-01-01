// Writes the current test and MapLibre coverage figures into docs/development.md, a short table of them into the README,
// the sizes and the speed into docs/reference/size-and-speed.md, and the same figures to docs/status.json, which the docs
// site can read. The package does not publish that file ("files" of
// package.json lists docs/*.md only).
// Run with: pnpm status   (run `pnpm build` first; `pnpm test:render` writes the status of each render test)
import {execFileSync, execSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {gzipSync} from 'node:zlib';
import {compatibilityBlock, serverBlock, serverFigures, serverRow, sizesBlock, speedBlock, speedBrowsers, speedFigures, statusBlock, gpuSystems} from './status-tables.mjs';
import {trackedSummary} from '../test/conformance/render-summary.mjs';

const root = new URL('..', import.meta.url).pathname;
// The figures of the server render compared with the map, from the lines of test/conformance/render-server.json (a run is not needed).
const server = serverFigures(JSON.parse(readFileSync(root + 'test/conformance/render-server.json', 'utf8')));
const withServer = f => ({...f, compatibility: [...f.compatibility.filter(c => c.area !== serverRow(server).area), serverRow(server)], server});
/** Writes the section of docs/reference/server.md. */
const writeServerDoc = () => {
    const doc = root + 'docs/reference/server.md', text = readFileSync(doc, 'utf8');
    if (!/<!-- server-areas:start -->[\s\S]*<!-- server-areas:end -->/.test(text)) { console.error('docs/reference/server.md has no server-areas markers'); process.exit(1); }
    writeFileSync(doc, text.replace(/<!-- server-areas:start -->[\s\S]*<!-- server-areas:end -->/, () => serverBlock(server)));
};
/** Writes the short table of the README and the complete one of docs/development.md. */
const writeStatus = figures => {
    for (const [file, name, block] of [['README.md', 'status', statusBlock(figures)], ['docs/development.md', 'compatibility', compatibilityBlock(figures)]]) {
        const text = readFileSync(root + file, 'utf8'), part = new RegExp(`<!-- ${name}:start -->[\\s\\S]*<!-- ${name}:end -->`);
        if (!part.test(text)) { console.error(`${file} has no ${name} markers`); process.exit(1); }
        writeFileSync(root + file, text.replace(part, () => block));
    }
};
// The speed: from the results of the workflow "Browsers", which measures each push to main next to MapLibre GL JS. The
// branch bench-results has the last run only (one commit, pushed with force), so the earlier runs are read from the
// artifacts `results-<runner>-<browser>` of the workflow, which GitHub keeps for 90 days. `gh` must be logged in.
// The tables have the systems with a GPU only (`gpuSystems`).
const runners = {darwin: 'macos-latest'}, searched = 40;
const readSpeed = () => {
    const gh = path => execFileSync('gh', ['api', `repos/map-jr/map-jr-gl/actions/artifacts${path}`], {cwd: root, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1e8, timeout: 120000});
    const dir = mkdtempSync(tmpdir() + '/map-jr-speed-');
    const read = (id, file) => () => {
        writeFileSync(`${dir}/run.zip`, gh(`/${id}/zip`));
        // A run whose benchmark failed can have no file of that name in its artifact.
        try { return execFileSync('unzip', ['-p', `${dir}/run.zip`, file], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8}); } catch { return null; }
    };
    try {
        const runs = {};
        for (const os in gpuSystems) for (const browser in speedBrowsers) {
            // The last runs of main, newest first. The limit keeps the figures recent.
            const {artifacts} = JSON.parse(gh(`?name=results-${runners[os]}-${browser}&per_page=${searched}`));
            runs[`${os}-${browser}.json`] = artifacts.filter(a => !a.expired && a.workflow_run?.head_branch === 'main').map(a => read(a.id, `${os}-${browser}.json`));
        }
        return speedFigures(runs);
    }
    finally { rmSync(dir, {recursive: true, force: true}); }
};
/** Writes the page of the user docs that is the home of the sizes and the speeds. */
const writeSizeAndSpeed = figures => {
    const guide = root + 'docs/reference/size-and-speed.md';
    if (!existsSync(guide)) return;
    let text = readFileSync(guide, 'utf8').replace(/<!-- sizes:start -->[\s\S]*<!-- sizes:end -->/, () => sizesBlock(figures));
    if (figures.speed) text = text.replace(/<!-- speed:start -->[\s\S]*<!-- speed:end -->/, () => speedBlock(figures.speed, figures.maplibre));
    writeFileSync(guide, text);
};
// `node scripts/status.mjs --speed` reads only the speed again, and keeps the other figures of docs/status.json.
if (process.argv.includes('--speed')) {
    const old = JSON.parse(readFileSync(root + 'docs/status.json', 'utf8'));
    let speed;
    try { speed = readSpeed(); } catch (e) { console.error(e.message); process.exit(1); }
    const figures = {...old, speed};
    writeFileSync(root + 'docs/status.json', JSON.stringify(figures, null, 2) + '\n');
    writeStatus(figures);
    writeSizeAndSpeed(figures);
    process.exit(0);
}
// `node scripts/status.mjs --server` rewrites only the parts of the server figures (the row of docs/development.md, the table of server.md and docs/status.json), from the other figures of docs/status.json.
if (process.argv.includes('--server')) {
    const old = JSON.parse(readFileSync(root + 'docs/status.json', 'utf8')), figures = withServer(old);
    writeFileSync(root + 'docs/status.json', JSON.stringify(figures, null, 2) + '\n');
    writeStatus(figures);
    writeServerDoc();
    process.exit(0);
}
const run = cmd => { try { return execSync(cmd, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}); } catch (e) { return String(e.stdout ?? '') + String(e.stderr ?? ''); } };
const num = (text, re) => +(re.exec(text)?.[1] ?? NaN);

const unit = run('node --experimental-transform-types --no-warnings --test test/unit/*.test.ts');
const expr = run('node test/conformance/expressions.mjs');
const api = run('node test/conformance/api.mjs --write');
const spec = run('node test/conformance/spec.mjs');
// The totals follow from the status of each test and the labels, so they are computed here and not committed (#1861, #1915).
const render = existsSync(root + 'test/conformance/render-tests.json') ? trackedSummary(new URL('../test/conformance/', import.meta.url)).totals : null;
// The sizes are the bytes that `pnpm test:size` prints (scripts/size-check.mjs), which has the limits.
const bytes = (dir, files) => [...files].reduce((n, f) => n + gzipSync(readFileSync(root + dir + f)).length, 0);
// A page script is the file of the entry and the files that it imports when it loads (not the ones that it imports on demand).
const upFront = (file, seen = new Set()) => {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const m of readFileSync(root + 'dist/' + file, 'utf8').matchAll(/(?:import|export)\s*(?:[^'"()]*?from\s*)?["']\.\/([^"']+)["']/g)) upFront(m[1], seen);
    return seen;
};
const page = bytes('dist/', upFront('map-jr-gl.js')), compat = bytes('dist/', upFront('map-jr-gl-maplibre-compat.js')), worker = bytes('dist/', ['map-jr-gl-worker.js']);
const ml = JSON.parse(readFileSync(root + 'node_modules/maplibre-gl/package.json', 'utf8')).version;
const mlPage = bytes('node_modules/maplibre-gl/dist/', ['maplibre-gl.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl.css']), mlWorker = bytes('node_modules/maplibre-gl/dist/', ['maplibre-gl-worker.mjs']);

// A fixture that expects a compile error passes when the development build gives MapLibre's error: the production
// build does not check expressions (the owner, 2026-11-16; #2702).
const exprPass = num(expr, /(\d+) pass/) + num(expr, /Development build: (\d+) of/), exprAll = num(expr, /of (\d+) \(/);
// The results of the plugin tests are in docs/ecosystem.md (see test/conformance/plugins.mjs and ecosystem.mjs).
const eco = existsSync(root + 'docs/ecosystem.md') ? readFileSync(root + 'docs/ecosystem.md', 'utf8') : '';
const ran = /\*\*(\d+) of (\d+) scenarios pass/.exec(eco), audited = /\*\*(\d+) of (\d+) packages\*\*/.exec(eco), pages = /\*\*(\d+) of (\d+) pages work/.exec(eco);
const tests = {text: 'Tests against MapLibre GL JS', href: 'docs/development.md#tests-against-maplibre-gl-js'}, renderTests = {text: 'Render tests', href: 'docs/development.md#render-tests'};
let speed;
try { speed = readSpeed(); } catch (e) { console.warn(`status: ${e.message}`); }
const jsonFile = root + 'docs/status.json', before = existsSync(jsonFile) ? JSON.parse(readFileSync(jsonFile, 'utf8')) : {};
const figures = withServer({
    maplibre: ml,
    unitTests: {pass: num(unit, /# pass (\d+)/), fail: num(unit, /# fail (\d+)/)},
    // In bytes (gzip). What a map downloads (the page script up front and the worker file) for each entry, and the server
    // renderer (the owner, 2026-12-11 in #2255, removed the rows of each file alone and the row of the target).
    sizes: [
        {file: 'Page script and worker file of `@map-jr/map-jr-gl`', bytes: page + worker, maplibreBytes: mlPage + mlWorker},
        {file: 'Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat`', bytes: compat + worker, maplibreBytes: mlPage + mlWorker},
        {file: 'Server renderer', bytes: bytes('dist/', upFront('server.js')), maplibreBytes: null},
    ],
    compatibility: [
        {area: 'MapLibre expression tests', passing: exprPass, total: exprAll, maplibre: exprAll - num(expr, /MapLibre GL JS fails (\d+)/), both: exprPass, plus: 0, details: tests},
        {area: 'Methods of the MapLibre `Map` class', passing: num(api, /coverage: (\d+)/), total: num(api, /of (\d+) methods/), details: {text: 'Map methods', href: 'docs/reference/maplibre-compat.md#map'}},
        {area: 'Properties of the MapLibre style specification', passing: num(spec, /: (\d+) of/), total: num(spec, /of (\d+) properties/), maplibre: num(spec, /MapLibre GL JS: (\d+) of/), both: num(spec, /Both read: (\d+)/), plus: num(spec, /only this library reads: (\d+)/), plusNames: /Only this library reads: (.*)/.exec(spec)[1].split(', '), details: tests},
        ...(ran ? [{area: 'MapLibre plugins, run in a browser', passing: +ran[1], total: +ran[2], details: {text: 'Plugins that were run', href: 'docs/ecosystem.md#plugins-that-were-run'}}] : []),
        ...(audited ? [{area: 'Plugins and frameworks, read from npm', passing: +audited[1], total: +audited[2], details: {text: 'Each package', href: 'docs/ecosystem.md#each-package'}}] : []),
        ...(pages ? [{area: 'Example pages of the MapLibre documentation', passing: +pages[1], total: +pages[2], details: {text: 'Example pages', href: 'docs/ecosystem.md#the-example-pages-of-maplibre-gl-js'}}] : []),
        // "near" includes the tests that are the same (see test/conformance/render-summary.mjs).
        // MapLibre GL JS passes every test against its own images, so its figure is the whole count. The tests where it
        // does not draw the expected image and this library draws what the test means are in the note (`maplibreDiffers`).
        ...(render ? [{area: 'MapLibre render tests, the same', passing: render.match, total: render.run, maplibre: render.run, both: render.match, plus: 0, details: renderTests},
            {area: 'MapLibre render tests, the same or near', passing: render.near, total: render.run, maplibre: render.run, both: render.near, plus: 0, details: renderTests,
                note: `${render.differWontfix} differ on purpose; MapLibre GL JS itself differs from the expected image in ${render.maplibreDiffers} tests where this library draws what the test means`}] : []),
    ],
    // The parts of the totals above that the tables do not show.
    expressions: {wontfix: num(expr, /wontfix (\d+)/), later: num(expr, /later (\d+)/), fail: num(expr, /no label: (\d+)/)},
    mapMethods: {noEffect: num(api, /no effect: (\d+)/), internal: num(api, /not counted: (\d+)/)},
    styleProperties: {notRead: num(spec, /not read: (\d+)/), fewerExpressionInputs: num(spec, /fewer expression inputs: (\d+)/)},
    ...(render ? {renderTests: {differ: render.differ, differWontfix: render.differWontfix, differLater: render.differLater, skipped: render.skipped}} : {}),
    // Without a network or ten complete runs, the speed of docs/status.json stays.
    ...(speed ?? before.speed ? {speed: speed ?? before.speed} : {}),
});
writeFileSync(jsonFile, JSON.stringify(figures, null, 2) + '\n');
writeStatus(figures);
writeSizeAndSpeed(figures);
writeServerDoc();
console.log(compatibilityBlock(figures).split('\n').slice(3, -1).join('\n'));
