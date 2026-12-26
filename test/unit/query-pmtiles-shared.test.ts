// #5509: the calls of `querySource` and `queryElevation` on one PMTiles archive share its header and its directories.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const g = globalThis as Record<string, unknown>;
g.__DEV__ = false; g.__VERSION__ = 'test';
const {queryElevation, querySource} = await import('../../src/tile-query.ts');
const {encodePNG} = await import('../../src/server/hillshade.ts');
const {tileId, PMTiles} = await import('../../src/tiles/pmtiles.ts');

const pbf = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const varint = (n: number) => { const out: number[] = []; while (n > 127) { out.push(n & 127 | 128); n = Math.floor(n / 128); } out.push(n); return out; };
/** A directory without compression. A `run` of 0 is the pointer to a leaf directory. */
const directory = (es: {id: number; run: number; length: number; offset: number}[]) => new Uint8Array([...varint(es.length), ...es.flatMap((e, i) => varint(e.id - (i ? es[i - 1].id : 0))), ...es.flatMap(e => varint(e.run)), ...es.flatMap(e => varint(e.length)), ...es.flatMap(e => varint(e.offset + 1))]);

/** An archive of zoom 0 to 3, whose tiles are all the same: the tiles of zoom 0 to 2 are in one leaf directory and those of zoom 3 in another. The directories lie past the first 16 KB. */
function archive(name = 'one', tile: Uint8Array = pbf, compression = 1) {
    const all: {z: number; x: number; y: number}[] = [];
    for (let z = 0; z < 4; z++) for (let x = 0; x < 2 ** z; x++) for (let y = 0; y < 2 ** z; y++) all.push({z, x, y});
    const leaf = (zs: number[]) => directory(all.filter(t => zs.includes(t.z)).map(t => tileId(t.z, t.x, t.y)).sort((a, b) => a - b).map(id => ({id, run: 1, length: tile.length, offset: 0})));
    const low = leaf([0, 1, 2]), high = leaf([3]), root = directory([{id: 0, run: 0, length: low.length, offset: 0}, {id: tileId(3, 0, 0), run: 0, length: high.length, offset: low.length}]);
    const meta = new TextEncoder().encode(JSON.stringify({attribution: name})), leafAt = 20000, dataAt = leafAt + low.length + high.length;
    const file = new Uint8Array(dataAt + tile.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    for (const [at, n] of [[8, 127], [16, root.length], [24, 127 + root.length], [32, meta.length], [40, leafAt], [56, dataAt]]) v.setUint32(at, n, true);
    file.set([1, compression, 1, 0, 3], 97);
    file.set(root, 127); file.set(meta, 127 + root.length); file.set(low, leafAt); file.set(high, leafAt + low.length); file.set(tile, dataAt);
    return {file, kind: (at: number) => at === 0 ? 'header' : at === leafAt ? 'low' : at === leafAt + low.length ? 'high' : 'tile'};
}

/** A server of one archive, which counts the requests for each part. `on` can answer a request itself. */
function serve(on?: (kind: string, init: RequestInit, n: number) => Response | Promise<Response> | void) {
    const s = {...archive(), tag: 'a' as string | undefined, asked: [] as string[], count: (kind: string) => s.asked.filter(k => k === kind).length, fetch: undefined as unknown as typeof fetch};
    s.fetch = (async (_url: string, init: RequestInit) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init.headers as Record<string, string>).Range)!, kind = s.kind(+a);
        s.asked.push(kind);
        await new Promise(r => setTimeout(r, 5));
        const own = await on?.(kind, init, s.count(kind));
        if (init.signal?.aborted) throw init.signal.reason;
        return own ?? new Response(s.file.slice(+a, +b + 1), {status: 206, headers: s.tag ? {etag: s.tag} : {}});
    }) as typeof fetch;
    return s;
}
let names = 0;
const source = () => ({url: `pmtiles://https://v.test/${++names}.pmtiles`});
const at = (z: number, x: number, y: number) => ({z, x, y}), only = {sourceLayers: ['water']};

test('20 parallel calls ask once for the header and once for each directory, and a later call asks for its tile only', async () => {
    const s = serve(), src = source();
    const all = await Promise.all(Array.from({length: 20}, (_, i) => querySource(src, i % 2 ? at(3, i % 8, 1) : at(2, i % 4, 1), {...only, fetch: s.fetch})));
    assert.deepEqual([s.count('header'), s.count('low'), s.count('high'), s.count('tile')], [1, 1, 1, 20]);
    assert.ok(all.every(fs => fs.length === all[0].length && fs.length > 0 && fs.attribution.join() === 'one'));
    await querySource(src, at(3, 7, 7), {...only, fetch: s.fetch});
    assert.deepEqual([s.asked.length, s.asked.at(-1)], [24, 'tile']);
});

test('a failed request is not kept: the header, and a directory', async () => {
    const s = serve((kind, _, n) => n === 1 && kind !== 'tile' ? new Response(null, {status: 500}) : undefined), src = source(), ask = () => querySource(src, at(3, 1, 1), {...only, fetch: s.fetch});
    await assert.rejects(Promise.all([ask(), ask()]), /HTTP 500/);
    assert.equal(s.count('header'), 1);
    await assert.rejects(ask(), /E54435.*HTTP 500/);
    assert.ok((await ask()).length > 0);
    assert.deepEqual([s.count('header'), s.count('high'), s.count('tile')], [2, 2, 1]);
});

test('the abort of a call ends that call only, and the last one that leaves stops the request', async () => {
    const signals: AbortSignal[] = [], hold = Promise.withResolvers<void>();
    const s = serve(async (kind, init) => { if (kind === 'header') { signals.push(init.signal!); await Promise.race([hold.promise, new Promise(r => init.signal!.addEventListener('abort', r))]); } }), src = source();
    const a = new AbortController(), b = new AbortController(), ask = (c?: AbortController) => querySource(src, at(3, 1, 1), {...only, fetch: s.fetch, signal: c?.signal, requestTimeout: 0});
    // The first call, which made the request, is aborted.
    const first = ask(a), second = ask();
    await new Promise(r => setTimeout(r, 30));
    a.abort(new Error('not wanted'));
    await assert.rejects(first, /not wanted/);
    assert.equal(signals[0].aborted, false);
    hold.resolve();
    assert.ok((await second).length > 0);
    assert.equal(s.count('header'), 1);
    // Another archive, whose only call is aborted: its request stops, and the next call makes a new one.
    const t = serve(async (kind, init, n) => { if (kind === 'header' && n === 1) { signals.push(init.signal!); await new Promise(r => init.signal!.addEventListener('abort', r)); } }), other = source();
    const alone = querySource(other, at(3, 1, 1), {...only, fetch: t.fetch, signal: b.signal, requestTimeout: 0});
    await new Promise(r => setTimeout(r, 30));
    b.abort(new Error('not wanted'));
    await assert.rejects(alone, /not wanted/);
    assert.equal(signals[1].aborted, true);
    assert.ok((await querySource(other, at(3, 1, 1), {...only, fetch: t.fetch, requestTimeout: 0})).length > 0);
    // A call that waits only for its tile leaves the directories to the next call.
    const c = new AbortController(), u = serve(async (kind, init, n) => { if (kind === 'tile' && n === 1) { c.abort(new Error('not wanted')); await new Promise(r => setTimeout(r, 5)); } }), third = source();
    await assert.rejects(querySource(third, at(3, 1, 1), {...only, fetch: u.fetch, signal: c.signal}), /not wanted/);
    await querySource(third, at(3, 1, 1), {...only, fetch: u.fetch});
    assert.deepEqual([u.count('header'), u.count('high'), u.count('tile')], [1, 1, 2]);
    // A call that is aborted before it starts makes no request and changes nothing for the others.
    await assert.rejects(ask(a), /not wanted/);
    await ask();
    assert.equal(s.count('header'), 1);
});

test('an archive that changed is read again, by its ETag or Last-Modified', async () => {
    for (const header of ['etag', 'last-modified']) {
        let version = 'Thu, 01 Oct 2026 00:00:00 GMT';
        const s = serve(), fetch = (async (url: string, init: RequestInit) => { const r = await s.fetch(url, init); return new Response(r.body, {status: r.status, headers: {[header]: version}}); }) as typeof globalThis.fetch, src = source();
        await querySource(src, at(3, 1, 1), {...only, fetch});
        // In the new version all parts lie elsewhere, so the old directories would give wrong bytes.
        Object.assign(s, {file: (() => { const f = archive('two').file, out = new Uint8Array(f.length + 1000), v = new DataView(out.buffer); out.set(f.subarray(0, 20000)); out.set(f.subarray(20000), 21000); v.setUint32(40, 21000, true); v.setUint32(56, v.getUint32(56, true) + 1000, true); return out; })()});
        s.kind = (n => (at: number) => n(at && at - 1000))(s.kind);
        version = 'Fri, 02 Oct 2026 00:00:00 GMT'; s.asked.length = 0;
        const calls = await Promise.all([1, 2, 3].map(x => querySource(src, at(3, x, 1), {...only, fetch})));
        assert.ok(calls.every(fs => fs.length > 0 && !fs.errors.length), header);
        assert.equal(s.count('header'), 1, header);
        assert.deepEqual((await querySource(src, at(3, 1, 1), {...only, fetch})).attribution, ['two'], header);
    }
});

/** An elevation tile of 32 by 32 pixels, with too many colors for a palette. */
const image = () => encodePNG(32, 32, new Uint8Array(4096).map((_, i) => i % 4 === 3 ? 255 : i % 4 ? i * 7 >> i % 4 : 130));

/** The archive with its directories and tiles 1000 bytes later. */
function later({file, kind}: ReturnType<typeof archive>) {
    const out = new Uint8Array(file.length + 1000), v = new DataView(out.buffer);
    out.set(file.subarray(0, 20000)); out.set(file.subarray(20000), 21000);
    v.setUint32(40, 21000, true); v.setUint32(56, v.getUint32(56, true) + 1000, true);
    return {file: out, kind: (at: number) => kind(at && at - 1000)};
}

test('an archive that was replaced on a server without ETag and Last-Modified is read again when a tile cannot be read', async () => {
    const png = await image(), dem = (o: object) => queryElevation({...src, encoding: 'terrarium'}, [-179, 1], {...o, zoom: 3});
    let src = source();
    for (const [name, tile, compression, ask] of [
        ['gzip', new Uint8Array(gzipSync(pbf)), 2, (o: object) => querySource(src, at(3, 1, 1), {...only, ...o})],
        ['an image without compression', png, 1, dem],
    ] as const) {
        const s = Object.assign(serve(), archive('one', tile, compression), {tag: undefined}), what = (r: {length?: number; height?: number | null}) => r.length ?? r.height, was = what(await ask({fetch: s.fetch}));
        assert.ok(was, name);
        Object.assign(s, later(archive('one', tile, compression)));
        s.asked.length = 0;
        const found = await ask({fetch: s.fetch});
        assert.equal(what(found), was, name);
        assert.deepEqual([found.errors.length, s.count('header'), s.asked.filter(k => k === 'tile').length], [0, 1, 2], `${name}: ${s.asked}`);
        src = source();
    }
});

test('a tile that is not valid gzip is asked for once, and a later call opens the archive once more', async () => {
    const s = Object.assign(serve(), archive('one', new Uint8Array(200).fill(7), 2), {tag: undefined}), src = source(), ask = () => querySource(src, [-179, -80, 179, 80], {...only, fetch: s.fetch, zoom: 2});
    await assert.rejects(ask(), /E54435.*the tile 2\/\d\/\d is not valid gzip/);
    assert.deepEqual([s.count('header'), s.count('tile')], [1, 16]);
    await assert.rejects(ask(), /is not valid gzip/);
    assert.equal(s.count('header'), 2);
});

test('two servers that give the archive another ETag in turn do not end in a loop', async () => {
    const s = serve();
    let n = 0;
    const fetch = (async (url: string, init: RequestInit) => { const r = await s.fetch(url, init); return new Response(r.body, {status: r.status, headers: {etag: `"${n++ % 2}"`}}); }) as typeof globalThis.fetch, src = source();
    assert.ok((await querySource(src, at(3, 1, 1), {...only, fetch})).length > 0);
    assert.ok(s.asked.length < 12, String(s.asked));
});

test('calls with another fetch, other headers or other hosts share nothing, and a new transformRequest with the same answer does', async () => {
    const s = serve(), src = source(), ask = (o: object = {}) => querySource(src, at(3, 1, 1), {...only, fetch: s.fetch, ...o});
    const as = (token: string) => ({transformRequest: (url: string) => ({url, headers: {Authorization: token}})});
    await ask(as('a')); await ask(as('a'));
    assert.equal(s.count('header'), 1);
    await ask(as('b'));
    assert.equal(s.count('header'), 2);
    await ask({fetch: ((...a: Parameters<typeof fetch>) => s.fetch(...a)) as typeof fetch});
    assert.equal(s.count('header'), 3);
    await ask({...as('a'), allowHosts: ['v.test']});
    assert.equal(s.count('header'), 4);
    // A host that a call does not allow is refused, also when another call has read the archive.
    await assert.rejects(ask({...as('a'), allowHosts: ['other.test']}), /E74435/);
});

test('the archives have a limit in number, in bytes and in time', async t => {
    const s = serve(), first = source(), ask = (src: {url: string}) => querySource(src, at(3, 1, 1), {...only, fetch: s.fetch});
    await ask(first);
    for (let i = 0; i < 16; i++) await ask(source());
    assert.equal(s.count('header'), 17);
    await ask(first);
    assert.equal(s.count('header'), 18);
    // A server without Range requests sends the whole file, 40 MB: it is not kept after the call.
    const big = new Uint8Array(40 << 20), one = archive().file, whole = source();
    let sent = 0;
    big.set(one);
    const fetch = (async () => { sent++; return new Response(big); }) as unknown as typeof globalThis.fetch;
    await querySource(whole, at(3, 1, 1), {...only, fetch});
    const before = sent;
    await querySource(whole, at(3, 1, 1), {...only, fetch});
    assert.ok(sent > before);
    // The leaf directories of a reader stay under its limit.
    const pm = new PMTiles('https://v.test/x.pmtiles', s.fetch, undefined, 64 * 64);
    for (const z of [2, 3, 2, 3]) await pm.tile(z, 1, 1);
    assert.ok(pm.held < 64 * 64 + 17000, String(pm.held));
    // After a minute the archive is read again.
    t.mock.timers.enable({apis: ['setTimeout']});
    const u = serve(), old = source(), quick = ((_: string, init: RequestInit) => { const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init.headers as Record<string, string>).Range)!; u.asked.push(u.kind(+a)); return Promise.resolve(new Response(u.file.slice(+a, +b + 1), {status: 206})); }) as unknown as typeof globalThis.fetch;
    const again = () => querySource(old, at(3, 1, 1), {...only, fetch: quick, timeout: 0, requestTimeout: 0});
    await again(); t.mock.timers.tick(59000); await again();
    assert.equal(u.count('header'), 1);
    t.mock.timers.tick(2000); await again();
    assert.equal(u.count('header'), 2);
});

test('a call keeps the whole file of a server without Range requests until it ends, also above the limit of all archives', async () => {
    const big = new Uint8Array(40 << 20), src = {...source(), encoding: 'terrarium' as const};
    big.set(archive('one', await image()).file);
    let sent = 0;
    const fetch = (async () => { sent++; return new Response(big); }) as unknown as typeof globalThis.fetch;
    // The 64 tiles of zoom 3 are more than the call reads at a time.
    const all = Array.from({length: 64}, (_, i): [number, number] => [(i % 8) * 45 - 170, [80, 70, 50, 20, -20, -50, -70, -80][i >> 3]]);
    const heights = await queryElevation(src, all, {fetch, zoom: 3});
    assert.ok(heights.every(h => h !== null) && !heights.errors.length);
    assert.equal(sent, 1);
    await queryElevation(src, all[0], {fetch, zoom: 3});
    assert.equal(sent, 2, 'the file is not kept after the call');
});

test('a dropped connection is tried again, and a call without a connection does not try each tile three times', async () => {
    const drop = () => { throw new TypeError('fetch failed'); };
    const s = serve((kind, _, n) => n === 1 ? drop() : undefined), fs = await querySource(source(), at(3, 1, 1), {...only, fetch: s.fetch});
    assert.ok(fs.length > 0 && !fs.errors.length);
    assert.deepEqual([s.count('header'), s.count('high'), s.count('tile')], [2, 2, 2]);
    let n = 0;
    const from = Date.now();
    await assert.rejects(querySource({tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 3}, [-179, -80, 179, 80], {fetch: (async () => { n++; return drop(); }) as unknown as typeof fetch}), /E54435/);
    assert.ok(n < 64 + 2 * 6 + 1 && Date.now() - from < 5000, `${n} requests`);
});
