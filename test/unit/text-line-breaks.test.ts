import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EstimateShaper} from '../../src/labels/text.ts';

const lines = (text: string, maxWidthEm: number, images = false, spacingEm = 0) => {
    const s = new EstimateShaper();
    if (images) s.images = () => ({width: 24, height: 24, pixelRatio: 1});
    return s.shape(text, '400|Open Sans', maxWidthEm, spacingEm, 1.2, 24).lines.map(l => l.text);
};

test('a label breaks after a hyphen and after a slash, as in MapLibre (#2593, #1794)', () => {
    assert.deepEqual(lines('Aaaaaa-Bbbbbb-Cccccc-Dddddd', 5), ['Aaaaaa-', 'Bbbbbb-', 'Cccccc-', 'Dddddd']);
    assert.deepEqual(lines('Aaaaaa/Bbbbbb/Cccccc/Dddddd', 5), ['Aaaaaa/', 'Bbbbbb/', 'Cccccc/', 'Dddddd']);
});

test('a combining mark after a hyphen or a slash stays with it, and the line breaks after the mark, as in MapLibre (#4829)', () => {
    assert.deepEqual(lines('Abc\u064E-\u064Edef-Ghijkl', 3), ['Abc\u064E-\u064E', 'def-', 'Ghijkl']);
    assert.deepEqual(lines('Aaaaaa/\u05B0Bbbbbb', 5), ['Aaaaaa/\u05B0', 'Bbbbbb']);
});

test('the widths that choose line breaks count the letter spacing after each glyph, as in MapLibre (#2695)', () => {
    // With 1 em of spacing the text is 13.6 em wide in MapLibre GL JS (8 letters of 0.54 em, a space of 0.3 em, and 9
    // spacings), wider than the limit of 13 em, so it breaks into two lines. Without the spacing after the last glyph
    // it is 12.6 em wide and stays on one line.
    assert.deepEqual(lines('aaaa aaaa', 13, false, 1), ['aaaa', 'aaaa']);
    assert.deepEqual(lines('aaaa aaaa', 14, false, 1), ['aaaa aaaa']);
});

test('a label breaks before an opening bracket that does not end it (#2593)', () => {
    assert.deepEqual(lines('Aaaaaaaaaaaa(Bbbbbbbbbbbb)', 5), ['Aaaaaaaaaaaa', '(Bbbbbbbbbbbb)']);
});

test('a label breaks after an image in the text (#2593, #1777)', () => {
    const img = 'pin';
    assert.ok(lines(img.repeat(8), 3, true).length > 1);
});

test('Thai text breaks between words, which it writes without spaces (#2593, #1796)', () => {
    const thai = 'ถนนสุขุมวิทกรุงเทพมหานครประเทศไทย';
    const out = lines(thai, 5);
    assert.ok(out.length > 1, JSON.stringify(out));
    assert.equal(out.join(''), thai);
});

test('a styled ")" in rich text keeps the penalty of a break before it (#2593)', () => {
    const plain = lines('Aaaaaaa Bbbbbbb ) Ccc', 4);
    const rich = lines('Aaaaaaa Bbbbbbb 1||||) Ccc', 4).map(l => l.replace(/[-]/g, ''));
    assert.deepEqual(plain, ['Aaaaaaa', 'Bbbbbbb )', 'Ccc']);
    assert.deepEqual(rich, plain);
});

test('an empty line of the text stays as a line, as in MapLibre (#2594, #1792)', () => {
    assert.deepEqual(lines('one\n\nthree', 50), ['one', '', 'three']);
});

test('control characters are not shaped (#2594, #1793)', () => {
    assert.deepEqual(lines('ab\x1Ccd', 50), ['abcd']);
    assert.deepEqual(lines('a\x00b\x7Fc\nd', 50), ['abc', 'd']);
});

test('a tab stays whitespace and allows a break, and CR LF adds no line (#2594)', () => {
    assert.deepEqual(lines('Aaaaaaaa\tBbbbbbbb', 5), ['Aaaaaaaa', 'Bbbbbbbb']);
    assert.deepEqual(lines('one\r\ntwo', 50), ['one', 'two']);
});

test('a line breaks after an ideograph but not before one, as in MapLibre (#1794)', () => {
    // "Aaaaaaaa" has no break inside it, so with the limit of 4 em no line ends before "中".
    const out = lines('Aaaaaaaa中文字', 4);
    assert.ok(!out.includes('Aaaaaaaa'), JSON.stringify(out));
    assert.equal(out.join(''), 'Aaaaaaaa中文字');
});

test('a label breaks between ideographs outside the BMP, as in MapLibre (#3084)', () => {
    // U+20000 and up are surrogate pairs; MapLibre GL JS tests the code point and allows a break after each.
    const text = String.fromCodePoint(0x20000, 0x20001, 0x20002, 0x20003, 0x20004, 0x20005, 0x20006, 0x20007);
    const out = lines(text, 3);
    assert.ok(out.length > 1);
    assert.equal(out.join(''), text);
    for (const l of out) assert.ok(!/[\uD800-\uDBFF]$/.test(l) && !/^[\uDC00-\uDFFF]/.test(l));
});
