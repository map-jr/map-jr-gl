// #2625: `iconReach` chooses the tiles that a query of features searches for the icons of a symbol layer. On a pitched map
// or the globe, the collision box of an icon grows up to four times with the perspective ratio, `icon-padding` included, so the
// reach must grow its padding as it grows its size.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {iconReach} from '../../src/engine/engine-query.ts';

const prop = (value: unknown) => ({dd: false, eval: () => value});
const layer = (padding: number) => ({id: 'poi', source: 's', p: {iconAnchor: prop('center'), iconOffset: prop([0, 0]), iconRotate: prop(0), iconAlign: prop('auto'), iconSize: prop(1), iconPadding: prop([padding, padding, padding, padding]),
    iconTranslate: prop([0, 0]), iconTranslateAnchor: prop('map')}}) as any;
function reach(pitch: number, padding: number) {
    const pads: number[] = [];
    const ctx = {
        tr: {zoom: 10, bearing: 0, pitch, roll: 0, globeness: 0, symbolScale: 1, width: 800, height: 600, screenToMerc: () => [0, 0]},
        tilesVersion: 1, styleVersion: 1, iconsRev: 1, reaches: new Map(),
        tiles: new Map([['s|0/0/0', {gl: {icons: {poi: {src: {names: ['dot']}}}, labels: {}}}]]),
        images: new Map([['dot', {width: 20, height: 20, pixelRatio: 1}]]),
        iconMove: () => [0, 0],
        // (The box of the picture with the padding on every side, as `iconBox` of the engine makes it.)
        iconBox: (_L: unknown, w: number, h: number, size: number, _turn: number, pad: number) => { pads.push(pad); return [-(w * size / 2 + pad), -(h * size / 2 + pad), w * size / 2 + pad, h * size / 2 + pad]; },
    };
    return {reach: iconReach.call(ctx, layer(padding))!, pads};
}

test('iconReach: the padding of an icon grows by 4 on a pitched map, as its size does', () => {
    const flat = reach(0, 10), tilted = reach(60, 10);
    assert.ok(flat.pads.length > 0 && flat.pads.every(p => p === 10), `${flat.pads}`);
    assert.ok(tilted.pads.length > 0 && tilted.pads.every(p => p === 40), `${tilted.pads}`);
    assert.equal(flat.reach[2], 20 / 2 + 10);
    assert.equal(tilted.reach[2], 20 * 4 / 2 + 40);
});
