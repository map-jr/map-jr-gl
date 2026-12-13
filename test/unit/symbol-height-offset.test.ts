// `symbol-height-offset` lifts the anchor of a point symbol above the ground, and `symbol-height-anchor` `absolute`
// measures it from 0 instead of the ground, as in MapLibre GL JS 6.20 (`getSymbolElevation`; #1007).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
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

/** How many labels are placed of a point at the center of a map at pitch 60 behind a ridge, lifted by `lift` times the height of the camera. */
function behindRidge(lift?: number) {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    // The camera stands south of the center (bearing 0). The ridge is halfway, at 0.6 of the camera's height, so it
    // hides the ground at the center from the camera, and not a point at 0.8 of the camera's height there.
    const camH = tr.cameraDistance * Math.cos(Math.PI / 3) / tr.pixelsPerMetre, back = tr.cameraDistance * Math.sin(Math.PI / 3) / tr.worldSize, my0 = tr.my;
    tr.heightAt = (_mx: number, my: number) => Math.abs(my - (my0 + back / 2)) < back * 0.05 ? camH * 0.6 : 0;
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', ...lift === undefined ? {} : {'symbol-height-offset': lift * camH}}})!;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    return ((placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as unknown[]).length;
}

test('a label that symbol-height-offset lifts above a ridge of 3D terrain is placed, as in MapLibre GL JS (#3129)', () => {
    assert.equal(behindRidge(), 0, 'the ridge hides the label on the ground');
    assert.equal(behindRidge(0.1), 0, 'the ridge hides a label that is lifted a little');
    assert.equal(behindRidge(0.8), 1, 'the label lifted above the ridge is placed');
});

/** How many labels are placed of a point at `lat` on the globe at zoom 1 that looks at 0°, 0°, lifted by `lift` m (#3129). */
function onGlobe(lat: number, lift?: number) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', ...lift === undefined ? {} : {'symbol-height-offset': lift}}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, lat]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 512; tr.height = 512;
    tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([0, 0], 1, 0, 0);
    return (placeLabels as any)(tr, renderItems(tr, [{z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()).length;
}

test('on the globe a label that symbol-height-offset lifts above the horizon is placed, as in MapLibre GL JS (#3129)', () => {
    // The first whole latitude behind the horizon, where a point lifted by 1000 km is in front of it. 5° farther, a point
    // lifted by 1 km is still behind it.
    let lat = 50;
    while (onGlobe(lat) && lat < 85) lat++;
    assert.ok(lat < 85, 'a latitude is behind the horizon');
    assert.equal(onGlobe(lat + 5, 1e3), 0, `the label at ${lat + 5}° lifted by 1 km stays behind the horizon`);
    assert.equal(onGlobe(lat, 1e6), 1, `the label at ${lat}° lifted by 1000 km is placed`);
});
