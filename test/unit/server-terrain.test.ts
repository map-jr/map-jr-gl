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

test('the center is on the ground at the level of the elevation tiles that the map reads (#3586)', async () => {
    // Each level of the elevation tiles is flat at 100 m for each level (level 11 at 1100 m), so that the height of the center
    // says which level was read. At zoom 12.5 and pitch 50 the cover at the center has level 13 once the heights are known
    // (`coverLevel` of the engine with `heightAt`), so the map reads level 12 (`demLevel`). The first choice of the server has
    // no heights and gives 12 there, which read level 11 before #4860. A pitched view asks for no level above 12.
    // Where the source has no tile of level 12 (404), level 11 stands in, as in the map.
    for (const missing of [null, 12]) {
        const levels = new Set<number>();
        const flatFetch = (async (input: RequestInfo | URL) => {
            const z = +/(\d+)\/\d+\/\d+\.png$/.exec(String(input))![1], e = 100 * z + 32768;
            levels.add(z);
            return z === missing ? new Response('', {status: 404}) : new Response(png(8, 8, () => [Math.floor(e / 256), e % 256, 0]) as BodyInit);
        }) as typeof fetch;
        const at = {...view, zoom: 12.5, fetch: flatFetch}, want = missing ? 1100 : 1200;
        const ground = circleY((await renderToSVG(at)).svg), held = circleY((await renderToSVG({...at, centerElevation: want})).svg);
        assert.ok(Math.abs(held - ground) < 0.01, `center on the ground ${ground}, center at ${want} m ${held}`);
        assert.ok(Math.max(...levels) <= 12 && levels.has(12 - +!!missing), `levels ${[...levels]}`);
    }
});

test('a failed or refused elevation tile draws its ground at sea level and warns once with E3212', async () => {
    const flat = await renderToSVG({...view, terrain: null, fetch: demFetch});
    const failing = (async () => new Response('no', {status: 500})) as typeof fetch;
    for (const options of [{fetch: failing}, {fetch: demFetch, allowHosts: ['tiles.test']}]) {
        const {result, told} = await warnings(() => renderToSVG({...view, ...options}));
        assert.equal(told.length, 1, told.join('\n'));
        assert.match(told[0], /^\[map-jr-gl\] E3212 server render: the elevation tile https:\/\/dem\.test\/\d+\/\d+\/\d+\.png of the source "dem" was not loaded, so the render draws its ground from the level above or at sea level/);
        assert.equal(circleY(result.svg), circleY(flat.svg));
    }
});

test('the elevation tiles of both choices count against one "maxTiles"', async () => {
    // The tile under the center is 6000 m high and the others are at sea level, so the second choice, with the center on
    // the ground, reaches further than the first: 12 tiles in the first choice and 13 in all at this view.
    const tile = (e: number) => png(8, 8, () => [Math.floor((e + 32768) / 256), (e + 32768) % 256, 0]), high = tile(6000), low = tile(0);
    const mx = mercX(center[0]), my = mercY(center[1]);
    const one = {...style, sources: {dem: style.sources.dem}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    for (const maxTiles of [1000, 11, 12]) {
        const urls = new Set<string>();
        const fetchDEM = (async (input: RequestInfo | URL) => {
            urls.add(String(input));
            const [z, x, y] = /(\d+)\/(\d+)\/(\d+)\.png$/.exec(String(input))!.slice(1).map(Number);
            return new Response((x === Math.floor(mx * 2 ** z) && y === Math.floor(my * 2 ** z) ? high : low) as BodyInit);
        }) as typeof fetch;
        const render = renderToSVG({style: one, center, zoom: 13, pitch: 60, width: 800, height: 600, maxTiles, fetch: fetchDEM});
        if (maxTiles === 1000) { await render; assert.equal(urls.size, 13); continue; }
        await assert.rejects(render, /E3243 server render: the view needs more than the "maxTiles" of \d+ tiles from the source "dem"/);
        assert.ok(urls.size <= maxTiles, `${urls.size} elevation tiles with maxTiles ${maxTiles}`);
    }
});

test('"maxTiles" counts the elevation tiles that are requested, not the ground tiles that read them', async () => {
    // At pitch 60 with elevation tiles of 512 px, many ground tiles read one elevation tile one level less detailed, so the view
    // has more ground tiles than elevation tiles. A "maxTiles" of exactly the elevation tiles renders, and one less rejects
    // without requesting more than it allows (a ground tile that read the same tile as the one that passed it requested it before).
    const one = {...style, sources: {dem: {...style.sources.dem, tileSize: 512}}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#fff'}}]};
    const run = async (maxTiles: number) => {
        const urls = new Set<string>(), fetchDEM = (async (input: RequestInfo | URL) => { urls.add(String(input)); return demFetch(input); }) as typeof fetch;
        const render = renderToSVG({style: one, center, zoom: 12.5, pitch: 60, width: 1024, height: 768, maxTiles, fetch: fetchDEM});
        return {render, urls};
    };
    const all = await run(1000);
    await all.render;
    const need = all.urls.size;
    assert.ok(need >= 4 && need <= 20, String(need));
    const exact = await run(need);
    await exact.render;
    assert.equal(exact.urls.size, need);
    const less = await run(need - 1);
    await assert.rejects(less.render, /E3243 server render: the view needs more than the "maxTiles" of \d+ tiles from the source "dem"/);
    assert.ok(less.urls.size <= need - 1, `${less.urls.size} elevation tiles with maxTiles ${need - 1}`);
});

/** The triangles of the raster cells on 3D terrain, in the order of the SVG: their corners on the screen. */
function triangles(svg: string) {
    return [...svg.matchAll(/<g transform="matrix\(([^)]*)\)" clip-path="url\(#t([01])\)">/g)].map(m => {
        const [a, b, c, d, e, f] = m[1].split(' ').map(Number), at = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];
        // (The clip t0 keeps the triangle (0, 0), (1, 0), (0, 1) of the unit square, and t1 the triangle (1, 1), (0, 1), (1, 0).)
        return m[2] === '0' ? [at(0, 0), at(1, 0), at(0, 1)] : [at(1, 1), at(0, 1), at(1, 0)];
    });
}
const imagery = {...style, sources: {dem: style.sources.dem, r: {type: 'raster', tiles: ['https://img.test/{z}/{x}/{y}.png'], tileSize: 256}}, layers: [{id: 'r', type: 'raster', source: 'r'}]};

test('the raster cells on 3D terrain are triangles that meet without a gap', async () => {
    const tris = triangles((await renderToSVG({...view, style: imagery, fetch: demFetch})).svg);
    assert.ok(tris.length > 100, `${tris.length} triangles`);
    // Each edge, by its two ends on the screen: an edge inside the ground is drawn by the triangles on both of its sides,
    // so the two triangles of a cell and two neighboring cells have the same ends where they meet. (One affine map for a
    // cell that is not a parallelogram on the screen left a triangle of the background between cells.)
    const key = (p: number[], q: number[]) => [p, q].map(v => v.map(n => Math.round(n)).join(',')).sort().join(' ');
    const edges = new Map<string, number>();
    for (const [p, q, r] of tris) for (const [s, t] of [[p, q], [q, r], [r, p]]) edges.set(key(s, t), (edges.get(key(s, t)) ?? 0) + 1);
    const shared = [...edges.values()].filter(n => n === 2).length;
    // (Of the 3 edges of each triangle, all but those at the border of the view are shared: 1.5 shared edges for each triangle, less the border.)
    assert.ok(shared > tris.length * 1.3, `${shared} shared edges of ${edges.size} for ${tris.length} triangles`);
    assert.ok([...edges.values()].every(n => n <= 2));
    // The color matrix of the raster properties (#3183) is on the triangles too.
    const gray = {...imagery, layers: [{id: 'r', type: 'raster', source: 'r', paint: {'raster-saturation': -1}}]};
    assert.match((await renderToSVG({...view, style: gray, fetch: demFetch})).svg, /<g filter="url\(#f\d+\)"><g transform="matrix\([^)]*\)" clip-path="url\(#t[01]\)">/);
});

test('on 3D terrain the SVG has only the clip paths that a cell uses (#3672)', async () => {
    const clips = (svg: string) => [...svg.matchAll(/<clipPath id="(t\d+)"/g)].map(m => m[1]).filter(id => !svg.includes(`url(#${id})`));
    const plain = {...style, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#abcdef'}}]};
    const bare = (await renderToSVG({...view, style: plain, fetch: demFetch})).svg;
    assert.doesNotMatch(bare, /<clipPath id="t/);
    assert.deepEqual(clips((await renderToSVG({...view, style: imagery, fetch: demFetch})).svg), []);
});

test('an image source on 3D terrain whose corners have different heights is drawn in cells on the ground, without E2434 (#3608)', async () => {
    // The first corner of the image is at the top of the mountain (600 m) and the others are near sea level. Without pitch the
    // corners are then not a parallelogram on the screen: the first is about 24 px farther from the center than on flat ground.
    const photo = {...style, sources: {dem: style.sources.dem, pic: {type: 'image', url: 'https://img.test/photo.png', coordinates: [peak, [10.006, peak[1]], [10.006, 46.002], [10, 46.002]]}}, layers: [{id: 'photo', type: 'raster', source: 'pic'}]};
    const flat = await renderToSVG({...view, pitch: 0, style: photo, terrain: null, fetch: demFetch});
    const m = /<image xlink:href="https:\/\/img\.test\/photo\.png" width="1" height="1" preserveAspectRatio="none" transform="matrix\(([^)]*)\)"/.exec(flat.svg)!;
    const [, , , , x0, y0] = m[1].split(' ').map(Number);
    const {result, told} = await warnings(() => renderToSVG({...view, pitch: 0, style: photo, fetch: demFetch}));
    assert.deepEqual(told, []);
    assert.match(result.svg, /<image id="r\d+" xlink:href="https:\/\/img\.test\/photo\.png"/);
    const tris = triangles(result.svg), points = tris.flat();
    assert.ok(tris.length >= 8, `${tris.length} triangles`);
    // The corner of the cells nearest the first corner of the image is raised by the mountain, away from the center (200, 200).
    const top = points.reduce((a, p) => Math.hypot(p[0] - x0, p[1] - y0) < Math.hypot(a[0] - x0, a[1] - y0) ? p : a);
    assert.ok(top[1] < y0 - 10, `the first corner at ${top} on terrain, ${x0},${y0} flat`);
});

test('an image source on 3D terrain with pitch reaches the far ground, on the less detailed tiles there (#3608)', async () => {
    // The image covers the whole view. At pitch 60 the top of the view is ground of zoom 9 to 11, which the tiles of zoom 12 do
    // not reach: the cells there are larger, and they reach the top edge of the view.
    const photo = {...style, sources: {dem: style.sources.dem, pic: {type: 'image', url: 'https://img.test/photo.png', coordinates: [[9, 47], [11, 47], [11, 45], [9, 45]]}}, layers: [{id: 'photo', type: 'raster', source: 'pic'}]};
    const {result, told} = await warnings(() => renderToSVG({...view, zoom: 12.5, pitch: 60, width: 1024, height: 768, style: photo, fetch: demFetch}));
    assert.deepEqual(told, []);
    const tris = triangles(result.svg), ys = tris.flat().map(p => p[1]);
    assert.ok(Math.min(...ys) < 0, `the highest corner of a cell is at y ${Math.min(...ys)}`);
    // The cells of the top tenth of the view cover its width.
    const top = tris.filter(t => t.some(p => p[1] < 77)).flat().map(p => p[0]);
    assert.ok(Math.min(...top) < 0 && Math.max(...top) > 1024, `${Math.min(...top)} to ${Math.max(...top)}`);
});

test('the raster cells on 3D terrain are drawn from the farthest, so that near ground covers far ground', async () => {
    // Flat ground seen from the north (bearing 180): the cells of a tile come nearest first in the tile, and the farther
    // ground is higher on the screen. Drawn from the farthest, the triangles go down the screen.
    const flat = (async () => new Response(png(8, 8, () => [128, 0, 0]) as BodyInit)) as typeof fetch;
    const tris = triangles((await renderToSVG({...view, style: imagery, bearing: 180, pitch: 60, fetch: flat})).svg);
    const y = tris.map(t => (t[0][1] + t[1][1] + t[2][1]) / 3);
    assert.ok(tris.length > 100, `${tris.length} triangles`);
    const back = y.filter((v, i) => i && v < y[i - 1] - 2).length;
    assert.equal(back, 0, `${back} of ${tris.length} triangles are drawn after a nearer one`);
});

/** The rings of the paths that start with the attribute `first`, as points on the screen (pixels): a tilted view writes its paths in units of half a pixel. */
function pathRings(svg: string, first: string) {
    const rings: number[][][] = [];
    for (const [, d] of svg.matchAll(new RegExp(`<path ${first}[^>]* d="([^"]*)"`, 'g'))) {
        let x = 0, y = 0;
        for (const [, c, a] of d.matchAll(/([MlhvLz])([^MlhvLz]*)/g)) {
            const v = a.trim().split(/[ ,]+|(?=-)/).filter(Boolean).map(Number);
            if (c === 'z') { rings.at(-1)!.push(rings.at(-1)![0]); continue; }
            if (c === 'M') { [x, y] = v; rings.push([]); } else if (c === 'L') [x, y] = v; else if (c === 'l') { x += v[0]; y += v[1]; } else if (c === 'h') x += v[0]; else y += v[0];
            rings.at(-1)!.push([x / 2, y / 2]);
        }
    }
    return rings;
}
/** Where the edges of `rings` cross the column `x` of the screen: their places on the screen (pixels). */
const crossings = (rings: number[][][], x: number) => rings.flatMap(r => r.slice(1).flatMap(([x1, y1], i) => {
    const [x0, y0] = r[i];
    return (x0 - x) * (x1 - x) <= 0 && x0 !== x1 ? [y0 + (y1 - y0) * (x - x0) / (x1 - x0)] : [];
}));

test('a fill and a line behind a mountain are hidden where the mountain covers them, as the depth buffer of the map hides them', async () => {
    // A blue field from 150 m to 4.6 km behind the top of the mountain, seen from the south: the ground just behind the top
    // is lower on the screen than the top, so the mountain covers it, and the far part shows above the top. A red road runs
    // from west to east 300 m behind the top.
    const field = {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [[[9.97, 46.0094], [10.03, 46.0094], [10.03, 46.05], [9.97, 46.05], [9.97, 46.0094]]]}};
    const road = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[9.99, 46.0107], [10.01, 46.0107]]}};
    const behind = {...style, sources: {...style.sources, f: {type: 'geojson', data: field}, r: {type: 'geojson', data: road}},
        layers: [{id: 'f', type: 'fill', source: 'f', paint: {'fill-color': '#00f'}}, {id: 'r', type: 'line', source: 'r', paint: {'line-color': '#f00'}}, ...style.layers]};
    for (const v of [{pitch: 65}, {pitch: 70, width: 600}, {pitch: 70, width: 600, zoom: 14}]) {
        const {svg} = await renderToSVG({...view, ...v, style: behind, fetch: demFetch});
        const top = circleY(svg), cx = +/<circle cx="([-\d.]+)"/.exec(svg)![1], fill = pathRings(svg, 'fill="#0000ff"'), line = pathRings(svg, 'stroke="#ff0000"');
        // (In the column of the top, each edge of the field and of the road is at most 2 pixels below the top on the screen,
        // also between two points of the edge.)
        const at = crossings([...fill, ...line], cx);
        assert.ok(Math.max(...at) <= top + 2, `${JSON.stringify(v)}: the top is at y ${top}, and edges cross its column at ${at.join(', ')}`);
        // The road away from the mountain is drawn, and the far part of the field shows above the top.
        assert.ok(line.flat().some(([x]) => x < cx - 60) && line.flat().some(([x]) => x > cx + 60), JSON.stringify(line));
        assert.ok(at.some(y => y < top - 10), `${JSON.stringify(v)}: the top is at y ${top}, and edges cross its column at ${at.join(', ')}`);
    }
});

test('a circle and a label behind a mountain are left out, and those in front of it and beyond it are drawn (#4588)', async () => {
    // Points 150 m, 300 m and 450 m behind the top of the mountain, seen from the south, are covered by it (see the test
    // above); a point on the near slope and a point 2.4 km behind the top are not. Each point has a circle and a label.
    const pt = (lat: number, k: string) => ({type: 'Feature', properties: {k}, geometry: {type: 'Point', coordinates: [10, lat]}});
    const points = {type: 'FeatureCollection', features: [pt(46.0094, 'B1'), pt(46.0107, 'B2'), pt(46.012, 'B3'), pt(46.004, 'Near'), pt(46.03, 'Far')]};
    const behind = {...style, sources: {...style.sources, p: {type: 'geojson', data: points}},
        layers: [...style.layers, {id: 'c', type: 'circle', source: 'p', paint: {'circle-radius': 4, 'circle-color': '#00f'}}, {id: 's', type: 'symbol', source: 'p', layout: {'text-field': ['get', 'k'], 'text-allow-overlap': true}}]};
    for (const v of [{pitch: 65}, {pitch: 70, width: 600}]) {
        const {svg} = await renderToSVG({...view, ...v, style: behind, fetch: demFetch});
        assert.equal(svg.match(/<circle [^>]*fill="#0000ff"/g)?.length, 2, `${JSON.stringify(v)}: ${svg.match(/<circle [^>]*>/g)}`);
        // (As in MapLibre GL JS, a label a little behind the ground at its pixel is drawn faint: B1 can be, at most at 0.9.)
        const texts = [...svg.matchAll(/<text([^>]*)>([^<]*)</g)].map(m => [m[2], +(/fill-opacity="([\d.]+)"/.exec(m[1])?.[1] ?? 1)] as const);
        assert.deepEqual(texts.filter(t => t[1] > 0.9).map(t => t[0]).sort(), ['Far', 'Near'], JSON.stringify([v, texts]));
        assert.ok(texts.every(t => t[0] !== 'B2' && t[0] !== 'B3'), JSON.stringify([v, texts]));
    }
});
