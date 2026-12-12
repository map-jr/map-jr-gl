// On 3D terrain a raster tile is drawn in cells whose corners take the height of the ground. Two tiles of different zoom levels
// that meet take the heights of their edge points at different places, so on a curved ground a gap or a step shows between them (#3305).
// The edge points of the finer tile must lie on the straight line between the edge points of the coarser tile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EXTENT} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';

test('renderToSVG puts the edge of a fine raster tile on the edge of a coarse one on 3D terrain', () => {
    const tr = new Transform(); tr.width = 600; tr.height = 400; tr.set([0.4, 0.4], 2, 0, 45);
    // A ground that bends along the edge between the tiles.
    tr.heightAt = (_mx, my) => 3000 * Math.sin(my * 200);
    const calls: {z: number, x: number, y: number, px: number, py: number, h: number}[] = [];
    const project = tr.projectTile.bind(tr);
    tr.projectTile = (id, x, y, metres, out) => {
        // A height that the cell passes is the one to check; the other callers take the height of the ground at the point.
        const n = 2 ** id.z, h = metres ?? tr.heightAt!((id.x + x / EXTENT) / n, (id.y + y / EXTENT) / n);
        if (id.z === 2 || metres !== undefined) calls.push({z: id.z, x, y, px: (id.x + x / EXTENT) / n, py: (id.y + y / EXTENT) / n, h});
        return project(id, x, y, metres, out);
    };
    const prop = (v: unknown) => ({dd: false, eval: () => v});
    const layer = {id: 'r', type: 'raster', source: 's', visible: true, minzoom: 0, maxzoom: 25, p: {opacity: prop(1), resampling: prop(undefined), rasterResampling: prop('linear'), saturation: prop(0), contrast: prop(0), brightnessMin: prop(0), brightnessMax: prop(1), hueRotate: prop(0)}};
    const tile = (z: number, x: number, y: number) => ({id: {z, x, y, w: 0}, matrix: [1, 0, 0, 1, 0, 0], scale: 1, clip: [0, 0, EXTENT, EXTENT], tile: {href: 'data:,x'}});
    // The zoom 2 tile (1, 1) has its right edge at x = 0.5, and the zoom 3 tile (4, 2) has its left edge there.
    renderSVG({tr, layers: [layer] as any, items: new Map([['s', [tile(2, 1, 1), tile(3, 4, 2)] as any]]), labels: [], images: new Map(), fontFamily: 'sans-serif'});
    const coarse = calls.filter(c => c.z === 2 && c.px === 0.5 && c.y % (EXTENT / 8) === 0).sort((a, b) => a.py - b.py).filter((c, i, all) => !i || c.py !== all[i - 1].py), fine = calls.filter(c => c.z === 3 && c.px === 0.5);
    assert.ok(coarse.length > 2 && fine.length > 2, 'both tiles have points on the shared edge');
    for (const f of fine) {
        const hi = coarse.findIndex(c => c.py >= f.py - 1e-12), lo = Math.max(hi - 1, 0), a = coarse[lo], b = coarse[hi === lo ? hi + 1 : hi];
        const line = a.h + (b.h - a.h) * (f.py - a.py) / (b.py - a.py);
        assert.ok(Math.abs(f.h - line) < 1e-6 * 3000, `the fine point at ${f.py} is ${f.h} m and the coarse edge is ${line} m there`);
    }
});
