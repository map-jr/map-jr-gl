// Types under the names that MapLibre GL JS uses, for TypeScript code that was written for MapLibre.
// This file has types only, so it adds nothing to the built files.
import type {Map} from './compat-map.ts';
import type {InteractionHandler, TouchZoomRotateHandler as CoreTouchZoomRotateHandler, Map as CoreMap, MapEvent as CoreMapEvent, MapOptions as CoreMapOptions, RenderedFeature, RenderedQueryOptions, PaddingInput, RequestTransform, GeoJSONDiff} from '../page/map.ts';
import type {CameraOptions as CoreCameraOptions} from '../engine/engine.ts';
import type {CameraInput, FlyOptions} from '../page/map.ts';
import type {Control} from '../controls/controls.ts';
import type {LngLat, LngLatBounds, LngLatBoundsInput} from '../geo/lnglat.ts';
import type {LngLatLike} from '../geo/geo.ts';
import type {AttributionControl} from '../controls/controls.ts';
import type {NavigationControl, ScaleControl, FullscreenControl, GeolocateControl, ScaleUnit} from '../controls/controls-more.ts';
import type {Anchor} from '../style/markers.ts';
import type {PopupOffset} from '../page/overlays.ts';
import type {GeoJSON} from '../page/host.ts';
import type {ProtocolFunction} from '../page/protocols.ts';
import type * as S from '../style/style-types.ts';
import type {FullscreenControl as CompatFullscreenControl, Marker, Popup} from '../maplibre-compat.ts';

/** An event of the map. Its `target` is the map of this entry. */
export type MapEvent = CoreMapEvent & {target: Map};
/** The base of each map event. `originalEvent` is the DOM event that caused it, if there is one. */
export type MapLibreEvent<T = unknown> = MapEvent & {originalEvent?: T};
type Pointed<T> = MapEvent & {point: {x: number; y: number}; lngLat: LngLat; originalEvent: T; preventDefault(): void; readonly defaultPrevented: boolean};
/** A GeoJSON geometry. Narrow it by `type` before you read `coordinates` or `geometries`, as with the types of MapLibre GL JS. The geometry of a queried feature is never a `GeometryCollection` in this library. */
export type Geometry =
    | {type: 'Point'; coordinates: number[]} | {type: 'MultiPoint'; coordinates: number[][]}
    | {type: 'LineString'; coordinates: number[][]} | {type: 'MultiLineString'; coordinates: number[][][]}
    | {type: 'Polygon'; coordinates: number[][][]} | {type: 'MultiPolygon'; coordinates: number[][][][]}
    | {type: 'GeometryCollection'; geometries: Geometry[]};
/** The handler `map.scrollZoom`. */
export interface ScrollZoomHandler extends InteractionHandler {
    /** Sets how much a trackpad zooms for each pixel of its scroll (default 1/100). */
    setZoomRate(zoomRate: number): void;
    /** Sets how much a mouse wheel zooms for each pixel of its scroll (default 1/450). */
    setWheelZoomRate(wheelZoomRate: number): void;
}
/** The handler `map.touchZoomRotate`. */
export interface TouchZoomRotateHandler extends CoreTouchZoomRotateHandler {
    /** Sets how fast a pinch zooms (default 1). */
    setZoomRate(zoomRate?: number): void;
    /** Sets the zoom levels that a pinch must make before the zoom starts (default 0.1). */
    setZoomThreshold(zoomThreshold?: number): void;
}
/** A feature from `querySourceFeatures`. It has no style layer. */
export type GeoJSONFeature = Omit<RenderedFeature, 'geometry' | 'properties' | 'layer'> & {geometry: Geometry; properties: Record<string, any>; /** Returns the feature as a plain object. */ toJSON(): Record<string, any>};
/** A feature from `queryRenderedFeatures` or from an event of one layer, with the style layer that draws it. */
export type MapGeoJSONFeature = GeoJSONFeature & {layer: {id: string; type: string; source?: string; 'source-layer'?: string; minzoom?: number; maxzoom?: number; filter?: any; paint: Record<string, any>; layout: Record<string, any>; metadata?: unknown}};
export type MapMouseEvent = Pointed<MouseEvent>;
export type MapLayerMouseEvent = MapMouseEvent & {features?: MapGeoJSONFeature[]};
export type MapTouchEvent = Pointed<TouchEvent> & {points: {x: number; y: number}[]; lngLats: LngLat[]};
export type MapLayerTouchEvent = MapTouchEvent & {features?: MapGeoJSONFeature[]};
export type MapWheelEvent = MapEvent & {originalEvent: WheelEvent; preventDefault(): void; readonly defaultPrevented: boolean};
export type MapBoxZoomEvent = MapEvent & {originalEvent: MouseEvent; boxZoomBounds?: LngLatBounds};
export type MapLibreZoomEvent = MapBoxZoomEvent;
export type MapMovementEvent = MapLibreEvent<MouseEvent | TouchEvent | WheelEvent | undefined>;
export type MapDataEvent = MapEvent & {dataType: 'source' | 'style'};
export type MapSourceDataEvent = MapDataEvent & {dataType: 'source'; sourceId: string; isSourceLoaded: boolean; sourceDataType?: MapSourceDataType};
/** What an event of the data of a source has in `sourceDataType`. */
export type MapSourceDataType = 'metadata' | 'content' | 'visibility' | 'idle';
export type MapStyleDataEvent = MapDataEvent & {dataType: 'style'};
export type MapStyleImageMissingEvent = MapEvent & {id: string};
export type MapContextEvent = MapEvent & {originalEvent?: WebGLContextEvent};
export type ErrorEvent = MapEvent & {error: Error};
type Each<K extends string, E> = {[P in K]: E};
/** The event that a listener of `map.on(type, listener)` gets, by the name of the event. */
export type MapEventType =
    Each<'click' | 'dblclick' | 'contextmenu' | 'mousedown' | 'mouseup' | 'mousemove' | 'mouseover' | 'mouseout' | 'mouseenter' | 'mouseleave', MapMouseEvent>
    & Each<'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', MapTouchEvent>
    & Each<'wheel', MapWheelEvent>
    & Each<'movestart' | 'move' | 'moveend' | 'zoomstart' | 'zoom' | 'zoomend' | 'rotatestart' | 'rotate' | 'rotateend' | 'pitchstart' | 'pitch' | 'pitchend' | 'dragstart' | 'drag' | 'dragend', MapMovementEvent>
    & Each<'boxzoomstart' | 'boxzoomend' | 'boxzoomcancel', MapBoxZoomEvent>
    & Each<'load' | 'idle' | 'render' | 'resize' | 'remove' | 'style.load', MapLibreEvent>
    & Each<'webglcontextlost' | 'webglcontextrestored', MapContextEvent>
    & Each<'data' | 'dataloading', MapDataEvent>
    & Each<'sourcedata' | 'sourcedataloading', MapSourceDataEvent>
    & Each<'styledata' | 'styledataloading', MapStyleDataEvent>
    & {styleimagemissing: MapStyleImageMissingEvent; terrain: MapEvent & {terrain: TerrainSpecification | null}; projectiontransition: MapProjectionEvent; error: ErrorEvent};
/** The event of `projectiontransition`: `newProjection` is `mercator`, `globe` or `vertical-perspective`, as in MapLibre GL JS. */
export type MapProjectionEvent = MapEvent & {newProjection: string};
/** The event that a listener of `map.on(type, layerId, listener)` gets. The library fires these names for a layer. */
export type MapLayerEventType = Each<'click' | 'dblclick' | 'contextmenu' | 'mousedown' | 'mouseup' | 'mousemove' | 'mouseenter' | 'mouseleave', MapLayerMouseEvent> & Each<'touchstart' | 'touchend', MapLayerTouchEvent>;

/**
 * The options of `new Map(options)`. The options of MapLibre GL JS that are listed here and not in the main API are
 * accepted with no effect (see docs/migrate/maplibre-differences.md).
 */
export type MapOptions = Omit<CoreMapOptions, 'dragPan' | 'dragRotate' | 'padding'> & {
    /** `true`: the map throws an error for an option or a method of MapLibre GL JS that has no effect here. The default is `false`. */
    strict?: boolean;
    /** Not an option of MapLibre GL JS, and the constructor does not read it: call `setPadding` or `jumpTo({padding})` after the map exists. */
    padding?: never;
    /** Whether a drag pans the map. An object is accepted as `true` and warns once: its options have no effect. */
    dragPan?: boolean | DragPanOptions;
    /** Whether a drag with the right mouse button turns and tilts the map. An object is accepted as `true` and warns once: its options have no effect. */
    dragRotate?: boolean | DragRotateOptions;
    /** No effect: a value other than the default 0.8 warns once. */
    rotateSpeed?: number;
    /** No effect: a value other than the default -0.5 warns once. */
    pitchSpeed?: number;
    /** No effect: `false` warns once. */
    aroundCenter?: boolean;
    /** In the development build, `false` turns off the check of the style; the default is `true`. The production build checks no style. `validate` of `setStyle` wins for that style. */
    validateStyle?: boolean;
    /** The angle in degrees from north within which `snapToNorth` and the end of a gesture turn the map north. The default is 7, and 0 turns the snap off. */
    bearingSnap?: number;
    /** Above 0, the zoom goes in steps of this size, as with `setZoomSnap`. The default is 0. */
    zoomSnap?: number;
    /** Where the steps of `zoomSnap` start, as with `setZoomSnapOffset`. The default is 0. */
    zoomSnapOffset?: number;
    /** No effect: ideographs use the font list of the style. */
    localIdeographFontFamily?: string | false;
    /** The skirts at the edges of terrain tiles: `"auto"` (the default) hangs them a fifth of a tile at the zoom of the view, and `"none"` draws none. A number has no effect and warns. */
    terrainSkirtLength?: 'auto' | 'none' | number;
    /** No effect: labels show and hide without a fade. */
    fadeDuration?: number;
    /** No effect: a drag with the right mouse button changes the bearing and the pitch. */
    pitchWithRotate?: boolean;
    /** `true`: a drag with Ctrl and the right mouse button rolls the map (0.3 degrees for each pixel sideways) and changes the pitch. The default is `false`, and then that drag changes the bearing and the pitch, with no roll. */
    rollEnabled?: boolean;
    /** `true` (the default): labels of different sources collide with each other. With `false`, the labels of each source collide only with labels of the same source, as in MapLibre GL JS. */
    crossSourceCollisions?: boolean;
    /** `true` (the default): a tile is requested again when its `Cache-Control` or `Expires` says that it is out of date. With `false` a tile is never requested again for that reason. */
    refreshExpiredTiles?: boolean;
    /** Raster tiles are filtered anisotropically when the pitch is above this many degrees (0 to 180), as in MapLibre GL JS. The default is 20. */
    anisotropicFilterPitch?: number;
    /** The wheel zooms only with Ctrl (⌘ on a Mac), one finger scrolls the page, and a hint shows over the map, as in MapLibre GL JS. */
    cooperativeGestures?: boolean | object;
    /** The UI strings of the controls and of the hint of `cooperativeGestures`, with the keys of MapLibre GL JS (`'NavigationControl.ZoomIn'`). A key that is missing keeps the English text of this library. */
    locale?: Record<string, string>;
};
export type IControl = Control;
export type LngLatBoundsLike = LngLatBoundsInput;
export type PaddingOptions = Exclude<PaddingInput, number>;
export type RequestTransformFunction = RequestTransform;
export type RequestParameters = NonNullable<ReturnType<RequestTransform>>;
export type QueryRenderedFeaturesOptions = RenderedQueryOptions;
export type {GeoJSONDiff as GeoJSONSourceDiff} from '../page/map.ts';
export type QuerySourceFeatureOptions = {sourceLayer?: string; filter?: unknown; validate?: boolean};
/** `Omit` of each type of a union. */
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/**
 * What `map.addLayer` accepts: a layer of the style, or a custom layer. The `source` of a style layer can be the
 * description of a source, as in MapLibre GL JS.
 */
export type AddLayerObject = (Without<LayerSpecification, 'source'> & {source?: string | SourceSpecification}) | CustomLayerInterface | WideLayer;
/**
 * The projection of a tile or of the world for a shader, as in MapLibre GL JS. In Mercator, `clippingPlane` is
 * `[0, 0, 0, 0]`, `projectionTransition` is 0, and `fallbackMatrix` is `mainMatrix`. On the globe, `mainMatrix` maps
 * the unit sphere to clip space, `clippingPlane` is the plane of the horizon, `projectionTransition` is the globeness
 * (1 for the globe, less while it turns into Mercator), and `fallbackMatrix` is the Mercator matrix.
 */
export type ProjectionData = {
    mainMatrix: Float32Array | Float64Array; tileMercatorCoords: [number, number, number, number]; clippingPlane: [number, number, number, number];
    projectionTransition: number; fallbackMatrix: Float32Array | Float64Array; clipAntimeridian: boolean;
    /**
     * The point of the unit sphere that `mainMatrix` starts from: the sine and the cosine of its longitude,
     * tan(45° + half its latitude), and 1. All are 0 when `mainMatrix` starts from the center of the globe.
     * The uniform is `u_projection_tile_origin`.
     */
    tileOrigin: [number, number, number, number];
    /** The place of `tileOrigin` in the tile, in tile units. The uniform is `u_projection_tile_origin_position`. */
    tileOriginPosition: [number, number];
};
/** The tile of `getProjectionData`. */
export type CustomLayerProjectionDataParams = {tileID: {canonical: {x: number; y: number; z: number}; wrap?: number}; aligned?: boolean; applyTerrainMatrix?: boolean; applyGlobeMatrix?: boolean};
/**
 * What `render` and `prerender` of a custom layer get: the fields of MapLibre GL JS 6, with values that put a point on
 * the same pixel. The near and the far plane, and so the depth, differ (see docs/development/maplibre-behavior.md). The
 * matrices are `Float64Array`s.
 */
export type CustomRenderMethodInput = {
    farZ: number; nearZ: number; /** The vertical field of view in radians. */ fov: number;
    /** From world pixels (x and y from 0 to the size of the world) and meters (z) to clip space. */
    modelViewProjectionMatrix: Float64Array;
    /** From view space to clip space. */
    projectionMatrix: Float64Array;
    shaderData: {variantName: string; vertexShaderPrelude: string; define: string};
    /** `mainMatrix` maps a `MercatorCoordinate` (x, y and z) to clip space. */
    defaultProjectionData: ProjectionData;
    /** The projection of one tile: `mainMatrix` maps tile units (0 to 8192) to clip space. */
    getProjectionData(params: CustomLayerProjectionDataParams): ProjectionData;
    /**
     * Only in `prerender` with 3D terrain: draws the heights of the ground tiles of the frame into `target.texture`,
     * which a framebuffer must be able to draw into (`RGBA32F` with `EXT_color_buffer_float`). Red is the height in
     * meters with the exaggeration, alpha is 1 where the ground has heights, and the first row is the south edge.
     */
    renderTerrainHeightMap?: (target: TerrainHeightMapTarget) => void;
};
/** The texture of `renderTerrainHeightMap` and its area: `[minX, minY, maxX, maxY]` in `MercatorCoordinate` units, with x counting world copies. */
export type TerrainHeightMapTarget = {texture: WebGLTexture; width: number; height: number; bounds: [number, number, number, number]};
export type CustomRenderMethod = (gl: WebGL2RenderingContext, options: CustomRenderMethodInput) => void;
/** What `renderToTerrainTile` of a custom layer gets: the ground tile, and the size of its picture in pixels. */
export type CustomTerrainRenderInput = {tileID: {canonical: {x: number; y: number; z: number}; wrap: number}; width: number; height: number};
/**
 * A layer that draws with WebGL into the context of the map, as in MapLibre GL JS. It needs a map made with
 * `renderer: 'main'`. See "Draw on the main thread" in docs/migrate/maplibre-differences.md.
 */
export interface CustomLayerInterface {
    id: string; type: 'custom';
    /** `'3d'` draws with the depth test and shares the depth buffer; the default is `'2d'`. */
    renderingMode?: '2d' | '3d';
    render: CustomRenderMethod;
    prerender?: CustomRenderMethod;
    /**
     * With 3D terrain, draws the layer into the picture of one ground tile instead of `render`, as in MapLibre GL JS:
     * clip space (-1, -1) is the south-west corner of the tile and (1, 1) its north-east corner. The depth and the
     * stencil test are off.
     */
    renderToTerrainTile?(gl: WebGL2RenderingContext, options: CustomTerrainRenderInput): void;
    /** A number that the layer changes when what `renderToTerrainTile` draws changes, before `map.triggerRepaint()`. */
    terrainTileRevision?: number;
    onAdd?(map: Map, gl: WebGL2RenderingContext): void;
    onRemove?(map: Map, gl: WebGL2RenderingContext): void;
}

/** The options of an animated move. `animate: false` moves the camera at once, whatever `duration` says. `essential: true` animates also when the user asked the system for less motion. */
export type AnimationOptions = {duration?: number; animate?: boolean; easing?: (t: number) => number; offset?: [number, number] | {x: number; y: number}; around?: LngLatLike; essential?: boolean};
export type JumpToOptions = Parameters<Map['jumpTo']>[0];
/** `preload` of a move, which MapLibre GL JS does not have (#4114). */
export type PreloadOption = {
    /**
     * The longest time that the camera waits at the start for the tiles of the end view, in milliseconds. `true` is 1000. A move that ends a running move or gesture does not wait.
     * @default false
     */
    preload?: number | boolean;
};
/** The options of `easeTo`. `preload` is not in MapLibre GL JS. */
export type EaseToOptions = CameraInput & AnimationOptions & PreloadOption;
export type FlyToOptions = EaseToOptions;
/**
 * The options of `map.fitBounds`, as in MapLibre GL JS: those of `flyTo`, `maxZoom`, and `linear`, which makes the fit ease as `easeTo`
 * does instead of flying. `padding` is space around the box, on top of the padding of the map.
 */
export type FitBoundsOptions = EaseToOptions & FlyOptions & {maxZoom?: number; linear?: boolean};
/** The camera of a map. `padding` is a number or an object with `top`, `right`, `bottom` and `left`, in pixels. */
export type CameraOptions = CameraInput;
/** A feature for `setFeatureState` and `getFeatureState`. Without an `id`, the methods do nothing. */
export type FeatureIdentifier = {source: string; sourceLayer?: string; id?: string | number};
export type CameraForBoundsOptions = NonNullable<Parameters<Map['cameraForBounds']>[1]>;
export type CenterZoomBearing = Pick<CoreCameraOptions, 'center' | 'zoom' | 'bearing'>;

/**
 * An expression: a list that starts with the name of an operator, for example `['get', 'name']`. TypeScript checks the
 * operator, and not the arguments. For an expression that the code builds at run time, declare the list with this type:
 * `const color: ExpressionSpecification = ['match', ['get', 'kind']]`, and then add to it with `color.push(…)`.
 */
export type ExpressionSpecification = [S.ExpressionOperator, ...unknown[]];
/** A filter: an expression, `true` or `false`, or a filter of the legacy form, such as `['!in', 'class', 'path']`. */
export type FilterSpecification = [S.ExpressionOperator | '!has' | '!in' | 'none', ...unknown[]] | boolean;
/** A function of the legacy form, for example `{stops: [[10, 1], [15, 4]]}`. */
type StyleFunction<T> = {type: 'identity'; property: string; default?: T; colorSpace?: string}
    | {type?: 'exponential' | 'interval' | 'categorical'; property?: string; base?: number; colorSpace?: string; default?: T; stops: readonly (readonly [string | number | boolean | {zoom: number; value: string | number | boolean}, T])[]};
/** A value of a style property: the value, an expression, or a function of the legacy form (`{type, stops}`). */
export type PropertyValueSpecification<T> = T | ExpressionSpecification | StyleFunction<T>;
/** An `any[]`, such as an expression of untyped code: a list with a type of its own does not fit. */
type AnyList = readonly symbol[];
/** The value of a property of a layer: as `PropertyValueSpecification`, and also an expression that is `as const` or an `any[]`. */
export type Value<T> = PropertyValueSpecification<T> | Readonly<ExpressionSpecification> | AnyList;
/** A layer of one type, with the properties of its type in `paint` and `layout`. */
type LayerOf<T extends string, P, L> = {
    id: string; type: T; 'source-layer'?: string; minzoom?: number; maxzoom?: number;
    filter?: FilterSpecification | Readonly<Exclude<FilterSpecification, boolean>> | AnyList; paint?: P; layout?: L; metadata?: unknown;
};
/** A layer that draws a source. */
type SourceLayerOf<T extends string, P, L> = LayerOf<T, P, L> & {source: string};
export type BackgroundLayerSpecification = LayerOf<'background', S.BackgroundPaint, S.BackgroundLayout>;
export type FillLayerSpecification = SourceLayerOf<'fill', S.FillPaint, S.FillLayout>;
export type FillExtrusionLayerSpecification = SourceLayerOf<'fill-extrusion', S.FillExtrusionPaint, S.FillExtrusionLayout>;
export type LineLayerSpecification = SourceLayerOf<'line', S.LinePaint, S.LineLayout>;
export type CircleLayerSpecification = SourceLayerOf<'circle', S.CirclePaint, S.CircleLayout>;
export type HeatmapLayerSpecification = SourceLayerOf<'heatmap', S.HeatmapPaint, S.HeatmapLayout>;
export type RasterLayerSpecification = SourceLayerOf<'raster', S.RasterPaint, S.RasterLayout>;
export type HillshadeLayerSpecification = SourceLayerOf<'hillshade', S.HillshadePaint, S.HillshadeLayout>;
export type ColorReliefLayerSpecification = SourceLayerOf<'color-relief', S.ColorReliefPaint, S.ColorReliefLayout>;
export type SymbolLayerSpecification = SourceLayerOf<'symbol', S.SymbolPaint, S.SymbolLayout>;
/** A layer of the style. `type` selects the properties that `paint` and `layout` can have. */
export type LayerSpecification = BackgroundLayerSpecification | FillLayerSpecification | FillExtrusionLayerSpecification | LineLayerSpecification
    | CircleLayerSpecification | HeatmapLayerSpecification | RasterLayerSpecification | HillshadeLayerSpecification | ColorReliefLayerSpecification | SymbolLayerSpecification;
/**
 * The projection of a style: `{type: 'mercator'}`, `{type: 'globe'}`, `{type: 'vertical-perspective'}`, or an expression
 * of these names (see `projection` in docs/reference/description.md for what the globe draws).
 */
export type ProjectionSpecification = {
    type?: PropertyValueSpecification<string | [string, string, number]> | {stops: readonly unknown[]};
    /**
     * For `albers` and `lambert-conformal-conic`: [longitude, latitude] of the origin, in degrees. The longitude is the
     * central meridian, where north is up. Default: [-96, 37.5] in `albers` and [0, 30] in `lambert-conformal-conic`.
     */
    center?: [number, number];
    /** For `albers` and `lambert-conformal-conic`: the two standard parallels, in degrees. Default: [29.5, 45.5] in `albers` and [30, 30] in `lambert-conformal-conic`. */
    parallels?: [number, number];
};
/** One of `T`, or a `string`: a source that is declared apart from the call has the type `string` for `type` and for each of these options. */
type Name<T extends string> = T | (string & {});
/**
 * A source of the style, with the options of every source type. TypeScript checks the names of the options and the types of
 * their values, and not whether an option belongs to the source type.
 */
export type SourceSpecification = {
    type: Name<'vector' | 'raster' | 'raster-dem' | 'geojson' | 'image' | 'video' | 'canvas' | 'contour'>;
    url?: string; tiles?: readonly string[]; bounds?: readonly number[]; minzoom?: number; maxzoom?: number; attribution?: string; volatile?: boolean;
    scheme?: Name<'xyz' | 'tms'>; tileSize?: number; encoding?: Name<'mvt' | 'mlt' | 'terrarium' | 'mapbox' | 'custom'>; promoteId?: string | Record<string, string>;
    redFactor?: number; greenFactor?: number; blueFactor?: number; baseShift?: number;
    data?: unknown; buffer?: number; tolerance?: number; filter?: unknown; lineMetrics?: boolean; generateId?: boolean; heightMode?: Name<'none' | 'ground' | 'absolute'>;
    cluster?: boolean; clusterRadius?: number; clusterMaxZoom?: number; clusterMinPoints?: number; clusterProperties?: unknown;
    urls?: readonly string[]; coordinates?: readonly (readonly number[])[]; canvas?: string | HTMLCanvasElement; animate?: boolean;
    /** For a vector source: whether the map fills the place of a tile that the server does not have with a tile of a lower zoom level. */
    sparse?: boolean;
    /** Loads the tiles of the source while its layers are hidden. */
    preload?: boolean;
    /** For a vector source: a number of its own for each shape of a feature, as the property `$seed` or the property of this name. */
    geometrySeed?: boolean | string;
    /** For a contour source: the id of the `raster-dem` source. */
    source?: string;
    /** For a contour source: the distance between two lines and between two major lines, by zoom level. */
    thresholds?: Record<string, number | readonly number[]>;
    multiplier?: number; overzoom?: number; contourLayer?: string; elevationKey?: string; levelKey?: string;
};
export type TerrainSpecification = {source: string; exaggeration?: number};
export type LightSpecification = {anchor?: PropertyValueSpecification<'map' | 'viewport'>; position?: PropertyValueSpecification<[number, number, number]>; color?: PropertyValueSpecification<string>; intensity?: PropertyValueSpecification<number>; 'ambient-color'?: PropertyValueSpecification<string>; 'ambient-intensity'?: PropertyValueSpecification<number>};
/**
 * The sky of a style: the gradient above the horizon, the fog on the ground and the atmosphere of the globe, as in the
 * style specification, and `space-color`, `star-intensity` and `milky-way-intensity` for space and the stars around the
 * globe and above the horizon of Mercator.
 */
export type SkySpecification = {
    'sky-color'?: PropertyValueSpecification<string>; 'horizon-color'?: PropertyValueSpecification<string>; 'fog-color'?: PropertyValueSpecification<string>;
    'fog-ground-blend'?: PropertyValueSpecification<number>; 'horizon-fog-blend'?: PropertyValueSpecification<number>; 'sky-horizon-blend'?: PropertyValueSpecification<number>;
    'atmosphere-blend'?: PropertyValueSpecification<number>; 'space-color'?: PropertyValueSpecification<string>; 'star-intensity'?: PropertyValueSpecification<number>;
    'milky-way-intensity'?: PropertyValueSpecification<number>;
};
/**
 * A layer whose `type` is a `string`: TypeScript gives this type to a layer that is declared apart from the call, or that is in
 * an imported JSON file, and it does not check its properties. A layer that is written in the call has properties that this
 * type does not name, so it is checked as a layer of its type.
 */
type WideLayer = {id: string; type: string};
/** The fields of `T` with the values that an imported JSON file has: a `string` in place of one of its names, and a list in place of an expression. */
type Wide<T> = {[K in keyof T]: T[K] | readonly unknown[] | {stops: unknown} | (Extract<T[K], string> extends never ? never : string)};
/**
 * A style object, as `style` of the description accepts it: a style that the code writes, whose layers and sources TypeScript
 * checks, or an imported JSON file, whose layers it does not check.
 */
export type StyleInput = {
    version: number; name?: string; sources: Record<string, SourceSpecification>; layers: (LayerSpecification | WideLayer)[];
    sprite?: string | {id: string; url: string}[]; glyphs?: string; terrain?: TerrainSpecification; light?: Wide<LightSpecification>; sky?: Wide<SkySpecification>; transition?: TransitionSpecification; projection?: Wide<ProjectionSpecification>;
    center?: readonly number[]; zoom?: number; bearing?: number; pitch?: number; metadata?: unknown; [key: string]: unknown;
};
/** The options that a source with tiles has. */
type Tiled = Pick<SourceSpecification, 'url' | 'tiles' | 'bounds' | 'minzoom' | 'maxzoom' | 'attribution' | 'volatile' | 'preload'>;
export type VectorSourceSpecification = {type: 'vector'; scheme?: 'xyz' | 'tms'; encoding?: 'mvt' | 'mlt'} & Tiled & Pick<SourceSpecification, 'promoteId' | 'sparse' | 'geometrySeed'>;
export type RasterSourceSpecification = {type: 'raster'; scheme?: 'xyz' | 'tms'} & Tiled & Pick<SourceSpecification, 'tileSize'>;
export type RasterDEMSourceSpecification = {type: 'raster-dem'; encoding?: 'terrarium' | 'mapbox' | 'custom'} & Tiled & Pick<SourceSpecification, 'tileSize' | 'redFactor' | 'greenFactor' | 'blueFactor' | 'baseShift'>;
export type GeoJSONSourceSpecification = {type: 'geojson'; data: GeoJSON | string; heightMode?: 'none' | 'ground' | 'absolute'} & Pick<SourceSpecification, 'maxzoom' | 'attribution' | 'buffer' | 'tolerance' | 'filter' | 'lineMetrics' | 'generateId' | 'promoteId' | 'cluster' | 'clusterRadius' | 'clusterMaxZoom' | 'clusterMinPoints' | 'clusterProperties' | 'preload'>;
export type ImageSourceSpecification = {type: 'image'; url?: string; coordinates: Coordinates};
export type VideoSourceSpecification = {type: 'video'; urls: string[]; coordinates: Coordinates};
export type PromoteIdSpecification = Record<string, string> | string;
export type SpriteSpecification = string | {id: string; url: string}[];
export type ColorSpecification = string;
export type VisibilitySpecification = 'visible' | 'none' | ExpressionSpecification;
/** The same type as `PropertyValueSpecification`, whose functions can also read a property of the feature. */
export type DataDrivenPropertyValueSpecification<T> = PropertyValueSpecification<T>;
/** A filter of the legacy form, such as `['==', 'class', 'path']`. */
export type LegacyFilterSpecification = ['has' | '!has', string] | ['==' | '!=' | '>' | '>=' | '<' | '<=', string, string | number | boolean]
    | ['in' | '!in', string, ...(string | number | boolean)[]] | ['all' | 'any' | 'none', ...LegacyFilterSpecification[]];
/** A value of `state` of a style, which `global-state` expressions read. */
export type SchemaSpecification = {default?: unknown};
/** The description of one property of the style specification, as the package of the specification has it. Style editors read it. */
export type StylePropertySpecification = {
    type: 'number' | 'string' | 'boolean' | 'enum' | 'color' | 'array' | 'padding' | 'numberArray' | 'colorArray' | 'variableAnchorOffsetCollection' | 'projectionDefinition';
    'property-type': 'data-driven' | 'cross-faded' | 'cross-faded-data-driven' | 'color-ramp' | 'data-constant' | 'constant';
    expression?: {interpolated: boolean; parameters: string[]}; transition: boolean; default?: unknown;
    /** For an `array`: the type of its items, and the number of them. */
    value?: 'number' | 'string'; length?: number;
    /** For an `enum`: its values. */
    values?: Record<string, {}>;
    tokens?: boolean; overridable?: boolean;
};
/** An error of the validation of a style, as the package of the specification gives it. */
export type ValidationError = {message: string; identifier: string; line: number; severity: 'error' | 'warning'};
/** The transition of a style: how long a changed paint value takes to move to its new value, and how long it waits first, in milliseconds. */
export type TransitionSpecification = {duration?: number; delay?: number};
export type StyleSpecification = {
    version: 8; name?: string; sources: Record<string, SourceSpecification>; layers: LayerSpecification[];
    sprite?: string | {id: string; url: string}[]; glyphs?: string; terrain?: TerrainSpecification; light?: LightSpecification; sky?: SkySpecification; transition?: TransitionSpecification; projection?: ProjectionSpecification;
    center?: [number, number]; zoom?: number; bearing?: number; pitch?: number; metadata?: unknown; [key: string]: unknown;
};
export type StyleSetterOptions = {validate?: boolean};
/**
 * The options of `map.setStyle`. The map always replaces the whole style, so `diff` has no effect on the result.
 * `transformStyle` gets the style before and the new style, and returns the style to use. In the development build,
 * `validate: false` skips the check of this style, and `validate: true` checks it; without `validate`, the option
 * `validateStyle` of `new Map()` applies. The production build checks no style.
 */
export type StyleSwapOptions = {diff?: boolean; validate?: boolean; /** No effect: ideographs use the font list of the style. */ localIdeographFontFamily?: string | false; /** Values of `global-state` expressions, set for this style. */ globalState?: Record<string, any>; transformStyle?: (previous: any, next: any) => any};
export type StyleImageMetadata = {pixelRatio?: number; sdf?: boolean; stretchX?: [number, number][]; stretchY?: [number, number][]; content?: [number, number, number, number]; textFitWidth?: string; textFitHeight?: string};

/**
 * What `map.getSource(id)` returns: the description of the source with its `id`. Which methods exist depends on the
 * type of the source. The entry also exports each name as a value for `instanceof`, which tests the `type`.
 */
export type Source = {id: string; type: string; [key: string]: any};
export type GeoJSONSource = Source & {
    setData(data: unknown): unknown; getData(): Promise<any>; updateData(diff: GeoJSONDiff): unknown;
    getClusterExpansionZoom(clusterId: number): Promise<number>; getClusterChildren(clusterId: number): Promise<any[]>;
    getClusterLeaves(clusterId: number, limit?: number, offset?: number): Promise<any[]>;
    setClusterOptions(options: SetClusterOptions): Promise<void>; getClusterOptions(): GetClusterOptions; getBounds(): Promise<LngLatBounds>;
};
export type VectorTileSource = Source;
export type RasterTileSource = Source;
export type RasterDEMTileSource = Source;
/** A canvas source: its `<canvas>` element (`undefined` until the code of canvas sources has loaded) and the methods of MapLibre GL JS. */
export type CanvasSource = Source & {getCanvas(): HTMLCanvasElement | undefined; play(): void; pause(): void; setCoordinates(coordinates: unknown): unknown};
/** A video source: its `<video>` element (`undefined` until the code of video sources has loaded) and the methods of MapLibre GL JS. */
export type VideoSource = Source & {getVideo(): HTMLVideoElement | undefined; play(): void; pause(): void; seek(seconds: number): void; setCoordinates(coordinates: unknown): unknown};
/** The base of an event. The events that the map fires are plain objects, not instances of the class `Event`. */
export type Event = MapEvent;
export type ImageSource = Source & {updateImage(options: {url?: string; coordinates?: unknown}): unknown; setCoordinates(coordinates: unknown): unknown};

// ---- More names of MapLibre GL JS that applications and wrappers write (issue #561). Each type has what this
// library accepts. A member that has no effect here says so in its comment.

/** The first argument of a constructor. */
type OptionsOf<C extends abstract new (...args: any) => unknown> = NonNullable<ConstructorParameters<C>[0]>;
/** The options of `new NavigationControl(options)`: `showZoom`, `showCompass`, `visualizePitch` and `visualizeRoll`. */
export type NavigationControlOptions = OptionsOf<typeof NavigationControl>;
/**
 * The options of `new GeolocateControl(options)`. `zoom` is the lowest zoom that the map takes at the position. Without
 * `zoom`, the map fits the accuracy circle with `fitBoundsOptions` (default `{maxZoom: 15}`). With `trackUserLocation`,
 * `showUserLocation` and `showAccuracyCircle` (both default `true`) show the dot and the accuracy
 * circle. The circle is never shown when `showUserLocation` is `false`.
 */
export type GeolocateControlOptions = OptionsOf<typeof GeolocateControl>;
/** The options of `new FullscreenControl(options)`. `container` is the element that goes fullscreen (default: the container of the map). */
export type FullscreenControlOptions = OptionsOf<typeof FullscreenControl>;
/** The options of `new ScaleControl(options)`: `maxWidth` in pixels and `unit`. */
export type ScaleControlOptions = OptionsOf<typeof ScaleControl>;
/** The options of `new AttributionControl(options)`: `compact` and `customAttribution`. */
export type AttributionControlOptions = OptionsOf<typeof AttributionControl>;
/**
 * The options of `new LogoControl(options)`. `compact` has no effect and writes one warning: this library has no logo,
 * and the control adds an empty element.
 */
export type LogoControlOptions = {compact?: boolean};
/** The unit of the `ScaleControl`. */
export type Unit = ScaleUnit;
/** The part of a marker or popup that sits at the position. It is the same type as `Anchor`. */
export type PositionAnchor = Anchor;
/** The values of `rotationAlignment` and `pitchAlignment` of a marker. */
export type Alignment = 'map' | 'viewport' | 'auto';
/**
 * The offset of a popup in pixels: one distance, `[x, y]`, or `[x, y]` for each anchor. MapLibre GL JS also accepts a
 * `Point` in these places, and this library does not.
 */
export type Offset = PopupOffset;

/** A listener of `on`, `once` and `off`. */
export type Listener<E = MapLibreEvent> = (event: E) => any;
/** What `map.on` returns, as in MapLibre GL JS: `unsubscribe()` removes the listener that `on` added. */
export interface Subscription { unsubscribe(): void }
/** The events of one object by name, as the type parameter of `Evented` in MapLibre GL JS. */
export type EventTypeMap = Record<string, {type: string; target?: unknown}>;
export type ErrorEventType = {error: ErrorEvent};
type Fired<T, D = {}> = {type: string; target: T} & D;
/** The events that a `Marker` fires on itself. A click on a marker fires `click` on the marker and then on the map. */
export type MarkerEventType = Each<'dragstart' | 'drag' | 'dragend', Fired<Marker>> & {click: Fired<Marker, {originalEvent: MouseEvent}>};
/** The events that a `Popup` fires on itself. */
export type PopupEventType = Each<'open' | 'close', Fired<Popup>>;
/** The events that a `FullscreenControl` of this entry fires on itself. */
export type FullscreenControlEventType = Each<'fullscreenstart' | 'fullscreenend', Fired<CompatFullscreenControl>>;
/** The events that a `GeolocateControl` fires on itself. The event of `error` has the `code` and the `message` of the `GeolocationPositionError`. */
export type GeolocateControlEventType =
    Each<'geolocate' | 'outofmaxbounds', Fired<GeolocateControl, {coords: GeolocationCoordinates; timestamp: number}>>
    & Each<'trackuserlocationstart' | 'trackuserlocationend' | 'userlocationfocus' | 'userlocationlostfocus', Fired<GeolocateControl>>
    & {error: Fired<GeolocateControl, {code: number; message: string}>};

/** The value of `cooperativeGestures`. */
export type GestureOptions = boolean;
/**
 * The options of `map.dragPan.enable(options)` in MapLibre GL JS. They have no effect: `enable(options)` turns the
 * handler on and warns once. An object as the option `dragPan` of `new Map()` turns it on and warns once.
 */
export type DragPanOptions = {linearity?: number; easing?: (t: number) => number; deceleration?: number; maxSpeed?: number};
/** The options of the handlers of MapLibre GL JS that zoom around the center. They have no effect, as `DragPanOptions`. */
export type AroundCenterOptions = {around: 'center'};
/**
 * The options of `map.dragRotate.enable(options)` in MapLibre GL JS. They have no effect: `enable(options)` turns the
 * handler on and warns once. An object as the option `dragRotate` of `new Map()` turns it on and warns once.
 */
export type DragRotateOptions = {around?: 'center'; movement?: 'circular' | 'linear'} | {around: 'pointer'};

/** The `id` of a feature in the diff of `updateData`. */
export type GeoJSONFeatureId = number | string;
/** The change of one feature in the diff of `updateData`. */
export type GeoJSONFeatureDiff = NonNullable<GeoJSONDiff['update']>[number];
/** The cluster options that `setClusterOptions` of a GeoJSON source takes. An option that is left out keeps its value. */
export type SetClusterOptions = {cluster?: boolean; clusterMaxZoom?: number; clusterRadius?: number};
/** The cluster options of a GeoJSON source, as `getClusterOptions` gives them. */
export type GetClusterOptions = Required<SetClusterOptions>;
/** The four corners of an image source: top left, top right, bottom right and bottom left, each `[lng, lat]`. */
export type Coordinates = [[number, number], [number, number], [number, number], [number, number]];
/**
 * The options of `updateImage` of an image source: `url` and `coordinates`. MapLibre GL JS 6.17 also accepts `image`
 * in place of `url`, which this type does not have.
 */
export type UpdateImageOptions = Parameters<ImageSource['updateImage']>[0];
/**
 * The description of a canvas source, as in MapLibre GL JS.
 */
export type CanvasSourceSpecification = {type: 'canvas'; coordinates: Coordinates; animate?: boolean; canvas?: string | HTMLCanvasElement};

/**
 * An image for `map.addImage` as an object with pixels, as in MapLibre GL JS. The map reads `data` (RGBA, `width` ×
 * `height` × 4 bytes) when the image is added. `onAdd(map, id)` is called when the image is added, and `onRemove()` when
 * it is removed, replaced or the map is removed. `render()` is called after each frame that the map draws; when it
 * returns true and the pixels changed, the map reads `data` again and draws it in the next frame. As in MapLibre GL JS, this does not repaint:
 * call `map.triggerRepaint()` to animate. Unlike MapLibre GL JS, `render` runs after a frame and not before it, so new
 * pixels show one frame later; it runs also while no layer uses the image; and `setStyle` keeps the image with `diff` and
 * drops it with `diff: false`, and neither calls `onRemove`. A `data` with `renderWithWebGL` (`StyleImageWebGLData`) draws the
 * image with WebGL into its place in the texture of the images: the map moves to the main-thread renderer for it.
 */
export interface StyleImageInterface {
    width: number; height: number; data: Uint8Array | Uint8ClampedArray | StyleImageWebGLData;
    render?: () => boolean; onAdd?: (map: Map, id: string) => void; onRemove?: () => void;
}
/** Where `renderWithWebGL` draws: the WebGL context of the map, the texture of the images, and the place of the image in it, in pixels (`x` and `y` count from the first row of the texture). */
export type StyleImageWebGLTarget = {gl: WebGL2RenderingContext; texture: WebGLTexture; x: number; y: number; width: number; height: number};
/**
 * The `data` of a `StyleImageInterface` that draws itself with WebGL, as in MapLibre GL JS. `renderWithWebGL` draws
 * `width` × `height` premultiplied pixels at `x`, `y` of `texture`. It runs before the first frame after the image gets
 * its place in the texture, and again when `render()` returns `true`. The GL state is that of a custom layer, and the
 * map restores its own state after the call.
 */
export type StyleImageWebGLData = {renderWithWebGL: (target: StyleImageWebGLTarget) => void};
/**
 * The `data` of what `map.getImage` returns. An image that was added as pixels, a canvas, an image element or a bitmap
 * has `{width, height, data}` with RGBA pixels. An image that was added as a URL or as SVG text has that string.
 */
export type StyleImageData = {data: Parameters<CoreMap['addImage']>[1]};
/** The function of `map.setMissingStyleImageResolver`: it gets the name of an image that the style asks for, and it can call `map.addImage`. */
export type MissingStyleImageResolver = (id: string) => void | Promise<void>;
/** The function of `transformStyle`: it gets the style before (`undefined` for the first style) and the new style, and returns the style to use. */
export type TransformStyleFunction = (previous: StyleSpecification | undefined, next: StyleSpecification) => StyleSpecification;
/**
 * The options of a style in MapLibre GL JS. In `map.setStyle`, `globalState` sets the values of `global-state`
 * expressions, and `localIdeographFontFamily` has no effect. `validate` works only in the development build. Set the
 * global state also with `map.setGlobalStateProperty` or with `state` in the style.
 */
export type StyleOptions = {validate?: boolean; localIdeographFontFamily?: string | false; globalState?: Record<string, any>};
/**
 * The kind of a request, the second argument of `transformRequest`. MapLibre GL JS declares a `const enum` with these
 * values. The library also passes `'Font'` for a font file, and it never passes `'Unknown'`.
 */
export type ResourceType = 'Glyphs' | 'Image' | 'Source' | 'SpriteImage' | 'SpriteJSON' | 'Style' | 'Tile' | 'Unknown' | 'Font';
/** The function of `addProtocol`. It is the same type as `ProtocolFunction`. */
export type AddProtocolAction = ProtocolFunction;
/** What `getProjectionData` of a custom layer returns. It is the same type as `ProjectionData`. */
export type CustomLayerProjectionData = ProjectionData;
