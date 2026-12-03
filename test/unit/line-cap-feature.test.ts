// A `line-cap` that depends on the feature gives each line the ends of its own value (#2538), as in MapLibre GL JS:
// the render tests `line-cap/property-function` and `line-cap/line-dasharray/property-function`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('line-cap: a cap of each feature builds the line ends that the same cap builds for the whole layer', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const caps = ['round', 'butt', 'square'];
    const line = (cap: string, i: number) => ({type: 'Feature', properties: {cap}, geometry: {type: 'LineString',
        coordinates: [[lng - 0.05, lat + i * 0.02], [lng + 0.05, lat + i * 0.02]]}});
    const vertices = (features: object[], cap: unknown) => {
        const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
        const out = tessellate(buildTile(data, z, [compileLayer({id: 'l', type: 'line', source: 'g', layout: {'line-cap': cap}} as any)!], false).layers.l)!;
        return [...out.v];
    };
    const each = caps.flatMap((cap, i) => vertices([line(cap, i)], cap));
    assert.notDeepEqual(vertices(caps.map(line), 'butt'), each, 'the caps change the vertices');
    assert.deepEqual(vertices(caps.map(line), ['get', 'cap']), each, 'the vertices of each feature have the ends of its cap');
});
