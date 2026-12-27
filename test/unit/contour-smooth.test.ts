// Contour lines past the deepest zoom of the elevation source are curves (#5651): with heights that were interpolated in straight
// lines, they had a corner at each pixel of the data, and a zigzag on a steep slope.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contourTile, smoothHeights} from '../../src/tiles/contour.ts';

const P = 512, maxzoom = 12;
// A steep ridge that falls along its length and lies at an angle to the pixels, across the tiles 100 to 101 (x) and 200 to 201 (y).
const height = (x: number, y: number) => 2503.7 - 20 * Math.abs((x - P) - 0.4 * (y - P) + 14) - 12 * (y - P);
const load = async (url: string) => {
    const [tx, ty] = url.split('/').slice(-2).map(parseFloat), data = new Float32Array(P * P);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) data[y * P + x] = height((tx! - 100) * P + x, (ty! - 200) * P + y);
    return {width: P, height: P, data};
};
const cfg = {tiles: ['https://example.com/{z}/{x}/{y}'], encoding: 'terrarium' as const, demMaxzoom: maxzoom, demMinzoom: 0,
    thresholds: {0: [20, 100]}, multiplier: 1, overzoom: 1, contourLayer: 'contours', elevationKey: 'ele', levelKey: 'level'};
const E = 2 ** 20;
/** The lines of a tile: the elevation and the points, in units of 1 / E of the tile. */
const lines = async (z: number, x: number, y: number) => (await contourTile(cfg, z, x, y, load)).contours!.features.map(f => {
    const c: number[] = [];
    f.geometry(E, c, []);
    return {ele: f.properties.ele as number, points: Array.from({length: c.length / 2}, (_, i) => [c[i * 2]!, c[i * 2 + 1]!] as const)};
});
/** The largest turn of a line in degrees, between pieces of a 256th of the tile: a quarter of a pixel of the data at zoom 15. */
const sharpest = (all: Awaited<ReturnType<typeof lines>>) => {
    let most = 0;
    for (const {points} of all) {
        // (Points at even distances: the marching squares also give pieces of nearly no length.)
        const even = [points[0]!];
        for (const p of points) if (Math.hypot(p[0] - even.at(-1)![0], p[1] - even.at(-1)![1]) > E / 256) even.push(p);
        for (let i = 2; i < even.length; i++) {
            const [a, b, c] = [even[i - 2]!, even[i - 1]!, even[i]!], turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
            most = Math.max(most, Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 180 / Math.PI);
        }
    }
    return most;
};

test('contours: past the deepest zoom of the data, a line that crosses a ridge has no sharp corner (#5651)', async () => {
    // (Three levels past the data. With heights interpolated in straight lines, a line turns by 85 degrees here.)
    const turn = sharpest(await lines(15, 807, 1607));
    assert.ok(turn < 60, `a line turns by ${turn.toFixed(1)} degrees`);
});

test('contours: a smooth line has no pieces shorter than a cell of its grid, whose directions would turn labels away', async () => {
    for (const {points} of await lines(15, 807, 1607)) for (let i = 1; i < points.length - 1; i++) {
        assert.ok(Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]) >= E / 256 - 2);
    }
});

test('contours: smooth lines meet at the edges of tiles, also where the elevation tile changes', async () => {
    for (const z of [14, 15]) {
        const k = 2 ** (z - maxzoom), x = 101 * k - 1, y = 201 * k - 1;
        for (const [ox, oy, axis] of [[1, 0, 0], [0, 1, 1]] as const) {
            const at = (all: Awaited<ReturnType<typeof lines>>, edge: number) => all.flatMap(l => l.points.filter(p => p[axis] === edge).map(p => `${l.ele}:${p[1 - axis]}`)).sort();
            const here = [...new Set(at(await lines(z, x, y), E))], there = [...new Set(at(await lines(z, x + ox, y + oy), 0))];
            assert.ok(here.length, `no line crosses the edge ${ox},${oy} at zoom ${z}`);
            assert.deepEqual(there, here, `the edge ${ox},${oy} at zoom ${z}`);
        }
    }
});

test('contours: the smooth heights keep a plane as it is', () => {
    const G = 64, h = smoothHeights((x, y) => 3 * (x + 0.5) - 2 * (y + 0.5) + 100, 10, 20, 16, G);
    for (const [i, j] of [[0, 0], [G, 0], [0, G], [G, G], [13, 41]] as const) assert.ok(Math.abs(h[j * (G + 1) + i]! - (3 * (10 + i / 4) - 2 * (20 + j / 4) + 100)) < 1e-3);
});
