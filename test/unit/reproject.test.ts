// The flat projections that the map draws from Mercator tiles (src/geo/reproject.ts, a prototype): the functions of the
// camera on the page, which must agree with the GLSL of the same file.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {flatName, flatY, flats, globeStops, mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {PROJECTIONS, of as builtIn} from '../../src/geo/reproject.ts';
import {addProjection} from '../../src/page/projection-stubs.ts';
import {MOLLWEIDE} from '../fixtures/mollweide.mjs';

// (A projection of addProjection without a tile grid runs each test of the built-in ones: Mollweide in meters, with its
// own inverse. The code of projections loads on demand.)
addProjection(MOLLWEIDE);
for (let i = 0; i < 100 && !flats.has(MOLLWEIDE.name); i++) await new Promise(r => setTimeout(r, 10));
const names = [...Object.keys(PROJECTIONS), MOLLWEIDE.name];
const of = (name: string) => builtIn(name, PROJECTIONS[name] ?? flats.get(name));
const transform = (name: string, center: [number, number], zoom: number, bearing = 0, pitch = 0) => {
    const tr = new Transform();
    tr.width = 1000; tr.height = 640; tr.globeStops = globeStops(name); tr.globe = of(name) as unknown as Transform['globe'];
    tr.set(center, zoom, bearing, pitch);
    return tr;
};

test('reproject: the names of the flat projections are those that the style reads, and each draws by the path of the globe', () => {
    for (const name of names) { assert.equal(flatName(name), name); assert.deepEqual(globeStops(name), [4, 1, 8, 0]); }
    assert.deepEqual(globeStops('globe'), [11, 1, 12, 0]);
    // An expression on the zoom has the name of its flat projection, and its stops say where the map turns into Mercator.
    const wide = ['interpolate', ['linear'], ['zoom'], 4, 'equal-earth', 8, 'mercator'];
    assert.equal(flatName(wide), 'equal-earth');
    assert.deepEqual(globeStops(wide), [4, 1, 8, 0]);
    assert.equal(flatName(['interpolate', ['linear'], ['zoom'], 10, 'vertical-perspective', 12, 'mercator']), undefined);
    assert.equal(flatName('globe'), undefined);
    assert.equal(flatName('mercator'), undefined);
});

test('reproject: Equal Earth has the values of its paper, and the GLSL has the coefficients of the code', () => {
    const {f, glsl} = PROJECTIONS['equal-earth'];
    // (The corner of the world, worked out by hand from the formulas with θ = π / 3 at the pole, and a point of the
    // equator: x = 2 √3 λ / (3 A1) there.)
    const corner = f(Math.PI, Math.PI / 2);
    assert.ok(Math.abs(corner[0] - 1.60359) < 1e-4 && Math.abs(corner[1] - 1.31736) < 1e-4, `the corner of the world is at ${corner}`);
    assert.ok(Math.abs(f(1, 0)[0] - 2 * Math.sqrt(3) / (3 * 1.340264)) < 1e-12);
    // The area of a cell on the plane is its area on the sphere: the projection is equal-area.
    for (const p of [0, 0.5, 1, 1.4]) {
        const h = 1e-5, a = f(0.3, p), b = f(0.3 + h, p), c = f(0.3, p + h);
        const area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / (h * h);
        assert.ok(Math.abs(area - Math.cos(p)) < 1e-4, `at the latitude ${p} a cell has ${area} of its area ${Math.cos(p)}`);
    }
    for (const k of [1.340264, -0.081106, 0.000893, 0.003796, 3 * -0.081106, 7 * 0.000893, 9 * 0.003796, Math.sqrt(3) / 2]) assert.ok(glsl.includes(String(k)), `the GLSL has no ${k}`);
    assert.doesNotMatch(glsl, /\be[-+]?\d/, 'a number of the GLSL is in a form that GLSL may not read');
});

for (const name of names) {
    test(`reproject ${name}: a position goes to the screen and back`, () => {
        for (const [center, zoom, bearing, pitch] of [[[20, 30], 1.5, 0, 0], [[160, -20], 1.2, 0, 0], [[-100, 55], 4, 30, 40], [[139.7, 35.7], 9, 0, 0]] as [[number, number], number, number, number][]) {
            const tr = transform(name, center, zoom, bearing, pitch);
            for (const [dx, dy] of [[0, 0], [-200, 100], [300, -150], [450, 250]]) {
                const [lng, lat] = tr.unproject(tr.cx + dx, tr.cy + dy), [x, y] = tr.project(lng, Math.max(-85, Math.min(85, lat)));
                // (At 160, -20 and zoom 1.2, the point 450, 250 is below the outline of Mollweide. Its inverse gives the
                // place of the edge on the line to the image of 0, 0, at about 70° S, and not the pole, as Newton's method
                // of the built-in projections does: see the test of the inverse in add-projection-flat.test.ts.)
                if (Math.abs(lat) > 85 || name === MOLLWEIDE.name && zoom === 1.2 && dx === 450) continue;
                assert.ok(Math.hypot(x - tr.cx - dx, y - tr.cy - dy) < 1e-3, `${name} at ${center}, zoom ${zoom}: the point ${dx},${dy} comes back at ${x - tr.cx},${y - tr.cy}`);
            }
            // The center of the view is the center of the map, and north is up there.
            const [cx, cy] = tr.project(center[0], center[1]);
            assert.ok(Math.hypot(cx - tr.cx, cy - tr.cy) < 1e-6);
        }
    });

    test(`reproject ${name}: the meridian opposite the center is the edge of the world on both sides`, () => {
        const tr = transform(name, [100, 0], 0.5);
        const west = tr.project(-80 + 1e-6, 0), east = tr.project(-80 - 1e-6, 0);
        assert.ok(west[0] < tr.cx && east[0] > tr.cx && Math.abs(tr.cx - west[0] - (east[0] - tr.cx)) < 1e-3, `the edges are at ${west[0]} and ${east[0]} around ${tr.cx}`);
    });

    test(`reproject ${name}: a drag and a zoom around a point keep the place under the pointer`, () => {
        const tr = transform(name, [20, 30], 1.5);
        const [lng, lat] = tr.unproject(700, 200);
        tr.globe!.drag(tr, 700, 200, 420, 390);
        let [x, y] = tr.project(lng, lat);
        assert.ok(Math.hypot(x - 420, y - 390) < 0.01, `after the drag the place is at ${x},${y}`);
        tr.zoom += 1.7;
        tr.setLocationAt(lng, lat, 420, 390);
        [x, y] = tr.project(lng, lat);
        assert.ok(Math.hypot(x - 420, y - 390) < 0.01, `after the zoom the place is at ${x},${y}`);
    });

    test(`reproject ${name}: in the change to Mercator (zoom 4 to 8), a point of the screen and a drag agree with what is drawn`, () => {
        const tr = transform(name, [10, 48], 6);
        assert.ok(tr.globeness > 0 && tr.globeness < 1);
        for (const [px, py] of [[100, 100], [900, 500], [500, 320]]) {
            const [lng, lat] = tr.unproject(px, py), [x, y] = tr.project(lng, lat);
            assert.ok(Math.hypot(x - px, y - py) < 0.01, `the point ${px},${py} comes back at ${x},${y}`);
        }
        const [lng, lat] = tr.unproject(150, 120);
        tr.globe!.drag(tr, 150, 120, 200, 145);
        const [x, y] = tr.project(lng, lat);
        assert.ok(Math.hypot(x - 200, y - 145) < 0.01, `after the drag the place is at ${x},${y}`);
    });

    test(`reproject ${name}: a drag that starts outside the world, or on the rows to the poles, moves the map by the drag`, () => {
        // (The world is about 450 pixels wide at zoom 0.5: the point 500, 20 is above it.)
        const out = transform(name, [10, 0], 0.5);
        out.globe!.drag(out, 500, 20, 560, 20);
        assert.ok(Math.abs(out.lat) < 1 && out.lng < 10 && out.lng > -90 && Math.abs(out.zoom - 0.5) < 0.01, `the view is now ${out.lng},${out.lat} at zoom ${out.zoom}`);
        // A place past the latitudes of Mercator stays under the pointer along a drag to the east.
        const tr = transform(name, [0, 70], 2), top = tr.project(0, 85)[1] - 4;
        const [lng, lat] = tr.unproject(500, top);
        assert.ok(lat > 85.1, `the point is at the latitude ${lat}`);
        const lat0 = tr.lat;
        for (let i = 0; i < 20; i++) tr.globe!.drag(tr, 500 + i * 3, top, 503 + i * 3, top);
        assert.ok(Math.abs(tr.lat - lat0) < 0.5, `the center moved from the latitude ${lat0} to ${tr.lat}`);
        assert.ok(Math.abs(((tr.unproject(560, top)[0] - lng) % 360 + 540) % 360 - 180) < 0.5, 'the place left the pointer');
    });

    test(`reproject ${name}: the view stays on the world as on Mercator, and the world keeps its size (#2815, #2816)`, () => {
        for (const p of [0, 0.3, 1, 1.5]) assert.ok(Math.abs(flatY(name, p * 180 / Math.PI) - (PROJECTIONS[name] ?? flats.get(name)!).f(0, p)[1]) < 1e-12);
        const make = (center: [number, number], zoom: number) => {
            const tr = new Transform();
            tr.width = 390; tr.height = 700; tr.minZoom = -2; tr.globeStops = globeStops(name); tr.flat = name; tr.globe = of(name) as unknown as Transform['globe'];
            tr.set(center, zoom);
            return tr;
        };
        // The radius of the sphere in pixels, which `frame` of reproject.ts takes.
        const radius = (tr: Transform) => tr.worldSize / (2 * Math.PI * Math.cos(tr.lat * Math.PI / 180));
        // A world less tall than the view has the center at the equator, with the zoom that is passed, and a drag down
        // leaves the zoom (it went to -2).
        const low = make([10, 30], 0), r0 = radius(low);
        assert.equal(low.lat, 0);
        assert.ok(low.zoom === 0 && Math.abs(r0 - 512 / (2 * Math.PI)) < 1e-6, `the radius is ${r0}`);
        for (let i = 0; i < 10; i++) { low.globe!.drag(low, 195, 240 + i * 20, 195, 260 + i * 20); low.constrain(); }
        assert.ok(low.lat === 0 && Math.abs(radius(low) - r0) < 1e-6, `after the drag the view is at ${low.lat} with a radius of ${radius(low)}`);
        // At minZoom the world is that of the equator, wherever the center was.
        for (const lat of [0, 60, -80]) { const tr = make([10, lat], -5); assert.ok(tr.zoom === -2 && tr.lat === 0, `from ${lat}: ${tr.zoom}, ${tr.lat}`); }
        // A world taller than the view: the top of the world stops at the top of the view, with the size of the world kept.
        const tall = make([10, 20], 3), r1 = radius(tall);
        for (let i = 0; i < 40; i++) { tall.globe!.drag(tall, 195, 200, 195, 260); tall.constrain(); }
        const room = flatY(name, 90) - tall.height / 2 / radius(tall);
        assert.ok(tall.lat > 20 && Math.abs(flatY(name, tall.lat) - room) < 1e-6 && Math.abs(radius(tall) / r1 - 1) < 1e-6, `the view is at ${tall.lat}, zoom ${tall.zoom}`);
    });

    test(`reproject ${name}: a drag of 200 px in one move ends as the same drag in ten moves, also past the edge of the world (#2819)`, () => {
        const make = (zoom: number) => {
            const tr = new Transform();
            tr.width = 600; tr.height = 600; tr.globeStops = globeStops(name); tr.flat = name; tr.globe = of(name) as unknown as Transform['globe'];
            tr.set([10, 30], zoom);
            return tr;
        };
        // At zoom 4 the place under the pointer follows it. At zoom 0 the world is less tall than the view, so the center
        // stays at the equator: the drag moves the map along the equator, and the place ends within 5 px of where ten
        // moves put it, near the x of the pointer (a meridian bends, so not on it). A move that the place could not follow
        // whole left the center where it was.
        for (const [zoom, x1, y1] of [[4, 441, 159], [4, 300, 500], [0, 441, 441], [0, 159, 159]]) {
            const one = make(zoom), ten = make(zoom), [lng, lat] = one.unproject(300, 300);
            one.globe!.drag(one, 300, 300, x1, y1); one.constrain();
            for (let i = 0; i < 10; i++) { ten.globe!.drag(ten, 300 + (x1 - 300) * i / 10, 300 + (y1 - 300) * i / 10, 300 + (x1 - 300) * (i + 1) / 10, 300 + (y1 - 300) * (i + 1) / 10); ten.constrain(); }
            const [x, y] = one.project(lng, lat), [tx, ty] = ten.project(lng, lat);
            assert.ok(Math.hypot(x - tx, y - ty) < 5 && Math.abs(x - x1) < 30 && (zoom === 0 || Math.hypot(x - x1, y - y1) < 3), `at zoom ${zoom}, a drag to ${x1},${y1} puts the place at ${x},${y} in one move and at ${tx},${ty} in ten`);
            assert.ok(Math.abs(one.lng - ten.lng) < 3 && Math.abs(one.lat - ten.lat) < 0.5, `at zoom ${zoom} one move ends at ${one.lng},${one.lat} and ten at ${ten.lng},${ten.lat}`);
        }
    });

    test(`reproject ${name}: without copies of the world, the tiles still cover each longitude`, () => {
        const tr = transform(name, [90, 10], 0.3);
        tr.worldCopies = false;
        const tiles = tr.tileCover(0, 14, 512);
        let degrees = 0;
        for (const t of tiles) { const n = 2 ** t.z, west = (t.x / n + t.w) * 360 - 180 - 90; if (t.y === 0) degrees += Math.min(west + 360 / n, 180) - Math.max(west, -180); }
        assert.ok(Math.abs(degrees - 360) < 1e-9, `the top row of tiles has ${degrees} degrees`);
    });

    test(`reproject ${name}: the tiles of a view of the whole world cover each longitude once`, () => {
        for (const lng of [0, 37, 160, -179]) {
            const tr = transform(name, [lng, 10], 0.3), tiles = tr.tileCover(0, 14, 512);
            assert.ok(tiles.length > 0 && tiles.length <= 40, `${tiles.length} tiles`);
            // The degrees of each row of tiles that lie within half a turn of the center add up to a whole turn.
            const rows = new Map<string, number>();
            for (const t of tiles) {
                const n = 2 ** t.z, west = (t.x / n + t.w) * 360 - 180 - lng, part = Math.min(west + 360 / n, 180) - Math.max(west, -180);
                assert.ok(part > 0, `the copy ${t.key} in the world ${t.w} is outside the world of the center`);
                for (let y = t.y * 2 ** (4 - t.z); y < (t.y + 1) * 2 ** (4 - t.z); y++) rows.set(String(y), (rows.get(String(y)) ?? 0) + part);
            }
            assert.equal(rows.size, 16, 'a row of the world has no tile');
            for (const [y, sum] of rows) assert.ok(Math.abs(sum - 360) < 1e-9, `the row ${y} of zoom 4 has ${sum} degrees, center ${lng}`);
        }
    });

    test(`reproject ${name}: the bounds of a view of the whole world are the world, and a zoomed view has the center inside`, () => {
        const world = transform(name, [50, 0], 0.3).globe!.bounds(transform(name, [50, 0], 0.3));
        assert.ok(Math.abs(world[0] + 130) < 1e-6 && Math.abs(world[2] - 230) < 1e-6 && world[1] < -89 && world[3] > 89, `the bounds are ${world}`);
        const tr = transform(name, [10, 48], 3.5), b = tr.globe!.bounds(tr);
        assert.ok(b[0] < 10 && b[2] > 10 && b[1] < 48 && b[3] > 48 && b[2] - b[0] < 80, `the bounds are ${b}`);
    });
}

test('reproject: a very large view has a tile for each place of the ground, and their count is bounded (#5266)', () => {
    for (const name of ['equal-earth', 'equirectangular']) for (const [zoom, pitch] of [[5.45, 0], [5.45, 50]]) {
        const tr = transform(name, [0, 0], 0);
        tr.width = 3840; tr.height = 2160;
        tr.set([10, 40], zoom, 0, pitch);
        const tiles = tr.tileCover(0, 14, 256, true), keys = new Set(tiles.map(t => t.key)), missing: string[] = [];
        assert.ok(tiles.length > 160 && tiles.length <= 3 * 3840 * 2160 / 256 ** 2, `${name}: ${tiles.length} tiles`);
        for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
            const x = tr.width * i / 24, y = tr.height * j / 24, [lng, lat] = tr.unproject(x, y), [px, py] = tr.project(lng, lat);
            // (A pixel outside the world gives a place that is drawn elsewhere.)
            if (Math.hypot(px - x, py - y) > 0.5 || Math.abs(lat) > 85) continue;
            let z = 0;
            while (z <= 14 && !keys.has(`${z}/${Math.floor(mercX(lng) * 2 ** z)}/${Math.floor(mercY(lat) * 2 ** z)}`)) z++;
            if (z > 14) missing.push(`${x},${y}`);
        }
        assert.deepEqual(missing, [], `${name}, pitch ${pitch}`);
    }
});
