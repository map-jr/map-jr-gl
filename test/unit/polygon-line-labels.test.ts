// Labels along the rings of a polygon (`symbol-placement: line` on a fill feature; #3091): as in MapLibre GL JS, a ring
// is a closed line, so its last edge, back to its first point, has anchors too.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('a label along the ring of a polygon has anchors on the edge that closes the ring, as in MapLibre GL JS', () => {
    const z = 10, tx = 500, ty = 400, n = 2 ** z;
    const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    // A square inside the tile: its west edge is the last edge of the ring, from the south-west corner back to the north-west one.
    const ring = [[0.2, 0.2], [0.8, 0.2], [0.8, 0.8], [0.2, 0.8], [0.2, 0.2]].map(([x, y]) => [lngOf(tx + x), latOf(ty + y)]);
    const layer = compileLayer({id: 'c', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'Ab', 'text-size': 11, 'symbol-spacing': 60}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [ring]}} as any), z, tx, ty);
    const out = lineLabels(buildTile(data, z, [layer], false).labels.c, new EstimateShaper() as any, undefined, 22);
    const west = out.filter(l => Math.abs(l.x - 0.2 * 4096) < 2 && l.y > 0.25 * 4096 && l.y < 0.75 * 4096);
    assert.ok(west.length >= 3, `anchors on the west edge: ${west.length} of ${out.length}`);
});
