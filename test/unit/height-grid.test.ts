// Unit test for #1459: the heights of 3D terrain on the CPU (the centre of the camera, queryTerrainElevation) agree with
// the full elevation image, as MapLibre GL JS reads it. The grid took one pixel in four of a tile of 512 pixels, and over
// the Alps the centre at zoom 8 lay 430 m above the height that MapLibre GL JS gives.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TileBuilder, packHeights} from '../../src/tiles/tiles.ts';
import {groundHeight} from '../../src/geo/geo.ts';
import {Engine} from '../../src/engine/engine.ts';
import {fillMesh} from '../../src/engine/terrain.ts';

test('the height grid of a 512-pixel elevation tile agrees with the full image within 1 m (#1459, #2947)', async () => {
    // A ridged terrain in the terrarium encoding, 900 m to 3100 m, with ridges 16 to 20 pixels apart. (The grid of one
    // pixel in four was up to 418 m off here, and a grid of 2 x 2 means about 100 m.)
    const W = 512, height = (x: number, y: number) => 2000 + 800 * Math.sin(x * 0.4) * Math.cos(y * 0.3) + 300 * Math.sin((x + 2 * y) * 0.15);
    const data = new Uint8Array(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const v = height(x, y) + 32768, k = (y * W + x) * 4;
        data[k] = Math.floor(v / 256); data[k + 1] = Math.floor(v % 256); data[k + 2] = Math.floor(v % 1 * 256); data[k + 3] = 255;
    }
    const b = new TileBuilder((async () => new Response(new Uint8Array(1))) as typeof fetch);
    b.decodeImage = () => ({width: W, height: W, data});
    const tile = (await b.loadElevation({id: 1, url: 'https://tiles.test/0/0/0.png', encoding: 'terrarium'}))!;
    // The full image read as MapLibre GL JS reads it: bilinear between the centres of the pixels.
    const full = (fx: number, fy: number) => {
        const x = Math.min(Math.max(fx * W - 0.5, 0), W - 1), y = Math.min(Math.max(fy * W - 0.5, 0), W - 1), x0 = Math.floor(x), y0 = Math.floor(y);
        const x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(W - 1, y0 + 1), tx = x - x0, ty = y - y0;
        return (height(x0, y0) * (1 - tx) + height(x1, y0) * tx) * (1 - ty) + (height(x0, y1) * (1 - tx) + height(x1, y1) * tx) * ty;
    };
    const grids = new Map([['0/0/0', tile.grid]]);
    let worst = 0;
    for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
        const fx = (i + 0.37) / 40, fy = (j + 0.61) / 40, want = full(fx, fy);
        worst = Math.max(worst, Math.abs(groundHeight(grids, fx, fy, 0) - want));
    }
    assert.ok(worst < 1, `the grid is ${worst.toFixed(0)} m off the full image at worst`);
    assert.ok(tile.lo < 1000 && tile.hi > 3000, `lo and hi are those of the full image: ${tile.lo}, ${tile.hi}`);
});

// #2947: on a ridge of one pixel and a checkerboard of one pixel, a grid of 2 x 2 means was up to 60 m off in groundHeight and
// 62 m off in the mesh, 3 levels below the elevation tile. Both now read the pixels, bilinear between their centers.
async function dem(height: (x: number, y: number) => number) {
    const W = 512, data = new Uint8Array(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const v = height(x, y) + 32768, k = (y * W + x) * 4;
        data[k] = Math.floor(v / 256); data[k + 1] = Math.floor(v % 256); data[k + 3] = 255;
    }
    const b = new TileBuilder((async () => new Response(new Uint8Array(1))) as typeof fetch);
    b.decodeImage = () => ({width: W, height: W, data});
    const tile = (await b.loadElevation({id: 1, url: 'https://tiles.test/10/500/300.png', encoding: 'terrarium'}))!;
    // (px and py in pixels of the image, from its top-left corner.)
    const full = (px: number, py: number) => {
        const x = Math.min(Math.max(px - 0.5, 0), W - 1), y = Math.min(Math.max(py - 0.5, 0), W - 1), x0 = Math.floor(x), y0 = Math.floor(y);
        const x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(W - 1, y0 + 1), tx = x - x0, ty = y - y0;
        return (height(x0, y0) * (1 - tx) + height(x1, y0) * tx) * (1 - ty) + (height(x0, y1) * (1 - tx) + height(x1, y1) * tx) * ty;
    };
    return {W, grids: new Map([['10/500/300', tile.grid]]), full};
}

for (const [name, height] of [['a ridge', (x: number) => x === 301 ? 100 : 0], ['a checkerboard', (x: number, y: number) => (x + y) % 2 ? 100 : 0]] as const) {
    test(`groundHeight and the terrain mesh read the pixels of a 512-pixel elevation image on ${name} of one pixel (#2947)`, async () => {
        const {W, grids, full} = await dem(height);
        let worst = 0;
        for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) {
            const px = 280 + i * 0.73, py = 180 + j * 0.61;
            worst = Math.max(worst, Math.abs(groundHeight(grids, (500 + px / W) / 1024, (300 + py / W) / 1024, 10) - full(px, py)));
        }
        assert.ok(worst < 1, `groundHeight is ${worst.toFixed(1)} m off the full image at worst`);
        // The mesh of ground tiles 1, 2 and 4 levels below the elevation tile: the tile of level 11 reads the elevation
        // tile one level above it (see demLevel), and those of levels 12 and 14 overscale it by 1 and 3 levels.
        for (const gz of [11, 12, 14]) {
            const k = 2 ** (gz - 10), id = {z: gz, x: 500 * k + Math.floor(k * 300 / W), y: 300 * k + Math.floor(k * 200 / W), w: 0, key: ''};
            const e = Object.assign(Object.create(Engine.prototype), {style: {sources: {dem: {type: 'raster-dem', tileSize: 512, minzoom: 0, maxzoom: 10}}, terrain: {source: 'dem'}}, heights: grids, rawElevation: 0});
            const mesh = new Float32Array(129 * 129);
            fillMesh.call(e, mesh, id);
            let off = 0;
            for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
                const px = ((id.x % k) + i / 128) / k * W, py = ((id.y % k) + j / 128) / k * W;
                off = Math.max(off, Math.abs(mesh[j * 129 + i] - full(px, py)));
            }
            assert.ok(off < 1, `the mesh of level ${gz} is ${off.toFixed(1)} m off the full image at worst`);
        }
    });
}

// #5146: the grids are 16-bit numbers, which take half the memory of floats.
test('packHeights: 16-bit heights are within half a step, and the lowest and the highest height stay as they are (#5146)', () => {
    for (const [lo, hi] of [[-12.5, 4083.5], [0, 8.25], [431, 431]]) {
        const all = Float32Array.from({length: 256 * 256}, (_, i) => lo + (hi - lo) * (i * 7919 % 65536) / 65535);
        const g = packHeights(all, lo, hi);
        assert.ok(g.h instanceof Uint16Array, `${lo} to ${hi} m is packed`);
        assert.equal(g.h.byteLength, all.byteLength / 2);
        let worst = 0, low = Infinity, high = -Infinity;
        all.forEach((want, i) => { const got = g.lo + g.h[i] * g.step; worst = Math.max(worst, Math.abs(got - want)); low = Math.min(low, got); high = Math.max(high, got); });
        assert.ok(worst <= g.step / 2 + 1e-3 && worst < 0.032, `${lo} to ${hi} m: ${worst} m off at worst`);
        assert.ok(Math.abs(low - lo) < 1e-6 && Math.abs(high - hi) < 1e-6, `${low} to ${high}`);
    }
});

test('packHeights: heights between the 16-bit steps are rounded to the nearest one (#5146)', () => {
    const all = Float32Array.from({length: 4096}, (_, i) => Math.abs(Math.sin(i * 12.9898)) * 4000), lo = Math.min(...all), hi = Math.max(...all), g = packHeights(all, lo, hi);
    assert.ok(all.every((want, i) => Math.abs(g.lo + g.h[i] * g.step - want) <= g.step / 2 + 1e-3));
});

test('packHeights: a tile whose heights span more than 4,096 m keeps its exact heights (#5146)', () => {
    // (Such as a tile with -10,000 m where it has no data: 16-bit numbers would be 11 cm off there.)
    const all = Float32Array.from([-10000, 12.34, 4478, 0]), g = packHeights(all, -10000, 4478);
    assert.deepEqual([...g.h].map(h => g.lo + h * g.step), [...all]);
});
