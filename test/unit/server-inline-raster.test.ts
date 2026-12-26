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
    const offsets = [...svg.matchAll(/<g transform="matrix\(([^)]*)\)"[^>]*><image xlink:href="data/g)].map(m => m[1].split(' ').slice(4).map(Number));
    assert.ok(offsets.length > 0, svg.slice(0, 600));
    for (const [x, y] of offsets) assert.ok(Number.isInteger(x) && Number.isInteger(y), `offset ${x} ${y}`);
});

test('with inlineImages, a raster tile that answers 404 shows an ancestor at most 10 levels above, as the map does (#4340)', async () => {
    // At zoom 12 a view of 300 px shows tiles of zoom 13. Every tile answers 404 but those of zoom 2 and 3: 13 - 3 is 10 levels.
    const run = async (z: number) => {
        const asked: string[] = [];
        const fetch = (async (url: string) => { asked.push(url); return url.includes(`/${z}/`) ? png(z) : new Response('', {status: 404}); }) as typeof fetch;
        const {svg} = await renderToSVG({style, center: [13.418056, 52.499167], zoom: 12, width: 300, height: 300, inlineImages: true, fetch} as never);
        return {svg, asked};
    };
    const uri = (n: number) => btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, n));
    assert.equal((await run(3)).svg.includes(uri(3)), true);
    const two = await run(2);
    assert.equal(two.svg.includes(uri(2)), false);
    assert.equal(two.asked.some(u => u.includes('/2/')), false, two.asked.join(' '));
});
