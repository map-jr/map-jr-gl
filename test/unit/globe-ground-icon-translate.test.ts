// On the globe an icon with `icon-pitch-alignment: map` is drawn at its anchor moved by `icon-translate`, as in
// MapLibre GL JS, which adds `u_translation` to the projected anchor before it projects the quad (#4653). Its corners
// (`groundCorners`) moved by 0 pixels before.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, GROUND, liftOf, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

/**
 * The center on the screen of the corners of a ground icon at 10° E, 20° N on the globe at `pitch`, placed with
 * `icon-translate` `t` and drawn with `now`, and the center that the placement gave.
 */
function center(pitch: number, t: number[], now = t) {
    const layer = compileLayer({id: 'i', type: 'symbol', source: 'g', layout: {'icon-image': 'pin', 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'}, paint: {'icon-translate': t}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 20]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 512; tr.height = 512;
    tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([10, 20], 3, 0, pitch);
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons);
    assert.ok(p?.icon?.merc, 'the icon lies on the ground of the globe');
    const depth = tr.projectTile(p.tile, p.src.x, p.src.y, liftOf(tr, p.tile, p.src), [0, 0, 0])[2];
    const c = globe.groundCorners(tr, p, depth, [now, 'map'], GROUND);
    return [(c[0] + c[4] + c[8] + c[12]) / 4, (c[1] + c[5] + c[9] + c[13]) / 4, p.icon.x, p.icon.y];
}

for (const pitch of [0, 40]) test(`groundCorners: on the globe at pitch ${pitch} a ground icon moves by its icon-translate (#4653)`, () => {
    const a = center(pitch, [0, 0]), b = center(pitch, [60, 0]);
    assert.ok(Math.abs(b[0] - a[0] - 60) < 2 && Math.abs(b[1] - a[1]) < 2, `the corners move by [60, 0]: they move by [${b[0] - a[0]}, ${b[1] - a[1]}]`);
    // (The corners and the center that the placement gave agree.)
    assert.ok(Math.hypot(b[0] - b[2], b[1] - b[3]) < 1, `the corners are around the placed center ${b[2]}, ${b[3]}: ${b[0]}, ${b[1]}`);
});

test('groundCorners: on the globe a transition of icon-translate moves a ground icon between placements (#4653)', () => {
    const a = center(40, [0, 0]), b = center(40, [0, 0], [60, 0]);
    assert.ok(Math.abs(b[0] - a[0] - 60) < 2 && Math.abs(b[1] - a[1]) < 2, `the corners move by [60, 0]: they move by [${b[0] - a[0]}, ${b[1] - a[1]}]`);
});
