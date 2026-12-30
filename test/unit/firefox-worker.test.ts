// In a worker of Firefox, `importScripts`, `URL.createObjectURL`, `createPolicy` and a new `font` of a 2D context wait for the page, and
// `drawImage(map.getCanvas())` on the page waits for the worker: the page stood still for 10 s and got an empty picture (#5899). The
// check of ground offsets in test/interact/label-queries.mjs shows the fault in Firefox; this one runs in every CI run.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const firefox = 'Mozilla/5.0 (X11; Linux x86_64; rv:159.0) Gecko/20100101 Firefox/159.0';
const dist = (f: string) => readFileSync(new URL(`../../dist/${f}`, import.meta.url), 'utf8').replace(/\n\/\/# sourceMappingURL=[^\n]*\n?$/, '');

/** The calls that a worker makes to load its part `crs`, and what it answers. `imports` says whether `import()` works. */
async function load(userAgent: string, imports: boolean) {
    const calls: string[] = [], sent: any[] = [], part = dist('map-jr-gl-worker-crs.js');
    const own = Object.assign(function (...a: [string, string?]) { return new URL(...a); }, {createObjectURL: () => { calls.push('createObjectURL'); return 'blob:x'; }, revokeObjectURL() { calls.push('revokeObjectURL'); }});
    const sandbox: Record<string, any> = {console, setTimeout, clearTimeout, queueMicrotask, URL: own, Blob, TextDecoder, TextEncoder, performance, navigator: {userAgent}};
    vm.createContext(sandbox);
    sandbox.self = sandbox.globalThis = sandbox;
    sandbox.trustedTypes = {createPolicy: () => { calls.push('createPolicy'); return {createScriptURL: (s: string) => s}; }};
    sandbox.postMessage = (m: unknown) => sent.push(m);
    sandbox.fetch = async (url: string) => url.endsWith('crs.js') ? {ok: true, text: async () => part} : {ok: false, status: 404};
    sandbox.importScripts = () => { calls.push('importScripts'); vm.runInContext(part, sandbox); };
    vm.runInContext(dist('map-jr-gl-worker.js'), sandbox);
    assert.equal(typeof sandbox.MapJrImport, 'function', 'the worker file has the import()');
    sandbox.MapJrImport = async (url: string) => { calls.push(`import ${url}`); if (!imports) throw new TypeError('blocked'); vm.runInContext(part, sandbox); };
    sandbox.onmessage({data: {parts: {crs: 'http://x/crs.js'}}});
    sandbox.onmessage({data: {role: 'import', id: 1, url: 'http://x/none.js'}});
    for (let i = 0; i < 200 && !sent.some(m => m.imported === 1); i++) await new Promise(r => setTimeout(r, 10));
    return {calls, error: String(sent.find(m => m.imported === 1)?.error)};
}

test('a worker of Firefox loads a part with import(), and in the other way where import() fails (#5899)', async () => {
    // (The script none.js does not exist: its 404 shows that the part ran.)
    const ok = await load(firefox, true);
    assert.deepEqual(ok.calls, ['import http://x/crs.js']);
    assert.match(ok.error, /404/);
    const blocked = await load(firefox, false);
    assert.deepEqual(blocked.calls, ['import http://x/crs.js', 'createObjectURL', 'createPolicy', 'importScripts', 'revokeObjectURL']);
    assert.match(blocked.error, /404/);
    const chrome = await load('Mozilla/5.0 Chrome/140.0.0.0 Safari/537.36', true);
    assert.deepEqual(chrome.calls, ['createObjectURL', 'createPolicy', 'importScripts', 'revokeObjectURL']);
});

test('warmScripts() sets no font in a worker of Firefox (#5899)', async () => {
    (globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
    Object.defineProperty(globalThis, 'navigator', {value: {userAgent: firefox}, configurable: true});
    const {GlyphAtlas} = await import('../../src/labels/text.ts');
    const atlas = new GlyphAtlas('sans-serif') as any;
    let measured = 0;
    atlas.ctx = {font: '', measureText() { measured++; return {width: 24}; }};
    atlas.warmScripts(['Noto Sans Italic']);
    for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 1));
    assert.equal(measured, 0);
});
