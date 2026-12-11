// Line breaking measures the whole paragraph and each word of a label. Complex text is one atlas entry for each piece,
// so only the lines that the label draws may go into the atlas, or a view of Burmese labels fills it (#3045).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const mod = await import('../../src/labels/text.ts') as any, {GlyphAtlas} = mod;

test('a wrapped label of Burmese adds only its drawn lines to the atlas, at the widths that the lines are drawn at', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fills: string[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {},
        measureText: (t: string) => ({width: 20 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20 * t.length, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}),
        fillText: (t: string) => fills.push(t)});
    atlas.ctx = fake(128); atlas.newContext = fake;
    const word = 'ရန်ကုန်', text = Array(6).fill(word).join(' ');
    const shaped = atlas.shape(text, '400|x', 10, 0);
    const lines: string[] = shaped.lines.map((l: any) => l.text);
    assert.ok(lines.length > 1, `breaks into lines: ${JSON.stringify(lines)}`);
    assert.deepEqual([...fills].sort(), [...new Set(lines)].sort(), 'only the drawn lines are drawn');
    assert.equal(atlas.drawn.length, new Set(lines).size, 'one atlas entry for each drawn line');
    for (const l of shaped.lines) assert.equal(l.width, 20 * l.text.length, `width of "${l.text}"`);
});

// In a style with glyphs, MapLibre GL JS measures Arabic for line breaking with the advances of the glyph files, each letter in its
// presentation form, where the canvas measures it with the browser's font, which is about 12% wider. The label of
// text-arabic/letter-spacing then broke into 4 lines where MapLibre GL JS breaks it into 3 (#4144).
test('in a style with glyphs, line breaking measures Arabic with the glyph files in presentation forms', async () => {
    const {presentationForms} = await import('../../src/labels/arabic-forms.ts');
    assert.equal(presentationForms('مجتمع').join(''), 'ﻣﺠﺘﻤﻊ', 'initial, medial and final forms');
    assert.equal(presentationForms('سلام').join(''), 'ﺳﻼﻡ', 'lam with alef is one ligature');
    assert.equal(presentationForms('مَن Not').join(''), 'ﻣﹷﻦ Not', 'a mark after a joining letter takes its medial form; Latin stays');
    const atlas = new GlyphAtlas('sans-serif') as any, stack = 'Open Sans Semibold,Arial Unicode MS Bold';
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: (t: string) => ({width: 12 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 12 * t.length, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4})});
    atlas.ctx = fake(128); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    // The glyph files: a letter of Latin 13 units wide, a space 6 and each presentation form of Arabic 8 (the canvas: 12 each).
    const file = (codes: number[], advance: (c: number) => number) => new Map(codes.map(c => [c, {7: advance(c)}]));
    const range = (a: number, b: number) => Array.from({length: b - a + 1}, (_, i) => a + i);
    atlas.ranges.set(stack + '|0', file(range(32, 126), c => c === 32 ? 6 : 13));
    atlas.ranges.set(stack + '|251', file(range(0xFB00, 0xFBFF), () => 8));
    atlas.ranges.set(stack + '|254', file(range(0xFE00, 0xFEFF), () => 8));
    // (The shaping of Arabic is a part that loads on demand: the label waits for it once, and the map places it again.)
    let placed = 0;
    atlas.onGlyphs = () => placed++;
    const text = 'مجتمع آپارتمانهای مرتفع Not spaced', font = `400|x|${stack}`;
    if (mod.loadForms) {
        assert.equal(atlas.shape(text, font, 5, 0).wait, true, 'the label waits for the part');
        await new Promise(r => setTimeout(r, 50));
        assert.equal(placed, 1, 'the map places the label again');
    }
    assert.deepEqual(atlas.shape(text, font, 5, 0).lines.map((l: any) => l.text), ['مجتمع آپارتمانهای', 'مرتفع Not', 'spaced']);
});
