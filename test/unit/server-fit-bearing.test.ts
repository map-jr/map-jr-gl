// Unit tests for the fit to `bounds` at a `bearing` in the server renderer (#3240).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';
import {fitBox} from '../../src/geo/geo.ts';

const style = {version: 8, sources: {v: {type: 'vector', tiles: ['https://tiles.example.com/{z}/{x}/{y}.pbf']}},
    layers: [{id: 'fill', type: 'fill', source: 'v', 'source-layer': 'water'}]};
const fetch = async () => new Response(null, {status: 404});
// A wide box in a wide, short view: turned by 90 degrees, its width runs along the height of the view.
const box: [number, number, number, number] = [-20, -1, 20, 1];
const view = {style, fetch, width: 400, height: 100, bounds: box};
const zoomOf = (r: {tiles: string[]}) => Number(r.tiles[0]?.split('/')[3]);
const fit = (bearing: number) => Math.floor(fitBox(box, 400, 100, [0, 0, 0, 0], [0, 0, 0, 0], 22, bearing).zoom);

test('renderToSVG fits bounds at the bearing, as the map does', async () => {
    assert.notEqual(fit(0), fit(90));
    assert.equal(zoomOf(await renderToSVG(view)), fit(0));
    assert.equal(zoomOf(await renderToSVG({...view, bearing: 90})), fit(90));
});
