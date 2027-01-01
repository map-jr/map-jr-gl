// The tables that `pnpm status` and the conformance tools write (#1113): a cell has a name, one number, one word of
// result or a link, and a sentence about a row is outside the table.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// @ts-expect-error (a plain module of the scripts, without types)
import {statusBlock, compatibilityBlock, speedBlock, speedFigures, sizesBlock, serverFigures, serverBlock, serverRowText} from '../../scripts/status-tables.mjs';
// @ts-expect-error (a plain module of the conformance tools, without types)
import {apiBlock, pluginsBlock, maputnikBlock, examplesBlock} from '../../test/conformance/report.mjs';

const root = new URL('../../', import.meta.url);
/** The rows of the tables of a text, each as its cells, without the two lines of each heading. */
function cellsOf(text: string): string[][] {
    const rows: string[][] = [];
    let line = 0;
    for (const l of text.split('\n')) {
        line = l.startsWith('|') ? line + 1 : 0;
        if (line > 2) rows.push(l.slice(2, -2).split(/(?<!\\) \| /));
    }
    return rows;
}
const between = (text: string, name: string) => new RegExp(`<!-- ${name}:start -->[\\s\\S]*<!-- ${name}:end -->`).exec(text)?.[0] ?? '';
const isNumber = (s: string) => /^\d+(\.\d+)?$/.test(s);
/** No cell is a sentence: it has at most `max` characters, and no full stop, colon or semicolon before a space. */
const noSentences = (text: string, max: number) => { for (const row of cellsOf(text)) for (const c of row) assert.ok(c.length <= max && !/[.;:] /.test(c), `the cell "${c}" is a sentence`); };

const figures = {
    maplibre: '6.17.0', unitTests: {pass: 241, fail: 0},
    sizes: [{file: 'Worker file', bytes: 86341, maplibreBytes: 148480}, {file: 'Server renderer', bytes: 48830, maplibreBytes: null}],
    compatibility: [{area: 'MapLibre expression tests', passing: 357, maplibre: 582, both: 357, plus: 0, total: 583, details: {text: 'Tests', href: 'docs/development.md#tests'}}, {area: 'Properties', passing: 234, maplibre: 233, both: 230, plus: 5, plusNames: ['a-blend', 'sparse'], total: 244, details: {text: 'Tests', href: 'docs/development.md#tests'}}, {area: 'Plugins', passing: 25, total: 27, details: {text: 'Each', href: 'docs/ecosystem.md'}, note: 'A note'}],
};

test('the status block of the README has the downloads, the average of each speed, and the render tests and plugins', () => {
    const rows = [
        {system: 'macOS', browser: 'Chromium', load: {maplibre: 900, mapJr: 400}, moving: {maplibre: 20, mapJr: 30}, markers: null},
        {system: 'macOS', browser: 'WebKit', load: {maplibre: 1300, mapJr: 500}, moving: {maplibre: null, mapJr: 60}, markers: null},
    ];
    const f = {maplibre: '6.17.0', speed: {maplibre: '6.16.0', rows},
        sizes: [{file: 'Page script and worker file of `@map-jr/map-jr-gl`', bytes: 102400, maplibreBytes: 204800}, {file: 'Page script and worker file of `@map-jr/map-jr-gl/maplibre-compat`', bytes: 112640, maplibreBytes: 204800}],
        compatibility: [{area: 'MapLibre render tests, the same', passing: 1671, total: 1758}, {area: 'MapLibre render tests, the same or near', passing: 1755, total: 1758}, {area: 'MapLibre plugins, run in a browser', passing: 27, total: 29}]};
    const block = statusBlock(f);
    // The run without a figure of MapLibre GL JS for the moving map is in neither average, and a measure without a run has no row.
    assert.deepEqual(cellsOf(block).map(row => row.slice(1)), [['100.0 KB', '200.0 KB'], ['110.0 KB', '200.0 KB'], ['450 ms', '1,100 ms'], ['30', '20']]);
    assert.match(block, /average of Chromium and WebKit on a Mac/);
    assert.match(block, /^<!-- status:start -->\n\|  \| Map Jr\. GL \| MapLibre GL JS 6\.16\.0 \|\n/);
    assert.match(block, /draws 1,755 of 1,758 render tests[\s\S]* 27 of 29 pass[\s\S]*\n<!-- status:end -->$/);
    assert.deepEqual(cellsOf(statusBlock({...f, speed: undefined})).length, 2);
});

test('the compatibility block has a table with one number in each cell, and links that count from docs/', () => {
    const block = compatibilityBlock(figures);
    assert.deepEqual(cellsOf(block), [
        ['MapLibre expression tests', '357 of 583', '582 of 583', '61.3%', '[Tests](#tests)'],
        ['Properties', '234 of 244', '233 of 244', '98.7%, 5 more than MapLibre GL JS', '[Tests](#tests)'],
        ['Plugins', '25 of 27', '—', '92.6%', '[Each](ecosystem.md)'],
    ]);
    assert.match(block, /^<!-- compatibility:start -->\n[\s\S]*\nUnit tests: 241 pass and 0 fail\.\n[\s\S]*\n<!-- compatibility:end -->$/);
});

test('the speed block has one table for each measure, with one number in each cell and the ratio', () => {
    const block = speedBlock({date: '2026-11-19T10:00:00Z', from: '2026-11-10T10:00:00Z', runs: 10, commit: 'dea6a7f0123', rows: [
        {system: 'macOS', browser: 'Chromium', load: {maplibre: 904.4, mapJr: 431.2}, moving: {maplibre: 22, mapJr: 26.4}, markers: {maplibre: 5, mapJr: 23}},
        {system: 'Linux', browser: 'WebKit', load: {maplibre: 1277, mapJr: 511}, moving: null, markers: null},
    ]}, '6.17.0');
    assert.deepEqual(cellsOf(block), [
        ['macOS, Chromium', '904', '431', '0.48'], ['Linux, WebKit', '1277', '511', '0.40'],
        ['macOS, Chromium', '22', '26', '1.20'],
        ['macOS, Chromium', '5', '23', '4.60'],
    ]);
    assert.match(block, /the median of 10 runs from 2026-11-10 to 2026-11-19, and the newest run is for commit dea6a7f\./);
});

// A run of one browser whose figures are all `n` for Map Jr. GL and `2 * n` for MapLibre GL JS.
const speedRunOf = (n: number, {version = '6.20.0', day = 1, change = (bench: {scenario: string, lib: string}[]): object[] => bench} = {}) => () => {
    const bench = [['load', 'load'], ['camera', 'panFps'], ['markers10000', 'panFps']].flatMap(([scenario, field]) =>
        [{scenario, lib: 'maplibre', [field]: 2 * n}, {scenario, lib: 'worker', [field]: n}]);
    return JSON.stringify({date: `2026-12-${String(day).padStart(2, '0')}T10:00:00Z`, commit: `commit${day}`, env: `MapLibre GL JS ${version}`, bench: change(bench)});
};
// The newest run first, as the script gives them.
const speedRuns = (values: number[]) => values.map((n, i) => speedRunOf(n, {day: 28 - i}));
const quietly = (run: () => void) => {
    const warn = console.warn;
    console.warn = () => {};
    try { run(); } finally { console.warn = warn; }
};
const rowNames = (speed: {rows: {system: string, browser: string}[]}) => speed.rows.map(r => `${r.system}, ${r.browser}`);

test('the speed figures are the median of the last ten complete runs of each browser (#6029)', () => quietly(() => {
    let read = 0;
    const older = () => { read++; return speedRunOf(1000)(); };
    // Sorted: 9, 10, 11, 12, 14, 16, 17, 18, 40, 41. The newest run is far from the median.
    const speed = speedFigures({
        'darwin-chromium.json': [...speedRuns([41, 9, 10, 11, 12, 14, 16, 17, 18, 40]), older],
        'darwin-webkit.json': speedRuns(Array(10).fill(50)),
        // The runners of Linux and Windows draw in software.
        'linux-chromium.json': speedRuns(Array(10).fill(1)),
    });
    assert.equal(read, 0);
    assert.deepEqual(rowNames(speed), ['macOS, Chromium', 'macOS, WebKit']);
    assert.deepEqual(speed.rows[0].moving, {maplibre: 30, mapJr: 15});
    assert.deepEqual([speed.runs, speed.from, speed.date, speed.commit, speed.maplibre], [10, '2026-12-19T10:00:00Z', '2026-12-28T10:00:00Z', 'commit28', '6.20.0']);
    assert.match(speedBlock(speed, '6.20.0'), /the median of 10 runs from 2026-12-19 to 2026-12-28, and the newest run is for commit commit2\./);
}));

test('the speed figures leave out a run that lacks a figure, which does not count as zero (#6029)', () => quietly(() => {
    const incomplete = [
        // No file, a file that is not JSON, no MapLibre GL JS figure, no scenario, and a benchmark that did not end.
        () => null,
        () => 'not json',
        speedRunOf(0, {change: bench => bench.filter(x => !(x.lib === 'maplibre' && x.scenario === 'load'))}),
        speedRunOf(0, {change: bench => bench.filter(x => x.scenario !== 'markers10000')}),
        speedRunOf(0, {change: () => []}),
    ];
    const other = speedRunOf(0, {version: '6.19.0'}), ten = speedRuns(Array(10).fill(20));
    const speed = speedFigures({'darwin-chromium.json': [...incomplete, ten[0], other, ...ten.slice(1)], 'darwin-firefox.json': incomplete});
    // A browser with no complete run has no row.
    assert.deepEqual(rowNames(speed), ['macOS, Chromium']);
    assert.deepEqual(speed.rows[0].load, {maplibre: 40, mapJr: 20});
}));

test('fewer than ten complete runs give a message and no figures (#6029)', () => quietly(() => {
    const ten = speedRuns(Array(10).fill(20));
    assert.throws(() => speedFigures({'darwin-chromium.json': ten, 'darwin-webkit.json': ten.slice(1)}),
        /needs 10 complete runs of the workflow Browsers, and WebKit on macOS has 9 with MapLibre GL JS 6\.20\.0\. .*The speed is not changed\./);
    // One browser has run a new MapLibre GL JS and the other one has not.
    const newer = Array(10).fill(speedRunOf(20, {version: '6.21.0', day: 29}));
    assert.throws(() => speedFigures({'darwin-chromium.json': newer, 'darwin-webkit.json': ten}), /WebKit on macOS has 0 with MapLibre GL JS 6\.21\.0\./);
    assert.throws(() => speedFigures({}), /No browser has a complete run/);
}));

test('the speed block names the MapLibre GL JS that the run measured, and the installed one only for a run that recorded none (#2765)', () => {
    const rows = [{system: 'Linux', browser: 'WebKit', load: {maplibre: 1277, mapJr: 511}, moving: null, markers: null}];
    assert.match(speedBlock({date: '2026-11-19T10:00:00Z', from: '2026-11-10T10:00:00Z', runs: 10, commit: 'dea6a7f0123', maplibre: '6.17.0', rows}, '6.20.0'), /and MapLibre GL JS 6\.17\.0\./);
    assert.match(speedBlock({date: '2026-11-19T10:00:00Z', from: '2026-11-10T10:00:00Z', runs: 10, commit: 'dea6a7f0123', rows}, '6.20.0'), /and MapLibre GL JS 6\.20\.0\./);
});

test('the blocks of the page of sizes have the same numbers, and no link of the README', () => {
    const sizes = sizesBlock(figures);
    assert.deepEqual(cellsOf(sizes), [['Worker file', '84.3', '145.0', '58.1%'], ['Server renderer', '47.7', '', '']]);
    assert.match(sizes, /^<!-- sizes:start -->\n[\s\S]*\n<!-- sizes:end -->$/);
    const speed = speedBlock({date: '2026-11-19T10:00:00Z', from: '2026-11-10T10:00:00Z', runs: 10, commit: 'dea6a7f0123', rows: [
        {system: 'macOS', browser: 'Chromium', load: {maplibre: 904.4, mapJr: 431.2}, moving: null, markers: null}]}, '6.17.0');
    assert.deepEqual(cellsOf(speed), [['macOS, Chromium', '904', '431', '0.48']]);
    assert.match(speed, /for commit dea6a7f\./);
    assert.doesNotMatch(speed, /[Mm]easured/);
});

test('the blocks of the conformance tools keep what a scenario found out of the cells', () => {
    const plugins = pluginsBlock([{version: 'pmtiles 4.5.0', ok: true, detail: 'addProtocol and removeProtocol accepted the protocol', errors: []},
        {version: 'a 1.0.0, b 2.0.0', ok: false, detail: 'the control is in the page: false', errors: ['x is not a function']}]);
    assert.deepEqual(cellsOf(plugins), [['1', 'pmtiles 4.5.0', 'Pass'], ['2', 'a 1.0.0, b 2.0.0', 'Fail']]);
    assert.match(plugins, /\*\*1 of 2 scenarios pass\.\*\*/);
    assert.match(plugins, /\n2\. the control is in the page: false Errors: x is not a function\n/);

    const maputnik = maputnikBlock({repo: 'https://github.com/map-jr/maputnik', maputnikVersion: '3.1.0', head: '2ca0ccc', maplibreVersion: '6.18.0',
        suite: {ours: {passed: 193, total: 194}, ml: {passed: 194, total: 194}}, onlyOurs: [{title: 'a › b', error: 'timeout'}],
        scenarios: [{title: 'Opens', ours: {ok: true, detail: 'errors: 0'}, ml: {ok: true, detail: 'errors: 0'}}, {title: 'Icons', ours: {ok: false, detail: 'icons: 2 of 3'}, ml: {ok: true, detail: 'icons: 3 of 3'}, issue: '#758'}]});
    assert.deepEqual(cellsOf(maputnik), [
        ['Maputnik\'s own tests, with this library', '193', '194', '99.5%'], ['Maputnik\'s own tests, with MapLibre GL JS', '194', '194', '100.0%'],
        ['Opens', 'Pass', 'Pass'], ['Icons', 'Fail (#758)', 'Pass'],
    ]);
    assert.match(maputnik, /- Opens\. Both libraries: errors: 0\.\n- Icons\. This library: icons: 2 of 3\. MapLibre GL JS: icons: 3 of 3\./);

    const examples = examplesBlock([{name: 'a', state: 'works', diff: 1, newErrors: []}, {name: 'b', state: 'error', diff: 41.7, newErrors: ['Error: no | http://localhost:8080/x.js']},
        {name: 'c', state: 'differs', diff: 28.1, newErrors: []}, {name: 'd', state: 'works', diff: 0, newErrors: []}], 12);
    assert.deepEqual(cellsOf(examples), [
        ['Works', '2', '50.0%'], ['Gives an error', '1', '25.0%'], ['Draws a different image', '1', '25.0%'], ['Not compared', '0', '0.0%'],
        ['b', 'error', '41.7'], ['c', 'differs', '28.1'],
    ]);
    assert.match(examples, /\*\*2 of 4 pages work\.\*\*/);
    assert.match(examples, /\n- b: Error: no \\\| \n/);

    const api = apiBlock({have: ['a', 'b', 'c'], accepted: ['setRoll'], extra: ['querySource'], missing: [], notCounted: ['x', 'y']});
    assert.deepEqual(cellsOf(api), [['Available', '3', '75.0%'], ['Accepted, with no effect', '1', '25.0%'], ['Not available', '0', '0.0%'], ['Only in this library', '1', ''], ['Internal to MapLibre GL JS, not counted', '2', '']]);
    assert.match(api, /\n- \*\*Not available:\*\* none\n/);
    // setTransformCameraUpdate has an effect with renderer: 'main' (#2100), so it is available with a note.
    assert.match(apiBlock({have: ['setTransformCameraUpdate'], accepted: [], extra: [], missing: [], notCounted: []}), /\*\*Available:\*\* `setTransformCameraUpdate` \(with `renderer: 'main'`\)\n/);
    const inert = readFileSync(new URL('src/compat/compat-map.ts', root), 'utf8').split('// ---- Accepted, with no effect ----')[1].split('\n\n')[0];
    assert.ok(!/^    setTransformCameraUpdate\(/m.test(inert), 'setTransformCameraUpdate is in the section "Accepted, with no effect" of src/compat/compat-map.ts');
});

test('the blocks in the README and in the documents have no sentence in a cell', () => {
    const page = (name: string) => readFileSync(new URL(name, root), 'utf8');
    const status = between(page('README.md'), 'status'), compatibility = between(page('docs/development.md'), 'compatibility'), speed = between(page('docs/reference/size-and-speed.md'), 'speed');
    assert.ok(status && compatibility && speed);
    noSentences(status, 110);
    noSentences(compatibility, 110);
    assert.ok(cellsOf(speed).length > 0);
    for (const row of cellsOf(speed)) assert.ok(row.length === 4 && row.slice(1).every(isNumber), `a cell of "${row.join(' | ')}" is not one number`);
    const eco = readFileSync(new URL('docs/ecosystem.md', root), 'utf8');
    for (const name of ['plugins', 'maputnik', 'examples']) { assert.ok(between(eco, name)); noSentences(between(eco, name), 110); }
    assert.ok(eco.includes('\n## What is missing most often\n'));
});

test('docs/status.json has the figures of the blocks of the README, of docs/development.md and of the page of sizes', () => {
    const f = JSON.parse(readFileSync(new URL('docs/status.json', root), 'utf8'));
    // The paragraphs of the pages are wrapped.
    const flat = (text: string) => text.replace(/\s+/g, ' ');
    const block = (file: string, name: string) => flat(between(readFileSync(new URL(file, root), 'utf8'), name));
    assert.equal(block('README.md', 'status'), flat(statusBlock(f)));
    assert.equal(block('docs/development.md', 'compatibility'), flat(compatibilityBlock(f)));
    assert.equal(block('docs/reference/size-and-speed.md', 'sizes'), flat(sizesBlock(f)));
    assert.equal(block('docs/reference/size-and-speed.md', 'speed'), flat(speedBlock(f.speed, f.maplibre)));
});

test('the figures of the server render by area group small areas, and the generated texts have the figures (#3329)', () => {
    const scores: Record<string, number> = {};
    for (let i = 0; i < 10; i++) scores[`text/a${i}`] = i;
    scores['icon-a'] = 0.5; scores['line/b'] = 7; scores['icon-b'] = 5;
    const server = serverFigures(scores);
    assert.deepEqual(server.areas.map((a: {area: string}) => a.area), ['text', 'Other']);
    assert.deepEqual({total: server.total, within1: server.within1, within5: server.within5}, {total: 13, within1: 3, within5: 8});
    assert.deepEqual(server.areas[1], {area: 'Other', total: 3, within1: 1, within5: 2, median: 5});
    assert.match(serverBlock(server), /\| `text` \| 10 \| 2 \| 6 \| 4\.5% \|/);
    assert.match(serverRowText(server), /^\| Server render compared with the map \| 8 of 13 \| — \| 61\.5% \| \[/);
    assert.match(serverBlock(server), /\| All \| 13 \| 3 \| 8 \| /);
});
