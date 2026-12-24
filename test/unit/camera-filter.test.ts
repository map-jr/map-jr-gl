// The filter of a symbol layer can read `["pitch"]`, `["bearing"]` and `["distance-from-camera"]`: the placement evaluates it with the camera, as
// MapLibre GL JS does (#3803, #4500). Elsewhere these expressions are an error of the style, with MapLibre's text.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {compileFilter} from '../../src/style/expr.ts';
import {compileLayer} from '../../src/style/style.ts';
import {validateStyle} from '../../src/page/mistakes.ts';

const require = createRequire(import.meta.url);
const spec = createRequire(require.resolve('maplibre-gl/package.json'))('@maplibre/maplibre-gl-style-spec');

test('a filter reads the pitch and the bearing of its context, and says that it reads the camera', () => {
    const f = compileFilter(['all', ['>', ['pitch'], 30], ['<', ['bearing'], 10]])!;
    assert.equal(f.camera, true);
    assert.equal(f({zoom: 0, f: {type: 1, properties: {}}, pitch: 50, bearing: 0}), true);
    assert.equal(f({zoom: 0, f: {type: 1, properties: {}}, pitch: 50, bearing: 45}), false);
    assert.equal(f({zoom: 0, f: {type: 1, properties: {}}}), false);
    assert.equal(compileFilter(['>', ['zoom'], 3])!.camera, undefined);
});

test('a filter reads the distance from the camera of its context, which is 1 where there is none (#4500)', () => {
    const f = compileFilter(['<=', ['distance-from-camera'], 1.5])!, far = compileFilter(['>', ['distance-from-camera'], 1.5])!;
    assert.equal(f.camera, true);
    assert.deepEqual([1.2, 1.8, undefined].map(distance => f({zoom: 0, f: null, distance})), [true, false, true]);
    assert.equal(far({zoom: 0, f: null}), false);
    // (A production build does not check the style: elsewhere the value is 1, as in MapLibre GL JS.)
    assert.equal(compileLayer({id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': ['*', 4, ['distance-from-camera']]}} as any)!.p.radius.eval(3), 4);
});

test('only a symbol layer evaluates its filter at placement', () => {
    const filter = ['>', ['pitch'], 30];
    assert.equal(compileLayer({id: 's', type: 'symbol', source: 'p', filter} as any)!.camera, true);
    assert.equal(compileLayer({id: 'c', type: 'circle', source: 'p', filter} as any)!.camera, undefined);
    assert.equal(compileLayer({id: 's', type: 'symbol', source: 'p', filter: ['>', ['zoom'], 3]} as any)!.camera, undefined);
});

test('the development check gives the errors of MapLibre GL JS for pitch, bearing and distance-from-camera', () => {
    const layers = [
        {id: 's', type: 'symbol', source: 'p', filter: ['>', ['pitch'], 30], layout: {'text-field': 'x'}},
        {id: 'c', type: 'circle', source: 'p', filter: ['<', ['bearing'], 10]},
        {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': ['+', ['pitch'], 1]}},
        {id: 'd', type: 'symbol', source: 'p', filter: ['<=', ['distance-from-camera'], 1.5], layout: {'text-field': 'x'}},
        {id: 'dc', type: 'circle', source: 'p', filter: ['<=', ['distance-from-camera'], 1.5]},
        {id: 'dp', type: 'symbol', source: 'p', layout: {'text-field': 'x', 'text-size': ['*', 10, ['distance-from-camera']]}},
        {id: 'dt', type: 'symbol', source: 'p', filter: ['==', ['distance-from-camera'], 'far'], layout: {'text-field': 'x'}},
    ];
    const style = {version: 8, sources: {p: {type: 'geojson', cluster: true, clusterProperties: {far: ['max', ['distance-from-camera']]}, data: {type: 'FeatureCollection', features: []}}}, layers};
    const ours: string[] = [];
    validateStyle(style, (where, why) => ours.push(`${where}: ${why}`));
    const theirs = spec.validateStyleMin(style).map((e: {message: string}) => e.message);
    assert.deepEqual(ours, theirs);
    assert.equal(ours.length, 6);
});

test('a label keeps the geometry of its feature, so that `within` and `distance` of a filter that reads the camera work at placement (#3803)', async () => {
    const {buildTile, withRings} = await import('../../src/tiles/tile.ts');
    const {geo} = await import('../../src/style/expr.ts');
    geo.code = await import('../../src/style/within.ts');
    const ring = (w: number, e: number, s: number, n: number) => ({type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]]});
    const feature = {type: 1, id: 1, properties: {}, geometry(_: number, coords: number[], ends: number[]) { coords.push(2000, 2000); ends.push(coords.length / 2); return 1; }};
    const labels = (filter: unknown) => {
        const layer = compileLayer({id: 's', type: 'symbol', source: 's', 'source-layer': 'l', filter, layout: {'text-field': 'x'}} as never)!;
        return buildTile({l: {features: [feature]}} as never, 10, [layer], 13).labels.s ?? [];
    };
    const ask = (filter: unknown) => {
        const layer = compileLayer({id: 's', type: 'symbol', source: 's', 'source-layer': 'l', filter, layout: {'text-field': 'x'}} as never)!;
        const [l] = labels(filter);
        // (What `placing` does for a label of a layer that reads the camera.)
        geo.tile = [10, 512, 512];
        return !!l && layer.filter!({zoom: 13, f: l.feat!.rings ? withRings(l.feat!) : l.feat!, pitch: 10, bearing: 0});
    };
    // `within` and `distance` see the tile and the geometry of the feature.
    const around = ring(-179, 179, -80, 80), away = ring(10, 20, 10, 20);
    assert.equal(ask(['all', ['>=', ['pitch'], 0], ['within', around]]), true);
    assert.equal(ask(['all', ['>=', ['pitch'], 0], ['within', away]]), false);
    assert.equal(ask(['all', ['>=', ['pitch'], 0], ['<', ['distance', ring(-180, 180, -85, 85)], 1]]), true);
    assert.equal(ask(['all', ['>=', ['pitch'], 0], ['<', ['distance', away], 1]]), false);
    // A layer without `within` keeps no geometry.
    assert.equal(labels(['>', ['pitch'], 0])[0].feat!.rings, undefined);
    // (A label travels between threads, so its feature is data.)
    structuredClone(labels(['all', ['>=', ['pitch'], 0], ['within', around]])[0].feat);
});

test('the distance is that of the symbol at its height, over the distance to the center (#4500)', async () => {
    const {EngineTransform} = await import('../../src/geo/engine-transform.ts'), {EstimateShaper} = await import('../../src/labels/text.ts');
    const {buildTile} = await import('../../src/tiles/tile.ts'), {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
    const {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');
    const id = {z: 14, x: 8192, y: 8191, w: 0, key: '14/8192/8191'};
    // A point 0.005 degrees (556 m) north of the center of a map of zoom 14 at pitch 60, `up` meters above the ground of `ground` meters.
    const shows = (limit: number, up = 0, ground?: number) => {
        const layer = compileLayer({id: 's', type: 'symbol', source: 'g', filter: ['<=', ['distance-from-camera'], limit], layout: {'text-field': 'x', 'symbol-height-offset': up}} as any)!;
        const data = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0.001, 0.006]}};
        const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), id.z, id.x, id.y), 14, [layer], false);
        const tr = new EngineTransform();
        tr.width = 800; tr.height = 600;
        tr.set([0.001, 0.001], 14, 0, 60);
        if (ground !== undefined) tr.heightAt = () => ground;
        return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()).length === 1;
    };
    // At zoom 14 a pixel is 4.777 m, and the camera is 900 px from the center (1.5 / 2 / tan(fov / 2) of 600 px): 1 + 116.5 * sin(60) / 900 = 1.112.
    assert.deepEqual([1.105, 1.12].map(l => shows(l)), [false, true]);
    // 300 m up brings the symbol 62.8 * cos(60) / 900 = 0.035 nearer, by its own height or by the height of the ground.
    assert.deepEqual([1.07, 1.085].map(l => shows(l, 300)), [false, true]);
    assert.deepEqual([1.07, 1.085].map(l => shows(l, 0, 300)), [false, true]);
});

test('a query takes the features of such a layer from its shown labels (#4500)', async () => {
    const {queryTile} = await import('../../src/tiles/query.ts');
    const point = (id: number, x: number) => ({type: 1, id, properties: {}, geometry(_: number, c: number[], ends: number[]) { c.push(x, 100); ends.push(1); return 1; }});
    const ask = (set: object) => queryTile({l: {features: [point(1, 100), point(2, 110)]}} as never, {source: 's', z: 3, x: 0, y: 0, px: 100, py: 100, radius: 0, box: [0, 0, 300, 300],
        sets: [{layer: 'a', sourceLayer: 'l', radius: 0, filter: ['>', ['distance-from-camera'], 1.2], ...set}]} as never).map(f => f.id);
    assert.deepEqual(ask({at: [1]}), [2]);
    assert.deepEqual(ask({at: []}), []);
    // (No symbol layer: the filter sees the distance 1.)
    assert.deepEqual(ask({}), []);
});
