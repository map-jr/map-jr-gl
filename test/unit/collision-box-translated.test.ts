// On a tilted map the collision box of text at a point is sized as MapLibre GL JS sizes it (#4486): at an anchor of
// `text-variable-anchor` text on the ground has a box without `flatSize`, and a box of text with `text-translate` has the
// perspective of the translated anchor. Its glyphs take that perspective too, at the placement and between placements.
// The text at a variable anchor is drawn at its shift times the perspective ratio of the screen (#4149).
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

/** The placed label of one point in the middle of the tile, with the camera below it at pitch 60. */
function place(layout: Record<string, unknown>, paint: Record<string, unknown> = {}, lat = ty + 0.8) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, ...layout}, paint})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(lat)], z, 0, 60);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
    assert.ok(p?.boxes?.length, 'the label is placed with a box');
    return {tr, p, box: p.boxes![0]};
}

test('placement: on a tilted map the box of ground text at a variable anchor has no flatSize, and its glyphs keep it', () => {
    const ground = {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'};
    const fixed = place(ground), variable = place({...ground, 'text-variable-anchor': ['center']});
    const k = flatSize(fixed.tr, fixed.p.depth);
    assert.ok(k > 1.05, `the label is far from the camera (flatSize ${k})`);
    assert.equal(variable.p.size, fixed.p.size, 'the glyphs have the same size');
    const ratio = (fixed.box[2] - fixed.box[0]) / (variable.box[2] - variable.box[0]);
    assert.ok(Math.abs(ratio - k) < 0.01, `the box of the fixed anchor is flatSize (${k}) times the box of the variable anchor; it is ${ratio} times`);
});

test('placement: on a tilted map the box of text with text-translate has the perspective of the translated anchor', () => {
    const plain = place({}), moved = place({}, {'text-translate': [0, -200]});
    const q = plain.tr.projectTile(id, moved.p.src.x, moved.p.src.y - 200 * 2 ** z * EXTENT / plain.tr.worldSize, undefined, [0, 0, 0]);
    const k = perspective(plain.tr, q[2]) / perspective(plain.tr, plain.p.depth);
    assert.ok(k < 0.95, `the translated anchor is farther from the camera (ratio ${k})`);
    const ratio = (moved.box[2] - moved.box[0]) / (plain.box[2] - plain.box[0]);
    assert.ok(Math.abs(ratio - k) < 0.01, `the box is ${k} times as wide as without the translate; it is ${ratio} times`);
});

/** The distance from the camera of the anchor of `p` moved by `text-translate` [0, -200]. */
const translatedDepth = (tr: Transform, p: {src: {x: number, y: number}}) => tr.projectTile(id, p.src.x, p.src.y - 200 * 2 ** z * EXTENT / tr.worldSize, undefined, [0, 0, 0])[2];

test('placement: on a tilted map the glyphs of text with text-translate have the perspective of the translated anchor', () => {
    const plain = place({}), moved = place({}, {'text-translate': [0, -200]});
    const k = perspective(plain.tr, translatedDepth(plain.tr, moved.p)) / perspective(plain.tr, plain.p.depth);
    assert.ok(Math.abs(moved.p.size / plain.p.size - k) < 0.001, `the glyphs are ${k} times the size without the translate; they are ${moved.p.size / plain.p.size} times`);
    const ground = {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'};
    const gplain = place(ground), gmoved = place(ground, {'text-translate': [0, -200]});
    const g = flatSize(gplain.tr, translatedDepth(gplain.tr, gmoved.p)) / flatSize(gplain.tr, gplain.p.depth);
    assert.ok(g > 1.01, `the translated anchor is farther from the camera (flatSize ratio ${g})`);
    assert.ok(Math.abs(gmoved.p.size / gplain.p.size - g) < 0.001, `the glyphs on the ground are ${g} times the size without the translate; they are ${gmoved.p.size / gplain.p.size} times`);
});

test('moveLabel: between placements the glyphs of text with text-translate keep the perspective of the translated anchor', () => {
    const tt = [[0, -200], 'map'];
    const a = place({}, {'text-translate': [0, -200]}), b = place({}, {'text-translate': [0, -200]}, ty + 0.65);
    // (The label placed with the camera of `a`, moved to the camera of `b`, grows by the perspective at its translated anchor and has the size of a placement there.)
    const q = b.tr.projectTile(id, a.p.src.x, a.p.src.y, liftOf(b.tr, id, a.p.src), [0, 0, 0]), d = {...a.p};
    moveLabel(b.tr, a.p, d, q[0], q[1], q[2], 0, false, [tt, undefined]);
    const k = perspective(b.tr, translatedDepth(b.tr, a.p)) / perspective(a.tr, translatedDepth(a.tr, a.p));
    assert.ok(Math.abs(k - perspective(b.tr, q[2]) / perspective(a.tr, a.p.depth)) > 0.005, 'the perspective changes at the translated anchor otherwise than at the anchor');
    assert.ok(Math.abs(d.size / a.p.size - k) < 0.001, `the glyphs grow by ${k}, the perspective at the translated anchor; they grow by ${d.size / a.p.size}`);
    assert.ok(Math.abs(d.size / b.p.size - 1) < 0.001, `the moved label has the size ${b.p.size} of a placement; it has ${d.size}`);
});

test('placement: on a tilted map ground text at a variable anchor is drawn at its shift times the perspective ratio (#4149)', () => {
    // MapLibre GL JS draws the shift of a variable anchor at the text size times the perspective ratio of the screen
    // (`updateVariableAnchorsForBucket`), and the shift of a fixed `text-anchor` with the glyphs, at `flatSize`.
    // (Without `text-padding`, which only the shift of a variable anchor has.)
    const ground = {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map', 'text-padding': 0};
    const fixed = place({...ground, 'text-anchor': 'left'}), variable = place({...ground, 'text-variable-anchor': ['left']});
    const k = perspective(fixed.tr, fixed.p.depth) / flatSize(fixed.tr, fixed.p.depth);
    assert.ok(k < 0.9, `the label is far from the camera (ratio ${k})`);
    const shift = (p: {x: number, y: number, ax: number, ay: number}) => Math.hypot(p.x - p.ax, p.y - p.ay);
    assert.ok(shift(fixed.p) > 10, `the text at the fixed anchor is away from its anchor (${shift(fixed.p)} px)`);
    const ratio = shift(variable.p) / shift(fixed.p);
    assert.ok(Math.abs(ratio - k) < 0.01, `the shift at the variable anchor is ${k} times the shift at the fixed anchor; it is ${ratio} times`);
});
