// The conic projections `albers` and `lambert-conformal-conic` (#4107): the forward and inverse formulas give the values
// of the numerical examples of Snyder, "Map Projections: A Working Manual" (USGS Professional Paper 1395, 1987), for the
// sphere of radius 1 (Albers, pp. 291-292; Lambert conformal conic, pp. 295-296), and `project` and `unproject` of a map
// in them agree. The map draws the conic at zoom 2 and Mercator from zoom 8, as it does `equal-earth`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flatName, globeStops, mercX, mercY, typeOf} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {conic, of} from '../../src/geo/reproject.ts';

const RAD = Math.PI / 180, W = 1000, H = 640, MAX_LAT = 85.051129;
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

    test(`${type}: the central meridian stays at -96, so the meridian of a center at -75 is not vertical at zoom 3, and is from zoom 8`, () => {
        const north = (tr: Transform) => { const a = tr.project(tr.lng, tr.lat), b = tr.project(tr.lng, tr.lat + 1); return Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD; };
        near(north(map(-96, 37.5, 3)), 0, 1e-6, 'the meridian -96 at the center');
        // (θ = n · 21° of 14-4: north at the meridian -75 leans west, toward the apex of the cone, by 12.66° in Albers (θ of
        // Snyder's example) and 12.83° in the Lambert projection with these parallels.)
        near(north(map(-75, 37.5, 3)), type === 'albers' ? -12.6596 : -12.8260, 1e-3, 'the meridian -75');
        near(north(map(-75, 37.5, 8)), 0, 1e-6, 'Mercator at zoom 8');
    });

    // (The zoom of a wheel or a pinch around the pointer, as `zoomAround` of engine.ts does it: around the center of the
    // view when the pointer is outside the world.)
    const zoomAround = (tr: Transform, zoom: number, x: number, y: number) => {
        let [lng, lat] = tr.unproject(x, y);
        const [sx, sy] = tr.project(lng, lat);
        if (!(Math.hypot(sx - x, sy - y) < 1)) { x = tr.cx; y = tr.cy; [lng, lat] = tr.unproject(x, y); }
        tr.set(undefined, zoom);
        tr.setLocationAt(lng, lat, x, y);
    };

    test(`${type}: a zoom around the pointer out to the lowest zoom and back in moves the zoom by each step and the center without a jump`, () => {
        // From the view of the playground of the draft (zoom 2.4), with the pointer up and to the left of the center, down to
        // the floor (-2) and back in to zoom 6, in steps of 0.05. The zoom went the wrong way and the center jumped by up to
        // 90° in one step below zoom 1, because the scale of the plane followed the latitude of the center.
        for (const [w, h, x, y] of [[W, H, 0.35 * W, 0.4 * H], [390, 844, 120, 300]]) {
            const tr = map(-96, 38, 2.4);
            tr.width = w; tr.height = h; tr.constrain();
            // (The lowest zoom: -2 in Albers, and in the Lambert projection the zoom at which its hemisphere fits the view.)
            const low = Object.assign(Object.create(Transform.prototype), tr) as Transform;
            low.set(undefined, -2);
            const floor = low.zoom;
            assert.ok(type === 'albers' ? floor === -2 : floor > -1 && floor < 2, `the lowest zoom ${floor}`);
            const zooms = [...Array.from({length: 92}, (_, i) => 2.4 - (i + 1) * 0.05), ...Array.from({length: 160}, (_, i) => -2.2 + (i + 1) * 0.05)];
            for (const zoom of zooms) {
                const before = [tr.lng, tr.lat, tr.zoom];
                zoomAround(tr, zoom, x, y);
                const what = `${w}×${h}, zoom ${zoom.toFixed(2)}: from ${before.map(v => v.toFixed(2))} to ${[tr.lng, tr.lat, tr.zoom].map(v => v.toFixed(2))}`;
                assert.ok(Math.abs(tr.lat - before[1]) < 5 && Math.abs(tr.lng - before[0]) < 15, `a jump: ${what}`);
                assert.ok(tr.zoom === floor || (tr.zoom - before[2]) * (zoom - before[2]) > 0, `the wrong way: ${what}`);
                // (Below zoom 4 the map is all conic, and the zoom is the one asked for; in the mix with Mercator the latitude of the center moves it a little.)
                near(tr.zoom, Math.max(zoom, floor), zoom < 4 ? 1e-9 : 0.02, what);
            }
        }
    });

    // The box on the screen of the world of the map: the fan up to the latitudes of Mercator, and in the Lambert projection,
    // which draws the hemisphere of its parallels, from the equator.
    const worldBox = (tr: Transform) => {
        const lo = type === 'albers' ? -MAX_LAT : 0, pts: number[][] = [];
        for (let i = 0; i <= 128; i++) {
            const l = -275.9 + i / 128 * 359.8, p = lo + i / 128 * (MAX_LAT - lo);
            pts.push(tr.project(l, lo), tr.project(l, MAX_LAT), tr.project(-275.9, p), tr.project(83.9, p));
        }
        return [0, 1].map(k => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))]);
    };

    test(`${type}: at the lowest zoom the world is in the middle of the view, and the place under the pointer stays under it while the world is larger than the view`, () => {
        // (In the Lambert projection the world ends at the equator, which comes into a view of zoom 2.15 around 38° N: the
        // zoom goes from 3.35 to 2.6 there.)
        const start = type === 'albers' ? 2.4 : 3.4, tr = map(-96, 38, start), [lng, lat] = tr.unproject(0.35 * W, 0.4 * H);
        for (let zoom = start - 0.05; zoom > start - 0.8; zoom -= 0.05) {
            zoomAround(tr, zoom, 0.35 * W, 0.4 * H);
            const [x, y] = tr.project(lng, lat);
            assert.ok(Math.hypot(x - 0.35 * W, y - 0.4 * H) < 1, `zoom ${zoom.toFixed(2)}: ${x}, ${y}`);
        }
        tr.set(undefined, -2);
        // The ends of the world are as far from the middle of the view on each side.
        const box = worldBox(tr);
        near(box[0][0] + box[0][1], W, 1, 'left and right'); near(box[1][0] + box[1][1], H, 1, 'top and bottom');
    });

    test(`${type}: in the mix with Mercator, a center across the antimeridian has its tile in the same copy of the world on the plane and in Mercator`, () => {
        // (The map drew nothing at 174° E, 56.8° N between zoom 4 and 8: its tile was the copy west of the central meridian
        // -96, and the Mercator position of that copy, which the mix takes, is a world away from the center.)
        const tr = map(174, 56.8, 5.5), tile = tr.tileCover(0, 14).find(t => t.x === Math.floor((174 + 180) / 360 * 2 ** t.z) && t.y === Math.floor(tr.my * 2 ** t.z));
        assert.ok(tile, 'the tile of the center is covered');
        const m = tr.tileMatrix(tile!), size = tr.worldSize / 2 ** tile!.z;
        assert.ok(Math.abs(m[4] - W / 2) < size && Math.abs(m[5] - H / 2) < size, `the tile ${tile!.key} (copy ${tile!.w}) is at ${m[4]}, ${m[5]} in Mercator`);
    });
}

// The Lambert conformal conic projection draws only the hemisphere of its parallels while the map is conic (#4250): its
// far hemisphere is a ring many times larger than the near one, so the whole world does not fit a phone. The cut moves past
// the far pole as the map turns into Mercator between zoom 4 and 8, and Mercator draws the whole world.
const lambert = (name: string, w: number, h: number, lng: number, lat: number, zoom: number) => {
    const tr = new Transform();
    tr.width = w; tr.height = h; tr.globeStops = globeStops(name); tr.flat = flatName(name);
    tr.globe = of(name) as unknown as Transform['globe'];
    tr.set([lng, lat], zoom, 0, 0, 0);
    return tr;
};
const NORTH = 'lambert-conformal-conic -96,38 33,45', SOUTH = 'lambert-conformal-conic 134,-25 -18,-36';
type Reproject = ReturnType<typeof of>;
const hidden = (tr: Transform, lng: number, lat: number) => (tr.globe as unknown as Reproject).hidden(tr, mercX(lng), mercY(lat));

test('lambert-conformal-conic: the map draws the hemisphere of the parallels at zoom 3, and the cut moves past the far pole from zoom 4 to 8', () => {
    assert.equal(conic(NORTH).cut, 1); assert.equal(conic(SOUTH).cut, -1); assert.equal(conic('albers  ').cut, undefined);
    // (The shader clips at the cut through z, as at the meridian opposite the center: see `toPlane` of reproject.ts.)
    assert.match(of(NORTH).GLOBE_GLSL, /z = max\(abs\(z\), c - p\);/); assert.match(of(SOUTH).GLOBE_GLSL, /z = max\(abs\(z\), c \+ p\);/);
    assert.doesNotMatch(of('albers  ').GLOBE_GLSL, /max\(abs\(z\)/);
    const z3 = lambert(NORTH, 390, 600, -96, 38, 3);
    assert.ok(!hidden(z3, -96, 1) && hidden(z3, -96, -1) && hidden(z3, -60, -30), 'zoom 3: the equator is the cut');
    // (At zoom 6 the map is half Mercator, and the cut is at 1.6 · 0.5 rad, 45.8° S.)
    const z6 = lambert(NORTH, 390, 600, -60, -20, 6);
    assert.ok(!hidden(z6, -60, -45) && hidden(z6, -60, -47), 'zoom 6: the cut is at 45.8° S');
    near(z6.lat, -20, 1e-9, 'zoom 6: the center at 20° S stays');
    const z9 = lambert(NORTH, 390, 600, -58.4, -34.6, 9);
    assert.ok(!hidden(z9, -58.4, -34.6) && !hidden(z9, 0, -85), 'zoom 9 (Mercator): nothing is cut');
    near(z9.lat, -34.6, 1e-9, 'zoom 9: the center at 34.6° S stays');
    const s3 = lambert(SOUTH, 390, 600, 134, -25, 3);
    assert.ok(!hidden(s3, 134, -1) && hidden(s3, 134, 1), 'parallels in the south: the northern hemisphere is cut');
    const albers = lambert('albers -96,38 33,45', 390, 600, -96, 38, 3);
    assert.ok(!hidden(albers, -96, -60), 'albers draws the whole world');
    // No tile all south of the equator is covered at zoom 1.
    const tiles = lambert(NORTH, 390, 600, -96, 60, 1).tileCover(0, 14);
    assert.ok(tiles.length && tiles.every(t => t.y < 2 ** t.z / 2), tiles.map(t => t.key).join(' '));
});

test('lambert-conformal-conic: the bounds of the view stop at the cut, and the pole at the apex of the fan makes them reach it', () => {
    const bounds = (tr: Transform) => (tr.globe as unknown as Reproject).bounds(tr).map(v => +v.toFixed(6));
    // (At the lowest zoom on a phone the view shows the north pole and the equator, and all longitudes; the bounds said
    // 60.7° S to 14.8° N at zoom 0.)
    assert.deepEqual(bounds(lambert(NORTH, 390, 600, -96, 38, -2)), [-276, 0, 84, 90]);
    assert.deepEqual(bounds(lambert(SOUTH, 390, 600, 134, -25, -2)), [-46, -90, 314, 0]);
    const [, south, , north] = bounds(lambert(NORTH, 390, 600, -96, 38, 3));
    assert.ok(south >= 0 && north < 90, `zoom 3: ${south} to ${north}`);
});

test('lambert-conformal-conic: the lowest zoom is the zoom at which the hemisphere fits the view in width and in height', () => {
    for (const [name, lng] of [[NORTH, -96], [SOUTH, 134]] as const) for (const [w, h] of [[390, 600], [1000, 400], [1000, 640], [600, 2000], [300, 300]]) {
        const tr = lambert(name, w, h, lng, 0, -5), lo = name === NORTH ? 0 : -MAX_LAT, hi = name === NORTH ? MAX_LAT : 0, pts: number[][] = [];
        for (let i = 0; i <= 256; i++) {
            const l = lng - 179.95 + i / 256 * 359.9, p = lo + i / 256 * (hi - lo);
            pts.push(tr.project(l, lo), tr.project(l, hi), tr.project(lng - 179.95, p), tr.project(lng + 179.95, p));
        }
        const [[x0, x1], [y0, y1]] = [0, 1].map(k => [Math.min(...pts.map(q => q[k])), Math.max(...pts.map(q => q[k]))]), what = `${name} ${w}×${h} at zoom ${tr.zoom}: x ${x0}..${x1}, y ${y0}..${y1}`;
        assert.ok(x0 > -1 && x1 < w + 1 && y0 > -1 && y1 < h + 1, `the hemisphere is larger than the view: ${what}`);
        assert.ok(x0 < 1 && x1 > w - 1 || y0 < 1 && y1 > h - 1, `the hemisphere does not fill the view along one axis: ${what}`);
    }
});
