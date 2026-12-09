// #679, #479, #3650: the inertia after a rotate drag and a pan agrees with HandlerInertia of MapLibre GL JS 6.21
// (node_modules/maplibre-gl/dist/maplibre-gl-dev.mjs) on the same recorded samples.
import test from 'node:test';
import assert from 'node:assert/strict';
import {addTurnSample, inertiaSpan, turnInertia} from '../../src/geo/geo.ts';

// MapLibre GL JS: the entries of the last 60 ms (at least the last two), the deltas after the first entry, the time
// from the first entry to the release, then calculateEasing with linearity 0.3 and deceleration 1000 for the pitch, and
// calculateFriction (half-life 140 ms, 60 to 1200 degrees per second, stop at 1) for the bearing.
function maplibre(entries: {t: number; b: number; p: number}[], now: number) {
    let i = Math.max(0, entries.length - 2);
    while (i > 0 && entries[i - 1].t >= now - 60) i--;
    const e = entries.slice(i), ms = now - e[0].t;
    const ease = (amount: number, max: number) => {
        const speed = Math.min(max, Math.max(-max, amount * 0.3 / (ms / 1000))), s = Math.abs(speed) / (1000 * 0.3);
        return {duration: s * 1000, amount: speed * s / 2};
    };
    const friction = (amount: number) => {
        const speed = Math.min(1200, Math.max(-1200, amount / (ms / 1000)));
        if (Math.abs(speed) < 60) return {duration: 0, amount: 0};
        const duration = 140 * Math.log2(Math.abs(speed)), total = 1 - Math.pow(2, -duration / 140);
        return {duration, amount: speed * 0.14 / Math.LN2 * total};
    };
    const b = friction(e.slice(1).reduce((a, x) => a + x.b, 0)), p = ease(e.slice(1).reduce((a, x) => a + x.p, 0), 90);
    return {bearing: Math.min(179, Math.max(-179, b.amount)), pitch: p.amount, duration: Math.max(b.duration, p.duration)};
}

test('turnInertia gives the turn, tilt and duration of MapLibre GL JS 6.21 for the same samples (#679, #3650)', () => {
    const cases = [
        {moves: Array.from({length: 10}, (_, k) => ({t: k * 17, b: 8, p: 0})), now: 9 * 17 + 4},
        {moves: Array.from({length: 6}, (_, k) => ({t: k * 30, b: -5, p: 2})), now: 5 * 30 + 20},
        {moves: [{t: 0, b: 40, p: 0}, {t: 100, b: 40, p: -10}], now: 140},
        {moves: Array.from({length: 8}, (_, k) => ({t: k * 16, b: 30, p: 10})), now: 7 * 16 + 1},
        // (A turn slower than 60 degrees per second has no bearing inertia, and the pitch goes on alone.)
        {moves: Array.from({length: 6}, (_, k) => ({t: k * 16, b: 0.5, p: 3})), now: 5 * 16 + 2},
    ];
    for (const {moves, now} of cases) {
        let x = 0, y = 0;
        const samples = moves.map(m => ({t: m.t, x: x += m.b, y: y += m.p}));
        const ours = turnInertia(samples, now)!, ml = maplibre(moves, now);
        for (const k of ['bearing', 'pitch', 'duration'] as const) assert.ok(Math.abs(ours[k] - ml[k]) < 1e-9, `${k}: ${ours[k]} against ${ml[k]} (${JSON.stringify(moves[0])})`);
    }
    // The issue's numbers: a turn of 30 degrees in 60 ms goes on by about 100.8 degrees over about 1255 ms, and the easing
    // follows the friction (half of the speed is gone after 140 ms).
    const spin = turnInertia([{t: 0, x: 0, y: 0}, {t: 30, x: 15, y: 0}, {t: 60, x: 30, y: 0}], 60)!;
    assert.ok(Math.abs(spin.bearing - 100.8) < 0.1 && Math.abs(spin.duration - 1255) < 1, `${spin.bearing} over ${spin.duration} ms`);
    assert.ok(spin.easing && Math.abs(spin.easing(0) - 0) < 1e-9 && Math.abs(spin.easing(1) - 1) < 1e-9);
    assert.ok(Math.abs(spin.easing(140 / spin.duration) - 0.5 / (1 - 1 / 500)) < 1e-9);
    assert.equal(turnInertia([{t: 0, x: 5, y: 0}], 10), undefined);
    assert.equal(turnInertia([{t: 0, x: 5, y: 0}, {t: 16, x: 5, y: 0}], 20), undefined);
});

test('moves that are always less than 16 ms apart leave one sample for each 16 ms and give inertia (#939)', () => {
    const samples: {t: number; x: number; y: number; w?: number}[] = [];
    for (let k = 0; k <= 10; k++) addTurnSample(samples, {t: k * 12, x: k * 8, y: 0});
    assert.deepEqual(samples.map(s => s.t), [12, 36, 60, 84, 108, 120]);
    assert.ok(turnInertia(samples, 125)!.bearing > 3);
    const fast: typeof samples = [];
    for (let k = 0; k <= 8; k++) addTurnSample(fast, {t: k * 4, x: k, y: 0});
    assert.deepEqual(fast.map(s => s.t), [12, 28, 32]);
});

test('a rotate drag that holds still for more than 160 ms before the release gives no inertia, as in MapLibre GL JS (#939)', () => {
    assert.equal(turnInertia([{t: 0, x: 0, y: 0}, {t: 16, x: 8, y: 0}], 266), undefined);
});

test('the inertia of a pan is measured between the samples that MapLibre GL JS takes (#479)', () => {
    const at = (t: number, x: number) => ({t, x, y: 0});
    // Moves more than 60 ms apart: the last two samples, over the time from the last but one to the release.
    assert.deepEqual(inertiaSpan([at(0, 0), at(80, 20), at(160, 40)], 170), [at(80, 20), at(160, 40)]);
    // Moves in each frame: the first sample of the last 60 ms.
    assert.deepEqual(inertiaSpan([0, 16, 32, 48, 64, 80].map(t => at(t, t)), 84)[0], at(32, 32));
    // Samples older than 160 ms do not count.
    assert.deepEqual(inertiaSpan([at(0, 0), at(16, 8)], 200), []);
});
