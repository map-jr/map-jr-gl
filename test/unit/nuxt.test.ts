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

test('components and composables are registered by package specifier', () => {
    assert.deepEqual(calls.components.map((c: any) => [c.name, c.filePath]),
        [['MapJr', '@map-jr/map-jr-gl/vue'], ['MapOverlay', '@map-jr/map-jr-gl/vue'], ['MapImage', '@map-jr/map-jr-gl/vue'], ['MapJrImage', '@map-jr/map-jr-gl/nuxt-image']]);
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
        assert.equal(seen.length, 0);
        mod.setup({style: 'x'}, {options: {}, hook});
    } finally { console.warn = warn; }
    assert.equal(seen.length, 1);
    assert.match(seen[0], /^\[map-jr-gl\] E1241 nuxt\.config: .*has no options, so it ignores "style"\./);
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
    const a = imageKey(entry({style: 's', initialView: {center: [1, 2], zoom: 3}}));
    assert.match(a, /^[0-9a-f]{16}$/);
    assert.equal(imageKey(entry({initialView: {zoom: 3, center: [1, 2]}, sources: null, style: 's'})), a);
    assert.notEqual(imageKey(entry({style: 's', initialView: {center: [1, 2], zoom: 4}})), a);
    assert.notEqual(imageKey({...entry({style: 's', initialView: {center: [1, 2], zoom: 3}}), width: 801}), a);
    assert.equal(imagePath(a, 'jpeg', 1), `/_map-jr/${a}.jpg`);
    assert.equal(imagePath(a, 'png', 2), `/_map-jr/${a}-2x.png`);
});

test('dist/nuxt.js, a module of the build of Nuxt, imports no chunk of the library, such as the chunk of the map (#3392)', async () => {
    const {readFile} = await import('node:fs/promises');
    const code = await readFile(new URL('../../dist/nuxt.js', import.meta.url), 'utf8');
    assert.deepEqual(code.match(/["']\.\/[^"']+["']/g) ?? [], []);
});
