// A line of right-to-left text that the browser shapes is drawn with the direction of its paragraph, and a separator of
// paragraphs ends a line in text with a right-to-left letter, as in the bidirectional algorithm of MapLibre GL JS
// (#1794, #1795).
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

test('a line of a right-to-left paragraph that starts with a Latin word is drawn from right to left (#1795)', () => {
    const {a, drawn} = atlas();
    const s = a.shape('المكتب الرئيسي Main Office شارع النيل', font, 9, 0);
    assert.deepEqual(s.lines.map((l: any) => l.text), ['المكتب الرئيسي Main', 'Office شارع النيل']);
    const dir = (t: string) => drawn.filter(([d]) => d === t).map(([, k]) => k);
    assert.deepEqual(dir('المكتب الرئيسي Main'), ['rtl']);
    assert.deepEqual(dir('Office شارع النيل'), ['rtl'], 'the direction comes from the paragraph, not from the line');
    // (A line with right-to-left letters and spaces only is drawn as before: its order is the same in both directions.)
    a.shape('شارع النيل', font, 9, 0);
    assert.deepEqual(dir('شارع النيل'), ['ltr']);
});

test('a line of a left-to-right paragraph with an Arabic word is drawn from left to right (#1795)', () => {
    const {a, drawn} = atlas();
    a.shape('Main شارع', font, 20, 0);
    assert.deepEqual(drawn.filter(([t]) => t === 'Main شارع').map(([, k]) => k), ['ltr']);
});

test('a separator of paragraphs ends a line of text with a right-to-left letter, and the next paragraph has its own direction (#1794)', () => {
    const s = new EstimateShaper();
    const lines = (text: string) => s.shape(text, font, 20, 0).lines.map(l => l.text);
    assert.deepEqual(lines('مكتبة Maktabat\x1C al-Iskandariyah'), ['مكتبة Maktabat', 'al-Iskandariyah']);
    assert.deepEqual(lines('مكتبة one\x1Dtwo\x1Ethree\x85four\u2029five'), ['مكتبة one', 'two', 'three', 'four', 'five']);
    // (MapLibre GL JS splits the paragraphs only in text that has a right-to-left letter: other text does not break there.)
    assert.deepEqual(lines('Maktabat\x1Cal-Iskandariyah'), ['Maktabatal-Iskandariyah']);
    const {a, drawn} = atlas();
    a.shape('Some\x1Cمكتبة Main', font, 20, 0);
    assert.deepEqual(drawn.filter(([t]) => t === 'مكتبة Main').map(([, k]) => k), ['rtl']);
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
    assert.deepEqual(r.chars, [...'BaghdadIraq', '\u200F' + ar + ' ']);
    assert.deepEqual(r.glyphs.map((g: any) => g.scale ?? 1), [...Array(11).fill(0.5), 1.5]);
    assert.deepEqual(drawn.filter(([t]) => t === ar + ' ').map(([, k]) => k), ['rtl'], 'the space after the Arabic run is on its left');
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
    const g = s.lines[0].glyphs[0], own = a.glyphs.get(`2${font}|سلام عليكم`);
    assert.deepEqual(fills.filter(t => t === 'سلام عليكم'), ['سلام عليكم']);
    assert.deepEqual([g.x, g.y, g.w, g.h], [own.x, own.y, own.w, own.h]);
    assert.ok(g.x > 1 || g.y > 1, `the glyph has its own place: ${g.x}, ${g.y}`);
});
