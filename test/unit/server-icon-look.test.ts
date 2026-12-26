// The server renderer draws a distance-field icon in its `icon-color`, and every icon with its `icon-opacity` (#3186).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToSVG, renderToImage, renderFirstView} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

// A sprite of two icons: `dot`, the distance field of a disc of radius 8, which is white where there is no shape, and
// `box`, an opaque blue square of 8 pixels.
const sheet: Uint8Array = sdfSheetPNG();
const fetch = (async (url: string) => String(url).endsWith('sprite.json')
    ? new Response(JSON.stringify({dot: {x: 0, y: 0, width: 24, height: 24, pixelRatio: 1, sdf: true}, box: {x: 24, y: 0, width: 8, height: 8, pixelRatio: 1}}))
    : String(url).endsWith('sprite.png') ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const style = (icon: string, paint: Record<string, unknown>) => ({version: 8, sprite: 'https://example.test/sprite',
    sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0, 0]}, properties: {}}}},
    layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 's', type: 'symbol', source: 'p', layout: {'icon-image': icon, 'icon-size': 2}, paint}]});
const view = {center: [0, 0] as [number, number], zoom: 2, width: 100, height: 100, attribution: false as const, fetch};

// The pixel at the center of the image that takumi draws (the rasterizer of `renderToImage`), as RGBA.
const renderer = new Renderer();
const raw = {render: (source: string, options: Record<string, unknown>) => renderer.render(source, {...options, format: 'raw'})};
async function center(icon: string, paint: Record<string, unknown>, at = 50): Promise<number[]> {
    const {image} = await renderToImage({...view, style: style(icon, paint), rasteriser: raw, format: 'png'});
    assert.equal(image.length, 100 * 100 * 4);
    return [...image.subarray((50 * 100 + at) * 4, (50 * 100 + at) * 4 + 4)];
}
const near = (got: number[], want: number[], tolerance = 12) => assert.ok(got.every((v, i) => Math.abs(v - want[i]) <= tolerance), `${got} is not near ${want}`);

test('a distance-field icon is drawn in its icon-color with a sharp edge, and not as its field', async () => {
    const {svg} = await renderToSVG({...view, style: style('dot', {'icon-color': '#ff0000'})});
    // (The field goes through a blur of a quarter of a pixel of the image first, so that WebKit cuts it on the device pixels; #3252.)
    assert.match(svg, /<filter id="f0" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="0.25" result="d"\/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 0 0 [\d.]+ -[\d.]+"\/><\/filter>/);
    assert.match(svg, /<use xlink:href="#sprite" filter="url\(#f0\)"\/>/);
    near(await center('dot', {'icon-color': '#ff0000'}), [255, 0, 0, 255]);
    // Outside the disc (radius 16 on the screen with icon-size 2) and inside the image of the icon, the map is white.
    near(await center('dot', {'icon-color': '#ff0000'}, 50 + 20), [255, 255, 255, 255]);
});

test('icon-opacity is drawn for an icon of each kind', async () => {
    const {svg} = await renderToSVG({...view, style: style('box', {'icon-opacity': 0.5})});
    assert.match(svg, /<use xlink:href="#sprite" opacity="0.5"\/>/);
    near(await center('box', {'icon-opacity': 0.5}), [128, 128, 255, 255]);
    near(await center('dot', {'icon-color': '#ff0000', 'icon-opacity': 0.5}), [255, 128, 128, 255]);
    // A value for each feature, and an icon-opacity of 0, which draws no icon.
    near(await center('box', {'icon-opacity': ['case', ['has', 'x'], 1, 0.5]}), [128, 128, 255, 255]);
    assert.doesNotMatch((await renderToSVG({...view, style: style('box', {'icon-opacity': 0})})).svg, /#sprite/);
});

test('the halo of a distance-field icon is drawn around it in icon-halo-color', async () => {
    const paint = {'icon-color': '#ff0000', 'icon-halo-color': '#0000ff', 'icon-halo-width': 4};
    const {svg} = await renderToSVG({...view, style: style('dot', paint)});
    assert.match(svg, /<feMerge><feMergeNode in="h"\/><feMergeNode\/><\/feMerge>/);
    // Both cuts read the blurred field (#3252): the halo the result before it, and the icon the result "d".
    assert.match(svg, /<filter [^>]*><feGaussianBlur stdDeviation="0.25" result="d"\/><feColorMatrix result="h" [^>]*\/><feColorMatrix in="d" /);
    near(await center('dot', paint), [255, 0, 0, 255]);
    // 18 pixels from the center is outside the disc (16) and inside the halo (16 + 4).
    near(await center('dot', paint, 50 + 18), [0, 0, 255, 255], 40);
});

test('the halo of a distance-field icon does not show through a translucent icon-color', async () => {
    const paint = {'icon-color': 'rgba(255, 0, 0, 0.6)', 'icon-halo-color': '#0000ff', 'icon-halo-width': 4};
    // The middle has the color of the icon over the white background, and the halo is around it.
    near(await center('dot', paint), [255, 102, 102, 255]);
    near(await center('dot', paint, 50 + 18), [0, 0, 255, 255], 40);
    near(await center('dot', {...paint, 'icon-halo-color': 'rgba(0, 0, 255, 0.5)'}), [255, 102, 102, 255]);
});

test('the edge of a distance-field icon of the @2x sheet of highDensity is one device pixel, as on a screen with two to a CSS pixel', async () => {
    // (The @2x sheet is the same picture with pixelRatio 2, so the icon is half as large in CSS pixels and as large in device pixels.)
    const fetch2 = (async (url: string) => String(url).endsWith('@2x.json')
        ? new Response(JSON.stringify({dot: {x: 0, y: 0, width: 24, height: 24, pixelRatio: 2, sdf: true}}))
        : fetch(url)) as unknown as typeof globalThis.fetch;
    const slope = (svg: string) => Number(svg.match(/<feColorMatrix values="(?:[-\d.]+ ){18}([\d.]+)/)![1]);
    const one = await renderToSVG({...view, style: style('dot', {'icon-color': '#ff0000'})});
    const two = await renderToSVG({...view, fetch: fetch2, highDensity: true, style: style('dot', {'icon-color': '#ff0000'})});
    assert.equal(slope(two.svg), slope(one.svg));
});

test('the first view of colorScheme "auto" gives a distance-field icon the color of each scheme', async () => {
    const color = ['case', ['==', ['global-state', 'color-scheme'], 'dark'], '#00ff00', '#ff0000'];
    const {html} = await renderFirstView({...view, style: style('dot', {'icon-color': color}), colorScheme: 'auto'});
    const filters = new Map([...html.matchAll(/<filter id="([\w-]+)"[^>]*><feGaussianBlur [^>]*\/><feColorMatrix values="0 0 0 0 (\d) 0 0 0 0 (\d)/g)].map(m => [m[1], m[2] + m[3]]));
    assert.deepEqual([...filters.values()].sort(), ['01', '10']);
    // Each scheme shows its own icon, which refers to the filter of its color.
    const uses = [...html.matchAll(/<svg [^>]*?(?: display="var\(--map-jr-([LD]),[^"]*")?><use href="#[\w-]+" filter="url\(#([\w-]+)\)"/g)];
    const of = (scheme: string) => uses.filter(m => m[1] === scheme).map(m => filters.get(m[2]));
    assert.deepEqual([of('L'), of('D')], [['10'], ['01']], html);
});
