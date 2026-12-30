// Playwright's WebKit on Windows has no `OffscreenCanvas`. A page of a check that makes one with no fall back ends the
// suite there, and no check after it runs (#5897). The fall back is a canvas element, on the same line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';

// The lines that may make one with no fall back: a part of the line (or the whole file), and why.
const allowed: [file: string, part: string, reason: string][] = [
    ['test/interact/demo-map.mjs', 'const gpuSrc = ', 'the code of a worker, which runs only where the map renders in a worker'],
    ['test/interact/demo-map.mjs', 'const src = \'onmessage', 'the code of a worker, which runs only where the map renders in a worker'],
    ['test/interact/pages-terrain.mjs', '', 'each check of the file prints SKIP without OffscreenCanvas (#2875)'],
];

test('no page of test/host.mjs or test/interact/ makes an OffscreenCanvas with no fall back', () => {
    const root = new URL('../../', import.meta.url);
    const files = ['test/host.mjs', 'test/interact.mjs', ...readdirSync(new URL('test/interact/', root)).map(f => `test/interact/${f}`)];
    const found = files.flatMap(file => readFileSync(new URL(file, root), 'utf8').split('\n').flatMap((line, i) =>
        /new OffscreenCanvas\b/.test(line) && !line.includes('typeof OffscreenCanvas') && !allowed.some(([f, part]) => f === file && line.includes(part))
            ? [`${file}:${i + 1}`] : []));
    assert.deepEqual(found, [], 'WebKit on Windows has no OffscreenCanvas. Write `typeof OffscreenCanvas === \'function\' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement(\'canvas\'), {width: w, height: h})`');
});
