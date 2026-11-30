// The flat projections that the map draws from Mercator tiles (src/reproject.ts, a prototype): the functions of the
// camera on the page, which must agree with the GLSL of the same file.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform, flatName, globeStops} from '../../src/geo.ts';
import {PROJECTIONS, of} from '../../src/reproject.ts';

const names = Object.keys(PROJECTIONS);
const transform = (name: string, center: [number, number], zoom: number, bearing = 0, pitch = 0) => {
    const tr = new Transform();
    tr.width = 1000; tr.height = 640; tr.globeStops = globeStops(name); tr.globe = of(name) as unknown as Transform['globe'];
    tr.set(center, zoom, bearing, pitch);
    return tr;
};

test('reproject: the names of the flat projections are those that the style reads, and each draws by the path of the globe', () => {
    for (const name of names) { assert.equal(flatName(name), name); assert.deepEqual(globeStops(name), [11, 1, 12, 0]); }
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
                if (Math.abs(lat) > 85) continue;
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
        const tr = transform(name, [10, 48], 6), b = tr.globe!.bounds(tr);
        assert.ok(b[0] < 10 && b[2] > 10 && b[1] < 48 && b[3] > 48 && b[2] - b[0] < 40, `the bounds are ${b}`);
    });
}
