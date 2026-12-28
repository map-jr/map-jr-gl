// Requests that the page can change: `transformRequest` (a new URL, headers, credentials) and custom protocols
// (`addProtocol`). The functions for these are on the page, but most requests are made in workers. A worker asks the
// page only when a rule says that it must, so maps without these features pay nothing.

/** What a thread knows about the page's request functions: if there is a transform, and which protocols are registered. */
export interface RequestRules { transform: boolean; protocols: string[] }
/** The page's answer for one request: where and how to fetch it, or the data itself (from a protocol). */
export interface RequestAnswer { url?: string; headers?: Record<string, string>; credentials?: RequestCredentials; referrerPolicy?: ReferrerPolicy; data?: ArrayBuffer | ImageBitmap; error?: string }
/** The options of a request for an image tile (`raster`, `raster-dem`). */
export type ImageInit = RequestInit & {image?: boolean};
export type Ask = (url: string, kind: string, signal?: AbortSignal | null) => Promise<RequestAnswer>;

/** A `fetch` that follows the rules: it asks first when the page has something to say about the request. */
export function fetchWith(rules: () => RequestRules | undefined, ask: Ask, kind = 'Tile'): typeof fetch {
    const run = fetchRules(rules, ask, kind);
    // A request that fails (no network, a blocked origin) says which resource and URL it was for. The URL is cut, because it comes from a style.
    return (input, init) => run(input, init).catch(e => {
        if (e?.name === 'AbortError' || String(e?.message).startsWith('[map-jr-gl]')) throw e;
        throw Object.assign(requestError(KINDS[kind] ?? kind, String(input), e?.message ?? e, e, e?.status ?? (e?.final ? undefined : 0)), {final: e?.final});
    });
}
/** The error of a request that failed: it names the resource, the URL (cut, because it comes from a style) and the reason. With a `status` (0 for a request that got no response), it has the fields `status` and `url` (whole). */
export const requestError = (what: string, url: string, reason: unknown, cause?: unknown, status?: number) => Object.assign(new Error(`[map-jr-gl] E1163 the request for the ${what} ${url.length > 200 ? url.slice(0, 200) + '...' : url} failed: ${reason}`, {cause}), status == null ? {} : {status, url});
/** The error of a response with an HTTP error status. */
export const httpError = (what: string, url: string, status: number) => requestError(what, url, 'HTTP ' + status, undefined, status);
/**
 * Whether a failed request would fail again: an HTTP status 4xx other than 408 and 429, or a rejection by a custom protocol or by
 * `transformRequest`. A network error, an HTTP status 408, 429 and 5xx are worth another request (#652). Such an error has
 * `final: true`, also after it crossed from a tile worker. The message is read for an error that comes from elsewhere.
 */
export const finalFailure = (err: {final?: boolean; message?: unknown}) => !!err.final || /HTTP 4(?!08\b|29\b)\d\d\b|\bthe protocol rejected it: |\btransformRequest threw: /.test(String(err.message));
const KINDS: Record<string, string> = {Tile: 'tile', RasterTile: 'tile', SpriteJSON: 'sprite', SpriteImage: 'sprite image', Glyphs: 'glyphs', Font: 'font', Image: 'image'};
function fetchRules(rules: () => RequestRules | undefined, ask: Ask, kind: string): typeof fetch {
    return async (input, init) => {
        const url = String(input), r = rules();
        if (!r || !(r.transform || r.protocols.includes(url.slice(0, url.indexOf(':'))))) return fetch(input, init);
        // (The kind `RasterTile` is `Tile` for `transformRequest`, and a protocol gets the request type `image` for it.)
        const a = await ask(url, (init as ImageInit | undefined)?.image ? 'RasterTile' : kind, init?.signal);
        // (The engine does not request again after a rejection: see `finalFailure`.)
        // (A request that is no longer wanted stays an abort, which is not an error of the map.)
        if (a.error && init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
        if (a.error) throw Object.assign(new Error(r.protocols.includes(url.slice(0, url.indexOf(':'))) ? `the protocol rejected it: ${a.error}` : `transformRequest threw: ${a.error}`), {final: true});
        // (A response cannot hold an image that a protocol returned: `fetchTile` reads it from the member `image`.)
        if (a.data) return a.data instanceof ArrayBuffer ? new Response(a.data) : Object.assign(new Response(), {image: a.data});
        return fetch(a.url ?? url, {...init, headers: withHeaders(a.headers, init?.headers as Record<string, string> | undefined), credentials: a.credentials, referrerPolicy: a.referrerPolicy ?? init?.referrerPolicy});
    };
}

/** The headers of `transformRequest` and of the request itself. The header `Accept` of the request is a default, as in MapLibre GL JS: the one of `transformRequest` replaces it, whatever its case. */
const withHeaders = (own?: Record<string, string>, init?: Record<string, string>) => {
    const set = own && Object.keys(own).some(k => k.toLowerCase() === 'accept');
    return {...own, ...(set && init ? Object.fromEntries(Object.entries(init).filter(([k]) => k.toLowerCase() !== 'accept')) : init)};
};

/**
 * A `fetch` that fails when the response, its body included, has not arrived after `ms` milliseconds. The request is
 * aborted, and the promise rejects as a failed request does, so the map goes on without the file. The signal `gone` also
 * ends it: the map was removed (#5742).
 */
export function withTimeout(f: typeof fetch, ms = 30000, gone?: AbortSignal): typeof fetch {
    return (input, init) => {
        const ac = new AbortController(), outer = init?.signal;
        const timer = setTimeout(() => ac.abort(new Error(`[map-jr-gl] E415 the request to ${input} did not finish within ${ms} ms.`)), ms), end = () => ac.abort(gone!.reason), done = () => { clearTimeout(timer); gone?.removeEventListener('abort', end); };
        ac.signal.addEventListener('abort', done);
        // An abort by the caller (a tile that is no longer needed) still ends the request.
        if (gone) gone.aborted ? end() : gone.addEventListener('abort', end);
        if (outer) outer.aborted ? ac.abort(outer.reason) : outer.addEventListener('abort', () => ac.abort(outer.reason));
        return Promise.race([f(input, {...init, signal: ac.signal}), new Promise<never>((_, fail) => ac.signal.addEventListener('abort', () => fail(ac.signal.reason)))]).then(res => {
            // The timer runs on until the body has been read (an abort also ends a body that never finishes), and stops then (#415).
            if (!res.body) return done(), res;
            // While nobody reads the body, the timer does not keep a Node.js process alive for the whole timeout (#3570).
            const idle = timer as {ref?: () => void; unref?: () => void};
            idle.unref?.();
            // (`readBody` reads the stream itself. A timer that runs on keeps the map in memory after `remove()`, #5467.)
            const body = res.body, open = body.getReader;
            body.getReader = ((o: undefined) => { idle.ref?.(); const r = open.call(body, o); r.closed.then(done, done); return r; }) as typeof open;
            for (const m of ['arrayBuffer', 'json', 'text', 'blob'] as const) {
                const read = res[m];
                Object.defineProperty(res, m, {value: () => (idle.ref?.(), read.call(res).finally(done))});
            }
            return res;
        }, e => { done(); throw e; });
    };
}

/**
 * How a message of the production files prints a value: a string in quotes, and a number or another value as it is. The
 * build calls it (scripts/message-codes.mjs); src/ does not.
 */
export const messageValue = (v: unknown) => typeof v == 'string' ? JSON.stringify(v) : v;
/** The code and the link of a message of the production files (`E63 https://map-jr.org/e/63`), for the build as above. */
export const messageHead = (code: number) => `E${code} https://map-jr.org/e/${code}`;

/**
 * Puts the code of the message in the field `code` of the error (`error.code === 'E63'`, #2148). `name` stays `Error`. An
 * error with no code in its message is not changed. The build wraps each `new Error(text)` of src/ whose text has a code
 * (scripts/message-codes.mjs, `errorCodes`), and `fire('error')` of the map does the same for the errors that it passes on.
 */
export function withCode<T extends Error>(error: T): T {
    const code = /^(?:\[map-jr-gl\] )?(?:\w+\(\): )?(E\d+) /.exec(error.message)?.[1];
    if (code) (error as T & {code?: string}).code = code;
    return error;
}
