// Symbol layers with the same source, filter, zoom range and layout are placed as one unit, as in MapLibre GL JS (#5654).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, n = 2 ** z, tx = n / 2, ty = n / 2, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const center: [number, number] = [(tx + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI];
const text = {'text-field': ['get', 'name'], 'text-size': 16}, icon = {'icon-image': 'a'}, line = {...text, 'symbol-placement': 'line-center'};
const layer = (id: string, layout: object, more: object = {}) => compileLayer({id, type: 'symbol', source: 'g', layout, ...more} as any)!;

/** The labels that show, as `layer:name`, from the lowest layer up. */
function shown(layers: ReturnType<typeof layer>[], pitch = 0, along = false) {
    const features = [['Main Street', 0, 2], ['Main Square', 0.0004, 1]].map(([name, d, k]) => ({type: 'Feature', properties: {name, k}, geometry: along ? {type: 'LineString', coordinates: [-0.008, 0.008].map(e => [center[0] + e, center[1] + +d])} : {type: 'Point', coordinates: [center[0] + +d, center[1]]}}));
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty), tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, pitch);
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    return {placed, list: layers.flatMap(L => placed.filter(p => p.layer === L.id).map(p => `${L.id}:${features[p.src.at].properties.name}`)).join(' ')};
}

for (const pitch of [0, 60]) {
    test(`at pitch ${pitch}, a unit takes the turn of its lowest layer`, () => {
        for (const [layout, along] of [[text, false], [icon, false], [{...text, ...icon}, false], [line, true]] as const) {
            const what = JSON.stringify(layout), a = layer('a', layout), b = layer('b', layout, {paint: {'text-translate': [3, 3], 'icon-translate': [3, 3]}}), other = layer('z', {...layout, 'text-padding': 3, 'icon-padding': 3});
            assert.equal(shown([a, other, b], pitch, along).list, 'z:Main Street', `${what}: a layer between the two hides both`);
            assert.equal(shown([other, a, b], pitch, along).list, 'a:Main Street b:Main Street', `${what}: a layer under the two is hidden`);
            assert.equal(shown([a, b, layer('c', layout)], pitch, along).list, 'a:Main Street b:Main Street c:Main Street', `${what}: three layers`);
        }
    });
    test(`at pitch ${pitch}, the boxes of a unit are those of its lowest layer`, () => {
        for (const paint of [{}, {'text-translate': [40, 50], 'icon-translate': [40, 50]}]) for (const layout of [text, icon, {...text, ...icon}]) {
            const a = layer('a', layout, {paint}), b = layer('b', layout, {paint: {'text-translate': [-9, 0], 'icon-translate': [-9, 0]}}), [alone] = shown([a], pitch).placed, {placed} = shown([a, b], pitch);
            assert.equal(placed.length, 2);
            for (const p of placed) { assert.deepEqual(p.boxes, alone.boxes); assert.deepEqual(p.iconBox, alone.iconBox); }
        }
    });
}

test('the order of the keys of a layout does not matter, and another layout, filter or zoom range is another unit', () => {
    const a = layer('a', {...text, 'text-padding': 2}), both = 'a:Main Street b:Main Street';
    assert.equal(shown([a, layer('b', {'text-padding': 2, ...Object.fromEntries(Object.entries(text).reverse())})]).list, both);
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 3})]).list, 'b:Main Street');
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 2}, {minzoom: 3})]).list, 'b:Main Street');
    assert.equal(shown([a, layer('b', {...text, 'text-padding': 2}, {metadata: {'map-jr:and-filter': ['==', ['get', 'k'], 1]}})]).list, 'b:Main Square');
});

test('symbol-sort-key and symbol-z-order: every layer of a unit shows the label that wins', () => {
    for (const more of [{'symbol-sort-key': ['get', 'k']}, {'symbol-z-order': 'viewport-y'}]) {
        const layout = {...text, ...more}, alone = shown([layer('a', layout)]).list;
        assert.equal(shown([layer('a', layout), layer('b', layout)]).list, `${alone} ${alone.replace('a:', 'b:')}`);
    }
});
