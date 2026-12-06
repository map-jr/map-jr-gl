// The server draws an image inside a text (`format` with `image`) at the `text-opacity` of its layer, as the map does (#3223).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {compileExpr} from '../../src/style/expr.ts';

const font = '400\u0000Noto Sans';
const draw = (alpha?: number) => {
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'dot' ? {width: 20, height: 20, pixelRatio: 1} : undefined;
    const shaped = shaper.shape(String(compileExpr(['format', 'Ab ', {}, ['image', 'dot'], {}], 0 as any)({} as any)), font, 10, 0);
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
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
