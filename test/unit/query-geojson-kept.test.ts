// A question about a tile of a GeoJSON source reads the tile that the tile worker cut for the question before it (#5383). The
// answers are those of a new cut, and new data gives a new tile.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TileBuilder} from '../../src/tiles/tiles.ts';
import {setPartLoader} from '../../src/engine/parts.ts';
import type {TileQuery} from '../../src/tiles/query.ts';

let cuts = 0;
setPartLoader(async name => {
    if (name === 'query') return import('../../src/engine/engine-query.ts');
    const g = await import('../../src/tiles/geojson.ts');
    return {...g, sliceGeoJSON: (...a: Parameters<typeof g.sliceGeoJSON>) => (cuts++, g.sliceGeoJSON(...a))};
});
let seed = 5;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const at = (): [number, number] => [rnd() * 200 - 100, rnd() * 120 - 60];
const data = (n: number, name: string) => ({type: 'FeatureCollection', features: Array.from({length: n}, (_, i) => {
    const [x, y] = at(), coordinates = [[x, y], [x + 9, y], [x + 9, y + 9], [x, y]];
    return {type: 'Feature', ...i % 5 ? {id: i} : {}, properties: {name, i, ...i % 3 ? {} : {third: null}},
        geometry: [{type: 'Point', coordinates: [x, y]}, {type: 'MultiPoint', coordinates}, {type: 'LineString', coordinates}, {type: 'Polygon', coordinates: [coordinates]}][i % 4]};
})});
const sets = [{layer: 'dots', radius: 40, kind: 'circle'}, {layer: 'lines', radius: 20, ring: true}, {layer: 'areas', radius: 0, kind: 'fill'}, {layer: 'names', radius: 0, at: [1, 7, 30]}] as TileQuery['sets'];
const ask = (box: [number, number, number, number]): TileQuery => ({source: 's', z: 0, x: 0, y: 0, px: 0, py: 0, radius: 0, box, sets, geometry: true});
const URL0 = 'geojson://s/0/0/0', ALL: [number, number, number, number] = [-100, -100, 4200, 4200];

test('a question reads the GeoJSON tile of the question before it, with the same answer, until the source gets new data', async () => {
    const kept = new TileBuilder(), first = data(400, 'first');
    await kept.setGeoJSON('s', first);
    for (let i = 0; i < 40; i++) {
        const x = rnd() * 4000, y = rnd() * 4000, r = rnd() * 900, q = ask(i ? [x, y, x + r, y + r] : ALL), before = cuts, fresh = new TileBuilder();
        const a = await kept.query(URL0, q);
        assert.equal(cuts - before, i ? 0 : 1);
        await fresh.setGeoJSON('s', first);
        assert.deepStrictEqual(a, await fresh.query(URL0, q));
    }
    await kept.setGeoJSON('s', data(50, 'second'));
    const found = await kept.query(URL0, ask(ALL));
    assert.ok(found.length && found.every(f => f.properties.name === 'second'));
});
