// Unit tests for the reduction of the rings of fills and of lines by `simplify` (#3636): the method of Visvalingam drops
// a spike, whose triangle is thin, and keeps the corners of the outline. The reduction before it kept a vertex every
// `simplify` pixels along the outline, so a spike taller than `simplify` stayed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

// At zoom 10, one pixel is 360 / 512 / 2^10 degrees. Each shape has a spike 0.2 pixels wide and 5 pixels tall on a side
// of 20 pixels: its triangle has an area of 0.5 pixels², under (3 / 2)² for `simplify` 3.
const px = 360 / 512 / 2 ** 10;
const at = (pts: number[][], dx: number, dy: number) => pts.map(([x, y]) => [(x + dx) * px, (y + dy) * px]);
const spiked = [[0, 0], [10, 0], [10.1, 5], [10.2, 0], [20, 0]];
const data = {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {k: 'line'}, geometry: {type: 'LineString', coordinates: at(spiked, 10, 10)}},
    {type: 'Feature', properties: {k: 'corner'}, geometry: {type: 'LineString', coordinates: at([[0, 0], [10, 0.2], [20, 0], [20, 20]], 10, 40)}},
    {type: 'Feature', properties: {k: 'fill'}, geometry: {type: 'Polygon', coordinates: [at([...spiked, [20, -20], [0, -20], [0, 0]], 50, 40)]}},
]};
const layer = (k: string, type: string, paint: object) => ({id: k, type, source: 'g', filter: ['==', ['get', 'k'], k], paint, metadata: {'map-jr:first-view': {simplify: 3, minSize: 0}}});
const style = {version: 8, sources: {g: {type: 'geojson', data}}, layers: [
    layer('line', 'line', {'line-color': '#0000ff'}), layer('corner', 'line', {'line-color': '#00ff00'}), layer('fill', 'fill', {'fill-color': '#ff0000'}),
]};
/**
 * The most segments (`l`, `h`, `v` and the `z` that closes a ring) of one ring of the paths of one color. (The tile next
 * to the shapes has a piece of each in its buffer, which has fewer.)
 */
const segments = (svg: string, attr: string) => {
    const d = [...svg.matchAll(/<path [^>]*>/g)].map(m => m[0]).filter(p => p.includes(attr)).map(p => /\bd="([^"]*)"/.exec(p)?.[1] ?? '').join('');
    return Math.max(...d.split('M').map(r => r.match(/[lhvz]/g)?.length ?? 0));
};

test('simplify drops a spike of a line and of a fill, and keeps the corners (#3636)', async () => {
    const {svg} = await renderToSVG({style, center: [0, 0], zoom: 10, width: 300, height: 300, firstView: true} as any);
    assert.equal(segments(svg, 'stroke="#0000ff"'), 1, 'the line with a spike is one straight segment');
    assert.equal(segments(svg, 'stroke="#00ff00"'), 2, 'the line with a corner keeps the corner and drops the bend of 0.2 pixels');
    assert.equal(segments(svg, 'fill="#ff0000"'), 4, 'the square with a spike keeps its four corners');
});

test('a line that turns back past a neighbor keeps its far end, though its triangle is flat (#3636)', async () => {
    // The fourth line of the render fixture line-join/miter: up 30 pixels and back down 15. Its middle vertex has a
    // triangle of area 0 and is 15 pixels beyond the base, so dropping it cut the top of the line.
    const dead = {version: 8, sources: {g: {type: 'geojson', data: {type: 'LineString', coordinates: at([[0, 0], [0, 30], [0, 15]], 10, 10)}}},
        layers: [{id: 'dead', type: 'line', source: 'g', paint: {'line-color': '#ff00ff', 'line-width': 8}}]};
    for (const simplify of [undefined, 3]) {
        const {svg} = await renderToSVG({style: dead, center: [0, 0], zoom: 10, width: 300, height: 300, ...simplify && {overrides: {dead: {simplify}}}} as any);
        assert.equal(segments(svg, 'stroke="#ff00ff"'), 2, `simplify ${simplify ?? 'default'} keeps the vertex where the line turns back`);
    }
});

test('a simplify of 0 or less keeps the spike, and a negative value is not taken as positive (#3636)', async () => {
    const at = async (simplify: number) => segments((await renderToSVG({style, center: [0, 0], zoom: 10, width: 300, height: 300, firstView: true, overrides: {line: {simplify}}} as any)).svg, 'stroke="#0000ff"');
    assert.equal(await at(0), 4, 'simplify 0 keeps every vertex of the line with a spike');
    assert.equal(await at(-3), 4, 'simplify -3 keeps every vertex, as 0 does');
});
