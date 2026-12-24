// The engine for main-thread rendering is one chunk with all that only the engine uses, and what it shares with the page is
// not in it a second time (#2861; `chunkGroups` in build.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const sources = (file: string): string[] => JSON.parse(readFileSync(`dist/${file}.map`, 'utf8')).sources.map((s: string) => s.replace(/^.*\/src\//, 'src/'));

test('each file of src/ is in one of the chunks that the main-thread engine loads, and the engine is one chunk', () => {
    const own = readdirSync('dist').filter(f => /^map-jr-gl-engine-entry-[\w-]{8}\.js$/.test(f));
    // (One of the production build and one of the development build.)
    assert.equal(own.length, 2);
    for (const engine of own) {
        const files = [engine, ...[...readFileSync('dist/' + engine, 'utf8').matchAll(/(?:from|import)\s*["']\.\/([^"']+)["']/g)].map(m => m[1])];
        const all = [...new Set(files)].filter(f => !f.includes('rolldown-runtime')).flatMap(sources);
        assert.equal(new Set(all).size, all.length, all.filter((s, i) => all.indexOf(s) !== i).join());
        for (const s of ['src/engine/gl.ts', 'src/labels/placement.ts', 'src/labels/text.ts', 'src/tiles/tile.ts', 'src/geo/engine-transform.ts']) assert.ok(sources(engine).includes(s), s);
        for (const s of ['src/geo/geo.ts', 'src/page/map.ts', 'src/style/expr.ts']) assert.ok(!sources(engine).includes(s), s);
    }
});
