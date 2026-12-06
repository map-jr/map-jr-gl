// The server render has one rule for a request that fails, for each kind of request (#3218): a network failure, a
// status that is not successful, 204 where the render needs a body, and a limit of the options each give a message of the
// library with a code. The table of "Errors" in docs/reference/server.md says what each kind does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

(globalThis as any).__DEV__ = false;

const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYPj/HwADAgH/q0eh2QAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
const view = {center: [0, 0] as [number, number], zoom: 0, width: 256, height: 256};
const symbols = [{id: 's', type: 'symbol', source: 'g', layout: {'icon-image': 'a'}}];
const point = {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}};

// One style for each kind of request. `bad` is the URL of the request that fails, and the other requests succeed.
const kinds: {kind: string; bad: RegExp; options: Record<string, unknown>}[] = [
    {kind: 'style', bad: /style\.json$/, options: {style: 'https://x.test/style.json'}},
    {kind: 'source', bad: /tiles\.json$/, options: {style: {version: 8, sources: {v: {type: 'vector', url: 'https://x.test/tiles.json'}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'l'}]}}},
    {kind: 'tile', bad: /\.pbf$/, options: {style: {version: 8, sources: {v: {type: 'vector', tiles: ['https://x.test/{z}/{x}/{y}.pbf']}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'l'}]}}},
    {kind: 'tile', bad: /\.png$/, options: {inlineImages: true, style: {version: 8, sources: {r: {type: 'raster', tiles: ['https://x.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]}}},
    // (An elevation tile of a hillshade layer is a tile, as a raster tile is, #3210.)
    {kind: 'tile', bad: /\.png$/, options: {style: {version: 8, sources: {d: {type: 'raster-dem', tiles: ['https://x.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'h', type: 'hillshade', source: 'd'}]}}},
    {kind: 'PMTiles archive', bad: /\.pmtiles$/, options: {style: {version: 8, sources: {v: {type: 'vector', url: 'pmtiles://https://x.test/v.pmtiles'}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'l'}]}}},
    {kind: 'PMTiles archive', bad: /\.pmtiles$/, options: {style: {version: 8, sources: {v: {type: 'vector', tiles: ['pmtiles://https://x.test/v.pmtiles/{z}/{x}/{y}']}}, layers: [{id: 'f', type: 'fill', source: 'v', 'source-layer': 'l'}]}}},
    {kind: 'sprite', bad: /sprite\.json$/, options: {style: {version: 8, sprite: 'https://x.test/sprite', sources: {g: point}, layers: symbols}}},
    {kind: 'sprite image', bad: /sprite\.png$/, options: {inlineImages: true, style: {version: 8, sprite: 'https://x.test/sprite', sources: {g: point}, layers: symbols}}},
    {kind: 'image', bad: /a\.png$/, options: {images: {a: 'https://x.test/a.png'}, style: {version: 8, sources: {g: point}, layers: symbols}}},
    {kind: 'image', bad: /photo\.png$/, options: {inlineImages: true, style: {version: 8, sources: {i: {type: 'image', url: 'https://x.test/photo.png', coordinates: [[-10, 10], [10, 10], [10, -10], [-10, -10]]}}, layers: [{id: 'i', type: 'raster', source: 'i'}]}}},
];
const good = (url: string) => url.endsWith('style.json') ? Response.json({version: 8, sources: {}, layers: []})
    : url.endsWith('tiles.json') ? Response.json({tiles: ['https://x.test/{z}/{x}/{y}.pbf']})
    : url.endsWith('sprite.json') ? Response.json({a: {x: 0, y: 0, width: 1, height: 1, pixelRatio: 1}})
    : url.endsWith('.png') ? new Response(png, {headers: {'content-type': 'image/png'}}) : new Response(null, {status: 204});
const render = async (options: Record<string, unknown>, answer: (url: string) => Response | Promise<Response>, more?: Record<string, unknown>) => {
    const warnings: string[] = [], warn = console.warn;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        return {result: await renderToSVG({...view, ...options, ...more, fetch: (async (u: string) => answer(String(u))) as typeof fetch} as never), warnings};
    } catch (error) { return {error: error as Error & {status?: number}, warnings}; } finally { console.warn = warn; }
};
const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test('a network failure rejects with E1163, which names the kind and the URL, for every kind of request (#3218)', async () => {
    for (const {kind, bad, options} of kinds) {
        const {error} = await render(options, url => { if (bad.test(url)) throw new TypeError('fetch failed', {cause: new Error('connect ECONNREFUSED 10.0.0.1:443')}); return good(url); });
        assert.match(error?.message ?? '', new RegExp(`^\\[map-jr-gl\\] E1163 the request for the ${escape(kind)} https://x\\.test/\\S+ failed: no response, because the network failed or "fetch" does not load the URL$`), `${kind} ${bad}`);
        assert.doesNotMatch(error!.message, /ECONNREFUSED|10\.0\.0\.1/);
        assert.equal(error!.status, 0);
    }
});

test('a PMTiles archive that answers 404, 204 or 500 rejects with E1163 for the archive (#3218)', async () => {
    for (const {options} of kinds.filter(k => k.kind === 'PMTiles archive')) for (const status of [404, 204, 500]) {
        const {error} = await render(options, url => url.endsWith('.pmtiles') ? new Response(null, {status}) : good(url));
        assert.match(error?.message ?? '', new RegExp(`^\\[map-jr-gl\\] E1163 the request for the PMTiles archive https://x\\.test/v\\.pmtiles failed: HTTP ${status}$`), String(status));
    }
});

test('a sprite JSON file and, with inlineImages, a sprite image that answer 204 reject with E1163 (#3218)', async () => {
    for (const {kind, bad, options} of kinds.filter(k => k.kind.startsWith('sprite'))) {
        const {error, result} = await render(options, url => bad.test(url) ? new Response(null, {status: 204}) : good(url));
        assert.ok(!result, result?.svg);
        assert.match(error?.message ?? '', new RegExp(`^\\[map-jr-gl\\] E1163 the request for the ${kind} https://x\\.test/sprite\\.(json|png) failed: HTTP 204$`));
    }
});

test('an image of "images" that passes a limit rejects with the error of the limit, and an HTTP status warns E1300 (#3217)', async () => {
    const {options} = kinds.find(k => k.bad.source.startsWith('a'))!;
    const hosts = await render(options, good, {images: {a: 'https://other.test/a.png'}, allowHosts: ['x.test']});
    assert.match(hosts.error?.message ?? '', /^\[map-jr-gl\] E20025 server render: the host of https:\/\/other\.test\/a\.png is not in "allowHosts"/);
    const bytes = await render(options, good, {maxBytes: 10});
    assert.match(bytes.error?.message ?? '', /^\[map-jr-gl\] E60025 server render: the response of https:\/\/x\.test\/a\.png is larger than "maxBytes"/);
    for (const status of [404, 204, 500]) {
        const {result, warnings} = await render(options, url => url.endsWith('a.png') ? new Response(null, {status}) : good(url));
        assert.ok(result, String(status));
        assert.equal(warnings.length, 1);
        assert.match(warnings[0], new RegExp(`^\\[map-jr-gl\\] E1300 the server render draws no image "a", because \\[map-jr-gl\\] E1163 the request for the image https://x\\.test/a\\.png failed: HTTP ${status}\\.`));
    }
});

test('a tile and the image of an image source of 404 or 204 follow the table: an empty tile, and the warning E3203 (#3218)', async () => {
    for (const {kind, bad, options} of kinds.filter(k => k.kind === 'tile' || k.bad.source.startsWith('photo'))) for (const status of [404, 204]) {
        const {result, warnings} = await render(options, url => bad.test(url) ? new Response(null, {status}) : good(url));
        assert.ok(result, `${kind} ${status}`);
        assert.deepEqual(warnings.map(w => w.slice(0, 17)), kind === 'image' ? ['[map-jr-gl] E3203'] : []);
        const other = await render(options, url => bad.test(url) ? new Response(null, {status: 500}) : good(url));
        assert.match(other.error?.message ?? '', new RegExp(`^\\[map-jr-gl\\] E1163 the request for the ${kind} https://x\\.test/\\S+ failed: HTTP 500$`));
    }
});
