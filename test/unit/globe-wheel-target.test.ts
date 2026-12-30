// #5056: on the globe the zoom also changes with the latitude of the center. A pinch or a turn of the wheel goes on from the
// zoom on screen: with the target of the frame before, a frame after one with several events zoomed back.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {LocalBackend} from '../../src/tiles/tiles.ts';

// (The engine starts in Node with a renderer and a canvas that do nothing, as in request-timeout.test.ts.)
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');
const globe = await import('../../src/geo/globe.ts');

/** The zoom after each frame: `counts` has the number of events in each frame, 16 ms apart. */
async function zooms(type: string, kind: 'trackpad' | 'wheel', delta: number, counts: number[], zoom = 1, x = 345, y = 200) {
    const now = performance.now;
    let clock = 1000;
    performance.now = () => clock;
    try {
        const style = await resolveStyle({version: 8, projection: {type}, sources: {}, layers: []} as never);
        const engine: any = new Engine(new EventTarget() as never, {style, width: 400, height: 400, dpr: 1, fontFamily: 'sans-serif', center: [10, 30], zoom, pitch: 0, minZoom: 0} as never, [new LocalBackend()], () => {});
        engine.renderer.iconsBehind = false; // (the stand-in has a function for each name)
        engine.tr.globe = globe;
        const out = [engine.tr.zoom];
        for (const n of counts) {
            for (let i = 0; i < n; i++) engine.command({type: 'wheel', delta, x, y, kind});
            clock += 16;
            engine.frame();
            out.push(engine.tr.zoom);
        }
        engine.command({type: 'stop'});
        return out;
    } finally { performance.now = now; }
}
const back = (z: number[], sign = 1) => Math.min(...z.slice(1).map((v, i) => (v - z[i]) * sign));

test('a pinch at the edge of the globe has no step back after a frame with several events', async () => {
    for (const n of [1, 2, 3, 5, 8]) for (const delta of [3, -3]) {
        const z = await zooms('globe', 'trackpad', delta, [n, ...Array(12).fill(1)]);
        assert.ok(back(z, Math.sign(delta)) > 0, `${n} events of ${delta}: ${z.map(v => v.toFixed(4))}`);
    }
});

test('a pinch at the edge of the globe zooms as fast as in MapLibre GL JS', async () => {
    // (The zooms of MapLibre GL JS 6.21 with the same events: one in each frame, and five in the first frame.)
    const near = (z: number[], want: number[]) => want.forEach((v, i) => assert.ok(Math.abs(z[i] - v) < 0.001, `${z.map(v => v.toFixed(3))}`));
    near(await zooms('globe', 'trackpad', 3, Array(7).fill(1)), [1, 1.030, 1.059, 1.087, 1.115, 1.142, 1.169, 1.195]);
    near(await zooms('globe', 'trackpad', 3, [5, 1, 1, 1, 1, 1, 1]), [1, 1.135, 1.162, 1.188, 1.214, 1.240, 1.266, 1.291]);
});

test('a turn of the wheel at the edge of the globe has no step back when a second turn comes during its ease', async () => {
    const z = await zooms('globe', 'wheel', 100, [3, ...Array(6).fill(0), 1, ...Array(16).fill(0)]);
    assert.ok(back(z) >= 0, `${z.map(v => v.toFixed(4))}`);
});

test('a turn of the wheel to the smallest zoom of the globe ends there', async () => {
    for (const [x, y] of [[130, 90], [345, 200], [200, 330]]) {
        const z = await zooms('globe', 'wheel', -100, [8, 3, ...Array(16).fill(0)], 1, x, y);
        assert.ok(back(z, -1) >= 0 && z.at(-1)! < 0.005, `${x},${y}: ${z.map(v => v.toFixed(4))}`);
    }
});

test('on Mercator, a gesture ends at the sum of its events', async () => {
    const step = Math.log2(2 / (1 + Math.exp(-3 / 100)));
    const z = await zooms('mercator', 'trackpad', 3, Array(7).fill(1), 3);
    z.forEach((v, i) => assert.ok(Math.abs(v - 3 - i * step) < 1e-9));
});
