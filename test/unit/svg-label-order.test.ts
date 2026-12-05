// The SVG draws the labels of each symbol layer at the place of that layer in the style, so that a layer above it covers them (#3180).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView} from '../../src/server.ts';

const square = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]]}}]};
const point = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}]};
const fetch = async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); };
const view = {center: [0, 0] as [number, number], zoom: 5, width: 200, height: 200, attribution: false as const, fetch};
const name = (id: string, text: string) => ({id, type: 'symbol', source: 'p', layout: {'text-field': text, 'text-size': 14, 'text-allow-overlap': true}});
const style = {version: 8, sources: {g: {type: 'geojson', data: square}, p: {type: 'geojson', data: point}}, layers: [
    {id: 'land', type: 'fill', source: 'g', paint: {'fill-color': '#00ff00'}},
    name('below', 'Under'),
    {id: 'cover', type: 'fill', source: 'g', paint: {'fill-color': '#ff0000'}},
    name('above', 'Over'),
]};

test('a fill layer after a symbol layer is drawn over its labels, and a symbol layer after it above it', async () => {
    const {svg} = await renderToSVG({style, ...view});
    const at = (part: string) => { const i = svg.indexOf(part); assert.ok(i >= 0, `${part} in ${svg}`); return i; };
    assert.ok(at('data-layer="land"') < at('>Under</text>'));
    assert.ok(at('>Under</text>') < at('data-layer="cover"'), 'the text of "below" comes before the group of "cover"');
    assert.ok(at('data-layer="cover"') < at('>Over</text>'), 'the text of "above" comes after the group of "cover"');
    // Each symbol layer is a group of its own, as the other layers are.
    assert.match(svg, /<g data-layer="below"><g font-family="[^"]*"[^>]*><text[^>]*>Under<\/text><\/g><\/g><g data-layer="cover">/);
    assert.match(svg, /<g data-layer="above"><g font-family="[^"]*"[^>]*><text[^>]*>Over<\/text><\/g><\/g><\/svg>/);
});

test('the first view of colorScheme "auto" merges its two schemes with labels between layers', async () => {
    const scheme = (dark: string, light: string) => ['case', ['==', ['global-state', 'color-scheme'], 'dark'], dark, light];
    const both = {...style, layers: style.layers.map(L => L.type === 'fill' ? {...L, paint: {'fill-color': scheme('#112233', (L.paint as any)['fill-color'])}} : L)};
    const {html} = await renderFirstView({...view, style: both, colorScheme: 'auto'});
    assert.equal(html.split('<svg').length, 2);
    assert.ok(!/--map-jr-[LD]/.test(html), 'no element is of one scheme only');
    for (const part of ['>Under</text>', '>Over</text>', 'data-layer="cover"']) assert.equal(html.split(part).length, 2, part);
    assert.ok(html.indexOf('>Under</text>') < html.indexOf('data-layer="cover"') && html.indexOf('data-layer="cover"') < html.indexOf('>Over</text>'));
    assert.match(html, /data-layer="cover"><g[^>]*><path fill="var\(--map-jr-\w+,#ff0000\)"/);
});
