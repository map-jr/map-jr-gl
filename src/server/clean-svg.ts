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
// with another character, so a match that fails does not go back more than its length: the work is linear.)
const TOKEN = /<(\/?)([^\s/>]+)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)/y, ATTR = /([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
// (What only an editor or an assistive technology reads is left out without a note.)
const QUIET = /^<?(title|desc|metadata|version|role|xmlns|(inkscape|sodipodi|sketch|serif|xmlns):|data-|aria-)/;
/** Text with the references of XML to characters made characters. Another named reference stays as text. */
const decode = (v: string) => v.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|lt|gt|quot|apos));/gi, (e, d, x, n) => {
    if (n) return ({amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"} as Record<string, string>)[n.toLowerCase()];
    const c = d ? +d : parseInt(x, 16);
    return c < 0x110000 ? String.fromCodePoint(c) : '';
});

/**
 * The inner markup of an SVG image with only its drawing elements and attributes, well-formed and with each value
 * escaped. An element of another name is left out with its content: `script`, `style`, `foreignObject`, `a`, `title`,
 * the animations, and a name with a prefix or in other case. An attribute of another name is left out (`on…`, `xmlns`),
 * as are a `url()` that is not a reference to `#id` and a CSS escape. `href` (and `xlink:href`, which becomes `href`)
 * refers to `#id`, and in `image` also to an image (`http:`, `https:`, `data:image/` or a relative URL).
 * Comments, CDATA, declarations and processing instructions are left out. Broken markup ends the image there.
 * `left` gets up to five of the elements (`<style>`) and attributes that are left out, except those that only an editor
 * or an assistive technology reads.
 * @internal
 */
export function cleanSVG(markup: string, left = new Set<string>()): string {
    const open: string[] = [], note = (s: string) => { if (left.size < 5 && !QUIET.test(s)) left.add(s.slice(0, 40)); };
    let out = '', at = 0, skip = 0, m;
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
            if (skip || !ELEMENTS.has(name)) { if (!skip) note(`<${name}>`); if (!empty) skip++; continue; }
            const seen = new Set<string>();
            out += '<' + name;
            if (attrs) for (const [, key, ...v] of attrs.matchAll(ATTR)) {
                const k = key === 'xlink:href' ? 'href' : key, value = decode(v.find(s => s !== undefined) ?? '');
                if (seen.has(k)) continue;
                if (!ATTRIBUTES.has(key) || /\\|url\s*\((?!\s*["']?#)/i.test(value)
                    || k === 'href' && !(value[0] === '#' || name === 'image' && /^(https?:|data:image\/|[^:]*$)/i.test(value))) { note(key); continue; }
                seen.add(k);
                out += ` ${k}="${escapeXML(value)}"`;
            }
            if (empty) out += '/>'; else { out += '>'; open.push(name); }
        }
    }
    return out + open.reverse().map(n => `</${n}>`).join('');
}
