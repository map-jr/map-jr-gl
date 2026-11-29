// A `line-cap` that depends on the feature gives each line of the SVG of the server renderer its own cap (#2642), as
// the map does (#2538).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const line = (cap: string, lat: number) => ({type: 'Feature', properties: {cap}, geometry: {type: 'LineString', coordinates: [[-90, lat], [90, lat]]}});

test('svg: a line-cap of each feature gives a round and a butt line end to two features', async () => {
    const {svg} = await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 200, style: {version: 8,
        sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features: [line('round', 10), line('butt', -10)]}}},
        layers: [{id: 'l', type: 'line', source: 'l', layout: {'line-cap': ['get', 'cap']}, paint: {'line-color': '#000', 'line-width': 6}}]}} as any);
    const paths = [...svg.matchAll(/<path [^>]*stroke-width="6"[^>]*>/g)].map(m => m[0]);
    // (Each line crosses two tiles, and each tile has a path for each look.)
    assert.ok(paths.some(p => /stroke-linecap="round"/.test(p)), 'a line with a round cap: ' + svg);
    assert.ok(paths.some(p => !/stroke-linecap/.test(p)), 'a line with a butt cap: ' + svg);
    assert.doesNotMatch(svg, /<g [^>]*stroke-linecap/, 'the group of the layer has no cap of its own');
});
