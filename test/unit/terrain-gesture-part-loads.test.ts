// A gesture while the code of 3D terrain (the part `dem`) still loads: the center is on the ground all the same, as when the
// code was there. (With the placement of the center in that part, it stayed at sea level for as long as the map was open, #2861.)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {LocalBackend, packHeights} from '../../src/tiles/tiles.ts';
import {setPartLoader} from '../../src/engine/parts.ts';

// (The engine starts in Node with a renderer and a canvas that do nothing, as in request-timeout.test.ts.)
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');
/** The functions of the terrain that the camera needs, without the mesh. */
const {raiseCamera} = await import('../../src/engine/terrain.ts');
const GROUND = 1705;

const gestures: Record<string, (engine: any) => void> = {
    none: () => {},
    wheel: e => e.command({type: 'wheel', delta: -150, x: 256, y: 200, kind: 'wheel'}),
    drag: e => { e.command({type: 'pan', dx: 40, dy: 30, x: 296, y: 230}); e.command({type: 'fling', dx: 0, dy: 0, ms: 50}); },
};

test('3D terrain: after a gesture while its code loads, the center is on the ground', async t => {
    // (A part loads once for all maps, so the maps run side by side. The gestures come after 0.5 s and the part after 2 s.)
    let loaded: ((part: unknown) => void) | undefined;
    setPartLoader(name => new Promise(r => { if (name === 'dem') loaded = r; }));
    t.mock.timers.enable({apis: ['setTimeout', 'Date']});
    const now = performance.now.bind(performance), start = now();
    let clock = 0;
    performance.now = () => start + clock;
    const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); };
    const pass = async (ms: number) => { for (let left = ms; left > 0; left -= 50) { clock += 50; t.mock.timers.tick(50); await settle(); } };
    try {
        const engines: any[] = [];
        for (const _ of Object.keys(gestures)) {
            const style = await resolveStyle({version: 8, sources: {d: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 12}}, terrain: {source: 'd', exaggeration: 1}, layers: []});
            const backend = new LocalBackend();
            backend.loadElevation = async () => ({width: 2, height: 2, pixels: new Uint8Array(16), grid: packHeights(new Float32Array(4).fill(GROUND), GROUND, GROUND), lo: GROUND, hi: GROUND});
            const engine: any = new Engine(new EventTarget() as never, {style, width: 512, height: 400, dpr: 1, fontFamily: 'sans-serif', center: [8, 46.5], zoom: 10, pitch: 60} as never, [backend], () => {});
            engine.renderer.iconsBehind = false; // (the stand-in has a function for each name)
            engine.renderer.createImageTile = () => ({raw: {}, labels: Object.create(null), batches: Object.create(null)});
            engines.push(engine);
        }
        await pass(500);
        Object.values(gestures).forEach((gesture, i) => gesture(engines[i]));
        await pass(1500);
        assert.ok(loaded, 'the part was asked for');
        loaded({raiseCamera, terrainTiles(this: any) { this.demLoading = false; return []; }, freeUnseen() {}});
        await pass(4000);
        assert.deepEqual(Object.fromEntries(Object.keys(gestures).map((name, i) => [name, Math.round(engines[i].tr.elevation)])), {none: GROUND, wheel: GROUND, drag: GROUND});
    } finally { performance.now = now; t.mock.timers.reset(); }
});
