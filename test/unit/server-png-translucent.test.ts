// pngTranslucent finds a pixel of alpha in an 8-bit RGBA PNG from its alpha channel only (#3732), for every filter of PNG.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32, deflateSync} from 'node:zlib';
import {decodePNG, pngKey, pngTranslucent} from '../../src/server/webp.ts';

const chunk = (type: string, data: Uint8Array) => {
    const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
};
const paeth = (a: number, b: number, c: number) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
/** An RGBA PNG whose row y has the filter `filter(y)` (0 none, 1 sub, 2 up, 3 average, 4 paeth). */
function png(width: number, height: number, px: (x: number, y: number) => number[], filter: (y: number) => number, colour = 6) {
    const stride = width * 4, rows: number[][] = Array.from({length: height}, (_, y) => Array.from({length: width}, (_, x) => px(x, y)).flat());
    const out: number[] = [];
    rows.forEach((row, y) => {
        const f = filter(y);
        out.push(f);
        row.forEach((v, i) => {
            const a = i >= 4 ? row[i - 4] : 0, b = y ? rows[y - 1][i] : 0, c = i >= 4 && y ? rows[y - 1][i - 4] : 0;
            out.push((v - [0, a, b, (a + b) >> 1, paeth(a, b, c)][f] + 256) & 255);
        });
    });
    const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = colour;
    return Uint8Array.from(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from(out))), chunk('IEND', Buffer.alloc(0))]));
}
const color = (x: number, y: number) => [x * 3 & 255, y * 5 & 255, (x ^ y) & 255];

for (const [name, filter] of [['none', () => 0], ['sub', () => 1], ['up', () => 2], ['average', () => 3], ['paeth', () => 4], ['mixed', (y: number) => y % 5]] as const) {
    test(`pngTranslucent: filter ${name}`, async () => {
        const wide = 70, high = 40;
        assert.equal(await pngTranslucent(png(wide, high, (x, y) => [...color(x, y), 255], filter)), false, 'opaque');
        assert.equal(await pngTranslucent(png(wide, high, (x, y) => [...color(x, y), x === 69 && y === 39 ? 254 : 255], filter)), true, 'the last pixel has alpha');
        assert.equal(await pngTranslucent(png(wide, high, (x, y) => [...color(x, y), x === 0 && y === 0 ? 0 : 255], filter)), true, 'the first pixel has alpha');
        assert.equal(await pngTranslucent(png(wide, high, (x, y) => [...color(x, y), 102], filter)), true, 'all pixels have alpha');
        const noisy = png(wide, high, (x, y) => [...color(x, y), (x * 37 + y * 11) % 7 ? 255 : 200 + (x & 15)], filter);
        assert.equal(await pngTranslucent(noisy), (await decodePNG(noisy)).data.some((v, i) => (i & 3) === 3 && v < 255), 'as decodePNG shows');
    });
}

test('pngTranslucent: a PNG without an alpha channel gives no answer', async () => {
    assert.equal(await pngTranslucent(png(8, 8, () => [1, 2, 3, 255], () => 0, 3)), undefined);
    assert.equal(await pngTranslucent(Uint8Array.from([1, 2, 3])), undefined);
});

// A header of 8192 x 2048 pixels over 5 bytes of data fails without taking the 64 MB that the header claims (#3750), and a
// valid tile still decodes as before. A subclass in the place of Uint8Array records the largest array that the decoder makes.
test('decodePNG, pngTranslucent: a header larger than the data does not allocate its size', async () => {
    const head = Buffer.alloc(13); head.writeUInt32BE(8192, 0); head.writeUInt32BE(2048, 4); head[8] = 8; head[9] = 6;
    const bad = Uint8Array.from(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.from([0, 1, 2, 3, 4]))), chunk('IEND', Buffer.alloc(0))]));
    const Original = globalThis.Uint8Array;
    let largest = 0;
    globalThis.Uint8Array = class extends Original { constructor(...a: unknown[]) { super(...(a as [number])); if (typeof a[0] === 'number') largest = Math.max(largest, a[0]); } } as Uint8ArrayConstructor;
    try {
        for (const f of [decodePNG, pngTranslucent]) {
            largest = 0;
            await assert.rejects(f(bad), /has 5 bytes of pixel data where its header of 8192 x 2048 pixels needs 67110912/);
            assert.ok(largest <= 1 << 16, `${f.name} allocated ${largest} bytes`);
        }
    } finally { globalThis.Uint8Array = Original; }
    const tile = png(300, 300, (x, y) => [...color(x, y), 255], y => y % 5), px = await decodePNG(tile);
    assert.deepEqual([px.width, px.height, px.data.length], [300, 300, 360000]);
    assert.deepEqual([...px.data.subarray(4 * (299 * 300 + 299), 4 * 300 * 300)], [...color(299, 299), 255]);
    assert.equal(await pngTranslucent(tile), false);
});

// The answer for a file is kept by its length and chunk CRCs, so a tile that is fetched again is not inflated again (#3732).
test('pngTranslucent: a tile that is checked again answers from the cache without inflating, and another tile is read', async () => {
    const opaque = png(40, 40, (x, y) => [...color(x, y), 255], () => 0), alpha = png(40, 40, (x, y) => [...color(x, y), x === 3 ? 7 : 255], () => 0);
    const broken = Uint8Array.from(opaque), at = Buffer.from(broken).indexOf('IDAT');
    assert.equal(String.fromCharCode(...broken.subarray(at, at + 4)), 'IDAT');
    for (let i = at + 6; i < at + 30; i++) broken[i] ^= 0xff;
    await assert.rejects(pngTranslucent(Uint8Array.from(broken)), 'a broken stream that was not seen before is read and fails');
    assert.equal(await pngTranslucent(opaque), false);
    assert.equal(await pngTranslucent(alpha), true);
    await assert.rejects(pngTranslucent(Uint8Array.from(broken)), 'the same length and CRCs with another stream are read again (#4073)');
    // (Without a DecompressionStream, an answer can only come from the cache.)
    const Stream = globalThis.DecompressionStream;
    globalThis.DecompressionStream = class { constructor() { throw new Error('inflated'); } } as unknown as typeof DecompressionStream;
    try {
        assert.equal(await pngTranslucent(Uint8Array.from(opaque)), false, 'a copy of the opaque tile answers from the cache');
        assert.equal(await pngTranslucent(alpha), true);
    } finally { globalThis.DecompressionStream = Stream; }
});

test('pngKey: the key has a fixed size for a file of many empty chunks, and it differs for files that differ', async () => {
    const many = Uint8Array.from(Buffer.concat([png(8, 8, () => [1, 2, 3, 255], () => 0).subarray(0, 33), ...Array.from({length: 20000}, (_, i) => chunk('teXt', Buffer.alloc(i % 2)))]));
    assert.ok((await pngKey(many)).length < 50, await pngKey(many));
    assert.notEqual(await pngKey(png(8, 8, () => [1, 2, 3, 255], () => 0)), await pngKey(png(8, 8, () => [1, 2, 4, 255], () => 0)));
});

// The cache of the answer is keyed on the content of the file, not on its CRC fields, which nobody checks: a file of the same
// length and CRC fields as an opaque tile, with a pixel of alpha, is translucent (#4073).
test('pngTranslucent: a file with the CRC fields of an opaque tile and other pixels gets its own answer', async () => {
    const stored = (raw: Buffer) => { const out = deflateSync(raw, {level: 0}); return out; };
    const make = (alpha: number) => {
        const raw = Buffer.from(Array.from({length: 8}, (_, y) => [0, ...Array.from({length: 8}, (_, x) => [x * 9 + y, 7, 7, x === 5 && y === 6 ? alpha : 255]).flat()]).flat());
        const head = Buffer.alloc(13); head.writeUInt32BE(8, 0); head.writeUInt32BE(8, 4); head[8] = 8; head[9] = 6;
        return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', stored(raw)), chunk('IEND', Buffer.alloc(0))]);
    };
    const opaque = make(255), crafted = make(1);
    assert.equal(opaque.length, crafted.length);
    // (The crafted file keeps the CRC field of the opaque file's IDAT: only the field is the same, not the data.)
    const at = 8 + 25, n = crafted.readUInt32BE(at);
    opaque.copy(crafted, at + 8 + n, at + 8 + n, at + 12 + n);
    assert.equal(await pngTranslucent(Uint8Array.from(opaque)), false);
    assert.equal(await pngTranslucent(Uint8Array.from(crafted)), true);
});
