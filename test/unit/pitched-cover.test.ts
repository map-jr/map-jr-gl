// The tile cover of a set of cameras (flat, pitched up to 85°, with a bearing, a roll, 3D terrain, an elevation, a
// wrapped world and the globe) is pinned: the same tiles in the same order as before the shared terms of the pitched
// cover were computed once per cover (#4613). `WRITE=1` rewrites the fixture from the current code.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';

const FIXTURE = new URL('./fixtures/pitched-cover.json', import.meta.url);

type Case = {name: string, center: [number, number], zoom: number, bearing: number, pitch: number, roll?: number,
    size?: [number, number], terrain?: [number, number, number], elevation?: number, globe?: boolean,
    min?: number, max?: number, tileSize?: number, round?: boolean, lod?: number[]};

const cases: Case[] = [];
const sierra: [number, number] = [-119.591, 37.742];
for (const pitch of [0, 30, 45, 60, 72, 85]) {
    for (const bearing of [0, 37, -150]) {
        cases.push({name: `flat p${pitch} b${bearing}`, center: sierra, zoom: 12.8, bearing, pitch});
        cases.push({name: `terrain p${pitch} b${bearing}`, center: sierra, zoom: 12.8, bearing, pitch, terrain: [1200, 2400, 4000]});
    }
}
cases.push(
    {name: 'sierra 512 dem', center: sierra, zoom: 12.8, bearing: 20, pitch: 72, terrain: [1200, 2400, 4000], max: 14, tileSize: 512},
    {name: 'sierra 256 raster round', center: sierra, zoom: 12.8, bearing: 20, pitch: 72, terrain: [1200, 2400, 4000], max: 18, tileSize: 256, round: true},
    {name: 'lod option', center: sierra, zoom: 12.8, bearing: 0, pitch: 72, terrain: [1200, 2400, 4000], lod: [4, 2]},
    {name: 'minzoom', center: sierra, zoom: 12.8, bearing: 0, pitch: 85, min: 12},
    {name: 'elevation', center: sierra, zoom: 12.8, bearing: 0, pitch: 60, elevation: 2000},
    {name: 'roll', center: sierra, zoom: 12.8, bearing: 30, pitch: 70, roll: 25},
    {name: 'roll terrain', center: sierra, zoom: 12.8, bearing: 30, pitch: 70, roll: -40, terrain: [1200, 2400, 4000]},
    {name: 'wide', center: sierra, zoom: 12.8, bearing: 0, pitch: 72, size: [1440, 600]},
    {name: 'tall', center: sierra, zoom: 12.8, bearing: 0, pitch: 72, size: [390, 844], terrain: [1200, 2400, 4000]},
    {name: 'antimeridian', center: [179.9, 10], zoom: 3, bearing: 80, pitch: 72},
    {name: 'antimeridian terrain', center: [-179.95, -20], zoom: 5, bearing: -90, pitch: 85, terrain: [0, 0, 3000]},
    {name: 'world', center: [0, 0], zoom: 0.5, bearing: 90, pitch: 60, size: [1440, 900]},
    {name: 'pole', center: [10, 84], zoom: 4, bearing: 180, pitch: 80},
    {name: 'globe', center: [10, 40], zoom: 3, bearing: 30, pitch: 50, globe: true},
    {name: 'globe terrain', center: sierra, zoom: 5, bearing: 0, pitch: 70, globe: true, terrain: [1200, 2400, 4000]},
);

function camera(c: Case) {
    const tr = new Transform();
    [tr.width, tr.height] = c.size ?? [1024, 768];
    tr.maxPitch = 85;
    if (c.globe) { tr.globe = globe; tr.globeStops = [11, 1, 12, 0]; }
    tr.set(c.center, c.zoom, c.bearing, c.pitch, c.roll);
    if (c.terrain) {
        const [lo, mid, hi] = c.terrain;
        // A ridge that rises to the north and east, so that the height varies over the view.
        tr.heightAt = (mx, my) => lo + (hi - lo) * (0.5 + 0.25 * Math.sin(mx * 4000) + 0.25 * Math.cos(my * 3000));
        tr.elevation = mid; tr.groundRange = [lo, hi];
    } else if (c.elevation) tr.elevation = c.elevation;
    return tr;
}

function cover(c: Case) {
    const keys = camera(c).tileCover(c.min ?? 0, c.max ?? 15, c.tileSize, c.round, c.lod).map(t => `${t.key}/${t.w}`);
    return {count: keys.length, first: keys.slice(0, 3).join(' '), hash: createHash('sha256').update(keys.join(',')).digest('hex').slice(0, 16)};
}

const got = Object.fromEntries(cases.map(c => [c.name, cover(c)]));
if (process.env.WRITE) writeFileSync(FIXTURE, JSON.stringify(got, null, 1) + '\n');

test('the tile cover of each camera has the same tiles in the same order', () => {
    const want = JSON.parse(readFileSync(FIXTURE, 'utf8'));
    assert.deepEqual(got, want);
    assert.ok(Object.values(got).every(r => r.count > 0));
});
