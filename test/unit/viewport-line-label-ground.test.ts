// A label of `symbol-placement: line` with `text-rotation-alignment: viewport` and `text-pitch-alignment: map` lies on
// the ground of a tilted map, as in MapLibre GL JS (#3087): its glyphs have a frame on the ground, and its box for
// collisions is the bound on the screen of that text, which is shorter than the text upright on the screen.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

function place(pitch: string): any[] {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'main', 'text-size': 16,
        'text-rotation-alignment': 'viewport', 'text-pitch-alignment': pitch}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 800;
    tr.set([0, 0], 2, 0, 50);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => undefined);
}

test('a line label turned to the viewport lies on the ground with text-pitch-alignment map (#3087)', () => {
    const [ground] = place('map'), [screen] = place('viewport');
    assert.ok(ground && screen, 'both labels are placed');
    assert.ok(ground.frame, 'the label with text-pitch-alignment map has a frame on the ground');
    assert.equal(screen.frame, undefined);
    const height = (p: any) => p.boxes[0][3] - p.boxes[0][1];
    assert.ok(height(ground) < height(screen) * 0.9, `the box on the ground is foreshortened: ${height(ground).toFixed(1)} against ${height(screen).toFixed(1)} pixels`);
});
