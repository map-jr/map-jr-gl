// On a tilted map the collision box of text at a point is sized as MapLibre GL JS sizes it (#4486): at an anchor of
// `text-variable-anchor` text on the ground has a box without `flatSize`, and a box of text with `text-translate` has the
// perspective of the translated anchor.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {EXTENT} from '../../src/geo/geo.ts';
import {CollisionGrid, flatSize, perspective, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The placed label of one point in the middle of the tile, with the camera below it at pitch 60. */
function place(layout: Record<string, unknown>, paint: Record<string, unknown> = {}) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, ...layout}, paint})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.8)], z, 0, 60);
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
