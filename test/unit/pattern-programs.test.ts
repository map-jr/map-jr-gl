// The table of the images of a pattern (`PAT_VS` in src/engine/gl.ts, #2044) is only in the programs that draw a pattern
// that depends on the feature. Software GL (SwiftShader) compiles a program at its first draw, and the table in the
// program of every building made the first frame of a map with buildings later: the time to idle of Liberty in software
// GL grew by about 8% (#4916). A fill or a background whose pattern does not depend on the feature reads its one image from uniforms, with one texture.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SHADERS} from '../../src/engine/gl.ts';
import {registerShaders} from '../../src/engine/buildings.ts';
import {MAX_IMAGES} from '../../src/tiles/tile.ts';

registerShaders();
/** The text of a shader after `#ifdef`, `#ifndef`, `#else` and `#endif`, with the names that its own `#define` lines define. */
const preprocess = (src: string) => {
    const defined = new Set<string>(), keep: boolean[] = [], out: string[] = [];
    for (const line of src.split('\n')) {
        const d = /^\s*#\s*(ifdef|ifndef|else|endif|define)\b\s*(\w*)/.exec(line);
        const on = keep.every(Boolean);
        if (!d) { if (on) out.push(line); continue; }
        if (d[1] === 'ifdef') keep.push(defined.has(d[2])); else if (d[1] === 'ifndef') keep.push(!defined.has(d[2]));
        else if (d[1] === 'else') keep.push(!keep.pop()); else if (d[1] === 'endif') keep.pop(); else if (on) defined.add(d[2]);
    }
    return out.join('\n');
};
const table = (name: keyof typeof SHADERS) => /u_pr\[(\d+)\]/.exec(preprocess(SHADERS[name]![0]))?.[1];

test('the programs of a pattern that depends on the feature have the table of the images', () => {
    assert.equal(table('pattern'), String(MAX_IMAGES));
    assert.equal(table('linePattern'), String(MAX_IMAGES));
    assert.equal(table('extrusionPattern'), String(MAX_IMAGES));
});

test('a plain line or building has no table, and a fill with one image reads it from uniforms', () => {
    assert.equal(table('line'), undefined);
    assert.equal(table('extrusion'), undefined);
    assert.doesNotMatch(preprocess(SHADERS.extrusion![1]), /u_img|v_rect/);
    // (patternOne: no place for each vertex, no varyings of the image, one texture.)
    const [vs, fs] = SHADERS.patternOne!.map(preprocess);
    assert.doesNotMatch(vs, /a_pi|u_pr|flat out/);
    assert.match(fs, /uniform vec4 u_pr\[1\]/);
    assert.doesNotMatch(fs, /u_img2|flat in/);
    assert.match(preprocess(SHADERS.pattern[1]), /u_img2/);
});
