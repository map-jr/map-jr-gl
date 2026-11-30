// A fit of a box on a globe and in the flat projections of reproject.ts is that of the box as the map draws it, and
// not that of the box in Mercator (#2776): the edges of the box reach the padded edges of the view and stay inside.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform, fitBox, fitDrawn, globeStops} from '../../src/geo.ts';
import * as globe from '../../src/globe.ts';
import {of} from '../../src/reproject.ts';

const W = 1000, H = 640;
const transform = (name: string) => {
    const tr = new Transform();
    tr.width = W; tr.height = H; tr.globeStops = globeStops(name);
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

for (const name of ['equal-earth', 'equirectangular', 'globe']) {
    test(`fit ${name}: the box fits inside the padding and reaches it`, () => {
        for (const [box, pad, bearing] of [
            [[100, -50, 150, -10], [20, 20, 20, 20], 0],
            [[100, -50, 150, -10], [60, 10, 30, 200], 0],
            [[-20, 30, 40, 70], [20, 20, 20, 20], 30],
            [[170, -40, -160, 10], [20, 20, 20, 20], 0],
        ] as [number[], number[], number][]) {
            const tr = transform(name), fit = fitDrawn(tr, box, fitBox(box, W, H, pad, pad, 22, bearing, [0, 0], tr.proj), pad, pad, 22, bearing, [0, 0], name !== 'globe');
            const [l, t, r, b] = drawn(tr, box[2] < box[0] ? [box[0], box[1], box[2] + 360, box[3]] : box, fit, bearing);
            const at = `${name}, ${box} with padding ${pad} at bearing ${bearing}: the box is drawn at ${[l, t, r, b].map(v => v.toFixed(1))}`;
            assert.ok(l >= pad[3] - 2 && t >= pad[0] - 2 && r <= W - pad[1] + 2 && b <= H - pad[2] + 2, at);
            // (It reaches one edge of the area. In a flat projection it fills the area in one direction, and is in the middle of it.)
            assert.ok(Math.min(l - pad[3], t - pad[0], W - pad[1] - r, H - pad[2] - b) < 2, at);
            if (name === 'globe') continue;
            assert.ok(Math.abs(r - l - (W - pad[1] - pad[3])) < 2 || Math.abs(b - t - (H - pad[0] - pad[2])) < 2, at);
            assert.ok(Math.abs(l - pad[3] - (W - pad[1] - r)) < 2 && Math.abs(t - pad[0] - (H - pad[2] - b)) < 2, at);
        }
    });
}
