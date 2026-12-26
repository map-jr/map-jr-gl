// An icon that `icon-text-fit` fits to text, of a feature that has no text (#2673). As in MapLibre GL JS 6.17, the icon
// has its own size. In a layer with `text-variable-anchor`, MapLibre GL JS places the icon and does not draw it
// (`updateVariableAnchorsForBucket` hides an icon that has no text to move it), so its box keeps other labels away. It
// draws the icon in a tile where no feature of the layer has text (`hasTextData`, #5539). A
// point in a layer with `symbol-placement: line` has no anchor along a line and places nothing.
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

/** Places a feature without a name and then one named "Name", both at the center of the map, in one symbol layer. */
function place(layout: Record<string, unknown>, name = 'Name') {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {
        'text-field': ['coalesce', ['get', 'name'], ''], 'icon-image': 'label', 'icon-text-fit': 'both', ...layout,
    }})!;
    const point = {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]};
    const data = {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {}, geometry: point},
        {type: 'Feature', properties: {name}, geometry: point},
    ]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    // The image of the render test `icon-text-fit/text-variable-anchor`: 76 by 38 pixels.
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(),
        () => ({x: 0, y: 0, width: 76, height: 38, pixelRatio: 1})) as {src: {text: string}; icon?: {w: number; h: number}}[];
}

test('with text-variable-anchor, the fitted icon of a feature without text takes its space and is not drawn (#2673)', () => {
    const placed = place({'text-variable-anchor': ['center']});
    assert.deepEqual(placed.map(p => p.src.text), [], 'the icon is not drawn, and the text at its place is not placed');
});

test('with text-variable-anchor, the fitted icon is drawn at its own size where no feature of the tile has text (#5539)', () => {
    for (const layout of [{'text-variable-anchor': ['top']}, {'text-variable-anchor-offset': ['top', [0, 1]]}]) {
        const placed = place(layout, '');
        assert.deepEqual(placed.map(p => [p.src.text, p.icon!.w, p.icon!.h]), [['', 76, 38]], 'the icon of one of the two features, at the size of its image');
    }
});

test('without text-variable-anchor, the fitted icon of a feature without text is drawn at its own size (#2673)', () => {
    const placed = place({});
    assert.equal(placed.length, 1, 'only the icon without text is placed');
    assert.ok(!placed[0].src.text && placed[0].icon, 'it is the icon of the feature without text');
    assert.deepEqual([placed[0].icon!.w, placed[0].icon!.h], [76, 38]);
});

test('a point in a layer with symbol-placement line places nothing (#2673)', () => {
    assert.deepEqual(place({'symbol-placement': 'line'}), []);
});
