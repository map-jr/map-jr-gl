// The section option "vertical-align" of `format` places a section within the height of the largest text of its
// line, as in MapLibre GL JS (#1029).
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EM} = await import('../../src/labels/text.ts');
const {compileExpr} = await import('../../src/style/expr.ts');

// A shaper whose glyphs are boxes one EM wide, so that the test needs no font.
const shaper = () => {
    const atlas = new GlyphAtlas('sans-serif') as any;
    atlas.glyph = () => ({x: 0, y: 0, w: 10, h: 10, left: 0, top: 0, advance: EM});
    atlas.images = (name: string) => name === 'pin' ? {width: 12, height: 12, pixelRatio: 1} : undefined;
    return atlas;
};
const near = (a: number, b: number, what?: string) => assert.ok(Math.abs(a - b) < 1e-9, `${what ?? ''}: ${a} is not ${b}`);
const shape = (expr: unknown[]) => shaper().shape(String(compileExpr(expr, 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, 1.2, 24).lines[0].glyphs;

test('format: vertical-align moves a smaller section within the line of a larger one', () => {
    const g = shape(['format', 'A', {'font-scale': 2}, 'b', {}, 'c', {'vertical-align': 'center'}, 'd', {'vertical-align': 'top'}, 'e', {'vertical-align': 'bottom'}]);
    // (Each glyph also moves by the offsets of the next test: 3.5 units for scale 2, and 0.48 for the line of scale 2.)
    const line = 0.48;
    near(g[0].dy, 3.5 + line, 'the section of scale 2');
    near(g[1].dy, line, 'without the option, a section sits at the bottom');
    near(g[2].dy, -EM / 2 + line, 'center');
    near(g[3].dy, -EM + line, 'top');
    near(g[4].dy, line, 'bottom');
});

// MapLibre GL JS scales a glyph about the top of its glyph box, 27.5 units above the baseline of a local glyph and
// 26.12 above that of a glyph file, and places the box as if it were 24 units tall, so a section of font-scale s sits
// lower by (top - 24) * (s - 1) units. The baseline of a line of the largest scale l is 0.48 * (l - 1) units lower
// than this library puts it (#3042).
test('format: a section of another font-scale moves down as in MapLibre GL JS', () => {
    const expr = ['format', 'a', {}, 'b', {'font-scale': 1.8}, 'c', {'font-scale': 0.5}];
    const g = shape(expr), line = 0.48 * 0.8;
    near(g[0].dy, line, 'local glyph, scale 1');
    near(g[1].dy, 3.5 * 0.8 + line, 'local glyph, scale 1.8');
    near(g[2].dy, 3.5 * -0.5 + line, 'local glyph, scale 0.5');
    const atlas = shaper();
    atlas.glyph = () => ({x: 0, y: 0, w: 10, h: 10, left: 0, top: 0, advance: EM, file: true});
    const f = atlas.shape(String(compileExpr(expr, 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, 1.2, 24).lines[0].glyphs;
    near(f[1].dy, (17 + 0.38 * EM - EM) * 0.8 + line, 'glyph file, scale 1.8');
    assert.equal(shape(['format', 'a', {}, 'b', {}])[0].dy ?? 0, 0, 'a line of scale 1 does not move');
});

test('format: vertical-align places an image in the line', () => {
    const g = shape(['format', 'A', {'font-scale': 2}, ['image', 'pin'], {'vertical-align': 'top'}, ['image', 'pin'], {'vertical-align': 'bottom'}]);
    // (In a line of scale 2 with a line height of 1.2, an image moves up by half of 0.2 em, #5945.)
    const h = g[1].imageHeight, up = 0.1 * EM;
    near(g[1].dy, -(2 * EM - h) / 2 - up, 'top');
    near(g[2].dy, (2 * EM - h) / 2 - up, 'bottom');
});

test('format: an image without vertical-align sits at the bottom of the line, as in MapLibre GL JS', () => {
    const g = shape(['format', 'A', {'font-scale': 2}, ['image', 'pin'], {}]);
    near(g[1].dy, (2 * EM - g[1].imageHeight) / 2 - 0.1 * EM, 'beside a larger text');
    const plain = shape(['format', 'A', {}, ['image', 'pin'], {}]);
    assert.equal(plain[1].dy, (EM - plain[1].imageHeight) / 2, 'in text with no other option');
});

// MapLibre GL JS puts the bottom of an image 24 units times the largest scale of its line below the top of that line, less 17 units
// and plus 17 for the block, whatever the line height is (`shapeLines` and `align`). `iconQuads` draws it 5 units above its `dy`.
test('format: the bottom of an image is at the content of its line at each font-scale and line height, as in MapLibre GL JS (#5945)', async () => {
    const {lineMiddle} = await import('../../src/labels/text.ts');
    for (const scale of [0.5, 1, 2, 3]) for (const lineHeight of [1, 1.2, 1.8]) for (const image of ['pin', 'tall']) {
        const atlas = shaper();
        atlas.images = (name: string) => ({pin: {width: 12, height: 12, pixelRatio: 1}, tall: {width: 40, height: 90, pixelRatio: 1}} as any)[name];
        const s = atlas.shape(String(compileExpr(['format', 'A', {'font-scale': scale}, ['image', image], {}], 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, lineHeight, 24);
        const g = s.lines[0].glyphs[1], l = Math.max(scale, 1), content = Math.max(l * EM, g.imageHeight), single = s.height === lineHeight * EM;
        near(lineMiddle(s, 0) + g.dy - 5 + g.imageHeight / 2, -s.height / 2 + content + (single ? lineHeight * EM / 2 - 17 : 0), `font-scale ${scale}, line height ${lineHeight}, ${image}`);
    }
});

// MapLibre GL JS puts a glyph 24 units times the largest scale of its line less 24 units times its own scale below the top of that line, less 17 units
// and plus 17 for the block, whatever the line height is (`shapeLines` and `align`), and the baseline of a glyph file is 26.12 units times the scale of the glyph below that.
test('format: the baseline of text is at the place of MapLibre GL JS at each font-scale and line height (#6007)', async () => {
    const {lineMiddle, BASELINE} = await import('../../src/labels/text.ts');
    for (const scale of [0.5, 1, 2, 3]) for (const lineHeight of [1, 1.2, 1.8]) for (const other of [0.5, 1]) {
        const atlas = shaper();
        atlas.glyph = () => ({x: 0, y: 0, w: 10, h: 10, left: 0, top: 0, advance: EM, file: true});
        const s = atlas.shape(String(compileExpr(['format', 'A', {'font-scale': scale}, 'b', {'font-scale': other}], 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, lineHeight, 24);
        const l = Math.max(scale, other), single = l === 1;
        [scale, other].forEach((k, i) => near(lineMiddle(s, 0) + BASELINE * EM * l + s.lines[0].glyphs[i].dy, -s.height / 2 + (l - k) * EM + 26.12 * k + (single ? lineHeight * EM / 2 - 17 : 0), `font-scale ${scale} beside ${other}, line height ${lineHeight}, glyph ${i}`));
    }
});

// The server shapes with `EstimateShaper`, whose lines have no glyphs when no section has a style.
test('format: an empty line does not decide how the block is centered, on the map and on the server (#6046)', async () => {
    const {lineMiddle, EstimateShaper} = await import('../../src/labels/text.ts');
    for (const lineHeight of [1, 1.2, 1.8]) for (const scale of [0.5, 1]) for (const text of ['\n\nab', 'a\n\nb', 'ab\n\n\n']) for (const shaper1 of [shaper(), new EstimateShaper()]) {
        const s = shaper1.shape(String(compileExpr(['format', text, {'font-scale': scale}], 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, lineHeight, 24), half = lineHeight * EM / 2;
        assert.equal(s.lines.length, 3);
        const first = s.lines[0].chars.length ? scale : 1;
        // The middle of the first line, less the move of a line of its scale within the line height.
        near(lineMiddle(s, 0) - half * first, -s.height / 2 + (scale === 1 ? 0 : 17 - half), `${JSON.stringify(text)}, line height ${lineHeight}, font-scale ${scale}`);
    }
});

// The lines of a formatted text with images, as MapLibre GL JS shapes them (#1777): a line with an image taller than
// its text is taller by the excess, so that the image does not cover the line before it, and a block with a line that
// is not as tall as the line height is centered from the baseline offset of 17 units, not from half the line height.
const block = (expr: unknown[], sizePx = 24) => {
    const atlas = shaper();
    atlas.images = (name: string) => ({pin: {width: 12, height: 12, pixelRatio: 1}, tall: {width: 40, height: 42, pixelRatio: 1}} as any)[name];
    return atlas.shape(String(compileExpr(expr, 0 as any)({} as any)), '400\u0000Noto Sans', 100, 0, 1.2, sizePx);
};

test('format: a line with a tall image makes room for it above its text, as in MapLibre GL JS', async () => {
    const {lineMiddle} = await import('../../src/labels/text.ts');
    const LH = 1.2 * EM, s = block(['format', 'Paris\n', {}, 'USA', {}, ['image', 'tall'], {}], 16);
    const img = s.lines[1].glyphs!.find((g: any) => g.image)!;
    assert.equal(img.imageHeight, 42 * EM / 16);
    const excess = img.imageHeight - EM;
    near(s.height, 2 * LH + excess, 'the block is taller by the excess of the image');
    near(lineMiddle(s, 1) - lineMiddle(s, 0), LH + excess, 'the second line moves down by the excess');
    // When a line is not as tall as the line height, the middle of the first line is 17 units below the top of the block.
    near(lineMiddle(s, 0), -s.height / 2 + 17, 'the first line');
    // The top of the image is below the bottom of the first line: it covers no text of the line before it.
    assert.ok(lineMiddle(s, 1) + img.dy! - img.imageHeight / 2 >= lineMiddle(s, 0) + LH / 2 - 1e-9);
});

test('format: an image no taller than its text keeps the lines of plain text', async () => {
    const {lineMiddle} = await import('../../src/labels/text.ts');
    const LH = 1.2 * EM, s = block(['format', 'Paris\n', {}, 'USA', {}, ['image', 'pin'], {}]);
    assert.equal(s.height, 2 * LH);
    assert.equal(lineMiddle(s, 0), -LH / 2);
    assert.equal(lineMiddle(s, 1), LH / 2);
});
