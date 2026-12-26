// `tiles` of the result of the server render has the tiles of a raster and a raster-dem source (#5516).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const style = (host: string, more = {}) => ({version: 8, sources: {r: {type: 'raster', tiles: [`https://${host}/{z}/{x}/{y}.png`], tileSize: 256, ...more}}, layers: [{id: 'r', type: 'raster', source: 'r'}]});
const view = {center: [10, 50], zoom: 5, width: 600, height: 400};

test('tiles has the URL of each raster tile that the SVG links (#5516)', async () => {
    const o = {...view, style: style('raster-list.test')} as never, {svg, tiles} = await renderToSVG(o);
    const drawn = [...svg.matchAll(/<image [^>]*href="(https:[^"]+)"/g)].map(m => m[1]);
    assert.ok(drawn.length > 4, svg.slice(0, 500));
    assert.deepEqual([...tiles].sort(), [...new Set(drawn)].sort());
    assert.deepEqual((await renderFirstView(o)).tiles, tiles);
});

test('a raster tile that several copies of the world show is once in tiles, and "tileZoomOffset" does not change the list (#5516)', async () => {
    const o = {...view, center: [0, 0], zoom: 0, width: 1500, style: style('raster-copies.test')}, {tiles} = await renderToSVG(o as never);
    assert.ok(tiles.length > 0);
    assert.equal(new Set(tiles).size, tiles.length, tiles.join());
    assert.deepEqual((await renderToSVG({...o, tileZoomOffset: 2} as never)).tiles, tiles);
});

test('tiles has the elevation tiles of a hillshade layer, and no tile outside the bounds of a raster source (#5516)', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const asked: string[] = [], fetch = async (url: string) => { asked.push(String(url)); return new Response(null, {status: 404}); };
    const dem = {version: 8, sources: {d: {type: 'raster-dem', tiles: ['https://dem-list.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'h', type: 'hillshade', source: 'd'}]};
    const {tiles} = await renderToSVG({...view, style: dem, fetch} as never);
    assert.ok(tiles.length > 0 && tiles.every(u => asked.includes(u)), tiles.join());
    assert.deepEqual((await renderToSVG({...view, style: style('raster-bounds.test', {bounds: [100, -20, 110, -10]})} as never)).tiles, []);
});
