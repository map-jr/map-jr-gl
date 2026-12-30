// Between two placements, a text and an icon that turn with the map and face the screen each have the angle of the map at their own
// translated anchor, as at their next placement. They had the change of the angle at the anchor without the translate (#5902).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems, type Placed} from '../../src/labels/placement.ts';
import {EM, EstimateShaper} from '../../src/labels/text.ts';

const z = 3, x = 4, y = 2, id = {z, x, y, w: 0, key: '3/4/2'};
const at = (u: number, v: number) => [(x + u) / 8 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / 8))) * 180 / Math.PI] as [number, number];
const kinds: Record<string, {layout?: Record<string, unknown>; paint: Record<string, unknown>}> = {
    'text with a translate and no icon': {layout: {'icon-image': ''}, paint: {'text-translate': [60, 30]}},
    'text with a translate and an icon without one': {paint: {'text-translate': [60, 30]}},
    'an icon with a translate and text without one': {paint: {'icon-translate': [-40, 50]}},
    'an icon with a translate and no text': {layout: {'text-field': ''}, paint: {'icon-translate': [-40, 50]}},
    'two translates': {paint: {'text-translate': [60, 30], 'icon-translate': [-40, 50]}},
    'two translates that turn with the screen': {paint: {'text-translate': [60, 30], 'text-translate-anchor': 'viewport', 'icon-translate': [-40, 50], 'icon-translate-anchor': 'viewport'}},
    'a fitted icon at an anchor of a list': {layout: {'text-variable-anchor': ['bottom-right'], 'text-radial-offset': 1, 'icon-text-fit': 'both'}, paint: {'text-translate': [60, 30], 'icon-translate': [-40, 50]}},
};
const corners = (cx: number, cy: number, w: number, h: number, angle: number) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (i * w * Math.cos(angle) - j * h * Math.sin(angle)) / 2, cy + (i * w * Math.sin(angle) + j * h * Math.cos(angle)) / 2]);
const parts = (p: Placed) => ({
    text: p.shaped ? corners(p.x, p.y, p.shaped.width * p.size / EM, p.size, p.angle) : undefined,
    icon: p.icon ? corners(p.icon.x, p.icon.y, p.icon.w, p.icon.h, p.icon.angle) : undefined,
});

for (const projection of ['mercator', 'globe', 'equal-earth']) for (const [kind, {layout, paint}] of Object.entries(kinds)) test(`moveLabel: ${kind}: each has the angle of its next placement (${projection})`, () => {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', paint, layout: {
        'text-field': 'A long street name', 'icon-image': 'a', 'icon-size': 3, 'text-allow-overlap': true, 'icon-allow-overlap': true,
        'text-rotation-alignment': 'map', 'icon-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', ...layout,
    }} as any)!;
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: at(0.5, 0.5)}} as any), z, x, y), z, [layer], false);
    const run = ([bearing, pitch]: number[]) => {
        const tr = new Transform();
        tr.width = 800; tr.height = 600;
        if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
        tr.set(at(0.55, 0.6), 3.2, bearing, pitch);
        const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels, z})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 40, height: 20, pixelRatio: 1}) as any);
        return {tr, p};
    };
    // (Bearing and pitch: a turn, a tilt, and the way back to a flat map.)
    for (const [from, to] of [[[0, 60], [50, 60]], [[10, 0], [40, 60]], [[10, 60], [10, 0]]]) {
        const {tr: t0, p} = run(from), {tr, p: next} = run(to), q = tr.projectTile(id, p.src.x, p.src.y), d: Placed = {...p, icon: p.icon && {...p.icon}};
        const L = layer.p, now = [[L.translate.eval(tr.zoom), L.translateAnchor.eval(tr.zoom)], [L.iconTranslate.eval(tr.zoom), L.iconTranslateAnchor.eval(tr.zoom)]];
        moveLabel(tr, p, d, q[0], q[1], q[2], (t0.turn - tr.turn) * Math.PI / 180, false, now, new LineLists());
        const a = parts(d), b = parts(next);
        assert.ok(a.text || a.icon, 'the symbol is placed');
        for (const part of ['text', 'icon'] as const) {
            assert.equal(!!a[part], !!b[part], `the ${part} is in both`);
            a[part]?.forEach((c, i) => { const off = Math.hypot(c[0] - b[part]![i][0], c[1] - b[part]![i][1]); assert.ok(off < 0.1, `bearing and pitch ${from} to ${to}: a corner of the ${part} is ${off.toFixed(2)} px from its next placement`); });
        }
    }
});
