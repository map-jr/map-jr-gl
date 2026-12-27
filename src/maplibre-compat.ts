export {Map, Map as MapLibreMap} from './compat/compat-map.ts';
export {InteractionHandler, type RenderedFeature, type PointLike, type FeatureOptions, type FeaturePlace} from './page/map.ts';
export {addProtocol, removeProtocol, type ProtocolFunction} from './page/protocols.ts';
import {addLngLatBoundsMethods} from './compat/lnglat-extras.ts';
addLngLatBoundsMethods();
export {LngLat, LngLatBounds, type LngLatInput, type LngLatBoundsInput} from './geo/lnglat.ts';
export type {Anchor} from './style/markers.ts';
export type {FeatureQuery} from './engine/engine.ts';
export type {FontFaces} from './style/resolve.ts';
export type {QueriedFeature} from './tiles/query.ts';
export type {LngLatLike} from './geo/geo.ts';
export {AttributionControl, type Control, type ControlPosition} from './controls/controls.ts';
export {plugin, type PluginControl, type PluginOptions} from './compat/plugin.ts';
// (These classes load up front, about 4.1 KB gzip, although the main entry loads them on demand. A page constructs them
// with `new` and MapLibre GL JS calls `onAdd` and their methods synchronously, and 11 of 65 packages use them; #3166.)
export {NavigationControl, ScaleControl, GeolocateControl, TerrainControl, LogoControl} from './controls/controls-more.ts';
export type {MarkerOptions, PopupOptions} from './page/overlays.ts';
import {pin, xy, Marker as CoreMarker, Popup as CorePopup, type MarkerOptions, type PopupOffset, type PopupOptions} from './page/overlays.ts';
import {setPageHTML} from './page/trusted.ts';
/** Options of MapLibre GL JS that `Marker` and `Popup` accept with no effect: each warns once per page. */
const noEffect: Record<string, 1> = {};
const accepted = (type: string, options: Record<string, unknown>, names: string[]) => {
    if (__DEV__) for (const n of names) if (options[n] !== undefined && !noEffect[n]) {
        noEffect[n] = 1;
        console.warn(`[map-jr-gl] E11510 ${type}: the option ${n} has no effect. Remove it; see "Options with no effect" in docs/migrate/maplibre-differences.md.`);
    }
};
import {toLngLat, type LngLatLike as Where} from './geo/geo.ts';
import type {Map as CoreMap, PointLike} from './page/map.ts';
/** The position on the copy of the world that the map draws the overlay at, as in MapLibre GL JS (see `shownLng`; #4311). */
const shown = (map?: CoreMap, at?: [number, number]): [number, number] | undefined => {
    const lng = map && at && (map as CompatMap).shownLng(at[0]);
    return lng === undefined || lng === at![0] ? at : [lng, at![1]];
};
/**
 * The popup of the core with the options `focusAfterOpen`, `closeOnMove`, `trackPointer` and `subpixelPositioning` of
 * MapLibre GL JS. `locationOccludedOpacity` has no effect.
 */
export class Popup extends CorePopup {
    /** The elements also have the `maplibregl-*` class names (see `cls`). */
    get _maplibreClasses() { return true; }
    /** The pointer position while the popup follows the pointer, `null` before the first mouse move, `undefined` otherwise. */
    private pointer?: [number, number] | null;
    /** The camera when the popup opened. A move closes it only when the camera differs (the engine reports a jumpTo later). */
    private camera = '';
    private view = () => { const m = this.map!; return '' + [m.getCenter().toArray(), m.getZoom(), m.getBearing(), m.getPitch()]; };
    private moved = () => { if (this.view() !== this.camera) this.remove(); };
    private follow = (e: any) => { this.pointer = [e.point.x, e.point.y]; this.el.style.visibility = ''; this.update(); };
    private hide = () => { this.el.style.visibility = 'hidden'; };
    constructor(options: PopupOptions = {}) {
        super(options);
        accepted('Popup', options as any, ['locationOccludedOpacity']);
        const position = this.update;
        this.update = () => {
            if (this.pointer === null) { this.shown(); return; }
            this.lngLat = this.map && this.pointer ? toLngLat(this.map.unproject(this.pointer)) : shown(this.map, this.lngLat);
            position();
        };
        this.round = options.subpixelPositioning ? Number : Math.round;
        if (options.trackPointer) this.trackPointer();
    }
    /** A popup that follows the pointer is on the page, hidden, from `addTo`, before it has a position, as in MapLibre GL JS. */
    protected shown() {
        const c = this.pointer === null && this.map?.getContainer();
        if (!c || !this.filled) return super.shown();
        if (this.el.parentNode !== c) c.appendChild(this.el);
        return true;
    }
    setSubpixelPositioning(value: boolean) { this.options.subpixelPositioning = value; this.round = value ? Number : Math.round; this.update(); }
    /** Sets the distance in pixels from the edges of the map inside which the popup changes its anchor to stay in view. */
    setPadding(padding?: PopupOptions['padding']) { this.options.padding = padding; this.update(); }
    /**
     * Puts the popup at the mouse pointer and moves it with the pointer, until `setLngLat` is called. The popup is hidden
     * until the first mouse move and while the pointer is outside the map. It does not catch clicks, and a touch does not move it.
     */
    trackPointer() { return this.track(null); }
    setLngLat(lngLat: Where) {
        if (this.pointer !== undefined) this.track();
        return super.setLngLat(lngLat);
    }
    /** Starts (`null`) or ends (`undefined`) following the pointer. */
    private track(pointer?: null) {
        const on = (this.pointer = pointer) === null;
        this.el.style.visibility = on ? 'hidden' : '';
        this.box.style.pointerEvents = this.clicks = on ? 'none' : 'auto';
        this.el.classList.toggle('maplibregl-popup-track-pointer', on);
        this.listen();
        return this;
    }
    /** Listens to the pointer while the popup follows it. */
    private listen(on = this.pointer !== undefined) {
        const map = this.map;
        if (!map) return;
        // The classes of MapLibre GL JS: its CSS hides the popup while a button is down and gives the map the cursor `pointer`.
        map.getContainer().classList.toggle('maplibregl-track-pointer', on);
        for (const [type, fn] of [['mousemove', this.follow], ['mouseout', this.hide]] as const) { map.off(type, fn); if (on) map.on(type, fn); }
    }
    private focused() { if (this.isOpen() && this.options.focusAfterOpen !== false) this.focusFirst(); return this; }
    // (The members below are those of MapLibre GL JS that the main API does not use: they are here and not in the
    // popup of the core, so that the page script of the main entry does not have them, #4686.)
    setText(text: string) { this.fill(text); return this.focused(); }
    /** Sets HTML content. As in MapLibre, the caller is responsible for it being safe. */
    setHTML(html: string) { const e = document.createElement('div'); setPageHTML(e, html); this.fill(...e.childNodes); return this.focused(); }
    getAnchor() { return this.anchor; }
    setOffset(offset?: PopupOffset) { this.options.offset = offset; this.applyAnchor(this.anchor); this.update(); return this; }
    setMaxWidth(maxWidth: string) { this.options.maxWidth = this.box.style.maxWidth = maxWidth; return this; }
    /** The CSS max-width of the box while the popup is on the page (default `'240px'`), and `undefined` otherwise, as in MapLibre GL JS. */
    getMaxWidth() { return this.isOpen() && this.el.parentNode ? this.box.style.maxWidth : undefined; }
    getElement() { return this.el; }
    addClassName(name: string) { this.el.classList.add(name); return this; }
    removeClassName(name: string) { this.el.classList.remove(name); return this; }
    toggleClassName(name: string) { return this.el.classList.toggle(name); }
    setDOMContent(node: Node) { super.setDOMContent(node); return this.focused(); }
    addTo(map: CoreMap) {
        super.addTo(map);
        this.listen();
        if (this.options.closeOnMove) { this.camera = this.view(); map.on('move', this.moved); }
        return this.focused();
    }
    remove() {
        if (this.isOpen()) { this.map!.off('move', this.moved); this.listen(false); }
        this.el.classList.remove('maplibregl-popup-track-pointer');
        return super.remove();
    }
}
import {FullscreenControl as CoreFullscreen} from './controls/controls-more.ts';
import {Evented} from './page/evented.ts';
export {Evented};
/**
 * The marker of the core with the private members `_map` and `_lngLat` that wrappers for MapLibre GL JS read, and the
 * option `subpixelPositioning` of MapLibre GL JS.
 */
export class Marker extends CoreMarker {
    /** The elements also have the `maplibregl-*` class names (see `cls`). */
    get _maplibreClasses() { return true; }
    // The pin of the compat entry has its tip 35 pixels from the top of its box, as in MapLibre GL JS.
    protected override makePin(options: MarkerOptions) { return pin(options, 35); }
    // The default pin has the anchor `center` and the offset [0, -14], as in MapLibre GL JS. The main entry keeps `bottom` and [0, 0].
    constructor(options: MarkerOptions = {}) {
        super(options.element ? options : {...options, anchor: options.anchor ?? 'center', offset: options.offset ?? [0, -14]});
        const place = this.update;
        this.update = () => { this.lngLat = shown(this.map, this.lngLat); place(); };
        this.setSubpixelPositioning(!!options.subpixelPositioning);
        this.el.classList.add('maplibregl-marker-anchor-' + this.anchor);
    }
    /** Sets whether the marker can be dragged. The class `maplibregl-marker-draggable` follows it. */
    setDraggable(on: boolean) { super.setDraggable(on); this.el.classList.toggle('maplibregl-marker-draggable', on); return this.access(); }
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
        return this.access();
    }
    /**
     * The default pin has the role `button` while it is draggable or has a popup, and the role `img` otherwise, as in MapLibre GL JS.
     * An element of your own keeps its role.
     */
    private access() {
        const live = this.isDraggable() || !!this.getPopup(), el = this.el;
        if (this.ownPin) el.setAttribute('role', live ? 'button' : 'img');
        return this;
    }
    /**
     * Places the marker on fractions of a pixel (`true`) or on whole pixels (`false`, the default). As in MapLibre GL JS,
     * a marker without it is on fractions of a pixel while the map moves and on a whole pixel after `moveend` (#2160), and `setLngLat` rounds even while the map moves (#2226).
     */
    setSubpixelPositioning(value: boolean) { this.round = value ? Number : v => this.map?.isMoving() && !this.rounding ? v : Math.round(v); this.update(); return this; }
    /** True while `setLngLat` updates the position: MapLibre GL JS rounds that update even while the map moves (#2226). */
    private rounding = false;
    setLngLat(lngLat: Where) { this.rounding = true; try { return super.setLngLat(lngLat); } finally { this.rounding = false; } }
    protected attach(map: CoreMap) { super.attach(map); map.on('moveend', this.update); }
    protected detach() { this.map?.off('moveend', this.update); super.detach(); }
    get _map() { return this.map; }
    get _lngLat() { return this.getLngLat(); }
    // (The members below are those of MapLibre GL JS that the main API does not use: they are here and not in the
    // marker of the core, so that the page script of the main entry does not have them, #4686.)
    /** The offset as a `Point`, as in MapLibre GL JS. */
    getOffset() { return new Point(this.offset[0], this.offset[1]); }
    setOffset(offset: PointLike) { this.offset = xy(offset); this.update(); return this; }
    getPopup() { return this.popup; }
    isDraggable() { return this.draggable; }
    getRotation() { return this.rotation; }
    setRotation(degrees = 0) { this.rotation = degrees; this.update(); return this; }
    getRotationAlignment() { return this.rotationAlignment; }
    setRotationAlignment(alignment = 'auto') { this.rotationAlignment = alignment; this.update(); return this; }
    /** With `map`, the marker lies on the ground of a map with pitch. `auto` takes the value of `rotationAlignment`, and `getPitchAlignment` returns that value. */
    getPitchAlignment() { return this.pitchAlignment; }
    setPitchAlignment(alignment?: string) { this.pitchAlignment = alignment && alignment !== 'auto' ? alignment : this.rotationAlignment; this.update(); return this; }
    getElement() { return this.el; }
    addClassName(name: string) { this.el.classList.add(name); }
    removeClassName(name: string) { this.el.classList.remove(name); }
    toggleClassName(name: string) { return this.el.classList.toggle(name); }
}
/** The control of the core with `on`, `off` and `once`. It fires `fullscreenstart` and `fullscreenend` on itself, as in MapLibre GL JS. */
export class FullscreenControl extends CoreFullscreen {
    private events = new Evented();
    on(type: string, fn: (e: any) => void) { return this.events.on(type, fn); }
    off(type: string, fn: (e: any) => void) { this.events.off(type, fn); return this; }
    once(type: string, fn: (e: any) => void) { this.events.once(type, fn); return this; }
    protected override changed(on: boolean) { this.events.fire(on ? 'fullscreenstart' : 'fullscreenend', {target: this}); }
}
export {Point, AJAXError} from './compat/compat-map.ts';
import {Point, AJAXError} from './compat/compat-map.ts';
import {LogoControl as Empty, GlobeControl} from './controls/controls-more.ts';
export {GlobeControl};
export {GPUInitializationError} from './compat/gpu-error.ts';
import {mercX, mercY, lngFromMerc, latFromMerc, EARTH_CIRCUMFERENCE as EARTH} from './geo/geo.ts';
import {LngLat as Position} from './geo/lnglat.ts';
/**
 * A position in the coordinates of Web Mercator, as in MapLibre GL JS: x and y run from 0 to 1 from the north-west
 * corner of the world to the south-east corner, and z is a height in the same units. Custom layers use it.
 */
export class MercatorCoordinate {
    constructor(public x: number, public y: number, public z = 0) {}
    /** The position of a longitude and latitude at a height in meters (default 0). */
    static fromLngLat(lngLat: Where, altitude = 0) {
        const [lng, lat] = toLngLat(lngLat);
        return new MercatorCoordinate(mercX(lng), mercY(lat), altitude / (EARTH * Math.cos(lat * Math.PI / 180)));
    }
    toLngLat() { return new Position(lngFromMerc(this.x), latFromMerc(this.y)); }
    /** The height in meters. */
    toAltitude() { return this.z * EARTH * Math.cos(latFromMerc(this.y) * Math.PI / 180); }
    /** The length of one meter at this position, in the units of x, y and z. */
    meterInMercatorCoordinateUnits() { return 1 / EARTH / Math.cos(latFromMerc(this.y) * Math.PI / 180); }
}
// In the development build only, reading a member of MapLibre GL JS that a class here does not have warns once (see
// `watchMembers` in src/page/mistakes.ts). The production build has none of this.
import {watchMembers} from './page/mistakes.ts';
import {Map as CompatMap} from './compat/compat-map.ts';
import {AttributionControl as Attribution} from './controls/controls.ts';
import {NavigationControl as Navigation, ScaleControl as Scale, GeolocateControl as Geolocate, TerrainControl as Terrain} from './controls/controls-more.ts';
declare const __DEV__: boolean;
if (__DEV__) watchMembers({Map: CompatMap, Marker, Popup, FullscreenControl, GlobeControl, NavigationControl: Navigation, ScaleControl: Scale, GeolocateControl: Geolocate, TerrainControl: Terrain, AttributionControl: Attribution, LogoControl: Empty});
export {configure, supported, type LoadOptions} from './page/loader.ts';
export {addProjection, importScriptInWorkers, removeProjection} from './page/projection-stubs.ts';
export type {FlatProjection, ProjectionCRS, ProjectionConverter, TileMatrixSet} from './geo/geo.ts';
export type * from './compat/compat-types.ts';

// Functions that code for MapLibre GL JS calls on the module. Here they set the same things through `configure`, or
// they do nothing because the library has no need of them.
import {configure as set, supported} from './page/loader.ts';
import {addProjection, importScriptInWorkers, removeProjection} from './page/projection-stubs.ts';
import {protocols} from './page/protocols.ts';
declare const __VERSION__: string; // the version of package.json, set by the build
declare const __MAPLIBRE_VERSION__: string; // the version of the installed maplibre-gl, set by the build
let workerUrl = '', workerCount = 0, imageRequests = 16;
/** The version of MapLibre GL JS that this entry follows: a plugin that asks for a version turns on what that version has (#5405). */
export const getVersion = () => __MAPLIBRE_VERSION__;
/** The version of Map Jr. GL. */
export const libraryVersion: string = __VERSION__;
/** A URL of MapLibre GL JS's worker file (`maplibre-gl-worker.mjs`, `maplibre-gl-csp-worker.js`) or a `blob:` URL (a wrapper such as
 * `@maptiler/sdk` passes a blob that imports that file) is ignored with one warning: that file cannot run here, and the library
 * finds its own worker file. */
let warned = 0;
export const setWorkerUrl = (url: string) => {
    if (/maplibre-gl[^/]*worker/i.test(String(url)) || String(url).startsWith('blob:')) {
        if (__DEV__ && !warned++) console.warn('[map-jr-gl] E241 setWorkerUrl(): this is the worker file of MapLibre GL JS or a blob: URL, which this library cannot use. Remove the call; the library finds map-jr-gl-worker.js itself.');
        return;
    }
    workerUrl = url; set({workerUrl: url});
};
export const getWorkerUrl = () => workerUrl;
export const setWorkerCount = (count: number) => { workerCount = count; set({tileWorkers: count}); };
export const getWorkerCount = () => workerCount;
/** Accepted for compatibility. The browser limits the number of requests. */
export const setMaxParallelImageRequests = (count: number) => { imageRequests = count; };
export const getMaxParallelImageRequests = () => imageRequests;
/** Accepted for compatibility. The browser draws right-to-left text; no plugin is loaded. */
export const setRTLTextPlugin = (_url: string, _lazy?: boolean) => Promise.resolve();
export const getRTLTextPluginStatus = () => 'loaded';
/**
 * Sets the Trusted Types policy that the library uses on a page with `require-trusted-types-for 'script'`, or removes
 * it with `undefined`. `Popup.setHTML` passes its HTML through the policy's `createHTML`, and the library's icons, the
 * attribution and the worker files go through it in place of the library's own policy `map-jr-gl`.
 */
export {setPagePolicy as setTrustedTypesPolicy, type TrustedTypesPolicy} from './page/trusted.ts';
/**
 * The settings object of MapLibre GL JS. `REGISTERED_PROTOCOLS` lists the protocols of `addProtocol` (a copy: write
 * with `addProtocol`). The other two are read and written like `getMaxParallelImageRequests` and `getWorkerUrl`.
 */
export const config = {
    get REGISTERED_PROTOCOLS() { return Object.fromEntries(protocols); },
    get MAX_PARALLEL_IMAGE_REQUESTS() { return imageRequests; },
    set MAX_PARALLEL_IMAGE_REQUESTS(count: number) { imageRequests = count; },
    get WORKER_URL() { return workerUrl; },
    set WORKER_URL(url: string) { setWorkerUrl(url); },
};
import type * as T from './compat/compat-types.ts';
/**
 * A name that exists for `instanceof` only: `x instanceof Name` is true when `x.type` is `type`, as for the object
 * of `map.getSource(id)`. The class cannot make a source.
 */
const named = <V>(type: string) => class { static [Symbol.hasInstance](x: any) { return x?.type === type; } } as unknown as abstract new () => V;
export type GeoJSONSource = T.GeoJSONSource;
export type VectorTileSource = T.VectorTileSource;
export type RasterTileSource = T.RasterTileSource;
export type RasterDEMTileSource = T.RasterDEMTileSource;
export type ImageSource = T.ImageSource;
export type VideoSource = T.VideoSource;
export type CanvasSource = T.CanvasSource;
/** `map.getSource(id) instanceof GeoJSONSource` is true for a source of type `geojson`, and likewise for the other names. */
export const GeoJSONSource = named<GeoJSONSource>('geojson');
export const VectorTileSource = named<VectorTileSource>('vector');
export const RasterTileSource = named<RasterTileSource>('raster');
export const RasterDEMTileSource = named<RasterDEMTileSource>('raster-dem');
export const ImageSource = named<ImageSource>('image');
export const VideoSource = named<VideoSource>('video');
export const CanvasSource = named<CanvasSource>('canvas');
export type Event = T.Event;
/**
 * `new Event(type, data)` makes an event to pass to `fire`, as in MapLibre GL JS: an object with the members of
 * `data` and `type`. The events that the map fires are plain objects, not instances of this class.
 */
export const Event = class { constructor(type: string, data: object = {}) { Object.assign(this, data, {type}); } } as unknown as new (type: string, data?: object) => Event;
/**
 * The event of `GeolocateControl` for `trackuserlocationstart`, `trackuserlocationend`, `userlocationfocus` and
 * `userlocationlostfocus`. `new GeolocateEvent(type)` makes one to pass to `fire`, and `e instanceof GeolocateEvent` is
 * true for an event of one of these four types, also for the plain objects that the control fires.
 */
export class GeolocateEvent extends Event {
    static [Symbol.hasInstance](x: any) { return /^(trackuserlocation(start|end)|userlocation(lost)?focus)$/.test(x?.type); }
}
/**
 * The classes of the events of the pointer, for `instanceof` and for code that re-exports them (`@maptiler/sdk` does). The events
 * of the map are plain objects, so `e instanceof MapMouseEvent` is true when `e.type` is the type of a mouse event
 * (`click`, `mousemove` and the others), `MapTouchEvent` for `touchstart`, `touchmove`, `touchend` and `touchcancel`,
 * and `MapWheelEvent` for `wheel`. `new` makes an event to pass to `fire`, as `Event` does.
 */
const pointerEvent = (types: RegExp) => class extends Event { static [Symbol.hasInstance](x: any) { return types.test(x?.type); } };
export type MapMouseEvent = T.MapMouseEvent;
export type MapTouchEvent = T.MapTouchEvent;
export type MapWheelEvent = T.MapWheelEvent;
export const MapMouseEvent = pointerEvent(/^(click|dblclick|contextmenu|mouse(down|up|move|over|out|enter|leave))$/) as unknown as new (type: string, data?: object) => MapMouseEvent;
export const MapTouchEvent = pointerEvent(/^touch(start|move|end|cancel)$/) as unknown as new (type: string, data?: object) => MapTouchEvent;
export const MapWheelEvent = pointerEvent(/^wheel$/) as unknown as new (type: string, data?: object) => MapWheelEvent;
/** Padding in pixels on each side, as the class of MapLibre GL JS, with its fields only: wrappers re-export it and call no method. */
export class EdgeInsets {
    declare top: number; declare bottom: number; declare left: number; declare right: number;
    constructor(top = 0, bottom = 0, left = 0, right = 0) { Object.assign(this, {top, bottom, left, right}); }
}
/**
 * The handler classes of MapLibre GL JS, for `instanceof` and for code that re-exports them (`@maptiler/sdk` imports
 * them from "maplibre-gl"). `map.dragPan instanceof DragPanHandler` is true on a map of this entry, and likewise for
 * `scrollZoom`, `doubleClickZoom`, `dragRotate`, `keyboard`, `boxZoom`, `touchPitch`, `touchZoomRotate` and
 * `cooperativeGestures`. The classes cannot make a working handler: `new` and the methods of an instance warn once in
 * the development build and do nothing. `TwoFingersTouchZoomHandler` and `TwoFingersTouchRotateHandler` are parts of
 * `touchZoomRotate` in MapLibre GL JS that this library does not have, so `instanceof` is false for every object.
 */
const inertWarned = new Set<string>();
const inert = (made: object, method?: string) => {
    const {name: handlerName} = made.constructor, call = method ? `${handlerName}.${method}()` : `new ${handlerName}()`;
    if (__DEV__ && !inertWarned.has(handlerName)) { inertWarned.add(handlerName); console.warn(`[map-jr-gl] E1925 ${call}: this class of MapLibre GL JS exists for instanceof checks only, so it has no effect. Use map.dragPan, map.scrollZoom and the other handlers of the map.`); }
};
const handlerClass = (tag?: string) => class {
    _handler = tag;
    constructor() { if (__DEV__) inert(this); }
    static [Symbol.hasInstance](x: any) { return !!tag && x?._handler === tag; }
    enable() { if (__DEV__) inert(this, 'enable'); }
    disable() { if (__DEV__) inert(this, 'disable'); }
    isEnabled() { if (__DEV__) inert(this, 'isEnabled'); return false; }
    isActive() { if (__DEV__) inert(this, 'isActive'); return false; }
} as unknown as new () => InteractionHandler;
export type DragPanHandler = InteractionHandler;
export type DragRotateHandler = InteractionHandler;
export type DoubleClickZoomHandler = InteractionHandler;
export type KeyboardHandler = InteractionHandler;
export type ScrollZoomHandler = CompatMap['scrollZoom'];
export type BoxZoomHandler = InteractionHandler;
export type CooperativeGesturesHandler = InteractionHandler;
export type TwoFingersTouchPitchHandler = InteractionHandler;
export type TwoFingersTouchRotateHandler = InteractionHandler;
export type TwoFingersTouchZoomHandler = InteractionHandler;
export type TwoFingersTouchZoomRotateHandler = CompatMap['touchZoomRotate'];
export const DragPanHandler = handlerClass('dragPan');
export const DragRotateHandler = handlerClass('dragRotate');
export const DoubleClickZoomHandler = handlerClass('doubleClickZoom');
export const KeyboardHandler = handlerClass('keyboard');
export const ScrollZoomHandler = handlerClass('scrollZoom');
export const BoxZoomHandler = handlerClass('boxZoom');
export const CooperativeGesturesHandler = handlerClass('cooperativeGestures');
export const TwoFingersTouchPitchHandler = handlerClass('touchPitch');
export const TwoFingersTouchZoomRotateHandler = handlerClass('touchZoomRotate');
export const TwoFingersTouchRotateHandler = handlerClass();
export const TwoFingersTouchZoomHandler = handlerClass();
/** The style of a map in MapLibre GL JS. `map.style` is not available here, so `instanceof Style` is false for every object, and `new Style()` warns once in the development build. */
export class Style { constructor() { if (__DEV__) inert(this); } }
// (The messages of `inert` name the class. A class that a function returns has no name of its own.)
if (__DEV__) for (const [name, made] of Object.entries({DragPanHandler, DragRotateHandler, DoubleClickZoomHandler, KeyboardHandler, ScrollZoomHandler, BoxZoomHandler, CooperativeGesturesHandler, TwoFingersTouchPitchHandler, TwoFingersTouchZoomRotateHandler, TwoFingersTouchRotateHandler, TwoFingersTouchZoomHandler, Style})) Object.defineProperty(made, 'name', {value: name});
/** A source type of MapLibre GL JS is a class that the worker and the page share, and this library has no such classes, so a call warns once in the development build and adds nothing. */
let sourceTypeWarned = 0;
export const addSourceType = (type: string, _sourceType?: unknown): Promise<void> => {
    if (__DEV__ && !sourceTypeWarned++) console.warn(`[map-jr-gl] E1926 addSourceType("${type}"): custom source types are not supported, so no source of this type works. Use a "geojson" source or addProtocol() for the data.`);
    return Promise.resolve();
};
/** MapLibre GL JS starts its workers ahead of the first map. This library starts them with the first map, so this does nothing. */
export const prewarm = () => {};
/** Does nothing, as `prewarm` does nothing. */
export const clearPrewarmedResources = () => {};
/** The size of a tile in tile units, as in MapLibre GL JS. */
export const EXTENT = 8192;
/**
 * The control of MapLibre GL JS that keeps the camera in the fragment of the URL (`#zoom/lat/lng/bearing/pitch`, or
 * `#name=zoom/lat/lng` with a name). Wrappers use it as `new Hash().addTo(map)`. The map loads the code that reads and
 * writes the fragment on demand, so the fragment moves the map a moment after `addTo`. `getHashString` is not provided.
 */
export class Hash {
    declare private map?: CoreMap;
    declare private token?: object;
    declare private stop?: () => void;
    constructor(private hashName?: string) {}
    addTo(map: CoreMap) {
        this.remove();
        const token = this.token = {}, found = this._onHashChange();
        this.map = map;
        import('./page/hash.ts').then(m => { if (this.token === token) this.stop = m.watchHash(map, this.hashName || true, !found, found); });
        return this;
    }
    remove() { this.stop?.(); this.stop = this.token = this.map = undefined; return this; }
    /** Wrappers call this. It tells whether the fragment has a camera, which the map takes when the hash code has loaded. */
    _onHashChange() {
        const all = location.hash.slice(1), p = (this.hashName ? new URLSearchParams(all).get(this.hashName) ?? '' : all).split('/').map(Number);
        return p.length > 2 && !p.some(isNaN);
    }
    /** Wrappers call this. The code that loads in `addTo` writes the camera into a fragment that has none, so this does nothing. */
    _updateHash() {}
}

// The default export is for plugins only. Some plugins of MapLibre GL JS contain `import maplibregl from 'maplibre-gl'`
// (4 of the 15 in test/conformance/plugins.mjs), and an application cannot change that line: it can only map the name
// `maplibre-gl` to this library. An application itself uses the named exports.
// (A bundler leaves the object out when nothing imports it.)
import {Map} from './compat/compat-map.ts';
import {InteractionHandler} from './page/map.ts';
import {LngLat, LngLatBounds} from './geo/lnglat.ts';
import {addProtocol, removeProtocol} from './page/protocols.ts';
import {AttributionControl} from './controls/controls.ts';
import {NavigationControl, ScaleControl, GeolocateControl, TerrainControl, LogoControl} from './controls/controls-more.ts';
import {GPUInitializationError} from './compat/gpu-error.ts';
export default {
    GPUInitializationError,
    Map, MapLibreMap: Map, Point, MercatorCoordinate, InteractionHandler, LngLat, LngLatBounds, addProtocol, removeProtocol, Marker, Popup, configure: set, Hash, config, Evented, EXTENT,
    GeoJSONSource, VectorTileSource, RasterTileSource, RasterDEMTileSource, ImageSource, VideoSource, CanvasSource, Event,
    GeolocateEvent, AJAXError, EdgeInsets, addSourceType, prewarm, clearPrewarmedResources,
    AttributionControl, NavigationControl, ScaleControl, FullscreenControl, GeolocateControl, TerrainControl, LogoControl, GlobeControl,
    addProjection, removeProjection, importScriptInWorkers,
    supported, getVersion, libraryVersion, setWorkerUrl, getWorkerUrl, setWorkerCount, getWorkerCount, setMaxParallelImageRequests, getMaxParallelImageRequests, setRTLTextPlugin, getRTLTextPluginStatus,
};
export {createTileMesh, type CreateTileMeshOptions, type TileMesh, type IndicesType} from './compat/tile-mesh.ts';
export {now, setNow, restoreNow, isTimeFrozen} from './compat/clock.ts';
