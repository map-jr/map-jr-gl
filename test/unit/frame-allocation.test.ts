// The work of each frame makes few objects (#3380): the functions of the frame loop write into lists that they get, or
// give a shared empty result, and they give the same answers as before.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT, type TileID} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {cellRanges, clipIn, sidesOf} from '../../src/engine/gl.ts';
import {CELL, CELL_HEAD} from '../../src/tiles/tile.ts';
import {CollisionGrid} from '../../src/labels/placement.ts';

const tile = (z: number, x: number, y: number, w = 0): TileID => ({z, x, y, w, key: `${z}/${x}/${y}`});

test('cellRanges: a batch with no cell in the view gets the one shared empty list, and a batch in the view a list of its own', () => {
    const tr = new Transform(); tr.width = 1000; tr.height = 700;
    tr.set([-74.0065, 40.7085], 14.3, 0, 0);
    const sides = new Float64Array(20);
    // (One cell over the whole tile: indices 0 to 30, heights 0.)
    const cells = new Float32Array(CELL_HEAD + CELL);
    cells.set([0, 30, 0, 0, EXTENT, EXTENT, 0], CELL_HEAD);
    sidesOf(tr.tileMatrix4(tile(14, 0, 0)), 1, 1, sides);
    const a = cellRanges(cells, sides), b = cellRanges(cells, sides);
    assert.deepEqual(a, []);
    assert.equal(a, b, 'the same list for each batch outside the view');
    const id = tr.tileCover(14, 14)[0];
    sidesOf(tr.tileMatrix4(id), 1, 1, sides);
    const c = cellRanges(cells, sides), d = cellRanges(cells, sides);
    assert.deepEqual(c, [0, 30]);
    assert.notEqual(c, d, 'a list of its own for each batch in the view');
});

test('clipIn: writes the rectangle into `out`, moved by (sx, sy), as the rectangle plus the move', () => {
    const ref = tile(4, 8, 7), out = new Float32Array(4), clip = [EXTENT / 2, 0, EXTENT, EXTENT / 2];
    for (const id of [ref, tile(4, 9, 7), tile(3, 4, 3), tile(4, 0, 7, 1)]) {
        const plain = clipIn(ref, id, clip), moved = clipIn(ref, id, clip, out, 12.5, -3.25);
        assert.equal(moved, out);
        assert.deepEqual([...moved], [plain[0] + 12.5, plain[1] - 3.25, plain[2] + 12.5, plain[3] - 3.25].map(Math.fround));
    }
});

test('CollisionGrid: hitsBox and insertBox take a box of four numbers and a circle of five, as hits and insert do', () => {
    const a = new CollisionGrid(), b = new CollisionGrid();
    const entries = [[10, 10, 60, 40], [200, 200, 240, 240, 20], [-30, 90, 10, 130]];
    for (const e of entries) { a.insert(e[0], e[1], e[2], e[3], e[4]); b.insertBox(e); }
    const probes = [[55, 35, 80, 50], [61, 41, 70, 50], [225, 225, 245, 245, 10], [180, 180, 199, 199], [0, 100, 5, 105], [100, 100, 150, 150, 5]];
    for (const p of probes) assert.equal(b.hitsBox(p), a.hits(p[0], p[1], p[2], p[3], p[4]), `probe ${p}`);
    assert.deepEqual(probes.map(p => a.hitsBox(p)), [true, false, true, false, true, false]);
});

test('projectPoints: gives the numbers of projectTile, to the last bit, and makes no object for a point on flat ground (#5071)', () => {
    const id = tile(14, 4825, 6157), xy = Float64Array.from([0, 0, 4096, 17.25, -300.5, 5000, 2048, 2048]), out = new Float64Array(12);
    const cameras: [string, Partial<Transform>][] = [['flat', {}], ['tilted', {pitch: 60, bearing: 33}], ['with a roll', {pitch: 45, bearing: -100, roll: 12}],
        ['with an elevation of the center', {pitch: 50, elevation: 120}], ['with padding', {pitch: 50, padding: [10, 0, 0, 80]}], ['on 3D terrain', {pitch: 60, elevation: 40, heightAt: (x: number, y: number) => 30 + (x + y) % 1 * 10}]];
    for (const [name, o] of cameras) for (const meters of [undefined, 25]) {
        const tr = Object.assign(new Transform(), {width: 800, height: 600, lng: -73.98, lat: 40.75, zoom: 15.6}, o), expected = [0, 1, 2, 3].flatMap(i => tr.projectTile(id, xy[i * 2], xy[i * 2 + 1], meters));
        let single = 0;
        const project = tr.projectTile.bind(tr);
        tr.projectTile = (...a: Parameters<typeof project>) => { single++; return project(...a); };
        tr.projectPoints(id, xy, 4, out, meters);
        assert.deepEqual([...out], expected, `${name}, ${meters}`);
        assert.equal(single, tr.heightAt ? 4 : 0, name);
    }
});

test('projectPoints and groundCorners: on the globe, all points of a call go through the sphere in one step, to the places of projectTile (#5872)', () => {
    const id = tile(3, 4, 3), xy = Float64Array.from([0, 0, 4096, 17.25, -300.5, 5000, 2048, 2048, 8192, 8000]), out = new Float64Array(15);
    for (const [name, globeStops, one, heightAt] of [['globe', [0, 1], 0], ['with 3D terrain', [0, 1], 0, (x: number, y: number) => 3000 * (x + y)], ['a mix with Mercator', [2, 1, 4, 0], 5]] as const) for (const meters of [undefined, 500]) {
        const tr = new Transform(); tr.width = 800; tr.height = 600; tr.globe = globe; tr.globeStops = [...globeStops]; tr.set([10, 40], 3, 20, 50); tr.heightAt = heightAt;
        const expected = [0, 1, 2, 3, 4].flatMap(i => tr.projectTile(id, xy[i * 2], xy[i * 2 + 1], meters));
        let single = 0;
        const project = tr.projectTile.bind(tr);
        tr.projectTile = (...a: Parameters<typeof project>) => { single++; return project(...a); };
        tr.projectPoints(id, xy, 5, out, meters);
        expected.forEach((v, i) => assert.ok(Math.abs(out[i] - v) < 1e-9, `${name}, ${meters}: ${out[i]} is not ${v}`));
        assert.equal(single, one, name);
        // (The corners: the fourth number of each is the side of the horizon times the distance.)
        const icon = {merc: [0.52, 0.4, 1e-4, 2e-5, -2e-5, 1e-4, 0.52, 0.4], w: 20, h: 10}, p = {tile: id, src: {x: (0.52 * 8 - 4) * EXTENT, y: (0.4 * 8 - 3) * EXTENT}, depth: 900, icon};
        const flat = {translatedTile: () => null, liftOf: () => meters, flatSize: () => 1, groundBorder: () => [0, 0]} as unknown as Parameters<typeof globe.groundCorners>[4];
        const c = globe.groundCorners(tr, p as unknown as Parameters<typeof globe.groundCorners>[1], 900, undefined, flat), {horizon} = globe.frame(tr);
        for (let i = 0; i < 4; i++) {
            const x = i & 1 ? 10 : -10, y = i & 2 ? 5 : -5, mx = 0.52 + x * 1e-4 - y * 2e-5, my = 0.4 + x * 2e-5 + y * 1e-4, q = project(id, (mx * 8 - 4) * EXTENT, (my * 8 - 3) * EXTENT, meters ?? heightAt?.(0.52, 0.4));
            [...q, Math.min(globe.side(tr, mx, my, horizon), 0.5) * q[2]].forEach((v, k) => assert.ok(Math.abs(c[i * 4 + k] - v) < 1e-9, `${name}, corner ${i}: ${c[i * 4 + k]} is not ${v}`));
        }
    }
});
