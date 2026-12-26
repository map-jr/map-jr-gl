// `circle-sort-key` orders the circles of all tiles, as in MapLibre GL JS (#5497): a circle with a higher key is above one with a lower
// key also when the two are in two tiles.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {renderToSVG} from '../../src/server.ts';

const at = (lng: number, key: number, color = '#ff0000') => ({type: 'Feature', properties: {key, color}, geometry: {type: 'Point', coordinates: [lng, 20]}});
const layer = {id: 'c', type: 'circle', source: 'p', layout: {'circle-sort-key': ['get', 'key']}, paint: {'circle-radius': 40, 'circle-color': ['get', 'color']}};

test('a circle batch has the range of the indices of each key (#5497)', () => {
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [at(10, 3), at(20, 1), at(30, 3), at(40, 2)]} as any), 0, 0, 0);
    const build = (l: object) => (toGL(buildTile(data, 0, [compileLayer(l as any)!], false)).tile.layers.c as {runs?: number[]}).runs;
    assert.deepEqual(build(layer), [6, 1, 12, 2, 24, 3]);
    assert.equal(build({...layer, layout: {'circle-sort-key': 1}}), undefined, 'a key that is the same for all circles gives no order');
});

test('the server render draws the circles of two tiles in the order of their keys (#5497)', async () => {
    for (const [west, east] of [[1, 2], [2, 1]]) {
        const {svg} = await renderToSVG({width: 300, height: 200, center: [0, 20], zoom: 3, style: {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [at(-1.5, west), at(1.5, east, '#0000ff')]}}}, layers: [layer]}} as any);
        const fills = [...svg.matchAll(/<circle [^>]*fill="(#[0-9a-f]+)"/g)].map(m => m[1]);
        assert.equal(fills.length, 2);
        assert.match(fills[1], west > east ? /^#f/ : /^#00/, `${fills}`);
    }
});
