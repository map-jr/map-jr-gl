# Functions

`@map-jr/map-jr-gl` exports [`createMap`](create-map.md) and the functions on this page. They prepare data, read tiles
without a map, and set how the library loads.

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
| [`importScriptInWorkers`](#importscriptinworkers) | `(url: string \| URL) => Promise<void>` | Runs a script in the workers of the map, as `importScriptInWorkers` of MapLibre GL JS 6. |
| [`querySource`](#querysource) | `(source: TileSourceInput, at: SourcePlace, options?: `[`StandaloneSourceOptions`](#standalonesourceoptions)`) => Promise<SourceFeatures>` | Returns the features of a vector source (MVT, MLT, PMTiles or TileJSON) at a place, read from its tiles, with no map. |
| [`queryElevation`](#queryelevation) | `(source: TileSourceInput, at: Position, options?: `[`ElevationOptions`](#elevationoptions)`) => Promise<`[`Elevation`](#elevation)`>` | Returns the heights of a `raster-dem` source in meters, read from its tiles, with no map. |
<!-- ref:MainExports:end -->

## `points`

`points` creates GeoJSON points from an array of your own records, for a source in [`data`](description.md#data).

<!-- ref:MainExports.points:start -->
```ts
points(
  records: readonly R[],
  options: PointsOptions<R>,
): PointCollection
```

| Name | Type | Default | Description |
|---|---|---|---|
| `records` **required** | `readonly R[]` | | The records of your app, such as the rows of a table. |
| `options` **required** | [`PointsOptions`](#pointsoptions)`<R>` | | How each record becomes a feature. |

**Returns:** `PointCollection`. A `FeatureCollection` of points.
<!-- ref:MainExports.points:end -->

A record without a valid position is left out.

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

### `PointsOptions`

<!-- ref:PointsOptions:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `lngLat` **required** | `(record: R, index: number) => readonly number[] \| null \| undefined` | | The position of a record: `[lng, lat]`. |
| `id` | `(record: R, index: number) => string \| number \| undefined` | | The id of the record's feature. |
| `properties` | `(record: R, index: number) => Record<string, unknown>` | | The properties of the record's feature. |
<!-- ref:PointsOptions:end -->

## `defaultPin`

`defaultPin` creates the pin that a marker shows by default. Pass it to [`map.overlay`](map.md#overlay) with
`anchor: 'bottom'`, because the tip of the pin is at the bottom.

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

## `createStore`

`createStore` creates a store like [`map.state`](state.md#readable) for the state of your own app, such as the selected
place.

<!-- ref:MainExports.createStore:start -->
```ts
createStore(value: T): Store<T>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `value` **required** | `T` | | The first value. |

**Returns:** [`Store`](#createstore)`<T>`. The store.
<!-- ref:MainExports.createStore:end -->

The store has the methods `get` and `subscribe`, and `set` to change the value:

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

`querySource` returns the features in the tiles of a vector source, without a map. You can call it in a browser, in a
worker and in Node.js. See [Query without a map](../guide/clicks-and-queries.md#query-without-a-map) for examples.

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
| `options` | [`StandaloneSourceOptions`](#standalonesourceoptions) | | `sourceLayers`, `filter`, `zoom`, `radius` (meters), `geometry`, and the request options. |

**Returns:** `Promise<SourceFeatures>`. A promise of the features, one for each id (with `geometry: true`, one for each tile that has a piece of it), with `attribution` and `errors`.
<!-- ref:MainExports.querySource:end -->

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

A feature with an id is in the result once. With `geometry: true`, the result has a feature for each tile that contains
a part of it. Show the `attribution` of the result next to the data.

Calls on one PMTiles archive share its directories for a minute. Pass the same `fetch` function to each call, because
calls with another `fetch` or other headers read them again.

### `StandaloneSourceOptions`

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

### `SourceFeature`

<!-- ref:SourceFeature:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `type` **required** | `'Feature'` | | Always `'Feature'`. |
| `id` | `number \| string` | | The id of the feature in the tile, or the property that `promoteId` of the source names. |
| `geometry` **required** | `Exclude<GeoJSONGeometry, {type: 'GeometryCollection'}> \| null` | | The part of the feature in its tile, in longitude and latitude, or `null` without `geometry: true`. |
| `properties` **required** | `Record<string, unknown>` | | The properties of the feature. |
| `sourceLayer` **required** | `string` | | The layer of the vector tile. |
| `tile` **required** | `{z: number; x: number; y: number}` | | The tile that the feature came from: the tile of the call, or the tile of the rectangle or the position that has the feature. |
<!-- ref:SourceFeature:end -->

## `queryElevation`

`queryElevation` returns heights in meters from an elevation source, without a map. Pass a position, a list of
positions, or a `LineString` for the profile of a route.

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
| `options` | [`ElevationOptions`](#elevationoptions) | | `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options. |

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
| `options` | [`ElevationOptions`](#elevationoptions) | | `zoom`, `spacing` (meters, for a `LineString`), `decodeImage`, `maxSamples`, and the request options. |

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

**Returns:** `Promise<`[`Elevation`](#elevation)`>`. A promise of `{height, attribution, errors}` for a position, of a list of heights for a list, and of an `ElevationProfile` for a `LineString`.
<!-- ref:MainExports.queryElevation:end -->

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

The height is `null` where the source has no data. A smaller `spacing` finds more of the small rises, so `ascent` and
`descent` become larger.

### `ElevationOptions`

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

### `ProfileOptions`

For a `LineString`, `queryElevation` accepts the options of [`ElevationOptions`](#elevationoptions) and `spacing`, the
largest distance in meters between two samples. By default, the result has a height only for each position of
`coordinates`.

### `Elevation`

<!-- ref:Elevation:start -->
| Name | Type | Description |
|---|---|---|
| `height` | `number \| null` | The height in meters, or `null` where the tile has no data or failed. |
<!-- ref:Elevation:end -->

### `attribution` and `errors`

Every result of `querySource` and `queryElevation` also has these two properties, and so do the arrays `SourceFeatures`
and `Elevations`:

| Name | Type | Description |
|---|---|---|
| `attribution` | `string[]` | The attribution of the source. Show it with the result. |
| `errors` | `Error[]` | The tiles that failed to load. Their features are missing, and their heights are `null`. |

### `ElevationProfile`

<!-- ref:ElevationProfile:start -->
| Name | Type | Description |
|---|---|---|
| `positions` | `[number, number, number \| null][]` | `[lng, lat, elevation]` for each sample. |
| `distances` | `number[]` | The distance in meters of each sample from the start, along the line, on a sphere of radius 6371008.8 m. |
| `ascent` | `number` | The sum of the rises between samples, in meters. |
| `descent` | `number` | The sum of the falls between samples, in meters (a positive number). |
| `zoom` | `number` | The zoom of the tiles that the call started with. |
| `zooms` | `(number \| null)[]` | The zoom at which each sample was read. |
<!-- ref:ElevationProfile:end -->

## Limits and failures of the standalone queries

A call that needs more than `maxTiles` tiles rejects before it requests anything. The error has `fitZoom`, the highest
zoom at which the call fits, so you can try again with a lower zoom:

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

When one tile fails, the call still returns the other results, and lists the error of that tile in `errors`. The call
rejects when it cannot read the source, when an argument is wrong, or when every tile fails.

On a server that queries sources from your users, set `allowHosts` to the hosts that the call can request.

## `addProtocol`

`addProtocol` loads every URL that starts with `name://` through your own function. Use it for tiles from a local
database, or for a server that needs a special request.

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

Your function receives the request and returns the data. `request.type` says which data the map expects:

| `request.type` | The request | What to return in `data` |
|---|---|---|
| `'image'` | A raster or elevation tile, or an image | The bytes of the image file, an `ImageBitmap` or an `HTMLImageElement` |
| `'arrayBuffer'` | A vector tile or a font | The bytes of the file |
| `'json'` | A style, a TileJSON or GeoJSON | An object, a string or bytes |

The protocol applies to every map of the page. PMTiles archives need no protocol: write the URL of the `.pmtiles` file
in the source.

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

`supported` returns `false` in a browser that cannot show a map. See
[A browser without WebGL2](create-map.md#a-browser-without-webgl2) for an example.

<!-- ref:MainExports.supported:start -->
```ts
supported(): boolean
```

**Returns:** `boolean`.
<!-- ref:MainExports.supported:end -->

## `configure`

`configure` sets how the library loads its files. Call it before you create the first map. See [Loading](loading.md) to
serve the worker files yourself.

<!-- ref:MainExports.configure:start -->
```ts
configure(options: LoadOptions): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `options` **required** | [`LoadOptions`](#loadoptions) | | The options to set. |

**Returns:** `void`.
<!-- ref:MainExports.configure:end -->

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
| `workerUrl` | `string \| URL` | the file next to the page script | The address of `map-jr-gl-worker.js`. |
| `createWorker` | `() => Worker` | | A function that starts the worker, for a bundler with its own syntax for workers. |
| `tileWorkers` | `number` | 1 on a phone, and up to 4 on other devices | The number of workers that prepare tiles, for all maps of the page. |
| `renderer` | `Renderer` | `'auto'` | Where a map draws: in a worker or on the main thread. |
<!-- ref:LoadOptions:end -->

## `addProjection`

`addProjection` adds a projection to the [built-in projections](description.md#projection), for example for polar maps.
The tiles of the map must come in the same projection. Use a library such as proj4 to convert the positions.

<!-- ref:MainExports.addProjection:start -->
```ts
addProjection(crs: ProjectionCRS | FlatProjection): void
```

| Name | Type | Default | Description |
|---|---|---|---|
| `crs` **required** | [`ProjectionCRS`](#projectioncrs)` \| `[`FlatProjection`](#flatprojection) | | The name, the converter, and the tile grid or the GLSL. |

**Returns:** `void`.
<!-- ref:MainExports.addProjection:end -->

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

The name of the projection needs a colon, such as `EPSG:3413` or `custom:floor-plan`. To draw GeoJSON in this
projection, also call [`importScriptInWorkers`](#importscriptinworkers). A map in this projection has no 3D terrain.

### `ProjectionCRS`

<!-- ref:ProjectionCRS:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name, with a colon (`EPSG:3413`), as `projection.type` of the style gives it. |
| `projection` **required** | `ProjectionConverter` | | The converter between lng/lat and the coordinates of the CRS. |
| `tileMatrixSet` **required** | [`TileMatrixSet`](#tilematrixset) | | The grid of the map's tiles, in the units of the projection. |
| `definition` | `string` | | A text that names the projection, for the script of `importScriptInWorkers`. |
<!-- ref:ProjectionCRS:end -->

`projection` is an object with the functions `forward` and `inverse`. `forward([lng, lat])` returns `[x, y]` in the
units of the projection, and `inverse` converts back. `proj4(from, to)` returns such an object.

### `TileMatrixSet`

<!-- ref:TileMatrixSet:start -->
| Name | Type | Description |
|---|---|---|
| `origin` | `number[]` | The top-left corner of tile 0/0/0, [x, y] in the units of the CRS. |
| `extentAtZoom0` | `number` | The width of tile 0/0/0 in the units of the CRS. |
<!-- ref:TileMatrixSet:end -->

## A projection of the world without a tile grid

A map can draw the usual tiles of a style in another projection of the whole world, such as Robinson or Winkel Tripel.
Write the projection as GLSL code and leave out `tileMatrixSet`. The map then works as with
[Equal Earth](../examples/equal-earth.md), and changes to Mercator when the user zooms in.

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
  import proj4 from 'https://cdn.jsdelivr.net/npm/proj4@2.23.0/+esm';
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

`glsl` is the body of a function. It reads `lng` and `lat` in degrees, and returns the same `x` and `y` as `forward`, in
meters. Center the projection on longitude 0.

### `FlatProjection`

<!-- ref:FlatProjection:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `name` **required** | `string` | | The name, with a colon (`ESRI:54009`, `custom:mollweide`), as `projection.type` of the style gives it. |
| `projection` **required** | `ProjectionConverter` | | The converter between lng/lat in degrees and x, y in meters, with y to the north, such as the result of `proj4('EPSG:4326', definition)`. |
| `glsl` **required** | `string` | | The body of `forward` in GLSL ES 3.00: it reads the floats `lng` and `lat` (degrees) and returns a `vec2` with the same x and y as `forward`. |
| `definition` | `string` | | The text from which the projection handler of the workers makes the same converter (`self.setProjectionHandler()` in a script of `importScriptInWorkers`). |
<!-- ref:FlatProjection:end -->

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

`importScriptInWorkers` runs a script of yours in the workers of the map. A map with `addProjection` needs it to draw
GeoJSON, because the workers convert the positions. Call it before you create the first map.

<!-- ref:MainExports.importScriptInWorkers:start -->
```ts
importScriptInWorkers(url: string | URL): Promise<void>
```

| Name | Type | Default | Description |
|---|---|---|---|
| `url` **required** | `string \| URL` | | The URL of the script, which can be a `blob:` URL. |

**Returns:** `Promise<void>`. A promise that resolves when the running workers have run the script, and rejects when one could not. Before the first map, the promise resolves immediately.
<!-- ref:MainExports.importScriptInWorkers:end -->

The script calls `self.setProjectionHandler(fn)`. `fn` receives the `definition` of the projection and returns an object
with `forward` and `inverse`:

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
  import proj4 from 'https://cdn.jsdelivr.net/npm/proj4@2.23.0/+esm';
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

- [Create a map](create-map.md), for `createMap`
- [The map](map.md), for the methods of a map
