// `anchor` of the style's `light` takes a zoom expression (#1699), and an `ambient-color` that is not a color gives the color of the light (#2861).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ambientOf, compileLight} from '../../src/style/style.ts';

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

test('light: an ambient-color that is not a color gives the color of the light', () => {
    const red = [1, 0, 0, 1], ambient = (value: unknown) => ambientOf(compileLight({'ambient-color': value}).p, 5, red);
    assert.equal(ambient('no color'), red);
    assert.equal(ambient(5), red);
    assert.equal(ambient(['case', false, '#00f', ['to-color', 'no color']]), red);
    assert.deepEqual(ambient('#00f'), [0, 0, 1, 1]);
    assert.deepEqual(ambient('#000'), [0, 0, 0, 1]);
    assert.equal(ambient(undefined), undefined);
});
