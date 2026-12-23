// The distance field of the glyphs that the canvas draws (#1841) is found in two passes, the nearest ink in each row and
// then the nearest of those rows (#4563). With a search of the whole square of 25 by 25 pixels around each pixel, a frame
// with a few new words of Arabic held the GPU of an iPhone 12 mini so long that the next frame came 40 to 50 ms after it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HEAD, SHADERS} from '../../src/engine/gl.ts';

test('the distance field of canvas glyphs searches a row in one pass and a column in the next (#4563)', () => {
    assert.ok(SHADERS.glyphRow, 'the first pass has a program: glyphRow');
    const [rowVs, rowFs] = SHADERS.glyphRow, [sdfVs, sdfFs] = SHADERS.glyphSdf;
    // The first pass draws at the place of each glyph on the canvas, and the second at its place in the atlas.
    assert.match(rowVs, /gl_Position = vec4\(a_v\.zw/);
    assert.match(sdfVs, /gl_Position = vec4\(a_v\.xy/);
    // The first pass writes two floats for each pixel (as their bits), and the second reads them.
    assert.match(rowFs, /#define ROW/);
    assert.match(sdfFs, /texelFetch\(u_row, [^;]*\)\.rg/);
    // No pass searches rings of pixels: the first reads 2R + 1 pixels of a row, the second 2R + 1 of a column.
    assert.doesNotMatch(sdfFs, /8 \* r/);
});

// The first pass writes the bits of a float, and the second reads them into a variable. A GPU can keep a medium precision
// integer, the default of a fragment shader, in 16 bits: then each label had a gray box (#4607), or was a row of blocks (#5125).
test('both passes keep all 32 bits of the distance on GPUs with 16-bit mediump integers (#4607, #5125)', () => {
    assert.match(HEAD, /^precision highp float;\s*precision highp int;$/m);
    const row = SHADERS.glyphRow[1], output = /\bout uvec2 (\w+);/.exec(row);
    assert.ok(output && row.includes(`${output[1]} = uvec2(floatBitsToUint(best), floatBitsToUint(inner))`));
    // No shader sets another precision for its integers, or for one of them.
    for (const [name, pair] of Object.entries(SHADERS)) for (const text of pair) assert.doesNotMatch(text.replace(/\/\/.*/g, ''), /\b(mediump|lowp)\b/, name);
});

// In SwiftShader the search of the square around each covered pixel cost about 2 ms per glyph drawn at 48 px, and the
// test of the box at each read of a pixel about half of the first pass: a view of 3,500 ideographs held a frame for
// seconds (#4558).
test('the distance field inside the ink takes the two passes too, and no read of a pixel tests the box (#4558)', () => {
    const [, fs] = SHADERS.glyphSdf;
    // One loop reads the rows (the nearest ink, or inside the ink the nearest pixel that is not covered), and no loop is nested.
    assert.doesNotMatch(fs, /for \([^)]*\)[^;]*for \(/);
    assert.doesNotMatch(fs, /ivec2\(x, y\)/);
    // The loops keep inside the box of the glyph, so that the coverage is read with no test of the box.
    assert.doesNotMatch(fs, /lessThan\(q, lo\)|greaterThan\(q, hi\)/);
    assert.match(fs, /for \(int x = max\(-R, lo\.x - p\.x\); x <= min\(R, hi\.x - p\.x\)/);
});

// In Linux WebKit a uint that a bool selects (by ?: or by an index) reads 0, so every pixel of the field had the value of
// the edge (191) and text drew faint or not at all (#4975). The second pass chooses between the floats instead.
test('the column pass chooses between the two distances after it turns them into floats (#4975)', () => {
    const [, fs] = SHADERS.glyphSdf;
    assert.doesNotMatch(fs, /uintBitsToFloat\([^()]*\?/);
    assert.doesNotMatch(fs, /\bt\[[^\]]*\?/);
    assert.match(fs, /in_ \? uintBitsToFloat\(t\.g\) : uintBitsToFloat\(t\.r\)/);
});
