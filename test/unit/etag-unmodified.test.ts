// A reload of an expired vector tile whose response has the same `ETag` builds nothing, as in MapLibre GL JS (`etagUnmodified`, #2238).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Engine} from '../../src/engine/engine.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const layers: any[] = [{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#00f'}}];
const req: TileRequest = {id: 1, source: 's', url: 'https://example.com/t.pbf', z: 14, overscaled: false};

test('etag: the tile worker builds nothing for a response with the ETag that the request names', async () => {
    let tag = '"a"';
    const b = new TileBuilder((async () => new Response(bytes, {headers: {etag: tag, 'cache-control': 'max-age=1'}})) as unknown as typeof fetch);
    b.setStyle(layers);
    const first = await b.loadIR(req);
    assert.ok(Object.keys(first.layers).length > 0 && first.etag === '"a"' && !first.unchanged);
    const again = await b.loadIR({...req, id: 2, etag: '"a"'});
    assert.deepEqual({layers: again.layers, unchanged: again.unchanged, etag: again.etag}, {layers: {}, unchanged: true, etag: '"a"'});
    assert.ok(again.expires! > Date.now());
    tag = '"b"';
    const changed = await b.loadIR({...req, id: 3, etag: '"a"'});
    assert.ok(Object.keys(changed.layers).length > 0 && !changed.unchanged && changed.etag === '"b"');
});

test('etag: the engine keeps the built tile of an unchanged reload, and builds again for a changed one', async () => {
    let created = 0, destroyed = 0;
    const renderer = {createTile: () => (created++, {labels: {}, batches: {}, real: true}), destroyTile: () => { destroyed++; }};
    const asked: (string | undefined)[] = [];
    let answer: any = {layers: {}, labels: {}, etag: '"a"'};
    const backend = {load: async (r: TileRequest) => (asked.push(r.etag), answer), cancel() {}};
    const e = Object.assign(Object.create(Engine.prototype), {
        renderer, backends: [backend], tiles: new Map(), uploads: [], most: new WeakMap(), nextBackend: 0, nextReq: 0, tilesVersion: 0, freshTiles: new Map(),
        frameNo: 1, frameTime: 0, zoomMovedAt: -1e9, sourceSigs: new Map(), stateLog: new Map(), zoomBuilt: new Set(), highBuilt: new Set(), tap: false, tellLoads: true,
        style: {sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: 14}}},
        outdated: () => false, repaint() {}, invalidate() {}, emit() {}, ground() {}, sized: (_: unknown, g: unknown) => g,
    });
    const tick = () => new Promise(r => setTimeout(r, 0)), key = 's|10/1/0', id = {z: 10, x: 1, y: 0, w: 0, key};
    e.request('s', id, key);
    for (let i = 0; i < 4; i++) { await tick(); e.flushUploads(); }
    const t = e.tiles.get(key), first = t.gl;
    assert.ok(first && t.etag === '"a"', 'the first load is built');
    answer = {layers: {}, labels: {}, etag: '"a"', unchanged: true};
    e.rebuild('s', id, key, t, true);
    await tick();
    assert.equal(asked[1], '"a"');
    assert.equal(t.gl, first, 'the same ETag keeps the built tile');
    assert.deepEqual([created, destroyed], [1, 0]);
    answer = {layers: {}, labels: {}, etag: '"b"'};
    e.rebuild('s', id, key, t, true);
    await tick();
    assert.equal(asked[2], '"a"');
    assert.notEqual(t.gl, first);
    assert.equal(t.etag, '"b"');
    assert.deepEqual([created, destroyed], [2, 1]);
});

test('etag: a rebuild that fetches the tile again keeps the ETag of its response (#3898)', async () => {
    const asked: (string | undefined)[] = [];
    let answer: any = {layers: {}, labels: {}, etag: '"a"'};
    const backend = {load: async (r: TileRequest) => (asked.push(r.etag), answer), cancel() {}};
    const e = Object.assign(Object.create(Engine.prototype), {
        renderer: {createTile: () => ({labels: {}, batches: {}, real: true}), destroyTile() {}}, backends: [backend], tiles: new Map(), uploads: [], most: new WeakMap(), nextBackend: 0, nextReq: 0, tilesVersion: 0, freshTiles: new Map(),
        frameNo: 1, frameTime: 0, zoomMovedAt: -1e9, sourceSigs: new Map(), stateLog: new Map(), zoomBuilt: new Set(), highBuilt: new Set(), tap: false, tellLoads: true,
        style: {sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: 14}}},
        outdated: () => false, repaint() {}, invalidate() {}, emit() {}, ground() {}, sized: (_: unknown, g: unknown) => g,
    });
    const tick = () => new Promise(r => setTimeout(r, 0)), key = 's|10/1/0', id = {z: 10, x: 1, y: 0, w: 0, key};
    e.request('s', id, key);
    for (let i = 0; i < 4; i++) { await tick(); e.flushUploads(); }
    const t = e.tiles.get(key);
    assert.equal(t.etag, '"a"');
    answer = {layers: {}, labels: {}, etag: '"b"'};
    e.rebuild('s', id, key, t, false);
    await tick();
    assert.equal(t.etag, '"b"', 'the refetch updates the kept ETag');
    answer = {layers: {}, labels: {}};
    e.rebuild('s', id, key, t, false);
    await tick();
    assert.equal(t.etag, '"b"', 'a rebuild from cached bytes has no ETag and keeps the earlier one');
    e.rebuild('s', id, key, t, true);
    await tick();
    assert.equal(asked.at(-1), '"b"', 'the reload sends the ETag of the last response');
});

test('etag: a tile that was built for another zoom than the map has now is built again, not kept', async () => {
    const asked: (string | undefined)[] = [];
    const backend = {load: async (r: TileRequest) => (asked.push(r.etag), {layers: {}, labels: {}, etag: '"a"', unchanged: asked.length > 1 && !!r.etag || undefined}), cancel() {}};
    const e = Object.assign(Object.create(Engine.prototype), {
        renderer: {createTile: () => ({labels: {}, batches: {}, real: true}), destroyTile() {}}, backends: [backend], tiles: new Map(), uploads: [], most: new WeakMap(), nextBackend: 0, nextReq: 0, tilesVersion: 0, freshTiles: new Map(),
        frameNo: 1, frameTime: 0, zoomMovedAt: -1e9, sourceSigs: new Map(), stateLog: new Map(), zoomBuilt: new Set(), highBuilt: new Set(), tap: false, tellLoads: true, tr: {zoom: 15.2, proj: {}},
        style: {sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: 14}}},
        outdated: () => false, repaint() {}, invalidate() {}, emit() {}, ground() {}, sized: (_: unknown, g: unknown) => g,
    });
    const tick = () => new Promise(r => setTimeout(r, 0)), key = 's|14/1/0', id = {z: 14, x: 1, y: 0, w: 0, key};
    e.request('s', id, key);
    for (let i = 0; i < 4; i++) { await tick(); e.flushUploads(); }
    const t = e.tiles.get(key);
    assert.equal(t.band, 15);
    e.rebuild('s', id, key, t, true);
    await tick();
    assert.equal(asked[1], '"a"', 'the zoom did not change: the ETag is sent');
    e.tr.zoom = 16.5;
    e.rebuild('s', id, key, t, true);
    await tick();
    assert.equal(asked[2], undefined, 'the tile was built for zoom 15 and the map is at 16: no ETag, so the tile is built again');
});
