// A line of right-to-left text that the browser shapes is laid out in the direction of its paragraph, and a separator of
// paragraphs ends a line in text with a right-to-left letter, as in the bidirectional algorithm of MapLibre GL JS
// (#1794, #1795). Each word that the browser shapes is a glyph of its own (#4517), so the order of the glyphs is the order
// of the screen.
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EstimateShaper} = await import('../../src/labels/text.ts');

/** A glyph atlas whose canvas records each text that it draws, with the direction that the canvas has then. */
function atlas() {
    const a = new GlyphAtlas('sans-serif') as any, drawn: [string, string][] = [];
    const fake = (height: number) => {
        const ctx: any = {canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: 'inherit', textAlign: 'start', clearRect() {},
            // (The numbers are those at 24 px, EM: the canvas draws at 48 px, #3960.)
            measureText: (t: string) => { const k = Number(/(\d+)px/.exec(ctx.font)?.[1] ?? 24) / 24; return {width: 10 * t.length * k, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10 * t.length * k, actualBoundingBoxAscent: 20 * k, actualBoundingBoxDescent: 4 * k}; },
            fillText: (t: string) => drawn.push([t.replace('‏', ''), ctx.direction])};
        return ctx;
    };
    a.ctx = fake(128); a.newContext = fake;
    // (A run that the browser shapes is drawn when a label that shows it is placed: see `commit`, #4504.)
    const shape = a.shape.bind(a);
    a.shape = (...args: unknown[]) => { const s = shape(...args); a.commit(s); return s; };
    return {a, drawn};
}
const font = '600|Open Sans|Open Sans';

test('a line of a right-to-left paragraph that starts with a Latin word is laid out from right to left (#1795)', () => {
    const {a} = atlas();
    const s = a.shape('المكتب الرئيسي Main Office شارع النيل', font, 9, 0);
    assert.deepEqual(s.lines.map((l: any) => l.text), ['المكتب الرئيسي Main', 'Office شارع النيل']);
    assert.deepEqual(s.lines[0].chars, [...'Main', ' ', 'الرئيسي', ' ', 'المكتب']);
    assert.deepEqual(s.lines[1].chars, ['النيل', ' ', 'شارع', ' ', ...'Office'], 'the direction comes from the paragraph, not from the line');
    assert.deepEqual(a.shape('شارع النيل', font, 9, 0).lines[0].chars, ['النيل', ' ', 'شارع']);
});

test('a line of a left-to-right paragraph with an Arabic word is laid out from left to right (#1795)', () => {
    const {a} = atlas();
    assert.deepEqual(a.shape('Main شارع', font, 20, 0).lines[0].chars, [...'Main', ' ', 'شارع']);
});

test('a separator of paragraphs ends a line of text with a right-to-left letter, and the next paragraph has its own direction (#1794)', () => {
    const s = new EstimateShaper();
    const lines = (text: string) => s.shape(text, font, 20, 0).lines.map(l => l.text);
    assert.deepEqual(lines('مكتبة Maktabat\x1C al-Iskandariyah'), ['مكتبة Maktabat', 'al-Iskandariyah']);
    assert.deepEqual(lines('مكتبة one\x1Dtwo\x1Ethree\x85four\u2029five'), ['مكتبة one', 'two', 'three', 'four', 'five']);
    // (MapLibre GL JS splits the paragraphs only in text that has a right-to-left letter: other text does not break there.)
    assert.deepEqual(lines('Maktabat\x1Cal-Iskandariyah'), ['Maktabatal-Iskandariyah']);
    const {a} = atlas();
    assert.deepEqual(a.shape('Some\x1Cمكتبة Main', font, 20, 0).lines[1].chars, [...'Main', ' ', 'مكتبة']);
});

test('each section of a formatted line with Arabic is drawn at its own scale, in the order of the bidirectional algorithm (#3466)', () => {
    const {a, drawn} = atlas();
    // The text of the render test text-field/formatted-arabic: its first letter outside the isolate (U+2068 to U+2069) is Latin.
    const ar = 'بغداد', sec = (scale: string, font = '') => `\uE002${scale}|${font}||\uE003`;
    const s = a.shape(`${sec('')}(\u2068${sec('1.5')}${ar}${sec('')}\u2069) ${sec('0.5', 'NotoCJK')}Baghdad${sec('1.5')}${ar}`, font, 20, 0);
    assert.equal(s.lines.length, 1);
    const line = s.lines[0];
    const runs: [string, number][] = [];
    line.chars.forEach((c: string, i: number) => {
        const k = line.glyphs[i].scale ?? 1, last = runs[runs.length - 1];
        if (last && last[1] === k) last[0] += c; else runs.push([c, k]);
    });
    assert.deepEqual(runs, [['(\u2068', 1], [ar, 1.5], ['\u2069) ', 1], ['Baghdad', 0.5], [ar, 1.5]]);
    assert.ok(drawn.every(([, k]) => k === 'ltr'), 'the paragraph is left-to-right');
    // In a right-to-left paragraph, the runs go from right to left, and a run of Latin letters keeps its own order.
    const r = a.shape(`${sec('1.5')}${ar} ${sec('0.5')}Baghdad${sec('0.5')}Iraq`, font, 20, 0).lines[0];
    assert.deepEqual(r.chars, [...'BaghdadIraq', ' ', ar], 'the space after the Arabic run is on its left');
    assert.deepEqual(r.glyphs.map((g: any) => g.scale ?? 1), [...Array(11).fill(0.5), 1.5, 1.5]);
});

// A formatted label whose options are all empty for a feature has a style marker and no style: its lines copy their glyphs
// all the same, so a run that the browser shapes is drawn before the copy, and the copy has its place in the atlas (#4504).
test('a formatted Arabic label whose options are empty is drawn into the atlas, and its glyph has the place that the atlas gave it (#4504)', () => {
    const a = new GlyphAtlas('sans-serif') as any, fills: string[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: 'inherit', textAlign: 'start', clearRect() {},
        measureText: (t: string) => ({width: 10 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 10 * t.length, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}),
        fillText: (t: string) => fills.push(t.replace('\u200F', ''))});
    a.ctx = fake(128); a.newContext = fake;
    // (Two labels take places first, so that a glyph at the origin of the atlas cannot pass for a drawn one.)
    a.commit(a.shape('شارع النيل', font, 20, 0)); a.glyph('x', font);
    const s = a.shape('\uE002|||\uE003سلام عليكم', font, 20, 0);
    assert.equal(a.commit(s), true);
    const g = s.lines[0].glyphs[0], own = a.glyphs.get(`2${font}`)?.get('عليكم');
    assert.deepEqual(fills.filter(t => t === 'عليكم'), ['عليكم']);
    assert.deepEqual([g.x, g.y, g.w, g.h], [own.x, own.y, own.w, own.h]);
    assert.ok(g.x > 1 || g.y > 1, `the glyph has its own place: ${g.x}, ${g.y}`);
});

// The order of the screen follows the weak and neutral rules of the bidirectional algorithm, as the browser and MapLibre GL JS
// order it (#4822): a number goes to the side of the letters that it follows, and a pair of brackets around Latin text in a
// right-to-left paragraph takes the direction of the paragraph. Each expected order was checked against Chromium.
test('numbers and brackets in mixed text have the order of the bidirectional algorithm (#4822)', () => {
    const {a} = atlas(), chars = (t: string) => a.shape(t, font, 1e3, 0).lines[0].chars.map((c: string) => c.replace('\u200F', '')).join('');
    assert.equal(chars('Cairo شارع 12'), 'Cairo 12 شارع', 'a number after Arabic');
    assert.equal(chars('Cairo شارع 5-6'), 'Cairo 6-5 شارع', 'a hyphen between numbers after Arabic');
    assert.equal(chars('Cairo שדרות 12 Main'), 'Cairo 12 שדרות Main', 'a number between Hebrew and Latin');
    assert.equal(chars('שלום 123 עולם'), 'עולם 123 שלום');
    assert.equal(chars('النيل (Nile) River'), 'River )Nile( النيل', 'the brackets are drawn mirrored, and Nile and River are two words');
    assert.equal(chars('شارع (Main) النيل'), 'النيل )Main( شارع');
});

// The class of a grapheme is the class of its first character, and U+066A is a percent sign (#4822).
test('a mark on a Latin letter and the Arabic percent sign do not make text right-to-left in the order of the screen (#4822)', () => {
    const {a} = atlas(), chars = (t: string) => a.shape(t, font, 1e3, 0).lines[0].chars.map((c: string) => c.replace('\u200F', '')).join('');
    assert.equal(chars('a\u064E שלום עולם'), 'a\u064E עולם שלום', 'a Latin letter with an Arabic mark is a left-to-right letter');
    assert.equal(chars('a \u066A\u0663'), 'a \u066A\u0663');
    assert.equal(chars('a שלום \u066A5'), 'a \u066A5 שלום', 'U+066A is a terminator of numbers: it joins the number that follows');
});

// A mark after a separator is a second character of its own in the algorithm, so the separator is not alone between numbers,
// and a mark after a bracket does not stop the bracket from pairing (#4822).
test('a mark on a separator or a bracket keeps the order of the bidirectional algorithm (#4822)', () => {
    const {a} = atlas(), chars = (t: string) => a.shape(t, font, 1e3, 0).lines[0].chars.map((c: string) => c.replace('\u200F', '')).join('');
    assert.equal(chars('ع٤٤.\u064E٣'), '٣.\u064E٤٤ع', 'W4 does not join two numbers over a separator and a mark');
    assert.equal(chars('a ٤.\u064E٣ ب'), 'a ب ٣.\u064E٤');
    assert.equal(chars('ג (\u05B0b) א'), 'א )b(\u05B0 ג');
});

// The direction of a run comes from its level in the bidirectional algorithm, not from a right-to-left character in it: a
// mark on a separator of a left-to-right run, and Arabic digits, keep their logical order, also with letter spacing (#4824).
test('a left-to-right run with an Arabic or Hebrew mark on its separator keeps its words in order, without RLM (#4824)', () => {
    const {a} = atlas(), chars = (t: string, spacing = 0) => a.shape(t, font, 1e3, spacing).lines[0].chars as string[];
    for (const rtl of ['', 'ש ']) {
        const at = rtl && ' in a right-to-left paragraph', end = (t: string, spacing = 0) => chars(rtl + t, spacing).slice(rtl ? 0 : undefined, rtl ? -2 : undefined);
        assert.deepEqual(end('a\u064E-\u064Eb\u064E'), ['a\u064E-\u064E', 'b\u064E'], `the words in the order of the screen${at}`);
        for (const t of ['a\u064E-\u064Eb\u064E', 'a/\u05B0b', 'a+\u064Eb', 'a\u05B0-\u05B0b']) for (const spacing of [0, 0.2]) {
            assert.equal(end(t, spacing).join(''), t, `${t} at ${spacing} em${at}`);
            assert.ok(!end(t, spacing).some(c => c.includes('\u200F')), `no part of ${t} is drawn from right to left${at}`);
        }
    }
    assert.equal(chars('ع ١٢٣/٤٥', 0.2).slice(0, 6).join(''), '١٢٣/٤٥', 'Arabic digits with letter spacing stay from left to right');
});

// The classes of the bidirectional algorithm follow `Bidi_Class` of Unicode: digits, signs and separators outside ASCII keep a
// number together and on the side of the browser's order, RLM and LRM are strong characters, and each word of a right-to-left
// run is drawn from right to left, so that a sign in it stays on its side (#4825). Each order is that of Chromium.
test('digits, signs and separators outside ASCII, RLM and LRM have their bidirectional class (#4825)', () => {
    const {a} = atlas(), chars = (t: string, spacing: number) => (a.shape(t, font, 1e3, spacing).lines[0].chars as string[]).map(c => c.replace('\u200F', ''));
    const cases: [string, string[]][] = [
        ['שלום 1\u22122', ['1', '\u2212', '2', ' ', 'שלום']],
        ['שלום 1\uFB292', ['1', '\uFB29', '2', ' ', 'שלום']],
        ['שלום 10\u00B2 x', ['x', ' ', '1', '0', '\u00B2', ' ', 'שלום']],
        ['שלום \u{1D7CF}\u{1D7D0} x', ['x', ' ', '\u{1D7CF}', '\u{1D7D0}', ' ', 'שלום']],
        ['שלום \uFF031 x', ['x', ' ', '\uFF03', '1', ' ', 'שלום']],
        ['שלום 1\u202F000 x', ['x', ' ', '1', '\u202F', '0', '0', '0', ' ', 'שלום']],
        ['שלום 1\u20442 x', ['x', ' ', '1', '\u2044', '2', ' ', 'שלום']],
        ['שלום 1\uFF0F2 x', ['x', ' ', '1', '\uFF0F', '2', ' ', 'שלום']],
        ['שלום \u066Aשלום', ['\u066Aשלום', ' ', 'שלום']],
        ['\u200Fab שלום', ['שלום', ' ', 'a', 'b', '']],
        ['\u200Eשלום ab', ['\u200E', 'שלום', ' ', 'a', 'b']],
        ['ab\u200F 1 שלום', ['a', 'b', 'שלום', ' ', '1', ' ', '']],
        ['שלום 1\u200E-2 x', ['1', '\u200E', '-', '2', ' ', 'x', ' ', 'שלום']],
        // A mark with no base after RLM takes its class (rule W1), and a word that starts with a mark is drawn from right to left.
        ['ab مر\u200F\u064E', ['a', 'b', ' ', '\u064E', '', 'مر']],
        ['\u064Eمر 1', ['1', ' ', '\u064Eمر']],
    ];
    const wrong: string[] = [];
    for (const [t, want] of cases) {
        if (JSON.stringify(chars(t, 0)) !== JSON.stringify(want)) wrong.push(`${JSON.stringify(t)}: ${JSON.stringify(chars(t, 0))}`);
        const spaced = want.map(w => w.length > 1 && /[\u0590-\u06FF]/.test(w) ? [...w].reverse().join('') : w).join('');
        if (chars(t, 0.2).join('') !== spaced) wrong.push(`${JSON.stringify(t)} with letter spacing: ${JSON.stringify(chars(t, 0.2))}`);
    }
    assert.deepEqual(wrong, []);
    // (The canvas draws a word with RLM from right to left: a sign or a mark at the start of the word is then on its right.)
    const {a: b, drawn} = atlas();
    for (const [t, word] of [['שלום \u066Aשלום', '\u066Aשלום'], ['\u064Eمر 1', '\u064Eمر']]) {
        b.shape(t, font, 1e3, 0);
        assert.deepEqual(drawn.filter(d => d[0] === word).map(d => d[1]), ['rtl'], `${JSON.stringify(word)} is drawn from right to left`);
    }
});

// Text with RLM or a right-to-left letter outside the BMP (Adlam, Phoenician) and no character of the scripts that the browser
// must shape takes the order of the bidirectional algorithm too (#4833). Each order is that of Chromium; the canvas draws a part
// with RLM from right to left, and a part of right-to-left letters, such as the Adlam word, in their order of the screen.
test('text with RLM or a right-to-left letter outside the BMP and no complex character has the order of the screen (#4833)', () => {
    const {a} = atlas(), chars = (t: string, spacing: number) => (a.shape(t, font, 1e3, spacing).lines[0].chars as string[]).map(c => c.replace('\u200F', ''));
    const cases: [string, string[], string][] = [
        ['\u{1E900}\u{1E901}\u{1E902} 1-2 ab', [...'ab 1-2 ', '\u{1E900}\u{1E901}\u{1E902}'], 'ab 1-2 \u{1E902}\u{1E901}\u{1E900}'],
        ['ab \u200F\u{10900}\u{10901}1', [...'ab 1', '\u{10900}\u{10901}'], 'ab 1\u{10901}\u{10900}'],
        ['x \u{10900}\u{10901}, \u{10900}\u{10901} 3', [...'x 3 ', '\u{10900}\u{10901}', ' ', '\u{10900}\u{10901},'], 'x 3 \u{10901}\u{10900} ,\u{10901}\u{10900}'],
        ['\u200F(ab) 12', [...'12 ', ')', 'a', 'b', '\u200F('], '12 (ab)'],
    ];
    const wrong: string[] = [];
    for (const [t, want, spaced] of cases) {
        if (JSON.stringify(chars(t, 0)) !== JSON.stringify(want)) wrong.push(`${JSON.stringify(t)}: ${JSON.stringify(chars(t, 0))}`);
        if (chars(t, 0.2).join('').replace(/\u200F/g, '') !== spaced) wrong.push(`${JSON.stringify(t)} with letter spacing: ${JSON.stringify(chars(t, 0.2))}`);
    }
    assert.deepEqual(wrong, []);
});
