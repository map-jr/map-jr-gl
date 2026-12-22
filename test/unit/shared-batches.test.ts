// Layers of a tile that draw the same triangles share one batch: the tile worker builds it once, and the GPU has its buffers once.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {GLRenderer} from '../../src/engine/gl.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const road = (id: string, width: unknown, layout = {}, paint = {}) => ({id, type: 'line', source: 's', 'source-layer': 'transportation', layout, paint: {'line-width': width, ...paint}});
const building = (id: string, paint: object) => ({id, type: 'fill', source: 's', 'source-layer': 'building', paint});
const build = (layers: any[]) => toGL(buildTile(bytes, 14, layers.map(l => compileLayer(l)!), false));

test('shared batches: a casing and its road share a batch, and a layer whose vertices differ has its own', () => {
    const list = [road('casing', 8), road('road', 5, {}, {'line-color': '#fff'}), road('round', 5, {'line-join': 'round'}), road('wide', ['match', ['get', 'class'], 'motorway', 9, 2]), road('some', 5, {}),
        building('building', {'fill-color': '#ccc'}), building('top', {'fill-color': '#eee', 'fill-outline-color': '#999'}), building('rough', {'fill-antialias': false})];
    (list[4] as any).filter = ['==', ['get', 'class'], 'motorway'];
    const {tile: {layers}, transfer} = build(list);
    assert.equal(layers.road, layers.casing);
    assert.equal(layers.top, layers.building);
    for (const id of ['round', 'wide', 'some']) assert.notEqual(layers[id], layers.casing, id);
    assert.notEqual(layers.rough, layers.building);
    // (Each buffer moves to the other thread once, and a layer has the batch that it has in a tile of its own.)
    assert.equal(new Set(transfer).size, transfer.length);
    for (const l of list) assert.deepEqual(layers[l.id], build([l]).tile.layers[l.id], l.id);
    // (What a worker sends keeps the batches shared.)
    const sent = structuredClone(layers, {transfer});
    assert.equal(sent.road, sent.casing);
});

test('shared batches: the GPU gets a shared batch once, and it is freed when no layer has it', () => {
    let sent = 0;
    const freed: unknown[] = [];
    // A WebGL context that accepts every call: a constant is 1, and a call gives an object.
    const calls: Record<string, unknown> = {bufferData: () => { sent++; }, deleteBuffer: (b: unknown) => { freed.push(b); }};
    const gl = new Proxy({}, {get: (_, k) => typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? 1 : calls[k as string] ?? (() => ({}))});
    const r = Object.assign(Object.create(GLRenderer.prototype), {gl, uids: 0}) as any;
    const alone = build([road('casing', 8)]).tile, both = build([road('casing', 8), road('road', 5)]).tile;
    r.createTile(alone);
    const one = sent;
    sent = 0;
    const t = r.createTile(both);
    assert.equal(sent, one);
    assert.equal(t.batches.road, t.batches.casing);
    // (A change of feature state gives one of the layers a new batch: the other still draws the old one.)
    const old = t.batches.casing;
    r.replaceBatches(t, ['road'], build([road('road', 5)]).tile);
    assert.equal(t.batches.casing, old);
    assert.notEqual(t.batches.road, old);
    assert.equal(freed.length, 0);
    r.replaceBatches(t, ['casing'], build([road('casing', 5)]).tile);
    assert.deepEqual(new Set(freed), new Set(old.bufs));
    freed.length = 0;
    const last = r.createTile(both);
    r.destroyTile(last);
    assert.equal(freed.length, last.batches.casing.bufs.length);
});
