// The first view gives each straight line of a label whose advances come from the glyph files of the style the width that the
// map draws (`textLength`), so that a label keeps its width when the map takes over (#3688).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderFirstView, renderToSVG} from '../../src/server.ts';

/** A glyph file (the protobuf of MapLibre) with a glyph of no bitmap and the advance `advance(code)` for each code of `codes`. */
function glyphFile(codes: number[], advance: (code: number) => number) {
    const out: number[] = [], varint = (to: number[], v: number) => { for (; v > 127; v = Math.floor(v / 128)) to.push(v & 127 | 128); to.push(v); };
    const field = (to: number[], tag: number, body: number[]) => { to.push(tag); varint(to, body.length); to.push(...body); };
    const stack: number[] = [];
    field(stack, 10, [...new TextEncoder().encode('Test Sans')]);
    for (const code of codes) {
        const g: number[] = [8];
        varint(g, code);
        g.push(56); varint(g, advance(code));
        field(stack, 26, g);
    }
    field(out, 10, stack);
    return new Uint8Array(out);
}

const advance = (code: number) => 10 + code % 7, sum = (text: string) => [...text].reduce((w, c) => w + advance(c.codePointAt(0)!), 0);
// Each glyph file has every character of its range, except the files of "Broken Sans", which fail.
const fetch = (async (url: string) => {
    if (url.includes('Broken')) return new Response('not found', {status: 404});
    const from = Number(/\/(\d+)-\d+\.pbf$/.exec(url)![1]);
    return new Response(glyphFile(Array.from({length: 256}, (_, i) => from + i), advance));
}) as typeof globalThis.fetch;

/** Labels at 24 px (so 1 px for each unit of an advance), each at a place of its own, by the name of the feature. */
const labels: [name: string, layout?: Record<string, unknown>, geometry?: object][] = [
    ['Market Street'],
    ['Spaced', {'text-letter-spacing': 0.1}],
    ['upper case', {'text-transform': 'uppercase'}],
    ['A'],
    ['שלום עולם'],
    ['Rittenhouse Square', {'text-max-width': 5}],
    ['Failed File', {'text-font': ['Broken Sans']}],
    ['Along The Line', {'symbol-placement': 'line'}, {type: 'LineString', coordinates: [[-50, -40], [50, -40]]}],
    ['東京', {'text-writing-mode': ['vertical']}],
    ['Image Park', {'text-field': ['format', ['image', 'dot'], {}, ' Image Park', {}]}],
];
const style = (glyphs = true) => ({
    version: 8, ...glyphs && {glyphs: 'https://glyphs.test/{fontstack}/{range}.pbf'},
    sources: Object.fromEntries(labels.map(([name, , geometry], i) => [`s${i}`, {type: 'geojson', data: {type: 'Feature', properties: {name}, geometry: geometry ?? {type: 'Point', coordinates: [-50 + (i % 3) * 50, 60 - Math.floor(i / 3) * 30]}}}])),
    layers: labels.map(([, layout], i) => ({id: `l${i}`, type: 'symbol', source: `s${i}`, layout: {'text-field': ['get', 'name'], 'text-font': ['Test Sans'], 'text-size': 24, 'text-allow-overlap': true, ...layout}})),
});
const view = {center: [0, 10] as [number, number], zoom: 2, width: 1200, height: 800, fetch, resolveImage: () => ({svg: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>', width: 10, height: 10})};
/** The opening tags of the <text> elements whose text is `text`. */
const texts = (html: string, text: string) => [...html.matchAll(/<text [^>]*>([^<]*(?:<tspan[^>]*>[^<]*<\/tspan>)*[^<]*)<\/text>/g)].filter(m => m[1].replace(/<[^>]*>/g, '') === text).map(m => m[0].slice(0, m[0].indexOf('>') + 1));
const length = (tag: string) => Number(/ textLength="([\d.]+)"/.exec(tag)?.[1]);

test('a line whose advances come from glyph files has the width of the map as textLength in the first view, and no other text has one (#3688)', async () => {
    const warn = console.warn;
    console.warn = () => {};
    try {
        const {html} = await renderFirstView({style: style(), ...view});
        const one = (text: string) => { const found = texts(html, text); assert.equal(found.length, 1, `one <text> of "${text}": ${found.join(' ')}`); return found[0]; };
        assert.equal(length(one('Market Street')), sum('Market Street'));
        // The width of the map has the letter spacing between the glyphs (0.1 em, 2.4 px), and the line leaves out `letter-spacing`.
        const spaced = one('Spaced');
        assert.ok(Math.abs(length(spaced) - (sum('Spaced') + 5 * 2.4)) < 0.1, spaced);
        assert.doesNotMatch(spaced, /letter-spacing/);
        assert.equal(length(one('UPPER CASE')), sum('UPPER CASE'), 'the width is that of the transformed text');
        assert.equal(length(one('Rittenhouse')), sum('Rittenhouse'), 'each line of a label has its own width');
        assert.equal(length(one('Square')), sum('Square'));
        for (const text of ['A', 'שלום עולם', 'Failed File']) assert.doesNotMatch(one(text), /textLength/, text);
        // A label along a line and a vertical column draw each glyph at its own place, and a line with an image has a place for the image.
        assert.ok(html.includes('>Along The Line</text>') && html.includes('>東</text>') && html.includes('> Image Park</text>'), 'the other labels are drawn');
        assert.equal((html.match(/textLength=/g) ?? []).length, 5, 'only the five lines above have textLength');
    } finally { console.warn = warn; }
});

test('renderToSVG and a style without glyphs write no textLength, and keep letter-spacing (#3688)', async () => {
    const warn = console.warn;
    console.warn = () => {};
    try {
        const {svg} = await renderToSVG({style: style(), ...view});
        assert.doesNotMatch(svg, /textLength/);
        assert.match(texts(svg, 'Spaced')[0], /letter-spacing="2\.4"/);
        assert.doesNotMatch((await renderFirstView({style: style(false), ...view})).html, /textLength/);
    } finally { console.warn = warn; }
});

// San Francisco (`system-ui` on macOS) is 10% wider at 11 px than at 24 px, at which the map draws its glyphs (#3691).
test('the text of a label is drawn at 24 px and scaled to its size about its place, as the map draws its glyphs (#3691)', async () => {
    const warn = console.warn;
    console.warn = () => {};
    try {
        const sized = (glyphs: boolean) => { const st = style(glyphs); for (const l of st.layers) l.layout['text-size'] = 12; return st; }, small = sized(true);
        for (const glyphs of [true, false]) {
            const {html} = await renderFirstView({style: sized(glyphs), ...view});
            // (Without geometricPrecision, WebKit takes the widths of the size on the screen.)
            assert.match(html, /<g font-family="[^"]*" text-anchor="middle" paint-order="stroke" stroke-linejoin="round" text-rendering="geometricPrecision">/);
            assert.doesNotMatch(html, /font-size="(?!24")/, 'every text and section is at 24 px');
            const tag = texts(html, 'Market Street')[0], m = / x="([\d.]+)" y="([\d.]+)" transform="matrix\(0\.5 0 0 0\.5 ([\d.]+) ([\d.]+)\)"/.exec(tag);
            assert.ok(m, tag);
            // The scale keeps the anchor of the label in its place: the middle of the line (x), and on the page the baseline is less
            // than one em of 12 px below the anchor (the point that the scale keeps, `ty / (1 - 0.5)`).
            const anchorY = +m[4] * 2, baseline = +m[2] * 0.5 + +m[4];
            assert.ok(Math.abs(+m[1] * 0.5 + +m[3] - +m[1]) < 0.01 && baseline > anchorY && baseline < anchorY + 12, tag);
            // The width that the map draws is in the units of 24 px, so it is half of that on the page.
            if (glyphs) assert.equal(length(tag), sum('Market Street'));
            else assert.doesNotMatch(tag, /textLength/);
            // A label along a line has its places in the same frame.
            assert.match(html, /<text text-anchor="start" xml:space="preserve" x="[^"]*" y="[^"]*" transform="matrix\(0\.5 0 0 0\.5 [^"]*\)" rotate=/);
        }
        // renderToSVG scales the text too, and keeps the hinting of the text (no `text-rendering`).
        const {svg} = await renderToSVG({style: small, ...view});
        assert.match(texts(svg, 'Market Street')[0], /transform="matrix\(0\.5 0 0 0\.5 [^"]*\)" font-size="24"/);
        assert.doesNotMatch(svg, /text-rendering/);
    } finally { console.warn = warn; }
});
