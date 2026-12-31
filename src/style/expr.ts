/**
 * Style expressions compiled once into plain closures (no interpreter objects, no `new Function`, so CSP-safe).
 * Covers the commonly used subset of the MapLibre expression language plus legacy filters and legacy `stops` functions.
 */
export interface Feature { type: number; id?: number | string; properties: Record<string, any>; /** Set while a tile is built: the feature's state, for `feature-state`. */ state?: Record<string, unknown> }
export interface Ctx { zoom: number; f: Feature | null; /** The value so far, when a cluster property is combined from its points. */ accumulated?: unknown; /** Heatmap color ramps are evaluated over this, from 0 to 1. */ density?: number;
    /** The pitch and the bearing of the map in degrees, for `["pitch"]` and `["bearing"]` in the filter of a symbol layer (0 elsewhere). */
    pitch?: number; bearing?: number;
    /** The distance from the camera to the symbol, for `["distance-from-camera"]` in the same place: 1 is the distance to the center of the map (and the value elsewhere). */
    distance?: number }
export type Fn = (c: Ctx) => any;
/** `list`: a value of a `raw` property; when its first item is no operator, it is a list of values (fonts, anchors). */
export interface Flags { dd: boolean; zoom: boolean; list?: unknown; /** The expression reads `["pitch"]`, `["bearing"]` or `["distance-from-camera"]`. */ camera?: boolean }
export type RGBA = [number, number, number, number];
import {bezier} from '../geo/geo.ts';
import {VARIANT} from './markers.ts';

/**
 * The values of the variables of `let`, while a `let` expression is being evaluated; `var` reads them. It has a null
 * prototype, so a variable named `__proto__` or `constructor` is an ordinary entry. Evaluation is synchronous and
 * JavaScript is single-threaded, so one shared object is safe: each `let` saves the names it binds and restores them
 * afterwards, which also gives an inner `let` its own values for a name that an outer one bound.
 */
const scope: Record<string, unknown> = Object.create(null);
// The names that an enclosing `let` binds, counted while an expression compiles, so that a `var` with no binding is a
// mistake with a message rather than a silent null (the old substitution of values into each `var` caught this).
const declared = new Map<string, number>();

const colorCache = new Map<string, RGBA | null>();
/**
 * The value of a CSS color name (#72). A thread with a 2d canvas asks the browser, which knows the same 148 names as
 * the table of MapLibre GL JS (all of them compared in Chromium, Firefox and WebKit, on the page and in a worker). A
 * thread without one takes the table of color-names.ts, which `useColorNames` gives it. The browser also accepts
 * the system colors (`canvas`, `buttontext`, ...) and `currentcolor`, whose values depend on the browser and its
 * theme: MapLibre GL JS (`parseCssColor`) rejects them, so they are refused before the canvas sees them.
 */
let table: Record<string, string> | undefined, ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null | undefined;
export const useColorNames = (names: Record<string, string>) => { table = names; colorCache.clear(); };
/** Whether this thread can ask the browser for a color name: a worker without it loads the table first (worker.ts). */
export const browserColors = () => !!(ctx ??= (() => {
    try { return typeof OffscreenCanvas != 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') : typeof document != 'undefined' ? document.createElement('canvas').getContext('2d') : null; } catch { return null; }
})());
function byName(s: string): string | undefined {
    if (table || !/^[a-z]+$/.test(s) || /text$|^(accent|active|appworkspace|background|button|canvas|currentcolor|field|highlight|inactive|info|mark|menu|scrollbar|selecteditem|threed|window)/.test(s) || !browserColors()) return table?.[s];
    // (A name that the browser does not know leaves the old value: two different old values tell it from black.)
    ctx!.fillStyle = '#000'; ctx!.fillStyle = s; const a = ctx!.fillStyle;
    ctx!.fillStyle = '#fff'; ctx!.fillStyle = s;
    return a === ctx!.fillStyle ? a as string : undefined;
}
/** Arrays known to be colors, so interpolation can treat them differently from plain number arrays. */
const COLORS = new WeakSet<object>();
const color = (c: RGBA): RGBA => { COLORS.add(c); return c; };

export function parseColor(input: string): RGBA | null {
    let c = colorCache.get(input);
    if (c !== undefined) return c;
    const s = input.trim().toLowerCase();
    c = parseColorUncached(s);
    // Every color is an array of doubles: a literal of 0 and 1 (`#00f`, `transparent`) is an array of small integers to V8, and code that
    // reads colors of both kinds leaves its optimized code once (#3375). Storing into an array that starts as doubles keeps that kind.
    // (A color with channels before a clip keeps its array: `UNCLIPPED` is keyed by it, and `clip` makes arrays of doubles.)
    if (c) { if (!UNCLIPPED.has(c)) { const d = [.5, .5, .5, .5]; for (let i = 0; i < 4; i++) d[i] = c[i]; c = d as RGBA; } COLORS.add(c); }
    // A name that this thread cannot resolve yet (a worker whose part `colors` failed) is not remembered, so that it parses once the table is there (#2449).
    else if (!table && /^[a-z]+$/.test(s) && !browserColors()) return c;
    if (colorCache.size > 4096) colorCache.clear(); // (styles and data from other parties: the cache has a limit)
    colorCache.set(input, c);
    return c;
}

function parseColorUncached(s: string): RGBA | null {
    if (s === 'transparent') return [0, 0, 0, 0];
    s = byName(s) ?? s;
    if (s[0] === '#') {
        const h = s.slice(1);
        if (!/^[0-9a-f]+$/.test(h)) return null;
        if (h.length === 3 || h.length === 4) {
            const v = [...h].map(ch => parseInt(ch + ch, 16) / 255);
            return [v[0], v[1], v[2], v[3] ?? 1];
        }
        if (h.length === 6 || h.length === 8) {
            const v = [0, 2, 4, 6].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
            return [v[0], v[1], v[2], h.length === 8 ? v[3] : 1];
        }
        return null;
    }
    const ok = OK_COLOR.exec(s);
    if (ok) {
        // oklab() and oklch() as MapLibre GL JS reads them: a percentage of a or b or of the chroma is of 0.4, `none` is 0,
        // and only the hue of oklch() has an angle unit.
        const lch = ok[1], v = ok.slice(2).map((p = '1', i) => {
            const n = parseFloat(p), unit = /[%a-z]*$/.exec(p)![0], k = ANGLE[unit as 'deg'];
            return p === 'none' ? 0 : unit === '%' ? (lch && i === 2 ? NaN : n / 100 * (i % 3 ? 0.4 : 1)) : k ? (lch && i === 2 ? n % (360 / k) * k : NaN) : n;
        });
        if (!v.every(Number.isFinite)) return null;
        const c = Math.max(v[1], 0), h = v[2] % 360 * Math.PI / 180;
        return fromOklab([Math.min(1, Math.max(0, v[0])), lch ? c * Math.cos(h) : v[1], lch ? c * Math.sin(h) : v[2], Math.min(1, Math.max(0, v[3]))]);
    }
    const p3 = P3_COLOR.exec(s);
    if (p3) {
        // A percentage is of 1, `none` is 0, a channel is limited to 1e6, and alpha to 0 to 1, as in MapLibre GL JS.
        const v = p3.slice(1).map((p = '1') => p === 'none' ? 0 : p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p));
        if (!v.every(Number.isFinite)) return null;
        const l = v.slice(0, 3).map(x => toLinear(Math.min(1e6, Math.max(-1e6, x))));
        return clip([0, 3, 6].map(i => fromLinearRaw(P3[i] * l[0] + P3[i + 1] * l[1] + P3[i + 2] * l[2])).concat(Math.min(1, Math.max(0, v[3]))));
    }
    // The regular expressions below are copied from `parseCssColor` of the MapLibre style specification (BSD-3-Clause; see
    // THIRD-PARTY-LICENSES.md). rgb() and hsl() as MapLibre GL JS reads them: one separator style (all commas, or spaces with an
    // optional `/` before the alpha), channels and alpha clamped to their range, `%` required after the saturation and the
    // lightness, only the unit `deg` for the hue, and `null` for a number that does not parse (#2893).
    const clamp = (n: number, max: number) => Math.min(Math.max(0, n), max);
    const fmt = (...f: (string | undefined)[]) => f.join('');
    const okFmt = (f: string) => f === '  ' || f === '  /' || f === ',,' || f === ',,,';
    if (s.startsWith('rgb')) {
        const m = /^rgba?\(\s*([\de.+-]+)(%)?(?:\s+|\s*(,)\s*)([\de.+-]+)(%)?(?:\s+|\s*(,)\s*)([\de.+-]+)(%)?(?:\s*([,/])\s*([\de.+-]+)(%)?)?\s*\)$/.exec(s);
        if (!m) return null;
        const max = fmt(m[2], m[5], m[8]) === '%%%' ? 100 : fmt(m[2], m[5], m[8]) === '' ? 255 : 0;
        if (!max || !okFmt(fmt(m[3] || ' ', m[6] || ' ', m[9]))) return null;
        const v: RGBA = [clamp(+m[1] / max, 1), clamp(+m[4] / max, 1), clamp(+m[7] / max, 1), m[10] ? clamp(m[11] ? +m[10] / 100 : +m[10], 1) : 1];
        return v.some(Number.isNaN) ? null : v;
    }
    const m = /^hsla?\(\s*([\de.+-]+)(?:deg)?(?:\s+|\s*(,)\s*)([\de.+-]+)%(?:\s+|\s*(,)\s*)([\de.+-]+)%(?:\s*([,/])\s*([\de.+-]+)(%)?)?\s*\)$/.exec(s);
    if (!m || !okFmt(fmt(m[2] || ' ', m[4] || ' ', m[6]))) return null;
    const hue = (+m[1] % 360 + 360) % 360, sat = clamp(+m[3], 100) / 100, l = clamp(+m[5], 100) / 100, a = m[7] ? clamp(m[8] ? +m[7] / 100 : +m[7], 1) : 1;
    if ([hue, sat, l, a].some(Number.isNaN)) return null;
    const f = (n: number) => { const k = (n + hue / 30) % 12; return l - sat * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4), a];
}

const GEOM = ['Unknown', 'Point', 'LineString', 'Polygon'];
/**
 * The value of the property `k` of `o`, or `undefined`: a name that every object has (`constructor`, `toString`,
 * `__proto__`) is a property only when the feature has it (#3577).
 */
export const own = (o: any, k: any) => o != null && Object.hasOwn(o, k) ? o[k] : undefined;
const rgbaText = (v: RGBA) => `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)},${v[3]})`;
/**
 * The value `v` of the text or the image of a feature as text, as `String` gives it (`null` and `undefined` are no text).
 * A value that cannot become text is no text, with a warning, so that one feature does not fail its source (#4272).
 * `where` names the layer, or the expression (`concat`, `format`, `upcase`, `downcase`) that makes text of the value.
 * An object or an array that an expression gives becomes its JSON, as `valueToString` of MapLibre GL JS makes it, and the
 * value of a `{name}` token (`token`) becomes text by `String`, as MapLibre GL JS makes it (#4288).
 */
export function textOf(v: unknown, where: string, token?: boolean): string {
    if (typeof v === 'string') return v;
    try {
        if (COLORS.has(v as object) && !token) return rgbaText(v as RGBA);
        return !token && typeof v === 'object' && v !== null && !COLORS.has(v) ? JSON.stringify(v) : String(v ?? '');
    }
    catch {
        // E4272: A property of a GeoJSON feature is an object whose own "toString" and "valueOf" are not functions (for
        // example {"toString": 1, "valueOf": 1}), and "text-field" or "icon-image" reads it with a token, or "icon-image"
        // reads it with an expression. Such a value cannot become text. It gives no text, and the other features of the source
        // are drawn.
        warnOnce(`E4272 ${where}: a feature has a value that cannot become text, so it gives no text there. Give the property a string or a number.`);
        return '';
    }
}
/**
 * The argument of `upcase` or `downcase` as text. An object or an array is not a string, so the expression gives no text, as
 * the type check of MapLibre GL JS fails for it (#4295). Other values become text as `textOf` makes it.
 */
function stringOf(v: unknown, where: string): string {
    if (typeof v === 'object' && v !== null && !COLORS.has(v)) {
        // E4295: "upcase" or "downcase" gets an object or an array, for example from ["get", "o"] where the property "o" is an
        // object. Only a string has an upper or a lower case, and MapLibre GL JS also reports an error for it, so the
        // expression gives no text.
        warnOnce(`E4295 ${where}: the value is an object or an array, not a string, so it gives no text. Give it a string.`);
        return '';
    }
    return textOf(v, where, true);
}
/**
 * A name that every object has: a read of a property of this name takes `Object.hasOwn`. A read of any other name stays
 * one lookup, because it runs for each feature (`Object.hasOwn` in each read made the expressions 25 to 35 % slower).
 */
const inherited = (k: unknown) => typeof k !== 'string' || k in Object.prototype;
/** The read of the property `k` of the feature (see `inherited`). */
const prop = (k: string): Fn => inherited(k) ? c => own(c.f?.properties, k) : c => c.f?.properties[k];
// The set only removes repeated console messages and changes no result, so the maps of a thread share it. Its
// messages hold style text, so it keeps at most 100 of them and then stops warning (#588).
// A worker sends its warnings to the thread of the map instead (`relayWarnings`), so that the console has each one once
// and not once per thread (#1141).
const warned = new Set<string>();
let relay: ((msg: string) => void) | undefined;
export const relayWarnings = (to: (msg: string) => void) => { relay = to; };
export function warnOnce(msg: string) {
    if (warned.has(msg) || warned.size > 100) return;
    warned.add(msg);
    msg = warned.size > 100 ? 'The styles on this page caused 100 different warnings about expressions and filters. Later ones are not shown.' : msg;
    if (relay) relay(msg); else console.warn('[map-jr-gl] ' + msg);
}

function lerp(a: any, b: any, t: number): any {
    if (typeof a === 'number') return a + (b - a) * t;
    // Colors interpolate channel by channel without premultiplying alpha, matching the current style specification.
    // A color outside sRGB (from OKLab) interpolates with its channels before the clip, as in MapLibre GL JS.
    if (COLORS.has(a) && COLORS.has(b)) { const x = raw(a), y = raw(b); return clip(x.map((v, i) => v + (y[i] - v) * t)); }
    if (Array.isArray(a)) return a.map((v, i) => v + (b[i] - v) * t);
    return t < 1 ? a : b;
}

/** Interpolation outputs written as color strings are converted once, at compile time or first use. */
/**
 * The state of one map on this thread: an engine or a tile builder has one. Two maps on a page (or in one tile
 * worker) each have their own, so that they do not read the state of the other.
 */
export interface MapStates {
    /** The style's global state (`state` in the style, changed with `setGlobalStateProperty`), read by `global-state`. */
    g: Record<string, unknown>;
    /** Feature state by source, then by "sourceLayer|id" (`setFeatureState`). Tiles are rebuilt when it changes. */
    f: Record<string, Record<string, Record<string, unknown>>>;
}
/** Applies a change of the feature state of one source ("sourceLayer|id" -> state, `null` removes it); `replace` drops the other states. */
export function mergeFeatureState(f: MapStates['f'], source: string, states: Record<string, Record<string, unknown> | null>, replace?: boolean) {
    const own = replace || !f[source] ? (f[source] = {}) : f[source];
    for (const k in states) { const v = states[k]; if (v) own[k] = v; else delete own[k]; }
}
/** The states that expressions are compiled for. An expression keeps the object, and reads it when it is evaluated. */
let compiling: MapStates = {g: {}, f: Object.create(null)};
/** Sets the map that the expressions compiled from now on (in this turn of the thread) belong to. */
export function compileFor(states: MapStates) { compiling = states; }

/**
 * `within` and `distance` (#1707): their code is a part that loads on demand (src/style/within.ts). An expression that uses
 * one sets `geo.wanted`; the tile builder then loads the part and sets `geo.code`, and sets `geo.tile` to the tile that
 * it builds or queries. Without the code (the part failed to load), `within` gives false and `distance` NaN.
 */
export const geo: {wanted?: boolean; code?: typeof import('./within.ts'); tile?: [number, number, number]} = {};

/** An image inside label text (`format` with `image`) travels through the text as its name between these two characters. */
/** Rich text (`format` with options): the size, font and color of the text that follows, between these two characters. */
export const STYLE_OPEN = '\uE002', STYLE_CLOSE = '\uE003';
export const IMAGE_OPEN = '\uE000', IMAGE_CLOSE = '\uE001', IMAGE_IN_TEXT = /\uE000([^\uE001]*)\uE001/g;
/**
 * `coalesce` with `image`: an expression does not know which images the map has, so it gives the names of all its
 * images in their order with this character between them. `pickImage` takes one of them where the images are known.
 */
export const IMAGE_OR = '\uE004';
/** The first name of a value with IMAGE_OR that `has` accepts, or else the first name, as in MapLibre GL JS. */
export const pickImage = (name: string, has: (name: string) => unknown) => {
    if (!name.includes(IMAGE_OR)) return name;
    const names = name.split(IMAGE_OR);
    return names.find(has) ?? names[0];
};

/**
 * A heatmap's color for each density from 0 to 1, as 256 premultiplied RGBA pixels: the `heatmap-color` expression
 * evaluated once, so the GPU only has to look colors up. With `at`, the result has one pixel for each of these
 * inputs instead (the elevations of the stops of a `color-relief` layer).
 */
export function colorRamp(expression: unknown, at?: ArrayLike<number>): Uint8Array {
    const n = at ? at.length : 256, fn = compileExpr(expression as any, {dd: false, zoom: false}), out = new Uint8Array(n * 4), ctx: Ctx = {zoom: 0, f: null, density: 0};
    for (let i = 0; i < n; i++) {
        ctx.density = at ? at[i] : i / 255;
        const v = fn(ctx), c = Array.isArray(v) ? v : (typeof v === 'string' && parseColor(v)) || [0, 0, 0, 0];
        out.set([c[0] * c[3] * 255, c[1] * c[3] * 255, c[2] * c[3] * 255, c[3] * 255], i * 4);
    }
    return out;
}

/** The `colorSpace` of a legacy function. */
type Space = 'hcl' | 'lab' | 'oklab' | 'oklch';
const SPACES: Record<string, Space | undefined> = {hcl: 'hcl', lab: 'lab', oklab: 'oklab', oklch: 'oklch'};
const SURROGATE = /[\ud800-\udfff]/;

// Colors in the CIELAB space (and its polar form, HCL), with the constants that MapLibre uses.
const XN = 0.96422, ZN = 0.82521, T0 = 4 / 29, T1 = 6 / 29, T2 = 3 * T1 * T1, T3 = T1 * T1 * T1;
// (A color outside sRGB, from OKLab, has channels below 0 or above 1: the sign is kept.)
const toLinear = (v: number) => Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4;
const fromLinearRaw = (v: number) => Math.abs(v) > 0.0031308 ? Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055) : 12.92 * v;
const fromLinear = (v: number) => Math.min(1, Math.max(0, v <= 0.00304 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
const labF = (t: number) => t > T3 ? Math.cbrt(t) : t / T2 + T0, labInv = (t: number) => t > T1 ? t * t * t : T2 * (t - T0);
function toLab(c: RGBA): number[] {
    let [r, g, b, a] = raw(c);
    r = toLinear(r); g = toLinear(g); b = toLinear(b);
    const x = labF((0.4360747 * r + 0.3850649 * g + 0.1430804 * b) / XN), y = labF(0.2225045 * r + 0.7168786 * g + 0.0606169 * b), z = labF((0.0139322 * r + 0.0971045 * g + 0.7141733 * b) / ZN);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z), a];
}
function fromLab([l, a, b, alpha]: number[]): RGBA {
    let y = (l + 16) / 116, x = y + a / 500, z = y - b / 200;
    x = XN * labInv(x); y = labInv(y); z = ZN * labInv(z);
    return color([fromLinear(3.1338561 * x - 1.6168667 * y - 0.4906146 * z), fromLinear(-0.9787684 * x + 1.9161415 * y + 0.0334540 * z), fromLinear(0.0719453 * x - 0.2289914 * y + 1.4052427 * z), alpha]);
}

// Colors in the OKLab space (#2759), with the matrices of maplibre-style-spec: linear sRGB to LMS, LMS to OKLab, and back.
const OK_NUMBER = '([+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:e[+-]?\\d+)?(?:%|deg|grad|rad|turn)?|none)';
const P3_NUMBER = '([+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:e[+-]?\\d+)?%?|none)';
const OK_COLOR = RegExp(`^ok(?:lab|(lch))\\(\\s*${OK_NUMBER}\\s+${OK_NUMBER}\\s+${OK_NUMBER}\\s*(?:\\/\\s*${OK_NUMBER}\\s*)?\\)$`);
// color(display-p3 r g b / a) (#2767): linear Display P3 to linear sRGB (the two matrices of maplibre-style-spec multiplied).
const P3_COLOR = RegExp(`^color\\(\\s*display-p3\\s+${P3_NUMBER}\\s+${P3_NUMBER}\\s+${P3_NUMBER}\\s*(?:\\/\\s*${P3_NUMBER}\\s*)?\\)$`);
const P3 = [1.2249402, -0.22494018, 0, -0.042056955, 1.042057, 0, -0.019637555, -0.078636046, 1.0982736];
const ANGLE = {deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360};
const OK = [
    0.41222147, 0.53633254, 0.051445993, 0.2119035, 0.68069955, 0.10739695, 0.088302459, 0.28171884, 0.6299787,
    0.21045427, 0.79361777, -0.004072043, 1.9779985, -2.4285922, 0.45059371, 0.025904042, 0.78277171, -0.80867575,
    1, 0.39633778, 0.21580376, 1, -0.10556135, -0.063854173, 1, -0.089484178, -1.2914855,
    4.0767416, -3.3077115, 0.2309699, -1.268438, 2.6097573, -0.34131938, -0.0041960761, -0.70341862, 1.7076147];
const okMatrix = (o: number, v: number[], f: (v: number) => number) => [0, 3, 6].map(i => f(OK[o + i] * v[0] + OK[o + i + 1] * v[1] + OK[o + i + 2] * v[2]));
/** The channels of a color before they were clipped to sRGB, as MapLibre GL JS interpolates them. */
const UNCLIPPED = new WeakMap<object, RGBA>();
const raw = (c: RGBA) => UNCLIPPED.get(c) ?? c;
function toOklab(c: RGBA): number[] {
    return [...okMatrix(9, okMatrix(0, raw(c).map(toLinear), Math.cbrt), v => v), c[3]];
}
function fromOklab([l, a, b, alpha]: number[]): RGBA {
    // (A chroma above 1e6 is taken as 1e6, as in MapLibre GL JS: a larger one gives no number.)
    const k = Math.min(1, 1e6 / Math.hypot(a, b));
    const rgb = okMatrix(27, okMatrix(18, [l, a * k, b * k], v => v * v * v), v => Math.abs(v) > 0.0031308 ? Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055) : 12.92 * v);
    return clip([...rgb, alpha]);
}
/** A color with its channels clipped to sRGB, which keeps the channels before the clip for a later interpolation. */
function clip(rgba: number[]): RGBA {
    const c = color(rgba.map(v => Math.min(1, Math.max(0, v))) as RGBA);
    if (rgba.some(v => v < 0 || v > 1)) UNCLIPPED.set(c, rgba as RGBA);
    return c;
}
/** OKLCH: the lightness, the chroma and the hue in degrees from 0 to 360 (NaN for a gray), and alpha. */
function toOklch(c: RGBA): number[] {
    const [l, a, b, alpha] = toOklab(c), ch = Math.hypot(a, b);
    return ch <= 4e-6 ? [l, 0, NaN, alpha] : [l, ch, (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, alpha];
}

/**
 * Interpolates two colors in Lab, in HCL where the hue takes the short way round, or in OKLab or OKLCH. OKLab and
 * OKLCH interpolate with premultiplied alpha, as MapLibre GL JS does.
 */
function lerpInSpace(from: RGBA, to: RGBA, t: number, space: Space): RGBA {
    if (space[0] === 'o') {
        const lch = space === 'oklch', a = lch ? toOklch(from) : toOklab(from), b = lch ? toOklch(to) : toOklab(to);
        const alpha = a[3] + (b[3] - a[3]) * t, pre = (i: number) => (a[i] * a[3] + (b[i] * b[3] - a[i] * a[3]) * t) / (alpha || 1);
        if (!lch) return fromOklab([pre(0), pre(1), pre(2), alpha]);
        let h0 = a[2] !== a[2] ? b[2] : a[2], h1 = b[2] !== b[2] ? h0 : b[2];
        if (h1 - h0 > 180) h0 += 360; else if (h1 - h0 < -180) h1 += 360;
        const h = ((h0 + (h1 - h0) * t) || 0) * Math.PI / 180, ch = pre(1);
        return fromOklab([pre(0), ch * Math.cos(h), ch * Math.sin(h), alpha]);
    }
    const a = toLab(from), b = toLab(to), mix = (i: number) => a[i] + (b[i] - a[i]) * t;
    if (space === 'lab') return fromLab([mix(0), mix(1), mix(2), mix(3)]);
    const c0 = Math.hypot(a[1], a[2]), c1 = Math.hypot(b[1], b[2]);
    let h0 = Math.atan2(a[2], a[1]), h1 = Math.atan2(b[2], b[1]);
    // A gray has no hue of its own: it takes the hue of the other color.
    if (c0 < 1e-4) h0 = h1; else if (c1 < 1e-4) h1 = h0;
    let dh = h1 - h0;
    if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI;
    const h = h0 + dh * t, ch = c0 + (c1 - c0) * t;
    return fromLab([mix(0), Math.cos(h) * ch, Math.sin(h) * ch, mix(3)]);
}

function colorize(v: any): any {
    return typeof v === 'string' ? (parseColor(v) ?? v) : v;
}

function interpolator(base: number, stops: number[], outs: Fn[], input: Fn, step: boolean, ease?: (t: number) => number, space?: Space, proj?: boolean): Fn {
    const n = stops.length;
    return c => {
        const x = input(c);
        // An input that is not a number (a string, null, a boolean, an array, or 0 / 0) is an error in MapLibre GL JS, so the property takes its default.
        if (typeof x !== 'number' || x !== x) return null;
        if (x <= stops[0]) return colorize(outs[0](c));
        if (x >= stops[n - 1]) return colorize(outs[n - 1](c));
        let i = 1;
        while (stops[i] <= x) i++;
        while (i > 1 && stops[i - 1] === x && stops[i - 2] === x) i--; // of stops with the same input, the first one applies
        if (step) return colorize(outs[i - 1](c));
        const x0 = stops[i - 1], x1 = stops[i];
        if (x1 === x0) return colorize(outs[i - 1](c));
        const t = ease ? ease((x - x0) / (x1 - x0)) : base === 1 ? (x - x0) / (x1 - x0) : (base ** (x - x0) - 1) / (base ** (x1 - x0) - 1);
        const from = colorize(outs[i - 1](c)), to = colorize(outs[i](c));
        // A stop that has no value (a `to-color` that converts nothing) is an error in MapLibre GL JS, so the property takes its default.
        if (from == null || to == null) return null;
        // Two projections (the only strings that an `interpolate` expression has) give the transition, as `ProjectionDefinition.interpolate` of MapLibre GL JS does.
        if (proj && typeof from === 'string' && typeof to === 'string') return {from, to, transition: t};
        return mixValues(from, to, t, space);
    };
}
/** Interpolates numbers, colors (in the color space, if one is given) and arrays of these. */
function mixValues(from: any, to: any, t: number, space?: Space): any {
    if (Array.isArray(from) && Array.isArray(to) && !COLORS.has(from) && typeof from[0] !== 'number') return from.map((v, i) => mixValues(colorize(v), colorize(to[i]), t, space));
    return space && COLORS.has(from) && COLORS.has(to) ? lerpInSpace(from as RGBA, to as RGBA, t, space) : lerp(from, to, t);
}

// (These two are read by the name of an operator, which a style gives: they have no prototype, so that a name such
// as "constructor" is no operator.)
const cmp: Record<string, (a: any, b: any) => boolean> = Object.assign(Object.create(null), {
    '==': (a: any, b: any) => a === b, '!=': (a: any, b: any) => a !== b, '<': (a: any, b: any) => a < b, '<=': (a: any, b: any) => a <= b, '>': (a: any, b: any) => a > b, '>=': (a: any, b: any) => a >= b,
});
const math1: Record<string, (a: number) => number> = Object.assign(Object.create(null), {
    abs: Math.abs, ceil: Math.ceil, floor: Math.floor, sqrt: Math.sqrt, ln: Math.log, log10: Math.log10, log2: Math.log2,
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    round: (v: number) => v < 0 ? -Math.round(-v) : Math.round(v), // halves round away from zero
});

/** The depth of nesting that an expression may have; a deeper one is an error of its layer, not a stack overflow (#4070). */
const MAX_DEPTH = 1000;
let depth = 0;
export function compileExpr(e: any, flags: Flags): Fn {
    if (!Array.isArray(e)) return () => e;
    if (depth >= MAX_DEPTH) throw new Error(`an expression is nested more than ${MAX_DEPTH} levels deep`);
    depth++;
    try { return compileArray(e, flags); } finally { depth--; }
}

function compileArray(e: any[], flags: Flags): Fn {
    if (!Array.isArray(e)) {
        return () => e;
    }
    if (typeof e[0] !== 'string') {
        // A plain array whose items may themselves be expressions, e.g. a text-offset of [0, ["get", "dy"]].
        const items = e.map(x => compileExpr(x, flags));
        return c => items.map(f => f(c));
    }
    const op = e[0];
    const arg = (i: number) => compileExpr(e[i], flags);
    const args = (from = 1) => e.slice(from).map((x: any) => compileExpr(x, flags)) as Fn[];
    // An operator with no case, and a `var` that no `let` binds, are both mistakes with the same message.
    const unsupported = (): Fn => { warnOnce(`E2148 Unsupported expression "${op}"`); return () => null; };
    switch (op) {
        case 'literal': { const v = e[1]; return () => v; }
        case 'collator': {
            const o = e[1] ?? {}, caseFn = compileExpr(o['case-sensitive'] ?? false, flags), marks = compileExpr(o['diacritic-sensitive'] ?? false, flags), locale = compileExpr(o.locale ?? null, flags);
            const made = new Map<string, Intl.Collator>();
            return c => {
                const cs = !!caseFn(c), ds = !!marks(c), lang = locale(c), key = `${cs}|${ds}|${lang}`;
                let k = made.get(key);
                if (!k) {
                    const options: Intl.CollatorOptions = {sensitivity: cs ? (ds ? 'variant' : 'case') : ds ? 'accent' : 'base', usage: 'search'};
                    try { k = new Intl.Collator(lang ?? undefined, options); } catch { k = new Intl.Collator(undefined, options); } // a language tag that the browser does not know
                    if (made.size >= 64) made.clear(); // (a locale from the data cannot grow it without limit)
                    made.set(key, k);
                }
                return k;
            };
        }
        case 'resolved-locale': { const k = arg(1); return c => { const v = k(c); return v instanceof Intl.Collator ? v.resolvedOptions().locale : null; }; }
        case 'semiliteral': {
            // An array whose items can be expressions; other values are literals.
            const v = e[1];
            if (!Array.isArray(v)) return () => v;
            const items = v.map(x => Array.isArray(x) ? compileExpr(x, flags) : () => x);
            return c => items.map(f => f(c));
        }
        case 'get': {
            flags.dd = true;
            if (typeof e[1] === 'string' && e.length === 2) { const k = prop(e[1]); return c => k(c) ?? null; }
            const k = arg(1);
            if (e.length === 2) return c => own(c.f?.properties, k(c)) ?? null;
            const o = arg(2);
            return c => own(o(c), k(c)) ?? null;
        }
        case 'has': {
            const k = arg(1);
            if (e.length > 2) { const o = arg(2); return c => { const obj = o(c); return typeof obj === 'object' && !!obj && Object.hasOwn(obj, k(c)); }; }
            flags.dd = true;
            const key = e[1];
            if (!inherited(key)) return c => !!c.f && key in c.f.properties;
            return c => !!c.f && Object.hasOwn(c.f.properties, k(c));
        }
        case 'accumulated': flags.dd = true; return c => c.accumulated ?? null;
        case 'id': flags.dd = true; return c => c.f?.id ?? null;
        case 'properties': flags.dd = true; return c => c.f?.properties ?? {};
        case 'geometry-type': flags.dd = true; return c => GEOM[c.f?.type ?? 0];
        case 'zoom': flags.zoom = true; return c => c.zoom;
        case 'pitch': flags.camera = true; return c => c.pitch ?? 0;
        case 'bearing': flags.camera = true; return c => c.bearing ?? 0;
        case 'distance-from-camera': flags.camera = true; return c => c.distance ?? 1;
        case 'heatmap-density': case 'line-progress': case 'elevation': return c => c.density ?? 0;
        case 'feature-state': { const key = arg(1), k = e[1]; flags.dd = true; return inherited(k) ? c => own(c.f?.state, key(c)) ?? null : c => c.f?.state?.[k] ?? null; }
        case 'global-state': {
            // Read when evaluated, so one compiled style follows later changes. Marked like a zoom dependency so the
            // value is never folded into a constant.
            const key = e[1];
            flags.zoom = true;
            const states = compiling;
            return inherited(key) ? () => own(states.g, key) ?? null : () => states.g[key] ?? null;
        }
        case '==': case '!=': case '<': case '<=': case '>': case '>=': {
            const a = arg(1), b = arg(2), f = cmp[op];
            // `<`, `<=`, `>` and `>=` compare two numbers or two strings. Other values (a missing property, a number
            // and a string) are an error in MapLibre GL JS, which gives null here: a filter does not match, and a
            // property takes its default (#3001).
            const order = op !== '==' && op !== '!=';
            if (e.length > 3) {
                // With a collator, texts are compared by the rules of a language (for example, without case).
                const collator = arg(3);
                return c => {
                    const x = a(c), y = b(c), k = collator(c), t = typeof x;
                    if (order && (t !== typeof y || t !== 'number' && t !== 'string')) return null;
                    return k instanceof Intl.Collator && t === 'string' && typeof y === 'string' ? f(k.compare(x, y), 0) : f(x, y);
                };
            }
            if (!order) return c => f(a(c), b(c));
            // A literal on one side fixes the type that the other side must have.
            const lit = !Array.isArray(e[2]) ? 2 : !Array.isArray(e[1]) ? 1 : 0, v = e[lit], t = typeof v;
            if (lit && t !== 'number' && t !== 'string') return () => null;
            if (lit === 2) return c => { const x = a(c); return typeof x === t ? f(x, v) : null; };
            if (lit === 1) return c => { const y = b(c); return typeof y === t ? f(v, y) : null; };
            return c => { const x = a(c), y = b(c), t = typeof x; return t === typeof y && (t === 'number' || t === 'string') ? f(x, y) : null; };
        }
        // A value that is not a boolean (null, the error of a comparison) is an error where a boolean is expected in
        // MapLibre GL JS: these give null for it, so that the error reaches the filter or the property.
        case 'all': {
            const a = args();
            return c => { for (const f of a) { const v = f(c); if (!v) return v === null ? null : false; } return true; };
        }
        case 'any': {
            const a = args();
            return c => { for (const f of a) { const v = f(c); if (v === null) return null; if (v) return true; } return false; };
        }
        case '!': { const a = arg(1); return c => { const v = a(c); return v === null ? null : !v; }; }
        case 'case': {
            const a = args();
            return c => {
                for (let i = 0; i + 1 < a.length; i += 2) { const v = a[i](c); if (v === null) return null; if (v) return a[i + 1](c); }
                return a[a.length - 1](c);
            };
        }
        case 'match': {
            const input = arg(1), table = new Map<any, Fn>();
            for (let i = 2; i + 1 < e.length; i += 2) {
                const out = arg(i + 1);
                for (const label of Array.isArray(e[i]) ? e[i] : [e[i]]) table.set(label, out);
            }
            const fallback = arg(e.length - 1);
            return c => (table.get(input(c)) ?? fallback)(c);
        }
        case 'coalesce': {
            const a = args(), image = e.slice(1).map((x: unknown) => Array.isArray(x) && x[0] === 'image');
            // With an `image` among the values, the result has the name of that image and of each value after it
            // (see IMAGE_OR): the first image that the map has is drawn, so an icon can have a fallback.
            return c => {
                let names: string | undefined;
                for (let i = 0; i < a.length; i++) {
                    const v = a[i](c);
                    if (v === null || v === undefined) continue;
                    if (names === undefined && !image[i]) return v;
                    names = names === undefined ? v : names + IMAGE_OR + v;
                }
                return names ?? null;
            };
        }
        case 'step': {
            const input = arg(1), stops = [-Infinity], outs = [arg(2)];
            for (let i = 3; i + 1 < e.length; i += 2) { stops.push(e[i]); outs.push(arg(i + 1)); }
            return interpolator(1, stops, outs, input, true);
        }
        case 'interpolate': case 'interpolate-hcl': case 'interpolate-lab': case 'interpolate-oklab': case 'interpolate-oklch': {
            const kind = e[1], input = arg(2), stops: number[] = [], outs: Fn[] = [];
            for (let i = 3; i + 1 < e.length; i += 2) { stops.push(e[i]); outs.push(arg(i + 1)); }
            return interpolator(kind[0] === 'exponential' ? kind[1] : 1, stops, outs, input, false,
                kind[0] === 'cubic-bezier' ? bezier(kind[1], kind[2], kind[3], kind[4]) : undefined, SPACES[op.slice(12)], true);
        }
        case 'to-string': {
            const a = arg(1);
            return c => {
                const v = a(c);
                if (v === null || v === undefined) return '';
                // The text of a `format` expression is its sections without their styles and images.
                if (typeof v === 'string') return v.includes(STYLE_OPEN) || v.includes(IMAGE_OPEN) ? v.replace(/[^]*|[^]*/g, '') : v;
                if (COLORS.has(v)) return rgbaText(v);
                return typeof v === 'object' ? JSON.stringify(v) : String(v);
            };
        }
        case 'to-rgba': {
            // An array that is not a color is a color written as [r, g, b] or [r, g, b, a], with r, g and b from 0 to 255.
            const a = arg(1);
            return c => { const v = colorize(a(c)); return !Array.isArray(v) ? null : COLORS.has(v) ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3]] : [v[0], v[1], v[2], v[3] ?? 1]; };
        }
        case 'join': { const a = arg(1), b = arg(2); return c => { const v = a(c); return Array.isArray(v) ? v.join(b(c) ?? '') : null; }; }
        case 'split': { const a = arg(1), b = arg(2); return c => String(a(c) ?? '').split(b(c) ?? ''); }
        case 'ln2': return () => Math.LN2;
        case 'to-number': case 'number': {
            const a = args();
            return c => {
                for (const f of a) {
                    const v = f(c);
                    if (v === null && op === 'to-number') return 0; // as in MapLibre: no value converts to zero
                    const n = op === 'number' ? v : Number(v);
                    if (typeof n === 'number' && !isNaN(n) && v !== null && !Array.isArray(v)) return n;
                }
                return 0;
            };
        }
        case 'to-boolean': { const a = arg(1); return c => !!a(c); }
        case 'to-color': {
            const a = args();
            return c => {
                for (const f of a) {
                    const v = f(c);
                    if (typeof v === 'string') { const p = parseColor(v); if (p) return p; } else if (COLORS.has(v)) return v;
                    else if (Array.isArray(v) && v.length >= 3) return color([v[0] / 255, v[1] / 255, v[2] / 255, v[3] ?? 1]);
                }
                return null;
            };
        }
        case 'string': case 'boolean': case 'object': {
            const a = args();
            return c => {
                for (const f of a) { const v = f(c); if (typeof v === op && v !== null) return v; }
                return null;
            };
        }
        case 'array': {
            // ["array", value, ...], ["array", type, value, ...] or ["array", type, length, value, ...]: the first value
            // that is an array of that type of item and of that length. A length of null permits every length.
            const typed = e.length > 2, sized = e.length > 3, a = args(1 + +typed + +sized), t = typed ? e[1] : 'value', n = sized ? e[2] : null;
            return c => {
                for (const f of a) { const v = f(c); if (Array.isArray(v) && (n === null || v.length === n) && (t === 'value' || v.every(x => typeof x === t))) return v; }
                return null;
            };
        }
        case 'typeof': {
            const a = arg(1);
            return c => {
                const v = a(c);
                if (v === null || v === undefined) return 'null';
                if (COLORS.has(v)) return 'color';
                if (!Array.isArray(v)) return typeof v;
                const t = typeof v[0];
                return `array<${v.length && t !== 'object' && v.every(x => typeof x === t) ? t : 'value'}, ${v.length}>`;
            };
        }
        // The browser draws every script without a plugin, so every text is supported.
        case 'is-supported-script': return () => true;
        case 'concat': { const a = args(); return c => a.map(f => textOf(f(c), '"concat"')).join(''); }
        case 'upcase': { const a = arg(1); return c => stringOf(a(c), '"upcase"').toUpperCase(); }
        case 'downcase': { const a = arg(1); return c => stringOf(a(c), '"downcase"').toLowerCase(); }
        case 'length': { const a = arg(1); return c => { const v = a(c); return typeof v === 'string' ? [...v].length : v?.length ?? 0; }; }
        case 'in': {
            // MapLibre GL JS raises an evaluation error for a needle that is not a primitive or a haystack that is not text or an array: the result is false here.
            const a = arg(1), b = arg(2);
            return c => {
                const h = b(c), n = a(c);
                if ((typeof h !== 'string' && !Array.isArray(h)) || (n !== null && typeof n === 'object')) return false;
                return h.length > 0 && h.indexOf(n) >= 0; // an empty text has nothing in it, also for an empty needle (the fixture in/empty-string)
            };
        }
        case 'index-of': {
            const a = arg(1), b = arg(2), from = e.length > 3 ? arg(3) : null;
            return c => {
                const hay = b(c), needle = a(c), start = from ? from(c) : undefined;
                if (!Array.isArray(hay) && typeof hay !== 'string') return -1;
                if (typeof hay !== 'string' || !SURROGATE.test(hay)) return hay.indexOf(needle, start);
                // Positions count whole characters, also for characters that take two code units.
                const chars = [...hay], offset = chars.slice(0, start ?? 0).join('').length, at = hay.indexOf(needle, offset);
                return at < 0 ? -1 : [...hay.slice(0, at)].length;
            };
        }
        case 'at': { const a = arg(1), b = arg(2); return c => b(c)?.[a(c)] ?? null; }
        case 'slice': {
            const a = args();
            return c => {
                const v = a[0](c), from = a[1](c), to = a[2] ? a[2](c) : undefined;
                if (typeof v === 'string' && SURROGATE.test(v)) return [...v].slice(from, to).join('');
                return typeof v === 'string' || Array.isArray(v) ? v.slice(from, to) : null;
            };
        }
        case '+': { const a = args(); return c => a.reduce((s, f) => s + f(c), 0); }
        case '*': { const a = args(); return c => a.reduce((s, f) => s * f(c), 1); }
        case '-': { const a = args(); return a.length === 1 ? c => -a[0](c) : c => a[0](c) - a[1](c); }
        case '/': { const a = arg(1), b = arg(2); return c => a(c) / b(c); }
        case '%': { const a = arg(1), b = arg(2); return c => a(c) % b(c); }
        case '^': { const a = arg(1), b = arg(2); return c => a(c) ** b(c); }
        case 'min': { const a = args(); return c => Math.min(...a.map(f => f(c))); }
        case 'max': { const a = args(); return c => Math.max(...a.map(f => f(c))); }
        case 'pi': return () => Math.PI;
        case 'e': return () => Math.E;
        case 'rgb': case 'rgba': {
            const a = args();
            return c => color([a[0](c) / 255, a[1](c) / 255, a[2](c) / 255, a[3] ? a[3](c) : 1]);
        }
        case 'format': {
            // Rich text is flattened to plain text, except for images, which stay in the string as markers (see
            // IMAGE_OPEN) and are drawn in line with the text. A `coalesce` with an `image` is an image too: its names
            // (see IMAGE_OR) go into the marker, and the shaper draws the first one that the map has.
            const parts: Fn[] = [];
            for (let i = 1; i < e.length; i++) {
                const part = e[i];
                if (Array.isArray(part) && (part[0] === 'image' || part[0] === 'coalesce' && part.some((x: unknown) => Array.isArray(x) && x[0] === 'image'))) {
                    // An image with "vertical-align" gets a style marker that has only the alignment.
                    const name = compileExpr(part, flags), o = e[i + 1], align = compileExpr(o && typeof o === 'object' && !Array.isArray(o) ? o['vertical-align'] ?? null : null, flags);
                    parts.push(c => { const n = name(c), a = align(c); return n ? (a ? `${STYLE_OPEN}|||${a}${STYLE_CLOSE}` : '') + IMAGE_OPEN + n + IMAGE_CLOSE + (a ? STYLE_OPEN + STYLE_CLOSE : '') : ''; });
                }
                else if (typeof part !== 'object' || Array.isArray(part)) {
                    // The options after a section change its size, font, color or vertical alignment. They go in the string as a marker
                    // before the section (see STYLE_OPEN); an empty marker after the section ends them.
                    const text = arg(i), o = e[i + 1], styled = o && typeof o === 'object' && !Array.isArray(o) && (o['font-scale'] != null || o['text-font'] != null || o['text-color'] != null || o['vertical-align'] != null);
                    if (!styled) { parts.push(text); continue; }
                    const scale = compileExpr(o['font-scale'] ?? null, flags), font = compileExpr(o['text-font'] ?? null, flags), tint = compileExpr(o['text-color'] ?? null, flags), align = compileExpr(o['vertical-align'] ?? null, flags);
                    parts.push(c => {
                        const t = textOf(text(c), '"format"');
                        if (t === '') return '';
                        const f = font(c), col = colorize(tint(c)), a = align(c);
                        return `${STYLE_OPEN}${scale(c) ?? ''}|${f == null ? '' : String(f).replace(/\|/g, '')}|${Array.isArray(col) ? col.join(',') : ''}${a ? '|' + a : ''}${STYLE_CLOSE}${t}${STYLE_OPEN}${STYLE_CLOSE}`;
                    });
                }
            }
            return c => parts.map(f => textOf(f(c), '"format"')).join('');
        }
        case 'image': {
            // `params`: values for the slots of an SVG template, each one an expression. They go into the name, and
            // the tile builder makes the name of the variant from them (see `buildTile`).
            const name = arg(1), params = Object.entries(e[2]?.params ?? {}).map(([k, v]) => [k, compileExpr(['to-string', v], flags)] as const);
            return params.length ? c => name(c) + params.map(([k, f]) => VARIANT + k + '=' + String(f(c)).replaceAll(VARIANT, '')).join('') : name;
        }
        case 'number-format': {
            // The options come from the style, and they can come from a property of a feature. Intl.NumberFormat
            // throws for a locale, a currency, a unit or a number of digits that it does not accept: the expression
            // then gives the number as plain text (null in the cache) and warns once, so that the tile is still
            // built. The cache is emptied when it is full, so that options from the data cannot grow it without limit.
            const a = arg(1), o = e[2] ?? {}, cache = new Map<string, Intl.NumberFormat | null>();
            const opt = (k: string) => o[k] === undefined ? null : compileExpr(o[k], flags);
            const locale = opt('locale'), min = opt('min-fraction-digits'), max = opt('max-fraction-digits'), currency = opt('currency'), unit = opt('unit');
            let warned = false;
            return c => {
                const l = locale?.(c), mn = min?.(c), mx = max?.(c), cur = currency?.(c), u = unit?.(c), key = `${l}|${mn}|${mx}|${cur}|${u}`;
                let f = cache.get(key);
                if (f === undefined) {
                    try {
                        // Intl.NumberFormat turns a locale that is not text (7, true) into a default without an error.
                        if (l != null && typeof l !== 'string') throw new TypeError('the locale is not text');
                        f = new Intl.NumberFormat(l ?? undefined, {minimumFractionDigits: mn ?? undefined, maximumFractionDigits: mx ?? undefined, ...(cur ? {style: 'currency', currency: cur} : u ? {style: 'unit', unit: u} : {})});
                    } catch (err) {
                        f = null;
                        if (!warned) {
                            warned = true;
                            // (Cut short: a locale from the data can be long.)
                            const options = JSON.stringify({locale: l, 'min-fraction-digits': mn, 'max-fraction-digits': mx, currency: cur, unit: u}).slice(0, 200);
                            warnOnce(`E583 number-format: Intl.NumberFormat does not accept the options ${options} (${(err as Error).message}). The expression gives the number as plain text. Pass a BCP 47 locale, an ISO 4217 currency and a unit that Intl.NumberFormat supports.`);
                        }
                    }
                    if (cache.size >= 64) cache.clear();
                    cache.set(key, f);
                }
                return f ? f.format(a(c)) : String(a(c));
            };
        }
        case 'let': {
            // Each binding is compiled once, and its value is put into `scope` at evaluation, where `var` reads it.
            // Substituting the value into each `var` of the body at compile time is exponential for a chain where each
            // binding uses the one before it twice, which a style of about 1 KB can make (security audit 2026-12-10).
            const names: string[] = [], values: Fn[] = [];
            // A binding is in scope for the bindings after it and for the body, so its name is counted once its value
            // has compiled and uncounted once the body has.
            for (let i = 1; i + 1 < e.length; i += 2) { const name = e[i]; values.push(compileExpr(e[i + 1], flags)); names.push(name); declared.set(name, (declared.get(name) ?? 0) + 1); }
            const body = compileExpr(e[e.length - 1], flags);
            for (const name of names) { const n = declared.get(name)! - 1; if (n) declared.set(name, n); else declared.delete(name); }
            return c => {
                const saved = names.map(n => scope[n]);
                // In order, so that a binding can read an earlier one of the same `let`.
                for (let i = 0; i < names.length; i++) scope[names[i]] = values[i](c);
                try { return body(c); } finally { for (let i = 0; i < names.length; i++) scope[names[i]] = saved[i]; }
            };
        }
        case 'var': {
            const name = e[1];
            // A `var` outside any `let` that binds its name is a mistake, as in MapLibre; warn (as for any unsupported
            // expression) and give null, instead of a silent null.
            if (!declared.has(name)) return unsupported();
            return c => scope[name] ?? null;
        }
        case 'within': case 'distance': {
            geo.wanted = flags.dd = true;
            const g = e[1], w = op === 'within';
            return c => geo.code ? geo.code[op as 'within'](g, c.f, geo.tile) : w ? false : NaN;
        }
        default:
            if (math1[op]) { const a = arg(1), f = math1[op]; return c => f(a(c)); }
            if (e === flags.list) return () => e;
            return unsupported();
    }
}


export function isExpressionFilter(f: any): boolean {
    if (f === true || f === false) return true;
    if (!Array.isArray(f) || f.length === 0) return false;
    switch (f[0]) {
        case 'has': return f.length >= 2 && f[1] !== '$id' && f[1] !== '$type';
        case 'in': return f.length >= 3 && (typeof f[1] !== 'string' || Array.isArray(f[2]));
        case '!in': case '!has': case 'none': return false;
        case '==': case '!=': case '>': case '>=': case '<': case '<=':
            return f.length !== 3 || Array.isArray(f[1]) || Array.isArray(f[2]);
        case 'any': case 'all':
            return f.slice(1).every((x: any) => isExpressionFilter(x) || typeof x === 'boolean');
        default: return true;
    }
}

function legacyFilter(f: any): Fn {
    if (!Array.isArray(f) || !f.length) return () => true;
    const op = f[0];
    if (op === 'all' || op === 'any' || op === 'none') {
        const subs: Fn[] = f.slice(1).map(legacyFilter);
        // Plain loops: `every` and `some` with an arrow function allocate a closure for each feature (#3410).
        const n = subs.length;
        if (op === 'all') return c => { for (let i = 0; i < n; i++) if (!subs[i](c)) return false; return true; };
        const hit = op === 'any';
        return c => { for (let i = 0; i < n; i++) if (subs[i](c)) return hit; return !hit; };
    }
    const key = f[1];
    const get: Fn = key === '$type' ? c => GEOM[c.f!.type] : key === '$id' ? c => c.f!.id : prop(key);
    // As in MapLibre, `$type` always exists and `$id` exists when the feature has an id (#1812).
    if (op === 'has' || op === '!has') {
        const want = op === 'has';
        return key === '$type' ? () => want : key === '$id' ? c => (c.f!.id != null) === want : inherited(key) ? c => Object.hasOwn(c.f!.properties, key) === want : c => (key in c.f!.properties) === want;
    }
    if (op === 'in' || op === '!in') {
        const set = new Set(f.slice(2)), want = op === 'in';
        return c => set.has(get(c)) === want;
    }
    const test = cmp[op], v = f[2];
    if (!test) { warnOnce(`E12148 Unsupported filter "${op}"`); return () => true; }
    // A feature without an id has the id null, so `["==", "$id", null]` holds for it (MapLibre compares `["id"]`).
    if (key === '$id' && v === null && (op === '==' || op === '!=')) return c => (get(c) == null) === (op === '==');
    // As MapLibre's `filter-==`: a property that is null equals null, and a missing one equals nothing. The order
    // operators compare only values of the same type (#1914).
    const eq = op === '==' || op === '!=';
    return c => { const x = get(c); return (eq || typeof x === typeof v) && test(x, v); };
}

/** A compiled filter. `camera`: it reads `["pitch"]`, `["bearing"]` or `["distance-from-camera"]`, so that it is evaluated when the labels are placed (see `CompiledLayer.camera`). */
export type FilterFn = Fn & {camera?: true; /** It reads `within` or `distance` too, so that a feature needs its geometry when it is evaluated. */ geometry?: true};

export function compileFilter(f: any): FilterFn | null {
    if (f === undefined || f === null) return null;
    if (!isExpressionFilter(f)) return legacyFilter(f);
    const flags: Flags = {dd: true, zoom: false}, fn: FilterFn = compileExpr(f, flags);
    if (flags.camera) { fn.camera = true; if (/"(within|distance)"/.test(JSON.stringify(f))) fn.geometry = true; }
    return fn;
}

export interface Prop {
    dd: boolean; zoom: boolean;
    /**
     * The value is a constant or a zoom function (a function with no `property`), and not an expression. Only in such
     * a value of `text-field` or `icon-image` does a `{name}` token stand for a property of the feature.
     */
    tokens?: boolean;
    /**
     * For a number that reads the zoom and the feature from an expression: the position of a zoom along the top-level
     * zoom curve, so that the value of each feature changes linearly with it within one pair of stops (see `sizeT`).
     */
    ease?: (zoom: number) => number;
    /**
     * For a value that reads the zoom and the feature from an expression: the factor of its top-level zoom curve from
     * the zoom of a tile (0) to the next zoom (1), for a part of a zoom between them (see `paintT`).
     */
    curve?: (t: number) => number;
    eval(zoom: number, f?: Feature | null): any;
}

/** The top-level zoom curve of `e` (a `step` or an `interpolate` of the zoom), found as MapLibre's `findZoomCurve` finds it. */
function zoomCurve(e: any): any[] | undefined {
    if (!Array.isArray(e)) return;
    if (e[0] === 'let') return zoomCurve(e[e.length - 1]);
    if (e[0] === 'coalesce') { for (const x of e.slice(1)) { const r = zoomCurve(x); if (r) return r; } return; }
    const input = e[0] === 'step' ? e[1] : /^interpolate/.test(e[0]) ? e[2] : null;
    return Array.isArray(input) && input[0] === 'zoom' ? e : undefined;
}

/** The `curve` of `e`: as `Interpolate.interpolationFactor` of MapLibre GL JS, 0 for a `step`, and linear when it is undefined. */
function zoomFactor(e: any): ((t: number) => number) | undefined {
    const c = zoomCurve(e), k = c?.[1];
    return !c ? undefined : c[0] === 'step' ? () => 0 : k[0] === 'cubic-bezier' ? bezier(k[1], k[2], k[3], k[4]) : k[0] === 'exponential' && k[1] !== 1 ? t => (k[1] ** t - 1) / (k[1] - 1) : undefined;
}

/** The `ease` of the top-level zoom curve of `e` (a `step` stays constant). */
function zoomEase(e: any): ((zoom: number) => number) | undefined {
    e = zoomCurve(e);
    if (!e || e[0] !== 'step' && e[0] !== 'interpolate') return;
    if (e[0] === 'step') return () => 0;
    const kind = e[1], stops: number[] = [];
    for (let i = 3; i + 1 < e.length; i += 2) stops.push(e[i]);
    const curve = kind[0] === 'cubic-bezier' ? bezier(kind[1], kind[2], kind[3], kind[4]) : undefined, base = kind[0] === 'exponential' ? kind[1] : 1;
    return z => {
        let i = 0;
        while (i < stops.length - 2 && stops[i + 1] <= z) i++;
        const x0 = stops[i], x1 = stops[i + 1] ?? x0, x = Math.min(x1, Math.max(x0, z));
        const t = x1 === x0 ? 0 : curve ? curve((x - x0) / (x1 - x0)) : base === 1 ? (x - x0) / (x1 - x0) : (base ** (x - x0) - 1) / (base ** (x1 - x0) - 1);
        return i + t;
    };
}

/** The value of a paint or layout property for a whole layer: `other` when the value depends on the feature, which has it in its vertices. */
export const plain = (p: Prop, zoom: number, other?: unknown) => p.dd ? other as any : p.eval(zoom);

/**
 * How far a size for each feature is at `zoom` from its value at the zoom `z` of the tile (0) to its value at `z` + 1
 * (1), along the zoom curve of `p`, as `evaluateCompositeInterpolationFactor` of MapLibre GL JS (#2697). It is linear
 * when `p` has no `ease`.
 */
export function sizeT(p: Prop, z: number, zoom: number): number {
    const e = p.ease, a = e ? e(z) : z, d = e ? e(z + 1) - a : 1;
    return d ? Math.min(1, Math.max(0, ((e ? e(zoom) : zoom) - a) / d)) : 0;
}

/**
 * How far a paint value for each feature is at `zoom` from its value at the zoom `z` of the tile (0) to its value at
 * `z` + 1 (1), as the `CompositeExpressionBinder` of MapLibre GL JS finds it (#2738): along the zoom curve of `p`
 * between `z` and `z` + 1, 0 for a `step`, and linear for a legacy function.
 */
export function paintT(p: Prop, z: number, zoom: number): number {
    const t = Math.min(1, Math.max(0, zoom - z));
    return p.curve ? Math.min(1, Math.max(0, p.curve(t))) : t;
}
/**
 * The factors of a color for each feature at its value at the next zoom (`Batch.color1`) for a tile of zoom `z`: the first
 * mixes the color, the second the alpha (the opacity is in it), each along its own zoom curve as in MapLibre GL JS. A
 * property that does not move with the zoom takes the other's factor.
 */
export function colorT(color: Prop, opacity: Prop, z: number, zoom: number): [number, number] {
    const c = color.dd && color.zoom ? color : opacity, o = opacity.dd && opacity.zoom ? opacity : color;
    return [paintT(c, z, zoom), paintT(o, z, zoom)];
}
/** 'discrete' values (e.g. dash arrays) step between stops instead of interpolating. */
export type PropKind = 'color' | 'number' | 'string' | 'discrete' | 'raw' | 'padding' | 'colorArray' | 'numberArray';

/**
 * A value of the type colorArray or numberArray as a list (a single value is a list of one; a color is [r, g, b, a]),
 * or null when it is not one.
 */
export function toList(x: any, kind: PropKind): any[] | null {
    const one: (v: any) => any = kind === 'numberArray' ? (n: any) => typeof n === 'number' && !isNaN(n) ? n : null
        : (c: any) => Array.isArray(c) && c.length === 4 && typeof c[0] === 'number' ? c : typeof c === 'string' && parseColor(c) || null;
    const v = one(x);
    if (v !== null) return [v];
    const list = Array.isArray(x) ? x.map(one) : null;
    return list && !list.includes(null) ? list : null;
}

/** A value of the padding type (one to four numbers, as in CSS) as [top, right, bottom, left], or null when it is not one. */
export function toPadding(x: any): [number, number, number, number] | null {
    if (typeof x === 'number') return isNaN(x) ? null : [x, x, x, x];
    if (!Array.isArray(x) || x.length < 1 || x.length > 4 || x.some(n => typeof n !== 'number' || isNaN(n))) return null;
    const [t, r = t, b = t, l = r] = x;
    return [t, r, b, l];
}

/** An array from the data that is a color: three or four numbers, with r, g and b from 0 to 255 and a from 0 to 1, as `to-color` reads it. */
function dataColor(v: any[]): RGBA | null {
    if (v.length < 3 || v.length > 4 || v.some((n, i) => typeof n !== 'number' || n !== n || (i < 3 ? n < 0 || n > 255 : n < 0 || n > 1))) return null;
    return color([v[0] / 255, v[1] / 255, v[2] / 255, v[3] ?? 1]);
}

function legacyFunction(v: any, flags: Flags, kind: PropKind, values?: readonly string[], step?: boolean): Fn {
    const discrete = kind === 'discrete' || !!step;
    const stops: any[][] = v.stops ?? [];
    if (stops[0]?.[0] && typeof stops[0][0] === 'object') {
        // Zoom-and-property function: one property function per zoom level, blended across zoom. As in MapLibre GL JS,
        // `base` curves the blend between the zoom stops, and the property functions get no base (#2739).
        const zooms = [...new Set(stops.map(s => s[0].zoom as number))].sort((a, b) => a - b);
        const per = zooms.map(z => legacyFunction({...v, base: undefined, stops: stops.filter(s => s[0].zoom === z).map(s => [s[0].value, s[1]])}, flags, kind, values, step));
        flags.zoom = true;
        return interpolator(v.base ?? 1, zooms, per, c => c.zoom, discrete, undefined, SPACES[v.colorSpace]);
    }
    const outs: Fn[] = stops.map(s => () => s[1]);
    if (v.property === undefined) {
        flags.zoom = true;
        const numeric = typeof stops[0]?.[1] === 'number' || typeof stops[0]?.[1] === 'string' && !!parseColor(stops[0][1]) || Array.isArray(stops[0]?.[1]);
        return interpolator(v.base ?? 1, stops.map(s => s[0]), outs, c => c.zoom, !numeric || discrete || v.type === 'interval', undefined, SPACES[v.colorSpace]);
    }
    flags.dd = true;
    const key = v.property, def = v.default ?? null, read = prop(key);
    // An identity function gives its `default` when the feature has no value of the type of the property. Where the
    // kind does not say the type (a text, a boolean, an array), the type is the one of the `default`.
    if (v.type === 'identity') return c => {
        const x = read(c);
        return (kind === 'number' ? typeof x === 'number' : kind === 'padding' ? !!toPadding(x) : kind.endsWith('Array') ? !!toList(x, kind) : kind === 'color' ? COLORS.has(colorize(x)) : values ? values.includes(x)
            : def === null ? x != null : typeof x === typeof def && Array.isArray(x) === Array.isArray(def)) ? x : def;
    };
    if (v.type === 'categorical' || typeof stops[0]?.[0] !== 'number') {
        const table = new Map(stops.map(s => [s[0], s[1]]));
        return c => colorize(table.get(read(c)) ?? def);
    }
    const f = interpolator(v.base ?? 1, stops.map(s => s[0]), outs, read, discrete || v.type === 'interval', undefined, SPACES[v.colorSpace]);
    return c => typeof read(c) === 'number' ? f(c) : def;
}

/**
 * `values` are the values of an enum property: a value of a function or an expression that is not one of them gives
 * the default, as in MapLibre GL JS. `step` is true for a property that the specification does not mark `interpolated`
 * (`fill-sort-key`): a legacy function of it steps between its stops, as MapLibre GL JS does for `interval`.
 */
export function compileProp(v: any, kind: PropKind, def: any, values?: readonly string[], step?: boolean): Prop {
    const flags: Flags = {dd: false, zoom: false};
    let fn: Fn, expression = false;
    if (v === undefined || v === null) v = def;
    if (kind === 'raw') flags.list = v;
    if (Array.isArray(v) && typeof v[0] === 'string') { fn = compileExpr(v, flags); expression = true; }
    else if (v && typeof v === 'object' && !Array.isArray(v) && (v.stops || v.type === 'identity')) fn = legacyFunction(v, flags, kind, values, step);
    else { const k = v; fn = () => k; }
    const defColor = kind === 'color' ? (typeof def === 'string' ? parseColor(def) : def) ?? [0, 0, 0, 1] : null;
    const finish = kind === 'color'
        ? (x: any) => Array.isArray(x) ? COLORS.has(x) ? x : dataColor(x) ?? defColor : (typeof x === 'string' && parseColor(x)) || defColor
        : kind === 'number' ? (x: any) => typeof x === 'number' && !isNaN(x) ? x : def
        : kind === 'padding' ? (x: any) => toPadding(x) ?? toPadding(def)
        : kind.endsWith('Array') ? (x: any) => toList(x, kind) ?? toList(def, kind)
        : values ? (x: any) => x == null || values.includes(x) ? x ?? def : def
        : (x: any) => x ?? def;
    if (!flags.dd && !flags.zoom) {
        const k = finish(fn({zoom: 0, f: null}));
        return {dd: false, zoom: false, tokens: !expression, eval: () => k};
    }
    const ctx: Ctx = {zoom: 0, f: null};
    return {
        dd: flags.dd, zoom: flags.zoom, tokens: !expression && !flags.dd, ease: expression && flags.dd && kind === 'number' ? zoomEase(v) : undefined, curve: expression && flags.dd ? zoomFactor(v) : undefined,
        eval(zoom, f) { ctx.zoom = zoom; ctx.f = f ?? null; return finish(fn(ctx)); },
    };
}
