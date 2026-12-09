// The development build of the main API checks the values of the style and of `sources` and `layers` of the description
// against the style specification, as the compat entry does, and warns once for each layer, property and fault (#3830).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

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
