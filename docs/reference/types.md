# Types

Import these TypeScript types from `@map-jr/map-jr-gl` in every framework:

```ts
import {createMap, type Bounds, type Position} from '@map-jr/map-jr-gl';

const battery: Position = [-74.0165, 40.7033];
const manhattan: Bounds = [
  [-74.05, 40.68],
  [-73.9, 40.82],
];
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {bounds: manhattan},
});
map.moveTo({center: battery, zoom: 16, duration: 500});
```

Four types have pages of their own: [`MapDescription`](description.md#mapdescription),
[`MapInstance`](map.md#mapinstance), [`MapState`](state.md#mapstate) and [`MapEvents`](events.md#mapevents).

## `Position`

A position is `[longitude, latitude]` in degrees.

```ts
type Position = readonly number[];
```

## `Bounds`

A box is `[[west, south], [east, north]]` or `[west, south, east, north]`, in degrees.

```ts
type Bounds =
  | readonly [Position, Position]
  | readonly [number, number, number, number];
```

## `ViewInput`

A view for [`view`](description.md#view-and-onviewchange) and [`moveTo`](map.md#moveto). A field that you leave out
keeps its value. The view that the map returns is a [`View`](state.md#view).

<!-- ref:ViewInput:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `center` | `Position` | | The center of the view, `[lng, lat]`. |
| `zoom` | `number` | | The zoom level. |
| `bearing` | `number` | | The bearing in degrees clockwise from north. |
| `pitch` | `number` | | The pitch in degrees from straight down. |
| `roll` | `number` | `0` | The roll in degrees, the turn of the camera about its line of sight. |
<!-- ref:ViewInput:end -->

## `InitialView`

[`initialView`](description.md#initialview) and [`moveTo`](map.md#moveto) accept the fields of `ViewInput` and these:

<!-- ref:InitialView:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `bounds` | `Bounds` | | A box to fit into the map. |
| `fitPadding` | `PaddingInput` | `0` | Space in CSS pixels around `bounds` for this fit, which `moveTo` adds to `padding` of the description and the first fit of `initialView` does not. |
| `fitMaxZoom` | `number` | | The largest zoom level of the fit of `bounds`, for a small box. |
<!-- ref:InitialView:end -->

## `GeoJSON`

GeoJSON for [`data`](description.md#data): a feature collection, a feature or a geometry. Objects with the types of
`@types/geojson` fit this type.

```ts
type GeoJSON =
  | {type: 'FeatureCollection'; features: readonly GeoJSONFeature[]}
  | GeoJSONFeature
  | GeoJSONGeometry;
interface GeoJSONFeature {
  type: 'Feature';
  id?: string | number;
  geometry: GeoJSONGeometry | null;
  properties: object | null;
  trail?: readonly Position[];
}
```

`trail` is for a [live point](description.md#the-trail-of-a-live-point): its past positions, the oldest first.

## `LayerInput`

A layer for [`layers`](description.md#layers). Declare an array of layers as `LayerInput[]` when you define it before
the description:

```ts
import type {LayerInput} from '@map-jr/map-jr-gl';

const layers: LayerInput[] = [
  {
    id: 'parks-tint',
    type: 'fill',
    source: 'openmaptiles',
    'source-layer': 'park',
    paint: {'fill-color': '#4caf50'},
  },
];
```

## `SourceInput`

A source for [`sources`](description.md#sources). A GeoJSON source can leave out `data` when
[`data`](description.md#data) has an entry with the same id.

## `RenderedFeature`

A feature that [`queryFeatures`](map.md#queryfeatures), `state.hover` and `onClick` return.

<!-- ref:RenderedFeature:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `'Feature'` | | Always `'Feature'`. |
| `id` | `number \| string` | | The id of the feature in its source, if it has one. |
| `geometry` **required** | `Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}>` | | The geometry as GeoJSON, in longitude and latitude. |
| `properties` **required** | `Record<string, unknown>` | | The properties of the feature. |
| `source` **required** | `string` | | The id of the source. |
| `sourceLayer` | `string` | | The layer of the vector tile, for a vector source. |
| `layer` **required** | [`StyleLayer`](#stylelayer) | | The style layer that draws the feature. |
| `state` **required** | `Record<string, unknown>` | | The feature state, as `setFeatureState` set it. |
<!-- ref:RenderedFeature:end -->

### `StyleLayer`

<!-- ref:StyleLayer:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `id` **required** | `string` | | The id of the layer. |
| `type` **required** | `string` | | The type of the layer, such as `'fill'` or `'symbol'`. |
| `source` | `string` | | The id of the layer's source. |
| `source-layer` | `string` | | The layer of the vector tile that the layer draws. |
| `minzoom` | `number` | | The smallest zoom level at which the layer is drawn. |
| `maxzoom` | `number` | | The zoom level from which the layer is no longer drawn. |
| `filter` | `unknown` | | The filter of the layer. |
| `layout` | `Record<string, unknown>` | | The layout properties of the layer. |
| `paint` | `Record<string, unknown>` | | The paint properties of the layer. |
| `metadata` | `unknown` | | The `metadata` of the layer. |
<!-- ref:StyleLayer:end -->

## `QueriedFeature`

A feature that [`querySource`](map.md#querysource) returns.

<!-- ref:QueriedFeature:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `string` | | The id of the source. |
| `sourceLayer` **required** | `string` | | The layer of the vector tile. |
| `id` | `number \| string` | | The id of the feature in its source, if it has one. |
| `type` **required** | `'Point' \| 'LineString' \| 'Polygon'` | | The type of the geometry. |
| `layer` | `string` | | Not set by `querySource`. |
| `properties` **required** | `Record<string, unknown>` | | The properties of the feature. |
| `geometry` | `Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}>` | | The geometry as GeoJSON, in longitude and latitude. |
<!-- ref:QueriedFeature:end -->

## `ClusterFeature`

A cluster or a point that [`clusterChildren`](map.md#clusterchildren) and [`clusterLeaves`](map.md#clusterleaves)
return.

<!-- ref:ClusterFeature:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `'Feature'` | | Always `'Feature'`. |
| `id` | `string \| number` | | The id of a point, from the data or from `generateId` of the source. |
| `properties` **required** | `Record<string, unknown>` | | The properties of a point. |
| `geometry` **required** | `{type: 'Point'; coordinates: [number, number]}` | | The position of the point or cluster. |
<!-- ref:ClusterFeature:end -->

## The style types

The types for a style use the names of MapLibre GL JS, such as `StyleSpecification`, `SourceSpecification` and
`ExpressionSpecification`. Each kind of layer has its own type, such as `FillLayerSpecification`. `StyleInput` is a style
object for [`style`](description.md#style), which can also be an imported JSON file.

When your code builds an expression in steps, declare it as `ExpressionSpecification`:

```ts
import type {ExpressionSpecification} from '@map-jr/map-jr-gl';

const colors = {bus: '#d6453d', tram: '#2e6fbb'};

const color: ExpressionSpecification = ['match', ['get', 'kind']];
for (const [kind, value] of Object.entries(colors)) color.push(kind, value);
color.push('#888888');
```

## Types for the methods of the map

| Type | What it is |
|---|---|
| `MapPointer` | The argument of [`onClick`](description.md#onclick), of `onHover` in React, of the event `hover` in Vue and of the event `map-hover` of `<map-jr>`. |
| [`FeaturePlace`](map.md#featureplace) | A point, a position or a box of the screen, for a query. |
| [`FeatureOptions`](map.md#featureoptions), [`SourceOptions`](map.md#sourceoptions) | The options of the queries. |
| [`MoveToOptions`](map.md#movetooptions), [`FlyOptions`](map.md#flyoptions) | The argument of `moveTo` and its flight. |
| [`OverlayOptions`](map.md#overlayoptions), [`MapOverlay`](map.md#mapoverlay), `Anchor`, `PopupOffset` | The options and the result of `overlay`. |
| [`Readable`](state.md#readable), [`Store`](exports.md#createstore) | The stores of `map.state` and of `createStore`. |

## Types for the description and the functions

| Type | What it is |
|---|---|
| `ControlSpec` | A control for [`controls`](description.md#controls). |
| [`StylePair`](description.md#stylepair), [`SpriteInput`](description.md#spriteinput), `ColorScheme`, `Renderer` | The pair of [`style`](description.md#style), an entry of [`sprite`](description.md#sprite), and the values of [`colorScheme`](description.md#colorscheme-and-oncolorschemechange) and [`renderer`](description.md#renderer). |
| `ImageInput`, `ImageSource`, `ImageOptions` | An image for [`images`](description.md#images). |
| `FontFaces` | The value of [`fonts`](description.md#fonts). |
| `PaddingInput` | One number, or `{top, right, bottom, left}`, for [`padding`](description.md#padding). |
| `RequestTransform` | The function of [`transformRequest`](description.md#transformrequest). |
| `ResourceType` | The kind of resource, the second parameter of [`transformRequest`](description.md#transformrequest): `'Style'`, `'Source'`, `'Tile'`, `'Glyphs'`, `'SpriteJSON'`, `'SpriteImage'`, `'Image'`, `'Font'` or `'Unknown'`. |
| `ProtocolFunction` | The function of [`addProtocol`](exports.md#addprotocol). |
| [`ProjectionCRS`](exports.md#projectioncrs), [`TileMatrixSet`](exports.md#tilematrixset), `ProjectionConverter` | The argument of [`addProjection`](exports.md#addprojection), its tile grid, and its converter (`forward` and `inverse`). |
| [`LoadOptions`](exports.md#loadoptions) | The options of `configure`. |
| [`PointsOptions`](exports.md#pointsoptions), `PointFeature`, `PointCollection` | The options and the result of `points`. |
| `LngLatInput`, `LngLatBoundsInput`, `LngLatBounds` | Types of the MapLibre compat entry. |

## See also

- [The description](description.md), for the fields that use these types
- [The map](map.md), for the methods that use these types
