// The glyph atlas starts small and grows as glyphs arrive, instead of taking 4 MB when the map starts (#27).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EstimateShaper} = await import('../../src/labels/text.ts');
const {fontKey} = await import('../../src/style/resolve.ts');
/** What the fake canvas measures at the size of its font: `m` has the numbers at 24 px (EM). */
const at = (ctx: {font: string}, m: Record<string, number>) => {
    const k = parseFloat(/(\d+)px/.exec(ctx.font)![1]) / 24;
    return Object.fromEntries(Object.entries(m).map(([n, v]) => [n, v * k]));
};

test('the glyph atlas starts small and grows, keeping the pixels it has', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    assert.equal(atlas.data?.length ?? 0, 0, 'no buffer before the first glyph of a file');
    const cell = new Uint8Array(40 * 40).fill(7), first = {} as any;
    atlas.pack(first, cell, 40, 40);
    atlas.dirty = [];
    for (let i = 0; i < 1000; i++) atlas.pack({}, cell, 40, 40);
    assert.equal(atlas.resets, 0);
    assert.ok(atlas.height > 128 && atlas.height <= 2048);
    assert.equal(atlas.data.length, atlas.width * atlas.height);
    assert.equal(atlas.data[first.y * atlas.width + first.x], 7);
    // (The renderer copies its texture when the atlas grows, so only the new glyphs are sent: one part for each shelf.)
    assert.equal(new Set(atlas.dirty.map((r: number[]) => r[1])).size, atlas.dirty.length, 'one part for each shelf');
    assert.equal(atlas.dirty.reduce((n: number, [, , w]: number[]) => n + (w + 1) / 41, 0), 1000);
    assert.ok(atlas.dirty.every(([x, , w, h]: number[]) => x >= 1 && x + w <= atlas.width && h === 40));
});

// In Firefox, getImageData in a worker waits until the page thread is free (#1841): glyphs that the canvas draws wait
// on the canvas for the renderer, which computes their distance fields on the GPU, and nothing reads the canvas.
test('glyphs drawn with the canvas wait for the renderer, which takes them when the canvas is full', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, drawn: number[][] = [], taken: number[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '',
        measureText() { return at(this, {width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}); },
        fillText: (_t: string, x: number, y: number) => drawn.push([x, y]), clearRect() {},
        getImageData() { throw new Error('getImageData'); }});
    atlas.ctx = fake(256);
    atlas.newContext = fake;
    atlas.flush = () => { taken.push(atlas.drawn.length); atlas.drawnSent(); };
    const first = atlas.glyph('a', '400|x');
    // (The canvas draws at 48 px, twice EM, as MapLibre GL JS does: #3960.)
    assert.deepEqual(atlas.drawn, [[0, 0, first.x, first.y, 56, 64, 2]], 'a place on the canvas and one in the atlas');
    assert.deepEqual(drawn[0], [8, 48], 'drawn with the border of SDF_BUFFER at twice EM');
    for (let i = 0; i < 400; i++) atlas.glyph(String.fromCharCode(0x100 + i), '400|x');
    // 36 cells of 56 pixels fit in a row of 2048, and 4 rows of 64 in 256.
    assert.deepEqual(taken, [144, 144]);
    assert.equal(atlas.drawn.length, 401 - 288);
    assert.deepEqual(atlas.dirty, [], 'no glyph of a file');
});

// A style without glyph files draws every glyph with the canvas, and the renderer computes its distance field into its
// texture: nothing writes into `data`, which was up to 4 MB of zeros (#4527). It takes memory only for a glyph of a file.
test('an atlas of glyphs drawn with the canvas keeps no buffer, and the first glyph of a file still reaches it', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: '', textAlign: '', clearRect() {}, fillText() {},
        measureText(this: {font: string}) { return at(this, {width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}); }});
    atlas.ctx = fake(256); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
    for (let i = 0; atlas.height < 2048; i++) atlas.glyph(String.fromCharCode(0x100 + i), '400|x');
    assert.equal(atlas.resets, 0);
    assert.equal(atlas.data?.length ?? 0, 0, `${atlas.data?.length} bytes for an atlas of ${atlas.height} rows without a glyph of a file`);
    const cell = new Uint8Array(40 * 40).fill(7), g = {} as any;
    assert.equal(atlas.pack(g, cell, 40, 40), true);
    assert.equal(atlas.data.length, atlas.width * atlas.height);
    assert.equal(atlas.data[g.y * atlas.width + g.x], 7);
    assert.deepEqual(atlas.dirty, [[g.x, g.y, 40, 40]], 'the renderer sends it');
    atlas.clear();
    assert.equal(atlas.data?.length ?? 0, 0, 'an emptied atlas keeps no buffer');
});

// MapLibre GL JS draws the glyphs of local fonts at 48 px, twice the size of a glyph file, so that their shapes and edges
// are those of MapLibre (#3960). The measures of the glyph stay at EM (24 px), and only its place in the atlas is larger.
// A line of complex text that is too wide for the atlas at 48 px is drawn at 24 px.
test('the canvas draws a glyph at twice EM, and the glyph has its measures at EM', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fonts: string[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {},
        measureText(t: string) { return at(this, {width: 13 * t.length, actualBoundingBoxLeft: 1, actualBoundingBoxRight: 12 * t.length, actualBoundingBoxAscent: 17, actualBoundingBoxDescent: 5}); },
        fillText() { fonts.push(this.font); }});
    atlas.ctx = fake(256); atlas.newContext = fake;
    const g = atlas.glyph('a', '400|x');
    assert.deepEqual(fonts, ['400 48px "x", sans-serif'], 'drawn at 48 px');
    assert.deepEqual([g.w, g.h, g.res], [(1 + 12) * 2 + 16, (17 + 5) * 2 + 16, 2], 'a place in the atlas at twice EM');
    assert.deepEqual([g.left, g.advance], [-1, 13], 'the measures at EM');
    assert.ok(Math.abs(g.top - (17 - 0.88)) < 1e-9, `top ${g.top}: the ascent at EM, as low as a local glyph sits`);
    // (A line of a script that the browser shapes is drawn when its label is placed, #4504.)
    const long = 'ရ'.repeat(100), line = atlas.glyph(long, '400|x');
    atlas.commit({lines: [{glyphs: [line]}]});
    assert.equal(fonts[1], '400 24px "x", sans-serif', 'a line that is too wide at 48 px is drawn at 24 px');
    assert.deepEqual([line.w, line.res, line.advance], [12 * 100 + 1 + 8, 1, 13 * 100]);
    assert.deepEqual(atlas.drawn.map((d: number[]) => d[6]), [2, 1], 'the renderer gets the scale of each glyph');
});

// Text that is small on the screen takes glyphs drawn at EM, a quarter of the room in the atlas, and text that is large on
// the screen takes glyphs drawn at twice EM (LARGE_TEXT, in pixels of the device). Both have the same advances, so the text
// breaks into the same lines and keeps its width at both. Without this, a dense view at Tokyo, Yangon or Cairo needs more
// than one atlas.
test('text small on the screen takes glyphs drawn at EM and large text glyphs drawn at twice EM, with the same layout', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fonts: string[] = [];
    // (The advance at 48 px is not twice the advance at 24 px, as with the hinting of a real font.)
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: '', textAlign: '', clearRect() {},
        measureText(this: {font: string}, t: string) { const m = at(this, {width: 13 * t.length, actualBoundingBoxLeft: 1, actualBoundingBoxRight: 12 * t.length, actualBoundingBoxAscent: 17, actualBoundingBoxDescent: 5}); if (/48px/.test(this.font)) m.width += 1; return m; },
        fillText(this: {font: string}) { fonts.push(this.font); }});
    atlas.ctx = fake(256); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
    atlas.dpr = 2;
    // 16 px at a pixel ratio of 2 is 32 pixels of the device, under LARGE_TEXT (36); 20 px is 40.
    const small = atlas.shape('ab cd', '400|x', 2, 0, 1.2, 16, 16), large = atlas.shape('ab cd', '400|x', 2, 0, 1.2, 16, 20);
    const res = (s: any) => s.lines.flatMap((l: any) => l.glyphs.filter((g: any) => g.w).map((g: any) => g.res));
    assert.deepEqual(res(small), [1, 1, 1, 1], 'drawn at EM');
    assert.deepEqual(res(large), [2, 2, 2, 2], 'drawn at twice EM');
    // (The space at the break of the line is drawn too.)
    assert.deepEqual(fonts, [...Array(5).fill('400 24px "x", sans-serif'), ...Array(5).fill('400 48px "x", sans-serif')]);
    assert.deepEqual(small.lines.map((l: any) => [l.text, l.width]), large.lines.map((l: any) => [l.text, l.width]), 'the same lines and widths');
    assert.equal(small.lines[0].glyphs[0].advance, 13.5, 'the advance at 48 px');
    assert.equal(atlas.shape('ab cd', '400|x', 2, 0, 1.2, 16, 16), small, 'each resolution is shaped once');
    // Text without a size on the screen takes glyphs drawn at twice EM.
    assert.deepEqual(res(atlas.shape('ab', '400|x', 2, 0)), [2, 2]);
});

// A run that the browser shapes is one glyph for a whole word (#4517), and the label is centered on its advance. At 24 px, Chromium
// on Linux rounds the width of such a run, which then differs from half of its width at 48 px by up to about 1 %
// (font-faces/complex-scripts moved 1 to 3 px to the left, #4000). A run drawn at EM has the advance of what is drawn, and
// it is measured at EM only. Line breaking still measures at 48 px, so the text breaks into the same lines at both sizes.
test('a run of small text that the browser shapes has the advance and the box that are measured at EM', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, measured: string[] = [];
    // (The width at 24 px is not half of the width at 48 px, as in Chromium on Linux.)
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: '', textAlign: '', clearRect() {}, fillText() {},
        measureText(this: {font: string}, t: string) { measured.push(this.font); const m = at(this, {width: 10 * t.length, actualBoundingBoxLeft: 1, actualBoundingBoxRight: 10 * t.length, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 7}); if (/48px/.test(this.font)) m.width += 6; return m; }});
    atlas.ctx = fake(128); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
    // (16 px at a pixel ratio of 1: glyphs drawn at EM.)
    const s = atlas.shape('الإسكندرية', '400|x', 20, 0, 1.2, 16, 16), g = s.lines[0].glyphs[0];
    assert.equal(g.res, 1);
    assert.deepEqual([g.advance, s.lines[0].width], [100, 100], 'the advance is the width at 24 px, not half of the width at 48 px (103)');
    assert.deepEqual(measured.filter(f => f.includes('24px')), ['400 24px "x", sans-serif'], 'the run is measured once at 24 px');
    const before = measured.length;
    assert.equal(atlas.commit(s), true);
    assert.equal(measured.length, before, 'it is not measured again when it is drawn');
    assert.deepEqual([g.left, Math.round(g.top + 0.88), g.w, g.h], [-1, 15, 1 + 100 + 8, 15 + 7 + 8], 'the box measured at 24 px, with the top of a local glyph');
    // Large text draws the run at 48 px, with the advance at 48 px, and breaks it into the same lines.
    const large = atlas.shape('الإسكندرية', '400|x', 20, 0, 1.2, 16, 40);
    assert.deepEqual([large.lines[0].glyphs[0].res, large.lines[0].glyphs[0].advance], [2, 103]);
    assert.deepEqual(large.lines.map((l: any) => l.text), s.lines.map((l: any) => l.text));
});

// MapLibre GL JS draws a glyph from a local font 0.88 units lower than a glyph of a glyph file with the same ascent: every
// glyph of a style without glyphs (#3960), and in a style with glyphs each glyph that it draws locally, such as CJK or Thai
// (#4027). It draws Hebrew from the glyph files, so a run of Hebrew that the canvas draws in its place stays.
test('a glyph from a local font sits as low as MapLibre GL JS draws it, with and without glyphs in the style', () => {
    const fake = () => ({canvas: {width: 2048, height: 128}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText(this: {font: string}) { return at(this, {width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 17.2, actualBoundingBoxDescent: 4}); }});
    const noGlyphs = new GlyphAtlas('sans-serif') as any, withGlyphs = new GlyphAtlas('sans-serif') as any;
    for (const atlas of [noGlyphs, withGlyphs]) { atlas.ctx = fake(); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent(); }
    withGlyphs.glyphsURL = 'https://example.com/{fontstack}/{range}.pbf';
    // (A font key without a stack asks for no glyph file, so the canvas draws the glyph in both atlases.)
    for (const g of [noGlyphs.glyph('中', '400|x'), withGlyphs.glyph('中', '400|x'), withGlyphs.glyph('ไทย', '400|x'), noGlyphs.glyph('שלום', '400|x')]) {
        assert.ok(Math.abs(g.top - (17.5 - 0.88)) < 1e-9, `top ${g.top}: the ascent rounded up at 48 px, 0.88 lower`);
        assert.equal(g.local, true);
    }
    const standIn = withGlyphs.glyph('שלום', '400|x');
    assert.equal(standIn.top, 17.5, 'the ascent, rounded up at 48 px');
    assert.equal(standIn.local, undefined);
});

// A line that mixes Hebrew or Arabic with CJK is one glyph for the canvas, which would give both the same place. In a style with
// glyphs the CJK drops and the Hebrew or Arabic stays, so the line is drawn in runs (#4027).
test('in a style with glyphs, CJK next to Hebrew or Arabic sits low and the right-to-left letters stay', () => {
    const fake = () => ({canvas: {width: 2048, height: 128}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText(this: {font: string}, t: string) { return at(this, {width: 20 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 17.2, actualBoundingBoxDescent: 4}); }});
    for (const text of ['אבג阿衣乌', 'نشاط阿衣乌', '阿衣 نشاط 乌唉']) {
        const atlas = new GlyphAtlas('sans-serif') as any;
        atlas.ctx = fake(); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
        atlas.glyphsURL = 'https://example.com/{fontstack}/{range}.pbf';
        const glyphs = atlas.shape(text, '400|x', 100, 0).lines[0].glyphs as any[], chars = atlas.shape(text, '400|x', 100, 0).lines[0].chars as string[];
        assert.ok(glyphs.length > 1, `${text}: one glyph for each run`);
        for (let i = 0; i < glyphs.length; i++) {
            if (/^\s*$/.test(chars[i])) continue;
            const cjk = /[\u4e00-\u9fff]/.test(chars[i]);
            assert.equal(glyphs[i].local, cjk ? true : undefined, `${text}: "${chars[i]}"`);
            assert.ok(Math.abs(glyphs[i].top - (cjk ? 17.5 - 0.88 : 17.5)) < 1e-9, `${text}: "${chars[i]}" top ${glyphs[i].top}`);
        }
    }
});

// The server render places a line as the map does, so its shaper marks the glyphs that the map draws from a local font in a
// style with glyphs (#4027), also in a line without styles.
test('the estimating shaper marks the local glyphs of a style with glyphs, and none of Hebrew', () => {
    const shaper = new EstimateShaper() as any;
    shaper.withGlyphs = true;
    const cjk = shaper.shape('阿衣乌', '400|x', 100, 0).lines[0].glyphs, hebrew = shaper.shape('שלום', '400|x', 100, 0).lines[0].glyphs;
    assert.ok(cjk?.every((g: any) => g.local), 'CJK is local');
    assert.equal(hebrew, undefined, 'Hebrew is not');
});

// The map draws each word of a line of Arabic or Hebrew on its own and takes the Latin letters of that line from the glyph
// files (`styleRuns`, #4517), so the server measures them by the files too: the label of text-arabic/letter-spacing breaks
// into three lines in both, as in MapLibre GL JS (#4822).
test('the estimating shaper measures the Latin run of a line of Arabic by the glyph files', () => {
    const shaper = new EstimateShaper() as any;
    shaper.withGlyphs = true;
    shaper.exact = (ch: string) => /[a-z]/i.test(ch) ? 10 : undefined;
    const line = shaper.shape('مرتفع Not spaced', '400|x', 100, 0).lines[0], latin = line.chars.map((c: string, i: number) => [c, line.glyphs[i]]).filter(([c]: string[]) => /[a-z]/i.test(c));
    assert.equal(latin.length, 9);
    for (const [c, g] of latin) assert.deepEqual([c, g.advance, g.file, g.local], [c, 10, true, undefined], `"${c}"`);
    // (With letter spacing each grapheme is a run of its own, and a Hebrew letter still has no file.)
    const spaced = shaper.shape('שלום Not', '400|x', 100, 0.1).lines[0];
    assert.deepEqual(spaced.glyphs.map((g: any) => !!g.file), [false, false, false, false, false, true, true, true]);
});

// When the atlas is full, it is emptied, and the canvas with it: the glyph that fills it is drawn after that, at its
// own place on the emptied canvas, and no other glyph is drawn over it.
test('a glyph that empties the full atlas is drawn on the emptied canvas, at a place of its own', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fills: number[][] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {},
        measureText() { return at(this, {width: 50, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 50, actualBoundingBoxAscent: 50, actualBoundingBoxDescent: 10}); },
        fillText: (_t: string, x: number, y: number) => fills.push([x, y])});
    atlas.ctx = fake(128); atlas.newContext = fake;
    atlas.flush = () => atlas.drawnSent();
    let i = 0;
    while (atlas.resets === 0) atlas.glyph(String.fromCodePoint(0x4e00 + i++), '400|x');
    assert.equal(atlas.drawn.length, 1, 'the glyph that emptied the atlas waits for the renderer');
    const [sx, sy, x, y] = atlas.drawn[0];
    assert.deepEqual([sx, sy, x, y], [0, 0, 1, 1], 'at the start of the canvas and of the atlas');
    assert.deepEqual(fills[fills.length - 1], [sx + 8, sy + 108], 'drawn after the canvas was emptied');
    atlas.glyph(String.fromCodePoint(0x4e00 + i), '400|x');
    assert.notDeepEqual(atlas.drawn[1].slice(0, 2), atlas.drawn[0].slice(0, 2), 'the next glyph has another place on the canvas');
});

// While the camera moves, the map sets `hold`: a full atlas then keeps its glyphs and is not emptied, and the text that
// needs more waits. Emptying it placed every label of the view again in one frame.
test('a full atlas that holds keeps its glyphs: the next glyph waits, and the atlas keeps them after the hold', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: () => ({width: 50, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 50, actualBoundingBoxAscent: 50, actualBoundingBoxDescent: 10})});
    atlas.ctx = fake(128); atlas.newContext = fake;
    atlas.flush = () => atlas.drawnSent();
    atlas.hold = true;
    let i = 0;
    while (!atlas.keep && i < 5000) atlas.glyph(String.fromCodePoint(0x4e00 + i++), '400|x');
    assert.equal(atlas.resets, 0, 'the full atlas is not emptied');
    assert.equal(atlas.keep, true, 'it keeps its glyphs');
    const first = atlas.glyph(String.fromCodePoint(0x4e00), '400|x');
    assert.ok(first.w > 0, 'a glyph that it had is still there');
    atlas.waiting = false;
    const next = atlas.glyph(String.fromCodePoint(0x4e00 + i + 1), '400|x');
    assert.deepEqual([next.w, atlas.waiting], [0, true], 'a new glyph waits');
    atlas.hold = false;
    atlas.glyph(String.fromCodePoint(0x4e00 + i + 2), '400|x');
    assert.equal(atlas.resets, 0, 'after the hold the atlas keeps its glyphs until the map empties it');
    atlas.clear(false, true);
    assert.equal(atlas.keep, false);
});

test('local ideographs wait for a placed label and a styled copy gets the same atlas position (#4645)', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, drawn: string[] = [];
    atlas.ctx = {canvas: {width: 2048, height: 256}, clearRect() {}, fillText(t: string) { drawn.push(t); },
        measureText() { return {width: 46, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 46, actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 6}; }};
    const shape = (text: string) => atlas.shape(text, '400|x', 10, 0);
    const rejected = shape('大阪府'), placed = shape('大阪駅');
    assert.deepEqual(drawn, [], 'measuring and shaping use no atlas space');
    assert.equal(atlas.commit(placed), true);
    assert.deepEqual(drawn, [...'大阪駅']);
    const styled = shape('\uE0022|||\uE003府').lines[0].glyphs[0], shared = rejected.lines[0].glyphs[2];
    assert.deepEqual(drawn, [...'大阪駅府'], 'the pending character draws before the copy');
    assert.notEqual(styled, shared);
    assert.deepEqual([styled.x, styled.y], [shared.x, shared.y]);
    assert.equal(atlas.commit(rejected), true);
    assert.equal(drawn.length, 4, 'each shared character draws once');
    for (let i = 0; i < 4100; i++) shape(String.fromCodePoint(0x4e00 + i));
    assert.equal(atlas.pending.size, 4096, 'a stream of rejected ideographs cannot grow the waiting list without bound');
    assert.ok(drawn.length > 4, 'the next glyphs take their places at once');
});

// Complex text is one glyph for each word (#3044, #4517), and it takes its place in the atlas when a label that shows it is
// placed (`commit`, #4504). When the glyph of a later word empties the full atlas, the glyph of an earlier word points to a
// place of the emptied atlas, and `resets` says so: the map places the labels again, and the text shaped again gets
// glyphs of the emptied atlas.
test('complex text takes its places in the atlas at its commit, and text shaped again after a commit that empties the atlas gets glyphs of the emptied atlas', () => {
    const font = '400|x', text = 'မြန်မာ နိုင်ငံ ရန်ကုန်';
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        // (A space has no ink, and no place in the atlas.)
        measureText(t: string) { const ink = t.trim() ? 1 : 0; return at(this, {width: 20 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 46 * ink, actualBoundingBoxAscent: 54 * ink, actualBoundingBoxDescent: 6 * ink}); }});
    let across = 0;
    for (let fill = 250; fill < 275; fill++) {
        const atlas = new GlyphAtlas('sans-serif') as any;
        atlas.ctx = fake(128); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent();
        for (let i = 0; i < fill; i++) atlas.glyph(String.fromCodePoint(0x4e00 + i), font);
        const resets = atlas.resets, version = atlas.version;
        let s = atlas.shape(text, font, 6, 0);
        assert.ok(s.lines.length > 1, `${s.lines.length} lines`);
        assert.equal(atlas.version, version, 'shaping alone takes no place in the atlas');
        assert.equal(atlas.commit(s), true);
        if (atlas.resets > resets) {
            across++;
            s = atlas.shape(text, font, 6, 0);
            const again = atlas.resets;
            assert.equal(atlas.commit(s), true);
            assert.equal(atlas.resets, again, 'the text fits in the emptied atlas');
        }
        // A glyph of the current atlas is the one that the atlas keeps for its text, and it has its place.
        for (const l of s.lines) l.glyphs.forEach((g: any, i: number) => assert.ok(g === atlas.glyphs.get(`2${font}`)?.get(l.chars[i]) && !atlas.pending.has(g), `"${l.chars[i]}" after ${fill} glyphs is in the atlas`));
    }
    assert.ok(across > 0, 'the atlas is emptied while the text is committed');
});

// The first use of a font family can take half a second, so the fonts of the style are looked up before the first
// label placement needs them, one font in each task (#326).
test('warm() looks up each font of the style once, in later tasks, and not when the style has glyph files', async () => {
    // The test waits for the lookups themselves, with a bound, and not for a fixed time: on a busy runner the timers
    // of warm() can fire late (#712).
    const atlas = new GlyphAtlas('sans-serif') as any, measured: string[] = [];
    let inTask = false, sameTask = 0;
    atlas.ctx = {font: '', measureText() {
        if (inTask) sameTask++;
        inTask = true; queueMicrotask(() => { inTask = false; });
        measured.push(this.font); return {width: 0};
    }};
    const turn = () => new Promise(r => setTimeout(r, 1));
    const until = async (done: () => boolean) => { for (const end = Date.now() + 5000; !done() && Date.now() < end;) await turn(); };
    atlas.warm(['Noto Sans Bold', ['Open Sans Italic', 'Arial Unicode MS Regular'], 'Noto Sans Bold']);
    assert.deepEqual(measured, [], 'nothing is looked up in the task that asks');
    await until(() => measured.length >= 2);
    for (let i = 0; i < 5; i++) await turn();
    assert.deepEqual(measured, ['700 48px "Noto Sans", sans-serif', 'italic 400 48px "Open Sans", "Arial Unicode MS", sans-serif']);
    assert.equal(sameTask, 0, 'each font is looked up in a task of its own');
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    atlas.fetchGlyphs = () => new Promise(() => {});
    atlas.warm(['Roboto Regular']);
    for (let i = 0; i < 5; i++) await turn();
    assert.equal(measured.length, 2, 'glyph files of the style make the lookup unnecessary');
});

// The first character of a script in a font style makes the browser look for its fallback font, 5 to 15 ms, so at each
// `idle` the scripts that the canvas draws are looked up in every font of the labels, one font and one script in each task,
// also in a style with glyph files, whose CJK the canvas draws (#4532).
test('warmScripts() looks up each script that the canvas drew in each font, once, one in each task', async () => {
    const atlas = new GlyphAtlas('sans-serif') as any, measured: string[] = [];
    let inTask = false, sameTask = 0;
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    atlas.fetchGlyphs = () => Promise.resolve(new Response(null, {status: 404}));
    atlas.onGlyphsError = () => {};
    atlas.ctx = {font: '', canvas: {width: 2048, height: 128}, fillText() {}, clearRect() {}, measureText(text: string) {
        // (The advance of a glyph is measured once more without hinting, in the same task: #3960.)
        if ((this as any).textRendering === 'geometricPrecision') return {width: 24, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 24, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4};
        if (inTask) sameTask++;
        inTask = true; queueMicrotask(() => { inTask = false; });
        measured.push(`${this.font.replace(/ 24px.*/, '')}|${text}`);
        return {width: 24, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 24, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4};
    }};
    // (The canvas draws what the glyph files do not have: an ideograph of a block that is looked up from the start, and Cyrillic.)
    const turn = () => new Promise(r => setTimeout(r, 1));
    const until = async (done: () => boolean) => { for (const end = Date.now() + 5000; !done() && Date.now() < end;) await turn(); };
    const chars = ['泉', 'Ж'];
    for (const ch of chars) atlas.glyph(ch, fontKey(['Open Sans Regular']));
    await until(() => atlas.loading === 0);
    for (const ch of chars) atlas.glyph(ch, fontKey(['Open Sans Regular']));
    assert.equal(measured.length, 2, 'the canvas measures the characters that the files do not have');
    measured.length = 0; sameTask = 0;
    atlas.warmScripts(['Noto Sans Italic', 'Noto Sans Italic', ['Noto Sans Bold']]);
    assert.deepEqual(measured, [], 'nothing is looked up in the task that asks');
    await until(() => measured.length >= 16);
    for (let i = 0; i < 5; i++) await turn();
    const scripts = [...'大あ한عאकกЖ'];
    assert.deepEqual(measured, [...scripts.map(ch => 'italic 400|' + ch), ...scripts.map(ch => '700|' + ch)], 'Han, kana, Hangul, Arabic, Hebrew, Devanagari, Thai, and the Cyrillic that the canvas drew');
    assert.equal(sameTask, 0, 'each font and script is looked up in a task of its own');
    atlas.warmScripts(['Noto Sans Italic']);
    for (let i = 0; i < 5; i++) await turn();
    assert.equal(measured.length, 16, 'a script is looked up once in each font');
    // (While the map moves, the lookups wait for the next idle.)
    // (The map moves after the first lookup of this call.)
    let moved = false;
    const idle = () => { if (measured.length >= 17) moved = true; return !moved; };
    atlas.warmScripts(['Noto Sans Regular'], idle);
    await until(() => moved);
    for (let i = 0; i < 5; i++) await turn();
    assert.equal(measured.length, 17, 'no lookup while the map is not idle');
    atlas.warmScripts(['Noto Sans Regular'], () => true);
    await until(() => measured.length >= 24);
    for (let i = 0; i < 5; i++) await turn();
    assert.equal(measured.length, 24, 'the rest at the next idle');
});

// With glyph files, the file of the first 256 characters of each font stack is requested when the map starts, at the
// same time as the tiles, instead of after the first label placement, which waits for the tiles (#371).
test('warm() requests the first glyph file of each font stack once, when the style has glyph files', async () => {
    const atlas = new GlyphAtlas('sans-serif') as any, urls: string[] = [];
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    atlas.fetchGlyphs = (url: string) => { urls.push(url); return Promise.resolve(new Response(null, {status: 404})); };
    atlas.warm([['Noto Sans Bold', 'Arial Unicode MS Bold'], 'Noto Sans Regular', 'Noto Sans Regular']);
    assert.deepEqual(urls, ['https://example.com/Noto%20Sans%20Bold%2CArial%20Unicode%20MS%20Bold/0-255.pbf', 'https://example.com/Noto%20Sans%20Regular/0-255.pbf']);
    assert.equal(atlas.loading, 2, 'the map is not idle while they are on their way');
    await new Promise(r => setTimeout(r, 0));
    assert.equal(atlas.loading, 0, 'a file that fails counts as arrived');
    atlas.warm(['Noto Sans Regular']);
    assert.equal(urls.length, 2, 'a file is requested once');
});

test('a glyph file that only warm() requested reports its failure when a label needs it, once (#5465)', async () => {
    const wait = () => new Promise(r => setTimeout(r, 0));
    // (`before`: the label asks while the request is on its way.)
    for (const before of [false, true]) {
        const atlas = new GlyphAtlas('sans-serif') as any, errors: string[] = [];
        atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
        atlas.onGlyphsError = (e: Error) => errors.push(e.message);
        atlas.fetchGlyphs = () => Promise.resolve(new Response(null, {status: 404}));
        atlas.warm(['Noto Sans Regular']);
        if (before) atlas.fromFile('a', 'Noto Sans Regular');
        await wait();
        assert.equal(errors.length, before ? 1 : 0, 'no label needs the file yet');
        atlas.fromFile('a', 'Noto Sans Regular'); atlas.fromFile('b', 'Noto Sans Regular');
        assert.equal(errors.length, 1);
        assert.match(errors[0], /404/);
        // (A file that warm() did not request reports at once.)
        atlas.fromFile('Ā', 'Noto Sans Regular');
        await wait();
        assert.equal(errors.length, 2);
    }
});

// A face of `font-faces` that covers only some of 0-255 leaves the other characters to the glyph file, so warm() still requests
// the file 0-255; a face that covers all of 0-255 makes it unnecessary (#4139).
test('warm() skips the first glyph file only for a stack whose face covers all of 0-255 (#4139)', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, urls: string[] = [];
    atlas.setGlyphs('https://example.com/{fontstack}/{range}.pbf');
    atlas.fetchGlyphs = (url: string) => { urls.push(url); return Promise.resolve(new Response(null, {status: 404})); };
    atlas.faces = new Map([['a', {name: 'Letters', ranges: [[0x61, 0x7a]]}], ['b', {name: 'Latin', ranges: [[0, 0xff]]}]]);
    atlas.warm(['Letters', 'Latin']);
    assert.deepEqual(urls, ['https://example.com/Letters/0-255.pbf']);
});

// Line breaking measures each paragraph and each word. The same word can occur in many names (#4615).
test('labels share the measures of a word only at the same font and resolution, and a new font measures again', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, calls: string[] = [];
    let width = 12;
    const fake = (height = 128) => ({canvas: {width: 2048, height}, font: '', clearRect() {}, fillText() {},
        measureText(text: string) {
            calls.push(text);
            return at(this, {width: width * text.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width * text.length,
                actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4});
        }});
    atlas.ctx = fake(); atlas.newContext = fake;
    const name = (text: string, font = '400|x', px = 48) => atlas.shape(text, font, 20, 0, 1.2, 16, px).lines[0].width;
    const words = () => calls.filter(t => t === 'سوق').length;
    assert.equal(name('سوق القاهرة'), 12 * 'سوق القاهرة'.length);
    name('سوق دمشق');
    assert.equal(words(), 1, 'the second label reuses the width of the first word');
    name('سوق عمان', '700|x');
    assert.equal(words(), 2, 'another font has its own width');
    assert.equal(name('سوق', '400|x', 8), 36);
    assert.equal(words(), 3, 'the actual line at the smaller resolution has its own measure');
    width = 14;
    atlas.clear(true);
    assert.equal(name('سوق القاهرة'), 14 * 'سوق القاهرة'.length);
    assert.equal(words(), 4, 'the loaded face replaces the fallback');
    for (let i = 0; i < 2100; i++) atlas.measure('سوق' + i, '400|x', 0);
    assert.ok(atlas.metrics.size <= 2048, 'the cache of measures is bounded');
});

test('a glyph that waits for room in the atlas keeps its measures and gets its place only when it fits (#4615)', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    let calls = 0;
    atlas.ctx = {canvas: {width: 2048, height: 128}, clearRect() {}, fillText() {}, measureText() {
        calls++;
        return {width: 48, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 46, actualBoundingBoxAscent: 38, actualBoundingBoxDescent: 8};
    }};
    atlas.height = atlas.penY = 2048;
    atlas.hold = true;
    for (let i = 0; i < 4; i++) assert.equal(atlas.glyph('東', '400|x').w, 0);
    assert.equal(atlas.drawn.length, 0);
    assert.equal(calls, 1);
    atlas.hold = false;
    atlas.clear(false, true);
    const g = atlas.glyph('東', '400|x');
    assert.equal(calls, 1);
    assert.deepEqual([g.x, g.y, g.advance, atlas.drawn.length], [1, 1, 24, 1]);
});
