// A position that is not two finite numbers leaves out its feature with one warning (#4283). Before, NaN or Infinity went
// into the tiles. MapLibre GL JS draws such a feature with NaN coordinates and no warning; a string of digits stays a number.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareGeoJSON} from '../../src/tiles/geojson.ts';

test('GeoJSON: a position that is not finite leaves out its feature', () => {
    const valid = {type: 'Feature', properties: {a: 1}, geometry: {type: 'Point', coordinates: ['1', 2]}};
    const bad: any[] = [
        {type: 'LineString', coordinates: [[0, 0], 5]}, {type: 'LineString', coordinates: [[0, 0], [Infinity, 1]]}, {type: 'Point', coordinates: [NaN, 1]},
        {type: 'Point', coordinates: [1]}, {type: 'Point', coordinates: ['x', 1]}, {type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, -Infinity]]]},
        {type: 'MultiPoint', coordinates: [[0, 0], [0, NaN]]},
    ];
    const warned: string[] = [];
    const warn = console.warn;
    console.warn = (m: string) => { warned.push(m); };
    try {
        for (const geometry of bad) {
            const out = prepareGeoJSON({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry}, valid]});
            assert.equal(out.length, 1, JSON.stringify(geometry));
            assert.equal(out[0].properties.a, 1);
            assert.ok([...out[0].rings[0]].every(Number.isFinite));
        }
    } finally { console.warn = warn; }
    // (The first shape, a number for a position, is E4280: it is not an array.)
    assert.equal(warned.length, 2, 'one warning for each code');
    assert.ok(warned.some(m => m.startsWith('[map-jr-gl] E4283 ')));
});
