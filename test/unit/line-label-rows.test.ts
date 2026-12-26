// Text of several rows along a line: as in MapLibre GL JS, the glyphs of each row follow the line, across it by the place of
// the row in the text, also on the ground of a tilted map (#5535).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const at = (x: number, y: number) => [(tx + x) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI];

/** The place of the start of each glyph from the anchor, its angle in degrees, and the label, for text on a line from west to east (or back). */
function place(text: string, layout = {}, pitch = 0, back = false) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': text, 'text-size': 24, ...layout}})!;
    const line = [at(0.1, 0.5), at(0.9, 0.5)];
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: back ? line.reverse() : line}} as any), z, tx, ty);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set(at(0.5, 0.5) as [number, number], z, 0, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid());
    assert.ok(p?.curve, 'the text follows the line');
    return {p, glyphs: Array.from({length: p.curve!.length / 3}, (_, i) => ({x: p.curve![i * 3], y: p.curve![i * 3 + 1], angle: p.curve![i * 3 + 2] * 180 / Math.PI}))};
}
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.05, `${what}: ${a}, expected ${b}`);

test('each row of text along a line follows the line, one line height apart and justified (#5535)', () => {
    const one = place('AAAA').glyphs, two = place('AAAA\nAA', {'text-line-height': 1.5}).glyphs;
    assert.equal(two.length, 6);
    for (let i = 0; i < 4; i++) { near(two[i].x, one[i].x, `glyph ${i} of row 1, x`); near(two[i].y, one[i].y - 18, `glyph ${i} of row 1, y`); near(two[i].angle, 0, 'its angle'); }
    for (let i = 0; i < 2; i++) { near(two[i + 4].x, one[i + 1].x, `glyph ${i} of row 2, x`); near(two[i + 4].y, one[i].y + 18, `glyph ${i} of row 2, y`); }
    const right = place('AAAA\nAA', {'text-justify': 'right'}).glyphs, short = place('AA\nAAAA', {'text-justify': 'left'}).glyphs;
    near(right[4].x, one[2].x, 'row 2 with text-justify right'); near(short[0].x, one[0].x, 'a short row 1 with text-justify left'); near(short[2].x, one[0].x, 'row 2 below it');
});

test('text of two rows reads the same way on a line that runs back, and lies on the ground of a tilted map (#5535)', () => {
    const there = place('AAAA\nAA').glyphs, back = place('AAAA\nAA', {}, 0, true).glyphs;
    there.forEach((g, i) => { near(back[i].x, g.x, `glyph ${i}, x`); near(back[i].y, g.y, `glyph ${i}, y`); });
    const {p, glyphs} = place('AAAA\nAA', {}, 60);
    assert.equal(p.ground?.length, 18, 'each glyph has its frame on the ground');
    const apart = glyphs[4].y - glyphs[0].y, flat = there[4].y - there[0].y;
    assert.ok(apart > flat * 0.3 && apart < flat * 0.7, `the rows are ${apart} px apart at pitch 60 and ${flat} px flat`);
});
