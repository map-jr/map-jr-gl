// The tiles that a query of features asks for the icons of a symbol layer (`iconReach` of src/engine/engine-query.ts), on a flat map, a
// tilted map, the globe and 3D terrain: all that can have an icon under the question, and few others.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {Engine} from '../../src/engine/engine.ts';
import * as part from '../../src/engine/engine-query.ts';
import {compileLayer} from '../../src/style/style.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';

/** A map of points with an icon of `px` pixels, which the tiles draw apart from the labels, and its query of a rectangle. */
function make(points: number[][], layout: object, view: {center?: number[]; zoom?: number; bearing?: number; pitch?: number; roll?: number; kind?: 'globe' | 'terrain' | 'ridge'; paint?: object}, px = 32, /** The properties of each point. */ properties = {}, /** The icon of a label of the tile, with an offset from the data. */ icon?: object) {
    const tr: any = new Transform(), {center = [0, 10], zoom = 5, bearing = 0, pitch = 60, roll = 0, kind, paint = {}} = view;
    tr.width = 800; tr.height = 600; tr.maxPitch = 85;
    if (kind === 'globe') { tr.globe = globe; tr.globeStops = [0, 1]; }
    tr.set(center, zoom, bearing, pitch, roll);
    if (kind === 'terrain') { tr.heightAt = () => 1500; tr.groundRange = [0, 3000]; tr.elevation = 1500; }
    // (All the ground in view is higher than the ground at the center.)
    if (kind === 'ridge') { tr.heightAt = () => 3000; tr.groundRange = [0, 3000]; }
    const data = prepareGeoJSON({type: 'FeatureCollection', features: points.map((coordinates, id) => ({type: 'Feature', id, properties, geometry: {type: 'Point', coordinates}}))} as any);
    const asked = {tiles: 0, features: 0}, e: any = Object.assign(Object.create(Engine.prototype), {
        tr, layers: [compileLayer({id: 'i', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-allow-overlap': true, ...layout}, paint} as any)],
        style: {sources: {g: {type: 'geojson', minzoom: 0, maxzoom: 18, tileSize: 512, tiles: ['geojson://g/{z}/{x}/{y}']}}}, labels: new Map(), lod: {}, states: {f: {}}, most: new WeakMap(), reaches: new Map(), geoHome: () => 0,
        tiles: new Map([['g|0/0/0', {gl: {icons: {i: {src: {names: ['a']}}}, labels: icon ? {i: [{icon}]} : {}}}]]), images: new Map([['a', {width: px, height: px, pixelRatio: 1}]]),
        backends: [{query: async (_url: string, q: any) => { const found = part.queryTile(sliceGeoJSON(data, q.z, q.x, q.y), q); asked.tiles++; asked.features += found.length; return found; }}],
    });
    const query = async (box: number[], radius = 0) => {
        asked.tiles = asked.features = 0;
        const found = await part.queryRendered.call(e, {type: 'queryRendered', id: 1, box, sets: [{layer: 'i', source: 'g', radius}]} as any, part);
        return {...asked, ids: found.map(f => f.id as number)};
    };
    /**
     * The icons that a query of `box` finds, and those that it loses or has no reach for: a query that asks for all the ground within 700 pixels finds them, also with an
     * icon that is 4 pixels smaller (the tiles of another zoom have a point up to a pixel away).
     */
    const compare = async (box: number[]) => {
        const {ids} = await query(box), kept = e.reaches, image = e.images.get('a');
        e.reaches = new Map(); e.images.set('a', {...image, width: image.width - 4, height: image.height - 4});
        const all = (await query(box, 700)).ids;
        e.reaches = kept; e.images.set('a', image);
        // (The point of an icon outside the rectangle is found only by luck, in the larger rectangle of a tile.)
        const [x0, y0, x1, y1] = part.iconReach.call(e, e.layers[0], box, 0), out = (id: number) => { const [x, y] = tr.project(...points[id] as [number, number]); return !(x > x0 - 1 && x < x1 + 1 && y > y0 - 1 && y < y1 + 1); };
        return {ids, lost: all.filter(id => !ids.includes(id) || out(id))};
    };
    return {tr, e, query, compare};
}
const grid: number[][] = [];
for (let lng = -60; lng <= 60; lng += 2) for (let lat = -30; lat <= 60; lat += 2) grid.push([lng, lat]);
const onMap = {'icon-rotation-alignment': 'map', 'icon-pitch-alignment': 'viewport'};

test('a query at a point of a tilted map asks few tiles for icons that turn with the map (#5735)', async () => {
    const map = make(grid, onMap, {});
    for (const y of [150, 300, 450, 590]) {
        const {tiles, features} = await map.query([400, y, 400, y]);
        assert.ok(tiles <= 6 && features <= 12, `at y ${y}: ${tiles} tiles and ${features} features`);
    }
});

test('a query finds each icon at its own place, also with an offset, a move, a turn and padding (#2625, #5268, #5735)', async () => {
    const views = [{}, {pitch: 0}, {pitch: 0, bearing: 40}, {pitch: 85, bearing: 40}, {kind: 'globe', zoom: 3}, {kind: 'globe', zoom: 3, pitch: 0}, {kind: 'terrain', zoom: 9}] as const;
    const looks: [object, object?][] = [[{}], [onMap], [{'icon-offset': [-90, 30], 'icon-rotate': 30, 'icon-anchor': 'top-left'}], [{...onMap, 'icon-offset': [70, 60]}, {'icon-translate': [50, -40]}], [{'text-pitch-alignment': 'map', 'icon-offset': [0, -80]}], [{'icon-padding': 40}]];
    let hits = 0;
    for (const view of views) for (const [layout, paint] of looks) for (const [x, y] of [[400, 300], [100, 200], [700, 590]]) {
        const {tr} = make([], layout, view), around: number[][] = [];
        for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const [lng, lat] = tr.unproject(x + i * 15, y + j * 15); if (Math.abs(lat) < 80) around.push([lng, lat]); }
        const map = make(around, layout, {...view, paint});
        // (Then with another field of view and padding: the map keeps the size of the icons, and not their reach in a view.)
        for (const change of [{}, {fov: 0.3, padding: [0, 0, 120, 0]}]) {
            Object.assign(map.tr, change);
            const {ids, lost} = await map.compare([x, y, x, y]);
            assert.deepEqual(lost, [], JSON.stringify({view, layout, paint, x, y, change}));
            if (ids.length) hits++;
        }
    }
    assert.ok(hits > 200, `${hits} of 252 questions find an icon`);
});

/** Points on the ground around the point (x, y) of the screen, `step` pixels apart, that the map shows where they were taken. */
function around(tr: any, x: number, y: number, step: number, n = 20) {
    const out: number[][] = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const px = x + i * step, py = y + j * step, c = tr.unproject(px, py), b = tr.project(c[0], c[1]);
        if (Math.abs(c[1]) < 80 && Math.hypot(b[0] - px, b[1] - py) < 1) out.push(c);
    }
    return out;
}

test('the kept size of the icons follows the tilt, the scale of the symbols and a new image (#5735)', async () => {
    const changes: [string, object, (map: ReturnType<typeof make>) => void][] = [
        ['tilt', {...onMap, 'icon-anchor': 'left'}, ({tr}) => tr.set([0, 10], 5, 90, 60)],
        ['symbolScale', {}, ({tr}) => { tr.symbolScale = 4; }],
        ['image', {}, ({e}) => { e.images.set('a', {width: 128, height: 128, pixelRatio: 1}); e.iconsRev = 1; }],
    ];
    for (const [name, layout, change] of changes) {
        const view = {pitch: 0}, points = around(make([], layout, name === 'tilt' ? {bearing: 90} : view).tr, 400, 300, 10), map = make(points, layout, view);
        await map.query([400, 300, 400, 300]);
        change(map);
        const {ids, lost} = await map.compare([400, 300, 400, 300]);
        assert.deepEqual(lost, [], name);
        assert.ok(ids.length, name);
    }
});

test('a query finds icons with an anchor or an offset from the data, on a map with a roll, on the globe and near high ground (#5735)', async () => {
    const cases: [string, object, Parameters<typeof make>[2], number[], number, object?, object?][] = [
        ['anchor', {'icon-anchor': ['get', 'v']}, {pitch: 0}, [400, 300], 64, {v: 'bottom-right'}],
        ['offset', {'icon-offset': ['get', 'v']}, {pitch: 0}, [400, 300], 32, {v: [150, 0]}, {name: 'a', size: 1, size1: 1, padding: [2, 2, 2, 2], offset: [150, 0]}],
        ['roll', {'icon-offset': [30, 0]}, {pitch: 85, roll: 90}, [780, 300], 8],
        ['roll back', {'icon-offset': [-30, 0]}, {pitch: 85, roll: -90}, [20, 300], 8],
        ['a move on the globe', {}, {pitch: 0, kind: 'globe', zoom: 2, center: [0, 75], paint: {'icon-translate': [60, 0]}}, [400, 590], 8],
        ['terrain', {}, {pitch: 60, kind: 'ridge', zoom: 13}, [400, 500], 64],
        ['terrain without pitch, icons on the ground', {'text-pitch-alignment': 'map', 'icon-offset': [20, 0]}, {pitch: 0, kind: 'ridge', zoom: 14}, [400, 300], 8],
    ];
    for (const [name, layout, view, [x, y], px, properties, icon] of cases) {
        const map = make(around(make([], layout, view).tr, x, y, 10), layout, view, px, properties, icon), {ids, lost} = await map.compare([x, y, x, y]);
        assert.deepEqual(lost, [], name);
        assert.ok(ids.length, name);
    }
});

test('a query of a part of the view finds each icon in it, over the horizon and the edge of the globe (#5735)', async () => {
    for (const view of [{pitch: 75, roll: 20, bearing: 40, zoom: 13, center: [0, 45]}, {pitch: 85, roll: -20, bearing: 40, zoom: 13}, {pitch: 75, bearing: 40, zoom: 13}, {kind: 'globe', zoom: 1, center: [0, 45], bearing: 137}, {kind: 'globe', zoom: 1, center: [30, 70], bearing: 137}, {kind: 'globe', zoom: 3, center: [30, 70], pitch: 75, roll: 20, px: 600}] as const) {
        const {tr} = make([], {}, view as any), points = around(tr, 400, 300, 40).filter(c => { const [x, y] = tr.project(...c); return x >= 0 && x <= 800 && y >= 0 && y <= 600 && !(tr.globeness && globe.hidden(tr, tr.proj.x(...c), tr.proj.y(...c), -0.02)); }), map = make(points, {}, view as any, (view as {px?: number}).px ?? 24);
        const boxes = [[0, 0, 800, 600], [0, 0, 800, 300]];
        for (let x = 0; x < 800; x += 100) for (let y = 0; y < 600; y += 60) boxes.push([x, y, x + 100, y + 60]);
        for (const box of boxes) {
            const {ids} = await map.query(box), lost = points.filter((c, i) => { const [x, y] = tr.project(...c); return x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && !ids.includes(i); });
            assert.equal(lost.length, 0, `${JSON.stringify(view)} in ${box}: ${lost.length} of ${points.length} icons are lost`);
        }
        assert.ok(points.length > 20);
    }
});

test('the reach is larger toward the near side of the ground, also with a roll, and is of the size of the icon without pitch (#5735)', () => {
    /** The reach to the left, up, to the right and down of the center of the view. */
    const reach = (layout: object, view: object, px: number) => { const {e} = make([], layout, view, px), [x0, y0, x1, y1] = part.iconReach.call(e, e.layers[0], [400, 300, 400, 300], 0); return [400 - x0, 300 - y0, x1 - 400, y1 - 300]; };
    const [left, up, right, down] = reach({}, {pitch: 70}, 64), rolled = reach({}, {pitch: 70, roll: 90}, 64), back = reach({}, {pitch: 70, roll: -90}, 64);
    assert.ok(down > up * 1.1 && Math.abs(left - right) < 1, `${[left, up, right, down]}`);
    assert.ok(rolled[2] > rolled[0] * 1.1 && back[0] > back[2] * 1.1, `${rolled} and ${back}`);
    const large = reach({'icon-size': 16, 'text-rotation-alignment': 'map'}, {pitch: 0, bearing: 40}, 64);
    assert.ok(Math.max(...large) < 1024, `${large}`);
});
