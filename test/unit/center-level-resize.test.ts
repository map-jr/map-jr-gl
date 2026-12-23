// With 3D terrain, the level of the elevation tiles at the center (Engine.demZoom) is kept for the camera. The height of the
// map is part of the camera: it moves the camera back, so a resize can change the level.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import {demLevel} from '../../src/geo/geo.ts';

test('the level of the elevation tiles at the center follows a resize of the map', () => {
    const src = {minzoom: 0, maxzoom: 14, tileSize: 256}, demZoom = (Engine.prototype as any).demZoom;
    let changed = 0;
    for (let i = 0; i < 200; i++) {
        const tr = new EngineTransform(), now = () => demLevel({z: tr.coverLevel(tr.mx, tr.my, src.tileSize * 2)}, src);
        tr.width = 400; tr.height = 300; tr.heightAt = () => 0;
        tr.set([7 + i * 0.013, 46 + i * 0.007], 12 + i * 0.01); tr.pitch = 60 + i % 25;
        const engine = {tr, centerLevel: {}}, before = demZoom.call(engine, src);
        assert.equal(before, now());
        tr.height = 1200;
        assert.equal(demZoom.call(engine, src), now(), `after the resize, center ${i}`);
        if (now() !== before) changed++;
    }
    assert.ok(changed > 0, 'at some centers the resize changes the level');
});
