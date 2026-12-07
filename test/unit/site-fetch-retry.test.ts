// The site build survives a request that never answers (#2990): it retries, then answers an empty tile (HTTP 504 for a URL that is not a tile) so the render goes on.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type {AddressInfo} from 'node:net';
// @ts-expect-error a script without types
import {makeFetchRetry} from '../../scripts/fetch-retry.mjs';

async function withServer(handler: http.RequestListener, run: (base: string, hits: () => number) => Promise<void>) {
    let n = 0;
    const server = http.createServer((q, r) => { n++; handler(q, r); });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    try { await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, () => n); }
    finally { server.closeAllConnections(); server.close(); }
}

test('a request that does not answer is tried again and then answers an empty tile, with a warning', async () => {
    const warnings: string[] = [], warn = console.warn, realFetch = globalThis.fetch;
    console.warn = (m: string) => { warnings.push(m); };
    // The tries are counted at fetch, not at the server: the server runs in this process, and under load the timeout
    // of 100 ms can abort a try before the server has seen it (#3145).
    let tries = 0;
    globalThis.fetch = (...a: Parameters<typeof fetch>) => { tries++; return realFetch(...a); };
    try {
        await withServer(() => { /* never answers */ }, async base => {
            const res = await makeFetchRetry({tries: 2, delay: 10, timeout: 100})(base + '/14/1/2.pbf');
            assert.equal(res.status, 200);
            assert.equal((await res.arrayBuffer()).byteLength, 0);
            assert.equal(tries, 2);
        });
    } finally { console.warn = warn; globalThis.fetch = realFetch; }
    assert.equal(warnings.length, 2);
    assert.match(warnings[1], /failed after 2 tries \(no answer within 100 ms\); going on without it/);
});

test('a request that answers on the second try returns that answer', async () => {
    let n = 0;
    await withServer((_q, r) => { if (++n > 1) r.end('tile'); }, async base => {
        const quiet = console.warn; console.warn = () => {};
        try {
            const res = await makeFetchRetry({tries: 3, delay: 10, timeout: 100})(base + '/t');
            assert.equal(await res.text(), 'tile');
        } finally { console.warn = quiet; }
    });
});

test('a request for something else than a tile answers 504 after the last try', async () => {
    const warn = console.warn; console.warn = () => {};
    try {
        await withServer(() => { /* never answers */ }, async base => {
            assert.equal((await makeFetchRetry({tries: 1, delay: 10, timeout: 100})(base + '/planet')).status, 504);
        });
    } finally { console.warn = warn; }
});

test('a render with a tile that never answers finishes without the tile', async () => {
    (globalThis as any).__DEV__ = false; (globalThis as any).__VERSION__ = 'test';
    const {renderToSVG} = await import('../../src/server.ts');
    const warn = console.warn; console.warn = () => {};
    try {
        await withServer(() => { /* never answers */ }, async base => {
            const style = {version: 8, sources: {v: {type: 'vector', tiles: [base + '/{z}/{x}/{y}.pbf']}}, layers: [{id: 'b', type: 'background', paint: {'background-color': '#fff'}}, {id: 'l', type: 'line', source: 'v', 'source-layer': 'x'}]};
            const fetch = makeFetchRetry({tries: 2, delay: 10, timeout: 100});
            const r = await renderToSVG({style, center: [0, 0], zoom: 1, width: 100, height: 100, fetch, requestTimeout: 0, timeout: 0} as never);
            assert.ok(r.svg);
        });
    } finally { console.warn = warn; }
});

test('a 404 answer is returned as it is, without a retry', async () => {
    await withServer((_q, r) => { r.statusCode = 404; r.end(); }, async (base, hits) => {
        // The server answers at once, so the timeout is long: under load, a 404 that takes more than 100 ms would be
        // aborted and tried again (#3145).
        const res = await makeFetchRetry({tries: 3, delay: 10, timeout: 10000})(base + '/t');
        assert.equal(res.status, 404);
        assert.equal(hits(), 1);
    });
});
