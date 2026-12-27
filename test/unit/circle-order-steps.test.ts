// The order of the circles of all tiles by `circle-sort-key` (#5497) with many keys: the merge of the keys stops at the most
// draw calls that a layer has, and does not first sort all keys of all tiles, which took ten times as long (#2861).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GLRenderer} from '../../src/engine/gl.ts';

const TILES = 12, KEYS = 5000;

test('circle-sort-key: the merge of the keys of many tiles stops at the most draw calls', () => {
    // (Each key is in one tile only, and the keys of the tiles alternate: the worst case for the number of draw calls.)
    const items = Array.from({length: TILES}, (_, n) => {
        const runs = Array.from({length: KEYS}, (_, i) => [(i + 1) * 6, i * TILES + n]).flat();
        return {tile: {uid: n, batches: {c: {count: KEYS * 6, runs}}}};
    });
    let sorted = 0;
    const sort = Array.prototype.sort;
    Array.prototype.sort = function (by) { sorted = Math.max(sorted, this.length); return sort.call(this, by); };
    let order: [number, [number, number]][];
    try { order = (GLRenderer.prototype as any).circleOrder.call({circleOrders: new WeakMap()}, {id: 'c'}, items); } finally { Array.prototype.sort = sort; }
    assert.ok(sorted < TILES * KEYS, `the order sorts ${sorted} keys at each change of the tiles`);
    assert.ok(order.length > 1 && order.length <= 1100, `${order.length} draw calls`);
    // (Every circle is drawn once.)
    const end = Array(TILES).fill(0);
    for (const [n, [from, to]] of order) { assert.equal(from, end[n]); end[n] = to; }
    assert.deepEqual(end, Array(TILES).fill(KEYS * 6));
});
