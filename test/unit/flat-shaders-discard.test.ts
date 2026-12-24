// The shaders of buildings and of the ground of 3D terrain leave out what the globe hides with `discard`. On a flat map it
// never applies, but with a `discard` in the shader the GPU of a phone runs the shader for hidden pixels too: an iPhone 12
// mini drew a tilted city with 54 frames per second and not 58. So the version for flat maps has none.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SHADERS} from '../../src/engine/gl.ts';
import {registerShaders} from '../../src/engine/buildings.ts';
import {TERRAIN_SHADERS} from '../../src/engine/terrain.ts';

registerShaders();
const without = (src: string) => src.replace(/\/\/[^\n]*/g, '').replace(/#ifdef GLOBE\n[^#]*#endif/g, '');

for (const [name, [, fragment]] of Object.entries({extrusion: SHADERS.extrusion!, extrusionWalls: SHADERS.extrusionWalls!, extrusionPattern: SHADERS.extrusionPattern!, terrain: TERRAIN_SHADERS}))
    test(`the fragment shader "${name}" has a discard for the globe only`, () => {
        assert.match(fragment, /discard/, 'the globe hides what is behind it');
        assert.doesNotMatch(without(fragment), /discard/, 'a flat map has none');
    });
