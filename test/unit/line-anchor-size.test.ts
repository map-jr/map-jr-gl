// The anchors along a line are laid out with `text-size` at zoom 18, as MapLibre GL JS does (`textMaxSize`), and not with
// the size of the zoom of the tile (#2544). With a `text-size` that grows with the zoom, the other size moved every
// anchor of a road name, and the placement then kept other labels than MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper, EM} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
// (The text size of the demo style: 10 pixels at zoom 13 and 14 at zoom 18, so 11.6 at zoom 15 and 14 at zoom 18.)
const textSize = ['interpolate', ['linear'], ['zoom'], 13, 10, 18, 14];

/** The labels at the anchors of a straight line across the tile from `x0` to `x1` (in tiles), with the text `text`. */
function anchors(x0: number, x1: number, text: string) {
    const geometry = {type: 'LineString', coordinates: [[lngOf(tx + x0), latOf(ty + 0.5)], [lngOf(tx + x1), latOf(ty + 0.5)]]};
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': text, 'text-size': textSize, 'text-font': ['Noto Sans Regular']}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, tx, ty);
    const shaper = new EstimateShaper();
    const labels = lineLabels(buildTile(data, z, [layer], z).labels.r, shaper as any, undefined, 22) as any[];
    return {labels, width: shaper.shape(text, 'Noto Sans Regular', 1e3, 0, 1.2, 10)!.width};
}

test('the first anchor of a line that starts in the tile is as far along as in MapLibre GL JS, with text-size at zoom 18', () => {
    const {labels, width} = anchors(0.1, 0.9, 'Broadway');
    assert.ok(labels.length > 0, 'no anchor');
    // `getAnchors` of MapLibre GL JS: (half the label and two glyphs) times the box scale of `textMaxSize`, in units of a
    // tile of 4096 units (8 a pixel), modulo `symbol-spacing` (250 pixels).
    const want = (width / 2 + EM * 2) * 8 * 14 / EM % (250 * 8);
    const got = labels[0].x - 0.1 * 4096;
    assert.ok(Math.abs(got - want) <= 1, `the first anchor is ${got.toFixed(1)} units along the line; MapLibre GL JS puts it at ${want.toFixed(1)}`);
});

test('a line too short for the text at its size at zoom 18 has no anchor, as in MapLibre GL JS', () => {
    const {width} = anchors(0.1, 0.9, 'Broadway');
    // A line of 0.95 times the label at 14 pixels is long enough for the label at 11.6 pixels and too short at 14.
    const at = (size: number) => width * 8 * size / EM / 4096;
    const len = at(14) * 0.95;
    assert.ok(len > at(11.6), 'the test line must be long enough for the text at 11.6 pixels');
    assert.equal(anchors(0.3, 0.3 + len, 'Broadway').labels.length, 0);
});
