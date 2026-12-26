import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const script = fileURLToPath(new URL('../../scripts/cdn-urls.mjs', import.meta.url));

test('cdn-urls: writes the version of package.json into each CDN URL of the package that names one (#5009)', t => {
    const root = mkdtempSync(path.join(tmpdir(), 'cdn-urls-'));
    t.after(() => rmSync(root, {recursive: true, force: true}));
    mkdirSync(path.join(root, 'docs/guide'), {recursive: true});
    const write = (file: string, text: string) => writeFileSync(path.join(root, file), text);
    const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
    write('package.json', '{"version": "0.4.0"}');
    const kept = [
        "'https://unpkg.com/@map-jr/map-jr-gl/dist/element.js'",
        "'https://unpkg.com/maplibre-gl@5.0.0/dist/maplibre-gl.js'",
    ].join('\n');
    write('docs/guide/a.md', `'https://unpkg.com/@map-jr/map-jr-gl@0.3.0/dist/map-jr-gl.js'\n'https://cdn.jsdelivr.net/npm/@map-jr/map-jr-gl@0.3.0'\n${kept}\n`);
    write('CHANGELOG.md', 'https://unpkg.com/@map-jr/map-jr-gl@0.3.0/\n');

    const out = execFileSync(process.execPath, [script, root], {encoding: 'utf8'});

    assert.equal(read('docs/guide/a.md'), `'https://unpkg.com/@map-jr/map-jr-gl@0.4.0/dist/map-jr-gl.js'\n'https://cdn.jsdelivr.net/npm/@map-jr/map-jr-gl@0.4.0'\n${kept}\n`);
    assert.equal(read('CHANGELOG.md'), 'https://unpkg.com/@map-jr/map-jr-gl@0.3.0/\n');
    assert.match(out, /docs\/guide\/a\.md:1: .*0\.3\.0.* -> .*0\.4\.0/);
    assert.match(out, /Changed 2 lines/);
});

test('cdn-urls: writes the names of the files that the entry of the version imports, and --check fails on another name (#5526)', t => {
    const root = mkdtempSync(path.join(tmpdir(), 'cdn-urls-'));
    t.after(() => rmSync(root, {recursive: true, force: true}));
    for (const dir of ['docs', 'dist']) mkdirSync(path.join(root, dir));
    const write = (file: string, text: string) => writeFileSync(path.join(root, file), text);
    // (A file that Node loads first answers for unpkg: `published` is the entry of the version there, "404" for none, or "down".)
    write('unpkg.mjs', `const had = process.env.PUBLISHED;
        globalThis.fetch = async () => { if (had === 'down') throw new Error('no network'); return new Response(had, {status: had === '404' ? 404 : 200}); };
        const later = setTimeout; globalThis.setTimeout = (f, ms) => later(f, 0);`);
    const run = (published: string, ...args: string[]) => {
        const r = spawnSync(process.execPath, ['--import', path.join(root, 'unpkg.mjs'), script, root, ...args], {encoding: 'utf8', env: {...process.env, PUBLISHED: published}});
        return {code: r.status, out: r.stdout + r.stderr};
    };
    const entry = (version: string, host: string, map: string) => `/*! @map-jr/map-jr-gl ${version} | MIT */\nimport{a}from"./map-jr-gl-host-${host}.js";import{b}from"./map-jr-gl-map-${map}.js";`;
    const page = (version: string, host: string, map: string) => [host && `host-${host}`, `map-${map}`].map(n => `  href="https://unpkg.com/@map-jr/map-jr-gl@${version}/dist/map-jr-gl-${n}.js"\n`).join('');
    const now = () => readFileSync(path.join(root, 'docs/a.md'), 'utf8');
    write('package.json', '{"version": "0.4.0"}');
    write('docs/a.md', page('0.3.0', 'AAAA-AAA', 'BBBBBBB_'));

    // A version that is not published: the local build must be a build of it.
    write('dist/map-jr-gl.js', entry('0.3.0', 'AAAA-AAA', 'BBBBBBB_'));
    const old = run('404');
    assert.equal(old.code, 1);
    assert.match(old.out, /0\.4\.0 is not on npm.*pnpm build/);
    assert.equal(now(), page('0.3.0', 'AAAA-AAA', 'BBBBBBB_'));
    write('dist/map-jr-gl.js', entry('0.4.0', 'CCCCCCCC', 'D-DDDD_D'));
    assert.equal(run('404', '--check').code, 1);
    assert.equal(run('404').code, 0);
    assert.equal(now(), page('0.4.0', 'CCCCCCCC', 'D-DDDD_D'));
    assert.equal(run('404', '--check').code, 0);

    // A published version: its files count, and not those of a later local build.
    const published = entry('0.4.0', 'EEEEEEEE', 'FFFFFFFF');
    const wrong = run(published, '--check');
    assert.equal(wrong.code, 1);
    assert.match(wrong.out, /docs\/a\.md:1: .*CCCCCCCC.*EEEEEEEE/);
    assert.equal(now(), page('0.4.0', 'CCCCCCCC', 'D-DDDD_D'), '--check writes nothing');
    assert.equal(run(published).code, 0);
    assert.equal(now(), page('0.4.0', 'EEEEEEEE', 'FFFFFFFF'));

    // Without an answer the check warns, and the script writes nothing.
    const down = run('down', '--check');
    assert.equal(down.code, 0);
    assert.match(down.out, /were not checked/);
    assert.equal(run('down').code, 1);

    // The entry no longer imports a file of that name.
    const gone = run(published.replace('map-jr-gl-host', 'map-jr-gl-core'), '--check');
    assert.equal(gone.code, 1);
    assert.match(gone.out, /imports no file map-jr-gl-host-<hash>\.js/);
});
