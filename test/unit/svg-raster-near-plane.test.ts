// In a tilted view, a cell of a raster tile that reaches past the near plane is cut into smaller cells, and those in front of it
// are drawn (#3677). The cells of a tile of zoom 10 at zoom 14 are screens wide, and each reached past the near plane, so the view
// showed no raster at all from pitch 20 on (drawn with Takumi, measured: 0% of the lower half).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToImage, renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG} from '../png.mjs';

const red = rgbaPNG(256, 256, () => [255, 0, 0, 255]), flat = rgbaPNG(64, 64, () => [128, 0, 0, 255]);
const fetch = (async (url: string) => new Response(url.includes('dem') ? flat : red, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};

/** The share of the pixels of the lower half of the view that show the raster, and the pixels of the whole view that show the white background. */
async function shares(terrain: boolean, zoom = 14, pitch = 45, maxzoom = 10, globe = false) {
    const sources = {r: {type: 'raster', tiles: ['https://r.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom}, dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256}};
    const style = {version: 8, sources, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r'}], ...terrain ? {terrain: {source: 'dem'}} : {}, ...globe ? {projection: {type: 'globe'}} : {}};
    const w = 300, h = 200, px = (await renderToImage({center: [7.2, 46], zoom, pitch, bearing: 15, width: w, height: h, style, fetch, format: 'png', rasteriser: raw} as any)).image;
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

// The smallest part was 8 px at the scale of the center of the view, and a part of a tile of zoom 10 at zoom 20 that size did not
// reach the bottom: the lower half showed no raster (measured: 0%, flat and on 3D terrain; #3677).
for (const terrain of [false, true]) test(`svg: at zoom 20 over a raster tile of zoom 10 at pitch 60, the raster reaches the bottom of the view${terrain ? ' on 3D terrain' : ''} (#3677)`, async () => {
    const {lower, light} = await shares(terrain, 20, 60);
    assert.ok(lower > 0.99, `${(lower * 100).toFixed(1)}% of the lower half shows the raster`);
    assert.equal(light, 0, 'pixels of the background show between the cells');
});

// On the globe, a cell of an overzoomed raster tile that reached past the near plane was left out, and the lower half showed
// no raster at zoom 10 over a tile of zoom 2 at pitch 60 (measured: 0%; #3677).
test('svg: on the globe, the cells of an overzoomed raster tile that reach past the near plane are cut and drawn (#3677)', async () => {
    const {lower} = await shares(false, 10, 60, 2, true);
    assert.ok(lower > 0.99, `${(lower * 100).toFixed(1)}% of the lower half shows the raster`);
});

// A part of a cell draws the image of the whole tile at the scale of the tile over the part. Takumi stopped the process (a panic,
// exit 134) when that scale reached about 65,536: on 3D terrain at zoom 21.5 and pitch 80 over a source of maxzoom 0, and at
// zoom 20 and pitch 85 without terrain, and at 65,536 in a view of 4096 px. So a part is at least 1/16384 of the tile on a side (#3677).
test('svg: a part of a raster cell at the near plane draws the image of its tile at most 16384 times the part (#3677)', async () => {
    for (const [terrain, zoom, pitch] of [[false, 20, 85], [false, 22, 85], [true, 21.5, 80], [true, 22, 85]] as const) {
        const sources = {r: {type: 'raster', tiles: ['https://r.test/{z}/{x}/{y}.png'], tileSize: 512, maxzoom: 0}, dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 10}};
        const style = {version: 8, sources, layers: [{id: 'r', type: 'raster', source: 'r'}], ...terrain ? {terrain: {source: 'dem'}} : {}};
        const {svg} = await renderToSVG({center: [7.2, 46], zoom, pitch, bearing: 30, maxPitch: 85, width: 1024, height: 1024, style, fetch} as any);
        const most = Math.max(...[...svg.matchAll(/scale\(([\d.e+]+)\)/g)].map(m => +m[1] / 2048),
            ...[...svg.matchAll(/<image id="(r\d+)"[^>]* width="([\d.]+)"/g)].flatMap(([, id, width]) =>
                [...svg.matchAll(new RegExp(`href="#${id}" transform="matrix\\(([\\d.e+]+)`, 'g'))].map(m => +m[1] * +width / 16384)));
        assert.ok(most <= 1.001, `${terrain ? 'terrain' : 'flat'} zoom ${zoom}: a part draws its tile at ${(most * 16384).toFixed(0)} times its size`);
    }
});

// On the globe, an image source of 6 degrees left out its cells that reached past the near plane, so the lower half of a tilted
// view at zoom 10 showed none of the image (measured: 0% from pitch 20; #3697). Those cells are now cut in four, as a raster tile's are.
test('svg: on the globe, the cells of an image source that reach past the near plane are cut and drawn (#3697)', async () => {
    const coordinates = [[4.2, 49], [10.2, 49], [10.2, 43], [4.2, 43]];
    const style = {version: 8, projection: {type: 'globe'}, sources: {i: {type: 'image', url: 'https://i.test/photo.png', coordinates}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'i', type: 'raster', source: 'i'}]};
    for (const pitch of [20, 45]) {
        const w = 300, h = 200, px = (await renderToImage({center: [7.2, 46], zoom: 10, pitch, bearing: 15, width: w, height: h, style, fetch, format: 'png', rasteriser: raw} as any)).image;
        let lower = 0;
        for (let i = w * h / 2; i < w * h; i++) if (px[i * 4] > 200 && px[i * 4 + 1] < 40) lower++;
        assert.ok(lower / (w * h / 2) > 0.99, `pitch ${pitch}: ${(lower / (w * h / 2) * 100).toFixed(1)}% of the lower half shows the image`);
    }
});
