// A legacy filter with `all`, `any` or `none` tests its parts with no allocation for each feature (#3410). It used to
// make a closure (`s => s(c)`) for each call, so building a tile allocated for each feature that such a filter tests.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Session} from 'node:inspector/promises';
import {compileFilter} from '../../src/style/expr.ts';

const run = (filter: any, properties: Record<string, unknown>) => compileFilter(filter)!({zoom: 0, f: {type: 2, properties}} as any);

test('legacy all, any and none give the same result as before, also nested and empty', () => {
    const a = ['==', 'a', 1], b = ['!=', 'b', 2], p = {a: 1, b: 2}, q = {a: 1, b: 3}, r = {a: 0, b: 2};
    for (const [filter, want] of [
        [['all', a, b], [false, true, false]],
        [['any', a, b], [true, true, false]],
        [['none', a, b], [false, false, true]],
        [['all', ['any', a, b], ['none', ['all', a, b]]], [true, false, false]],
        [['any', ['all', a, b], ['none', a, b]], [false, true, true]],
        [['none', ['any', a, ['all', b]], ['in', 'a', 5]], [false, false, true]],
        [['all'], [true, true, true]],
        [['any'], [false, false, false]],
        [['none'], [true, true, true]],
    ] as [any, boolean[]][]) {
        assert.deepEqual([p, q, r].map(x => run(filter, x)), want, JSON.stringify(filter));
    }
});

test('legacy all, any and none allocate nothing for each feature', async () => {
    const parts = [['==', 'a', 1], ['!=', 'b', 2], ['in', 'a', 1, 2]];
    const fns = [['all', ...parts], ['any', ...parts], ['none', ...parts], ['all', ['any', ...parts], ['none', ...parts]]].map(f => compileFilter(f)!);
    const ctx = {zoom: 0, f: {type: 2, properties: {a: 1, b: 3}}} as any;
    const loop = (n: number) => { let k = 0; for (let i = 0; i < n; i++) for (const f of fns) if (f(ctx)) k++; return k; };
    loop(200000);
    const session = new Session();
    session.connect();
    await session.post('HeapProfiler.startSampling', {samplingInterval: 64, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
    loop(500000);
    const {profile} = await session.post('HeapProfiler.stopSampling');
    session.disconnect();
    let bytes = 0;
    const walk = (node: typeof profile.head) => { bytes += node.selfSize; for (const c of node.children) walk(c); };
    walk(profile.head);
    // Before the fix, the 2 million calls allocated tens of MB.
    assert.ok(bytes < 1e6, `${(bytes / 1e6).toFixed(1)} MB allocated`);
});
