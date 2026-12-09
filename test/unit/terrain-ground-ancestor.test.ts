// Unit test for #3555: with 3D terrain, the picture of a ground tile draws the nearest ancestor of an image tile
// (raster, hillshade) that the server does not have (404), as the frame without terrain and MapLibre GL JS do. Before,
// the picture requested only the tiles of the view, so a missing tile showed the background (the far band of
// terrain/fog, where 7/76/52 stands in for 8/153/104, 9/306/208 and 10/612/416).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {groundSources} from '../../src/engine/terrain.ts';

const missing = () => ({state: 'error', missing: true, used: 0, rev: 0});

function engine() {
    const requested: string[] = [];
    const e: any = {
        style: {sources: {hs: {type: 'raster-dem', tileSize: 256, minzoom: 0, maxzoom: 14}}},
        layers: [{source: 'hs', type: 'hillshade', visible: true, minzoom: 0, maxzoom: 24}],
        styleVersion: 1, frameNo: 1, tilesVersion: 1,
        viewCover: () => [{z: 10, x: 612, y: 416, w: 0, key: '10/612/416'}],
        tiles: new Map<string, any>([['hs|10/612/416', missing()], ['hs|9/306/208', missing()], ['hs|8/153/104', missing()]]),
        request(source: string, id: {key: string}, key: string) { requested.push(id.key); this.tiles.set(key, {state: 'loading', used: 0, rev: 0}); },
        refresh() {},
    };
    return {e, requested};
}

const ground = {z: 10, x: 612, y: 416, w: 0, key: '10/612/416'};

test('a ground picture requests the nearest ancestor of a missing image tile and draws it in its place', () => {
    const {e, requested} = engine();
    const first = groundSources.call(e, ground, 10, 's');
    assert.deepEqual(requested, ['7/76/52']);
    assert.equal(first.complete, false);
    assert.ok(first.keys.includes('hs|7/76/52'));
    e.tiles.set('hs|7/76/52', {state: 'ok', gl: {name: 'ancestor'}, used: 0, rev: 1});
    const next = groundSources.call(e, ground, 10, 's');
    assert.equal(next.complete, true);
    const items = next.items.get('hs')!;
    assert.equal(items.length, 1);
    assert.equal(items[0].id.key, '7/76/52');
    assert.equal((items[0].tile as any).name, 'ancestor');
});
