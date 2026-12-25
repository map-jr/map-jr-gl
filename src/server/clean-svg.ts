import {escapeXML} from '../style/markers.ts';

// The markup of an image of `images` or of the style, cleaned for the SVG of the server (#3227). The SVG of the server
// is put into a page, where markup of an image could run script or load a document, and an image can come from
// another party. Only the elements and attributes that draw are kept: an `<img>` of the page draws the same image
// without script, so the map and the first view look alike. (`title` and `desc` are left out too: in a page, their
// content is HTML.)
const ELEMENTS = new Set(('g svg defs symbol use path rect circle ellipse line polyline polygon text tspan textPath linearGradient radialGradient stop ' +
    'clipPath mask pattern image marker filter feGaussianBlur feOffset feFlood feComposite feMerge feMergeNode feColorMatrix feBlend feDropShadow feMorphology').split(' '));
const ATTRIBUTES = new Set(('id class style d x y x1 y1 x2 y2 cx cy r rx ry fx fy fr width height points pathLength transform viewBox preserveAspectRatio href xlink:href ' +
    'fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset opacity ' +
    'clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity ' +
    'patternUnits patternContentUnits patternTransform markerWidth markerHeight markerUnits refX refY orient marker-start marker-mid marker-end ' +
    'filter filterUnits primitiveUnits in in2 result stdDeviation dx dy operator k1 k2 k3 k4 values type mode flood-color flood-opacity radius color-interpolation-filters ' +
    'font-family font-size font-weight font-style text-anchor dominant-baseline baseline-shift letter-spacing word-spacing rotate textLength lengthAdjust startOffset ' +
    'xml:space display visibility color vector-effect paint-order shape-rendering text-rendering overflow').split(' '));
// (A tag with its attributes, where a quoted value can hold `>`, or a run of text. Each part of the pattern starts
// with another character, so a match that fails does not go back more than its length: the work is linear. The
// attributes start with a space or `/`, which the name cannot hold: else `<<<…` without `>` takes quadratic time.)
const TOKEN = /<(\/?)([^\s/>]+)((?:[\s/](?:[^>"']|"[^"]*"|'[^']*')*)?)>|([^<]+)/y, ATTR = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
// (What only an editor or an assistive technology reads is left out without a note.)
const QUIET = /^<?(title|desc|metadata|version|role|xmlns|(inkscape|sodipodi|sketch|serif|xmlns):|data-|aria-)/;
/** Text with the references of XML to characters made characters. Another named reference stays as text. */
const decode = (v: string) => v.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi, (e, d, x, n) => {
    if (n) return ({amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"} as Record<string, string>)[n.toLowerCase()];
    const c = d ? +d : parseInt(x, 16);
    // (A character that XML 1.0 does not allow, as `&#1;`, is left out: written raw it would make the file ill-formed.)
    return c === 9 || c === 10 || c === 13 || (c >= 0x20 && c < 0xd800) || (c >= 0xe000 && c <= 0xfffd) || (c >= 0x10000 && c < 0x110000) ? String.fromCodePoint(c) : '';
});

/**
 * The inner markup of an SVG image with only its drawing elements and attributes, well-formed and with each value
 * escaped. An element of another name is left out with its content: `script`, `style`, `foreignObject`, `a`, `title`,
 * the animations, and a name with a prefix or in other case. An attribute of another name is left out (`on…`, `xmlns`),
 * as are a `url()` that is not a reference to `#id`, a CSS function that loads an image by a string (`image-set()`,
 * `image()`, `src()`, `cross-fade()`) and a CSS escape. `href` (and `xlink:href`, which becomes `href`)
 * refers to `#id`, and in `image` also to an image (`http:`, `https:`, `data:image/` or a relative URL).
 * The rules of a `<style>` whose selector is a class (`.st0`, as Illustrator writes) go into the `style` of each element
 * of that class, because a `<style>` in a page styles the whole page.
 * Comments, CDATA, declarations and processing instructions are left out. Broken markup ends the image there.
 * `left` gets up to five of the elements (`<style>` with another rule) and attributes that are left out, except those
 * that only an editor or an assistive technology reads.
 * @internal
 */
export function cleanSVG(markup: string, left = new Set<string>()): string {
    const open: string[] = [], note = (s: string) => { if (left.size < 5 && !QUIET.test(s)) left.add(s.slice(0, 40)); };
    const bad = (v: string) => /\\|url\s*\((?!\s*["']?#)|(image|set|src|fade)\s*\(/i.test(v), byClass = new Map<string, [number, string]>();
    // (The rules of each class, in the order of the sheet. Splits, not a pattern, keep the work linear, and `budget`
    // keeps what the rules add to the elements within the length of the markup.)
    let out = '', at = 0, skip = 0, m, css = '', rest = false, budget = markup.length;
    for (let i = 0, j; (i = markup.indexOf('<style', i)) >= 0 && (j = markup.indexOf('</style>', i)) > 0; i = j) css += markup.slice(markup.indexOf('>', i) + 1, j);
    for (const rule of decode(css.replace(/<!\[CDATA\[|\]\]>/g, '')).split('}')) {
        const [selector, body, more] = rule.split('{');
        if (body === undefined) { rest ||= !!selector.trim(); continue; }
        for (const c of selector.split(',')) {
            const name = /^\s*\.([\w-]+)\s*$/.exec(c)?.[1];
            const [first, rules] = byClass.get(name!) ?? [byClass.size, ''];
            if (name && more === undefined && !bad(body)) byClass.set(name, [first, rules + body + ';']); else rest = true;
        }
    }
    while (at < markup.length) {
        if (markup[at] === '<' && (markup[at + 1] === '!' || markup[at + 1] === '?')) {
            let close = markup.startsWith('<!--', at) ? '-->' : markup.startsWith('<![CDATA[', at) ? ']]>' : '>', end = markup.indexOf(close, at + 2);
            // (A declaration with `[`, as `<!DOCTYPE svg [<!ENTITY …>]>`, ends at `]>`.)
            if (close === '>' && end > 0 && markup.slice(at, end).includes('[')) end = markup.indexOf(close = ']>', at);
            if (end < 0) break;
            at = end + close.length;
            continue;
        }
        TOKEN.lastIndex = at;
        if (!(m = TOKEN.exec(markup))) break;
        at = TOKEN.lastIndex;
        const [, end, name, attrs, text] = m;
        if (text !== undefined) { if (!skip) out += escapeXML(decode(text)); }
        else if (end) { if (skip) skip--; else if (open.at(-1) === name) out += `</${open.pop()}>`; }
        else {
            const empty = attrs.trimEnd().endsWith('/');
            if (skip || !ELEMENTS.has(name)) { if (!skip && (name !== 'style' || rest)) note(`<${name}>`); if (!empty) skip++; continue; }
            const seen = new Set<string>();
            let add = '', style = '';
            out += '<' + name;
            if (attrs) for (const [, key, ...v] of attrs.matchAll(ATTR)) {
                const k = key === 'xlink:href' ? 'href' : key, value = decode(v.find(s => s !== undefined) ?? '');
                if (seen.has(k)) continue;
                if (!ATTRIBUTES.has(key) || bad(value)
                    || k === 'href' && !(value[0] === '#' || name === 'image' && /^(https?:|data:image\/|[^:]*$)/i.test(value))) { note(key); continue; }
                seen.add(k);
                // (The rules of a class that comes later in the sheet win, whatever the order of the classes in `class`.)
                if (k === 'class') for (const [, rules] of value.split(/\s+/).map(c => byClass.get(c)!).filter(Boolean).sort((a, b) => a[0] - b[0])) if (add.length <= budget) add += rules;
                if (k === 'style') style = value; else out += ` ${k}="${escapeXML(value)}"`;
            }
            // (The rules of the classes come first, so that the own `style` of the element wins over them, as in CSS.)
            if (add.length > budget) { note('<style>'); add = ''; }
            budget -= add.length;
            if (add + style) out += ` style="${escapeXML(add + style)}"`;
            if (empty) out += '/>'; else { out += '>'; open.push(name); }
        }
    }
    return out + open.reverse().map(n => `</${n}>`).join('');
}

/**
 * `svg` with each `style` attribute of an image as the attribute that `write` gives for its declarations (a class), for a page
 * whose Content Security Policy blocks `style` attributes (#5242). An element that has a class keeps it. The declarations go
 * into a style sheet of the page and can come from another party: one that could end its rule or reach past it (a brace, a
 * `<`, an escape, a quote or a bracket that is not closed) is left out.
 * @internal
 */
export function styleClasses(svg: string, write: (css: string) => string): string {
    return svg.replace(/<[a-zA-Z][^<>]* style="[^<>]*>/g, tag => {
        const [, css] = / style="([^"]*)"/.exec(tag)!;
        const safe = decode(css).replace(/\/\*[\s\S]*?\*\//g, ' ').split(';').map(d => d.trim()).filter(d => {
            const rest = d.replace(/url\(\s*(["']?)#[\w.:\u0080-\uffff-]+\1\s*\)/gi, '').replace(/"[^"<>\\{}\n\r\f]*"|'[^'<>\\{}\n\r\f]*'/g, '');
            let depth = 0;
            for (const c of rest) if (c === '(') depth++; else if (c === ')' && --depth < 0) return false;
            return !depth && /^[\w-]+\s*:[\w\s#%.,+*/()!-]*$/.test(rest) && !/url\s*\(|\/\*/i.test(rest);
        });
        const own = safe.length ? write(safe.join(';')) : '', name = /^class="([^"]*)"$/.exec(own)?.[1], bare = tag.replace(/ style="[^"]*"/, '');
        return name && / class="/.test(bare) ? bare.replace(/ class="[^"]*/, c => c + ' ' + name) : tag.replace(/ style="[^"]*"/, own && ' ' + own);
    });
}
