import {part} from '../engine/parts.ts';
import {httpError, requestError} from './requests.ts';
import {MAX_TILE_BYTES, readBody} from './bounds.ts';

type Fetch = typeof fetch;
/**
 * What a fetch of a tile tells its caller: `missing` for a tile that the server does not have (404), and `expires`,
 * the time (`Date.now()`) after which the tile is out of date. As in MapLibre GL JS, `max-age` of `Cache-Control` gives
 * it, or else `Expires` when the response has no `Cache-Control`. `etag` is the `ETag` of the response: a reload that the
 * server answers with 304 (not modified) reaches the page as a 200 with the same `ETag` (#2136).
 */
declare const __DEV__: boolean;
export interface TileFetchState { missing?: boolean; expires?: number; etag?: string }
/** The longest wait that a `Retry-After` header can ask for before a tile is requested again (ms): a server cannot hold a tile for longer. */
const MAX_RETRY_AFTER = 60000;
export const PM_PREFIX = 'pmtiles://';

/**
 * What one map (or one server render) keeps of its PMTiles archives: the readers by URL, and the first bytes (header and
 * root directory) that another thread has read already. Each map has its own, so that a map with other `fetch` rules
 * or other allowed hosts makes its own requests (#3214).
 */
export interface PMCache { archives: Map<string, {tile(z: number, x: number, y: number, signal?: AbortSignal, fetchFn?: typeof fetch): Promise<Uint8Array | null>}>; heads: Map<string, Uint8Array> }
export const newPMCache = (): PMCache => ({archives: new Map(), heads: new Map()});

/**
 * Fetches a tile by URL, wherever it lives: an ordinary tile URL, or `pmtiles://<archive>/{z}/{x}/{y}` for a tile
 * inside an archive (the PMTiles reader is a part, see parts.ts). Returns null for tiles that do not exist. `accept` is the
 * `Accept` header of the request (the tiles of an MLT source ask for `application/vnd.maplibre-tile`, as MapLibre GL JS does).
 */
export async function fetchTile(url: string, fetchFn?: Fetch, signal?: AbortSignal, state?: TileFetchState, image?: false, accept?: string, pm?: PMCache): Promise<Uint8Array | null>;
/** With `image`, the tile is an image (`raster`, `raster-dem`): a custom protocol can return it decoded, as an `ImageBitmap`. */
export async function fetchTile(url: string, fetchFn: Fetch | undefined, signal: AbortSignal | undefined, state: TileFetchState | undefined, image: true, accept?: undefined, pm?: PMCache): Promise<Uint8Array | ImageBitmap | null>;
export async function fetchTile(url: string, fetchFn: Fetch = (...a) => fetch(...a), signal?: AbortSignal, state?: TileFetchState, image?: boolean, accept?: string, pm?: PMCache): Promise<Uint8Array | ImageBitmap | null> {
    if (url.startsWith(PM_PREFIX)) {
        const m = /^pmtiles:\/\/(.+)\/(\d+)\/(\d+)\/(\d+)$/.exec(url);
        if (!m) throw new Error(`Malformed PMTiles tile address: ${url}`);
        return (await part('pmtiles')).archive(m[1], fetchFn, pm).tile(+m[2], +m[3], +m[4], signal, fetchFn);
    }
    const res: Response & {image?: ImageBitmap} = await fetchFn(url, image ? {signal, image} as RequestInit : accept ? {signal, headers: {Accept: accept}} : {signal});
    // 404: the server does not have the tile (`state.missing`). 204: the server has the tile, and the tile is empty.
    if (res.status === 404 || res.status === 204) { if (state) state.missing = res.status > 204; return null; }
    const cc = res.headers?.get('cache-control'), age = cc && +/max-age="?(\d+)/i.exec(cc)?.[1]!, exp = !cc && res.headers?.get('expires');
    if (state && (age || exp)) state.expires = age ? Date.now() + age * 1e3 : Date.parse(exp as string);
    // (An `ETag` of more than 256 characters counts as none: the tile reloads in full, and the page keeps no long string.)
    const etag = res.headers?.get('etag');
    if (state) state.etag = etag && etag.length <= 256 ? etag : undefined;
    // A status 5xx, 408 and 429 are worth another request: the engine requests a tile of the view again, see `finalFailure`. `retryAfter` is the wait that the header `Retry-After` asks for, capped (#1637).
    if (!res.ok) {
        const retry = res.status >= 500 || res.status === 408 || res.status === 429, ra = retry ? res.headers?.get('retry-after') : null, at = ra ? (/^\d+$/.test(ra) ? +ra * 1e3 : Date.parse(ra) - Date.now()) : NaN;
        throw Object.assign(!retry ? httpError('tile', url, res.status) : requestError('tile', url, __DEV__ ? `HTTP ${res.status}. The tile server answered with an error. Check the server; the map requests a tile that the view needs again.` : `HTTP ${res.status}`, undefined, res.status), {final: !retry, retryAfter: at > 0 ? Math.min(at, MAX_RETRY_AFTER) : undefined});
    }
    if (res.image) return res.image;
    const body = await readBody(res, MAX_TILE_BYTES, 'tile', url);
    // (An image without bytes is a tile without content, as in MapLibre GL JS: a protocol answers so with `{data: null}`, #5488.)
    return image && !body.length ? null : body;
}
