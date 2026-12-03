// `interpolate` and `step` give an evaluation error for an input that is not a number, as MapLibre GL JS does: a paint
// property takes its default and a filter is false (#3027).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp, compileFilter} from '../../src/style/expr.ts';

const I = ['interpolate', ['linear'], ['get', 'v'], 0, 0, 10, 100];
const S = ['step', ['get', 'v'], 'a', 5, 'b'];

test('interpolate and step with an input that is not a number give the default, and a filter is false', () => {
    const pI = compileProp(I, 'number', 5), pS = compileProp(S, 'string', 'DEF');
    const fS = compileFilter(['==', S, 'a'])!, fI = compileFilter(['<', I, 50])!;
    for (const v of ['7', null, undefined, true, [7], NaN]) {
        const f: any = {type: 1, properties: v === undefined ? {} : {v}};
        const name = String(JSON.stringify(v) ?? v);
        assert.equal(pI.eval(10, f), 5, `interpolate, v = ${name}`);
        assert.equal(pS.eval(10, f), 'DEF', `step, v = ${name}`);
        assert.equal(!!fS({zoom: 10, f} as any), false, `filter on step, v = ${name}`);
        assert.equal(!!fI({zoom: 10, f} as any), false, `filter on interpolate, v = ${name}`);
    }
});

test('interpolate and step with a number still evaluate', () => {
    const pI = compileProp(I, 'number', 5), pS = compileProp(S, 'string', 'DEF');
    const f = (v: number): any => ({type: 1, properties: {v}});
    assert.equal(pI.eval(10, f(-3)), 0);
    assert.equal(pI.eval(10, f(7)), 70);
    assert.equal(pS.eval(10, f(1)), 'a');
    assert.equal(pS.eval(10, f(7)), 'b');
});
