// `text-rotation-alignment: viewport-glyph` (#2716): the glyphs of a label along a line follow the line, and each glyph
// stays upright on the screen, as in MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
// A line from west to east, on a map with a bearing of 45 degrees: on the screen it runs at 45 degrees.
const line = {type: 'LineString', coordinates: [[lngOf(tx + 0.1), latOf(ty + 0.5)], [lngOf(tx + 0.9), latOf(ty + 0.5)]]};

function place(layout: Record<string, unknown>, pitch = 0): any {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, 'symbol-placement': 'line', ...layout}})!;
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: line} as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 90;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 45, pitch);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
}
const angles = (curve: number[]) => curve.filter((_, i) => i % 3 === 2);

test('viewport-glyph keeps each glyph of a line label upright while the glyphs follow the line', () => {
    const map = place({}).curve, glyph = place({'text-rotation-alignment': 'viewport-glyph'}).curve;
    assert.ok(angles(map).every(a => Math.abs(Math.abs(a) - Math.PI / 4) < 1e-3), `map: the glyphs turn along the line (${angles(map)})`);
    assert.ok(angles(glyph).every(a => a === 0), `viewport-glyph: each glyph is upright (${angles(glyph)})`);
    // The glyphs still go along the line: the first and the last are apart in x and in y by about the same length.
    const dx = glyph[glyph.length - 3] - glyph[0], dy = glyph[glyph.length - 2] - glyph[1];
    assert.ok(Math.abs(dx) > 40 && Math.abs(Math.abs(dy) - Math.abs(dx)) < 0.2 * Math.abs(dx), `along the line: ${dx}, ${dy}`);
});
test('viewport-glyph text stays on the screen of a tilted map with text-pitch-alignment auto, and its glyphs stay upright when the map turns', () => {
    const p = place({'text-rotation-alignment': 'viewport-glyph'}, 40);
    assert.ok(p.curve && !p.ground, 'the text is not on the ground');
    const d = {...p, curve: p.curve.slice()};
    moveLabel(new Transform(), p, d, p.ax, p.ay, p.depth, 0.3, true);
    assert.ok(angles(d.curve).every(a => a === 0), `upright after a turn: ${angles(d.curve)}`);
    assert.ok(place({'text-rotation-alignment': 'viewport-glyph', 'text-pitch-alignment': 'map'}, 40).ground, 'text-pitch-alignment map: on the ground');
});
test('the tile marks viewport-glyph line text as flat only with text-pitch-alignment map, as in MapLibre GL JS (#2914)', () => {
    const flat = (layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'symbol-placement': 'line', ...layout}})!;
        return buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: line} as any), z, tx, ty), z, [layer], false).labels.r.map((l: any) => l.flat).filter((v: boolean, i: number, a: boolean[]) => a.indexOf(v) === i);
    };
    assert.deepEqual(flat({'text-rotation-alignment': 'viewport-glyph'}), [false], 'auto: on the screen');
    assert.deepEqual(flat({'text-rotation-alignment': 'viewport-glyph', 'text-pitch-alignment': 'map'}), [true], 'map: on the ground');
    assert.deepEqual(flat({}), [true], 'rotation auto (map along a line): on the ground');
    assert.deepEqual(flat({'text-rotation-alignment': 'viewport'}), [false], 'rotation viewport: on the screen');
});
test('viewport-glyph text on the ground of a tilted map lies there with each glyph level on the screen, as in MapLibre GL JS (#2915)', () => {
    const p = place({'text-rotation-alignment': 'viewport-glyph', 'text-pitch-alignment': 'map'}, 40), map = place({'text-pitch-alignment': 'map'}, 40);
    assert.ok(p.ground && p.glyphsUp, 'on the ground, with its glyphs upright');
    assert.ok(angles(map.curve).every(a => Math.abs(a) > 0.3), `map: the glyphs turn along the line (${angles(map.curve)})`);
    assert.ok(angles(p.curve).every(a => Math.abs(a) < 1e-3), `viewport-glyph: each glyph is level (${angles(p.curve)})`);
    // The step across a glyph goes down the screen (leaning a little towards the vanishing point) and is shorter than
    // the step along: the glyph lies on the tilted ground.
    for (let i = 0; i < p.ground.length; i += 3) {
        const [along, bx, by] = p.ground.slice(i, i + 3);
        assert.ok(Math.abs(bx) < 0.2 * by && by > 0 && by < along * 0.9, `across: ${bx}, ${by} (along ${along})`);
    }
    // The glyphs still go along the line, which runs at about 45 degrees on the screen.
    const c = p.curve, dx = c[c.length - 3] - c[0], dy = c[c.length - 2] - c[1];
    assert.ok(Math.abs(dx) > 40 && Math.abs(dy) > 20, `along the line: ${dx}, ${dy}`);
    // A turn of the map between placements keeps each glyph level.
    const d = {...p, curve: p.curve.slice(), ground: p.ground.slice()};
    moveLabel(new Transform(), p, d, p.ax, p.ay, p.depth, 0.3, true);
    assert.ok(angles(d.curve).every(a => Math.abs(a) < 1e-3), `level after a turn: ${angles(d.curve)}`);
    assert.deepEqual(d.ground, p.ground);
});
