// `text-letter-spacing` and cursive scripts (#1791). As in MapLibre GL JS, one letter of a cursive script (Arabic) turns
// the letter spacing off for the whole label, also for the Latin letters in it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('letter spacing is off for the whole label when it has an Arabic letter (#1791)', () => {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], 'text-letter-spacing': 0.5}})!;
    const names = ['abc', 'abc مرحبا', 'مرحبا'];
    const data = {type: 'FeatureCollection', features: names.map(name => ({type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [0.001, -0.001]}}))};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), 14, 8192, 8192), 14, [layer], false).labels.p as {text: string; spacing: number}[];
    assert.deepEqual(labels.map(l => l.spacing), [0.5, 0, 0]);
});
