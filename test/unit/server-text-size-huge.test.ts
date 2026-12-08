// A label with a huge text size must not stop the server render (#3703).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const style = (size: number) => ({
    version: 8,
    sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}, {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0.1, 0.1]}}]}}},
    layers: [{id: 't', type: 'symbol', source: 'p', layout: {'text-field': 'Label', 'text-size': size}}],
});
const fetch = async () => new Response(null, {status: 404});

test('renderToSVG: a style with "text-size": 1e12 renders in under 1 s', async () => {
    const t = Date.now();
    assert.ok(await renderToSVG({style: style(1e12) as any, fetch, width: 256, height: 256, center: [0, 0], zoom: 3}));
    assert.ok(Date.now() - t < 1000, 'took ' + (Date.now() - t) + ' ms');
});
