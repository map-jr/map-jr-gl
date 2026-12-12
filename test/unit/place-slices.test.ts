// A placement of the labels in slices over several frames while the camera moves (#2982): the same labels win as in a
// placement in one piece, and a frame of a movement runs only a slice.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
import {mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import * as placement from '../../src/labels/placement.ts';

const {CollisionGrid, placeLabels, renderItems} = placement;
import {EstimateShaper} from '../../src/labels/text.ts';

const TILE = {z: 14, x: 4823, y: 6160}, bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));

test('placement in slices: a placement that pauses at every chance places the same labels as one in one piece', () => {
    const layers = [
        {id: 'roads', type: 'symbol', source: 's', 'source-layer': 'transportation_name', layout: {'text-field': '{name}', 'symbol-placement': 'line', 'text-size': 13}},
        {id: 'pois', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'text-field': '{name}', 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.6, 'text-size': 12}},
        {id: 'places', type: 'symbol', source: 's', 'source-layer': 'place', layout: {'text-field': '{name}', 'text-size': 16, 'symbol-sort-key': ['get', 'rank']}},
    ].map(l => compileLayer(l as never)!);
    const labels = buildTile(bytes, TILE.z, layers, false).labels;
    assert.ok(Object.values(labels).flat().length > 100, 'the tile has labels to place');
    // The same tile in four places, so that the labels of the tiles collide at their edges.
    const ids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => ({z: TILE.z, x: TILE.x + dx, y: TILE.y + dy, w: 0, key: `${TILE.z}/${TILE.x + dx}/${TILE.y + dy}`}));
    const n = 2 ** TILE.z;
    for (const [pitch, bearing] of [[0, 0], [45, 30]]) {
        const tr = new Transform();
        tr.width = 900; tr.height = 700;
        tr.set([(TILE.x + 1) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 1) / n))) * 180 / Math.PI], 14.6, bearing, pitch);
        const items = renderItems(tr, ids, () => ({labels}));
        const whole = placeLabels(tr, items, layers, new EstimateShaper(), new CollisionGrid());
        let pauses = 0;
        const run = placement.placing(tr, items, layers, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, undefined, () => true);
        let step;
        while (!(step = run.next()).done) pauses++;
        const sliced = step.value;
        assert.ok(pauses > 50, `pitch ${pitch}: the placement paused ${pauses} times`);
        assert.ok(whole.length > 30, `pitch ${pitch}: ${whole.length} labels placed`);
        const view = (out: typeof whole) => out.map(p => `${p.key} ${p.x.toFixed(3)},${p.y.toFixed(3)} ${p.anchor ?? ''}`);
        assert.deepEqual(view(sliced), view(whole), `pitch ${pitch}: the same labels win`);
    }
});

// The engine starts in Node with a renderer that does nothing (see request-timeout.test.ts); the frames come when the test
// asks for them.
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };

test('placement in slices: a frame while the camera moves runs a slice of the placement, and the camera at rest places in one frame', async () => {
    const frames: ((t: number) => void)[] = [];
    const raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (cb => { frames.push(cb); return frames.length; }) as typeof requestAnimationFrame;
    try {
        const {Engine} = await import('../../src/engine/engine.ts');
        const {resolveStyle} = await import('../../src/style/resolve.ts');
        const {LocalBackend} = await import('../../src/tiles/tiles.ts');
        // 400 points with names on a grid around the center of the view.
        const features = Array.from({length: 400}, (_, i) => ({type: 'Feature', properties: {name: 'Place ' + i}, geometry: {type: 'Point', coordinates: [(i % 20 - 10) * 0.002, (Math.floor(i / 20) - 10) * 0.002]}}));
        const style = await resolveStyle({version: 8, sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
            layers: [{id: 'names', type: 'symbol', source: 'g', layout: {'text-field': '{name}', 'text-size': 12}}]});
        const events: string[] = [];
        const engine: any = new Engine(new EventTarget() as never, {style, width: 800, height: 600, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 15} as never,
            [new LocalBackend()], (e: any) => events.push(e.type));
        engine.renderer.createTile = (tile: any) => ({labels: tile.labels, batches: {}});
        engine.renderer.iconsBehind = false;
        // Each text takes 0.2 ms to shape, so that the whole placement takes far more than a slice.
        const est = new EstimateShaper();
        let shaped = 0;
        engine.atlas.shape = (...a: Parameters<EstimateShaper['shape']>) => { shaped++; const end = performance.now() + 0.2; while (performance.now() < end); return est.shape(...a); };
        const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
        const frame = async () => { await settle(); await new Promise(r => setTimeout(r, 16)); const run = frames.splice(0); for (const f of run) f(performance.now()); return run.length; };
        engine.repaint();
        for (let i = 0; i < 200 && !events.includes('idle'); i++) await frame();
        assert.ok(events.includes('idle'), 'the map went idle');
        assert.ok(engine.labels.size > 50, `${engine.labels.size} labels placed at the start`);
        // The camera moves: the next placement is spread over several frames.
        let longest = 0, slices = 0;
        for (let i = 0; i < 40; i++) {
            engine.command({type: 'jump', center: [i * 0.0002, 0]});
            shaped = 0;
            await frame();
            longest = Math.max(longest, shaped);
            if (engine.placeJob) slices++;
        }
        assert.ok(longest < 60, `a frame of the movement shaped ${longest} texts of 400`);
        assert.ok(slices > 5, `${slices} frames had a placement under way`);
        // The camera rests: the placement runs to its end in one frame, and the map goes idle.
        events.length = 0;
        for (let i = 0; i < 200 && !events.includes('idle'); i++) await frame();
        assert.ok(events.includes('idle'), 'the map went idle after the movement');
        assert.equal(engine.placeJob, null);
    } finally { globalThis.requestAnimationFrame = raf; }
});
