// The server render draws 3D terrain: it loads the elevation tiles of the view and puts each point on the ground, with the
// center on the ground as in the map (#3212). A failed elevation tile draws its ground at sea level and warns once.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {renderToSVG} from '../../src/server.ts';

/** A PNG image of 8-bit RGB pixels without filters. */
function png(width: number, height: number, color: (x: number, y: number) => number[]) {
    const raw = new Uint8Array(height * (width * 3 + 1));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) raw.set(color(x, y), y * (width * 3 + 1) + 1 + x * 3);
    const crc = (b: Uint8Array) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1); } return ~c >>> 0; };
    const chunk = (type: string, data: Uint8Array) => {
        const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer);
        view.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8); view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
        return out;
    };
    const head = new Uint8Array(13);
    new DataView(head.buffer).setUint32(0, width); new DataView(head.buffer).setUint32(4, height);
    head[8] = 8; head[9] = 2;
    return Buffer.concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

const mercX = (lng: number) => (lng + 180) / 360, mercY = (lat: number) => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2;
// A mountain of 600 m (terrarium) with its top at `peak`, north of the center, which is at sea level.
const center: [number, number] = [10, 46], peak: [number, number] = [10, 46.008];
const height = (mx: number, my: number) => 600 * Math.exp(-((mx - mercX(peak[0])) ** 2 + (my - mercY(peak[1])) ** 2) / 1.1e-5 ** 2);
const demTile = (z: number, x: number, y: number) => png(64, 64, (i, j) => {
    const e = height((x + (i + 0.5) / 64) / 2 ** z, (y + (j + 0.5) / 64) / 2 ** z) + 32768;
    return [Math.floor(e / 256), Math.floor(e) % 256, Math.round(e % 1 * 256) % 256];
});
const style = {
    version: 8,
    sources: {
        dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 14},
        g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: peak}}},
    },
    layers: [{id: 'top', type: 'circle', source: 'g', paint: {'circle-radius': 4, 'circle-color': '#f00'}}],
    terrain: {source: 'dem', exaggeration: 1},
};
const view = {style, center, zoom: 13, pitch: 50, width: 400, height: 400};
const demFetch = (async (input: RequestInfo | URL) => {
    const m = /(\d+)\/(\d+)\/(\d+)\.png$/.exec(String(input))!;
    return new Response(demTile(+m[1], +m[2], +m[3]) as BodyInit);
}) as typeof fetch;
const circleY = (svg: string) => +/<circle cx="[-\d.]+" cy="([-\d.]+)"/.exec(svg)![1];

async function warnings<T>(render: () => Promise<T>) {
    const told: string[] = [], warn = console.warn;
    console.warn = (m: string) => { told.push(m); };
    try { return {result: await render(), told}; } finally { console.warn = warn; }
}

test('a point on a mountain is higher on the screen with 3D terrain than on flat ground', async () => {
    const flat = await renderToSVG({...view, terrain: null, fetch: demFetch});
    const {result: raised, told} = await warnings(() => renderToSVG({...view, fetch: demFetch}));
    assert.deepEqual(told, []);
    const a = circleY(flat.svg), b = circleY(raised.svg);
    // (600 m at zoom 13 and latitude 46 is about 90 px; seen at a pitch of 50 degrees, the point rises by more than 40 px.)
    assert.ok(b < a - 40, `flat ${a}, terrain ${b}`);
    // An exaggeration of 0 draws the flat map.
    const none = await renderToSVG({...view, style: {...style, terrain: {source: 'dem', exaggeration: 0}}, fetch: demFetch});
    assert.equal(circleY(none.svg), a);
});

test('centerElevation keeps the height of the center, as in the map', async () => {
    // The center on the ground (within a meter of sea level here) and a center held at sea level draw the same picture.
    const ground = await renderToSVG({...view, fetch: demFetch}), held = await renderToSVG({...view, centerElevation: 0, fetch: demFetch});
    assert.ok(Math.abs(circleY(held.svg) - circleY(ground.svg)) < 0.5, `${circleY(held.svg)} vs ${circleY(ground.svg)}`);
    // A center held at 1000 m moves the mountain down on the screen.
    const high = await renderToSVG({...view, centerElevation: 1000, fetch: demFetch});
    assert.ok(circleY(high.svg) > circleY(ground.svg) + 20, `${circleY(high.svg)} vs ${circleY(ground.svg)}`);
});

test('a failed or refused elevation tile draws its ground at sea level and warns once with E3212', async () => {
    const flat = await renderToSVG({...view, terrain: null, fetch: demFetch});
    const failing = (async () => new Response('no', {status: 500})) as typeof fetch;
    for (const options of [{fetch: failing}, {fetch: demFetch, allowHosts: ['tiles.test']}]) {
        const {result, told} = await warnings(() => renderToSVG({...view, ...options}));
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E3212 server render: the elevation tile https:\/\/dem\.test\/\d+\/\d+\/\d+\.png of the source "dem" was not loaded, so the render draws its ground at sea level/);
        assert.equal(circleY(result.svg), circleY(flat.svg));
    }
});

test('the elevation tiles of both choices count against one "maxTiles"', async () => {
    // The tile under the center is 6000 m high and the others are at sea level, so the second choice, with the center on
    // the ground, reaches further than the first: 22 tiles in all at this view.
    const tile = (e: number) => png(8, 8, () => [Math.floor((e + 32768) / 256), (e + 32768) % 256, 0]), high = tile(6000), low = tile(0);
    const mx = mercX(center[0]), my = mercY(center[1]);
    const one = {...style, sources: {dem: style.sources.dem}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    for (const maxTiles of [1000, 18, 20, 21]) {
        const urls = new Set<string>();
        const fetchDEM = (async (input: RequestInfo | URL) => {
            urls.add(String(input));
            const [z, x, y] = /(\d+)\/(\d+)\/(\d+)\.png$/.exec(String(input))!.slice(1).map(Number);
            return new Response((x === Math.floor(mx * 2 ** z) && y === Math.floor(my * 2 ** z) ? high : low) as BodyInit);
        }) as typeof fetch;
        const render = renderToSVG({style: one, center, zoom: 12, pitch: 60, width: 800, height: 600, maxTiles, fetch: fetchDEM});
        if (maxTiles === 1000) { await render; assert.equal(urls.size, 22); continue; }
        await assert.rejects(render, /E3243 server render: the view needs more than the "maxTiles" of \d+ tiles from the source "dem"/);
        assert.ok(urls.size <= maxTiles, `${urls.size} elevation tiles with maxTiles ${maxTiles}`);
    }
});
