// #5885: on the globe the smallest zoom falls with the latitude of the center, as in MapLibre GL JS, so that the smallest
// planet has one size on the screen.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {Transform, globeStops} from '../../src/geo/geo.ts';
import {LocalBackend} from '../../src/tiles/tiles.ts';
import {navigation} from '../../src/control-specs.ts';
import {renderFirstView} from '../../src/server.ts';

// (The engine starts in Node with a renderer and a canvas that do nothing, as in globe-wheel-target.test.ts.)
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');
const globe = await import('../../src/geo/globe.ts');

const near = (a: number, b: number, text = '') => assert.ok(Math.abs(a - b) < 0.001, `${text}: ${a} and ${b}`);
const at = (type: string, minZoom: number, lat: number, zoom: number) => {
    const tr = Object.assign(new Transform(), {width: 400, height: 400, minZoom, globeStops: globeStops(type)});
    tr.set([10, lat], zoom);
    return tr.zoom;
};

test('the smallest zoom of the globe is that of MapLibre GL JS at each latitude', () => {
    // (`jumpTo` of MapLibre GL JS 6.23 to a zoom far below, with `minZoom` 0 and 2.)
    for (const [lat, by] of [[0, 0], [30, -0.208], [60, -1], [-75, -1.95]]) for (const min of [0, 2]) near(at('globe', min, lat, min - 3), min + by, `minZoom ${min} at ${lat}`);
    // A zoom above the smallest one stays, also below `minZoom`.
    assert.equal(at('globe', 0, 60, -0.9), -0.9);
});

test('Mercator, and a globe whose `minZoom` is in its Mercator part, end at `minZoom` at each latitude', () => {
    for (const lat of [0, 60]) { assert.equal(at('mercator', 2, lat, 0), 2); assert.equal(at('globe', 13, lat, 9), 13); }
});

/** An engine on a globe with a center at the latitude `lat` and `minZoom` 0. */
async function start(lat: number, zoom = 1) {
    const styled = (type: string) => resolveStyle({version: 8, projection: {type}, sources: {}, layers: []} as never);
    const engine: any = new Engine(new EventTarget() as never, {style: await styled('globe'), width: 400, height: 400, dpr: 1, fontFamily: 'sans-serif', center: [10, lat], zoom, pitch: 0, minZoom: 0} as never, [new LocalBackend()], () => {});
    engine.renderer.iconsBehind = false; // (the stand-in has a function for each name)
    engine.tr.globe = globe;
    return {engine, styled};
}

test('a turn of the wheel and an ease end at the smallest zoom of the latitude, and a drag there keeps the size of the planet', async () => {
    const now = performance.now;
    let clock = 1000;
    performance.now = () => clock;
    try {
        for (const lat of [30, -60]) {
            const {engine} = await start(lat), tr = engine.tr, frames = (n: number) => { while (n--) { clock += 16; engine.frame(); } };
            const low = (what: string) => near(tr.zoom, Math.log2(Math.cos(tr.lat * Math.PI / 180)), `${what} at ${tr.lat}`);
            for (let i = 0; i < 18; i++) { engine.command({type: 'wheel', delta: -100, x: 200, y: 200, kind: 'wheel'}); frames(3); }
            frames(20);
            low('wheel');
            near(tr.lat, lat);
            for (let i = 0; i < 3; i++) engine.command({type: 'pan', dx: 0, dy: Math.sign(lat) * 8, x: 200, y: 200});
            assert.ok(Math.abs(tr.lat) > Math.abs(lat) + 5, `${tr.lat}`);
            low('drag');
            engine.command({type: 'jump', center: [10, lat], zoom: 1});
            engine.command({type: 'ease', center: [40, lat / 2], zoom: -3, duration: 100});
            frames(12);
            near(tr.lat, lat / 2);
            low('ease');
            engine.command({type: 'stop'});
        }
    } finally { performance.now = now; }
});

test('a change from the globe to Mercator right after a jump to the smallest zoom keeps the camera inside the limits of Mercator', async () => {
    const {engine, styled} = await start(60);
    engine.command({type: 'jump', zoom: -3});
    near(engine.tr.zoom, -1);
    engine.command({type: 'style', style: await styled('mercator')});
    assert.equal(engine.tr.zoom, 0);
    engine.command({type: 'stop'});
});

test('the first view from the server disables the button to zoom out at the smallest zoom of the latitude', async () => {
    const off = async (lat: number, zoom: number, type = 'globe') => {
        const {html} = await renderFirstView({style: {version: 8, projection: {type}, sources: {}, layers: [{id: 'bg', type: 'background'}]}, center: [10, lat], zoom, minZoom: 0, width: 400, height: 400, controls: [navigation()]} as never);
        return /<button class="[^"]*ctrl-zoom-out"[^>]* disabled/.test(html);
    };
    assert.deepEqual([await off(60, 0), await off(60, -1), await off(0, 0), await off(60, 0, 'mercator')], [false, true, true, true]);
});
