// Line breaking measures the whole paragraph and each word of a label. Complex text is one atlas entry for each word
// (#4517), and only the words of the lines that a placed label draws may go into the atlas, or a view of Burmese labels
// fills it (#3045).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas} = await import('../../src/labels/text.ts');

test('a wrapped label of Burmese adds only the words of its drawn lines to the atlas, at the widths that the lines are drawn at', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fills: string[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {},
        // (The numbers are those at 24 px, EM: the canvas draws at 48 px, #3960.)
        measureText(t: string) { const k = Number(/(\d+)px/.exec(this.font)?.[1] ?? 24) / 24; return {width: 20 * t.length * k, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20 * t.length * k, actualBoundingBoxAscent: 20 * k, actualBoundingBoxDescent: 4 * k}; },
        fillText: (t: string) => fills.push(t)});
    atlas.ctx = fake(128); atlas.newContext = fake;
    const word = 'ရန်ကုန်', text = Array(6).fill(word).join(' ');
    const shaped = atlas.shape(text, '400|x', 10, 0);
    // (Its lines take their places when a label that shows them is placed: see `commit`, #4504.)
    const words = (t: string[]) => [...new Set(t.filter(w => w.trim()))].sort();
    assert.deepEqual(words(fills), [], 'no word is drawn before the commit');
    atlas.commit(shaped);
    const lines: string[] = shaped.lines.map((l: any) => l.text), drawn = shaped.lines.flatMap((l: any) => l.chars);
    assert.ok(lines.length > 1, `breaks into lines: ${JSON.stringify(lines)}`);
    assert.deepEqual(words(fills), words(drawn), 'only the words of the drawn lines are drawn');
    assert.equal(atlas.drawn.length, new Set(drawn).size, 'one atlas entry for each word and the space');
    for (const l of shaped.lines) assert.equal(l.width, 20 * l.text.length, `width of "${l.text}"`);
});
