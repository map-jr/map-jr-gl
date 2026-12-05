// Unit tests for the errors of the server renderer when a request has an HTTP error status (#1205).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const notFound = (async () => new Response('', {status: 404})) as typeof fetch;

test('a style URL that answers 404 rejects with a [map-jr-gl] error that names the style and the status', async () => {
    await assert.rejects(renderToSVG({style: 'https://styles.test/style.json', center: [0, 0], zoom: 1, width: 100, height: 100, fetch: notFound}),
        /^Error: \[map-jr-gl\] E1163 the request for the style https:\/\/styles\.test\/style\.json failed: HTTP 404$/);
});

const rasterStyle = {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};

test('a raster tile that answers 500 with inlineImages rejects with a [map-jr-gl] error', async () => {
    const fetch = (async () => new Response('', {status: 500})) as typeof fetch;
    await assert.rejects(renderToSVG({style: rasterStyle, center: [0, 0], zoom: 1, width: 100, height: 100, inlineImages: true, fetch} as never),
        /^Error: \[map-jr-gl\] E1163 the request for the image https:\/\/tiles\.test\/\d\/\d\/\d\.png failed: HTTP 500$/);
});

test('with inlineImages, a raster tile that answers 404 or 204 is an empty tile, as a vector tile is, and the render continues (#3203)', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    // At zoom 1 a view of 300 px around [0, 0] shows four tiles of 256 px at zoom 2. The tile 2/1/1 answers 404, and 2/2/1 answers 204.
    const fetch = (async (url: string) => url.endsWith('/2/1/1.png') ? new Response('', {status: 404}) : url.endsWith('/2/2/1.png') ? new Response(null, {status: 204})
        : new Response(png, {headers: {'content-type': 'image/png'}})) as typeof fetch;
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    let svg = '';
    try { ({svg} = await renderToSVG({style: rasterStyle, center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch} as never)); } finally { console.warn = warn; }
    assert.deepEqual(warnings, []);
    assert.equal(svg.match(/<image href="data:image\/png;base64,iVBORw=="/g)?.length, 2, svg);
});
