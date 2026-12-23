// A placement gives all of its glyphs their places in the atlas and paints them after that (#4539). When the canvas is full in
// between, the renderer takes the glyphs on it and stores the version of the atlas. The glyphs painted after that did not raise
// the version, so the renderer never took them, and their letters were missing in every label (#5127).
import {test} from 'node:test';
import assert from 'node:assert/strict';

const context = (width: number, height: number) => ({canvas: {width, height}, clearRect() {}, fillText() {},
    measureText: () => ({width: 80, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 80, actualBoundingBoxAscent: 50, actualBoundingBoxDescent: 10})});
(globalThis as any).OffscreenCanvas = class { constructor(public width: number, public height: number) {} getContext() { return context(this.width, this.height); } };

test('the renderer takes every glyph of a placement that needs more than one canvas of glyphs', async () => {
    const {GlyphAtlas} = await import('../../src/labels/text.ts');
    const atlas = new GlyphAtlas('sans-serif'), taken: string[] = [];
    let seen = -1, flushes = 0;
    // (As `glyphs` of the renderer does, and as `drawLabels` asks for it.)
    const take = () => { for (const d of atlas.drawn) taken.push(d.slice(2, 4).join()); seen = atlas.version; atlas.drawnSent(); };
    atlas.flush = () => { flushes++; take(); };
    const letters = Array.from({length: 60}, (_, i) => String.fromCodePoint(0x100 + i));
    atlas.defer();
    const places = letters.map(t => { const s = atlas.shape(t, 'sans-serif', 10, 0); atlas.commit(s); const g = s.lines[0].glyphs[0]; return g.x + ',' + g.y; });
    atlas.drawDeferred();
    assert.ok(flushes > 0 && atlas.drawn.length > 0, `the canvas was full ${flushes} times, and ${atlas.drawn.length} glyphs wait`);
    if (seen !== atlas.version) take();
    assert.deepEqual(taken.sort(), places.sort());
});
