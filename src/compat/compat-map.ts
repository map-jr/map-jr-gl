// The map of the entry `@map-jr/map-jr-gl/maplibre-compat`: the core map (map.ts) with the rest of the API of MapLibre GL JS.
// These methods are here, and not in the core, because the main entry does not need them: other names for a camera
// change, values that are fixed in this library, methods that only frameworks for MapLibre GL JS read, and query
// results that are arrays and promises at the same time.
import {Map as CoreMap, canvasPixels, plain, reduced, type CameraInput, type PointLike, type RenderedFeature, type RenderedQueryOptions, type PaddingInput, type ImageOptions, type FlyOptions} from '../page/map.ts';
import type {QueriedFeature} from '../tiles/query.ts';
import type {Command, EngineEvent} from '../engine/engine.ts';
import {GPUInitializationError} from './gpu-error.ts';
import {isObject, lightProperty, skyProperty, wrongIn} from './light-sky-check.ts';
import {Evented} from '../page/evented.ts';
import {zoomCurveErrors, unknownMapOption, fontsMistake, mistake} from '../page/mistakes.ts';
import {httpError, withCode} from '../tiles/requests.ts';
import {defaults as loadDefaults} from '../page/loader.ts';
import {absolute, baseOf, before, fromPage, LAYER_TYPES} from '../style/resolve.ts';
import type {SpriteInput} from '../page/host.ts';
import {coverTiles, levelsVary, lodZoom} from '../geo/tile-cover.ts';
import {Transform, demLevel, clamp, MIN_TILE_SIZE, sides, toLngLat, globenessAt, keepSize, TILE_SIZE, FOV, EARTH_CIRCUMFERENCE, type LngLatLike} from '../geo/geo.ts';
import {LngLat, LngLatBounds, lngLat, type LngLatBoundsInput} from '../geo/lnglat.ts';
import {followClock, isTimeFrozen, now} from './clock.ts';
import type {ScrollZoomHandler, TouchZoomRotateHandler, SetClusterOptions, AddLayerObject, CustomLayerInterface, StyleImageInterface, GeoJSONFeature, MapGeoJSONFeature, MapEventType, MapLayerEventType, Source, MapOptions, EaseToOptions, PreloadOption, AnimationOptions, StyleSwapOptions, FitBoundsOptions, QuerySourceFeatureOptions, FeatureIdentifier, StyleSpecification, Subscription} from './compat-types.ts';
import {templateSlots} from '../style/markers.ts';
import type {Control, ControlPosition} from '../controls/controls.ts';

// (The queries at once use it, src/compat/sync-query.ts.)
Transform.prototype.tileCover = function (...args) { return coverTiles(this, ...args); };

/**
 * The level of the tile of `tileCover(0, 22, tileSize)` that holds the mercator point (mx, my) in view, without the work
 * of the whole cover. With a steep tilt that level can be below the zoom of the map at the center too, as in MapLibre GL JS.
 */
function coverLevel(tr: Transform, mx: number, my: number, tileSize = TILE_SIZE): number {
    const zoom = tr.zoom + Math.log2(TILE_SIZE / (Math.max(MIN_TILE_SIZE, tileSize) || TILE_SIZE)), z = Math.max(0, Math.floor(zoom));
    if (tr.globeness && z < 5 || tr.pitch <= 0.5) return Math.min(z, 22);
    const ml = levelsVary(tr), maxZ = ml ? 22 : Math.min(z, 22), d = tr.cameraDistance, ws = tr.worldSize, cam = tr.cameraPosition();
    const zoomAt = ml ? lodZoom([9.314, 3], zoom, Math.abs(Math.cos(tr.pitch * Math.PI / 180) * d) / ws, d / ws, tr.fov) : null;
    // (The same descent as `visit` of coveringPitched, along the tiles that hold the point.)
    for (let level = 0; ; level++) {
        const n = 2 ** level, x0 = Math.floor(mx * n) / n, y0 = clamp(Math.floor(my * n), 0, n - 1) / n;
        const wanted = !zoomAt ? maxZ : Math.min(maxZ, Math.floor(zoomAt(Math.hypot(clamp(cam[0], x0, x0 + 1 / n) - cam[0], clamp(cam[1], y0, y0 + 1 / n) - cam[1]))));
        if (level >= maxZ || level >= wanted) return level;
    }
}

/**
 * The error class of MapLibre GL JS for a failed request, for `new` and `instanceof`. The `error` event, and the promise
 * of `loadImage`, give an `AJAXError` for a request that failed with an HTTP status (0 when there was no response). Its
 * `statusText` is empty and its `body` is an empty `Blob`, because this library does not keep them.
 */
export class AJAXError extends Error {
    declare status: number; declare statusText: string; declare url: string; declare body: Blob;
    constructor(status: number, statusText: string, url: string, body: Blob) {
        super(`AJAXError: ${statusText} (${status}): ${url}`);
        Object.assign(this, {status, statusText, url, body});
    }
}
/** Makes the error of a failed request an `AJAXError`: the same object, so its message stays. Another error stays as it is. */
/** The image draws itself with WebGL: its `data` is a `StyleImageWebGLData` (#2784). */
const webgl = (image: unknown) => typeof (image as {data?: {renderWithWebGL?: unknown}} | undefined)?.data?.renderWithWebGL == 'function';
// (The method is on the prototype, as in MapLibre GL JS, so that a copy of a feature and `postMessage` leave it out.)
const featureMethods = {toJSON(this: object) { return {...this}; }}, withJSON = <T extends object>(feature: T): T => Object.setPrototypeOf(feature, featureMethods);
const ajax = (e: any) => typeof e?.status == 'number' && !(e instanceof AJAXError) ? Object.assign(Object.setPrototypeOf(e, AJAXError.prototype), {statusText: '', body: new Blob()}) : e;

// The `sprite` of a style with its relative URLs joined to `base`. (MapLibre GL JS refuses a relative URL. Here the page's go to the page
// and the style's to the style, #5166. A URL that cannot be joined stays as it is, and loading it reports the error.)
const joined = (url: string, base: string) => { try { return /^[a-z][a-z0-9+.-]*:/i.test(url) || !url ? url : absolute(url, base); } catch { return url; } };
const spritesFrom = <T>(sprite: T, base: string): T => (typeof sprite === 'string' ? joined(sprite, base)
    : Array.isArray(sprite) ? sprite.map(s => typeof s?.url === 'string' ? {...s, url: joined(s.url, base)} : s) : sprite) as T;
// The `sprite` that `transformStyle` gave: a URL that was in neither style before is the application's, and it is joined to
// the page, as with `setSprite` (#5248). `styles` are the URLs that the two styles had.
const addedSprites = (sprite: any, styles: unknown[]) => Array.isArray(sprite) ? sprite.map(s => styles.includes(s?.url) ? s : spritesFrom([s], document.baseURI)[0])
    : styles.includes(sprite) ? sprite : spritesFrom(sprite, document.baseURI);
const spriteList = (s: string | SpriteInput[] | null | undefined): SpriteInput[] => typeof s === 'string' ? [{id: 'default', url: s}] : s ?? [];
const spriteURLs = (sprite: any): unknown[] => Array.isArray(sprite) ? sprite.map(s => s?.url) : [sprite];

/**
 * The types of `on`, `once`, `off` and `getSource` as in MapLibre GL JS: the event of a listener follows from the name
 * of the event, and a name that is not in the list gets an event of the type `any`. (Types only: the methods are those
 * of the core map.)
 */
export interface Map {
    /**
     * Adds a listener and returns a `Subscription`, as in MapLibre GL JS: `unsubscribe()` removes that listener, as
     * `off` with the same arguments does. With `layerId`, the event is one of a layer. `on` does not return the map, so
     * calls of `on` cannot be chained.
     */
    on<T extends keyof MapLayerEventType>(type: T, layerId: string | string[], listener: (e: MapLayerEventType[T]) => void): Subscription;
    on<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void): Subscription;
    on(type: string, listener: (e: any) => void): Subscription;
    on(type: string, layerId: string | string[], listener: (e: any) => void): Subscription;
    /**
     * Calls `listener` one time, for the next event of `type`, as in MapLibre GL JS. With `layerId`, the event is one of a
     * layer (`click` on that layer, for example). Without `listener`, `once` returns a promise of the event.
     */
    once<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void): this;
    once(type: string, listener: (e: any) => void): this;
    once<T extends keyof MapLayerEventType>(type: T, layerId: string | string[], listener: (e: MapLayerEventType[T]) => void): this;
    once<T extends keyof MapEventType>(type: T, layerId?: string | string[]): Promise<MapEventType[T]>;
    once(type: string, layerId?: string | string[]): Promise<any>;
    /** Removes a listener that `on` added, as in MapLibre GL JS. Pass the same type, layer id and function as to `on`. */
    off<T extends keyof MapLayerEventType>(type: T, layerId: string | string[], listener: (e: MapLayerEventType[T]) => void): this;
    off<T extends keyof MapEventType>(type: T, listener: (e: MapEventType[T]) => void): this;
    off(type: string, listener: (e: any) => void): this;
    off(type: string, layerId: string | string[], listener: (e: any) => void): this;
    /**
     * Returns the specification of the source with this id and the methods of its type, or `undefined` when the style has
     * no such source. MapLibre GL JS returns an object of a source class.
     */
    getSource<T extends Source = Source>(id: string): T | undefined;
    /** Moves the camera to a view with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    easeTo(o: EaseToOptions, eventData?: EventData): this;
    /**
     * Replaces the style with a style URL or a style object, and returns a promise that settles when the new style has
     * loaded. MapLibre GL JS returns the map.
     */
    setStyle(style: unknown, options?: StyleSwapOptions): Promise<void>;
    /** The style, as in MapLibre GL JS. It is `undefined` before the map has a style. */
    getStyle(): StyleSpecification;
}
/**
 * `map.cooperativeGestures`, as in MapLibre GL JS, with `enable()`, `disable()`, `isEnabled()`, `isActive()` (always
 * false) and `isBypassed(event)` (whether Ctrl, or ⌘ on a Mac, is down in the event). Its code loads on demand at the first `enable()` (cooperative-gestures.ts), so that a map without it pays little.
 */
const cooperativeGestures = (map: CoreMap) => {
    let on = false, stop: (() => void) | undefined;
    const isBypassed = (event: MouseEvent | WheelEvent | PointerEvent) => event[navigator.userAgent.includes('Mac') ? 'metaKey' : 'ctrlKey'];
    const disable = () => { if (on) { on = false; stop?.(); stop = map.gate = undefined; } };
    map.on('remove', disable);
    return {enable() {
        if (on) return;
        on = true;
        // Until the file has loaded, the gestures are blocked without the hint: a wheel zooms only with Ctrl (⌘ on a
        // Mac), and one finger scrolls the page.
        map.gate = (type, e) => type === 'touch_pan' || !isBypassed(e as WheelEvent);
        // (After the import, the handler may be off again or the map removed: `disable()` has then set `on` to false.)
        import('../controls/cooperative-gestures.ts').then(m => { if (on && !stop) stop = m.cooperate(map); });
    }, disable, isEnabled: () => on, isActive: () => false, isBypassed};
};
declare const __MAPLIBRE_VERSION__: string; // the version of the installed maplibre-gl, set by the build
declare const __DEV__: boolean;
// The first property of the light or the sky `v` that has no value.
const unsetIn = (v: any) => Object.keys(v).find(k => v[k] == null);
// Whether `drawn` has each value of `v` already.
const repeats = (v: any, drawn: any) => Object.keys(v).every(k => JSON.stringify(v[k]) === JSON.stringify(drawn[k]));
/** The fields that a camera method copies onto the events of its move, as `eventData` in MapLibre GL JS. */
type EventData = Record<string, unknown>;
type XY = {x: number; y: number};
/** An ease: its `easeId`. For one with no duration, also the `ownJump` of its events and whether the events of its frame have fired. */
type Ease = {id?: string; own?: boolean; done?: boolean; /** It gives the zoom that the map has: on the globe, its steps change the zoom on the way and fire no zoom events (#6071). */ level?: boolean};
/** The axes of the camera, and what says that each one moves. */
const MOVES = {zoom: 'zooming', rotate: 'rotating', pitch: 'pitching', roll: 'rolling'} as const;
/** The camera of a transform or of a report of the engine: the longitude, latitude, zoom, bearing, pitch and roll. */
const pose = (t: {lng: number; lat: number; zoom: number; bearing: number; pitch: number; roll: number}) => [t.lng, t.lat, t.zoom, t.bearing, t.pitch, t.roll];
/**
 * A point in pixels, as `Point` of `@mapbox/point-geometry`, which MapLibre GL JS exports, with all of its methods.
 * A method whose name starts with `_` changes the point and returns it; the others return a new point.
 */
export class Point {
    constructor(public x: number, public y: number) {}
    static convert(p: Point | [number, number] | XY) {
        if (p instanceof Point) return p;
        if (Array.isArray(p)) return new Point(+p[0], +p[1]);
        if (p.x !== undefined && p.y !== undefined) return new Point(+p.x, +p.y);
        throw new Error('Expected [x, y] or {x, y} point format');
    }
    clone() { return new Point(this.x, this.y); }
    add(p: XY) { return this.clone()._add(p); }
    sub(p: XY) { return this.clone()._sub(p); }
    multByPoint(p: XY) { return this.clone()._multByPoint(p); }
    divByPoint(p: XY) { return this.clone()._divByPoint(p); }
    mult(k: number) { return this.clone()._mult(k); }
    div(k: number) { return this.clone()._div(k); }
    rotate(a: number) { return this.clone()._rotate(a); }
    rotateAround(a: number, p: XY) { return this.clone()._rotateAround(a, p); }
    matMult(m: number[]) { return this.clone()._matMult(m); }
    unit() { return this.clone()._unit(); }
    perp() { return this.clone()._perp(); }
    round() { return this.clone()._round(); }
    mag() { return Math.sqrt(this.x * this.x + this.y * this.y); }
    equals(p: XY) { return this.x === p.x && this.y === p.y; }
    dist(p: XY) { return Math.sqrt(this.distSqr(p)); }
    distSqr(p: XY) { const dx = p.x - this.x, dy = p.y - this.y; return dx * dx + dy * dy; }
    angle() { return Math.atan2(this.y, this.x); }
    angleTo(b: XY) { return Math.atan2(this.y - b.y, this.x - b.x); }
    angleWith(b: XY) { return this.angleWithSep(b.x, b.y); }
    angleWithSep(x: number, y: number) { return Math.atan2(this.x * y - this.y * x, this.x * x + this.y * y); }
    private set(x: number, y: number) { this.x = x; this.y = y; return this; }
    _matMult(m: number[]) { return this.set(m[0] * this.x + m[1] * this.y, m[2] * this.x + m[3] * this.y); }
    _add(p: XY) { return this.set(this.x + p.x, this.y + p.y); }
    _sub(p: XY) { return this.set(this.x - p.x, this.y - p.y); }
    _mult(k: number) { return this.set(this.x * k, this.y * k); }
    _div(k: number) { return this.set(this.x / k, this.y / k); }
    _multByPoint(p: XY) { return this.set(this.x * p.x, this.y * p.y); }
    _divByPoint(p: XY) { return this.set(this.x / p.x, this.y / p.y); }
    _unit() { return this._div(this.mag()); }
    _perp() { return this.set(-this.y, this.x); }
    _rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); return this.set(c * this.x - s * this.y, s * this.x + c * this.y); }
    _rotateAround(a: number, p: XY) {
        const c = Math.cos(a), s = Math.sin(a), dx = this.x - p.x, dy = this.y - p.y;
        return this.set(p.x + c * dx - s * dy, p.y + s * dx + c * dy);
    }
    _round() { return this.set(Math.round(this.x), Math.round(this.y)); }
}
/** Whether MapLibre GL JS loads `next` as a whole also with `diff`: it cannot change a key of a layer that it does not know, nor `centerAltitude`. */
const noDiff = (previous: any, next: any) => next.centerAltitude !== undefined || !!next.layers?.some((l: any) =>
    Object.keys(l ?? {}).some(k => !/^(id|type|source(-layer)?|metadata|m(in|ax)zoom|filter|layout|paint)$/.test(k)) && previous.layers?.some((p: any) => p.id === l.id && p.type === l.type && p.source === l.source && p['source-layer'] === l['source-layer']));

export class Map extends CoreMap {
    // (`declare`: a field with no value at the start is not in the built file. One that the core can set while its constructor runs has no
    // `declare`, because the field then starts again without that value.)
    /** The elements of this map also have the `maplibregl-*` class names (see `cls`). A getter, because the base class names its elements in its constructor. */
    get _maplibreClasses() { return true; }
    /** As in MapLibre GL JS, a query answers with the old `visibility` and filter of a layer until `idle` (#2364). */
    protected keepsOldQuery = true;
    /** The answers that were asked with the old values are dropped, so the next call asks the engine again. */
    protected staleCleared() { this.forget(); }
    /** As in MapLibre GL JS: with it on, the wheel zooms only with Ctrl (⌘ on a Mac), and one finger scrolls the page. */
    readonly cooperativeGestures = cooperativeGestures(this);
    /**
     * The text of a UI string from the option `locale`, with the keys of MapLibre GL JS. For a key that the option does
     * not have it returns undefined, and the control uses its own English text.
     * The controls and the hint of `cooperativeGestures` call it.
     */
    // (The members below are those of MapLibre GL JS that the main API does not use: they are here and not in the map of
    // the core, so that the page script of the main entry does not have them, #4686.)
    /** Returns whether copies of the world are drawn beside it. */
    getRenderWorldCopies() { return this.tr.worldCopies; }
    /**
     * Sets the smallest zoom level that the user can reach. As in MapLibre GL JS, a value below -2 or above the largest zoom level throws.
     * @param z The zoom level. `undefined` or `null` restores the default, -2.
     */
    setMinZoom(z?: number | null) {
        if (this.forMapLibre && !((z ?? -2) >= -2 && (z ?? -2) <= this.tr.maxZoom)) throw new Error(`[map-jr-gl] E115321 setMinZoom(${z}): the zoom must be between -2 and the largest zoom, ${this.tr.maxZoom}. Pass a value in that range, or raise the largest zoom with setMaxZoom first.`);
        return super.setMinZoom(z);
    }
    /**
     * Sets the largest zoom level that the user can reach. As in MapLibre GL JS, a value below the smallest zoom level throws.
     * @param z The zoom level. `undefined` or `null` restores the default, 22.
     */
    setMaxZoom(z?: number | null) {
        if (this.forMapLibre && !((z ?? 22) >= this.tr.minZoom)) throw new Error(`[map-jr-gl] E125321 setMaxZoom(${z}): the zoom must not be below the smallest zoom, ${this.tr.minZoom}. Pass a larger value, or lower the smallest zoom with setMinZoom first.`);
        return super.setMaxZoom(z);
    }
    /**
     * Sets the smallest pitch that the user can reach, in degrees, from 0 to the largest pitch.
     * @param p The pitch. `undefined` or `null` restores the default, 0.
     */
    setMinPitch(p?: number | null) {
        p ??= 0;
        if (!(p >= 0 && p <= this.tr.maxPitch)) throw new Error(`[map-jr-gl] E1245 setMinPitch(${p}): the pitch must be between 0 and the largest pitch, ${this.tr.maxPitch}. Pass a value in that range, or raise the largest pitch with setMaxPitch first.`);
        this.tr.minPitch = p;
        return this.limits();
    }
    /** Returns the ratio of device pixels to CSS pixels that the canvas uses. */
    getPixelRatio() { return this.dpr; }
    /** Returns the elevation of the ground at a position in meters, multiplied by the exaggeration as in MapLibre GL JS, or `null` without 3D terrain. */
    queryTerrainElevation(lngLat: LngLatLike): number | null {
        const [lng, lat] = toLngLat(lngLat), tr = this.tr, mx = tr.proj.x(lng, lat), my = tr.proj.y(lng, lat);
        if (!tr.heightAt) return null;
        // The elevation tile that is drawn at the point, as `coverage.sample` of MapLibre GL JS reads it: a steep pitch draws a coarser level far away (#4857).
        const src = this.resolved?.terrain && this.resolved.sources[this.resolved.terrain.source];
        return tr.heightAt(mx, my, undefined, src ? demLevel({z: coverLevel(tr, mx, my, src.tileSize * 2)}, src) : undefined);
    }
    /**
     * Whether the data of one source is loaded for the current view. As in MapLibre, an id that the style does not have
     * fires `error`, and the result is `undefined` then.
     */
    isSourceLoaded(id: string): boolean {
        if (!this.rawStyle?.sources[id]) { this.fire('error', {error: new Error(`There is no source with ID "${id}"`)}); return undefined!; }
        return !!this.resolved?.sources[id] && (this.tilesLoaded || this.loadedSources.has(id));
    }
    /** Sets the light on buildings: its anchor, position (distance, azimuth, polar angle), color and intensity, and the color and intensity of the ambient light. */
    setLight(light: {anchor?: 'map' | 'viewport'; position?: [number, number, number]; color?: string; intensity?: number; 'ambient-color'?: string; 'ambient-intensity'?: number}) {
        // As in MapLibre GL JS, a call that only repeats values of the light changes nothing and is not checked.
        if (repeats(light || {}, this.getLight())) return this;
        if (__DEV__ && !isObject(light)) return this.refused('E15304 setLight(): the light is not an object. Pass an object such as {"intensity": 0.3}.');
        // As in MapLibre GL JS, one property without a value (#5240) or with a wrong one (#5304) refuses the whole call.
        // (The production build does not look for a wrong one: that costs each map about 1.4 KB, #2861.)
        const unset = unsetIn(light);
        if (unset) return this.refused(`E5240 setLight(): "${unset}" has no value. Leave the property out, or give it a value.`);
        if (__DEV__) {
            const wrong = wrongIn(lightProperty, light);
            if (wrong !== undefined) return this.refused(`E5304 setLight(): "${wrong}" is not a property of the light, or does not take this value. "anchor" is "map" or "viewport", "position" is three numbers, a property that ends in "color" takes a color, and one that ends in "intensity" takes a number from 0 to 1. An expression must not read a feature.`);
        }
        return this.editStyle(s => { s.light = {...s.light, ...light}; });
    }
    // MapLibre GL JS draws each value of the light that a call or a new style with `diff` gave until another replaces it, also
    // after a style with no light, and `getStyle` gives the light of the new style (#5240). `rawStyle.light` is what the map
    // draws, and `lightGiven` is the light of the new style for the light `lightDrawn`.
    declare private lightDrawn?: object;
    declare private lightGiven?: object;
    // MapLibre GL JS draws each value of the sky that a call or a new style with `diff` gave until another replaces it, and
    // `getSky` returns the object of the last one (#5229). `rawStyle.sky` is what the map draws, `skyGiven` is the object that
    // was given for the sky `skyDrawn`, and `skyLeft` is what stays of a removed sky.
    declare private skyDrawn?: object;
    declare private skyGiven?: Record<string, unknown>;
    declare private skyLeft?: object;
    private drawnSky(old: any, sky: Record<string, unknown>) {
        const given: any = old && this.getSky();
        // As in MapLibre GL JS, a sky that repeats values of the last one changes nothing, also `getSky`.
        if (given && repeats(sky, given)) return old;
        this.skyGiven = {...sky};
        return this.skyDrawn = {...(old || this.skyLeft), ...sky};
    }
    private removedSky(old: object) {
        this.skyLeft = {...old, 'sky-color': 'transparent', 'horizon-color': 'transparent', 'fog-color': 'transparent', 'fog-ground-blend': 1, 'atmosphere-blend': 0};
    }
    /** Sets properties of the sky above the horizon and the fog on the ground, or removes them with `null`. */
    setSky(sky?: Record<string, unknown> | null) {
        if (sky != null) {
            if (__DEV__ && !isObject(sky)) return this.refused('E15239 setSky(): the sky is not an object. Pass an object such as {"sky-color": "#88c6fc"}, or call setSky() to remove it.');
            const unset = unsetIn(sky);
            if (unset) return this.refused(`E5229 setSky(): "${unset}" has no value. Leave the property out, or give it a value.`);
            // As in MapLibre GL JS, one wrong property refuses the whole call (#5239). (In the development build only, as for setLight.)
            if (__DEV__) {
                const wrong = wrongIn(skyProperty, sky);
                if (wrong !== undefined) return this.refused(`E5239 setSky(): "${wrong}" is not a property of the sky, or does not take this value. A property that ends in "-color" takes a color, and one that ends in "-blend" or "-intensity" takes a number from 0 to 1. An expression must not read a feature.`);
            }
        }
        // As in MapLibre GL JS 6.17, removing a sky leaves `sky: null` in the style, and removing none changes nothing.
        return this.editStyle(s => { if (sky) s.sky = this.drawnSky(s.sky, sky); else if (s.sky !== undefined) { if (s.sky) this.removedSky(s.sky); s.sky = null; } });
    }
    /** Returns the `sky` of the last `setSky` call or of the style, `undefined` when there is none, and `null` after `setSky(null)` removed it. */
    getSky(): Record<string, unknown> | null | undefined { const sky: any = this.rawStyle?.sky; return sky && sky === this.skyDrawn ? this.skyGiven : sky; }
    /** Whether the map has this control. */
    hasControl(control: Control<any>) { return this.controls.has(control); }
    _getUIString(key: string): string | undefined {
        const text = this.uiLocale?.[key];
        return typeof text == 'string' ? text : undefined;
    }
    declare private uiLocale?: Record<string, unknown>;
    /** As in MapLibre, a `Point` with methods (`dist`, `sub`, …), not a plain object. */
    override project(lngLat: LngLatLike) { return Point.convert(super.project(lngLat)); }
    /** As in MapLibre GL JS: with no listener, `once` returns a promise for the event; a layer id makes it a layer event. */
    once(type: string, a?: any, b?: any): any {
        const layer = typeof a === 'string' || Array.isArray(a) ? a : undefined, fn = typeof a === 'function' ? a : b;
        // (A hidden page draws for a call that waits for `idle`, #4915.)
        const idle = type === 'idle' ? 1 : 0;
        if (!fn) return new Promise(resolve => { if (layer) this.once(type, layer, resolve); else { this._wait(idle); this.once(type, (e: any) => { this._wait(-idle); resolve(e); }); } });
        if (!layer) return super.once(type, fn);
        const wrap = Object.assign((e: any) => { this.off(type, layer, wrap); fn(e); }, {of: fn});
        this.on(type, layer, wrap);
        return this;
    }
    /**
     * As in MapLibre GL JS, `on` returns a `Subscription`, and a listener for `data` or `sourcedata` hears each tile that
     * loads (`e.tile`); the engine reports tiles only from then on. (The return type is in the interface above.)
     */
    override on(type: string, a: any, b?: any): any {
        if ((type === 'data' || type === 'sourcedata') && !this.wantsTiles) { this.wantsTiles = true; this.post({type: 'tileLoads', on: true}); }
        // (A type with a layer id that the map never sends to layers: warn once for the type, #4873.)
        if (__DEV__ && (typeof a === 'string' || Array.isArray(a)) && !/^(click|dblclick|contextmenu|mousedown|mouseup|mousemove|mouseenter|mouseleave|touchstart|touchend)$/.test(type)) this.mistake('layer-' + type, `[map-jr-gl] E4873 on("${type}", layerId, listener): the listener is never called, because the map sends only click, dblclick, contextmenu, mousedown, mouseup, mousemove, mouseenter, mouseleave, touchstart and touchend to a layer. Use on("${type}", listener) and read queryRenderedFeatures(e.point, {layers}) in it.`);
        super.on(type, a, b);
        return {unsubscribe: () => { this.off(type, a, b); }};
    }
    protected override tileLoaded(sourceId: string, z: number, x: number, y: number) {
        const canonical = {z, x, y, key: `${z}/${x}/${y}`}, tile = {tileID: {canonical, overscaledZ: z, wrap: 0, key: canonical.key}, state: 'loaded'};
        this.lastTile.set(sourceId, tile);
        this.tileEvents(sourceId, tile);
    }
    /** Fires `sourcedata` and `data` for a source, with `fields`. */
    private dataEvents(sourceId: string, fields: Record<string, unknown>) { for (const type of ['sourcedata', 'data']) this.fire(type, {dataType: 'source', sourceId, ...fields}); }
    private tileEvents(sourceId: string, tile: {tileID: object}) { this.dataEvents(sourceId, {tile, coord: tile.tileID, isSourceLoaded: this.isSourceLoaded(sourceId), source: this.getSource(sourceId)}); }
    /** The last tile that loaded, for each source (see `querySourceFeatures`). */
    private lastTile = new globalThis.Map<string, {tileID: {canonical: object}}>();
    /** The version of MapLibre GL JS that this entry follows, as `getVersion()` gives it. */
    get version() { return __MAPLIBRE_VERSION__; }
    /** The controls on the map, in the order they were added. vue-maplibre-gl reads this private member of MapLibre GL JS. */
    get _controls() { return this.added = (this.added ?? []).filter(c => this.hasControl(c)); }
    declare private added?: Parameters<CoreMap['addControl']>[0][];
    /** The request manager of MapLibre GL JS, with the one member that wrappers read: `@watergis/maplibre-gl-export` passes `_transformRequestFn` to the map that it draws. */
    get _requestManager() { return {_transformRequestFn: this.transformRequest}; }
    /** The function that `setTransformRequest` or the option `transformRequest` set, or null, as in MapLibre GL JS 6.19. */
    getTransformRequest() { return this.transformRequest; }
    // ---- Accepted, with no effect ----
    // Frameworks for MapLibre GL JS call these methods when an application sets the option, often with the default
    // value. They are here so that such code does not stop. A value that this library cannot do gives one warning.
    private unsupported(name: string, isDefault: boolean) {
        if (!isDefault) this.mistake(name, __DEV__ ? `[map-jr-gl] E2145 ${name} has no effect: this library does not have that feature.` : '');
        return this;
    }
    /**
     * A mistake or an option with no effect (#2133). With `strict: true` it throws in both builds; production throws the
     * code E90, its link and `key` (#2148). The warning, once per map and key, is in the development build only. Callers
     * pass `__DEV__ ? text : ''`, so that the production build has no text.
     */
    private mistake(key: string, message: string) {
        if (this.strict) {
            // (An error of the constructor leaves the page no map to remove, and the core has started one: its context and its workers end here, #5234. The constructor sets `gesturing` after its last option.)
            if (!this.gesturing) this.remove();
            throw withCode(new Error(__DEV__ ? message : `[map-jr-gl] E90 ${key} has no effect.`));
        }
        if (__DEV__ && !this.warned.has(key)) { this.warned.add(key); console.warn(message); }
    }
    private warned = new Set<string>();
    /** `strict: true`: what gives a warning or an `error` event for code written for MapLibre GL JS throws an error. */
    private strict = false;
    /** The map draws on the main thread, which custom layers need: it was made with `renderer: 'main'`, or a custom layer moved it there. */
    private mainThread = false;
    /** `mainThread`, or the engine fell back to the main thread (E798): `renderer` of the base class says where it draws. */
    private get onMain() { return this.mainThread || this.renderer === 'main'; }
    /** The custom layers of the map start when their file has loaded. */
    declare private custom?: Promise<unknown>;
    declare private customLayers?: {forget(): void};
    /**
     * As in MapLibre GL JS, `idle` comes after a frame that drew the custom layers: while the first one waits for the move
     * to this thread and for its file, the map is not idle. Starting the layers sends a numbered command, so the next
     * `idle` follows a frame that drew them (#2134).
     */
    protected override holdIdle(e: EngineEvent) { const wheel = e.type === 'idle' && !!this.wheelRest; if (wheel) this.idleHeld = e; return wheel || this.customStarting; }
    /** A glyph file that did not load is a warning, as in MapLibre GL JS, and not an `error` (the owner's decision on #2951). */
    protected override glyphsFailed(error: Error) { console.warn(error.message); }
    private customStarting = false;
    /** The custom layers by id. A copy of the style (made when the map restores a lost WebGL context) gets them back from here. */
    declare private customs?: globalThis.Map<string, CustomLayerInterface>;
    /** One warning for code that used the array of a query without `await`, when the array was not complete. */
    private incomplete(name: string, had: number, has: number) {
        if (!__DEV__ || this.warned.has(name)) return;
        this.warned.add(name);
        console.warn(`[map-jr-gl] E32148 ${name}: the result was used without \`await\` and was not complete (${had} of ${has} features). Tile data is in a worker. Change\n    const features = map.${name}(...);\nto\n    const features = await map.${name}(...);\n(this also works in MapLibre GL JS). See "Query features" in docs/migrate/maplibre-differences.md.`);
    }
    /**
     * Returns the tiles that cover the view, as plain objects `{canonical: {z, x, y, key}, wrap, overscaledZ, key}`. `minzoom` is 0 and `maxzoom` 30 when they are left out.
     */
    coveringTiles(o: {tileSize: number, minzoom?: number, maxzoom?: number, roundZoom?: boolean}) {
        return coverTiles(this.tr, o.minzoom ?? 0, o.maxzoom ?? 30, o.tileSize, o.roundZoom).map(({z, x, y, w, key}) =>
            ({canonical: {z, x, y, key}, wrap: w, overscaledZ: z, key: `${w}/${key}`}));
    }
    // The camera math of MapLibre GL JS 6 (mercator, and the projection `identity`). Heights in meters convert to world
    // units with the meters of the projection (in Mercator, the circumference of MapLibre GL JS, 6,371,008.8 m radius).
    /** The camera options that look from `from` at `altitudeFrom` meters to `to` at `altitudeTo` meters, as in MapLibre GL JS. */
    calculateCameraOptionsFromTo(from: LngLatLike, altitudeFrom: number, to: LngLatLike, altitudeTo?: number) {
        altitudeTo ??= this.queryTerrainElevation(to) ?? 0;
        const P = this.tr.proj, [fl, fa] = toLngLat(from), [tl, ta] = toLngLat(to), tx = P.x(tl, ta), ty = P.y(tl, ta);
        // From the way from the target to the camera in the east, the north and up of the target: in radii of the sphere on a globe and in a flat projection, and in worlds (`size` is TILE_SIZE) in Mercator.
        const R = EARTH_CIRCUMFERENCE / 2 / Math.PI, r = Math.PI / 180, look = (e: number, n: number, u: number, d: number, size = TILE_SIZE / 2 / Math.PI / Math.cos(Math.min(Math.abs(ta), 85.051129) * r)) => {
            if (size === TILE_SIZE ? !d : d < 1e-12) throw new Error("Can't calculate camera options with same From and To");
            return {center: new LngLat(tl, ta), elevation: altitudeTo, zoom: Math.log2(this.tr.cameraDistance / d / size),
                pitch: Math.acos(clamp(u / d, -1, 1)) / r, bearing: size !== TILE_SIZE && Math.hypot(e, n) < d * 1e-9 ? this.tr.bearing : Math.atan2(-e, -n) / r};
        };
        if (this.tr.flat && this.tr.globe?.plane) {
            // In a flat projection, on its plane, with the target at sea level. The center of the map is the central meridian.
            const f = this.tr.globe!.plane!, cm = this.tr.lng, at = (lng: number, lat: number) => f(((lng - cm + 540) % 360 - 180) * r, lat * r);
            const [fx, fy] = at(fl, fa), [x, y] = at(tl, ta), wz = altitudeFrom / R - altitudeTo / R, o = look(fx - x, fy - y, wz, Math.hypot(fx - x, fy - y, wz));
            // (The plane applies at the zoom of the result, where the map will draw it, and not at the zoom of the map now.)
            if (globenessAt(this.tr.globeStops, o.zoom)) return o;
        }
        if (this.tr.globeness && !this.tr.flat) {
            // On a globe, as MapLibre GL JS 6.22: the camera and the target over a sphere of radius 1, each at its altitude.
            const v = (lng: number, lat: number, k: number) =>
                [Math.sin(lng * r) * Math.cos(lat * r) * k, Math.sin(lat * r) * k, Math.cos(lng * r) * Math.cos(lat * r) * k];
            const c = v(fl, fa, 1 + altitudeFrom / R), t = v(tl, ta, 1), w = c.map((x, i) => x - t[i] * (1 + altitudeTo! / R)), sl = Math.sin(tl * r), cl = Math.cos(tl * r), sa = Math.sin(ta * r);
            return look(w[0] * cl - w[2] * sl, -sa * sl * w[0] + Math.cos(ta * r) * w[1] - sa * cl * w[2], w.reduce((s, x, i) => s + x * t[i], 0), Math.hypot(...w));
        }
        const dx = tx - P.x(fl, fa), dy = ty - P.y(fl, fa), dz = altitudeTo / P.m(ta) - altitudeFrom / P.m(fa);
        return look(-dx, dy, -dz, Math.hypot(dx, dy, dz), TILE_SIZE);
    }
    /** The camera options that put the camera at `cameraLngLat` and `cameraAlt` meters with this rotation, as in MapLibre GL JS. */
    calculateCameraOptionsFromCameraLngLatAltRotation(cameraLngLat: LngLatLike, cameraAlt: number, bearing: number, pitch: number, roll?: number) {
        const [lng, lat] = toLngLat(cameraLngLat), p = pitch * Math.PI / 180, b = bearing * Math.PI / 180, down = -Math.cos(p), above = cameraAlt - this.tr.elevation;
        // (A camera that looks away from the ground, or along it, looks at a point 10 km away, as in MapLibre GL JS.)
        const far = down * above >= 0 || Math.abs(down) < Math.cos(89.25 * Math.PI / 180), dist = far ? 1e4 : -above / down;
        const P = this.tr.proj, x = P.x(lng, lat), y = P.y(lng, lat), sx = Math.sin(p) * Math.sin(b), sy = -Math.sin(p) * Math.cos(b);
        // The scale changes with the latitude of the center, which is not known yet: each pass takes the scale at the last center.
        let m = P.m(lat), dm = dist / m, cy = y + sy * dm, step = Infinity;
        for (let pass = 1; pass < 10; pass++) {
            const next = P.m(P.lat(x, cy)), change = Math.abs(next - m);
            if (change <= 1e-12 * m || change >= step) break;
            step = change; m = next; dm = dist / m; cy = y + sy * dm;
        }
        return {center: new LngLat(...this.tr.toLngLat(x + sx * dm, cy)), elevation: far ? cameraAlt + dist * down : this.tr.elevation,
            zoom: Math.log2(this.tr.cameraDistance / dm / TILE_SIZE), bearing, pitch, roll};
    }
    /** The center and zoom that put `anchorLocation` at `anchorScreenPoint`, at `zoom` (default: the zoom of the map), as in MapLibre GL JS. */
    calculateAnchoredCameraOptions(o: {anchorLocation: LngLatLike; anchorScreenPoint: PointLike; zoom?: number}) {
        const tr = Object.assign(Object.create(Object.getPrototypeOf(this.tr)), this.tr) as typeof this.tr, [lng, lat] = toLngLat(o.anchorLocation);
        const pt = o.anchorScreenPoint as {x: number; y: number} | [number, number], px = Array.isArray(pt) ? pt[0] : pt.x, py = Array.isArray(pt) ? pt[1] : pt.y;
        if (tr.globeness) {
            // On a globe, as MapLibre GL JS: a zoom around the screen point, then a drag of the globe from where the place
            // is on the screen of the map to the screen point.
            const [ax, ay] = this.tr.project(lng, lat);
            if (o.zoom !== undefined) { const [zl, za] = tr.unproject(px, py); tr.set(undefined, o.zoom); tr.setLocationAt(zl, za, px, py); }
            tr.globe!.drag(tr, ax, ay, px, py);
            tr.constrain();
        } else {
            tr.set(undefined, o.zoom);
            tr.setLocationAt(lng, lat, px, py);
        }
        return {center: new LngLat(tr.lng, tr.lat), zoom: tr.zoom};
    }
    declare private unclamped?: boolean;
    /**
     * With `false`, the map center keeps its height (`setCenterElevation`) instead of following the ground, as in MapLibre
     * GL JS. With `true` (the default), the center goes back onto the ground.
     */
    setCenterClampedToGround(clamped: boolean) {
        if (!clamped === !!this.unclamped) return;
        this.unclamped = !clamped;
        super.setCenterElevation(clamped ? null : this.tr.elevation);
    }
    /** Returns whether the map center follows the ground, `true` unless `setCenterClampedToGround(false)` was called. */
    getCenterClampedToGround() { return !this.unclamped; }
    /**
     * Sets the camera's vertical field of view in degrees, from 0.1 to 150. The default is 36.87.
     */
    setVerticalFieldOfView(fov: number, eventData?: EventData) {
        if (!Number.isFinite(fov)) { console.warn(`[map-jr-gl] E1709 setVerticalFieldOfView(${fov}): the field of view is not a number. Pass degrees from 0.1 to 150.`); return this; }
        const r = Math.min(150, Math.max(0.1, fov)) * Math.PI / 180;
        if (r !== this.tr.fov) { if (this.forMapLibre) this.cameraChanged = true; this.post({type: 'jump', fov: this.tr.fov = r}); for (const t of ['movestart', 'move', 'moveend']) this.fireNow(t, {...eventData}); }
        return this;
    }
    /** Returns the vertical field of view of the camera in degrees (36.87 by default). */
    getVerticalFieldOfView() { return this.tr.fov * 180 / Math.PI; }
    /**
     * Sets the height of the map center in meters, as in MapLibre GL JS. It lasts only after `setCenterClampedToGround(false)`:
     * while the center is clamped to the ground, the ground height replaces it in the next frame, and the call warns once.
     */
    setCenterElevation(elevation: number, eventData?: EventData) {
        if (__DEV__ && !this.unclamped && !this.warned.has('elevation')) { this.warned.add('elevation'); console.warn('[map-jr-gl] E897 setCenterElevation(): the map center is clamped to the ground, which replaces the height in the next frame, as in MapLibre GL JS. Call setCenterClampedToGround(false) first.'); }
        if (this.unclamped && !Number.isFinite(+elevation)) return super.setCenterElevation(+elevation);
        // As in MapLibre GL JS, the call is a jump: it ends a running animation and fires `movestart` and `moveend` (#5449).
        return this.jumpTo(this.unclamped ? {elevation} : {}, eventData);
    }
    // The debug drawing of MapLibre GL JS (#3075). Its code loads on demand when one of these is first set to true.
    /**
     * Draws a red line around each tile, to debug a source. The text with the ID and size of each tile
     * is not drawn.
     * @default false
     */
    get showTileBoundaries() { return !!this.debugDraw.showTileBoundaries; }
    set showTileBoundaries(v: boolean) { this.setDebug('showTileBoundaries', v); }
    /**
     * Draws the padding of the camera and the center of the map, to debug a layout.
     * @default false
     */
    get showPadding() { return !!this.debugDraw.showPadding; }
    set showPadding(v: boolean) { this.setDebug('showPadding', v); }
    /**
     * Draws the collision box of each label and icon: blue where it is shown, and red where another one hides it. The boxes are where the last placement put
     * them, and they move with the next placement.
     * @default false
     */
    get showCollisionBoxes() { return !!this.debugDraw.showCollisionBoxes; }
    set showCollisionBoxes(v: boolean) { this.setDebug('showCollisionBoxes', v); }
    /**
     * Shows how often each pixel is drawn, from black to white.
     * @default false
     */
    get showOverdrawInspector() { return !!this.debugDraw.showOverdrawInspector; }
    set showOverdrawInspector(v: boolean) { this.setDebug('showOverdrawInspector', v); }
    private debugDraw: Record<string, boolean> = {};
    private setDebug(name: string, v: boolean) {
        if (this.debugDraw[name] === !!v) return;
        this.debugDraw[name] = !!v;
        this.post({type: 'debug', on: {...this.debugDraw}});
    }

    /**
     * A function that can change the camera before each frame. It needs `renderer: 'main'`. With the worker renderer a jump applies
     * the function to its camera, as in MapLibre GL JS; during an animation or a gesture the map does not apply what the
     * function returns, goes to that camera when the movement ends, and warns once when the function changes the camera.
     */
    setTransformCameraUpdate(fn?: ((tr: CameraLike) => CameraChanges | undefined) | null) {
        const had = !!this.cameraUpdate;
        // (What another function was given and returned in the last frame says nothing about this one.)
        if (fn !== this.cameraUpdate) this.fed = undefined;
        this.cameraUpdate = typeof fn == 'function' ? fn : undefined;
        // (`target` stays: it belongs to the pending jump, and a page that sets the function again during that jump,
        // in the function or in a listener of its events, would otherwise jump without end; #3253.)
        this.called = undefined;
        // (The engine calls a function that reads the current one, and a new function is posted only when the map gains or loses its
        // function: a post would draw the map again, and a page that sets the function in a `moveend` listener would move without end; #3263.)
        if (this.onMain && had !== !!this.cameraUpdate) this.post({type: 'cameraUpdate', fn: this.cameraFrame()});
        // (The function also runs before each move event, as in MapLibre GL JS, where it runs before the camera of a
        // move event is set: react-map-gl reads the camera of the event from what its function was given last.)
        if (this.cameraUpdate && !this.recent) {
            this.recent = [];
            this.on('move', () => this.checkCameraUpdate());
            this.on('moveend', () => {
                this.asked = undefined;
                this.endCameraUpdate();
            });
        }
        return this;
    }
    /**
     * The camera that the function of `setTransformCameraUpdate` returns for a camera (see `pose`) and an elevation, or undefined, with one warning per map, when
     * the function throws or returns a camera with a field that is not a finite number: that camera never reaches the map.
     */
    private cameraResult(fn: (tr: CameraLike) => CameraChanges | undefined, [lng, lat, zoom, bearing, pitch, roll, elevation = 0]: number[], padding: unknown = this.getPadding()): CameraChanges | undefined {
        let r: CameraChanges | undefined, bad = '';
        try { r = fn({center: new LngLat(lng, lat), zoom, bearing, pitch, roll, padding, elevation}); } catch (e) { bad = `threw ${e}`; }
        if (!bad && r && typeof r == 'object') {
            const c = r.center as {lng?: number; lat?: number; 0?: number; 1?: number} | undefined;
            const [lng, lat] = c ? Array.isArray(c) ? [c[0], c[1]] : [c.lng, c.lat] : [0, 0];
            const o = r as Record<string, unknown>;
            if (!Number.isFinite(lng) || !Number.isFinite(lat) || ['zoom', 'bearing', 'pitch', 'roll'].some(k => o[k] !== undefined && !Number.isFinite(o[k]))) bad = 'returned a camera with a value that is not a finite number';
        }
        if (!bad) return r && typeof r == 'object' ? r : undefined;
        if (!this.warned.has('camera-update-invalid')) { this.warned.add('camera-update-invalid'); console.warn(`[map-jr-gl] E3261 setTransformCameraUpdate: the function ${bad}. The map ignores that result. Return only finite numbers for center, zoom, bearing, pitch and roll.`); }
        return undefined;
    }
    /**
     * The function that the engine calls before each frame: it applies the camera that the function of `setTransformCameraUpdate` returns.
     * The engine also calls it before each step of a gesture (`step`). As in MapLibre GL JS, the step starts from the camera that the
     * gesture asked for, and the frame applies the function to the result: a function that adds to the bearing turns the map once and not
     * once for each step (#3255). That holds until the movement ends, however long the pointer rests (#5042). The inertia of a
     * drag is a movement of its own, which starts from the camera that the function made of the last step (`last`, #5065).
     */
    private cameraFrame() {
        return this.cameraUpdate ? (t: typeof this.tr, step?: boolean, last?: boolean) => {
            const fn = this.cameraUpdate, asked = this.asked;
            if (step) {
                // (Something else can have set the camera since the frame, such as new limits: the gesture goes on from there.)
                if (asked?.[1]?.every((v, i) => v === pose(t)[i])) { const [lng, lat, ...rest] = asked[0]; t.set([lng, lat], ...rest); }
                this.asked = [];
                return;
            }
            // (A frame with no step before it, as of a jump or an ease, gives the next gesture nothing to start from.)
            this.asked = undefined;
            if (!fn) return;
            const before = pose(t), given = [...before, t.elevation], r = this.cameraResult(fn, given);
            this.fed = [given, before];
            if (!r) return;
            const c = r.center as LngLatLike | undefined;
            t.set(c ? toLngLat(c) : undefined, r.zoom, r.bearing, r.pitch, r.roll);
            this.drawn = this.fed[1] = pose(t);
            if (asked && !last) this.asked = [before, this.drawn];
        } : null;
    }
    /**
     * With the main renderer, the camera at the release of a drag is the one that the engine drew after the function
     * changed it, as in MapLibre GL JS: the release does not put the camera of the page under the pointer, and the next
     * report of the engine gives the moves of the last frame (#3154).
     */
    protected override adjusted() { return this.onMain && !!this.cameraUpdate; }
    /**
     * The map goes to the camera that the function returns when a movement ends, with either renderer (#1962, #3605): a
     * controlled react-map-gl map whose `onMove` changed the camera calls `jumpTo` only while the map does not move.
     * The `moveend` of that jump does not call the function again: a function that changes the camera on each call
     * would otherwise jump without end (#3253). Nor does the `moveend` of a jump of the page, which applied the function
     * to its camera already (#3266). Every other `moveend` applies the function, as MapLibre GL JS applies it at each
     * change of the camera. The `moveend` takes what the function returned at the last `move` when the camera is the
     * same, so that the function runs once before the map goes to the camera that it returns.
     */
    private endCameraUpdate() {
        const fn = this.cameraUpdate, now = pose(this.tr), same = (k?: unknown[] | null) => k && now.every((v, i) => v === k[i]), {target, called} = this;
        // (A `moveend` during the jump at another camera than the one before it is the `moveend` of the jump.)
        if (this.ending !== undefined) return void (same(this.ending) || (this.ending = null));
        this.target = this.called = undefined;
        if (!fn || this.ownJump || same(target)) return;
        const [lng0, lat0, zoom, bearing, pitch] = now, fed = this.fed;
        let r: CameraChanges | undefined;
        // (With the main renderer the engine applied the function to the camera of the last frame, and of a jump too. The
        // function gets that camera again: a controlled map whose state changed after that frame returns its new state, and the
        // map goes there (#3605, #3892). A function that changes the camera on each call returns the camera that the frame drew,
        // and the map does not jump without end; nor does it after a jump, whose camera no frame drew yet (#1970, #3266).)
        if (this.onMain) {
            if (!fed || !same(fed[1])) return;
            r = this.cameraResult(fn, fed[0]);
        } else r = same(called?.[0]) ? called![1] : this.cameraResult(fn, now);
        if (!r || typeof r != 'object') return;
        const [lng, lat] = r.center ? toLngLat(r.center as LngLatLike) : [lng0, lat0], far = (a: number | undefined, b: number) => typeof a == 'number' && Math.abs(a - b) > 1e-9;
        if (!(far(lng, lng0) || far(lat, lat0) || far(r.zoom, zoom) || far(r.bearing, bearing) || far(r.pitch, pitch))) return;
        // (The events of the jump fire during the call, or after it when this runs in a listener of the events of a
        // jump: then the next `moveend` at the camera of the jump is the one of the jump.)
        this.ending = now;
        this.correcting = true;
        try { this.jumpTo({center: [lng, lat], zoom: r.zoom, bearing: r.bearing, pitch: r.pitch}); } finally {
            if (this.ending) this.target = pose(this.tr);
            this.ending = this.correcting = undefined;
        }
    }
    /** The camera of the jump of `endCameraUpdate` while its `moveend` has not fired yet. */
    declare private target?: number[];
    /** During the jump of `endCameraUpdate`, the camera before it, or null once the `moveend` of the jump fired. */
    declare private ending?: number[] | null;
    /** The camera of the last call of the function at a `move` event, and what the function returned. */
    declare private called?: [number[], CameraChanges | undefined];
    /** The camera that the last frame drew after the function of `setTransformCameraUpdate` changed it. */
    declare private drawn?: number[];
    /** With the main renderer, the camera that the function was given in the last frame and the camera that the frame drew. */
    declare private fed?: number[][];
    /** The scroll wheel and the trackpad zoom the map. */
    declare readonly scrollZoom: ScrollZoomHandler;
    /** A pinch with two fingers zooms and turns the map. `disableRotation()` keeps only the zoom. */
    declare readonly touchZoomRotate: TouchZoomRotateHandler;
    /** The rates of `scrollZoom.setZoomRate` and `scrollZoom.setWheelZoomRate`. */
    private wheelRates: [number?, number?] = [];
    /** With the main renderer, during a gesture: the camera that it asked for in the last frame and the camera that the function made of it. Empty from a step to the next frame. */
    declare private asked?: number[][];
    /** The wait for the end of a wheel zoom, and the `idle` of the engine that came during it. */
    declare private wheelRest?: ReturnType<typeof setTimeout>;
    declare private idleHeld?: EngineEvent;
    /**
     * As in MapLibre GL JS, a drag on the globe fires no events of the zoom, which changes with the latitude so that the globe keeps its
     * size (#6060), and neither does an ease to the zoom that the map has, such as the pan of an arrow key (#6071). A wheel or a pinch during the drag changes that size too. (At `maxZoom` a drag to the equator makes the globe smaller.)
     */
    protected override zoomed(e: {lat: number; zoom: number; moving?: boolean}, was: {lat: number; zoom: number}) {
        const {tr} = this;
        if (this.forMapLibre && tr.globeness && this.run?.level) return false;
        if (!this.forMapLibre || !tr.globeness || !this.dragging && (!this.awaitingInertia || e.moving)) return super.zoomed(e, was);
        const by = e.zoom - was.zoom - keepSize(tr.scaleLat(was.lat), tr.scaleLat(e.lat));
        return by > 1e-9 || by < -1e-9 && e.zoom < tr.maxZoom;
    }
    /** As in MapLibre GL JS, a wheel zoom ends 200 ms after its last frame, and an event before that goes on with it (#5064). */
    protected override rested() { if (this.scrollZoom.isActive()) this.endWheel(200); else this.halt(); }
    private endWheel(ms: number) {
        clearTimeout(this.wheelRest);
        this.wheelRest = setTimeout(() => {
            this.wheelRest = undefined;
            if (this.removed) return;
            const idle = this.idleHeld;
            this.idleHeld = undefined;
            this.scrollZoom.active = false;
            // (A drag that began meanwhile goes on with the movement and ends it. The zoom ends here, and `stop()` in `zoomend` gives a `moveend`, #6044.)
            if (this.dragging) this.reporting(() => { this.report = {}; this.endAxes(); }); else this.halt();
            if (idle && !this.removed) this.onEngineEvent(idle);
        }, ms);
    }
    protected override halt() {
        clearTimeout(this.wheelRest); this.wheelRest = this.idleHeld = this.unsent = undefined;
        if (this.report) this.report.left ??= [];
        if (this.run) this.endRun(() => super.halt()); else super.halt();
    }
    protected override endEase() { if (this.easedDuringDrag) this.endRun(() => super.endEase()); }
    /** Ends the ease that runs with `end`, whose events wait in the queue also during a gesture: they come after the start events of that ease. */
    private endRun(end: () => void) {
        const {run} = this;
        // (The events of its frame that did not fire yet are dropped, as in MapLibre GL JS: no `zoom` comes after its `zoomend`.)
        if (run && !run.done) this.waiting = this.waiting?.filter(e => e[3] !== run);
        if (run && this.report?.of === run) this.report.left = [];
        this.run = undefined;
        // (The end events are one group: an ease that a listener of `zoomend` starts comes after the `moveend`.)
        this.queued(end, run?.own);
    }
    declare private cameraUpdate?: (tr: CameraLike) => CameraChanges | undefined;
    /** The last cameras of the map: a controlled map's state can be a few `move` events behind, and that is no change. */
    declare private recent?: number[][];
    private checkCameraUpdate() {
        const fn = this.cameraUpdate, recent = this.recent!;
        if (!fn || this.ownJump) return;
        const now = pose(this.tr);
        // (On the main thread the function already saw the camera of a frame before it changed it, and a second call
        // with the changed camera would replace that camera in react-map-gl.)
        if (this.onMain && this.drawn?.every((v, i) => v === now[i])) return;
        if (__DEV__) { recent.unshift(now); recent.length = Math.min(recent.length, 8); }
        const r = this.cameraResult(fn, now);
        if (!this.onMain) this.called = [now, r];
        if (!__DEV__ || this.onMain || !r || typeof r != 'object' || this.warned.has('setTransformCameraUpdate')) return;
        const c = r.center as {lng?: number; lat?: number} | number[] | undefined, lng = Array.isArray(c) ? c[0] : c?.lng, lat = Array.isArray(c) ? c[1] : c?.lat;
        const same = (a: number | undefined, b: number) => typeof a != 'number' || Math.abs(a - b) < 1e-9;
        if (recent.some(k => [lng, lat, r.zoom, r.bearing, r.pitch].every((v, i) => same(v, k[i])))) return;
        this.warned.add('setTransformCameraUpdate');
        console.warn('[map-jr-gl] E210 setTransformCameraUpdate: the function changed the camera of a movement. This library draws that camera only when the movement ends (react-map-gl: onMove did not set viewState to e.viewState). To keep the map in a region, use the option maxBounds.');
    }
    /**
     * Sets the pitch in degrees above which the far part of a raster map is sharper. `null` or `undefined` sets the default, 20. A value outside 0 to 180 throws.
     */
    setAnisotropicFilterPitch(pitch?: number | null) {
        pitch ??= 20;
        if (!(pitch >= 0 && pitch <= 180)) throw new Error(`[map-jr-gl] E2011 setAnisotropicFilterPitch(${pitch}): the pitch is not from 0 to 180. Pass degrees from 0 to 180, or null for the default (20).`);
        this.tr.aniso = pitch;
        // (This sends the limits of the camera again, and with them the pitch, to the engine.)
        return this.setRenderWorldCopies(this.tr.worldCopies);
    }
    /** Returns the pitch in degrees above which raster tiles are filtered anisotropically (20 by default). */
    getAnisotropicFilterPitch() { return this.tr.aniso; }
    /**
     * Changes how detailed the tiles far from the camera are in a tilted view, for one source or all.
     * A value below 1 counts as 1.
     */
    setSourceTileLodParams(maxZoomLevelsOnScreen: number, tileCountMaxMinRatio: number, sourceId?: string) {
        if (sourceId && !this.getSource(sourceId)) throw new Error(`[map-jr-gl] E1021 setSourceTileLodParams: there is no source "${sourceId}". Add the source first, or leave out the ID for all sources.`);
        const sources = sourceId ? [sourceId] : Object.keys(this.resolved?.sources ?? {}), lod = [Math.max(1, maxZoomLevelsOnScreen), Math.max(1, tileCountMaxMinRatio)];
        for (const id of sources) this.lods[id] = lod;
        this.post({type: 'lod', sources, lod});
        return this;
    }
    /** The parameters of `setSourceTileLodParams` by source: a new engine gets them again (#1050). */
    private lods: Record<string, number[]> = Object.create(null);
    /** A new engine (after a lost context or a fall back) gets what the calls of this entry set: the constraint and the parameters of the tile cover; #1050. */
    protected override resend() {
        super.resend();
        if (this.tr.fov !== FOV) this.post({type: 'jump', fov: this.tr.fov});
        const fn = this.tr.customConstrain;
        if (fn) void this.ask(id => ({type: 'bound', id, fn}));
        if (this.onMain && this.cameraUpdate) this.post({type: 'cameraUpdate', fn: this.cameraFrame()});
        for (const [id, lod] of Object.entries(this.lods)) this.post({type: 'lod', sources: [id], lod});
        if (Object.values(this.debugDraw).some(v => v)) this.post({type: 'debug', on: {...this.debugDraw}});
        if (isTimeFrozen()) this.tellNow(now());
    }
    /** Sets a function `fn(lngLat, zoom)` that returns the `{center, zoom}` to allow. `null` removes it. */
    setTransformConstrain(fn?: ((lngLat: LngLat, zoom: number) => {center: LngLatLike; zoom: number}) | null) {
        // The engine calls the function on each change of the camera, so it must run on this thread, as a custom layer does.
        if (fn && !this.onMain) {
            this.mistake('setTransformConstrain', __DEV__ ? "[map-jr-gl] E1020 setTransformConstrain has no effect: the function needs the map to draw on the main thread. Pass renderer: 'main' to new Map()." : '');
            return this;
        }
        const wrap = fn ? (t: typeof this.tr) => { const r = fn(new LngLat(t.lng, t.lat), t.zoom); [t.lng, t.lat] = toLngLat(r.center); t.zoom = r.zoom; } : null;
        this.tr.customConstrain = wrap;
        this.tr.set(undefined);
        void this.ask(id => ({type: 'bound', id, fn: wrap}));
        return this;
    }

    // ---- zoomSnap, zoomSnapOffset and setEventedParent, as in MapLibre GL JS ----
    /**
     * Sets the step of the zoom, as in MapLibre GL JS. Above 0, a camera method ends at a multiple of it, moved by
     * `setZoomSnapOffset`. `cameraForBounds` and `fitBounds` take the one below. The zoom buttons, keys, double click and
     * double tap move by a step above 1.
     */
    setZoomSnap(snap: number) { this.zoomSnap = snap; return this; }
    /** Returns the step of the zoom that the option `zoomSnap` or `setZoomSnap` set, or 0 when the zoom does not snap. */
    getZoomSnap() { return this.zoomSnap; }
    private zoomSnap = 0;
    /** Sets where the steps of `zoomSnap` start, as in MapLibre GL JS. A step of 1 and an offset of 0.25 give 0.25, 1.25 and so on. */
    setZoomSnapOffset(offset: number) { this.zoomSnapOffset = offset; return this; }
    /** Returns the offset that the option `zoomSnapOffset` or `setZoomSnapOffset` set, or 0. */
    getZoomSnapOffset() { return this.zoomSnapOffset; }
    private zoomSnapOffset = 0;
    /**
     * @internal The longitude of the copy of the world that `project` draws at, which `getLngLat()` of a `Marker` and a
     * `Popup` gives, as MapLibre's `smartWrap` does: the copy nearest the center, or -180..180 without copies of the world
     * and on the globe (#4311).
     */
    shownLng(lng: number) { return this.tr.copies && !this.tr.globeness ? lng + 360 * Math.round((this.tr.lng - lng) / 360) : Math.abs(lng) > 180 ? new LngLat(lng, 0).wrap().lng : lng; }
    /** The options with the zoom on a step of `zoomSnap`: the nearest one, the one above for `dir` > 0, the one below for `dir` < 0. */
    private snapped<T extends {zoom?: number}>(o: T, dir = 0): T {
        const s = this.zoomSnap;
        if (o.zoom === undefined || !(s > 0)) return o;
        const inv = 1 / s, from = this.zoomSnapOffset, z = (o.zoom - from) * inv;
        return {...o, zoom: (dir > 0 ? Math.ceil(z - 1e-9) : dir < 0 ? Math.floor(z + 1e-10) : Math.round(z)) / inv + from};
    }
    protected override stepZoom(d: number) { return this.tr.zoom + d * Math.max(1, this.zoomSnap); }
    cameraForBounds(...args: Parameters<CoreMap['cameraForBounds']>) { const r = this.snapped(super.cameraForBounds(...args), -1); return {...r, center: lngLat(r.center.lng, r.center.lat)}; }
    /** @internal (A turn of a mouse wheel ends at a multiple of zoomSnap, as in MapLibre GL JS.) */
    /** @internal As in MapLibre GL JS, the inertia of a rotate drag that ends closer to north than bearingSnap ends at bearing 0 (#1834). */
    protected override spinBearing(bearing: number) { const b = (bearing % 360 + 540) % 360 - 180; return b !== 0 && Math.abs(b) < this.bearingSnap ? 0 : bearing; }
    protected override post(c: Command, transfer?: Transferable[]) {
        // (An ease that a listener starts, see `unsent`.)
        if (c.type === 'ease' && this.waiting) { c.at = Date.now(); this.unsent = c; return; }
        if (c.type === 'wheel') { if (this.run) this.run.level = false; c.rates = this.wheelRates; if (this.wheelRest) this.endWheel(1000); /* (at the limit of the zoom, the map does not move again) */ if (this.zoomSnap > 0) { c.snap = this.zoomSnap; c.from = this.zoomSnapOffset; } }
        if (c.type === 'jump' && this.ofStyle) c.wheel = this.tr.zoom - this.ofStyle[1];
        // (The report of a worker comes later than the frame, and a style before it must not replace the camera of the user, #5623. At the limit of the zoom, a wheel moves nothing.)
        if (this.forMapLibre && !this.cameraChanged && (c.type === 'pan' || c.type === 'rotate' || (c.type === 'wheel' || c.type === 'zoom') && (c.delta > 0 ? this.tr.zoom < this.tr.maxZoom : this.tr.zoom > this.tr.zoomFloor))) requestAnimationFrame(() => { this.cameraChanged = true; });
        // (A press ends the inertia, also when the drag of that press begins before the `moveend`.)
        if (c.type === 'stop' && !this.dragging) this.asked = undefined;
        // As in MapLibre GL JS, the inertia of a pan that ends closer to north than bearingSnap ends at bearing 0 (#1834).
        if (c.type === 'fling' && this.tr.bearing !== 0 && Math.abs(this.tr.bearing) < this.bearingSnap) c.bearing = 0;
        // (The events of a gesture have the input event that moved the map, as in MapLibre GL JS, #5482. A drag sends its moves once a frame.)
        if (this.input && /^(wheel|pan|rotate|zoom|fling)$/.test(c.type)) this.moveData = this.input;
        super.post(c, transfer);
    }
    /** `{originalEvent}` of the last pointer, touch or wheel event of the map. */
    declare private input?: EventData;
    /** `{originalEvent}` while the map acts on a key, a double click or the end of a gesture: the camera call that it makes takes it. */
    declare private acting?: EventData;
    protected override actOn(originalEvent: Event, f: () => void) { this.acting = {originalEvent}; try { f(); } finally { this.acting = undefined; } }
    /**
     * Passes each event of the map to `parent.fire` too, with the fields of `data`.
     */
    setEventedParent(parent?: {fire(e: object): unknown; listens?(type: string): boolean} | null, data?: object | (() => object)) {
        this.parent = parent ? [parent, data] : undefined;
        return this;
    }
    declare private parent?: [{fire(e: object): unknown; listens?(type: string): boolean}, (object | (() => object))?];
    override fire(type: string | {type: string}, data: Record<string, unknown> = {}): void | PromiseLike<unknown> {
        if (typeof type == 'object') { data = type as Record<string, unknown>; type = type.type; }
        if (!/^(move|zoom|rotate|pitch|roll)(start|end)?$/.test(type)) return this.fireNow(type, data);
        // (A listener ended the ease of this report: the rest of its events are dropped, and the axes stay as the listener left them.)
        const {report} = this, left = !this.waiting && /^(?!movestart).*[^d]$/.test(type) && report?.left;
        if (left) { [this.zooming, this.rotating, this.pitching, this.rolling] = left as [boolean, boolean, boolean, boolean]; return; }
        // The `eventData` of the camera call that made this move (see `jumpTo`). The move's own fields win.
        if (this.moveData) data = {...this.moveData, ...data};
        if (type === 'moveend') this.moveData = undefined;
        // (As in MapLibre GL JS, the events of a gesture do not wait, and a camera call of their listeners fires its events during the call.)
        if (this.byGesture() && !this.easedDuringDrag) this.run = undefined;
        if (this.adding) this.waiting!.push([type, data, this.own]);
        else if (report && this.run && !this.waiting) this.queued(() => this.waiting!.push([type as string, data]));
        else return this.fireNow(type, data);
    }
    private fireNow(type: string, data: Record<string, unknown>): void | PromiseLike<unknown> {
        const r = this.dispatch(type, data), p = this.parent, up = () => { if (p && (p[0].listens?.(type as string) ?? true)) p[0].fire({...data, ...(typeof p[1] == 'function' ? p[1]() : p[1]), type, target: this}); };
        // (A click waits for its features: the parent gets it after the listeners of the map.)
        return r ? r.then(() => this.removed || up()) : up();
    }

    /**
     * Creates a map with the options of MapLibre GL JS, and the options `renderer`, `strict`, `fonts`, `fontFamily` and
     * `nonce` of this library.
     */
    // (The first signature takes a variable of the type `MapOptions`; the second takes other options of MapLibre GL JS.)
    constructor(options: MapOptions);
    constructor(options: MapOptions & {[option: string]: unknown});
    constructor(options: MapOptions & {[option: string]: unknown}) {
        const o = options as Record<string, any>, context = o.canvasContextAttributes;
        // The name that stylesheets for MapLibre GL JS select by, added before the core measures the container, as
        // MapLibre GL JS does: CSS on `.maplibregl-map` can give the container its size.
        (typeof o.container == 'string' ? document.getElementById(o.container) : o.container)?.classList?.add('maplibregl-map');
        // (MapLibre GL JS has `antialias` in `canvasContextAttributes`.)
        // (A transformConstrain function runs in the engine, so without a renderer the map draws on the main thread.)
        // (#4571: with no option, the attribution is compact at every width, as in MapLibre GL JS; `{}` and `true` keep the 640-px rule.)
        super({...options, ...o.attributionControl === undefined && {attributionControl: {compact: true}}, ...context?.antialias !== undefined && {antialias: context.antialias}, ...o.transformConstrain && !o.renderer && {renderer: 'main'}});
        this.strict = !!o.strict;
        // (#3991: `globalState` sets the values of `global-state` expressions, and `setStyle` sets them again, as in MapLibre GL JS.)
        this.initialState = o.globalState;
        this.applyState(o.globalState);
        this.mainThread = (o.transformConstrain && !o.renderer ? 'main' : o.renderer ?? loadDefaults.renderer) === 'main';
        // (The core constrained the camera of the options already: it is set again with the function.)
        if (o.transformConstrain) { this.setTransformConstrain(o.transformConstrain); this.jumpTo({center: o.center, zoom: o.zoom}); }
        // (A canvas that replaces this one is a copy of it.)
        this.getCanvas().classList.add('maplibregl-canvas');
        this.keepListeners();
        // As in MapLibre GL JS, a map takes the camera of each new style until something sets its camera: an option, a call, an
        // input or a style (#5536, #5551), also before the first style (#5552). A resize and a limit of the camera set none.
        if (this.forMapLibre) {
            const start = Object.assign(new Transform(), this.tr), tr = Object.assign(new Transform(), this.tr), image = this.atStart();
            start.set([0, 0], 0, 0, 0, 0);
            // (With a first view from the server, the camera is that of the image: only the options count.)
            if (image) tr.set(o.center ?? [0, 0], o.zoom ?? 0, o.bearing ?? 0, o.pitch ?? 0, o.roll ?? 0);
            if (image && o.bounds || pose(tr).some((v, i) => v !== pose(start)[i])) this.cameraChanged = true;
        }
        // (A movement of a call or of the user. `jumpTo` counts for itself.)
        let last = this.view();
        this.on('move', () => { if (!this.cameraChanged && !this.yields && this.forMapLibre && last !== (last = this.view()) && this.ofMovement && this.isMoving()) this.cameraChanged = true; });
        this.on('style.load', () => {
            const p = this.placed, again = p && !this.isMoving() && p[1] === this.view() && (p[2] !== this.tr.proj || p[3] !== this.tr.globe);
            if (again) this.cameraChanged = false; // (the style placed the map before the projection was there)
            if (!this.isMoving() || this.yields) this.takeCamera(again ? p[0] : this.rawStyle);
            this.placed = undefined;
            this.yields = this.anew = false;
        });
        this.styleGiven(o.style);
        // As in MapLibre GL JS, the element of getCanvasContainer() has `maplibregl-touch-drag-pan` while dragPan is
        // enabled and `maplibregl-touch-zoom-rotate` while touchZoomRotate is enabled. Wrappers read them; the library does not.
        for (const [handler, name] of [[this.dragPan, 'touch-drag-pan'], [this.touchZoomRotate, 'touch-zoom-rotate']] as const) {
            const el = this.getCanvasContainer(), set = () => el.classList.toggle('maplibregl-' + name, handler.isEnabled());
            const {enable, disable} = handler;
            handler.enable = (opts?: unknown) => { enable.call(handler, opts); set(); };
            handler.disable = () => { disable.call(handler); set(); };
            set();
            this.once('remove', () => el.classList.remove('maplibregl-' + name));
        }
        // The rates of the zoom gestures, which the main API does not have (#5498).
        const rates = this.wheelRates, touch = this.touchZoomRotate as TouchZoomRotateHandler;
        Object.assign(this.scrollZoom, {setZoomRate(rate: number) { rates[0] = rate; }, setWheelZoomRate(rate: number) { rates[1] = rate; }});
        Object.assign(touch, {setZoomRate(rate?: number) { touch.rate = rate ?? 1; }, setZoomThreshold(levels?: number) { touch.threshold = levels ?? .1; }});
        // (`instanceof DragPanHandler` and the other classes of maplibre-compat.ts read this tag.)
        for (const k of ['dragPan', 'scrollZoom', 'doubleClickZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'keyboard', 'boxZoom', 'cooperativeGestures'] as const) (this[k] as {_handler?: string})._handler = k;
        if (typeof o.style === 'string') this.styleUrl = o.style;
        if (o.maxBounds) this.setMaxBounds(o.maxBounds);
        if (o.cooperativeGestures) this.cooperativeGestures.enable();
        if (o.centerClampedToGround === false) this.setCenterClampedToGround(false);
        if (o.elevation != null) this.setCenterElevation(o.elevation);
        if (__DEV__ && (o as {glyphs?: unknown}).glyphs !== undefined) console.warn('[map-jr-gl] E52 Map: the option glyphs was removed and has no effect; the map loads the glyph files of the style. Remove the option. To draw text with the fonts of the browser, remove "glyphs" from the style.');
        if (o.locale != null && typeof o.locale != 'object') { if (__DEV__) console.warn('[map-jr-gl] E42 Map: the option locale is not an object. Pass an object such as {"NavigationControl.ZoomIn": "Zoom avant"}.'); }
        else this.uiLocale = o.locale;
        const title = this._getUIString('Map.Title');
        if (title != null) this.getCanvas().setAttribute('aria-label', title);
        // (MapLibre GL JS 6.17 has no option projection and draws Mercator for it: pages that pass it expect that.)
        if (o.projection && ((o.projection as {type?: unknown}).type ?? o.projection) !== 'mercator')
            this.mistake('new Map(): the option projection', __DEV__ ? '[map-jr-gl] E463 new Map(): the option projection has no effect, as in MapLibre GL JS 6.17. Put "projection": {"type": "globe"} into the style, or call map.setProjection({type: "globe"}) after the style has loaded.' : '');
        this.unsupported('The option canvasContextAttributes (but for antialias)', !context || !Object.keys(context).some(k => k !== 'antialias' && k !== 'preserveDrawingBuffer'));
        if (context?.preserveDrawingBuffer)
            this.mistake('new Map(): canvasContextAttributes.preserveDrawingBuffer', __DEV__ ? '[map-jr-gl] E387 new Map(): canvasContextAttributes.preserveDrawingBuffer has no effect. Read the canvas with map.toBlob(), and remove the option.' : '');
        // (Development build, #2265: `fonts` and `addFonts()` take an object of font faces, and nothing else loads a font.)
        if (__DEV__) {
            const bad = fontsMistake(o.fonts);
            if (bad) this.mistake('new Map(): the option fonts', mistake(2265, 'new Map(): the option fonts', bad));
            const add = this.addFonts;
            this.addFonts = faces => { const bad = fontsMistake(faces); if (bad) this.mistake('addFonts()', mistake(2265, 'addFonts()', bad)); return add.call(this, faces); };
        }
        if (__DEV__) for (const k in o) { const text = unknownMapOption(k); if (text) this.mistake('new Map(): the option ' + k, text); }
        this.unsupported('The option logoPosition', !o.logoPosition);
        // (#5120: each value that asks for something that the map does not do. The other value of each is the default of MapLibre GL JS.)
        this.unsupported('The option maplibreLogo', !o.maplibreLogo);
        this.unsupported('The option trackResize: false', o.trackResize !== false);
        this.unsupported('The option clickTolerance', o.clickTolerance == null || o.clickTolerance === 3);
        // (The map follows the setting of the system for reduced motion: true and false both ask for something else.)
        this.unsupported('The option reduceMotion', o.reduceMotion == null);
        this.unsupported('The option maxTileCacheSize', o.maxTileCacheSize == null);
        if (o.transformCameraUpdate)
            this.mistake('new Map(): the option transformCameraUpdate', __DEV__ ? '[map-jr-gl] E5120 new Map(): the option transformCameraUpdate has no effect. Create the map with renderer: "main" and pass the function to map.setTransformCameraUpdate().' : '');
        // (Development build) `validateStyle: false` skips the check of the style, as in MapLibre GL JS (#1748, #2121). `setStyle` can override it for one style.
        if (__DEV__) this.noValidate = this.noValidateMap = o.validateStyle === false;
        // (MapLibre GL JS 6.20 only checks terrainSkirtLength for "none": a number draws the skirts of "auto" there too, and here it warns.)
        this.noSkirt = o.terrainSkirtLength === 'none';
        this.unsupported('A number as the option terrainSkirtLength', typeof o.terrainSkirtLength !== 'number');
        // (MapLibre GL JS reads this one, and `strict: true` throws for it in both builds: it changes the font of ideographs. Its default is "sans-serif".)
        this.unsupported('The option localIdeographFontFamily', o.localIdeographFontFamily === undefined || o.localIdeographFontFamily === 'sans-serif');
        // (Labels here always fade for a fixed time, and a drag with the right button always turns and tilts the map.)
        this.unsupported('The option fadeDuration', o.fadeDuration === undefined || o.fadeDuration === 300);
        this.unsupported('The option pitchWithRotate: false', o.pitchWithRotate !== false);
        this.rollEnabled = !!o.rollEnabled;
        this.bySource = o.crossSourceCollisions === false;
        this.keepExpired = o.refreshExpiredTiles === false;
        if (o.anisotropicFilterPitch != null) this.setAnisotropicFilterPitch(o.anisotropicFilterPitch);
        // The drag handlers of MapLibre GL JS take options that this library does not read (#673): one warning each.
        const dragOptions = (name: string, used: boolean, todo: string) => {
            if (used) this.mistake(name, __DEV__ ? `[map-jr-gl] E1855 ${name} has no effect: the drag handlers here have no options. ${todo}.` : '');
        };
        for (const k of ['dragPan', 'dragRotate'] as const) {
            dragOptions(`new Map(): an object as the option ${k}`, typeof o[k] == 'object' && o[k] !== null, __DEV__ ? 'Remove it, or pass true' : '');
            const handler = this[k], on = handler.enable.bind(handler);
            handler.enable = (options?: unknown) => { dragOptions(`map.${k}.enable(options)`, typeof options == 'object' && options !== null, __DEV__ ? 'Call enable() with no argument' : ''); on(); };
        }
        dragOptions('new Map(): the option rotateSpeed', o.rotateSpeed !== undefined && o.rotateSpeed !== 0.8, __DEV__ ? 'Remove it; the speed is fixed at 0.8' : '');
        dragOptions('new Map(): the option pitchSpeed', o.pitchSpeed !== undefined && o.pitchSpeed !== -0.5, __DEV__ ? 'Remove it; the speed is fixed at -0.5' : '');
        dragOptions('new Map(): the option aroundCenter: false', o.aroundCenter === false, __DEV__ ? 'Remove it; the map always rotates around the center' : '');
        if (o.zoomSnap) {
            // (A start that fits `bounds` takes the step below, as `fitBounds` does.)
            const fit = o.bounds && this.cameraForBounds(o.bounds, {bearing: o.bearing, ...o.fitBoundsOptions});
            this.zoomSnap = o.zoomSnap;
            this.zoomSnapOffset = o.zoomSnapOffset || 0;
            const given = this.cameraChanged; // (a snap of the start camera is no camera call)
            this.jumpTo(this.snapped({zoom: this.tr.zoom}, fit && Math.abs(fit.zoom - this.tr.zoom) < 1e-9 ? -1 : 0));
            this.cameraChanged = given;
        }
        if (typeof o.bearingSnap == 'number') this.bearingSnap = o.bearingSnap;
        // As in MapLibre GL JS, a gesture (a drag, a wheel zoom, a pinch, a rotate or a tilt) that ends with the map
        // closer to north than bearingSnap turns the map north. The inertia of a pan or of a rotate drag ends at north (see
        // `post` and `spinBearing`); after a gesture without inertia, the snap follows the gesture.
        // `byHand` is a field: a camera method that the page calls ends the gesture, so a late `idle` or report of the
        // gesture does not snap the page's move (#2246).
        const handlers = [this.dragPan, this.dragRotate, this.touchZoomRotate, this.touchPitch];
        const held = this.gesturing = () => handlers.some(h => h.isActive());
        this.on('move', () => { this.byHand ||= held(); });
        const wheel = () => { this.byHand ||= this.scrollZoom.isEnabled(); };
        const box = this.getCanvasContainer();
        box.addEventListener('wheel', wheel, {passive: true});
        // (The container of the application can stay in the page, and it must not keep a removed map; #5467.)
        this.once('remove', () => box.removeEventListener('wheel', wheel));
        // (A pause during a gesture also ends a move: the snap waits until the pointers of the gesture lift.)
        const end = () => {
            if (!this.byHand || held() || this.isMoving() || this.turnPending()) return;
            this.byHand = false;
            if (this.tr.bearing !== 0) this.snapToNorth();
        };
        this.on('moveend', end);
        // (A rotate drag that ends where it started has no camera report: its turn counts as done at `idle`.)
        this.on('idle', end);
        for (const type of ['pointerup', 'touchend'] as const) {
            // (The lift marks a gesture too, because its moves can come with no frame and so no `move` before it, #1954.)
            // (On the worker renderer the camera of the last moves can come after the lift: the snap waits for its `moveend`, #2152.)
            const lifted = () => { this.byHand ||= held(); setTimeout(end); };
            addEventListener(type, lifted, true);
            this.once('remove', () => removeEventListener(type, lifted, true));
        }
        super.setMissingStyleImageResolver((name, later) => this.styleImage(name, later));
        // (`remove()` does not call `onRemove` of an image, as in MapLibre GL JS: it only stops the frames; #2235.)
        this.once('remove', () => { this.imagesTurn++; for (const name of [...this.animated.keys()]) this.dropAnimated(name, false); });
    }

    // ---- The images in metadata["map-jr:images"] of the style (#759), as the main entry has them (#495) ----
    // The code is in a file loaded only for a style that has the key (see compat-style-images.ts). `styleImageNames`
    // has the names of the images that came from the style; an image that the page adds wins.
    private imagesSeen: unknown;
    private imagesTurn = 0;
    private imagesFor?: Promise<((name: string) => unknown) | void>;
    private styleImageNames = new Set<string>();
    /** The names that the page removed from this style: a layer that asks for one again does not get the image of the style, as with an image of a sprite in MapLibre GL JS (#5860). */
    private removedImages = new Set<string>();
    private resolver: ((id: string) => void | Promise<void>) | null = null;
    setMissingStyleImageResolver(resolver: ((id: string) => void | Promise<void>) | null) { this.resolver = resolver; return this; }
    // (On a map with `plugins`, the resolver is that of the main API, which gives the images of the description.)
    protected override asksPage() { return this.forMapLibre && !!this.resolver; }
    /** Adds an image for `icon-image` under `name`, and returns a promise of the map. The image can be a `StyleImageInterface` whose `data` is a `StyleImageWebGLData`, as in MapLibre GL JS. */
    addImage(name: string, image: Parameters<CoreMap['addImage']>[1] | StyleImageInterface, options?: Parameters<CoreMap['addImage']>[2]) {
        const args = [name, image as Parameters<CoreMap['addImage']>[1], options] as const;
        // (Before `onAdd` and the state: as MapLibre GL JS, a mismatch throws at once and changes nothing; #2233.)
        this.checkPixels(name, args[1]);
        this.styleImageNames.delete(name);
        this.dropAnimated(name);
        // An image with `render` (StyleImageInterface; #1746) gets `onAdd`, and `render` at each frame that the map draws while a tile
        // in view or a pattern uses it (#2236): when it
        // returns true, its `data` is sent again. On the main renderer it runs before the frame and the pixels show in it, as
        // in MapLibre GL JS; the worker renderer does not wait, and they show a frame later (#2128). As in MapLibre GL JS, this
        // does not repaint. A map without such images has no hook.
        // An image whose `data` has `renderWithWebGL` (#2784) draws into the WebGL context of the map, which only the engine
        // on this thread shares: the map moves there as for a custom layer. The image gets a transparent place of its size,
        // and its code draws into that place before a frame (custom-layers.ts, loaded with the first such image).
        const gl = webgl(image);
        if (gl || typeof (image as StyleImageInterface).render == 'function') {
            if (!this.animated.size) { this.post({type: 'beforeFrames', on: true}); this.beforeFrame = this.renderImages; }
            this.animated.set(name, image as StyleImageInterface);
            (image as StyleImageInterface).onAdd?.(this as never, name);
        }
        if (!gl) {
            const added = this.track(name, super.addImage(...args));
            // (An image of the style of this name was not added while this one loaded: it is added when this one fails, #5718.)
            added.catch(() => this.imagesFor?.then(put => { if (!this.removed) put?.(name); }));
            return added;
        }
        this.webglImages ??= this.onThisThread(m => { this.drawImages = m.webglImages(this, this.animated, () => this.ask(id => ({type: 'glImages', id}))); }).then(() => { if (!this.drawImages) this.webglImages = undefined; });
        const {width, height} = image as StyleImageInterface;
        return super.addImage(name, {width, height, data: new Uint8Array(width * height * 4)}, options);
    }
    /** The last image of each name that loads, of the page or of the style: a promise that does not reject (#5813). */
    private loads = new globalThis.Map<string, Promise<unknown>>();
    private track<T>(name: string, added: Promise<T>) {
        const load: Promise<unknown> = added.catch(() => {}).then(() => { if (this.loads.get(name) === load) this.loads.delete(name); });
        this.loads.set(name, load);
        return added;
    }
    declare private webglImages?: Promise<unknown>;
    /** Moves the engine to this thread when it draws in a worker, and then runs `start` with the code of custom-layers.ts, which draws with the WebGL context of the map. */
    private onThisThread(start: (m: typeof import('./custom-layers.ts')) => void) {
        const moved = this.mainThread || this.toMainThread();
        this.mainThread = true;
        return Promise.resolve(moved).then(() => import('./custom-layers.ts')).then(start, error => { this.mainThread = this.renderer === 'main'; this.fire('error', {error}); }); // (the next such layer or image tries again)
    }
    declare private drawImages?: (used: string[]) => void;
    /** Replaces the pixels of an image added earlier and keeps its options. An image of another size, or a name that has no image, fires an `error` event and changes nothing, as in MapLibre GL JS. Returns a promise of the map; MapLibre GL JS returns the map. */
    updateImage(name: string, image: Parameters<CoreMap['addImage']>[1] | StyleImageInterface) {
        // (An unknown name fires an `error` with the text of MapLibre GL JS and changes nothing; the main API throws; #2417.)
        // (An icon of the sprite is an image that the map has, but its pixels cannot be changed here, #5995.)
        if (!this.imageInputs.has(name)) { this.fire('error', {error: this.spriteNames.includes(name) ? new Error(`[map-jr-gl] E5995 updateImage("${name}"): an icon of the sprite cannot be updated. To replace it, call addImage("${name}", image) with the options that you need, such as pixelRatio.`) : new Error('The map has no image with that id. If you are adding a new image use `map.addImage(...)` instead.')}); return Promise.resolve(this); }
        // (An image that draws with WebGL, before or after, takes a new place: addImage gives it, with the options of the old image.)
        if (webgl(image) || webgl(this.animated.get(name))) return this.addImage(name, image, this.imageInputs.get(name)?.[1]);
        const size = (i?: unknown) => { const {width, height, naturalWidth, naturalHeight} = (i ?? {}) as Record<string, number>; return [naturalWidth ?? width, naturalHeight ?? height]; };
        const [width, height] = size(this.imageInputs.get(name)?.[0]), [newWidth, newHeight] = size(image);
        if (width >= 0 && newWidth >= 0 && (width !== newWidth || height !== newHeight)) { this.fire('error', {error: new Error(`[map-jr-gl] E2242 updateImage("${name}"): the image is ${width}×${height}, but the new one is ${newWidth}×${newHeight}. Pass an image of the same size, or call removeImage() and then addImage().`)}); return Promise.resolve(this); }
        // (When the new pixels have the size of the old ones, they are copied into the texture in place and the map redraws
        // without placing its icons again. Another size replaces the image as `addImage` would, #949. Pixels and drawables go
        // to the map at the end of the task: of several calls in one task, only the last is sent, #979.)
        const source = image as Parameters<CoreMap['addImage']>[1];
        this.checkPixels(name, source, 'updateImage');
        if (this.templates.has(name) || typeof source === 'string' && source.trimStart().startsWith('<') && templateSlots(source).length) {
            const options = this.imageInputs.get(name)?.[1]; // (`removeImage` forgets them, #5863.)
            return super.removeImage(name).addImage(name, source, options);
        }
        // Pixels and drawables wait for the end of the task: of several calls in one task, only the last is scaled,
        // premultiplied and sent (#979). Any other command sends them first, so the order stays.
        if (typeof source === 'string' || 'data' in source && typeof (source.data as {length?: unknown})?.length !== 'number') return this.putImage(name, source, this.imageInputs.get(name)?.[1] ?? {}, undefined, true);
        if (!this.updates.size) queueMicrotask(() => this.sendUpdates());
        this.updates.set(name, source);
        return Promise.resolve(this);
    }
    removeImage(name: string) {
        if (this.imageNames.has(name) || this.imagesComing.has(name)) this.removedImages.add(name);
        this.dropAnimated(name);
        super.removeImage(name);
        // (MapLibre GL JS removes an icon of the sprite too. Here it stays, also below an image of `addImage` that this call removed, #5994.)
        if (this.spriteNames.includes(name)) this.mistake('removeImage', __DEV__ ? `[map-jr-gl] E5994 removeImage("${name}"): the icon of the sprite stays on the map. To hide it, call addImage("${name}", {width: 1, height: 1, data: new Uint8Array(4)}).` : '');
        return this;
    }
    private animated = new globalThis.Map<string, StyleImageInterface>();
    private dropAnimated(name: string, notify = true) {
        const image = this.animated.get(name);
        this.sentPixels.delete(name);
        if (!image || !this.animated.delete(name)) return;
        if (!this.animated.size) { this.post({type: 'beforeFrames', on: false}); this.beforeFrame = undefined; }
        if (notify) image.onRemove?.();
    }
    private renderImages = (used: string[]) => {
        // (Only the images that the tiles in view or a pattern of a layer use, as in MapLibre GL JS; #2236.)
        // (Pixels that did not change are not sent: the copy and the upload would be wasted.)
        this.drawImages?.(used);
        for (const name of used) {
            const image = this.animated.get(name);
            if (webgl(image) || !image?.render?.() || !this.hasImage(name)) continue;
            const data = image!.data as Uint8Array, last = this.sentPixels.get(name);
            if (last && last.length === data.length && last.every((v, i) => v === data[i])) continue;
            this.sentPixels.set(name, data.slice());
            this.updateImage(name, image);
        }
    };
    private sentPixels = new globalThis.Map<string, Uint8Array | Uint8ClampedArray>();
    // (A later name of a `coalesce` of images gets only an image of the style: the resolver of the page gets the first
    // name, as in MapLibre GL JS; #2827.)
    private async styleImage(name: string, later?: boolean) {
        // (An image that is on its way, such as one that `addImage` gives again after `removeImage`, is not missing: the
        // resolver would replace it. When it fails, the resolver is asked, #5862.)
        await this.loads.get(name);
        if (this.imageNames.has(name)) return;
        if (!await (await this.imagesFor)?.(name) && !later) return this.resolver?.(name); // (the answer of the main API says whether the event fires, #5868)
    }
    private styleImages() {
        const given = this.rawStyle.metadata?.['map-jr:images'];
        if (given === this.imagesSeen) return;
        // (A new engine after a restart gets a copy of the style: its images are the ones that the map has.)
        if (this.restarting && JSON.stringify(given) === JSON.stringify(this.imagesSeen)) { this.imagesSeen = given; return; }
        const turn = ++this.imagesTurn, live = () => turn === this.imagesTurn;
        this.imagesSeen = given;
        // (For the page the images of the style before go at once. The engine draws them until the new style is drawn, #5718.)
        const names = this.styleImageNames;
        for (const n of new Set([...names, ...this._held.keys()])) this._forgetImage(n, given != null && Object.hasOwn(given as object, n));
        names.clear(); this.removedImages.clear();
        if (given == null) { this.imagesFor = undefined; return; }
        // (An image that both styles have changes when the engine has the new style.)
        // (A style whose resolve fails fires no `styledata`: there `idle` comes alone.)
        const engineHasStyle = this._held.size ? new Promise(r => { for (const type of ['styledata', 'idle']) this.once(type, r); }) : undefined;
        this.imagesFor = Promise.all([import('./compat-style-images.ts'), engineHasStyle]).then(([m]) => live() ? m.compatImages({hasImage: n => this.imageNames.has(n) || this.imagesComing.has(n), coming: n => this.imagesComing.has(n) ? this.loads.get(n) : undefined, gone: n => this.removedImages.has(n), held: () => [...this._held.keys()], restore: (n, s, o) => this._restoreImage(n, s, o), removeImage: n => { super.removeImage(n); }, fire: (t: string, e: Record<string, unknown>) => this.fire(t, e)}, this.rawStyle, names, live, (n, s, o) => this.track(n, super.addImage(n, s, o)), this.styleBase) : undefined,
            () => { if (!live()) return; for (const n of [...this._held.keys()]) super.removeImage(n); this.fire('error', {error: new Error('[map-jr-gl] E764 the style: the code for metadata["map-jr:images"] did not load, so the map has no images of the style. Serve the files of the library together.')}); });
    }

    // ---- Changes of the style that MapLibre GL JS refuses ----
    // The call has no effect and the map fires `error`, as in MapLibre GL JS. (Before the style has come, nothing is checked.)
    private refused(message: string) {
        const error = withCode(new Error('[map-jr-gl] ' + message));
        if (this.strict) throw error;
        this.fire('error', {error});
        return this;
    }
    // A value that is not a control fires `error`, as in MapLibre GL JS. A bad position throws, as there (from the core).
    /**
     * Adds a control to a corner of the map, as in MapLibre GL JS.
     * @param position `'top-left'`, `'top-right'`, `'bottom-left'` or `'bottom-right'`. When it is left out, the corner that `getDefaultPosition()` of the control returns, or else `'top-right'`.
     */
    addControl<M = Map>(control: Control<M>, position?: ControlPosition) {
        // (The core adds the attribution in its constructor, before the fields of this class exist: hence `??=`.)
        return (control as {onAdd?: unknown} | undefined)?.onAdd ? ((this.added ??= []).push(control as Control<any>), super.addControl(control as Control<any>, position)) : this.refused('E259 addControl(): the argument is not a control. Pass an object with onAdd and onRemove methods.');
    }
    declare private warnedTypes?: Set<string>;
    /**
     * Adds a style layer below the layer `beforeId`, or on top when `beforeId` is left out, as in MapLibre GL JS.
     * A custom layer needs the map to draw on the main thread. A map that draws in a worker starts again on the main thread at its first custom layer, with its camera, style, sources, images and state.
     * A layer type that the library does not draw writes the warning of a loaded style, once for each type added with `addLayer`, for each map.
     */
    addLayer(layer: AddLayerObject, beforeId?: string) {
        let one: {id: string; source?: unknown} = layer;
        if (layer.type === 'custom') {
            // A custom layer draws with the WebGL context of the map, which only the engine on this thread shares. Its
            // code loads with the first one (custom-layers.ts). The style gets a layer with the id and the type, so that
            // the order and the visibility work as for other layers; the object of the user is its `implementation`.
            if (typeof (layer as CustomLayerInterface).render != 'function') return this.refused(`E10045 addLayer: the custom layer "${layer.id}" has no method render. Add render(gl, args).`);
            // (A map that draws in a worker moves its engine to this thread first, as after a lost context; #1730. The
            // layers start after that, so that `onAdd` gets the context of the new engine once.)
            if (!this.custom) this.customStarting = true;
            this.custom ??= this.onThisThread(m => { this.customLayers = m.customLayers(this, draw => this.ask(id => ({type: 'custom', id, draw}))); }).finally(() => { this.customStarting = false; if (!this.customLayers) { this.custom = undefined; this.triggerRepaint(); } });
            one = Object.defineProperty({id: layer.id, type: 'custom'}, 'implementation', {value: layer});
        }
        const {id, source} = one;
        if (this.rawStyle && this.getLayer(id)) return this.refused(`E70 addLayer: the style has a layer with the id "${id}" already. Remove that layer first, or use another id.`);
        if (this.rawStyle && typeof source === 'string' && !this.rawStyle.sources[source]) return this.refused(`E10070 addLayer: the layer "${id}" names the source "${source}", which the style does not have. Add the source first.`);
        // (As a loaded style does, once for each type added with addLayer on this map, after the refusals above; #1140.)
        const type = (one as {type?: string}).type;
        if (one === layer && type && !LAYER_TYPES.has(type) && !(this.warnedTypes ??= new Set()).has(type)) { this.warnedTypes.add(type); console.warn('[map-jr-gl] E1593 Skipping unsupported layer types: ' + type); }
        if (one !== layer) (this.customs ??= new globalThis.Map()).set(id, layer as CustomLayerInterface);
        // As in MapLibre GL JS, a source object in the layer becomes a source with the id of the layer.
        if (source && typeof source === 'object') {
            if (this.rawStyle?.sources[id]) throw withCode(new Error(`[map-jr-gl] E469 addLayer: the layer "${id}" has a source object, and the style has a source with the id "${id}" already. Remove that source first, or pass source: "${id}".`));
            this.addSource(id, source);
            one = {...one, source: id};
        }
        // (A copy: the page can use its object again for the next layer, as with MapLibre GL JS, #5485. A custom layer has its own object already.)
        if (layer.type === 'custom') return super.addLayer(one, beforeId);
        // (Each field is read by its name: the layer can be an instance of a class with getters, or inherit fields.)
        // (`metadata` and the fields of the application stay as they are: they can have functions, or refer to themselves, #5563.)
        const from: Record<string, unknown> = {...layer}, copy = (v: unknown) => { if (!v || typeof v !== 'object') return v; const o: Record<string, unknown> = {}; for (const k in v) o[k] = (v as typeof o)[k]; return o; };
        for (const k of ['id', 'type', 'source', 'source-layer', 'minzoom', 'maxzoom', 'filter', 'layout', 'paint', 'metadata']) {
            const v = (one as typeof from)[k] ?? (layer as unknown as typeof from)[k];
            if (v !== undefined) from[k] = k === 'metadata' ? v : plain(k === 'paint' || k === 'layout' ? copy(v) : v);
        }
        return super.addLayer(from as {id: string}, beforeId);
    }
    /** As in MapLibre GL JS, a GeoJSON source without `buffer` keeps 128 pixels around each tile (the main entry keeps 16). */
    protected geojsonBuffer(): number | undefined { return 128; }
    // (A vector source without `sparse` is not sparse, as in the style specification and MapLibre GL JS; #4316.)
    protected sparse() { return false; }
    /** As in MapLibre GL JS, a raster layer without `raster-fade-duration` fades a tile in over 300 ms (the main entry shows it at once). */
    protected rasterFade() { return 300; }
    private keepExpired = false;
    /** As in MapLibre GL JS, `refreshExpiredTiles: false` keeps a tile when it expires. */
    protected override noExpiry() { return this.keepExpired; }
    /** Removes a style layer, as in MapLibre GL JS. */
    removeLayer(id: string) { this.customs?.delete(id); return super.removeLayer(id); }
    private styleUrl: string | null = null;
    /** The URL of the style, or `null` when the style is an object. */
    getStyleUrl() { return this.styleUrl; }
    /** Whether the map has a listener for the event `type`, a listener for a layer included. */
    listens(type: string): boolean { return !!this.listeners[type]?.length || this.layerListeners.some(l => l.type === type) || !!this.parent?.[0].listens?.(type); }
    /**
     * As in MapLibre GL JS 6.17: with `diff` (the default), the custom layers stay in the new style, each before the layer
     * that came after it, and get no `onRemove`. With `diff: false` they leave the map, also without `onRemove`.
     * Without `diff` the images that `addImage` added leave the map too, also without `onRemove`.
     * With `diff`, a style equal to this one (apart from the camera) fires no event, as in MapLibre GL JS 6.17.
     */
    setStyle(style: unknown, options: StyleSwapOptions = {}) {
        this.applyState(options.globalState ?? this.initialState);
        this.styleUrl = typeof style === 'string' ? style : null;
        this.styleGiven(style, options.diff === false);
        // (Development build) As in MapLibre GL JS, `validate` of this call wins over the option `validateStyle` of `new Map()` (#1748).
        if (__DEV__) this.noValidate = options.validate === undefined ? this.noValidateMap : !options.validate;
        this.unsupported('The option localIdeographFontFamily of setStyle', options.localIdeographFontFamily === undefined || options.localIdeographFontFamily === 'sans-serif');
        const own = options.transformStyle, diff = options.diff !== false;
        // As in MapLibre GL JS 6.17, a new style without `diff` has an image manager of its own: the images that `addImage` added are
        // gone, with no `onRemove()` and no more `render()`, and a layer that uses one fires `styleimagemissing` (#2309).
        if (!diff) this.removedImages.clear();
        if (!diff) for (const name of [...this.imageInputs.keys()]) if (!this.styleImageNames.has(name)) { this.dropAnimated(name, false); super.removeImage(name); }
        // (As in MapLibre GL JS, with `diff` the next line of the page sees the sources and the layers of a style object; #5466. A restyle of
        // the main API waits, as in a map without plugins.)
        let was: unknown;
        const set = super.setStyle(style, {diff, now: diff && !(options as {wholeSky?: boolean}).wholeSky, transformStyle: (previous: any, next: any) => {
            was = this.rawStyle;
            const sky = previous?.sky, light = previous?.light;
            if (own) {
                // (Read before the function runs, which can change the objects.)
                const urls = [...spriteURLs(previous?.sprite), ...spriteURLs(next.sprite)];
                next = own(previous && this.givenRoots({...previous}), next);
                if (next?.sprite) next = {...next, sprite: addedSprites(next.sprite, urls)};
            }
            if (!diff) { this.skyLeft = undefined; this.customs?.clear(); this.customLayers?.forget(); return next; }
            // (Before the first style, there is nothing to keep. A restyle of the main API, for a map with `plugins`,
            // replaces the whole sky and the whole light, as its fields `sky` and `light` do.)
            if (!previous || (options as {wholeSky?: boolean}).wholeSky) return next;
            if (typeof style !== 'string' && noDiff(previous, next)) this.styleGiven(style, true);
            if (next.sky) next = {...next, sky: this.drawnSky(sky, next.sky)};
            else if (sky) this.removedSky(sky);
            if (light) {
                const drawn = {...light, ...next.light};
                this.lightGiven = next.light;
                // (A light with equal values keeps its object: a style that differs in nothing else is not set, and `getStyle`
                // knows the drawn light by its object.)
                next = {...next, light: this.lightDrawn = JSON.stringify(drawn) === JSON.stringify(light) ? light : drawn};
            }
            if (!this.customs?.size) return next;
            const layers = [...next.layers], ids = new Set(layers.map((l: {id: string}) => l.id));
            previous.layers.forEach((l: any, i: number) => {
                if (!l.implementation || ids.has(l.id)) return;
                const after = previous.layers.slice(i + 1).find((a: any) => !a.implementation && ids.has(a.id));
                layers.splice(after ? layers.findIndex((a: {id: string}) => a.id === after.id) : layers.length, 0, l);
            });
            return {...next, layers};
        }});
        // (As in MapLibre GL JS, the camera of the style comes with the style: with `diff` during the call, and from a URL with the answer.
        // The style of an object that loads as a whole gives it at `style.load`, #5647.)
        const place = () => {
            if (!was || was === this.rawStyle || this.fresh || this.removed || this.nullPadding && this.isMoving()) return;
            this.takeCamera(this.rawStyle);
        };
        if (!this.forMapLibre) return set;
        if (typeof style === 'string') return set.then(place);
        place();
        return set;
    }
    /** The style that gave the camera, the view that it made and the projection at that time, until `style.load`. */
    declare private placed?: [any, string, unknown, unknown];
    /** Moves the map to the camera of the style `s`, if it has one and nothing has set the camera of the map. */
    private takeCamera(s: any) {
        if (!this.forMapLibre || this.cameraChanged || !(s.center?.some(Number) || s.zoom || s.bearing || s.pitch || s.roll)) return;
        // (The first style can have set this camera already, and a map with the image from the server shows it at its own zoom.)
        if (this.atStart()) this.place(s);
        else { this.ofStyle = [s, this.tr.zoom]; try { this.jumpTo({center: s.center, zoom: s.zoom, bearing: s.bearing, pitch: s.pitch, roll: s.roll}); } finally { this.ofStyle = undefined; } }
        this.cameraChanged = true;
    }
    private place(s: any) { this.placed = [s, this.view(), this.tr.proj, this.tr.globe]; }
    /** The style and the zoom before, during the jump to its camera, which keeps a wheel zoom that runs, as in MapLibre GL JS (#5624). */
    declare private ofStyle?: [any, number];
    declare private initialState?: Record<string, unknown>;
    private applyState(state?: Record<string, unknown>) { for (const name in state) this.setGlobalStateProperty(name, state[name]); }
    /** Adds a source to the style. As in MapLibre GL JS, an `id` that the style has and a source without a `type` throw. */
    addSource(id: string, source: object) {
        if (this.rawStyle?.sources[id]) throw withCode(new Error(`[map-jr-gl] E20070 addSource: the style has a source with the id "${id}" already. Remove that source first, or use another id.`));
        if (!(source as {type?: string} | undefined)?.type) throw withCode(new Error(`[map-jr-gl] E5407 addSource: the source "${id}" has no "type". Add the type, such as "geojson" or "vector".`));
        return super.addSource(id, source);
    }
    /** Turns 3D terrain on (`{source, exaggeration}`, naming a raster-dem source) or off (`null`). As in MapLibre GL JS, a source that the style does not have throws. */
    setTerrain(terrain: Parameters<CoreMap['setTerrain']>[0]) {
        if (this.forMapLibre && terrain && this.rawStyle && !this.rawStyle.sources[terrain.source]) throw withCode(new Error(`[map-jr-gl] E105321 setTerrain: the style has no source with the id "${terrain.source}". Add a source of the type "raster-dem" with that id first.`));
        return super.setTerrain(terrain);
    }
    /** Removes a source from the style. As in MapLibre GL JS, an `id` that the style does not have throws. */
    removeSource(id: string) {
        if (this.rawStyle && !this.rawStyle.sources[id]) throw withCode(new Error(`[map-jr-gl] E15407 removeSource: the style has no source with the id "${id}". Call getSource("${id}") first to check.`));
        const user = this.rawStyle?.layers.find((l: any) => l?.source === id);
        return user ? this.refused(`E2004 removeSource: the layer "${user.id}" uses the source "${id}". Remove the layer first.`) : (this.forgetSource(id), this.sourceEvents.delete(id), this.dataPending.delete(id), delete this.lods[id], this.post({type: 'lod', sources: [id], lod: []}), super.removeSource(id));
    }

    /**
     * Moves the camera to a view without an animation, as in MapLibre GL JS.
     * As in MapLibre GL JS, the events of the move fire before the call returns: `movestart`, `move`, the zoom, rotate and
     * pitch events of what changed, and `moveend`. A movement that runs, other than a gesture, ends first with its end events.
     * As in MapLibre GL JS, `eventData` goes onto the events of this move (`movestart` to `moveend`, and the zoom,
     * rotate and pitch events). A later camera call or user input replaces it; a nested call (fitBounds calls flyTo) keeps it.
     */
    jumpTo(o: CameraInput & PreloadOption, eventData?: EventData) {
        if (this.onward) return super.jumpTo(o);
        // With `preload` (#4114), the jump is an ease of 1 ms that waits for the tiles of its view; see `preloading`.
        if (o.preload && !this.nested && !this.isMoving() && !this.gesturing?.()) return this.easeTo({...o, duration: 0}, eventData);
        // `elevation` is the height of the center, as with setCenterElevation: it lasts only after setCenterClampedToGround(false) (#1852).
        if (o.elevation !== undefined) {
            if (this.unclamped) o = {...o, elevation: +o.elevation!};
            else {
                o = {...o, elevation: undefined};
                if (__DEV__ && !this.warned.has('jump-elevation')) { this.warned.add('jump-elevation'); console.warn('[map-jr-gl] E10897 jumpTo(): the map center is clamped to the ground, which replaces "elevation" in the next frame, as in MapLibre GL JS. Call setCenterClampedToGround(false) first.'); }
            }
        }
        // As in MapLibre GL JS, the events of the jump fire during the call (#2340). A movement that runs ends first, with
        // its end events, unless it is a gesture. A jump of easeTo or flyTo (with no duration) fires the start events of
        // zoom, rotate and pitch before `move`, as a movement of MapLibre GL JS does; jumpTo fires each one after `move`.
        // During a gesture, an ease ends and the gesture goes on, as in MapLibre GL JS (#2529).
        const ease = this.nested, data = ease ? this.moveData : eventData, was = pose(this.tr), view = this.view(), held = this.byGesture();
        this.unsent = undefined;
        if (!ease) { if (held) this.endEase(); else this.halt(); } // (`interrupting` has ended it for an ease)
        const own = !!this.cameraUpdate && !this.onMain && !this.correcting;
        this.camera(eventData, () => { const to = this.snapped(this.padded(o)); return super.jumpTo(own ? this.corrected(to) : to); });
        // (A call that changes nothing does not count, nor does one that names no part of the camera. As in MapLibre GL JS, a padding that leaves out a side counts, #5625, and so does a number, #5647.)
        const {padding} = o, some = typeof padding === 'number' || !!padding && (['top', 'right', 'bottom', 'left'] as const).some(side => padding[side] === undefined);
        if (this.forMapLibre && (some || (o.center ?? o.zoom ?? o.bearing ?? o.pitch ?? o.roll ?? padding) != null && view !== this.view())) this.cameraChanged = true;
        // (Here, before the events: a camera call of a listener is not the camera that the style made. It keeps no wheel zoom either.)
        if (this.ofStyle) { this.place(this.ofStyle[0]); this.ofStyle = undefined; }
        const now = this.hushedAt = pose(this.tr), flies = (o as {flies?: boolean}).flies && Math.hypot(now[0] - was[0], now[1] - was[1]) > 1e-9;
        // (As in MapLibre GL JS, a flight to another center counts as a zoom, also with no duration, #5882.)
        const axes = (Object.keys(MOVES) as (keyof typeof MOVES)[]).filter((_, i) => !i && flies || was[i + 2] !== now[i + 2]);
        // (A later report compares its camera with the camera of the jump, which the page has.)
        this.hushed = this.jumped; this.seen = undefined; this.back = true;
        if (ease) {
            // An ease with no duration is a movement while its first events fire, and a listener of them can end it, as in MapLibre GL JS (#5846).
            const run: Ease = this.run = {own}, goesOn = held ? this.unstarted : this.moving;
            if (held) this.overGesture();
            this.moving = true;
            for (const a of axes) this[MOVES[a]] = true;
            this.queued(() => {
                if (!goesOn) this.fire('movestart');
                for (const a of axes) this.fire(a + 'start');
                for (const a of ['move', ...axes]) this.waiting!.push([a, {...data}, own, run]);
            }, own);
            if (this.run === run) { run.done = true; if (held) this.endEase(); else this.halt(); }
            return this;
        }
        this.moveData = undefined;
        this.queued(() => {
            for (const t of ['movestart', 'move', ...axes.flatMap(a => [a + 'start', a, a + 'end']), 'moveend']) this.waiting!.push([t, {...data}, own]);
        });
        return this;
    }
    /** Whether the last report of the camera belongs to a movement. */
    declare private ofMovement?: boolean;
    /** The camera and the padding, to compare. */
    private view() { const t = this.tr; return String([pose(t), t.padding]); }
    /**
     * With the worker renderer, the camera of a jump after the function of `setTransformCameraUpdate`, which MapLibre GL
     * JS applies inside the jump: the jump fires one `moveend`, and its `move` and `moveend` do not call the function
     * again (#3266).
     */
    private corrected(o: CameraInput): CameraInput {
        const t = Object.assign(new Transform(), this.tr), fn = this.cameraUpdate!;
        t.set(o.center, o.zoom, o.bearing, o.pitch, o.roll);
        const r = this.cameraResult(fn, [...pose(t), t.elevation], o.padding);
        return r ? {...o, center: (r.center as LngLatLike | undefined) ?? o.center, zoom: r.zoom ?? o.zoom, bearing: r.bearing ?? o.bearing, pitch: r.pitch ?? o.pitch, roll: r.roll ?? o.roll} : o;
    }
    /** True while the jump of `endCameraUpdate` runs, whose camera the function returned already. */
    declare private correcting?: boolean;
    /** True while the events of a jump to which the function of `setTransformCameraUpdate` was applied fire. */
    declare private ownJump?: boolean;
    /**
     * Stops a running movement and the current gesture. The reports of the engine up to
     * this command fire no events.
     */
    override stop() {
        super.stop(true);
        // (A zoom of the wheel is a gesture too: in a listener of it, `moveend` comes after the listeners, #5887.)
        const held = this.byGesture(), gesture = held || this.report && !this.run && this.scrollZoom.isActive();
        // (As in MapLibre GL JS, the moves of the pointers that have no frame yet do not count: an ease that follows would report them as its own, #6081.
        // Each step of an ease, of inertia or of a wheel zoom has a report, so there the map stays where the engine is.)
        this.back = held && this.goBack();
        this.hushed = this.jumped; this.seen = this.unsent = undefined; this.hushedAt = pose(this.tr);
        if (gesture) this.endGesture(); else this.halt();
        return this;
    }
    /**
     * Ends the gesture that runs, as `stop()` of MapLibre GL JS does (#2529): an ease during it ends with its end
     * events, then `dragend` and the end events of the zoom, rotate and pitch of the gesture fire, and the pointers that stay
     * down move nothing. Outside a listener of the gesture it has no `moveend`, as there.
     */
    private endGesture() {
        // (Before the drag is the map's, in its `movestart` and `dragstart`, nothing ends.)
        if (this.startsDrag) return;
        const own = !this.easedDuringDrag;
        this.endEase();
        const axes = [this.zooming, this.rotating, this.pitching, this.rolling];
        this.dragging = this.moving = this.zooming = this.rotating = this.pitching = this.rolling = false;
        this.awaitingInertia = this.scrollZoom.active = false;
        this.dropGesture?.();
        // (A listener of a report of the turn: the rest of its events do not start the turn again.)
        if (this.report) { this.report.left = []; this.report.ended = own; }
        if (this.dragged) { this.dragged = false; this.fire('dragend'); }
        this.endsOf(axes);
    }
    /** The command of the last jump and its camera: the engine's reports up to that command, or with that camera after
     * other commands while the map is at rest, fire no events, because the jump fired them during the call (#2340). (After a
     * restart of the engine, whose commands count from 0 again, only the camera counts. A movement after the jump fires its
     * events at that camera: the function of `setTransformCameraUpdate` can hold the camera there, #3892.) */
    private hushed = 0;
    private hushedAt?: number[];
    /** Whether that command put the engine at the camera of the page: the next report is compared with that camera, and not with a report from before the command (#6081). */
    declare private back?: boolean;
    protected override loud(e: Extract<EngineEvent, {type: 'camera'}>) {
        if (e.moving) { clearTimeout(this.wheelRest); this.wheelRest = undefined; }
        // (The wheel has reached its zoom during a drag, which does not rest.)
        else if (this.dragging && this.zooming && !this.wheelRest && !this.wheels.length && this.scrollZoom.isActive()) this.endWheel(200);
        // (The report of a limit of the camera, such as setMaxBounds, moves the map at rest.)
        this.ofMovement = e.moving || this.isMoving();
        if (!super.loud(e)) return false;
        const at = pose(e);
        if (this.hushed <= this.jumped && e.seq! <= this.hushed || !e.moving && this.hushedAt?.every((v, i) => v === at[i])) { if (this.back) this.seen = undefined; return false; }
        this.hushedAt = undefined;
        this.report = {of: this.run};
        return true;
    }
    /**
     * The events of jumps and eases that wait. As in MapLibre GL JS, a camera call of a listener changes the camera at once, and the events that
     * it causes fire after the one that is firing, in one queue: the end of the ease that it replaces, then its own start (#5846). The
     * third field is for `ownJump`, and the fourth is the ease with no duration whose frame the event belongs to.
     */
    private waiting?: [string, Record<string, unknown>, boolean?, Ease?][];
    /** True while the function of `queued` runs: the events that it fires go into the queue. */
    private adding = false;
    /** The `ownJump` of the events that go into the queue. */
    declare private own?: boolean;
    /** Runs `add`, and then fires the events of the queue, unless a call that fires them already runs. */
    private queued(add: () => void, own?: boolean) {
        const {waiting, adding, nested} = this;
        this.waiting ??= []; this.adding = true; this.own = own;
        try { add(); } finally { this.adding = adding; if (!waiting) this.deliverQueue(); this.nested = nested; }
    }
    private deliverQueue() {
        // (A camera call of a listener is no part of the call that fires the events.)
        this.nested = 0;
        try { for (let e; (e = this.waiting!.shift());) { this.ownJump = e[2]; this.fireNow(e[0], e[1]); } } finally { this.waiting = undefined; this.ownJump = false; }
        const {unsent} = this;
        this.unsent = undefined;
        // (A report from before the ease does not end it.)
        if (unsent && !this.removed) { super.post(unsent); this.beganAt = this.seq; }
        if (this.report?.left) this.report.left = [this.zooming, this.rotating, this.pitching, this.rolling];
    }
    /** The ease that runs, also one with no duration while its events fire. A gesture has none. */
    declare private run?: Ease;
    /** The report of the engine that fires its events now, and its ease. `left` is there once a listener has ended that ease: which axes moved after the listeners. */
    declare private report?: {of?: Ease; left?: boolean[]; /** `stop()` ended the gesture in a listener of its own events, and not of an ease: its `moveend` comes after the listeners, as in MapLibre GL JS (#5922). */ ended?: boolean};
    /** An ease that a listener of the queue started. The engine gets it after the queue, unless another call has replaced it: the camera does not move before (#5747). */
    declare private unsent?: Extract<Command, {type: 'ease'}>;
    protected override onEngineEvent(e: EngineEvent) { this.reporting(() => super.onEngineEvent(e)); }
    /** Runs `f`, which fires the events of a report: the `moveend` of a `stop()` in them comes after them. */
    private reporting(f: () => void) { const {report} = this; try { f(); } finally { const ended = this.report?.ended; this.report = report; if (ended && !this.removed) this.fire('moveend'); } }
    /** As in MapLibre GL JS, a side that `padding` leaves out keeps its value (#5483). In the main API, the padding of the description is the whole padding. */
    private padded<T extends {padding?: PaddingInput}>(o: T): T {
        const p = o.padding as PaddingInput | null | undefined, all = this.getPadding();
        // (`setPadding(null)` keeps the padding, as there.)
        if (p === null) return {...o, padding: undefined};
        if (!p || typeof p !== 'object') return o;
        for (const side in all) all[side as keyof typeof all] = p[side as keyof typeof all] ?? all[side as keyof typeof all];
        return {...o, padding: all};
    }
    /** As in MapLibre GL JS, `around` is a position: the core takes the screen point of it (`aroundPoint`), computed at the start. */
    private anchored<T extends {around?: LngLatLike; padding?: PaddingInput; animate?: boolean; duration?: number}>(o: T): T {
        // (`animate: false` is a jump, whatever `duration` says, as in MapLibre GL JS, #5481.)
        if (o.animate === false) o = {...o, duration: 0};
        o = this.padded(o);
        if (o.around === undefined) return o;
        const {around, ...rest} = o, [lng, lat] = toLngLat(around);
        return {...rest, aroundPoint: this.tr.project(lng, lat)} as unknown as T;
    }
    easeTo(o: EaseToOptions, eventData?: EventData) {
        this.preloading(o, 'easeTo');
        // (Only the inertia of a pinch has `zoomBy`: with a `zoomSnap` it ends at the next step in its direction, as in MapLibre GL JS.)
        const {zoomBy} = o as {zoomBy?: number};
        // (Taken once: a call from a listener of the events of this move is not of the input.)
        if (!this.nested) { eventData ??= this.acting; this.acting = undefined; }
        if (zoomBy && this.zoomSnap > 0) o = {...this.snapped(o, zoomBy), zoomBy: undefined} as EaseToOptions;
        return this.interrupting(o, () => this.camera(eventData, () => super.easeTo(this.snapped(this.anchored(o)))));
    }
    /**
     * Sets how long the next ease waits for its tiles from `preload` of the outer call (#4114), before `interrupting` ends a
     * running move: a move that ends a running move or a gesture does not wait.
     */
    private preloading({preload, padding}: PreloadOption & {padding?: unknown}, call: string) {
        if (this.nested) return;
        this.nullPadding = padding === null;
        // E14114: `preload` of a camera method of the compat entry is not a number of milliseconds of 0 or more, `true` or `false`. The camera does not wait.
        if (__DEV__ && preload !== undefined && typeof preload !== 'boolean' && !(typeof preload === 'number' && preload >= 0)) console.warn(`[map-jr-gl] E14114 ${call}(): "preload" is ${JSON.stringify(preload)}, which is not a number of milliseconds of 0 or more, true or false, so the camera does not wait for the tiles. Write for example preload: 1000, or preload: true for up to 1000 ms.`);
        this.preloadMs = this.isMoving() || this.gesturing?.() ? undefined : preload === true ? 1000 : typeof preload === 'number' && preload > 0 ? preload : undefined;
    }
    /**
     * Loads the tiles of a view before the camera goes there. MapLibre GL JS has no such method (#4114). The view has the fields of `jumpTo`, or `bounds` with the `padding`
     * and `maxZoom` of the fit as in `fitBounds`; a missing field keeps the value of the current camera. The map requests at
     * most 64 tiles over all sources and keeps them until the next move by a call, or until the next call of `preload`.
     * @param options `timeout` is the longest wait in milliseconds (default 5000).
     * @returns A promise of `true` when the tiles have arrived (or failed), and `false` after `timeout`, or when a newer
     *   `preload`, a move by a call or the removal of the map came first. It does not reject.
     */
    preload(view: CameraInput & {bounds?: LngLatBoundsInput; maxZoom?: number}, options: {timeout?: number} = {}): Promise<boolean> {
        const {bounds, maxZoom, ...v} = view;
        return this.preloadView(bounds ? {...v, ...this.cameraForBounds(bounds, {padding: v.padding, maxZoom, bearing: v.bearing}), padding: undefined} : this.padded(v), options.timeout ?? 5000);
    }
    /**
     * As `scheduleSegment` of MapLibre GL JS, an animation that starts while another runs ends the old movement during
     * the call, with its end events, and fires `movestart` for the new one. A gesture is not stopped, and a nested call
     * (`fitBounds` calls `flyTo`) leaves this to the outer call.
     */
    private interrupting(o: object, f: () => this) {
        if (this.nested || this.inertial) return f();
        // (As there, an ease with the `easeId` of the one that runs goes on with its movement, and `noMoveStart` leaves out `movestart`. A
        // listener of `movestart` that starts such an ease does not run again.)
        const {easeId, noMoveStart} = o as {easeId?: string; noMoveStart?: boolean};
        const goesOn = !!easeId && easeId === this.run?.id, held = this.byGesture();
        // (A report of the old movement that comes after this call starts no zoom, rotate or pitch in the new one, #3908.)
        if ((held ? this.easedDuringDrag : this.isMoving()) && !goesOn) { if (held) this.endEase(); else this.halt(); this.axesEnded = this.seq; }
        this.easeId = easeId;
        this.unstarted = goesOn || !!noMoveStart;
        if (noMoveStart) this.moving = true;
        return f();
    }
    /** True when the ease that starts fires no `movestart`. */
    declare private unstarted?: boolean;
    /** The `easeId` of the ease that starts. */
    declare private easeId?: string;
    protected override easeStarted(c: Extract<Command, {type: 'ease'}>) {
        this.yields = this.forMapLibre && !!this.fresh && !this.nullPadding && !this.atStart();
        if (this.forMapLibre && !this.yields && !this.nullPadding) requestAnimationFrame(() => { if (this.isMoving() && !this.yields) this.cameraChanged = true; });
        this.run = {id: this.easeId, level: !c.fly && c.zoom === this.tr.zoom};
        this.startAxes(c, on => { if (this.byGesture()) this.beginDuringDrag(on); else this.begin(on); });
    }
    /** The last ease has `padding: null`, which throws in MapLibre GL JS: it counts as a camera of the page only when it moves the map. */
    declare private nullPadding?: boolean;
    /**
     * MapLibre GL JS loads a style object in the next frame, before the first frame of an ease that starts after it: the camera
     * of the style then ends that ease. Any other ease counts as a camera of the page from its first frame (#5605). A `setStyle`
     * with `diff` on a loaded style changes the style during the call there, so an ease after it keeps its camera.
     */
    private styleGiven(style: unknown, whole?: boolean) {
        // (MapLibre GL JS loads the object before it changes that style to the one of the URL: the object gives the camera, #5647.)
        if (this.fresh && !whole && typeof style === 'string') { this.replaced = true; return; }
        this.replaced = false;
        if (this.yields) this.cameraChanged = true; // (no style came for that ease)
        this.yields = false;
        this.anew = whole || this.anew || !this.rawStyle;
        const object = this.fresh = this.anew && style && typeof style === 'object' ? style : undefined;
        if (object) requestAnimationFrame(() => {
            if (this.fresh !== object || this.removed) return;
            this.fresh = undefined; this.anew = false;
            // (Without a style, the map still waits for the URL that the object replaced.)
            // (A style that the map refuses gives no camera, as in MapLibre GL JS.)
            if (this.replaced || !this.rawStyle) { try { this.takeCamera(this.checkedStyle(object)); } catch { /* the load reports it */ } if (this.yields) this.cameraChanged = true; this.replaced = this.yields = false; }
        });
    }
    /** True when a style from a URL replaced the object of `fresh` in the same frame. */
    declare private replaced?: boolean;
    /** True while a style loads as a whole, where MapLibre GL JS has no loaded style to change with `diff`. */
    declare private anew?: boolean;
    /** The style object that loads as a whole, in the frame in which the map got it. */
    declare private fresh?: object;
    /** True while an ease of that frame waits for the camera of the style. */
    declare private yields?: boolean;
    /**
     * Starts the movement of an animation with `begin`, which fires `movestart`, and fires `zoomstart`, `rotatestart`, `pitchstart` and
     * `rollstart` for the axes that it changes in the same call, as MapLibre GL JS does (#2474). `isZooming()` and the others are
     * true from `movestart` on (#5321). The reports of the engine then fire no second start.
     */
    private startAxes(c: Extract<Command, {type: 'ease'}>, begin: (on: () => void) => void) {
        // (A flight zooms out on its way. As in MapLibre GL JS, one to the center and the zoom that the map has is an `easeTo`.)
        const {tr} = this, [lng, lat] = c.center ? toLngLat(c.center) : [tr.lng, tr.lat], away = !!c.fly && (!!c.padding || Math.hypot(lng - tr.lng, lat - tr.lat) > 1e-9);
        const starts: string[] = [];
        this.queued(() => {
            begin(() => {
                for (const [on, axis, type] of [['zooming', 'zoom', 'zoom'], ['rotating', 'bearing', 'rotate'], ['pitching', 'pitch', 'pitch'], ['rolling', 'roll', 'roll']] as const)
                    if ((axis === 'zoom' && away || c[axis] !== undefined && c[axis] !== tr[axis]) && !this[on]) { this[on] = true; starts.push(type + 'start'); }
            });
            for (const type of starts) this.fire(type);
        });
    }
    /**
     * An `easeTo` or `flyTo` during a drag, as in MapLibre GL JS: the drag goes on, `movestart` fires in the call
     * for the ease, and the end of the ease fires `moveend` while the pointer is still down. The release then fires
     * `dragend` and a second `moveend` (#2469). A turn with the right button has `rotateend` in place of `dragend`.
     */
    private beginDuringDrag(on: () => void) {
        this.overGesture(); on();
        if (!this.unstarted) this.fire('movestart');
    }
    /** The ease that starts during a gesture has its own zoom, rotate and pitch, and the gesture keeps its own until the release (#2530). */
    private overGesture() {
        if (!this.easedDuringDrag) { this.gestureAxes = [this.zooming, this.rotating, this.pitching, this.rolling, this.moving]; this.zooming = this.rotating = this.pitching = this.rolling = false; }
        this.beganAt = this.seq; this.easedDuringDrag = true;
    }
    /**
     * Moves the camera to fit a box, as in MapLibre GL JS: it flies there as `flyTo` does, or eases there as `easeTo` does when `o` sets `linear`.
     * The zoom fits the box as seen from above, turned by `bearing`. As in MapLibre GL JS, `offset` moves the fitted view and then the move, so it counts twice. The other options of `o` (`pitch`, `duration`, `speed`, `curve`, `essential` and the rest) go to that move.
     * @param eventData Fields that the events of this move carry.
     */
    fitBounds(bounds: Parameters<CoreMap['fitBounds']>[0], o?: FitBoundsOptions, eventData?: EventData) {
        return this.fit(this.cameraForBounds(bounds, o), o, eventData);
    }
    /**
     * Moves the map so that the box between the screen points `p0` and `p1` (CSS pixels) fills the view at `bearing`. The method
     * is that of MapLibre GL JS 6.17, and the options are those of `fitBounds`.
     */
    fitScreenCoordinates(p0: PointLike, p1: PointLike, bearing: number, o?: FitBoundsOptions, eventData?: EventData) {
        // The box of the two places, with edges along the meridians and parallels, is fitted turned by the bearing.
        const a = this.unproject(p0), b = this.unproject(p1);
        return this.fit(this.cameraForBounds([Math.min(a.lng, b.lng), Math.min(a.lat, b.lat), Math.max(a.lng, b.lng), Math.max(a.lat, b.lat)], {...o, bearing}), o, eventData);
    }
    /** As `_fitInternal` of MapLibre GL JS 6.17: the options of the call go onto the move, and the fit flies unless `linear` is set. */
    private fit(camera: EaseToOptions, {padding, linear, ...o}: FitBoundsOptions = {}, eventData?: EventData) {
        return linear ? this.easeTo({...camera, ...o}, eventData) : this.flyTo({...camera, ...o}, eventData);
    }
    private camera(eventData: EventData | undefined, f: () => this) {
        if (!this.nested) { this.moveData = eventData; if (!this.gesturing?.()) this.byHand = false; }
        this.nested++;
        try { return f(); } finally { this.nested--; }
    }
    private moveData?: EventData;
    /** True from a gesture until its snap to north (see the constructor). */
    private byHand = false;
    declare private gesturing?: () => boolean;
    /** Whether the gesture during which an ease runs moves an axis of its own: 0 for zoom, 1 for rotate, 2 for pitch, 3 for roll. */
    private ofGesture(axis: number) { return this.easedDuringDrag && !!this.gestureAxes[axis]; }
    private nested = 0;
    protected override fireResize = true;
    flyTo(o: EaseToOptions & FlyOptions, eventData?: EventData) {
        this.preloading(o, 'flyTo');
        return this.interrupting({}, () => this.camera(eventData, () => super.flyTo({...this.snapped(this.anchored(o)), flies: !reduced(o)} as EaseToOptions)));
    }
    protected override observed(first: boolean) {
        // As in MapLibre GL JS, the first call of the observer is for the size that the map has, and does nothing.
        if (first && this.container.clientWidth === this.tr.width && this.container.clientHeight === this.tr.height) return;
        this.resize();
    }
    /**
     * Reads the size of the container again and resizes the map to it. As in MapLibre GL JS, it fires `movestart`, `move`,
     * `resize` and `moveend` during the call, also when the size has not changed, and only `resize` while the map moves.
     * The observer of the container calls it, so a change of the size fires them once more.
     * @param eventData Fields that the events carry.
     */
    override resize(eventData?: EventData) {
        super.resize();
        const still = !this.isMoving() && !this.easing();
        for (const type of still ? ['movestart', 'move', 'resize', 'moveend'] : ['resize']) this.fireNow(type, {...eventData});
        return this;
    }
    /** As in MapLibre GL JS, `resize()` runs before `webglcontextrestored`, so a map at rest fires `movestart`, `move`, `resize` and `moveend` first (#3159). */
    protected override contextRestored() { this.resize(); super.contextRestored(); }
    /** Sets the padding in CSS pixels: the space at the edges that other things cover, such as a side panel. The map center moves to the middle of the rest. */
    setPadding(padding: PaddingInput, eventData?: EventData) { return this.jumpTo({padding}, eventData); }
    /** Returns the padding of the map in CSS pixels, as `{top, right, bottom, left}`. */
    getPadding() { const [top, right, bottom, left] = this.tr.padding; return {top, right, bottom, left}; }
    /** Moves the map center to a position without an animation, as in MapLibre GL JS. */
    setCenter(center: LngLatLike, eventData?: EventData) { return this.jumpTo({center}, eventData); }
    /** Sets the zoom level without an animation, as in MapLibre GL JS. */
    setZoom(zoom: number, eventData?: EventData) { return this.jumpTo({zoom}, eventData); }
    /** Sets the bearing in degrees without an animation, as in MapLibre GL JS. */
    setBearing(bearing: number, eventData?: EventData) { return this.jumpTo({bearing}, eventData); }
    /** Sets the pitch in degrees without an animation, as in MapLibre GL JS. */
    setPitch(pitch: number, eventData?: EventData) { return this.jumpTo({pitch}, eventData); }
    /** Sets the roll in degrees (the turn of the camera about its line of sight) without an animation, as in MapLibre GL JS. */
    setRoll(roll: number, eventData?: EventData) { return this.jumpTo({roll}, eventData); }
    // (`o?` and not `o = {}`: map-promisified reads the number of parameters, `length`, which a default value lowers, #5321.)
    /** Turns the map to bearing 0 with an animation of 1000 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    resetNorth(o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({bearing: 0, duration: 1000, ...o}, eventData); }
    /** Turns the map to bearing 0 and pitch 0 with an animation of 1000 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    resetNorthPitch(o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({bearing: 0, pitch: 0, duration: 1000, ...o}, eventData); }
    /** Moves the map center to a position with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    panTo(center: LngLatLike, o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({center, ...o}, eventData); }
    /** Moves the map by `offset` in CSS pixels with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    panBy(offset: [number, number], o?: AnimationOptions & PreloadOption, eventData?: EventData) {
        return this.easeTo({center: this.beside(offset[0], offset[1]), ...o}, eventData);
    }
    /** Changes the zoom level with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    zoomTo(zoom: number, o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({zoom, ...o}, eventData); }
    /** Increases the zoom level by 1, or by `zoomSnap` above 1, with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    zoomIn(o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({zoom: this.stepZoom(1), ...o}, eventData); }
    /** Decreases the zoom level by 1, or by `zoomSnap` above 1, with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    zoomOut(o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({zoom: this.stepZoom(-1), ...o}, eventData); }
    /** Changes the bearing in degrees with an animation of 500 ms unless `o` sets `duration`, as in MapLibre GL JS. */
    rotateTo(bearing: number, o?: AnimationOptions & PreloadOption, eventData?: EventData) { return this.easeTo({bearing, ...o}, eventData); }
    /** The option `bearingSnap` in degrees: a gesture that ends closer to north than this turns the map north. */
    private bearingSnap = 7;
    /**
     * Turns the map to bearing 0 when the bearing is less than the option `bearingSnap` (7 degrees by default) from
     * north, as in MapLibre GL JS.
     */
    snapToNorth(o?: AnimationOptions & PreloadOption, eventData?: EventData) { return Math.abs(this.tr.bearing) < this.bearingSnap ? this.resetNorth(o, eventData) : this; }
    /** Returns the elevation of the ground at the map center in meters, as `getCenterElevation` does. */
    getCameraTargetElevation() { return this.tr.elevation; }
    /** Whether the zoom level changes now, by the user or by a camera method. */
    isZooming() { return this.zooming || this.ofGesture(0); }
    /** Whether the bearing changes now, by the user or by a camera method. */
    isRotating() { return this.rotating || this.ofGesture(1); }
    /** Whether the roll changes now, by a camera method. */
    isRolling() { return this.rolling || this.ofGesture(3); }
    /** Whether the pitch changes now, by the user or by a camera method. */
    isPitching() { return this.pitching || this.ofGesture(2); }
    // The canvas is `pixel ratio` times as large as the container and scaled down (#4062). Wrappers size themselves from
    // `clientWidth` and `clientHeight`, which are the size of the container in MapLibre GL JS. A new canvas (a fallback
    // to the main renderer replaces it with a clone, which has no own properties) gets the getters at its first read.
    getCanvas() {
        const cv = super.getCanvas(), box = this.container;
        if (!Object.hasOwn(cv, 'clientWidth')) Object.defineProperties(cv, {clientWidth: {get: () => box.clientWidth}, clientHeight: {get: () => box.clientHeight}});
        return cv;
    }
    /** The listeners that the page has on the canvas: the arguments of each `addEventListener`. */
    private canvasListeners: [string, EventListener, (boolean | AddEventListenerOptions)?][] = [];
    /**
     * MapLibre GL JS keeps one canvas, and here a new one can replace it (the first `Marker` of a map in a worker, a lost context).
     * An app or a plugin adds listeners to `getCanvas()` once, so the map records them and adds them to the new canvas
     * (#5443). A canvas that was replaced passes on what is added to it and removed from it. (The engine on this thread
     * listens for `webglcontextlost` of its own canvas, which must not move.)
     */
    private keepListeners() {
        const cv = this.getCanvas(), {addEventListener: add, removeEventListener: remove} = cv, all = this.canvasListeners;
        const capture = (o?: boolean | EventListenerOptions) => !!(typeof o == 'object' ? o?.capture : o);
        const at = (type: string, fn: unknown, o?: boolean | EventListenerOptions) => all.findIndex(l => l[0] === type && l[1] === fn && capture(l[2]) === capture(o));
        const forget = (...l: Parameters<typeof at>) => { const i = at(...l); if (i >= 0) all.splice(i, 1); };
        cv.addEventListener = (type: string, fn: EventListener, o?: boolean | AddEventListenerOptions) => {
            const now = this.getCanvas();
            if (now !== cv) return now.addEventListener(type, fn, o);
            if (fn && type !== 'webglcontextlost' && at(type, fn, o) < 0) {
                all.push([type, fn, o]);
                if (typeof o == 'object' && o?.once) add.call(cv, type, () => forget(type, fn, o), o);
            }
            add.call(cv, type, fn, o);
        };
        cv.removeEventListener = (type: string, fn: EventListener, o?: boolean | EventListenerOptions) => {
            const now = this.getCanvas();
            remove.call(cv, type, fn, o);
            if (now !== cv) now.removeEventListener(type, fn, o); else forget(type, fn, o);
        };
    }
    protected override canvasReplaced() { this.keepListeners(); for (const l of this.canvasListeners.splice(0)) this.getCanvas().addEventListener(...l); }
    /** Returns the container of the map. MapLibre GL JS returns an element inside the container, which this library does not have. */
    getCanvasContainer() { return this.container; }
    /** Removes the map and its controls from the page, as in MapLibre GL JS. The tile workers of the page end 3 s after the last map was removed, where MapLibre GL JS ends its workers at once: a map that is created in that time uses them. */
    remove() {
        // (As in MapLibre GL JS, the camera leaves the fragment of the URL with the map, #5321. A map of the main API keeps it: React mounts a component twice in development.)
        const {hash} = this.options;
        if (hash && !this.removed && this.forMapLibre) {
            const parts = location.hash.slice(1).split('&'), rest = (hash === true ? parts.slice(1) : parts.filter(p => p.split('=')[0] !== hash)).join('&');
            history.replaceState(history.state, '', location.href.replace(/(#.*)?$/, rest && '#' + rest));
        }
        // (After `stop()` in a listener of a gesture, whose `moveend` waits for the listeners, #5887.)
        if (this.report?.ended) { this.report.ended = false; this.fire('moveend'); if (this.removed) return; }
        super.remove(); this.unfollowClock(); this.getContainer().classList.remove('maplibregl-map');
    }
    /** The engine takes the time of `setNow` for its animations while the time is frozen (#3141). */
    private unfollowClock = followClock(at => this.tellNow(at));
    /** (The time goes as milliseconds since 1970: the `performance.now()` of a worker starts later than the one of the page, and its `timeOrigin` differs after a step of the system clock; #3513, #4523.) */
    private tellNow(at: number | null) { this.post({type: 'now', at: at === null ? null : at - performance.now() + Date.now()}); }
    /** Draws the map again in the next frame. */
    redraw() { this.triggerRepaint(); return this; }
    // react-map-gl and other wrappers read these private members of the MapLibre map. They are here only so that
    // those wrappers work: `style._loaded` tells them that sources and layers can be added, and Maputnik reads the
    // source layers of each vector source in `tileManagers[id]._source.vectorLayerIds` (`sourceCaches` in MapLibre 5).
    /**
     * For wrappers that read the private `style` of MapLibre GL JS: `_loaded`, `on`, `updateImage`, and `tileManagers` (also
     * `sourceCaches`) with the id, type and `vectorLayerIds` of each source. Before the style has resolved, `_loaded` is
     * `false` and there are no sources, as in MapLibre GL JS. `projection.subdivisionGranularity` has the values of
     * MapLibre GL JS 6.17 for the projection of the style (#1453).
     */
    get style() {
        // A granularity as in MapLibre GL JS: [base, min], and the number of segments of a tile at zoom z.
        const g = (base: number, min: number) => ({getGranularityForZoomLevel: (z: number) => Math.max(Math.floor(base / (1 << z)), min, 1)}),
            globe = (this.rawStyle?.projection as {type?: unknown} | undefined)?.type === 'globe';
        const subdivisionGranularity = globe ? {fill: g(128, 2), line: g(512, 0), tile: g(128, 32), stencil: g(128, 1), circle: 3}
            : {fill: g(0, 0), line: g(0, 0), tile: g(0, 0), stencil: g(0, 0), circle: 1};
        const tileManagers = Object.fromEntries(Object.entries(this.resolved?.sources ?? {}).map(([id, s]) => [id, {_source: {id, type: s.type, vectorLayerIds: s.layerIds}}]));
        // (`on`: maplibre-react-components listens for the errors of the style there, which the map fires here, #5489.)
        return {on: (type: string, listener: (e: any) => void) => this.on(type, listener), getProjection: () => this.rawStyle?.projection, _loaded: this.ready, projection: {subdivisionGranularity}, tileManagers, sourceCaches: tileManagers, updateImage: (name: string, image: Parameters<CoreMap['addImage']>[1]): void => { this.updateImage(name, image); }};
    }
    /** For wrappers that read the private `transform` of MapLibre GL JS: `center`, `zoom`, `bearing`, `pitch`, `roll`, `elevation` and `isPaddingEqual`, as a copy of the camera. */
    get transform() {
        const tr = this.tr, padding = this.getPadding();
        return {center: new LngLat(tr.lng, tr.lat), zoom: tr.zoom, bearing: tr.bearing, pitch: tr.pitch, roll: tr.roll, elevation: tr.elevation, padding,
            isPaddingEqual: (p: PaddingInput) => { const [t, r, b, l] = sides(p); return t === padding.top && r === padding.right && b === padding.bottom && l === padding.left; }};
    }
    /** The camera that wrappers such as react-map-gl read. */
    getTransformForUpdate() { return this.transform; }
    _getTransformForUpdate() { return this.transform; }
    /** `_stop(true)` is how wrappers stop the camera while they keep gestures; here it is `stop()`. */
    _stop(_allowGestures?: boolean) { return this.stop(); }
    _render() { this.triggerRepaint(); }
    _update() { this.triggerRepaint(); }
    /** Returns the fields of the light that the map draws with, or `{}` when no style and no `setLight` call gave one. */
    getLight(): {anchor?: string; position?: number[]; color?: string; intensity?: number; 'ambient-color'?: string; 'ambient-intensity'?: number} { return {...this.rawStyle?.light}; }
    /** The style, as in MapLibre GL JS: without its custom layers. */
    getStyle() {
        const style: any = super.getStyle();
        if (style) style.layers = style.layers.filter((l: {type: string}) => l.type !== 'custom');
        return style && this.givenRoots(style);
    }
    // Puts the `sky`, the `light` and the `sprite` that were given into a copy of the style, in place of what the map draws.
    private givenRoots(style: any) {
        if (this.spriteDrawn && this.rawStyle!.sprite === this.spriteDrawn) {
            if (this.spriteGiven?.length) style.sprite = typeof this.spriteGiven === 'string' ? this.spriteGiven : this.spriteGiven.map(s => ({...s})); else delete style.sprite;
        }
        if (style.sky) style.sky = {...this.getSky()};
        if (style.light && this.rawStyle!.light === this.lightDrawn) {
            if (this.lightGiven) style.light = {...this.lightGiven}; else delete style.light;
        }
        return style;
    }
    /** Returns the ids of the style layers, from the bottom layer up. */
    getLayersOrder(): string[] { return this.rawStyle?.layers.filter((l: any) => l).map((l: any) => l.id) ?? []; }
    /** Returns the value of a paint property as the style sets it, or `undefined` when the style does not set it. */
    getPaintProperty(layerId: string, name: string): unknown { return this.getLayer(layerId)?.paint?.[name]; }
    /** Returns the value of a layout property as the style sets it, or `undefined` when the style does not set it. */
    getLayoutProperty(layerId: string, name: string): unknown { return this.getLayer(layerId)?.layout?.[name]; }
    /** Returns the filter of a style layer, or `undefined` when it has none. */
    getFilter(layerId: string): unknown { return this.getLayer(layerId)?.filter; }
    /** Moves a style layer below the layer `beforeId`, or to the top when `beforeId` is left out. */
    moveLayer(id: string, beforeId?: string) {
        return this.editStyle(s => {
            // (Both places are found before the change: an unknown layer throws, and the style stays as it is.)
            const from = this.layerIndex(s, id), to = beforeId ? this.layerIndex(s, beforeId) : s.layers.length, [layer] = s.layers.splice(from, 1);
            s.layers.splice(to > from ? to - 1 : to, 0, layer);
        });
    }
    /** Returns the sprites of the style as `{id, url}` objects. A sprite that the style gives as one URL has the id `'default'`. */
    getSprite(): SpriteInput[] { return spriteList(this.spriteDrawn && this.rawStyle?.sprite === this.spriteDrawn ? this.spriteGiven : spritesFrom(this.rawStyle?.sprite, this.styleBase)); }
    // MapLibre GL JS keeps the images of a sprite that `setSprite` does not name until `removeSprite` or `setSprite(null)`, and
    // `getSprite` and `getStyle` give the new value only (#5468). `rawStyle.sprite` is what the map draws, and `spriteGiven` is what was
    // given for `spriteDrawn`, a list that has more sprites.
    declare private spriteDrawn?: SpriteInput[];
    declare private spriteGiven?: string | SpriteInput[] | null;
    private drawSprites(given: string | SpriteInput[] | null, removed?: string) {
        const next = spriteList(given), left = spriteList(spritesFrom(this.rawStyle?.sprite, this.styleBase)).filter(s => s.id !== removed && !next.some(n => n.id === s.id));
        this.spriteGiven = given;
        this.spriteDrawn = left.length ? [...next, ...left] : undefined;
        return this.setStyleRoot('sprite', this.spriteDrawn ?? (next.length ? given : null));
    }
    /** Sets the sprites of the style, or removes them all with `null`. The images of a sprite with another id stay, as in MapLibre GL JS. */
    setSprite(url: string | SpriteInput[] | null) { return url?.length ? this.drawSprites(spritesFrom(url, document.baseURI)) : this.setStyleRoot('sprite', null); }
    /** Adds a sprite sheet with an id and a URL to the style, as in MapLibre GL JS. Its images have the names `id:name`. */
    addSprite(id: string, url: string) { return this.setSprite([...this.getSprite().filter((s: {id: string}) => s.id !== id), {id, url}]); }
    /** Removes the sprite sheet with this id from the style. */
    removeSprite(id: string) { const rest = this.getSprite().filter((s: {id: string}) => s.id !== id); return this.drawSprites(rest, id); }
    /** Returns the `glyphs` URL of the style, or `null`. */
    getGlyphs(): string | null { return this.rawStyle?.glyphs ?? null; }
    /** Sets the `glyphs` URL of the style. The map loads them from this URL. */
    setGlyphs(url: string | null) { return this.editStyle(s => { if (url) s.glyphs = url; else delete s.glyphs; }); }
    /**
     * As in MapLibre GL JS, a vector, raster or raster-dem source has `setTiles(tiles)` and `setUrl(url)` (a TileJSON
     * URL), which replace its tiles and load them again. The TileJSON goes through the same request as in the style.
     * Such a source also has `minzoom`, `maxzoom` and `tiles` of its TileJSON once that has loaded, and `reload()`.
     * A GeoJSON source has `setClusterOptions`, `getClusterOptions` and `getBounds`.
     */
    getSource(id: string): any {
        const spec = super.getSource(id), type = spec?.type;
        if (!spec) return spec;
        // As in MapLibre GL JS, a source is an `Evented`: it gets `data`, `dataloading` and `error` of its own (see `dispatch`).
        // (One object per source and map keeps the listeners, because each call of getSource returns a new object.)
        let ev = this.sourceEvents.get(id);
        if (!ev) this.sourceEvents.set(id, ev = new Evented());
        const more = {loaded: () => this.isSourceLoaded(id), serialize: () => this.getStyle()?.sources[id], on: ev.on.bind(ev), once: ev.once.bind(ev), off: ev.off.bind(ev), fire: ev.fire.bind(ev)};
        if (type === 'geojson') return {
            ...spec, ...more,
            getClusterOptions: () => ({cluster: !!spec.cluster, clusterMaxZoom: spec.clusterMaxZoom ?? (spec.maxzoom ?? 18) - 1, clusterRadius: spec.clusterRadius ?? 50}),
            // (A promise, as in MapLibre GL JS. The map builds the clusters again with the next frame.)
            setClusterOptions: async (o: SetClusterOptions) => {
                if (!o || typeof o !== 'object') throw new Error(`[map-jr-gl] E566 getSource("${id}").setClusterOptions(options): "options" must be an object with cluster, clusterMaxZoom or clusterRadius.`);
                this.editStyle(s => { const src = s.sources[id]; if (src) for (const k of ['cluster', 'clusterMaxZoom', 'clusterRadius'] as const) if (o[k] !== undefined) src[k] = o[k]; });
            },
            getBounds: async () => {
                const bounds = new LngLatBounds();
                const walk = (g: any, depth: number) => {
                    if (typeof g?.[0] === 'number') bounds.extend([g[0], g[1]]);
                    else if (g && depth < 9) for (const x of g.features ?? g.geometries ?? (Array.isArray(g) ? g : [g.geometry ?? g.coordinates])) walk(x, depth + 1);
                };
                walk(await spec.getData(), 0);
                return bounds;
            },
        };
        // (The methods of an image source return the source, as in MapLibre GL JS, #5321.)
        if (type === 'image') {
            const {updateImage, setCoordinates} = spec, source = Object.assign(spec, more, {updateImage: (o: object) => (updateImage(o), source), setCoordinates: (c: unknown) => (setCoordinates(c), source)});
            return source;
        }
        if (!/^(vector|raster)/.test(type)) return spec === this.rawStyle?.sources[id] ? {...spec, ...more} : Object.assign(spec, more);
        const set = (k: string, v: unknown, ok: boolean) => {
            if (!ok) throw new Error(k === 'url' ? `[map-jr-gl] E255 getSource("${id}").setUrl(url): "url" must be a string.` : `[map-jr-gl] E10255 getSource("${id}").setTiles(tiles): "tiles" must be an array of URL strings.`);
            this.editStyle(s => { const src = s.sources[id]; if (src) delete src.url, delete src.tiles, src[k] = Array.isArray(v) ? [...v] : v, fromPage(src); });
            return source;
        };
        const {minzoom, maxzoom, tiles} = this.resolved?.sources[id] ?? {};
        const source = {minzoom, maxzoom, tiles, ...spec, ...more, id, setTiles: (t: string[]) => set('tiles', t, Array.isArray(t) && t.every(x => typeof x === 'string')), setUrl: (u: string) => set('url', u, typeof u === 'string'), reload: () => { this.refreshTiles(id); }};
        return source;
    }
    /** Returns the `font-faces` of the style, or `null` when the style has none. */
    getFontFaces(): Record<string, unknown> | null { return this.rawStyle?.['font-faces'] || null; }
    /** Replaces the `font-faces` of the style, or removes them with `null`. */
    setFontFaces(faces: Record<string, unknown> | null) { return this.editStyle(s => { if (faces) s['font-faces'] = faces; else delete s['font-faces']; }); }
    /** Merges `state` into the feature state of one feature. A feature without an `id` changes nothing. */
    setFeatureState(feature: FeatureIdentifier, state: Record<string, unknown>) { return this.hasId(feature, 'setFeatureState') ? super.setFeatureState(feature, state) : this; }
    /** Returns the feature state of one feature. A feature without an `id` returns `{}`. */
    getFeatureState(feature: FeatureIdentifier) { return this.hasId(feature, 'getFeatureState') ? super.getFeatureState(feature) : {}; }
    private hasId(f: FeatureIdentifier, name: string): f is FeatureIdentifier & {id: string | number} {
        if (f.id != null) return true;
        if (__DEV__ && !this.warned.has(name)) this.warned.add(name), console.warn(`[map-jr-gl] E208 ${name}(): the feature has no "id". Give the source features an id, or set "promoteId" on the source.`);
        return false;
    }
    /**
     * Returns `{data, pixelRatio, sdf}` and the other options of an image that `addImage` added, or `undefined`. Raw pixels and drawable sources (canvas, image,
     * bitmap) come back as `{width, height, data}` with RGBA pixels, as in MapLibre; a URL or SVG text comes back as given.
     */
    getImage(name: string) {
        const i = this.imageInputs.get(name);
        if (!i) return;
        let data: unknown = i[0];
        if (typeof data === 'object' && data) {
            if ('data' in data) { const d = data as {width: number; height: number; data: ArrayLike<number>}; data = {width: d.width, height: d.height, data: new Uint8Array(d.data)}; }
            else try {
                const s = data as HTMLImageElement, width = s.naturalWidth || s.width, height = s.naturalHeight || s.height;
                // (Read as addImage reads it: through WebGL in a browser that adds noise to getImageData, #431.)
                data = {width, height, data: new Uint8Array(canvasPixels(document.createElement('canvas'), s, width, height).buffer)};
            } catch { /* A source of another origin or with no size stays as given. */ }
        }
        return {pixelRatio: i[1].pixelRatio ?? 1, sdf: false, ...i[1], data};
    }
    /** Returns the names of all images: the icons of each sprite, and the images from `addImage`. */
    listImages() { return [...new Set([...this.spriteNames, ...this.imageNames])]; }
    /** Fetches and decodes the image at a URL, and returns a promise of `{data}` with an `ImageBitmap`, as in MapLibre GL JS. */
    async loadImage(url: string) {
        const res = await this.fetchAs('Image')(url).catch(e => { throw ajax(e); });
        if (!res.ok) throw ajax(httpError('image', url, res.status));
        return {data: (res as {image?: ImageBitmap}).image ?? await createImageBitmap(await res.blob())};
    }
    /** The code for queries on the page, loaded when the style has a GeoJSON source with its data in the style. */
    private syncQuery?: typeof import('./sync-query.ts');
    /**
     * The data of a GeoJSON source, when the map has it: the data is in the style, or its URL has answered. While a
     * `setData` with a URL loads, or after it failed, it is the data from before. A query makes no request of its own
     * (#5763): the map fires the data events of the source when its data comes.
     */
    private geoData(id: string): object | undefined {
        const spec = this.rawStyle?.sources[id];
        let data = spec?.data;
        if (typeof data === 'string') data = before(spec, absolute(data, baseOf(spec, this.styleBase))).old;
        // (The code for queries loads now. Code that listens for the data events then asks again.)
        if (data && !this.syncQuery) void import('./sync-query.ts').then(m => {
            if (this.syncQuery) return;
            this.syncQuery = m;
            this.dataEvents(id, {isSourceLoaded: true, sourceDataType: 'content'});
        });
        return data as object | undefined;
    }
    /**
     * Returns a promise of the source's features in the current view. The features are all the features of those tiles, as in MapLibre GL JS, and
     * also
     * those that no layer draws and those outside the view. As with `queryRenderedFeatures`, the result is an array
     * that can also be awaited: at once it has the features of a GeoJSON source whose data the page has (clusters too),
     * and for other sources the last answer of the engine for the same source and options; awaited, it has the
     * features of each kind of source in the present view.
     */
    querySourceFeatures(sourceId: string, options: QuerySourceFeatureOptions = {}): GeoJSONFeature[] & PromiseLike<GeoJSONFeature[]> {
        const sets = [{layer: '', source: sourceId, sourceLayer: options.sourceLayer, filter: options.filter, radius: Infinity}], box: [number, number, number, number] = [0, 0, this.tr.width, this.tr.height];
        // (A radius without end takes each feature of the tiles under the view, whatever the layers draw.)
        const features = (found: QueriedFeature[]): Omit<RenderedFeature, 'layer'>[] => found.map(f => withJSON({type: 'Feature', id: f.id, geometry: f.geometry!, properties: f.properties, source: f.source, sourceLayer: f.sourceLayer || undefined,
            state: f.id === undefined ? {} : this.getFeatureState({source: f.source, sourceLayer: f.sourceLayer || undefined, id: f.id})}));
        const spec = this.rawStyle?.sources[sourceId], data = spec?.type === 'geojson' && this.geoData(sourceId);
        // At once: the last answer of the engine for this source and these options, in any view (see `sourceAnswers`).
        const key = JSON.stringify([sourceId, options.sourceLayer, options.filter]), turn = this.sourceTurn.get(sourceId);
        let now: QueriedFeature[] = this.sourceAnswers.get(key)?.found ?? [];
        if (data && this.syncQuery) try { now = this.syncQuery.queryGeoJSON(sourceId, {...spec, data}, this.tr, box, sets, this.featureStates[sourceId]); } catch { /* the promise has the complete result or the error */ }
        let awaited = false;
        const result = features(now), had = now.length, all = this.ask<QueriedFeature[]>(id => ({type: 'queryRendered', id, box, sets, geometry: true})).then(found => {
            if (turn === this.sourceTurn.get(sourceId)) {
                this.sourceAnswers.delete(key);
                this.sourceAnswers.set(key, {sourceId, found});
                if (this.sourceAnswers.size > 64) this.sourceAnswers.delete(this.sourceAnswers.keys().next().value!);
            }
            if (!awaited && found.length > had) {
                this.incomplete('querySourceFeatures', had, found.length);
                // Code that reads the array asks again when a tile loads (Maputnik does): report the last tile of the
                // source again, one time for a question, and the same question then has the answer at once.
                const tile = this.lastTile.get(sourceId);
                if (tile && !this.refired.has(key)) { this.refired.add(key); this.tileEvents(sourceId, tile); }
            }
            return features(found);
        });
        all.catch(() => {}); // (MapLibre's query is synchronous: a result that nobody awaits rejects nothing on the page, also after `remove()`.)
        Object.defineProperty(result, 'then', {value: (done?: (v: Omit<RenderedFeature, 'layer'>[]) => unknown, failed?: (e: unknown) => unknown) => { awaited = true; return all.then(done, failed); }});
        return result as unknown[] as GeoJSONFeature[] & PromiseLike<GeoJSONFeature[]>;
    }

    /** The features of a query with what those of MapLibre GL JS have too: `toJSON()`, and `paint` and `layout` in each layer (#5493). */
    protected override rendered(...args: Parameters<CoreMap['rendered']>) {
        const r = super.rendered(...args);
        return {...r, features: (found: Parameters<typeof r.features>[0]) => {
            const layers = new globalThis.Map<unknown, RenderedFeature['layer']>();
            return r.features(found).map(f => {
                let layer = layers.get(f.layer);
                if (!layer) layers.set(f.layer, layer = {...f.layer, paint: f.layer.paint ?? {}, layout: f.layer.layout ?? {}});
                return withJSON({...f, layer});
            });
        }};
    }

    protected override styleChanged() {
        // (Development build) An expression whose ["zoom"] MapLibre GL JS rejects fires `error` with MapLibre's text, once for
        // each layer, property and value. The map still draws it (#1087). So does a property that the style specification
        // does not have for the type of the layer, once for each layer and property (#1139). The core calls this for the
        // first style too, which fires no `styledataloading`, so that the style of `new Map({style})` is checked at load (#3843).
        if (__DEV__) zoomCurveErrors(this.rawStyle, this.zoomErrors ??= new Set(), error => this.fire('error', {error}), this.noValidate);
        this.styleImages();
        if (this.customs) for (const l of this.rawStyle.layers ?? []) if (l?.type === 'custom' && !l.implementation && this.customs.has(l.id)) Object.defineProperty(l, 'implementation', {value: this.customs.get(l.id)});
        if (!this.syncQuery && Object.values<any>(this.rawStyle.sources ?? {}).some(src => src?.type === 'geojson' && src.data && typeof src.data === 'object')) import('./sync-query.ts').then(m => { this.syncQuery = m; });
    }

    /**
     * Returns a promise of the features at a point or in a box of the screen, with the top layer first. With no geometry, the box is the whole map.
     * The arguments and the features are those of MapLibre GL JS.
     *
     * The tile data is in a worker, so the complete result is a promise: `await map.queryRenderedFeatures(...)`.
     * The value is also an array, for code that uses the result at once as MapLibre permits. As an array it has the
     * answer of the engine to the same question before, if there is one. The features of the GeoJSON sources whose data
     * the page has are read from that data, except those of symbol layers and of the circle and line layers of a source with
     * `heightMode`: only the engine knows which labels are shown and what is drawn in the air. Plugins that draw and edit on the map query their own GeoJSON sources in this way.
     */
    queryRenderedFeatures(geometry?: PointLike | [PointLike, PointLike] | RenderedQueryOptions, options?: RenderedQueryOptions): MapGeoJSONFeature[] & PromiseLike<MapGeoJSONFeature[]> {
        const {box, sets, features} = this.rendered(geometry, options);
        this.noteBox(box);
        // At once: the answer of the engine to the same question before, if there is one (see `answers`).
        const key = this.questionKey(box, sets), all = this.questionKey(box), kept = this.answers.get(key);
        const wide = !kept && sets.every(s => !s.also) ? this.answers.get(all) : undefined, wanted = new Set(sets.map(s => s.layer));
        let now: QueriedFeature[] = kept?.found ?? wide?.found.filter(f => wanted.has(f.layer!)) ?? [];
        // The GeoJSON sources that the page has the data of are read here, also when an answer was kept: that answer can
        // be from before a `setData`. A symbol layer is not: placement, which only the engine has, decides which of its
        // labels are shown and where each icon is drawn, so its features come from the answer of the engine (#2587).
        // So do the circle and line layers of a source with `heightMode`: only the engine finds them in the air, where they are drawn.
        // (`setData` drops a kept answer that has the source: see `forget`.)
        const sync = this.syncQuery, symbols = new Set((this.rawStyle?.layers ?? []).filter((l: any) => l?.type === 'symbol' || /^(circle|line)$/.test(l?.type) && /^(ground|absolute)$/.test(this.rawStyle.sources?.[l.source]?.heightMode)).map((l: any) => l.id));
        if (sync) for (const [id, spec] of Object.entries<any>(this.rawStyle?.sources ?? {})) {
            const mine = sets.filter(s => s.source === id && !symbols.has(s.layer));
            const data = mine.length && spec.type === 'geojson' && this.geoData(id);
            if (data) try { const found = sync.queryGeoJSON(id, {...spec, data}, this.tr, box, mine, this.featureStates[id]); now = now.filter(f => f.source !== id || symbols.has(f.layer!)); now.push(...found); } catch { /* the promise has the complete result or the error */ }
        }
        const result = features([...now]), given = this.summary(now);
        // Later: all the sources, from the engine.
        const turn = this.turn, move = this.inMove, later = sets.length ? this.ask<QueriedFeature[]>(id => ({type: 'queryRendered', id, box, sets, geometry: true})).then(found => {
            this.keep(key, found, turn, sets);
            // A `mousemove` listener read the array (react-map-gl does so for hover): while the pointer has not moved
            // since, that `mousemove` fires again, and the same question then has the answer at once.
            if (move && !awaited && this.summary(found) !== given) { if (move === this.lastMove && !move.again) { move.again = true; this.fire('mousemove', move.data); } return features([...found]); }
            if (!awaited && this.summary(found) !== given) this.incomplete('queryRenderedFeatures', now.length, found.length);
            // The array that the caller got at once was not the complete result. Code that reads the array asks again
            // on `idle` (and the map is idle, or will be): tell it, and the same question then has the answer at once.
            // (Not when the engine has sent an `idle` since the answer, or will send one because of a newer command: after a
            // jump, this `idle` would be of the view before, #5278.)
            if (this.summary(found) !== given && !this.again && !this.refired.has(key)) {
                this.refired.add(key); // (one time for a question: a listener with many questions must not make `idle` fire for ever)
                this.again = true;
                const at = this.idleNow();
                setTimeout(() => { this.again = false; if (at && at === this.idleNow() && this.areTilesLoaded() && !this.isMoving()) this.fire('idle'); });
            }
            return features([...found]);
        }) : Promise.resolve([]);
        let awaited = false;
        later.catch(() => {}); // (As in `querySourceFeatures`: a result that nobody awaits rejects nothing on the page.)
        Object.defineProperty(result, 'then', {value: (done?: (v: RenderedFeature[]) => unknown, failed?: (e: unknown) => unknown) => { awaited = true; return later.then(done, failed); }});
        return result as unknown[] as MapGeoJSONFeature[] & PromiseLike<MapGeoJSONFeature[]>;
    }
    /**
     * The last answers of the engine to `queryRenderedFeatures`, by question (the view, the place on the screen, the
     * layers). MapLibre code reads the result of a query at once, but the tile data is in a worker. So the array has
     * the answer to the same question before. Two things make that answer present when the code asks:
     * the map asks the engine where the pointer rests and when `click`, `dblclick` or `contextmenu` fires; and after a first answer that the
     * caller did not get, the map fires `idle` again.
     */
    private answers = new globalThis.Map<string, {found: QueriedFeature[]; sources: Set<string>}>();
    /**
     * The boxes that listeners of a click asked, as offsets from the point of the event (`x0, y0, x1, y1`), at most 4: the map
     * then asks the engine for these boxes too, where it asks for the point (#5444). `clicked`: the point of the event that fires now.
     */
    private boxes: number[][] = [];
    declare private clicked?: XY;
    private noteBox(box: number[]) {
        const at = this.clicked, by = at && box.map((v, i) => v - (i % 2 ? at.y : at.x));
        // (Only a box around the point: another box, such as the whole view, has other offsets at the next click.)
        if (by && by[0] <= 0 && by[1] <= 0 && by[2] >= 0 && by[3] >= 0 && by.some(v => v) && box.some((v, i) => v !== [0, 0, this.tr.width, this.tr.height][i])
            && !this.boxes.some(b => b.every((v, i) => Math.abs(v - by[i]) < 1e-6))) this.boxes = [by, ...this.boxes].slice(0, 4);
    }
    private again = false;
    private refired = new Set<string>();
    private sourceEvents = new globalThis.Map<string, Evented>();
    private questionKey(box: number[], sets?: {layer: string; also?: unknown}[]) {
        const t = this.tr;
        return JSON.stringify([...pose(t), t.width, t.height, box.map(v => Math.round(v * 1e3)), sets ? sets.map(s => [s.layer, s.also]) : 0]);
    }
    /** (`turn` counts the changes of data by the page. An answer to a question from before such a change is not kept.) */
    private turn = 0;
    private forget(sourceId?: string) {
        if (sourceId) for (const [key, a] of this.answers) { if (a.sources.has(sourceId)) this.answers.delete(key); } else this.answers.clear();
        this.turn++;
    }
    /**
     * The last answer of the engine to `querySourceFeatures`, by source and options. A change of the style keeps it (the
     * tile data stays the same); new data of the source (`setData`, `refreshTiles`, a new source) drops it.
     */
    private sourceAnswers = new globalThis.Map<string, {sourceId: string; found: QueriedFeature[]}>();
    /** (A count of the changes of data of each source: an answer to a question from before such a change is not kept.) */
    private sourceTurn = new globalThis.Map<string, object>();
    private forgetSource(sourceId: string) {
        this.sourceTurn.set(sourceId, {});
        for (const [key, a] of this.sourceAnswers) if (a.sourceId === sourceId) this.sourceAnswers.delete(key);
    }
    /** Loads the tiles of a source again, for example after the data behind its URL changed. */
    refreshTiles(sourceId: string) { this.uncoverSoon(); this.forget(sourceId); this.forgetSource(sourceId); this.unloaded(sourceId); this.post({type: 'refresh', source: sourceId}); return this; }
    private keep(key: string, found: QueriedFeature[], turn: number, sets: {source?: string}[]) {
        if (turn !== this.turn) return;
        this.answers.delete(key);
        this.answers.set(key, {found, sources: new Set(sets.map(s => s.source!))});
        if (this.answers.size > 64) this.answers.delete(this.answers.keys().next().value!);
    }
    private summary(found: QueriedFeature[]) { return JSON.stringify(found.map(f => [f.layer, f.id, f.properties])); }
    /**
     * (`click`, `dblclick` and `contextmenu` must have the features at their place when a listener reads
     * `queryRenderedFeatures(e.point)` at once. The map asks the engine at `mousedown` and `touchstart`, which come
     * before these events, and where a pointer rests. An event fires at once when the answer is there, and else waits
     * for it for at most 1.1 s: a worker of WebKit that rested for 2 s sometimes takes no message for one second (#5059).
     * It waits for at most 300 ms while tiles load, because the answer then waits for the tiles, and so does `dblclick`,
     * because it holds the zoom. The events keep their order (see `lateClicks`).
     * Listeners for a layer get their features from the core map.)
     */
    private zoomErrors?: Set<string>;
    /** The sources whose new data (`setData`, `updateData`) has not loaded yet. */
    private dataPending = new Set<string>();
    /**
     * After new data of a source, MapLibre GL JS 6.17 fires `sourcedata` and `data` with `sourceDataType: 'metadata'`
     * (`isSourceLoaded: true`) and then with `sourceDataType: 'content'` (`isSourceLoaded: false`), before its tiles load.
     */
    protected loadedEvents(id: string) {
        if (this.dataPending.delete(id)) for (const sourceDataType of ['metadata', 'content'])
            this.dataEvents(id, {isSourceLoaded: sourceDataType === 'metadata', sourceDataType, source: this.rawStyle.sources[id]});
        super.loadedEvents(id);
    }
    private noValidate = false;
    private noValidateMap = false;
    private dispatch(type: string, data: Record<string, unknown>): void | PromiseLike<unknown> {
        // The page gave new data (`setData`, a change of the style): the answers from before are old. They are not given.
        // A change of the style (no `sourceId`) keeps them: the tile data is the same.
        if (type === 'dataloading' && data.sourceId) { this.forget(data.sourceId as string); this.forgetSource(data.sourceId as string); }
        // The events of a source also go to the listeners on `getSource(id)`, with MapLibre's names on a source.
        const own = {sourcedata: 'data', sourcedataloading: 'dataloading', error: 'error'}[type], ev = this.sourceEvents.get(data.sourceId as string);
        if (type === 'sourcedataloading' && !data.tile) this.dataPending.add(data.sourceId as string);
        // (An error of a source carries the source's specification as `source`, as in MapLibre GL JS; #2072.)
        if (type === 'error' && data.sourceId && !data.source) data = {...data, source: this.rawStyle.sources[data.sourceId as string]};
        // (As in MapLibre GL JS, an event of the data on the source has no `sourceId`, `isSourceLoaded` or `source`.)
        if (own && ev) { const {sourceId, isSourceLoaded, source, ...rest} = data; ev.fire(own, own === 'error' ? {...data} : rest); }
        // No engine could start (`cannotShow` of the core): MapLibre GL JS reports this with a GPUInitializationError (#205).
        const e = ajax(data.error) as Error | undefined;
        if (e !== data.error) data = {...data, error: e};
        if (type === 'error' && e && /^\[map-jr-gl\] E[23]0017 /.test(e.message) && !(e instanceof GPUInitializationError)) data = {...data, error: new GPUInitializationError(e.message, null, {cause: e.cause})};
        // (New data in the engine: an answer that was kept while the data loaded can be old. It is still given at once, and
        // it is asked again: if the new answer is another, `idle` fires one more time for that question.)
        if (type === 'sourcedata' || type === 'styledata') this.refired.clear();
        // User input starts a move of the user's: kept eventData (of a call that did not move the camera) is not on it.
        // (The events that end a gesture keep the input event of that gesture.)
        if (/^(mousedown|touchstart|wheel|dragstart|dblclick)$/.test(type) && !this.moveData?.originalEvent) this.moveData = undefined;
        if (data.originalEvent && /^(mouse|touch|wheel|dblclick)/.test(type)) this.input = {originalEvent: data.originalEvent};
        if (/^touch/.test(type) && (data.originalEvent as PointerEvent | undefined)?.pointerType === 'touch') this.touchLists(type, data as never);
        // As in MapLibre, `point` and `points` of mouse and touch events are a `Point`.
        // (In place: the object has a getter, `defaultPrevented`, that a copy would lose.)
        if (data.point) data.point = Point.convert(data.point as Point);
        // (Only a list of coordinates: the `points` of another event, as `draw.selectionchange`, are GeoJSON features and stay as they are.)
        if (Array.isArray(data.points) && data.points.every((p: any) => Array.isArray(p) || (p && typeof p.x === 'number' && typeof p.y === 'number'))) data.points = data.points.map(Point.convert);
        const point = data.point as Point | undefined;
        if (!point || !this.rawStyle || data.asked) return super.fire(type, data);
        if (type === 'mousemove') {
            clearTimeout(this.resting); this.resting = setTimeout(() => this.warm(point), 50);
            const move = this.lastMove?.data === data ? this.lastMove : this.lastMove = {data};
            this.inMove = move;
            try { return super.fire(type, data); } finally { this.inMove = undefined; }
        }
        const pressing = type === 'mousedown' || type === 'touchstart' ? this.warm(point) : undefined;
        if (!/^(click|dblclick|contextmenu)$/.test(type)) return this.fireWithLayers(type, data, type === 'mousedown' ? pressing : undefined);
        const pending = this.warm(point);
        // (The descriptors are copied, so that the getter `defaultPrevented` stays live.)
        const send = () => { this.clicked = point; try { return this.fireWithLayers(type, Object.defineProperties({asked: true}, Object.getOwnPropertyDescriptors(data))); } finally { this.clicked = undefined; } };
        if (!pending && !this.lateClicks.length) return send();
        return new Promise(done => {
            const mine = {ready: !pending, go: () => done(this.removed ? undefined : send())}, q = this.lateClicks;
            // (The end of the time of an event also sends those before it.)
            const next = (all?: boolean) => { while (q[0]?.ready || all && q.includes(mine)) q.shift()!.go(); };
            q.push(mine);
            pending?.then(() => { mine.ready = true; next(); });
            setTimeout(next, this.left(data.originalEvent, type !== 'dblclick' && this.areTilesLoaded() ? 1100 : 300), true);
        });
    }
    /** Asks the engine for the features at a point and in the boxes around it that the listeners read. Returns nothing when all answers are there. */
    private warm(point: {x: number; y: number}) {
        const warmAt = (b: number[]) => {
            const {box, sets} = this.rendered([[point.x + b[0], point.y + b[1]], [point.x + b[2], point.y + b[3]]]), key = this.questionKey(box), turn = this.turn;
            if (!sets.length || this.answers.has(key)) return;
            if (!this.asking.has(key)) this.asking.set(key, this.ask<QueriedFeature[]>(id => ({type: 'queryRendered', id, box, sets, geometry: true}))
                .then(found => this.keep(key, found, turn, sets), () => {}).finally(() => this.asking.delete(key)));
            return this.asking.get(key);
        };
        const asked = [[0, 0, 0, 0], ...this.boxes].map(warmAt).filter(a => a);
        return asked.length ? Promise.all(asked).then(() => {}) : undefined;
    }
    protected override askEarly(point: {x: number; y: number}) { if (this.rawStyle) this.warm(point); return super.askEarly(point); }
    /** The clicks that wait for their features, in their order: a later click whose answer is there does not go before them. */
    private lateClicks: {ready: boolean; go(): void}[] = [];
    /** False on a map of the main API with plugins, which does not throw for a source of the terrain that is missing and keeps the camera in the URL. */
    protected forMapLibre = true;
    /** Whether `points` and `lngLats` of `touchend` have only the finger that lifted, and `point` is the center of `points`, as in MapLibre GL JS. (A map of the main API with plugins has the events of one without plugins.) */
    protected override liftedOnly = true;
    /**
     * The touch events of the map come from pointer events, and MapLibre GL JS gives a `TouchEvent`: the pointer event gets its
     * lists `touches`, `targetTouches` and `changedTouches` (#5445). As there, `points` and `lngLats` of `touchend` have the
     * finger that lifted, and those of `touchcancel` the fingers that stay. `point` is the center of `points`.
     */
    private touchLists(type: string, data: {originalEvent: PointerEvent; points: {x: number; y: number}[]; lngLats: unknown[]; point?: {x: number; y: number}; lngLat?: unknown}) {
        const e = data.originalEvent, ids = [...this.pressed?.keys() ?? []], c = this.container, r = c.getBoundingClientRect(), sx = r.width / c.offsetWidth || 1, sy = r.height / c.offsetHeight || 1;
        const own = (_: unknown, i: number) => ids[i] === e.pointerId, others = (_: unknown, i: number) => ids[i] !== e.pointerId, all = ids.map(identifier => {
            const p = this.pressed!.get(identifier)!, mine = identifier === e.pointerId;
            const clientX = mine ? e.clientX : (p.x + c.clientLeft) * sx + r.left, clientY = mine ? e.clientY : (p.y + c.clientTop) * sy + r.top;
            return {identifier, target: mine ? e.target : this.getCanvas(), clientX, clientY, pageX: clientX + scrollX, pageY: clientY + scrollY, screenX: clientX + e.screenX - e.clientX, screenY: clientY + e.screenY - e.clientY};
        });
        const ends = /end|cancel/.test(type), touches = ends ? all.filter(others) : all;
        if (!('touches' in e)) Object.defineProperties(e, {touches: {value: touches}, targetTouches: {value: touches}, changedTouches: {value: all.filter(own)}});
        if (!this.liftedOnly) return;
        if (ends) for (const k of ['points', 'lngLats'] as const) data[k] = data[k].filter(type === 'touchend' ? own : others) as never[];
        const n = data.points.length;
        if (n > 1) data.lngLat = this.unproject(data.point = data.points.reduce((a, p) => ({x: a.x + p.x / n, y: a.y + p.y / n}), {x: 0, y: 0}));
    }
    /**
     * Fires the event, and then the listeners of `on(type, layerId, listener)` for the types that the core map does not send to
     * layers (#4873). MapLibre GL JS calls these at once, so that `e.preventDefault()` of a `mousedown` stops the drag pan. The
     * features are those of `queryRenderedFeatures(e.point, {layers})` at once (see `answers`): a layer whose answer is not there yet
     * has no call.
     */
    private fireWithLayers(type: string, data: Record<string, unknown>, pending?: Promise<void>): void | PromiseLike<unknown> {
        const r = super.fire(type, data);
        if (!/^(mousedown|mouseup|dblclick|contextmenu|touchstart|touchend)$/.test(type) || !data.point) return r;
        const call = (listeners: typeof this.layerListeners) => listeners.filter(l => {
            if (l.type !== type || !this.layerListeners.includes(l)) return false;
            const features = [...this.queryRenderedFeatures([(data.point as Point).x, (data.point as Point).y], {layers: l.layers})];
            if (!features.length) return true;
            try { l.fn(Object.defineProperties({type, target: this, features}, Object.getOwnPropertyDescriptors(data))); } catch (error) { this.fire('error', {error}); }
            return false;
        });
        const empty = call([...this.layerListeners]);
        // A press without an answer of the engine yet (the pointer did not rest here): the map waits for it, for 300 ms at most,
        // before the press starts a drag (#4877). The listeners with no features then ask again.
        if (empty.length && pending && !(data as {defaultPrevented?: boolean}).defaultPrevented) return Promise.race([pending, new Promise(r => setTimeout(r, this.left(data.originalEvent, 300)))]).then(() => { if (!this.removed) call(empty); });
        return r;
    }
    private asking = new globalThis.Map<string, Promise<void>>();
    declare private resting?: ReturnType<typeof setTimeout>;
    /** The last `mousemove`, and the one whose listeners run now (see `queryRenderedFeatures`). */
    declare private lastMove?: {data: Record<string, unknown>; again?: boolean};
    declare private inMove?: {data: Record<string, unknown>; again?: boolean};
    // The map of MapLibre GL JS has a `painter`, and some code reads it to check for WebGL (#205). This map has none.
    // In the development build with `strict: true`, reading it warns once per map; the value stays `undefined`. (Without `strict` it does
    // not warn: react-map-gl reads every member of the map to find its methods, #5454.)
    static {
        if (__DEV__) Object.defineProperty(this.prototype, 'painter', {configurable: true, get(this: Map) {
            if (this.strict && this.warned && !this.warned.has('painter')) this.warned.add('painter'), console.warn('[map-jr-gl] E205 map.painter does not exist in @map-jr/map-jr-gl/maplibre-compat. To check for WebGL, use supported(); a failed start fires "error" with a GPUInitializationError.');
            return undefined;
        }});
    }
}

/** What `setTransformCameraUpdate` gives its function, as in MapLibre GL JS (a part of the transform). */
type CameraLike = {center: {lng: number; lat: number}; zoom: number; bearing: number; pitch: number; roll: number; padding: unknown; elevation: number};
/** What the function of `setTransformCameraUpdate` returns: the parts of the camera to change. */
type CameraChanges = {center?: unknown; zoom?: number; bearing?: number; pitch?: number; roll?: number; elevation?: number};
