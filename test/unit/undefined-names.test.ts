// The check of undefined names knows the constructors of the browser that pages use (#1759) and still finds a real mistake.
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the test tools, without types)
import {undefinedNames} from '../undefined-names.mjs';

test('browser constructors are defined and an unknown name is not', () => {
    assert.deepEqual(undefinedNames('a.js', 'const o = new Option("a", "b"); new Image(); new Audio();'), []);
    assert.deepEqual(undefinedNames('a.js', 'new Optoin();'), ['Optoin is not defined']);
});
