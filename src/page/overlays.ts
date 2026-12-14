import {toLngLat, type LngLatLike} from '../geo/geo.ts';
import {LngLat, lngLat} from '../geo/lnglat.ts';
import type {Map, PointLike} from './map.ts';
import {cls, maplibreNames, ui} from '../controls/controls.ts';
import {Evented} from './evented.ts';
import {setPageHTML, trustedHTML} from './trusted.ts';
import type {Anchor} from '../style/markers.ts';

/**
 * DOM overlays with MapLibre's `Marker` and `Popup` API, for the cases where real HTML is wanted (rich content,
 * dragging, links). For many markers, a symbol layer with an image is far cheaper.
 */

/** Where the named part of an element is, across and down, in percent: `[50, 100]` for `bottom`. */
/** A `Point`, `{x, y}` or `[x, y]` as a tuple. */
const xy = (p: PointLike): [number, number] => Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y];
const part = (a: string) => [['left', 'right'], ['top', 'bottom']].map(([low, high]) => a.includes(low) ? 0 : a.includes(high) ? 100 : 50);

/** Keeps an element positioned over a map location. */
abstract class Overlay extends Evented {
    protected map?: Map;
    protected lngLat?: [number, number];
    protected abstract el: HTMLElement;
    protected abstract anchor: Anchor;
    protected offset: [number, number] = [0, 0];
    /** False for a popup until it has content (`setText`, `setHTML` or `setDOMContent`). */
    protected filled = true;
    /**
     * Puts the element on the map when the overlay has a position and content, and says whether it has them. As in MapLibre
     * GL JS, `addTo` before `setLngLat` or before the content of a popup adds nothing to the page.
     */
    protected shown() {
        const c = this.map?.getContainer();
        if (!c || !this.lngLat || !this.filled) return false;
        if (this.el.parentNode !== c) c.appendChild(this.el);
        return true;
    }
    /** The position on the screen at the last `update`, in CSS pixels. */
    protected at?: {x: number; y: number};
    protected update: () => void = () => {
        if (!this.shown()) return;
        const p = this.at = this.map!.project(this.lngLat!);
        // (A marker can be turned. With the alignment `map`, the angle is from north on the map, so it turns with the map.)
        // With the pitch alignment `map`, it lies on the ground: a `rotateX` by the pitch, as in MapLibre GL JS.
        const turn = this.rotation - (this.rotationAlignment === 'map' ? this.map!.getBearing() : 0), tilt = this.pitchAlignment === 'map' ? this.map!.getPitch() : 0;
        this.el.style.transform = `translate(${this.round(p.x + this.offset[0])}px,${this.round(p.y + this.offset[1])}px) translate(-${part(this.anchor).join('%,-')}%)${tilt ? ` rotateX(${tilt}deg)` : ''}${turn ? ` rotate(${turn}deg)` : ''}`;
    };
    protected rotation = 0;
    /** The main API places at subpixel positions; the compat entry rounds to whole pixels by default, as MapLibre GL JS. */
    protected round: (v: number) => number = Number;
    protected rotationAlignment = 'auto';
    protected pitchAlignment = 'auto';
    setLngLat(lngLat: LngLatLike) { this.lngLat = toLngLat(lngLat); this.update(); return this; }
    /** The map position. Before `setLngLat`, it is `undefined`, although the type says `LngLat`, as in MapLibre GL JS. */
    getLngLat(): LngLat { return (this.lngLat ? lngLat(this.lngLat[0], this.lngLat[1]) : undefined) as LngLat; }
    getElement() { return this.el; }
    addClassName(name: string) { this.el.classList.add(name); }
    removeClassName(name: string) { this.el.classList.remove(name); }
    toggleClassName(name: string) { return this.el.classList.toggle(name); }
    /** Applies the map's `locale` to the labels that the overlay made itself (the elements exist before the map does). */
    protected localize(_map: Map) {}
    abstract remove(): this;
    /** Ends the closing animation that runs, if one runs (only a popup has one). */
    protected closing?: () => void;
    /** The map is removed: the overlay leaves the page with it, and a popup does not wait for its closing animation. */
    private left = () => { this.remove(); this.closing?.(); };
    protected attach(map: Map) {
        this.detach();
        this.map = map;
        Object.assign(this.el.style, {position: 'absolute', left: '0', top: '0', willChange: 'transform'});
        this.localize(map);
        map.on('_locale', this.relocalize);
        map.on('move', this.update);
        map.on('resize', this.update);
        map.on('remove', this.left);
        map.overlays.add(this.update);
        this.update();
    }
    /** The host fires `_locale` when `locale` of the description changes (#748). */
    private relocalize = () => { if (this.map) this.localize(this.map); };
    protected detach() {
        this.map?.off('_locale', this.relocalize);
        this.map?.off('move', this.update);
        this.map?.off('resize', this.update);
        this.map?.off('remove', this.left);
        this.map?.overlays.delete(this.update);
        this.el.remove();
        this.map = undefined;
    }
}

export type PopupOffset = number | PointLike | Partial<Record<Anchor, PointLike>>;
export interface PopupOptions {
    closeButton?: boolean; closeOnClick?: boolean; maxWidth?: string; className?: string;
    /**
     * Which part of the popup sits at the map position. Leave it out and the popup picks for itself, as MapLibre's
     * does: above the point by default, below when there is no room above, shifted sideways near the left and right edges.
     */
    anchor?: Anchor;
    /** Distance from the map position: one number, a point (`[x, y]`, `{x, y}` or a `Point`), or a point per anchor (so it can clear a marker on any side). */
    offset?: PopupOffset;
    /** Set false to show and hide without the short fade. */
    animate?: boolean;
    /**
     * maplibre-compat only: moves the keyboard focus to the first element in the popup that can take it (a link, a field,
     * a button, else the close button) when the popup opens and when its content changes while it is open (default `true`).
     */
    focusAfterOpen?: boolean;
    /** maplibre-compat only: closes the popup when the map moves (default `false`). */
    closeOnMove?: boolean;
    /** maplibre-compat only: puts the popup at the mouse pointer instead of a map position (default `false`). See `trackPointer()`. */
    trackPointer?: boolean;
    /** maplibre-compat only: places the popup on fractions of a pixel instead of whole pixels (default `false`). */
    subpixelPositioning?: boolean;
    /**
     * maplibre-compat only: the distance in pixels from the edges of the map inside which the popup changes its anchor
     * so that it stays in view (default 0 on each side), as in MapLibre GL JS.
     */
    padding?: {top?: number; right?: number; bottom?: number; left?: number};
    /**
     * Accepted for MapLibre GL JS, with no effect: the popup keeps its full opacity when the globe or terrain hides its
     * map position, where MapLibre GL JS dims it to this value. The compat entry writes one warning per page when it is
     * given.
     */
    locationOccludedOpacity?: number | string;
}

export {part};

export class Popup extends Overlay {
    protected el = document.createElement('div');
    protected anchor: Anchor;
    protected box = document.createElement('div');
    /** The pointer-events of the box while it is open: `none` while a popup of maplibre-compat follows the pointer. */
    protected clicks = 'auto';
    private tip = document.createElement('div');
    private content = document.createElement('div');
    private closeOnMapClick = () => this.remove();
    private closeButton?: HTMLButtonElement;
    /** The main API: the layer of the shadow behind the box, in the shape of the box and its tip (see `outline`). */
    protected shade?: HTMLElement;
    protected localize(map: Map) { this.closeButton?.setAttribute('aria-label', ui(map, 'Popup.Close', 'Close popup')); }
    /** The marker of this popup. The keyboard focus returns to it when the popup closes with the focus inside. */
    opener?: HTMLElement;
    constructor(readonly options: PopupOptions = {}) {
        super();
        this.anchor = options.anchor ?? 'bottom';
        this.el.className = `${cls(this, 'popup')} ${options.className ?? ''}`.trim();
        // (Markers and popups are above the map and below the controls, which have z-index 2, as in MapLibre GL JS.)
        this.el.style.cssText = 'z-index:1;pointer-events:none';
        const box = this.box;
        box.className = cls(this, 'popup-content');
        box.style.cssText = `pointer-events:auto;position:relative;background:var(--map-popup-background,var(--map-jr-popup-bg,#fff));color:var(--map-popup-color,var(--map-jr-popup-fg,#222));border-radius:var(--map-jr-popup-radius,8px);padding:10px 12px;font:13px/1.4 system-ui,sans-serif;box-shadow:var(--map-jr-popup-ring,0 0 #0000),0 2px 12px rgba(0,0,0,.22);max-width:${options.maxWidth ?? '240px'};margin:8px`;
        box.appendChild(this.content);
        this.tip.className = cls(this, 'popup-tip');
        box.appendChild(this.tip);
        if (options.closeButton !== false) {
            const b = Object.assign(document.createElement('button'), {type: 'button', textContent: '\u00d7', className: cls(this, 'popup-close-button')});
            b.setAttribute('aria-label', 'Close popup');
            b.style.cssText = 'position:absolute;top:3px;right:3px;width:22px;height:22px;border:0;border-radius:4px;background:none;font:18px/22px system-ui,sans-serif;text-align:center;cursor:pointer;color:inherit;opacity:.7;padding:0;margin:0';
            // The text keeps clear of the button.
            box.style.paddingRight = '30px';
            b.addEventListener('click', () => this.remove());
            // Escape closes the popup while the focus is inside it, as the button does (#709). A popup without the button
            // does not listen. A key that the content used (`preventDefault()`) or that ends a composition is left alone.
            box.addEventListener('keydown', e => {
                if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
                e.preventDefault(); e.stopPropagation(); this.remove();
            });
            box.appendChild(b);
            this.closeButton = b;
        }
        this.el.appendChild(box);
        this.applyAnchor(this.anchor);
        // Positioning re-checks which side has room every time the map moves.
        const position = this.update;
        this.update = () => {
            if (this.shown() && !this.options.anchor) this.applyAnchor(this.chooseAnchor());
            position();
        };
    }

    /** The pointer goes on the side facing the map position, and the offset for that side takes effect. */
    private applyAnchor(anchor: Anchor) {
        this.anchor = anchor;
        const o = this.options.offset ?? 0;
        const [x, y] = part(anchor), side = anchor.split('-')[0];
        // (One number moves the popup away from the position: down and to the right for `top-left`. On a corner it moves
        // round(|o| / √2) on each axis, as in MapLibre GL JS, so that the distance is about the same on every side.)
        const n = typeof o === 'number' && x !== 50 && y !== 50 ? Math.round(Math.abs(o) / Math.SQRT2) : o as number;
        this.offset = typeof o === 'number' ? [(1 - x / 50) * n, (1 - y / 50) * n] : Array.isArray(o) || 'x' in o ? xy(o as PointLike) : xy((o as Partial<Record<Anchor, PointLike>>)[anchor] ?? [0, 0]);
        // (Across the top or the bottom, the pointer is 14 pixels from the left edge, in the middle, or 14 pixels from the right edge.)
        this.box.dataset.side = side; // (for the CSS of the main API, which draws the tip as a part of the box)
        this.tip.style.cssText = side === 'center' ? 'display:none' : `position:absolute;width:12px;height:12px;background:inherit;transform:rotate(45deg);${side}:-5px;` +
            (y === 50 ? 'top:calc(50% - 6px)' : `left:calc(${x}% + ${14 - x * .4}px)`);
        this.el.style.transformOrigin = `${x}% ${y}%`;
        this.outline();
    }

    /**
     * As in MapLibre GL JS: `top` near the padded top edge, `bottom` near the padded bottom edge, and `left` or `right`
     * near a padded side; the parts combine (`top-left`), and a popup that is near no edge takes `bottom`.
     */
    private chooseAnchor(): Anchor {
        const map = this.map!, p = map.project(this.lngLat!), c = map.getContainer(), w = this.box.offsetWidth + 16, h = this.box.offsetHeight + 16;
        const o = this.options.offset, lift = typeof o === 'number' ? o : o && !Array.isArray(o) && !('x' in o) ? -xy((o as Partial<Record<Anchor, PointLike>>).bottom ?? [0, 0])[1] : 0;
        const {top = 0, bottom = 0, left = 0, right = 0} = this.options.padding ?? {};
        const vertical = p.y - lift - h < top ? 'top' : p.y > c.clientHeight - h - bottom ? 'bottom' : '';
        const horizontal = p.x < w / 2 + left ? 'left' : p.x > c.clientWidth - w / 2 - right ? 'right' : '';
        return ([vertical, horizontal].filter(Boolean).join('-') || 'bottom') as Anchor;
    }
    getAnchor() { return this.anchor; }
    /** Moves the focus to the first element that takes it. A candidate can refuse it (a disabled button, a hidden link). */
    focusFirst() {
        // (In a shadow root, `document.activeElement` is the shadow host: the root of the popup knows the element.)
        const root = this.el.getRootNode() as Document | ShadowRoot;
        for (const c of this.el.querySelectorAll<HTMLElement>('[href],button,input,select,textarea,[tabindex]')) {
            c.focus({preventScroll: true});
            if (root.activeElement === c) break;
        }
    }
    setOffset(offset?: PopupOffset) { this.options.offset = offset; this.applyAnchor(this.anchor); this.update(); return this; }
    setMaxWidth(maxWidth: string) { this.options.maxWidth = this.box.style.maxWidth = maxWidth; return this; }
    /** The CSS max-width of the box while the popup is on the page (default `'240px'`), and `undefined` otherwise, as in MapLibre GL JS. */
    getMaxWidth() { return this.isOpen() && this.el.parentNode ? this.box.style.maxWidth : undefined; }

    protected filled = false;
    setText(text: string) { this.content.textContent = text; return this.fill(); }
    /** Sets HTML content. As in MapLibre, the caller is responsible for it being safe. */
    setHTML(html: string) { setPageHTML(this.content, html); return this.fill(); }
    setDOMContent(node: Node) { this.content.replaceChildren(node); return this.fill(); }
    /** The popup has content: an open popup with a position comes on the page. */
    private fill() { this.filled = true; this.update(); return this; }
    isOpen() { return !!this.map && !this.closing; }
    /** The popup's box relative to the map position it points at, in pixels: [left, top, right, bottom]. */
    getBox(): [number, number, number, number] | null {
        if (!this.map || !this.lngLat) return null;
        const el = this.map.getContainer(), r = this.box.getBoundingClientRect(), c = el.getBoundingClientRect(), p = this.map.project(this.lngLat);
        const sx = c.width / el.offsetWidth || 1, sy = c.height / el.offsetHeight || 1;
        return [(r.left - c.left) / sx - p.x, (r.top - c.top) / sy - p.y, (r.right - c.left) / sx - p.x, (r.bottom - c.top) / sy - p.y];
    }
    addTo(map: Map) {
        // (A popup that opens again during its closing animation closes now, so that the animation cannot remove it later.)
        this.closing?.();
        // (An open popup on the same map stays where it is and plays no animation, so that a hover popup that calls `addTo` on each
        // `mousemove` does not flicker. The events are those of MapLibre GL JS: `close` and then `open`.)
        const again = this.isOpen() && this.map === map;
        // (A popup that is open on another map leaves it: `close` there, and its click listener goes with it.)
        if (this.isOpen()) { this.map!.off('click', this.closeOnMapClick); this.fire('close'); }
        if (again) this.update(); else { this.attach(map); this.outline(); }
        // Deferred so the click that opened the popup does not immediately close it. (`off` first: a repeated call adds one listener.)
        if (this.options.closeOnClick !== false) setTimeout(() => { if (this.isOpen() && this.map === map) { map.off('click', this.closeOnMapClick); map.on('click', this.closeOnMapClick); } });
        if (!again) this.transition(false);
        return this.fire('open');
    }
    /** (`closing` ends the closing animation that runs: the popup is removed. It fired `close` when the animation started.) */
    remove() {
        if (!this.isOpen()) return this;
        const map = this.map!;
        map.off('click', this.closeOnMapClick);
        // (A popup that is not on the page, because it has no position or content, has no animation.)
        const animation = this.el.parentNode ? this.transition(true) : null, content = this.content, ghost = content.cloneNode(true) as HTMLElement;
        // (Moving the content drops a focus inside it to `body`, so the focus is read before.)
        const root = this.el.getRootNode() as Document | ShadowRoot, focused = this.el.contains(root.activeElement);
        // (A copy of the content fades out: an application often takes its element out of the popup when it closes, and the
        // box would then shrink to its close button during the fade.)
        content.replaceWith(ghost);
        const finish = () => {
            if (this.closing !== finish) return;
            this.closing = undefined;
            ghost.replaceWith(content);
            // (The closing animation keeps its last frame. Without this, the popup is transparent when it opens again.)
            for (const a of this.el.getAnimations({subtree: true})) a.cancel();
            this.box.style.pointerEvents = this.clicks;
            // (The focus returns to the marker, or to the map when the marker is no longer on the page.)
            const active = root.activeElement;
            if (this.el.contains(active) || focused && (!active || active === document.body)) (this.opener?.isConnected ? this.opener : map.getCanvas()).focus({preventScroll: true});
            this.detach();
        };
        this.closing = finish;
        // (A popup that fades out does not catch clicks: they go to the map below it.)
        this.box.style.pointerEvents = 'none';
        // The element stays on the map (and follows it) until the fade has played. The event `close` comes at once, as in
        // MapLibre GL JS: a page that is busy can play the fade late, and the application must not wait for it.
        // A fade that never ends (a page that draws no frames, an animation that is paused) must not keep the element:
        // a timer removes it after the duration and a margin, and a hidden page removes it at once.
        if (animation && !document.hidden) { animation.finished.then(finish, finish); setTimeout(finish, 400); } else finish();
        return this.fire('close');
    }

    /**
     * Fades in and grows from 92% from its tip, and the reverse when it closes. The opacity is on the box and the shadow,
     * and the scale on the outer element: an opacity on an element above the box would stop the blur of its background.
     */
    private transition(reverse: boolean): Animation | null {
        if (this.options.animate === false || !this.box.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
        const timing: KeyframeAnimationOptions = {duration: reverse ? 120 : 180, easing: reverse ? 'ease-in' : 'ease-out', fill: reverse ? 'forwards' : 'none'};
        // (One keyframe: the popup comes from it when it opens, and goes to it when it closes.)
        // (The scale is added after the transform that positions the element, so that it grows from the tip: the property
        // `scale` would come before that transform and move the popup towards the corner of the map.)
        this.el.animate({transform: 'scale(.92)', offset: +reverse, composite: 'add'}, timing);
        this.shade?.animate({opacity: 0, offset: +reverse}, timing);
        return this.box.animate({opacity: 0, offset: +reverse}, timing);
    }

    /** The main API draws the box and its tip as one shape (`GlassPopup` in host.ts). */
    protected outline() {}
}

export interface MarkerOptions { element?: HTMLElement; color?: string; anchor?: Anchor; offset?: PointLike; draggable?: boolean; scale?: number; className?: string; rotation?: number; rotationAlignment?: string; pitchAlignment?: string;
    /** The opacity of the marker (default `'1'`), and its opacity while the far side of the globe or 3D terrain hides its position (default `'0.2'`), as in MapLibre GL JS. */
    opacity?: string | number;
    opacityWhenCovered?: string | number;
    /** maplibre-compat only: places the marker on fractions of a pixel in every frame (default `false`: on fractions of a pixel during a move and on a whole pixel after it, as in MapLibre GL JS). */
    subpixelPositioning?: boolean;
}

/**
 * A pin for `overlay`, the default pin of `Marker` in the compat entry: a `div` with an SVG drop, 27 by 41 pixels at `scale` 1, filled with `color` (default
 * `'#3fb1ce'`). Each call makes a new element. Its anchor is `'bottom'`.
 * @param options `color` is a CSS color, and `scale` multiplies the size (default 1).
 * @returns A new element.
 */
export function defaultPin(options: {color?: string; scale?: number} = {}): HTMLElement { return pin(options, 41); }
/** The pin with its tip at `tip` pixels from the top of its 27 by 41 box: 41 for `defaultPin`, 35 for the pin of the compat `Marker`, as in MapLibre GL JS. */
export function pin(options: {color?: string; scale?: number}, tip: number): HTMLElement {
    const s = +(options.scale ?? 1) || 1, el = document.createElement('div');
    el.innerHTML = trustedHTML(`<svg width="${27 * s}" height="${41 * s}" viewBox="0 0 27 41">` +
        `<path d="M13.5 0C6 0 0 6 0 13.5 0 ${tip - 18} 13.5 ${tip} 13.5 ${tip}S27 ${tip - 18} 27 13.5C27 6 21 0 13.5 0z"/><circle cx="13.5" cy="13.5" r="5.5" fill="#fff"/></svg>`);
    // (The color can come from data: it is set as an attribute, never as HTML.)
    el.querySelector('path')!.setAttribute('fill', options.color ?? '#3fb1ce');
    // (A style property, not a `style` attribute in the HTML, which a strict `style-src` blocks.)
    el.querySelector('svg')!.style.cssText = 'display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))';
    return el;
}

export class Marker extends Overlay {
    protected el: HTMLElement;
    protected anchor: Anchor;
    private popup?: Popup | null;
    private draggable = false;
    /** True from the first arrow key of a drag with the keyboard to its `dragend`. */
    private keyDrag = false;
    /** Whether the tabindex of the element is the one that the marker set, which it removes again. */
    private ownTab = false;
    private endKeyDrag() { if (this.keyDrag) { this.keyDrag = false; this.fire('dragend'); } }
    // (The element takes the focus while the marker is draggable or has a popup. A tabindex of the element's own stays.)
    private focusable() {
        const live = this.draggable || !!this.popup, el = this.el;
        if (live && !el.hasAttribute('tabindex')) { el.tabIndex = 0; this.ownTab = true; }
        else if (!live && this.ownTab) { el.removeAttribute('tabindex'); this.ownTab = false; }
    }
    /** Whether the element is the default pin, which the marker made itself. */
    protected ownPin = false;
    protected makePin(options: MarkerOptions) { return defaultPin(options); }
    protected localize(map: Map) { if (this.ownPin) this.el.setAttribute('aria-label', ui(map, 'Marker.Title', 'Map marker')); }
    constructor(options: MarkerOptions = {}) {
        super();
        this.rotation = options.rotation ?? 0;
        this.rotationAlignment = options.rotationAlignment ?? 'auto';
        // (`auto` takes the value of `rotationAlignment` when it is set, as in MapLibre GL JS.)
        this.pitchAlignment = options.pitchAlignment && options.pitchAlignment !== 'auto' ? options.pitchAlignment : this.rotationAlignment;
        this.anchor = options.anchor ?? (options.element ? 'center' : 'bottom');
        this.offset = xy(options.offset ?? [0, 0]);
        if (options.element) this.el = options.element;
        else {
            this.el = this.makePin(options);
            // (As in MapLibre GL JS. An element of your own keeps the attributes that you gave it.)
            this.el.setAttribute('aria-label', 'Map marker');
            this.ownPin = true;
        }
        this.el.classList.add(...cls(this, 'marker').split(' '), ...(options.className?.split(' ').filter(Boolean) ?? []));
        this.el.style.zIndex = '1';
        this.setOpacity(options.opacity, options.opacityWhenCovered);
        // A marker whose position is on the far side of the globe, or behind 3D terrain, takes `opacityWhenCovered` and the
        // class `map-jr-marker-occluded` (and `maplibregl-marker-covered` in the compat entry), as in MapLibre GL JS. (`occludedOpacity` of the
        // main API sets `opacityWhenCovered`.) Otherwise the opacity stays as it is. A marker whose position is more than 100 px
        // outside the view is not tested, because the test of 3D terrain costs 40 height samples.
        // It keeps its opacity until it comes back.
        const place = this.update;
        this.update = () => {
            place();
            const map = this.map;
            if (!map || !this.lngLat || !map.inView(this.at!.x, this.at!.y, 100)) return;
            const covered = map.isLocationOccluded(this.lngLat);
            if (!covered && !this.isCovered) { if (this.opacityGiven) this.el.style.opacity = this.opacityShown; return; }
            this.isCovered = covered;
            this.el.style.opacity = covered ? this.opacityCovered : this.opacityShown;
            this.el.classList.toggle('map-jr-marker-occluded', covered);
            if (maplibreNames(this)) this.el.classList.toggle('maplibregl-marker-covered', covered);
        };
        // As in MapLibre GL JS, a click on a marker is also a `click` of the map, so that a popup with `closeOnClick` closes
        // (#198). The marker's own `click` comes before it. The map listens on its canvas only, so the marker fires the
        // event. The click that ends a drag does not get here (see `startDrag`).
        this.el.addEventListener('click', e => {
            const map = this.map;
            if (!map) return;
            // The marker fires `click` on itself first, with `originalEvent`, as in MapLibre GL JS (#676).
            this.fire('click', {originalEvent: e});
            const c = map.getContainer(), r = c.getBoundingClientRect(), sx = r.width / c.offsetWidth || 1, sy = r.height / c.offsetHeight || 1;
            const point = {x: (e.clientX - r.left) / sx - c.clientLeft, y: (e.clientY - r.top) / sy - c.clientTop};
            let prevented = false;
            // The popup opens or closes after the listeners of the map have run, which the compat entry can do later. A popup
            // that was open at the click is closed at the end, also when its own `closeOnClick` closed it first.
            const open = this.popup?.isOpen(), toggle = () => { if (this.popup && this.map === map && this.popup.isOpen() === open) this.togglePopup(); };
            const sent = map.fire('click', {point, lngLat: map.unproject(point), originalEvent: e, preventDefault() { prevented = true; }, get defaultPrevented() { return prevented; }});
            if (sent) sent.then(toggle, toggle); else toggle();
        });
        // With the keyboard: Enter or the space bar opens and closes the popup of the marker. The focus moves to the first
        // element of the open popup that takes it (the close button, when the content has none).
        this.el.addEventListener('keydown', e => {
            // (A key that bubbles from a child of the element, such as a button in it, belongs to that child.)
            if (!this.popup || e.target !== this.el || (e.key !== 'Enter' && e.key !== ' ')) return;
            const opens = !this.popup.isOpen();
            e.preventDefault(); e.stopPropagation(); this.togglePopup();
            // (The close button is the last candidate.)
            if (opens) this.popup.focusFirst();
        });
        // An arrow key moves a draggable marker that has the focus by 1 pixel (10 with Shift), with `dragstart` at the first key,
        // `drag` at each key and `dragend` when the key is released or the focus leaves, as in MapLibre GL JS.
        this.el.addEventListener('keydown', e => {
            const d = ({ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]} as Record<string, number[]>)[e.key], map = this.map, s = e.shiftKey ? 10 : 1;
            if (!d || !this.draggable || !map || !this.lngLat || e.target !== this.el || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault(); e.stopPropagation();
            const p = map.project(this.lngLat);
            this.setLngLat(map.unproject({x: p.x + d[0] * s, y: p.y + d[1] * s}));
            if (!this.keyDrag) { this.keyDrag = true; this.fire('dragstart'); }
            this.fire('drag');
        });
        this.el.addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) this.endKeyDrag(); });
        this.el.addEventListener('blur', () => this.endKeyDrag());
        this.el.addEventListener('pointerdown', e => this.startDrag(e));
        this.setDraggable(!!options.draggable);
    }
    // (A marker that is on a map leaves it first, and its open popup closes, as in MapLibre GL JS.)
    addTo(map: Map) { this.remove(); this.attach(map); return this; }
    remove() { this.keyDrag = false; this.popup?.remove(); this.detach(); return this; }
    // (A marker with a popup is a button for the keyboard and for assistive technology. An element that has a role or a
    // tab position of its own keeps it.)
    setPopup(popup?: Popup | null) {
        this.popup?.remove(); this.popup = popup;
        if (popup) {
            // A popup with no offset of its own clears the marker, as in MapLibre GL JS: the default pin gets an offset for each
            // anchor, and another element gets the offset of the marker (#4309).
            if (!('offset' in popup.options)) popup.setOffset(this.ownPin ? {top: [0, 0], 'top-left': [0, 0], 'top-right': [0, 0], bottom: [0, -38.1], 'bottom-left': [9.55, -34.15], 'bottom-right': [-9.55, -34.15], left: [13.5, -24.6], right: [-13.5, -24.6]} : [this.offset[0], this.offset[1]]);
            popup.opener = this.el;
            if (!this.el.hasAttribute('role')) this.el.setAttribute('role', 'button');
        }
        this.focusable();
        return this;
    }
    getPopup() { return this.popup; }
    togglePopup() {
        if (!this.popup || !this.map || !this.lngLat) return this;
        if (this.popup.isOpen()) this.popup.remove(); else this.popup.setLngLat(this.lngLat).addTo(this.map);
        return this;
    }
    setDraggable(on: boolean) {
        this.draggable = on; this.el.style.cursor = on ? 'grab' : ''; this.el.style.touchAction = on ? 'none' : '';
        if (!on) this.endKeyDrag();
        this.focusable();
        return this;
    }
    isDraggable() { return this.draggable; }
    getOffset() { return {x: this.offset[0], y: this.offset[1]}; }
    setOffset(offset: PointLike) { this.offset = xy(offset); this.update(); return this; }
    getRotation() { return this.rotation; }
    setRotation(degrees = 0) { this.rotation = degrees; this.update(); return this; }
    private opacityShown = '1';
    private opacityCovered = '0.2';
    private opacityGiven = false;
    private isCovered = false;
    /** Sets the opacity of the marker and its opacity while the far side of the globe or 3D terrain hides it; with no arguments, the defaults `'1'` and `'0.2'`, as in MapLibre GL JS. */
    setOpacity(opacity?: string | number, opacityWhenCovered?: string | number) {
        if (opacity === undefined && opacityWhenCovered === undefined) { this.opacityShown = '1'; this.opacityCovered = '0.2'; }
        if (opacity !== undefined) { this.opacityShown = String(opacity); this.opacityGiven = true; }
        if (opacityWhenCovered !== undefined) this.opacityCovered = String(opacityWhenCovered);
        this.update();
        return this;
    }
    getRotationAlignment() { return this.rotationAlignment; }
    setRotationAlignment(alignment = 'auto') { this.rotationAlignment = alignment; this.update(); return this; }
    /** With `map`, the marker lies on the ground of a map with pitch. `auto` takes the value of `rotationAlignment`, and `getPitchAlignment` returns that value. */
    getPitchAlignment() { return this.pitchAlignment; }
    setPitchAlignment(alignment?: string) { this.pitchAlignment = alignment && alignment !== 'auto' ? alignment : this.rotationAlignment; this.update(); return this; }
    // (The popup takes the position also while it is closed, as in MapLibre GL JS.)
    setLngLat(lngLat: LngLatLike) { super.setLngLat(lngLat); this.popup?.setLngLat(lngLat); return this; }

    private startDrag(e: PointerEvent) {
        if (!this.draggable || !this.map) return;
        e.stopPropagation();
        e.preventDefault();
        // Pointer positions in CSS pixels of the map, also when the container is scaled by a CSS transform (#234).
        const map = this.map, el = map.getContainer(), r = el.getBoundingClientRect(), sx = r.width / el.offsetWidth || 1, sy = r.height / el.offsetHeight || 1;
        const at = (ev: PointerEvent) => ({x: (ev.clientX - r.left) / sx, y: (ev.clientY - r.top) / sy});
        const start = map.project(this.lngLat!), p0 = at(e), dx = p0.x - start.x, dy = p0.y - start.y;
        // As in MapLibre GL JS, the drag starts once the pointer has moved 3 px (its default `clickTolerance`): a click
        // fires no drag events, and the click that follows a drag does not reach the marker.
        let dragging = false;
        const move = (ev: PointerEvent) => {
            const p = at(ev);
            if (!dragging && Math.hypot(p.x - p0.x, p.y - p0.y) < 3) return;
            // (The pointer is captured only when the drag starts: a capture at `pointerdown` would make the marker element
            // the target of the click, and a click listener on an element inside it would not run.)
            if (!dragging) { dragging = true; this.el.setPointerCapture(ev.pointerId); this.fire('dragstart'); }
            this.setLngLat(map.unproject({x: p.x - dx, y: p.y - dy})); this.fire('drag');
        };
        // (The three listeners end with the drag: `signal` removes them. They are on the window, so that a move off the
        // element before the capture still counts.)
        const stop = new AbortController(), signal = {signal: stop.signal, capture: true}, end = () => {
            stop.abort();
            if (!dragging) return;
            const eat = (ev: Event) => ev.stopImmediatePropagation();
            this.el.addEventListener('click', eat, {capture: true, once: true});
            setTimeout(() => this.el.removeEventListener('click', eat, {capture: true}));
            this.fire('dragend');
        };
        const own = (f: (ev: PointerEvent) => void) => (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) f(ev); };
        addEventListener('pointermove', own(move), signal);
        addEventListener('pointerup', own(end), signal);
        addEventListener('pointercancel', own(end), signal);
    }
}
