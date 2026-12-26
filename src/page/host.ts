/**
 * The main API of the library: a map is made from one description (`MapDescription`), and is changed by giving a new
 * description. The library finds what is different. The state of the map (the view, loaded, idle, the features under
 * the pointer) is in a store that code can watch.
 *
 * The adapters for the frameworks (`@map-jr/map-jr-gl/vue` and others) are thin layers over `createMap`.
 * (For the API of MapLibre GL JS, see `@map-jr/map-jr-gl/maplibre-compat`.)
 */
import {Map, logError, type FeatureOptions, type FeaturePlace, type SourceOptions, isOptions, type ImageOptions, type MapOptions, type FlyOptions, type RenderedFeature, type RequestTransform} from './map.ts';
export type {PaddingInput};
export type {FeatureOptions, FeaturePlace, SourceOptions};
import {createStore, type Readable} from './store.ts';
import {Marker, Popup, part, type PopupOffset} from './overlays.ts';
export {defaultPin} from './overlays.ts';
import {autoDark, dataTypeError, extended, isStylePair, styleFor, withData, type Anchor} from '../style/markers.ts';
import type {QueriedFeature} from '../tiles/query.ts';
import {cls, LAST_CSS, sanitizeAttribution, shownCredits, type Control, type ControlPosition} from '../controls/controls.ts';
import {GLASS_CSS} from '../controls/glass-css.ts';
import type {Checked} from './mistakes.ts';
import {absolute as joinURL, fromPage, derefLayers, fontFaces, type FontFaces} from '../style/resolve.ts';
import type {LngLatBoundsInput} from '../geo/lnglat.ts';
import {sides, type PaddingInput} from '../geo/geo.ts';
import type {LayerSpecification, LightSpecification, ProjectionSpecification, SkySpecification, SourceSpecification, StyleInput, StyleSpecification, TerrainSpecification, TransitionSpecification} from '../compat/compat-types.ts';
import {unset, type Given} from './unset.ts';
import {withCode} from '../tiles/requests.ts';
import {queryElevation as elevationOf} from './tile-query-load.ts';
import type {Elevations, ElevationProfile, TileRequestOptions} from '../tile-query.ts';


/**
 * Set by the build (`define` in build.mjs). True in the development build (`dist/*.dev.js`, which the `development`
 * condition of package.json names) and in the standalone file; false in the production build.
 */
declare const __DEV__: boolean;

/** The gestures that `interactive` can turn off one by one. A gesture that is missing is on. */
export interface Gestures {
    /** Drag with the mouse or one finger to move the map. */
    dragPan?: boolean;
    /** Wheel or trackpad scroll to zoom. */
    scrollZoom?: boolean;
    /** Drag with the right button or Ctrl held to rotate and pitch. */
    dragRotate?: boolean;
    /** Double click or double tap to zoom in. */
    doubleClickZoom?: boolean;
    /** Pinch with two fingers to zoom and rotate. */
    touchZoomRotate?: boolean;
    /** Drag two fingers up or down to pitch. */
    touchPitch?: boolean;
    /** Arrow keys, plus and minus to move and zoom. */
    keyboard?: boolean;
    /** Shift and drag to draw a box and zoom to it. */
    boxZoom?: boolean;
}
const GESTURES = ['dragPan', 'scrollZoom', 'doubleClickZoom', 'dragRotate', 'touchZoomRotate', 'touchPitch', 'keyboard', 'boxZoom'] as const;
/** The gestures that `interactive` turns off, as `false` values: an object gives its keys, and `false` gives all of them. */
const gestureFlags = (v: boolean | Gestures | null | undefined): Gestures => {
    const out: Gestures = {};
    if (v === false || (v && typeof v === 'object')) for (const k of GESTURES) if (v === false || (v as Gestures)[k] === false) out[k] = false;
    return out;
};
/** A string that is equal for equal states of the gestures, so that a new object with the same keys changes nothing. */
const gestureKey = (v: boolean | Gestures | null | undefined) => GESTURES.map(k => gestureFlags(v)[k] === false ? 0 : 1).join('');

/** A control for `controls` of the description, as the functions of `@map-jr/map-jr-gl/controls` return it. */
export interface ControlSpec {
    /** The identity of the control. A new description with a control of the same `key` keeps the control on the map. */
    key: string;
    /** The corner of the map that holds the control. */
    position?: ControlPosition;
    /**
     * Returns the control as MapLibre GL JS controls are, with `onAdd` and `onRemove`. The map calls it when it adds the control.
     * @param instance A function that returns the map.
     */
    create(instance?: () => MapInstance): Control;
    /** @internal The options, which a kept control takes from the latest description, so that a new callback reaches it. */
    options?: object;
}

/** A plugin for `plugins` of the description, as `plugin()` of `@map-jr/map-jr-gl/maplibre-compat` returns it. */
export interface PluginSpec {
    /** The identity of the plugin: the `key` of `plugin()`, or else the object or the function that `plugin()` received. A new description with a plugin of the same `key` keeps the plugin on the map. */
    readonly key: unknown;
    /** @internal Adds the plugin to the map, and returns the function that removes it. */
    add(map: Map): () => void;
    /** @internal Makes the map of a description whose first version has a plugin: a map that plugins for MapLibre GL JS can use. */
    make(options: MapOptions): Map;
    /** @internal The text of the item in JSON, which names the plugin without its object. */
    toJSON(): string;
}

/**
 * A position as `[lng, lat]` in degrees, for example `[-74, 40.7]`. A plain `number[]` is accepted. A position that the
 * map returns, such as `state.view.center`, has the type `[number, number]`.
 */
export type Position = readonly number[];
/** A box in degrees, as `[[west, south], [east, north]]` or `[west, south, east, north]`. */
export type Bounds = readonly [Position, Position] | readonly [number, number, number, number];
/** A GeoJSON geometry (RFC 7946). */
export type GeoJSONGeometry =
    | {type: 'Point'; coordinates: Position} | {type: 'MultiPoint'; coordinates: readonly Position[]}
    | {type: 'LineString'; coordinates: readonly Position[]} | {type: 'MultiLineString'; coordinates: readonly (readonly Position[])[]}
    | {type: 'Polygon'; coordinates: readonly (readonly Position[])[]} | {type: 'MultiPolygon'; coordinates: readonly (readonly (readonly Position[])[])[]}
    | {type: 'GeometryCollection'; geometries: readonly GeoJSONGeometry[]};
/**
 * A GeoJSON feature (RFC 7946). `properties` is any object, so an interface of the application fits. `trail` gives the past
 * positions of a point of a source with `live.trail`, oldest first, which a point that the map does not have yet starts its
 * trail with (see "The trail of a live point" in docs/reference/description.md).
 */
export interface GeoJSONFeature { type: 'Feature'; id?: string | number; geometry: GeoJSONGeometry | null; properties: object | null; trail?: readonly Position[] }
/** GeoJSON (RFC 7946): a feature collection, a feature or a geometry. */
export type GeoJSON = {type: 'FeatureCollection'; features: readonly GeoJSONFeature[]} | GeoJSONFeature | GeoJSONGeometry;
/**
 * A source of the field `sources` of `MapDescription`: a source of the style specification, except that a GeoJSON source
 * needs no `data` when its id is a key of `data` of the description.
 */
export type SourceInput = SourceSpecification & {live?: LiveOptions | null};

/**
 * The option `live` of a GeoJSON source of `sources`: the source holds points that move, which the map draws itself at
 * each frame instead of cutting them into tiles. The positions arrive through `data` as usual.
 */
export interface LiveOptions {
    /**
     * The time in milliseconds that a point takes to move from its last position to a new one of `data`. A point is the
     * same point when its feature has the same `id`. Its number properties move to their new values in the same time.
     * With `extrapolate`, it is the time in which the point blends from the path that it was on to the path of the new
     * position.
     * @default 0
     */
    glide?: number;
    /**
     * The longest time in milliseconds that a point moves on after its last position, from the properties `speed` (meters
     * per second) and `heading` (degrees clockwise from north) of its feature, so that it is drawn where it is now and not
     * where it was. A feature without both numbers does not move on. Unset, a point stops at each position.
     */
    extrapolate?: number;
    /**
     * The line behind each point: a `line` layer on this source draws the last positions of each point as a line that ends
     * where the point is drawn in every frame. Without it the source keeps no line. See {@link LiveTrail}.
     * @default null
     */
    trail?: LiveTrail | null;
}

/** The field `trail` of {@link LiveOptions} (#4361). */
export interface LiveTrail {
    /**
     * The number of positions that the line of each point keeps, counted as they arrive in `data`, before the map simplifies
     * the line for the zoom. At most 10,000: a larger number keeps 10,000, with a message.
     */
    positions: number;
}

export type {EasingName, LayerAnimation} from '../style/style.ts';
import type {EasingName, LayerAnimation} from '../style/style.ts';

/**
 * The field `follow` of `MapDescription`: the live point that the center of the camera follows, and how the camera moves
 * to it. The options of `moveTo` other than `center` and `bounds` (and the options of a fit) set the view and the
 * animation: the camera moves as `moveTo` would, aims in each frame at the place where the point is drawn, and then holds
 * the point. Without `duration` and `fly` the camera jumps to the point.
 */
export interface FollowInput extends Omit<MoveToOptions, 'center' | 'bounds' | 'fitPadding' | 'fitMaxZoom' | 'easing'> {
    /** The id of a GeoJSON source with the option `live`. */
    source: string;
    /** The `id` of the feature in the data of the source. */
    id: string | number;
}
/**
 * A layer of the field `layers` of `MapDescription`: a style layer of one of the types that the library draws, with
 * `before`. TypeScript checks `type`, and the names and the values in `paint` and `layout`.
 */
export type LayerInput = LayerSpecification & {before?: string | {type: LayerSpecification['type']}};
/** A cluster or a point that the cluster methods of `MapInstance` return, as GeoJSON in longitude and latitude. */
export interface ClusterFeature {
    /** Always `'Feature'`. */
    type: 'Feature';
    /** The id of a point, from the data or from `generateId` of the source. */
    id?: string | number;
    /** The properties of a point. A cluster has `cluster: true`, `cluster_id`, `point_count` and `point_count_abbreviated`. */
    properties: Record<string, unknown>;
    /** The position of the point or cluster. */
    geometry: {type: 'Point'; coordinates: [number, number]};
}
/**
 * Where the camera is. `bounds` is `[[west, south], [east, north]]`: the smallest box that contains the visible map,
 * as `getBounds()` gives it in MapLibre GL JS.
 */
export interface View {
    /** The center of the view, `[lng, lat]`. */
    center: [number, number];
    /** The zoom level. */
    zoom: number;
    /** The bearing in degrees clockwise from north. */
    bearing: number;
    /** The pitch in degrees from straight down. */
    pitch: number;
    /** The roll in degrees, the turn of the camera about its line of sight. A positive roll turns the map counterclockwise on the screen. */
    roll: number;
    /** The smallest box that contains the visible map, `[[west, south], [east, north]]`. */
    bounds: [[number, number], [number, number]];
}
/** A view that the application gives: each field is optional. */
export interface ViewInput {
    /** The center of the view, `[lng, lat]`. */
    center?: Position;
    /** The zoom level. */
    zoom?: number;
    /** The bearing in degrees clockwise from north. */
    bearing?: number;
    /** The pitch in degrees from straight down. */
    pitch?: number;
    /**
     * The roll in degrees, the turn of the camera about its line of sight. A positive roll turns the map counterclockwise on the screen, as in MapLibre GL JS.
     * @default 0
     */
    roll?: number;
}
/** A view to go to, for `initialView` and `moveTo`: a center, zoom, bearing, pitch and roll, or a box to fit. */
export interface InitialView extends ViewInput {
    /** A box to fit into the map. It overrides `center` and `zoom`. */
    bounds?: Bounds;
    /**
     * Space in CSS pixels around `bounds` for this fit, which `moveTo` adds to `padding` of the description and the first fit of `initialView` does not. It has no effect without `bounds`.
     * @default 0
     */
    fitPadding?: PaddingInput;
    /** The largest zoom level of the fit of `bounds`, for a small box. It has no effect without `bounds`, and it does not change `maxZoom` of the description. */
    fitMaxZoom?: number;
}
/** The argument of `moveTo`: a view or `bounds` as in `InitialView`, and how the camera moves there. */
export interface MoveToOptions extends InitialView {
    /**
     * The duration of the animation in milliseconds. `0` moves the camera with no animation.
     * @default `0`, and with `fly` a time that depends on the distance
     */
    duration?: number;
    /**
     * Whether the camera zooms out and back in on the way. An object sets the options `curve`, `speed`, `screenSpeed`,
     * `minZoom` and `maxDuration` of `flyTo` of MapLibre GL JS.
     * @default false
     */
    fly?: boolean | FlyOptions;
    /**
     * The longest time that the camera waits at the start for the tiles of the end view, in milliseconds. `true` is 1000. The camera starts when those tiles have
     * arrived, or after this time. A move that ends a running move or gesture does not wait.
     * @default false
     */
    preload?: number | boolean;
    /**
     * How the speed changes: `'linear'`, `'ease'`, `'ease-out'`, or a function from the time (0 to 1) to the progress (0 to 1).
     * @default a curve that starts fast and ends slowly
     */
    easing?: EasingName | ((time: number) => number);
}
/** Where the pointer is over the map: `point` in CSS pixels from the top left corner of the map, `lngLat` as `[lng, lat]`. */
export interface PointerPosition {
    /** The point in CSS pixels from the top left corner of the map. */
    point: {x: number; y: number};
    /** The position under the pointer, `[lng, lat]`. */
    lngLat: [number, number];
}
/** An entry of `interactiveLayers`: the id of a style layer, or an object that names the layer and can make its features draggable. */
export type InteractiveLayer = string | DraggableLayer;
/** The object form of an entry of `interactiveLayers`. */
export interface DraggableLayer {
    /** The id of the style layer. */
    layer: string;
    /**
     * Whether the user can drag the features of the layer, which must draw a GeoJSON source. `onFeatureDrag` gets each drag.
     * @default false
     */
    draggable?: boolean;
}
/** The argument of `onFeatureDrag`: a drag of a feature of a draggable entry of `interactiveLayers`. */
export interface FeatureDrag {
    /** The part of the drag: `'start'` once, `'move'` for each movement, and `'end'` at the release. */
    phase: 'start' | 'move' | 'end';
    /** The id of the feature in its source, or `undefined` when it has none. */
    id?: number | string;
    /** The id of the feature's source. */
    source: string;
    /** The id of the style layer whose feature the user pressed. */
    layer: string;
    /**
     * The new position, `[lng, lat]`. For a Point, it is the position of the point moved with the pointer, so that the
     * point does not jump to the pointer. For other geometry, it is the position of the pointer.
     */
    lngLat: [number, number];
    /** The position of the pointer at the press, `[lng, lat]`. */
    startLngLat: [number, number];
    /** The feature at the press, with its geometry before the drag. */
    feature: RenderedFeature;
}
/** The argument of `onClick`, and of `onHover` (React), the event `hover` (Vue) and the event `map-hover` (`<map-jr>`): a position on the map, and the features there. */
export interface MapPointer {
    /** The point in CSS pixels from the top left corner of the map. */
    point: {x: number; y: number};
    /** The position, `[lng, lat]`. */
    lngLat: [number, number];
    /** The features of `interactiveLayers` at the point, the top one first. */
    features: RenderedFeature[];
}

/**
 * For each map, the functions that hear each query of `state.hover`, with the `state.pointer` that it was asked at (#5006).
 * (A move sets `state.pointer` at once and `state.hover` a frame later, and a query that finds the same features sets nothing.)
 */
const hoverQueries = new WeakMap<Readable<MapState>, Set<(asked: PointerPosition | null) => void>>();

/**
 * Calls `fn` with a `MapPointer` each time the features under the pointer change, and at each move of the pointer while
 * features are under it (#5006). Each call pairs the features with the position where they were found: a move waits for
 * the query of its position. When the pointer has left the map, the position is the last one over the map. `wanted`
 * says whether anyone listens, so that a move without a listener makes no object.
 */
export const watchHover = (state: Readable<MapState>, fn: (event: MapPointer) => void, wanted = () => true) => {
    let {hover, pointer: last} = state.get(), at: PointerPosition = last ?? {point: {x: 0, y: 0}, lngLat: [0, 0]};
    const heard = (asked: PointerPosition | null) => {
        const now = state.get().hover;
        // (A new position counts while features are under it; leaving the map is one event, when `hover` becomes `[]`.)
        if (now === hover && (asked === last || !asked || !now.length)) return;
        hover = now;
        last = asked;
        at = asked ?? at;
        if (wanted()) fn({features: hover, point: {...at.point}, lngLat: [...at.lngLat]});
    };
    const all = hoverQueries.get(state);
    all?.add(heard);
    return () => { all?.delete(heard); };
};

/** The fields of `MapDescription` that add to the parts of the style: `sources`, `layers` and `terrain`. */
type StyleParts = Pick<Given, 'sources' | 'layers' | 'terrain'>;
/** The option `live` of a source of the description (#1870), which the style does not get. */
const liveOf = (s: Given, id: string) => (s.sources?.[id] as {live?: LiveOptions | null} | undefined)?.live;
const parts = (s: Given): StyleParts => ({sources: s.sources && Object.fromEntries(Object.entries(s.sources).map(([id, v]) => [id, fromPage(liveOf(s, id) === undefined ? v : (({live: _, ...rest}) => rest)(v as {live?: unknown}))])) as StyleParts['sources'], layers: s.layers, terrain: s.terrain});
/** The `data` of the sources that the map cuts into tiles: a source with the option `live` gets its points in the engine (#1870). */
const tiled = (s: Given, data: Given['data']) => data && Object.fromEntries(Object.entries(data).filter(([id]) => !liveOf(s, id)));
/** A layer of a style as the edits of the layers read it. */
type StyleLayer = {id: string; paint?: Record<string, unknown>; layout?: Record<string, unknown>; filter?: unknown; minzoom?: number; maxzoom?: number} & Record<string, unknown>;
/** The keys of a layer that the map changes in place. */
const EDITED = ['paint', 'layout', 'filter', 'minzoom', 'maxzoom'];
/** The fields of `MapDescription` that take the place of a root property of the style of the same name (#4136). */
const ROOT = ['sky', 'light', 'transition'] as const;
type Root = typeof ROOT[number];

/** What an image is made from: an SVG document, the URL of an image, or an object that a canvas can draw (an `ImageBitmap`, a canvas, `ImageData`). */
export type ImageSource = Parameters<Map['addImage']>[1];
/**
 * An image of the field `images` of `MapDescription`: an `ImageSource`, or an object with the source as `image` and the
 * options of the image (`width` and `height` in CSS pixels, `pixelRatio`, and the options for an icon that fits text).
 */
export type ImageInput = ImageSource | ({image: ImageSource} & ImageOptions);

/** The color scheme of the field `colorScheme` of `MapDescription`. `'auto'` follows `prefers-color-scheme` of the browser. */
export type ColorScheme = 'auto' | 'light' | 'dark';

/** The thread that renders the map, the field `renderer` of `MapSetup`. `'auto'` uses the worker where the browser supports it, and the main thread for a map with an element of `overlay()`. */
export type Renderer = 'auto' | 'worker' | 'main';

/** One style for the light color scheme and one for the dark, the pair form of `style` in `MapDescription`. Each is a style object or the URL of a style. */
export interface StylePair {
    /** The style for the light color scheme: a style object or the URL of a style. */
    light: string | StyleInput;
    /** The style for the dark color scheme: a style object or the URL of a style. */
    dark: string | StyleInput;
}

/** A sprite of the field `sprite` of `MapDescription`: its `id`, which a layer writes before the image name (`id:name`), and the URL of the sprite without its extension. */
export interface SpriteInput {
    /** The name of the sprite. A layer writes `id:name` for an icon. */
    id: string;
    /** The URL of the sprite without a file extension. The map requests `url.json` and `url.png`, or `url@2x.json` and `url@2x.png` on a screen with a pixel ratio above 1. */
    url: string;
}

/**
 * The description of a map: one object that states the style, the data, the view and the controls. To change the map, pass a new description to `update`.
 * Every optional field accepts `null` as "not set", the same as leaving the field out, except `terrain`, `sky`, `light`
 * and `transition`, where `null` removes the value of the style.
 */
export interface MapDescription extends MapSetup {
    /**
     * The style: a style object, the URL of a style, or `{light, dark}` with one style for the light and one for the dark color scheme.
     * With `{light, dark}`, the map uses the style of the resolved `colorScheme`, and loads the other style when the scheme changes.
     */
    style: string | StyleInput | StylePair;
    /**
     * Sources to add to the style, by id. A source here overrides the source of the style that has the same id. A GeoJSON source
     * whose id is a key of `data` needs no `data` of its own: it sets the options of the source, and `data` sets the features.
     */
    sources?: Record<string, SourceInput> | null;
    /**
     * Layers to add to the style, in order. A layer with the id of a layer of the style replaces that layer. A layer with
     * `before` is inserted below the style layer with that id, or with `{type: 'symbol'}` below the first layer of that
     * type in the style. A new layer without `before` is drawn on top.
     */
    layers?: LayerInput[] | null;
    /**
     * 3D terrain from a raster-dem source, for example `{source: 'dem', exaggeration: 1.5}`, instead of the `terrain`
     * of the style. Without this field, the map uses the `terrain` of the style. Unlike the other fields, `null` is not the
     * same as leaving the field out: `null` turns off the `terrain` of the style.
     */
    terrain?: TerrainSpecification | null;
    /**
     * The sky, the fog, and the space around the globe, instead of the `sky` of the style. Without this field, the map uses the `sky`
     * of the style. As with `terrain`, `null` is not the same as leaving the field out: `null` removes the `sky` of the style.
     */
    sky?: SkySpecification | null;
    /**
     * The light on 3D buildings and on the globe, instead of the `light` of the style. Without this field, the map uses the
     * `light` of the style. As with `terrain`, `null` removes the `light` of the style, and the map uses the default light.
     */
    light?: LightSpecification | null;
    /**
     * The transition of changed paint values instead of the `transition` of the style, as `{duration, delay}` in
     * milliseconds, for example `{duration: 0}` for changes with no animation. Without this field, the map uses the `transition` of
     * the style. As with `terrain`, `null` removes the `transition` of the style, which gives `{duration: 300, delay: 0}`.
     */
    transition?: TransitionSpecification | null;
    /**
     * Web fonts for labels, by `text-font` name: a URL, or a list of `{url, 'unicode-range'}` as in `font-faces` of the
     * style specification. A name here overrides the same name in the `font-faces` of the style.
     */
    fonts?: FontFaces | null;
    /** The view when the map is created: a center, zoom, bearing, pitch and roll, or `bounds` to fit. `view` overrides it, and with `hash` a view in the URL of the page overrides both. */
    initialView?: InitialView | null;
    /**
     * A view that your app controls. Set it together with `onViewChange`, and pass each view that `onViewChange`
     * receives back to `view`. The map applies a new `view` with no animation; to animate the camera, call `moveTo`.
     */
    view?: ViewInput | null;
    /**
     * Called with the first view once, right after `createMap` returns, and then with the new view at each change of the
     * view. The first call comes before `load`. The map also calls it during a movement, and when the change comes from
     * `view` or `moveTo`.
     */
    onViewChange?: ((view: View) => void) | null;
    /**
     * GeoJSON data or the URL of GeoJSON, by the id of its source. To change the data
     * of a source, pass a new object; the same object again changes nothing. `patch` merges `data` by key: it changes only
     * the keys that it passes, and a key that is `null` removes the data of that source.
     */
    data?: Record<string, GeoJSON | string> | null;
    /**
     * Paint values that go between two values, again and again, for example the halo of a location dot that grows and
     * fades. The map draws them at each frame without work on the page. The code loads on demand at the first item, with
     * one request. A map with animations still reports `idle` once its style and tiles have loaded.
     */
    animations?: LayerAnimation[] | null;
    /**
     * The live point that the center of the camera follows at each frame, in the same frame as the point is drawn.
     * Zoom, bearing and pitch stay free. With `duration` or `fly`, the camera moves to the point as `moveTo` would,
     * aiming at the point as it moves, and with `zoom`, `bearing`, `pitch` and `roll` it gets that view on the way. A
     * drag or a camera move by `moveTo` with `center` or `bounds` ends the follow and calls `onFollowEnd`. A zoom or a
     * turn that sets no center (the wheel, the buttons of the navigation control, the keys `+` and `-`) keeps it and
     * happens around the point.
     */
    follow?: FollowInput | null;
    /**
     * Called when the user or `moveTo` ends the follow of `follow`. Remove `follow` from the description here: the map
     * does not follow the same point again while `follow` stays the same.
     */
    onFollowEnd?: (() => void) | null;
    /**
     * Images for `icon-image` and the pattern properties of style layers, by name: an SVG document as a string, the URL of an image, or `{image, width, height}`.
     * An image here overrides the image of the sprite that has the same name.
     */
    images?: Record<string, ImageInput> | null;
    /**
     * Sprites to add to the sprite of the style, as `[{id: 'pins', url: 'https://example.com/sprites/pins'}]`. A layer
     * names an image of such a sprite as `id:name` (`pins:hotel`). A change of this field loads the new sprite only.
     */
    sprite?: SpriteInput[] | null;
    /** Controls from `@map-jr/map-jr-gl/controls`, for example `[navigation(), scale()]`. */
    controls?: ControlSpec[] | null;
    /**
     * Plugins for MapLibre GL JS, each made with `plugin()` of `@map-jr/map-jr-gl/maplibre-compat`, for example
     * `[plugin(new MapLibreOverlay({layers}))]`. Each plugin receives a map with the members of a map of MapLibre GL JS.
     * The map removes a plugin when a later description does not have it. Only a map whose first description has a
     * plugin can take plugins: a plugin in a later description is not added, and the development build reports an error.
     */
    plugins?: PluginSpec[] | null;
    /**
     * The projection instead of the `projection` of the style, as `{type: 'globe'}`: `type` is a built-in name, such as
     * `equal-earth` or `albers`, or a name of `addProjection` (`EPSG:3413`). The built-in names are `mercator`, `globe`,
     * `equal-earth`, `equirectangular`, `albers`, `lambert-conformal-conic` and `identity`. Without this field, the map uses the projection of the style. A globe changes to
     * Mercator between zoom 11 and 12, and `equal-earth`, `equirectangular`, `albers` and `lambert-conformal-conic` between zoom 4 and 8. The two conic
     * projections take `center` and `parallels`, as `{type: 'albers', center: [-96, 37.5], parallels: [29.5, 45.5]}`. `identity` is the
     * built-in projection of MapLibre GL JS 6 for image-space maps: x is the longitude and y the latitude, tile 0/0/0
     * spans -90..90 on both axes, and the world has no copies.
     */
    projection?: ProjectionSpecification | null;
    /**
     * Values for the `global-state` expressions of the style, by name, for example `{season: 'winter'}`. A value here overrides the default
     * in `state` of the style. A name that is left out or set to `null` uses the default of the style.
     */
    globalState?: Record<string, unknown> | null;
    /**
     * The style layers that respond to the pointer: their features appear in [`state.hover`](docs/reference/state.md#mapstate) and in `onClick`.
     * An entry is the id of a layer, or `{layer, draggable: true}`, which also lets the user drag the features of the layer
     * of a GeoJSON source with the mouse or a finger, with `onFeatureDrag`.
     */
    interactiveLayers?: InteractiveLayer[] | null;
    /**
     * Whether the top feature of `interactiveLayers` under the pointer has the feature state `hover: true`, for
     * `feature-state` expressions. A feature with no id gets no state.
     * @default false
     */
    hoverState?: boolean | null;
    /** Called for each click on the map, with the point, the position and the features of `interactiveLayers` at the point. */
    onClick?: ((event: MapPointer) => void) | null;
    /**
     * Called while the user drags a feature of a draggable layer, with the `phase` `'start'`, `'move'` or `'end'`. The map does not move the feature: write its new position into
     * `data` here, for example with `patch`.
     */
    onFeatureDrag?: ((event: FeatureDrag) => void) | null;
    /**
     * Called with each error, such as a tile that does not load. The default writes the errors to the console.
     * The second argument is an object: its `sourceId` names the source when the error belongs to a source (a tile, TileJSON,
     * GeoJSON URL, PMTiles archive or image that failed to load), and it has no `sourceId` otherwise.
     */
    onError?: ((error: MapError, info: MapErrorInfo) => void) | null;
    /**
     * The smallest zoom level of the map. It limits gestures, `view` and `moveTo`.
     * @default -2
     */
    minZoom?: number | null;
    /**
     * The largest zoom level of the map. It limits gestures, `view` and `moveTo`.
     * @default 22
     */
    maxZoom?: number | null;
    /**
     * The largest pitch of the map in degrees, at most 180, where a pitch above 90 looks up. The camera stays at or above sea level (above the ground with 3D terrain): a pitch that would put it lower is reduced, and the zoom changes with it, as in MapLibre GL JS. Give the map center a height with `centerElevation` to look up from higher. A larger value is limited to 180 and warns once. It limits gestures, `view` and `moveTo`.
     * @default 60
     */
    maxPitch?: number | null;
    /**
     * The height of the map center in meters above sea level. Set it to look up with a pitch above 90. The camera keeps its distance and pitch from that point. Without this field, the center is on
     * the ground (3D terrain, or sea level) and follows it. While it is set, the center does not follow 3D terrain.
     */
    centerElevation?: number | null;
    /**
     * Whether a flat map repeats the world to the east and west. With `false`, the view stays inside -180 to
     * 180 degrees of longitude, no tiles of other copies load, and markers and popups stay at the longitude that they were given.
     * A change to `false` in `update` moves the view inside.
     * @default true
     */
    renderWorldCopies?: boolean | null;
    /**
     * Whether the map shows a faint grid where the tiles have not loaded yet. A tile of a source that only `hillshade`
     * or `color-relief` layers use does not count, unless the map draws no other source of tiles. `true` takes the color of the lines from the
     * background of the style (darker on a light background, lighter on a dark one), a CSS color sets it, and `false`
     * turns the grid off. The grid follows the pitch, the globe and 3D terrain, and a style without a source of tiles has none.
     * @default true
     */
    loadingGrid?: boolean | string | null;
    /**
     * How many times larger the map draws the text and the icons of every symbol layer, for a reader who wants larger
     * labels. A change places the labels again at the new size and does not reload the style. A value that is not a
     * number above 0 counts as 1.
     * @default 1
     */
    scaleFactor?: number | null;
    /**
     * The number of canvas pixels for each CSS pixel, for example 3.125 to print at 300 dpi. Without this field, the map
     * follows the screen, up to 3. When the canvas would be larger than the device can draw, the map uses the largest
     * ratio that fits and warns.
     */
    pixelRatio?: number | null;
    /** A box that the view cannot leave, as `[[west, south], [east, north]]` or `[west, south, east, north]`. Without this field, the view has no limit. */
    maxBounds?: Bounds | null;
    /**
     * The CSS cursor over the map instead of the default, which is `pointer` over a feature of `interactiveLayers`.
     * Elsewhere the default is `grab` on an interactive map, and the cursor of the page on a map with `interactive: false`.
     */
    cursor?: string | null;
    /**
     * Whether the wheel zooms only with Ctrl (⌘ on a Mac) and a touch pans only with two fingers. Set it for a map in a page that scrolls. A blocked gesture shows a hint over the map.
     * @default false
     */
    cooperativeGestures?: boolean | null;
    /**
     * Whether the user can move the map with the mouse, touch and keyboard, while `onClick` and `state.hover` work either way.
     * An object turns single gestures off: a key that is missing is on, and `false` turns that gesture off, as in `{scrollZoom: false}`.
     * A change in `update` turns the gestures on or off: `false` also turns off a gesture that a plugin had enabled alone, and `true` turns on every gesture.
     * @default true
     */
    interactive?: boolean | Gestures | null;
    /**
     * The color scheme of the controls, the popup and the attribution. `'auto'` follows `prefers-color-scheme` of the
     * browser. The resolved scheme is also the global state `color-scheme` of the style, unless `globalState` sets it.
     * @default 'light'
     */
    colorScheme?: ColorScheme | null;
    /**
     * A CSS selector that matches the container of the map, or an ancestor of it, while the page is dark, for example
     * `'.dark'` for `<html class="dark">`. With `colorScheme: 'auto'`, the map is dark while the selector matches and light
     * otherwise, instead of `prefers-color-scheme`, and it follows a change of an attribute (such as `class`) of the
     * container and its ancestors. It has no effect with `'light'` or `'dark'`. The first view of the server reads it too.
     * A selector of more than 200 characters matches nothing.
     */
    darkModeSelector?: string | null;
    /**
     * Called with the new value when the control `colorScheme()` changes `colorScheme`. The map has applied the value
     * already; an application that keeps the description in its state stores it.
     */
    onColorSchemeChange?: ((colorScheme: ColorScheme) => void) | null;
    /**
     * The texts of the controls, the popup, the marker and the hint of `cooperativeGestures`, by the keys of MapLibre GL
     * JS, for example `{'NavigationControl.ZoomIn': 'Zoom avant'}`. A key that is left out keeps the English text.
     */
    locale?: Record<string, string> | null;
    /**
     * Space in CSS pixels to keep free at the sides of the map: one number, or `{top, right, bottom, left}`.
     * @default 0
     */
    padding?: PaddingInput | null;
    /**
     * A function that changes a request before the map sends it, as `transformRequest` of MapLibre GL JS. It receives the
     * URL and the resource type, and returns `{url, headers, credentials, referrerPolicy}`, or `undefined` to send the request unchanged.
     * Without this field, the map sends every request unchanged.
     */
    transformRequest?: RequestTransform | null;
}
/** The options of the built-in attribution (`attribution` of the description). */
export interface AttributionOptions {
    /**
     * Whether the attribution is a button that opens the credits.
     * @default true when the map is 640 CSS pixels wide or narrower, else false
     */
    compact?: boolean;
    /** Your own credits, in addition to those of the sources. It shows the credits from the shortest to the longest and leaves out a credit that a longer one contains, as MapLibre GL JS does. */
    customAttribution?: string | string[];
}
/** The fields of the description that the map reads only when it is created. To change one, destroy the map and create a new one. */
export interface MapSetup {
    /**
     * The thread that renders the map. `'worker'` keeps the map smooth while the page is busy, and `'auto'` uses it where the browser supports it.
     * With `'auto'`, a map with an element of `overlay()` draws on the main thread, where the element moves in the same frame as the map.
     * @default 'auto'
     */
    renderer?: Renderer | null;
    /**
     * The CSS font family for labels that have no glyph file and no web font, after the names of `text-font`.
     * @default 'sans-serif'
     */
    fontFamily?: string | null;
    /**
     * Whether the canvas uses multisample antialiasing. It smooths the edges of polygons at a cost in frame time.
     * @default false
     */
    antialias?: boolean | null;
    /** The options of the built-in attribution (`{compact, customAttribution}`), or `false` to hide it when the page shows the credits itself. */
    attribution?: false | AttributionOptions | null;
    /**
     * `true` keeps the view in the hash of the URL (`#zoom/lat/lng/bearing/pitch`), and a string keeps it in the parameter of that name.
     * A link to the page then shows the same view.
     * @default false
     */
    hash?: boolean | string | null;
    /** The nonce of a [Content Security Policy](docs/reference/loading.md#content-security-policy) with `style-src 'nonce-…'`, for the style sheet of the map. */
    nonce?: string | null;
}

/** The state of a map, which `state` of `MapInstance` holds. */
export interface MapState {
    /** Whether the style and the tiles of the view have loaded for the first time. It stays `true` afterwards. */
    loaded: boolean;
    /** Whether the camera is still and nothing loads. It becomes `false` again when the camera moves or the map loads. */
    idle: boolean;
    /** Whether the camera moves. It is `true` when `moveTo()` or `fitBounds()` returns with a duration or `fly`, before the map has drawn the first frame of the move, and `view` keeps the old view until then. */
    moving: boolean;
    /** The current view. */
    view: View;
    /** The features of `interactiveLayers` under the pointer, the top one first. */
    hover: RenderedFeature[];
    /** Where the pointer is over the map, or `null` when it is not over the map. It can be one frame late. */
    pointer: PointerPosition | null;
    /** The thread that renders the map, or `undefined` until `loaded` is `true`. It changes from `'worker'` to `'main'` at the next `idle` when the map moves to the main thread after `load` (after a lost WebGL context, or when the worker stops drawing). */
    renderer: 'worker' | 'main' | undefined;
    /**
     * The zoom level at which a map with `view` matches the image from the server. It is `undefined` without an image, and with `initialView`, where the map starts at this zoom level.
     */
    firstViewZoom: number | undefined;
    /** The color scheme of the controls: `colorScheme` of the description, with `'auto'` resolved. */
    colorScheme: 'light' | 'dark';
    /** One entry for each source of the style and of `sources`, by id. */
    sources: Record<string, SourceState>;
}

/** The state of one source, in `sources` of `MapState`. */
export interface SourceState {
    /** Whether the tiles of the source for the current view have loaded. It is `false` while the map loads them and after the view moves to tiles that are not there yet, and `true` when the loading ended, also when a request failed. */
    loaded: boolean;
}

/** A point of a GeoJSON source with the option `live`, by the id of the source and the `id` of the feature. */
export interface LivePointRef {
    /** The id of the source. */
    source: string;
    /** The `id` of the feature in the data of the source. */
    id: string | number;
}
/** Where an element of the page is on the map, for `overlay`. */
export interface OverlayOptions {
    /**
     * The position of the element, `[lng, lat]`, or `{source, id}` of a live point. With a live point, the element stays on the point
     * while it moves, and it is hidden while the data does not have the point. It cannot be dragged then.
     */
    lngLat: Position | LivePointRef;
    /**
     * The part of the element that is at the position: `'center'`, `'bottom'`, `'top-left'` and the other sides and corners.
     * Without `anchor`, a marker takes `'center'`, and a popup chooses its anchor each time it moves: `'top'` near the top
     * edge, `'bottom'` near the bottom edge or near no edge, and `'left'` or `'right'` near a side, joined into a corner.
     * @default `'center'` for a marker, and above the position for a popup that has the space
     */
    anchor?: Anchor;
    /**
     * A distance in CSS pixels from the position, to the right and down. A marker takes a pair, `[x, y]`. A popup also takes one
     * number, which moves it away from the position on the side that it has, and an object that has a pair for each anchor
     * (`{bottom: [0, -16], top: [0, 16]}`), so that a popup that chooses its own anchor keeps its distance on every side.
     */
    offset?: PopupOffset;
    /**
     * Whether the element is shown in a box with a tip that points to the position (a popup).
     * @default false
     */
    popup?: boolean;
    /** Called when the user closes the popup. With it, and without `closeButton`, the popup has a button to close it. */
    onClose?: () => void;
    /**
     * Whether the popup has a button to close it. The button closes the popup, so `onClose` is not needed for that.
     * @default true when `onClose` is set, else false
     */
    closeButton?: boolean;
    /**
     * Whether a click on the map closes the popup. The click that opens the popup does not close it.
     * @default false
     */
    closeOnClick?: boolean;
    /**
     * Whether the user can drag the element. The arrow keys move it while it has the focus. A popup cannot be dragged. To keep a dropped element in place across updates, pass its
     * new position to `lngLat` in `onDragEnd`.
     * @default false
     */
    draggable?: boolean;
    /** Called with the position of the element, `[lng, lat]`, when a drag starts. */
    onDragStart?: (lngLat: [number, number]) => void;
    /** Called with the position of the element, `[lng, lat]`, at each move of a drag. */
    onDrag?: (lngLat: [number, number]) => void;
    /** Called with the position where the element was dropped, `[lng, lat]`. */
    onDragEnd?: (lngLat: [number, number]) => void;
    /**
     * The opacity of a marker, from 0 to 1, while 3D terrain or the far side of the globe occludes its position. `1` keeps
     * it fully shown. A popup keeps its full opacity.
     * @default 0.2
     */
    occludedOpacity?: number;
}
/** An element that `overlay` placed on the map. */
export interface MapOverlay {
    /** Replaces all options of the overlay with `options`. The element moves only when `lngLat` changes, so a dragged element stays where it was dropped. */
    update(options: OverlayOptions): void;
    /**
     * Changes only the options that `options` has, for example `patch({lngLat: [2.35, 48.86]})` to move a popup and keep its
     * other options. `anchor`, `popup` or `draggable` set to `undefined` returns to its default. Another option set to
     * `undefined` is removed, except `lngLat`, which keeps the position. After `remove`, `patch` has no effect.
     */
    patch(options: Partial<Omit<OverlayOptions, 'lngLat'>> & {lngLat?: OverlayOptions['lngLat']}): void;
    /** Removes the element from the map. */
    remove(): void;
}

/** What each event of `listen` has: its type, and the `MapInstance` that fired it. */
export interface MapEventBase<T extends string = string> {
    /** The name of the event. */
    type: T;
    /** The map that fired the event, as `createMap` returned it. */
    target: MapInstance;
}
/** An event of a drag of the map by the user (`dragstart`, `drag`, `dragend`). */
export interface MapDragEvent extends MapEventBase<'dragstart' | 'drag' | 'dragend'> {
    /** The mouse or touch event that moved the map. */
    originalEvent: MouseEvent | TouchEvent;
}
/** An event of the pointer. A listener that calls `preventDefault()` stops what the map does for the event (a drag, a zoom). */
export interface MapPointerEvent<T extends string = string, E extends MouseEvent = MouseEvent> extends MapEventBase<T> {
    /** The point in CSS pixels from the top left corner of the map. */
    point: {x: number; y: number};
    /** The position under the pointer, `[lng, lat]`. */
    lngLat: [number, number];
    /** The DOM event. */
    originalEvent: E;
    /** Stops what the map does for this event. */
    preventDefault(): void;
    /** Whether a listener called `preventDefault()`. */
    readonly defaultPrevented: boolean;
}
/** An event of a touch: `points` and `lngLats` have one entry for each finger on the map. */
export interface MapTouchEvent<T extends string = string> extends MapPointerEvent<T, PointerEvent> {
    /** The point of each finger on the map, in CSS pixels from the top left corner of the map. */
    points: {x: number; y: number}[];
    /** The position of each finger on the map, `[lng, lat]`. */
    lngLats: [number, number][];
}
/** The member that a press (`mousedown`, `touchstart`) has besides those of its event. */
export interface MapPressFeatures {
    /** The features of `interactiveLayers` under the press, the top one first, as `onClick` has them. The map waits for them for up to 300 ms before it starts a drag. When they take longer, the list has the features of `state.hover` if the pointer rested there, and else it is empty. */
    features: RenderedFeature[];
}
/** The error that `onError` receives. */
export interface MapError extends Error {
    /** For a failed request: the HTTP status, or 0 when no answer came, for example without a network. */
    status?: number;
    /** For a failed request: its URL. */
    url?: string;
}
/** The second argument of `onError`: `sourceId` names the source when the error belongs to a source, and is absent otherwise. */
export interface MapErrorInfo {
    sourceId?: string;
}

/** An event of the data of the map: `dataType` says whether the style or one source (`sourceId`) changed. */
export interface MapDataEvent<T extends string = string> extends MapEventBase<T> {
    /** Whether the event concerns the style or one source. */
    dataType: 'source' | 'style';
    /** The id of the source, for `dataType: 'source'`. */
    sourceId?: string;
    /** Whether the source has loaded, for `dataType: 'source'`. */
    isSourceLoaded?: boolean;
    /** The source as the style specifies it, for `dataType: 'source'`. */
    source?: unknown;
}

/**
 * The events of `listen`, by type. A position is `[lng, lat]` and a box is `[[west, south], [east, north]]`. For the
 * common needs, read `state` or set `onClick`, `onViewChange` and `onError` in the description.
 */
export interface MapEvents {
    /** The style and the tiles of the first view have loaded. It comes once, after the `sourcedata` of each source with `isSourceLoaded: true` and before the first `idle`. */
    load: MapEventBase<'load'>;
    /** Nothing moves and nothing loads. */
    idle: MapEventBase<'idle'>;
    /** The map has drawn a frame. */
    render: MapEventBase<'render'>;
    /** The size of the map has changed. */
    resize: MapEventBase<'resize'>;
    /** The map is removed. */
    remove: MapEventBase<'remove'>;
    /** A complete style has loaded. */
    'style.load': MapEventBase<'style.load'>;
    /** The browser has taken the WebGL context away. The map starts again on a new canvas with the same view and data. */
    webglcontextlost: MapEventBase<'webglcontextlost'>;
    /** The map has a WebGL context again after `webglcontextlost`. */
    webglcontextrestored: MapEventBase<'webglcontextrestored'>;
    /** The view starts to change. */
    movestart: MapEventBase<'movestart'>;
    /** The view changes. */
    move: MapEventBase<'move'>;
    /** The view has stopped changing. */
    moveend: MapEventBase<'moveend'>;
    /** The zoom starts to change. */
    zoomstart: MapEventBase<'zoomstart'>;
    /** The zoom changes. */
    zoom: MapEventBase<'zoom'>;
    /** The zoom has stopped changing. */
    zoomend: MapEventBase<'zoomend'>;
    /** The bearing starts to change. */
    rotatestart: MapEventBase<'rotatestart'>;
    /** The bearing changes. */
    rotate: MapEventBase<'rotate'>;
    /** The bearing has stopped changing. */
    rotateend: MapEventBase<'rotateend'>;
    /** The pitch starts to change. */
    pitchstart: MapEventBase<'pitchstart'>;
    /** The pitch changes. */
    pitch: MapEventBase<'pitch'>;
    /** The pitch has stopped changing. */
    pitchend: MapEventBase<'pitchend'>;
    /** The roll starts to change. */
    rollstart: MapEventBase<'rollstart'>;
    /** The roll changes. */
    roll: MapEventBase<'roll'>;
    /** The roll has stopped changing. */
    rollend: MapEventBase<'rollend'>;
    /** The user starts to drag the map. A pinch fires it once the center of its fingers moves, as in MapLibre GL JS. */
    dragstart: MapDragEvent;
    /** The user drags the map. */
    drag: MapDragEvent;
    /** The user stops dragging the map. */
    dragend: MapDragEvent;
    /** A double click on the map. */
    dblclick: MapPointerEvent<'dblclick'>;
    /** The browser asks for a context menu over the map, usually after a click with the right mouse button. */
    contextmenu: MapPointerEvent<'contextmenu'>;
    /** A mouse button is pressed over the map. */
    mousedown: MapPointerEvent<'mousedown'> & MapPressFeatures;
    /** The mouse moves over the map. */
    mousemove: MapPointerEvent<'mousemove'>;
    /** A mouse button is released over the map. */
    mouseup: MapPointerEvent<'mouseup'>;
    /** The mouse enters the map. */
    mouseover: MapPointerEvent<'mouseover'>;
    /** The mouse leaves the map. */
    mouseout: MapPointerEvent<'mouseout'>;
    /** A finger touches the map. */
    touchstart: MapTouchEvent<'touchstart'> & MapPressFeatures;
    /** A finger moves on the map. */
    touchmove: MapTouchEvent<'touchmove'>;
    /** A finger leaves the map. */
    touchend: MapTouchEvent<'touchend'>;
    /** The browser cancels a touch on the map. */
    touchcancel: MapTouchEvent<'touchcancel'>;
    /** The style has changed. */
    styledata: MapDataEvent<'styledata'>;
    /** A source has new data. */
    sourcedata: MapDataEvent<'sourcedata'>;
    /** Each time that `styledata` or `sourcedata` fires. */
    data: MapDataEvent<'data'>;
    /** The style starts to load. */
    styledataloading: MapDataEvent<'styledataloading'>;
    /** A source starts to load. */
    sourcedataloading: MapDataEvent<'sourcedataloading'>;
    /** Each time that `styledataloading` or `sourcedataloading` fires. */
    dataloading: MapDataEvent<'dataloading'>;
    /** A click on the map. */
    click: MapPointerEvent<'click'>;
    /** A turn of the mouse wheel over the map. */
    wheel: MapPointerEvent<'wheel', WheelEvent>;
    /** A zoom to a box drawn with the Shift key and a drag starts. `boxzoomend` has the bounds of the box. */
    boxzoomstart: MapEventBase<'boxzoomstart'> & {originalEvent: PointerEvent};
    /** A zoom to a box is canceled. */
    boxzoomcancel: MapEventBase<'boxzoomcancel'> & {originalEvent: Event};
    /** A zoom to a box ends, with the bounds of the box as `boxZoomBounds`. */
    boxzoomend: MapEventBase<'boxzoomend'> & {originalEvent: Event; boxZoomBounds: [[number, number], [number, number]]};
    /** About once a second while the map draws: the frames per second, the time of a frame in milliseconds and the number of labels. */
    stats: MapEventBase<'stats'> & {fps: number; frameMs: number; labels: number};
    /** The style names an image (`id`) that the map does not have. */
    styleimagemissing: MapEventBase<'styleimagemissing'> & {id: string};
    /** The terrain changed. */
    terrain: MapEventBase<'terrain'> & {terrain: {source: string; exaggeration?: number} | null};
    /**
     * The projection was applied, by a new style or a change of the projection type. `newProjection` is `mercator`, `globe`,
     * `vertical-perspective` or `identity`.
     */
    projectiontransition: MapEventBase<'projectiontransition'> & {newProjection: string};
    /** The geolocate control of `@map-jr/map-jr-gl/controls` received a position. */
    geolocate: MapEventBase<'geolocate'> & {coords: GeolocationCoordinates};
    /** An error of the map. `error` is what `onError` of the description receives. `sourceId` names the source of a tile, TileJSON, GeoJSON URL, PMTiles archive or image that failed to load. The `error` of a failed request has the fields `status` (0 when no answer came) and `url`. */
    error: MapEventBase<'error'> & {error: MapError; sourceId?: string};
}

/** The options of `MapInstance.queryElevation` for a route or a list of positions: those of the standalone `queryElevation` that the map does not set, and `source`. */
export interface MapElevationOptions extends Pick<TileRequestOptions, 'signal' | 'requestTimeout' | 'timeout'> {
    /** The ID of the `raster-dem` source. @default the first `raster-dem` source of the style */
    source?: string;
    /** The zoom of the DEM tiles, rounded down and clamped to the source. @default the source's `maxzoom` */
    zoom?: number;
    /** For a `LineString`: the largest distance in meters between two samples (by default, only the positions of `coordinates` are sampled). */
    spacing?: number;
    /** The most samples of one call. `0` sets no limit. @default 100000 */
    maxSamples?: number;
    /** The most tiles that one call loads. `0` sets no limit. @default 256 */
    maxTiles?: number;
}

/** A map that `createMap` returns. */
export interface MapInstance {
    /**
     * Applies a new description to the map. Pass the complete description each time.
     * @param spec The new description.
     */
    update(spec: MapDescription): void;
    /**
     * Applies the fields of `part` and keeps the other fields of the current description. A field of `part` that is `undefined` is removed.
     * `data` and `images` are merged by key: `patch({data: {a: x}})` changes only the source `a`, `patch({images: {pin}})`
     * changes only the image `pin`, and a key that is `null` removes that source data or that image. Every other field,
     * `layers` included, is replaced whole. `patch({images: null})` removes all images.
     * @param part The fields to change.
     */
    patch(part: Partial<Omit<MapDescription, 'data' | 'images'>> & {data?: Record<string, GeoJSON | string | null>; images?: Record<string, ImageInput | null> | null}): void;
    /** The description of the last `createMap`, `update` or `patch`. To change the map, call `update` or `patch`. */
    readonly description: Readonly<MapDescription>;
    /**
     * Returns the description with `style` as a copy of the style that the map loaded and `globalState` as the global state in effect.
     * Do not pass the result to `update`.
     * @returns A new object for reading.
     */
    getResolvedDescription(): MapDescription;
    /** Removes the map, its controls and its overlays from the page. A pending `toBlob` or `once` rejects. */
    destroy(): void;
    /** The map's state: `state.get()` returns it, and `state.subscribe(fn)` calls `fn` at each change. */
    readonly state: Readable<MapState>;
    /**
     * Returns the features that the style layers render at a place, the top one first.
     * @param at A point of the screen (`{x, y}`), a position (`[lng, lat]`), a box of the screen (two points), or nothing for the whole map. The options can be passed here instead, and `options` is then ignored.
     * @param options `layers` (the ids of style layers), `filter` (a filter expression) and `radius` (in CSS pixels around a point).
     * @returns A promise of the features.
     */
    queryFeatures(at?: FeaturePlace | FeatureOptions, options?: FeatureOptions): Promise<RenderedFeature[]>;
    /**
     * Returns the features in the data of a source, also features that no layer draws. A position need not be in the view.
     * @param sourceId The id of a source in the style or in `sources`.
     * @param at A point of the screen or a position, or nothing for the tiles of the view. The options can be passed here instead, and `options` is then ignored.
     * @param options `sourceLayers`, `filter`, `radius` (CSS pixels), `geometry` and `zoom`.
     * @returns A promise of the features.
     */
    querySource(sourceId: string, at?: FeaturePlace | SourceOptions, options?: SourceOptions): Promise<QueriedFeature[]>;
    /**
     * Calls `listener` with the result of `queryFeatures` now and again each time that the result changes. The forms are
     * `watchFeatures(listener)`, `watchFeatures(options, listener)` and `watchFeatures(at, options, listener)`.
     * @param listener Called with the features at the start and after each change of the result.
     * @returns A function that stops the calls.
     */
    watchFeatures(listener: (features: RenderedFeature[]) => void): () => void;
    /**
     * @param options The options of `queryFeatures`.
     * @param listener Called with the features at the start and after each change of the result.
     */
    watchFeatures(options: FeatureOptions, listener: (features: RenderedFeature[]) => void): () => void;
    /**
     * @param at A place as for `queryFeatures`, or `undefined` for the whole map.
     * @param options The options of `queryFeatures`.
     * @param listener Called with the features at the start and after each change of the result.
     */
    watchFeatures(at: FeaturePlace | undefined, options: FeatureOptions, listener: (features: RenderedFeature[]) => void): () => void;
    /**
     * Calls `listener` with the result of `querySource` now and again each time that the result changes. The forms are
     * `watchSource(sourceId, listener)`, `watchSource(sourceId, options, listener)` and `watchSource(sourceId, at, options, listener)`.
     * @param sourceId The id of a source in the style or in `sources`.
     * @param listener Called with the features at the start and after each change of the result.
     * @returns A function that stops the calls.
     */
    watchSource(sourceId: string, listener: (features: QueriedFeature[]) => void): () => void;
    /**
     * @param sourceId The id of a source in the style or in `sources`.
     * @param options The options of `querySource`.
     * @param listener Called with the features at the start and after each change of the result.
     */
    watchSource(sourceId: string, options: SourceOptions, listener: (features: QueriedFeature[]) => void): () => void;
    /**
     * @param sourceId The id of a source in the style or in `sources`.
     * @param at A place as for `querySource`, or `undefined` for the tiles of the view.
     * @param options The options of `querySource`.
     * @param listener Called with the features at the start and after each change of the result.
     */
    watchSource(sourceId: string, at: FeaturePlace | undefined, options: SourceOptions, listener: (features: QueriedFeature[]) => void): () => void;
    /**
     * Merges `state` into the feature state of one feature, which `feature-state` expressions read. The map keeps the state,
     * also after a new `style`, until it is removed.
     * @param target `id` is the `id` of the feature. A vector source also needs `sourceLayer`.
     * @param state The keys and values to set.
     */
    setFeatureState(target: {source: string; sourceLayer?: string; id: number | string}, state: Record<string, unknown>): void;
    /**
     * Removes one key of a feature's state, or its whole state when `key` is left out.
     * @param target Without `id`, the state of all features of the source is removed.
     * @param key The key to remove. Without it, the whole state is removed.
     */
    removeFeatureState(target: {source: string; sourceLayer?: string; id?: number | string}, key?: string): void;
    /**
     * Returns the height of the ground at a position (`[lng, lat]`) or a point of the screen, from the style's `raster-dem` source. The `exaggeration` of the terrain does not change it.
     * @param at A position, `[lng, lat]`, or a point of the screen, `{x, y}` in CSS pixels.
     * @param options `source` is the ID of the `raster-dem` source (default the first one of the style), and `zoom` is the zoom level of its tile (default its `maxzoom`).
     * @returns A promise of the height in meters, or of `null` when the tile has no data. It rejects when the style has no `raster-dem` source, or none with the ID of `options.source`.
     */
    queryElevation(at: Position | {x: number; y: number}, options?: {source?: string; zoom?: number}): Promise<number | null>;
    /**
     * Returns the elevation profile of a route, also outside the view.
     * @param at A GeoJSON `LineString`.
     * @param options `source` is the ID of the `raster-dem` source (default the first one of the style), and the other fields are those of `MapElevationOptions`.
     * @returns A promise of the profile. It rejects when the style has no `raster-dem` source, when every tile failed, and when the map is destroyed first.
     */
    queryElevation(at: {type: 'LineString'; coordinates: readonly Position[]}, options?: MapElevationOptions): Promise<ElevationProfile>;
    /**
     * Returns the height of the ground at each position of a list, also outside the view.
     * @param at A list of positions, `[lng, lat]`.
     * @param options `source` is the ID of the `raster-dem` source (default the first one of the style), and the other fields are those of `MapElevationOptions`.
     * @returns A promise of a list of heights in meters (`null` where a tile has no data), with `attribution` and `errors`. It rejects in the cases of the form for a `LineString`.
     */
    queryElevation(at: readonly Position[], options?: MapElevationOptions): Promise<Elevations>;
    /**
     * Returns the map as an image once the map is idle, in the size of the canvas in device pixels. Markers, popups and controls are not in the image.
     * @param type The MIME type of the image, such as `'image/jpeg'` (`'image/png'` by default).
     * @param quality From 0 to 1, for `'image/jpeg'` and `'image/webp'`.
     * @returns A promise of the image. It rejects when the map is destroyed first.
     */
    toBlob(type?: string, quality?: number): Promise<Blob>;
    /**
     * Returns the credits of the map as HTML, to show them outside the map.
     * @returns The credits of the sources that the map draws at this zoom, and `customAttribution` of the description. Each one has only text and links.
     */
    getAttributions(): string[];
    /**
     * Returns the zoom level at which a cluster of a GeoJSON source with `cluster: true` divides.
     * @param sourceId The id of a GeoJSON source with `cluster: true`.
     * @param clusterId `properties.cluster_id` of the cluster feature.
     * @returns A promise that rejects when the source has no cluster with this id.
     */
    clusterExpansionZoom(sourceId: string, clusterId: number): Promise<number>;
    /**
     * Returns the clusters and points that a cluster divides into at the next zoom level.
     * @param sourceId The id of a GeoJSON source with `cluster: true`.
     * @param clusterId `properties.cluster_id` of the cluster feature.
     * @returns A promise that rejects when the source has no cluster with this id.
     */
    clusterChildren(sourceId: string, clusterId: number): Promise<ClusterFeature[]>;
    /**
     * Returns the points of a cluster.
     * @param sourceId The id of a GeoJSON source with `cluster: true`.
     * @param clusterId `properties.cluster_id` of the cluster feature.
     * @param options `limit` is the largest number of points (default 10), and `offset` the number to skip (default 0).
     * @returns A promise that rejects when the source has no cluster with this id.
     */
    clusterLeaves(sourceId: string, clusterId: number, options?: {limit?: number; offset?: number}): Promise<ClusterFeature[]>;
    /**
     * Moves the camera to a view or to `bounds`, with an animation when `duration` is more than 0 or `fly` is set. The
     * padding of the map stays that of the description.
     * @param view Where the camera goes, and how it moves.
     */
    moveTo(view: MoveToOptions): void;
    /**
     * Moves the camera to fit a box, as `moveTo({bounds, ...options})`. The camera jumps unless `options` sets `duration`
     * or `fly`, as with `moveTo`.
     * @param bounds The box to fit.
     * @param options The options of `moveTo` other than `bounds`, `center` and `zoom`.
     */
    fitBounds(bounds: Bounds, options?: Omit<MoveToOptions, 'bounds' | 'center' | 'zoom'>): void;
    /**
     * Requests the tiles of a view before the camera goes there, so that a later `moveTo` to that view draws its tiles in its
     * first frame. The view is the one that `moveTo` takes, and a missing field keeps the value of the current camera. The map
     * requests at most 64 tiles over all sources, the nearest to the center of the view first, and keeps them until the next
     * movement of the camera by `moveTo`, `fitBounds` or `view`, or until the next call of `preload`. A gesture does not end the hold.
     * @param view Where the camera will go, as in `moveTo`.
     * @param options `timeout` is the longest wait in milliseconds (default 5000). The tiles that have not arrived then stay on their way.
     * @returns A promise of `true` when the tiles have arrived, and of `false` after `timeout` or when another move or `preload` came first. It does not reject.
     */
    preload(view: InitialView, options?: {timeout?: number}): Promise<boolean>;
    /**
     * Converts a position to a point of the screen.
     * @param lngLat The position, `[lng, lat]`.
     * @returns The point in CSS pixels from the top left corner of the map.
     */
    project(lngLat: Position): {x: number; y: number};
    /**
     * Converts a point of the screen, in CSS pixels from the top left corner of the map, to a position. The position is
     * where the line of sight through the point meets the ground (with 3D terrain, the nearest ground). Above the
     * horizon, the line of sight meets the plane of the map center behind the camera, and the result is that point, as
     * in MapLibre GL JS. With 3D terrain and a pitch above 90, a point above the horizon gives a position on the ground
     * in view instead.
     * @param point The point, `{x, y}`.
     * @returns The position as `[lng, lat]`.
     */
    unproject(point: {x: number; y: number}): [number, number];
    /**
     * Places an HTML element at a position on the map, as a marker, a label or a popup. For many points, a symbol layer in `layers` renders much faster.
     * @param element The element to place.
     * @param options The position of the element, and whether it is a popup or can be dragged.
     * @returns An overlay with `update`, `patch` and `remove`.
     */
    overlay(element: HTMLElement, options: OverlayOptions): MapOverlay;
    /**
     * Calls `fn` for each event of a type of `MapEvents`.
     * @param type The name of an event of `MapEvents`, such as `'moveend'`.
     * @param fn Called with the event.
     * @returns A function that stops the calls.
     */
    listen<K extends keyof MapEvents>(type: K, fn: (event: MapEvents[K]) => void): () => void;
    /**
     * Waits for the next event of a type of `MapEvents`. On a map that has loaded, `once('load')` resolves immediately, as `once('idle')` does on a map that is idle.
     * @param type The name of an event of `MapEvents`, such as `'moveend'`.
     * @returns A promise of the event. It rejects when the map is destroyed first.
     */
    once<K extends keyof MapEvents>(type: K): Promise<MapEvents[K]>;
    /** The element that holds the map. */
    readonly container: HTMLElement;
}

// (A field that `a` does not have is not compared: an owned view such as `{center, zoom}` equals a full view that the map reported.)
const same = (a: ViewInput | undefined, b: ViewInput | undefined) => !!a && !!b && (['zoom', 'bearing', 'pitch', 'roll'] as const).every(k => a[k] === undefined || a[k] === b[k]) && (!a.center || (a.center[0] === b.center?.[0] && a.center[1] === b.center?.[1]));

/** The key of the mark, the same as in plain.ts. (An import of that file would make one more file that each map loads.) */
const MARK = Symbol.for('map-jr-gl.report');
/** The mark on the `center` of a view that a map reported (see `marks` in `makeMap`). */
interface Mark {readonly by: symbol; readonly n: number; readonly view: View; readonly from?: Mark}
type Marked = {[MARK]?: Mark} | undefined;

/** Stops a description with no style, with a message that says what to write (a caller in JavaScript has no type check). */
function complete(spec: MapDescription, method: string, fix: string) {
    if (!spec?.style) throw new Error(`[map-jr-gl] E57 ${method}(): the description has no "style". ${fix}`);
}

/**
 * The popup of the main API. The box and its tip are one shape, so that one background with the blur and one shadow go
 * around both. The box clips itself to the shape (its border on the side of the tip is the room of the tip), and a
 * layer behind it draws the shadow of the same shape, cut out where the box is: a shadow under the translucent box would
 * show through it, and a `filter` on an element above the box would stop the blur of its background.
 */
/** Whether the page can load a `data:` image (its Content Security Policy can forbid it); the popup tests it once. */
let dataImages: Promise<boolean> | undefined;

class GlassPopup extends Popup {
    protected outline() {
        const b = this.box;
        if (!b.isConnected) return;
        const s = this.shade ??= this.el.insertBefore(document.createElement('div'), b);
        if (!s.firstChild) { s.className = 'map-jr-popup-shadow'; s.appendChild(document.createElement('div')); new ResizeObserver(() => this.outline()).observe(b); }
        const side = b.dataset.side!, w = b.offsetWidth, h = b.offsetHeight, P = 24, T = side === 'center' ? 0 : 8;
        const across = side === 'left' || side === 'right', L = across ? h : w, D = across ? w : h, B = D - T;
        const r = Math.min(parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0, B / 2, L / 2), x = part(this.anchor)[0];
        const c = Math.min(Math.max(across ? L / 2 : x * L / 100 + 20 - x * .4, r + 8), L - r - 8);
        // (The points are written for a tip at the bottom: u along the side of the tip, v towards it.)
        const at = (o: number, ...uv: number[]) => {
            let out = '';
            for (let i = 0; i < uv.length; i += 2) {
                const u = uv[i], v = uv[i + 1];
                out += ' ' + (side === 'top' ? [u, D - v] : side === 'right' ? [v, u] : side === 'left' ? [D - v, u] : [u, v]).map(n => +(n + o).toFixed(2)).join(' ');
            }
            return out;
        };
        const shape = (o: number) => `M${at(o, r, 0)}L${at(o, L - r, 0)}Q${at(o, L, 0, L, r)}L${at(o, L, B - r)}Q${at(o, L, B, L - r, B)}` +
            (T ? `L${at(o, c + 8, B)}L${at(o, c + 1.5, D - 1.3)}Q${at(o, c, D, c - 1.5, D - 1.3)}L${at(o, c - 8, B)}` : '') +
            `L${at(o, r, B)}Q${at(o, 0, B, 0, B - r)}L${at(o, 0, r)}Q${at(o, 0, 0, r, 0)}Z`;
        const d = shape(0), mask = `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><path d='${d}'/></svg>") no-repeat`;
        b.style.clipPath = `path('${d}')`;
        // (The blur of the background also needs a mask: Chromium does not clip a backdrop-filter by the clip-path when an
        // element around the map has rounded corners and clips its content, and the blur then fills the room of the tip;
        // #5007. A mask that the policy of the page blocks would hide the box, so the mask waits for a test image.)
        (dataImages ??= new Promise(ok => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = mask.slice(5, mask.indexOf('"', 5)); })).then(ok => { if (ok) b.style.mask = mask; });
        Object.assign(s.style, {left: b.offsetLeft - P + 'px', top: b.offsetTop - P + 'px', width: w + 2 * P + 'px', height: h + 2 * P + 'px', clipPath: `path(evenodd,'M0 0H${w + 2 * P}V${h + 2 * P}H0Z${shape(P)}')`});
        (s.firstChild as HTMLElement).style.clipPath = `path('${shape(P)}')`;
    }
}

/**
 * Creates a map in an element of the page from a description.
 * @param container The element, or the `id` of an element. The map fills it, so the element needs a height.
 * @param spec The description of the map.
 * @returns The map.
 */
export function createMap(container: HTMLElement | string, spec: MapDescription): MapInstance { return makeMap(container, spec, 'createMap()'); }

/** @internal `createMap` for the adapters of this package. */
export function makeMap(container: HTMLElement | string, given: MapDescription, name: string): MapInstance {
    complete(given, 'createMap', 'Pass the URL of a style or a style object as "style".');
    const spec = unset(given);
    if (!container) throw new Error('[map-jr-gl] E65 createMap(): the container is ' + container + '. In a framework, make the map after the element is mounted.');
    if (typeof container === 'string' && !document.getElementById(container)) throw new Error(`[map-jr-gl] E10065 createMap(): no element with the id "${container}".`);
    const {bounds, fitPadding, fitMaxZoom, ...first} = {...spec.initialView, ...spec.view} as InitialView & {bounds?: unknown};
    const options: MapOptions = {
        container, style: spec.style, center: first.center, zoom: first.zoom, bearing: first.bearing, pitch: first.pitch, roll: first.roll,
        // (A `view` from the state has `bounds` too: it is a view, and only `initialView` gives a box to fit.)
        startPadding: spec.padding as PaddingInput | undefined, exactView: !!spec.view || undefined, bounds: spec.view ? undefined : bounds as LngLatBoundsInput, fitBoundsOptions: {padding: fitPadding, maxZoom: fitMaxZoom}, renderer: spec.renderer, fontFamily: spec.fontFamily, interactive: gestureKey(spec.interactive).includes('1'), ...gestureFlags(spec.interactive), antialias: spec.antialias, hash: spec.hash, nonce: spec.nonce, css: GLASS_CSS + LAST_CSS,
        attributionControl: spec.attribution, minZoom: spec.minZoom, maxZoom: spec.maxZoom, maxPitch: spec.maxPitch, renderWorldCopies: spec.renderWorldCopies, loadingGrid: spec.loadingGrid ?? true, scaleFactor: spec.scaleFactor ?? undefined, pixelRatio: spec.pixelRatio ?? undefined,
    };
    for (const k in options) if ((options as any)[k] === undefined) delete (options as any)[k];
    // (The style is given after the map is made, with a function that adds the `sources`, `layers` and `terrain` of the description when it has loaded.)
    delete options.style;
    // (The map calls the function of the last description, so a function that is made again in each render does not
    // send the rules of requests to the engine again. Only a change between none and a function does.)
    let transformLast = spec.transformRequest;
    const transform: RequestTransform = (url, kind) => transformLast?.(url, kind);
    if (spec.transformRequest) options.transformRequest = transform;
    // (A first description with a plugin makes the map class of the compat entry, which `plugin()` names, so that this file does not import it.)
    const make = spec.plugins?.find(p => p?.make)?.make, map = make ? make(options) : new Map(options);
    // (The controls read their texts through `ui()` of controls.ts, which calls this. `latest` is the last description.)
    (map as {_getUIString?(k: string): string | undefined})._getUIString = k => latest.locale?.[k];
    const nameCanvas = (locale: Record<string, string> | null | undefined) => map.getCanvas().setAttribute('aria-label', locale?.['Map.Title'] ?? 'Map');
    nameCanvas(spec.locale);
    // The look of the controls of the main API (the class map-jr-glass, see controls.ts). The compat entry does not set it.
    const box = map.getContainer();
    // A popup of overlay() takes the focus when it opens within a second of a key press on the map, with no pointer
    // input in between (#866): the application opens the popup itself, so the last input on the container tells how.
    let keyAt = -1e9;
    const input = (e: Event) => { keyAt = e.type === 'keydown' ? performance.now() : -1e9; };
    box.addEventListener('keydown', input, true); box.addEventListener('pointerdown', input, true);
    box.classList.add('map-jr-glass');
    // The checks for mistakes of the user, and the texts of their warnings, are in a file that is loaded after the map
    // has started: `check` gives it the kind of the check (see `src/page/mistakes.ts`). A file that does not load gives no check.
    // `styled`: the map has the style of the last description, so its layers and sources can be compared with the description.
    let styled = false;
    // Only the development build loads the file (see `__DEV__`): the production build has no request for it and no check.
    const checks = (): Promise<typeof import('./mistakes.ts')> => __DEV__ ? import('./mistakes.ts') : Promise.reject();
    const checked: Checked = {map, name, warned: new Set(), spec: () => now, ready: () => alive && styled && state.get().loaded};
    const check = (kind: number, a?: unknown, b?: unknown) => { if (__DEV__) checks().then(m => m.check(checked, kind, a, b), () => {}); };
    if (spec.initialView) check(1147, 'initialView', spec.initialView);
    // The data that each source has from the description: the GeoJSON of `data`.
    const sent = new globalThis.Map<string, unknown>();
    // `cooperativeGestures`: the handler of the compat entry (cooperative-gestures.ts) loads on demand. Until it has
    // loaded, the gestures are blocked without the hint. `stop` removes the hint; `cooperating` is the wanted state.
    let cooperating = false, stop: (() => void) | undefined;
    // `interactive` changes while the map runs: every handler goes off or on, as `interactive: false` does when the map is made (#213).
    // (A handler that a plugin turned off alone is on again after `interactive: true`.)
    const interact = (value: Given['interactive']) => {
        const canvas = map.getCanvas(), flags = gestureFlags(value);
        let on = false;
        for (const k of GESTURES) { const x = flags[k] !== false; on ||= x; map[k][x ? 'enable' : 'disable'](); }
        for (const c of cls(map, 'interactive').split(' ')) canvas.classList.toggle(c, on);
        canvas.tabIndex = on ? 0 : -1;
    };
    const cooperate = (on: boolean) => {
        cooperating = on;
        if (!on) { stop?.(); stop = map.gate = undefined; return; }
        map.gate = (type, e) => type === 'touch_pan' || !(e as WheelEvent)[navigator.userAgent.includes('Mac') ? 'metaKey' : 'ctrlKey'];
        // (After the import, the field may be off again or the map destroyed.)
        import('../controls/cooperative-gestures.ts').then(m => { if (alive && cooperating && !stop) stop = m.cooperate(map); });
    };
    // (The layers go to the style as copies: the map writes its edits into the style, and the description stays as the application gave it.)
    const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
    // The sources of the base style: a source of the description with one of these ids replaces it, and only a new style gives it back.
    let baseSources: object = {};
    // The layers of the base style: a layer of the description with one of these ids replaces it, and an edit gives it back (#5367).
    let baseLayers: StyleLayer[] = [];
    // The terrain of the base style, which a description without `terrain` gives back without a new style (#1143).
    let styleTerrain: TerrainSpecification | null = null, styleSprite: unknown;
    // The `sky`, `light` and `transition` of the base style, which a description without the field gives back without a new style (#4136).
    let styleRoot: Partial<Record<Root, unknown>> = {};
    // (The value of such a field in the style: the field of the description, `null` for none, or the value of the style without the field.)
    const rootOf = (d: Given, k: Root) => d[k] === undefined ? styleRoot[k] : d[k] && copy(d[k]);
    // (A URL of `sprite` that is relative is relative to the page, and the style has its own base.)
    const absoluteSprites = (sprite: Given['sprite']) => Array.isArray(sprite) ? sprite.map(({id, url}) => ({id, url: new URL(url, document.baseURI).href})) : undefined;
    // (The sprites of the style with those of the description added, as `extended` has them.)
    const sprites = (sprite: Given['sprite']) => extended({layers: [], sprite: styleSprite}, {sprite: absoluteSprites(sprite)}).sprite ?? null;
    // The projection of the style itself, which applies when the description has none, and that of the last description.
    let styleProjection: ProjectionSpecification | undefined, wantedProjection = spec.projection;
    // The ids of the GeoJSON sources that keys of `data` made, because the style and `sources` have no source of that id (#487).
    const madeData = new Set<string>();
    // (A plugin can have removed the source, and `removeSource` of a map with plugins throws for a source that is not there.)
    const dropSource = (id: string) => { if (map.getSource(id)) map.removeSource(id); };
    // (The `data` of the last description: keys can change while the style loads.)
    let wantedData = spec.data;
    // (The `fonts` of the last description, with URLs that are relative to the page made absolute: the style has its own base.)
    let wantedFonts = spec.fonts;
    // The images in `metadata['map-jr:images']` of the style (#495), and the `images` of the last description, which win by name.
    // An image of the style is drawn when a layer asks for it (`asked` has the names), so that a style with many images
    // does not keep the page busy before the first tiles are requested (#628). `styleCode` is the load of the code.
    let fromStyle: Record<string, ImageInput> = {}, wantedImages = spec.images, styleTurn = 0, asked = new Set<string>(), styleCode: Promise<unknown> | undefined;
    const adding = new globalThis.Map<string, Promise<unknown>>();
    let drawing = 0; // the images that are loaded or drawn now
    const absolute = (faces: FontFaces | undefined) => { const out: FontFaces = {}; for (const f of fontFaces(faces, document.baseURI)) ((out[f.name!] ??= []) as {url: string; 'unicode-range'?: string[]}[]).push({url: f.src, ...(f.unicodeRange ? {'unicode-range': f.unicodeRange.split(', ')} : {})}); return out; };
    const typeError = (id: string, type: string) => setTimeout(() => { if (alive) map.fire('error', {error: dataTypeError(id, type)}); });
    // `style: {light, dark}`: the scheme of the style that the map has (`colorScheme` resolved), and the last description.
    // `held`: a change of the scheme (class, state and global state) that waits for the style of the new scheme (#4113).
    let styledDark = false, latest = spec, held = false, release = () => {};
    const darkOf = (d: Given) => d.colorScheme === 'dark' || d.colorScheme === 'auto' && autoDark(box, d.darkModeSelector);
    const restyle = (next: Given) => { styled = false; styledDark = darkOf(next); map.setStyle(styleFor(next.style, styledDark) as MapOptions['style'], {...{wholeSky: true}, transformStyle: (_, style) => {
        styled = true;
        // (The old style stays in its old scheme until this one is applied; the new scheme reaches the map in the same step.)
        if (held) { held = false; release(); }
        baseSources = style.sources ?? {};
        if (Array.isArray(style.layers)) style = {...style, layers: baseLayers = derefLayers(style.layers)};
        styleTerrain = style.terrain ?? null;
        styleRoot = {sky: style.sky, light: style.light, transition: style.transition};
        styleSprite = style.sprite;
        styleProjection = style.projection;
        // (The code for the images of a style is loaded only for a style that has them. After it has loaded, the map must
        // still exist and the style must not have been replaced.)
        const turn = ++styleTurn, given = style.metadata?.['map-jr:images'];
        fromStyle = {};
        asked = new Set();
        adding.clear();
        putImages();
        styleCode = given == null ? undefined : import('../style/style-images.ts').then(m => {
            if (!alive || turn !== styleTurn) return;
            fromStyle = m.styleImages(style, message => { if (alive) map.fire('error', {error: new Error(message)}); }, asked, map.styleBase);
            putImages();
        }, () => { if (alive && turn === styleTurn) map.fire('error', {error: new Error('[map-jr-gl] E495 the style: the code for the images in metadata["map-jr:images"] did not load, and the map draws the style without them. Check that the files of the library are served next to it.')}); });
        // (The description of this moment: it can have changed while the style loaded.)
        if (wantedProjection) style = {...style, projection: copy(wantedProjection)};
        if (wantedFonts) style = {...style, 'font-faces': {...style['font-faces'], ...absolute(wantedFonts)}} as typeof style;
        for (const k of ROOT) if (latest[k] !== undefined) { style = {...style}; if (latest[k]) style[k] = copy(latest[k]) as never; else delete style[k]; }
        // (The sources of the new style have no data of the description yet: data that was given since `restyle` went to
        // the sources of the style before. It is given again when the new style is there: see `giveData`.)
        sent.clear();
        check(4, style, parts(next));
        const sprite = absoluteSprites(next.sprite);
        const made = withData(extended(style, {...parts(next), layers: next.layers && copy(next.layers), sprite}), tiled(latest, wantedData), false, typeError);
        madeData.clear();
        for (const id in wantedData) if (!Object.hasOwn(style.sources ?? {}, id) && !Object.hasOwn(next.sources ?? {}, id)) madeData.add(id);
        return made;
    }}); };
    restyle(spec);
    // (The height of the container is read after a second, so that a container which gets its height a moment later gives no warning.)
    setTimeout(() => check(0, name), 1000);
    const viewOf = (): View => { const c = map.getCenter(), b = map.getBounds().toArray() as View['bounds']; return {center: [c.lng, c.lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), roll: map.getRoll(), bounds: b}; };
    const state = createStore<MapState>({loaded: false, idle: false, moving: false, view: viewOf(), hover: [], pointer: null, renderer: undefined, firstViewZoom: map.firstViewZoom, colorScheme: 'light', sources: {}});
    // `state.sources`: a source keeps its object while its `loaded` stays the same.
    map._sourcesChanged = () => {
        const was = state.get().sources, is: Record<string, SourceState> = {};
        let same = true;
        for (const [id, loaded] of Object.entries(map._sourcesLoaded())) { is[id] = was[id]?.loaded === loaded ? was[id] : {loaded}; if (is[id] !== was[id]) same = false; }
        if (same && Object.keys(was).length === Object.keys(is).length) return;
        state.set({sources: is});
    };
    const controls = new globalThis.Map<string, ReturnType<ControlSpec['create']>>(), placed = new globalThis.Map<string, ControlSpec['position']>();
    // The plugins on the map by their key, with the function that removes each one.
    const plugins = new globalThis.Map<unknown, () => void>();
    // `colorScheme`: the class `map-jr-dark` on the container. With `'auto'`, a listener of the media query, and with
    // `darkModeSelector` an observer of the attributes of the container and its ancestors (#3232), which `destroy()` removes.
    let dark: MediaQueryList | undefined, watcher: MutationObserver | undefined;
    // The resolved scheme is also the global state property `color-scheme` (#492), unless `globalState` gives that name.
    let forced = false, schemeSent: string | undefined;
    const showScheme = (on: boolean) => {
        box.classList.toggle('map-jr-dark', on);
        state.set({colorScheme: on ? 'dark' : 'light'});
        if (!forced && schemeSent !== (schemeSent = on ? 'dark' : 'light')) map.setGlobalStateProperty('color-scheme', schemeSent);
    };
    release = () => showScheme(styledDark);
    const paint = () => {
        const on = darkOf(latest);
        // (With `style: {light, dark}` the scheme changes when the style of the other scheme is applied: `restyle` calls `paint` again; #4113.)
        if (isStylePair(latest.style) && on !== styledDark && alive) { held = true; state.set({idle: false}); sent.clear(); return restyle(latest); }
        if (held) return;
        box.classList.toggle('map-jr-dark', on);
        state.set({colorScheme: on ? 'dark' : 'light'});
        if (!forced && schemeSent !== (schemeSent = on ? 'dark' : 'light')) map.setGlobalStateProperty('color-scheme', schemeSent);
    };
    const watchPage = () => {
        watcher ??= new MutationObserver(records => { if (records.some(r => r.type === 'childList')) watchPage(); paint(); });
        watcher.disconnect();
        // (The chain of parents stops at a shadow root or a fragment, whose children are watched too. It goes on at the host of a shadow root, #5321.)
        for (let e: Element | null | undefined = box; e;) {
            watcher.observe(e, {attributes: true, childList: e !== box});
            const up: ParentNode | null = e.parentNode;
            if (up?.nodeType === 11) watcher.observe(up, {childList: true});
            e = e.parentElement ?? (up as ShadowRoot | null)?.host;
        }
        if (!box.isConnected) watcher.observe(box.ownerDocument, {childList: true, subtree: true});
    };
    const scheme = (d: Given) => {
        dark ??= globalThis.matchMedia?.('(prefers-color-scheme: dark)');
        dark?.removeEventListener('change', paint);
        watcher?.disconnect();
        if (d.colorScheme === 'auto') {
            dark?.addEventListener('change', paint);
            // (A class or an attribute of the page changes the scheme: the observer sees the attributes of the container and of its
            // ancestors, and the children of the ancestors, so that a move of the container to another parent observes the new
            // ancestors, and those of a shadow root. A container out of the page waits for its return through the document.)
            if (d.darkModeSelector != null) watchPage();
        }
        paint();
    };
    // The images of `images` that the map has, by name. The value says what the image was made from: the text of an
    // image that is given as text (so the same content in a new object is the same image), or else the object itself.
    const images = new globalThis.Map<string, unknown>();
    const imageKey = (v: ImageInput) => typeof v === 'string' ? v : typeof (v as {image?: unknown}).image === 'string' ? JSON.stringify(v) : v;
    // The views that the map reported a short time ago. An application that owns the view gives them back, often some
    // frames later; they are not applied again, or the map would go back while the user moves it.
    const reported: View[] = [];
    // The objects that the application got. (`onViewChange` gets a copy: Vue changes a field of its view in place, #5091.)
    const ours = new WeakSet<object>();
    // `run`: the number of the last views of `reported` that can still come back as a late echo (#1190). The echoes come in the
    // order of the reports, so an echo ends the wait for the views before it. In an application that has given no view back
    // (`echoes`), only the views of the latest movement can.
    // This is only for an application that makes a new `center` (`structuredClone`): the others give the mark of the report back (`marks`).
    let run = 0, fresh = false, echoes = false, marks = false, fed = false; // (`fed`: a report has come back as an echo)
    // Two maps can share one view: a report comes back through the other map as a report of that map. So the `center` of each
    // report has a mark: the map (`by`), the number of the report (`n`), its view, and the report of another map that the view follows (`from`).
    // `seen` has the last number that came back from each map, `follows` the marks of the views that the map takes from others and has not
    // reported yet, and `wanted` the last view that the application set itself, until the map
    // follows another one, with the maps that have reported it since.
    const me = Symbol(), seen = new globalThis.Map<symbol, number>();
    // `last`: the number of the last report of a movement of this map itself, and `led`: the map has taken a view of another map since.
    let count = 0, follows: Mark[] = [], wanted = spec.view, wantedBy = new Set<symbol>(), last = 0, led = false;
    const report = (view: View) => {
        reported.push(view); run++;
        if (reported.length > 60) reported.shift();
        const copy: View = {...view, center: [...view.center]}, i = follows.findIndex(m => same(m.view, view));
        // (Frozen: Vue makes no proxy of it.)
        const mark: Mark = Object.freeze({by: me, n: ++count, view, from: follows[i]});
        follows = follows.slice(i + 1);
        if (!mark.from) { last = count; led = false; }
        for (const v of [view, copy]) { ours.add(v); Object.defineProperty(v.center, MARK, {value: mark}); }
        return copy;
    };
    // Whether the map leaves a view that has the mark of a report where it is: `undefined` when the view is a new value.
    const relayed = (view: ViewInput, mark?: Mark) => {
        if (!mark || !same(view, mark.view)) return;
        marks = true;
        const {by, n, from = mark} = mark, had = (m: Mark) => m.by === me || seen.get(m.by)! >= m.n;
        // (The echoes come in the order of the reports: a report that came back before is a stored view.)
        if (seen.get(by)! >= n) return;
        // An application that gives no view back can pass one that it stored: a report of this map from before the latest movement.
        // (A slow application answers the first report first, so that one can be late before anything has come back.)
        if (!fed && by === me && n > 1 && reported.indexOf(mark.view) < reported.length - run) return;
        const echo = had(from) || same(wanted, mark.view) && !wantedBy.has(by);
        fed ||= echo;
        if (same(wanted, mark.view)) wantedBy.add(by);
        for (const m of [mark, from]) seen.set(m.by, Math.max(m.n, seen.get(m.by) ?? 0));
        // (Two maps that moved at the same time took the view of each other. The application has the last of these views, so the map that
        // reported it goes back to it, #5207. A report that follows another view (`mark.from`) moves no map, so this ends.)
        const back = led && by === me && n === last;
        if ((!echo || back) && !same(view, viewOf())) { follows = [...follows.slice(-59), from]; wanted = undefined; led = !back; map.jumpTo(view); }
        return true;
    };
    const waiting = new Set<() => void>(); // the promises of `once` that wait for an event
    let now = spec, alive = true, pointer: {x: number; y: number} | null = null, asking = false;
    // The ids of the layers of `interactiveLayers`, and whether a feature belongs to a draggable entry (#4875).
    const layerIds = () => now.interactiveLayers?.map(l => typeof l === 'string' ? l : l?.layer);
    const draggable = (f: RenderedFeature, d = now) => !!d.onFeatureDrag && !!d.interactiveLayers?.some(l => typeof l === 'object' && l?.draggable && l.layer === f.layer.id);
    // `hoverState`: the feature that has the state `hover` from the map.
    let lit: {source: string; sourceLayer?: string; id: number | string} | undefined;

    map.on('load', () => state.set({loaded: true, renderer: map.renderer, firstViewZoom: map.firstViewZoom}));
    // (The map can move from the worker to the main thread after `load`: the new engine reports `idle`; #1840.)
    map.on('idle', () => { early = false; state.set({idle: true, ...(state.get().moving && !map.isMoving() && {moving: false}), ...(state.get().loaded && {renderer: map.renderer})}); });
    // `early`: `moveTo` has sent an animation that the engine has not reported yet. The state says `moving` from the call (as
    // `isMoving()` of MapLibre GL JS does after `easeTo()`), and the next report of the engine, or the end of the move, replaces it.
    let early = false;
    const unearly = () => { if (early) { early = false; if (alive && state.get().moving && !map.isMoving()) state.set({moving: false}); } };
    const asError = (error: unknown): MapError => error instanceof Error ? error : new Error(String(error));
    map.on('error', e => {
        const error = asError(e.error);
        // (This listener takes the place of the report of the map itself: an error must not be lost in silence.)
        if (now.onError) now.onError(error, typeof e.sourceId === 'string' ? {sourceId: e.sourceId} : {}); else logError(error);
    });
    const moved = (moving: boolean) => {
        const view = viewOf();
        // (A new size of the map changes only `bounds`.)
        // (A move that only follows a live point keeps the map idle, #1870.)
        const idle = map._followMoving && state.get().idle;
        if (same(view, state.get().view) && view.bounds + '' === state.get().view.bounds + '') return state.set({moving, idle});
        if (fresh && !echoes) run = 0;
        fresh = false;
        const copy = report(view);
        state.set({view, moving, idle});
        now.onViewChange?.(copy);
    };
    map._cameraSet = () => moved(state.get().moving);
    map.on('movestart', () => { early = false; fresh = true; moved(true); });
    map.on('move', () => moved(true));
    // (With `plugins`, a jump fires its events during the call of `moveTo`: `once('moveend')` in the same task still gets its end.)
    let justEnded: unknown;
    map.on('moveend', e => { early = false; if (map._tell) { justEnded = e; queueMicrotask(() => { justEnded = undefined; }); } moved(false); });
    map.on('resize', () => { if (!state.get().loaded) state.set({firstViewZoom: map.firstViewZoom}); moved(state.get().moving); });
    // The first view is reported once, after `createMap` has returned, unless a move has reported a view before (#1135).
    queueMicrotask(() => {
        if (!alive || reported.length) return;
        const view = viewOf(), copy = report(view);
        state.set({view});
        now.onViewChange?.(copy);
    });

    // A feature with no id is the same as the one before when its geometry type, its first position and its properties are
    // equal. The cost is bounded by the number of properties and not by the size of the geometry. A vector tile clips a
    // feature at its edge, so the first position can differ for one feature in two tiles: `hover` then changes once more.
    const sameNoId = (a: RenderedFeature, b: RenderedFeature) => {
        let p: any = a.geometry.coordinates, q: any = b.geometry.coordinates;
        while (Array.isArray(p) && Array.isArray(p[0])) p = p[0];
        while (Array.isArray(q) && Array.isArray(q[0])) q = q[0];
        const ka = Object.keys(a.properties || {}), kb = Object.keys(b.properties || {});
        return a.geometry.type === b.geometry.type && p?.[0] === q?.[0] && p?.[1] === q?.[1] && ka.length === kb.length && ka.every(k => a.properties[k] === b.properties[k]);
    };
    // The features under the pointer: one query at a time and at most one in a frame (#694). The moves of a frame make
    // one query for the last of them, and the last position is asked again when it has changed during a query.
    const heard = new Set<(asked: PointerPosition | null) => void>();
    hoverQueries.set(state, heard);
    let answer: {at: {x: number; y: number}; view: string; found: RenderedFeature[]} | undefined;
    const viewText = () => JSON.stringify(viewOf());
    map.hoverFeatures = point => answer && Math.abs(answer.at.x - point.x) + Math.abs(answer.at.y - point.y) < 1 && answer.view === viewText() ? answer.found : undefined;
    const hover = async () => {
        if (asking || !alive) return;
        asking = true;
        while (alive) {
            await new Promise(r => requestAnimationFrame(r));
            if (!alive) break;
            const at = pointer, asked = state.get().pointer, layers = layerIds(), view = viewText();
            // (A query is rejected when the map is removed or loses its WebGL context: nothing is under the pointer then.)
            const found = at && layers?.length ? await map.queryFeatures(at, {layers}).catch(() => []) : [];
            if (!alive) break;
            answer = at ? {at, view, found} : undefined;
            const before = state.get().hover;
            if (found.length !== before.length || found.some((f, i) => f.id !== before[i].id || (f.layer as any)?.id !== (before[i].layer as any)?.id || f.source !== before[i].source || f.id == null && !sameNoId(f, before[i]))) state.set({hover: found});
            // (A function that throws does not stop the others, as in the store.)
            for (const fn of [...heard]) try { fn(asked); } catch (e) { queueMicrotask(() => { throw e; }); }
            if (!now.cursor) map.setCursor(drag?.started ? 'grabbing' : found.some(f => draggable(f)) ? 'grab' : found.length ? 'pointer' : '');
            const top = now.hoverState ? found[0] : undefined;
            if (top && top.id == null) check(9, top.layer.id, top.source);
            const next = top && top.id != null ? {source: top.source, sourceLayer: top.sourceLayer, id: top.id} : undefined;
            if (next?.id !== lit?.id || next?.source !== lit?.source || next?.sourceLayer !== lit?.sourceLayer) {
                // (A source that the style no longer has throws: its feature state is gone with it.)
                if (lit) try { map.removeFeatureState(lit, 'hover'); } catch {}
                lit = next;
                if (next) map.setFeatureState(next, {hover: true});
            }
            if (at === pointer) break;
        }
        asking = false;
    };
    map.on('mousemove', e => { pointer = e.point ?? null; state.set({pointer: e.point && e.lngLat ? {point: {x: e.point.x, y: e.point.y}, lngLat: [e.lngLat.lng, e.lngLat.lat]} : null}); if (now.interactiveLayers?.length || state.get().hover.length) hover(); });
    // A press carries the features under it (#4874): the map waits for this query before it starts a drag.
    map.pressFeatures = point => now.interactiveLayers?.length ? map.queryFeatures(point, {layers: layerIds()}).catch(() => []) : undefined;
    // The drag of a feature of a draggable entry of `interactiveLayers` (#4875). The press on such a feature takes the gesture, so
    // that the map does not pan, and the drag starts once the pointer has moved 3 pixels. A release before that is a click.
    // (The listeners are on the map only while a draggable entry and `onFeatureDrag` are set: a press of another map does
    // not wait for them.)
    let drag: {f: RenderedFeature; id: number; at: {x: number; y: number}; to: {x: number; y: number}; off: {x: number; y: number}; from: [number, number]; started?: boolean; frame?: number} | undefined;
    const lngLatOf = (p: {x: number; y: number}): [number, number] => { const l = map.unproject(p); return [l.lng, l.lat]; };
    const send = (phase: FeatureDrag['phase']) => {
        const d = drag!, f = d.f;
        now.onFeatureDrag?.({phase, id: f.id, source: f.source, layer: f.layer.id, lngLat: lngLatOf({x: d.to.x + d.off.x, y: d.to.y + d.off.y}), startLngLat: d.from, feature: f});
    };
    const endDrag = (e?: {type: string; point?: {x: number; y: number}; lngLat?: unknown; originalEvent?: unknown}) => {
        const d = drag;
        if (!d) return;
        cancelAnimationFrame(d.frame!);
        // (A move that waits for its frame goes out before `end`: in WebKit on Linux all moves can arrive before one frame; #4981.)
        if (d.frame && d.started) send('move');
        // (The browser cancels a touch at a place of its own, #5321: the drag ends where the finger was last.)
        if (e?.point && e.type !== 'touchcancel') d.to = e.point;
        if (d.started) send('end');
        drag = undefined;
        if (d.started) { if (!now.cursor) map.setCursor(''); hover(); }
    };
    const pressed = (e: any) => {
        const o = e.originalEvent as PointerEvent, f = (e.features as RenderedFeature[] | undefined)?.find(f => draggable(f));
        if (drag || !f || o.button || o.shiftKey || o.ctrlKey || o.metaKey || o.altKey || e.points?.length > 1) return;
        if ((map.getSource(f.source) as {type?: string} | undefined)?.type !== 'geojson') return;
        e.preventDefault();
        const p = f.geometry.type === 'Point' ? map.project(f.geometry.coordinates as [number, number]) : e.point;
        drag = {f, id: o.pointerId, at: e.point, to: e.point, off: {x: p.x - e.point.x, y: p.y - e.point.y}, from: lngLatOf(e.point)};
    };
    const moving = (e: any) => {
        const d = drag, o = e.originalEvent as PointerEvent;
        if (!d || o.pointerId !== d.id || !e.point) return;
        // (A mouse button released where the page could not see it, as over another window, ends the drag.)
        if (o.pointerType === 'mouse' && !o.buttons) return endDrag();
        d.to = e.point;
        if (!d.started) {
            if (Math.hypot(d.to.x - d.at.x, d.to.y - d.at.y) < 3) return;
            d.started = true;
            if (!now.cursor) map.setCursor('grabbing');
            if (d.f.id == null) check(34875, d.f.layer.id, d.f.source);
            return send('start');
        }
        d.frame ||= requestAnimationFrame(() => { d.frame = 0; if (alive && drag === d) send('move'); });
    };
    const ended = (e: any) => { if (drag && (e.originalEvent as PointerEvent)?.pointerId === drag.id) endDrag(e); };
    const dragEvents = {mousedown: pressed, touchstart: pressed, mousemove: moving, touchmove: moving, mouseup: ended, touchend: ended, touchcancel: ended};
    let dragOn = false;
    const syncDrag = (d: typeof now) => {
        const on = !!d.onFeatureDrag && !!d.interactiveLayers?.some(l => typeof l === 'object' && l?.draggable);
        if (on !== dragOn) { map._takes(on); for (const [type, fn] of Object.entries(dragEvents)) on ? map.on(type, fn) : map.off(type, fn); }
        dragOn = on;
        // (A layer that is no longer draggable ends its drag.)
        if (drag && !draggable(drag.f, d)) endDrag();
    };
    map.on('mouseout', () => { pointer = null; state.set({pointer: null}); hover(); });
    map.on('moveend', () => { if (pointer) hover(); });
    map.on('click', async e => {
        const click = now.onClick, layers = layerIds();
        // (A click on an overlay is a map `click` for the compat entry (#198), but not a click of the map for `onClick`.)
        if (!click || !e.point || !e.lngLat || (e.originalEvent as Event)?.target !== map.getCanvas()) return;
        const features = layers?.length ? await map.queryFeatures(e.point, {layers}).catch(() => []) : [];
        if (alive) click({point: e.point, lngLat: [e.lngLat.lng, e.lngLat.lat], features});
    });

    // The GeoJSON data of `data`. A source gets its data when the style has it (a style from a URL comes later), and
    // again after a new style, which has the data of the style itself.
    const giveData = () => {
        for (const id in now.data) {
            const data = now.data[id], live = liveOf(now, id);
            if (sent.get(id) === data) continue;
            if (live) { sent.set(id, data); map._live(id, data, live.glide, live.extrapolate, live.trail?.positions); continue; }
            const source = map.getSource(id) as {setData?: (data: unknown) => void} | undefined;
            if (source?.setData) { sent.set(id, data); source.setData(data); }
        }
    };
    map.on('styledata', giveData);
    // (The geolocate control of the main API follows a live point of its own, #4364: its end is not the end of `follow`.
    // A new `follow` of the description that replaces the old one is not an end either: `own` is set while it is sent.)
    let own = false;
    map.on('_followend', e => { const f = (e as {follow?: FollowInput}).follow, d = now.follow; if (!own && f && d && f.source === d.source && f.id === d.id) now.onFollowEnd?.(); });
    // (At `idle`, and not when the style comes: an application can add a layer or a source itself in `load`.)
    map.on('idle', () => check(1));

    // Edits the layers of the map from those of the style `from` with `before` to those of `base` with `next`, in the order of
    // `extended()`, so that the map has the layers that a new style would give (#859, #875, #5367). A layer that stays gets its new values, and a changed
    // `minzoom` or `maxzoom` goes to `setLayerZoomRange` (#871). The layers that an application added through the core map stay. It takes the old
    // layers out, and the function that it returns does the rest, after the edits of the sources.
    const editLayers = (from: StyleLayer[], base: StyleLayer[], next: Given['layers'], before: Given['layers'], differ: (a: unknown, b: unknown) => boolean) => {
        const merged = (layers: StyleLayer[], more: Given['layers']): StyleLayer[] => extended({layers}, {layers: more as any}).layers;
        const was = merged(from, before), is = merged(base, next), old = new globalThis.Map(was.map((w, i) => [w.id, i])), ids = new Set(is.map(l => l.id)), wasBase = new Set(from), isBase = new Set(base);
        // (A `before` that names a layer that only the core map has.)
        const beyond = (list: Given['layers'], id: string) => { const at = list?.find(l => l.id === id)?.before; return typeof at === 'string' && !ids.has(at) && map.getLayer(at) ? at : undefined; };
        // (A layer of the style and the layer of the description that replaces it are two layers.)
        const kept = is.filter(l => old.has(l.id) && isBase.has(l) === wasBase.has(was[old.get(l.id)!]) && beyond(next, l.id) === beyond(before, l.id));
        // (The longest run of kept layers whose order is right stays in place, and the others are added again.)
        const at = kept.map(l => old.get(l.id)!), runs: number[][] = [];
        let run = at;
        if (at.some((x, i) => x < at[i - 1])) {
            run = [];
            at.forEach((x, i) => {
                let best: number[] = [];
                for (let j = 0; j < i; j++) if (at[j] < x && runs[j].length > best.length) best = runs[j];
                runs.push(best = [...best, x]);
                if (best.length > run.length) run = best;
            });
        }
        const stay = new Set(run.map(i => was[i].id));
        // (The nearest layer above each layer that is not taken out now. When that is a layer of an application or a plugin, the layer that takes the place goes below it again, #5367.)
        const above = new globalThis.Map<string, string | undefined>();
        let higher: string | undefined;
        for (const id of map._order().reverse()) { above.set(id, higher); if (!old.has(id) || stay.has(id)) higher = id; }
        for (const w of was) if (!stay.has(w.id) && map.getLayer(w.id)) map.removeLayer(w.id);
        return () => {
            let anchor: string | undefined;
            for (const l of is.reverse()) {
                const w = was[old.get(l.id)!], out = beyond(next, l.id);
                if (!stay.has(l.id)) {
                    // (A last layer of the style goes below the layers that the application added after the style.)
                    if (!anchor && !out && base.some(b => b.id === l.id)) { const live = map._order(); anchor = live[live.findLastIndex(id => ids.has(id)) + 1]; }
                    // (Only when no other layer of the description comes between the two: a new order moves the layer.)
                    const near = above.get(l.id), order = map._order(), i = near && !ids.has(near) ? order.indexOf(near) : -1;
                    map.addLayer(copy(l), out ?? (i >= 0 && order.slice(i).find(id => id === anchor || ids.has(id)) === anchor ? near : anchor));
                } else if (l !== w) {
                    for (const g of ['paint', 'layout'] as const) {
                        const x = l[g] ?? {}, y = w[g] ?? {};
                        for (const k in {...x, ...y}) if (differ(x[k], y[k])) (g === 'paint' ? map.setPaintProperty : map.setLayoutProperty).call(map, l.id, k, x[k] === undefined ? undefined : copy(x[k]));
                    }
                    if (differ(l.filter, w.filter)) map.setFilter(l.id, l.filter === undefined ? undefined : copy(l.filter));
                    if (differ(l.minzoom, w.minzoom) || differ(l.maxzoom, w.maxzoom)) map.setLayerZoomRange(l.id, l.minzoom, l.maxzoom);
                }
                if (!out && map.getLayer(l.id)) anchor = l.id;
            }
        };
    };

    // A change of only `sources`, `layers` and `terrain` goes to the map as edits, so that the style is not loaded again and the layers that the
    // application added through the core map stay. A changed source of any type is replaced in place, and its tiles load
    // again; a GeoJSON source whose `data` alone changed gets `setData`, as the diff of MapLibre GL JS does (#4741). It
    // returns false, with nothing changed, for a change that needs a new style: a source id that the style has, a changed `type`, `source` or
    // `source-layer` of a layer.
    const edit = (next: StyleParts, before: StyleParts, differ: (a: unknown, b: unknown) => boolean) => {
        const was = before.layers ?? [], is = next.layers ?? [], ns = next.sources ?? {}, os = before.sources ?? {};
        const kept = is.filter(l => was.some(w => w.id === l.id)), keys = [...EDITED, 'id', 'before'];
        for (const id in ns) if (!Object.hasOwn(os, id) && map.getSource(id)) return false;
        for (const id in {...ns, ...os}) if (Object.hasOwn(baseSources, id)) return false;
        for (const l of kept) { const w = was.find(x => x.id === l.id)!; if (Object.keys({...l, ...w}).some(k => !keys.includes(k) && differ((l as Record<string, unknown>)[k], (w as Record<string, unknown>)[k]))) return false; }
        const put = editLayers(baseLayers, baseLayers, is, was, differ);
        for (const id in os) if (!Object.hasOwn(ns, id)) { sent.delete(id); dropSource(id); }
        for (const id in ns) {
            const n = ns[id] as {type?: string; data?: unknown}, o = os[id] as typeof n | undefined, only = o && n.type === 'geojson' && o.type === 'geojson' && !differ({...n, data: 0}, {...o, data: 0});
            if (o && !differ(n, o)) continue;
            // (A source whose data comes from `data` of the description keeps that data: `giveData` sends it.)
            if (only && n.data != null) { if (!wantedData || !Object.hasOwn(wantedData, id)) (map.getSource(id) as {setData(d: unknown): void}).setData(n.data); }
            else { sent.delete(id); map._putSource(id, n.type === 'geojson' && n.data == null && wantedData && Object.hasOwn(wantedData, id) ? {...n, data: {type: 'FeatureCollection', features: []}} : n); }
        }
        put();
        // (A changed `terrain` goes to `setTerrain`, after the sources that it can name. No `terrain` gives back that of the style, #1143.)
        if (differ(next.terrain, before.terrain)) map.setTerrain(next.terrain === undefined ? styleTerrain : next.terrain && copy(next.terrain));
        giveData();
        return true;
    };

    // A new style object that differs from the old one only in the `paint`, `layout` and `filter` of its layers goes to
    // the map as edits, as `setStyle(style, {diff: true})` of MapLibre GL JS does (#858). A layer that is new or removed,
    // and a new order of the layers, are edits too (#875). It returns false, with nothing changed, when anything else
    // differs: a key of the style other than `layers` (new `data` of its GeoJSON sources goes to `setData`, #5384), a new layer whose source the map does not have, or another key of
    // a layer that stays. `added` are the layers of the description before the change.
    const editStyle = (next: unknown, before: unknown, added: Given['layers'], differ: (a: unknown, b: unknown) => boolean) => {
        const a = styleFor(next, styledDark) as Record<string, unknown>, b = styleFor(before, styledDark) as Record<string, unknown>;
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || !Array.isArray(a.layers) || !Array.isArray(b.layers)) return false;
        // (The layers are compared after `ref` is resolved, as in MapLibre GL JS: a new `layout` of a layer reaches the layers that name it, #1814.)
        const is = derefLayers(a.layers) as StyleLayer[], was = derefLayers(b.layers) as StyleLayer[];
        type Sources = Record<string, {type?: string; data?: unknown}>;
        const ns = (a.sources ?? {}) as Sources, os = (b.sources ?? {}) as Sources, changed: string[] = [];
        if (Object.keys({...a, ...b}).some(k => k !== 'layers' && (k !== 'sources' || !a.sources || !b.sources) && differ(a[k], b[k]))) return false;
        for (const id in {...ns, ...os}) if (differ(ns[id], os[id])) {
            const n = ns[id], o = os[id];
            if (n?.type !== 'geojson' || o?.type !== 'geojson' || n.data == null || o.data == null || differ({...n, data: 0}, {...o, data: 0}) || !map.getSource(id)) return false;
            changed.push(id);
        }
        if (is.some(l => !l || typeof l.id !== 'string') || new Set(is.map(l => l.id)).size !== is.length) return false;
        for (const l of is) {
            const w = was.find(w => w?.id === l.id);
            if (w ? !map.getLayer(l.id) || Object.keys({...l, ...w}).some(k => !EDITED.includes(k) && differ(l[k], w[k])) : map.getLayer(l.id) && !added?.some(x => x.id === l.id) || typeof l.source === 'string' && !map.getSource(l.source)) return false;
        }
        editLayers(was, is, added, added, differ)();
        baseLayers = is;
        // (A source whose data comes from `data` of the description keeps that data.)
        for (const id of changed) if (!wantedData || !Object.hasOwn(wantedData, id)) (map.getSource(id) as {setData(d: unknown): void}).setData(ns[id].data);
        return true;
    };

    // Gives the map the images of the style and of the description, and removes those that neither has now.
    const putImages = (only?: string) => {
        const wanted: Record<string, ImageInput> = {};
        for (const name of asked) if (Object.hasOwn(fromStyle, name)) wanted[name] = fromStyle[name];
        Object.assign(wanted, wantedImages);
        for (const name of images.keys()) if (!Object.hasOwn(wanted, name)) { images.delete(name); map.removeImage(name); }
        for (const name in wanted) {
            const v = wanted[name], key = imageKey(v);
            if (images.has(name) && images.get(name) === key) continue;
            if (images.has(name)) map.removeImage(name);
            images.set(name, key);
            const spec = v && typeof v === 'object' && 'image' in v ? v : null;
            // (An image that does not load is an error of the map, and the map goes on without it.)
            drawing++;
            const p = map.addImage(name, spec ? spec.image : v as ImageSource, spec ?? {}).catch((e: unknown) => {
                // (The message of a mistake in the pixels, E2233, names the image and the sizes, so it goes on as it is.)
                if (alive && images.get(name) === key) map.fire('error', {error: (e as Error)?.message?.startsWith('[map-jr-gl] E2233') ? e as Error : new Error(Object.hasOwn(wantedImages ?? {}, name) ? `[map-jr-gl] E20121 images: the image "${name}" did not load. Give an SVG document or the URL of an image that the page can read.` : `[map-jr-gl] E50121 the style: the image "${name}" did not load. Give an SVG document or the URL of an image that the page can read.`)});
            }).finally(() => { drawing--; busy(); if (alive && !drawing && !state.get().idle && map._still()) map.triggerRepaint(); }); // (an image that failed sent no command: this one brings the `idle`)
            adding.set(name, p);
        }
        return only && adding.get(only);
    };
    // (The map asks for an image that a layer names and that it does not have. The answer waits for the code of the images.)
    map.setMissingStyleImageResolver(name => { asked.add(name); return Promise.resolve(styleCode).then(() => putImages(name)) as Promise<void>; });
    // A change that gave the engine work makes the map not idle until the engine reports idle again (#411).
    // (An image of the description that loads or is drawn (`drawing`) is such a change too.)
    const busy = () => { if (alive && state.get().idle && (drawing || !map._still())) state.set({idle: false}); };
    const apply = (input: MapDescription, before?: Given) => {
        const next = unset(input);
        // (A description that is made again each time, as in a template of a framework, has new objects with the same
        // content. So where the identity is different, the content is compared before the map does work.)
        const differ = (a: unknown, b: unknown) => a !== b && JSON.stringify(a) !== JSON.stringify(b);
        wantedProjection = next.projection;
        wantedData = next.data;
        latest = next;
        wantedFonts = next.fonts;
        // (A new key of `data` makes its source before the edits of `sources` and `layers`, which can add a layer that names it.)
        if (styled && before) for (const id in next.data) {
            const s = map.getSource(id) as {type?: string} | undefined;
            if (!s) { madeData.add(id); map._putSource(id, {type: 'geojson', data: {type: 'FeatureCollection', features: []}}); }
            else if (!Object.hasOwn(before.data ?? {}, id) && s.type !== 'geojson') typeError(id, s.type!);
        }
        // (After a new style the data waits for the `styledata` event: the engine must have the new style first.)
        const restyled = !!before && (map.styleFailed && !styled || differ(next.style, before.style) && !(styled && editStyle(next.style, before.style, before.layers, differ)) || (['sources', 'layers', 'terrain'] as const).some(k => differ(next[k], before[k])) && !(styled && edit(parts(next), parts(before), differ)) || differ(next.sprite, before.sprite) && !styled);
        if (restyled) { state.set({idle: false}); sent.clear(); restyle(next); }
        else {
            // (A changed `sky`, `light` or `transition` goes to the style that the map has, without a new style. Before the
            // style has loaded, `restyle` puts the field of the last description into it; #4136.)
            if (styled && before) for (const k of ROOT) if (differ(next[k], before[k])) map.setStyleRoot(k, rootOf(next, k));
            // (A changed `sprite` goes to `setStyleRoot`, which loads the sprite files only, as the diff of MapLibre GL JS does; #1194.)
            if (before && differ(next.sprite, before.sprite)) { state.set({idle: false}); map.setStyleRoot('sprite', sprites(next.sprite)); }
            // (Layers that went to the map as edits are checked now, as a new style is, and not only when the map is next idle; #1684.)
            // (A new style object that went to the map as edits is checked as a style is: its zoom curves too, #1765. The layers of the description are checked with the style that the map has, so that a `before` that names no layer warns, #1766.)
            if (__DEV__ && before && differ(next.style, before.style)) check(4, styleFor(next.style, styledDark));
            // (A source that is replaced in place is checked against the layers that use it: its `type` can no longer fit them; #4771.)
            if (__DEV__ && before && (next.layers && differ(next.layers, before.layers) || next.sources && differ(next.sources, before.sources))) {
                const now = map.styleNow ? map.styleNow() : map.getStyle() as ReturnType<NonNullable<Map['styleNow']>>, added = new Set((next.layers ?? []).map((l: {id: string}) => l?.id));
                check(4, {sources: now?.sources, layers: [...now?.layers.filter((l: {id: string}) => !added.has(l.id)) ?? [], ...baseLayers.filter(l => added.has(l.id))]}, {sources: next.sources, layers: next.layers});
            }
            for (const id of madeData) if (!Object.hasOwn(next.data ?? {}, id)) { madeData.delete(id); sent.delete(id); dropSource(id); }
        }
        // (A font of a name that is new or changed is loaded; the new style of a restyle has the fonts already. A font
        // that is removed stays with the browser, and the labels keep it until the page is loaded again.)
        if (styled && !restyled && differ(next.fonts, before?.fonts)) {
            const changed: FontFaces = {};
            for (const name in next.fonts) if (differ(next.fonts[name], before?.fonts?.[name])) changed[name] = next.fonts[name];
            map.addFonts(absolute(changed));
        }
        // (Before the view: a view past the antimeridian is constrained by the new setting.)
        if ((next.renderWorldCopies ?? true) !== (before?.renderWorldCopies ?? true) && before) { map.setRenderWorldCopies(next.renderWorldCopies ?? true); map.jumpTo({}); }
        if (next.view && before && next.view !== before.view) {
            const {view} = next, known = same(view, before.view);
            if (!relayed(view, (view.center as Marked)?.[MARK])) {
                const late = marks ? -1 : reported.findIndex((v, i) => i >= reported.length - run && same(view, v));
                // (A render can pass the view of the application again: only `bounds` shows that it is from a report.)
                if (late >= 0 && (echoes || !known || 'bounds' in view)) { echoes = true; run = reported.length - 1 - late; }
                // An echo is not applied: a view that the map waits for, a view of the map during a movement, or the object that the map
                // reported. Another earlier view is a new value (#5091).
                if (!known && late < 0) {
                    const {moving, view: at} = state.get();
                    // (No mark has come back, and this view has the `bounds` of a report or echoes have come: the application gives back deep copies. An earlier view does not move its map, or two maps would pull each other without end.)
                    if (!(moving || ours.has(view) || !marks && (echoes || 'bounds' in view)) || !reported.some(v => same(view, v))) { wanted = view; wantedBy = new Set(); follows = []; map.jumpTo(view); }
                    else if (__DEV__ && (marks || !moving) && !same(view, at)) check(1190);
                }
            }
        }
        if ((next.loadingGrid ?? true) !== (before?.loadingGrid ?? true) && before) map.setLoadingGrid(next.loadingGrid ?? true);
        if ((next.scaleFactor ?? 1) !== (before?.scaleFactor ?? 1) && before) map.setScaleFactor(next.scaleFactor ?? 1);
        if ((next.pixelRatio ?? 0) !== (before?.pixelRatio ?? 0) && before) map.setPixelRatio(next.pixelRatio);
        if (next.minZoom !== before?.minZoom && before) map.setMinZoom(next.minZoom);
        if (next.maxZoom !== before?.maxZoom && before) map.setMaxZoom(next.maxZoom);
        if (next.maxPitch !== before?.maxPitch && before) map.setMaxPitch(next.maxPitch);
        if ((next.centerElevation ?? null) !== (before?.centerElevation ?? null)) map._onward(() => map.setCenterElevation(next.centerElevation ?? null));
        if (differ(next.maxBounds, before?.maxBounds)) map.setMaxBounds(next.maxBounds as LngLatBoundsInput | null | undefined);
        if (differ(next.padding ?? 0, before?.padding ?? 0)) {
            // (Each side: a map with `plugins` is a map of the compat entry, whose `jumpTo` keeps a side that is left out, #5483.)
            const [top, right, bottom, left] = sides(next.padding ?? 0);
            map._onward(() => map.jumpTo({padding: {top, right, bottom, left}}));
        }
        // (Before the style is there, the style gets the projection of the description when it comes: see `restyle`.)
        // (The map keeps these values across a new style; only the names whose values changed are set.)
        forced = next.globalState?.['color-scheme'] != null;
        if (forced) schemeSent = undefined;
        for (const name of new Set([...Object.keys(next.globalState ?? {}), ...Object.keys(before?.globalState ?? {})])) {
            const value = next.globalState?.[name] ?? (name === 'color-scheme' ? (schemeSent = state.get().colorScheme) : undefined);
            if (differ(value, before?.globalState?.[name])) map.setGlobalStateProperty(name, value == null ? null : copy(value));
        }
        if (before && styled && !restyled && differ(next.projection, before.projection)) map.setProjection(next.projection ? copy(next.projection) : styleProjection);
        // (A new `locale` adds every control again: some controls set their texts only when they are added.)
        const relabel = differ(next.locale, before?.locale);
        if (relabel && before) { map.fire('_locale'); nameCanvas(next.locale); }
        if (next.controls !== before?.controls || relabel) {
            // (An item with no string "key" is not from a function such as navigation(): the map leaves it out, as the first view of the server does; E3241.)
            const items = (next.controls ?? []).filter(c => typeof c?.key === 'string' || (console.warn('[map-jr-gl] E3280 controls: an item has no "key", so the map leaves it out. Build each item with a function such as navigation() or custom().'), false));
            // (A control whose `position` changed is added again in its new corner; #1237. Of two items with one key, the
            // first wins, as below: the list is reversed so that the first sets the position; #1662.)
            const wanted = new globalThis.Map(relabel ? [] : items.map(c => [c.key, c.position] as const).reverse());
            for (const [key, c] of controls) if (!wanted.has(key) || wanted.get(key) !== placed.get(key)) { map.removeControl(c as any); controls.delete(key); placed.delete(key); }
            for (const c of items) if (controls.has(c.key)) (controls.get(c.key) as any).update?.(c.options); else { const made = c.create(() => host); controls.set(c.key, made); placed.set(c.key, c.position); map.addControl(made, c.position); }
        }
        if (next.plugins !== before?.plugins) {
            const items = (next.plugins ?? []).filter(p => p?.add), keys = new Set(items.map(p => p.key));
            if (items.length && !make) check(267);
            for (const [key, off] of plugins) if (!keys.has(key)) { plugins.delete(key); off(); }
            if (make) for (const p of items) if (!plugins.has(p.key)) plugins.set(p.key, p.add(map));
        }
        transformLast = next.transformRequest;
        if (before && !next.transformRequest !== !before.transformRequest) map.setTransformRequest(next.transformRequest ? transform : null);
        if (next.cursor !== before?.cursor) map.setCursor(next.cursor ?? '');
        wantedImages = next.images;
        if (next.images !== before?.images) putImages();
        if (before && gestureKey(next.interactive) !== gestureKey(before.interactive)) interact(next.interactive);
        if (!next.cooperativeGestures !== !before?.cooperativeGestures) cooperate(!!next.cooperativeGestures);
        if (next.colorScheme !== before?.colorScheme || next.darkModeSelector !== before?.darkModeSelector || !before) scheme(next);
        if (differ(next.interactiveLayers, before?.interactiveLayers) || !next.hoverState !== !before?.hoverState) hover();
        syncDrag(next);
        // The animations (#1870). A source that gets or loses the option `live` gets its data again by the other way.
        if (differ(next.animations ?? [], before?.animations ?? [])) map._animations(copy(next.animations ?? []));
        let retrail = false;
        for (const id of new Set([...Object.keys(next.sources ?? {}), ...Object.keys(before?.sources ?? {})])) {
            // (A new `trail` takes effect with the positions that the map has: the data goes again, #4361.)
            if (before && liveOf(next, id) && liveOf(before, id) && liveOf(next, id)!.trail?.positions !== liveOf(before, id)!.trail?.positions) { sent.delete(id); retrail = true; }
            if (!before || !liveOf(next, id) === !liveOf(before, id)) continue;
            sent.delete(id);
            if (liveOf(before, id)) map._live(id, null);
            else (map.getSource(id) as {setData?: (data: unknown) => void} | undefined)?.setData?.({type: 'FeatureCollection', features: []});
        }
        if (differ(next.follow, before?.follow)) {
            own = true;
            const f = next.follow, {source, id, center: _c, bounds: _b, fitPadding: _p, fitMaxZoom: _m, ...move} = (f ?? {}) as FollowInput & MoveToOptions;
            // (The options of `moveTo`: the camera starts toward the place of the last data of the point, and the engine aims
            // at the point where it is drawn in each frame; #4586. The animation goes first: an engine in a worker can draw a
            // frame between two commands, and the follow alone would put the center on the point in that frame. A jump has no
            // center: a jump to a center ends a follow, and the follow puts the center on the point.)
            if (f && Object.keys(move).length) { map._chase = [source, id]; moveTo({...move, center: move.duration || move.fly ? map._livePlace(source, id) : undefined}, 'follow'); map._chase = undefined; }
            map._follow(f ? {source, id} : null, before?.follow ? {source: before.follow.source, id: before.follow.id} : undefined);
            own = false;
        }
        check(2, next, before);
        now = next;
        if ((next.data !== before?.data || retrail) && !restyled) giveData();
        busy();
    };
    const destroy = () => { if (!alive) return; unearly(); alive = false; cancelAnimationFrame(drag?.frame!); cooperate(false); box.removeEventListener('keydown', input, true); box.removeEventListener('pointerdown', input, true); dark?.removeEventListener('change', paint); watcher?.disconnect(); for (const off of plugins.values()) off(); plugins.clear(); map.remove(); box.classList.remove('map-jr-glass', 'map-jr-dark'); for (const drop of waiting) drop(); waiting.clear(); }
    // (A plugin that throws in its first description: the map is removed, with its canvas, classes and workers, before the error goes on.)
    try { apply(spec); } catch (error) { destroy(); throw error; }

    /** The camera of a view of `moveTo` or `preload`: a fit of `bounds` gives its center and zoom. */
    function aim({bounds, fitPadding, fitMaxZoom, ...view}: InitialView, name: string): ViewInput {
        // (`fitPadding` is space for this one fit; the padding of the map belongs to the description.)
        // (The old names of the two options of a fit are left out, so that `padding` does not reach the camera; #1147.)
        if ('padding' in view || 'maxZoom' in view) { check(1147, name + '()', view); const {padding: _p, maxZoom: _m, ...rest} = view as MoveToOptions & {padding?: unknown; maxZoom?: unknown}; view = rest; }
        if (bounds) { const fit = map.cameraForBounds(bounds as LngLatBoundsInput, {padding: fitPadding, maxZoom: fitMaxZoom, bearing: view.bearing}); view = {bearing: fit.bearing, ...view, center: [fit.center.lng, fit.center.lat], zoom: fit.zoom}; }
        else if (fitPadding !== undefined || fitMaxZoom !== undefined) check(7);
        return view;
    }
    // (A declaration, so that the first `apply` can call it for `follow`.)
    function moveTo({duration, fly, preload, ...target}: MoveToOptions, name = 'moveTo') {
        const view = aim(target, name);
        check(4114, name + '()', preload);
        if (target.easing) check(65321, target.easing);
        // (A jump with `preload` is an ease of 1 ms, which the engine holds until the tiles arrive; see `easeTo` of map.ts.)
        map.preloadMs = preload === true ? 1000 : typeof preload === 'number' && preload > 0 ? preload : undefined;
        const call = name !== 'follow';
        map._tell = call;
        if (fly) map.flyTo({...view, duration, ...(fly === true ? {} : fly)}); else if (duration || map.preloadMs) map.easeTo({...view, duration: duration || 0}); else map.jumpTo(view);
        map._tell = false;
        if (map.animating()) justEnded = undefined; // (the end of the move before)
        if (call) map._ends(() => aim(target, name));
        // (An animation is sent: the state says `moving` now, and not at the report of the engine, which can be late.)
        // (A jump, or an ease that reduced motion made a jump, is sent too: the state says `idle: false` from the call until the engine reports `idle`, #4538.)
        if (!map.animating()) { unearly(); if (alive && state.get().idle) state.set({idle: false}); } else if (!map.isMoving()) { early = true; state.set({moving: true, idle: false}); }
    }
    const isPosition = (at: FeaturePlace): at is [number, number] => typeof (at as number[])[0] === 'number';
    /** Rejects with the message of the mistake `code`, or with `short` when the checks do not load. */
    const reject = (code: number, a: string, short: string) => checks().then(m => m.mistake(code, a), () => '[map-jr-gl] E' + code + ' ' + short).then(text => { throw withCode(new Error(text)); });
    const queryFeatures = (at?: FeaturePlace | FeatureOptions, o: FeatureOptions = {}): Promise<RenderedFeature[]> => {
        if (isOptions(at)) { o = at as FeatureOptions; at = undefined; }
        check(3, at, o);
        if (at && !Array.isArray(at) && typeof (at as {x: number}).x !== 'number') return reject(9, JSON.stringify(at), 'queryFeatures(): the place is not {x, y} or [lng, lat].');
        return map.queryFeatures(at as FeaturePlace | undefined, o);
    };
    const querySource = (id: string, at?: FeaturePlace | SourceOptions, o: SourceOptions = {}): Promise<QueriedFeature[]> => {
        // E10: The first argument of `querySource()` is the id of a source of the style, as a string. The call does not throw: the
        // returned promise rejects with this error, so a call without `await` or `.catch()` shows it as an unhandled rejection.
        if (typeof id !== 'string') return reject(10, JSON.stringify(id) ?? String(id), 'querySource(): the first argument is not the id of a source.');
        if (isOptions(at)) { o = at as SourceOptions; at = undefined; }
        check(6, at, {...o, id});
        return map.querySource(id, at as FeaturePlace | undefined, o);
    };
    /** Reads the forms of `watchFeatures` and `watchSource`: `(listener)`, `(options, listener)` and `(at, options, listener)`. */
    const watchArgs = (method: string, args: unknown[]): [FeaturePlace | undefined, any, (features: any[]) => void] => {
        const listener = args[args.length - 1];
        if (typeof listener !== 'function' || args.length > 3) {
            // E4345: The last argument is the listener. The call does not throw: the map fires an "error" event, and the call returns a function that does nothing.
            reject(4345, method, `${method}(): the last argument is not a function.`).catch(error => { if (alive) map.fire('error', {error}); });
            return [undefined, {}, () => {}];
        }
        if (args.length === 1) return [undefined, {}, listener as any];
        if (args.length === 2) return isOptions(args[0]) || args[0] == null ? [undefined, args[0] ?? {}, listener as any] : [args[0] as FeaturePlace, {}, listener as any];
        return [args[0] as FeaturePlace | undefined, args[1] ?? {}, listener as any];
    };
    /** Runs `ask` now and after each change that can change its answer, and gives each new answer to `listener`. */
    const watch = <T extends {layer?: unknown; source: string; id?: unknown; properties: unknown}>(at: FeaturePlace | undefined, source: string | undefined, ask: () => Promise<T[]>, listener: (features: T[]) => void) => {
        // A watch of a source also calls the listener when `loaded` of the source changes, so that an empty result that is final is told.
        // One question at a time. An event during a question asks again after it.
        let last: string | undefined, busy = false, again = false, stopped = false;
        const run = () => {
            if (busy) { again = true; return; }
            busy = true;
            const loaded = source === undefined ? '' : String(state.get().sources[source]?.loaded);
            ask().then(found => {
                const text = loaded + JSON.stringify(found.map(f => [(f.layer as {id?: string})?.id ?? f.layer, f.source, f.id, f.properties]));
                if (alive && !stopped && text !== last) { last = text; listener(found); }
            }, e => {
                // (A query of a removed map or of a lost context has no answer and is asked again later. Any other
                // rejection is a mistake of the caller: it is an error of the map, once until the answer changes. The code E10022 is
                // the one of "The query has no answer", which the production files keep without the text; #2148.)
                const text = 'e' + (e as Error)?.message;
                if (alive && !stopped && text !== last && !text.includes('] E10022 ')) { last = text; map.fire('error', {error: e}); }
            }).finally(() => { busy = false; if (again && !stopped) { again = false; run(); } });
        };
        const data = (e: any) => { if (!source || !e.sourceId || e.sourceId === source) run(); };
        const moved = () => { if (!at || !isPosition(at)) run(); };
        map.on('sourcedata', data); map.on('idle', run); map.on('moveend', moved);
        const unload = source === undefined ? () => {} : state.subscribe(s => s.sources[source]?.loaded, run);
        run();
        return () => { stopped = true; unload(); map.off('sourcedata', data); map.off('idle', run); map.off('moveend', moved); };
    };
    // (The cluster methods of the core source, with a message that names the method of the map (`MapInstance`).)
    const cluster = (name: string, id: string, run: (source: any) => Promise<any>) => Promise.resolve().then(() => {
        const source = map.getSource(id) as any;
        if (!source?.getClusterLeaves) throw new Error(`E217 "${id}" is not a GeoJSON source of the style.`);
        return run(source);
    }).catch(e => { throw withCode(new Error(`[map-jr-gl] ${name}(): ${(e as Error)?.message?.replace(/^\[map-jr-gl\] /, '')}`)); });
    // An event of the core map as the `MapInstance` gives it: positions as `[lng, lat]`, and the `MapInstance` as `target`. The
    // descriptors are copied, so that `preventDefault()` and the getter `defaultPrevented` still act on the event of the map.
    const pair = (p: {lng: number; lat: number}): [number, number] => [p.lng, p.lat];
    const hostEvent = (e: any) => {
        const out = Object.defineProperties({} as any, Object.getOwnPropertyDescriptors(e));
        out.target = host;
        if (e.type === 'error') out.error = asError(e.error); // (a function of the page, such as `transformRequest`, can throw any value)
        if (e.lngLat) out.lngLat = pair(e.lngLat);
        if (e.lngLats) out.lngLats = e.lngLats.map(pair);
        if (e.boxZoomBounds) out.boxZoomBounds = e.boxZoomBounds.toArray();
        return out;
    };

    // (`_map`, the core map, is private: it is not in the type `MapInstance`, and the tests and the library read it.)
    const host: MapInstance & {readonly _map: Map} = {
        update(next) {
            complete(next, 'update', `update() takes the complete description, not only the changed fields. Write map.patch({${Object.keys(next ?? {})[0] ?? 'field'}: …}) to change only some fields.`);
            // (A description that a framework passes again is the same object by design, so only `createMap()` is checked, #1144.)
            if (__DEV__ && next === now && name === 'createMap()') check(1144);
            if (alive) apply(next, now);
        },
        patch(part) {
            const next: any = {...now, ...part};
            for (const k in part) if ((part as any)[k] === undefined) delete next[k];
            // (`data` is merged by key, and a key that is `null` is removed, #1160. A spread keeps a key such as "__proto__", #3577.)
            if (part.data && typeof part.data === 'object') {
                next.data = {...now.data, ...part.data};
                for (const id in part.data) if (part.data[id] == null) delete next.data[id];
            }
            // (`images` is merged by key in the same way, #1196.)
            if (part.images && typeof part.images === 'object') {
                next.images = {...now.images, ...part.images};
                for (const id in part.images) if (part.images[id] == null) delete next.images[id];
            }
            complete(next, 'patch', 'Do not set "style" to undefined.');
            if (alive) apply(next, now);
        },
        get description() { return now; },
        getResolvedDescription: () => ({...now, style: map.getStyle() as StyleSpecification ?? now.style, globalState: copy(map.getGlobalState())}),
        destroy,
        state,
        queryFeatures,
        setFeatureState(target, value) { if (alive) { map.setFeatureState(target, value); busy(); } },
        removeFeatureState(target, key) { if (alive) { map.removeFeatureState(target, key); busy(); } },
        clusterExpansionZoom: (id, clusterId) => cluster('clusterExpansionZoom', id, s => s.getClusterExpansionZoom(clusterId)),
        clusterChildren: (id, clusterId) => cluster('clusterChildren', id, s => s.getClusterChildren(clusterId)),
        clusterLeaves: (id, clusterId, options) => cluster('clusterLeaves', id, s => {
            if (typeof options !== 'object' && options !== undefined) throw new Error(`E503 the third argument is ${options}. Pass {limit, offset}, for example clusterLeaves(sourceId, clusterId, {limit: 50, offset: 100}).`);
            return s.getClusterLeaves(clusterId, options?.limit, options?.offset);
        }),
        querySource,
        watchFeatures: (...args: unknown[]) => {
            const [at, o, listener] = watchArgs('watchFeatures', args);
            return watch(at, undefined, () => queryFeatures(at, o), listener);
        },
        watchSource: (id: string, ...args: unknown[]) => {
            const [at, o, listener] = watchArgs('watchSource', args);
            return watch(at, id, () => querySource(id, at, o), listener);
        },
        queryElevation: ((at: any, options: any = {}) => {
            // A `LineString` or a list of positions goes to the standalone `queryElevation` with the source of the style (#4438).
            if (!(at?.type === 'LineString' || Array.isArray(at) && typeof at[0] !== 'number')) return map.queryElevation(at, options);
            return (async () => {
                const ac = new AbortController(), stop = () => ac.abort(new Error('[map-jr-gl] E24438 queryElevation(): the map was removed before the heights were read.')), forward = () => ac.abort(options.signal.reason);
                waiting.add(stop);
                options.signal?.aborted ? forward() : options.signal?.addEventListener('abort', forward, {once: true});
                try {
                    if (!map.getStyle()) {
                        const failed = () => new Error('[map-jr-gl] E34438 queryElevation(): the style did not load, so the map has no "raster-dem" source to read. Fix the style, and call queryElevation() again.');
                        if (map.styleFailed) throw failed();
                        await new Promise<void>((resolve, reject) => {
                            const done = () => { map.off('style.load', ok); map.off('error', bad); waiting.delete(drop); }, ok = () => { done(); resolve(); }, bad = () => { if (map.styleFailed) { done(); reject(failed()); } };
                            const drop = () => { stop(); done(); reject(ac.signal.reason); };
                            waiting.add(drop); map.on('style.load', ok); map.on('error', bad);
                        });
                        if (!alive) throw ac.signal.reason;
                    }
                    const {source, signal, ...rest} = options;
                    const dem = Object.entries<any>(map.getStyle()?.sources ?? {}).find(([id, s]) => s.type === 'raster-dem' && (source === undefined || source === id));
                    if (!dem) throw new Error(source === undefined
                        ? '[map-jr-gl] E14438 queryElevation(): the style has no "raster-dem" source. Add a source of type "raster-dem" to the style.'
                        : `[map-jr-gl] E4438 queryElevation(): the style has no "raster-dem" source "${source}". Name a source of type "raster-dem".`);
                    // (A relative `url` or `tiles` is joined to the same base as for the map, see `baseOf`.)
                    const base = map.sourceBase(dem[0]);
                    const tile = (u: string) => { const a = joinURL(u, base); return a === u ? u : decodeURI(a); };
                    const given = {...dem[1], ...dem[1].url && {url: joinURL(dem[1].url, base)}, ...Array.isArray(dem[1].tiles) && {tiles: dem[1].tiles.map((u: unknown) => typeof u === 'string' ? tile(u) : u)}};
                    const found = await elevationOf(given, at, {...rest, signal: ac.signal, transformRequest: transform});
                    if (!alive) throw ac.signal.reason;
                    return found;
                } finally { waiting.delete(stop); options.signal?.removeEventListener('abort', forward); }
            })();
        }) as MapInstance['queryElevation'],
        toBlob: (type, quality) => map.toBlob(type, quality),
        // (The strings of the attribution control, #5358: the credits come from other parties, and only their text and links are given.)
        getAttributions: () => shownCredits(map, spec.attribution || undefined).map(html => { const el = document.createElement('p'); sanitizeAttribution(html, el); return el.innerHTML; }).filter(Boolean),
        moveTo,
        fitBounds: (bounds, o = {}) => moveTo({...o, bounds}, 'fitBounds'),
        preload: (view, o = {}) => map.preloadView(aim(view, 'preload'), o.timeout ?? 5000),
        project: lngLat => map.project(lngLat),
        unproject: point => { const p = map.unproject(point); return [p.lng, p.lat]; },
        // (`into`: see `Overlay`. Only the elements of element-overlays.ts give it.)
        overlay(element, o, into?: Node) {
            if (into) map._styles(into.getRootNode() as ShadowRoot);
            check(1647, 'overlay()', o);
            let now = o;
            // (An overlay on a live point, #5352: the engine reports the place that each frame draws, and before the first report it is that of the
            // last data. `at` is the last place, or nothing while the data does not have the point: the element is then not on the page.)
            let at: Position | null | undefined, unpin: (() => void) | undefined;
            const live = () => { const p = now.lngLat; return p && 'source' in p ? p : undefined; };
            const pin = () => {
                unpin?.();
                const p = live();
                at = p && map._livePlace(p.source, p.id);
                unpin = p && map._pin(p.source, p.id, place => { at = place; if (made) put(made); });
            };
            const put = <T extends Marker | Popup>(m: T): T => { if (live() && !at) m._hide(); else m.setLngLat(live() ? at! : now.lngLat as Position); return m; };
            const make = () => {
                if (!now.popup) {
                    const m = new Marker({element, anchor: now.anchor, offset: Array.isArray(now.offset) ? now.offset : undefined, draggable: now.draggable && !live(), opacityWhenCovered: now.occludedOpacity});
                    m.into = into;
                    put(m).addTo(map);
                    // (The callbacks of the latest options run, so that a framework can pass a new function each render.)
                    const where = (): [number, number] => { const p = m.getLngLat(); return [p.lng, p.lat]; };
                    m.on('dragstart', () => now.onDragStart?.(where())); m.on('drag', () => now.onDrag?.(where())); m.on('dragend', () => now.onDragEnd?.(where()));
                    return m;
                }
                const p = new GlassPopup({anchor: now.anchor, offset: now.offset, closeButton: now.closeButton ?? !!now.onClose, closeOnClick: !!now.closeOnClick});
                p.into = into;
                put(p).setDOMContent(element).addTo(map);
                // (`destroy()` closes the popup with the map. That is not the user's close, so `onClose` does not run.)
                p.on('close', () => { if (alive && made === p) now.onClose?.(); });
                // (Escape or the button then returns the focus to the element that had it, else to the map.)
                const active = (box.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null;
                if (performance.now() - keyAt < 1000) { if (active && box.contains(active)) p.opener = active; p.focusFirst(); }
                return p;
            };
            pin();
            let made: Marker | Popup | null = make();
            const set = (next: OverlayOptions) => {
                const again = !!next.popup !== !!now.popup || next.anchor !== now.anchor || JSON.stringify(next.offset) !== JSON.stringify(now.offset) || (next.closeButton ?? !!next.onClose) !== (now.closeButton ?? !!now.onClose) || !!next.closeOnClick !== !!now.closeOnClick;
                // (Only a new position moves the element: a render during or after a drag that passes the same
                // `lngLat` again leaves it where the user put it.)
                const moved = JSON.stringify(next.lngLat) !== JSON.stringify(now.lngLat);
                now = next;
                if (!made) return;
                if (moved) pin();
                if (again) { const old = made; made = null; old.remove(); made = make(); return; }
                if (made instanceof Marker) made.setDraggable(!!next.draggable && !live()).setOpacity(undefined, next.occludedOpacity ?? 0.2);
                if (moved) put(made);
            };
            const overlay: MapOverlay = {
                update(next) { check(1647, 'update()', next); set(next); },
                // (An explicit `lngLat: undefined` keeps the position: the element cannot be placed without one.)
                patch(part) { check(1647, 'patch()', part); set({...now, ...part, lngLat: part?.lngLat ?? now.lngLat}); },
                remove() { const old = made; made = null; unpin?.(); old?.remove(); },
            };
            return overlay;
        },
        listen(type, fn: (event: any) => void) { const w = (e: any) => fn(hostEvent(e)); map.on(type, w); return () => { map.off(type, w); }; },
        once(type) {
            return new Promise<any>((resolve, reject) => {
                const removed = () => new Error(`[map-jr-gl] E484 once("${type}"): the map was removed.`);
                if (!alive) return reject(removed());
                // (A map that has not drawn its last change is not idle: that change can be new data, a feature state or a new size of the container.)
                if (type === 'idle' && state.get().idle) { map._still(true); busy(); }
                if (type === 'load' && state.get().loaded || type === 'idle' && state.get().idle && map._shows) return resolve({type, target: host});
                if (type === 'moveend' && justEnded) return resolve(hostEvent(justEnded));
                // (A hidden page draws for a call that waits for `idle`, #4915.)
                const idle = type === 'idle' ? 1 : 0;
                const fn = (event: any) => { map.off(type, fn); map._wait(-idle); waiting.delete(drop); resolve(hostEvent(event)); };
                const drop = () => { map.off(type, fn); reject(removed()); };
                waiting.add(drop); map.on(type, fn); map._wait(idle);
            });
        },
        container: map.getContainer(),
        _map: map,
    };
    return host;
}
