// A contour source has the `bounds` of its elevation source: no elevation tile outside them is requested (#5836).
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contourTile} from '../../src/tiles/contour.ts';
import {resolveStyle} from '../../src/style/resolve.ts';

const P = 64, E = 2 ** 20;
const lng = (x: number, z: number) => x / 2 ** z * 360 - 180, lat = (y: number, z: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) * 180 / Math.PI;
/** The bounds from the place (`x0`, `y0`) to (`x1`, `y1`) in the tiles of zoom 14. */
const around = (x0: number, y0: number, x1: number, y1: number) => [lng(x0, 14), lat(y1, 14), lng(x1, 14), lat(y0, 14)];
const source = async (bounds?: unknown, more = {}) => (await resolveStyle({version: 8, layers: [], sources: {
    dem: {type: 'raster-dem', tiles: ['https://example.com/{z}/{x}/{y}'], encoding: 'terrarium', maxzoom: 14, bounds}, c: {type: 'contour', source: 'dem', thresholds: {0: [20, 100]}, ...more}}} as any)).sources.c!;
/** The lines of a contour tile, and the elevation tiles that it asked for. */
const lines = async (cfg: NonNullable<Awaited<ReturnType<typeof source>>['contour']>, z: number, x: number, y: number, has = (_z: number) => true) => {
    const asked: string[] = [], layers = await contourTile(cfg, z, x, y, async url => {
        const [tz, tx, ty] = url.split('/').slice(-3).map(Number) as [number, number, number], data = new Float32Array(P * P), s = 2 ** (tz - 14);
        asked.push(`${tz}/${tx}/${ty}`);
        for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) data[j * P + i] = 2000 + 260 * Math.sin((tx + (i + 0.5) / P) / s * 2) + 190 * Math.cos((ty + (j + 0.5) / P) / s * 3);
        return has(tz) ? {width: P, height: P, data} : null;
    });
    return {asked: asked.sort(), lines: (layers.contours?.features ?? []).map(l => { const p: number[] = []; l.geometry(E, p, []); return {ele: l.properties.ele as number, p}; })};
};
const ends = (all: Awaited<ReturnType<typeof lines>>, edge: number) => [...new Set(all.lines.flatMap(l => l.p.flatMap((v, i) => i % 2 && v === edge ? [`${l.ele}:${l.p[i - 1]}`] : [])))].sort();

test('a contour source asks for no elevation tile outside the bounds of its elevation source', async () => {
    // (Bounds inside the tiles 401 to 402 / 802 to 803, and bounds at their edges.)
    for (const b of [around(401.3, 802.2, 402.6, 803.7), around(401, 802, 403, 804)]) {
        const c = await source(b), cfg = c.contour!, all = new Set<string>();
        for (const z of [15, 16]) for (let y = 800 * 2 ** (z - 14); y < 806 * 2 ** (z - 14); y++) for (let x = 399 * 2 ** (z - 14); x < 405 * 2 ** (z - 14); x++) {
            const t = await lines(cfg, z, x, y), k = 2 ** (z - 14), inside = x >= 401 * k && x < 403 * k && y >= 802 * k && y < 804 * k;
            assert.equal(t.lines.length > 0, inside, `${z}/${x}/${y}`);
            for (const u of t.asked) all.add(u);
        }
        assert.deepEqual([...all].sort(), ['14/401/802', '14/401/803', '14/402/802', '14/402/803']);
        assert.deepEqual(c.bounds, b, 'the map asks for no contour tile outside them');
    }
});

test('the lines of two contour tiles meet at the edge of the bounds, with a missing tile and without', async () => {
    for (const has of [() => true, (z: number) => z < 14]) for (const z of [15, 17]) {
        const cfg = (await source(around(401, 802, 403, 804))).contour!, k = 2 ** (z - 14);
        // (The tiles above and below the row 803 of zoom 14, in the last column of the bounds.)
        const north = await lines(cfg, z, 403 * k - 1, 803 * k - 1, has), south = await lines(cfg, z, 403 * k - 1, 803 * k, has);
        assert.ok(ends(north, E).length || z === 17);
        assert.deepEqual(ends(south, 0), ends(north, E), `zoom ${z}`);
    }
});

test('bounds around the world, bounds that are not four numbers and no bounds leave out no tile', async () => {
    const world = [[-180, -90, 180, 90], [-180, -85.0511, 180, 85.0511]];
    for (const b of [...world, undefined, null, [1, 2], ['a', 'b', 'c', 'd'], ['7', '40', '8', '41'], [null, null, null, null], 'here', 5]) {
        const {bounds, contour} = await source(b), cfg = contour!;
        // (The engine asks for no contour tile outside the `bounds` of the source, so bounds that cannot be read are not passed on.)
        assert.deepEqual(bounds, world.includes(b as number[]) ? b : undefined, String(b));
        assert.deepEqual((await lines(cfg, 15, 0, 1605)).asked, ['14/0/802', '14/0/803', '14/16383/802', '14/16383/803'], String(b));
    }
});
