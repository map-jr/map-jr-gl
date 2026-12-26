// #2625: `iconReach` chooses the tiles that a query of features searches for the icons of a symbol layer. On a pitched map
// or the globe, the collision box of an icon grows up to four times with the perspective ratio, `icon-padding` included, so the
// reach must grow its padding as it grows its size.
// Run with: pnpm test:unit
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {iconReach} from '../../src/engine/engine-query.ts';

const prop = (value: unknown) => ({dd: false, eval: () => value});
const layer = (padding: number) => ({id: 'poi', source: 's', p: {iconAnchor: prop('center'), iconOffset: prop([0, 0]), iconRotate: prop(0), iconAlign: prop('viewport'), textAlign: prop('viewport'), iconSize: prop(1), iconPadding: prop([padding, padding, padding, padding]),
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

// #5268: the reach is kept while the view stays, and on a pitched map a move by `icon-translate` at the bottom of the view depends
// on the field of view, the size and the padding too.
test('iconReach: a change of the field of view, the size or the padding finds the reach again', () => {
    for (const change of [{fov: 0.2}, {width: 1200}, {height: 300}, {padding: [0, 0, 200, 0]}]) {
        let move = 0;
        const tr = {zoom: 10, bearing: 0, pitch: 55, roll: 0, globeness: 0, symbolScale: 1, fov: 0.6, width: 800, height: 600, padding: [0, 0, 0, 0], screenToMerc: () => [0, 0]};
        const ctx = {tr, tilesVersion: 1, styleVersion: 1, iconsRev: 1, reaches: new Map(), tiles: new Map([['s|0/0/0', {gl: {icons: {poi: {src: {names: ['dot']}}}, labels: {}}}]]),
            images: new Map([['dot', {width: 20, height: 20, pixelRatio: 1}]]), iconMove: () => [move, 0],
            iconBox: (_L: unknown, w: number, h: number, size: number, _turn: number, pad: number, _f: unknown, m: number[]) => [m[0] - (w * size / 2 + pad), -(h * size / 2 + pad), m[0] + w * size / 2 + pad, h * size / 2 + pad]};
        const before = iconReach.call(ctx, layer(0))![2];
        move = 500;
        assert.equal(iconReach.call(ctx, layer(0))![2], before, 'the reach is kept for the same view');
        Object.assign(tr, change);
        assert.equal(iconReach.call(ctx, layer(0))![2], before + 500, JSON.stringify(change));
    }
});
