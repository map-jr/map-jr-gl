// In a tilted view, a cell of a raster tile that reaches past the near plane is cut into smaller cells, and those in front of it
// are drawn (#3677). The cells of a tile of zoom 10 at zoom 14 are screens wide, and each reached past the near plane, so the view
// showed no raster at all from pitch 20 on (drawn with Takumi, measured: 0% of the lower half).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG} from '../png.mjs';

const red = rgbaPNG(256, 256, () => [255, 0, 0, 255]), flat = rgbaPNG(64, 64, () => [128, 0, 0, 255]);
const fetch = (async (url: string) => new Response(url.includes('dem') ? flat : red, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

/** The share of the pixels of the lower half of the view that show the raster, and the pixels of the whole view that show the white background. */
async function shares(terrain: boolean) {
    const sources = {r: {type: 'raster', tiles: ['https://r.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 10}, dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256}};
    const style = {version: 8, sources, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r'}], ...terrain ? {terrain: {source: 'dem'}} : {}};
    const w = 300, h = 200, px = (await renderToImage({center: [7.2, 46], zoom: 14, pitch: 45, bearing: 15, width: w, height: h, style, fetch, format: 'png', rasteriser: raw} as any)).image;
    let lower = 0, light = 0;
    for (let i = 0; i < w * h; i++) {
        if (px[i * 4 + 1] > 40) light++;
        else if (i >= w * h / 2 && px[i * 4] > 200) lower++;
    }
    return {lower: lower / (w * h / 2), light};
}

test('svg: in a tilted view over an overzoomed raster tile, the raster reaches the bottom of the view, with no line of the background (#3677)', async () => {
    const {lower, light} = await shares(false);
    assert.ok(lower > 0.99, `${(lower * 100).toFixed(1)}% of the lower half shows the raster`);
    assert.equal(light, 0, 'pixels of the background show between the cells');
});

test('svg: on 3D terrain, the cells of an overzoomed raster tile that reach past the near plane are cut and drawn (#3677)', async () => {
    const {lower, light} = await shares(true);
    assert.ok(lower > 0.99, `${(lower * 100).toFixed(1)}% of the lower half shows the raster`);
    assert.equal(light, 0, 'pixels of the background show between the cells');
});
