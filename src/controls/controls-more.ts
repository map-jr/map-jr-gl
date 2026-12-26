// The controls that an application adds itself (the control for the credits is in controls.ts, because the map adds it).
// They are a file of their own, so that a page that does not use them does not load them.
import type {Map} from '../page/map.ts';
import {Evented} from '../page/evented.ts';
import {trustedHTML} from '../page/trusted.ts';
import {cls, ui, toggleClass, maplibreNames, type Control, type ControlPosition} from './controls.ts';

export const svg = (path: string, extra = '') => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" ${extra}>${path}</svg>`;

/**
 * `name` gives the button the class name that MapLibre GL JS gives it (`map-jr-ctrl-zoom-in`, and `maplibregl-ctrl-zoom-in` in the compat
 * entry, for stylesheets and tests written for that library; the button takes the names of `group`, see `cls`).
 * The icon is in a span `map-jr-ctrl-icon` (`maplibregl-ctrl-icon`), as in that library. A page that sets a `background-image` on that span sees its image in
 * place of the library's icon, also when that CSS loads after the control.
 */
export function button(group: HTMLElement, name: string, label: string, icon: string, onClick: (e: MouseEvent) => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = cls(group, 'ctrl-' + name);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    const s = b.appendChild(document.createElement('span'));
    s.className = cls(group, 'ctrl-icon');
    s.innerHTML = trustedHTML(icon);
    // The page's CSS can arrive after the control (a bundler injects a <style>, a <link> loads later): check again when the
    // head gains a stylesheet or one loads (#770). `removeButtons` ends this when the control leaves the map (#5325).
    const check = () => {
        // (An element out of the page has no computed style.)
        if (b.isConnected) s.style.color = getComputedStyle(s).backgroundImage != 'none' ? 'transparent' : '';
    };
    const mo = new MutationObserver(() => requestAnimationFrame(check));
    mo.observe(document.head, {childList: true, subtree: true, characterData: true});
    document.addEventListener('load', check, true);
    stops.set(b, () => { mo.disconnect(); document.removeEventListener('load', check, true); });
    requestAnimationFrame(check);
    b.addEventListener('click', onClick);
    return group.appendChild(b);
}

/** The camera methods of the compat entry take the fields of the events of the move. The core ignores them. */
type EventMap = {[k in 'zoomIn' | 'zoomOut' | 'easeTo' | 'jumpTo']: (o: object, data: {originalEvent: Event}) => unknown};
const stops = new WeakMap<Element, () => void>();

/** Removes the element of a control, and what each of its buttons added to the document. */
export function removeButtons(el?: HTMLElement) {
    el?.querySelectorAll('button').forEach(b => stops.get(b)?.());
    el?.remove();
}

export function group(map: unknown, extraClass = ''): HTMLElement {
    const el = document.createElement('div');
    el.className = `${cls(map, 'ctrl', 'ctrl-group')} ${extraClass}`.trim();
    return el;
}

/**
 * Dragging the compass rotates the map with the sideways movement and pitches it with the vertical movement. A
 * movement of 3 pixels or less is a click, which resets the bearing; a longer drag does not.
 */
function dragCompass(map: Map, b: HTMLButtonElement, pitch: boolean) {
    let last: PointerEvent | null = null, dragged = false, bearing = 0, tilt = 0;
    b.style.touchAction = 'none';
    b.addEventListener('pointerdown', e => {
        if (e.button) return;
        last = e; dragged = false; bearing = map.getBearing(); tilt = map.getPitch();
        try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic event has no pointer to capture */ }
    });
    b.addEventListener('pointermove', e => {
        if (!last || e.pointerId !== last.pointerId) return;
        const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY;
        if (!dragged && Math.hypot(dx, dy) <= 3) return;
        // (A hand that holds still moves the pointer by a pixel back and forth: a movement under 2 pixels waits, so that
        // the map does not shake between two angles.)
        if (dragged && Math.abs(dx) < 2 && (!pitch || Math.abs(dy) < 2)) return;
        dragged = true;
        // A drag on the compass turns the map by 0.4 degrees of bearing for each pixel sideways (a drag to the right
        // decreases the bearing) and by 0.5 degrees of pitch for each pixel up. The owner decided on 2026-11-16 that the
        // compass keeps this method, while the rotate drag on the map follows MapLibre GL JS (#557). (0.8 degrees turned the map by more than a full turn on a drag across a map of 600 pixels. An angle around the
        // center of the button, as before #548, jumped by up to 180 degrees when the pointer passed near that center.)
        // The drag keeps its own bearing and pitch, as the engine does for that drag: with the worker renderer,
        // getBearing() returns the camera that the engine last reported, which a fast drag has already passed, and a turn
        // added to it was lost or went backwards.
        bearing -= dx * .4; tilt = Math.min(Math.max(tilt - dy / 2, map.getMinPitch()), map.getMaxPitch());
        (map as unknown as EventMap).jumpTo({bearing, ...pitch && {pitch: tilt}}, {originalEvent: e});
        last = e;
    });
    const end = () => { last = null; setTimeout(() => { dragged = false; }); };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('click', e => { if (dragged) { dragged = false; e.stopImmediatePropagation(); } }, true);
}

/** Zoom buttons and a compass that shows the map's rotation and resets it when clicked. Dragging the compass rotates the map. */
export class NavigationControl implements Control {
    private el?: HTMLElement;
    private update = () => {};
    private pitch: boolean;
    private roll: boolean;
    /**
     * With `visualizePitch: true`, the compass shows the pitch, dragging it also pitches the map, and a click resets the pitch and the roll, as in MapLibre GL JS (default false).
     * With `visualizeRoll: true` (the default, as in MapLibre GL JS), the compass also turns with the roll.
     */
    constructor(private options: {showZoom?: boolean; showCompass?: boolean; visualizePitch?: boolean; visualizeRoll?: boolean} = {}) { this.pitch = !!options.visualizePitch; this.roll = options.visualizeRoll !== false; }

    onAdd(map: Map) {
        // (In the main API, the compass is a round button of its own below the zoom buttons: the control is a column of two groups.)
        const glass = map.getContainer().classList.contains('map-jr-glass'), el = this.el = glass ? document.createElement('div') : group(map);
        if (glass) { el.className = cls(map, 'ctrl'); el.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center'; }
        let zoomIn: HTMLButtonElement | undefined, zoomOut: HTMLButtonElement | undefined, needle: SVGElement | null = null, icon: HTMLElement | undefined;
        if (this.options.showZoom !== false) {
            const zoom = glass ? el.appendChild(group(map)) : el;
            zoomIn = button(zoom, 'zoom-in', ui(map, 'NavigationControl.ZoomIn', 'Zoom in'), svg('<path d="M9 4v10M4 9h10"/>'), e => (map as unknown as EventMap).zoomIn({}, {originalEvent: e}));
            zoomOut = button(zoom, 'zoom-out', ui(map, 'NavigationControl.ZoomOut', 'Zoom out'), svg('<path d="M4 9h10"/>'), e => (map as unknown as EventMap).zoomOut({}, {originalEvent: e}));
        }
        let letter: SVGTextElement | null = null;
        if (this.options.showCompass !== false) {
            // The compass of the main API: a dial with heavy ticks at east, south and west, light ticks between them and
            // a mark of north on the rim, which turn with the map, and in the center the letter of the direction that the
            // map faces (the nearest of N, E, S and W), which stays upright.
            let ticks = '', light = '';
            for (let a = 30; a < 360; a += 30) {
                const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180), major = !(a % 90), r = major ? 6.6 : 8, at = (k: number) => `${+(12 + s * k).toFixed(2)} ${+(12 + c * k).toFixed(2)}`;
                if (major) ticks += `M${at(r)}L${at(10.4)}`; else light += `M${at(r)}L${at(10.4)}`;
            }
            const b = button(glass ? el.appendChild(group(map)) : el, 'compass', ui(map, 'NavigationControl.ResetBearing', 'Reset bearing to north'), glass
                ? `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><g><path d="${light}" stroke-width="1.1" opacity=".45"/><path d="${ticks}" stroke-width="1.2"/><path d="M12 .9l1.9 4.3h-3.8z" stroke="none"/></g><text x="12" y="12" text-anchor="middle" dominant-baseline="central" font-size="10" font-weight="600" font-family="system-ui,sans-serif" stroke="none"></text></svg>`
                : svg('<path d="M9 2.500 12 9H6z" fill="currentColor" stroke="none"/><path d="M9 15.500 6 9h6z" fill="currentColor" stroke="none" opacity=".35"/>'),
                // (With visualizePitch, a click also resets the roll, as resetNorthPitch of MapLibre GL JS does; without it, the roll stays, as with resetNorth.)
                e => (map as unknown as EventMap).easeTo({bearing: 0, ...this.pitch && {pitch: 0, roll: 0}}, {originalEvent: e}));
            needle = b.querySelector(glass ? 'g' : 'svg');
            icon = b.firstElementChild as HTMLElement;
            letter = b.querySelector('text');
            if (glass) needle!.style.transformOrigin = '12px 12px';
            dragCompass(map, b, this.pitch);
        }
        this.update = () => {
            if (zoomIn) zoomIn.disabled = map.getZoom() >= map.getMaxZoom();
            if (zoomOut) zoomOut.disabled = map.getZoom() <= map.getMinZoom();
            // (When the page draws the compass as the background of the span, the span turns, as in MapLibre GL JS.)
            // (As in MapLibre GL JS, the roll turns the compass on the screen, outside the tilt of the pitch.)
            const roll = this.roll ? map.getRoll() : 0, bearing = map.getBearing();
            // (With visualizePitch, the compass also grows by 1 / sqrt(cos(pitch)), as in MapLibre GL JS.)
            const pitch = this.pitch ? map.getPitch() : 0, grow = this.pitch ? `scale(${1 / Math.cos(pitch * Math.PI / 180) ** .5}) ` : '';
            if (needle) (icon!.style.color ? icon! : needle).style.transform = grow + (this.pitch && roll ? `rotate(${-roll}deg) rotateX(${pitch}deg) rotate(${-bearing}deg)` : `rotateX(${pitch}deg) rotate(${-bearing - roll}deg)`);
            if (letter) letter.textContent = 'NESW'[Math.round((bearing + 360) / 90) % 4];
        };
        map.on('move', this.update);
        this.update();
        return el;
    }
    onRemove(map: Map) { map.off('move', this.update); removeButtons(this.el); }
}

const units: Record<string, string> = {Meters: 'm', Kilometers: 'km', Feet: 'ft', Miles: 'mi', NauticalMiles: 'nm'};

export type ScaleUnit = 'metric' | 'imperial' | 'nautical';

/** A bar showing a round distance at the map's current scale, in `'metric'` (m, km), `'imperial'` (ft, mi) or `'nautical'` (nm) units. */
export class ScaleControl implements Control {
    private el?: HTMLElement;
    private update = () => {};
    /**
     * With the style sheet of MapLibre GL JS, which can load later, the scale has the line height of the map, as there (#5564). Without
     * it, the scale keeps its own (the owner's decision on #5455). Only that style sheet sets `clear`.
     */
    private lines = () => { const {el} = this; el?.classList.toggle('map-jr-scale-inherit', getComputedStyle(el).clear === 'both'); };
    /**
     * The style sheet changes the size of the scale, so this also sees one that loads while the map rests (#5580). Only a new
     * height or a new border and padding asks for the style, because each new length of the bar reports a size too. (In forced
     * colors the height stays.) The class is set in the next frame: a change of the size inside the callback is a
     * "ResizeObserver loop" error of the page.
     */
    private sized?: ResizeObserver;
    private unit: ScaleUnit;
    constructor(private options: {maxWidth?: number; unit?: ScaleUnit} = {}) { this.unit = options.unit ?? 'metric'; }
    getDefaultPosition(): ControlPosition { return 'bottom-left'; }
    /** Changes the unit of the bar, as `setUnit` of MapLibre GL JS does. */
    setUnit(unit: ScaleUnit) { this.unit = unit; this.update(); }

    onAdd(map: Map) {
        const el = this.el = document.createElement('div');
        el.className = cls(map, 'ctrl', 'ctrl-scale');
        const maxWidth = this.options.maxWidth ?? 100;
        let shown = '';
        this.update = () => {
            // As in MapLibre GL JS: the distance between the positions at the two ends of a bar at the center of the map, which
            // is right for the globe and for `identity` too.
            const box = map.getContainer(), y = box.clientHeight / 2, x = box.clientWidth / 2;
            const left = map.unproject([x - maxWidth / 2, y]), right = map.unproject([x + maxWidth / 2, y]);
            // (The bar is not longer than the globe or the container.)
            const barWidth = Math.min(maxWidth, Math.round(map.project(right).x - map.project(left).x), box.clientWidth);
            const metresPerPixel = left.distanceTo(right) / barWidth;
            if (!(metresPerPixel > 0 && isFinite(metresPerPixel))) return;
            // Pick the unit, then the largest 1/2/3/5 x 10^n distance that fits.
            let max = metresPerPixel * maxWidth, unit = 'Meters', perUnit = 1;
            if (this.unit === 'imperial') { max *= 3.28084; unit = 'Feet'; perUnit = 1 / 3.28084; if (max > 5280) { max /= 5280; unit = 'Miles'; perUnit = 1609.344; } } else if (this.unit === 'nautical') { max /= 1852; unit = 'NauticalMiles'; perUnit = 1852; } else if (max >= 1000) { max /= 1000; unit = 'Kilometers'; perUnit = 1000; }
            const pow = 10 ** Math.floor(Math.log10(max)), lead = max / pow, nice = (lead >= 5 ? 5 : lead >= 3 ? 3 : lead >= 2 ? 2 : 1) * pow;
            const px = nice * perUnit / metresPerPixel, width = px + 'px', text = `${nice >= 1 ? nice : +nice.toPrecision(1)}\u00a0${ui(map, 'ScaleControl.' + unit, units[unit])}`;
            // (Each write makes the browser lay out and paint the controls in that frame. A pan changes the length by parts
            // of a pixel, with the latitude, so the bar is written only when it looks different.)
            if (shown === (shown = px.toFixed(1) + text)) return;
            el.style.width = width;
            el.style.setProperty('--map-jr-scale', width); // (the length of the bar of the main API, which draws it after the text)
            el.textContent = text;
        };
        map.on('move', this.update);
        map.on('projectiontransition', this.update);
        let size: string | undefined;
        this.sized = new ResizeObserver(([e]) => {
            const box = e.borderBoxSize?.[0];
            if (size !== (size = box ? box.blockSize + ' ' + Math.round(box.inlineSize - e.contentRect.width) : '')) requestAnimationFrame(this.lines);
        });
        this.sized.observe(el);
        this.update();
        return el;
    }
    onRemove(map: Map) { map.off('move', this.update); map.off('projectiontransition', this.update); this.sized?.disconnect(); this.el?.remove(); }
}

/**
 * Toggles the map's container, or the element of the option `container`, in and out of fullscreen. Where the browser has no Fullscreen API (Safari on iPhone),
 * or with `pseudo: true`, the control gives the container the class `map-jr-pseudo-fullscreen`, which makes it fill
 * the window, as the "pseudo fullscreen" of MapLibre GL JS does.
 */
export class FullscreenControl implements Control {
    private el?: HTMLElement;
    private pseudo: boolean;
    private full = false;
    private restoreGestures = false;
    private container?: HTMLElement;
    /** `container` is the element that goes fullscreen (default: the map's container), as in MapLibre GL JS. */
    constructor(options: {container?: HTMLElement; pseudo?: boolean} = {}) {
        this.container = options.container;
        this.pseudo = !!options.pseudo;
    }
    /** Called when the container enters or leaves fullscreen (the compat entry fires its events here). */
    protected changed(_on: boolean) {}
    onAdd(map: Map) {
        const el = this.el = group(map), c = this.container || map.getContainer();
        const native = () => !this.pseudo && !!c.requestFullscreen && !!document.exitFullscreen;
        const set = (on: boolean) => {
            if (on === this.full) return;
            this.full = on;
            name();
            // As in MapLibre GL JS, `cooperativeGestures` (compat entry) is off while the map fills the screen.
            const cg = (map as {cooperativeGestures?: {isEnabled(): boolean; enable(): void; disable(): void}}).cooperativeGestures;
            if (cg) {
                if (on) { this.restoreGestures = cg.isEnabled(); cg.disable(); } else if (this.restoreGestures) { this.restoreGestures = false; cg.enable(); }
            }
            this.changed(on);
        };
        const b = button(el, 'fullscreen', '', svg('<path d="M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4"/>'), () => {
            if (native() && !c.classList.contains('map-jr-pseudo-fullscreen')) {
                Promise.resolve(this.full ? document.exitFullscreen() : c.requestFullscreen()).catch(() => {});
            } else {
                set(toggleClass(c, 'pseudo-fullscreen', undefined, map));
                map.resize();
            }
        });
        // The name of the button says what a press does now, and `aria-pressed` says whether the map fills the screen.
        const name = () => {
            b.title = this.full ? ui(map, 'FullscreenControl.Exit', 'Exit fullscreen') : ui(map, 'FullscreenControl.Enter', 'Enter fullscreen');
            b.setAttribute('aria-label', b.title);
            b.setAttribute('aria-pressed', String(this.full));
            toggleClass(b, 'ctrl-shrink', this.full, map);
            // As in MapLibre GL JS, the state name replaces the base name `maplibregl-ctrl-fullscreen` (the `map-jr-` name stays).
            if (maplibreNames(map)) b.classList.toggle('maplibregl-ctrl-fullscreen', !this.full);
        };
        name();
        this.change = () => set((c.getRootNode() as Document | ShadowRoot).fullscreenElement === c);
        document.addEventListener('fullscreenchange', this.change);
        this.cleanup = () => { if (c.classList.contains('map-jr-pseudo-fullscreen')) { toggleClass(c, 'pseudo-fullscreen', false, map); map.resize(); } set(false); };
        return el;
    }
    private change = () => {};
    private cleanup = () => {};
    onRemove() { removeButtons(this.el); document.removeEventListener('fullscreenchange', this.change); this.cleanup(); }
}

/** A button that turns 3D terrain on and off. The options are those of `setTerrain`, as in MapLibre. */
export class TerrainControl implements Control {
    private el?: HTMLElement;
    constructor(public options: {source: string; exaggeration?: number}) {}
    onAdd(map: Map) {
        const el = this.el = group(map);
        const b = button(el, 'terrain', '', svg('<path d="M1.500 14.500l5-8 3 4.500 2-3 5 6.500z"/>'), () => { map.setTerrain(map.getTerrain() ? null : this.options); name(); });
        const name = () => { const on = !!map.getTerrain(); b.title = ui(map, on ? 'TerrainControl.Disable' : 'TerrainControl.Enable', on ? 'Disable terrain' : 'Enable terrain'); b.setAttribute('aria-label', b.title); toggleClass(b, 'ctrl-terrain-enabled', on, map); if (maplibreNames(map)) b.classList.toggle('maplibregl-ctrl-terrain', !on); };
        name();
        // The label follows a setTerrain or setStyle call of the app, as in MapLibre GL JS.
        map.on('terrain', name);
        map.on('styledata', name);
        this.off = () => { map.off('terrain', name); map.off('styledata', name); };
        return el;
    }
    private off = () => {};
    onRemove() { this.off(); removeButtons(this.el); }
}

/**
 * A button that switches the projection between the globe and Mercator, as `GlobeControl` of MapLibre GL JS does
 * (`setProjection({type: 'globe'})` and back). The button has the class `ctrl-globe-enabled` while the projection is
 * `globe`.
 */
export class GlobeControl implements Control {
    private el?: HTMLElement;
    private map?: Map;
    private b?: HTMLButtonElement;
    onAdd(map: Map) {
        const el = this.el = group(map);
        this.map = map;
        this.b = button(el, 'globe', '', svg('<circle cx="9" cy="9" r="6.500"/><ellipse cx="9" cy="9" rx="2.750" ry="6.500"/><path d="M2.500 9h13"/>'),
            () => { map.setProjection({type: map.getProjection()?.type === 'globe' ? 'mercator' : 'globe'}); this.show(); });
        this.show();
        map.on('styledata', this.show);
        map.on('projectiontransition', this.show);
        return el;
    }
    onRemove() {
        this.map?.off('styledata', this.show);
        this.map?.off('projectiontransition', this.show);
        removeButtons(this.el);
        this.map = undefined;
    }
    getDefaultPosition(): ControlPosition { return 'top-right'; }
    private show = () => {
        const b = this.b, map = this.map;
        if (!b || !map) return;
        const on = map.getProjection()?.type === 'globe';
        // (MapLibre gives the button one of the two classes. The names of this library come with them: see `toggleClass`.)
        toggleClass(b, 'ctrl-globe', !on, map);
        toggleClass(b, 'ctrl-globe-enabled', on, map);
        b.title = ui(map, on ? 'GlobeControl.Disable' : 'GlobeControl.Enable', on ? 'Disable globe' : 'Enable globe');
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(on));
    };
}

/**
 * MapLibre shows its logo with this control. This library has no logo, so the control adds an empty element. The option
 * `compact` has no effect and writes one warning.
 */
export class LogoControl implements Control {
    private el?: HTMLElement;
    constructor(public options: {compact?: boolean} = {}) {
        if (__DEV__ && options.compact !== undefined) noEffect('LogoControl', 'compact', ' This library has no logo. Remove the option.');
    }
    onAdd() { return this.el = document.createElement('div'); }
    onRemove() { this.el?.remove(); }
    getDefaultPosition(): ControlPosition { return 'bottom-left'; }
}

/** Whether `map` is one of the main API, whose container has the class `map-jr-glass` of host.ts: the control then draws the position as a live point (#4364). */
const isMain = (map: Map) => map.getContainer().classList.contains('map-jr-glass');
/**
 * Moves the map to the user's position (after the browser's permission prompt). It fires `geolocate`, `error` or
 * `outofmaxbounds` on itself, as MapLibre GL JS does, `geolocate` also on the map, and `error` also on a map of the main API.
 *
 * With `trackUserLocation`, the button turns tracking on and off, as in MapLibre GL JS 6.17. The control follows the
 * position (`watchPosition`) and keeps the map on it until the map moves for another reason, which fires
 * `trackuserlocationend` and `userlocationlostfocus`. A click then returns to the position and fires
 * `trackuserlocationstart` and `userlocationfocus`. `showUserLocation` (default `true`) shows a dot at the position (in the
 * main API only while tracking is on), and `showAccuracyCircle` (default `true`) a circle around it whose radius is `coords.accuracy` in meters at
 * the current zoom and latitude, as MapLibre GL JS draws it (the element has the class
 * `map-jr-user-location-accuracy-circle`). As in MapLibre GL JS, the circle is never shown when `showUserLocation` is
 * `false`. With `zoom`, the map zooms in to it. Without it, the map fits the accuracy circle with `fitBounds`
 * and `fitBoundsOptions` (default `{maxZoom: 15}`, replaced as a whole when given), as MapLibre GL JS does. With `zoomToUserAccuracy: false` (default `true`), the map keeps its zoom and moves to the position with `flyTo`, or with `easeTo` when `fitBoundsOptions.linear` is set, and the other `fitBoundsOptions` such as `duration` and `padding`. The code of tracking (geolocate-track.ts) loads on demand at the first click, so the first step of tracking happens once that file has loaded.
 *
 * In a map of the main API (`geolocate()` of `@map-jr/map-jr-gl/controls`), the dot and the accuracy circle are a point of
 * a live source in the canvas that glides to each new position, and the camera follows that point while tracking is
 * locked (#4364). The elements above are those of the compat entry.
 */
export class GeolocateControl extends Evented implements Control {
    private el?: HTMLElement;
    private map?: Map;
    private b?: HTMLButtonElement;
    private t?: Promise<{click(): void; once(p?: GeolocationPosition | null): void; remove(): void}>;
    constructor(private options: {zoom?: number; positionOptions?: PositionOptions; trackUserLocation?: boolean; showUserLocation?: boolean; showAccuracyCircle?: boolean; zoomToUserAccuracy?: boolean; fitBoundsOptions?: Parameters<Map['fitBounds']>[1] & Record<string, unknown>} = {}) {
        super();
    }
    onAdd(map: Map) {
        this.map = map;
        const el = this.el = group(map);
        const b = this.b = button(el, 'geolocate', ui(map, 'GeolocateControl.FindMyLocation', 'Find my location'), svg('<circle cx="9" cy="9" r="4"/><path d="M9 1.500v3M9 13.500v3M1.500 9h3M13.500 9h3"/>'), () => this.trigger());
        if (!('geolocation' in navigator)) { b.disabled = true; b.title = ui(map, 'GeolocateControl.LocationNotAvailable', 'Location not available'); b.setAttribute('aria-label', b.title); }
        if (this.options.trackUserLocation) b.setAttribute('aria-pressed', 'false');
        return el;
    }
    /**
     * Without `trackUserLocation`, asks for the position once. With it, turns tracking on or off as a click does.
     * Returns `false` when the control is not on a map or the browser has no geolocation.
     */
    trigger() {
        const map = this.map, b = this.b, o = this.options;
        if (!map || !b || !('geolocation' in navigator)) return false;
        const live = isMain(map), track = (run: (t: Awaited<NonNullable<typeof this.t>>) => void) => {
            const host = {
                fire: (type: string) => this.fire(type),
                found: (p: GeolocationPosition) => this.found(map, p, false),
                failed: (e: {code: number; message: string}) => this.failed(map, e),
                follow: (p: GeolocationPosition) => this.follow(map, p),
            };
            (this.t ??= import('./geolocate-track.ts').then(m => m.tracker(host, map, b, o.positionOptions, o.showUserLocation !== false, o.showAccuracyCircle !== false, live)))
                .then(t => { if (this.map === map) run(t); }, e => console.error('[map-jr-gl] E10042 GeolocateControl: the code of the control could not be loaded. Check that the files of the library are served.', e));
        };
        if (o.trackUserLocation) { track(t => t.click()); return true; }
        // (As in MapLibre GL JS, the compat entry shows the dot and the circle at this position too, #5446. `geolocate()` of the main API shows them while it tracks the position.)
        const show = (p?: GeolocationPosition | null) => { if (!live && o.showUserLocation !== false && (p || this.t)) track(t => t.once(p)); };
        b.disabled = true;
        navigator.geolocation.getCurrentPosition(p => { b.disabled = false; show(this.found(map, p, true) ? p : null); }, e => { b.disabled = false; if (e.code !== 1) show(); this.failed(map, e); }, o.positionOptions);
        return true;
    }
    private found(map: Map, p: GeolocationPosition, move: boolean) {
        if (this.map !== map) return false;
        const {longitude: x, latitude: y} = p.coords, m = map.getMaxBounds();
        if (m && (x < m.getWest() || x > m.getEast() || y < m.getSouth() || y > m.getNorth())) { this.fire('outofmaxbounds', {coords: p.coords, timestamp: p.timestamp}); return false; }
        if (move) this.follow(map, p);
        this.fire('geolocate', {coords: p.coords, timestamp: p.timestamp});
        map.fire('geolocate', {coords: p.coords});
        return true;
    }
    private failed(map: Map, err: {code: number; message: string}) {
        if (this.map !== map) return;
        this.fire('error', {code: err.code, message: err.message});
        // (`onError` of the main API gets it. MapLibre GL JS fires it on the control only, #5456. A browser can leave the message empty.)
        if (!isMain(map)) return;
        const error = err.message ? new Error(err.message) : new Error(`[map-jr-gl] E95321 geolocate(): the browser gave no position (code ${err.code}). Check that the location service of the device is on, and try again.`);
        map.fire('error', {error: Object.assign(error, {cause: err})});
    }
    private follow(map: Map, p: GeolocationPosition) {
        const {longitude: x, latitude: y, accuracy} = p.coords, o = this.options;
        // As in MapLibre GL JS, the events of the move carry `geolocateSource`, so that the tracker does not take this move for the user's (`movestart` of the compat entry fires inside the call).
        const data = {geolocateSource: true}, m = map as unknown as {easeTo(o: object, d: object): void, flyTo(o: object, d: object): void, fitBounds(b: object, o: object, d: object): void};
        if (o.zoom !== undefined) { m.easeTo({duration: 1200, center: [x, y], zoom: Math.max(map.getZoom(), o.zoom)}, data); return; }
        // As in MapLibre GL JS: with zoomToUserAccuracy false, keep the zoom and fly (or ease when linear) with fitBoundsOptions.
        if (o.zoomToUserAccuracy === false) {
            const {linear, maxZoom: _, ...f} = o.fitBoundsOptions ?? {}, c = {...f, center: [x, y] as [number, number], bearing: map.getBearing(), zoom: map.getZoom()};
            if (linear) m.easeTo(c, data); else m.flyTo(c, data);
            return;
        }
        // As in MapLibre GL JS: fit the accuracy circle (meters); a given fitBoundsOptions replaces the default as a whole.
        const r = (accuracy || 0) / 111320, rx = r / Math.max(Math.cos(y * Math.PI / 180), 1e-6);
        m.fitBounds([x - rx, y - r, x + rx, y + r], {bearing: map.getBearing(), ...(o.fitBoundsOptions ?? {maxZoom: 15})}, data);
    }
    onRemove() {
        this.t?.then(t => t.remove(), () => {});
        this.t = undefined;
        removeButtons(this.el); this.map = undefined;
    }
}
declare const __DEV__: boolean;
// (Warnings are once per page, as the other warnings for options with no effect. Development build only, #2133.)
const warned: Record<string, 1> = {};
/** One warning for an option of a control that is accepted and has no effect. */
function noEffect(control: string, option: string, instead = '') {
    if (warned[option]) return;
    warned[option] = 1;
    console.warn(`[map-jr-gl] E10090 ${control}: the option ${option} has no effect.${instead}`);
}
