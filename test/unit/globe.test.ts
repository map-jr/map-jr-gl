// The globe projection (#463, src/geo/globe.ts): it agrees with Mercator near the centre, goes back and forth between the
// screen and the sphere, hides the far side, picks the tiles in view, and turns into Mercator between zoom 11 and 12.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {globeStops, globenessAt, mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';

const make = (center: [number, number], zoom: number, bearing = 0, pitch = 0, stops: number[] | null = [0, 1]) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.globe = globe; tr.globeStops = stops;
    tr.set(center, zoom, bearing, pitch);
    return tr;
};

test('globe: the projection names give their stops, and the globe turns into Mercator between zoom 11 and 12', () => {
    assert.deepEqual(globeStops('globe'), [11, 1, 12, 0]);
    assert.deepEqual(globeStops('vertical-perspective'), [0, 1]);
    assert.equal(globeStops('mercator'), null);
    assert.equal(globeStops('identity'), null);
    assert.deepEqual(globeStops(['interpolate', ['linear'], ['zoom'], 5, 'vertical-perspective', 8, 'mercator']), [5, 1, 8, 0]);
    assert.deepEqual([3, 11, 11.25, 11.5, 12, 15].map(z => globenessAt([11, 1, 12, 0], z)), [1, 1, 0.75, 0.5, 0, 0]);
    // A transform without globe.ts draws Mercator, also with the stops of a globe.
    const tr = new Transform();
    tr.globeStops = [11, 1, 12, 0];
    assert.equal(tr.globeness, 0);
});

test('globe: near the centre the globe and Mercator agree, with bearing, pitch and padding', () => {
    for (const [bearing, pitch, pad] of [[0, 0, 0], [30, 45, 0], [-70, 60, 80]]) {
        const tr = make([10, 45], 10, bearing, pitch);
        tr.padding = [pad, 0, 0, pad];
        const near = [[10.05, 45.02], [9.97, 44.98], [10, 45]] as const;
        for (const [lng, lat] of near) {
            const g = tr.project(lng, lat);
            tr.globe = undefined;
            const m = tr.project(lng, lat);
            tr.globe = globe;
            assert.ok(Math.hypot(g[0] - m[0], g[1] - m[1]) < 0.1, `${bearing}/${pitch}/${pad}: ${g} against ${m}`);
        }
    }
});

test('globe: unproject inverts project, and a point off the globe gives a point of the horizon', () => {
    const tr = make([-40, 20], 2.5, 25, 30);
    for (const [px, py] of [[400, 300], [123, 456], [600, 200]]) {
        const [mx, my] = tr.screenToMerc(px, py), [x, y] = tr.mercToScreen(mx, my);
        assert.ok(Math.hypot(x - px, y - py) < 1e-6, `${px},${py}`);
    }
    // (At zoom 0 the globe is about 163 pixels across: the corner of the screen is off the globe.)
    const small = make([0, 0], 0);
    const [mx, my] = small.screenToMerc(0, 0), [x, y] = small.mercToScreen(mx, my);
    assert.ok(Math.hypot(x - 400, y - 300) < 100, 'the point is on the edge of the globe, toward the corner');
    assert.ok(!globe.hidden(small, mx, my, 1e-6));
});

test('globe: unproject inverts project while the globe is mixed with Mercator', () => {
    for (const [stops, zooms] of [[[0, 0, 30, 1], [0.5, 1.2, 3, 8, 15]], [[11, 1, 12, 0], [11.2, 11.5, 11.9]], [[0, 1, 10, 0], [5, 8]]] as [number[], number[]][]) for (const zoom of zooms) for (const center of [[10, 20], [170, 60]] as [number, number][]) for (const pitch of [0, 50]) {
        const tr = make(center, zoom, 30, pitch, stops), where = `${stops} ${zoom} ${center} ${pitch}`;
        assert.ok(tr.globeness > 0 && tr.globeness < 1, where);
        let n = 0;
        for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
            const mx = tr.mx + i / 8 * Math.min(0.45, 0.8 / 2 ** zoom), my = tr.my + j / 8 * Math.min(0.45, 0.8 / 2 ** zoom);
            if (my < 0.02 || my > 0.98) continue;
            const [x, y] = tr.mercToScreen(mx, my);
            if (x < 0 || y < 0 || x > 800 || y > 600) continue;
            const at = tr.screenToMerc(x, y), [px, py] = tr.mercToScreen(at[0] + Math.round(tr.mx - at[0]), at[1]);
            assert.ok(Math.hypot(px - x, py - y) < 0.01, `${where}: ${x},${y} gives ${px},${py}`);
            n++;
        }
        assert.ok(n > 20, `${where}: ${n} places in view`);
    }
});

test('globe: unproject of the sky gives the place at the horizon in front of the camera, at a high pitch and in the mix with Mercator (#5804)', () => {
    // (MapLibre GL JS 6.23.1 gives this place for each pixel of the sky that was read.)
    const view = (center: [number, number], zoom: number, bearing: number, pitch: number) => {
        const tr = make(center, zoom, 0, 0, [11, 1, 12, 0]);
        tr.width = 1000; tr.height = 700; tr.maxPitch = 85;
        tr.set(center, zoom, bearing, pitch);
        return tr;
    };
    const example = view([-163.931, 41.939], 11.137, 93.7, 82.3);
    for (const y of [0, 103, 200, 230]) {
        const [lng, lat] = example.unproject(500, y);
        assert.ok(Math.abs(lng + 161.6441) < 1e-3 && Math.abs(lat - 41.8061) < 1e-3, `y ${y}: ${lng},${lat}`);
    }
    let seed = 1, sky = 0;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
        // (Below zoom 11 the map is a whole globe.)
        const tr = view([random() * 360 - 180, random() * 120 - 60], 10.5 + random() * 1.5, random() * 360, 70 + random() * 15);
        for (let k = 0; k < 10; k++) {
            const px = random() * 1000, py = random() * 350, [lng, lat] = tr.unproject(px, py), [x, y] = tr.project(lng, lat), where = `${tr.lng},${tr.lat} ${tr.zoom} ${tr.bearing} ${tr.pitch}: ${px},${py} gives ${lng},${lat}`;
            // (The degrees from the center in the direction of the view. A place behind the camera can also go back to the point.)
            const ahead = ((lng - tr.lng + 540) % 360 - 180) * Math.cos(tr.lat * Math.PI / 180) * Math.sin(tr.bearing * Math.PI / 180) + (lat - tr.lat) * Math.cos(tr.bearing * Math.PI / 180);
            if (Math.hypot(x - px, y - py) < 1 && ahead > 0) continue;
            sky++;
            assert.ok(ahead > 0, `behind the camera: ${where}`);
            assert.ok(Math.abs(globe.side(tr, mercX(lng), mercY(lat))) < 1e-9, `not at the horizon: ${where}`);
        }
    }
    assert.ok(sky > 500, `${sky} points of the sky`);
});

test('globe: unproject gives a latitude past 85.05° on a polar cap, and project goes back to the point (#703)', () => {
    const tr = make([0, 80], 2);
    const [lng, lat] = tr.unproject(400, 100), [x, y] = tr.project(lng, lat);
    assert.ok(lat > 85.1 && lat < 90, `${lat}`);
    assert.ok(Math.abs(lng) < 1e-9 && Math.abs(y - 100) < 1e-3 && Math.abs(x - 400) < 1e-3, `${lng} ${x},${y}`);
});

test('globe: with 3D terrain, unproject gives a latitude past 85.05° on a polar cap, on the ground there (#2115)', () => {
    const tr = make([0, 80], 2);
    tr.heightAt = () => 3000; tr.groundRange = [3000, 3000];
    const [lng, lat] = tr.unproject(400, 100), [x, y] = tr.project(lng, lat);
    assert.ok(lat > 85.0511 && lat < 90, `${lat}`);
    assert.ok(Math.abs(lng) < 1e-9 && Math.abs(y - 100) < 0.05 && Math.abs(x - 400) < 0.05, `${lng} ${x},${y}`);
});

test('globe: the far side is hidden, and the tiles in view are chosen, also over a pole', () => {
    const tr = make([0, 0], 1);
    assert.equal(globe.hidden(tr, mercX(180), mercY(0)), true);
    assert.equal(globe.hidden(tr, mercX(30), mercY(10)), false);
    assert.deepEqual(tr.tileCover(0, 22, 512).map(t => t.key).sort(), ['1/0/0', '1/0/1', '1/1/0', '1/1/1']);
    // Zoomed in, the tile under the centre is that of Mercator.
    const close = make([-118.12, 36.6], 4.5);
    close.width = close.height = 256;
    assert.deepEqual(close.tileCover(0, 22, 512, true).map(t => t.key), ['5/5/12']);
    // Over the north pole, the tiles of the top row of the zoom are all there (they meet at the pole).
    const pole = make([0, 84], 2);
    const top = pole.tileCover(0, 22, 512).filter(t => t.y === 0 && t.z === 2);
    assert.equal(top.length, 4);
    // Each tile has w 0: a globe has one world.
    assert.ok(pole.tileCover(0, 22, 512).every(t => t.w === 0));
});

test('globe: the tiles of a 1000x700 map, against those of MapLibre GL JS 6.17 (#1828, #1922)', () => {
    // The lists are `map.coveringTiles({tileSize: 512})` of MapLibre GL JS 6.17 on the globe in headless Chromium
    // (measured 2026-11-24), center at longitude 10, for zoom 1, 2.5, 4 and 5.5, latitude 0, 45 and 75, pitch 0 and 60.
    // Below zoom 5 the library takes its own, lower levels on purpose (the owner's decision on #1828: fewer requests and
    // an earlier idle); `ours` has the list that it chooses for a view where it differs from MapLibre. At zoom 5.5 the
    // levels agree. A tile whose hull is more than 60 pixels outside the view is left out (#1922), so that the labels of
    // a tile at the edge can still reach the screen: at 5.5/45/0 the library keeps 5/16/10 and 5/17/10, whose edge is
    // 20 pixels above the screen, as MapLibre does, and at 5.5/45/60 and 5.5/75/60 it loads one tile at the edge that
    // MapLibre does not load (5/14/10 and 5/18/11 at 5.5/45/60, 5/19/4 at 5.5/75/60) and one tile fewer than main.
    const ours: Record<string, string> = {
        '2.5/0/0': '1/0/0 1/0/1 1/1/0 1/1/1',
        '2.5/0/60': '1/0/0 1/0/1 1/1/0 1/1/1',
        '2.5/45/0': '1/0/0 1/0/1 1/1/0 1/1/1',
        '2.5/45/60': '1/0/0 2/2/0 2/2/1',
        '2.5/75/0': '2/1/0 2/2/0 2/3/0 3/2/2 3/3/2 3/4/2 3/5/2',
        '2.5/75/60': '2/0/0 2/1/0 2/2/0 2/3/0 3/2/2 3/5/2 3/6/2 4/6/4 4/7/4 4/8/4 4/9/4',
        '4/0/0': '3/3/3 3/3/4 3/4/3 3/4/4 3/5/3 3/5/4',
        '4/0/60': '3/3/3 3/4/3 4/7/8 4/8/8 4/9/8',
        '4/45/0': '3/3/2 3/4/2 4/7/6 4/8/6 4/9/6',
        '4/45/60': '2/1/0 2/2/0 3/3/2 3/4/2 3/5/2 4/7/6 4/8/6 4/9/6',
        '4/75/0': '3/3/0 3/4/0 4/7/2 4/7/3 4/8/2 4/8/3 4/9/2 4/9/3',
        '4/75/60': '2/0/0 2/3/0 3/2/0 3/2/1 3/3/0 3/4/0 3/5/0 3/5/1 4/6/2 4/7/2 4/7/3 4/8/2 4/9/2 4/9/3 5/16/6 5/16/7 5/17/6 5/17/7',
        // Main also has 5/19/10. MapLibre has 2/1/0 and 2/2/0, two far tiles at the horizon that the sample points do not reach.
        '5.5/45/60': '4/7/4 4/8/4 4/9/4 5/14/10 5/15/10 5/15/11 5/16/10 5/16/11 5/17/10 5/17/11 5/18/10 5/18/11 6/32/24 6/33/24 6/34/24',
        // Main also has 6/35/12.
        '5.5/75/60': '3/2/0 3/3/0 3/4/0 3/5/0 5/14/4 5/15/4 5/15/5 5/16/4 5/16/5 5/17/4 5/17/5 5/18/4 5/18/5 5/19/4 6/32/12 6/33/12 6/34/12',
    };
    const views: [number, number, number, string][] = [
        [1, 0, 0, '1/0/0 1/0/1 1/1/0 1/1/1'],
        [1, 0, 60, '1/0/0 1/0/1 1/1/0 1/1/1'],
        [1, 45, 0, '1/0/0 1/0/1 1/1/0 1/1/1'],
        [1, 45, 60, '1/0/0 1/0/1 1/1/0 1/1/1'],
        [1, 75, 0, '1/0/0 1/1/0'],
        [1, 75, 60, '1/0/0 1/1/0'],
        [2.5, 0, 0, '2/1/0 2/1/1 2/1/2 2/1/3 2/2/0 2/2/1 2/2/2 2/2/3'],
        [2.5, 0, 60, '2/0/2 2/1/1 2/1/2 2/2/1 2/2/2 2/3/2'],
        [2.5, 45, 0, '2/0/1 2/1/0 2/1/1 2/1/2 2/2/0 2/2/1 2/2/2 2/3/0 2/3/1'],
        [2.5, 45, 60, '2/1/0 2/1/1 2/2/0 2/2/1'],
        [2.5, 75, 0, '2/0/1 2/1/0 2/1/1 2/2/0 2/2/1 2/3/0 2/3/1'],
        [2.5, 75, 60, '2/0/0 2/0/1 2/1/0 2/1/1 2/2/0 2/2/1 2/3/0 2/3/1'],
        [4, 0, 0, '4/10/6 4/10/9 4/6/6 4/6/9 4/7/7 4/7/8 4/8/7 4/8/8 4/9/7 4/9/8'],
        [4, 0, 60, '4/10/7 4/6/7 4/7/6 4/7/7 4/7/8 4/8/6 4/8/7 4/8/8 4/9/6 4/9/7 4/9/8'],
        [4, 45, 0, '4/6/5 4/7/4 4/7/5 4/7/6 4/8/4 4/8/5 4/8/6 4/9/4 4/9/5 4/9/6'],
        [4, 45, 60, '4/10/4 4/10/5 4/6/4 4/6/5 4/7/3 4/7/4 4/7/5 4/7/6 4/8/3 4/8/4 4/8/5 4/8/6 4/9/3 4/9/4 4/9/5 4/9/6'],
        [4, 75, 0, '4/6/2 4/7/2 4/7/3 4/8/2 4/8/3 4/9/2 4/9/3 4/9/4'],
        [4, 75, 60, '4/0/0 4/1/0 4/10/0 4/10/1 4/10/2 4/11/0 4/11/1 4/11/2 4/12/0 4/12/1 4/12/2 4/13/0 4/14/0 4/15/0 4/2/0 4/3/0 4/3/1 4/4/0 4/4/1 4/4/2 4/5/0 4/5/1 4/5/2 4/6/0 4/6/1 4/6/2 4/7/0 4/7/1 4/7/2 4/7/3 4/8/0 4/8/1 4/8/2 4/8/3 4/9/0 4/9/1 4/9/2 4/9/3'],
        [5.5, 0, 0, '5/16/15 5/16/16 5/17/15 5/17/16'],
        [5.5, 0, 60, '5/15/14 5/15/15 5/16/14 5/16/15 5/17/14 5/17/15 5/18/14 5/18/15 6/32/32 6/32/33 6/33/32 6/33/33 6/34/32 6/34/33 6/35/32'],
        [5.5, 45, 0, '5/16/10 5/16/11 5/16/12 5/17/10 5/17/11 5/17/12'],
        [5.5, 45, 60, '2/1/0 2/2/0 4/7/4 4/8/4 4/9/4 5/15/10 5/15/11 5/16/10 5/16/11 5/17/10 5/17/11 5/18/10 6/32/24 6/33/24 6/34/24'],
        [5.5, 75, 0, '5/16/5 5/16/6 5/17/5 5/17/6'],
        [5.5, 75, 60, '3/2/0 3/3/0 3/4/0 3/5/0 5/14/4 5/15/4 5/15/5 5/16/4 5/16/5 5/17/4 5/17/5 5/18/4 5/18/5 6/32/12 6/33/12 6/34/12'],
    ];
    for (const [zoom, lat, pitch, list] of views) {
        const tr = make([10, lat], zoom, 0, pitch), view = `${zoom}/${lat}/${pitch}`;
        tr.width = 1000; tr.height = 700;
        const keys = tr.tileCover(0, 22, 512).map(t => t.key).sort();
        assert.deepEqual(keys, (ours[view] ?? list).split(' '), view);
    }
});

test('globe: from zoom 3 to 4 the tiles have the level of the zoom, and no place goes to a lower level while the map zooms in (#5758)', () => {
    const cover = (center: [number, number], zoom: number, pitch = 0, size = 512, elevation = 0) => {
        const tr = make(center, 0);
        tr.width = 1000; tr.height = 700; tr.maxPitch = 85;
        if (elevation) { tr.elevation = elevation; tr.groundRange = [elevation, elevation]; }
        tr.set(center, zoom, 0, pitch);
        return tr.tileCover(0, 14, size, size === 256);
    };
    const levels = (...of: Parameters<typeof cover>) => cover(...of).reduce((o: Record<number, number>, t) => ({...o, [t.z]: (o[t.z] ?? 0) + 1}), {});
    // MapLibre GL JS 6.23.1 has 16 tiles of level 3 in the first view, and `main` had 4 of level 1.
    assert.deepEqual(levels([10, 0], 3), {3: 16});
    // Only the tiles past latitude 66.5 keep level 2, which they also have at zoom 4.
    assert.deepEqual(cover([10, 45], 3).filter(t => t.z < 3).map(t => t.key).sort(), ['2/1/0', '2/2/0']);
    // (A tile at the horizon can also keep level 2: 2/2/1 in the view of -95, 45.)
    for (const lng of [-95, 10, 179.9]) for (const lat of [-30, 0, 30]) for (const zoom of [3, 3.1, 3.2, 3.5, 3.9]) {
        for (const t of cover([lng, lat], zoom)) assert.ok(t.z >= 3 || t.z === 2 && (t.y === 0 || t.y === 3), `${lng},${lat} zoom ${zoom}: ${t.key}`);
    }
    // Image tiles of 256 pixels: MapLibre GL JS has 36 tiles of level 4, and `main` had 10 of level 3 and 24 of level 4.
    assert.deepEqual(levels([10, 0], 3, 0, 256), {3: 2, 4: 40});
    // Below zoom 3 and from zoom 4 on, the levels are lower on purpose.
    assert.deepEqual(levels([10, 0], 2.99), {1: 4});
    assert.deepEqual(levels([10, 45], 4, 60), {2: 2, 3: 3, 4: 3});
    // The level of each place of a grid, from one zoom to the next.
    const bad: string[] = [];
    for (const size of [512, 256]) for (const pitch of [0, 60, 85]) for (const center of [[10, 0], [179.9, 45], [10, 60], [-95, 84]] as [number, number][]) for (const elevation of [0, 4000]) {
        let before = new Map<number, number>();
        for (let i = 0; i <= 24; i++) {
            const zoom = 2.9 + i / 20, now = new Map<number, number>();
            for (const t of cover(center, zoom, pitch, size, elevation)) {
                const n = 2 ** (5 - Math.min(t.z, 5)), d = Math.max(0, t.z - 5);
                for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { const at = ((t.x >> d) * n + x) * 32 + (t.y >> d) * n + y; now.set(at, Math.min(t.z, 5)); }
            }
            for (const [at, z] of now) if (z < (before.get(at) ?? 0)) bad.push(`${size} px, pitch ${pitch}, ${center}, ${elevation} m, zoom ${zoom}: ${before.get(at)} to ${z}`);
            before = now;
        }
    }
    assert.deepEqual(bad, []);
});

test('globe: with 3D terrain, a tile is kept while its ground is on the screen (#1922)', () => {
    // Ground at 4500 m (the Tibetan Plateau) at zoom 11 and pitch 75: the tile 11/1524/839 covers the bottom of the
    // screen (y 579 to 692 of 700). A hull at sea level is 4500 m below the ground and outside the bottom edge.
    const tr = make([88, 31], 11, 0, 75);
    tr.width = 1000; tr.height = 700;
    tr.elevation = 4500; tr.groundRange = [4500, 4500];
    const [x, y] = tr.project(...[88, 31] as [number, number]);
    assert.ok(Math.abs(x - 500) < 1 && Math.abs(y - 350) < 1, 'the center is on the ground');
    const p = globe.toScreen(tr, (1524 + 0.5) / 2048, (839 + 0.02) / 2048, 4500, [0, 0, 1]);
    assert.ok(p[1] > 0 && p[1] < 700 && p[0] > 0 && p[0] < 1000, `a point of the tile is on the screen: ${p}`);
    assert.ok(tr.tileCover(0, 22, 512).some(t => t.key === '11/1524/839'));
});

/** The pixels of a grid over the screen whose place on the ground, `metres` high, has no tile in the cover. */
const holes = (tr: ReturnType<typeof make>, tileSize = 512, N = 16, metres = tr.elevation) => {
    const keys = new Set(tr.tileCover(0, 14, tileSize).map(t => t.key)), {cam} = globe.frame(tr), m = globe.rays(tr), r = 1 + metres / 6371008.8, out: string[] = [];
    if (Math.hypot(...cam) <= r) return out; // (The camera is under that ground.)
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
        // The ray through the pixel, and whether it meets the ground (off the globe, toMerc gives a point of the horizon).
        const x = tr.width * i / N, y = tr.height * j / N, d = [0, 1, 2].map(k => m[k] * x + m[3 + k] * y + m[6 + k]);
        const a = Math.hypot(...d) ** 2, b = d[0] * cam[0] + d[1] * cam[1] + d[2] * cam[2];
        if (b >= 0 || b * b <= a * (Math.hypot(...cam) ** 2 - r * r)) continue;
        // (The tiles at the edge of the world go on to the poles.)
        const place = globe.toMerc(tr, x, y, metres).map(v => Math.min(1 - 1e-9, Math.max(0, v)));
        let z = 0;
        while (z <= 14 && !keys.has(`${z}/${place.map(v => Math.floor(v * 2 ** z)).join('/')}`)) z++;
        if (z > 14) out.push(`${x},${y}`);
    }
    return out;
};

test('globe: a steep view that ends before the horizon has no tiles of the ground far past its upper edge, and a mountain above the horizon has its tile (#5568)', () => {
    const cover = (zoom: number, pitch: number, bearing: number, range?: [number, number]) => {
        const tr = make([-74.0065, 40.7085], 0);
        tr.width = 900; tr.height = 560; tr.maxPitch = 85; tr.groundRange = range;
        tr.set([-74.0065, 40.7085], zoom, bearing, pitch);
        return {tr, tiles: tr.tileCover(0, 14, 512)};
    };
    // (34 tiles before the fix for the last three, where the map without a globe has 10. The view ends 9 km away, and the horizon is at 56 km.)
    for (const bearing of [0, 90, 180, 270]) {
        const {tr, tiles} = cover(16.1, 70, bearing);
        assert.ok(tiles.length <= 18, `bearing ${bearing}: ${tiles.length} tiles`);
        assert.deepEqual(holes(tr, 512, 50), []);
    }
    // At pitch 80 the horizon is in view. A mountain of 4,000 m shows above it from much farther away, 200 km to the north.
    const lat = 40.7085 + 200 / 111.2, t = cover(16.1, 80, 0, [0, 4000]).tiles.find(t => Math.floor(mercX(-74.0065) * 2 ** t.z) === t.x && Math.floor(mercY(lat) * 2 ** t.z) === t.y);
    assert.ok(t, 'no tile for the mountain');
});

test('globe: the ground in view of a very large map has tiles, of a lower zoom far away, and their count is bounded (#5266)', () => {
    for (const [w, h, zoom, pitch] of [[3840, 2160, 5.5, 45], [3840, 2160, 9.3, 60], [3840, 2160, 11, 85], [1440, 900, 11.5, 85]]) {
        const tr = make([10, 47], 0);
        tr.width = w; tr.height = h; tr.maxPitch = 85;
        tr.set([10, 47], zoom, 20, pitch);
        const tiles = tr.tileCover(0, 14, 256, true), deepest = Math.max(...tiles.map(t => t.z));
        assert.deepEqual(holes(tr, 256, 50), [], `${w}x${h} zoom ${zoom}`);
        assert.ok(tiles.length <= Math.max(160, 3 * w * h / 256 ** 2), `${tiles.length} tiles`);
        // The nearest tiles keep the level of the camera.
        assert.ok(tiles[0].z >= Math.min(14, Math.round(zoom + 1)) && tiles[0].z >= deepest - 1, `${tiles[0].key} of ${deepest}`);
    }
});

test('globe: with more tiles than the cap at a high pitch, the ground near the camera keeps the level of the camera, and the tiles do not overlap (#5791)', () => {
    let over = 0;
    for (const zoom of [10, 11, 14, 16]) for (const pitch of [70, 72, 80]) for (let bearing = 0; bearing < 360; bearing += 15) {
        const tr = make([-74.0065, 40.7085], 0), view = `zoom ${zoom}, pitch ${pitch}, bearing ${bearing}`;
        tr.width = 1000; tr.height = 600; tr.maxPitch = 85;
        tr.set([-74.0065, 40.7085], zoom, bearing, pitch);
        const tiles = tr.tileCover(0, 19, 256, true), keys = new Set(tiles.map(t => t.key));
        assert.ok(tiles.length <= 160, `${view}: ${tiles.length} tiles`);
        // (Before the fix this was one tile of level 6 at zoom 16, pitch 72 and bearing 250.)
        for (const [x, y] of [[100, 595], [500, 595], [900, 595], [500, 300]]) {
            const [lng, lat] = tr.unproject(x, y), t = tiles.find(t => Math.floor(mercX(lng) * 2 ** t.z) === t.x && Math.floor(mercY(lat) * 2 ** t.z) === t.y);
            assert.ok(t && t.z >= zoom, `${view}: ${t?.key} at ${x}, ${y}`);
        }
        for (const t of tiles) for (let d = 1; d <= t.z; d++) assert.ok(!keys.has(`${t.z - d}/${t.x >> d}/${t.y >> d}`), `${view}: ${t.key} is in another tile`);
        if (tiles.length > 100) over++;
    }
    assert.ok(over > 50, `${over} views`);
});

test('globe: each place of the ground in view has a tile, in wide and tall views at any camera (#5265), also with ground far below or above the center (#5267)', () => {
    // The view of the issue: the tile 3/4/2 was missing.
    const wide = make([38.6, 37.6], 4.98, 309);
    wide.width = 900; wide.height = 100;
    assert.deepEqual(holes(wide), []);
    // Generated views (the same ones in each run), on ground at sea level and at 3000 m.
    let seed = 1;
    const random = (lo: number, hi: number) => lo + (hi - lo) * (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
    const sizes = [[900, 100], [100, 900], [2560, 200], [160, 1600], [1200, 300], [390, 844], [1440, 900]], bad: string[] = [];
    let between = 0;
    for (let i = 0; i < 1400; i++) {
        const [w, h] = sizes[i % sizes.length], tr = make([0, 0], 0);
        tr.width = w; tr.height = h; tr.maxPitch = 85;
        if (i % 2) tr.padding = [random(0, h * 0.6), random(0, w * 0.4), random(0, h * 0.3), random(0, w * 0.3)];
        if (i % 4 > 1) { tr.elevation = 3000; tr.groundRange = [3000, 3000]; }
        tr.set([random(-180, 180), random(-85, 85)], random(0, 11.5), random(0, 360), i % 3 ? random(0, 85) : 0, i % 5 > 2 ? random(-180, 180) : 0);
        const size = i % 8 > 3 ? 256 : 512, at = holes(tr, size);
        tr.groundRange = [tr.elevation - 2000, tr.elevation + 1500];
        for (const h of tr.groundRange) at.push(...holes(tr, size, 16, h));
        if ([-700, 600].some(h => holes(tr, size, 16, tr.elevation + h).length)) between++;
        if (at.length) bad.push(`${w}x${h} ${tr.lng},${tr.lat} zoom ${tr.zoom} bearing ${tr.bearing} pitch ${tr.pitch} roll ${tr.roll} padding ${tr.padding} elevation ${tr.elevation}: ${at.length} pixels, the first at ${at[0]}`);
    }
    assert.deepEqual(bad, []);
    // (Ground at a height between those can still show a corner of one more tile.)
    assert.ok(between <= 2, `${between} views`);
});

test('globe: a center with a height of its own moves neither the ground in the cover nor the horizon (#5340, #5267, #5301)', () => {
    // (Without 3D terrain the ground is at sea level. With it, the ground is where the elevation data has it.)
    for (const [elevation, ground] of [[12000, undefined], [-400, undefined], [12000, [-430, -400]], [9000, [200, 900]]] as [number, [number, number]?][]) for (const [zoom, pitch] of [[6, 60], [9, 60], [10.5, 30]]) {
        const tr = make([35.5, 31.5], 0);
        tr.elevation = elevation;
        if (ground) { tr.heightAt = () => ground[0]; tr.groundRange = ground; }
        tr.set([35.5, 31.5], zoom, 30, pitch);
        const name = `center ${elevation} m, ground ${ground}, zoom ${zoom}, pitch ${pitch}`, near = ground ? ground[1] : 0;
        assert.equal(tr.ground, near, name);
        for (const h of ground ?? [0]) assert.deepEqual(holes(tr, 512, 16, h), [], name);
        const f = globe.frame(tr);
        assert.ok(Math.abs(f.horizon[3] + (1 + Math.min(near, 0) / 6371008.8) ** 2 / Math.hypot(...f.cam)) < 1e-15, name);
    }
    // The same camera over other ground has another horizon (the frame is kept for a camera).
    const tr = make([35.5, 31.5], 9);
    tr.elevation = -400;
    const before = globe.frame(tr).horizon[3];
    tr.heightAt = () => -400;
    assert.ok(globe.frame(tr).horizon[3] > before);
});

test('globe: a drag turns the globe so that the place stays under the pointer, and keeps the size of the planet', () => {
    const tr = make([0, 0], 2);
    const [lng, lat] = tr.unproject(500, 350);
    tr.setLocationAt(lng, lat, 450, 250);
    const [x, y] = tr.project(lng, lat);
    assert.ok(Math.hypot(x - 450, y - 250) < 0.5, `${x},${y}`);
    // The zoom changed with the latitude so that the radius of the globe in pixels is the same.
    const before = make([0, 0], 2), after = tr;
    assert.ok(Math.abs(globe.frame(before).radius - globe.frame(after).radius) < 1e-6);
    // A globe can be smaller than the view: the zoom is not raised to fill it, and a latitude is kept.
    const small = make([10, 70], -1);
    assert.deepEqual([small.zoom, small.lat], [-1, 70]);
});

test('globe: between zoom 11 and 12 the position mixes the two projections, and from 12 the map is Mercator', () => {
    const at = (zoom: number) => {
        const tr = make([10, 45], zoom, 0, 0, [11, 1, 12, 0]);
        const lng = 10 + 0.5 / 2 ** (zoom - 11), lat = 45;
        const g = tr.project(lng, lat);
        tr.globe = undefined;
        const m = tr.project(lng, lat);
        return Math.hypot(g[0] - m[0], g[1] - m[1]);
    };
    assert.ok(at(10.5) > 0.5, 'a globe at zoom 10.5 bends a point 300 px away');
    assert.ok(at(11.5) < at(10.5) && at(11.5) > 0);
    assert.equal(at(12), 0);
});

test('globe: the bounds have the edge of the globe and a pole in view, and unproject gives a longitude in -180..180', () => {
    // The numbers of MapLibre GL JS 6.17 for this view: -180, -46.81, 180, 90 (the north pole is in view).
    const tr = make([10, 30], 1.5, 0, 0, [11, 1, 12, 0]);
    assert.deepEqual(globe.bounds(tr).map(v => +v.toFixed(2)), [-180, -46.81, 180, 90]);
    const [lng, lat] = tr.unproject(400, 20);
    assert.deepEqual([+lng.toFixed(2), +lat.toFixed(2)], [-170, 73.19]);
    // Without a pole in view, the bounds are those of the edges, measured from the centre.
    const close = make([10, 30], 4, 0, 0, [11, 1, 12, 0]), [w, s, e, n] = globe.bounds(close);
    assert.ok(w > -20 && w < 10 && e > 10 && e < 40 && s > 10 && n < 45 && n > 30, `${[w, s, e, n]}`);
});

test('globe: a pan without a pointer (a fling) moves the centre along the latitude, and Mercator is as before', () => {
    const tr = make([10, 45], 3, 0, 0, [11, 1, 12, 0]);
    const [lng, lat] = tr.panned(300, 0);
    assert.ok(lng > 10 && Math.abs(lat - 45) < 1e-9, `${lng},${lat}`);
    const flat = make([10, 45], 13, 30, 0, [11, 1, 12, 0]);
    assert.deepEqual(flat.panned(120, -40), flat.unproject(flat.cx + 120, flat.cy - 40));
});

test('globe: a drag turns the globe as MapLibre GL JS 6.17 does (numbers measured with MapLibre on the same views)', () => {
    // 16 moves of the pointer, as a mouse sends them: the centre at the end, and MapLibre's centre for the same input.
    // The start is the centre of the view, or (edge) the place 60° east of the centre, near the edge of the globe.
    const run = (center: [number, number], bearing: number, edge: boolean, dx: number, dy: number) => {
        const tr = make(center, 1.5, bearing, 0, [11, 1, 12, 0]);
        const start = edge ? tr.project(center[0] + 60, center[1] > 70 ? 60 : center[1]).map(Math.round) : [400, 300];
        for (let i = 1; i <= 16; i++) {
            const x0 = start[0] + dx * (i - 1) / 16, y0 = start[1] + dy * (i - 1) / 16;
            globe.drag(tr, x0, y0, start[0] + dx * i / 16, start[1] + dy * i / 16);
            tr.constrain();
        }
        return [+tr.lng.toFixed(2), +tr.lat.toFixed(2), tr.zoom];
    };
    const cases: [[number, number], number, boolean, number, number, [number, number]][] = [
        [[10, 0], 0, false, 160, 0, [-39.07, 0]],
        [[10, 0], 45, false, 160, 0, [-27.29, 34.45]],
        [[10, 60], 0, false, 160, 0, [-31.81, 59.58]],
        [[10, 60], 45, false, 0, -160, [-14.47, 44.97]],
        // From near the edge of the globe: the pointer leaves the globe, and the drag goes on as at the centre.
        [[10, 0], 0, true, 160, 0, [-32.72, 0]],
        [[10, 60], 0, true, 160, 0, [-48.29, 53.6]],
        // Near the pole: the dial (MapLibre), and a centre that can pass 85° while the pole area fits in the view.
        [[10, 80], 0, false, 110, 110, [-10.7, 84.71]],
        [[10, 80], 45, false, 110, 110, [10, 86.8]],
    ];
    // Past 85.05° the zoom stays (MapLibre: 0.491 at the end of the last case).
    assert.ok(Math.abs(run([10, 80], 45, false, 110, 110)[2] - 0.491) < 0.005, 'the zoom changes past 85.05°');
    for (const [center, bearing, edge, dx, dy, want] of cases) {
        const got = run(center, bearing, edge, dx, dy);
        assert.ok(Math.abs(got[0] - want[0]) < 0.3 && Math.abs(got[1] - want[1]) < 0.3, `${center} b${bearing} ${edge ? 'edge' : 'centre'} by ${dx},${dy}: ${got} against ${want}`);
    }
});

test('globe: a fling far north turns the longitude at most as fast as at 60° while the globe is small (MapLibre)', () => {
    const tr = make([10, 80], 1.5, 0, 0, [11, 1, 12, 0]);
    const [lng] = tr.panned(100, 0), perPx = 360 * Math.cos(80 * Math.PI / 180) / tr.worldSize;
    assert.ok(Math.abs((lng - 10) - 100 * perPx / Math.cos(60 * Math.PI / 180)) < 1e-9, `${lng}`);
});

test('globe: a new centre without a zoom keeps the size of the globe, and the zoom changes (MapLibre GL JS 6.17: zoom -0.048 at 70°N)', () => {
    const tr = make([10, 0], 1.5, 0, 0, [11, 1, 12, 0]), size = (t: Transform) => t.worldSize / Math.cos(Math.min(Math.abs(t.lat), 85.051129) * Math.PI / 180);
    const before = size(tr);
    tr.set([10, 70]);
    assert.ok(Math.abs(tr.zoom - -0.048) < 0.001, `zoom ${tr.zoom}`);
    assert.ok(Math.abs(size(tr) / before - 1) < 1e-9, 'the globe changed its size');
    // With a zoom, the zoom is that zoom; on a Mercator map a new centre keeps the zoom.
    tr.set([10, 0], 1.5);
    assert.equal(tr.zoom, 1.5);
    const flat = make([10, 0], 1.5, 0, 0, null);
    flat.set([10, 70]);
    assert.equal(flat.zoom, 1.5);
});

test('globe: a drag over the area around a pole turns the globe there, and a centre at the pole projects (MapLibre: 85.89° after this drag)', () => {
    const tr = make([10, 64.42], 0.288, 0, 0, [11, 1, 12, 0]);
    for (let i = 1; i <= 20; i++) { globe.drag(tr, 400, 200 + 4 * (i - 1), 400, 200 + 4 * i); tr.constrain(); }
    assert.ok(Math.abs(tr.lat - 85.89) < 0.1, `lat ${tr.lat}`);
    tr.set([10, 90], -2);
    assert.ok(tr.project(10, 80).every(Number.isFinite), `${tr.project(10, 80)}`);
});

test('globe: the rays of the halo (#888) go through the place of the globe under each pixel', () => {
    const tr = make([30, 20], 2, 20, 30), m = globe.rays(tr), {cam} = globe.frame(tr);
    for (const [x, y] of [[400, 300], [330, 250], [480, 360]]) {
        const d = [0, 1, 2].map(i => m[i] * x + m[3 + i] * y + m[6 + i]), l = Math.hypot(...d), r = d.map(v => v / l);
        const b = r[0] * cam[0] + r[1] * cam[1] + r[2] * cam[2], t = -b - Math.sqrt(b * b - (cam[0] ** 2 + cam[1] ** 2 + cam[2] ** 2 - 1));
        const p = cam.map((v, i) => v + r[i] * t), lng = Math.atan2(p[0], p[2]) * 180 / Math.PI, lat = Math.asin(p[1]) * 180 / Math.PI;
        const [mx, my] = globe.toMerc(tr, x, y);
        assert.ok(Math.abs(mercX(lng) - mx) < 1e-9 && Math.abs(mercY(lat) - my) < 1e-9, `${x},${y}`);
    }
});

test('globe: frame() is kept while the view is the same and is rebuilt when any number of the view changes (#2339)', () => {
    const tr = make([10, 20], 2, 15, 30), f = globe.frame(tr);
    assert.equal(globe.frame(tr), f);
    const changes: Array<(t: typeof tr) => void> = [
        t => { t.width = 801; }, t => { t.height = 601; }, t => { t.lng += 1; }, t => { t.lat += 1; }, t => { t.zoom += 0.5; },
        t => { t.bearing += 1; }, t => { t.pitch += 1; }, t => { t.elevation = 100; },
        t => { t.roll = 10; }, t => { t.fov = 1; },
        ...[0, 1, 2, 3].map(i => (t: typeof tr) => { t.padding = t.padding.map((v, j) => j === i ? 50 : v) as typeof t.padding; }),
    ];
    for (const change of changes) {
        const other = make([10, 20], 2, 15, 30), g = globe.frame(other);
        change(other);
        assert.notEqual(globe.frame(other), g, String(change));
        // The frame is that of a new map with the same view (#5264).
        const fresh = make([10, 20], 2, 15, 30);
        change(fresh);
        assert.deepEqual(globe.frame(other), globe.frame(fresh), String(change));
    }
    // Two transforms keep their own frames.
    assert.notEqual(globe.frame(make([10, 20], 2, 15, 30)), f);
});

test('globe: the cells of the tiles of the background are small beside the height of the camera, in few tiles (#5223)', () => {
    for (const lat of [0, 47.3769, 84]) for (const zoom of [6, 8, 12, 16, 20]) for (const pitch of [0, 60, 85]) {
        const tr = make([8.5417, lat], zoom, 0, pitch), f = globe.frame(tr), height = Math.hypot(...f.cam) - 1, tiles = globe.gridTiles(tr);
        // (How far the middle of the diagonal of the largest cell lies under the sphere, in radii.)
        const under = Math.max(...tiles.map(({z, x, y}) => {
            const n = 32 * 2 ** z, a = globe.sphere(x * 32 / n, y * 32 / n), b = globe.sphere((x * 32 + 1) / n, (y * 32 + 1) / n);
            return 1 - Math.hypot(a[0] + b[0], a[1] + b[1], a[2] + b[2]) / 2;
        }));
        assert.ok(under < height * 0.05, `lat ${lat}, zoom ${zoom}, pitch ${pitch}: a cell lies ${under / height} of the height of the camera under the sphere`);
        assert.ok(tiles.length <= 40, `lat ${lat}, zoom ${zoom}, pitch ${pitch}: ${tiles.length} tiles`);
    }
});

test('globe: a center in the air goes down to the ground and the camera stays, also near a pole and in the mix with Mercator (#5340)', () => {
    for (const [lat, zoom, pitch, height, near] of [[45, 9, 60, 12000, 0.01], [0, 4, 60, 400000, 0.01], [-89.9, 8, 60, 12000, 0.01], [45, 9, 0, 12000, 0.01], [45, 11.5, 60, 3000, 0.5], [45, 11.8, 60, 12000, 2.5]]) {
        const tr = make([10, lat], zoom, 40, pitch, [11, 1, 12, 0]);
        tr.maxPitch = 85;
        tr.elevation = height;
        // (Places on the ground, at sea level, as the raised center shows them.)
        const at = [[400, 300], [100, 350], [700, 500], [300, 200]].map(([x, y]) => tr.unproject(x, y)), before = at.map(p => tr.project(...p));
        globe.land(tr, ...tr.unproject(tr.cx, tr.cy), 0);
        assert.equal(tr.elevation, 0);
        at.forEach((p, i) => { const [x, y] = tr.project(...p), off = Math.hypot(x - before[i][0], y - before[i][1]); assert.ok(off < near, `${lat} ${zoom}: ${off} px`); });
    }
    // The pitch does not go above `maxPitch` (60). A point at 12,000 m then moves by less than a pixel, and the ground under the center of the screen stays.
    const tr = make([10, 45], 9, 40, 60), point = () => globe.toScreen(tr, mercX(10), mercY(45), 12000, [0, 0, 1]);
    tr.elevation = 12000;
    const [x, y] = point(), at = tr.unproject(tr.cx, tr.cy);
    globe.land(tr, ...at, 0);
    const [x1, y1] = point(), [cx, cy] = tr.project(...at);
    assert.equal(tr.pitch, 60);
    assert.ok(Math.hypot(cx - tr.cx, cy - tr.cy) < 0.01 && Math.hypot(x1 - x, y1 - y) < 1, `${cx},${cy} ${Math.hypot(x1 - x, y1 - y)} px`);
});

test('globe: it keeps the tiles of a camera until the camera or the height of the ground in view changes (#6014)', () => {
    const tr = new Transform(); tr.width = 800; tr.height = 600; tr.globe = globe; tr.globeStops = [0, 1]; tr.set([10, 40], 4.5, 20, 60);
    const a = tr.tileCover(0, 14), kept = globe.frame(tr).covers!, expected = structuredClone(a);
    assert.equal(kept.size, 1);
    // (A caller can write to the tiles that it gets.)
    a[0].x = -1; a.length = 1;
    assert.deepEqual(tr.tileCover(0, 14), expected);
    assert.equal(kept.size, 1, 'the second call takes the kept answer');
    tr.tileCover(0, 6, 256, true);
    assert.equal(kept.size, 2, 'another source has its own answer');
    tr.groundRange = [0, 8000];
    tr.tileCover(0, 14);
    assert.equal(globe.frame(tr).covers!.size, 3, 'so has other ground in view');
    tr.set([10, 40], 5.5, 20, 60); tr.groundRange = undefined;
    assert.notDeepEqual(tr.tileCover(0, 14), expected, 'another camera has other tiles');
});
