// A message of src/ that sends the reader to a section of docs/reference/maplibre-differences.md names a heading that the
// page has, and the warning E11510 names the section that lists the options with no effect of `Popup` (#3848).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const page = readFileSync('docs/reference/maplibre-differences.md', 'utf8');
const headings = [...page.matchAll(/^#+ (.+)$/gm)].map(m => m[1].replace(/`/g, ''));
/** The text of a section up to the next heading of any level. */
const sectionText = (name: string) => page.split(/^#+ /m).find(part => part.split('\n')[0].replace(/`/g, '') === name) ?? '';

test('each section of maplibre-differences.md that a message names exists', () => {
    const src = execFileSync('git', ['grep', '-h', '-o', '"[^"]*" in docs/reference/maplibre-differences.md', '--', 'src'], {encoding: 'utf8'});
    const named = [...new Set([...src.matchAll(/"([^"]*)" in docs/g)].map(m => m[1]))];
    assert.ok(named.length > 0);
    for (const name of named) assert.ok(headings.includes(name), `"${name}" is not a heading of docs/reference/maplibre-differences.md`);
});

test('E11510 names the section that lists each option that it warns about', () => {
    const source = readFileSync('src/maplibre-compat.ts', 'utf8');
    const name = source.match(/E11510 [^`]*see "([^"]*)" in docs\/reference\/maplibre-differences\.md/)?.[1];
    assert.ok(name, 'E11510 names no section');
    const options = [...source.matchAll(/accepted\('\w+', [^,]+, \[([^\]]*)\]\)/g)].flatMap(m => m[1].match(/\w+/g) ?? []);
    assert.ok(options.length > 0);
    for (const option of options) assert.ok(sectionText(name).includes('`' + option + '`'), `"${name}" does not list ${option}`);
});
