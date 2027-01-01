// Vertical text (`text-writing-mode` with "vertical"): the code that only a map with such a layer and upright text needs.
// It is the part `vertical` of the worker, which loads on demand (see parts.ts and `vertical` in text.ts). `vertical` runs as a
// method of the shaper (`fn.call(this, ...)`), and the build gives each `this.name` the same short name in every file.
import {EM, RTL, RUNS, UPRIGHT, graphemes, type Glyph, type Shaped} from './text.ts';
import {columnSteps} from './placement.ts';

const NEUTRAL = /[\xA7\xA9\xAE\xB1\xBC-\xBE\xD7\xF7\u2016\u2020\u2021\u2030\u2031\u203b\u203c\u2042\u2047-\u2049\u2051\u2100-\u218f\u221e\u2234\u2235\u2300-\u2307\u230c-\u231f\u2324-\u2328\u232b\u237d-\u239a\u23be-\u23cd\u23cf\u23d1-\u23db\u23e2-\u2422\u2424-\u24ff\u25a0-\u2619\u2620-\u2767\u2776-\u2793\u2b12-\u2b2f\u2b50-\u2b59\u2bb8-\u2beb\u3000-\u303f\u30a0-\u30ff\ue000-\uf8ff\ufe30-\ufe6f\uff00-\uffef\ufffc\ufffd]/;
// The punctuation that has a vertical form, and that form at the same place of the second string (`verticalizedCharacterMap`).
const PUNCT = '!#$%&()*+,-./:;<=>?@[\\]^_`{|}~¢£¥¦¬¯–—‘’“”…⋯‧₩、。〈〉《》「」『』【】〔〕〖〗！（），－．：；＜＞？［］＿｛｜｝｟｠｡｢｣';
const PUNCT_V = '︕＃＄％＆︵︶＊＋︐︲・／︓︔︿＝﹀︖＠﹇＼﹈＾︳｀︷―︸～￠￡￥￤￢￣︲︱﹃﹄﹁﹂︙︙・￦︑︒︿﹀︽︾﹁﹂﹃﹄︻︼︹︺︗︘︕︵︶︐︲・︓︔︿﹀︖﹇﹈︳︷―︸︵︶︒﹁﹂';
/** Arabic: in a column, as in MapLibre GL JS, it lies on its side like whitespace. */
const ARABIC = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/, SIDEWAYS = new RegExp(`\\s|${ARABIC.source}`);

/**
 * The parts of a line of vertical text that has a script the browser shapes: each run of Arabic is one part, which lies on
 * its side in the column. A run of another right-to-left script (Hebrew) is a part for each grapheme, in the order of the
 * screen (the reverse of the text), which stand upright in the column as in MapLibre GL JS, and each other character is a
 * part of its own. When the text starts with a
 * right-to-left letter, the runs go in the reverse order, as the bidirectional algorithm of MapLibre GL JS puts them.
 */
export function runs(text: string, rtl: boolean): string[] {
    const segments = text.split(RUNS).filter(p => p);
    return (rtl ? segments.reverse() : segments).flatMap(p => RTL.test(p) && ARABIC.test(p) ? [p] : RTL.test(p) ? graphemes(p).reverse() : graphemes(p));
}
/**
 * Punctuation in the vertical form where its neighbors are not letters that lie on their side, as MapLibre GL JS does
 * (`verticalizePunctuation`): "（" becomes "︵".
 */
function verticalize(text: string): string {
    return verticalized(Array.from(text)).join('');
}
/** The characters `cs` with the vertical form of their punctuation (see `verticalize`). */
function verticalized(cs: string[]): string[] {
    const sideways = (c?: string) => c !== undefined && !PUNCT.includes(c) && !UPRIGHT.test(c) && !NEUTRAL.test(c);
    // (The "|" of a style mark, `\ue002scale|font|color|align\ue003`, stays: it is not text.)
    let mark = false;
    return cs.map((c, i) => { if (c === '\ue002') mark = true; else if (c === '\ue003') mark = false; const k = PUNCT.indexOf(c); return k >= 0 && !mark && !sideways(cs[i - 1]) && !sideways(cs[i + 1]) ? PUNCT_V[k] : c; });
}
/**
 * Gives the vertical form to each punctuation character of `cs` that does not stand upright (`vu`) and whose neighbors do,
 * or that is at an end of the line next to one (`verticalizeSurroundedPunctuation`), marks it upright in `vu`, and returns
 * the indices of those characters.
 */
function surrounded(cs: string[], vu: number[]): number[] {
    const up: number[] = [], n = cs.length;
    for (let i = 0; i < n; i++) {
        const k = vu[i] ? -1 : PUNCT.indexOf(cs[i]);
        if (k >= 0 && (!i || vu[i - 1]) && (i === n - 1 || vu[i + 1])) { vu[i] = 1; cs[i] = PUNCT_V[k]; up.push(i); }
    }
    return up;
}

/**
 * Text along a line in a column (see `columnSteps` in placement.ts), as MapLibre GL JS shapes it (`determineLineVerticals`):
 * the shaped `text` with its punctuation in the vertical form, as in vertical text (`verticalize`), and then with the
 * vertical form of each other punctuation character that does not stand upright and whose neighbors do, or that is at an
 * end of the line next to one (`verticalizeSurroundedPunctuation`). Such a glyph stands upright (`ShapedLine.up`). The width
 * of the result is the length of the column, which MapLibre GL JS takes for the anchors (`getAnchors`), and the horizontal
 * text keeps it (`Shaped.column`, and its line as `ShapedLine.column`). Text with more than one line or with sections (`format`)
 * gets only its length (see `columnsLength`). Returns null for text without an upright glyph, and for text with images; the
 * horizontal text while it waits for a glyph file.
 */
function column(this: any, text: string, font: string, spacingEm: number, lineHeightEm: number, sizePx: number, screenPx?: number): Shaped | null {
    const h: Shaped = this.shape(text, font, 1e3, spacingEm, lineHeightEm, sizePx, screenPx), inked = h.lines.filter(l => l.chars.length), row = inked[0], n = row?.chars.length, va: number[] = [], vu: number[] = [];
    if (h.wait || h.column) return h.column ?? h;
    // (The text keeps its glyphs one for one, so that the steps of the column hold for it.)
    const shape = (t: string): Shaped | null => {
        const v: Shaped = this.shape(t, font, 1e3, spacingEm, lineHeightEm, sizePx, screenPx);
        return v.wait || v.lines.length === 1 && v.lines[0].chars.length === n ? v : null;
    };
    if (!row) return null;
    // (An empty line has no column: text with one line that has glyphs stands in a column as that line does, #6064.)
    if (inked[1] || row.scale) return columnsLength(h, spacingEm);
    let v = shape(verticalize(row.chars.join('')));
    if (!v || v.wait || !columnSteps(v.lines[0], va, vu)) return v;
    const cs = v.lines[0].chars.slice(), up = surrounded(cs, vu);
    if (up.length && (!(v = shape(cs.join(''))) || v.wait)) return v;
    const line = {...v!.lines[0], up, column: undefined};
    // (The glyphs of the vertical forms take their places in the atlas now, as `commit` puts those of a label that is placed:
    // the other glyphs of the column are those of the horizontal text.)
    this.commit?.({lines: [{glyphs: line.glyphs?.filter((g, i) => g !== row.glyphs?.[i])}]});
    return h.column = {...h, width: line.advances.reduce((w, a, i) => w + (vu[i] ? EM : a), spacingEm * EM * (n - 1)), lines: h.lines.map(l => l === row ? row.column = line : l)};
}

/**
 * The length in columns of text along a line with more than one line or with sections (`format`), as MapLibre GL JS
 * measures its vertical shaping (`shapeLines`): the longest of its lines, each in a column with the vertical form of its
 * punctuation (see `column`), which stands upright and takes one em times its "font-scale". A line without an upright glyph
 * takes its horizontal width. The text keeps its horizontal glyphs (`Shaped.column` stays empty), and the result has only
 * the length as its width. Returns null when no line has an upright glyph.
 */
function columnsLength(h: Shaped, spacingEm: number): Shaped | null {
    let width = 0, any = false;
    for (const line of h.lines) {
        const va: number[] = [], vu: number[] = [], cs = verticalized(line.chars);
        if (!columnSteps({...line, chars: cs}, va, vu)) { width = Math.max(width, line.width); continue; }
        any = true;
        surrounded(cs, vu);
        width = Math.max(width, line.advances.reduce((w, a, i) => w + (vu[i] ? EM * (line.glyphs?.[i]?.scale ?? 1) : a), spacingEm * EM * (cs.length - 1)));
    }
    return any ? {...h, width, column: undefined} : null;
}

/** The text in columns (see `Shaped.columns`), or with `maxWidthEm` -1 the text along a line in a column (see `column`); `this` is the shaper. */
export function vertical(this: any, text: string, font: string, maxWidthEm: number, spacingEm: number, lineHeightEm = 1.2, sizePx = 16, screenPx?: number): Shaped | null {
    // As in MapLibre GL JS, the lines break where they break in horizontal text. In a column an upright glyph takes one
    // em (times its "font-scale"), an image its height, and a glyph on its side its advance (`shapeImageSection`).
    // (A line in a script that the browser shapes is cut into its runs: see `runs`.)
    if (maxWidthEm < 0) return column.call(this, text, font, spacingEm, lineHeightEm, sizePx, screenPx);
    this.upright = true; this.rtl = RTL.test(text.match(/\p{L}/u)?.[0] ?? '');
    const h: Shaped = this.shape(verticalize(text), font, maxWidthEm, spacingEm, lineHeightEm, sizePx, screenPx), spacing = spacingEm * EM;
    this.upright = false;
    let v: Shaped | undefined = this.columns.get(h);
    if (h.wait || v) return v ?? h;
    let height = 0, width = 0;
    const columns = h.lines.map(line => {
        let pen = 0;
        // (The shaper of the server has no glyphs: its images come from their characters.)
        const gs = line.glyphs ?? line.chars.map((c): Glyph | undefined => this.imageGlyph(c) ?? undefined), up = line.chars.map(c => !SIDEWAYS.test(c));
        const at = up.map((u, i) => { const p = pen, g = gs[i]; pen += (g?.image ? g.imageHeight! : u ? EM * (g?.scale ?? 1) : line.advances[i]) + spacing; return p; });
        height = Math.max(height, pen - spacing);
        // As in MapLibre GL JS (`shapeLines`), a column is as wide as the line height times its largest "font-scale",
        // and an image wider than one em at that scale widens it by the difference. The glyphs and the images of a
        // column are centered on one axis, which an image or a larger scale moves away from the middle.
        const k = line.scale ?? 1, wide = Math.max(0, ...gs.map(g => g?.image ? g.advance - EM * k : 0)), cw = h.lineHeight * k + wide;
        const mid = width + EM * k + wide - Math.max(wide, EM * (k - 1)) / 2 - 7;
        width += cw;
        return {at, up, mid};
    });
    // When every column is as wide as the line height, each axis is in the middle of its column.
    if (width === h.lines.length * h.lineHeight) columns.forEach((c, i) => c.mid = (i + 0.5) * h.lineHeight);
    this.columns.set(h, v = {...h, width, height, columns});
    return v;
}
