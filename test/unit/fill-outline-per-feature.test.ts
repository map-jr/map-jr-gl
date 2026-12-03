// A `fill-outline-color` with a data expression gives each polygon its own outline color, as in MapLibre GL JS (#2721;
// the render tests `fill-outline-color/property-function` and `zoom-and-property-function`). The colors go into a
// buffer of the edges (`Batch.edge`), with the `fill-opacity` of each feature, on a flat map and on a globe.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate, type GLBatch} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {cutFill, cutLine, cutRings, globeFill} from '../../src/tiles/subdivide.ts';
import {NAMED} from '../../src/style/color-names.ts';
import {useColorNames} from '../../src/style/expr.ts';
useColorNames(NAMED); // (Node has no canvas to ask for the value of a color name)

test('fill-outline-color: a data expression gives the edges of each feature its own color', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (x: number) => x / n * 360 - 180, lat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const square = (v: number, x: number) => ({type: 'Feature', properties: {v}, geometry: {type: 'Polygon', coordinates: [[
        [lng(tx + x), lat(ty + 0.3)], [lng(tx + x + 0.3), lat(ty + 0.3)], [lng(tx + x + 0.3), lat(ty + 0.6)], [lng(tx + x), lat(ty + 0.6)], [lng(tx + x), lat(ty + 0.3)]]]}});
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(0, 0.1), square(1, 0.5)]} as any), z, tx, ty);
    const batches = (paint: Record<string, unknown>) => {
        const b = buildTile(data, z, [compileLayer({id: 'f', type: 'fill', source: 'g', paint})!], false).layers.f;
        return [tessellate(b), tessellate(b, {grid: 4, north: false, south: false, cutFill, cutLine, cutRings, globeFill})] as (GLBatch & {type: 'fill'})[];
    };
    // The distinct colors of the vertices that the edges use.
    const colors = (b: GLBatch & {type: 'fill'}) => [...new Set(Array.from(b.edges!, i => Array.from(b.edge!.subarray(i * 4, i * 4 + 4)).join(',')))].sort();

    for (const b of batches({'fill-color': 'rgba(0,0,0,0)', 'fill-outline-color': ['case', ['==', ['get', 'v'], 0], 'red', 'blue']}))
        assert.deepEqual(colors(b), ['0,0,255,255', '255,0,0,255']);
    for (const b of batches({'fill-outline-color': 'red', 'fill-opacity': ['case', ['==', ['get', 'v'], 0], 1, 0.5]}))
        assert.deepEqual(colors(b), ['255,0,0,128', '255,0,0,255'], 'a fill-opacity of each feature reaches the outline');
    for (const b of [...batches({'fill-outline-color': 'red'}), ...batches({'fill-color': ['get', 'c']})])
        assert.equal(b.edge, undefined, 'a constant outline color, and no outline color, stay a uniform');
});
