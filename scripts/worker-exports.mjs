// The edits of the plugins `worker-export-names` of build.mjs, in a module of their own so that test/unit and the tests
// that read the global `MapJrWorker` can use them.
//
// The parts of the worker (src/engine/parts.ts) read the modules that the worker file has from `MapJrWorker`, the global
// of the worker file: a part reads `MapJrWorker.parseColor`. The minifier cannot shorten such a name, because the two
// files are built apart, so the worker file had a list of some 80 long names (`e.parseColor=ze,...`, #4686). These edits
// give each export of src/worker.ts a short name, the same one in the worker file and in each part.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// (On Windows, a module can be imported by a file URL only, not by a path with a drive letter.)
const {parseAst} = await import(pathToFileURL(createRequire(createRequire(import.meta.url).resolve('vite')).resolve('rolldown/parseAst')).href);

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * The short name of each export of the worker file: a map from the name in src/worker.ts to the name that `MapJrWorker`
 * has. The names are given in the order of the names, so the same source gives the same names. `code` is the text of
 * src/worker.ts; only `export {...} from '...'` is allowed there.
 */
export function workerExportNames(code = readFileSync(path.resolve(import.meta.dirname, '../src/worker.ts'), 'utf8')) {
    const names = [];
    for (const n of parseAst(code, {lang: 'ts'}).body) {
        if (n.type === 'ExportAllDeclaration' || n.type === 'ExportDefaultDeclaration' || n.type === 'ExportNamedDeclaration' && (n.declaration || !n.source))
            throw new Error('worker-exports: src/worker.ts exports something other than `export {name} from \'./file.ts\'`. Write the exports for the parts of the worker in that form.');
        if (n.type === 'ExportNamedDeclaration' && n.exportKind !== 'type') for (const s of n.specifiers) if (s.exportKind !== 'type') names.push(s.exported.name);
    }
    const sorted = [...new Set(names)].sort(), out = new Map();
    sorted.forEach((name, i) => out.set(name, (i < 52 ? '' : LETTERS[Math.floor(i / 52) - 1]) + LETTERS[i % 52]));
    return out;
}

/**
 * The edits that give the exports of src/worker.ts their short names: `export {parseColor} from` becomes
 * `export {parseColor as k} from`. Returns `[start, end, text]` for each specifier.
 */
export function shortenWorkerExports(code, names = workerExportNames(code)) {
    const edits = [];
    for (const n of parseAst(code, {lang: 'ts'}).body) {
        if (n.type !== 'ExportNamedDeclaration' || !n.source || n.exportKind === 'type') continue;
        for (const s of n.specifiers) if (s.exportKind !== 'type') edits.push([s.start, s.end, `${s.local.name} as ${names.get(s.exported.name)}`]);
    }
    return edits;
}

/**
 * The edits of a file of a part that read the short names: `import {parseColor} from '../style/expr.ts'` becomes
 * `import {k as parseColor} from '../style/expr.ts'`, for each import from a module that `external(source)` says is read
 * from `MapJrWorker`. A name that the worker file does not export stays as it is (build.mjs reports it). The build stops
 * when a part reads such a module in another way (`import * as`, `export {...} from`), which would read the long name.
 */
export function partImportEdits(code, file, external, names) {
    const edits = [];
    for (const n of parseAst(code, {lang: 'ts'}).body) {
        if (!n.source || typeof n.source.value !== 'string' || !external(n.source.value)) continue;
        if (n.type === 'ImportDeclaration') {
            if (n.importKind === 'type') continue;
            for (const s of n.specifiers) {
                if (s.type === 'ImportSpecifier' && s.importKind === 'type') continue;
                if (s.type !== 'ImportSpecifier') throw new Error(`worker-exports: ${file} imports ${n.source.value} as a whole. A part names each import from a module of the worker file: write import {name} from '${n.source.value}'.`);
                const short = names.get(s.imported.name);
                if (short) edits.push([s.start, s.end, `${short} as ${s.local.name}`]);
            }
        } else if ((n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.exportKind !== 'type') {
            throw new Error(`worker-exports: ${file} exports from ${n.source.value}, a module of the worker file. Import the name and export it.`);
        }
    }
    return edits;
}
