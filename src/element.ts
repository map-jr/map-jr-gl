/**
 * The custom element `<map-jr>`: `import '@map-jr/map-jr-gl/element'` defines it, and the entry exports its class
 * `MapJrElement` to define it under another name.
 *
 * ```html
 * <script type="module" src="https://unpkg.com/@map-jr/map-jr-gl/dist/element.js"></script>
 * <map-jr map-style="https://styles.map-jr.org/1/elevation-zero.json" center="13.4,52.52" zoom="11" style="height:400px"></map-jr>
 * ```
 * A boolean attribute is on when it is there, whatever its value, as in HTML; a field that is on by default has an
 * attribute named `no-` and the field (`no-interactive`). The attributes and the properties of the element form one description. The element is the container of the map,
 * and the map applies changes before the next frame. The events are `CustomEvent`s named `map-` and the name of the
 * event of the Vue component, for example `map-click`. Each one bubbles, and the element dispatches it whenever the
 * map fires it, so a listener on the document receives it too, whenever it was added.
 */
import {whenVisible} from './page/visible.ts';
import {makeMap, watchHover, type FeatureDrag, type MapDescription, type MapEvents, type MapInstance, type MapPointer, type View} from './page/host.ts';
import {logError} from './page/map.ts';
import {ATTRIBUTES, VIEW_FIELDS, attributeOf, readAttribute, type AttributeKind} from './page/element-attributes.ts';
import {FORWARDED, type Forwarded} from './page/map-events.ts';
import {holders, MapJrMarkerElement, MapJrPopupElement, send, takeOver} from './element-overlays.ts';
declare const __DEV__: boolean;

/**
 * The fields of the description that are properties of the element, by the name of the property: `style` is
 * `mapStyle`. `nonce` is the property of every HTML element, and the callbacks are events (`onClick` is `map-click`).
 */
const PROPERTIES = ['mapStyle', 'sources', 'layers', 'terrain', 'sky', 'light', 'transition', 'fonts', 'initialView', 'view', 'data', 'images', 'sprite', 'controls', 'plugins', 'projection', 'globalState', 'interactiveLayers', 'hoverState', 'animations', 'follow',
    'minZoom', 'maxZoom', 'maxPitch', 'renderWorldCopies', 'loadingGrid', 'scaleFactor', 'centerElevation', 'maxBounds', 'cursor', 'cooperativeGestures', 'colorScheme', 'darkModeSelector', 'locale', 'padding', 'transformRequest', 'renderer', 'fontFamily', 'interactive', 'antialias', 'attribution', 'hash'] as const;
type Field = Exclude<keyof MapDescription, 'style' | 'nonce' | 'onViewChange' | 'onClick' | 'onFeatureDrag' | 'onError' | 'onColorSchemeChange' | 'onFollowEnd'> | 'mapStyle';
// (The type check fails here when the description gets a field that the list does not have.)
true satisfies (Field extends typeof PROPERTIES[number] ? true : false);
// (A homomorphic mapped type keeps the TSDoc of each field of the description.)
type Properties = {-readonly [K in keyof Pick<MapDescription, Exclude<Field, 'mapStyle'>>]?: MapDescription[K]} & StyleProperty;
interface StyleProperty {
    /**
     * The `style` of the description: the URL of a style, a style object, or `{light, dark}`. The attribute `map-style` takes a URL.
     * A new value after the map exists changes the style of the map, as `update` does.
     */
    mapStyle?: MapDescription['style'];
    /**
     * Whether the map starts when the element comes into the viewport, not when it is in the page. The attribute `start-on-visible`
     * sets it. It is read when the map would start: a change after the map exists has no effect.
     * @default false
     */
    startOnVisible?: boolean;
}

// (On a server there is no `HTMLElement`: the entry can be imported there, and it defines nothing.)
const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;

export class MapJrElement extends Base {
    static observedAttributes = Object.keys(ATTRIBUTES).map(attributeOf);
    private props: Properties = {};
    private made: MapInstance | null = null;
    private stops: (() => void)[] = [];
    private moved = new Set<string>();
    private queued = false;
    private firstProp: unknown;
    private first: MapDescription['initialView'];
    private warned = new Set<string>();
    private waiting: (() => void) | undefined;
    private seen = false;

    static {
        // (`startOnVisible` is the attribute `start-on-visible`.)
        Object.defineProperty(this.prototype, 'startOnVisible', {
            get(this: MapJrElement) { return this.hasAttribute('start-on-visible'); },
            set(this: MapJrElement, on) { this.toggleAttribute('start-on-visible', !!on); },
        });
        for (const k of PROPERTIES) Object.defineProperty(this.prototype, k, {
            get(this: MapJrElement) { return this.props[k]; },
            set(this: MapJrElement, v) { this.props[k] = v; this.changed(); },
        });
    }

    constructor() {
        super();
        takeOver(this, PROPERTIES);
    }

    /** The map (`MapInstance`), from the microtask after the element is in the page with a style until it is removed, or else `null`. */
    get map(): MapInstance | null { return this.made; }
    /** The state of the map as a store (`map.state`), or `null` while there is no map. */
    get state(): MapInstance['state'] | null { return this.made?.state ?? null; }

    connectedCallback() { display(this.getRootNode() as Document | ShadowRoot); this.changed(); }
    // (Removed and put back in one task, as a move with `insertBefore` does, the element keeps its map: the map goes
    // only when the element is still out of the page in the microtask after.)
    disconnectedCallback() { this.changed(); }
    // (A move with `moveBefore` keeps the map, and calls neither of the two above.)
    connectedMoveCallback() {}
    attributeChangedCallback(name: string, before: string | null, after: string | null) {
        // (A view attribute that gets the value that it has moves the map back there: the attributes do not follow the user, #5321.)
        const view = VIEW_FIELDS.includes(name);
        if (before === after && !view) return;
        if (this.made && view) this.moved.add(name);
        this.changed();
    }

    /** One `update` for the changes of this task, one microtask later. */
    private changed() {
        if (this.queued) return;
        this.queued = true;
        queueMicrotask(() => { this.queued = false; this.flush(); });
    }

    private flush() {
        if (!this.isConnected) { this.end(); return; }
        const spec = this.description();
        const map = this.made;
        if (!spec.style) {
            // (A page script can set `mapStyle` a moment later. A map that exists keeps the style that it has.)
            if (__DEV__) map ? this.warn(20826) : setTimeout(() => { if (this.isConnected && !this.made && !this.description().style) this.warn(10826); }, 1000);
            return;
        }
        if (!map) {
            if (this.hasAttribute('start-on-visible') && !this.seen) { this.waiting ??= whenVisible(this, () => { this.waiting = undefined; this.seen = true; this.flush(); }); return; }
            return this.start(spec);
        }
        // (`initialView` is read when the map is made: the view attributes that change move the map instead.)
        if (this.props.initialView === this.firstProp) spec.initialView = this.first;
        map.update(spec);
        if (this.moved.size) {
            const view = this.viewOfAttributes();
            map.moveTo(Object.fromEntries([...this.moved].filter(k => k in view).map(k => [k, view[k as 'zoom']])));
            this.moved.clear();
        }
    }

    private start(spec: MapDescription) {
        holders.add(this);
        this.hideFallback();
        const map = this.made = makeMap(this, spec, '<map-jr>');
        this.first = spec.initialView;
        this.firstProp = this.props.initialView;
        this.moved.clear();
        this.stops = [
            map.state.subscribe(s => s.loaded, v => { if (v) this.emit('load', map); }),
            map.state.subscribe(s => s.idle, v => { if (v) this.emit('idle'); }),
            watchHover(map.state, e => this.emit('hover', e)),
            ...FORWARDED.map(name => map.listen(name as 'move', e => this.emit(name.replace('.', ''), e))),
        ];
        this.emit('ready', map);
        for (const part of this.parts()) part.changed();
        // (The fields of the class itself are own properties too: those of another element are left out.)
        if (__DEV__) import('./page/mistakes.ts').then(m => {
            const fields = Object.keys(document.createElement(this.localName));
            for (const [code, a, b] of m.elementMistakes(this.getAttributeNames(), Object.keys(this).filter(k => !fields.includes(k)), MapJrElement.observedAttributes, PROPERTIES)) this.warn(code, a, b);
        }, () => {});
    }

    private end() {
        this.waiting?.();
        this.waiting = undefined;
        this.seen = false;
        // (The map takes its overlays out of the page when it goes: the markers and the popups leave it before.)
        for (const part of this.parts()) part.leave();
        // (The map is destroyed first, so that a listener of `map-remove` gets the event.)
        this.made?.destroy();
        for (const stop of this.stops) stop();
        this.stops = [];
        this.made = null;
    }

    /** The markers and the popups that are children of the element. (An open popup is in a box of the map.) */
    private parts() { return [...this.querySelectorAll<MapJrMarkerElement | MapJrPopupElement>('*')].filter(e => e instanceof MapJrMarkerElement || e instanceof MapJrPopupElement); }

    /**
     * The other content that the page put into the element is for a browser that cannot draw the map (#5321). It is hidden
     * while the map works. (Not what a script adds to a map that exists, such as the element of a plugin.)
     */
    private hideFallback() {
        for (const n of [...this.childNodes]) {
            if (n.nodeType === 3 && n.textContent!.trim()) { const span = document.createElement('span'); n.replaceWith(span); span.append(n); span.dataset.mapJrFallback = ''; }
            if (n instanceof Element && !(n instanceof MapJrMarkerElement || n instanceof MapJrPopupElement) && !n.matches('style,script,template,[data-map-jr-ssr],[data-map-jr-size]')) n.setAttribute('data-map-jr-fallback', '');
        }
    }
    /** Shows that content in place of the message of the map, when no engine could start. */
    private showFallback() {
        const own = this.querySelectorAll(':scope > [data-map-jr-fallback]'), message = this.querySelector(':scope > .map-jr-unavailable');
        if (!message) return;
        holders.delete(this);
        for (const part of this.parts()) part.leave();
        if (!own.length) return;
        for (const e of own) e.removeAttribute('data-map-jr-fallback');
        message.remove();
        // (The empty canvas would lie over the links of the content.)
        this.querySelector<HTMLElement>(':scope > canvas')!.style.display = 'none';
    }

    /** Dispatches `map-` and the name, also to listeners outside of a shadow root, as `click` of the browser is (#5321). Returns `false` when a listener called `preventDefault()` (only `map-error` can be canceled). */
    private emit(name: string, detail?: unknown) { return send(this, 'map-' + name, detail, name === 'error'); }

    /** The fields of the view attributes that can be read. */
    private viewOfAttributes(): Record<string, unknown> {
        const out: Record<string, unknown> = {};
        for (const k of VIEW_FIELDS) { const v = this.attribute(k); if (v !== undefined) out[k] = v; }
        return out;
    }

    /** The value of the attribute of a field, or `undefined` when the element has none or it cannot be read. */
    private attribute(field: string) {
        const name = attributeOf(field), text = this.getAttribute(name);
        if (text === null) return;
        const kind: AttributeKind = ATTRIBUTES[field as keyof typeof ATTRIBUTES], v = readAttribute(kind, text);
        if (__DEV__ && v === undefined) this.warn(826, `${name}="${text}"`, kind);
        if (__DEV__ && (kind === 'b' || kind === 'o') && text.trim().toLowerCase() === 'false') this.warn(1258, name, kind);
        return v;
    }

    /** The description from the attributes and the properties. A property wins over its attribute. */
    private description(): MapDescription {
        const out: Record<string, unknown> = {}, view = this.viewOfAttributes();
        for (const k in ATTRIBUTES) if (!VIEW_FIELDS.includes(k)) { const v = this.attribute(k); if (v !== undefined) out[k] = v; }
        // (`attribution-compact` is `attribution: {compact: true}`, unless `no-attribution` hides the attribution.)
        if (out.attributionCompact) out.attribution ??= {compact: true};
        delete out.attributionCompact;
        for (const k of PROPERTIES) { const v = this.props[k]; if (v !== undefined) out[k === 'mapStyle' ? 'style' : k] = v; }
        if (Object.keys(view).length || out.initialView) out.initialView = {...view, ...out.initialView as object};
        if (this.nonce) out.nonce = this.nonce;
        return {...out, onViewChange: v => { this.emit('viewchange', v); }, onColorSchemeChange: v => { this.emit('colorschemechange', v); }, onClick: e => { this.emit('click', e); }, onFeatureDrag: e => { this.emit('featuredrag', e); }, onFollowEnd: () => { this.emit('followend'); },
            // (An error goes to the console unless a listener of `map-error` calls `preventDefault()`, as for the event
            // `error` of `window`. The listeners cannot be counted: `{once: true}` and `removeEventListener` are not seen.)
            onError: (e: Error & {sourceId?: string}, {sourceId}) => { this.showFallback(); if (sourceId) e.sourceId = sourceId; if (this.emit('error', e)) logError(e); }} as MapDescription;
    }

    /** (Development build) a warning of src/page/mistakes.ts, once for each element and text. */
    private warn(code: number, a = '', b = '') {
        // (Under `__DEV__`, so that the production build has no import of the checks.)
        if (!__DEV__ || this.warned.has(code + a)) return;
        this.warned.add(code + a);
        import('./page/mistakes.ts').then(m => console.warn(m.mistake(code, a, b)), () => {});
    }
}
export interface MapJrElement extends Properties {
    addEventListener<K extends keyof MapJrElementEventMap>(type: K, listener: (this: MapJrElement, event: MapJrElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
    removeEventListener<K extends keyof MapJrElementEventMap>(type: K, listener: (this: MapJrElement, event: MapJrElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}
/** The events that the element passes on from the map as they are: `map-` and the name of the event, without its dot. */
type ForwardedEvents = {[K in Forwarded as `map-${K extends 'style.load' ? 'styleload' : K}`]: CustomEvent<MapEvents[K]>};
/** The events of the element `<map-jr>`, by name, with the type of `detail`. */
export interface MapJrElementEventMap extends HTMLElementEventMap, ForwardedEvents {
    'map-ready': CustomEvent<MapInstance>;
    'map-load': CustomEvent<MapInstance>;
    'map-idle': CustomEvent<null>;
    'map-click': CustomEvent<MapPointer>;
    'map-hover': CustomEvent<MapPointer>;
    'map-featuredrag': CustomEvent<FeatureDrag>;
    'map-viewchange': CustomEvent<View>;
    'map-colorschemechange': CustomEvent<'light' | 'dark' | 'auto'>;
    'map-followend': CustomEvent<null>;
    'map-error': CustomEvent<Error & {sourceId?: string}>;
}

// A custom element is inline, so a height in CSS has no effect on it. This rule has no specificity: a rule of the page
// wins. (A constructed style sheet is not subject to `style-src`. A shadow root does not take the sheets of its document,
// so the element adds this one to the root that it is in, #5321.)
let sheet: CSSStyleSheet | undefined;
const display = (root: Document | ShadowRoot) => {
    try {
        if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(':where(map-jr,map-jr-marker){display:block}[data-map-jr-fallback],map-jr-marker:not(.map-jr-marker),map-jr-popup{display:none!important}.map-jr-popup-content>div>map-jr-popup{display:block!important}'); }
        if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    } catch { /* the page gives the element display: block */ }
};

if (globalThis.customElements && !customElements.get('map-jr')) {
    display(document);
    customElements.define('map-jr', MapJrElement);
    customElements.define('map-jr-marker', MapJrMarkerElement);
    customElements.define('map-jr-popup', MapJrPopupElement);
}

declare global { interface HTMLElementTagNameMap { 'map-jr': MapJrElement; 'map-jr-marker': MapJrMarkerElement; 'map-jr-popup': MapJrPopupElement } }
export {MapJrMarkerElement, MapJrPopupElement};
export type {MapDescription, MapInstance};
