// `fill-extrusion-rounded-corner-distance` cuts each corner of a building with an arc, and the light blends across the
// walls of the arc, as in MapLibre GL JS 6.20 (#1693; the render tests of the group `fill-extrusion-rounded-corner-distance`).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {geo} from '../../src/style/expr.ts';
import {buildTile, corners, toGL, ROOF} from '../../src/tiles/tile.ts';
import * as code from '../../src/tiles/round-corners.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {fourNumbers} from './building-vertices.ts';

const z = 16, tx = 32768, ty = 32768, n = 2 ** z;
const lng = (tx + 0.25) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.25) / n))) * 180 / Math.PI;
// A square of half a tile (about 300 m at this zoom) inside the tile.
const d = 0.5 / n * 360;
const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Polygon',
    coordinates: [[[lng, lat], [lng + d, lat], [lng + d, lat - d], [lng, lat - d], [lng, lat]]]}} as any), z, tx, ty);
// (The tile builder loads the part `corners` for a style with the property, and `within` sees the tile in `geo.tile`.)
corners.code = code;
const build = (layout?: Record<string, unknown>) => {
    geo.tile = [z, tx, ty];
    try { return buildTile(data, z, [compileLayer({id: 'b', type: 'fill-extrusion', source: 'g', layout, paint: {'fill-extrusion-height': 10}})!], false).layers.b; } finally { geo.tile = undefined; }
};
// (The coordinates are in halves of a unit.)
const point = (b: ReturnType<typeof build>, i: number) => [b.geom.coords[i * 2] / 2, b.geom.coords[i * 2 + 1] / 2];

test('fill-extrusion-rounded-corner-distance: each corner becomes an arc, and 0 keeps it sharp', () => {
    const sharp = build(), zero = build({'fill-extrusion-rounded-corner-distance': 0});
    assert.equal(sharp.geom.ringEnds[0], 4);
    assert.deepEqual(Array.from(zero.geom.coords), Array.from(sharp.geom.coords));
    assert.equal(sharp.smooth, undefined);
    // 10 m is about 67 units of the tile at zoom 16 on the equator (a tile is 611 m and 4096 units): each corner of 90 degrees is an arc of 4 points.
    const round = build({'fill-extrusion-rounded-corner-distance': 10});
    assert.equal(round.geom.ringEnds[0], 16);
    assert.equal(round.smooth, true);
    // The arc of the first corner starts on one side and ends on the other, 67 units from the corner.
    const [x0, y0] = point(sharp, 0);
    for (const i of [0, 3]) { const [x, y] = point(round, i), e = Math.hypot(x - x0, y - y0); assert.ok(Math.abs(e - 67) <= 1, `${e}`); }
});

test('fill-extrusion-rounded-corner-distance: the points of an arc lie on whole units, as in MapLibre GL JS 6.21 (#3818)', () => {
    const round = build({'fill-extrusion-rounded-corner-distance': 10});
    for (let i = 0; i < round.geom.ringEnds[0]; i++) for (const v of point(round, i)) assert.ok(Number.isInteger(v), `point ${i}: ${v}`);
});

test('fill-extrusion-rounded-corner-distance: the radius is at most a fifth of a side', () => {
    const round = build({'fill-extrusion-rounded-corner-distance': 10000}), sharp = build();
    const [x0, y0] = point(sharp, 0), [x1, y1] = point(sharp, 1), [x, y] = point(round, 0);
    assert.ok(Math.abs(Math.hypot(x - x0, y - y0) - Math.hypot(x1 - x0, y1 - y0) / 5) <= 1);
});

test('fill-extrusion-rounded-corner-distance: the walls of an arc share their normals where they meet', () => {
    // (Each wall has four vertices: the bottom at its start, the bottom at its end, then the top at its end and at its start.)
    const walls = (b: ReturnType<typeof build>) => {
        const v = fourNumbers(toGL({layers: {b}, labels: {}}).tile.layers.b).v as Float32Array, out: number[][] = [];
        for (let i = 0; i < v.length; i += 16) if (v[i + 3] !== ROOF) out.push([v[i + 3], v[i + 7]]);
        return out;
    };
    // (Two directions are the same when they differ by a full turn.)
    const same = (a: number, b: number) => Math.abs(Math.sin((a - b) / 2)) < 1e-3;
    const round = walls(build({'fill-extrusion-rounded-corner-distance': 10}));
    assert.equal(round.length, 16);
    // Each joint turns by 15 or 30 degrees, so the two walls get one normal there. A straight side is much longer than a
    // wall of the arc and keeps its own normal at both ends, and the walls of the arc turn from one to the next.
    for (let i = 0; i < round.length; i++) assert.ok(same(round[i][1], round[(i + 1) % round.length][0]), `joint ${i}`);
    assert.equal(round.filter(([a, b]) => same(a, b)).length, 4);
    for (const [a, b] of walls(build())) assert.ok(same(a, b));
});
