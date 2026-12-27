/**
 * `plugin()` of the compat entry: a plugin for MapLibre GL JS in `plugins` of the description of the main API (#267).
 * The item names the map class of this file, which the main API makes when the first description has a plugin, so that
 * `@map-jr/map-jr-gl` does not import the compat entry.
 */
import {Map} from './compat-map.ts';
import type {MapOptions} from '../page/map.ts';
import type {ControlPosition} from '../controls/controls.ts';
import type {PluginSpec} from '../page/host.ts';

/**
 * The map of a description with plugins: the `Map` of this entry with the defaults of the main entry, so that a plugin
 * does not change how the map draws or what `queryFeatures` returns.
 */
class PluginMap extends Map {
    // (No snap to north after a gesture, and the attribution of the main entry: compact only on a narrow map.)
    constructor(options: MapOptions) { super({attributionControl: {}, bearingSnap: 0, ...options} as never); }
    protected override keepsOldQuery = false;
    protected override liftedOnly = false;
    protected override forMapLibre = false;
    /** (A map of the main API takes the camera of its style as without plugins, also with a padding.) */
    protected override cameraChanged = false;
    protected override geojsonBuffer() { return undefined; }
    protected override sparse() { return true; }
    protected override rasterFade() { return 0; }
    protected override glyphsFailed(error: Error) { this.fire('error', {error}); }
    // (A new size of the container does not fire `movestart` and `moveend`, so `state.moving` and `state.idle` do not change; the plugin still hears `resize`, which the engine report fires.)
    protected override fireResize = false;
    override resize() { return Object.getPrototypeOf(Map.prototype).resize.call(this); }
    protected override rested() { this.halt(); }
    // (`centerElevation` of the description, which needs no `setCenterClampedToGround(false)`.)
    override setCenterElevation(meters: number | null) { return Object.getPrototypeOf(Map.prototype).setCenterElevation.call(this, meters); }
    protected override observed(first: boolean) { Object.getPrototypeOf(Map.prototype).observed.call(this, first); }
}

/** A plugin that `plugin()` takes as an object: a control of MapLibre GL JS, as deck.gl `MapLibreOverlay` and mapbox-gl-draw are. */
export interface PluginControl<M = Map> {
    /** Called when the map adds the plugin. The element that it returns goes into the corner of `position`. */
    onAdd(map: M): HTMLElement;
    /** The corner when `plugin()` has no `position`. */
    getDefaultPosition?(): ControlPosition;
    /** Called when the map removes the plugin. */
    onRemove(map: M): void;
}
/** The options of `plugin()`. */
export interface PluginOptions {
    /**
     * The identity of the plugin. Without it, the identity is the object or the function itself. Give a `key` to a
     * function that the code makes again in each render.
     */
    key?: string;
    /**
     * The corner of the element that `onAdd` returns. Without it, the corner is the one that `getDefaultPosition()` of
     * the plugin returns, or else `'top-right'`.
     */
    position?: ControlPosition;
}

// (A number for each plugin object, so that the item has a text of its own: the adapters compare descriptions as JSON,
// and a plugin object such as deck.gl `MapLibreOverlay` refers to itself.)
const ids = new WeakMap<object, number>();
let count = 0;
/**
 * Creates an item for `plugins` of the description of `@map-jr/map-jr-gl`, from a plugin for MapLibre GL JS.
 * @param target An object with `onAdd(map)` and `onRemove(map)`, which the map calls as `addControl` and `removeControl`
 *   of MapLibre GL JS do, or a function that receives the map and returns the function that removes the plugin.
 * @param options `key` and `position`.
 * @returns An item for `plugins`.
 */
export function plugin<M = Map>(target: PluginControl<M> | ((map: Map) => (() => void) | void), options: PluginOptions = {}): PluginSpec {
    if (typeof target !== 'function' && typeof target?.onAdd !== 'function') throw new Error('[map-jr-gl] E10267 plugin(): the argument is not a plugin. Pass an object with onAdd and onRemove methods, or a function that receives the map, as plugin(map => { … return () => { … }; }).');
    const key = options.key ?? target;
    return {
        key,
        toJSON: () => typeof key === 'string' ? 'plugin key ' + key : 'plugin ' + (ids.get(key) ?? (ids.set(key, ++count), count)),
        add: map => {
            if (typeof target === 'function') { const off = target(map as Map); return () => { if (typeof off === 'function') off(); }; }
            map.addControl(target as never, options.position);
            return () => map.removeControl(target as never);
        },
        make: o => new PluginMap(o),
    };
}
