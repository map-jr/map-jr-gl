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

/** Whether a line of 6 pixels with the offset `o` through `points` of the screen is found at a point. With `heights`, it is a line of a source with `heightMode: 'absolute'`. */
const drawn = (points: number[][], o: number, x: number, y: number, heights?: number[], layout: object = {}, a = 6) => {
    const set = {layer: 'l', radius: a / 2, ring: true, layout, size: {line: true, a, b: 0, o, zoom: 14}} as any;
    return sightTouches(tr, tests, [set], {layer: 'l', properties: {}, geometry: {type: 'LineString', coordinates: points.map(([x, y]) => at(x, y))}, heights} as any, [x, y, x, y], undefined, undefined, heights && 'absolute');
};

test('a line that goes back the way it came, with line-offset, is found on both sides and not between them', () => {
    // (Out and back at y = 200: the offset is to the right of each direction, so the strokes are at 220 and 180.)
    for (const back of [200, 200.4, 201]) for (const x of [80, 200, 330]) assert.deepEqual([180, 190, 200, 210, 220].map(y => drawn([[50, 200], [350, 200], [50, back]], 20, x, y)), [true, false, false, false, true], `${back} ${x}`);
});

test('a raised line with line-offset and a sharp corner is found at its height', () => {
    // At 200 m the ground is seen larger by k from the center of the map, (200, 200). The stop 15 pixels from the corner has the height of the corner.
    const line = [[110, 330], [100, 100], [190, 330]], k = tr.cameraDistance / (tr.cameraDistance - 200 * tr.worldSize / 40075016.7);
    const middle = (y: number, heights?: number[]) => { const xs = Array.from({length: 600}, (_, i) => i / 4 + 20).filter(x => drawn(line, -10, x, y, heights)), end = xs.findIndex((x, i) => xs[i + 1] - x > 1); return (xs[0] + xs[end < 0 ? xs.length - 1 : end]) / 2; };
    for (const y of [140, 200, 260]) assert.ok(Math.abs((middle(200 + (y - 200) * k, [200, 200, 200]) - 200) / k + 200 - middle(y)) < 1, `y ${y}`);
    // (With the end on the ground, the line goes from the corner in the air to the place of its end.)
    const corner = 200 + (130 - 200) * k;
    assert.ok(Math.abs(middle(corner, [0, 200, 200]) - middle(corner, [200, 200, 200])) < 1.5);
});

test('the tip of a miter is found up to line-miter-limit', () => {
    // (30 pixels wide, with half of the turn at 68 degrees: the tip is 40.5 pixels above the corner.)
    const line = [[100, 350], [200, 110], [300, 350]], tip = (y: number, limit: number) => drawn(line, 0, 200, y, undefined, {'line-miter-limit': limit}, 30);
    assert.deepEqual([[75, 10], [66, 10], [75, 2]].map(([y, limit]) => tip(y, limit)), [true, false, false]);
});
