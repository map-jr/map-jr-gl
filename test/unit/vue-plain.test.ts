// Unit tests for plain() of the Vue adapter: a key named `__proto__` of a reactive value (#3594) and the mark of a reported view (#5091) are kept.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reactive, ref} from 'vue';
import {MARK, plain} from '../../src/plain.ts';

test('plain: a key named __proto__ is copied as an own key', () => {
    const style = reactive(JSON.parse('{"version": 8, "sources": {"__proto__": {"type": "geojson"}}, "layers": [{"id": "a", "__proto__": {"x": 1}}]}'));
    const copy: any = plain(style);
    assert.ok(Object.hasOwn(copy.sources, '__proto__'));
    assert.deepEqual(Object.getOwnPropertyDescriptor(copy.sources, '__proto__')!.value, {type: 'geojson'});
    assert.equal(Object.getPrototypeOf(copy.sources), Object.prototype);
    assert.deepEqual(Object.getOwnPropertyDescriptor(copy.layers[0], '__proto__')!.value, {x: 1});
    assert.equal(copy.version, 8);
});

test('plain: the center of a view in a ref keeps the mark of the report, and the mark is not a visible key', () => {
    const mark = Object.freeze({n: 1}), center = Object.defineProperty([1, 2], MARK, {value: mark});
    const view = ref<any>({center, zoom: 3});
    view.value.zoom = 4;
    const copy: any = plain(view.value);
    assert.equal(copy.center[MARK], mark);
    assert.notEqual(copy.center, center);
    assert.deepEqual(copy, {center: [1, 2], zoom: 4});
    assert.equal((plain({center: [1, 2]}).center as any)[MARK], undefined);
});
