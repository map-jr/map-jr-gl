// The data of a GeoJSON source goes to one tile worker, which also builds the tiles of the source and answers its
// queries (#962). Before, each update went to every tile worker, and each one parsed and indexed the same data.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine/engine.ts';
import {queryFeatures} from '../../src/engine/engine-query.ts';

const data = {type: 'FeatureCollection', features: [{type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [10, 20]}}]};

function engine() {
    const log: [number, string, string][] = [];
    const backends = [0, 1, 2, 3].map(i => ({
        setGeoJSON: (source: string) => { log.push([i, 'data', source]); return Promise.resolve(); },
        load: (req: any) => { log.push([i, 'load', req.source]); return new Promise(() => {}); },
        query: (_url: string, q: any) => { log.push([i, 'query', q.source]); return Promise.resolve([]); },
        cancel() {}, need() {},
    }));
    const tr = {proj: {name: 'mercator', x: (lng: number) => (lng + 180) / 360, y: () => 0.4}, zoom: 3, project: () => [0, 0]};
    const e: any = Object.assign(Object.create(Engine.prototype), {
        backends, tr, tiles: new Map(), nextBackend: 0, nextReq: 1, tilesVersion: 0, frameNo: 1, dpr: 1, seq: 0,
        geoHomes: new Map(), stateLog: new Map(), sourceSigs: new Map(), zoomBuilt: new Set(), highBuilt: new Set(),
        style: {sources: {
            v: {type: 'vector', tiles: ['https://tiles.test/{z}/{x}/{y}.pbf'], minzoom: 0, maxzoom: 14},
            a: {type: 'geojson', tiles: ['geojson://a/{z}/{x}/{y}'], minzoom: 0, maxzoom: 18},
            b: {type: 'geojson', tiles: ['geojson://b/{z}/{x}/{y}'], minzoom: 0, maxzoom: 18},
        }, layers: []},
        repaint() {}, invalidate() {}, emit() {}, tapTile() {}, upload() {},
    });
    const tile = (source: string, z: number, x: number, y: number) => e.request(source, {z, x, y, w: 0, key: `${z}/${x}/${y}`}, `${source}|${z}/${x}/${y}`);
    return {e, log, tile};
}

test('each update of a GeoJSON source goes to one tile worker, which builds and answers for its tiles', async () => {
    const {e, log, tile} = engine();
    tile('v', 3, 1, 1);
    for (let i = 0; i < 3; i++) e.command({type: 'geojson', source: 'a', data});
    e.command({type: 'geojson', source: 'b', data});
    tile('v', 3, 2, 1);
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tile('a', 1, x, y);
    tile('b', 1, 0, 0);
    // (A query of a tile that the map has not loaded, at another zoom.)
    await queryFeatures.call(e, {type: 'query', id: 1, lng: 10, lat: 20, zoom: 9, radius: 3, sources: ['a', 'b']} as any);

    const of = (source: string, kind: string) => log.filter(([, k, s]) => s === source && k === kind).map(([i]) => i);
    assert.equal(of('a', 'data').length, 3, 'one tile worker indexes each update of "a"');
    const homeA = of('a', 'data')[0], homeB = of('b', 'data')[0];
    assert.deepEqual(of('a', 'data'), [homeA, homeA, homeA], 'the updates of "a" go to the same tile worker');
    assert.deepEqual(of('a', 'load'), [homeA, homeA, homeA, homeA], 'that tile worker builds the tiles of "a"');
    assert.deepEqual(of('a', 'query'), [homeA], 'that tile worker answers a query of a tile of "a" that is not loaded');
    assert.deepEqual([of('b', 'data'), of('b', 'load'), of('b', 'query')], [[homeB], [homeB], [homeB]]);
    assert.notEqual(homeA, homeB, 'two GeoJSON sources take turns');
    assert.notEqual(of('v', 'load')[0], of('v', 'load')[1], 'the tiles of a vector source still take turns');
});
