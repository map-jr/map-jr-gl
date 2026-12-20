// `text-writing-mode` at a point (#1009). As in MapLibre GL JS 6.17, text with a character that stands upright in a
// column (an ideograph, kana) is also shaped in columns, punctuation takes its vertical form, and the placement tries
// the writing modes in the order of the property. Text without such a character stays horizontal.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {loadColumns, EM, EstimateShaper} from '../../src/labels/text.ts';

// (The code of vertical text is a part that loads on demand, #3122.)
await loadColumns();

test('vertical shaping: columns of one em for each upright glyph, punctuation in its vertical form (#1009)', () => {
    const shaper = new EstimateShaper();
    assert.equal(shaper.vertical('MapLibre', 'f', 10, 0), null, 'Latin text has no vertical form');
    const v = shaper.vertical('（氣）到', 'f', 10, 0)!;
    assert.deepEqual(v.lines[0].chars, ['︵', '氣', '︶', '到'], 'brackets take their vertical form');
    assert.deepEqual([v.width, v.height], [1.2 * EM, 4 * EM], 'one column, one em for each glyph');
    assert.deepEqual(v.columns![0].at, [0, EM, 2 * EM, 3 * EM]);
    const mixed = shaper.vertical('マップ abc', 'f', 10, 0)!;
    assert.deepEqual(mixed.columns![0].up, [true, true, true, false, true, true, true], 'only whitespace and Arabic lie on their side');
    assert.equal(shaper.vertical('a-b', 'f', 10, 0), null);
    assert.deepEqual(shaper.vertical('氣-b', 'f', 10, 0)!.lines[0].chars, ['氣', '-', 'b'], 'a hyphen next to a Latin letter keeps its form');
});

test('vertical shaping: the "|" of a style mark is not punctuation and keeps its place (#1738)', () => {
    // The mark of a section of "format" is \uE002scale|font|color|align\uE003. Its middle "|" had the vertical form "―" in the mark
    // "|||center" (neighbors that are punctuation too), which made the font of the section "―" and asked for the glyph files of
    // a font stack of that name.
    const v = new EstimateShaper().vertical('\uE002|||center\uE003ッ', 'f', 10, 0)!;
    assert.deepEqual(v.lines[0].glyphs.map(g => g.font), [undefined]);
});

test('vertical shaping on the server: the runs of a paragraph that starts with a right-to-left letter go in the order of the map (#3465)', () => {
    // The map orders the runs with `runs(text, rtl)` (vertical.ts): ボックス comes first, then the Arabic, which lies on its side.
    const chars = (t: string) => new EstimateShaper().vertical(t, 'f', 20, 0)!.lines[0].chars.join('');
    assert.equal(chars('نشاط التدويل ボックス'), 'ボックス نشاط التدويل');
    assert.equal(chars('ボックス نشاط'), 'ボックス نشاط', 'a paragraph that starts with an ideograph keeps its order');
});

test('vertical shaping: Hebrew is a glyph for each letter, in the order of the screen, and stands upright in the column (#4141)', () => {
    // As in MapLibre GL JS, only Arabic and whitespace lie on their side. Each letter of Hebrew takes one em in the column, in
    // the order that the bidirectional algorithm draws the run (the reverse of the text), and not one wide glyph for the run.
    const v = new EstimateShaper().vertical('ボ שלום עולם', 'f', 20, 0)!;
    assert.equal(v.lines[0].chars.join(''), 'ボ םלוע םולש');
    assert.deepEqual(v.columns![0].up, [true, false, true, true, true, true, false, true, true, true, true], 'only the spaces lie on their side');
    const rtl = new EstimateShaper().vertical('שלום ボ', 'f', 20, 0)!;
    assert.equal(rtl.lines[0].chars.join(''), 'ボ םולש', 'a paragraph that starts with Hebrew puts the runs in reverse order');
});

test('vertical shaping: an image takes its height down the column, and a wide image or a larger "font-scale" widens it (#3074)', () => {
    // As in MapLibre GL JS 6.20 (`shapeImageSection`), text with an image or a "format" section is shaped in columns too.
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'wide' ? {width: 54, height: 16, pixelRatio: 1} : undefined;
    // At a text size of 16 px an image pixel is 1.5 units: the image is 81 units across and 24 down.
    const v = shaper.vertical('ロン\uE000wide\uE001', 'f', 10, 0, 1.2, 16)!;
    assert.ok(v, 'text with an image has a vertical form');
    assert.deepEqual(v.columns![0].at, [0, EM, 2 * EM]);
    assert.equal(v.height, 2 * EM + 24, 'the image takes its height down the column');
    assert.equal(v.width, 1.2 * EM + 81 - EM, 'the image widens its column by its width beyond one em');
    const scaled = shaper.vertical('ロ\uE0021.8|||\uE003ン', 'f', 10, 0)!;
    assert.equal(scaled.width, 1.2 * EM * 1.8, 'a column with font-scale 1.8 is 1.8 line heights wide');
});

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** Places labels with the names at the center of the map, in one symbol layer, and returns their size on the screen. */
function place(names: string[], layout: Record<string, unknown>) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], 'text-size': 24, ...layout}})!;
    const point = {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]};
    const data = {type: 'FeatureCollection', features: names.map(name => ({type: 'Feature', properties: {name}, geometry: point}))};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as
        {src: {text: string}; x: number; y: number; shaped: {columns?: unknown}; boxes: number[][]}[];
    return placed.map(p => ({text: p.src.text, vertical: !!p.shaped.columns, box: p.boxes[0].map(v => Math.round(v - (v === p.boxes[0][0] || v === p.boxes[0][2] ? 400 : 300)))}));
}

test('text-writing-mode tries its modes in order at a point (#1009)', () => {
    // A box of 4 em by 1.2 em, and the text padding of 2 pixels.
    assert.deepEqual(place(['マップボ'], {'text-writing-mode': ['vertical']}), [{text: 'マップボ', vertical: true, box: [-16, -50, 16, 50]}]);
    assert.deepEqual(place(['マップボ'], {}), [{text: 'マップボ', vertical: false, box: [-50, -16, 50, 16]}]);
    assert.deepEqual(place(['MapLibre'], {'text-writing-mode': ['vertical']}).map(p => p.vertical), [false], 'Latin text stays horizontal');
    // The second label does not fit in the first mode, and takes the second.
    assert.deepEqual(place(['マップボ', 'マップボ'], {'text-writing-mode': ['horizontal', 'vertical'], 'text-allow-overlap': false}).map(p => p.vertical), [false]);
    const two = place(['マップボ', 'ボックス'], {'text-writing-mode': ['vertical', 'horizontal'], 'text-variable-anchor': ['center', 'left'], 'text-radial-offset': 1});
    assert.deepEqual(two.map(p => p.vertical), [true, true], 'with variable anchors, the second label takes a second anchor in columns');
    assert.deepEqual(two[1].box, [24, -50, 57, 50], 'one em and the padding to the right of the point');
});

test('a vertical label at a fixed anchor turns its anchor and its offset with the columns (#1009)', () => {
    // MapLibre GL JS lays the columns out as a line with `text-anchor` "left", and turns it a quarter clockwise: the text
    // starts at the point and goes down, and `text-offset` [1, 0] moves it one em down.
    assert.deepEqual(place(['マップボ'], {'text-writing-mode': ['vertical'], 'text-anchor': 'left', 'text-offset': [1, 0]})[0].box, [-16, 22, 16, 122]);
});
