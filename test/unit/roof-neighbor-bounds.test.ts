// The tiles around a tile, which a vector source with roof shapes requests for the outline of a building that an edge
// cuts (#3814), follow the `bounds` of the source as the tile itself does: a tile outside is not requested.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';

const Z = 16, N = 2 ** Z, X = 34000, Y = 22000;
// A projection of the web mercator: the fraction of the world, from the left and from the top.
const proj = {x: (lng: number) => (lng + 180) / 360, y: (_lng: number, lat: number) => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2};
const lng = (x: number) => x / N * 360 - 180, lat = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) * 180 / Math.PI;

const urlsOf = (bounds?: number[]) => {
    let asked: {near?: (string | null)[]; url: string} | undefined;
    const backend = {load: (r: typeof asked) => { asked = r; return new Promise(() => {}); }, cancel() {}};
    const e = Object.assign(Object.create(Engine.prototype), {
        renderer: {}, backends: [backend], tiles: new Map(), uploads: [], most: new WeakMap(), nextBackend: 0, nextReq: 0, tilesVersion: 0, freshTiles: new Map(),
        frameNo: 1, frameTime: 0, zoomMovedAt: -1e9, sourceSigs: new Map(), stateLog: new Map(), zoomBuilt: new Set(), tap: false, dpr: 1, tr: {proj, zoom: Z},
        style: {sources: {s: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], maxzoom: Z, bounds}},
            layers: [{id: 'b', type: 'fill-extrusion', source: 's', 'source-layer': 'building', layout: {'fill-extrusion-roof-shape': 'gabled'}}]},
        repaint() {}, invalidate() {}, emit() {}, ground() {},
    });
    const key = `s|${Z}/${X}/${Y}`;
    e.request('s', {z: Z, x: X, y: Y, w: 0, key}, key);
    return asked!.near!.map(u => u && u.replace('https://tiles.test/', ''));
};

test('the tiles around a tile are requested for roof shapes, and not outside the bounds of the source', () => {
    // Cells run by x (left, same, right), then by y (above, same, below).
    assert.deepEqual(urlsOf(), [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => `${Z}/${X + dx}/${Y + dy}.pbf`)));
    // The bounds end at the right edge of the tile: the three tiles on the right are outside.
    const near = urlsOf([lng(X - 5000), lat(Y + 5000), lng(X + 1), lat(Y - 5000)]);
    assert.deepEqual(near.slice(6), [null, null, null]);
    assert.equal(near.slice(0, 6).every(Boolean), true);
});
