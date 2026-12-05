// The server draws the sections of a column of vertical text: an image in its place (#3104), and a glyph of a larger
// "font-scale" as long as it is in the browser (#3105).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {loadColumns, EstimateShaper, EM} from '../../src/labels/text.ts';

// (The code of vertical text is a part that loads on demand, #3122.)
await loadColumns();
import {compileExpr} from '../../src/style/expr.ts';

const font = '400\u0000Noto Sans';
const shape = (expr: unknown[], images = true) => {
    const shaper = new EstimateShaper();
    if (images) shaper.images = name => name === 'arrow' ? {width: 20, height: 10, pixelRatio: 1} : undefined;
    return shaper.vertical(String(compileExpr(expr, 0 as any)({} as any)), font, 10, 0)!;
};

test('renderToSVG draws an image of a vertical column as an image', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上', {}, ['image', 'arrow'], {}, '下', {}]);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const images = new Map([['arrow', {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><path d="M0 0h20v10z"/></svg>', width: 20, height: 10}]]);
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'});
    assert.ok(/<use href="#i0" /.test(svg), 'the image is drawn: ' + svg);
    assert.ok(!/[-]/.test(svg), 'no private-use character is in the SVG');
    assert.ok(svg.includes('>上<') && svg.includes('>下<'), 'the text before and after the image is drawn');
});

test('EstimateShaper: a glyph of font-scale 2 takes 2 em of a column', () => {
    const plain = shape(['format', '上', {}, '下', {}], false), big = shape(['format', '上', {'font-scale': 2}, '下', {}], false);
    assert.equal(big.height - plain.height, EM, `the column is ${big.height}, a plain one ${plain.height}`);
});
