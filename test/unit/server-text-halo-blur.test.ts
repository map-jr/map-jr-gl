// The server renderer draws `text-halo-blur` as a blurred copy of the text under the text (#3193).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const glyphs = (async () => new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = (blur: number) => ({version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}},
        {id: 's', type: 'symbol', source: 'p', layout: {'text-field': 'Hi', 'text-size': 20}, paint: {'text-halo-color': '#ff0000', 'text-halo-width': 2, 'text-halo-blur': blur}}]});
const view = {center: [0, 0] as [number, number], zoom: 2, width: 100, height: 100, attribution: false as const, fetch: glyphs};

test('text-halo-blur draws the halo as a blurred copy under the text', async () => {
    const {svg} = await renderToSVG({...view, style: style(4)});
    assert.match(svg, /<feGaussianBlur stdDeviation="2"\/>/);
    assert.match(svg, /<g filter="url\(#f0\)"><text[^>]*stroke="#ff0000"[^>]*>Hi<\/text><\/g><text(?![^>]*stroke=)[^>]*>Hi<\/text>/);
});

test('without text-halo-blur the halo is a stroke of the text', async () => {
    const {svg} = await renderToSVG({...view, style: style(0)});
    assert.doesNotMatch(svg, /feGaussianBlur/);
    assert.match(svg, /<text[^>]*stroke="#ff0000"[^>]*>Hi<\/text>/);
});
