// Unit tests for the defaults of `simplify` and `minSize` of a first view (#3412): `renderFirstView` drops more than
// `renderToSVG`, and a value of the layer comes first.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG, renderFirstView} from '../../src/server.ts';

// At zoom 10, one pixel is 360 / 512 / 2^10 degrees. The ring has a vertex every 1.5 pixels and the line one every 0.8
// pixels, each with a zigzag of 1 pixel, which `simplify` 0.6 keeps and 2 or 3 drop. The square has sides of 5 pixels:
// `minSize` 0.8 keeps it, and 6 or 8 drop it.
const px = 360 / 512 / 2 ** 10;
const zig = (n: number, at: (i: number) => [number, number]) => Array.from({length: n}, (_, i) => { const [x, y] = at(i); return [x * px, (y + (i % 2)) * px]; });
const ring = [...zig(60, i => [-90 + i * 1.5, 20]), [0, -40].map(v => v * px), [-90 * px, -40 * px]];
ring.push(ring[0]);
const data = {type: 'FeatureCollection', features: [
    {type: 'Feature', properties: {k: 'area'}, geometry: {type: 'Polygon', coordinates: [ring]}},
    {type: 'Feature', properties: {k: 'small'}, geometry: {type: 'Polygon', coordinates: [[[60, 60], [65, 60], [65, 65], [60, 65], [60, 60]].map(([x, y]) => [x * px, y * px])]}},
    {type: 'Feature', properties: {k: 'line'}, geometry: {type: 'LineString', coordinates: zig(100, i => [-90 + i * 0.8, -80])}},
]};
const styleWith = (ssr?: {fill?: object; line?: object}) => ({version: 8, sources: {g: {type: 'geojson', data}}, layers: [
    {id: 'bg', type: 'background', paint: {'background-color': '#ffffff'}},
    {id: 'fill', type: 'fill', source: 'g', filter: ['!=', ['get', 'k'], 'line'], paint: {'fill-color': '#ff0000'}, ...(ssr?.fill && {metadata: {'map-jr:first-view': ssr.fill}})},
    {id: 'line', type: 'line', source: 'g', filter: ['==', ['get', 'k'], 'line'], paint: {'line-color': '#0000ff', 'line-width': 1}, ...(ssr?.line && {metadata: {'map-jr:first-view': ssr.line}})},
]});
const view = {center: [0, 0] as [number, number], zoom: 10, width: 300, height: 300};
/** The paths of one color: their count and the numbers in their `d`, which grow with the vertices. */
const paths = (svg: string, attr: string) => {
    const d = [...svg.matchAll(/<path [^>]*>/g)].map(m => m[0]).filter(p => p.includes(attr)).map(p => /\bd="([^"]*)"/.exec(p)?.[1] ?? '');
    return {count: d.length, numbers: d.join(' ').match(/-?[\d.]+/g)?.length ?? 0};
};
const shapes = (svg: string) => ({fill: paths(svg, 'fill="#ff0000"'), line: paths(svg, 'stroke="#0000ff"')});

test('renderFirstView: fills get simplify 3 and minSize 8, lines simplify 2; renderToSVG keeps 0.6 and 0.8 (#3412)', async () => {
    const full = shapes((await renderToSVG({style: styleWith(), ...view})).svg);
    const first = shapes((await renderFirstView({style: styleWith(), ...view})).html);
    assert.ok(full.fill.numbers > 0 && full.line.numbers > 0, 'renderToSVG draws the fill and the line');
    // renderToSVG keeps the small square and the zigzag; the first view drops the square and most vertices.
    const fullSmall = (await renderToSVG({style: styleWith(), ...view, overrides: {fill: {minSize: 6}}})).svg;
    assert.ok(shapes(fullSmall).fill.numbers < full.fill.numbers, 'the square of 5 pixels is drawn by renderToSVG (minSize 0.8)');
    assert.ok(first.fill.numbers < full.fill.numbers / 2, `the first view simplifies the fill: ${first.fill.numbers} numbers against ${full.fill.numbers}`);
    assert.ok(first.line.numbers < full.line.numbers / 2, `the first view simplifies the line: ${first.line.numbers} numbers against ${full.line.numbers}`);
    const firstSquare = shapes((await renderFirstView({style: styleWith(), ...view, overrides: {fill: {minSize: 0.8}}})).html);
    assert.ok(firstSquare.fill.numbers > first.fill.numbers, 'minSize 8 is the default of a first view: with minSize 0.8 it draws the square');
});

test('renderFirstView: simplify and minSize of the layer come before the defaults of a first view (#3412)', async () => {
    const full = (await renderToSVG({style: styleWith(), ...view})).svg;
    const own = {simplify: 0.6, minSize: 0.8};
    // By `map-jr:first-view` of the layer, and by `overrides`: the geometry of renderToSVG (at its `precision` of 0.25 pixel, #3668).
    const bySSR = (await renderFirstView({style: styleWith({fill: own, line: own}), ...view, precision: 0.25})).html;
    const byOverrides = (await renderFirstView({style: styleWith(), ...view, overrides: {fill: own, line: own}, precision: 0.25})).html;
    assert.deepEqual(shapes(bySSR), shapes(full));
    assert.deepEqual(shapes(byOverrides), shapes(full));
});

/** The style of `styleWith` with `map-jr:first-view` at its root (#3711). */
const rootWith = (root: object, ssr?: {fill?: object; line?: object}) => ({...styleWith(ssr), metadata: {'map-jr:first-view': root}});

// (`firstView: true` applies the key of the style in `renderToSVG` (#4577). `fine` at the root gives the fills and the lines the
// defaults of `renderToSVG` in place of the coarser defaults of `firstView`.)
const fv = {...view, firstView: true}, fine = {simplify: 0.6, minSize: 0.8};

test('minSize at the root of the style is the default of each layer, and a value of the layer overrides it (#3711)', async () => {
    const full = shapes((await renderToSVG({style: styleWith(), ...view})).svg);
    assert.deepEqual(shapes((await renderToSVG({style: rootWith(fine), ...fv})).svg), full);
    // The square of 5 pixels goes with a root minSize of 6, as with a minSize of 6 in the layer.
    const byRoot = shapes((await renderToSVG({style: rootWith({...fine, minSize: 6}), ...fv})).svg);
    assert.deepEqual(byRoot, shapes((await renderToSVG({style: styleWith({fill: {...fine, minSize: 6}, line: {...fine, minSize: 6}}), ...fv})).svg));
    assert.ok(byRoot.fill.numbers < full.fill.numbers, 'a root minSize of 6 drops the square');
    // The layer, and `overrides`, override the root; without `firstView` and with `overrides: false`, the render ignores it.
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({...fine, minSize: 6}, {fill: {minSize: 0.8}}), ...fv})).svg).fill, full.fill);
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({...fine, minSize: 6}), ...fv, overrides: {fill: {minSize: 0.8}}})).svg).fill, full.fill);
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({minSize: 6}), ...view})).svg), full);
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({...fine, minSize: 6}), ...fv, overrides: false})).svg), shapes((await renderToSVG({style: styleWith(), ...fv})).svg));
    // A first view takes the root in place of its default of 8 pixels for fills.
    const first = shapes((await renderFirstView({style: styleWith(), ...view})).html).fill;
    assert.ok(shapes((await renderFirstView({style: rootWith({minSize: 0.8}), ...view})).html).fill.numbers > first.numbers, 'a root minSize of 0.8 keeps the square in a first view');
});

test('simplify at the root of the style is the default of each fill and line layer, and a value of the layer overrides it (#3711)', async () => {
    const full = shapes((await renderToSVG({style: styleWith(), ...view})).svg);
    const byRoot = shapes((await renderToSVG({style: rootWith({...fine, simplify: 3}), ...fv})).svg);
    assert.deepEqual(byRoot, shapes((await renderToSVG({style: styleWith({fill: {...fine, simplify: 3}, line: {...fine, simplify: 3}}), ...fv})).svg));
    assert.ok(byRoot.fill.numbers < full.fill.numbers / 2 && byRoot.line.numbers < full.line.numbers / 2, 'a root simplify of 3 drops vertices');
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({...fine, simplify: 3}, {line: {simplify: 0.6}}), ...fv})).svg).line, full.line);
    assert.deepEqual(shapes((await renderToSVG({style: rootWith({simplify: 3}), ...view})).svg), full);    // `firstView: true` gives `renderToSVG` the coarser defaults of a first view, and `firstView: false` those of `renderToSVG` (#4577).
    const coarse = shapes((await renderToSVG({style: styleWith(), ...fv})).svg);
    assert.ok(coarse.fill.numbers < full.fill.numbers / 2 && coarse.line.numbers < full.line.numbers / 2, 'firstView: true simplifies the fill and the line');
    assert.deepEqual(shapes((await renderFirstView({style: styleWith(), ...view, firstView: false, precision: 0.25})).html), full);
});
