// A box far outside the screen must not make `CollisionGrid` loop over every cell it covers (#3703). The server render
// and the map in the page use the same class.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CollisionGrid} from '../../src/labels/collision.ts';

test('CollisionGrid: a box of 1e19 px is inserted and queried in constant time, and the results stay right', () => {
    const t = Date.now(), g = new CollisionGrid();
    g.insert(-1e19, -1e19, 1e19, 1e19);
    assert.equal(g.hits(10, 10, 20, 20), true);
    assert.equal(g.hits(1e18, 1e18, 1e19, 1e19), true);
    const h = new CollisionGrid();
    h.insert(100, 100, 150, 150);
    assert.equal(h.hits(-1e19, -1e19, 1e19, 1e19), true);
    assert.equal(h.hits(200, 200, 1e19, 1e19), false);
    h.insert(1e15, 1e15, 2e15, 2e15);
    assert.equal(h.hits(1.5e15, 1.5e15, 1.6e15, 1.6e15), true);
    assert.equal(h.hits(1e14, 1e14, 1.1e14, 1.1e14), false);
    assert.ok(Date.now() - t < 1000, 'took ' + (Date.now() - t) + ' ms');
});
