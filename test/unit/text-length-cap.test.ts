import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadColumns, EstimateShaper} from '../../src/labels/text.ts';

// (The code of vertical text is a part that loads on demand, #3122.)
await loadColumns();

const chars = (s: {lines: {text: string}[]} | null) => s!.lines.map(l => l.text).join('');

test('a text-field longer than 1000 characters is shaped as its first 1000, with one warning (#2732)', t => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const long = '地'.repeat(5000), shaper = new EstimateShaper();
        const t0 = performance.now();
        const s = shaper.shape(long, '400|Open Sans', 10, 0), v = shaper.vertical(long + '。', '400|Open Sans', 10, 0);
        t.diagnostic(`5000 characters, horizontal and vertical: ${(performance.now() - t0).toFixed(1)} ms`);
        assert.equal(chars(s), '地'.repeat(1000));
        assert.equal(chars(v), '地'.repeat(1000));
        shaper.shape('山'.repeat(2000), '400|Open Sans', 10, 0);
        assert.equal(warnings.length, 1);
        assert.match(warnings[0], /^\[map-jr-gl\] E2732 text-field: a label has more than 1000 characters/);
        // A text of 1000 characters stays whole, and gives no warning.
        assert.equal(chars(shaper.shape('水'.repeat(1000), '400|Open Sans', 10, 0)), '水'.repeat(1000));
        assert.equal(warnings.length, 1);
    } finally { console.warn = warn; }
});

test('the cut keeps a surrogate pair and an image in the text whole (#2732)', () => {
    const warn = console.warn;
    console.warn = () => {};
    try {
        const shaper = new EstimateShaper();
        // 999 characters of two code units each, then an image: the image is the 1000th character and stays.
        shaper.images = () => ({width: 24, height: 24, pixelRatio: 1});
        const s = shaper.shape('😀'.repeat(999) + 'pin' + 'a'.repeat(50), '400|Open Sans', 1000, 0);
        assert.deepEqual(s.images, ['pin']);
        assert.equal(Array.from(chars(s).replace(/[-]/g, '')).length, 999);
        // A style section counts no characters of its own.
        const styled = '|Open Sans Bold||' + 'b'.repeat(1200);
        assert.equal(chars(shaper.shape(styled, '400|Open Sans', 1000, 0)).replace(/[-]/g, ''), 'b'.repeat(1000));
    } finally { console.warn = warn; }
});
