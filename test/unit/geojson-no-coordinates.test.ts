// A feature without coordinates is skipped, as in MapLibre GL JS (#4258). Before, it threw and the whole source failed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareGeoJSON} from '../../src/tiles/geojson.ts';

test('GeoJSON: a geometry without coordinates is skipped and the other features stay', () => {
    const valid = {type: 'Feature', properties: {a: 1}, geometry: {type: 'Point', coordinates: [1, 2]}};
    const bad = [
        {type: 'Point'}, {type: 'Point', coordinates: null}, {type: 'MultiPoint', coordinates: null}, {type: 'LineString', coordinates: null},
        {type: 'MultiLineString'}, {type: 'Polygon', coordinates: null}, {type: 'MultiPolygon', coordinates: []}, {type: 'LineString', coordinates: []},
    ];
    const data = {type: 'FeatureCollection', features: [...bad.map(geometry => ({type: 'Feature', properties: {}, geometry})), valid, {type: 'Feature', properties: {}, geometry: null}]};
    const out = prepareGeoJSON(data);
    assert.equal(out.length, 1);
    assert.equal(out[0].properties.a, 1);
    assert.equal(prepareGeoJSON({type: 'GeometryCollection', geometries: [{type: 'Point'}, {type: 'Point', coordinates: [0, 0]}]}).length, 1);
});
