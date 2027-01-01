// The server render asks for the tile of a symbol that `symbol-height-offset` raises into a pitched view of a flat map, as the map does (#6032).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const render = async (height: number) => (await renderToSVG({width: 500, height: 500, center: [2.56, 46.052], zoom: 10.3, bearing: 46, pitch: 72, maxPitch: 85, style: {
    version: 8, sources: {s: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [2.3522, 45.9188]}}}},
    layers: [{id: 'air', type: 'symbol', source: 's', layout: {'text-field': 'X', 'text-font': ['Arial'], 'text-allow-overlap': true, 'symbol-height-offset': height, 'symbol-height-anchor': 'absolute'}}],
}} as any)).svg;

test('server render: a symbol 5 km high has its tile while the ground of that tile is below a pitched view (#6032)', async () => {
    assert.match(await render(5000), /<text[^>]*>X</);
    assert.doesNotMatch(await render(0), /<text[^>]*>X</);
});
