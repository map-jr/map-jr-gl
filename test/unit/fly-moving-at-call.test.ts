// A flight with no duration counts as running from the call, not only for the 1 ms of its placeholder duration (#4216).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Map as PageMap} from '../../src/page/map.ts';

test('animating() is true for a flight with no duration when the clock has moved on', () => {
    const now = performance.now;
    let t = 1000;
    performance.now = () => t;
    try {
        const at = (fly: number[]) => {
            const m = Object.create(PageMap.prototype) as {eased?: unknown; animating(): boolean};
            m.eased = {c: {type: 'ease', duration: 1, fly}, at: t};
            t += 2; // the post() between the call and the read took 2 ms
            return m.animating();
        };
        assert.equal(at([1.42, 1.2, 0, -99, 1e12, 1, 0]), true, 'no duration');
        assert.equal(at([1.42, 1.2, 0, -99, 1e12, 0, 0]), false, 'duration of 1 ms given');
    } finally { performance.now = now; }
});
