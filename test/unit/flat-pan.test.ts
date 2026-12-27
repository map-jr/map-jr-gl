// `Transform.panned` in the flat projections moves the map by the pixels of the gesture, as in Mercator (#2976).
import * as globe from '../../src/geo/globe.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {globeStops, flats} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {of, PROJECTIONS} from '../../src/geo/reproject.ts';

const make = (name: string | undefined, lat: number, zoom = 3) => {
    const tr = new Transform();
    tr.width = 1000; tr.height = 640;
    if (name) { tr.globeStops = globeStops(name); tr.flat = name; tr.globe = {...globe, ...of(name, PROJECTIONS[name] ?? flats.get(name))} as unknown as Transform['globe']; }
    tr.set([10, lat], zoom);
    return tr;
};

for (const name of ['equal-earth', 'equirectangular'])
    for (const lat of [0, 70])
        test(`panned: ${name} at the latitude ${lat} moves the map by the pixels of the gesture (#2976)`, () => {
            const tr = make(name, lat), [lng, la] = tr.unproject(tr.cx + 100, tr.cy);
            const [x0, y0] = tr.project(lng, la);
            const [nl, nb] = tr.panned(100, 0);
            tr.lng = nl; tr.lat = nb;
            const [x1, y1] = tr.project(lng, la);
            assert.ok(Math.abs(x0 - x1 - 100) <= 1 && Math.abs(y0 - y1) <= 1, `moved ${x0 - x1}, ${y0 - y1}`);
        });

test('panned: Mercator is unchanged', () => {
    const tr = make(undefined, 70), [lng, lat] = tr.panned(100, 0), [l2, a2] = tr.unproject(tr.cx + 100, tr.cy);
    assert.deepEqual([lng, lat], [l2, a2]);
});

test('panned: a center in the air moves as far as one on the ground, and a pan of 0 leaves it where it is (#5339)', () => {
    const ground = make(undefined, 45, 12), air = make(undefined, 45, 12);
    ground.pitch = air.pitch = 60; air.elevation = 3000;
    for (const by of [[0, 0], [100, 0], [0, -40]] as const) assert.deepEqual(air.panned(...by), ground.panned(...by));
    const [lng, lat] = air.panned(0, 0);
    assert.ok(Math.abs(lng - 10) < 1e-9 && Math.abs(lat - 45) < 1e-9, `${lng},${lat}`);
});
