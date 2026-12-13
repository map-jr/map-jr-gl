// The decoded images of one server render hold at most 67 108 864 pixels together; an image past that fails alone (#4079).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

(globalThis as {__DEV__?: boolean}).__DEV__ = true;

/** The first bytes of a PNG whose header declares `width` x `height` pixels: enough for the size, and no pixels. */
function pngHead(width: number, height: number) {
    const out = new Uint8Array(33), view = new DataView(out.buffer);
    out.set([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]); view.setUint32(8, 13); out.set(new TextEncoder().encode('IHDR'), 12);
    view.setUint32(16, width); view.setUint32(20, height); out[24] = 8; out[25] = 2;
    return out;
}

test('server render: elevation tiles of 4096 x 4096 pixels stop at the budget of decoded pixels, and the render goes on (#4079)', async () => {
    let decoded = 0;
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try {
        const {svg} = await renderToSVG({
            style: {version: 8, sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 6}}, layers: [], terrain: {source: 'dem'}},
            center: [0, 0], zoom: 6, width: 2048, height: 2048,
            fetch: (async () => new Response(pngHead(4096, 4096))) as typeof fetch,
            // (The decoder of the caller gives small pixels, so that the test takes no memory: the budget counts the size of the header.)
            decodeImage: () => (decoded++, {width: 64, height: 64, data: new Uint8Array(64 * 64 * 4).fill(128)}),
        });
        assert.match(svg, /^<svg/);
    } finally { console.warn = warn; }
    assert.equal(decoded, 4, 'four images of 16 777 216 pixels fill the budget');
    assert.match(told.join('\n'), /E3212 server render: the elevation tile https:\/\/dem\.test\/\d\/\d+\/\d+\.png of the source "dem" was not loaded.*\[map-jr-gl\] E14079 server render: the decoded images of the render would hold more than 67108864 pixels/);
});
