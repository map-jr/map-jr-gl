// The server render draws the globe through the globe of the map (#3216): the features are cut at the horizon, a point on
// the far side is not drawn, and at zoom 5 the sphere curves away from the center, where Mercator does not.
// test/conformance/server-globe.mjs compares the pictures with the map in Chromium.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

const point = (c: number[], k: string) => ({type: 'Feature', properties: {k}, geometry: {type: 'Point', coordinates: c}});
const box = (w: number, s: number, e: number, n: number) => [[[w, s], [e, s], [e, n], [w, n], [w, s]]];
const style = (projection: string, more: object[] = []) => ({
    version: 8, projection: {type: projection},
    sources: {g: {type: 'geojson', data: {type: 'FeatureCollection', features: [
        {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: box(-170, -60, 170, 60)}},
        {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-179, 0], [-90, 0], [0, 0], [90, 0], [179, 0]]}},
        point([10, 10], 'near'), point([180, 0], 'far'), ...more,
    ]}}},
    layers: [
        {id: 'background', type: 'background', paint: {'background-color': '#bcd'}},
        {id: 'land', type: 'fill', source: 'g', filter: ['==', ['geometry-type'], 'Polygon'], paint: {'fill-color': '#9c9'}},
        {id: 'line', type: 'line', source: 'g', filter: ['==', ['geometry-type'], 'LineString'], paint: {'line-color': '#00f', 'line-width': 3}},
        {id: 'point', type: 'circle', source: 'g', filter: ['==', ['geometry-type'], 'Point'], paint: {'circle-radius': 4, 'circle-color': '#f0f'}},
    ],
}) as any;
const W = 600, H = 400;

/** The points of the paths of a layer (absolute `M` and `L`, relative `h`, `v` and `l`) in pixels, with the scale of their group. */
function points(svg: string, layer: string): number[][] {
    const part = svg.slice(svg.indexOf(`data-layer="${layer}"`)), group = part.slice(0, part.indexOf('</g></g>') + 8), out: number[][] = [];
    for (const [, scale, inner] of group.matchAll(/<g transform="matrix\(([\d.]+) 0 0 [\d.]+ 0 0\)"[^>]*>(.*?)<\/g>/g)) {
        // (A path that two groups draw is in <defs>, and the groups have a <use> of it.)
        const ds = [...inner.matchAll(/ d="([^"]*)"|<use xlink:href="#(p\d+)"/g)].map(m => m[1] ?? new RegExp(`<path id="${m[2]}"[^>]* d="([^"]*)"`).exec(svg)![1]);
        for (const d of ds) {
            let x = 0, y = 0;
            for (const [, c, a] of d.matchAll(/([MLhvlz])([^MLhvlz]*)/g)) {
                const n = a.trim().split(/[ ,]+/).filter(Boolean).map(Number);
                if (c === 'z') continue;
                if (c === 'M' || c === 'L') [x, y] = n; else if (c === 'h') x += n[0]; else if (c === 'v') y += n[0]; else { x += n[0]; y += n[1]; }
                out.push([x * +scale, y * +scale]);
            }
        }
    }
    return out;
}
const circles = (svg: string) => [...svg.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)"/g)].map(m => [+m[1], +m[2]]);

test('a globe at zoom 1 is a disc: the features stay inside the horizon, and a point on the far side is not drawn', async () => {
    const {svg} = await renderToSVG({style: style('globe'), center: [0, 20], zoom: 1, width: W, height: H});
    // The background is the outline of the globe, not the whole view.
    assert.doesNotMatch(svg, /data-layer="background"><rect/);
    const pairs = /data-layer="background"><path d="M([^"z]*)z"/.exec(svg)![1].trim().split(' ').map(Number), rim = pairs.filter((_, i) => !(i & 1)).map((x, i) => [x, pairs[i * 2 + 1]]);
    const cx = rim.reduce((a, p) => a + p[0], 0) / rim.length, cy = rim.reduce((a, p) => a + p[1], 0) / rim.length, r = Math.max(...rim.map(p => Math.hypot(p[0] - cx, p[1] - cy)));
    // (The globe at zoom 1 is about 270 pixels across, in the middle of the view.)
    assert.ok(Math.abs(cx - W / 2) < 1 && r > 120 && r < 150, `center ${cx}, ${cy}, radius ${r}`);
    for (const layer of ['land', 'line']) {
        const pts = points(svg, layer);
        assert.ok(pts.length > 20, `${layer}: ${pts.length} points`);
        const out = pts.filter(p => Math.hypot(p[0] - cx, p[1] - cy) > r + 1);
        assert.deepEqual(out, [], `${layer}: points outside the horizon`);
    }
    // The line along the equator reaches the horizon on both sides, and ends there.
    const line = points(svg, 'line'), xs = line.map(p => p[0]);
    assert.ok(Math.min(...xs) < cx - r + 2 && Math.max(...xs) > cx + r - 2, `the equator from ${Math.min(...xs)} to ${Math.max(...xs)}`);
    // The point at 10°, 10° is drawn, and the point at 180°, 0° (behind the globe) is not.
    const dots = circles(svg);
    assert.equal(dots.length, 1, svg.match(/<circle[^>]*>/g)?.join('\n'));
    assert.ok(dots[0][0] > cx && dots[0][1] > H / 2, `the point is at ${dots[0]}`);
});

test('a globe at zoom 5 curves away from the center, and Mercator does not', async () => {
    const more = [point([13, 45], 'east'), point([8, 48], 'north'), point([8, 42], 'south')];
    const view = {center: [8, 45] as [number, number], zoom: 5, width: W, height: H};
    // (The three points by y: north, east, south.)
    const at = async (projection: string) => circles((await renderToSVG({style: style(projection, more), ...view})).svg).sort((a, b) => a[1] - b[1]);
    const globe = await at('globe'), flat = await at('mercator');
    assert.equal(globe.length, 3); assert.equal(flat.length, 3);
    const [gn, ge, gs] = globe, [fn, fe, fs] = flat;
    // 5° east of the center: nearer to the center on the globe, which bends away, than in Mercator (by about 0.4 % at zoom 5).
    assert.ok(ge[0] - W / 2 < fe[0] - W / 2 - 0.3, `east: globe ${ge[0]}, Mercator ${fe[0]}`);
    // 3° north: Mercator stretches the north, the globe does not, so the point is nearer on the globe.
    assert.ok(H / 2 - gn[1] < H / 2 - fn[1] - 3, `north: globe ${gn[1]}, Mercator ${fn[1]}`);
    // 3° south: Mercator shrinks the south, so the point is nearer in Mercator.
    assert.ok(gs[1] - H / 2 > fs[1] - H / 2 + 2, `south: globe ${gs[1]}, Mercator ${fs[1]}`);
});

test('the projection vertical-perspective and an interpolate of globe and mercator draw the globe too', async () => {
    const zoom1 = {center: [0, 20] as [number, number], zoom: 1, width: W, height: H};
    for (const projection of ['vertical-perspective', ['interpolate', ['linear'], ['zoom'], 10, 'globe', 12, 'mercator']]) {
        const {svg} = await renderToSVG({...zoom1, style: {...style('globe'), projection: {type: projection}}});
        assert.doesNotMatch(svg, /data-layer="background"><rect/, JSON.stringify(projection));
        assert.equal(circles(svg).length, 1, JSON.stringify(projection));
    }
});

/** A PNG of one color, 8-bit RGB. */
function png(size: number, rgb: number[]) {
    const raw = new Uint8Array(size * (size * 3 + 1));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) raw.set(rgb, y * (size * 3 + 1) + 1 + x * 3);
    const crc = (b: Uint8Array) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ 0xedb88320 & -(c & 1); } return ~c >>> 0; };
    const chunk = (type: string, data: Uint8Array) => {
        const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer);
        view.setUint32(0, data.length); out.set(new TextEncoder().encode(type), 4); out.set(data, 8); view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
        return out;
    };
    const head = new Uint8Array(13);
    new DataView(head.buffer).setUint32(0, size); new DataView(head.buffer).setUint32(4, size);
    head[8] = 8; head[9] = 2;
    return Buffer.concat([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

test('a raster layer on the globe is drawn in triangles inside the horizon, and the style\'s sky draws the atmosphere', async () => {
    const raster = {
        version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': 1},
        sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256}},
        layers: [{id: 'r', type: 'raster', source: 'r'}],
    } as any;
    const fetch = (async () => new Response(png(4, [200, 100, 50]) as BodyInit, {headers: {'content-type': 'image/png'}})) as typeof globalThis.fetch;
    const {svg} = await renderToSVG({style: raster, center: [0, 0], zoom: 1, width: W, height: H, fetch});
    const tris = [...svg.matchAll(/<g transform="matrix\(([-\d. ]+)\)" clip-path="url\(#t[01]\)">/g)].map(m => m[1].split(' ').map(Number));
    assert.ok(tris.length > 100, `${tris.length} triangles`);
    // Each corner of each triangle is inside the horizon (the globe at zoom 1 and latitude 0 is about 280 pixels across).
    for (const [a, b, c, d, e, f] of tris) for (const [x, y] of [[e, f], [a + e, b + f], [c + e, d + f]]) assert.ok(Math.hypot(x - W / 2, y - H / 2) < 145, `a corner at ${x}, ${y}`);
    // The atmosphere is gradients over the globe, after the layers.
    assert.match(svg, /<radialGradient id="atmosphere">.*<\/radialGradient>/);
    assert.match(svg, /<ellipse [^>]*fill="url\(#atmosphere\)"[^>]*\/>(<ellipse [^>]*\/>)*<\/svg>$/);
    // Without a sky, there is no atmosphere, as in the map.
    const plain = await renderToSVG({style: {...raster, sky: undefined}, center: [0, 0], zoom: 1, width: W, height: H, fetch});
    assert.doesNotMatch(plain.svg, /atmosphere/);
});

test('an overzoomed raster on the globe is drawn in the cells of the grid of the map, and the cells off the screen are left out', async () => {
    // (A raster source with maxzoom 1 at zoom 5: a tile spans 8,192 pixels. Cells of 1/16 of the world lay far under the
    // sphere, and the land of the top tiles moved 50 pixels down from where the map draws it; #3420.)
    const raster = {
        version: 8, projection: {type: 'globe'},
        sources: {r: {type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], minzoom: 1, maxzoom: 1, tileSize: 256}},
        layers: [{id: 'r', type: 'raster', source: 'r'}],
    } as any;
    const fetch = (async () => new Response(png(4, [200, 100, 50]) as BodyInit, {headers: {'content-type': 'image/png'}})) as typeof globalThis.fetch;
    const {svg} = await renderToSVG({style: raster, center: [0, 0], zoom: 5, width: 512, height: 512, fetch});
    const tris = [...svg.matchAll(/<g transform="matrix\(([-\d. ]+)\)" clip-path="url\(#t[01]\)">/g)].map(m => m[1].split(' ').map(Number));
    // A cell of the map's grid (32 a side of a tile, 1/64 of the world) is 256 pixels across here.
    const longest = Math.max(...tris.map(([a, b, c, d]) => Math.max(Math.hypot(a, b), Math.hypot(c, d))));
    assert.ok(longest > 240 && longest < 270, `the longest side of a cell is ${longest} px`);
    // Each of the four tiles has 2 by 2 cells on the screen, each two triangles.
    assert.equal(tris.length, 32);
});

/** Whether the point x, y is inside a ring of the path data `d` (absolute `M` and `L` or bare pairs, even-odd rule). */
function inside(d: string, x: number, y: number) {
    let k = false;
    for (const ring of d.split(/M/).filter(Boolean)) {
        const q = ring.replace(/[Lz]/g, ' ').trim().split(/[ ,]+/).map(Number);
        for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > y !== q[j + 1] > y && x < q[j] + (q[i] - q[j]) * (y - q[j + 1]) / (q[i + 1] - q[j + 1])) k = !k;
    }
    return k;
}

test('a globe with pitch whose horizon passes behind the camera draws the ground below the sky, not in it', async () => {
    // (At zoom 6 to 10 and a pitch of 30 to 60 the circle of the horizon passes behind the camera, and its points there
    // were put in the sky. At zoom 6 and pitch 60 the sky is at the top of the view; in the other views the ground fills it.)
    const fill = [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: box(-170, -80, 170, 80)}}];
    for (const [zoom, pitch] of [[6, 60], [8, 30], [10, 60]]) {
        const view = {center: [8.55, 46.95] as [number, number], zoom, pitch, width: W, height: H};
        const {svg} = await renderToSVG({...view, style: style('globe', fill)});
        const bg = /data-layer="background"><path d="([^"]*)"/.exec(svg)?.[1] ?? '';
        assert.ok(bg, `zoom ${zoom}, pitch ${pitch}: no background`);
        assert.ok(inside(bg, W / 2, H - 5) && inside(bg, 5, H - 5) && inside(bg, W / 2, H / 2), `zoom ${zoom}, pitch ${pitch}: the ground is not under the background: ${bg.slice(0, 300)}`);
        if (zoom === 6) assert.ok(!inside(bg, W / 2, 2), `zoom ${zoom}, pitch ${pitch}: the background is in the sky`);
        // The fill that reaches past the horizon stays out of the sky too, and covers the ground in the middle.
        const land = points(svg, 'land');
        assert.ok(land.length > 3, `zoom ${zoom}: the fill is not drawn`);
        if (zoom === 6) assert.ok(Math.min(...land.map(p => p[1])) > -1, `zoom ${zoom}, pitch ${pitch}: the fill reaches y ${Math.min(...land.map(p => p[1]))}`);
    }
});

test('a ring that crosses the horizon many times is cut in time that grows about linearly', async () => {
    // A zigzag across the horizon east of the center: each tooth crosses it twice. (Joining the parts by a search of all
    // parts for each one took 1.1 s for 16 000 teeth here, against 63 ms for 2000; joined in their order, 133 and 45 ms.)
    const zig = (n: number) => { const c: number[][] = []; for (let i = 0; i <= n; i++) c.push([i % 2 ? 60 : 110, -60 + 120 * i / n]); c.push([140, 60], [140, -60], c[0]); return c; };
    const render = async (n: number) => {
        const zigzag = {version: 8, projection: {type: 'globe'}, sources: {g: {type: 'geojson', data: {type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: [zig(n)]}}, tolerance: 0}},
            layers: [{id: 'f', type: 'fill', source: 'g', paint: {'fill-color': '#c33'}}]} as any;
        const t = performance.now();
        await renderToSVG({style: zigzag, center: [0, 0], zoom: 1.5, width: W, height: H});
        return performance.now() - t;
    };
    await render(1000);
    // (The least of three renders of each size: one timed render can be slowed by a busy machine, #4354.)
    const best = async (n: number) => Math.min(await render(n), await render(n), await render(n));
    const small = await best(2000), large = await best(16000);
    // (8 times the teeth: at most 8 times the time when it is linear, about 64 times when it is quadratic.)
    assert.ok(large < Math.max(small, 20) * 12, `2000 teeth: ${small.toFixed(0)} ms, 16000 teeth: ${large.toFixed(0)} ms`);
});

test('a label on the far side of the globe is not drawn, nor a glyph of a line label behind the horizon', async () => {
    const labels = {
        version: 8, projection: {type: 'globe'},
        sources: {
            g: {type: 'geojson', data: {type: 'FeatureCollection', features: [point([10, 10], 'Near'), point([180, 0], 'Far')]}},
            l: {type: 'geojson', data: {type: 'Feature', properties: {k: 'Along the line'}, geometry: {type: 'LineString', coordinates: [[60, 30], [100, 30], [140, 30]]}}},
        },
        layers: [{id: 's', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'k']}}, {id: 'ls', type: 'symbol', source: 'l', layout: {'text-field': ['get', 'k'], 'symbol-placement': 'line'}}],
    } as any;
    const {svg} = await renderToSVG({style: labels, center: [0, 0], zoom: 1, width: W, height: H});
    const texts = [...svg.matchAll(/<text[^>]*>([^<]*)</g)];
    assert.deepEqual(texts.filter(m => m[1].length > 1).map(m => m[1]), ['Near']);
    // The line runs over the horizon: some of its glyphs are drawn, and none with a frame of the scale 0.
    const glyphs = texts.filter(m => m[0].includes('transform="matrix('));
    assert.ok(glyphs.length > 0 && glyphs.length < 'Along the line'.length, glyphs.map(m => m[0]).join('\n'));
    assert.ok(glyphs.every(m => !m[0].includes('matrix(0 0 ')), glyphs.map(m => m[0]).join('\n'));
});

test('the atmosphere of the dark scheme of a first view with colorScheme auto refers to its own gradient', async () => {
    const base = (bg: string, blend: number) => ({version: 8, projection: {type: 'globe'}, sky: {'atmosphere-blend': blend}, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': bg}}]});
    const {html} = await renderFirstView({style: {light: base('#eee', 1), dark: base('#222', 0.6)} as any, colorScheme: 'auto', center: [0, 0], zoom: 0, width: W, height: H});
    const ids = new Set([...html.matchAll(/ id="([^"]*)"/g)].map(m => m[1]));
    const refs = [...html.matchAll(/url\(#([^)"]*)\)/g)].map(m => m[1]);
    // (The dark rule in the style sheet sets the fill of the atmosphere to the dark gradient.)
    assert.match(html, /@media \(prefers-color-scheme:dark\)\{[^}]*url\(#/);
    assert.ok(refs.length >= 2 && refs.every(r => ids.has(r)), `references ${refs.join(', ')}; ids ${[...ids].join(', ')}`);
});

test('on the globe the render draws the atmosphere and no sky, and in Mercator with pitch the sky', async () => {
    const sky = (projection: string) => ({...style(projection), sky: {'sky-color': '#00f', 'atmosphere-blend': 1}});
    const view = {center: [0, 20] as [number, number], zoom: 1, pitch: 80, maxPitch: 85, width: W, height: H};
    const globe = (await renderToSVG({...view, style: sky('globe')})).svg, flat = (await renderToSVG({...view, zoom: 5, style: sky('mercator')})).svg;
    assert.doesNotMatch(globe, /id="sky"/);
    assert.match(globe, /<radialGradient id="atmosphere">/);
    assert.match(flat, /<linearGradient id="sky"/);
});

test('translucent fill features that overlap have a path each on the globe, and each path is cut at the horizon', async () => {
    const s = style('globe', [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: box(-150, -50, 150, 50)}}]);
    const view = {center: [0, 20] as [number, number], zoom: 1, width: W, height: H};
    const opaque = (await renderToSVG({...view, style: s})).svg.match(/<path fill="#99cc99"/g)!.length;
    s.layers[1].paint['fill-opacity'] = 0.5;
    const {svg} = await renderToSVG({...view, style: s});
    // (One path for each tile when opaque, and one for each polygon of each tile when translucent.)
    assert.equal(svg.match(/<path fill="#99cc99"/g)?.length, opaque * 2, 'a path for each of the two polygons');
    const pairs = /data-layer="background"><path d="M([^"z]*)z"/.exec(svg)![1].trim().split(' ').map(Number), rim = pairs.filter((_, i) => !(i & 1)).map((x, i) => [x, pairs[i * 2 + 1]]);
    const cx = rim.reduce((a, p) => a + p[0], 0) / rim.length, cy = rim.reduce((a, p) => a + p[1], 0) / rim.length, r = Math.max(...rim.map(p => Math.hypot(p[0] - cx, p[1] - cy)));
    const pts = points(svg, 'land');
    assert.ok(pts.length > 40, `${pts.length} points`);
    assert.deepEqual(pts.filter(p => Math.hypot(p[0] - cx, p[1] - cy) > r + 1), [], 'points outside the horizon');
});

/** The rings of path data (absolute `M` and `L`, relative `h`, `v` and `l`), times `k`. */
function rings(d: string, k: number): number[][][] {
    const out: number[][][] = [];
    let x = 0, y = 0;
    for (const [, c, a] of d.matchAll(/([MLhvlz])([^MLhvlz]*)/g)) {
        const n = a.trim().split(/[ ,]+/).filter(Boolean).map(Number);
        if (c === 'z') continue;
        for (let i = 0; i < Math.max(1, n.length / (c === 'h' || c === 'v' ? 1 : 2)); i++) {
            if (c === 'M' || c === 'L') [x, y] = n.slice(i * 2); else if (c === 'h') x += n[i]; else if (c === 'v') y += n[i]; else { x += n[i * 2]; y += n[i * 2 + 1]; }
            if (c === 'M' && !i) out.push([]);
            out.at(-1)!.push([x * k, y * k]);
        }
    }
    return out;
}
/** The winding number of the rings about the point `p` (the rule `nonzero` of a fill and of a clip). */
function winding(rs: number[][][], [px, py]: number[]): number {
    let w = 0;
    for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ax, ay] = r[j], [bx, by] = r[i], s = (bx - ax) * (py - ay) - (px - ax) * (by - ay);
        if (ay <= py && by > py && s > 0) w++; else if (ay > py && by <= py && s < 0) w--;
    }
    return w;
}

test('a fill that reaches the north pole covers the cap of the pole and the area around it on a globe of zoom 0 (#3366)', async () => {
    const s = style('globe', [{type: 'Feature', properties: {}, geometry: {type: 'Polygon', coordinates: box(-180, 70, 180, 90)}}]);
    s.layers[1].paint['fill-color'] = '#00f';
    const {svg} = await renderToSVG({style: s, center: [0, 90], zoom: 0, width: 400, height: 400});
    // (The group of each tile has a scale and a clip in its units, and paths of the fill in its units.)
    const part = svg.slice(svg.indexOf('data-layer="land"')), groups = [...part.slice(0, part.indexOf('</g></g>') + 8).matchAll(/<g transform="matrix\(([\d.]+) 0 0 [\d.]+ 0 0\)" clip-path="url\(#(\w+)\)">(.*?)<\/g>/g)];
    assert.ok(groups.length, 'a group of the layer');
    // The pole is in the middle of the view, and 80° of latitude about 160 px from it (the globe is 944 px in radius here).
    const R = 512 / (2 * Math.PI * Math.cos(85.051129 * Math.PI / 180)), d = R * Math.sin(10 * Math.PI / 180);
    for (const [name, p] of [['the pole', [200, 200]], ['80° N 0°', [200, 200 + d]], ['80° N 180°', [200, 200 - d]], ['80° N 90° E', [200 + d, 200]], ['80° N 90° W', [200 - d, 200]]] as const) {
        const hit = groups.some(([, scale, clip, inner]) => {
            const clipD = new RegExp(`<clipPath id="${clip}"><path d="([^"]*)"`).exec(svg)![1], paths = [...inner.matchAll(/<path fill="#0000ff" d="([^"]*)"/g)].map(m => m[1]);
            return winding(rings(clipD, +scale), p) !== 0 && paths.some(dd => winding(rings(dd, +scale), p) !== 0);
        });
        assert.ok(hit, `${name} (${p.map(Math.round)}) is filled`);
    }
});

test('the outline of a fill on a globe of zoom 0 follows the ring of the feature and not the cuts of the tile in strips (#3366)', async () => {
    const s = style('globe');
    s.sources.g.data.features[0].geometry.coordinates = box(-60, 10, 60, 60);
    s.layers[1].paint['fill-outline-color'] = '#f00';
    const W0 = 400, {svg} = await renderToSVG({style: s, center: [0, 40], zoom: 0, width: W0, height: 400});
    const part = svg.slice(svg.indexOf('data-layer="land"')), group = part.slice(0, part.indexOf('</g></g>') + 8);
    const strokes = [...group.matchAll(/<g transform="matrix\(([\d.]+) 0 0 [\d.]+ 0 0\)"[^>]*>(.*?)<\/g>/g)].flatMap(([, scale, inner]) =>
        [...inner.matchAll(/<path [^>]*stroke="#ff0000"[^>]* d="([^"]*)"/g)].flatMap(m => rings(m[1], +scale).flat()));
    assert.ok(strokes.length > 20, `${strokes.length} points of the outline`);
    // The meridian 0°, where the tile is cut, is the vertical line through the middle of the view. The outline crosses it
    // only at the north and south edges of the box.
    const along = strokes.filter(p => Math.abs(p[0] - W0 / 2) < 1);
    assert.ok(along.length <= 4, `${along.length} points of the outline on the meridian 0°: ${JSON.stringify(along.map(p => p.map(Math.round)))}`);
});
