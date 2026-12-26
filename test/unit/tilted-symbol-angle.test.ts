// A symbol at a point that is aligned with the map and faces the screen has the angle of the step to the east at its anchor on the
// screen, as in MapLibre GL JS (#5495). On a tilted map that is not the turn of the map: at pitch 60 and bearing 45, a step to the
// east at the center goes (cos 45°, -sin 45° cos 60°) on the screen, which is an angle of -26.57°.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const EAST = -Math.atan(0.5), near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 2e-3, `${what}: ${a} is not ${b}`);

function place(layout: Record<string, unknown>, bearing = 45, pitch = 60) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-size': 16, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels, tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, bearing, pitch);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 200, height: 10, pixelRatio: 1}))[0];
    assert.ok(p, 'the symbol is placed');
    return {tr, p};
}
const text = {'text-field': 'Main Street', 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport'};
const icon = {'icon-image': 'i', 'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'viewport', 'icon-padding': 0};

test('text and an icon that turn with a tilted map have the angle of the ground on the screen (#5495)', () => {
    near(place(text).p.angle, EAST, 'the text');
    near(place(icon).p.icon.angle, EAST, 'the icon');
    near(place({...icon, 'icon-rotate': 90}).p.icon.angle, EAST + Math.PI / 2, 'the icon with icon-rotate');
    near(place(text, 45, 0).p.angle, -Math.PI / 4, 'the text without a tilt');
});

test('the collision box of an icon turns by the same angle (#5495)', () => {
    const [x0, y0, x1, y1] = place({...icon, 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport'}).p.iconBox, c = Math.cos(EAST), s = Math.sin(-EAST);
    assert.ok(Math.abs(x1 - x0 - (200 * c + 10 * s)) < 0.5 && Math.abs(y1 - y0 - (200 * s + 10 * c)) < 0.5, `${x1 - x0} by ${y1 - y0} pixels`);
});

test('between placements a symbol turns to the angle that its next placement gives it (#5495)', () => {
    for (const layout of [text, icon]) {
        const {p} = place(layout, 45), {tr, p: next} = place(layout, 70), d = {...p, icon: p.icon && {...p.icon}};
        moveLabel(tr, p, d, next.ax, next.ay, next.depth, -25 * Math.PI / 180, false);
        near(layout === text ? d.angle : d.icon.angle, layout === text ? next.angle : next.icon.angle, 'the angle');
    }
});
