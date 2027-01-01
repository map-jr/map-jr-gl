// A label of a `format` expression is written with a <tspan> for each section, with its own size, color and font (#3197).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EngineTransform as Transform} from '../../src/geo/engine-transform.ts';
import {compileLayer} from '../../src/style/style.ts';
import {compileExpr} from '../../src/style/expr.ts';
import {BASELINE, EM, EstimateShaper, lineMiddle, loadColumns} from '../../src/labels/text.ts';
import {renderSVG} from '../../src/server/svg.ts';

const draw = (format: unknown[], halo = 0) => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 3, 0, 0);
    const L = compileLayer({id: 'l', type: 'symbol', source: 's', layout: {'text-field': format}} as any)!;
    const text = compileExpr(format as any, {dd: false, zoom: false})({zoom: 0, f: null} as any) as string;
    const shaped = new EstimateShaper().shape(text, '400|Open Sans', 10, 0);
    const src = {font: '400|Open Sans', color: [0, 0, 0, 1], halo: [1, 1, 1, halo ? 1 : 0], haloWidth: halo, haloBlur: 0, spacing: 0, justify: 0.5};
    return renderSVG({tr, layers: [L], items: new Map(), labels: [{shaped, src, size: 16, x: 100, y: 50, angle: 0} as any], fontFamily: 'sans-serif'});
};

test('each section of a format label is a tspan with its own size and color', () => {
    const svg = draw(['format', 'Big', {'font-scale': 2, 'text-color': '#ff0000'}, ' small', {'font-scale': 1, 'text-color': '#0000ff'}]);
    const spans = [...svg.matchAll(/<tspan([^>]*)>([^<]*)<\/tspan>/g)];
    assert.equal(spans.length, 2, svg);
    assert.match(spans[0][1], /font-size="32"/); assert.match(spans[0][1], /fill="#ff0000"/); assert.equal(spans[0][2], 'Big');
    assert.match(spans[1][1], /font-size="16"/); assert.match(spans[1][1], /fill="#0000ff"/); assert.equal(spans[1][2], ' small');
});

test('the font of a section is mapped as the font of the layer, and the text is escaped', () => {
    const svg = draw(['format', 'a<b', {'text-font': ['literal', ['Arial Bold']]}, '&c', {'text-color': '#00ff00'}]);
    assert.match(svg, /<tspan font-size="16" font-family="[^"]*Arial[^"]*"[^>]*>a&#60;b<\/tspan>/);
    assert.match(svg, />&#38;c<\/tspan>/);
});

// As in MapLibre GL JS, the halo of a section is wider by its font-scale (#4028).
test('the halo of a section with a font-scale is wider by that scale', () => {
    const svg = draw(['format', 'Big', {'font-scale': 2}, ' small', {}], 4);
    const spans = [...svg.matchAll(/<tspan([^>]*)>([^<]*)<\/tspan>/g)];
    assert.match(spans[0][1], /stroke-width="16"/, svg);
    assert.doesNotMatch(spans[1][1], /stroke-width/, svg);
    assert.match(svg, /<text[^>]* stroke-width="8"/, svg);
});

// The map draws a glyph of a section at the baseline of its line plus its `dy`, which has the "font-scale", the line height and "vertical-align".
test('the sections of a label are at the height of the map at each line height, at a point and along a line (#6007)', () => {
    for (const lineHeight of [1, 1.2, 1.8]) for (const curve of [false, true]) {
        const text = compileExpr(['format', 'A', {'font-scale': 2}, 'b', {'vertical-align': 'top'}] as any, {dd: false, zoom: false})({zoom: 0, f: null} as any) as string;
        const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 3, 0, 0);
        const shaped = new EstimateShaper().shape(text, '400|Open Sans', 10, 0, lineHeight), dy = shaped.lines[0].glyphs!.map(g => g.dy!);
        const src = {font: '400|Open Sans', color: [0, 0, 0, 1], halo: [1, 1, 1, 0], haloWidth: 0, haloBlur: 0, spacing: 0, justify: 0.5};
        const L = compileLayer({id: 'l', type: 'symbol', source: 's', layout: {'text-field': 'A'}} as any)!;
        const svg = renderSVG({tr, layers: [L], items: new Map(), labels: [{shaped, src, size: 24, x: 100, y: 50, angle: 0, ...curve && {curve: [-20, 0, 0, 20, 0, 0]}} as any], fontFamily: 'sans-serif'});
        const y = svg.match(/<text[^>]* y="([^"]*)"/)![1].split(' ').map(Number);
        let moved = 0;
        const at = curve ? y.map(v => v - 50) : [...svg.matchAll(/<tspan[^>]*?(?: dy="([^"]*)")?>/g)].map(t => y[0] - 50 - lineMiddle(shaped, 0) - BASELINE * EM * 2 + (moved += +(t[1] ?? 0)));
        assert.equal(at.length, 2, svg);
        at.forEach((v, i) => assert.ok(Math.abs(v - dy[i]) < 0.02, `line height ${lineHeight}, ${curve ? 'line' : 'point'}, section ${i}: ${v} is not ${dy[i]}`));
    }
});

test('a label without sections has no tspan', () => {
    assert.doesNotMatch(draw(['format', 'plain']), /<tspan/);
});

// A label along a line and a label in vertical columns take the style of each section too (#3324).
const drawAs = (format: unknown[], extra: (shaped: any) => object, vertical = false) => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 3, 0, 0);
    const L = compileLayer({id: 'l', type: 'symbol', source: 's', layout: {'text-field': format}} as any)!;
    const text = compileExpr(format as any, {dd: false, zoom: false})({zoom: 0, f: null} as any) as string;
    const shaper = new EstimateShaper();
    const shaped = vertical ? shaper.vertical(text, '400|Open Sans', 10, 0)! : shaper.shape(text, '400|Open Sans', 10, 0);
    const src = {font: '400|Open Sans', color: [0, 0, 0, 1], halo: [0, 0, 0, 0], haloWidth: 0, haloBlur: 0, spacing: 0, justify: 0.5};
    return renderSVG({tr, layers: [L], items: new Map(), labels: [{shaped, src, size: 16, x: 100, y: 50, angle: 0, ...extra(shaped)} as any], fontFamily: 'sans-serif'});
};
const red = ['format', 'ab', {'text-color': '#ff0000', 'font-scale': 2}, 'cd', {}];
const curve = (shaped: any) => ({curve: shaped.lines[0].chars.flatMap((_: string, i: number) => [i * 10, 0, 0.1])});

test('a label along a line has the color and size of each section', () => {
    const svg = drawAs(red, curve);
    assert.match(svg, /<tspan font-size="32" fill="#ff0000">ab<\/tspan><tspan font-size="16">cd<\/tspan>/, svg);
    // (Each glyph is its `dy` below its place on the line, which is turned by 0.1 rad; #6007.)
    assert.match(svg, /x="99.74 109.74 119.97 129.97"/);
});

test('a label along a line on a tilted map has the color and size of each section', () => {
    const svg = drawAs(red, shaped => ({...curve(shaped), ground: shaped.lines[0].chars.flatMap(() => [1, 0, 1])}));
    assert.equal([...svg.matchAll(/<tspan font-size="32" fill="#ff0000">[ab]<\/tspan>/g)].length, 2, svg);
    assert.equal([...svg.matchAll(/<tspan font-size="16">[cd]<\/tspan>/g)].length, 2, svg);
});

test('a vertical label has the color and size of each section', async () => {
    await loadColumns();
    const svg = drawAs(['format', '地図', {'text-color': '#ff0000', 'font-scale': 2}, '東京', {}], () => ({}), true);
    // (Each upright glyph of a column is a <text> of its own, #3474.)
    for (const ch of '地図') assert.match(svg, new RegExp(`<tspan font-size="32" fill="#ff0000">${ch}</tspan></text>`), svg);
    for (const ch of '東京') assert.match(svg, new RegExp(`<tspan font-size="16">${ch}</tspan></text>`), svg);
    assert.doesNotMatch(svg, /text-orientation/, svg);
});
