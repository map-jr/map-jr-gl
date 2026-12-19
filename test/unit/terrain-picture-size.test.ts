// Unit test for #4892: between whole zooms, a ground tile of the level below covers 2^f times as much of the screen, and
// a picture of a fixed 1024 pixels then had 1.07 pixels for each CSS pixel at x.9, so that the edges of fills and lines
// showed as steps on a phone. The picture grows with the fraction of the zoom on a screen of pixel ratio 2 or more.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keptToFree, pictureSize} from '../../src/engine/terrain.ts';

/** Pixels of the picture for each CSS pixel of the map, for a ground tile of the level below the zoom. */
const density = (size: number, base: number, zoom: number) => size / (base / 2) / 2 ** (zoom - Math.floor(zoom));

test('at a whole zoom the picture keeps the size of MapLibre GL JS', () => {
    for (const dpr of [1, 2, 3]) {
        assert.equal(pictureSize(1024, 15, dpr), 1024);
        assert.equal(pictureSize(2048, 15, dpr), 2048);
    }
});

test('on a screen of pixel ratio 3, the picture keeps at least 1.6 pixels for each CSS pixel at any zoom', () => {
    for (let f = 0; f < 1; f += 0.05) {
        const size = pictureSize(1024, 15 + f, 3);
        assert.ok(density(size, 1024, 15 + f) >= 1.6, `zoom ${15 + f}: ${size} pixels`);
        assert.ok(size <= 2048);
    }
    assert.equal(pictureSize(1024, 15.9, 3), 1722);
    assert.equal(pictureSize(1024, 15.5, 2), 1448);
});

test('the sizes are steps of a quarter of a level, so that textures of the pool are taken again', () => {
    const sizes = new Set<number>();
    for (let f = 0; f < 1; f += 0.01) sizes.add(pictureSize(1024, 12 + f, 3));
    assert.deepEqual([...sizes].sort((a, b) => a - b), [1024, 1218, 1448, 1722]);
});

test('on a screen of pixel ratio 1 the picture does not grow, and a picture of 2048 pixels stays at 2048', () => {
    for (let f = 0; f < 1; f += 0.05) {
        assert.equal(pictureSize(1024, 9 + f, 1), 1024);
        assert.equal(pictureSize(2048, 9 + f, 3), 2048);
    }
});

// A fast phone that zooms in and out makes the pictures of many tiles in turn; kept out of view at the larger sizes,
// they took twice the memory of main and ended the tab of Safari on an iPhone 16 Pro (#4892).
test('the pictures kept out of view have at most the pixels of 16 pictures of 1024, the ones used last first', () => {
    const drapes = new Map<string, {size: number; used: number}>();
    drapes.set('in view', {size: 2048, used: 100});
    for (let i = 0; i < 12; i++) drapes.set('kept' + i, {size: 1722, used: 99 - i});
    const free = keptToFree(drapes, 100, 90);
    assert.ok(!free.includes('in view'));
    // 1722² is 2.83 pictures of 1024: five fit in 16, and the seven used longest ago go.
    assert.deepEqual(free, ['kept5', 'kept6', 'kept7', 'kept8', 'kept9', 'kept10', 'kept11']);
});

test('a picture out of view for longer than the age is freed, also within the pixels', () => {
    const drapes = new Map([['a', {size: 1024, used: 9}], ['b', {size: 1024, used: 50}]]);
    assert.deepEqual(keptToFree(drapes, 100, 90), ['a']);
});
