// A GeoJSON latitude past 90° is placed as MapLibre GL JS places it in Web Mercator: through its sine, so that 100° is
// 80°, and with y kept inside the world. The render tests text-offset/line-sharp-* have such lines (#1738).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareGeoJSON} from '../../src/tiles/geojson.ts';
import {mercY} from '../../src/geo/geo.ts';

test('GeoJSON in Web Mercator: a latitude of 100° is placed at 80°, and 90° at the edge of the world', () => {
    const [f] = prepareGeoJSON({type: 'LineString', coordinates: [[0, 100], [0, -100], [0, 90], [0, -90]]});
    const y = Array.from(f.rings[0]).filter((_, i) => i % 2);
    assert.ok(Math.abs(y[0] - mercY(80)) < 1e-12, `100° is at y ${y[0]}, not at ${mercY(80)}`);
    assert.ok(Math.abs(y[1] - mercY(-80)) < 1e-12, `-100° is at y ${y[1]}, not at ${mercY(-80)}`);
    assert.deepEqual(y.slice(2), [0, 1]);
});
