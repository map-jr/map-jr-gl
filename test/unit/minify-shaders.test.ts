// The plugin minify-shaders of build.mjs: comments and whitespace go from the GLSL templates of src/engine/gl.ts, and nothing else changes (#902).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
// @ts-expect-error a script without type declarations
import {minifyShaders} from '../../scripts/minify-shaders.mjs';

const apply = (code: string) => {
    let out = code;
    for (const [start, end, text] of [...minifyShaders(code)].reverse()) out = out.slice(0, start) + text + out.slice(end);
    return out;
};

test('an escaped backtick in a comment of a shader does not end the template, and the next template stays whole (#902)', () => {
    const code = 'const vs = `uniform float u_a; // the \\` of a comment\nvoid main() {\n    gl_Position = vec4(u_a);\n}`;\nconst label = `a // b`;\n';
    assert.equal(apply(code), 'const vs = `uniform float u_a;void main(){gl_Position=vec4(u_a);}`;\nconst label = `a // b`;\n');
});

test('a preprocessor line keeps a line of its own, and a template without GLSL is not changed', () => {
    const code = 'const s = `#ifdef GLOBE\nuniform float u_r;\n#endif\nvoid main() {}`; const t = `x  // y`;';
    assert.equal(apply(code), 'const s = `#ifdef GLOBE\nuniform float u_r;\n#endif\nvoid main(){}`; const t = `x  // y`;');
});

test('spaces go from around + and - unless the other side is + or - too, and numbers lose the zeros they do not need (#1948)', () => {
    const code = 'const s = `uniform float u_a; void main() { float b = u_a * 2.0 - 1.0 + 0.5; float c = b - -u_a + 10.0 - 1.05; float d = 1.0e3 + v0.0 - ${N}.0; }`;';
    assert.equal(apply(code), 'const s = `uniform float u_a;void main(){float b=u_a*2.-1.+.5;float c=b- -u_a+10.-1.05;float d=1.0e3+v0.0-${N}.0;}`;');
});

test('declarations of uniforms, inputs and outputs of the same type that follow each other become one (#2075)', () => {
    const code = 'const s = `uniform vec4 u_a; uniform float u_b; uniform vec4 u_c[4]; in vec2 v_x; flat in vec4 v_y; in vec2 v_z; layout(location=0) in vec2 a_p; layout(location=1) in vec2 a_q; uniform highp sampler2D u_d; uniform highp sampler2D u_e; uniform vec2 u_n[${N}]; uniform vec2 u_m; out vec4 o; void main() { float a; float b; }`;';
    assert.equal(apply(code), 'const s = `uniform vec4 u_a,u_c[4];uniform float u_b;in vec2 v_x,v_z;flat in vec4 v_y;L(0)vec2 a_p;L(1)vec2 a_q;uniform highp sampler2D u_d,u_e;uniform vec2 u_n[${N}];uniform vec2 u_m;out vec4 o;void main(){float a;float b;}`;');
});

test('a run of declarations at the start of a template, after a line break, is merged too (#2215)', () => {
    const code = 'const fs = `\nuniform sampler2D u_a; uniform vec4 u_b; uniform sampler2D u_c; in vec2 v_x; out vec4 o; void main() {}`;';
    assert.equal(apply(code), 'const fs = `uniform sampler2D u_a,u_c;uniform vec4 u_b;in vec2 v_x;out vec4 o;void main(){}`;');
});

test('a block comment goes from a shader, and a block comment in a line comment goes with that line (#2342)', () => {
    const code = 'const vs = `uniform float u_a; /* the halves of\na unit */ void main() { // a /* b\n    gl_Position = vec4(u_a); }`;';
    assert.equal(apply(code), 'const vs = `uniform float u_a;void main(){gl_Position=vec4(u_a);}`;');
});

test('an input with a location is written with the macro L of HEAD in src/engine/gl.ts, which gives back the same text (#2342)', () => {
    const code = 'const vs = `layout(location=0) in vec2 a_pos; layout(location=12) in float a_w; void main() { gl_Position = vec4(a_pos, a_w, 1.0); }`;';
    assert.equal(apply(code), 'const vs = `L(0)vec2 a_pos;L(12)float a_w;void main(){gl_Position=vec4(a_pos,a_w,1.);}`;');
    const head = /const HEAD = '([^']*)'/.exec(readFileSync(new URL('../../src/engine/gl.ts', import.meta.url), 'utf8'))?.[1] ?? '';
    assert.match(head, /\\n#define L\(n\) layout\(location=n\) in\\n/);
});

test('a piece of a shader without a declaration, which ends with discard, is minified too (#2861)', () => {
    const code = 'const clip = `{ vec3 g = u_s * vec3(gl_FragCoord.xy, 1.0); if (g.x < 0.0) { ${A} } else if (g.y >= 1.0) discard; }`; const t = `a  b`;';
    assert.equal(apply(code), 'const clip = `{vec3 g=u_s*vec3(gl_FragCoord.xy,1.);if(g.x<0.){${A}}else if(g.y>=1.)discard;}`; const t = `a  b`;');
});

// (The parser of the build, as scripts/private-names.mjs takes it. On Windows a module can be imported by a file URL only.)
const {parseAst} = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/parseAst')).href);

test('each template of GLSL that the build finds in the files of the shaders is a template of TypeScript, so that a backtick in a comment does not move them (#2044)', () => {
    // (A comment of JavaScript with an escaped backtick paired the backticks of the build wrongly: the program "sphere"
    // kept the long name toClip3D and did not compile on the globe.)
    // (The files that the plugin minify-shaders of build.mjs edits.)
    for (const file of ['engine/gl.ts', 'engine/terrain.ts', 'geo/globe.ts', 'geo/space.ts', 'engine/sky.ts', 'engine/buildings.ts', 'engine/layers-more.ts', 'engine/debug-draw.ts']) {
        const code = readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8'), spans = new Set<string>();
        const walk = (n: any) => {
            if (n?.type === 'TemplateLiteral') spans.add(`${n.start}-${n.end}`);
            if (n && typeof n === 'object') for (const k in n) if (k !== 'parent') walk(n[k]);
        };
        walk(parseAst(code, {lang: 'ts'}, file));
        for (const [start, end] of minifyShaders(code)) assert.ok(spans.has(`${start}-${end}`), `src/${file}:${code.slice(0, start).split('\n').length}: the build takes ${JSON.stringify(code.slice(start, start + 60))} for a template of GLSL`);
    }
});

test('each file of the engine that sets a uniform is in SHADER_FILES, so that its names are those of the built shaders (#5190)', () => {
    // (A part that was not in the list asked its program for names that the build had changed in gl.ts: the globe had no fog.)
    const list = /SHADER_FILES = \[(.*)\]/.exec(readFileSync(new URL('../../scripts/private-names.mjs', import.meta.url), 'utf8'))![1];
    for (const dir of ['engine', 'geo']) for (const f of readdirSync(new URL(`../../src/${dir}`, import.meta.url)).filter(f => f.endsWith('.ts'))) {
        if (/\bu\.u_\w|\buniform \w+ u_/.test(readFileSync(new URL(`../../src/${dir}/${f}`, import.meta.url), 'utf8'))) assert.ok(list.includes(`'${f}'`), `src/${dir}/${f} is not in SHADER_FILES of scripts/private-names.mjs`);
    }
});

test('a line that starts with an interpolated piece keeps a line of its own, and #define N (x) keeps its space (#4920)', () => {
    const code = 'const s = `uniform float u_a;\n${PIECE}\n#define N (u_a * 2.0)\n#define M(x) (x + 1.0)\nvoid main() { float b = N; }`;';
    assert.equal(apply(code), 'const s = `uniform float u_a;\n${PIECE}\n#define N (u_a*2.)\n#define M(x)(x+1.)\nvoid main(){float b=N;}`;');
});
