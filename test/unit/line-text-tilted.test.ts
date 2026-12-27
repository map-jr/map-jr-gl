// Text along a line of a tilted map is drawn where MapLibre GL JS draws it: with its whole length on one side of its anchor
// (#5645, #5676), upright on the ground (#5645), and in two rows (#5587).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, lineLabels, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const at = (x: number, y: number) => [(tx + x) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + y) / n))) * 180 / Math.PI] as [number, number];

/** The label at the center of a line from west to east through the middle of the tile, which is the center of the map. */
function place(text: string, layout: Record<string, unknown> = {}, bearing = 0, pitch = 60, ends = [0, 1], zoom = z) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': text, 'text-size': 24, ...layout}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: ends.map(x => at(x, 0.5))}} as any), z, tx, ty);
    const tr = new Transform();
    tr.width = 420; tr.height = 420;
    tr.set(at(0.5, 0.5), zoom, bearing, pitch);
    return placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
}
const near = (a: number, b: number, what: string, most = 0.05) => assert.ok(Math.abs(a - b) < most, `${what}: ${a}, expected ${b}`);

for (const [issue, rotation] of [['#5676', 'map'], ['#5645', 'viewport-glyph']]) test(`text with ${rotation} alignment that faces the screen is placed with its whole length on one side of its anchor (${issue})`, () => {
    for (const anchor of ['left', 'right', 'center']) for (const bearing of [0, 50, 130]) {
        const p = place('Main Street', {'text-anchor': anchor, 'text-rotation-alignment': rotation, 'text-pitch-alignment': 'viewport'}, bearing);
        assert.ok(p?.curve?.every(Number.isFinite), `text-anchor ${anchor}, bearing ${bearing}`);
    }
});

test('text on the ground with text-anchor left has room for wide letters (#5645)', () => {
    for (const anchor of ['left', 'right']) assert.ok(place('A'.repeat(12), {'text-anchor': anchor, 'text-letter-spacing': 0.2}, 0, 0)?.curve, `text-anchor ${anchor}`);
});

test('text on the screen follows a line that goes on behind the camera (#5676)', () => {
    // (The line has the same place on the screen as a short one, whose ends are in front of the camera.)
    for (const layout of [{}, {'text-offset': [0, 1]}]) for (const bearing of [60, 90, 240]) {
        const l = {'text-pitch-alignment': 'viewport', ...layout}, long = place('Main', l, bearing, 80, [0, 1], z + 2), short = place('Main', l, bearing, 80, [0.4, 0.6], z + 2);
        assert.ok(long?.curve && short?.curve, `bearing ${bearing}: both are placed`);
        long.curve.forEach((v, i) => near(v, short.curve![i], `bearing ${bearing}, number ${i}`));
    }
});

test('a glyph that stays upright on the ground has the size of a glyph that follows its line (#5645)', () => {
    // (The line is level on the screen, so that both glyphs have the same direction.)
    const ground = {'text-pitch-alignment': 'map'}, up = place('AAAA', {...ground, 'text-rotation-alignment': 'viewport-glyph'}), along = place('AAAA', ground);
    assert.equal(up.ground?.length, 12);
    up.ground!.forEach((v, i) => near(v, along.ground![i], `number ${i} of the frames`, 0.01));
    up.curve!.forEach((v, i) => near(v, along.curve![i], `number ${i} of the places`, 0.2));
});

test('each row of a text on the ground has the perspective of its own place (#5587)', () => {
    // (The middle of the rows is 0.6 em before and after the line, where `text-offset` puts a text of one row.)
    for (const rotation of ['map', 'viewport-glyph']) {
        const l = {'text-rotation-alignment': rotation, 'text-pitch-alignment': 'map'}, two = place('AAAA\nAAAA', l);
        for (const [row, y] of [[0, -0.6], [1, 0.6]] as const) {
            const one = place('AAAA', {...l, 'text-offset': [0, y]});
            one.curve!.forEach((v, i) => near(two.curve![row * 12 + i], v, `${rotation}, row ${row}, place ${i}`));
            one.ground!.forEach((v, i) => near(two.ground![row * 12 + i], v, `${rotation}, row ${row}, frame ${i}`, 0.005));
        }
    }
});

test('text in a column reaches along the line as far as its upright digits with text-letter-spacing need (#5676)', () => {
    // (Many points, so that the stretch of the line does not end at the ends of the line. At a bearing of 90 the line goes down the screen, and the text is a column.)
    const ends = Array.from({length: 201}, (_, i) => i / 200);
    for (const spacing of [0, 0.5, 1]) for (const anchor of ['center', 'left']) {
        const p = place('国道123456789号', {'text-letter-spacing': spacing, 'text-anchor': anchor, 'text-size': 10, 'text-pitch-alignment': 'viewport'}, 90, 0, ends);
        assert.ok(p?.curve, `text-letter-spacing ${spacing}, text-anchor ${anchor}`);
    }
});

test('the work for text that faces the screen does not grow with the line times its anchors', () => {
    // (A line of 20,000 points from west to east and back up, 8 times across the tile.)
    const POINTS = 20000, ring = Array.from({length: POINTS}, (_, i) => { const t = i / POINTS * 8, r = Math.floor(t); return at(0.05 + 0.9 * (r % 2 ? 1 - t + r : t - r), 0.3 + 0.05 * r); });
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'symbol-spacing': 50, 'text-field': 'Contour', 'text-size': 12, 'text-pitch-alignment': 'viewport'}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: ring}} as any, {tolerance: 0} as any), z, tx, ty);
    const tile = buildTile(data, z, [layer], false), shaper = new EstimateShaper(), labels = lineLabels(tile.labels.r, shaper)!;
    assert.ok(labels.length > 20, `${labels.length} labels`);
    const kept = [...new Set(labels.map(l => l.path!))].reduce((sum, p) => sum + p.length / 2, 0);
    assert.ok(kept < 2 * POINTS, `${kept} points are kept for ${labels.length} labels`);
    const tr = new Transform();
    tr.width = 420; tr.height = 420;
    tr.set(at(0.5, 0.5), z, 20, 45);
    let projected = 0;
    const one = tr.projectTile.bind(tr), many = tr.projectPoints.bind(tr);
    tr.projectTile = (...a: Parameters<typeof one>) => (projected++, one(...a));
    tr.projectPoints = (...a: Parameters<typeof many>) => { projected += a[2]; many(...a); };
    const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: tile.labels})), [layer], shaper, new CollisionGrid());
    assert.ok(placed.length > 5, `${placed.length} labels are placed`);
    assert.ok(projected < 1000 * labels.length, `${projected} points are projected for ${labels.length} labels`);
});
