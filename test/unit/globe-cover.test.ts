// The tile cover of the globe for a set of cameras (zoom 0.5 to 9, pitch 0 to 85, bearings, 3D terrain, the poles, the
// antimeridian, tall and wide screens, both roundings and a cap) is pinned: the same tiles in the same order as before
// the hull test computed the clip coordinates of each point once per tile (#4624). `WRITE=1` rewrites the fixture from
// the current code.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';

const FIXTURE = new URL('./fixtures/globe-cover.json', import.meta.url);

type Case = {name: string, center: [number, number], zoom: number, bearing: number, pitch: number, roll?: number,
    size?: [number, number], terrain?: [number, number], elevation?: number,
    min?: number, max?: number, tileSize?: number, round?: boolean, cap?: number};

const cases: Case[] = [];
// The globe zoom of #4624 (center [10, 30] at zoom 2.6 to [10, 40] at zoom 6.7, pitch 60), in eight steps.
for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    cases.push({name: `zoom move ${i}`, center: [10, 30 + 10 * t], zoom: 2.6 + 4.1 * t, bearing: 0, pitch: 60});
}
for (const zoom of [0.5, 1.5, 3, 5, 7, 9]) {
    for (const pitch of [0, 45, 70, 85]) {
        cases.push({name: `z${zoom} p${pitch}`, center: [-40, 20], zoom, bearing: pitch * 2 - 60, pitch});
    }
}
cases.push(
    {name: 'terrain alps', center: [7.65, 45.98], zoom: 8, bearing: 40, pitch: 75, terrain: [400, 4600]},
    {name: 'terrain low', center: [-119.59, 37.74], zoom: 5, bearing: -20, pitch: 60, terrain: [-100, 4000]},
    {name: 'terrain sea', center: [140, -10], zoom: 3, bearing: 0, pitch: 30, terrain: [-8000, 0]},
    {name: 'elevation', center: [86.9, 27.9], zoom: 6, bearing: 10, pitch: 70, elevation: 5000, terrain: [3000, 8800]},
    {name: 'north pole', center: [0, 89], zoom: 2, bearing: 0, pitch: 0},
    {name: 'north pole pitched', center: [30, 82], zoom: 4, bearing: 180, pitch: 70},
    {name: 'south pole', center: [-60, -88], zoom: 3, bearing: 90, pitch: 40},
    {name: 'antimeridian', center: [179.9, 10], zoom: 4, bearing: 80, pitch: 72},
    {name: 'antimeridian west', center: [-179.95, -20], zoom: 6, bearing: -90, pitch: 85},
    {name: 'tall', center: [10, 40], zoom: 4, bearing: 15, pitch: 60, size: [390, 844]},
    {name: 'wide', center: [10, 40], zoom: 4, bearing: -15, pitch: 60, size: [1920, 500]},
    {name: 'tiny', center: [10, 40], zoom: 2, bearing: 0, pitch: 0, size: [120, 90]},
    {name: 'roll', center: [10, 40], zoom: 5, bearing: 30, pitch: 65, roll: 20},
    {name: 'round 512', center: [10, 40], zoom: 5.5, bearing: 0, pitch: 60, round: true, tileSize: 512},
    {name: 'floor 512', center: [10, 40], zoom: 5.5, bearing: 0, pitch: 60, round: false, tileSize: 512},
    {name: 'round 256', center: [10, 40], zoom: 5.5, bearing: 0, pitch: 60, round: true, tileSize: 256},
    {name: 'minzoom maxzoom', center: [10, 40], zoom: 6, bearing: 0, pitch: 80, min: 4, max: 6},
    {name: 'cap 20', center: [10, 40], zoom: 6, bearing: 0, pitch: 80, cap: 20},
    {name: 'cap 1000', center: [10, 40], zoom: 7, bearing: 0, pitch: 85, cap: 1000},
);

function camera(c: Case) {
    const tr = new Transform();
    [tr.width, tr.height] = c.size ?? [1024, 768];
    tr.maxPitch = 85;
    tr.globe = globe; tr.globeStops = [11, 1, 12, 0];
    tr.set(c.center, c.zoom, c.bearing, c.pitch, c.roll);
    if (c.terrain) {
        tr.elevation = c.elevation ?? (c.terrain[0] + c.terrain[1]) / 2; tr.groundRange = c.terrain;
    } else if (c.elevation) tr.elevation = c.elevation;
    return tr;
}

const cover = (c: Case, tr = camera(c)) => globe.covering(tr, c.min ?? 0, c.max ?? 15, c.tileSize ?? 512, c.round ?? false, c.cap);

const got = Object.fromEntries(cases.map(c => {
    const keys = cover(c).map(t => t.key);
    return [c.name, {count: keys.length, first: keys.slice(0, 3).join(' '), hash: createHash('sha256').update(keys.join(',')).digest('hex').slice(0, 16)}];
}));
if (process.env.WRITE) writeFileSync(FIXTURE, JSON.stringify(got, null, 1) + '\n');

test('the globe tile cover of each camera has the same tiles in the same order', () => {
    const want = JSON.parse(readFileSync(FIXTURE, 'utf8'));
    assert.deepEqual(got, want);
    assert.ok(Object.values(got).every(r => r.count > 0));
});
