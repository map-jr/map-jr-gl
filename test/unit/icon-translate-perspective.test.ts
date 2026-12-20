// On a tilted map an icon at a point that `icon-translate` moves takes the perspective of its translated anchor, as
// MapLibre GL JS does (`translated_a_pos` in its symbolIcon shader, `placeCollisionBox`; #4545): its size, its box and,
// on the ground, its size on the ground. It keeps that perspective between placements (`moveLabel`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {EXTENT} from '../../src/geo/geo.ts';
import {CollisionGrid, flatSize, liftOf, moveLabel, perspective, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const T = [0, -200], tt = [T, 'map'];

/** The placed icon of one point in the middle of the tile, with the camera below it at pitch 60. */
function place(layout: Record<string, unknown>, paint: Record<string, unknown> = {}, lat = ty + 0.8) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'pin', ...layout}, paint})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(lat)], z, 0, 60);
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons);
    assert.ok(p?.icon && p.iconBox, 'the icon is placed with a box');
    return {tr, p, icon: p.icon!, box: p.iconBox!};
}
/** The distance from the camera of the anchor of `p` moved by `icon-translate` [0, -200]. */
const translatedDepth = (tr: Transform, p: {src: {x: number, y: number}}) => tr.projectTile(id, p.src.x, p.src.y + T[1] * 2 ** z * EXTENT / tr.worldSize, undefined, [0, 0, 0])[2];
const width = (b: readonly number[]) => b[2] - b[0];

test('placement: on a tilted map an icon with icon-translate has the size and the box of the perspective at its translated anchor', () => {
    const plain = place({}), moved = place({}, {'icon-translate': T});
    const k = perspective(plain.tr, translatedDepth(plain.tr, moved.p)) / perspective(plain.tr, plain.p.depth);
    assert.ok(k < 0.95, `the translated anchor is farther from the camera (ratio ${k})`);
    assert.ok(Math.abs(moved.icon.w / plain.icon.w - k) < 0.001, `the icon is ${k} times as wide as without the translate; it is ${moved.icon.w / plain.icon.w} times`);
    assert.ok(Math.abs(width(moved.box) / width(plain.box) - k) < 0.02, `the box is ${k} times as wide as without the translate; it is ${width(moved.box) / width(plain.box)} times`);
});

test('placement: on a tilted map an icon on the ground with icon-translate has the size on the ground at its translated anchor', () => {
    const ground = {'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'};
    const plain = place(ground), moved = place(ground, {'icon-translate': T});
    const g = flatSize(plain.tr, translatedDepth(plain.tr, moved.p)) / flatSize(plain.tr, plain.p.depth);
    assert.ok(g > 1.01, `the translated anchor is farther from the camera (flatSize ratio ${g})`);
    assert.ok(Math.abs(moved.icon.w / plain.icon.w - g) < 0.001, `the icon on the ground is ${g} times the size without the translate; it is ${moved.icon.w / plain.icon.w} times`);
});

test('moveLabel: between placements an icon with icon-translate keeps the perspective of its translated anchor', () => {
    const a = place({}, {'icon-translate': T}), b = place({}, {'icon-translate': T}, ty + 0.65);
    // (The icon placed with the camera of `a`, moved to the camera of `b`, has the size of a placement there.)
    const q = b.tr.projectTile(id, a.p.src.x, a.p.src.y, liftOf(b.tr, id, a.p.src), [0, 0, 0]), d = {...a.p, icon: {...a.icon}};
    moveLabel(b.tr, a.p, d, q[0], q[1], q[2], 0, false, [undefined, tt]);
    const k = perspective(b.tr, translatedDepth(b.tr, a.p)) / perspective(a.tr, translatedDepth(a.tr, a.p));
    assert.ok(Math.abs(k - perspective(b.tr, q[2]) / perspective(a.tr, a.p.depth)) > 0.005, 'the perspective changes at the translated anchor otherwise than at the anchor');
    assert.ok(Math.abs(d.icon!.w / a.icon.w - k) < 0.001, `the icon grows by ${k}, the perspective at the translated anchor; it grows by ${d.icon!.w / a.icon.w}`);
    assert.ok(Math.abs(d.icon!.w / b.icon.w - 1) < 0.001, `the moved icon has the width ${b.icon.w} of a placement; it has ${d.icon!.w}`);
});
