// Unit test for #2725: the mesh of a ground tile takes its heights from the elevation tile one level above it, as the
// TerrainTileManager of MapLibre GL JS does (`deltaZoom`). With the level of the ground tile, terrain/skirts-* drew the
// detail of a deeper elevation tile where MapLibre GL JS draws a smooth surface. A point on a far edge whose neighbor
// has no heights takes the edge of the tile's own grid, not the height of the center.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';
import {fillMesh} from '../../src/engine/terrain.ts';
import {packHeights} from '../../src/tiles/tiles.ts';

const grid = (h: number, size = 256) => packHeights(new Float32Array(size * size).fill(h), h, h);

function engine() {
    const e = Object.assign(Object.create(Engine.prototype), {
        style: {sources: {dem: {type: 'raster-dem', tileSize: 256, minzoom: 0, maxzoom: 14}}, terrain: {source: 'dem'}},
        // The elevation tile of level 9 is smooth, and the one of level 10 under it is not.
        heights: new Map([['9/94/201', grid(1000)], ['10/189/402', grid(5000)]]),
        rawElevation: 123,
    });
    return e;
}

test('the mesh of a ground tile reads the elevation tile one level above it', () => {
    const data = new Float32Array(129 * 129);
    fillMesh.call(engine(), data, {z: 10, x: 189, y: 402, w: 0, key: '10/189/402'});
    // (Inside, from the tile of level 9; on the far edges, whose neighbors have no heights, from the edge of that tile.)
    assert.deepEqual([...new Set(data)], [1000]);
});

test('a source whose images are wider than its tileSize also gives the mesh the level above the ground tile (#2947)', () => {
    // (MapLibre GL JS keeps its deltaZoom of 1 for such a source. The level of the ground tile was taken here while the
    // grid of heights had at most 256 cells across.)
    const e = engine(), data = new Float32Array(129 * 129);
    e.heights.set('9/94/201', grid(1000, 512));
    fillMesh.call(e, data, {z: 10, x: 189, y: 402, w: 0, key: '10/189/402'});
    assert.equal(data[64 * 129 + 64], 1000);
});

test('with a tileSize of 512, a ground tile lies in a terrain tile one level above it and reads the elevation tile above that, as in MapLibre GL JS (#4856)', async () => {
    // (MapLibre GL JS covers the ground with terrain tiles of twice the tileSize of the source, and each reads the elevation
    // tile one level above itself.)
    const {EngineTransform} = await import('../../src/geo/engine-transform.ts');
    const tr = Object.assign(new EngineTransform(), {width: 512, height: 512});
    Object.assign(tr, {lng: 11.5, lat: 47.3, zoom: 10.5});
    const g = {z: 10, x: 544, y: 360, w: 0};
    assert.deepEqual([256, 512].map(size => tr.terrainLevel(g, size)), [10, 9]);
    const e = engine(), data = new Float32Array(129 * 129);
    e.style.sources.dem.tileSize = 512;
    e.heights.set('8/47/100', grid(700));
    fillMesh.call(e, data, {z: 10, x: 189, y: 402, w: 0, key: '10/189/402'}, 9);
    assert.deepEqual([...new Set(data)], [700]);
});

test('a ground tile of a level below the minzoom of the elevation source lies at 0 m, not at the height of the center (#3893)', () => {
    // (MapLibre GL JS gives such a tile no elevation tile, `_getSourceZoom`, and draws it at 0 m. At the height of the
    // center, terrain/fog showed a line of sky between the far ground and the horizon.)
    const e = engine(), data = new Float32Array(129 * 129).fill(NaN);
    e.style.sources.dem.minzoom = 7;
    e.heights.set('7/19/48', grid(1000));
    fillMesh.call(e, data, {z: 5, x: 4, y: 12, w: 0, key: '5/4/12'});
    assert.deepEqual([...new Set(data)], [0]);
});

test('circles, symbols and extrusions on the terrain read the elevation tile of the level that the mesh reads', async () => {
    const e = engine(), tile = (raw: string) => ({state: 'ok', gl: {raw, rawSize: 256, unpack: [0, 0, 0, 0]}});
    Object.assign(e, {terrainCode: await import('../../src/engine/terrain.ts'), tiles: new Map([['dem|9/94/201', tile('9')], ['dem|10/189/402', tile('10')]])});
    assert.equal(e.demUnder({z: 10, x: 189, y: 402, w: 0, key: '10/189/402'}).tex, '9');
});

test('on the globe, ground near a tilted camera reads the elevation level of MapLibre GL JS, as in Mercator (#5220)', async () => {
    const {EngineTransform} = await import('../../src/geo/engine-transform.ts'), globe = await import('../../src/geo/globe.ts');
    // The view of the render test projection/globe/terrain/vertical-perspective. (The level at the center was 8: the zoom of the map.)
    const view = (zoom: number, sphere: boolean) => {
        const tr = Object.assign(new EngineTransform(), {width: 256, height: 256, maxPitch: 85, heightAt: () => 4497, elevation: 4497, ...sphere && {globe, globeStops: [0, 1]}});
        tr.set([11.3, 47.3], zoom, -20, 70);
        return tr;
    };
    const tr = view(8.9, true), at = (t: typeof tr) => t.coverLevel(t.mx, t.my, 512);
    assert.deepEqual([at(tr), at(view(8.9, false))], [10, 10]);
    // The ground tile at the center is of level 9 on the globe, and its mesh reads level 9 too (one level above 10).
    const center = tr.tileCover(0, 22).find(t => t.key === '9/272/179')!;
    assert.equal(tr.terrainLevel(center, 256), 10);
    // Below level 5 the levels do not vary, as in MapLibre GL JS.
    assert.equal(at(view(4.9, true)), 4);
    // The one level more can be the minzoom of the source: then the ground tile has no elevation tile of its own level, and its points read those under it.
    const e = engine(), data = new Float32Array(129 * 129).fill(NaN);
    e.style.sources.dem.minzoom = 10;
    e.heights = new Map([[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [`10/${188 + x}/${402 + y}`, grid(600)]));
    fillMesh.call(e, data, {z: 9, x: 94, y: 201, w: 0, key: '9/94/201'}, 10);
    assert.equal(data[64 * 129 + 65], 600);
});
