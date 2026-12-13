// A label along a line is laid out along its line again only in a frame with a new view (#3981): a frame that only
// fades has the same view and does not project the line again, and a frame that does lays out the text in the arrays of
// the copy that is drawn, without making new ones.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 16, x: 32768, y: 32768, w: 0, key: '16/32768/32768'};
const camera = (bearing: number) => { const tr = new Transform(); tr.width = 800; tr.height = 600; tr.set([0.0005, -0.0003], 16, bearing, 60); return tr; };

test('a label along a line keeps its shape in a frame with the same view, and is laid out again in a new view', () => {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'AAAAAAAAAAA', 'text-size': 16}})!;
    const coordinates = Array.from({length: 21}, (_, i) => [(i - 10) * 0.0004, 0.0008 * Math.sin(i / 3)]);
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), id.z, id.x, id.y);
    const labels = buildTile(data, id.z, [layer], false).labels;
    const tr = camera(20);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
    assert.ok(p?.follow, 'the label follows its line');
    const d: any = {...p, curve: p.curve.slice(), ground: p.ground?.slice()}, F = new LineLists();
    const frame = (t: Transform, view?: number) => { const q = t.projectTile(p.tile, p.src.x, p.src.y, undefined, [0, 0, 0]); moveLabel(t, p, d, q[0], q[1], q[2], 0, false, [], F, view); };
    const tr2 = camera(30);
    frame(tr2, 1);
    const curve = d.curve, first = curve[0];
    curve[0] = 12345;
    frame(tr2, 1);
    assert.equal(d.curve[0], 12345, 'the same view: the text is not laid out again');
    frame(tr2, 2);
    assert.equal(d.curve, curve, 'a new view lays out the text in the same array');
    assert.equal(d.curve[0], first, 'a new view lays out the text again');
    curve[0] = 12345;
    frame(tr2);
    assert.equal(d.curve[0], first, 'a frame without a view (a map with terrain) lays it out each time');
});

test('a change that invalidates the labels (a style or paint change) gives the next frame a new view', async () => {
    const {Engine} = await import('../../src/engine/engine.ts');
    const e: any = Object.assign(Object.create(Engine.prototype), {viewId: 0, placeDirty: false, repaint() {}});
    e.invalidate();
    assert.equal(e.viewId, 1, 'the labels along a line are laid out again, as `text-translate` can have changed with the same camera');
});
