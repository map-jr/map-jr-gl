// `symbol-placement: point` on a line (#1773): MapLibre GL JS puts the label at the first point of each line of the
// feature (`addFeature` in `symbol_bucket`), not at the middle of the line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('a point label of a MultiLineString sits at the first point of each line, as in MapLibre GL JS', () => {
    // At z0 the tile is 4096 units across 360 degrees of longitude.
    const geometry = {type: 'MultiLineString', coordinates: [[[-90, 10], [0, 10], [90, 10]], [[-45, -20], [45, -20]]]};
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'Name', 'text-size': 12}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], 22).labels.p as any[];
    const xs = labels.map(l => Math.round(l.x)).sort((a, b) => a - b);
    assert.deepEqual(xs, [1024, 1536], `the labels are at x ${xs.join(', ')}`);
    for (const l of labels) assert.equal(l.angle, null);
});
