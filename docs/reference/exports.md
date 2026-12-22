# Exports

The functions that `@map-jr/map-jr-gl` exports. [`createMap`](create-map.md#createmap) creates a map; the other
functions check the browser, set how the library loads, and prepare data. The types of the entry are on
[Types](types.md).

```js
import {createMap, points} from '@map-jr/map-jr-gl';

const stations = [{name: 'Bowling Green', lng: -74.0141, lat: 40.7047}];
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  sources: {
    stations: {
      type: 'geojson',
      data: points(stations, {lngLat: s => [s.lng, s.lat]}),
    },
  },
  layers: [
    {
      id: 'stations',
      type: 'circle',
      source: 'stations',
      paint: {'circle-radius': 6},
    },
  ],
});
```

## `MainExports`

<!-- ref:MainExports:start -->
| Name | Type | Description |
|---|---|---|
| `createMap` | `(container: HTMLElement \| string, spec: `[`MapDescription`](description.md#mapdescription)`) => `[`MapInstance`](map.md#mapinstance) | Creates a map in an element of the page from a description. |
| [`points`](#points) | `<R>(records: readonly R[], options: `[`PointsOptions`](#pointsoptions)`<R>) => PointCollection` | A `FeatureCollection` with a point for each record. |
| [`defaultPin`](#defaultpin) | `(options?: {color?: string; scale?: number}) => HTMLElement` | A pin for `overlay`, the default pin of `Marker` in the compat entry: a `div` with an SVG drop, 27 by 41 pixels at `scale` 1, filled with `color` (default `'#3fb1ce'`). |
| [`createStore`](#createstore) | `<T extends object>(value: T) => `[`Store`](#createstore)`<T>` | Creates a store of the kind that `state` of a map is, with `get`, `subscribe` and `set`. |
| [`addProtocol`](#addprotocol) | `(name: string, fn: ProtocolFunction) => void` | Loads each URL that starts with `name://` through `fn`, for every map of the page. |
| [`removeProtocol`](#removeprotocol) | `(name: string) => void` | Removes a protocol that `addProtocol` added. |
| [`supported`](#supported) | `() => boolean` | Whether this browser can show a map: it needs WebGL2. |
| [`configure`](#configure) | `(options: `[`LoadOptions`](#loadoptions)`) => void` | Sets how the library loads its workers, for the maps that are created after the call. |
| [`addProjection`](#addprojection) | `(crs: `[`ProjectionCRS`](#projectioncrs)` \| `[`FlatProjection`](#flatprojection)`) => void` | Registers a coordinate reference system as a projection, as `addProjection` of MapLibre GL JS 6. |
| [`removeProjection`](#removeprojection) | `(name: string) => void` | Removes a projection that `addProjection` registered, as `removeProjection` of MapLibre GL JS 6. |
| [`importScriptInWorkers`](#importscriptinworkers) | `(url: string \| URL) => Promise<void>` | Runs a script in each tile worker of the page, as `importScriptInWorkers` of MapLibre GL JS 6, and in each tile worker and engine worker that starts later. |
| [`querySource`](#querysource) | `(source: TileSourceInput, at: SourcePlace, options?: `[`StandaloneSourceOptions`](#querysource)`) => Promise<SourceFeatures>` | Returns the features of a vector source (MVT, MLT, PMTiles or TileJSON) at a place, read from its tiles, with no map. |
| [`queryElevation`](#queryelevation) | `(source: TileSourceInput, at: Position, options?: `[`ElevationOptions`](#limits-and-failures-of-the-standalone-queries)`) => Promise<`[`Elevation`](#limits-and-failures-of-the-standalone-queries)`>` | Returns the heights of a `raster-dem` source in meters, read from its tiles, with no map. |
<!-- ref:MainExports:end -->

## `points`

<!-- ref:MainExports.points:start -->
```ts
points(
  records: readonly R[],
  options: PointsOptions<R>,
): PointCollection
```

| Name | Type | Default | Description |
|---|---|---|---|
| `records` **required** | `readonly R[]` | | The records of the application, such as rows of a table. |
| `options` **required** | [`PointsOptions`](#pointsoptions)`<R>` | | How each record becomes a feature. |

**Returns:** `PointCollection`. A `FeatureCollection` of points.
<!-- ref:MainExports.points:end -->

A record whose position is not two finite numbers is left out. `points` needs no map, so a server can call it.

### `PointsOptions`

`R` is the type of a record.

<!-- ref:PointsOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `lngLat` **required** | `(record: R, index: number) => readonly number[] \| null \| undefined` | | The position of a record: `[lng, lat]`. |
| `id` | `(record: R, index: number) => string \| number \| undefined` | | The id of the feature of a record. |
| `properties` | `(record: R, index: number) => Record<string, unknown>` | | The properties of the feature of a record. |
<!-- ref:PointsOptions:end -->

## `defaultPin`

<!-- ref:MainExports.defaultPin:start -->
```ts
defaultPin(options?: {
  color?: string;
  scale?: number;
}): HTMLElement
```

| Name | Type | Default | Description |
|---|---|---|---|
| `options` | `{color?: string; scale?: number}` | | `color` is a CSS color, and `scale` multiplies the size (default 1). |

**Returns:** `HTMLElement`. A new element.
<!-- ref:MainExports.defaultPin:end -->

The tip of the pin is at the bottom, so place it with `anchor: 'bottom'` of [`overlay`](map.md#overlay). It needs
`document`, so call it in the browser and not during a render on a server.

## `createStore`

<!-- ref:MainExports.createStore:start -->
```ts
createStore(value: T): Store<T>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `value` **required** | `T` | | The first value. |

**Returns:** [`Store`](#createstore)`<T>`. The store.
<!-- ref:MainExports.createStore:end -->

The store has `get` and `subscribe` of [`Readable`](state.md#readable), and this method:

<!-- ref:Store:start -->
| Name | Type | Description |
|---|---|---|
| `set` | `(part: Partial<T>) => void` | Merges `part` into the value as a new object, and calls the subscribers when a field changed (compared with `Object.is`). |
<!-- ref:Store:end -->

```js
import {createStore} from '@map-jr/map-jr-gl';

const selection = createStore({station: null});
selection.subscribe(value => console.log(value.station));
selection.set({station: 'Bowling Green'});
```

## `querySource`

<!-- ref:MainExports.querySource:start -->
```ts
querySource(
  source: TileSourceInput,
  at: SourcePlace,
  options?: StandaloneSourceOptions,
): Promise<SourceFeatures>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `TileSourceInput` | | A `vector` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, and its other fields. |
| `at` **required** | `SourcePlace` | | A tile `{z, x, y}`, a rectangle `[west, south, east, north]` in degrees, or a position `[lng, lat]`. |
| `options` | [`StandaloneSourceOptions`](#querysource) | | `sourceLayers`, `filter`, `zoom`, `radius` (meters), `geometry`, and the request options. |

**Returns:** `Promise<SourceFeatures>`. A promise of the features, one for each id (with `geometry: true`, one for each tile that has a piece of it), with `attribution` and `errors`.
<!-- ref:MainExports.querySource:end -->

`querySource` reads the tiles of a `vector` source and returns their features as GeoJSON features in longitude and
latitude. It needs no map, canvas or style, and it runs in a page, a worker and Node.

Its code loads at the first call,
so a page that does not call it does not download it. On a page with a map, it uses the files of the map that the page
has loaded already and the protocols of [`addProtocol`](#addprotocol). On a page with no map, the first call also
downloads the file of the map that the queries share with it.

- At a tile, it reads that tile. A tile above the source's `maxzoom` is read from its ancestor at `maxzoom`, and a tile
  below `minzoom` rejects.
- At a rectangle or a position, it reads the tiles of zoom `zoom` (default the source's `maxzoom`) that the rectangle,
  or the circle of `radius` meters around the position, covers. A rectangle or a circle that crosses the antimeridian
  reads the tiles on both sides of it.
- A feature with an `id` is in the result once. With `geometry: true`, the result has one feature for each tile that
  has a piece of it, and each piece is cut at the edge of its tile with the buffer of the tile. The pieces are not
  joined, and each feature has the tile that it came from in `tile`. A feature without an `id` is given by the one tile
  that its bounding box touches, as in [`querySource`](map.md#querysource) of a map.
- The result has `attribution`, the attribution texts of the source, and `errors`, the failures of single tiles. The
  `attribution` option of the source wins over the one of its TileJSON, as on a map. A
  page or a server that shows the result shows this attribution.

```js
import {querySource} from '@map-jr/map-jr-gl';

const parks = await querySource(
  {url: 'https://tiles.openfreemap.org/planet'},
  [13.37, 52.5, 13.42, 52.53],
  {sourceLayers: ['park'], zoom: 14},
);
console.log(
  parks.map(f => f.properties.name),
  parks.attribution,
);
```

<!-- ref:StandaloneSourceOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `signal` | `AbortSignal` | | Aborts the call: the promise rejects with the reason of the signal, and the open requests stop. |
| `transformRequest` | `RequestTransform` | | As `transformRequest` of the description. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that makes the requests. |
| `requestTimeout` | `number` | `10000` | The time in ms of one request, with its body. |
| `timeout` | `number` | `30000` | The time in ms of the whole call. |
| `allowHosts` | `string[]` | | The host names that the call may request (without a scheme or a port). |
| `maxTiles` | `number` | 64 for `querySource`, 256 for `queryElevation` | The most tiles that one call loads. |
| `sourceLayers` | `string[]` | | The layers of the vector tiles to read. |
| `filter` | `FilterSpecification` | | A filter expression that each feature must pass. |
| `zoom` | `number` | the source's `maxzoom` | The zoom of the tiles for a rectangle or a position, rounded down and clamped to the source. |
| `radius` | `number` | `10` | At a position: the distance in meters within which a feature is found. |
| `geometry` | `boolean` | `false` | Gives each feature its geometry, and one feature for each tile that has a piece of it. |
<!-- ref:StandaloneSourceOptions:end -->

<!-- ref:SourceFeature:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `'Feature'` | | Always `'Feature'`. |
| `id` | `number \| string` | | The id of the feature in the tile, or the property that `promoteId` of the source names. |
| `geometry` **required** | `Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}> \| null` | | In longitude and latitude, the piece of the feature in its tile; `null` without `geometry: true`. |
| `properties` **required** | `Record<string, unknown>` | | The properties of the feature. |
| `sourceLayer` **required** | `string` | | The layer of the vector tile. |
| `tile` **required** | `{z: number; x: number; y: number}` | | The tile that the feature came from: the tile of the call, or the tile of the rectangle or the position that has the feature. |
<!-- ref:SourceFeature:end -->

## `queryElevation`

<!-- ref:MainExports.queryElevation:start -->
```ts
queryElevation(
  source: TileSourceInput,
  at: Position,
  options?: ElevationOptions,
): Promise<Elevation>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `TileSourceInput` | | A `raster-dem` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, `encoding`, and its other fields. |
| `at` **required** | `Position` | | A position `[lng, lat]`, a list of positions, or a GeoJSON `LineString`. |
| `options` | [`ElevationOptions`](#limits-and-failures-of-the-standalone-queries) | | `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options. |

```ts
queryElevation(
  source: TileSourceInput,
  at: readonly Position[],
  options?: ElevationOptions,
): Promise<Elevations>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `TileSourceInput` | | A `raster-dem` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, `encoding`, and its other fields. |
| `at` **required** | `readonly Position[]` | | A position `[lng, lat]`, a list of positions, or a GeoJSON `LineString`. |
| `options` | [`ElevationOptions`](#limits-and-failures-of-the-standalone-queries) | | `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options. |

```ts
queryElevation(
  source: TileSourceInput,
  at: {type: 'LineString'; coordinates: readonly Position[]},
  options?: ProfileOptions,
): Promise<ElevationProfile>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `source` **required** | `TileSourceInput` | | A `raster-dem` source as in a style: `url` (TileJSON or PMTiles) or `tiles`, `encoding`, and its other fields. |
| `at` **required** | `{type: 'LineString'; coordinates: readonly Position[]}` | | A position `[lng, lat]`, a list of positions, or a GeoJSON `LineString`. |
| `options` | `ProfileOptions` | | `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options. |

**Returns:** `Promise<`[`Elevation`](#limits-and-failures-of-the-standalone-queries)`>`. For a position, a promise of `{height, attribution, errors}` (the height is `null` where the tile has no data); for a list, a list of heights with `attribution` and `errors`; for a `LineString`, an `ElevationProfile`.
<!-- ref:MainExports.queryElevation:end -->

`queryElevation` reads the tiles of a `raster-dem` source and returns heights in meters. Like `querySource`, it needs
no map and runs in a page, a worker and Node. The height is not multiplied by the `exaggeration` of 3D terrain, and a
position whose tile has no data (HTTP 204) gives `null`.

Where the server has no tile (HTTP 404, or no tile in a PMTiles archive), the height is read from the nearest ancestor
tile that exists, down to the `minzoom` of the source and at most 10 levels, and it is `null` only where no level has
the tile. A server error (HTTP 5xx) or a refused host does not fall back: the tile is in `errors`. For a `LineString`,
`zooms` gives the zoom that each sample was read from.

- The tiles have the zoom `zoom`, or the source's `maxzoom`, rounded down and clamped to the zoom range of the source,
  as [`queryElevation`](map.md#queryelevation) of a map reads them. Each height is sampled bilinearly in its tile.
- For a `LineString`, the result is an `ElevationProfile` (its members are in the table below). Each vertex is a sample. With
  `spacing`, the points between two vertices at each multiple of `spacing` meters from the start of the segment are
  samples too. The points lie on a straight line in longitude and latitude, and a segment that crosses the
  antimeridian takes the short way around the globe. `distances` is the length along the line from the start, and `ascent` and `descent` add the rises and
  the falls between samples. Both depend on `spacing` and on the zoom: a smaller `spacing` finds more of the small
  rises.
- In a browser, the browser decodes the tile images. Where there is no browser that can decode them (Node, a worker
  without `OffscreenCanvas`), a built-in decoder reads PNG and lossless WebP, and `decodeImage` decodes another format.
- The result for a list of positions and for a `LineString` has `attribution` and `errors`, as the result of
  `querySource` has. A page or a server that shows the result shows this attribution. The result for one position is
  an object `{height, attribution, errors}` (its members are in the table below), and `height` is `null` where the
  tile has no data or failed.

```js
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  url: 'https://tiles.mapterhorn.com/tilejson.json',
  encoding: 'terrarium',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.75, 45.98],
  ],
};
const profile = await queryElevation(dem, route, {spacing: 50, zoom: 12});
console.log(`${Math.round(profile.ascent)} m up`, profile.attribution);
```

### Limits and failures of the standalone queries

Both functions bound the work of one call, because a source can come from another party.

| Limit | Default | When it is exceeded |
|---|---|---|
| `maxTiles` | 64 for `querySource`, 256 for `queryElevation` | The call rejects before any request, and the message gives the exact number of tiles and names the highest zoom that fits. The error has the fields `needed`, `zoom`, `maxTiles` and `fitZoom`. |
| `maxSamples` | 100,000 | `queryElevation` rejects before any request. |
| `timeout` | 30,000 ms for the whole call | The call rejects. |
| `requestTimeout` | 10,000 ms for one request | That tile fails. |
| The bytes and the pixels of one tile | 32 MB, 4096 x 4096 pixels | That tile fails. |

The error of the tile limit (`E24435`, or `E194435` with `maxTiles: 0`) has these fields, so that a caller can retry without
reading the message:

| Field | Type | Meaning |
|---|---|---|
| `needed` | `number` | The tiles that the call needs at `zoom`. |
| `zoom` | `number` | The zoom of the call. |
| `maxTiles` | `number` | The limit that applied: the option, or 10000 for `maxTiles: 0`. |
| `fitZoom` | `number` or `null` | The highest zoom below `zoom` whose tiles fit, or `null` when no zoom down to the `minzoom` of the source fits. |

```js
import {queryElevation} from '@map-jr/map-jr-gl';

const dem = {
  url: 'https://tiles.mapterhorn.com/tilejson.json',
  encoding: 'terrarium',
};
const route = {
  type: 'LineString',
  coordinates: [
    [7.6, 46.0],
    [7.75, 45.98],
  ],
};
try {
  await queryElevation(dem, route, {spacing: 50, maxTiles: 4});
} catch (e) {
  if (e.fitZoom == null) throw e;
  await queryElevation(dem, route, {spacing: 50, maxTiles: 4, zoom: e.fitZoom});
}
```

`0` sets no limit for `timeout` and `requestTimeout`. `maxTiles: 0` and `maxSamples: 0` lift the default limit, but a
call still rejects before any request when it needs more than 10,000 tiles or has more than 1,000,000 samples, with a
message that says so.

A tile that fails does not reject
the call: its features are missing, its heights are `null`, and its error is in `errors`. The call rejects when the
source cannot be read (its TileJSON or the header of its PMTiles archive), when an argument is wrong, when a limit is
exceeded, and when every tile fails. `signal` aborts the call, and the promise rejects with the reason of the signal.

The requests follow the order of a map: `transformRequest` first (the resource type is `'Source'` for the TileJSON and
`'Tile'` for a tile), then a protocol of `addProtocol` for the scheme of the URL, and then `fetch`. With `allowHosts`,
a request to a host that is not in the list fails, and a redirect is checked before it is followed.

A call keeps no tile after it ends, and it shares no tile with a map: the HTTP cache of the browser serves a tile that a map has
loaded already.

<!-- ref:ElevationOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `signal` | `AbortSignal` | | Aborts the call: the promise rejects with the reason of the signal, and the open requests stop. |
| `transformRequest` | `RequestTransform` | | As `transformRequest` of the description. |
| `fetch` | `typeof fetch` | `globalThis.fetch` | The function that makes the requests. |
| `requestTimeout` | `number` | `10000` | The time in ms of one request, with its body. |
| `timeout` | `number` | `30000` | The time in ms of the whole call. |
| `allowHosts` | `string[]` | | The host names that the call may request (without a scheme or a port). |
| `maxTiles` | `number` | 64 for `querySource`, 256 for `queryElevation` | The most tiles that one call loads. |
| `zoom` | `number` | the source's `maxzoom` | The zoom of the DEM tiles, rounded down and clamped to the source. |
| `decodeImage` | `ImageDecoder` | | Decodes a tile image that is not PNG or lossless WebP where there is no browser to decode it (Node, a worker without `OffscreenCanvas`). |
| `maxSamples` | `number` | `100000` | The most samples of one call. |
<!-- ref:ElevationOptions:end -->

<!-- ref:Elevation:start -->
| Name | Type | Description |
|---|---|---|
| `height` | `number \| null` | The height in meters, or `null` where the tile has no data or failed. |
<!-- ref:Elevation:end -->

<!-- ref:ElevationProfile:start -->
| Name | Type | Description |
|---|---|---|
| `positions` | `[number, number, number \| null][]` | `[lng, lat, elevation]` for each sample; the height is `null` where the tile has no data. |
| `distances` | `number[]` | The distance in meters of each sample from the start, along the line, on a sphere of radius 6371008.8 m. |
| `ascent` | `number` | The sum of the rises between samples, in meters. |
| `descent` | `number` | The sum of the falls between samples, in meters (a positive number). |
| `zoom` | `number` | The zoom of the tiles that the call started with. |
| `zooms` | `(number \| null)[]` | The zoom of the tile that each sample was read from: `zoom`, or a lower zoom where the server has no tile at `zoom` (down to the `minzoom` of the source, at most 10 levels). |
<!-- ref:ElevationProfile:end -->

## `addProtocol`

<!-- ref:MainExports.addProtocol:start -->
```ts
addProtocol(name: string, fn: ProtocolFunction): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The scheme of the URLs, without `://`. |
| `fn` **required** | `ProtocolFunction` | | The function that returns the data of a request. |

**Returns:** `void`.
<!-- ref:MainExports.addProtocol:end -->

`fn` takes the arguments of `addProtocol` of MapLibre GL JS:

```ts
type ProtocolFunction = (
  request: {url: string; type?: string; headers?: Record<string, string>},
  abort: AbortController,
) => Promise<{data: unknown}>;
```

- `request.url` is the URL as the style or the TileJSON has it, after [`transformRequest`](description.md#transformrequest), also when it has another URL inside, such as
  `cog://https://example.com/a.tif`.
- `abort` is aborted when the map is removed, and when a newer `setData` of a GeoJSON source replaces the request. A
  tile request that is no longer needed is not aborted. After an abort, the map ignores the result of `fn`.
- `data` is an `ArrayBuffer`, a typed array, a string, or an object, which the map converts to JSON.

| Request | `type` | `data` |
|---|---|---|
| A tile of a `raster` or `raster-dem` source, an image (`loadImage`, `addImage` with a URL, an `image` source), the image of a sprite | `'image'`, with `headers.accept` `image/webp,*/*` | The bytes of an image file, an `ImageBitmap` or an `HTMLImageElement`. The map copies the image. |
| A tile of a `vector` source, a range of glyphs (`glyphs`), a font file (`font-faces`) | `'arrayBuffer'` | The bytes of the file. |
| A style, a TileJSON, GeoJSON, the JSON of a sprite | `'json'` | An object, a string or bytes. |

The protocols are the same for every map of the page, and a map that exists already uses a protocol added later. The
map reads PMTiles URLs (`….pmtiles` and `pmtiles://…`) itself, and `addProtocol('pmtiles', fn)` has no effect.

```js
import {addProtocol, createMap} from '@map-jr/map-jr-gl';

addProtocol('styles', async ({url}, abort) => {
  const response = await fetch(
    url.replace('styles://', 'https://styles.map-jr.org/'),
    {signal: abort.signal},
  );
  return {data: await response.arrayBuffer()};
});
const map = createMap('map', {style: 'styles://1/elevation-zero.json'});
```

## `removeProtocol`

<!-- ref:MainExports.removeProtocol:start -->
```ts
removeProtocol(name: string): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The scheme of the URLs, without `://`. |

**Returns:** `void`.
<!-- ref:MainExports.removeProtocol:end -->

## `supported`

<!-- ref:MainExports.supported:start -->
```ts
supported(): boolean
```

**Returns:** `boolean`.
<!-- ref:MainExports.supported:end -->

Later calls return the result of the first call. `supported` does not test whether a worker can render: where a
worker cannot, the map renders on the main thread. See
[A browser without WebGL2](create-map.md#a-browser-without-webgl2) for what a map does without WebGL2.

## `configure`

<!-- ref:MainExports.configure:start -->
```ts
configure(options: LoadOptions): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`LoadOptions`](#loadoptions) | | The options to set. |

**Returns:** `void`.
<!-- ref:MainExports.configure:end -->

`renderer` of a description overrides `renderer` of `configure`.

> [!NOTE]
> A change of `tileWorkers` has no effect while a map of the page uses workers of the same `workerUrl` or
> `createWorker`. To change it, destroy every map of the page, call `configure`, and create the maps again. The development build of `configure` warns once ([E1630](messages.md#e1630)).

See [Loading](../guide/loading.md) for the worker file.

```js
import {configure, createMap} from '@map-jr/map-jr-gl';

configure({tileWorkers: 2});
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
```

### `LoadOptions`

<!-- ref:LoadOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `workerUrl` | `string \| URL` | the file next to the module of the library | The URL of the worker file, `map-jr-gl-worker.js`. |
| `createWorker` | `() => Worker` | | A function that creates the worker, for a bundler that imports workers its own way (`new Worker(new URL(...))`, `?worker` of Vite). |
| `tileWorkers` | `number` | 1 on a phone; on other devices the number of CPU cores less 2, from 1 to 4 | The number of workers that parse tiles, shared by all maps of the page. |
| `renderer` | `Renderer` | `'auto'` | The thread that renders a map whose description has no `renderer`. |
<!-- ref:LoadOptions:end -->

## `addProjection`

<!-- ref:MainExports.addProjection:start -->
```ts
addProjection(crs: ProjectionCRS | FlatProjection): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `crs` **required** | [`ProjectionCRS`](#projectioncrs)` \| `[`FlatProjection`](#flatprojection) | | The name, the converter, and the tile grid or the GLSL. |

**Returns:** `void`.
<!-- ref:MainExports.addProjection:end -->

`addProjection` registers a coordinate reference system (CRS) under a name, as `addProjection` of MapLibre GL JS 6
does. A style then names it in the root property `projection` (`{type: 'EPSG:3413'}`), and the field
[`projection`](description.md#projection) of the description and `setProjection` of the compat entry take it too. The
registry is the same for every map of the page.

- The tiles of every source must come in the tile grid of `tileMatrixSet`. The map does not project the content of a
  tile again. A WMS server that speaks the CRS fills the token `{bbox}` of a tile URL with the edges of each tile in the
  units of the CRS.
- Markers, popups, `project`, `unproject` and the queries take lng/lat as on any other map, and the map converts them
  with `projection`.
- The map has no copies of the world. The center of the map stays inside the square of tile 0/0/0, and the view can
  show the space around it, as in MapLibre GL JS. With `maxBounds`, the view stays inside the bounds.
- A map in such a projection renders on the main thread. A map that renders in a worker moves to the main thread when
  its style gets such a projection.
- The map draws a GeoJSON source in the projection only when the projection has `definition` and a script of
  [`importScriptInWorkers`](#importscriptinworkers) sets a projection handler. Without them, the source is drawn in
  the wrong place, and the map warns once.
- The scale control measures the distance on the ground between the two ends of its bar at the center of the map, as
  in MapLibre GL JS.

The name needs a colon (`EPSG:3413`, `custom:floor-plan`): names without a colon are for the built-in projections.
3D terrain, the expression `within` and custom layers are not adapted to such a projection (see
[Differences from MapLibre GL JS](maplibre-differences.md)).

`addProjection` does not throw where MapLibre GL JS throws. Each of these mistakes writes an error, and the projection
is not registered:

- a name without a colon, or a name that is registered already;
- a converter without `forward` and `inverse`;
- a `tileMatrixSet` without an `origin`, or with an `extentAtZoom0` that is not above 0, and no `glsl`.

```js
import proj4 from 'proj4';
import {addProjection, createMap} from '@map-jr/map-jr-gl';

// NSIDC Sea Ice Polar Stereographic North, in the tile grid in which NASA GIBS
// serves it.
addProjection({
  name: 'EPSG:3413',
  projection: proj4(
    'EPSG:4326',
    '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs',
  ),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
const map = createMap('map', {
  style: {
    version: 8,
    projection: {type: 'EPSG:3413'},
    sources: {
      'blue-marble': {
        type: 'raster',
        tiles: [
          'https://gibs.earthdata.nasa.gov/wms/epsg3413/best/wms.cgi?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&SRS=EPSG:3413&BBOX={bbox}&WIDTH=512&HEIGHT=512&FORMAT=image/png&LAYERS=BlueMarble_ShadedRelief_Bathymetry',
        ],
        tileSize: 512,
        maxzoom: 6,
        attribution: 'Imagery: NASA GIBS',
      },
    },
    layers: [{id: 'blue-marble', type: 'raster', source: 'blue-marble'}],
  },
  initialView: {center: [-40, 78], zoom: 1.2},
});
```

### A projection of the world without a tile grid

A projection that has `glsl` and no `tileMatrixSet` (a [`FlatProjection`](#flatprojection)) is a projection of the
whole world in which the map draws the Mercator tiles of the sources, as it draws
[`equal-earth` and `equirectangular`](../recipes/equal-earth.md). MapLibre GL JS does not have this form: its
`addProjection` needs `tileMatrixSet`. Every call that MapLibre GL JS accepts means the same here.

- `projection` is the converter, as for a CRS. `forward([lng, lat])` takes degrees and returns `[x, y]` in meters,
  with y to the north, and `inverse` goes back. A converter of proj4 has this form
  (`proj4('EPSG:4326', '+proj=moll')`). The map calls `forward` with the longitude from the central meridian, from
  -180 to 180, so the projection must be centered on longitude 0 (`+lon_0=0`).
- The map reads the meters on a sphere of radius 6,371,008.8 m. A projection on another radius, such as the radius
  6,378,137 m of proj4 for WGS 84, is drawn larger by the ratio of the two (0.11 % for proj4). Markers, `project`,
  `unproject` and the labels use the same ratio, so they stay where the map draws.
- Where `inverse` gives `null`, a value that is not finite, a place that `forward` does not take back to the point,
  or an error, the point is outside the world. `unproject` then gives the place of the edge on the line from the point
  to the image of 0, 0.
- `glsl` is the body of `forward` in GLSL ES 3.00. It reads the floats `lng` and `lat` (degrees) and returns a `vec2`
  with the same x and y as `forward`, in the same meters. It can declare local variables and use loops and the
  functions of GLSL, but it cannot declare functions. The library does not compare it with `forward`: where the two
  differ, labels, queries and `unproject` miss what the map draws.
- The map behaves as in `equal-earth`. The central meridian is the longitude of the center of the view, the map turns
  into Mercator between zoom 4 and 8 (an `interpolate` on `zoom` with `mercator` changes the range), and the scale at
  the center is that of Mercator at the same zoom. The map has copies of the world as in Mercator.
- A map in such a projection renders in a worker when the projection has `definition` and a script of
  [`importScriptInWorkers`](#importscriptinworkers) sets a projection handler. Otherwise it renders on the main thread, and a map that asked for
  `renderer: 'worker'` warns once (E798). A handler that throws for `definition` moves the map to the main thread
  with the same warning. The server renderer draws Mercator.

When the map first draws the projection, GLSL that does not compile writes one error with the log of the compiler
(E42825). The page then forgets the projection, and the map draws
Mercator. These mistakes also write an error, and the projection is not registered:

- a `forward` that throws (E52825);
- a `forward` that does not give two finite numbers at a point of a grid of 30 by 15 degrees over the world (E32825).
  The grid has the meridian at 180, and it ends 0.1 degrees before each pole, so a projection can have no single
  point at the pole itself.

A projection with both `tileMatrixSet` and `glsl` is a CRS, and a warning says that `glsl` has no effect (E22825).

```js
import proj4 from 'proj4';
import {
  addProjection,
  createMap,
  importScriptInWorkers,
} from '@map-jr/map-jr-gl';

const definition = '+proj=moll +lon_0=0 +R=6371008.8 +units=m';
// Mollweide: the angle t solves 2t + sin 2t = π sin φ (Snyder 1987, p. 251).
addProjection({
  name: 'ESRI:54009',
  projection: proj4('EPSG:4326', definition),
  definition,
  glsl: `
    float p = radians(lat), t = p;
    for (int i = 0; i < 20; i++) {
      float d = 2.0 + 2.0 * cos(2.0 * t);
      if (d < 1e-6) break;
      t -= (2.0 * t + sin(2.0 * t) - 3.141592653589793 * sin(p)) / d;
    }
    vec2 xy = vec2(0.90031632 * radians(lng) * cos(t), 1.41421356 * sin(t));
    return 6371008.8 * xy;
  `,
});
// The workers create the same converter from the definition, so that the map
// can render in a worker.
const handler = new Blob(
  [
    `
  import proj4 from 'https://cdn.jsdelivr.net/npm/proj4@2.15.0/+esm';
  self.setProjectionHandler(definition => proj4(definition));
`,
  ],
  {type: 'text/javascript'},
);
await importScriptInWorkers(URL.createObjectURL(handler));
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  projection: {type: 'ESRI:54009'},
  initialView: {center: [10, 20], zoom: 0.5},
});
```

### `ProjectionCRS`

<!-- ref:ProjectionCRS:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name, with a colon (`EPSG:3413`), as `projection.type` of the style gives it. |
| `projection` **required** | `ProjectionConverter` | | The converter between lng/lat and the coordinates of the CRS. |
| `tileMatrixSet` **required** | [`TileMatrixSet`](#tilematrixset) | | The tile grid of the tiles of the map, in the coordinates of the CRS. |
| `definition` | `string` | | The text that the projection handler of the tile workers turns into a converter, for GeoJSON sources (`importScriptInWorkers`). |
<!-- ref:ProjectionCRS:end -->

### `FlatProjection`

<!-- ref:FlatProjection:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name, with a colon (`ESRI:54009`, `custom:mollweide`), as `projection.type` of the style gives it. |
| `projection` **required** | `ProjectionConverter` | | The converter between lng/lat (degrees) and x, y in meters on a sphere of radius 6,371,008.8 m, y to the north, as proj4('EPSG:4326', definition) gives. |
| `glsl` **required** | `string` | | The body of `forward` in GLSL ES 3.00: it reads the floats `lng` and `lat` (degrees) and returns a `vec2` with the same x and y as `forward`. |
| `definition` | `string` | | The text from which the projection handler of the workers makes the same converter (`self.setProjectionHandler()` in a script of `importScriptInWorkers`). |
<!-- ref:FlatProjection:end -->

### `TileMatrixSet`

<!-- ref:TileMatrixSet:start -->
| Name | Type | Description |
|---|---|---|
| `origin` | `number[]` | The top-left corner of tile 0/0/0, [x, y] in the units of the CRS. |
| `extentAtZoom0` | `number` | The width of tile 0/0/0 in the units of the CRS. |
<!-- ref:TileMatrixSet:end -->

`projection` is any object with `forward` and `inverse`, as `proj4(from, to)` returns: `forward([lng, lat])` gives
`[x, y]` in the units of the CRS, and `inverse` goes back. Where `inverse` has no answer (past the edge of the CRS), the
map uses the nearest position inside the square of tile 0/0/0 that has one.

## `removeProjection`

<!-- ref:MainExports.removeProjection:start -->
```ts
removeProjection(name: string): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name of the projection. |

**Returns:** `void`.
<!-- ref:MainExports.removeProjection:end -->

## `importScriptInWorkers`

<!-- ref:MainExports.importScriptInWorkers:start -->
```ts
importScriptInWorkers(url: string | URL): Promise<void>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `url` **required** | `string \| URL` | | The URL of the script, which can be a `blob:` URL. |

**Returns:** `Promise<void>`. A promise that resolves when each tile worker that runs now has run the script, and rejects when one could not. Before the first map, no tile worker runs, and the promise resolves at once: a failure then writes an error.
<!-- ref:MainExports.importScriptInWorkers:end -->

The workers of this library have one function for such a script, as in MapLibre GL JS 6:
`self.setProjectionHandler(fn)`, where `fn` takes the `definition` of a projection of
[`addProjection`](#addprojection) and returns its converter.

- A GeoJSON source in a CRS needs it.
- A map in a [projection without a tile grid](#a-projection-of-the-world-without-a-tile-grid) needs it to render in a
  worker.

Other functions of the workers of MapLibre GL JS (`addProtocol`, `registerWorkerSource`) do not exist here,
and a script that calls one fails. A protocol of [`addProtocol`](#addprotocol) runs on the page and needs no script.

A file `.mjs`, or a script with a line that starts with `import` or `export`, runs as a module. Each URL runs once in
each worker. Call `importScriptInWorkers` before the first map is created: a GeoJSON source then waits for the script.

```js
import proj4 from 'proj4';
import {
  addProjection,
  createMap,
  importScriptInWorkers,
} from '@map-jr/map-jr-gl';

// The tile workers build the projection from its definition with proj4.
const handler = new Blob(
  [
    `
  import proj4 from 'https://cdn.jsdelivr.net/npm/proj4@2.15.0/+esm';
  self.setProjectionHandler(definition => proj4(definition));
`,
  ],
  {type: 'text/javascript'},
);
await importScriptInWorkers(URL.createObjectURL(handler));

const epsg3413 =
  '+proj=stere +lat_0=90 +lat_ts=70 +lon_0=-45 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs';
addProjection({
  name: 'EPSG:3413',
  definition: epsg3413,
  projection: proj4('EPSG:4326', epsg3413),
  tileMatrixSet: {origin: [-4194304, 4194304], extentAtZoom0: 8388608},
});
const map = createMap('map', {
  style: {
    version: 8,
    projection: {type: 'EPSG:3413'},
    sources: {
      places: {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {name: 'Longyearbyen'},
          geometry: {type: 'Point', coordinates: [15.63, 78.22]},
        },
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: {'background-color': '#dde6ee'},
      },
      {
        id: 'places',
        type: 'circle',
        source: 'places',
        paint: {'circle-radius': 7, 'circle-color': '#e8590c'},
      },
    ],
  },
  initialView: {center: [-40, 78], zoom: 1.2},
});
```

## See also

- [Create a map](create-map.md) for `createMap`.
- [Types](types.md) for the types that the entry exports.
