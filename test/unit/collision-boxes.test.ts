// `showCollisionBoxes` of the compat entry (#3075): the placement reports the boxes that a collision rejected, so that
// the debug drawing can show them in red, as MapLibre GL JS does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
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
    const labels = buildTile(data, z, layers, false).labels, rejected: number[][] = [];
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, undefined, undefined, undefined, rejected);
    assert.equal(placed.length, 1);
    assert.equal(rejected.length, 1, 'the hidden label has one box');
    const [x0, y0, x1, y1, kind] = rejected[0], shown = placed[0].boxes![0];
    assert.equal(kind, 0, 'a box, not a circle');
    // (A label along a line of one glyph that is rejected is a circle, as in MapLibre GL JS: #3962.)
    const lineKinds = (() => {
        const line = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[lng - 0.01, lat], [lng + 0.01, lat]]}}), z, tx, ty);
        const ls = ['a', 'b'].map(name => compileLayer({id: name, type: 'symbol', source: 's', layout: {'text-field': 'A', 'symbol-placement': 'line-center'}})!);
        const lb = buildTile(line, z, ls, false).labels, rj: number[][] = [];
        placeLabels(tr, renderItems(tr, [id], () => ({labels: lb})), ls, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, undefined, undefined, undefined, rj);
        return rj.map(b => b[4]);
    })();
    assert.deepEqual(lineKinds, [1], 'a circle');
    assert.ok(x0 < shown[2] && shown[0] < x1 && y0 < shown[3] && shown[1] < y1, 'the rejected box overlaps the box of the shown label');
});
