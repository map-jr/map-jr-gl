// A fill-pattern, line-pattern or fill-extrusion-pattern that reads feature properties draws the image of each feature,
// as in MapLibre GL JS (#1432). The tile has one batch for the layer, with the images of its features (`pats`) and the
// place of the image of each feature (`pi`), so that one draw call draws them (#2044). A feature with no image is not drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {MAX_IMAGES, MAX_RUNS, buildTile, patternKey, toGL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const square = (dx: number, kind?: string) => ({type: 'Feature', properties: kind ? {kind} : {}, geometry: {type: 'Polygon',
    coordinates: [[[lng + dx, lat], [lng + dx + 0.01, lat], [lng + dx + 0.01, lat + 0.01], [lng + dx, lat + 0.01], [lng + dx, lat]]]}});
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(0, 'brick'), square(0.02, 'wave'), square(0.04, 'brick'), square(0.06)]} as any), z, tx, ty);

for (const [type, prop] of [['fill', 'fill-pattern'], ['line', 'line-pattern'], ['fill-extrusion', 'fill-extrusion-pattern']]) {
    test(`${prop} with ["get", "kind"]: one batch with the image of each feature`, () => {
        const L = compileLayer({id: 'p', type, source: 'g', paint: {[prop]: ['get', 'kind']}} as any)!;
        const ir = buildTile(data, z, [L], false);
        assert.deepEqual(Object.keys(ir.layers), ['p']);
        assert.deepEqual(ir.layers.p.pats, ['brick', 'wave']);
        assert.deepEqual([...ir.layers.p.pi!], [0, 1, 0]);
        const {tile} = toGL(ir), b = tile.layers.p;
        assert.deepEqual(Object.keys(tile.layers), ['p']);
        assert.deepEqual(b.pats, ['brick', 'wave']);
        // (One place for each vertex: the vertices of the second feature have the second image.)
        const vertices = b.type === 'fill' ? b.pos.length / 2 : b.type === 'extrusion' ? b.pos.length / 2 : b.type === 'line' ? b.v.length / 16 : 0;
        assert.equal(b.pi!.length, vertices);
        assert.deepEqual([...new Set(b.pi)].sort(), [0, 1]);
    });
}

test('a pattern that is the same for every feature keeps one batch with no table of images', () => {
    const L = compileLayer({id: 'p', type: 'fill', source: 'g', paint: {'fill-pattern': 'brick'}})!;
    const {tile} = toGL(buildTile(data, z, [L], false));
    assert.deepEqual(Object.keys(tile.layers), ['p']);
    assert.equal(tile.layers.p.pats, undefined);
    assert.equal(tile.layers.p.pi, undefined);
});

// With a sort key, the features follow the order of the key across images (#1445): brick/1, wave/2, brick/3 and wave/4
// are one batch in that order, so key 3 is drawn above key 2, as in MapLibre GL JS, which sorts all features of a bucket.
const keyed = (dx: number, kind: string, key: number) => ({...square(dx, kind), properties: {kind, key}});
const interleaved = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [keyed(0.04, 'brick', 3), keyed(0, 'brick', 1), keyed(0.02, 'wave', 2), keyed(0.06, 'wave', 4)]} as any), z, tx, ty);
for (const [type, prop, key] of [['fill', 'fill-pattern', 'fill-sort-key'], ['line', 'line-pattern', 'line-sort-key']]) {
    test(`${prop} with ${key}: one batch in the order of the key`, () => {
        const L = compileLayer({id: 'p', type, source: 'g', paint: {[prop]: ['get', 'kind']}, layout: {[key]: ['get', 'key']}} as any)!;
        const ir = buildTile(interleaved, z, [L], false);
        assert.deepEqual(Object.keys(ir.layers), ['p']);
        assert.deepEqual(ir.layers.p.pats, ['brick', 'wave']);
        assert.deepEqual([...ir.layers.p.pi!], [0, 1, 0, 1]);
        assert.equal(ir.layers.p.ordered, true);
    });
}

// Many runs of images in the order of a sort key are still one batch, and the layer does not warn (#2044; the review of
// #2040 measured 50,000 batches, one draw call each, for 50,000 features of alternating images).
const many = (count: number, kinds: number) => sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: Array.from({length: count}, (_, i) =>
    keyed(i * 0.0001, 'img' + i % kinds, i))} as any), z, tx, ty);
test('fill-sort-key with many runs of two images: one batch in the order of the key, and no warning', t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const L = compileLayer({id: 'many', type: 'fill', source: 'g', paint: {'fill-pattern': ['get', 'kind']}, layout: {'fill-sort-key': ['get', 'key']}} as any)!;
    const ir = buildTile(many(2000, 2), z, [L], false);
    assert.deepEqual(Object.keys(ir.layers), ['many']);
    assert.deepEqual([...ir.layers.many.pi!].slice(0, 6), [0, 1, 0, 1, 0, 1]);
    assert.deepEqual(Object.keys(toGL(ir).tile.layers), ['many']);
    assert.equal(warn.mock.callCount(), 0);
});

// A tile with more images than the table of a batch holds starts a new batch at the first feature whose image does not
// fit, so that the batches keep the order of the features.
test(`more than ${MAX_IMAGES} images in a tile: a batch for each ${MAX_IMAGES} images, in the order of the features`, () => {
    const L = compileLayer({id: 'p', type: 'fill', source: 'g', paint: {'fill-pattern': ['get', 'kind']}, layout: {'fill-sort-key': ['get', 'key']}} as any)!;
    const count = MAX_IMAGES * 2 + 5, ir = buildTile(many(count, count), z, [L], false);
    const batches = [0, 1, 2, 3].map(k => ir.layers[patternKey('p', k)]);
    assert.deepEqual(batches.map(b => b?.pats?.length), [MAX_IMAGES, MAX_IMAGES, 5, undefined]);
    assert.deepEqual(batches.map(b => b?.pats?.[0]), ['img0', 'img' + MAX_IMAGES, 'img' + MAX_IMAGES * 2, undefined]);
    assert.deepEqual(Object.keys(toGL(ir).tile.layers), ['p', patternKey('p', 1), patternKey('p', 2)]);
});

// A line-dasharray that reads feature properties draws the dasharray of each feature, as in MapLibre GL JS (#1807). The
// tile has one batch for each dasharray, and a feature with no dasharray is in a batch of its own, drawn as a solid line.
test('line-dasharray with a value for each feature: one batch for each dasharray', () => {
    const L = compileLayer({id: 'd', type: 'line', source: 'g', paint: {'line-dasharray': ['match', ['get', 'kind'], 'brick', ['literal', [1, 1]], 'wave', ['literal', [2, 2]], ['literal', []]]}} as any)!;
    const {tile} = toGL(buildTile(data, z, [L], false));
    const batches = [0, 1, 2, 3].map(k => tile.layers[patternKey('d', k)]);
    assert.deepEqual(batches.map(b => b?.dash), [[1, 1], [2, 2], [], undefined]);
    assert.deepEqual(batches.map(b => b?.pats), [undefined, undefined, undefined, undefined]);
});

test('a line-dasharray that is the same for every feature keeps one batch', () => {
    const L = compileLayer({id: 'd', type: 'line', source: 'g', paint: {'line-dasharray': [1, 1]}})!;
    const {tile} = toGL(buildTile(data, z, [L], false));
    assert.deepEqual(Object.keys(tile.layers), ['d']);
    assert.equal(tile.layers.d.dash, undefined);
});

// Above MAX_RUNS runs of dasharrays in a tile, each dasharray is one batch again (one draw call each), and the layer warns once (#1445).
test(`line-sort-key with more than ${MAX_RUNS} runs of dasharrays: one batch for each dasharray, and one warning`, t => {
    const warn = t.mock.method(console, 'warn', () => {});
    const L = compileLayer({id: 'many', type: 'line', source: 'g', paint: {'line-dasharray': ['match', ['get', 'kind'], 'img0', ['literal', [1, 1]], ['literal', [2, 2]]]}, layout: {'line-sort-key': ['get', 'key']}} as any)!;
    assert.equal(Object.keys(toGL(buildTile(many(MAX_RUNS, 2), z, [L], false)).tile.layers).length, MAX_RUNS);
    assert.equal(warn.mock.callCount(), 0);
    for (let i = 0; i < 2; i++) {
        const {tile} = toGL(buildTile(many(MAX_RUNS + 1, 2), z, [L], false));
        assert.deepEqual(Object.values(tile.layers).map(b => b.dash), [[1, 1], [2, 2]]);
    }
    assert.equal(warn.mock.callCount(), 1);
    assert.match(String(warn.mock.calls[0].arguments[0]), /^\[map-jr-gl\] E2040 layer "many": .*"line-sort-key".* 64 runs .*"line-dasharray"/);
});
