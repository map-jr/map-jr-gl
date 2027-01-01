// Labels along a line on the globe (#1823): the text lies on the sphere, as in MapLibre GL JS, and has the size of
// `text-size` on the sphere at its anchor (MapLibre's `getPitchedTextCorrection`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};

/**
 * The label of a line (by default along the equator from 45° W to 45° E), on a view of 256 pixels at zoom 0 that looks
 * at 45° N (by default).
 */
function place(onGlobe: boolean, coordinates = [[-45, 0], [45, 0]], center = [0, 45], zoom = 0, size = 256, pitch = 0, all = false, extra = {}): any {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'AAAAAAAAAAA', 'text-size': 16, ...extra}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = size; tr.height = size;
    if (onGlobe) { tr.globe = globe; tr.globeStops = [0, 1]; }
    tr.set(center as [number, number], zoom, 0, pitch);
    const out = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
    return all ? out : out[0];
}

test('a label along a line is drawn on the globe, along the curve of the sphere', () => {
    const flat = place(false), round = place(true);
    assert.ok(flat?.curve, 'Mercator: the text follows the line');
    assert.ok(round?.curve, 'globe: the text follows the line');
    // The equator is a curve on the screen that bends down: the middle glyph is lower than the first and the last.
    const c = round.curve, ys = c.filter((_: number, i: number) => i % 3 === 1), mid = ys[ys.length >> 1];
    assert.ok(mid > ys[0] + 1 && mid > ys[ys.length - 1] + 1, `the text bends with the equator: ${ys.map((y: number) => y.toFixed(1))}`);
    // On the sphere the text has its size at the anchor: at the equator, seen from 45° N, the sphere is larger than
    // Mercator by 1 / cos 45°, and the text is not.
    const span = (p: any) => Math.hypot(p.curve[p.curve.length - 3] - p.curve[0], p.curve[p.curve.length - 2] - p.curve[1]);
    assert.ok(span(round) < span(flat), `globe ${span(round).toFixed(1)} px, Mercator ${span(flat).toFixed(1)} px`);
});

test('a label along a meridian on the globe keeps one size, also when it spans many degrees of latitude', () => {
    // The meridian at 10° E from 40° N to 80° N, seen from above 60° N at zoom 1.6. The text spans about 25 degrees of
    // latitude, where a step in the tile is about twice as long on the sphere at the south end as at the north end.
    const p = place(true, Array.from({length: 41}, (_, i) => [10, 40 + i]), [10, 60], 1.6, 800);
    assert.ok(p?.ground, 'the text lies on the sphere');
    // `ground` has, for each glyph, the length on the screen of one pixel of text along the line, and then the step across it.
    const along = p.ground.filter((_: number, i: number) => i % 3 === 0), ratio = Math.max(...along) / Math.min(...along);
    assert.ok(ratio < 1.15, `the glyphs have one size, as in MapLibre GL JS: ${along.map((v: number) => v.toFixed(2))}`);
});

test('a slanted line on the globe at zoom 1.6 gets its labels, where MapLibre GL JS drops them (#4809)', () => {
    // The line from (-60, 20) to (60, 60), in the tiles 1/0/0 and 1/1/0, seen from (0, 40) on 512 pixels. MapLibre GL JS
    // divides the line of each tile into cells of 32 tile units before it tests `text-max-angle`, and rounds the points
    // to whole units. Where the line crosses a column and a row of cells one unit apart, the rounded segment between them
    // turns by about 25° each way, 49° in all, and the test of 45° drops an anchor whose label covers such a place. In
    // the render harness, MapLibre GL JS 6.21 draws this text in tile 1/0/0 only, and the text "Slanted line label" in
    // neither tile. The map tests the turns of the line of the tile, which is straight, and places a label in each tile.
    const data = prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-60, 20], [60, 60]]}} as any);
    const ids = [0, 1].map(x => ({z: 1, x, y: 0, w: 0, key: `1/${x}/0`}));
    for (const textPitch of ['map', 'viewport']) {
        const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'Slanted line', 'text-size': 16, 'text-pitch-alignment': textPitch}})!;
        const tiles = new Map(ids.map(t => [t.key, {labels: buildTile(sliceGeoJSON(data, 1, t.x, 0), 1, [layer], false).labels}]));
        const tr = new Transform();
        tr.width = 512; tr.height = 512; tr.globe = globe; tr.globeStops = [0, 1];
        tr.set([0, 40], 1.6, 0, 0);
        const out = (placeLabels as any)(tr, renderItems(tr, ids, key => tiles.get(key)), [layer], new EstimateShaper(), new CollisionGrid());
        assert.equal(out.length, 2, `text-pitch-alignment ${textPitch}: one label in each tile`);
    }
});

test('a label along a line on the globe is hidden when its glyphs are behind the horizon, as in MapLibre GL JS (#1996)', () => {
    // A meridian from 65° S to 30° N, with text on the screen, at zoom 2.5. Its label is at 20° S (the anchors are laid out
    // in squares of zoom 2, as MapLibre GL JS lays them out in tiles of zoom 2: #2078). Seen from the equator, the label
    // is drawn. Seen from 22° N, the anchor is in front of the horizon, the line under the glyphs is behind it, and the
    // label is hidden. In the render harness MapLibre GL JS draws this label from 8° N to 21° N and hides it from 22° N, and
    // so does the map, with the text spaced along the line divided as in MapLibre GL JS (#4799). Without the test of the
    // glyphs, the label is drawn from 22° N too.
    const viewport = {'text-pitch-alignment': 'viewport'};
    const front = place(true, [[0, -65], [0, 30]], [0, 0], 2.5, 512, 0, true, viewport);
    assert.equal(front.length, 1, 'seen from the equator, the label is drawn');
    assert.equal(place(true, [[0, -65], [0, 30]], [0, 21], 2.5, 512, 0, true, viewport).length, 1, 'seen from 21° N, the label is drawn');
    assert.deepEqual(place(true, [[0, -65], [0, 30]], [0, 22], 2.5, 512, 0, true, viewport), [], 'seen from 22° N, the label is hidden');
});

test('a label on the globe is drawn when only the far end of the line under it is behind the horizon, as in MapLibre GL JS (#1996)', () => {
    // A parallel at 15° N from 0° to 80° E, seen from (0, 0) at zoom 2, with text on the screen. Its label is at 40° E, in
    // front of the horizon, and the end at 80° E is behind it. MapLibre GL JS divides the line on the globe and tests only
    // the points next to the glyphs, so it draws the label. A label at 100° E is behind the horizon and is hidden.
    const viewport = {'text-pitch-alignment': 'viewport', 'symbol-placement': 'line-center', 'text-field': 'AAAA'};
    assert.equal(place(true, [[0, 15], [80, 15]], [0, 0], 2, 512, 0, true, viewport).length, 1, 'the label at 40° E is drawn');
    assert.deepEqual(place(true, [[60, 15], [140, 15]], [0, 0], 2, 512, 0, true, viewport), [], 'the label at 100° E is hidden');
});

test('a label on the ground of the globe is placed when some of its glyphs are behind the horizon, as in MapLibre GL JS (#2669)', () => {
    // A meridian from 80° S to 20° N, with text on the ground (`text-pitch-alignment: map`, the default of a line label),
    // seen from 39° N at zoom 2. Its label is near the horizon: the anchor is in front of it, and the first glyph is
    // behind it. MapLibre GL JS places the label, clips the glyphs behind the horizon, and takes space with the part of
    // the line in front of the horizon. Text on the screen with a glyph behind the horizon is hidden (#1996).
    const line = [[0, -80], [0, 20]], [p] = place(true, line, [0, 39], 2, 512, 0, true);
    assert.ok(p?.ground, 'the label is placed, on the ground');
    const along = p.ground.filter((_: number, i: number) => i % 3 === 0);
    assert.equal(along[0], 0, `the glyph behind the horizon is not drawn: ${along.map((v: number) => v.toFixed(2))}`);
    assert.ok(along.slice(1).every((v: number) => v > 0), 'the glyphs in front of the horizon are drawn');
    assert.deepEqual(place(true, line, [0, 39], 2, 512, 0, true, {'text-pitch-alignment': 'viewport'}), [], 'text on the screen is hidden');
    // Seen from 48° N, the anchor and nine glyphs are behind the horizon, and the label is placed (#2686). Seen from
    // 51° N, every glyph is behind the horizon, and the label is hidden.
    const [far] = place(true, line, [0, 48], 2, 512, 0, true);
    assert.ok(far?.behind && far.ground.filter((_: number, i: number) => i % 3 === 0).filter((v: number) => v > 0).length === 2, 'seen from 48° N, two glyphs are drawn');
    assert.deepEqual(place(true, line, [0, 51], 2, 512, 0, true), [], 'seen from 51° N, the label is hidden');
});

test('a label on the ground of the globe is placed when its anchor is behind the horizon and some of its glyphs are in front, as in MapLibre GL JS (#2686)', () => {
    // The equator 30° to each side of the label, which is at the middle of the line, seen from (0, 0) at zoom 0.8 on a view
    // of 400 pixels: the horizon is near 79° E. MapLibre GL JS does no test of the anchor of text on the ground along a
    // line, and it measures the turns of the line in the tile. (Near the horizon the ground is seen edge-on, and the
    // directions of its steps on the screen turn far more than the line does.)
    const line = (at: number) => Array.from({length: 13}, (_, i) => [at - 30 + i * 5, 0]);
    const extra = {'symbol-placement': 'line-center', 'text-field': 'AAAA'};
    const [p] = place(true, line(76), [0, 0], 0.8, 400, 0, true, extra);
    assert.ok(p?.ground && !p.behind, 'the label with its anchor at 76° E, just in front of the horizon, is placed');
    const [q] = place(true, line(82), [0, 0], 0.8, 400, 0, true, extra);
    assert.ok(q?.behind, 'the label with its anchor at 82° E, behind the horizon, is placed');
    const along = q.ground.filter((_: number, i: number) => i % 3 === 0);
    assert.ok(along.some((v: number) => v > 0) && along.some((v: number) => v === 0), `only its glyphs in front of the horizon are drawn: ${along.map((v: number) => v.toFixed(2))}`);
    // Text on the screen keeps the test of its anchor, as in MapLibre GL JS, and a label far behind the horizon is hidden.
    assert.deepEqual(place(true, line(82), [0, 0], 0.8, 400, 0, true, {...extra, 'text-pitch-alignment': 'viewport'}), [], 'text on the screen is hidden');
    assert.deepEqual(place(true, line(100), [0, 0], 0.8, 400, 0, true, extra), [], 'the label at 100° E is hidden');
});

test('a glyph along a line on the ground of the globe has the shape that MapLibre GL JS gives it at each corner (#4790)', () => {
    // The parallel at 40° S, seen from (0, 0) at zoom 0, with text of 30 pixels. The sphere is 163 pixels across, so a
    // glyph covers about 15 degrees of latitude. MapLibre GL JS projects each corner of a glyph from the tile, at the
    // size of the text on the sphere at the glyph (`projectionScaling` of its shader): one pixel of the glyph is
    // 1 / cos 40° pixels of Mercator at zoom 0 in the tile. The map draws a glyph from its origin, its steps and its second order (`ground`,
    // `second`). Here each corner of the box of one em by one em on the baseline goes where that projection puts it.
    const tr = new Transform();
    tr.width = 256; tr.height = 256; tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([0, 0], 0, 0, 0);
    const [p] = place(true, [[-30, -40], [30, -40]], [0, 0], 0, 256, 0, true, {'text-field': 'HH', 'text-size': 30, 'symbol-spacing': 1000});
    assert.ok(p?.ground, 'the text lies on the sphere');
    const unit = 1 / tr.tileScale(0) / Math.cos(40 * Math.PI / 180), em = p.size, at = (u: number, v: number) => tr.projectTile(id, u, v);
    let worst = 0;
    for (let i = 0; i < p.curve.length / 3; i++) {
        const ox = p.x + p.curve[i * 3], oy = p.y + p.curve[i * 3 + 1], a = p.curve[i * 3 + 2], g = p.ground.slice(i * 3, i * 3 + 3), q = p.second?.slice(i * 6, i * 6 + 6) ?? [0, 0, 0, 0, 0, 0];
        // (The origin of the glyph in the tile: the point that the projection puts at the origin, found by Newton's method.)
        let u = p.src.x, v = p.src.y;
        for (let k = 0; k < 20; k++) {
            const [x, y] = at(u, v), [xu, yu] = at(u + 1, v), [xv, yv] = at(u, v + 1), j11 = xu - x, j12 = xv - x, j21 = yu - y, j22 = yv - y, det = j11 * j22 - j12 * j21;
            u += (j22 * (ox - x) - j12 * (oy - y)) / det; v += (j11 * (oy - y) - j21 * (ox - x)) / det;
        }
        // (The text reads from west to east here: x of the glyph runs east in the tile, and y runs south.)
        for (const [cx, cy] of [[0, -em], [em, -em], [0, 0], [em, 0]]) {
            const x = ox + cx * Math.cos(a) * g[0] + cy * g[1] + q[0] * cx * cx + q[2] * cx * cy + q[4] * cy * cy;
            const y = oy + cx * Math.sin(a) * g[0] + cy * g[2] + q[1] * cx * cx + q[3] * cx * cy + q[5] * cy * cy;
            const [ex, ey] = at(u + cx * unit, v + cy * unit);
            worst = Math.max(worst, Math.hypot(x - ex, y - ey));
        }
    }
    assert.ok(worst < 1, `each corner is within a pixel of where MapLibre GL JS puts it: ${worst.toFixed(2)} pixels at most`);
});

/**
 * The curves of the labels of the line `line` on the globe, seen from `center` at the zoom `zoom` and the bearing
 * `bearing` on a view of 256 pixels: as the tile has them (`plain`), and with the points where the line crosses a side
 * of a cell (`cells`). MapLibre GL JS divides the line of a symbol on the globe there, 512 cells across a tile of zoom 0
 * (`subdivideVertexLine`), whatever the pitch alignment of its text; a cell has 4096 / 512 = 8 units of the tile here.
 */
function cellCurves(line: number[][], extra: object, center: [number, number], zoom: number, bearing = 0) {
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-size': 16, ...extra}})!;
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: line}} as any), 0, 0, 0), 0, [layer], false).labels;
    const divided = labels.t.map((l: any) => {
        const line = l.line, out = [line[0], line[1]];
        for (let i = 2; i < line.length; i += 2) {
            const [x0, y0, x1, y1] = line.slice(i - 2, i + 2), at: number[][] = [];
            for (let c = 8 * (Math.floor(Math.min(x0, x1) / 8) + 1); c < Math.max(x0, x1); c += 8) at.push([(c - x0) / (x1 - x0), c, y0 + (y1 - y0) * (c - x0) / (x1 - x0)]);
            for (let c = 8 * (Math.floor(Math.min(y0, y1) / 8) + 1); c < Math.max(y0, y1); c += 8) at.push([(c - y0) / (y1 - y0), x0 + (x1 - x0) * (c - y0) / (y1 - y0), c]);
            for (const [, x, y] of at.sort((a, b) => a[0] - b[0])) out.push(x, y);
            out.push(x1, y1);
        }
        return Object.assign(Object.create(Object.getPrototypeOf(l)), l, {line: out});
    });
    const run = (list: unknown[]) => {
        const tr = new Transform();
        tr.width = 256; tr.height = 256; tr.globe = globe; tr.globeStops = [0, 1];
        tr.set(center, zoom, bearing, 0);
        return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels: {t: list}})), [layer], new EstimateShaper(), new CollisionGrid()).map((p: any) => p.curve.map((c: number) => +c.toFixed(3)));
    };
    return {plain: run(labels.t), cells: run(divided)};
}

test('text that text-offset moves inside a corner of a line on the globe follows the line divided as in MapLibre GL JS (#4790)', () => {
    // A line with two corners at 20° S and 20° N, seen from (0, 0) at zoom 0 and turned by 20 degrees, with text moved one
    // em into the corners (the render test text-keep-upright/line-placement-true-offset on the globe). The line that
    // `text-offset` moves bends at each point of the divided line, so the glyphs near a corner lie elsewhere than along the
    // line without the points. The labels of the line are placed as on the line with those points.
    const line = [[-20, -20], [20, -20], [20, 20], [-20, 20]], extra = {'symbol-spacing': 3, 'text-field': 'AB', 'text-keep-upright': true, 'text-offset': [0.2, -1], 'text-allow-overlap': true, 'text-ignore-placement': true};
    const {plain, cells} = cellCurves(line, extra, [0, 0], 0, 20);
    assert.ok(cells.length > 2, `the labels are placed: ${cells.length}`);
    assert.deepEqual(plain, cells);
});

test('an image inside text along a line on the ground of the globe has the shape that MapLibre GL JS gives it at each corner (#4801)', async () => {
    const {GLRenderer} = await import('../../src/engine/gl.ts');
    const {EM, BASELINE} = await import('../../src/labels/text.ts');
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': 'HHH', 'text-size': 30, 'symbol-spacing': 1000, 'text-allow-overlap': true, 'text-ignore-placement': true}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-30, -40], [30, -40]]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 256; tr.height = 256; tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([0, 0], 0, 0, 0);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
    // The text has three images of one em in the place of its glyphs.
    const n = p.curve.length / 3, k = p.size / EM, h = 24 * k, up = EM * BASELINE * k;
    p.shaped = {width: 90, height: 30, lineHeight: 30, lines: [{width: 90, glyphs: Array.from({length: n}, () => ({image: 'a', advance: 24, imageHeight: 24}))}]};
    const draw = () => (GLRenderer.prototype as any).iconQuads.call({iconData: new Float32Array(0), dpr: 1, paint: new Map()}, [{...p, opacity: 1, layer: 'l', justify: 0, src: {...p.src, text: '\uE000a\uE001'}}], false, () => ({x: 0, y: 0, width: 20, height: 20}));
    /** Where a triangle, whose corners are x, y, u and v, draws the point (u, v) of the texture: the GPU changes x and y linearly with u and v. */
    const inTriangle = ([a, b, c]: number[][], u: number, v: number) => {
        const d = (b[2] - a[2]) * (c[3] - a[3]) - (c[2] - a[2]) * (b[3] - a[3]), s = ((u - a[2]) * (c[3] - a[3]) - (c[2] - a[2]) * (v - a[3])) / d, t = ((b[2] - a[2]) * (v - a[3]) - (u - a[2]) * (b[3] - a[3])) / d;
        return [0, 1].map(m => a[m] + s * (b[m] - a[m]) + t * (c[m] - a[m]));
    };
    // Each corner of each image is where MapLibre GL JS draws it, found from the origin of its glyph. The quad has a border around the
    // image (#5938), so the corner of the image is a point inside the triangle, which its place in the texture gives.
    const worst = () => {
        const f = draw(), at = (u: number, v: number) => tr.projectTile(id, u, v);
        let w = 0;
        for (let i = 0; i < n; i++) {
            const ox = p.x + p.curve[i * 3], oy = p.y + p.curve[i * 3 + 1];
            let u = p.src.x, v = p.src.y;
            for (let m = 0; m < 30; m++) {
                const [x, y] = at(u, v), [xu, yu] = at(u + 1, v), [xv, yv] = at(u, v + 1), j11 = xu - x, j12 = xv - x, j21 = yu - y, j22 = yv - y, det = j11 * j22 - j12 * j21;
                u += (j22 * (ox - x) - j12 * (oy - y)) / det; v += (j11 * (oy - y) - j21 * (ox - x)) / det;
            }
            const [x, y] = at(u, v), [xu, yu] = at(u + 1, v), unit = p.ground[i * 3] / Math.hypot(xu - x, yu - y);
            for (let c = 0; c < 6; c++) {
                const ux = [0, 1, 0, 1, 1, 0][c], uy = [0, 0, 1, 0, 1, 1][c], drawn = [0, 1, 2].map(m => [...f.subarray((i * 6 + (c < 3 ? 0 : 3) + m) * 10).subarray(0, 4)]);
                // (MapLibre GL JS projects the corners of the image with its border of one pixel, 1 / 20 of the image: x, y and the place in the texture.)
                const theirs = (c < 3 ? [[0, 0], [1, 0], [0, 1]] : [[1, 0], [1, 1], [0, 1]]).map(([a, b]) => {
                    const bx = a * 1.1 - 0.05, by = b * 1.1 - 0.05, cx = 1 + bx * 24 * k, cy = -up - 5 * k + 3 - h / 2 + by * h;
                    return [...at(u + cx * unit, v + cy * unit).slice(0, 2), bx * 20, by * 20];
                });
                const [x, y] = inTriangle(drawn, ux * 20, uy * 20), [ex, ey] = inTriangle(theirs, ux * 20, uy * 20);
                w = Math.max(w, Math.hypot(x - ex, y - ey));
            }
        }
        return w;
    };
    const err = worst();
    assert.ok(err < 1.5, `a corner of an image is ${err.toFixed(2)} px from its place`);
    delete p.second;
    const without = worst();
    assert.ok(without > 5, `without the second order the corner is ${without.toFixed(2)} px off`);
});

test('text on the screen along a line on the globe follows the line divided as in MapLibre GL JS (#4799)', () => {
    // The parallel at 40° N from 80° W to 80° E, seen from (0, 40) at zoom 1.6, with `text-pitch-alignment: viewport`.
    // Text on the screen is spaced along the line on the screen. Between two points of the line 20 degrees apart that
    // is the chord, which cuts the curve of the sphere; along the divided line it is the curve. MapLibre GL JS spaces the
    // glyphs along the divided line: in the render harness, on a view of 512 pixels, the text along the chords had 1.09% of the pixels different
    // from MapLibre GL JS, and the text along the divided line 0.29%, as much as the text on the ground.
    const line = Array.from({length: 9}, (_, i) => [-80 + i * 20, 40]), extra = {'text-field': 'AAAAAAAAAAA', 'text-pitch-alignment': 'viewport', 'symbol-spacing': 120};
    const {plain, cells} = cellCurves(line, extra, [0, 40], 1.6);
    assert.ok(cells.length > 1, `the labels are placed: ${cells.length}`);
    assert.deepEqual(plain, cells);
});
