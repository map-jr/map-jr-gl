// The batches that `buildTile` makes have one hidden class in V8 (#3382). A batch that got its fields one by one, each
// only when it applied, had a class for each set of fields: `tessellateLine` met batches of several classes and lost
// its optimized code at its first read of `progress` (in `vert` and in `walk`), in every tile worker. The test builds
// one tile with layers of each kind and with the fields that only some batches have (a gradient, a width and a cap for
// each feature, a dash, a pattern, a sort key, buildings and a heatmap), and checks that every batch has the class of
// the first.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setFlagsFromString} from 'node:v8';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';

setFlagsFromString('--allow-natives-syntax');
const sameMap = new Function('a', 'b', 'return %HaveSameMap(a, b)') as (a: unknown, b: unknown) => boolean;
const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));

test('buildTile: every batch has one hidden class', () => {
    const t = {type: 'line', source: 'v', 'source-layer': 'transportation'} as const;
    const layers = [
        compileLayer({id: 'water', type: 'fill', source: 'v', 'source-layer': 'water', paint: {'fill-color': '#9cf', 'fill-outline-color': '#00f'}})!,
        compileLayer({id: 'landuse', type: 'fill', source: 'v', 'source-layer': 'landuse', paint: {'fill-color': ['match', ['get', 'class'], 'residential', '#eee', '#dfd'], 'fill-pattern': 'dots'}})!,
        compileLayer({...t, id: 'roads', paint: {'line-width': ['interpolate', ['linear'], ['zoom'], 12, ['match', ['get', 'class'], 'primary', 3, 1], 16, 8], 'line-offset': ['get', 'layer']}, layout: {'line-cap': ['match', ['get', 'class'], 'path', 'round', 'butt']}})!,
        compileLayer({...t, id: 'gradient', paint: {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue'], 'line-width': 2.5}})!,
        compileLayer({...t, id: 'dashed', paint: {'line-dasharray': [2, 1], 'line-blur': 0.5}, layout: {'line-join': 'round', 'line-sort-key': ['get', 'layer']}})!,
        compileLayer({id: 'buildings', type: 'fill-extrusion', source: 'v', 'source-layer': 'building', paint: {'fill-extrusion-height': ['get', 'render_height'], 'fill-extrusion-color': '#ccc'}})!,
        compileLayer({id: 'poi', type: 'circle', source: 'v', 'source-layer': 'poi', paint: {'circle-radius': ['get', 'rank'], 'circle-stroke-width': 1.5}})!,
        compileLayer({id: 'heat', type: 'heatmap', source: 'v', 'source-layer': 'poi'})!,
    ];
    const batches = Object.entries(buildTile(bytes, 14, layers, 14.5).layers);
    for (const l of layers) assert.ok(batches.some(([id]) => id.split('\0')[0] === l.id), `the tile has a batch of the layer ${l.id}`);
    assert.ok(batches.some(([, b]) => b.progress) && batches.some(([, b]) => b.caps) && batches.some(([, b]) => b.height), 'the batches have the fields that only some batches have');
    const first = batches[0][1];
    assert.deepEqual(batches.filter(([, b]) => !sameMap(b, first)).map(([id]) => id), [], 'every batch has the hidden class of the first');
});
