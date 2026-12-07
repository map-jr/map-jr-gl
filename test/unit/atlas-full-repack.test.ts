// After the texture of the images is full, a further image reports one error and does not place all images again (#642).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
import {LocalBackend} from '../../src/tiles/tiles.ts';

const fakeGL = new URL('./fixtures/fake-gl.mjs', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(
    `export async function resolve(s, c, next) { return s.endsWith('/gl.ts') ? {url: ${JSON.stringify(fakeGL)}, shortCircuit: true} : next(s, c); }`));
const nothing: any = new Proxy(function () {}, {get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing, apply: () => nothing, construct: () => nothing});
(globalThis as any).OffscreenCanvas ??= class { constructor(public width: number, public height: number) {} getContext() { return nothing; } };
const {Engine} = await import('../../src/engine/engine.ts');
const {resolveStyle} = await import('../../src/style/resolve.ts');

test('a full texture of images: each further image does not run repack again', async () => {
    const raf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (() => 0) as typeof requestAnimationFrame;
    const errors: string[] = [];
    const style = await resolveStyle({version: 8, sources: {}, layers: []});
    const engine: any = new Engine(new EventTarget() as never, {style, width: 100, height: 100, dpr: 1, fontFamily: 'sans-serif', center: [0, 0], zoom: 1} as never,
        [new LocalBackend()], (e: any) => { if (e.type === 'error') errors.push(e.message); });
    try {
        let repacks = 0;
        const repack = engine.repack;
        engine.repack = function (...a: unknown[]) { repacks++; return repack.apply(this, a); };
        const data = new Uint8Array(0);
        let placed = 0;
        // (A 500 by 500 image: sixteen of them fill 2048 by 2048.)
        for (let i = 0; i < 40; i++) {
            const at = engine.addSprite(500, 500, data);
            if (at) { placed++; engine.images.set('i' + i, {x: at[0], y: at[1], width: 500, height: 500}); }
        }
        assert.ok(placed > 0 && placed < 40, `placed ${placed}`);
        assert.equal(errors.length, 1);
        const before = repacks;
        for (let i = 0; i < 10; i++) assert.equal(engine.addSprite(500, 500, data), null);
        assert.equal(repacks, before, 'a further image placed all images again');
        assert.equal(errors.length, 1);
        // A freed place makes the texture usable again.
        engine.dropImage('i0');
        assert.ok(engine.addSprite(500, 500, data));
    } finally {
        engine.command({type: 'destroy'});
        globalThis.requestAnimationFrame = raf;
    }
});
