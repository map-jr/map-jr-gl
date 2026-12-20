// The development build of the compat entry fires `error` with the text of MapLibre GL JS for a required field that a
// layer or a source of the style lacks, a value of the wrong type and an expression of the wrong type, and
// the map option `validateStyle: false` skips that check (#1748).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {validateStyle, zoomCurveErrors} from '../../src/page/mistakes.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED); // (Node has no canvas to ask for the value of a color name)

// (The style specification that MapLibre GL JS of the devDependencies uses.)
const require = createRequire(createRequire(import.meta.url).resolve('maplibre-gl/package.json'));
const specPath = require.resolve('@maplibre/maplibre-gl-style-spec/package.json').replace(/package\.json$/, 'dist/index.mjs');
const {validateStyleMin} = await import(pathToFileURL(specPath).href) as {validateStyleMin: (s: unknown) => {message: string}[]};

const fc = {type: 'FeatureCollection', features: []};
const styles = [
    {sources: {g: {type: 'geojson', data: fc}}, layers: [{type: 'fill', source: 'g'}]},
    {sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', source: 'g'}]},
    {sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', type: 'fill'}, {id: 'b', type: 'background'}]},
    {sources: {v: {type: 'vector', url: 'https://example.com/v.json'}}, layers: [{id: 'a', type: 'fill', source: 'v'}]},
    {sources: {a: {}, g: {type: 'geojson'}, i: {type: 'image', url: 'https://example.com/i.png'}, m: {type: 'video'}, r: {type: 'raster', url: 'https://example.com/r.json'}}, layers: []},
    {sources: {g: {type: 'geojson', data: fc}, i: {type: 'image', url: 'https://example.com/i.png', coordinates: [[0, 1], [1, 1], [1, 0], [0, 0]]}}, layers: [{id: 'a', type: 'line', source: 'g'}]},
    // Step 2: the types of values (enums, colors, numbers, arrays), the layer type, and the type of the source of a layer.
    {sources: {g: {type: 'geojson', data: fc}}, layers: [
        {id: 'a', type: 'line', source: 'g', minzoom: 30, maxzoom: '5', layout: {'line-cap': 'squared', 'line-join': 4, visibility: 'hidden', 'line-miter-limit': 'x'},
            paint: {'line-color': 'redd', 'line-opacity': 2, 'line-width': -1, 'line-dasharray': [2, 'a'], 'line-translate': [1], 'line-blur': NaN, 'line-gap-width': null, 'line-offset': [1, 2]}},
        {id: 'b', type: 'circle', source: 'g', paint: {'circle-color': 5, 'circle-radius': ['get', 'r'], 'circle-opacity': {stops: [[0, 1]]}, 'circle-stroke-color': 'hsl(10, 50%, 50%)', 'circle-translate': ['literal', [1, 2]], 'circle-blur': [1]}},
        {id: 'c', type: 'symbol', source: 'g', layout: {'text-font': ['Open Sans', 3], 'text-variable-anchor': ['top', 'middle'], 'icon-padding': [1, 2, 3, 4, 5], 'icon-allow-overlap': 'yes', 'text-size': '12', 'icon-text-fit-padding': [1, 2, 3], 'text-writing-mode': 'horizontal', 'text-anchor': 'top'},
            paint: {'text-color': 'rgba(0,0,0,0.5)', 'text-halo-width': 1, 'text-translate-anchor': 'screen'}},
        {id: 'd', type: 'hillshade', source: 'g', paint: {'hillshade-shadow-color': ['#000', 'nope'], 'hillshade-highlight-color': ['red', 7], 'hillshade-illumination-direction': [], 'hillshade-exaggeration': 1.5}},
        {id: 'e', type: 'color-relief', source: 'g'},
        {id: 'f', type: 'polygon', source: 'g'},
        {id: 'g', type: 'background', paint: {'background-color': 'transparent', 'background-opacity': 0.5}},
        {id: 'h', type: 'fill', source: 'g', paint: {'fill-antialias': 1, 'fill-layer-blend': ['get', 'x'], 'fill-color': '#12345'}},
        // An array whose first element is not an operator is a literal (#1748).
        {id: 'i', type: 'line', source: 'g', paint: {'line-translate': ['abc', 1], 'line-color': ['red']}},
        {id: 'j', type: 'symbol', source: 'g', layout: {'text-variable-anchor': ['bogus'], 'text-font': ['noto']}},
    ]},
    {sources: {v: {type: 'vector', url: 'https://example.com/v.json'}, r: {type: 'raster', url: 'https://example.com/r.json'}, d: {type: 'raster-dem', url: 'https://example.com/d.json'}}, layers: [
        {id: 'a', type: 'raster', source: 'v'}, {id: 'b', type: 'fill', source: 'r'}, {id: 'c', type: 'line', source: 'd'},
        {id: 'd', type: 'hillshade', source: 'v', 'source-layer': 'x'}, {id: 'e', type: 'hillshade', source: 'd'}, {id: 'f', type: 'raster', source: 'r', paint: {'raster-opacity': 0.5, 'raster-fade-duration': -1}},
    ]},
    // A line-gradient on a source that is not GeoJSON gets the text of MapLibre GL JS (#3625). A GeoJSON source gets none, whatever `lineMetrics` is (#4433).
    {sources: {v: {type: 'vector', url: 'https://example.com/v.json'}, g: {type: 'geojson', data: fc}}, layers: [
        {id: 'd', type: 'line', source: 'v', 'source-layer': 'x', paint: {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']}},
        {id: 'e', type: 'line', source: 'g', paint: {'line-color': 'red'}},
    ]},
    // Step 3: the types of expressions, wrong arguments, unknown operators, and data expressions where the property takes none.
    {sources: {g: {type: 'geojson', data: fc}}, layers: [
        {id: 'a', type: 'line', source: 'g', layout: {'line-cap': ['get', 'cap'], 'line-join': ['feature-state', 'j'], 'line-sort-key': ['+', ['get', 'k'], 1]},
            paint: {'line-width': ['concat', 'a', 'b'], 'line-opacity': ['+', ['get', 'x'], 'a'], 'line-color': ['to-string', 1], 'line-translate': ['get', 't'],
                'line-blur': ['interpolate', ['linear'], ['zoom'], 0, 'a', 1, 2], 'line-offset': ['let', '$a', 1, ['var', '$a']], 'line-gap-width': ['step', ['zoom'], 1, 1, 2, 1, 3]}},
        {id: 'b', type: 'circle', source: 'g', paint: {'circle-radius': ['abs'], 'circle-color': ['match', ['get', 'c'], 'a', 'red', 0, 'blue', 'green'], 'circle-blur': ['at', 0, ['literal', ['a']]],
            'circle-opacity': ['case', ['get', 'b'], 1, 0], 'circle-stroke-width': ['length', 3], 'circle-translate': ['literal', [1, 2]], 'circle-stroke-color': ['coalesce', ['get', 'c'], 'red']}},
        {id: 'c', type: 'background', paint: {'background-color': ['get', 'c'], 'background-opacity': ['==', 1, 'a']}},
        {id: 'd', type: 'symbol', source: 'g', layout: {'text-field': ['format', ['get', 'name'], {'font-scale': 'big'}], 'icon-image': ['image', 3], 'text-size': ['number', ['get', 's'], 12],
            'symbol-placement': ['interpolate', ['linear'], ['zoom'], 0, 1, 1, 2], 'text-offset': ['semiliteral', [1, 'top']]}, paint: {'text-color': ['rgb', 1, 2]}},
        {id: 'e', type: 'fill', source: 'g', paint: {'fill-color': ['to-color', ['get', 'c']], 'fill-opacity': ['global-state', 'o'], 'fill-pattern': ['get', 'p']}},
    ]},
    // The values of icon-image, text-field and text-variable-anchor-offset (a value that is not an expression too).
    {sources: {g: {type: 'geojson', data: fc}}, layers: [
        ...[5, true, ['a'], ['a', 'b'], [{a: 1}], 'a', ['literal', 5], ['image', 3], {stops: [[0, 'a']]}, ['get', 'i'], ['literal', 'a']].map((v, i) => ({id: 'i' + i, type: 'symbol', source: 'g', layout: {'icon-image': v}})),
        ...[5, true, ['a', 'b'], [{'text-color': 'red'}], 'a', ['literal', 5], ['format', 'a'], ['get', 'n']].map((v, i) => ({id: 't' + i, type: 'symbol', source: 'g', layout: {'text-field': v}})),
        ...['x', 5, [], ['top'], ['top', 1], ['top', [1, 2]], ['bogus', [1, 2]], ['top', [1, 'a']], ['top', [1, 2, 3]], ['top', [1, 2], 'left'], ['top', [1, 2], 'left', [0, 1]], ['literal', ['top', [1, 2]]], ['interpolate', ['linear'], ['zoom'], 0, ['literal', ['top', [1, 2]]], 5, ['literal', ['top', [2, 3]]]]]
            .map((v, i) => ({id: 'v' + i, type: 'symbol', source: 'g', layout: {'text-variable-anchor-offset': v}})),
    ]},
    // A literal that is no array of colors or collection of anchor offsets (#3626).
    {sources: {d: {type: 'raster-dem', url: 'https://example.com/d.json'}, g: {type: 'geojson', data: fc}}, layers: [
        ...[['literal', ['red', 7]], ['literal', ['red', 'nope']], ['literal', 'nope'], ['literal', []], ['literal', ['red', '#000']], ['literal', 'red'], ['literal', [[255, 0, 0]]], ['to-color', 'red']]
            .map((v, i) => ({id: 'h' + i, type: 'hillshade', source: 'd', paint: {'hillshade-shadow-color': v}})),
        ...[['literal', ['top', [1, 2]]], ['literal', ['top', [1, 'a']]], ['literal', ['bogus', [1, 2]]], ['literal', [['top'], [1, 2]]], ['literal', ['top', [1, 2], 'left']], ['literal', []], ['literal', 'top'], ['literal', ['top', [1, 2, 3]]], ['literal', ['bottom-right', [0, 0], 'center', [1, 1]]]]
            .map((v, i) => ({id: 'o' + i, type: 'symbol', source: 'g', layout: {'text-variable-anchor-offset': v}})),
    ]},
    // A constant coalesce folds to its first value that is not null, and a wrong value of it is reported (#3686).
    {sources: {d: {type: 'raster-dem', url: 'https://example.com/d.json'}, g: {type: 'geojson', data: fc}}, layers: [
        ...[['coalesce', 'nope', 'red'], ['coalesce', 'red', 'nope'], ['coalesce', null, 'nope'], ['coalesce', null, null], ['coalesce', ['literal', [1, 2]], 'red'], ['coalesce', ['get', 'c'], 'nope'], ['coalesce', 5, 'red']]
            .map((v, i) => ({id: 'c' + i, type: 'circle', source: 'g', paint: {'circle-color': v}})),
        ...[['coalesce', ['literal', ['red', 7]], 'red'], ['coalesce', 'nope', ['literal', ['red', '#000']]], ['coalesce', 'red', 'blue']]
            .map((v, i) => ({id: 'h' + i, type: 'hillshade', source: 'd', paint: {'hillshade-shadow-color': v}})),
        ...[['coalesce', 'abc', 1], ['coalesce', null, '2'], ['coalesce', true, 1]].map((v, i) => ({id: 'n' + i, type: 'circle', source: 'g', paint: {'circle-radius': v}})),
        ...[['coalesce', ['literal', ['bogus', [1, 2]]], ['literal', ['top', [1, 2]]]]].map((v, i) => ({id: 'o' + i, type: 'symbol', source: 'g', layout: {'text-variable-anchor-offset': v}})),
    ]},
    // The value of each stop of a function of icon-image, text-field and text-variable-anchor-offset.
    {sources: {g: {type: 'geojson', data: fc}}, layers: [
        ...['icon-image', 'text-field'].flatMap(k => [true, null, 5, 'x', '', ['a'], [], [1], ['get', 'x'], ['literal', 'x'], ['image', 'a'], ['format', 'a']]
            .map((v, i) => ({id: `${k}${i}`, type: 'symbol', source: 'g', layout: {[k]: {stops: [[0, 'a'], [5, v]]}}}))),
        ...[['top', [1, 2]], ['bogus', [1, 2]], [], null, 5, ['top', 1], ['top'], ['get', 'a']].map((v, i) => ({id: 'o' + i, type: 'symbol', source: 'g', layout: {'text-variable-anchor-offset': {stops: [[0, v]]}}})),
        {id: 'p', type: 'symbol', source: 'g', layout: {'icon-image': {stops: [[0, 'a']], property: 'p'}, 'text-field': {stops: [[0, 'a']], default: 5}}},
        {id: 'q', type: 'symbol', source: 'g', layout: {'icon-image': {stops: [[0, 'a']], default: ['get', 'x']}, 'text-variable-anchor-offset': {stops: [[0, ['top', [1, 2]]]], default: 5}}},
    ]},
    // Step 4: filters (the legacy syntax and expressions) and the `text-font` that is not a literal.
    {sources: {g: {type: 'geojson', data: fc}}, layers: [
        {id: 'a', type: 'fill', source: 'g', filter: 5}, {id: 'b', type: 'fill', source: 'g', filter: []}, {id: 'c', type: 'fill', source: 'g', filter: true},
        {id: 'd', type: 'fill', source: 'g', filter: ['==', 'a', 1, 2]}, {id: 'e', type: 'fill', source: 'g', filter: ['>', '$type', 'Point']},
        {id: 'f', type: 'fill', source: 'g', filter: ['in', 'a', 1, 'b', null, [1]]}, {id: 'g', type: 'fill', source: 'g', filter: ['in', '$type', 'Point', 'Circle']},
        {id: 'h', type: 'fill', source: 'g', filter: ['!in', 5, 1]}, {id: 'i', type: 'fill', source: 'g', filter: ['none', ['!has', 'a', 'b'], ['foo'], 3, ['!has', 4], []]},
        {id: 'j', type: 'fill', source: 'g', filter: ['has', 'a', 'b']}, {id: 'k', type: 'fill', source: 'g', filter: ['all', ['!in', 'a', 1], ['==', 'b', {}]]},
        {id: 'l', type: 'fill', source: 'g', filter: ['==', ['get', 'a'], 1]}, {id: 'm', type: 'fill', source: 'g', filter: ['get', 'a']},
        {id: 'n', type: 'fill', source: 'g', filter: ['foo', 1]}, {id: 'o', type: 'fill', source: 'g', filter: ['all', ['==', ['get', 'a'], 1], ['feature-state', 'x']]},
        {id: 'p', type: 'fill', source: 'g', filter: ['>', ['get', 'a'], ['zoom']]}, {id: 'q', type: 'fill', source: 'g', filter: ['case', ['get', 'a'], 1, 2]},
        {id: 'r', type: 'fill', source: 'g', filter: ['==', ['feature-state', 'a'], 1]}, {id: 's', type: 'fill', source: 'g', filter: ['has', 'a']},
        // A filter in the legacy syntax inside an expression filter is a warning in MapLibre.
        {id: 'mixed0', type: 'fill', source: 'g', filter: ['all', ['==', 'a', 1], ['==', ['get', 'b'], 1]]}, {id: 'mixed1', type: 'fill', source: 'g', filter: ['any', ['!in', 'a', 1, 2], ['in', 'a', ['literal', [1]]]]},
        {id: 'mixed2', type: 'fill', source: 'g', filter: ['all', ['has', 'a'], ['has', 'b']]}, {id: 'mixed3', type: 'fill', source: 'g', filter: ['all', ['!has', 'a'], ['get', 'b']]},
        {id: 'mixed4', type: 'fill', source: 'g', filter: ['!', ['all', ['>', '$type', 'Point'], ['get', 'x']]]}, {id: 'mixed5', type: 'fill', source: 'g', filter: ['case', ['in', '$id', 1, 2], true, ['get', 'x'], false, ['==', 'a', 1], true, false]},
        {id: 'mixed6', type: 'fill', source: 'g', filter: ['none', ['==', ['get', 'a'], 1], ['has', '$type'], ['!has', 'a', 'b']]}, {id: 'mixed7', type: 'fill', source: 'g', filter: ['all', ['any', ['==', 'a', 1], ['get', 'x']], ['!=', '$id', 1]]},
        {id: 'mixed8', type: 'fill', source: 'g', filter: ['all', ['==', '$type', 'Point'], ['has', 'a', 'b']]},
        {id: 't', type: 'symbol', source: 'g', layout: {'text-font': ['get', 'font']}}, {id: 'u', type: 'symbol', source: 'g', layout: {'text-font': ['literal', ['Arial']]}},
        {id: 'v', type: 'symbol', source: 'g', layout: {'text-font': ['case', ['get', 'a'], ['literal', ['A']], ['literal', ['B']]]}},
        {id: 'w', type: 'symbol', source: 'g', layout: {'text-font': ['case', ['get', 'a'], ['literal', ['A']], ['get', 'f']]}},
        {id: 'x', type: 'symbol', source: 'g', layout: {'text-font': ['step', ['zoom'], ['literal', ['A']], 5, ['literal', ['B']]]}},
        {id: 'y', type: 'symbol', source: 'g', layout: {'text-font': ['match', ['get', 'a'], 'x', ['literal', ['A']], ['get', 'f']]}},
        {id: 'z', type: 'symbol', source: 'g', layout: {'text-font': ['coalesce', ['get', 'f'], ['literal', ['A']]]}},
        {id: 'A', type: 'symbol', source: 'g', layout: {'text-font': ['array', 'string', ['get', 'f']]}},
        {id: 'B', type: 'symbol', source: 'g', layout: {'text-font': ['let', 'a', ['literal', ['A']], ['var', 'a']]}},
        {id: 'C', type: 'symbol', source: 'g', layout: {'text-font': ['at', 0, ['literal', [['A']]]]}},
    ]},
];

// (The values of sources, step 4 of #1748. A canvas source is in the list as MapLibre rejects it in a style.)
const coords = [[0, 1], [1, 1], [1, 0], [0, 0]];
const sourceStyles = [
    {sources: {v: {type: 'vector', url: 5, tiles: 'a', bounds: [1, 2, 3], scheme: 'zxy', emptyResponse: 'x', minzoom: '0', maxzoom: NaN, attribution: 3, promoteId: {a: 1, b: 'p'}, volatile: 1, encoding: 'pbf', extra: 1}}, layers: []},
    {sources: {v: {type: 'vector', tiles: [1, 'a'], bounds: [1, 2, 3, 'x'], promoteId: 7}, r: {type: 'raster', tiles: ['a'], tileSize: 'big', bounds: 'x', scheme: 'tms'}}, layers: []},
    {sources: {g: {type: 'geojson', data: fc, maxzoom: 'a', buffer: 600, tolerance: null, cluster: 'yes', clusterRadius: -1, clusterMaxZoom: 'a', clusterMinPoints: 'a', lineMetrics: 0, generateId: 'a', promoteId: ['a'], filter: ['==', 'a', {}], attribution: 1, extra: 1}}, layers: []},
    {sources: {g: {type: 'geojson', data: fc, filter: ['get', 'a'], promoteId: 'id', cluster: true, clusterProperties: {sum: ['+', ['get', 'a']]}}}, layers: []},
    // The expressions of clusterProperties: the map and the reduce expression (an operator or an expression).
    {sources: {g: {type: 'geojson', data: fc, cluster: true, clusterProperties: {
        s: ['+', ['get', 'a']], t: ['max', ['get', 'a']], u: [['+', ['accumulated'], ['get', 'u']], ['get', 'a']], v: ['foo', 1], w: [['+', 1, ['get', 'a']], ['zoom']], x: ['+', 'a', 'b'], y: [['max', ['accumulated'], ['get', 'y']], ['concat', 'a']],
        z: ['+', ['feature-state', 'x']], a: ['+', ['properties']], b: ['+', ['id']], c: ['+', 1], d: [['+', ['accumulated']], 1], e: [['get', 'q'], ['get', 'q']], f: ['+', ['global-state', 'a']], g: ['concat', ['get', 'a']],
        h: [['+', ['accumulated'], ['accumulated']], ['let', 'a', 1, ['var', 'b']]], i: ['+'], j: [], k: [['+', ['zoom']], 1]}}}, layers: []},
    {sources: {g: {type: 'geojson', data: fc, clusterProperties: {s: ['+', ['zoom']]}}, h: {type: 'geojson', data: fc, cluster: false, clusterProperties: {s: ['foo']}}}, layers: []},
    {sources: {d: {type: 'raster-dem', url: 3, encoding: 'x', redFactor: 2, tileSize: 'a', unknown: 1}, e: {type: 'raster-dem', encoding: 'custom', redFactor: 'a', baseShift: 1, bounds: [1, 2, 3, 4]}, f: {type: 'raster-dem', encoding: 'terrarium', baseShift: 1, blueFactor: 1}}, layers: []},
    {sources: {i: {type: 'image', url: 4, coordinates: coords, extra: 1}, j: {type: 'image', url: 'a', coordinates: [[0, 1], [1, 1], [1, 0]]}, k: {type: 'image', coordinates: [[0, 1], [1, 1], [1, 0], 'a']}, l: {type: 'image', coordinates: [[0, 1], [1, 'x'], [1, 0, 3], [0, 0]]}, m: {type: 'image', coordinates: 'a'}}, layers: []},
    {sources: {m: {type: 'video', urls: ['a', 2], coordinates: coords, url: 'a'}, n: {type: 'video', urls: 'a', coordinates: [[0, 1], [1, 1], [1, 0], [0, 0], [1, 1]]}}, layers: []},
    {sources: {c: {type: 'canvas', canvas: 'x', coordinates: coords}, d: {type: 'canvas'}}, layers: []},
    {sources: {a: {type: 'tiles'}, b: {type: 5}, c: {type: 'vector', url: 'https://example.com/v.json', minzoom: 0, maxzoom: 14}, d: {type: 'raster', url: 'https://example.com/r.json', tileSize: 256}}, layers: []},
];
test('the texts of the values of sources are those of MapLibre GL JS', () => {
    for (const s of sourceStyles) {
        const ours: string[] = [];
        validateStyle(s, (where, why) => ours.push(`${where}: ${why}`));
        assert.deepEqual(ours.sort(), validateStyleMin({version: 8, ...s}).map(e => e.message).sort(), JSON.stringify(s));
    }
});

// A `contour` source is an extension of this library that the style specification does not have (#3871).
test('a contour source passes the check, and a wrong value or an unknown property of it is reported', () => {
    const dem = {type: 'raster-dem', tiles: ['https://example.com/{z}/{x}/{y}.png'], encoding: 'terrarium'};
    const run = (contour: object) => { const out: string[] = []; validateStyle({sources: {d: dem, c: contour}, layers: [{id: 'l', type: 'line', source: 'c'}]}, (where, why) => out.push(`${where}: ${why}`)); return out; };
    assert.deepEqual(run({type: 'contour', source: 'd', thresholds: {11: [200, 1000]}, multiplier: 3.28084, overzoom: 1, maxzoom: 15, contourLayer: 'contours', elevationKey: 'ele', levelKey: 'level'}), []);
    assert.deepEqual(run({type: 'contour', source: 'd', multiplier: 'x', extra: 1}), ['sources.c.multiplier: number expected, string found', 'sources.c: unknown property "extra"']);
});

// `preload` of a source is an option of this library (#4862): a boolean on a vector, raster, raster-dem or geojson source.
test('preload of a source passes the check as a boolean, and another value or another type of source is reported', () => {
    const run = (sources: object) => { const out: string[] = []; validateStyle({sources, layers: []} as never, (where, why) => out.push(`${where}: ${why}`)); return out; };
    assert.deepEqual(run({v: {type: 'vector', tiles: ['https://example.com/{z}/{x}/{y}.pbf'], preload: true}, r: {type: 'raster', tiles: ['https://example.com/{z}/{x}/{y}.png'], preload: false}, d: {type: 'raster-dem', tiles: ['https://example.com/{z}/{x}/{y}.png'], preload: true}, g: {type: 'geojson', data: fc, preload: true}}), []);
    assert.deepEqual(run({g: {type: 'geojson', data: fc, preload: 'yes'}, i: {type: 'image', url: 'https://example.com/i.png', coordinates: [[0, 1], [1, 1], [1, 0], [0, 0]], preload: true}}), ['sources.g.preload: boolean expected, string found', 'sources.i: unknown property "preload"']);
});
test('src/style/style-spec-values.ts is what scripts/style-spec-values.mjs writes', async () => {
    const {source} = await import('../../scripts/style-spec-values.mjs');
    assert.equal(readFileSync(new URL('../../src/style/style-spec-values.ts', import.meta.url), 'utf8'), source(), 'Run node scripts/style-spec-values.mjs.');
});

test('the texts are those of MapLibre GL JS for each missing required field, each value of the wrong type and each expression of the wrong type', () => {
    for (const s of styles) {
        const ours: string[] = [];
        validateStyle(s, (where, why) => ours.push(`${where}: ${why}`));
        assert.deepEqual(ours.sort(), validateStyleMin({version: 8, ...s}).map(e => e.message).sort(), JSON.stringify(s));
    }
});

test('an array whose first element is an operator, such as ["round"], is an expression and gets the type check of expressions (#1748)', () => {
    const ours: string[] = [];
    validateStyle({sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', type: 'line', source: 'g', layout: {'line-cap': ['round']}, paint: {'line-width': ['get', 'w']}}]}, (where, why) => ours.push(`${where}: ${why}`));
    assert.deepEqual(ours, ['layers[0].layout.line-cap: Expected arguments of type (number), but found () instead.']);
    // (A name of the prototype of an object is not a variable. MapLibre GL JS 6.17 throws a TypeError for it.)
    const vars: string[] = [];
    validateStyle({sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', type: 'line', source: 'g', paint: {'line-width': ['var', 'constructor']}}]}, (where, why) => vars.push(`${where}: ${why}`));
    assert.deepEqual(vars, ['layers[0].paint.line-width[1]: Unknown variable "constructor". Make sure "constructor" has been bound in an enclosing "let" expression before using it.']);
});

test('the compat entry fires each error once, with the place and the text, and validateStyle: false skips it', () => {
    const errors: string[] = [], reported = new Set<string>();
    zoomCurveErrors(styles[2], reported, e => errors.push(e.message));
    zoomCurveErrors(styles[2], reported, e => errors.push(e.message));
    assert.deepEqual(errors, ['[map-jr-gl] E1748 layers[0]: missing required property "source". The map draws what it can, but MapLibre GL JS rejects the style. Correct it as the style specification requires.']);
    const skipped: string[] = [];
    zoomCurveErrors(styles[2], new Set(), e => skipped.push(e.message), true);
    assert.deepEqual(skipped, []);
});

test('image accepts the option params of this library and rejects a third argument that is not an object (#3780)', () => {
    const check = (value: unknown) => {
        const found: string[] = [];
        validateStyle({sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', type: 'symbol', source: 'g', layout: {'icon-image': value}}]}, (where, why) => found.push(`${where}: ${why}`));
        return found;
    };
    assert.deepEqual(check(['image', 'pin', {params: {color: ['get', 'color']}}]), []);
    assert.deepEqual(check(['image', 'pin']), []);
    assert.equal(check(['image', 'pin', 'x']).length, 1);
    assert.equal(check(['image', 'pin', {}, {}]).length, 1);
    assert.equal(check(['image']).length, 1);
});

test('a legacy filter mixed into an expression is one console warning with the text of MapLibre GL JS, and not an error', (t) => {
    const warned: string[] = [], errors: string[] = [], reported = new Set<string>();
    t.mock.method(console, 'warn', (m: string) => warned.push(m));
    const style = {sources: {g: {type: 'geojson', data: fc}}, layers: [{id: 'a', type: 'fill', source: 'g', filter: ['all', ['has', '$id'], ['==', ['get', 'b'], 1]]}]};
    zoomCurveErrors(style, reported, e => errors.push(e.message));
    zoomCurveErrors(style, reported, e => errors.push(e.message));
    assert.deepEqual(errors, []);
    assert.deepEqual(warned, ['[map-jr-gl] E2555 layers[0].filter[1]: Mixing deprecated filter syntax with expression syntax is not supported. Convert ["has","$id"] to expression syntax. The map draws the layer, and MapLibre GL JS writes a warning too. Write the whole filter in expression syntax.']);
});

// The structure of a function (#2554): the order and the key type of the stops, an object as a stop key, and a missing "property".
const functionStyles = [{sources: {g: {type: 'geojson', data: fc}}, layers: [
    ...[
        {stops: [[5, 1], [0, 2]]}, {stops: [['a', 1], [1, 2]]}, {stops: [[{a: 1}, 1]]}, {stops: [[null, 1]]}, {stops: [[true, 1]]}, {property: 'p', stops: [['a', 1], ['b', 2]]},
        {type: 'categorical', stops: [['a', 1], ['b', 2]]}, {type: 'categorical', stops: [['a', 1], ['a', 2]]}, {type: 'categorical', property: 'p', stops: [['a', 1], ['a', 2], [1.5, 1]]},
        {type: 'identity'}, {type: 'identity', property: 'p', stops: [[0, 1]]}, {type: 'exponential'}, {type: 'exponential', property: 'p', stops: []}, {property: 'p', stops: [[0, 1], [1, 2]]},
        {stops: [[0, 1], 5, [1], [1, 2, 3]]}, {stops: 5}, {stops: [[{zoom: 0, value: 0}, 1], [{zoom: 1, value: 0}, 2]]},
        {property: 'p', stops: [[{zoom: 5, value: 0}, 1], [{zoom: 1, value: 0}, 2], [{zoom: 5, value: 1}, 2], [{zoom: 5, value: 0}, 2]]},
        {property: 'p', stops: [[{zoom: 0, value: 0}, 1], [{zoom: 'a', value: 0}, 1], [{value: 0}, 1], [{zoom: 1}, 1], [3, 1], [{zoom: 2, value: 0, x: 1}, 1]]},
        {base: 1.2, stops: [[4, 13], [7, 18]]}, {base: 2, colorSpace: 'lab', stops: [[4, 1], [7, 2]]}, // "base" and "colorSpace" are keys of a function (#3656)
        {type: 'bogus', property: 3, stops: [[0, 1]], extra: 1}, {stops: [[0, 1], [1, 2]], default: ['get', 'x']}, {stops: [[0, 1], [1, 2]], property: 'p', default: 3},
    ].map((v, i) => ({id: 'c' + i, type: 'circle', source: 'g', paint: {'circle-radius': v}})),
    {id: 'z', type: 'fill', source: 'g', paint: {'fill-opacity': {property: 'p', stops: [[0, 1]]}, 'fill-color': {type: 'exponential', stops: [[0, 'red']]}}},
    {id: 'y', type: 'line', source: 'g', layout: {'line-cap': {property: 'p', stops: [[0, 'butt']]}}, paint: {'line-width': {type: 'identity', property: 'w'}}},
]}, {sources: {g: {type: 'geojson', data: fc}}, layers: [
    // The value of each stop and the `default` of a function against the type of the property (#3551): the seven values of the issue first.
    ...[
        ['circle-radius', {stops: [[0, 'a']]}], ['circle-radius', {stops: [[0, -1]]}], ['circle-opacity', {stops: [[0, 5]]}], ['circle-color', {stops: [[0, 'redd']]}],
        ['circle-pitch-scale', {stops: [[0, 'nope']]}], ['circle-translate', {stops: [[0, [1]]]}], ['circle-radius', {stops: [[0, 1]], default: 'a'}],
        ['circle-radius', {stops: [[0, 1]], default: [1]}], ['circle-color', {stops: [[0, 'red']], default: ['literal', 1]}], ['circle-translate', {stops: [[0, [1, 2]]], default: ['get', 'x']}],
        ['circle-radius', {stops: [[0, {}]], default: {}}], ['circle-radius', {property: 'p', stops: [[0, {stops: [[1, -1]]}]], default: {stops: [[0, 'a']]}}], ['circle-color', {stops: [[0, ['get', 'c']]]}],
    ].map(([k, v], i) => ({id: 'd' + i, type: 'circle', source: 'g', paint: {[k as string]: v}})),
    {id: 'e', type: 'fill', source: 'g', paint: {'fill-pattern': {stops: [[0, null]], default: null}}},
    {id: 'f', type: 'symbol', source: 'g', layout: {'text-variable-anchor-offset': null, 'icon-image': null, 'text-field': null}, paint: {'icon-color': null}},
]}];
test('the texts of the structure and of the values of a function are those of MapLibre GL JS', () => {
    for (const s of functionStyles) {
        const ours: string[] = [];
        validateStyle(s, (where, why) => ours.push(`${where}: ${why}`));
        const theirs = validateStyleMin({version: 8, ...s}).map(e => e.message);
        assert.ok(ours.length > 15);
        assert.deepEqual(ours.sort(), theirs.sort());
    }
});

test('a line-gradient on a GeoJSON source gets no message whether lineMetrics is true, false or missing (#4433)', () => {
    const gradient = {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']};
    const found: string[] = [];
    validateStyle({sources: {g: {type: 'geojson', data: fc}, m: {type: 'geojson', data: fc, lineMetrics: true}, f: {type: 'geojson', data: fc, lineMetrics: false}}, layers: [
        {id: 'a', type: 'line', source: 'g', paint: gradient}, {id: 'b', type: 'line', source: 'm', paint: gradient}, {id: 'c', type: 'line', source: 'f', paint: gradient},
    ]}, (where, why) => found.push(`${where}: ${why}`));
    assert.deepEqual(found, []);
});
