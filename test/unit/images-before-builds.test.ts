// A raster tile whose answer has arrived is decoded and answered before the tile worker builds a vector tile (#2983).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const g = globalThis as any;
g.__VERSION__ = 'test';
g.__DEV__ = true;
const {TileBuilder} = await import('../../src/tiles/tiles.ts');

const pbf = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const req = (id: number) => ({id, source: 's', url: 'https://x.test/14/4823/6160.pbf', z: 14, overscaled: false as const});
const image = {id: 1, url: 'https://x.test/0/0/0.png'};
/** A fetch that answers the image and the vector tile in the same moment. */
const both = (async (url: string) => new Response(url.endsWith('.png') ? new Uint8Array([1, 2, 3]) : pbf)) as unknown as typeof fetch;
/** Decodes an image in `ms` milliseconds, off the thread as Chromium does (`Infinity`: never). */
/** A builder with one layer of the vector tile. */
const builder = () => { const b = new TileBuilder(both); b.setStyle([{id: 'w', type: 'fill', source: 's', 'source-layer': 'water'}]); return b; };
const decodeIn = (ms: number) => { g.createImageBitmap = () => new Promise(r => { if (ms < Infinity) setTimeout(() => r({width: 256, height: 256}), ms); }); };

test('a raster tile whose answer arrives with a vector tile is answered before the build starts', async () => {
    decodeIn(20);
    const b = builder(), order: string[] = [];
    const done = Promise.all([
        b.loadImage(image).then(() => order.push('image')),
        b.loadIR(req(2)).then(ir => { order.push('tile'); assert.ok(Object.keys(ir.layers).length > 0); }),
    ]);
    await done;
    assert.deepEqual(order, ['image', 'tile']);
});

test('a decode that never ends holds the build for a bounded time only', {timeout: 10000}, async () => {
    decodeIn(Infinity);
    const b = builder();
    b.loadImage(image);
    const ir = await b.loadIR(req(2));
    assert.ok(Object.keys(ir.layers).length > 0);
});

test('a vector tile that is canceled while it waits for the images is not built', async () => {
    decodeIn(20);
    const b = builder();
    const img = b.loadImage(image), load = b.loadIR(req(2)).then(() => 'built', (e: Error) => e.name);
    await new Promise(r => setTimeout(r, 5));
    b.cancel(2);
    assert.equal(await load, 'AbortError');
    await img;
});
