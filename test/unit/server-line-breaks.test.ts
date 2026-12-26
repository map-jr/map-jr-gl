// The server render breaks a label into lines at the same places as the map (#5517).
import {test} from 'node:test';
import assert from 'node:assert/strict';

// A canvas whose capitals are wide and whose other characters are narrow, in 48ths of the font size, and wider in bold.
class Canvas {
    canvas = {width: 1, height: 128}; font = '';
    getContext() { return this; }
    clearRect() {}
    fillText() {}
    measureText(t: string) {
        const size = Number(/([\d.]+)px/.exec(this.font)![1]) / 48, heavy = /^(\w+ )?700/.test(this.font) ? 3 : 0;
        const width = [...t].reduce((w, c) => w + (/[A-Z]/.test(c) ? 44 : c === ' ' ? 10 : 20) + heavy, 0) * size;
        return {width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width, actualBoundingBoxAscent: 36 * size, actualBoundingBoxDescent: 8 * size};
    }
}
(globalThis as any).OffscreenCanvas = Canvas;
const {EstimateShaper, GlyphAtlas} = await import('../../src/labels/text.ts');
const {fontKey} = await import('../../src/style/resolve.ts');
const {renderToSVG} = await import('../../src/server.ts');

const names = ['Niwot Mountain', 'Niwot Ridge', 'Longs Peak', 'Mount Audubon', 'Arapaho Pass', 'South Boulder Peak', 'Saint Vrain Mountain', 'Sugarloaf Mountain', 'MMM WWW'];
const widths = [5, 6, 7, 8, 9, 10];

/** The lines of a label of `renderToSVG`. */
async function lines(text: string, font: string[], maxWidth: number, more: object = {}, options: object = {}) {
    const style = {version: 8, ...more, sources: {p: {type: 'geojson', data: {type: 'Point', coordinates: [0, 0]}}},
        layers: [{id: 'l', type: 'symbol', source: 'p', layout: {'text-field': text, 'text-font': font, 'text-size': 12, 'text-max-width': maxWidth}}]};
    const {svg} = await renderToSVG({style, center: [0, 0], zoom: 2, width: 400, height: 300, ...options} as never);
    return [...svg.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(m => m[1].replace(/<[^>]*>/g, ''));
}

test('in a browser, a label of a style without glyphs breaks where the canvas of the map breaks it (#5517)', async () => {
    const map = new GlyphAtlas('sans-serif'), estimate = new EstimateShaper();
    let moved = 0;
    for (const font of [['system-ui Regular', 'sans-serif'], ['Open Sans Bold']]) for (const w of widths) for (const name of names) {
        const of = (s: {shape: typeof map.shape}) => s.shape(name, fontKey(font), w, 0).lines.map(l => l.text);
        assert.deepEqual(await lines(name, font, w), of(map), `${name} in ${font[0]} at ${w} em`);
        if (of(map).join() !== of(estimate).join()) moved++;
    }
    assert.ok(moved > 0, 'the estimate breaks some of these labels at another place');
});

/** A glyph file (the protobuf of MapLibre) with the characters " " to "~", with no bitmap: capitals are 20 px wide, the others 11. */
function glyphFile() {
    const glyphs = Array.from({length: 95}, (_, i) => i + 32).flatMap(c => [26, 4, 8, c, 56, c > 64 && c < 91 ? 20 : 11]);
    return new Uint8Array([10, glyphs.length % 128 + 128, glyphs.length >> 7, ...glyphs]);
}

test('a label of a style with glyphs breaks where the map breaks it with the same glyph files (#5517)', async () => {
    const glyphs = 'https://line-breaks.test/{fontstack}/{range}.pbf', fetch = async () => new Response(glyphFile());
    const map = new GlyphAtlas('sans-serif'), key = fontKey(['Test Sans']);
    map.fetchGlyphs = fetch; map.setGlyphs(glyphs);
    map.shape('a', key, 5, 0);
    await new Promise<void>(done => { map.onGlyphs = done; });
    for (const w of widths) for (const name of names) assert.deepEqual(await lines(name, ['Test Sans'], w, {glyphs}, {fetch}), map.shape(name, key, w, 0).lines.map(l => l.text), `${name} at ${w} em`);
});

test('without a canvas that measures text, a label keeps the estimate (#5517)', async () => {
    const estimate = new EstimateShaper().shape('MMM WWW', fontKey(['system-ui Regular']), 5, 0).lines.map(l => l.text);
    for (const other of [undefined, class { getContext() { return null; } }, class { getContext() { throw new Error('no 2d'); } }]) {
        (globalThis as any).OffscreenCanvas = other;
        try { assert.deepEqual(await lines('MMM WWW', ['system-ui Regular'], 5), estimate); } finally { (globalThis as any).OffscreenCanvas = Canvas; }
    }
});
