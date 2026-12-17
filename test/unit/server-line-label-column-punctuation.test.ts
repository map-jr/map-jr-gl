// A line label that stands in a column draws the vertical form of its punctuation ("“" becomes "﹁"), as the map does
// (#4730), and along a level line the horizontal form. Before #4732 the server drew the horizontal form in a column, and
// drew no such label at all when no layer had `text-writing-mode`, because it placed the label before the part of
// vertical text had loaded.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const glyphs = (async () => new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = (coordinates: number[][]) => ({version: 8, sources: {l: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'LineString', coordinates}, properties: {}}}},
    layers: [{id: 's', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line-center', 'text-field': '“氣”到“身”', 'text-size': 16}}]});
const view = {center: [0, 0] as [number, number], zoom: 6, width: 300, height: 300, fetch: glyphs};
/** The text of each <text> of the SVG, without its <tspan> elements. */
const drawn = (svg: string) => [...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m => m[1].replace(/<[^>]*>/g, ''));

test('a line label in a column draws the vertical form of its punctuation, and the horizontal form along a level line (#4732)', async () => {
    const column = await renderToSVG({...view, style: style([[0, 3], [0, -3]])}), level = await renderToSVG({...view, style: style([[-3, 0], [3, 0]])});
    assert.ok(drawn(column.svg).length && drawn(column.svg).every(t => t === '﹁氣﹂到﹁身﹂'), column.svg);
    assert.ok(drawn(level.svg).length && drawn(level.svg).every(t => t === '“氣”到“身”'), level.svg);
});
