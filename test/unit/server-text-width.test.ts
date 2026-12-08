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

// The widths of 20 names in the fonts of `system-ui` at 24 px, the size at which the map measures every label, in hundredths of an em,
// as Chromium measures them with `measureText` of a 2D canvas (2026-12-07): San Francisco on macOS, and Segoe UI on Windows and Roboto
// (the package `fonts-roboto`) on GitHub's Ubuntu runner, whose weight 600 is its bold file and is left out. San Francisco is wider
// in em at a smaller size; Segoe UI and Roboto are not.
const systemNames = ['New York', 'Zürich', 'Philadelphia', 'San Francisco', 'Rittenhouse Square', 'Brooklyn Bridge', 'Schuylkill Expressway', 'WASHINGTON', 'UNITED STATES', 'Lake Michigan',
    'Market Street', 'I 95', 'Reykjavík', 'São Paulo', '1234 m', 'Upper New York Bay', 'Pennsylvania', 'Fairmount Park', 'East River', 'NORTH ATLANTIC OCEAN'];
const systemFonts: Record<string, number[]> = {
    'San Francisco 400': [409, 277, 524, 606, 842, 680, 941, 650, 712, 623, 579, 167, 405, 425, 328, 884, 564, 643, 425, 1172],
    'Segoe UI 400': [416, 275, 538, 597, 861, 702, 934, 644, 683, 635, 596, 162, 404, 433, 329, 901, 563, 662, 424, 1151],
    'Roboto 400': [423, 280, 545, 627, 868, 698, 970, 648, 719, 645, 600, 164, 413, 449, 337, 900, 585, 680, 441, 1166],
    'San Francisco 600': [429, 293, 557, 638, 893, 720, 1001, 669, 734, 654, 616, 174, 432, 447, 342, 925, 599, 683, 450, 1207],
    'Segoe UI 600': [431, 285, 557, 613, 886, 728, 970, 665, 706, 653, 615, 168, 424, 446, 325, 930, 583, 688, 439, 1187],
    'San Francisco 700': [439, 301, 573, 655, 919, 741, 1031, 679, 745, 670, 635, 178, 445, 458, 349, 945, 617, 704, 462, 1224],
    'Segoe UI 700': [449, 298, 581, 634, 919, 763, 1015, 689, 735, 678, 643, 174, 447, 461, 349, 966, 609, 720, 458, 1228],
    'Roboto 700': [428, 287, 557, 633, 884, 717, 993, 653, 731, 655, 616, 169, 431, 453, 341, 914, 598, 691, 451, 1184],
};

test('a label of the font system-ui gets the widths of the system fonts at 24 px, within 3% on average (#3687)', () => {
    const names: Record<number, string> = {400: 'system-ui Regular', 600: 'system-ui Semibold', 700: 'system-ui Bold'};
    for (const [key, widths] of Object.entries(systemFonts)) {
        const weight = Number(key.slice(-3)), font = `${weight}|system-ui|${names[weight]}`;
        const errors = systemNames.map((s, i) => widths[i] / (new EstimateShaper().shape(s, font, 100, 0, 1.2, 100).width * 100 / EM) - 1);
        const mean = errors.reduce((a, e) => a + Math.abs(e), 0) / errors.length;
        assert.ok(mean <= 0.03, `${key}: the estimate is off by ${(mean * 100).toFixed(1)}% on average (${errors.map(e => (e * 100).toFixed(1)).join(', ')})`);
        errors.forEach((e, i) => assert.ok(Math.abs(e) <= 0.05, `${key}, "${systemNames[i]}": off by ${(e * 100).toFixed(1)}%`));
    }
});

test('a label of Open Sans keeps the widths of Open Sans (#3687)', () => {
    const width = (font: string) => new EstimateShaper().shape('Market Street', font, 100, 0, 1.2, 24).width;
    assert.equal(width('400|Open Sans|Open Sans Regular'), 153);
    assert.equal(width('700|Open Sans|Open Sans Bold'), 166);
    assert.equal(width('400|Noto Sans|Noto Sans Regular,system-ui'), 153, 'only the first name of text-font chooses the table');
});

test('a combining accent of Latin has no width, and a vowel sign of another script keeps its width (#3339, font-faces/complex-scripts)', () => {
    const width = (s: string) => new EstimateShaper().shape(s, '400|Open Sans', 100, 0, 1.2, 24).width;
    assert.equal(width('é'), width('e'), 'e and a combining acute accent are as wide as e');
    assert.ok(width('का') > width('क'), 'the vowel sign aa of Devanagari (U+093E, a spacing mark) adds width');
});

// The widths of Arabic words in px at 24 px, as Chromium 1255 measures them with `measureText` in Noto Sans Arabic
// (the slice of @fontsource/noto-sans-arabic 5.3.0 that the server-vs-map suite loads; 2026-12-06).
const arabic: Record<string, number> = {'مجتمع': 63, 'آپارتمانهای': 99, 'مرتفع': 52, 'مكتبة': 53, 'الإسكندرية': 99, 'بغداد': 48, 'تهران': 50, 'پاکستان': 78, 'الخرطوم': 76};

test('the server estimates the width of Arabic words within 20 % of their joined width (#3463)', () => {
    for (const [s, px] of Object.entries(arabic)) {
        const estimate = new EstimateShaper().shape(s, '400|Open Sans', 100, 0, 1.2, 24).width * 24 / EM;
        assert.ok(Math.abs(estimate / px - 1) <= 0.2, `"${s}": estimated ${estimate.toFixed(1)} px, measured ${px} px`);
    }
    // The first label of text-arabic/wrapped-mixed-and-numbers (text-max-width 9) breaks into the three lines that the map draws.
    assert.deepEqual(new EstimateShaper().shape('شارع الملك فهد بن عبد العزيز في مدينة الرياض', '600|Open Sans', 9, 0, 1.3, 16).lines.map(l => l.text.trim()), ['شارع الملك فهد', 'بن عبد العزيز في', 'مدينة الرياض']);
});

test('a bidi control and an Arabic vowel mark have no width (#3463)', () => {
    const width = (s: string) => new EstimateShaper().shape(s, '400|Open Sans', 100, 0, 1.2, 24).width;
    for (const control of ['​', '‎', '‏', '‪', '‮', '⁦', '⁩']) assert.equal(width(`ab${control}c`), width('abc'), `U+${control.charCodeAt(0).toString(16).toUpperCase()}`);
    assert.equal(width('بِ'), width('ب'), 'a kasra adds no width');
});

test('the vertical forms of CJK punctuation are 1 em wide, as ideographs (#3463)', () => {
    const width = (s: string) => new EstimateShaper().shape(s, '400|Open Sans', 100, 0, 1.2, 24).width;
    for (const ch of ['︐', '︒', '︱', '︵', '﹏']) assert.equal(width(ch), EM, `U+${ch.charCodeAt(0).toString(16).toUpperCase()}`);
});

// The widths in em of Arabic words in Noto Sans Arabic (the font of the server-vs-map suite) at 24 px, as Chromium measures them with
// `measureText` of a 2D canvas (2026-12-08). A letter has a width for each of its forms, which its neighbors decide (#3475).
test('the server estimates the width of Arabic words within 0.05 em, and breaks text-arabic/line-break in 2 lines (#3475)', () => {
    const words: Record<string, number> = {'مجتمع': 2.644, 'آپارتمانهای': 4.157, 'مرتفع': 2.216, 'بغداد': 2.037, 'مستشفى': 3.83, 'الشارع': 2.51, 'خیابان': 2.5};
    for (const [word, em] of Object.entries(words)) {
        const estimate = new EstimateShaper().shape(word, '400|Open Sans', 100, 0, 1.2, 24).width / EM;
        assert.ok(Math.abs(estimate - em) <= 0.05, `"${word}": estimated ${estimate.toFixed(2)} em, measured ${em} em`);
    }
    // The fixture has text-max-width 5 em, which the map breaks into 2 lines.
    const shaped = new EstimateShaper().shape('مجتمع آپارتمانهای مرتفع', '600|Open Sans Semibold', 5, 0, 1.2, 24);
    assert.equal(shaped.lines.length, 2);
});
