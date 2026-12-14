// The server render draws an upright CJK glyph of a vertical label where the glyph file of the map places it: a font whose
// ideographs sit higher than those of Noto Sans CJK moves the glyph up by the difference (#3674).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

/** A glyph file (the protobuf of MapLibre) of the characters `from` to `to` (the kana and the punctuation from U+3001 by default), each one em wide, `height` px high and with its top at `top`. */
function glyphFile(top: number, height: number, from = 0x3001, to = 0x3096) {
    const out: number[] = [], varint = (to: number[], v: number) => { for (; v > 127; v = Math.floor(v / 128)) to.push(v & 127 | 128); to.push(v); };
    const field = (to: number[], tag: number, body: number[]) => { to.push(tag); varint(to, body.length); to.push(...body); };
    const stack: number[] = [];
    field(stack, 10, [...new TextEncoder().encode('Test CJK')]);
    for (let code = from; code <= to; code++) {
        const g: number[] = [8];
        varint(g, code);
        // (Field 4 the height, 6 the top as a zigzag svarint, 7 the advance.)
        g.push(32); varint(g, height);
        g.push(48); varint(g, top < 0 ? -2 * top - 1 : 2 * top);
        g.push(56); varint(g, 24);
        field(stack, 26, g);
    }
    field(out, 10, stack);
    return new Uint8Array(out);
}

const style = (text = 'あい') => ({
    version: 8, glyphs: 'https://glyphs-top.test/{fontstack}/{range}.pbf',
    sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
    layers: [{id: 'l', type: 'symbol', source: 'p', layout: {'text-field': text, 'text-font': ['Test CJK'], 'text-size': 24, 'text-writing-mode': ['vertical'], 'text-allow-overlap': true}}],
});
/** The `y` of each upright glyph of the label `text`, with the glyph file `file`, or `file(url)` for each URL. */
async function ys(file: Uint8Array | ((url: string) => Promise<Uint8Array>), text?: string) {
    const fetch = (async (url: string) => new Response(typeof file === 'function' ? await file(url) : file)) as typeof globalThis.fetch;
    const {svg} = await renderToSVG({style: style(text), center: [0, 0], zoom: 2, width: 200, height: 200, fetch});
    return [...svg.matchAll(/<text x="[\d.]+" y="([\d.-]+)" writing-mode="vertical-rl"/g)].map(m => Number(m[1]));
}

test('an upright kana of a vertical label is drawn by the middle of the ink of its glyph file (#3674)', async () => {
    // The middle of the ink (`top` minus half the height) of Noto Sans CJK is -19 px at 24 px: such a file keeps the place.
    const noto = await ys(glyphFile(-9, 20)), higher = await ys(glyphFile(-6, 18)), lower = await ys(glyphFile(-12, 20));
    assert.equal(noto.length, 2, 'the label has two upright glyphs');
    // A middle of -15 is 4 px above that of Noto Sans CJK, and one of -22 is 3 px below it.
    assert.deepEqual(higher.map((y, i) => Math.round((y - noto[i]) * 100) / 100), [-4, -4]);
    assert.deepEqual(lower.map((y, i) => Math.round((y - noto[i]) * 100) / 100), [3, 3]);
});

test('a glyph file whose middle of the ink is no font\'s keeps the place of the glyph (#3674)', async () => {
    const noto = await ys(glyphFile(-9, 20));
    assert.deepEqual(await ys(glyphFile(1e9, 20)), noto);
    assert.deepEqual(await ys(glyphFile(-9, 2 ** 31)), noto);
});

test('an upright symbol of a glyph file ("〒") moves with the kana, as the map places it by its own top (#3674)', async () => {
    const noto = await ys(glyphFile(-9, 20), 'あ〒'), higher = await ys(glyphFile(-6, 18), 'あ〒');
    assert.equal(noto.length, 2);
    assert.deepEqual(higher.map((y, i) => Math.round((y - noto[i]) * 100) / 100), [-4, -4]);
});

test('the middle of a font stack is the median over all its glyph files, whichever loads first (#3674)', async () => {
    // The kana (3000-30FF) have the middle -15, and the 200 ideographs of 4E00-4EFF the middle of Noto Sans CJK, -19.
    const kana = glyphFile(-6, 18), ideographs = glyphFile(-9, 20, 0x4E00, 0x4EC7), wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    const first = (late: string) => async (url: string) => { if (url.includes(late)) await wait(30); return url.includes('/19968-') ? ideographs : kana; };
    // (Files that have both characters: the map draws a character that its file lacks from a local font, lower, #4027.)
    const noto = await ys(async url => url.includes('/19968-') ? glyphFile(-9, 20, 0x4E00, 0x4EC7) : glyphFile(-9, 20), 'あ一');
    assert.deepEqual(await ys(first('/12288-'), 'あ一'), noto);
    assert.deepEqual(await ys(first('/19968-'), 'あ一'), noto);
});

/** The `y` and the content of each horizontal label of `text` (its <text> element), with the glyph file `file`. */
async function horizontal(file: Uint8Array, text: string) {
    const fetch = (async () => new Response(file)) as typeof globalThis.fetch, s = style(text);
    delete (s.layers[0].layout as Record<string, unknown>)['text-writing-mode'];
    const {svg} = await renderToSVG({style: s, center: [0, 0], zoom: 2, width: 200, height: 200, fetch});
    return [...svg.matchAll(/<text x="[\d.]+" y="([\d.-]+)"[^>]*>(.*?)<\/text>/g)].map(m => [Number(m[1]), m[2]]);
}

test('a horizontal kana is drawn by the middle of the ink of its glyph file, and a Latin letter after it is not (#3762)', async () => {
    // A glyph file whose kana have the middle of ink -18 px at 24 px keeps the place of the browser's font. "a" and "b" have no
    // glyph in the file, so the map draws them from a local font, 0.88 px lower (LOCAL_DROP) than the glyph file's kana (#4138).
    const label = async (top: number, height: number) => (await horizontal(glyphFile(top, height), 'aあいb'))[0];
    const keep = await label(-8, 20);
    assert.deepEqual(keep, [keep[0], '<tspan dy="0.88">a</tspan><tspan dy="-0.88">あい</tspan><tspan dy="0.88">b</tspan>']);
    // Noto Sans CJK (-19) is 1 px lower, a middle of -15 is 3 px higher, and one of -22 is 4 px lower.
    assert.deepEqual(await label(-9, 20), [keep[0], '<tspan dy="0.88">a</tspan><tspan dy="0.12">あい</tspan><tspan dy="-0.12">b</tspan>']);
    assert.deepEqual(await label(-6, 18), [keep[0], '<tspan dy="0.88">a</tspan><tspan dy="-3.88">あい</tspan><tspan dy="3.88">b</tspan>']);
    assert.deepEqual(await label(-12, 20), [keep[0], '<tspan dy="0.88">a</tspan><tspan dy="3.12">あい</tspan><tspan dy="-3.12">b</tspan>']);
});

test('a glyph from a local font after a Latin letter of a glyph file is moved down by its own (#4138)', async () => {
    // The file has "A" and "b" (U+0041-0062) and no ideograph: "Ab東京" is drawn with "Ab" on the baseline and the ideographs
    // 0.88 px (LOCAL_DROP at 24 px) lower, as the map moves each local glyph on its own. A line of "東京" only has the same baseline.
    const file = glyphFile(-8, 20, 0x41, 0x62);
    assert.deepEqual((await horizontal(file, 'Ab東京'))[0].slice(1), ['Ab<tspan dy="0.88">東京</tspan>']);
    const [ab, jp, mix] = [await horizontal(file, 'Ab'), await horizontal(file, '東京'), await horizontal(file, 'Ab東京')];
    assert.deepEqual([jp[0][0], mix[0][0]], [ab[0][0], ab[0][0]]);
    assert.equal(jp[0][1], '<tspan dy="0.88">東京</tspan>');
});

/** The places (`x`, `y`, `rotate`) of the glyphs of the label `text` along a line, with the glyph file `file`; or with `pitch`, the `transform` and `y` of each glyph on the ground. */
async function along(file: Uint8Array, text: string, pitch = 0) {
    const fetch = (async () => new Response(file)) as typeof globalThis.fetch, s = style(text);
    s.sources.p.data = {type: 'LineString', coordinates: [[-40, -20], [40, 20]]} as never;
    s.layers[0].layout = {...s.layers[0].layout, 'symbol-placement': 'line', 'text-writing-mode': undefined as never, ...pitch && {'text-pitch-alignment': 'map'}};
    const {svg} = await renderToSVG({style: s, center: [0, 0], zoom: 1, pitch, width: 300, height: 300, fetch});
    if (pitch) return [...svg.matchAll(/<text transform="matrix\(([^)]*)\)"(?: y="([\d.-]+)")?>/g)].map(m => [...m[1].split(' ').map(Number), Number(m[2] ?? 0)]);
    const m = svg.match(/<text text-anchor="start" xml:space="preserve" x="([^"]*)" y="([^"]*)" rotate="([^"]*)"/)!;
    return m.slice(1).map(v => v.split(' ').map(Number));
}

test('a kana of a label along a line moves by the middle of the ink of its glyph file in the frame of the glyph (#3768)', async () => {
    // A middle of -18 keeps the place of the browser's font, and one of -22 is 4 px lower, across the line: the place moves by
    // (-4 sin a, 4 cos a) for a glyph turned by `a`. "a" has no glyph in the file and keeps its place.
    const [x0, y0, r] = await along(glyphFile(-8, 20), 'aあい'), [x1, y1, r1] = await along(glyphFile(-12, 20), 'aあい');
    assert.equal(x0.length, 3);
    assert.deepEqual(r1, r);
    assert.ok(r.some(a => Math.abs(a) > 5), 'the line is not level');
    const round = (v: number) => Math.round(v * 10) / 10 + 0;
    assert.deepEqual(x1.map((x, i) => round(x - x0[i])), r.map((a, i) => i ? round(-4 * Math.sin(a * Math.PI / 180)) : 0));
    assert.deepEqual(y1.map((y, i) => round(y - y0[i])), r.map((a, i) => i ? round(4 * Math.cos(a * Math.PI / 180)) : 0));
});

test('a kana of a label along a line on the ground of a tilted map moves by the middle of the ink of its glyph file (#3768)', async () => {
    const keep = await along(glyphFile(-8, 20), 'aあい', 50), lower = await along(glyphFile(-12, 20), 'aあい', 50);
    assert.equal(keep.length, 3);
    assert.deepEqual(lower.map(g => g.slice(0, 6)), keep.map(g => g.slice(0, 6)));
    assert.deepEqual(keep.map(g => g[6]), [0, 0, 0]);
    // (The glyph moves 4 px at the size of the label, which is a little below 24 px at this place of the tilted map.)
    assert.deepEqual(lower.map(g => Math.round(g[6])), [0, 4, 4]);
});
