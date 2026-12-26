// The far plane of the tiles reaches at least as far as MapLibre GL JS's far plane (#2211). MapLibre GL JS works it out
// for a plane 100 m below the camera, so at pitch 85 near the ground the tiles of this library stopped about 3 pixels
// below the line where MapLibre's ground ends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {EXTENT} from '../../src/geo/geo.ts';
import {TOPS} from '../../src/tiles/tile.ts';

test('depthRange() reaches as far as farZ() at a high pitch', () => {
    for (const [w, h] of [[800, 600], [512, 512], [400, 800]]) for (const pitch of [0, 60, 80, 85]) for (const elevation of [0, 2000]) {
        const tr = new Transform();
        tr.width = w; tr.height = h; tr.zoom = 16; tr.pitch = pitch; tr.lat = 40; tr.lng = 5; tr.elevation = elevation;
        const far = tr.depthRange()[1], ml = tr.farZ();
        assert.ok(far >= ml, `${w}x${h}, pitch ${pitch}, elevation ${elevation}: far plane ${far.toFixed(0)} is short of MapLibre's ${ml.toFixed(0)}`);
    }
});

test('the near plane lies in front of the nearest building in the view, and at most a tenth of the camera distance away (#5494)', () => {
    const id = {z: 16, x: 33678, y: 24825, w: 0, key: ''}, n = 2 ** id.z, tr = new Transform();
    tr.width = 800; tr.height = 600; tr.zoom = 18; tr.pitch = 60; tr.bearing = 30;
    tr.lng = (id.x + 0.5) / n * 360 - 180; tr.lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (id.y + 0.5) / n))) * 180 / Math.PI;
    const d = tr.cameraDistance, k = EXTENT / TOPS;
    let close = 0;
    for (let j = 0; j < TOPS; j++) for (let i = 0; i < TOPS; i++) for (const height of [20, 100, 400]) {
        const tops = new Float32Array((TOPS + 2) ** 2);
        tops[(j + 1) * (TOPS + 2) + i + 1] = height;
        tr.nearest = tr.nearestWall(id, tops, 0, 0, Infinity);
        const near = tr.nearPlane();
        assert.ok(near >= 600 / 50 && near <= d / 10);
        // The points of the building that are on the screen and in front of the plane of MapLibre GL JS.
        let least = Infinity;
        for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8; b++) for (let c = 0; c <= 20; c++) {
            const [x, y, depth] = tr.projectTile(id, (i + a / 8) * k, (j + b / 8) * k, height * c / 20);
            if (depth >= 600 / 50 && x >= 0 && x <= 800 && y >= 0 && y <= 600) least = Math.min(least, depth);
        }
        assert.ok(near <= Math.max(least, 600 / 50), `cell ${i}, ${j}, ${height} m: the plane is at ${near}, the building at ${least}`);
        if (least < d / 10) close++;
        if (near < d / 10) assert.ok(tr.nearest > least * 0.4 || least === Infinity, `cell ${i}, ${j}, ${height} m: the plane at ${tr.nearest} is far in front of the building at ${least}`);
    }
    assert.ok(close > 5, `${close} buildings are close`);
    tr.nearest = 0;
    assert.equal(tr.nearPlane(), 600 / 50, 'a custom layer can draw at any place');
});
