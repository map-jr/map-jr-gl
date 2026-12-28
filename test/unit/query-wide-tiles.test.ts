// The tiles that a query asks on a flat tilted map (`tilesUnderBox` of src/tiles/query.ts) when the rectangle, grown by the reach of
// labels or circles, reaches near the horizon: those of the view that it touches (#5723).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {tilesUnderBox} from '../../src/tiles/query.ts';

test('a query of a rectangle that reaches near the horizon asks drawn tiles and does not throw (#5723)', () => {
    const src = {minzoom: 0, maxzoom: 14, tileSize: 512};
    for (const [zoom, pitch, bearing] of [[5, 60, 0], [10, 70, 40], [10, 85, 0]]) {
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 85;
        tr.set([8, 47], zoom, bearing, pitch);
        const drawn = tr.tileCover(0, 14), view = `${zoom} ${pitch} ${bearing}`;
        const tiles = tilesUnderBox(tr, [-453, -453, 1253, 1053], src, 0, true);
        assert.ok(tiles.every(t => drawn.some(d => d.z === t.z && d.x === t.x && d.y === t.y)), `${view}: only drawn tiles`);
        // The box has the whole screen, so each drawn tile under a point of the screen is asked.
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
            const [mx, my] = tr.screenToGround(100 * i, 75 * j);
            const d = drawn.find(d => Math.floor(mx * 2 ** d.z) === d.x && Math.floor(my * 2 ** d.z) === d.y);
            if (d) assert.ok(tiles.some(t => t.z === d.z && t.x === d.x && t.y === d.y), `${view}: ${d.key}`);
        }
    }
});
