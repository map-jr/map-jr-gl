// A message that a `__DEV__` guard keeps out of the production build has the tag `Development build only` in
// docs/reference/messages.md, wherever in src/ it is raised (#3839), and a message that production prints does not.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const page = readFileSync('docs/reference/messages.md', 'utf8');
const tags = (code: number) => page.match(new RegExp(`\\n## E${code}\\n\\n([^\\n]*)`))?.[1] ?? '';

test('a message behind __DEV__ outside src/page/mistakes.ts is tagged "Development build only"', () => {
    // E893 `if (... && __DEV__ ...)`, E1621 `else if (... && __DEV__)`, E1630 in an `if (__DEV__ && ...) {` block,
    // E3064 `if (__DEV__)`, E2145 `__DEV__ ? text : ''`, E32148 after `if (!__DEV__ || ...) return;`, E129 after `if (!__DEV__) return;`.
    for (const code of [893, 1621, 1630, 3064, 316, 2145, 32148, 129]) assert.match(tags(code), /`Development build only`/, `E${code}: ${tags(code)}`);
});

test('a message that the production build prints has no "Development build only" tag', () => {
    // E90 is the production branch of `__DEV__ ? message : '... E90 ...'`, and E1846 has no guard (src/page/loader.ts).
    for (const code of [90, 1846]) {
        assert.ok(tags(code), `E${code} has no section`);
        assert.doesNotMatch(tags(code), /Development build only/, `E${code}: ${tags(code)}`);
    }
});
