// A tile that the globe shows past its own level has the symbol layers that start up to that zoom (`shown` of `buildTile`), and
// no other layer (#5393).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildTile} from '../../src/tiles/tile.ts';
import {compileLayer} from '../../src/style/style.ts';

const point = {type: 1, properties: {}, geometry: (_: number, xy: number[], ends: number[]) => { xy.push(100, 100); ends.push(1); }};
const names = (shown: number | undefined, overscaled: number | false = false) => {
    const layers = [...[1, 2, 2.5, 3, 6].map(minzoom => ({id: `s${minzoom}`, type: 'symbol', source: 's', 'source-layer': 'l', minzoom, layout: {'text-field': 'a'}})),
        {id: 'circle', type: 'circle', source: 's', 'source-layer': 'l', minzoom: 2}].map(l => compileLayer(l as never)!);
    const {labels, layers: batches} = buildTile({l: {features: [point]}} as never, 1, layers, overscaled, undefined, undefined, undefined, undefined, undefined, undefined, shown);
    return [...Object.keys(labels).filter(id => labels[id].length), ...Object.keys(batches)].sort().join();
};

test('a tile of level 1 has the symbol layers of its own level', () => assert.equal(names(undefined), 's1'));
test('a tile of level 1 that is shown at zoom 2 also has those that start between 2 and 3', () => assert.equal(names(2), 's1,s2,s2.5'));
test('a tile of the deepest level of its source has the layers that show near the zoom of the map, as before', () => assert.equal(names(undefined, 1), 'circle,s1,s2,s2.5'));
