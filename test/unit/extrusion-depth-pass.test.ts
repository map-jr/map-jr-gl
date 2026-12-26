// The color pass of a fill-extrusion layer must pass LEQUAL against the depth that its own surface wrote in the depth
// pass (#3738). On Apple GPUs the two passes differ by a few steps of the depth buffer, and roofs then let the ground
// show through in blocks. The fault needs an Apple GPU to show, which CI does not have, so the test checks the guard.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the color pass of a fill-extrusion layer draws with a polygon offset of 8 steps toward the camera', () => {
    const src = readFileSync(new URL('../../src/engine/gl.ts', import.meta.url), 'utf8');
    // (A pass without the offset can come first, #5494. The last pass always has it.)
    assert.match(src, /gl\.polygonOffset\(0, 0\); for \(const draw of coarse\) draw\(\);\s*gl\.polygonOffset\(0, -8\); for \(const draw of pending\) draw\(\);\s*gl\.disable\(gl\.POLYGON_OFFSET_FILL\);/);
});
