// `text-rotate` with `text-variable-anchor` turns the text about its own center, and the shift from the anchor does not turn, as in
// MapLibre GL JS (#5537). With `text-anchor` the shift turns with the text.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The center of the text from its anchor, its angle in degrees and its box from the anchor. */
function place(layout: Record<string, unknown>, bearing = 0, pitch = 0) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, 'text-padding': 0, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}), z, tx, ty);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, bearing, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid());
    assert.ok(p?.boxes?.length, 'the label is placed with a box');
    const b = p.boxes![0];
    return {x: p.x - p.ax, y: p.y - p.ay, angle: p.angle * 180 / Math.PI, bx: (b[0] + b[2]) / 2 - p.ax, by: (b[1] + b[3]) / 2 - p.ay};
}
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.6, `${what}: ${a}, expected ${b}`);

test('text-rotate turns the text about its center, half of its turned box from the variable anchor (#5537)', () => {
    // (The radial offset is 16 pixels, and an anchor at the top moves the text by 7/24 em towards the point.)
    const layout = (anchor: string, rotate = 0) => place({'text-variable-anchor': [anchor], 'text-radial-offset': 1, 'text-rotate': rotate});
    const half = {w: layout('left').x - 16, h: layout('top').y - 16 + 7 / 24 * 16};
    assert.ok(half.w > 2 * half.h && half.h > 5, JSON.stringify(half));
    const left = layout('left', 90), top = layout('top', 90), slant = layout('left', -30), {cos, sin, PI} = Math;
    assert.equal(Math.round(left.angle), 90);
    near(left.x, half.h + 16, 'left, x'); near(left.y, 0, 'left, y'); near(left.bx, left.x, 'the middle of the box, x'); near(left.by, 0, 'the middle of the box, y');
    near(top.x, 0, 'top, x'); near(top.y, half.w + 16 - 7 / 24 * 16, 'top, y');
    near(slant.x, half.w * cos(PI / 6) + half.h * sin(PI / 6) + 16, 'left at -30 degrees, x'); near(slant.y, 0, 'left at -30 degrees, y');
});

test('text that is aligned with the map turns its shift with the map and not with text-rotate (#5537)', () => {
    const layout = {'text-variable-anchor': ['left'], 'text-rotation-alignment': 'map'}, plain = place(layout, 40), turned = place({...layout, 'text-rotate': 180}, 40);
    near(turned.x, plain.x, 'x'); near(turned.y, plain.y, 'y');
    near(Math.abs(turned.angle - plain.angle), 180, 'the angle');
    const ground = {...layout, 'text-pitch-alignment': 'map'}, a = place(ground, 40, 50), b = place({...ground, 'text-rotate': 180}, 40, 50);
    near(b.x, a.x, 'x on the ground'); near(b.y, a.y, 'y on the ground');
});

test('with text-anchor the shift turns with the text', () => {
    const plain = place({'text-anchor': 'left'}), turned = place({'text-anchor': 'left', 'text-rotate': 90});
    near(turned.x, -plain.y, 'x'); near(turned.y, plain.x, 'y');
});
