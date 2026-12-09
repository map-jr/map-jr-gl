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
