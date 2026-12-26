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
        `Downloads are compressed with gzip. The components for Vue, React and Svelte add less than 6 KB.${f.speed ? ` The speed is the average of ${[...new Set(f.speed.rows.map(row => row.browser))].join(' and ')} on a Mac with an Apple M1.` : ''}`, '',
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

/**
 * The figures of the speed tables, from the files of the branch bench-results (`<system>-<browser>.json`).
 * A system and browser that has a file gets a row when the run has a figure of Map Jr. GL for any measure. A figure
 * that MapLibre GL JS did not produce in that run is `null` in the pair, and its cells stay empty, so one failed
 * measurement does not remove the row (#3775). A file that is not valid JSON is skipped with a warning.
 * @param show reads a file of the branch and returns its text, or null when it is missing.
 * @returns `{date, commit, maplibre?, rows}`, or null when no file has a figure.
 */
export function speedFigures(show) {
    const browsers = {chromium: 'Chromium', firefox: 'Firefox', webkit: 'WebKit'}, rows = [];
    let commit = '', date = '', maplibre = '';
    const figure = v => typeof v === 'number' && isFinite(v) ? v : null;
    for (const os in gpuSystems) for (const b in browsers) {
        const text = show(`${os}-${b}.json`);
        let r = null;
        try { r = text && JSON.parse(text); } catch { console.warn(`status: ${os}-${b}.json on bench-results is not valid JSON; the row is left out.`); }
        if (!r) continue;
        // (The page of #29 has one entry for each scenario and library, with the median of each measure as a field.)
        const at = (scenario, lib, field) => figure(r.bench?.find(x => x.scenario === scenario && x.lib === lib)?.[field]);
        // The worker renderer where the run measured it, and the main thread otherwise.
        const pair = (scenario, field) => {
            const a = at(scenario, 'maplibre', field), c = at(scenario, 'worker', field) ?? at(scenario, 'main', field);
            return c === null ? null : {maplibre: a, mapJr: c};
        };
        const load = pair('load', 'load'), moving = pair('camera', 'panFps'), markers = pair('markers10000', 'panFps');
        if (!load && !moving && !markers) continue;
        // (The run names the MapLibre GL JS it measured in `env`, which can differ from the one installed here: #2765.)
        if (r.date > date) { date = r.date; commit = r.commit; maplibre = /MapLibre GL JS (\S+)/.exec(r.env ?? '')?.[1] ?? ''; }
        rows.push({system: gpuSystems[os], browser: browsers[b], renderer: at('load', 'worker', 'load') === null ? 'main' : 'worker', load, moving, markers});
    }
    return rows.length ? {date, commit, ...maplibre ? {maplibre} : {}, rows} : null;
}

/**
 * The speed block of docs/reference/size-and-speed.md: one table for each measure, with one number in each cell.
 * @param speed `date`, `commit`, `maplibre` (the version that the run measured, when it recorded one) and `rows`. A row has `system`, `browser` and, for each key of `speedMeasures`, the
 * pair `{maplibre, mapJr}` or null when the run has no result for it.
 * @param installed the version of MapLibre GL JS in node_modules, for a run that recorded none.
 */
export function speedBlock(speed, installed) {
    // The version that the run measured, or the installed one for results of a run that did not record it (#2765).
    const maplibre = speed.maplibre ?? installed;
    const number = (n, digits = 0) => typeof n === 'number' && isFinite(n) ? n.toFixed(digits) : '';
    return ['<!-- speed:start -->',
        `The workflow [Browsers](https://github.com/map-jr/map-jr-gl/tree/bench-results) runs the same page with Map Jr. GL and MapLibre GL JS ${maplibre}. The machines are virtual Macs that use the GPU of an Apple M1. These figures are from the run of ${speed.date.slice(0, 10)}, for commit ${speed.commit.slice(0, 7)}. Map Jr. GL uses the worker renderer where the browser has it. The ratio is the number of Map Jr. GL divided by the number of MapLibre GL JS.`,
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
