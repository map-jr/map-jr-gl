// A label of a script that the browser shapes (Arabic, Devanagari, ...) along a curved line bends between its words, as
// MapLibre GL JS bends it between its glyphs (#4517). Before, the browser shaped the whole line as one glyph, which stayed
// straight along the curve.
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {GlyphAtlas} = await import('../../src/labels/text.ts');
const {compileLayer} = await import('../../src/style/style.ts');
const {EngineTransform: Transform} = await import('../../src/geo/engine-transform.ts');
const {buildTile} = await import('../../src/tiles/tile.ts');
const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
const {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');
const {EXTENT} = await import('../../src/geo/geo.ts');

/** A glyph atlas whose canvas measures each character as 12 px wide at 24 px, and records what it draws. */
function atlas() {
    const a = new GlyphAtlas('sans-serif') as any, fills: string[] = [];
    const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', direction: 'ltr', textBaseline: '', fillStyle: '', clearRect() {},
        measureText(t: string) { const w = 12 * t.replace('\u200F', '').length * Number(/(\d+)px/.exec(this.font)?.[1] ?? 24) / 24; return {width: w, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w, actualBoundingBoxAscent: 18, actualBoundingBoxDescent: 4}; },
        fillText: (t: string) => fills.push(t)});
    a.ctx = fake(128); a.newContext = fake;
    return {a, fills};
}

test('a line of Arabic is one glyph for each word and space, in the order of the screen', () => {
    const {a} = atlas(), shaped = a.shape('شارع رمسيس الكبير', '400|x', 1e3, 0);
    assert.deepEqual(shaped.lines[0].chars, ['الكبير', ' ', 'رمسيس', ' ', 'شارع'], 'the words from left to right on the screen');
    assert.equal(shaped.lines[0].width, 12 * 17, 'the width of the line');
});

test('a line of Latin and Arabic keeps each word of Arabic in the order of the screen', () => {
    const {a} = atlas();
    assert.deepEqual(a.shape('Ramsis شارع رمسيس', '400|x', 1e3, 0).lines[0].chars, [...'Ramsis', ' ', 'رمسيس', ' ', 'شارع'], 'from left to right on the screen');
});

test('a label of Arabic along a curved line turns between its words', () => {
    // A half circle in the tile, of 200 px at zoom 0, with the label at its middle.
    const lngLat = ([u, v]: number[]) => [u / EXTENT * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * v / EXTENT))) * 180 / Math.PI];
    const points: number[][] = [];
    for (let i = 0; i <= 64; i++) { const t = Math.PI - Math.PI * i / 64; points.push([2048 + 1600 * Math.cos(t), 2048 - 1600 * Math.sin(t)]); }
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'شارع رمسيس الكبير', 'text-size': 24, 'text-max-angle': 180, 'text-font': ['x']} as any})!;
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: points.map(lngLat)}} as any), 0, 0, 0), 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 512; tr.height = 512;
    tr.set(lngLat([2048, 1000]) as [number, number], 0, 0, 0);
    const {a} = atlas();
    const p = (placeLabels as any)(tr, renderItems(tr, [{z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}], () => ({labels})), [layer], a, new CollisionGrid())[0];
    assert.ok(p?.curve, 'the label is placed along the line');
    const angles: number[] = [];
    for (let i = 2; i < p.curve.length; i += 3) angles.push(p.curve[i]);
    assert.equal(angles.length, 5, 'one glyph for each word and space');
    // The words are about 70 px apart on a circle of 200 px: about 20 degrees each.
    const turn = Math.abs(angles[4] - angles[0]) * 180 / Math.PI;
    assert.ok(turn > 20, `the first and last word turn by ${turn.toFixed(1)} degrees`);
});
