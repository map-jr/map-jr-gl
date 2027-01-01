// test/npm-install.mjs, the npm install of the jobs `nuxt` and `frameworks` (#5777), with a `npm` that fails in its first runs, or that
// leaves out a binary and reports success (#5957). It takes the releases that are some hours old (#6050).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {installArgs, npmInstall} from '../npm-install.mjs';

/** A line of `runs` with the age of its `--before` in hours at the time `start`, in place of the time. */
const age = (start: number) => (line: string) => line.replace(/--before=(\S+)/, (_, time) => `--before=${Math.round((start - Date.parse(time)) / 360000) / 10}h`);

test('installArgs asks npm for the releases before a time, and for the newest releases with 0 hours', () => {
    const now = Date.parse('2027-01-01T12:00:00.000Z');
    assert.deepEqual(installArgs(['a@^1', '/tmp/b.tgz'], 3, now), ['install', '--no-package-lock', '--before=2027-01-01T09:00:00.000Z', 'a@^1', '/tmp/b.tgz']);
    assert.deepEqual(installArgs(['a@^1'], 0, now), ['install', '--no-package-lock', 'a@^1']);
});

test('npmInstall tries again after a failure, takes the newest releases after two, and throws the third', {skip: process.platform === 'win32'}, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'map-jr-npm-')), PATH = process.env.PATH;
    // Each run adds a line to `runs`, and it fails while the file has at most as many lines as `fails` says.
    writeFileSync(path.join(dir, 'npm'), '#!/bin/sh\necho "$@" >> runs\n[ $(wc -l < runs) -gt $(cat fails) ]\n');
    chmodSync(path.join(dir, 'npm'), 0o755);
    process.env.PATH = dir + path.delimiter + PATH;
    const runs = async (fails: number) => {
        rmSync(path.join(dir, 'runs'), {force: true});
        writeFileSync(path.join(dir, 'fails'), String(fails));
        const start = Date.now();
        const failed = await npmInstall(['a@1'], dir, 1).then(() => false, () => true);
        return {failed, lines: readFileSync(path.join(dir, 'runs'), 'utf8').trim().split('\n').map(age(start))};
    };
    try {
        const old = 'install --no-package-lock --before=3h a@1', newest = 'install --no-package-lock a@1';
        assert.deepEqual(await runs(0), {failed: false, lines: [old]});
        assert.deepEqual(await runs(2), {failed: false, lines: [old, old, newest]});
        assert.deepEqual(await runs(3), {failed: true, lines: [old, old, newest]});
    } finally {
        process.env.PATH = PATH;
        rmSync(dir, {recursive: true, force: true});
    }
});

test('npmInstall takes releases that are an hour older when npm leaves out the binary for this platform', {skip: process.platform !== 'linux'}, async () => {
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
        return readFileSync(path.join(dir, 'runs'), 'utf8').trim().split('\n').map(age(start));
    };
    const usual = 'install --no-package-lock --before=3h @a/core@^2', older = 'install --no-package-lock --before=4h @a/core@^2';
    try {
        assert.deepEqual(await runs('1'), [usual]);
        assert.deepEqual(await runs('2'), [usual, older]);
        assert.deepEqual(await runs('3'), [usual, older, usual]);
        // The third run without the binary ends the tries, and the checks of the caller find the fault.
        assert.deepEqual(await runs(''), [usual, older, usual]);
    } finally {
        process.env.PATH = PATH;
        rmSync(dir, {recursive: true, force: true});
    }
});
