// `geometrySeed` of a vector source (#2967, #2989): each polygon, line and point of a feature gets a seed as a
// property, which the paint of a layer (and the layout of a symbol layer) reads, so that the parts of one feature can differ.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTile, corners, type TileFeature, type TileLayers} from '../../src/tiles/tile.ts';
import * as code from '../../src/tiles/round-corners.ts';
import {compileLayer, geometrySeeds, resolveStyle} from '../../src/style/style.ts';
import {TileBuilder, type TileRequest} from '../../src/tiles/tiles.ts';
import {readFileSync} from 'node:fs';
import {check, type Checked} from '../../src/page/mistakes.ts';

// (The builder loads this file when a source has `geometrySeed`; the tests that call `buildTile` themselves set it.)
corners.code = code;
const {ringSeed} = code;
type Ring = [number, number][];
/** A square, in the direction of an outer ring (or of a hole with `hole`). */
const square = (x: number, y: number, size: number, hole = false): Ring => { const r: Ring = [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]]; return hole ? r.reverse() : r; };
const feature = (rings: Ring[], properties: Record<string, unknown> = {}, type = 3): TileFeature => ({
    type, id: 7, properties,
    geometry: (_extent, coords, ringEnds) => { for (const r of rings) { for (const p of r) coords.push(p[0], p[1]); ringEnds.push(coords.length / 2); } return rings.length; },
});
const tile = (...features: TileFeature[]): TileLayers => ({building: {features}});
const flat = (r: Ring) => r.flat();
const AT = [14, 4822, 6158], SEED = {name: '$seed', at: AT};
// The red of the color is the seed modulo 251, so that a test can read the seed of each polygon.
const RED = (name = '$seed') => ['rgb', ['%', ['coalesce', ['get', name], ['id'], 0], 251], 0, 0];
const layer = (type: string, paint: Record<string, unknown>, more: object = {}) => compileLayer({id: 'b', type, source: 's', 'source-layer': 'building', paint, ...more} as any)!;
const build = (data: TileLayers, L: ReturnType<typeof layer>, seed: typeof SEED | null = SEED, overscaled: number | false = false) =>
    buildTile(data, AT[0], [L], overscaled, undefined, undefined, undefined, undefined, seed ?? undefined).layers.b as any;
const reds = (batch: any) => Array.from({length: batch.color.length / 4}, (_, i) => batch.color[i * 4]);

// Three buildings of one feature, the second with a courtyard.
const A = square(100, 100, 40), B = square(140, 100, 40), C = square(300, 500, 60), yard = square(150, 110, 10, true);
const merged = () => tile(feature([A, B, yard, C], {render_height: 12}));
const want = [A, B, C].map(r => ringSeed(flat(r), 0, r.length, AT) % 251);

test('each polygon of a feature gets the color of its own seed', () => {
    const b = build(merged(), layer('fill', {'fill-color': RED()}));
    assert.equal(new Set(want).size, 3, 'the three polygons have three seeds');
    assert.deepEqual(reds(b), want);
    assert.equal(b.geom.featEnds.length, 3);
    // The courtyard stays a hole of the second building.
    assert.deepEqual([...b.geom.featEnds], [1, 3, 4]);
});

test('without the option, and in MapLibre GL JS, the style falls back to the id of the feature', () => {
    const b = build(merged(), layer('fill', {'fill-color': RED()}), null);
    assert.deepEqual(reds(b), [7]);
});

test('a string names the property', () => {
    const b = build(merged(), layer('fill', {'fill-color': RED('tone')}), {name: 'tone', at: AT});
    assert.deepEqual(reds(b), want);
});

test('a layer whose paint does not read the property is built as before', () => {
    const b = build(merged(), layer('fill', {'fill-color': ['rgb', ['get', 'render_height'], 0, 0]}));
    assert.deepEqual(reds(b), [12]);
    const line = build(merged(), layer('line', {'line-color': 'red'}));
    assert.equal(line.geom.featEnds.length, 1, 'a line layer that does not read the seed draws the feature whole');
});

// (#2989) The points of a MultiPoint and the lines of a MultiLineString get a seed each.
const P = [[200, 300]], Q = [[900, 1200]], S = [[3000, 50]], L1: Ring = [[100, 100], [400, 300], [800, 200]], L2: Ring = [[1000, 2000], [1500, 2600]];
const points = () => tile(feature([P, Q, S] as Ring[], {kind: 'tree'}, 1));
const lines = () => tile(feature([L1, L2], {kind: 'path'}, 2));
const seedsOf = (rings: Ring[], line = false) => rings.map(r => ringSeed(flat(r), 0, r.length, AT, line));

test('each point of a MultiPoint in a circle layer gets the color of its own seed', () => {
    const want = seedsOf([P, Q, S] as Ring[]).map(s => s % 251);
    assert.equal(new Set(want).size, 3);
    const b = build(points(), layer('circle', {'circle-color': RED(), 'circle-radius': ['+', 2, ['%', ['get', '$seed'], 5]]}));
    assert.deepEqual(reds(b), want);
    assert.deepEqual([...b.radius], seedsOf([P, Q, S] as Ring[]).map(s => 2 + s % 5));
    // Without the option, the points share the color of the id.
    assert.deepEqual(reds(build(points(), layer('circle', {'circle-color': RED()}), null)), [7]);
});

test('each line of a MultiLineString in a line layer gets the color of its own seed', () => {
    const want = seedsOf([L1, L2], true).map(s => s % 251);
    assert.notEqual(want[0], want[1]);
    const b = build(lines(), layer('line', {'line-color': RED(), 'line-width': ['+', 1, ['%', ['get', '$seed'], 4]]}));
    assert.deepEqual(reds(b), want);
    assert.deepEqual([...b.geom.featEnds], [1, 2]);
    assert.deepEqual([...b.width], seedsOf([L1, L2], true).map(s => 1 + s % 4));
    assert.deepEqual(reds(build(lines(), layer('line', {'line-color': RED()}), null)), [7]);
});

test('a symbol layer gives each point of a MultiPoint a layout and a paint value of its own seed', () => {
    const L = layer('symbol', {'text-color': RED()}, {layout: {'text-field': 'T', 'text-size': ['+', 10, ['%', ['get', '$seed'], 7]], 'text-rotate': ['%', ['get', '$seed'], 360]}});
    const labels = buildTile(points(), AT[0], [L], false, undefined, undefined, undefined, undefined, SEED).labels.b;
    const seeds = seedsOf([P, Q, S] as Ring[]);
    assert.deepEqual(labels.map(l => [l.x, l.y]), [P[0], Q[0], S[0]]);
    assert.deepEqual(labels.map(l => l.size0), seeds.map(s => 10 + s % 7));
    assert.deepEqual(labels.map(l => Math.round(l.rotate * 180 / Math.PI)), seeds.map(s => s % 360));
    assert.deepEqual(labels.map(l => Math.round(l.color[0] * 255)), seeds.map(s => s % 251));
    // A layer that reads the seed in neither makes one label for each point, as before, with the values of the feature.
    const plain = buildTile(points(), AT[0], [layer('symbol', {}, {layout: {'text-field': 'T', 'text-size': ['coalesce', ['get', 'size'], 12]}})], false, undefined, undefined, undefined, undefined, SEED).labels.b;
    assert.deepEqual(plain.map(l => l.size0), [12, 12, 12]);
    // The filter reads the feature, which has no seed.
    assert.equal(buildTile(points(), AT[0], [layer('symbol', {}, {filter: ['has', '$seed'], layout: {'text-field': 'T', 'text-size': ['%', ['get', '$seed'], 7]}})], false, undefined, undefined, undefined, undefined, SEED).labels.b, undefined);
});

test('a line has one seed in the two tiles on either side of an edge', () => {
    // A wide line in the buffer of a tile is drawn into that tile, so the piece there must have the same color.
    const E = 4096, right = [AT[0], AT[1] + 1, AT[2]], below = [AT[0], AT[1], AT[2] + 1];
    const seed = (r: Ring, at: number[]) => ringSeed(flat(r), 0, r.length, at, true);
    const moved = (r: Ring, dx: number, dy = 0): Ring => r.map(([x, y]) => [x + dx, y + dy]);
    // A path that ends 6 units before the edge, within the tile: the next tile has its last two points in its buffer,
    // clipped at 64 units past its edge.
    const path: Ring = [[E - 300, 500], [E - 40, 520], [E - 6, 530]];
    assert.equal(seed(path, AT), seed([[-64, 518], [-40, 520], [-6, 530]], right));
    // A line that crosses the edge, clipped at the buffer of each tile.
    assert.equal(seed([[3000, 500], [4080, 520], [4110, 525], [E + 64, 530]], AT), seed(moved([[E - 64, 519], [4080, 520], [4110, 525], [5000, 600]], -E), right));
    // The same across the lower edge.
    const turned = (r: Ring): Ring => r.map(([x, y]) => [y, x]);
    assert.equal(seed(turned(path), AT), seed(turned([[-64, 518], [-40, 520], [-6, 530]]), below));
    // The line layer draws the piece of each tile in the same color.
    const red = (r: Ring, at: number[]) => (buildTile(tile(feature([r], {}, 2)), AT[0], [layer('line', {'line-width': 12, 'line-color': RED()})], false, undefined, undefined, undefined, undefined, {name: '$seed', at}).layers.b as any).color[0];
    assert.equal(red(path, AT), red([[-64, 518], [-40, 520], [-6, 530]], right));
    // Away from the edges, the smallest and the largest point count, so two lines from one point differ.
    assert.notEqual(seed([[500, 500], [900, 700]], AT), seed([[500, 500], [900, 800]], AT));
});

test('a point in the buffer of a tile has the seed of its own tile', () => {
    const E = 4096, right = [AT[0], AT[1] + 1, AT[2]];
    assert.equal(ringSeed([E + 20, 700], 0, 1, AT), ringSeed([20, 700], 0, 1, right));
    assert.equal(ringSeed([E - 20, -30], 0, 1, AT), ringSeed([E - 20 - E, -30], 0, 1, right));
});

test('the other paint properties of fill and fill-extrusion read the seed', () => {
    const height = build(merged(), layer('fill-extrusion', {'fill-extrusion-height': ['+', 10, ['%', ['get', '$seed'], 5]]}));
    assert.deepEqual([...height.height], [A, B, C].map(r => 10 + ringSeed(flat(r), 0, r.length, AT) % 5));
    const color = build(merged(), layer('fill-extrusion', {'fill-extrusion-color': RED(), 'fill-extrusion-height': 10}));
    assert.deepEqual(reds(color), want);
    const opacity = build(merged(), layer('fill', {'fill-opacity': ['+', 0.5, ['/', ['%', ['get', '$seed'], 5], 10]]}));
    assert.deepEqual(Array.from({length: 3}, (_, i) => opacity.color[i * 4 + 3]), [A, B, C].map(r => Math.round((0.5 + ringSeed(flat(r), 0, r.length, AT) % 5 / 10) * 255)));
    // An image for each polygon: one batch has the image of each polygon (see `Batch.pats`).
    const pattern = buildTile(merged(), AT[0], [layer('fill', {'fill-pattern': ['concat', 'roof-', ['to-string', ['%', ['get', '$seed'], 2]]]})], false, undefined, undefined, undefined, undefined, SEED).layers;
    const batches = Object.values(pattern) as any[];
    assert.equal(batches.length, 1);
    assert.equal(batches[0].geom.featEnds.length, 3);
    assert.deepEqual([...batches[0].pi].map((k: number) => batches[0].pats[k]), [A, B, C].map(r => 'roof-' + ringSeed(flat(r), 0, r.length, AT) % 2));
});

test('a tile that is shown at a higher zoom keeps the seeds', () => {
    const L = layer('fill', {'fill-color': RED()});
    assert.deepEqual(reds(build(merged(), L, SEED, 17)), want);
});

test('a filter and feature state apply to each polygon as to its feature', () => {
    const data = tile(feature([A, B], {kind: 'house'}), feature([C], {kind: 'shed'}));
    const b = build(data, layer('fill', {'fill-color': RED()}, {filter: ['==', ['get', 'kind'], 'house']}));
    assert.deepEqual(reds(b), want.slice(0, 2));
    const L = layer('fill', {'fill-color': ['case', ['boolean', ['feature-state', 'hover'], false], '#00ff00', RED()]});
    const hover = buildTile(merged(), AT[0], [L], false, {s: {'building|7': {hover: true}}}, undefined, undefined, undefined, SEED).layers.b as any;
    assert.deepEqual([...hover.color.slice(0, 12)], [0, 255, 0, 255, 0, 255, 0, 255, 0, 255, 0, 255]);
});

test('a filter and a sort key read the feature, which has no seed', () => {
    // The paint reads the seed, so the layer is built for each polygon. The filter keeps a feature without a seed only.
    const filtered = build(merged(), layer('fill', {'fill-color': RED()}, {filter: ['!', ['has', '$seed']]}));
    assert.deepEqual(reds(filtered), want);
    const none = buildTile(merged(), AT[0], [layer('fill', {'fill-color': RED()}, {filter: ['has', '$seed']})], false, undefined, undefined, undefined, undefined, SEED).layers.b;
    assert.equal(none, undefined);
    // A sort key from the seed is the same for all polygons, so they keep the order of the tile.
    const sorted = build(merged(), layer('fill', {'fill-color': RED()}, {layout: {'fill-sort-key': ['-', 0, ['coalesce', ['get', '$seed'], 0]]}}));
    assert.deepEqual(reds(sorted), want);
});

test('the polygons of a feature share one copy of its properties', () => {
    // (A tile from another party can have a feature with many polygons and many properties.)
    const many = Array.from({length: 4000}, (_, i) => square(10 + i % 80 * 50, 10 + Math.floor(i / 80) * 50, 20));
    const properties = Object.fromEntries(Array.from({length: 2000}, (_, i) => ['p' + i, i]));
    const before = performance.now(), b = build(tile(feature(many, properties)), layer('fill', {'fill-color': RED()}));
    assert.equal(b.geom.featEnds.length, 4000);
    assert.deepEqual(reds(b), many.map(r => ringSeed(flat(r), 0, r.length, AT) % 251));
    assert.ok(performance.now() - before < 2000, `${Math.round(performance.now() - before)} ms`);
});

test('a polygon that two tiles show has one seed', () => {
    const E = 4096, right = [AT[0], AT[1] + 1, AT[2]], below = [AT[0], AT[1], AT[2] + 1];
    const moved = (r: Ring, dx: number, dy = 0): Ring => r.map(([x, y]) => [x + dx, y + dy]);
    const seed = (r: Ring, at: number[]) => ringSeed(flat(r), 0, r.length, at);
    // A house on the edge, whole in the buffer of both tiles.
    const house = square(E - 20, 700, 50);
    assert.equal(seed(house, AT), seed(moved(house, -E), right));
    // A hall that the buffer of each tile clips (64 units past the edge): each tile has another piece, and both have
    // the corners near the edge.
    const hall: Ring = [[E - 300, 900], [E - 30, 900], [E - 30, 880], [E + 40, 880], [E + 40, 900], [E + 400, 900], [E + 400, 1000], [E - 300, 1000], [E - 300, 900]];
    const left: Ring = [[E - 300, 900], [E - 30, 900], [E - 30, 880], [E + 40, 880], [E + 40, 900], [E + 64, 900], [E + 64, 1000], [E - 300, 1000], [E - 300, 900]];
    const rightPiece: Ring = moved([[E - 64, 900], [E - 30, 900], [E - 30, 880], [E + 40, 880], [E + 40, 900], [E + 400, 900], [E + 400, 1000], [E - 64, 1000], [E - 64, 900]], -E);
    assert.equal(seed(left, AT), seed(rightPiece, right));
    assert.equal(seed(left, AT), seed(hall, AT), 'the corners far from the edge do not count');
    // The same across the lower edge.
    const turned = (r: Ring): Ring => r.map(([x, y]) => [y, x]);
    assert.equal(seed(turned(left), AT), seed(turned(rightPiece), below));
    // Two houses that share their smallest corner differ, because a polygon within the tile also counts its largest.
    assert.notEqual(seed([[500, 500], [540, 500], [540, 520], [500, 500]], AT), seed([[500, 500], [520, 540], [500, 540], [500, 500]], AT));
    // The same place in another tile gives another seed.
    assert.notEqual(seed(A, AT), seed(A, right));
});

test('the seeds are spread evenly', () => {
    const counts = Array(5).fill(0);
    for (let i = 0; i < 2000; i++) { const r = square(20 + i % 50 * 80, 20 + Math.floor(i / 50) * 90, 30 + i % 7); counts[ringSeed(flat(r), 0, r.length, AT) % 5]++; }
    for (const n of counts) assert.ok(n > 330 && n < 470, counts.join(' '));
});

test('resolveStyle reads geometrySeed of a vector source only', async () => {
    const source = (more: object) => ({type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}.pbf'], ...more});
    const style = await resolveStyle({version: 8, sources: {
        yes: source({geometrySeed: true}), named: source({geometrySeed: 'tone'}), no: source({geometrySeed: false}), none: source({}), bad: source({geometrySeed: 3}),
        geo: {type: 'geojson', data: {type: 'FeatureCollection', features: []}, geometrySeed: true},
    }, layers: []} as any);
    assert.deepEqual(geometrySeeds(style), {yes: '$seed', named: 'tone'});
});

test('the tile builder gives the seed to the tiles of a source that has the option', async () => {
    const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
    const paint = {'fill-color': RED()};
    const layers = [{id: 'a', type: 'fill', source: 'seeded', 'source-layer': 'building', paint}, {id: 'b', type: 'fill', source: 'plain', 'source-layer': 'building', paint}] as any[];
    const b = new TileBuilder((async () => new Response(bytes.slice())) as unknown as typeof fetch);
    b.setStyle(layers);
    b.setContours({}, {}, [], {seeded: '$seed'});
    const req = (source: string, at: [number, number, number]): TileRequest => ({id: 1, source, url: `https://example.com/${source}/14/4823/6160`, z: 14, overscaled: false, at});
    const seeded = (await b.loadIR(req('seeded', [14, 4823, 6160]))).layers.a as any, plain = (await b.loadIR(req('plain', [14, 4823, 6160]))).layers.b as any;
    // The tile has features of several buildings: with the option, each building is an entry with a color of its own.
    assert.ok(seeded.geom.featEnds.length > plain.geom.featEnds.length, `${seeded.geom.featEnds.length} polygons of ${plain.geom.featEnds.length} features`);
    assert.ok(new Set(reds(seeded)).size > 100, 'the polygons have many seeds');
    assert.deepEqual([...seeded.geom.coords], [...plain.geom.coords], 'the geometry is the same');
});

test('the development build warns for a filter, and a layout property of a layer other than symbol, that reads the seed', () => {
    const style = {version: 8, sources: {s: {type: 'vector', url: 'https://example.com/v.json', geometrySeed: true}}, layers: [
        {id: 'fill', type: 'fill', source: 's', 'source-layer': 'b', paint: {'fill-color': RED()}},
        {id: 'dots', type: 'circle', source: 's', 'source-layer': 'b', paint: {'circle-color': RED()}},
        {id: 'paths', type: 'line', source: 's', 'source-layer': 'b', paint: {'line-color': RED()}, layout: {'line-cap': ['match', ['%', ['get', '$seed'], 2], 0, 'round', 'butt']}},
        {id: 'trees', type: 'symbol', source: 's', 'source-layer': 'b', layout: {'icon-image': 'tree', 'icon-size': ['%', ['get', '$seed'], 3]}, paint: {'icon-opacity': ['%', ['get', '$seed'], 2]}},
        {id: 'some', type: 'symbol', source: 's', 'source-layer': 'b', filter: ['>', ['get', '$seed'], 0], layout: {'text-field': 'x'}},
    ]};
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const map = {styleNow: () => style, getSource: () => ({}), getLayer: () => ({})};
        check({map, warned: new Set(), name: 'createMap()', spec: () => ({}), ready: () => true} as unknown as Checked, 1);
    } finally { console.warn = warn; }
    assert.deepEqual(warnings.filter(w => w.includes('E12967')).map(w => w.split(':')[0]), ['[map-jr-gl] E12967 layers.paths.layout', '[map-jr-gl] E12967 layers.some.filter']);
});
