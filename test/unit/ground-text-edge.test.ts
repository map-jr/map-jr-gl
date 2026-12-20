// The antialiased edge of text on the ground of a tilted map widens with the distance of its anchor from the camera, as
// in MapLibre GL JS, where the edge of a glyph with `text-pitch-alignment: map` is the edge of flat text times
// w / (cos(pitch) * cameraToCenterDistance) (`u_gamma_scale` and `gamma_scale`, the w of the vertex). Before, the edge
// had only the factor 1 / cos(pitch): a far glyph was sharper and a near one softer than in MapLibre GL JS (#4556).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';

const tr = new Transform();
tr.width = 512; tr.height = 512;
tr.set([0, 0], 14, 0, 60);

/** The edge (`gamma`) that the renderer writes for the first glyph of a label at `depth`, on the ground (`frame`) or not. */
async function edge(depth: number, ground: boolean): Promise<number> {
    const {GLRenderer} = await import('../../src/engine/gl.ts');
    const self = Object.assign(Object.create(GLRenderer.prototype), {textData: new ArrayBuffer(0), textF: new Float32Array(0), textB: new Uint8Array(0), glyphArgs: new Float64Array(13), paint: new Map(), dpr: 1});
    const glyph = {x: 0, y: 0, w: 16, h: 20, left: 1, top: 17, advance: 14};
    const src = {color: [0, 0, 0, 1], halo: [0, 0, 0, 0], haloWidth: 0, haloBlur: 0, justify: 0, spacing: 0};
    const label = {x: 256, y: 256, angle: 0, size: 16, depth, layer: 't', opacity: 1, src, frame: ground ? [1, 0, 0, 0.5] : undefined,
        shaped: {width: 14, height: 24, lineHeight: 24, lines: [{width: 14, glyphs: [glyph]}]}};
    const quads: Uint8Array = self.textQuads([label], tr, [0, 1], []);
    return new Float32Array(quads.buffer, quads.byteOffset, 9)[7];
}

test('the edge of text on the ground grows with the distance of its anchor over the distance of the center (#4556)', async () => {
    const c = tr.cameraDistance, flat = await edge(c, false), tilt = 1 / Math.cos(60 * Math.PI / 180);
    for (const r of [0.6, 1, 1.5]) {
        const g = await edge(c * r, true);
        assert.ok(Math.abs(g / flat - r * tilt) < 1e-6, `at ${r} times the distance of the center the edge is ${(g / flat).toFixed(4)} times that of flat text, not ${(r * tilt).toFixed(4)}`);
    }
});

test('the edge of text that faces the viewer keeps its width at any distance', async () => {
    const c = tr.cameraDistance;
    assert.equal(await edge(c * 1.5, false), await edge(c * 0.6, false));
});
