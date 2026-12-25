// The server renderer fills a line in a fill layer as the map does: with the triangles of earcut where the line crosses itself (#5252).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, toGL} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {renderToSVG} from '../../src/server.ts';

const bow = [[-10, 10], [10, 10], [-10, -10], [10, -10]], square = [[-10, 10], [10, 10], [10, -10], [-10, -10]];
const line = (coordinates: number[][]) => ({type: 'LineString', coordinates});
/** The paths of the render: the rings of each (in units of the path) and its attributes. */
async function paths(data: object, paint: object = {}, type = 'fill', view: object = {}) {
    const {svg} = await renderToSVG({center: [0, 0], zoom: 0, width: 512, height: 512, ...view, style: {version: 8, sources: {g: {type: 'geojson', data: data as any}}, layers: [{id: 'l', type, source: 'g', paint} as any]}});
    return [...svg.matchAll(/<path ([^>]*?)d="(M[^"]*)"\/>/g)].filter(m => m[1].includes('fill=')).map(([, attrs, d]) => ({attrs, rings: d.split(/(?=M)/).map(part => {
        const points: number[][] = [];
        let x = 0, y = 0;
        for (const [, c, a, b] of part.matchAll(/([Mlhv])(-?\d+)(?: ?(-?\d+))?/g)) {
            if (c === 'M') [x, y] = [+a, +b]; else if (c === 'h') x += +a; else if (c === 'v') y += +a; else { x += +a; y += +b; }
            points.push([x, y]);
        }
        return points;
    })}));
}
const area = (p: number[][]) => Math.abs(p.reduce((t, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return t + x * v - u * y; }, 0)) / 2;

test('a line that crosses itself is filled with the triangles of the map', async () => {
    const b = toGL(buildTile(sliceGeoJSON(prepareGeoJSON(line(bow) as any), 0, 0, 0), 0, [compileLayer({id: 'l', type: 'fill', source: 'g'})!], false)).tile.layers.l as any, map: number[][][] = [];
    // (A unit of the path is a quarter of a pixel, and the tile has 8 units a pixel.)
    for (let i = 0; i < b.idx.length; i += 3) map.push([0, 1, 2].map(k => [b.pos[b.idx[i + k] * 2] / 2, b.pos[b.idx[i + k] * 2 + 1] / 2]));
    const [filled, edge] = await paths(line(bow));
    assert.equal(filled.rings.length, map.length);
    filled.rings.forEach((r, i) => assert.ok(Math.abs(area(r) - area(map[i])) < 0.03 * area(map[i]), `${area(r)} and ${area(map[i])}`));
    // The edges are the line, closed, and no edge of a triangle inside it.
    assert.match(edge.attrs, /^fill="none" stroke="#000000" stroke-width="1"/);
    assert.deepEqual([edge.rings.length, edge.rings[0].length, edge.rings[0][0]], [1, 5, edge.rings[0][4]]);
});

test('a line that does not cross itself is filled as one ring, and the ring of a polygon has no edge of its own', async () => {
    const [filled, edge] = await paths(line(square)), polygon = await paths({type: 'Polygon', coordinates: [[...square, square[0]]]});
    assert.equal(polygon.length, 1);
    assert.deepEqual([filled.rings.length, area(filled.rings[0])], [1, area(polygon[0].rings[0])]);
    assert.ok(edge.attrs.includes('fill="none"'));
});

test('the edge of a line in a fill layer: a line of two points, fill-antialias, fill-outline-color and a tilted view', async () => {
    const two = await paths(line(bow.slice(0, 2)));
    assert.equal(two.length, 1);
    assert.match(two[0].attrs, /fill="none" stroke="#000000"/);
    assert.equal((await paths(line(bow), {'fill-antialias': false})).length, 1);
    assert.match((await paths(line(bow), {'fill-outline-color': '#f00'}))[1].attrs, /stroke="#ff0000"/);
    assert.equal((await paths(line(bow), {}, 'fill', {pitch: 40})).length, 2);
    // (The walls of a line in a fill-extrusion layer are not in the picture.)
    assert.equal((await paths(line(bow), {'fill-extrusion-height': 10}, 'fill-extrusion')).length, 0);
});
