// `showCollisionBoxes` of the compat entry (#3962): text along a line is drawn as circles, also when it is one glyph, which
// placement keeps as a box. The test draws one frame into a stub of the context and reads the vertices that it sends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {end, type Debug} from '../../src/engine/debug-draw.ts';
import type {Rejected} from '../../src/labels/placement.ts';

const tile = (x: number, y: number) => ({z: 1, x, y, w: 0, key: `1/${x}/${y}`});

/** The numbers that `end` sends to the buffer (9 for each vertex) for the labels `labels`, and its draw calls. */
const draw = (labels: unknown[], rejected: Rejected[] = [], layers: string[] = []) => {
    let data: Float32Array | undefined;
    const drawn: [number, number, number][] = [];
    const gl: any = new Proxy({}, {get: (_, k) => k === 'bufferData' ? (_t: unknown, d: Float32Array) => { data = d; } : k === 'drawArrays' ? (m: number, f: number, n: number) => drawn.push([m, f, n]) : () => 0});
    const renderer = {debug: {showCollisionBoxes: true, rejected} as unknown as Debug, gl, canvas: {width: 100, height: 100}, use() {}};
    end.call(renderer, {tr: {bearing: 0}, labels, layers: layers.map(id => ({id})), items: new Map()} as any);
    return {data: data!, drawn};
};

test('showCollisionBoxes: a label along a line of one glyph has a circle of the height of its box, and point text has a box', () => {
    const line = {boxes: [[10, 20, 30, 28]], src: {angle: 0, upright: false}, shaped: {}, layer: 'a', tile: tile(0, 0)};
    const point = {boxes: [[10, 20, 30, 28]], src: {angle: null}, shaped: {}, layer: 'a', tile: tile(0, 0)};
    const a = draw([line]), b = draw([point]);
    assert.equal(a.data.length / 9, 6, 'six vertices: the two triangles of a circle');
    assert.equal(a.data[8], 4, 'the radius is half of the height of the box, not of its width');
    assert.equal(b.data.length / 9, 8, 'eight vertices: the four sides of a box');
});

test('showCollisionBoxes: the boxes are drawn by layer and tile in the order of placement, then the circles, then the icons, as in MapLibre GL JS (#4609)', () => {
    // (Each box is told apart by its first x: the first vertex of a box is its top left corner.)
    const at = (x: number) => [x, 0, x + 5, 5];
    const point = (key: string, layer: string, t: ReturnType<typeof tile>, x: number, icon?: number) =>
        ({key, layer, tile: t, src: {angle: null}, shaped: {}, boxes: [at(x)], iconBox: icon === undefined ? undefined : at(icon)});
    const along = {key: 'c', layer: 'b', tile: tile(1, 0), src: {angle: 0, upright: false}, shaped: {}, boxes: [at(90)]};
    // The layer "a" is lower in the style and is drawn first. In the layer "b", the tile (1, 0) is higher on the screen and comes
    // before (0, 1), although the labels of (0, 1) were placed first.
    const labels = [point('p1', 'b', tile(0, 1), 1, 2), along, point('p2', 'b', tile(0, 1), 3), point('q', 'b', tile(1, 0), 5), point('r', 'a', tile(0, 0), 7)];
    const rejected: Rejected[] = [
        {box: at(4), kind: 0, layer: 'b', tile: tile(0, 1), after: 'p1'},
        {box: at(6), kind: 0, icon: true, layer: 'b', tile: tile(1, 0)},
        {box: at(8), kind: 0, layer: 'b', tile: tile(1, 0)},
    ];
    const {data, drawn} = draw(labels, rejected, ['a', 'b']);
    // (The x of the first vertex of each box, which has 8 vertices of lines, and "circle" for a circle, which has 6 vertices
    // of triangles with a radius.)
    const order: (number | string)[] = [];
    for (let i = 0; i < data.length / 9;) if (data[i * 9 + 8]) { order.push('circle'); i += 6; } else { order.push(data[i * 9]); i += 8; }
    assert.deepEqual(order, [7, 8, 5, 1, 4, 3, 'circle', 6, 2]);
    assert.deepEqual(drawn.map(d => d[2]), [6 * 8, 6, 2 * 8], 'the lines of the text, the triangles of the circle, and the lines of the icons, in three calls');
});
