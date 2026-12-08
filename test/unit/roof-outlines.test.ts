// fill-extrusion-roof-shape over a building that the edge of a tile cuts (#3814, part 2): each piece takes the frame of
// the whole building, from the tiles around (vector tiles), from the whole feature (GeoJSON) or from the ancestor that
// holds it whole (a tile cut from an ancestor), so that the roof goes on across the edge, as in the draft of MapLibre GL JS
// (maplibre/maplibre-gl-js#9213).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import earcut from 'earcut';
import {gather, roof, ROOF_SHAPES, type RoofMesh} from '../../src/tiles/roof-shapes.ts';
import {cutLayers, prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const E = 4096;
const build = (shape: string, coords: number[], outline?: number[]) => roof(coords, [0, coords.length / 2], ROOF_SHAPES.indexOf(shape), 20, NaN, 1, (d, h) => earcut(d, h), outline);
/** The part of the roof height at (x, y), in thousandths. */
const at = (m: RoofMesh, x: number, y: number) => {
    for (let i = 0; i < m.idx.length; i += 3) {
        const [p, q, r] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]].map(k => m.v.slice(k * 5, k * 5 + 3)), d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
        if (!d) continue;
        const a = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / d, b = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / d, c = 1 - a - b;
        if (a >= -1e-9 && b >= -1e-9 && c >= -1e-9) return Math.round((a * p[2] + b * q[2] + c * r[2]) * 1000);
    }
    return undefined;
};
const box = (x0: number, y0: number, x1: number, y1: number) => [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0];
const feature = (ring: number[], id?: number) => ({type: 3, id, properties: {}, geometry(_e: number, c: number[], ends: number[]) { c.push(...ring); ends.push(c.length / 2); return 1; }});
const layers = (...fs: ReturnType<typeof feature>[]) => ({building: {features: fs}});

// A building from x 3900 to 4300 and y 1000 to 1200 of the tile A; the tile B is right of A. Each tile cut it 64 units past its edge.
// (`all` is the roof of the building where a tile holds it whole, 2000 units to the left.)
const whole = box(3900, 1000, 4300, 1200), all = (x: number) => x - 2000, inA = box(3900, 1000, 4160, 1200), inB = box(-64, 1000, 204, 1200);

test('vector tiles: a piece of a building takes the points of the whole building from the tile around with its id', async () => {
    const A = layers(feature(inA, 7)), B = layers(feature(inB, 7)), asked: number[] = [];
    await gather(A, ['building'], async cell => { asked.push(cell); return cell === 7 ? B : null; });
    assert.deepEqual(asked, [7]);
    const pts = A.building.features[0].outline?.();
    assert.ok(pts, 'the piece has an outline');
    assert.deepEqual([Math.min(...pts.filter((_, i) => !(i & 1))), Math.max(...pts.filter((_, i) => !(i & 1)))], [3900, 4300]);
    // The roof of each piece is that of the whole building where they meet, and near each end.
    const ref = build('hipped', box(1900, 1000, 2300, 1200))!, a = build('hipped', inA, pts)!, b = build('hipped', inB, pts.map((v, i) => i & 1 ? v : v - E))!;
    for (const [x, y] of [[4100, 1100], [4120, 1050], [3950, 1100]]) assert.equal(at(a, x, y), at(ref, all(x), y), `A at ${x}`);
    for (const [x, y] of [[4100, 1100], [4246, 1100], [4290, 1150]]) assert.equal(at(b, x - E, y), at(ref, all(x), y), `B at ${x}`);
    assert.notEqual(at(b, 4246 - E, 1100), 500, 'not the flat cap');
});

test('vector tiles: no id, a missing or failing tile around, a building past 2 by 2 tiles, or a dome keeps the flat cap', async () => {
    const noId = layers(feature(inA));
    await gather(noId, ['building'], async () => layers(feature(inB)));
    assert.equal(noId.building.features[0].outline, undefined);
    for (const load of [async () => null, async () => { throw new Error('offline'); }]) {
        const A = layers(feature(inA, 7));
        await gather(A, ['building'], load);
        assert.equal(A.building.features[0].outline, undefined);
    }
    // (In B the building runs on past its right edge, so it reaches three tiles across.)
    const wide = layers(feature(inA, 7));
    await gather(wide, ['building'], async cell => cell === 7 ? layers(feature(box(-64, 1000, E + 64, 1200), 7)) : layers());
    assert.equal(wide.building.features[0].outline, undefined);
    // (A whole building asks for no tile.)
    let asked = 0;
    await gather(layers(feature(box(1000, 1000, 1400, 1200), 7)), ['building'], async () => (asked++, null));
    assert.equal(asked, 0);
    const dome = build('dome', inA, whole)!;
    assert.ok(dome.v.filter((_, i) => i % 5 === 2).every(f => f === 0.5));
});

test('a tile cut from an ancestor: the pieces of a building that the ancestor holds whole share its frame', () => {
    // (The ancestor (14, 0, 0) holds the building whole; the tile (15, 0, 0) and (15, 1, 0) each have a piece.)
    const ancestor = layers(feature(box(1950, 500, 2150, 600), 3));
    const left = cutLayers(ancestor, [14, 0, 0], [15, 0, 0], (c, n) => !c.slice(0, n * 2).some(v => v <= 0 || v >= E)).building.features[0];
    const right = cutLayers(ancestor, [14, 0, 0], [15, 1, 0], (c, n) => !c.slice(0, n * 2).some(v => v <= 0 || v >= E), ['building']).building.features[0];
    assert.equal(left.outline, undefined, 'a layer without roof shapes has no outline');
    const pts = right.outline!()!, c: number[] = [], e: number[] = [];
    right.geometry(E, c, e);
    assert.deepEqual(pts, box(3900 - E, 1000, 4300 - E, 1200));
    const ref = build('hipped', box(1900, 1000, 2300, 1200))!, b = build('hipped', c, pts)!;
    assert.equal(at(b, 4246 - E, 1100), at(ref, all(4246), 1100));
});

test('GeoJSON: each piece of a polygon has the points of the whole polygon in the units of its tile', () => {
    const z = 17, n = 2 ** z, lon = (x: number) => x / n * 360 - 180;
    // (From 50 units before the edge between the tiles x 65535 and 65536 of zoom 17 to 150 units after it, near the equator.)
    const src = prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[lon(n / 2 - 50 / E), 0.0004], [lon(n / 2 + 150 / E), 0.0004], [lon(n / 2 + 150 / E), 0.0002], [lon(n / 2 - 50 / E), 0.0002], [lon(n / 2 - 50 / E), 0.0004]]]}});
    const A = Object.values(sliceGeoJSON(src, z, n / 2 - 1, n / 2 - 1))[0].features[0];
    const B = Object.values(sliceGeoJSON(src, z, n / 2, n / 2 - 1))[0].features[0];
    const geom = (f: typeof A) => { const c: number[] = [], e: number[] = []; f.geometry(E, c, e); return c; };
    const pa = A.outline!()!, pb = B.outline!()!;
    assert.ok(pa.every((v, i) => Math.abs(v - (i & 1 ? pb[i] : pb[i] + E)) < 1e-6), 'the same points, shifted by a tile');
    const a = build('gabled', geom(A), pa)!, b = build('gabled', geom(B), pb)!;
    const ya = geom(A).filter((_, i) => i & 1), mid = (Math.min(...ya) + Math.max(...ya)) / 2;
    assert.equal(at(a, E - 10, mid), at(b, -10, mid));
    assert.equal(at(b, 130, mid), 200, 'not the flat cap');
});

test('gather: a tile with 20,000 buildings that its edge cuts is not slow (the features are grouped by id once)', async () => {
    const l = layers(...Array.from({length: 20000}, (_, i) => feature([0, 100, 50, 100, 80, 150, 50, 200, 0, 200], i + 1)));
    const t = performance.now();
    await gather(l as never, ['building'], async () => ({building: {features: []}}) as never);
    const ms = performance.now() - t;
    assert.equal((l.building.features[19999] as {outline?: () => number[]}).outline?.().length, 6, 'each building gets its outline');
    assert.ok(ms < 2000, `20,000 buildings took ${Math.round(ms)} ms`);
});
