import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileProp} from '../../src/style/expr.ts';

// A `to-color` that converts nothing is an error in MapLibre GL JS, so only the feature that has it takes the default of
// the property (black for fill-color). Before the fix, the interpolation threw on the null and the whole tile failed (#2918).
const bad = {type: 1, properties: {colour: 'not a color'}}, good = {type: 1, properties: {colour: '#00aa00'}};
const toColor = ['to-color', ['get', 'colour']];
const black = [0, 0, 0, 1];

test('an interpolation or a step that has a failed to-color takes the default of the property (#2918)', () => {
    for (const op of ['interpolate', 'interpolate-hcl', 'interpolate-lab', 'interpolate-oklab', 'interpolate-oklch']) {
        const prop = compileProp([op, ['linear'], ['get', 'x'], 0, '#ff0000', 1, toColor], 'color', 'rgba(0,0,0,1)');
        const at = (f: any, x: number) => prop.eval(0, {...f, properties: {...f.properties, x}});
        assert.deepEqual(at(bad, 0.5), black, op);
        const mixed = at(good, 0.5);
        assert.notDeepEqual(mixed, black, op);
        assert.ok(mixed[0] > 0 && mixed[3] === 1, op);
        // The end of the curve that is a valid color is still drawn, and the end that fails takes the default.
        assert.deepEqual(at(bad, 0), [1, 0, 0, 1], op);
        assert.deepEqual(at(bad, 1), black, op);
    }
    const step = compileProp(['step', ['get', 'x'], toColor, 1, '#ff0000'], 'color', 'rgba(0,0,0,1)');
    assert.deepEqual(step.eval(0, {type: 1, properties: {...bad.properties, x: 0}}), black);
    assert.deepEqual(step.eval(0, {type: 1, properties: {...bad.properties, x: 2}}), [1, 0, 0, 1]);
    assert.notDeepEqual(step.eval(0, {type: 1, properties: {...good.properties, x: 0}}), black);
});
