/**
 * The plugin of Nitro that caches the requests of the server render of `<MapJr ssr>` (#3393). The module for Nuxt
 * (src/nuxt.ts) adds it when the option `cache` is on, with the options of that option. It wraps `fetch` with
 * `defineCachedFunction` of Nitro and puts that `fetch` on each request as `event.context.mapJrFetch`, where a plugin of the
 * Vue app of the server reads it.
 */
// @ts-ignore: Nitro resolves `#imports` in the build of the server of the application
import {defineCachedFunction, useStorage} from '#imports';
// @ts-ignore: a module of the build of the server, which the module for Nuxt writes
import options from '#map-jr-gl/cache-options';

/** The options of `cache` of the module, with their defaults filled in. */
interface CacheOptions {
    maxAge: number;
    swr: boolean;
    base: string;
    tiles: boolean;
}

/** A response in the store: its status, its headers and its body in base64. A response that is not stored is `live`. */
type Stored = {status: number; headers: [string, string][]; body: string; live?: undefined} | {live: Response};

/** The largest body that the cache stores, in bytes. A larger response passes through. */
const MAX_BODY = 8 * 1024 * 1024;
/** How long the render goes without the cache after the store failed, in milliseconds. */
const PAUSE = 60000;
/** The reason with which the signal of a render ends the load that it started. */
const STOPPED = new DOMException('The render that started this request ended.', 'AbortError');

/** The `Range` header of the `init` of a request, or null. */
const rangeOf = (init?: RequestInit) => new Headers(init?.headers).get('range');

/**
 * Whether the cache keeps a range read (#3413): a single `bytes=start-end` range that begins at byte 0, which is the header,
 * the root directory and the metadata of a PMTiles archive (the analogue of TileJSON), or any single range with `tiles`
 * true, which adds the leaf directories and the tiles. The key of the cache has the range.
 */
const keepsRange = (range: string, tiles: boolean) => /^bytes=(\d+)-\d+$/.exec(range)?.[1] !== undefined && (tiles || /^bytes=0-/.test(range));

/**
 * Whether a request is a request of a tile: a URL whose path ends in
 * three numbers, `/z/x/y` with an optional `@2x` and extension. The cache leaves tiles out unless `tiles` is true.
 */
const isTile = (url: string) => /\/\d+\/\d+\/\d+(?:@\d+(?:\.\d+)?x)?(?:\.\w+)?$/.test(url.replace(/[?#].*/, ''));

/**
 * Whether a request is a request of a glyph file: a URL whose path ends in the range of the file, such as `/0-255.pbf`. The cache
 * keeps a glyph file also when `tiles` is false, although its type is protobuf as that of a vector tile (#3689).
 */
const isGlyphs = (url: string) => /\/\d+-\d+\.pbf$/.test(url.replace(/[?#].*/, ''));

function toBase64(bytes: Uint8Array): string {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
}

/** Reads the body of a response that can be stored, up to `MAX_BODY` bytes. A larger one stays live, with the part that was read. */
async function store(res: Response, tiles: boolean, range?: string | null): Promise<Stored> {
    const type = res.headers.get('content-type') || '';
    // (A server that ignores `Range` answers 200 with the whole file, which is not the range: it is not kept. A 206 keeps only when its Content-Range starts where the request did.)
    if (range && (res.status !== 206 || res.headers.get('content-range')?.split(/[ -]/)[1] !== /^bytes=(\d+)/.exec(range)?.[1])) return {live: res};
    if (!res.ok || !res.body || +(res.headers.get('content-length') ?? 0) > MAX_BODY || (!tiles && /protobuf|vector-tile/.test(type))) return {live: res};
    const reader = res.body.getReader(), parts: Uint8Array[] = [];
    let size = 0;
    for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        parts.push(value);
        if ((size += value.length) > MAX_BODY) return {live: new Response(new ReadableStream({
            start: c => parts.forEach(p => c.enqueue(p)),
            pull: async c => { const r = await reader.read(); if (r.done) c.close(); else c.enqueue(r.value); },
            cancel: reason => reader.cancel(reason),
        }), res)};
    }
    const bytes = new Uint8Array(size);
    for (let i = 0, at = 0; i < parts.length; at += parts[i++].length) bytes.set(parts[i], at);
    // (The body is decompressed, so the encoding and the length of the response do not apply to it.)
    const headers = [...res.headers].filter(([k]) => !/^(content-encoding|content-length|transfer-encoding|set-cookie)$/i.test(k));
    return {status: res.status, headers, body: toBase64(bytes)};
}

/** The plugin of Nitro. */
export default (nitroApp: any) => {
    const o: CacheOptions = options;
    let pausedUntil = 0, warned = false;
    // A store that fails does not fail the render: the read finds nothing, the write is left out, and the render goes on
    // without the cache for a minute. (Wrapped here, and not left to Nitro, which logs each failure as an error.)
    const mount = useStorage().getMount(o.base + ':');
    if (mount.base === o.base.replace(/[:/]+$/, '') + ':') for (const name of ['getItem', 'setItem', 'removeItem']) {
        const method = mount.driver[name];
        if (method) mount.driver[name] = async (...args: unknown[]) => {
            try {
                return await method.apply(mount.driver, args);
            } catch (e) {
                pausedUntil = Date.now() + PAUSE;
                const cause = (e as Error)?.message ?? e;
                // E3393: The storage mount of the cache of the module for Nuxt failed, for example because its server cannot
                // be reached. The server render goes on without the cache for a minute and then tries the store again. The
                // warning is written once for each process of the server.
                if (!warned) console.warn(`[map-jr-gl] E3393 nuxt.config: the storage "${o.base}" of the option "cache" failed, so the server render of <MapJr ssr> does not use the cache for a minute: ${cause}. Check the mount "${o.base}" of nitro.storage.`);
                warned = true;
                return name === 'getItem' ? null : undefined;
            }
        };
    }
    // (Wrapped, not passed by reference: Cloudflare Workers reject calls to a detached global `fetch`.)
    const load = async (_event: unknown, url: string, init?: RequestInit): Promise<Stored> => store(await fetch(url, init), o.tiles || isGlyphs(url), rangeOf(init));
    // (The event is the first argument, so that Nitro gives a refresh in the background and the write to the store to `event.waitUntil`.)
    const create = () => defineCachedFunction(load, {
        name: 'fetch', group: 'map-jr-gl', base: o.base, maxAge: o.maxAge, swr: o.swr,
        // (A response that followed a redirect is stored apart from one with `redirect: 'manual'`, which `allowHosts` uses.)
        getKey: async (_event: unknown, url: string, init?: RequestInit) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode((init?.redirect ?? '') + ' ' + url + (rangeOf(init) ? ' ' + rangeOf(init) : ''))))].map(b => b.toString(16).padStart(2, '0')).join(''),
        validate: (entry: {value?: Stored}) => !!entry.value && !entry.value.live,
    });
    const shared = create();
    nitroApp.hooks.hook('request', (event: any) => {
        let own: typeof shared | undefined;
        event.context.mapJrFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
            const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, range = rangeOf(init);
            if (Date.now() < pausedUntil || !/^https?:/i.test(url) || (init?.method && init.method !== 'GET') || (typeof input === 'object' && 'headers' in input && input.headers.has('range')) || (range !== null && !keepsRange(range, o.tiles)) || (!o.tiles && isTile(url))) return fetch(input, init);
            // On Cloudflare Workers (the platform has `waitUntil`), the promises and the bodies of a request end with it, and Nitro
            // keeps the promise of each open load in the function. So each request has its own function there: a load that was cut off
            // does not block later requests, and no request reads the body of another one (#5271). The store is the same.
            const cached = event.context.waitUntil ? own ??= create() : shared;
            const signal = init?.signal;
            for (;;) {
                const ac = new AbortController(), stop = () => ac.abort(STOPPED);
                if (signal?.aborted) stop();
                signal?.addEventListener('abort', stop);
                try {
                    const v: Stored = await cached(event, url, {...init, signal: ac.signal});
                    // (A response that is not stored can reach two renders that requested it at the same time.)
                    if (v.live) return v.live.clone();
                    // (A refresh can still run in the background. It does not end with the signal of the render that started it.)
                    signal?.removeEventListener('abort', stop);
                    return new Response(Uint8Array.from(atob(v.body), c => c.charCodeAt(0)), {status: v.status, headers: v.headers});
                } catch (e) {
                    signal?.removeEventListener('abort', stop);
                    if (signal?.aborted) throw signal.reason;
                    // (Another render started this load, and its signal ended it. This render loads again, within its own limit.)
                    if (e !== STOPPED) throw e;
                }
            }
        };
    });
};
