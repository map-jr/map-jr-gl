// Unit tests for the raster tiles of the server render with inlineImages (#4335, #4336).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const style = {version: 8, sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
const png = (n: number) => new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, n]), {headers: {'content-type': 'image/png'}});

test('with inlineImages, a raster tile that answers 204 is empty and its parent does not show, but a 404 tile shows its parent (#4336)', async () => {
    const run = async (status: number) => {
        const fetch = (async (url: string) => url.endsWith('/2/1/1.png') ? new Response(status === 204 ? null : '', {status})
            : url.endsWith('/1/0/0.png') ? png(1) : url.includes('/2/') ? png(2) : new Response('', {status: 404})) as typeof fetch;
        const {svg} = await renderToSVG({style, center: [0, 0], zoom: 1, width: 300, height: 300, inlineImages: true, fetch} as never);
        return svg;
    };
    const parent = btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 1));
    assert.equal((await run(204)).includes(parent), false);
    assert.equal((await run(404)).includes(parent), true);
});

test('with inlineImages, an unrotated raster tile without alpha is drawn on whole pixels, as the URL path draws it (#4335)', async () => {
    const fetch = (async () => png(2)) as typeof fetch;
    const {svg} = await renderToSVG({style, center: [13.418056, 52.499167], zoom: 16, width: 300, height: 300, inlineImages: true, fetch} as never);
    const offsets = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)"[^>]*><image href="data/g)].map(m => m[1].split(' ').slice(4).map(Number));
    assert.ok(offsets.length > 0, svg.slice(0, 600));
    for (const [x, y] of offsets) assert.ok(Number.isInteger(x) && Number.isInteger(y), `offset ${x} ${y}`);
});
