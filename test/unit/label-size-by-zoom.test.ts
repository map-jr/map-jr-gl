// During a zoom, a text and an icon whose size depends on the zoom have the size of the zoom of each frame, as in MapLibre GL JS
// (`evaluateSizeForZoom`). They kept the size of their last placement until the next one (#5857).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, GROUND, LineLists, moveLabel, placeLabels, renderItems, type Placed} from '../../src/labels/placement.ts';
import {EM, EstimateShaper} from '../../src/labels/text.ts';

const z = 3, x = 4, y = 2, id = {z, x, y, w: 0, key: '3/4/2'};
const at = (u: number, v: number) => [(x + u) / 8 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / 8))) * 180 / Math.PI] as [number, number];
const zoomed = (a: unknown, b: unknown) => ['interpolate', ['linear'], ['zoom'], 3, a, 4, b];
const image = {x: 0, y: 0, width: 20, height: 20, pixelRatio: 1, content: [4, 4, 16, 16], stretchX: [[8, 12]], stretchY: [[8, 12]]};

const sizes: Record<string, Record<string, unknown>> = {
    'sizes by zoom': {'text-size': zoomed(14, 28), 'icon-size': zoomed(1, 2)},
    'sizes by zoom and feature': {'text-size': zoomed(['get', 's'], 30), 'icon-size': zoomed(['get', 'i'], 0.5)},
    'a text-size by zoom': {'text-size': zoomed(28, 14)},
    'an icon-size by zoom': {'icon-size': zoomed(2, 0.5)},
    'sizes from 0': {'text-size': zoomed(0, 28), 'icon-size': zoomed(0, 2)},
};
const kinds: Record<string, Record<string, unknown>> = {
    'text and an icon': {'text-offset': [1, 2], 'icon-anchor': 'left'},
    'an icon with icon-offset': {'text-field': '', 'icon-offset': [10, 5]},
    'an icon fitted to its text': {'text-anchor': 'top-left', 'icon-text-fit': 'both', 'icon-text-fit-padding': [2, 6, 3, 4]},
    'a list of anchors': {'text-variable-anchor': ['bottom-right'], 'text-radial-offset': 1, 'text-padding': 6, 'text-rotate': 30, 'icon-text-fit': 'width'},
    'symbols on the ground': {'text-variable-anchor': ['left'], 'text-padding': 6, 'icon-text-fit': 'both', 'text-pitch-alignment': 'map', 'icon-pitch-alignment': 'map'},
    'text along a line': {'symbol-placement': 'line-center'},
    'text that faces the screen along a line': {'symbol-placement': 'line-center', 'text-pitch-alignment': 'viewport', 'icon-text-fit': 'both'},
};
/** The corners of a box from its center, its size and its angle, or its frame on the ground. */
const corners = (cx: number, cy: number, w: number, h: number, angle: number, frame?: number[]) => {
    const [a, b, c, d] = frame ?? [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [cx + (i * w * a + j * h * c) / 2, cy + (i * w * b + j * h * d) / 2]);
};
const textOf = (p: Placed) => !p.shaped ? [] : p.curve ? Array.from({length: p.curve.length / 3}, (_, i) => corners(p.x + p.curve![i * 3], p.y + p.curve![i * 3 + 1], p.size, p.size, p.curve![i * 3 + 2])).flat()
    : corners(p.x, p.y, p.shaped.width * p.size / EM, p.size, p.angle, p.frame);
const iconOf = (tr: Transform, p: Placed, depth: number) => {
    const i = p.icon!, stretched = [i.w, i.h, ...i.gx ?? [], ...i.gy ?? [], i.k * 20];
    if (!i.merc || !tr.globeness) return [...corners(i.x, i.y, i.w, i.h, i.angle, i.frame), ...stretched];
    const c = globe.groundCorners(tr, p, depth, [[0, 0], 'map'], GROUND)!;
    return [...[0, 1, 4, 5, 8, 9, 12, 13].map(j => c[j]), ...stretched];
};

for (const projection of ['mercator', 'globe', 'equal-earth']) for (const [size, layout] of Object.entries(sizes)) test(`moveLabel: symbols with ${size} have the size of their next placement during a zoom (${projection})`, () => {
    for (const [kind, more] of Object.entries(kinds)) {
        const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main', 'icon-image': 'a', 'text-allow-overlap': true, 'icon-allow-overlap': true, ...layout, ...more}} as any)!;
        const geometry = 'symbol-placement' in more ? {type: 'LineString', coordinates: [at(0.02, 0.4), at(0.5, 0.5), at(0.98, 0.52)]} : {type: 'Point', coordinates: at(0.5, 0.5)};
        const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {s: 18, i: 1.5}, geometry} as any), z, x, y), z, [layer], false);
        const run = (zoom: number, pitch: number) => {
            const tr = new Transform();
            tr.width = 800; tr.height = 600;
            if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
            tr.set(at(0.55, 0.6), zoom, 0, pitch);
            const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), new CollisionGrid(), () => image as any);
            return {tr, p};
        };
        // (Also past a whole level, where the tile of the placement is still shown.)
        for (const pitch of [0, 60]) for (const [from, to] of [[3, 3.4], [3.9, 3.2], [3.8, 4.2]]) {
            const what = `${kind}, zoom ${from} to ${to}, pitch ${pitch}`, {p} = run(from, pitch), {tr, p: next} = run(to, pitch);
            assert.ok(p?.icon && next?.icon, `${what}: the symbol is placed`);
            const d: Placed = {...p, icon: {...p.icon, gx: p.icon.gx?.slice(), gy: p.icon.gy?.slice()}, curve: p.curve?.slice(), ground: p.ground?.slice(), second: p.second?.slice()}, q = tr.projectTile(id, p.src.x, p.src.y);
            moveLabel(tr, p, d, q[0], q[1], q[2], 0, false, [], new LineLists());
            d.depth = q[2]; // (as the engine sets it)
            const near = (a: number[], b: number[], part: string) => {
                assert.equal(a.length, b.length, `${what}: ${part} has the same parts`);
                a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.1, `${what}: ${part} is at ${a.map(v => v.toFixed(1))}, and its next placement at ${b.map(v => v.toFixed(1))}`));
            };
            near(textOf(d), textOf(next), 'the text');
            near(iconOf(tr, d, q[2]), iconOf(tr, next, q[2]), 'the icon');
        }
    }
});

test('moveLabel: a stretched icon keeps its cuts after a frame in which its icon-size is 0', () => {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main', 'icon-image': 'a', 'icon-text-fit': 'both', 'text-size': 16, 'icon-size': ['step', ['zoom'], 0, 3.3, 1]}} as any)!;
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at(0.5, 0.5)}} as any), z, x, y), z, [layer], false);
    const camera = (zoom: number) => { const tr = new Transform(); tr.width = 800; tr.height = 600; tr.set(at(0.55, 0.6), zoom, 0, 0); return tr; };
    const run = (zoom: number) => { const tr = camera(zoom); return placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), new CollisionGrid(), () => image as any)[0]; };
    // (From a placement with the icon and from one without it. The copy is the same in all frames, as in the engine.)
    for (const from of [3.35, 3.28]) {
        const p = run(from), d: Placed = {...p, icon: {...p.icon!, gx: p.icon!.gx?.slice(), gy: p.icon!.gy?.slice()}}, placed = JSON.stringify([p.icon!.gx, p.icon!.gy]);
        for (const zoom of [3.34, 3.28, 3.34, 3.36, 3.27, 3.36]) {
            const tr = camera(zoom), q = tr.projectTile(id, p.src.x, p.src.y), next = run(zoom).icon!;
            moveLabel(tr, p, d, q[0], q[1], q[2], 0, false, [], new LineLists());
            assert.equal(!!next.gx, zoom > 3.3);
            for (const g of ['gx', 'gy'] as const) assert.deepEqual(d.icon![g]?.map(v => +v.toFixed(6)), next[g]?.map(v => +v.toFixed(6)), `${g} at zoom ${zoom}, placed at ${from}`);
            assert.equal(JSON.stringify([p.icon!.gx, p.icon!.gy]), placed, 'the placement keeps its own cuts');
        }
    }
});

test('moveLabel: a fitted icon with icon-offset stays at its offset when its text-size goes to 0 and comes back (#5910)', () => {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': 'Main', 'icon-image': 'a', 'icon-text-fit': 'both', 'icon-offset': [10, 5], 'text-size': ['step', ['zoom'], 0, 3.3, 16]}} as any)!;
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at(0.5, 0.5)}} as any), z, x, y), z, [layer], false);
    const camera = (zoom: number) => { const tr = new Transform(); tr.width = 800; tr.height = 600; tr.set(at(0.55, 0.6), zoom, 0, 0); return tr; };
    const [from0, from16] = [3.28, 3.35].map(zoom => { const tr = camera(zoom); return placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), new CollisionGrid(), () => image as any)[0]; });
    for (const p of [from0, from16]) {
        const d: Placed = {...p, icon: {...p.icon!, gx: p.icon!.gx?.slice(), gy: p.icon!.gy?.slice()}};
        for (const zoom of [3.35, 3.28, 3.35, 3.28]) {
            const tr = camera(zoom), q = tr.projectTile(id, p.src.x, p.src.y);
            moveLabel(tr, p, d, q[0], q[1], q[2], 0, false, [], new LineLists());
            const i = d.icon!, w = zoom > 3.3 ? from16.icon!.w : 16;
            assert.ok(Math.abs(i.x - q[0] - 10) < 0.01 && Math.abs(i.y - q[1] - 5) < 0.01 && Math.abs(i.w - w) < 0.01, `zoom ${zoom}: the icon is at ${i.x - q[0]}, ${i.y - q[1]} from the anchor and ${i.w} wide`);
        }
    }
});
