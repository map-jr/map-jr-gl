// A fill layer fills a LineString as a ring, and a fill-extrusion layer gives it walls and no roof, as in MapLibre GL JS (#5216).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate, toGL, ROOF} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {cutFill, cutLine, cutRings, globeFill} from '../../src/tiles/subdivide.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {queryGeoJSON} from '../../src/compat/sync-query.ts';
import {fourNumbersOf, withWallVertices} from './building-vertices.ts';

type Data = Parameters<typeof prepareGeoJSON>[0];
const line = (coordinates: number[][]) => ({type: 'LineString', coordinates}) as Data;
const ring = [[-10, -10], [10, -10], [10, 10], [-10, 10]];
const tile = (data: Data, type: string, paint: object = {}, z = 0, x = 0, y = 0) =>
    buildTile(sliceGeoJSON(prepareGeoJSON(data), z, x, y), z, [compileLayer({id: 'l', type, source: 'g', paint})!], false);
const fill = (data: Data, paint?: object, z?: number, x?: number, y?: number) => toGL(tile(data, 'fill', paint, z, x, y)).tile.layers.l as any;
/** The area of the triangles, in square tile units. */
const area = (b: any) => {
    let sum = 0;
    for (let i = 0; i < b.idx.length; i += 3) {
        const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap(k => [b.pos[b.idx[i + k] * 2], b.pos[b.idx[i + k] * 2 + 1]]);
        sum += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
    }
    return sum;
};

test('fill: an open and a closed LineString fill what the Polygon fills', () => {
    const closed = [...ring, ring[0]], want = area(fill({type: 'Polygon', coordinates: [closed]} as Data));
    assert.ok(want > 1e4, `${want}`);
    assert.equal(area(fill(line(ring))), want);
    assert.equal(area(fill(line(closed))), want);
});

test('fill: the lines of a MultiLineString are rings, and a line that turns the other way is a hole', () => {
    const inner = [[-5, -5], [5, -5], [5, 5], [-5, 5]], of = (...coordinates: number[][][]) => area(fill({type: 'MultiLineString', coordinates} as Data));
    const [outer, hole] = [area(fill(line(ring))), area(fill(line(inner)))];
    assert.equal(of(ring, inner), outer + hole);
    assert.equal(of(ring, inner.slice().reverse()), outer - hole);
    // (A line of two points among others has no ring, so its edge is not drawn.)
    assert.equal(fill({type: 'MultiLineString', coordinates: [ring, [[20, 20], [30, 30]]]} as Data).edges.length, 8);
});

test('fill: a line that the edge of the tile cuts is filled from the piece in the tile', () => {
    // (The two tiles meet at 0 degrees. The piece of the line that enters and leaves the tile makes the ring.)
    const b = fill(line([[-10, 10], [10, 10], [10, 20], [-10, 20]]), {}, 1, 1, 0);
    assert.ok(area(b) > 1e3, `${area(b)}`);
});

test('fill: a line of two points has its edge and no area, also on the globe', () => {
    const data = line([[-10, 10], [10, 20]]), b = fill(data);
    assert.equal(area(b), 0);
    assert.equal(b.edges.length, 4);
    const globe: any = {grid: 4, cutFill, cutLine, cutRings, globeFill};
    assert.ok((tessellate(tile(data, 'fill').layers.l, globe) as any).edges.length >= 4);
});

test('fill: fill-outline-color of each feature reaches a line', () => {
    const b = fill({type: 'Feature', properties: {c: '#f00'}, geometry: line(ring)} as Data, {'fill-outline-color': ['get', 'c']});
    assert.deepEqual([...b.edge.slice(0, 4)], [255, 0, 0, 255]);
});

test('fill-extrusion: a line has a wall for each segment, no wall that closes it and no roof', () => {
    const paint = {'fill-extrusion-height': 10}, layer = (data: Data) => fourNumbersOf(toGL(withWallVertices(tile(data, 'fill-extrusion', paint))).tile.layers).l;
    const roofs = (b: any) => { let n = 0; for (let i = 3; i < b.v.length; i += 4) if (b.v[i] === ROOF) n++; return n; };
    const open = layer(line(ring)), closed = layer(line([...ring, ring[0]])), polygon = layer({type: 'Polygon', coordinates: [[...ring, ring[0]]]} as Data);
    assert.deepEqual([open.idx.length / 6, roofs(open)], [3, 0]);
    assert.deepEqual([closed.idx.length / 6, roofs(closed)], [4, 0]);
    assert.ok(roofs(polygon) > 0);
    // (The plain walls are records of a texture.)
    assert.equal((toGL(tile(line(ring), 'fill-extrusion', paint)).tile.layers.l as any).n, 3);
});

test('a fill and a fill-extrusion layer find a line inside its ring, and the feature stays a LineString', () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.set([0, 0], 2, 0, 0);
    // (Four tiles meet at 0, 0, and the piece of the line in the tile north-east makes the triangle of its three points.)
    const [x, y] = tr.project(8, 8), at = (kind?: 'fill' | 'fill-extrusion') => queryGeoJSON('s', {data: line(ring)}, tr, [x - 1, y - 1, x + 1, y + 1], [{layer: 'l', radius: 0, kind}]);
    assert.deepEqual(at('fill').map(f => f.geometry.type), ['LineString']);
    assert.deepEqual(at('fill-extrusion').map(f => f.geometry.type), ['LineString']);
    assert.equal(at().length, 0);
});
