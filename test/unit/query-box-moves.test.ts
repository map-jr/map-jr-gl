// While the map moves between two placements, a query finds a label where it is drawn (#5858): its boxes are those that a placement at
// the camera of the question makes. They moved with the point of the label only, up to 76 px off the text.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper, loadColumns} from '../../src/labels/text.ts';
import {labelBoxes} from '../../src/engine/engine-query.ts';

const z = 3, x = 4, y = 2, n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`}, view = [0, 0, 800, 600];
const at = (u: number, v: number): [number, number] => [(x + u) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI];
const icon = (() => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1})) as any;

/** The label placed with the camera at `[pitch, bearing, zoom]`. `was`: the anchor of a list that it had before. */
function place({paint = {}, filter, ...layout}: any, projection: string, [pitch, bearing, zoom = z]: number[], was?: string) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', ...filter && {filter}, layout: {'text-field': 'Main Street', 'text-size': 16, ...layout}, paint} as any)!;
    const geometry = layout['symbol-placement'] ? {type: 'LineString', coordinates: [at(0.2, 0.5), at(0.5, 0.45), at(0.8, 0.5)]} : {type: 'Point', coordinates: at(0.5, 0.5)};
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, x, y), z, [layer], false);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
    tr.set(at(0.6, 0.7), zoom, bearing, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icon, undefined, () => was);
    return {tr, p, layer};
}
/** The boxes that a question about `q` tests for the label of `a` at the camera `tr`. */
const asked = (a: ReturnType<typeof place>, tr: Transform, q = view, engine: object = {placeDirty: true}) =>
    labelBoxes.call({tr, labels: new Map([[a.p.key, {placed: a.p, target: 1}]]), layers: [a.layer], tiles: new Map(), icon, ...engine}, a.layer, q);
const off = (a: number[], b: number[]) => Math.max(...b.map((v, i) => Math.abs(v - a[i])));

const ground = {'text-pitch-alignment': 'map', 'icon-pitch-alignment': 'map'}, map = {...ground, 'text-rotation-alignment': 'map', 'icon-rotation-alignment': 'map'}, image = {'icon-image': 'a'};
const layouts: [string, any][] = [
    ['text on the ground with an offset', {...ground, 'text-offset': [0, 3]}], ['text on the ground that turns with the map', {...map, 'text-offset': [0, 3]}],
    ['text that faces the screen and turns with the map', {'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport'}],
    ['text with a list of anchors', {...map, 'text-variable-anchor': ['left'], 'text-radial-offset': 2}],
    ['an icon with an offset', {...map, ...image, 'text-field': '', 'icon-offset': [20, -30]}], ['an icon fitted to its text', {...ground, ...image, 'icon-text-fit': 'both', 'text-offset': [0, 3]}],
    ['text with a translate', {paint: {'text-translate': [0, 40]}}], ['an icon with a translate', {...ground, ...image, 'text-field': '', paint: {'icon-translate': [0, 40]}}],
    ['text whose size depends on the zoom', {...ground, 'text-offset': [0, 3], 'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 5, 40]}],
    ['text along a line with an offset', {'symbol-placement': 'line-center', 'text-offset': [0, 2]}],
];
for (const [name, layout] of layouts) test(`a query while the map moves has the boxes of the next placement: ${name} (#5858)`, () => {
    let far = 0;
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const [from, to] of [[[30, 0], [60, 0]], [[60, 0], [0, 0]], [[50, 0], [50, 40]], [[0, 0], [0, 40]], [[50, 0], [50, 0, 3.4]]]) {
        const old = place(layout, projection, from), {tr, p: next} = place(layout, projection, to), boxes = asked(old, tr), what = `${projection}, from ${from} to ${to}`;
        const want = [...next.boxes ?? [], ...next.iconBox ? [next.iconBox] : []];
        assert.equal(boxes.length, want.length, what);
        want.forEach((b, i) => assert.ok(off(boxes[i].box, b) < 0.01, `${what}: the box is ${boxes[i].box}, and that of the new placement ${b}`));
        far = Math.max(far, off([...old.p.boxes ?? [], ...old.p.iconBox ? [old.p.iconBox] : []][0].map((v, i) => v + (i % 2 ? next.ay - old.p.ay : next.ax - old.p.ax)), want[0]));
    }
    assert.ok(far > 5, `a box that moves with the point alone is off: ${far}`);
});

test('a query while the map tilts has its box within 2 px of the drawn text (#5858)', () => {
    for (const projection of ['mercator', 'globe']) {
        const old = place({...ground, 'text-offset': [0, 3]}, projection, [30, 0]), {tr} = place({}, projection, [60, 0]), {p} = old, d = {...p}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        moveLabel(tr, p, d, ax, ay, depth, 0, false);
        const [{box}] = asked(old, tr), gap = Math.hypot((box[0] + box[2]) / 2 - d.x, (box[1] + box[3]) / 2 - d.y);
        assert.ok(gap < 2, `${projection}: the center of the box is ${gap} px from the text`);
    }
});

test('a query while the map moves keeps the anchor that the label shows, and a label that the filter would drop now (#5858)', () => {
    const list = {...map, 'text-variable-anchor': ['left', 'right'], 'text-radial-offset': 2}, old = place(list, 'mercator', [30, 0], 'right'), next = place(list, 'mercator', [60, 0], 'right');
    assert.equal(old.p.anchor, 'right');
    assert.ok(off(asked(old, next.tr)[0].box, next.p.boxes![0]) < 0.01);
    const near = {...ground, 'text-offset': [0, 3]}, a = place({...near, filter: ['<', ['pitch'], 50]}, 'mercator', [30, 0]), b = place(near, 'mercator', [60, 0]);
    assert.ok(off(asked(a, b.tr)[0].box, b.p.boxes![0]) < 0.01);
});

test('a query places only the labels near its rectangle again (#5858)', () => {
    const a = place({...ground, 'text-offset': [0, 3]}, 'mercator', [30, 0]), {tr, p} = place({...ground, 'text-offset': [0, 3]}, 'mercator', [60, 0]);
    const moved = a.p.boxes![0].map((v, i) => v + (i % 2 ? p.ay - a.p.ay : p.ax - a.p.ax)), cx = (p.boxes![0][0] + p.boxes![0][2]) / 2, cy = (p.boxes![0][1] + p.boxes![0][3]) / 2;
    assert.ok(off(asked(a, tr, [cx, cy, cx, cy])[0].box, p.boxes![0]) < 0.01, 'a question at the text');
    assert.ok(off(asked(a, tr, [0, 0, 1, 1])[0].box, moved) < 0.01, 'a question far from it');
});

test('a query at the camera of the last placement does not place the labels again (#5858)', () => {
    const a = place({...ground, 'text-offset': [0, 3]}, 'mercator', [30, 0]), next = place({}, 'mercator', [60, 0]).tr, lastCamera = a.tr.cameraKey(0);
    const run = (tr: Transform, engine: object) => {
        let placements = 0;
        // (Each placement of a query reads the tile of its labels once.)
        const [{box}] = asked(a, tr, view, {exaggeration: 0, lastCamera, placeDirty: false, placeJob: null, tiles: {get: () => void placements++}, ...engine});
        return {placements, box};
    };
    assert.deepEqual(run(a.tr, {}), {placements: 0, box: a.p.boxes![0]});
    assert.equal(run(next, {}).placements, 1, 'another camera');
    assert.equal(run(a.tr, {placeDirty: true}).placements, 1, 'a placement is due');
    assert.equal(run(a.tr, {placeJob: {}}).placements, 1, 'a placement runs in slices');
    assert.equal(run(a.tr, {exaggeration: 1}).placements, 1, 'another exaggeration of the terrain');
});

test('a placement at the camera of the last one gives its boxes again, also for layers with one layout and for text in columns (#5858)', async () => {
    await loadColumns();
    for (const layout of [{'text-offset': [0, 3]}, {'text-writing-mode': ['vertical', 'horizontal'], 'text-offset': [1, 2]}, {'text-writing-mode': ['vertical'], 'text-variable-anchor': ['top', 'left']}]) for (const pitch of [0, 50]) {
        // (The upper layer has the boxes of the lower one, without its own translate: see `inUnits` of placement.ts.)
        const layers = [[0, 0], [0, 60]].map((t, i) => compileLayer({id: 's' + i, type: 'symbol', source: 'g', layout: {'text-field': '東京都', ...layout}, paint: {'text-translate': t}} as any)!);
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at(0.5, 0.5)}} as any), z, x, y), {labels} = buildTile(data, z, layers, false), {tr} = place({}, 'mercator', [pitch, 20]);
        const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid());
        assert.equal(placed.length, 2);
        if (layout['text-writing-mode']) assert.ok(placed[0].shaped!.columns, 'the text is in columns');
        for (const p of placed) {
            const boxes = labelBoxes.call({placeDirty: true, tr, labels: new Map(placed.map(p => [p.key, {placed: p, target: 1}])), layers, tiles: new Map(), icon}, layers.find(l => l.id === p.layer)!, view);
            assert.equal(boxes.length, 1);
            assert.ok(off(boxes[0].box, p.boxes![0]) < 0.01, `${JSON.stringify(layout)}, pitch ${pitch}, ${p.layer}: ${boxes[0].box}, and ${p.boxes![0]} at the placement`);
        }
    }
});
