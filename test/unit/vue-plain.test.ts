// Unit test for plain() of the Vue adapter (#3594): a key named `__proto__` of a reactive value is kept.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reactive} from 'vue';
import {plain} from '../../src/plain.ts';

test('plain: a key named __proto__ is copied as an own key', () => {
    const style = reactive(JSON.parse('{"version": 8, "sources": {"__proto__": {"type": "geojson"}}, "layers": [{"id": "a", "__proto__": {"x": 1}}]}'));
    const copy: any = plain(style);
    assert.ok(Object.hasOwn(copy.sources, '__proto__'));
    assert.deepEqual(Object.getOwnPropertyDescriptor(copy.sources, '__proto__')!.value, {type: 'geojson'});
    assert.equal(Object.getPrototypeOf(copy.sources), Object.prototype);
    assert.deepEqual(Object.getOwnPropertyDescriptor(copy.layers[0], '__proto__')!.value, {x: 1});
    assert.equal(copy.version, 8);
});
