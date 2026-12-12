// A part of a geometry that is null or text where an array belongs leaves out its feature with one warning, and the other
// features stay (#4280). Before, it threw and the whole source failed. MapLibre GL JS fails the whole source for most of these.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareGeoJSON} from '../../src/tiles/geojson.ts';

test('GeoJSON: a null or text part leaves out its feature only', () => {
    const valid = {type: 'Feature', properties: {a: 1}, geometry: {type: 'Point', coordinates: [1, 2]}};
    const bad: any[] = [
        {type: 'Polygon', coordinates: [null]}, {type: 'MultiPolygon', coordinates: [null]}, {type: 'MultiPolygon', coordinates: [[null]]},
        {type: 'LineString', coordinates: [[0, 0], null]}, {type: 'MultiLineString', coordinates: [null]}, {type: 'MultiPoint', coordinates: [null]},
        {type: 'Polygon', coordinates: ['abc']}, {type: 'Polygon', coordinates: [[null, [0, 0], [1, 1]]]}, {type: 'Polygon', coordinates: [[[0, 0], [1, 1], null]]},
        {type: 'GeometryCollection', geometries: [{type: 'Point', coordinates: [0, 0]}, {type: 'Polygon', coordinates: [null]}]},
        {type: 'GeometryCollection', geometries: 'abc'},
    ];
    const warned: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => { warned.push(m); };
    try {
        for (const geometry of bad) {
            const out = prepareGeoJSON({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry}, valid]});
            assert.equal(out.length, 1, JSON.stringify(geometry));
            assert.equal(out[0].properties.a, 1);
        }
    } finally { console.warn = warn; }
    assert.equal(warned.length, 1, 'one warning');
    assert.match(warned[0], /^\[map-jr-gl\] E4280 /);
});
