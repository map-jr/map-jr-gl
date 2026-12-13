// A subscriber of a store that throws does not stop the other subscribers or `set` (#4073).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../../src/page/store.ts';

test('a subscriber that throws does not stop the others', () => {
    const store = createStore({n: 0}), seen: number[] = [], thrown: unknown[] = [], queue = globalThis.queueMicrotask;
    // (The error is thrown again in a microtask; the test catches it there.)
    globalThis.queueMicrotask = fn => { try { fn(); } catch (e) { thrown.push(e); } };
    try {
        store.subscribe(() => { throw new Error('broken subscriber'); });
        store.subscribe(v => { seen.push(v.n); });
        assert.doesNotThrow(() => store.set({n: 1}));
        assert.deepEqual(seen, [1]);
        assert.equal((thrown[0] as Error)?.message, 'broken subscriber', 'the error is reported');
    } finally { globalThis.queueMicrotask = queue; }
});
