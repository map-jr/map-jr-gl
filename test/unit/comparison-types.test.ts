// `<`, `<=`, `>` and `>=` compare two numbers or two strings. Values of other types are an error in MapLibre GL JS:
// a filter with the error does not match, and a property with the error takes its default (#3001).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {compileFilter, compileProp} from '../../src/style/expr.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import './fixtures/more-expressions.ts';

const require = createRequire(import.meta.url);
const spec = createRequire(require.resolve('maplibre-gl/package.json'))('@maplibre/maplibre-gl-style-spec');

const matches = (filter: any, properties: Record<string, unknown>) => !!compileFilter(filter)!({zoom: 0, f: {type: 2, properties}} as any);

test('an ordering comparison with a missing property does not match', () => {
    assert.equal(matches(['<=', ['get', 'x'], 6], {}), false);
    assert.equal(matches(['>', ['get', 'x'], -1], {x: null}), false);
    assert.equal(matches(['<', 6, ['get', 'x']], {}), false);
});
test('an ordering comparison of a string with a number does not match', () => {
    assert.equal(matches(['<=', ['get', 'x'], 6], {x: '3'}), false);
    assert.equal(matches(['<', ['get', 'x'], ['get', 'y']], {x: 'a', y: 1}), false);
    assert.equal(matches(['>=', ['get', 'x'], ['get', 'y']], {x: true, y: true}), false);
});
test('two numbers and two strings still compare', () => {
    assert.equal(matches(['<=', ['get', 'x'], 6], {x: 6}), true);
    assert.equal(matches(['<=', ['get', 'x'], 6], {x: 7}), false);
    assert.equal(matches(['<', ['get', 'x'], ['get', 'y']], {x: 'a', y: 'b'}), true);
    assert.equal(matches(['>', ['get', 'x'], 'b'], {x: 'c'}), true);
    assert.equal(matches(['<', ['get', 'x'], 'B', ['collator', {'case-sensitive': false}]], {x: 'a'}), true);
});
test('== and != with null keep working', () => {
    assert.equal(matches(['==', ['get', 'x'], null], {}), true);
    assert.equal(matches(['!=', ['get', 'x'], null], {}), false);
    assert.equal(matches(['!=', ['get', 'x'], 6], {}), true);
    assert.equal(matches(['==', ['get', 'x'], '6'], {x: 6}), false);
});
test('the error of a comparison is no match in !, all, any and case, as in MapLibre GL JS', () => {
    assert.equal(matches(['!', ['<', ['get', 'x'], 5]], {}), false);
    assert.equal(matches(['any', ['<', ['get', 'x'], 5], true], {}), false);
    assert.equal(matches(['all', false, ['<', ['get', 'x'], 5]], {}), false);
    assert.equal(matches(['any', true, ['<', ['get', 'x'], 5]], {}), true);
    assert.equal(matches(['case', ['<', ['get', 'x'], 5], false, true], {}), false);
});
test('the legacy filter ["<=", "ref_length", 6] does not match a feature without ref_length', () => {
    assert.equal(matches(['<=', 'ref_length', 6], {}), false);
    assert.equal(matches(['<=', 'ref_length', 6], {ref_length: 4}), true);
});
test('a property with an ordering comparison of a missing value takes its default', () => {
    const f = {type: 2, properties: {}} as any;
    assert.equal(compileProp(['case', ['<', ['get', 'x'], 5], 10, 20], 'number', 3).eval(0, f), 3);
    assert.equal(compileProp(['<', ['get', 'x'], 5], 'boolean' as any, false).eval(0, f), false);
    assert.equal(compileProp(['case', ['<', ['get', 'x'], 5], 10, 20], 'number', 3).eval(0, {type: 2, properties: {x: 9}} as any), 20);
});

const values = [null, undefined, 1, 0, 6, 7, '1', 'a', true, false];
test('the comparisons agree with MapLibre GL JS for values of each type', () => {
    for (const op of ['<', '<=', '>', '>=', '==', '!=']) {
        for (const filter of [[op, ['get', 'x'], 6], [op, ['get', 'x'], 'a'], [op, ['get', 'x'], ['get', 'y']], ['!', [op, ['get', 'x'], ['get', 'y']]]]) {
            const theirs = spec.featureFilter(filter, 'filter').filter;
            for (const x of values) for (const y of values) {
                const properties: Record<string, unknown> = {};
                if (x !== undefined) properties.x = x;
                if (y !== undefined) properties.y = y;
                assert.equal(matches(filter, properties), theirs({zoom: 0}, {type: 2, properties}), `${JSON.stringify(filter)} on ${JSON.stringify(properties)}`);
            }
        }
    }
});

test('a road without ref_length gets no shield with the filter of the style liberty', () => {
    const z = 14, n = 2 ** z, tx = 8000, ty = 5000;
    const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const road = (properties: Record<string, unknown>) => ({type: 'Feature', properties, geometry: {type: 'LineString', coordinates: [[lngOf(tx + 0.1), latOf(ty + 0.5)], [lngOf(tx + 0.9), latOf(ty + 0.5)]]}});
    const labels = (properties: Record<string, unknown>) => {
        const layer = compileLayer({
            id: 'highway-shield-non-us', type: 'symbol', source: 'g',
            filter: ['all', ['<=', ['get', 'ref_length'], 6], ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false], ['match', ['get', 'network'], ['us-interstate', 'us-highway', 'us-state'], false, true]],
            layout: {'icon-image': ['concat', 'road_', ['get', 'ref_length']], 'symbol-placement': 'line', 'text-field': '{ref}', 'text-size': 10},
        })!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [road(properties)]} as any), z, tx, ty);
        return buildTile(data, z, [layer], false).labels['highway-shield-non-us']?.length ?? 0;
    };
    assert.equal(labels({name: 'Broadway'}), 0);
    assert.ok(labels({name: 'Route 9', ref: '9', ref_length: 1}) > 0);
});
