// A fit of a box in the flat projections of reproject.ts is that of the box as the map draws it, and not that of the
// box in Mercator (#2776): the edges of the box reach the padded edges of the view and stay inside. On the globe the fit
// is that of MapLibre GL JS 6.23.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fitBox, flatY, globeStops} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';

const W = 1000, H = 640;
const transform = (name: string) => {
    const tr = new Transform();
    tr.width = W; tr.height = H; tr.globeStops = globeStops(name);
    // (A map sets `flat` with the stops, and `constrain` then keeps the view on the world: #2815.)
    if (name !== 'globe') tr.flat = name;
    tr.globe = (name === 'globe' ? globe : of(name)) as unknown as Transform['globe'];
    return tr;
};

/** The screen box [left, top, right, bottom] of points along the edges of the box, with the map at the fit. */
function drawn(tr: Transform, [w, s, e, n]: number[], fit: ReturnType<typeof fitBox>, bearing: number) {
    tr.set([fit.center.lng, fit.center.lat], fit.zoom, bearing, 0, 0);
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k <= 40; k++) for (const [a, b] of [[w + (e - w) * k / 40, n], [w + (e - w) * k / 40, s], [w, s + (n - s) * k / 40], [e, s + (n - s) * k / 40]]) {
        const [x, y] = tr.project(a, b);
        box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
    }
    return box;
}

for (const name of ['equal-earth', 'equirectangular']) {
    test(`fit ${name}: the box fits inside the padding and reaches it`, () => {
        for (const [box, pad, bearing] of [
            [[100, -50, 150, -10], [20, 20, 20, 20], 0],
            [[100, -50, 150, -10], [60, 10, 30, 200], 0],
            [[-20, 30, 40, 70], [20, 20, 20, 20], 30],
            [[170, -40, -160, 10], [20, 20, 20, 20], 0],
        ] as [number[], number[], number][]) {
            const tr = transform(name), fit = tr.globe!.fit(tr, box, fitBox(box, W, H, pad, pad, 22, bearing, [0, 0], tr.proj), pad, pad, 22, bearing);
            const [l, t, r, b] = drawn(tr, box[2] < box[0] ? [box[0], box[1], box[2] + 360, box[3]] : box, fit, bearing);
            const at = `${name}, ${box} with padding ${pad} at bearing ${bearing}: the box is drawn at ${[l, t, r, b].map(v => v.toFixed(1))}`;
            // A fit whose view would show past the top or the bottom of the world moves until the edge of the world is at
            // the edge of the view, with the zoom of the fit, as a fit on Mercator moves. The box is then in the view. (It
            // can be a little smaller than the area: the scale of the plane follows the latitude of the center.)
            if (Math.abs(tr.lat - fit.center.lat) > 1e-9) {
                const radius = tr.worldSize / (2 * Math.PI * Math.cos(tr.lat * Math.PI / 180));
                assert.ok(Math.abs(Math.abs(flatY(name, tr.lat)) + H / 2 / radius - flatY(name, 90)) < 1e-6 && Math.abs(tr.zoom - fit.zoom) < 1e-9, at);
                assert.ok(l >= -2 && t >= -2 && r <= W + 2 && b <= H + 2, at);
                continue;
            }
            assert.ok(l >= pad[3] - 2 && t >= pad[0] - 2 && r <= W - pad[1] + 2 && b <= H - pad[2] + 2, at);
            // (It fills the area in one direction, and is in the middle of it.)
            assert.ok(Math.abs(r - l - (W - pad[1] - pad[3])) < 2 || Math.abs(b - t - (H - pad[0] - pad[2])) < 2, at);
            assert.ok(Math.abs(l - pad[3] - (W - pad[1] - r)) < 2 && Math.abs(t - pad[0] - (H - pad[2] - b)) < 2, at);
        }
    });
}

test('fit globe: the center and the zoom are those of MapLibre GL JS 6.23 (#5895)', () => {
    // (The numbers of `cameraForBoxAndBearing` of MapLibre GL JS 6.23.1 on a map of 1000 x 640 pixels. `own` is the padding of the map.
    // The fit was that of 6.17, which kept the center of the fit in Mercator: the box of 340 degrees ended at 32.1, 1.76 in a map of 400 x 400.)
    const none = [0, 0, 0, 0];
    for (const [box, pad, bearing, [lng, lat, zoom], own = none, offset = [0, 0]] of [
        [[100, -50, 150, -10], [20, 20, 20, 20], 0, [125, -30.4934, 3.2636]],
        [[100, -50, 150, -10], [60, 10, 30, 200], 0, [115.3461, -29.5779, 3.1189]],
        [[-20, 30, 40, 70], [20, 20, 20, 20], 30, [18.1641, 48.2554, 2.7164]],
        [[-120, -60, 120, 60], [20, 20, 20, 20], 0, [0, 0, 2.3749]],
        [[-10, 50, 30, 70], [50, 50, 50, 50], 0, [10, 60.4618, 3.2069]],
        [[60, -10, 90, 30], [0, 300, 0, 0], 0, [85.1698, 10.0012, 3.5867]],
        [[170, -40, -160, 10], [20, 20, 20, 20], -135, [-175, -13.4249, 3.0923]],
        [[-170, 10, 170, 50], none, 0, [0, 68.9469, 0.9879]],
        [[-100, 20, -33, 60], none, 60, [-73.4735, 39.6593, 2.7312]],
        [[-10, 50, 30, 70], [10, 10, 10, 10], 45, [4.6147, 56.9035, 2.9477], [0, 200, 0, 50], [40, -30]],
        [[5, 45, 5.5, 45.4], [20, 20, 20, 20], 0, [5.25, 45.2001, 9.5377]],
    ] as [number[], number[], number, number[], number[]?, [number, number]?][]) {
        const tr = transform('globe'), all = pad.map((v, i) => v + own[i]);
        tr.padding = own as Transform['padding'];
        tr.set([0, 0], 1, 0, 0, 0);
        const fit = tr.globe!.fit(tr, box, fitBox(box, W, H, all, pad, 22, bearing, offset, tr.proj), all, pad, 22, bearing, offset), {center} = fit;
        assert.ok(Math.abs(center.lng - lng) < 1e-3 && Math.abs(center.lat - lat) < 1e-3 && Math.abs(fit.zoom - zoom) < 1e-3,
            `${box} with padding ${pad} at bearing ${bearing}: ${center.lng.toFixed(4)}, ${center.lat.toFixed(4)}, ${fit.zoom.toFixed(4)}, MapLibre GL JS ${lng}, ${lat}, ${zoom}`);
        assert.deepEqual([tr.lng, tr.lat, tr.zoom], [0, 0, 1], 'the view of the map does not change');
    }
});
