// The filter of a symbol layer can read `["pitch"]` and `["bearing"]`: the placement evaluates it with the camera, as
// MapLibre GL JS does (#3803). Elsewhere these expressions are an error of the style, with MapLibre's text.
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

test('only a symbol layer evaluates its filter at placement', () => {
    const filter = ['>', ['pitch'], 30];
    assert.equal(compileLayer({id: 's', type: 'symbol', source: 'p', filter} as any)!.camera, true);
    assert.equal(compileLayer({id: 'c', type: 'circle', source: 'p', filter} as any)!.camera, undefined);
    assert.equal(compileLayer({id: 's', type: 'symbol', source: 'p', filter: ['>', ['zoom'], 3]} as any)!.camera, undefined);
});

test('the development check gives the errors of MapLibre GL JS for pitch and bearing', () => {
    const layers = [
        {id: 's', type: 'symbol', source: 'p', filter: ['>', ['pitch'], 30], layout: {'text-field': 'x'}},
        {id: 'c', type: 'circle', source: 'p', filter: ['<', ['bearing'], 10]},
        {id: 'p', type: 'circle', source: 'p', paint: {'circle-radius': ['+', ['pitch'], 1]}},
    ];
    const style = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers};
    const ours: string[] = [];
    validateStyle(style, (where, why) => ours.push(`${where}: ${why}`));
    const theirs = spec.validateStyleMin(style).map((e: {message: string}) => e.message);
    assert.deepEqual(ours, theirs);
    assert.equal(ours.length, 2);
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
