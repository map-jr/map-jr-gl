// What a tile worker keeps of the tiles that it fetched and of the elevation tiles that it decoded has a limit in bytes, and not only in tiles (#5510).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TileBuilder} from '../../src/tiles/tiles.ts';

const LIMIT = 16 << 20;

test('the bytes of the fetched tiles stay within 16 MB, and the last tile stays', async () => {
    // (Zeros after the end of a tile are no fields, so this is an empty tile of 1 MB.)
    const b = new TileBuilder((async () => new Response(new Uint8Array(1 << 20))) as unknown as typeof fetch), kept = (b as unknown as {recent: Map<string, Uint8Array>}).recent;
    for (let i = 0; i < 40; i++) await b.query(`https://example.com/${i}.pbf`, {source: 's', z: 14, x: 0, y: 0, px: 0, py: 0, radius: 1});
    assert.equal([...kept.values()].reduce((n, v) => n + v.length, 0), LIMIT);
    assert.ok(kept.has('s|https://example.com/39.pbf'));
});

test('the decoded elevation tiles of contour lines stay within 16 MB, and small ones are kept as before', async () => {
    const b = new TileBuilder((async () => new Response(new Uint8Array(8))) as unknown as typeof fetch) as unknown as {dems: Map<string, {bytes?: number}>; loadDEM(url: string, encoding: string, code: unknown, seen: () => void): Promise<unknown>};
    const load = async (size: number, n: number, name: string) => { for (let i = 0; i < n; i++) await b.loadDEM(name + i, 'terrarium', {decodeDEM: async () => ({width: size, height: size, data: new Float32Array(size * size)})}, () => {}); await new Promise(r => setTimeout(r)); };
    b['decoder' as never] = (async () => undefined) as never;
    await load(512, 40, 'https://example.com/a');
    assert.equal(b.dems.size, 16);
    await load(256, 40, 'https://example.com/b');
    assert.equal(b.dems.size, 40);
});
