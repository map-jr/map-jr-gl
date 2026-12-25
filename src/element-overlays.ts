/**
 * The elements `<map-jr-marker>` and `<map-jr-popup>`: children of `<map-jr>` that `overlay()` of its map places (#5321).
 * Only the entry `@map-jr/map-jr-gl/element` has them.
 */
import {defaultPin, type MapInstance, type MapOverlay, type OverlayOptions} from './page/host.ts';
import {readAttribute} from './page/element-attributes.ts';
declare const __DEV__: boolean;

type Holder = HTMLElement & {readonly map: MapInstance | null};
type Anchor = NonNullable<OverlayOptions['anchor']>;
/** The `<map-jr>` elements that can have a map. (They can have another name than `map-jr`.) */
export const holders = new WeakSet<Element>();
const mapOf = (e: Element | null) => e?.isConnected && holders.has(e) ? (e as Holder).map : null;
/** A property that the page set before the element was defined is an own property, which hides that of the class: the class takes it over. */
export const takeOver = (element: object, names: readonly string[]) => { for (const k of names) if (Object.hasOwn(element, k)) { const own = element as Record<string, unknown>, v = own[k]; delete own[k]; own[k] = v; } };
/** Dispatches an event that bubbles, also to listeners outside of a shadow root, as `click` of the browser does. Returns `false` when a listener canceled it. */
export const send = (element: Element, name: string, detail?: unknown, cancelable = false) => element.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true, cancelable}));
const pair = (t: string) => readAttribute('c', t) as [number, number] | undefined;

// (On a server there is no `HTMLElement`, as in element.ts.)
const Base = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;

/** What the two elements share: a position, the reading of attributes, and one step for the changes of a task. */
abstract class MapPart extends Base {
    /** (Those of both elements.) */
    static observedAttributes = ['lng-lat', 'anchor', 'offset', 'draggable', 'color', 'occluded-opacity', 'open', 'no-close-button', 'close-on-click'];
    /** @internal The overlay of the map, while the element is on it. */
    protected overlay: MapOverlay | null = null;
    /** @internal The position now: the attribute, or the place of the last drag. */
    protected at: [number, number] | undefined;
    private on: MapInstance | null = null;
    private queued = false;
    private warned = new Set<string>();

    /** The position, `[lng, lat]`, or `undefined` without one. To set it writes the attribute `lng-lat`. After a drag, it is the place where the user dropped the marker. */
    get lngLat(): readonly number[] | undefined { return this.at; }
    set lngLat(v: readonly number[] | undefined) { if (v) this.setAttribute('lng-lat', v.join(',')); else this.removeAttribute('lng-lat'); }

    constructor() {
        super();
        takeOver(this, ['lngLat', 'open']);
    }
    // (An attribute that the constructor wrote is not reported.)
    connectedCallback() { if (!this.at && this.hasAttribute('lng-lat')) this.attributeChangedCallback('lng-lat'); this.changed(); }
    disconnectedCallback() { this.changed(); }
    attributeChangedCallback(name: string) {
        if (name === 'lng-lat') this.at = this.read('lng-lat', t => { const p = pair(t); return p && Math.abs(p[1]) <= 90 ? p : undefined; });
        this.changed();
    }

    /** @internal One `sync` for the changes of this task, one microtask later. */
    changed() {
        if (this.queued) return;
        this.queued = true;
        queueMicrotask(() => { this.queued = false; this.sync(); });
    }
    /** Puts the element on the map, changes it there, or takes it off. */
    protected abstract sync(): void;
    /** @internal Takes the element off the map. It stays where it is in the page. */
    abstract leave(): void;

    protected place(map: MapInstance, options: OverlayOptions) {
        if (this.overlay && this.on === map) return this.overlay.update(options);
        this.leave();
        this.on = map;
        this.overlay = map.overlay(this, options);
    }
    /** The value of an attribute, or `undefined` without one or when it cannot be read, which the development build reports. */
    protected read<T>(name: string, value: (text: string) => T | undefined): T | undefined {
        const text = this.getAttribute(name);
        if (text === null) return;
        const v = value(text);
        if (v === undefined) this.warn(45321, `${name}="${text}"`, name);
        return v;
    }
    protected anchor() { return this.read('anchor', t => /^(center|top|bottom|((top|bottom)-)?(left|right))$/.test(t) ? t as Anchor : undefined); }
    protected offset() { return this.read('offset', pair); }
    /** (Development build) a warning of src/page/mistakes.ts, once for each element and text. */
    protected warn(code: number, a: string, b = '') {
        if (!__DEV__ || this.warned.has(code + a)) return;
        this.warned.add(code + a);
        import('./page/mistakes.ts').then(m => console.warn(m.mistake(code, `<${this.localName}>: ${a}`, b)), () => {});
    }
}

/** The events of `<map-jr-marker>` and `<map-jr-popup>`, by name, with the type of `detail`. */
export interface MapPartEventMap extends HTMLElementEventMap {
    'marker-dragstart': CustomEvent<[number, number]>;
    'marker-drag': CustomEvent<[number, number]>;
    'marker-dragend': CustomEvent<[number, number]>;
    'popup-close': CustomEvent<null>;
}
interface MapPart {
    addEventListener<K extends keyof MapPartEventMap>(type: K, listener: (this: this, event: MapPartEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
    removeEventListener<K extends keyof MapPartEventMap>(type: K, listener: (this: this, event: MapPartEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

/** An element at a position of the map: its content, or a pin when it has none. */
export class MapJrMarkerElement extends MapPart {
    /** @internal The popup of the marker. While it is open, it is in a box of the map and not in the marker. */
    popup: MapJrPopupElement | null = null;
    private slotted = document.createElement('slot');
    private pin = document.createElement('div');
    private pinColor: string | null | undefined;
    /** The attributes that the element set on itself, which it removes again. */
    private own = new Set<string>();

    constructor() {
        super();
        // (The pin is in a shadow root, so that a framework finds only its own nodes in the element.)
        this.attachShadow({mode: 'open'}).append(this.slotted, this.pin);
        this.slotted.addEventListener('slotchange', () => this.changed());
        const toggle = () => { if (this.popup) this.popup.open = !this.popup.open; };
        this.addEventListener('click', toggle);
        // (A key in the content, such as in a button, belongs to that content.)
        this.addEventListener('keydown', e => { if (this.popup && e.target === this && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(); } });
        // (`draggable` is also the attribute of drag and drop of the browser, which would take the pointer.)
        this.addEventListener('dragstart', e => { if (e.target === this) e.preventDefault(); });
    }

    /** @internal The map that the marker is on. */
    get placed() { return this.overlay ? mapOf(this.parentElement) : null; }
    /** Whether the element has no content of its own, so that it shows the pin. */
    private get blank() { return ![...this.childNodes].some(n => n.nodeType === 1 ? !(n instanceof MapJrPopupElement) : n.nodeType === 3 && n.textContent!.trim()); }

    protected sync() {
        const holder = this.parentElement, map = mapOf(holder);
        if (__DEV__ && this.isConnected && !(holder && 'mapStyle' in holder)) this.warn(55321, 'it is not a child of <map-jr>');
        if (__DEV__ && this.isConnected && !this.hasAttribute('lng-lat')) this.warn(55321, 'it has no attribute "lng-lat"');
        if (!map || !this.at) return this.leave();
        const blank = this.blank, color = this.getAttribute('color');
        if (!blank) { this.pin.replaceChildren(); this.pinColor = undefined; } else if (this.pinColor !== color) { this.pinColor = color; this.pin.replaceChildren(defaultPin(color ? {color} : {})); }
        const moved = (name: string) => (p: [number, number]) => { this.at = p; this.popup?.changed(); send(this, name, p); };
        this.place(map, {lngLat: this.at, anchor: this.anchor() ?? (blank ? 'bottom' : 'center'), offset: this.offset(), draggable: this.hasAttribute('draggable') && this.getAttribute('draggable') !== 'false',
            occludedOpacity: this.read('occluded-opacity', t => readAttribute('n', t) as number | undefined),
            onDragStart: moved('marker-dragstart'), onDrag: moved('marker-drag'), onDragEnd: moved('marker-dragend')});
        this.label(map, blank);
        this.popup?.changed();
    }

    /** @internal The role, the name and the place in the tab order, for the keyboard and a screen reader. What the page wrote stays. */
    label(map: MapInstance, blank = this.blank) {
        const set = (name: string, value: string | null) => {
            if (this.hasAttribute(name) && !this.own.has(name)) return;
            if (value === null) { this.removeAttribute(name); this.own.delete(name); } else { this.setAttribute(name, value); this.own.add(name); }
        };
        // (Content with a control of its own, such as a link, takes the focus itself: a button cannot have another one inside.)
        const button = !!this.popup && ![...this.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].some(e => !this.popup!.contains(e));
        set('role', button ? 'button' : blank ? 'img' : null);
        set('aria-expanded', button ? String(this.popup!.open) : null);
        set('aria-label', blank ? map.description.locale?.['Marker.Title'] ?? 'Map marker' : null);
        // (A marker that can be dragged has its place in the tab order from the map.)
        if (button) set('tabindex', '0'); else if (this.own.has('tabindex')) set('tabindex', null);
    }

    /** @internal The distances of a popup from the position, for each side, that keep it clear of the marker. */
    clear(): OverlayOptions['offset'] {
        const a = this.anchor() ?? (this.blank ? 'bottom' : 'center'), [dx, dy] = this.offset() ?? [0, 0], w = this.offsetWidth, h = this.offsetHeight;
        const left = dx - (a.includes('left') ? 0 : a.includes('right') ? w : w / 2), top = dy - (a.includes('top') ? 0 : a.includes('bottom') ? h : h / 2), right = left + w, bottom = top + h, x = left + w / 2, y = top + h / 2;
        return {top: [x, bottom], 'top-left': [x, bottom], 'top-right': [x, bottom], bottom: [x, top], 'bottom-left': [x, top], 'bottom-right': [x, top], left: [right, y], right: [left, y], center: [x, y]};
    }

    leave() {
        this.popup?.leave();
        const o = this.overlay, parent = this.parentNode, next = this.nextSibling;
        if (!o) return;
        this.overlay = null;
        o.remove();
        // (The map takes the element out of the page with the overlay. It goes back, hidden, unless the page removed it.)
        if (parent && !this.parentNode) parent.insertBefore(this, next);
        this.classList.remove('map-jr-marker');
    }
}

/** A box with a tip that points to a position. In a `<map-jr-marker>`, it opens and closes with a click on the marker. */
export class MapJrPopupElement extends MapPart {
    /** The element that the page put the popup in. While the popup is open, it is in a box of the map. */
    private home: Element | null = null;
    private box: Node | null = null;
    private shown = false;

    /** Whether the popup is open. The attribute `open` sets it. */
    get open() { return this.hasAttribute('open'); }
    set open(on: boolean) { this.toggleAttribute('open', !!on); }

    connectedCallback() {
        const p = this.parentElement;
        if (p && ('mapStyle' in p || p instanceof MapJrMarkerElement)) { this.home = p; if (p instanceof MapJrMarkerElement) { p.popup = this; p.changed(); } }
        super.connectedCallback();
    }

    protected sync() {
        // (The page took the element out of its box, or out of its home: the popup closes and forgets the home.)
        if (this.overlay ? this.parentNode !== this.box : this.home && this.parentNode !== this.home) {
            this.leave();
            const old = this.home;
            this.home = null;
            if (old instanceof MapJrMarkerElement && old.popup === this) { old.popup = null; old.changed(); }
            if (this.isConnected) this.connectedCallback();
        }
        const home = this.home, marker = home instanceof MapJrMarkerElement ? home : null, map = marker ? marker.placed : mapOf(home), at = this.at ?? marker?.lngLat;
        if (__DEV__ && home && !marker && !this.hasAttribute('lng-lat')) this.warn(55321, 'it has no attribute "lng-lat"');
        // (A popup that is not in a marker is open from the start.)
        if (map && at && !marker && !this.shown) { this.shown = true; this.open = true; }
        if (!map || !at || !this.open) this.leave();
        else {
            this.place(map, {popup: true, lngLat: at, anchor: this.anchor(), offset: this.offset() ?? (this.at ? undefined : marker?.clear()), closeButton: !this.hasAttribute('no-close-button'), closeOnClick: this.hasAttribute('close-on-click'),
                // (The element is back in its place before the event, so that the event reaches the page.)
                onClose: () => { this.open = false; this.leave(); send(this, 'popup-close'); }});
            this.box = this.parentNode;
        }
        if (marker && map) marker.label(map);
    }

    leave() {
        const o = this.overlay, inBox = this.parentNode === this.box;
        if (!o) return;
        this.overlay = this.box = null;
        o.remove();
        if (inBox) this.home?.append(this);
    }
}
