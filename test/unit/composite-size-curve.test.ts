import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp, sizeT} from '../../src/style/expr.ts';

const f = (props: Record<string, unknown>) => ({properties: props}) as any;
// The size that a label of a tile at zoom `z` has at `zoom`: its sizes at `z` and `z` + 1, blended as placement does.
const blended = (v: unknown, z: number, zoom: number, feature: any) => {
    const p = compileProp(v, 'number', 16), a = p.eval(z, feature), b = p.eval(z + 1, feature);
    return a + (b - a) * sizeT(p, z, zoom);
};

test('a size that reads the zoom and the feature follows its zoom curve between the zooms of the tile, as in MapLibre GL JS (#2697)', () => {
    const feature = f({x: 5}), size = ['match', ['number', ['get', 'x']], 5, 24, 12];
    // The style of the render test text-size/composite-expression, at zoom 0.5 on a tile of zoom 0.
    const bezier = ['interpolate', ['cubic-bezier', 0, 0.9, 0.1, 1], ['zoom'], 0, 2, 1, size];
    const want = compileProp(bezier, 'number', 16).eval(0.5, feature);
    assert.ok(want > 20, `the curve is well above the straight line at 0.5 (${want})`);
    assert.ok(Math.abs(blended(bezier, 0, 0.5, feature) - want) < 1e-6);
    // Exponential stops that are farther apart than one zoom: a tile of zoom 12 at zoom 12.5.
    const exp = ['interpolate', ['exponential', 2], ['zoom'], 10, 4, 16, size];
    assert.ok(Math.abs(blended(exp, 12, 12.5, feature) - compileProp(exp, 'number', 16).eval(12.5, feature)) < 1e-6);
    // Beyond the last stop the size stays at the value of that stop.
    assert.equal(blended(exp, 16, 16.5, feature), 24);
    // A `step` of the zoom keeps the size at the zoom of the tile until the tile is built again.
    assert.equal(sizeT(compileProp(['step', ['zoom'], 2, 1, size], 'number', 16), 0, 0.9), 0);
    // A linear curve stays linear.
    assert.equal(sizeT(compileProp(['interpolate', ['linear'], ['zoom'], 0, 2, 1, size], 'number', 16), 0, 0.25), 0.25);
});
