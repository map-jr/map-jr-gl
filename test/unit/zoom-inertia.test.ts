// #2606: the inertia after a pinch agrees with HandlerInertia of MapLibre GL JS 6.17 (calculateEasing with
// linearity 0.3, deceleration 20 and maximum speed 1400 for the zoom) on the same recorded samples.
import test from 'node:test';
import assert from 'node:assert/strict';
import {zoomInertia} from '../../src/geo/geo.ts';

function maplibre(entries: {t: number; z: number}[], now: number) {
    let i = Math.max(0, entries.length - 2);
    while (i > 0 && entries[i - 1].t >= now - 60) i--;
    const e = entries.slice(i), ms = now - e[0].t;
    const speed = Math.min(1400, Math.max(-1400, e.slice(1).reduce((a, x) => a + x.z, 0) * 0.3 / (ms / 1000))), s = Math.abs(speed) / (20 * 0.3);
    return {zoom: speed * s / 2, duration: s * 1000};
}

test('zoomInertia gives the zoom and the duration of MapLibre GL JS for the same samples (#2606)', () => {
    const cases = [
        {moves: Array.from({length: 10}, (_, k) => ({t: k * 17, z: 0.1})), now: 9 * 17 + 4},
        {moves: Array.from({length: 6}, (_, k) => ({t: k * 30, z: -0.05})), now: 5 * 30 + 20},
        {moves: [{t: 0, z: 0.4}, {t: 100, z: 0.3}], now: 140},
    ];
    for (const {moves, now} of cases) {
        let x = 4;
        const ours = zoomInertia(moves.map(m => ({t: m.t, x: x += m.z})), now)!, ml = maplibre(moves.map(m => ({t: m.t, z: m.z})), now);
        for (const k of ['zoom', 'duration'] as const) assert.ok(Math.abs(ours[k] - ml[k]) < 1e-9, `${k}: ${ours[k]} against ${ml[k]}`);
    }
    assert.equal(zoomInertia([{t: 0, x: 5}], 10), undefined);
    assert.equal(zoomInertia([{t: 0, x: 5}, {t: 16, x: 5}], 20), undefined);
    assert.equal(zoomInertia([{t: 0, x: 5}, {t: 16, x: 5.1}], 266), undefined);
});
