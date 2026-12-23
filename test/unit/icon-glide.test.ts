// An upright icon is drawn on whole device pixels at rest (`iconQuads` in src/engine/gl.ts), so that a one-pixel outline stays
// sharp. While the map moves, the icon of a label with text is drawn where it falls and filtered, so that it moves with
// its text, which is on fractions of a pixel. Before, the icon moved in steps of a whole pixel and its text moved
// smoothly, and the number of a road shield wiggled by up to one device pixel against its shield (#2884; MapLibre GL JS
// 6.20 does the same). At rest the icon is where MapLibre GL JS draws it, which the render tests compare.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {buildTile} from '../../src/tiles/tile.ts';
import {prepareGeoJSON, sliceGeoJSON} from '../../src/tiles/geojson.ts';
import {CollisionGrid, placeLabels, renderItems} from '../../src/labels/placement.ts';
import {EstimateShaper} from '../../src/labels/text.ts';

const z = 14, tx = 8000, ty = 5000, n = 2 ** z;
const lngOf = (x: number) => x / n * 360 - 180, latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
const id = {z, x: tx, y: ty, w: 0, key: `${z}/${tx}/${ty}`};
const tr = new Transform();
tr.width = 800; tr.height = 600;
tr.set([lngOf(tx + 0.5), latOf(ty + 0.5)], z, 0, 0);

/** The layer and the label of a point with the text "25" (or none) on an icon of 20 pixels, at the center of a map of 800 by 600 pixels. */
function place(text = true): {layer: any; label: any} {
    const layer = compileLayer({id: 'r', type: 'symbol', source: 'g', layout: {...text ? {'text-field': '25', 'text-size': 12} : {}, 'icon-image': 'shield'}})!;
    const data = sliceGeoJSON(prepareGeoJSON({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [lngOf(tx + 0.5), latOf(ty + 0.5)]}} as any), z, tx, ty);
    const icons = () => ({x: 0, y: 0, width: 20, height: 20, pixelRatio: 1} as any);
    const p = (placeLabels as any)(tr, renderItems(tr, [id], () => ({labels: buildTile(data, z, [layer], false).labels})), [layer], new EstimateShaper(), new CollisionGrid(), icons)[0];
    // (The estimate has no glyphs: the renderer gets two of the glyph atlas, in units of the em.)
    const glyph = (x: number) => ({x, y: 0, w: 16, h: 20, left: 1, top: 17, advance: 14});
    return {layer, label: p && (text ? {...p, shaped: {width: 28, height: 24, lineHeight: 24, lines: [{width: 28, glyphs: [glyph(0), glyph(20)]}]}} : p)};
}

/** The x of the first corner of the icon and of the first glyph, and the tint of the icon, as the renderer writes them. */
async function corners(layer: any, label: any, dpr: number, moving = true, ratio = dpr, view: any = tr, turning = false) {
    const {GLRenderer} = await import('../../src/engine/gl.ts');
    const self = Object.assign(Object.create(GLRenderer.prototype), {iconData: new Float32Array(0), textData: new ArrayBuffer(0), textF: new Float32Array(0), textB: new Uint8Array(0), glyphArgs: new Float64Array(13), paint: new Map(), dpr, turning});
    // (The icon holds the image that the placement found, here one of the pixel ratio `ratio`.)
    const image = {x: 0, y: 0, width: 20 * ratio, height: 20 * ratio, pixelRatio: ratio};
    const icon: Float32Array = self.iconQuads([{...label, icon: {...label.icon, img: image}}], false, () => image, {layers: [layer], tr: view, moving, glide: moving});
    const text: Uint8Array = label.shaped ? self.textQuads([label], tr, [0, 1], []) : new Uint8Array(4);
    return {icon: icon[0], tint: icon[8], text: new Float32Array(text.buffer, text.byteOffset, 1)[0]};
}

/** The label moved by `d` pixels to the right. */
const moved = (p: any, d: number) => ({...p, x: p.x + d, icon: {...p.icon, x: p.icon.x + d}});

for (const dpr of [1, 2]) {
    test(`the icon of a label with text moves with its text while the map pans by 0.1 pixels (device pixel ratio ${dpr})`, async () => {
        const {layer, label: p} = place();
        assert.ok(p?.icon && p.shaped, 'the label has an icon and text');
        const offsets: number[] = [], tints: number[] = [];
        for (let k = 0; k <= 10; k++) {
            const {icon, text, tint} = await corners(layer, moved(p, 0.1 * k + 0.03), dpr);
            offsets.push(text - icon); tints.push(tint);
        }
        const range = Math.max(...offsets) - Math.min(...offsets);
        assert.ok(range < 1e-3, `the text moves by ${range.toFixed(3)} pixels against its icon: ${offsets.map(v => v.toFixed(3)).join(', ')}`);
        // (An icon off the pixel grid is filtered: a read of single texels would move its picture by whole pixels. The tint -4 is a filtered icon with a
        // transparent border of one texel, #5035.)
        assert.ok(tints.every(t => t === -4), `the icon is filtered while the map moves (tints ${tints.join(', ')})`);
    });

    test(`at rest, the icon of a label with text is on whole device pixels and reads single texels (device pixel ratio ${dpr})`, async () => {
        const {layer, label: p} = place();
        for (const d of [0.03, 0.33, 0.73]) {
            const {icon, tint} = await corners(layer, moved(p, d), dpr, false);
            assert.ok(Math.abs(icon * dpr - Math.round(icon * dpr)) < 1e-3, `the icon is at ${icon * dpr} device pixels`);
            assert.equal(tint, -2, 'the icon reads single texels at rest');
        }
    });
}

test('while the map moves, an icon without text stays on whole device pixels', async () => {
    const {layer, label: p} = place(false);
    assert.ok(p?.icon && !p.shaped, 'the label has only an icon');
    const {icon, tint} = await corners(layer, moved(p, 0.33), 1);
    assert.ok(Math.abs(icon - Math.round(icon)) < 1e-3, `the icon is at ${icon} pixels`);
    assert.equal(tint, -2);
});

// #3968: an icon that the filter reads is drawn where it falls at rest too, as MapLibre GL JS draws it. Before, an image at
// pixel ratio 1 on a map at 1.1 (the render test `regressions/mapbox-gl-js#4928`) had its corner moved onto a whole device
// pixel, up to half a device pixel from MapLibre GL JS's place (0.3 there).
test('at rest, an icon whose image is not at the pixel ratio of the map is drawn where it falls (#3968)', async () => {
    const {layer, label: p} = place(false);
    for (const d of [0.03, 0.33, 0.73]) {
        const q = moved(p, d), {icon, tint} = await corners(layer, q, 1.1, false, 1);
        // (The quad has a transparent border of one pixel of the image, #5035.)
        const place = q.icon.x - q.icon.w / 2 - 1;
        assert.ok(Math.abs(icon - place) < 1e-3, `the corner of the icon with its border is at ${icon} pixels, and its place is ${place}`);
        assert.equal(tint, -4, 'the icon is filtered');
    }
});

// #5035: with the border only at rest or only while the map moves, the edges of each icon changed when a zoom of the globe started or ended.
test('on the globe, an unscaled icon is filtered without the border, still or moving (#5035)', async () => {
    const {GLRenderer} = await import('../../src/engine/gl.ts');
    const globe = Object.create(tr, {globeness: {value: 1}});
    for (const text of [true, false]) {
        const {layer, label: p} = place(text), q = moved(p, 0.33), corner = q.icon.x - q.icon.w / 2;
        for (const [moving, turning] of [[false, false], [true, false], [true, true]]) {
            const {icon, tint} = await corners(layer, q, 1, moving, 1, globe, turning), state = JSON.stringify({text, moving, turning});
            assert.equal(tint, -1, `the icon is filtered without the border: ${state}`);
            assert.ok(Math.abs(icon - corner) < 1e-3, `the corner of the icon is at ${icon}, and its place is ${corner}: ${state}`);
            // (The value of `u_nearest` of the icons that are drawn from the buffers of a tile.)
            assert.equal((Object.create(GLRenderer.prototype) as any).iconNearest(layer, globe, turning), 2, state);
        }
        // An image at another pixel ratio than the map keeps the border.
        assert.equal((await corners(layer, q, 1, false, 2, globe)).tint, -4);
    }
});
