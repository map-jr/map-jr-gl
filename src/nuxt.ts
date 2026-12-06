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
import {addComponent, addImports, defineNuxtModule} from '@nuxt/kit';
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
        // Nuxt passes the key `mapJr` of nuxt.config and the options in `modules` here. The module has only `image.fonts` (#1241, #3396).
        const image = options?.image as Record<string, unknown> | undefined;
        const keys = [...Object.keys(options || {}).filter(key => key !== 'image'), ...Object.keys(image || {}).filter(key => key !== 'fonts').map(key => 'image.' + key)].map(key => `"${key}"`).join(', ');
        if (keys) console.warn(`[map-jr-gl] E1241 nuxt.config: the module @map-jr/map-jr-gl/nuxt has only the option "image.fonts", so it ignores ${keys}. Remove these keys of "mapJr" and of the options of the module in "modules", and set the props of <MapJr> instead.`);
        // (By package specifier, so that the generated `components.d.ts` and `imports.d.ts` take the types from `exports`.)
        const vue = '@map-jr/map-jr-gl/vue', controls = '@map-jr/map-jr-gl/controls';
        // Vite in development must not pre-bundle the package, or the URL of the tile worker breaks (docs/guide/loading.md).
        const deps = ((nuxt.options.vite ||= {}).optimizeDeps ||= {});
        deps.exclude = [...(deps.exclude || []), '@map-jr/map-jr-gl', vue, controls];
        for (const name of ['MapJr', 'MapOverlay', 'MapImage']) addComponent({name, export: name, filePath: vue});
        addImports(['useMapJr', 'useMapInstance', 'useMapFeatures', 'useMapSource'].map(name => ({name, from: vue})));
        addImports(['navigation', 'scale', 'fullscreen', 'geolocate', 'terrain', 'globe', 'colorScheme', 'styles', 'custom'].map(name => ({name, as: name + 'Control', from: controls})));

        // The rasterizer of renderToImage for server code (#3392).
        addRasteriser(nuxt);

        // <MapJrImage>, its Nitro plugin and the route /_map-jr/** (#3395).
        addImage(nuxt);

        // The fonts of the labels of <MapJrImage>, from @nuxt/fonts or from files (#3396).
        addImageFonts(nuxt, image?.fonts);
    },
});
export default nuxtModule;

/** The module that server code imports the rasterizer from: `import {getRasteriser} from '#map-jr-gl/rasteriser'`. */
const RASTERISER = '#map-jr-gl/rasteriser';
const here = dirname(fileURLToPath(import.meta.url));

function addRasteriser(nuxt: any) {
    nuxt.hook('nitro:config', (config: any) => {
        // (A module of Nitro runs for each Nitro of the build, also for the one that prerenders the pages of `nuxt generate`,
        // so each Nitro chooses the build of Takumi for its own preset.)
        (config.modules ||= []).push(rasteriserForPreset);
        // (Both files have the same types.)
        const paths = (((config.typescript ||= {}).tsConfig ||= {}).compilerOptions ||= {}).paths ||= {};
        paths[RASTERISER] = [join(here, 'types/nuxt-rasteriser-node.d.ts')];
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
    if (edge) nitro.options.experimental.wasm = true;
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
 * Adds `<MapJrImage>`, the Nitro plugin that keeps the registry of its images, and the route `/_map-jr/**` that renders them
 * (src/nuxt-image.ts, src/nuxt-image-server.ts, src/nuxt-image-route.ts).
 */
function addImage(nuxt: any) {
    const file = '@map-jr/map-jr-gl/nuxt-image';
    addComponent({name: 'MapJrImage', export: 'MapJrImage', filePath: file});
    nuxt.options.vite.optimizeDeps.exclude.push(file);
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
 * Puts the code of the message in the field `code` of the error, as `withCode` of src/tiles/requests.ts does. The build wraps
 * each coded `new Error` of src/ in it; with a copy here, it does not import that file, which would make this module of the
 * build of Nuxt load the chunk of the map (#3392).
 */
function withCode<T extends Error>(error: T): T {
    const code = /^\[map-jr-gl\] (E\d+) /.exec(error.message)?.[1];
    if (code) (error as T & {code?: string}).code = code;
    return error;
}
