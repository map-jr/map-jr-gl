// Chromium on Linux can round the advance that `measureText` gives to whole pixels (the render job of CI does at 48 px). The
// canvas draws a glyph at 48 px, and a rounded advance there moved the "b" of `text-field/formatted-grapheme-sections` by
// 0.56 px (#3960). The advance of a glyph that the canvas draws is measured without hinting (`textRendering`).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas} = await import('../../src/labels/text.ts');

test('the advance of a local glyph does not take the rounding of a hinted canvas at 48 px', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    // (Noto Sans: "á" is 13.272 px wide at 24 px; the fake canvas rounds each width to whole pixels, as hinting does, unless
    // `textRendering` is "geometricPrecision".)
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', textRendering: 'auto', clearRect() {}, fillText() {},
        measureText(t: string) {
            const k = Number(/(\d+)px/.exec(this.font)?.[1] ?? 24) / 24, w = 13.272 * t.length * k;
            return {width: this.textRendering === 'geometricPrecision' ? w : Math.round(w), actualBoundingBoxLeft: 0, actualBoundingBoxRight: 12 * k, actualBoundingBoxAscent: 18 * k, actualBoundingBoxDescent: 0};
        }});
    atlas.ctx = fake(128); atlas.newContext = fake;
    const g = atlas.glyph('á', '400|x');
    assert.equal(atlas.ctx.textRendering, 'auto', 'the glyph is drawn with the hinting of the browser');
    assert.ok(Math.abs(g.advance - 13.272) < 1e-9, `advance ${g.advance}, not 13.272 (at 48 px the canvas gives 27 / 2 = 13.5)`);
});
