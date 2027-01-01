// A query finds an icon that is fitted to text with another rotation or pitch alignment where it is drawn (#5807). Its collision box
// turns and lies on the ground as the text does, and missed a part of the icon.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, GROUND, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {labelBoxes} from '../../src/engine/engine-query.ts';

const z = 3, x = 4, y = 2, n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`};
const at = (u: number, v: number): [number, number] => [(x + u) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI];
const icon = (() => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1})) as any;

/** The label placed with the camera at `[pitch, bearing]`, with `taken` a grid that has no room for its text. */
function place(layout: any, projection: string, [pitch, bearing]: number[], taken = false) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'text-size': 16, 'icon-image': 'a', 'icon-text-fit': 'both', ...layout}} as any)!;
    const geometry = layout['symbol-placement'] ? {type: 'LineString', coordinates: [at(0.2, 0.5), at(0.5, 0.45), at(0.8, 0.5)]} : {type: 'Point', coordinates: at(0.5, 0.5)};
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, x, y), z, [layer], false);
    const tr = new Transform(), grid = new CollisionGrid();
    tr.width = 800; tr.height = 600;
    if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
    tr.set(at(0.6, 0.7), z, bearing, pitch);
    if (taken) grid.insertBox([-1e3, -1e3, 2e3, 2e3], false);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), grid, icon);
    return {tr, p, layer};
}
/** The corners of the icon that a question at the camera `tr` tests for the label of `a`. */
const asked = (a: ReturnType<typeof place>, tr: Transform, q = [0, 0, 800, 600]) =>
    labelBoxes.call({tr, labels: new Map([[a.p.key, {placed: a.p, target: 1}]]), layers: [a.layer], tiles: new Map(), icon, placeDirty: true, placeAngle: -a.tr.turn * Math.PI / 180}, a.layer, q).find(t => t.icon)!.quad;
/** The corners of the icon of a label as the engine draws it at the camera of its placement. */
function drawn({tr, p}: ReturnType<typeof place>) {
    const i = p.icon!, f = i.frame ?? [Math.cos(i.angle), Math.sin(i.angle), -Math.sin(i.angle), Math.cos(i.angle)], g = i.merc && tr.globe!.groundCorners(tr, p, p.depth, undefined, GROUND);
    return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => {
        if (g) return [g[k * 4], g[k * 4 + 1]];
        const u = a * i.w / 2, v = b * i.h / 2;
        return [0, 1].map(c => (c ? i.y : i.x) + u * f[c] + v * f[2 + c] + (f.length > 4 ? f[4 + c] * u * u + f[6 + c] * u * v + f[8 + c] * v * v : 0));
    });
}

const alignments: [string, any][] = (['map', 'viewport'] as const).flatMap(a => (['map', 'viewport'] as const).flatMap(b => {
    const text = a, other = a === 'map' ? 'viewport' : 'map';
    return [[`text ${a}/${b}, icon ${other}/${b}`, {'text-rotation-alignment': text, 'text-pitch-alignment': b, 'icon-rotation-alignment': other, 'icon-pitch-alignment': b}],
        [`text ${b}/${a}, icon ${b}/${other}`, {'text-rotation-alignment': b, 'text-pitch-alignment': text, 'icon-rotation-alignment': b, 'icon-pitch-alignment': other}]] as [string, any][];
}));
const layouts: [string, any][] = [['at a point', {'text-offset': [2, 3]}], ['icon-rotate and text-rotate', {'text-offset': [0, 3], 'icon-rotate': 30, 'text-rotate': 20}], ['one-sided padding', {'icon-text-fit-padding': [0, 60, 0, 0]}],
    ['a list of anchors', {'text-variable-anchor': ['left'], 'text-radial-offset': 2}], ['on a line', {'symbol-placement': 'line-center'}]];
for (const [name, layout] of layouts) test(`a query tests the drawn shape of a fitted icon with another alignment than its text: ${name} (#5807)`, () => {
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const [what, alignment] of alignments) for (const [from, to] of [[[0, 40], [0, 40]], [[60, 40], [60, 40]], [[50, 0], [50, 40]], [[30, 20], [60, 20]]]) {
        const old = place({...layout, ...alignment}, projection, from), next = place({...layout, ...alignment}, projection, to), before = structuredClone(old.p.icon), want = drawn(next), quad = asked(old, next.tr)!;
        const off = Math.max(...want.map(([a, b], k) => Math.hypot(a - quad[k][0], b - quad[k][1])));
        assert.ok(off < 0.5, `${projection}, ${what}, from ${from} to ${to}: a corner is ${off} px off`);
        const [cx, cy] = [0, 1].map(c => quad.reduce((n, p) => n + p[c] / 4, 0));
        assert.deepEqual(asked(old, next.tr, [cx, cy, cx, cy]), quad, 'a question about the middle of the icon tests its shape');
        assert.deepEqual(old.p.icon, before, 'the label of the placement stays as it was');
    }
});

test('a query tests the drawn shape of a fitted icon whose optional text is hidden (#5807)', () => {
    const a = place({'text-optional': true, 'icon-allow-overlap': true, 'icon-rotation-alignment': 'map'}, 'mercator', [0, 40], true);
    assert.equal(a.p.shaped, null);
    const quad = asked(a, a.tr)!;
    drawn(a).forEach(([x, y], k) => assert.ok(Math.hypot(x - quad[k][0], y - quad[k][1]) < 0.01));
});

test('a query tests the drawn shape of a fitted icon that turns with its line, at rest and while the map turns (#6051)', () => {
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const pitch of [0, 60]) for (const extra of [{}, {'text-pitch-alignment': 'viewport'}, {'text-anchor': 'top', 'icon-text-fit-padding': [0, 30, 0, 0]}])
        for (const [from, to, upright] of [[0, 0, true], [50, 50, true], [110, 110, true], [180, 180, true], [20, 60, true], [180, 180, false], [70, 130, false], [250, 200, false]] as const) {
            const layout = {'symbol-placement': 'line-center', 'text-keep-upright': upright, ...extra}, old = place(layout, projection, [pitch, from]), next = place(layout, projection, [pitch, to]), want = drawn(next), quad = asked(old, next.tr);
            const off = quad ? Math.max(...want.map(([a, b], k) => Math.hypot(a - quad[k][0], b - quad[k][1]))) : Infinity;
            assert.ok(off < 0.5, `${projection}, pitch ${pitch}, ${JSON.stringify(layout)}, from ${from} to ${to}: a corner is ${off} px off`);
        }
});

test('a query keeps the collision box of an icon with the alignments of its text, and of an icon that is not fitted (#5807)', () => {
    for (const layout of [{}, {'icon-rotation-alignment': 'map', 'text-rotation-alignment': 'map'}, {'icon-rotation-alignment': 'map', 'icon-text-fit': 'none'}, {'icon-rotation-alignment': 'map', 'text-field': ''}, {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'icon-rotation-alignment': 'viewport'}]) {
        const a = place(layout, 'mercator', [50, 40]);
        assert.equal(asked(a, a.tr), undefined, JSON.stringify(layout));
    }
});
