// The server renderer draws an icon that `icon-text-fit` scales with its pixels whole, where the map reads single
// texels for it (`iconNearest` in gl.ts: a still, flat map, `icon-size` 1 and `icon-rotate` 0, an image at the pixel
// ratio of the render), and smooths it elsewhere (#3476).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {sdfSheetPNG} from '../png.mjs';

const sheet: Uint8Array = sdfSheetPNG();
const fetchWith = (icons: unknown) => (async (url: string) => /sprite(@2x)?\.json$/.test(String(url))
    ? new Response(JSON.stringify(icons))
    : /sprite(@2x)?\.png$/.test(String(url)) ? new Response(sheet, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as unknown as typeof globalThis.fetch;
const render = (layout: Record<string, unknown>, {pitch = 0, pixelRatio = 1, stretch = false, highDensity = false, inlineImages = false} = {}) => renderToSVG({
    highDensity, inlineImages,
    center: [0, 0], zoom: 2, pitch, width: 300, height: 100,
    fetch: fetchWith({box: {x: 8, y: 4, width: 16, height: 16, pixelRatio, ...stretch && {stretchX: [[4, 12]], stretchY: [[4, 12]]}}}),
    style: {version: 8, sprite: 'https://example.test/sprite',
        sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0.0003, 0]}, properties: {}}}},
        layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'box', 'icon-text-fit': 'both', 'text-field': 'WIDE ROAD NAME', ...layout}}]},
}).then(r => r.svg);
const parts = (svg: string) => [...svg.matchAll(/<svg x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)" viewBox="[^"]+" preserveAspectRatio="none"><use xlink:href="#sprite"([^>]*)\/><\/svg>/g)]
    .map(m => ({box: [+m[1], +m[2], +m[3], +m[4]], attrs: m[5]}));
const PIXELATED = ' style="image-rendering:pixelated"';

test('an icon that icon-text-fit scales on a still, flat map is drawn with whole pixels, on whole pixels', async () => {
    for (const stretch of [false, true]) {
        const ps = parts(await render({}, {stretch}));
        assert.equal(ps.length, stretch ? 9 : 1);
        for (const p of ps) {
            assert.equal(p.attrs, PIXELATED, `stretch ${stretch}: the image of the part is not smoothed`);
            // As the map fills its triangles, a part covers the pixels whose centers it covers: its edges are on whole pixels.
            assert.ok(p.box.every(Number.isInteger), `stretch ${stretch}: the part ${p.box.join(' ')} is on whole pixels`);
        }
    }
});

test('an icon that the map filters is smoothed: a tilted view, icon-size or icon-rotate, or an image at another pixel ratio', async () => {
    for (const [what, svg] of [
        ['pitch', await render({}, {pitch: 30})],
        ['icon-size', await render({'icon-size': 1.5})],
        ['icon-rotate', await render({'icon-rotate': 10})],
        ['pixelRatio 2 in a render at 1', await render({}, {pixelRatio: 2})],
    ] as const) {
        const ps = parts(svg);
        assert.ok(ps.length > 0, `${what}: the icon is drawn`);
        for (const p of ps) assert.equal(p.attrs, '', `${what}: the image is smoothed`);
    }
});

test('an icon that is turned for vertical text is drawn with whole pixels, and where it falls', async () => {
    const svg = await render({'text-field': 'マップボックス', 'text-writing-mode': ['vertical']});
    const turned = svg.match(/<g transform="rotate\(90 [^"]+"><svg [^>]+><use xlink:href="#sprite"([^>]*)\/>/);
    assert.ok(turned, 'the icon of the vertical text is turned');
    assert.equal(turned[1], PIXELATED);
});

test('the density of the render, not the name of the sheet, decides: an @2x sheet of pixel ratio 2 is read as single texels, inline or linked (#3756)', async () => {
    for (const inlineImages of [false, true]) {
        const ps = parts(await render({}, {pixelRatio: 2, highDensity: true, inlineImages}).then(svg => svg.replace(/<use xlink:href="#sprite"( width="\d+" height="\d+")?/g, '<use xlink:href="#sprite"')));
        assert.ok(ps.length > 0, 'the icon is drawn');
        for (const p of ps) assert.equal(p.attrs, PIXELATED, `inlineImages ${inlineImages}: not smoothed`);
    }
});

test('an upright icon that the map smooths has its edges on whole device pixels, so that the seams of its parts are sharp (#3757)', async () => {
    for (const [what, svg, d] of [
        ['pixelRatio 2 in a render at 1', await render({}, {pixelRatio: 2, stretch: true}), 1],
        ['icon-size of the zoom', await render({'icon-size': ['interpolate', ['linear'], ['zoom'], 0, 1, 22, 1]}, {stretch: true}), 1],
        ['pitch', await render({}, {pitch: 30, stretch: true}), 1],
        ['pixelRatio 1 in a render at 2', await render({}, {highDensity: true, stretch: true}), 2],
    ] as const) {
        const ps = parts(svg.replace(/<use xlink:href="#sprite"( width="\d+" height="\d+")?/g, '<use xlink:href="#sprite"'));
        // (Nine parts, and the parts of the border of one texel into which the map fades a fitted icon that it filters, #3957.
        // A part of the border that is narrower than a device pixel can be cut away.)
        assert.ok(ps.length >= 9 && ps.length <= 25, `${what}: the icon is drawn in nine parts and its border, not ${ps.length}`);
        for (const p of ps) assert.ok(p.box.every(v => Number.isInteger(v * d)), `${what}: the part ${p.box.join(' ')} is on whole device pixels`);
    }
});

test('an upright icon has its corner on the device pixel where the map snaps it: half a pixel of the SVG at highDensity (#3771)', async () => {
    // (The point is half a pixel right of the center: the left edge of the 16-pixel icon falls on 142.5, a whole device
    // pixel at a density of 2, where the map (`snap` in gl.ts) leaves it; at a density of 1 the map moves it to 143.)
    for (const [highDensity, x] of [[false, 143], [true, 142.5]] as const) {
        const svg = await renderToSVG({
            highDensity, center: [0, 0], zoom: 2, width: 300, height: 100,
            fetch: fetchWith({box: {x: 8, y: 4, width: 16, height: 16, pixelRatio: 1}}),
            style: {version: 8, sprite: 'https://example.test/sprite',
                sources: {p: {type: 'geojson', data: {type: 'Feature', geometry: {type: 'Point', coordinates: [0.5 * 360 / 2048, 0]}, properties: {}}}},
                layers: [{id: 's', type: 'symbol', source: 'p', layout: {'icon-image': 'box'}}]},
        }).then(r => r.svg);
        const ps = parts(svg.replace(/<use xlink:href="#sprite"( width="\d+" height="\d+")?/g, '<use xlink:href="#sprite"'));
        assert.equal(ps.length, 1, `highDensity ${highDensity}: the icon is drawn`);
        assert.deepEqual(ps[0].box.slice(0, 3), [x, 42, 16], `highDensity ${highDensity}: the icon is where the map draws it`);
    }
});
