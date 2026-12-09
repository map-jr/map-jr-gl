// The server render requests no tile outside the `bounds` of a source, as the map does (#3679). The hillshade of a
// `raster-dem` source has its check in server-hillshade.test.ts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

(globalThis as any).__DEV__ = false;

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
const layers = {raster: {id: 'l', type: 'raster', source: 's'}, vector: {id: 'l', type: 'fill', source: 's', 'source-layer': 'x'}};

async function render(type: 'raster' | 'vector', bounds?: number[]) {
    const urls: string[] = [];
    const out = await renderToSVG({
        center: [7.03125, 46], zoom: 10, width: 300, height: 200, inlineImages: true,
        style: {version: 8, sources: {s: {type, tiles: ['https://t.test/{z}/{x}/{y}'], ...bounds && {bounds}}}, layers: [layers[type]]},
        fetch: (async (u: RequestInfo | URL) => { urls.push(String(u)); return type === 'raster' ? new Response(png, {headers: {'content-type': 'image/png'}}) : new Response(null, {status: 404}); }) as typeof fetch,
    } as never);
    return {urls, tiles: out.tiles, images: out.svg.match(/<image /g)?.length ?? 0};
}

for (const type of ['raster', 'vector'] as const) test(`a ${type} source requests no tile outside its "bounds" and lists none in "tiles"`, async () => {
    const away = await render(type, [-120, -10, -110, 0]);
    assert.deepEqual([away.urls, away.tiles, away.images], [[], [], 0]);
    // Bounds that hold the view request the same tiles as no bounds, and the view of a raster source shows its tiles.
    const all = await render(type), held = await render(type, [0, 40, 15, 50]);
    assert.ok(all.urls.length > 0);
    assert.deepEqual(held.urls, all.urls);
    if (type === 'raster') assert.ok(held.images > 0);
    // Bounds that end at the center of the view, which is on the edge of a tile, leave out the tiles east of it.
    const west = await render(type, [0, 40, 7.03125, 50]);
    assert.ok(west.urls.length > 0 && west.urls.length < all.urls.length, `${west.urls.length} of ${all.urls.length}`);
});
