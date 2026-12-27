// The identity of a control of the description does not depend on the order of the properties of its options (#1236).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scale, styles} from '../../src/control-specs.ts';

test('the key of a control is the same for its options in any order, nested too', () => {
    assert.equal(scale({unit: 'imperial', maxWidth: 80}).key, scale({maxWidth: 80, unit: 'imperial'}).key);
    assert.equal(styles({entries: [{label: 'A', style: 'https://example.com/a.json', terrain: null}], position: 'top-left'}).key,
        styles({position: 'top-left', entries: [{terrain: null, style: 'https://example.com/a.json', label: 'A'}]}).key);
    assert.notEqual(scale({unit: 'imperial'}).key, scale({unit: 'metric'}).key);
    // (The order of an array is kept: a list in another order is another control.)
    assert.notEqual(styles({entries: [{label: 'A', style: 'a'}, {label: 'B', style: 'b'}]}).key, styles({entries: [{label: 'B', style: 'b'}, {label: 'A', style: 'a'}]}).key);
});

test('the key of a control does not depend on which objects its options share, and a cycle has a key (#5620)', () => {
    const style = (color: string) => ({version: 8 as const, sources: {}, layers: [{id: 'bg', type: 'background' as const, paint: {'background-color': color}}]});
    const red = style('#f00'), blue = style('#00f');
    const key = (...list: ReturnType<typeof style>[]) => styles({entries: list.map((s, i) => ({label: String(i), style: s}))}).key;
    // Three entries, of which the last is the first style again or the second one: two different descriptions.
    assert.notEqual(key(red, blue, red), key(red, blue, blue));
    // The same description with shared objects and with copies of them.
    assert.equal(key(red, blue, red), key(style('#f00'), style('#00f'), style('#f00')));
    const loop = style('#f00') as ReturnType<typeof style> & {metadata?: Record<string, unknown>};
    loop.metadata = {};
    loop.metadata.self = loop.metadata;
    assert.equal(typeof key(loop), 'string');
});
