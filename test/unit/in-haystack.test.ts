// The `in` expression gives false for a haystack that is not text or an array and for a needle that is an array or an object.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileFilter} from '../../src/style/expr.ts';

test('in gives false, and does not throw, for a haystack or a needle of the wrong type', () => {
    const test = compileFilter(['in', ['get', 'n'], ['get', 'h']])!;
    const run = (n: unknown, h: unknown) => test({zoom: 14, f: {type: 1, id: 1, properties: {n, h}, geometry: () => 0} as never});
    for (const h of [5, true, {a: 1}]) assert.equal(run('a', h), false, JSON.stringify(h));
    assert.equal(run(['a'], 'abc'), false);
    assert.equal(run(['a'], [['a']]), false);
    assert.equal(run('a', 'abc'), true);
    assert.equal(run(2, [1, 2]), true);
    assert.equal(run(3, [1, 2]), false);
});
