// `text-letter-spacing` and Hebrew (#4322). MapLibre GL JS spaces the letters of Hebrew, which do not join, and turns the
// spacing off only for a cursive script such as Arabic (#1791). The canvas draws a line of complex text as one glyph, so a
// line of Hebrew with letter spacing is one glyph for each grapheme, in the order of the screen.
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

test('a line of Arabic with letter spacing stays one glyph, because its letters join (#4322)', () => {
    assert.equal(line(atlas(), 'القاهرة', 0.5).glyphs.length, 1);
});
