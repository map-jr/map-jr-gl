// renderToImage returns the credits of the sources, as renderToSVG does, so that a page that shows the image can show them (#3391).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToImage, renderToSVG} from '../../src/server.ts';

const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/q0eh2QAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
const style = {version: 8,
    sources: {
        r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256, attribution: '<a href="https://tiles.test/">Tiles</a>'},
        hidden: {type: 'raster', tiles: ['https://other.test/{z}/{x}/{y}.png'], tileSize: 256, attribution: 'Not shown'},
    },
    layers: [{id: 'r', type: 'raster', source: 'r'}, {id: 'h', type: 'raster', source: 'hidden', layout: {visibility: 'none'}}]};

test('renderToImage returns the attribution that renderToSVG returns for the same options (#3391)', async () => {
    const options = {style, center: [0, 0] as [number, number], zoom: 1, width: 256, height: 256,
        fetch: (async () => new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch};
    const image = await renderToImage({...options, rasteriser: {render: async () => new Uint8Array([1])}});
    const svg = await renderToSVG({...options, inlineImages: true});
    assert.deepEqual(image.attribution, ['<a href="https://tiles.test/">Tiles</a>']);
    assert.deepEqual(image.attribution, svg.attribution);
});

test('the returned attribution of a source is cleaned, because a source comes from another party (security audit 2026-12-10)', async () => {
    // A source writes its own attribution, and a page shows the returned strings. Without cleaning, a source could
    // put a script or an event handler into the page that shows the image.
    const hostile = {version: 8,
        sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256,
            attribution: '<a href="https://ok.test/" onerror="window.ran=1">Map</a><script>window.ran=1</script><a href="javascript:window.ran=1">x</a>'}},
        layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const svg = await renderToSVG({style: hostile, center: [0, 0] as [number, number], zoom: 1, width: 256, height: 256,
        fetch: (async () => new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch});
    assert.equal(svg.attribution.length, 1);
    assert.doesNotMatch(svg.attribution[0], /<script|onerror|javascript:/i, svg.attribution[0]);
    assert.match(svg.attribution[0], /^<a href="https:\/\/ok\.test\/">Map<\/a>/, 'the safe link and its text stay');
});
