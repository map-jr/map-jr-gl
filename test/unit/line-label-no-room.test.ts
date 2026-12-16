// A label along a line that no longer fits its line in a frame between placements (after a zoom out) is hidden in that
// frame, as MapLibre GL JS hides its glyphs (`updateLineLabels`, `notEnoughRoom`), and is drawn again in a frame where it
// fits (#3994). `text-max-angle` applies only at placement, as in MapLibre GL JS: a turn of the map keeps the label drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 16, x: 32768, y: 32768, w: 0, key: '16/32768/32768'};
const camera = (zoom: number, bearing: number, pitch: number) => { const tr = new Transform(); tr.width = 800; tr.height = 600; tr.set([0.0018, -0.0015], zoom, bearing, pitch); return tr; };

for (const pitch of [0, 60]) test(`moveLabel: at pitch ${pitch} a label that no longer fits its line after a zoom out is hidden, and shown again where it fits`, () => {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'Main Street Main Street', 'text-size': 16, 'text-max-angle': 20}})!;
    const coordinates = Array.from({length: 9}, (_, i) => [0.0002 + i * 0.0004, -0.0015 + 0.0001 * Math.sin(i / 2)]);
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), id.z, id.x, id.y);
    const labels = buildTile(data, id.z, [layer], false).labels;
    const tr = camera(16, 0, pitch);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
    assert.ok(p?.follow && p.shaped, 'the label is placed along its line');
    const d: any = {...p, curve: p.curve.slice(), ground: p.ground?.slice()}, F = new LineLists();
    let view = 0;
    const frame = (t: Transform) => { const q = t.projectTile(p.tile, p.src.x, p.src.y, undefined, [0, 0, 0]); moveLabel(t, p, d, q[0], q[1], q[2], 0, false, [], F, ++view); };
    const out = camera(14, 0, pitch);
    assert.equal((placeLabels as any)(out, renderItems(out, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()).length, 0, 'a placement at z14 places no label');
    frame(out);
    assert.equal(d.shaped, null, 'the text is hidden in a frame where it does not fit its line');
    frame(camera(16, 40, pitch));
    assert.equal(d.shaped, p.shaped, 'the text is drawn again in a frame where it fits, also turned, as text-max-angle applies only at placement');
});
