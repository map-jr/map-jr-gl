// `plugin()` of the compat entry (#267): the item names its plugin by `key`, or by the object or the function, and its
// JSON names the plugin without the object, because the React adapter compares descriptions as JSON and a plugin object
// such as deck.gl `MapLibreOverlay` refers to itself.
import {test} from 'node:test';
import assert from 'node:assert/strict';

const g = globalThis as any;
g.__DEV__ = false; g.__VERSION__ = 'test';
const {plugin} = await import('../../src/maplibre-compat.ts') as any;

test('plugin() items: identity by key or by object, JSON without the plugin object', () => {
    const control = (): any => { const c: any = {onAdd: () => ({}), onRemove() {}}; c.self = c; return c; };
    const a = control(), b = control(), fn = () => () => {};
    assert.equal(plugin(a).key, a);
    assert.equal(plugin(fn, {key: 'draw'}).key, 'draw');
    const text = (...items: unknown[]) => JSON.stringify({plugins: items});
    assert.equal(text(plugin(a)), text(plugin(a)));
    assert.notEqual(text(plugin(a)), text(plugin(b)));
    assert.equal(text(plugin(fn, {key: 'draw'})), text(plugin(() => {}, {key: 'draw'})));
    assert.throws(() => plugin({} as never), /^Error: \[map-jr-gl\] E10267 plugin\(\)/);
});
