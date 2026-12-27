// The part `layers` draws the pictures of image, video and canvas sources (#2861): the page fetches it with the style, in parallel
// with the worker file, and only a source that a layer uses needs it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
import {LocalBackend} from '../../src/tiles/tiles.ts';
import {setPartLoader} from '../../src/engine/parts.ts';
(globalThis as any).__VERSION__ = 'test';
(globalThis as any).__WORKER_SRC__ = '';
const {drawsRare, prefetchParts} = await import('../../src/page/loader.ts');

// (The engine starts in Node with a renderer and a canvas that do nothing, as in request-timeout.test.ts.)
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');

const sources = {i: {type: 'image', url: 'https://img.test/a.png', coordinates: [[0, 1], [1, 1], [1, 0], [0, 0]]}};
const background = {id: 'b', type: 'background'}, picture = {id: 'p', type: 'raster', source: 'i'};
const unused = {version: 8, sources, layers: [background]} as any, used = {version: 8, sources, layers: [background, picture]} as any;

test('the page fetches the part of the pictures with a style that draws one', t => {
    const asked: string[] = [];
    t.mock.method(globalThis, 'fetch', async (url: string) => { asked.push(url.replace(/.*-/, '')); return new Response('', {status: 404}); });
    const o = {workerUrl: 'https://lib.test/map-jr-gl-worker.js'};
    prefetchParts(o, unused, true);
    assert.deepEqual(asked, []);
    // (The engine on the page loads a chunk of its own: map.ts asks `drawsRare`.)
    prefetchParts(o, used, false);
    assert.deepEqual(asked, []);
    prefetchParts(o, used, true);
    assert.deepEqual(asked, ['layers.js']);
    assert.ok(drawsRare(used) && !drawsRare(unused));
    assert.ok(!drawsRare({layers: [null, {type: 'raster', source: 'none'}]}));
    assert.match(readFileSync(new URL('../../src/page/map.ts', import.meta.url), 'utf8'), /if \(!engine && drawsRare\(this\.rawStyle\)\) void import\('\.\.\/engine\/layers-more\.ts'\)/);
});

test('an image source that no layer uses does not load the part, and does not keep the map from idle', async () => {
    const asked: string[] = [];
    setPartLoader(name => { asked.push(name); return new Promise(() => {}); });
    for (const [style, parts, waits] of [[unused, [], 0], [used, ['layers'], 1]] as const) {
        const engine: any = new Engine(new EventTarget() as never, {style: await resolveStyle(style), width: 100, height: 100, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 1} as never, [new LocalBackend()], () => {});
        const pending = engine.spritePending;
        engine.command({type: 'destroy'}); // (else its frames keep the test running)
        assert.deepEqual(asked, parts);
        assert.equal(pending, waits);
    }
});

test('a layer opacity and a layer blend need no part, so a drawn layer that gets one is drawn with it in the next frame', async () => {
    const asked: string[] = [];
    setPartLoader(name => { asked.push(name); return new Promise(() => {}); });
    for (const paint of [{'fill-layer-opacity': 0.5}, {'fill-layer-blend': 'multiply'}]) {
        const style = {version: 8, sources: {g: {type: 'vector', tiles: ['https://t.test/{z}/{x}/{y}']}}, layers: [{id: 'f', type: 'fill', source: 'g', 'source-layer': 'a', paint}]} as any;
        const engine: any = new Engine(new EventTarget() as never, {style: await resolveStyle(style), width: 100, height: 100, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 1} as never, [new LocalBackend()], () => {});
        const pending = engine.spritePending;
        engine.command({type: 'destroy'});
        assert.deepEqual([asked, pending], [[], 0]);
    }
});
