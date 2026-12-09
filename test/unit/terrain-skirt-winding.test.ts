// Unit test for #3554: the terrain is drawn with the counterclockwise faces left out, as MapLibre GL JS leaves out its
// back faces, so each triangle of the mesh must wind so that it faces out. The ground and the pole rows of the globe
// face up, and each skirt faces away from its tile. A skirt that faced into its tile showed from inside, through the
// ground of the next tile (terrain/skirts-auto), and the ground of a slope that faces away from the camera showed too.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrainGrid} from '../../src/engine/terrain.ts';

function grid() {
    let pos: Float32Array | undefined, idx: Uint16Array | undefined, bound = 0;
    const gl = {
        ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, STATIC_DRAW: 0, FLOAT: 0,
        createVertexArray: () => ({}), bindVertexArray() {}, createBuffer: () => ({}),
        bindBuffer(target: number) { bound = target; },
        bufferData(_: number, data: Float32Array | Uint16Array) { if (bound === 1) pos = data as Float32Array; else idx = data as Uint16Array; },
        enableVertexAttribArray() {}, vertexAttribPointer() {},
    };
    const g = terrainGrid.call({gl});
    return {g, pos: pos!, idx: idx!};
}

test('each triangle of the terrain mesh faces out of its tile (#3554)', () => {
    const {g, pos, idx} = grid();
    // A skirt vertex (z 1) hangs below the edge vertex that it copies. The tile is x east, y south, z up.
    const v = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2] === 1 ? -1 : 0];
    let wrong = 0;
    for (let t = 0; t < g.count + 2 * g.pole; t += 3) {
        const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]].map(v);
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        // The outward direction: up for the ground and the poles, away from the center of the tile for a skirt.
        const mid = [(a[0] + b[0] + c[0]) / 3 - 0.5, (a[1] + b[1] + c[1]) / 3 - 0.5];
        const skirt = a[2] < 0 || b[2] < 0 || c[2] < 0;
        const out = skirt ? n[0] * mid[0] + n[1] * mid[1] : n[2];
        // (Clockwise on the screen, seen from outside, is a normal toward the viewer in these axes: y points south.)
        if (!(out > 0)) wrong++;
    }
    assert.equal(wrong, 0, `${wrong} triangles of the terrain mesh face into their tile`);
});
