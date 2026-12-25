// The outline of a polygon in a line layer has a join at its first corner in the server render, as in the map (#5313).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const ring = [[5, 5], [40, 5], [40, 30], [5, 30], [5, 5]];
const paths = async (geometry: object, layer: object = {}, view: object = {}) => {
    const {svg} = await renderToSVG({center: [22, 17], zoom: 2, width: 400, height: 300, ...view, style: {version: 8, sources: {p: {type: 'geojson', data: geometry as any}},
        layers: [{id: 'l', type: 'line', source: 'p', paint: {'line-width': 30}, ...layer} as any]}});
    return [...svg.matchAll(/<path [^>]*stroke=[^>]* d="([^"]*)"/g)].map(m => m[1]);
};
const polygon = {type: 'Polygon', coordinates: [ring]}, line = {type: 'LineString', coordinates: ring};

test('the ring of a polygon in a line layer is a closed path, and a line that ends at its first point is not', async () => {
    for (const paint of [{'line-width': 30}, {'line-width': 30, 'line-offset': 8}, {'line-width': 4, 'line-gap-width': 6}, {'line-width': 4, 'line-dasharray': [2, 1]}]) for (const view of [{}, {bearing: 30}, {pitch: 1}]) {
        const name = JSON.stringify([paint, view]), closed = await paths(polygon, {paint}, view), open = await paths(line, {paint}, view);
        assert.ok(closed.length && open.length, name);
        // (The dashes of a tilted view are cut into pieces, which are open, and so are other lines at a higher pitch: see below.)
        if (!('line-dasharray' in paint && 'pitch' in view)) assert.ok(closed.every(d => /^M[^M]*z$/.test(d)), `${name}: ${closed}`);
        assert.ok(open.every(d => !d.includes('z')), `${name}: ${open}`);
    }
});

test('the closed ring of a polygon has no square caps', async () => {
    const layer = {layout: {'line-cap': 'square'}, paint: {'line-width': 4, 'line-dasharray': [2, 1]}};
    assert.equal((await paths(polygon, layer)).length, 1);
    // (The caps of a dashed line are a path of their own.)
    assert.equal((await paths(line, layer)).length, 2);
});

test('in a tilted view, the pieces of the ring of a polygon have a join at its first corner', async () => {
    const inner = (ds: string[]) => ds.flatMap(d => d.split(/(?=M)/)).map(part => {
        const points: number[][] = [];
        let x = 0, y = 0;
        for (const [, c, a, b] of part.matchAll(/([Mlhv])(-?\d+)(?: ?(-?\d+))?/g)) {
            if (c === 'M') [x, y] = [+a, +b]; else if (c === 'h') x += +a; else if (c === 'v') y += +a; else { x += +a; y += +b; }
            points.push([x, y]);
        }
        return points;
    });
    for (const pitch of [40, 60]) for (const [name, geometry, joins] of [['polygon', polygon, 4], ['line', line, 3]] as const) {
        const pieces = inner(await paths(geometry, {}, {pitch}));
        // A corner has a join when a piece goes on through it: when it has a point near the corner that is not its end.
        const corners = [...new Set((await corner(geometry, pitch)).map(String))].map(c => c.split(',').map(Number));
        assert.equal(corners.length, 4);
        assert.equal(corners.filter(c => pieces.some(p => p.slice(1, -1).some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 4))).length, joins, `${name} at pitch ${pitch}`);
    }
});
/** The corners of the ring on the screen of a tilted view, in units of the path. */
async function corner(geometry: object, pitch: number) {
    const {svg} = await renderToSVG({center: [22, 17], zoom: 2, width: 400, height: 300, pitch, style: {version: 8, sources: {p: {type: 'geojson', data: geometry as any}}, layers: [{id: 'c', type: 'circle', source: 'p'}]}});
    return [...svg.matchAll(/<circle cx="([^"]*)" cy="([^"]*)"/g)].map(m => [+m[1] * 2, +m[2] * 2]);
}
