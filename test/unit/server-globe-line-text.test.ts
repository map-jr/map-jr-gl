// The SVG of the server renderer draws a glyph or an image of text along a line on the ground of the globe with the affine
// map nearest to the second order of the ground at the glyph (`Placed.second`), which the map adds at each corner (#4805).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {BASELINE, EM, EstimateShaper} from '../../src/labels/text.ts';
import {renderSVG} from '../../src/server/svg.ts';

const id = {z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}, dot = {width: 20, height: 20, pixelRatio: 1};

/**
 * Text of 30 pixels along the parallel at `lat`, seen from (0, 0) at `zoom`, with an image of 20 by 20 pixels between its two
 * glyphs. For each glyph and the image: the farthest that a corner of its box (a glyph: its advance by one em above the
 * baseline) lies in the SVG from where MapLibre GL JS projects it, and the same for the affine map that fits the projection
 * best over the box (least squares on a grid of 11 by 11 points).
 */
function errors(lat: number, zoom: number): {svg: number; best: number}[] {
    const tr = new Transform(), W = 256 * 2 ** zoom;
    tr.width = W; tr.height = W; tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([0, 0], zoom, 0, 0);
    const layer = compileLayer({id: 't', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line', 'text-field': ['format', 'H', {}, ['image', 'dot'], {}, 'H', {}], 'text-size': 30, 'symbol-spacing': 1000}} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-30, lat], [30, lat]]}} as any), 0, 0, 0);
    const shaper = Object.assign(new EstimateShaper(), {images: () => dot});
    const [p] = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels: buildTile(data, 0, [layer], false).labels})), [layer], shaper, new CollisionGrid(), () => ({x: 0, y: 0, ...dot}));
    assert.ok(p?.ground && p.second && p.shaped.images, 'the text lies on the sphere, with a second order and an image');
    const svg = renderSVG({tr, layers: [layer], items: new Map(), labels: [p], fontFamily: 'sans-serif', images: new Map([['dot', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20"/></svg>', width: 20, height: 20}]])});
    const ms = [...svg.matchAll(/<text transform="matrix\(([^)]*)\)"/g)].map(m => m[1].split(' ').map(Number)), [, ...use] = /<use href="#i0" x="(\S+)" y="(\S+)" width="(\S+)" height="(\S+)" transform="matrix\(([^)]*)\)"/.exec(svg)!;
    // (The placeholder of the image is not written as text: two glyphs, #4815.)
    assert.equal(ms.length, 2, svg);
    // (As in globe-line-labels.test.ts: one pixel of the glyph is 1 / cos(lat) pixels of Mercator at zoom 0 in the tile.)
    const unit = 1 / tr.tileScale(0) / Math.cos(lat * Math.PI / 180), em = p.size, k = em / EM, at = (u: number, v: number) => tr.projectTile(id, u, v);
    /** The errors of a box from (x0, y0) to (x1, y1) in pixels of glyph `i`, which the SVG puts at `put(x, y)` on the screen. */
    const box = (i: number, x0: number, y0: number, x1: number, y1: number, put: (x: number, y: number) => number[]) => {
        const ox = p.x + p.curve[i * 3], oy = p.y + p.curve[i * 3 + 1];
        // (The origin of the glyph in the tile, found by Newton's method.)
        let u = p.src.x, v = p.src.y;
        for (let n = 0; n < 20; n++) {
            const [x, y] = at(u, v), [xu, yu] = at(u + 1, v), [xv, yv] = at(u, v + 1), j11 = xu - x, j12 = xv - x, j21 = yu - y, j22 = yv - y, det = j11 * j22 - j12 * j21;
            u += (j22 * (ox - x) - j12 * (oy - y)) / det; v += (j11 * (oy - y) - j21 * (ox - x)) / det;
        }
        const grid: number[][] = [];
        for (let s = 0; s <= 10; s++) for (let t = 0; t <= 10; t++) { const x = x0 + (x1 - x0) * s / 10, y = y0 + (y1 - y0) * t / 10; grid.push([x, y, ...at(u + x * unit, v + y * unit)]); }
        // (The least squares fit of x and y on the screen to 1, x and y of the glyph: the normal equations, solved by Cramer's rule.)
        const det = (A: number[][]) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
        const fit = (j: number) => {
            const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r = [0, 0, 0];
            for (const g of grid) { const z = [1, g[0], g[1]]; for (let m = 0; m < 3; m++) { r[m] += z[m] * g[j]; for (let n = 0; n < 3; n++) M[m][n] += z[m] * z[n]; } }
            return [0, 1, 2].map(n => det(M.map((row, m) => row.map((x, c) => c === n ? r[m] : x))) / det(M));
        };
        const X = fit(2), Y = fit(3), corners = [0, 10, 110, 120].map(n => grid[n]);
        return {
            svg: Math.max(...corners.map(([x, y, ex, ey]) => { const [sx, sy] = put(x, y); return Math.hypot(sx - ex, sy - ey); })),
            best: Math.max(...corners.map(([x, y, ex, ey]) => Math.hypot(X[0] + X[1] * x + X[2] * y - ex, Y[0] + Y[1] * x + Y[2] * y - ey))),
        };
    };
    const line = p.shaped.lines[0], glyphs = [0, 2].map(i => {
        const [a, b, c, d, e, f] = ms[i / 2];
        return box(i, 0, -em, line.advances[i] * k, 0, (x, y) => [e + a * x + c * y, f + b * x + d * y]);
    });
    // (The image is centered one pixel of the font-scale after its place, and 5 units above and 3 pixels below the middle of the line: see svg.ts.)
    const [ux, uy, uw, uh] = use.slice(0, 4).map(Number), [a, b, c, d, e, f] = use[4].split(' ').map(Number), w = line.advances[1] * k, h = w * dot.height / dot.width;
    const cu = k + w / 2, cv = ((line.glyphs[1].dy ?? 0) - 5 - EM * BASELINE * (line.scale ?? 1)) * k + 3;
    assert.ok(Math.abs(uw - w) < 0.01 && Math.abs(uh - h) < 0.01, `the image is ${uw} by ${uh} pixels, ${w} by ${h} expected`);
    const image = box(1, cu - w / 2, cv - h / 2, cu + w / 2, cv + h / 2, (x, y) => { const sx = ux + x - (cu - w / 2), sy = uy + y - (cv - h / 2); return [e + a * sx + c * sy, f + b * sx + d * sy]; });
    return [...glyphs, image];
}

test('a glyph or an image along a line on the ground of the globe lies in the SVG as near to the sphere as an affine map allows (#4805)', () => {
    // At 40° S and zoom 0 a corner of a glyph was up to 13 pixels from where MapLibre GL JS puts it, and the best affine
    // map of the glyph is 2.5 pixels from it.
    for (const [lat, zoom] of [[-40, 0], [-40, 1], [-20, 0], [40, 0]]) {
        const e = errors(lat, zoom), text = e.map(g => `${g.svg.toFixed(2)} px (best ${g.best.toFixed(2)} px)`).join(', ');
        assert.ok(e.every(g => g.svg < g.best + 0.5), `at ${lat}° and zoom ${zoom}, each corner is within half a pixel of the best affine fit: ${text}`);
    }
});
