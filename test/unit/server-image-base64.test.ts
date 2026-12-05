// The `data:` URL of an embedded raster tile has the bytes of the tile in base64, for each length and each byte value (#3354).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const style = {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 0}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};

test('an embedded raster tile is the base64 of its bytes, with its content type (#3354)', async () => {
    // Lengths with each remainder of 3, and one of 100 000 bytes with every byte value.
    for (const length of [1, 2, 3, 4, 5, 100_000]) {
        const bytes = Uint8Array.from({length}, (_, i) => (i * 7 + 13) % 256);
        const fetch = (async () => new Response(bytes, {headers: {'content-type': 'image/webp'}})) as typeof globalThis.fetch;
        const {svg} = await renderToSVG({style, center: [0, 0], zoom: 0, width: 256, height: 256, inlineImages: true, fetch});
        const href = /href="(data:[^"]*)"/.exec(svg)?.[1];
        assert.equal(href, 'data:image/webp;base64,' + Buffer.from(bytes).toString('base64'), `${length} bytes`);
    }
});
