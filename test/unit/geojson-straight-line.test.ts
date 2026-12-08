// The reduction of a GeoJSON line takes about n log n time when its distances tie, as on a straight line (#3662).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareSource} from '../../src/tiles/geojson.ts';

const shapes: Record<string, (n: number) => number[][]> = {
    'a straight line': n => Array.from({length: n}, (_, i) => [i * 300 / n - 150, 10]),
    'a run of one point': n => Array.from({length: n}, () => [1, 1]),
    'a zigzag of equal heights': n => Array.from({length: n}, (_, i) => [i * 300 / n - 150, i % 2 ? 1 : 0]),
};
// The shortest of seven runs, in milliseconds of CPU time of this process. Waiting for a core that other work holds
// does not count as CPU time, and the shortest run leaves out a run that a pause of the collector or a switch of
// cores slowed down.
const time = (coordinates: number[][]) => {
    let best = Infinity;
    for (let k = 0; k < 7; k++) {
        const t = process.cpuUsage();
        prepareSource({type: 'LineString', coordinates});
        const d = process.cpuUsage(t);
        best = Math.min(best, (d.user + d.system) / 1000);
    }
    return best;
};

for (const [name, shape] of Object.entries(shapes)) test(`GeoJSON reduction: ${name} of 50,000 points takes less than 40 times a line of 5,000`, () => {
    // Ten times the points takes about 13 times as long in n log n time and 100 times as long in quadratic time.
    // The ratio, and not a time, is compared, because a loaded machine is slower by a factor that both runs share.
    const small = shape(5000), large = shape(50000);
    const ratio = time(large) / Math.max(time(small), 1);
    assert.ok(ratio < 40, `50,000 points take ${ratio.toFixed(1)} times as long as 5,000`);
});
