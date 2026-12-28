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
function make(points: number[][], layout: object, view: {center?: number[]; zoom?: number; bearing?: number; pitch?: number; kind?: 'globe' | 'terrain'; paint?: object}, px = 32) {
    const tr: any = new Transform(), {center = [0, 10], zoom = 5, bearing = 0, pitch = 60, kind, paint = {}} = view;
    tr.width = 800; tr.height = 600; tr.maxPitch = 85;
    if (kind === 'globe') { tr.globe = globe; tr.globeStops = [0, 1]; }
    tr.set(center, zoom, bearing, pitch);
    if (kind === 'terrain') { tr.heightAt = () => 1500; tr.groundRange = [0, 3000]; tr.elevation = 1500; }
    const data = prepareGeoJSON({type: 'FeatureCollection', features: points.map((coordinates, id) => ({type: 'Feature', id, properties: {}, geometry: {type: 'Point', coordinates}}))} as any);
    const asked = {tiles: 0, features: 0}, e: any = Object.assign(Object.create(Engine.prototype), {
        tr, layers: [compileLayer({id: 'i', type: 'symbol', source: 'g', layout: {'icon-image': 'a', 'icon-allow-overlap': true, ...layout}, paint} as any)],
        style: {sources: {g: {type: 'geojson', minzoom: 0, maxzoom: 18, tileSize: 512, tiles: ['geojson://g/{z}/{x}/{y}']}}}, labels: new Map(), lod: {}, states: {f: {}}, most: new WeakMap(), reaches: new Map(), geoHome: () => 0,
        tiles: new Map([['g|0/0/0', {gl: {icons: {i: {src: {names: ['a']}}}, labels: {}}}]]), images: new Map([['a', {width: px, height: px, pixelRatio: 1}]]),
        backends: [{query: async (_url: string, q: any) => { const found = part.queryTile(sliceGeoJSON(data, q.z, q.x, q.y), q); asked.tiles++; asked.features += found.length; return found; }}],
    });
    /** `radius` is the least reach of the question: a large one asks for all the ground around it, and finds the same icons. */
    const query = async (box: number[], radius = 0) => {
        asked.tiles = asked.features = 0;
        const found = await part.queryRendered.call(e, {type: 'queryRendered', id: 1, box, sets: [{layer: 'i', source: 'g', radius}]} as any, part);
        return {...asked, ids: found.map(f => f.id as number).sort((a, b) => a - b).join()};
    };
    return {tr, query};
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
            const {ids} = await map.query([x, y, x, y]), all = await map.query([x, y, x, y], 700);
            assert.equal(ids, all.ids, JSON.stringify({view, layout, paint, x, y, change}));
            if (ids) hits++;
        }
    }
    assert.ok(hits > 200, `${hits} of 252 questions find an icon`);
});
