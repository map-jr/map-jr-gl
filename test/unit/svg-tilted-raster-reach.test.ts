// A tilted raster layer shows no lighter line along the edges of its tiles (#3408). The image of a tilted tile reached past
// its right and bottom edge only, and the anti-aliased left and top edge of the next tile let the white background show
// through a dashed line 1 or 2 levels lighter than the tiles (7 and 29 pixels in these views before the fix).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {solidPNG} from '../png.mjs';

const tile: Uint8Array = solidPNG(256, [80, 80, 80]);
const fetch = (async () => new Response(tile, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

for (const view of [{center: [10.3, 20.2], zoom: 3.3, pitch: 50, bearing: 20}, {center: [-120, 50], zoom: 7.8, pitch: 65, bearing: 33}] as const) {
    test(`svg: a raster layer at pitch ${view.pitch} has no pixel lighter than its tiles along their edges`, async () => {
        const {image} = await renderToImage({...view, center: [...view.center], width: 300, height: 200, fetch, rasteriser: raw, format: 'png',
            style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
                layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r'}]}});
        // Every pixel shows a tile (gray 80); a pixel between 80 and the white of the background is part of a line.
        let tiles = 0, lighter = 0;
        for (let i = 0; i < image.length; i += 4) {
            if (image[i] <= 80) tiles++;
            else if (image[i] < 250) lighter++;
        }
        assert.ok(tiles > 300 * 200 * 0.9, `${tiles} pixels show the tiles`);
        assert.equal(lighter, 0, `${lighter} pixels are lighter than the tiles`);
    });
}
