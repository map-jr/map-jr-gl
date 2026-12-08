// fill-extrusion-roof-shape, -direction and -height (#3814): the faces of each shape over a rectangle of 400 × 200 units
// of the tile, at one unit a meter, against the method and the constants of the draft of MapLibre GL JS (maplibre/maplibre-gl-js#9213).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import earcut from 'earcut';
import {frame, roof, ROOF_SHAPES, whole, type RoofMesh} from '../../src/tiles/roof-shapes.ts';

// (A ring along x, 400 long and 200 wide, closed.)
const rect = [1000, 1000, 1400, 1000, 1400, 1200, 1000, 1200, 1000, 1000];
const build = (shape: string, height = 50, direction = NaN, coords = rect, bounds = [0, coords.length / 2]) =>
    roof(coords, bounds, ROOF_SHAPES.indexOf(shape), height, direction, 1, (d, h) => earcut(d, h));
const tri = (m: RoofMesh, i: number) => [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => m.v.slice(k * 5, k * 5 + 5));
/** The part of the roof height at (x, y), from the face triangle that covers it, in thousandths. */
const at = (m: RoofMesh, x: number, y: number) => {
    for (let i = 0; i < m.idx.length; i += 3) {
        const [p, q, r] = tri(m, i), d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
        if (!d) continue;
        const a = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / d, b = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / d, c = 1 - a - b;
        if (a >= -1e-9 && b >= -1e-9 && c >= -1e-9) return Math.round((a * p[2] + b * q[2] + c * r[2]) * 1000);
    }
    return undefined;
};
const area = (m: RoofMesh) => {
    let a = 0;
    for (let i = 0; i < m.idx.length; i += 3) { const [p, q, r] = tri(m, i); a += Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2; }
    return a;
};

test('each shape covers the footprint, keeps its parts between 0 and 1, and reaches 1', () => {
    for (const shape of ROOF_SHAPES.slice(1)) {
        const m = build(shape)!, parts = m.v.filter((_, i) => i % 5 === 2);
        assert.ok(Math.abs(area(m) - 80000) < 1, `${shape}: the faces cover ${area(m)} of 80000`);
        assert.ok(parts.every(f => f >= 0 && f <= 1), shape);
        // (A skillion rises over the whole width, from 0 to 1; a dome reaches 1 at its pole.)
        assert.ok(Math.abs(Math.max(...parts) - 1) < 1e-9, `${shape}: the top is ${Math.max(...parts)}`);
    }
});

test('the planes and the constants of each shape, as in the draft', () => {
    // [shape, at the middle of a long side, at the middle of a short side, at the center, at the quarter of the width
    // from a long side on the middle line across]
    const cases: [string, number, number, number, number][] = [
        ['gabled', 0, 1000, 1000, 500],
        ['hipped', 0, 0, 1000, 500],
        // (Half hipped: the ends start at half the height; a frame twice as long as wide has the peak at 1.)
        ['half_hipped', 0, 500, 1000, 500],
        ['pyramidal', 0, 0, 1000, 500],
        // (Mansard: the break at 0.75 of the height, 0.3 of the shorter half side in; 50 of 100 is above the break.)
        ['mansard', 0, 0, 1000, 75 * 10 + Math.round(250 * (50 - 30) / 70)],
        // (Gambrel: the break at 0.6, 0.35 of the half width in.)
        ['gambrel', 0, 1000, 1000, 600 + Math.round(400 * 15 / 65)],
        // (Round: 12 chords of a half circle; at the quarter, the chord between 60 and 90 degrees from the side.)
        ['round', 0, 1000, 1000, 0],
    ];
    for (const [shape, side, end, center, quarter] of cases) {
        const m = build(shape)!;
        assert.equal(at(m, 1200, 1100), center, `${shape}: the center`);
        assert.equal(at(m, 1200, 1000), side, `${shape}: the middle of a long side`);
        assert.equal(at(m, 1000, 1100), end, `${shape}: the middle of a short side`);
        if (quarter) assert.equal(at(m, 1200, 1050), quarter, `${shape}: the quarter`);
    }
    // Round: each chord of 15 degrees meets the circle at its ends (sin 60 at cos 60, sin 75 at cos 75).
    const r = build('round')!, s60 = Math.sin(Math.PI / 3), c60 = 100 * Math.cos(Math.PI / 3);
    assert.equal(at(r, 1200, 1100 - c60), Math.round(s60 * 1000));
    const c75 = 100 * Math.cos(Math.PI * 5 / 12);
    assert.equal(at(r, 1200, 1100 - c75), Math.round(Math.sin(Math.PI * 5 / 12) * 1000));
});

test('skillion and saltbox slope down toward the bearing of fill-extrusion-roof-direction', () => {
    // (Bearing 180 is south, +y in the tile: the main slope falls from y 1000 to y 1200.)
    const south = build('skillion', 50, 180)!, north = build('skillion', 50, 0)!;
    assert.deepEqual([at(south, 1200, 1000), at(south, 1200, 1200)], [1000, 0]);
    assert.deepEqual([at(north, 1200, 1000), at(north, 1200, 1200)], [0, 1000]);
    // A saltbox has its ridge a third of the half width behind the center: the main (long) slope faces the direction.
    const salt = build('saltbox', 50, 180)!;
    assert.equal(at(salt, 1200, 1100 - 100 / 3), 1000);
    assert.equal(at(salt, 1200, 1100), 750);
});

test('the frame: the rectangle of the least area around the hull, and the direction as the bearing of the main slope', () => {
    // A rhombus turned by 30 degrees: the ridge runs along its long side, whatever the order of its points.
    const t = Math.PI / 6, pts = [[0, 0], [300, 0], [300, 100], [0, 100]].map(([x, y]) => [1000 + x * Math.cos(t) - y * Math.sin(t), 1000 + x * Math.sin(t) + y * Math.cos(t)]);
    const f = frame(pts.flat(), 4, NaN);
    assert.ok(Math.abs(Math.abs(f[2] * Math.cos(t) + f[3] * Math.sin(t)) - 1) < 1e-9, `the ridge along ${f[2]}, ${f[3]}`);
    assert.ok(Math.abs(f[4] - 150) < 1e-6 && Math.abs(f[5] - 50) < 1e-6);
    // Bearing 90 (east): the main slope faces +x, so the ridge runs along y and the half width is half of 400.
    const e = frame(rect, 5, 90);
    assert.ok(Math.abs(e[3]) === 1 && Math.abs(e[5] - 200) < 1e-6);
});

test('the default roof height follows the pitch of the shape and its run (resolveRoofHeight)', () => {
    // [shape, run in meters, pitch in degrees]: a skillion over the width, the shapes that slope across over the half
    // width, the others over the shorter half side.
    for (const [shape, run, pitch] of [['skillion', 200, 15], ['gabled', 100, 30], ['hipped', 100, 30], ['round', 100, 30], ['mansard', 100, 45], ['gambrel', 100, 45], ['dome', 100, 45]] as const)
        assert.ok(Math.abs(build(shape, NaN)!.height - run * Math.tan(pitch * Math.PI / 180)) < 1e-6, shape);
    assert.equal(build('gabled', 7)!.height, 7);
    assert.equal(build('gabled', 0), null);
});

test('the normals scale with the roof height, the dome falls back to pyramidal, and the limit of vertices gives a flat roof', () => {
    // A gabled slope rises by 1 over 100 m: at a roof height of 1 m its normal is (0, ±0.01, 1).
    const g = build('gabled')!, ns = new Set<string>();
    for (let i = 0; i < g.v.length; i += 5) ns.add(`${g.v[i + 3].toFixed(4)},${g.v[i + 4].toFixed(4)}`);
    assert.deepEqual([...ns].map(s => s.replace('-0.0000', '0.0000')).sort(), ['0.0000,-0.0100', '0.0000,0.0100']);
    // A dome over a ring that is star-shaped around its center has rings of 8 and a pole at 1; a ring that is not
    // (a U) gets the planes of a pyramid.
    const d = build('dome')!;
    assert.equal(d.v.length / 5, 8 * 4 + 1);
    const U = [0, 0, 300, 0, 300, 300, 200, 300, 200, 50, 100, 50, 100, 300, 0, 300, 0, 0].map(c => c + 1000);
    assert.ok(Math.abs(area(build('dome', 20, NaN, U)!) - 300 * 300 + 100 * 250) < 1);
    const big: number[] = [];
    for (let i = 0; i <= 10001; i++) { const a = i / 10001 * 2 * Math.PI; big.push(2000 + 500 * Math.cos(a), 2000 + 500 * Math.sin(a)); }
    assert.equal(build('hipped', 20, NaN, big), null);
});

test('a piece that the tile cut has no shared frame: a flat roof at half of a roof height that the style sets (CLIPPED_CAP_FRACTION)', () => {
    // (The ring runs past the edge of the tile at x 4096 + 64, where the tile cut it.)
    const cut = [3900, 1000, 4160, 1000, 4160, 1200, 3900, 1200, 3900, 1000];
    assert.equal(whole(cut, 5), false);
    assert.equal(whole(rect, 5), true);
    // (A ring that reaches 40 units past the edge is whole in both tiles; one that starts 200 units before it and ends past it is not.)
    assert.equal(whole([4000, 1000, 4130, 1000, 4130, 1200, 4000, 1200, 4000, 1000], 5), false);
    assert.equal(whole([4080, 1000, 4130, 1000, 4130, 1200, 4080, 1200, 4080, 1000], 5), true);
    const m = build('gabled', 8, NaN, cut)!;
    assert.ok(m.v.filter((_, i) => i % 5 === 2).every(f => f === 0.5));
    assert.deepEqual(m.wall(3900, 1000, 4160, 1000), [0, 0.5, 1, 0.5]);
    assert.equal(build('gabled', NaN, NaN, cut), null);
});

test('the walls follow the roof: a gable wall has a stop at the ridge, and an eave wall stays at 0', () => {
    const m = build('gabled')!;
    assert.deepEqual(m.wall(1400, 1000, 1400, 1200).map(n => Math.round(n * 1000) / 1000), [0, 0, 0.5, 1, 1, 0]);
    assert.deepEqual(m.wall(1000, 1000, 1400, 1000), [0, 0, 1, 0]);
});

test('each shape covers an L-shaped footprint and a footprint with a hole, with no gap and nothing outside', () => {
    // (L: 400 × 400 with a quarter of 200 × 200 cut away, so 120000. The hole: 400 × 400 with 100 × 100 cut away, so 150000.)
    const L = [1000, 1000, 1400, 1000, 1400, 1200, 1200, 1200, 1200, 1400, 1000, 1400, 1000, 1000];
    const holed = [1000, 1000, 1400, 1000, 1400, 1400, 1000, 1400, 1000, 1000, 1150, 1150, 1150, 1250, 1250, 1250, 1250, 1150, 1150, 1150];
    const inside = (x: number, y: number, rings: number[][]) => rings.reduce((n, r) => { for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) n++; return n; }, 0) % 2 === 1;
    for (const [name, coords, bounds, want, rings] of [['L', L, [0, 7], 120000, [L]], ['hole', holed, [0, 5, 10], 150000, [holed.slice(0, 10), holed.slice(10)]]] as const) {
        for (const shape of ROOF_SHAPES.slice(1)) {
            const m = build(shape, 50, NaN, coords, [...bounds])!;
            assert.ok(Math.abs(area(m) - want) < 1, `${name} ${shape}: the faces cover ${area(m)} of ${want}`);
            for (let i = 0; i < m.idx.length; i += 3) {
                const t = tri(m, i);
                if (Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) < 1e-3) continue;
                const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
                assert.ok(inside(cx, cy, rings as number[][]), `${name} ${shape}: a face stands outside the footprint at ${cx}, ${cy}`);
            }
        }
    }
});
