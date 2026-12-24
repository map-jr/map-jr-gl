// renderToImage returns the credits of the sources, as renderToSVG does, so that a page that shows the image can show them (#3391).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {PNG} from 'pngjs';
import {renderToImage, renderToSVG, type ImageOptions} from '../../src/server.ts';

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

/** The pixels of a PNG of `renderToImage` that differ from the blue background, as the box around them, and the bytes. */
async function drawn(attribution: ImageOptions['attribution'], more: Partial<ImageOptions> = {}, credit = '<a href="https://tiles.test/">Tiles</a>') {
    const blue = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: []}, attribution: credit}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#0000ff'}}, {id: 'p', type: 'circle', source: 'p'}]};
    const {image} = await renderToImage({style: blue, center: [0, 0], zoom: 1, width: 400, height: 200, format: 'png', rasteriser: new Renderer(), attribution, ...more} as ImageOptions);
    const png = PNG.sync.read(Buffer.from(image)), box = {left: Infinity, top: Infinity, right: -1, bottom: -1};
    for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) {
        const i = (y * png.width + x) * 4;
        if (png.data[i] < 8 && png.data[i + 1] < 8 && png.data[i + 2] > 247) continue;
        box.left = Math.min(box.left, x); box.right = Math.max(box.right, x); box.top = Math.min(box.top, y); box.bottom = Math.max(box.bottom, y);
    }
    // (A pixel of the box beside the text, in its padding.)
    const at = ((png.height - 2) * png.width + png.width - 2) * 4;
    return {box, corner: [...png.data.subarray(at, at + 3)], width: png.width, height: png.height, data: png.data};
}
const LONG = '© Some long name of a provider of data & partners '.repeat(100);

test('renderToImage draws the attribution only when the option asks for it (#5040)', async () => {
    for (const none of [undefined, false, '', [], '<img src="https://a.test/x.png">'] as const) assert.equal((await drawn(none as string)).box.right, -1, JSON.stringify(none));
    const {box, corner} = await drawn(true);
    assert.ok(box.right === 399 && box.bottom === 199, 'in the bottom right corner ' + JSON.stringify(box));
    assert.ok(box.left > 330 && box.top === 181, 'one line of text ' + JSON.stringify(box));
    assert.ok(corner[0] > 180, 'a light box ' + corner);
    assert.deepEqual((await drawn('Tiles')).data, (await drawn(true)).data, 'the text without its link');
    assert.ok((await drawn(['Tiles', 'My own data'])).box.left < box.left, 'own credits');
});

test('the attribution in the image has the size of the pixel ratio and the colors of the scheme (#5040)', async () => {
    const one = await drawn(true), two = await drawn(true, {pixelRatio: 2});
    assert.equal(two.width, 800);
    assert.equal(two.box.top, one.box.top * 2);
    assert.ok(Math.abs(two.box.left - one.box.left * 2) <= 2, `${two.box.left} ${one.box.left}`);
    const {corner} = await drawn(true, {colorScheme: 'dark'});
    assert.ok(corner[0] < 40 && corner[2] < 100, 'a dark box ' + corner);
});

test('a long attribution stays inside the image and leaves half of it free (#5040)', async () => {
    for (const text of [LONG, 'x'.repeat(5000), '&amp;'.repeat(5000)]) for (const [width, height] of [[400, 200], [120, 60]]) {
        const {box} = await drawn(true, {width, height}, text);
        assert.ok(box.top >= height / 2 && box.right === width - 1 && box.bottom === height - 1, JSON.stringify({text: text.slice(0, 9), width, box}));
    }
});

test('the HTML for the image has the text of a hostile attribution only, escaped and bounded (#5040)', async () => {
    const html = async (attribution: string) => {
        let source = '';
        await renderToImage({style, center: [0, 0], zoom: 1, width: 256, height: 256, attribution, rasteriser: {render: async s => { source = s; return new Uint8Array([1]); }},
            fetch: (async () => new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch});
        return source.slice(source.lastIndexOf('<div'));
    };
    const hostile = await html('<a href="https://ok.test/" onclick="x()">Map</a><img src="https://bad.test/x.png">&lt;b&gt; a < b</div><style>*{color:red}</style>');
    assert.equal(hostile.match(/</g)!.length, 3, hostile);
    assert.doesNotMatch(hostile, /https?:|onclick/);
    assert.match(hostile, />Map&lt;b&gt; a /);
    const long = await html('&amp;'.repeat(5000));
    assert.equal(long.match(/&amp;/g)!.length, 1000);
    assert.match(long, /&amp;…<\/div>/);
});

test('renderToImage rejects an attribution that is not a boolean or text (#5040)', async () => {
    for (const bad of [{compact: true}, 5, [5]]) await assert.rejects(drawn(bad as unknown as string), /^Error: \[map-jr-gl\] E5040 renderToImage\(\): "attribution" is .*\. Pass true/);
});
