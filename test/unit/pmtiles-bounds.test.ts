// The PMTiles reader bounds a range request and the decompressed size of a directory, the metadata and a tile, and only that part fails (#4079).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {PMTiles, tileId} from '../../src/tiles/pmtiles.ts';

/** An archive of one gzip tile 0/0/0 and the tile 1/0/0 of 3 bytes, with an uncompressed root directory of `rootLength` (or its real length). */
function archive(tile: Uint8Array, rootLength?: number) {
    const varints = (ns: number[]) => ns.flatMap(n => { const out = []; for (; n >= 128; n = Math.floor(n / 128)) out.push(n % 128 | 128); return [...out, n]; });
    const small = gzipSync(new Uint8Array([1, 2, 3])), dir = varints([2, tileId(0, 0, 0), tileId(1, 0, 0) - tileId(0, 0, 0), 1, 1, tile.length, small.length, 1, 0]);
    const file = new Uint8Array(127 + dir.length + tile.length + small.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true);
    if (rootLength === undefined) v.setUint32(16, dir.length, true); else { v.setUint32(16, rootLength % 2 ** 32, true); v.setUint32(20, Math.floor(rootLength / 2 ** 32), true); }
    v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 2; file[99] = 1; file[101] = 1;
    file.set(dir, 127); file.set(tile, 127 + dir.length); file.set(small, 127 + dir.length + tile.length);
    return file;
}

function server(file: Uint8Array) {
    const ranges: string[] = [];
    const fetch = (async (_url: string, init?: RequestInit) => {
        const range = (init?.headers as Record<string, string>)?.Range ?? '';
        ranges.push(range);
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec(range)!;
        return new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206});
    }) as typeof fetch;
    return {fetch, ranges};
}

test('PMTiles: a tile that decompresses to more than 64 MB fails alone with E4079 (#4079)', async () => {
    const bomb = gzipSync(new Uint8Array((64 << 20) + 1));
    const {fetch} = server(archive(bomb));
    const pm = new PMTiles('https://tiles.test/bomb.pmtiles', fetch);
    await assert.rejects(pm.tile(0, 0, 0), /^Error: \[map-jr-gl\] E4079 PMTiles https:\/\/tiles\.test\/bomb\.pmtiles: the tile 0\/0\/0 is larger than 64 MB/);
    assert.deepEqual([...(await pm.tile(1, 0, 0))!], [1, 2, 3]);
});

test('PMTiles: a root directory of 2^40 bytes is not requested (#4079)', async () => {
    const {fetch, ranges} = server(archive(gzipSync(new Uint8Array(4)), 2 ** 40));
    await assert.rejects(new PMTiles('https://tiles.test/big.pmtiles', fetch).tile(0, 0, 0), /\[map-jr-gl\] E4079 PMTiles https:\/\/tiles\.test\/big\.pmtiles: the range of 1099511627776 bytes/);
    assert.deepEqual(ranges, ['bytes=0-16383']);
});
