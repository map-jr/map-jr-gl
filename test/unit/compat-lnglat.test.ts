// The compat `LngLat` and `LngLatBounds` give the results of MapLibre GL JS 5 (#4264).
import {test} from 'node:test';
import assert from 'node:assert/strict';

const g = globalThis as any;
g.__DEV__ = false; g.__VERSION__ = 'test';
const {LngLat, LngLatBounds} = await import('../../src/maplibre-compat.ts') as any;

test('wrap() keeps 180 and turns -180 into 180', () => {
    assert.equal(new LngLat(180, 0).wrap().lng, 180);
    assert.equal(new LngLat(-180, 0).wrap().lng, 180);
    assert.equal(new LngLat(540, 0).wrap().lng, 180);
    assert.equal(new LngLat(190, 0).wrap().lng, -170);
    assert.equal(new LngLat(-190, 5).wrap().lng, 170);
});

test('convert() makes numbers of strings and throws for invalid input with a message', () => {
    assert.deepEqual(LngLat.convert(['1', '2']).toArray(), [1, 2]);
    assert.deepEqual(LngLat.convert({lon: '3', lat: '4'}).toArray(), [3, 4]);
    assert.throws(() => new LngLat(NaN, 0), /^Error: \[map-jr-gl\] E4264 new LngLat/);
    assert.throws(() => new LngLat(0, 91), /\[map-jr-gl\] E14264.*between -90 and 90/);
    assert.throws(() => LngLat.convert([5]), /\[map-jr-gl\] E24264 LngLat\.convert\(\)/);
    assert.throws(() => LngLat.convert(null), /\[map-jr-gl\] E24264 LngLat\.convert\(\)/);
});

test('LngLatBounds.convert(null) and extend(null) do not throw', () => {
    assert.equal(LngLatBounds.convert(null), null);
    assert.equal(LngLatBounds.convert(undefined), undefined);
    const b = new LngLatBounds([0, 0], [1, 1]);
    assert.equal(b.extend(null), b);
    assert.equal(b.extend({} as any), b);
    assert.deepEqual(b.toArray(), [[0, 0], [1, 1]]);
    b.extend([[2, 2], [3, 3]]).extend([-1, -1]);
    assert.deepEqual(b.toArray(), [[-1, -1], [3, 3]]);
});

test('setSouthWest() and setNorthEast() copy the position', () => {
    const p = new LngLat(1, 2), q = new LngLat(3, 4), b = new LngLatBounds();
    b.setSouthWest(p).setNorthEast(q);
    assert.notEqual(b.getSouthWest(), p);
    assert.notEqual(b.getNorthEast(), q);
    p.lng = 50;
    assert.equal(b.getWest(), 1);
});

test('fromLngLat, adjustAntiMeridian and intersects', () => {
    const f = LngLatBounds.fromLngLat(new LngLat(10, 0), 1000);
    assert.ok(Math.abs(f.getNorth() - 360 * 1000 / 40075017) < 1e-12);
    assert.equal(LngLatBounds.fromLngLat(new LngLat(3, 4)).getWest(), 3);
    const a = new LngLatBounds([170, 0], [-170, 10]).adjustAntiMeridian();
    assert.deepEqual(a.toArray(), [[170, 0], [190, 10]]);
    const plain = new LngLatBounds([0, 0], [10, 10]);
    assert.notEqual(plain.adjustAntiMeridian(), plain);
    assert.equal(plain.intersects([[5, 5], [20, 20]]), true);
    assert.equal(plain.intersects([[11, 5], [20, 20]]), false);
    assert.equal(plain.intersects([[0, 11], [5, 20]]), false);
    assert.equal(new LngLatBounds([170, 0], [-170, 10]).intersects([[175, 1], [178, 2]]), true);
    assert.equal(new LngLatBounds([170, 0], [-170, 10]).intersects([[0, 1], [10, 2]]), false);
    assert.equal(new LngLatBounds([-180, -10], [180, 10]).intersects([[0, 1], [10, 2]]), true);
});

// The numbers are those of `distanceTo` of MapLibre GL JS 6.23.1.
test('distanceTo gives a number for opposite points and keeps a distance below a meter (#5195)', () => {
    for (const [from, to, meters] of [
        [[0, 0], [180, 0], 20015114.442035925],
        [[-180, -82], [0, 82], 20015114.442035925],
        [[-74, 40.7], [-73.999999, 40.7], 0.08430080812845507],
        [[-74.006, 40.7128], [139.6917, 35.6895], 10848822.982691439],
    ] as [[number, number], [number, number], number][]) {
        const got = new LngLat(...from).distanceTo(to);
        assert.ok(Math.abs(got - meters) <= meters * 1e-9, `${from} to ${to}: ${got}`);
    }
});
