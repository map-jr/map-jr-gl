// A formatted label along a line, as `text-field/formatted-line` of MapLibre GL JS's render tests has it (#4143): a
// plain section between two sections with a "font-scale" stays on the line of the label, and the line of a larger
// "font-scale" puts its baseline lower, as MapLibre GL JS does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/more-expressions.ts';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas, EstimateShaper, EM} = await import('../../src/labels/text.ts');
const {compileExpr} = await import('../../src/style/expr.ts');
const {compileLayer} = await import('../../src/style/style.ts');
const {EngineTransform: Transform} = await import('../../src/geo/engine-transform.ts');
const {buildTile} = await import('../../src/tiles/tile.ts');
const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
const {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');

test('a glyph of a plain section keeps its place when several formatted labels use it', () => {
    // The atlas keeps one object for each glyph and gives the same object to every label, as `GlyphAtlas.glyph` does.
    const atlas = new GlyphAtlas('sans-serif') as any, kept = new Map<string, any>();
    atlas.glyph = (p: string) => kept.get(p) ?? kept.set(p, {x: 0, y: 0, w: 10, h: 10, left: 0, top: 0, advance: EM}).get(p);
    const shape = (name: string) => atlas.shape(String(compileExpr(['format', name, {'font-scale': 1.2}, ' - ', {}, 'street', {'font-scale': 0.8}] as any, {} as any)({} as any)), '400\u0000Noto Sans', 100, 0, 1.2, 24).lines[0];
    const first = shape('Ritterstraße'), dash = first.glyphs[first.chars.indexOf('-')].dy;
    for (const name of ['Skalitzer Straße', 'Wiener Straße', 'Manteuffelstraße']) shape(name);
    const last = shape('Naunynstraße');
    assert.equal(last.glyphs[last.chars.indexOf('-')].dy, dash, 'the dash of the fifth label sits where that of the first does');
    assert.equal(kept.get('-').dy, undefined, 'the glyph of the atlas is not changed');
});

/** The places across the line of the glyphs of a label along a level line, in pixels. */
function ys(field: unknown): number[] {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': field, 'text-size': 20} as any})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 256; tr.height = 256;
    tr.set([0, 0], 0, 0, 0);
    const p = (placeLabels as any)(tr, renderItems(tr, [{z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
    assert.ok(p?.curve, 'the label is placed along the line');
    return p.curve.filter((_: number, i: number) => i % 3 === 1);
}

test('the baseline of a line label with a larger font-scale is lower, as in MapLibre GL JS', () => {
    const plain = ys('AAAA'), scaled = ys(['format', 'AAAA', {'font-scale': 1.2}]);
    // MapLibre GL JS (`shapeLines`, `align`) moves a glyph of scale 1 down by 24 * (1.2 - 1) units for the taller line,
    // and the block of 1.2 * 24 * 1.2 units centers from 17 units: 4.8 + 17 - 17.28 = 4.52 units. Of these, the line
    // moves 4.424 units and each glyph (its `dy`) the other 0.096; at 20 px a unit is 20 / 24 px.
    for (const [i, y] of plain.entries()) assert.ok(Math.abs(scaled[i] - (y + 4.424 * 20 / EM)) < 1e-6, `glyph ${i}: ${scaled[i]} is 3.687 px below ${y}`);
});
