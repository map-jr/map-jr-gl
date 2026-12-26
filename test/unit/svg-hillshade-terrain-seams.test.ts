// A hillshade on 3D terrain, in a tilted view and on the globe is one image of the view, which the server draws (#3637), and
// it shows no line along the cells of its tiles. Each cell was two triangles, and the images of a hillshade have alpha: clips
// that overlap drew each edge twice and darker (#3579), clips that met edge to edge let the background show through a light
// line, and the mask of each triangle that closed those lines (#3567) took Takumi seconds and left light lines in Chromium with
// a GPU (#3632). The ground here is a plane, so the hillshade has one shade everywhere.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG, renderToImage, renderFirstView} from '../../src/server.ts';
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
const dem = {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12};
const layers = [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'h', type: 'hillshade', source: 'dem'}];
const options = {center: [7.2, 46] as [number, number], zoom: 11, pitch: 40, bearing: 15, width: 400, height: 300, fetch,
    style: {version: 8, sources: {dem}, layers, terrain: {source: 'dem', exaggeration: 0.2}}};
const tilted = {...options, pitch: 50, style: {version: 8, sources: {dem}, layers}};
const globe = {...options, zoom: 3, pitch: 30, bearing: 0, style: {version: 8, projection: {type: 'globe'}, sources: {dem}, layers}};
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

/**
 * The pixels of a render in Takumi that are on a line: lighter or darker than both pixels 3 px away on either side along x or
 * along y. `dark` counts the shaded pixels darker than the most common shade by more than 2. (The edge of the ground at the
 * top left of the view on terrain is a step, not a line.)
 */
async function lines(o: typeof options) {
    const px = (await renderToImage({...o, rasteriser: raw, format: 'png'} as any)).image, w = o.width, h = o.height;
    const g = (x: number, y: number) => px[(y * w + x) * 4];
    const hist = new Map<number, number>();
    for (let i = 0; i < px.length; i += 4) if (px[i] < 250) hist.set(px[i], (hist.get(px[i]) ?? 0) + 1);
    const mode = [...hist].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
    let shaded = 0, lines = 0, dark = 0;
    for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) {
        const v = g(x, y);
        if (v >= 250) continue;
        shaded++;
        if (v < mode - 2 && ![g(x - 3, y), g(x + 3, y), g(x, y - 3), g(x, y + 3)].some(n => n >= 250)) dark++;
        const step = Math.max(Math.min(g(x - 3, y) - v, g(x + 3, y) - v), Math.min(g(x, y - 3) - v, g(x, y + 3) - v),
            Math.min(v - g(x - 3, y), v - g(x + 3, y)), Math.min(v - g(x, y - 3), v - g(x, y + 3)));
        if (step > 2) lines++;
    }
    return {shaded, lines, dark, w, h};
}

/** The images and the masks of the SVG, and the images of the hillshade (those in the body, which a rasterizer draws once each). */
async function parts(o: typeof options) {
    const {svg} = await renderToSVG(o as any);
    return {images: svg.match(/<image /g)?.length ?? 0, uses: svg.match(/<use /g)?.length ?? 0, masks: svg.match(/ mask="/g)?.length ?? 0, view: [...svg.matchAll(/<image xlink:href="data:image\/png;base64,[^"]+" width="(\d+)" height="(\d+)"/g)].map(m => `${m[1]} by ${m[2]}`)};
}

test('svg: a hillshade on 3D terrain is one image of the view, with no line along the cells of the terrain grid', async () => {
    const {shaded, lines: n, w, h} = await lines(options);
    assert.ok(shaded > w * h * 0.9, `${shaded} pixels show the hillshade`);
    // (With clips that overlap, about 16000 pixels were on a line; edge to edge, about 7000; with a mask on each triangle, about
    // 360, along the edges of the tiles, where the shading of two levels meets.)
    assert.ok(n < 600, `${n} pixels are on a line`);
    // (With a clip and a mask on each triangle of each cell, the SVG had 568 masks, which took Takumi about 1.2 s.)
    assert.deepEqual(await parts(options), {images: 1, uses: 0, masks: 0, view: ['400 by 300']});
});

test('svg: a tilted hillshade without terrain is one image of the view, with no darker line along the cells (#3579)', async () => {
    const {shaded, lines: n, dark, w, h} = await lines(tilted);
    assert.ok(shaded > w * h * 0.9, `${shaded} pixels show the hillshade`);
    // (The halves of the cells of each tile overlapped, about 22,700 pixels were darker and 15,800 on a line.)
    assert.ok(dark < 100, `${dark} pixels are darker`);
    assert.ok(n < 100, `${n} pixels are on a line`);
    assert.deepEqual(await parts(tilted), {images: 1, uses: 0, masks: 0, view: ['400 by 300']});
});

test('svg: a hillshade on the globe is one image of the view', async () => {
    assert.deepEqual(await parts(globe), {images: 1, uses: 0, masks: 0, view: ['400 by 300']});
    // The image has only the rows and the columns of the view that the globe covers, and one more on each side: a globe of
    // zoom 1 in a view of 1000 by 1000 px is about 400 px wide. (The image had 1000 by 1000 px, 8 bytes each while it was drawn.)
    const {svg} = await renderToSVG({...globe, zoom: 1, pitch: 0, width: 1000, height: 1000} as any);
    const [w, h, x, y] = / width="([\d.]+)" height="([\d.]+)" x="([\d.]+)" y="([\d.]+)"/.exec(svg.slice(svg.indexOf('<image xlink:href="data:image/png')))!.slice(1).map(Number);
    assert.ok(w < 450 && h < 450 && Math.abs(x + w / 2 - 500) < 2 && Math.abs(y + h / 2 - 500) < 2, `${w} by ${h} at ${x}, ${y}`);
});

test('svg: the image of the view has a pixel for each pixel of the view, and half as many on each side in a first view', async () => {
    // (1.5 pixels for each shaded pixel, whose size is `simplify`: 1 by default, and 3 in a first view.)
    const size = (text: string) => [...text.matchAll(/<image (?:xlink:)?href="data:image\/png;base64,([^"]+)"/g)].map(m => { const b = Buffer.from(m[1], 'base64'); return `${b.readUInt32BE(16)} by ${b.readUInt32BE(20)}`; });
    assert.deepEqual(size((await renderToSVG(options as any)).svg), ['400 by 300']);
    assert.deepEqual(size((await renderFirstView(options as any)).html), ['200 by 150']);
    assert.deepEqual(size((await renderToSVG({...options, overrides: {h: {simplify: 2}}} as any)).svg), ['300 by 225']);
});

test('svg: a flat hillshade with a bearing is one image of the view, with no light line along the edges of the tiles (#3671)', async () => {
    // (Each tile was an image under a clip at a slant, which let the background show through along each edge: at 1200 by 800
    // px with a bearing of 15, about 5900 pixels were on a line.)
    const flat = {...options, pitch: 0, width: 1200, height: 800, style: {version: 8, sources: {dem}, layers}};
    const {shaded, lines: n, w, h} = await lines(flat);
    assert.ok(shaded > w * h * 0.9, `${shaded} pixels show the hillshade`);
    assert.ok(n < 100, `${n} pixels are on a line`);
    assert.deepEqual(await parts(flat), {images: 1, uses: 0, masks: 0, view: ['1200 by 800']});
});
