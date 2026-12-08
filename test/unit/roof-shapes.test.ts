// fill-extrusion-roof-shape, -direction and -height (#3814): the faces of each shape over a rectangle of 400 × 200 units
// of the tile, at one unit a meter, on walls of 10 m.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import earcut from 'earcut';
import {roof, ROOF_SHAPES} from '../../src/tiles/roof-shapes.ts';

// (A ring along x, 400 long and 200 wide, closed.)
const rect = [1000, 1000, 1400, 1000, 1400, 1200, 1000, 1200, 1000, 1000];
const WALL = 1000;
const build = (shape: string, height = 50, direction = NaN, coords = rect) =>
    roof(coords, [0, coords.length / 2], ROOF_SHAPES.indexOf(shape), height, direction, 1, 10, (d, h) => earcut(d, h), (facing, z, high) => WALL + (high ? 8 : 0) + z)!;
/** The vertices of the roof faces (x, y, z, face) and of the gable walls. */
const split = (m: {v: number[]}) => {
    const faces: number[][] = [], walls: number[][] = [];
    for (let i = 0; i < m.v.length; i += 4) (m.v[i + 3] < 0 ? faces : walls).push(m.v.slice(i, i + 4));
    return {faces, walls};
};
/** The height of the roof above the walls at (x, y), from the face triangle that covers it. */
const at = (m: {v: number[]; idx: number[]}, x: number, y: number) => {
    for (let i = 0; i < m.idx.length; i += 3) {
        const [p, q, r] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => m.v.slice(k * 4, k * 4 + 4));
        if (p[3] >= 0) continue;
        const d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
        if (!d) continue;
        const a = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / d, b = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / d, c = 1 - a - b;
        if (a >= -1e-9 && b >= -1e-9 && c >= -1e-9) return Math.round((a * p[2] + b * q[2] + c * r[2] - 10) * 1000) / 1000;
    }
    return undefined;
};
const area = (m: {v: number[]; idx: number[]}) => {
    let a = 0;
    for (let i = 0; i < m.idx.length; i += 3) {
        const [p, q, r] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => m.v.slice(k * 4, k * 4 + 4));
        if (p[3] < 0) a += Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
    }
    return a;
};

test('each shape covers the footprint, stays between the walls and the roof height, and reaches the height', () => {
    for (const shape of ROOF_SHAPES.slice(1)) {
        const m = build(shape), {faces} = split(m);
        assert.ok(Math.abs(area(m) - 80000) < 1, `${shape}: the faces cover ${area(m)} of 80000`);
        for (const [, , z] of faces) assert.ok(z >= 10 - 1e-6 && z <= 60 + 1e-6, `${shape}: z ${z}`);
        assert.ok(Math.abs(Math.max(...faces.map(v => v[2])) - 60) < 1e-6, `${shape}: the top is ${Math.max(...faces.map(v => v[2]))}`);
    }
});

test('the ridge, the apex and the gable walls of each shape', () => {
    // [shape, height at the middle of the long sides, at the middle of the short sides, at the center, gable walls]
    const cases: [string, number, number, number, boolean][] = [
        ['gabled', 0, 50, 50, true],
        ['hipped', 0, 0, 50, false],
        ['half_hipped', 0, 25, 50, true],
        ['pyramidal', 0, 0, 50, false],
        ['mansard', 0, 0, 50, false],
        ['gambrel', 0, 50, 50, true],
        ['round', 0, 50, 50, true],
        ['dome', 0, 0, 50, false],
    ];
    for (const [shape, side, end, center, gables] of cases) {
        const m = build(shape);
        assert.equal(at(m, 1200, 1100), center, `${shape}: the center`);
        assert.equal(at(m, 1200, 1000), side, `${shape}: the middle of a long side`);
        assert.equal(at(m, 1000, 1100), end, `${shape}: the middle of a short side`);
        assert.equal(split(m).walls.length > 0, gables, `${shape}: gable walls`);
    }
});

test('skillion and saltbox slope down toward fill-extrusion-roof-direction', () => {
    // (Bearing 180 is south, +y in the tile: the main slope goes down from y 1000 to y 1200.)
    const south = build('skillion', 50, 180), north = build('skillion', 50, 0);
    assert.deepEqual([at(south, 1200, 1000), at(south, 1200, 1200)], [50, 0]);
    assert.deepEqual([at(north, 1200, 1000), at(north, 1200, 1200)], [0, 50]);
    // A saltbox has its ridge a third of the half width behind the center: the main (long) slope faces the direction.
    const salt = split(build('saltbox', 50, 180)).faces, top = salt.filter(v => Math.abs(v[2] - 60) < 1e-6);
    assert.ok(top.length && top.every(v => Math.abs(v[1] - (1100 - 100 / 3)) < 1e-6), `the ridge at y ${top.map(v => v[1])}`);
});

test('a direction across the long side turns the ridge, and the height scales from the pitch when it is not set', () => {
    // Bearing 90 (east): the main slope faces +x, so a gable ridge runs along y, across the long side.
    const m = build('gabled', 50, 90), top = split(m).faces.filter(v => Math.abs(v[2] - 60) < 1e-6);
    assert.ok(top.length && top.every(v => Math.abs(v[0] - 1200) < 1e-6), `the ridge at x ${top.map(v => v[0])}`);
    // Unset (-1), the height of a gabled roof is 0.58 of the half width (a pitch of about 30 degrees).
    const auto = split(build('gabled', -1)).faces;
    assert.ok(Math.abs(Math.max(...auto.map(v => v[2])) - 10 - 58) < 1e-6);
    // A height of 0 gives a roof of no height.
    assert.ok(split(build('hipped', 0)).faces.every(v => v[2] === 10));
});

test('the slopes carry their normal for the light, and an L-shaped footprint is covered', () => {
    const faces = split(build('gabled')).faces, codes = new Set(faces.map(v => v[3]));
    // Two slopes of atan(50 / 100) = 27 degrees, facing -y and +y (a quarter and three quarters of a turn).
    assert.deepEqual([...codes].sort(), [-2 - (27 * 1000 + 250), -2 - (27 * 1000 + 750)].sort());
    const l = [0, 0, 400, 0, 400, 100, 100, 100, 100, 300, 0, 300, 0, 0];
    for (const shape of ROOF_SHAPES.slice(1)) assert.ok(Math.abs(area(build(shape, 20, NaN, l)) - 60000) < 1, shape);
});

test('each shape covers an L-shaped footprint and a footprint with a hole, with no gap and nothing outside', () => {
    // (L: 400 × 400 with a quarter of 200 × 200 cut away, so 120000. The hole: 400 × 400 with 100 × 100 cut away, so 150000.)
    const L = [1000, 1000, 1400, 1000, 1400, 1200, 1200, 1200, 1200, 1400, 1000, 1400, 1000, 1000];
    const holed = [1000, 1000, 1400, 1000, 1400, 1400, 1000, 1400, 1000, 1000, 1150, 1150, 1150, 1250, 1250, 1250, 1250, 1150, 1150, 1150];
    const inside = (x: number, y: number, rings: number[][]) => rings.reduce((n, r) => { for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) n++; return n; }, 0) % 2 === 1;
    for (const [name, coords, bounds, want, rings] of [['L', L, [0, 7], 120000, [L]], ['hole', holed, [0, 5, 10], 150000, [holed.slice(0, 10), holed.slice(10)]]] as const) {
        for (const shape of ROOF_SHAPES.slice(1)) {
            const m = roof(coords, [...bounds], ROOF_SHAPES.indexOf(shape), 50, NaN, 1, 10, (d, h) => earcut(d, h), (f, z, high) => WALL + (high ? 8 : 0) + z)!;
            assert.ok(Math.abs(area(m) - want) < 1, `${name} ${shape}: the faces cover ${area(m)} of ${want}`);
            for (let i = 0; i < m.idx.length; i += 3) {
                const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => m.v.slice(k * 4, k * 4 + 4));
                if (t[0][3] >= 0 || Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) < 1e-3) continue;
                const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
                assert.ok(inside(cx, cy, rings as number[][]), `${name} ${shape}: a face stands outside the footprint at ${cx}, ${cy}`);
            }
        }
    }
});
