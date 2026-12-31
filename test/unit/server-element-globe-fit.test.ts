// `renderElement` with `initialView.bounds` on a globe writes the camera of the fit on the globe, at which the map starts,
// and not that of the flat fit (#5993). The numbers are those of MapLibre GL JS 6.23, as in fit-drawn.test.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderElement, renderToSVG} from '../../src/server.ts';

const dots = {type: 'FeatureCollection', features: [[0, 50], [-30, 60], [30, 60]].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))};
const style = (projection?: unknown) => ({version: 8, ...(projection ? {projection: {type: projection}} : {}), sources: {dots: {type: 'geojson', data: dots}},
    layers: [{id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 3, 'circle-color': '#0f0'}}]});
const size = {width: 1000, height: 640};
const cameraOf = (html: string) => [...html.match(/ center="([^"]*)"/)![1].split(','), html.match(/ zoom="([^"]*)"/)![1]].map(Number);
const circles = (svg: string) => [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => [+m[1], +m[2]]);
const element = async (description: object) => renderElement({attribution: false, ...description} as any, size);
const same = (a: number[], b: number[], what: string) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-3), `${what}: ${a} and ${b}`);

test('the element of a globe has the camera of the map, also with padding and a bearing (#5993)', async () => {
    for (const [bounds, fitPadding, bearing, camera] of [
        [[-170, 10, 170, 50], 0, 0, [0, 68.9469, 0.9879]],
        [[-100, 20, -33, 60], 0, 60, [-73.4735, 39.6593, 2.7312]],
        [[5, 45, 5.5, 45.4], 20, 0, [5.25, 45.2001, 9.5377]],
    ] as [number[], number, number, number[]][]) {
        const html = await element({style: style('globe'), initialView: {bounds, fitPadding, bearing}});
        same(cameraOf(html), camera, `${bounds}`);
        // The first view draws the camera of the fit, as a render with "bounds" does, in both color schemes.
        const {svg} = await renderToSVG({style: style('globe') as any, bounds: bounds as any, padding: fitPadding, bearing, ...size});
        assert.deepEqual(circles(html), circles(svg), `${bounds}`);
    }
    const auto = await element({style: style('globe'), colorScheme: 'auto', initialView: {bounds: [-170, 10, 170, 50]}});
    same(cameraOf(auto), [0, 68.9469, 0.9879], 'with the color scheme "auto"');
});

test('the projection of the description, and fitMaxZoom (#5993)', async () => {
    const html = await element({style: style(), projection: {type: 'globe'}, initialView: {bounds: [-170, 10, 170, 50]}});
    same(cameraOf(html), [0, 68.9469, 0.9879], 'the projection of the description');
    assert.ok(cameraOf(await element({style: style('globe'), initialView: {bounds: [5, 45, 5.5, 45.4], fitMaxZoom: 4}}))[2] <= 4.000001);
});

test('the flat map, and a globe that draws Mercator at the zoom of the fit, keep the flat fit (#5993)', async () => {
    const view = {bounds: [5, 45, 5.01, 45.01], fitPadding: 20};
    const flat = await element({style: style(), initialView: view});
    for (const projection of ['mercator', 'globe', 'equal-earth']) {
        assert.deepEqual(cameraOf(await element({style: style(projection), initialView: view})), cameraOf(flat), projection);
    }
    same(cameraOf(await element({style: style(), initialView: {bounds: [-170, 10, 170, 50]}})), [0, 32.1467, Math.log2(1000 / (512 * 340 / 360))], 'the flat map');
});

test('a render that fails after the fit still gives the camera of the globe (#5993)', async t => {
    t.mock.method(console, 'error', () => {});
    const failing = {version: 8, projection: {type: 'globe'}, sources: {v: {type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}']}},
        layers: [{id: 'v', type: 'fill', source: 'v', 'source-layer': 'v'}]};
    const html = await renderElement({style: failing, initialView: {bounds: [-170, 10, 170, 50]}} as any, {...size, fetch: async () => new Response('', {status: 500})});
    assert.doesNotMatch(html, /<svg/);
    same(cameraOf(html), [0, 68.9469, 0.9879], 'without a first view');
});
