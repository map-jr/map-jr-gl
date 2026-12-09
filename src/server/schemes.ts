import {type SVGParts, joinSVG} from './svg.ts';

/**
 * The paint attributes that the dark rule can change, each with the value of an element that does not have the attribute.
 * `fill` has none, because an element without it inherits one. Each is a CSS property whose attribute takes `var()`.
 * (The values hold because the writer puts these attributes on the element that it draws and not on a group around it,
 * except for a group whose elements have no paint attribute at all.)
 */
const PAINT: Record<string, string | undefined> = {fill: undefined, stroke: 'none', 'fill-opacity': '1', 'stroke-opacity': '1', opacity: '1', 'stroke-width': '1', 'stroke-dasharray': 'none'};
const paintOf = / (fill|stroke|fill-opacity|stroke-opacity|opacity|stroke-width|stroke-dasharray)="([^"]*)"/g;
/** Above this number of pairs, two lists of elements are not compared, and each element is written for its own scheme. */
const MAX_PAIRS = 4e6;
/** A reference to a definition in an attribute that the writer makes. */
const REF = /( (?:clip-path|filter|fill|mask)="url\(#| href="#)([\w-]+)/g;

/** An element (`tag`, and `kids` unless it closes itself) or a run of text (`open` is the text). */
interface Node {open: string; tag?: string; kids?: Node[]; strict?: number; loose?: number}

/** The markup that the writer makes after `<defs>`: its attribute values and its text have no `<` and no `>` (see `escapeXML`). */
function parse(body: string): Node[] {
    const root: Node[] = [], stack = [root];
    for (const m of body.matchAll(/<(\/)?([\w:]+)[^>]*?(\/)?>|[^<]+/g)) {
        const top = stack[stack.length - 1];
        if (!m[2]) top.push({open: m[0]});
        else if (m[1]) stack.pop();
        else { const n: Node = {open: m[0], tag: m[2]}; top.push(n); if (!m[3]) stack.push(n.kids = []); }
    }
    return root;
}
const write = (n: Node): string => n.kids ? n.open + n.kids.map(write).join('') + `</${n.tag}>` : n.open;

/** Pairs `[i, j]` of a longest common subsequence of two lists of keys. Where the lists differ over too long a stretch to compare, that stretch has no pairs. */
function common(x: number[], y: number[]): [number, number][] {
    // The equal start and the equal end of the two lists are pairs as they are, so that two long lists that differ in
    // a few places (the labels of two schemes) are compared only between their first and their last difference.
    const out: [number, number][] = [], tail: [number, number][] = [];
    let a = 0, xe = x.length, ye = y.length;
    while (a < xe && a < ye && x[a] === y[a]) out.push([a, a++]);
    while (xe > a && ye > a && x[xe - 1] === y[ye - 1]) tail.unshift([--xe, --ye]);
    const n = xe - a, m = ye - a, w = m + 1;
    if (n * m <= MAX_PAIRS) {
        const t = new Uint16Array((n + 1) * w);
        for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = x[a + i] === y[a + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
        for (let i = 0, j = 0; i < n && j < m;) {
            if (x[a + i] === y[a + j]) out.push([a + i++, a + j++]);
            else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++;
        }
    }
    return [...out, ...tail];
}

/**
 * Writes the SVG of the light scheme and the SVG of the dark scheme of one view as one document, for a first view
 * that follows the color scheme of the browser (#1425). An element that both have is written once. A paint attribute
 * that differs is `var(--map-jr-a, light value)`, and `dark` sets the name to the dark value. An element of one scheme has
 * a `display` that `dark` changes: `--map-jr-L` hides what only the light scheme has, and `--map-jr-D` shows what only the
 * dark one has. The names have the prefix of the library, because a page that sets `--a` itself would change the light picture.
 * @returns The document, and the declarations of the dark scheme (`--map-jr-a:#000;…`) for a rule that matches an ancestor of
 * the SVG or the SVG. `dark` is '' when the two schemes do not differ.
 * @internal Used by `renderFirstView` of `@map-jr/map-jr-gl/server`; not exported from any entry.
 */
export function mergeSchemes(light: SVGParts, dark: SVGParts): {svg: string; dark: string} {
    // Definitions with one content share one id in both schemes, so that an element that refers to one is the same text in both.
    const ids = new Map<string, string>(), defs: string[] = [];
    const idOf = / id="([^"]*)"/;
    const refs = (parts: SVGParts, own: boolean) => {
        const map = new Map<string, string>();
        for (const was of parts.defs) {
            // A definition can refer to an earlier one (the pattern of a distance-field image to the filter of its color, a pattern
            // to a symbol or a sheet), so its references are renamed before its content is compared (#3725).
            // (The ids inside a definition start with its id and `-` (`scopeIds`), so they are renamed with it, and they are not part of its content.)
            const def = was.replace(REF, (_, pre: string, id: string) => pre + (map.get(id) ?? id)), id = idOf.exec(def)![1], inner = new RegExp(`(\\sid\\s*=\\s*["']?|#)${id}-`, 'g'), content = def.replace(idOf, '').replace(inner, '$1\0');
            let to = ids.get(content);
            if (!to) { ids.set(content, to = own ? id : 'd' + defs.length); defs.push(def.replace(inner, `$1${to}-`).replace(idOf, ` id="${to}"`)); }
            map.set(id, to);
        }
        const nodes = parse(parts.body);
        const rename = (n: Node) => {
            if (n.tag) n.open = n.open.replace(REF, (_, pre: string, id: string) => pre + (map.get(id) ?? id));
            n.kids?.forEach(rename);
        };
        nodes.forEach(rename);
        return nodes;
    };
    const a = refs(light, true), b = refs(dark, false);

    // A key is a number for a text: the element without its paint attributes, with its content (`strict`) or, for a group, without (`loose`).
    const keys = new Map<string, number>();
    const key = (text: string) => { let k = keys.get(text); if (k === undefined) keys.set(text, k = keys.size); return k; };
    const strict = (n: Node): number => n.strict ??= key(n.tag ? n.open.replace(paintOf, '') + (n.kids ? n.kids.map(strict).join(',') : '') : n.open);
    const loose = (n: Node): number => n.loose ??= n.tag === 'g' && n.kids?.length ? key(n.open.replace(paintOf, '')) : strict(n);

    const names = new Map<string, string>();
    let rule = '', lightOnly = false, darkOnly = false;
    const name = (i: number) => { let s = ''; do { s = String.fromCharCode(97 + i % 26) + s; i = Math.floor(i / 26) - 1; } while (i >= 0); return '--map-jr-' + s; };
    const attr = (tag: string, n: string) => new RegExp(` ${n}="([^"]*)"`).exec(tag)?.[1];
    /** The open tag for both schemes, or nothing when a paint attribute of one has no value in the other. */
    const paint = (l: string, d: string) => {
        if (l === d) return l;
        let tag = l;
        for (const n in PAINT) {
            const lv = attr(l, n), dv = attr(d, n);
            if (lv === dv) continue;
            const from = lv ?? PAINT[n], to = dv ?? PAINT[n];
            if (from === undefined || to === undefined) return undefined;
            let v = names.get(from + '|' + to);
            if (!v) { names.set(from + '|' + to, v = name(names.size)); rule += `;${v}:${to}`; }
            const text = ` ${n}="var(${v},${from})"`;
            tag = lv === undefined ? tag.replace(/\/?>$/, end => text + end) : tag.replace(` ${n}="${lv}"`, text);
        }
        return tag;
    };
    const only = (n: Node, ofDark: boolean): Node => {
        if (ofDark) darkOnly = true; else lightOnly = true;
        return {...n, open: n.open.replace(/\/?>$/, end => ` display="var(${ofDark ? '--map-jr-D,none' : '--map-jr-L,inline'})"${end}`)};
    };
    const merge = (xs: Node[], ys: Node[]): Node[] => {
        const out: Node[] = [];
        // Whole equal elements first (`strict`). Between two of them, groups with the same open tag are merged inside (`loose`).
        const span = (x0: number, x1: number, y0: number, y1: number, of: (n: Node) => number, again: boolean) => {
            let i = x0, j = y0;
            const rest = (i1: number, j1: number) => {
                if (again) span(i, i1, j, j1, loose, false);
                else { for (; i < i1; i++) out.push(only(xs[i], false)); for (; j < j1; j++) out.push(only(ys[j], true)); }
                i = i1; j = j1;
            };
            for (const [pi, pj] of i < x1 && j < y1 ? common(xs.slice(x0, x1).map(of), ys.slice(y0, y1).map(of)) : []) {
                rest(x0 + pi, y0 + pj);
                const l = xs[i++], d = ys[j++], open = l.tag ? paint(l.open, d.open) : l.open;
                if (open === undefined) out.push(only(l, false), only(d, true));
                else out.push(l.kids ? {...l, open, kids: merge(l.kids, d.kids!)} : {...l, open});
            }
            rest(x1, y1);
        };
        // (A text has no `display`, so a list with text is merged only when the two are equal, which `strict` of the parent says.)
        if (xs.some(n => !n.tag) || ys.some(n => !n.tag)) return xs;
        span(0, xs.length, 0, ys.length, strict, true);
        return out;
    };
    const body = merge(a, b).map(write).join('');
    return {svg: joinSVG({open: light.open, defs, body}), dark: ((lightOnly ? ';--map-jr-L:none' : '') + (darkOnly ? ';--map-jr-D:inline' : '') + rule).slice(1)};
}

/** The responses of the requests of one call of `renderFirstView`, by method, URL and headers. */
export type Shared = Map<string, Promise<{bytes: ArrayBuffer; status: number; statusText: string; headers: Headers}>>;

/**
 * A `fetch` that makes each request once and gives every caller its own response, for the two renders of
 * `colorScheme: 'auto'`. It sits over the limits of the options, so a response is counted against `maxBytes` before it
 * is kept. Requests of one URL with other headers, such as the `Range` of a PMTiles archive, are different requests.
 * @internal
 */
export function sharedFetch<F extends (input: Parameters<typeof fetch>[0], init?: RequestInit, cap?: number) => Promise<Response>>(fetchFn: F, made: Shared): F {
    // (`cap` is the limit of the bytes of a request; the two renders give the same for a URL.)
    return ((input, init, cap) => {
        if (init?.body != null || typeof input !== 'string' && !(input instanceof URL)) return fetchFn(input, init, cap);
        const key = JSON.stringify([init?.method ?? 'GET', String(input), [...new Headers(init?.headers)].sort()]);
        let one = made.get(key);
        if (!one) made.set(key, one = fetchFn(input, init, cap).then(async r => ({bytes: await r.arrayBuffer(), status: r.status, statusText: r.statusText, headers: r.headers})));
        return one.then(r => new Response([101, 204, 205, 304].includes(r.status) ? null : r.bytes, r));
    }) as F;
}
