// The last step of the build renames and reorders the files that a map downloads (scripts/compact.mjs, #2861). It must not
// change what a file does: these tests run a file before and after the step, and compare.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {bindingsOf, checkShaders, chooseNames, compact, compactAll, deflateSize, moveMappings, orderPieces, plainNames, propertyNames, refineNames, shaderWords, shares} from '../../scripts/compact.mjs';

/** The text of `code` with the edits of `chooseNames`. */
const renamed = (code: string, options = {}) => {
    let out = '', at = 0;
    for (const [start, end, text] of chooseNames(code, {passes: 20, ...options})) { out += code.slice(at, start) + text; at = end; }
    return out + code.slice(at);
};
/** Runs `code`, which puts its result into the global `RESULT` (a local name would get a new name). */
const run = (code: string) => { new Function(code)(); return (globalThis as {RESULT?: unknown}).RESULT; };
const members = (code: string, names: string[]) => ({members: new Set(names), taken: new Set([...propertyNames(code)].filter(n => !names.includes(n)))});

test('compact: the new names of local variables keep the meaning of each name', () => {
    const code = [
        'var out=[],f=function self(n,k=n){var n2=n;for(let i=0;i<2;i++)n2+=i;return n>0?self(n-1)+k:n2}',
        'g=({a,b:{c=1,...d},...e},[x,,y]=[3,4,5])=>{let r={a,c,d,e,x};try{throw{m:1}}catch({m:z}){let w=z;r.w=w+y}return r}',
        'h=(e)=>{switch(e){case 1:{let e=5;return e}case 2:let t=7;return t+e}lbl:for(const[k,v]of Object.entries({p:1}))for(;;)break lbl;return typeof undefinedName+e}',
        'K=class A{static n=A.length+7;#q=4;q=()=>this.#q;get(e){return[e,A.n]}}',
        'z=RESULT=[f(3),g({a:1,b:{z:2},t:9}),h(1),h(2),h(3),new K().q(),new K().get(6)]',
    ].join(',') + ';', after = renamed(code);
    assert.notEqual(after, code);
    assert.deepEqual(run(after), run(code));
    assert.equal(plainNames(after), plainNames(code));
});

test('compact: the name of a class expression is not the name of the class that it extends', () => {
    // (`class t extends t` reads the inner name before it has a value. The check of the build found this in engine-transform.ts.)
    const code = 'var base=class{v(){return 1}},sub=class inner extends base{w(){return this.v()+inner.name.length*0}};RESULT=new sub().w();';
    for (let i = 0; i < 6; i++) assert.equal(run(renamed(code + ';'.repeat(i))), 1);
    const {bindings} = bindingsOf(code), of = (name: string) => bindings.find((b: {name: string}) => b.name === name)!;
    assert.ok(of('base').live.has(of('inner').group), 'the scope of the inner name must keep the meaning of the name of the parent');
});

test('compact: a file with a name that the step cannot follow stops the build', () => {
    assert.throws(() => bindingsOf('var a=1;eval("a")'), /calls eval\(\)/);
    assert.throws(() => bindingsOf('if(1){function f(){}}'), /declared inside a block of a classic script\. .*function f\(\)/);
});

test('compact: classes that extend each other do not share a member name, and other classes can', () => {
    // (The bundler names the variable and not the class. Without the link, both classes got the same names and the worker map did not draw.)
    const code = 'var P=class{_aa=1;_ab=2;p(){return this._aa+this._ab}},C=class extends P{_ac=10;_ad=20;c(){return this._ac+this._ad+this.p()}},'
        + 'O=class{_ae=5;_af=6;o(){return this._ae*this._af}};RESULT=[new C().c(),new P().p(),new O().o()];';
    const after = renamed(code, members(code, ['_aa', '_ab', '_ac', '_ad', '_ae', '_af']));
    assert.deepEqual(run(after), [33, 3, 30]);
    const fields = [...after.matchAll(/(\w+)=(1|2|10|20);/g)].map(m => m[1]);
    assert.equal(new Set(fields).size, 4, after);
    assert.doesNotMatch(after, /_a[a-f]/);
});

test('compact: a member keeps its name when its class extends a class that the file does not have, or when it is a key', () => {
    const code = 'var C=class extends Map{_aa=1;r(){return this._aa}},D=class{_ab=2;r(){let{_ab:e}=this;return e}};RESULT=[new C().r(),new D().r()];';
    const after = renamed(code, members(code, ['_aa', '_ab']));
    assert.deepEqual(run(after), [1, 2]);
    assert.match(after, /_aa=1/);
    assert.match(after, /_ab=2/);
});

test('compact: a private member that other code reads (`e._aa`) has one name in the whole file, which no property has', () => {
    const code = 'var C=class{_aa=1;_ab=3;r(){return this._ab}},D=class{_ac=2;s(e){return e._aa+this._ac}};RESULT=[new D().s(new C()),new C().r(),{t:1,n:2,e:3}.t];';
    const after = renamed(code, members(code, ['_aa', '_ab', '_ac']));
    assert.deepEqual(run(after), [3, 3, 1]);
    assert.doesNotMatch(after, /class\{[tne]=/);
});

/** The file in its new order. */
const ordered = (code: string) => moveMappings('', code, orderPieces(code)).code;

test('compact: the new order keeps what the file does when it loads', () => {
    // `early` runs while the file loads, through `via`, so both stay before `ran`. The text of `late` is like that of `early`.
    const body = (n: number) => `{let t=e.length,r=[];for(let n=0;n<t;n++)r.push(e[n]*${n}+e.at(-1));return r}`;
    const code = `function first(e)${body(9)}var log=[],early=e=>${body(1)},via=e=>early(e),ran=via([1,2]),late=e=>${body(2)};`
        + `class Q{static s=log.push('s');a=log.push('a');one(e)${body(3)}[log.push('key')+'k'](){}b=log.push('b');two(e)${body(4)}static t=log.push('t')}`
        + `var last=e=>${body(5)};function second(e)${body(6)}var q=new Q;RESULT=[ran,late([3]),first([1]),second([2]),last([4]),q.one([5]),q.two([6]),log];`;
    const after = ordered(code);
    assert.notEqual(after, code);
    assert.deepEqual(run(after), run(code));
    assert.equal(after.replace(/[;,]|var /g, '').length, code.replace(/[;,]|var /g, '').length);
    assert.ok(after.indexOf('early=') < after.indexOf('ran='), after);
});

test('compact: the methods of a class in a variable move too, and its constructor, fields and parent still run in their order', () => {
    const body = (n: number) => `{let t=e.length,r=[];for(let n=0;n<t;n++)r.push(e[n]*${n}+e.at(-1));return r}`;
    const code = `var log=[],P=class{constructor(){log.push('P')}},C=class extends P{one(e)${body(3)}a=log.push('a');other(){return[${Array.from({length: 1300}, (_, i) => Math.imul(i + 1, 0x9E3779B1) >>> 8)}]}constructor(){super();log.push('C')}get two(){return 2}b=log.push('b');three(e)${body(4)}};RESULT=[new C().one([1,2]),new C().three([1,2]),new C().two,log];`;
    const after = ordered(code);
    assert.deepEqual(run(after), run(code));
    assert.match(after, /return r\}(one|three)\(e\)/);
});

// (The minifier writes no `;` behind the last field of a class and the last statement of a function. A method that moved behind `late=e=>{...}`
// gave a file with a syntax error, and the build did not see it.)
test('compact: a method or a function that moves behind a last field or statement that ends in `}` has a `;` before it', async () => {
    const body = (n: number) => `{let t=e.length,r=[];for(let n=0;n<t;n++)r.push(e[n]*${n}+e.at(-1));return r}`;
    const far = `[${Array.from({length: 1300}, (_, i) => Math.imul(i + 1, 0x9E3779B1) >>> 8)}]`;
    for (const [open, field] of [['class Q{', 'late'], ['class Q{', 'static late'], ['var Q=class{', 'late']]) {
        const code = `${open}one(e)${body(3)}big(){return${far}}${field}=e=>${body(4)}}RESULT=[new Q().one([1,2]),(new Q().late??Q.late)([1,2])];`, after = ordered(open[0] === 'v' ? code.replace('}RESULT', '};RESULT') : code);
        assert.deepEqual(run(after), [[5, 8], [6, 10]], after.replace(far, '[]'));
        assert.match(after, /return r\};one\(e\)/);
    }
    // (A block needs no `;`, and `if(x)y={}` does. The step compares the file before and after, and it stops when a unit is new or missing.)
    const blocks = `var log=[];try{log.push(1)}catch{}if(log)log.x={};;function one(e)${body(3)}function big(){return${far}}for(let e of[2])log.push(e);function two(e)${body(4)}RESULT=[one([1,2]),two([1,2]),log.length]`;
    assert.deepEqual(run((await compact(blocks)).code), [[5, 8], [6, 10], 2]);
    // The form of the worker file: one function that the file calls.
    const code = `var W=(function(x){function one(e)${body(3)}function big(){return${far}}x.one=one;x.big=big;x.late=e=>${body(4)}})(globalThis.RESULT={});`, after = ordered(code);
    assert.deepEqual((run(after) as {one: (e: number[]) => number[]}).one([1, 2]), [5, 8]);
    assert.match(after, /return r\};function one/);
});

test('compact: a class whose parent is a parameter or a local name does not take the names of that parent', () => {
    // (`e` is also the name of another class. The parent is `P`, so the fields of both must differ.)
    for (const mix of ['mix=e=>class extends e{BODY}', 'mix=n=>{let e=n;return class extends e{BODY}}', 'mix=n=>{let e=class{};[e]=[n];return class extends e{BODY}}']) {
        const code = 'var e=class{_ae=5;_af=6;o(){return this._ae*this._af}},P=class{_aa=1;_ab=2;p(){return this._aa+this._ab}},'
            + mix.replace('BODY', '_ac=10;_ad=20;c(){return this._ac+this._ad+this.p()}') + ',C=mix(P);RESULT=[new C().c(),new e().o()];';
        for (let i = 0; i < 4; i++) assert.deepEqual(run(renamed(code + ';'.repeat(i), members(code, ['_aa', '_ab', '_ac', '_ad', '_ae', '_af']))), [33, 30], mix);
    }
});

test('compact: the globals of a classic script keep their names, and a function inside a block of a module works', () => {
    const code = 'var Global=(function(e){let value=e.a;return e.b=value+value,e})({a:2});';
    assert.match(renamed(code, {script: true}), /^var Global=\(function\(\w\)\{let (?!value)/);
    assert.doesNotMatch(renamed(code), /Global/);
    // (A one-letter global is still taken inside the functions that read it.)
    const short = 'var t=2;RESULT=(function(first){let second=first+t;return second*t})(3);';
    assert.equal(run(renamed(short, {script: true})), 10);
    const inBlock = '"use strict";var f=e=>{if(e){function inner(){return e+1}return inner()}return 0};RESULT=f(2);';
    assert.equal(run(renamed(inBlock)), 3);
});

test('compact: files on threads, a damaged file of the cache, a file without a source map, and an error with the name of the file', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'compact-')), file = (name: string, code: string) => ({name, code, map: null});
    try {
        const files = [file('a.js', 'var alpha=1;RESULT=alpha+1;'), file('b.js', 'var beta=2;RESULT=beta+1;')], first = await compactAll(files, dir);
        assert.deepEqual(first.map(r => [run(r.code), r.map]), [[2, null], [3, null]]);
        for (const f of readdirSync(dir)) writeFileSync(path.join(dir, f), '{"code":');
        assert.deepEqual(await compactAll(files, dir), first);
        // Two builds that share the folder.
        assert.deepEqual(await Promise.all([compactAll(files, dir), compactAll(files.slice(1), dir)]), [first, first.slice(1)]);
        await assert.rejects(compactAll([file('bad.js', 'eval("1")')], dir), /dist\/bad\.js: .*eval/);
    } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('compact: the source map follows each name to its new place', async () => {
    // A map with one mapping for each word: line 1 of the source, and the number of the word as its column.
    const code = 'function alpha(e){return e*2+e*3+e}\nvar data=[1,2],beta=e=>{return e*2+e*3+e-1};class R{x=1;m(e){return e*2+e*3+e-2}};RESULT=[alpha(2),beta(2),new R().m(2),data];';
    const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const vlq = (n: number) => { let v = n < 0 ? -n * 2 + 1 : n * 2, s = ''; do { let d = v & 31; v >>>= 5; if (v) d |= 32; s += digits[d]; } while (v); return s; };
    let before = 0;
    const words: string[] = [], lines = code.split('\n').map(line => {
        let column = 0;
        return [...line.matchAll(/[A-Za-z]\w*/g)].map(m => { const s = vlq(m.index - column) + 'AA' + vlq(words.length - before); column = m.index; before = words.length; words.push(m[0]); return s; }).join(',');
    });
    const {code: after, map} = await compact(code, {mappings: lines.join(';')});
    assert.deepEqual(run(after), run(code));
    // Read the new map: each mapping must point at a word, and that word is the old one or a new name for a one-letter name.
    let source = 0, found = 0;
    map!.mappings.split(';').forEach((line: string, l: number) => {
        let column = 0;
        for (const s of line ? line.split(',') : []) {
            const v: number[] = [];
            let n = 0, shift = 0;
            for (const c of s) { const d = digits.indexOf(c); n |= (d & 31) << shift; shift += 5; if (!(d & 32)) { v.push(n & 1 ? -(n >> 1) : n >> 1); n = shift = 0; } }
            column += v[0]; source += v[3]; found++;
            const word = /^[A-Za-z_$][\w$]*/.exec(after.split('\n')[l].slice(column))?.[0];
            assert.ok(word, `line ${l}, column ${column} of ${after}`);
            if (/^(function|return|class|new|m|x)$/.test(words[source])) assert.equal(word, words[source]);
        }
    });
    assert.equal(found, words.filter(w => w !== 'var').length); // (`var` is text that the step writes itself)
});

test('compact: two runs give the same file, and the size of the text goes down', async () => {
    const code = Array.from({length: 40}, (_, i) => `function f${i}(e,t,n){let r=e.map(e=>e*${i % 7}),i=t[r.length-1];return i?n(r,i):t.slice(${i % 5},r[0]).map((e,t)=>e+t)}`).join('') + 'RESULT=f1([1,2],[3,4],(e,t)=>[e,t]);';
    const a = await compact(code), b = await compact(code), size = (s: string) => deflateSize(new TextEncoder().encode(s));
    assert.equal(a.code, b.code);
    assert.deepEqual(run(a.code), run(code));
    assert.ok(size(a.code) < size(code), `${size(a.code)} and ${size(code)}`);
});

test('compact: of several starts, the file goes on with the smallest', async () => {
    const code = Array.from({length: 60}, (_, i) => `function f${i}(e,t,n){let r=e.map(e=>e*${i % 7}),i=t[r.length-${i % 3}],a=n(i,r),o=[a,${i},t];for(let s of r)o.push(s+a);return i?n(r,o):t.slice(${i % 5},r[0]).map((e,t)=>e+t)}`).join('') + 'RESULT=f1([1,2],[3,4],(e,t)=>[e,t]);';
    const one = await compact(code, null, {starts: 1}), best = await compact(code), size = (s: string) => deflateSize(new TextEncoder().encode(s));
    assert.deepEqual(run(best.code), run(code));
    assert.ok(size(best.code) < size(one.code), `${size(best.code)} and ${size(one.code)}`);
});

test('compact: the second search makes the file smaller, and its parts have whole functions', () => {
    // (Each function has a text of its own, and every third one has another name for its first parameter.)
    const code = Array.from({length: 420}, (_, i) => { const e = i % 3 ? 'e' : 'q', own = Array.from({length: 40}, (_, k) => (i * 7919 + k * 104729) % 99991).join(''); return `function f${i}(${e},t,n){let r=${e}.length+${i},i=t[${e}.length];return i?n(${e},i,${e}[0]):${e}.concat(r,"${own}",${e}[1])}`; }).join('') + 'RESULT=f1([1,2],[3,4],(e,t)=>[e,t]);';
    const parts = shares(code), size = (s: string) => deflateSize(new TextEncoder().encode(s));
    assert.equal(parts.length, 2);
    assert.match(code.slice(parts[1].from), /^function f\d+\(/);
    const edits = parts.flatMap(p => refineNames(code, p)), after = edits.reduceRight((text, [a, b, name]) => text.slice(0, a) + name + text.slice(b), code);
    assert.ok(edits.length);
    assert.equal(plainNames(after), plainNames(code));
    assert.deepEqual(run(after), run(code));
    assert.ok(size(after) < size(code), `${size(after)} and ${size(code)}`);
});

// Two programs, a text that both include, one that is a block inside a function, and the JavaScript that sets the uniforms.
const shaders = 'const base=`uniform mat4 u7;\n#ifdef GLOBE\nGLOBE_GLSL\n#else\nvec4 clip(vec2 t){return u7*vec4(t,0.,1.);}\n#define up(t,h) (u7*vec4(t,h,1.))\n#endif\n`,'
    + 'cut=`{vec2 p=gl_FragCoord.xy;if(p.x<u8.x)discard;}`,'
    + 'all={one:[`${base}L(0)vec2 a1;out vec2 v1;void main(){v1=a1;gl_Position=up(a1,2.);}`,`uniform vec4 u8,u9;in vec2 v1;out vec4 o;float f(float x,float y){float a=x*y,b=a+x;return b;}void main(){${cut}vec2 p=v1*2.;o=u9*f(p.x,p.y);}`],'
    + 'two:[`${base}L(0)vec2 a1;L(1)vec4 a2;out vec4 v2;void main(){v2=a2;gl_Position=clip(a1);}`,`in vec4 v2;uniform float u3;out vec4 o;void main(){o=v2*u3;}`]},'
    + 'draw=(h,g)=>{g(h.u7,1);g(h.u8,2);g(h.u9,3);return h.u3?all.two:all.one},text=all.one[0].replace("a1,2.","a1,3.");RESULT=text.length;';
const none = {all: new Set<string>(), props: new Set<string>()};
const withNames = (code: string, options: object) => { let at = 0, out = ''; for (const [a, b, name] of chooseNames(code, options)) { out += code.slice(at, a) + name; at = b; } return out + code.slice(at); };

test('compact: names in shaders get new names in the text and in the JavaScript, and names of other files and of strings stay', () => {
    const after = withNames(shaders, {foreign: none});
    checkShaders(shaders, after);
    const uniform = (part: RegExp) => part.exec(after)![1], [u7, u8, u9, u3] = [/uniform mat4 (\w+)/, /uniform vec4 (\w+),/, /uniform vec4 \w+,(\w+)/, /uniform float (\w+)/].map(uniform);
    assert.equal(new Set([u7, u8, u9, u3]).size, 4, 'each uniform of the file has a name of its own');
    for (const u of [u7, u8, u9, u3]) assert.match(after, new RegExp(`\\w\\.${u}\\b`), `the JavaScript reads ${u}`);
    assert.ok(!/\bu[3789]\b|\bclip\b|\bup\b/.test(after), after);
    assert.equal(after.match(/void main\(\)/g)?.length, 4);
    assert.match(after, /vec2 a1;/, 'a name in a string of the JavaScript stays');
    assert.match(after, /GLOBE_GLSL|#ifdef GLOBE/);
    // The other file has a program with the shared text: what it reads of it stays, and so does a uniform that its JavaScript sets.
    const part = 'const s=[`${base}out vec2 z;void main(){gl_Position=clip(z);}`,`in vec2 z;void main(){}`];s.set(h.u9)', kept = withNames(shaders, {foreign: shaderWords(part)});
    checkShaders(shaders, kept);
    assert.match(kept, /vec4 clip\(vec2/);
    assert.match(kept, /uniform vec4 \w+,u9;/);
    assert.ok(!/\bu[378]\b/.test(kept), kept);
});

// The heatmap is in a file of its own, and its shader calls `ground` of the worker file, which had the name `X`. A name of one
// letter in a function was taken for a variable of that function, so `X` got a new name and the heatmap did not compile.
test('compact: a function with a name of one letter stays when the shader of another file calls it', () => {
    const code = 'var b=`uniform float u1;float X(vec2 v){return v.x*u1;}`;use(b,h.u1)', part = 'const s=[`${n.b}void main(){gl_Position=vec4(X(vec2(1.)));}`,`void main(){}`]', foreign = shaderWords(part);
    const kept = withNames(code, {foreign});
    assert.match(kept, /float X\(vec2/);
    checkShaders(code, kept, foreign);
    assert.throws(() => checkShaders(code, code.replace('float X(', 'float t('), foreign), /another file/);
    assert.throws(() => checkShaders(code, code.replaceAll('u1', 'X').replace('float X(', 'float u1('), foreign), /changes? what it does/);
});

test('compact: the build stops when a new name in a shader has another meaning', () => {
    const change = (from: string, to: string) => { assert.ok(shaders.includes(from)); return () => checkShaders(shaders, shaders.replace(from, to)); };
    assert.throws(change('float a=x*y,b=a+x;return b;', 'float a=x*y,a=a+x;return a;'), /changes? what it does/);
    assert.throws(() => checkShaders('var s=[`uniform float u8,u9;void main(){gl_Position=vec4(max(1.,u8));}`,`void main(){}`]', 'var s=[`uniform float u8,u9;void main(){gl_Position=vec4(max(1.,u9));}`,`void main(){}`]'), /changes? what it does/, 'an argument is no declaration');
    assert.throws(change('in vec4 v2;', 'in vec4 v3;'), /changes? what it does/, 'an input without its output');
    assert.throws(change('float f(float x,float y){float a=x*y', 'float f(float x,float y){float a=x*x'), /changes? what it does/);
    assert.throws(change('vec2 p=v1*2.;o=u9*f(p.x,p.y)', 'vec2 u8=v1*2.;o=u9*f(u8.x,u8.y)'), /changes? what it does/, 'a variable with the name of a uniform that the included block reads');
    assert.throws(change('void main(){v2=a2;', 'void main(){v2=a1;'), /changes? what it does/);
    assert.throws(() => withNames('var s=[`uniform float a;void main(){`,`void main(){}`]', {foreign: none}), /without its end/);
    // (Forms that it cannot follow: a program that is no array of two texts, a text that is chosen when the page runs, a struct.)
    assert.throws(() => withNames('link(`out vec2 v1;void main(){v1=vec2(1.);}`,`in vec2 v1;void main(){}`)', {foreign: none}), /array of two/);
    assert.throws(() => withNames('var b=`float f(float x){return x;}`,s=[`${e?b:""}void main(){}`,`void main(){}`]', {foreign: none}), /no shader text/);
    assert.throws(() => withNames('var t=2,b=`float f(float x){return x;}`;function g(t){return [`${t}void main(){}`,`void main(){}`]}', {foreign: none}), /no shader text/);
    // (An imported name is a number: build.mjs checks that no shader comes from another file.)
    assert.match(withNames('import{M as M}from"./map.js";var s=[`uniform float abc;void main(){float d=${16/M}*abc;}`,`void main(){}`]', {foreign: none}), /\$\{16\/\w\}/);
    assert.throws(() => withNames('var s=[`struct K{vec2 pos;};void main(){}`,`void main(){}`]', {foreign: none}), /struct/);
    assert.throws(() => withNames('var s=[`uniform float a;\\nvoid main(){}`,`void main(){}`]', {foreign: none}), /escape/);
    assert.throws(() => withNames('var s=[`#version 300 es\nuniform float a;void main(){}`,`void main(){}`]', {foreign: none}), /#version/);
});
