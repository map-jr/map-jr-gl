// The server renderer gives the <image> of a sprite sheet the size of its PNG, not the size of the area that the icons
// of the JSON file reach, when it has the bytes of the PNG (inlineImages) (#3338).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG(); // 32 x 24 pixels
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify({box: {x: 24, y: 0, width: 8, height: 8, pixelRatio: 1}})) // the icons reach 32 x 8
    : String(url).endsWith('sprite.png') ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = {version: 8, sprite: 'https://example.test/sprite',
    sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'box'}}]};
const view = {center: [0, 0] as [number, number], zoom: 2, width: 100, height: 100, attribution: false as const, fetch, style};

test('an inlined sprite sheet has the size of its PNG', async () => {
    assert.match((await renderToSVG({...view, inlineImages: true})).svg, /<image id="sprite" xlink:href="data:image\/png;base64,[^"]+" width="32" height="24"\/>/);
});

test('a linked sprite sheet has no size, so that the browser takes the size of its PNG', async () => {
    assert.match((await renderToSVG(view)).svg, /<image id="sprite" xlink:href="https:\/\/example\.test\/sprite\.png"\/>/);
});
