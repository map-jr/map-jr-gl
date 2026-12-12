// Steps whose work the input sets have a limit (#4069): the tile cover of a source with a tiny `tileSize`, earcut on a
// ring that crosses itself, the cut of a long thin polygon for the globe, and the stretch zones of an icon. A decode or
// a build that fails is final, so the engine does not try it again every 15 s. The checks count steps and reads and do
// not compare times, because a loaded machine is slower for both inputs and for the limit alike.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {earcut, stepsLeft} from '../../src/tiles/tile.ts';
import {CUT_VERTICES, cutFill} from '../../src/tiles/subdivide.ts';
import {fitAxis} from '../../src/labels/placement.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {finalFailure} from '../../src/tiles/requests.ts';

test('budget: a source with a tileSize of 0 or 1 gets the tile cover of a tileSize of 64', () => {
    const t = new Transform(); t.width = 800; t.height = 600; t.set([10, 50], 4, 0, 0);
    const want = t.tileCover(0, 22, 64).length;
    assert.ok(want > 0 && want < 1000);
    for (const size of [0, 1, NaN, -512]) assert.equal(t.tileCover(0, 22, size).length, size === size ? want : t.tileCover(0, 22, 512).length, `tileSize ${size}`);
});

test('budget: earcut stops on a ring of 40,000 points that crosses itself, and triangulates a valid ring of 20,000 points', () => {
    let s = 1;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647, n = 20000, crossing: number[] = [], valid: number[] = [];
    for (let i = 0; i < 2 * n; i++) crossing.push(Math.round(r() * 4096), Math.round(r() * 4096));
    // (A star: a valid ring that takes earcut about 2,000 steps for each point.)
    for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, d = 1000 + 500 * (i % 2); valid.push(2048 + d * Math.cos(a), 2048 + d * Math.sin(a)); }
    assert.equal(earcut(valid).length / 3, n - 2);
    assert.ok(stepsLeft() > 0, 'the valid ring does not reach the limit');
    // (Without the limit, the ring that crosses itself took 25 s.)
    assert.ok(earcut(crossing).length / 3 < 2 * n - 2, 'the ring that crosses itself is not triangulated to its end');
    assert.ok(stepsLeft() <= 0, 'earcut stopped at the limit of steps');
});

test('budget: the globe cut of a long thin polygon makes at most CUT_VERTICES vertices and some more', () => {
    // A comb of 51,200 points across a tile at zoom 0, cut into 128 × 128 cells.
    const coords: number[] = [], n = 51200;
    for (let i = 0; i < n / 2; i++) coords.push(Math.round(i * 4096 / (n / 2)), i % 2 ? 0 : 4096);
    coords.push(4096, 4200, 0, 4200);
    const {pos} = cutFill([[{coords, holes: []}]], {grid: 128} as never);
    assert.ok(pos.length / 2 > CUT_VERTICES / 2 && pos.length / 2 < CUT_VERTICES * 1.5, `${pos.length / 2} vertices`);
});

test('budget: the stretch zones of an icon are read a number of times that grows with their number, not with its square', () => {
    // Each read of the start or the end of a zone counts.
    const reads = (k: number) => {
        let count = 0;
        const zones = Array.from({length: k}, (_, i) => {
            const z = [0, 0] as [number, number], v = [i * 2, i * 2 + 1];
            for (const j of [0, 1]) Object.defineProperty(z, j, {get: () => (count++, v[j])});
            return z;
        });
        fitAxis(k * 2, zones, 0, k * 2, 500, 1);
        return count;
    };
    // (Four times the zones took 17 times as long before: 2.9 s and 50 s.)
    const small = reads(1000), large = reads(4000);
    assert.ok(large < 5 * small, `1,000 zones ${small} reads, 4,000 zones ${large} reads`);
    // The cuts are those of a sum over the zones.
    const {cuts} = fitAxis(10, [[2, 4], [3, 6], [-1, 1]], 0, 10, 20, 1);
    assert.deepEqual(cuts.filter((_, i) => i % 2 === 0), [-1, 0, 1, 2, 3, 4, 6, 10]);
});

test('budget: a tile whose bytes do not decode fails with a final error, which the engine does not try again', async () => {
    const b = new TileBuilder((async () => new Response(new Uint8Array([0x0b]))) as unknown as typeof fetch);
    b.setStyle([{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#00f'}}] as never);
    const req: TileRequest = {id: 1, source: 's', url: 'https://example.com/t.pbf', z: 14, overscaled: false};
    const err = await b.loadIR(req).then(() => null, e => e);
    assert.ok(err, 'the decode fails');
    assert.ok(finalFailure(err) && err.built, String(err?.message));
});
