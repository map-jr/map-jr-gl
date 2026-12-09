// `showCollisionBoxes` of the compat entry (#3962): text along a line is drawn as circles, also when it is one glyph, which
// placement keeps as a box. The test draws one frame into a stub of the context and reads the vertices that it sends.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {end, type Debug} from '../../src/engine/debug-draw.ts';

/** The numbers that `end` sends to the buffer (9 for each vertex) for the labels `labels`, and its draw calls. */
const draw = (labels: unknown[]) => {
    let data: Float32Array | undefined;
    const drawn: [number, number, number][] = [];
    const gl: any = new Proxy({}, {get: (_, k) => k === 'bufferData' ? (_t: unknown, d: Float32Array) => { data = d; } : k === 'drawArrays' ? (m: number, f: number, n: number) => drawn.push([m, f, n]) : () => 0});
    const renderer = {debug: {showCollisionBoxes: true, rejected: []} as unknown as Debug, gl, canvas: {width: 100, height: 100}, use() {}};
    end.call(renderer, {tr: {}, labels, layers: [], items: new Map()} as any);
    return {data: data!, drawn};
};

test('showCollisionBoxes: a label along a line of one glyph has a circle of the height of its box, and point text has a box', () => {
    const line = {boxes: [[10, 20, 30, 28]], src: {angle: 0, upright: false}, shaped: {}};
    const point = {boxes: [[10, 20, 30, 28]], src: {angle: null}, shaped: {}};
    const a = draw([line]), b = draw([point]);
    assert.equal(a.data.length / 9, 6, 'six vertices: the two triangles of a circle');
    assert.equal(a.data[8], 4, 'the radius is half of the height of the box, not of its width');
    assert.equal(b.data.length / 9, 8, 'eight vertices: the four sides of a box');
});
