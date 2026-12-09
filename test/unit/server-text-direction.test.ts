// A line of a right-to-left paragraph is written with `direction="rtl"`, so that a Latin word in it takes the place that
// the map gives it ("مكتبة lines" shows "lines" on the left), and a line of a left-to-right paragraph has no direction (#3464).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const glyphs = (async () => new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = (text: string) => ({version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'text-field': text, 'text-size': 16, 'text-max-width': 9}}]});
const view = {center: [0, 0] as [number, number], zoom: 2, width: 300, height: 200, attribution: false as const, fetch: glyphs};
const texts = (svg: string) => [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(m => [m[2], /direction="rtl"/.test(m[1])]);

test('each line of a right-to-left paragraph is written from right to left (#3464)', async () => {
    // (The second line starts with a Latin word, and it keeps the direction of its paragraph. A new paragraph takes the direction of its first letter.)
    const {svg} = await renderToSVG({...view, style: style('المكتب الرئيسي Main Office شارع النيل\nMain شارع')});
    assert.deepEqual(texts(svg), [['المكتب الرئيسي Main', true], ['Office شارع النيل', true], ['Main شارع', false]], svg);
});

