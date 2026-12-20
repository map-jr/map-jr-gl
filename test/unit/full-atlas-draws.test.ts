// A view whose text needs more than the glyph atlas (#3046) is placed up to four times, and each placement from an empty
// atlas drew all of its glyphs, of which only the last were kept. The distance fields of the glyphs that were dropped held
// the next frame for seconds in software WebGL (#4539). A placement now draws its glyphs only when the map keeps it.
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

test('a view whose text needs more than the glyph atlas draws only the glyphs of the placement that the map keeps', async () => {
    const frames: ((t: number) => void)[] = [];
    const raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (cb => { frames.push(cb); return frames.length; }) as typeof requestAnimationFrame;
    const warn = console.warn;
    console.warn = () => {};
    try {
        const {Engine} = await import('../../src/engine/engine.ts');
        const {resolveStyle} = await import('../../src/style/resolve.ts');
        const {LocalBackend} = await import('../../src/tiles/tiles.ts');
        // 300 labels of 3 different ideographs each in the view: 900 glyphs, and the atlas holds about 270 of these.
        const features = Array.from({length: 300}, (_, i) => ({type: 'Feature', properties: {t: String.fromCodePoint(0x4E00 + 3 * i, 0x4E01 + 3 * i, 0x4E02 + 3 * i)},
            geometry: {type: 'Point', coordinates: [(i % 20 - 10) * 0.001, (Math.floor(i / 20) - 7) * 0.001]}}));
        const style = await resolveStyle({version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'l', type: 'symbol', source: 'g', layout: {'text-field': ['get', 't'], 'text-size': 10, 'text-allow-overlap': true, 'text-ignore-placement': true}}]});
        const events: string[] = [];
        const engine: any = new Engine(new EventTarget() as never, {style, width: 800, height: 600, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 15} as never,
            [new LocalBackend()], (e: any) => events.push(e.type));
        engine.renderer.createTile = (tile: any) => ({labels: tile.labels, batches: {}});
        engine.renderer.iconsBehind = false;
        // A canvas that counts what it draws: each glyph is 100 × 120 pixels.
        const atlas = engine.atlas;
        let painted = 0;
        const fake = (height: number) => ({canvas: {width: 2048, height}, font: '', textBaseline: '', fillStyle: '', direction: '', textAlign: '', clearRect() {},
            measureText: () => ({width: 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 100, actualBoundingBoxAscent: 100, actualBoundingBoxDescent: 20}),
            fillText: () => { painted++; }});
        atlas.ctx = fake(128); atlas.newContext = fake;
        // (The glyphs that the canvas drew before the atlas was last emptied, which the atlas no longer has.)
        let dropped = 0;
        const clear = atlas.clear.bind(atlas);
        atlas.clear = (...a: unknown[]) => { dropped = painted; return clear(...a); };
        const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
        const frame = async () => { await settle(); await new Promise(r => setTimeout(r, 16)); const run = frames.splice(0); for (const f of run) f(performance.now()); return run.length; };
        engine.repaint();
        for (let i = 0; i < 200 && !events.includes('idle'); i++) await frame();
        assert.ok(events.includes('idle'), 'the map went idle');
        // (The placements of the view that filled the atlas from empty keep its glyphs when it is full, and do not empty it: #4904.)
        assert.ok(atlas.keep, `the text does not fit: the atlas keeps its glyphs (emptied ${atlas.resets} times)`);
        assert.ok(engine.labels.size > 30, `${engine.labels.size} labels placed`);
        assert.equal(dropped, 0, `the canvas drew ${painted} glyphs, of which the atlas dropped ${dropped}`);
    } finally { globalThis.requestAnimationFrame = raf; console.warn = warn; }
});
