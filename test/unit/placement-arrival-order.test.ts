// The labels of a map that starts do not depend on the order in which its tiles arrive (#3336). A placement while some
// tiles of the view are still loading does not decide the anchor of `text-variable-anchor` that a label tries first in
// the placement of the complete view.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';

// The engine starts in Node with a renderer that does nothing (see request-timeout.test.ts); the frames come when the test
// asks for them.
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };

// Three labels near the center of the view at zoom 15, where a pixel is PX degrees (y down is south):
// - "AAAAAA" (top layer, placed first) at (60, 0), centered: it covers the text of "BBBBBB" at the anchor `left`;
// - "BBBBBB" at (0, 0) with the anchors `left` and `right`;
// - "c" at (8, 18) with the anchors `left` and `top`: at `left` it collides only with "BBBBBB" at `left`.
// With all three, "BBBBBB" takes `right` and "c" takes `left`. Without "AAAAAA", "BBBBBB" takes `left` and "c" takes `top`.
const PX = 360 / (512 * 2 ** 15), O = [0.003, -0.003];
const point = (name: string, x: number, y: number) => ({type: 'geojson', data: {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name}, geometry: {type: 'Point', coordinates: [O[0] + x * PX, O[1] - y * PX]}}]}});
const layer = (id: string, layout: Record<string, unknown>) => ({id, type: 'symbol', source: id, layout: {'text-field': '{name}', 'text-size': 16, ...layout}});

async function start(late?: string): Promise<Record<string, string | undefined>> {
    const frames: ((t: number) => void)[] = [];
    const raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (cb => { frames.push(cb); return frames.length; }) as typeof requestAnimationFrame;
    try {
        const {Engine} = await import('../../src/engine/engine.ts');
        const {resolveStyle} = await import('../../src/style/resolve.ts');
        const {LocalBackend} = await import('../../src/tiles/tiles.ts');
        const {EstimateShaper} = await import('../../src/labels/text.ts');
        const style = await resolveStyle({version: 8,
            sources: {c: point('c', 8, 18), b: point('BBBBBB', 0, 0), a: point('AAAAAA', 60, 0)},
            layers: [layer('c', {'text-variable-anchor': ['left', 'top']}), layer('b', {'text-variable-anchor': ['left', 'right']}), layer('a', {})]} as never);
        // The tiles of the source `late` arrive only after the map has drawn the others.
        const backend = new LocalBackend(), load = backend.load.bind(backend);
        let open!: () => void;
        const gate = new Promise<void>(r => { open = r; });
        backend.load = async req => { if (req.source === late) await gate; return load(req); };
        const events: string[] = [];
        const engine: any = new Engine(new EventTarget() as never, {style, width: 400, height: 300, dpr: 1, fontFamily: 'sans-serif', center: O, zoom: 15} as never,
            [backend], (e: any) => events.push(e.type));
        engine.renderer.createTile = (tile: any) => ({labels: tile.labels, batches: {}});
        engine.renderer.iconsBehind = false;
        // (Text is measured by EstimateShaper: there are no glyphs in Node.)
        const est = new EstimateShaper();
        engine.atlas.shape = (...a: Parameters<EstimateShaper['shape']>) => est.shape(...a);
        const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
        const frame = async () => { await settle(); await new Promise(r => setTimeout(r, 16)); for (const f of frames.splice(0)) f(performance.now()); };
        const shown = () => Object.fromEntries([...engine.labels.values()].filter((s: any) => s.target).map((s: any) => [s.placed.layer, s.placed.anchor ?? 'shown']));
        engine.repaint();
        if (late) {
            for (let i = 0; i < 200 && Object.keys(shown()).length < 2; i++) await frame();
            assert.deepEqual(shown(), {b: 'left', c: 'top'}, 'before the late tile, the labels take their first free anchors');
            open();
        }
        for (let i = 0; i < 300 && !events.includes('idle'); i++) await frame();
        assert.ok(events.includes('idle'), 'the map went idle');
        return shown();
    } finally { globalThis.requestAnimationFrame = raf; }
}

test('placement: the labels of a map that starts are the same when a tile arrives after the others', async () => {
    const together = await start();
    assert.deepEqual(together, {a: 'shown', b: 'right', c: 'left'});
    assert.deepEqual(await start('a'), together);
});
