// The last step of the build renames and reorders the files that a map downloads (scripts/compact.mjs, #2861). It must not
// change what a file does: these tests run a file before and after the step, and compare.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bindingsOf, chooseNames, compact, deflateSize, moveMappings, orderPieces, plainNames, propertyNames} from '../../scripts/compact.mjs';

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
    assert.throws(() => bindingsOf('if(1){function f(){}}'), /"f" is declared inside a block/);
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
    const code = `var log=[],P=class{constructor(){log.push('P')}},C=class extends P{one(e)${body(3)}a=log.push('a');other(){return[${Array.from({length: 900}, (_, i) => Math.imul(i + 1, 0x9E3779B1) >>> 8)}]}constructor(){super();log.push('C')}get two(){return 2}b=log.push('b');three(e)${body(4)}};RESULT=[new C().one([1,2]),new C().three([1,2]),new C().two,log];`;
    const after = ordered(code);
    assert.deepEqual(run(after), run(code));
    assert.match(after, /return r\}(one|three)\(e\)/);
});

test('compact: the source map follows each name to its new place', () => {
    // A map with one mapping for each word: line 1 of the source, and the number of the word as its column.
    const code = 'function alpha(e){return e*2+e*3+e}\nvar data=[1,2],beta=e=>{return e*2+e*3+e-1};class R{x=1;m(e){return e*2+e*3+e-2}};RESULT=[alpha(2),beta(2),new R().m(2),data];';
    const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const vlq = (n: number) => { let v = n < 0 ? -n * 2 + 1 : n * 2, s = ''; do { let d = v & 31; v >>>= 5; if (v) d |= 32; s += digits[d]; } while (v); return s; };
    let before = 0;
    const words: string[] = [], lines = code.split('\n').map(line => {
        let column = 0;
        return [...line.matchAll(/[A-Za-z]\w*/g)].map(m => { const s = vlq(m.index - column) + 'AA' + vlq(words.length - before); column = m.index; before = words.length; words.push(m[0]); return s; }).join(',');
    });
    const {code: after, map} = compact(code, {mappings: lines.join(';')});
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

test('compact: two runs give the same file, and the size of the text goes down', () => {
    const code = Array.from({length: 40}, (_, i) => `function f${i}(e,t,n){let r=e.map(e=>e*${i % 7}),i=t[r.length-1];return i?n(r,i):t.slice(${i % 5},r[0]).map((e,t)=>e+t)}`).join('') + 'RESULT=f1([1,2],[3,4],(e,t)=>[e,t]);';
    const a = compact(code), b = compact(code), size = (s: string) => deflateSize(new TextEncoder().encode(s));
    assert.equal(a.code, b.code);
    assert.deepEqual(run(a.code), run(code));
    assert.ok(size(a.code) < size(code), `${size(a.code)} and ${size(code)}`);
});
