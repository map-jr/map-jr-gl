// A tile that is shown deeper than its zoom is cut by MapLibre GL JS into the tiles of a deeper zoom (`zoomLevelsToOverscale`,
// 4 below the `maxZoom` of the map). Each of them clips its lines with a buffer of 1/32 of the tile, and the distance of a
// dash starts again where the line enters that buffer. The lines here start their distance at the same places (#2527; the
// render test `line-dasharray/overscaled`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate, LINE_VERTEX} from '../../src/tiles/tile.ts';
import type {TileLayers} from '../../src/tiles/tile.ts';

/** A layer with one line through the points (in units of a tile 4096 wide). */
const tile = (points: number[][]): TileLayers => ({road: {features: [{type: 2, properties: {}, geometry(_extent: number, coords: number[], ringEnds: number[]) {
    for (const [x, y] of points) coords.push(x, y);
    ringEnds.push(points.length);
    return 1;
}} as any]}});

const vertices = (data: TileLayers, overscaled: number | false, maxZoom: number | null = 22) => {
    const out = tessellate(buildTile(data, 14, [compileLayer({id: 'l', type: 'line', source: 's', 'source-layer': 'road', paint: {'line-dasharray': [2, 2]}})!], overscaled, undefined, undefined, undefined, maxZoom ?? undefined).layers.l)!;
    const view = new DataView(out.v.buffer, out.v.byteOffset, out.v.byteLength), vs = [];
    for (let o = 0; o < view.byteLength; o += LINE_VERTEX) vs.push({x: view.getInt16(o, true) / 2, y: view.getInt16(o + 2, true) / 2, dist: view.getFloat32(o + 12, true)});
    return vs;
};

test('line dashes: a tile of zoom 14 shown at zoom 17 starts the distance again at the edges of the tiles of zoom 17', () => {
    // At zoom 17 the tile is cut into 8 by 8 tiles of 512 units, with a buffer of 16 units.
    const vs = vertices(tile([[100, 1000], [1100, 1000]]), 17);
    const at = (x: number) => vs.filter(v => v.x === x).map(v => v.dist).sort((a, b) => a - b);
    assert.deepEqual(at(100), [0, 0], 'the line starts at 0');
    assert.deepEqual(at(512), [16, 16, 412, 412], 'the line ends its first piece at 412 and starts the next at the 16 units of the buffer');
    assert.deepEqual(at(1024), [16, 16, 528, 528], 'and again at the next edge');
    assert.deepEqual(at(1100), [92, 92], 'the end is 76 units past the last edge');
});

test('line dashes: a line that comes back across an edge inside the buffer keeps its distance from where it entered', () => {
    // The line crosses x = 512 at y = 1000, turns 8 units past it, and crosses back: in the tile on the left the line
    // has not left its buffer, so its distance there goes on from the start (500 + 8 + 4 + 8 = 520).
    const vs = vertices(tile([[12, 1000], [520, 1000], [520, 1004], [500, 1004]]), 17);
    // (The piece on the right ends there at 16 + 8 + 4 + 8 = 36.)
    const back = vs.filter(v => v.x === 512 && v.y === 1004).map(v => v.dist).sort((a, b) => a - b);
    assert.deepEqual(back, [36, 36, 520, 520]);
});

test('line dashes: the tile is not cut at its own zoom, nor for a GeoJSON source, nor deeper than 4 below the maxZoom of the map', () => {
    assert.ok(!vertices(tile([[100, 1000], [1100, 1000]]), false).some(v => v.x === 512), 'no cut at zoom 14');
    // (MapLibre GL JS cuts the tiles of a vector source only: a tile of another source is built with no maxZoom.)
    assert.ok(!vertices(tile([[100, 1000], [1100, 1000]]), 17, null).some(v => v.x === 512), 'no cut without a maxZoom');
    // With a maxZoom of 16 the tile is not cut; with 19 it is cut into 2 by 2 at the middle (x = 2048) only.
    assert.ok(!vertices(tile([[100, 1000], [3000, 1000]]), 17, 16).some(v => v.x === 512 || v.x === 2048), 'no cut with a maxZoom of 16');
    const two = vertices(tile([[100, 1000], [3000, 1000]]), 17, 19);
    assert.ok(!two.some(v => v.x === 512) && two.some(v => v.x === 2048 && v.dist === 64), 'a cut at the middle with a maxZoom of 19, after a buffer of 64');
});
