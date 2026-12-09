// The server renderer gives each line its own `line-opacity` when it is a data expression (#3308).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

test('renderToSVG draws each line with the opacity of its feature', async () => {
    const feature = (c: string, y: number) => ({type: 'Feature', properties: {c}, geometry: {type: 'LineString', coordinates: [[-10, y], [10, y]]}});
    const {svg} = await renderToSVG({center: [0, 0], zoom: 1, width: 64, height: 64, style: {version: 8,
        sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [feature('a', 10), feature('b', 0), feature('c', -10)]}}},
        layers: [{id: 'road', type: 'line', source: 'g', paint: {'line-width': 10,
            'line-opacity': ['match', ['get', 'c'], 'a', 1, 'b', 0.25, 0.1]}}]} as never});
    assert.ok(!svg.includes('#ffffff'), 'the lines keep the default black of line-color');
    const ops = [...svg.matchAll(/stroke-opacity="([\d.]+)"/g)].map(m => +m[1]).sort();
    assert.ok([...new Set(ops)].join() === '0.1,0.25', `stroke opacities: ${ops}\n${svg}`);
});
