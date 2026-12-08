// The logic of the page /ssr of the docs site (website/app/utils/ssr-tune.ts): the overrides of a layer that the visitor
// sets, and the code that the page gives to copy.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changeKeys, codeOf, keysOf, layersOf, overridesOf, precisionOf, precisionSteps} from '../../website/app/utils/ssr-tune.ts';

const style = {version: 8, sources: {}, layers: [
    {id: 'roads', type: 'line', source: 'streets', 'source-layer': 'roads', maxzoom: 16},
    {id: 'land', type: 'fill', source: 'streets', 'source-layer': 'land', metadata: {'map-jr:ssr': {maxzoom: 12}}},
    {id: 'relief', type: 'hillshade', source: 'dem'},
    {id: 'sky', type: 'background'},
]};

test('/ssr: every type of layer has the field maxzoom after minzoom (#3606)', () => {
    assert.ok(changeKeys.includes('maxzoom'));
    for (const type of ['line', 'fill', 'symbol', 'hillshade', 'raster', 'background']) {
        const keys = keysOf(type);
        assert.equal(keys.indexOf('maxzoom'), keys.indexOf('minzoom') + 1, type);
    }
});

test('/ssr: a maxzoom of the visitor is in the overrides and in the code to copy (#3606)', () => {
    const layers = layersOf(style);
    assert.equal(layers.find(layer => layer.id === 'roads')?.maxzoom, 16);
    // A value that `map-jr:ssr` of the style has already is no change.
    const overrides = overridesOf(layers, {roads: {maxzoom: 14}, land: {maxzoom: 12}, sky: {maxzoom: 3}});
    assert.deepEqual(overrides, {roads: {maxzoom: 14}, sky: {maxzoom: 3}});
    const options = {style: 'https://example.com/style.json', center: [2.35, 48.85] as [number, number], zoom: 15, width: 800, height: 500, tileZoomOffset: 0, overrides, detail: 'style' as const, scheme: 'light' as const, flat: false, embed: false};
    for (const form of ['vue', 'server'] as const) {
        const code = codeOf(form, options);
        assert.match(code, /roads[^\n]*maxzoom: 14/, form);
        assert.match(code, /sky[^\n]*maxzoom: 3/, form);
    }
});

test('/ssr: a precision other than 1 is in each form of the code and in the address (#3712)', () => {
    const options = {style: 'https://example.com/style.json', center: [2.35, 48.85] as [number, number], zoom: 15, width: 800, height: 500, tileZoomOffset: 0, overrides: {}, detail: 'style' as const, scheme: 'light' as const, flat: false, embed: false};
    for (const form of ['vue', 'server'] as const) {
        assert.match(codeOf(form, {...options, precision: 2}), /\n {2}precision: 2,\n/, form);
        // 1 is the default of a first view, so the code leaves it out.
        assert.doesNotMatch(codeOf(form, {...options, precision: 1}), /precision/, form);
    }
    assert.ok((precisionSteps as readonly number[]).includes(1));
    assert.equal(precisionOf('2'), 2);
    assert.equal(precisionOf('0.5'), 0.5);
    // A value that the page does not offer, from an address that anyone can write, is the default.
    for (const value of [null, '', '0', '7', 'abc', '1e9']) assert.equal(precisionOf(value), 1, String(value));
});
