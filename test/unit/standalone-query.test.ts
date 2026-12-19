// The standalone queries `querySource` and `queryElevation` read tiles with no map (#4435).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
const g = globalThis as Record<string, unknown>;
g.__DEV__ = false; g.__VERSION__ = 'test';
const {querySource, queryElevation} = await import('../../src/tile-query.ts');
const {addProtocol, removeProtocol} = await import('../../src/page/protocols.ts');
const {tileId} = await import('../../src/tiles/pmtiles.ts');

const pbf = readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url));

/** A PNG of 4 x 4 pixels with one height in the encoding `terrarium`. */
function demTile(height: number) {
    const v = height + 32768, rgb = [Math.floor(v / 256), Math.floor(v) % 256, Math.round((v % 1) * 256)];
    const raw = Buffer.alloc(4 * (1 + 4 * 3));
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) raw.set(rgb, y * 13 + 1 + x * 3);
    const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
    const chunk = (type: string, data: Buffer) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length); b.write(type, 4); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(4); ihdr.writeUInt32BE(4, 4); ihdr[8] = 8; ihdr[9] = 2;
    return new Uint8Array(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** A `fetch` that answers each URL with `answer(url)`: bytes, a status, or an object for JSON. */
function server(answer: (url: string) => Uint8Array | number | object) {
    const asked: string[] = [];
    const fetch = (async (input: string) => {
        const url = String(input), a = answer(url);
        asked.push(url);
        return typeof a == 'number' ? new Response(null, {status: a}) : a instanceof Uint8Array ? new Response(a) : Response.json(a);
    }) as typeof globalThis.fetch;
    return {fetch, asked};
}

// The height of a DEM tile of zoom 10 from its column and row.
const height = (url: string) => { const [, x, y] = /\/10\/(\d+)\/(\d+)/.exec(url)!.map(Number); return x * 10 + (y % 10); };
const dem = {tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium' as const, maxzoom: 10, tileSize: 256};

test('queryElevation reads the height of a position from a DEM tile, as {height, attribution, errors} (#4435)', async () => {
    const {fetch, asked} = server(url => demTile(height(url)));
    const h = await queryElevation({...dem, attribution: '© DEM'}, [6.1, 45.9], {fetch});
    assert.equal(asked.length, 1);
    assert.deepEqual(h, {height: height(asked[0]), attribution: ['© DEM'], errors: []});
});

test('queryElevation gives the profile of a route across several DEM tiles, with distances from the start (#4435)', async () => {
    const {fetch, asked} = server(url => demTile(height(url)));
    const line = {type: 'LineString' as const, coordinates: [[5.9, 45.8], [6.9, 46.45]]};
    const p = await queryElevation({...dem, attribution: '© DEM'}, line, {fetch, spacing: 1000});
    const total = 2 * 6371008.8 * Math.asin(Math.sqrt(Math.sin((46.45 - 45.8) * Math.PI / 360) ** 2 + Math.cos(45.8 * Math.PI / 180) * Math.cos(46.45 * Math.PI / 180) * Math.sin(Math.PI / 360) ** 2));
    assert.ok(new Set(asked).size > 3, `tiles: ${new Set(asked).size}`);
    assert.equal(p.positions.length, Math.ceil(total / 1000) + 1);
    assert.equal(p.distances[0], 0);
    assert.ok(Math.abs(p.distances.at(-1)! - total) < 5, `${p.distances.at(-1)} against ${total}`);
    for (let i = 1; i < p.distances.length - 1; i++) assert.ok(Math.abs(p.distances[i] - p.distances[i - 1] - 1000) < 5, `step ${i}`);
    assert.deepEqual(p.positions[0].slice(0, 2), [5.9, 45.8]);
    assert.deepEqual(p.positions.at(-1)!.slice(0, 2), [6.9, 46.45]);
    assert.ok(p.positions.every(q => typeof q[2] == 'number'));
    // The heights of the tiles rise from the first to the last tile.
    let up = 0, down = 0;
    for (let i = 1; i < p.positions.length; i++) { const d = p.positions[i][2]! - p.positions[i - 1][2]!; d > 0 ? up += d : down -= d; }
    assert.equal(p.ascent, up); assert.equal(p.descent, down);
    assert.equal(p.zoom, 10);
    assert.deepEqual(p.attribution, ['© DEM']);
    assert.deepEqual(p.errors, []);
});

test('queryElevation gives null for the samples of a failed tile, and rejects when every tile fails (#4435)', async () => {
    const at = [[6.1, 45.9], [8.1, 45.9]];
    const {fetch} = server(url => url.includes('/10/529/') ? 503 : demTile(height(url)));
    const hs = await queryElevation(dem, at, {fetch});
    assert.equal(hs[0], null);
    assert.equal(typeof hs[1], 'number');
    assert.equal(hs.errors.length, 1);
    assert.match(hs.errors[0].message, /HTTP 503/);
    const down = server(() => 503).fetch;
    await assert.rejects(queryElevation(dem, at, {fetch: down}), /E54435 queryElevation\(\): every tile of the call failed \(2\)/);
});

test('queryElevation rejects above "maxTiles" and "maxSamples" before any request, and names a zoom that fits (#4435)', async () => {
    const {fetch, asked} = server(url => demTile(height(url)));
    const line = {type: 'LineString' as const, coordinates: [[5.9, 45.8], [6.9, 46.45]]};
    await assert.rejects(queryElevation(dem, line, {fetch, spacing: 100, maxTiles: 4}), /E24435 queryElevation\(\): the positions need \d+ tiles at zoom 10, more than "maxTiles" \(4\)\. Pass a lower "zoom" \(\d+ needs [1-4]\)/);
    await assert.rejects(queryElevation(dem, line, {fetch, spacing: 1}), /E34435 queryElevation\(\): the call has \d+ samples, more than "maxSamples" \(100000\)/);
    assert.equal(asked.length, 0);
});

test('queryElevation reads a sample whose tile is missing (404) from the nearest ancestor, and gives the zoom of each sample (#4871)', async () => {
    const line = {type: 'LineString' as const, coordinates: [[5.9, 45.8], [6.9, 46.45]]};
    const at = (url: string) => /\/(\d+)\/(\d+)\/(\d+)/.exec(url)!.slice(1).map(Number);
    // Odd columns at zoom 10 have no tile, and the tiles of zoom 9 have the height 77.
    const part = server(url => { const [z, x] = at(url); return z === 10 ? (x % 2 ? 404 : demTile(5)) : demTile(77); });
    const p = await queryElevation(dem, line, {fetch: part.fetch, spacing: 1000});
    assert.equal(p.zooms.length, p.positions.length);
    assert.ok(p.zooms.includes(10) && p.zooms.includes(9), String(p.zooms));
    assert.ok(p.positions.every((q, i) => q[2] === (p.zooms[i] === 10 ? 5 : 77)), JSON.stringify(p.positions.map(q => q[2])));
    assert.equal(p.zoom, 10);
    assert.deepEqual(p.errors, []);
    // A tile that is missing at every level gives null and a null zoom.
    const none = await queryElevation(dem, line, {fetch: server(() => 404).fetch, spacing: 1000});
    assert.ok(none.positions.every(q => q[2] === null) && none.zooms.every(q => q === null));
    // The fallback stops at the "minzoom" of the source.
    const floor = server(() => 404);
    assert.ok((await queryElevation({...dem, minzoom: 10}, line, {fetch: floor.fetch, spacing: 1000})).zooms.every(q => q === null));
    assert.ok(floor.asked.every(u => at(u)[0] === 10));
    // A 204 tile has no data, and no ancestor is read for it.
    const empty = server(url => at(url)[0] === 10 ? 204 : demTile(77));
    assert.ok((await queryElevation(dem, line, {fetch: empty.fetch, spacing: 1000})).zooms.every(q => q === null));
    assert.ok(empty.asked.every(u => at(u)[0] === 10));
    // The other forms read from the ancestor too.
    const one = await queryElevation(dem, [6, 46], {fetch: server(url => at(url)[0] === 10 ? 404 : demTile(77)).fetch});
    assert.equal(one.height, 77);
});

test('queryElevation falls back to an ancestor in a PMTiles archive that has no tile at its max zoom, and a 5xx does not fall back (#4871)', async () => {
    const varint = (n: number) => { const out: number[] = []; while (n > 127) { out.push(n & 127 | 128); n = Math.floor(n / 128); } out.push(n); return out; };
    const tile = demTile(77), dir = [1, ...varint(tileId(0, 0, 0)), 1, ...varint(tile.length), 1];
    const file = new Uint8Array(127 + dir.length + tile.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 1; file[99] = 2; file[100] = 0; file[101] = 3;
    file.set(dir, 127); file.set(tile, 127 + dir.length);
    const fetch = (async (_url: string, init?: RequestInit) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init?.headers as Record<string, string>)?.Range ?? '') ?? [];
        return a ? new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206}) : new Response(file);
    }) as typeof globalThis.fetch;
    const p = await queryElevation({url: 'pmtiles://https://v.test/dem.pmtiles', encoding: 'terrarium'}, {type: 'LineString', coordinates: [[5.9, 45.8], [6.9, 46.45]]}, {fetch, spacing: 20000});
    assert.equal(p.zoom, 3);
    assert.ok(p.zooms.every(z => z === 0), String(p.zooms));
    assert.ok(p.positions.every(q => q[2] === 77), JSON.stringify(p.positions));
    // A server error is not a missing tile: no ancestor is read, and the call rejects when every tile failed.
    const five = server(url => /\/10\//.test(url) ? 500 : demTile(77));
    await assert.rejects(queryElevation(dem, [6, 46], {fetch: five.fetch}), /E54435|E1163/);
    assert.ok(five.asked.every(u => /\/10\//.test(u)), String(five.asked));
    const mixed = server(url => { const [z, x] = at2(url); return z === 10 ? (x % 2 ? 500 : demTile(5)) : demTile(77); });
    const m = await queryElevation(dem, {type: 'LineString', coordinates: [[5.9, 45.8], [6.9, 46.45]]}, {fetch: mixed.fetch, spacing: 1000});
    assert.ok(m.errors.length > 0 && m.zooms.every(z => z === 10 || z === null), String(m.zooms));
});
const at2 = (url: string) => /\/(\d+)\/(\d+)\/(\d+)/.exec(url)!.slice(1).map(Number);

test('the tile-limit errors carry needed, zoom, maxTiles and fitZoom, and a retry at fitZoom resolves (#4870)', async () => {
    const {fetch} = server(url => demTile(height(url)));
    const line = {type: 'LineString' as const, coordinates: [[5.9, 45.8], [6.9, 46.45]]};
    const flat = server(() => demTile(5)).fetch;
    const e = await queryElevation(dem, line, {fetch, spacing: 100, maxTiles: 4}).then(() => assert.fail('resolved'), (x: any) => x);
    assert.match(e.message, /E24435/);
    assert.ok(e.needed > 4 && e.zoom === 10 && e.maxTiles === 4 && Number.isInteger(e.fitZoom) && e.fitZoom < 10, JSON.stringify(e));
    assert.match(e.message, /a larger "spacing" or a shorter line/);
    assert.doesNotMatch(e.message, /fewer positions/);
    assert.ok((await queryElevation(dem, line, {fetch: flat, spacing: 100, maxTiles: 4, zoom: e.fitZoom})).positions.length > 0);
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14};
    const h = await querySource(src, [-180, -85, 180, 85], {fetch, maxTiles: 0}).then(() => assert.fail('resolved'), (x: any) => x);
    assert.match(h.message, /E194435/);
    assert.ok(h.needed > 10000 && h.maxTiles === 10000 && h.zoom === 14 && h.fitZoom < 14, JSON.stringify(h));
    const s = await querySource(src, [5, 45, 6, 46], {fetch}).then(() => assert.fail('resolved'), (x: any) => x);
    assert.match(s.message, /E24435/);
    assert.ok(s.needed > 64 && s.zoom === 14 && s.maxTiles === 64 && s.fitZoom < 14, JSON.stringify(s));
    const none = await querySource({...src, minzoom: 14}, [-180, -85, 180, 85], {fetch}).then(() => assert.fail('resolved'), (x: any) => x);
    assert.equal(none.fitZoom, null);
});

test('querySource reads the features of one vector tile, with their geometry in degrees (#4435)', async () => {
    const {fetch} = server(() => new Uint8Array(pbf));
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14};
    const fs = await querySource(src, {z: 14, x: 4823, y: 6160}, {fetch, sourceLayers: ['building'], geometry: true});
    assert.ok(fs.length > 100, `${fs.length}`);
    const west = 4823 / 2 ** 14 * 360 - 180, east = 4824 / 2 ** 14 * 360 - 180;
    for (const f of fs.slice(0, 50)) {
        assert.equal(f.type, 'Feature'); assert.equal(f.sourceLayer, 'building'); assert.deepEqual(f.tile, {z: 14, x: 4823, y: 6160});
        const g = f.geometry as {type: string; coordinates: any};
        const c: number[] = g.type === 'MultiPolygon' ? g.coordinates[0][0][0] : g.coordinates[0][0];
        assert.ok(c[0] > west - 0.01 && c[0] < east + 0.01, `${c}`);
    }
    assert.deepEqual(fs.attribution, []);
});

test('querySource gives one feature for each id across tiles, and every piece with geometry: true (#4435)', async () => {
    const {fetch} = server(() => new Uint8Array(pbf));
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14, attribution: '© Tiles'};
    // A rectangle over two tiles of zoom 14 (each answers with the same data, so each id is in both).
    const w = 4823 / 2 ** 14 * 360 - 180, e = 4825 / 2 ** 14 * 360 - 180 - 1e-6, lat = 51.1;
    const one = await querySource(src, [w, lat, e, lat + 1e-4], {fetch, sourceLayers: ['building']});
    const ids = one.filter(f => f.id !== undefined).map(f => `${f.sourceLayer}|${f.id}`);
    assert.ok(ids.length > 0);
    assert.equal(new Set(ids).size, ids.length);
    const all = await querySource(src, [w, lat, e, lat + 1e-4], {fetch, sourceLayers: ['building'], geometry: true});
    assert.ok(all.length > one.length, `${all.length} and ${one.length}`);
    assert.deepEqual(new Set(all.map(f => `${f.tile.x}`)), new Set(['4823', '4824']));
    assert.deepEqual(all.attribution, ['© Tiles']);
});

test('querySource reads a PMTiles archive and the attribution of a TileJSON (#4435)', async () => {
    const varint = (n: number) => { const out: number[] = []; while (n > 127) { out.push(n & 127 | 128); n = Math.floor(n / 128); } out.push(n); return out; };
    const dir = [1, ...varint(tileId(0, 0, 0)), 1, ...varint(pbf.length), 1];
    const file = new Uint8Array(127 + dir.length + pbf.length), v = new DataView(file.buffer);
    file.set(new TextEncoder().encode('PMTiles')); file[7] = 3;
    v.setUint32(8, 127, true); v.setUint32(16, dir.length, true); v.setUint32(56, 127 + dir.length, true);
    file[97] = 1; file[98] = 1; file[99] = 1; file[100] = 0; file[101] = 0;
    file.set(dir, 127); file.set(pbf, 127 + dir.length);
    const fetch = (async (_url: string, init?: RequestInit) => {
        const [, a, b] = /bytes=(\d+)-(\d+)/.exec((init?.headers as Record<string, string>)?.Range ?? '') ?? [];
        return a ? new Response(file.subarray(+a, Math.min(file.length, +b + 1)), {status: 206}) : new Response(file);
    }) as typeof globalThis.fetch;
    const fs = await querySource({url: 'pmtiles://https://v.test/a.pmtiles'}, {z: 0, x: 0, y: 0}, {fetch, sourceLayers: ['water']});
    assert.ok(fs.length > 0);
    const json = server(url => url.endsWith('.json') ? {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14, attribution: '© TileJSON'} : new Uint8Array(pbf));
    const viaJSON = await querySource({url: 'https://v.test/tiles.json', attribution: '© TileJSON'}, {z: 14, x: 4823, y: 6160}, {fetch: json.fetch, sourceLayers: ['water']});
    assert.deepEqual(viaJSON.attribution, ['© TileJSON']);
});

test('querySource rejects above "maxTiles" with a zoom that fits, and rejects a wrong place or source (#4435)', async () => {
    const {fetch, asked} = server(() => new Uint8Array(pbf));
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14};
    await assert.rejects(querySource(src, [5, 45, 6, 46], {fetch}), /E24435 querySource\(\): the rectangle needs \d+ tiles at zoom 14, more than "maxTiles" \(64\)\. Pass a lower "zoom" \(\d+ needs \d+\)/);
    await assert.rejects(querySource(src, [6, 45, 5, 46], {fetch}), /E14435/);
    await assert.rejects(querySource({...src, type: 'raster-dem'} as never, [6, 45], {fetch}), /E4435 querySource\(\): the source has "type": "raster-dem"/);
    assert.equal(asked.length, 0);
});

test('the queries follow transformRequest and addProtocol, and stop at an abort (#4435)', async () => {
    const {fetch, asked} = server(url => demTile(height(url)));
    const transformRequest = (url: string, type?: string) => ({url: url.replace('dem.test', 'other.test') + '?type=' + type});
    await queryElevation(dem, [6.1, 45.9], {fetch, transformRequest});
    assert.match(asked[0], /^https:\/\/other\.test\/10\/\d+\/\d+\.png\?type=Tile$/);
    addProtocol('demtest', async req => ({data: demTile(height(req.url)).buffer}));
    try {
        const h = await queryElevation({...dem, tiles: ['demtest://x/{z}/{x}/{y}']}, [6.1, 45.9]);
        assert.equal(typeof h.height, 'number');
    } finally { removeProtocol('demtest'); }
    const ac = new AbortController();
    ac.abort(new Error('stopped'));
    await assert.rejects(queryElevation(dem, [6.1, 45.9], {fetch, signal: ac.signal}), /stopped/);
});

test('queryElevation spaces samples the short way across the antimeridian (#4435)', async () => {
    const {fetch} = server(() => demTile(5));
    const p = await queryElevation(dem, {type: 'LineString', coordinates: [[179.9, 10], [-179.9, 10]]}, {fetch, spacing: 5000});
    assert.ok(p.distances.at(-1)! < 23000 && p.distances.at(-1)! > 21000, `${p.distances.at(-1)}`);
    assert.ok(p.positions.every(q => Math.abs(q[0]) > 179.8 && Math.abs(q[0]) <= 180), JSON.stringify(p.positions));
    for (let i = 1; i < p.distances.length - 1; i++) assert.ok(Math.abs(p.distances[i] - p.distances[i - 1] - 5000) < 20, `step ${i}`);
});

test('querySource reads the tiles on both sides of the antimeridian for a position near it (#4435)', async () => {
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14};
    for (const lng of [-179.99999, 179.99999]) {
        const {fetch, asked} = server(() => new Uint8Array(pbf));
        const r = await querySource(src, [lng, 10], {fetch, radius: 1000});
        assert.deepEqual(asked.map(u => Number(/\/14\/(\d+)\//.exec(u)![1])).sort((a, b) => a - b), [0, 16383], `${lng}: ${asked}`);
        assert.ok(Array.isArray(r));
    }
});

test('querySource counts the tiles exactly before it builds a list, and "maxTiles: 0" has a hard limit (#4435)', async () => {
    const {fetch, asked} = server(() => new Uint8Array(pbf));
    const src = {tiles: ['https://v.test/{z}/{x}/{y}.pbf'], maxzoom: 14};
    const t = Date.now();
    await assert.rejects(querySource(src, [-180, -85, 180, 85], {fetch}), /needs 2\d\d\d\d\d\d\d\d tiles at zoom 14, more than "maxTiles" \(64\)/);
    await assert.rejects(querySource(src, [-180, -85, 180, 85], {fetch, maxTiles: 0}), /E194435 querySource\(\): the rectangle needs \d+ tiles at zoom 14, more than the 10000 that "maxTiles: 0" allows\. Pass a lower "zoom"/);
    assert.ok(Date.now() - t < 2000);
    assert.equal(asked.length, 0);
});

test('queryElevation gives "maxSamples: 0" a hard limit, checked before any array is built (#4435)', async () => {
    const {fetch, asked} = server(() => demTile(5));
    const t = Date.now();
    await assert.rejects(queryElevation(dem, {type: 'LineString', coordinates: [[0, 0], [10, 0]]}, {fetch, spacing: 0.01, maxSamples: 0}), /E204435 queryElevation\(\): the call has \d+ samples, more than the 1000000 that "maxSamples: 0" allows\./);
    assert.ok(Date.now() - t < 2000);
    assert.equal(asked.length, 0);
});
