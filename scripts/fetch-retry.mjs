// The `fetch` of the site build (scripts/site.mjs). Each request is tried `tries` times, `delay` ms apart, and an
// attempt that gets no answer within `timeout` ms counts as a failure: the server sometimes resets a connection or
// answers a tile late (#940, #1391, #2990), and one slow tile must not fail CI. A 4xx answer is returned as it is.
// When the last try fails, the request answers with a warning in the log: an empty tile for a .pbf URL, so that a
// render goes on without that tile, and HTTP 504 for any other URL. The caller checks that it got what it needs (a
// TileJSON that is not ok, a picture that is too small).
export function makeFetchRetry({tries = 3, delay = 2000, timeout = 10000} = {}) {
    return async function fetchRetry(url, init) {
        const name = url?.url ?? String(url);
        for (let i = 1; ; i++) {
            try {
                const signals = [init?.signal, timeout ? AbortSignal.timeout(timeout) : undefined].filter(Boolean);
                const res = await fetch(url, {...init, signal: signals.length ? AbortSignal.any(signals) : undefined});
                if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
                // The body is read inside the try, so a body that does not end also counts as a timeout.
                return new Response(await res.arrayBuffer(), {status: res.status, statusText: res.statusText, headers: res.headers});
            } catch (e) {
                if (init?.signal?.aborted) throw e;
                const why = e.name === 'TimeoutError' ? `no answer within ${timeout} ms` : e.cause?.message ?? e.message;
                if (i >= tries) {
                    console.warn(`[site] fetch ${name} failed after ${tries} tries (${why}); going on without it`);
                    // An empty tile is a valid vector tile with no layers; the render rejects an HTTP error of a tile.
                    return /\.pbf(\?|$)/.test(name) ? new Response(new Uint8Array(0), {status: 200, headers: {'content-type': 'application/x-protobuf'}}) : new Response('', {status: 504, statusText: 'Gateway Timeout'});
                }
                console.warn(`[site] fetch ${name} failed (${why}); try ${i + 1} of ${tries} in ${delay / 1000} s`);
                await new Promise(r => setTimeout(r, delay));
            }
        }
    };
}
