// An icon that `icon-text-fit` fits to text at an anchor of `text-variable-anchor` stays around its text: as in MapLibre
// GL JS (`updateVariableAnchorsForBucket`), `text-translate` moves the drawn icon with the text, and `icon-translate`
// moves only its collision box (#5547). With `text-anchor`, `icon-translate` moves the drawn icon, and `text-translate` does not (#5585).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, GROUND, moveLabel, perspective, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const center: [number, number] = [(tx + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI];
const list = {'text-variable-anchor': ['left'], 'text-radial-offset': 1};

/** The label with a fitted icon at the center of the map, and the center of its icon and of the box of the icon from the center of its text. */
function place(layout: Record<string, unknown>, paint: Record<string, unknown> = {}, pitch = 0, bearing = 0, look = center, sphere = false) {
    const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', 'icon-image': 'a', 'icon-text-fit': 'both', ...layout}, paint} as any)!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: 'symbol-placement' in layout ? {type: 'LineString', coordinates: [-0.008, 0.008].map(d => [center[0] + d, center[1]])} : {type: 'Point', coordinates: center}} as any), z, tx, ty);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    if (sphere) { tr.globe = globe; tr.globeStops = [0, 1]; }
    tr.set(look, z, bearing, pitch);
    const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(),
        () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
    assert.ok(p?.icon && p.iconBox, 'the label is placed with its icon');
    const b = p.iconBox;
    return {tr, p, x: p.icon.x - p.x, y: p.icon.y - p.y, bx: (b[0] + b[2]) / 2 - p.x, by: (b[1] + b[3]) / 2 - p.y};
}
/** The width of an icon on the screen: that of an icon on the ground goes through its frame. */
const wide = (i: any) => i.w * (i.frame ? Math.hypot(i.frame[0], i.frame[1]) : 1);
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 0.6, `${what}: ${a}, expected ${b}`);

for (const pitch of [0, 60]) test(`at pitch ${pitch}, icon-translate moves the box of a fitted icon and not the icon with a variable anchor (#5547)`, () => {
    const paint = {'icon-translate': [30, 40]}, still = place(list, {}, pitch);
    for (const layout of [list, {'text-variable-anchor-offset': ['left', [1, 0]]}]) {
        const l = place(layout, paint, pitch);
        near(l.x, 0, 'the icon from the text, x'); near(l.y, 0, 'the icon from the text, y');
        assert.ok(l.bx > still.bx + 20 && l.by > still.by + 10, `the box moves: ${l.bx}, ${l.by}`);
    }
    const fixed = place({'text-anchor': 'left'}, paint, pitch);
    assert.ok(fixed.x > 20 && fixed.y > 10, `with text-anchor the icon moves: ${fixed.x}, ${fixed.y}`);
});

test('a fitted icon with a variable anchor moves with a transition of text-translate and not of icon-translate (#5547)', () => {
    const {tr, p} = place(list, {'text-translate': [5, 0], 'icon-translate': [0, 7]}), d = {...p, icon: {...p.icon!}};
    moveLabel(tr, p, d, p.ax, p.ay, p.depth, 0, false, [[[25, 10], 'map'], [[-50, -60], 'map']]);
    near(d.x - p.x, 20, 'the text, x'); near(d.y - p.y, 10, 'the text, y');
    near(d.icon.x - p.icon!.x, 20, 'the icon, x'); near(d.icon.y - p.icon!.y, 10, 'the icon, y');
});

test('text-translate does not move a fitted icon whose text has a fixed anchor, nor the box of any fitted icon (#5585)', () => {
    const paint = {'text-translate': [30, 60]}, fixed = {'text-anchor': 'left'}, plain = place(fixed), moved = place(fixed, paint), {p} = moved;
    near(p.x - plain.p.x, 30, 'the text, x'); near(p.y - plain.p.y, 60, 'the text, y');
    near(p.icon!.x, plain.p.icon!.x, 'the icon, x'); near(p.icon!.y, plain.p.icon!.y, 'the icon, y');
    assert.deepEqual(p.iconBox, plain.p.iconBox, 'the box of the icon');
    // (At an anchor of a list the drawn icon stays around its text, and its box does not.)
    const l = place(list, paint);
    near(l.x, 0, 'the icon from the text, x'); near(l.y, 0, 'the icon from the text, y');
    near(l.bx, -30, 'the box from the text, x'); near(l.by, -60, 'the box from the text, y');
});

test('on a tilted map, a fitted icon that icon-translate moves and its box have the size of the translated anchor (#5586)', () => {
    const paint = {'icon-translate': [20, -200]}, line = {'symbol-placement': 'line-center'}, upright = {...line, 'text-rotation-alignment': 'viewport'};
    for (const layout of [{'text-anchor': 'left'}, list, {'text-anchor': 'left', 'icon-text-fit-padding': [4, 8, 4, 8]}, line, {...upright, 'text-anchor': 'left'}, {...upright, ...list}]) {
        const what = JSON.stringify(layout), still = place(layout, {}, 60), {tr, p, ...l} = place(layout, paint, 60), icon = p.icon!;
        const k = perspective(tr, icon.depth!) / perspective(tr, p.depth), size = (b: any) => [b[2] - b[0], b[3] - b[1]];
        assert.ok(icon.depth! > p.depth * 1.1 && k < 0.97, `${what}: the translated anchor is farther away: ${k}`);
        near(wide(icon), wide(still.p.icon) * k, `${what}: the width`); if (!icon.frame) near(icon.h, still.p.icon!.h * k, `${what}: the height`);
        // (The sides of a box are cut to whole tile units, 1/16 pixel here.)
        const [w, h] = size(p.iconBox), [w0, h0] = size(still.p.iconBox);
        near(w, w0 * k, `${what}: the width of the box`);
        // (The box around text that follows its line lies on the ground, where a far box is lower.)
        if (layout === line) assert.ok(h < h0 * k, `${what}: the height of the box: ${h}`); else near(h, h0 * k, `${what}: the height of the box`);
        assert.equal(p.size, still.p.size, `${what}: the size of the text`);
        if ('text-variable-anchor' in layout && !('symbol-placement' in layout)) { near(l.x, 0, 'the icon from the text, x'); near(l.y, 0, 'the icon from the text, y'); }
    }
});

test('a fitted icon that icon-translate moved has the size of its translated anchor when the map moves, and stays in its text with a list of anchors (#5586)', () => {
    const paint = {'icon-translate': [20, -200]};
    for (const layout of [{'text-anchor': 'left'}, list, {'text-anchor': 'left', 'icon-offset': [0, 10]}, {...list, 'icon-offset': [0, 10]}]) {
        const {tr, p} = place(layout, paint, 60), d = {...p, icon: {...p.icon!}};
        tr.set(center, z, 0, 50);
        const [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y), next = place(layout, paint, 50).p;
        moveLabel(tr, p, d, ax, ay, depth, 0, false, [[[0, 0], 'map'], [paint['icon-translate'], 'map']]);
        for (const k of ['w', 'h'] as const) near(d.icon[k], next.icon![k], `${JSON.stringify(layout)}: ${k}`);
        if ('text-variable-anchor' in layout) for (const k of ['x', 'y'] as const) near(d.icon[k] - d[k], next.icon![k] - next[k], `${JSON.stringify(layout)}: ${k} from the text`);
    }
});

test('on a tilted map, text-translate does not change the size of a fitted icon, nor of its box (#5660)', () => {
    const paint = {'text-translate': [20, -200]}, upright = {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport'};
    for (const layout of [{'text-anchor': 'left'}, list, {'text-anchor': 'left', 'icon-text-fit-padding': [4, 8, 4, 8]}, {'text-anchor': 'left', 'icon-offset': [0, 10]}, {...list, 'icon-offset': [0, 10]}, {...upright, 'text-anchor': 'left'}]) {
        const what = JSON.stringify(layout), {p: still} = place(layout, {}, 60), {p, x, y} = place(layout, paint, 60), size = (b: any) => [b[2] - b[0], b[3] - b[1]];
        near(p.icon!.w, still.icon!.w, `${what}: the width`); near(p.icon!.h, still.icon!.h, `${what}: the height`);
        size(p.iconBox).forEach((v, i) => near(v, size(still.iconBox)[i], `${what}: the box, ${'xy'[i]}`));
        if (!('text-variable-anchor' in layout)) { near(p.icon!.x, still.icon!.x, `${what}: the icon, x`); near(p.icon!.y, still.icon!.y, `${what}: the icon, y`); }
        else if (!('icon-offset' in layout)) { near(x, 0, 'the icon from the text, x'); near(y, 0, 'the icon from the text, y'); }
    }
});

test('on a tilted map, text-translate moves the text of a layer with icon-offset as in another layer (#5661)', () => {
    const paint = {'text-translate': [40, -200]};
    for (const layout of [{'text-anchor': 'center'}, {'text-anchor': 'center', 'text-pitch-alignment': 'map'}, list, {...list, 'text-pitch-alignment': 'map'}]) {
        const {p} = place({...layout, 'icon-offset': [0, 10]}, paint, 60), {p: plain} = place(layout, paint, 60);
        assert.ok(p.ay - plain.y > 50, `the text moves up: ${p.ay - plain.y}`);
        near(p.x, plain.x, `${JSON.stringify(layout)}: the text, x`); near(p.y, plain.y, `${JSON.stringify(layout)}: the text, y`);
    }
});

test('on a tilted map, an icon on a line that icon-translate moves has the size of its translated anchor (#5664)', () => {
    const paint = {'icon-translate': [40, -200]}, line = {'symbol-placement': 'line-center', 'icon-text-fit': 'none'};
    for (const layout of [line, {...line, 'text-field': ''}, {...line, 'icon-rotation-alignment': 'viewport'}]) {
        const what = JSON.stringify(layout), {p: still} = place({...layout, 'icon-pitch-alignment': 'viewport'}, {}, 60), {tr, p} = place({...layout, 'icon-pitch-alignment': 'viewport'}, paint, 60), icon = p.icon!;
        const k = perspective(tr, icon.depth!) / perspective(tr, p.depth), size = (b: any) => b[2] - b[0];
        assert.ok(k < 0.97, `${what}: the translated anchor is farther away: ${k}`);
        assert.ok(Math.abs(icon.w / still.icon!.w - k) < 1e-6 && Math.abs(icon.h / still.icon!.h - k) < 1e-6, `${what}: the size: ${icon.w}, expected ${still.icon!.w * k}`);
        near(size(p.iconBox), size(still.iconBox) * k, `${what}: the width of the box`);
    }
});

test('on a tilted map, upright text on a line that text-translate moves has the size of its translated anchor (#5664)', () => {
    for (const layout of [{'text-anchor': 'left'}, list]) {
        const upright = {...layout, 'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport'}, paint = {'text-translate': [40, -200]}, {p} = place(upright, paint, 60), {p: point} = place(layout, paint, 60);
        assert.ok(p.size < place(upright, {}, 60).p.size * 0.97, `the text is smaller: ${p.size}`);
        near(p.size, point.size, 'the size, as at a point'); near(p.x, point.x, 'the text, x'); near(p.y, point.y, 'the text, y');
    }
});

test('a label that a translate moves stays at its place while the camera moves (#5662)', () => {
    const paint = {'text-translate': [40, 60], 'icon-translate': [20, -200]}, line = {'symbol-placement': 'line-center'}, now = (anchor: string) => [[paint['text-translate'], anchor], [paint['icon-translate'], anchor]];
    for (const anchor of ['map', 'viewport']) for (const layout of [{'text-anchor': 'left'}, list, {'text-anchor': 'left', 'icon-text-fit': 'none'}, line, {...line, 'icon-text-fit': 'none'}]) for (const [bearing, pitch] of [[0, 50], [20, 60]]) {
        const what = `${anchor}, ${JSON.stringify(layout)}, bearing ${bearing}, pitch ${pitch}`, moving = {...paint, 'text-translate-anchor': anchor, 'icon-translate-anchor': anchor};
        const {p} = place(layout, moving, 60), {tr, p: next} = place(layout, moving, pitch, bearing), d = {...p, icon: {...p.icon!}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        moveLabel(tr, p, d, ax, ay, depth, -bearing * Math.PI / 180, false, now(anchor));
        for (const k of ['x', 'y'] as const) { near(d[k], next[k], `${what}: the text, ${k}`); near(d.icon[k], next.icon![k], `${what}: the icon, ${k}`); }
    }
});

test('a translate that is set on a tilted map gives the label the size of its translated anchor before the next placement (#5662)', () => {
    const paint = {'text-translate': [40, 60], 'icon-translate': [20, -200]}, ground = {...list, 'text-pitch-alignment': 'map'};
    for (const layout of [{'text-anchor': 'left'}, list, {'symbol-placement': 'line-center'}, {'text-anchor': 'left', 'icon-text-fit': 'none'}, ground]) {
        const what = JSON.stringify(layout), {p, tr} = place(layout, {}, 60), {p: next} = place(layout, paint, 60), d = {...p, icon: {...p.icon!}};
        moveLabel(tr, p, d, p.ax, p.ay, p.depth, 0, false, [[paint['text-translate'], 'map'], [paint['icon-translate'], 'map']]);
        near(wide(d.icon), wide(next.icon), `${what}: the width of the icon`);
        if (layout !== ground) { near(d.icon.x, next.icon!.x, `${what}: the icon, x`); near(d.icon.y, next.icon!.y, `${what}: the icon, y`); if (!next.icon!.frame) near(d.icon.h, next.icon!.h, `${what}: the height of the icon`); near(d.size, next.size, `${what}: the size of the text`); }
    }
});

for (const pitch of [0, 60]) test(`at pitch ${pitch}, the same label in two layers has the *-translate of each layer (#5585, #5638)`, () => {
    const fit = {'icon-image': 'a', 'icon-text-fit': 'both'}, line = {'symbol-placement': 'line-center'}, upright = {...line, 'text-rotation-alignment': 'viewport'};
    for (const layout of [{}, fit, {...fit, ...list}, line, {...line, ...fit}, {...upright, ...fit, ...list}, {'icon-image': 'a', 'icon-offset': [0, 20]}]) {
        const what = JSON.stringify(layout), layers = [{'text-translate': [40, 50], 'icon-translate': [7, 5]}, {}].map((paint, i) => compileLayer({id: 's' + i, type: 'symbol', source: 'g', layout: {'text-field': 'Main Street', ...layout}, paint} as any)!);
        const geometry = 'symbol-placement' in layout ? {type: 'LineString', coordinates: [-0.008, 0.008].map(d => [center[0] + d, center[1]])} : {type: 'Point', coordinates: center};
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry} as any), z, tx, ty), tr = new Transform();
        tr.width = 800; tr.height = 600;
        tr.set(center, z, 0, pitch);
        const shown = (layers: any[]) => placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), new CollisionGrid(),
            () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
        const placed = shown(layers);
        assert.equal(placed.length, 2, `${what}: both layers show the label`);
        // (Each layer draws the label as it does alone, and the second one takes no space of its own.)
        for (const L of layers) {
            const p = placed.find(p => p.layer === L.id)!, [alone] = shown([L]), at = (p: any) => [p.x, p.y, p.size, p.icon?.x, p.icon?.y, p.icon?.w, p.icon?.h, ...p.curve ?? []];
            assert.deepEqual(at(p), at(alone), `${what}: ${L.id}`);
        }
        assert.deepEqual(placed[0].boxes, placed[1].boxes, `${what}: the box of the text`); assert.deepEqual(placed[0].iconBox, placed[1].iconBox, `${what}: the box of the icon`);
    }
});

test('around upright text on a line, a fitted icon that turns with the line stays at the anchor, and its box goes with the text (#5584)', () => {
    const at = (layout: object, paint = {}, bearing = 0) => {
        const layer = compileLayer({id: 's', type: 'symbol', source: 'g', layout: {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-field': 'Main Street', 'icon-image': 'a', 'icon-text-fit': 'both', ...list, ...layout}, paint} as any)!;
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [-0.008, 0.008].map(d => [center[0] + d, center[1] + d / 2])}} as any), z, tx, ty), tr = new Transform();
        tr.width = 800; tr.height = 600;
        tr.set(center, z, bearing, 0);
        const [p] = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
        return {x: p.icon!.x - p.ax, y: p.icon!.y - p.ay, angle: p.icon!.angle, text: p.x - p.ax, box: (p.iconBox![0] + p.iconBox![2]) / 2 - p.ax};
    };
    const plain = at({}), moved = at({}, {'icon-translate': [-40, 30], 'text-translate': [5, 6]});
    near(plain.x, 0, 'the icon, x'); near(plain.y, 0, 'the icon, y'); assert.ok(plain.text > 20, `the text is at an anchor of the list: ${plain.text}`); near(plain.box, plain.text, 'the box, x');
    near(moved.x, -40, 'icon-translate, x'); near(moved.y, 30, 'icon-translate, y');
    // (The icon does not turn with the line around upright text. It turns with the map where `icon-pitch-alignment` is `map`.)
for (const [angle, expected] of [[plain.angle, 0], [at({}, {}, 30).angle, -Math.PI / 6], [at({'icon-pitch-alignment': 'viewport'}, {}, 30).angle, 0]]) assert.ok(Math.abs(angle - expected) < 1e-6, `the angle: ${angle}, expected ${expected}`);
    const up = at({'icon-rotation-alignment': 'viewport'});
    near(up.x, up.text, 'an upright icon is around its text');
});

test('in a layer with icon-offset, the shift to an anchor of a list has the perspective ratio while the camera moves', () => {
    // (The label is away from the center of the map, where the ratio of its anchor changes with the pitch.)
    const away: [number, number] = [center[0] - 0.008, center[1] - 0.008], layout = {'text-variable-anchor': ['left'], 'text-radial-offset': 8, 'icon-offset': [0, 10]};
    for (const extra of [{'icon-text-fit': 'none'}, {'icon-text-fit': 'both'}, {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'}]) {
        const what = JSON.stringify(extra), {tr, p} = place({...layout, ...extra}, {}, 30, 0, away), d = {...p, icon: {...p.icon!}};
        const {p: next} = place({...layout, ...extra}, {}, 60, 0, away);
        tr.set(away, z, 0, 60);
        const [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        assert.ok(Math.abs(next.x - next.ax - (p.x - p.ax)) > 3, `${what}: the shift changes with the pitch`);
        moveLabel(tr, p, d, ax, ay, depth, 0, false, []);
        near(d.x, next.x, `${what}: the text, x`); near(d.y, next.y, `${what}: the text, y`);
        near(d.icon.x, next.icon!.x, `${what}: the icon, x`); near(d.icon.y, next.icon!.y, `${what}: the icon, y`);
    }
});

test('a symbol whose translated anchor is behind the camera is not placed or drawn', () => {
    // (At pitch 70, an anchor north of the center moved 800 pixels toward the bottom of the map is behind the camera.)
    const look: [number, number] = [center[0], center[1] + 0.006], far = [0, 800], still = [0, 0];
    const line = {'symbol-placement': 'line-center', 'text-anchor': 'left', 'text-pitch-alignment': 'viewport', 'text-rotation-alignment': 'map'};
    for (const layout of [line, {...line, 'text-rotation-alignment': 'viewport'}, {'text-anchor': 'left'}]) {
        const what = JSON.stringify(layout), {p} = place(layout, {}, 70, 0, look);
        for (const paint of [{'text-translate': far}, {'icon-translate': far}, {'text-translate': far, 'icon-translate': far}]) assert.throws(() => place(layout, paint, 70, 0, look), /the label is placed/, `${what} ${Object.keys(paint)}`);
        const tr = new Transform();
        tr.width = 800; tr.height = 600;
        tr.set(look, z, 0, 70);
        const [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y), d = {...p, icon: {...p.icon!}};
        moveLabel(tr, p, d, ax, ay, depth, 0, false, [[far, 'map'], [still, 'map']]);
        assert.equal(d.size, 0, `${what}: the text`);
        moveLabel(tr, p, d, ax, ay, depth, 0, false, [[still, 'map'], [far, 'map']]);
        assert.ok(d.size > 0 && d.icon.w === 0 && d.icon.h === 0, `${what}: the icon`);
        moveLabel(tr, p, d, ax, ay, depth, 0, false, [[still, 'map'], [still, 'map']]);
        assert.ok(d.size > 0 && d.icon.w > 0, `${what}: back in front of the camera`);
    }
});

test('on a tilted map, a fitted icon that is aligned with the map lies on the ground around its text (#5618)', () => {
    const map = {'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map', 'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'};
    for (const layout of [{}, {'text-anchor': 'left'}, {'text-offset': [1, 2]}, list, {'text-anchor': 'left', 'icon-text-fit-padding': [4, 8, 4, 8]}]) for (const bearing of [0, 40]) {
        const what = `${JSON.stringify(layout)}, bearing ${bearing}`, {p, x, y} = place({...map, ...layout}, {}, 60, bearing), f = p.icon!.frame!;
        near(x, 0, `${what}: the icon from the text, x`); near(y, 0, `${what}: the icon from the text, y`);
        for (let i = 0; i < 4; i++) assert.ok(Math.abs(f[i] - p.frame![i]) < 1e-3, `${what}: the frame: ${f.slice(0, 4)}, expected ${p.frame!.slice(0, 4)}`);
    }
    // Along a line the offset of the text turns with the line, and it goes through the ground.
    for (const pitch of [0, 60]) {
        const line = {...map, 'symbol-placement': 'line-center'}, {p} = place({...line, 'text-offset': [0, 2]}, {}, pitch, 40), {p: still} = place(line, {}, pitch, 40), f = still.icon!.frame ?? [1, 0, -Math.sin(-40 * Math.PI / 180), Math.cos(40 * Math.PI / 180)];
        near(still.icon!.x, still.ax, `pitch ${pitch}: without an offset, x`); near(still.icon!.y, still.ay, `pitch ${pitch}: without an offset, y`);
        for (const [i, k] of [[2, 'x'], [3, 'y']] as const) assert.ok(Math.abs(p.icon![k] - still.icon![k] - 32 * f[i]) < 2, `pitch ${pitch}: the offset, ${k}: ${p.icon![k] - still.icon![k]}, expected ${32 * f[i]}`);
    }
    // With a list the box of the icon is around the box of the text, also when `icon-rotate` turns the icon.
    const {p} = place({...map, ...list, 'icon-rotate': 60, 'icon-padding': 0, 'text-padding': 0}, {}, 60), t = p.boxes![0], b = p.iconBox!;
    assert.ok(Math.abs(t[0] + t[2] - b[0] - b[2]) < 4, `the center of the box, x: ${(b[0] + b[2]) / 2}, expected ${(t[0] + t[2]) / 2}`);
});

test('on a tilted map, a fitted icon of a feature without text lies on the ground, as another icon does (#5618)', () => {
    const at = (fit: string) => place({'text-field': '', 'icon-text-fit': fit, 'icon-pitch-alignment': 'map', 'icon-offset': [0, 10]}, {}, 60).p.icon!;
    const {gx, gy, ...fitted} = at('both'), {gx: _, gy: __, ...plain} = at('none');
    assert.ok(fitted.frame);
    assert.deepEqual(fitted, plain);
});

const standing = {'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport'}, laid = {'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map'};
const upright = {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'map'};
test('on a tilted map, an icon that faces the screen and is fitted to text on the ground keeps its height (#5639)', () => {
    for (const layout of [{...laid}, {...laid, 'text-anchor': 'left'}, {...laid, ...list}, upright, {...laid, 'icon-offset': [0, 10]}]) for (const bearing of [0, 40]) {
        const what = `${JSON.stringify(layout)}, bearing ${bearing}`, {p: flat} = place({...standing, ...layout}, {}, 0, bearing), {p, x, y} = place({...standing, ...layout}, {}, 60, bearing);
        assert.ok(!p.icon!.frame, `${what}: the icon faces the screen`);
        near(p.icon!.w, flat.icon!.w, `${what}: the width`); near(p.icon!.h, flat.icon!.h, `${what}: the height`);
        if ('text-variable-anchor' in layout) { near(x, 0, `${what}: the icon from the text, x`); near(y, 0, `${what}: the icon from the text, y`); }
    }
});

test('an icon fitted to text on the ground has the size and the place of its new placement when the map tilts (#5677)', () => {
    for (const paint of [{}, {'icon-translate': [20, -100]}]) for (const layout of [{}, {'text-anchor': 'left'}, list, {...list, 'icon-offset': [0, 10]}]) {
        const what = JSON.stringify({...layout, ...paint}), all = {...laid, ...standing, ...layout}, {p} = place(all, paint, 60), {tr, p: next} = place(all, paint, 50), d = {...p, icon: {...p.icon!}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        moveLabel(tr, p, d, ax, ay, depth, 0, false, [undefined, [(paint as any)['icon-translate'] ?? [0, 0], 'map']]);
        for (const k of ['w', 'h', 'x', 'y'] as const) assert.ok(Math.abs(d.icon[k] - next.icon![k]) < 1, `${what}: ${k}: ${d.icon[k]}, expected ${next.icon![k]}`);
    }
});

test('a fitted icon turns by its own alignment, about the anchor, and not by that of its text (#5649)', () => {
    const turn = 40 * Math.PI / 180, map = {'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'viewport'}, turned = {'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport'};
    for (const layout of [{'text-anchor': 'left'}, {'icon-text-fit-padding': [0, 40, 0, 0]}, {'icon-offset': [30, 0]}, {'text-offset': [3, 0]}]) for (const [icon, text] of [[map, {}], [standing, turned], [map, turned], [standing, {}]]) {
        const all = {...icon, ...text, ...layout}, what = JSON.stringify(all), a = icon === map ? -turn : 0, {p: still} = place(all), {p} = place(all, {}, 0, 40), r = still.icon!.x - still.ax;
        assert.ok(r > 10, `${what}: the icon is off its anchor: ${r}`);
        near(p.icon!.x, p.ax + r * Math.cos(a), `${what}: x`); near(p.icon!.y, p.ay + r * Math.sin(a), `${what}: y`); near(p.icon!.angle, a, `${what}: the angle`);
        // (And so it does while the map turns, before the next placement.)
        for (const pitch of [0, 50]) {
            const {p: from} = place(all, {}, pitch), {tr, p: next} = place(all, {}, pitch, 40), d = {...from, icon: {...from.icon!}}, [ax, ay, depth] = tr.projectTile(id, from.src.x, from.src.y);
            moveLabel(tr, from, d, ax, ay, depth, -turn, false);
            for (const k of ['x', 'y'] as const) near(d.icon[k], next.icon![k], `${what}, while the map turns at pitch ${pitch}: ${k}`);
            assert.ok(Math.abs(d.icon.angle - next.icon!.angle) < 1e-3, `${what}, while the map turns at pitch ${pitch}: the angle: ${d.icon.angle}, expected ${next.icon!.angle}`);
        }
    }
});

test('a fitted icon on the ground around upright text on a line turns with the map between placements (#5649)', () => {
    const turn = 20 * Math.PI / 180, line = {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport'};
    for (const sphere of [false, true]) for (const layout of [{'text-anchor': 'left', 'text-offset': [1, 1]}, {'icon-offset': [0, 20]}]) {
        const all = {...line, ...layout}, what = `${JSON.stringify(layout)}${sphere ? ' on the globe' : ''}`, {p} = place(all, {}, 0, 0, center, sphere), {tr, p: next} = place(all, {}, 0, 20, center, sphere);
        const d = {...p, icon: {...p.icon!, frame: p.icon!.frame?.slice()}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        assert.ok(Math.hypot(p.icon!.x - p.ax, p.icon!.y - p.ay) > 15, `${what}: the icon is off its anchor`);
        moveLabel(tr, p, d, ax, ay, depth, -turn, false);
        for (const k of ['x', 'y'] as const) near(d.icon[k], next.icon![k], `${what}: ${k}`);
        assert.ok(Math.abs(d.icon.angle - next.icon!.angle) < 0.02, `${what}: the angle: ${d.icon.angle}, expected ${next.icon!.angle}`);
        // (On the globe the icon is drawn between its corners.)
        if (sphere) { const [moved, placed] = [{...d, depth}, next].map(l => globe.groundCorners(tr, l, depth, undefined, GROUND)); placed.forEach((v, i) => { if (i % 4 < 2) near(moved[i], v, `${what}: the corner ${i >> 2}`); }); }
    }
});

test('a fitted icon with text-rotate or icon-rotate has one place on a flat and on a tilted map (#5778)', () => {
    for (const layout of [{'text-rotate': 30}, {'icon-rotate': 30}]) for (const align of [{}, {...laid, 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'}]) {
        const all = {...layout, ...align, 'text-offset': [4, 0]}, what = JSON.stringify(all), [{p: flat}, {p: tilted}] = [0, 1].map(pitch => place(all, {}, pitch)), a = 'icon-rotate' in layout ? Math.PI / 6 : 0;
        near(flat.icon!.x - flat.ax, 64 * Math.cos(a), `${what}: x`); near(flat.icon!.y - flat.ay, 64 * Math.sin(a), `${what}: y`);
        // (A query finds the icon by its box.)
        const b = flat.iconBox!, {x, y} = flat.icon!;
        near((b[0] + b[2]) / 2, x, `${what}: the box, x`); near((b[1] + b[3]) / 2, y, `${what}: the box, y`);
        near(tilted.icon!.x, flat.icon!.x, `${what}: x at pitch 1`); near(tilted.icon!.y, flat.icon!.y, `${what}: y at pitch 1`);
    }
});

test('a fitted icon with an icon-size of 0 has no size, and its text shows as without an icon (#5769)', () => {
    for (const pitch of [0, 60]) for (const layout of [{'text-anchor': 'left'}, list, {...laid, ...list}, {'icon-text-fit': 'width'}]) for (const size of [0, ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, 1]]) {
        const what = `${JSON.stringify({...layout, size})}, pitch ${pitch}`, {p} = place({...layout, 'icon-size': size}, {}, pitch), {p: other} = place({...layout, 'icon-text-fit': 'none'}, {}, pitch);
        assert.ok(p.shaped, `${what}: the text shows`);
        assert.deepEqual([p.x, p.y, p.size], [other.x, other.y, other.size], `${what}: the text`);
        assert.deepEqual([p.icon!.w, p.icon!.h], [0, 0], `${what}: the size of the icon`);
        assert.ok(p.iconBox!.every(Number.isFinite), `${what}: the box of the icon: ${p.iconBox}`);
    }
});

test('the text of a label whose icon-size is 0 and larger at the next level shows, and the icon has the box of that size (#5874)', () => {
    const grow = ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, 2], data = ['interpolate', ['linear'], ['zoom'], z, ['*', 0, ['length', 'a']], z + 1, ['+', 1, ['length', 'a']]];
    for (const pitch of [0, 60]) for (const layout of [{}, {'icon-offset': [10, 5], 'icon-rotate': 30}, list, {'symbol-placement': 'line-center'}, {...laid, 'icon-pitch-alignment': 'map'}]) for (const size of [grow, data]) {
        const all = {...layout, 'icon-text-fit': 'none'}, what = `${JSON.stringify({...all, 'icon-size': size})}, pitch ${pitch}`, {p} = place({...all, 'icon-size': size}, {}, pitch), {p: next} = place({...all, 'icon-size': 2}, {}, pitch);
        assert.ok(p.shaped, `${what}: the text shows`);
        assert.deepEqual([p.icon!.w, p.icon!.h], [0, 0], `${what}: the size of the icon`);
        p.iconBox!.forEach((v, i) => near(v, next.iconBox![i], `${what}: the box, ${i}`));
    }
});

for (const align of ['viewport', 'viewport-glyph']) test(`an icon on a line does not turn with the line where text-rotation-alignment is ${align}, also without icon-text-fit (#5655, #5871)`, () => {
    const turn = 40 * Math.PI / 180, line = {'symbol-placement': 'line-center', 'text-rotation-alignment': align, 'icon-text-fit': 'none'};
    for (const sphere of [false, true]) for (const pitch of [0, 50]) for (const layout of [{}, list, {'text-field': ''}]) for (const [flat, angle] of [['viewport', 0], ['map', -turn]] as const) {
        const all = {...line, ...layout, 'icon-pitch-alignment': flat}, what = `${JSON.stringify(all)}, pitch ${pitch}${sphere ? ' on the globe' : ''}`;
        const {p} = place(all, {}, pitch, 0, center, sphere), {tr, p: next} = place(all, {}, pitch, 40, center, sphere), d = {...p, icon: {...p.icon!}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        // (An icon on the ground of a tilted map or of the globe has a frame, whose angle is not that of the map on the screen.)
        if (flat === 'viewport' || !next.icon!.frame) near(next.icon!.angle * 50, angle * 50, `${what}: the angle`);
        // (And so it does while the map turns, before the next placement.)
        moveLabel(tr, p, d, ax, ay, depth, -turn, false);
        for (const k of ['x', 'y'] as const) near(d.icon[k], next.icon![k], `${what}, while the map turns: ${k}`);
        assert.ok(Math.abs(d.icon.angle - next.icon!.angle) < 0.02, `${what}, while the map turns: the angle: ${d.icon.angle}, expected ${next.icon!.angle}`);
    }
    // (With text along the line the icon turns with it.)
    near(place({...line, 'text-rotation-alignment': 'map', 'icon-pitch-alignment': 'viewport'}, {}, 0, 40).p.icon!.angle * 50, -turn * 50, 'with text along the line: the angle');
});

test('a fitted icon keeps its size and place when a collision hides its optional text, and is not drawn with a list of anchors (#5665)', () => {
    /** The label with the fitted icon, under a name at the same point that hides its text when it `blocks`. */
    const under = (layout: Record<string, unknown>, pitch: number, blocks: boolean) => {
        const icon = {'icon-image': 'a', 'icon-text-fit': 'both', 'text-optional': true, 'icon-allow-overlap': true, 'text-field': 'Main Street', ...layout};
        const layers = [icon, {'text-field': 'Name', 'text-ignore-placement': !blocks, 'text-allow-overlap': true}].map((layout, i) => compileLayer({id: 's' + i, type: 'symbol', source: 'g', layout} as any)!);
        const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: center}} as any), z, tx, ty), tr = new Transform();
        tr.width = 800; tr.height = 600; tr.set(center, z, 0, pitch);
        const grid = new CollisionGrid(), placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), grid, () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any);
        return {tr, grid, p: placed.find(p => p.layer === 's0')};
    };
    for (const layout of [{}, {'text-offset': [2, 0]}, {'icon-text-fit': 'width', 'icon-size': 2}, {'icon-text-fit-padding': [4, 8, 2, 6]}, {...laid, 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'}, {...laid, ...standing}, {'icon-offset': [0, 10]}]) for (const pitch of [0, 60]) {
        const what = `${JSON.stringify(layout)}, pitch ${pitch}`, {p} = under(layout, pitch, true), {p: whole} = under(layout, pitch, false);
        assert.ok(p?.icon && !p.shaped && whole?.shaped, `${what}: only the icon shows`);
        for (const k of ['x', 'y', 'w', 'h'] as const) near(p.icon[k], whole.icon![k], `${what}: ${k}`);
        p.iconBox!.forEach((v, i) => near(v, whole.iconBox![i], `${what}: the box, ${i}`));
        // (And so it does in the frames before the next placement.)
        const {tr, p: next} = under(layout, pitch && 50, true), d = {...p, icon: {...p.icon}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y);
        moveLabel(tr, p, d, ax, ay, depth, 0, false);
        for (const k of ['x', 'y', 'w', 'h'] as const) near(d.icon[k], next!.icon![k], `${what}, while the map tilts: ${k}`);
    }
    for (const pitch of [0, 60]) {
        const {p, grid} = under({...list, 'text-radial-offset': 0, 'icon-text-fit-padding': [40, 40, 40, 40]}, pitch, true);
        assert.equal(p, undefined, `pitch ${pitch}: with a list of anchors, nothing is drawn`);
        assert.ok(grid.hitsBox([400, 270, 401, 271]), `pitch ${pitch}: the icon takes its space`);
    }
});

test('an icon on a line stays when a collision hides its optional text or the text has no room on the line, and has one key with and without it (#5870)', () => {
    /** The labels of `copies` lines of `length` degrees with the layer `s0` (and `twins` with the same layout under it), under a name that hides the text of the first when it `blocks`. */
    const lines = (layout: Record<string, unknown>, blocks: boolean, {pitch = 0, bearing = 0, sphere = false, length = 0.016, copies = 1, twins = 0, boxes = undefined as any} = {}) => {
        const icon = {'symbol-placement': 'line-center', 'icon-image': 'a', 'icon-allow-overlap': true, 'text-field': 'Main Street', ...layout}, name = {'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-field': 'Name', 'text-ignore-placement': !blocks, 'text-allow-overlap': true};
        const layers = [...Array(twins + 1).fill(icon), name].map((layout, i) => compileLayer({id: 's' + i, type: 'symbol', source: 'g', layout, paint: i && i <= twins ? {'text-translate': [0, 5]} : {}} as any)!);
        const feature = {type: 'Feature', properties: {}, geometry: {type: 'LineString', coordinates: [-length / 2, length / 2].map(d => [center[0] + d, center[1]])}}, data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: Array(copies).fill(feature)} as any), z, tx, ty), tr = new Transform();
        tr.width = 800; tr.height = 600; if (sphere) { tr.globe = globe; tr.globeStops = [0, 1]; } tr.set(center, z, bearing, pitch);
        const placed = placeLabels(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, layers, false).labels})), layers, new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any, undefined, undefined, undefined, undefined, undefined, boxes);
        return {tr, all: placed.filter(p => p.src.text === 'Main Street')};
    };
    const optional = {'text-optional': true}, fit = {...optional, 'icon-text-fit': 'both', 'icon-text-fit-padding': [4, 8, 2, 6]};
    for (const layout of [optional, {...optional, 'icon-optional': true}, {...optional, 'text-rotation-alignment': 'viewport-glyph'}, fit, {...fit, 'text-offset': [1, 1]}, {...fit, 'icon-pitch-alignment': 'viewport'}]) for (const pitch of [0, 60]) for (const sphere of [false, true]) {
        const what = `${JSON.stringify(layout)}, pitch ${pitch}${sphere ? ' on the globe' : ''}`, [p] = lines(layout, true, {pitch, sphere}).all, [whole] = lines(layout, false, {pitch, sphere}).all;
        assert.ok(p?.icon && !p.shaped && whole?.shaped && whole.icon, `${what}: only the icon shows`);
        for (const k of ['x', 'y', 'w', 'h', 'angle'] as const) near(p.icon[k], whole.icon[k], `${what}: ${k}`);
        assert.deepEqual(p.iconBox, whole.iconBox, `${what}: the box`);
        assert.equal(p.key, whole.key, `${what}: the key, so that the icon does not fade when its text comes back`);
        // (The icon moves with the map as one with its text.)
        const {tr} = lines(layout, true, {pitch, sphere, bearing: 30}), [d, w] = [p, whole].map(p => { const d = {...p, icon: {...p.icon!}}, [ax, ay, depth] = tr.projectTile(id, p.src.x, p.src.y); moveLabel(tr, p, d, ax, ay, depth, -Math.PI / 6, false); return d.icon; });
        for (const k of ['x', 'y', 'w', 'h', 'angle'] as const) near(d[k], w[k], `${what}, while the map turns: ${k}`);
    }
    for (const layout of [optional, fit]) {
        const what = JSON.stringify(layout), far = {...layout, 'text-pitch-alignment': 'viewport'}, [[flat], [tilted]] = [0, 75].map(pitch => lines(far, false, {length: 0.006, bearing: 90, pitch}).all);
        assert.ok(flat?.shaped, `${what}: the text has room on the line of a flat map`);
        assert.ok(tilted?.icon && !tilted.shaped, `${what}: the icon shows where the line of a tilted map is too short for the text`);
        // (Two lines at one place: the text of the first hides that of the second.)
        const {all: two} = lines(layout, false, {copies: 2});
        assert.deepEqual([two.length, two.filter(p => p.shaped).length, new Set(two.map(p => p.key)).size], [2, 1, 2], `${what}: two lines at one place have their own keys`);
        // (A second layer with the same layout shows the same labels.)
        assert.deepEqual(lines(layout, true, {twins: 1}).all.map(p => [p.layer, !!p.icon, !!p.shaped]), [['s0', true, false], ['s1', true, false]], `${what}: two layers`);
    }
    for (const layout of [{}, {'icon-optional': true}]) assert.equal(lines(layout, true).all.length, 0, `${JSON.stringify(layout)}: without text-optional nothing shows`);
    const boxes: any[] = [];
    lines(optional, true, {boxes});
    assert.ok(boxes.length && boxes.every(b => b.kind === 1 && !b.icon), `the circles of the text are rejected, and not the box of the icon: ${JSON.stringify(boxes)}`);
});
