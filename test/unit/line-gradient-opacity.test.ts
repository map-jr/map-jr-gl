// A `line-opacity` with a data expression on a layer with `line-gradient` draws each line with its own opacity, as the
// `lineGradient` shader of MapLibre GL JS does (#3242). The vertices of such a layer carry the place along the line in
// the red, green and blue bytes of their color, and the opacity of their feature in its alpha byte; an opacity that
// also reads the zoom has its value at the next zoom in `color1`, with the same place.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const line = (o: number, dy: number) => ({type: 'Feature', properties: {o}, geometry: {type: 'LineString', coordinates: [[lng - 0.05, lat + dy], [lng + 0.05, lat + dy]]}});
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [line(0.2, 0), line(1, 0.01)]} as any), z, tx, ty);
const gradient = ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f'];
const batch = (paint: Record<string, unknown>) => tessellate(buildTile(data, z, [compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-gradient': gradient, ...paint}})!], false).layers.l)! as {color?: Uint8Array; color1?: Uint8Array};
/** The alpha bytes of `c`, once each, in order. */
const alphas = (c: Uint8Array) => [...new Set(c.filter((_, i) => i % 4 === 3))].sort((a, b) => a - b);
/** The places along the line of `c`, once each. */
const places = (c: Uint8Array) => new Set(Array.from({length: c.length / 4}, (_, i) => c[i * 4] * 65536 + c[i * 4 + 1] * 256 + c[i * 4 + 2]));

test('line-gradient: a data line-opacity is the alpha of the vertices of each feature', () => {
    const b = batch({'line-opacity': ['get', 'o']});
    assert.deepEqual(alphas(b.color!), [51, 255]);
    assert.deepEqual([...places(b.color!)].sort((x, y) => x - y), [0, 16777215], 'the vertices still carry the place along the line');
    assert.equal(b.color1, undefined, 'an opacity that does not read the zoom has no color1');
    assert.deepEqual(alphas(batch({'line-opacity': 0.5}).color!), [255], 'a constant opacity stays a uniform');
    assert.deepEqual(alphas(batch({'line-color': ['match', ['get', 'o'], 1, '#000', 'rgba(0, 0, 0, 0.5)']}).color!), [255], 'line-color has no effect on a gradient');
});

test('line-gradient: a line-opacity of the zoom and the feature has its value at the next zoom in color1, with the same place', () => {
    const b = batch({'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, ['get', 'o'], 11, 1]});
    assert.deepEqual(alphas(b.color!), [51, 255]);
    assert.ok(b.color1, 'color1 is present');
    assert.equal(b.color1!.length, b.color!.length);
    assert.deepEqual(alphas(b.color1!), [255]);
    for (let i = 0; i < b.color!.length; i += 4) assert.deepEqual([...b.color1!.subarray(i, i + 3)], [...b.color!.subarray(i, i + 3)], `the place of vertex ${i / 4}`);
});
