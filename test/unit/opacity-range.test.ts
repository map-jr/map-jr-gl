// An opacity of a feature outside 0 to 1 is clamped, as in MapLibre GL JS. Each opacity is a byte in the tile, where 1.2 was 0.2
// and -0.1 was 0.9 (#5213).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('an opacity for each feature is clamped to 0 to 1', () => {
    const square = (x: number, o: number) => ({type: 'Feature', properties: {o}, geometry: {type: 'Polygon', coordinates: [[[x, 1], [x + 5, 1], [x + 5, 5], [x, 5], [x, 1]]]}});
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(1, 1.2), square(11, -0.1), square(21, 0.2)]} as any), 0, 0, 0);
    for (const type of ['fill-extrusion', 'fill', 'line', 'circle']) {
        const L = compileLayer({id: 'l', type, source: 'g', paint: {[`${type}-opacity`]: ['get', 'o']}} as any)!;
        assert.deepEqual([...buildTile(data, 0, [L], false).layers.l.color!].filter((_, i) => i % 4 === 3), [255, 0, 51], type);
    }
});
