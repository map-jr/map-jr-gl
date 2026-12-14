// The line labels of a dense tile take about 100 ms to shape on a phone (Cairo, 1612 line labels in one tile): a moving
// map shapes them in slices, `pause` of `lineLabels`, and the result is the same as that of one run (#4533).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 10, tx = 500, ty = 400, n = 2 ** z;
const lngOf = (x: number) => (tx + x) / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI;

function tileLabels() {
    const features = Array.from({length: 30}, (_, i) => ({type: 'Feature', properties: {name: `Street ${i}`}, geometry: {type: 'LineString', coordinates: [[0.05, 0.03 + i * 0.03], [0.95, 0.04 + i * 0.03]].map(([x, y]) => [lngOf(x), latOf(y)])}}));
    const layer = compileLayer({id: 'c', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'symbol-spacing': 100, 'text-size': 16, 'text-field': ['get', 'name']}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features} as any), z, tx, ty);
    return buildTile(data, z, [layer], z).labels.c ?? [];
}

test('the line labels of a tile are shaped in slices when pause says so, with the result of one run', () => {
    const whole = lineLabels(tileLabels(), new EstimateShaper() as any, undefined, 22)!;
    assert.ok(whole.length > 30, `${whole.length} anchors`);
    const labels = tileLabels(), shaper = new EstimateShaper() as any;
    let shaped = 0, calls = 0, out;
    const shape = shaper.shape.bind(shaper);
    shaper.shape = (...a: any[]) => (shaped++, shape(...a));
    // (A pause after each label: each call shapes one label and stops.)
    while (!(out = lineLabels(labels, shaper, undefined, 22, undefined, undefined, undefined, undefined, () => true))) {
        calls++;
        assert.ok(calls <= labels.length, 'each call goes on');
    }
    assert.equal(shaped, 30, 'each label is shaped once');
    assert.equal(calls, 29, 'one call for each label but the last');
    assert.deepEqual(out.map(l => [l.text, l.x, l.y]), whole.map(l => [l.text, l.x, l.y]));
    assert.equal(lineLabels(labels, shaper, undefined, 22, undefined, undefined, undefined, undefined, () => true), out, 'the result is kept');
});
