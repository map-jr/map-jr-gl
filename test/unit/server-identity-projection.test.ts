// The server render draws the projection `identity` as the map does (#3195): the GeoJSON is cut for it and the view uses it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const square = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[59, 59], [61, 59], [61, 61], [59, 61], [59, 59]]]}};
const style = (projection?: object) => ({version: 8, ...(projection ? {projection} : {}), sources: {s: {type: 'geojson', data: square}},
    layers: [{id: 'f', type: 'fill', source: 's', paint: {'fill-color': '#f00'}}]}) as any;

test('a square at [60, 60] is in the SVG with the projection identity, as without a projection', async () => {
    const view = {width: 200, height: 200, center: [60, 60] as [number, number], zoom: 4};
    for (const projection of [undefined, {type: 'identity'}]) {
        const svg = await renderToSVG({...view, style: style(projection)});
        assert.match(svg.svg, /<path fill="#ff0000" d="M/, JSON.stringify(projection));
    }
});
