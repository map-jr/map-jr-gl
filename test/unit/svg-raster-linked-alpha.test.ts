// A raster layer whose tiles the SVG links (without `inlineImages`) shows no dark line where its tiles meet in a view without
// bearing and pitch, when the tiles have alpha (#3754). The server does not request a linked tile, so it cannot know its alpha: the
// tiles of such a layer meet edge to edge on whole pixels and add up (`mix-blend-mode:plus-lighter`), where each reached a pixel
// under its neighbors and drew that pixel twice (500 and 798 pixels in these two views before the fix).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG, solidPNG} from '../png.mjs';

// Gray 80 at alpha 0.4 over white is 255 - 0.4 * (255 - 80) = 185.
const expected = 185, translucent = rgbaPNG(256, 256, () => [80, 80, 80, 102]) as Uint8Array, opaque = rgbaPNG(256, 256, () => [80, 80, 80, 255]) as Uint8Array;
const renderer = new Renderer();
const style = {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r'}]};
const linked = (view: object) => renderToSVG({center: [10.3, 20.2], zoom: 3.3, width: 300, height: 200, ...view, style});
// The pixels of the SVG with each linked tile loaded as `tile`, as a browser loads it.
const pixels = async (svg: string, tile: Uint8Array) => {
    const plain = svg.replace(/https:\/\/tiles\.test\/[^"]+/g, 'data:image/png;base64,' + Buffer.from(tile).toString('base64')).replace(/ data-map-jr-ssr="" style="[^"]*"/, '');
    return renderer.render(`<div style="display:flex;width:300px;height:200px">${plain}</div>`, {width: 300, height: 200, format: 'raw'});
};

for (const zoom of [3.3, 4.71]) {
    test(`svg: a linked raster tile with alpha at zoom ${zoom} without bearing and pitch has no darker pixels where tiles meet (#3754)`, async () => {
        const {svg} = await linked({zoom});
        assert.match(svg, /href="https:\/\/tiles\.test\/\d+\/\d+\/\d+\.png"/);
        const px = await pixels(svg, translucent);
        let inside = 0, off = 0;
        for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 250) continue;
            inside++;
            if (Math.abs(px[i] - expected) > 3) off++;
        }
        assert.ok(inside > 300 * 200 * 0.9, `${inside} pixels show the tiles`);
        assert.equal(off, 0, `${off} pixels differ from the gray of one tile`);
        // An opaque tile loaded at the same links shows no line of the background either.
        const solid = await pixels(svg, opaque);
        let lighter = 0;
        for (let i = 0; i < solid.length; i += 4) if (solid[i] > 83) lighter++;
        assert.equal(lighter, 0, `${lighter} pixels of opaque tiles are lighter than the tiles`);
    });
}

test('svg: linked raster tiles add up in an isolated group without clips, an inlined tile is drawn as a linked one, and turned views keep their overlap', async () => {
    const {svg} = await linked({});
    assert.match(svg, /<g data-layer="r"><g style="isolation:isolate"><g transform="matrix\([^)]+\)" style="mix-blend-mode:plus-lighter"><image xlink:href="https:/);
    const fetch = (async () => new Response(solidPNG(256, [80, 80, 80]), {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
    const inlined = (await renderToSVG({center: [10.3, 20.2], zoom: 3.3, width: 300, height: 200, fetch, inlineImages: true, style})).svg;
    assert.match(inlined, /<g data-layer="r"><g style="isolation:isolate"><g transform="matrix\([^)]+\)" style="mix-blend-mode:plus-lighter"><image xlink:href="data:/);
    assert.doesNotMatch(inlined, /width="2056"/);
    assert.doesNotMatch((await linked({bearing: 20})).svg, /plus-lighter|isolation/);
});
