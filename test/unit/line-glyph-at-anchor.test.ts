// A label along a line whose only glyph has its center at the anchor, as a line of Arabic, which the browser shapes as one
// glyph (#4511): on a tilted map the glyph takes the direction of the piece of the line that ends at the anchor in each
// frame, as MapLibre GL JS does (`placeGlyphAlongLine` with an offset of 0). The anchor is rounded to the grid of the tile,
// so the line bends a little there. Before, a rounding error of 1e-14 px decided between the pieces before and after the
// anchor, and the text turned back and forth by the bend while the map rotated.
import {test} from 'node:test';
import assert from 'node:assert/strict';

(globalThis as any).OffscreenCanvas ??= class { getContext() { return {}; } };
const {EstimateShaper} = await import('../../src/labels/text.ts');
const {compileLayer} = await import('../../src/style/style.ts');
const {EngineTransform: Transform} = await import('../../src/geo/engine-transform.ts');
const {buildTile} = await import('../../src/tiles/tile.ts');
const {prepareGeoJSON, sliceGeoJSON} = await import('../../src/tiles/geojson.ts');
const {CollisionGrid, placeLabels, renderItems} = await import('../../src/labels/placement.ts');
const {EXTENT} = await import('../../src/geo/geo.ts');

test('a one-glyph label at its anchor keeps the direction of the piece before the anchor while the map rotates', () => {
    // A line of two pieces in tile units, the second turned by 20 degrees, with its middle 1.6 units past the bend: the
    // anchor of `line-center` is rounded to a whole unit, which turns the short piece before it by a few degrees.
    const b = [2000, 2000], l2 = 1003.2, c = [b[0] + l2 * Math.cos(Math.PI / 9), b[1] + l2 * Math.sin(Math.PI / 9)], a = [b[0] - (l2 - 3.2), b[1]];
    const lngLat = ([u, v]: number[]) => [u / EXTENT * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * v / EXTENT))) * 180 / Math.PI];
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'M', 'text-size': 13.7, 'text-keep-upright': false} as any})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [a, b, c].map(lngLat)}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    // The points of the line in the tile, and the anchor at its middle, rounded as the map rounds it.
    const line = (labels as any).t[0].line as number[], d = [0];
    for (let i = 2; i < line.length; i += 2) d.push(d[d.length - 1] + Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]));
    const half = d[d.length - 1] / 2, k = d.findIndex(x => x >= half), t = (half - d[k - 1]) / (d[k] - d[k - 1]);
    const anchor = [0, 1].map(j => Math.round(line[k * 2 - 2 + j] + (line[k * 2 + j] - line[k * 2 - 2 + j]) * t));
    const prev = [line[k * 2 - 2], line[k * 2 - 1]], next = [line[k * 2], line[k * 2 + 1]];
    const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}, wrong: string[] = [];
    let placed = 0;
    for (let i = 0; i < 400; i++) {
        const tr = new Transform(), zoom = 1 + i / 400, bearing = i * 0.15;
        tr.width = 512; tr.height = 512;
        tr.set(lngLat(b) as [number, number], zoom, bearing, 60);
        const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
        if (!p?.curve) continue;
        placed++;
        // The directions on the screen of the pieces before and after the anchor, and that of the glyph.
        const [p0, p1, p2] = [prev, anchor, next].map(([u, v]) => tr.projectTile(id, u, v));
        const before = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), after = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), glyph = p.curve[2];
        const off = (x: number) => Math.abs(Math.atan2(Math.sin(glyph - x), Math.cos(glyph - x)));
        if (off(before) > off(after)) wrong.push(`zoom ${zoom.toFixed(4)}, bearing ${bearing.toFixed(2)}°: ${(glyph * 180 / Math.PI).toFixed(2)}° (before ${(before * 180 / Math.PI).toFixed(2)}°, after ${(after * 180 / Math.PI).toFixed(2)}°)`);
    }
    assert.ok(placed >= 350, `the label is placed at ${placed} of 400 views`);
    assert.ok(Math.abs(Math.atan2(anchor[1] - prev[1], anchor[0] - prev[0]) - Math.PI / 9) > 0.05, `the line bends at the anchor ${anchor}`);
    assert.deepEqual(wrong, [], 'the glyph takes the direction of the piece before the anchor in each view');
});
