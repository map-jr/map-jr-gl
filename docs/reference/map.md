# The map

[`createMap`](create-map.md) returns the map. Use its methods to change the map, move the camera, and ask what is at a
position.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
map.moveTo({zoom: 15, duration: 500});
```

## `MapInstance`

<!-- ref:MapInstance:start -->
| Name | Type | Description |
|---|---|---|
| [`update`](#update) | `(spec: `[`MapDescription`](description.md#mapdescription)`) => void` | Applies a new description to the map. |
| [`patch`](#patch) | `(part: Partial<Omit<`[`MapDescription`](description.md#mapdescription)`, 'data' \| 'images'>> & {data?: Record<string, GeoJSON \| string \| null>; images?: Record<string, ImageInput \| null> \| null}) => void` | Applies the fields of `part` and keeps the other fields of the current description. |
| [`description`](#description) (read only) | `Readonly<`[`MapDescription`](description.md#mapdescription)`>` | The description of the last `createMap`, `update` or `patch`. |
| [`getResolvedDescription`](#getresolveddescription) | `() => `[`MapDescription`](description.md#mapdescription) | Returns the description with `style` as a copy of the style that the map loaded and `globalState` as the global state in effect. |
| [`destroy`](#destroy) | `() => void` | Removes the map, its controls and its overlays from the page. |
| [`state`](#state) (read only) | [`Readable`](state.md#readable)`<`[`MapState`](state.md#mapstate)`>` | The map's state: `state.get()` returns it, and `state.subscribe(fn)` calls `fn` at each change. |
| [`queryFeatures`](#queryfeatures) | `(at?: FeaturePlace \| `[`FeatureOptions`](#featureoptions)`, options?: `[`FeatureOptions`](#featureoptions)`) => Promise<`[`RenderedFeature`](types.md#renderedfeature)`[]>` | Returns the features that the style layers render at a place, the top one first. |
| [`querySource`](#querysource) | `(sourceId: string, at?: FeaturePlace \| `[`SourceOptions`](#sourceoptions)`, options?: `[`SourceOptions`](#sourceoptions)`) => Promise<`[`QueriedFeature`](types.md#queriedfeature)`[]>` | Returns the features in the data of a source, also features that no layer draws. |
| [`watchFeatures`](#watchfeatures) | `(listener: (features: `[`RenderedFeature`](types.md#renderedfeature)`[]) => void) => () => void` | Calls `listener` with the result of `queryFeatures` now and again each time that the result changes. |
| [`watchSource`](#watchsource) | `(sourceId: string, listener: (features: `[`QueriedFeature`](types.md#queriedfeature)`[]) => void) => () => void` | Calls `listener` with the result of `querySource` now and again each time that the result changes. |
| [`setFeatureState`](#setfeaturestate) | `(target: {source: string; sourceLayer?: string; id: number \| string}, state: Record<string, unknown>) => void` | Merges `state` into the feature state of one feature, which `feature-state` expressions read. |
| [`removeFeatureState`](#removefeaturestate) | `(target: {source: string; sourceLayer?: string; id?: number \| string}, key?: string) => void` | Removes one key of a feature's state, or its whole state when `key` is left out. |
| [`queryElevation`](#queryelevation) | `(at: Position \| {x: number; y: number}, options?: {source?: string; zoom?: number}) => Promise<number \| null>` | Returns the height of the ground at a position (`[lng, lat]`) or a point of the screen, from the style's `raster-dem` source. |
| [`toBlob`](#toblob) | `(options?: `[`MapImageOptions`](#toblob)`) => Promise<Blob>` | Returns the map as an image once the map is idle. |
| [`getAttributions`](#getattributions) | `() => string[]` | Returns the credits of the map as HTML, to show them outside the map. |
| [`clusterExpansionZoom`](#clusterexpansionzoom) | `(sourceId: string, clusterId: number) => Promise<number>` | Returns the zoom level at which a cluster of a GeoJSON source with `cluster: true` divides. |
| [`clusterChildren`](#clusterchildren) | `(sourceId: string, clusterId: number) => Promise<`[`ClusterFeature`](types.md#clusterfeature)`[]>` | Returns the clusters and points that a cluster divides into at the next zoom level. |
| [`clusterLeaves`](#clusterleaves) | `(sourceId: string, clusterId: number, options?: {limit?: number; offset?: number}) => Promise<`[`ClusterFeature`](types.md#clusterfeature)`[]>` | Returns the points of a cluster. |
| [`moveTo`](#moveto) | `(view: `[`MoveToOptions`](#movetooptions)`) => void` | Moves the camera to a view or to `bounds`, with an animation when `duration` is more than 0 or `fly` is set. |
| [`fitBounds`](#fitbounds) | `(bounds: Bounds, options?: Omit<`[`MoveToOptions`](#movetooptions)`, 'bounds' \| 'center' \| 'zoom'>) => void` | Moves the camera to fit a box, as `moveTo({bounds, ...options})`. |
| [`preload`](#preload) | `(view: `[`InitialView`](types.md#initialview)`, options?: {timeout?: number}) => Promise<boolean>` | Requests the tiles of a view before the camera goes there, so that a later `moveTo` to that view draws its tiles in its first frame. |
| [`project`](#project) | `(lngLat: Position) => {x: number; y: number}` | Converts a position to a point of the screen. |
| [`unproject`](#unproject) | `(point: {x: number; y: number}) => [number, number]` | Converts a point of the screen, in CSS pixels from the top left corner of the map, to a position. |
| [`overlay`](#overlay) | `(element: HTMLElement, options: `[`OverlayOptions`](#overlayoptions)`) => `[`MapOverlay`](#mapoverlay) | Places an HTML element at a position on the map, as a marker, a label or a popup. |
| [`listen`](#listen) | `<K extends keyof `[`MapEvents`](events.md#mapevents)`>(type: K, fn: (event: `[`MapEvents`](events.md#mapevents)`[K]) => void) => () => void` | Calls `fn` for each event of a type of `MapEvents`. |
| [`once`](#once) | `<K extends keyof `[`MapEvents`](events.md#mapevents)`>(type: K) => Promise<`[`MapEvents`](events.md#mapevents)`[K]>` | Waits for the next event of a type of `MapEvents`. |
| [`container`](#container) (read only) | `HTMLElement` | The element that holds the map. |
<!-- ref:MapInstance:end -->

## `update`

`update` applies a new description. A field that the new description leaves out returns to its default. To change only
some fields, call [`patch`](#patch).

<!-- ref:MapInstance.update:start -->
```ts
update(spec: MapDescription): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `spec` **required** | [`MapDescription`](description.md#mapdescription) | | The new description. |

**Returns:** `void`.
<!-- ref:MapInstance.update:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

let description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
};
const map = createMap('map', description);

function selectCrosshair() {
  description = {...description, cursor: 'crosshair'};
  map.update(description);
}
```

To change the data of a source, pass a new object in `data`. A change inside the old object does not update the map.

A changed color or size of a layer moves to its new value in 300 ms. Set [`transition`](description.md#transition) to
`{duration: 0}` to change it without an animation, or set a property such as `'fill-color-transition'` in `paint` for
one value.

## `patch`

`patch` changes the fields that you pass and keeps the others.

<!-- ref:MapInstance.patch:start -->
```ts
patch(
  part: Partial<Omit<MapDescription, 'data' | 'images'>> & {
    data?: Record<string, GeoJSON | string | null>;
    images?: Record<string, ImageInput | null> | null;
  },
): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `part` **required** | `Partial<Omit<`[`MapDescription`](description.md#mapdescription)`, 'data' \| 'images'>> & {data?: Record<string, GeoJSON \| string \| null>; images?: Record<string, ImageInput \| null> \| null}` | | The fields to change. |

**Returns:** `void`.
<!-- ref:MapInstance.patch:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
map.patch({cursor: 'crosshair'});
```

`data` and `images` are merged by name, so `map.patch({data: {pins}})` keeps your other sources. Pass `null` to remove
one, as in `map.patch({data: {pins: null}})`. Every other field is replaced as a whole, including `layers`.

In Vue, React and Svelte, change the props of the component instead.

## `description`

`map.description` is the description that the map shows now. Do not change this object. Pass a new one to `update` or
`patch`.

## `getResolvedDescription`

`getResolvedDescription` returns the description with the complete style, after the map has loaded it from its URL. Use
the result to read the layers and sources of the style. Do not pass the result to `update`.

<!-- ref:MapInstance.getResolvedDescription:start -->
```ts
getResolvedDescription(): MapDescription
```

**Returns:** [`MapDescription`](description.md#mapdescription). A new object for reading.
<!-- ref:MapInstance.getResolvedDescription:end -->

## `destroy`

`destroy` removes the map from the page and stops its requests. The components for Vue, React and Svelte call it for
you.

<!-- ref:MapInstance.destroy:start -->
```ts
destroy(): void
```

**Returns:** `void`.
<!-- ref:MapInstance.destroy:end -->

## `state`

`map.state` holds the current view, whether the map has loaded, and the features under the pointer. See
[The state](state.md) to read and watch it.

## `queryFeatures`

`queryFeatures` finds what the map draws at a place. It finds features of the style and features of your own data.

<!-- ref:MapInstance.queryFeatures:start -->
```ts
queryFeatures(
  at?: FeaturePlace | FeatureOptions,
  options?: FeatureOptions,
): Promise<RenderedFeature[]>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `at` | `FeaturePlace \| `[`FeatureOptions`](#featureoptions) | | A point of the screen (`{x, y}`), a position (`[lng, lat]`), a box of the screen (two points), or nothing for the whole map. |
| `options` | [`FeatureOptions`](#featureoptions) | | `layers` (the ids of style layers), `filter` (a filter expression) and `radius` (in CSS pixels around a point). |

**Returns:** `Promise<`[`RenderedFeature`](types.md#renderedfeature)`[]>`. A promise of the features.
<!-- ref:MapInstance.queryFeatures:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
});
await map.once('idle');
const nearby = await map.queryFeatures(
  {x: 200, y: 150},
  {layers: ['building'], radius: 8},
);
const all = await map.queryFeatures({layers: ['building']});
```

Lines and points are small, so set `radius` to find them near the pointer too. To ask for data that no layer draws, call
[`querySource`](#querysource).

A feature without an id can be in the result more than once, because a large feature is cut into several tiles.

### `FeaturePlace`

The place of a query can have these forms:

| Place | Where the query looks |
|---|---|
| `{x, y}` | At a point of the map, in CSS pixels from its top left corner |
| `[lng, lat]` | At a position |
| `[{x, y}, {x, y}]` | In a box between two corners |
| left out | In the whole view |

### `FeatureOptions`

<!-- ref:FeatureOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `layers` | `string[]` | | The ids of the style layers to look in (default: all). |
| `filter` | `FilterSpecification` | | A filter expression of the MapLibre style specification: the query returns only the features that pass it. |
| `radius` | `number` | `0` | At a point or a position, the distance in CSS pixels around the place within which a feature is found. |
<!-- ref:FeatureOptions:end -->

## `querySource`

`querySource` finds features in the data of a source, including features that no layer draws. At a position, the map
loads the data if it is outside the view.

<!-- ref:MapInstance.querySource:start -->
```ts
querySource(
  sourceId: string,
  at?: FeaturePlace | SourceOptions,
  options?: SourceOptions,
): Promise<QueriedFeature[]>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a source in the style or in `sources`. |
| `at` | `FeaturePlace \| `[`SourceOptions`](#sourceoptions) | | A point of the screen or a position, or nothing for the tiles of the view. |
| `options` | [`SourceOptions`](#sourceoptions) | | `sourceLayers`, `filter`, `radius` (CSS pixels), `geometry` and `zoom`. |

**Returns:** `Promise<`[`QueriedFeature`](types.md#queriedfeature)`[]>`. A promise of the features.
<!-- ref:MapInstance.querySource:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
});
await map.once('idle');
const atPosition = await map.querySource('openmaptiles', [-74.0065, 40.7085], {
  sourceLayers: ['building'],
  geometry: true,
});
const inView = await map.querySource('openmaptiles', {sourceLayers: ['park']});
```

### `SourceOptions`

<!-- ref:SourceOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `sourceLayers` | `string[]` | | The layers of a vector source to look in (default: all). |
| `filter` | `FilterSpecification` | | A filter expression of the MapLibre style specification: the query returns only the features that pass it. |
| `radius` | `number` | `3` | At a point or a position, the distance in CSS pixels around the place within which a feature is found. |
| `geometry` | `boolean` | `false` | Whether each feature has `geometry`, at a point, at a position and in a query of the view. |
| `zoom` | `number` | the zoom of the map | At a point or a position, the zoom level of the tiles to read, rounded down and kept between `minzoom` and `maxzoom` of the source. |
<!-- ref:SourceOptions:end -->

## `watchFeatures`

`watchFeatures` calls your function with the result of [`queryFeatures`](#queryfeatures), and again when the result
changes. It returns a function that stops the watch.

<!-- ref:MapInstance.watchFeatures:start -->
```ts
watchFeatures(
  listener: (features: RenderedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `listener` **required** | `(features: `[`RenderedFeature`](types.md#renderedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`. A function that stops the calls.

```ts
watchFeatures(
  options: FeatureOptions,
  listener: (features: RenderedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`FeatureOptions`](#featureoptions) | | The options of `queryFeatures`. |
| `listener` **required** | `(features: `[`RenderedFeature`](types.md#renderedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`.

```ts
watchFeatures(
  at: FeaturePlace | undefined,
  options: FeatureOptions,
  listener: (features: RenderedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `at` **required** | `FeaturePlace \| undefined` | | A place as for `queryFeatures`, or `undefined` for the whole map. |
| `options` **required** | [`FeatureOptions`](#featureoptions) | | The options of `queryFeatures`. |
| `listener` **required** | `(features: `[`RenderedFeature`](types.md#renderedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`.
<!-- ref:MapInstance.watchFeatures:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
});
const stop = map.watchFeatures(
  {x: 200, y: 150},
  {layers: ['building']},
  buildings => {
    console.log(buildings.length);
  },
);
```

## `watchSource`

`watchSource` calls your function with the result of [`querySource`](#querysource), and again when the result changes.

<!-- ref:MapInstance.watchSource:start -->
```ts
watchSource(
  sourceId: string,
  listener: (features: QueriedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a source in the style or in `sources`. |
| `listener` **required** | `(features: `[`QueriedFeature`](types.md#queriedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`. A function that stops the calls.

```ts
watchSource(
  sourceId: string,
  options: SourceOptions,
  listener: (features: QueriedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a source in the style or in `sources`. |
| `options` **required** | [`SourceOptions`](#sourceoptions) | | The options of `querySource`. |
| `listener` **required** | `(features: `[`QueriedFeature`](types.md#queriedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`.

```ts
watchSource(
  sourceId: string,
  at: FeaturePlace | undefined,
  options: SourceOptions,
  listener: (features: QueriedFeature[]) => void,
): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a source in the style or in `sources`. |
| `at` **required** | `FeaturePlace \| undefined` | | A place as for `querySource`, or `undefined` for the tiles of the view. |
| `options` **required** | [`SourceOptions`](#sourceoptions) | | The options of `querySource`. |
| `listener` **required** | `(features: `[`QueriedFeature`](types.md#queriedfeature)`[]) => void` | | Called with the features at the start and after each change of the result. |

**Returns:** `() => void`.
<!-- ref:MapInstance.watchSource:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
});
const stop = map.watchSource(
  'openmaptiles',
  [-74.0065, 40.7085],
  {sourceLayers: ['building']},
  buildings => {
    console.log(buildings[0]?.properties);
  },
);
```

The first result can be empty because the data is still loading. Before you show "nothing here", check that
`map.state.get().sources[sourceId]?.loaded` is `true`.

## `setFeatureState`

`setFeatureState` sets values on one feature, such as `selected`. A layer reads them with
`['feature-state', 'selected']` in its `paint` properties.

<!-- ref:MapInstance.setFeatureState:start -->
```ts
setFeatureState(
  target: {source: string; sourceLayer?: string; id: number | string},
  state: Record<string, unknown>,
): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `target` **required** | `{source: string; sourceLayer?: string; id: number \| string}` | | `id` is the `id` of the feature. |
| `state` **required** | `Record<string, unknown>` | | The keys and values to set. |

**Returns:** `void`.
<!-- ref:MapInstance.setFeatureState:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

let selected;
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  sources: {
    stations: {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            id: 1,
            properties: {name: 'Bowling Green'},
            geometry: {type: 'Point', coordinates: [-74.0141, 40.7047]},
          },
          {
            type: 'Feature',
            id: 2,
            properties: {name: 'Wall Street'},
            geometry: {type: 'Point', coordinates: [-74.0091, 40.7074]},
          },
        ],
      },
    },
  },
  layers: [
    {
      id: 'stations',
      type: 'circle',
      source: 'stations',
      paint: {
        'circle-radius': 8,
        'circle-color': [
          'case',
          ['boolean', ['feature-state', 'selected'], false],
          '#e00',
          '#28f',
        ],
      },
    },
  ],
  interactiveLayers: ['stations'],
  onClick: e => {
    if (selected !== undefined)
      map.removeFeatureState({source: 'stations', id: selected}, 'selected');
    selected = e.features[0]?.id;
    if (selected !== undefined)
      map.setFeatureState({source: 'stations', id: selected}, {selected: true});
  },
});
```

The feature needs an `id`. If your GeoJSON has none, set `promoteId` on the source to the name of a property to use. For
a vector source, also pass `sourceLayer`.

## `removeFeatureState`

<!-- ref:MapInstance.removeFeatureState:start -->
```ts
removeFeatureState(
  target: {source: string; sourceLayer?: string; id?: number | string},
  key?: string,
): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `target` **required** | `{source: string; sourceLayer?: string; id?: number \| string}` | | Without `id`, the state of all features of the source is removed. |
| `key` | `string` | | The key to remove. |

**Returns:** `void`.
<!-- ref:MapInstance.removeFeatureState:end -->

## `queryElevation`

`queryElevation` returns the height of the ground in meters. The style needs a `raster-dem` source. The height is `null`
where the source has no data.

<!-- ref:MapInstance.queryElevation:start -->
```ts
queryElevation(
  at: Position | {x: number; y: number},
  options?: {source?: string; zoom?: number},
): Promise<number | null>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `at` **required** | `Position \| {x: number; y: number}` | | A position, `[lng, lat]`, or a point of the screen, `{x, y}` in CSS pixels. |
| `options` | `{source?: string; zoom?: number}` | | `source` is the ID of the `raster-dem` source (default the first one of the style), and `zoom` is the zoom level of its tile (default its `maxzoom`). |

**Returns:** `Promise<number \| null>`. A promise of the height in meters, or of `null` when the tile has no data. It rejects when the style has no `raster-dem` source, or none with the ID of `options.source`.

```ts
queryElevation(
  at: {type: 'LineString'; coordinates: readonly Position[]},
  options?: MapElevationOptions,
): Promise<ElevationProfile>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `at` **required** | `{type: 'LineString'; coordinates: readonly Position[]}` | | A GeoJSON `LineString`. |
| `options` | [`MapElevationOptions`](#mapelevationoptions) | | `source` is the ID of the `raster-dem` source (default the first one of the style), and the other fields are those of `MapElevationOptions`. |

**Returns:** `Promise<`[`ElevationProfile`](exports.md#elevationprofile)`>`. A promise of the profile. It rejects when the style has no `raster-dem` source, when every tile failed, and when the map is destroyed first.

```ts
queryElevation(
  at: readonly Position[],
  options?: MapElevationOptions,
): Promise<Elevations>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `at` **required** | `readonly Position[]` | | A list of positions, `[lng, lat]`. |
| `options` | [`MapElevationOptions`](#mapelevationoptions) | | `source` is the ID of the `raster-dem` source (default the first one of the style), and the other fields are those of `MapElevationOptions`. |

**Returns:** `Promise<Elevations>`. A promise of a list of heights in meters (`null` where a tile has no data), with `attribution` and `errors`. It rejects in the cases of the form for a `LineString`.
<!-- ref:MapInstance.queryElevation:end -->

### Elevation profile of a route

Pass a `LineString` to get the heights along a route, with its total ascent and descent. See
[`ElevationProfile`](exports.md#elevationprofile) for the fields of the result.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap(document.getElementById('map'), {
  style: {
    version: 8,
    sources: {
      dem: {
        type: 'raster-dem',
        url: 'https://demotiles.maplibre.org/terrain-tiles/tiles.json',
        tileSize: 256,
      },
    },
    layers: [{id: 'hills', type: 'hillshade', source: 'dem'}],
  },
  initialView: {center: [11.39, 47.27], zoom: 10},
});
const route = {
  type: 'LineString',
  coordinates: [
    [11.3, 47.2],
    [11.5, 47.35],
  ],
};
const profile = await map.queryElevation(route, {spacing: 100});
console.log(profile.distances.at(-1), profile.ascent, profile.descent);
```

To read heights without a map, call [`queryElevation`](exports.md#queryelevation) of the package.

### `MapElevationOptions`

<!-- ref:MapElevationOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `source` | `string` | the first `raster-dem` source of the style | The ID of the `raster-dem` source. |
| `zoom` | `number` | the source's `maxzoom` | The zoom of the DEM tiles, rounded down and clamped to the source. |
| `spacing` | `number` | | For a `LineString`: the largest distance in meters between two samples (by default, only the positions of `coordinates` are sampled). |
| `maxSamples` | `number` | `100000` | The most samples of one call. |
| `maxTiles` | `number` | `256` | The most tiles that one call loads. |
| `signal` | `AbortSignal` | | Aborts the call: the promise rejects with the reason of the signal, and the open requests stop. |
| `requestTimeout` | `number` | `10000` | The time in ms of one request, with its body. |
| `timeout` | `number` | `30000` | The time in ms of the whole call. |
<!-- ref:MapElevationOptions:end -->

## `toBlob`

`toBlob` returns the map as an image file, for a download or a print. The image does not contain markers, popups,
controls or the attribution, because they are HTML elements. Show the credits of
[`getAttributions`](#getattributions) next to the image. An image with a size of its own has no custom layers.

<!-- ref:MapInstance.toBlob:start -->
```ts
toBlob(options?: MapImageOptions): Promise<Blob>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `options` | [`MapImageOptions`](#toblob) | | The type and the size of the image. |

**Returns:** `Promise<Blob>`. A promise of the image. It rejects when the map is destroyed first, and when the image is larger than the device can draw.
<!-- ref:MapInstance.toBlob:end -->

<!-- ref:MapImageOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `type` | `string` | `'image/png'` | The MIME type of the image, such as `'image/jpeg'`. |
| `quality` | `number` | | From 0 to 1, for `'image/jpeg'` and `'image/webp'`. |
| `width` | `number` | | The width of the image in CSS pixels. |
| `height` | `number` | | The height of the image in CSS pixels. |
| `pixelRatio` | `number` | | The number of image pixels for each CSS pixel, for example 3.125 to print at 300 dpi. |
<!-- ref:MapImageOptions:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
const text = html =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent;

await map.once('idle');
const url = URL.createObjectURL(await map.toBlob());
document.body.append(
  Object.assign(document.createElement('img'), {src: url, alt: 'Map'}),
  map.getAttributions().map(text).join(' | '),
);
```

This image fills a letter page at 300 dpi:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
const image = await map.toBlob({width: 816, height: 1056, pixelRatio: 3.125});
```

## `getAttributions`

`getAttributions` returns the credits that the attribution control shows, as HTML with their links. Use it to show the
credits in another place on the page. The example of [`toBlob`](#toblob) takes the plain text.

<!-- ref:MapInstance.getAttributions:start -->
```ts
getAttributions(): string[]
```

**Returns:** `string[]`. The credits of the sources that the map draws at this zoom, and `customAttribution` of the description. Each one has only text and links.
<!-- ref:MapInstance.getAttributions:end -->

## `clusterExpansionZoom`

`clusterExpansionZoom` returns the zoom level at which a cluster divides. Use it to zoom in when the user clicks a
cluster.

<!-- ref:MapInstance.clusterExpansionZoom:start -->
```ts
clusterExpansionZoom(
  sourceId: string,
  clusterId: number,
): Promise<number>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a GeoJSON source with `cluster: true`. |
| `clusterId` **required** | `number` | | `properties.cluster_id` of the cluster feature. |

**Returns:** `Promise<number>`. A promise that rejects when the source has no cluster with this id.
<!-- ref:MapInstance.clusterExpansionZoom:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const earthquakes =
  'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  sources: {
    quakes: {
      type: 'geojson',
      cluster: true,
      data: earthquakes,
    },
  },
  layers: [
    {
      id: 'quakes',
      type: 'circle',
      source: 'quakes',
      paint: {'circle-radius': 12, 'circle-color': '#28f'},
    },
  ],
  interactiveLayers: ['quakes'],
  onClick: async e => {
    const cluster = e.features[0];
    if (!cluster?.properties.cluster) return;
    const zoom = await map.clusterExpansionZoom(
      'quakes',
      cluster.properties.cluster_id,
    );
    map.moveTo({center: cluster.geometry.coordinates, zoom, duration: 500});
  },
});
```

## `clusterChildren`

<!-- ref:MapInstance.clusterChildren:start -->
```ts
clusterChildren(
  sourceId: string,
  clusterId: number,
): Promise<ClusterFeature[]>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a GeoJSON source with `cluster: true`. |
| `clusterId` **required** | `number` | | `properties.cluster_id` of the cluster feature. |

**Returns:** `Promise<`[`ClusterFeature`](types.md#clusterfeature)`[]>`. A promise that rejects when the source has no cluster with this id.
<!-- ref:MapInstance.clusterChildren:end -->

## `clusterLeaves`

<!-- ref:MapInstance.clusterLeaves:start -->
```ts
clusterLeaves(
  sourceId: string,
  clusterId: number,
  options?: {limit?: number; offset?: number},
): Promise<ClusterFeature[]>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` **required** | `string` | | The id of a GeoJSON source with `cluster: true`. |
| `clusterId` **required** | `number` | | `properties.cluster_id` of the cluster feature. |
| `options` | `{limit?: number; offset?: number}` | | `limit` is the largest number of points (default 10), and `offset` the number to skip (default 0). |

**Returns:** `Promise<`[`ClusterFeature`](types.md#clusterfeature)`[]>`. A promise that rejects when the source has no cluster with this id.
<!-- ref:MapInstance.clusterLeaves:end -->

To get all points of a cluster, set `limit` to `Infinity`.

## `moveTo`

`moveTo` moves the camera to a center and zoom, or to a box. The map keeps each value that you leave out,
except that `bounds` turns the map to north unless you set `bearing`.

<!-- ref:MapInstance.moveTo:start -->
```ts
moveTo(view: MoveToOptions): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `view` **required** | [`MoveToOptions`](#movetooptions) | | Where the camera goes, and how it moves. |

**Returns:** `void`.
<!-- ref:MapInstance.moveTo:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

function showParis() {
  map.moveTo({center: [2.35, 48.86], zoom: 12, fly: true});
}
function showManhattan() {
  map.moveTo({
    bounds: [
      [-74.05, 40.68],
      [-73.9, 40.82],
    ],
    fitPadding: 40,
    pitch: 30,
    duration: 800,
  });
}
```

If the user has asked their device for less motion, the camera jumps to the new view without an animation.

### `MoveToOptions`

The view is `center`, `zoom`, `bearing`, `pitch` and `roll`, or `bounds` with `fitPadding` and `fitMaxZoom`. See
[`InitialView`](types.md#initialview) for these fields. The other options set how the camera moves:

<!-- ref:MoveToOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `duration` | `number` | `0`, and with `fly` a time that depends on the distance | The duration of the animation in milliseconds. |
| `fly` | `boolean \| `[`FlyOptions`](#flyoptions) | `false` | Whether the camera zooms out and back in on the way. |
| [`preload`](#preload-of-a-move) | `number \| boolean` | `false` | The longest time that the camera waits at the start for the tiles of the end view, in milliseconds. |
| `easing` | `EasingName \| ((time: number) => number)` | a curve that starts fast and ends slowly | How the speed changes: `'linear'`, `'ease'`, `'ease-out'`, or a function from the time (0 to 1) to the progress (0 to 1). |
<!-- ref:MoveToOptions:end -->

### `FlyOptions`

<!-- ref:FlyOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `curve` | `number` | `1.42` | How far the camera zooms out on the way: a larger value zooms out further. |
| `speed` | `number` | `1.2` | The average speed of the flight, relative to `curve`. |
| `screenSpeed` | `number` | | The average speed of the flight in screens per second. |
| `minZoom` | `number` | | The zoom level at the top of the flight. |
| `maxDuration` | `number` | | The longest duration of the flight in milliseconds, without `duration`: a longer flight jumps to the target instead. |
<!-- ref:FlyOptions:end -->

### `preload` of a move

Set `preload` to load the end of a move before the camera starts, so that the map arrives with its content. `true` waits
up to one second. A number sets the longest wait in milliseconds:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
});

function showTokyo() {
  map.moveTo({
    center: [139.767, 35.681],
    zoom: 14,
    duration: 4000,
    fly: true,
    preload: true,
  });
}
function showBrooklyn() {
  map.moveTo({center: [-73.95, 40.65], zoom: 14, preload: 500});
}
```

## `fitBounds`

`fitBounds(bounds, options)` is a shorter form of `moveTo({bounds, ...options})`.

<!-- ref:MapInstance.fitBounds:start -->
```ts
fitBounds(
  bounds: Bounds,
  options?: Omit<MoveToOptions, 'bounds' | 'center' | 'zoom'>,
): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `bounds` **required** | `Bounds` | | The box to fit. |
| `options` | `Omit<`[`MoveToOptions`](#movetooptions)`, 'bounds' \| 'center' \| 'zoom'>` | | The options of `moveTo` other than `bounds`, `center` and `zoom`. |

**Returns:** `void`.
<!-- ref:MapInstance.fitBounds:end -->

## `preload`

`preload` loads the tiles of a view that you will show next, such as the next step of a story. It does not move the
camera.

<!-- ref:MapInstance.preload:start -->
```ts
preload(
  view: InitialView,
  options?: {timeout?: number},
): Promise<boolean>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `view` **required** | [`InitialView`](types.md#initialview) | | Where the camera will go, as in `moveTo`. |
| `options` | `{timeout?: number}` | | `timeout` is the longest wait in milliseconds (default 5000). |

**Returns:** `Promise<boolean>`. A promise of `true` when the tiles have arrived, and of `false` after `timeout` or when another move or `preload` came first. It does not reject.
<!-- ref:MapInstance.preload:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap(document.getElementById('map'), {
  style: 'https://tiles.openfreemap.org/styles/liberty',
});
const next = {center: [2.3522, 48.8566], zoom: 12};
await map.preload(next, {timeout: 3000});
map.moveTo(next);
```

The map keeps the tiles of one preloaded view, until the next move by `moveTo` or the next call of `preload`.

## `project`

<!-- ref:MapInstance.project:start -->
```ts
project(lngLat: Position): {x: number; y: number}
```

| Name | Type | Default | Description |
|---|---|---|---|
| `lngLat` **required** | `Position` | | The position, `[lng, lat]`. |

**Returns:** `{x: number; y: number}`. The point in CSS pixels from the top left corner of the map.
<!-- ref:MapInstance.project:end -->

## `unproject`

<!-- ref:MapInstance.unproject:start -->
```ts
unproject(point: {x: number; y: number}): [number, number]
```

| Name | Type | Default | Description |
|---|---|---|---|
| `point` **required** | `{x: number; y: number}` | | The point, `{x, y}`. |

**Returns:** `[number, number]`. The position as `[lng, lat]`.
<!-- ref:MapInstance.unproject:end -->

## `overlay`

`overlay` places an HTML element at a position on the map, as a marker, a label or a popup. For hundreds of places, use
a [symbol layer](../guide/markers-and-popups.md#show-a-list-of-places) instead.

<!-- ref:MapInstance.overlay:start -->
```ts
overlay(
  element: HTMLElement,
  options: OverlayOptions,
): MapOverlay
```

| Name | Type | Default | Description |
|---|---|---|---|
| `element` **required** | `HTMLElement` | | The element to place. |
| `options` **required** | [`OverlayOptions`](#overlayoptions) | | The position of the element, and whether it is a popup or can be dragged. |

**Returns:** [`MapOverlay`](#mapoverlay). An overlay with `update`, `patch` and `remove`.
<!-- ref:MapInstance.overlay:end -->

```js
import {createMap, defaultPin} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
let home = [-74.0065, 40.7085];
const pin = map.overlay(defaultPin({color: '#c0392b'}), {
  lngLat: home,
  anchor: 'bottom',
  draggable: true,
  onDragEnd: lngLat => {
    home = lngLat;
  },
});

const content = document.createElement('p');
content.textContent = 'Battery Park';
const popup = map.overlay(content, {
  lngLat: [-74.0165, 40.7033],
  popup: true,
  onClose: () => popup.remove(),
});
```

A popup with a close button closes on the Escape key while the keyboard focus is inside it.

### `OverlayOptions`

<!-- ref:OverlayOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `lngLat` **required** | `Position \| LivePointRef` | | The position of the element, `[lng, lat]`, or `{source, id}` of a live point. |
| `anchor` | `Anchor` | `'center'` for a marker, and above the position for a popup that has the space | The part of the element that is at the position: `'center'`, `'bottom'`, `'top-left'` and the other sides and corners. |
| `offset` | `PopupOffset` | | A distance in CSS pixels from the position, to the right and down. |
| `popup` | `boolean` | `false` | Whether the element is shown in a box with a tip that points to the position (a popup). |
| `onClose` | `() => void` | | Called when the user closes the popup. |
| `closeButton` | `boolean` | true when `onClose` is set, else false | Whether the popup has a button to close it. |
| `closeOnClick` | `boolean` | `false` | Whether a click on the map closes the popup. |
| `draggable` | `boolean` | `false` | Whether the user can drag the element. |
| `onDragStart` | `(lngLat: [number, number]) => void` | | Called with the position of the element, `[lng, lat]`, when a drag starts. |
| `onDrag` | `(lngLat: [number, number]) => void` | | Called with the position of the element, `[lng, lat]`, at each move of a drag. |
| `onDragEnd` | `(lngLat: [number, number]) => void` | | Called with the position where the element was dropped, `[lng, lat]`. |
| `occludedOpacity` | `number` | `0.2` | The opacity of a marker, from 0 to 1, while 3D terrain or the far side of the globe occludes its position. |
<!-- ref:OverlayOptions:end -->

Without `anchor`, a popup chooses the side that has space for it. To keep the same distance on every side, set `offset`
to one number, such as `offset: 16`. For a marker, `offset` is `[x, y]`.

A click on the map does not close a popup unless you set `closeOnClick`.

With `lngLat: {source: 'vans', id: 7}`, the element stays on a [live point](../guide/animation.md) while the point moves.

### `MapOverlay`

<!-- ref:MapOverlay:start -->
| Name | Type | Description |
|---|---|---|
| `update` | `(options: `[`OverlayOptions`](#overlayoptions)`) => void` | Replaces all options of the overlay with `options`. |
| `patch` | `(options: Partial<Omit<`[`OverlayOptions`](#overlayoptions)`, 'lngLat'>> & {lngLat?: `[`OverlayOptions`](#overlayoptions)`['lngLat']}) => void` | Changes only the options that `options` has, for example `patch({lngLat: [2.35, 48.86]})` to move a popup and keep its other options. |
| `remove` | `() => void` | Removes the element from the map. |
<!-- ref:MapOverlay:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});
const content = document.createElement('p');
content.textContent = 'Battery Park';
const popup = map.overlay(content, {
  lngLat: [-74.0165, 40.7033],
  popup: true,
  onClose: () => popup.remove(),
});
// Moves the popup. It keeps its content, its close button and its other
// options.
popup.patch({lngLat: [-74.0134, 40.7128]});
```

## `listen`

`listen` calls your function for each event of a type. It returns a function that stops the calls. See
[Events](events.md) for the types.

<!-- ref:MapInstance.listen:start -->
```ts
listen(type: K, fn: (event: MapEvents[K]) => void): () => void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `K` | | The name of an event of `MapEvents`, such as `'moveend'`. |
| `fn` **required** | `(event: `[`MapEvents`](events.md#mapevents)`[K]) => void` | | Called with the event. |

**Returns:** `() => void`. A function that stops the calls.
<!-- ref:MapInstance.listen:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
const stop = map.listen('moveend', () =>
  console.log(map.state.get().view.zoom),
);
```

## `once`

`once` waits for the next event of a type. Use `await map.once('idle')` to wait until the map is complete.

<!-- ref:MapInstance.once:start -->
```ts
once(type: K): Promise<MapEvents[K]>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `K` | | The name of an event of `MapEvents`, such as `'moveend'`. |

**Returns:** `Promise<`[`MapEvents`](events.md#mapevents)`[K]>`. A promise of the event. It rejects when the map is destroyed first.
<!-- ref:MapInstance.once:end -->

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
await map.once('idle');
```

`once('load')` resolves immediately on a map that has loaded, and `once('idle')` on a map that is idle.

## `container`

`map.container` is the HTML element that holds the map.

## See also

- [The description](description.md), for the fields of `update` and `patch`
- [Events](events.md), for the types of `listen` and `once`
- [Types](types.md), for positions, bounds and features
