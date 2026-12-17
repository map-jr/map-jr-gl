// `text-letter-spacing` and complex scripts (#4322, #4379). MapLibre GL JS puts the spacing after each grapheme and turns it
// off only for a label with a cursive script such as Arabic, which `tile.ts` does (#1791). The canvas draws a line of complex
// text as one glyph, so a line of complex text with letter spacing is one glyph for each grapheme, in the order of the screen.
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EstimateShaper, EM} = await import('../../src/labels/text.ts');

function atlas() {
    const a = new GlyphAtlas('sans-serif') as any;
    // (Each grapheme is 20 px wide, so that a width counts the glyphs.)
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: (t: string) => ({width: 20 * Array.from(new Intl.Segmenter().segment(t.replace('‏', ''))).length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4})});
    a.ctx = fake(128); a.newContext = fake;
    return a;
}
const line = (s: any, text: string, spacing: number) => s.shape(text, '400|x', 100, spacing).lines[0];

test('a line of Hebrew with letter spacing has the spacing between its letters, from right to left (#4322)', () => {
    const a = atlas(), spaced = line(a, 'ירושלים', 0.5), plain = line(a, 'ירושלים', 0);
    assert.equal(plain.glyphs.length, 1, 'without spacing, the canvas shapes the line as one glyph');
    assert.deepEqual(spaced.chars, [...'ירושלים'].reverse(), 'one glyph for each letter, in the order of the screen');
    assert.equal(spaced.width - plain.width, 6 * 0.5 * EM, 'six gaps of 0.5 em');
});

test('a point of Hebrew stays with its letter, and the server estimate has the same gaps (#4322)', () => {
    const text = 'שָׁלוֹם', a = line(atlas(), text, 0.5);
    assert.deepEqual(a.chars, ['ם', 'וֹ', 'ל', 'שָׁ']);
    const e = new EstimateShaper();
    assert.equal(line(e, text, 0.5).width - line(e, text, 0).width, 3 * 0.5 * EM, 'three gaps in the estimate too');
});

test('Latin then Hebrew in one line keeps the Latin from left to right and the Hebrew from right to left (#4322)', () => {
    assert.deepEqual(line(atlas(), 'Tel Aviv תל אביב', 0.5).chars, [...'Tel Aviv ', ...'תל אביב'].slice(0, 9).concat([...'תל אביב'].reverse()));
});

test('Thai, Devanagari and Myanmar with letter spacing have one glyph for each grapheme, as in MapLibre GL JS (#4379)', () => {
    // (The counts of MapLibre GL JS 5, measured in Chromium at 24 px: Thai +132 px, Devanagari +24 px, Myanmar +48 px at 0.5.)
    for (const [text, clusters] of [['กรุงเทพมหานคร', 12], ['नमस्ते', 3], ['ရန်ကုန်မြို့', 5], ['လား', 1]] as const) {
        const a = atlas(), spaced = line(a, text, 0.5);
        assert.equal(spaced.glyphs.length, clusters, text);
        assert.equal(spaced.chars.join(''), text, 'from left to right');
        const e = new EstimateShaper();
        assert.equal(line(e, text, 0.5).width - line(e, text, 0).width, (clusters - 1) * 0.5 * EM, `the estimate of ${text} has a gap after each grapheme`);
    }
    assert.equal(line(atlas(), 'กรุงเทพมหานคร', 0).glyphs.length, 1, 'without spacing, the canvas shapes the line as one glyph');
});

test('brackets of a right-to-left run with letter spacing are mirrored, and its neutrals reversed, as in MapLibre GL JS (#4823)', () => {
    // (The order of the screen, from left to right: "(מרכז)" reads with its brackets around the word.)
    assert.equal(line(atlas(), '(מרכז)', 0.2).chars.join(''), '(זכרמ)');
    assert.equal(line(atlas(), 'מרכז [א] <ב>', 0.2).chars.join(''), '<ב> [א] זכרמ');
    assert.equal(line(atlas(), 'שלום!?', 0.2).chars.join(''), '?!םולש', 'two neutrals at the end of a right-to-left line are reversed');
    assert.equal(line(atlas(), 'Tel Aviv (תל אביב)', 0.2).chars.join(''), 'Tel Aviv (ביבא לת)', 'brackets of a left-to-right line stay');
});
