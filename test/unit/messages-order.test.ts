// The order of the sections of docs/reference/messages.md (#3257). scripts/messages.mjs writes them in the order of the last
// two digits of the code, so that two pull requests that each add a new code (the number of its issue) insert their
// sections at different places and do not conflict in git. The docs site sorts them by code (website/build/messages.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sortMessageSections} from '../../website/build/messages.ts';

const page = readFileSync(process.env.MESSAGES_PAGE ?? 'docs/reference/messages.md', 'utf8');
const codes = (markdown: string) => [...markdown.matchAll(/^## E(\d+)$/gm)].map(m => +m[1]!);

test('the page has the sections in the order of the last two digits of the code', () => {
    const order = codes(page);
    assert.deepEqual(order, [...order].sort((a, b) => a % 100 - b % 100 || a - b));
    // Two codes of consecutive issues have an existing section between them, so their insertions do not touch.
    for (const [a, b] of [[9991, 9992], [3290, 3291], [3299, 3300]]) {
        const after = (c: number) => order.findIndex(x => c % 100 < x % 100 || (c % 100 === x % 100 && c < x));
        assert.notEqual(after(a), after(b), `E${a} and E${b} go between the same two sections`);
    }
});

test('the docs site shows the sections in the order of the codes, each once', () => {
    const sorted = sortMessageSections(page);
    assert.deepEqual(codes(sorted), [...codes(page)].sort((a, b) => a - b));
    const head = page.indexOf('<!-- messages:start -->');
    assert.equal(sorted.slice(0, head), page.slice(0, head));
    assert.ok(sorted.trimEnd().endsWith('<!-- messages:end -->'));
    assert.equal(sorted.length, page.length);
});
