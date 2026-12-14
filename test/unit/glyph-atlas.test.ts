// The glyph atlas starts small and grows as glyphs arrive, instead of taking 4 MB when the map starts (#27).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EstimateShaper} = await import('../../src/labels/text.ts');
const {fontKey} = await import('../../src/style/resolve.ts');

test('the glyph atlas starts small and grows, keeping the pixels it has', () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    assert.ok(atlas.data.length <= 2048 * 256, `starts with ${atlas.data.length} bytes`);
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
        measureText: () => ({width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 20, actualBoundingBoxDescent: 4}),
        fillText: (_t: string, x: number, y: number) => drawn.push([x, y]), clearRect() {},
        getImageData() { throw new Error('getImageData'); }});
    atlas.ctx = fake(128);
    atlas.newContext = fake;
    atlas.flush = () => { taken.push(atlas.drawn.length); atlas.drawnSent(); };
    const first = atlas.glyph('a', '400|x');
    assert.deepEqual(atlas.drawn, [[0, 0, first.x, first.y, 28, 32]], 'a place on the canvas and one in the atlas');
    assert.deepEqual(drawn[0], [4, 24], 'drawn with the border of SDF_BUFFER');
    for (let i = 0; i < 400; i++) atlas.glyph(String.fromCharCode(0x100 + i), '400|x');
    // 73 cells of 28 pixels fit in a row of 2048, and 4 rows of 32 in 128.
    assert.deepEqual(taken, [292]);
    assert.equal(atlas.drawn.length, 401 - 292);
    assert.deepEqual(atlas.dirty, [], 'no glyph of a file');
});

// MapLibre GL JS draws a glyph from a local font 0.88 units lower than a glyph of a glyph file with the same ascent: every
// glyph of a style without glyphs (#3960), and in a style with glyphs each glyph that it draws locally, such as CJK or Thai
// (#4027). It draws Hebrew from the glyph files, so a run of Hebrew that the canvas draws in its place stays.
test('a glyph from a local font sits as low as MapLibre GL JS draws it, with and without glyphs in the style', () => {
    const fake = () => ({canvas: {width: 2048, height: 128}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: () => ({width: 20, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 17.2, actualBoundingBoxDescent: 4})});
    const noGlyphs = new GlyphAtlas('sans-serif') as any, withGlyphs = new GlyphAtlas('sans-serif') as any;
    for (const atlas of [noGlyphs, withGlyphs]) { atlas.ctx = fake(); atlas.newContext = fake; atlas.flush = () => atlas.drawnSent(); }
    withGlyphs.glyphsURL = 'https://example.com/{fontstack}/{range}.pbf';
    // (A font key without a stack asks for no glyph file, so the canvas draws the glyph in both atlases.)
    for (const g of [noGlyphs.glyph('中', '400|x'), withGlyphs.glyph('中', '400|x'), withGlyphs.glyph('ไทย', '400|x'), noGlyphs.glyph('שלום', '400|x')]) {
        assert.ok(Math.abs(g.top - (18 - 0.88)) < 1e-9, `top ${g.top}: the ascent rounded up, 0.88 lower`);
        assert.equal(g.local, true);
    }
    const standIn = withGlyphs.glyph('שלום', '400|x');
    assert.equal(standIn.top, 18, 'the ascent, rounded up');
    assert.equal(standIn.local, undefined);
});

// A line that mixes Hebrew or Arabic with CJK is one glyph for the canvas, which would give both the same place. In a style with
// glyphs the CJK drops and the Hebrew or Arabic stays, so the line is drawn in runs (#4027).
test('in a style with glyphs, CJK next to Hebrew or Arabic sits low and the right-to-left letters stay', () => {
    const fake = () => ({canvas: {width: 2048, height: 128}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: (t: string) => ({width: 20 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 20, actualBoundingBoxAscent: 17.2, actualBoundingBoxDescent: 4})});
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
            assert.ok(Math.abs(glyphs[i].top - (cjk ? 18 - 0.88 : 18)) < 1e-9, `${text}: "${chars[i]}" top ${glyphs[i].top}`);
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

// When the atlas is full, it is emptied, and the canvas with it: the glyph that fills it is drawn after that, at its
// own place on the emptied canvas, and no other glyph is drawn over it.
test('a glyph that empties the full atlas is drawn on the emptied canvas, at a place of its own', () => {
    const atlas = new GlyphAtlas('sans-serif') as any, fills: number[][] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {},
        measureText: () => ({width: 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 100, actualBoundingBoxAscent: 100, actualBoundingBoxDescent: 20}),
        fillText: (_t: string, x: number, y: number) => fills.push([x, y])});
    atlas.ctx = fake(128); atlas.newContext = fake;
    atlas.flush = () => atlas.drawnSent();
    let i = 0;
    while (atlas.resets === 0) atlas.glyph(String.fromCodePoint(0x4e00 + i++), '400|x');
    assert.equal(atlas.drawn.length, 1, 'the glyph that emptied the atlas waits for the renderer');
    const [sx, sy, x, y] = atlas.drawn[0];
    assert.deepEqual([sx, sy, x, y], [0, 0, 1, 1], 'at the start of the canvas and of the atlas');
    assert.deepEqual(fills[fills.length - 1], [sx + 4, sy + 104], 'drawn after the canvas was emptied');
    atlas.glyph(String.fromCodePoint(0x4e00 + i), '400|x');
    assert.notDeepEqual(atlas.drawn[1].slice(0, 2), atlas.drawn[0].slice(0, 2), 'the next glyph has another place on the canvas');
});

// Complex text is one glyph for each line (#3044), and it takes its place in the atlas when a label that shows it is
// placed (`commit`, #4504). When the glyph of a later line empties the full atlas, the glyph of an earlier line points to a
// place of the emptied atlas, and `resets` says so: the map places the labels again, and the text shaped again gets
// glyphs of the emptied atlas.
test('complex text takes its places in the atlas at its commit, and text shaped again after a commit that empties the atlas gets glyphs of the emptied atlas', () => {
    const font = '400|x', text = 'မြန်မာ နိုင်ငံ ရန်ကုန်';
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', clearRect() {}, fillText() {},
        measureText: (t: string) => ({width: 20 * t.length, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 100, actualBoundingBoxAscent: 100, actualBoundingBoxDescent: 20})});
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
        for (const l of s.lines) assert.ok(l.glyphs[0] === atlas.glyphs.get(`${font}|${l.text}`) && !atlas.pending.has(l.glyphs[0]), `"${l.text}" after ${fill} glyphs is in the atlas`);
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
    assert.deepEqual(measured, ['700 24px "Noto Sans", sans-serif', 'italic 400 24px "Open Sans", "Arial Unicode MS", sans-serif']);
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
