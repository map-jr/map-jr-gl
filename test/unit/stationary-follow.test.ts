import {test} from 'node:test';
import assert from 'node:assert/strict';
import {animate, followLive} from '../../src/engine/animate.ts';

function follow(lng: number, lat: number) {
    const engine = {clock: () => 0, layers: [], repaint() {}};
    const tr = {lng, lat, constrain() {}} as Parameters<typeof followLive>[1];
    function point(x: number, y: number) {
        animate.call(engine, {type: 'live', source: 'car', glide: 1000, data: {
            type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: [x, y]}
        }});
    }
    point(lng, lat);
    animate.call(engine, {type: 'follow', source: 'car', id: 1});
    return {point, center(ms: number) {
        followLive.call(engine, ms, tr);
        return [tr.lng, tr.lat];
    }};
}

test('following a point already at the center leaves the camera exactly at rest (#4646)', () => {
    const car = follow(10, 40);
    assert.deepEqual(car.center(0), [10, 40]);
    car.point(10, 40);
    assert.deepEqual(car.center(500), [10, 40]);
    assert.deepEqual(car.center(1000), [10, 40]);
});

test('a follow crosses the antimeridian by the shorter path in both directions', () => {
    for (const sign of [-1, 1]) {
        const car = follow(sign * 179, 40);
        car.point(-sign * 179, 40);
        assert.ok(Math.abs(car.center(500)[0] - sign * 180) < 1e-10);
        assert.ok(Math.abs(car.center(1000)[0] - sign * 181) < 1e-10);
    }
});
