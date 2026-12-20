// A line label in a column with more than one line, or with sections (`format`), measures the punctuation that lies on its
// side in horizontal text ("—") in its vertical form, which stands upright and takes one em, as MapLibre GL JS measures its
// vertical shaping for the anchors (`determineLineVerticals`, `shapeLines`; #4795).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setPartLoader} from '../../src/engine/parts.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {lineLabels} from '../../src/labels/placement.ts';

setPartLoader(async () => import('../../src/labels/vertical.ts'));
const font = '400\u0000Noto Sans';
/** The text of a section (`format`) with `scale`, as the style gives it to the shaper. */
const section = (text: string, scale: number) => `\uE002${scale}|||\uE003${text}\uE002\uE003`;

/** The x of the anchors of a line label with `text` along a level line inside one tile. */
function anchors(text: unknown, shaper: EstimateShaper) {
    const id = {z: 16, x: 32768, y: 32768};
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': text, 'text-size': 16, 'symbol-spacing': 250}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[0.0003, -0.0015], [0.0052, -0.0015]]}} as any), id.z, id.x, id.y);
    return lineLabels(buildTile(data, id.z, [layer], id.z).labels.t ?? [], shaper as any)!.map(l => Math.round(l.x));
}

test('the column length of a line label with lines or sections takes the vertical form of its punctuation', async () => {
    const shaper = new EstimateShaper();
    // (The first call waits for the part of vertical text.)
    shaper.vertical('國道—\n號', font, -1, 0, 1.2, 16, 16);
    await new Promise(r => setTimeout(r, 10));
    const length = (text: string) => shaper.vertical(text, font, -1, 0, 1.2, 16, 16)?.width;
    // (One em is 24 units: the longest column has three upright glyphs.)
    assert.equal(length('國道—\n號'), 72);
    assert.equal(length('國道，\n1號'), 72);
    // (A section's "font-scale" scales the em of each upright glyph of it, the vertical form included.)
    assert.equal(length(section('國道—', 1) + '號'), 96);
    assert.equal(length(section('國道—', 1.5) + '號'), 132);
    // (Next to a letter on its side, punctuation keeps its form and its horizontal advance.)
    assert.ok(length('國道a—\n號')! < 96);
    // The anchors take that length: those of "國道一" and "國道一號", whose glyphs are all upright.
    assert.deepEqual(anchors('國道—\n號', shaper), anchors('國道一', shaper));
    assert.deepEqual(anchors(['format', '國道—', {'font-scale': 1}, '號', {}], shaper), anchors('國道一號', shaper));
});
