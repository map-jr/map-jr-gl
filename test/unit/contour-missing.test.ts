// Where the elevation source has no tile at the zoom that contour lines need, a tile of a lower zoom gives the heights, and the
// lines meet where the two zooms do (#5652).
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contourTile} from '../../src/tiles/contour.ts';
import {rgbaPNG} from '../png.mjs';
import {PortBackend, serveTiles, TileBuilder, type Hub} from '../../src/tiles/tiles.ts';

(globalThis as {__DEV__?: boolean}).__DEV__ = true;
let P = 64;
const E = 2 ** 20;
type Has = (z: number, x: number, y: number) => boolean;
/** Hills in the units of the tile 100 / 200 of zoom 12, as a tile shows them: each zoom has other details, and its heights are a little higher than those of the zoom above. */
const height = (z: number, x: number, y: number) => 2000 + 260 * Math.sin(x * 5 + 1) + 190 * Math.cos(y * 6) + 7 * (z - 12) + 6 * Math.sin(x * 5 * 2 ** (z - 8) + z) * Math.cos(y * 4 * 2 ** (z - 8));
const dem = (z: number, x: number, y: number, f = height) => {
    const data = new Float32Array(P * P), s = 2 ** (z - 12);
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) data[j * P + i] = f(z, (x + (i + 0.5) / P) / s - 100, (y + (j + 0.5) / P) / s - 200);
    return {width: P, height: P, data};
};
const cfg = {tiles: ['https://example.com/{z}/{x}/{y}'], encoding: 'terrarium' as const, demMaxzoom: 14, demMinzoom: 0,
    thresholds: {0: [20, 100]}, multiplier: 1, overzoom: 1, contourLayer: 'contours', elevationKey: 'ele', levelKey: 'level'};
const parts = (url: string) => url.split('/').slice(-3).map(parseFloat) as [number, number, number];
/** The lines of a tile, with the points in units of 1 / E of the tile, and the addresses that it asked for. */
const lines = async (has: Has, z: number, x: number, y: number, more: Partial<typeof cfg> & {tms?: boolean} = {}, f = height) => {
    const asked: string[] = [], c = {...cfg, ...more};
    const layers = await contourTile(c, z, x, y, async url => {
        const [tz, tx, row] = parts(url), ty = c.tms ? 2 ** tz - 1 - row : row;
        asked.push(`${tz}/${tx}/${ty}`);
        return has(tz, tx, ty) ? dem(tz, tx, ty, f) : null;
    });
    return Object.assign((layers.contours?.features ?? []).map(l => {
        const p: number[] = [];
        l.geometry(E, p, []);
        return {ele: l.properties.ele as number, points: Array.from({length: p.length / 2}, (_, i) => [p[i * 2]!, p[i * 2 + 1]!] as const)};
    }), {asked});
};
/** Where the lines reach one edge of the tile: the elevation and the position on the edge. */
const ends = (all: Awaited<ReturnType<typeof lines>>, axis: 0 | 1, edge: number) => [...new Set(all.flatMap(l => l.points.filter(p => p[axis] === edge).map(p => `${l.ele}:${p[1 - axis]}`)))].sort();

// The tiles of the zooms 13 and 14 around the corner where 4 of them meet: 201 / 401 at zoom 13, and 402 / 802 at zoom 14.
const cases: Record<string, Has> = {
    'one tile is missing': (z, x, y) => z < 14 || z === 14 && !(x === 402 && y === 802),
    'one tile is there': (z, x, y) => z < 14 || z === 14 && x === 402 && y === 802,
    'two tiles that touch at a corner are there': (z, x, y) => z < 14 || z === 14 && (x + y) % 2 === 0,
    'the tiles of one side are missing': (z, x) => z < 14 || z === 14 && x < 402,
    'the tiles are missing at two zooms on one side, and at one zoom on the other': (z, x, y) => z < 13 || z === 13 && x < 201 || z === 14 && x < 402 && y < 802,
    'every tile is missing at two zooms': z => z < 13,
    'the nearest tile is five zooms above': (z, x) => z < 10 || z === 14 && x < 402,
    'some tiles are missing at every zoom': (z, x) => z === 14 && x < 402 || z === 13 && x < 200,
};
for (const [name, has] of Object.entries(cases)) test(`contours: the lines meet at the edges and at the corner where ${name}`, async () => {
    for (const [z, more] of [[15, {}], [14, {}], [14, {overzoom: 0}], [15, {overzoom: 0}], [16, {}], [18, {}], [15, {tms: true}], [15, {overzoom: 2, demMaxzoom: 15}]] as const) {
        const k = 2 ** (z - 14), n = Math.max(1, 402 * k), m = 802 * k, at = `zoom ${z} ${JSON.stringify(more)}`;
        const [a, b, c, d] = await Promise.all([[n - 1, m - 1], [n, m - 1], [n - 1, m], [n, m]].map(([x, y]) => lines(has, z, x!, y!, more)));
        const none = 'some tiles are missing at every zoom' === name;
        if (!none) for (const t of [a!, b!, c!, d!]) assert.ok(t.length, `a tile has no lines at ${at}`);
        for (const [one, two, axis] of [[a!, b!, 0], [c!, d!, 0], [a!, c!, 1], [b!, d!, 1]] as const) if (!none || one.length && two.length) {
            assert.deepEqual(ends(two, axis, 0), ends(one, axis, E), at);
        }
    }
});

test('contours: a line has no step where it goes from one zoom of the elevation to a lower one', async t => {
    P = 256;
    t.after(() => { P = 64; });
    // A plane that falls 10 m for each pixel of zoom 14 to the south. The tiles of zoom 14 are 80 m higher: their lines are 8 pixels farther south.
    const plane = (z: number, _x: number, y: number) => 6000 - y * 4 * P * 10 + (z > 13 ? 80 : 0);
    for (const [z, k] of [[14, 1], [15, 2]] as const) {
        const more = {overzoom: z - 14, thresholds: {0: [100]}}, there = await lines((z, x) => z < 14 || x < 402, z, 402 * k - 1, 802 * k, more, plane);
        const crossing = there.filter(l => l.points.some(p => p[0] === E) && l.points.some(p => p[0] === 0));
        assert.ok(crossing.length > 1);
        for (const {points} of crossing) {
            let steepest = 0;
            for (let i = 1; i < points.length; i++) steepest = Math.max(steepest, Math.abs(points[i]![1] - points[i - 1]![1]) / Math.max(1, Math.abs(points[i]![0] - points[i - 1]![0])));
            // (The change takes 16 pixels here, for a shift of 8. A step takes one or two.)
            assert.ok(steepest < 1.5, `the line climbs ${steepest.toFixed(1)} pixels in one`);
        }
    }
});

test('contours: the lines of a lower zoom are those of its heights', async () => {
    const plane = (_z: number, x: number, y: number) => 3000 + 900 * x - 700 * y;
    const deep = await lines(() => true, 15, 803, 1605, {}, plane), low = await lines(z => z <= 11, 15, 803, 1605, {}, plane);
    assert.ok(deep.length > 3);
    assert.deepEqual(low.map(l => l.ele).sort(), deep.map(l => l.ele).sort());
    for (const l of low) for (const [i, p] of [l.points[0]!, l.points.at(-1)!].entries()) {
        const o = deep.find(d => d.ele === l.ele)!, q = i ? o.points.at(-1)! : o.points[0]!;
        assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < E / 1000, `${l.ele}: ${p} and ${q}`);
    }
});

/** A contour tile of a world whose elevation tile (`z`, `x`, `y`) is `tile(z, x, y)`: the data, null (404) or an error (503). */
const raw = async (tile: (z: number, x: number, y: number) => {width: number; height: number; data: Float32Array} | null | Error, z: number, x: number, y: number, more: Partial<typeof cfg> = {}) => {
    const layers = await contourTile({...cfg, ...more}, z, x, y, async url => {
        const t = tile(...parts(url));
        if (t instanceof Error) throw t;
        return t;
    });
    return Object.assign((layers.contours?.features ?? []).map(l => {
        const p: number[] = [];
        l.geometry(E, p, []);
        return {ele: l.properties.ele as number, points: Array.from({length: p.length / 2}, (_, i) => [p[i * 2]!, p[i * 2 + 1]!] as const)};
    }), {asked: [] as string[]});
};
/** A tile of `width` pixels with the heights `f` of its place in the world (0 to 1 from north to south and from west to east). */
const sized = (width: number, z: number, x: number, y: number, f: (u: number, v: number) => number) => {
    const data = new Float32Array(width * width);
    for (let j = 0; j < width; j++) for (let i = 0; i < width; i++) data[j * width + i] = f((x + (i + 0.5) / width) / 2 ** z, (y + (j + 0.5) / width) / 2 ** z);
    return {width, height: width, data};
};

test('contours: tiles of different sizes, at one zoom and between zooms, give the heights of their own pixels', async () => {
    // A slope to the south of 1000 m for each tile of zoom 10, so that each line lies at a known latitude.
    const slope = (_u: number, v: number) => (v * 1024 - 512) * 1000;
    const widths: Record<string, (z: number, x: number) => number> = {
        'the lower zoom has half the size': z => z < 10 ? 32 : 64,
        'the lower zoom has twice the size': z => z < 10 ? 128 : 64,
        'every other tile has half the size': (_z, x) => x % 2 ? 32 : 64,
    };
    for (const [name, width] of Object.entries(widths)) for (const missing of [true, false]) {
        const tile = (z: number, x: number, y: number) => missing && z === 10 && x === 514 && y === 514 ? null : sized(width(z, x), z, x, y, slope);
        for (const x of [1027, 1028, 1029, 1030]) {
            const got = await raw(tile, 11, x, 1028, {demMaxzoom: 10, thresholds: {0: [100, 500]}});
            assert.ok(got.length >= 4, `${name}: ${x}`);
            for (const l of got) for (const [, at] of l.points) assert.ok(Math.abs(at - (((l.ele / 1000 + 512) / 1024) * 2 ** 11 - 1028) * E) < E / 200, `${name}, ${missing ? 'with' : 'without'} a missing tile: ${l.ele} at ${at / E} in ${x}`);
        }
    }
});

test('contours: the lines meet at the edges and at the corner of tiles of different sizes', async () => {
    const f = (u: number, v: number) => 2000 + 260 * Math.sin(u * 4096 * 5 + 1) + 190 * Math.cos(v * 4096 * 6);
    for (const [width, has] of [
        [(x: number, y: number) => x % 2 ? 32 : 64, () => true],
        [(x: number, y: number) => y % 2 ? 128 : 64, () => true],
        [(x: number, y: number) => x % 2 && y % 2 ? 32 : 64, (x: number) => x !== 401],
    ] as [(x: number, y: number) => number, (x: number, y: number) => boolean][]) for (const overzoom of [0, 1]) for (const z of [13, 15]) {
        const demMaxzoom = 13 - overzoom, s = 2 ** (z - demMaxzoom), X = 201 * 2 ** (z - 12), n = X - (X % s);
        const tile = (tz: number, x: number, y: number) => tz === demMaxzoom && !has(x, y) ? null : sized(width(x, y), tz, x, y, f);
        const [a, b, c, d] = await Promise.all([[n - 1, 2 * n - 1], [n, 2 * n - 1], [n - 1, 2 * n], [n, 2 * n]].map(([x, y]) => raw(tile, z, x!, y!, {demMaxzoom, overzoom})));
        for (const [one, two, axis] of [[a!, b!, 0], [c!, d!, 0], [a!, c!, 1], [b!, d!, 1]] as const) {
            assert.ok(one.length && two.length);
            // (The heights of a shared edge are rounded in another order, so the ends can differ by a millionth of a tile.)
            const A = ends(two, axis, 0), B = ends(one, axis, E), [ea, at] = [(v: string) => v.split(':')[0], (v: string) => +v.split(':')[1]!];
            assert.ok(A.length === B.length && A.every((v, i) => ea(v) === ea(B[i]!) && Math.abs(at(v) - at(B[i]!)) <= 4), `zoom ${z}, overzoom ${overzoom}: ${A} against ${B}`);
        }
    }
});

// (The edge pixels of a tile stand in for what is not there, so the lines are those beside a tile that repeats them.)
for (const [name, gone] of [['past the first row of the world', false], ['beside a tile whose request fails', true]] as const) test(`contours: ${name}, the edge pixels of the tile stand in`, async () => {
    const own = sized(P, 12, 401, 5, (u, v) => 2000 + 260 * Math.sin(u * 4096 * 5 + 1) + 190 * Math.cos(v * 4096 * 40));
    const repeat = {...own, data: Float32Array.from({length: P * P}, (_, i) => own.data[i % P]!)};
    for (const demMaxzoom of [12, 14]) {
        const overzoom = demMaxzoom === 12 ? 1 : 3, at = (row: number, north: typeof own | Error) => raw((_z, _x, y) => y === row ? own : (assert.ok(y === row - 1), north), 15, 401 * 8 + 3, row * 8, {demMaxzoom, overzoom});
        const want = await at(5, repeat), got = await (gone ? at(5, new Error('503')) : at(0, repeat));
        assert.ok(want.length);
        assert.deepEqual([...got], [...want], `demMaxzoom ${demMaxzoom}`);
    }
});

test('contours: the search for a lower tile ends at the minzoom of the source and 10 zooms above, and a tile with every neighbor asks for no lower one', async () => {
    const chain = (all: {asked: string[]}) => all.asked.map(u => +u.split('/')[0]!);
    const none = await lines(() => false, 15, 803, 1605, {demMinzoom: 9});
    assert.deepEqual([none.length, chain(none)], [0, [14, 13, 12, 11, 10, 9]]);
    assert.equal(Math.min(...chain(await lines(() => false, 15, 803, 1605))), 4);
    assert.ok((await lines(z => z === 4, 15, 803, 1605, {thresholds: {0: [1]}})).asked.includes('4/0/0'));
    const full = await lines(() => true, 15, 803, 1605);
    assert.deepEqual(full.asked.sort(), ['14/401/802', '14/401/803', '14/402/802', '14/402/803'].sort());
});

test('contours: a request that fails is no missing tile, and a missing tile and its lower tile are requested once', async () => {
    const counts = new Map<string, number>();
    let status = 503, bad = 14;
    const pixels = new Uint8Array(P * P * 4);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) pixels.set([128 + (x >> 4), (x * 16 + y) & 255, 0, 255], (y * P + x) * 4);
    const b = new TileBuilder((async (url: string) => {
        const [z] = parts(url);
        counts.set(url, (counts.get(url) ?? 0) + 1);
        return z === bad ? new Response(null, {status}) : z > 12 ? new Response(null, {status: 404}) : new Response(new Uint8Array([1]));
    }) as unknown as typeof fetch);
    b.decodeImage = () => ({width: P, height: P, data: pixels});
    b.setContours({hills: cfg});
    // (The lines themselves are read here, with no layer to build.)
    const tile = (x: number, y: number) => (b as unknown as {contour(url: string): Promise<{layers: Record<string, {features: unknown[]}>}>}).contour(`contour://hills/15/${x}/${y}`);
    await assert.rejects(tile(804, 1604), /503/);
    assert.deepEqual([...counts.keys()].map(u => parts(u)[0]), [14], 'the failure asks for no lower tile');
    bad = 12;
    await assert.rejects(tile(804, 1604), /503/, 'nor does the failure of a lower tile give an empty tile');
    bad = -1;
    assert.ok((await tile(804, 1604)).layers.contours!.features.length);
    counts.clear();
    for (let y = 1600; y < 1624; y++) for (let x = 800; x < 824; x++) await tile(x, y);
    assert.deepEqual([...counts].filter(([, n]) => n > 1), []);
});

test('contours: the tile workers of a map request a missing tile once between them, and the failure of one is not final for the others', async () => {
    for (const status of [404, 503]) {
        const calls = new Map<string, number>(), hub: Hub = new Map(), was = globalThis.fetch;
        const backends = [0, 1, 2].map(() => {
            const {port1, port2} = new MessageChannel();
            serveTiles(port2 as any);
            const b = new PortBackend(port1 as any);
            b.hub = hub;
            b.setContours({hills: cfg});
            return {b, close: () => { port1.close(); port2.close(); }};
        });
        globalThis.fetch = (async (url: string) => (calls.set(String(url), (calls.get(String(url)) ?? 0) + 1), await new Promise(r => setTimeout(r, 20)), new Response(null, {status}))) as typeof fetch;
        try {
            const tiles = backends.map(({b}) => b.query('contour://hills/15/804/1604', {source: 'hills', z: 15, x: 804, y: 1604, px: 0, py: 0, radius: 1}).then(f => f.length, (e: Error) => e.message));
            const got = await Promise.all(tiles);
            const counts = [...calls.values()];
            if (status === 404) assert.deepEqual([got, counts], [[0, 0, 0], Array(11).fill(1)]);
            else assert.ok(got.every(m => /503/.test(String(m))) && counts.join() === '3', `${got} ${counts}`);
        } finally { globalThis.fetch = was; for (const {close} of backends) close(); }
    }
});

test('contours: the server renderer draws the lines of a lower zoom where a tile is missing', async () => {
    const {renderToSVG} = await import('../../src/server.ts'), X = 2412, Y = 3079;
    const fetch = (async (url: string) => {
        const [z, x, y] = parts(String(url)), s = 8192 / 2 ** z;
        if (z > 12 && x * s >= X) return new Response(null, {status: 404});
        return new Response(rgbaPNG(64, 64, (_i: number, j: number) => { const h = 33768 - Math.round(400 * ((y + (j + 0.5) / 64) * s - Y)); return [h >> 8, h & 255, 0, 255]; }), {headers: {'content-type': 'image/png'}});
    }) as unknown as typeof globalThis.fetch;
    const draw = async (east: number) => (await renderToSVG({width: 200, height: 200, center: [(X + east) / 8192 * 360 - 180, 40.7085], zoom: 14, fetch, style: {version: 8,
        sources: {dem: {type: 'raster-dem', tiles: ['https://example.com/{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, maxzoom: 14}, c: {type: 'contour', source: 'dem', thresholds: {0: [20, 100]}}},
        layers: [{id: 'c', type: 'line', source: 'c', 'source-layer': 'contours'}]} as any})).svg;
    assert.match(await draw(-0.5), /<path[^>]* d="M/);
    assert.match(await draw(0.5), /<path[^>]* d="M/);
});
