// The buffers of the circles of a tile: four corners and two triangles for each point, and a grid of 4 × 4 corners for a
// point of a heatmap on the globe.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tessellate} from '../../src/tiles/tile.ts';

const batch = (coords: ArrayLike<number>, more = {}, geom = {}): any => ({type: 'circle', geom: {coords, ringEnds: Uint32Array.of(1, 2), featEnds: Uint32Array.of(1, 2), ...geom}, ...more});

test('a point is four corners and two triangles', () => {
    const r: any = tessellate(batch(Int16Array.of(10, 20, -5, 4100)));
    assert.ok(r.pos instanceof Int16Array);
    assert.deepEqual([...r.pos], [10, 20, -1, -1, 10, 20, 1, -1, 10, 20, -1, 1, 10, 20, 1, 1, -5, 4100, -1, -1, -5, 4100, 1, -1, -5, 4100, -1, 1, -5, 4100, 1, 1]);
    assert.deepEqual([...r.idx], [0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6]);
});

test('a point in halves of a tile unit keeps them', () => {
    const r: any = tessellate(batch(Float64Array.of(21, 41, 3, 5), {}, {half: true}));
    assert.ok(r.pos instanceof Float32Array);
    assert.deepEqual([...r.pos.slice(0, 4), ...r.pos.slice(28)], [10.5, 20.5, -1, -1, 1.5, 2.5, 1, 1]);
});

test('a point of a heatmap on the globe is a grid of 16 corners in sevenths', () => {
    const r: any = tessellate(batch(Int16Array.of(10, 20, 30, 40), {heat: true}), {heat: true} as any);
    assert.equal(r.pos.length, 2 * 16 * 4);
    assert.deepEqual(Array.from({length: 16}, (_, c) => [...r.pos.slice(64 + c * 4, 68 + c * 4)]), [-7, -3, 3, 7].flatMap(y => [-7, -3, 3, 7].map(x => [30, 40, x, y])));
    assert.equal(r.idx.length, 2 * 9 * 6);
    assert.deepEqual([...r.idx.slice(0, 6)], [0, 5, 1, 0, 4, 5]);
    assert.equal(Math.max(...r.idx), 31);
});
