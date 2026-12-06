// Unit tests for the limits of the server renderer: timeouts, the size of a response, the allowed hosts.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderToSVG} from '../../src/server.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const n = 2 ** 14, center: [number, number] = [(4823 + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (6160 + 0.5) / n))) * 180 / Math.PI];
const style = (tiles = 'https://tiles.test/{z}/{x}/{y}.pbf') => ({
    version: 8,
    sources: {s: {type: 'vector', tiles: [tiles], maxzoom: 14}},
    layers: [{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#0af'}}],
});
// One tile covers the view.
const view = {center, zoom: 14, width: 200, height: 200};
const render = (fetch: (url: string, init?: RequestInit) => Promise<Response>, more: object = {}, s: unknown = style()) =>
    renderToSVG({style: s, ...view, fetch: ((url: any, init: any) => fetch(String(url), init)) as typeof globalThis.fetch, ...more});
/** A body that sends one chunk and then does not end. */
const endless = () => new Response(new ReadableStream({start(c) { c.enqueue(bytes.subarray(0, 100)); }}));

test('server limits: a render within the limits is the same as before', async () => {
    const {svg, tiles} = await render(async () => new Response(bytes), {maxBytes: bytes.length, allowHosts: ['tiles.test'], timeout: 5000, requestTimeout: 5000});
    assert.deepEqual(tiles, ['https://tiles.test/14/4823/6160.pbf']);
    assert.match(svg, /<path fill="#00aaff"/);
    const plain = await render(async () => new Response(bytes), {timeout: 0, requestTimeout: 0});
    assert.equal(plain.svg, svg);
});

test('server limits: a response that does not end stops at requestTimeout, also when fetch does not follow the signal', async () => {
    const start = Date.now();
    let aborted = false;
    await assert.rejects(render(async (_url, init) => { init!.signal!.addEventListener('abort', () => { aborted = true; }); return endless(); }, {requestTimeout: 60}),
        /^Error: \[map-jr-gl\] E40025 server render: the request to https:\/\/tiles\.test\/14\/4823\/6160\.pbf took longer than the "requestTimeout" of 60 ms/);
    assert.ok(Date.now() - start < 3000);
    assert.ok(aborted, 'the request gets an abort signal');
    // A fetch that never answers at all.
    await assert.rejects(render(() => new Promise(() => {}), {requestTimeout: 60}), /"requestTimeout" of 60 ms/);
});

test('server limits: timeout is for all requests of a render together', async () => {
    // The style takes 80 ms, so the tile has 40 ms left, and its body does not end.
    const fetch = async (url: string) => {
        if (url.endsWith('style.json')) { await new Promise(r => setTimeout(r, 80)); return new Response(JSON.stringify(style())); }
        return endless();
    };
    const start = Date.now();
    await assert.rejects(render(fetch, {timeout: 120, requestTimeout: 5000}, 'https://styles.test/style.json'), /took longer than the "timeout" of 120 ms; the request to https:\/\/tiles\.test\/14\/4823\/6160\.pbf was not complete/);
    assert.ok(Date.now() - start < 3000);
});

test('server limits: a response larger than maxBytes rejects, with and without a content-length', async () => {
    const message = /the response of https:\/\/tiles\.test\/14\/4823\/6160\.pbf is larger than "maxBytes" \(1000 bytes\)/;
    let read = 0;
    const chunks = () => new Response(new ReadableStream({pull(c) { read += 400; c.enqueue(new Uint8Array(400)); }}));
    await assert.rejects(render(async () => chunks(), {maxBytes: 1000}), message);
    assert.ok(read <= 2000, `the body is not read to its end (${read} bytes read)`);
    let touched = false;
    const declared = new Response(new ReadableStream({pull() { touched = true; }}, {highWaterMark: 0}), {headers: {'content-length': '5000'}});
    await assert.rejects(render(async () => declared, {maxBytes: 1000}), message);
    assert.equal(touched, false, 'a body with a content-length over the limit is not read');
});

test('server limits: a host that is not in allowHosts is not requested', async () => {
    const requested: string[] = [];
    const fetch = async (url: string) => { requested.push(url); return new Response(bytes); };
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test']}, style('http://169.254.169.254/{z}/{x}/{y}.pbf')),
        /the host of http:\/\/169\.254\.169\.254\/14\/4823\/6160\.pbf is not in "allowHosts"\. Add "169\.254\.169\.254"/);
    assert.deepEqual(requested, []);
    // The URL of the style, and a host name in capitals in the list.
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test']}, 'https://styles.test/style.json'), /the host of https:\/\/styles\.test\/style\.json is not in "allowHosts"/);
    assert.deepEqual(requested, []);
    await render(fetch, {allowHosts: ['Tiles.Test']});
    assert.deepEqual(requested, ['https://tiles.test/14/4823/6160.pbf']);
});

test('server limits: each render of one style object fetches its GeoJSON again, within its own limits (#3219)', async () => {
    const geojson = {
        version: 8,
        sources: {g: {type: 'geojson', data: 'https://data.test/points.geojson'}},
        layers: [{id: 'g', type: 'circle', source: 'g'}],
    };
    const requested: string[] = [];
    let body = JSON.stringify({type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: center}}]});
    const fetch = async (url: string) => { requested.push(url); return new Response(body); };
    const first = await render(fetch, {allowHosts: ['data.test']}, geojson);
    assert.match(first.svg, /<circle/);
    assert.deepEqual(requested, ['https://data.test/points.geojson']);
    // A second render with an allowHosts that excludes the host, and one with a smaller maxBytes, reject.
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test']}, geojson), /^Error: \[map-jr-gl\] E20025 server render: the host of https:\/\/data\.test\/points\.geojson is not in "allowHosts"/);
    await assert.rejects(render(fetch, {maxBytes: 10}, geojson), /maxBytes/);
    // Data that changed at its URL is read again.
    body = JSON.stringify({type: 'FeatureCollection', features: []});
    const last = await render(fetch, {}, geojson);
    assert.doesNotMatch(last.svg, /<circle/);
    assert.deepEqual(requested, ['https://data.test/points.geojson', 'https://data.test/points.geojson', 'https://data.test/points.geojson']);
});

test('server limits: a data: URL passes allowHosts and counts for maxBytes, a blob: or file: URL gets a message (#3204)', async () => {
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='), c => c.charCodeAt(0));
    const dataURL = 'data:image/png;base64,' + btoa(String.fromCharCode(...png));
    const requested: string[] = [];
    const fetch = (url: string, init?: RequestInit) => { requested.push(url); return /^(data|blob):/.test(url) ? globalThis.fetch(url, init) : Promise.resolve(new Response(bytes)); };
    const picture = (url: string) => ({...style(), sources: {...style().sources, i: {type: 'image', url, coordinates: [[center[0] - 0.001, center[1] + 0.001], [center[0] + 0.001, center[1] + 0.001], [center[0] + 0.001, center[1] - 0.001], [center[0] - 0.001, center[1] - 0.001]]}},
        layers: [...style().layers, {id: 'i', type: 'raster', source: 'i'}]});
    const {svg} = await render(fetch, {allowHosts: ['tiles.test'], inlineImages: true}, picture(dataURL));
    assert.ok(svg.includes(`href="${dataURL}"`), 'the image of the data: URL is embedded');
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test'], inlineImages: true, maxBytes: png.length - 1}, picture(dataURL)), /is larger than "maxBytes"/);
    // A blob that the process of the server made is not read by a style under allowHosts, and without allowHosts it is.
    const blobURL = URL.createObjectURL(new Blob([png], {type: 'image/png'}));
    requested.length = 0;
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test'], inlineImages: true}, picture(blobURL)),
        new RegExp(`^Error: \\[map-jr-gl\\] E3204 server render: "allowHosts" refuses ${blobURL.replace(/[.:-]/g, '\\$&')}, because only an http: or https: URL`));
    assert.ok(!requested.includes(blobURL), 'the blob: URL is not requested');
    assert.ok((await render(fetch, {inlineImages: true}, picture(blobURL))).svg.includes(`href="${dataURL}"`));
    URL.revokeObjectURL(blobURL);
    requested.length = 0;
    await assert.rejects(render(fetch, {allowHosts: ['tiles.test']}, style('file:///etc/{z}/{x}/{y}.pbf')),
        /^Error: \[map-jr-gl\] E3204 server render: "allowHosts" refuses file:\/\/\/etc\/14\/4823\/6160\.pbf, because only an http: or https: URL of a listed host, or a data: URL, passes\. Write an http: or https: URL/);
    assert.deepEqual(requested, []);
    // A scheme with a host is refused too, although its host is in the list (#3221).
    for (const url of ['file://tiles.test/etc/hosts', 'ftp://tiles.test/tile.pbf'])
        await assert.rejects(render(fetch, {allowHosts: ['tiles.test']}, style(url)), /E3204 server render: "allowHosts" refuses (file|ftp):\/\/tiles\.test\//);
    assert.deepEqual(requested, []);
});

test('server limits: a redirect is followed only to a host in allowHosts', async () => {
    const requested: string[] = [], modes: unknown[] = [];
    const to = (location: string) => async (url: string, init?: RequestInit) => {
        requested.push(url); modes.push(init?.redirect);
        return url.startsWith('https://tiles.test/') ? new Response(null, {status: 302, headers: {location}}) : new Response(bytes);
    };
    await assert.rejects(render(to('http://localhost:9200/secret'), {allowHosts: ['tiles.test']}), /the host of http:\/\/localhost:9200\/secret is not in "allowHosts"/);
    assert.deepEqual(requested, ['https://tiles.test/14/4823/6160.pbf']);
    assert.deepEqual(modes, ['manual']);
    // An allowed host, with a relative location.
    requested.length = 0;
    const {tiles} = await render(to('//mirror.test/tile.pbf'), {allowHosts: ['tiles.test', 'mirror.test']});
    assert.deepEqual(requested, ['https://tiles.test/14/4823/6160.pbf', 'https://mirror.test/tile.pbf']);
    assert.equal(tiles.length, 1);
    // A redirect to a file: URL has no host (#3204); a redirect to a data: URL reaches no host and passes.
    requested.length = 0;
    await assert.rejects(render(to('file:///etc/passwd'), {allowHosts: ['tiles.test']}), /E3204 server render: "allowHosts" refuses file:\/\/\/etc\/passwd, because only an http: or https: URL/);
    assert.deepEqual(requested, ['https://tiles.test/14/4823/6160.pbf']);
    await assert.rejects(render(to('ftp://tiles.test/tile.pbf'), {allowHosts: ['tiles.test']}), /E3204 server render: "allowHosts" refuses ftp:\/\/tiles\.test\/tile\.pbf/);
    const tile = 'data:application/x-protobuf;base64,' + Buffer.from(bytes).toString('base64');
    const viaData = await render(async (url, init) => url.startsWith('data:') ? globalThis.fetch(url, init) : to(tile)(url, init), {allowHosts: ['tiles.test']});
    assert.match(viaData.svg, /<path fill="#00aaff"/);
    // A redirect that does not end.
    await assert.rejects(render(async () => new Response(null, {status: 302, headers: {location: '/again'}}), {allowHosts: ['tiles.test']}), /was redirected more than 5 times/);
    // A fetch that follows the redirect itself: the response says where it came from.
    const followed = new Response(bytes);
    Object.defineProperty(followed, 'url', {value: 'http://localhost:9200/secret'});
    await assert.rejects(render(async () => followed, {allowHosts: ['tiles.test']}), /the host of http:\/\/localhost:9200\/secret is not in "allowHosts"/);
    // Without allowHosts the redirect stays with fetch, as before.
    modes.length = 0;
    await render(async (_url, init) => { modes.push(init?.redirect); return new Response(bytes); });
    assert.deepEqual(modes, [undefined]);
});

test('server limits: a wrong value of an option gets a message', async () => {
    const fetch = async () => new Response(bytes);
    await assert.rejects(render(fetch, {timeout: -1}), /"timeout" is -1\. Pass a number that is 0 \(no limit\) or more/);
    await assert.rejects(render(fetch, {maxBytes: '1MB'}), /"maxBytes" is 1MB/);
    await assert.rejects(render(fetch, {allowHosts: ['https://tiles.test']}), /"allowHosts" is \["https:\/\/tiles\.test"\]\. Pass a list of host names without a scheme/);
    await assert.rejects(render(fetch, {allowHosts: 'tiles.test'}), /"allowHosts" is "tiles\.test"/);
});

test('server limits: a view that needs more than maxTiles tiles rejects fast, by size, by pitch and by maxTiles', async () => {
    const never = async () => new Response(null, {status: 204});
    for (const more of [{zoom: 14, width: 16384, height: 16384}, {zoom: 14, width: 16000, height: 16000, pitch: 60}, {zoom: 14, width: 3000, height: 3000, maxTiles: 10}]) {
        const start = Date.now();
        await assert.rejects(render(never, more), /^Error: \[map-jr-gl\] E3243 server render: the view needs more than the "maxTiles" of \d+ tiles from the source "s"\. /);
        assert.ok(Date.now() - start < 1000);
    }
    // A high pitch at a low zoom stays within the default.
    const {tiles} = await render(async () => new Response(null, {status: 204}), {zoom: 2, pitch: 85, maxPitch: 85, width: 800, height: 600});
    assert.ok(tiles.length > 0 && tiles.length < 1000);
});
