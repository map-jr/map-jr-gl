// A vector source with `encoding: 'mlt'` has MapLibre Tiles, which the part `mlt` of the worker decodes (src/tiles/mlt.ts,
// #1436). The fixture tile is encoded again as MLT with the encoder of `@maplibre/mlt`: the tile builder and the
// queries give the same results for both encodings.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {register} from 'node:module';
import type {Layer} from '@maplibre/mlt';
import {resolveStyle} from '../../src/style/resolve.ts';
import {mltSources} from '../../src/style/engine-style.ts';
import {decodeVectorTile} from '../../src/tiles/mvt.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {toGL} from '../../src/tiles/tile.ts';
import {fetchWith} from '../../src/tiles/requests.ts';

// (The files of `@maplibre/mlt` import each other without the extension `.js`, which a bundler adds and Node does not.)
register('data:text/javascript,' + encodeURIComponent("export async function resolve(s, c, next) { try { return await next(s, c); } catch (e) { if (/^\\.\\.?\\//.test(s) && c.parentURL?.includes('/@maplibre/mlt/')) return next(s + '.js', c); throw e; } }"));
const {encodeTile} = await import('@maplibre/mlt');
const {decodeMLT} = await import('../../src/tiles/mlt.ts');

const mvt = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));

/** The fixture as MLT: each feature with its id, its properties and its geometry in the units of the tile. */
function toMLT(bytes: Uint8Array): Uint8Array {
    const layers: Layer[] = [];
    for (const [name, l] of Object.entries(decodeVectorTile(bytes))) {
        const features: Layer['features'] = [];
        for (const f of l.features) {
            const coords: number[] = [], ends: number[] = [];
            f.geometry(l.extent, coords, ends);
            const rings = ends.map((end, i) => { const out: [number, number][] = []; for (let k = i ? ends[i - 1] : 0; k < end; k++) out.push([coords[2 * k], coords[2 * k + 1]]); return out; });
            const geometry = f.type === 1 ? {type: 'MultiPoint' as const, coordinates: rings.map(r => r[0])}
                : f.type === 2 ? {type: 'MultiLineString' as const, coordinates: rings}
                : {type: 'Polygon' as const, coordinates: rings};
            features.push({id: typeof f.id === 'number' ? f.id : undefined, geometry, properties: f.properties});
        }
        layers.push({name, features, extent: l.extent});
    }
    return encodeTile(layers);
}
const mlt = toMLT(mvt);

test('mlt: a source with encoding "mlt" is kept, and named for the tile workers', async () => {
    const errors: string[] = [];
    const style = {version: 8, sources: {x: {type: 'vector', encoding: 'mlt', tiles: ['https://example.com/{z}/{x}/{y}.mlt']}, y: {type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}.pbf']}}, layers: []};
    const a = await resolveStyle(style, undefined, undefined, undefined, (e: unknown) => errors.push(String((e as Error).message)));
    assert.deepEqual(errors, []);
    assert.equal(a.sources.x.mlt, true);
    assert.equal(a.sources.y.mlt, undefined);
    assert.deepEqual(mltSources(a), ['x']);
});

test('a source that cannot be used is reported one time to each map that uses the source object (#855)', async () => {
    const style = {version: 8, sources: {none: {type: 'vector'}, other: {type: 'raster'}}, layers: []};
    const a: string[] = [], b: string[] = [];
    const failA = (e: unknown) => a.push(String((e as Error).message)), failB = (e: unknown) => b.push(String((e as Error).message));
    // (Each map has its own cache, #5742.)
    const mapA = [failA, new WeakMap()] as const, mapB = [failB, new WeakMap()] as const;
    for (const [fail, cache] of [mapA, mapB, mapA, mapB]) await resolveStyle(style, undefined, undefined, undefined, fail, undefined, undefined, cache);
    const expected = ['[map-jr-gl] E10063 The source "none" has no "tiles" and no "url". Give it one of them.', '[map-jr-gl] E10063 The source "other" has no "tiles" and no "url". Give it one of them.'];
    assert.deepEqual(a, expected);
    assert.deepEqual(b, expected);
});

test('mlt: the decoded tile has the layers, ids, types, properties and geometry of the same tile as MVT', () => {
    const a = decodeVectorTile(mvt), b = decodeMLT(mlt);
    assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort());
    let n = 0;
    for (const name in a) {
        assert.equal(b[name].features.length, a[name].features.length, name);
        a[name].features.forEach((f, i) => {
            const g = b[name].features[i];
            assert.equal(g.type, f.type, `${name} ${i}`);
            assert.equal(g.id, f.id, `${name} ${i}`);
            assert.deepEqual(g.properties, f.properties, `${name} ${i}`);
            const c1: number[] = [], e1: number[] = [], c2: number[] = [], e2: number[] = [];
            assert.equal(g.geometry(8192, c2, e2), f.geometry(8192, c1, e1));
            assert.deepEqual([c2, e2], [c1, e1], `${name} ${i}`);
            n++;
        });
    }
    assert.ok(n > 500, `${n} features`);
    // (`promoteId` gives the id as in a Mapbox Vector Tile.)
    const promoted = decodeMLT(mlt, {transportation: 'class'});
    assert.equal(promoted.transportation.features[0].id, decodeVectorTile(mvt, {transportation: 'class'}).transportation.features[0].id);
    assert.equal(promoted.water?.features[0].id, undefined);
});

const layers = [
    {id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#00f'}},
    {id: 'roads', type: 'line', source: 's', 'source-layer': 'transportation', paint: {'line-width': ['match', ['get', 'class'], 'primary', 6, 2]}},
    {id: 'tall', type: 'fill-extrusion', source: 's', 'source-layer': 'building', paint: {'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5]}},
    {id: 'poi', type: 'circle', source: 's', 'source-layer': 'poi'},
] as any[];
const req: TileRequest = {id: 1, source: 's', url: 'https://example.com/14/4823/6160', z: 14, overscaled: false};
function builder(bytes: Uint8Array, mltSource: boolean) {
    const b = new TileBuilder((async () => new Response(bytes.slice())) as unknown as typeof fetch);
    b.setStyle(layers);
    b.setContours({}, {}, mltSource ? ['s'] : []);
    return b;
}

test('mlt: a tile of an MLT source is built as the same tile of an MVT source', async () => {
    const a = toGL(await builder(mvt, false).loadIR(req)).tile, b = toGL(await builder(mlt, true).loadIR(req)).tile;
    assert.deepEqual(Object.keys(b.layers).sort(), ['poi', 'roads', 'tall', 'tall\x001', 'water']);
    assert.deepEqual(b, a);
});

// #2712: MapLibre GL JS asks for `application/vnd.maplibre-tile` in the request of each tile of an MLT source, so that a server
// that chooses the format by the header does not answer with MVT. The header of `transformRequest` replaces it.
test('mlt: the request of a tile of an MLT source has the header Accept of MapLibre Tiles, and one of an MVT source has none', async () => {
    const seen: (HeadersInit | undefined)[] = [];
    const run = async (bytes: Uint8Array, mltSource: boolean) => {
        const b = new TileBuilder((async (_u: unknown, init?: RequestInit) => { seen.push(init?.headers); return new Response(bytes.slice()); }) as unknown as typeof fetch);
        b.setStyle(layers);
        b.setContours({}, {}, mltSource ? ['s'] : []);
        await b.loadIR(req);
    };
    await run(mlt, true);
    await run(mvt, false);
    assert.deepEqual(seen, [{Accept: 'application/vnd.maplibre-tile'}, undefined]);
});

test('mlt: an Accept header of transformRequest replaces the default of an MLT tile, whatever its case', async () => {
    const real = globalThis.fetch, sent: unknown[] = [];
    globalThis.fetch = (async (_u: unknown, init?: RequestInit) => { sent.push(init?.headers); return new Response(''); }) as typeof fetch;
    try {
        const ask = async () => ({url: 'https://example.com/t', headers: {accept: 'application/x-custom'}});
        await fetchWith(() => ({transform: true, protocols: []}), ask)('https://example.com/t', {headers: {Accept: 'application/vnd.maplibre-tile'}});
        const keep = async () => ({url: 'https://example.com/t', headers: {Authorization: 'x'}});
        await fetchWith(() => ({transform: true, protocols: []}), keep)('https://example.com/t', {headers: {Accept: 'application/vnd.maplibre-tile'}});
    } finally { globalThis.fetch = real; }
    assert.deepEqual(sent, [{accept: 'application/x-custom'}, {Authorization: 'x', Accept: 'application/vnd.maplibre-tile'}]);
});

test('mlt: a query of features of an MLT source finds what it finds in the MVT tile', async () => {
    const q = {source: 's', z: 14, x: 4823, y: 6160, px: 2048, py: 2048, radius: 0, box: [-100, -100, 4200, 4200] as [number, number, number, number], sourceLayers: ['transportation', 'poi'], geometry: true};
    const a = await builder(mvt, false).query(req.url, q), b = await builder(mlt, true).query(req.url, q);
    assert.ok(a.length > 100, `${a.length} features`);
    assert.deepEqual(b, a);
});

// Tiles that are 76 bytes long, from random changes of a valid tile. The decoder of `@maplibre/mlt` 1.3.0 ran for ever on
// the first one (a stream of 0 values with the technique "morton"), and allocated until the worker was out of memory on
// the other two (a count of vertices, and a count of parts, that the tile does not have). The patch of the package
// (patches/@maplibre__mlt.patch) makes the decoder reject them.
const hostile = {
    'an empty stream with the technique morton': '4b01016180200400041c016b10016e1002020201020530020202020331020101023202010101960201010313870a0a00009c0014140202040402300202020101100000027677100202020a0c',
    'a count of vertices that the tile does not have': '4b01016180200400041c016b10016e1002020201020530020202020331020101023202010101332601010313020a0a00003d0014140202040402300202020101100000027677100202020a0c',
    'a count of parts that the tile does not have': '4b01016180200400041c016b10016e1002020201020530020202020331020101023226010101330201010313020a0a00001400144602020404023002020201011000000276778b0202020a0c',
};
for (const [what, hex] of Object.entries(hostile)) {
    test(`mlt: a tile with ${what} fails at once`, () => {
        const bytes = Uint8Array.from(Buffer.from(hex, 'hex')), start = Date.now();
        // (A script of `vm` stops at the time limit, also inside a call of the decoder.)
        assert.throws(() => runInNewContext('decodeMLT(bytes)', {decodeMLT, bytes}, {timeout: 5000}), (err: any) => err.code !== 'ERR_SCRIPT_EXECUTION_TIMEOUT');
        assert.ok(Date.now() - start < 2000, `${Date.now() - start} ms`);
    });
}

test('mlt: a tile that is cut off fails alone, with a message for the source, and the other tiles are built', async () => {
    const fetchTile = (async (url: string) => new Response(url.endsWith('/6161') ? mlt.slice(0, mlt.length >> 1) : url.endsWith('/6162') ? Uint8Array.from(Buffer.from(hostile['an empty stream with the technique morton'], 'hex')) : mlt.slice())) as unknown as typeof fetch;
    const b = new TileBuilder(fetchTile);
    b.setStyle(layers);
    b.setContours({}, {}, ['s']);
    const message = /\[map-jr-gl\] E1436 The source "s" has a tile that is not valid MapLibre Tiles \(.+\)\. The map skips this tile\./;
    await assert.rejects(b.loadIR({...req, id: 2, url: 'https://example.com/14/4823/6161'}), message);
    await assert.rejects(b.loadIR({...req, id: 3, url: 'https://example.com/14/4823/6162'}), message);
    const good = toGL(await b.loadIR(req)).tile;
    assert.deepEqual(Object.keys(good.layers).sort(), ['poi', 'roads', 'tall', 'tall\x001', 'water']);
});

test('mlt: a mutated tile that declares more values or a longer stream than it has fails at once (#4092)', () => {
    // Bytes of the fixture changed at [offset, value]: before the fix each took 0.3 to 0.8 s (a valid decode takes 20 ms).
    const mutations = [
        [[689966, 38], [123287, 84], [540470, 42]],
        [[197440, 28], [145151, 106]],
        [[127368, 3], [402090, 105], [381000, 12]],
        [[511261, 69], [175317, 169], [182232, 146], [111193, 4]],
    ];
    for (const edits of mutations) {
        const bytes = mlt.slice();
        for (const [at, v] of edits) bytes[at] = v;
        const t = performance.now();
        assert.throws(() => decodeMLT(bytes), /The tile declares more values than it has|The tile declares a stream longer than it has/, JSON.stringify(edits));
        assert.ok(performance.now() - t < 250, `${JSON.stringify(edits)} took ${Math.round(performance.now() - t)} ms`);
    }
});
