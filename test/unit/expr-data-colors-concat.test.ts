import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp, parseColor} from '../../src/style/expr.ts';
import {compileLayer} from '../../src/style/style.ts';

const f = (props: Record<string, unknown>) => ({properties: props}) as any;
const black = [0, 0, 0, 1];
const color = (v: unknown, props: Record<string, unknown>) => compileProp(v, 'color', '#000').eval(0, f(props)) as number[];
const near = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);

test('an array of three or four numbers from the data is a color from 0 to 255 (#4260)', () => {
    assert.ok(near(color(['get', 'c'], {c: [0, 128, 0]}), [0, 128 / 255, 0, 1]));
    assert.ok(near(color(['get', 'c'], {c: [255, 0, 0, 0.5]}), [1, 0, 0, 0.5]));
    assert.ok(near(color(['coalesce', ['get', 'c'], '#fff'], {c: [0, 128, 0]}), [0, 128 / 255, 0, 1]));
    assert.ok(near(color(['case', true, ['get', 'c'], '#fff'], {c: [0, 128, 0]}), [0, 128 / 255, 0, 1]));
});

test('an array from the data that is not a color gives the default (#4260)', () => {
    assert.deepEqual(color(['get', 'c'], {c: [1, 2]}), black);
    assert.deepEqual(color(['get', 'c'], {c: [1, 2, 300]}), black);
    assert.deepEqual(color(['get', 'c'], {c: ['a', 'b', 'c']}), black);
});

test('a legacy identity function of a color gives the default for an array (#4260)', () => {
    const v = {type: 'identity', property: 'c'};
    assert.deepEqual(color(v, {c: [0, 128, 0]}), black);
    assert.deepEqual(color(v, {c: '#ff0000'}), parseColor('#ff0000'));
});

test('concat writes a color as to-string does (#4260)', () => {
    const t = (e: unknown) => compileProp(e, 'string', '').eval(0, f({}));
    assert.equal(t(['concat', 'a', ['to-color', '#ff0000']]), 'argba(255,0,0,1)');
    assert.equal(t(['concat', 'a', ['to-string', ['to-color', '#ff0000']]]), 'argba(255,0,0,1)');
});

test('a legacy function of a property that the specification does not interpolate steps between its stops (#4260)', () => {
    const at = (layer: any, props: Record<string, unknown>) => compileLayer({id: 'a', ...layer})!.p;
    const sort = at({type: 'symbol', layout: {'symbol-sort-key': {property: 'rank', stops: [[0, 0], [10, 10]]}}}, {}).sortKey;
    assert.equal(sort.eval(0, f({rank: 5})), 0);
    assert.equal(sort.eval(0, f({rank: 10})), 10);
    const dash = at({type: 'line', paint: {'line-dasharray': {property: 'k', stops: [[0, [1, 1]], [10, [3, 3]]]}}}, {}).dash;
    assert.deepEqual(dash.eval(0, f({k: 5})), [1, 1]);
    // A property that is interpolated keeps interpolating.
    const w = at({type: 'line', paint: {'line-width': {property: 'k', stops: [[0, 0], [10, 10]]}}}, {}).width;
    assert.equal(w.eval(0, f({k: 5})), 5);
});
