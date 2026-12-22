// fill-extrusion-roof-color (the style specification 27.1, #3815): the roofs take it, and the walls keep fill-extrusion-color.
// A color that depends on the feature is built into the tile for each vertex; a color for the whole layer is a uniform of the page,
// and the compiled property is fill-extrusion-color when the style does not set it, so that a transition starts or ends there.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer, transition} from '../../src/style/style.ts';
import {buildTile, tessellate} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {fourNumbers} from './building-vertices.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const square = (x: number, roof: string) => ({type: 'Feature', properties: {roof}, geometry: {type: 'Polygon',
    coordinates: [[[lng + x, lat], [lng + x + 0.005, lat], [lng + x + 0.005, lat + 0.005], [lng + x, lat + 0.005], [lng + x, lat]]]}});
const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: [square(0, '#ff0000'), square(0.01, '#0000ff')]} as any), z, tx, ty);
const build = (paint: Record<string, unknown>) => fourNumbers(tessellate(buildTile(data, z, [compileLayer({id: 'b', type: 'fill-extrusion', source: 'g', paint})!], false).layers.b));

test('fill-extrusion-roof-color: an expression of the feature gives each vertex the roof color of its feature', () => {
    assert.equal(build({'fill-extrusion-height': 10, 'fill-extrusion-roof-color': 'red'}).roof, undefined, 'a color for the whole layer is drawn by the page');
    assert.equal(build({'fill-extrusion-height': 10, 'fill-extrusion-color': ['get', 'roof']}).roof, undefined, 'without a roof color the tile holds no roof colors');
    const g = build({'fill-extrusion-height': 10, 'fill-extrusion-color': '#888', 'fill-extrusion-roof-color': ['get', 'roof']});
    assert.ok(g.roof instanceof Uint8Array);
    assert.equal(g.roof.length, g.v.length);
    const seen = new Set<string>();
    for (let i = 0; i < g.v.length / 4; i++) if (g.v[i * 4 + 3] < 0) seen.add(Array.from(g.roof.slice(i * 4, i * 4 + 4)).join());
    assert.deepEqual([...seen].sort(), ['0,0,255,255', '255,0,0,255']);
});

test('fill-extrusion-roof-color: unset, it is fill-extrusion-color, and a transition goes from that color to the roof color', () => {
    const json = (paint: Record<string, unknown>) => ({id: 'b', type: 'fill-extrusion', source: 'g', paint});
    const before = compileLayer(json({'fill-extrusion-color': '#00f'}))!;
    assert.equal(before.roofed, false);
    assert.deepEqual(before.p.roof.eval(10), before.p.color.eval(10));
    const after = compileLayer(json({'fill-extrusion-color': '#00f', 'fill-extrusion-roof-color': '#f00'}))!;
    assert.equal(after.roofed, true);
    let now = 1000;
    transition(after, json({'fill-extrusion-color': '#00f', 'fill-extrusion-roof-color': '#f00'}) as any, before, {duration: 100, delay: 0}, now, () => now);
    now = 1050;
    const mid = after.p.roof.eval(10) as number[];
    assert.ok(mid[0] > 0.1 && mid[0] < 0.9 && mid[2] > 0.1 && mid[2] < 0.9, String(mid));
    now = 1200;
    assert.deepEqual(after.p.roof.eval(10), [1, 0, 0, 1]);
});
