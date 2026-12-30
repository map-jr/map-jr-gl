/**
 * The module for Nuxt: `modules: ['@map-jr/map-jr-gl/nuxt']` in nuxt.config.
 *
 * It provides the components of `@map-jr/map-jr-gl/vue` (`MapJr`, `MapOverlay`, `MapImage`).
 * Nuxt then also has `LazyMapJr`: the code of the map is a file of its own, and with `hydrate-on-visible` it loads
 * when the map comes into view. It provides the composables (`useMapJr`, `useMapInstance`, `useMapFeatures`, `useMapSource`) and the controls. The controls
 * get longer names, because `scale` and `navigation` are common words: `navigationControl()`, `scaleControl()`,
 * `fullscreenControl()`, `geolocateControl()`, `terrainControl()`, `globeControl()`,
 * `colorSchemeControl()`, `stylesControl()`, `customControl()`.
 */
// @ts-ignore: the kit of Nuxt comes with the application, it is not a dependency of this library
import {addComponent, addImports, addPluginTemplate, addTemplate, defineNuxtModule} from '@nuxt/kit';
// (The module runs in Node.js, and the types of Node.js are not in the tsconfig of the library.)
// @ts-ignore
import {createRequire} from 'node:module';
// @ts-ignore
import {dirname, join} from 'node:path';
// @ts-ignore
import {fileURLToPath} from 'node:url';
import {addImageFonts, fontsDependency} from './nuxt-fonts.ts';

// (The type is written out, so that the declaration of this file does not need the types of Nuxt: with them installed,
// the compiler writes a declaration that names types it does not import.)
const nuxtModule: any = defineNuxtModule({
    meta: {name: '@map-jr/map-jr-gl', configKey: 'mapJr'},
    // The families of `image.fonts` go to @nuxt/fonts before it starts, whatever the order of `modules` (#3396).
    moduleDependencies: (nuxt: any) => fontsDependency(nuxt, nuxt.options.mapJr?.image?.fonts),
    setup(options: Record<string, unknown> | undefined, nuxt: any) {
        // Nuxt passes the key `mapJr` of nuxt.config and the options in `modules` here. The module has the options `cache`, `preload`
        // and `image.fonts` (#1241, #3393, #3394, #3396).
        const {cache, preload, image, ...rest} = (options || {}) as Record<string, any>;
        const keys = [...Object.keys(rest), ...Object.keys(image || {}).filter(key => key !== 'fonts').map(key => 'image.' + key)].map(key => `"${key}"`).join(', ');
        if (keys) console.warn(`[map-jr-gl] E1241 nuxt.config: the module @map-jr/map-jr-gl/nuxt has the options "cache", "preload" and "image.fonts", so it ignores ${keys}. Remove them, and set the props of <MapJr> instead.`);
        // (By package specifier, so that the generated `components.d.ts` and `imports.d.ts` take the types from `exports`.)
        const vue = '@map-jr/map-jr-gl/vue', controls = '@map-jr/map-jr-gl/controls';
        // Vite 5 to 7 in development must not pre-bundle the package, or the tile worker file is missing (docs/reference/loading.md). Vite 8 needs no entry; it stays for older versions.
        const deps = ((nuxt.options.vite ||= {}).optimizeDeps ||= {});
        deps.exclude = [...(deps.exclude || []), '@map-jr/map-jr-gl', vue, controls];
        // `MapJr` and `LazyMapJr` come from dist/nuxt-map-jr.js, which only passes `MapJr` of `@map-jr/map-jr-gl/vue` on (build.mjs writes it). With the
        // file of `@map-jr/map-jr-gl/vue` itself, a page that also imports `MapOverlay`, `MapImage` or a composable gets the warning
        // INEFFECTIVE_DYNAMIC_IMPORT from the bundler (#4747). (The code of the map loads with `import()` in both cases.)
        addComponent({name: 'MapJr', export: 'MapJr', filePath: join(here, 'nuxt-map-jr.js')});
        for (const name of ['MapOverlay', 'MapImage']) addComponent({name, export: name, filePath: vue});
        addImports(['useMapJr', 'useMapInstance', 'useMapFeatures', 'useMapSource'].map(name => ({name, from: vue})));
        addImports(['navigation', 'scale', 'fullscreen', 'geolocate', 'terrain', 'globe', 'colorScheme', 'styles', 'custom'].map(name => ({name, as: name + 'Control', from: controls})));

        // A page that imports `createMap` has no preload link for the worker file and its parts: the renderer of Nuxt writes one for
        // each script that a chunk names, and the map loads the files that it needs itself (#5133).
        // (The manifest has each file twice, by its source and by its name in the build, and the renderer reads the second entry, which has no `src`.)
        nuxt.hook('build:manifest', (manifest: Record<string, {file?: string; src?: string; preload?: boolean; prefetch?: boolean}>) => {
            const entries = Object.values(manifest), files = new Set(entries.filter(e => /map-jr-gl-worker(-\w+)?\.js$/.test(e.src ?? '')).map(e => e.file));
            for (const e of entries) if (files.has(e.file)) e.preload = e.prefetch = false;
        });

        // The rasterizer of renderToImage for server code (#3392).
        addRasteriser(nuxt);

        // <MapJrImage>, its Nitro plugin and the route /_map-jr/** (#3395).
        addImage(nuxt);

        // The cache of the requests of the server render of `<MapJr ssr>` (#3393).
        if (cache) addCache(nuxt, cache);

        // The preload links for the tiles of the first view of `<MapJr ssr>` (#3394).
        if (preload) addPreload(preload);

        // The fonts of the labels of <MapJrImage>, from @nuxt/fonts or from files (#3396).
        addImageFonts(nuxt, image?.fonts);
    },
});
export default nuxtModule;

/** The module that server code imports the rasterizer from: `import {getRasteriser} from '#map-jr-gl/rasteriser'`. */
const RASTERISER = '#map-jr-gl/rasteriser';
const here = dirname(fileURLToPath(import.meta.url));

function addRasteriser(nuxt: any) {
    // (Both files have the same types.)
    const typed = (config: any) => { ((config.compilerOptions ||= {}).paths ||= {})[RASTERISER] = [join(here, 'types/nuxt-rasteriser-node.d.ts')]; };
    // (The type check of the application reads the server routes too: the types of `$fetch` import them, #5370.)
    nuxt.hook('prepare:types', ({tsConfig}: any) => typed(tsConfig));
    nuxt.hook('nitro:config', (config: any) => {
        // (A module of Nitro runs for each Nitro of the build, also for the one that prerenders the pages of `nuxt generate`,
        // so each Nitro chooses the build of Takumi for its own preset.)
        (config.modules ||= []).push(rasteriserForPreset);
        typed((config.typescript ||= {}).tsConfig ||= {});
    });
}

/**
 * Points `#map-jr-gl/rasteriser` at the build of Takumi for the preset of `nitro`. A preset without Node.js (`node: false`
 * in Nitro: Cloudflare, Vercel Edge, Netlify Edge, Deno Deploy) takes `@takumi-rs/wasm`, and every other preset takes
 * `@takumi-rs/core`. An application that does not import the module needs neither package.
 */
function rasteriserForPreset(nitro: any) {
    const edge = nitro.options.node === false;
    const [takumiPackage, file] = edge ? ['@takumi-rs/wasm', 'nuxt-rasteriser-wasm.js'] : ['@takumi-rs/core', 'nuxt-rasteriser-node.js'];
    // (unwasm, the plugin of Nitro for WebAssembly, loads the `.wasm` file of Takumi as a WebAssembly.Module.)
    if (edge) {
        nitro.options.experimental.wasm = true;
        nitro.hooks.hook('rollup:before', (_: any, config: any) => { config.plugins = [optionalReact, config.plugins]; });
    }
    // (A function: Nitro calls it only when server code imports the module, so the check below runs only then.)
    nitro.options.virtual[RASTERISER] = () => {
        try {
            createRequire(join(here, file)).resolve(takumiPackage);
        } catch {
            // E3392: Server code imports `#map-jr-gl/rasteriser`, and the build of Takumi for the Nitro preset is not
            // installed. A preset for an edge runtime needs `@takumi-rs/wasm`, and any other preset, `nuxt dev` and the
            // prerendering of routes need `@takumi-rs/core`. Install the package that the message names, version 2.20 or later.
            throw new Error(`[map-jr-gl] E3392 #map-jr-gl/rasteriser: the Nitro preset "${nitro.options.preset}" needs the package ${takumiPackage}, and it is not installed. Install it: npm install ${takumiPackage}`);
        }
        return `export {getRasteriser} from ${JSON.stringify(join(here, file))};`;
    };
}

/**
 * Since version 2.25 `@takumi-rs/wasm` loads code with an optional `import('react')`, and the build of Nitro for an edge preset stops
 * when it cannot resolve an import (#5943). Without `react`, Takumi gets an empty module, which it takes as no React. An
 * application that has `react` keeps it, and so does each other package.
 */
const NO_REACT = '\0map-jr:no-react';
const optionalReact: any = {
    name: 'map-jr:optional-react',
    async resolveId(this: any, id: string, importer?: string) {
        if (id !== 'react' || !/[\\/]@takumi-rs[\\/]/.test(importer || '')) return null;
        return await this.resolve(id, importer, {skipSelf: true}).catch(() => null) || NO_REACT;
    },
    load: (id: string) => id === NO_REACT ? 'export default {};' : null,
};

/** The styles of `<MapJrImage>`. A Content Security Policy allows a file of the application, and it blocks `style` attributes (#5365). */
const IMAGE_CSS = '.map-jr-image{margin:0}.map-jr-image>img{display:block;max-width:100%;height:auto}.map-jr-image-attribution{font:11px/1.4 sans-serif;color:#555;padding:2px 0}';

/**
 * Adds `<MapJrImage>`, the Nitro plugin that keeps the registry of its images, and the route `/_map-jr/**` that renders them
 * (src/nuxt-image.ts, src/nuxt-image-server.ts, src/nuxt-image-route.ts).
 */
function addImage(nuxt: any) {
    const file = '@map-jr/map-jr-gl/nuxt-image';
    addComponent({name: 'MapJrImage', export: 'MapJrImage', filePath: file});
    nuxt.options.vite.optimizeDeps.exclude.push(file);
    // (First, so that the CSS of the application comes after it.)
    (nuxt.options.css ||= []).unshift(addTemplate({filename: 'map-jr-image.css', write: true, getContents: () => IMAGE_CSS}).dst);
    nuxt.hook('nitro:config', (config: any) => {
        (config.plugins ||= []).push(join(here, 'nuxt-image-server.js'));
        (config.handlers ||= []).push({route: '/_map-jr/**', handler: join(here, 'nuxt-image-route.js')});
        (config.modules ||= []).push((nitro: any) => {
            // The rasterizer of the route. The plugin is in every application with the module, so an application without the package
            // of Takumi still builds: the route then answers with the error E3392, which names the package.
            nitro.options.virtual['#map-jr-gl/image-rasteriser'] = () => {
                try {
                    return nitro.options.virtual[RASTERISER]();
                } catch (e) {
                    return `export const getRasteriser = () => Promise.reject(new Error(${JSON.stringify((e as Error).message)}));`;
                }
            };
        });
    });
}

/**
 * Writes `<link rel="preload" as="fetch" crossorigin>` into the head of the page for each tile and each other file of the first view
 * of `<MapJr ssr>` (`tiles` and `resources` of `renderFirstView`). A plugin of the Vue app of the server provides the function that `MapJr` calls with the
 * URLs (`useHead` needs the context of the app, which `MapJr` has lost after its first `await`). The client bundle has no code of it.
 */
function addPreload(preload: unknown) {
    // E13394: The option `preload` of the module has a value other than `true` or `false`, and the module does not write preload links.
    if (preload !== true) return console.warn(`[map-jr-gl] E13394 nuxt.config: the option "preload" of the module @map-jr/map-jr-gl/nuxt is ${JSON.stringify(preload)}, so the module does not write preload links. Write preload: true or preload: false.`);
    // (A file of the sprite has the media query of its pixel ratio: the map loads the @2x files when the pixel ratio is above 1.)
    addPluginTemplate({filename: 'map-jr-gl-preload.server.mjs', mode: 'server', getContents: () =>
        `import {defineNuxtPlugin, useHead} from '#imports';\nexport default defineNuxtPlugin(app => { app.vueApp.provide('map-jr-gl:preload', (tiles, files) => app.runWithContext(() => useHead({link: [...tiles.map(url => ({url})), ...files].map(f => ({rel: 'preload', as: 'fetch', crossorigin: 'anonymous', href: f.url, media: f.pixelRatio && (f.pixelRatio > 1 ? '(min-resolution: 1.01dppx)' : '(max-resolution: 1dppx)')}))}))); });\n`});
}

/** The options of `cache`, with the names of the cache of Nitro, and their defaults. */
const CACHE_DEFAULTS = {maxAge: 3600, swr: true, base: 'map-jr', tiles: false};
const CACHE_OPTIONS = '#map-jr-gl/cache-options';

/**
 * Caches the requests of the server render of `<MapJr ssr>` in the storage of Nitro, with `defineCachedFunction` (the plugin
 * of Nitro in src/nuxt-cache.ts). That plugin puts the `fetch` of the cache on each request, and a plugin of the Vue app of the
 * server provides it to `MapJr`. Both run on the server only, so the client bundle has neither.
 */
function addCache(nuxt: any, cache: unknown) {
    const o = {...CACHE_DEFAULTS, ...(cache === true ? {} : cache as object)} as Record<string, unknown>;
    const wrong = wrongCacheOption(cache, o);
    if (wrong) {
        const [option, setting] = wrong;
        // E13393: The option `cache` of the module, or one of its keys, has a value that the module does not take, and the
        // module does not cache. `cache` is `true` or an object with the keys that the message lists.
        return console.warn(`[map-jr-gl] E13393 nuxt.config: the option "${option}" of the module @map-jr/map-jr-gl/nuxt is ${setting}, so the module does not cache. Write cache: true, or an object with maxAge (seconds, more than 0), swr (true or false), base (the name of a storage mount) and tiles (true or false).`);
    }
    const file = join(here, 'nuxt-cache.js');
    addPluginTemplate({filename: 'map-jr-gl-cache.server.mjs', mode: 'server', getContents: () =>
        `import {defineNuxtPlugin} from '#app';\nexport default defineNuxtPlugin(app => { const f = app.ssrContext?.event?.context.mapJrFetch; if (f) app.vueApp.provide('map-jr-gl:fetch', f); });\n`});
    nuxt.hook('nitro:config', (config: any) => {
        // A mount that the application has not set up gets a bounded LRU in memory (the driver of unstorage, which Nitro resolves).
        // (A mount of `devStorage` replaces it in `nuxt dev`.)
        (config.storage ||= {})[o.base as string] ||= {driver: 'lru-cache', maxSize: 64 * 1024 * 1024};
        (config.virtual ||= {})[CACHE_OPTIONS] = `export default ${JSON.stringify(o)};`;
        (config.plugins ||= []).push(file);
        // (Bundled into the server, so that it imports the runtime of Nitro that the server has.)
        ((config.externals ||= {}).inline ||= []).push(file);
    });
}

/** The name of the option of `cache` that has a value the module does not take, and that value as JSON, or nothing. */
function wrongCacheOption(cache: unknown, o: Record<string, unknown>): [string, string] | undefined {
    if (typeof cache !== 'object' && cache !== true) return ['cache', JSON.stringify(cache)];
    const key = Object.keys(o).find(k => !(k in CACHE_DEFAULTS) || typeof o[k] !== typeof CACHE_DEFAULTS[k as keyof typeof CACHE_DEFAULTS] || (k === 'maxAge' && !((o[k] as number) > 0)) || (k === 'base' && !o[k]));
    return key ? ['cache.' + key, JSON.stringify(o[key])] : undefined;
}

/**
 * Puts the code of the message in the field `code` of the error, as `withCode` of src/tiles/requests.ts does. The build wraps
 * each coded `new Error` of src/ in it; with a copy here, it does not import that file, which would make this module of the
 * build of Nuxt load the chunk of the map (#3392).
 */
function withCode<T extends Error>(error: T): T {
    const code = /^\[map-jr-gl\] (E\d+) /.exec(error.message)?.[1];
    if (code) (error as T & {code?: string}).code = code;
    return error;
}
