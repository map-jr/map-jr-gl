// The collision circles of text along a line that `text-offset` moves across the line lie at the text, as in MapLibre
// GL JS, which applies its line offset to the path of the circles (#3977). Before, the circles of text on the ground
// (`text-pitch-alignment: map`) stayed on the line, and two labels on parallel lines collided where their text did not.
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
// A level line across the tile at the height `v` (a part of the tile; a tile is 512 pixels at this zoom).
const lineAt = (v: number, k: number) => ({type: 'Feature', properties: {k}, geometry: {type: 'LineString', coordinates: [[lngOf(tx + 0.1), latOf(ty + v)], [lngOf(tx + 0.9), latOf(ty + v)]]}});

function place(lines: number[], offsets: number[], pitchAlignment: string, pitch: number, size: unknown = 16) {
    const layers = offsets.map((o, i) => compileLayer({id: `r${i}`, type: 'symbol', source: 'g', filter: ['==', ['get', 'k'], i], layout: {
        'symbol-placement': 'line-center', 'text-field': 'Main Street', 'text-size': size, 'text-offset': [0, o], 'text-pitch-alignment': pitchAlignment,
    }} as any)!);
    const fc = {type: 'FeatureCollection', features: lines.map(lineAt)};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(fc as any), z, tx, ty), z, layers, false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, pitch);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid());
}

// (Text on the ground (`map`) follows the line on the ground only on a tilted map.)
for (const [align, pitch] of [['viewport', 0], ['map', 0], ['map', 40]] as const) {
    test(`the circles of a line label with text-offset lie at its text (text-pitch-alignment: ${align}, pitch ${pitch}, #3977)`, () => {
        const y = (o: number) => {
            const placed = place([0.5], [o], align, pitch);
            assert.equal(placed.length, 1);
            const b: number[][] = placed[0].boxes;
            assert.ok(b.length > 1, `${b.length} circles`);
            return b.reduce((t, c) => t + (c[1] + c[3]) / 2, 0) / b.length;
        };
        // Without a tilt, text-offset [0, 3] moves the text 48 px down; on the tilted map the ground near the center is
        // shortened, but not by half.
        const d = y(3) - y(0);
        if (pitch) assert.ok(d > 24 && d < 48, `the circles move ${d.toFixed(2)} px down`);
        else assert.ok(Math.abs(d - 48) < 0.5, `the circles move ${d.toFixed(2)} px down, not 48`);
    });
    test(`two line labels whose text-offset moves their text apart do not collide (text-pitch-alignment: ${align}, pitch ${pitch}, #3977)`, () => {
        // Two lines 8 px apart: the text of the first moves 48 px up and that of the second 48 px down.
        assert.equal(place([0.5, 0.5 + 8 / 512], [-3, 3], align, pitch).length, 2);
        // Text moved onto the same place collides.
        assert.equal(place([0.5, 0.5 + 8 / 512], [0.25, -0.25], align, pitch).length, 1);
    });
}

test('the circles of a line label have the text size at the zoom of the tile plus 1, as in MapLibre GL JS (#5464)', () => {
    const circle = (size: unknown) => { const [x0, , x1, , r] = place([0.5], [0], 'viewport', 0, size)[0].boxes[0]; return [x1 - x0, r].map(v => Math.round(v * 10) / 10); };
    assert.deepEqual(circle(['interpolate', ['linear'], ['zoom'], 14, 10, 15, 20]), circle(20));
    assert.notDeepEqual(circle(10), circle(20));
});
