// The plain walls of buildings (#5038): `toGL` puts them into a texture, WALL numbers each, in a batch of their own. The walls
// with a pattern, a roof shape or rounded corners keep their vertices. Both ways must have the same walls, in the same order.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLayer} from '../../src/style/style.ts';
import {CELL, CELL_HEAD, ROOF, WALL, WALL_OTHER, WALL_ROW, WALL_TOP, buildTile, tessellate, toGL} from '../../src/tiles/tile.ts';
import {fourNumbers, wallVertices, withWallVertices} from './building-vertices.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const layer = (paint: object) => compileLayer({id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', paint: {'fill-extrusion-height': ['get', 'render_height'], ...paint}} as never)!;
const build = (paint: object, z = 14) => buildTile(bytes, z, [layer(paint)], false);
type Wall = {a: number[]; b: number[]; base: number; top: number; centroid: number[]; color: number[]; next: number[]};
/** The walls of a batch of walls. */
const ofTexture = (g: any): Wall[] => Array.from({length: g.n}, (_, i) => {
    const w = g.w.subarray(i * WALL, (i + 1) * WALL), f = new Float32Array(w.slice(4, 8).buffer), c = [...new Uint8Array(w.slice(10, 14).buffer)];
    return {a: [w[0] / 2, w[1] / 2], b: [w[2] / 2, w[3] / 2], base: f[0], top: f[1], centroid: [w[8], w[9]], color: c.slice(0, 4), next: c.slice(4)};
});
/** The walls of a batch with vertices: four vertices each, which the roof does not have. (`turned`: the triangles wind the other way.) */
const ofVertices = (g: any): Wall[] => {
    const v = fourNumbers(g).v, out: Wall[] = [];
    for (let i = 0; i < v.length / 4; i++) {
        if (v[i * 4 + 3] === ROOF) continue;
        const at = (k: number) => [v[(i + k) * 4], v[(i + k) * 4 + 1]], white = [255, 255, 255, 255], color = g.color ? [...g.color.subarray(i * 4, i * 4 + 4)] : white;
        // (The outside of the wall is where its angle points: seen from there, the corner `a` is the one that the first triangle starts from.)
        const [ax, ay] = at(0), [bx, by] = at(1), angle = v[i * 4 + 3] % WALL_OTHER % WALL_TOP - Math.PI, turned = Math.cos(angle) * (by - ay) - Math.sin(angle) * (bx - ax) < 0;
        out.push({a: turned ? at(1) : at(0), b: turned ? at(0) : at(1), base: v[i * 4 + 2], top: v[(i + 2) * 4 + 2], centroid: [g.c[i * 2], g.c[i * 2 + 1]], color, next: g.color1 ? [...g.color1.subarray(i * 4, i * 4 + 4)] : color});
        i += 3;
    }
    return out;
};

for (const [name, paint, z] of [
    ['one color', {}, 14],
    ['a base', {'fill-extrusion-base': ['get', 'render_min_height']}, 14],
    ['a color for each feature that changes with the zoom', {'fill-extrusion-color': ['interpolate', ['linear'], ['zoom'], 14, ['case', ['>', ['get', 'render_height'], 10], '#f00', '#0f0'], 16, '#00f']}, 14],
] as [string, object, number][]) test(`walls: the texture has the same walls as the vertices, in the same order: ${name}`, () => {
    const layers = toGL(build(paint, z)).tile.layers as any, roofs = layers.b, walls = layers['b\0' + 1];
    const old = toGL(withWallVertices(build(paint, z))).tile.layers as any;
    assert.deepEqual(Object.keys(old), ['b']);
    assert.ok(walls.n > 1000, `${walls.n} walls`);
    assert.equal(walls.w.length % (WALL_ROW * WALL), 0, 'the rows of the texture are full');
    assert.deepEqual(ofTexture(walls), ofVertices(old.b));
    // The roofs are the vertices that are left.
    assert.equal(ofVertices(roofs).length, 0);
    assert.equal(roofs.idx.length + walls.n * 6, old.b.idx.length);
    // The cells of the walls are all of them, in ranges of whole walls that follow each other.
    let next = 0;
    for (let i = CELL_HEAD; i < walls.cells.length; i += CELL) {
        const [start, count, x0, y0, x1, y1, top] = walls.cells.subarray(i, i + CELL);
        assert.equal(start, next);
        assert.equal(count % 6, 0);
        next += count;
        for (const w of ofTexture({n: count / 6, w: walls.w.subarray(start / 6 * WALL)})) for (const [x, y] of [w.a, w.b]) assert.ok(x >= x0 && x <= x1 && y >= y0 && y <= y1 && w.top <= top);
    }
    assert.equal(next, walls.n * 6);
});

const square = (d: number, turn = false, extra: object = {}) => {
    const p = [d, d, 100 + d, d, 100 + d, 100 + d, d, 100 + d], coords = turn ? [p[0], p[1], p[6], p[7], p[4], p[5], p[2], p[3]] : p;
    return {type: 'fill', geom: {coords: Int16Array.from(coords.map(c => c * 2)), half: true, ringEnds: Uint32Array.from([4]), featEnds: Uint32Array.from([1])}, height: Float32Array.from([30]), base: Float32Array.from([5]), ...extra} as any;
};

test('walls: a ring in either direction and corners in halves of a tile unit give the same walls as the vertices', () => {
    for (const turn of [false, true]) for (const d of [10, 10.5, 300]) {
        const texture = ofTexture((tessellate(square(d, turn)) as any).walls.batch);
        assert.equal(texture.length, 4);
        assert.deepEqual(texture, ofVertices(tessellate(wallVertices({b: square(d, turn)}).b)), `${turn} ${d}`);
    }
});

test('walls: a ring without an area has its walls, also when no building of the tile has a roof', () => {
    // (A fence that is drawn as a line and back.)
    const fence = () => square(0, false, {geom: {coords: Int16Array.from([100, 100, 500, 100, 900, 100, 500, 100]), ringEnds: Uint32Array.from([4]), featEnds: Uint32Array.from([1])}});
    const {layers} = toGL({layers: {b: fence()}, labels: {}} as any).tile as any, old = ofVertices(tessellate(wallVertices({b: fence()}).b));
    assert.deepEqual(Object.keys(layers), ['b']);
    assert.equal(old.length, 4);
    assert.deepEqual(ofTexture(layers.b), old);
    assert.ok(layers.b.cells.length >= CELL_HEAD + CELL);
});

test('walls: a base above the height keeps its walls, and the box of their cell reaches up to the base (#5257)', () => {
    // (One building, and a batch of so many that each gets a group of its own for the cells.)
    for (const n of [1, 1000]) {
        const all = (value: number) => new Float32Array(n).fill(value), ends = (k: number) => Uint32Array.from({length: n}, (_, i) => (i + 1) * k), one = square(0).geom.coords;
        const batch = () => square(0, false, {geom: {coords: Int16Array.from({length: n * 8}, (_, i) => one[i % 8]), half: true, ringEnds: ends(4), featEnds: ends(1)}, height: all(5), base: all(30)});
        const {layers} = toGL({layers: {b: batch()}, labels: {}} as any).tile as any, walls = ofTexture(layers['b\0' + 1]);
        assert.equal(walls.length, n * 4);
        assert.ok(walls.every(w => w.base === 30 && w.top === 5));
        assert.deepEqual(walls, ofVertices(tessellate(wallVertices({b: batch()}).b)));
        for (const b of [layers.b, layers['b\0' + 1]]) for (let i = CELL_HEAD; i < b.cells.length; i += CELL) assert.equal(b.cells[i + CELL - 1], 30, `${n} buildings`);
    }
});

test('walls: a pattern, a building without height and a corner past 16 bits do not go into the texture', () => {
    assert.deepEqual(Object.keys(toGL(build({'fill-extrusion-pattern': 'bricks'})).tile.layers), ['b']);
    assert.equal((tessellate(square(0, false, {height: Float32Array.from([5])})) as any).walls, undefined);
    // (Corners are in halves of a unit, so 16 bits reach to 16383.5. A wall past that keeps its vertices, and the others go into the texture.)
    const far = square(0);
    far.geom = {coords: Int16Array.from([0, 0, 20000, 0, 20000, 100, 0, 100]), ringEnds: Uint32Array.from([4]), featEnds: Uint32Array.from([1])};
    const g = tessellate(far) as any, both = [...ofTexture(g.walls.batch), ...ofVertices(g)], old = ofVertices(tessellate(wallVertices({b: {...far}}).b));
    assert.equal(both.length, old.length);
    assert.ok(g.walls.batch.n > 0 && g.walls.batch.n < old.length);
});
