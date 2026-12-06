// Unit test for the server render of a line narrower than a pixel (#3334): its width gives its coverage once, from the
// stroke width, and not a second time from the opacity.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-1, 0], [1, 0]]}}]};
const render = async (paint: Record<string, unknown>) => (await renderToSVG({
    style: {version: 8, sources: {g: {type: 'geojson', data}}, layers: [{id: 'road', type: 'line', source: 'g', paint: {'line-color': '#0000ff', ...paint}}]} as any,
    center: [0, 0], zoom: 5, width: 200, height: 200,
    fetch: async (url: any): Promise<Response> => { throw new Error(`no request expected: ${url}`); },
})).svg;
// The stroke width and the opacity of the paths of the line, and the opacity of the group of its layer.
const look = (svg: string) => {
    const layer = /<g data-layer="road"[^>]*>/.exec(svg)?.[0] ?? '', group = +(/ opacity="([^"]+)"/.exec(layer)?.[1] ?? 1);
    const paths = [...svg.matchAll(/<path stroke="#0000ff" stroke-width="([^"]+)"([^>]*)/g)];
    assert.ok(paths.length > 0, 'the line has a path');
    return paths.map(m => ({width: +m[1], opacity: group * +(/stroke-opacity="([^"]+)"/.exec(m[2])?.[1] ?? 1)}));
};

test('a line of line-width 0.4 is a stroke of 0.4 px at full opacity', async () => {
    for (const p of look(await render({'line-width': 0.4}))) assert.deepEqual(p, {width: 0.4, opacity: 1});
});

test('a line of line-width 0.4 and line-opacity 0.5 keeps the opacity of the style', async () => {
    for (const p of look(await render({'line-width': 0.4, 'line-opacity': 0.5}))) assert.deepEqual(p, {width: 0.4, opacity: 0.5});
});

test('a hollow line of line-width 0.4 keeps the opacity of the style', async () => {
    for (const p of look(await render({'line-width': 0.4, 'line-gap-width': 4}))) assert.deepEqual(p, {width: 4.8, opacity: 1});
});
