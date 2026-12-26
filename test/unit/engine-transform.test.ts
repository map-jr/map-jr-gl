// The camera of the page (`Transform`) has no method that only the engine calls: those are in `EngineTransform` (#4424).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import {coverTiles} from '../../src/geo/tile-cover.ts';

const engineOnly = ['projectTile', 'depthRange', 'nearPlane', 'fogRange', 'farZ', 'groundTop', 'tileMatrix4', 'panned', 'recenterOnGround', 'tileScale', 'tileMatrix', 'tileCover', 'footprints'];

test('the camera of the page has no method that only the engine calls, and the camera of the engine has each (#4424)', () => {
    for (const name of engineOnly) {
        assert.equal(name in Transform.prototype, false, `Transform has ${name}`);
        assert.equal(typeof (EngineTransform.prototype as unknown as Record<string, unknown>)[name], 'function', `EngineTransform has no ${name}`);
    }
});

test('a camera of the engine made from the camera of the page gives the same positions, and covers the same tiles (#4424)', () => {
    const page = new Transform();
    page.width = 800; page.height = 600; page.set([-74.006, 40.7128], 14.3, 30, 45);
    const engine = Object.assign(new EngineTransform(), page);
    assert.ok(engine instanceof Transform);
    assert.deepEqual(engine.project(-74.01, 40.71), page.project(-74.01, 40.71));
    assert.deepEqual(engine.tileCover(0, 14).map(t => t.key), coverTiles(page, 0, 14).map(t => t.key));
    assert.equal(engine.tileMatrix4(engine.tileCover(0, 14)[0]).length, 16);
});
