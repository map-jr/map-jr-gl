// A paint value that is the same for the whole layer is drawn at the zoom of the map, so that a change of it needs no new
// tiles and moves over its transition (#972). `layerRules` is what the tiles are built from: such a change keeps it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layerRules} from '../../src/engine/rules.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {fourNumbers} from './building-vertices.ts';

const same = (a: any, b: any) => JSON.stringify(layerRules(a)) === JSON.stringify(layerRules(b));
const symbol = (paint: object) => ({id: 's', type: 'symbol', source: 'v', layout: {'text-field': 'A', 'icon-image': 'x'}, paint});

test('symbol paint for the whole layer needs no new tiles', () => {
    const was = symbol({'text-color': '#000', 'text-halo-color': '#fff', 'text-halo-width': 1, 'text-opacity': 1, 'icon-opacity': 1, 'icon-color': '#000', 'icon-halo-width': 1, 'icon-halo-color': '#fff', 'icon-halo-blur': 0});
    const now = symbol({'text-color': '#f00', 'text-halo-color': '#00f', 'text-halo-width': 2, 'text-halo-blur': 1, 'text-opacity': 0.5, 'icon-opacity': 0.2, 'icon-color': '#0f0', 'icon-halo-width': 3, 'icon-halo-color': '#f0f', 'icon-halo-blur': 2, 'text-color-transition': {duration: 900}});
    assert.ok(same(was, now));
});

test('symbol paint that the tiles hold still builds them again', () => {
    // A value for each feature, and an icon that gets or loses its halo (a tile holds an icon without a halo apart).
    assert.ok(!same(symbol({'text-color': '#000'}), symbol({'text-color': ['get', 'c']})));
    assert.ok(!same(symbol({}), symbol({'icon-halo-width': 1, 'icon-halo-color': '#fff'})));
});

test('fill-extrusion paint and fill-outline-color need no new tiles, unless a value is for each feature', () => {
    const x = (paint: object) => ({id: 'x', type: 'fill-extrusion', source: 'v', paint});
    assert.ok(same(x({'fill-extrusion-color': '#000', 'fill-extrusion-opacity': 1, 'fill-extrusion-height': 10, 'fill-extrusion-base': 0}), x({'fill-extrusion-color': '#f00', 'fill-extrusion-opacity': 0.5, 'fill-extrusion-height': 20, 'fill-extrusion-base': 5})));
    assert.ok(!same(x({'fill-extrusion-height': 10}), x({'fill-extrusion-height': ['get', 'h']})));
    // A constant base next to a height for each feature is in the tile with it, so a change of it builds the tiles again.
    assert.ok(!same(x({'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 0}), x({'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 10})));
    assert.ok(!same(x({'fill-extrusion-height': 5, 'fill-extrusion-base': ['get', 'b']}), x({'fill-extrusion-height': 50, 'fill-extrusion-base': ['get', 'b']})));
    const fill = (paint: object) => ({id: 'f', type: 'fill', source: 'v', paint});
    assert.ok(same(fill({'fill-outline-color': '#000'}), fill({'fill-outline-color': '#f00'})));
});

test('fill-extrusion: a height for the whole layer is drawn by the page, and the tile has walls for it', () => {
    const square = {type: 'Feature', properties: {h: 30}, geometry: {type: 'Polygon', coordinates: [[[0.1, 0.1], [0.3, 0.1], [0.3, 0.3], [0.1, 0.3], [0.1, 0.1]]]}};
    const build = (paint: object) => fourNumbers(toGL(buildTile(sliceGeoJSON(prepareGeoJSON(square as any), 0, 0, 0), 0, [compileLayer({id: 'b', type: 'fill-extrusion', source: 'g', paint})!], false)).tile.layers.b);
    // (A height of 0 has walls too: a transition can raise it.)
    const layer = build({'fill-extrusion-height': 0}), each = build({'fill-extrusion-height': ['get', 'h']});
    assert.equal(layer.lift, true);
    assert.equal(layer.idx.length, each.idx.length, 'the roof and the walls');
    assert.ok(!each.lift);
    assert.ok(Array.from(each.v as Float32Array).some((z, i) => i % 4 === 2 && z === 30), 'a height for each feature is in the vertices');
});

test('metadata is not part of the rules: a change of it builds no tiles, and it can refer to itself (#5579)', () => {
    const own: any = {n: 1};
    own.own = own;
    assert.ok(same({...symbol({}), metadata: own}, {...symbol({}), metadata: {n: 2}}));
    // (The filter of `map-jr:first-view` comes in `metadata`: a change of it builds the tiles again, #5590.)
    assert.ok(!same({...symbol({}), metadata: {'map-jr:and-filter': ['has', 'a']}}, {...symbol({}), metadata: own}));
});
