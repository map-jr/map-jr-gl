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
const fetch = (async () => new Response(tile, {headers: {'content-type': 'image/png'}})) as unknown as typeof globalThis.fetch;
const lngLat = (X: number, Y: number) => [X * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * Y))) * 180 / Math.PI];
const W = 512, H = 384;

/** The center of the pixels of each color of a mark, by the key `r * 256 + g`. */
function marks(px: Uint8Array) {
    const sums = new Map<number, number[]>();
    for (let i = 0; i < W * H; i++) if (px[i * 4 + 2] === 200) {
        const s = sums.get(px[i * 4] * 256 + px[i * 4 + 1]) ?? [0, 0, 0];
        s[0] += i % W + 0.5; s[1] += Math.floor(i / W) + 0.5; s[2]++;
        sums.set(px[i * 4] * 256 + px[i * 4 + 1], s);
    }
    return new Map([...sums].filter(([, s]) => s[2] >= 3).map(([k, s]) => [k, [s[0] / s[2], s[1] / s[2]]]));
}

test('svg: in a tilted view, the image of an overzoomed raster tile is drawn at its place (#3683)', async () => {
    // The view is at zoom 14 and pitch 45 over the center of the tile 10/530/360 of a source whose maxzoom is 10.
    const view = {center: lngLat(530.5 / 1024, 360.5 / 1024), zoom: 14, pitch: 45, width: W, height: H, fetch, format: 'png', rasteriser: raw};
    const style = {version: 8, sources: {r: {type: 'raster', tiles: ['https://r.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 10}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}}, {id: 'r', type: 'raster', source: 'r', paint: {'raster-resampling': 'nearest'}}]};
    const drawn = marks((await renderToImage({...view, style} as any)).image);
    // The places of the marks: a circle of the color of each mark at the center of the mark.
    const features = [...drawn.keys()].map(key => {
        const k = key >> 10, l = (key & 255) >> 2, c = [(k * 16 + 2) / 1024, (l * 16 + 2) / 1024];
        return {type: 'Feature', properties: {c: `rgb(${k * 4},${l * 4},200)`}, geometry: {type: 'Point', coordinates: lngLat((530 + c[0]) / 1024, (360 + c[1]) / 1024)}};
    });
    const circles = {version: 8, sources: {p: {type: 'geojson', data: {type: 'FeatureCollection', features}}},
        layers: [{id: 'p', type: 'circle', source: 'p', paint: {'circle-color': ['get', 'c'], 'circle-radius': 3, 'circle-pitch-scale': 'viewport'}}]};
    const places = marks((await renderToImage({...view, style: circles} as any)).image);
    const offsets = [...drawn].flatMap(([k, p]) => places.has(k) ? [Math.hypot(p[0] - places.get(k)![0], p[1] - places.get(k)![1])] : []).sort((a, b) => a - b);
    assert.ok(offsets.length >= 10, `${offsets.length} marks found`);
    const median = offsets[offsets.length >> 1];
    assert.ok(median < 2, `the marks are drawn ${median.toFixed(1)} px from their place (median of ${offsets.length})`);
});
