// `text-transform` changes the case of the text of each `format` section and leaves the style mark before it as it is
// (`scale|font|color|align`): the font is a fontstack name and the alignment is a keyword (#4253).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

test('buildTile: text-transform keeps the style mark of a format section', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const features = [{type: 'Feature', properties: {name: 'New York'}, geometry: {type: 'Point', coordinates: [lng, lat]}}];
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
    const text = (transform: string) => {
        const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {
            'text-transform': transform,
            'text-field': ['format', ['get', 'name'], {'font-scale': 1.2, 'text-font': ['literal', ['Noto Sans Bold']], 'vertical-align': 'top'}],
        }})!;
        return (buildTile(data, z, [layer], z + 0.5).labels.t[0] as any).text as string;
    };
    const mark = '\uE002' + '1.2|Noto Sans Bold||top' + '\uE003', end = '\uE002\uE003';
    assert.equal(text('none'), mark + 'New York' + end, 'no transform');
    assert.equal(text('uppercase'), mark + 'NEW YORK' + end, 'uppercase');
    assert.equal(text('lowercase'), mark + 'new york' + end, 'lowercase');
});
