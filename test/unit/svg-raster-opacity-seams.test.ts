// A raster layer with raster-opacity below 1 shows no line along the edges of tiles (#3358). The image of each tile reaches a
// pixel under its neighbors (svg-raster-seams.test.ts); with the opacity on each tile, that pixel was drawn twice and darker.
// The opacity is in the color matrix of the layer, which resvg draws where an opacity on the group of a tilted layer made it panic (#3350).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG, renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {solidPNG} from '../png.mjs';

const tile: Uint8Array = solidPNG(256, [80, 80, 80]);
const fetch = (async () => new Response(tile, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const options = (opacity: number, view: object) => ({center: [10.3, 20.2] as [number, number], zoom: 3.3, width: 300, height: 200, fetch, ...view,
    style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r', paint: {'raster-opacity': opacity}}]}});
const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};
const pixels = async (opacity: number, view: object) => (await renderToImage({...options(opacity, view), rasteriser: raw, format: 'png'})).image;

for (const [name, view] of [['flat', {}], ['tilted', {pitch: 50, bearing: 20}]] as const) {
    test(`svg: a ${name} raster layer at raster-opacity 0.7 has the same gray along the edges of tiles as inside them`, async () => {
        // Where the tile is drawn at opacity 1 (gray 80), the pixel at 0.7 over white is 0.3 * 255 + 0.7 * 80 = 132.5.
        // (A tilted view also has lighter pixels along an edge at opacity 1, which this check leaves out.)
        const one = await pixels(1, view), part = await pixels(0.7, view);
        let inside = 0, off = 0;
        for (let i = 0; i < one.length; i += 4) {
            if (Math.abs(one[i] - 80) > 3) continue;
            inside++;
            if (Math.abs(part[i] - (0.3 * 255 + 0.7 * one[i])) > 3) off++;
        }
        assert.ok(inside > 300 * 200 * 0.9, `${inside} pixels show the tile`);
        assert.equal(off, 0, `${off} pixels differ from the gray of the tile at opacity 0.7`);
        const {svg} = await renderToSVG(options(0.7, view));
        assert.match(svg, /<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0.7 0"\/>/);
        assert.doesNotMatch(svg.slice(svg.indexOf('data-layer="r"')), / opacity=/);
    });
}

test('svg: an image source on the globe at raster-opacity 0.7 has its opacity once, from the color matrix of the layer', async () => {
    // The image is drawn in cells on the globe (#3365), whose triangles overlap a little.
    const globe = (opacity: number) => ({center: [0, 0] as [number, number], zoom: 1, width: 200, height: 200, fetch,
        style: {version: 8, projection: {type: 'globe'}, sources: {pic: {type: 'image', url: 'https://example.com/photo.png', coordinates: [[-40, 40], [40, 40], [40, -40], [-40, -40]]}},
            layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'pic', paint: {'raster-opacity': opacity}}]}});
    const one = (await renderToImage({...globe(1), rasteriser: raw, format: 'png'})).image, part = (await renderToImage({...globe(0.7), rasteriser: raw, format: 'png'})).image;
    let inside = 0, off = 0;
    for (let i = 0; i < one.length; i += 4) {
        if (Math.abs(one[i] - 80) > 3) continue;
        inside++;
        if (Math.abs(part[i] - (0.3 * 255 + 0.7 * one[i])) > 3) off++;
    }
    assert.ok(inside > 1000, `${inside} pixels show the image`);
    assert.equal(off, 0, `${off} pixels differ from the gray of the image at opacity 0.7`);
    const {svg} = await renderToSVG(globe(0.7));
    assert.match(svg, /<use href="#r\d+" x="/);
    assert.match(svg, /<feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 0.7 0"\/>/);
    assert.doesNotMatch(svg.slice(svg.indexOf('data-layer="r"')), / opacity=/);
});
