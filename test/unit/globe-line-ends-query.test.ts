// #5566: on the globe, a query finds a line where it is drawn at its ends and at its corners: a round and a square cap, a round
// join, and the tip of a miter, also with line-offset and line-gap-width.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {circleRadius, setReach, sizeOf, tileShift, touches, typed} from '../../src/tiles/query.ts';
import {place} from '../../src/tiles/query-buildings.ts';
import {sightTouches} from '../../src/tiles/query-screen.ts';

const tests = {circleRadius, place, setReach, sizeOf, tileShift, touches, typed};
const tr = Object.assign(new EngineTransform(), {width: 400, height: 400, globe, globeStops: [0, 1]});
tr.set([0, 0], 14, 0, 0);
/** The place of a point of the screen. (At this zoom the globe is flat to less than a pixel.) */
const at = (x: number, y: number) => tr.unproject(x, y);
/** Whether a line of 30 pixels from (100, 200) to (250, 200) and up to (250, 60) is found at a point. With `ring`, it is a triangle. */
const found = (x: number, y: number, layout: object, size: object = {}, ring?: boolean) => {
    const points = [at(100, 200), at(250, 200), at(250, 60)];
    const set = {layer: 'l', radius: 15, ring: true, layout, size: {line: true, a: 30, b: 0, zoom: 14, ...size}} as any;
    return sightTouches(tr, tests, [set], {layer: 'l', properties: {k: 'round'}, geometry: ring ? {type: 'Polygon', coordinates: [[...points, points[0]]]} : {type: 'LineString', coordinates: points}} as any, [x, y, x, y]);
};

test('the ends of a line: a round cap, a square cap and none', () => {
    const round = {'line-cap': 'round'}, square = {'line-cap': 'square'};
    assert.deepEqual([[104, 200], [90, 200], [90, 210], [82, 200]].map(([x, y]) => found(x, y, round)), [true, true, true, false]);
    assert.ok(!found(87, 212, round), 'the corner of the square is outside the round cap');
    assert.deepEqual([[90, 200], [87, 212], [82, 200]].map(([x, y]) => found(x, y, square)), [true, true, false]);
    assert.deepEqual([[104, 200], [96, 200]].map(([x, y]) => found(x, y, {})), [true, false]);
    assert.ok(found(250, 50, round) && !found(250, 50, {}));
    assert.ok(found(90, 200, {'line-cap': ['get', 'k']}), 'a cap for each feature');
});

test('the corner of a line: a miter, a bevel and a round join', () => {
    // (The corner is at (250, 200): the tip of the miter is at (265, 215), the round join ends 10.6 pixels from it on each axis, and the bevel 7.5.)
    const joins = (x: number, y: number) => ['miter', 'round', 'bevel'].map(join => found(x, y, {'line-join': join}));
    assert.deepEqual(joins(263, 213), [true, false, false]);
    assert.deepEqual(joins(259, 209), [true, true, false]);
    assert.deepEqual(joins(256, 206), [true, true, true]);
    assert.deepEqual(joins(267, 217), [false, false, false]);
    assert.ok(!found(263, 213, {'line-join': 'miter', 'line-miter-limit': 1.2}), 'a miter past its limit is a bevel');
    assert.ok(found(259, 209, {'line-join': 'miter'}, {}, true));
    // (The ring of a polygon has a corner and no cap where it starts.)
    assert.ok(!found(90, 200, {'line-join': 'miter', 'line-cap': 'butt', 'line-miter-limit': 1}, {}, true) && found(90, 200, {'line-join': 'round', 'line-cap': 'butt'}, {}, true));
});

test('the corner and the ends with line-offset and line-gap-width', () => {
    // (To the right of the direction: the line goes east and then north, so it moves down and to the right, and its corner to (270, 220).)
    const offset = {a: 10, o: 20};
    assert.deepEqual([[270, 220], [273, 223], [277, 227], [250, 200]].map(([x, y]) => found(x, y, {'line-join': 'miter'}, offset)), [true, true, false, false]);
    assert.ok(found(97, 220, {'line-cap': 'round'}, offset) && !found(97, 200, {'line-cap': 'round'}, offset));
    assert.ok(found(263, 213, {'line-join': 'miter'}, {a: 10, b: 10}) && !found(267, 217, {'line-join': 'miter'}, {a: 10, b: 10}));
});
