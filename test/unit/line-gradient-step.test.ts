// A `line-gradient` with a `step` expression keeps hard steps, as in MapLibre GL JS, even where its stops are a
// millionth of the line apart (#1808; the render tests `line-gradient/gradient-step-zoomed*`). The layer has the stops,
// the shader takes the color of the last stop at or below the place along the line, and the vertices carry that place
// in 24 bits.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile, tessellate, LINE_VERTEX} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const gradient = ['step', ['line-progress'], 'rgba(0, 0, 255, 0.5)', 0.03, '#f00', 0.4, '#0f0'];

test('line-gradient step: the layer has each stop and the color from each, the color of a stop as written', () => {
    const L = compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-gradient': gradient}})!;
    assert.deepEqual(Array.from(L.steps ?? []), [-1, Math.fround(0.03), Math.fround(0.4)]);
    // (0.03 as a 32-bit float is below 0.03: a color taken there would be the one before.)
    assert.deepEqual(Array.from(L.ramp!), [0, 0, 127, 127, 255, 0, 0, 255, 0, 255, 0, 255]);
    assert.equal(compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, 'red', 1, 'blue']}})!.steps, undefined);
});

test('line-gradient step: a vertex carries its place along the line in 24 bits', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString',
        coordinates: [[lng - 0.05, lat], [lng + 0.05, lat]]}} as any), z, tx, ty);
    // The piece in this tile is the part from 0.000001 to 0.000004 of a much longer line.
    const f = Object.values(data)[0].features[0];
    f.properties = {...f.properties, mapbox_clip_start: 0.000001, mapbox_clip_end: 0.000004};
    const out = tessellate(buildTile(data, z, [compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-gradient': gradient}})!], false).layers.l)!;
    const places = new Set<number>();
    for (let i = 0; i < out.color!.length; i += 4) places.add((out.color![i] * 65536 + out.color![i + 1] * 256 + out.color![i + 2]) / 16777215);
    const sorted = [...places].sort((a, b) => a - b);
    assert.ok(Math.abs(sorted[0] - 0.000001) < 1e-7 && Math.abs(sorted[sorted.length - 1] - 0.000004) < 1e-7, `the places ${sorted}`);
});

test('line-gradient with dashes: the distance along the line goes on from tile to tile, at the size of the zoom (#5616)', () => {
    const L = compileLayer({id: 'l', type: 'line', source: 'g', paint: {'line-dasharray': [3, 2], 'line-gradient': gradient}})!;
    const wave = (from: number, to: number, lat: number) => Array.from({length: 2001}, (_, i) => { const lng = from + (to - from) * i / 2000; return [lng, lat + Math.sin(lng * 40) * 0.01 + Math.sin(lng * 900) * 0.0003]; });
    // (A line that comes back through the same tiles, and two lines of a MultiLineString, each of which starts at 0.)
    const there = wave(0.01, 3, 0.05), back = wave(3, 0.01, 0.03);
    const data = [{type: 'LineString', coordinates: [...there, ...back]}, {type: 'MultiLineString', coordinates: [there, wave(3, 0.01, 0.03)]}];
    for (const geometry of data) for (const [z, maxzoom] of [[7, 18], [9, 18], [12, 18], [12, 12], [16, 18]]) {
        const source = prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), n = 2 ** z, top = Math.floor((0.5 - 0.065 / 360) * n), bottom = Math.floor((0.5 - 0.015 / 360) * n);
        const sliced = {features: source as any, tolerance: 0.375, maxzoom};
        /** The distances where the lines cross the `x` of the tile, in the order of the features. */
        const at = (tx: number, x: number) => {
            const out: number[] = [];
            for (let ty = top; ty <= bottom; ty++) {
                const layers = sliceGeoJSON(sliced as any, z, tx, ty, true);
                if (!Object.keys(layers).length) continue;
                const v = tessellate(buildTile(layers, z, [L], false).layers.l)!.v, view = new DataView(v.buffer, v.byteOffset, v.byteLength);
                const pts = Array.from({length: v.length / LINE_VERTEX}, (_, i) => [view.getInt16(i * LINE_VERTEX, true) / 2, view.getInt16(i * LINE_VERTEX + 2, true) / 2, view.getFloat32(i * LINE_VERTEX + 12, true)]);
                for (let i = 1; i < pts.length; i++) {
                    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = (x - a[0]) / (b[0] - a[0]);
                    // (Two vertices of one line: their distances are as far apart as their points.)
                    if (l && Math.abs(Math.abs(b[2] - a[2]) - l) < 1 && t >= 0 && t < 1 && a[1] + (b[1] - a[1]) * t >= 0 && a[1] + (b[1] - a[1]) * t < 4096) out.push(a[2] + (b[2] - a[2]) * t);
                }
            }
            return out.sort((a, b) => a - b);
        };
        for (const lng of [0.7, 1.5, 2.9]) {
            const tx = Math.floor((0.5 + lng / 360) * n);
            if (tx === Math.floor((0.5 + 0.01 / 360) * n)) continue;
            const left = at(tx - 1, 4096), right = at(tx, 0);
            assert.ok(left.length >= 2 && left.length === right.length, `z${z}: ${left.length} and ${right.length} crossings`);
            left.forEach((d, i) => assert.ok(Math.abs(d - right[i]) < 2, `z${z}, maxzoom ${maxzoom}, ${geometry.type}: ${d} and ${right[i]}`));
        }
    }
});
