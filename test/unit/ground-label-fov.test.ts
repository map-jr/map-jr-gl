// A change of the field of view alone moves the labels on the screen: the next frame has a new view, so text on the ground and along a
// line is put at the new camera (#5680), and a placement follows.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// The engine starts in Node with a renderer that does nothing (see place-slices.test.ts); the frames come when the test
// asks for them.
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };

test('a change of the field of view moves text on the ground and along a line, and places the labels again', async () => {
    const frames: ((t: number) => void)[] = [];
    const raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (cb => { frames.push(cb); return frames.length; }) as typeof requestAnimationFrame;
    try {
        const {Engine} = await import('../../src/engine/engine.ts');
        const {resolveStyle} = await import('../../src/style/resolve.ts');
        const {LocalBackend} = await import('../../src/tiles/tiles.ts');
        const line = [[0.001, -0.002], [0.007, -0.002]];
        const style = await resolveStyle({version: 8, sources: {p: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0.004, 0.0025]}}},
            l: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: line}}}},
        layers: [{id: 'p', type: 'symbol', source: 'p', layout: {'text-field': 'Main', 'text-pitch-alignment': 'map'}},
            {id: 'l', type: 'symbol', source: 'l', layout: {'text-field': 'Street', 'symbol-placement': 'line-center'}}]});
        const events: string[] = [];
        const engine: any = new Engine(new EventTarget() as never, {style, width: 800, height: 600, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 16, pitch: 60} as never,
            [new LocalBackend()], (e: any) => events.push(e.type));
        engine.renderer.createTile = (tile: any) => ({labels: tile.labels, batches: {}});
        engine.renderer.iconsBehind = false;
        engine.atlas.ctx = {canvas: {width: 2048, height: 2048}, clearRect() {}, fillText() {}, measureText: () => ({width: 12, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 12, actualBoundingBoxAscent: 12, actualBoundingBoxDescent: 3})};
        const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
        const frame = async () => { await settle(); await new Promise(r => setTimeout(r, 16)); for (const f of frames.splice(0)) f(performance.now()); };
        const idle = async () => { events.length = 0; for (let i = 0; i < 200 && !events.includes('idle'); i++) await frame(); assert.ok(events.includes('idle'), 'the map went idle'); };
        engine.repaint();
        await idle();
        const labels = () => [...engine.labels.values()] as any[];
        assert.deepEqual(labels().map(st => st.placed.layer).sort(), ['l', 'p']);
        // How far the drawn text is from where it is from its anchor at its placement.
        const off = (st: any) => { const p = st.placed, [x, y] = engine.tr.projectTile(p.tile, p.src.x, p.src.y); return Math.hypot(st.drawn.x - x, st.drawn.y - y); };
        const before = labels().map(st => st.placed);
        engine.command({type: 'jump', fov: 20 * Math.PI / 180, seq: 1});
        await frame();
        for (const st of labels()) assert.ok(off(st) < 0.5, `${st.placed.layer}: the text is at its anchor in the first frame: ${off(st)} px off`);
        await idle();
        assert.ok(labels().every(st => !before.includes(st.placed)), 'the labels are placed again');
    } finally { globalThis.requestAnimationFrame = raf; }
});
