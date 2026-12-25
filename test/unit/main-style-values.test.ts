// The development build of the main API checks the values of the style and of `sources` and `layers` of the description
// against the style specification, as the compat entry does, and warns once for each layer, property and fault (#3830).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, validateStyle, type Checked} from '../../src/page/mistakes.ts';

test('createMap: a line-width of -1 and an unknown line-cap warn once each, with the name of the layer', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const style = {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [{id: 'base', type: 'line', source: 's', paint: {'line-opacity': 3}}]};
        const description = {layers: [{id: 'road', type: 'line', source: 's', paint: {'line-width': -1}, layout: {'line-cap': 'foo'}}, {id: 'ok', type: 'line', source: 's', paint: {'line-width': 2}}]};
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, style, description);
        check(c, 4, style, description);
        const told = warnings.filter(w => w.includes('E3830'));
        assert.equal(told.length, 3, warnings.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E3830 the layer "base", paint\.line-opacity: .*3/);
        assert.match(told[1], /^\[map-jr-gl\] E3830 the layer "road", paint\.line-width: .*-1/);
        assert.match(told[2], /^\[map-jr-gl\] E3830 the layer "road", layout\.line-cap: .*foo/);
    } finally { console.warn = warn; }
});

test('createMap: a GeoJSON source of the description whose data comes from "data" gets no E3830', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({data: {g: {type: 'FeatureCollection', features: []}}}), ready: () => false} as unknown as Checked;
        check(c, 4, {version: 8, sources: {}, layers: []}, {sources: {g: {type: 'geojson'}}, layers: [{id: 'a', type: 'circle', source: 'g'}]});
        assert.deepEqual(warnings.filter(w => w.includes('E3830')), []);
    } finally { console.warn = warn; }
});

// Each option of a source that only this library has (#5326): `live`, `preload`, `geometrySeed`, `sparse` and a `contour` source.
test('createMap: a change of layers or sources with the options of a source that only this library has gets no E3830', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const tiles = ['https://example.com/{z}/{x}/{y}'];
        const sources = {
            v: {type: 'geojson', live: {glide: 1000, extrapolate: 3000, trail: {positions: 10}}, preload: true},
            o: {type: 'geojson', live: null},
            t: {type: 'vector', tiles, geometrySeed: true, sparse: false, preload: true},
            r: {type: 'raster', tiles, preload: true},
            d: {type: 'raster-dem', tiles, encoding: 'terrarium', preload: true},
            c: {type: 'contour', source: 'd', thresholds: {11: [200, 1000]}}
        };
        const layers = [{id: 'a', type: 'circle', source: 'v', paint: {'circle-radius': 4}}];
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {version: 8, sources: {}, layers: []}, {sources, layers});
        check(c, 4, {version: 8, sources: {}, layers: []}, {sources: {...sources, v: {type: 'geojson', live: {glide: 500}}}, layers});
        assert.deepEqual(warnings.filter(w => w.includes('E3830')), []);
        // (The compat entry checks a style with `validateStyle`, and `live` is not an option there.)
        const found: string[] = [];
        validateStyle({sources: {v: {type: 'geojson', data: {type: 'FeatureCollection', features: []}, live: {}}}, layers: []}, (where, why) => found.push(`${where}: ${why}`));
        assert.deepEqual(found, ['sources.v: unknown property "live"']);
    } finally { console.warn = warn; }
});

test('createMap: a misspelled operator gets a message with its name and the right one, and a list that is no expression keeps the text of the check (#5361)', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        const layers = [
            {id: 'a', type: 'circle', source: 's', paint: {'circle-color': ['interpolat', ['linear'], ['get', 'n'], 0, '#fff', 9, '#000'], 'circle-radius': ['gett', 'n'], 'circle-blur': ['*', 2, ['gett', 'n']]}},
            {id: 'b', type: 'line', source: 's', paint: {'line-dasharray': ['stepp', ['zoom'], ['literal', [1, 2]], 9, ['literal', [2, 2]]]}},
            {id: 'c', type: 'symbol', source: 's', layout: {'text-field': ['concatt', 'a', 'b'], 'text-variable-anchor': ['lef', 'top']}},
            {id: 'd', type: 'circle', source: 's', paint: {'circle-color': ['#fff', '#000'], 'circle-radius': [3, 4]}},
        ];
        check(c, 4, {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers});
        const text = (where: string, op: string, near: string) => `[map-jr-gl] E5361 the layer ${where}: "${op}" is not an operator of an expression, so the map cannot read the value. Write "${near}".`;
        assert.deepEqual(warnings.filter(w => w.includes('E5361')), [
            text('"a", paint.circle-color', 'interpolat', 'interpolate'), text('"a", paint.circle-radius', 'gett', 'get'), text('"a", paint.circle-blur', 'gett', 'get'),
            text('"b", paint.line-dasharray', 'stepp', 'step'), text('"c", layout.text-field', 'concatt', 'concat'),
        ]);
        const kept = warnings.filter(w => w.includes('E3830'));
        assert.equal(kept.length, 3, kept.join('\n'));
        assert.match(kept[0], /"c", layout\.text-variable-anchor\[0\]: expected one of/);
        assert.match(kept[1], /"d", paint\.circle-color: color expected, array found/);
        assert.match(kept[2], /"d", paint\.circle-radius: number expected, array found/);
    } finally { console.warn = warn; }
});

test('createMap: the operator "=" gets the advice "==", and a layer without an "id" is named by its place (review of #5437)', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked;
        check(c, 4, {version: 8, sources: {s: {type: 'geojson', data: {type: 'FeatureCollection', features: []}}}, layers: [
            {id: 'a', type: 'circle', source: 's', filter: ['=', ['get', 'a'], 1]},
            {type: 'circle', source: 's', paint: {'circle-radius': ['gett', 'n']}},
        ]});
        const text = (where: string, op: string, near: string) => `[map-jr-gl] E5361 ${where}: "${op}" is not an operator of an expression, so the map cannot read the value. Write "${near}".`;
        assert.deepEqual(warnings.filter(w => w.includes('E5361')), [text('the layer "a", filter[0]', '=', '=='), text('layers[1], paint.circle-radius', 'gett', 'get')]);
    } finally { console.warn = warn; }
});

test('createMap: a custom layer in "layers" gets a message that names plugins and plugin(), and one that a plugin added gets none (#5388)', () => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const c = {map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked, custom = (id: string) => ({id, type: 'custom', render() {}});
        check(c, 4, {version: 8, sources: {}, layers: [custom('of a plugin')]}, {layers: [custom('mine')]});
        assert.equal(warnings.length, 1, warnings.join('\n'));
        assert.match(warnings[0], /^\[map-jr-gl\] E5388 layers: the layer "mine" has the type "custom".* "plugins": plugins: \[plugin\(map => /);
    } finally { console.warn = warn; }
});
