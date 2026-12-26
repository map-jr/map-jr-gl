// A hillshade of the server render on 3D terrain follows the ground as finely as the map does, so that a peak between the corners of a raster
// cell of the SVG is not cut off (#5220).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {edgeHeight} from '../../src/server/svg.ts';
import {warpParts, warpView} from '../../src/server/warp.ts';

const id = {z: 10, x: 512, y: 512, w: 0, key: '10/512/512'}, n = 2 ** 10;
/** A view of the tile `id` with a ridge 1/16 of the tile from its far side, which is between two rows of a grid of 8 by 8 cells. */
function view(sphere: boolean) {
    const ridge = (mx: number, my: number) => Math.max(0, 1 - Math.abs(my * n - id.y - 1 / 16) * 40) * 3000;
    const tr = Object.assign(new EngineTransform(), {width: 500, height: 400, maxPitch: 85, heightAt: ridge, elevation: 0, groundRange: [0, 3000], ...sphere && {globe, globeStops: [0, 1]}});
    tr.set([0.17, -0.17], 10, 0, 60);
    return tr;
}

test('a hillshade on 3D terrain draws a ridge that is narrower than a raster cell, in Mercator and on the globe', () => {
    for (const sphere of [false, true]) {
        const tr = view(sphere), item = {id, clip: [0, 0, 4096, 4096], tile: {width: 2, height: 2, data: new Uint8Array(16).fill(255), cover: [0, 0, 1, 1]}} as any;
        const {rect} = warpParts(tr, [item], 500, 400), out = warpView(tr, [item], [item], 500, rect);
        const [x, top] = tr.projectTile(id, 2048, 256), [, flat] = tr.projectTile(id, 2048, 256, 0), shown = (y: number) => out[((Math.round(y) - rect[1]) * (rect[2] - rect[0]) + Math.round(x) - rect[0]) * 4 + 3] ?? 0;
        assert.ok(top > 5 && flat - top > 20, `${sphere}: the ridge stands ${flat - top} pixels high at ${top}`);
        assert.equal(shown(top + 4), 255, `${sphere}: the top of the ridge is drawn`);
        assert.equal(rect[1] <= top - 5 && shown(top - 5) > 0, false, `${sphere}: and nothing above it`);
    }
});

test('the side of a tile that meets a coarser one is on the line that the coarser one is drawn with, for any number of cells', () => {
    const tr = Object.assign(new EngineTransform(), {heightAt: (_: number, my: number) => Math.sin(my * n * 40) * 100}), zooms = [9, 10, 10, 10];
    for (const cells of [8, 64]) for (let k = 0; k < 64; k++) {
        // (The coarser tile, of level 9, has a point at each `2 / cells` of the side of this one.)
        const t = (k + 0.5) / 64, step = 2 / cells, i = Math.floor(t / step), at = (r: number) => tr.heightAt(0, (id.y + r) / n);
        const want = at(i * step) + (at((i + 1) * step) - at(i * step)) * (t / step - i);
        assert.ok(Math.abs(edgeHeight(tr as any, id as any, zooms, 0, t * 4096, cells)! - want) < 1e-6, `${cells} cells, ${t}`);
    }
});
