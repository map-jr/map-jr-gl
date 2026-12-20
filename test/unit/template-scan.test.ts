// The template scanner of the build scripts (#4938): it finds the same templates as a JavaScript parser.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {parseAst} from 'vite';
// @ts-expect-error a script without type declarations
import {templates} from '../../scripts/template-scan.mjs';
// @ts-expect-error a script without type declarations
import {minifyShaders} from '../../scripts/minify-shaders.mjs';
// @ts-expect-error a script without type declarations
import {shortenShaderLocals} from '../../scripts/private-names.mjs';

const texts = (code: string): string[] => templates(code).map((t: {text: string}) => t.text);

test('a backtick in a comment, a string or a regular expression does not open a template', () => {
    assert.deepEqual(texts('// a ` b\nconst a = `x`; /* ` */ const b = \'`\' + "`" + /[`]/.test(s) + `y`;'), ['x', 'y']);
    assert.deepEqual(texts('const a = `x \\` y`; // `'), ['x \\` y']);
});

test('a template in a ${...} part belongs to the outer template, and braces in the part do not end it', () => {
    assert.deepEqual(texts('const a = `p ${f(`q ${r} s`, {k: 1})} t`; const b = `u`;'), ['p ${f(`q ${r} s`, {k: 1})} t', 'u']);
});

test('the shader edits keep the shader after a comment with a backtick and after a nested template', () => {
    const code = 'const w = `a ${`b`} c`;\n// the \\` of a comment\nconst vs = `uniform float u_a;\nvoid main() { float scale = 1.0; gl_Position = vec4(u_a * scale); }`;\n';
    const [[start, end, text]] = minifyShaders(code);
    assert.equal(code.slice(start, end).startsWith('`uniform'), true);
    assert.equal(text, '`uniform float u_a;void main(){float scale=1.;gl_Position=vec4(u_a*scale);}`');
    const out = shortenShaderLocals(code);
    assert.equal(out.startsWith('const w = `a ${`b`} c`;\n// the \\` of a comment\n'), true);
    assert.equal(/float scale = /.test(out), false);
});

test('in every file of src/ and test/ the scanner finds the templates that the parser finds', () => {
    const walk = (d: string): string[] => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
    const outer = (node: any, found: string[], inside = false): void => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) { for (const x of node) outer(x, found, inside); return; }
        if ((node.type === 'TemplateLiteral' || node.type === 'TSTemplateLiteralType') && !inside) { found.push(node.start + ':' + node.end); inside = true; }
        for (const k in node) outer(node[k], found, inside);
    };
    let count = 0;
    for (const dir of ['src', 'test']) for (const file of walk(new URL('../../' + dir, import.meta.url).pathname).filter(f => f.endsWith('.ts'))) {
        const code = readFileSync(file, 'utf8'), want: string[] = [];
        outer(parseAst(code, {lang: 'ts'}), want);
        assert.deepEqual(templates(code).map((t: {start: number, end: number}) => t.start + ':' + t.end), want, file);
        count += want.length;
    }
    assert.ok(count > 500);
});

test('the parts of a template split at its own ${...} parts, also when a part has a } inside', () => {
    const [t] = templates('const a = `x ${f({k: 1})} y ${`n ${z}`} z`;');
    assert.deepEqual(t.parts, ['x ', '${f({k: 1})}', ' y ', '${`n ${z}`}', ' z']);
});

test('shortenShaderLocals does not split a ${...} part of a shader at its first }', () => {
    const code = 'const vs = `uniform float u_a;\nvoid main() { float scale = 1.0; ${pick({a: 1}, scale)} float other = scale; gl_Position = vec4(u_a * other); }`;\n';
    const out: string = shortenShaderLocals(code);
    assert.ok(out.includes('${pick({a: 1}, scale)}'));
    assert.equal(/float scale = |float other = /.test(out), false);
});
