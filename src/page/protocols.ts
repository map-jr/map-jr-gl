// Custom protocols, as in MapLibre: `addProtocol('name', fn)` makes the library load each URL that starts with
// `name://` through `fn`. The registry is on the page and is the same for every map.

/**
 * A protocol function, with the arguments of MapLibre GL JS. It returns the data of the request. The `type` is `image`
 * for a tile of a `raster` or `raster-dem` source, whose data can also be an `ImageBitmap` or an `HTMLImageElement`.
 */
export type ProtocolFunction = (request: {url: string; type?: string; headers?: Record<string, string>}, abort: AbortController) => Promise<{data: unknown}>;

import type {RequestAnswer} from '../tiles/requests.ts';
import type {RequestTransform} from './map.ts';
import type {ResourceType} from '../compat/compat-types.ts';

declare const __DEV__: boolean;

export const protocols = new Map<string, ProtocolFunction>();
/** Called when the registry changes, so that each map can tell its threads. */
export const protocolListeners = new Set<() => void>();

let warnedPmtiles = false;
/**
 * Loads each URL that starts with `name://` through `fn`, for every map of the page.
 * @param name The scheme of the URLs, without `://`.
 * @param fn The function that returns the data of a request.
 */
export function addProtocol(name: string, fn: ProtocolFunction) {
    // (Accepted with no effect for `pmtiles://` URLs, so the development build warns, once per page: the registry is too.)
    if (__DEV__ && name == 'pmtiles' && !warnedPmtiles) { warnedPmtiles = true; console.warn('[map-jr-gl] E316 addProtocol("pmtiles"): the library reads pmtiles:// URLs itself and does not use this protocol. Remove the addProtocol call.'); }
    protocols.set(name, fn); for (const f of protocolListeners) f();
}
/**
 * Removes a protocol that `addProtocol` added.
 * @param name The scheme of the URLs, without `://`.
 */
export function removeProtocol(name: string) { protocols.delete(name); for (const f of protocolListeners) f(); }

/** The data that a protocol returned, as bytes: tiles come as buffers, and JSON as objects or text. */
export function toBytes(data: unknown): ArrayBuffer {
    // (A copy: the bytes go to a worker, and the buffer of the protocol must stay whole. A protocol can give the same
    // buffer for two requests, or keep it.)
    if (data instanceof ArrayBuffer) return data.slice(0);
    if (ArrayBuffer.isView(data)) return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    return new TextEncoder().encode(typeof data === 'string' ? data : JSON.stringify(data)).buffer as ArrayBuffer;
}

/**
 * What to do with one request: `transformRequest` (`transform`) first, then the protocol of `addProtocol` for the scheme
 * of the URL. It returns the URL and the options of the request, or the data that the protocol returned. A map and the
 * standalone queries (src/tile-query.ts) share it, so that both follow the same order. The protocol's controller is
 * aborted with `signal`, and `track` holds it while the protocol runs.
 */
export async function answer(url: string, kind: string, transform?: RequestTransform | null, signal?: AbortSignal | null, track?: Set<AbortController>): Promise<RequestAnswer> {
    // (`RasterTile` is the kind of a `raster` or `raster-dem` tile on the way to this function only.)
    const image = kind === 'RasterTile' || kind === 'Image' || kind === 'SpriteImage';
    if (kind === 'RasterTile') kind = 'Tile';
    const t = transform?.(url, kind as ResourceType), to = t?.url ?? url, protocol = protocols.get(to.slice(0, to.indexOf(':')));
    if (!protocol) return {url: to, headers: t?.headers, credentials: t?.credentials, referrerPolicy: t?.referrerPolicy};
    const ac = new AbortController(), stop = () => ac.abort(), g = globalThis as any;
    if (signal?.aborted) stop();
    signal?.addEventListener('abort', stop);
    track?.add(ac);
    try {
        // An image tile, an image (`loadImage`, `addImage` by URL, an image source) and a sprite image have the type
        // `image` and the `accept` header of MapLibre GL JS (#603, #651). The protocol can answer with the bytes of the
        // file or with a decoded image, which is copied as bytes are: the copy can go to another thread. A vector tile,
        // a glyph range and a font file have the type `arrayBuffer`, as in MapLibre GL JS (#1675).
        const {data} = await protocol({url: to, type: image ? 'image' : kind === 'Tile' || kind === 'Glyphs' || kind === 'Font' ? 'arrayBuffer' : 'json', headers: image ? {...t?.headers, accept: 'image/webp,*/*'} : t?.headers}, ac);
        // (A worker has no `HTMLImageElement`, and Node has no `ImageBitmap`: the standalone queries run there.)
        const out = image && (g.ImageBitmap && data instanceof g.ImageBitmap || g.HTMLImageElement && data instanceof g.HTMLImageElement) ? await createImageBitmap(data as ImageBitmap) : toBytes(data);
        if (ac.signal.aborted) { (out as Partial<ImageBitmap>).close?.(); throw new Error(`[map-jr-gl] E24 the request to ${to} was aborted.`); }
        return {data: out};
    } finally { track?.delete(ac); signal?.removeEventListener('abort', stop); }
}
