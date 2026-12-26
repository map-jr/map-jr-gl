// The place of the label of a polygon (`pole` in tile.ts), as `findPoleOfInaccessibility` of MapLibre GL JS 6.23.1 gives it at a precision
// of 16 of its 8192 units a tile, 8 of the 4096 here (#5533). The wanted numbers are those of MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pole} from '../../src/tiles/tile.ts';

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
