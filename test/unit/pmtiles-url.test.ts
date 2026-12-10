// A source `url` that ends in `.pmtiles` is read as a PMTiles archive, as if it started with `pmtiles://` (#4100).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isPmtiles, resolveStyle} from '../../src/style/resolve.ts';
import {renderToSVG} from '../../src/server.ts';
import {tileId} from '../../src/tiles/pmtiles.ts';

test('isPmtiles reads the path of the URL: query, hash and case do not matter', () => {
    for (const u of ['https://a.test/w.pmtiles', 'https://a.test/w.pmtiles?v=2', 'https://a.test/w.pmtiles#x', 'https://a.test/W.PmTiles', 'w.pmtiles', '../data/w.pmtiles?v=1#h', 'pmtiles://https://a.test/w.pmtiles']) assert.ok(isPmtiles(u), u);
    for (const u of ['https://a.test/tiles.json', 'https://a.test/w.pmtiles.json', 'https://a.test/x?f=w.pmtiles', 'https://a.test/x#w.pmtiles', 'cog://https://a.test/w.pmtiles', 'https://a.test/pmtiles']) assert.ok(!isPmtiles(u), u);
});

function archive() {
    const file = new Uint8Array(127 + 5), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, 5, true); v.setUint32(56, 127 + 5, true);
    file[97] = 1; file[98] = 1; file[99] = 2;
    return file;
}

test('a plain .pmtiles URL, also relative to the style URL, becomes the tiles of the archive; other URLs are fetched as TileJSON', async () => {
    const asked: string[] = [], file = archive();
    const fetch = (async (url: string, init?: RequestInit) => {
        asked.push(String(url));
        if (String(url).endsWith('.json')) return Response.json({tiles: ['https://a.test/{z}/{x}/{y}.pbf']});
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init?.headers as Record<string, string>)?.Range ?? '') ?? [];
        return a ? new Response(file.subarray(+a, +b + 1), {status: 206}) : new Response(file);
    }) as typeof globalThis.fetch;
    const style = {version: 8, sources: {a: {type: 'vector', url: 'https://a.test/w.pmtiles?v=2'}, b: {type: 'vector', url: 'pmtiles://https://a.test/w.pmtiles?v=2'}, c: {type: 'vector', url: 'w.pmtiles'}, d: {type: 'vector', url: 'https://a.test/t.json'}}, layers: []};
    const r = await resolveStyle(style, fetch, 'https://a.test/styles/s.json');
    const t = (n: string) => r.sources?.[n]?.tiles?.[0];
    assert.equal(t('a'), 'pmtiles://https://a.test/w.pmtiles?v=2/{z}/{x}/{y}');
    assert.equal(t('b'), t('a'));
    assert.equal(t('c'), 'pmtiles://https://a.test/styles/w.pmtiles/{z}/{x}/{y}');
    assert.equal(t('d'), 'https://a.test/{z}/{x}/{y}.pbf');
});

test('the server render draws a raster source with a plain .pmtiles URL', async () => {
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/q0eh2QAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
    const dir = [1, tileId(0, 0, 0), 1, png.length, 1], file = new Uint8Array(127 + dir.length + png.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 1; file[99] = 2; file.set(dir, 127); file.set(png, 127 + dir.length);
    const fetch = (async (_url: string, init?: RequestInit) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init?.headers as Record<string, string>)?.Range ?? '') ?? [];
        return a ? new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206}) : new Response(file);
    }) as typeof globalThis.fetch;
    const style = {version: 8, sources: {r: {type: 'raster', url: 'https://tiles.test/r.pmtiles', tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};
    const {svg} = await renderToSVG({center: [0, 0], zoom: 0, width: 256, height: 256, style, fetch, inlineImages: true});
    assert.match(svg, /<image[^>]*href="data:image\/png;base64,iVBORw0KGgo/);
});
