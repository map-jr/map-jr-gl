// The README of the branch bench-results must not show the partial counts of a cancelled job as a result (#4550).
import {test} from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error (a plain module of the scripts, without types)
import {behaviorRows} from '../../scripts/browsers-readme.mjs';

test('a results file that ends with DONE shows its counts', () => {
    assert.deepEqual(behaviorRows([['linux-chromium-rest', 'PASS a\nPASS b\nFAIL c\nDONE\n']]), ['| linux-chromium-rest | 2 | 1 |']);
});

test('a results file without DONE (a cancelled job) shows as not complete', () => {
    const [row] = behaviorRows([['win32-chromium-rest', 'PASS a\nPASS b\n']]);
    assert.match(row, /not complete/);
    assert.doesNotMatch(row, /\| 2 \| 0 \|/);
});
