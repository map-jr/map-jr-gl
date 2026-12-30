// A contour tile that was built without an elevation tile beside it, whose request failed, is built again when that tile has
// come, and a tile that keeps failing is not requested or built for again and again (#5837).
// Run with: pnpm test:unit
import {test, type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {TileBuilder} from '../../src/tiles/tiles.ts';
import type {TileLayers} from '../../src/tiles/tile.ts';

(globalThis as {__DEV__?: boolean}).__DEV__ = true;
const P = 64, E = 2 ** 20, now = Date.now;
const cfg = {tiles: ['https://example.com/{z}/{x}/{y}'], encoding: 'terrarium' as const, demMaxzoom: 14, demMinzoom: 0,
    thresholds: {0: [20, 100]}, multiplier: 1, overzoom: 1, contourLayer: 'contours', elevationKey: 'ele', levelKey: 'level'};
type Answer = {layers: TileLayers; expires?: number; etag?: string; unchanged?: true};
/**
 * A builder with its own clock, whose elevation tiles for which `fails` gives a status answer with it. The contour tile 803 of
 * zoom 15 reads the elevation tile 401 of zoom 14, and 402 beside it.
 */
const world = (t: TestContext, fails: (tile: string) => number | undefined, headers: Record<string, string> = {}) => {
    const w = {asked: [] as string[], at: 1e12, fails, b: undefined as unknown as TileBuilder,
        contour: (x: number, etag?: string) => (w.b as unknown as {contour(url: string, etag?: string): Promise<Answer>}).contour(`contour://hills/15/${x}/1604`, etag)};
    Date.now = () => w.at;
    t.after(() => { Date.now = now; });
    w.b = new TileBuilder((async (url: string) => {
        const tile = url.split('/').slice(-3).join('/'), status = w.fails(tile);
        w.asked.push(tile);
        return status ? new Response(null, {status, headers}) : new Response(new Uint8Array([+tile.split('/')[1]! - 400]), {headers});
    }) as unknown as typeof fetch);
    // A slope to the east and to the south.
    w.b.decodeImage = bytes => {
        const data = new Uint8Array(P * P * 4), x = (bytes as Uint8Array)[0]!;
        for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) { const h = 33768 + (x * P + i) * 5 + j * 3; data.set([h >> 8, h & 255, 0, 255], (j * P + i) * 4); }
        return {width: P, height: P, data};
    };
    w.b.setContours({hills: cfg});
    return w;
};
const ends = ({layers}: Answer, edge: number) => [...new Set((layers.contours?.features ?? []).flatMap(l => { const p: number[] = []; l.geometry(E, p, []); return p.flatMap((v, i) => i % 2 || v !== edge ? [] : [`${l.properties.ele}:${p[i + 1]}`]); }))].sort();
const east = '14/402/802', count = (asked: string[], tile = east) => asked.filter(u => u === tile).length;

test('contours: a tile whose neighbor failed once is built again after half a second, and its lines then meet those of the next tile', async t => {
    let status: number | undefined = 503;
    const w = world(t, u => u === east ? status : undefined), first = await w.contour(803);
    status = undefined;
    const next = await w.contour(804);
    assert.notDeepEqual(ends(first, E), ends(next, 0), 'the gap');
    assert.equal(first.expires, w.at + 500);
    w.at += 500;
    const again = await w.contour(803, first.etag);
    assert.ok(ends(again, E).length > 3);
    assert.deepEqual(ends(again, E), ends(next, 0));
    assert.deepEqual([again.expires, again.etag, again.unchanged], [undefined, undefined, undefined]);
});

test('contours: a neighbor that keeps failing is requested 4 times, and the tile is built once', async t => {
    const w = world(t, u => u === east ? 503 : undefined), start = w.at, times: number[] = [];
    let a = await w.contour(803);
    assert.ok(a.layers.contours!.features.length);
    // (The contour tile below it needs the same elevation tile beside it, and makes no request of its own meanwhile.)
    await w.b.query(`contour://hills/15/803/1605`, {source: 'hills', z: 15, x: 803, y: 1605, px: 0, py: 0, radius: 1});
    assert.equal(count(w.asked), 1);
    while (a.expires) {
        times.push(a.expires - start);
        w.at = a.expires;
        a = await w.contour(803, a.etag);
        assert.equal(a.unchanged, true);
        assert.ok(times.length < 9);
    }
    assert.deepEqual([times, count(w.asked)], [[500, 1500, 3500], 4]);
    // Later, a tile that is built for another reason asks once, and does not begin the series again.
    w.at += 20000;
    assert.equal((await w.contour(803)).expires, undefined);
    assert.equal(count(w.asked), 5);
});

test('contours: a tile that needs the failed tile itself asks at its own times, and its failures use up no request of the tiles beside it', async t => {
    const w = world(t, u => u === east ? 503 : undefined), a = await w.contour(803);
    for (let i = 0; i < 6; i++) await assert.rejects(w.contour(804), /503/);
    assert.equal(count(w.asked), 7);
    w.at = a.expires!;
    const b = await w.contour(803, a.etag);
    assert.deepEqual([b.unchanged, b.expires], [true, w.at + 1000]);
    // The tile comes for the other one: this one has it at its time, without a request.
    w.fails = () => undefined;
    await w.contour(804);
    w.at = b.expires!;
    const c = await w.contour(803, b.etag);
    assert.deepEqual([c.unchanged, c.etag, count(w.asked)], [undefined, undefined, 9]);
});

test('contours: a neighbor with a status that is final is not requested again, and a Retry-After is waited for', async t => {
    // (A bucket of S3 whose files cannot be listed answers 403 for a tile that it does not have.)
    const w = world(t, u => u === east ? 403 : undefined);
    assert.equal((await w.contour(803)).expires, undefined);
    const v = world(t, u => u === east ? 429 : undefined, {'retry-after': '7'});
    assert.equal((await v.contour(803)).expires, v.at + 7000);
});

test('contours: a Retry-After holds also after the last retry, up to the limit of a tile of the map', async t => {
    const w = world(t, u => u === east ? 429 : undefined, {'retry-after': '86400'});
    let a = await w.contour(803);
    assert.equal(a.expires, w.at + 60000);
    while (a.expires) { w.at = a.expires; a = await w.contour(803, a.etag); }
    assert.equal(count(w.asked), 4);
    w.at += 59999;
    await w.contour(803);
    assert.equal(count(w.asked), 4);
    w.at += 1;
    await w.contour(803);
    assert.equal(count(w.asked), 5);
});

test('contours: a tile that has a gap and whose own elevation tile expires is built again with the new elevation', async t => {
    const w = world(t, u => u === east ? 503 : undefined, {'cache-control': 'max-age=1'}), a = await w.contour(803);
    w.at = a.expires!;
    const b = await w.contour(803, a.etag);
    assert.deepEqual([b.unchanged, b.expires], [true, w.at + 500], 'the elevation of the tile itself expires first');
    w.at = b.expires!;
    const c = await w.contour(803, b.etag);
    assert.equal(c.unchanged, undefined);
    assert.ok(c.layers.contours!.features.length);
    assert.equal(count(w.asked, '14/401/802'), 2);
});

test('contours: the addresses that failed are kept up to a number', async t => {
    const w = world(t, () => 503);
    for (let x = 0; x < 2400; x += 2) await w.contour(x).catch(() => {});
    assert.ok((w.b as unknown as {dems: Map<string, unknown>}).dems.size <= 1000);
});
