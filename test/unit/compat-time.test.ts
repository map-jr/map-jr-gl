// now, setNow, restoreNow and isTimeFrozen of MapLibre GL JS 6.x, which plugins import (#3138).
import {test} from 'node:test';
import assert from 'node:assert/strict';

const g = globalThis as any;
g.__DEV__ = false; g.__VERSION__ = 'test';
const {now, setNow, restoreNow, isTimeFrozen} = await import('../../src/maplibre-compat.ts') as any;

test('now follows the clock until setNow freezes it', () => {
    assert.equal(isTimeFrozen(), false);
    assert.ok(Math.abs(now() - performance.now()) < 50);
    setNow(16.67);
    assert.equal(isTimeFrozen(), true);
    assert.equal(now(), 16.67);
    setNow(0);
    assert.equal(now(), 0);
    restoreNow();
    assert.equal(isTimeFrozen(), false);
    assert.ok(now() > 0);
});
