// The controls of the first view from the server (`renderFirstView`, `renderElement`, the `ssr` of the Vue component): static
// markup that has the classes and the structure that the controls of controls.ts and controls-more.ts create in the browser
// (in a map of the main API, which sets `map-jr-glass`), and the style sheet of the controls. This file belongs to the
// server entry only, so the page script does not carry it. test/unit/server-controls.test.ts and test/element.mjs check that
// the markup and the look stay the same as those of the controls.
import {CONTROL_CSS, LAST_CSS, cls, orderCredits, type ControlPosition} from '../controls/controls.ts';
import {GLASS_CSS} from '../controls/glass-css.ts';
import type {AttributionOptions, ColorScheme, ControlSpec} from '../page/host.ts';
import {cleanCredits} from './svg.ts';
import {EARTH_CIRCUMFERENCE} from '../geo/geo.ts';

/** What the markup of the first view needs to know about the map. `lat`, `zoom` and `bearing` are those of the view that the SVG shows. */
export interface FirstViewControls {
    controls: readonly ControlSpec[];
    lat: number; zoom: number; bearing: number;
    /** The pitch and the roll of the view in degrees: the compass shows them as the live control does (`visualizePitch`, `visualizeRoll`). */
    pitch?: number; roll?: number;
    colorScheme: ColorScheme;
    locale?: Record<string, string> | null;
    nonce?: string | null;
    minZoom?: number | null; maxZoom?: number | null;
    projection?: {type?: unknown} | null;
    terrain?: boolean;
    /** The credits as HTML, from the sources or from the options. `false` leaves out the attribution. */
    credits: string[] | false;
    attribution?: AttributionOptions | null;
    /** `darkModeSelector` of the options of the first view: with `colorScheme: 'auto'`, it takes the place of the media query in the rules of the dark scheme. */
    darkModeSelector?: string | null;
}

const esc = (t: unknown) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const name = (n: number | string) => String(n).replace(/\W/g, '_');
const icon = (path: string, extra = '') => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" ${extra}>${path}</svg>`;
const ICONS: Record<string, string> = {
    'zoom-in': icon('<path d="M9 4v10M4 9h10"/>'),
    'zoom-out': icon('<path d="M4 9h10"/>'),
    fullscreen: icon('<path d="M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4"/>'),
    terrain: icon('<path d="M1.500 14.500l5-8 3 4.500 2-3 5 6.500z"/>'),
    globe: icon('<circle cx="9" cy="9" r="6.500"/><ellipse cx="9" cy="9" rx="2.750" ry="6.500"/><path d="M2.500 9h13"/>'),
    styles: icon('<path d="M9 2 2 5.800 9 9.600l7-3.800zM2 9.200 9 13l7-3.800M2 12.600 9 16.400l7-3.800"/>'),
    geolocate: icon('<circle cx="9" cy="9" r="4"/><path d="M9 1.500v3M9 13.500v3M1.500 9h3M13.500 9h3"/>'),
};
const SUN = icon('<circle cx="9" cy="9" r="3.200"/><path d="M9 1.800v1.200M9 15v1.200M1.800 9H3M15 9h1.200M3.900 3.900l.850.850M13.250 13.250l.850.850M3.900 14.100l.850-.850M13.250 4.750l.850-.850"/>');
const MOON = icon('<path d="M15 10.800A6.300 6.300 0 1 1 7.200 3a5 5 0 0 0 7.800 7.800z"/>');
const CORNERS: ControlPosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const UNITS: Record<string, string> = {Meters: 'm', Kilometers: 'km', Feet: 'ft', Miles: 'mi', NauticalMiles: 'nm'};

/** The compass of the main API (`NavigationControl`: a dial with ticks), with the letter of the direction that the view faces. */
function compass(bearing: number, turn: string): string {
    let ticks = '', light = '';
    for (let a = 30; a < 360; a += 30) {
        const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), major = !(a % 90), r = major ? 6.6 : 8, at = (k: number) => `${+(12 + s * k).toFixed(2)} ${+(12 + c * k).toFixed(2)}`;
        if (major) ticks += `M${at(r)}L${at(10.4)}`; else light += `M${at(r)}L${at(10.4)}`;
    }
    return `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><g class="map-jr-ssr-g map-jr-ssr-r${turn}"><path d="${light}" stroke-width="1.1" opacity=".45"/><path d="${ticks}" stroke-width="1.2"/><path d="M12 .9l1.9 4.3h-3.8z" stroke="none"/></g><text x="12" y="12" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="600" font-family="system-ui,sans-serif" stroke="none">${'NESW'[Math.round((bearing + 360) / 90) % 4]}</text></svg>`;
}

/** A name made from a text (FNV-1a in base 36): two maps on one page share an attribute named this way only when their texts are equal. */
export function textKey(text: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(36);
}

/**
 * With `darkModeSelector`, the controls and the credits of the first view carry the attribute `data-map-jr-dark`, whose value is made
 * from the selector, and the rules of their dark scheme select `:is(<selector>) [data-map-jr-dark="…"]`, so that two maps with other
 * selectors on one page do not take each other's rules (#3205). `attr` goes into the markup, `at` selects the element inside an
 * element that matches the selector, and `out` selects it outside one.
 */
export function darkScope(selector: string): {attr: string; at: string; out: string} {
    const s = selector.trim(), key = textKey(s);
    return {attr: ` data-map-jr-dark="${key}"`, at: `:is(${s}) [data-map-jr-dark="${key}"]`, out: `[data-map-jr-dark="${key}"]:not(:is(${s}) *)`};
}

// The style sheet of the controls without comments and empty lines. For `colorScheme: 'auto'`, each rule of the class
// `map-jr-dark` gets a copy for the class `map-jr-auto` inside `@media (prefers-color-scheme:dark)`, because a style sheet
// cannot set a class from the media query as the map in the browser does. With `darkModeSelector`, the copy selects the layer
// inside an element that matches the selector (`at` of `darkScope`), and it is made for each call, because it holds the selector.
// Each first view repeats the sheet, and the rules of the controls have no specificity (`:where()`), so the light rules of a later first
// view would win over the dark rules of an earlier one by their order. Every rule is therefore scoped to the layer of its own first
// view by a class `map-jr-k<key>`, whose key is made from the scheme and the selector: two sheets with other rules never match the same
// element (#3231). The root of every rule is also `div:where(…)` (the layer is a `div`): the style sheet of the live map, which loads while the
// first view shows and comes after it, has the same rules with no specificity, so without the `div` its light rules would win over the
// dark rules of a first view of `colorScheme: 'auto'` (#3707). A rule of the page with one class still wins.
const DARK_LINE = /^(@media \(hover:hover\)\{)?(div)?:where\(\.map-jr-dark[.)]/;
let base: string[] | undefined;
function sheets(auto: boolean, key: string, at?: string): string {
    base ??= (CONTROL_CSS + GLASS_CSS + LAST_CSS).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.trim()).filter(Boolean);
    const k = `.map-jr-k${key}`, d = 'div:where(';
    let glass = false;
    const lines = base.map(line => {
        // (The glass rule spans lines, from its `@supports` to `}}`: its nested rules are inside the layer already, so only its root gets the class.)
        if (line.startsWith('@supports (backdrop-filter')) glass = true;
        if (glass) { if (line === '}}') glass = false; return line.replace(':where(.map-jr-glass)', () => `${d}.map-jr-glass${k})`); }
        // (The rule of `.map-jr-map` is for the layer itself, which a rule nested in its class would not match.)
        if (line.startsWith(':where(.map-jr-map){')) return line.replace(':where(.map-jr-map', () => `${d}.map-jr-map${k}`);
        return DARK_LINE.test(line) ? line.replaceAll(':where(.map-jr-dark)', () => `${d}.map-jr-dark${k})`) : `${d}${k}){${line}}`;
    });
    if (!auto) return lines.join('\n');
    // (The replacement is a function: a selector such as `[class$='dark']` has a `$` that a replacement string reads as a pattern.)
    // (A nested rule `&.map-jr-dark` becomes `:is(<selector>) &[data-map-jr-dark="…"]`: the `&` goes before the last `[`, which is
    // the attribute, since the selector can have a ` [` of its own.)
    const copy = (rule: string, from: string, to?: string) => to ? rule.replaceAll(from, () => to) : `@media (prefers-color-scheme:dark){${rule.replaceAll('.map-jr-dark', '.map-jr-auto')}}`;
    return lines.map(line => DARK_LINE.test(line) ? `${line}\n${copy(line, '.map-jr-dark', at)}`
        : line.replace(/&\.map-jr-dark\{[^}]*\}/, m => m + copy(m, '&.map-jr-dark', at && at.replace(/ \[(?=[^[]*$)/, ' &[')))).join('\n');
}

/** The style sheet and the layer of controls for the first view: both carry `data-map-jr-ssr`, so the map removes them when it takes over. */
export function controlsMarkup(o: FirstViewControls): string {
    const {css, markup} = controlsParts(o);
    return `<style data-map-jr-ssr=""${o.nonce ? ` nonce="${esc(o.nonce)}"` : ''}>${css}</style>${markup}`;
}

/** The rules of the style sheet of the controls, and the layer of controls, for a first view that returns its CSS apart from its markup. */
export function controlsParts(o: FirstViewControls): {css: string; markup: string} {
    const auto = o.colorScheme === 'auto', scope = auto && o.darkModeSelector ? darkScope(o.darkModeSelector) : undefined;
    const ui = (key: string, text: string) => esc(typeof o.locale?.[key] === 'string' ? o.locale[key] : text);
    const group = (inner: string) => `<div class="${cls(null, 'ctrl', 'ctrl-group')}">${inner}</div>`;
    const button = (kind: string, label: string, body: string, attrs = '', klass = cls(null, 'ctrl-' + kind)) => `<button class="${klass}" type="button" title="${label}" aria-label="${label}"${attrs}><span class="${cls(null, 'ctrl-icon')}">${body}</span></button>`;
    const rules: string[] = [], rule = (r: string) => { if (!rules.includes(r)) rules.push(r); };
    const corners: Record<string, string[]> = {};
    const maxZoom = o.maxZoom ?? 22, minZoom = o.minZoom ?? -2;
    const view = Number.isFinite(o.bearing) ? o.bearing : 0;
    for (const spec of o.controls) {
        // (The key of a control is its function name and its options as JSON: see control-specs.ts. A control from `custom()` has no static markup.)
        if (typeof spec?.key !== 'string') { console.warn('[map-jr-gl] E3241 first view: an item of "controls" has no "key", so the first view leaves it out. Build each item with a function such as navigation() or custom().'); continue; }
        const m = /^([a-zA-Z]+)(.*)$/s.exec(spec.key);
        if (!m || spec.key.startsWith('custom:')) continue;
        let options: Record<string, any> = {};
        try { options = JSON.parse(m[2] || '{}') ?? {}; } catch { /* a key that is not ours has no options */ }
        let html = '';
        if (m[1] === 'navigation') {
            if (options.showZoom !== false) html += group(
                button('zoom-in', ui('NavigationControl.ZoomIn', 'Zoom in'), ICONS['zoom-in'], o.zoom >= maxZoom ? ' disabled' : '') +
                button('zoom-out', ui('NavigationControl.ZoomOut', 'Zoom out'), ICONS['zoom-out'], o.zoom <= minZoom ? ' disabled' : ''));
            if (options.showCompass !== false) {
                // (The same transform as the live control gives the dial (`NavigationControl`), also at bearing 0: it changes how the browser draws the ticks.)
                const roll = options.visualizeRoll !== false && o.roll || 0, pitch = options.visualizePitch ? o.pitch || 0 : 0;
                const turn = pitch && roll ? `rotate(${-roll}deg) rotateX(${pitch}deg) rotate(${-view}deg)` : `rotateX(${pitch}deg) rotate(${-view - roll || 0}deg)`, key = name(pitch || roll ? turn : view);
                rule(`.map-jr-ssr-r${key}{transform:${turn}}`);
                html += group(button('compass', ui('NavigationControl.ResetBearing', 'Reset bearing to north'), compass(view, key)));
            }
            html = `<div class="${cls(null, 'ctrl')} map-jr-ssr-nav">${html}</div>`;
        } else if (m[1] === 'scale') {
            // The bar, as ScaleControl computes it: the largest 1, 2, 3 or 5 times a power of ten that fits in `maxWidth`.
            const mpp = EARTH_CIRCUMFERENCE * Math.cos(o.lat * Math.PI / 180) / (512 * 2 ** o.zoom), system = options.unit ?? 'metric';
            let max = mpp * (options.maxWidth ?? 100), unit = 'Meters', per = 1;
            if (system === 'imperial') { max *= 3.28084; unit = 'Feet'; per = 1 / 3.28084; if (max > 5280) { max /= 5280; unit = 'Miles'; per = 1609.344; } } else if (system === 'nautical') { max /= 1852; unit = 'NauticalMiles'; per = 1852; } else if (max >= 1000) { max /= 1000; unit = 'Kilometers'; per = 1000; }
            const pow = 10 ** Math.floor(Math.log10(max)), lead = max / pow, nice = (lead >= 5 ? 5 : lead >= 3 ? 3 : lead >= 2 ? 2 : 1) * pow, width = nice * per / mpp + 'px';
            if (Number.isFinite(nice * per / mpp)) {
                rule(`.map-jr-ssr-s${name(width)}{width:${width};--map-jr-scale:${width}}`);
                html = `<div class="${cls(null, 'ctrl', 'ctrl-scale')} map-jr-ssr-s${name(width)}">${nice >= 1 ? nice : +nice.toPrecision(1)}\u00a0${ui('ScaleControl.' + unit, UNITS[unit])}</div>`;
            }
        } else if (m[1] === 'fullscreen') {
            html = group(button('fullscreen', ui('FullscreenControl.Enter', 'Enter fullscreen'), ICONS.fullscreen, ' aria-pressed="false"'));
        } else if (m[1] === 'terrain') {
            html = group(button('terrain', ui(o.terrain ? 'TerrainControl.Disable' : 'TerrainControl.Enable', o.terrain ? 'Disable terrain' : 'Enable terrain'), ICONS.terrain));
        } else if (m[1] === 'globe') {
            const on = o.projection?.type === 'globe';
            html = group(button('globe', ui(on ? 'GlobeControl.Disable' : 'GlobeControl.Enable', on ? 'Disable globe' : 'Enable globe'), ICONS.globe, ` aria-pressed="${on}"`, cls(null, on ? 'ctrl-globe-enabled' : 'ctrl-globe')));
        } else if (m[1] === 'geolocate') {
            html = group(button('geolocate', ui('GeolocateControl.FindMyLocation', 'Find my location'), ICONS.geolocate, options.trackUserLocation ? ' aria-pressed="false"' : ''));
        } else if (m[1] === 'styles') {
            // The closed button of `styles()`: the list of styles opens only in the map, which keeps the button where it is.
            html = `<div class="${cls(null, 'ctrl')} map-jr-styles">${group(button('styles', ui('StylesControl.Open', 'Choose a style'), ICONS.styles, ' aria-expanded="false"'))}</div>`;
        } else if (m[1] === 'colorScheme') {
            // `'auto'` has both icons: the style sheet shows the one that the scheme of the browser, or `darkModeSelector`, selects.
            const dark = o.colorScheme === 'dark', both = o.colorScheme === 'auto';
            html = group(button('color-scheme', ui(dark ? 'ColorSchemeControl.Light' : 'ColorSchemeControl.Dark', dark ? 'Use light colors' : 'Use dark colors'),
                both ? SUN.replace('<svg ', '<svg class="map-jr-ssr-sun" ') + MOON.replace('<svg ', '<svg class="map-jr-ssr-moon" ') : dark ? MOON : SUN));
        }
        if (!html) continue;
        const position = spec.position ?? (m[1] === 'scale' ? 'bottom-left' : 'top-right');
        if (CORNERS.includes(position)) (corners[position] ??= []).push(html);
    }
    // The credits are the lowest control of the bottom right corner (the map prepends them there). On a map of 640 pixels or less the map
    // folds them to a button that starts open (AttributionControl). The server does not know the width of the element, so without
    // `compact` it writes both forms, and a container query on the layer shows the one that the map shows at that width (#3646).
    const credits = o.credits ? orderCredits([...o.credits, ...[o.attribution?.customAttribution ?? []].flat().map(a => a.trim()).filter(Boolean)]).map(cleanCredits).filter(Boolean).join(' | ') : '';
    if (credits) {
        const forced = o.attribution?.compact, inner = credits.replace(/<a href="([^"]*)">/g, '<a href="$1" target="_blank" rel="noopener noreferrer">');
        const form = (compact: boolean, mark = '') => `<div class="${cls(null, 'ctrl', 'ctrl-attrib')}${compact ? ' ' + cls(null, 'compact', 'compact-show') : ''}${mark}"><button class="${cls(null, 'ctrl-attrib-button')}" type="button" title="${ui('AttributionControl.ToggleAttribution', 'Map data credits')}" aria-label="${ui('AttributionControl.ToggleAttribution', 'Toggle map data credits')}"${compact ? ' aria-expanded="true"' : ''}>i</button><div class="${cls(null, 'ctrl-attrib-inner')}">${inner}</div></div>`;
        (corners['bottom-right'] ??= []).unshift(forced !== undefined ? form(forced) : form(false, ' map-jr-ssr-w') + form(true, ' map-jr-ssr-n'));
        // (The map folds them when `clientWidth`, the width rounded to a whole pixel, is 640 or less, so the query ends at 640.5. Both forms have the
        // classes of the map, whose style sheet styles them too once the map starts. The rule `:has(.map-jr-compact)` of glass-css.ts, which
        // lifts the scale beside folded credits, also sees the hidden folded form, so a wider layer puts the scale back.)
        // The map ends the credits 30 pixels, their margins included, before the controls of the bottom left corner. The server does not know the
        // width of those controls, so the two corners are in one row, in which the credits take the space that is left. The row runs from left to right also
        // on a page that is written from right to left. When less than 150 pixels are left, the credits go below the controls, as in the map (`NARROW` of controls.ts).
        rule('.map-jr-ssr-row{position:absolute;inset:auto 0 0;z-index:2;display:flex;flex-wrap:wrap;align-items:flex-end;direction:ltr}.map-jr-ssr-row :dir(rtl){direction:rtl}.map-jr-ssr-row>.map-jr-ctrl-bottom-left{position:static;flex:none}.map-jr-ssr-row>.map-jr-ctrl-bottom-right{position:static;flex:1 1 180px;min-width:0;direction:ltr}.map-jr-ssr-row .map-jr-ctrl-attrib{margin-left:20px}.map-jr-ssr-row .map-jr-compact{margin-left:10px}');
        if (forced === undefined) rule('.map-jr-ssr-n{display:none}@container (width<640.5px){.map-jr-ssr-n{display:flex}.map-jr-ssr-w{display:none}}@container (width>=640.5px){@supports (backdrop-filter:blur(1px)){.map-jr-ssr-layer .map-jr-ctrl-scale{margin-bottom:-10px;border-radius:calc(var(--map-jr-rr)/2) calc(var(--map-jr-rr)/2) 0 0}}}');
    }
    const own = ['.map-jr-ssr-layer{position:absolute;inset:0;pointer-events:none;container-type:inline-size}', '.map-jr-ssr-nav{display:flex;flex-direction:column;gap:10px;align-items:center}', '.map-jr-ssr-g{transform-origin:12px 12px}',
        // The controls of the map are in the same places, under the first view, from the start of the map: they stay out of sight until the map removes the first view.
        '[data-map-jr-ssr]~:is(.map-jr-ctrl-top-left,.map-jr-ctrl-top-right,.map-jr-ctrl-bottom-left,.map-jr-ctrl-bottom-right){visibility:hidden}',
        ...!auto ? [] : scope ? [`${scope.at} .map-jr-ssr-sun,${scope.out} .map-jr-ssr-moon{display:none}`] : ['@media (prefers-color-scheme:dark){.map-jr-auto .map-jr-ssr-sun{display:none}}', '@media (prefers-color-scheme:light){.map-jr-auto .map-jr-ssr-moon{display:none}}'], ...rules];
    // (With a selector the layer has no class `map-jr-auto`, which the rules of the media query of another first view on the page select.)
    const key = textKey(`${o.colorScheme}${scope?.at ?? ''}`);
    const scheme = o.colorScheme === 'dark' ? ' map-jr-dark' : auto && !scope ? ' map-jr-auto' : '';
    const corner = (at: string) => CORNERS.filter(c => corners[c] && c.startsWith(at)).map(c => `<div class="${cls(null, 'ctrl-' + c)}">${corners[c].join('')}</div>`).join('');
    const layer = corner('top') + (credits ? `<div class="map-jr-ssr-row">${corner('bottom')}</div>` : corner('bottom'));
    return {css: `${sheets(auto, key, scope?.at)}\n${own.join('\n')}`, markup: `<div data-map-jr-ssr=""${scope?.attr ?? ''} class="map-jr-map map-jr-glass${scheme} map-jr-k${key} map-jr-ssr-layer">${layer}</div>`};
}
