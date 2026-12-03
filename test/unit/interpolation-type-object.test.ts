// The development check of an expression names an interpolation type that is not a string as JSON, as MapLibre's
// style specification does, and does not throw for an object that cannot be turned into a string (#2704).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {expressionErrors} from '../../src/style/expr-check.ts';

test('an interpolation type that is an object gives an error and does not throw', () => {
    const errors = expressionErrors(['interpolate', [{toString: null}, 1.2], ['zoom'], 13, 0, 14, 2], 'number');
    assert.deepEqual(errors.map(e => e.error), ['Unknown interpolation type {"toString":null}']);
    assert.deepEqual(expressionErrors(['interpolate', ['cubic'], ['zoom'], 13, 0, 14, 2], 'number').map(e => e.error), ['Unknown interpolation type cubic']);
});
