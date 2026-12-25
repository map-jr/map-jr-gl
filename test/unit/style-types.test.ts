// The types of the layers follow the style specification of the installed MapLibre GL JS (#5353).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('src/style/style-types.ts is what scripts/style-types.mjs writes', async () => {
    const {source} = await import('../../scripts/style-types.mjs');
    assert.equal(readFileSync(new URL('../../src/style/style-types.ts', import.meta.url), 'utf8'), source(), 'Run node scripts/style-types.mjs.');
});
