// Unit test for #2725: the mesh of a ground tile takes its heights from the elevation tile one level above it, as the
// TerrainTileManager of MapLibre GL JS does (`deltaZoom`). With the level of the ground tile, terrain/skirts-* drew the
// detail of a deeper elevation tile where MapLibre GL JS draws a smooth surface. A point on a far edge whose neighbor
// has no heights takes the edge of the tile's own grid, not the height of the center.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine.ts';
import {HEIGHT_GRID} from '../../src/geo.ts';
import {fillMesh} from '../../src/terrain.ts';

const grid = (h: number) => new Float32Array(HEIGHT_GRID * HEIGHT_GRID).fill(h);

function engine(width?: number) {
    const e = Object.assign(Object.create(Engine.prototype), {
        style: {sources: {dem: {type: 'raster-dem', tileSize: 256, minzoom: 0, maxzoom: 14}}, terrain: {source: 'dem'}},
        // The elevation tile of level 9 is smooth, and the one of level 10 under it is not.
        heights: new Map([['9/94/201', grid(1000)], ['10/189/402', grid(5000)]]),
        rawElevation: 123, demWidths: new Map(width ? [['dem', width]] : []),
    });
    return e;
}

test('the mesh of a ground tile reads the elevation tile one level above it', () => {
    const data = new Float32Array(129 * 129);
    fillMesh.call(engine(), data, {z: 10, x: 189, y: 402, w: 0, key: '10/189/402'});
    // (Inside, from the tile of level 9; on the far edges, whose neighbors have no heights, from the edge of that tile.)
    assert.deepEqual([...new Set(data)], [1000]);
});

test('a source whose images are wider than its tileSize gives the mesh the level of the ground tile', () => {
    const data = new Float32Array(129 * 129);
    fillMesh.call(engine(512), data, {z: 10, x: 189, y: 402, w: 0, key: '10/189/402'});
    assert.equal(data[64 * 129 + 64], 5000);
    assert.equal(data[128 * 129 + 128], 5000);
});

test('circles, symbols and extrusions on the terrain read the elevation tile of the level that the mesh reads', async () => {
    const e = engine(), tile = (raw: string) => ({state: 'ok', gl: {raw, rawSize: 256, unpack: [0, 0, 0, 0]}});
    Object.assign(e, {terrainCode: await import('../../src/terrain.ts'), tiles: new Map([['dem|9/94/201', tile('9')], ['dem|10/189/402', tile('10')]])});
    assert.equal(e.demUnder({z: 10, x: 189, y: 402, w: 0, key: '10/189/402'}).tex, '9');
});
