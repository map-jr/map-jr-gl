import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unknownMapOption} from '../../src/page/mistakes.ts';

test('the check of the constructor options, and so strict, knows zoomSnapOffset (#5194)', () => {
    assert.equal(unknownMapOption('zoomSnapOffset'), '');
});
