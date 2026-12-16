// Text along a line that `text-offset` moves across the line is spaced along the moved line, as MapLibre GL JS does
// (`placeGlyphAlongLine`, `findOffsetIntersectionPoint`): inside a bend the moved line is shorter, and outside it longer.
// Before, the glyphs were spaced along the line itself and then moved across it, so that they crowded inside a bend and
// spread outside it, and their collision circles stayed on the line (#3961).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';
import * as globe from '../../src/geo/globe.ts';
import {globeStops} from '../../src/geo/geo.ts';
import {of} from '../../src/geo/reproject.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
// An arc of a circle in the tile, from the left to the right through its lowest point (the middle of the tile), with
// a point every 3 degrees. A tile is 512 pixels at the zoom of the tile, so the radius is 153.6 pixels.
const R = 0.3, cu = 0.5, cv = 0.5 - R, px = 512 * R;
const arc = Array.from({length: 41}, (_, i) => (150 - i * 3) * Math.PI / 180).map(t => [lngOf(tx + cu + R * Math.cos(t)), latOf(ty + cv + R * Math.sin(t))]);

function place(offset: number, pitch = 0, onGlobe = false) {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'Main Street', 'text-size': 16, 'text-offset': [0, offset]}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: arc}} as any), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    if (onGlobe) { tr.globe = globe; tr.globeStops = [0, 1]; }
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, pitch);
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid());
    assert.equal(placed.length, 1, `text-offset [0, ${offset}]: the text is placed once`);
    return placed[0];
}

for (const offset of [-2, 0, 2]) test(`text along a bent line with text-offset [0, ${offset}] is spaced along the moved line, as in MapLibre GL JS (#3961)`, () => {
    const p = place(offset);
    assert.ok(p.curve && !p.ground, 'the text follows the line on the screen');
    // The center of the arc on the screen: the anchor is the lowest point of the arc, in the middle of the view.
    assert.ok(Math.abs(p.ax - 400) < 1 && Math.abs(p.ay - 300) < 1, `the anchor is at ${p.ax}, ${p.ay}`);
    const ox = p.ax, oy = p.ay - px, s = p.size / EM, drop = BASELINE * p.size, adv: number[] = p.shaped.lines[0].advances;
    // The center of each glyph on the screen (see `followLine`: a glyph starts half its advance before its center, and
    // its baseline is `drop` below it).
    const c: number[][] = [];
    for (let i = 0; i < adv.length; i++) {
        const a = p.curve[i * 3 + 2], half = adv[i] * s / 2;
        c.push([p.ax + p.curve[i * 3] + Math.cos(a) * half + Math.sin(a) * drop, p.ay + p.curve[i * 3 + 1] + Math.sin(a) * half - Math.cos(a) * drop]);
    }
    // Each center is on the moved line: positive `text-offset` moves the text down, away from the center of the arc.
    const radius = px + offset * 16;
    for (const [x, y] of c) assert.ok(Math.abs(Math.hypot(x - ox, y - oy) - radius) < 0.5, `a glyph is ${Math.hypot(x - ox, y - oy).toFixed(2)} px from the center of the arc, not ${radius}`);
    // Two neighboring centers are half of each advance apart on the moved line.
    for (let i = 1; i < adv.length; i++) {
        const d = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), want = (adv[i - 1] + adv[i]) / 2 * s;
        assert.ok(Math.abs(d - want) < want * 0.01 + 0.05, `glyphs ${i - 1} and ${i} are ${d.toFixed(2)} px apart, not ${want.toFixed(2)}`);
    }
    // The collision circles are at the text, on the moved line, as in MapLibre GL JS.
    assert.ok(p.boxes.length > 1, `${p.boxes.length} circles`);
    for (const b of p.boxes) {
        const d = Math.hypot((b[0] + b[2]) / 2 - ox, (b[1] + b[3]) / 2 - oy);
        assert.ok(Math.abs(d - radius) < 0.5, `a circle is ${d.toFixed(2)} px from the center of the arc, not ${radius}`);
    }
});

// The turn of the line between the first and the last glyph, in degrees.
const turn = (p: any) => (p.curve[p.curve.length - 1] - p.curve[2]) * 180 / Math.PI;

// On a tilted map or the globe the text lies on the ground, and it is spaced along the moved line on the ground, as in MapLibre GL JS,
// where `placeGlyphAlongLine` works in the plane of the label for any pitch (#4006). Before, it was spaced along the line
// and moved across it at each glyph, so that it spanned the same piece of the line whatever its offset.
test('text on the ground of a tilted map or of the globe with text-offset is spaced along the moved line (#4006)', () => {
    for (const offset of [-2, 0, 2]) {
        const flat = turn(place(offset)), p = place(offset, 1);
        assert.ok(p.ground, 'the text lies on the ground');
        // At a pitch of 1 degree the ground is nearly the screen: the text turns with the line as on the map without tilt.
        assert.ok(Math.abs(turn(p) - flat) < 0.5, `text-offset [0, ${offset}]: the text turns by ${turn(p).toFixed(2)} degrees at pitch 1, and by ${flat.toFixed(2)} at pitch 0`);
    }
    // At a pitch of 50 degrees the text inside the bend spans more of the line than the text outside it (22.7, 17.6 and
    // 16.3 degrees on the screen; it spanned 17.6 degrees for all three before #4006).
    const [inside, middle, outside] = [-2, 0, 2].map(o => Math.abs(turn(place(o, 50))));
    assert.ok(inside > middle + 1 && middle > outside + 0.5, `the text turns by ${inside.toFixed(2)}, ${middle.toFixed(2)} and ${outside.toFixed(2)} degrees at pitch 50`);
    // On the globe without tilt the text also lies on the ground, and the small arc in the middle of the view is nearly flat.
    for (const offset of [-2, 0, 2]) {
        const flat = turn(place(offset)), p = place(offset, 0, true);
        assert.ok(p.ground, 'the text lies on the globe');
        assert.ok(Math.abs(turn(p) - flat) < 0.5, `text-offset [0, ${offset}]: the text turns by ${turn(p).toFixed(2)} degrees on the globe, and by ${flat.toFixed(2)} on the map`);
    }
});

// In a flat projection that is not conformal, a unit of the tile across the line is longer or shorter on the ground than
// along it: the moved line takes the shape of the plane, so that text-offset [0, 2] moves 16 px text by 2 em, 32 px, as on
// Mercator. (Moved by a fixed number of units of the tile, it was 40 px on a north–south line at 60° N in equirectangular,
// and 30.2 to 34.4 px in equal-earth, #4006.)
test('text on the ground of a flat projection is moved by text-offset on the ground (#4006)', () => {
    const tile = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'};
    const across = (name: string, lat: number, vertical: boolean, offset: number) => {
        const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-field': 'AAAAAAAA', 'text-size': 16, 'text-offset': [0, offset], 'text-pitch-alignment': 'map'}})!;
        const coordinates = vertical ? [[0, lat - 0.6], [0, lat + 0.6]] : [[-0.6, lat], [0.6, lat]];
        const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates}} as any), 0, 0, 0), 0, [layer], false).labels;
        const tr = new Transform();
        tr.width = 800; tr.height = 800;
        tr.globe = {...globe, ...of(name)} as any; tr.globeStops = globeStops(name);
        tr.set([0, lat], 7, 0, 0);
        const p = (placeLabels as any)(tr, renderItems(tr, [tile], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid())[0];
        assert.ok(p?.ground, `${name}: the text lies on the ground`);
        // (The circle in the middle of the text, across the line on the screen.)
        const b = p.boxes[p.boxes.length >> 1];
        return vertical ? (b[0] + b[2]) / 2 : (b[1] + b[3]) / 2;
    };
    for (const name of ['equirectangular', 'equal-earth']) for (const lat of [0, 60]) for (const vertical of [true, false]) {
        const d = Math.abs(across(name, lat, vertical, 2) - across(name, lat, vertical, 0));
        assert.ok(Math.abs(d - 32) < 0.1, `${name}, a ${vertical ? 'north–south' : 'east–west'} line at ${lat}°: the text moves ${d.toFixed(2)} px, not 32`);
    }
});
