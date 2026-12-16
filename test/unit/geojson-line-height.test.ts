// `heightMode` of a GeoJSON source (draft of maplibre/maplibre-style-spec#1993): a line keeps the third coordinate of each
// point as its height in meters, through the cut into tiles and into the vertices of the line. Without `heightMode` the
// third coordinate is ignored, as before.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareSource, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {buildTile, tessellate, type TileLayers} from '../../src/tiles/tile.ts';
import {compileLayer, type CompiledLayer} from '../../src/style/style.ts';

// A line in the tile 1/0/0 that climbs from 0 to 1000 m and goes on at 1000 m past the east edge of the tile.
const line = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-170, 10, 0], [-10, 10, 1000], [10, 10, 1000]]}};

test('GeoJSON heightMode: each point of a line keeps its height, and a cut point gets the height between its neighbors', () => {
    const s = prepareSource(line, {heightMode: 'absolute'}, 18);
    // The tile 1/0/0 holds the line from -170° to 0°, and cuts it past its east edge (by the buffer of 128 tile units).
    const f = Object.values(sliceGeoJSON(s, 1, 0, 0))[0].features[0];
    const c: number[] = [];
    f.geometry(8192, c, []);
    assert.equal(f.heights?.length, c.length / 2);
    assert.equal(f.heights![0], 0);
    assert.equal(f.heights![1], 1000);
    // The cut point is between -10° and 10°, where both heights are 1000 m.
    assert.equal(f.heights!.at(-1), 1000);
    // In the tile 1/1/0 the line starts with the cut point west of 0°, on the part at 1000 m.
    const g = Object.values(sliceGeoJSON(s, 1, 1, 0))[0].features[0];
    assert.deepEqual(g.heights, [1000, 1000]);
});

test('GeoJSON heightMode: a cut point between two heights gets the height in between', () => {
    const s = prepareSource({type: 'LineString', coordinates: [[-90, 10, 0], [90, 10, 1800]]}, {heightMode: 'ground'}, 18);
    const f = Object.values(sliceGeoJSON(s, 1, 0, 0))[0].features[0], c: number[] = [];
    f.geometry(8192, c, []);
    // The cut is at the east edge of the tile and its buffer of 128 units of 4096: 180° / 32 = 5.625° east of 0°, where the
    // line is 900 + 5.625 × 10 m high.
    assert.equal(f.heights![0], 0);
    assert.equal(f.heights![1], 956.25);
});

test('GeoJSON heightMode: without it, the third coordinate is ignored and the line has no heights', () => {
    for (const heightMode of [undefined, 'none'] as const) {
        const f = Object.values(sliceGeoJSON(prepareSource(line, {heightMode}, 18), 1, 0, 0))[0].features[0];
        assert.equal(f.heights, undefined);
    }
});

test('GeoJSON heightMode: the vertices of the line have the heights, and a line without them has none', () => {
    const layer = compileLayer({id: 'l', type: 'line', source: 's', paint: {'line-width': 4}} as any) as CompiledLayer;
    for (const [heightMode, has] of [['absolute', true], [undefined, false]] as const) {
        const data = sliceGeoJSON(prepareSource(line, {heightMode}, 18), 1, 0, 0) as unknown as TileLayers;
        const ir = buildTile(data, 1, [{...layer, sourceLayer: '_geojson'}], false);
        const b = tessellate(ir.layers.l);
        assert.ok(b && b.type === 'line');
        if (!has) { assert.equal(b.h, undefined); continue; }
        assert.equal(b.h!.length * 16, b.v.length);
        assert.equal(Math.min(...b.h!), 0);
        assert.equal(Math.max(...b.h!), 1000);
    }
});

test('GeoJSON heightMode: a point keeps its height, and the vertices of its circle have it', () => {
    const points = {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-100, 10, 2500]}},
        {type: 'Feature', properties: {}, geometry: {type: 'MultiPoint', coordinates: [[-120, 10], [-140, 10, 700]]}},
    ]};
    const data = sliceGeoJSON(prepareSource(points, {heightMode: 'absolute'}, 18), 1, 0, 0);
    assert.deepEqual(Object.values(data)[0].features.map(f => f.heights), [[2500], [0, 700]]);
    const layer = compileLayer({id: 'c', type: 'circle', source: 's'} as any) as CompiledLayer;
    const b = tessellate(buildTile(data as unknown as TileLayers, 1, [{...layer, sourceLayer: '_geojson'}], false).layers.c);
    assert.ok(b && b.type === 'circle');
    // Four vertices for each point.
    assert.deepEqual([...b.h!], [2500, 2500, 2500, 2500, 0, 0, 0, 0, 700, 700, 700, 700]);
    // A clustered point keeps the height of its own position.
    const clustered = sliceGeoJSON(prepareSource(points, {heightMode: 'absolute', cluster: true, clusterMaxZoom: 0}, 18), 1, 0, 0);
    assert.deepEqual(Object.values(clustered)[0].features.map(f => f.heights).sort(), [[0], [2500], [700]]);
});

test('GeoJSON heightMode: a height that is not a number is 0, and one beyond 1,000,000 m is bounded there', () => {
    // (Untrusted data: a string is not read as a number, and 1e39 would be Infinity as a float of 32 bits.)
    const s = prepareSource({type: 'LineString', coordinates: [[-170, 10, '500' as unknown as number], [-150, 10, 1e39], [-130, 10, -1e30], [-110, 10, NaN], [-90, 10, 250]]}, {heightMode: 'absolute'}, 18);
    const f = Object.values(sliceGeoJSON(s, 1, 0, 0))[0].features[0];
    assert.deepEqual(f.heights, [0, 1e6, -1e6, 0, 250]);
});

test('GeoJSON heightMode: a straight line that climbs and comes down keeps its top at a low zoom', () => {
    // (The simplification measures a line on the ground, where the middle point of a straight line counts for nothing.)
    const s = prepareSource({type: 'LineString', coordinates: [[-170, 10, 0], [-90, 10, 5000], [-10, 10, 0]]}, {heightMode: 'absolute'}, 18);
    const f = Object.values(sliceGeoJSON(s, 1, 0, 0))[0].features[0];
    assert.deepEqual(f.heights, [0, 5000, 0]);
});
