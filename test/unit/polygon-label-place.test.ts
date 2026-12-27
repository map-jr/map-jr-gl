// The place of the label of a polygon (`pole` in tile.ts), as `findPoleOfInaccessibility` of MapLibre GL JS 6.23.1 gives it at a precision
// of 16 of its 8192 units a tile, 8 of the 4096 here (#5533). The wanted numbers are those of MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import * as code from '../../src/tiles/round-corners.ts';
import {buildTile, corners, pole} from '../../src/tiles/tile.ts';

corners.code = code;

const at = (...rings: number[][][]) => { const ends: number[] = []; let n = 0; for (const r of rings) ends.push(n += r.length); return pole(rings.flat(2), ends, 8).slice(0, 2); };
const box = (x: number, y: number, x1: number, y1: number) => [[x, y], [x1, y], [x1, y1], [x, y1]];

test('the label of a ring is on the ring, that of a U is on the U, and that of a convex polygon is at its centroid', () => {
    assert.deepEqual(at(box(0, 0, 4000, 3200), box(800, 800, 3200, 2400)), [468.75, 468.75]);
    assert.deepEqual(at([[0, 0], [4000, 0], [4000, 4000], [3000, 4000], [3000, 1000], [1000, 1000], [1000, 4000], [0, 4000]]), [585.9375, 585.9375]);
    assert.deepEqual(at(box(100, 200, 900, 600)), [500, 400]);
});

test('a long thin polygon and one with very many points end the search', () => {
    const [x, y] = at([[0, 0], [2 ** 31, 0], [2 ** 31, 1], [2 ** 30, 2], [0, 1]]);
    assert.ok(x > 0 && x < 2 ** 31 && y > 0 && y < 2);
    // (A comb: its centroid is outside, and the search has a limit.)
    const comb: number[][] = [[0, 0]];
    for (let i = 0; i < 50000; i++) comb.push([i * 4, 4000], [i * 4 + 2, 10]);
    comb.push([200000, 0]);
    const start = performance.now(), place = at(comb);
    assert.ok(place.every(Number.isFinite), `${place}`);
    console.log(`# comb of ${comb.length} points: ${Math.round(performance.now() - start)} ms`);
});

// (A spiral band of 800 points: its centroid is not on it, and the search of one takes all the steps that a polygon can have.)
const spirals = Array.from({length: 40}, (_, n) => Array.from({length: 800}, (_, i) => {
    const t = i < 400 ? i : 799 - i, a = t / 400 * Math.PI * 12 + n, r = 300 + t * 4 + (i < 400 ? 0 : 60);
    return [Math.round(2048 + Math.cos(a) * r), Math.round(2048 + Math.sin(a) * r)];
}));

/** The places of the labels of the symbol layers `ids` on one source layer, whose features have the polygons `features`, and the squares of the search. */
function build(features: number[][][][], ids: string[], paint = {}) {
    const all = features.map((rings, id) => ({id, type: 3, properties: {}, geometry: (_: number, coords: number[], ends: number[]) => { for (const ring of rings) { coords.push(...ring.flat()); ends.push(coords.length / 2); } }}));
    const layers = ids.map(id => compileLayer({id, type: 'symbol', source: 's', 'source-layer': 'p', layout: {'text-field': 'A'}, paint: id === 'seed' ? paint : {}} as any)!);
    // (Each square takes one square root: the steps are counted, and not the time.)
    const sqrt = Math.sqrt;
    let squares = 0;
    Math.sqrt = v => { squares++; return sqrt(v); };
    try {
        const {labels} = (buildTile as any)({p: {features: all}}, 0, layers, false, undefined, undefined, undefined, undefined, {name: '$seed', at: [0, 0, 0]});
        return {squares, places: ids.map(id => labels[id].map((l: {x: number; y: number}) => [l.x, l.y]) as number[][])};
    } finally { Math.sqrt = sqrt; }
}

test('the polygons of a tile share one limit of the search, and each label is still on its polygon (#5550)', () => {
    for (const ids of [['a'], ['a', 'b', 'c']]) {
        const {squares, places} = build(spirals.map(r => [r]), ids);
        assert.ok(squares > 10000 && squares < 100000, `${ids.length} layers: ${squares} squares`);
        for (const labels of places) {
            assert.equal(labels.length, 40);
            labels.forEach(([x, y], n) => {
                const ring = spirals[n];
                let inside = false;
                ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; });
                assert.ok(inside, `label ${n} at ${x}, ${y}`);
            });
        }
    }
});

test('two and three layers on the same polygons have the label places that one layer has, for each polygon of a feature (#5550)', () => {
    // (Five spirals take most of the limit of a tile. A feature has two of them, and one has a U with a hole beside a spiral.)
    const u = [[0, 0], [0, 400], [100, 400], [100, 100], [300, 100], [300, 400], [400, 400], [400, 0]], hole = [[20, 20], [60, 20], [60, 60], [20, 60]];
    const features = [[spirals[0], spirals[1]], [spirals[2]], [u, hole, spirals[3]], [spirals[4]]], one = build(features, ['a']);
    assert.equal(one.places[0].length, 6);
    assert.equal(new Set(one.places[0].map(String)).size, 6, 'each polygon has its own place');
    // (The layer `seed` reads the seed, so its labels are those of the parts of the features.)
    for (const ids of [['a', 'b'], ['a', 'b', 'c'], ['a', 'seed', 'b'], ['seed', 'a']]) {
        const {squares, places} = build(features, ids, {'text-opacity': ['+', 0.5, ['*', 0, ['get', '$seed']]]});
        places.forEach((labels, i) => assert.deepEqual(labels, one.places[0], `layer ${ids[i]} of ${ids}`));
        assert.ok(squares < one.squares + 100, `${ids}: ${squares} squares, and ${one.squares} for one layer`);
    }
});
