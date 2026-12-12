// Text along a line is drawn at a pitch of 70 to 75 degrees, as in MapLibre GL JS (#2662). There the tile cover takes
// tiles of a deeper level near the camera (zoom 3 at a map zoom of 2), whose text takes twice the line in the tile, and
// the line only has to reach the centers of the first and the last glyph. Before, each label was cut at the length
// that its text has at the zoom of its tile, or needed the line to reach the outer edges of its glyphs, and none was drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

/** The labels of the line from 60° W to 60° E along the equator, placed in a view of 400 by 300 pixels at zoom 2. */
function place(pitch: number, lat: number, size: number, align: string) {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'l', layout: {'symbol-placement': 'line', 'text-field': 'WWWWW', 'text-size': size, 'text-allow-overlap': true, 'text-pitch-alignment': align}})!;
    const tr = new Transform();
    tr.width = 400; tr.height = 300; tr.maxPitch = 85;
    tr.set([0, lat], 2, 0, pitch);
    const data = prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 0], [60, 0]]}} as any);
    const ids = tr.tileCover(0, 18), tiles = new Map(ids.map(id => [id.key, {labels: buildTile(sliceGeoJSON(data, id.z, id.x, id.y), id.z, [layer], false).labels}]));
    return {ids, placed: placeLabels(tr, renderItems(tr, ids, key => tiles.get(key)), [layer], new EstimateShaper(), new CollisionGrid())};
}

// The cases of the issue, with the rows that the text has in MapLibre GL JS 6.17 (measured with its glyphs in Chromium).
const cases = [
    {pitch: 75, lat: -1.5, size: 20, rows: [141, 154]},
    {pitch: 70, lat: -4, size: 30, rows: [132, 153]},
];
for (const {pitch, lat, size, rows} of cases) for (const align of ['viewport', 'map']) test(`text along a line at pitch ${pitch} (center latitude ${lat}, text-size ${size}, text-pitch-alignment ${align}) is drawn where MapLibre GL JS draws it`, () => {
    const {ids, placed} = place(pitch, lat, size, align);
    assert.ok(ids.some(id => id.z > 2), `the tile cover has a tile deeper than the zoom of the map (${ids.map(id => id.key)})`);
    const bent = placed.filter(p => p.curve);
    assert.ok(bent.length >= 2, `${bent.length} labels follow the line`);
    for (const p of bent) for (let i = 0; i < p.curve!.length; i += 3) {
        const y = p.ay + p.curve![i + 1];
        assert.ok(y > rows[0] - 4 && y < rows[1] + 4, `a glyph of the label at ${Math.round(p.ax)}, ${Math.round(p.ay)} starts at the row ${y.toFixed(1)}, and MapLibre GL JS draws the text in the rows ${rows.join(' to ')}`);
    }
});
