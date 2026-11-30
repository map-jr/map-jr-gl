// A `fill-outline-color` that depends on the feature gives each polygon in the SVG of the server renderer its own outline
// (#2735), as the map does (#2721). A `fill-opacity` of each feature reaches the outline too.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const square = (c: string, x: number) => ({type: 'Feature', properties: {c, o: x < 0 ? 1 : 0.5}, geometry: {type: 'Polygon', coordinates: [[[x, 10], [x + 30, 10], [x + 30, 40], [x, 40], [x, 10]]]}});
const svgOf = async (paint: Record<string, unknown>) => (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 300, style: {version: 8,
    sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [square('#ff0000', -60), square('#0000ff', 20)]}}},
    layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#00ff00', ...paint}}]}} as any)).svg;

test('svg: a fill-outline-color of each feature gives each polygon its own stroke', async () => {
    const svg = await svgOf({'fill-outline-color': ['get', 'c']});
    assert.match(svg, /stroke="#ff0000"/, 'the outline of the first feature: ' + svg);
    assert.match(svg, /stroke="#0000ff"/, 'the outline of the second feature: ' + svg);
});

test('svg: a fill-outline-color with a fallback (coalesce) gives the color of the feature, not the fallback', async () => {
    const svg = await svgOf({'fill-outline-color': ['coalesce', ['get', 'c'], '#123456']});
    assert.match(svg, /stroke="#ff0000"/);
    assert.match(svg, /stroke="#0000ff"/);
    assert.doesNotMatch(svg, /#123456/);
});

test('svg: a fill-outline-color of each feature draws also when the fill itself is transparent', async () => {
    const svg = await svgOf({'fill-color': 'rgba(0,0,0,0)', 'fill-outline-color': ['get', 'c']});
    assert.match(svg, /stroke="#ff0000"/);
    assert.match(svg, /stroke="#0000ff"/);
});

test('svg: a fill-opacity of each feature reaches the outline', async () => {
    const svg = await svgOf({'fill-outline-color': '#000000', 'fill-opacity': ['get', 'o']});
    assert.match(svg, /stroke="#000000"[^>]*stroke-opacity="0.5"/, svg);
});

test('svg: a constant fill-outline-color is unchanged', async () => {
    const svg = await svgOf({'fill-outline-color': '#112233'});
    assert.match(svg, /stroke="#112233"/);
});
