// `line-offset` at the corners of a line, as in MapLibre GL JS 6.20 (#5214; the render tests `line-offset/sharp-corners-*`):
// the pairs near a sharp corner move along their segment with the corner, the dashes are measured along the moved line, and
// a polygon ring has the join of its first corner at its two ends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {layerRules} from '../../src/engine/rules.ts';
import {buildTile, tessellate, LINE_VERTEX, LINE_NORMAL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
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
    return decode(out);
}
function decode(out: any) {
    const view = new DataView(out.v.buffer, out.v.byteOffset, out.v.byteLength), vs = [];
    for (let o = 0; o < view.byteLength; o += LINE_VERTEX) {
        const at = (i: number) => view.getInt16(o + i, true), nx = at(4) / LINE_NORMAL, ny = at(6) / LINE_NORMAL, side = at(8), s = Math.abs(side), long = Math.hypot(nx, ny);
        let k = 2 / Math.max(long, 2), c = s > 1 && s < 15361 ? (s - 2) / 4096 - 2 : 0;
        if (s > 15360 && s < 16384) { k = (Math.abs(s - 15872) - 1) / 510; c = Math.sign(s - 15872) * (1 - k) * 2 / long; }
        k *= Math.sign(side);
        vs.push({x: at(0) / 2, y: at(2) / 2, dist: view.getFloat32(o + 12, true), gain: out.gain?.[o / LINE_VERTEX] as number | undefined, ox: nx * k + ny * c, oy: ny * k - nx * c, side});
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

test('a line-gradient does not change the distances of the dashes along the line, with and without an offset (#5616)', () => {
    // (The piece of the tile is the part from 0.25 to 0.5 of the line. MapLibre GL JS measures it as 4096 units, whatever its length.)
    const line = tile(2, angle(90)), gradient = ['interpolate', ['linear'], ['line-progress'], 0, '#f00', 1, '#00f'];
    line.road.features[0].properties = {mapbox_clip_start: 0.25, mapbox_clip_end: 0.5};
    for (const paint of [{'line-dasharray': [2, 1]}, dashed]) {
        const [plain, colored] = [paint, {...paint, 'line-gradient': gradient}].map(p => decode(tessellate(buildTile(line, 14, [compileLayer({id: 'l', type: 'line', source: 's', 'source-layer': 'road', paint: p} as any)!], false).layers.l)));
        assert.equal(colored.at(-1)!.dist, 3600);
        assert.deepEqual(colored, plain);
    }
});

test('line-offset: a line with dashes needs new tiles when its offset changes from or to 0, and each line when it passes 8 pixels (#5312)', () => {
    const rules = (paint: object) => JSON.stringify(layerRules({id: 'l', type: 'line', source: 's', paint}));
    assert.equal(rules({'line-offset': 5}), rules({}));
    assert.notEqual(rules({...dashed}), rules({...dashed, 'line-offset': 0}));
    assert.equal(rules({...dashed}), rules({...dashed, 'line-offset': 20}));
    // (The tiles of a GeoJSON source keep more around them for an offset of more than 8 pixels.)
    assert.equal(rules({'line-offset': 20}), rules({'line-offset': -32}));
    for (const offset of [20, -20, ['interpolate', ['linear'], ['zoom'], 5, 0, 10, 20]]) assert.notEqual(rules({'line-offset': offset}), rules({'line-offset': 5}));
});

test('line-offset: the server renderer moves the two ends of a polygon ring to one corner', async () => {
    const {svg} = await renderToSVG({center: [0, 0], zoom: 2, width: 600, height: 400, style: {version: 8,
        sources: {p: {type: 'geojson', data: {type: 'Polygon', coordinates: [[[5, 5], [40, 5], [40, 30], [5, 30], [5, 5]]]}}},
        layers: [{id: 'l', type: 'line', source: 'p', paint: {'line-color': '#000', 'line-width': 2, 'line-offset': 10}}]}});
    // (Up, right, down and left: as far down as up, and as far left as right.)
    assert.match(svg, / d="M\S+ \S+v-(\d+)h(\d+)v\1h-\2z"/);
});

/** Two rings whose first corner turns more than 120 degrees: 152 and 166 degrees. */
const sharpRings = [[[1000, 2048], [3000, 2548], [3000, 1548], [1000, 2048]], [[1000, 2048], [2500, 2236], [2500, 1860], [1000, 2048]]];

test('line-offset: a query finds a polygon ring with a sharp first corner where it is drawn', () => {
    // A tile of zoom 14 with 8 tile units a pixel, a line of 6 pixels and an offset of 14 pixels to each side.
    for (const closed of sharpRings) for (const points of [closed, closed.slice(0, -1)]) for (const offset of [14, -14]) {
        const d = offset * 8, found = (px: number, py: number) => queryTile(tile(3, points), {source: 's', z: 14, x: 0, y: 0, px, py, radius: 0,
            sets: [{layer: 'l', sourceLayer: 'road', radius: 0, ring: true, size: {line: true, a: 6, b: 0, o: offset, zoom: 14, scale: 8}}]}).length;
        const drawn = pairs(3, closed, {'line-offset': 10}).map(v => [v.x + v.ox * d, v.y + v.oy * d]);
        // Each part of the drawn outline: the middle of the two vertices of a pair to that of the next. (The first two pairs
        // and the last two are the join, whose triangles have no area between them.)
        for (let i = 2; i + 5 < drawn.length; i += 2) for (let t = 0.1; t < 1; t += 0.2) {
            const [a, b] = [i, i + 2].map(j => [(drawn[j][0] + drawn[j + 1][0]) / 2, (drawn[j][1] + drawn[j + 1][1]) / 2]);
            const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
            assert.equal(found(x, y), 1, `offset ${offset}, ${points.length} points: nothing at ${Math.round(x)}, ${Math.round(y)}`);
        }
    }
});

test('line-offset: the path of the server renderer follows the line of the map at sharp corners', async () => {
    const at = (r: number, a: number) => [2.8 + r * Math.cos(a), 2.75 + r * Math.sin(a)];
    const star = Array.from({length: 17}, (_, i) => at(i % 2 ? 0.7 : 1.9, i % 16 * Math.PI / 8)), square = [0, 1, 2, 3, 0].map(i => at(0.5, i * Math.PI / 2));
    // (Turns of 152 and 166 degrees at the first corner.)
    const thin = [[[-2, 0], [2, 1], [2, -1], [-2, 0]], [[-2, 0], [1, 0.25], [1, -0.25], [-2, 0]]].map(r => r.map(([x, y]) => [x * 0.6 + 2.8, y * 0.6 + 2.75]));
    for (const [name, ring] of Object.entries({star, square, thin: thin[0], thinner: thin[1]})) for (const type of ['Polygon', 'LineString']) for (const join of ['miter', 'bevel', 'round']) for (const offset of [30, -30, 14]) {
        const data = {type, coordinates: type === 'Polygon' ? [ring] : ring}, layer = {id: 'l', type: 'line', source: 'p', layout: {'line-join': join}, paint: {'line-color': '#000', 'line-width': 6, 'line-offset': offset}};
        const {svg} = await renderToSVG({center: [2.8, 2.75], zoom: 6, width: 400, height: 400, style: {version: 8, sources: {p: {type: 'geojson', data: data as any}}, layers: [layer as any]}});
        const path: number[][] = [];
        let x = 0, y = 0;
        for (const [, c, args] of svg.match(/ d="(M[^"]*)"/)![1].matchAll(/([Mlhv])([^Mlhvz]*)/g)) {
            const n = args.match(/-?(\d+\.?\d*|\.\d+)/g)!.map(Number);
            for (let i = 0; i < n.length; i += c === 'h' || c === 'v' ? 1 : 2) {
                if (c === 'M') [x, y] = [n[i], n[i + 1]]; else if (c === 'h') x += n[i]; else if (c === 'v') y += n[i]; else { x += n[i]; y += n[i + 1]; }
                path.push([x, y]);
            }
        }
        // The middles of the pairs of vertices of the map, in the units of the path: a quarter of a pixel, 2 units of the tile.
        // (Each outer vertex of the fan of a round join has the middle of the fan, and a fan's own middle (side 0) is not needed.)
        const out = tessellate(buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: data} as any), 6, 32, 31), 6, [compileLayer(layer as any)!], false).layers.l)! as any;
        const vs = decode(out).filter(v => v.side), drawn: number[][] = [];
        for (let i = 0; i < vs.length;) {
            const pair = Math.abs(vs[i].side) < 16384 ? vs.slice(i, i += 2) : [vs[i++]], mean = (f: (v: typeof vs[0]) => number) => pair.reduce((t, v) => t + f(v), 0) / pair.length / 2;
            drawn.push([mean(v => v.x + v.ox * offset * 8), mean(v => v.y + v.oy * offset * 8)]);
        }
        const away = (p: number[], line: number[][]) => Math.min(...line.slice(1).map((b, i) => {
            const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
            return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]);
        }));
        // (`simplify` moves the path by up to 0.6 pixels.)
        for (const [points, line] of [[drawn, path], [path, drawn]]) for (const p of points) assert.ok(away(p, line) < 3, `${name}, ${type}, ${join}, offset ${offset}: the line of ${line === path ? 'the server' : 'the map'} is ${away(p, line) / 4} pixels from ${p}`);
    }
});

test('line-offset: a query finds each part of a star, whose corners turn up to 160 degrees, where it is drawn (#5319)', () => {
    // A star with 8 points in a tile of zoom 14, 8 tile units to a pixel, with a line of 6 pixels.
    const star = Array.from({length: 17}, (_, i) => [i % 16 * Math.PI / 8, i % 2 ? 550 : 1700]).map(([a, r]) => [Math.round(2048 + Math.cos(a) * r), Math.round(2048 + Math.sin(a) * r)]);
    // (An offset of 30 pixels too, which moves the corners past the pairs near them.)
    for (const type of [2, 3] as const) for (const offset of [14, -14, 30, -30]) {
        const d = offset * 8, find = (px: number, py: number, zoom = 14) => queryTile(tile(type, star), {source: 's', z: 14, zoom, x: 0, y: 0, px, py, radius: 0,
            sets: [{layer: 'l', sourceLayer: 'road', radius: 0, ring: true, size: {line: true, a: 6, b: 0, o: offset, zoom, scale: 8}}]}).length;
        const drawn = pairs(type, star, {'line-offset': 10}).map(v => [v.x + v.ox * d, v.y + v.oy * d]);
        let missed = 0, parts = 0;
        for (let i = 0; i + 3 < drawn.length; i += 2) for (let t = 0.1; t < 1; t += 0.2) {
            const [a, b] = [i, i + 2].map(j => [(drawn[j][0] + drawn[j + 1][0]) / 2, (drawn[j][1] + drawn[j + 1][1]) / 2]);
            parts++;
            if (!find(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) missed++;
        }
        assert.ok(parts > 100 && !missed, `type ${type}, offset ${offset}: ${missed} of ${parts} places of the line are not found`);
        assert.equal(find(2048, 2048), 0, `type ${type}, offset ${offset}: the middle of the star has no line`);
    }
});
