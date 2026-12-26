// Unit tests for the joining of the pieces of a line in the server render (#3660): the pieces of one look that share an end
// point are one line before `minSize` and `simplify`, where the caps and the joins of the style draw the same.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {joinLines} from '../../src/server/join-lines.ts';
import {filterForm} from '../../src/server/filter-form.ts';
import {renderToSVG} from '../../src/server.ts';

/** A geometry of lines, each a list of points. */
const geom = (lines: number[][][]) => {
    const coords: number[] = [], ends: number[] = [];
    for (const l of lines) { for (const p of l) coords.push(...p); ends.push(coords.length / 2); }
    return {coords: new Int16Array(coords), ringEnds: new Uint32Array(ends), featEnds: new Uint32Array([ends.length])};
};
/** The lines of a geometry as lists of points. */
const lines = (g: {coords: ArrayLike<number>; ringEnds: ArrayLike<number>}) => Array.from(g.ringEnds, (end, r) => {
    const out: number[][] = [];
    for (let i = r ? g.ringEnds[r - 1] : 0; i < end; i++) out.push([g.coords[i * 2], g.coords[i * 2 + 1]]);
    return out;
});
const yes = () => true;

test('joinLines: pieces that share end points are one line, a piece reversed where that makes the ends meet (#3660)', () => {
    const g = geom([[[0, 0], [10, 0]], [[20, 0], [10, 0]], [[20, 0], [30, 0], [30, 10]]]);
    assert.deepEqual(lines(joinLines(g, [0, 1, 2], yes)), [[[0, 0], [10, 0], [20, 0], [30, 0], [30, 10]]]);
    // From the middle piece: on from its end, and back from its start.
    assert.deepEqual(lines(joinLines(g, [1, 0, 2], yes)), [[[30, 10], [30, 0], [20, 0], [10, 0], [0, 0]]]);
});

test('joinLines: at a point of three pieces the line goes on along the one that turns least, and `fits` can stop it (#3660)', () => {
    // A road from the west, one to the north-east, one to the south-east (less of a turn).
    const g = geom([[[0, 0], [10, 0]], [[10, 0], [15, -10]], [[10, 0], [20, 3]]]);
    assert.deepEqual(lines(joinLines(g, [0, 1, 2], yes)), [[[0, 0], [10, 0], [20, 3]], [[10, 0], [15, -10]]]);
    // `fits` gets the cosine of the turn: with a limit of 10° the two turns of over 16° join nothing.
    const seen: number[] = [];
    assert.equal(joinLines(g, [0, 1, 2], cos => { seen.push(cos); return cos > Math.cos(Math.PI / 18); }).ringEnds.length, 3);
    assert.ok(seen.some(c => Math.abs(c - Math.cos(Math.atan2(3, 10))) < 1e-9), `the turn to the south-east: ${seen}`);
});

test('joinLines: a closed piece stays alone, and the rings that are not given are left out (#3660)', () => {
    const g = geom([[[0, 0], [10, 0], [10, 10], [0, 0]], [[0, 0], [-10, 0]], [[-10, 0], [-20, 0]], [[50, 50], [60, 60]], [[60, 60], [70, 60]]]);
    assert.deepEqual(lines(joinLines(g, [0, 1, 2, 3], yes)), [[[0, 0], [10, 0], [10, 10], [0, 0]], [[0, 0], [-10, 0], [-20, 0]], [[50, 50], [60, 60]]]);
});

test('joinLines: a line does not turn back by more than 90°, so equal pieces and a piece and its reverse stay apart (#3660)', () => {
    const street = [[0, 0], [30, 5], [60, 0], [90, 8], [120, 0]];
    assert.equal(joinLines(geom([street, street]), [0, 1], yes).ringEnds.length, 2);
    assert.equal(joinLines(geom([[[0, 0], [50, 0]], [[50, 0], [0, 0]]]), [0, 1], yes).ringEnds.length, 2);
    assert.equal(joinLines(geom([[[0, 0], [50, 0]], [[50, 0], [20, 0]]]), [0, 1], yes).ringEnds.length, 2);
    // A turn of 90° joins.
    assert.equal(joinLines(geom([[[0, 0], [50, 0]], [[50, 0], [50, 40]]]), [0, 1], yes).ringEnds.length, 1);
});

test('joinLines: the turn is measured from the nearest point that is not the meeting point, so a repeated point hides no U-turn (#3660)', () => {
    // Before, a step of length 0 gave a cosine of 0, which passed as a turn of 90°.
    assert.equal(joinLines(geom([[[0, 0], [50, 0], [50, 0]], [[50, 0], [0, 0]]]), [0, 1], yes).ringEnds.length, 2);
    assert.equal(joinLines(geom([[[0, 0], [50, 0]], [[50, 0], [50, 0], [0, 0]]]), [0, 1], yes).ringEnds.length, 2);
    assert.equal(joinLines(geom([[[0, 0], [50, 0], [50, 0]], [[0, 0], [50, 0]]]), [0, 1], yes).ringEnds.length, 2);
    assert.equal(joinLines(geom([[[0, 0], [0, 0], [50, 0]], [[50, 0], [20, 0]]]), [0, 1], yes).ringEnds.length, 2);
    // A repeated point on a straight line still joins, with the cosine of the real turn.
    const seen: number[] = [];
    assert.deepEqual(lines(joinLines(geom([[[0, 0], [50, 0], [50, 0]], [[50, 0], [50, 0], [100, 0]]]), [0, 1], cos => (seen.push(cos), true))), [[[0, 0], [50, 0], [50, 0], [50, 0], [100, 0]]]);
    assert.deepEqual(seen, [1]);
});

test('joinLines: no line goes on at a point where more than 8 pieces end, so a hub of many lines takes linear time (#3660)', () => {
    /** `n` lines from (0, 0) out in every direction. */
    const star = (n: number) => geom(Array.from({length: n}, (_, i) => [[0, 0], [Math.round(4000 * Math.cos(i * 2 * Math.PI / n)), Math.round(4000 * Math.sin(i * 2 * Math.PI / n))]]));
    // 8 lines: the 4 pairs of opposite lines are 4 lines.
    assert.equal(joinLines(star(8), [...Array(8).keys()], yes).ringEnds.length, 4);
    // 2000 lines: none is joined, and `fits` is not asked at the hub (before, about 2 million times).
    let asked = 0;
    assert.equal(joinLines(star(2000), [...Array(2000).keys()], () => (asked++, true)).ringEnds.length, 2000);
    assert.equal(asked, 0);
});

// Lines of zoom 10 (a pixel is 360 / 512 / 2^10 degrees) in one tile: `pieces(n, len, turn)` is n pieces of `len` pixels
// each, from (20, 20), each turned by `turn` degrees from the one before.
const px = 360 / 512 / 2 ** 10;
const pieces = (n: number, len: number, turn: number) => {
    const out: number[][][] = [];
    let x = 20, y = 20, a = 0;
    for (let i = 0; i < n; i++, a += turn * Math.PI / 180) {
        const nx = x + len * Math.cos(a), ny = y + len * Math.sin(a);
        out.push([[x * px, -y * px], [nx * px, -ny * px]]);
        x = nx; y = ny;
    }
    return out;
};
const render = async (ls: number[][][], layout: object, paint: object = {}, ssr?: object) => (await renderToSVG({
    style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: ls.map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}))}}},
        layers: [{id: 'l', type: 'line', source: 'g', layout, paint: {'line-color': '#0000ff', 'line-width': 4, ...paint}}]} as any,
    center: [100 * px, -100 * px], zoom: 10, width: 300, height: 300, ...(ssr && {overrides: {l: ssr}}),
})).svg;
/** The number of lines (subpaths) of the layer, over all the tiles. */
const subpaths = (svg: string) => (/<g data-layer="l"[^>]*>(.*?)<\/g><\/g>/.exec(svg)?.[1] ?? '').match(/d="[^"]*"/g)?.join('').match(/M/g)?.length ?? 0;
const round = {'line-cap': 'round', 'line-join': 'round'};

test('server render: the pieces of a line of round caps and joins are one line at a turn of up to 90° (#3660)', async () => {
    assert.equal(subpaths(await render(pieces(4, 30, 40), round)), 1);
});

test('server render: two equal lines, a line and its reverse, and a line that goes back part of the way are all drawn (#3660)', async () => {
    // (Lines of 3 pixels: the reduction of `simplify` drops the tip where a joined line turns back. A layer of round caps and
    // joins allows any turn, so the rule of 90° of `joinLines` alone keeps these lines apart.)
    const at = (pts: number[][]) => pts.map(([x, y]) => [(20 + x) * px, -(20 + y) * px]);
    const street = at([[0, 0], [30, 5], [60, 0], [90, 8], [120, 0]]);
    /** The sum of the lengths of the lines of the layer in path units (`h` only: the lines below are level). */
    const level = (svg: string) => [...svg.matchAll(/h(-?\d+)/g)].reduce((t, m) => t + Math.abs(+m[1]), 0);
    assert.equal(subpaths(await render([street, street], round, {'line-width': 3})), 2);
    const one = level(await render([at([[0, 0], [50, 0]])], round, {'line-width': 3}));
    assert.ok(one > 0);
    assert.equal(level(await render([at([[0, 0], [50, 0]]), at([[50, 0], [0, 0]])], round, {'line-width': 3})), 2 * one);
    assert.equal(level(await render([at([[0, 0], [50, 0]]), at([[50, 0], [20, 0]])], round, {'line-width': 3})), one * 8 / 5);
});

test('server render: butt caps join only where the turn moves the outline by at most half a pixel (#3660)', async () => {
    // A width of 4 px: a notch of 4 * sin(turn / 2) px, half a pixel at 14.4°.
    assert.equal(subpaths(await render(pieces(4, 30, 5), {'line-join': 'miter'})), 1);
    assert.equal(subpaths(await render(pieces(4, 30, 40), {'line-join': 'round'})), 4);
});

test('server render: the line layers of one source and filter join as the strictest of them, so they keep a shared path (#3660)', async () => {
    const two = async (casing: object, line: object, filter?: unknown, dashed = {}, turn = 20) => (await renderToSVG({
        style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: pieces(4, 30, turn).map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}))}}}, layers: [
            {id: 'casing', type: 'line', source: 'g', layout: casing, paint: {'line-color': '#777777', 'line-width': 7, ...dashed}},
            {id: 'l', type: 'line', source: 'g', ...(filter ? {filter} : {}), layout: line, paint: {'line-color': '#ffffff', 'line-width': 5}},
        ]} as any,
        center: [100 * px, -100 * px], zoom: 10, width: 300, height: 300,
    })).svg;
    /** The number of <use> elements and the subpaths of the layer `l`. */
    const shared = (svg: string) => [(svg.match(/<use xlink:href="#p/g) ?? []).length, subpaths(svg.replace(/<use xlink:href="#(p\d+)"[^>]*\/>/g, (_, id) => `<path d="${new RegExp(`id="${id}"[^>]* d="([^"]*)"`).exec(svg)![1]}"/>`))];
    // Round lines over a casing of butt caps 7 px wide (11.6°): neither joins at 20°, and the two layers share one path.
    assert.deepEqual(shared(await two({'line-join': 'round'}, round)), [2, 4]);
    // Butt caps of 7 and 5 px: at 14° the line of 5 px would join (up to 16.3°) and the casing not (up to 11.6°).
    assert.deepEqual(shared(await two({'line-join': 'round'}, {'line-join': 'round'}, undefined, {}, 14)), [2, 4]);
    // Both round: both join.
    assert.deepEqual(shared(await two(round, round)), [2, 1]);
    // Another filter: the round lines join on their own, and nothing is shared.
    assert.deepEqual(shared(await two({'line-join': 'round'}, round, ['!has', 'none'])), [0, 1]);
    // A dashed casing is not joined, and the round lines over it are not joined either.
    assert.deepEqual(shared(await two(round, round, undefined, {'line-dasharray': [2, 1]})), [2, 4]);
});

test('server render: a casing and its line whose filters differ only in form share one path (#3680)', async () => {
    const two = async (casingFilter: unknown, lineFilter: unknown) => (await renderToSVG({
        style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: pieces(4, 30, 20).map(coordinates => ({type: 'Feature', properties: {class: 'rail', ramp: 1}, geometry: {type: 'LineString', coordinates}}))}}}, layers: [
            {id: 'casing', type: 'line', source: 'g', ...(casingFilter === undefined ? {} : {filter: casingFilter}), layout: {'line-join': 'round'}, paint: {'line-color': '#777777', 'line-width': 7}},
            {id: 'l', type: 'line', source: 'g', ...(lineFilter === undefined ? {} : {filter: lineFilter}), layout: round, paint: {'line-color': '#ffffff', 'line-width': 5}},
        ]} as any,
        center: [100 * px, -100 * px], zoom: 10, width: 300, height: 300,
    })).svg.match(/<use xlink:href="#p/g)?.length ?? 0;
    const rail = ['==', ['get', 'class'], 'rail'], ramp = ['==', ['get', 'ramp'], 1];
    // (As in the test above: shared, the two layers have 2 <use> elements; apart, none.)
    assert.equal(await two(['all', rail, ramp], ['all', rail, ramp]), 2);
    // The forms of OpenFreeMap Liberty: `match` of one value against `==`, and the conditions of `all` in another order.
    assert.equal(await two(['match', ['get', 'class'], ['rail'], true, false], rail), 2);
    assert.equal(await two(['all', rail, ramp], ['all', ramp, rail]), 2);
    // A nested `all` (OpenFreeMap Positron), and no filter against `true`.
    assert.equal(await two(['all', rail, ['all', ramp]], ['all', ramp, rail]), 2);
    assert.equal(await two(undefined, true), 2);
    // Filters that mean other things stay apart, even where every feature passes both.
    assert.equal(await two(['all', rail, ramp], rail), 0);
    assert.equal(await two(rail, ['==', ['get', 'class'], 'ramp']), 0);
});

test('filterForm: filters of one meaning have one form, and filters of other meanings have other forms (#3680)', () => {
    const rail = ['==', ['get', 'class'], 'rail'], ramp = ['==', ['get', 'ramp'], 1];
    const same = [
        [['all', rail, ramp], ['all', ramp, rail]],
        [['any', rail, ramp], ['any', ramp, ['any', rail]]],
        [['all', rail, ['all', ramp, rail]], ['all', ramp, rail]],
        [['match', ['get', 'class'], ['rail'], true, false], rail],
        [['match', ['get', 'class'], 'rail', true, false], rail],
        [undefined, true], [['all'], true], [['all', true, rail], rail],
    ];
    for (const [a, b] of same) assert.deepEqual(filterForm(a), filterForm(b), JSON.stringify([a, b]));
    const other = [
        [['all', rail, ramp], ['any', rail, ramp]],
        [['all', rail, ramp], rail],
        [['any', rail, ['all', ramp, rail]], ['any', ramp, rail]],
        [['all', rail, ['any', ramp, rail]], ['all', ramp, rail]],
        [['match', ['get', 'class'], ['rail', 'transit'], true, false], rail],
        [['match', ['get', 'class'], ['rail'], false, true], rail],
        [['match', ['get', 'class'], ['rail'], true, true], rail],
        // A `match` of a constant is not the legacy `==`, which reads the property.
        [['match', 'class', ['rail'], true, false], ['==', 'class', 'rail']],
        [['<', ['get', 'a'], ['get', 'b']], ['<', ['get', 'b'], ['get', 'a']]],
        [['==', 'class', 'rail'], rail],
        [['any'], true], [['any', true, rail], rail], [false, true],
    ];
    for (const [a, b] of other) assert.notDeepEqual(filterForm(a), filterForm(b), JSON.stringify([a, b]));
});

test('server render: a dashed line layer that the render does not draw does not stop the joins of its group (#3660)', async () => {
    const svg = async (dashed: object, opts: object = {}) => (await renderToSVG({
        style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: pieces(4, 30, 20).map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}}))}}}, layers: [
            {id: 'dashed', type: 'line', source: 'g', layout: round, paint: {'line-color': '#777777', 'line-width': 7, 'line-dasharray': [2, 1]}, ...dashed},
            {id: 'l', type: 'line', source: 'g', layout: round, paint: {'line-color': '#ffffff', 'line-width': 5}},
        ]} as any,
        center: [100 * px, -100 * px], zoom: 10, width: 300, height: 300, ...opts,
    })).svg.replace(/<use xlink:href="#(p\d+)"[^>]*\/>/g, (_, id, __, s: string) => `<path d="${new RegExp(`id="${id}"[^>]* d="([^"]*)"`).exec(s)![1]}"/>`);
    // (Drawn, the dashed layer stops the joins of the round line: see the test above.)
    assert.equal(subpaths(await svg({})), 4);
    assert.equal(subpaths(await svg({layout: {...round, visibility: 'none'}})), 1);
    assert.equal(subpaths(await svg({maxzoom: 8})), 1);
    assert.equal(subpaths(await svg({minzoom: 12})), 1);
    assert.equal(subpaths(await svg({}, {overrides: {dashed: {hidden: true}}})), 1);
});

test('server render: a dashed line or a line with an offset is not joined (#3660)', async () => {
    assert.equal(subpaths(await render(pieces(4, 30, 0), round, {'line-dasharray': [2, 1]})), 4);
    assert.equal(subpaths(await render(pieces(4, 30, 0), round, {'line-offset': 2})), 4);
});

test('server render: minSize tests the joined line, so short pieces of a long line stay (#3660)', async () => {
    // Twelve pieces of 5 pixels: each is under a minSize of 8 pixels, and the line of 60 pixels is not.
    const svg = await render(pieces(12, 5, 0), round, {}, {minSize: 8});
    assert.equal(subpaths(svg), 1);
    assert.match(svg, /<g data-layer="l"[^>]*>.*\bd="M[^"]*[hvl][^"]*"/);
    // A joined line under minSize writes no path and no empty group of its tile.
    assert.doesNotMatch(await render(pieces(2, 3, 0), round, {}, {minSize: 8}), /data-layer="l"/);
});
