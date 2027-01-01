// The engine for main-thread rendering is one chunk with all that only the engine uses, and what it shares with the page is
// not in it a second time (#2861; `chunkGroups` in build.mjs).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';

// (A file that only exports names of other files has no map and no code of src/.)
const sources = (file: string): string[] => !existsSync(`dist/${file}.map`) ? [] : JSON.parse(readFileSync(`dist/${file}.map`, 'utf8')).sources.map((s: string) => s.replace(/^.*\/src\//, 'src/'));

test('each file of src/ is in one of the chunks that the main-thread engine loads, and the engine is one chunk', () => {
    const own = readdirSync('dist').filter(f => /^map-jr-gl-engine-entry-[\w-]{8}\.js$/.test(f));
    // (One of the production build and one of the development build.)
    assert.equal(own.length, 2);
    for (const engine of own) {
        const files = [engine, ...[...readFileSync('dist/' + engine, 'utf8').matchAll(/(?:from|import)\s*["']\.\/([^"']+)["']/g)].map(m => m[1])];
        const all = [...new Set(files)].flatMap(sources);
        assert.equal(new Set(all).size, all.length, all.filter((s, i) => all.indexOf(s) !== i).join());
        for (const s of ['src/engine/gl.ts', 'src/labels/placement.ts', 'src/labels/text.ts', 'src/tiles/tile.ts', 'src/geo/engine-transform.ts']) assert.ok(sources(engine).includes(s), s);
        for (const s of ['src/geo/geo.ts', 'src/page/map.ts', 'src/style/expr.ts']) assert.ok(!sources(engine).includes(s), s);
    }
});

// The files of dist/ that a page with the entry `file` can load: what each file imports when it loads and with import().
const reached = (file: string, seen = new Set<string>()): Set<string> => {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const m of readFileSync('dist/' + file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*["'`]\.\/([^"'`]+\.js)["'`]/g)) reached(m[1], seen);
    return seen;
};
const inTwoFiles = (files: Iterable<string>) => { const all = [...files].flatMap(sources).filter(s => s.startsWith('src/')); return [...new Set(all.filter((s, i) => all.indexOf(s) !== i))]; };

test('each file of src/ is in one file of all that a page can load, the parts on demand included, so that no state of a module is there twice', () => {
    for (const build of ['', '.dev']) for (const entry of ['map-jr-gl', 'map-jr-gl-maplibre-compat']) {
        const files = reached(`${entry}${build}.js`), names = [...files].join();
        for (const part of ['engine-entry', 'tile-fetch', 'sky', 'space', 'dem', 'globe', 'layers-more', 'engine-query']) assert.match(names, new RegExp(`map-jr-gl-${part}-[\\w-]{8}\\.js`), `${entry}${build}.js loads no file for ${part}`);
        // (The compat entry and the globe have copies of their own of the tile cover, which the page script of the main entry does not need: `compatCopy` in build.mjs.)
        assert.deepEqual(inTwoFiles(files), ['src/geo/tile-cover.ts'], entry + build);
    }
    // (The check sees a second copy: the engines of the two builds are two copies of the same files.)
    assert.ok(inTwoFiles(readdirSync('dist').filter(f => /^map-jr-gl-engine-entry-[\w-]{8}\.js$/.test(f))).includes('src/engine/gl.ts'));
});

test('the page script of the main entry has no tile cover, and the file that the build copies has no state (#2861)', () => {
    const upFront = [...readFileSync('dist/map-jr-gl.js', 'utf8').matchAll(/from\s*["']\.\/([^"']+)["']/g)].map(m => m[1]);
    assert.ok(upFront.length && !upFront.flatMap(sources).includes('src/geo/tile-cover.ts'));
    assert.doesNotMatch(readFileSync('src/geo/tile-cover.ts', 'utf8'), /^(export )?(let|var|const|class) /m);
});

test('what the page loads without the engine does not bring the engine with it: querySource, queryElevation, and the exact read of pixels', () => {
    const engine = /map-jr-gl-engine-entry-[\w-]{8}\.js/, code = (f: string) => readFileSync('dist/' + f, 'utf8');
    // The files that `file` imports when it loads, with what those import.
    const upFront = (file: string, seen = new Set<string>()): Set<string> => {
        if (!seen.has(file)) { seen.add(file); for (const m of code(file).matchAll(/(?:from|import)\s*["'`]\.\/([^"'`]+\.js)["'`]/g)) upFront(m[1], seen); }
        return seen;
    };
    for (const build of ['', '.dev']) {
        for (const entry of ['map-jr-gl', 'map-jr-gl-maplibre-compat', 'map-jr-gl-tile-query', 'map-jr-gl-controls-more']) assert.ok(![...upFront(`${entry}${build}.js`)].some(f => engine.test(f)), `${entry}${build}.js loads the engine up front`);
        // (An import() of a file of src/ that is inside another chunk reads one export of that chunk, the namespace of the file. More than one here is a file that the page wants without the engine.)
        const map = [...upFront(`map-jr-gl${build}.js`)].find(f => /^map-jr-gl-map-/.test(f))!;
        const read = [...code(map).matchAll(/import\(["'`]\.\/map-jr-gl-engine-entry-[\w-]{8}\.js["'`]\)(?:\.then\((\w+|\$)=>\1\.([\w$]+)\))?/g)].map(m => m[2]);
        assert.ok(read.length >= 1 && new Set(read).size === 1, `${map} reads ${[...new Set(read)].join(', ')} of the engine`);
    }
});

test('no file loads the helper of the bundler for the exports of a chunk', () => {
    assert.deepEqual(readdirSync('dist').filter(f => f.includes('rolldown-runtime')), []);
});

test('the source maps name files that exist, also for a file that the build copies', () => {
    for (const f of readdirSync('dist').filter(f => /^map-jr-gl-.*\.js\.map$/.test(f))) for (const s of JSON.parse(readFileSync('dist/' + f, 'utf8')).sources as string[]) if (s.startsWith('../src/')) assert.ok(existsSync('dist/' + s), `${f}: ${s}`);
});

test('the engine of the page has no code that only a worker runs, and the worker file has none of the page', () => {
    const engines = readdirSync('dist').filter(f => /^map-jr-gl-engine-entry-[\w-]{8}\.js$/.test(f));
    for (const f of engines) assert.doesNotMatch(readFileSync('dist/' + f, 'utf8'), /typeof document|fenceSync|convertToBlob/, f);
    const worker = readFileSync('dist/map-jr-gl-worker.js', 'utf8');
    assert.doesNotMatch(worker, /\bdocument\.|typeof document/);
    assert.match(worker, /fenceSync/);
    assert.match(worker, /convertToBlob/);
});
