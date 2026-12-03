// A tile of a `sparse` source that the server does not have is cut from its nearest ancestor, as MapLibre GL JS cuts it
// (`sliceVectorTileLayer`): the features are scaled and moved to the tile and clipped with a buffer of 128 units (#2850).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cutLayers} from '../../src/tiles/geojson.ts';

const feature = (type: number, rings: number[][]) => ({type, id: 7, properties: {name: 'a'}, geometry(extent: number, coords: number[], ends: number[]) {
    for (const r of rings) { for (const v of r) coords.push(v * extent / 4096); ends.push(coords.length / 2); }
    return rings.length;
}});
const read = (f: {geometry(extent: number, coords: number[], ends: number[]): number}) => {
    const coords: number[] = [], ends: number[] = [];
    f.geometry(4096, coords, ends);
    return {coords, ends};
};

test('a polygon of the ancestor is scaled to the tile two levels down and clipped with the buffer', () => {
    // A square over all of tile 0/0/0, cut for tile 2/1/2: it covers that tile and its buffer.
    const out = cutLayers({a: {features: [feature(3, [[0, 0, 4096, 0, 4096, 4096, 0, 4096]])]}}, [0, 0, 0], [2, 1, 2]);
    const {coords} = read(out.a.features[0]), xs = coords.filter((_, i) => i % 2 === 0), ys = coords.filter((_, i) => i % 2 === 1);
    assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [-128, 4224, -128, 4224]);
    assert.equal(out.a.features[0].id, 7);
    assert.deepEqual(out.a.features[0].properties, {name: 'a'});
});

test('a point is moved to the tile, and a point outside the tile and its buffer is left out', () => {
    // Points at 1100,3000 and 100,100 of tile 0/0/0: the first is at 4400 - 4096, 12000 - 8192 of tile 2/1/2.
    const out = cutLayers({p: {features: [feature(1, [[1100, 3000]]), feature(1, [[100, 100]])]}}, [0, 0, 0], [2, 1, 2]);
    assert.equal(out.p.features.length, 1);
    assert.deepEqual(read(out.p.features[0]).coords, [304, 3808]);
});

test('a line is cut into the pieces inside the tile, and a layer without features in the tile is left out', () => {
    // A line along y = 1024 of tile 1/0/0 crosses tile 2/1/0 (y 2048 there) from its left buffer to its right edge.
    const out = cutLayers({l: {features: [feature(2, [[0, 1024, 4096, 1024]])]}, far: {features: [feature(1, [[10, 10]])]}}, [1, 0, 0], [2, 1, 0]);
    assert.deepEqual(read(out.l.features[0]).coords, [-128, 2048, 4096, 2048]);
    assert.equal(out.far, undefined);
});
