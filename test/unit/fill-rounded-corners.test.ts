// `fill-rounded-corner-distance` cuts each corner of a fill with an arc, as in MapLibre GL JS 6.21 (#3802).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {geo} from '../../src/style/expr.ts';
import {buildTile, corners} from '../../src/tiles/tile.ts';
import {layerRules} from '../../src/engine/rules.ts';
import * as code from '../../src/tiles/round-corners.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const z = 16, tx = 32768, ty = 32768, n = 2 ** z;
const lng = (tx + 0.25) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.25) / n))) * 180 / Math.PI;
// A square of half a tile (about 300 m at this zoom) inside the tile.
const d = 0.5 / n * 360;
const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Polygon',
    coordinates: [[[lng, lat], [lng + d, lat], [lng + d, lat - d], [lng, lat - d], [lng, lat]]]}} as any), z, tx, ty);
// (The tile builder loads the part `corners` for a style with the property, and `within` sees the tile in `geo.tile`.)
corners.code = code;
const build = (paint?: Record<string, unknown>) => {
    geo.tile = [z, tx, ty];
    try { return buildTile(data, z, [compileLayer({id: 'f', type: 'fill', source: 'g', paint})!], false).layers.f; } finally { geo.tile = undefined; }
};

test('fill-rounded-corner-distance: each corner becomes an arc on the grid of whole units, and 0 keeps it sharp', () => {
    const sharp = build(), zero = build({'fill-rounded-corner-distance': 0});
    assert.equal(sharp.geom.ringEnds[0], 4);
    assert.deepEqual(Array.from(zero.geom.coords), Array.from(sharp.geom.coords));
    // 10 m is about 67 units of the tile at zoom 16 on the equator (a tile is 611 m and 4096 units): each corner of 90
    // degrees is an arc of 4 points, which start and end 67 units from the corner.
    const round = build({'fill-rounded-corner-distance': 10});
    assert.equal(round.geom.ringEnds[0], 16);
    const s = sharp.geom.coords, c = round.geom.coords;
    for (const i of [0, 3]) { const e = Math.hypot(c[i * 2] - s[0], c[i * 2 + 1] - s[1]); assert.ok(Math.abs(e - 67) <= 1, `${e}`); }
    for (let i = 0; i < 32; i++) assert.equal(c[i], Math.round(c[i]));
});

test('fill-rounded-corner-distance: a change builds the tiles again', () => {
    const rules = (v: number) => JSON.stringify(layerRules({id: 'f', type: 'fill', source: 'g', paint: {'fill-rounded-corner-distance': v}}));
    assert.notEqual(rules(10), rules(20));
});
