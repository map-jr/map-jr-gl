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
    static observedAttributes = ['lng-lat', 'anchor', 'offset', 'draggable', 'color', 'occluded-opacity', 'open', 'no-close-button', 'close-on-click', 'aria-label'];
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
    /** @internal Takes the element off the map. */
    leave() { const o = this.overlay; this.overlay = null; o?.remove(); }

    /** Puts `part` on the map, inside `into`, a node of the shadow root. The element itself stays where the page put it, so that a framework finds it there. */
    protected place(map: MapInstance, part: HTMLElement, into: Node, options: OverlayOptions) {
        if (this.overlay && this.on === map) return this.overlay.update(options);
        this.leave();
        this.on = map;
        this.overlay = (map.overlay as (element: HTMLElement, options: OverlayOptions, into: Node) => MapOverlay)(part, options, into);
    }
    /** Whether an attribute that switches something on is there. `"false"` is off, as for the attribute `draggable` of HTML. */
    protected has(name: string) { return (this.getAttribute(name) ?? 'false') !== 'false'; }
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

/** What takes the focus by itself. */
const CONTROLS = 'a[href],button,input,select,textarea,[tabindex]';
/** A `<div>` or another element that has no box, so that its children have their place in the map. */
const bare = (tag: string) => { const e = document.createElement(tag); e.style.display = 'contents'; return e; };

/**
 * An element at a position of the map: its content, or a pin when it has none. The part that the map moves is in the shadow root,
 * with a slot for the content. The slot of the popup is next to it, and not inside, so that the popup does not turn, fade or drag with it.
 */
export class MapJrMarkerElement extends MapPart {
    private body = document.createElement('div');
    private pin = document.createElement('div');
    private into = bare('div');
    private pinColor: string | null | undefined;

    constructor() {
        super();
        const slot = document.createElement('slot'), popup = bare('slot') as HTMLSlotElement;
        popup.name = 'popup';
        this.body.append(slot, this.pin);
        this.attachShadow({mode: 'open'}).append(this.into, popup);
        for (const s of [slot, popup]) s.addEventListener('slotchange', () => this.changed());
        this.body.addEventListener('click', () => this.popup?.toggle());
        // (A key in the content, such as in a button, belongs to that content.)
        this.body.addEventListener('keydown', e => { if (this.popup && e.target === this.body && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.popup.toggle(true); } });
        // (`draggable` is also the attribute of drag and drop of the browser, which would take the pointer.)
        this.addEventListener('dragstart', e => { if (e.target === this) e.preventDefault(); });
    }

    /** @internal The popup of the marker: its first child of that kind. */
    get popup() { return [...this.children].find(e => e instanceof MapJrPopupElement); }
    /** @internal The map that the marker is on. */
    get placed() { return this.overlay ? mapOf(this.parentElement) : null; }
    /** Whether the element has no content of its own, so that it shows the pin. */
    private get blank() { return ![...this.childNodes].some(n => n.nodeType === 1 ? !(n instanceof MapJrPopupElement) : n.nodeType === 3 && n.textContent!.trim()); }
    /** Moves the focus to the marker. */
    focus(options?: FocusOptions) { this.body.focus(options); }

    protected sync() {
        const holder = this.parentElement, map = mapOf(holder);
        if (__DEV__ && this.isConnected && !(holder && 'mapStyle' in holder)) this.warn(55321, 'it is not a child of <map-jr>');
        if (__DEV__ && this.isConnected && !this.hasAttribute('lng-lat')) this.warn(55321, 'it has no attribute "lng-lat"');
        if (!map || !this.at) { this.leave(); this.popup?.changed(); return; }
        const blank = this.blank, color = this.getAttribute('color');
        if (!blank) { this.pin.replaceChildren(); this.pinColor = undefined; } else if (this.pinColor !== color) { this.pinColor = color; this.pin.replaceChildren(defaultPin(color ? {color} : {})); }
        const moved = (name: string) => (p: [number, number]) => { this.at = p; this.popup?.changed(); send(this, name, p); };
        this.place(map, this.body, this.into, {lngLat: this.at, anchor: this.anchor() ?? (blank ? 'bottom' : 'center'), offset: this.offset(), draggable: this.has('draggable'),
            occludedOpacity: this.read('occluded-opacity', t => readAttribute('n', t) as number | undefined),
            onDragStart: moved('marker-dragstart'), onDrag: moved('marker-drag'), onDragEnd: moved('marker-dragend')});
        // (Below the popups, which have 1: a popup is in the order of the page, before the markers that follow its own.)
        this.body.style.zIndex = '0';
        this.label(map, blank);
        this.popup?.changed();
    }

    /** @internal The role, the name and the place in the tab order, for the keyboard and a screen reader. */
    label(map: MapInstance, blank = this.blank) {
        const set = (name: string, value: string | null) => { if (value === null) this.body.removeAttribute(name); else this.body.setAttribute(name, value); };
        // (Content with a control of its own, such as a link, takes the focus itself: a button cannot have another one inside.)
        const popup = this.popup, button = !!popup && ![...this.querySelectorAll(CONTROLS)].some(e => !popup.contains(e));
        const name = this.getAttribute('aria-label') ?? (blank ? map.description.locale?.['Marker.Title'] ?? 'Map marker' : null);
        set('role', button ? 'button' : name ? 'img' : null);
        set('aria-expanded', button ? String(popup!.open) : null);
        set('aria-label', name);
        // (A marker that can be dragged has its place in the tab order from the map.)
        if (button) set('tabindex', '0'); else if (!this.has('draggable')) set('tabindex', null);
    }

    /** @internal The distances of a popup from the position, for each side, that keep it clear of the marker. */
    clear(): OverlayOptions['offset'] {
        const a = this.anchor() ?? (this.blank ? 'bottom' : 'center'), [dx, dy] = this.offset() ?? [0, 0], w = this.body.offsetWidth, h = this.body.offsetHeight;
        const left = dx - (a.includes('left') ? 0 : a.includes('right') ? w : w / 2), top = dy - (a.includes('top') ? 0 : a.includes('bottom') ? h : h / 2), right = left + w, bottom = top + h, x = left + w / 2, y = top + h / 2;
        return {top: [x, bottom], 'top-left': [x, bottom], 'top-right': [x, bottom], bottom: [x, top], 'bottom-left': [x, top], 'bottom-right': [x, top], left: [right, y], right: [left, y], center: [x, y]};
    }
}

/**
 * A box with a tip that points to a position. In a `<map-jr-marker>`, it opens and closes with a click on the marker. The box is in the
 * shadow root, with a slot for the content.
 */
export class MapJrPopupElement extends MapPart {
    /** It has the classes of the map, for the rules and the color scheme of its style sheets. */
    private skin = bare('div');
    private content = document.createElement('div');
    private shown = false;
    private keyed = false;
    private stop: (() => void) | undefined;

    constructor() {
        super();
        this.content.append(document.createElement('slot'));
        this.attachShadow({mode: 'open'}).append(this.skin);
    }

    /** Whether the popup is open. The attribute `open` sets it. */
    get open() { return this.has('open'); }
    set open(on: boolean) { if (on) this.setAttribute('open', ''); else this.removeAttribute('open'); }
    /** @internal For the marker. `keyed`: with the keyboard, so that the focus goes into the popup. */
    toggle(keyed = false) { this.keyed = keyed; this.open = !this.open; }

    protected sync() {
        const home = this.parentElement, marker = home instanceof MapJrMarkerElement ? home : null, map = marker ? marker.placed : mapOf(home), at = this.at ?? marker?.lngLat;
        if (marker) this.slot = 'popup';
        if (__DEV__ && home && !marker && !this.hasAttribute('lng-lat')) this.warn(55321, 'it has no attribute "lng-lat"');
        // (A popup that is not in a marker is open from the start.)
        if (map && at && !marker && !this.shown) { this.shown = true; if (!this.hasAttribute('open')) this.open = true; }
        if (!map || !at || !this.open) this.leave();
        else {
            const fresh = !this.overlay, skin = () => { this.skin.className = [...map.container.classList].filter(c => c.startsWith('map-jr-')).join(' '); };
            if (fresh) skin();
            this.place(map, this.content, this.skin, {popup: true, lngLat: at, anchor: this.anchor(), offset: this.offset() ?? (this.at ? undefined : marker?.clear()), closeButton: !this.has('no-close-button'), closeOnClick: this.has('close-on-click'),
                onClose: () => { this.open = false; this.leave(); send(this, 'popup-close'); }});
            this.content.closest('.map-jr-popup-content')!.setAttribute('part', 'content');
            if (fresh) {
                this.stop = map.state.subscribe(s => s.colorScheme, skin);
                // (The map gives the focus to its close button after a key press: the content comes first.)
                if (this.keyed || this.shadowRoot!.activeElement) this.querySelector<HTMLElement>(CONTROLS)?.focus({preventScroll: true});
            }
            this.keyed = false;
        }
        if (marker && map) marker.label(map);
    }

    leave() {
        // (A focus in the content would be lost with it: it goes to the marker, or to the map.)
        const home = this.parentElement;
        if (this.overlay && this.matches(':focus-within')) (home instanceof MapJrMarkerElement ? home : home?.querySelector<HTMLElement>(':scope > canvas'))?.focus({preventScroll: true});
        this.stop?.();
        super.leave();
    }
}
