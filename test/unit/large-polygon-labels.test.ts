// On an over-zoomed tile of a vector source, a polygon larger than about one screen (1024 x 768 pixels) has a label for each of the squares
// that MapLibre GL JS cuts the tile into, and a smaller one has one label (#5549).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';

type Ring = number[][];
const box = (x: number, y: number, x1: number, y1: number): Ring => [[x, y], [x1, y], [x1, y1], [x, y1]], hole = (...b: [number, number, number, number]) => box(...b).reverse();
const all = box(-64, -64, 4160, 4160);

/** The built tile of zoom 10 with the polygons `features` (the rings of each), shown at `zoom`. */
function build(features: Ring[][], zoom: number, {layout = {}, paint = {}, maxZoom = 22, geojson = false, states = undefined as any} = {}) {
    const list = features.map((rings, id) => ({id, type: 3, properties: {key: 9 - id}, geometry: (_: number, c: number[], ends: number[]) => { for (const r of rings) { c.push(...r.flat()); ends.push(c.length / 2); } }}));
    const layer = compileLayer({id: 'l', type: 'symbol', source: 's', 'source-layer': 'p', layout: {'text-field': 'A', ...layout}, paint} as any)!;
    return (buildTile as any)({p: {features: list}}, 10, [layer], zoom > 10 && zoom, states, undefined, undefined, geojson ? undefined : maxZoom);
}
const places = (...args: Parameters<typeof build>) => (build(...args).labels.l ?? []).map((l: {x: number; y: number}) => [l.x, l.y]) as number[][];
const sorted = (list: number[][]) => list.map(String).sort();
const centers = (k: number) => sorted(Array.from({length: k * k}, (_, i) => [(i % k + 0.5) * 4096 / k, (Math.floor(i / k) + 0.5) * 4096 / k]));

test('water over the whole tile has a label in each square, 16 a side at most below the maxZoom of the map', () => {
    assert.equal(places([[all]], 10).length, 1);
    assert.deepEqual(sorted(places([[all]], 11)), centers(2));
    assert.deepEqual(sorted(places([[all]], 12)), centers(4));
    // (`maxZoom` 18 less 4 is 14: 16 squares a side, also at zoom 16.)
    for (const zoom of [14, 16]) assert.deepEqual(sorted(places([[all]], zoom, {maxZoom: 18})), centers(16));
});

test('an island takes the labels of the squares that it covers and moves those of the squares that it touches', () => {
    // (Squares of 512 units: the island covers four of them and 16 units around, and a part of one more.)
    const labels = places([[all, hole(1008, 1008, 2064, 2064), hole(3072, 3072, 3400, 3584)]], 13);
    assert.equal(labels.length, 60);
    for (const [x, y] of labels) assert.ok(!(x > 1008 && x < 2064 && y > 1008 && y < 2064) && !(x > 3072 && x < 3400 && y > 3072 && y < 3584), `${x}, ${y}`);
});

test('a polygon of less than a screen keeps one label at the same place at each zoom, also across an edge of the squares', () => {
    // (At zoom 14 a pixel is half a unit: 512 by 384 units are the screen.)
    const building = box(1800, 1900, 2300, 2280);
    for (const zoom of [10, 11, 12, 13, 14]) assert.deepEqual(places([[building]], zoom), [[2050, 2090]]);
    assert.ok(places([[building]], 15).length > 1);
    // (One that is only taller than the screen.)
    assert.equal(places([[box(1800, 1900, 1900, 2290)]], 14).length, 2);
});

test('the tile of a GeoJSON source, which is not cut, has one label', () => {
    assert.equal(places([[all]], 14, {geojson: true}).length, 1);
});

test('a label along the ring of a polygon does not change', () => {
    for (const placement of ['line', 'line-center']) assert.equal(build([[all]], 13, {layout: {'symbol-placement': placement}}).labels.l.length, 1);
});

test('the labels of the pieces have the order, the state and the icon of their feature', () => {
    const {labels: {l}} = build([[all], [all]], 11, {layout: {'symbol-sort-key': ['get', 'key'], 'icon-image': 'i'}, paint: {'icon-opacity': ['coalesce', ['feature-state', 'o'], 1]}, states: {s: {'p|1': {o: 0.5}}}});
    assert.deepEqual(l.map((a: any) => [a.at, a.key, a.icon.opacity, a.icon.name]), [1, 1, 1, 1, 0, 0, 0, 0].map(at => [at, 9 - at, at ? 0.5 : 1, 'i']));
});

test('a tile with very many large polygons has a limit of labels', () => {
    assert.ok(places(Array.from({length: 2000}, () => [all]), 14).length < 80000);
});
