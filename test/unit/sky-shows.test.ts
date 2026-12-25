// The load of a map waits for the parts `sky` and `space` only when its view shows the sky or space (#5253). `skyShows` looks at
// the corners of the screen. Here its answer is compared with the pixels that the shaders of src/engine/sky.ts and
// src/geo/space.ts do not discard, for views of each kind: the answer must never be false when a pixel is drawn.
import {test} from 'node:test';
import assert from 'node:assert/strict';
const {skyShows} = await import('../../src/engine/engine.ts');
const {globeStops} = await import('../../src/geo/geo.ts');
const {EngineTransform} = await import('../../src/geo/engine-transform.ts');
const globe = await import('../../src/geo/globe.ts');

type View = {size: [number, number]; type?: string; zoom: number; center?: [number, number]; bearing?: number; pitch?: number; roll?: number; padding?: [number, number, number, number]; fov?: number};
function make(v: View) {
    const tr = new EngineTransform();
    [tr.width, tr.height] = v.size;
    tr.maxPitch = 180;
    if (v.fov) tr.fov = v.fov * Math.PI / 180;
    if (v.padding) tr.padding = v.padding;
    if (v.type && v.type !== 'mercator') { tr.globe = globe; tr.globeStops = globeStops(v.type); }
    tr.set(v.center ?? [0, 0], v.zoom, v.bearing ?? 0, v.pitch ?? 0);
    tr.roll = v.roll ?? 0;
    const t = tr.globeness;
    return {tr, g: t ? {t, cam: globe.frame(tr).cam, rays: globe.rays(tr)} as any : undefined};
}

/** Whether the shader of the sky or of space draws the screen pixel x, y (the conditions of `discard`). */
function drawn({tr, g}: ReturnType<typeof make>, x: number, y: number) {
    const r = tr.roll * Math.PI / 180, flat = (tr.cx - x) * Math.sin(r) + (tr.cy - y) * Math.cos(r) - tr.horizon();
    if (!g) return flat > 0;
    const q = [0, 1, 2].map(k => g.rays[k] * x + g.rays[k + 3] * y + g.rays[k + 6]), l = Math.hypot(...q), d = Math.hypot(...g.cam);
    const c = -(q[0] * g.cam[0] + q[1] * g.cam[1] + q[2] * g.cam[2]) / l, e = 1 - 2 * Math.sqrt(Math.max(d * d - 1, 0)) / tr.cameraDistance;
    const space = !(c > 0 && d * d - c * c < (e > 0 ? e * e : 0));
    const past = (Math.acos(Math.max(-1, Math.min(1, c / d))) - Math.asin(Math.min(1 / d, 1))) * tr.cameraDistance + 1;
    return space || flat * (1 - g.t) + past * g.t > 0;
}

test('skyShows: each view that draws a pixel of the sky or of space counts as one that shows it', () => {
    let seed = 5253;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)];
    const count = {shown: 0, hidden: 0, early: 0};
    for (let n = 0; n < 6000; n++) {
        const size = pick<[number, number]>([[800, 600], [390, 700], [100, 1200], [1200, 100], [2400, 400], [3000, 100]]), type = pick(['mercator', 'globe', 'globe', 'vertical-perspective']);
        const view: View = {size, type, zoom: type === 'globe' && rnd() < 0.3 ? 11 + rnd() : rnd() * 18, center: [rnd() * 360 - 180, rnd() * 160 - 80], bearing: pick([0, rnd() * 360]),
            pitch: pick([0, rnd() * 60, rnd() * 85, rnd() * 180]), roll: pick([0, 0, rnd() * 360]), fov: pick([undefined, 1 + rnd() * 140]),
            padding: pick([undefined, [rnd() * size[1] * 1.5, 0, 0, rnd() * size[0] * 1.5], [0, rnd() * size[0], rnd() * size[1], 0]])};
        const m = make(view), shows = skyShows(m.tr, m.g);
        let pixels = 0;
        for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) if (drawn(m, size[0] * i / 24, size[1] * j / 24)) pixels++;
        assert.ok(shows || !pixels, `${pixels} of 625 points draw the sky or space, and skyShows is false: ${JSON.stringify(view)}`);
        count[!shows ? 'hidden' : pixels ? 'shown' : 'early']++;
    }
    // (Both answers are common, and few views count as shown with no pixel: those at the edge, and some during the change to the globe.)
    assert.ok(count.shown > 1000 && count.hidden > 1000 && count.early < 120, JSON.stringify(count));
});

test('skyShows: a view that the ground or the globe fills shows no sky, also when it is very wide', () => {
    const shows = (v: View) => { const m = make(v); return skyShows(m.tr, m.g); };
    for (const type of ['mercator', 'globe', 'vertical-perspective']) for (const size of [[800, 600], [390, 700], [2400, 400]] as [number, number][])
        assert.equal(shows({size, type, zoom: 9}), false, `${type} ${size}`);
    assert.equal(shows({size: [2400, 400], type: 'globe', zoom: 7}), false);
    assert.equal(shows({size: [2400, 400], type: 'globe', zoom: 6}), true);
    assert.equal(shows({size: [800, 600], type: 'globe', zoom: 1}), true);
    assert.equal(shows({size: [3000, 100], type: 'globe', zoom: 5}), true);
    for (const type of ['mercator', 'globe']) {
        assert.equal(shows({size: [800, 600], type, zoom: 14, pitch: 60}), false, type);
        assert.equal(shows({size: [800, 600], type, zoom: 14, pitch: 80}), true, type);
    }
    // The roll turns the horizon into a corner, and the padding moves it into the view.
    assert.equal(shows({size: [1200, 300], zoom: 14, pitch: 65}), false);
    assert.equal(shows({size: [1200, 300], zoom: 14, pitch: 65, roll: 40}), true);
    assert.equal(shows({size: [1200, 300], zoom: 14, pitch: 65, padding: [250, 0, 0, 0]}), true);
});
