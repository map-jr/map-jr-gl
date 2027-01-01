// Builds the library with Vite. Run with: pnpm build   (add --sizes for a size report of partial imports)
import {build, parseAst} from 'vite';
import {gzipSync, brotliCompressSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import MagicString from 'magic-string';
import {privateNames, shortenPrivateNames} from './scripts/private-names.mjs';
import {minifyShaders} from './scripts/minify-shaders.mjs';
import {specNames} from './scripts/spec-names.mjs';
import {minifyControlCss} from './scripts/minify-css.mjs';
import {inlineGlConstants} from './scripts/gl-constants.mjs';
import {removedReads} from './scripts/server-reads.mjs';
import {aliasGlobals, globalsModule, GLOBALS_MODULE} from './scripts/global-names.mjs';
import {messageCodes, workerMessageCodes, errorCodes, developmentTexts} from './scripts/message-codes.mjs';
import {srcBase, srcPath} from './scripts/src-files.mjs';
import {compactAll, propertyNames, shaderWords} from './scripts/compact.mjs';
import {partImportEdits, shortenWorkerExports, workerExportNames} from './scripts/worker-exports.mjs';

// The public members of the classes of MapLibre GL JS, read from its type declarations. The development build of the
// entry maplibre-compat warns when code reads one of them that the class of this library does not have (see
// `watchMembers` in src/page/mistakes.ts). They go into src/page/maplibre-members.ts, a file in git that this build rewrites when
// the version of maplibre-gl changes them, so that each name in the built file has a line of src/ in the source map.
const maplibreMembers = (() => {
    const text = readFileSync(createRequire(import.meta.url).resolve('maplibre-gl/dist/maplibre-gl.d.ts'), 'utf8');
    const members = cls => {
        const start = text.search(new RegExp(`^(export )?declare (abstract )?class ${cls.replace('$', '\\$')}\\b`, 'm'));
        if (start < 0) throw new Error(`build.mjs: maplibre-gl.d.ts has no class ${cls}.`);
        const body = text.slice(start, text.indexOf('\n}', start)), names = new Set();
        for (const m of body.matchAll(/^ {2}(?:(private|protected|static) )?(?:readonly )?(?:get |set )?([a-zA-Z]\w*)\??(?:<[^(]*>)?[(:]/gm)) if (!m[1] && m[2] !== 'constructor') names.add(m[2]);
        return [...names];
    };
    const evented = members('Evented'), out = {Map: [...new Set([...members('Map$1'), ...members('Camera'), ...evented])]};
    for (const c of ['Marker', 'Popup', 'GeolocateControl', 'FullscreenControl']) out[c] = [...new Set([...members(c), ...evented])];
    for (const c of ['NavigationControl', 'ScaleControl', 'AttributionControl', 'TerrainControl', 'LogoControl', 'GlobeControl']) out[c] = members(c);
    return out;
})();
{
    const text = '// Written by build.mjs from the type declarations of maplibre-gl: the public members of its classes. Do not edit.\n' +
        '// (One string for each class, so that no string is the name of a member: scripts/private-names.mjs rejects that.)\n' +
        'export const maplibreMembers: Record<string, string> = {\n' + Object.entries(maplibreMembers).map(([c, n]) => `    ${c}: '${n.join(' ')}',\n`).join('') + '};\n';
    const file = 'src/' + (srcPath('maplibre-members.ts') ?? 'maplibre-members.ts');
    let old = ''; try { old = readFileSync(file, 'utf8'); } catch { /* the first build */ }
    if (old !== text) writeFileSync(file, text);
}
const privates = shortenPrivateNames();
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
// The version of MapLibre GL JS that the entry maplibre-compat follows: the one that the conformance tools compare with (#5405).
const maplibreVersion = JSON.parse(readFileSync('node_modules/maplibre-gl/package.json', 'utf8')).version;
// (COMPILE_HINTS: see where the built files get the hint, after the builds.)
if (process.env.COMPILE_HINTS && process.env.COMPILE_HINTS !== 'page') throw new Error(`[map-jr-gl] build.mjs: COMPILE_HINTS="${process.env.COMPILE_HINTS}" is not known. Write COMPILE_HINTS=page, or leave it unset.`);
/** The result of a plugin that changed `code` through `edited`, with the source map of the change. */
const withMap = (edited, id) => ({code: edited.toString(), map: edited.generateMap({source: id, hires: true})});

rmSync('dist', {recursive: true, force: true});
mkdirSync('dist', {recursive: true});

/**
 * Makes the shader programs smaller: the GLSL in src/engine/gl.ts, src/engine/terrain.ts, src/geo/globe.ts, src/geo/space.ts, src/engine/sky.ts, src/engine/layers-more.ts and src/engine/debug-draw.ts keeps its comments and layout
 * in the source, but the built files do not need them. Whitespace and comments go, a number loses the zeros it does not
 * need (`1.0` is `1.`), and declarations of one type that follow each other become one (`uniform vec4 a,b;`), so the
 * programs stay the same (scripts/minify-shaders.mjs).
 */
const shaders = {
    name: 'minify-shaders',
    transform(code, id) {
        if (!/^(gl|terrain|globe|space|sky|layers-more|debug-draw)\.ts$/.test(srcBase(id))) return null;
        const edited = new MagicString(code);
        for (const [start, end, text] of minifyShaders(code)) edited.overwrite(start, end, text);
        return withMap(edited, id);
    },
};

/** The names of the properties in `SPEC` of src/style/style.ts leave out their layer type, which the module puts back when it loads (scripts/spec-names.mjs). */
const specNamesPlugin = {
    name: 'spec-names',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'style.ts') return null;
        const edited = new MagicString(code);
        for (const [start, end, text] of specNames(code)) if (start === end) edited.appendLeft(start, text); else if (!text) edited.remove(start, end); else edited.overwrite(start, end, text);
        return withMap(edited, id);
    },
};

/** For the page scripts: the style sheets of src/controls/controls.ts and src/controls/glass-css.ts lose their line breaks (scripts/minify-css.mjs). */
const controlCss = {
    name: 'minify-css',
    enforce: 'pre',
    transform(code, id) {
        if (!/^(controls|glass-css)\.ts$/.test(srcBase(id))) return null;
        const edited = new MagicString(code);
        for (const [start, end, text] of minifyControlCss(code)) edited.overwrite(start, end, text);
        return withMap(edited, id);
    },
};

/** Puts the number of each WebGL constant in place of its read from the context (`gl.TEXTURE_2D` becomes `3553`). */
const glConstants = {
    name: 'gl-constants',
    transform(code, id) {
        if (!srcBase(id)?.endsWith('.ts')) return null;
        // (The standalone builds put the source of the built worker into src/page/loader.ts as one line (`workerConst` below). It is minified code, where a variable can be named `gl`: its line is not scanned.)
        const edits = inlineGlConstants(srcBase(id) === 'loader.ts' ? code.replace(/^(const|var|let) __WORKER_SRC__\b.*$/m, m => ' '.repeat(m.length)) : code);
        if (!edits.length) return null;
        const edited = new MagicString(code);
        for (const [start, end, text] of edits) edited.overwrite(start, end, text);
        return withMap(edited, id);
    },
};

/**
 * For the worker file: each read of a member of `Math` or of `Array.isArray` (`Math.floor`) becomes a name that one module
 * exports, which the minifier shortens to one or two letters (scripts/global-names.mjs). The worker has about 900 of
 * them. The page scripts have few, and there the module would cost more than it saves.
 */
const globalNames = {
    name: 'global-names',
    resolveId: id => id === GLOBALS_MODULE ? id : null,
    load: id => id === GLOBALS_MODULE ? globalsModule() : null,
    transform(code, id) {
        // (And the decoder of MapLibre Tiles, which the server renderer and the worker inside the standalone files contain; #1436.
        // And earcut, whose file src/earcut.js the pattern of src/ took in before src/ had subfolders, #104.)
        if (!/\.[jt]s$/.test(srcBase(id)) && !/\/@maplibre\/mlt\/dist\/.+\.js$|\/@mapbox\/point-geometry\/index\.js$|\/earcut\/src\/earcut\.js$/.test(id)) return null;
        const {edits, import: line} = aliasGlobals(code, id);
        if (!edits.length) return null;
        const edited = new MagicString(code);
        for (const [start, end, text] of edits) edited.overwrite(start, end, text);
        return withMap(edited.append(line), id);
    },
};

/**
 * The engine and its text run in a worker, which has no `document`, or on the page, and one file has the code for both. Each
 * built file is for one of the two, so `typeof document` becomes its value there, and the minifier takes the code for the
 * other thread out. (The server renderer and the page script, which an application also loads in Node, keep the question.)
 */
const engineThread = worker => ({
    name: 'engine-thread',
    transform(code, id) {
        if (!(worker ? /\/src\/.+\.ts$/ : /\/src\/((engine|labels)\/[\w-]+|tiles\/tiles)\.ts$/).test(id) || !code.includes('typeof document')) return null;
        const edited = new MagicString(code);
        for (const m of code.matchAll(/\btypeof document\b/g)) edited.overwrite(m.index, m.index + m[0].length, worker ? "'undefined'" : "'object'");
        return withMap(edited, id);
    },
});
/**
 * The same for two chunks of the page that read a member of `Math` often: the engine for main-thread rendering, and the
 * globe. Each has the names of its own, so that no chunk imports another for them. (In the page script it saves nothing
 * after scripts/compact.mjs, #2861.)
 */
const chunkGlobals = {
    name: 'chunk-globals',
    renderChunk(code, chunk) {
        if (!['engine-entry', 'globe'].includes(chunk.name)) return null;
        const {edits, declaration} = aliasGlobals(code, chunk.fileName, 3);
        const edited = new MagicString(code);
        for (const [start, end, text] of edits) edited.overwrite(start, end, text);
        // (After the imports: the minifier gives names in the order of the file, and the local names of the functions need the single letters.)
        const at = Math.max(0, ...parseAst(code).body.filter(n => n.type === 'ImportDeclaration').map(n => n.end));
        return withMap(edited.appendLeft(at, `\n${declaration}\n`), chunk.fileName);
    },
};

/**
 * For a built file that contains everything (the worker, the server renderer): the style resolver loads the PMTiles
 * reader on demand, which is correct for the page script only. Here the reader is in the file anyway, so the import
 * becomes a normal one and the code that loads a module on demand is not needed.
 */
const allInOne = {
    name: 'all-in-one',
    enforce: 'pre',
    transform(code, id) {
        // (The parts of the worker, src/engine/parts.ts, are imported in the same way.)
        if (srcBase(id) === 'parts.ts') {
            const edited = new MagicString(code);
            for (const m of code.matchAll(partImport)) {
                const name = 'part_' + m[2].replace(/-/g, '_'); // (a file name can have a hyphen: layers-more.ts)
                edited.overwrite(m.index, m.index + m[0].length, `Promise.resolve(${name})`).append(`\nimport * as ${name} from '${m[1]}${m[2]}.ts';\n`);
            }
            return withMap(edited, id);
        }
        const lazy = /await import\('((?:\.\.?\/)+(?:[\w-]+\/)*pmtiles-info\.ts)'\)/.exec(code);
        if (srcBase(id) !== 'resolve.ts' || !lazy) return null;
        const edited = new MagicString(code);
        edited.overwrite(lazy.index, lazy.index + lazy[0].length, 'pmtilesInfo').append(`\nimport * as pmtilesInfo from '${lazy[1]}';\n`);
        return withMap(edited, id);
    },
};

/**
 * The parts of the worker that load on demand (#79): each line `name: () => import('./file.ts')` of src/engine/parts.ts is a
 * file `map-jr-gl-worker-<name>.js` of its own. The worker file does not contain them: the worker loads one from the
 * URL that the page sends (`fromUrl` in src/worker.ts). A part file is a classic script that sets the global
 * `MapJrPart`, and the modules that the part imports are read from `MapJrWorker`, the global of the worker file, so
 * that their code is not in two files (the exports of src/worker.ts).
 */
// (A part can be in another folder of src/ than src/engine/parts.ts: the first group is the folder, as the import writes it, and the second the file name, #104.)
const partImport = /(?<=\(\) => )import\('((?:\.\.?\/)+(?:[\w-]+\/)*)([\w-]+)\.ts'\)/g;
// The modules that only a part imports are in the file of that part, and not read from `MapJrWorker`: the part `dem`
// is the contour lines and 3D terrain (src/engine/dem.ts, #1849), the part `query` has the queries of the tiles (src/tiles/query.ts, #2342; src/tiles/query-buildings.ts, #5236),
// the part `crs` has the projection of a CRS of `addProjection` (src/geo/crs.ts, #1729), the part `layers` has the lights of
// a hillshade layer (src/style/hillshade-lights.ts, which the server renderer also imports, #3210), the part `reproject` has `flatOf` (src/geo/flat-of.ts, which the page also loads on its own), and the part `space` has the
// catalog of the real stars (src/geo/bright-stars.ts, #4108). The part `sky` has `skyHorizon` (src/geo/sky-horizon.ts, which the server renderer also imports, #5211), and the part `raised` has `withRaised` (src/geo/raised-tiles.ts, which the server renderer also imports, #6025).
// A package is in the file of the part that imports it: the decoder of MapLibre Tiles (`@maplibre/mlt`) is in the part `mlt` (#1436).
// The small functions of src/tiles/requests.ts that a part uses (`withCode`, which the plugin `errorCodes` adds to each coded
// `new Error`, and the functions of the messages) are copied into the part too: the worker file need not export them,
// and the module has no state that two copies could split (#2596).
const partOwn = /(^\.\.?|\/src)\/(?:(?:\.\.|[\w-]+)\/)*(contour|terrain|query|query-buildings|query-screen|crs|requests|flat-of|hillshade-lights|bright-stars|sky-horizon|raised-tiles)\.ts$|^@maplibre\/mlt\b|[\\/]node_modules[\\/]/;
const partsFile = 'src/' + srcPath('parts.ts');
const workerParts = [...readFileSync(partsFile, 'utf8').matchAll(/^ {4}(\w+): \(\) => import\('((?:\.\.?\/)+(?:[\w-]+\/)*[\w-]+\.ts)'\),$/gm)]
    .map(m => ({name: m[1], entry: path.posix.join(path.posix.dirname(partsFile), m[2])}));
if (!workerParts.length) throw new Error('build.mjs: src/engine/parts.ts has no parts.');
/**
 * The page never loads the part `colors` (a thread of the page asks its own canvas for a color name, and only a tile
 * worker without `OffscreenCanvas` loads the table, #72): without this, the page build writes a chunk for it that no
 * code calls. The line `colors: () => import(...)` of src/engine/parts.ts stays as it is for `workerParts` above.
 */
const noColorsOnPage = {
    name: 'no-colors-on-page',
    enforce: 'pre',
    transform(code, id) {
        const line = /colors: \(\) => import\('(?:\.\.?\/)+(?:[\w-]+\/)*color-names\.ts'\)/.exec(code);
        if (srcBase(id) !== 'parts.ts' || !line) return null;
        const edited = new MagicString(code);
        return withMap(edited.overwrite(line.index, line.index + line[0].length, 'colors: () => Promise.reject()'), id);
    },
};
/**
 * Puts the names of the files that the chunk of the engine for main-thread rendering imports into the page script, which
 * loads them at the same time as that chunk (see `engineFiles` in src/page/map.ts). The first name is that of the page script.
 */
const engineFiles = {
    name: 'engine-files',
    renderChunk(code, chunk, options, {chunks}) {
        const at = /(["'`])ENGINE_FILES\1/.exec(code);
        if (!at) return null;
        const engine = Object.values(chunks).find(c => c.name === 'engine-entry'), files = new Set(), add = c => { for (const f of c?.imports ?? []) if (f !== chunk.fileName && !chunk.imports.includes(f) && !files.has(f) && chunks[f]?.name !== 'rolldown-runtime') { files.add(f); add(chunks[f]); } };
        add(engine);
        if (!files.size) throw new Error('build.mjs: the engine for main-thread rendering imports no file, so src/page/map.ts needs no `engineFiles`.');
        const edited = new MagicString(code);
        return withMap(edited.overwrite(at.index, at.index + at[0].length, [chunk.fileName, ...files].map(f => JSON.stringify(f)).join()), chunk.fileName);
    },
};
const splitParts = {
    name: 'worker-parts',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'parts.ts') return null;
        const edited = new MagicString(code);
        // (The table of the parts goes: the worker loads a part from its URL, see `fromUrl` of src/worker.ts, and before the page has sent the URLs it has only this error.)
        const table = /^const loaders\b[^]*?^};$/m.exec(code), use = code.indexOf('loaders[name]()');
        if (!table || use < 0) throw new Error(`build.mjs: ${partsFile} has no table "loaders" that "loaders[name]()" reads.`);
        edited.remove(table.index, table.index + table[0].length);
        edited.overwrite(use, use + 'loaders[name]()'.length, 'Promise.reject(Error(`[map-jr-gl] The page sent no URL for the part ${name} of the worker.`))');
        return withMap(edited, id);
    },
};

/**
 * Vite puts a helper around each `import()` that loads the CSS files and the other chunks of the imported file first.
 * The library has no CSS files, and a chunk imports what it needs itself, so the helper is replaced by a plain call.
 */
// `import.meta.env.SSR` in src/vue.ts is for the bundler of the application, which writes `false` there in a client
// build and so drops the import of the server renderer. This build would replace it itself, so it reaches the minifier
// under a name of the same length (so that the source maps stay right) and is written back into the built file.
const keepEnv = {
    name: 'keep-import-meta-env',
    enforce: 'pre',
    transform: (code, id) => ['vue.ts', 'nuxt-image.ts'].includes(srcBase(id)) ? {code: code.replaceAll('import.meta.env', '__IMPORT_META__'), map: null} : null,
    renderChunk: code => code.includes('__IMPORT_META__') ? {code: code.replaceAll('__IMPORT_META__', 'import.meta.env'), map: null} : null,
};
const noPreload = {
    name: 'no-preload-helper',
    enforce: 'pre',
    load: id => id === '\0vite/preload-helper.js' ? 'export const __vitePreload = load => load();' : null,
    // Each chunk gets its own copy of that call, which the minifier removes. Otherwise a chunk with an `import()`
    // imports the chunk that holds the helper (the map) only for the helper (#160).
    renderChunk: code => {
        const own = code.replace(/\bimport\s*\{([^}]*)\}\s*from\s*("[^"]*");?/g, (all, names, from) => {
            const list = names.split(','), rest = list.filter(n => !/(^|\bas\s+)__vitePreload$/.test(n.trim()));
            if (rest.length === list.length) return all;
            return (rest.some(n => n.trim()) ? `import {${rest.join(',')}} from ${from};` : '') + 'const __vitePreload = load => load();';
        });
        return own === code ? null : {code: own, map: null};
    },
};

/**
 * A chunk that a file loads with `import()`, and that another chunk imports too, gives its exports as an object, which the
 * bundler makes with a helper in a file of its own. That file is one more request before the engine for main-thread
 * rendering starts, so each such chunk (the engine and exact-pixels) gets a helper of its own, and the file goes (#2861).
 */
const ownHelper = {
    name: 'own-export-helper',
    renderChunk: code => {
        const own = code.replace(/\bimport\s*\{\s*\w+ as (\w+)\s*\}\s*from\s*"\.\/map-jr-gl-rolldown-runtime-[^"]+";?/, (all, name) =>
            `const ${name} = all => { const o = {}; for (const k in all) Object.defineProperty(o, k, {get: all[k], enumerable: true}); return o; };`);
        return own === code ? null : {code: own, map: null};
    },
    generateBundle(_, bundle) {
        for (const chunk of Object.values(bundle)) if (chunk.name === 'rolldown-runtime') {
            const user = Object.values(bundle).find(c => c !== chunk && c.code?.includes(chunk.fileName));
            if (user) throw new Error(`build.mjs: dist/${user.fileName} imports the helper of the bundler, dist/${chunk.fileName}. Check the plugin own-export-helper.`);
            delete bundle[chunk.fileName];
        }
    },
};

/**
 * A chunk imports every chunk that it needs at start, also those that it reaches only through another chunk. Otherwise
 * the browser finds them one level at a time: the entry, then the host and the map, then the runtime of the bundler, a
 * serial round of requests for each level (#325). Rollup does this itself (`hoistTransitiveImports`); Rolldown does not.
 * The imports go at the end of the file, so that the source map stays right. A chunk that loads on demand is not in
 * `imports`, so it is not added.
 */
const hoistImports = {
    name: 'hoist-transitive-imports',
    generateBundle(_, bundle) {
        const all = (name, seen = new Set()) => {
            // (Only an import that the code still has: no-preload-helper removes the import of the helper after Rolldown listed it.)
            for (const dep of bundle[name]?.imports ?? []) if (!seen.has(dep) && bundle[dep] && bundle[name].code.includes('./' + dep)) { seen.add(dep); all(dep, seen); }
            return seen;
        };
        for (const chunk of Object.values(bundle)) {
            if (chunk.type !== 'chunk') continue;
            const extra = [...all(chunk.fileName)].filter(dep => !chunk.imports.includes(dep));
            if (!extra.length) continue;
            // (Before the line that names the source map, which stays the last line.)
            const add = extra.map(dep => `import"./${dep}";`).join('') + '\n', at = chunk.code.lastIndexOf('\n//# sourceMappingURL=');
            chunk.code = at < 0 ? chunk.code + '\n' + add : chunk.code.slice(0, at + 1) + add + chunk.code.slice(at + 1);
        }
    },
};

/**
 * One Vite build. Everything is written to dist/ next to what earlier builds put there. Each built file gets a source
 * map beside it (`<file>.map`) and a last line that names the map. A browser fetches the map only when its developer
 * tools are open.
 */
const run = (options, define = {__WORKER_SRC__: '""'}, plugins = [], names = privates) => build({
    configFile: false, logLevel: 'warn', define: {__DEV__: 'false', __VERSION__: JSON.stringify(pkg.version), __MAPLIBRE_VERSION__: JSON.stringify(maplibreVersion), ...define}, plugins: [errorCodes, specNamesPlugin, shaders, glConstants, names, noPreload, keepEnv, ownHelper, hoistImports, ...plugins],
    build: {target: 'es2022', minify: true, sourcemap: true, emptyOutDir: false, outDir: 'dist', copyPublicDir: false, reportCompressedSize: false, modulePreload: false, ...options},
});

/** A file and every chunk it imports statically (dynamic imports are fetched later, if ever). */
const withStaticImports = (name, read, seen = new Set()) => {
    if (seen.has(name)) return seen;
    seen.add(name);
    for (const m of read(name).matchAll(/(?:from|import)\s*["']\.\/([^"']+)["']/g)) if (!new RegExp(`import\\(\\s*["']\\./${m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(read(name))) withStaticImports(m[1], read, seen);
    return seen;
};
const fromDist = name => readFileSync('dist/' + name, 'utf8');

// The worker: tile parsing, and the whole rendering engine when a map renders off the main thread. A classic script,
// so it can be started from a blob or another origin.
// The copy of the worker inside a standalone file contains its parts. It starts from a blob, which has no file beside
// it: the line that names the source map goes. (It is built into a folder of its own, and only its text is used.)
// (The globals MapJrWorker and MapJrPart are plain objects: nothing reads their Symbol.toStringTag, so the files do not set it.)
// (Each file also sets its global on `globalThis`: Parcel wraps a file that it copies in a function, where `var MapJrWorker` is not global, #1868.)
const workerLib = {entry: 'src/worker.ts', formats: ['iife'], name: 'MapJrWorker', fileName: () => 'map-jr-gl-worker.js'}, plain = {generatedCode: {symbols: false}};
const global = (name, extra = '') => ({...plain, footer: `globalThis.${name}=${name};${extra}`});
await run({lib: workerLib, outDir: '.cache/worker-all-in-one', sourcemap: false, rollupOptions: {output: plain}}, undefined, [allInOne, globalNames, engineThread(true)]);
const workerSrc = readFileSync('.cache/worker-all-in-one/map-jr-gl-worker.js', 'utf8');
const workerExports = new Set();
// The exports of the worker file get short names, which each part reads (scripts/worker-exports.mjs, #4686).
const exportNames = workerExportNames();
const shortExports = {name: 'worker-export-names', enforce: 'pre', transform(code, id) {
    if (srcBase(id) !== 'worker.ts') return null;
    const edited = new MagicString(code);
    for (const [start, end, text] of shortenWorkerExports(code, exportNames)) edited.overwrite(start, end, text);
    return withMap(edited, id);
}};
// The `import()` of the worker file: for the scripts of `importScriptInWorkers` (src/geo/projection-handler.ts, #5473) and for the parts in
// Firefox (src/worker.ts, #5899). The line comes after the minifier, which removes the comments. They keep webpack and Vite from
// following the call. The URL is in a template, because the development server of Vite (5 to 8) adds an import statement, which a classic
// script cannot have, for any other expression (#5321).
const importLine = {name: 'import-in-workers', generateBundle(_, bundle) {
    for (const c of Object.values(bundle)) if (c.type === 'chunk') c.code = c.code.replace(/\n(?=\/\/# sourceMappingURL=)|$/, '\nglobalThis.MapJrImport=u=>import(/* webpackIgnore: true *//* @vite-ignore */`${u}`);\n');
}};
await run({lib: workerLib, rollupOptions: {output: global('MapJrWorker')}}, undefined, [splitParts, allInOne, globalNames, engineThread(true), workerMessageCodes, shortExports, {name: 'worker-exports', generateBundle(_, bundle) { for (const c of Object.values(bundle)) if (c.type === 'chunk') for (const n of c.exports) workerExports.add(n); }}, importLine]);
const shortImports = {name: 'worker-export-names', enforce: 'pre', transform(code, id) {
    if (!/^[\w-]+\.ts$/.test(srcBase(id))) return null;
    const edits = partImportEdits(code, id.replace(/.*\/src\//, 'src/'), source => /^\.\.?\/|\/src\/(?:[\w-]+\/)*[\w-]+\.ts$/.test(source) && !partOwn.test(source), exportNames);
    if (!edits.length) return null;
    const edited = new MagicString(code);
    for (const [start, end, text] of edits) edited.overwrite(start, end, text);
    return withMap(edited, id);
}};
// A part reads each name that it imports from the worker file (`MapJrWorker`). A name that the worker file does not export
// would be undefined there when the part runs, so the build stops (#2596).
const partImports = part => {
    const missing = [];
    // (After the other plugins, which can add imports: scripts/message-codes.mjs adds those of src/tiles/requests.ts.)
    return {name: 'part-imports', transform: {order: 'post', handler(code, id) {
        if (!/^[\w-]+\.ts$/.test(srcBase(id))) return null;
        for (const n of parseAst(code, {lang: 'ts'}).body) {
            if (n.type !== 'ImportDeclaration' || n.importKind === 'type' || !/^\.\.?\/|\/src\/(?:[\w-]+\/)*[\w-]+\.ts$/.test(n.source.value) || partOwn.test(n.source.value)) continue;
            for (const sp of n.specifiers) if (sp.type === 'ImportSpecifier' && sp.importKind !== 'type' && !workerExports.has(sp.imported.name)) missing.push(`"${sp.imported.name}" of ${n.source.value.replace(/.*\/src\//, './')} (in ${id.replace(/.*\/src\//, 'src/')})`);
        }
        return null;
    }}, buildEnd() {
        if (missing.length) throw new Error(`build.mjs: the part ${part} imports ${missing.join(', ')}, and src/worker.ts does not export it. Export each from src/worker.ts.`);
    }};
};
// (Of the parts, only the globe reads the members of `Math` so often that short names make its file smaller, #2861.)
for (const {name, entry} of workerParts) {
    await run({lib: {entry, formats: ['iife'], name: 'MapJrPart', fileName: () => `map-jr-gl-worker-${name}.js`},
        rollupOptions: {external: (id, importer) => !!importer && id !== GLOBALS_MODULE && !partOwn.test(id) && !/[\\/]node_modules[\\/]/.test(importer), output: {globals: () => 'MapJrWorker', ...global('MapJrPart', `MapJrPart.v=${JSON.stringify(pkg.version)};`)}}}, undefined, [...name === 'globe' ? [globalNames] : [], messageCodes, shortImports, partImports(name)]);
}

// The last step for the files that a map downloads: names and an order that gzip compresses better (scripts/compact.mjs,
// #2861). It runs on other threads while the builds below run, and its results replace the files after the
// development build, which compares its files with those of the production build. (COMPACT=0 leaves the step out, for
// a build that is looked at and not measured.)
// The private members of the worker file get new names too, without the `_` that they have on the page: no code of an
// application can reach an object of the worker. A name that a part of the worker reads keeps its name.
const readBuilt = name => ({name, code: fromDist(name), map: existsSync(`dist/${name}.map`) ? JSON.parse(fromDist(name + '.map')) : null});
const compacting = [], compactLater = (names, options) => { if (process.env.COMPACT !== '0') compacting.push({names, done: compactAll(names.map(n => ({...readBuilt(n), options: options?.(n)})))}); };
{
    const file = 'map-jr-gl-worker.js', parts = workerParts.map(p => `map-jr-gl-worker-${p.name}.js`), own = propertyNames(readBuilt(file).code);
    const others = new Set(parts.flatMap(p => [...propertyNames(readBuilt(p).code)])), members = new Set([...privateNames().values()].filter(n => own.has(n) && !others.has(n)));
    const taken = new Set([...others, ...[...own].filter(n => !members.has(n))]);
    // (A part puts its shaders together with those of the worker file, so the names that it has in them stay.)
    const words = parts.map(p => shaderWords(readBuilt(p).code)), foreign = Object.fromEntries(['all', 'props'].map(k => [k, new Set(words.flatMap(w => [...w[k]]))]));
    compactLater([file], () => ({members, taken, script: true, foreign}));
}

// The files of src/ that share a chunk. A group also takes what its files import, except what a group with a higher
// `priority` has, so the groups are in this order:
//   - the map and the styles of its controls, which are always loaded together: one file is smaller after gzip than two;
//   - a chunk of its own for each file that the engine shares with code of the page that loads without the engine (the
//     queries at once, `querySource` and `queryElevation`, the readers of PMTiles, the styles control, the exact pixels
//     of `addImage`). src/engine/parts.ts is in the chunk of src/tiles/tile-fetch.ts, because no page loads it alone;
//   - the engine for main-thread rendering, with all that only the engine and its parts use, in one file (#2861).
const chunkGroups = [
    {name: 'map', test: id => /^(map|controls|lnglat|markers|overlays)\.ts$/.test(srcBase(id)), priority: 3},
    {debugName: 'shared', name: id => /^(expr|style|value-index|mvt|parts|tile-fetch|elevation|exact-pixels)\.ts$/.test(srcBase(id)) ? srcBase(id).slice(0, -3).replace(/^parts$/, 'tile-fetch') : null, priority: 2},
    {name: 'engine-entry', test: id => srcBase(id) === 'engine-entry.ts', priority: 1},
];

// The default build. The page loads map-jr-gl.js, which is small; it finds map-jr-gl-worker.js beside itself, and the
// engine for main-thread rendering is a separate chunk that is only fetched if that path is taken.
const esm = (input, extra = {}) => ({
    rollupOptions: {input, external: ['vue', '@map-jr/map-jr-gl/vue', 'react', 'react-dom', '@nuxt/kit', '@map-jr/map-jr-gl/server', /^node:/, /^@takumi-rs\//, /^#/], preserveEntrySignatures: 'strict', output: {format: 'es', sourcemapPathTransform: f => f.replace(/\?\w+$/, ''), entryFileNames: '[name].js',
        // (A chunk of the files of the module for Nuxt, such as the hash of <MapJrImage>, keeps the prefix `nuxt-`, which the ceiling of scripts/size-check.mjs covers.)
        chunkFileNames: chunk => chunk.name.startsWith('nuxt-') ? '[name]-[hash].js' : 'map-jr-gl-[name]-[hash].js',
        ...(extra.codeSplitting === false ? {} : {codeSplitting: {groups: chunkGroups}}), ...extra}},
});
// Two entries in one build, so that they share their chunks: the main entry (the new API) and the entry that is a
// replacement for MapLibre GL JS.
// (The adapters for the frameworks are entries of the same build: they use the main entry's files. The framework itself is not in them.)
// (The classes of src/controls/controls-more.ts are an entry too, which no field of package.json names: the compat entry
// imports them, and src/control-specs.ts and src/page/host.ts load them with import(). A chunk that a file loads with import()
// gets a namespace object, which the bundler builds with a helper in a chunk of its own; the file of an entry has its
// exports and needs no helper, so the compat entry does not load that chunk up front, #2861.)
// (src/tile-query.ts, the standalone `querySource` and `queryElevation` of #4435, is an entry for the same reason: the main
// entry loads it with import(), and its file has its exports, so the page script needs no helper for a namespace object.)
const entries = {'map-jr-gl': 'src/index.ts', 'map-jr-gl-controls-more': 'src/controls/controls-more.ts', 'map-jr-gl-tile-query': 'src/tile-query.ts', 'map-jr-gl-maplibre-compat': 'src/maplibre-compat.ts', vue: 'src/vue.ts', react: 'src/react.ts', svelte: 'src/svelte.ts', element: 'src/element.ts', nuxt: 'src/nuxt.ts', 'nuxt-rasteriser-node': 'src/nuxt-rasteriser-node.ts', 'nuxt-rasteriser-wasm': 'src/nuxt-rasteriser-wasm.ts', 'nuxt-cache': 'src/nuxt-cache.ts', 'nuxt-image': 'src/nuxt-image.ts', 'nuxt-image-server': 'src/nuxt-image-server.ts', 'nuxt-image-route': 'src/nuxt-image-route.ts', controls: 'src/control-specs.ts'};
// (The compat entry has a copy of its own of src/geo/tile-cover.ts. The main entry does not need that file, and a chunk that the
// compat entry shared with the engine would be one more request before its map is ready, #2861. The globe, which the page loads for its camera, has a copy too, or it would load the engine. The file has no state.)
const compatCopy = {name: 'compat-copy', enforce: 'pre',
    resolveId: (id, importer) => /\/tile-cover\.ts$/.test(id) && /[\\/]src[\\/](compat[\\/]|geo[\\/]globe\.ts$)/.test(importer ?? '') ? path.resolve('src/geo/tile-cover.ts') + (/globe\.ts$/.test(importer) ? '?globe' : '?compat') : null};
// (The production files keep the code of each message and its link, and not its text: scripts/message-codes.mjs, #2148.)
await run(esm(entries), undefined, [messageCodes, controlCss, engineThread(false), noColorsOnPage, compatCopy, engineFiles, chunkGlobals]);
// The development build of the same entries (`<name>.dev.js`, the `development` condition of package.json). It differs
// from the build above in `__DEV__` only: it loads the checks for common mistakes (src/page/mistakes.ts) after the map has
// started, and the build above has no code for that. The name of a chunk has a hash of its content, so a chunk that is
// the same in both builds is one file, and dist/ grows only by the files that differ. The build stops if it would
// change a file of the production build.
const production = Object.fromEntries(readdirSync('dist').map(f => [f, readFileSync('dist/' + f, 'utf8')]));
compactLater([...new Set(['map-jr-gl.js', 'map-jr-gl-maplibre-compat.js'].flatMap(f => [...withStaticImports(f, fromDist)]))]);
// The engine for main-thread rendering too (#2861). Its parts put their shaders together with those of the engine, as the
// parts of the worker do, so the names that they have in them stay.
{
    const chunks = Object.keys(production).filter(f => /^map-jr-gl-(?!worker-).*-[\w-]{8}\.js$/.test(f)), engine = chunks.filter(f => f.startsWith('map-jr-gl-engine-entry-'));
    if (engine.length !== 1) throw new Error(`build.mjs: the engine for main-thread rendering is one chunk, and dist/ has ${engine.length}: ${engine.join(', ')}. Check chunkGroups in build.mjs.`);
    // (compact.mjs takes a name that a shader of the engine has from another file for a number.)
    for (const f of withStaticImports(engine[0], fromDist)) if (f !== engine[0] && shaderWords(production[f]).all.size) throw new Error(`build.mjs: the engine for main-thread rendering imports dist/${f}, which has shaders. Put its file of src/ into the group engine-entry of chunkGroups.`);
    const words = chunks.filter(f => f !== engine[0]).map(f => shaderWords(production[f]));
    compactLater(engine, () => ({foreign: Object.fromEntries(['all', 'props'].map(k => [k, new Set(words.flatMap(w => [...w[k]]))]))}));
}
// (The page of the development build puts the text back into the messages of the worker file, which has only their codes: src/tiles/worker-texts.ts, #5354.)
const workerTexts = {name: 'worker-texts', enforce: 'pre', transform(code, id) {
    if (srcBase(id) !== 'worker-texts.ts') return null;
    const line = 'const texts: Record<string, string[]> = {};', at = code.indexOf(line);
    if (at < 0) throw new Error(`build.mjs: src/tiles/worker-texts.ts has no line "${line}".`);
    // (The source maps name the files of src/ that the worker file and its parts contain.)
    const maps = readdirSync('dist').filter(f => /^map-jr-gl-worker.*\.js\.map$/.test(f)), sources = new Set(maps.flatMap(f => JSON.parse(readFileSync('dist/' + f, 'utf8')).sources));
    const files = [...sources].filter(f => f.startsWith('../src/')).map(f => [path.resolve('dist', f), readFileSync(path.resolve('dist', f), 'utf8')]);
    return withMap(new MagicString(code).overwrite(at + line.length - 3, at + line.length - 1, JSON.stringify(developmentTexts(files))), id);
}};
await run(esm(entries, {entryFileNames: '[name].dev.js'}), {__WORKER_SRC__: '""', __DEV__: 'true'}, [controlCss, engineThread(false), noColorsOnPage, workerTexts, compatCopy, engineFiles, chunkGlobals]);
for (const f in production) if (readFileSync('dist/' + f, 'utf8') !== production[f]) throw new Error(`The development build changed dist/${f}, a file of the production build.`);
for (const {names, done} of compacting) (await done).forEach((r, i) => { writeFileSync('dist/' + names[i], r.code); if (r.map) writeFileSync(`dist/${names[i]}.map`, JSON.stringify(r.map)); });

// Standalone: one self-contained file with the worker embedded, for places where shipping several files is awkward.
// (One for each of the two APIs. The checks for common mistakes are inside the file of the main API, as the worker is:
// a page with this file has no bundler that could choose a build, and the checks cost it no request.)
// (src/page/loader.ts reads __WORKER_SRC__ in several places. A define would put a copy of the source at each read, so its
// declaration becomes a constant with the source, which each read names; #2711.)
const workerConst = {
    name: 'worker-source',
    enforce: 'pre',
    transform(code, id) {
        const line = 'declare const __WORKER_SRC__: string;';
        if (srcBase(id) !== 'loader.ts') return null;
        const at = code.indexOf(line);
        if (at < 0) throw new Error(`build.mjs: src/page/loader.ts has no line "${line}".`);
        return withMap(new MagicString(code).overwrite(at, at + line.length, `const __WORKER_SRC__: string = ${JSON.stringify(workerSrc)};`), id);
    },
};
await run(esm({'map-jr-gl-standalone': 'src/standalone.ts'}, {codeSplitting: false}), {__DEV__: 'true'}, [noColorsOnPage, engineThread(false), workerConst]);
await run(esm({'map-jr-gl-maplibre-compat-standalone': 'src/maplibre-compat.ts'}, {codeSplitting: false}), {}, [noColorsOnPage, engineThread(false), workerConst]);
// The worker's source is in each standalone file once: a second copy would add about 400 KB to the file (#2711).
for (const f of ['map-jr-gl-standalone', 'map-jr-gl-maplibre-compat-standalone']) {
    const copies = readFileSync(`dist/${f}.js`, 'utf8').split(JSON.stringify(workerSrc).slice(1, 201)).length - 1;
    if (copies !== 1) throw new Error(`build.mjs: dist/${f}.js has ${copies} copies of the worker's source, and it should have one. Check the plugin worker-source of build.mjs.`);
}
// The server renderer (Node, Cloudflare Workers and other runtimes without a DOM). It draws without WebGL, so of the
// part `dem` it takes the contour lines and not 3D terrain, which would bring the renderer of WebGL with it (#1849).
// The parts `globe`, `space`, `sky`, `subdivide`, `layers`, `query`, `raised`, `debug` and `animate` are for the WebGL engine and its tiles only, and the server renderer does not contain them (#2006, #2075, #2215, #2342, #3075, #1870). The part `roofs` is for the roofs of the WebGL engine: the server renderer draws the footprint of a building, so its part loads as nothing, and the code is not in the file (#3814).
const contourOnly = {
    name: 'server-dem',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'parts.ts') return null;
        const edited = new MagicString(code);
        // (The import of src/tiles/contour.ts is written from the folder of src/engine/parts.ts, which can be another folder, #104.)
        const contour = path.posix.relative(path.posix.dirname(partsFile), 'src/' + srcPath('contour.ts')).replace(/^(?!\.)/, './');
        for (const [part, file, to] of [['dem', 'dem.ts', `import('${contour}')`], ['globe', 'globe.ts'], ['reproject', 'reproject.ts'], ['subdivide', 'subdivide.ts'], ['layers', 'layers-more.ts'], ['query', 'engine-query.ts'], ['raised', 'query-raised.ts'], ['debug', 'debug-draw.ts'], ['roofs', 'roof-shapes.ts', 'Promise.resolve()'], ['space', 'space.ts'], ['sky', 'sky.ts'], ['animate', 'animate.ts']]) {
            const from = new RegExp(`${part}: \\(\\) => import\\('(?:\\.\\.?/)+(?:[\\w-]+/)*${file.replace('.', '\\.')}'\\)`).exec(code);
            if (!from) throw new Error(`build.mjs: ${partsFile} has no line "${part}: () => import('./${file}')".`);
            edited.overwrite(from.index, from.index + from[0].length, `${part}: () => ${to ?? `Promise.reject(Error('${part}'))`}`);
        }
        return withMap(edited, id);
    },
};
// The methods of shared classes that only the browser map calls: the camera of the map (3D terrain, the globe,
// gestures), the queries of features and of 3D terrain of the tile builder, and the cluster queries of the map. The
// minifier keeps every method of a class, so the server build removes these (#2041). The build stops when the built
// server.js still reads a removed name (`x.name`, `x['name']` or a destructuring key; `this.name` for a private method;
// see scripts/server-reads.mjs), so that a method that the server renderer comes to call cannot go missing: remove its
// name here then.
// Of src/tiles/exact-pixels.ts, the server renderer needs only `decodePixels` with a decoder: it always has one (`decodeImage`,
// with a default), and it has no browser that could decode an image or an `ImageBitmap` to decode.
const serverDrops = {
    'geo.ts': {Transform: ['perspectiveAt', 'hold', 'holdAt', 'unproject', 'setLocationAt']},
    'engine-transform.ts': {EngineTransform: ['panned', 'recenterOnGround']},
    'tiles.ts': {TileBuilder: ['loadImage', 'query']},
    'geojson.ts': {ClusterIndex: ['expansionZoom']},
};
const browserOnly = () => {
    const dropped = new Map();
    const walk = (node, fn) => {
        if (!node || typeof node.type !== 'string') return;
        fn(node);
        for (const key in node) { const v = node[key]; if (Array.isArray(v)) for (const c of v) walk(c, fn); else if (v && typeof v === 'object') walk(v, fn); }
    };
    return {
        name: 'server-browser-only',
        load: id => srcBase(id) === 'exact-pixels.ts' ? 'export const decodePixels = async (bytes, decode) => decode(bytes); export const browserDecodes = () => false; export const imagePixels = undefined;' : null,
        // (Before the private names are shortened, so that the names here are those of src/.)
        transform: {order: 'pre', handler(code, id) {
            const file = srcBase(id), drops = serverDrops[file];
            if (!drops) return null;
            const edited = new MagicString(code);
            walk(parseAst(code, {lang: 'ts'}), n => {
                const names = n.type === 'ClassDeclaration' ? drops[n.id.name] : null;
                for (const member of names ? n.body.body : []) {
                    if (member.type !== 'MethodDefinition' || !names.includes(member.key.name)) continue;
                    edited.remove(member.start, member.end);
                    dropped.set(member.key.name, member.accessibility === 'private');
                }
            });
            return withMap(edited, id);
        }},
        generateBundle(_, bundle) {
            const methods = new Map(), files = new Map();
            for (const [file, classes] of Object.entries(serverDrops)) for (const name of Object.values(classes).flat()) {
                if (!dropped.has(name)) throw new Error(`build.mjs: src/${file} has no method "${name}" to leave out of the server renderer.`);
                methods.set(name, {name, private: dropped.get(name)});
                files.set(name, file);
            }
            for (const chunk of Object.values(bundle)) for (const name of chunk.type === 'chunk' ? removedReads(chunk.code, methods) : []) {
                throw new Error(`build.mjs: dist/server.js reads "${name}" of src/${files.get(name)}, which serverDrops leaves out of the server renderer. Remove "${name}" from serverDrops.`);
            }
        },
    };
};
// (server.js keeps the names of src/ for the methods that it leaves out: a short name can be the name of another member
// too, and the check above would take a read of that member for a read of the method, #5971.)
const serverNames = shortenPrivateNames(undefined, undefined, Object.values(serverDrops).flatMap(classes => Object.values(classes).flat()));
await run(esm({server: 'src/server.ts'}, {codeSplitting: false}), undefined, [contourOnly, allInOne, globalNames, browserOnly()], serverNames);

// The name, the version and the licence go in the first line of each built file that package.json names. The chunks
// that these files share do not get the line, because each line counts against the size budgets. (The minifier of
// Vite removes a banner that Rollup adds, so the line is added here. The source map gets an empty first line too, so
// that it still fits.)
// The files of the React entry start with 'use client' (a line of its own, before the banner), so that a server
// component of Next.js can import the component without a client file of its own (#1202). Rollup removes the
// directive from the source, so it is added here, and the source map gets one more empty line for it.
for (const file of new Set(JSON.stringify(pkg.exports).match(/dist\/[\w.-]+\.js/g))) {
    const client = /^dist\/react(\.dev)?\.js$/.test(file);
    writeFileSync(file, (client ? `'use client';\n` : '') + `/*! ${pkg.name} ${pkg.version} | ${pkg.license} */\n` + readFileSync(file, 'utf8'));
    try { const map = JSON.parse(readFileSync(file + '.map', 'utf8')); writeFileSync(file + '.map', JSON.stringify({...map, mappings: (client ? ';;' : ';') + map.mappings})); } catch { /* a file that only passes exports on has no map */ }
}

// The type declarations that the `types` entries of package.json name. They are part of each build, so that a package
// packed after `node build.mjs` or `pnpm demo` has them.
execFileSync(process.execPath, [createRequire(import.meta.url).resolve('typescript/package.json').replace(/package\.json$/, 'bin/tsc'), '-p', 'tsconfig.types.json'], {stdio: 'inherit'});
// A part of the worker (`./worker-*`) is a script with no exports, so its declarations declare nothing.
writeFileSync('dist/types/worker-part.d.ts', '/** A part of the worker of map-jr-gl. It is a script with no exports. */\nexport {};\n');
// The file of `MapJr` and `LazyMapJr` of the module for Nuxt (src/nuxt.ts, #4747). It imports the package by its name, so that the
// condition `development` chooses the file of the entry, and its declaration is next to it, where `components.d.ts` of Nuxt looks.
for (const ext of ['js', 'd.ts']) writeFileSync(`dist/nuxt-map-jr.${ext}`, `export {MapJr} from '${pkg.name}/vue';\n`);
// The texts of the codes of the messages (#2148), for a user who reads a log without network. No page loads this file.
execFileSync(process.execPath, ['scripts/messages.mjs', '--json'], {stdio: ['ignore', 'ignore', 'inherit']});

const kb = n => (n / 1024).toFixed(1).padStart(6);
const report = (label, bytes) => console.log(label.padEnd(46), `${kb(bytes.length)} KB min ${kb(gzipSync(bytes, {level: 9}).length)} KB gzip ${kb(brotliCompressSync(bytes).length)} KB brotli`);
// COMPILE_HINTS=page writes the explicit compile hint of V8 (https://v8.dev/blog/explicit-compile-hints) as the first
// line of each file that the page loads up front, for both entries, so that Chromium compiles their functions on a
// background thread instead of lazily on the main thread. It is off by default, so the published files do not have
// it, until a comparison on devices shows a gain (#1688). The worker file does not get it: a worker compiles its script
// on its own thread, and the hint made that compile slower there.
if (process.env.COMPILE_HINTS === 'page') {
    for (const file of new Set(['map-jr-gl.js', 'map-jr-gl-maplibre-compat.js'].flatMap(entry => [...withStaticImports(entry, fromDist)]))) {
        writeFileSync('dist/' + file, '//# allFunctionsCalledOnLoad\n' + fromDist(file));
        try { const map = JSON.parse(fromDist(file + '.map')); writeFileSync('dist/' + file + '.map', JSON.stringify({...map, mappings: ';' + map.mappings})); } catch { /* a file without a map */ }
    }
}
// The compat entry does not set the class map-jr-glass, so the files that it loads up front do not have the look of the
// main API (src/controls/glass-css.ts, #2596).
for (const f of withStaticImports('map-jr-gl-maplibre-compat.js', fromDist)) if (fromDist(f).includes(':where(.map-jr-glass)')) throw new Error(`build.mjs: dist/${f}, which the compat entry loads up front, has the style sheet of src/controls/glass-css.ts. Only src/page/host.ts and src/server/server-controls.ts may import it.`);
// The files that an entry loads up front have the camera of the page only (`Transform`). The methods of the camera that
// only the engine calls are in src/geo/engine-transform.ts: a page-side file that imports it puts them back into the
// page script (#4424).
for (const entry of ['map-jr-gl.js', 'map-jr-gl-maplibre-compat.js']) for (const f of withStaticImports(entry, fromDist)) {
    let sources = [];
    try { sources = JSON.parse(fromDist(f + '.map')).sources; } catch { /* a file that only passes exports on has no map */ }
    if (sources.some(s => /(^|\/)geo\/engine-transform\.ts$/.test(s))) throw new Error(`build.mjs: dist/${f}, which dist/${entry} loads up front, contains src/geo/engine-transform.ts. Only the engine, the worker and the server renderer may import it: a file of the page uses Transform of src/geo/geo.ts.`);
}
const upfront =[...withStaticImports('map-jr-gl.js', fromDist)];
// Neither entry loads the chunk of the bundler's helpers up front: a module that is loaded with `import()` and that the
// files up front contain makes one, and costs a request (src/page/vue-host.ts, the entry map-jr-gl-controls-more above, #2861).
for (const entry of ['map-jr-gl.js', 'map-jr-gl-maplibre-compat.js']) for (const f of withStaticImports(entry, fromDist)) if (f.includes('rolldown-runtime')) throw new Error(`build.mjs: dist/${entry} loads dist/${f} up front. A file of src/ loads a module that ${entry} loads up front with import(): load it through a module of its own, as src/vue.ts loads src/page/vue-host.ts.`);
report('page script, up front (' + upfront.join(' + ') + ')', Buffer.concat(upfront.map(f => readFileSync('dist/' + f))));
const upfrontDev = [...withStaticImports('map-jr-gl.dev.js', fromDist)];
report('the same in the development build (' + upfrontDev.join(' + ') + ')', Buffer.concat(upfrontDev.map(f => readFileSync('dist/' + f))));
report('map-jr-gl-worker.js (loaded in a worker)', readFileSync('dist/map-jr-gl-worker.js'));
for (const {name} of workerParts) report(`map-jr-gl-worker-${name}.js (worker, on demand)`, readFileSync(`dist/map-jr-gl-worker-${name}.js`));
for (const f of readdirSync('dist').filter(f => /^map-jr-gl-.*-[\w-]{8}\.js$/.test(f))) if (!upfront.includes(f) && !upfrontDev.includes(f)) report(`${f} (${f.startsWith('map-jr-gl-engine-entry') ? 'main-thread engine, ' : ''}on demand)`, readFileSync('dist/' + f));
report('map-jr-gl-standalone.js (everything in one file)', readFileSync('dist/map-jr-gl-standalone.js'));
report('server.js', readFileSync('dist/server.js'));

if (process.argv.includes('--sizes')) {
    // What an application's own bundler ends up with when it imports only part of the library.
    const only = async (label, code) => {
        const virtual = {name: 'virtual-entry', resolveId: id => id === 'virtual:entry' ? '\0entry.ts' : null, load: id => id === '\0entry.ts' ? code : null};
        const out = await build({configFile: false, logLevel: 'silent', define: {__WORKER_SRC__: '""', __DEV__: 'false', __VERSION__: JSON.stringify(pkg.version), __MAPLIBRE_VERSION__: JSON.stringify(maplibreVersion)}, plugins: [virtual],
            build: {write: false, target: 'es2022', minify: true, modulePreload: false, rollupOptions: {input: {entry: 'virtual:entry'}, preserveEntrySignatures: 'strict', output: {format: 'es', entryFileNames: '[name].js', chunkFileNames: '[name]-[hash].js'}}}});
        const text = Object.fromEntries((Array.isArray(out) ? out[0] : out).output.filter(o => o.type === 'chunk').map(o => [o.fileName, o.code]));
        report(label, Buffer.from([...withStaticImports('entry.js', n => text[n])].map(n => text[n]).join('')));
    };
    const src = process.cwd() + '/src';
    console.log('\nPage script when importing selectively (tree-shaken):');
    await only('Map', `export {Map} from '${src}/map.ts'`);
    await only('Map + NavigationControl + ScaleControl', `export {Map} from '${src}/map.ts'; export {NavigationControl, ScaleControl} from '${src}/controls-more.ts'`);
    await only('Map + Marker + Popup', `export {Map} from '${src}/map.ts'; export {Marker, Popup} from '${src}/overlays.ts'`);
    await only('everything (index)', `export * from '${src}/index.ts'`);
}
