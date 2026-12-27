// An icon that `icon-text-fit` fits to text at an anchor of `text-variable-anchor` stays around its text: as in MapLibre
// GL JS (`updateVariableAnchorsForBucket`), `text-translate` moves the drawn icon with the text, and `icon-translate`
// moves only its collision box (#5547). With `text-anchor`, `icon-translate` moves the drawn icon, and `text-translate` does not (#5585).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const center: [number, number] = [(tx + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI];
const list = {'text-variable-anchor': ['left'], 'text-radial-offset': 1};

/** The label with a fitted icon at the center of the map, and the center of its icon and of the box of the icon from the center of its text. */
function place(layout: Record<string, unknown>, paint: Record<string, unknown> = {}, pitch = 0) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'icon-image': 'a', 'icon-text-fit': 'both', ...layout}, paint} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: center}}), z, tx, ty);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(),
        () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    assert.ok(p?.icon && p.iconBox, 'the label is placed with its icon');
    const b = p.iconBox;
    return {tr, p, x: p.icon.x - p.x, y: p.icon.y - p.y, bx: (b[0] + b[2]) / 2 - p.x, by: (b[1] + b[3]) / 2 - p.y};
}
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.6, `${what}: ${a}, expected ${b}`);

for (const pitch of [0, 60]) test(`at pitch ${pitch}, icon-translate moves the box of a fitted icon and not the icon with a variable anchor (#5547)`, () => {
    const paint = {'icon-translate': [30, 40]}, still = place(list, {}, pitch);
    for (const layout of [list, {'text-variable-anchor-offset': ['left', [1, 0]]}]) {
        const l = place(layout, paint, pitch);
        near(l.x, 0, 'the icon from the text, x'); near(l.y, 0, 'the icon from the text, y');
        assert.ok(l.bx > still.bx + 20 && l.by > still.by + 10, `the box moves: ${l.bx}, ${l.by}`);
    }
    const fixed = place({'text-anchor': 'left'}, paint, pitch);
    assert.ok(fixed.x > 20 && fixed.y > 10, `with text-anchor the icon moves: ${fixed.x}, ${fixed.y}`);
});

test('a fitted icon with a variable anchor moves with a transition of text-translate and not of icon-translate (#5547)', () => {
    const {tr, p} = place(list, {'text-translate': [5, 0], 'icon-translate': [0, 7]}), d = {...p, icon: {...p.icon!}};
    moveLabel(tr, p, d, p.ax, p.ay, p.depth, 0, false, [[[25, 10], 'map'], [[-50, -60], 'map']]);
    near(d.x - p.x, 20, 'the text, x'); near(d.y - p.y, 10, 'the text, y');
    near(d.icon.x - p.icon!.x, 20, 'the icon, x'); near(d.icon.y - p.icon!.y, 10, 'the icon, y');
});

test('text-translate does not move a fitted icon whose text has a fixed anchor, nor the box of any fitted icon (#5585)', () => {
    const paint = {'text-translate': [30, 60]}, fixed = {'text-anchor': 'left'}, plain = place(fixed), moved = place(fixed, paint), {p} = moved;
    near(p.x - plain.p.x, 30, 'the text, x'); near(p.y - plain.p.y, 60, 'the text, y');
    near(p.icon!.x, plain.p.icon!.x, 'the icon, x'); near(p.icon!.y, plain.p.icon!.y, 'the icon, y');
    assert.deepEqual(p.iconBox, plain.p.iconBox, 'the box of the icon');
    // (At an anchor of a list the drawn icon stays around its text, and its box does not.)
    const l = place(list, paint);
    near(l.x, 0, 'the icon from the text, x'); near(l.y, 0, 'the icon from the text, y');
    near(l.bx, -30, 'the box from the text, x'); near(l.by, -60, 'the box from the text, y');
});

test('the same label in two layers has the text-translate of each layer (#5585)', () => {
    const layers = [{}, {'text-translate': [40, 50]}].map((paint, i) => compileLayer({id: 's' + i, type: 'symbol', source: 'g', layout: {'text-field': 'Main Street'}, paint} as any)!);
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: center}}), z, tx, ty), tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(center, z, 0, 0);
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), new CollisionGrid());
    assert.equal(placed.length, 2);
    for (const p of placed) { const by = p.layer === 's1' ? [40, 50] : [0, 0]; near(p.x - p.ax, by[0], `${p.layer}, x`); near(p.y - p.ay, by[1], `${p.layer}, y`); }
});
