// The work of each frame makes few objects (#3380): the functions of the frame loop write into lists that they get, or
// give a shared empty result, and they give the same answers as before.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT, type TileID} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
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
