// A position at a pole projects to a finite y, and a latitude past 90 gives the same y as 90 (#4265).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mercY, MERCATOR, Transform} from '../../src/geo/geo.ts';

test('mercY: the poles are finite and y is bounded', () => {
    assert.ok(Number.isFinite(mercY(90)) && mercY(90) < -2);
    assert.ok(Number.isFinite(mercY(-90)) && mercY(-90) > 3);
    assert.equal(MERCATOR.y(0, 90), mercY(90));
});

test('Transform.project: latitude ±90 gives a finite x and y, and 100 projects as 90', () => {
    const tr = new Transform(); tr.width = 400; tr.height = 300; tr.set([0, 0], 2, 0, 0);
    for (const lat of [90, -90]) {
        const [x, y] = tr.project(0, lat);
        assert.ok(Number.isFinite(x) && Number.isFinite(y), `latitude ${lat}`);
        assert.deepEqual(tr.project(0, lat * 100 / 90), [x, y]);
    }
});
