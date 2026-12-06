// What `buildTile` allocates for the line layers of a street map (#3362). The roads of a tile are thousands of short
// lines, and some 25 layers of lines each draw a few classes of them. Lists of numbers for the geometry of each feature,
// lists for each batch that grew by `push`, and a list for each value of the index of `places` made 38 MB of garbage
// for each render of four tiles of Paris at zoom 12 (OpenFreeMap Liberty), and 12 MB after #3362. The test counts the
// bytes that the sampling heap profiler of V8 sees in `buildTile` and the functions that it calls, for the same tile
// built many times, against the bytes of the coordinates of the lines that it gives: 80 times before #3362 and 35
// times after.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Session} from 'node:inspector/promises';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {EXTENT} from '../../src/geo/geo.ts';

test('buildTile: the line layers of a street map allocate less than 50 times the bytes of their coordinates', async () => {
    let seed = 7;
    const rnd = (n: number) => Math.floor((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 * n);
    const classes = ['motorway', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'path', 'rail'];
    // (Each feature reads its geometry from the numbers that it was made with, as a feature of a vector tile does.)
    const features = Array.from({length: 4000}, (_, i) => {
        const n = 2 + rnd(4), ring: number[] = [];
        for (let k = 0, x = rnd(EXTENT), y = rnd(EXTENT); k < n; k++) ring.push(x += rnd(200) - 100, y += rnd(200) - 100);
        return {type: 2, id: i, properties: {class: classes[rnd(classes.length)], brunnel: rnd(10) ? '' : 'bridge'}, geometry(_: number, coords: number[], ends: number[]) {
            for (let k = 0; k < ring.length; k++) coords.push(ring[k]);
            ends.push(coords.length / 2);
            return 1;
        }};
    });
    const layers = [];
    for (const brunnel of ['', 'bridge']) for (let c = 0; c < classes.length; c += 2) for (const part of ['casing', 'fill']) {
        layers.push(compileLayer({id: `${brunnel}-${c}-${part}`, type: 'line', source: 's', 'source-layer': 'roads', filter: ['all', ['match', ['get', 'class'], [classes[c], classes[c + 1]], true, false], ['==', ['get', 'brunnel'], brunnel]], paint: {'line-width': part === 'fill' ? 2 : 4}})!);
    }
    const build = () => buildTile({roads: {features}} as never, 14, layers, 14);
    let coords = 0;
    for (const b of Object.values(build().layers)) coords += b.geom.coords.byteLength;
    for (let i = 0; i < 20; i++) build();
    const session = new Session();
    session.connect();
    await session.post('HeapProfiler.startSampling', {samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true});
    const runs = 20;
    for (let i = 0; i < runs; i++) build();
    const {profile} = await session.post('HeapProfiler.stopSampling');
    session.disconnect();
    let bytes = 0;
    const walk = (n: typeof profile.head, inside: boolean) => {
        inside ||= n.callFrame.functionName === 'buildTile';
        if (inside) bytes += n.selfSize;
        for (const c of n.children) walk(c, inside);
    };
    walk(profile.head, false);
    const ratio = bytes / runs / coords;
    assert.ok(ratio < 50, `buildTile allocates ${(bytes / runs / 1e6).toFixed(2)} MB for ${(coords / 1e6).toFixed(2)} MB of coordinates (${ratio.toFixed(1)} times)`);
});
