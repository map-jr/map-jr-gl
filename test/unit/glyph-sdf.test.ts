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
    // The first pass writes a float for each pixel (as its bits), and the second reads it.
    assert.match(rowFs, /#define ROW/);
    assert.match(sdfFs, /uintBitsToFloat\(texelFetch\(u_row/);
    // No pass searches rings of pixels: the first reads 2R + 1 pixels of a row, the second 2R + 1 of a column.
    assert.doesNotMatch(sdfFs, /8 \* r/);
});

test('the row pass keeps all 32 bits of the distance on GPUs with 16-bit mediump integers (#4607)', () => {
    const row = SHADERS.glyphRow[1];
    const output = /\bout highp uint (\w+);/.exec(row);
    assert.ok(output, 'the row texture needs a high precision integer output');
    assert.ok(row.includes(`${output[1]} = floatBitsToUint(best)`));
});
