// A paint value of the zoom and the feature moves toward its value at the next zoom between tile levels in the SVG of the
// server renderer, as in the map and in MapLibre GL JS (#2920).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const zoomed = (a: string, b: string) => ['interpolate', ['linear'], ['zoom'], 5, ['to-number', ['get', a]], 6, ['to-number', ['get', b]]];
const colored = (a: string, b: string) => ['interpolate', ['linear'], ['zoom'], 5, ['to-color', ['get', a]], 6, ['to-color', ['get', b]]];
const svgOf = async (type: string, geometry: unknown, paint: Record<string, unknown>, zoom: number) => (await renderToSVG({center: [0, 0], zoom, width: 200, height: 100, style: {version: 8,
    sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {a: '#ff0000', b: '#0000ff', wa: 4, wb: 20}, geometry}}},
    layers: [{id: 'l', type, source: 'p', paint}]}} as any)).svg;
const line = {type: 'LineString', coordinates: [[-10, 0], [10, 0]]}, point = {type: 'Point', coordinates: [0, 0]};

test('svg: a line-color of the zoom and the feature blends toward the next zoom', async () => {
    for (const [zoom, want] of [[5, '#ff0000'], [5.5, '#800080'], [5.99, '#0300fc']] as const) {
        const svg = await svgOf('line', line, {'line-width': 20, 'line-color': colored('a', 'b')}, zoom);
        assert.match(svg, new RegExp(`stroke="${want}"`), `zoom ${zoom}: ${svg}`);
    }
});

test('svg: a line-width of the zoom and the feature blends toward the next zoom', async () => {
    const svg = await svgOf('line', line, {'line-color': '#000000', 'line-width': zoomed('wa', 'wb')}, 5.5);
    assert.match(svg, /stroke-width="12"/, svg);
});

test('svg: a circle-radius and a circle-color of the zoom and the feature blend toward the next zoom', async () => {
    const svg = await svgOf('circle', point, {'circle-radius': zoomed('wa', 'wb'), 'circle-color': colored('a', 'b')}, 5.5);
    assert.match(svg, /r="12"/, svg);
    assert.match(svg, /fill="#800080"/, svg);
});

test('svg: a fill-outline-color of the zoom and the feature blends toward the next zoom', async () => {
    const polygon = {type: 'Polygon', coordinates: [[[-10, -5], [10, -5], [10, 5], [-10, 5], [-10, -5]]]};
    const svg = await svgOf('fill', polygon, {'fill-color': '#00ff00', 'fill-outline-color': colored('a', 'b')}, 5.5);
    assert.match(svg, /stroke="#800080"/, svg);
});

test('svg: a circle-stroke-color of the feature is the color of the stroke (#2929)', async () => {
    const svg = await svgOf('circle', point, {'circle-radius': 5, 'circle-color': '#00ff00', 'circle-stroke-width': 2, 'circle-stroke-color': ['get', 'a']}, 5);
    assert.match(svg, /stroke="#ff0000"/, svg);
});

test('svg: a circle-stroke-width and a circle-stroke-opacity of the feature are those of the stroke (#2929)', async () => {
    const svg = await svgOf('circle', point, {'circle-radius': 5, 'circle-stroke-color': '#000000', 'circle-stroke-width': ['get', 'wa'], 'circle-stroke-opacity': ['/', ['get', 'wa'], 8]}, 5);
    assert.match(svg, /r="7"/, svg);
    assert.match(svg, /stroke-width="4"/, svg);
    assert.match(svg, /stroke-opacity="0.5"/, svg);
});

test('svg: a circle-stroke-color, a circle-stroke-width and a circle-stroke-opacity of the zoom and the feature blend toward the next zoom (#2929)', async () => {
    const svg = await svgOf('circle', point, {'circle-radius': 5, 'circle-stroke-color': colored('a', 'b'), 'circle-stroke-width': zoomed('wa', 'wb'), 'circle-stroke-opacity': 0.5}, 5.5);
    assert.match(svg, /stroke="#800080"/, svg);
    assert.match(svg, /stroke-width="12"/, svg);
    assert.match(svg, /stroke-opacity="0.5"/, svg);
});
