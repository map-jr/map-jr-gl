// Text along a line that stands in a column takes the vertical form of its punctuation, as MapLibre GL JS shapes it
// (`determineLineVerticals`): "“" becomes "﹁" (#4021). The anchors take the length of the column, as MapLibre GL JS takes
// its vertical shaping for them (`getAnchors`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setPartLoader} from '../../src/engine/parts.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper, UPRIGHT, type ShapedLine} from '../../src/labels/text.ts';

setPartLoader(async () => import('../../src/labels/vertical.ts'));
const font = '400\u0000Noto Sans', l = {font, spacing: 0, lineHeight: 1.2, size0: 16, keepUpright: true, upright: false};
/** A shaper whose part of vertical text is there. */
async function loaded() {
    const shaper = new EstimateShaper();
    shaper.column?.(shaper.shape('“氣”', font, 1e3, 0), l, 16, () => false, {va: [], vu: []});
    await new Promise(r => setTimeout(r, 10));
    return shaper;
}
// (As `columnSteps` writes them, here with each digit upright.)
const steps = (line: ShapedLine, va: number[], vu: number[]) => { vu.length = 0; vu.push(...line.chars.map((c, i) => UPRIGHT.test(c) || line.up?.includes(i) || /\d/.test(c) ? 1 : 0)); return vu.includes(1); };
const F = {va: [], vu: []};

test('the column of a line label has the vertical form of its punctuation where MapLibre GL JS puts it', async () => {
    const shaper = await loaded();
    const column = (text: string) => { const v = shaper.column(shaper.shape(text, font, 1e3, 0), l, 16, steps, F); return v && {text: v.lines[0].chars.join(''), up: v.lines[0].up}; };
    assert.deepEqual(column('“氣”到“身”“白”'), {text: '﹁氣﹂到﹁身﹂﹁白﹂', up: []});
    assert.deepEqual(column('氣—到–身_什…戰.只。'), {text: '氣︱到︲身︳什︙戰・只︒', up: []});
    // (Next to a letter on its side, punctuation keeps its form.)
    assert.deepEqual(column('—氣—到—a—a—'), {text: '︱氣︱到—a—a—', up: []});
    // (Between upright digits, a second pass gives it the vertical form, and it stands upright.)
    assert.deepEqual(column('國道1-2號'), {text: '國道1︲2號', up: [3]});
    assert.deepEqual(column('東京'), {text: '東京', up: []});
    assert.equal(column('Main Street'), undefined, 'text without an upright glyph has no column');
    // (The width is the length of the column, which the anchors take: three upright glyphs of one em.)
    assert.ok(shaper.shape('“氣”', font, 1e3, 0).width < 72);
    assert.equal(shaper.column(shaper.shape('“氣”', font, 1e3, 0), l, 16, steps, F)!.width, 72);
});

test('a line label in a column draws the vertical form of its punctuation, and the horizontal form along a level line', async () => {
    const id = {z: 16, x: 32768, y: 32768, w: 0, key: '16/32768/32768'};
    const tr = new Transform(); tr.width = 800; tr.height = 600; tr.set([0.0018, -0.0015], 16, 0, 0);
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': '“氣”到“身”', 'text-size': 16}})!;
    const drawn = async (coordinates: number[][]) => {
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), id.z, id.x, id.y);
        const labels = buildTile(data, id.z, [layer], false).labels;
        const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], await loaded(), new CollisionGrid())[0];
        assert.ok(p?.follow && p.shaped, 'the label is placed along its line');
        const d: any = {...p, curve: p.curve.slice()};
        const q = tr.projectTile(p.tile, p.src.x, p.src.y, undefined, [0, 0, 0]);
        moveLabel(tr, p, d, q[0], q[1], q[2], 0, false, [], new LineLists(), 1);
        return d.shaped.lines[0].chars.join('');
    };
    assert.equal(await drawn([[0.0018, -0.0005], [0.0018, -0.0025]]), '﹁氣﹂到﹁身﹂', 'a column');
    assert.equal(await drawn([[0.0008, -0.0015], [0.0028, -0.0015]]), '“氣”到“身”', 'a level line');
});
