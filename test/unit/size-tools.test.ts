// The tools that say where the bytes of a built file are (scripts/size-by-function.mjs), what a map never runs
// (scripts/unused-code.mjs) and what code repeats (scripts/repeated-code.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
// @ts-expect-error a script of the build, without types
import {decodeLine, unitsOf, piecesOf, codeByKey, without} from '../../scripts/size-by-function.mjs';
// @ts-expect-error a script of the build, without types
import {ranOf, unusedOf} from '../../scripts/unused-code.mjs';
// @ts-expect-error a script of the build, without types
import {repeats} from '../../scripts/repeated-code.mjs';

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** One number of a source map (VLQ, base 64). */
const vlq = (n: number) => {
    let v = n < 0 ? (-n << 1) | 1 : n << 1, out = '';
    do { const digit = v & 31; v >>>= 5; out += BASE64[v ? digit | 32 : digit]; } while (v);
    return out;
};
/** A source map of one line of built code: `marks` are `[column, line of the source, column of the source]`. */
const mapOf = (source: string, marks: [number, number, number][]) => {
    let column = 0, line = 0, sourceColumn = 0;
    const mappings = marks.map(([c, l, sc]) => { const s = vlq(c - column) + vlq(0) + vlq(l - line) + vlq(sc - sourceColumn); column = c; line = l; sourceColumn = sc; return s; }).join(',');
    return {version: 3, sources: ['../src/geo/x.ts'], sourcesContent: [source], mappings};
};

const source = 'export function far(a: number) { return a * 2; }\nexport class Camera {\n    zoom = 0;\n    cover() { return [this.zoom]; }\n}\nconst top = 1;\n';
// The built line: the function, the method, and a tail that the bundler wrote.
const code = 'function f(a){return a*2}class C{c(){return[this.z]}}/*tail*/';
const map = mapOf(source, [[0, 0, 7], [25, 1, 7], [33, 3, 4], [52, 1, 20]]);

test('size-by-function: a line of mappings is decoded, with negative numbers', () => {
    assert.deepEqual(decodeLine('AAAA,CAAC'), [[0, 0, 0, 0], [1, 0, 0, 1]]);
    assert.deepEqual(decodeLine(vlq(-17) + vlq(1000)), [[-17, 1000]]);
    assert.deepEqual(decodeLine(''), []);
});

test('size-by-function: the units of a source file are its functions, the members of its classes and its constants', () => {
    const names = unitsOf(source, 'x.ts').map((u: [number, number, string]) => u[2]);
    assert.deepEqual(names, ['far()', 'Camera.zoom', 'Camera.cover', 'Camera (the rest of the class)', 'top']);
    assert.deepEqual(unitsOf('this is not code (', 'x.ts'), []);
});

test('size-by-function: each piece of a built file gets the function that its source position is in', () => {
    const pieces = piecesOf(code, map), by = codeByKey(code, pieces);
    assert.equal(by.get('geo/x.ts :: far()'), 'function f(a){return a*2}');
    assert.equal(by.get('geo/x.ts :: Camera.cover'), 'c(){return[this.z]}');
    assert.equal(by.get('geo/x.ts :: Camera (the rest of the class)'), 'class C{}/*tail*/');
    assert.equal(pieces.reduce((n: number, p: {start: number; end: number}) => n + p.end - p.start, 0), code.length);
    assert.deepEqual([...codeByKey(code, pieces, 'file').keys()], ['geo/x.ts']);
});

test('size-by-function: --without gives the bytes that the file loses without the matching lines', () => {
    const w = without(code, piecesOf(code, map), /Camera\.cover$/);
    assert.equal(w.min, 'c(){return[this.z]}'.length);
    assert.equal(w.gzip, gzipSync(code).length - gzipSync('function f(a){return a*2}class C{}/*tail*/').length);
    assert.deepEqual(without(code, piecesOf(code, map), /no such line/), {min: 0, gzip: 0});
});

test('unused-code: a block that did not run inside a function that ran is not counted as run', () => {
    // The function ran (0 to 25), its block from 13 to 25 did not, and the class (25 to 53) never ran.
    const ran = ranOf(code.length, [{ranges: [{startOffset: 0, endOffset: code.length, count: 1}]}, {ranges: [{startOffset: 0, endOffset: 25, count: 3}, {startOffset: 13, endOffset: 25, count: 0}]}, {ranges: [{startOffset: 25, endOffset: 53, count: 0}]}]);
    assert.equal([...ran].join(''), '1'.repeat(13) + '0'.repeat(40) + '1'.repeat(code.length - 53));
    const r = unusedOf(code, ran, piecesOf(code, map));
    assert.equal(r.unused, 40);
    assert.deepEqual(r.lines.map((l: {name: string; unused: number}) => [l.name, l.unused]), [['geo/x.ts :: Camera.cover', 19], ['geo/x.ts :: far()', 12], ['geo/x.ts :: Camera (the rest of the class)', 9]]);
    assert.deepEqual([r.whole.count, r.whole.min], [1, 19]);
    // The gzip bytes are those that the file loses without the code that never ran, and without the lines of which nothing ran.
    assert.equal(r.gzip, gzipSync(code).length - gzipSync(code.slice(0, 13) + code.slice(53)).length);
    assert.equal(r.whole.gzip, gzipSync(code).length - gzipSync(code.replace('c(){return[this.z]}', '')).length);
});

test('repeated-code: two functions that differ in the names of their locals repeat, and a type does not', () => {
    const body = (a: string, b: string) => `{ const ${a} = input.width / input.pixelRatio, ${b} = input.height / input.pixelRatio; for (let i = 0; i < ${a}; i++) total += ${b} * i + Math.floor(${a} / 2); return total; }`;
    const one = `export function first(input: Image, total: number) ${body('w', 'h')}\ninterface Image { width: number; height: number; pixelRatio: number; aLongNameToMakeTheTypeLongEnoughToCount: string; anotherLongNameForTheSameReason: number }\n`;
    const two = `function second(input: Picture, total: number) ${body('across', 'down')}\ninterface Picture { width: number; height: number; pixelRatio: number; aLongNameToMakeTheTypeLongEnoughToCount: string; anotherLongNameForTheSameReason: number }\n`;
    const groups = repeats([['a.ts', one], ['b.ts', two]], 100);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].places.map((p: {file: string; line: number}) => [p.file, p.line]), [['a.ts', 1], ['b.ts', 1]]);
    assert.equal(repeats([['a.ts', one], ['b.ts', two.replace('/ 2', '/ 3')]], 100).length, 0);
});

test('repeated-code: a run of two statements inside two different functions repeats, and a minimum above its length finds nothing', () => {
    const pair = (a: string) => `const ${a} = source.features.filter(f => f.properties.kind === wanted && f.geometry.type === 'Point');\n    for (const f of ${a}) out.push([f.geometry.coordinates[0] * scale, f.geometry.coordinates[1] * scale, f.id]);`;
    const one = `function first(source: any, wanted: string, scale: number, out: unknown[]) {\n    if (!source) return;\n    ${pair('points')}\n    return out.length;\n}\n`;
    const two = `function second(source: any, wanted: string, scale: number, out: unknown[]) {\n    out.length = 0;\n    ${pair('found')}\n}\n`;
    const groups = repeats([['a.ts', one], ['b.ts', two]], 160);
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].places.map((p: {file: string; line: number}) => [p.file, p.line]), [['a.ts', 3], ['b.ts', 3]]);
    assert.equal(groups[0].repeated, pair('found').length);
    // With a minimum above the length of the run, nothing repeats.
    assert.equal(repeats([['a.ts', one], ['b.ts', two]], 400).length, 0);
});

test('repeated-code: types that differ only in their name, and a statement that is mostly a type, do not repeat', () => {
    const type = (name: string) => `export interface ${name} { width: number; height: number; pixelRatio: number; aLongNameToMakeTheTypeLongEnoughToCount: string; anotherLongNameForTheSameReason: number }\n`;
    assert.equal(repeats([['a.ts', type('Image')], ['b.ts', type('Picture')]], 100).length, 0);
    const store = (name: string) => `const ${name} = new Map<string, {url?: string; width: number; height: number; pixelRatio: number; loading: boolean; failed: boolean; used: number}>();\n`;
    assert.equal(repeats([['a.ts', store('images')], ['b.ts', store('pictures')]], 100).length, 0);
});

test('repeated-code: pieces of one file that overlap are one place, not two', () => {
    const line = 'total += Math.round(input.width / input.pixelRatio) * Math.round(input.height / input.pixelRatio) + input.padding * 2;';
    const groups = repeats([['a.ts', `function sum(input: any, total: number) {\n    ${line}\n    ${line}\n    ${line}\n    return total;\n}\n`]], 100);
    // The three statements are three places of one repeat. The runs of two (lines 2 to 3 and lines 3 to 4) overlap, so they are no repeat of their own.
    assert.equal(groups.length, 1);
    assert.deepEqual(groups[0].places.map((p: {line: number}) => p.line), [2, 3, 4]);
});
