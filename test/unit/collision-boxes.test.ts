// `showCollisionBoxes` of the compat entry (#3075): the placement reports the boxes that a collision rejected, so that
// the debug drawing can show them in red, as MapLibre GL JS does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems, type Rejected} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

test('placement: the box of a label that a collision hides is in `rejected`, and the shown label keeps its box', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}), z, tx, ty);
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    const layers = ['a', 'b'].map(name => compileLayer({id: name, type: 'symbol', source: 's', layout: {'text-field': 'Label ' + name}})!);
    const labels = buildTile(data, z, layers, false).labels, rejected: Rejected[] = [];
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, undefined, undefined, undefined, rejected);
    assert.equal(placed.length, 1);
    assert.equal(rejected.length, 1, 'the hidden label has one box');
    const {box: [x0, y0, x1, y1], kind, icon, layer, tile, after} = rejected[0], shown = placed[0].boxes![0];
    assert.equal(kind, 0, 'a box, not a circle');
    assert.ok(!icon, 'the box of text');
    // (The layer and the tile of the box, and the label placed before it in that tile, give the order of drawing: #4609.)
    assert.deepEqual([layer, tile.key, after], ['a', id.key, undefined], 'of layer "a", which is placed after "b" and has no label placed before it');
    // (A label along a line of one glyph that is rejected is a circle, as in MapLibre GL JS: #3962.)
    const lineKinds = (() => {
        const line = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[lng - 0.01, lat], [lng + 0.01, lat]]}}), z, tx, ty);
        const ls = ['a', 'b'].map(name => compileLayer({id: name, type: 'symbol', source: 's', layout: {'text-field': name.toUpperCase(), 'symbol-placement': 'line-center'}})!);
        const lb = buildTile(line, z, ls, false).labels, rj: Rejected[] = [];
        placeLabels(tr, renderItems(tr, [id], () => ({labels: lb})), ls, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, undefined, undefined, undefined, rj);
        return rj.map(b => b.kind);
    })();
    assert.deepEqual(lineKinds, [1], 'a circle');
    assert.ok(x0 < shown[2] && shown[0] < x1 && y0 < shown[3] && shown[1] < y1, 'the rejected box overlaps the box of the shown label');
});

test('placement: a label whose text a collision hides has the box of its icon in `rejected` too, as in MapLibre GL JS (#4485)', () => {
    // (The render test `debug/collision`: MapLibre GL JS draws the boxes of every symbol, so the icon of a hidden label has a red box.)
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}), z, tx, ty);
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    const icon = {x: 0, y: 0, width: 10, height: 10, pixelRatio: 1} as any;
    const layers = ['a', 'b'].map(name => compileLayer({id: name, type: 'symbol', source: 's', layout: {'text-field': 'Label ' + name, 'icon-image': 'pin'}})!);
    const labels = buildTile(data, z, layers, false).labels, rejected: Rejected[] = [];
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid(), () => icon, undefined, undefined, undefined, undefined, undefined, rejected);
    assert.equal(placed.length, 1);
    assert.equal(rejected.length, 2, 'the hidden label has the box of its text and the box of its icon');
    const {box: [x0, y0, x1, y1]} = rejected[1], shown = placed[0].icon!;
    assert.deepEqual(rejected.map(r => !!r.icon), [false, true], 'the box of the text, then the box of the icon');
    // (The icon is 10 pixels wide, and `icon-padding` adds 2 pixels on each side.)
    assert.ok(Math.abs(x1 - x0 - 14) < 1 && Math.abs(y1 - y0 - 14) < 1, `a box of 14 by 14 pixels: ${[x0, y0, x1, y1]}`);
    assert.ok(Math.abs((x0 + x1) / 2 - shown.x) < 1 && Math.abs((y0 + y1) / 2 - shown.y) < 1, 'at the icon of the shown label');
});
