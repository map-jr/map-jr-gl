// A tile that answers HTTP 408 or 429 is requested again, and one that answers another 4xx is not (#1637). `Retry-After` sets a minimum wait, capped.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchTile} from '../../src/tiles/tile-fetch.ts';
import {finalFailure} from '../../src/tiles/requests.ts';

(globalThis as any).__DEV__ = false;
const answer = (status: number, headers: Record<string, string> = {}) => (async () => new Response('', {status, headers})) as typeof fetch;
const fail = async (status: number, headers?: Record<string, string>) => fetchTile('https://example.com/1/0/0.pbf', answer(status, headers)).then(() => assert.fail('resolved'), (e: Error & {retryAfter?: number}) => e);

test('tile retry: 408, 429 and 5xx are retried, and the other 4xx are final', async () => {
    for (const s of [408, 429, 500, 503]) assert.equal(finalFailure(await fail(s)), false, String(s));
    for (const s of [400, 401, 403, 410]) assert.equal(finalFailure(await fail(s)), true, String(s));
    // (An error that crossed from a worker without its `final` is read by its message.)
    assert.equal(finalFailure({message: '[map-jr-gl] E1163 the request for the tile u failed: HTTP 429'}), false);
    assert.equal(finalFailure({message: '[map-jr-gl] E1163 the request for the tile u failed: HTTP 403'}), true);
});

test('tile retry: Retry-After in seconds or as a date gives the wait, capped at 60 s', async () => {
    assert.equal((await fail(429, {'retry-after': '7'})).retryAfter, 7000);
    assert.equal((await fail(429, {'retry-after': '86400'})).retryAfter, 60000);
    const d = (await fail(503, {'retry-after': new Date(Date.now() + 20000).toUTCString()})).retryAfter!;
    assert.ok(d > 17000 && d <= 20000, String(d));
    assert.equal((await fail(429, {'retry-after': new Date(Date.now() - 5000).toUTCString()})).retryAfter, undefined);
    assert.equal((await fail(429, {'retry-after': 'soon'})).retryAfter, undefined);
    assert.equal((await fail(429)).retryAfter, undefined);
    assert.equal((await fail(403, {'retry-after': '5'})).retryAfter, undefined);
});
