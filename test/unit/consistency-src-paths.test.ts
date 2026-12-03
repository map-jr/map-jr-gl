// The check of consistency fails for a path src/….ts that names no file, so that a file of src/ that moves to a
// subfolder leaves no stale path in a document, a script or a comment (#104). The test runs the check on a copy where
// CONTRIBUTING.md names a file that does not exist.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');

test('a document that names a file of src/ that does not exist fails the check, and one that names an existing file passes', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'consistency-paths-'));
    try {
        for (const entry of readdirSync(root)) if (entry !== 'scripts' && entry !== 'CONTRIBUTING.md') symlinkSync(path.join(root, entry), path.join(dir, entry));
        mkdirSync(path.join(dir, 'scripts'));
        for (const entry of readdirSync(path.join(root, 'scripts'))) if (entry !== 'check-consistency.mjs') symlinkSync(path.join(root, 'scripts', entry), path.join(dir, 'scripts', entry));
        copyFileSync(path.join(root, 'scripts/check-consistency.mjs'), path.join(dir, 'scripts/check-consistency.mjs'));
        const contributing = readFileSync(path.join(root, 'CONTRIBUTING.md'), 'utf8');
        const check = () => spawnSync(process.execPath, [path.join(dir, 'scripts/check-consistency.mjs')], {encoding: 'utf8'});
        writeFileSync(path.join(dir, 'CONTRIBUTING.md'), contributing + '\nThe map is in src/page/map.ts and in `../src/page/host.ts`.\n');
        const good = check();
        assert.equal(good.status, 0, good.stdout + good.stderr);
        writeFileSync(path.join(dir, 'CONTRIBUTING.md'), contributing + '\nThe engine is in src/engine/no-such-file.ts.\n');
        const bad = check();
        assert.equal(bad.status, 1);
        assert.match(bad.stderr, /CONTRIBUTING\.md:\d+: names src\/engine\/no-such-file\.ts, and src\/engine\/no-such-file\.ts does not exist/);
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});
