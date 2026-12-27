// The vertical part of `text-anchor` on a line label (#3155): as `shapeText` of MapLibre GL JS does with its vertical
// alignment, "bottom" puts the text half a line height above the line and "top" below it. The collision circles stay on
// the line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

/** The label of a level line along the equator, on a view of 256 pixels at zoom 0, with `text-anchor` `anchor` and `layout`. */
function place(anchor: string, layout = {}): any {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'AAAA', 'text-size': 20, 'text-anchor': anchor, ...layout} as any})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 256; tr.height = 256;
    tr.set([0, 0], 0, 0, 0);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
}

const ys = (p: any): number[] => p.curve.filter((_: number, i: number) => i % 3 === 1);

test('text-anchor bottom and top move a line label across the line by half a line height, as in MapLibre GL JS (#3155)', () => {
    const center = place('center'), bottom = place('bottom'), top = place('top'), corner = place('bottom-left');
    assert.ok(center?.curve && bottom?.curve && top?.curve && corner?.curve, 'all four labels are placed');
    // Half of `text-line-height` (1.2 em by default) of 20 px text is 12 px.
    for (const [i, y] of ys(center).entries()) {
        assert.ok(Math.abs(ys(bottom)[i] - (y - 12)) < 1e-6, `bottom: ${ys(bottom)[i]} is 12 px above ${y}`);
        assert.ok(Math.abs(ys(top)[i] - (y + 12)) < 1e-6, `top: ${ys(top)[i]} is 12 px below ${y}`);
    }
    assert.deepEqual(bottom.boxes, center.boxes, 'the collision circles stay on the line');
});

test('text along a line takes text-anchor and no text-offset with a list of anchors, as in MapLibre GL JS (#5546)', () => {
    const offset = {'text-offset': [0.5, 1]}, plain = place('top'), moved = place('top', offset);
    for (const [i, y] of ys(plain).entries()) assert.ok(Math.abs(ys(moved)[i] - (y + 20)) < 1e-6, `without a list: ${ys(moved)[i]} is 20 px below ${y}`);
    for (const list of [{'text-variable-anchor': ['bottom', 'left']}, {'text-variable-anchor-offset': ['left', [1, 2]]}]) {
        const p = place('top', {...offset, ...list});
        assert.deepEqual(p.curve, plain.curve, `${JSON.stringify(list)}: the text is where it is without text-offset`);
        assert.deepEqual(p.boxes, plain.boxes, 'and so are its circles');
    }
});

test('text along a line takes text-radial-offset in place of text-offset, as in MapLibre GL JS (#5583)', () => {
    const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, expected ${b}`);
    // (Half an em of 20 px text, and 7/24 em towards the line at a top or bottom anchor. A corner anchor shares the half em between both axes.)
    for (const [anchor, x, y] of [['center', 0, 0], ['top', 0, 10 - 35 / 6], ['bottom', 0, 35 / 6 - 10], ['left', 10, 0], ['top-right', -10 / Math.SQRT2, 10 / Math.SQRT2 - 35 / 6]] as const) {
        const plain = place(anchor), moved = place(anchor, {'text-radial-offset': 0.5, 'text-offset': [1, 1]});
        near(moved.curve[0] - plain.curve[0], x, `${anchor}, along the line`); near(moved.curve[1] - plain.curve[1], y, `${anchor}, across the line`);
        // (Upright text at a point of the line has its anchor and its offset as at a point.)
        const upright = {'text-rotation-alignment': 'viewport'}, up = place(anchor, {...upright, 'text-radial-offset': 0.5}), point = place(anchor, {'symbol-placement': 'point', 'text-radial-offset': 0.5});
        near(up.x - up.ax, point.x - point.ax, `${anchor}, upright, x`); near(up.y - up.ay, point.y - point.ay, `${anchor}, upright, y`);
    }
    assert.deepEqual(place('top', {'text-variable-anchor': ['top'], 'text-radial-offset': 0.5}).curve, place('top').curve, 'a list of anchors turns it off');
});

test('upright text at a point of a line tries the anchors of a list, and text-rotate turns it in its place (#5584)', () => {
    const upright = {'text-rotation-alignment': 'viewport'};
    for (const list of [{'text-variable-anchor': ['left', 'top'], 'text-radial-offset': 1}, {'text-variable-anchor-offset': ['bottom', [1, 2]]}]) for (const rotate of [0, 30]) {
        const layout = {...list, 'text-rotate': rotate}, up = place('center', {...upright, ...layout}), point = place('center', {...layout, 'symbol-placement': 'point'});
        const at = (p: any) => [p.x - p.ax, p.y - p.ay, p.angle].map(v => +v.toFixed(6));
        assert.ok(up.anchor, 'an anchor of the list is chosen'); assert.equal(up.anchor, point.anchor);
        assert.deepEqual(at(up), at(point), `${JSON.stringify(layout)}: as at a point`);
    }
});
