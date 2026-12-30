// An icon that `icon-text-fit` stretches around text that is shorter than the parts of the image that do not stretch
// (#1772). As in MapLibre GL JS 6.17 (`minFontScaleX` and `minFontScaleY` of `getIconQuads`), the stretch zones get no
// length, and the icon keeps the length of its fixed parts, scaled about the anchor of the label: with `text-anchor`
// `center` the icon is centered on the anchor, and with `right` it ends at the anchor.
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

/** The left and right edges of the icon, relative to the anchor, of the label "A" at the center of the map. */
function iconEdges(anchor: string): [number, number] {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {
        'text-field': 'A', 'text-size': 20, 'text-anchor': anchor, 'icon-image': 'three-part', 'icon-text-fit': 'both',
    }})!;
    const point = {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: point} as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    // The image of the render test `icon-text-fit/stretch-underscale`: 60 by 10 pixels, of which 40 do not stretch.
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(),
        () => ({x: 0, y: 0, width: 60, height: 10, pixelRatio: 1, stretchX: [[20, 40]]}));
    assert.ok(placed.length === 1 && placed[0].icon, 'the label is placed with its icon');
    const i = placed[0].icon, x = i.x - 400;
    return [x - i.w / 2, x + i.w / 2];
}

test('an icon fitted to text shorter than its fixed parts keeps their length, centered on the anchor (#1772)', () => {
    const [l, r] = iconEdges('center');
    assert.ok(Math.abs(l + 20) < 0.01 && Math.abs(r - 20) < 0.01, `${l}..${r}`);
});

test('an icon fitted to text shorter than its fixed parts grows away from the anchor (#1772)', () => {
    const [l, r] = iconEdges('right');
    assert.ok(Math.abs(l + 40) < 0.01 && Math.abs(r) < 0.01, `right: ${l}..${r}`);
    const [l2, r2] = iconEdges('left');
    assert.ok(Math.abs(l2) < 0.01 && Math.abs(r2 - 40) < 0.01, `left: ${l2}..${r2}`);
});

test('an icon with icon-offset around text of size 0, or near 0, is centered at its offset (#5910)', () => {
    /** The edges of the icon from the anchor: left, top, right, bottom. */
    const edges = (image: Record<string, unknown>, layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'Name', 'icon-image': 'a', 'icon-offset': [10, 6], ...layout}} as any)!;
        const point = {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]};
        const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: point} as any), z, tx, ty), z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
        const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 40, height: 40, pixelRatio: 1, ...image}));
        assert.ok(p?.icon, 'the label is placed with its icon');
        const i = p.icon, x = i.x - 400, y = i.y - 300;
        return [x - i.w / 2, y - i.h / 2, x + i.w / 2, y + i.h / 2].map(v => Math.round(v * 100) / 100 + 0);
    };
    const stretch = {stretchX: [[16, 24]], stretchY: [[16, 24]]};
    // The pixels that MapLibre GL JS 6.23.1 drew for a text-size of 0 and of 1e-6, in Chromium.
    const want = {none: [-10, -14, 30, 26], width: [-6, -14, 26, 26], height: [-10, -10, 30, 22], both: [-6, -10, 26, 22]};
    for (const [fit, box] of Object.entries(want)) for (const size of [0, 1e-6, 0.01]) for (const anchor of ['center', 'bottom-right'])
        assert.deepEqual(edges(stretch, {'icon-text-fit': fit, 'text-size': size, 'text-anchor': anchor}).map(Math.round), box, `${fit}, text-size ${size}, ${anchor}`);
    // (With padding the box has a size, and the offset grows with it as before: 32 pixels do not stretch, for a box of 16 by 8.)
    assert.deepEqual(edges(stretch, {'icon-text-fit': 'both', 'text-size': 0, 'icon-text-fit-padding': [4, 8, 4, 8]}), [4, 8, 36, 40]);
    // With a content box, its fixed 8 pixels are centered. (There MapLibre GL JS draws the ends of the icon over each other, around the same center.)
    assert.deepEqual(edges({...stretch, content: [12, 12, 28, 28]}, {'icon-text-fit': 'both', 'text-size': 0}), [-6, -10, 26, 22]);
    // An empty text gives the icon its own size.
    assert.deepEqual(edges(stretch, {'icon-text-fit': 'both', 'text-size': 0, 'text-field': ''}), want.none);
});
