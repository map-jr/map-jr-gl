// A response body and a decoded image of another party are bounded before the map holds them (#4068).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkEncoded, imageSize, MAX_GEOJSON_BYTES, MAX_TILE_BYTES, MAX_TILE_PIXELS, readBody, readJSON} from '../../src/tiles/bounds.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';

/** A body of `chunks` parts of 1 MB with no Content-Length, as a compressed response that the browser expands. */
function endless(chunks = Infinity) {
    const log = {read: 0, cancelled: false}, part = new Uint8Array(1 << 20);
    const body = new ReadableStream<Uint8Array>({
        pull(c) { if (log.read >= chunks) return c.close(); log.read++; c.enqueue(part); },
        cancel() { log.cancelled = true; },
    });
    return {res: new Response(body), log};
}

/** A PNG header of `w` x `h` pixels, and nothing after it. */
const png = (w: number, h: number) => {
    const b = new Uint8Array(33), v = new DataView(b.buffer);
    b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
    v.setUint32(16, w); v.setUint32(20, h);
    return b;
};

test('M8: a body read stops and cancels above its bound, also without Content-Length', async () => {
    const {res, log} = endless();
    await assert.rejects(readBody(res, MAX_TILE_BYTES, 'tile', 'https://example.com/1/2/3.pbf'), (e: any) => e.final && /E1163 .*tile https:\/\/example.com\/1\/2\/3\.pbf.*more than 33554432 bytes/.test(e.message));
    assert.ok(log.cancelled && log.read <= 33, JSON.stringify(log));
});

test('M8: a Content-Length above the bound rejects before the body is read', async () => {
    const {res, log} = endless(1);
    const big = new Response(res.body, {headers: {'content-length': String(MAX_GEOJSON_BYTES + 1)}});
    await assert.rejects(readJSON(big, MAX_GEOJSON_BYTES, 'GeoJSON', 'https://example.com/a.geojson'), /GeoJSON https:\/\/example.com\/a\.geojson failed: the response has more than/);
    assert.equal(log.read, 0);
});

test('M8: a body within the bound is read whole, from several parts', async () => {
    const {res} = endless(3);
    assert.equal((await readBody(res, MAX_TILE_BYTES, 'tile', 'u')).length, 3 << 20);
    assert.deepEqual(await readJSON(new Response('{"a":1}'), 100, 'source', 'u'), {a: 1});
});

test('M8: the tile worker fails a vector tile that expands above the bound, and the next tile loads', async () => {
    const {res, log} = endless();
    let first = true;
    const b = new TileBuilder((async () => first ? (first = false, res) : new Response(new Uint8Array(0))) as unknown as typeof fetch);
    b.setStyle([{id: 'f', type: 'fill', source: 's', 'source-layer': 'water'}] as any);
    const req: TileRequest = {id: 1, source: 's', url: 'https://example.com/t.pbf', z: 0, overscaled: false};
    await assert.rejects(b.loadIR(req), /more than 33554432 bytes/);
    assert.ok(log.cancelled);
    await b.loadIR({...req, id: 2, url: 'https://example.com/u.pbf'});
});

test('M7: the size of PNG, GIF, JPEG and WebP images is read from the header', () => {
    assert.deepEqual(imageSize(png(512, 256)), [512, 256]);
    assert.deepEqual(imageSize(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x00, 0x02, 0x00, 0x01])), [512, 256]);
    // JPEG: SOI, an APP0 segment of 4 bytes, then SOF0 (length, precision, height, width).
    assert.deepEqual(imageSize(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x01, 0x00, 0x02, 0x00])), [512, 256]);
    const webp = (chunk: string, data: number[]) => new Uint8Array([...'RIFF'].map(c => c.charCodeAt(0)).concat([0, 0, 0, 0], [...'WEBP' + chunk].map(c => c.charCodeAt(0)), [0, 0, 0, 0], data, Array(12).fill(0)));
    assert.deepEqual(imageSize(webp('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, 0x00, 0x02, 0x00, 0x01])), [512, 256]);
    // VP8L: the signature, then width - 1 and height - 1 in 14 bits each.
    const bits = 511 | 255 << 14;
    assert.deepEqual(imageSize(webp('VP8L', [0x2f, bits & 255, bits >> 8 & 255, bits >> 16 & 255, bits >>> 24])), [512, 256]);
    assert.deepEqual(imageSize(webp('VP8X', [0, 0, 0, 0, 0xff, 0x01, 0, 0xff, 0, 0])), [512, 256]);
    assert.equal(imageSize(new Uint8Array([1, 2, 3])), undefined);
});

test('M7: an image tile above the bound fails before it is decoded', async () => {
    assert.throws(() => checkEncoded(png(8192, 8192), MAX_TILE_PIXELS, 'tile', 'https://example.com/t.png'), /tile https:\/\/example.com\/t\.png failed: the image has 8192 x 8192 pixels, more than 16777216 pixels/);
    assert.doesNotThrow(() => checkEncoded(png(4096, 4096), MAX_TILE_PIXELS, 'tile', 'u'));
    // (Node.js has no createImageBitmap: a tile that reached the decode would fail with another message.)
    const b = new TileBuilder((async () => new Response(png(8192, 8192))) as unknown as typeof fetch);
    await assert.rejects(b.loadImage({id: 1, url: 'https://example.com/t.png'} as any), (e: any) => e.final && /8192 x 8192 pixels/.test(e.message));
    await assert.rejects(b.loadElevation({id: 2, url: 'https://example.com/d.png', encoding: 'mapbox'} as any), /8192 x 8192 pixels/);
});

test('M7: a DEM tile whose header is not read (AVIF) is checked once it is decoded', async () => {
    const avif = new Uint8Array([0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66]);
    const big = {width: 8192, height: 8192, data: new Uint8Array(4)};
    const b = new TileBuilder((async () => new Response(avif)) as unknown as typeof fetch);
    b.decodeImage = () => big;
    await assert.rejects(b.loadElevation({id: 3, url: 'https://example.com/d.avif', encoding: 'mapbox'} as any), (e: any) => /tile https:\/\/example.com\/d\.avif failed: the image has 8192 x 8192 pixels/.test(e.message));
    const {decodeDEM} = await import('../../src/tiles/contour.ts');
    await assert.rejects(decodeDEM(avif, 'mapbox', () => big, 'https://example.com/c.avif'), /tile https:\/\/example.com\/c\.avif failed: the image has 8192 x 8192 pixels/);
});
