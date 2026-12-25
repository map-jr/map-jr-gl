// A query of a fill-extrusion layer finds a building where it is drawn: on its roof and on its walls, and not on the
// ground that it hides (#5236).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import * as globe from '../../src/geo/globe.ts';
import {of} from '../../src/geo/reproject.ts';
import {queryGeoJSON} from '../../src/compat/sync-query.ts';
import {meets, queryTile, type QuerySet, type TileQuery} from '../../src/tiles/query.ts';
import {queryRendered} from '../../src/engine/engine-query.ts';
import {compileLayer} from '../../src/style/style.ts';
import {prepareSource, sliceGeoJSON} from '../../src/tiles/geojson.ts';

const LAT = 52.37, LNG = 4.9;
/** A square building with sides of `size` degrees of latitude around a place `x`, `y` of those sizes from the center. */
const house = (name: string, x: number, y: number, height: number, base = 0, size = 0.0004, id?: number) => {
    const k = 1 / Math.cos(LAT * Math.PI / 180), at = (a: number, b: number) => [LNG + (x + a) * size * k, LAT + (y + b) * size];
    return {type: 'Feature', id, properties: {name, height, base}, geometry: {type: 'Polygon', coordinates: [[at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5), at(-0.5, -0.5)]]}};
};
const camera = (pitch = 60, bearing = 0, zoom = 16) => {
    const tr = new Transform();
    tr.width = 800; tr.height = 600; tr.maxPitch = 85; tr.set([LNG, LAT], zoom, bearing, pitch);
    return tr;
};
const set = (more: Partial<QuerySet> = {}): QuerySet => ({layer: 'b', radius: 0, kind: 'fill-extrusion', size: {a: ['get', 'height'], b: ['get', 'base'], zoom: 16}, ...more});
const ask = (tr: Transform, features: object[], box: number[], more?: Partial<QuerySet>, states?: Record<string, Record<string, unknown>>) =>
    queryGeoJSON('s', {data: {type: 'FeatureCollection', features}}, tr, box.length === 2 ? [...box, ...box] : box, [set(more)], states).map(f => f.properties.name);
/** The screen position of a place `x`, `y` (as in `house`) that is `h` m high. */
const on = (tr: Transform, x: number, y: number, h: number, size = 0.0004) => {
    const lng = LNG + x * size / Math.cos(LAT * Math.PI / 180), lat = LAT + y * size, n = 4096;
    return tr.projectTile({z: 0, x: 0, y: 0, w: 0, key: ''}, tr.proj.x(lng, lat) * n, tr.proj.y(lng, lat) * n, h).slice(0, 2);
};

test('a building is found on its roof and its walls, and not on the ground behind it', () => {
    for (const bearing of [0, 40, 200]) for (const roll of [0, 15]) {
        const tr = camera(60, bearing), tower = house('tower', 0, 0, 100);
        tr.roll = roll;
        assert.deepEqual(ask(tr, [tower], on(tr, 0, 0, 100)), ['tower'], 'the roof');
        const wall = bearing === 200 ? [0, 0.5] : [0, -0.5];
        assert.deepEqual(ask(tr, [tower], on(tr, wall[0], wall[1], 50)), ['tower'], 'a wall');
        const [x, y] = on(tr, 0, 0, 112);
        assert.deepEqual(ask(tr, [tower], [x, y - 60]), [], 'above the roof');
    }
});

test('a building with a base is not found under it', () => {
    const tr = camera(), bridge = house('bridge', 0, 0, 100, 80);
    assert.deepEqual(ask(tr, [bridge], on(tr, 0, -0.5, 90)), ['bridge']);
    assert.deepEqual(ask(tr, [bridge], on(tr, 0, -0.5, 10)), []);
});

test('at a pitch of 0 a tall building away from the center leans outward', () => {
    const tr = camera(0), tower = house('tower', 3, 0, 150);
    assert.deepEqual(ask(tr, [tower], on(tr, 3.5, 0, 140)), ['tower']);
    assert.deepEqual(ask(tr, [house('low', 3, 0, 0)], on(tr, 3.5, 0, 140)), []);
});

test('the nearest building comes first, at a point and in a box', () => {
    const tr = camera(), row = [house('front', 0, -2, 100), house('back', 0, 0, 100), house('middle', 0, -1, 100)], p = on(tr, 0, -2.5, 90);
    const found = ask(tr, row, p);
    assert.equal(found[0], 'front');
    assert.deepEqual(ask(tr, row, [p[0] - 5, 100, p[0] + 5, 500]), ['front', 'middle', 'back']);
});

test('a building in another tile than the ground under the pointer is found', () => {
    // (Ground 700 m behind a tower of 300 m, at a high zoom, is several tiles away.)
    const tr = camera(70, 0, 17), tower = house('tower', 0, 0, 300), p = on(tr, 0, 0, 200);
    assert.deepEqual(ask(tr, [tower], p), ['tower']);
});

test('a tower above the horizon is found', () => {
    const tr = camera(80), tower = house('tower', 4, 25, 80), p = on(tr, 4, 25, 74);
    assert.ok(p[1] < tr.cy - tr.horizon() && p[1] > 0, String(p));
    assert.deepEqual(ask(tr, [tower], p), ['tower']);
});

test('a building that goes behind the camera is found, and one behind the camera is not', () => {
    const tr = camera(60, 0, 18);
    assert.deepEqual(ask(tr, [house('hall', 0, -3, 5, 0, 0.002)], [400, 590]), []);
    assert.deepEqual(ask(tr, [house('hall', 0, 0, 5, 0, 0.01)], [400, 590]), ['hall']);
    assert.deepEqual(ask(tr, [house('hall', 0, -3, 500, 0, 0.002)], [0, 0, 800, 600]), []);
});

test('fill-extrusion-translate moves the building that is found', () => {
    const tr = camera(), tower = house('tower', 0, 0, 100), [x, y] = on(tr, 0, 0, 100);
    assert.deepEqual(ask(tr, [tower], [x, y], {translate: [200, 0]}), []);
    assert.deepEqual(ask(tr, [tower], [x + 200 * tr.perspectiveAt(tr.mx, tr.my), y], {translate: [200, 0]}), ['tower']);
});

test('the height can come from feature state', () => {
    const tr = camera(), size = {a: ['coalesce', ['feature-state', 'h'], 0], b: 0, zoom: 16}, tower = house('tower', 0, 0, 0, 0, 0.0004, 7), p = on(tr, 0, 0, 100);
    assert.deepEqual(ask(tr, [tower], p, {size}), []);
    assert.deepEqual(ask(tr, [tower], p, {size}, {'|7': {h: 100}}), ['tower']);
});

test('a line has walls, and the space over it is not found below its top', () => {
    const tr = camera(), ring = house('fence', 0, 0, 100).geometry.coordinates[0], fence = {type: 'Feature', properties: {name: 'fence', height: 100, base: 0}, geometry: {type: 'LineString', coordinates: ring.slice(0, 2)}};
    assert.deepEqual(ask(tr, [fence], on(tr, 0, -0.5, 50)), ['fence']);
    assert.deepEqual(ask(tr, [fence], on(tr, 0, 0.5, 100)), []);
});

test('on 3D terrain a building stands on the ground at its middle', () => {
    const tr = camera(), tower = house('tower', 0, 0, 50);
    tr.heightAt = () => 200; tr.elevation = 0; tr.groundRange = [0, 200];
    assert.deepEqual(ask(tr, [tower], on(tr, 0, 0, 250)), ['tower']);
    assert.deepEqual(ask(tr, [tower], on(tr, 0, 0, 50)), []);
});

test('on the globe and in a flat projection a building is found where it is drawn', () => {
    for (const [name, G] of [['globe', globe], ['equal-earth', of('equal-earth')]] as const) {
        // (A country as a building of 300 km, seen from the side.)
        const tr = camera(50, 0, 4), land = house('land', 0, 0, 3e5, 0, 4), at = (h: number) => on(tr, 0, 0, h, 4);
        tr.globe = G as typeof tr.globe; tr.globeStops = [22, 1];
        assert.equal(tr.globeness, 1);
        const size = {a: ['get', 'height'], b: 0, zoom: 4};
        assert.deepEqual(ask(tr, [land], at(3e5), {size}), ['land'], name);
        assert.deepEqual(ask(tr, [land], [at(3e5)[0], at(3e5)[1] - 150], {size}), [], name);
        assert.deepEqual(ask(tr, [land], [0, 0, 800, 600], {size}), ['land'], name);
    }
    // (A building on the far side of the globe is not found.)
    const tr = camera(0, 0, 1);
    tr.globe = globe as unknown as typeof tr.globe; tr.globeStops = [22, 1];
    const far = {type: 'Feature', properties: {name: 'far', height: 1000, base: 0}, geometry: {type: 'Polygon', coordinates: [[[-178, -50], [-172, -50], [-172, -46], [-178, -46], [-178, -50]]]}};
    assert.deepEqual(ask(tr, [far], [0, 0, 800, 600], {size: {a: 1000, b: 0, zoom: 1}}), []);
});

test('meets() finds the rectangles that a convex hull touches', () => {
    const line = [[0, 0], [10, 10]];
    assert.equal(meets(line, [4, 4, 6, 6]), true);
    assert.equal(meets(line, [6, 1, 9, 4]), false);
    assert.equal(meets([[0, 0], [10, 0], [10, 10]], [6, 1, 9, 4]), true);
    assert.equal(meets([[5, 5]], [4, 4, 6, 6]), true);
    assert.equal(meets([[5, 5]], [Infinity, Infinity, -Infinity, -Infinity]), false);
});

/** An engine with one GeoJSON source `s` that answers `queryRendered`; `asked` gets the question for each tile. The tiles were built for the zoom `band`. */
const engine = (tr: Transform, features: object[], layers: object[], asked: TileQuery[], band?: number) => {
    const data = prepareSource({type: 'FeatureCollection', features}, {}, 18), compiled = layers.map(l => compileLayer(l as never)!);
    return {
        tr, layers: compiled, tiles: {get: () => band && {band}, values: () => []}, backends: [{query: async (_: string, q: TileQuery) => { asked.push(q); return queryTile(sliceGeoJSON(data, q.z, q.x, q.y), q); }}],
        nextBackend: 0, geoHome: () => 0, buildZoom: (_: string, t: {z: number}) => t.z, dpr: 1, lod: {}, most: new WeakMap(), states: {f: {}}, labels: new Map(),
        style: {sources: {s: {type: 'geojson', minzoom: 0, maxzoom: 18, tileSize: 512, tiles: ['geojson://s/{z}/{x}/{y}']}}},
    };
};
const extrusion = (id: string, height: unknown) => ({id, type: 'fill-extrusion', source: 's', paint: {'fill-extrusion-height': height}});
const askEngine = async (e: object, box: number[], layers: ReturnType<typeof extrusion>[]) =>
    (await queryRendered.call(e, {type: 'queryRendered', id: 1, box: box.length === 2 ? [...box, ...box] : box, geometry: true, sets: layers.map(l => ({...set({layer: l.id, size: {a: l.paint['fill-extrusion-height'], b: 0, zoom: 16}}), source: 's'}))} as never)).map(f => f.layer + ':' + f.properties.name);

test('at a high pitch a rectangle that reaches the horizon finds each low building in it', async () => {
    for (const pitch of [0, 60, 69, 70, 75, 80, 85]) for (const roll of [0, 20]) {
        const tr = camera(pitch, 0), town = [], layers = [extrusion('b', ['get', 'height'])];
        tr.roll = roll;
        for (let x = -12; x <= 12; x += 3) for (let y = -4; y <= 80; y += 4) town.push(house(`${x},${y}`, x, y, 10));
        // (The whole map, a rectangle that crosses the horizon, and one that ends just below it.)
        const top = tr.cy - tr.horizon();
        for (const box of [[0, 0, 800, 600], [300, Math.max(0, top - 60), 500, Math.max(60, top + 60)], [300, Math.max(0, top + 4), 500, Math.max(60, top + 70)]]) {
            const drawn = town.filter(h => {
                const [x, y] = h.properties.name.split(',').map(Number), c = tr.view((h.geometry.coordinates[0][0][0] - LNG) * tr.worldSize / 360, -y * 0.0004 / Math.cos(LAT * Math.PI / 180) * tr.worldSize / 360, 0), p = on(tr, x, y, 10);
                return c[2] > 0 && c[2] < 6.6 * tr.cameraDistance && p[0] > box[0] && p[0] < box[2] && p[1] > box[1] && p[1] < box[3];
            }).map(h => h.properties.name);
            const once = new Set(ask(tr, town, box)), found = new Set((await askEngine(engine(tr, town, layers, []), box, layers)).map(n => n.slice(2)));
            if (box[2] === 800) assert.ok(drawn.length, 'the test has buildings in view');
            for (const [name, set] of [['at once', once], ['the engine', found]] as const) assert.deepEqual(drawn.filter(n => !set.has(n)), [], `${name}, pitch ${pitch}, roll ${roll}, ${box}`);
        }
    }
});

test('a height that depends on the zoom and the feature is that of the zoom of the map, and in an awaited query that of the tile as it is drawn (#5259)', async () => {
    const height = ['interpolate', ['linear'], ['zoom'], 15, 0, 16, ['get', 'height']], layers = [extrusion('b', height)], tr = camera(60, 0, 15.9), tower = house('tower', 0, 0, 100), size = {a: height, b: 0, zoom: 15.9};
    const roof = on(tr, 0, 0, 90), ground = on(tr, 0, 0, 0);
    assert.deepEqual(ask(tr, [tower], roof, {size}), ['tower']);
    assert.deepEqual(ask(tr, [tower], ground, {size}), ['tower']);
    // (A tile that is not built for the new zoom yet.)
    assert.deepEqual(await askEngine(engine(tr, [tower], layers, [], 15), roof, layers), []);
    assert.deepEqual(await askEngine(engine(tr, [tower], layers, [], 15), ground, layers), ['b:tower']);
    // (A tile that is built for the zoom of the map, as each is once the zoom has been still for a moment.)
    assert.deepEqual(await askEngine(engine(tr, [tower], layers, [], 15.9), roof, layers), ['b:tower']);
    // (The shader reads a height that is the same for each feature at the zoom of the map.)
    const same = [extrusion('b', ['interpolate', ['linear'], ['zoom'], 15, 0, 16, 100])];
    assert.deepEqual(await askEngine(engine(tr, [tower], same, [], 15), roof, same), ['b:tower']);
});

test('the layers of a source ask each tile together', async () => {
    const tr = camera(), asked: TileQuery[] = [], layers = ['a', 'b', 'c'].map(id => extrusion(id, ['get', 'height']));
    const found = await askEngine(engine(tr, [house('tower', 0, 0, 100)], layers, asked), on(tr, 0, 0, 100), layers);
    assert.deepEqual(found.sort(), ['a:tower', 'b:tower', 'c:tower']);
    assert.equal(asked.length, new Set(asked.map(q => `${q.z}/${q.x}/${q.y}`)).size);
});

test('at once, a second question reads the heights of the buildings near it only', () => {
    let reads = 0;
    const tr = camera(), town = Array.from({length: 400}, (_, i) => { const h = house(`${i}`, i % 20 * 3 - 30, Math.floor(i / 20) * 3 - 30, 20); Object.defineProperty(h.properties, 'height', {enumerable: true, get: () => (reads++, 20)}); return h; });
    const data = {type: 'FeatureCollection', features: town}, again = () => queryGeoJSON('s', {data}, tr, [400, 300, 400, 300], [set()]);
    again();
    reads = 0;
    again();
    assert.ok(reads < 100, `${reads} reads`);
});

test('without copies of the world, a building past the edge of the world is not found at once', () => {
    const tr = camera(60, 90), at = (lng: number) => ({type: 'Feature', properties: {name: 'east', height: 100, base: 0}, geometry: {type: 'Polygon', coordinates: [[[lng, LAT], [lng + 0.002, LAT], [lng + 0.002, LAT + 0.001], [lng, LAT + 0.001], [lng, LAT]]]}});
    for (const copies of [true, false]) {
        tr.worldCopies = copies;
        tr.lng = 179.999;
        assert.deepEqual(ask(tr, [at(-179.999)], [0, 0, 800, 600]), copies ? ['east'] : []);
    }
});
