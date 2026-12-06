/**
 * The rasterizer of the module for Nuxt on a Nitro preset for Node.js: `import {getRasteriser} from '#map-jr-gl/rasteriser'`
 * in server code. The module (src/nuxt.ts) points that import at this file or at src/nuxt-rasteriser-wasm.ts.
 */
import type {Rasteriser} from './server';

let ready: Promise<Rasteriser> | undefined;

/**
 * Returns the `Renderer` of `@takumi-rs/core`, for the option `rasteriser` of `renderToImage`. The server process has one,
 * which the first call creates.
 */
export function getRasteriser(): Promise<Rasteriser> {
    // @ts-ignore: an optional peer dependency; the module checks that it is installed when Nitro builds the server
    return ready ||= import('@takumi-rs/core').then((m: any) => new m.Renderer() as Rasteriser, (e: unknown) => { ready = undefined; throw e; });
}
