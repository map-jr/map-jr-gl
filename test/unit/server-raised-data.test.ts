// The server render learns a `symbol-height-offset` from the data once a tile is built, and then asks for the tiles of the
// symbols that it raises into view, as the map does (#6033).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

// (The tile fetch reads `__DEV__`, which the build defines.)
(globalThis as any).__DEV__ = false;

const varint = (n: number): number[] => n < 128 ? [n] : [n % 128 | 128, ...varint(Math.floor(n / 128))];
const ld = (field: number, body: number[]): number[] => [field << 3 | 2, ...varint(body.length), ...body];
const str = (field: number, s: string) => ld(field, [...new TextEncoder().encode(s)]);
const double = (v: number) => [3 << 3 | 1, ...new Uint8Array(Float64Array.of(v).buffer)];
/** A tile of the layer "p" with one point for each `[name, h, x, y]`, in tile units. */
const mvt = (points: [string, number | string, number, number][]) => Uint8Array.from(ld(3, [
    0x78, 2, ...str(1, 'p'),
    ...points.flatMap(([, , x, y], i) => ld(2, [0x18, 1, ...ld(2, [0, i * 2, 1, i * 2 + 1]), ...ld(4, [9, ...varint(x * 2), ...varint(y * 2)])])),
    ...str(3, 'n'), ...str(3, 'h'),
    ...points.flatMap(([n, h]) => [...ld(4, str(1, n)), ...ld(4, typeof h === 'string' ? str(1, h) : double(h))]),
    0x28, 0x80, 0x20,
]));

const merc = ([lng, lat]: number[]) => [(lng + 180) / 360, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2];
// (The place of each view is in a tile that only the height of "X" brings.)
const flat = {center: [2.56, 46.052], zoom: 10, bearing: 46, pitch: 80, maxPitch: 85, place: [2.25, 45.82]};
const globe = {center: [2.3522, 52.0566], zoom: 4.3, bearing: 179.9, pitch: 95, maxPitch: 179, place: [2.3522, 45.9188]};

type Opts = {view?: typeof flat; off?: unknown; h?: number | string; other?: (z: number, x: number, y: number) => number | string; fail?: (url: string) => boolean; missing?: (url: string) => boolean; sparse?: boolean; extra?: object};
/** Each tile has a point "o" at its middle, with the height `other` (that of "X" by default), and the tile of the place has "X" too. */
const render = async ({view = flat, off = ['get', 'h'], h = 5000, other = () => h, fail, missing, sparse, extra}: Opts) => {
    const {place, ...camera} = view;
    const asked: string[] = [], warnings: string[] = [], warn = console.warn;
    const fetch = (async (url: string) => {
        asked.push(url);
        if (fail?.(url)) return new Response('', {status: 500});
        if (missing?.(url)) return new Response('', {status: 404});
        const [z, x, y] = url.match(/\d+/g)!.map(Number), n = 2 ** z, [mx, my] = merc(place);
        const points: [string, number | string, number, number][] = [['o', other(z, x, y), 2048, 2048]];
        if (Math.floor(mx * n) === x && Math.floor(my * n) === y) points.push(['X', h, Math.floor((mx * n - x) * 4096), Math.floor((my * n - y) * 4096)]);
        return new Response(mvt(points));
    }) as typeof globalThis.fetch;
    console.warn = (m: string) => { warnings.push(m); };
    try {
        const {svg, tiles} = await renderToSVG({width: 500, height: 500, fetch, ...camera, ...extra, style: {
            version: 8, ...view === globe && {projection: {type: 'globe'}},
            sources: {s: {type: 'vector', tiles: ['https://t.test/{z}/{x}/{y}.pbf'], maxzoom: 18, sparse}},
            layers: [{id: 'air', type: 'symbol', source: 's', 'source-layer': 'p', layout: {'text-field': ['get', 'n'], 'text-font': ['Arial'], 'text-allow-overlap': true, 'symbol-height-offset': off, 'symbol-height-anchor': 'absolute'}}],
        }} as never);
        return {x: />X</.test(svg), asked, tiles, warnings};
    } finally { console.warn = warn; }
};

for (const [name, view, h] of [['a flat map with a pitch', flat, 5000], ['the globe', globe, 5e5]] as const) {
    test(`server render on ${name}: a symbol with a height from the data has its tile while its ground is out of view (#6033)`, async () => {
        const got = await render({view, h}), low = await render({view, h: 0});
        assert.equal(got.x, true);
        assert.equal(low.x, false);
        assert.deepEqual(got.asked.slice(0, low.asked.length), low.asked);
        assert.ok(got.asked.length > low.asked.length);
        assert.deepEqual([...got.tiles].sort(), [...got.asked].sort());
        assert.deepEqual(got.warnings, []);
    });
}

test('server render: a higher point in a tile of the second pass brings a third, and no more (#6033)', async () => {
    // (The tiles that a fixed height of 0, 5 km and 50 km asks for on the globe, each set with the one before it.)
    const at = async (off: number) => (await render({view: globe, off})).asked;
    const [none, low, mid, high] = [await at(0), await at(5e3), await at(5e4), await at(2e6)];
    assert.ok(none.length < low.length && low.length < mid.length && mid.length < high.length);
    const got = await render({view: globe, h: 0, other: (z, x, y) => { const url = `https://t.test/${z}/${x}/${y}.pbf`; return none.includes(url) ? 5e3 : low.includes(url) ? 5e4 : 2e6; }});
    assert.deepEqual([...got.asked].sort(), [...mid].sort());
});

test('server render: a height that is no number, or below the ground, adds no tile, and 1e12 m does not stop the render (#6033)', async () => {
    const low = await render({h: 0});
    for (const h of [NaN, 'high', -5000]) assert.deepEqual((await render({h})).asked, low.asked, String(h));
    for (const view of [flat, globe]) assert.deepEqual((await render({view, h: 1e12})).warnings, []);
});

for (const [name, view, h] of [['a flat map with a pitch', flat, 5000], ['the globe', globe, 5e5]] as const) {
    test(`server render on ${name}: the tiles of a raised symbol past "maxTiles" are left out, with one warning (#6033)`, async () => {
        const inView = (await render({view, h: 0})).asked;
        for (const height of [h, 1e12]) for (const off of [['get', 'h'], height]) {
            // (The height of the data is in the tiles of the view, and a fixed height is in the style.)
            const got = await render({view, h: height, off, extra: {maxTiles: inView.length}});
            assert.deepEqual(got.asked, inView, `${height} ${off}`);
            assert.equal(got.warnings.length, 1, String(got.warnings));
            assert.match(got.warnings[0], /^\[map-jr-gl\] E6033 .*the source "s".*"maxTiles" of \d+ tiles.*Pass a larger "maxTiles"/);
            const one = await render({view, h: height, off, extra: {maxTiles: inView.length + 1}});
            assert.equal(one.asked.length, inView.length + 1);
            assert.ok(one.warnings.length <= 1, String(one.warnings));
        }
        // (E3243 stays for the tiles in view. The cover of the globe takes lower levels instead.)
        if (view === flat) await assert.rejects(render({view, h, extra: {maxTiles: inView.length - 1}}), /E3243 .*"maxTiles" of \d+ tiles from the source "s"/);
    });
}

test('server render: a tile that only a raised symbol needs and that fails leaves the render, with one warning (#6033)', async () => {
    const inView = (await render({h: 0})).asked;
    for (const off of [['get', 'h'], 5000]) {
        const got = await render({off, fail: url => !inView.includes(url)});
        assert.equal(got.x, false);
        assert.equal(got.warnings.length, 1, String(got.warnings));
        assert.match(got.warnings[0], /^\[map-jr-gl\] E6033 .*https:\/\/t\.test\/.*HTTP 500/);
    }
});

test('server render: the missing ancestors of a raised tile of a "sparse" source do not pass "maxTiles" (#6033)', async () => {
    const inView = (await render({h: 0})).asked, sparse = true;
    // (The raised tile answers 404, and its ancestor is a tile of the view or one request more.)
    const got = await render({h: 5000, sparse, missing: url => !inView.includes(url), extra: {maxTiles: inView.length + 1}});
    assert.equal(got.asked.length, inView.length + 1);
});
