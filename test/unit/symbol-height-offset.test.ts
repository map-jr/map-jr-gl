// `symbol-height-offset` lifts the anchor of a point symbol above the ground, and `symbol-height-anchor` `absolute`
// measures it from 0 instead of the ground, as in MapLibre GL JS 6.20 (`getSymbolElevation`; #1007).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The screen y of the anchor of a label at the center of a map at pitch 60 with the layout, over ground `ground` m high. */
function anchorY(layout: Record<string, unknown>, ground?: number) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], ...layout}})!;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'sky', h: 100},
        geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    if (ground !== undefined) tr.heightAt = () => ground;
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as {ay: number}[];
    assert.equal(placed.length, 1);
    return placed[0].ay;
}

test('symbol-height-offset lifts a point label on a pitched map (#1007)', () => {
    const flat = anchorY({}), up = anchorY({'symbol-height-offset': 100}), dd = anchorY({'symbol-height-offset': ['get', 'h']});
    assert.ok(flat - up > 20, `lifted by ${flat - up} px`);
    assert.ok(Math.abs(dd - up) < 1e-6, 'a value for each feature lifts as much');
});

test('symbol-height-anchor absolute measures the offset from 0, not from the ground (#1007)', () => {
    const ground = anchorY({'symbol-height-offset': 100}, 50), abs = anchorY({'symbol-height-offset': 100, 'symbol-height-anchor': 'absolute'}, 50);
    const at150 = anchorY({'symbol-height-offset': 150}, 0), at100 = anchorY({'symbol-height-offset': 100}, 0);
    assert.ok(abs - ground > 5, `absolute is ${abs - ground} px lower`);
    assert.ok(Math.abs(ground - at150) < 1e-6 && Math.abs(abs - at100) < 1e-6, 'the anchor is at 150 m and at 100 m');
});

test('symbol-height-offset has no effect along a line (#1007)', () => {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', 'symbol-placement': 'line', 'symbol-height-offset': 100}})!;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {},
        geometry: {type: 'LineString', coordinates: [[lngOf(tx), latOf(ty + 0.5)], [lngOf(tx + 1), latOf(ty + 0.5)]]}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels.p;
    assert.ok(labels.length && labels.every(l => l.lift === undefined));
});
