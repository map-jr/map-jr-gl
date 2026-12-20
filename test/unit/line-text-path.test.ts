// The collision circles of text along a line, and the direction of text kept upright, as in MapLibre GL JS (#3091).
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

/** The labels of a line through `points` (in tiles from the corner of the tile) on a map of 800 by 600 pixels. */
function place(points: number[][], layout: Record<string, unknown> = {}): any[] {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street Northwest', 'text-size': 16, 'symbol-placement': 'line', 'text-max-angle': 180, 'symbol-spacing': 1000, ...layout}})!;
    const geometry = {type: 'LineString', coordinates: points.map(([x, y]) => [lngOf(tx + x), latOf(ty + y)])};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    return placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
}

/** The distance in pixels from (x, y) to the line through `pts` (pixels). */
function off(x: number, y: number, pts: number[][]): number {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y));
    }
    return best;
}

test('the collision circles of text along a line lie on the line at a bend, as in MapLibre GL JS', () => {
    // A line that zigzags 5 pixels up and down every 5 pixels. The chords between the centers of the glyphs cut its corners,
    // and the circles follow the line itself, as those of MapLibre GL JS (`placeCollisionCircles`) do.
    const pts = Array.from({length: 41}, (_, i) => [0.3 + i * 0.01, 0.5 + (i % 2 ? 0.01 : -0.01)]), placed = place(pts, {'text-max-angle': 1000});
    assert.equal(placed.length, 1);
    const px = pts.map(([x, y]) => [400 + (x - 0.5) * 512, 300 + (y - 0.5) * 512]);
    const worst = Math.max(...placed[0].boxes.map((b: number[]) => off((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, px)));
    assert.ok(worst < 0.5, `a circle is ${worst.toFixed(1)} pixels off the line`);
});

test('text kept upright turns over by the places of its first and last glyph, as in MapLibre GL JS', () => {
    // A line that runs down the screen and drifts east under the text, then turns west beyond the end of the text. The
    // last glyph is east of the first, so the text reads down the line (\`requiresOrientationChange\`), although the end
    // of the line is west of its start.
    const placed = place([[0.5, 0.2], [0.503, 0.4], [0.49, 0.46], [0.49, 0.8]], {'text-field': 'Main St'});
    assert.equal(placed.length, 1);
    const c = placed[0].curve;
    assert.ok(c[1] < c[c.length - 2], `the first glyph is at y ${c[1].toFixed(1)} and the last at y ${c[c.length - 2].toFixed(1)}`);
});

test('CJK text kept upright on a line steeper than 45 degrees stands in a column that reads down, as in MapLibre GL JS', () => {
    // As in MapLibre GL JS (`requiresOrientationChange` with its vertical shaping of line labels, #3967), each ideograph
    // stands upright one em (16 pixels) below the one before it, whichever way the line runs. Text without an ideograph,
    // and CJK text on a line less steep than 45 degrees, keep their glyphs along the line.
    const glyphs = (points: number[][], text: string) => {
        const placed = place(points, {'text-field': text});
        assert.equal(placed.length, 1);
        const c = placed[0].curve;
        return Array.from({length: c.length / 3}, (_, i) => ({y: c[i * 3 + 1], angle: c[i * 3 + 2]}));
    };
    for (const points of [[[0.5, 0.2], [0.52, 0.8]], [[0.52, 0.8], [0.5, 0.2]]]) {
        const g = glyphs(points, '高速公路');
        for (const {angle} of g) assert.ok(Math.abs(angle) < 0.1, `a glyph is turned ${(angle * 180 / Math.PI).toFixed(0)} degrees`);
        for (let i = 1; i < g.length; i++) assert.ok(Math.abs(g[i].y - g[i - 1].y - 16) < 0.5, `glyph ${i} is ${(g[i].y - g[i - 1].y).toFixed(1)} pixels below the one before it`);
    }
    for (const {angle} of glyphs([[0.5, 0.2], [0.52, 0.8]], 'Main St')) assert.ok(Math.abs(Math.abs(angle) - Math.PI / 2) < 0.1);
    for (const {angle} of glyphs([[0.2, 0.3], [0.8, 0.6]], '高速公路')) assert.ok(Math.abs(angle - Math.atan2(0.3, 0.6)) < 0.01);
});
