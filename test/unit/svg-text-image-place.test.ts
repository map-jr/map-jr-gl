// renderToSVG puts the text of a line with images and the images where the map draws them (#4039): the text is a run that is
// centered on its stretch of the line, a taller image lowers the lines after it, and a line aligns by `text-justify`.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {renderSVG} from '../../src/server/svg.ts';
import {EstimateShaper, lineMiddle} from '../../src/labels/text.ts';
import {compileExpr} from '../../src/style/expr.ts';

const font = '400\u0000Noto Sans';
const draw = (field: unknown[], justify = 0) => {
    const shaper = new EstimateShaper();
    shaper.images = name => name === 'tall' ? {width: 20, height: 60, pixelRatio: 1} : name === 'dot' ? {width: 20, height: 20, pixelRatio: 1} : undefined;
    const shaped = shaper.shape(String(compileExpr(field as any, {} as any)({} as any)), font, 100, 0, 1.2, 24);
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify};
    const label = {x: 100, y: 100, angle: 0, size: 24, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const images = new Map(['tall', 'dot'].map(n => [n, {svg: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20"/></svg>', width: 20, height: n === 'tall' ? 60 : 20}] as const));
    return {svg: renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images, fontFamily: 'sans-serif'}), shaped};
};
const uses = (svg: string) => [...svg.matchAll(/<use href="#i\d+" x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => m.slice(1).map(Number));
const texts = (svg: string) => [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"/g)].map(m => m.slice(1).map(Number));

test('the text of a line with an image is centered on its stretch of the line', () => {
    const {svg, shaped} = draw(['format', 'Exit', {}, ['image', 'dot'], {}]);
    const line = shaped.lines[0], [[x]] = texts(svg);
    // The line is centered on 100 and the text is its first part, so the middle of the text is left of 100 by half the image.
    assert.ok(Math.abs(x - (100 - line.width / 2 + (line.width - 20) / 2)) < 0.5, `the text is centered on its own stretch: x ${x}`);
});

test('an image taller than its text lowers the next line, and sits on its line by its dy', () => {
    const {svg, shaped} = draw(['format', 'a', {}, ['image', 'tall'], {}, '\n', {}, 'b', {}]);
    const t = texts(svg), [[, iy, , ih]] = uses(svg), g = shaped.lines[0].glyphs!.find(q => q.image)!;
    const middle = 100 + lineMiddle(shaped, 0) + (g.dy ?? 0) - 5 + 3;
    assert.ok(Math.abs(iy + ih / 2 - middle) < 0.5, `the image is on its line with its dy: middle ${iy + ih / 2}, expected ${middle}`);
    assert.ok(shaped.lines[0].top! > 30, 'the excess of the tall image is above the text of its line');
});

test('a line that is narrower than the text moves to the side of text-justify', () => {
    const at = (justify: number) => texts(draw(['format', 'Wide words', {}, '\n', {}, 'a', {}], justify).svg).map(t => t[0])[1];
    const left = at(-1), middle = at(0), right = at(1);
    assert.ok(left < middle && middle < right, `left ${left}, middle ${middle}, right ${right}`);
});
