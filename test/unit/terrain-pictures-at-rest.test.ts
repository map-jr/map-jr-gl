// The pictures of the ground (3D terrain) that are out of view are for a movement that comes back. A map at rest frees them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {LocalBackend} from '../../src/tiles/tiles.ts';
import {freeUnseen} from '../../src/engine/terrain.ts';

// (The engine starts in Node with a renderer and a canvas that do nothing, as in request-timeout.test.ts.)
const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');

test('freeUnseen deletes the pictures that the last frame did not show and all spare textures, and keeps the others', () => {
    const deleted: string[] = [], renderer = {frame: 7, gl: {deleteTexture: (t: string) => deleted.push(t)},
        drapes: new Map([['a', {tex: 'seen', used: 7}], ['b', {tex: 'before', used: 6}], ['c', {tex: 'long ago', used: 1}]]),
        sparePictures: new Map([[1024, ['spare 1', 'spare 2']], [2048, ['spare 3']]])};
    freeUnseen.call(renderer);
    assert.deepEqual(deleted.sort(), ['before', 'long ago', 'spare 1', 'spare 2', 'spare 3']);
    assert.deepEqual([...renderer.drapes.keys()], ['a']);
    assert.equal(renderer.sparePictures.size, 0);
});

test('a map with terrain frees them 10 s after it came to rest, and a movement in that time starts the wait again', async t => {
    t.mock.timers.enable({apis: ['setTimeout', 'Date']});
    const now = performance.now.bind(performance), start = now();
    let clock = 0;
    performance.now = () => start + clock;
    const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); };
    const pass = async (ms: number) => { for (let left = ms; left > 0; left -= 50) { clock += 50; t.mock.timers.tick(50); await settle(); } };
    try {
        const style = await resolveStyle({version: 8, sources: {}, layers: []});
        const engine: any = new Engine(new EventTarget() as never, {style, width: 100, height: 100, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 1} as never, [new LocalBackend()], () => {});
        engine.renderer.iconsBehind = false; // (the stand-in has a function for each name)
        let freed = 0;
        engine.terrainCode = {freeUnseen() { freed++; }};
        await pass(5000);
        assert.ok(engine.wasIdle, 'the map is at rest');
        assert.equal(freed, 0);
        engine.command({type: 'jump', center: [10, 0], seq: 1});
        // (With the stand-in for the renderer the map is at rest 5.3 s after the movement. The wait of the first rest ends before that.)
        await pass(12000);
        assert.ok(engine.wasIdle, 'the map is at rest again');
        assert.equal(freed, 0, 'the movement started the wait again');
        await pass(5000);
        assert.equal(freed, 1);
    } finally { performance.now = now; t.mock.timers.reset(); }
});
