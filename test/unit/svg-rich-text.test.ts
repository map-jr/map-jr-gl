// A label of a `format` expression is written with a <tspan> for each section, with its own size, color and font (#3197).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Transform} from '../../src/geo/geo.ts';
import {compileLayer} from '../../src/style/style.ts';
import {compileExpr} from '../../src/style/expr.ts';
import {EstimateShaper} from '../../src/labels/text.ts';
import {renderSVG} from '../../src/server/svg.ts';

const draw = (format: unknown[]) => {
    const tr = new Transform(); tr.width = 200; tr.height = 100; tr.set([0, 0], 3, 0, 0);
    const L = compileLayer({id: 'l', type: 'symbol', source: 's', layout: {'text-field': format}} as any)!;
    const text = compileExpr(format as any, {dd: false, zoom: false})({zoom: 0, f: null} as any) as string;
    const shaped = new EstimateShaper().shape(text, '400|Open Sans', 10, 0);
    const src = {font: '400|Open Sans', color: [0, 0, 0, 1], halo: [0, 0, 0, 0], haloWidth: 0, haloBlur: 0, spacing: 0, justify: 0.5};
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

test('a label without sections has no tspan', () => {
    assert.doesNotMatch(draw(['format', 'plain']), /<tspan/);
});
