/**
 * Text shaping and the glyph atlas.
 *
 * Glyphs are rasterized from local fonts with Canvas2D and converted to signed distance fields, one grapheme at a
 * time, so layout (advances, wrapping, collision boxes) is computed by our own code and behaves the same in every
 * browser. Scripts that need contextual shaping (Arabic, Hebrew, Indic, Thai, ...) are rasterized a whole word at a
 * time instead, letting the browser's own shaper do the work; our code orders the words (`styleRuns`).
 */
/** How far below the middle of a line the baseline is, in ems. The value puts text where MapLibre draws it. */
export const BASELINE = 0.38;

import {cssFamilies, startsGeneric, fontKey, splitFontKey} from '../style/resolve.ts';
import {Pbf} from '../tiles/mvt.ts';
import {pickImage, warnOnce} from '../style/expr.ts';
import {finalFailure, requestError} from '../tiles/requests.ts';
import {part} from '../engine/parts.ts';

/** How many times a glyph file whose request failed is requested again (#2951). */
const GLYPH_RETRIES = 12;
/** The glyph files that the atlas keeps whole, in bytes: past it, those that were not read for GLYPH_AGE ms keep only the glyphs that were used (#5076). */
const GLYPH_BYTES = 8e6, GLYPH_AGE = 30000;
type FileGlyph = {bitmap?: Uint8Array; [field: number]: number};
/** A glyph file: its glyphs by character, the characters that were asked for, its size (0 when only those are left), and when it was last read. */
interface GlyphFile { glyphs: Map<number, FileGlyph | undefined>; asked: Set<number>; bytes: number; read: number; part?: boolean }

/**
 * A worker of Firefox. There `importScripts`, `URL.createObjectURL`, `createPolicy` and a new value of `font` of a 2D context wait for the
 * page, and `drawImage(map.getCanvas())` on the page waits for the engine worker: when both came together, the page stood still for 10 s
 * and got an empty picture (measured in Firefox 159, #5899). So the worker makes these calls only where it has no other way.
 */
export const FIREFOX_WORKER = typeof document === 'undefined' && /Firefox\//.test(globalThis.navigator?.userAgent ?? '');

export const EM = 24;
export {DEFAULT_FONT} from '../style/resolve.ts';
export const SDF_BUFFER = 4;
export const SDF_RADIUS = 8;
/**
 * The canvas draws a glyph at this many times EM (48 px), as MapLibre GL JS does (`textureScale`), and its distance field
 * has SDF_BUFFER and SDF_RADIUS times this many pixels of the atlas. A glyph file has its glyphs at EM (#3960).
 */
export const CANVAS_SCALE = 2;
/**
 * The size on the screen, in pixels of the device, above which a label takes glyphs drawn at CANVAS_SCALE. A smaller label
 * takes glyphs drawn at EM, which it shows at most 1.5 times enlarged: a quarter of the room in the atlas and of the work of
 * the distance field.
 */
export const LARGE_TEXT = 1.5 * EM;
const LINE_HEIGHT = 1.2 * EM;

export interface Glyph {
    x: number; y: number; w: number; h: number; left: number; top: number; advance: number;
    /** An image in the text rather than a character: its name and height (in the same units as `advance`, which is its width). */
    image?: string; imageHeight?: number;
    /** Rich text: the size of this glyph relative to the text size, and its own color. */
    scale?: number; color?: number[]; font?: string;
    /** Rich text: "vertical-align" as in MapLibre (top 0, center 0.5, bottom 1), and the shift down that it gives in the line. */
    align?: number; dy?: number;
    /** The glyph comes from a glyph file of the style, not from a local font. */
    file?: boolean;
    /**
     * The pixels of the atlas for each pixel at EM: `w` and `h` are pixels of the atlas, and the other measures pixels at
     * EM. It is CANVAS_SCALE for a glyph that the canvas draws, and absent (1) for a glyph of a glyph file.
     */
    res?: number;
    /**
     * MapLibre GL JS draws this glyph from a local font too (a style without glyphs, CJK, a cluster, Indic or Thai text), and
     * `top` places it as MapLibre places such a glyph (see `LOCAL_DROP`).
     */
    local?: boolean;
}
/**
 * How much lower (in units of a 24 px em) MapLibre GL JS draws a glyph from a local font than a glyph of a glyph file
 * with the same ascent. It puts the baseline of a local glyph 27.5 units below the top of the glyph box (`topAdjustment`)
 * and draws its bitmap half a unit lower than its metrics say (the padding of the atlas), where the baseline of a glyph
 * file is 26.12 units below that top (#3960). MapLibre places each glyph that it draws from a local font this way, also in
 * a style with glyphs (#4027). A glyph that stands in for a glyph file (Hebrew, Arabic) does not move.
 */
export const LOCAL_DROP = 27.5 - 0.5 - (17 + BASELINE * EM);
/** Images that can appear inside text: their size in pixels, or undefined while one is not available yet. */
export type ImageSizes = (name: string) => {width: number; height: number; pixelRatio: number} | undefined;
// Inside the shaper each image in the text is one private-use character, so line breaking treats it as a single unit.
const IMAGE_CHAR = 0xE100;
// Rich text: one private-use character before each character of a styled section names its style.
const STYLE_CHAR = 0xE800, STYLE_CHARS = /[\ue800-\uefff]/g;
interface TextStyle { scale: number; font?: string; color?: number[]; align?: number }
export interface ShapedLine {
    text: string; width: number; glyphs?: Glyph[];
    /** The paragraph of the line is right-to-left (the shaper of the server sets it, for the direction of the SVG text). */
    rtl?: boolean;
    /** The line split into the units that are positioned individually, with each one's advance. */
    chars: string[]; advances: number[];
    /** Rich text: the largest glyph scale in the line. The line is that much taller. Absent for plain text. */
    scale?: number;
    /** The distance from the top of the text to the top of the text of this line (below the excess of a tall image). Absent for plain text, where lines are equal. */
    top?: number;
    /** The server has the advance of each glyph of the line from the glyph file that the map draws it with (`EstimateShaper`). */
    exact?: boolean;
    /**
     * For each glyph of the line, how far (at EM) the map draws it below where a CJK font of the browser draws it, when its
     * glyph file places CJK glyphs otherwise (`EstimateShaper.drop`; #3674, and #3762 in a horizontal line). Absent when no glyph
     * of the line has a distance.
     */
    drops?: number[];
    /** Text along a line in a column: the glyphs that stand upright because they are the vertical form of punctuation (see `column` in vertical.ts). */
    up?: number[];
    /** Text along a line: the line as it stands in a column (see `Shaped.column`). */
    column?: ShapedLine;
}
/** All measurements are in pixels at a font size of EM. */
export interface Shaped { lines: ShapedLine[]; width: number; height: number; lineHeight: number; /** A glyph file of the text is on its way: the text is not drawn yet. */ wait?: boolean; /** The names of the images inside the text, by placeholder character from U+E100. */ images?: string[];
    /**
     * Vertical text (`text-writing-mode`): each line is a column, and the columns go from right to left. For each glyph
     * of a line: where it starts down the column, from the top of the text, and whether it stands upright (an ideograph)
     * or lies on its side (whitespace, Arabic), and the middle of the column across, from the right edge of the text.
     * `width` and `height` are those of the columns on the screen.
     */
    columns?: {at: number[]; up: boolean[]; mid: number}[];
    /** Text along a line: the text as it stands in a column, once it is shaped (see `column` in vertical.ts). */
    column?: Shaped }
/** The middle of line `i`, from the middle of the text. Lines of rich text can have different heights. */
export function lineMiddle(shaped: Shaped, i: number): number {
    const line = shaped.lines[i];
    return -shaped.height / 2 + (line.top ?? i * shaped.lineHeight) + shaped.lineHeight * (line.scale ?? 1) / 2;
}
/** The glyphs of text along a line, row after row, as `Placed.curve` has them. */
export const rowGlyphs = (shaped: Shaped): Glyph[] => shaped.lines[1] ? shaped.lines.flatMap(r => r.glyphs!) : shaped.lines[0].glyphs!;
export interface Shaper {
    /** A number that changes when the shaper has new glyphs or images, so that text shaped before can come out different. */
    generation?: number;
    /**
     * A number that changes when text shaped before can come out with other sizes (new glyph files, fonts or parts), and
     * not when only the places of its glyphs change (a full atlas that is emptied). `LabelSrc.reach` holds while it is the same.
     */
    measures?: number;
    /** `screenPx` is the size of the text on the screen in CSS pixels, which chooses the resolution of its glyphs (see `GlyphAtlas`). */
    shape(text: string, font: string, maxWidthEm: number, spacingEm: number, lineHeightEm?: number, sizePx?: number, screenPx?: number): Shaped;
    /**
     * Puts the glyphs of shaped text that a label shows into the atlas, before the label is placed: a run that the browser
     * shapes takes its place only then (see `GlyphAtlas.commit`). False when they do not fit, and the label is not placed.
     */
    commit?(shaped: Shaped): boolean;
    /**
     * The text in vertical writing (see `Shaped.columns`), or null when it has no character that stands upright in a column.
     * With `maxWidthEm` -1, the text of a label along a line as it stands in a column (see `column` in vertical.ts).
     */
    vertical?(text: string, font: string, maxWidthEm: number, spacingEm: number, lineHeightEm?: number, sizePx?: number, screenPx?: number): Shaped | null }

/** The block of a code point for `GlyphAtlas.scripts`. */
const scriptBlock = (c: number) => c >= 0x3400 && c < 0xA000 ? 0x3400 : c >= 0xAC00 && c < 0xD7B0 ? 0xAC00 : c >> 7;

const COMPLEX = /[\u0590-\u08ff\u0900-\u109f\u1780-\u17ff\ufb1d-\ufdff\ufe70-\ufeff]/;
// The scripts of COMPLEX that MapLibre GL JS draws from a local font also in a style with glyphs (Indic, Thai, Myanmar, Khmer;
// `codePointIsInComplexShapingScript`). It draws Hebrew and Arabic from the glyph files.
const LOCAL_SCRIPTS = /[\u0900-\u109f\u1780-\u17ff]/;
// A point of Hebrew, which takes no advance in the estimate (#4322).
const HEBREW_POINT = /^[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/;
// The characters that take 1 em: ideographs, kana, Hangul, fullwidth forms and the vertical forms of CJK punctuation (U+FE10
// to U+FE1F, U+FE30 to U+FE4F), which vertical text puts in place of the horizontal ones (#3463).
const IDEOGRAPH = /[\ufe10-\ufe1f\ufe30-\ufe4f\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
/**
 * The segmenter of the browser for graphemes or words, or null without one. It is made at its first use: the first one loads
 * the data of the browser for it (about 9 ms), and most text needs none (see `JOINS` and `WORDLESS`).
 */
const segmenter = (granularity: 'grapheme' | 'word') => segmenters[granularity] ??= typeof Intl !== 'undefined' && (Intl as any).Segmenter ? new (Intl as any).Segmenter(undefined, {granularity}) : null;
const segmenters: Record<string, any> = {};

// A character that can join the one before or after it in a grapheme: CR (with LF), marks (Extend, SpacingMark), format
// characters (ZWJ, ZWNJ, Prepend), the Thai and Lao SARA AM, halfwidth voiced marks, Hangul jamo, and every character
// outside the BMP (emoji, modifiers, regional indicators). A string without one splits into code points.
const JOINS = /[\r\p{M}\p{Cf}\p{Cs}\p{Cn}\u0d4e\u0e33\u0eb3\uff9e\uff9f\u1100-\u11ff\ua960-\ua97f\ud7b0-\ud7ff\u{10000}-\u{10ffff}]/u;
// The clusters of the segmenter, joined after a stacker (Myanmar, Khmer, ...) and before a spacing mark, as MapLibre GL JS
// joins them (`canCombineGraphemes`, MIT): its letter spacing goes after each of these clusters (#4379).
export function graphemes(s: string): string[] {
    const by = JOINS.test(s) && segmenter('grapheme');
    if (!by) return Array.from(s);
    const out: string[] = [];
    for (const {segment: g} of by.segment(s)) if (out.length && (/[\u1039\u17d2\u1a60\u1bab\u200d\uaaf6]$/.test(out[out.length - 1]) || /^\p{Mc}/u.test(g))) out[out.length - 1] += g; else out.push(g);
    return out;
}

// Vertical writing (`text-writing-mode`), as in MapLibre GL JS. UPRIGHT has the characters that stand upright in a
// column (ideographs, kana, Hangul, fullwidth forms: `codePointHasUprightVerticalOrientation`), and NEUTRAL those
// that take the orientation of their neighbors (`codePointHasNeutralVerticalOrientation`).
export const UPRIGHT = /[\u02ea\u02eb\u1100-\u11ff\u1401-\u167f\u18b0-\u18ff\u2e80-\u3007\u3012\u3013\u3020-\u302f\u3031-\u30fb\u30fd-\ua4cf\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe10-\ufe1f\ufe30-\ufe48\ufe50-\ufe57\ufe5f-\ufe62\ufe67-\ufe6f\uff00-\uff07\uff0a-\uff0c\uff0e-\uff19\uff1f-\uff3a\uff3c\uff3e\uff40-\uff5a\uffe0-\uffe2\uffe4-\uffe7\ufff0-\ufff8]|[\ud83c\ud83d\ud840-\ud87e][\udc00-\udfff]/;
/** Whether text can be written vertically: it has a character that stands upright in a column (`allowsVerticalWritingMode`). */
export const verticalText = (text: string) => UPRIGHT.test(text);
/** The code of vertical text (vertical.ts, the part `vertical`), once it has loaded on this thread. */
let columnsCode: typeof import('./vertical.ts') | undefined;
/** Loads the part of vertical text. `part` keeps it once it has loaded, and asks again after a failure (#2950). */
export const loadColumns = () => part('vertical').then(m => { columnsCode = m; });
/** The pairs of characters that a right-to-left run draws mirrored (Bidi_Mirroring_Glyph), as "(" for ")". */
const MIRROR = '()<>[]{}«»‹›';
export const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/, RLM = '\u200f', PS = '\u2029', RUNS = /([\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]+(?:\s+[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]+)*|\s+)/;
// Where a line can break, as in MapLibre: after a space, a hyphen or a dash, "/", "&", "+", ")", a soft hyphen, a middle
// dot, a zero-width space, an image in the text or an ideograph (the set of MapLibre, without Hangul); before "("; and between two
// words of a script that is written without spaces (Thai, Lao, Khmer, Burmese, ...), where the browser finds the words.
const BREAK_AFTER = /[\s\-/&+)\u00ad\u00b7\u200b\u2010\u2013\u2027\ue100-\ue7ff]/, IDEO_BREAK = /[\u02ea\u02eb\u2e80-\u2fdf\u2ff0-\u303f\u3041-\u3096\u309d-\u309f\u30a1-\u30fa\u30fd-\u30ff\u3105-\u312f\u31a0-\u4dbf\u4e00-\ua48c\ua490-\ua4c6\uf900-\ufa6d\ufa70-\ufad9\ufe10-\ufe1f\ufe30-\ufe4f\uff00-\uffef\u{16fe0}-\u{18cd5}\u{18cff}-\u{18d1e}\u{18d80}-\u{18df2}\u{1aff0}-\u{1b2fb}\u{1f200}-\u{1f2ff}\u{20000}-\u{2a6df}\u{2a700}-\u{2b81d}\u{2b820}-\u{2cead}\u{2ceb0}-\u{2ebe0}\u{2ebf0}-\u{2ee5d}\u{2f800}-\u{2fa1d}\u{30000}-\u{3134a}\u{31350}-\u{33479}]/u;
const WORDLESS = /[\u0e01-\u0e3a\u0e40-\u0e4e\u0e81-\u0edf\u0f00-\u0fd4\u1000-\u109f\u1780-\u17dd\u1950-\u19df\u1a20-\u1aad\u1b00-\u1b7f\ua980-\ua9fe\uaa60-\uaadf]/;
/** Splits a paragraph into the units between which a line can break. A style character stays with the character after it. */
function splitWords(para: string): string[] {
    const isStyle = (k: number) => para.charCodeAt(k) >= 0xE800 && para.charCodeAt(k) <= 0xEFFF;
    const plain = para.replace(STYLE_CHARS, '');
    const by = WORDLESS.test(plain) && segmenter('word'), bounds: Set<number> | null = by ? new Set(Array.from(by.segment(plain), (x: any) => x.index as number)) : null;
    const words: string[] = [];
    let from = 0, prev = '', p = -1;
    for (let k = 0; k < para.length; k++) {
        if (isStyle(k)) continue;
        const c = para[k] + (para[k] >= '\ud800' && para[k] <= '\udbff' && para[k + 1] >= '\udc00' && para[k + 1] <= '\udfff' ? para[k + 1] : ''), at = k > 0 && isStyle(k - 1) ? k - 1 : k;
        p++;
        // (A combining mark stays with the character before it, so a break after that character comes after the mark, as MapLibre
        // GL JS breaks between graphemes.)
        if (c >= '\udc00' && c <= '\udfff' || prev && /\p{M}/u.test(c)) continue;
        if (prev && (BREAK_AFTER.test(prev) || IDEO_BREAK.test(prev) || c === '(' && k < para.length - 1 ||
            bounds?.has(p) && WORDLESS.test(prev) && WORDLESS.test(c))) { words.push(para.slice(from, at)); from = at; }
        prev = c;
    }
    words.push(para.slice(from));
    return words.filter(w => w.length);
}

/** A letter of a script that is written from left to right. */
const LTR_LETTER = /[^\P{L}\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u;
/**
 * The paragraph without the text of its isolates (U+2066 to U+2068, up to the matching U+2069 or the end), which the
 * direction of a paragraph does not read in the bidirectional algorithm (rule P2), as in MapLibre GL JS (#3466).
 */
function outsideIsolates(para: string): string {
    for (let s = ''; s !== para;) [s, para] = [para, para.replace(/[⁦-⁨][^⁦-⁩]*⁩/g, '')];
    return para.replace(/[⁦-⁨][^]*/, '');
}
/**
 * The characters of the classes EN, AN, R, CS, ES, ET and AL of `Bidi_Class` (Unicode 17) that are not marks. A class is read
 * after the classes before it in `bidiClass`, so that a range also covers the characters of those classes, marks and unassigned
 * code points in it. (Escapes compress better than the characters: with them the worker file is about 200 bytes smaller, #2861.)
 */
const B_EN = /[0-9\u00b2\u00b3\u00b9\u06f0-\u06f9\u2070\u2074-\u2079\u2080-\u2089\u2488-\u249b\uff10-\uff19\u{102e1}-\u{102fb}\u{1ccf0}-\u{1ccf9}\u{1d7ce}-\u{1d7ff}\u{1f100}-\u{1f10a}\u{1fbf0}-\u{1fbf9}]/u, B_AN = /[\u0600-\u0605\u0660-\u0669\u066b\u066c\u06dd\u0890\u0891\u08e2\u{10d30}-\u{10d49}\u{10e60}-\u{10e7e}]/u, B_R = /[\u05be-\u05f4\u07c0-\u07f5\u07fa-\u085e\u200f\ufb1d-\ufb28\ufb2a-\ufb4f\u{10800}-\u{1091b}\u{10920}-\u{10b35}\u{10b40}-\u{10cff}\u{10d4a}-\u{10d65}\u{10d6f}-\u{10eb1}\u{10f00}-\u{10f27}\u{10f70}-\u{10ff6}\u{1e800}-\u{1e95f}]/u,
    B_CS = /[,.-:\u00a0\u060c\u202f\u2044\ufe50\ufe52\ufe55\uff0c\uff0e-\uff1a]/u, B_ES = /[+-\-\u207a\u207b\u208a\u208b\u2212\ufb29\ufe62\ufe63\uff0b-\uff0d]/u, B_ET = /[#-%\u00a2-\u00a5\u00b0\u00b1\u058f\u0609\u060a\u066a\u09f2\u09f3\u09fb\u0af1\u0bf9\u0e3f\u17db\u2030-\u2034\u20a0-\u20c1\u212e\u2213\ua838\ua839\ufe5f\ufe69\ufe6a\uff03-\uff05\uffe0\uffe1\uffe5\uffe6\u{11fdd}-\u{11fe0}\u{1e2ff}]/u,
    B_AL = /[\u0608-\u060d\u061b-\u06d5\u06e5\u06e6\u06ee-\u07b1\u0860-\u08c9\ufb50-\ufbc2\ufbd3-\ufd3d\ufd50-\ufd8f\ufd92-\ufdc7\ufdf0-\ufdfc\ufe70-\ufefc\u{10d00}-\u{10d23}\u{10ec2}-\u{10ec7}\u{10f30}-\u{10f59}\u{1ec71}-\u{1eebb}]/u;
/**
 * The class of a grapheme in `bidiLevels`: the class of its first character, so that a mark after it does not change it. A mark
 * with no base is neutral, and a separator with a mark is two characters, so it is neutral too. RLM is R and LRM is L.
 */
function bidiClass(f: string): number {
    const g = String.fromCodePoint(f.codePointAt(0)!), alone = f === g;
    return /\p{M}/u.test(g) ? 7 : B_EN.test(g) ? 2 : B_AN.test(g) ? 3 : B_R.test(g) ? 1 : B_CS.test(g) ? (alone ? 6 : 7) : B_ES.test(g) ? (alone ? 4 : 7) : B_ET.test(g) ? 5 : B_AL.test(g) ? 8 : LTR_LETTER.test(g) || g === '\u200e' ? 0 : 7;
}
/**
 * The embedding level of each grapheme of a paragraph at its base level, by the weak and neutral rules of the bidirectional
 * algorithm (W2 to W7, N1, N2, I1, I2), so that numbers go to the side of the letters that they follow, as in the browser
 * and in MapLibre GL JS. The classes: 0 L, 1 R, 2 EN, 3 AN, 4 ES, 5 ET, 6 CS, 7 neutral, 8 AL. Embeddings and isolates are not read.
 */
function bidiLevels(gs: string[], rtl: boolean): number[] {
    const e = +rtl, n = gs.length;
    // W1: a mark with no base, after RLM, LRM or at the start, takes the class of the grapheme before it, or the direction of the paragraph.
    const c = gs.map(bidiClass);
    for (let i = 0; i < n; i++) if (/^\p{M}/u.test(gs[i])) c[i] = i ? c[i - 1] : e;
    let strong = e;
    for (let i = 0; i < n; i++) if (c[i] === 0 || c[i] === 1 || c[i] === 8) strong = c[i]; else if (c[i] === 2 && strong === 8) c[i] = 3;
    for (let i = 0; i < n; i++) if (c[i] === 8) c[i] = 1;
    for (let i = 1; i < n - 1; i++) if ((c[i] === 4 ? c[i - 1] === 2 : c[i] === 6 && (c[i - 1] === 2 || c[i - 1] === 3)) && c[i + 1] === c[i - 1]) c[i] = c[i - 1];
    for (let i = 0, j; i < n; i = j + 1) {
        for (j = i; j < n && c[j] === 5; j++);
        if (j > i && (c[i - 1] === 2 || c[j] === 2)) c.fill(2, i, j);
        j = Math.max(j, i);
    }
    strong = e;
    for (let i = 0; i < n; i++) { if (c[i] === 4 || c[i] === 5 || c[i] === 6) c[i] = 7; if (c[i] <= 1) strong = c[i]; else if (c[i] === 2 && !strong) c[i] = 0; }
    const side = (k: number) => k > 1 && k < 4 ? 1 : k > 1 ? -1 : k;
    // N0: a pair of brackets takes the direction of the text in it that is the direction of the paragraph, else, when it has
    // text of the other direction, that direction if the text before it has it, else the direction of the paragraph.
    const open: number[] = [], pairs: number[][] = [];
    gs.forEach((g, i) => {
        const k = '([{)]}'.indexOf(g[0]);
        if (c[i] !== 7 || k < 0) return;
        if (k < 3) open.push(i);
        else { const o = open.map(j => '([{'.indexOf(gs[j][0])).lastIndexOf(k - 3); if (o >= 0) { pairs.push([open[o], i]); open.length = o; } }
    });
    for (const [o, q] of pairs.sort((a, b) => a[0] - b[0])) {
        const inside = c.slice(o + 1, q).map(side);
        let before = o; while (before-- > 0 && side(c[before]) < 0);
        const d = inside.includes(e) ? e : inside.some(k => k >= 0) ? (before >= 0 ? side(c[before]) : e) === 1 - e ? 1 - e : e : -1;
        if (d >= 0) c[o] = c[q] = d;
    }
    for (let i = 0, j; i < n; i = j + 1) {
        for (j = i; j < n && c[j] === 7; j++);
        if (j > i) { const p = i ? side(c[i - 1]) : e, q = j < n ? side(c[j]) : e; c.fill(p === q ? p : e, i, j); }
        j = Math.max(j, i);
    }
    return c.map(k => k === 1 ? 1 : k === 0 ? e * 2 : 2);
}
/**
 * A line of text that the browser shapes, as parts in the order of the screen. Each run of one style and of one kind of
 * characters (right-to-left letters, whitespace, other characters) is one part after its style character, so that it keeps
 * its own "font-scale" and "text-font", as in MapLibre GL JS (#3466), and the letters of another script next to Hebrew or
 * Arabic can be drawn from a local font (#4027); a run that the browser does not need to shape is one part for each
 * grapheme. The levels come from `bidiLevels`, and a run also ends where the level changes. The runs are ordered by their
 * levels, and a run of level 1 starts with RLM, which marks it as right-to-left for `wordParts` and for letter spacing. A
 * right-to-left character does not make a run right-to-left: a mark on a Latin letter or on a hyphen, or an Arabic digit, keeps
 * the level of its run (#4824).
 */
function styleRuns(text: string, rtl: boolean): string[] {
    const gs: [string, string][] = [];
    let mark = '';
    for (const g of graphemes(text)) {
        if (g.length === 1 && g >= '\ue000' && g <= '\uefff') { mark = g; continue; }
        gs.push([mark, g]);
        mark = '';
    }
    const lvs = bidiLevels(gs.map(x => x[1]), rtl), runs: {mark: string; text: string}[] = [], levels: number[] = [];
    let kind = -1;
    gs.forEach(([mark, g], i) => {
        const last = runs[runs.length - 1], was = kind;
        kind = /^\s/.test(g) ? 2 : +RTL.test(g);
        if (last?.mark === mark && kind === was && lvs[i] === levels[levels.length - 1]) last.text += g; else { runs.push({mark, text: g}); levels.push(lvs[i]); }
    });
    // Each sequence of runs at a level or above it is reversed, from the highest level down to 1 (rule L2).
    const order = runs.map((_, i) => i);
    for (let lv = Math.max(...levels); lv > 0; lv--) for (let i = 0; i < order.length; i++) {
        if (levels[order[i]] < lv) continue;
        let j = i;
        while (j < order.length && levels[order[j]] >= lv) j++;
        order.splice(i, j - i, ...order.slice(i, j).reverse()); i = j;
    }
    return order.flatMap(i => {
        const {mark, text: t} = runs[i], m = mark ? [mark] : [];
        return levels[i] === 1 ? [...m, RLM + t] : COMPLEX.test(t) ? [...m, t] : graphemes(t).flatMap(g => [...m, g]);
    });
}
/**
 * The parts of `styleRuns` with each run that the browser shapes split into its words (`splitWords`), in the order of the
 * screen: the browser shapes each word whole, and text along a line bends between its words, as MapLibre GL JS bends it
 * between its glyphs (#4517). The words of a right-to-left run (RLM, level 1) are reversed, and a word of it that has a
 * character other than a right-to-left letter, a mark after it or a space is drawn from right to left (RLM), so that a digit, a sign or
 * a separator in it keeps its side of the letters (#4825). Each word keeps the style character of its run.
 */
function wordParts(parts: string[]): string[] {
    let mark = '';
    return parts.flatMap(p => {
        if (p.length === 1 && p.charCodeAt(0) >= STYLE_CHAR && p.charCodeAt(0) < 0xF000) { mark = p; return []; }
        const t = p.replace(RLM, ''), m = mark ? [mark] : [], w = COMPLEX.test(t) ? splitWords(t) : [t];
        mark = '';
        return (p[0] === RLM ? w.reverse().map(x => [...x].every((ch, i) => { const k = bidiClass(ch); return k === 1 || k === 8 || i && /\p{M}/u.test(ch) || k === 7 && /\s/.test(ch); }) ? x : RLM + x) : w).flatMap(x => [...m, x]);
    });
}

/**
 * Breaks text into lines the way MapLibre does: not by filling each line, but by choosing the breaks that leave the
 * lines closest to one even width (so a label is a balanced block rather than a long line and a stub). A short last
 * line is penalized less, a long one more. Widths ignore the spaces themselves, as MapLibre's do, and `measure` gives
 * a width with the letter spacing after every glyph. `rtl` gets, for each line, whether its paragraph is right-to-left.
 */
function wrap(text: string, maxWidth: number, measure: (s: string) => number, rtl: boolean[] = []): string[] {
    // C0 controls and DEL have no glyph and would draw as a box, so they go before shaping (the line break stays).
    // Tab, VT, FF and CR stay as whitespace, as in MapLibre; the CR of "\r\n" goes so that it adds no line. In text with
    // a right-to-left letter, the other separators of paragraphs (U+001C to U+001E, U+0085, U+2029) end a line after the
    // breaking, and the next line has a direction of its own, as the bidirectional algorithm of MapLibre GL JS splits
    // the text there (#1794). They become U+2029, which marks that place.
    const bidi = RTL.test(text);
    if (bidi) text = text.replace(/[\x1C-\x1E\x85\u2029]/g, PS);
    text = text.replace(/\r\n/g, '\n').replace(/[\x00-\x08\x0E-\x1F\x7F]/g, '');
    const lines: string[] = [], paras = text.split('\n');
    // (A line break at the end of the text adds no line, as in MapLibre GL JS, also in a section of `format`; #6053.)
    if (paras.length > 1 && !paras[paras.length - 1]) paras.pop();
    // (The even width comes from the whole text, also when it has line breaks of its own: a name over a short second
    // line stays on one line although it is a little wider than the limit, as in MapLibre.)
    let total = 0;
    for (const para of paras) total += measure(bidi ? para.replaceAll(PS, '') : para);
    const target = total / Math.max(1, Math.ceil(total / maxWidth));
    const zwsp = text.includes('\u200b');
    for (let pi = 0; pi < paras.length; pi++) {
        const para = paras[pi];
        const words = splitWords(para);
        // A paragraph has the direction of its first strong character (a letter, RLM or LRM) outside its isolates, as in the
        // bidirectional algorithm of MapLibre GL JS (rule P2, #1795, #4825). Text with no right-to-left character or RLM is left-to-right.
        const dirs = (bidi ? para.split(PS) : [para]).map(p => { if (!/[\u0590-\u08ff\u200f\ufb1d-\ufeff\ud802\ud803\ud83a\ud83b]/.test(p)) return false; for (const ch of outsideIsolates(p)) { const k = bidiClass(ch); if (k < 2 || k > 7) return k > 0; } return false; });
        // (The number of lines comes from the full width, spaces included; the break positions from widths without them.)
        const widths = words.map(w => measure(w.trim()));
        // (A line of only whitespace is an empty line, which keeps its height.)
        if (!para.replace(STYLE_CHARS, '').trim()) { lines.push(''); rtl.push(dirs[0]); continue; }
        // best[i]: the least "badness" of any way of breaking before word i, and which earlier break it follows.
        const best: {badness: number; prev: number; x: number}[] = [{badness: 0, prev: -1, x: 0}];
        let x = 0;
        for (let i = 1; i <= words.length; i++) {
            x += widths[i - 1];
            const last = i === words.length;
            // Opening brackets prefer to start a line and closing ones to end it, so breaks beside them cost a little.
            // A break between ideographs costs more when the text marks better places with zero-width spaces, as in MapLibre.
            const penalty = last ? 0 : (/[(（]\s*$/.test(words[i - 1]) ? 50 : 0) + (/^[-]?[)）]/.test(words[i]) ? 50 : 0) + (zwsp && IDEO_BREAK.test(words[i - 1].slice(-1)) ? 150 : 0);
            let choice = {badness: Infinity, prev: 0, x};
            for (let j = 0; j < i; j++) {
                const width = x - best[j].x;
                let ragged = (width - target) ** 2;
                if (last && pi === paras.length - 1) ragged = width < target ? ragged / 2 : ragged * 2;
                const badness = best[j].badness + ragged + penalty * penalty;
                if (badness <= choice.badness) choice = {badness, prev: j, x};
            }
            best.push(choice);
        }
        const cuts: number[] = [];
        for (let i = words.length; i > 0; i = best[i].prev) cuts.unshift(i);
        let from = 0, d = 0;
        for (const to of cuts) {
            const line = words.slice(from, to).join('');
            (bidi ? line.split(PS) : [line]).forEach((part, k) => {
                d += k && 1;
                if (part.trim()) { lines.push(part.trim()); rtl.push(dirs[d]); }
            });
            from = to;
        }
    }
    return lines.length ? lines : [''];
}

/**
 * The most characters of a label (#2732). Breaking a paragraph into lines takes time that grows with the square of its
 * words, and a word of CJK text is one character, so a text of 10,000 characters takes about 240 ms. No real label
 * comes near 1000 characters: the longest place name (the full name of Bangkok) has 168.
 */
export const MAX_TEXT = 1000;
/**
 * The first `MAX_TEXT` characters of the text. An image in the text (`\ue000name\ue001`) counts as one character and the
 * mark of a style section (`\ue002...\ue003`) as none; neither is cut, and neither is the pair of a surrogate.
 */
export function capText(text: string): string {
    if (text.length <= MAX_TEXT) return text;
    let n = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        if (c >= 0xDC00 && c <= 0xDFFF) continue;
        if (c === 0xE002 || c === 0xE000) {
            const end = text.indexOf(String.fromCharCode(c + 1), i);
            if (end > 0) { if (c === 0xE002) { i = end; continue; } if (n === MAX_TEXT) return cut(text, i); n++; i = end; continue; }
        }
        if (n === MAX_TEXT) return cut(text, i);
        n++;
    }
    return text;
}
function cut(text: string, at: number): string {
    // E2732: The map draws the first 1000 characters of a label, because the time to break a text into lines grows with
    // the square of its length. MapLibre GL JS shapes the whole text.
    warnOnce('E2732 text-field: a label has more than 1000 characters, so the map draws its first 1000. Shorten the text that "text-field" gives.');
    return text.slice(0, at);
}

abstract class BaseShaper implements Shaper {
    private cache = new Map<string, Shaped>();
    /** The text in work is shaped a second time, because the atlas was emptied during the first (see `shape`). */
    private again = false;
    generation = 0;
    measures = 0;
    /** `rtl`: the paragraph of the line is right-to-left, which decides the order of a line that mixes directions. */
    protected abstract line(text: string, font: string, spacing: number, rtl?: boolean): ShapedLine;
    /** The width of a piece of text for line breaking, with the letter spacing after its last glyph too. */
    protected measure(text: string, font: string, spacing: number) { const l = this.line(text, font, spacing); return l.width + (l.chars.length && spacing); }

    /** Set by whoever can supply images, to allow them inside text. */
    images?: ImageSizes;
    /** Images in the text being shaped, by placeholder character, and how many text units one image pixel is. */
    protected inline: string[] = [];
    protected imageScale = 1;
    protected missingImage = false;
    /** A glyph of the text in work waits for its glyph file (see `GlyphAtlas`). */
    protected waiting = false;
    /** Rich text: the styles in the text being shaped, by style character. */
    protected styles: TextStyle[] = [];
    /** The text in work has styles or images, so its lines copy their glyphs (see `GlyphAtlas.pending`). */
    protected copies = false;

    /** The pixels of the atlas for each pixel at EM of the glyphs of the text in work (see `Glyph.res`). */
    protected res = 1;
    /** The resolution of the glyphs of text of `screenPx` CSS pixels on the screen; see `GlyphAtlas`. */
    protected resFor(screenPx?: number) { return 1; }

    shape(text: string, font: string, maxWidthEm: number, spacingEm: number, lineHeightEm = 1.2, sizePx = 16, screenPx?: number): Shaped {
        text = capText(text);
        const hasImages = text.includes('\ue000'), hasStyles = text.includes('\ue002'), res = this.res = this.resFor(screenPx);
        const key = `${res}${this.upright ? 'v' : ''}${font}|${maxWidthEm}|${spacingEm}|${lineHeightEm}|${hasImages ? sizePx : ''}|${text}`, LINE_HEIGHT = lineHeightEm * EM;
        let s = this.cache.get(key);
        if (!s) {
            if (this.cache.size > 5000) this.cache.clear();
            const input = text, resets = this.generation;
            const spacing = spacingEm * EM;
            this.inline = []; this.missingImage = this.waiting = false; this.styles = []; this.copies = hasStyles || hasImages;
            // An image is drawn at its own size whatever the text size, so its width in text units depends on that size.
            this.imageScale = EM / sizePx;
            if (hasImages) text = text.replace(/\ue000([^\ue001]*)\ue001/g, (_, name) => this.images ? String.fromCharCode(IMAGE_CHAR + this.inline.push(name) - 1) : '');
            if (hasStyles) text = this.markStyles(text);
            // (For line breaking, each glyph counts with its letter spacing, also the last one, as in MapLibre.)
            const rtl: boolean[] = [];
            const lines = wrap(text, maxWidthEm * EM, t => this.measure(t, font, spacing), rtl).map((t, i) => this.line(t, font, spacing, rtl[i]));
            this.copies = false;
            let height = lines.length * LINE_HEIGHT;
            if (hasStyles || hasImages) {
                // A line is as tall as its largest text, as in MapLibre. An image taller than that text adds its excess
                // above the text of its line, so that it does not cover the line before it.
                // (The block is as tall as its lines. `align` of MapLibre GL JS counts each line with the full line height, which puts lines with
                // another "font-scale" up to 36 px above their point: our text stays at its point, by decision, #6047.)
                height = 0;
                let tallest = 0;
                for (const l of lines) {
                    l.scale ??= l.glyphs?.length ? Math.max(...l.glyphs.map(g => g.scale ?? 1)) : 1;
                    // "vertical-align" moves a section within the height of the largest text or image of the line, as in
                    // MapLibre. Without it, text and images sit at the bottom.
                    const h = Math.max(EM * l.scale, ...(l.glyphs ?? []).map(g => g.image ? g.imageHeight! : 0));
                    l.top = height + h - EM * l.scale; height = l.top + LINE_HEIGHT * l.scale;
                    // (A glyph of a section without styles is the atlas's own object, which every label shares: the line
                    // gets a copy, so that its `dy` does not add up over the labels that use the glyph, #4143.)
                    if (l.glyphs) l.glyphs = l.glyphs.map(g => ({...g}));
                    for (const g of l.glyphs ?? []) {
                        // (MapLibre GL JS puts the bottom of an image at that of the content of its line, and `lineMiddle` moves down
                        // with the scale of the line by half the line height, not half an em, #5945.)
                        if (g.align != null || g.image) g.dy = (h - (g.image ? g.imageHeight! : EM * (g.scale ?? 1))) * ((g.align ?? 1) - (g.image ? 0.5 : 1)) - (g.image ? (h - EM * l.scale + (LINE_HEIGHT - EM) * (l.scale - 1)) / 2 : 0);
                        // MapLibre GL JS scales a glyph about the top of its glyph box, which is 27.5 units above the baseline of a
                        // local glyph and 26.12 above that of a glyph file, and places that box as if it were 24 units tall: a
                        // section of font-scale s sits lower by (top - 24) * (s - 1) units. The place of a line of scale l in MapLibre GL JS
                        // is 24 * l units below its top, whatever the line height is, where `lineMiddle` and the baseline are half the
                        // line height plus BASELINE * 24 units times l below it (#3042, #6007). A glyph
                        // from a local font has the difference in its `top` (LOCAL_DROP), which scales with it (#3960, #4027).
                        if (!g.image) g.dy = (g.dy ?? 0) + ((g.file || g.local ? 17 + BASELINE * EM : 27.5) - EM) * ((g.scale ?? 1) - 1) + ((1 - BASELINE) * EM - LINE_HEIGHT / 2) * (l.scale - 1);
                    }
                    // (MapLibre GL JS does not count an empty line here, #6046.)
                    if (l.chars.length) tallest = Math.max(tallest, h - EM * l.scale + LINE_HEIGHT * l.scale);
                }
                // When the tallest line is not as tall as the line height, MapLibre centers the block from its baseline
                // offset (17 units) rather than from half the line height, which moves every line down by the difference.
                if (tallest !== LINE_HEIGHT) for (const l of lines) l.top! += 17 - LINE_HEIGHT / 2;
            }
            s = {lines, width: Math.max(...lines.map(l => l.width)), height, lineHeight: LINE_HEIGHT};
            // Text waiting for an image or for a glyph file is shaped again once that has arrived.
            if (this.waiting) s.wait = true;
            if (this.inline.length) s.images = this.inline;
            // When the atlas was emptied while the text was shaped, the glyphs before that point to stale places: the
            // text is shaped again, once, and the stale result is not cached. (A text that empties the atlas on its own
            // also in the second pass draws garbled, but it does not stay in the cache.)
            if (this.generation !== resets) {
                if (this.again) return s;
                this.again = true;
                try { return this.shape(input, font, maxWidthEm, spacingEm, lineHeightEm, sizePx, screenPx); } finally { this.again = false; }
            }
            if (!this.missingImage && !this.waiting) this.cache.set(key, s);
        }
        return s;
    }
    private columns = new WeakMap<Shaped, Shaped>();
    /** Vertical text is being shaped, and its first letter is of a script that is written from right to left. */
    protected upright = false;
    protected rtl = false;
    vertical(text: string, font: string, maxWidthEm: number, spacingEm: number, lineHeightEm = 1.2, sizePx = 16, screenPx?: number): Shaped | null {
        text = capText(text);
        if (!verticalText(text)) return null;
        // (The code of the columns is a part that loads on demand, the first time that a label needs it. Until it is
        // there the label waits, as for a glyph file; when it fails, the text is horizontal. Text along a line needs it only
        // for its punctuation, and the marks of its images and sections are not text.)
        if (!columnsCode) return this.noColumns || maxWidthEm < 0 && !/[\p{P}\p{S}]/u.test(text.replace(/\ue000[^\ue001]*\ue001|\ue002[^\ue003]*\ue003/g, '')) ? null : (this.loadColumns(), {lines: [], width: 0, height: 0, lineHeight: 0, wait: true});
        return columnsCode.vertical.call(this, text, font, maxWidthEm, spacingEm, lineHeightEm, sizePx, screenPx);
    }
    /**
     * Loads the part of vertical text for this shaper once, and calls `onGlyphs` when it is there or has failed. After a
     * failure this shaper (its map) writes vertical text horizontally and reports the failure once (`onPartError`); another
     * map asks for the part again.
     */
    private loadColumns() {
        if (this.columnsWait) return;
        this.loading++;
        this.columnsWait = loadColumns().catch((err: Error) => { this.noColumns = true; this.onPartError?.(err); }).finally(() => { this.loading--; this.generation++; this.measures++; this.onGlyphs?.(); });
    }
    /** The part of vertical text did not load for this shaper: vertical text is horizontal. */
    noColumns = false;
    /** Called once when the part of vertical text fails to load. */
    onPartError?: (err: Error) => void;
    private columnsWait?: Promise<unknown>;
    /** Called when a glyph file or the code of vertical text has arrived (or failed): text that waited for it can be shaped now. */
    onGlyphs?: () => void;
    /** Glyph files and parts on their way: the map is not idle while a label waits for one. */
    loading = 0;
    /** Puts a style character before each character of the styled sections, so that a part of the text keeps its styles. */
    private markStyles(text: string): string {
        let out = '', mark = '', last = '';
        for (const part of text.split(/(\ue002[^\ue003]*\ue003)/)) {
            if (part[0] === '\ue002') {
                const [scale, font, color, align] = part.slice(1, -1).split('|');
                if (!scale && !font && !color && !align) { mark = ''; continue; }
                this.styles.push({scale: +scale || 1, font: font ? fontKey(font.split(',')) : undefined, color: color ? color.split(',').map(Number) : undefined,
                    align: align === 'top' ? 0 : align === 'center' ? 0.5 : align ? 1 : undefined});
                mark = String.fromCharCode(STYLE_CHAR + this.styles.length - 1);
            } else if (part) {
                // A section that starts with a mark of the cluster before it (an accent with its own style) adds the mark
                // to that cluster, which keeps the style of its base letter, as in MapLibre GL JS (#1775).
                let gs = graphemes(last + part);
                const joined = last && gs[0].startsWith(last) ? gs.shift()!.slice(last.length) : '';
                if (last && !joined && gs.join('') !== part) gs = graphemes(part);
                last = gs.length ? gs[gs.length - 1] : last + joined;
                out += joined + (mark ? gs.map(g => g === '\n' ? g : mark + g).join('') : part.slice(joined.length));
            }
        }
        return out;
    }
    /** The style named by a style character, or undefined for another character. */
    protected styleOf(part: string): TextStyle | undefined {
        const i = part.charCodeAt(0) - STYLE_CHAR;
        return part.length === 1 && i >= 0 ? this.styles[i] : undefined;
    }
    /** Makes the glyphs of a line from its characters: the shared code of the shapers for rich text. */
    protected styled(parts: string[], glyph: (part: string, font?: string) => Glyph): {glyphs: Glyph[]; chars: string[]} {
        const glyphs: Glyph[] = [], chars: string[] = [];
        let style: TextStyle | undefined;
        for (const p of parts) {
            const st = this.styleOf(p);
            if (st) { style = st; continue; }
            if (p.charCodeAt(0) >= STYLE_CHAR && p.charCodeAt(0) < 0xF000 && p.length === 1) continue; // a style that is not known
            const g = glyph(p, style?.font);
            glyphs.push(style ? {...g, advance: g.advance * style.scale, imageHeight: g.imageHeight, scale: style.scale, color: style.color, font: style.font, align: style.align} : g);
            chars.push(p);
            style = undefined;
        }
        return {glyphs, chars};
    }
    /** The stand-in glyph for an image placeholder character, or null for an ordinary character. */
    protected imageGlyph(part: string): Glyph | null {
        const i = part.charCodeAt(0) - IMAGE_CHAR;
        if (part.length !== 1 || i < 0 || i >= this.inline.length) return null;
        const name = this.inline[i] = pickImage(this.inline[i], n => this.images?.(n)), img = this.images?.(name);
        if (!img) { this.missingImage = true; return {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: EM, image: name, imageHeight: EM}; }
        const k = this.imageScale / img.pixelRatio;
        return {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: img.width * k, image: name, imageHeight: img.height * k};
    }
    /** Forgets the shaped text. With `sizes` false, only the places of the glyphs change, and their sizes stay (see `measures`). */
    reset(sizes = true) { this.cache.clear(); this.generation++; if (sizes) this.measures++; }
}

/**
 * The advances of the characters from " " to "~" at 24 px (EM), each as its char code minus 60: the widths of Open Sans
 * at weight 400 (the font of most styles), as Chromium measures them (#3339).
 */
const ADVANCES = 'BBFLJPMACCIJBDBEJJJJJJJJJJBBJJJFRKLKMIHMNCBKIRNOJOKIINJRJIJDEDJGCIKHKIDIKBBIBRKJKKFGEKHOIHGEIEJ';
/**
 * The same for the family `system-ui` at weight 400: 99.5% of the mean of San Francisco (macOS), Segoe UI (Windows) and
 * Roboto, as Chromium measures them at 24 px. Weight 500 and 600 take these widths times 1.03, and weight 700 and more
 * times 1.05. The map measures every label at 24 px (`GlyphAtlas`), and San Francisco is wider in em at a smaller size
 * (about 5% at 16 px and 9% at 12 px), so the table is of 24 px. On 20 place and street names, a label is on average
 * within 2% of each of the three fonts at 24 px at each weight, and at worst within 5% (#3687).
 */
const SYSTEM_ADVANCES = 'BCEJJOMADDFKAEBEJHIJJIJIJJBAJKJGRKJLLIIMMBGKHQMMJMKJJLKRKJJCECJGEHJHJIDJIBBHBPIJJJDGDIHNGHGDBDL';

/**
 * The Arabic letters that have a width by form (`arabicAdvance`) and, for each, four characters: the width in 0.025 em, plus 35, of its
 * isolated, final, initial and medial form. They are the widths of Noto Sans Arabic at 400 as Chromium shapes them, fitted on 4000 random
 * words (a mean error of 0.01 em per word; #3475). Semibold has the same widths.
 */
const ARABIC = 'دغۓنعگؤتأسآھژلظیچوىکذبمفضشكرقجإخپئطثزهةہےحۀاصي';
const ARABIC_FORMS = '6/557/@8I055>7717/@8EA<75-55JE82,&55RLKE,&55=2C71)55>77/B;G?A782=6D=5-55A771E@<76/55JE7160A:IE>7VOPIRLKEF><71)55A:>7<4D=-&55<4D<JE82A771B;G?IE821)553-C73.553-75I055<4D=3-55-&55VPPIA782';
/** The letters of Arabic that join only the letter before them (and the ones that do not join the next), as `ARABIC` has them. */
const ARABIC_RIGHT = /[آأؤإاةدذرزژوۀےۓ]/;
/**
 * The advance (in em) of the Arabic letter at `i` in `chars`, from the form that its neighbors give it, or undefined for a character that
 * `ARABIC` does not have. Vowel marks and style characters do not count as neighbors.
 */
function arabicAdvance(chars: string[], i: number): number | undefined {
    const k = ARABIC.indexOf(chars[i]);
    if (k < 0) return undefined;
    let p = i, q = i;
    while (--p >= 0 && /[\u064b-\u065f\u0670\ue800-\uefff]/.test(chars[p]));
    while (++q < chars.length && /[\u064b-\u065f\u0670\ue800-\uefff]/.test(chars[q]));
    const joinsPrev = p >= 0 && ARABIC.includes(chars[p]) && !ARABIC_RIGHT.test(chars[p]),
        joinsNext = !ARABIC_RIGHT.test(chars[i]) && q < chars.length && ARABIC.includes(chars[q]);
    return (ARABIC_FORMS.charCodeAt(k * 4 + (joinsPrev ? 1 : 0) + (joinsNext ? 2 : 0)) - 35) / 40;
}

/** Server-side shaper: no font access, so widths are estimated. Good enough for collision; the browser draws the actual text. */
export class EstimateShaper extends BaseShaper {
    /** The advance (at EM) of a character in the glyph file of its font, when the server has that file (#3689). */
    exact(_ch: string, _font: string): number | undefined { return undefined; }
    /** The advance (at EM) of a character that no glyph file gives, as the canvas of a browser measures it, when the render runs in a browser (#5517). */
    measured(_ch: string, _font: string): number | undefined { return undefined; }
    /** How far (at EM) the map draws a CJK character of a glyph file below the place of a CJK font of the browser (#3674, #3762). */
    drop(_ch: string, _font: string) { return 0; }
    /** The style has no glyphs, so the map draws every glyph from a local font, lower by `LOCAL_DROP` (#3960). */
    local = false;
    /**
     * The style has glyphs. The map draws a glyph from a local font there too when its glyph file does not have it, and each
     * glyph of text that the canvas shapes except Hebrew and Arabic (`GlyphAtlas.glyph`; #4027), and `local` follows that.
     */
    withGlyphs = false;
    protected line(text: string, font: string, spacing: number, rtl?: boolean): ShapedLine {
        // The map draws a line that the browser must shape with the canvas, not with the glyph files (see `GlyphAtlas`).
        // Such a line asks for no glyph file, unless it is one character, which the map takes from its file (`fromFile`; #3695).
        const simple = !COMPLEX.test(text), files = simple || [...text.replace(STYLE_CHARS, '')].length < 2;
        let w = 0, exact = simple;
        // Each glyph of Open Sans is about 1 px (at 24 px) wider in bold than in regular. Semibold keeps the widths of regular:
        // the glyph files of "Open Sans Semibold" that the render tests of MapLibre GL JS use have them, and the map draws
        // with those files (#3339). The family `system-ui` has a table of its own, which a heavier weight scales (#3687).
        const heavy = /[7-9]00/.test(font), system = /\|system-ui(\||$)/i.test(font), table = system ? SYSTEM_ADVANCES : ADVANCES;
        const k = !system ? 1 : heavy ? 1.05 : /[56]00/.test(font) ? 1.03 : 1;
        const bold = heavy && !system ? EM / 24 : 0, chars: string[] = [], advances: number[] = [], glyphs: Glyph[] = [];
        let scale = 1, largest = 0, own: TextStyle | undefined, drops: number[] | undefined;
        // In a column, the runs go in the order that the map gives them (`runs`: in reverse for a paragraph that starts with a right-to-left letter, and the letters of Hebrew in the order of the screen; #3465, #4141).
        const source = [...(this.upright ? columnsCode!.runs(text, this.rtl).join('') : text)];
        // In a line that the browser shapes, the map takes the glyphs of a run without a character that the browser must shape
        // from the glyph files too. A run has one style and one kind of characters (right-to-left letters, whitespace, others;
        // `styleRuns`), and with letter spacing it is one grapheme (`GlyphAtlas.line`; #4822).
        const kind = (ch: string) => this.styleOf(ch) ? 3 : /\s/.test(ch) ? 2 : +RTL.test(ch), plain: boolean[] = [];
        for (let i = 0, j; !simple && !this.upright && i < source.length; i = j) {
            for (j = i + 1; j < source.length && !spacing && kind(source[j]) === kind(source[i]) && kind(source[i]) < 3; j++);
            for (const p = !COMPLEX.test(source.slice(i, j).join('')); plain.length < j;) plain.push(p);
        }
        for (let i = 0; i < source.length; i++) {
            const ch = source[i];
            const style = this.styleOf(ch);
            if (style) { scale = style.scale; own = style; continue; }
            // An accented letter takes the advance of its base letter. A combining accent of Latin (U+0300 to U+036F), a vowel mark of Arabic
            // (U+064B to U+065F, U+0670), a point of Hebrew and a bidi control (U+200B to U+200F, U+202A to U+202E, U+2066 to U+2069) take none; a mark of another
            // script, such as a vowel sign of Devanagari, keeps its width (font-faces/complex-scripts). An Arabic letter that joins only the
            // letter before it (alef, dal, reh, waw and their forms, teh marbuta) or none (hamza) takes 0.3 em, about its width in Noto Sans
            // Arabic (#3463). An Arabic letter that `ARABIC` has takes the width of its form, which its neighbors decide (#3475). Any other
            // character takes 0.54 em.
            const c = ch.normalize('NFD').charCodeAt(0) - 32, image = this.imageGlyph(ch), file = image || !files && !plain[i] ? undefined : this.exact(ch, own?.font ?? font), known = (simple || plain[i]) && file != null;
            exact &&= known;
            const drop = known && this.drop(ch, own?.font ?? font);
            if (drop) (drops ??= Array(chars.length).fill(0))[chars.length] = drop;
            const guess = image || known ? 0 : IDEOGRAPH.test(ch) ? EM : /^[\u0300-\u036f\u064b-\u065f\u0670\u200b-\u200f\u202a-\u202e\u2066-\u2069]/.test(ch) || HEBREW_POINT.test(ch) ? 0 : c >= 0 && c < 95 ? (table.charCodeAt(c) - 60) * EM / 24 * k : EM * (arabicAdvance(source, i) ?? (/[\u0621-\u0625\u0627\u0629\u062f-\u0632\u0648\u0671-\u0677\u0688-\u0699\u06c0\u06c3-\u06cb\u06cd\u06cf\u06d2-\u06d5]/.test(ch) ? 0.3 : 0.54));
            // (A mark keeps no advance, and a character of a run that the browser shapes keeps its estimate: its form depends on its neighbors.)
            const canvas = guess && (simple || plain[i]) ? this.measured(ch, own?.font ?? font) : undefined;
            const a = scale * (image?.advance ?? (known ? file! : canvas ?? guess));
            const wide = a && !image && !known && canvas === undefined ? a + scale * bold : a;
            // A column of vertical text reads the scale of each glyph (`vertical`).
            glyphs.push(image ?? {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: a, scale, color: own?.color, font: own?.font, file: known, local: this.local || this.withGlyphs && !image && (simple || plain[i] ? !known : !COMPLEX.test(ch) || LOCAL_SCRIPTS.test(ch)) || undefined});
            largest = Math.max(largest, scale); scale = 1; own = undefined;
            w += wide; chars.push(ch); advances.push(wide);
        }
        // (The letter spacing goes after each grapheme, as the map draws it; #4322, #4379.)
        return {text, width: w + spacing * Math.max(0, graphemes(text.replace(STYLE_CHARS, '')).length - 1), chars, advances, glyphs: this.styles.length || this.inline.length || this.withGlyphs && glyphs.some(g => g.local) ? glyphs : undefined, scale: this.styles.length ? largest || 1 : undefined, rtl, exact, ...drops && {drops: chars.map((_, i) => drops![i] ?? 0)}};
    }
}

type Canvas2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/**
 * The ranges of code points of a CSS `unicode-range` ("U+0000-00FF, U+0131, U+02??"), or all code points without one. A part that
 * is no range covers nothing; the browser does not load such a face.
 */
export const codeRanges = (range?: string): number[][] => range ? range.split(',').map(p => { const [a, b = a.replace(/\?/g, 'f')] = p.trim().slice(2).split('-'); return [parseInt(a.replace(/\?/g, '0'), 16), parseInt(b, 16)]; }) : [[0, 1e7]];

/** Single-channel SDF atlas with shelf packing. Works on the main thread and in workers (OffscreenCanvas). */
export class GlyphAtlas extends BaseShaper {
    readonly width = 2048;
    /** Starts at 128 rows and doubles up to 2048 rows as glyphs arrive (#27). */
    height = 128;
    /**
     * The distance fields of the glyphs from glyph files, `width` × `height` bytes (up to 4 MB), or null until the first
     * such glyph: the glyphs drawn with the canvas never reach it, and WebGL fills a texture without data with zeros (#4527).
     */
    data: Uint8Array | null = null;
    /** Bumped whenever glyphs are added, so the renderer knows to bring its texture up to date. */
    version = 0;
    /**
     * The places of the glyphs from glyph files that the renderer has not sent yet, as [x, y, w, h] in `data`
     * (neighbors on one shelf share one). `data` has only these glyphs: the renderer computes the distance fields of
     * glyphs drawn with the canvas itself, into its texture (see `drawn`). After a reset, it sends all of `data`.
     */
    dirty: number[][] = [];
    /**
     * Glyphs drawn on the canvas (`canvas`) that wait for the renderer, each [x, y] on the canvas, then [x, y, w, h] in
     * the atlas, then its scale (`Glyph.res`). Nothing reads the pixels of the canvas back: in Firefox, `getImageData` in a worker waits until the
     * page thread is free (#1841). The renderer uploads the canvas into a texture and computes the distance field
     * of each glyph on the GPU, then calls `drawnSent`.
     */
    drawn: number[][] = [];
    /** Called when the canvas is full: the renderer takes the glyphs that wait (`drawn`) so that the canvas can be used again. */
    flush?: () => void;
    /** How many times the atlas has been emptied. Shaped text from before a reset points at stale positions. */
    resets = 0;
    /**
     * When set, a full atlas is not emptied: a glyph that does not fit is not kept, and its text waits (see `Shaped.wait`).
     * The map sets it while the text of the view does not fit in the atlas, so that each placement during a zoom does not
     * empty the atlas and draw every glyph again (#3096). `clear` unsets it.
     */
    keep = false;
    /**
     * Set by the map while a placement in slices runs, as the camera moves: a full atlas is then not emptied, and it sets
     * `keep` instead, so that the text that needs more waits until the camera stops. The map places the labels again from
     * an empty atlas then. (Emptying it during the movement placed every label of the view again in one frame: 45 ms on an
     * M4 when turning at Cairo, and more than 250 ms with the CPU slowed six times.)
     */
    hold = false;
    /**
     * Set by `defer` while a placement runs whose result the map can drop: the glyphs drawn with the canvas get their
     * places in the atlas and wait here, and `drawDeferred` draws them. An atlas that is emptied drops them. (A view whose
     * text does not fit drew its glyphs up to four times, in the placement and in each of `placeAgain`, and kept only the
     * last: in software WebGL the distance fields of the glyphs that were dropped held the next frame for seconds, #4539.)
     */
    private deferred?: [Glyph, [string, CanvasDirection, string, number, number]][];
    /** The glyphs by text, for each font: a font with the resolution before it has the glyphs that the canvas draws, and a font alone those of the glyph files. */
    private glyphs = new Map<string, Map<string, Glyph>>();
    private glyphsOf(font: string) { let m = this.glyphs.get(font); if (!m) this.glyphs.set(font, m = new Map()); return m; }
    /** The font and the resolution of the last glyph, and the maps that they have in `glyphs`. */
    private lastFont?: string; private lastRes = 0; private drawnGlyphs!: Map<string, Glyph>; private fileGlyphs!: Map<string, Glyph>;
    // Line breaking measures the words of many labels before any of them get a place in the atlas. The same word
    // can occur in dozens of names. A full atlas also tries a glyph again while it holds the last view (#4615).
    private metrics = new Map<string, [string, number, number, number, number, number]>();
    /** The pixel ratio of the screen (`devicePixelRatio`), which the map sets. */
    dpr = 1;
    /**
     * A glyph that the canvas draws is drawn at CANVAS_SCALE for text that is large on the screen (LARGE_TEXT), as MapLibre
     * GL JS draws every such glyph (#3960), and at EM for smaller text. Text without a size on the screen takes CANVAS_SCALE.
     * Both resolutions have the same layout, so the choice does not move a glyph (see `glyph`).
     */
    protected override res = CANVAS_SCALE;
    protected override resFor(screenPx?: number) { return screenPx === undefined || screenPx * this.dpr > LARGE_TEXT ? CANVAS_SCALE : 1; }
    /**
     * The runs that the browser shapes (Arabic, Hebrew, Indic, ...) that are measured and not drawn yet, each with what
     * draws it: the CSS font, the direction, the text and the offsets of the drawing. Such a run is one entry for each
     * label line, of thousands of pixels, and most labels of a dense view lose in the collision test: a run takes its place
     * in the atlas when a label that shows it is placed (`commit`). (Before, every run that a placement shaped took one,
     * and the text of a dense view at Cairo needed about eight atlases, so that a placement emptied the atlas again and again, #4504.)
     */
    private pending = new Map<Glyph, [string, CanvasDirection, string, number, number]>();
    /** Called when the atlas had to be emptied, invalidating any shaped text held elsewhere. */
    onReset?: () => void;
    private ctx!: Canvas2D;
    private penX = 1;
    private penY = 1;
    private shelf = 0;
    /** The shelf packing of the canvas, as of the atlas: the glyphs that wait for the renderer. */
    private canvasX = 0;
    private canvasY = 0;
    private canvasShelf = 0;
    /** The canvas that glyphs are drawn on, and the number of its rows that glyphs use. */
    get canvas() { return this.ctx.canvas; }
    get canvasRows() { return this.canvasY + this.canvasShelf; }

    constructor(private family: string) {
        super();
        this.ctx = this.newContext();
    }

    /** The canvas is as wide as the atlas, so that any glyph fits, and 128 rows high (1 MB), or as high as the highest glyph. */
    private newContext(height = 128): Canvas2D {
        const width = this.width;
        const canvas = typeof document === 'undefined' || typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), {width, height});
        // (A canvas in memory, not on the GPU: the renderer uploads it into its own context.)
        return canvas.getContext('2d', {willReadFrequently: true}) as Canvas2D;
    }

    /** The renderer has taken the glyphs that waited: the canvas is free again. */
    drawnSent() {
        if (this.canvasRows) this.ctx.clearRect(0, 0, this.width, this.canvasRows);
        this.drawn = []; this.canvasX = this.canvasY = this.canvasShelf = 0;
    }

    protected line(text: string, font: string, spacing: number, rtl = false): ShapedLine {
        // One atlas entry per grapheme, or per word when the browser must shape it (`wordParts`), or per run of one style in
        // a column. (A word of a right-to-left run starts with RLM, which the canvas draws from right to left; see `glyph`.)
        // The runs are those of one kind of letters, as in a line that has Hebrew or Arabic and a glyph from a local font,
        // which drops (`LOCAL_DROP`) where Hebrew and Arabic keep their place in a style with glyphs (#4027).
        // MapLibre GL JS puts the letter spacing after each grapheme and turns it off only for a label with a cursive script such as
        // Arabic (`tile.ts`). With letter spacing, a line of complex text is one part for each grapheme, in the order of the screen,
        // so Hebrew, Devanagari, Thai and Myanmar get it too (#4322, #4379).
        // A run of level 1 (RLM) is reversed, and its brackets are mirrored, as the canvas draws them without letter spacing
        // and as MapLibre GL JS does (rule L4 of the bidirectional algorithm, #4823, #4824).
        // Text with RLM or a right-to-left letter outside the BMP and no character of COMPLEX takes this order too (#4833).
        const parts = !COMPLEX.test(text) && (this.upright || !/[\u200f\ud802\ud803\ud83a\ud83b]/.test(text)) ? graphemes(text) : spacing && !this.upright ? styleRuns(text, rtl).flatMap(p => { const g = graphemes(p.replace(RLM, '')); return p[0] === RLM ? g.reverse().map(c => MIRROR[MIRROR.indexOf(c) ^ 1] ?? c) : g; }) : this.upright ? columnsCode!.runs(text, this.rtl) : wordParts(styleRuns(text, rtl));
        const {glyphs, chars} = this.styled(parts, (p, own) => this.imageGlyph(p) ?? this.glyph(p, own ?? font));
        let width = spacing * Math.max(0, glyphs.length - 1);
        for (const g of glyphs) width += g.advance;
        return {text, width, glyphs, chars, advances: glyphs.map(g => g.advance)};
    }

    /**
     * Line breaking measures the whole paragraph and each word of a label. Complex text is one atlas entry for each
     * piece, so these pieces are measured with the canvas and not drawn: only the lines that the label draws go into
     * the atlas (#3045). The widths are those of the drawn lines, because both come from `measureText` of the same text.
     */
    private measuring = false;
    protected measure(text: string, font: string, spacing: number) {
        this.measuring = true;
        try { return super.measure(text, font, spacing); } finally { this.measuring = false; }
    }

    /** Label fonts arrive as "style weight|family|font stack" (see `fontKey`); each family of the stack is tried in order before the map default. */
    private css(font: string, scale = 1) {
        const [variant, family, stack] = splitFontKey(font), list = cssFamilies(stack ?? family);
        // (After web fonts load, a family that is never found ends the string: Chromium keeps, in a worker, the font that it
        // resolved for each font string, also for a new context, and a new string resolves the fonts again.)
        // (A family with web fonts of this map comes first under the name that its faces have in the browser, see `own`.)
        const families = `${list ? list + ', ' : ''}${this.family}`.replace(/"([^"]*)"/g, (q, f: string) => this.own.has(f.toLowerCase()) ? `"${this.own.get(f.toLowerCase())}", ${q}` : q);
        return `${variant} ${EM * scale}px ${families}${this.fontsRev ? `, "map-jr-${this.fontsRev}"` : ''}`;
    }
    /**
     * The families of the web fonts of this map (`fonts`, `font-faces`), by family name in lower case (CSS family names ignore case), each with the name of the map's own faces. On the
     * page thread, `document.fonts` is shared by every map of the page: under its own name, a face of one map does not
     * change the text of another map, and both renderers measure the same text (#3798).
     */
    readonly own = new Map<string, string>();

    /**
     * Looks up the fonts of the style (values of `text-font`) before the first labels need them. The first use of a
     * font family can take half a second, while the browser looks for the font and its fallback, and the first label
     * placement would wait for it. One font is looked up in each task, so that the messages of the tiles go between.
     * Nothing is drawn: what the labels look like does not change. A style with glyph files needs no lookup; its first
     * glyph files are requested here instead.
     */
    warm(fonts: unknown[]) {
        // With glyph files, the file of the first 256 characters of each font stack is requested now, before the tiles
        // arrive: nearly every label needs it, and otherwise its request would wait for the first placement (#371).
        // (A font stack whose face of `font-faces` covers all of 0-255 needs no such file; #4139.)
        if (this.glyphsURL) { for (const names of fonts) { const stack = Array.isArray(names) ? names.join(',') : String(names); this.face(stack, 0, 255) ?? this.file(stack, 0, true); } return; }
        const todo = [...new Set(fonts.map(names => this.css(fontKey(names), CANVAS_SCALE)))];
        const next = () => {
            const css = todo.shift();
            if (!css || this.glyphsURL) return;
            if (!this.warmed.has(css)) { this.warmed.add(css); this.ctx.font = css; this.ctx.measureText('a'); }
            setTimeout(next);
        };
        setTimeout(next);
    }
    private warmed = new Set<string>();
    /**
     * Looks up, for each font of `fonts`, the fallback fonts of the scripts that the canvas has drawn so far (see `scripts`),
     * and the font itself for a font that `warm` did not reach. The first character of a script in a font style (weight
     * and italic) makes the browser look for a font that has it: 5 to 15 ms, and a zoom that brings labels of that style
     * into view would wait for it in one frame (#4532). The engine calls this at each `idle`. One font and one script are
     * looked up in each task while `idle()` is true, so that the lookups do not slow a move; the rest waits for the next call.
     * Nothing is drawn. (A worker of Firefox looks up a font when a label needs it: see `FIREFOX_WORKER`.)
     */
    warmScripts(fonts: unknown[], idle: () => boolean = () => true) {
        if (FIREFOX_WORKER) return;
        this.idle = idle;
        for (const css of new Set([...new Set(fonts.map(names => fontKey(names)))].map(key => this.css(key)))) {
            if (!this.glyphsURL && !this.warmed.has(css)) { this.warmed.add(css); this.lookups.push([css, 'a']); }
            for (const ch of this.scripts.values()) if (!this.warmed.has(css + '|' + ch)) { this.warmed.add(css + '|' + ch); this.lookups.push([css, ch]); }
        }
        if (this.lookups.length && !this.looking) { this.looking = true; setTimeout(this.lookup); }
    }
    private lookups: [string, string][] = [];
    private looking = false;
    private idle = () => true;
    private lookup = () => {
        if (!this.idle()) { this.looking = false; return; }
        const next = this.lookups.shift();
        if (next) { this.ctx.font = next[0]; this.ctx.measureText(next[1]); }
        if ((this.looking = this.lookups.length > 0)) setTimeout(this.lookup);
    };
    /**
     * The scripts to look up, each with one character, by block of 128 code points (all of CJK Unified Ideographs is one,
     * and all of the Hangul syllables): the scripts that the canvas has drawn, and from the start Han, kana, Hangul, Arabic,
     * Hebrew, Devanagari and Thai, which the canvas draws also in a style with glyph files. A zoom brings a script into view
     * that the first view did not have (Japanese names at Tokyo appear after zoom 11), and the first Han or Hangul
     * character of a font style took 10 ms in Chromium on the Mac. Latin, general punctuation and variation selectors are left out.
     */
    private scripts = new Map<number, string>([...'大あ한عאकก'].map(ch => [scriptBlock(ch.codePointAt(0)!), ch]));
    private seen(text: string) {
        for (const ch of text) {
            const c = ch.codePointAt(0)!;
            if (c < 0x370 || (c >= 0x2000 && c < 0x2070) || (c >= 0xFE00 && c < 0xFE10)) continue;
            const block = scriptBlock(c);
            if (!this.scripts.has(block)) this.scripts.set(block, ch);
            return;
        }
    }
    /** The number of times that web fonts were loaded (see `css`). */
    private fontsRev = 0;

    /**
     * Forgets every glyph, e.g. after a web font finishes loading and text must be redrawn with it. With `full`, the atlas
     * is emptied only because it is full: the text keeps its sizes (see `measures`).
     */
    clear(fontsChanged = false, full = false) {
        // A canvas context remembers which font it resolved for a given font string, so after new fonts load it
        // would keep drawing with the old fallback. A fresh context resolves them again.
        if (fontsChanged) { this.ctx = this.newContext(); this.warmed.clear(); this.lookups = []; this.fontsRev++; }
        if (this.deferred) this.deferred = [];
        if (!full || fontsChanged) this.metrics.clear();
        this.data = null; for (const m of this.glyphs.values()) m.clear(); this.pending.clear(); this.reset(!full); this.drawnSent();
        this.penX = this.penY = 1; this.shelf = 0;
        this.version++; this.resets++; this.dirty = []; this.keep = false;
    }

    /**
     * The glyphs of the style (`glyphs`: a URL with `{fontstack}` and `{range}`), as MapLibre uses them. A file has the
     * glyphs of 256 characters of one font stack, each as a distance field of the same kind as this atlas has, with
     * its measures. Text is then the same on each device, and its widths are those of MapLibre. A character that the
     * files do not have (most ideographs, emoji) and text that the browser must shape are drawn with the canvas.
     */
    glyphsURL?: string;
    /**
     * The faces of `font-faces` and `fonts` (the engine's `fontsLoaded`), each with its `text-font` name, the code points that it
     * covers (`codeRanges`), its `face` once it has loaded, and `dropped` when it failed to load.
     */
    faces = new Map<string, {name: string; ranges: number[][]; face?: unknown; dropped?: boolean}>();
    /** Whether a face of a name of the stack covers a code point: true when it has loaded, 0 while it loads (see `faces`). */
    private face(stack: string, code: number, last = code) {
        for (const name of stack.split(',')) for (const f of this.faces.values()) if (!f.dropped && f.name === name.trim() && f.ranges.some(([a, b]) => code >= a && last <= b)) return !!f.face || 0;
    }
    /** Gives the atlas another URL for the glyph files: the files of the URL before are forgotten. */
    setGlyphs(url?: string) { this.glyphsURL = url; this.ranges = new Map(); this.early.clear(); this.clear(); }
    fetchGlyphs?: (url: string) => Promise<Response>;
    /** Called when the request of a glyph file fails: once for each file, at its first failure, or when a label first needs it (see `early`). */
    onGlyphsError?: (err: Error) => void;
    /** By font stack and range: a glyph file, 0 while it is on its way, null when there is none. */
    private ranges = new Map<string, GlyphFile | 0 | null>();
    /** The files that `warm` requested and no label needed yet, each with its error when it failed: MapLibre GL JS requests no such file, so its failure is reported when a label needs it (#5465). */
    private early = new Map<string, Error | null>();
    /** The glyph file of a font stack and range: requested when it is not known yet (0 while it is on its way). */
    private file(stack: string, code: number, early?: boolean) {
        const range = code >> 8, key = stack + '|' + range, had = this.ranges.get(key), err = !early && this.early.get(key);
        if (!early) this.early.delete(key); else if (had === undefined) this.early.set(key, null);
        if (err) this.onGlyphsError?.(err);
        // (A file that keeps only the glyphs that were used is requested again for another one. The browser often has it in its cache.)
        if (had !== undefined && !(had && had.part && !had.asked.has(code))) return had;
        // (A stack that starts with a generic family has no file: the canvas draws it, as after a file that failed; #5098.)
        if (startsGeneric(stack)) { this.ranges.set(key, null); return null; }
        this.ranges.set(key, 0);
        this.loading++;
        this.load(key, this.glyphsURL!.replace('{fontstack}', encodeURIComponent(stack)).replace('{range}', `${range * 256}-${range * 256 + 255}`), 0, had || undefined);
        return 0;
    }
    /** Lets the glyphs of old files go that no text has used, while the files together have more than GLYPH_BYTES. It runs again later for the files that are too new. */
    private trim() {
        const now = performance.now(), files = [...this.ranges.values()].filter(f => !!f) as GlyphFile[];
        let bytes = files.reduce((sum, f) => sum + f.bytes, 0);
        for (const f of files.sort((a, b) => a.read - b.read)) {
            if (bytes <= GLYPH_BYTES || now - f.read < GLYPH_AGE) break;
            if (!f.bytes) continue;
            bytes -= f.bytes;
            // (A bitmap is a view of the whole file, so it is copied.)
            f.glyphs = new Map([...f.asked].map(code => { const g = f.glyphs.get(code); return [code, g && {...g, bitmap: g.bitmap?.slice()}]; }));
            f.bytes = 0; f.part = true;
        }
        if (bytes > GLYPH_BYTES) this.trimming ??= setTimeout(() => { this.trimming = undefined; this.trim(); }, GLYPH_AGE);
    }
    private trimming?: ReturnType<typeof setTimeout>;
    /**
     * Requests a glyph file. A file that is not a glyph file, or that does not arrive, is the same as no file: the text
     * then uses the canvas, and the count of files on their way goes down in each case, or the map is never idle. A
     * failed request is reported once, and a request that can succeed later (no network, an HTTP status 5xx) is made
     * again after 0.5 s, 1 s and 2 s, and then every 15 s, up to GLYPH_RETRIES times, in the background: the map stays
     * idle, and the text keeps the canvas until a request brings the file (#2951).
     */
    private load(key: string, url: string, tries: number, had?: GlyphFile) {
        const ranges = this.ranges;
        // E1163: The request for the resource failed. When a file of `glyphs` gives HTTP 404, the server often does not have
        // the font that the message names. A layer with no `text-font` asks for "Open Sans Regular" and "Arial Unicode MS
        // Regular", which many servers do not have: set `text-font` to a font that the other layers of the style use.
        this.fetchGlyphs!(url).then(res => { if (!res.ok) throw requestError('glyphs', url, `HTTP ${res.status}${res.status == 404 ? `. If the server does not have the font "${key.slice(0, key.lastIndexOf('|'))}", set "text-font" of the layer to a font that it has` : ''}`, undefined, res.status); return res.arrayBuffer(); })
            .then((bytes): GlyphFile => ({glyphs: readGlyphs(new Uint8Array(bytes)), asked: had?.asked ?? new Set(), bytes: bytes.byteLength, read: performance.now()}), err => {
                if (ranges !== this.ranges) return null;
                if (!tries) if (this.early.has(key)) this.early.set(key, err); else this.onGlyphsError?.(err);
                if (tries < GLYPH_RETRIES && !finalFailure(err)) setTimeout(() => ranges === this.ranges && this.load(key, url, tries + 1, had), tries < 3 ? 500 * 2 ** tries : 15000);
                return null;
            }).catch(() => null)
            .then(found => {
                // (When the second request of a file fails, the glyphs that were used stay, and the canvas draws the others.)
                if (!tries) { if (!found && had) had.part = false; ranges.set(key, found ?? had ?? null); this.loading--; }
                else if (!found || ranges !== this.ranges) return;
                // (A file that arrives at a later request replaces the glyphs that the canvas drew for its characters.)
                else { ranges.set(key, found); this.clear(); this.onReset?.(); }
                if (found) this.trim();
                this.generation++; this.measures++; this.onGlyphs?.();
            });
    }
    /** A glyph that does not fit in the full atlas (see `keep`): the text waits, and the glyph is not kept. */
    private full(): Glyph { this.waiting = true; return {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: EM / 2}; }
    private fromFile(text: string, stack: string): Glyph | null | undefined | false {
        const code = text.codePointAt(0)!;
        if (text.length > (code > 0xFFFF ? 2 : 1)) return null;
        const file = this.file(stack, code);
        if (!file) return file === 0 ? undefined : null;
        file.asked.add(code); file.read = performance.now();
        const f = file.glyphs.get(code);
        // (A glyph with a size that cannot be right is not used: it must not write outside its place in the atlas.)
        if (!f || (f[3] ?? 0) > 250 || (f[4] ?? 0) > 250 || f.bitmap && f.bitmap.length !== ((f[3] ?? 0) + 6) * ((f[4] ?? 0) + 6)) return null;
        // (The files have a border of 3 pixels about each glyph, the atlas one of SDF_BUFFER.)
        const pad = SDF_BUFFER - 3, gw = (f[3] ?? 0) + 6, w = gw + 2 * pad, h = (f[4] ?? 0) + 6 + 2 * pad;
        const g: Glyph = {x: 0, y: 0, w: 0, h: 0, left: f[5] ?? 0, top: (f[6] ?? 0) + 17 + BASELINE * EM, advance: f[7] ?? 0, file: true};
        if (f.bitmap) {
            const cell = new Uint8Array(w * h);
            for (let row = 0; row < h - 2 * pad; row++) cell.set(f.bitmap.subarray(row * gw, row * gw + gw), (row + pad) * w + pad);
            if (!this.pack(g, cell, w, h)) return false;
        }
        return g;
    }
    /** Finds the place of a glyph in the atlas. With `sdf` (a glyph from a file), its distance field goes into `data`. */
    private pack(g: Glyph, sdf: Uint8Array | null, w: number, h: number): boolean {
        if (this.penX + w + 1 > this.width) { this.penX = 1; this.penY += this.shelf + 1; this.shelf = 0; }
        // (Rows keep their offsets when the atlas grows: the renderer copies its texture into a larger one.)
        while (this.penY + h + 1 > this.height && this.height < 2048) {
            this.height *= 2;
            if (this.data) { const data = new Uint8Array(this.width * this.height); data.set(this.data); this.data = data; }
        }
        if (this.penY + h + 1 > this.height) {
            if (this.keep || this.hold) { this.keep = true; return false; }
            // Atlas full: start over. Shaped text holds glyph references, so drop those too.
            this.clear(false, true);
            this.onReset?.();
        }
        g.x = this.penX; g.y = this.penY; g.w = w; g.h = h;
        if (sdf) {
            const data = this.data ??= new Uint8Array(this.width * this.height);
            for (let row = 0; row < h; row++) data.set(sdf.subarray(row * w, row * w + w), (g.y + row) * this.width + g.x);
            const last = this.dirty[this.dirty.length - 1];
            if (last && last[1] === g.y && last[0] + last[2] + 1 === g.x) { last[2] += w + 1; last[3] = Math.max(last[3], h); }
            else this.dirty.push([g.x, g.y, w, h]);
        }
        this.penX += w + 1;
        this.shelf = Math.max(this.shelf, h);
        this.version++;
        return true;
    }

    /** Finds a place on the canvas for a glyph of w × h pixels; the renderer takes the glyphs on it first when it is full. */
    private place(w: number, h: number): [number, number] {
        if (this.canvasX + w > this.width) { this.canvasX = 0; this.canvasY += this.canvasShelf; this.canvasShelf = 0; }
        if (this.canvasY + h > this.ctx.canvas.height) {
            if (this.drawn.length) this.flush?.();
            this.drawnSent();
            if (h > this.ctx.canvas.height) this.ctx = this.newContext(h);
        }
        const at: [number, number] = [this.canvasX, this.canvasY];
        this.canvasX += w; this.canvasShelf = Math.max(this.canvasShelf, h);
        return at;
    }

    private glyph(text: string, font: string): Glyph {
        // (A glyph that the canvas draws is kept for each resolution, see `resFor`, and a glyph of a glyph file once.)
        // (The maps of the last font are kept: this runs for each character of each label, and a key with the font in it takes longer to make and to find.)
        if (this.lastFont !== font || this.lastRes !== this.res) { this.lastFont = font; this.lastRes = this.res; this.drawnGlyphs = this.glyphsOf(this.res + font); this.fileGlyphs = this.glyphsOf(font); }
        const {drawnGlyphs, fileGlyphs} = this;
        let g = drawnGlyphs.get(text) ?? fileGlyphs.get(text);
        // (Rich text copies its glyphs, so a run that waits is drawn before the copy: see `pending`.)
        if (g) return this.pending.has(g) && this.copies && !this.draw(g) ? this.full() : g;
        const stack = this.glyphsURL && splitFontKey(font)[2];
        // A face of `font-faces` that covers the character draws it before the glyph file, as in MapLibre GL JS; while the face
        // loads, the text waits for it (#4139).
        const face = stack && this.face(stack, text.codePointAt(0)!);
        if (stack && !face) {
            const found = face === 0 ? undefined : this.fromFile(text, stack);
            // (A glyph that waits for its file is not kept: the text is shaped again when the file is there.)
            if (found === undefined) { this.waiting = true; return {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance: EM / 2}; }
            if (found) { fileGlyphs.set(text, found); return found; }
            if (found === false) return this.full();
        }
        const ctx = this.ctx, direction = text[0] === RLM ? 'rtl' : 'ltr', complex = COMPLEX.test(text);
        // The advance of a grapheme is measured at CANVAS_SCALE for both resolutions, so that text breaks into the same lines and
        // its glyphs have the same places at both; a glyph drawn at EM has the box that is measured at EM. A run that the browser
        // shapes is measured and drawn at its resolution only, and its advance is the width that is drawn: at EM, Chromium on
        // Linux rounds the width of a run, which then differs from half of it at CANVAS_SCALE by up to about 1 %, and a label is centered on
        // its advance (#4000). Line breaking still measures such text at CANVAS_SCALE (`measuring`). A run that is too wide
        // for the atlas at CANVAS_SCALE is drawn at EM.
        let r = complex && !this.measuring ? this.res : CANVAS_SCALE, css, width, left, top, gw, gh, w, h, advance = 0;
        do {
            // The resolution and font determine the CSS font. The first character of the text sets the direction.
            const id = r + ':' + font.length + ':' + font + '|' + text, saved = this.metrics.get(id);
            if (saved) [css, width, left, top, gw, gh] = saved;
            else {
                css = this.css(font, r);
                ctx.font = css;
                // (The base direction orders a line that mixes directions; `left` keeps the measured box where it is drawn.)
                ctx.direction = direction; ctx.textAlign = 'left';
                const m = ctx.measureText(text);
                this.seen(text);
                width = m.width / r;
                // Chromium hints text and then rounds each advance to whole pixels (27 for "á" in Noto Sans at 48 px in the render
                // job of CI, where the font has 26.54), which moved the glyphs of a label by up to half a pixel. The advance of a
                // grapheme is measured without hinting, as a glyph file has it; the glyph is still drawn as the browser draws text
                // (#3960). An ideograph is as wide as the em, which hinting does not change.
                if (!complex && !IDEOGRAPH.test(text)) { ctx.textRendering = 'geometricPrecision'; width = ctx.measureText(text).width / r; ctx.textRendering = 'auto'; }
                left = Math.ceil(m.actualBoundingBoxLeft); top = Math.ceil(m.actualBoundingBoxAscent);
                gw = Math.max(0, left + Math.ceil(m.actualBoundingBoxRight)); gh = Math.max(0, top + Math.ceil(m.actualBoundingBoxDescent));
                // Keep only the numbers and font, never the browser's TextMetrics or a place in the atlas.
                if (this.metrics.size >= 2048) this.metrics.clear();
                this.metrics.set(id, [css, width, left, top, gw, gh]);
            }
            if (r === CANVAS_SCALE || complex) advance = width;
            if (this.measuring && complex) return {x: 0, y: 0, w: 0, h: 0, left: 0, top: 0, advance};
            w = gw + 2 * SDF_BUFFER * r; h = gh + 2 * SDF_BUFFER * r;
        } while ((w >= this.width || r > this.res) && r > 1 && (r = 1));
        // MapLibre GL JS draws a glyph from a local font lower (LOCAL_DROP): each glyph of a style without glyphs, and in a style
        // with glyphs a grapheme that it does not take from a file (CJK, a cluster, a file that failed) and the scripts of
        // LOCAL_SCRIPTS (#4027). A run of Hebrew or Arabic stands in for the glyphs of a file and does not move.
        const local = !this.glyphsURL || !complex || LOCAL_SCRIPTS.test(text);
        g = {x: 0, y: 0, w, h, left: -left / r, top: local ? top / r - LOCAL_DROP : top / r, advance, res: r, local: local || undefined};
        if (gw && gh && w < this.width) {
            this.pending.set(g, [css, direction, text, left, top]);
            // A dense view of Osaka can fill the atlas with ideographs of labels that lose the collision test (#4645).
            // Let measured ideographs wait for commit too, up to about one atlas of 32 px glyphs.
            const wait = complex || this.measuring && IDEOGRAPH.test(text) && this.pending.size <= 4096;
            if ((!wait || this.copies) && !this.draw(g)) { this.pending.delete(g); return this.full(); }
        } else { g.w = g.h = 0; }
        drawnGlyphs.set(text, g);
        return g;
    }
    /** Defers the drawing of glyphs until `drawDeferred` (see `deferred`). */
    defer() { this.deferred = []; }
    /** Draws the glyphs that `defer` held back, and ends the deferral. */
    drawDeferred() {
        const d = this.deferred;
        this.deferred = undefined;
        if (d) for (const [g, how] of d) this.paint(g, how);
    }
    /** Gives a glyph of `pending` its place in the atlas and draws it on the canvas; false when the full atlas keeps its glyphs. */
    private draw(g: Glyph): boolean {
        // (The place in the atlas comes first: when the atlas is full, it is emptied, and the canvas with it.)
        const how = this.pending.get(g)!;
        if (!this.pack(g, null, g.w, g.h)) return false;
        this.pending.delete(g);
        if (this.deferred) this.deferred.push([g, how]); else this.paint(g, how);
        return true;
    }
    /** Draws a glyph that has its place in the atlas on the canvas, with what `pending` had for it. */
    private paint(g: Glyph, [css, direction, text, left, top]: [string, CanvasDirection, string, number, number]) {
        const r = g.res ?? 1, B = SDF_BUFFER * r;
        const [x, y] = this.place(g.w, g.h), c = this.ctx;
        c.font = css; c.direction = direction; c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillStyle = '#000';
        c.fillText(text, x + B + left, y + B + top);
        this.drawn.push([x, y, g.x, g.y, g.w, g.h, r]);
        this.version++; // (`pack` raised it before the glyph was painted, and the renderer may have taken a full canvas since: #5127.)
    }
    /** See `Shaper.commit`. When a glyph empties the full atlas, the glyphs of the text before it are stale, as in `shape`. */
    commit(shaped: Shaped): boolean {
        if (this.pending.size) for (const l of shaped.lines) for (const g of l.glyphs ?? []) if (this.pending.has(g) && !this.draw(g)) return false;
        return true;
    }
}

/**
 * Reads a glyph file: for each glyph a record of its fields by number (1 id, 3 width, 4 height, 5 left, 6 top, 7 advance) and its bitmap.
 * With `whole`, a file that is empty, does not start with a font stack or ends inside a message throws (the server render, #3689).
 */
export function readGlyphs(bytes: Uint8Array, whole?: boolean) {
    const out = new Map<number, FileGlyph>(), file = new Pbf(bytes);
    while (file.pos < file.end) {
        const tag = file.varint();
        if (tag !== 10) { file.skip(tag & 7); continue; }
        const stack = file.sub();
        while (stack.pos < stack.end) {
            const t = stack.varint();
            if (t !== 26) { stack.skip(t & 7); continue; }
            const g = stack.sub(), glyph: FileGlyph = {};
            while (g.pos < g.end) {
                const k = g.varint(), field = k >> 3;
                if (field === 2) { const len = g.varint(); glyph.bitmap = bytes.subarray(g.pos, g.pos += len); }
                else if (k & 7) g.skip(k & 7);
                else glyph[field] = field === 5 || field === 6 ? g.svarint() : g.varint();
            }
            out.set(glyph[1], glyph);
        }
    }
    if (whole && (bytes[0] !== 10 || file.pos > file.end)) throw Error('the file is empty, cut short or no glyph file');
    return out;
}
