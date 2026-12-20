// The built-in projection `identity` of MapLibre GL JS 6 (#1729): x is the longitude and y the latitude, tile 0/0/0
// spans -90..90 on both axes, its units count as meters, and the world does not repeat. Each map has its own projection.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDENTITY, MERCATOR, projectionOf} from '../../src/geo/geo.ts';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {prepareSource, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {resolveStyle} from '../../src/style/resolve.ts';
import {queryGeoJSON} from '../../src/compat/sync-query.ts';

const view = (proj = MERCATOR) => Object.assign(new Transform(), {width: 512, height: 512, proj});
const near = (a: number[], b: number[]) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} is not ${b}`));

test('identity: tile 1/1/0 spans lng 0..90 and lat 0..90, and fills a 512 px view at zoom 1 centered on 45,45', () => {
    const tr = view(IDENTITY);
    tr.set([45, 45], 1);
    near([tr.lng, tr.lat, tr.zoom], [45, 45, 1]);
    near(tr.project(0, 0), [0, 512]);
    near(tr.project(90, 90), [512, 0]);
    near(tr.unproject(256, 128), [45, 67.5]);
    near(tr.tileMatrix({z: 1, x: 1, y: 0, w: 0, key: ''}).slice(4), [0, 0]);
});

test('identity: the center reaches past the latitudes of Mercator, and the world has no copies', () => {
    const tr = view(IDENTITY);
    tr.set([-56.667, 85.583], 11);
    near([tr.lng, tr.lat], [-56.667, 85.583]);
    assert.equal(tr.copies, false);
    assert.ok(tr.tileCover(0, 2).every(t => t.w === 0));
    const merc = view();
    merc.set([-56.667, 85.583], 11);
    assert.ok(merc.lat < 85.06, 'Mercator keeps its limit');
});

test('identity: a view larger than the world square keeps its zoom, and only the center stays inside the square (#2796)', () => {
    // As MapLibre's constrainToWorldSquare: the 512 px world at zoom 0 is narrower than an 800 px view, and less tall than 600 px.
    const tr = Object.assign(new Transform(), {width: 800, height: 600, proj: IDENTITY});
    tr.set([0, 0], 0);
    near([tr.lng, tr.lat, tr.zoom], [0, 0, 0]);
    near(tr.project(-90, 90), [144, 44]);
    tr.set([120, -100], -1);
    near([tr.lng, tr.lat, tr.zoom], [90, -90, -1]);
    const merc = Object.assign(new Transform(), {width: 800, height: 600});
    merc.set([0, 0], 0);
    assert.ok(merc.zoom > 0.2, 'Mercator keeps the world as tall as the view');
});

test('identity: meters count as world units, 180 to the world at zoom 0', () => {
    const tr = view(IDENTITY);
    tr.set([10, 60], 0);
    near([tr.pixelsPerMetre], [512 / 180]);
    const merc = view();
    merc.set([10, 60], 0);
    assert.ok(merc.pixelsPerMetre < 1e-4);
});

test('identity: two maps on one page keep their own projection', () => {
    const a = view(IDENTITY), b = view();
    a.set([45, 45], 1); b.set([45, 45], 1);
    assert.notDeepEqual(a.project(0, 0), b.project(0, 0));
    assert.equal(projectionOf('identity'), IDENTITY);
    assert.equal(projectionOf('globe'), MERCATOR);
    assert.equal(projectionOf(undefined), MERCATOR);
});

test('identity: a GeoJSON source is cut in the identity grid, and a point east of the world square is not drawn', async () => {
    const data = {type: 'FeatureCollection', features: [[-30, -30], [150, 30]].map(coordinates => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates}}))};
    const style = await resolveStyle({version: 8, projection: {type: 'identity'}, sources: {g: {type: 'geojson', data}}, layers: []} as any);
    const options = (style.sources.g as any).options;
    assert.equal(options?.projection, 'identity');
    const points = (o: object) => Object.values(sliceGeoJSON(prepareSource(data, o), 0, 0, 0)).flatMap(l => l.features).map(f => { const c: number[] = []; f.geometry(4096, c, []); return c; });
    // (-30, -30) is a third of the way from the west edge and two thirds of the way down, in halves of a tile unit (#4579).
    assert.deepEqual(points(options), [[4096 / 3, 4096 * 2 / 3].map(t => Math.round(t * 2) / 2)]);
    assert.equal(points({}).length, 2, 'in Mercator both points are in the world tile');
});

test('identity: the synchronous GeoJSON query of the compat entry cuts and answers in the projection of the map', () => {
    const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [40, 10]}}]};
    const query = (tr: Transform) => { const [x, y] = tr.project(40, 10); return queryGeoJSON('g', {data}, tr, [x - 5, y - 5, x + 5, y + 5], [{layer: 'l', radius: 0}]); };
    const merc = view();
    merc.set([40, 10], 4);
    assert.equal(query(merc).length, 1, 'Mercator');
    // (The same data object on an identity map: the features prepared for the Mercator map are not reused.)
    const tr = view(IDENTITY);
    tr.set([40, 10], 4);
    const found = query(tr);
    assert.equal(found.length, 1);
    const [lng, lat] = (found[0].geometry as any).coordinates;
    assert.ok(Math.abs(lng - 40) < 0.01 && Math.abs(lat - 10) < 0.01, `${lng},${lat} is not 40,10`);
});
