// `buildTile` keeps its optimized code in JavaScriptCore (#3480), as `test/unit/build-tile-deopt.test.ts` checks for V8.
// The case builds the tile and the layers of that test 1,200 times, as a tile worker builds tile after tile.
import {compileLayer} from '../../../src/style/style.ts';
import {buildTile} from '../../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../../src/tiles/geojson.ts';
import {done, report} from './hooks.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const features = [];
for (let i = 0; i < 40; i++) {
    const dy = (i - 20) * 0.002, properties = {kind: i % 4 ? 'minor' : 'major', name: 'Rue ' + i, rank: 40 - i};
    features.push({type: 'Feature', properties, geometry: {type: 'LineString', coordinates: [[lng - 0.05, lat + dy], [lng + 0.05, lat + dy]]}});
    features.push({type: 'Feature', properties, geometry: {type: 'Point', coordinates: [lng + (i - 20) * 0.002, lat + dy]}});
}
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
const layers = [
    compileLayer({id: 'major', type: 'line', source: 'g', filter: ['==', ['get', 'kind'], 'major'], paint: {'line-offset': ['interpolate', ['linear'], ['zoom'], 9, ['get', 'rank'], 12, 0]}} as any)!,
    compileLayer({id: 'none', type: 'line', source: 'g', filter: ['==', ['get', 'kind'], 'other']} as any)!,
    compileLayer({id: 'sorted', type: 'line', source: 'g', layout: {'line-sort-key': ['get', 'rank']}, paint: {'line-blur': ['get', 'rank']}} as any)!,
    compileLayer({id: 'fill', type: 'fill', source: 'g'} as any)!,
    compileLayer({id: 'dots', type: 'circle', source: 'g', paint: {'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 9, ['get', 'rank'], 12, 1]}} as any)!,
    compileLayer({id: 'names', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], 'text-transform': 'uppercase', 'icon-image': ['concat', 'dot-', ['get', 'kind']]}} as any)!,
];
for (let i = 0; i < 1200; i++) buildTile(data, z, layers, z + 0.5);
report('buildTile', buildTile);
done();
