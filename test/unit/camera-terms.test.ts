import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform} from '../../src/geo/engine-transform.ts';
import {IDENTITY, FOV, mercX, mercY} from '../../src/geo/geo.ts';

// A camera keeps the values that depend only on its fields between two projected points (#5068). They have to follow
// each field, and a copy of the camera must not get those of the other.

const start = {width: 800, height: 600, lng: -73.98, lat: 40.75, zoom: 15.6, bearing: 30, pitch: 60};
const camera = (o = {}) => Object.assign(new EngineTransform(), start, o);
const id = {z: 14, x: 4825, y: 6157, w: 0, key: '14/4825/6157'};
const seen = (t: EngineTransform) => [t.projectTile(id, 100, 3000), t.projectTile(id, 4000, 5, 12), t.mx, t.my, t.worldSize, t.cameraDistance, t.pixelsPerMetre, t.project(-73.97, 40.76), t.unproject(10, 500)];

test('a camera that has projected points follows each of its fields', () => {
    const changes: Partial<EngineTransform>[] = [{width: 500}, {height: 700}, {lng: -73.97}, {lat: 40.76}, {zoom: 15.7}, {bearing: -20}, {pitch: 0}, {pitch: 45}, {roll: 10}, {fov: FOV / 2}, {elevation: 30}, {padding: [0, 100, 20, 0]}, {proj: IDENTITY}];
    const t = camera(), all = {};
    let last = seen(t);
    for (const c of changes) {
        Object.assign(t, c); Object.assign(all, c);
        const now = seen(t);
        assert.deepEqual(now, seen(camera(all)), JSON.stringify(Object.keys(c)));
        assert.notDeepEqual(now, last, JSON.stringify(Object.keys(c)));
        last = now;
    }
});

test('a copy of a camera that has projected points is a camera of its own', () => {
    const a = camera(), before = seen(a), b = Object.assign(new EngineTransform(), a);
    b.zoom = 12; b.bearing = 0;
    assert.deepEqual(seen(b), seen(camera({zoom: 12, bearing: 0})));
    assert.deepEqual(seen(a), before);
});

test('a camera projects a point with the formulas of the camera model', () => {
    // (Written out here, so that the test does not read the values that the camera keeps.)
    const t = camera(), R = Math.PI / 180, ws = 512 * 2 ** 15.6, n = 2 ** 14, x = (id.x + 100 / 4096) / n, y = (id.y + 3000 / 4096) / n;
    const dx = (x - mercX(start.lng)) * ws, dy = (y - mercY(start.lat)) * ws, c = Math.cos(-30 * R), s = Math.sin(-30 * R), d = 0.5 / Math.tan(FOV / 2) * 600;
    const rx = c * dx - s * dy, ry = s * dx + c * dy, depth = d - ry * Math.sin(60 * R);
    const [px, py, pd] = t.projectTile(id, 100, 3000);
    assert.ok(Math.abs(px - (rx * d / depth + 400)) < 1e-6 && Math.abs(py - (ry * Math.cos(60 * R) * d / depth + 300)) < 1e-6 && Math.abs(pd - depth) < 1e-6, `${px} ${py} ${pd}`);
});
