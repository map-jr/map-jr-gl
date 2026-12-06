// `hypot` of src/tiles/tile.ts replaces `Math.hypot` in the tessellation, which allocates for each call in V8 (#3384).
// It must give the same number to the last bit: `Math.sqrt(x * x + y * y)` differs for some lengths, and that turned the
// angle of a vertex of a round join from pi to -pi (the hash of test/unit/cells.test.ts caught it).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hypot} from '../../src/tiles/tile.ts';

test('hypot: the same number as Math.hypot to the last bit', () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const values: [number, number][] = [[0, 0], [-0, 0], [0, -3], [3, 4], [-3, -4], [1e-300, 1e-300], [1e300, 1e300], [8192, 1]];
    // (Halves of a tile unit, as the tessellation has them, and unit vectors and their sums, as at a join.)
    for (let i = 0; i < 20000; i++) values.push([Math.round((random() - 0.5) * 40000) / 2, Math.round((random() - 0.5) * 40000) / 2]);
    for (let i = 0; i < 20000; i++) { const a = random() * 2 * Math.PI, b = random() * 2 * Math.PI; values.push([Math.cos(a) + Math.cos(b), Math.sin(a) + Math.sin(b)]); }
    for (let i = 0; i < 20000; i++) values.push([(random() - 0.5) * 10 ** (random() * 20 - 10), (random() - 0.5) * 10 ** (random() * 20 - 10)]);
    for (const [x, y] of values) if (!Object.is(hypot(x, y), Math.hypot(x, y))) assert.fail(`hypot(${x}, ${y}) is ${hypot(x, y)}, Math.hypot gives ${Math.hypot(x, y)}`);
});
