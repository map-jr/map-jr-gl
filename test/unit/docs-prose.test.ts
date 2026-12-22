import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
// @ts-ignore (a script without types)
import {measure, overLimits} from '../../scripts/docs-prose.mjs';

const script = fileURLToPath(new URL('../../scripts/docs-prose.mjs', import.meta.url));
const words = (n: number) => 'word '.repeat(n);

test('docs-prose: a fence ends as in CommonMark, so it hides no prose', () => {
    for (const [open, close] of [['```js', '``` '], ['```js', '  ```'], ['````markdown', '````'], ['~~~js', '~~~']])
        assert.equal(measure(`# T\n\n${open}\nlet a;\n${close}\n\n${words(500)}\n\n\`\`\`js\nlet b;\n\`\`\`\n`).page, 501, `${open} … ${close}`);
});

test('docs-prose: the comments of a fence count, also at the end of a line, and a URL does not', () => {
    const {page, comments} = measure('# T\n\n```js\nlet a; // one two\n/* three\n   four */\nconst u = "https://example.com/a b";\n```\n');
    assert.deepEqual([page, comments], [1, [4]]);
});

test('docs-prose: the opening ends at the first code, table or heading', () => {
    const page = 'docs/guide/x.md';
    assert.deepEqual(overLimits(page, `# T\n\n${words(50)}\n\n\`\`\`js\na();\n\`\`\`\n\n${words(100)}`), []);
    assert.match(overLimits(page, `# T\n\n${words(51)}`)[0], /the opening .* has 51 words/);
    assert.match(overLimits(page, `# T\n\n## A\n\n${words(151)}`)[0], /the section "A" has 151 words/);
});

test('docs-prose: an unknown page fails, and a hook without a page passes', () => {
    const run = (args: string[], input = '') => spawnSync(process.execPath, [script, ...args], {input, encoding: 'utf8'}).status;
    assert.equal(run(['docs/guide/none.md']), 1);
    for (const input of ['', 'null', '{"tool_input":{"file_path":7}}', '{"tool_input":{"file_path":"/a/b.ts"}}']) assert.equal(run(['--hook'], input), 0, input);
});
