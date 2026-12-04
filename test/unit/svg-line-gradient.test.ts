// The server renderer draws a line with `line-gradient` in the colors of the gradient along the line, not in its
// line-color (#3181).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const svg = async (paint: Record<string, unknown>) => (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 200, style: {version: 8,
    sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-90, 0], [90, 0]]}}}},
    layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-width': 4, ...paint}}]}})).svg;
/** Each stroke color with the screen x of the start of its path. */
const strokes = (out: string) => [...out.matchAll(/matrix\(([^)]+)\)[^>]*>(.*?)<\/g>/g)].flatMap(([, m, paths]) => {
    const t = m.split(' ').map(Number);
    return [...paths.matchAll(/<path stroke="(#[0-9a-f]{6})"[^>]* d="M(-?[\d.]+) /g)].map(p => [p[1], +p[2] * t[0] + t[4]] as const);
}).sort((a, b) => a[1] - b[1]);

test('a line-gradient from red to blue is red at the start of the line and blue at its end, and has no black', async () => {
    const s = strokes(await svg({'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']}));
    assert.ok(s.length > 10, String(s));
    assert.ok(!s.some(([c]) => c === '#000000'), String(s));
    const [r0, , b0] = s[0][0].match(/\w\w/g)!.map(h => parseInt(h, 16)), [r1, , b1] = s[s.length - 1][0].match(/\w\w/g)!.map(h => parseInt(h, 16));
    assert.ok(r0 > 240 && b0 < 15 && b1 > 240 && r1 < 15, `${s[0][0]} ${s[s.length - 1][0]}`);
});

test('a step line-gradient has the color of each step and is drawn when line-color is transparent', async () => {
    const out = await svg({'line-color': 'rgba(0,0,0,0)', 'line-gradient': ['step', ['line-progress'], 'red', 0.5, 'blue']});
    const colors = new Set(strokes(out).map(([c]) => c));
    assert.deepEqual([...colors].sort(), ['#0000ff', '#ff0000']);
});
