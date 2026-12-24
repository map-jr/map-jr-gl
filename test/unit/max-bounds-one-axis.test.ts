// `maxBounds` that are narrower than the view and not less tall (or the reverse): the zoom rises, and the view stays
// inside the bounds on both axes (#5095).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

test('maxBounds: a zoom that rises to fill one axis keeps the view inside the bounds on the other', () => {
    const [w, s, e, n] = [-74.3, 40.45, -73.65, 40.95];
    for (const [width, height, center] of [[800, 400, [2.35, 48.85]], [800, 400, [2.35, -30]], [400, 800, [2.35, 40.7]], [400, 800, [-100, 40.7]]] as const) {
        const tr = Object.assign(new Transform(), {width, height, maxBounds: [w, s, e, n], minZoom: 9});
        tr.set([...center], 3);
        const [west, north] = tr.unproject(0, 0), [east, south] = tr.unproject(width, height);
        assert.ok(west >= w - 1e-6 && east <= e + 1e-6 && south >= s - 1e-6 && north <= n + 1e-6, `${width}x${height} ${center}: ${[west, south, east, north]}`);
    }
});
