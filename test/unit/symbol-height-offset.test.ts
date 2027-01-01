// `symbol-height-offset` lifts the anchor of a point symbol above the ground, and `symbol-height-anchor` `absolute`
// measures it from 0 instead of the ground, as in MapLibre GL JS 6.20 (`getSymbolElevation`; #1007).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, LineLists, moveLabel, placeLabels, renderItems, tooFar} from '../../src/labels/placement.ts';
import {EstimateShaper, loadColumns} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The screen y of the anchor of a label at the center of a map at pitch 60 with the layout, over ground `ground` m high. */
function anchorY(layout: Record<string, unknown>, ground?: number) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': ['get', 'name'], ...layout}})!;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {name: 'sky', h: 100},
        geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    if (ground !== undefined) tr.heightAt = () => ground;
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as {ay: number}[];
    assert.equal(placed.length, 1);
    return placed[0].ay;
}

test('symbol-height-offset lifts a point label on a pitched map (#1007)', () => {
    const flat = anchorY({}), up = anchorY({'symbol-height-offset': 100}), dd = anchorY({'symbol-height-offset': ['get', 'h']});
    assert.ok(flat - up > 20, `lifted by ${flat - up} px`);
    assert.ok(Math.abs(dd - up) < 1e-6, 'a value for each feature lifts as much');
});

test('symbol-height-anchor absolute measures the offset from 0, not from the ground (#1007)', () => {
    const ground = anchorY({'symbol-height-offset': 100}, 50), abs = anchorY({'symbol-height-offset': 100, 'symbol-height-anchor': 'absolute'}, 50);
    const at150 = anchorY({'symbol-height-offset': 150}, 0), at100 = anchorY({'symbol-height-offset': 100}, 0);
    assert.ok(abs - ground > 5, `absolute is ${abs - ground} px lower`);
    assert.ok(Math.abs(ground - at150) < 1e-6 && Math.abs(abs - at100) < 1e-6, 'the anchor is at 150 m and at 100 m');
});

/** The symbol of a point at the center of a map at `pitch`, raised by `up` times the height of the camera, and the map. */
function raised(up: number | undefined, pitch: number, layout: Record<string, unknown> = {}, byData = false) {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, pitch);
    const h = (up ?? 0) * tr.cameraDistance / tr.pixelsPerMetre;
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'sky', 'text-size': 24, ...layout, ...up === undefined ? {} : {'symbol-height-offset': byData ? ['get', 'h'] : h}}})!;
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {h}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}} as any), z, tx, ty), z, [layer], false).labels;
    return {tr, placed: placeLabels(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}) as any)};
}

test('at pitch 0 a raised symbol has the size and the collision box that the perspective gives it, as at pitch 1 and in MapLibre GL JS (#6070)', () => {
    const wide = (b: number[]) => b[2] - b[0];
    // (At half of the height of the camera it is twice as near as the center: 0.5 + 0.5 * 2 = 1.5 times as large. As far below, it is 0.5 + 0.5 / 1.5 times as large.)
    for (const layout of [{}, {'text-pitch-alignment': 'map', 'text-offset': [1, 1]}, {'icon-image': 'a', 'text-anchor': 'top'}, {'icon-image': 'a', 'icon-pitch-alignment': 'map', 'icon-rotation-alignment': 'map'}, {'text-variable-anchor': ['left'], 'text-radial-offset': 1, 'text-pitch-alignment': 'map'}]) for (const byData of [false, true]) for (const [up, k] of [[0.5, 1.5], [-0.5, 0.5 + 0.5 / 1.5]]) {
        const what = `${JSON.stringify(layout)}, ${up}, ${byData}`, [flat] = raised(undefined, 0, layout).placed, at0 = raised(up, 0, layout, byData), at1 = raised(up, 1, layout, byData), [p] = at0.placed, [q] = at1.placed;
        // (Text on the ground has its size on the ground, and its frame takes that to the screen.)
        const size = (l: typeof p) => l.size * (l.frame ? Math.hypot(l.frame[0], l.frame[1]) : 1), icon = (l: typeof p) => l.icon ? l.icon.w * (l.icon.frame ? Math.hypot(l.icon.frame[0], l.icon.frame[1]) : 1) : 0;
        assert.ok(Math.abs(size(p) - size(flat) * k) < 1e-3 && Math.abs(icon(p) - icon(flat) * k) < 1e-3, `${what}: ${size(p)} and ${icon(p)} px`);
        assert.ok(Math.abs(wide(p.boxes![0]) - wide(q.boxes![0])) < 1 && (!p.icon || Math.abs(wide(p.iconBox!) - wide(q.iconBox!)) < 1), what);
        // (Between two placements the drawn copy has the size and the place of a placement at the camera of the frame.)
        for (const [from, to, tr] of [[p, q, at1.tr], [q, p, at0.tr]] as const) {
            const d = {...from, icon: from.icon && {...from.icon}}, a = tr.projectTile(id, from.src.x, from.src.y, from.src.lift);
            moveLabel(tr, from, d, a[0], a[1], a[2], 0, false, [], new LineLists());
            for (const [x, y] of [[size(d), size(to)], [icon(d), icon(to)], [d.x, to.x], [d.y, to.y], [d.icon?.x ?? 0, to.icon?.x ?? 0], [d.icon?.y ?? 0, to.icon?.y ?? 0]]) assert.ok(Math.abs(x - y) < 0.05, `${what}: ${x} and ${y}`);
        }
    }
});

test('at pitch 0 a symbol that is raised above the camera, or is far below the ground, is not drawn, as in MapLibre GL JS (#6070)', () => {
    for (const pitch of [0, 1]) for (const [up, count] of [[1.5, 0], [0.9, 1], [-3, 1], [-5, 0]]) assert.equal(raised(up, pitch).placed.length, count, `${up} at pitch ${pitch}`);
    const {tr, placed: [p]} = raised(0.5, 0);
    assert.ok(tooFar(tr, -1, 1e9, undefined, p.src) && !tooFar(tr, p.depth, 1e9, undefined, p.src));
});

test('raised text with text-writing-mode keeps its columns at pitch 0 (#6070)', async () => {
    await loadColumns();
    const layout = {'text-field': '東京', 'text-writing-mode': ['vertical'], 'text-pitch-alignment': 'map'}, [p] = raised(0.5, 0, layout).placed, [q] = raised(undefined, 0, layout).placed;
    const [x0, y0, x1, y1] = p.boxes![0];
    assert.ok(p.frame === undefined && y1 - y0 > (x1 - x0) * 1.5, `${p.boxes![0]}`);
    assert.ok(Math.abs(p.size - q.size * 1.5) < 1e-3);
});

test('symbol-height-offset has no effect along a line (#1007)', () => {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', 'symbol-placement': 'line', 'symbol-height-offset': 100}})!;
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {},
        geometry: {type: 'LineString', coordinates: [[lngOf(tx), latOf(ty + 0.5)], [lngOf(tx + 1), latOf(ty + 0.5)]]}}]};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels.p;
    assert.ok(labels.length && labels.every(l => l.lift === undefined));
});

/**
 * The labels placed of `count` points at the center of a map at pitch 60 behind a ridge, lifted by `lift` times the height
 * of the camera, and the opacity that the ridge leaves the first of them (`seen`). `at` is the share of the way from the
 * camera to the center at which the ridge stands, and `top` its height in heights of the camera.
 */
function behindRidge(lift?: number, count = 1, at = 0.5, top = 0.6) {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    // The camera stands south of the center (bearing 0). The ridge at 0.6 of the camera's height halfway hides the ground
    // at the center from the camera, and not a point at 0.8 of the camera's height there.
    const camH = tr.cameraDistance * Math.cos(Math.PI / 3) / tr.pixelsPerMetre, back = tr.cameraDistance * Math.sin(Math.PI / 3) / tr.worldSize, my0 = tr.my;
    tr.heightAt = (_mx: number, my: number) => Math.abs(my - (my0 + back * (1 - at))) < back * 0.02 ? camH * top : 0;
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', ...lift === undefined ? {} : {'symbol-height-offset': lift * camH}}})!;
    const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: Array(count).fill(point)} as any), z, tx, ty), z, [layer], false).labels;
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as {depth: number}[];
    return {placed: placed.length, seen: placed.length ? tr.seen(tr.mx, tr.my, lift === undefined ? undefined : lift * camH, placed[0].depth) : NaN};
}

test('a label behind a ridge of 3D terrain is placed and drawn by how much of it the ground hides, as in MapLibre GL JS (#3129, #4588)', () => {
    assert.deepEqual(behindRidge(), {placed: 1, seen: 0}, 'the ridge hides the label on the ground, which keeps its place');
    assert.deepEqual(behindRidge(0.1), {placed: 1, seen: 0}, 'the ridge hides a label that is lifted a little');
    assert.deepEqual(behindRidge(0.8), {placed: 1, seen: 1}, 'the label lifted above the ridge is drawn');
    // MapLibre GL JS fades a label by how far behind the ground at its pixel it is, in its depth range, so a label a little
    // behind a ridge next to it is drawn faint.
    const faint = behindRidge(undefined, 1, 0.96, 0.06).seen;
    assert.ok(faint > 0.1 && faint < 0.9, `a label a little behind a ridge next to it is drawn faint (${faint})`);
});

test('a label that 3D terrain hides keeps its room, so the label after it at the same place is not placed (#4588)', () => {
    assert.equal(behindRidge(undefined, 2).placed, 1);
});

test('with 3D terrain a label on the ground stands at the height that the elevation tiles of its own tile give, as in MapLibre GL JS (#4843)', () => {
    // The engine reads coarser elevation tiles for a far tile than for the tile at the center: here 200 m for the zoom of
    // the tile of the label and 100 m at the center.
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x'}})!;
    const data = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}};
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(data as any), z, tx, ty), z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    const levels: (number | undefined)[] = [];
    tr.heightAt = (_mx: number, _my: number, _u?: number, level?: number) => { levels.push(level); return level === z ? 200 : 100; };
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()) as {ay: number}[];
    assert.equal(placed.length, 1);
    assert.ok(Math.abs(placed[0].ay - tr.projectTile(id, 2048, 2048, 200)[1]) < 1e-6, `the anchor is at y ${placed[0].ay}, at 200 m ${tr.projectTile(id, 2048, 2048, 200)[1]}`);
    assert.ok(levels.includes(z));
});

test('a narrow ridge between the points of a walk of 40 hides a label behind it (#4844)', () => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 60);
    // A ridge with slopes of 3 in 2 between the 19th and the 20th of 40 points of the way from the camera to the center,
    // whose top is 1% of the camera's height above the line of sight there.
    const camH = tr.cameraDistance * Math.cos(Math.PI / 3) / tr.pixelsPerMetre, back = tr.cameraDistance * Math.sin(Math.PI / 3) / tr.worldSize, my0 = tr.my;
    const at = 0.4875, peak = camH * (1 - at) + camH * 0.01, m = tr.worldSize / tr.pixelsPerMetre;
    tr.heightAt = (_mx: number, my: number) => Math.max(0, peak - 1.5 * Math.abs(my - (my0 + back * (1 - at))) * m);
    const depth = tr.projectTile(id, 2048, 2048)[2];
    assert.equal(tr.blocked(tr.mx, tr.my, 0, 0, 1), 1, 'a walk of 40 points misses the ridge');
    assert.equal(tr.seen(tr.mx, tr.my, undefined, depth), 0);
});

/** How many labels are placed of a point at `lat` on the globe at zoom 1 that looks at 0°, 0°, lifted by `lift` m (#3129). */
function onGlobe(lat: number, lift?: number) {
    const layer = compileLayer({id: 'p', type: 'symbol', source: 'g', layout: {'text-field': 'x', ...lift === undefined ? {} : {'symbol-height-offset': lift}}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, lat]}} as any), 0, 0, 0);
    const labels = buildTile(data, 0, [layer], false).labels;
    const tr = new Transform();
    tr.width = 512; tr.height = 512;
    tr.globe = globe; tr.globeStops = [0, 1];
    tr.set([0, 0], 1, 0, 0);
    return (placeLabels as any)(tr, renderItems(tr, [{z: 0, x: 0, y: 0, w: 0, key: '0/0/0'}], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()).length;
}

test('on the globe a label that symbol-height-offset lifts above the horizon is placed, as in MapLibre GL JS (#3129)', () => {
    // The first whole latitude behind the horizon, where a point lifted by 1000 km is in front of it. 5° farther, a point
    // lifted by 1 km is still behind it.
    let lat = 50;
    while (onGlobe(lat) && lat < 85) lat++;
    assert.ok(lat < 85, 'a latitude is behind the horizon');
    assert.equal(onGlobe(lat + 5, 1e3), 0, `the label at ${lat + 5}° lifted by 1 km stays behind the horizon`);
    assert.equal(onGlobe(lat, 1e6), 1, `the label at ${lat}° lifted by 1000 km is placed`);
});
