// A hillshade on 3D terrain shows no line along the cells of the terrain grid (#3567). Each cell is two triangles, and the
// images of a hillshade have alpha: clips that overlap drew each edge twice and darker, and clips that meet edge to edge let
// the background show through a light line. The ground here is a plane, so the hillshade has one shade everywhere.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG, renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG} from '../png.mjs';

// An elevation tile (terrarium) of a plane that rises 0.3 m a meter to the east and 0.2 m a meter to the south.
const plane = (z: number, x: number, y: number) => rgbaPNG(64, 64, (i: number, j: number) => {
    const e = 1000 + (0.3 * ((x * 64 + i + 0.5) / 64 / 2 ** z - 0.52) + 0.2 * ((y * 64 + j + 0.5) / 64 / 2 ** z - 0.35)) * 40075016 + 32768;
    return [Math.floor(e / 256), Math.floor(e) % 256, Math.round(e % 1 * 256) % 256, 255];
});
const fetch = (async (url: string) => {
    const [z, x, y] = /(\d+)\/(\d+)\/(\d+)\.png/.exec(url)!.slice(1).map(Number);
    return new Response(plane(z, x, y), {headers: {'content-type': 'image/png'}});
}) as unknown as typeof globalThis.fetch;
const options = {center: [7.2, 46] as [number, number], zoom: 11, pitch: 40, bearing: 15, width: 400, height: 300, fetch,
    style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'h', type: 'hillshade', source: 'dem'}],
        terrain: {source: 'dem', exaggeration: 0.2}}};
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

test('svg: a hillshade on 3D terrain has no lighter or darker line along the cells of the terrain grid', async () => {
    const px = (await renderToImage({...options, rasteriser: raw, format: 'png'})).image, w = options.width, h = options.height;
    const g = (x: number, y: number) => px[(y * w + x) * 4];
    // A pixel of a line is lighter or darker than both pixels 3 px away on either side along x or along y. (The edge of the
    // ground at the top left of the view is a step, not a line.)
    let shaded = 0, lines = 0;
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
        const v = g(x, y);
        if (v < 250) shaded++;
        const step = Math.max(Math.min(g(x - 3, y) - v, g(x + 3, y) - v), Math.min(g(x, y - 3) - v, g(x, y + 3) - v),
            Math.min(v - g(x - 3, y), v - g(x + 3, y)), Math.min(v - g(x, y - 3), v - g(x, y + 3)));
        if (step > 2) lines++;
    }
    assert.ok(shaded > w * h * 0.9, `${shaded} pixels show the hillshade`);
    // (With clips that overlap, about 16000 pixels were on a line; edge to edge, about 7000.)
    assert.ok(lines < 600, `${lines} pixels are on a line`);
    const {svg} = await renderToSVG(options);
    assert.match(svg, /<mask id="tm0"[^>]*><path shape-rendering="crispEdges"/);
});
