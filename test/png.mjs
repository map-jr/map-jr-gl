// A PNG for the routes of the browser tests (test/host.mjs, test/interact.mjs).
import {crc32, deflateSync} from 'node:zlib';

/** A PNG of `size` by `size` pixels in one colour ([r, g, b]). */
export const solidPNG = (size, [r, g, b]) => {
    const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
    const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(size * 3).map((_, i) => [r, g, b][i % 3])]);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array(size).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
};

/** A PNG of `width` by `height` pixels whose left half is one color and whose right half is another (a sprite sheet with two images side by side). */
export const halvesPNG = (width, height, left, right) => {
    const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
    const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({length: width * 3}, (_, i) => (i / 3 < width / 2 ? left : right)[i % 3]))]);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(Array(height).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
};

/** A PNG of `width` by `height` pixels with alpha, where `px(x, y)` gives each pixel as [r, g, b, a]. */
export const rgbaPNG = (width, height, px) => {
    const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(body)); return Buffer.concat([len, body, crc]); };
    const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 6;
    const rows = Array.from({length: height}, (_, y) => Buffer.from([0, ...Array.from({length: width}, (_, x) => px(x, y)).flat()]));
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
};

/** A sprite sheet of 32 by 24 pixels: the distance field of a disc of radius 8 at (12, 12) (an SDF icon of 24 by 24, the edge at 0.75 and one pixel an eighth of the field) and an opaque blue square of 8 pixels at (24, 0). */
export const sdfSheetPNG = () => rgbaPNG(32, 24, (x, y) => x < 24
    ? [255, 255, 255, Math.round(255 * Math.min(1, Math.max(0, 0.75 + (8 - Math.hypot(x + 0.5 - 12, y + 0.5 - 12)) / 8)))]
    : y < 8 ? [0, 0, 255, 255] : [0, 0, 0, 0]);
