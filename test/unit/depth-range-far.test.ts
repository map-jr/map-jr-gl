// The far plane of the tiles reaches at least as far as MapLibre GL JS's far plane (#2211). MapLibre GL JS works it out
// for a plane 100 m below the camera, so at pitch 85 near the ground the tiles of this library stopped about 3 pixels
// below the line where MapLibre's ground ends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

test('depthRange() reaches as far as farZ() at a high pitch', () => {
    for (const [w, h] of [[800, 600], [512, 512], [400, 800]]) for (const pitch of [0, 60, 80, 85]) for (const elevation of [0, 2000]) {
        const tr = new Transform();
        tr.width = w; tr.height = h; tr.zoom = 16; tr.pitch = pitch; tr.lat = 40; tr.lng = 5; tr.elevation = elevation;
        const far = tr.depthRange()[1], ml = tr.farZ();
        assert.ok(far >= ml, `${w}x${h}, pitch ${pitch}, elevation ${elevation}: far plane ${far.toFixed(0)} is short of MapLibre's ${ml.toFixed(0)}`);
    }
});

test('the near plane lies in front of the tallest building, and as far away as that building lets it (#5494)', () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.zoom = 16; tr.pitch = 60; tr.lat = 40; tr.lng = 5;
    const d = tr.cameraDistance, up = d * Math.cos(Math.PI / 3) / tr.pixelsPerMetre;
    const near = (tallest: number) => { tr.tallest = tallest; return tr.nearPlane(); };
    assert.equal(near(20), d / 10, 'low buildings keep the depth precise');
    assert.equal(near(up + 10), 600 / 50, 'a building taller than the camera has the plane of MapLibre GL JS');
    assert.equal(near(Infinity), 600 / 50, 'a custom layer can have any height');
    const n = near(up * 0.9);
    assert.ok(n > 600 / 50 && n < d / 10);
    // (The lowest line of sight, to a corner of the screen, is still above the building at the plane.)
    const corner = n * (Math.cos(Math.PI / 3) + Math.sin(Math.PI / 3) * 300 / d);
    assert.ok(corner < d * Math.cos(Math.PI / 3) - up * 0.9 * tr.pixelsPerMetre);
});
