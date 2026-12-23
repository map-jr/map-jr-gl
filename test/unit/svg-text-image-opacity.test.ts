// The server draws an image inside a text (`format` with `image`) at the `text-opacity` of its layer (#3223) and of its
// feature (#3515), as the map does.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileExpr} from '../../src/style/expr.ts';

const font = '400\u0000Noto Sans';
const draw = (alpha?: number, op = 1) => {
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'dot' ? {width: 20, height: 20, pixelRatio: 1} : undefined;
    const shaped = shaper.shape(String(compileExpr(['format', 'Ab ', {}, ['image', 'dot'], {}], 0 as any)({} as any)), font, 10, 0);
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    // (A `text-opacity` for each feature is in the colors and in `op`, as `buildTile` sets them.)
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, op], op, spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1, alpha};
    const images = new Map([['dot', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20"/></svg>', width: 20, height: 20}]]);
    return renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
};

test('an image inside a text has the text-opacity of its layer, and the text keeps its fill-opacity', () => {
    const faint = draw(0.3);
    assert.match(faint, /<use href="#i0"[^>]* opacity="0\.3"\/>/);
    assert.match(faint, /fill-opacity="0\.3"/);
    assert.doesNotMatch(draw(), /<use href="#i0"[^>]* opacity=/);
});

test('an image inside a text has the text-opacity of its feature', () => {
    const faint = draw(undefined, 0.3);
    assert.match(faint, /<use href="#i0"[^>]* opacity="0\.3"\/>/);
    assert.match(faint, /fill-opacity="0\.3"/);
    // With a layer value too, the two multiply.
    assert.match(draw(0.5, 0.4), /<use href="#i0"[^>]* opacity="0\.2"\/>/);
});

test('the map draws an image inside a text at the text-opacity of its feature', async () => {
    const {GLRenderer} = await import('../../src/engine/gl.ts');
    const shaped = {width: 24, height: 24, lineHeight: 24, lines: [{width: 24, glyphs: [{image: 'a', advance: 24, imageHeight: 24}]}]};
    const label = (op: number, alpha?: number) => ({x: 100, y: 100, angle: 0, size: 24, shaped, src: {op, text: '\uE000a\uE001'}, layer: 'l', opacity: 1, alpha, justify: 0});
    // The alpha of the first vertex (x, y, u, v, alpha, tint) of the one quad of the image.
    const fade = (l: object, paint = new Map()) => (GLRenderer.prototype as any).iconQuads.call({iconData: new Float32Array(0), dpr: 1, paint}, [l], false, () => ({x: 0, y: 0, width: 20, height: 20}))[4];
    assert.ok(Math.abs(fade(label(0.3)) - 0.3) < 0.001, `the image of a feature with the opacity 0.3 has ${fade(label(0.3))}`);
    assert.ok(Math.abs(fade(label(0.4, 0.5)) - 0.2) < 0.001, 'a layer value multiplies');
    // A value for the layer that this frame has (`paint`) takes the place of the value of the tile, as for the glyphs.
    assert.ok(Math.abs(fade(label(0.3), new Map([['l', [, , , , 0.6]]])) - 0.6) < 0.001, 'the value of the frame');
});
