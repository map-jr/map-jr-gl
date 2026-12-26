import type {SpriteInput} from '../page/host.ts';
/**
 * SVG templates, and the `data`, `sources` and `layers` of the description in a style.
 *
 * An image can be an SVG template: a plain SVG string with `{{name}}` slots, which each feature fills (see `templateSlots`).
 */
export type Anchor = 'center' | 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
/** Escapes `& < > " '` and drops the characters that XML 1.0 does not allow (C0 controls except tab, LF and CR; U+FFFE; U+FFFF; #4267). */
export const escapeXML = (v: unknown) => String(v ?? '').replace(/[\0-\b\v\f\x0e-\x1f\ufffe\uffff]/g, '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function fillTemplate(svg: string, props: Record<string, unknown> | undefined): string {
    return svg.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_, k) => escapeXML(props?.[k]));
}

/** The names of the slots of a template, each one time, in the order of the template. */
export const templateSlots = (svg: string) => [...new Set([...svg.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map(m => m[1]))];

/**
 * Between the parts of the name of a variant of a template image. The tile worker makes the name: the name of the
 * template, then the value of each slot in the order of `templateSlots`. The page splits it to draw the variant.
 */
export const VARIANT = '\u001f';

/**
 * The name of the variant for a name that an `image` expression gives (the template, then `slot=value` parts from
 * `params`): the value of each slot in the order of `slots`, from `params` or else from the property of the feature
 * with the name of the slot. A name that is not of a template loses its `params`.
 */
export const variantName = (name: string, templates: Record<string, string[]> | undefined, properties: Record<string, unknown> = {}) => {
    const [image, ...given] = name.split(VARIANT), slots = templates && Object.hasOwn(templates, image) ? templates[image] : undefined;
    return slots ? [image, ...slots.map(s => given.find(g => g.startsWith(s + '='))?.slice(s.length + 1) ?? String((Object.hasOwn(properties, s) ? properties[s] : null) ?? '').replaceAll(VARIANT, ''))].join(VARIANT) : image;
};

/** The index after a DOCTYPE that starts at `i` (with its internal subset in brackets), or 0 when it does not end. */
const doctypeEnd = (svg: string, i: number) => {
    const gt = svg.indexOf('>', i), open = svg.indexOf('[', i), subset = open >= 0 && open < gt;
    const close = subset ? svg.indexOf(']', open) : -1, end = subset ? (close >= 0 ? svg.indexOf('>', close) : -1) : gt;
    return end + 1;
};

export function parseSVG(svg: string): {viewBox: string | null; inner: string} {
    // Skip the prolog (processing instructions, comments, a DOCTYPE) with `indexOf`, so that the time stays linear on untrusted input.
    let i = 0;
    for (;;) {
        while (i < svg.length && svg.charCodeAt(i) <= 32) i++;
        const end = svg.startsWith('<?', i) ? svg.indexOf('?>', i + 2) + 2 : svg.startsWith('<!--', i) ? svg.indexOf('-->', i + 4) + 3 : svg.startsWith('<!DOCTYPE', i) ? doctypeEnd(svg, i) : -1;
        if (end === -1) break;
        if (end < 3) throw new Error('Marker template must be a single <svg> element');
        i = end;
    }
    const m = /^<svg\b([^>]*)(?:>([\s\S]*)<\/svg>|(?<=\/)>)\s*$/.exec(svg.slice(i)); // (or an element that closes itself, `<svg …/>`)
    if (!m) throw new Error('Marker template must be a single <svg> element');
    return {viewBox: /viewBox\s*=\s*["']([^"']+)["']/.exec(m[1])?.[1] ?? null, inner: m[2] ?? ''};
}

/**
 * The display size of an SVG document in CSS pixels: the size of its `viewBox`, or else its `width` and `height`
 * attributes, each 24 when it is missing, is not a positive number of pixels (no unit or `px`), or is a percentage.
 */
/** The text without its comments, in linear time. A comment that does not end drops the rest of the text. */
const withoutComments = (svg: string) => {
    let out = '', i = 0;
    for (;;) {
        const a = svg.indexOf('<!--', i);
        if (a < 0) return out + svg.slice(i);
        out += svg.slice(i, a);
        const b = svg.indexOf('-->', a + 4);
        if (b < 0) return out;
        i = b + 3;
    }
};

export function svgSize(svg: string): [number, number] {
    const root = /<svg\b[^>]*>/i.exec(withoutComments(svg))?.[0] ?? '', box = /\sviewBox\s*=\s*["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(root);
    const length = (k: string) => +(new RegExp(`\\s${k}\\s*=\\s*["']?\\s*([\\d.]+)(?:px)?\\s*(?=["'\\s/>])`).exec(root)?.[1] ?? 0) || 24;
    return box ? [+box[1], +box[2]] : [length('width'), length('height')];
}

/** Rewrites the root element with explicit pixel dimensions, which every browser needs to rasterize an SVG image reliably. */
export function sizedSVG(svg: string, w: number, h: number): string {
    const {viewBox, inner} = parseSVG(svg);
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${viewBox ?? '0 0 ' + svgSize(svg).join(' ')}">${inner}</svg>`;
}

/**
 * A style with a GeoJSON source for each key of `data` that is not the id of a source of the style (#487), and an empty `data` for a GeoJSON source of the style that has none (#1189). The source has
 * the default options, and no features unless `full` (for a renderer that gets the data with the style). `other` gets
 * each key that is the id of a source of another type.
 */
export function withData(style: any, data: Record<string, unknown> | undefined, full?: boolean, other?: (id: string, type: string) => void) {
    if (!data) return style;
    let sources = style.sources ?? {};
    for (const id in data) {
        const s = sources[id];
        if (!s) sources = {...sources, [id]: {type: 'geojson', data: full ? data[id] : {type: 'FeatureCollection', features: []}}};
        else if (s.type !== 'geojson') other?.(id, s.type);
        else if (full) sources = {...sources, [id]: {...s, data: data[id]}};
        else if (s.data == null) sources = {...sources, [id]: {...s, data: {type: 'FeatureCollection', features: []}}};
    }
    return sources === style.sources ? style : {...style, sources};
}

/** The error of a key of `data` that is the id of a source of another type. */
/** A pair of styles `{light, dark}` in `style`: an object with `light` or `dark` and no `layers` (a style has `layers`). */
export const isStylePair = (s: unknown): s is {light?: unknown; dark?: unknown} => !!s && typeof s === 'object' && !('layers' in s) && ('light' in s || 'dark' in s);
/** The style for the color scheme: of a pair the value of the scheme (or the other one when it is missing), else `style` itself. */
export const styleFor = (s: unknown, dark: boolean): unknown => isStylePair(s) ? (dark ? s.dark ?? s.light : s.light ?? s.dark) : s;

// `darkModeSelector` of the description and of the first view of the server (#1425, #3232). (Here, in a file that the page
// script, the controls and the server share, so that the two functions do not become a file of their own that the page loads.)
const open = (text: string, a: string, b: string) => text.split(a).length !== text.split(b).length;
/**
 * Whether `selector` is not a selector that a style sheet can carry: it is not a string, it is empty or longer than 200
 * characters (the first view of the server writes it many times), or it has a character that ends a rule or the element, a
 * comment, or a quote or a bracket that is not closed.
 */
export const badSelector = (selector: unknown): boolean => typeof selector !== 'string' || !selector.trim() || selector.length > 200 || /[<>{}\\;@]|\/\*/.test(selector)
    || selector.split('"').length % 2 === 0 || selector.split("'").length % 2 === 0 || open(selector, '(', ')') || open(selector, '[', ']');
/**
 * Whether `colorScheme: 'auto'` is dark for the element `el`: with a selector, the element or an ancestor of it matches the
 * selector; without one, the browser prefers a dark scheme.
 */
export function autoDark(el: Element, selector: unknown): boolean {
    // (A selector that `badSelector` refuses or that the browser cannot read matches nothing, as in the rule `:is(…)` of the
    // first view of the server, so the map is light: #3232. The development build reports it.)
    // (`closest` stops at a shadow root: the host of the root and its ancestors count too, #5321.)
    if (selector != null) try {
        if (!badSelector(selector)) for (let e: Element | undefined = el; e; e = (e.getRootNode() as ShadowRoot).host) if (e.closest(selector as string)) return true;
        return false;
    } catch { return false; }
    return !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
}
export const dataTypeError = (id: string, type: string) => new Error(`[map-jr-gl] E487 data: the source "${id}" has the type "${type}", and only a GeoJSON source takes data. Use another key in "data", or another id for the source.`);

/**
 * A style with the `sources`, `layers`, `terrain` and `sprite` of the description. A `terrain` of `null` removes that of
 * the style (a flat map), and no `terrain` keeps it. Each sprite of the description is added to the sprites of the style, in place of a sprite with the same id (#495).
 * A layer with the id of a layer of the style replaces it in its place, or goes below `before` when it has one (#5367).
 * `before: {type}` is the first layer of the style of that type (#5410).
 */
export function extended(style: any, extend?: {sources?: Record<string, object>; layers?: ({id: string; before?: string | {type: string}} & Record<string, unknown>)[]; terrain?: object | null; sprite?: SpriteInput[] | null}) {
    if (!extend) return style;
    const layers = [...style.layers];
    for (const {before, ...layer} of extend.layers ?? []) {
        const had = layers.findIndex(l => l.id === layer.id);
        if (had >= 0) layers.splice(had, 1);
        const at = !before ? had : layers.findIndex(l => typeof before === 'string' ? l.id === before : style.layers.some((x: {id: string; type: string}) => x.id === l.id && x.type === before.type));
        layers.splice(at < 0 ? layers.length : at, 0, layer);
    }
    const add = Array.isArray(extend.sprite) ? extend.sprite : [], own = typeof style.sprite === 'string' ? [{id: 'default', url: style.sprite}] : Array.isArray(style.sprite) ? style.sprite : [];
    return {
        ...style, sources: {...style.sources, ...extend.sources}, layers, terrain: extend.terrain === undefined ? style.terrain : extend.terrain ?? undefined,
        ...(add.length ? {sprite: [...own.filter((s: {id: string}) => !add.some(a => a.id === s.id)), ...add.map(({id, url}) => ({id, url}))]} : {}),
    };
}
