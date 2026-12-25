// #5301: with 3D terrain below sea level, the globe hides no ground in view at a high zoom, and the tiles of a view have the
// level of the zoom at each height of the ground.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';

const view = (elevation: number, zoom: number, pitch: number) => {
    const tr = Object.assign(new EngineTransform(), {width: 500, height: 400, maxPitch: 85, globe, globeStops: [0, 1], heightAt: () => elevation, elevation, groundRange: [elevation, elevation]});
    tr.set([35.5, 31.5], zoom, 0, pitch);
    return tr;
};

test('the ground at -400 m is in front of the horizon at each zoom and pitch, and the far side of the globe is not', () => {
    for (const zoom of [2, 10, 16, 18, 20, 22]) for (const pitch of [0, 60, 80]) {
        const tr = view(-400, zoom, pitch), f = globe.frame(tr), low = 1 - 400 / 6371008.8;
        for (const [x, y] of [[250, 200], [10, 390], [490, 390]]) {
            const p = globe.sphere(...globe.toMerc(tr, x, y));
            // (The shader takes the point at the height of the ground.)
            assert.ok(p.reduce((s, v, i) => s + v * low * f.horizon[i], f.horizon[3]) > 0, `zoom ${zoom}, pitch ${pitch}, ${x},${y}`);
        }
        const [mx, my] = globe.toMerc(tr, 250, 200);
        assert.ok(globe.hidden(tr, (mx + 0.5) % 1, 1 - my));
    }
    // At or above sea level the horizon is that of the sea.
    const f = globe.frame(view(3000, 18, 60));
    assert.equal(f.horizon[3], -1 / Math.hypot(...f.cam));
});

test('the tile at the center has the level of the zoom, at -400 m, at sea level and at 3,000 m', () => {
    assert.deepEqual([-400, 0, 3000].map(h => view(h, 18, 60).tileCover(0, 22)[0].z), [18, 18, 18]);
});
