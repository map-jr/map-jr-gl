// The main entry of the library: a map from one description, with state that code can watch (see host.ts).
// The entry with the API of MapLibre GL JS is `@map-jr/map-jr-gl/maplibre-compat`.
export {createMap, type ControlSpec, type PluginSpec, type FeatureOptions, type FeaturePlace, type SourceOptions, type MapInstance, type MapOverlay, type OverlayOptions, type LivePointRef, type MapDescription, type ImageInput, type ImageSource, type StylePair, type SpriteInput, type ColorScheme, type Renderer, type MapSetup, type Gestures, type AttributionOptions, type MapState, type SourceState, type MapPointer, type InteractiveLayer, type DraggableLayer, type FeatureDrag, type PointerPosition, type View, type ViewInput, type InitialView, type MoveToOptions, type PaddingInput, type Position, type Bounds, type GeoJSON, type GeoJSONGeometry, type GeoJSONFeature, type LayerInput, type SourceInput, type ClusterFeature, type MapEvents, type MapEventBase, type MapDragEvent, type MapPointerEvent, type MapTouchEvent, type MapPressFeatures, type MapDataEvent, type MapError, type MapErrorInfo, type MapElevationOptions} from './page/host.ts';
export {points, type PointsOptions, type PointFeature, type PointCollection} from './page/points.ts';
export {defaultPin} from './page/overlays.ts';
export {createStore, type Readable, type Store} from './page/store.ts';
export {addProtocol, removeProtocol, type ProtocolFunction} from './page/protocols.ts';
export {configure, supported, type LoadOptions} from './page/loader.ts';
export {addProjection, importScriptInWorkers, removeProjection} from './page/projection-stubs.ts';
export type {FlatProjection, ProjectionCRS, ProjectionConverter, TileMatrixSet} from './geo/geo.ts';
export type {FlyOptions, ImageOptions, MapImageOptions, RenderedFeature, RequestTransform, StyleLayer} from './page/map.ts';
export type {LngLatBounds, LngLatBoundsInput, LngLatInput} from './geo/lnglat.ts';
export type {Anchor} from './style/markers.ts';
export type {PopupOffset} from './page/overlays.ts';
export type {FontFaces} from './style/resolve.ts';
export type {QueriedFeature} from './tiles/query.ts';
export type {ResourceType, StyleInput, StyleSpecification, SourceSpecification, LayerSpecification, BackgroundLayerSpecification, FillLayerSpecification, FillExtrusionLayerSpecification, LineLayerSpecification, CircleLayerSpecification, HeatmapLayerSpecification, RasterLayerSpecification, HillshadeLayerSpecification, ColorReliefLayerSpecification, SymbolLayerSpecification, ExpressionSpecification, FilterSpecification, ProjectionSpecification, TerrainSpecification, LightSpecification, SkySpecification, TransitionSpecification} from './compat/compat-types.ts';
export {querySource, queryElevation} from './page/tile-query-load.ts';
export type {TileSourceInput, TileRequestOptions, SourcePlace, StandaloneSourceOptions, SourceFeature, SourceFeatures, TileQueryInfo, ElevationOptions, ProfileOptions, Elevation, Elevations, ElevationProfile} from './tile-query.ts';
