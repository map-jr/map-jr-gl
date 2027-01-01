// A query finds text on a line that `text-keep-upright` turned over, and the icon that is fitted to it, where they are drawn (#5787). The
// circles that keep other labels away stay on the other side of the anchor, as in MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';
import {labelBoxes} from '../../src/engine/engine-query.ts';

const z = 3, x = 4, y = 2, n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`};
const at = (u: number, v: number): [number, number] => [(x + u) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI];
const icon = (() => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1})) as any;

/** The label on a line that runs to the left (or to the right), placed with the camera at `[pitch, bearing]`. */
function place(layout: any, projection: string, [pitch, bearing]: number[], left = true) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'Main Street', 'text-size': 16, ...layout}} as any)!;
    const coordinates = [at(0.02, 0.5), at(0.5, 0.5), at(0.98, 0.5)];
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: left ? coordinates.reverse() : coordinates}} as any), z, x, y), z, [layer], false);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
    tr.set(at(0.5, 0.5), z + 0.5, bearing, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), icon);
    return {tr, p, layer};
}
/** What a question at the camera `tr` tests for the label of `a`. With `still`, no placement is due. */
const asked = (a: ReturnType<typeof place>, tr: Transform, still: boolean, q = [-1e4, -1e4, 1e4, 1e4]) =>
    labelBoxes.call({tr, labels: new Map([[a.p.key, {placed: a.p, target: 1}]]), layers: [a.layer], tiles: new Map(), icon, placeDirty: !still, lastCamera: tr.cameraKey(1), exaggeration: 1, placeAngle: -a.tr.turn * Math.PI / 180}, a.layer, q);
/** The range of the circles along x from the anchor, and that of the starts of the glyphs. */
const range = (boxes: number[][], ax: number) => [Math.min(...boxes.map(b => b[0])) - ax, Math.max(...boxes.map(b => b[2])) - ax];
const starts = (curve: number[]) => { const xs = curve.filter((_, i) => i % 3 === 0); return [Math.min(...xs), Math.max(...xs)]; };

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`a query tests the circles of text that turned over where it is drawn: ${projection} (#5787)`, () => {
    for (const pitch of [0, 60]) for (const anchor of ['left', 'right']) for (const offset of [[0, 0], [2, 0], [-4, 1]]) for (const ground of ['map', 'viewport']) {
        const a = place({'text-anchor': anchor, 'text-offset': offset, 'text-pitch-alignment': ground}, projection, [pitch, 0]), what = `pitch ${pitch}, ${anchor}, ${offset}, ${ground}`;
        assert.ok(a.p.over, what);
        const [g0, g1] = starts(a.p.curve!), before = structuredClone(a.p.boxes);
        for (const still of [true, true, false]) {
            const [q0, q1] = range(asked(a, a.tr, still).map(t => t.box), a.p.ax);
            assert.ok(Math.abs(q0 - g0) < 16 && q1 > g1 && q1 - g1 < 32, `${what}: the text starts at ${g0} to ${g1}, and the query tests ${q0} to ${q1}`);
        }
        const [c0, c1] = range(a.p.boxes as unknown as number[][], a.p.ax), d = anchor === 'left' ? 1 : -1;
        assert.ok(((g0 + g1) / 2 - (c0 + c1) / 2) * d > 30, `${what}: the circles of the collision stay on the other side`);
        assert.deepEqual(a.p.boxes, before);
    }
});

test('a query finds text that turns over while the map rotates, also at the far end of its offset (#5787)', () => {
    for (const offset of [[0, 0], [-5, 0], [5, 0]]) for (const left of [true, false]) {
        const layout = {'text-anchor': 'left', 'text-offset': offset}, a = place(layout, 'mercator', [0, 0], left), b = place(layout, 'mercator', [0, 170], left), xs = b.p.curve!.slice(-3);
        const px = b.p.ax + xs[0], py = b.p.ay + xs[1], q = [px - 8, py - 8, px + 8, py + 8];
        const near = (t: {box: number[]}) => t.box[0] <= q[2] && t.box[2] >= q[0] && t.box[1] <= q[3] && t.box[3] >= q[1];
        assert.ok(asked(a, b.tr, false, q).some(near), `offset ${offset}, left ${left}`);
    }
});

test('a query tests the drawn shape of a fitted icon that turned over with its text, and nothing far from it (#5787)', () => {
    const layout = {'text-field': 'Main Street North Side', 'text-anchor': 'left', 'text-offset': [5.5, 0], 'icon-image': 'a', 'icon-text-fit': 'both'}, a = place(layout, 'mercator', [0, 0]), i = a.p.icon!;
    const quad = asked(a, a.tr, true).find(t => t.icon)!.quad!;
    assert.ok(Math.abs(quad.reduce((s, c) => s + c[0] / 4, 0) - i.x) < 0.01 && Math.abs(Math.max(...quad.map(c => c[0])) - Math.min(...quad.map(c => c[0])) - i.w) < 0.01);
    const b = a.p.iconBox!;
    assert.deepEqual(asked(a, a.tr, true, [b[2] - 1, b[1], b[2], b[3]]).find(t => t.icon)!.quad, [], 'its collision box is not asked');
});

test('a query keeps the boxes of the placement for text that does not turn over (#5787)', () => {
    for (const [extra, left] of [[{}, false], [{'text-keep-upright': false}, true]] as const) {
        const a = place({'text-anchor': 'left', 'text-offset': [2, 0], 'icon-image': 'a', 'icon-text-fit': 'both', ...extra}, 'mercator', [0, 0], left), t = asked(a, a.tr, true);
        assert.equal(a.p.over, undefined);
        assert.deepEqual(t.map(s => s.box), [...a.p.boxes!, a.p.iconBox]);
        assert.ok(t.every(s => !s.quad || s.icon));
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`a query tests the circles of text above or below its line where it is drawn: ${projection} (#6052)`, () => {
    for (const pitch of [0, 60]) for (const bearing of [0, 40, 180]) for (const anchor of ['top', 'bottom', 'bottom-left']) for (const extra of [{'text-pitch-alignment': 'map'}, {'text-pitch-alignment': 'viewport'}, {'text-rotation-alignment': 'viewport-glyph'}, {'text-rotation-alignment': 'viewport-glyph', 'text-pitch-alignment': 'map'}, {'text-field': 'Main Street\nNorth'}, {'text-field': '東京都中央区'}]) {
        // (The glyphs of the same text with its middle on the line say how far `text-anchor` moves the drawn text at each glyph.)
        const layout = {'text-offset': [1, 0], 'text-size': 24, ...extra}, a = place({...layout, 'text-anchor': anchor}, projection, [pitch, bearing]), b = place({...layout, 'text-anchor': anchor === 'bottom-left' ? 'left' : 'center'}, projection, [pitch, bearing]);
        const what = `pitch ${pitch}, bearing ${bearing}, ${anchor}, ${JSON.stringify(extra)}`, before = structuredClone(a.p.boxes), far = (x: number, y: number, boxes: number[][]) => Math.min(...boxes.map(c => Math.hypot(x - (c[0] + c[2]) / 2, y - (c[1] + c[3]) / 2)));
        assert.ok(a.p.over, what);
        for (const still of [true, true, false]) {
            const seen = asked(a, a.tr, still).map(t => t.box), on = asked(b, b.tr, still).map(t => t.box), r = seen[0][4];
            const d = [0, 1].map(k => a.p.curve!.reduce((n, v, i) => n + (i % 3 === k ? v - b.p.curve![i] : 0), 0) / (a.p.curve!.length / 3));
            assert.ok(Math.hypot(...d) > (pitch ? 2 : 10), `${what}: the text moves by ${d}`);
            // (The middle of the circles of a text lies at the same shift from that of the text on the line.)
            const mid = (boxes: number[][], k: number) => (Math.min(...boxes.map(c => c[k])) + Math.max(...boxes.map(c => c[k + 2]))) / 2;
            const ex = mid(seen, 0) - mid(on, 0) - d[0], ey = mid(seen, 1) - mid(on, 1) - d[1], off = Math.hypot(ex, ey);
            assert.ok(off < 3, `${what}: the circles are ${off} px off the text`);
            assert.ok(far(mid(seen, 0), mid(seen, 1), seen) < r * 2.6);
        }
        assert.deepEqual(a.p.boxes, before, 'the boxes of the placement stay');
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`text-anchor moves text in a column across its line, as in MapLibre GL JS, and the circles of a query with it: ${projection} (#6073)`, () => {
    for (const pitch of [0, 60]) for (const bearing of [80, 280]) for (const [anchor, side] of [['top', -1], ['bottom', 1]] as const) for (const extra of [{}, {'text-pitch-alignment': 'viewport'}, {'text-rotate': 40}, {'text-field': '東京\n'}, {'text-field': 'A東b京'}]) {
        const layout = {'text-field': '東京都中央区', 'text-size': 24, ...extra}, a = place({...layout, 'text-anchor': anchor}, projection, [pitch, bearing]), b = place(layout, projection, [pitch, bearing]), what = `pitch ${pitch}, bearing ${bearing}, ${anchor}, ${JSON.stringify(extra)}`;
        // (How far each glyph moves along the line, which reads down, and across it, to the right of the screen. The characters of Chinese stand
        // upright, a quarter turn back from the line, and the Latin letters go along it.)
        const c = a.p.curve!, o = b.p.curve!, n = o.length, across: number[] = [];
        let gx = 0, gy = 0;
        for (let i = 0; i < n; i += 3) {
            const dx = c[i] - o[i], dy = c[i + 1] - o[i + 1], turned = o[i + 2] + (Math.abs(Math.sin(o[i + 2])) < 0.7 ? Math.PI / 2 : 0);
            gx = Math.cos(turned); gy = Math.sin(turned);
            assert.ok(gy > 0.7, `${what}: the text stands in a column`);
            across.push(dx * gy - dy * gx);
            // (On the ground of a tilted map a right angle is another angle on the screen.)
            assert.ok(Math.abs(dx * gx + dy * gy) < (pitch ? 5 : 0.5), `${what}: a glyph moves by ${dx}, ${dy}, and the column goes by ${gx}, ${gy}`);
            // (Half of the height of a line, which is 1.2 times the size of 24 px.)
            assert.ok(pitch ? across[i / 3] * side > 9 : Math.abs(across[i / 3] * side - 14.4) < 0.5, `${what}: ${across[i / 3]} px across`);
        }
        const mid = (p: typeof a, k: number) => { const boxes = asked(p, p.tr, true).map(t => t.box); return (Math.min(...boxes.map(q => q[k])) + Math.max(...boxes.map(q => q[k + 2]))) / 2; };
        const move = (mid(a, 0) - mid(b, 0)) * gy - (mid(a, 1) - mid(b, 1)) * gx, want = across.reduce((v, d) => v + d, 0) / across.length;
        assert.ok(Math.abs(move - want) < 2, `${what}: the circles move by ${move} px and the text by ${want} px`);
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`text-rotate turns an upright character of a column about the point of MapLibre GL JS, and the circles of a query with it: ${projection} (#6096)`, () => {
    for (const pitch of [0, 60]) for (const bearing of [80, 280]) for (const degrees of [40, 90, -60, 180]) for (const extra of [{}, {'text-pitch-alignment': 'viewport'}, {'text-anchor': 'top'}]) {
        const layout = {'text-field': '東京都中央区', 'text-size': 24, ...extra}, a = place({...layout, 'text-rotate': degrees}, projection, [pitch, bearing]), b = place(layout, projection, [pitch, bearing]), what = `pitch ${pitch}, bearing ${bearing}, ${degrees}, ${JSON.stringify(extra)}`;
        // (The point (x, y) of glyph `i`, in units of the em from the start of its baseline, where the map draws it: `textQuads` in gl.ts turns the
        // glyph about the point (12, -17 - BASELINE em) of it.)
        const at = (p: typeof a.p, i: number, x: number, y: number, turn: number) => {
            const s = p.size / EM, g = p.ground, t = p.curve![i * 3 + 2], k = g?.[i * 3] ?? 1, c = Math.cos(turn), n = Math.sin(turn), dx = x - 12, dy = y + 17 + BASELINE * EM;
            const u = (12 + c * dx - n * dy) * s, v = (n * dx + c * dy - 17 - BASELINE * EM) * s;
            return [p.ax + p.curve![i * 3] + Math.cos(t) * k * u + (g?.[i * 3 + 1] ?? -Math.sin(t)) * v, p.ay + p.curve![i * 3 + 1] + Math.sin(t) * k * u + (g?.[i * 3 + 2] ?? Math.cos(t)) * v];
        };
        const turn = degrees * Math.PI / 180, middle = [0, 0];
        for (let i = 0; i < 6; i++) {
            // (The point that stays is 17 units to the right of the middle of the character, 2 units below it.)
            const [x, y] = at(a.p, i, 29, 2 - BASELINE * EM, turn), [wx, wy] = at(b.p, i, 29, 2 - BASELINE * EM, 0), m = at(a.p, i, 12, -BASELINE * EM, turn);
            assert.ok(Math.hypot(x - wx, y - wy) < (projection === 'globe' ? 2.5 : 0.1), `${what}, character ${i}: ${x - wx}, ${y - wy} px from the point`);
            middle[0] += m[0] / 6; middle[1] += m[1] / 6;
        }
        const boxes = asked(a, a.tr, true).map(t => t.box), off = [0, 1].map(k => (Math.min(...boxes.map(q => q[k])) + Math.max(...boxes.map(q => q[k + 2]))) / 2 - middle[k]);
        assert.ok(Math.hypot(...off) < 5, `${what}: the circles are ${off} px from the text`);
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`a section of another font-scale keeps the characters of a column at the places of MapLibre GL JS, and the circles of a query with them: ${projection} (#6097)`, () => {
    for (const pitch of [0, 60]) for (const bearing of [80, 280]) for (const scales of [[1, 1.4, 1], [1, 0.6, 1], [0.7, 0.7, 0.7]]) for (const align of ['bottom', 'center']) for (const ground of ['map', 'viewport']) {
        const a = place({'text-field': ['format', ...scales.flatMap((s, i) => ['東京都'[i], {'font-scale': s, 'vertical-align': align}])], 'text-size': 24, 'text-pitch-alignment': ground}, projection, [pitch, bearing]), {p, tr} = a as any;
        const what = `pitch ${pitch}, bearing ${bearing}, ${scales}, ${align}, ${ground}`, largest = Math.max(...scales), on: number[][] = [], middle = [0, 0], c = p.curve, g = p.ground, s = p.size / EM;
        scales.forEach((k, i) => {
            // (`shapeLines`, `align` and `getGlyphQuads` of MapLibre GL JS: the middle of the character is `across` units to the left of the line, for
            // a column that reads down, and its baseline is 17 + BASELINE em times its scale less 7 units below the start of its step.)
            const across = 24 * (largest - k) + (largest === 1 ? 14.4 : 17) - 28.8 * largest / 2, t = c[i * 3 + 2], n = g?.[i * 3] ?? 1, dy = p.shaped.lines[0].glyphs[i].dy;
            const at = (x: number, y: number) => [c[i * 3] + (Math.cos(t) * n * x + (g?.[i * 3 + 1] ?? -Math.sin(t)) * (y + dy)) * s, c[i * 3 + 1] + (Math.sin(t) * n * x + (g?.[i * 3 + 2] ?? Math.cos(t)) * (y + dy)) * s];
            on.push(at(12 * k + across, 12 * k + 7 - (17 + BASELINE * EM) * k));
            at(12 * k, -BASELINE * EM * k).forEach((v, j) => middle[j] += v / 3);
        });
        // (The point of each character on the line: all are on one straight line through the anchor, and the steps are those of the scales.)
        const dx = on[2][0] - on[0][0], dy = on[2][1] - on[0][1], length = Math.hypot(dx, dy), slack = projection === 'globe' ? 1.5 : 0.2;
        for (const [x, y] of on) assert.ok(Math.abs(x * dy - y * dx) / length < slack, `${what}: ${on}`);
        if (!pitch && projection !== 'equal-earth') assert.ok(Math.abs(length - 12 * (scales[0] + 2 * scales[1] + scales[2])) < 0.5, `${what}: ${length} px long`);
        const boxes = asked(a, tr, true).map(t => t.box), off = [0, 1].map(k => (Math.min(...boxes.map(q => q[k])) + Math.max(...boxes.map(q => q[k + 2]))) / 2 - [p.ax, p.ay][k] - middle[k]);
        assert.ok(Math.hypot(...off) < 5, `${what}: the circles are ${off} px from the text`);
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`a query tests circles along the whole longest row of text on a line, without gaps: ${projection} (#6069)`, () => {
    for (const pitch of [0, 60]) for (const anchor of ['center', 'left', 'right']) for (const field of ['Main\nStreet North', 'Main Street\nNo', 'A\nMain Street\nB', '\nA\nStreet North\n']) {
        const a = place({'text-field': field, 'text-anchor': anchor}, projection, [pitch, 0], false), what = `${JSON.stringify(field)}, pitch ${pitch}, ${anchor}`, before = structuredClone(a.p.boxes);
        const [g0, g1] = starts(a.p.curve!);
        for (const still of [true, true, false]) {
            const seen = asked(a, a.tr, still).map(t => t.box), [q0, q1] = range(seen, a.p.ax);
            assert.ok(q0 <= g0 && q1 >= g1 + 4, `${what}: the text starts at ${g0} to ${g1}, and the query tests ${q0} to ${q1}`);
            for (let i = 1; i < seen.length; i++) assert.ok(Math.hypot(seen[i][0] - seen[i - 1][0], seen[i][1] - seen[i - 1][1]) < seen[i][4] * 1.2, `${what}: a gap`);
            // (A question about the far end alone finds it.)
            const end = [a.p.ax + g1, a.p.ay - 4, a.p.ax + g1 + 2, a.p.ay + 4];
            if (!pitch) assert.ok(asked(a, a.tr, still, end).some(t => t.box[0] <= end[0] && t.box[2] >= end[2]), `${what}: the end`);
        }
        assert.deepEqual(a.p.boxes, before, 'the boxes of the placement stay');
    }
});

for (const projection of ['mercator', 'globe', 'equal-earth']) test(`a query tests the circles of text that text-rotate turns where it is drawn: ${projection} (#6052)`, () => {
    for (const bearing of [0, 40, 180]) for (const anchor of ['top', 'bottom', 'center']) for (const rotate of [45, 90, 180]) for (const extra of [{}, {'text-rotation-alignment': 'viewport-glyph'}]) {
        const a = place({'text-size': 24, 'text-anchor': anchor, 'text-rotate': rotate, ...extra}, projection, [0, bearing]), what = `bearing ${bearing}, ${anchor}, ${rotate}, ${JSON.stringify(extra)}`;
        // (The middle of each glyph as `textQuads` in gl.ts draws it: it is turned about the middle of its advance, 17 units above the middle of the line.)
        const s = a.p.size / EM, rc = Math.cos(rotate * Math.PI / 180), rs = Math.sin(rotate * Math.PI / 180), b = -(17 + BASELINE * EM) * s;
        const drawn = a.p.shaped!.lines[0].advances.map((advance, i) => {
            const [x, y, angle] = a.p.curve!.slice(i * 3, i * 3 + 3), u = advance * s / 2 - 17 * s * rs, v = b + 17 * s * rc;
            return [a.p.ax + x + Math.cos(angle) * u - Math.sin(angle) * v, a.p.ay + y + Math.sin(angle) * u + Math.cos(angle) * v];
        });
        const before = structuredClone(a.p.boxes), seen = asked(a, a.tr, true).map(t => t.box);
        for (const k of [0, 1]) {
            const mid = (Math.min(...seen.map(c => c[k])) + Math.max(...seen.map(c => c[k + 2]))) / 2, on = drawn.map(c => c[k]);
            assert.ok(Math.abs(mid - (Math.min(...on) + Math.max(...on)) / 2) < 3, `${what}: the circles are off the text`);
        }
        assert.deepEqual(a.p.boxes, before, 'the boxes of the placement stay');
    }
});
