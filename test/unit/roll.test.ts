// The roll of the camera (#1708): it turns the picture about the map center, as `rotateZ(-roll)` in the camera of
// MapLibre GL JS does, and every projection of the transform takes it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

const camera = (o: Partial<Transform> = {}) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.lng = 13.4; tr.lat = 52.5; tr.zoom = 14;
    return Object.assign(tr, o);
};
const near = (a: number[], b: number[], eps: number, what: string) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < eps), `${what}: ${a.map(v => v.toFixed(3))} is not ${b.map(v => v.toFixed(3))}`);

test('a positive roll turns the picture counterclockwise about the map center', () => {
    const tr = camera({roll: 90}), [x, y] = tr.project(tr.lng + 0.01, tr.lat);
    // East of the center goes up on the screen.
    near([x, y], [400, y], 1e-6, 'x');
    assert.ok(y < 300 - 100, `y is ${y}`);
});

test('at a pitch of 0 the roll turns the map as the bearing does', () => {
    const a = camera({roll: 30}), b = camera({bearing: 30});
    for (const [lng, lat] of [[13.41, 52.5], [13.38, 52.51], [13.42, 52.49]]) near(a.project(lng, lat), b.project(lng, lat), 1e-6, `${lng},${lat}`);
});

test('set() keeps the roll as it is given, as MapLibre GL JS does', () => {
    const tr = camera();
    tr.set(undefined, undefined, undefined, undefined, 190);
    assert.equal(tr.roll, 190);
    near(tr.project(13.41, 52.5), camera({roll: -170}).project(13.41, 52.5), 1e-6, 'roll 190');
});

test('unproject() inverts project() with a roll, a bearing and a pitch', () => {
    for (const roll of [10, 45, 135, -90]) {
        const tr = camera({roll, bearing: 20, pitch: 60, padding: [40, 0, 0, 100]});
        for (const [px, py] of [[100, 500], [400, 300], [700, 450], [250, 350]]) near(tr.project(...tr.unproject(px, py, true)), [px, py], 1e-6, `roll ${roll}, ${px},${py}`);
    }
});

test('the matrix of a tile for the GPU agrees with projectTile with a roll', () => {
    const tr = camera({roll: 35, bearing: -15, pitch: 50, padding: [0, 60, 20, 0]}), n = 2 ** 14;
    const id = {z: 14, x: Math.floor(mercX(tr.lng) * n), y: Math.floor(mercY(tr.lat) * n), w: 0, key: ''}, m = tr.tileMatrix4(id);
    for (const [x, y] of [[0, 0], [4096, 0], [2048, 3000]]) {
        const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], W = m[3] * x + m[7] * y + m[15];
        const [px, py] = tr.projectTile(id, x, y);
        near([(X / W + 1) / 2 * tr.width, (1 - Y / W) / 2 * tr.height], [px, py], 1e-2, `${x},${y}`);
    }
});

const covered = (tiles: {z: number; x: number; y: number; w: number}[], x: number, y: number) =>
    tiles.some(t => { const k = 2 ** t.z; return x * k >= t.x + t.w * k && x * k <= t.x + t.w * k + 1 && y * k >= t.y && y * k <= t.y + 1; });

test('the tile cover of a rolled and pitched view has the ground at each corner of the screen', () => {
    for (const pitch of [60, 70, 80]) for (const roll of [45, 60, 120]) {
        const tr = camera({roll, pitch}), tiles = tr.tileCover(0, 14);
        for (const [px, py] of [[0, 0], [800, 0], [800, 600], [0, 600]]) {
            const [lng, lat] = tr.unproject(px, py);
            // (A corner above the horizon has no ground: its point is on the horizon.)
            const x = mercX(lng), y = mercY(lat);
            assert.ok(covered(tiles, x, y), `pitch ${pitch}, roll ${roll}: no tile at the corner ${px},${py}`);
        }
        // The far ground just below the horizon, which crosses the screen at a slant.
        const r = roll * Math.PI / 180, h = tr.horizon() - 2;
        for (let u = -500; u <= 500; u += 10) {
            const px = 400 + Math.cos(r) * u - Math.sin(r) * h, py = 300 - Math.sin(r) * u - Math.cos(r) * h;
            if (px < 0 || px > 800 || py < 0 || py > 600) continue;
            const [lng, lat] = tr.unproject(px, py);
            assert.ok(covered(tiles, mercX(lng), mercY(lat)), `pitch ${pitch}, roll ${roll}: no tile below the horizon at ${px.toFixed(0)},${py.toFixed(0)}`);
        }
    }
});
