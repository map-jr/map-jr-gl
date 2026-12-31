// test/npm-install.mjs, the npm install of the jobs `nuxt` and `frameworks` (#5777), with a `npm` that fails in its first runs, or that
// leaves out a binary and reports success (#5957).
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

test('npmInstall takes the releases of one hour ago when npm leaves out the binary for this platform', {skip: process.platform !== 'linux'}, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'map-jr-npm-')), PATH = process.env.PATH;
    const musl = !(process.report.getReport() as {header: {glibcVersionRuntime?: string}}).header.glibcVersionRuntime;
    const binary = `@a/core-linux-${process.arch}-${musl ? 'musl' : 'gnu'}`;
    // A `npm` that installs `@a/core`, and its binary only in the runs that `complete` names. The binary of macOS is never there.
    writeFileSync(path.join(dir, 'npm'), `#!${process.execPath}
const fs = require('fs');
fs.appendFileSync('runs', process.argv.slice(2).join(' ') + '\\n');
const run = fs.readFileSync('runs', 'utf8').trim().split('\\n').length;
const add = (name, json) => { fs.mkdirSync('node_modules/' + name, {recursive: true}); fs.writeFileSync('node_modules/' + name + '/package.json', JSON.stringify(json)); };
add('@a/core', {version: '2.0.0', optionalDependencies: {'${binary}': '2.0.0', '@a/core-darwin-arm64': '2.0.0'}});
if (fs.readFileSync('complete', 'utf8').includes(run)) add('${binary}', {version: '2.0.0'});
`);
    chmodSync(path.join(dir, 'npm'), 0o755);
    process.env.PATH = dir + path.delimiter + PATH;
    const runs = async (complete: string) => {
        for (const f of ['runs', 'node_modules']) rmSync(path.join(dir, f), {recursive: true, force: true});
        writeFileSync(path.join(dir, 'complete'), complete);
        const start = Date.now();
        await npmInstall(['@a/core@^2'], dir, 1);
        return readFileSync(path.join(dir, 'runs'), 'utf8').trim().split('\n').map(line => line.replace(/--before=(\S+)/, (_, time) => {
            const age = start - Date.parse(time);
            return age > 3500000 && age < 3700000 ? '--before' : `--before=${time}`;
        }));
    };
    const newest = 'install --no-package-lock @a/core@^2', older = 'install --no-package-lock --before @a/core@^2';
    try {
        assert.deepEqual(await runs('1'), [newest]);
        assert.deepEqual(await runs('2'), [newest, older]);
        assert.deepEqual(await runs('3'), [newest, older, newest]);
        // The third run without the binary ends the tries, and the checks of the caller find the fault.
        assert.deepEqual(await runs(''), [newest, older, newest]);
    } finally {
        process.env.PATH = PATH;
        rmSync(dir, {recursive: true, force: true});
    }
});
