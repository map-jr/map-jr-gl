// Steps whose work the input sets have a limit (#4069): the tile cover of a source with a tiny `tileSize`, earcut on a
// ring that crosses itself, the cut of a long thin polygon for the globe, and the stretch zones of an icon. A decode or
// a build that fails is final, so the engine does not try it again every 15 s. The checks of time compare two inputs
// of the same size, because a loaded machine is slower for both.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {earcut} from '../../src/tiles/tile.ts';
import {CUT_VERTICES, cutFill} from '../../src/tiles/subdivide.ts';
import {fitAxis} from '../../src/labels/placement.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {finalFailure} from '../../src/tiles/requests.ts';

const time = (f: () => void) => { const t = performance.now(); f(); return performance.now() - t; };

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
    let tris = 0;
    const tv = time(() => { tris = earcut(valid).length / 3; });
    assert.equal(tris, n - 2);
    // (Without the limit, the ring that crosses itself took about 12 times as long as the valid ring; with it, about 4 times.)
    const tc = time(() => earcut(crossing));
    assert.ok(tc < 6 * tv + 200, `crossing ${tc.toFixed(0)} ms, valid ${tv.toFixed(0)} ms`);
});

test('budget: the globe cut of a long thin polygon makes at most CUT_VERTICES vertices and some more', () => {
    // A comb of 51,200 points across a tile at zoom 0, cut into 128 × 128 cells.
    const coords: number[] = [], n = 51200;
    for (let i = 0; i < n / 2; i++) coords.push(Math.round(i * 4096 / (n / 2)), i % 2 ? 0 : 4096);
    coords.push(4096, 4200, 0, 4200);
    const {pos} = cutFill([[{coords, holes: []}]], {grid: 128} as never);
    assert.ok(pos.length / 2 > CUT_VERTICES / 2 && pos.length / 2 < CUT_VERTICES * 1.5, `${pos.length / 2} vertices`);
});

test('budget: the stretch zones of an icon take a time that grows with their number, not with its square', () => {
    const zones = (k: number) => Array.from({length: k}, (_, i) => [i * 2, i * 2 + 1] as [number, number]);
    const small = zones(16000), large = zones(64000);
    fitAxis(32000, small, 0, 32000, 500, 1);
    const ts = time(() => fitAxis(32000, small, 0, 32000, 500, 1)), tl = time(() => fitAxis(128000, large, 0, 128000, 500, 1));
    // (Four times the zones took 17 times as long before: 2.9 s and 50 s.)
    assert.ok(tl < 8 * ts + 50, `16,000 zones ${ts.toFixed(0)} ms, 64,000 zones ${tl.toFixed(0)} ms`);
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
