import {createServer} from 'node:http';
import type {AddressInfo} from 'node:net';
import {after, before, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import {retryOnce} from '../../website/server/utils/retry-once.ts';

// The prerender of the site asks for a file of the style a second time when the first answer is late (#5096).
describe('retryOnce', () => {
    const count: Record<string, number> = {};
    // /slow holds its first request, /down answers every request with 503, /missing with 404.
    const server = createServer((req, res) => {
        const path = req.url!, n = count[path] = (count[path] ?? 0) + 1;
        if (path === '/slow' && n === 1) return;
        res.writeHead(path === '/down' ? 503 : path === '/missing' ? 404 : 200).end('picture');
    });
    let base = '';
    const warn = console.warn;
    before(async () => {
        console.warn = () => {};
        await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
        base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });
    after(() => { server.closeAllConnections(); server.close(); console.warn = warn; });
    const get = async (path: string, init?: RequestInit) => {
        const res = await retryOnce(fetch, 500)(base + path, init);
        return [res.status, await res.text(), count[path]];
    };

    test('a late answer is asked for again', async () => {
        assert.deepEqual(await get('/slow'), [200, 'picture', 2]);
    });
    test('a file that stays broken keeps its status', async () => {
        assert.deepEqual(await get('/down'), [503, 'picture', 2]);
        assert.deepEqual(await get('/missing'), [404, 'picture', 1]);
    });
    test('the signal of the caller ends the request without a second try', async () => {
        count['/slow'] = 0;
        await assert.rejects(get('/slow', {signal: AbortSignal.timeout(100)}));
        assert.equal(count['/slow'], 1);
    });
});
