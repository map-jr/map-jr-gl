import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp, paintT} from '../../src/style/expr.ts';

// The expected factors are those of `interpolationFactor(zoom, 10, 11)` of a composite expression of
// @maplibre/maplibre-gl-style-spec 26.11.0, which the CompositeExpressionBinder of MapLibre GL JS sets as a uniform.
const w = ['get', 'w'], far = ['*', 100, w];
const at = (v: unknown, zoom: number, kind: 'number' | 'color' = 'number') => paintT(compileProp(v, kind, 1), 10, zoom);
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-4, `${a} is not ${b}`);

test('a paint value that reads the zoom and the feature follows its zoom curve between the zooms of the tile, as in MapLibre GL JS (#2738)', () => {
    near(at(['interpolate', ['exponential', 2], ['zoom'], 0, w, 20, far], 10.25), 0.189207);
    near(at(['interpolate', ['exponential', 2], ['zoom'], 0, w, 20, far], 10.5), 0.414214);
    near(at(['interpolate', ['cubic-bezier', 0.42, 0, 0.58, 1], ['zoom'], 0, w, 20, far], 10.25), 0.129162);
    near(at(['interpolate', ['linear'], ['zoom'], 0, w, 20, far], 10.25), 0.25);
    // A step stays at the value of the zoom of the tile, and a zoom past the next one gives the value there.
    assert.equal(at(['step', ['zoom'], w, 10.5, far], 10.75), 0);
    assert.equal(at(['interpolate', ['exponential', 2], ['zoom'], 0, w, 20, far], 12), 1);
    // A color has the factor of its curve too (circle-stroke-color), and so does an interpolate-hcl.
    near(at(['interpolate', ['exponential', 2], ['zoom'], 0, ['to-color', ['get', 'c']], 20, 'red'], 10.5, 'color'), 0.414214);
    near(at(['interpolate-hcl', ['exponential', 2], ['zoom'], 0, ['to-color', ['get', 'c']], 20, 'red'], 10.5, 'color'), 0.414214);
    // A legacy zoom-and-property function blends linearly, whatever its base.
    assert.equal(at({base: 2, property: 'w', stops: [[{zoom: 0, value: 0}, 0], [{zoom: 20, value: 1}, 100]]}, 10.25), 0.25);
});
