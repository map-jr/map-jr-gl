/**
 * The rasterizer of the module for Nuxt on a Nitro preset without Node.js (Cloudflare and other edge runtimes):
 * `import {getRasteriser} from '#map-jr-gl/rasteriser'` in server code. The module (src/nuxt.ts) points that import at
 * this file and turns on the support of Nitro for WebAssembly (`experimental.wasm`), which loads the `.wasm` file below as
 * a `WebAssembly.Module`.
 */
import type {Rasteriser} from './server';
// @ts-ignore: an optional peer dependency; the module checks that it is installed when Nitro builds the server
import init, {Renderer} from '@takumi-rs/wasm';
// @ts-ignore: unwasm, the plugin of Nitro for WebAssembly, reads the suffix `?module`
import wasm from '@takumi-rs/wasm/takumi_wasm_bg.wasm?module';

let ready: Promise<Rasteriser> | undefined;

/**
 * Returns the `Renderer` of `@takumi-rs/wasm`, for the option `rasteriser` of `renderToImage`. Each instance of the Worker
 * has one: the first call initializes the WebAssembly module and creates it.
 */
export function getRasteriser(): Promise<Rasteriser> {
    return ready ||= init({module_or_path: wasm}).then(() => new Renderer() as Rasteriser, (e: unknown) => { ready = undefined; throw e; });
}
