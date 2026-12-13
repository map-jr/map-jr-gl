// The server renderer writes the raster paint properties of the map's shader as one color matrix (#3183).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
const fetch = (async () => new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch;
const render = (paint: object, layers = 1) => renderToSVG({
    style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
        layers: Array.from({length: layers}, (_, i) => ({id: 'r' + i, type: 'raster', source: 'r', paint}))},
    center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch,
} as never).then(r => r.svg);

// The shader of the map (`raster` in src/engine/gl.ts) for one color.
function shader(rgb: number[], sat: number, con: number, lo: number, hi: number, hue: number) {
    const h = hue * Math.PI / 180, sn = Math.sin(h), cs = Math.cos(h), s = [(2 * cs + 1) / 3, (-Math.sqrt(3) * sn - cs + 1) / 3, (Math.sqrt(3) * sn - cs + 1) / 3];
    const dot = (v: number[], w: number[]) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
    let c = [dot(rgb, s), dot(rgb, [s[2], s[0], s[1]]), dot(rgb, [s[1], s[2], s[0]])];
    const u = sat > 0 ? 1 - 1 / (1.001 - sat) : -sat, k = con > 0 ? 1 / (1 - con) : 1 + con, m = (c[0] + c[1] + c[2]) / 3;
    c = c.map(v => v + (m - v) * u).map(v => (v - 0.5) * k + 0.5).map(v => lo + (hi - lo) * v);
    return c;
}

test('raster-saturation, -contrast, -hue-rotate and -brightness-* are one feColorMatrix that matches the shader', async () => {
    const paint = {'raster-saturation': 0.4, 'raster-contrast': -0.3, 'raster-hue-rotate': 70, 'raster-brightness-min': 0.1, 'raster-brightness-max': 0.8};
    const svg = await render(paint);
    const v = svg.match(/<feColorMatrix type="matrix" values="([^"]+)"/)?.[1].split(' ').map(Number);
    assert.equal(v?.length, 20, svg);
    for (const rgb of [[1, 0, 0], [0.2, 0.6, 0.9], [0.5, 0.5, 0.5]]) {
        const want = shader(rgb, 0.4, -0.3, 0.1, 0.8, 70);
        [0, 1, 2].forEach(r => assert.ok(Math.abs(v![r * 5] * rgb[0] + v![r * 5 + 1] * rgb[1] + v![r * 5 + 2] * rgb[2] + v![r * 5 + 4] - want[r]) < 1e-3));
    }
    assert.match(svg, /<g filter="url\(#f0\)"><g style="isolation:isolate"><g transform="[^"]+" style="mix-blend-mode:plus-lighter">/);
});

test('the color matrix is on one group around the layer, with the view as its region (#3346)', async () => {
    // On a tile group, the region of the filter was the whole tile in its transform: a tile far below the zoom of the view
    // made a filter of thousands of pixels on each side, which took a rasterizer about a second.
    const svg = await render({'raster-contrast': 0.3});
    assert.match(svg, /<filter id="f0" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">/);
    assert.equal(svg.match(/filter="url\(#f0\)"/g)?.length, 1, svg);
    assert.doesNotMatch(svg, /<g transform="[^"]+" clip-path="[^"]+"[^>]* filter=/);
});

test('a raster layer with a color matrix that draws no tile writes no group', async () => {
    const none = (async () => new Response(null, {status: 404})) as typeof fetch;
    const svg = await renderToSVG({
        style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
            layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-contrast': 0.3}}]},
        center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch: none,
    } as never).then(r => r.svg);
    assert.doesNotMatch(svg, /<g filter=/);
    assert.doesNotMatch(svg, /data-layer="r"/);
});

test('layers with the same look share one filter, and the default paint writes none', async () => {
    assert.equal((await render({'raster-saturation': -0.5}, 2)).match(/<filter /g)?.length, 1);
    assert.doesNotMatch(await render({}), /<filter /);
});
