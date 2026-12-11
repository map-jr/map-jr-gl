// String coordinates become numbers, as in geojson-vt (#4258). Before, `lng + 180` joined text and the point landed far east.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareGeoJSON} from '../../src/tiles/geojson.ts';

test('GeoJSON: a string coordinate is the number', () => {
    const num = prepareGeoJSON({type: 'Point', coordinates: [1, 2]})[0].rings[0];
    const str = prepareGeoJSON({type: 'Point', coordinates: ['1', '2']})[0].rings[0];
    assert.deepEqual([...str], [...num]);
});
