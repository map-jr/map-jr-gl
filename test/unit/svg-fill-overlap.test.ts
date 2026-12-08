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

test('svg: translucent fill polygons that do not overlap share one path, and only the overlapping ones have their own', async () => {
    const box = (x: number, y: number, r: number) => ({type: 'Polygon', coordinates: [[[x - r, y - r], [x - r, y + r], [x + r, y + r], [x + r, y - r], [x - r, y - r]]]});
    const apart = [];
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) apart.push(box(-90 + i * 6, -50 + j * 6, 2));
    const svg = (await renderToSVG({center: [0, 0], zoom: 0, width: 400, height: 400, style: {version: 8,
        sources: {g: {type: 'geojson', data: {type: 'GeometryCollection', geometries: [...apart, box(60, 0, 10), box(65, 5, 10)]}}},
        layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': 'blue', 'fill-opacity': 0.5}}]}} as any)).svg;
    assert.equal(svg.match(/<path fill="#0000ff"/g)?.length, 3, 'one shared path and two of their own: ' + svg.slice(0, 2000));
});

test('svg: overlapping translucent fill extrusions share one path, as the map draws each pixel of the layer once', async () => {
    const svg = (await renderToSVG({center: [0, 0], zoom: 0, width: 200, height: 200, style: {version: 8,
        sources: {g: {type: 'geojson', data: {type: 'GeometryCollection', geometries: [square(20), square(25)]}}},
        layers: [{id: 'e', type: 'fill-extrusion', source: 'g', paint: {'fill-extrusion-color': 'blue', 'fill-extrusion-opacity': 0.5}}]}} as any)).svg;
    assert.equal(svg.match(/<path fill="#0000ff"/g)?.length, 1, svg);
});

test('svg: opaque polygons of a fill still share one path', async () => {
    assert.equal((await svgOf(1)).match(/<path fill="#0000ff"/g)?.length, 1);
});

test('svg: translucent fill polygons that overlap in a chain share paths by sets in which none overlap (#3629)', async () => {
    const box = (x: number, r: number) => ({type: 'Polygon', coordinates: [[[x - r, -r], [x - r, r], [x + r, r], [x + r, -r], [x - r, -r]]]});
    // Ten boxes in a row, each overlapping the next: two sets (even and odd) are enough.
    const svg = (await renderToSVG({center: [0, 0], zoom: 0, width: 400, height: 400, style: {version: 8,
        sources: {g: {type: 'geojson', data: {type: 'GeometryCollection', geometries: Array.from({length: 10}, (_, i) => box(-90 + i * 10, 6))}}},
        layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': 'blue', 'fill-opacity': 0.5}}]}} as any)).svg;
    assert.equal(svg.match(/<path fill="#0000ff"/g)?.length, 2, svg.slice(0, 2000));
});
