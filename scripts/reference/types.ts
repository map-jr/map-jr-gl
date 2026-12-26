// The types that scripts/reference.mjs writes as tables. A block `<!-- ref:Name:start -->` of a page names one of
// these types, and `<!-- ref:Name.member:start -->` one method of it. Add a type here to give a page a new table.
// (Each is an alias of its own: the script reads the aliases of this file, and a re-export is not one.)
import type * as index from '../../src/index.ts';
import type * as host from '../../src/page/host.ts';
import type * as map from '../../src/page/map.ts';
import type * as store from '../../src/page/store.ts';
import type * as loader from '../../src/page/loader.ts';
import type * as pointsModule from '../../src/page/points.ts';
import type * as query from '../../src/tiles/query.ts';
import type * as controls from '../../src/control-specs.ts';
import type * as react from '../../src/react.ts';
import type * as svelte from '../../src/svelte.ts';
import type * as element from '../../src/element.ts';
import type * as server from '../../src/server.ts';
import type * as style from '../../src/style/style.ts';
import type * as compat from '../../src/maplibre-compat.ts';
import type {MapJr as VueMapJr, MapOverlay as VueMapOverlay, MapImageProps as VueMapImagePropsOf, MapJrSSROptions as VueMapJrSSROptionsOf} from '../../src/vue.ts';

export type MapDescription = host.MapDescription;
export type MapSetup = host.MapSetup;
export type MapInstance = host.MapInstance;
export type MapState = host.MapState;
export type MapEvents = host.MapEvents;
export type AttributionOptions = host.AttributionOptions;
export type StylePair = host.StylePair;
export type SpriteInput = host.SpriteInput;
export type ColorScheme = host.ColorScheme;
export type Renderer = host.Renderer;
export type View = host.View;
export type PointerPosition = host.PointerPosition;
export type SourceState = host.SourceState;
export type MapEventBase = host.MapEventBase;
export type MapPointerEvent = host.MapPointerEvent;
export type MapDragEvent = host.MapDragEvent;
export type MapTouchEvent = host.MapTouchEvent;
export type MapPressFeatures = host.MapPressFeatures;
export type InteractiveLayer = host.InteractiveLayer;
export type DraggableLayer = host.DraggableLayer;
export type FeatureDrag = host.FeatureDrag;
export type MapDataEvent = host.MapDataEvent;
export type ViewInput = host.ViewInput;
export type InitialView = host.InitialView;
export type MoveToOptions = host.MoveToOptions;
export type MapElevationOptions = host.MapElevationOptions;
export type MoveFlyOptions = host.MoveFlyOptions;
export type OverlayOptions = host.OverlayOptions;
export type MapOverlay = host.MapOverlay;
export type FeatureOptions = host.FeatureOptions;
export type SourceOptions = host.SourceOptions;
export type FlyOptions = map.FlyOptions;
export type MapImageOptions = map.MapImageOptions;
export type RenderedFeature = map.RenderedFeature;
export type StyleLayer = map.StyleLayer;
export type QueriedFeature = query.QueriedFeature;
export type ClusterFeature = host.ClusterFeature;
export type Readable = store.Readable<unknown>;
export type Store = store.Store<object>;
export type LoadOptions = loader.LoadOptions;
export type ProjectionCRS = index.ProjectionCRS;
export type TileMatrixSet = index.TileMatrixSet;
export type FlatProjection = index.FlatProjection;
export type PointsOptions = pointsModule.PointsOptions<unknown>;
export type TileSourceInput = index.TileSourceInput;
export type StandaloneSourceOptions = index.StandaloneSourceOptions;
export type SourceFeature = index.SourceFeature;
export type ElevationOptions = index.ElevationOptions;
export type ProfileOptions = index.ProfileOptions;
export type Elevation = index.Elevation;
export type ElevationProfile = index.ElevationProfile;
export type TileQueryInfo = index.TileQueryInfo;
/** The functions that `@map-jr/map-jr-gl` exports. */
export type MainExports = typeof index;
export type NavigationOptions = controls.NavigationOptions;
export type ScaleOptions = controls.ScaleOptions;
export type GeolocateOptions = controls.GeolocateOptions;
export type TerrainOptions = controls.TerrainOptions;
/** The props of the Vue component `MapJr` of `@map-jr/map-jr-gl/vue`. */
export type VueMapJrProps = InstanceType<typeof VueMapJr>['$props'];
/** The options of the prop `ssr` of the Vue component `MapJr`. */
export type MapJrSSROptions = VueMapJrSSROptionsOf;
/** The props of the Vue component `MapOverlay` of `@map-jr/map-jr-gl/vue`. */
export type VueMapOverlayProps = InstanceType<typeof VueMapOverlay>['$props'];
/** The props of the Vue component `MapImage` of `@map-jr/map-jr-gl/vue`. */
export type VueMapImageProps = VueMapImagePropsOf<string>;
/** The props of the React component `MapJr` of `@map-jr/map-jr-gl/react`. */
export type ReactMapJrProps = react.MapJrProps;
/** The props of the React component `MapImage` of `@map-jr/map-jr-gl/react`. */
export type ReactMapImageProps = react.MapImageProps<string>;
/** The options of the Svelte attachment `mapJr` of `@map-jr/map-jr-gl/svelte`. */
export type SvelteMapAction = svelte.MapAction;
export type MapJrElement = element.MapJrElement;
/** The members of `RenderOptions` of `@map-jr/map-jr-gl/server`; the type adds that a view is required (`RenderView`). */
export type RenderOptions = server.RenderOptionsBase;
export type RenderResult = server.RenderResult;
/** The members of `FirstViewOptions` that `RenderOptions` does not have. */
export type FirstViewOptions = Omit<server.FirstViewOptionsBase, keyof server.RenderOptionsBase>;
export type FirstViewResult = server.FirstViewResult;
export type FirstViewResource = server.FirstViewResource;
export type ElementRenderOptions = server.ElementRenderOptions;
/** The members of `ImageOptions` of `@map-jr/map-jr-gl/server`; the type adds that a view is required (`RenderView`). */
export type ImageOptions = server.ImageOptionsBase;
export type ImageResult = server.ImageResult;
export type FirstViewOverrides = style.FirstViewOverrides;
export type FirstViewSettings = server.FirstViewSettings;
/** The class `Map` of `@map-jr/map-jr-gl/maplibre-compat`. */
export type CompatMap = compat.Map;
export type MarkerOptions = compat.MarkerOptions;
export type PopupOptions = compat.PopupOptions;
