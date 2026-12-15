// The worker file and its parts set their globals on `globalThis` (#1868): Parcel 2 wraps each file that it copies in a
// function, where `var MapJrWorker` is local, and a part then reads no `MapJrWorker`. Run in a function, as Parcel does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {workerExportNames} from '../../scripts/worker-exports.mjs';

const dist = (f: string) => readFileSync(new URL(`../../dist/${f}`, import.meta.url), 'utf8');

test('a worker file and a part that a bundler wraps in a function still set MapJrWorker and MapJrPart', () => {
    const sandbox: Record<string, unknown> = {console, setTimeout, clearTimeout, queueMicrotask, URL, Blob, TextDecoder, TextEncoder, performance};
    vm.createContext(sandbox);
    sandbox.self = sandbox;
    sandbox.postMessage = () => {};
    sandbox.globalThis = sandbox;
    const wrapped = (code: string) => `(function () {\n${code.replace(/\n\/\/# sourceMappingURL=[^\n]*\n?$/, "")}\n})();`;
    vm.runInContext(wrapped(dist('map-jr-gl-worker.js')), sandbox);
    // (The worker file exports `Transform` under a short name: scripts/worker-exports.mjs, #4686.)
    assert.equal(typeof (sandbox.MapJrWorker as Record<string, unknown> | undefined)?.[workerExportNames().get('Transform')!], 'function', 'the worker file sets no global MapJrWorker');
    vm.runInContext(wrapped(dist('map-jr-gl-worker-geojson.js')), sandbox);
    assert.equal(typeof (sandbox.MapJrPart as {prepareGeoJSON?: unknown} | undefined)?.prepareGeoJSON, 'function', 'the part file sets no global MapJrPart');
});
