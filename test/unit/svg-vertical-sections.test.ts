// The server draws the sections of a column of vertical text: an image in its place (#3104), a glyph of a larger
// "font-scale" as long as it is in the browser (#3105), and a Latin letter upright in its place (#3389).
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

test('renderToSVG draws a Latin letter of a vertical column upright, one em below the glyph before it (#3389)', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上Lo', {}], false);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images: new Map(), fontFamily: 'sans-serif'});
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(([, at, t]) => ({t, at, x: +at.match(/ ?x="([^"]*)"/)![1], y: +at.match(/ y="([^"]*)"/)![1]}));
    const up = texts.find(e => e.t === '上'), L = texts.find(e => e.t === 'L'), o = texts.find(e => e.t === 'o');
    assert.ok(up && L && o, 'the ideograph and each Latin letter are a <text> of their own: ' + svg);
    assert.ok(!/writing-mode/.test(L.at + o.at), 'a Latin letter is horizontal text, so that it stands upright: ' + L.at);
    assert.equal(L.x, up.x, 'the letter is in the middle of the column');
    // (16 px is one em at the size 16.)
    assert.equal(o.y - L.y, 16, 'the next letter is one em lower');
    assert.equal(L.y - up.y, 16, 'the letter is on the baseline of the second em');
});

// The map draws an upright glyph of a column on the baseline of its square of one em, (10 + 0.38 * 24) / 24 em below the
// top of the square, and one em below the glyph before it. In a run of `writing-mode="vertical-rl"` the browser would
// advance each glyph by the vertical advance of its font, which is not one em in every font: the columns were longer or
// shorter than the map's, and their glyphs ran into the next run (#3474). The group of the labels has text-anchor "middle",
// which would center a vertical run on its `y` (#3462).
test('renderToSVG puts each upright glyph of a column on the baseline of the map, and a run on its side at its place (#3474)', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上下 ب', {}], false);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images: new Map(), fontFamily: 'sans-serif'});
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(([, at, t]) => ({t, at, y: +at.match(/ y="([^"]*)"/)![1]}));
    const a = texts.find(e => e.t === '上'), b = texts.find(e => e.t === '下'), side = texts.find(e => e.t.includes('ب'));
    assert.ok(a && b && side, 'each upright glyph is a <text> of its own, and the glyphs on their side a run: ' + svg);
    for (const e of [a, b]) assert.doesNotMatch(e.at, /writing-mode/, 'an upright glyph is horizontal text, which the font cannot move along the column');
    const top = 100 - shaped.height / 2 * 16 / EM, baseline = top + (10 + EM * 0.38) * 16 / EM;
    assert.ok(Math.abs(a.y - baseline) < 0.01, `the baseline of the first glyph is ${a.y}, the map's ${baseline}`);
    assert.equal(b.y - a.y, 16, 'the next glyph is one em lower');
    assert.match(side.at, /writing-mode="vertical-rl" text-anchor="start"/, 'the run starts at its y');
    assert.ok(Math.abs(side.y - (top + shaped.columns![0].at[2] * 16 / EM)) < 0.01, `a glyph on its side starts at the top of its place: ${side.y}`);
    // The space before the Arabic run is the gap that the map leaves; SVG would drop it without xml:space.
    assert.equal(side.t[0], ' ', 'the run starts with its space: ' + side.t);
    assert.match(side.at, /xml:space="preserve"/, 'the run keeps its space');
});

// A vertical form of punctuation stays a run of `writing-mode="vertical-rl"` of its own, whose vertical origin the browser
// puts 0.88 em above the baseline of the map: as a horizontal <text>, `cjk-punctuation-vertical-mode` of the server against
// the map went from 9.9 to 12.4 with the fonts of CI (#3474).
test('renderToSVG draws a vertical form of punctuation of a column as a vertical run at its place (#3474)', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上（下）', {}], false);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images: new Map(), fontFamily: 'sans-serif'});
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(([, at, t]) => ({t, at, y: +at.match(/ y="([^"]*)"/)![1]}));
    const up = texts.find(e => e.t === '上'), open = texts.find(e => e.t === '︵'), down = texts.find(e => e.t === '下');
    assert.ok(up && open && down, 'each glyph is a <text> of its own, and "（" has its vertical form: ' + svg);
    assert.match(open.at, /writing-mode="vertical-rl" text-anchor="start"/, 'the vertical form is a vertical run');
    assert.doesNotMatch(up.at + down.at, /writing-mode/, 'an ideograph is horizontal text');
    assert.ok(Math.abs(open.y + 0.88 * 16 - (up.y + 16)) < 0.01, `the vertical form has its origin 0.88 em above the baseline of the second em: ${open.y}`);
    assert.equal(down.y - up.y, 32, 'the ideograph after it is two em lower');
});
