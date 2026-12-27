// The code of the page that only some maps need is in files that load on demand, and no file that an entry loads up front
// has it (#2861): the change of the engine, the methods that few maps call, and the pictures inside an SVG. It reads dist/.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/** The text of an entry with the files that it imports when it loads. */
function upFront(entry: string, seen = new Set<string>()): string {
    if (seen.has(entry)) return '';
    seen.add(entry);
    const code = readFileSync('dist/' + entry, 'utf8');
    return code + [...code.matchAll(/(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g)].map(m => upFront(m[1], seen)).join('');
}

for (const entry of ['map-jr-gl.js', 'map-jr-gl-maplibre-compat.js']) test(`${entry} does not load the code of a few maps up front`, () => {
    const code = upFront(entry);
    assert.ok(code.includes('map-jr-gl-engine-change-'), 'the page has no import() of engine-change.ts');
    // (E110: a context lost again. E24438: queryElevation() of a removed map. E14073: a picture that is too large. E1612: a contour source.)
    for (const name of ['E110 ', 'E24438', 'E14073', 'E1612 ']) assert.ok(!code.includes(name), `${name.trim()} is in a file that loads up front`);
});

test('the worker file does not have the code for contour sources of the style resolver, which only the page calls', () => {
    assert.ok(!readFileSync('dist/map-jr-gl-worker.js', 'utf8').includes('E1612 '));
});
