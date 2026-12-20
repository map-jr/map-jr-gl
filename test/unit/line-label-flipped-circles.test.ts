// The collision circles of text along a line lie where MapLibre GL JS puts them: between the centers of the first and
// the last glyph as laid out before the text is turned to read left to right (`placeCollisionCircles` places them with
// `flip` false; #4142). On a line that runs from right to left the text is turned, and its circles are those of the
// text laid out in the direction of the line: mirrored about the anchor, they are not where the turned glyphs are when
// the first and the last glyph have other advances. Before, the circles followed the turned glyphs, up to 2.3 px off
// along the line in the render test `debug/collision-lines`.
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

/** The x of the first and the last circle of the text `text` on a level line across the middle of the tile, which runs left to right or right to left. */
function circles(text: string, anchor: string, leftward: boolean) {
    const layers = [compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {
        'symbol-placement': 'line-center', 'text-field': text, 'text-size': 16, 'text-anchor': anchor,
    }} as any)!];
    const ends = [[lngOf(tx + 0.1), latOf(ty + 0.5)], [lngOf(tx + 0.9), latOf(ty + 0.5)]];
    const fc = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: leftward ? ends.reverse() : ends}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(fc as any), z, tx, ty), z, layers, false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid());
    assert.equal(placed.length, 1);
    const b: number[][] = placed[0].boxes, x = b.map(c => (c[0] + c[2]) / 2);
    assert.ok(b.length > 1, `${b.length} circles`);
    return {first: Math.min(...x), last: Math.max(...x), ax: placed[0].ax as number};
}

// (The text starts with "W" and ends with "i", whose advances differ by about 10 px at this size.)
for (const anchor of ['center', 'left', 'right']) {
    test(`text on a line that runs right to left has the circles of its text laid out along the line (text-anchor: ${anchor}, #4142)`, () => {
        const right = circles('Wide Way Wi', anchor, false), left = circles('Wide Way Wi', anchor, true);
        // The circles of the leftward line are those of the rightward line mirrored about the anchor.
        assert.ok(Math.abs(left.first - (2 * right.ax - right.last)) < 0.01, `the first circle is at ${left.first.toFixed(2)}, not ${(2 * right.ax - right.last).toFixed(2)}`);
        assert.ok(Math.abs(left.last - (2 * right.ax - right.first)) < 0.01, `the last circle is at ${left.last.toFixed(2)}, not ${(2 * right.ax - right.first).toFixed(2)}`);
    });
}
