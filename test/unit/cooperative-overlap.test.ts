// `icon-overlap` and `text-overlap` with "cooperative" (#5496): as in MapLibre GL JS, such a symbol overlaps the symbols that may
// overlap too ("always" or "cooperative"), and it is hidden by a symbol that may not ("never").
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z, id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const point = {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}};

/** The ids of the layers whose symbol shows, of a lower and an upper layer with one symbol each at one point. */
function shown(kind: 'text' | 'icon', lower: string, upper: string) {
    const layers = Object.entries({lower, upper}).map(([name, mode]) => compileLayer({id: name, type: 'symbol', source: 'g', layout: {[`${kind}-overlap`]: mode, ...kind === 'text' ? {'text-field': name} : {'icon-image': 'i', 'icon-size': 2}}})!);
    const labels = buildTile(sliceGeoJSON(prepareGeoJSON(point), z, tx, ty), z, layers, false).labels, tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const placed = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels})), layers, new EstimateShaper(), new CollisionGrid(), () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1}));
    return placed.map((p: {layer: string}) => p.layer).sort().join();
}

test('a cooperative symbol overlaps symbols that may overlap, and not one that may not (#5496)', () => {
    for (const kind of ['text', 'icon'] as const) {
        // (The upper layer is placed first.)
        assert.equal(shown(kind, 'cooperative', 'never'), 'upper', `${kind}: under a symbol with "never"`);
        assert.equal(shown(kind, 'cooperative', 'cooperative'), 'lower,upper', `${kind}: under a cooperative symbol`);
        assert.equal(shown(kind, 'cooperative', 'always'), 'lower,upper', `${kind}: under a symbol with "always"`);
        assert.equal(shown(kind, 'always', 'never'), 'lower,upper', `${kind}: "always" under a symbol with "never"`);
        assert.equal(shown(kind, 'never', 'cooperative'), 'upper', `${kind}: "never" under a cooperative symbol`);
    }
});
