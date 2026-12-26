import type {Map} from '../page/map.ts';
import type {AttributionOptions} from '../page/host.ts';
import {trustedHTML} from '../page/trusted.ts';

/**
 * Controls use MapLibre's `IControl` contract (`onAdd` returns an element, `onRemove` cleans up) and its class names,
 * so controls written for MapLibre can be passed to `map.addControl` unchanged. Styling is injected once and themed
 * with CSS custom properties (`--map-control-*`); there is no separate stylesheet to load.
 */
/** A control. `M` is the class of the map in its types, for a control that is typed for `maplibre-gl`. */
export interface Control<M = Map> {
    onAdd(map: M): HTMLElement;
    onRemove(map: M): void;
    getDefaultPosition?(): ControlPosition;
}
export type ControlPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/**
 * The text of a UI string. A map of the compat entry has `_getUIString` (the `locale` option, with the keys of
 * MapLibre GL JS); a map of the core uses the English text `text`.
 */
export const ui = (map: unknown, key: string, text: string): string => (map as {_getUIString?(key: string): string | undefined})._getUIString?.(key) ?? text;
/**
 * Class names. The library styles and finds its elements by `map-jr-*` names. The elements of a map of the compat entry
 * also get the matching `maplibregl-*` name, so that stylesheets and plugins written for MapLibre GL JS continue to work;
 * a map of the main API has only the `map-jr-*` names (#722). The choice is per map, because a page can have both.
 * `owner` is a map, a popup or a marker (the classes of the compat entry have `_maplibreClasses`), or an element of the
 * map, which takes the names of its map when it has a `maplibregl-*` name itself.
 */
export const maplibreNames = (owner: unknown): boolean => {
    const el = owner as Element | undefined;
    return el?.classList ? (el.getAttribute('class') ?? '').includes('maplibregl-') : !!(owner as {_maplibreClasses?: boolean} | undefined)?._maplibreClasses;
};
export const cls = (owner: unknown, ...names: string[]) => names.map(n => `map-jr-${n}` + (maplibreNames(owner) ? ` maplibregl-${n}` : '')).join(' ');
/**
 * Adds or removes a class, under both names when `owner` has both (see `cls`). The default `owner` is the element, which
 * is right only when the element keeps a `maplibregl-*` name that this call does not remove: else pass the map.
 */
export function toggleClass(el: Element, name: string, on?: boolean, owner: unknown = el): boolean {
    const both = maplibreNames(owner), now = el.classList.toggle('map-jr-' + name, on);
    if (both) el.classList.toggle('maplibregl-' + name, now);
    return now;
}
/** Gives elements that only have MapLibre's class names (a control from a plugin) this library's names too, so its styles apply. */
export function adoptClasses(root: Element) {
    for (const el of [root, ...root.querySelectorAll('[class*="maplibregl-"]')]) {
        for (const c of [...el.classList]) if (c.startsWith('maplibregl-')) el.classList.add('map-jr-' + c.slice(11));
    }
}

// The spacing of the corners, the scale and the attribution is in rules `div:where(…)`: a reset of the page such as `div{padding:0}` does not
// change it, because the sheet of the map comes later, and a rule of the page with one class wins (#5448). A later rule that changes such a
// property is also `div:where(…)`. A map of the compat entry has the line height of MapLibre GL JS (#5455): a control with text gives its own.
// The colors, the backgrounds and the shadows are in rules with no specificity.
export const CONTROL_CSS = `
:where(.map-jr-map){position:relative;overflow:hidden;font:12px/1.3 system-ui,sans-serif}
:where(.map-jr-interactive){cursor:grab}:where(.map-jr-interactive:active){cursor:grabbing}
:where(.maplibregl-map:not(.map-jr-glass)),div:where(.maplibregl-map:not(.map-jr-glass)){line-height:20px}
div:where(.map-jr-ctrl-top-left,.map-jr-ctrl-top-right,.map-jr-ctrl-bottom-left,.map-jr-ctrl-bottom-right){position:absolute;z-index:2;pointer-events:none;display:flex;flex-direction:column;gap:10px;max-width:100%;box-sizing:border-box}
div:where(.map-jr-ctrl-top-left){top:0;left:0;align-items:flex-start;padding:10px 10px 10px max(10px,env(safe-area-inset-left))}
div:where(.map-jr-ctrl-top-right){top:0;right:0;align-items:flex-end;padding:10px max(10px,env(safe-area-inset-right)) 10px 10px}
div:where(.map-jr-ctrl-bottom-left){bottom:0;left:0;align-items:flex-start;flex-direction:column-reverse;padding:10px 10px 10px max(10px,env(safe-area-inset-left))}
div:where(.map-jr-ctrl-bottom-right){bottom:0;right:0;align-items:flex-end;flex-direction:column-reverse;padding:10px 0 0 10px}
:where(.map-jr-fills) div:where(.map-jr-ctrl-top-left,.map-jr-ctrl-top-right){padding-top:max(10px,env(safe-area-inset-top))}
:where(.map-jr-fills) div:where(.map-jr-ctrl-bottom-left){padding-bottom:max(10px,env(safe-area-inset-bottom))}
:where(.map-jr-fills) div:where(.map-jr-ctrl-bottom-right){padding-bottom:env(safe-area-inset-bottom)}
:where(.map-jr-ctrl-bottom-right>.map-jr-ctrl:not(.map-jr-ctrl-attrib)),div:where(.map-jr-ctrl-bottom-right>.map-jr-ctrl:not(.map-jr-ctrl-attrib)){margin-right:max(10px,env(safe-area-inset-right))}
:where(.map-jr-unavailable){position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:1em;text-align:center;font:14px/1.4 system-ui,sans-serif;color:#555;background:#f2f2f2}
.map-jr-pseudo-fullscreen{position:fixed!important;width:100%!important;height:100%!important;top:0!important;left:0!important;z-index:99999}
:where(.map-jr-ctrl-attrib){background:var(--map-attribution-background,rgba(255,255,255,.75));color:var(--map-control-color,#333);border-top-left-radius:4px;overflow-wrap:anywhere}
div:where(.map-jr-ctrl-attrib){box-sizing:border-box;font-size:12px;line-height:1.4;padding:2px 6px;padding-right:max(6px,env(safe-area-inset-right))}
.map-jr-ctrl-attrib a{color:inherit;text-decoration:none}.map-jr-ctrl-attrib a:hover{text-decoration:underline}
div:where(.map-jr-ctrl-attrib.map-jr-compact){display:flex;align-items:center;min-height:28px;padding:0 28px 0 0;margin:0 max(10px,env(safe-area-inset-right)) 10px 0}
:where(.map-jr-ctrl-attrib.map-jr-compact){border-radius:14px;background:var(--map-control-background,#fff);box-shadow:0 0 0 1.5px rgba(0,0,0,.12)}
div:where(.map-jr-ctrl-attrib.map-jr-compact .map-jr-ctrl-attrib-inner){display:none;padding:2px 4px 2px 10px}
div:where(.map-jr-ctrl-attrib.map-jr-compact.map-jr-compact-show .map-jr-ctrl-attrib-inner){display:block}
.map-jr-ctrl-attrib :where(.map-jr-ctrl-attrib-button){display:none;flex:none;width:28px;height:28px;border:0;border-radius:14px;background:none;color:inherit;font:0/0 a;cursor:pointer;padding:0;place-content:center}
.map-jr-ctrl-attrib :where(.map-jr-ctrl-attrib-button)::before{content:"";width:20px;height:20px;background:currentColor;mask:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><path fill-rule='evenodd' d='M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 1.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM10 6.4a.95.95 0 1 0 0 1.9.95.95 0 0 0 0-1.9zM9.2 9.4h1.6v4.2H9.2z'/></svg>")}
.map-jr-compact :where(.map-jr-ctrl-attrib-button){display:grid}
.map-jr-ctrl-attrib.map-jr-compact{position:relative}.map-jr-compact>:where(.map-jr-ctrl-attrib-button){position:absolute;top:0;right:0;margin:0}
@media (pointer:coarse){.map-jr-compact :where(.map-jr-ctrl-attrib-button){width:36px;height:36px;border-radius:18px;line-height:36px}:where(.map-jr-ctrl-attrib.map-jr-compact){border-radius:18px}div:where(.map-jr-ctrl-attrib.map-jr-compact){min-height:36px;padding-right:36px}}
:where(.map-jr-ctrl){pointer-events:auto;color:var(--map-control-color,#222)}
:where(.map-jr-ctrl-group){background:var(--map-control-background,#fff);border-radius:var(--map-control-radius,6px);box-shadow:0 0 0 1.5px rgba(0,0,0,.12),0 1px 4px rgba(0,0,0,.15);overflow:hidden}
.map-jr-ctrl-group :where(button){-webkit-tap-highlight-color:transparent;display:flex;align-items:center;justify-content:center;width:var(--map-control-size,32px);height:var(--map-control-size,32px);margin:0;padding:0;border:0;background-color:transparent;color:inherit;cursor:pointer}
.map-jr-ctrl-group :where(button+button){border-top:1px solid rgba(0,0,0,.1)}
@media (hover:hover){.map-jr-ctrl-group :where(button:hover){background-color:rgba(0,0,0,.06)}}
:where(.map-jr-ctrl-icon){display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:center no-repeat}.map-jr-ctrl-group :where(button:disabled){opacity:.35;cursor:default}
.map-jr-ctrl-group :where(button:focus-visible){outline:2px solid var(--map-control-focus,#2f7fd1);outline-offset:-2px}
:where(.map-jr-user-location-dot){position:absolute;left:0;top:0;width:15px;height:15px;border-radius:50%;background:#1da1f2;box-shadow:0 0 0 2px #fff,0 0 3px 2px rgba(0,0,0,.35);pointer-events:none;z-index:1}
:where(.map-jr-user-location-dot-stale){background:#aaa}
:where(.map-jr-user-location-accuracy-circle){position:absolute;left:0;top:0;border-radius:50%;background:#1da1f233;pointer-events:none}
.map-jr-ctrl-group :where(.map-jr-ctrl-geolocate-active,.map-jr-ctrl-geolocate-background,.map-jr-ctrl-globe-enabled){color:#33b5e5}.map-jr-ctrl-group :where(.map-jr-ctrl-geolocate-active-error,.map-jr-ctrl-geolocate-background-error){color:#e54e33}
:where(.map-jr-ctrl-scale){background:rgba(255,255,255,.75)}
div:where(.map-jr-ctrl-scale){border:1.5px solid var(--map-control-color,#333);border-top:0;padding:0 5px;font-size:10px;line-height:1.3;box-sizing:border-box;white-space:nowrap}
div:where(.map-jr-scale-inherit){line-height:inherit}
` +
// The box of a popup and its close button, each then with the look of MapLibre GL JS for a popup of the compat entry: the same corners, padding, shadow
// and font (it inherits the font of the container). Each has the specificity of one element: a rule of the page for the class wins, whenever its style sheet loads, and
// a reset for `div` does not strip the box, because the sheet of the map comes later (#5123).
`div:where(.map-jr-popup-content){border:0;margin:8px;padding:10px 12px;background:var(--map-popup-background,var(--map-jr-popup-bg,#fff));color:var(--map-popup-color,var(--map-jr-popup-fg,#222));border-radius:var(--map-jr-popup-radius,8px);box-shadow:var(--map-jr-popup-ring,0 0 #0000),0 2px 12px rgba(0,0,0,.22)}
div:where(.map-jr-popup-content:not(.maplibregl-popup-content)){font:13px/1.4 system-ui,sans-serif}
div:where(.map-jr-popup-content[data-close]){padding-right:30px}
button:where(.map-jr-popup-close-button){position:absolute;top:3px;right:3px;width:22px;height:22px;border:0;border-radius:4px;background:none;font:18px/22px system-ui,sans-serif;text-align:center;cursor:pointer;color:inherit;opacity:.7;padding:0;margin:0}
div:where(.maplibregl-popup-content){box-sizing:border-box;border-radius:3px;padding:15px 10px;box-shadow:0 1px 2px rgba(0,0,0,.1);color:inherit}
div:where(.maplibregl-popup-content:is([data-side=top],[data-side=bottom])){margin:8px 0}
button:where(.maplibregl-popup-close-button){top:0;right:0;width:auto;height:auto;border-radius:0 3px 0 0;font:13.3333px Arial,sans-serif;padding:1px 6px;opacity:1}
` +
// colorScheme 'dark' (the class map-jr-dark on the container). The variables of the application still win.
// (The comments of the CSS are comments of the script, so that the built files do not have them.)
`:where(.map-jr-dark){--map-jr-popup-bg:#2b2b2b;--map-jr-popup-fg:#e6e6e6;--map-jr-popup-ring:0 0 0 1px rgba(255,255,255,.2)}
:where(.map-jr-dark) .map-jr-ctrl-compass :where(path+path){opacity:.6}
:where(.map-jr-dark) :where(.map-jr-ctrl){color:var(--map-control-color,#e6e6e6)}
:where(.map-jr-dark) :where(.map-jr-ctrl-group,.map-jr-ctrl-attrib.map-jr-compact){background:var(--map-control-background,#2b2b2b);box-shadow:0 0 0 1.5px rgba(255,255,255,.15)}
:where(.map-jr-dark) .map-jr-ctrl-group :where(button+button){border-color:rgba(255,255,255,.15)}
@media (hover:hover){:where(.map-jr-dark) .map-jr-ctrl-group :where(button:hover){background-color:rgba(255,255,255,.1)}}
:where(.map-jr-dark) :where(.map-jr-ctrl-attrib){background:var(--map-attribution-background,rgba(30,30,30,.75));color:var(--map-control-color,#ccc)}
:where(.map-jr-dark) :where(.map-jr-ctrl-scale){background:rgba(30,30,30,.75)}
:where(.map-jr-dark) div:where(.map-jr-ctrl-scale){border-color:var(--map-control-color,#ccc)}
:where(.map-jr-dark) :where(.map-jr-unavailable){color:#aaa;background:#1e1e1e}
`;

// The rules that come after all others, also after the look of the main API (src/controls/glass-css.ts). A map of the main API
// has a second style sheet with that look and these rules again, so that they still come last (`styles` of src/page/map.ts).
export const LAST_CSS =
// Touch screens get finger-sized buttons. Kept last so it overrides the sizes above.
`@media (pointer:coarse){.map-jr-ctrl-group :where(button){width:var(--map-control-size,44px);height:var(--map-control-size,44px)}}
@media (forced-colors:active){:where(.map-jr-ctrl-group,.map-jr-ctrl-attrib){border:1px solid CanvasText}div:where(.map-jr-ctrl-scale){border:1px solid CanvasText}div:where(.map-jr-popup-content){border:1px solid CanvasText}.map-jr-ctrl :where(button:focus-visible){outline:2px solid Highlight}}
@media (prefers-contrast:more){:where(.map-jr-ctrl-attrib){background:var(--map-attribution-background,#fff);color:var(--map-control-color,#000)}:where(.map-jr-ctrl-group,.map-jr-ctrl-attrib.map-jr-compact){box-shadow:0 0 0 2px #000}}
`;


/** The smallest width in pixels in which the credits stay beside the controls of the other corner (#5321). */
const NARROW = 150;
/** The longest attribution, in characters, that the control shows (#4068). */
const MAX_ATTRIBUTION = 10_000;
/** Whether the page has had the warning that its policy refused the attribution (once a page: the warning changes no result). */
let refusedOnce = false;
/** Copies provider attribution HTML into an element, keeping only its text and http(s) links. */
export function sanitizeAttribution(html: string, into: HTMLElement) {
    const copy = (from: Node, to: Node) => {
        for (const node of from.childNodes) {
            if (node.nodeType === Node.TEXT_NODE) to.appendChild(document.createTextNode(node.textContent ?? ''));
            else if (node instanceof Element) {
                const href = node.tagName === 'A' ? node.getAttribute('href') : null;
                if (href && /^https?:\/\//i.test(href)) copy(node, to.appendChild(Object.assign(document.createElement('a'), {href, target: '_blank', rel: 'noopener noreferrer'})));
                else copy(node, to);
            }
        }
    };
    // (A Trusted Types policy of the page can refuse the text: the map then shows no attribution, and goes on.)
    let body;
    try { body = new DOMParser().parseFromString(trustedHTML(html), 'text/html').body; } catch {
        if (!refusedOnce) console.warn('[map-jr-gl] E12763 The Trusted Types policy of the page (setTrustedTypesPolicy) refused the attribution, so the map shows none. Let the createHTML of the policy accept the HTML of the attribution of the sources.');
        refusedOnce = true;
        return;
    }
    copy(body, into);
}

/** The credits in the order of MapLibre GL JS: shortest first, without a credit that a longer one contains (#4573). */
export function orderCredits(credits: string[]): string[] {
    const sorted = [...new Set(credits)].sort((a, b) => a.length - b.length);
    return sorted.filter((credit, i) => !sorted.slice(i + 1).some(other => other.includes(credit)));
}

/**
 * The credits that the attribution control shows, before `sanitizeAttribution`: those of the drawn sources and `customAttribution`.
 * One longer than MAX_ATTRIBUTION characters is left out (#4068), because it comes from a style or a TileJSON file, and `long` gets it.
 */
export const shownCredits = (map: Map, o?: AttributionOptions, long?: (credit: string) => void) =>
    orderCredits([...map.getAttributions(), ...[o?.customAttribution ?? []].flat().map(a => a.trim()).filter(Boolean)]).filter(a => a.length <= MAX_ATTRIBUTION || long?.(a));

/**
 * Credits for the map's data. On narrow maps (phones) it collapses to a small "i" button that expands on tap, so the
 * credits stay available without covering the map; `compact` forces either form.
 */
export class AttributionControl implements Control {
    private el?: HTMLElement;
    private update = () => {};
    constructor(private options: AttributionOptions = {}) {}
    getDefaultPosition(): ControlPosition { return 'bottom-right'; }

    onAdd(map: Map) {
        const el = this.el = document.createElement('div'), inner = document.createElement('div');
        el.className = cls(map, 'ctrl', 'ctrl-attrib');
        inner.className = cls(map, 'ctrl-attrib-inner');
        const toggle = Object.assign(document.createElement('button'), {type: 'button', className: cls(map, 'ctrl-attrib-button'), textContent: 'i', title: ui(map, 'AttributionControl.ToggleAttribution', 'Map data credits')});
        toggle.setAttribute('aria-label', ui(map, 'AttributionControl.ToggleAttribution', 'Toggle map data credits'));
        toggle.addEventListener('click', () => { toggle.setAttribute('aria-expanded', String(toggleClass(el, 'compact-show'))); this.update(); });
        el.append(toggle, inner);
        let interacted = false;
        let shown: string | undefined;
        const collapse = () => { interacted = true; toggleClass(el, 'compact-show', false); toggle.setAttribute('aria-expanded', 'false'); this.update(); };
        this.update = () => {
            const html = shownCredits(map, this.options, long => {
                if (this.warned) return;
                this.warned = true; console.warn(`[map-jr-gl] E14068 An attribution of ${long.length} characters is left out, because it is longer than ${MAX_ATTRIBUTION}. Give the source a shorter "attribution".`);
            }).join(' | ');
            // (The update runs on each `idle` and `resize`: the same text is not parsed again.)
            if (html !== shown) { shown = html; inner.replaceChildren(); sanitizeAttribution(html, inner); }
            el.style.display = html ? '' : 'none';
            const compact = this.options.compact ?? map.getContainer().clientWidth <= 640;
            // On small maps the credits start open, as MapLibre shows them, and fold away at the first drag.
            if (compact && !el.classList.contains('map-jr-compact') && !interacted) { toggleClass(el, 'compact-show', true); toggle.setAttribute('aria-expanded', 'true'); }
            toggleClass(el, 'compact', compact);
            // The credits end where the controls of the other corner of the same edge begin: they do not go under them.
            const corner = el.parentElement, c = map.getContainer();
            const other = corner && c.querySelector<HTMLElement>('.' + corner.className.split(' ')[0].replace(/left|right/, side => side === 'left' ? 'right' : 'left'));
            const full = c.clientWidth - 30, room = full - (other?.firstChild ? other.offsetWidth : 0), narrow = room < NARROW;
            el.style.maxWidth = corner ? (narrow ? full : room) + 'px' : '';
            // (With little room left, the open credits take the whole width, and the controls of the other corner go to the other side of them.)
            const edge = /top/.test(corner?.className ?? '') ? 'top' : 'bottom';
            this.back = () => { if (other) other.style[edge] = ''; };
            if (other) other.style[edge] = narrow && html && (!compact || el.classList.contains('map-jr-compact-show')) ? corner!.offsetHeight + 'px' : '';
        };
        map.on('styledata', this.update);
        map.on('resize', this.update);
        map.on('idle', this.update); // (controls that were added since)
        // The open credits of a small map close when the user drags the map, as in MapLibre GL JS (a click does not close them).
        const presses = ['drag'];
        for (const type of presses) map.on(type, collapse);
        this.cleanup = () => { map.off('styledata', this.update); map.off('resize', this.update); map.off('idle', this.update); for (const type of presses) map.off(type, collapse); };
        this.update();
        // (The control is in the page after this function returns: its width is set then.)
        queueMicrotask(this.update);
        return el;
    }
    private warned = false;
    private cleanup = () => {};
    /** Puts the controls of the other corner back at the edge. */
    private back = () => {};
    onRemove() { this.cleanup(); this.back(); this.el?.remove(); }
}
