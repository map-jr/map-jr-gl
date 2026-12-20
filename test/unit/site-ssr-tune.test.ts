// The logic of the page /ssr of the docs site (website/app/utils/ssr-tune.ts): the overrides of a layer that the visitor
// sets, and the code that the page gives to copy.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {changeKeys, codeOf, ignoring, keysOf, layerDefaults, layersOf, overridesOf, precisionOf, precisionSteps} from '../../website/app/utils/ssr-tune.ts';
import {renderFirstView} from '../../src/server.ts';

const style = {version: 8, sources: {}, layers: [
    {id: 'roads', type: 'line', source: 'streets', 'source-layer': 'roads', maxzoom: 16},
    {id: 'land', type: 'fill', source: 'streets', 'source-layer': 'land', metadata: {'map-jr:first-view': {maxzoom: 12}}},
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
    // A value that `map-jr:first-view` of the style has already is no change.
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

test('/ssr: an ignored layer takes the precision of the page, else that of the root of the style (#3735)', async () => {
    // A ring with points at a third of a pixel at zoom 10, in a layer whose `map-jr:first-view` sets a precision of 3.
    const px = 360 / 512 / 2 ** 10, ring = [[-50.3, -60.1], [40.7, -55.6], [30.2, -20.9], [-45.8, -25.4], [-50.3, -60.1]].map(([x, y]) => [x! * px, y! * px]);
    const styled = (root?: object) => ({version: 8, ...root && {metadata: {'map-jr:first-view': root}}, sources: {g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [ring]}}}},
        layers: [{id: 'fill', type: 'fill', source: 'g', paint: {'fill-color': '#ff0000'}, metadata: {'map-jr:first-view': {precision: 3, simplify: 5}}}]});
    const ignored = (style: object, pagePrecision: number) => overridesOf(ignoring(layersOf(style), new Set(['fill'])), {}, layerDefaults(style, pagePrecision));
    // The step of the paths of the layer, as the page renders it (the option `precision` only when it is not 1): the scale of
    // the `matrix` of its group, in pixels for one path unit.
    const step = async (style: object, pagePrecision: number) => {
        const options = {style, center: [0, 0] as [number, number], zoom: 10.4, width: 300, height: 300, overrides: ignored(style, pagePrecision)};
        const {html} = await renderFirstView(pagePrecision !== 1 ? {...options, precision: pagePrecision} : options);
        const m = /<g data-layer="fill"[\s\S]*?matrix\(([^ ]+) ([^ ]+)/.exec(html);
        assert.ok(m, 'the layer has paths');
        return Math.round(Math.hypot(+m[1]!, +m[2]!) * 1000) / 1000;
    };
    assert.equal(await step(styled(), 2), 2, 'the precision of the page');
    assert.equal(await step(styled({precision: 0.5}), 1), 0.5, 'the precision of the root of the style');
    assert.equal(await step(styled(), 1), 1, 'the default of a first view');
    // The `simplify` of the root is the value of a layer without its own.
    assert.deepEqual(ignored(styled({simplify: 1}), 1), {fill: {simplify: 1, precision: 1}});
});
