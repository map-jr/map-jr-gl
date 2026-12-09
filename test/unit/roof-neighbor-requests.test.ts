// The requests of a tile for the outlines of its buildings (roof shapes, #3814): a neighbor tile that does not answer
// leaves the flat roof after a short wait, and a canceled tile stops the requests, so that nothing waits for the timeout
// of the fetch.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {roofs} from '../../src/tiles/tile.ts';
import * as code from '../../src/tiles/roof-shapes.ts';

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

// A neighbor that the gather fetched is the download of that tile when its own load follows (#3828): one request each.
test('a neighbor that the gather fetched is not requested again by the load of that tile', async () => {
    const counts: Record<string, number> = {};
    const b = new TileBuilder((async (url: string) => { counts[url] = (counts[url] ?? 0) + 1; return new Response((url.endsWith('/a') ? here : tile([[100, 100], [200, 100], [200, 200]])).slice()); }) as unknown as typeof fetch);
    b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
    await b.loadIR(req(1));
    await b.loadIR({...req(2), url: 'https://example.com/b', at: [16, 2, 1], near: Array(9).fill(null)});
    assert.deepEqual(counts, {'https://example.com/a': 1, 'https://example.com/b': 1});
});

// Two tiles that load together, each the neighbor of the other, while the builder waits for raster tiles (`imagesFirst`):
// the bytes of a tile are kept before that wait, so the gather of the other tile finds them.
test('two neighbors that load at once are requested once each, also while the builder waits for images', async () => {
    const counts: Record<string, number> = {};
    const b = new TileBuilder((async (url: string) => { counts[url] = (counts[url] ?? 0) + 1; await new Promise(r => setTimeout(r, 5)); return new Response((url.endsWith('/a') ? here : tile([[100, 100], [200, 100], [200, 200]])).slice()); }) as unknown as typeof fetch);
    (b as any).images = 1;
    b.setStyle([{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}, paint: {'fill-extrusion-height': 10}}] as any);
    const nearB: (string | null)[] = Array(9).fill(null);
    nearB[1] = 'https://example.com/a';
    await Promise.all([b.loadIR(req(1)), b.loadIR({...req(2), url: 'https://example.com/b', at: [16, 2, 1], near: nearB})]);
    assert.deepEqual(counts, {'https://example.com/a': 1, 'https://example.com/b': 1});
});
