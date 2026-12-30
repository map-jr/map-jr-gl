// Between placements, text and an icon that lie on the ground take their offset through the ground of each frame, as at a placement.
// The offset was turned and scaled on the screen: text was up to 23 px off its place while the pitch changed (#5680), and an icon
// that `icon-text-fit` fits to upright text on a line went to its place in steps while a tilted map turned (#5809).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, GROUND, moveLabel, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 3, x = 4, y = 2, n = 2 ** z, id = {z, x, y, w: 0, key: `${z}/${x}/${y}`};
const at = (u: number, v: number): [number, number] => [(x + u) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + v) / n))) * 180 / Math.PI];

/** The label placed with the camera at `[pitch, bearing]`. */
function place(layout: Record<string, unknown>, projection: string, [pitch, bearing]: number[]) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': 'Main', 'text-size': 16, ...layout}} as any)!;
    const geometry = layout['symbol-placement'] ? {type: 'LineString', coordinates: [at(0.2, 0.5), at(0.8, 0.5)]} : {type: 'Point', coordinates: at(0.5, 0.5)};
    const {labels} = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, x, y), z, [layer], false);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    if (projection !== 'mercator') { tr.globe = (projection === 'globe' ? globe : {...globe, ...of(projection)}) as unknown as Transform['globe']; tr.globeStops = [0, 1]; }
    tr.set(at(0.6, 0.7), z, bearing, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    assert.ok(p, 'the label is placed');
    return {tr, p};
}
const ground = {'text-pitch-alignment': 'map', 'icon-pitch-alignment': 'map'}, list = {'text-variable-anchor': ['left'], 'text-radial-offset': 2};
const fit = {'icon-image': 'a', 'icon-text-fit': 'both'}, upright = {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-offset': [4, 0]};
const text: [string, Record<string, unknown>][] = [
    ['text with a vertical offset (#5680)', {...ground, 'text-offset': [0, 3]}], ['text with a list of anchors (#5680)', {...ground, ...list}],
    ['text with a list of anchors in a layer with icon-offset (#5680)', {...ground, ...list, 'icon-image': 'a', 'icon-offset': [0, 30]}],
    ['an icon fitted to upright text on a line (#5809)', {...upright, ...fit}], ['the same with a list of anchors (#5809)', {...upright, ...fit, ...list, 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'map'}],
    ['upright text on the ground with a turned icon', {...ground, ...list, ...fit, 'text-rotation-alignment': 'viewport', 'icon-rotation-alignment': 'map'}],
    ['an icon with an offset', {...ground, 'icon-image': 'a', 'icon-offset': [20, -30], 'icon-rotate': 30}],
];
for (const [name, layout] of text) test(`moveLabel: ${name} is where its next placement puts it`, () => {
    let far = 0;
    for (const projection of ['mercator', 'globe', 'equal-earth']) for (const [from, to] of [[[30, 0], [60, 0]], [[50, 0], [50, 15]], [[50, 80], [55, 95]], [[0, 0], [20, 10]], [[20, 0], [0, 10]], [[0, 0], [0, 10]]]) {
        const {tr: old, p} = place(layout, projection, from), {tr, p: next} = place(layout, projection, to), d = {...p, icon: p.icon && {...p.icon}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        moveLabel(tr, p, d, ax, ay, depth, (old.turn - tr.turn) * Math.PI / 180, false);
        d.depth = depth;
        const what = `${projection}, from ${from} to ${to}`, near = (a: number[], b: number[], part: string) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5, `${what}: ${part} is at ${a}, and the new placement at ${b}`);
        if (layout['text-pitch-alignment']) near([d.x, d.y], [next.x, next.y], 'the text');
        if (next.icon?.merc) { const [a, b] = [d, next].map(l => globe.groundCorners(tr, l, depth, undefined, GROUND)); for (let i = 0; i < 16; i += 4) near([a[i], a[i + 1]], [b[i], b[i + 1]], `the corner ${i / 4} of the icon`); }
        else if (next.icon) near([d.icon!.x, d.icon!.y], [next.icon.x, next.icon.y], 'the icon');
        const {x, y} = next.icon ?? next; far = Math.max(far, Math.hypot(x - ax, y - ay));
    }
    assert.ok(far > 15, `the symbol is off its anchor: ${far}`);
});
