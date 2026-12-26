// The plugins `worker-export-names` of build.mjs (#4686): the worker file exports the modules that its parts read under
// short names, and each part reads the same short names.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import vm from 'node:vm';
import {parseAst} from 'vite';
import {partImportEdits, shortenWorkerExports, workerExportNames} from '../../scripts/worker-exports.mjs';

const apply = (code: string, edits: [number, number, string][]) => edits.reduceRight((out, [start, end, text]) => out.slice(0, start) + text + out.slice(end), code);

test('each export of src/worker.ts gets its own short name', () => {
    const names = workerExportNames(), short = [...names.values()];
    assert.ok(names.size > 50, `only ${names.size} exports`);
    assert.equal(new Set(short).size, short.length);
    for (const s of short) assert.match(s, /^[A-Za-z]{1,2}$/);
});

test('the worker exports the short names, and a part imports them under its own names', () => {
    const worker = "export {b, a as c} from './x.ts';\nexport type {T} from './x.ts';\n", names = workerExportNames(worker);
    assert.deepEqual([...names], [['b', 'a'], ['c', 'b']]);
    assert.equal(apply(worker, shortenWorkerExports(worker, names)), "export {b as a, a as b} from './x.ts';\nexport type {T} from './x.ts';\n");
    const part = "import {b, c as d, type T} from '../x.ts';\nimport {own} from './own.ts';\n";
    const external = (s: string) => s === '../x.ts';
    assert.equal(apply(part, partImportEdits(part, 'part.ts', external, names)), "import {a as b, b as d, type T} from '../x.ts';\nimport {own} from './own.ts';\n");
    assert.throws(() => partImportEdits("import * as x from '../x.ts';", 'part.ts', external, names), /imports \.\.\/x\.ts as a whole/);
    assert.throws(() => partImportEdits("export {b} from '../x.ts';", 'part.ts', external, names), /exports from \.\.\/x\.ts/);
    assert.throws(() => workerExportNames('export const a = 1;'), /exports something other than/);
});

test('no worker file has an import() of another expression than a template: the development server of Vite adds an import statement to such a file, which then does not run as a classic script (#5321)', () => {
    const files = readdirSync(new URL('../../dist/', import.meta.url)).filter(f => /^map-jr-gl-worker.*\.js$/.test(f));
    assert.ok(files.includes('map-jr-gl-worker-crs.js'));
    for (const f of files) {
        // (Vite 5 to 8 leave an import() of `${url}` as it is, #5473. `node test/frameworks.mjs vite` runs the file in its server.)
        const found: string[] = [];
        const visit = (n: unknown): void => { if (Array.isArray(n)) n.forEach(visit); else if (n && typeof n === 'object') { const {type, source} = n as {type?: string; source?: {type: string}}; if (type === 'ImportExpression' && source?.type !== 'TemplateLiteral') found.push(f); Object.values(n).forEach(visit); } };
        visit(parseAst(readFileSync(new URL(`../../dist/${f}`, import.meta.url), 'utf8')).body);
        assert.deepEqual(found, []);
    }
});

test('the built worker file sets the short names on MapJrWorker, and no long name', () => {
    const sandbox: Record<string, unknown> = {console, setTimeout, clearTimeout, queueMicrotask, URL, Blob, TextDecoder, TextEncoder, performance, postMessage() {}};
    sandbox.self = sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(readFileSync(new URL('../../dist/map-jr-gl-worker.js', import.meta.url), 'utf8'), sandbox);
    const names = workerExportNames();
    assert.deepEqual(Object.keys(sandbox.MapJrWorker as object).sort(), [...names.values()].sort());
    assert.equal(typeof (sandbox.MapJrWorker as Record<string, unknown>)[names.get('parseColor')!], 'function');
});
