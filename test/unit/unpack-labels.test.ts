// Labels that come back from a tile worker have their values as their own, with no shared object behind them, because
// engines read an object whose prototype was set afterwards much slower (#332). All of them have one shape (#3400).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {packLabels, unpackLabels, type LabelSrc} from '../../src/tiles/tile.ts';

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
