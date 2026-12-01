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

`fn` has the arguments of `addProtocol` of MapLibre GL JS:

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
map reads `pmtiles://` URLs itself, and `addProtocol('pmtiles', fn)` has no effect.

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

The first call creates a WebGL2 context on a canvas outside the page, and later calls return the same result.
`supported` does not test whether a worker can render: where a worker cannot, the map renders on the main thread. See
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
> `createWorker`. The development build of `configure` then warns once.

To change it, destroy every map of the page, call
`configure`, and create the maps again. See [Loading](../guide/loading.md) for the worker file.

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
| `tileWorkers` | `number` | the number of CPU cores less 2, from 1 to 4 | The number of workers that parse tiles, shared by all maps of the page. |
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
- A map in such a projection renders on the main thread, because the converter is a function of the page. A map that
  renders in a worker moves to the main thread when its style gets such a projection.
- The tile workers cut a GeoJSON source in the projection only when the projection has `definition` and a script of
  [`importScriptInWorkers`](#importscriptinworkers) sets a projection handler. Without them, the source is drawn in
  the wrong place, and the tile workers warn once.
- The scale control measures the distance on the ground between the two ends of its bar at the center of the map, as
  in MapLibre GL JS.

The name needs a colon (`EPSG:3413`, `custom:floor-plan`): names without a colon are for the built-in projections.
3D terrain, the expression `within` and custom layers are not adapted to such a projection (see
[Differences from MapLibre GL JS](maplibre-differences.md)).

The code of projections loads on demand at the first call of `addProjection`, `removeProjection` or
`importScriptInWorkers`, and a map whose style names a recorded projection waits for it. So `addProjection` does not
throw where MapLibre GL JS throws. Each of these mistakes writes an error, and the projection is not registered:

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
  functions of GLSL, but it cannot declare functions. The GPU runs it for each vertex. The library does not compare it
  with `forward`: where the two differ, labels, queries and `unproject` miss what the map draws.
- The map behaves as in `equal-earth`. The central meridian is the longitude of the center of the view, the map turns
  into Mercator between zoom 4 and 8 (an `interpolate` on `zoom` with `mercator` changes the range), and the scale at
  the center is that of Mercator at the same zoom. The map has copies of the world as in Mercator.
- A map in such a projection renders in a worker when the projection has `definition` and a script of
  [`importScriptInWorkers`](#importscriptinworkers) sets a projection handler, which makes the same converter from
  `definition` in the engine worker. Otherwise it renders on the main thread, and a map that asked for
  `renderer: 'worker'` warns once (E798). A handler that throws for `definition` moves the map to the main thread
  with the same warning. The server renderer draws Mercator.

The map compiles `glsl` in its own WebGL context when it first draws the projection. GLSL that does not compile
writes one error with the log of the compiler (E42825). The page then forgets the projection, and the map draws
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
// The engine worker makes the same converter from the definition, so that the
// map renders there.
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

- The tile workers need it to cut a GeoJSON source in a CRS.
- The engine worker of a map needs it to render in a [projection without a tile
  grid](#a-projection-of-the-world-without-a-tile-grid). The script runs there before the style.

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
