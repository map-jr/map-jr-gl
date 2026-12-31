// The build renames each `.name` of an internal name (scripts/private-names.mjs), so it must stop when an export of a
// module has that name: a call `module.name()` would be renamed to a function that does not exist (#475).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {promisify} from 'node:util';
import {privateNames, shortenShaderLocals} from '../../scripts/private-names.mjs';

const fixtures = path.join(import.meta.dirname, 'fixtures/private-names-export');

test('private-names: an internal name that is also an export stops the build and names both', () => {
    assert.throws(() => privateNames(fixtures, ['setLocationAt']), /internal member "setLocationAt" has the name of the export "setLocationAt" of src\/b\.ts/);
});

test('private-names: an internal name that src/ also reads from the WebGL context stops the build (#1948)', () => {
    // (The name `depthRange` of the transform would be renamed in `gl.depthRange(0, 1)` of the custom layers too.)
    assert.throws(() => privateNames(fixtures, ['depthRange']), /internal member "depthRange" is also read from the WebGL context/);
});

test('private-names: the names of src/ pass the check', () => {
    assert.ok(privateNames().size > 0);
});

test('private-names: a protected method that another file overrides gets the same name in each file (#2049)', async () => {
    // (The engine has a private member with the same name. Each file is renamed on its own, by one table of names.)
    const {shortenPrivateNames} = await import('../../scripts/private-names.mjs');
    const dir = path.join(import.meta.dirname, 'fixtures/private-names-protected'), [plugin] = shortenPrivateNames(dir, []);
    const built = Object.fromEntries(['map.ts', 'compat-map.ts', 'engine.ts'].map(f => [f, plugin.transform(readFileSync(path.join(dir, f), 'utf8'), path.join(dir, f)).code]));
    const base = /protected (\w+)\(id: string\) \{ return id; \}/.exec(built['map.ts'])?.[1];
    assert.ok(base, built['map.ts']);
    assert.match(built['map.ts'], new RegExp(`this\\.${base}\\(id\\)`));
    assert.match(built['compat-map.ts'], new RegExp(`protected override ${base}\\(id: string\\)`));
});

/** The files of `code` (name: text) as the build renames them, and the short names. */
async function renamed(code: Record<string, string>) {
    const {shortenPrivateNames} = await import('../../scripts/private-names.mjs');
    const dir = mkdtempSync(path.join(tmpdir(), 'private-names-'));
    try {
        for (const f in code) writeFileSync(path.join(dir, f), code[f]);
        const [plugin] = shortenPrivateNames(dir, []), short: Map<string, string> = privateNames(dir, []);
        return {short, out: Object.fromEntries(Object.keys(code).map(f => [f, plugin.transform(code[f], path.join(dir, f)).code as string]))};
    } finally { rmSync(dir, {recursive: true}); }
}

test('private-names: a private member gets a short name although a message, a type and another object have the name (#2861)', async () => {
    const {short, out} = await renamed({
        'engine.ts': `interface Message {layers: string[]}
export class Engine {
    private layers = 1;
    private quiet = 2;
    set(m: Message) { const {quiet} = this; return this.layers + m.layers.length + quiet; }
}`,
        // (A function of a part that runs with the engine as \`this\`.)
        'part.ts': 'export function count(this: any, m: {layers: string[]}) { return this.layers + m.layers.length; }',
    });
    const layers = short.get('layers'), quiet = short.get('quiet');
    assert.ok(layers && quiet && layers !== quiet, out['engine.ts']);
    assert.ok(out['engine.ts'].includes('interface Message {layers: string[]}') && out['engine.ts'].includes(`private ${layers} = 1`) && out['engine.ts'].includes(`{${quiet}: quiet} = this; return this.${layers} + m.layers.length + quiet`), out['engine.ts']);
    assert.ok(out['part.ts'].includes(`this.${layers} + m.layers.length`), out['part.ts']);
});

test('private-names: a private member keeps its name when code can read it in another way than `this.name` (#2861)', async () => {
    const members = ['cast', 'variable', 'param', 'proto', 'taken', 'inside', 'bracket', 'looped', 'defined', 'typed', 'title', 'open', 'free'];
    const {short} = await renamed({
        'a.ts': `export class A { ${members.map(m => `private ${m} = 1;`).join(' ')} private static fixed = 1; constructor(private given: number) {} }`,
        'b.ts': `import {A} from './a.ts';
export function read(a: A, p: any) {
    const v = a as any, {taken} = v;
    return [(a as any).cast, v.variable, p!.param, Object.getPrototypeOf(a).proto, taken, 'inside' in a, a['bracket'], (a as unknown as {typed: number}).typed, Object.defineProperty(a, 'defined', {})];
}
export class Item extends HTMLElement { name() { return this.title; } }
export class Door { open = true; all() { for (const k of ['looped']) this[k as 'open'] = false; } }`,
    });
    assert.deepEqual([...short.keys()], ['free']);
});

// (The five forms of #5966: the syntax does not show that the value is an object of the class, so the type checker does.)
const forms: [string, string, string][] = [
    ['a property of a value of the type any', 'export function f(h: {map: any}) { return h.map.kept; }', 'h.map.kept'],
    ['a property of what a function that returns any gives', 'declare function f(m: M): any;\nexport function g(m: M) { return f(m).kept; }', 'f(m).kept'],
    ['a property of an item of an any[]', 'export function f(list: any[]) { return list.map(m => m.kept); }', 'm.kept'],
    ['a property of a cast to a named type', 'interface Named {kept: number}\nexport function f(m: M) { return (m as unknown as Named).kept; }', '.kept'],
    ['a property of a cast of `this` to a named type', 'interface Named {kept: number}\nexport class N extends M { read() { return (this as unknown as Named).kept; } }', '.kept'],
    ['a property of a cast of any to a named type', 'interface Named {kept: number}\nexport function f(h: {map: any}) { return (h.map as Named).kept; }', '.kept'],
    ['a property that Object.assign() writes', 'export class N extends M { reset() { Object.assign(this, {kept: 1}); } }', '{kept: 1}'],
    ['a name that a destructuring takes from any', 'declare function f(): any;\nexport function g() { const {kept} = f(); let other; ({kept: other} = f()); return [kept, other]; }', '{kept}'],
    ['a parameter that a destructuring takes from any', 'export function f(list: any[]) { return list.map(({kept}) => kept); }', '({kept})'],
];
for (const [what, code, read] of forms) test(`private-names: a private member keeps its name for ${what} (#5966)`, async () => {
    const {short, out} = await renamed({
        'm.ts': 'export class M { private kept = 1; private gone = 2; sum() { return this.kept + this.gone; } }',
        'read.ts': `import {M} from './m.ts';\n${code}`,
    });
    assert.deepEqual([...short.keys()], ['gone']);
    assert.ok(out['read.ts'].includes(read) && out['m.ts'].includes('private kept = 1'), out['read.ts']);
});

test('private-names: a private member gets a short name beside typed reads, casts and Object.assign() of another object (#5966)', async () => {
    const {short} = await renamed({
        'm.ts': 'export class M { private gone = 1; sum() { return this.gone; } copy() { return Object.assign(new M(), this as M); } }',
        'read.ts': `import {M} from './m.ts';
interface Message {gone: number}
export function f(m: Message, list: Message[], data: {gone: number}, el: {style: object}, x: any) {
    const {gone} = m;
    return [gone, m.gone, list.map(v => v.gone), (data as Message).gone, x.other, Object.assign(el.style, {gone: 1}), Object.assign(new M(), x as M), m as Message, [m] as const];
}`,
    });
    assert.deepEqual([...short.keys()], ['gone']);
});

test('private-names: two names get the same short name only when no class has both (#2861)', async () => {
    const {short} = await renamed({
        'base.ts': 'export class Base { protected first = 1; }',
        'map.ts': `import {Base as Core} from './base.ts';\nexport class Child extends Core { private second = this.first; }`,
        'other.ts': 'export class Other { private third = 1; }',
    });
    assert.notEqual(short.get('first'), short.get('second'));
    assert.equal(short.get('third'), short.get('first'));
});

// (A member that a class reads from another object of its own type, `other.name`, would keep the long name there: TypeScript finds it.)
test('private-names: src/ has no type error after the build has renamed its members (#2861)', async () => {
    const root = path.resolve(import.meta.dirname, '../..'), dir = path.join(root, '.cache/private-names-types'), {shortenPrivateNames} = await import('../../scripts/private-names.mjs'), {srcFiles} = await import('../../scripts/src-files.mjs');
    rmSync(dir, {recursive: true, force: true});
    mkdirSync(dir, {recursive: true});
    try {
        cpSync(path.join(root, 'src'), path.join(dir, 'src'), {recursive: true});
        const [plugin] = shortenPrivateNames(), short: Map<string, string> = privateNames();
        for (const f of srcFiles(path.join(root, 'src')) as string[]) {
            const file = path.join(root, 'src', f), after = plugin.transform(readFileSync(file, 'utf8'), file);
            if (after) writeFileSync(path.join(dir, 'src', f), after.code.replace(/(?<=\b(?:Transform|CoreMap)\[')\w+(?='\])/g, (n: string) => short.get(n) ?? n)); // (A type of a member, such as `Transform['termsNow']`, is not in the built files.)
        }
        writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({extends: '../../tsconfig.json', include: ['src']}));
        const tsc = createRequire(import.meta.url).resolve('typescript/package.json').replace(/package\.json$/, 'bin/tsc');
        const errors = await promisify(execFile)(process.execPath, [tsc, '-p', dir]).then(() => '', e => e.stdout || e.message);
        assert.equal(errors, '', 'A private member that a class reads as `other.name` keeps its name there. Read it as `this.name`, in a method or a function that runs with the object as `this`.');
    } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('private-names: the later names of a declaration of several variables in a shader get short names, and a name that is called does not (#2342)', () => {
    const code = 'const fs = `uniform float u_k; float edge(float x) { return x; }\nvoid main() { float far = 1.0, side = sign(far), near = edge(side) * ${N}.0, inner[2], edge2 = max(side, near); vec2 q = vec2(side, near), mix = q; float k = mix(q.x, q.y, u_k); }`;';
    const out: string = shortenShaderLocals(code);
    for (const name of ['far', 'side', 'near', 'inner', 'edge2', 'edge']) assert.doesNotMatch(out, new RegExp(`\\b${name}\\b`), out);
    // (`mix` is a function of GLSL: a name that the shaders call keeps its name.)
    assert.match(out, /, mix = q; float \w+ = mix\(/, out);
    assert.match(out, /uniform float u_k;/);
    assert.match(out, /\$\{N\}\.0/);
});
