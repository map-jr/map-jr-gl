// The server render draws an upright CJK glyph of a vertical label where the glyph file of the map places it: a font whose
// ideographs sit higher than those of Noto Sans CJK moves the glyph up by the difference (#3674).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderToSVG} from '../../src/server.ts';

/** A glyph file (the protobuf of MapLibre) of the kana U+3041 to U+3096, each one em wide, `height` px high and with its top at `top`. */
function glyphFile(top: number, height: number) {
    const out: number[] = [], varint = (to: number[], v: number) => { for (; v > 127; v = Math.floor(v / 128)) to.push(v & 127 | 128); to.push(v); };
    const field = (to: number[], tag: number, body: number[]) => { to.push(tag); varint(to, body.length); to.push(...body); };
    const stack: number[] = [];
    field(stack, 10, [...new TextEncoder().encode('Test CJK')]);
    for (let code = 0x3041; code <= 0x3096; code++) {
        const g: number[] = [8];
        varint(g, code);
        // (Field 4 the height, 6 the top as a zigzag svarint, 7 the advance.)
        g.push(32); varint(g, height);
        g.push(48); varint(g, top < 0 ? -2 * top - 1 : 2 * top);
        g.push(56); varint(g, 24);
        field(stack, 26, g);
    }
    field(out, 10, stack);
    return new Uint8Array(out);
}

const style = {
    version: 8, glyphs: 'https://glyphs-top.test/{fontstack}/{range}.pbf',
    sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
    layers: [{id: 'l', type: 'symbol', source: 'p', layout: {'text-field': 'あい', 'text-font': ['Test CJK'], 'text-size': 24, 'text-writing-mode': ['vertical'], 'text-allow-overlap': true}}],
};
/** The `y` of each upright glyph of the label, with the glyph file `file`. */
async function ys(file: Uint8Array) {
    const fetch = (async () => new Response(file)) as typeof globalThis.fetch;
    const {svg} = await renderToSVG({style, center: [0, 0], zoom: 2, width: 200, height: 200, fetch});
    return [...svg.matchAll(/<text x="[\d.]+" y="([\d.-]+)" writing-mode="vertical-rl"/g)].map(m => Number(m[1]));
}

test('an upright kana of a vertical label is drawn by the middle of the ink of its glyph file (#3674)', async () => {
    // The middle of the ink (`top` minus half the height) of Noto Sans CJK is -19 px at 24 px: such a file keeps the place.
    const noto = await ys(glyphFile(-9, 20)), higher = await ys(glyphFile(-6, 18)), lower = await ys(glyphFile(-12, 20));
    assert.equal(noto.length, 2, 'the label has two upright glyphs');
    // A middle of -15 is 4 px above that of Noto Sans CJK, and one of -22 is 3 px below it.
    assert.deepEqual(higher.map((y, i) => Math.round((y - noto[i]) * 100) / 100), [-4, -4]);
    assert.deepEqual(lower.map((y, i) => Math.round((y - noto[i]) * 100) / 100), [3, 3]);
});
