// A line label whose text has an image (`["format", "London", ["image", "dlr"]]`) is placed again when the image has
// arrived (#3457). The anchors depend on the width of the text, and the first placement, before the sprite had arrived,
// took the width of a placeholder and stayed in the cache, so that the picture depended on the order of the requests.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import './fixtures/more-expressions.ts';

const z = 10, tx = 500, ty = 400, n = 2 ** z;
const lngOf = (x: number) => (tx + x) / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI;

function tileLabels() {
    const geometry = {type: 'LineString', coordinates: [[0.05, 0.5], [0.95, 0.5]].map(([x, y]) => [lngOf(x), latOf(y)])};
    const layer = compileLayer({id: 'c', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'symbol-spacing': 100, 'text-size': 16, 'text-field': ['format', 'London', ['image', 'dlr']]}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, tx, ty);
    return buildTile(data, z, [layer], z).labels.c ?? [];
}

test('a line label with an image is placed again when the image arrives', () => {
    const wide = {width: 300, height: 20, pixelRatio: 1} as any;
    let have = false;
    const shaper = new EstimateShaper() as any;
    shaper.images = (name: string) => have && name === 'dlr' ? wide : undefined;
    const labels = tileLabels();
    const before = lineLabels(labels, shaper, shaper.images, 22);
    have = true;
    const after = lineLabels(labels, shaper, shaper.images, 22);
    const fresh = lineLabels(tileLabels(), shaper, shaper.images, 22);
    assert.notEqual(before.length, fresh.length, 'the image changes the number of anchors (test setup)');
    assert.deepEqual(after.map(l => [l.x, l.y]), fresh.map(l => [l.x, l.y]), 'the anchors are those of a label that was placed with the image');
});
