// A point label of a polygon (`symbol-placement: point` on a fill feature; #3647): as in MapLibre GL JS, a MultiPolygon
// gets one label for each polygon, and a hole gets none.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('a MultiPolygon gets a point label for each polygon and none for a hole, as in MapLibre GL JS', () => {
    const z = 10, tx = 500, ty = 400, n = 2 ** z;
    const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const square = (x0: number, y0: number, x1: number, y1: number) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => [lngOf(tx + x), latOf(ty + y)]);
    // Two squares in the tile; the first has a hole, and its label is in a corner of the ring (#5533).
    const coordinates = [[square(0.1, 0.1, 0.4, 0.4), square(0.2, 0.2, 0.3, 0.3)], [square(0.6, 0.6, 0.9, 0.9)]];
    const layer = compileLayer({id: 'c', type: 'symbol', source: 'g', layout: {'text-field': 'Ab'}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'MultiPolygon', coordinates}} as any), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels.c;
    assert.deepEqual(labels.map(l => [Math.round(l.x / 4096 * 100), Math.round(l.y / 4096 * 100)]), [[34, 16], [75, 75]]);
});
