// The tiles that a query of rendered features asks with 3D terrain (`tilesUnderBox` of src/tiles/query.ts, #5279): those that the map draws
// under the rectangle. The span of the four corners missed ground behind a ridge, and at a high pitch it covered too many tiles.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {tilesUnderBox} from '../../src/tiles/query.ts';

const src = {minzoom: 0, maxzoom: 14, tileSize: 512};
const height = (mx: number, my: number) => 1500 + 1400 * Math.sin(mx * 9000) * Math.cos(my * 7000);
const make = (zoom: number, pitch: number, bearing: number) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 85;
    tr.set([0.044, 10.04], zoom, bearing, pitch);
    tr.heightAt = height; tr.groundRange = [100, 2900]; tr.elevation = height(tr.mx, tr.my);
    return tr;
};

test('3D terrain: a query asks the drawn tiles that have the ground in its rectangle, at each pitch (#5279)', () => {
    for (const [zoom, pitch, bearing] of [[12, 85, 0], [11.5, 85, 90], [9, 85, 20], [12, 60, 200], [13, 0, 0]]) {
        const tr = make(zoom, pitch, bearing), drawn = tr.tileCover(0, 14), view = `${zoom} ${pitch} ${bearing}`;
        for (const box of [[0, 0, 800, 600], [300, 250, 420, 400], [200, 330, 200, 330]]) {
            const tiles = tilesUnderBox(tr, box, src, 0, true);
            assert.ok(tiles.length && tiles.every(t => drawn.some(d => d.z === t.z && d.x === t.x && d.y === t.y)), `${view}: only drawn tiles`);
            for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
                const px = box[0] + (box[2] - box[0]) * i / 8, py = box[1] + (box[3] - box[1]) * j / 8, [mx, my] = tr.screenToGround(px, py), [x, y] = tr.mercToScreen(mx, my);
                // (Above the ground there is no place that the map draws under the pixel.)
                if (Math.hypot(x - px, y - py) > 0.5) continue;
                const d = drawn.find(d => Math.floor(mx * 2 ** d.z) === d.x && Math.floor(my * 2 ** d.z) === d.y);
                if (!d) continue;
                const t = tiles.find(t => t.z === d.z && t.x === d.x && t.y === d.y), n = 2 ** d.z, u = (mx * n - d.x) * EXTENT, v = (my * n - d.y) * EXTENT;
                assert.ok(t && u >= t.box[0] - 1 && v >= t.box[1] - 1 && u <= t.box[2] + 1 && v <= t.box[3] + 1, `${view} [${box}]: the ground at ${px},${py} is in ${d.key}`);
            }
        }
        // A point asks few of them.
        if (pitch === 85) assert.ok(tilesUnderBox(tr, [400, 450, 400, 450], src, 0, true).length < drawn.length / 2, view);
    }
});
