// What the module for Nuxt (src/nuxt.ts) registers, with a fake @nuxt/kit and a fake `nuxt`. Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
const fake = new URL('./fixtures/fake-nuxt-kit.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s === '@nuxt/kit' ? {url: ${JSON.stringify(fake)}, shortCircuit: true} : next(s, c); }`));
const {calls} = await import(fake);
const mod = (await import('../../src/nuxt.ts')).default;

// (A fake `nuxt` keeps the functions that the module gives to its hooks.)
const hooks: Record<string, Function> = {};
const hook = (name: string, fn: Function) => { hooks[name] = fn; };
const nuxt = {options: {vite: {optimizeDeps: {exclude: ['other']}}}, hook};
mod.setup({}, nuxt);

test('components and composables are registered by package specifier', () => {
    assert.deepEqual(calls.components.map((c: any) => [c.name, c.filePath]),
        [['MapJr', '@map-jr/map-jr-gl/vue'], ['MapOverlay', '@map-jr/map-jr-gl/vue'], ['MapImage', '@map-jr/map-jr-gl/vue']]);
    for (const i of calls.imports) assert.match(i.from, /^@map-jr\/map-jr-gl\/(vue|controls)$/);
    assert.ok(calls.imports.some((i: any) => i.as === 'navigationControl' && i.from === '@map-jr/map-jr-gl/controls'));
});

test('the composable is auto-imported as useMapJr, not useMap (#389)', () => {
    const names = calls.imports.filter((i: any) => i.from === '@map-jr/map-jr-gl/vue').map((i: any) => i.as ?? i.name);
    assert.ok(names.includes('useMapJr'));
    assert.ok(!names.includes('useMap'));
});

test('the package is excluded from the pre-bundling of Vite, and other entries are kept', () => {
    const ex = nuxt.options.vite.optimizeDeps.exclude;
    assert.ok(ex.includes('other') && ex.includes('@map-jr/map-jr-gl') && ex.includes('@map-jr/map-jr-gl/vue'));
    const bare: any = {options: {}, hook};
    mod.setup({}, bare);
    assert.ok(bare.options.vite.optimizeDeps.exclude.includes('@map-jr/map-jr-gl'));
});

test('every control of src/control-specs.ts is auto-imported as <name>Control (#1126)', async () => {
    const {readFile} = await import('node:fs/promises');
    const src = await readFile(new URL('../../src/control-specs.ts', import.meta.url), 'utf8');
    const exported = [...src.matchAll(/^export const (\w+)/gm)].map(m => m[1]);
    assert.ok(exported.length >= 8);
    // (The test above calls setup a second time, so each import is there twice.)
    const imported = calls.imports.filter((i: any) => i.from === '@map-jr/map-jr-gl/controls');
    assert.deepEqual([...new Set(imported.map((i: any) => i.name))].sort(), exported.sort());
    for (const i of imported) assert.equal(i.as, i.name + 'Control');
});

test('options of the module, such as the key mapJr of nuxt.config, give one warning (#1241)', () => {
    const warn = console.warn, seen: string[] = [];
    console.warn = (...args: unknown[]) => { seen.push(args.join(' ')); };
    try {
        mod.setup({}, {options: {}, hook});
        mod.setup({cache: false}, {options: {}, hook});
        assert.equal(seen.length, 0);
        mod.setup({style: 'x'}, {options: {}, hook});
    } finally { console.warn = warn; }
    assert.equal(seen.length, 1);
    assert.match(seen[0], /^\[map-jr-gl\] E1241 nuxt\.config: .*has the options "cache" and "preload", so it ignores "style"\./);
});

/** Runs the setup of the module with `options`, and returns the warnings, the plugins of the Vue app and the Nitro config. */
const withCache = (options: Record<string, unknown>, config: any = {}) => {
    const warn = console.warn, warnings: string[] = [], fns: Function[] = [], plugins = calls.plugins.length;
    console.warn = (...args: unknown[]) => { warnings.push(args.join(' ')); };
    try { mod.setup(options, {options: {}, hook: (name: string, fn: Function) => { if (name === 'nitro:config') fns.push(fn); }}); } finally { console.warn = warn; }
    for (const fn of fns) fn(config);
    return {warnings, plugins: calls.plugins.slice(plugins), config};
};

test('cache: off by default; with true, a Nitro plugin, a server plugin of the Vue app and an LRU on the base "map-jr" (#3393)', () => {
    const off = withCache({});
    assert.equal(off.plugins.length, 0);
    assert.equal(off.config.plugins, undefined);
    const {warnings, plugins, config} = withCache({cache: true});
    assert.deepEqual(warnings, []);
    assert.equal(plugins.length, 1);
    assert.equal(plugins[0].mode, 'server');
    assert.match(plugins[0].getContents(), /app\.vueApp\.provide\('map-jr-gl:fetch', f\)/);
    assert.equal(config.plugins.length, 1);
    assert.match(config.plugins[0], /nuxt-cache\.js$/);
    assert.ok(config.externals.inline.includes(config.plugins[0]));
    assert.deepEqual(config.storage['map-jr'], {driver: 'lru-cache', maxSize: 64 * 1024 * 1024});
    assert.equal(config.virtual['#map-jr-gl/cache-options'], 'export default {"maxAge":3600,"swr":true,"base":"map-jr","tiles":false};');
});

test('cache: the options take the names of Nitro, and a mount of the application is kept (#3393)', () => {
    const redis = {driver: 'redis', url: 'redis://localhost:6379'};
    const {config} = withCache({cache: {maxAge: 60, swr: false, base: 'maps', tiles: true}}, {storage: {maps: redis}});
    assert.equal(config.storage.maps, redis);
    assert.equal(config.virtual['#map-jr-gl/cache-options'], 'export default {"maxAge":60,"swr":false,"base":"maps","tiles":true};');
    // (A mount of `devStorage` applies in `nuxt dev` only, so the build for production still gets the LRU.)
    assert.equal(withCache({cache: {base: 'maps'}}, {devStorage: {maps: redis}}).config.storage.maps.driver, 'lru-cache');
});

test('cache: a value that the module does not take turns the cache off with a warning (#3393)', () => {
    for (const [cache, option, given] of [['yes', 'cache', '"yes"'], [{maxAge: 0}, 'cache.maxAge', '0'], [{base: ''}, 'cache.base', '""'], [{ttl: 60}, 'cache.ttl', '60'], [{swr: 'no'}, 'cache.swr', '"no"']] as const) {
        const {warnings, plugins, config} = withCache({cache});
        assert.equal(warnings.length, 1, option);
        assert.ok(warnings[0].startsWith(`[map-jr-gl] E13393 nuxt.config: the option "${option}" of the module @map-jr/map-jr-gl/nuxt is ${given}, so the module does not cache.`), warnings[0]);
        assert.equal(plugins.length, 0);
        assert.equal(config.plugins, undefined);
    }
});

test('preload: off by default; with true, a server plugin of the Vue app that writes the links; a wrong value warns (#3394)', () => {
    for (const options of [{}, {preload: false}]) {
        const off = withCache(options);
        assert.deepEqual(off.warnings, []);
        assert.equal(off.plugins.length, 0);
    }
    const {warnings, plugins} = withCache({preload: true});
    assert.deepEqual(warnings, []);
    assert.equal(plugins.length, 1);
    assert.equal(plugins[0].mode, 'server');
    assert.match(plugins[0].getContents(), /provide\('map-jr-gl:preload'/);
    // (The files of the sprite of each pixel ratio have a media query, #3394.)
    assert.match(plugins[0].getContents(), /\(min-resolution: 1\.01dppx\)' : '\(max-resolution: 1dppx\)'/);
    const wrong = withCache({preload: 'yes'});
    assert.equal(wrong.plugins.length, 0);
    assert.ok(wrong.warnings[0].startsWith('[map-jr-gl] E13394 nuxt.config: the option "preload" of the module @map-jr/map-jr-gl/nuxt is "yes"'), wrong.warnings[0]);
});

test('the production file dist/nuxt.js prints the short form of the warning in Node (#2148)', async () => {
    const built = (await import('../../dist/nuxt.js')).default;
    const warn = console.warn, seen: string[] = [];
    console.warn = (...args: unknown[]) => { seen.push(args.join(' ')); };
    try { built.setup({style: 'x'}, {options: {}, hook: () => {}}); } finally { console.warn = warn; }
    assert.deepEqual(seen, ['[map-jr-gl] E1241 https://map-jr.org/e/1241 keys="\\"style\\""']);
});

test('#map-jr-gl/rasteriser takes @takumi-rs/core on a Node.js preset and @takumi-rs/wasm on an edge preset (#3392)', () => {
    const config: any = {};
    hooks['nitro:config'](config);
    assert.equal(config.modules.length, 1);
    assert.match(config.typescript.tsConfig.compilerOptions.paths['#map-jr-gl/rasteriser'][0], /types\/nuxt-rasteriser-node\.d\.ts$/);
    const nitro = (preset: string, node: boolean) => {
        const n = {options: {preset, node, experimental: {} as Record<string, unknown>, virtual: {} as Record<string, () => string>}};
        config.modules[0](n);
        return {wasm: n.options.experimental.wasm, code: n.options.virtual['#map-jr-gl/rasteriser']()};
    };
    const node = nitro('node-server', true), edge = nitro('cloudflare-module', false);
    assert.match(node.code, /^export \{getRasteriser\} from ".*nuxt-rasteriser-node\.js";$/);
    assert.equal(node.wasm, undefined);
    assert.match(edge.code, /^export \{getRasteriser\} from ".*nuxt-rasteriser-wasm\.js";$/);
    assert.equal(edge.wasm, true);
});

test('cache: a range read is kept under a key with the range; tiles only with tiles true; a 200 answer is not kept (#3413)', async () => {
    const {mkdtempSync} = await import('node:fs');
    const {tmpdir} = await import('node:os');
    const {join} = await import('node:path');
    const {build} = await import('esbuild');
    const dir = mkdtempSync(join(tmpdir(), 'map-jr-cache-'));
    const file = Uint8Array.from({length: 1000}, (_, i) => i % 251), real = globalThis.fetch;
    let requests: string[] = [], ignoreRange = false;
    globalThis.fetch = (async (url: string, init: any) => {
        const range = new Headers(init?.headers).get('range') ?? '';
        requests.push(url + ' ' + range);
        const m = /bytes=(\d+)-(\d+)/.exec(range);
        return m && !ignoreRange ? new Response(file.slice(+m[1], +m[2] + 1), {status: 206, headers: {'content-range': `bytes ${m[1]}-${m[2]}/1000`}}) : new Response(file);
    }) as any;
    try {
        for (const tiles of [true, false]) {
            // A fake `#imports` with a cache that keeps each value for ever, by the key that the module computes.
            const stub = {name: 'stub', setup(b: any) {
                b.onResolve({filter: /^#/}, (a: any) => ({path: a.path, namespace: 'stub'}));
                b.onLoad({filter: /.*/, namespace: 'stub'}, (a: any) => ({loader: 'js', contents: a.path === '#imports'
                    ? `const m = new Map(); export const useStorage = () => ({getMount: () => ({base: 'x'})});
export const defineCachedFunction = (fn, o) => async (...args) => { const k = await o.getKey(...args); if (m.has(k)) return m.get(k); const v = await fn(...args); if (o.validate({value: v})) m.set(k, v); return v; };`
                    : `export default {maxAge: 60, swr: false, base: "map-jr", tiles: ${tiles}};`}));
            }};
            const out = join(dir, `cache-${tiles}.mjs`);
            await build({entryPoints: [new URL('../../src/nuxt-cache.ts', import.meta.url).pathname], bundle: true, format: 'esm', outfile: out, plugins: [stub], logLevel: 'silent'});
            let seen: any;
            (await import(out)).default({hooks: {hook: (_: string, fn: Function) => { const ev: any = {context: {}}; fn(ev); seen = ev.context.mapJrFetch; }}});
            const get = async (url: string, init: any) => new Uint8Array(await (await seen(url, init)).arrayBuffer());
            const u = `http://example.test/${tiles}.pmtiles`;
            requests = [];
            // The header read (from byte 0) is kept with either value; a read from another offset only with tiles true.
            for (let i = 0; i < 2; i++) {
                assert.deepEqual(await get(u, {headers: {Range: 'bytes=0-99'}}), file.slice(0, 100));
                assert.deepEqual(await get(u, {headers: new Headers({range: 'bytes=500-599'})}), file.slice(500, 600));
            }
            assert.deepEqual(await get(u, {headers: {Range: 'bytes=0-49'}}), file.slice(0, 50));
            assert.deepEqual(requests.map(r => r.replace(u, '')), tiles ? [' bytes=0-99', ' bytes=500-599', ' bytes=0-49'] : [' bytes=0-99', ' bytes=500-599', ' bytes=500-599', ' bytes=0-49'], `tiles ${tiles}`);
            // A server that ignores Range answers 200 with the whole file: it is not kept as the range.
            ignoreRange = true;
            const w = `http://example.test/whole-${tiles}.pmtiles`;
            requests = [];
            assert.equal((await get(w, {headers: {Range: 'bytes=0-99'}})).length, 1000);
            assert.equal((await get(w, {headers: {Range: 'bytes=0-99'}})).length, 1000);
            assert.equal(requests.length, 2);
            ignoreRange = false;
            // A request without a range is kept as before, and does not share the key of a range.
            assert.equal((await get(u, {})).length, 1000);
            assert.equal((await get(u, {})).length, 1000);
            assert.equal(requests.filter(r => r.endsWith(u + ' ')).length, 1);
        }
    } finally { globalThis.fetch = real; }
});

test('dist/nuxt.js, a module of the build of Nuxt, imports no chunk of the library, such as the chunk of the map (#3392)', async () => {
    const {readFile} = await import('node:fs/promises');
    const code = await readFile(new URL('../../dist/nuxt.js', import.meta.url), 'utf8');
    assert.deepEqual(code.match(/["']\.\/[^"']+["']/g) ?? [], []);
});
