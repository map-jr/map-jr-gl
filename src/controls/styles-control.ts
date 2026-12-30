// The control that picks the style (`styles()` of `@map-jr/map-jr-gl/controls`, #1504). It is a file of its own, which
// loads only when a map adds the control. Its pictures are drawn by a small second map of the main API, after the map
// of the control is first idle (the decision of #1158), so that the picker usually opens with them.
import type {Map} from '../page/map.ts';
import type {MapDescription, MapInstance, ViewInput} from '../page/host.ts';
import {createMap} from '../page/host.ts';
import {cls, ui, type Control} from './controls.ts';
import {button, group, lowest, removeButtons, svg} from './controls-more.ts';
import type {StylesOptions, StyleEntry} from '../control-specs.ts';
import type {StyleSpecification} from '../compat/compat-types.ts';
import {applySSROverrides} from '../style/style.ts';
import type {LayerJSON} from '../style/resolve.ts';
import {autoDark, styleFor} from '../style/markers.ts';
import {trustedHTML} from '../page/trusted.ts';

declare const __DEV__: boolean;

/** The side of a square picture, in CSS pixels. */
const S = 80;
const CSS = `.map-jr-styles{position:relative}
.map-jr-styles-list{position:absolute;display:flex;flex-direction:column;gap:6px;padding:6px;margin:0;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--map-control-background,#fff);color:inherit;--map-jr-sr:var(--map-control-radius,8px);border-radius:var(--map-jr-sr);box-shadow:0 0 0 1px rgb(0 0 0/.1),0 2px 6px rgb(0 0 0/.12),0 6px 18px rgb(0 0 0/.1);font:12px/1.3 system-ui,sans-serif;z-index:3}
.map-jr-styles-list.map-jr-styles-row{flex-direction:row}
.map-jr-styles-list>*{flex:none}
.map-jr-dark .map-jr-styles-list{background:var(--map-control-background,#2b2b2b)}
.map-jr-styles-list[hidden]{display:none}
.map-jr-styles-list button{display:flex;flex-direction:column;align-items:center;gap:3px;width:${S}px;padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:600;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.map-jr-styles-list .map-jr-styles-pic+span{max-width:100%;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.map-jr-styles-list button[aria-pressed=true] .map-jr-styles-pic::after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;box-shadow:inset 0 0 0 2px var(--map-control-focus,#2f7fd1)}
.map-jr-styles-list button:focus-visible{outline:none}
.map-jr-styles-list button:focus-visible .map-jr-styles-pic{outline:2px solid var(--map-control-focus,#2f7fd1);outline-offset:1px}
@media (hover:hover){.map-jr-styles-list button:hover .map-jr-styles-pic img{filter:brightness(1.08)}}
.map-jr-styles-pic{position:relative;display:block;width:${S}px;height:${S}px;border-radius:max(0px,calc(var(--map-jr-sr) - 6px));overflow:hidden;background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80' fill='none' stroke='%23888' stroke-opacity='.4' stroke-linecap='round'><path stroke-width='4' d='M-4 58C22 48 37 22 84 26'/><path stroke-width='2.5' d='M25-4 37 84M-4 18h38m20 0 4 66'/></svg>") center/cover,color-mix(in oklab,#888 18%,transparent)}
.map-jr-styles-pic img{position:absolute;inset:0;width:100%;height:100%;max-width:none;margin:0;padding:0;border:0;opacity:1;filter:none;transition:none;object-fit:cover}
.map-jr-styles-pic .map-jr-styles-in{animation:map-jr-styles-in .3s ease-out}
@keyframes map-jr-styles-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.map-jr-styles-pic .map-jr-styles-in{animation:none}}
@supports (backdrop-filter:blur(1px)){.map-jr-glass .map-jr-styles-list{--map-jr-sr:var(--map-jr-rr);background:var(--map-control-background,var(--map-jr-bg));box-shadow:var(--map-jr-shadow);backdrop-filter:blur(5px)}}
.map-jr-styles-list button{position:relative}.map-jr-styles-scheme{position:absolute;top:4px;right:4px;z-index:2;display:flex;padding:3px;border-radius:50%;background:rgb(0 0 0/.55);color:#fff}.map-jr-styles-scheme svg{display:block;width:12px;height:12px}
@media (forced-colors:active){.map-jr-styles-list{border:1px solid CanvasText}}`;
/** A URL of the style made absolute against the URL of the style; the braces of a template (`{z}`, `{fontstack}`) stay. */
const abs = (u: unknown, base: string) => typeof u !== 'string' || /^[a-z][a-z\d+.-]*:/i.test(u) ? u : new URL(u, base).href.replace(/%7B/gi, '{').replace(/%7D/gi, '}');
/** How long the map stays idle before the pictures follow a new view, in milliseconds. */
const QUIET = 2000;
/**
 * Whether the pictures of view `a` differ visibly from those of view `b`: the center moved by a quarter of a picture,
 * the zoom by half a level, or the bearing or the pitch by 10 degrees.
 */
function moved(a: ViewInput, b?: ViewInput) {
    if (!b) return true;
    const y = (lat: number) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI);
    const [x0, y0] = a.center as [number, number], [x1, y1] = b.center as [number, number], world = 512 * 2 ** (b.zoom ?? 0);
    return Math.abs((a.zoom ?? 0) - (b.zoom ?? 0)) >= .5 || Math.abs(((a.bearing ?? 0) - (b.bearing ?? 0) + 540) % 360 - 180) >= 10
        || Math.abs((a.pitch ?? 0) - (b.pitch ?? 0)) >= 10 || Math.hypot((x0 - x1) / 360, y(y0) - y(y1)) * world >= S / 4;
}
/** How long a picture may take, its style included; after that the next picture starts. */
const WAIT = 20000;
/** Whether `s` is a style object: `version`, `sources` and `layers`. */
const isStyle = (s: any) => !!s && typeof s === 'object' && 'version' in s && !!s.sources && typeof s.sources === 'object' && Array.isArray(s.layers);
/**
 * The style of a picture (#1507): the style of the URL, loaded with `get` (the request path of the map: its protocols,
 * `transformRequest` and timeout) and with its URLs made absolute; with the overrides of `metadata["map-jr:first-view"]` unless
 * `server` is false (hidden, filter, minzoom, maxzoom, paint and layout, never simplify or minSize); and then `transform`
 * of `preview.style`. A failure is an error whose message is the reason and what to do.
 */
export async function pictureStyle(given: unknown, server: boolean, transform: ((s: StyleSpecification) => StyleSpecification | void) | undefined, get: typeof fetch, signal: AbortSignal): Promise<unknown> {
    if (!server && !transform) return given;
    let s: any = given;
    if (typeof given === 'string') {
        const base = new URL(given, location.href).href;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const res = await Promise.race([get(base, {signal}), new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error(`the style ${given} did not answer in ${WAIT / 1000} s. Check the URL`)), WAIT); signal.addEventListener('abort', () => no(new Error('removed'))); })])
            .catch(e => { throw e instanceof Error && e.message.startsWith('the style') ? e : new Error(`the request for the style ${given} failed (${String(e?.message ?? e).replace(/^\[map-jr-gl\] /, '')}). Check the URL and that the server allows it`); })
            .finally(() => clearTimeout(timer));
        if (!res.ok) throw new Error(`the style ${given} answered HTTP ${res.status}. Check the URL`);
        s = await res.json().catch(() => undefined);
        if (!isStyle(s)) throw new Error(`the answer of ${given} is not a style. Give the URL of a style JSON with "version", "sources" and "layers"`);
        s.sprite = Array.isArray(s.sprite) ? s.sprite.map((x: {url: string}) => ({...x, url: abs(x.url, base)})) : abs(s.sprite, base);
        s.glyphs = abs(s.glyphs, base);
        for (const src of Object.values<any>(s.sources)) { if (typeof src.url === 'string') src.url = abs(src.url, base); if (typeof src.data === 'string') src.data = abs(src.data, base); if (Array.isArray(src.tiles)) src.tiles = src.tiles.map((t: string) => abs(t, base)); }
        for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
    } else s = structuredClone(s);
    if (server && Array.isArray(s?.layers)) s.layers = applySSROverrides(s.layers as LayerJSON[]);
    if (!transform) return s;
    let out: unknown;
    try { out = transform(s) ?? s; } catch (e) { throw new Error(`preview.style threw "${(e as Error)?.message ?? e}". Fix the function, or return the style unchanged`); }
    if (!isStyle(out)) throw new Error(`preview.style returned ${JSON.stringify(out)?.slice(0, 40)}, which is not a style. Change the style in place and return nothing, or return a style object with "version", "sources" and "layers"`);
    return out;
}
const sheets = new WeakMap<Document, CSSStyleSheet>();

/**
 * Adds the style sheet of the control to the root node of the container of the map (the document or a shadow root): a
 * constructed sheet is not subject to `style-src`. The element of the control is still detached here, so the container gives the root (#2512).
 */
function addSheet(container: HTMLElement, nonce?: string | null) {
    const node = container.getRootNode() as Document | ShadowRoot, doc = container.ownerDocument;
    const root = node.nodeType === 9 || (node as ShadowRoot).host ? node : doc;
    if (root.adoptedStyleSheets) try {
        let sheet = sheets.get(doc);
        if (!sheet) { sheet = new doc.defaultView!.CSSStyleSheet(); sheet.replaceSync(CSS); sheets.set(doc, sheet); }
        if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
    } catch { /* a browser without constructable style sheets uses a <style> element */ }
    // A sheet that `style-src` blocked has no `sheet`: a map with another `nonce` replaces it (#2435).
    const old = root.getElementById('map-jr-styles-css') as HTMLStyleElement | null;
    if (old && (old.sheet || !nonce || old.nonce === nonce)) return;
    old?.remove();
    const s = Object.assign(doc.createElement('style'), {id: 'map-jr-styles-css', textContent: CSS});
    if (nonce) s.nonce = nonce;
    ((root as Document).head ?? root).appendChild(s);
}

// (A style that refers to itself has no JSON: it is the same only as itself, #5620.)
const sameStyle = (a: unknown, b: unknown) => { try { return a === b || JSON.stringify(a) === JSON.stringify(b); } catch { return false; } };
/** Whether the description shows the entry: its style, and the terrain and the global state that it sets (#1505). */
const shows = (e: StyleEntry, d: MapDescription) => sameStyle(e.style, d.style) && (e.terrain === undefined || sameStyle(e.terrain, d.terrain))
    && Object.keys(e.globalState ?? {}).every(k => sameStyle(e.globalState![k], d.globalState?.[k]));
/** The number of fields that the entry sets besides `style`: of two entries that the description shows, the one that sets more is current. */
const overrides = (e?: StyleEntry) => e ? +(e.terrain !== undefined) + Object.keys(e.globalState ?? {}).length : -1;
/** An entry has a light and a dark form when its style is `{light, dark}` or when `colorSchemes` is set (#1506). */
const twoForms = (e: StyleEntry) => !!e.colorSchemes || typeof e.style === 'object' && 'light' in e.style && 'dark' in e.style;
type Scheme = 'light' | 'dark';

/**
 * A button that opens a list of styles with a picture of each. A choice applies the style, the terrain and the global
 * state of the entry with one `patch`, so the camera stays, and calls `onStyleChange` with the entry. The pictures are made once the map is first idle, or at the first
 * click if that comes earlier; without `preview`, they show the view of the map and are made again when the map has
 * been idle for a while on a view that differs visibly, and when the list opens on such a view. Each picture is a square with the label below it; an entry without a picture, or whose
 * picture failed, shows a placeholder. The entries form one column, or one row when the column does not fit.
 */
export class StylesControl implements Control {
    private el?: HTMLElement;
    private trigger?: HTMLButtonElement;
    private list?: HTMLElement;
    private items: HTMLButtonElement[] = [];
    /** The entry and the scheme of each button: an entry with two forms has a button for each scheme. */
    private slots: {entry: StyleEntry; scheme?: Scheme}[] = [];
    private urls: string[] = [];
    private drawing?: Promise<void>;
    /** The view of the pictures that were drawn or are being drawn; none after a drawing that stopped early. */
    private drawn?: ViewInput;
    /** The timer of the drawing that follows a new view of the map once the map is quiet. */
    private quiet?: ReturnType<typeof setTimeout>;
    /** The index of the entry of the last choice. */
    private chosen?: StyleEntry;
    /** The values that the application had for the terrain and the names of global state that the entry of the last choice set. */
    private saved: {terrain?: MapDescription['terrain']; state: Record<string, unknown>} = {state: {}};
    private removed = false;
    /** The description has had `'auto'`: a form of the scheme of the system sets `'auto'` again, as in `colorScheme()`. */
    private followed = false;
    /** The hidden map of the picture that is being drawn, and the function that ends the wait for it. */
    private small?: MapInstance;
    private wake = () => {};
    private stops: (() => void)[] = [];
    /** The entries whose picture failed with a warning: each warns once. */
    private warned = new Set<StyleEntry>();
    /** Aborts the request of the style of the picture that is being drawn. */
    private abort?: AbortController;
    /** Warns once for the entry that its picture was not drawn, with the reason and what to do. */
    private fail(entry: StyleEntry, reason: string) {
        if (this.warned.has(entry)) return;
        this.warned.add(entry);
        console.warn(`[map-jr-gl] E1560 styles(): no picture for "${entry.label}": ${reason}.`);
    }
    constructor(private options: StylesOptions, private instance?: () => MapInstance) {}

    onAdd(map: Map) {
        const el = this.el = document.createElement('div'), instance = this.instance?.();
        if (__DEV__) import('../page/mistakes.ts').then(m => { for (const text of m.stylesOptionMistakes(this.options)) console.warn(text); }, () => {});
        el.className = cls(map, 'ctrl') + ' map-jr-styles';
        const g = el.appendChild(group(map));
        const label = ui(map, 'StylesControl.Open', 'Choose a style');
        const t = this.trigger = button(g, 'styles', label, svg('<path d="M9 2 2 5.800 9 9.600l7-3.800zM2 9.200 9 13l7-3.800M2 12.600 9 16.400l7-3.800"/>'), () => this.toggle());
        t.setAttribute('aria-expanded', 'false');
        const list = this.list = el.appendChild(document.createElement('div'));
        list.className = 'map-jr-styles-list';
        list.hidden = true;
        list.setAttribute('role', 'group');
        list.setAttribute('aria-label', label);
        t.setAttribute('aria-controls', list.id = 'map-jr-styles-' + Math.random().toString(36).slice(2));
        const entries = this.options.entries ?? [];
        if (!instance) { console.warn('[map-jr-gl] E1519 styles(): the control works only in the controls of a map of the main API (createMap).'); return el; }
        const p = this.options.preview;
        if (p && (p.center === undefined) !== (p.zoom === undefined)) console.warn(p.center === undefined ? '[map-jr-gl] E11560 styles(): preview has "zoom" without "center", so the pictures show the view of the map. Give both "center" and "zoom", or neither.' : '[map-jr-gl] E21560 styles(): preview has "center" without "zoom", so the pictures show the view of the map. Give both "center" and "zoom", or neither.');
        if (!entries.length) console.warn('[map-jr-gl] E11519 styles(): "entries" is empty. Write styles({entries: [{label: "Streets", style: "https://…/style.json"}, …]}).');
        // Each button shows the label of its entry. The two forms of an entry with a light and a dark form have a
        // sun or a moon on the picture, and their accessible names add the form.
        const add = (entry: StyleEntry, scheme?: Scheme) => {
            const b = list.appendChild(document.createElement('button')), i = this.items.length;
            b.type = 'button';
            const pic = b.appendChild(document.createElement('span'));
            pic.className = 'map-jr-styles-pic';
            b.appendChild(document.createElement('span')).textContent = entry.label;
            if (scheme) {
                b.setAttribute('aria-label', `${entry.label}, ${scheme === 'dark' ? ui(map, 'StylesControl.Dark', 'Dark') : ui(map, 'StylesControl.Light', 'Light')}`);
                const mark = b.appendChild(document.createElement('span'));
                mark.className = 'map-jr-styles-scheme';
                mark.innerHTML = trustedHTML(svg(scheme === 'dark' ? '<path d="M14 10.5A6 6 0 0 1 7.500 4 6 6 0 1 0 14 10.500z"/>' : '<circle cx="9" cy="9" r="3"/><path d="M9 1.500v2m0 11v2M1.500 9h2m11 0h2M3.700 3.700l1.400 1.400m7.800 7.800 1.400 1.400m0-10.600-1.400 1.400m-7.800 7.800-1.400 1.400"/>'));
            }
            b.addEventListener('click', () => this.choose(instance, entry, scheme));
            b.addEventListener('keydown', e => {
                const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : -2;
                if (to > -2) { e.preventDefault(); this.items[(to + this.items.length) % this.items.length]?.focus(); }
            });
            this.items.push(b);
            this.slots.push({entry, scheme});
        };
        for (const entry of entries) {
            if (!twoForms(entry)) add(entry);
            else { add(entry, 'light'); add(entry, 'dark'); }
        }
        addSheet(map.getContainer(), instance.description.nonce);
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); this.close(true); } };
        const outside = (e: PointerEvent) => { if (!list.hidden && !el.contains(e.target as Node)) this.close(false); };
        el.addEventListener('keydown', key);
        // A press on a button of the control keeps the focus where it is. Safari, and Firefox on macOS, do not focus a
        // button that is pressed: the focus would leave the control, and the list would close before the click, which
        // then did not choose the entry, or opened the list again from the button.
        el.addEventListener('mousedown', e => { if ((e.target as Element).closest('button')) e.preventDefault(); });
        // Focus that leaves the control (Tab, or a click elsewhere) closes the list.
        el.addEventListener('focusout', e => { if (!list.hidden && !el.contains(e.relatedTarget as Node | null)) this.close(false); });
        document.addEventListener('pointerdown', outside, true);
        this.stops.push(() => document.removeEventListener('pointerdown', outside, true));
        // The pictures come after the first idle of the map, so that they do not delay it.
        const idle = instance.state.subscribe(s => s.idle, on => { if (on) { idle(); setTimeout(() => this.draw(instance)); } });
        // Without `preview`, the pictures follow the view of the map: once the map has been idle for QUIET
        // milliseconds on a view that differs visibly from the pictures, in a page that is visible.
        const follow = instance.state.subscribe(s => s.idle, on => {
            clearTimeout(this.quiet);
            if (on && !this.fixed()) this.quiet = setTimeout(() => { if (!document.hidden && instance.state.get().idle) this.draw(instance, true); }, QUIET);
        });
        this.stops.push(idle, follow, () => clearTimeout(this.quiet), instance.state.subscribe(s => s.colorScheme, () => { if (!list.hidden) this.pressed(instance); }));
        if (instance.state.get().idle) { idle(); setTimeout(() => this.draw(instance)); }
        return el;
    }

    /** Marks the button of the current style and the current scheme. */
    private pressed(instance: MapInstance) {
        const current = this.current(instance.description), scheme = instance.state.get().colorScheme;
        this.items.forEach((b, i) => { const s = this.slots[i]; b.setAttribute('aria-pressed', String(s.entry === current && (!s.scheme || s.scheme === scheme))); });
    }

    private toggle() { if (this.list!.hidden) this.open(); else this.close(true); }

    private open() {
        const list = this.list!, el = this.el!, instance = this.instance?.();
        if (!instance) return;
        this.pressed(instance);
        // The list opens toward the middle of the map, and fits in its height.
        const box = el.getBoundingClientRect(), map = (el.closest('.map-jr-map') ?? el.parentElement!).getBoundingClientRect();
        const left = box.left + box.width / 2 < map.left + map.width / 2, top = box.top + box.height / 2 < map.top + map.height / 2;
        // The entries form one column that scrolls. When the height has room for fewer than three entries and the
        // map has more room across, they form one row that scrolls instead.
        const high = Math.max(S + 40, top ? map.bottom - box.top - 10 : box.bottom - map.top - 10);
        const wide = Math.max(S + 40, left ? map.right - box.right - 18 : box.left - map.left - 18);
        const at = `${left ? 'left' : 'right'}:calc(100% + 8px);${top ? 'top' : 'bottom'}:0;`;
        list.classList.remove('map-jr-styles-row');
        list.style.cssText = at + `max-height:${high}px`;
        list.hidden = false;
        if (list.scrollHeight > high && high < 3 * (S + 24) && wide > high) {
            list.classList.add('map-jr-styles-row');
            list.style.cssText = at + `max-width:${wide}px`;
        }
        this.trigger!.setAttribute('aria-expanded', 'true');
        (this.items.find(b => b.getAttribute('aria-pressed') === 'true') ?? this.items[0])?.focus();
        this.draw(instance);
    }

    private close(focus: boolean) {
        this.list!.hidden = true;
        this.trigger!.setAttribute('aria-expanded', 'false');
        if (focus) this.trigger!.focus();
    }

    /** The entry that the description shows and that sets the most fields; a tie goes to the last choice. */
    private current(d: MapDescription) {
        let best: StyleEntry | undefined, most = -1;
        for (const e of this.options.entries) { const n = overrides(e) + (e === this.chosen ? .5 : 0); if (shows(e, d) && n > most) { best = e; most = n; } }
        return best;
    }

    /**
     * The terrain and the global state of the application: the description without what the entry of the last choice
     * set, with the values that the application had before. When the description no longer shows that entry, the
     * application has set these fields since, and they are its own.
     */
    private own(d: MapDescription) {
        const e = this.chosen, state: Record<string, unknown> = {...d.globalState};
        let terrain = d.terrain;
        if (e && shows(e, d)) {
            for (const k in e.globalState) if (k in this.saved.state) state[k] = this.saved.state[k]; else delete state[k];
            if (e.terrain !== undefined) terrain = this.saved.terrain;
        }
        return {terrain, state};
    }

    /**
     * Sets the style, the terrain and the global state of the entry in one `patch`, so the camera stays. What the entry
     * before set goes back to the value of the application; the other names of `globalState` stay. `scheme`: the form
     * of an entry with two forms, which sets `colorScheme` too.
     */
    private choose(instance: MapInstance, entry: StyleEntry, scheme?: Scheme) {
        this.close(true);
        // As colorScheme() does: once the description has had 'auto', the scheme that 'auto' gives (the system, or `darkModeSelector`) gives 'auto'.
        const desc = instance.description, d = desc.colorScheme, system: Scheme = autoDark(instance.container, desc.darkModeSelector) ? 'dark' : 'light';
        if (d === 'auto') this.followed = true;
        const want = scheme && (this.followed && scheme === system ? 'auto' : scheme), to = want !== d ? want : undefined;
        const same = this.current(desc) === entry;
        if (same && !to) return;
        const part: Parameters<MapInstance['patch']>[0] = to ? {colorScheme: to} : {};
        if (!same) {
            const {terrain, state} = this.own(desc), saved: Record<string, unknown> = {};
            for (const k in entry.globalState) if (k in state) saved[k] = state[k];
            this.saved = {terrain, state: saved};
            Object.assign(state, entry.globalState);
            this.chosen = entry;
            Object.assign(part, {style: entry.style, terrain: entry.terrain !== undefined ? entry.terrain : terrain, globalState: Object.keys(state).length ? state : undefined});
        }
        instance.patch(part);
        if (!same) this.options.onStyleChange?.(entry);
        if (to) desc.onColorSchemeChange?.(to);
    }

    /** Whether `preview` gives the view of the pictures. */
    private fixed() { const p = this.options.preview; return !!p?.center && p.zoom !== undefined; }

    /**
     * The view of the pictures: `preview`, or the view of the map with the zoom lowered so that a picture shows the area
     * of the shorter side of the map (#2822), but not below the minimum zoom of the map. The check for a new drawing
     * compares views of this kind, so the picture zoom is compared with the picture zoom.
     */
    private view(instance: MapInstance): ViewInput {
        const p = this.options.preview, v = instance.state.get().view;
        if (this.fixed()) return {center: p!.center!, zoom: p!.zoom};
        const map = (instance as unknown as {_map: Map})._map, c = map.getContainer(), side = Math.min(c.clientWidth, c.clientHeight);
        const zoom = side > S ? Math.min(v.zoom, Math.max(v.zoom - Math.log2(side / S), lowest(map))) : v.zoom;
        return {center: v.center, zoom, bearing: v.bearing, pitch: v.pitch};
    }

    /**
     * Draws the pictures one after the other with one hidden map, unless they show the view already. `quiet`: the
     * drawing follows a new view while the map is idle, and it stops when the map moves.
     */
    private draw(instance: MapInstance, quiet = false): Promise<void> {
        const view = this.view(instance);
        if (this.drawing || this.removed || !this.slots.length || this.drawn && (this.fixed() || !moved(view, this.drawn))) return this.drawing ?? Promise.resolve();
        this.drawn = view;
        const again = !!this.urls.length, list = this.list!;
        // (A drawing again stops when the list closes, unless it follows the quiet map; the quiet drawing stops when
        // the map moves. The next opening or the next quiet idle draws the pictures that are left.)
        const stop = () => again && (quiet ? !instance.state.get().idle : !!list.hidden);
        return this.drawing = this.paint(instance, view, stop).finally(() => {
            this.drawing = undefined;
            if (!list.hidden) this.draw(instance); // the view changed while the list was open
        });
    }

    /** `stop`: whether the drawing stops before the next picture. */
    private async paint(instance: MapInstance, view: ViewInput, stop: () => boolean) {
        const box = document.body.appendChild(document.createElement('div'));
        box.style.cssText = `position:fixed;left:-${S * 4}px;top:0;width:${S}px;height:${S}px;pointer-events:none`;
        box.setAttribute('aria-hidden', 'true');
        const slots = this.slots, own = this.own(instance.description);
        let failed = false;
        // An error before the style has loaded (a failed request, an answer that is not a style) ends the picture at
        // once; an error of a tile after that does not.
        // (The control takes the errors of the hidden map, so it warns itself.)
        let slot = slots[0];
        const onError = (e: Error) => { if (!(this.small as unknown as {_map?: Map} | undefined)?._map?.isStyleLoaded()) { failed = true; this.fail(slot.entry, `${e?.message?.replace(/^\[map-jr-gl\] /, '').replace(/\.$/, '') ?? 'the style did not load'}`); this.wake(); } };
        const get = (instance as unknown as {_map: Map})._map._fetch('Style');
        const base: MapDescription = {style: slots[0].entry.style, initialView: view, interactive: false, attribution: false, colorScheme: instance.state.get().colorScheme, transformRequest: instance.description.transformRequest, onError};
        try {
            for (let i = 0; i < slots.length && !this.removed; i++) {
                if (stop()) { this.drawn = undefined; break; }
                failed = false;
                slot = slots[i];
                // (The picture shows the terrain and the global state that the entry sets, over the global state of the application.)
                const {style, terrain, globalState} = slots[i].entry, state = {...own.state, ...globalState}, scheme = slots[i].scheme ?? base.colorScheme;
                const p = this.options.preview, transform = p?.style;
                let given: unknown;
                try {
                    given = await pictureStyle(styleFor(style, scheme === 'dark' || scheme === 'auto' && !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches),
                        p?.firstView ?? true, transform && (s => transform(s, slots[i].entry)), get, (this.abort = new AbortController()).signal);
                } catch (e) { if (!this.removed) this.fail(slots[i].entry, (e as Error).message); continue; }
                if (this.removed) break;
                const spec: MapDescription = {...base, style: given as MapDescription['style'], colorScheme: scheme};
                if (terrain !== undefined) spec.terrain = terrain;
                if (Object.keys(state).length) spec.globalState = state;
                // (A new map for each picture: after `update`, an `idle` of the old style can come before the error of
                // a new style that does not load, and the picture would show the old style.)
                this.small?.destroy();
                const m = this.small = createMap(box, spec);
                await new Promise<void>(resolve => {
                    const timer = setTimeout(this.wake = () => { clearTimeout(timer); stop(); resolve(); }, WAIT);
                    const stop = m.state.subscribe(s => s.idle, on => { if (on) this.wake(); });
                });
                if (this.removed) break;
                const blob = failed || !m.state.get().idle ? null : await m.toBlob({type: 'image/webp', quality: .8}).catch(() => null);
                if (this.removed) break;
                if (blob) this.show(i, blob);
            }
        } finally {
            this.small?.destroy();
            this.small = undefined;
            this.wake = () => {};
            box.remove();
        }
    }

    private show(i: number, blob: Blob) {
        // The new picture fades in over the old one (CSS), which goes once the fade is over.
        const frame = this.items[i]?.firstElementChild;
        if (!frame) return;
        const img = document.createElement('img'), old = [...frame.children];
        img.alt = '';
        // (The class of the fade goes after it ran, so that the next opening of the list does not run it again.)
        img.className = 'map-jr-styles-in';
        for (const e of ['animationend', 'animationcancel']) img.addEventListener(e, () => img.removeAttribute('class'));
        img.width = img.height = S;
        const was = this.urls[i];
        img.src = this.urls[i] = URL.createObjectURL(blob);
        frame.appendChild(img);
        setTimeout(() => { for (const o of old) o.remove(); if (was) URL.revokeObjectURL(was); }, 400);
    }

    onRemove() {
        this.removed = true;
        this.abort?.abort();
        this.wake();
        this.small?.destroy();
        for (const stop of this.stops) stop();
        for (const url of this.urls) if (url) URL.revokeObjectURL(url);
        removeButtons(this.el);
    }
}
