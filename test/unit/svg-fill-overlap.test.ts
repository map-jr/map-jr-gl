// Translucent polygons of one fill layer darken where they overlap in the SVG of the server renderer, as the map blends
// each feature (#3311): each feature has a path of its own instead of one path for all.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const square = (r: number) => ({type: 'Polygon', coordinates: [[[-r, -r], [-r, r], [r, r], [r, -r], [-r, -r]]]});
const svgOf = async (opacity: number) => (await renderToSVG({center: [0, 0], zoom: 0, width: 200, height: 200, style: {version: 8,
    sources: {g: {type: 'geojson', data: {type: 'GeometryCollection', geometries: [square(20), square(25)]}}},
    layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': 'blue', 'fill-opacity': opacity}}]}} as any)).svg;

test('svg: translucent overlapping polygons of a fill have a path each', async () => {
    const svg = await svgOf(0.5);
    assert.equal(svg.match(/<path fill="#0000ff"/g)?.length, 2, svg);
    assert.doesNotMatch(svg, /\n\d/, 'the key suffix stays out of the SVG');
});

test('svg: opaque polygons of a fill still share one path', async () => {
    assert.equal((await svgOf(1)).match(/<path fill="#0000ff"/g)?.length, 1);
});
