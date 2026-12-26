// The `content` box of an image fills the box of the icon on each axis, also on the axis that `icon-text-fit: width` or
// `height` does not fit to the text, and where the feature has no text (`getIconQuads` of MapLibre GL JS, #5540).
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
/** The image `nine-part-content` of the render tests: 20 by 20 pixels on the map, and its content the middle 10 by 10. */
const image = {x: 0, y: 0, width: 40, height: 40, pixelRatio: 2, stretchX: [[10, 30]], stretchY: [[10, 30]], content: [10, 10, 30, 30]};

/** The width and the height of the icon, and its center from the anchor. */
function place(fit: string, text: string, meta: object, layout = {}) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': text, 'text-size': 16, 'icon-image': 'i', 'icon-text-fit': fit, ...layout}})!;
    const point = {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: point} as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => meta);
    assert.ok(p?.icon, 'the label is placed with its icon');
    return {w: p.icon.w, h: p.icon.h, x: p.icon.x - p.ax, y: p.icon.y - p.ay};
}
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.01, `${what}: ${a}, expected ${b}`);

test('icon-text-fit: the content box fills the size of the icon on the axis that is not fitted (#5540)', () => {
    const both = place('both', 'Label Label', image), width = place('width', 'Label Label', image), height = place('height', 'Label Label', image);
    near(width.w, both.w, 'the width with "width"'); near(width.h, 30, 'the height with "width"');
    near(height.h, both.h, 'the height with "height"'); near(height.w, 30, 'the width with "height"');
    near(width.y, 0, 'the icon stays centered');
});

test('icon-text-fit: the content box fills the size of the icon of a feature with no text (#5540)', () => {
    const p = place('both', '', image, {'icon-offset': [4, 0]});
    near(p.w, 30, 'the width'); near(p.h, 30, 'the height'); near(p.x, 4, 'the offset');
    near(place('none', '', image).w, 20, 'without icon-text-fit the icon has its own size');
});

test('icon-text-fit: an image without a content box keeps its size on the axis that is not fitted', () => {
    const {content, ...plain} = image;
    near(place('width', 'Label Label', plain).h, 20, 'the height'); near(place('height', 'Label Label', plain).w, 20, 'the width');
});
