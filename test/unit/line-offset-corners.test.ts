// `line-offset` at the corners of a line, as in MapLibre GL JS 6.20 (#5214; the render tests `line-offset/sharp-corners-*`):
// the pairs near a sharp corner move along their segment with the corner, the dashes are measured along the moved line, and
// a polygon ring has the join of its first corner at its two ends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {layerRules} from '../../src/engine/rules.ts';
import {buildTile, tessellate, LINE_VERTEX, LINE_NORMAL} from '../../src/tiles/tile.ts';
import type {TileLayers} from '../../src/tiles/tile.ts';
import {queryTile} from '../../src/tiles/query.ts';
import {renderToSVG} from '../../src/server.ts';

/** A layer with one feature (2: a line, 3: a polygon) through the points, in units of a tile 4096 wide. */
const tile = (type: 2 | 3, points: number[][]): TileLayers => ({road: {features: [{type, properties: {}, geometry(_extent: number, coords: number[], ringEnds: number[]) {
    for (const [x, y] of points) coords.push(x, y);
    ringEnds.push(coords.length / 2);
    return 1;
}} as any]}});

/** The two vertices of each pair of the line: the point, its distance, its `gain`, and the vector that an offset of 1 moves it along (as in the shader). */
function pairs(type: 2 | 3, points: number[][], paint: object, layout: object = {}) {
    const out = tessellate(buildTile(tile(type, points), 14, [compileLayer({id: 'l', type: 'line', source: 's', 'source-layer': 'road', paint, layout} as any)!], false).layers.l) as any;
    const view = new DataView(out.v.buffer, out.v.byteOffset, out.v.byteLength), vs = [];
    for (let o = 0; o < view.byteLength; o += LINE_VERTEX) {
        const at = (i: number) => view.getInt16(o + i, true), nx = at(4) / LINE_NORMAL, ny = at(6) / LINE_NORMAL, side = at(8), s = Math.abs(side), long = Math.hypot(nx, ny);
        let k = 2 / Math.max(long, 2), c = s > 1 && s < 15361 ? (s - 2) / 4096 - 2 : 0;
        if (s > 15360 && s < 16384) { k = (Math.abs(s - 15872) - 1) / 510; c = Math.sign(s - 15872) * (1 - k) * 2 / long; }
        k *= Math.sign(side);
        vs.push({x: at(0) / 2, y: at(2) / 2, dist: view.getFloat32(o + 12, true), gain: out.gain?.[o / LINE_VERTEX] as number | undefined, ox: nx * k + ny * c, oy: ny * k - nx * c});
    }
    return vs;
}
const dashed = {'line-dasharray': [2, 1], 'line-offset': 10};
// (The rings of a tile do not repeat their first point.)
const ring = [[1000, 1000], [3000, 1000], [3000, 2500], [1000, 2500]];
const angle = (turn: number) => [[200, 2000], [2000, 2000], [2000 + 1800 * Math.cos(turn * Math.PI / 180), 2000 + 1800 * Math.sin(turn * Math.PI / 180)].map(Math.round)];

test('line-offset: a corner does not move past the vertices near it, whatever the offset', () => {
    for (const turn of [80, -80, 110, -110, 130, -130, 150]) for (const join of ['miter', 'bevel', 'round']) {
        const line = angle(turn), vs = pairs(2, line, {'line-offset': 10}, {'line-join': join});
        // (The vertices on the first segment, in the order of the line, up to the first pair of the corner.)
        const first = vs.filter(v => v.y === 2000 && v.x <= 2000), corner = first.findIndex(v => v.x === 2000);
        const near = first[corner - 2], at = first[corner];
        assert.ok(near.x > 200 && near.x < 2000, 'the corner has a pair near it');
        // An offset of 400 units, 50 pixels, to each side: the corner stays ahead of the pair near it.
        for (const off of [400, -400]) assert.ok(at.x + at.ox * off - near.x - near.ox * off > 0, `turn ${turn}, ${join}, offset ${off}: the line folds back from ${near.x + near.ox * off} to ${at.x + at.ox * off}`);
        assert.ok(Math.abs(near.oy - 1) < 0.001 && Math.abs(first[corner - 1].ox - near.ox) < 0.001, 'both vertices of the pair stay on the moved segment');
    }
});

test('line-offset: dashes are measured along the moved line', () => {
    for (const turn of [30, -30, 90, -90, 125, -125, 150, 175]) for (const layout of [{'line-join': 'miter'}, {'line-join': 'bevel'}, {'line-join': 'round', 'line-cap': 'round'}]) {
        const vs = pairs(2, angle(turn), dashed, layout), off = 20;
        let long = 0;
        for (let i = 1; i < vs.length; i++) {
            const a = vs[i - 1], b = vs[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
            // (The vertices at one point of the line are the join, which has one distance.)
            if (l) long += ((dx + (b.ox - a.ox) * off) * dx + (dy + (b.oy - a.oy) * off) * dy) / l;
            assert.ok(Math.abs(b.dist + b.gain! * off - long) < 1, `turn ${turn}, ${JSON.stringify(layout)}, vertex ${i}: ${b.dist} + ${b.gain} * ${off}, and the moved line is ${long} long there`);
        }
        const line = pairs(2, angle(turn), {'line-offset': 10}, layout);
        assert.ok(line.length === vs.length && line.every(v => v.gain === undefined), 'a line without dashes has no `gain`');
    }
    assert.ok(pairs(2, angle(90), {'line-dasharray': [2, 1]}).every(v => v.gain === undefined), 'dashes without an offset have no `gain`');
    // On the inside of a corner of 90 degrees the line loses the offset twice, and on the outside it gains it twice.
    assert.deepEqual([90, -90].map(turn => Math.round(pairs(2, angle(turn), dashed).at(-1)!.gain! * 1000) / 1000), [-2, 2]);
});

test('line-offset: the two ends of a polygon ring have the join of its first corner', () => {
    for (const paint of [{'line-offset': 10}, dashed, {}]) {
        const vs = pairs(3, ring, paint), start = vs.slice(0, 2), end = vs.slice(-2);
        for (const v of [...start, ...end]) assert.ok(Math.abs(Math.abs(v.ox) - 1) < 0.001 && Math.abs(Math.abs(v.oy) - 1) < 0.001, `the end of the ring moves along (${v.ox}, ${v.oy}), and its corner is a miter`);
        assert.deepEqual(end.map(v => [v.x, v.y, v.ox, v.oy]), start.map(v => [v.x, v.y, v.ox, v.oy]));
        // (A ring is not a line string with the same points, whose ends have no join.)
        assert.equal(Math.abs(pairs(2, ring, paint)[0].ox), 0);
    }
});

test('line-offset: a query finds the first corner of a polygon ring where it is drawn', () => {
    const found = (offset: number, px: number, py: number) => queryTile(tile(3, ring), {source: 's', z: 14, x: 0, y: 0, px, py, radius: 0,
        sets: [{layer: 'l', sourceLayer: 'road', radius: 0, ring: true, size: {line: true, a: 10, b: 0, o: offset, zoom: 14, scale: 1}}]}).length;
    assert.deepEqual([found(-200, 800, 800), found(200, 1200, 1200), found(0, 1000, 1000)], [1, 1, 1]);
    assert.deepEqual([found(-200, 1000, 1000), found(200, 1000, 1200), found(200, 1000, 1000)], [0, 0, 0]);
});

test('line-offset: only a line with dashes needs new tiles when its offset changes from or to 0', () => {
    const rules = (paint: object) => JSON.stringify(layerRules({id: 'l', type: 'line', source: 's', paint}));
    assert.equal(rules({'line-offset': 5}), rules({}));
    assert.notEqual(rules({...dashed}), rules({...dashed, 'line-offset': 0}));
    assert.equal(rules({...dashed}), rules({...dashed, 'line-offset': 20}));
});

test('line-offset: the server renderer moves the two ends of a polygon ring to one corner', async () => {
    const {svg} = await renderToSVG({center: [0, 0], zoom: 2, width: 600, height: 400, style: {version: 8,
        sources: {p: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[5, 5], [40, 5], [40, 30], [5, 30], [5, 5]]]}}},
        layers: [{id: 'l', type: 'line', source: 'p', paint: {'line-color': '#000', 'line-width': 2, 'line-offset': 10}}]}});
    // (Up, right, down and left: as far down as up, and as far left as right.)
    assert.match(svg, / d="M\S+ \S+v-(\d+)h(\d+)v\1h-\2"/);
});
