// The tiles of a view whose center is far above flat ground (`follow` of a plane, `elevation`), #5106: they have the levels of
// the same camera whose center is on the ground, and they are not thousands of tiles of the zoom of the center. (The
// cover also has the tile under the raised center itself. From a pitch of about 58 that place is below the edge of the
// screen, and the way to it adds up to 2 tiles.)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';

const D = Math.PI / 180;
function camera(center: [number, number], zoom: number, pitch: number, elevation = 0) {
    const tr = new EngineTransform();
    [tr.width, tr.height] = [1060, 850];
    tr.maxPitch = 85; tr.minZoom = -2;
    tr.set(center, zoom, -14, pitch);
    tr.elevation = elevation;
    return tr;
}

for (const pitch of [0, 30, 55, 60]) for (const zoom of [12, 14.6, 18, 19.8]) for (const height of [500, 8700]) {
    test(`pitch ${pitch}, zoom ${zoom}, ${height} m: the tiles are those of the same camera with its center on the ground, and at most 2 more toward the place under the center (#5106)`, () => {
        const raised = camera([-74.7, 40.6], zoom, pitch, height);
        // (The ground at the middle of the screen, and how many times farther it is than the center.)
        const times = 1 + height * raised.pixelsPerMetre / Math.cos(pitch * D) / raised.cameraDistance, [lng, lat] = raised.unproject(raised.cx, raised.cy);
        const same = camera([lng, lat], zoom - Math.log2(times), pitch);
        const keys = (tr: EngineTransform, max: number) => tr.tileCover(0, max).map(t => t.key).sort();
        for (const max of [14, 18]) {
            const got = keys(raised, max);
            assert.ok(got.length > 0 && got.length <= 40, `${got.length} tiles`);
            const want = keys(same, max), more = got.filter(k => !want.includes(k));
            assert.deepEqual(want.filter(k => !got.includes(k)), []);
            assert.ok(more.length <= (pitch > 55 ? 2 : 0), `more: ${more}`);
        }
    });
}

test('the level of the tile under a point agrees with the cover (coverLevel, #5106)', () => {
    const tr = camera([-74.7, 40.6], 18, 55, 8700);
    for (const t of tr.tileCover(0, 22)) assert.equal(tr.coverLevel((t.x + 0.5) / 2 ** t.z, (t.y + 0.5) / 2 ** t.z), t.z);
});
