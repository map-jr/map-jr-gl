// The requests of a tile for the outlines of its buildings (roof shapes, #3814): a neighbor tile that does not answer
// leaves the flat roof after a short wait, and a canceled tile stops the requests, so that nothing waits for the timeout
// of the fetch.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PortBackend, serveTiles, TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {roofs} from '../../src/tiles/tile.ts';
import * as code from '../../src/tiles/roof-shapes.ts';

// (The page side of a tile worker reads `__DEV__`, which the build defines.)
(globalThis as any).__DEV__ = false;
roofs.code = code;
const varint = (n: number) => { const o: number[] = []; for (; n > 127; n = Math.floor(n / 128)) o.push(n % 128 | 128); o.push(n); return o; };
const field = (tag: number, wire: number, ...body: number[]) => [...varint(tag << 3 | wire), ...(wire === 2 ? varint(body.length) : []), ...body];
const zig = (n: number) => n < 0 ? -2 * n - 1 : 2 * n;
/** A vector tile with one building (id 1) with the points of `ring`. */
const tile = (ring: number[][]) => {
    // MoveTo (1) to the first point, LineTo to the others, ClosePath.
    const g = [9, ...varint(zig(ring[0][0])), ...varint(zig(ring[0][1])), (ring.length - 1) << 3 | 2, ...ring.slice(1).flatMap(([px, py], i) => [...varint(zig(px - ring[i][0])), ...varint(zig(py - ring[i][1]))]), 15];
    const feature = [...field(1, 0, 1), ...field(3, 0, 3), ...field(4, 2, ...g)];
    const layer = [...field(15, 0, 2), ...field(1, 2, ...Buffer.from('building')), ...field(2, 2, ...feature), ...field(5, 0, ...varint(4096))];
    return new Uint8Array(field(3, 2, ...layer));
};
// A building that the right edge of the tile cuts, 64 units past the edge.
const here = tile([[3900, 1000], [4160, 1000], [4160, 1200], [3900, 1200]]);
const near: (string | null)[] = Array(9).fill(null);
near[7] = 'https://example.com/b';
const req = (id: number): TileRequest => ({id, source: 's', url: 'https://example.com/a', z: 16, overscaled: false, at: [16, 1, 1], near});
/** A builder whose neighbor never answers: `seen` has the signal and the count of its requests. */
const make = () => {
    const seen = {signal: undefined as AbortSignal | undefined, calls: 0};
    const b = new TileBuilder((async (url: string, init?: RequestInit) => {
        if (url.endsWith('/a')) return new Response(here.slice());
        seen.calls++; seen.signal = init?.signal ?? undefined;
        return new Promise((_, no) => init?.signal?.addEventListener('abort', () => no(new Error('aborted'))));
    }) as unknown as typeof fetch);
    b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
    return {b, seen};
};

test('a neighbor that never answers leaves the flat roof after a short wait, and its request is aborted', async () => {
    const {b, seen} = make(), t0 = Date.now(), ir = await b.loadIR(req(1));
    assert.ok(Date.now() - t0 < 8000, `${Date.now() - t0} ms`);
    assert.ok(ir.layers.b, 'the tile is built');
    assert.equal(seen.calls, 1);
    assert.equal(seen.signal?.aborted, true, 'the request of the neighbor was aborted');
});

test('a canceled tile aborts the request of its neighbor', async () => {
    const {b, seen} = make(), p = b.loadIR(req(1)).then(() => 'built', () => 'canceled');
    await new Promise(r => setTimeout(r, 300));
    assert.equal(seen.calls, 1);
    b.cancel(1);
    assert.equal(await p, 'canceled');
    assert.equal(seen.signal?.aborted, true, 'the request of the neighbor was aborted');
});

// A neighbor that failed once is asked for again at the next build of the same bytes (a paint change, a style change), so
// that the piece does not keep its flat cap for good. A neighbor that the server does not have (404) is not asked for again.
test('a neighbor that failed is requested again by the next build, and one that is missing is not', async () => {
    for (const [status, again] of [[500, true], [404, false]] as const) {
        let calls = 0;
        const b = new TileBuilder((async (url: string) => {
            if (url.endsWith('/a')) return new Response(here.slice());
            calls++;
            return new Response(null, {status});
        }) as unknown as typeof fetch);
        b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
        await b.loadIR(req(1));
        const first = calls;
        await b.loadIR({...req(2), again: true}); // (a build again of the bytes that the builder keeps, as after a paint change)
        assert.equal(first, 1);
        assert.equal(calls, again ? 2 : 1, `status ${status}: ${calls} requests of the neighbor`);
    }
});

// A roof-shape expression that gives flat for every feature of the tile asks for no neighbor (#3829).
test('a roof-shape expression that gives flat for every feature requests no neighbor, and one that gives gabled does', async () => {
    for (const [shape, calls] of [[['case', ['==', ['get', 'kind'], 'x'], 'gabled', 'flat'], 0], [['case', ['==', ['get', 'kind'], 'x'], 'flat', 'gabled'], 1]] as const) {
        let n = 0;
        const b = new TileBuilder((async (url: string) => {
            if (url.endsWith('/a')) return new Response(here.slice());
            n++;
            return new Response(null, {status: 404});
        }) as unknown as typeof fetch);
        b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': shape}, paint: {'fill-extrusion-height': 10}}] as any);
        await b.loadIR(req(1));
        assert.equal(n, calls, `${JSON.stringify(shape)}: ${n} requests of the neighbor`);
    }
});

// A style change that gives a shape to buildings that were flat gathers the neighbors for the next build of the same bytes (#3829).
test('a style change from a flat roof expression to a gabled one requests the neighbor at the next build', async () => {
    let n = 0;
    const b = new TileBuilder((async (url: string) => {
        if (url.endsWith('/a')) return new Response(here.slice());
        n++;
        return new Response(null, {status: 404});
    }) as unknown as typeof fetch);
    const style = (shape: unknown) => [{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': shape}, paint: {'fill-extrusion-height': 10}}] as any;
    b.setStyle(style(['case', ['==', ['get', 'kind'], 'x'], 'gabled', 'flat']));
    await b.loadIR(req(1));
    assert.equal(n, 0);
    b.setStyle(style('gabled'));
    await b.loadIR({...req(2), again: true});
    assert.equal(n, 1, `${n} requests of the neighbor after the style change`);
});

// Two tile workers, each of which builds one of two neighbor tiles (#3828): each tile is requested once, by the worker
// that builds it, and the other worker takes the bytes through the engine (`Hub` in tiles.ts). Before, the roofs of each
// tile requested the other tile again.
test('two tile workers that build two neighbor tiles request each tile once', async () => {
    const counts: Record<string, number> = {}, real = globalThis.fetch;
    globalThis.fetch = (async (url: string) => {
        counts[url] = (counts[url] ?? 0) + 1;
        await new Promise(r => setTimeout(r, 5));
        return new Response((url.endsWith('/a') ? here : tile([[-100, 1000], [100, 1000], [100, 1200], [-100, 1200]])).slice());
    }) as typeof fetch;
    const channels = [new MessageChannel(), new MessageChannel()], hub = new Map();
    const backends = channels.map(ch => { serveTiles(ch.port1 as any); const b = new PortBackend(ch.port2 as any); b.hub = hub; return b; });
    try {
        for (const b of backends) b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
        const nearB: (string | null)[] = Array(9).fill(null);
        nearB[1] = 'https://example.com/a';
        await Promise.all([backends[0].load(req(1)), backends[1].load({...req(2), url: 'https://example.com/b', at: [16, 2, 1], near: nearB})]);
        assert.deepEqual(counts, {'https://example.com/a': 1, 'https://example.com/b': 1});
    } finally {
        globalThis.fetch = real;
        for (const ch of channels) { ch.port1.close(); ch.port2.close(); }
    }
});

// Three tile workers (#3828): worker 0 fetches tile b for its roofs, worker 1 waits for those bytes, and then worker 2
// loads b. The load keeps the entry that worker 1 waits on, so worker 1 gets the bytes at once and does not wait for the
// timeout of the roofs (3 s).
test('a load of a tile that another worker fetches for roofs does not leave a waiting worker without the bytes', async () => {
    const real = globalThis.fetch, b = tile([[-100, 1000], [100, 1000], [100, 1200], [-100, 1200]]);
    globalThis.fetch = (async (url: string) => {
        await new Promise(r => setTimeout(r, url.endsWith('/b') ? 200 : 5));
        return new Response((url.endsWith('/b') ? b : here).slice());
    }) as typeof fetch;
    const channels = [0, 1, 2].map(() => new MessageChannel()), hub = new Map();
    const backends = channels.map(ch => { serveTiles(ch.port1 as any); const p = new PortBackend(ch.port2 as any); p.hub = hub; return p; });
    try {
        for (const p of backends) p.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
        const t0 = Date.now(), times: number[] = [];
        const done = (p: Promise<unknown>) => p.then(() => { times.push(Date.now() - t0); });
        const loads = [done(backends[0].load(req(1)))];
        await new Promise(r => setTimeout(r, 30));
        loads.push(done(backends[1].load({...req(2), url: 'https://example.com/a2'})));
        await new Promise(r => setTimeout(r, 30));
        loads.push(done(backends[2].load({...req(3), url: 'https://example.com/b', near: Array(9).fill(null)})));
        await Promise.all(loads);
        assert.ok(Math.max(...times) < 2000, `the loads ended after ${times.join(', ')} ms`);
    } finally {
        globalThis.fetch = real;
        for (const ch of channels) { ch.port1.close(); ch.port2.close(); }
    }
});
