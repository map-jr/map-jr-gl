// The `fill-extrusion-ambient-occlusion-*` properties and the light property `shadow-intensity` of the style specification
// 27.3.0 and `heatmap-geometry-mode` of 27.5.0 are accepted and not drawn. The development build says so once (#4498, #4499,
// #5193). The ambient light of 27.6.0 is drawn (#5191).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {check, type Checked} from '../../src/page/mistakes.ts';

const run = (f: (c: Checked) => void) => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try { f({map: {}, warned: new Set<string>(), spec: () => ({}), ready: () => false} as unknown as Checked); } finally { console.warn = warn; }
    return warnings;
};

test('fill-extrusion-ambient-occlusion-*: the main API warns once for each layer and property, and not for an unknown property', () => {
    const style = {layers: [
        {id: 'a', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-ambient-occlusion-wall-intensity': 0.5, 'fill-extrusion-ambient-occlusion-wall-radius-transition': {duration: 0}, 'fill-extrusion-height': 5}},
        {id: 'b', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-ambient-occlusion-ground-radius': 4}},
        {id: 'c', type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-height': 5}},
    ]};
    const warnings = run(c => { check(c, 4, style); check(c, 4, style); });
    assert.deepEqual(warnings.filter(w => w.includes('ambient')), [
        '[map-jr-gl] E4498 the fill-extrusion layer "a": "fill-extrusion-ambient-occlusion-wall-intensity" has no effect: the map does not draw ambient occlusion yet (#4498). Remove the property.',
        '[map-jr-gl] E4498 the fill-extrusion layer "b": "fill-extrusion-ambient-occlusion-ground-radius" has no effect: the map does not draw ambient occlusion yet (#4498). Remove the property.',
    ]);
    assert.equal(warnings.filter(w => w.includes('no such property')).length, 0);
});

test('light.shadow-intensity: the main API warns once that it has no effect', () => {
    const base = {style: {version: 8, sources: {}, layers: []}};
    const warnings = run(c => { check(c, 2, {...base, light: {intensity: 0.5, 'shadow-intensity': 0.5}}); check(c, 2, {...base, light: {intensity: 0.4, 'shadow-intensity': 0.5}}); });
    assert.deepEqual(warnings, ['[map-jr-gl] E4499 light: "shadow-intensity" has no effect: the map does not draw shadows yet (#4499). Remove the property.']);
});

test('light.ambient-color and light.ambient-intensity are drawn: no warning, and a wrong value gets the message of a root value (#5191)', () => {
    const base = {style: {version: 8, sources: {}, layers: []}};
    assert.deepEqual(run(c => check(c, 2, {...base, light: {'ambient-color': '#00f', 'ambient-intensity': ['interpolate', ['linear'], ['zoom'], 10, 0, 16, 1]}})), []);
    const warnings = run(c => check(c, 2, {...base, light: {'ambient-color': 'no color', 'ambient-intensity': 2}}));
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /E3244 light: "ambient-color": color expected, "no color" found/);
    assert.match(warnings[1], /E3244 light: "ambient-intensity": 2 is greater than the maximum value 1/);
});

test('heatmap-geometry-mode: the main API warns once for each layer whose mode is not point, the default', () => {
    const heatmap = (id: string, mode?: string) => ({id, type: 'heatmap', source: 's', layout: mode ? {'heatmap-geometry-mode': mode} : {}});
    const style = {layers: [heatmap('a', 'polygon'), heatmap('b', 'point'), heatmap('c')]};
    assert.deepEqual(run(c => { check(c, 4, style); check(c, 4, style); }),
        ['[map-jr-gl] E5193 the heatmap layer "a": "heatmap-geometry-mode" has no effect: the map draws each vertex as a point (#5193). Remove the property.']);
});
