// The anchor of `symbol-placement: line-center` (#1813): MapLibre GL JS (`getCenterAnchor`, `checkMaxAngle`) places text
// at the middle of the line only where the whole label fits on the line and the line turns by no more than
// `text-max-angle` under it. An icon alone keeps the middle of the line.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 10, tx = 500, ty = 400, n = 2 ** z;
const lngOf = (x: number) => (tx + x) / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI;

/** The labels that the map places for one line (points as fractions of the tile) with `line-center`. */
function centers(points: number[][], layout: Record<string, unknown>) {
    const geometry = {type: 'LineString', coordinates: points.map(([x, y]) => [lngOf(x), latOf(y)])};
    const layer = compileLayer({id: 'c', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-size': 16, ...layout}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, tx, ty);
    const labels = buildTile(data, z, [layer], z).labels.c ?? [];
    const icons = () => ({width: 16, height: 16, pixelRatio: 1}) as any;
    return lineLabels(labels, new EstimateShaper() as any, icons, 22);
}

test('line-center text on a straight line longer than the text is placed at the middle of the line', () => {
    const out = centers([[0.1, 0.5], [0.9, 0.5]], {'text-field': 'Caribbean Sea'});
    assert.equal(out.length, 1);
    assert.ok(Math.abs(out[0].x - 0.5 * 4096) < 1 && Math.abs(out[0].y - 0.5 * 4096) < 1, `the anchor is at ${out[0].x}, ${out[0].y}`);
    assert.ok(out[0].path && out[0].path.length > 4, 'the text has a path along the line');
});

test('line-center text on a line shorter than the text is not placed, as in MapLibre GL JS', () => {
    // The text is about 125 pixels wide, 1000 tile units at the zoom of the tile; the line is 400 units long.
    assert.deepEqual(centers([[0.45, 0.5], [0.55, 0.5]], {'text-field': 'Caribbean Sea'}), []);
});

test('line-center text where the line turns by more than text-max-angle is not placed, as in MapLibre GL JS', () => {
    // A right angle at the middle of the line, under the text. With `text-max-angle` 100 the label is placed.
    const bent = [[0.2, 0.5], [0.5, 0.5], [0.5, 0.8]];
    assert.deepEqual(centers(bent, {'text-field': 'Caribbean Sea'}), []);
    assert.equal(centers(bent, {'text-field': 'Caribbean Sea', 'text-max-angle': 100}).length, 1);
});

test('a line-center icon without text keeps the middle of a line that is shorter than the icon, as in MapLibre GL JS', () => {
    // (`getCenterAnchor` tests the fit only when the label has text.)
    assert.equal(centers([[0.499, 0.5], [0.501, 0.5]], {'icon-image': 'dot'}).length, 1);
});
