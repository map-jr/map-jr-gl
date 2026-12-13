// renderSVG lets each raster tile reach one pixel past its right and bottom edge, so that tiles at fractional positions leave no lighter line between them (#388).
// Chromium rasterizing of the output (four tiles at offsets 298.19 and -32.65) showed 175 lighter pixels before the fix and 0 after (PR 2382).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';

test('renderToSVG overlaps neighboring rotated raster tiles by one pixel', () => {
    const tr = new Transform(); tr.width = 600; tr.height = 400; tr.set([0, 0], 2, 0, 0);
    const prop = (v: unknown) => ({dd: false, eval: () => v});
    const layer = {id: 'r', type: 'raster', source: 's', visible: true, minzoom: 0, maxzoom: 25, p: {opacity: prop(1), resampling: prop(undefined), rasterResampling: prop('linear'), saturation: prop(0), contrast: prop(0), brightnessMin: prop(0), brightnessMax: prop(1), hueRotate: prop(0)}};
    const k = 256 / EXTENT, item = (x: number) => ({id: {z: 2, x, y: 0}, matrix: [k * 0.96, k * 0.28, -k * 0.28, k * 0.96, 298.19 + x * 256, -32.65], scale: k, clip: [0, 0, EXTENT, EXTENT], tile: {href: 'data:,x'}});
    const svg = renderSVG({tr, layers: [layer] as any, items: new Map([['s', [item(0), item(1)] as any]]), labels: [], images: new Map(), fontFamily: 'sans-serif'});
    // A tile is 256 pixels wide, which is 2048 image units here (EXTENT / 2), so one pixel is 8 units.
    const image = svg.match(/<image [^>]*width="([\d.]+)" height="([\d.]+)"/)!;
    assert.deepEqual([+image[1], +image[2]], [2048 + 8, 2048 + 8], 'the image reaches one pixel past the tile edge');
    assert.match(svg, /<clipPath id="c0"><rect x="0" y="0" width="2056" height="2056"\/>/, 'the clip lets the extra pixel show');
});

test('renderToSVG draws unrotated raster tiles on whole pixels with no extra pixel, as the blended tiles of a URL do (#4335)', () => {
    const tr = new Transform(); tr.width = 600; tr.height = 400; tr.set([0, 0], 2, 0, 0);
    const prop = (v: unknown) => ({dd: false, eval: () => v});
    const layer = {id: 'r', type: 'raster', source: 's', visible: true, minzoom: 0, maxzoom: 25, p: {opacity: prop(1), resampling: prop(undefined), rasterResampling: prop('linear'), saturation: prop(0), contrast: prop(0), brightnessMin: prop(0), brightnessMax: prop(1), hueRotate: prop(0)}};
    const k = 256 / EXTENT, item = (x: number, href: string) => ({id: {z: 2, x, y: 0}, matrix: [k, 0, 0, k, 298.19 + x * 256, -32.65], scale: k, clip: [0, 0, EXTENT, EXTENT], tile: {href}});
    const draw = (href: string) => renderSVG({tr, layers: [layer] as any, items: new Map([['s', [item(0, href), item(1, href)] as any]]), labels: [], images: new Map(), fontFamily: 'sans-serif'});
    const shape = (svg: string) => svg.replace(/href="[^"]*"/g, 'href=""').replace(/<clipPath.*<\/defs>/, '');
    assert.equal(shape(draw('data:image/png;base64,AAAA')), shape(draw('https://tiles.test/2/0/0.png')), 'an inlined tile has the shape of a tile that is a URL');
    assert.match(draw('data:image/png;base64,AAAA'), /mix-blend-mode:plus-lighter/);
    assert.doesNotMatch(draw('data:image/png;base64,AAAA'), /width="2056"/);
});
