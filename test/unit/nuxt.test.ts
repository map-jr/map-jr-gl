// What the module for Nuxt (src/nuxt.ts) registers, with a fake @nuxt/kit and a fake `nuxt`. Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
const fake = new URL('./fixtures/fake-nuxt-kit.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s === '@nuxt/kit' ? {url: ${JSON.stringify(fake)}, shortCircuit: true} : next(s, c); }`));
const {calls} = await import(fake);
const mod = (await import('../../src/nuxt.ts')).default;

const hook = () => {};
/** The Nitro config that the module makes: a fake `nuxt` runs the setup, and the functions that it gives to the hook `nitro:config` fill the config. */
const nitroConfig = () => {
    const handlers: Function[] = [], config: any = {};
    mod.setup({}, {options: {}, hook: (name: string, fn: Function) => { if (name === 'nitro:config') handlers.push(fn); }});
    for (const fn of handlers) fn(config);
    return config;
};
const nuxt = {options: {vite: {optimizeDeps: {exclude: ['other']}}}, hook};
mod.setup({}, nuxt);

test('components and composables are registered by package specifier, and MapJr by the file next to the module (#4747)', () => {
    assert.deepEqual(calls.components.map((c: any) => [c.name, c.name === 'MapJr' ? c.filePath.replace(/.*[\\/]/, '') : c.filePath]),
        [['MapJr', 'nuxt-map-jr.js'], ['MapOverlay', '@map-jr/map-jr-gl/vue'], ['MapImage', '@map-jr/map-jr-gl/vue'], ['MapJrImage', '@map-jr/map-jr-gl/nuxt-image']]);
    for (const i of calls.imports) assert.match(i.from, /^@map-jr\/map-jr-gl\/(vue|controls)$/);
    assert.ok(calls.imports.some((i: any) => i.as === 'navigationControl' && i.from === '@map-jr/map-jr-gl/controls'));
});

test('the styles of MapJrImage are a CSS file of the application, before its own files (#5365)', () => {
    const options: any = {css: ['own.css']};
    mod.setup({}, {options, hook});
    assert.deepEqual(options.css, ['/build/map-jr-image.css', 'own.css']);
    assert.match(calls.templates.at(-1).getContents(), /\.map-jr-image>img\{[^}]*max-width:100%;height:auto/);
});

test('the worker file and its parts get no preload link and no prefetch link, and other files keep theirs (#5133)', () => {
    const dist = '../node_modules/@map-jr/map-jr-gl/dist/', entry = (file: string, src?: string) => ({file, ...src && {src: dist + src}, preload: true, prefetch: true});
    // (As Nuxt writes it: an entry by the source and an entry by the file, which has no `src`. The application can name the files as it likes.)
    const manifest: any = {worker: entry('w.1.js', 'map-jr-gl-worker.js'), 'w.1.js': entry('w.1.js'), dem: entry('d.2.js', 'map-jr-gl-worker-dem.js'), 'd.2.js': entry('d.2.js'), page: entry('p.3.js', 'map-jr-gl.js'), chunk: entry('y.js')};
    mod.setup({}, {options: {}, hook: (name: string, fn: Function) => { if (name === 'build:manifest') fn(manifest); }});
    assert.deepEqual(Object.keys(manifest).filter(k => manifest[k].preload || manifest[k].prefetch), ['page', 'chunk']);
    for (const k of ['worker', 'w.1.js', 'dem', 'd.2.js']) assert.deepEqual([manifest[k].preload, manifest[k].prefetch], [false, false]);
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
    assert.match(seen[0], /^\[map-jr-gl\] E1241 nuxt\.config: .*has the options "cache", "preload" and "image\.fonts", so it ignores "style"\./);
    // image.fonts is an option (#3396); another key of image is not.
    seen.length = 0;
    console.warn = (...args: unknown[]) => { seen.push(args.join(' ')); };
    try { mod.setup({image: {fonts: [], size: 1}}, {options: {}, hook}); } finally { console.warn = warn; }
    assert.equal(seen.length, 1);
    assert.match(seen[0], /ignores "image\.size"\./);
});

/** Runs the setup of the module with `options`, and returns the warnings, the plugins of the Vue app and the Nitro config. */
const withCache = (options: Record<string, unknown>, config: any = {}) => {
    const warn = console.warn, warnings: string[] = [], fns: Function[] = [], plugins = calls.plugins.length;
    console.warn = (...args: unknown[]) => { warnings.push(args.join(' ')); };
    try { mod.setup(options, {options: {}, hook: (name: string, fn: Function) => { if (name === 'nitro:config') fns.push(fn); }}); } finally { console.warn = warn; }
    for (const fn of fns) fn(config);
    return {warnings, plugins: calls.plugins.slice(plugins), config};
};

/** The Nitro plugins of the cache in a Nitro config. */
const cachePlugins = (config: any): string[] => (config.plugins ?? []).filter((p: string) => /nuxt-cache\.js$/.test(p));

test('cache: off by default; with true, a Nitro plugin, a server plugin of the Vue app and an LRU on the base "map-jr" (#3393)', () => {
    const off = withCache({});
    assert.equal(off.plugins.length, 0);
    // (The Nitro plugin of <MapJrImage> is always there, #3395.)
    assert.deepEqual(cachePlugins(off.config), []);
    const {warnings, plugins, config} = withCache({cache: true});
    assert.deepEqual(warnings, []);
    assert.equal(plugins.length, 1);
    assert.equal(plugins[0].mode, 'server');
    assert.match(plugins[0].getContents(), /app\.vueApp\.provide\('map-jr-gl:fetch', f\)/);
    assert.equal(cachePlugins(config).length, 1);
    assert.ok(config.externals.inline.includes(cachePlugins(config)[0]));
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
        assert.deepEqual(cachePlugins(config), []);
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
    const config = nitroConfig();
    assert.equal(config.modules.length, 2);
    assert.match(config.typescript.tsConfig.compilerOptions.paths['#map-jr-gl/rasteriser'][0], /types\/nuxt-rasteriser-node\.d\.ts$/);
    const nitro = (preset: string, node: boolean) => {
        const n = {options: {preset, node, experimental: {} as Record<string, unknown>, virtual: {} as Record<string, () => string>}, hooks: {hook: () => {}}};
        config.modules[0](n);
        return {wasm: n.options.experimental.wasm, code: n.options.virtual['#map-jr-gl/rasteriser']()};
    };
    const node = nitro('node-server', true), edge = nitro('cloudflare-module', false);
    assert.match(node.code, /^export \{getRasteriser\} from ".*nuxt-rasteriser-node\.js";$/);
    assert.equal(node.wasm, undefined);
    assert.match(edge.code, /^export \{getRasteriser\} from ".*nuxt-rasteriser-wasm\.js";$/);
    assert.equal(edge.wasm, true);
});

test('on an edge preset, Takumi gets the react of the application, or an empty module where it has none (#5943)', async () => {
    const rollup: any = {plugins: ['own']}, n = {options: {preset: 'cloudflare-module', node: false, experimental: {}, virtual: {}}, hooks: {hook: (name: string, fn: Function) => { assert.equal(name, 'rollup:before'); fn(n, rollup); }}};
    nitroConfig().modules[0](n);
    const [plugin, own] = rollup.plugins, takumi = '/app/node_modules/@takumi-rs/helpers/dist/jsx.mjs';
    assert.deepEqual(own, ['own']);
    // (Nitro throws for an import that it cannot resolve in such a build.)
    const find = (id: string, importer: string, installed: boolean) => plugin.resolveId.call({resolve: async (to: string) => { if (!installed) throw new Error('externals are not allowed'); return {id: `/app/node_modules/${to}/index.js`}; }}, id, importer);
    assert.deepEqual(await find('react', takumi, true), {id: '/app/node_modules/react/index.js'});
    const none = await find('react', takumi, false);
    assert.equal(plugin.load(none), 'export default {};');
    assert.equal(await find('react', '/app/server/routes/page.ts', false), null);
    assert.equal(await find('csstype', takumi, false), null);
    assert.equal(plugin.load('/app/node_modules/react/index.js'), null);
});

test('the type check of the application knows #map-jr-gl/rasteriser, which it reads through the types of the routes (#5370)', () => {
    const tsConfig: any = {compilerOptions: {paths: {'~': ['../app']}}};
    mod.setup({}, {options: {}, hook: (name: string, fn: Function) => { if (name === 'prepare:types') fn({tsConfig}); }});
    assert.match(tsConfig.compilerOptions.paths['#map-jr-gl/rasteriser'][0], /types\/nuxt-rasteriser-node\.d\.ts$/);
    assert.deepEqual(tsConfig.compilerOptions.paths['~'], ['../app']);
});

test('<MapJrImage> adds its Nitro plugin, the route /_map-jr/** and a rasterizer that rejects at run time when Takumi is missing (#3395)', async () => {
    const config = nitroConfig();
    assert.ok(config.plugins.some((p: string) => /nuxt-image-server\.js$/.test(p)));
    assert.deepEqual(config.handlers.map((h: any) => [h.route, /nuxt-image-route\.js$/.test(h.handler)]), [['/_map-jr/**', true]]);
    const n = {options: {preset: 'node-server', node: true, experimental: {}, virtual: {} as Record<string, () => string>}};
    for (const m of config.modules) m(n);
    const virtual = n.options.virtual;
    assert.equal(virtual['#map-jr-gl/image-rasteriser'](), virtual['#map-jr-gl/rasteriser']());
    // Without the package: the build goes on, and the route rejects with E3392.
    virtual['#map-jr-gl/rasteriser'] = () => { throw new Error('[map-jr-gl] E3392 missing'); };
    const code = virtual['#map-jr-gl/image-rasteriser']();
    const {getRasteriser} = await import('data:text/javascript,' + encodeURIComponent(code));
    await assert.rejects(getRasteriser(), /E3392 missing/);
});

test('the hash of <MapJrImage> does not depend on the order of keys or on fields that are null (#3395)', async () => {
    const {imageKey, imagePath} = await import('../../src/nuxt-image-key.ts');
    const entry = (description: Record<string, unknown>) => ({description, width: 800, height: 500, format: 'jpeg' as const, quality: 75, pixelRatios: [1, 2]});
    const a = await imageKey(entry({style: 's', initialView: {center: [1, 2], zoom: 3}}));
    assert.match(a, /^[0-9a-f]{32}$/);
    assert.equal(await imageKey(entry({initialView: {zoom: 3, center: [1, 2]}, sources: null, style: 's'})), a);
    assert.notEqual(await imageKey(entry({style: 's', initialView: {center: [1, 2], zoom: 4}})), a);
    assert.notEqual(await imageKey({...entry({style: 's', initialView: {center: [1, 2], zoom: 3}}), width: 801}), a);
    assert.equal(imagePath(a, 'jpeg', 1), `/_map-jr/${a}.jpg`);
    assert.equal(imagePath(a, 'png', 2), `/_map-jr/${a}-2x.png`);
});

test('cache: a range read is kept under a key with the range; tiles only with tiles true, glyph files always; a 200 answer is not kept (#3413, #3689)', async () => {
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
        if (/\.pbf(\?|$)/.test(url)) return new Response(file, {headers: {'content-type': 'application/x-protobuf'}});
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
            // A glyph file (protobuf) is kept with either value, as the server render requests it; a vector tile only with tiles true.
            requests = [];
            for (const url of [`http://example.test/fonts/Open%20Sans/0-255.pbf?${tiles}`, `http://example.test/v/2/1/1.pbf?${tiles}`]) for (let i = 0; i < 2; i++) await get(url, {signal: new AbortController().signal});
            assert.deepEqual(requests.map(r => r.split('/').pop()), tiles ? ['0-255.pbf?true ', '1.pbf?true '] : ['0-255.pbf?false ', '1.pbf?false ', '1.pbf?false '], `tiles ${tiles}`);
        }
    } finally { globalThis.fetch = real; }
});

test('cache: a refresh runs under waitUntil, and a load that never ends blocks no other request on a platform with waitUntil (#5271)', async () => {
    const {mkdtempSync} = await import('node:fs');
    const {tmpdir} = await import('node:os');
    const {join} = await import('node:path');
    const {build} = await import('esbuild');
    // A small `defineCachedFunction` with the parts of Nitro's that matter here: the open loads are kept for each function, and a
    // refresh goes to `waitUntil` only when the first argument is the event. test/nuxt.mjs runs the real one in Node and in workerd.
    const stub = {name: 'stub', setup(b: any) {
        b.onResolve({filter: /^#/}, (a: any) => ({path: a.path, namespace: 'stub'}));
        b.onLoad({filter: /.*/, namespace: 'stub'}, (a: any) => ({loader: 'js', contents: a.path === '#imports' ? `
            const store = new Map();
            globalThis.expireMapJrCache = () => store.forEach(e => { e.old = true; });
            export const useStorage = () => ({getMount: () => ({base: 'x'})});
            export const defineCachedFunction = (fn, o) => {
                const pending = {};
                return async (...args) => {
                    const key = await o.getKey(...args), entry = store.get(key), event = args[0]?.isEvent ? args[0] : undefined;
                    if (entry && !entry.old) return entry.value;
                    const resolve = async () => {
                        const mine = !pending[key];
                        if (mine) pending[key] = fn(...args);
                        try {
                            const value = await pending[key];
                            if (mine && o.validate({value})) store.set(key, {value});
                            return value;
                        } finally { if (mine) delete pending[key]; }
                    };
                    const load = resolve();
                    if (!entry) return load;
                    event?.waitUntil(load);
                    load.catch(() => {});
                    return entry.value;
                };
            };` : 'export default {maxAge: 60, swr: true, base: "map-jr", tiles: false};'}));
    }};
    const out = join(mkdtempSync(join(tmpdir(), 'map-jr-cache-')), 'cache.mjs'), real = globalThis.fetch;
    await build({entryPoints: [new URL('../../src/nuxt-cache.ts', import.meta.url).pathname], bundle: true, format: 'esm', outfile: out, plugins: [stub], logLevel: 'silent'});
    let hook: any;
    (await import(out)).default({hooks: {hook: (_: string, fn: Function) => { hook = fn; }}});
    const request = (platform: boolean) => {
        const work: Promise<unknown>[] = [], waitUntil = (p: Promise<unknown>) => { work.push(p); };
        const event: any = {isEvent: true, waitUntil, context: platform ? {waitUntil} : {}};
        hook(event);
        return {work, get: async (url: string, init?: RequestInit) => (await event.context.mapJrFetch(url, init)).text() as Promise<string>};
    };
    // Each request to the server waits in `open` until the test answers it, or until its signal ends it.
    let open: ((text: string) => void)[] = [];
    globalThis.fetch = ((_: string, init?: RequestInit) => new Promise((resolve, reject) => {
        open.push(text => resolve(new Response(text)));
        init?.signal?.addEventListener('abort', () => reject(init.signal!.reason));
    })) as any;
    const requests = async (n: number) => { for (let i = 0; i < 200 && open.length < n; i++) await new Promise(r => setTimeout(r, 5)); assert.equal(open.length, n); };
    const within = <T>(p: Promise<T>) => Promise.race([p, new Promise<never>((_, no) => { setTimeout(() => no(new Error('the render waits for a load that never ends')), 2000).unref(); })]);
    try {
        for (const platform of [true, false]) {
            const url = `http://example.test/style-${platform}.json`;
            open = [];
            const first = request(platform).get(url);
            await requests(1);
            if (platform) {
                // The first request ended, so its load never does. The next one loads the style itself.
                const next = request(true).get(url);
                await requests(2);
                open[1]('one');
                assert.equal(await within(next), 'one');
            } else {
                // A Node server makes one request for two renders at the same time.
                const next = request(false).get(url);
                await new Promise(r => setTimeout(r, 50));
                assert.equal(open.length, 1);
                open[0]('one');
                assert.deepEqual(await Promise.all([first, next]), ['one', 'one']);
            }
            // The render after the expiry gets the old copy, and its refresh is under `waitUntil` and does not end with the signal of the render.
            (globalThis as any).expireMapJrCache();
            open = [];
            const stale = request(platform), ac = new AbortController();
            assert.equal(await within(stale.get(url, {signal: ac.signal})), 'one');
            assert.equal(stale.work.length, 1);
            await requests(1);
            ac.abort();
            open[0]('two');
            await within(stale.work[0]);
            assert.equal(await within(request(platform).get(url)), 'two');
        }
        // A render that waits for the load of another render does not end with the signal of that one.
        open = [];
        const url = 'http://example.test/joined.json', ac = new AbortController();
        const first = request(false).get(url, {signal: ac.signal});
        await requests(1);
        const second = request(false).get(url, {signal: new AbortController().signal});
        await new Promise(r => setTimeout(r, 50));
        ac.abort(new Error('the limit of the first render'));
        await assert.rejects(first, /the limit of the first render/);
        await requests(2);
        open[1]('joined');
        assert.equal(await within(second), 'joined');
    } finally {
        globalThis.fetch = real;
        delete (globalThis as any).expireMapJrCache;
    }
});

test('dist/nuxt.js, a module of the build of Nuxt, imports no chunk of the library, such as the chunk of the map (#3392)', async () => {
    const {readFile} = await import('node:fs/promises');
    const code = await readFile(new URL('../../dist/nuxt.js', import.meta.url), 'utf8');
    assert.deepEqual(code.match(/["']\.\/[^"']+["']/g) ?? [], []);
});

test('the copy of parseFontName in src/nuxt-fonts.ts splits a text-font name as the server render does (#3396)', async () => {
    const copy = (await import('../../src/nuxt-fonts.ts')).parseFontName, original = (await import('../../src/style/resolve.ts')).parseFontName;
    for (const name of ['Noto Sans', 'Noto Sans Regular', 'Noto Sans Bold', 'Open Sans Semibold Italic', 'Roboto Condensed Light', 'Metropolis Extra Bold', 'Noto Sans CJK JP Black', 'Klokantech Noto Sans Italic', 'A "quoted" | name', 'Thin'])
        assert.deepEqual(copy(name), original(name), name);
});

test('unicode-range of CSS becomes the code point pairs of Takumi (#3396)', async () => {
    const {unicodeRanges} = await import('../../src/nuxt-fonts.ts');
    assert.deepEqual(unicodeRanges(['U+0000-00FF', 'U+0131', 'u+02??']), [[0, 0xff], [0x131, 0x131], [0x200, 0x2ff]]);
    assert.deepEqual(unicodeRanges('U+0000-00FF, U+0131'), [[0, 0xff], [0x131, 0x131]]);
    assert.equal(unicodeRanges(undefined), undefined);
    assert.equal(unicodeRanges(['nonsense']), undefined);
});

/** Runs the setup with `image.fonts` in a fake Nuxt that records its hooks, and returns it with a function that calls a hook and the warnings. */
const withFonts = (fonts: unknown, modules: string[] = ['@nuxt/fonts'], buildDir = '') => {
    const hooks: Record<string, Function[]> = {}, warn = console.warn, seen: string[] = [];
    const nuxt: any = {options: {modules, buildDir, rootDir: buildDir}, hook: (name: string, fn: Function) => { (hooks[name] ||= []).push(fn); }};
    console.warn = (...args: unknown[]) => { seen.push(args.join(' ')); };
    try { mod.setup({image: {fonts}}, nuxt); } finally { console.warn = warn; }
    const call = async (name: string, ...args: unknown[]) => {
        console.warn = (...a: unknown[]) => { seen.push(a.join(' ')); };
        try { for (const fn of hooks[name] || []) await fn(...args); } finally { console.warn = warn; }
    };
    return {nuxt, call, seen};
};

test('image.fonts adds its families to @nuxt/fonts with global: true and preload: false, by module dependency and in fonts.families (#3396)', () => {
    const nuxt: any = {options: {modules: ['@nuxt/fonts'], mapJr: {image: {fonts: ['Noto Sans', 'Open Sans Bold', 'Open Sans Bold Italic', {name: 'Other', src: 'x.woff2'}]}}}};
    const families = [{name: 'Noto Sans', global: true, preload: false}, {name: 'Open Sans', global: true, preload: false, weights: [700], styles: ['normal', 'italic']}];
    assert.deepEqual(mod.moduleDependencies(nuxt), {'@nuxt/fonts': {optional: true, defaults: {families}}});
    // Without @nuxt/fonts, a module dependency would make Nuxt look for it.
    assert.deepEqual(mod.moduleDependencies({options: {modules: [], mapJr: nuxt.options.mapJr}}), {});
    const {nuxt: n, seen} = withFonts(['Noto Sans']);
    assert.deepEqual(n.options.fonts.families, [{name: 'Noto Sans', global: true, preload: false}]);
    assert.deepEqual(seen, []);
});

test('image.fonts warns for a family without @nuxt/fonts and for an entry that is not a font (#3396)', () => {
    const {seen} = withFonts(['Noto Sans', 3, {name: 'X'}], []);
    assert.equal(seen.length, 3);
    assert.match(seen[0], /^\[map-jr-gl\] E3396 nuxt\.config: mapJr\.image\.fonts\[1\] is not a font/);
    assert.match(seen[1], /E3396 .*mapJr\.image\.fonts\[2\]/);
    assert.match(seen[2], /^\[map-jr-gl\] E13396 .*"Noto Sans".*Add "@nuxt\/fonts" to "modules"/);
    assert.match(withFonts('Noto Sans').seen[0], /E3396 nuxt\.config: mapJr\.image\.fonts is not a font/);
});

test('image.fonts: the faces that @nuxt/fonts resolves, and a file, go to the server assets and to #map-jr-gl/image-fonts before Nitro builds (#3396)', async () => {
    const {mkdtemp, readFile, readdir, writeFile} = await import('node:fs/promises'), {tmpdir} = await import('node:os'), {join} = await import('node:path');
    const dir = await mkdtemp(join(tmpdir(), 'map-jr-gl-fonts-'));
    await writeFile(join(dir, 'own.ttf'), 'own');
    const {call, seen} = withFonts(['Noto Sans', 'Missing Sans', {name: 'Own Serif Bold', src: 'own.ttf'}, {name: 'Gone', src: 'gone.ttf'}], ['@nuxt/fonts'], dir);
    const file = (url: string, text: string) => ({url, readFont: async () => new TextEncoder().encode(text)});
    await call('fonts:resolved', {fontFamily: 'Other', fonts: [{src: [{url: '/o.woff2'}], weight: 400}], files: [file('/o.woff2', 'o')]});
    await call('fonts:resolved', {fontFamily: 'Noto Sans', files: [file('/a.woff2', 'a'), file('/a.woff', 'a1'), file('/b.woff2', 'b')], fonts: [
        {src: [{name: 'Noto Sans'}, {url: '/a.woff2'}, {url: '/a.woff'}], weight: '400', style: 'normal', unicodeRange: ['U+0000-00FF']},
        {src: [{url: '/b.woff2'}], weight: 700, style: 'italic'},
        // (A face without a file that @nuxt/fonts can read is left out.)
        {src: [{url: '/v.woff2'}], weight: '100 900'}]});
    const config: any = {};
    await call('nitro:config', config);
    await call('nitro:build:before');
    assert.deepEqual(config.serverAssets, [{baseName: 'map-jr-gl-fonts', dir: join(dir, 'map-jr-gl-fonts')}]);
    const {fonts} = await import('data:text/javascript,' + encodeURIComponent(config.virtual['#map-jr-gl/image-fonts']()));
    assert.deepEqual(fonts, [
        {file: '0.woff2', name: 'Noto Sans', weight: 400, style: 'normal', unicodeRange: [[0, 255]]},
        {file: '1.woff2', name: 'Noto Sans', weight: 700, style: 'italic'},
        {file: '2.ttf', name: 'Own Serif', weight: 700, style: 'normal'}]);
    assert.deepEqual((await readdir(join(dir, 'map-jr-gl-fonts'))).sort(), ['0.woff2', '1.woff2', '2.ttf']);
    assert.equal(await readFile(join(dir, 'map-jr-gl-fonts/0.woff2'), 'utf8'), 'a');
    assert.equal(seen.length, 2, seen.join('\n'));
    assert.match(seen[0], /^\[map-jr-gl\] E33396 .*gone\.ttf of "Gone"/);
    assert.match(seen[1], /^\[map-jr-gl\] E23396 .*"Missing Sans"/);
});

test('a nested sky or light that is null does not change the hash of <MapJrImage>, and that of the description does (#4157)', async () => {
    const {imageKey} = await import('../../src/nuxt-image-key.ts');
    const entry = (description: Record<string, unknown>) => ({description, width: 800, height: 500, format: 'jpeg' as const, quality: 75, pixelRatios: [1]});
    const a = await imageKey(entry({style: {version: 8}, globalState: {}, data: {g: {properties: {}}}}));
    assert.equal(await imageKey(entry({style: {version: 8, sky: null}, globalState: {light: null}, data: {g: {properties: {sky: null}}}})), a);
    assert.notEqual(await imageKey(entry({style: {version: 8}, sky: null})), a);
    assert.notEqual(await imageKey(entry({style: {version: 8}, light: null})), a);
});

test('<MapJrImage> makes a key of a description that refers to itself, and only a cycle changes the JSON of the key (#5642)', async () => {
    const {imageKey, stable} = await import('../../src/nuxt-image-key.ts');
    const entry = (metadata: unknown) => ({description: {style: 's', layers: [{id: 'a', metadata}]}, width: 800, height: 500, format: 'jpeg' as const, quality: 75, pixelRatios: [1]});
    const toItself: Record<string, unknown> = {n: 1};
    toItself.self = toItself;
    const toParent: Record<string, unknown> = {n: 1};
    toParent.self = [toParent];
    const list: unknown[] = [1];
    list.push(list);
    const key = await imageKey(entry(toItself));
    assert.match(key, /^[0-9a-f]{32}$/);
    assert.equal(await imageKey(entry(toItself)), key);
    const layer = entry(null);
    (layer.description.layers[0] as any).metadata = {n: 1, self: layer.description.layers[0]};
    const others = [entry(toParent), entry(list), layer, entry({n: 1}), entry({n: 1, self: '^4'}), entry({n: 1, self: 4}), entry({n: 1, self: {n: 1}})];
    const keys = await Promise.all(others.map(imageKey));
    assert.equal(new Set([key, ...keys]).size, others.length + 1);
    // An object that is twice in a value and not inside itself is written twice, as two equal objects are.
    const twice = {b: 2, a: null};
    assert.equal(stable({y: [twice, twice], x: twice}), '{"x":{"b":2},"y":[{"b":2},{"b":2}]}');
    assert.equal(await imageKey(entry([twice, twice])), await imageKey(entry([{b: 2}, {b: 2}])));
});
