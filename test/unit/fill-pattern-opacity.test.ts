// A fill-pattern layer with a data-driven fill-color or fill-opacity carries the fill-opacity of each feature in a buffer
// of its own (`Batch.opacity`), so that an image that is not a distance field draws with the opacity alone and ignores the
// alpha of fill-color, as MapLibre GL JS does (#2722). `Batch.color` keeps the alpha of the color times the opacity, which
// a distance-field image needs.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {cutFill, cutLine, cutRings, globeFill} from '../../src/tiles/subdivide.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED);

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const square = (v: number, dx: number) => ({type: 'Feature', properties: {v}, geometry: {type: 'Polygon',
    coordinates: [[[lng + dx, lat], [lng + dx + 0.01, lat], [lng + dx + 0.01, lat + 0.01], [lng + dx, lat + 0.01], [lng + dx, lat]]]}});
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(0, 0), square(1, 0.05)]} as any), z, tx, ty);
const neutral = (paint: Record<string, unknown>) => buildTile(data, z, [compileLayer({id: 'f', type: 'fill', source: 'g', paint})!], false).layers.f as any;
const distinct = (a: ArrayLike<number>, size: number) => [...new Set(Array.from({length: a.length / size}, (_, i) => Array.from(a).slice(i * size, i * size + size).join(',')))].sort();
const half = ['case', ['==', ['get', 'v'], 0], 'rgba(255,0,0,0.5)', 'rgba(0,0,255,0.5)'];

test('fill-pattern: a data-driven fill-color has the opacity in its own buffer, apart from the alpha of the color', () => {
    const paint = {'fill-pattern': 'brick', 'fill-color': half, 'fill-opacity': ['case', ['==', ['get', 'v'], 0], 1, 0.5]};
    const b = neutral(paint);
    assert.deepEqual(Array.from(b.opacity), [255, 128]);
    for (const g of [tessellate(b), tessellate(b, {grid: 4, cutFill, cutLine, cutRings, globeFill})] as any[]) {
        assert.equal(g.opacity.length, g.pos.length / 2, 'one byte for each vertex');
        assert.deepEqual(distinct(g.opacity, 1), ['128', '255']);
        // The color keeps the alpha of the color times the opacity for a distance-field image: 0.5 * 1 and 0.5 * 0.5.
        assert.deepEqual(distinct(g.color, 4), ['0,0,255,64', '255,0,0,128']);
    }
    // A color that depends on the feature, with a constant opacity: the buffer is 255 and the opacity stays in a uniform.
    assert.deepEqual(Array.from(neutral({'fill-pattern': 'brick', 'fill-color': half, 'fill-opacity': 0.5}).opacity), [255, 255]);
    assert.deepEqual(Array.from(neutral({'fill-pattern': 'brick', 'fill-opacity': ['get', 'v']}).opacity), [0, 255]);
});

test('fill-pattern: a layer without a pattern, or without a data-driven color or opacity, has no opacity buffer', () => {
    assert.equal(neutral({'fill-color': half}).opacity, undefined);
    assert.equal(neutral({'fill-pattern': 'brick', 'fill-color': 'red', 'fill-opacity': 0.5}).opacity, undefined);
    assert.equal(tessellate(neutral({'fill-color': half}))!.opacity, undefined);
});
