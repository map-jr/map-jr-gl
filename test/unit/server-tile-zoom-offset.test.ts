// Unit tests for `tileZoomOffset` of the server renderer (#985).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderToSVG} from '../../src/server.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const n = 2 ** 14, center: [number, number] = [(4823 + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (6160 + 0.5) / n))) * 180 / Math.PI];
const style = (maxzoom = 14, minzoom = 0) => ({
    version: 8,
    sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], minzoom, maxzoom}},
    layers: [{id: 'water', type: 'fill', source: 's', 'source-layer': 'water', paint: {'fill-color': '#0af'}}],
});
// Every request gets the same tile, so the paths show the scale at which a tile is drawn.
// `fetched` has the URLs that the server requested; `tiles` of the result has the URLs for the live map.
const render = async (more: object, s: unknown = style()) => {
    const fetched: string[] = [];
    const r = await renderToSVG({style: s, center, zoom: 12, width: 600, height: 400,
        fetch: (async (url: unknown) => { fetched.push(String(url)); return new Response(bytes); }) as typeof fetch, ...more});
    return {...r, fetched};
};

test('tileZoomOffset: 2 at zoom 12 fetches tiles of zoom 10 and draws them at the size of zoom 12', async () => {
    const plain = await render({});
    assert.ok(plain.tiles.every(t => /\/12\//.test(t)), plain.tiles.join());
    const low = await render({tileZoomOffset: 2});
    assert.ok(low.fetched.length > 0 && low.fetched.every(t => /\/10\//.test(t)), low.fetched.join());
    assert.ok(low.fetched.length < plain.tiles.length, `${low.fetched.length} < ${plain.tiles.length}`);
    assert.match(low.svg, /<path fill="#00aaff"/);
    assert.notEqual(low.svg, plain.svg);
    // The same image as a source that stops at zoom 10, which the renderer over-zooms to the size of zoom 12.
    assert.equal(low.svg, (await render({}, style(10))).svg);
    // The URLs for the live map stay those of zoom 12.
    assert.deepEqual(low.tiles, plain.tiles);
});

test('tileZoomOffset: 0 is the default, and a source does not go below its minzoom', async () => {
    assert.equal((await render({tileZoomOffset: 0})).svg, (await render({})).svg);
    assert.ok((await render({tileZoomOffset: 3}, style(14, 11))).fetched.every(t => /\/11\//.test(t)));
});

test('tileZoomOffset: -2 at zoom 10 fetches tiles of zoom 12, and the source maxzoom still holds', async () => {
    const plain = await render({zoom: 10});
    assert.ok(plain.tiles.every(t => /\/10\//.test(t)), plain.tiles.join());
    const high = await render({zoom: 10, tileZoomOffset: -2});
    assert.ok(high.fetched.every(t => /\/12\//.test(t)), high.fetched.join());
    assert.ok(high.fetched.length > plain.tiles.length, `${high.fetched.length} > ${plain.tiles.length}`);
    assert.match(high.svg, /<path fill="#00aaff"/);
    assert.deepEqual(high.tiles, plain.tiles);
    assert.ok((await render({zoom: 10, tileZoomOffset: -3}, style(11))).fetched.every(t => /\/11\//.test(t)));
    // The request limits still apply to the extra tiles.
    await assert.rejects(render({zoom: 10, tileZoomOffset: -2, allowHosts: ['other.test']}), /tiles\.test/);
});

test('tileZoomOffset: a value that is not a whole number rejects with a message', async () => {
    await assert.rejects(render({tileZoomOffset: 1.5}), /^Error: \[map-jr-gl\] E985 tileZoomOffset: 1\.5 is not a whole number\. Write for example tileZoomOffset: 2/);
});

test('tileZoomOffset: with 2 a filter sees the zoom of the render, not of the tiles (#991)', async () => {
    const s: any = style();
    s.layers.push({id: 'deep', type: 'fill', source: 's', 'source-layer': 'water', filter: ['>=', ['zoom'], 12], paint: {'fill-color': '#f00'}});
    const low = await render({tileZoomOffset: 2}, s);
    assert.ok(low.fetched.every(t => /\/10\//.test(t)), low.fetched.join());
    assert.match(low.svg, /#ff0000/, 'a filter of zoom 12 and above draws at a render of zoom 12 from tiles of 10');
    // (A source that stops at zoom 10, over-zoomed to 12, is the same.)
    s.sources.s.maxzoom = 10;
    assert.match((await render({}, s)).svg, /#ff0000/);
});

test('tileZoomOffset: with -2 the style is evaluated at the zoom of the render, not of the tiles', async () => {
    const s: any = style();
    s.layers.push({id: 'deep', type: 'fill', source: 's', 'source-layer': 'water', filter: ['>=', ['zoom'], 11], paint: {'fill-color': '#f00'}},
        {id: 'edge', type: 'line', source: 's', 'source-layer': 'water', paint: {'line-color': '#0f0', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, ['coalesce', ['get', 'none'], 1], 12, ['coalesce', ['get', 'none'], 9]]}});
    const high = await render({zoom: 10, tileZoomOffset: -2}, s);
    assert.ok(high.fetched.every(t => /\/12\//.test(t)), high.fetched.join());
    assert.doesNotMatch(high.svg, /#ff0000/, 'a filter of zoom 11 and above draws nothing at zoom 10');
    const widths = [...high.svg.matchAll(/stroke="#00ff00"[^>]*?stroke-width="([\d.]+)"|stroke-width="([\d.]+)"[^>]*?stroke="#00ff00"/g)].map(m => +(m[1] ?? m[2]));
    assert.ok(widths.length > 0, 'the line layer draws');
    assert.ok(widths.every(w => Math.abs(w - 1) < 0.01), `the line width of zoom 10 is 1, not ${widths}`);
});

// A vector tile with one layer "water" and one polygon: a circle of 2000 points that fills the tile (#3716).
function circleTile(): Uint8Array {
    const out: number[] = [], varint = (to: number[], v: number) => { for (; v > 127; v = Math.floor(v / 128)) to.push(v & 127 | 128); to.push(v); };
    const field = (to: number[], key: number, body: number[]) => { varint(to, key << 3 | 2); varint(to, body.length); to.push(...body); };
    const geom: number[] = [], zz = (v: number) => v << 1 ^ v >> 31, n = 2000;
    let px = 0, py = 0;
    for (let i = 0; i < n; i++) {
        const x = Math.round(2048 + 2000 * Math.cos(i / n * 2 * Math.PI)), y = Math.round(2048 + 2000 * Math.sin(i / n * 2 * Math.PI));
        if (i === 0) geom.push(1 | 1 << 3); else if (i === 1) geom.push(2 | (n - 1) << 3);
        geom.push(zz(x - px), zz(y - py)); px = x; py = y;
    }
    geom.push(7 | 1 << 3);
    const packed: number[] = [], feature: number[] = [], layer: number[] = [];
    for (const v of geom) varint(packed, v);
    feature.push(3 << 3, 3); field(feature, 4, packed);
    varint(layer, 15 << 3); varint(layer, 2); field(layer, 1, [...new TextEncoder().encode('water')]); field(layer, 2, feature); varint(layer, 5 << 3); varint(layer, 4096);
    field(out, 3, layer);
    return new Uint8Array(out);
}

test('tileZoomOffset: 2 writes no point of a fill far off the view, so a lower tile zoom adds no bytes for it (#3716)', async () => {
    const tile = circleTile();
    const {svg} = await renderToSVG({style: style(), center, zoom: 14, width: 300, height: 200, tileZoomOffset: 2, fetch: (async () => new Response(tile)) as typeof fetch});
    const [, a, tx, ty, d] = svg.match(/matrix\(([\d.]+) 0 0 [\d.]+ (-?[\d.]+) (-?[\d.]+)\)"[^>]*><path fill="#00aaff" d="([^"]+)"/)!;
    // The points on the screen, in pixels (the path has M, l, h, v and z).
    let x = 0, y = 0;
    const pts: number[][] = [];
    for (const [, c, args] of d.matchAll(/([Mlhvz])([^Mlhvz]*)/g)) {
        const n = (args.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
        if (c === 'M') [x, y] = n; else if (c === 'l') { x += n[0]; y += n[1]; } else if (c === 'h') x += n[0]; else if (c === 'v') y += n[0]; else continue;
        pts.push([x * +a + +tx, y * +a + +ty]);
    }
    assert.ok(pts.length > 2);
    for (const [px, py] of pts) assert.ok(px > -50 && px < 350 && py > -50 && py < 250, `the point ${px}, ${py} is far off the view of 300 by 200`);
});
