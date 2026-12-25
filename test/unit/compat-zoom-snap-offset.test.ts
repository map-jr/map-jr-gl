import {test} from 'node:test';
import assert from 'node:assert/strict';
import {unknownMapOption} from '../../src/page/mistakes.ts';

test('the check of the constructor options knows zoomSnapOffset, and suggests it for a typo (#5194)', () => {
    assert.equal(unknownMapOption('zoomSnapOffset'), '');
    assert.match(unknownMapOption('zoomSnapOfset'), /zoomSnapOffset/);
});
