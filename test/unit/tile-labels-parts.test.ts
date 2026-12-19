// The labels of a dense tile go from the tile worker to the engine in parts of at most 200 labels, one message each, and
// come out as one message would give them. The engine reads a message in one piece, and the labels of a dense tile in
// one message held it for 20 to 46 ms with the CPU slowed four times (#4625).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inParts, joinLabels, PortBackend, serveTiles} from '../../src/tiles/tiles.ts';
import {packLabels, unpackLabels, type LabelSrc} from '../../src/tiles/tile.ts';

const label = (base: object, i: number) => Object.assign(Object.create(base), {x: i, y: i * 2, text: `n${i}`, feat: i}) as LabelSrc;

test('inParts cuts the labels in parts of at most 200, and joinLabels gives back the labels of one message', () => {
    const base = {size0: 12, color: [0, 0, 0, 1]};
    const labels: Record<string, LabelSrc[]> = {a: Array.from({length: 450}, (_, i) => label(base, i)), none: [], b: Array.from({length: 130}, (_, i) => label({...base, size0: 14}, i))};
    const parts = inParts(labels);
    assert.deepEqual(parts.map(p => Object.values(p).reduce((n, l) => n + l.length, 0)), [200, 200, 180]);
    let joined: Record<string, LabelSrc[]> | undefined;
    for (const p of parts) joined = joinLabels(joined, unpackLabels(structuredClone(packLabels(p))));
    assert.deepEqual(joined, unpackLabels(structuredClone(packLabels(labels))));
    assert.deepEqual(inParts({}), [{}], 'a tile without labels has one empty part');
});

test('a tile with 700 labels comes from the tile worker in four messages, with every label in its order', async () => {
    const features = Array.from({length: 700}, (_, i) => ({type: 'Feature', id: i, properties: {name: `p${i}`}, geometry: {type: 'Point', coordinates: [-170 + i * 0.48, (i % 7) * 10 - 30]}}));
    const sent: any[] = [];
    const worker: any = {onmessage: null, postMessage: (m: any) => { sent.push(m); const c = structuredClone(m); queueMicrotask(() => page.onmessage({data: c})); }};
    const page: any = {onmessage: null, postMessage: (m: any) => { const c = structuredClone(m); queueMicrotask(() => worker.onmessage({data: c})); }};
    serveTiles(worker);
    const backend = new PortBackend(page);
    backend.setStyle([{id: 'names', type: 'symbol', source: 's', layout: {'text-field': ['get', 'name'], 'text-allow-overlap': true}} as any]);
    await backend.setGeoJSON('s', {type: 'FeatureCollection', features}, {}, 18);
    const tile = await backend.load({id: 7, source: 's', url: 'geojson://s/0/0/0', z: 0, overscaled: false});
    const messages = sent.filter(m => m.id === 7);
    assert.deepEqual(messages.map(m => m.part ? 'part' : m.tile ? 'tile' : 'other'), ['part', 'part', 'part', 'tile']);
    for (const m of messages) assert.ok(Object.values(m.part ?? m.tile.labels).every((l: any) => l.own.length <= 200));
    assert.deepEqual(tile.labels!.names.map(l => l.text), features.map(f => f.properties.name));
    // (A part of a tile that the engine no longer waits for is dropped.)
    page.onmessage({data: {id: 8, part: packLabels({names: [label({}, 1)]})}});
    assert.equal((backend as any).parts.size, 0);
});

test('a tile comes out with the same labels in the same order and shape for 0, 1, 199, 200, 201, 401 and 1000 labels, on two maps at once', async () => {
    const run = async (n: number, id: number) => {
        const features = Array.from({length: n}, (_, i) => ({type: 'Feature', id: i, properties: {name: `p${i}`, rank: i % 3 ? 1 : 2}, geometry: {type: 'Point', coordinates: [-170 + i * 0.3, (i % 7) * 10 - 30]}}));
        const sent: any[] = [];
        const worker: any = {onmessage: null, postMessage: (m: any) => { sent.push(m); const c = structuredClone(m); queueMicrotask(() => page.onmessage({data: c})); }};
        const page: any = {onmessage: null, postMessage: (m: any) => { const c = structuredClone(m); queueMicrotask(() => worker.onmessage({data: c})); }};
        serveTiles(worker);
        const backend = new PortBackend(page);
        backend.setStyle([{id: 'names', type: 'symbol', source: 's', layout: {'text-field': ['get', 'name'], 'text-allow-overlap': true}} as any]);
        await backend.setGeoJSON('s', {type: 'FeatureCollection', features}, {}, 18);
        const tile = await backend.load({id, source: 's', url: 'geojson://s/0/0/0', z: 0, overscaled: false});
        return {tile, features, parts: sent.filter(m => m.id === id && m.part).length, backend};
    };
    // (Both maps use the same request number, as two maps do.)
    const all = await Promise.all([0, 1, 199, 200, 201, 401, 1000].flatMap(n => [run(n, 5), run(n, 5)]));
    for (const {tile, features, parts, backend} of all) {
        const labels = tile.labels?.names ?? [];
        assert.deepEqual(labels.map(l => l.text), features.map(f => f.properties.name));
        assert.equal(parts, Math.max(0, Math.ceil(features.length / 200) - 1), `${features.length} labels`);
        for (const l of labels) assert.deepEqual(Object.keys(l), Object.keys(labels[0]), 'one shape for every label');
        assert.equal((backend as any).parts.size, 0);
    }
});

test('the tile worker sends the next part only after the engine answers the one before', async () => {
    const features = Array.from({length: 700}, (_, i) => ({type: 'Feature', id: i, properties: {name: `p${i}`}, geometry: {type: 'Point', coordinates: [-170 + i * 0.48, (i % 7) * 10 - 30]}}));
    const sent: any[] = [], held: any[] = [];
    let hold = true;
    const worker: any = {onmessage: null, postMessage: (m: any) => { sent.push(m); const c = structuredClone(m); queueMicrotask(() => page.onmessage({data: c})); }};
    const page: any = {onmessage: null, postMessage: (m: any) => { const c = structuredClone(m); if (hold && m.type === 'ack') held.push(c); else queueMicrotask(() => worker.onmessage({data: c})); }};
    serveTiles(worker);
    const backend = new PortBackend(page);
    backend.setStyle([{id: 'names', type: 'symbol', source: 's', layout: {'text-field': ['get', 'name'], 'text-allow-overlap': true}} as any]);
    await backend.setGeoJSON('s', {type: 'FeatureCollection', features}, {}, 18);
    const loaded = backend.load({id: 9, source: 's', url: 'geojson://s/0/0/0', z: 0, overscaled: false});
    await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(sent.filter(m => m.id === 9).map(m => m.part ? 'part' : 'tile'), ['part'], 'one part, and then the worker waits');
    assert.equal(held.length, 1);
    hold = false;
    worker.onmessage({data: held.shift()});
    assert.equal((await loaded).labels!.names.length, 700);
    assert.deepEqual(sent.filter(m => m.id === 9).map(m => m.part ? 'part' : 'tile'), ['part', 'part', 'part', 'tile']);
});
