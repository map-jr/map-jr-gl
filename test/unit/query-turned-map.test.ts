// A query of a rectangle on a turned or tilted flat map gives the features that the rectangle touches, not those of the box around its
// ground (#5800). The truth is taken on the screen: the corners of each square are projected, and the two convex shapes are compared.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mercX, mercY} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {queryGeoJSON} from '../../src/compat/sync-query.ts';
import type {QuerySet} from '../../src/tiles/query.ts';

const make = (lng: number, pitch: number, bearing: number) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 85;
    tr.set([lng, 0], 5, bearing, pitch);
    return tr;
};
const wrap = (lng: number) => ((lng + 540) % 360) - 180;
/** Squares of 0.6 degrees, one each 1.2 degrees around the longitude `lng`. */
const squares = (lng: number) => {
    const out: {id: number; ring: number[][]}[] = [];
    for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
        const x = wrap(lng + i * 1.2), y = j * 1.2;
        out.push({id: out.length + 1, ring: [[x - .3, y - .3], [x + .3, y - .3], [x + .3, y + .3], [x - .3, y + .3], [x - .3, y - .3]]});
    }
    return out;
};
const data = (list: {id: number; ring: number[][]}[]) => ({type: 'FeatureCollection', features: list.map(f => ({type: 'Feature', id: f.id, properties: {}, geometry: {type: 'Polygon', coordinates: [f.ring]}}))});
/** The corners of a feature on the screen, or nothing when one of them is not before the camera. */
const onScreen = (tr: Transform, ring: number[][]) => {
    const out: number[][] = [];
    for (const [lng, lat] of ring.slice(0, 4)) {
        let x = mercX(lng);
        x += Math.round(tr.mx - x);
        const p = tr.mercToScreen(x, mercY(lat)), back = tr.screenToGround(p[0], p[1]);
        if (!(Math.abs(back[0] - x) < 1e-7 && Math.abs(back[1] - mercY(lat)) < 1e-7)) return null;
        out.push(p);
    }
    return out;
};
/** Whether two convex shapes are apart on no line that is at a right angle to one of their sides. */
const meet = (a: number[][], b: number[][]) => [a, b].every(s => s.every((p, i) => {
    const q = s[(i + 1) % s.length], nx = q[1] - p[1], ny = p[0] - q[0], on = (c: number[][]) => c.map(([x, y]) => x * nx + y * ny);
    return Math.max(...on(a)) >= Math.min(...on(b)) && Math.max(...on(b)) >= Math.min(...on(a));
}));
const rect = ([x0, y0, x1, y1]: number[], by: number) => [[x0 - by, y0 - by], [x1 + by, y0 - by], [x1 + by, y1 + by], [x0 - by, y1 + by]];
const ids = (tr: Transform, list: object, box: number[], sets: QuerySet[]) => new Set(queryGeoJSON('s', {data: list, maxzoom: 14}, tr, box, sets).map(f => f.id as number));
const fill: QuerySet = {layer: 'f', radius: 0, kind: 'fill'};

/** A whole square, a part of the view, one that reaches above the horizon, one of no width, one of no height, and the view. */
const boxes = [[330, 240, 470, 370], [390, 290, 410, 310], [100, -400, 300, 450], [250, 200, 250, 500], [200, 420, 600, 420], [0, 0, 800, 600]];

for (const lng of [10, 180]) test(`a rectangle finds the fills that it touches, at longitude ${lng} (#5800)`, () => {
    const list = squares(lng), source = data(list), wrong: string[] = [];
    for (const bearing of [0, 30, 45, 90]) for (const pitch of [0, 60, 80]) {
        const tr = make(lng, pitch, bearing);
        for (const box of boxes) {
            const found = ids(tr, source, box, [fill]);
            let missed = 0, beside = 0, must = 0;
            for (const f of list) {
                const p = onScreen(tr, f.ring);
                if (!p) continue;
                // (Half a pixel on each side of the edge of the rectangle is free: the tiles round the geometry.)
                const inner = box[0] < box[2] && box[1] < box[3] ? meet(p, rect(box, -.5)) : meet(p, rect(box, 0));
                if (inner && meet(p, rect([0, 0, 800, 600], 0))) { must++; if (!found.has(f.id)) missed++; }
                if (found.has(f.id) && !meet(p, rect(box, .5))) beside++;
            }
            if (missed || beside || !must && box[2] === 800) wrong.push(`bearing ${bearing} pitch ${pitch} box ${box}: ${missed} missed, ${beside} beside, of ${must}`);
        }
    }
    assert.deepEqual(wrong, []);
});

test('a rectangle inside one large polygon finds it on a turned and tilted map (#5800)', () => {
    const source = data([{id: 1, ring: [[-40, -40], [40, -40], [40, 40], [-40, 40], [-40, -40]]}]);
    for (const bearing of [30, 90]) for (const pitch of [0, 80]) assert.deepEqual([...ids(make(0, pitch, bearing), source, [300, 250, 500, 400], [fill])], [1]);
});

test('a wide line with an offset and a moved fill are found by the rectangle that touches them on a turned map (#5800)', () => {
    const tr = make(0, 0, 45), lngLat = (x: number, y: number) => tr.unproject(x, y);
    const at = (box: number[], geometry: object, set: QuerySet) => ids(tr, {type: 'FeatureCollection', features: [{type: 'Feature', id: 1, properties: {}, geometry}]}, box, [set]).size;
    // A line along y = 300 of the screen, drawn 20 pixels wide and 30 pixels to its right (below it): from 320 to 340.
    const line = {type: 'LineString', coordinates: [lngLat(100, 300), lngLat(700, 300)]};
    const wide: QuerySet = {layer: 'l', radius: 10, size: {line: true, a: 20, b: 0, o: 30, zoom: 5}};
    assert.deepEqual([[380, 342, 420, 360], [380, 336, 420, 360], [380, 290, 420, 316], [380, 290, 420, 324]].map(b => at(b, line, wide)), [0, 1, 0, 1]);
    // A square of 40 pixels at the center of the screen, moved 100 pixels to the right.
    const square = {type: 'Polygon', coordinates: [[[380, 280], [420, 280], [420, 320], [380, 320], [380, 280]].map(([x, y]) => lngLat(x, y))]};
    const moved: QuerySet = {layer: 'f', radius: 0, kind: 'fill', translate: [100, 0]};
    assert.deepEqual([[522, 290, 540, 310], [500, 322, 520, 340], [516, 290, 530, 310], [380, 280, 420, 320]].map(b => at(b, square, moved)), [0, 0, 1, 0]);
});

test('a point query is not changed by the turn of the map (#5800)', () => {
    const source = data(squares(10)), line: QuerySet = {layer: 'f', radius: 25};
    // (A point has no ground to test with: it is asked with the box in the tile, as before.)
    for (const [bearing, pitch] of [[30, 0], [45, 60]]) {
        const tr = make(10, pitch, bearing);
        for (const [x, y] of [[400, 300], [123, 456], [700, 200]]) assert.ok(queryGeoJSON('s', {data: source, maxzoom: 14}, tr, [x, y, x, y], [line]).length < 6);
    }
});
