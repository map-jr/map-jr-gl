import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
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
    assert.match(out, /docs\/guide\/a\.md:1: 0\.3\.0 -> 0\.4\.0/);
    assert.match(out, /Changed 2 CDN URLs/);
});
