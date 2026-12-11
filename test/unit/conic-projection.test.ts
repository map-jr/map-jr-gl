// The conic projections `albers` and `lambert-conformal-conic` (#4107): the forward and inverse formulas give the values
// of the numerical examples of Snyder, "Map Projections: A Working Manual" (USGS Professional Paper 1395, 1987), for the
// sphere of radius 1 (Albers, pp. 291-292; Lambert conformal conic, pp. 295-296), and `project` and `unproject` of a map
// in them agree. The map draws the conic at zoom 2 and Mercator from zoom 8, as it does `equal-earth`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform, flatName, globeStops, typeOf} from '../../src/geo/geo.ts';
import {conic, of} from '../../src/geo/reproject.ts';

const RAD = Math.PI / 180, W = 1000, H = 640;
const near = (a: number, b: number, eps: number, what: string) => assert.ok(Math.abs(a - b) <= eps, `${what}: ${a} is not ${b}`);

test('albers: forward and inverse give the numerical example of Snyder (φ1 29.5°, φ2 45.5°, φ0 23°, λ0 -96°)', () => {
    const P = conic(typeOf({type: 'albers', center: [-96, 23], parallels: [29.5, 45.5]}) as string);
    // The point φ 35°, λ -75°: x 0.2952720, y 0.2416774 (n 0.6028370, C 1.3512213, ρ0 1.5562263).
    const [x, y] = P.f((-75 - -96) * RAD, 35 * RAD);
    near(x, 0.2952720, 5e-8, 'x'); near(y, 0.2416774, 5e-8, 'y');
    const [l, p] = P.i!(0.2952720, 0.2416774);
    near(l / RAD - 96, -75, 1e-5, 'λ'); near(p / RAD, 35, 1e-5, 'φ');
    assert.equal(P.m, -96);
});

test('lambert-conformal-conic: forward and inverse give the numerical example of Snyder (φ1 33°, φ2 45°, φ0 23°, λ0 -96°)', () => {
    const P = conic(typeOf({type: 'lambert-conformal-conic', center: [-96, 23], parallels: [33, 45]}) as string);
    // The point φ 35°, λ -75°: x 0.2966785, y 0.2462112 (n 0.6304777, F 1.9550002, ρ0 1.5071429).
    const [x, y] = P.f((-75 - -96) * RAD, 35 * RAD);
    near(x, 0.2966785, 5e-8, 'x'); near(y, 0.2462112, 5e-8, 'y');
    const [l, p] = P.i!(0.2966785, 0.2462112);
    near(l / RAD - 96, -75, 1e-5, 'λ'); near(p / RAD, 35, 1e-5, 'φ');
});

test('conic: parallels south of the equator (n below 0) and one standard parallel go there and back', () => {
    for (const t of ['albers 134,-25 -18,-36', 'lambert-conformal-conic 134,-25 -18,-36', 'lambert-conformal-conic 10,50 50,50']) {
        const P = conic(t);
        for (const [lng, lat] of [[0, 0], [30, -40], [-60, 60], [120, -70]]) {
            const [l, p] = P.i!(...P.f(lng * RAD, lat * RAD) as [number, number]);
            near(l / RAD, lng, 1e-7, `${t} λ of ${lng}, ${lat}`); near(p / RAD, lat, 1e-7, `${t} φ of ${lng}, ${lat}`);
        }
    }
});

test('conic: the name has the center and the parallels, the defaults fill in, and a value that it cannot take warns once', () => {
    assert.equal(typeOf({type: 'albers', center: [-96, 37.5], parallels: [29.5, 45.5]}), 'albers -96,37.5 29.5,45.5');
    assert.equal(typeOf({type: 'equal-earth'}), 'equal-earth');
    assert.equal(flatName(typeOf({type: 'lambert-conformal-conic'})), 'lambert-conformal-conic  ');
    assert.deepEqual(globeStops(typeOf({type: 'albers'})), [4, 1, 8, 0]);
    assert.deepEqual(conic('albers  ').f(0.1, 0.5), conic('albers -96,37.5 29.5,45.5').f(0.1, 0.5));
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => warnings.push(m);
    // (The page warns, and a worker does not: the test acts as the page.)
    (globalThis as {window?: unknown}).window = globalThis;
    try {
        // (Parallels whose sum is 0 make a cylinder, and a latitude of 95 is not one.)
        for (const t of ['albers -96,37.5 -30,30', 'albers -96,37.5 -30,30', 'lambert-conformal-conic 0,95 30,30']) assert.deepEqual(conic(t).f(0.1, 0.5), conic(t.split(' ')[0] + '  ').f(0.1, 0.5));
    } finally { console.warn = warn; delete (globalThis as {window?: unknown}).window; }
    assert.equal(warnings.length, 2, warnings.join('\n'));
    assert.match(warnings[0], /^\[map-jr-gl\] .*"albers" cannot take the center \[-96,37.5\] and the parallels \[-30,30\]/);
});

for (const type of ['albers', 'lambert-conformal-conic']) {
    const name = typeOf({type, center: [-96, 37.5], parallels: [29.5, 45.5]}) as string;
    const map = (lng: number, lat: number, zoom: number, pitch = 0) => {
        const tr = new Transform();
        tr.width = W; tr.height = H; tr.globeStops = globeStops(name); tr.flat = flatName(name);
        tr.globe = of(name) as unknown as Transform['globe'];
        tr.set([lng, lat], zoom, 0, pitch, 0);
        return tr;
    };

    test(`${type}: unproject gives the place that project puts back on the point, at zoom 2 to 7 and a pitch of 0 and 50`, () => {
        for (const zoom of [2, 4, 6, 7]) for (const [lng, lat] of [[-96, 37.5], [-120, 45], [-75, 30]]) for (const pitch of [0, 50]) {
            const tr = map(lng, lat, zoom, pitch);
            let count = 0;
            for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
                const px = i / 20 * W, py = j / 20 * H, [l, p] = tr.unproject(px, py);
                // (A point outside the fan of the world gives a place of its edge, at the meridian 84 opposite the central one.)
                if (!(Math.abs(p) < 80) || Math.abs(l - 84) < 1 || Math.abs(l + 276) < 1) continue;
                const [x, y] = tr.project(l, p);
                assert.ok(Math.hypot(x - px, y - py) < 1, `zoom ${zoom} at ${lng}, ${lat}, pitch ${pitch}: ${px}, ${py} gives ${l}, ${p}, at ${x}, ${y}`);
                count++;
            }
            assert.ok(count > 100, `zoom ${zoom} at ${lng}, ${lat}: ${count} points`);
        }
    });

    test(`${type}: the central meridian stays at -96, so the meridian of a center at -75 is not vertical at zoom 2, and is from zoom 8`, () => {
        const north = (tr: Transform) => { const a = tr.project(tr.lng, tr.lat), b = tr.project(tr.lng, tr.lat + 1); return Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD; };
        near(north(map(-96, 37.5, 2)), 0, 1e-6, 'the meridian -96 at the center');
        // (θ = n · 21° of 14-4: north at the meridian -75 leans west, toward the apex of the cone, by 12.66° in Albers (θ of
        // Snyder's example) and 12.83° in the Lambert projection with these parallels.)
        near(north(map(-75, 37.5, 2)), type === 'albers' ? -12.6596 : -12.8260, 1e-3, 'the meridian -75');
        near(north(map(-75, 37.5, 8)), 0, 1e-6, 'Mercator at zoom 8');
    });
}
