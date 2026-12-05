import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EM, EstimateShaper} from '../../src/labels/text.ts';

const strings = ['WIDE', 'ASDF', 'Main Street', 'Avenue des Champs-Élysées', 'Port of Seattle 1234', 'mmmm iiii'];
// The widths of the strings in px, as the map draws them (2026-12-05):
// - weight 400: what Chromium 1255 measures with `measureText` of a 2D canvas in the woff2 file of Open Sans that
//   the server-vs-map suite (test/conformance/render-server.mjs) loads (fonts.gstatic.com, opensans/v44);
// - weight 600: the sums of the advances in the glyph file of the render-test fixtures that most of them name
//   ("Open Sans Semibold,Arial Unicode MS Bold/0-255.pbf" of MapLibre GL JS), which the map draws with at 24 px.
const measured: Record<string, number[]> = {
    '400/16': [40, 39, 87, 213, 148, 80],
    '400/24': [59, 57, 129, 312, 219, 118],
    '600/16': [59, 57, 129, 309, 215, 118].map(w => w * 16 / 24),
    '600/24': [59, 57, 129, 309, 215, 118],
};

test('the server estimates the width of Latin text within 5 % of the width that the map draws (#3339)', () => {
    for (const [key, widths] of Object.entries(measured)) {
        const [weight, px] = key.split('/').map(Number);
        strings.forEach((s, i) => {
            const estimate = new EstimateShaper().shape(s, `${weight}|Open Sans`, 100, 0, 1.2, px).width * px / EM;
            assert.ok(Math.abs(estimate / widths[i] - 1) <= 0.05, `"${s}" at ${px} px, weight ${weight}: estimated ${estimate.toFixed(1)} px, measured ${widths[i]} px`);
        });
    }
});

test('a combining accent of Latin has no width, and a vowel sign of another script keeps its width (#3339, font-faces/complex-scripts)', () => {
    const width = (s: string) => new EstimateShaper().shape(s, '400|Open Sans', 100, 0, 1.2, 24).width;
    assert.equal(width('é'), width('e'), 'e and a combining acute accent are as wide as e');
    assert.ok(width('का') > width('क'), 'the vowel sign aa of Devanagari (U+093E, a spacing mark) adds width');
});
