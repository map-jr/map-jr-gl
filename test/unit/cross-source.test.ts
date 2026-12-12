// `crossSourceCollisions: false` of the compat entry (#1728): the labels of each source collide only with labels of
// the same source, as with the collision groups of MapLibre GL JS.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

test('placement: with bySource, labels of two sources at one point both show, and two layers of one source still collide', () => {
    const z = 10, tx = 300, ty = 380, n = 2 ** z;
    const lng = (tx + 0.5) / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + 0.5) / n))) * 180 / Math.PI;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lng, lat]}}), z, tx, ty);
    const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lng, lat], z, 0, 0);
    const shown = (sources: string[], bySource?: boolean) => {
        const layers = sources.map((source, i) => compileLayer({id: 'l' + i, type: 'symbol', source, layout: {'text-field': 'Label ' + i}})!);
        const labels = buildTile(data, z, layers, false).labels;
        return placeLabels(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid(), undefined, undefined, undefined, bySource).length;
    };
    assert.equal(shown(['a', 'b']), 1, 'by default, labels of different sources collide');
    assert.equal(shown(['a', 'b'], true), 2, 'with bySource, each source has its own grid');
    assert.equal(shown(['a', 'a'], true), 1, 'with bySource, labels of one source still collide');
});
