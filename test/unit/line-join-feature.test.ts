// A `line-join` that depends on the feature gives each line the corners of its own value (#4146), as in MapLibre GL JS:
// the render tests `line-join/property-function` and `line-join/property-function-dasharray`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {renderToSVG} from '../../src/server.ts';

const joins = ['round', 'miter', 'bevel'];

test('line-join: a join of each feature builds the corners that the same join builds for the whole layer', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    // A corner of 135 degrees, whose miter is longer than the miter limit: a bevel for miter and bevel, a fan for round.
    const line = (join: string, i: number) => ({type: 'Feature', properties: {join}, geometry: {type: 'LineString',
        coordinates: [[lng - 0.05, lat + i * 0.03], [lng, lat + i * 0.03], [lng - 0.04, lat + i * 0.03 + 0.01]]}});
    for (const dash of [undefined, [1, 1]]) {
        const vertices = (features: object[], join: unknown) => {
            const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
            const layer = {id: 'l', type: 'line', source: 'g', layout: {'line-join': join}, paint: dash ? {'line-dasharray': dash} : {}};
            const out = tessellate(buildTile(data, z, [compileLayer(layer as any)!], false).layers.l)!;
            return [...out.v];
        };
        const each = joins.flatMap((join, i) => vertices([line(join, i)], join));
        assert.notDeepEqual(vertices(joins.map(line), 'miter'), each, 'the joins change the vertices');
        assert.deepEqual(vertices(joins.map(line), ['get', 'join']), each, `the vertices of each feature have the corners of its join (dasharray ${dash})`);
    }
});

test('line-join: the server renderer writes the join of each feature on its path', async () => {
    const features = joins.map((join, i) => ({type: 'Feature', properties: {join}, geometry: {type: 'LineString', coordinates: [[-60 + i * 40, -20], [-60 + i * 40, 20], [-40 + i * 40, 0]]}}));
    const {svg} = await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 300, style: {version: 8,
        sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
        layers: [{id: 'l', type: 'line', source: 'l', layout: {'line-join': ['get', 'join']}, paint: {'line-color': '#000', 'line-width': 8, 'line-dasharray': [1, 1]}}]}} as any);
    const paths = [...svg.matchAll(/<path [^>]*stroke-dasharray[^>]*>/g)].map(m => m[0]);
    // (The lines cross the tiles, so each feature has a path in each tile that it crosses.)
    assert.ok(paths.length >= 3, svg);
    for (const [join, attr] of [['round', 'stroke-linejoin="round"'], ['bevel', 'stroke-linejoin="bevel"'], ['miter', 'stroke-miterlimit="2"']])
        assert.ok(paths.some(d => d.includes(attr)), `a path with the ${join} join: ` + paths.join('\n'));
    assert.ok(paths.every(d => /stroke-linejoin|stroke-miterlimit/.test(d)), 'each path has its join');
});

test('line-join: the mask of the gap of a line with line-gap-width has the join of its feature', async () => {
    const features = joins.map((join, i) => ({type: 'Feature', properties: {join}, geometry: {type: 'LineString', coordinates: [[-60 + i * 40, -20], [-60 + i * 40, 20], [-40 + i * 40, 0]]}}));
    const {svg} = await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 300, style: {version: 8,
        sources: {l: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
        layers: [{id: 'l', type: 'line', source: 'l', layout: {'line-join': ['get', 'join']}, paint: {'line-color': '#000', 'line-width': 4, 'line-gap-width': 6}}]}} as any);
    const masks = [...svg.matchAll(/<mask [^>]*>.*?<\/mask>/g)].map(m => m[0]);
    assert.ok(masks.length >= 3, svg);
    for (const join of ['round', 'bevel']) assert.ok(masks.some(d => d.includes(`stroke-linejoin="${join}"`)), `a mask with the ${join} join: ` + masks.join('\n'));
});
