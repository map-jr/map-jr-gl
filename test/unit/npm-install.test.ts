// test/npm-install.mjs, the npm install of the jobs `nuxt` and `frameworks` (#5777), with a `npm` that fails in its first runs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {npmInstall} from '../npm-install.mjs';

test('npmInstall tries again after a failure, and the third failure is thrown', {skip: process.platform === 'win32'}, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'map-jr-npm-')), PATH = process.env.PATH;
    // Each run adds a line to `runs`, and it fails while the file has at most as many lines as `fails` says.
    writeFileSync(path.join(dir, 'npm'), '#!/bin/sh\necho "$@" >> runs\n[ $(wc -l < runs) -gt $(cat fails) ]\n');
    chmodSync(path.join(dir, 'npm'), 0o755);
    process.env.PATH = dir + path.delimiter + PATH;
    const runs = async (fails: number) => {
        rmSync(path.join(dir, 'runs'), {force: true});
        writeFileSync(path.join(dir, 'fails'), String(fails));
        const failed = await npmInstall(['a@1'], dir, 1).then(() => false, () => true);
        return {failed, lines: readFileSync(path.join(dir, 'runs'), 'utf8').trim().split('\n')};
    };
    try {
        assert.deepEqual(await runs(2), {failed: false, lines: Array(3).fill('install --no-package-lock a@1')});
        assert.deepEqual(await runs(3), {failed: true, lines: Array(3).fill('install --no-package-lock a@1')});
    } finally {
        process.env.PATH = PATH;
        rmSync(dir, {recursive: true, force: true});
    }
});
