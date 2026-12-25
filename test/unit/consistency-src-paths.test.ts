// The check of consistency fails for a path src/….ts that names no file, so that a file of src/ that moves to a
// subfolder leaves no stale path in a document, a script or a comment (#104), and for a path of docs/ that names no file
// (#5327). Each test runs the check on a copy where one document has one more line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');

/** Runs the check on a copy of the repository where `text` is added to `file`. */
function checkWith(file: string, text: string) {
    const dir = mkdtempSync(path.join(tmpdir(), 'consistency-paths-'));
    try {
        for (const entry of readdirSync(root)) if (entry !== 'scripts' && entry !== file) symlinkSync(path.join(root, entry), path.join(dir, entry));
        mkdirSync(path.join(dir, 'scripts'));
        for (const entry of readdirSync(path.join(root, 'scripts'))) if (entry !== 'check-consistency.mjs') symlinkSync(path.join(root, 'scripts', entry), path.join(dir, 'scripts', entry));
        copyFileSync(path.join(root, 'scripts/check-consistency.mjs'), path.join(dir, 'scripts/check-consistency.mjs'));
        writeFileSync(path.join(dir, file), readFileSync(path.join(root, file), 'utf8') + text);
        return spawnSync(process.execPath, [path.join(dir, 'scripts/check-consistency.mjs')], {encoding: 'utf8'});
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
}

test('a document that names a file of src/ that does not exist fails the check, and one that names an existing file passes', () => {
    const good = checkWith('CONTRIBUTING.md', '\nThe map is in src/page/map.ts and in `../src/page/host.ts`.\n');
    assert.equal(good.status, 0, good.stdout + good.stderr);
    const bad = checkWith('CONTRIBUTING.md', '\nThe engine is in src/engine/no-such-file.ts.\n');
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /CONTRIBUTING\.md:\d+: names src\/engine\/no-such-file\.ts, and src\/engine\/no-such-file\.ts does not exist/);
});

test('AGENTS.md that names a file of docs/ that does not exist fails the check (#5327)', () => {
    const bad = checkWith('AGENTS.md', '\nSee `node_modules/@map-jr/map-jr-gl/docs/reference/maplibre-differences.md`.\n');
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /AGENTS\.md:\d+: names docs\/reference\/maplibre-differences\.md, which does not exist/);
});
