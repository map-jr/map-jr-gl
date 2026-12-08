// The color pass of a fill-extrusion layer must pass LEQUAL against the depth that its own surface wrote in the depth
// pass (#3738). On Apple GPUs (WebGL on Metal through ANGLE) the two passes differ by a few steps of the depth buffer, and
// roofs then let the ground show through in blocks. This machine cannot show the fault, so the test checks the guard.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the color pass of a fill-extrusion layer draws with a polygon offset of 8 steps toward the camera', () => {
    const src = readFileSync(new URL('../../src/engine/gl.ts', import.meta.url), 'utf8');
    assert.match(src, /gl\.enable\(gl\.POLYGON_OFFSET_FILL\); gl\.polygonOffset\(0, -8\);\s*for \(const draw of pending\) draw\(\);\s*gl\.disable\(gl\.POLYGON_OFFSET_FILL\);/);
});
