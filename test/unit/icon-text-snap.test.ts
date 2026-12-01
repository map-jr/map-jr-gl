// An upright icon is drawn on whole device pixels (`iconSnap` in src/gl.ts). While the map moves, the text of the same
// label moves with it, so that the number of a road shield keeps its place on the shield when the map pans by fractions
// of a pixel. Before, the icon moved in steps of a whole pixel and its text moved smoothly, and the number wiggled by up
// to one device pixel against its shield (MapLibre GL JS 6.20 does the same). At rest the text is where MapLibre GL JS
// draws it, which the render tests compare.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo.ts';
import {compileLayer} from '../../src/style.ts';
import {buildTile} from '../../src/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/placement.ts';
import {EstimateShaper} from '../../src/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};

/** The label of a point with the text "25" on an icon of 20 pixels, at the center of a map of 800 by 600 pixels. */
function place(layout: Record<string, unknown> = {}): any {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {'text-field': '25', 'text-size': 12, 'icon-image': 'shield', ...layout}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}} as any), z, tx, ty);
    const tr = new Transform();
    tr.width = 800; tr.height = 600;
    tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons)[0];
    // (The estimate has no glyphs: the renderer gets two of the glyph atlas, in units of the em.)
    const glyph = (x: number) => ({x, y: 0, w: 16, h: 20, left: 1, top: 17, advance: 14});
    return p && {...p, shaped: {width: 28, height: 24, lineHeight: 24, lines: [{width: 28, glyphs: [glyph(0), glyph(20)]}]}};
}

/** The x of the first corner of the icon and of the first glyph, as the renderer writes them for `label`. */
async function corners(label: any, dpr: number, moving = true) {
    const {GLRenderer} = await import('../../src/gl.ts');
    const self = {iconData: new Float32Array(0), textData: new ArrayBuffer(0), paint: new Map(), dpr};
    const icon: Float32Array = (GLRenderer.prototype as any).iconQuads.call(self, [label], false, () => ({x: 0, y: 0, width: 20, height: 20}), {layers: [], moving});
    const text: Uint8Array = (GLRenderer.prototype as any).textQuads.call(self, [label], 0, [0, 1], [], moving);
    return {icon: icon[0], text: new Float32Array(text.buffer, text.byteOffset, 1)[0]};
}

for (const dpr of [1, 2]) {
    test(`the text of an upright icon keeps its place on the icon while the map pans by 0.1 pixels (device pixel ratio ${dpr})`, async () => {
        const p = place();
        assert.ok(p?.icon && p.shaped, 'the label has an icon and text');
        const offsets: number[] = [], icons: number[] = [];
        for (let k = 0; k <= 10; k++) {
            const d = 0.1 * k + 0.03, label = {...p, x: p.x + d, icon: {...p.icon, x: p.icon.x + d}};
            const {icon, text} = await corners(label, dpr);
            offsets.push(text - icon); icons.push(icon * dpr);
        }
        // The icon itself stays on whole device pixels.
        assert.ok(icons.every(v => Math.abs(v - Math.round(v)) < 1e-3), `the icon is at ${icons.join(', ')} device pixels`);
        const range = Math.max(...offsets) - Math.min(...offsets);
        assert.ok(range < 1e-3, `the text moves by ${range.toFixed(3)} pixels against its icon: ${offsets.map(v => v.toFixed(3)).join(', ')}`);
    });
}

test('text without an icon is not moved onto whole pixels', async () => {
    const p = place({'icon-image': ''});
    assert.ok(p?.shaped && !p.icon, 'the label has only text');
    const a = await corners(p, 1), b = await corners({...p, x: p.x + 0.3}, 1);
    assert.ok(Math.abs(b.text - a.text - 0.3) < 1e-4, `the text moves by ${b.text - a.text}`);
});

test('at rest, the text of an upright icon is not moved onto whole pixels', async () => {
    const p = place(), label = {...p, x: p.x + 0.3, icon: {...p.icon, x: p.icon.x + 0.3}};
    const a = await corners(p, 1, false), b = await corners(label, 1, false);
    assert.ok(Math.abs(b.text - a.text - 0.3) < 1e-4, `the text moves by ${b.text - a.text}`);
});
