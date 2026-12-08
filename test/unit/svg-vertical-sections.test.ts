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

/** The place of a <text> on the page: its `x` and `y` in the frame of 24 px, scaled to the size of the label by its transform (#3691). */
const onPage = (at: string) => {
    const m = / transform="matrix\(([\d.]+) 0 0 [\d.]+ ([\d.-]+) ([\d.-]+)\)"/.exec(at), [s, e, f] = m ? m.slice(1).map(Number) : [1, 0, 0];
    return {x: +at.match(/ ?x="([^"]*)"/)![1] * s + e, y: +at.match(/ y="([^"]*)"/)![1] * s + f};
};

test('renderToSVG draws a Latin letter of a vertical column upright, one em below the glyph before it (#3389)', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上Lo', {}], false);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images: new Map(), fontFamily: 'sans-serif'});
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(([, at, t]) => ({t, at, ...onPage(at)}));
    const up = texts.find(e => e.t === '上'), L = texts.find(e => e.t === 'L'), o = texts.find(e => e.t === 'o');
    assert.ok(up && L && o, 'the ideograph and each Latin letter are a <text> of their own: ' + svg);
    assert.ok(!/writing-mode/.test(L.at + o.at), 'a Latin letter is horizontal text, so that it stands upright: ' + L.at);
    assert.equal(L.x, up.x, 'the letter is in the middle of the column');
    // (16 px is one em at the size 16: the ideograph has its baseline 0.88 em below the y of its run, #3462, and the letter is on
    // the baseline of the next em.)
    assert.ok(Math.abs(o.y - L.y - 16) < 0.01, `the next letter is one em lower: ${o.y - L.y}`);
    assert.ok(Math.abs(L.y - (up.y + 0.88 * 16 + 16)) < 0.01, `the letter is on the baseline of the second em: ${L.y}, the run of the ideograph starts at ${up.y}`);
});

// The map draws an upright glyph of a column on the baseline of its square of one em, (10 + 0.38 * 24) / 24 em below the
// top of the square, and one em below the glyph before it. In a run of several glyphs of `writing-mode="vertical-rl"` the
// browser would advance each glyph by the vertical advance of its font, which is not one em in every font: the columns were
// longer or shorter than the map's, and their glyphs ran into the next run (#3474). The browser puts the vertical origin of a
// CJK glyph, 0.88 em above its baseline, at the `y` of a vertical run (#3462). The group of the labels has text-anchor
// "middle", which would center a vertical run on its `y`.
test('renderToSVG puts each upright glyph of a column on the baseline of the map, and a run on its side at its place (#3474)', () => {
    const tr = new Transform(); tr.width = 200; tr.height = 200; tr.set([0, 0], 2, 0, 0);
    const shaped = shape(['format', '上（下 ب', {}], false);
    const src = {font, haloWidth: 0, halo: [0, 0, 0, 0], color: [0, 0, 0, 1], spacing: 0, justify: 0};
    const label = {x: 100, y: 100, angle: 0, size: 16, shaped, src, key: 'k', layer: 'l', tile: 't', ax: 100, ay: 100, depth: 1, opacity: 1};
    const svg = renderSVG({tr, layers: [], items: new Map(), labels: [label as any], images: new Map(), fontFamily: 'sans-serif'});
    const texts = [...svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)].map(([, at, t]) => ({t, at, y: onPage(at).y}));
    // ("（" has its vertical form "︵" in a column.)
    const up = ['上', '︵', '下'].map(ch => texts.find(e => e.t === ch)), side = texts.find(e => e.t.includes('ب'));
    assert.ok(up.every(Boolean) && side, 'each upright glyph is a <text> of its own, and the glyphs on their side a run: ' + svg);
    const top = 100 - shaped.height / 2 * 16 / EM, baseline = top + (10 + EM * 0.38) * 16 / EM;
    up.forEach((e, i) => {
        assert.match(e!.at, /writing-mode="vertical-rl" text-anchor="start"/, `"${e!.t}" is a vertical run that starts at its y`);
        // (16 px is one em at the size 16.)
        assert.ok(Math.abs(e!.y + 0.88 * 16 - (baseline + 16 * i)) < 0.01, `"${e!.t}" has its baseline at ${e!.y + 0.88 * 16}, the map's at ${baseline + 16 * i}`);
    });
    assert.match(side.at, /writing-mode="vertical-rl" text-anchor="start"/, 'the run starts at its y');
    assert.ok(Math.abs(side.y - (top + shaped.columns![0].at[3] * 16 / EM)) < 0.01, `a glyph on its side starts at the top of its place: ${side.y}`);
    // The space before the Arabic run is the gap that the map leaves; SVG would drop it without xml:space.
    assert.equal(side.t[0], ' ', 'the run starts with its space: ' + side.t);
    assert.match(side.at, /xml:space="preserve"/, 'the run keeps its space');
});
