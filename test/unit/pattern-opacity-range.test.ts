// With `fill-pattern`, a `fill-opacity` of a feature outside 0 to 1 is clamped. It is a byte in the tile, where 1.2 was 0.2 and
// -0.1 was 0.9 (#5302).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('fill-pattern: an opacity for each feature is clamped to 0 to 1', () => {
    const square = (x: number, o: number) => ({type: 'Feature', properties: {o}, geometry: {type: 'Polygon', coordinates: [[[x, 1], [x + 5, 1], [x + 5, 5], [x, 5], [x, 1]]]}});
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(1, 1.2), square(11, -0.1), square(21, 0.2)]} as any), 0, 0, 0);
    const L = compileLayer({id: 'l', type: 'fill', source: 'g', paint: {'fill-pattern': 'p', 'fill-opacity': ['get', 'o']}} as any)!;
    assert.deepEqual([...buildTile(data, 0, [L], false).layers.l.opacity!], [255, 0, 51]);
});
