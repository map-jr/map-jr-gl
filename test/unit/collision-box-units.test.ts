// MapLibre GL JS keeps a GeoJSON point in whole units of a tile 8192 wide, and the sides of a collision box from its
// anchor in whole units of that tile (Int16 in `CollisionBoxArray`, 1/16 pixel at the size of the layout). Without both,
// the boxes of the render test `debug/collision-pitched-wrapped` were 1 pixel off in places (#4579).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, boxAround, placeLabels, quadBox, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
// (A point 1/8192 of the tile right of and below the center of the tile: 2048.5 units of this tile, which is 4096 wide.)
const lng = (tx + 0.5 + 1 / 8192) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5 + 1 / 8192) / n))) * 180 / Math.PI;
const point = () => sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}), z, tx, ty);

test('GeoJSON: a point keeps halves of a tile unit, in the circles and in the labels', () => {
    const data = point();
    const circle = compileLayer({id: 'c', type: 'circle', source: 's'})!, symbol = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': 'A'}})!;
    const built = buildTile(data, z, [circle, symbol], false), pos = (toGL(built).tile.layers.c as any).pos;
    assert.ok(pos instanceof Float32Array, 'the vertices of the circles are floats');
    assert.deepEqual([pos[0], pos[1]], [2048.5, 2048.5]);
    assert.deepEqual([built.labels.t[0].x, built.labels.t[0].y], [2048.5, 2048.5]);
});

test('placement: the sides of a text box from its anchor are whole tile units of MapLibre GL JS', () => {
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`}, tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    const layer = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': 'Label', 'text-size': 16}})!;
    const labels = buildTile(point(), z, [layer], false).labels;
    const [placed] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
    const [x0, y0, x1, y1] = placed.boxes![0];
    // (The half height of one line of 16 pixels with `text-padding` 2 is 9.6 + 2 = 11.6 pixels, 185.6 units: MapLibre GL JS keeps 185.)
    assert.equal(Math.round((y1 - y0) * 1e9) / 1e9, 2 * 185 / 16);
    for (const v of [x0 - placed.x, x1 - placed.x, y0 - placed.y, y1 - placed.y]) assert.equal(Math.abs(v * 16 - Math.round(v * 16)) < 1e-6, true, `${v} is a whole unit`);
});

test('placement: a GeoJSON tile above its maxzoom cuts the sides with the whole over-scaling, a vector tile with its slices', () => {
    // (MapLibre GL JS slices an over-zoomed tile only for a source of type "vector" (#4639). A tile of zoom 14 shown at 20
    // has the over-scaling 64: a unit of 64 / 16 = 4 pixels. A vector tile is cut into tiles of 22 - 4 = 18, 16 a side: 0.25 pixels.)
    const gz = 14, gx = Math.floor(tx * 2 ** (gz - z)), gy = Math.floor(ty * 2 ** (gz - z)), id = {z: gz, x: gx, y: gy, w: 0, key: `${gz}/${gx}/${gy}`};
    const m = 2 ** gz, plng = (gx + 0.5) / m * 360 - 180, plat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (gy + 0.5) / m))) * 180 / Math.PI;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [plng, plat]}}), gz, gx, gy);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([plng, plat], 20, 0, 0);
    const layer = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': 'Label', 'text-size': 16}})!;
    const height = (maxZoom?: number) => {
        const tile = buildTile(data, gz, [layer], 20, undefined, undefined, undefined, maxZoom);
        const [placed] = placeLabels(tr, renderItems(tr, [id], () => tile), [layer], new EstimateShaper(), new CollisionGrid());
        const [, y0, , y1] = placed.boxes![0];
        return Math.round((y1 - y0) * 1e9) / 1e9;
    };
    // (The half height is 11.6 pixels: 2 units of 4 pixels for GeoJSON, 46 units of 0.25 pixels for a vector source.)
    assert.equal(height(), 2 * 8);
    assert.equal(height(tr.maxZoom), 2 * 11.5);
});

test('boxAround and quadBox cut the sides toward the anchor, before the turn by the bearing', () => {
    const u = 1 / 16;
    // (A box 10.03 wide and 4 high whose center is 3 pixels right of the anchor at (100, 50).)
    assert.deepEqual(boxAround(103, 50, 10.03, 4, 0, 0, 0, undefined, [100, 50, u]), [103 - 5, 48, 103 + 5, 52]);
    // (Turned by a quarter, the sides of the box before the turn are cut, and the box turns about the anchor.)
    const turned = boxAround(100, 53, 10.03, 4, Math.PI / 2, 0, Math.PI / 2, undefined, [100, 50, u]).map(v => Math.round(v * 1e9) / 1e9);
    assert.deepEqual(turned, [98, 53 - 5, 102, 53 + 5]);
    // (On the ground: the center 3 units right of the anchor, with the frame of the identity.)
    assert.deepEqual(quadBox([1, 0, 0, 1], 103, 50, 10.03, 4, 0, [3, 0, u]), [98, 48, 108, 52]);
});

/** Whether each side of `b` is a whole tile unit of 1/16 pixel from (x, y), or from the center of `b`. */
const wholeFrom = (b: readonly number[], x: number, y: number) => [b[0] - x, b[2] - x, b[1] - y, b[3] - y].every(v => Math.abs(v * 16 - Math.round(v * 16)) < 1e-6);

test('placement: the screen boxes of an icon that icon-text-fit fits to text are cut to tile units, the test before it too (#4640)', () => {
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`}, tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    // (`icon-padding` 1.03 makes each side 1.03 pixels longer than the text: not a whole unit of 1/16 pixel.)
    const layer = compileLayer({id: 't', type: 'symbol', source: 's', layout: {'text-field': 'Label', 'text-size': 16, 'icon-image': 'a', 'icon-text-fit': 'both', 'icon-padding': 1.03}})!;
    const labels = buildTile(point(), z, [layer], false).labels;
    const tested: number[][] = [], grid = new CollisionGrid(), hits = grid.hitsBox.bind(grid);
    grid.hitsBox = (b: readonly number[]) => { tested.push([...b]); return hits(b); };
    const [placed] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid,
        () => ({x: 0, y: 0, width: 20, height: 10, pixelRatio: 1}));
    assert.ok(placed?.icon && placed.iconBox, 'the icon is placed');
    assert.ok(wholeFrom(placed.iconBox, placed.x, placed.y), `${placed.iconBox} has whole units from (${placed.x}, ${placed.y})`);
    // (The test of the fitted icon with the text: the second box that the placement tests, after the box of the text.)
    assert.ok(tested.length >= 2 && wholeFrom(tested[1], placed.x, placed.y), `${tested[1]} has whole units from (${placed.x}, ${placed.y})`);
});

test('placement: the screen box of an icon along a line is cut to tile units from its anchor (#4640)', () => {
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`}, tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    const lineOf = (x: number, y: number) => [(tx + x) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI];
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [lineOf(0.1, 0.5), lineOf(0.9, 0.5)]}}), z, tx, ty);
    // (`text-pitch-alignment: viewport` keeps the box on the screen; on the ground `groundBox` cuts it already.)
    const layer = compileLayer({id: 'r', type: 'symbol', source: 's', layout: {'icon-image': 'a', 'icon-padding': 1.03, 'symbol-placement': 'line', 'symbol-spacing': 1000, 'text-pitch-alignment': 'viewport'}})!;
    const labels = buildTile(data, z, [layer], false).labels;
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(),
        () => ({x: 0, y: 0, width: 20, height: 10, pixelRatio: 1}));
    assert.ok(placed.length > 0);
    for (const p of placed) assert.ok(p.iconBox && wholeFrom(p.iconBox, p.x, p.y), `${p.iconBox} has whole units from (${p.x}, ${p.y})`);
});
