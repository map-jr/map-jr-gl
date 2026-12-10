// A tile of the deepest level of a source with a composite fill-extrusion paint is built for the zoom of the map
// (`buildZoom` in the engine). Its labels are the labels of a tile of the same source built for the whole zoom below,
// and only their size follows the zoom of the map (#2985).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {sizeT} from '../../src/style/expr.ts';

const bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));
const layer = compileLayer({id: 'road-name', type: 'symbol', source: 's', 'source-layer': 'transportation_name', minzoom: 13,
    // (A filter and a layout property of the zoom that change between 15 and 15.3, and a size of the zoom and of the feature.)
    filter: ['any', ['>=', ['zoom'], 15.2], ['==', ['%', ['length', ['coalesce', ['get', 'name'], '']], 2], 0]],
    layout: {'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-letter-spacing': ['step', ['zoom'], 0, 15.2, 0.3],
        'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10, 18, ['case', ['has', 'name:en'], 16, 14]]}} as never)!;

/** The labels of the tile 14/4823/6160 built for the zoom `z`: each label without its sizes, and its size at the zoom `at`. */
function labels(z: number, at: number) {
    const tile = buildTile(bytes, 14, [layer], z, undefined, undefined, true, 22), t = sizeT(layer.p.size, tile.z!, at);
    return tile.labels['road-name'].map(l => {
        const o: Record<string, unknown> = {};
        for (const k in l) if (k !== 'size0' && k !== 'size1') o[k] = (l as any)[k];
        return {...o, size: +(l.size0 + (l.size1 - l.size0) * t).toFixed(9)};
    });
}

test('the labels of a tile built for zoom 15.3 are those of the tile built for zoom 15, with the size at 15.3', () => {
    for (const [whole, at] of [[15, 15.3], [15, 15.7], [16, 16.6]]) {
        const a = labels(whole, at), b = labels(at, at);
        assert.ok(a.length > 50, `${a.length} labels at ${whole}`);
        assert.deepEqual(b, a, `the labels built for ${at} differ from those built for ${whole}`);
    }
});
