// A part of another version than the worker file is refused with E31846 (#4691): the exports that a part reads have short
// names that depend on the other exports (scripts/worker-exports.mjs), so a part of another build would call other functions.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const dist = (f: string) => readFileSync(new URL(`../../dist/${f}`, import.meta.url), 'utf8').replace(/\n\/\/# sourceMappingURL=[^\n]*\n?$/, '');

async function load(part: string) {
    const sandbox: Record<string, any> = {console, setTimeout, clearTimeout, queueMicrotask, URL, Blob, TextDecoder, TextEncoder, performance};
    vm.createContext(sandbox);
    sandbox.self = sandbox; sandbox.globalThis = sandbox;
    const sent: any[] = [];
    sandbox.postMessage = (m: unknown) => sent.push(m);
    sandbox.fetch = async () => ({ok: true, text: async () => part});
    sandbox.importScripts = () => { vm.runInContext(part, sandbox); };
    vm.runInContext(dist('map-jr-gl-worker.js'), sandbox);
    sandbox.onmessage({data: {parts: {crs: 'http://x/crs.js'}}});
    sandbox.onmessage({data: {role: 'import', id: 1, url: 'http://x/none.js'}});
    for (let i = 0; i < 50 && !sent.some(m => m.imported === 1); i++) await new Promise(r => setTimeout(r, 10));
    return sent.find(m => m.imported === 1);
}

test('a part of another version than the worker file fails with E31846, and a part of the same version loads', async () => {
    const part = dist('map-jr-gl-worker-crs.js');
    assert.match(part, /MapJrPart\.v=[`"][^`"]+[`"]/);
    const other = part.replace(/MapJrPart\.v=[`"][^`"]+[`"]/, 'MapJrPart.v=`0.0.0-other`');
    const bad = await load(other);
    assert.match(bad.error, /E31846 .*url="http:\/\/x\/crs\.js"/);
    assert.doesNotMatch((await load(part)).error ?? '', /E31846/);
    const old = await load(part.replace(/MapJrPart\.v=[`"][^`"]+[`"];/, ''));
    assert.match(old.error, /E31846/);
});
