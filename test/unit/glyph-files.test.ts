// The atlas keeps the glyph files up to a number of bytes. Past it, a file that was not read for some seconds keeps only
// the glyphs that were used, and another glyph of it needs a new request (#5076).
import {test, mock} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas} = await import('../../src/labels/text.ts'), {finalFailure} = await import('../../src/tiles/requests.ts');

const FONT = '400|x|0|Noto Sans Regular', SIDE = 26;
const varint = (n: number) => { const out: number[] = []; do { out.push(n & 127 | (n > 127 ? 128 : 0)); n >>>= 7; } while (n); return out; };
const part = (field: number, bytes: number[]) => [field << 3 | 2, ...varint(bytes.length), ...bytes];
/** A glyph file with 256 glyphs of 26 × 26 pixels with their border, each filled with a number of its own: about 180 KB. */
const glyphFile = (range: number) => {
    const glyphs: number[] = [];
    for (let i = 0; i < 256; i++) {
        const id = range * 256 + i;
        glyphs.push(...part(3, [8, ...varint(id), ...part(2, Array(SIDE * SIDE).fill(id % 251)), 24, SIDE - 6, 32, SIDE - 6, 56, 20]));
    }
    return new Uint8Array(part(1, glyphs));
};

/** An atlas whose glyph files come from `glyphFile`, with a clock that the test moves. */
function setup() {
    const atlas = new GlyphAtlas('sans-serif') as any, requests: number[] = [], state = {now: 1000, online: true};
    atlas.ctx = {canvas: {width: 2048, height: 256}, font: '', measureText: () => ({width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}), fillText() {}, clearRect() {}};
    atlas.newContext = () => atlas.ctx; atlas.flush = () => atlas.drawnSent();
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    atlas.fetchGlyphs = (url: string) => {
        const range = +/(\d+)-\d+\.pbf/.exec(url)![1] / 256;
        requests.push(range);
        return state.online ? Promise.resolve(new Response(glyphFile(range))) : Promise.reject(new TypeError('offline'));
    };
    const arrived = async () => { while (atlas.loading) await new Promise(r => setImmediate(r)); };
    /** Draws a character: asks for it, waits for its file, and asks again, as the engine does. */
    const draw = async (code: number) => { let g = atlas.glyph(String.fromCodePoint(code), FONT); if (atlas.loading) { await arrived(); g = atlas.glyph(String.fromCodePoint(code), FONT); } return g; };
    const kept = () => [...atlas.ranges.values()].reduce((n: number, f: any) => {
        const buffers = new Set<ArrayBuffer>();
        for (const g of f?.glyphs.values() ?? []) if (g?.bitmap) buffers.add(g.bitmap.buffer);
        for (const b of buffers) n += b.byteLength;
        return n;
    }, 0) as number;
    const pixel = (g: any) => atlas.data[(g.y + 10) * atlas.width + g.x + 10];
    return {atlas, requests, state, draw, kept, pixel, arrived};
}
const code = (range: number, i: number) => range * 256 + i;

test('glyph files: old files shrink to the glyphs that were used, which need no request when the atlas is emptied', async () => {
    const {atlas, requests, state, draw, kept, pixel} = setup();
    const clock = mock.method(performance, 'now', () => state.now);
    try {
        for (let r = 0x50; r < 0x50 + 80; r++) { await draw(code(r, 1)); await draw(code(r, 2)); state.now += 1000; }
        assert.equal(requests.length, 80);
        // (80 files have about 14 MB. The limit is 8 MB, and the files of the last 30 seconds stay.)
        assert.ok(kept() < 8.3e6, `${kept()} bytes`);
        assert.ok(kept() > 6e6, 'the newest files stay whole');
        atlas.clear();
        const g = await draw(code(0x50, 1));
        assert.equal(pixel(g), code(0x50, 1) % 251, 'the glyph has its own pixels');
        assert.equal(g.file, true);
        assert.equal(requests.length, 80, 'no request for a glyph that was used');
    } finally { clock.mock.restore(); }
});

test('glyph files: another glyph of a file that has shrunk is requested once and drawn from the file', async () => {
    const {requests, state, draw, pixel, atlas} = setup();
    const clock = mock.method(performance, 'now', () => state.now);
    try {
        for (let r = 0x50; r < 0x50 + 80; r++) { await draw(code(r, 1)); state.now += 1000; }
        const g = await draw(code(0x50, 9));
        assert.equal(pixel(g), code(0x50, 9) % 251);
        assert.deepEqual(requests.slice(80), [0x50]);
        await draw(code(0x50, 10));
        assert.equal(requests.length, 81, 'the file is whole again');
        // The characters that were asked for before the second request are still known after the file has shrunk again.
        for (let r = 0xb0; r < 0xb0 + 60; r++) { if (r >= 0xd8) break; await draw(code(r, 1)); state.now += 1000; }
        for (let r = 0x20; r < 0x40; r++) { await draw(code(r, 1)); state.now += 1000; }
        const n = requests.length;
        atlas.clear();
        for (const i of [1, 9, 10]) assert.equal(pixel(await draw(code(0x50, i))), code(0x50, i) % 251);
        assert.equal(requests.length, n);
    } finally { clock.mock.restore(); }
});

test('glyph files: files that were read in the last seconds stay whole, however many they are', async () => {
    const {requests, state, draw} = setup();
    const clock = mock.method(performance, 'now', () => state.now);
    try {
        for (let r = 0x50; r < 0x50 + 80; r++) await draw(code(r, 1));
        for (let r = 0x50; r < 0x50 + 80; r++) await draw(code(r, 2));
        assert.equal(requests.length, 80, 'a view that needs many files does not request one of them again');
    } finally { clock.mock.restore(); }
});

test('glyph files: a map that rests lets the files go some seconds later', async () => {
    const {state, draw, kept} = setup(), later: (() => void)[] = [];
    const clock = mock.method(performance, 'now', () => state.now), timers = mock.method(globalThis, 'setTimeout', (f: () => void) => later.push(f));
    try {
        for (let r = 0x50; r < 0x50 + 80; r++) await draw(code(r, 1));
        assert.ok(kept() > 13e6, `${kept()} bytes`);
        assert.equal(later.length, 1, 'one timer');
        state.now += 30000; later.shift()!();
        assert.ok(kept() < 8.3e6, `${kept()} bytes`);
        assert.equal(later.length, 0, 'no timer when there is nothing left to do');
    } finally { clock.mock.restore(); timers.mock.restore(); }
});

test('glyph files: without a network, the glyphs that were used stay and the canvas draws another one', async () => {
    const {requests, state, draw, pixel, atlas} = setup();
    const clock = mock.method(performance, 'now', () => state.now), timers = mock.method(globalThis, 'setTimeout', () => 0);
    try {
        for (let r = 0x50; r < 0x50 + 80; r++) { await draw(code(r, 1)); state.now += 1000; }
        state.online = false;
        const errors: Error[] = []; atlas.onGlyphsError = (e: Error) => errors.push(e);
        const g = await draw(code(0x50, 9));
        assert.equal(g.file, undefined, 'drawn with the canvas');
        assert.equal(errors.length, 1);
        await draw(code(0x50, 10));
        assert.equal(requests.length, 81, 'one request, and not one for each character');
        atlas.clear();
        assert.equal(pixel(await draw(code(0x50, 1))), code(0x50, 1) % 251, 'the used glyph is still that of the file');
    } finally { clock.mock.restore(); timers.mock.restore(); }
});

test('glyph files: the error of a file that answers 404 names the font and text-font (#5343)', async () => {
    const {atlas, arrived} = setup(), errors: (Error & {status?: number})[] = [];
    atlas.fetchGlyphs = async () => new Response('', {status: 404});
    atlas.onGlyphsError = (e: Error) => errors.push(e);
    atlas.glyph('A', '400|x|Noto Sans Regular');
    await arrived();
    assert.equal(errors.length, 1);
    assert.match(errors[0].message, /^\[map-jr-gl\] E1163 the request for the glyphs \S+ failed: HTTP 404\. .*the font "Noto Sans Regular", set "text-font" of the layer/);
    assert.equal(errors[0].status, 404);
    assert.ok(finalFailure(errors[0]), 'no further request');
});

// A stack that starts with a generic CSS family is drawn by the browser (#5098).
test('glyph files: a stack that starts with a generic family requests no file and does not wait', () => {
    const {atlas, requests} = setup();
    atlas.warm([['system-ui Bold'], ['serif Bold Italic']]);
    for (const stack of ['system-ui Bold', 'monospace,Noto Sans Regular', 'serif Bold Italic']) {
        const g = atlas.glyph('A', `400|x|${stack}`);
        assert.ok(!g.file && g.w > 0, `${stack} is drawn with the canvas`);
    }
    assert.deepEqual(requests, []);
    assert.equal(atlas.loading, 0);
    assert.equal(atlas.waiting, false);
    atlas.glyph('A', '400|Noto Sans|Noto Sans Regular,system-ui');
    assert.deepEqual(requests, [0], 'a stack that only ends with a generic family requests its file');
});
