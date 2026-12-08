// In a tilted view, the image of an overzoomed raster tile is drawn at its place (#3683). The halving of the cells of a tile stopped
// at a quarter of the tile, and the image of the whole tile was stretched to reach a pixel past its far edges, so the marks of a
// tile of zoom 10 were drawn about 90 px from their place at zoom 14 and pitch 45 (drawn with Takumi, measured).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '@takumi-rs/core';
import {renderToImage} from '../../src/server.ts';
// @ts-expect-error (a JavaScript module of the browser tests)
import {rgbaPNG} from '../png.mjs';

const renderer = new Renderer();
const raw = {render: (source: string, o: Record<string, unknown>) => renderer.render(source, {...o, format: 'raw'})};
// The image of each tile has 64 by 64 marks of 4 px, one every 16 px, each with its own color (blue 200).
const tile = rgbaPNG(1024, 1024, (x: number, y: number) => x % 16 < 4 && y % 16 < 4 ? [(x >> 4) * 4, (y >> 4) * 4, 200, 255] : [0, 0, 0, 255]);
const black = rgbaPNG(16, 16, () => [0, 0, 0, 255]);
// Only the tile 10/530/360 has the marks, so that each color is one mark.
// A DEM tile of 0 m everywhere (terrarium), so that the ground on 3D terrain is flat and the places do not depend on the heights.
const flat = rgbaPNG(256, 256, () => [128, 0, 0, 255]);
const fetch = (async (url: string) => new Response(url.startsWith('https://dem.test/') ? flat : url.endsWith('/10/530/360.png') ? tile : black, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const lngLat = (X: number, Y: number) => [X * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI];

/** The center of the pixels of each color of a mark, by the key `r * 256 + g`. A mark that touches the edge of the view or a white
 * pixel (the background, where a cell is left out) is left out, because only a part of it shows. */
function marks(px: Uint8Array, W: number, H: number) {
    const sums = new Map<number, number[]>(), cut = new Set<number>();
    for (let i = 0; i < W * H; i++) if (px[i * 4 + 2] === 200) {
        const key = px[i * 4] * 256 + px[i * 4 + 1], x = i % W, y = Math.floor(i / W), s = sums.get(key) ?? [0, 0, 0];
        if (!x || !y || x === W - 1 || y === H - 1 || [i - 1, i + 1, i - W, i + W].some(n => px[n * 4 + 1] > 200 && px[n * 4 + 2] > 200 && px[n * 4] > 200)) cut.add(key);
        s[0] += x + 0.5; s[1] += y + 0.5; s[2]++;
        sums.set(key, s);
    }
    return new Map([...sums].filter(([k, s]) => s[2] >= 3 && !cut.has(k)).map(([k, s]) => [k, [s[0] / s[2], s[1] / s[2]]]));
}

/** How far (px) each mark of the tile 10/530/360 that shows is from its place, at `zoom` and `pitch` over the center of the tile. */
async function offsets(zoom: number, pitch: number, W = 512, H = 384, maxzoom = 10, terrain = false) {
    const view = {center: lngLat(530.5 / 1024, 360.5 / 1024), zoom, pitch, maxPitch: 85, width: W, height: H, fetch, format: 'png', rasteriser: raw};
    const style = {version: 8, sources: {r: {type: 'raster', tiles: ['https://r.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom},
            ...terrain && {dem: {type: 'raster-dem', tiles: ['https://dem.test/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 12}}},
        ...terrain && {terrain: {source: 'dem'}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r', paint: {'raster-resampling': 'nearest'}}]};
    const drawn = marks((await renderToImage({...view, style} as any)).image, W, H);
    // The places of the marks: a circle of the color of each mark at the center of the mark.
    const features = [...drawn.keys()].map(key => {
        const k = key >> 10, l = (key & 255) >> 2, c = [(k * 16 + 2) / 1024, (l * 16 + 2) / 1024];
        return {type: 'Feature', properties: {c: `rgb(${k * 4},${l * 4},200)`}, geometry: {type: 'Point', coordinates: lngLat((530 + c[0]) / 1024, (360 + c[1]) / 1024)}};
    });
    const circles = {version: 8, ...terrain && {terrain: style.terrain}, sources: {...terrain && {dem: style.sources.dem}, p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
        layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-color': ['get', 'c'], 'circle-radius': 3, 'circle-pitch-scale': 'viewport'}}]};
    const places = marks((await renderToImage({...view, style: circles} as any)).image, W, H);
    return [...drawn].flatMap(([k, p]) => places.has(k) ? [Math.hypot(p[0] - places.get(k)![0], p[1] - places.get(k)![1])] : []).sort((a, b) => a - b);
}

test('svg: in a tilted view, the image of an overzoomed raster tile is drawn at its place (#3683)', async () => {
    // The view is at zoom 14 and pitch 45 over the center of the tile 10/530/360 of a source whose maxzoom is 10.
    const d = await offsets(14, 45);
    assert.ok(d.length >= 10, `${d.length} marks found`);
    assert.ok(d[d.length >> 1] < 2, `the marks are drawn ${d[d.length >> 1].toFixed(1)} px from their place (median of ${d.length})`);
});

// A tile is halved at most 1024 times. The halving went depth-first, so in a view of 4096 by 4096 px at pitch 85 the last cells
// took no halving and were drawn far from their place (measured: up to 108 px for a mark that shows whole). The cell farthest off is now halved first, and a
// cell that is still far off when the halvings end is left out.
test('svg: when the halvings of a tile run out, no cell of an overzoomed raster tile is drawn far from its place (#3683)', async () => {
    const d = await offsets(15, 85, 4096, 4096);
    assert.ok(d.length >= 500, `${d.length} marks found`);
    // (Measured: at most 25.5 px with this change, 108.6 px before it, of the marks that show whole.)
    assert.ok(d[d.length - 1] < 40, `a mark is drawn ${d[d.length - 1].toFixed(1)} px from its place`);
});

// On 3D terrain a raster tile had 8 by 8 cells at any overzoom, each with one affine map, so the marks of a tile of zoom 10 were drawn
// a median of 56.6 px (93 px at most) from their place at zoom 14 and pitch 45 (#3694, measured with Takumi over a flat DEM). The
// cells are now cut in four until they fit (measured: at most 1.1 px).
test('svg: on 3D terrain, the image of an overzoomed raster tile is drawn at its place (#3694)', async () => {
    const d = await offsets(14, 45, 512, 384, 10, true);
    assert.ok(d.length >= 10, `${d.length} marks found`);
    assert.ok(d[d.length - 1] < 4, `a mark is drawn ${d[d.length - 1].toFixed(1)} px from its place (median ${d[d.length >> 1].toFixed(1)} of ${d.length})`);
});
