// The parts of the engine add their programs to `SHADERS` when `part()` has loaded them, and not when their module
// is evaluated: in the standalone worker the modules sit in one file in an order that a change of an import can move (#3284).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {SHADERS} from '../../src/engine/gl.ts';
import * as terrain from '../../src/engine/terrain.ts';
import * as debug from '../../src/engine/debug-draw.ts';
import * as buildings from '../../src/engine/buildings.ts';
import * as layers from '../../src/engine/layers-more.ts';

test('importing a part does not change SHADERS; registerShaders does', () => {
    assert.equal(SHADERS.terrain, undefined);
    assert.equal(SHADERS.debug, undefined);
    assert.equal(SHADERS.heat, undefined);
    assert.equal(SHADERS.extrusion, undefined);
    terrain.registerShaders(); debug.registerShaders(); layers.registerShaders(); buildings.registerShaders();
    assert.ok(SHADERS.terrain && SHADERS.debug && SHADERS.heat && SHADERS.hillshade && SHADERS.extrusion && SHADERS.extrusionWalls);
});

test('no module of src/engine writes into SHADERS at its top level', () => {
    for (const f of readdirSync('src/engine').filter(f => f.endsWith('.ts') && f !== 'gl.ts')) {
        const text = readFileSync(`src/engine/${f}`, 'utf8');
        assert.doesNotMatch(text, /^(SHADERS\.\w+\s*=|Object\.assign\(SHADERS)/m, f);
    }
});
