// A vector source is sparse unless the style or its TileJSON sets `sparse: false` in the main entry; the compat entry passes
// false, the default of the style specification and of MapLibre GL JS (#4316). An undefined key is not set.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveStyle} from '../../src/style/resolve.ts';

const tilejson = (extra: object) => (async () => new Response(JSON.stringify({tiles: ['https://example.com/{z}/{x}/{y}.pbf'], ...extra}))) as unknown as typeof fetch;
const sparse = async (raw: object, entry?: boolean, json: object = {}) => (await resolveStyle({version: 8, sources: {v: {type: 'vector', ...raw}}, layers: []},
    tilejson(json), undefined, undefined, undefined, undefined, entry, new WeakMap())).sources.v.sparse;
const tiles = {tiles: ['https://example.com/{z}/{x}/{y}.pbf']}, url = {url: 'https://example.com/tiles.json'};

test('sparse: the main entry makes a vector source sparse unless the style or its TileJSON says false (#4316)', async () => {
    assert.equal(await sparse(tiles), true, 'no sparse: the default of the main entry');
    assert.equal(await sparse({...tiles, sparse: undefined}), true, 'undefined is not set');
    assert.equal(await sparse({...tiles, sparse: false}), undefined, 'sparse: false in the style');
    assert.equal(await sparse(url, true, {sparse: false}), undefined, 'sparse: false in the TileJSON');
    assert.equal(await sparse({...url, sparse: undefined}, true, {sparse: false}), undefined, 'an undefined sparse of the source keeps the false of the TileJSON');
    assert.equal(await sparse({...url, sparse: true}, true, {sparse: false}), true, 'the style wins over the TileJSON');
    assert.equal(await sparse(url), true, 'a TileJSON without sparse');
});

test('sparse: the compat entry keeps the default false of the style specification (#4316)', async () => {
    assert.equal(await sparse(tiles, false), undefined);
    assert.equal(await sparse({...tiles, sparse: true}, false), true);
    assert.equal(await sparse(url, false, {sparse: true}), true, 'sparse: true in the TileJSON');
});
