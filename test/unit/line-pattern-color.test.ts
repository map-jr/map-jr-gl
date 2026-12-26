// A line with `line-pattern` has the colors of its image, also when `line-color` differs between features: as in MapLibre
// GL JS, the alpha of that color does not fade the image, and `line-opacity` does (#5538).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const line = (o: number, dy: number) => ({type: 'Feature', properties: {o, image: 'a'}, geometry: {type: 'LineString', coordinates: [[lng - 0.05, lat + dy], [lng + 0.05, lat + dy]]}});
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [line(0.2, 0), line(1, 0.01)]} as any), z, tx, ty);
const color = ['match', ['get', 'o'], 1, '#f00', 'rgba(0, 0, 0, 0.2)'];
const batch = (paint: Record<string, unknown>) => tessellate(buildTile(data, z, [compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-color': color, ...paint}})!], false).layers.l)! as {color?: Uint8Array};
/** The different colors of the vertices, in order. */
const colors = (b: {color?: Uint8Array}) => [...new Set(Array.from({length: (b.color?.length ?? 0) / 4}, (_, i) => b.color!.slice(i * 4, i * 4 + 4).join()))].sort();

test('line-pattern: a line-color of each feature has no effect, and a line-opacity of each feature is the alpha (#5538)', () => {
    for (const pattern of ['a', ['get', 'image']]) {
        assert.deepEqual(colors(batch({'line-pattern': pattern})), [], 'the vertices have no color');
        assert.deepEqual(colors(batch({'line-pattern': pattern, 'line-opacity': ['get', 'o']})), ['255,255,255,255', '255,255,255,51']);
    }
    assert.deepEqual(colors(batch({})), ['0,0,0,51', '255,0,0,255'], 'a line without an image keeps its colors');
});

test('line-pattern: with an image that ends or starts at a zoom, the line keeps its colors, and the image has the opacity alone (#5567)', () => {
    /** The opacity that the image takes at the zoom of the tile and at the next, of each line. */
    const image = (b: {pi?: Uint8Array}) => [...new Set(Array.from({length: (b.pi?.length ?? 0) / 4}, (_, i) => b.pi!.slice(i * 4, i * 4 + 4).join()))].sort();
    for (const pattern of [['step', ['zoom'], 'a', 10.5, ''], ['step', ['zoom'], '', 10.5, 'a']]) {
        const b = batch({'line-pattern': pattern});
        assert.deepEqual(colors(b), ['0,0,0,51', '255,0,0,255']);
        assert.deepEqual(image(b), ['0,255,255,0']);
        assert.deepEqual(image(batch({'line-pattern': pattern, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, ['get', 'o'], 11, 1]})), ['0,255,255,0', '0,51,255,0']);
    }
    // (A pattern for each feature is that of the zoom of the tile, also with a step of the zoom in it: no line is drawn without an image.)
    assert.deepEqual(colors(batch({'line-pattern': ['step', ['zoom'], ['get', 'image'], 10.5, '']})), []);
});
