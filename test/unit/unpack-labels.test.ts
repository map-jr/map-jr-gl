// Labels that come back from a tile worker have their values as their own, with no shared object behind them, because
// engines read an object whose prototype was set afterwards much slower (#332). All of them have one shape (#3400).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packLabels, unpackLabels, type LabelSrc} from '../../src/tiles/tile.ts';
import {labelShape} from '../../src/labels/label-shape.ts';

test('unpackLabels returns objects of one shape that keep the shared values', () => {
    const base = {text: 'Main St', size0: 12, len: 0, color: [0, 0, 0, 1]};
    const a = Object.assign(Object.create(base), {x: 1, y: 2, angle: null, len: 5}) as LabelSrc;
    const b = Object.assign(Object.create(base), {x: 3, y: 4, angle: 0.5, len: 7}) as LabelSrc;
    const plain = {x: 9, y: 9, text: 'Alone'} as unknown as LabelSrc;
    const out = unpackLabels(structuredClone(packLabels({road: [a, b, plain]})))['road'];
    for (const l of out) assert.equal(Object.getPrototypeOf(l), Object.getPrototypeOf(out[0]));
    assert.ok(Object.hasOwn(out[0], 'text') && Object.hasOwn(out[0], 'size0'), 'the shared values are own values');
    const defined = (l: object) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined));
    assert.deepEqual(defined(out[0]), {text: 'Main St', size0: 12, len: 5, color: [0, 0, 0, 1], x: 1, y: 2, angle: null});
    assert.equal(out[1].text, 'Main St');
    assert.equal(out[1].len, 7);
    assert.equal(out[2].text, 'Alone');
});

test('unpackLabels gives every label each field of LabelSrc in one order, own values over shared ones (#4535)', () => {
    // (`labelShape` writes each field by name, so that rebuilding the labels of a dense tile takes under 2 ms. A field that
    // it left out, or an order that differed between labels, would give the labels several hidden classes again, #3400.)
    const base = {text: 'Main St', size0: 12, len: 0, haloWidth: 0};
    const a = Object.assign(Object.create(base), {x: 1, y: 2, angle: null, len: 5}) as LabelSrc;
    const b = Object.assign(Object.create(base), {haloWidth: 1.5, x: 3, y: 4, path: [0, 0, 1, 1]}) as LabelSrc;
    const plain = {y: 9, x: 9, text: 'Alone', reach: [1, 2, 0]} as unknown as LabelSrc;
    const out = unpackLabels(structuredClone(packLabels({road: [a, b, plain]})))['road'];
    const keys = Object.keys(labelShape({} as LabelSrc));
    for (const k of ['x', 'y', 'text', 'reach', 'path', 'line', 'icon', 'feat', 'justifyAuto']) assert.ok(keys.includes(k), `the field ${k} is there`);
    for (const l of out) assert.deepEqual(Object.keys(l), keys, 'each label has every field, in one order');
    assert.deepEqual([out[0].len, out[0].haloWidth, out[1].haloWidth, out[1].path, out[1].len], [5, 0, 1.5, [0, 0, 1, 1], 0]);
    assert.deepEqual([out[2].x, out[2].y, out[2].reach, out[2].size0], [9, 9, [1, 2, 0], undefined]);
});

test('packLabels sends the values that the labels of a layer have alike once (#4563)', async () => {
    // (Copying about 30 values of each feature of a dense tile between threads took up to 12 ms of the page thread in a
    // frame of a pan at Cairo with the CPU slowed four times. A layer whose values do not depend on the feature has only
    // its text and the number of its feature for each feature.)
    const {readFileSync} = await import('node:fs');
    const {compileLayer} = await import('../../src/style/style.ts');
    const {buildTile} = await import('../../src/tiles/tile.ts');
    const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
    const layers = [
        compileLayer({id: 'poi', type: 'symbol', source: 'v', 'source-layer': 'poi', layout: {'text-field': ['get', 'name'], 'icon-image': ['get', 'class']}, paint: {'text-halo-width': 1.5}})!,
        compileLayer({id: 'road', type: 'symbol', source: 'v', 'source-layer': 'transportation_name', layout: {'text-field': ['get', 'name'], 'symbol-placement': 'line'}})!,
    ];
    const labels = buildTile(bytes, 14, layers, 14.5).labels, packed = packLabels(labels);
    for (const id of ['poi', 'road']) assert.ok(packed[id]?.shared.length > 10, `the tile has features of the layer ${id}`);
    const most = (id: string) => Math.max(...packed[id].shared.map(s => Object.keys(s).length));
    assert.ok(most('road') <= 2, `a feature of the layer road sends ${most('road')} values`);
    assert.ok(most('poi') <= 3, `a feature of the layer poi sends ${most('poi')} values (its icon too)`);
    // (The labels that come back are the labels that were sent.)
    const back = unpackLabels(structuredClone(packed));
    for (const id in labels) assert.deepEqual(back[id], labels[id].map(labelShape));
});

test('packLabels and unpackLabels keep a value that only some features or labels have, and labels without a shared part', () => {
    const one = {text: 'A', size0: 12, color: [0, 0, 0, 1], lift: 2}, two = {text: 'B', size0: 12, color: [0, 0, 0, 1]};
    const a = Object.assign(Object.create(one), {x: 1, y: 2, len: 0, tz: 14}) as LabelSrc;
    const b = Object.assign(Object.create(two), {x: 3, y: 4, len: 0, tz: 14, line: [0, 0, 5, 5]}) as LabelSrc;
    const c = Object.assign(Object.create(two), {x: 5, y: 6, len: 0, tz: 14, size0: 16}) as LabelSrc;
    const plain = {x: 9, y: 9, len: 0, tz: 14, text: 'Alone'} as unknown as LabelSrc;
    const out = unpackLabels(structuredClone(packLabels({road: [a, b, c, plain]})))['road'];
    const defined = (l: object) => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== undefined));
    assert.deepEqual(out.map(defined), [
        {x: 1, y: 2, text: 'A', lift: 2, len: 0, tz: 14, size0: 12, color: [0, 0, 0, 1]},
        {x: 3, y: 4, text: 'B', len: 0, line: [0, 0, 5, 5], tz: 14, size0: 12, color: [0, 0, 0, 1]},
        {x: 5, y: 6, text: 'B', len: 0, tz: 14, size0: 16, color: [0, 0, 0, 1]},
        {x: 9, y: 9, text: 'Alone', len: 0, tz: 14},
    ]);
});
