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
        /^Error: \[map-jr-gl\] E1163 the request for the tile https:\/\/tiles\.test\/\d\/\d\/\d\.png failed: HTTP 500$/);
});

test('with inlineImages, a raster tile that answers 404 or 204 is an empty tile, as a vector tile is, and the render continues (#3203)', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    // At zoom 1 a view of 300 px around [0, 0] shows four tiles of 256 px at zoom 2. The tile 2/1/1 answers 404, and 2/2/1 answers 204. The ancestors answer 404 too, so the holes stay (#3309).
    const fetch = (async (url: string) => url.endsWith('/2/1/1.png') ? new Response('', {status: 404}) : url.endsWith('/2/2/1.png') ? new Response(null, {status: 204})
        : url.includes('/2/') ? new Response(png, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404})) as typeof fetch;
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    let svg = '';
    try { ({svg} = await renderToSVG({style: rasterStyle, center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch} as never)); } finally { console.warn = warn; }
    assert.deepEqual(warnings, []);
    assert.equal(svg.match(/<image xlink:href="data:image\/png;base64,iVBORw=="/g)?.length, 2, svg);
});

test('with inlineImages, a raster tile that answers 404 is drawn as the part of its parent, clipped to the area of the tile (#3309)', async () => {
    const parent = new Uint8Array([0x89, 0x50, 0x4e, 0x47]), child = new Uint8Array([0x89, 0x50, 0x4e, 0x48]);
    const asked: string[] = [];
    // The view shows the four tiles of zoom 2 that meet at [0, 0]. The tile 2/1/1 answers 404, and its parent 1/0/0 exists.
    const fetch = (async (url: string) => { asked.push(url); return url.endsWith('/2/1/1.png') ? new Response('', {status: 404})
        : url.endsWith('/1/0/0.png') ? new Response(parent, {headers: {'content-type': 'image/png'}})
        : url.includes('/2/') ? new Response(child, {headers: {'content-type': 'image/png'}}) : new Response('', {status: 404}); }) as typeof fetch;
    const {svg} = await renderToSVG({style: rasterStyle, center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch} as never);
    const uri = (b: Uint8Array) => `data:image/png;base64,${Buffer.from(b).toString('base64')}`;
    assert.equal(svg.split(uri(child)).length - 1, 3, svg);
    assert.equal(svg.split(uri(parent)).length - 1, 1, svg);
    // The parent is clipped to the quarter of it that the missing tile covers.
    const at = svg.indexOf(uri(parent)), tag = svg.lastIndexOf('<g ', at), id = /clip-path="url\(#(c\d+)\)"/.exec(svg.slice(tag, at))?.[1];
    assert.ok(id, svg);
    const rect = new RegExp(`<clipPath id="${id}"><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"`).exec(svg);
    assert.ok(rect, svg);
    assert.equal(+rect[3], +rect[4]);
    assert.ok(+rect[3] >= 1024 && +rect[3] < 1100, String(rect));
    assert.equal(asked.filter(u => u.endsWith('/1/0/0.png')).length, 1);
});
