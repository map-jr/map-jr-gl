// A tile that fails to load answers a query with no features, so a query over many tiles still gives the features of the others (#3983).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TileBuilder} from '../../src/tiles/tiles.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const q = {source: 's', z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 60};

test('a query of a tile whose request fails (HTTP 500 or a network error) resolves with no features, and the other tile answers', async () => {
    const b = new TileBuilder((async (url: string) => {
        if (url.includes('500')) return new Response('', {status: 500});
        if (url.includes('net')) throw new TypeError('Failed to fetch');
        return new Response(bytes);
    }) as unknown as typeof fetch);
    const found = await Promise.all(['https://example.com/ok.pbf', 'https://example.com/500.pbf', 'https://example.com/net.pbf'].map(u => b.query(u, q)));
    assert.ok(found[0].length > 0);
    assert.deepEqual(found[1], []);
    assert.deepEqual(found[2], []);
});

test('a query of a tile whose bytes are a page of HTML resolves with no features, and the other tile answers (#5487)', async () => {
    const html = new TextEncoder().encode('<!DOCTYPE html><html><body>Not found</body></html>');
    const b = new TileBuilder((async (url: string) => new Response(url.includes('html') ? html : bytes)) as unknown as typeof fetch);
    const urls = ['https://example.com/ok.pbf', 'https://example.com/html.pbf'];
    const [ok, bad] = await Promise.all(urls.map(u => b.query(u, q)));
    assert.ok(ok.length > 0);
    assert.deepEqual(bad, []);
    // (As a tile that is drawn deeper than the zoom of the source, which is cut first.)
    assert.deepEqual(await b.query(urls[1], {...q, z: 15, x: 9646, y: 12320, cut: [14, 4823, 6160]} as never), []);
});
