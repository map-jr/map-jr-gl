// A raster layer whose tiles have alpha shows no dark line where tiles or the triangles of their cells overlap (#3633, #3578).
// A raster tile reaches a pixel under its neighbors, and the clips of the triangles of a tilted tile overlap: a tile with alpha
// drew those parts twice. Its tiles now meet edge to edge in a flat view, and elsewhere the server draws them into one image of
// the view, as for a hillshade (#3637).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG, renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG} from '../png.mjs';

// Gray 80 at alpha 0.4 over white is 255 - 0.4 * (255 - 80) = 185.
const tile: Uint8Array = rgbaPNG(256, 256, () => [80, 80, 80, 102]), expected = 185;
// An elevation tile (terrarium) of a plane that rises 0.3 m a meter to the east.
const plane = (z: number, x: number) => rgbaPNG(64, 64, (i: number) => {
    const e = 1000 + 0.3 * ((x * 64 + i + 0.5) / 64 / 2 ** z - 0.52) * 40075016 + 32768;
    return [Math.floor(e / 256), Math.floor(e) % 256, Math.round(e % 1 * 256) % 256, 255];
});
const fetch = (async (url: string) => {
    const [z, x] = /(\d+)\/(\d+)\/\d+\.png/.exec(url)!.slice(1).map(Number);
    return new Response(url.includes('dem.test') ? plane(z, x) : tile, {headers: {'content-type': 'image/png'}});
}) as unknown as typeof globalThis.fetch;
const dem = {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12};
const options = (view: object, terrain = false) => ({center: [10.3, 20.2] as [number, number], zoom: 3.3, width: 300, height: 200, fetch, ...view,
    style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}, ...terrain ? {dem} : {}}, ...terrain ? {terrain: {source: 'dem', exaggeration: 0.2}} : {},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r'}]}});
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

for (const [name, view, terrain] of [['flat', {}, false], ['turned', {bearing: 20}, false], ['tilted', {pitch: 50, bearing: 20}, false], ['3D terrain', {pitch: 40, bearing: 15}, true]] as const) {
    test(`svg: a raster layer with alpha in a ${name} view has no darker pixels where tiles overlap`, async () => {
        const px = (await renderToImage({...options(view, terrain), rasteriser: raw, format: 'png'})).image;
        let inside = 0, dark = 0;
        for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 250) continue;
            inside++;
            if (px[i] < expected - 3) dark++;
        }
        assert.ok(inside > 300 * 200 * 0.5, `${inside} pixels show the tiles`);
        assert.equal(dark, 0, `${dark} pixels are darker than the gray of one tile`);
    });
}

test('svg: a tilted raster layer with alpha is one image of the view in its color matrix, and an opaque one is drawn in cells', async () => {
    const {svg} = await renderToSVG({...options({pitch: 50}), inlineImages: true, style: {...options({}).style, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-opacity': 0.5}}]}});
    assert.match(svg, /<g filter="url\(#f0\)"><image xlink:href="data:image\/png;base64,[^"]+" width="300" height="\d+" x="0" y="\d+" preserveAspectRatio="none"\/><\/g>/);
    assert.doesNotMatch(svg, /clip-path="url\(#t0/);
    const opaque = (async () => new Response(rgbaPNG(256, 256, () => [80, 80, 80, 255]), {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
    assert.match((await renderToSVG({...options({pitch: 50}), inlineImages: true, fetch: opaque})).svg, /clip-path="url\(#t0/);
});

// The number of pixels that show the tiles darker than the gray of one tile with alpha.
const darkPixels = (px: Uint8Array) => { let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] <= 250 && px[i] < expected - 3) n++; return n; };
const tilted = {pitch: 50, bearing: 20};

test('svg: a tilted raster layer whose first tile with an alpha header is opaque has no dark lines where tiles overlap (#3731)', async () => {
    // The tiles of an even column are RGBA without alpha, in the gray that the tile with alpha gives over white.
    const opaque = rgbaPNG(256, 256, () => [expected, expected, expected, 255]);
    const mixed = (async (url: string) => new Response(Number(/\/(\d+)\/\d+\.png/.exec(url)![1]) % 2 ? tile : opaque, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
    const px = (await renderToImage({...options(tilted), fetch: mixed, rasteriser: raw, format: 'png'})).image;
    assert.equal(darkPixels(px), 0, 'no pixel is darker than the gray of one tile');
});

test('svg: a tile that the built-in decoder cannot read has no dark lines when decodeImage reads it (#3731)', async () => {
    // A palette PNG with a chunk tRNS: the header allows alpha, and the built-in decoder reads only 8-bit RGB(A).
    const palette = Uint8Array.from(tile);
    palette[25] = 3;
    const bytes = new Uint8Array(palette.length + 13);
    bytes.set(palette.subarray(0, 33)); bytes.set([0, 0, 0, 1, 0x74, 0x52, 0x4e, 0x53, 0, 0, 0, 0, 0], 33); bytes.set(palette.subarray(33), 46);
    const fetch = (async () => new Response(bytes, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
    const decodeImage = () => ({width: 256, height: 256, data: Uint8Array.from({length: 256 * 256 * 4}, (_, i) => [80, 80, 80, 102][i & 3])});
    const base = {...options(tilted), fetch, rasteriser: raw, format: 'png'} as const;
    const px = (await renderToImage({...base, decodeImage})).image;
    assert.ok(px.some((v, i) => i % 4 === 0 && v === expected), 'the tiles show');
    assert.equal(darkPixels(px), 0, 'no pixel is darker than the gray of one tile');
    // Without a decoder the tiles keep their alpha flag (#3765): the SVG does not pad their images, so that they do not overlap.
    const unread = (await renderToSVG({...options(tilted), fetch, inlineImages: true})).svg;
    const opaque = (async () => new Response(rgbaPNG(256, 256, () => [80, 80, 80, 255]), {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
    const flat = (await renderToSVG({...options(tilted), fetch: opaque, inlineImages: true})).svg;
    assert.match(unread, /<image id="r\d+" xlink:href="[^"]*" width="2048" height="2048"/, 'the image of a tile with alpha ends at its tile');
    assert.doesNotMatch(flat, /<image id="r\d+" xlink:href="[^"]*" width="2048" height="2048"/, 'an opaque tile reaches under its neighbors');
});
