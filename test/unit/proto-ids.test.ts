// A layer, a source or a property whose name every object has ("__proto__", "constructor", "toString") is found by
// its name as any other: the objects that are keyed by these names have no prototype, or are read with
// `Object.hasOwn` (#3577). A layer `__proto__` made the build of each GeoJSON tile fail.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, packLabels, toGL, unpackLabels} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {resolveStyle} from '../../src/style/resolve.ts';
import {VARIANT, variantName} from '../../src/style/markers.ts';

const names = ['__proto__', 'constructor', 'toString'];
const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {k: 'a'}, geometry: {type: 'Polygon', coordinates: [[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]}} as any), 0, 0, 0);
const point = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {k: 'a'}, geometry: {type: 'Point', coordinates: [0, 0]}} as any), 0, 0, 0);

test('a fill, a line and a circle layer with the id "__proto__", "constructor" or "toString" get their batch', () => {
    for (const id of names) for (const type of ['fill', 'line', 'circle'] as const) {
        const ir = buildTile(type === 'circle' ? point : data, 0, [compileLayer({id, type, source: 'g'})!], false);
        assert.ok(Object.hasOwn(ir.layers, id), `${type} "${id}": the build has the batch`);
        const {tile} = toGL(ir);
        assert.deepEqual(Object.keys(tile.layers), [id], `${type} "${id}": the tile has one batch, by the id of the layer`);
        assert.equal(tile.layers[id].type, type === 'fill' ? 'fill' : type);
    }
});

test('the labels of a symbol layer with such an id go through packLabels and unpackLabels', () => {
    for (const id of names) {
        const ir = buildTile(point, 0, [compileLayer({id, type: 'symbol', source: 'g', layout: {'text-field': 'A'}})!], false);
        assert.equal(ir.labels[id]?.length, 1, `"${id}": the build has the label`);
        const back = unpackLabels(structuredClone(packLabels(ir.labels)));
        assert.deepEqual(Object.keys(back), [id]);
        assert.equal(back[id].length, 1);
    }
});

test('a tile of other layers has no batch and no labels for such an id', () => {
    const {tile} = toGL(buildTile(data, 0, [compileLayer({id: 'f', type: 'fill', source: 'g'})!], false));
    for (const id of names) {
        assert.equal(tile.layers[id], undefined, `no batch "${id}"`);
        assert.equal(tile.labels[id], undefined, `no labels "${id}"`);
    }
});

test('a property of such a name is one only when the feature has it', () => {
    const color = (paint: unknown) => compileLayer({id: 'f', type: 'fill', source: 'g', paint: {'fill-color': paint}})!.p.color.eval(0, {type: 3, properties: {k: 'a'}} as any);
    assert.deepEqual(color(['case', ['has', 'constructor'], '#f00', '#00f']), color('#00f'), '["has", "constructor"] is false');
    assert.deepEqual(color(['case', ['==', ['get', 'toString'], null], '#00f', '#f00']), color('#00f'), '["get", "toString"] is null');
    assert.deepEqual(color(['case', ['has', 'toString', ['literal', {}]], '#f00', '#00f']), color('#00f'), 'the same for an object');
    assert.deepEqual(color(['case', ['has', 'k'], '#00f', '#f00']), color('#00f'), 'a property that the feature has is one');
    assert.deepEqual(color(['case', ['==', ['global-state', 'constructor'], null], '#00f', '#f00']), color('#00f'), '["global-state", "constructor"] is null');
    const legacy = compileLayer({id: 'f', type: 'fill', source: 'g', filter: ['has', 'constructor']})!;
    assert.equal(legacy.filter!({zoom: 0, f: {type: 3, properties: {k: 'a'}}} as any), false, 'the filter ["has", "constructor"] of the old syntax is false');
});

test('the resolved style has a source "__proto__" and no source "constructor" that the style does not give', async () => {
    const style = await resolveStyle(JSON.parse('{"version": 8, "sources": {"__proto__": {"type": "geojson", "data": {"type": "FeatureCollection", "features": []}}}, "layers": []}'), fetch, 'http://localhost/');
    assert.deepEqual(Object.keys(style.sources), ['__proto__']);
    assert.equal(style.sources.__proto__.type, 'geojson');
    assert.equal(style.sources.constructor, undefined);
});

test('a slot of an image template named "constructor" takes the property only when the feature has it', () => {
    const templates = {pin: ['constructor', 'toString']};
    assert.equal(variantName('pin', templates, {}), ['pin', '', ''].join(VARIANT));
    assert.equal(variantName('pin', templates, JSON.parse('{"constructor": "red"}')), ['pin', 'red', ''].join(VARIANT));
});
