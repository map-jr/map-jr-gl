/**
 * A `fetch` that asks a second time when the first answer does not arrive in `ms` milliseconds, the request fails, or the
 * status is 500 or more (#5096). The second request is the plain call, so its answer and its error are those of `fetch`:
 * a file that is missing or a server that stays down still fails the caller.
 */
export function retryOnce(real: typeof fetch, ms: number): typeof fetch {
    return async (input, init) => {
        const first = new AbortController(), timer = setTimeout(() => first.abort(new Error(`no answer within ${ms} ms`)), ms);
        try {
            const res = await real(input, {...init, signal: init?.signal ? AbortSignal.any([init.signal, first.signal]) : first.signal});
            // The body counts too: a body that does not end is also no answer.
            await res.clone().arrayBuffer();
            if (res.status < 500) return res;
            throw new Error(`HTTP ${res.status}`);
        } catch (error) {
            if (init?.signal?.aborted) throw error;
            console.warn(`[map-jr-gl site] fetch ${(input as Request).url ?? input} failed (${(error as Error).message}); trying again`);
            return real(input, init);
        } finally {
            clearTimeout(timer);
        }
    };
}
