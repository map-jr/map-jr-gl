// pngTranslucent finds a pixel of alpha in an 8-bit RGBA PNG from its alpha channel only (#3732), for every filter of PNG.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crc32, deflateSync} from 'node:zlib';
import {decodePNG, pngTranslucent} from '../../src/server/webp.ts';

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
