// `buildTile` stays in its optimized code once V8 has compiled it (#3361). Arrays made by `map` are packed when the
// function runs in the interpreter and holey when it runs optimized, and an empty one holds small integers to V8. The
// optimized code checked the kind of such arrays, met the other kind on the next tile and was thrown away: 8 times in 6
// server renders of OpenFreeMap Liberty, each compile 120 to 230 ms. The test compiles `buildTile` after tiles in the
// interpreter and builds the same tiles again with the compiled code: each path that made such an array runs here
// (a filter on the values of a property, a sort key, a line with `line-offset` that moves with the zoom, and labels with
// `text-transform` and `icon-image`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setFlagsFromString} from 'node:v8';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

setFlagsFromString('--allow-natives-syntax');
const native = (call: string) => new Function('f', `return %${call}(f)`) as (f: unknown) => number;
const prepare = native('PrepareFunctionForOptimization'), optimizeNext = native('OptimizeFunctionOnNextCall'), status = native('GetOptimizationStatus');
// (The bit `kTurboFanned` of V8's OptimizationStatus.)
const TURBOFANNED = 1 << 6;

test('buildTile: the optimized code survives the tiles that it was compiled for', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const features = [];
    for (let i = 0; i < 40; i++) {
        const dy = (i - 20) * 0.002, properties = {kind: i % 4 ? 'minor' : 'major', name: 'Rue ' + i, rank: 40 - i};
        features.push({type: 'Feature', properties, geometry: {type: 'LineString', coordinates: [[lng - 0.05, lat + dy], [lng + 0.05, lat + dy]]}});
        features.push({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [lng + (i - 20) * 0.002, lat + dy]}});
    }
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
    const layers = [
        compileLayer({id: 'major', type: 'line', source: 'g', filter: ['==', ['get', 'kind'], 'major'], paint: {'line-offset': ['interpolate', ['linear'], ['zoom'], 9, ['get', 'rank'], 12, 0]}})!,
        compileLayer({id: 'none', type: 'line', source: 'g', filter: ['==', ['get', 'kind'], 'other']})!,
        compileLayer({id: 'sorted', type: 'line', source: 'g', layout: {'line-sort-key': ['get', 'rank']}, paint: {'line-blur': ['get', 'rank']}})!,
        compileLayer({id: 'fill', type: 'fill', source: 'g'})!,
        compileLayer({id: 'dots', type: 'circle', source: 'g', paint: {'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 9, ['get', 'rank'], 12, 1]}})!,
        compileLayer({id: 'names', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], 'text-transform': 'uppercase', 'icon-image': ['concat', 'dot-', ['get', 'kind']]}})!,
    ];
    const build = () => buildTile(data, z, layers, z + 0.5);
    prepare(buildTile);
    for (let i = 0; i < 3; i++) build();
    optimizeNext(buildTile);
    build();
    assert.ok(status(buildTile) & TURBOFANNED, 'the optimized code of buildTile builds the tile');
    for (let i = 0; i < 3; i++) build();
    assert.ok(status(buildTile) & TURBOFANNED, 'the optimized code of buildTile builds the tile again');
});
