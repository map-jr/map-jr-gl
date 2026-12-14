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
