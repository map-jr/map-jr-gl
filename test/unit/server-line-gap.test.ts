// Unit tests for the server render of `line-gap-width` (#3190): a line with a gap is hollow, and the gap of each feature is drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const line = (w: number, y: number) => ({type: 'Feature', properties: {w}, geometry: {type: 'LineString', coordinates: [[-1, y], [1, y]]}});
const data = {type: 'FeatureCollection', features: [line(2, 0), line(8, 1)]};
const render = async (gap: unknown) => {
    const seen: string[] = [], warn = console.warn;
    console.warn = (...a: unknown[]) => { seen.push(a.join(' ')); };
    try {
        const {svg} = await renderToSVG({
            style: {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'road', type: 'line', source: 'g', paint: {'line-color': '#0000ff', 'line-width': 2, 'line-gap-width': gap}}]} as any,
            center: [0, 0.5], zoom: 5, width: 200, height: 200,
            fetch: async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); },
        });
        return {svg, seen};
    } finally { console.warn = warn; }
};
// (The view is four tiles, so a value is written once for each tile that has the line.)
const uniq = (a: number[]) => [...new Set(a)].sort((x, y) => x - y);
// (The width of a mask is in path units: with the `precision` of 0.25 pixel of renderToSVG, a gap of 6 pixels is 24; #3668.)
const masks = (svg: string) => [...svg.matchAll(/<mask id="(m\d+)"[^>]*>.*?stroke-width="([^"]+)"/g)].map(m => [m[1], +m[2]] as const);
const strokes = (svg: string) => [...svg.matchAll(/stroke="#0000ff" stroke-width="([^"]+)"[^>]*mask="url\(#(m\d+)\)"/g)].map(m => [+m[1], m[2]] as const);

test('a line with a constant line-gap-width is a wide stroke with a mask of the gap, and has no warning', async () => {
    const {svg, seen} = await render(6);
    assert.deepEqual(seen, []);
    assert.deepEqual(uniq(masks(svg).map(m => m[1])), [24]);
    assert.deepEqual(uniq(strokes(svg).map(s => s[0])), [10]);
    assert.equal(strokes(svg)[0][1], masks(svg)[0][0]);
});

test('a line-gap-width of each feature gives each gap its own mask', async () => {
    const {svg, seen} = await render(['get', 'w']);
    assert.deepEqual(seen, []);
    assert.deepEqual(uniq(masks(svg).map(m => m[1])), [8, 32]);
    assert.deepEqual(uniq(strokes(svg).map(s => s[0])), [6, 12]);
});

test('a line without a gap has no mask', async () => {
    assert.equal(masks((await render(0)).svg).length, 0);
});
