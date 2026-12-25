// `symbol-z-order` (#1011): symbols that may overlap are drawn from the top of the screen down, and `viewport-y` also
// places them from the bottom up, as in MapLibre GL JS. `source` keeps the order of the source.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {GLRenderer} from '../../src/engine/gl.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
// Three points close enough that their text collides: abc0 in the middle, abc1 at the top, abc2 at the bottom.
const points = [0.5, 0.47, 0.53].map((y, i) => ({type: 'Feature', properties: {name: 'abc' + i}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + y)]}}));

/** The names of the placed labels, in the order in which they are drawn. */
function order(layout: Record<string, unknown>): string[] {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': '{name}', 'text-size': 40, ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: points} as any), z, tx, ty);
    const labels = buildTile(data, z, [layer], false).labels;
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), [layer], new EstimateShaper(), new CollisionGrid()).map((p: any) => p.src.text);
}

test('symbols that may overlap are drawn from the top of the screen down with auto and viewport-y', () => {
    assert.deepEqual(order({'text-allow-overlap': true}), ['abc1', 'abc0', 'abc2']);
    assert.deepEqual(order({'text-allow-overlap': true, 'symbol-z-order': 'viewport-y'}), ['abc1', 'abc0', 'abc2']);
});
test('symbol-z-order source keeps the order of the source', () => {
    assert.deepEqual(order({'text-allow-overlap': true, 'symbol-z-order': 'source'}), ['abc0', 'abc1', 'abc2']);
});
test('viewport-y places the lowest symbol first, so it wins a collision; auto places in the order of the source', () => {
    assert.deepEqual(order({'symbol-z-order': 'viewport-y'}), ['abc2']);
    assert.deepEqual(order({}), ['abc0']);
});

// #5215: a MultiPoint and a point after it, all at one y. As in MapLibre GL JS, the later feature is drawn first, and the
// points of one feature keep their order, so that the last one is on top.
const row = [{name: 'multi', type: 'MultiPoint', xs: [0.48, 0.5, 0.52]}, {name: 'after', type: 'Point', xs: [0.51]}].map(({name, type, xs}) => {
    const at = xs.map(x => [lngOf(tx + x), latOf(ty + 0.5)]);
    return {type: 'Feature', properties: {name}, geometry: {type, coordinates: type === 'Point' ? at[0] : at}};
});
const rowTile = (layout: Record<string, unknown>, direct: boolean) => {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: row} as any), z, tx, ty);
    return {layer, tile: buildTile(data, z, [layer], false, undefined, undefined, direct)};
};
test('at one y, the points of a feature are drawn in their order, after the points of a later feature', () => {
    const drawn = (zOrder: string, bearing = 0) => {
        const {layer, tile} = rowTile({'text-field': '{name}', 'text-allow-overlap': true, 'symbol-z-order': zOrder}, false), tr = new Transform();
        tr.width = 800; tr.height = 600;
        tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, bearing, 0);
        const x0 = tile.labels.r[0].x;
        return (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels: tile.labels})), [layer], new EstimateShaper(), new CollisionGrid()).map((p: any) => `${p.src.text}${Math.round((p.src.x - x0) / 40.96)}`);
    };
    for (const order of ['auto', 'viewport-y']) assert.deepEqual(drawn(order), ['after3', 'multi0', 'multi2', 'multi4'], order);
    assert.deepEqual(drawn('source'), ['multi0', 'multi2', 'multi4', 'after3']);
    // On a map with the east at the top the y on the screen decides again.
    assert.deepEqual(drawn('auto', 90), ['multi4', 'after3', 'multi2', 'multi0']);
});
test('the icons in the buffers of a tile have the same order', () => {
    const batch = rowTile({'icon-image': 'dot', 'icon-allow-overlap': true}, true).tile.icons!.r;
    let indices: Uint32Array;
    const gl = {bindVertexArray() {}, bindBuffer() {}, bufferData: (_: number, data: Uint32Array) => { indices = data; }};
    const drawn = (angle: number) => { (GLRenderer.prototype as any).indexIcons.call({gl}, {src: batch, group: new Uint8Array(4).fill(2)}, angle); return [...indices].filter((_, i) => i % 6 === 0).map(i => i / 4); };
    assert.deepEqual(drawn(0), [3, 0, 1, 2]);
    assert.deepEqual(drawn(NaN), [0, 1, 2, 3]);
    assert.deepEqual(drawn(-Math.PI / 2), [2, 3, 1, 0]);
    // (A tile whose features have one icon each sends no more than before.)
    const single = sliceGeoJSON(prepareGeoJSON({type: 'FeatureCollection', features: points} as any), z, tx, ty);
    assert.equal(buildTile(single, z, [compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'icon-image': 'dot', 'icon-allow-overlap': true}})!], false, undefined, undefined, true).icons!.r.mirror, undefined);
});
