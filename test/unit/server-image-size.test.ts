// The server decodes PNG images whose header another party writes. A header with a size that the data does not have, or
// one larger than the server decodes, is refused before the memory is taken (#3212): an elevation tile then warns E3212,
// and an image of `images` given as a URL warns E1300.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {renderToSVG, decodePNG} from '../../src/server.ts';

// (The tile builder reads `__DEV__`, which the build defines.)
(globalThis as any).__DEV__ = false;

/** A PNG image of 8-bit RGB pixels without filters; `header` writes another size into its header than that of its pixels. */
function png(width: number, height: number, color: (x: number, y: number) => number[], header = [width, height]) {
    const raw = new Uint8Array(height * (width * 3 + 1));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw.set(color(x, y), y * (width * 3 + 1) + 1 + x * 3);
    const crc = (b: Uint8Array) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1); } return ~c >>> 0; };
    const chunk = (type: string, data: Uint8Array) => {
        const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer);
        view.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8); view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
        return out;
    };
    const head = new Uint8Array(13);
    new DataView(head.buffer).setUint32(0, header[0]); new DataView(head.buffer).setUint32(4, header[1]);
    head[8] = 8; head[9] = 2;
    return Buffer.concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

const gray = () => [128, 0, 0];
const hostile = [png(4, 4, gray, [20000, 20000]), png(4, 4, gray, [3000, 3000]), png(4, 4, gray, [4, 400])];

async function warnings<T>(render: () => Promise<T>) {
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try { return {result: await render(), told}; } finally { console.warn = warn; }
}

test('decodePNG refuses a size above the bound and data shorter than the header', async () => {
    assert.equal((await decodePNG(png(4, 4, gray))).width, 4);
    await assert.rejects(decodePNG(hostile[0]), /20000 x 20000 pixels; the server decodes images of up to 8192 pixels a side/);
    await assert.rejects(decodePNG(hostile[1]), /has \d+ bytes of pixel data where its header of 3000 x 3000 pixels needs 27003000/);
    await assert.rejects(decodePNG(hostile[2]), /header of 4 x 400 pixels/);
});

test('an elevation tile with a hostile header draws its ground at sea level and warns E3212', async () => {
    const style = {version: 8, terrain: {source: 'dem'}, sources: {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium'}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    for (const bytes of hostile) {
        const {told} = await warnings(() => renderToSVG({style, center: [10, 46], zoom: 12, pitch: 50, width: 300, height: 200, fetch: (async () => new Response(bytes as BodyInit)) as typeof fetch}));
        assert.equal(told.length, 1, told.join('\n'));
        // (A header above the bound of #4068 fails before the decode, with its size.)
        assert.match(told[0], /^\[map-jr-gl\] E3212 server render: the elevation tile https:\/\/dem\.test\/.* was not loaded, .*The error: .*(undecodable image|the image has 20000 x 20000 pixels)/);
    }
});

test('an image of "images" given as a URL with a hostile header is not drawn and warns E1300', async () => {
    const style = {version: 8, sources: {g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}}},
        layers: [{id: 's', type: 'symbol', source: 'g', layout: {'icon-image': 'pin'}}]};
    for (const bytes of hostile) {
        const {result, told} = await warnings(() => renderToSVG({style, images: {pin: 'https://img.test/pin.png'}, center: [0, 0], zoom: 2, width: 200, height: 200, fetch: (async () => new Response(bytes as BodyInit)) as typeof fetch}));
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E1300 the server render draws no image "pin", because The (image is 20000 x 20000|PNG image has)/);
        assert.doesNotMatch(result.svg, /pin\.png/);
    }
});
