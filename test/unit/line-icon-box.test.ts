// The collision box of an icon along a line (#1774). As in MapLibre GL JS 6.17 (`CollisionFeature` with `alignLine`
// false), the box of the icon is not turned with the line: it is the box that the icon would have at a point. A box
// that is turned with a diagonal line is wider by up to the square root of 2, and drops a third of the icons that
// MapLibre GL JS draws along lines with a small `symbol-spacing`.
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
// A line from the top left to the bottom right of the tile, at 45 degrees on the screen.
const line = {type: 'LineString', coordinates: [[lngOf(tx + 0.1), latOf(ty + 0.1)], [lngOf(tx + 0.9), latOf(ty + 0.9)]]};

/** The boxes that the icons of 20 by 10 pixels along the line put in the grid, with `layout` added to the layer. */
function iconBoxes(layout: Record<string, unknown>, bearing = 0, pitch = 0): number[][] {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-padding': 2, 'symbol-placement': 'line', 'symbol-spacing': 100, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: line} as any), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, bearing, pitch);
    const boxes: number[][] = [];
    const grid = new CollisionGrid(), insert = grid.insert.bind(grid);
    grid.insert = (...b: [number, number, number, number]) => { boxes.push(b); return insert(...b); };
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid,
        () => ({x: 0, y: 0, width: 20, height: 10, pixelRatio: 1}));
    assert.ok(placed.length > 1 && placed.every((p: any) => p.icon) && boxes.length === placed.length, 'the icons are placed with one box each');
    return boxes;
}
const size = (b: number[]) => [b[2] - b[0], b[3] - b[1]];
const near = (a: number[], b: number[]) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 1e-6), `${a} is not ${b}`);
/** `v` pixels from the anchor cut toward 0 to whole tile units of 1/16 pixel, as MapLibre GL JS cuts the sides of a box (#4579). */
const cut = (v: number) => Math.trunc(v * 16) / 16;

test('the box of an icon along a line is not turned with the line (#1774)', () => {
    // (The icon is drawn along the line at 45 degrees; its box is the one of 20 by 10 pixels and padding 2.)
    for (const b of iconBoxes({})) near(size(b), [24, 14]);
});

test('the box of an icon that icon-text-fit stretches around text along a line is not turned with the line (#2462)', () => {
    // As in MapLibre GL JS, the box is the icon around the text before the text follows the line: wider than tall on the
    // line at 45 degrees. (The box turned with the line had the bounds of a square there.)
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-text-fit': 'both', 'icon-padding': 0, 'text-field': 'Main Street', 'text-size': 16, 'symbol-placement': 'line', 'symbol-spacing': 1000}})!;
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: line} as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const boxes: number[][] = [];
    const grid = new CollisionGrid(), insert = grid.insert.bind(grid);
    grid.insert = (...b: [number, number, number, number, number?]) => { boxes.push(b); return insert(...b); };
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid,
        () => ({x: 0, y: 0, width: 20, height: 10, pixelRatio: 1}));
    assert.ok(placed.length === 1 && placed[0].icon, 'the icon is placed');
    // (The box of the icon goes into the grid after those of its text.)
    const b = boxes[boxes.length - 1];
    assert.ok(size(b)[0] > 3 * size(b)[1], `${size(b)}`);
});

test('the box of an icon along a line turns with icon-rotate and the bearing, as at a point (#1774)', () => {
    const side = 2 * cut(38 * Math.SQRT1_2 / 2);
    // `icon-rotate` 45 turns the box of 24 by 14 pixels to a square of 38 / sqrt(2) pixels a side (less the cut to tile units).
    for (const b of iconBoxes({'icon-rotate': 45})) near(size(b), [side, side]);
    // At bearing 45 that square is turned by the bearing again, as `text-rotation-alignment` is `map` along a line (#2037).
    for (const b of iconBoxes({'icon-rotate': 45}, 45)) near(size(b), [side * Math.SQRT2, side * Math.SQRT2]);
});

test('the box of an icon along a line lies on the ground at pitch when the text does, as in MapLibre GL JS (#2461)', () => {
    // MapLibre GL JS projects the box of every icon with `text-pitch-alignment`, which is `map` along a line, also when
    // `icon-rotation-alignment: viewport` stands the icon up: at pitch 60 the box of 24 by 14 pixels is about half as tall.
    for (const b of iconBoxes({'icon-rotation-alignment': 'viewport'}, 0, 60)) assert.ok(size(b)[1] < 10, `${size(b)}`);
    // With `text-pitch-alignment: viewport` the box stays on the screen: 24 by 14 pixels times the perspective ratio,
    // its padding too (#2592).
    for (const b of iconBoxes({'icon-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport'}, 0, 60)) assert.ok(size(b)[1] > 12 && Math.abs(size(b)[0] / size(b)[1] - 24 / 14) < 1e-6, `${size(b)}`);
    // At pitch 0 the box on the ground is the box at a point: 26 by 10 pixels with 6 pixels of padding on the right,
    // turned by `icon-rotate` 30 and then by the bearing 40, as `text-rotation-alignment` is `map` along a line (#2037).
    // (The sides from the anchor are cut to tile units: the box is 3 pixels right of the anchor.)
    const r = Math.PI / 6, t = 40 * Math.PI / 180, w0 = 26 * Math.cos(r) + 10 * Math.sin(r), h0 = 26 * Math.sin(r) + 10 * Math.cos(r);
    const w = cut(3 + w0 / 2) - cut(3 - w0 / 2), h = 2 * cut(h0 / 2);
    const want = [w * Math.cos(t) + h * Math.sin(t), w * Math.sin(t) + h * Math.cos(t)];
    for (const b of iconBoxes({'icon-rotation-alignment': 'viewport', 'icon-rotate': 30, 'icon-padding': [0, 6, 0, 0]}, 40)) {
        assert.ok(size(b).every((v, i) => Math.abs(v - want[i]) < 0.05), `${size(b)} is not ${want}`);
    }
});

test('the icons of a long line with a small symbol-spacing are placed every spacing, as in MapLibre GL JS (#1774)', () => {
    // (The icons are 20 pixels wide every 24 pixels: a box turned with the line, 24 * sqrt(2) wide, drops every second one.)
    const all = iconBoxes({'symbol-spacing': 24, 'icon-padding': 1}).length, spaced = iconBoxes({'symbol-spacing': 48, 'icon-padding': 1}).length;
    assert.ok(all >= 2 * spaced - 1, `${all} icons at a spacing of 24 pixels, ${spaced} at 48`);
});
