// A tile worker without OffscreenCanvas (WebKit on Windows) decodes PNG and lossless WebP elevation tiles with the decoder
// of the server renderer (#4982). An image that it cannot decode fails on every request, so its error is final and the
// engine asks once (#3014).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32, deflateSync} from 'node:zlib';

const g = globalThis as any;
g.__VERSION__ = 'test';
g.__DEV__ = false;
const {TileBuilder} = await import('../../src/tiles/tiles.ts');
const {finalFailure} = await import('../../src/tiles/requests.ts');

const chunk = (type: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
};
/** An RGB PNG of `w` x `w` pixels of one color, without filters. */
function png(w: number, rgb: number[]) {
    const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(w, 4); head[8] = 8; head[9] = 2;
    const raw = Buffer.from(Array.from({length: w}, () => [0, ...Array.from({length: w}, () => rgb).flat()]).flat());
    return Uint8Array.from(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** Runs `f` as in a worker that has `createImageBitmap` and no `OffscreenCanvas`. */
async function withoutOffscreenCanvas(f: () => Promise<void>) {
    const saved = [g.createImageBitmap, g.OffscreenCanvas];
    g.createImageBitmap = () => Promise.reject(new Error('createImageBitmap is not used without OffscreenCanvas'));
    delete g.OffscreenCanvas;
    try { await f(); } finally {
        g.createImageBitmap = saved[0];
        if (saved[1] === undefined) delete g.OffscreenCanvas; else g.OffscreenCanvas = saved[1];
    }
}
const answer = (bytes: Uint8Array) => (() => Promise.resolve(new Response(bytes as BlobPart, {status: 200}))) as typeof fetch;

test('elevation tile without OffscreenCanvas: a PNG tile gives its heights (#4982)', () => withoutOffscreenCanvas(async () => {
    // Terrarium: (R * 256 + G + B / 256) - 32768 = 144.5 for R = 128, G = 144, B = 128.
    const b = new TileBuilder(answer(png(4, [128, 144, 128])));
    const t = await b.loadElevation({id: 1, url: 'https://x.test/0/0/0.png', encoding: 'terrarium'});
    assert.ok(t, 'no tile');
    assert.equal(t.width, 4);
    assert.deepEqual([t.lo, t.hi], [144.5, 144.5]);
    assert.equal(t.grid.lo + t.grid.h[5] * t.grid.step, 144.5);
}));

test('elevation tile without OffscreenCanvas: an image that cannot be decoded gives a final error (#3014)', () => withoutOffscreenCanvas(async () => {
    const b = new TileBuilder(answer(new Uint8Array([1, 2, 3])));
    const e = await b.loadElevation({id: 1, url: 'https://x.test/0/0/0.png', encoding: 'terrarium'}).catch(e => e);
    assert.ok(e instanceof Error, 'no error');
    assert.ok(finalFailure(e), 'the engine would request the tile again');
}));

test('elevation tile without OffscreenCanvas: the page gives the pixels of a format that the worker cannot read (#4994)', () => withoutOffscreenCanvas(async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]), asked: Uint8Array[] = [];
    const b = new TileBuilder(answer(jpeg));
    b.onPage = (bytes: Uint8Array) => { asked.push(bytes); return Promise.resolve({width: 2, height: 2, data: new Uint8Array(Array.from({length: 4}, () => [128, 144, 128, 255]).flat())}); };
    const t = await b.loadElevation({id: 1, url: 'https://x.test/0/0/0.jpg', encoding: 'terrarium'});
    assert.ok(t, 'no tile');
    assert.deepEqual([t.lo, t.hi, asked.length], [144.5, 144.5, 1]);
    assert.deepEqual([...asked[0]], [...jpeg]);
    b.onPage = () => Promise.reject(new Error('not an image'));
    const e = await b.loadElevation({id: 2, url: 'https://x.test/0/0/1.jpg', encoding: 'terrarium'}).catch((e: Error) => e);
    assert.ok(finalFailure(e as Error), 'the engine would request the tile again');
}));
