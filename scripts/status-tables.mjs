// The blocks that `pnpm status` (scripts/status.mjs) writes into the README and the pages of docs/, from the figures that it also writes to
// docs/status.json. A cell of these tables has a name, one number or a link, so that a reader can compare the numbers
// of a column (#1113). This file runs nothing, so that test/unit/status-tables.test.ts can test it.
import {share, table} from '../test/conformance/report.mjs';

/** The area of a fixture of render-server.json that the row below it groups by, and the least number of fixtures that an area needs to have a row. */
export const serverAreaMinimum = 10;
export const serverArea = {text: 'Server render compared with the map', href: 'docs/reference/server.md#server-render-compared-with-the-map'};

const kb = bytes => bytes === null || bytes === undefined ? '' : (bytes / 1024).toFixed(1);

/** The measures of the speed tables: the field of a row and the sentence above its table. */
export const speedMeasures = [
    {key: 'load', title: 'Load to idle, in milliseconds. A ratio below 1 means that Map Jr. GL is faster.'},
    {key: 'moving', title: 'Frames per second while the map moves. A ratio above 1 means that Map Jr. GL is faster.'},
    {key: 'markers', title: 'Frames per second while a map with 10,000 markers moves. A ratio above 1 means that Map Jr. GL is faster.'},
];

// A row of the compatibility table (see `statusBlock`).
function compatibilityRow(c) {
    const details = `[${c.details.text}](${c.details.href})`;
    if (c.maplibre == null) return [c.area, `${c.passing} of ${c.total}`, '—', share(c.passing, c.total), details];
    const ratio = Math.min(100, c.both / c.maplibre * 100).toFixed(1) + '%';
    return [c.area, `${c.passing} of ${c.total}`, `${c.maplibre} of ${c.total}`, c.plus ? `${ratio}, ${c.plus} more than MapLibre GL JS` : ratio, details];
}

const median = values => { const v = [...values].sort((a, b) => a - b), h = v.length >> 1; return v.length ? (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) : 0; };

/**
 * The status block of the README: the downloads, the average of each measure of the speed, and the render tests and the
 * plugins that work. The page docs/reference/size-and-speed.md has the figures of each browser, and docs/development.md
 * has the complete compatibility table (`compatibilityBlock`).
 * @param f the figures of docs/status.json: `maplibre` (the version), `sizes` (rows of `{file, bytes, maplibreBytes}`,
 * where `maplibreBytes` is null when MapLibre GL JS has no such file), `compatibility` (see `compatibilityBlock`) and
 * `speed` (see `speedBlock`), which can be missing.
 */
export function statusBlock(f) {
    const rows = [['Download with `createMap`', 'map-jr-gl`'], ['Download with the MapLibre compat entry', 'maplibre-compat`']].flatMap(([name, end]) => {
        const s = f.sizes.find(row => row.file.endsWith(end));
        return s ? [[name, `${kb(s.bytes)} KB`, `${kb(s.maplibreBytes)} KB`]] : [];
    });
    const names = {load: ['Time to show a complete map', ' ms'], moving: ['Frames per second while the map moves', ''], markers: ['Frames per second with 10,000 markers', '']};
    // A row without a figure of one library is not a comparison, so it is left out of the average.
    const compared = key => (f.speed?.rows ?? []).map(row => row[key]).filter(pair => typeof pair?.maplibre === 'number' && typeof pair.mapJr === 'number');
    for (const {key} of speedMeasures) {
        const pairs = compared(key);
        if (pairs.length) rows.push([names[key][0], ...['mapJr', 'maplibre'].map(lib => Math.round(pairs.reduce((sum, pair) => sum + pair[lib], 0) / pairs.length).toLocaleString('en') + names[key][1])]);
    }
    const of = start => { const c = f.compatibility.find(row => row.area.startsWith(start)); return c && `${c.passing.toLocaleString('en')} of ${c.total.toLocaleString('en')}`; };
    const near = of('MapLibre render tests, the same or near'), plugins = of('MapLibre plugins');
    return ['<!-- status:start -->',
        ...table(['', 'Map Jr. GL', `MapLibre GL JS ${f.speed?.maplibre ?? f.maplibre}`], rows, [1, 2]), '',
        `Downloads are compressed with gzip. The components for Vue, React and Svelte add less than 6 KB.${f.speed ? ` The speed is the average of ${[...new Set(f.speed.rows.map(row => row.browser))].join(' and ')} on a Mac with an Apple M1, from the median of ${f.speed.runs} runs in each browser.` : ''}`, '',
        ...near ? [`Map Jr. GL draws ${near} render tests of MapLibre GL JS the same or nearly the same.${plugins ? ` Of the browser tests with plugins for MapLibre GL JS, ${plugins} pass. See [Plugins that were run](docs/ecosystem.md#plugins-that-were-run) for the list.` : ''}`] : [],
        '<!-- status:end -->'].join('\n');
}

/**
 * The compatibility table of docs/development.md, with the count of the unit tests.
 * @param f the figures of docs/status.json: `maplibre` (the version), `unitTests` (`{pass, fail}`) and `compatibility`
 * (rows of `{area, passing, total, maplibre, both, plus, plusNames, note, details: {text, href}}`, where `maplibre` is
 * the number that MapLibre GL JS itself passes on the same list (absent when the list is measured against MapLibre GL JS
 * already), `both` the number that both pass, `plus` the number that only this library passes and `note` a sentence for
 * a sentence below the table).
 */
export function compatibilityBlock(f) {
    // The links of docs/status.json count from the root, and this table is in docs/.
    const rows = f.compatibility.map(c => compatibilityRow({...c, details: {...c.details, href: c.details.href.replace(/^docs\/(development\.md(?=#))?/, '')}}));
    return ['<!-- compatibility:start -->',
        `These figures are written by \`pnpm status\`. They compare the entry \`@map-jr/map-jr-gl/maplibre-compat\` with MapLibre GL JS ${f.maplibre}. The file [status.json](status.json) has the same figures.`, '',
        `Unit tests: ${f.unitTests.pass} pass and ${f.unitTests.fail} fail.`, '',
        ...table(['Area', 'Map Jr. GL', 'MapLibre GL JS', 'Map Jr. GL / MapLibre GL JS', 'Details'], rows, [1, 2, 3]), '',
        'The column "Map Jr. GL / MapLibre GL JS" is the part of the items that MapLibre GL JS passes that this library also passes, and the text "N more" counts the items that this library passes and MapLibre GL JS does not. Where MapLibre GL JS has no figure, the list is measured against MapLibre GL JS already, and the column shows the share of all items. The scripts compute each figure; the style specification count follows `sdk-support` of the specification, with the exceptions that `test/conformance/spec.mjs` lists.', '',
        ...f.compatibility.filter(c => c.plusNames?.length).flatMap(c => [`Map Jr. GL also reads ${c.plus} ${c.area.includes('style') ? 'properties' : 'items'} that MapLibre GL JS does not support: ${c.plusNames.join(', ')}.`, '']),
        ...f.compatibility.filter(c => c.note).flatMap(c => [`${c.area}: ${c.note}.`, '']),
        'An expression test that expects a compile error passes when the development build gives the error of MapLibre GL JS. The production build does not check expressions.',
        '<!-- compatibility:end -->'].join('\n');
}

/**
 * The size table of docs/reference/size-and-speed.md: the download of each entry and of the server renderer.
 * @param f the figures of docs/status.json, as for `statusBlock`.
 */
export function sizesBlock(f) {
    return ['<!-- sizes:start -->',
        `Sizes in KB, compressed with gzip, next to MapLibre GL JS ${f.maplibre}. The page script of MapLibre GL JS includes its CSS. The page script of Map Jr. GL is the file of the entry and the files that it imports when it loads.`, '',
        ...table(['File', 'Map Jr. GL', 'MapLibre GL JS', 'Share'], f.sizes.map(s => [s.file, kb(s.bytes), kb(s.maplibreBytes), s.maplibreBytes ? share(s.bytes, s.maplibreBytes) : '']), [1, 2, 3]),
        '<!-- sizes:end -->'].join('\n');
}

/**
 * The systems of the workflow Browsers that draw with a GPU. The documentation compares the speed on these only (the
 * owner, 2026-12-23): the Linux and Windows runners draw in software, which no user of a map does. WebKit names its GPU
 * "Apple GPU" on each system, so the text `env` of a run cannot decide this.
 */
export const gpuSystems = {darwin: 'macOS'};

/** The browsers of the workflow Browsers, as the names of its files give them. */
export const speedBrowsers = {chromium: 'Chromium', firefox: 'Firefox', webkit: 'WebKit'};

/** The number of complete runs whose median is a figure of the speed tables. One run can be far from the usual result (#6029). */
export const speedRunCount = 10;

// The figures of one browser in one run of the workflow Browsers, from the text of its result file, or null when the
// run has no figure of Map Jr. GL. A figure that the run did not produce is missing, not zero: `maplibre` of a pair is
// null, or the whole pair is null. A file that is not valid JSON is skipped with a warning.
function speedRun(os, b, text) {
    const figure = v => typeof v === 'number' && isFinite(v) ? v : null;
    let r = null;
    try { r = text && JSON.parse(text); } catch { console.warn(`status: ${os}-${b}.json of a run of Browsers is not valid JSON; the run is left out.`); }
    if (!r) return null;
    // (The page of #29 has one entry for each scenario and library, with the median of each measure as a field.)
    const at = (scenario, lib, field) => figure(r.bench?.find(x => x.scenario === scenario && x.lib === lib)?.[field]);
    // The worker renderer where the run measured it, and the main thread otherwise.
    const pair = (scenario, field) => {
        const a = at(scenario, 'maplibre', field), c = at(scenario, 'worker', field) ?? at(scenario, 'main', field);
        return c === null ? null : {maplibre: a, mapJr: c};
    };
    const load = pair('load', 'load'), moving = pair('camera', 'panFps'), markers = pair('markers10000', 'panFps');
    if (!load && !moving && !markers) return null;
    // (The run names the MapLibre GL JS it measured in `env`, which can differ from the one installed here: #2765.)
    return {date: r.date, commit: r.commit, maplibre: /MapLibre GL JS (\S+)/.exec(r.env ?? '')?.[1] ?? '',
        row: {system: gpuSystems[os], browser: speedBrowsers[b], renderer: at('load', 'worker', 'load') === null ? 'main' : 'worker', load, moving, markers}};
}

// A run of a browser counts when it has a figure of both libraries for each measure.
const complete = row => !!row && speedMeasures.every(({key}) => row[key]?.maplibre != null && row[key].mapJr !== null);

/**
 * The figures of the speed tables: for each browser, the median of each figure over its last `speedRunCount` complete
 * runs (each browser runs in a job of its own, on its own machine). A run that lacks a figure is left out, and so is a
 * run that measured another version of MapLibre GL JS than the newest complete run of that browser. A browser with no
 * complete run has no row, with a warning. A run is read only while more runs are needed.
 * @param runs for each result file (`<system>-<browser>.json`), its runs, newest first; a run is a function that returns
 * the text of the file, or null when the run has none.
 * @returns `{date, from, commit, runs, maplibre?, rows}`: `date` and `commit` are of the newest run, and `from` is the
 * date of the oldest.
 * @throws when a browser has fewer than `speedRunCount` complete runs (but some), or when no browser has one, or when
 * the browsers measured different versions of MapLibre GL JS.
 */
export function speedFigures(runs) {
    const browsers = [];
    for (const os in gpuSystems) for (const b in speedBrowsers) {
        const file = `${os}-${b}.json`, name = `${speedBrowsers[b]} on ${gpuSystems[os]}`, used = [];
        for (const read of runs[file] ?? []) {
            const run = speedRun(os, b, read());
            if (complete(run?.row) && (!used.length || run.maplibre === used[0].maplibre)) used.push(run);
            if (used.length === speedRunCount) break;
        }
        if (used.length) browsers.push({name, used});
        else console.warn(`status: ${name} has no complete run of the workflow Browsers, so the speed tables have no row for it.`);
    }
    const all = browsers.flatMap(b => b.used).sort((a, b) => a.date.localeCompare(b.date)), newest = all.at(-1);
    const fail = text => { throw new Error(`${text} A complete run has a figure of both libraries for each measure. The speed is not changed.`); };
    if (!newest) fail('No browser has a complete run of the workflow Browsers.');
    for (const {name, used} of browsers) {
        const count = used[0].maplibre === newest.maplibre ? used.length : 0;
        if (count < speedRunCount) fail(`The speed needs ${speedRunCount} complete runs of the workflow Browsers, and ${name} has ${count}${newest.maplibre ? ` with MapLibre GL JS ${newest.maplibre}` : ''}.`);
    }
    const rows = browsers.map(({used}) => ({...used[0].row, ...Object.fromEntries(speedMeasures.map(({key}) =>
        [key, Object.fromEntries(['maplibre', 'mapJr'].map(lib => [lib, median(used.map(run => run.row[key][lib]))]))]))}));
    return {date: newest.date, from: all[0].date, commit: newest.commit, runs: speedRunCount, ...newest.maplibre ? {maplibre: newest.maplibre} : {}, rows};
}

/**
 * The speed block of docs/reference/size-and-speed.md: one table for each measure, with one number in each cell.
 * @param speed the result of `speedFigures`: `date`, `from`, `commit`, `runs`, `maplibre` (the version that the runs measured, when they recorded one) and `rows`. A row has `system`, `browser` and, for each key of `speedMeasures`, the
 * pair `{maplibre, mapJr}` or null when the run has no result for it.
 * @param installed the version of MapLibre GL JS in node_modules, for a run that recorded none.
 */
export function speedBlock(speed, installed) {
    // The version that the run measured, or the installed one for results of a run that did not record it (#2765).
    const maplibre = speed.maplibre ?? installed;
    const number = (n, digits = 0) => typeof n === 'number' && isFinite(n) ? n.toFixed(digits) : '';
    return ['<!-- speed:start -->',
        `The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with Map Jr. GL and MapLibre GL JS ${maplibre}. The machines are virtual Macs with the GPU of an Apple M1. Each figure is the median of ${speed.runs} runs from ${speed.from.slice(0, 10)} to ${speed.date.slice(0, 10)}, and the newest run is for commit ${speed.commit.slice(0, 7)}. Map Jr. GL uses the worker renderer where the browser has it. The ratio is Map Jr. GL divided by MapLibre GL JS.`,
        ...speedMeasures.flatMap(m => ['', m.title, '',
            ...table(['System, browser', 'MapLibre GL JS', 'Map Jr. GL', 'Ratio'], speed.rows.filter(r => r[m.key]).map(r => [`${r.system}, ${r.browser}`, number(r[m.key].maplibre), number(r[m.key].mapJr), number(r[m.key].mapJr / r[m.key].maplibre, 2)]), [1, 2, 3])]),
        '<!-- speed:end -->'].join('\n');
}

const shown = n => n.toFixed(1) + '%';

/**
 * The figures of the server render compared with the map, from the lines of test/conformance/render-server.json (the
 * percent of pixels that differ for each fixture). An area is the part of the fixture name before the first `-` or `/`.
 * An area with fewer than `serverAreaMinimum` fixtures is part of "Other".
 * @param scores the object of render-server.json.
 * @returns `{total, within1, within5, median, areas}`, where `areas` has rows of the same figures with `area`.
 */
export function serverFigures(scores) {
    const figures = list => ({total: list.length, within1: list.filter(v => v <= 1).length, within5: list.filter(v => v <= 5).length, median: Math.round(median(list) * 10) / 10});
    const by = {};
    for (const id in scores) (by[id.split(/[-/]/)[0]] ??= []).push(scores[id]);
    const other = [];
    const areas = Object.keys(by).sort().flatMap(a => by[a].length >= serverAreaMinimum ? [{area: a, ...figures(by[a])}] : (other.push(...by[a]), []));
    return {...figures(Object.values(scores)), areas: [...areas, ...other.length ? [{area: 'Other', ...figures(other)}] : []]};
}

/** The row of the compatibility table for the server figures (the same cells as `compatibilityRow`). */
export const serverRow = server => ({area: 'Server render compared with the map', passing: server.within5, total: server.total, details: serverArea});

/** The row of the table as text, for the unit test. */
export const serverRowText = server => `| ${compatibilityRow(serverRow(server)).join(' | ')} |`;

/** The table by area of docs/reference/server.md, between its markers. `server` is the result of `serverFigures`. */
export function serverBlock(server) {
    const name = a => a === 'Other' || a === 'All' ? a : '`' + a + '`';
    return ['<!-- server-areas:start -->',
        ...table(['Area', 'Fixtures', 'Within 1 %', 'Within 5 %', 'Median'],
            [...server.areas, {area: 'All', ...server}].map(a => [name(a.area), a.total, a.within1, a.within5, shown(a.median)]), [1, 2, 3, 4]),
        '<!-- server-areas:end -->'].join('\n');
}
