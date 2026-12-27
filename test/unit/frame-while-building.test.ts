// New data or feature state draws no frame before a tile with it is there (#5384). In Chrome on Android the engine asks for
// one frame that does nothing while the tiles are built: the new points show sooner there, and later in Safari and in a worker (#5569).
import {test} from 'node:test';
import assert from 'node:assert/strict';

const asked: (() => void)[] = [];
(globalThis as any).requestAnimationFrame = (cb: () => void) => asked.push(cb);
/** The engine as a browser with this `userAgent` loads it, on the page or in a worker. */
const load = async (userAgent: string, worker = false) => {
    if (worker) delete (globalThis as any).document; else (globalThis as any).document = {};
    Object.defineProperty(globalThis, 'navigator', {value: {userAgent}, configurable: true});
    return (await import(`../../src/engine/engine.ts?${worker}${encodeURIComponent(userAgent)}`)).Engine;
};
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36', android = await load(ANDROID);
const others = [
    await load(ANDROID, true),
    await load('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'),
    await load('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36'),
    await load('Mozilla/5.0 (Android 15; Mobile; rv:150.0) Gecko/150.0 Firefox/150.0'),
];

/** An engine with one tile of the source `p`, whose build has started or not after `renew`. */
const engine = (Engine: any, rebuilding: boolean) => {
    asked.length = 0;
    const drawn: string[] = [], tile = {state: 'ok', used: 1};
    const e: any = Object.assign(Object.create(Engine.prototype), {
        frameNo: 1, versions: {}, sourceLoaded: new Map(), tiles: new Map([['p|0/0/0', tile]]), emit() {},
        renew(_source: string, _key: string, t: any) { t.rebuilding = rebuilding; }, frame() { drawn.push('frame'); }, repaint() { drawn.push('repaint'); }, invalidate() { drawn.push('invalidate'); },
    });
    return {e, drawn};
};

test('Chrome on Android: while tiles are built from new data, one animation frame that draws nothing is asked for', () => {
    const {e, drawn} = engine(android, true);
    assert.equal(e.buildNow('p'), true);
    assert.equal(asked.length, 1);
    asked[0]();
    assert.deepEqual(drawn, []);
    assert.equal(asked.length, 1, 'the frame asks for no other one');
});

test('Chrome on Android: without a tile to build, no such frame is asked for', () => {
    const {e} = engine(android, false);
    assert.equal(e.buildNow('p'), false);
    assert.equal(asked.length, 0);
});

test('other browsers, and an engine in a worker: no such frame is asked for', () => {
    for (const Engine of others) {
        const {e} = engine(Engine, true);
        assert.equal(e.buildNow('p'), true);
        assert.equal(asked.length, 0);
    }
});
