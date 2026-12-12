// `text-padding` and `icon-padding` as in MapLibre GL JS 6.17 (#2592): the padding is part of the collision box in tile
// units (`CollisionFeature`), so on a tilted map it grows with the perspective ratio on the screen, lies on the ground
// for `text-pitch-alignment: map`, and the shift of `text-variable-anchor` is half of the padded box.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, flatSize, perspective, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The placed symbol of one point at (`px`, `py`) of the tile, and the boxes that it puts in the grid, with the camera over the middle of the tile. */
function place(layout: Record<string, unknown>, py: number, pitch: number, px = 0.5) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-size': 16, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + px), latOf(ty + py)]}}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 90;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, pitch);
    const boxes: number[][] = [], grid = new CollisionGrid(), insert = grid.insert.bind(grid);
    grid.insert = (...b: [number, number, number, number]) => { boxes.push(b); insert(...b); };
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icons);
    assert.ok(p, 'the symbol is placed');
    return {tr, p, boxes};
}
const width = (b: number[]) => b[2] - b[0], height = (b: number[]) => b[3] - b[1];
// (A near point at 0.75 of the tile and a far one at 0.02, with the camera over the middle: the ratio is above and below 1.)
const rows = [['near', 0.75], ['far', 0.02]] as const;

for (const [where, py] of rows) test(`text-padding and icon-padding grow with the perspective ratio for a ${where} symbol at pitch 60 (#2069)`, () => {
    const text = (pad: number) => place({'text-field': 'Main', 'text-padding': pad}, py, 60);
    const icon = (pad: number) => place({'icon-image': 'a', 'icon-padding': pad}, py, 60);
    const a = text(0), b = text(10), k = perspective(a.tr, a.p.depth);
    assert.ok(Math.abs(k - 1) > 0.05, `the ratio is ${k}`);
    // MapLibre GL JS multiplies the padded box by `tileToViewport`, which has the ratio: 10 px are 10 * k px on each side.
    assert.ok(Math.abs(width(b.boxes[0]) - width(a.boxes[0]) - 20 * k) < 1e-6, `text-padding 10 adds ${width(b.boxes[0]) - width(a.boxes[0])} px, not ${20 * k}`);
    assert.ok(Math.abs(height(b.boxes[0]) - height(a.boxes[0]) - 20 * k) < 1e-6, `text-padding 10 adds ${height(b.boxes[0]) - height(a.boxes[0])} px in height, not ${20 * k}`);
    // The icon of 20 px with `icon-padding` 10 has a box of 40 * k px, as the pair of icons of #2069 shows in MapLibre GL JS.
    const c = icon(10).boxes[0];
    assert.ok(Math.abs(width(c) - 40 * k) < 1e-6 && Math.abs(height(c) - 40 * k) < 1e-6, `the icon box is ${width(c)} by ${height(c)} px, not ${40 * k}`);
});

test('text-padding of point text on the ground lies on the ground at pitch 60 (#2574)', () => {
    const layout = {'text-field': 'Main', 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'};
    const a = place({...layout, 'text-padding': 0}, 0.4, 60), b = place({...layout, 'text-padding': 10}, 0.4, 60);
    const [fa, fb, fc, fd] = a.p.frame, g = flatSize(a.tr, a.p.depth);
    // MapLibre GL JS adds 10 px times `flatSize` on the ground on each side and projects the padded box: the growth on the
    // screen is that padding through the frame of the text, about half as much in height as in width at pitch 60. (The
    // frame at the anchor gives it within 5%: the perspective of each corner changes it a little, #1736.)
    const dw = width(b.boxes[0]) - width(a.boxes[0]), dh = height(b.boxes[0]) - height(a.boxes[0]);
    assert.ok(Math.abs(dw - 20 * g * (Math.abs(fa) + Math.abs(fc))) < 0.05 * dw, `text-padding 10 adds ${dw} px in width, not ${20 * g * (Math.abs(fa) + Math.abs(fc))}`);
    assert.ok(Math.abs(dh - 20 * g * (Math.abs(fb) + Math.abs(fd))) < 0.05 * dh, `text-padding 10 adds ${dh} px in height, not ${20 * g * (Math.abs(fb) + Math.abs(fd))}`);
    assert.ok(dw > 1.5 * dh, `the padding is ${dw} px wide and ${dh} px high on the screen`);
});

for (const pitch of [0, 60]) test(`text-variable-anchor: the text stands text-padding farther from its anchor at pitch ${pitch} (#1779)`, () => {
    // As in MapLibre GL JS (`calculateVariableLayoutShift`), the shift is half of the padded box, in each direction.
    for (const [anchor, ux, uy] of [['left', 1, 0], ['top', 0, 1], ['bottom-right', -1, -1]] as const) {
        const at = (pad: number) => place({'text-field': 'Main', 'text-variable-anchor': [anchor], 'text-padding': pad}, 0.4, pitch).p;
        const a = at(0), b = at(5), k = pitch ? perspective(place({'text-field': 'Main'}, 0.4, pitch).tr, a.depth) : 1;
        const dx = (b.x - b.ax) - (a.x - a.ax), dy = (b.y - b.ay) - (a.y - a.ay);
        assert.ok(Math.abs(dx - 5 * k * ux) < 1e-6 && Math.abs(dy - 5 * k * uy) < 1e-6, `${anchor}: text-padding 5 moves the text by ${dx}, ${dy}, not ${5 * k * ux}, ${5 * k * uy}`);
    }
});
