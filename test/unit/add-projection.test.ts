// Projections that a page registers with `addProjection`, as in MapLibre GL JS 6 (#1729): a coordinate reference system
// with a converter and a tile grid. The tests use a spherical polar stereographic projection of the north pole, written
// out here, in the tile grid of NASA GIBS for EPSG:3413 (the example pages of MapLibre GL JS use proj4 for the same).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MERCATOR, projectionOf, projections, type ProjectionConverter} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {addProjection, crsLoaded, removeProjection} from '../../src/page/projection-stubs.ts';
import {resolveStyle, tileURL, type SourceInfo} from '../../src/style/resolve.ts';
import {prepareSource} from '../../src/tiles/geojson.ts';
import {fromWorld} from '../../src/tiles/query.ts';
import {crsReady} from '../../src/geo/projection-handler.ts';

const setProjectionHandler = (fn: ((d: string) => ProjectionConverter) | null) => (globalThis as any).setProjectionHandler(fn);
import {projectionName} from '../../src/page/map.ts';

const R = 6378137, L0 = -45 * Math.PI / 180, rad = Math.PI / 180;
const polar: ProjectionConverter = {
    forward: ([lng, lat]) => { const r = 2 * R * Math.tan(Math.PI / 4 - lat * rad / 2), a = lng * rad - L0; return [r * Math.sin(a), -r * Math.cos(a)]; },
    inverse: ([x, y]) => [(Math.atan2(x, -y) + L0) / rad, 90 - 2 * Math.atan(Math.hypot(x, y) / (2 * R)) / rad],
};
const grid = {origin: [-4194304, 4194304], extentAtZoom0: 8388608};
const NAME = 'test:polar';
addProjection({name: NAME, projection: polar, tileMatrixSet: grid, definition: '+proj=stere +lat_0=90'});
// (The projection is made by code that loads on demand at the first call.)
await crsLoaded();
const near = (a: number[], b: number[], eps = 1e-6) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < eps, `${a} is not ${b}`));
const view = () => Object.assign(new Transform(), {width: 800, height: 500, proj: projectionOf(NAME)});

test('addProjection: a registered name is a projection of the style; a mistake throws a message', async () => {
    const P = projectionOf(NAME);
    assert.notEqual(P, MERCATOR);
    assert.equal(P.wraps, false);
    assert.equal(projectionName(NAME), NAME);
    assert.equal(projectionName('EPSG:9999'), 'mercator');
    // (The code that loads on demand checks each call, writes an error for a mistake, and registers nothing then.)
    const error = console.error, said: string[] = [];
    console.error = (m: string) => said.push(m);
    try {
        addProjection({name: 'polar', projection: polar, tileMatrixSet: grid});
        addProjection({name: NAME, projection: polar, tileMatrixSet: grid});
        addProjection({name: 'test:y', projection: {} as ProjectionConverter, tileMatrixSet: grid});
        addProjection({name: 'test:z', projection: polar, tileMatrixSet: {origin: [0, 0], extentAtZoom0: 0}});
        removeProjection('identity');
    } finally { console.error = error; }
    assert.match(said[0], /E1729 addProjection\(\): the name "polar" has no colon/);
    assert.match(said[1], /E11729 addProjection\(\): a projection named "test:polar" is registered already/);
    assert.match(said[2], /E21729 addProjection\(\): the projection "test:y" needs a converter/);
    assert.match(said[3], /E21729 addProjection\(\): the projection "test:z" needs a converter/);
    assert.match(said[4], /E81729 removeProjection\(\): the name "identity" has no colon/);
    assert.equal(projectionOf('test:y'), MERCATOR);
    assert.equal(projectionOf('identity').name, 'identity', 'a built-in projection stays');
    addProjection({name: 'test:x', projection: polar, tileMatrixSet: grid});
    assert.notEqual(projectionOf('test:x'), MERCATOR);
    removeProjection('test:x');
    assert.equal(projectionOf('test:x'), MERCATOR);
});

test('addProjection: world positions are the CRS from the origin of the tile grid, in widths of tile 0/0/0, with y down', () => {
    const P = projectionOf(NAME);
    near([P.x(0, 90), P.y(0, 90)], [0.5, 0.5]);
    const [x, y] = polar.forward([15.63, 78.22]);
    near([P.x(15.63, 78.22), P.y(15.63, 78.22)], [(x + 4194304) / 8388608, (4194304 - y) / 8388608]);
    near([P.lng(P.x(15.63, 78.22), P.y(15.63, 78.22)), P.lat(P.x(15.63, 78.22), P.y(15.63, 78.22))], [15.63, 78.22]);
    near([P.m(0), P.m(70)], [8388608, 8388608]);
});

test('addProjection: the camera projects through the CRS, and stays in the world square of the tile grid', () => {
    const tr = view();
    tr.set([-40, 78], 1.2);
    near([tr.lng, tr.lat], [-40, 78], 1e-9);
    near(tr.project(-40, 78), [400, 250], 1e-6);
    near(tr.unproject(...tr.project(15.63, 78.22) as [number, number]), [15.63, 78.22], 1e-6);
    // (A center far south of the grid moves back inside it, on both axes.)
    tr.set([135, 0], 3);
    const half = 250 / tr.worldSize;
    assert.ok(tr.my <= 1 - half + 1e-9 && tr.mx <= 1 - 400 / tr.worldSize + 1e-9, `${tr.mx} ${tr.my}`);
    near([tr.mx, tr.my], [projectionOf(NAME).x(tr.lng, tr.lat), projectionOf(NAME).y(tr.lng, tr.lat)]);
});

test('addProjection: {bbox} gives the edges of the tile in the tile grid of the CRS, and those of Web Mercator without one', () => {
    const src = {tiles: ['https://example.com/wms?BBOX={bbox}&B3857={bbox-epsg-3857}'], minzoom: 0, maxzoom: 6, tileSize: 512} as SourceInfo;
    assert.equal(tileURL(src, 1, 1, 0, 1, grid), 'https://example.com/wms?BBOX=0,0,4194304,4194304&B3857=0,0,20037508.342789244,20037508.342789244');
    assert.equal(tileURL(src, 1, 1, 0), 'https://example.com/wms?BBOX=0,0,20037508.342789244,20037508.342789244&B3857=0,0,20037508.342789244,20037508.342789244');
});

test('addProjection: a GeoJSON source goes to the tile workers with the definition of the projection, and a worker warns without one', async () => {
    const data = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [15.63, 78.22]}};
    const style = {version: 8, projection: {type: NAME}, sources: {places: {type: 'geojson', data}}, layers: []};
    const r = await resolveStyle(style as any, fetch);
    assert.equal(r.sources.places.options?.projection, NAME);
    assert.deepEqual(r.sources.places.options?.crs, {definition: '+proj=stere +lat_0=90', tileMatrixSet: grid});
    const P = projectionOf(NAME), cut = prepareSource(data, r.sources.places.options);
    near([...cut.features[0].rings[0]], [P.x(15.63, 78.22), P.y(15.63, 78.22)]);
    // (Without a definition, a tile worker cannot make the projection, and says so.)
    const warn = console.warn, said: string[] = [];
    console.warn = (m: string) => said.push(m);
    try { await crsReady('test:bare', {tileMatrixSet: grid}); } finally { console.warn = warn; }
    assert.match(said.join('\n'), /E51729 GeoJSON sources in the projection "test:bare" are drawn in the wrong place: the projection has no "definition"/);
});

test('addProjection: a tile worker makes the projection from its definition with the projection handler', async () => {
    const tms = {origin: [-1, 1], extentAtZoom0: 2}, made: string[] = [];
    setProjectionHandler(d => { made.push(d); return polar; });
    try {
        await crsReady('test:worker', {definition: 'polar', tileMatrixSet: tms});
        await crsReady('test:worker', {definition: 'polar', tileMatrixSet: tms});
        assert.deepEqual(made, ['polar'], 'once for one definition');
        const P = projectionOf('test:worker');
        assert.deepEqual(P.c, {definition: 'polar', tileMatrixSet: tms});
        near([P.x(0, 90), P.y(0, 90)], [0.5, 0.5]);
    } finally { setProjectionHandler(null); projections.delete('test:worker'); }
});

test('addProjection: the geometry of a query in world positions comes back in lng/lat', () => {
    const P = projectionOf(NAME), a = [P.x(15.63, 78.22), P.y(15.63, 78.22)], b = [P.x(-51.72, 64.18), P.y(-51.72, 64.18)];
    const [point, line] = fromWorld(P, [
        {source: 's', properties: {}, type: 'Point', geometry: {type: 'Point', coordinates: a}},
        {source: 's', properties: {}, type: 'LineString', geometry: {type: 'LineString', coordinates: [a, b]}},
    ] as any);
    near(point.geometry!.coordinates as number[], [15.63, 78.22]);
    near((line.geometry!.coordinates as number[][]).flat(), [15.63, 78.22, -51.72, 64.18]);
});
