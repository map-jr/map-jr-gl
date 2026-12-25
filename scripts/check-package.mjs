// Checks the package as npm would publish it. Run after a build (`pnpm build` or `node build.mjs`): pnpm test:package
//
//   1. Packs the tarball with `pnpm pack` and runs `publint` and `arethetypeswrong` (with node10 resolution) on it. A warning of publint is a
//      failure.
//   2. Each file that `exports`, `module` and `types` of package.json name is in the tarball.
//   3. No image of docs/images is in the tarball, and each image of the README has an absolute URL: npm shows the
//      README without the images of the repository.
//   4. Each built file that names a source map has that map in the tarball, and the map points at the right lines of
//      src/: each string of ten or more plain characters in a built file is looked up through the map, and the text
//      must be on that line of the source file.
//   5. An application (test/consumer) that has the tarball in its node_modules builds with Vite in production mode,
//      and its client build does not contain the server renderer.
//   6. A page of test/consumer that only imports the element entry, built with esbuild and with Vite, defines <map-jr>
//      (in Node with a stub customElements; test/loading.mjs opens the pages in a browser).
//   7. A file that imports the entries compiles with `skipLibCheck: false` in a folder outside the repository, where no
//      dependency of the repository can be found (#5347).
import {execFileSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {SourceMap} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {srcBase} from './src-files.mjs';

const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, '.cache/package'), failures = [];
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
// (On Windows, pnpm is a script that only a shell can start.)
const run = (command, args) => execFileSync(command, args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32'});

rmSync(out, {recursive: true, force: true});
mkdirSync(out, {recursive: true});
const tarball = path.join(out, 'package.tgz');
run('pnpm', ['pack', '--out', tarball]);
// (Each path in the tarball starts with `package/`.)
const packed = new Set(run('tar', ['-tzf', tarball]).split('\n').filter(Boolean).map(f => f.replace(/^package\//, '')));

try { console.log(run('pnpm', ['exec', 'publint', 'run', tarball, '--strict']).trim()); } catch { failures.push('publint reports a fault in the tarball (see its output above)'); }
// (The package has ES modules only, so a require() call that finds an ES module is not a fault. The check keeps node10,
// the resolution of `"moduleResolution": "node"`, which reads `typesVersions` of package.json for the subpaths.)
try { run('pnpm', ['exec', 'attw', tarball, '--ignore-rules', 'cjs-resolves-to-esm', '--format', 'ascii', '--no-emoji']); console.log('ok    arethetypeswrong finds the types of each entry, also under "moduleResolution": "node"'); } catch (e) { console.log(e.stdout ?? ''); failures.push('arethetypeswrong reports a fault in the types of the tarball (see its output above)'); }

// 5. An application that installs the tarball: test/consumer, built with Vite in production mode. The package has no
//    dependencies of its own, so unpacking the tarball into node_modules of the application is what an install does,
//    and it needs no network. An import that does not resolve, or a name that an entry does not export, fails the build.
{
    const app = path.join(out, 'consumer'), installed = path.join(app, 'node_modules', ...pkg.name.split('/'));
    cpSync(path.join(root, 'test/consumer'), app, {recursive: true});
    mkdirSync(installed, {recursive: true});
    run('tar', ['-xzf', tarball, '-C', installed, '--strip-components=1']);
    try {
        const {build} = await import('vite');
        const result = await build({root: app, configFile: false, logLevel: 'error', mode: 'production', build: {outDir: path.join(app, 'dist'), emptyOutDir: true}});
        const chunks = [result].flat().flatMap(r => r.output).filter(o => o.type === 'chunk'), code = chunks.map(o => o.code).join('\n');
        // (The Vue adapter loads the server renderer only on a server: a client build must not emit it as a chunk.)
        const serverChunk = chunks.find(o => Object.keys(o.modules).some(m => /[\\/]dist[\\/]server\.js$/.test(m)));
        if (serverChunk) failures.push(`the client build of test/consumer emits the server renderer as ${serverChunk.fileName}: the Vue adapter must import it only on a server`);
        // (The built application contains the library, not a reference to a file outside it, and it is the production build.)
        if (!code.includes('[map-jr-gl]')) failures.push('the application of test/consumer builds, but its files do not contain the library');
        else if (/map-jr-gl-mistakes/.test(code)) failures.push('the application of test/consumer got the development build of the library in a production build');
        else console.log(`ok    test/consumer imports ${pkg.name}, ${pkg.name}/maplibre-compat and ${pkg.name}/vue from the tarball and builds with Vite (${(code.length / 1024).toFixed(0)} KB of scripts)`);
    } catch (e) { failures.push(`the application of test/consumer does not build against the tarball: ${String(e.message ?? e).split('\n').slice(0, 3).join(' ')}`); }
}

// 6. A page that only imports `${pkg.name}/element`, for its side effect, built with esbuild and with Vite, keeps the
//    definition of the element ("sideEffects" of package.json must name the files of the element, or a bundler drops
//    the import, #1256). The entry script of each build runs in Node with a stub `customElements`; test/loading.mjs
//    opens the same pages in a browser.
{
    const installed = path.join(out, 'consumer', 'node_modules', ...pkg.name.split('/'));
    try {
        const {buildElementPages} = await import('../test/consumer/build-element.mjs');
        for (const [name, dir] of Object.entries(await buildElementPages(installed, path.join(out, 'element')))) {
            // (A build that dropped the import has no script at all.)
            const entry = /<script[^>]*src="\.\/([^"]+)"/.exec(readFileSync(path.join(dir, 'element.html'), 'utf8'))?.[1];
            const defined = [], g = globalThis, saved = {};
            const stubs = {HTMLElement: class {}, customElements: {get: n => defined.includes(n) ? class {} : undefined, define: n => defined.push(n)}};
            for (const k of Object.keys(stubs)) { saved[k] = Object.getOwnPropertyDescriptor(g, k); g[k] = stubs[k]; }
            if (entry) try { await import(pathToFileURL(path.join(dir, entry)).href); }
            catch (e) { failures.push(`the build with ${name} of test/consumer/element.html does not run in Node with a stub customElements: ${e.message}`); }
            finally { for (const k of Object.keys(stubs)) if (saved[k]) Object.defineProperty(g, k, saved[k]); else delete g[k]; }
            if (!defined.includes('map-jr')) failures.push(`a page that only imports ${pkg.name}/element, built with ${name}, does not define <map-jr>: "sideEffects" of package.json must name the built files of the element`);
            else console.log(`ok    a page that only imports ${pkg.name}/element, built with ${name}, defines <map-jr>`);
        }
    } catch (e) { failures.push(`the page test/consumer/element.html does not build against the tarball: ${String(e.message ?? e).split('\n').slice(0, 3).join(' ')}`); }
}

// 7. The type declarations import nothing that an application does not have. (In .cache, TypeScript would find the
//    node_modules of the repository. The entries for Vue, React and Nuxt need the types of the framework.)
{
    const app = mkdtempSync(path.join(os.tmpdir(), 'map-jr-gl-types-')), installed = path.join(app, 'node_modules', ...pkg.name.split('/'));
    const entries = ['', '/maplibre-compat', '/controls', '/svelte', '/element', '/standalone', '/server', '/worker'];
    try {
        mkdirSync(installed, {recursive: true});
        run('tar', ['-xzf', tarball, '-C', installed, '--strip-components=1']);
        writeFileSync(path.join(app, 'app.ts'), entries.map((e, i) => `export * as entry${i} from '${pkg.name}${e}';\n`).join(''));
        writeFileSync(path.join(app, 'tsconfig.json'), JSON.stringify({compilerOptions: {target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', strict: true, noEmit: true, skipLibCheck: false, lib: ['ES2023', 'DOM', 'DOM.Iterable'], types: []}, files: ['app.ts']}));
        run(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', app]);
        console.log(`ok    the types of ${entries.length} entries compile with skipLibCheck: false outside the repository`);
    } catch (e) { failures.push(`the types of the tarball do not compile with skipLibCheck: false outside the repository: ${String(e.stdout || e.message).trim().split('\n').slice(0, 3).join(' ')}`); }
    finally { rmSync(app, {recursive: true, force: true}); }
}

const named = new Map();
const collect = (value, where) => { if (typeof value === 'string') named.set(value.replace(/^\.\//, ''), where); else for (const [k, v] of Object.entries(value ?? {})) collect(v, `${where} > ${k}`); };
collect(pkg.exports, 'exports'); collect(pkg.module, 'module'); collect(pkg.types, 'types');
// (A pattern export, such as `./worker-*` for the parts of the worker, names at least one file of the tarball.)
const inTarball = file => file.includes('*') ? [...packed].some(f => new RegExp('^' + file.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]+') + '$').test(f)) : packed.has(file);
for (const [file, where] of named) if (!inTarball(file)) failures.push(`${where} names ${file}, which is not in the tarball`);
for (const [key, value] of Object.entries(pkg.exports)) if (key !== './package.json' && !value?.types) failures.push(`exports > ${key} has no "types"`);

const images = [...packed].filter(f => f.startsWith('docs/images/') || /\.(jpe?g|png|gif|webp|avif)$/i.test(f));
if (images.length) failures.push(`the tarball has ${images.length} images (${images[0]}): leave them out with "files" in package.json`);
for (const m of readFileSync(path.join(root, 'README.md'), 'utf8').matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)|<img\b[^>]*?\bsrc=["']?([^"'\s>]+)/g)) {
    const url = m[1] ?? m[2];
    if (!/^https:\/\//.test(url)) failures.push(`README.md shows the image ${url} by a relative path, which npm cannot show: write https://raw.githubusercontent.com/map-jr/map-jr-gl/main/${url.replace(/^\.\//, '')}`);
}

let messages = 0, maps = 0;
for (const file of [...packed].filter(f => /^dist\/[^/]+\.js$/.test(f))) {
    const code = readFileSync(path.join(root, file), 'utf8'), url = /\n\/\/# sourceMappingURL=(\S+)\s*$/.exec(code)?.[1];
    // (A built file that only passes the exports of other files on has no map.)
    if (!url) { if (code.length > 2000) failures.push(`${file} names no source map`); continue; }
    const mapFile = path.posix.join(path.posix.dirname(file), url);
    if (!packed.has(mapFile)) { failures.push(`${file} names ${url}, which is not in the tarball`); continue; }
    const map = new SourceMap(JSON.parse(readFileSync(path.join(root, mapFile), 'utf8'))), lines = code.split('\n'), sources = new Map();
    maps++;
    lines.forEach((line, i) => {
        for (const m of line.matchAll(/(?<!\\)(["`])([A-Za-z][\w -]{9,})\1/g)) {
            const entry = map.findEntry(i, m.index);
            if (!entry.originalSource) { failures.push(`${mapFile} has no entry for the string "${m[2]}" of ${file}`); continue; }
            const source = path.resolve(root, path.dirname(mapFile), entry.originalSource.replace(/^file:\/\//, ''));
            // (Only the files of the library, in src/ or a subfolder of it: the build changes nothing in the files of a dependency.)
            if (!srcBase(source)) continue;
            if (!sources.has(source)) sources.set(source, readFileSync(source, 'utf8').split('\n'));
            // (The minifier copies the value of a constant to where another file uses it. Such a string is not in the file.)
            if (!sources.get(source).some(l => l.includes(m[2]))) continue;
            // (A standalone file has the worker file in one string, which the map puts where src/page/loader.ts uses
            // __WORKER_SRC__. The strings in it are checked with the map of the worker file.)
            if (sources.get(source)[entry.originalLine]?.includes('__WORKER_SRC__')) continue;
            messages++;
            if (!sources.get(source)[entry.originalLine]?.includes(m[2])) failures.push(`${mapFile} puts the string "${m[2]}" of ${file} at ${path.relative(root, source)}:${entry.originalLine + 1}, and it is not there`);
        }
    });
}
if (!messages) failures.push('no string was found in the built files, so the source maps were not checked');

if (failures.length) { console.error('FAIL  the package is not ready to publish:\n' + failures.map(f => '  - ' + f).join('\n')); process.exit(1); }
console.log(`ok    the tarball has ${packed.size} files in ${(statSync(tarball).size / 1024).toFixed(0)} KB: ${named.size} files that package.json names, and ${maps} source maps, which place ${messages} strings on their lines of src/`);
