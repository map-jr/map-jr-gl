// The two passes of a fill-extrusion layer must agree on the depth of a fragment (#3738). On iOS (Metal through ANGLE)
// the color pass failed LEQUAL against the depth of its own triangle in blocks. This machine cannot show the fault, so
// the test checks that the two guards are in place.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SHADERS} from '../../src/engine/gl.ts';

test('the vertex shader of the extrusion program declares gl_Position invariant', () => {
    assert.match(SHADERS.extrusion![0], /^invariant gl_Position;/);
});

test('the color pass of a fill-extrusion layer draws with a polygon offset toward the camera', () => {
    const src = readFileSync(new URL('../../src/engine/gl.ts', import.meta.url), 'utf8');
    assert.match(src, /gl\.enable\(gl\.POLYGON_OFFSET_FILL\); gl\.polygonOffset\(0, -1\);\s*for \(const draw of pending\) draw\(\);\s*gl\.disable\(gl\.POLYGON_OFFSET_FILL\);/);
});
