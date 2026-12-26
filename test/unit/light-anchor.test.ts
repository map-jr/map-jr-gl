// `anchor` of the style's `light` takes a zoom expression (#1699).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLight} from '../../src/style/style.ts';

const lightOnMap = (light: object, zoom: number) => compileLight(light).p.anchor.eval(zoom) === 'map';

test('light: anchor is viewport by default and follows a constant', () => {
    assert.equal(lightOnMap({}, 5), false);
    assert.equal(lightOnMap({anchor: 'map'}, 5), true);
    assert.equal(lightOnMap({anchor: 'viewport'}, 5), false);
});

test('light: anchor follows a zoom step', () => {
    const light = {anchor: ['step', ['zoom'], 'viewport', 10, 'map']};
    assert.equal(lightOnMap(light, 9), false);
    assert.equal(lightOnMap(light, 11), true);
});
