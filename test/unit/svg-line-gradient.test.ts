// The server renderer draws a line with `line-gradient` in the colors of the gradient along the line, not in its
// line-color (#3181).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

const svg = async (paint: Record<string, unknown>, layout = {}) => (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 200, style: {version: 8,
    sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-90, 0], [90, 0]]}}}},
    layers: [{id: 'l', type: 'line', source: 'l', layout, paint: {'line-width': 4, ...paint}}]}})).svg;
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

test('a gradient line of 30 pixels is drawn, in pieces of at least 4 pixels', async () => {
    const out = (await renderToSVG({center: [0, 0], zoom: 2, width: 400, height: 300, style: {version: 8,
        sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[20, 20], [20 + 30 / 2048 * 360, 20]]}}}},
        layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-width': 6, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']}}]}})).svg;
    // (30 pixels are at most 7 pieces of 4 pixels.)
    const n = (out.match(/<path stroke=/g) ?? []).length;
    assert.ok(n > 1 && n <= 7, String(n));
});

test('a step gradient with 2047 stops cuts a line into at most 64 pieces', async () => {
    const out = await svg({'line-gradient': ['step', ['line-progress'], 'red', ...Array.from({length: 2047}, (_, i) => [(i + 1) / 2048, i % 2 ? 'red' : 'blue']).flat()]});
    // (Each of the four tiles at the line has half of it, which is at most 32 pieces and the rest of a piece.)
    const n = out.split('<g transform').slice(1).map(g => (g.match(/M/g) ?? []).length);
    assert.ok(n.length === 4 && n.every(k => k > 2 && k <= 33), String(n));
});

test('line-opacity is on the group, so that the line is not darker where its pieces overlap', async () => {
    const out = await svg({'line-opacity': 0.5, 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']});
    assert.match(out, /<g transform="[^"]+"[^>]* opacity="0.5">/);
    assert.doesNotMatch(out, /stroke-opacity/);
});

/** Each path of the SVG with its stroke, its other attributes, its data and the screen x of the start of each subpath. */
const paths = (out: string) => [...out.matchAll(/matrix\(([^)]+)\)[^>]*>(.*?)<\/g>/g)].flatMap(([, m, ps]) => {
    const t = m.split(' ').map(Number);
    return [...ps.matchAll(/<path stroke="(#[0-9a-f]{6})"([^>]*) d="([^"]+)"/g)].map(p => ({color: p[1], attrs: p[2], d: p[3],
        xs: [...p[3].matchAll(/M(-?[\d.]+) /g)].map(x => +x[1] * t[0] + t[4])}));
});
const step = (at: number) => ['step', ['line-progress'], 'red', at, 'blue'];

test('a stop of a step gradient is within 1 pixel of its place for every width and cap, and is drawn over the band before it', async () => {
    // The stop at 0.25 of the line from -90 to 90 degrees is at -45 degrees, 128 pixels left of the center (x 300).
    for (const w of [4, 20]) for (const cap of ['butt', 'round', 'square']) {
        const out = await svg({'line-width': w, 'line-gradient': step(0.25)}, {'line-cap': cap});
        const blue = Math.min(...paths(out).filter(p => p.color === '#0000ff').flatMap(p => p.xs));
        assert.ok(Math.abs(blue - 172) <= 1, `width ${w}, ${cap}: blue starts at ${blue}`);
        // In the tile of the stop, the red piece comes before the blue one.
        const g = out.split('<g transform').find(g => g.includes('#ff0000') && g.includes('#0000ff'))!;
        assert.ok(g.indexOf('stroke="#ff0000"') < g.indexOf('stroke="#0000ff"'), `width ${w}, ${cap}`);
    }
});

test('only the two ends of a gradient line have the cap of the layer', async () => {
    for (const cap of ['round', 'square']) {
        const out = await svg({'line-width': 20, 'line-gradient': step(0.5)}, {'line-cap': cap});
        assert.doesNotMatch(out, /<g [^>]*stroke-linecap/, cap);
        // A cap is a segment `M…L…` (a piece has `h`), one at each end of the line in a tile; a square cap shares the path
        // of its piece. The line runs from x 44 to x 556, and a square cap starts half the width (10 pixels) before it and
        // ends 10 pixels after it.
        const ps = paths(out), ends = ps.filter(p => p.d.includes('L'));
        assert.ok(ps.every(p => p.attrs.includes('stroke-linecap') === (cap === 'round' && ends.includes(p))), cap);
        const at = cap === 'round' ? [44, 556] : [34, 566];
        for (const [x, color] of [[at[0], '#ff0000'], [at[1], '#0000ff']] as const)
            assert.ok(ends.some(p => p.color === color && p.xs.some(px => Math.abs(px - x) <= 1)),`${cap}: no ${color} cap at ${x}: ${JSON.stringify(ends)}`);
    }
});

test('a gradient line is drawn over the lines before it, in the order of the features', async () => {
    // The vertical line comes first and is blue where the horizontal line, red there, crosses it: the red one is on top.
    const line = (c: number[][]) => ({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: c}});
    const out = (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 400, style: {version: 8,
        sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'FeatureCollection', features: [line([[-100, 50], [-100, 25]]), line([[-160, 30], [-30, 30]])]}}},
        layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-width': 6, 'line-gradient': step(0.5)}}]}})).svg;
    const ps = paths(out), v = ps.flatMap((p, i) => p.d.includes('v') ? [i] : []), h = ps.flatMap((p, i) => p.d.includes('h') ? [i] : []);
    assert.ok(v.length && h.length && Math.max(...v) < Math.min(...h), `vertical ${v}, horizontal ${h}`);
});

test('a line-opacity of each feature is the opacity of its gradient line (#3504)', async () => {
    const line = (o: number, y: number) => ({type: 'Feature', properties: {o}, geometry: {type: 'LineString', coordinates: [[-90, y], [90, y]]}});
    const out = (await renderToSVG({center: [0, 0], zoom: 1, width: 600, height: 200, style: {version: 8,
        sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'FeatureCollection', features: [line(0.2, 10), line(1, -10)]}}},
        layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-width': 4, 'line-opacity': ['get', 'o'], 'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']}}]}})).svg;
    assert.match(out, /stroke-opacity="0\.2"/);
    assert.match(out, /<path stroke="#[0-9a-f]{6}" stroke-width="[^"]*" vector-effect/);
});

test('the dashes of a gradient line go on from tile to tile (#5616)', async () => {
    // (Two tiles of zoom 2 side by side, 512 pixels wide each: a dash and its gap of 30 pixels do not fit into 512.)
    const out = (await renderToSVG({center: [0, 20], zoom: 2, width: 400, height: 300, style: {version: 8,
        sources: {l: {type: 'geojson', lineMetrics: true, data: {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [[-120, 20], [120, 20]]}}}},
        layers: [{id: 'l', type: 'line', source: 'l', paint: {'line-width': 6, 'line-dasharray': [3, 2], 'line-gradient': step(0.5)}}]}})).svg;
    // The place on the screen where the pattern of each path starts, from the start of the line at x = 200 - 120 / 360 * 2048.
    const at = paths(out).map(p => (((p.xs[0] - +/dashoffset="([\d.]+)"/.exec(p.attrs)![1] - (200 - 2048 / 3)) % 30) + 30) % 30);
    assert.ok(at.length >= 2 && at.every(v => Math.min(v, 30 - v) < 0.2), String(at));
});
