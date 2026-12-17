// The anchors of a line label that can stand in a column take the length of the column, as MapLibre GL JS takes its
// vertical shaping for them (`getAnchors`), also for text without punctuation, whose column needs no part of vertical
// text: in "國道1號" the digit stands upright and takes one em in the column (#4731).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {lineLabels} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const font = '400\u0000Noto Sans';
/** The x of the anchors of a line label with `text` along a level line inside one tile. */
function anchors(text: string, shaper: EstimateShaper) {
    const id = {z: 16, x: 32768, y: 32768};
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': text, 'text-size': 16, 'symbol-spacing': 250}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0.0003, -0.0015], [0.0052, -0.0015]]}} as any), id.z, id.x, id.y);
    return lineLabels(buildTile(data, id.z, [layer], id.z).labels.t ?? [], shaper as any)!.map(l => Math.round(l.x));
}

test('a line label that can stand in a column has its anchors where the length of the column puts them', () => {
    const shaper = new EstimateShaper();
    // (Four glyphs of one em: the anchors of "國道1號" are those of "國道一號", whose glyphs are all upright.)
    assert.ok(shaper.shape('國道1號', font, 1e3, 0, 1.2, 16, 16).width < 96, 'the digit is narrower than one em in horizontal text');
    assert.deepEqual(anchors('國道1號', shaper), anchors('國道一號', shaper));
    // (Text without an upright glyph keeps its horizontal length.)
    assert.notDeepEqual(anchors('AB1C', shaper), anchors('國道一號', shaper));
});
