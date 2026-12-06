// Builds the library with Vite. Run with: pnpm build   (add --sizes for a size report of partial imports)
import {build, parseAst} from 'vite';
import {gzipSync, brotliCompressSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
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
import {messageCodes, workerMessageCodes, errorCodes} from './scripts/message-codes.mjs';
import {srcBase, srcPath} from './scripts/src-files.mjs';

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
// (COMPILE_HINTS: see where the built files get the hint, after the builds.)
if (process.env.COMPILE_HINTS && process.env.COMPILE_HINTS !== 'page') throw new Error(`[map-jr-gl] build.mjs: COMPILE_HINTS="${process.env.COMPILE_HINTS}" is not known. Write COMPILE_HINTS=page, or leave it unset.`);
/** The result of a plugin that changed `code` through `edited`, with the source map of the change. */
const withMap = (edited, id) => ({code: edited.toString(), map: edited.generateMap({source: id, hires: true})});

rmSync('dist', {recursive: true, force: true});
mkdirSync('dist', {recursive: true});

/**
 * Makes the shader programs smaller: the GLSL in src/engine/gl.ts, src/engine/terrain.ts, src/geo/globe.ts, src/engine/layers-more.ts and src/engine/debug-draw.ts keeps its comments and layout
 * in the source, but the built files do not need them. Whitespace and comments go, a number loses the zeros it does not
 * need (`1.0` is `1.`), and declarations of one type that follow each other become one (`uniform vec4 a,b;`), so the
 * programs stay the same (scripts/minify-shaders.mjs).
 */
const shaders = {
    name: 'minify-shaders',
    transform(code, id) {
        if (!/^(gl|terrain|globe|layers-more|debug-draw)\.ts$/.test(srcBase(id))) return null;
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
// (The same line with the name of the part: the first group ends before `import`, and the second is the name.)
const partLine = /^( {4}(\w+): \(\) => )import\('[^']+'\)/gm;
// The modules that only a part imports are in the file of that part, and not read from `MapJrWorker`: the part `dem`
// is the contour lines and 3D terrain (src/engine/dem.ts, #1849), the part `query` has the queries of the tiles (src/tiles/query.ts, #2342),
// the part `crs` has the projection of a CRS of `addProjection` (src/geo/crs.ts, #1729), the part `layers` has the lights of
// a hillshade layer (src/style/hillshade-lights.ts, which the server renderer also imports, #3210), and the part `reproject` has `flatOf` (src/geo/flat-of.ts, which the page also loads on its own).
// A package is in the file of the part that imports it: the decoder of MapLibre Tiles (`@maplibre/mlt`) is in the part `mlt` (#1436).
// The small functions of src/tiles/requests.ts that a part uses (`withCode`, which the plugin `errorCodes` adds to each coded
// `new Error`, and the functions of the messages) are copied into the part too: the worker file need not export them,
// and the module has no state that two copies could split (#2596).
const partOwn = /(^\.\.?|\/src)\/(?:(?:\.\.|[\w-]+)\/)*(contour|terrain|query|crs|requests|flat-of|hillshade-lights)\.ts$|^@maplibre\/mlt\b|[\\/]node_modules[\\/]/;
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
const splitParts = {
    name: 'worker-parts',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'parts.ts') return null;
        const edited = new MagicString(code);
        // (One function gives the error for each part, so that the worker file does not repeat its text.)
        for (const m of code.matchAll(partImport)) edited.overwrite(m.index, m.index + m[0].length, `noPartUrl('${m[2]}')`);
        edited.append('\nfunction noPartUrl(file: string) { return Promise.reject(Error(`[map-jr-gl] The page sent no URL for the part ${file} of the worker.`)); }\n');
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
const run = (options, define = {__WORKER_SRC__: '""'}, plugins = []) => build({
    configFile: false, logLevel: 'warn', define: {__DEV__: 'false', __VERSION__: JSON.stringify(pkg.version), ...define}, plugins: [errorCodes, specNamesPlugin, shaders, glConstants, privates, noPreload, keepEnv, hoistImports, ...plugins],
    build: {target: 'es2022', minify: true, sourcemap: true, emptyOutDir: false, outDir: 'dist', copyPublicDir: false, reportCompressedSize: false, modulePreload: false, ...options},
});

// The worker: tile parsing, and the whole rendering engine when a map renders off the main thread. A classic script,
// so it can be started from a blob or another origin.
// (The globals MapJrWorker and MapJrPart are plain objects: nothing reads their Symbol.toStringTag, so the files do not set it.)
// (Each file also sets its global on `globalThis`: Parcel wraps a file that it copies in a function, where `var MapJrWorker` is not global, #1868.)
const workerLib = {entry: 'src/worker.ts', formats: ['iife'], name: 'MapJrWorker', fileName: () => 'map-jr-gl-worker.js'}, plain = {generatedCode: {symbols: false}};
const global = name => ({...plain, footer: `globalThis.${name}=${name};`});
/**
 * The copy of the worker inside a standalone file has no parts: the page code has each part once, as a function, and
 * puts the text of each function before the worker's source (`self.MapJrParts`, see `partsOnPage` below; #2711). It
 * starts from a blob, which has no file beside it: the line that names the source map goes. (It is built into a folder
 * of its own, and only its text is used.)
 */
const inlineParts = {
    name: 'inline-parts',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'parts.ts') return null;
        const edited = new MagicString(code);
        for (const m of code.matchAll(partLine)) edited.overwrite(m.index + m[1].length, m.index + m[0].length, `inlinePart('${m[2]}')`);
        edited.append('\nfunction inlinePart(name: string) { return Promise.resolve().then(() => (self as any).MapJrParts[name]((self as any).MapJrWorker)); }\n');
        return withMap(edited, id);
    },
};
await run({lib: workerLib, outDir: '.cache/worker-standalone', sourcemap: false, rollupOptions: {output: global('MapJrWorker')}}, undefined, [inlineParts, allInOne, globalNames]);
const workerSrc = readFileSync('.cache/worker-standalone/map-jr-gl-worker.js', 'utf8');
const workerExports = new Set();
await run({lib: workerLib, rollupOptions: {output: global('MapJrWorker')}}, undefined, [splitParts, allInOne, globalNames, workerMessageCodes, {name: 'worker-exports', generateBundle(_, bundle) { for (const c of Object.values(bundle)) if (c.type === 'chunk') for (const n of c.exports) workerExports.add(n); }}]);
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
const partExternal = (id, importer) => !!importer && !partOwn.test(id) && !/[\\/]node_modules[\\/]/.test(importer);
/** The code of each part for the standalone files, and its source map, by the name of the part. */
const standaloneParts = new Map();
for (const {name, entry} of workerParts) {
    await run({lib: {entry, formats: ['iife'], name: 'MapJrPart', fileName: () => `map-jr-gl-worker-${name}.js`},
        rollupOptions: {external: partExternal, output: {globals: () => 'MapJrWorker', ...global('MapJrPart')}}}, undefined, [messageCodes, partImports(name)]);
    // The same part for the standalone files, which keep the full texts of the messages, without the global (see `partsOnPage`).
    await run({lib: {entry, formats: ['iife'], name: 'MapJrPart', fileName: () => `${name}.js`}, outDir: '.cache/standalone-parts',
        rollupOptions: {external: partExternal, output: {globals: () => 'MapJrWorker', ...plain}}}, undefined, [partImports(name)]);
    const file = `.cache/standalone-parts/${name}.js`, map = JSON.parse(readFileSync(file + '.map', 'utf8'));
    // (The function that holds the part starts with a line of its own, so each line of the map moves down by one.)
    standaloneParts.set(name, {code: readFileSync(file, 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, ''), map: {...map, sources: map.sources.map(s => path.resolve('.cache/standalone-parts', s)), mappings: ';' + map.mappings}});
}

// The default build. The page loads map-jr-gl.js, which is small; it finds map-jr-gl-worker.js beside itself, and the
// engine for main-thread rendering is a separate chunk that is only fetched if that path is taken.
const esm = (input, extra = {}) => ({
    rollupOptions: {input, external: ['vue', '@map-jr/map-jr-gl/vue', 'react', 'react-dom', '@nuxt/kit', '@map-jr/map-jr-gl/server', /^node:/, /^@takumi-rs\//, /^#/], preserveEntrySignatures: 'strict', output: {format: 'es', entryFileNames: '[name].js',
        // (A chunk of the files of the module for Nuxt, such as the hash of <MapJrImage>, keeps the prefix `nuxt-`, which the ceiling of scripts/size-check.mjs covers.)
        chunkFileNames: chunk => chunk.name.startsWith('nuxt-') ? '[name]-[hash].js' : 'map-jr-gl-[name]-[hash].js',
        // (The map and the styles of its controls are always loaded together: one file is smaller after gzip than two.)
        ...(extra.codeSplitting === false ? {} : {manualChunks: id => /^(map|controls|lnglat|markers|overlays)\.ts$/.test(srcBase(id)) ? 'map' : undefined}), ...extra}},
});
// Two entries in one build, so that they share their chunks: the main entry (the new API) and the entry that is a
// replacement for MapLibre GL JS.
// (The adapters for the frameworks are entries of the same build: they use the main entry's files. The framework itself is not in them.)
const entries = {'map-jr-gl': 'src/index.ts', 'map-jr-gl-maplibre-compat': 'src/maplibre-compat.ts', vue: 'src/vue.ts', react: 'src/react.ts', svelte: 'src/svelte.ts', element: 'src/element.ts', nuxt: 'src/nuxt.ts', 'nuxt-rasteriser-node': 'src/nuxt-rasteriser-node.ts', 'nuxt-rasteriser-wasm': 'src/nuxt-rasteriser-wasm.ts', 'nuxt-cache': 'src/nuxt-cache.ts', 'nuxt-image': 'src/nuxt-image.ts', 'nuxt-image-server': 'src/nuxt-image-server.ts', 'nuxt-image-route': 'src/nuxt-image-route.ts', controls: 'src/control-specs.ts'};
// (The production files keep the code of each message and its link, and not its text: scripts/message-codes.mjs, #2148.)
await run(esm(entries), undefined, [messageCodes, controlCss, noColorsOnPage]);
// The development build of the same entries (`<name>.dev.js`, the `development` condition of package.json). It differs
// from the build above in `__DEV__` only: it loads the checks for common mistakes (src/page/mistakes.ts) after the map has
// started, and the build above has no code for that. The name of a chunk has a hash of its content, so a chunk that is
// the same in both builds is one file, and dist/ grows only by the files that differ. The build stops if it would
// change a file of the production build.
const production = Object.fromEntries(readdirSync('dist').map(f => [f, readFileSync('dist/' + f, 'utf8')]));
await run(esm(entries, {entryFileNames: '[name].dev.js'}), {__WORKER_SRC__: '""', __DEV__: 'true'}, [controlCss, noColorsOnPage]);
for (const f in production) if (readFileSync('dist/' + f, 'utf8') !== production[f]) throw new Error(`The development build changed dist/${f}, a file of the production build.`);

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
        // (The worker's source starts with the text of each part, as a function: see `partsOnPage`.)
        const names = [...standaloneParts.keys()], parts = names.map(n => `'${n}:' + standalone_${n}`).join(` + ',' + `);
        return withMap(new MagicString(code).overwrite(at, at + line.length, `const __WORKER_SRC__: string = 'self.MapJrParts={' + ${parts} + '};' + ${JSON.stringify(workerSrc)};`)
            .append(names.map(n => `\nimport standalone_${n} from '${PART_MODULE}${n}.js';`).join('') + '\n'), id);
    },
};
/**
 * Each part is in a standalone file once (#2711), as a function of the page code that takes the modules that the part
 * reads from `MapJrWorker` and returns the part. The page calls the function with its own modules (the exports of
 * src/worker.ts, `WORKER_EXPORTS`) when it needs the part. The worker gets the text of each function
 * (`Function.prototype.toString`) before its source (`workerConst`), and calls the function with its own `MapJrWorker`
 * (`inlineParts`). The page so runs no code from a string: a policy that allows `blob:` in `worker-src` is enough, as before.
 * The page code that imports a part's module itself takes the part instead, so that the module is not in the file twice.
 */
// (A part's module has the path of a file that is not there: Rolldown drops the source map of a module whose id starts with \0.)
const PART_MODULE = path.resolve('.cache/standalone-parts/part-'), WORKER_EXPORTS = '\0map-jr-worker-exports';
const workerFile = path.resolve('src/' + srcPath('worker.ts')), partsPath = path.resolve(partsFile);
const workerExportLines = [...readFileSync(workerFile, 'utf8').matchAll(/^export \{[^}]*\} from '(\.[^']+)';$/gm)].map(m => m[0].replace(m[1], path.resolve(path.dirname(workerFile), m[1])));
const lineExports = new Set(workerExportLines.flatMap(l => l.slice(8, l.indexOf('}')).split(',').map(n => n.trim())));
if (lineExports.size !== workerExports.size || [...workerExports].some(n => !lineExports.has(n))) throw new Error('build.mjs: each export of src/worker.ts must be a line `export {...} from \'./file.ts\';`, which the plugin parts-on-page reads.');
// (By the base name of the module of each part: `geojson.ts` is the part `geojson`. The page loads the PMTiles reader through src/tiles/pmtiles-info.ts, which is the module of the part `pmtiles`.)
const partOfFile = new Map([...readFileSync(partsFile, 'utf8').matchAll(/^ {4}(\w+): \(\) => import\('(?:\.\.?\/)+(?:[\w-]+\/)*([\w-]+\.ts)'\),$/gm)].map(m => [m[2], m[1]]).concat([['pmtiles-info.ts', 'pmtiles']]));
// A module of the page that imports a part's module with a static import waits for the part, which the plugin `parts-on-page` gives it (`partReady`).
const waitsForPart = {'sync-query.ts': 'geojson'};
const partsOnPage = {
    name: 'parts-on-page',
    enforce: 'pre',
    resolveId: id => id.startsWith(PART_MODULE) || id === WORKER_EXPORTS ? id : null,
    load(id) {
        if (id === WORKER_EXPORTS) return workerExportLines.join('\n') + '\n';
        if (!id.startsWith(PART_MODULE)) return null;
        const {code, map} = standaloneParts.get(id.slice(PART_MODULE.length, -3));
        return {code: `export default function (MapJrWorker) {\n${code}\nreturn MapJrPart;\n}\n`, map};
    },
    transform(code, id) {
        const base = srcBase(id);
        if (!base || base === 'worker.ts') return null;
        const edited = new MagicString(code);
        if (base === 'parts.ts') {
            for (const m of code.matchAll(partLine)) edited.overwrite(m.index + m[1].length, m.index + m[0].length, `Promise.resolve().then(() => standalone_${m[2]}(pageModules) as never)`).append(`\nimport standalone_${m[2]} from '${PART_MODULE}${m[2]}.js';`);
            return withMap(edited.append(`\nimport * as pageModules from '${WORKER_EXPORTS}';\n`), id);
        }
        // `import('../tiles/geojson.ts')` becomes `part('geojson')`. (An import in a type, `typeof import(...)`, is not an expression.)
        const ast = parseAst(code, {lang: 'ts'}), fileOf = n => n.source?.type === 'Literal' && typeof n.source.value === 'string' ? path.posix.basename(n.source.value) : '';
        const walk = n => {
            if (n.type === 'ImportExpression') {
                if (partOfFile.has(fileOf(n))) edited.overwrite(n.start, n.end, `standalonePart('${partOfFile.get(fileOf(n))}')`);
                else if (waitsForPart[fileOf(n)]) edited.appendLeft(n.end, `.then(m => m.partReady.then(() => m))`);
            }
            for (const k in n) for (const c of [n[k]].flat()) if (c && typeof c.type === 'string') walk(c);
        };
        walk(ast);
        // A static import of a part's module becomes variables that the part fills. (A constant, such as `GEOJSON_LAYER`,
        // is a few bytes that can be in the file twice.)
        let waits = false;
        for (const n of ast.body) {
            if (n.type !== 'ImportDeclaration' || n.importKind === 'type' || !partOfFile.has(fileOf(n))) continue;
            const key = partOfFile.get(fileOf(n)), values = n.specifiers.filter(s => s.importKind !== 'type');
            if (values.every(s => s.type === 'ImportSpecifier' && /^[A-Z][A-Z_]*$/.test(s.imported.name))) continue;
            if (waitsForPart[base] !== key || values.some(s => s.type !== 'ImportSpecifier')) throw new Error(`build.mjs: ${id} imports ${n.source.value}, the module of the part ${key}, which the standalone files have only as a part. Load it with part('${key}'), or add the file to \`waitsForPart\` of build.mjs.`);
            const types = n.specifiers.filter(s => s.importKind === 'type').map(s => s.imported.name);
            edited.overwrite(n.start, n.end, (types.length ? `import type {${types.join(', ')}} from '${n.source.value}';\n` : '')
                + `let ${values.map(s => `${s.local.name}: typeof import('${n.source.value}').${s.imported.name}`).join(', ')};\n`
                + `export const partReady = standalonePart('${key}').then(m => { ${values.map(s => `${s.local.name} = m.${s.imported.name};`).join(' ')} });`);
            waits = true;
        }
        if (waitsForPart[base] && !waits) throw new Error(`build.mjs: ${id} no longer imports the part ${waitsForPart[base]}. Remove it from \`waitsForPart\` of build.mjs.`);
        if (!edited.hasChanged()) return null;
        return withMap(edited.append(`\nimport {part as standalonePart} from '${partsPath}';\n`), id);
    },
};
await run(esm({'map-jr-gl-standalone': 'src/standalone.ts'}, {codeSplitting: false}), {__DEV__: 'true'}, [noColorsOnPage, partsOnPage, workerConst]);
await run(esm({'map-jr-gl-maplibre-compat-standalone': 'src/maplibre-compat.ts'}, {codeSplitting: false}), {}, [noColorsOnPage, partsOnPage, workerConst]);
// The worker's source is in each standalone file once: a second copy would add about 400 KB to the file (#2711).
for (const f of ['map-jr-gl-standalone', 'map-jr-gl-maplibre-compat-standalone']) {
    const copies = readFileSync(`dist/${f}.js`, 'utf8').split(JSON.stringify(workerSrc).slice(1, 201)).length - 1;
    if (copies !== 1) throw new Error(`build.mjs: dist/${f}.js has ${copies} copies of the worker's source, and it should have one. Check the plugin worker-source of build.mjs.`);
}
// The server renderer (Node, Cloudflare Workers and other runtimes without a DOM). It draws without WebGL, so of the
// part `dem` it takes the contour lines and not 3D terrain, which would bring the renderer of WebGL with it (#1849).
// The parts `globe`, `subdivide`, `layers`, `query` and `debug` are for the WebGL engine and its tiles only, and the server renderer does not contain them (#2006, #2075, #2215, #2342, #3075).
const contourOnly = {
    name: 'server-dem',
    enforce: 'pre',
    transform(code, id) {
        if (srcBase(id) !== 'parts.ts') return null;
        const edited = new MagicString(code);
        // (The import of src/tiles/contour.ts is written from the folder of src/engine/parts.ts, which can be another folder, #104.)
        const contour = path.posix.relative(path.posix.dirname(partsFile), 'src/' + srcPath('contour.ts')).replace(/^(?!\.)/, './');
        for (const [part, file, to] of [['dem', 'dem.ts', `import('${contour}')`], ['globe', 'globe.ts'], ['reproject', 'reproject.ts'], ['subdivide', 'subdivide.ts'], ['layers', 'layers-more.ts'], ['query', 'engine-query.ts'], ['debug', 'debug-draw.ts']]) {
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
    'geo.ts': {Transform: ['perspectiveAt', 'mercToScreen', 'screenToGround', 'fogRange', 'project', 'unproject', 'panned', 'unprojectFlat', 'recenterOnGround', 'setLocationAt']},
    'tiles.ts': {TileBuilder: ['loadImage', 'find', 'query']},
    'geojson.ts': {ClusterIndex: ['expansionZoom']},
};
const browserOnly = () => {
    const dropped = new Map(), short = privateNames();
    const walk = (node, fn) => {
        if (!node || typeof node.type !== 'string') return;
        fn(node);
        for (const key in node) { const v = node[key]; if (Array.isArray(v)) for (const c of v) walk(c, fn); else if (v && typeof v === 'object') walk(v, fn); }
    };
    return {
        name: 'server-browser-only',
        load: id => srcBase(id) === 'exact-pixels.ts' ? 'export const decodePixels = async (bytes, decode) => decode(bytes);' : null,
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
                for (const built of new Set([name, short.get(name) ?? name])) methods.set(built, {name, private: dropped.get(name)});
                files.set(name, file);
            }
            for (const chunk of Object.values(bundle)) for (const name of chunk.type === 'chunk' ? removedReads(chunk.code, methods) : []) {
                throw new Error(`build.mjs: dist/server.js reads "${name}" of src/${files.get(name)}, which serverDrops leaves out of the server renderer. Remove "${name}" from serverDrops.`);
            }
        },
    };
};
await run(esm({server: 'src/server.ts'}, {codeSplitting: false}), undefined, [contourOnly, allInOne, globalNames, browserOnly()]);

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
// The texts of the codes of the messages (#2148), for a user who reads a log without network. No page loads this file.
execFileSync(process.execPath, ['scripts/messages.mjs', '--json'], {stdio: ['ignore', 'ignore', 'inherit']});

const kb = n => (n / 1024).toFixed(1).padStart(6);
const report = (label, bytes) => console.log(label.padEnd(46), `${kb(bytes.length)} KB min ${kb(gzipSync(bytes, {level: 9}).length)} KB gzip ${kb(brotliCompressSync(bytes).length)} KB brotli`);
/** A file and every chunk it imports statically (dynamic imports are fetched later, if ever). */
const withStaticImports = (name, read, seen = new Set()) => {
    if (seen.has(name)) return seen;
    seen.add(name);
    for (const m of read(name).matchAll(/(?:from|import)\s*["']\.\/([^"']+)["']/g)) if (!new RegExp(`import\\(\\s*["']\\./${m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(read(name))) withStaticImports(m[1], read, seen);
    return seen;
};
const fromDist = name => readFileSync('dist/' + name, 'utf8');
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
const upfront =[...withStaticImports('map-jr-gl.js', fromDist)];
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
        const out = await build({configFile: false, logLevel: 'silent', define: {__WORKER_SRC__: '""', __DEV__: 'false', __VERSION__: JSON.stringify(pkg.version)}, plugins: [virtual],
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
