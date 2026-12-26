// The placement of `text-variable-anchor` follows MapLibre GL JS (#1035): an anchor where nothing is in the way comes
// before an anchor that overlaps, the anchor of the previous placement is tried first, and an icon fitted to the text
// must fit at the anchor too.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 10, tx = 300, ty = 380, n = 2 ** z;
const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}), z, tx, ty);
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const icon = {x: 0, y: 0, width: 10, height: 10, pixelRatio: 1} as any;

const place = (layout: Record<string, unknown>, grid = new CollisionGrid(), prev?: (key: string) => string | undefined) => {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'Name', ...layout}})!;
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    return placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, () => icon, undefined, prev)[0];
};
/** A grid with a box over the screen below the point (where text at the anchor `top` goes). */
const blockedBelow = () => { const g = new CollisionGrid(); g.insert(0, 312, 800, 600); return g; };

test('variable anchor: with text-allow-overlap, a free anchor comes before the first anchor that overlaps', () => {
    const p = place({'text-variable-anchor': ['top', 'bottom'], 'text-allow-overlap': true}, blockedBelow());
    assert.equal(p.anchor, 'bottom');
    assert.ok(p.y < p.ay);
});

test('variable anchor: when every anchor overlaps, text-allow-overlap places it at the first anchor', () => {
    const g = blockedBelow(); g.insert(0, 0, 800, 288);
    assert.equal(place({'text-variable-anchor': ['top', 'bottom'], 'text-allow-overlap': true}, g).anchor, 'top');
    assert.equal(place({'text-variable-anchor': ['top', 'bottom']}, g), undefined);
});

test('variable anchor: the anchor of the previous placement is tried first', () => {
    assert.equal(place({'text-variable-anchor': ['top', 'bottom']}).anchor, 'top');
    assert.equal(place({'text-variable-anchor': ['top', 'bottom']}, undefined, () => 'bottom').anchor, 'bottom');
});

test('variable anchor: with icon-text-fit, an anchor where the fitted icon overlaps is not taken', () => {
    // The icon is fitted with a padding of 30 pixels on the right of the text.
    const layout = {'text-variable-anchor': ['left', 'right'], 'icon-image': 'pin', 'icon-text-fit': 'both', 'icon-text-fit-padding': [0, 30, 0, 0]};
    const free = place(layout);
    assert.equal(free.anchor, 'left');
    // A box right of the text at the anchor left, which only its icon reaches.
    const right = free.x + free.shaped!.width * free.size / 24 / 2 + 10, g = new CollisionGrid();
    g.insert(right, 0, 800, 600);
    const p = place(layout, g);
    assert.equal(p.anchor, 'right');
    assert.ok(p.icon!.x - p.icon!.w / 2 < p.x && p.x < p.ax);
});

// As in MapLibre GL JS, a label is placed when its box reaches into the view grown by 100 pixels, also when its anchor is
// further out (#1047). The point is 120 pixels right of the view here, 20 pixels past that border.
const outside = (layout: Record<string, unknown>) => {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'A longer name', ...layout}})!;
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng - 520 / (512 * n) * 360, lat], z, 0, 0);
    const shaper = new EstimateShaper();
    const run = () => placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], shaper, new CollisionGrid(), () => icon)[0];
    // (The second placement uses the reach that the first one kept with the label.)
    const first = run(), second = run();
    assert.deepEqual([second?.x, second?.y, second?.icon?.x], [first?.x, first?.y, first?.icon?.x]);
    return second;
};

test('a label whose anchor is outside the view is placed where its box reaches into the view', () => {
    const p = outside({'text-variable-anchor': ['left', 'right']});
    assert.ok(p, 'the label is placed');
    assert.ok(p.ax > 900, `the anchor is at x ${p.ax}`);
    assert.equal(p.anchor, 'right');
    assert.ok(p.x < p.ax);
    assert.ok(outside({'text-anchor': 'right'}), 'a fixed anchor whose text reaches into the view');
    assert.ok(outside({'text-anchor': 'left', 'icon-image': 'pin', 'icon-offset': [-20, 0], 'text-optional': true})?.icon, 'an icon that reaches into the view');
});

test('a box outside the view that does not reach into the view grown by 100 pixels is not placed', () => {
    assert.equal(outside({'text-variable-anchor': ['left']}), undefined);
    assert.equal(outside({'text-anchor': 'left'}), undefined);
    assert.equal(outside({'text-anchor': 'left', 'icon-image': 'pin', 'text-optional': true}), undefined);
    // (The same for a label whose anchor is in the view: an offset of 40 ems takes the box at the anchor `left` 640 pixels to the right.)
    assert.equal(place({'text-variable-anchor-offset': ['left', [40, 0], 'right', [0, 0]]}).anchor, 'right');
    assert.equal(place({'text-offset': [0, -30]}), undefined);
});

test('the padding of a size by zoom is not scaled: the box is that of the size at the zoom of the tile plus 1, as in MapLibre GL JS (#5478)', () => {
    const at = (zoom: number, pitch: number, size: unknown, anchor: string, more: Record<string, unknown>) => {
        const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'Name', 'text-size': size, 'text-variable-anchor': [anchor], 'text-radial-offset': 1, 'text-padding': 10, ...more}} as any)!;
        const labels = buildTile(data, z, [layer], false).labels, tr = new Transform(), grid = new CollisionGrid(), boxes: number[][] = [], insert = grid.insert;
        grid.insert = function (...a: any[]) { boxes.push(a.slice(0, 4)); return (insert as any).apply(this, a); } as any;
        tr.width = 800; tr.height = 600;
        tr.set([lng, lat], zoom, 0, pitch);
        assert.equal(placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, () => icon).length, 1);
        assert.ok(boxes.length);
        return boxes.flat();
    };
    for (const zoom of [z + 0.1, z + 0.5, z + 0.9]) for (const pitch of [0, 50]) for (const anchor of ['top', 'bottom-right', 'left'])
        for (const more of [{}, {'text-rotate': 30}, {'text-pitch-alignment': 'map'}, {'icon-image': 'pin', 'icon-text-fit': 'both'}]) {
            const box = at(zoom, pitch, ['interpolate', ['linear'], ['zoom'], z, 10, z + 1, 20], anchor, more), want = at(zoom, pitch, 20, anchor, more);
            assert.equal(box.length, want.length);
            box.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.01, `${zoom} ${pitch} ${anchor} ${JSON.stringify(more)}: ${box} is not ${want}`));
        }
});
