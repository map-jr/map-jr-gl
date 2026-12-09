// #2650, #3650: the inertia after a pinch agrees with HandlerInertia._onMoveEnd of MapLibre GL JS 6.21 on the same recorded
// samples: the zoom and the bearing go on in one ease around the center of the fingers, which leaves out the pan, and
// the ease lasts as long as the longest axis would, the pan included.
import test from 'node:test';
import assert from 'node:assert/strict';
import {pinchInertia} from '../../src/geo/geo.ts';

type Entry = {t: number; z: number; b: number; x: number; y: number};
// MapLibre GL JS: calculateEasing with linearity 0.3 for the pan and the zoom, calculateFriction for the bearing (half-life
// 140 ms, 60 to 1200 degrees per second); the duration of the ease is the longest (extendDuration).
function maplibre(entries: Entry[], now: number) {
    let i = Math.max(0, entries.length - 2);
    while (i > 0 && entries[i - 1].t >= now - 60) i--;
    const e = entries.slice(i), ms = now - e[0].t, sum = (k: keyof Entry) => e.slice(1).reduce((a, x) => a + x[k], 0);
    const ease = (amount: number, max: number, deceleration: number) => {
        const speed = Math.min(max, Math.max(-max, amount * 0.3 / (ms / 1000))), s = Math.abs(speed) / (deceleration * 0.3);
        return {duration: s * 1000, amount: speed * s / 2};
    };
    const friction = (amount: number) => {
        const speed = Math.min(1200, Math.max(-1200, amount / (ms / 1000)));
        if (Math.abs(speed) < 60) return {duration: 0, amount: 0};
        const duration = 140 * Math.log2(Math.abs(speed));
        return {duration, amount: speed * 0.14 / Math.LN2 * (1 - Math.pow(2, -duration / 140))};
    };
    const pan = ease(Math.hypot(sum('x'), sum('y')), 1400, 2500), z = ease(sum('z'), 1400, 20), b = friction(sum('b'));
    return {zoom: z.amount, bearing: Math.min(179, Math.max(-179, b.amount)), duration: Math.max(pan.duration, z.amount ? z.duration : 0, b.amount ? b.duration : 0)};
}

test('pinchInertia gives the zoom, the bearing and the duration of MapLibre GL JS for the same samples (#2650)', () => {
    const cases = [
        {moves: Array.from({length: 10}, (_, k) => ({t: k * 17, z: 0.1, b: 0, x: 0, y: 0})), now: 9 * 17 + 4},
        {moves: Array.from({length: 10}, (_, k) => ({t: k * 17, z: 0, b: -3, x: 0, y: 0})), now: 9 * 17 + 4},
        {moves: Array.from({length: 6}, (_, k) => ({t: k * 30, z: -0.05, b: 2, x: 0, y: 0})), now: 5 * 30 + 20},
        // (A small zoom and turn with a fast pan: the pan gives the duration.)
        {moves: Array.from({length: 8}, (_, k) => ({t: k * 16, z: 0.001, b: 0.2, x: 12, y: -5})), now: 7 * 16 + 2},
        {moves: [{t: 0, z: 0.4, b: 10, x: 3, y: 3}, {t: 100, z: 0.3, b: 5, x: 3, y: 3}], now: 140},
    ];
    for (const {moves, now} of cases) {
        let z = 4, b = 10, x = 200, y = 200;
        const samples = moves.map(m => ({t: m.t, x: z += m.z, y: b += m.b})), pan = moves.map(m => ({t: m.t, x: x += m.x, y: y += m.y}));
        const ours = pinchInertia(samples, pan, now)!, ml = maplibre(moves, now);
        for (const k of ['zoom', 'bearing', 'duration'] as const) assert.ok(Math.abs(ours[k] - ml[k]) < 1e-9, `${k}: ${ours[k]} against ${ml[k]} (${JSON.stringify(moves[0])})`);
    }
    // (A pinch whose zoom and bearing stand still before the release goes on with the pan inertia of a drag only.)
    assert.equal(pinchInertia([{t: 0, x: 5, y: 0}, {t: 16, x: 5, y: 0}], [{t: 0, x: 0, y: 0}, {t: 16, x: 20, y: 0}], 20), undefined);
    assert.equal(pinchInertia([{t: 0, x: 5, y: 0}], [], 10), undefined);
    assert.equal(pinchInertia([{t: 0, x: 5, y: 0}, {t: 16, x: 5.1, y: 3}], [], 266), undefined);
});
