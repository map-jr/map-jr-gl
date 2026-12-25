// scripts/browsers-check.mjs, which fails a job of the workflow "Browsers" on a failure that is not in test/browsers-known-failures.txt.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const script = fileURLToPath(new URL('../../scripts/browsers-check.mjs', import.meta.url));
/** The exit code for a results file `<system>-<browser>-interact-tests.txt` with one PASS and the line `fail`. */
const run = (system: string, browser: string, fail: string) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'map-jr-browsers-check-')), file = path.join(dir, `${system}-${browser}-interact-tests.txt`);
    try {
        writeFileSync(file, `PASS  a check\n${fail}\nDONE\n`);
        return spawnSync(process.execPath, [script, browser, file], {encoding: 'utf8'}).status;
    } finally { rmSync(dir, {recursive: true}); }
};

test('a known failure counts only on its system, in its browser and with its renderer (#4923, #4930)', () => {
    const sky = 'FAIL  [worker] sky: space-color reaches under the edge of the globe, and no pixel along the edge is transparent {"clear":51}';
    assert.equal(run('darwin', 'firefox', sky), 0);
    assert.equal(run('linux', 'firefox', sky), 1, 'another system');
    assert.equal(run('darwin', 'webkit', sky), 1, 'another browser');
    const late = 'with a light render listener, a frame whose report goes after the next animation frame of the worker does not cost a vsync (#4621) {}';
    assert.equal(run('darwin', 'chromium', `FAIL  [worker] ${late}`), 0);
    assert.equal(run('darwin', 'chromium', `FAIL  [main] ${late}`), 1, 'another renderer');
    assert.equal(run('darwin', 'chromium', 'FAIL  [worker] a new fault {}'), 1);
});
