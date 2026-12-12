// A label along a line where the line bends: as in MapLibre GL JS (`checkMaxAngle`), the turns of the line within
// 3/5 em add up, and the label is hidden only where they exceed `text-max-angle` (45 degrees by default; #1776).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

/** The label of a line of two legs of 60 degrees that turns by `degrees` at the equator, at zoom 2 (1024 pixels). */
function place(degrees: number): any {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'AAAAAAAAAAA', 'text-size': 16}})!;
    const a = degrees * Math.PI / 180, coordinates = [[-60, 0], [0, 0], [60 * Math.cos(a), -60 * Math.sin(a)]];
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 1024; tr.height = 1024;
    tr.set([0, 0], 2, 0, 0);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
}

test('a label is placed across one bend of the line that is less than text-max-angle', () => {
    assert.ok(place(39)?.curve, 'a turn of 39 degrees, as in text-field/formatted-images-line');
});

test('a label is not placed across one bend of the line that is more than text-max-angle', () => {
    assert.equal(place(60), undefined);
});
