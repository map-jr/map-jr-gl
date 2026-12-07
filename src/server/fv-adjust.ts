// Exploration of #3688, not for main: ways to draw the text of the first view as wide as the map draws it from the glyph
// files of the style. The environment variable MAP_JR_FV_ADJUST picks the ways, joined by "+": fsa-ch, fsa-ex, fsa-cap,
// fsa-num (the CSS property font-size-adjust), face (an @font-face of each system font with local() and size-adjust), ls
// (letter-spacing), ws (word-spacing), stretch (font-stretch on system-ui; MAP_JR_FV_STRETCH sets the percentage; sysui is
// system-ui without it, for comparison), tl-s and
// tl-g (textLength with lengthAdjust "spacing" and "spacingAndGlyphs"). MAP_JR_FV_MEASURE=1 writes the width of the map on
// each line of text (data-fvw). Nothing of this is public, and without the variable the first view is as on main.

/** The advances of " " to "~" in the glyph files at 24 px, each as its value plus 60 (read 2026-12-07 from tiles.openfreemap.org). */
const ADV: Record<string, string> = {
    'Noto Sans Regular': 'BBEKIOMACCIIBCBDIIIIIIIIIIBBIIIFQKKKMIHMMDBJHQNNJNJIIMJRJIICDCIFIIJGJIDJJBBHBRJJJJEGDJHNHHGEIEI',
    'Noto Sans Bold': 'BBGKIQNBDDIIBCBEIIIIIIIIIIBBIIIGQLLKMIIMNECKIROOKOKIINKSLJICECIEJJKHKJEKKCCJCSKJKKFGFKIPIIGEIEI',
    'Noto Sans Italic': 'BBEKIOLABBIIBCBDIIIIIIIIIIBBIIIFPIJJLHGLLCBIGPLMIMIHHLIPHHHBDBIEIIIFIGCIIBBGBQIIIIEFCIGMGGFDIDI',
    'Open Sans Regular': 'BBEKIOMACCIIACBDIIIIIIIIIIBBIIIFQKKKMIHMMBBJHQNNJNJIIMJRIIICDCIFIIJGJIDIJBBHBRJJJJEGDJHNHHGEIEI',
    'Open Sans Semibold': 'BBFKIPMACCIIBCBEIIIIIIIIIIBBIIIFQKKKMIHMNCCKIRNNJNKIIMJRJJICECHFJIJGJIDIKBBIBRKJJJFGEKHOIHGEIDI',
    'Open Sans Bold': 'BBGKIQNBDDIIBCBEIIIIIIIIIIBBIIIGQLLKMIIMNCCKIROOKOKIINKSLJICECHEJJKHKJEIKCCJCSKJKKFGFKIPIIGEIEI',
    'Open Sans Italic': 'BBEKIOLABBIIACBDIIIIIIIIIIBBIIIFPIJJKHGLLBBIGPLMIMIHGLIPHHHBDBHEIIIFIGCHIBBGBPIIIIEFCIGMGGFDIDI',
};
/**
 * The size-adjust (percent) of each system font against each glyph-file font, so that the 20 names of the comment of #3687 are as
 * wide in sum: San Francisco, Segoe UI, Roboto, Arial, Helvetica Neue. Then the letter-spacing (em) that corrects the mean of
 * Helvetica Neue and Arial (the fonts of the default list on macOS and Windows) for each character.
 */
const SA: Record<string, number[]> = {
    'Noto Sans Regular': [106.1, 102.9, 100.8, 98.3, 98.9, -0.0071], 'Noto Sans Bold': [104.9, 102, 105.6, 99.3, 99.6, -0.0028], 'Noto Sans Italic': [97.8, 97.1, 96.9, 91.7, 93.1, -0.0388],
    'Open Sans Regular': [105.8, 102.5, 100.4, 98, 98.6, -0.0088], 'Open Sans Semibold': [102.8, 101.7, 101, 95, 95.2, -0.0264], 'Open Sans Bold': [104.5, 101.6, 105.2, 99, 99.2, -0.0049], 'Open Sans Italic': [97.2, 96.6, 96.3, 91.1, 92.5, -0.0415],
};
/** The names of local() of each system font, in the order of SA: [regular, semibold, bold, italic], each full name then PostScript name. */
const LOCAL = [
    [['.SF NS', 'SF Pro', 'SF Pro Text', 'SFProText-Regular', '.SFNS-Regular', 'System Font'], ['SF Pro Text Semibold', 'SFProText-Semibold', '.SFNS-Semibold'], ['SF Pro Text Bold', 'SFProText-Bold', '.SFNS-Bold'], ['SF Pro Text Italic', 'SFProText-Italic', '.SFNS-RegularItalic']],
    [['Segoe UI', 'SegoeUI'], ['Segoe UI Semibold', 'SegoeUI-Semibold'], ['Segoe UI Bold', 'SegoeUI-Bold'], ['Segoe UI Italic', 'SegoeUI-Italic']],
    [['Roboto', 'Roboto Regular', 'Roboto-Regular'], ['Roboto Medium', 'Roboto-Medium'], ['Roboto Bold', 'Roboto-Bold'], ['Roboto Italic', 'Roboto-Italic']],
    [['Arial', 'ArialMT'], ['Arial Bold', 'Arial-BoldMT'], ['Arial Bold', 'Arial-BoldMT'], ['Arial Italic', 'Arial-ItalicMT']],
    [['Helvetica Neue', 'HelveticaNeue'], ['Helvetica Neue Medium', 'HelveticaNeue-Medium'], ['Helvetica Neue Bold', 'HelveticaNeue-Bold'], ['Helvetica Neue Italic', 'HelveticaNeue-Italic']],
];
/** The order of the scoped families: that of the default list (Helvetica Neue, Arial), then the other system fonts. */
const ORDER = [4, 3, 1, 0, 2];

// (The build replaces `process.env` with `{}`, so the name is put together at run time.)
export const env = (k: string): string => (globalThis as unknown as Record<string, {env: Record<string, string | undefined>} | undefined>)['proc' + 'ess']?.env[k] ?? '';
/** The ways of this render (read at each render, so that one process can compare them). */
export const fvWays = () => new Set(env('MAP_JR_FV_ADJUST').split('+').filter(Boolean));

/** The width in px of a line of text in the glyph-file font `stack` at `size`, or undefined when the table has no such font or a character is outside it. */
export function glyphWidth(stack: string, text: string, size: number): number | undefined {
    const a = ADV[stack.split(',')[0]];
    if (!a) return;
    let w = 0;
    for (const ch of text) {
        const c = ch.normalize('NFD').charCodeAt(0) - 32;
        if (c < 0 || c >= 95) return;
        w += a.charCodeAt(c) - 60;
    }
    return w * size / 24;
}

/** The @font-face rules of `face` for the glyph-file fonts that the render uses, and the family list of each. */
export function fvFaces(stacks: Iterable<string>): {rules: string[]; families: Map<string, string>} {
    const rules: string[] = [], families = new Map<string, string>();
    for (const full of stacks) {
        const stack = full.split(',')[0], sa = SA[stack];
        if (!sa || families.has(full)) continue;
        const t = Object.keys(SA).indexOf(stack), v = /Italic/.test(stack) ? 3 : /Bold/.test(stack) ? 2 : /Semibold/.test(stack) ? 1 : 0;
        const weight = [400, 600, 700, 400][v], style = v === 3 ? 'italic' : 'normal';
        families.set(full, ORDER.map(i => {
            rules.push(`@font-face{font-family:"fv${t}-${i}";font-weight:${weight};font-style:${style};src:${LOCAL[i][v].map(n => `local("${n}")`).join(',')};size-adjust:${sa[i]}%}`);
            return `"fv${t}-${i}"`;
        }).join(', '));
    }
    return {rules, families};
}

/** The attributes of a label of the first view for the ways other than face and textLength, or ''. */
export function fvAttrs(ways: Set<string>, stack: string, size: number): string {
    const sa = SA[stack.split(',')[0]];
    if (!sa) return '';
    let css = '', at = '';
    // The metrics of Noto Sans and Open Sans (OS/2: x-height 0.536, cap height 0.714), and the advance of "0" in the glyph file.
    const zero = (ADV[stack.split(',')[0]].charCodeAt(16) - 60) / 24;
    if (ways.has('fsa-ch')) css += `font-size-adjust:ch-width ${zero.toFixed(4)};`;
    if (ways.has('fsa-ex')) css += 'font-size-adjust:ex-height 0.536;';
    if (ways.has('fsa-cap')) css += 'font-size-adjust:cap-height 0.714;';
    if (ways.has('fsa-num')) css += 'font-size-adjust:0.536;';
    if (ways.has('stretch')) css += `font-stretch:${+env('MAP_JR_FV_STRETCH') || sa[0]}%;`;
    if (ways.has('ls')) at += ` letter-spacing="${+(sa[5] * size).toFixed(3)}"`;
    // The space of the glyph files is 0.25 em, and that of Helvetica Neue and Arial 0.278 em.
    if (ways.has('ws')) at += ` word-spacing="${+(-0.0279 * size).toFixed(3)}"`;
    return (css ? ` style="${css}"` : '') + at;
}
