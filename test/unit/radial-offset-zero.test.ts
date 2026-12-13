// `text-radial-offset` set to 0 replaces `text-offset` for the anchors of `text-variable-anchor`, as in MapLibre GL JS (#3959).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const TILE = {z: 14, x: 4823, y: 6160}, bytes = new Uint8Array(readFileSync(new URL('../fixtures/14-4823-6160.pbf', import.meta.url)));

/** The positions of the labels of the layer `poi` with these layout properties, at the center of the tile. */
function place(layout: Record<string, unknown>): string[] {
    const layers = [compileLayer({id: 'pois', type: 'symbol', source: 's', 'source-layer': 'poi', layout: {'text-field': '{name}', 'text-size': 12, 'text-variable-anchor': ['top', 'left'], ...layout}} as never)!];
    const labels = buildTile(bytes, TILE.z, layers, false).labels;
    const n = 2 ** TILE.z, tr = new Transform();
    tr.width = 900; tr.height = 700;
    tr.set([(TILE.x + 0.5) / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * (TILE.y + 0.5) / n))) * 180 / Math.PI], 14.6, 0, 0);
    const items = renderItems(tr, [{z: TILE.z, x: TILE.x, y: TILE.y, w: 0, key: `${TILE.z}/${TILE.x}/${TILE.y}`}], () => ({labels}));
    const out = placeLabels(tr, items, layers, new EstimateShaper(), new CollisionGrid());
    assert.ok(out.length > 5, `${out.length} labels placed`);
    return out.map(p => `${p.key} ${p.x.toFixed(3)},${p.y.toFixed(3)} ${p.anchor ?? ''}`);
}

test('text-radial-offset 0 with text-variable-anchor ignores text-offset, and an unset one takes it', () => {
    const none = place({});
    const offset = place({'text-offset': [3, 3]});
    const zero = place({'text-offset': [3, 3], 'text-radial-offset': 0});
    assert.notDeepEqual(offset, none, 'text-offset moves the labels when no radial offset is set');
    assert.deepEqual(zero, none, 'a radial offset of 0 gives the same positions as no offset');
});
