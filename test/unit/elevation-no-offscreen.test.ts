// #3014: without OffscreenCanvas in a worker, an elevation tile cannot be decoded on any request, so its error is final and the engine asks once.
import {test} from 'node:test';
import assert from 'node:assert/strict';

const g = globalThis as any;
g.__VERSION__ = 'test';
g.__DEV__ = false;
const {TileBuilder} = await import('../../src/tiles/tiles.ts');
const {finalFailure} = await import('../../src/tiles/requests.ts');

test('elevation tile without OffscreenCanvas: the error is final', async () => {
    const saved = [g.createImageBitmap, g.OffscreenCanvas];
    g.createImageBitmap = () => Promise.resolve({width: 1, height: 1, close() {}});
    delete g.OffscreenCanvas;
    try {
        const b = new TileBuilder((() => Promise.resolve(new Response(new Uint8Array([1, 2, 3]), {status: 200}))) as typeof fetch);
        const e = await b.loadElevation({id: 1, url: 'https://x.test/0/0/0.png', encoding: 'terrarium'}).catch(e => e);
        assert.match(e.message, /Elevation tiles need a browser or decodeImage/);
        assert.ok(finalFailure(e), 'the engine would request the tile again');
    } finally {
        g.createImageBitmap = saved[0];
        if (saved[1] === undefined) delete g.OffscreenCanvas; else g.OffscreenCanvas = saved[1];
    }
});
