// The errors of the cluster methods get their prefix from the function that they are thrown in (`cluster` of
// src/page/host-more.ts), and the list of messages has them (#2861).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the list of messages has the errors of the cluster methods and of queryElevation() for a route, as messages of the main API', () => {
    const page = readFileSync('docs/reference/messages.md', 'utf8');
    for (const code of [217, 503, 24438, 34438]) {
        const section = page.split(`\n## E${code}\n`)[1]?.split('\n## ')[0] ?? '';
        assert.match(section, /^\n`Error` `Main API`\n/, `E${code}: ${section.slice(0, 80)}`);
        assert.doesNotMatch(section, /Removed after/);
    }
});
