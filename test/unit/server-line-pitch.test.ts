// Unit test for the width of a line in a view with pitch in the server render (#3427): the map widens a line on the ground, so
// the view foreshortens it across the line. A line across the view at pitch 60 is narrower on the screen than its line-width,
// and a line without pitch keeps its line-width.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

const line = (coordinates: number[][]) => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}});
const render = async (pitch: number, coordinates: number[][]) => (await renderToSVG({
    style: {version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [line(coordinates)]}}},
        layers: [{id: 'road', type: 'line', source: 'g', paint: {'line-color': '#0000ff', 'line-width': 4}}]} as any,
    center: [0, 0], zoom: 10, pitch, width: 600, height: 400,
    fetch: async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); },
})).svg;
const widths = (svg: string) => {
    const w = [...svg.matchAll(/stroke="#0000ff" stroke-width="([^"]+)"/g)].map(m => +m[1]);
    assert.ok(w.length > 0, 'the line has a path');
    return w;
};

test('a line across a view of pitch 60 is as wide on the screen as the map draws it on the ground (#3427)', async () => {
    // The map draws the line 4 pixels wide on the ground, at the scale of the center, so that the view foreshortens it by k
    // (the distance between its two edges, projected, over 4). Its soft edge is one pixel of the screen that reaches half a
    // pixel of the ground out, which makes it (4 + 1) * k - 1 pixels wide: 1.5 at pitch 60, where the map measured 1.47 (#3427).
    const tr = new Transform();
    tr.width = 600; tr.height = 400; tr.set([0, 0], 10, 0, 60);
    const d = 2 * 360 / tr.worldSize, k = Math.abs(tr.project(0, d)[1] - tr.project(0, -d)[1]) / 4, expected = 5 * k - 1;
    assert.ok(Math.abs(expected - 1.5) < 0.05, `the map draws ${expected}`);
    for (const w of widths(await render(60, [[-0.5, 0], [0.5, 0]]))) assert.ok(Math.abs(w - expected) < 0.2, `a stroke of ${w} px, where the map draws ${expected} px`);
});

test('a line along a view of pitch 60 keeps about its width at the center (#3427)', async () => {
    for (const w of widths(await render(60, [[0, -0.02], [0, 0.02]]))) assert.ok(w > 3 && w < 6, `a stroke of ${w} px`);
});

test('a line without pitch keeps its line-width (#3427)', async () => {
    for (const w of widths(await render(0, [[-0.5, 0], [0.5, 0]]))) assert.equal(w, 4);
});
