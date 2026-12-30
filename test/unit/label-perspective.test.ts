// On a tilted map, labels that the frames move between placements grow and shrink with their distance from the
// camera, as at their next placement, and do not change size in a step at each placement (#914).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import * as placement from '../../src/labels/placement.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';

const {CollisionGrid, flatSize, perspective, placeLabels, renderItems} = placement;
const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The label of one feature, placed with the camera at `cy` (in tiles) and the pitch. */
function place(layout: Record<string, unknown>, geometry: any, cy: number, pitch: number, icon = false) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry}), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.maxPitch = 90;
    tr.set([lngOf(tx + 0.5), latOf(cy)], z, 0, pitch);
    const icons = icon ? () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any) : undefined;
    const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons);
    return {tr, p};
}

/** The width on the screen of the first glyph (for ground text, with its length along the line). */
const width = (p: any) => p.size * (p.ground?.[0] ?? 1);

const cases: [string, Record<string, unknown>, unknown][] = [
    ['text along a line', {'symbol-placement': 'line'}, {type: 'LineString', coordinates: [[lngOf(tx + 0.1), latOf(ty + 0.5)], [lngOf(tx + 0.9), latOf(ty + 0.5)]]}],
    ['text at a point', {}, {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}],
];
for (const [name, layout, geometry] of cases) for (const pitch of [60, 85]) test(`moveLabel: ${name} at pitch ${pitch} has the size of a new placement after a pan`, () => {
    const move = (placement as any).moveLabel;
    const a = place(layout, geometry, ty + 0.8, pitch), b = place(layout, geometry, ty + 0.9, pitch);
    assert.ok(a.p && b.p, 'the label is placed');
    const d = {...a.p, curve: a.p.curve?.slice(), ground: a.p.ground?.slice()};
    const q = b.tr.projectTile(id, a.p.src.x, a.p.src.y);
    // (Without moveLabel, a frame moved the copy and kept its size until the next placement.)
    if (move) move(b.tr, a.p, d, q[0], q[1], q[2], 0, false);
    const step = width(b.p) / width(a.p) - 1, left = width(b.p) / width(d) - 1;
    console.log(`${name}, pitch ${pitch}: the pan changes the size by ${(step * 100).toFixed(2)} %, the moved label is ${(left * 100).toFixed(2)} % off`);
    assert.ok(Math.abs(step) > 0.01, `the pan changes the size by ${step}`);
    assert.ok(Math.abs(left) < Math.abs(step) / 5, `the moved label is ${(left * 100).toFixed(2)} % off the new placement; the pan changes its size by ${(step * 100).toFixed(2)} %`);
});

// The camera of the frame can have another perspective at the same distance than that of the placement: a flat map has none, and another
// field of view has another one. The label kept a wrong size until its next placement (#5855).
for (const projection of ['mercator', 'globe']) for (const [name, layout, paint] of [
    ['a label with its icon', {}, {}], ['a label with text-translate and icon-translate', {}, {'text-translate': [30, -40], 'icon-translate': [30, -40]}],
    ['the icon of a label along a line', {'symbol-placement': 'line-center', 'icon-rotation-alignment': 'viewport'}, {}],
] as const) test(`moveLabel: ${name} has the size of its next placement when a tilted map becomes flat or the field of view changes (${projection})`, () => {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, 'text-offset': [0, 2], 'text-rotation-alignment': 'viewport', 'icon-image': 'a', ...layout}, paint} as any)!;
    // (On the globe at a low zoom, where the map is a sphere.)
    const [z, x, y] = projection === 'globe' ? [3, 4, 2] : [14, tx, ty], n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`};
    const at = (u: number, v: number) => [(x + u) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI] as [number, number];
    const geometry = 'symbol-placement' in layout ? {type: 'LineString', coordinates: [at(0.1, 0.5), at(0.9, 0.5)]} : {type: 'Point', coordinates: at(0.5, 0.5)};
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, x, y), z, [layer], false);
    const run = ([pitch, fov]: number[]) => {
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.fov = fov * Math.PI / 180;
        if (projection === 'globe') { tr.globe = globe as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
        tr.set(at(0.5, 0.9), z, 0, pitch);
        const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 40, height: 40, pixelRatio: 1}) as any);
        assert.ok(p?.shaped && p.icon, 'the label is placed with its icon');
        return {tr, p};
    };
    for (const [from, to] of [[[60, 37], [0, 37]], [[0, 37], [60, 37]], [[60, 37], [60, 60]], [[60, 60], [0, 37]]]) {
        const {p} = run(from), {tr, p: next} = run(to), d = {...p, icon: {...p.icon!}, curve: p.curve?.slice(), ground: p.ground?.slice(), second: p.second?.slice()}, q = tr.projectTile(id, p.src.x, p.src.y);
        placement.moveLabel(tr, p, d, q[0], q[1], q[2], 0, false, [], new placement.LineLists());
        const what = `from pitch ${from[0]} and field of view ${from[1]} to ${to}`;
        // (The corners of a box from its center and its size.)
        const corners = (b: {x: number, y: number}, w: number, h: number) => [b.x - w / 2, b.y - h / 2, b.x + w / 2, b.y + h / 2];
        const near = (a: number[], b: number[], part: string) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.35, `${what}: ${part} is at ${a.map(v => v.toFixed(2))}, and its next placement at ${b.map(v => v.toFixed(2))}`));
        near(corners(d.icon, d.icon.w, d.icon.h), corners(next.icon!, next.icon!.w, next.icon!.h), 'the icon');
        near(corners(d, d.shaped!.width * d.size / EM, d.size), corners(next, next.shaped!.width * next.size / EM, next.size), 'the text');
    }
});

// An icon keeps its place at its anchor between placements: its offset from the anchor grows as the icon does, not as
// the text does (#2029; with `icon-offset` the icon has no perspective ratio, and the text keeps it). On the ground the
// frame of the icon is not found again between placements, so the moved icon is near its next placement, not on it.
for (const [align, near] of [['viewport', 0.01], ['map', 0.05]] as const) test(`moveLabel: an icon with icon-offset and icon-pitch-alignment ${align} stays where its next placement puts it`, () => {
    const layout = {'icon-image': 'a', 'icon-offset': [0, -30], 'icon-pitch-alignment': align}, geometry = cases[1][2];
    const a = place(layout, geometry, ty + 0.8, 60, true), b = place(layout, geometry, ty + 0.9, 60, true);
    assert.ok(a.p?.icon && b.p?.icon, 'the icon is placed');
    const d = {...a.p, icon: {...a.p.icon, frame: a.p.icon.frame?.slice()}, frame: a.p.frame?.slice()};
    const q = b.tr.projectTile(id, a.p.src.x, a.p.src.y);
    (placement as any).moveLabel(b.tr, a.p, d, q[0], q[1], q[2], 0, false);
    const moved = d.icon.y - q[1], placed = b.p.icon.y - b.p.ay;
    assert.ok(Math.abs(moved - placed) < Math.abs(placed) * near, `the moved icon is ${moved.toFixed(2)} px from its anchor, the new placement ${placed.toFixed(2)} px`);
});

// MapLibre GL JS draws the icons of a layer with `icon-offset` without the perspective ratio, but its collision box
// keeps the ratio (`CollisionIndex.placeCollisionBox`): the box and its offset from the anchor grow toward the camera
// as for a layer without `icon-offset` (#2058).
for (const align of ['viewport', 'map'] as const) test(`placeLabels: the collision box of an icon with icon-offset and icon-pitch-alignment ${align} keeps the perspective ratio`, () => {
    const boxOf = (layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-pitch-alignment': align, ...layout}})!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: cases[1][2] as any}), z, tx, ty);
        const labels = buildTile(data, z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 90;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.8)], z, 0, 60);
        const boxes: number[][] = [], grid = new CollisionGrid(), insert = grid.insert.bind(grid);
        grid.insert = (...b: [number, number, number, number]) => { boxes.push(b.slice(0, 4)); insert(...b); };
        const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
        (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icons);
        return boxes[0];
    };
    // A layer without `icon-offset` has the ratio. An offset of [0, 0] moves nothing, so its box is the same.
    const plain = boxOf({}), zero = boxOf({'icon-offset': [0, 0]}), moved = boxOf({'icon-offset': [0, -10]});
    assert.ok(plain && zero && moved, 'the icons are placed');
    // (The box has `icon-padding`, 2 px times the ratio, on each side: it is 24 px high times the ratio (#2592).)
    const h = (plain[3] - plain[1]) * 20 / 24;
    assert.ok(Math.abs(h - 20) > 1, `the ratio changes the height of the box (${h} px)`);
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(zero[i] - plain[i]) < 0.01, `the box with icon-offset [0, 0] is ${zero.map(v => v.toFixed(2))}, without it ${plain.map(v => v.toFixed(2))}`);
    // With an offset of half the icon, the box moves by half of its height, as the offset grows with the ratio too.
    assert.ok(Math.abs(moved[3] - moved[1] - (plain[3] - plain[1])) < 0.01, `the box is ${(moved[3] - moved[1]).toFixed(2)} px high, not ${(plain[3] - plain[1]).toFixed(2)}`);
    assert.ok(Math.abs(moved[1] - plain[1] + h / 2) < 0.05, `the box moves by ${(moved[1] - plain[1]).toFixed(2)} px, not ${(-h / 2).toFixed(2)}`);
});

// An icon that `icon-text-fit` stretches around its text takes its size from the text, which already has the ratio: its
// box does not get the ratio a second time when the layer has `icon-offset` (#2058).
test('placeLabels: the collision box of an icon fitted to its text is the same with icon-offset [0, 0] on a tilted map', () => {
    const boxesOf = (layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'text-field': 'Main', 'icon-text-fit': 'both', ...layout}})!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: cases[1][2] as any}), z, tx, ty);
        const labels = buildTile(data, z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 90;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.8)], z, 0, 60);
        const boxes: number[][] = [], grid = new CollisionGrid(), insert = grid.insert.bind(grid);
        grid.insert = (...b: [number, number, number, number]) => { boxes.push(b.slice(0, 4)); insert(...b); };
        const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
        (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icons);
        return boxes;
    };
    const plain = boxesOf({}), zero = boxesOf({'icon-offset': [0, 0]});
    assert.equal(plain.length, 2, 'the text and the icon are placed');
    for (let i = 0; i < 4; i++) assert.ok(Math.abs(zero[1][i] - plain[1][i]) < 0.01, `the box with icon-offset [0, 0] is ${zero[1].map(v => v.toFixed(2))}, without it ${plain[1].map(v => v.toFixed(2))}`);
});

// MapLibre GL JS draws the text of a layer with `icon-offset` without the perspective ratio too (`u_is_offset` is set
// for the text program), while its collision box keeps the ratio (#2057). An icon fitted to that text is drawn around
// the text without the ratio, and its box keeps the ratio too.
for (const align of ['viewport', 'map'] as const) test(`placeLabels: text of a layer with icon-offset and text-pitch-alignment ${align} is drawn without the perspective ratio`, () => {
    const run = (layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'text-field': 'Main', 'text-size': 16, 'text-offset': [0, 2], 'icon-text-fit': 'both', 'text-pitch-alignment': align, ...layout}})!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: cases[1][2] as any}), z, tx, ty);
        const labels = buildTile(data, z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 90;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.8)], z, 0, 60);
        const boxes: number[][] = [], grid = new CollisionGrid(), insert = grid.insert.bind(grid);
        grid.insert = (...b: [number, number, number, number]) => { boxes.push(b.slice(0, 4)); insert(...b); };
        const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
        const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icons);
        return {p, boxes, tr};
    };
    const plain = run({}), off = run({'icon-offset': [0, 0]});
    assert.ok(plain.p?.icon && off.p?.icon, 'the labels are placed');
    const r = plain.p.size / 16;
    assert.ok(Math.abs(r - 1) > 0.05, `the ratio changes the size of the text (${plain.p.size} px)`);
    assert.ok(Math.abs(off.p.size - 16) < 0.01, `the text with icon-offset is ${off.p.size} px, not 16`);
    assert.ok(Math.abs((off.p.y - off.p.ay) * r - (plain.p.y - plain.p.ay)) < 0.01, 'the offset of the text from the anchor has no ratio');
    // (The fitted icon faces the screen also around text on the ground, so it drops the ratio of the screen.)
    const ri = perspective(off.tr, off.p.depth);
    assert.ok(Math.abs(ri - 1) > 0.05, `the ratio of the screen is ${ri}`);
    assert.ok(Math.abs(off.p.icon.w * ri - plain.p.icon.w) < 0.01 && Math.abs(off.p.icon.h * ri - plain.p.icon.h) < 0.01, `the fitted icon is ${off.p.icon.w}x${off.p.icon.h} px, ${plain.p.icon.w}x${plain.p.icon.h} px with the ratio ${ri}`);
    for (let b = 0; b < 2; b++) for (let i = 0; i < 4; i++) assert.ok(Math.abs(off.boxes[b][i] - plain.boxes[b][i]) < 0.01, `box ${b} with icon-offset is ${off.boxes[b].map(v => v.toFixed(2))}, without it ${plain.boxes[b].map(v => v.toFixed(2))}`);
});

// Along a line MapLibre GL JS places each glyph with the perspective ratio (`updateLineLabels`) and draws it without the
// ratio when the layer has `icon-offset` (`u_is_offset`). The places of the glyphs and the collision boxes are those of
// a layer without `icon-offset`, and only the size of each glyph differs (#2188).
for (const align of ['viewport', 'map'] as const) test(`placeLabels: text along a line of a layer with icon-offset and text-pitch-alignment ${align} has glyphs without the perspective ratio`, () => {
    const run = (layout: Record<string, unknown>) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'icon-image': 'a', 'text-field': 'Main Street', 'text-size': 16, 'text-pitch-alignment': align, ...layout}})!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: cases[0][2] as any}), z, tx, ty);
        const labels = buildTile(data, z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 90;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.8)], z, 0, 60);
        const boxes: number[][] = [], grid = new CollisionGrid(), insert = grid.insert.bind(grid);
        grid.insert = (...b: [number, number, number, number]) => { boxes.push(b.slice(0, 4)); insert(...b); };
        const icons = () => ({x: 0, y: 0, width: 4, height: 4, pixelRatio: 1} as any);
        const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icons);
        return {p, boxes, tr};
    };
    // The center of each glyph on the screen, relative to the anchor, as `textBoxes` of `src/engine/engine-query.ts` finds it.
    const centers = (p: any) => {
        const out: number[] = [], g = p.ground, s = p.size / EM, shift = (p.src.offset[1] + BASELINE) * p.size, adv = p.shaped.lines[0].advances;
        for (let i = 0; i < p.curve.length / 3; i++) {
            const a = p.curve[i * 3 + 2], len = adv[i] * s * (g ? g[i * 3] : 1) / 2;
            out.push(p.curve[i * 3] + Math.cos(a) * len - (g ? g[i * 3 + 1] : -Math.sin(a)) * shift, p.curve[i * 3 + 1] + Math.sin(a) * len - (g ? g[i * 3 + 2] : Math.cos(a)) * shift);
        }
        return out;
    };
    const plain = run({}), off = run({'icon-offset': [0, 0]});
    assert.ok(plain.p?.curve && off.p?.curve && off.p.icon, 'the labels follow their line and have their icon');
    assert.equal(!!off.p.ground, align === 'map', 'only the text with map lies on the ground');
    const r = perspective(off.tr, off.p.depth);
    assert.ok(Math.abs(r - 1) > 0.05, `the ratio is ${r}`);
    // A glyph has the size of the text: on the ground too, where the shader of MapLibre GL JS takes the ratio away.
    const want = 16;
    assert.ok(Math.abs(off.p.size - want) < 0.01, `the glyphs with icon-offset are ${off.p.size} px, not ${want} (${plain.p.size} px without it)`);
    const a = centers(plain.p), b = centers(off.p);
    assert.equal(b.length, a.length);
    for (let i = 0; i < a.length; i += 2) assert.ok(Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]) < 0.01, `glyph ${i / 2} is centered at ${b[i].toFixed(2)}, ${b[i + 1].toFixed(2)} with icon-offset, at ${a[i].toFixed(2)}, ${a[i + 1].toFixed(2)} without it`);
    assert.equal(off.boxes.length, plain.boxes.length);
    for (let b = 0; b < plain.boxes.length; b++) for (let i = 0; i < 4; i++) assert.ok(Math.abs(off.boxes[b][i] - plain.boxes[b][i]) < 0.01, `box ${b} with icon-offset is ${off.boxes[b].map(v => v.toFixed(2))}, without it ${plain.boxes[b].map(v => v.toFixed(2))}`);
});

// On the ground of a tilted map MapLibre GL JS spaces the glyphs of text along a line by the text size over the
// perspective ratio (`updateLineLabels`), and its shader draws each glyph at the text size times 0.5 + 0.5 d / c
// (`flatSize`). Before, the glyphs were drawn at the size that spaces them, 11 % smaller at twice the distance (#2018).
// `text-offset` moves the glyphs by the size that spaces them, as `lineOffsetY` does in MapLibre GL JS.
for (const cy of [ty + 0.2, ty + 1.5]) test(`placeLabels: a glyph of text along a line on the ground has the size of MapLibre GL JS (camera at ${(cy - ty).toFixed(1)} tiles)`, () => {
    const run = (offset: number) => {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'Main Street', 'text-size': 16, 'text-offset': [0, offset]}})!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: cases[0][2] as any}), z, tx, ty);
        const labels = buildTile(data, z, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 600; tr.maxPitch = 90;
        tr.set([lngOf(tx + 0.5), latOf(cy)], z, 0, 60);
        const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
        return {p, tr};
    };
    // The center of each glyph on the screen, relative to the anchor.
    const centers = (p: any) => {
        const out: number[] = [], g = p.ground, s = p.size / EM, drop = BASELINE * p.size, adv = p.shaped.lines[0].advances;
        for (let i = 0; i < p.curve.length / 3; i++) {
            const a = p.curve[i * 3 + 2], len = adv[i] * s * g[i * 3] / 2;
            out.push(p.curve[i * 3] + Math.cos(a) * len - g[i * 3 + 1] * drop, p.curve[i * 3 + 1] + Math.sin(a) * len - g[i * 3 + 2] * drop);
        }
        return out;
    };
    const {p, tr} = run(0), moved = run(1).p;
    assert.ok(p?.ground && moved?.ground, 'the text lies on the ground along its line');
    const r = perspective(tr, p.depth), want = 16 * flatSize(tr, p.depth);
    assert.ok(Math.abs(r - 1) > 0.05, `the ratio is ${r}`);
    assert.ok(Math.abs(p.size - want) < 0.01, `the glyphs are ${p.size.toFixed(2)} px on the ground, not ${want.toFixed(2)} (16 / ratio is ${(16 / r).toFixed(2)})`);
    // The glyphs are spaced on the ground by 16 / ratio: the distance between two centers is half of each advance.
    const c = centers(p), adv = p.shaped.lines[0].advances, g = p.ground;
    for (let i = 1; i < adv.length; i++) {
        const along = (g[i * 3 - 3] + g[i * 3]) / 2, d = Math.hypot(c[i * 2] - c[i * 2 - 2], c[i * 2 + 1] - c[i * 2 - 1]) / along, space = (adv[i - 1] + adv[i]) / 2 * 16 / r / EM;
        assert.ok(Math.abs(d - space) < space * 0.01 + 0.01, `glyphs ${i - 1} and ${i} are ${d.toFixed(2)} px apart on the ground, not ${space.toFixed(2)}`);
    }
    // `text-offset` [0, 1] moves each glyph across the line by 16 / ratio pixels of the ground.
    const m = centers(moved);
    for (let i = 0; i < adv.length; i++) {
        const across = Math.hypot(g[i * 3 + 1], g[i * 3 + 2]), d = Math.hypot(m[i * 2] - c[i * 2], m[i * 2 + 1] - c[i * 2 + 1]) / across;
        assert.ok(Math.abs(d - 16 / r) < 0.05, `text-offset moves glyph ${i} by ${d.toFixed(2)} px of the ground, not ${(16 / r).toFixed(2)}`);
    }
});
