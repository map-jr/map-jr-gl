// The server renderer finds an image of the sprite only by a name that the sprite has, as the map does: a name such as
// `constructor` or `toString` is a missing image, not a function of the prototype that gives NaN in the SVG (#4073).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG();
const fetch = (async (url: string) => /sprite\.json$/.test(String(url))
    ? new Response(JSON.stringify({box: {x: 8, y: 4, width: 16, height: 16, pixelRatio: 1}}))
    : /sprite\.png$/.test(String(url)) ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;

test('an image named after a member of Object.prototype (icon, pattern, image in text) draws nothing and has no NaN', async () => {
    for (const name of ['constructor', 'toString', '__proto__']) {
        const {svg} = await renderToSVG({
            center: [0, 0], zoom: 2, width: 300, height: 100, fetch,
            style: {version: 8, sprite: 'https://example.test/sprite',
                sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: [
                    {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}},
                    {type: 'Feature', geometry: {type: 'Polygon', coordinates: [[[-20, -20], [20, -20], [20, 20], [-20, 20], [-20, -20]]]}, properties: {}}]}}},
                layers: [
                    {id: 'f', type: 'fill', source: 'p', paint: {'fill-pattern': name}},
                    {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': name, 'text-field': ['format', 'a ', {}, ['image', name], {}, ' b', {}]}}]},
        });
        assert.ok(!svg.includes('NaN'), `${name}: the SVG has no NaN`);
        assert.ok(!svg.includes('href="#sprite"'), `${name}: no part of the sprite is drawn`);
    }
});
