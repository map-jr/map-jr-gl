// The distance field of the glyphs that the canvas draws (#1841) is found in two passes, the nearest ink in each row and
// then the nearest of those rows (#4563). With a search of the whole square of 25 by 25 pixels around each pixel, a frame
// with a few new words of Arabic held the GPU of an iPhone 12 mini so long that the next frame came 40 to 50 ms after it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SHADERS} from '../../src/engine/gl.ts';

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

test('the row pass keeps all 32 bits of the distance on GPUs with 16-bit mediump integers (#4607)', () => {
    const row = SHADERS.glyphRow[1];
    const output = /\bout highp uvec2 (\w+);/.exec(row);
    assert.ok(output, 'the row texture needs a high precision integer output');
    assert.ok(row.includes(`${output[1]} = uvec2(floatBitsToUint(best), floatBitsToUint(inner))`));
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

// After that, the pow at each read of the row pass took about 40% of the time of both passes in SwiftShader, and
// 3,500 ideographs drawn at 48 px took 2 to 3 s (#4558).
test('the coverage of each pixel is raised to its power once, in a pass before the row pass (#4558)', () => {
    assert.ok(SHADERS.glyphCover, 'the pass before the row pass has a program: glyphCover');
    const [coverVs, coverFs] = SHADERS.glyphCover;
    // It draws at the place of each glyph on the canvas, as the row pass does, and keeps all 32 bits (#4607).
    assert.equal(coverVs, SHADERS.glyphRow[0]);
    assert.match(coverFs, /#define COVER/);
    assert.match(coverFs, /#if defined\(COVER\)\nout highp uvec2 h;/);
    // The loop of the row pass reads those terms and raises nothing to a power.
    const row = /#elif defined\(ROW\)\n  \/\/[^]*?\n#else/.exec(SHADERS.glyphRow[1]);
    assert.ok(row, 'the row pass has its own part of the shader');
    assert.match(row[0], /texelFetch\(u_pre, p \+ ivec2\(x, 0\), 0\)/);
    assert.doesNotMatch(row[0], /\bcov\(|\bpow\(/);
});
