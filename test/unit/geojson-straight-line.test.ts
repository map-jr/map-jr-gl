// The reduction of a GeoJSON line takes about n log n time when its distances tie, as on a straight line (#3662).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareSource} from '../../src/tiles/geojson.ts';

const shapes: Record<string, (n: number) => number[][]> = {
    'a straight line': n => Array.from({length: n}, (_, i) => [i * 300 / n - 150, 10]),
    'a run of one point': n => Array.from({length: n}, () => [1, 1]),
    'a zigzag of equal heights': n => Array.from({length: n}, (_, i) => [i * 300 / n - 150, i % 2 ? 1 : 0]),
};
// The shortest of three runs, in milliseconds.
const time = (coordinates: number[][]) => {
    let best = Infinity;
    for (let k = 0; k < 3; k++) {
        const t = performance.now();
        prepareSource({type: 'LineString', coordinates});
        best = Math.min(best, performance.now() - t);
    }
    return best;
};

for (const [name, shape] of Object.entries(shapes)) test(`GeoJSON reduction: ${name} of 50,000 points takes less than 40 times a line of 5,000`, () => {
    // Ten times the points takes about 13 times as long in n log n time and 100 times as long in quadratic time.
    // The ratio, and not a time, is compared, because a loaded machine is slower by a factor that both runs share.
    const small = shape(5000), large = shape(50000);
    time(small);
    const ratio = time(large) / Math.max(time(small), 0.5);
    assert.ok(ratio < 40, `50,000 points take ${ratio.toFixed(1)} times as long as 5,000`);
});
