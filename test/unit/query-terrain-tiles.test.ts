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

// A tilted map in a valley, with mountains that are higher than the camera: the walk along the line of sight started at the height of the
// highest ground, which is behind the camera there, and the answer was a place behind the camera (#5801).
test('3D terrain: a point finds the ground in front of the camera when mountains are higher than the camera (#5801)', () => {
    // A round valley, 600 m high, with mountains of 7,000 m on all its sides.
    const wall = (d: number) => Math.min(6400, 7000 * (1 - Math.exp(-((d / 3e-4) ** 4))));
    for (const [pitch, bearing] of [[60, 0], [60, 35], [80, 0], [80, 200]]) {
        const tr = make(13.5, pitch, bearing), x0 = tr.mx, y0 = tr.my, view = `${pitch} ${bearing}`;
        tr.heightAt = (mx, my) => 600 + wall(Math.hypot(mx - x0, my - y0)); tr.groundRange = [600, 7000]; tr.elevation = 600;
        assert.ok(tr.elevation + tr.cameraDistance * Math.cos(pitch * Math.PI / 180) / tr.pixelsPerMetre < 7000, 'the camera is lower than the mountains');
        for (const px of [1, 200, 400, 799]) for (const py of [1, 150, 300, 450, 599]) {
            const [mx, my] = tr.screenToGround(px, py), [x, y] = tr.mercToScreen(mx, my), at = `${view} at ${px},${py}`;
            assert.ok(Math.hypot(x - px, y - py) < 1, `${at}: the ground is drawn at ${x},${y}`);
            assert.ok(tr.perspectiveAt(mx, my) > 0, `${at}: in front of the camera`);
            const u = (t: {z: number; x: number; box: number[]}) => (mx * 2 ** t.z - t.x) * EXTENT, v = (t: {z: number; y: number}) => (my * 2 ** t.z - t.y) * EXTENT;
            assert.ok(tilesUnderBox(tr, [px, py, px, py], src).some(t => u(t) >= -1 && u(t) <= EXTENT + 1 && v(t) >= -1 && v(t) <= EXTENT + 1 && Math.abs(u(t) - t.box[0]) < 1 && Math.abs(v(t) - t.box[1]) < 1), `${at}: a tile has the point`);
        }
    }
});

test('3D terrain: a point in the sky finds nothing, above low ground and above a mountain (#5801)', () => {
    const tr = make(12, 80, 0);
    assert.deepEqual(tilesUnderBox(tr, [400, 20, 400, 20], src), []);
    // A mountain in front of the camera, higher than it: its top is at a point of the screen above the horizon, and the sky is above it.
    const y0 = tr.my;
    tr.heightAt = (_mx, my) => my < y0 - 1e-4 && my > y0 - 3e-4 ? 4000 : 0; tr.groundRange = [0, 4000]; tr.elevation = 0;
    const top = tr.mercToScreen(tr.mx, y0 - 1.001e-4)[1];
    assert.ok(top > 20 && top < tr.cy - tr.horizon() - 20, String(top));
    assert.ok(tilesUnderBox(tr, [400, top + 5, 400, top + 5], src).length);
    assert.deepEqual(tilesUnderBox(tr, [400, top - 5, 400, top - 5], src), []);
    // A rectangle around the top of the mountain has it.
    assert.ok(tilesUnderBox(tr, [390, top - 5, 410, top + 5], src).length);
});

// A drag, a zoom and a turn put back what `hold` gives: a point in the sky took a far place of the ground, and ground higher than the camera
// a place that no plane shows at that pixel, so that a drag of a few pixels threw the map away (#5801).
test('3D terrain: a gesture at any point of the screen moves the map a little, and one that changes nothing leaves it (#5801)', () => {
    const peak = (mx: number, my: number, tr: Transform) => 4000 * Math.exp(-(((mx - tr.mx) / 8e-5) ** 2) - ((my - tr.my + 2.5e-4) / 8e-5) ** 2);
    for (const zoom of [12, 13, 14.5]) for (const pitch of [40, 60, 80, 85]) {
        const tr = make(zoom, pitch, 0), at0 = {mx: tr.mx, my: tr.my} as Transform;
        tr.heightAt = (mx, my) => peak(mx, my, at0); tr.groundRange = [0, 4000]; tr.elevation = tr.heightAt(tr.mx, tr.my);
        for (let px = 20; px < 800; px += 95) for (let py = 4; py < 600; py += 35) {
            const view = `zoom ${zoom}, pitch ${pitch}, ${px},${py}`, copy = (z = zoom) => { const t = Object.assign(new Transform(), tr); t.set(undefined, z); return t; };
            const moved = (t: Transform) => Math.hypot(t.mx - tr.mx, t.my - tr.my) * tr.worldSize;
            const [lng, lat, x, y, h] = tr.hold(px, py), still = copy();
            still.setLocationAt(lng, lat, x, y, h);
            assert.ok(moved(still) < 1e-3, `${view}: a move that changes nothing moves the map by ${moved(still)}`);
            const near = copy(zoom + 1);
            near.setLocationAt(...tr.hold(px, py, near));
            // (On flat ground a zoom about a point at the horizon moves the center by half of the way to it.)
            const flat = copy(), edge = flat.screenToMerc(px, 0, 0), far = Math.hypot(edge[0] - tr.mx, edge[1] - tr.my) * tr.worldSize;
            assert.ok(moved(near) <= far, `${view}: a zoom moves the map by ${moved(near)}, and the horizon is ${far} away`);
            // A point in the sky holds the center, and so does ground above the camera.
            const ground = tr.groundAt(px, py), camera = tr.elevation + tr.cameraDistance * Math.cos(pitch * Math.PI / 180) / tr.pixelsPerMetre;
            if (!ground || ground[2] > camera) assert.deepEqual([x, y], [tr.cx, tr.cy], view);
            // A drag also holds the center on ground a little lower than the camera, and a zoom the plane at the height of the center.
            else if (ground[2] - tr.elevation > 0.91 * (camera - tr.elevation)) assert.deepEqual([tr.hold(px, py, tr, true).slice(2), h], [[tr.cx, tr.cy, tr.elevation], tr.elevation], view);
        }
    }
});
