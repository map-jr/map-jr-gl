// What a tile worker keeps of the tiles that it fetched and of the elevation tiles that it decoded has a limit in bytes, and not only in tiles (#5510).
import {mock, test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadDEM} from '../../src/tiles/contour.ts';
import {TileBuilder} from '../../src/tiles/tiles.ts';

const LIMIT = 16 << 20;

test('the bytes of the fetched tiles stay within 16 MB, and the last tile stays', async () => {
    // (Zeros after the end of a tile are no fields, so this is an empty tile of 1 MB.)
    const b = new TileBuilder((async () => new Response(new Uint8Array(1 << 20))) as unknown as typeof fetch), kept = (b as unknown as {recent: Map<string, Uint8Array>}).recent;
    for (let i = 0; i < 40; i++) await b.query(`https://example.com/${i}.pbf`, {source: 's', z: 14, x: 0, y: 0, px: 0, py: 0, radius: 1});
    assert.equal([...kept.values()].reduce((n, v) => n + v.length, 0), LIMIT);
    assert.ok(kept.has('s|https://example.com/39.pbf'));
});

test('the tiles that the map shows are kept past the limit, until it shows others', async () => {
    const b = new TileBuilder((async () => new Response(new Uint8Array(1 << 20))) as unknown as typeof fetch), kept = (b as unknown as {recent: Map<string, Uint8Array>}).recent;
    const url = (i: number) => `https://example.com/${i}.pbf`, keys = Array.from({length: 70}, (_, i) => 's|' + url(i));
    b.forget(undefined, keys);
    for (let i = 0; i < 90; i++) await b.query(url(i), {source: 's', z: 14, x: 0, y: 0, px: 0, py: 0, radius: 1});
    assert.deepEqual(keys.filter(k => !kept.has(k)), []);
    assert.equal(kept.size, 71);
    b.forget(undefined, [keys[3]]);
    assert.equal(kept.size, 16);
    assert.ok(kept.has(keys[3]));
});

test('a tile whose bytes are gone is fetched for a change of the state of its own features only', async () => {
    const tile = readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url));
    let asked = 0;
    const b = new TileBuilder((async () => (asked++, new Response(tile))) as unknown as typeof fetch);
    b.setStyle([{id: 'b', type: 'fill', source: 's', 'source-layer': 'building', paint: {'fill-opacity': ['case', ['boolean', ['feature-state', 'on'], false], 1, 0.5]}}]);
    const req = {id: 1, source: 's', url: 'https://example.com/a.pbf', z: 14, overscaled: false as const, at: [14, 4823, 6160] as [number, number, number]};
    await b.loadIR(req);
    const id = (await b.query(req.url, {source: 's', sourceLayers: ['building'], z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 4096} as Parameters<TileBuilder['query']>[1])).find(f => f.id !== undefined)!.id;
    (b as unknown as {recent: Map<string, Uint8Array>}).recent.clear();
    const change = async (key: string) => (await b.loadIR({...req, again: true, state: {layers: ['b'], changed: [key]}})).same;
    assert.equal(await change('building|987654321'), true);
    assert.equal(await change('water|' + id), true);
    assert.equal(asked, 1);
    assert.equal(await change('building|' + id), undefined);
    assert.equal(asked, 2);
});

test('two sources with the same tile URL have their own features for a change of state', async () => {
    const tile = readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url));
    const b = new TileBuilder((async () => new Response(tile)) as unknown as typeof fetch);
    b.setStyle([{id: 'b', type: 'fill', source: 's', 'source-layer': 'building', paint: {'fill-opacity': ['case', ['boolean', ['feature-state', 'on'], false], 1, 0.5]}}, {id: 'w', type: 'fill', source: 'other', 'source-layer': 'water'}]);
    const req = {id: 1, source: 's', url: 'https://example.com/a.pbf', z: 14, overscaled: false as const, at: [14, 4823, 6160] as [number, number, number]};
    await b.loadIR(req);
    await b.loadIR({...req, id: 2, source: 'other'});
    const id = (await b.query(req.url, {source: 's', sourceLayers: ['building'], z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 4096} as Parameters<TileBuilder['query']>[1])).find(f => f.id !== undefined)!.id;
    assert.equal((await b.loadIR({...req, id: 3, again: true, state: {layers: ['b'], changed: ['building|' + id]}})).same, undefined);
});

test('the decoded elevation tiles of contour lines stay within 16 MB, and small ones are kept as before', async () => {
    const b = new TileBuilder((async () => new Response(new Uint8Array(8))) as unknown as typeof fetch), {dems} = b as unknown as {dems: Map<string, unknown>};
    const load = async (size: number, n: number, name: string) => { b.decodeImage = () => ({width: size, height: size, data: new Uint8Array(size * size * 4)}); for (let i = 0; i < n; i++) await loadDEM.call(b, name + i, 'terrarium', () => {}); await new Promise(r => setTimeout(r)); };
    await load(512, 40, 'https://example.com/a');
    assert.equal(dems.size, 16);
    await load(256, 40, 'https://example.com/b');
    assert.equal(dems.size, 40);
});

test('the decoded tiles go 10 s after the last build or query, and a later query needs no request', async () => {
    const tile = readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url));
    let requests = 0;
    const b = new TileBuilder((async () => (requests++, new Response(tile))) as unknown as typeof fetch), decoded = (b as unknown as {asked: Map<string, unknown>}).asked;
    b.setStyle([{id: 'b', type: 'fill', source: 's', 'source-layer': 'building'}]);
    const ask = () => b.query('https://example.com/a.pbf', {source: 's', sourceLayers: ['building'], z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 4096} as Parameters<TileBuilder['query']>[1]);
    const first = await ask();
    mock.timers.enable({apis: ['setTimeout']});
    try {
        await ask();
        mock.timers.tick(9000);
        assert.equal(decoded.size, 1);
        await ask();
        mock.timers.tick(9000);
        assert.equal(decoded.size, 1);
        mock.timers.tick(1000);
        assert.equal(decoded.size, 0);
        assert.deepEqual(await ask(), first);
        assert.ok(first.length > 0);
        assert.equal(requests, 1);
    } finally { mock.timers.reset(); }
});
