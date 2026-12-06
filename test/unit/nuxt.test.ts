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
    assert.match(seen[0], /^\[map-jr-gl\] E1241 nuxt\.config: .*has only the option "image\.fonts", so it ignores "style"\./);
    // image.fonts is an option (#3396); another key of image is not.
    seen.length = 0;
    console.warn = (...args: unknown[]) => { seen.push(args.join(' ')); };
    try { mod.setup({image: {fonts: [], size: 1}}, {options: {}, hook}); } finally { console.warn = warn; }
    assert.equal(seen.length, 1);
    assert.match(seen[0], /ignores "image\.size"\./);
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
