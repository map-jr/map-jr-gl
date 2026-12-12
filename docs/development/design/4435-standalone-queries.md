# Standalone queries of tile data (#4435)

This is the design for #4435. Two functions would read tile data with no map, canvas or style. The first returns the
features of a vector source. The second returns the elevations of a `raster-dem` source at positions or along a route.
They are meant for a list, a search, an elevation chart or a value that a server computes in advance. Each section
gives a recommendation first and then the alternatives.

The owner decided on 2026-12-12 (the Decision lines of #4435). Every recommendation holds except the entry: the
functions are exports of `@map-jr/map-jr-gl` in the shared ESM build, so that a page with a map reuses its chunks and
its `addProtocol` registry, and the build moves what they need out of the chunk `map`, so that a page without a map
does not download that chunk. The 2 bytes more of the main page script and 26 of compat are accepted. The route
profile of `MapInstance.queryElevation` is #4438. A later decision adds `attribution: string[]` to the result of both functions, from the source option and the TileJSON, so the result types below change from those of the prototype.

The numbers below come from a prototype (a module of about 120 lines, not committed). It was built in two
throwaway worktrees of `main` at `3287452f`, one for each place that the functions could live.

## What MapLibre GL JS offers

MapLibre GL JS 6.21.0 (`node_modules/maplibre-gl/dist/maplibre-gl.d.ts`) has no function that reads a tile without a
map. Its value exports are `Map`, the classes of sources, markers and events, `addProtocol`, `addProjection`,
`addSourceType`, `createTileMesh`, `prewarm` and the worker settings. The two related members are methods of `Map`:

- `querySourceFeatures(sourceId, parameters)` (line 14818) is synchronous and reads only the tiles that the map has
  loaded. Its documentation says that "feature geometries may be split or duplicated across tile boundaries" and that a
  feature "may appear multiple times".
- `queryTerrainElevation(lngLatLike)` (line 14114) returns `null` without 3D terrain, reads only loaded terrain tiles, and
  multiplies the height by the exaggeration.

The compat entry has nothing to match, so these functions are a feature of this library only. That fact goes into
`docs/reference/maplibre-differences.md`.

## Code that the functions reuse

| Piece | Where | Use |
|---|---|---|
| Source and TileJSON resolution | `src/style/resolve.ts:197` (`resolveStyle`), `:263-268` (PMTiles header), `:269-281` (TileJSON) | A source object becomes `SourceInfo` with its tile URLs, zoom range, `bounds`, `encoding`, `mlt` and `promoteId`. The prototype calls `resolveStyle({version: 8, sources: {s}, layers: []})`. |
| Tile URL | `src/style/resolve.ts:364` (`tileURL`) | `{z}/{x}/{y}`, `scheme: 'tms'`, `{quadkey}`, `{bbox-epsg-3857}`. |
| Tile request | `src/tiles/tile-fetch.ts:34` (`fetchTile`) | One request with its signal, the 404 and 204 rules, the `Accept` header of MLT, and `pmtiles://` addresses. |
| PMTiles cache | `src/tiles/tile-fetch.ts:23-24` (`PMCache`, `newPMCache`), `src/tiles/pmtiles.ts:179` (`archive`) | The header and the directories of an archive are read once for each call. |
| Body limits | `src/tiles/bounds.ts:6` (`MAX_TILE_BYTES`, 32 MB), `:12` (`MAX_TILE_PIXELS`, 4096 x 4096), `:22` (`readBody`), `:59` (`checkEncoded`) | They bound untrusted tiles before decoding. |
| Timeout | `src/tiles/requests.ts:59` (`withTimeout`) | It limits the time of one request. |
| MVT decoder | `src/tiles/mvt.ts:165` (`decodeVectorTile`) | `queryTile` calls it. |
| MLT decoder | `src/tiles/mlt.ts:47` (`decodeMLT`) | It is loaded on demand. It is the largest piece (19 KB gzip with esbuild). |
| Feature query | `src/tiles/query.ts:261` (`queryTile`), `:55` (`featureKey`) | It handles a rectangle in tile units, `sourceLayers`, `filter` (through `compileFilter` of `src/style/expr.ts`) and geometry in degrees. It also removes duplicates by id. |
| DEM sampling | `src/tiles/elevation.ts:19` (`sampleElevation`), `:14` (`decodeElevation`) | Bilinear sampling and the encodings `terrarium`, `mapbox` and `custom`. |
| DEM decoding in a browser | `src/engine/engine-query.ts:151-153`, `src/tiles/exact-pixels.ts:49` (`imagePixels`) | `createImageBitmap` with `premultiplyAlpha: 'none'`, then the pixels from a 2D canvas, or from WebGL when the 2D canvas is distorted. |
| DEM decoding without a canvas | `src/server/webp.ts:350` (`decodeImage`: PNG `:318`, lossless WebP `:154`), the option `decodeImage` of `src/server.ts:229` | Node, an edge function, a worker without `OffscreenCanvas`. |
| Request rules | `src/page/map.ts:1163` (`answer`), `src/page/protocols.ts:12` (`protocols`), `:34` (`toBytes`) | `transformRequest` first, then the protocol of `addProtocol`. `answer` is a private method of the map today: see question 6. |
| Server limits | `src/server.ts:269` (`checkHost`), `:282` (`limitedFetch`), `:542` (`PIXEL_BUDGET`) | `allowHosts`, `timeout`, `requestTimeout` and `maxBytes` for a call on a server. |
| The map's elevation query | `src/engine/engine-query.ts:137-162` (`queryElevation`) | The model for the zoom (the source's `maxzoom`, clamped) and the sampling. |

## 1. One export or two, and their names

**Recommendation: two functions, named as the methods of `MapInstance` that do the same with a map.**

```ts
declare function querySource(source: TileSourceInput, at: SourcePlace, options?: StandaloneSourceOptions): Promise<SourceFeature[]>;
declare function queryElevation(source: TileSourceInput, at: Position, options?: ElevationOptions): Promise<number | null>;
declare function queryElevation(source: TileSourceInput, at: readonly Position[], options?: ElevationOptions): Promise<(number | null)[]>;
declare function queryElevation(source: TileSourceInput, at: LineString, options?: ProfileOptions): Promise<ElevationProfile>;
```

`MapInstance.querySource(sourceId, at, options)` (`src/page/host.ts:788`) and
`MapInstance.queryElevation(at, options)` (`src/page/host.ts:848`) exist already. The standalone functions keep the
verbs and the options, and they take a source object in the place of the id of a source. CLAUDE.md asks for one name
for each thing, and a developer who knows the method finds the function.

The use cases have different inputs and results (features against numbers), so one function would need a `type` switch
and a union result. A third export for the profile is not needed, because a `LineString` tells the route from a list
of positions.

Alternatives:

- `querySourceFeatures` and `queryTerrainElevation`, the names of MapLibre GL JS. Those methods are synchronous, read only
  loaded tiles, and the second multiplies by the exaggeration. The same name with other behavior misleads.
- One function `queryTiles(source, query)` whose result depends on `source.type`. It is one export, but the types are
  harder to read and a typo in `type` gives the wrong result type.
- A third function `queryElevationProfile(source, line, options)`. It reads well, but it is a third export for one
  input shape.

## 2. The entry

**Recommendation: a new entry `@map-jr/map-jr-gl/query`, built on its own with its own chunks, and not
re-exported from `server.js`.** The same file runs in a page, a worker, Node and an edge function. The page script of
each entry stays the same byte for byte.

Measured (prototype, `pnpm build` and `pnpm test:size`, bytes gzip):

| Place | Page script, main | Page script, compat | `server.js` | What a caller downloads |
|---|---|---|---|---|
| `main` (no change) | 61660 | 72240 | 148618 | |
| Entry in the shared ESM build (`entries` of `build.mjs:321`) | 61662 (+2) | 72266 (+26) | 148618 | 24452 more on a page with a map; 75281 without a map, because the entry imports the chunk `map` (50829) for `resolveStyle`, the projection and `protocols` |
| Exports of `server.js` | 61660 | 72240 | 152244 (+3626) | Node only: `server.js` is not built for a page |
| Entry built on its own (esbuild, minified, split; an upper bound, because the build of `build.mjs` also shortens private names and message texts) | 61660 | 72240 | 148618 | 35702 up front for the entry; MLT (19163), the PNG and WebP decoder (4073) on demand |

The shared build changes the page scripts by 2 and 26 bytes, because the chunk `map` exports more names to the new
entry. That breaks the condition of #4435 that the page scripts stay unchanged. It also changes the hash of most
chunks, so a release invalidates more cached files than the change needs. The shared build has one advantage: the
`addProtocol` registry is the same module as the map's, so a protocol that the page added applies to the query without
any option.

Of the 24452 bytes in the shared build, 4569 are `src/tiles/geojson.ts`. The import of `GEOJSON_LAYER` by
`src/tiles/query.ts:3` pulls that whole file in. The constant can move to a small module in either design. `expr.ts`
adds 9400 bytes for `filter`.

Alternatives:

- The shared ESM build, accepting +2 and +26 bytes. Choose it if the shared `addProtocol` registry matters more than the
  rule.
- `server.js` only (+3626 bytes). It leaves the page and the worker without the functions, so it covers only half of
  use case 2 ("a page can draw an elevation profile").
- An export of `@map-jr/map-jr-gl` that loads the code with `import()`. The wrapper alone adds to the page script, so
  #4435 excludes it.

The entry built on its own must not load through `part()` of `src/engine/parts.ts:61`, because its loaders name every
part. With esbuild that emitted a chunk for each part (globe, reproject, space and others), which a query never loads.
The entry imports `src/tiles/mlt.ts`, `src/tiles/pmtiles.ts` and `src/server/webp.ts` with its own `import()`.
`fetchTile` loads the PMTiles reader through `part()` (`src/tiles/tile-fetch.ts:38`), so it takes the loader as an
argument or the entry sets its own with `setPartLoader`.

## 3. Options and results

```ts
/** A source as in the description (`MapDescription`): the same fields as a `vector` or `raster-dem` source of a style. */
export interface TileSourceInput {
    /** A TileJSON URL, or a PMTiles archive (`pmtiles://…` or a URL ending in `.pmtiles`). */
    url?: string;
    tiles?: string[];
    minzoom?: number;
    maxzoom?: number;
    scheme?: 'xyz' | 'tms';
    /** Vector: `'mvt'` (default) or `'mlt'`. Raster-dem: `'mapbox'` (default), `'terrarium'` or `'custom'`. */
    encoding?: 'mvt' | 'mlt' | 'mapbox' | 'terrarium' | 'custom';
    redFactor?: number; greenFactor?: number; blueFactor?: number; baseShift?: number;
    promoteId?: string | Record<string, string>;
    bounds?: [number, number, number, number];
}

/** The request options of both functions. */
export interface TileRequestOptions {
    /** Aborts the call: the promise rejects with an `AbortError`, and the open requests stop. */
    signal?: AbortSignal;
    /** As `transformRequest` of the description; the resource type is `'Source'` for the TileJSON and `'Tile'` for a tile. */
    transformRequest?: RequestTransform;
    /** @default globalThis.fetch */
    fetch?: typeof fetch;
    /** The time in ms of one request, with its body. `0` sets no limit. @default 10000 */
    requestTimeout?: number;
    /** The time in ms of the whole call. `0` sets no limit. @default 30000 */
    timeout?: number;
    /** The host names that the call may request, as `allowHosts` of `server.js`. Without it, every host. */
    allowHosts?: string[];
    /** The most tiles that one call loads. @default 64 for features, 256 for elevations */
    maxTiles?: number;
}

/** A place: a tile, a rectangle `[west, south, east, north]` in degrees, or a position `[lng, lat]`. */
export type SourcePlace = {z: number; x: number; y: number} | [number, number, number, number] | [number, number];

export interface StandaloneSourceOptions extends TileRequestOptions {
    sourceLayers?: string[];
    filter?: FilterSpecification;
    /** The zoom of the tiles for a rectangle or a position, rounded down and clamped to the source. @default the source's `maxzoom` */
    zoom?: number;
    /** At a position: the distance in meters within which a feature is found. (The map's `radius` is in CSS pixels, which a call with no map does not have.) @default 10 */
    radius?: number;
    /** @default false */
    geometry?: boolean;
}

/** A GeoJSON feature (`GeoJSONFeature` of the main entry) with the layer of the tile and the tile that it came from. */
export type SourceFeature = GeoJSONFeature & {sourceLayer: string; tile: {z: number; x: number; y: number}};

export interface ElevationOptions extends TileRequestOptions {
    /** The zoom of the DEM tiles, rounded down and clamped to the source. @default the source's `maxzoom` */
    zoom?: number;
    /** Decodes a tile image that is not PNG or lossless WebP where there is no canvas (Node, a worker without `OffscreenCanvas`). */
    decodeImage?: ImageDecoder;
    /** The most samples of one call. @default 100000 */
    maxSamples?: number;
}

export interface ProfileOptions extends ElevationOptions {
    /** The largest distance in meters between two samples. Without it, only the vertices are sampled. */
    spacing?: number;
}

export interface ElevationProfile {
    /** `[lng, lat, elevation]` for each sample, a GeoJSON position with its height; the height is `null` where the tile has no data. */
    positions: [number, number, number | null][];
    /** The distance in meters of each sample from the start, along the line, on a sphere of radius 6371008.8 m. */
    distances: number[];
    /** The sum of the rises and the sum of the falls between samples, in meters. */
    ascent: number;
    descent: number;
    /** The zoom of the tiles that the call read. */
    zoom: number;
    /** The failures of single tiles: their samples are `null` (see section 7). */
    errors: Error[];
}
```

The height is in meters and is not multiplied by an exaggeration, as with `MapInstance.queryElevation`. The positions
of a profile are GeoJSON positions with a third value, so `{type: 'LineString', coordinates: profile.positions}` is a 3D
line. `distances` is a separate array because it is not part of a position.

Alternatives for the profile: an array of `{lng, lat, elevation, distance}` objects, which reads well in a chart but
allocates one object per sample, or typed arrays (`Float64Array`), which suit 100000 samples but not JSON. The
recommended shape is the one between them.

## 4. Limits

**Recommendation: `maxTiles` of 64 for features and 256 for elevations, and `maxSamples` of 100000.** A call that
needs more rejects before it makes any request. The message gives the count and the zoom that would fit, for example
`[map-jr-gl] E4435 querySource(): the rectangle needs 210 tiles at zoom 14, more than "maxTiles" (64). Pass a lower "zoom" (12 needs 15), a smaller rectangle or a larger "maxTiles".`

Measured with the prototype on a route of 105.7 km from `[5.9, 45.8]` to `[6.9, 46.45]`: zoom 12 needs 23 DEM tiles and
zoom 14 needs 89. By the same ratio, a route of about 300 km at zoom 14 needs about 250 tiles (not measured). With 512-pixel tiles each tile decodes to 1 MB of
RGBA, so a call keeps at most 6 decoded tiles at a time (the size of the pool) and drops each one after sampling.

Every tile also has the limits of the map: `MAX_TILE_BYTES` (`src/tiles/bounds.ts:6`) and `MAX_TILE_PIXELS` (`:12`,
checked before decoding with `checkEncoded`, `:59`). `allowHosts`, `timeout` and `maxBytes` follow `limitedFetch` of
`src/server.ts:282`, which moves to a module of its own so that the entry can import it without `server.ts`.

Alternative: no default limit, as with `maxTiles: 0`. A TileJSON from another party could then make one call request
thousands of tiles.

## 5. DEM zoom and interpolation along a route

**Recommendation: the zoom is `options.zoom`, or the source's `maxzoom`, rounded down and clamped to `minzoom` and
`maxzoom`, as `queryElevation` of the map does (`src/engine/engine-query.ts:143`).** Each sample is bilinear in its tile
with `sampleElevation` (`src/tiles/elevation.ts:19`). That is the same function and the same zoom rule as the map's
query, so the standalone value and the map's value agree.

Samples of a `LineString`:

1. Each vertex is a sample.
2. With `spacing`, the points between two vertices at each multiple of `spacing` from the start of that segment are
   samples. They are placed linearly in longitude and latitude. Over a segment shorter than about 10 km, a straight line
   and a great circle are less than one DEM pixel apart.
3. `distances` adds the great-circle length of each step, as `LngLat.distanceTo` (`src/geo/lnglat.ts:26`) computes it
   (radius 6371008.8 m, as in MapLibre GL JS).
4. `ascent` and `descent` add the differences between neighboring samples and skip a `null`. They depend on `spacing`
   and on the zoom: the prototype gave 1430 m with 30 m spacing and 1644 m with 10 m spacing on the same route. The
   reference page says so.

Alternatives:

- Choose the zoom from `spacing` (the lowest zoom whose pixel is no larger than `spacing`), and lower it until the route
  fits in `maxTiles`. That reads fewer tiles, but the result changes with the length of the route.
- Sample at the edge of a tile from the neighbor tile, or blend across the edge. `sampleElevation` clamps at the edge of
  its tile (`src/tiles/elevation.ts:20`), as the map's query does. The difference is at most half a pixel.

## 6. Requests: `addProtocol`, `transformRequest`, `fetch`

**Recommendation: `transformRequest` and `fetch` are options, and a protocol of `addProtocol` applies when the call is
on the page that registered it.** The order is the one that the map has (`src/page/map.ts:1163`): `transformRequest`
first, then a protocol for the scheme of the resulting URL, then `fetch`. A protocol gets the request type `'image'`
for a DEM tile and `'arrayBuffer'` for a vector tile, and it can return an `ImageBitmap`, which `fetchTile` passes
through (`src/tiles/tile-fetch.ts:53`).

To share that order, `answer` moves from a private method of the map to a function of `src/page/protocols.ts` that
takes the transform and the signal. The map calls the function, so the page script moves code without growing (to be
measured in the pull request of the build).

The entry built on its own (section 2) has its own copy of `protocols.ts`, so `addProtocol` of `@map-jr/map-jr-gl`
does not reach it. Then the entry exports its own `addProtocol` and `removeProtocol`, or the options take
`protocols: Record<string, ProtocolFunction>`. The recommendation is the option, because a second registry with the same
name as the main entry's would confuse. `pmtiles://` needs no protocol, because `fetchTile` reads archives itself.

`server.js` has only `fetch` today. A call on a server uses `fetch` or `transformRequest`.

## 7. Failure of one tile, and abort

**Recommendation: a failed tile does not reject the call.** For elevations, the samples of that tile are `null`, and the
error is in `errors`. For features, the features of the other tiles are returned, and the result array has a member
`errors` in the same way. A 404 or a 204 is no data, not an error, as in the map (`src/tiles/tile-fetch.ts:42`). The
call rejects when the source cannot be resolved (TileJSON, PMTiles header), when a limit is exceeded, when the input is
wrong, and when every tile failed.

`signal` reaches each tile request (`fetchTile`, the protocol's `AbortController`, the PMTiles reader) and the request
of the TileJSON. `resolveStyle` takes no signal today, so the entry wraps its `fetch` with one. After an abort the
promise rejects with the `AbortError` of the signal, and no tile is decoded after it.

Alternative: reject on the first failed tile, as `renderToSVG` does for a tile that a render needs. A chart then has no
line at all because of one 503 response.

## 8. Features across tile edges

**Recommendation: the result has one feature for each id. A feature with no id appears once by the rule of the map: the
tile whose area its bounding box touches gives it (`src/tiles/query.ts:323-325`). The geometry is not joined, and each
feature has its `tile`.** This is the behavior of `MapInstance.querySource`, and it is better than MapLibre GL JS, which
returns duplicates. The reference page says that the geometry of a feature that crosses a tile edge is the piece in one
tile, cut at the tile's buffer.

With `geometry: true` and an id, the pieces from the other tiles are lost. Therefore `geometry: true` also gives the
duplicates (one feature for each tile, each with its `tile`), so that a caller can join them.

Alternatives:

- Join lines across tiles with `joinLines` of `src/server/join-lines.ts:13` in world coordinates of one zoom. That is
  734 bytes gzip (esbuild, measured), and it covers lines only.
- Merge polygons. That needs a polygon union, which is either a dependency (owner) or several KB of new code.

A fault found here, which the design depends on: `queryTile` returns a tile feature with several polygons as one
`Polygon` with every ring (`src/tiles/query.ts:351-353`). That is not valid GeoJSON. MapLibre GL JS gives a
`MultiPolygon` (`classifyRings`). In the z14 fixture `test/fixtures/14-4823-6160.pbf`, 334 of 3756 polygon results have
more than one outer ring (ran). This affects `MapInstance.querySource` now. The fix (classify the rings as
`src/tiles/tile.ts:440` does for labels) belongs to its own issue, and the standalone query depends on it.

## 9. Cache

**Recommendation: no cache shared with a map.** Each call has its own PMTiles cache (`newPMCache`) and its own decoded
tiles, and it drops them at the end. The map's tiles are in its workers, and its DEM cache (the last 16 tiles,
`src/engine/engine-query.ts:158`) is in the engine. Reaching them would tie the entry to the map and to a message
between threads. The HTTP cache of the browser already serves a tile that the map has loaded, without a request to the
network.

Alternative: an option `cache` that a caller makes once (`createTileCache()`) and passes to several calls. It would
keep the PMTiles header and directories and the last N decoded DEM tiles. A page that draws a profile again while the
user edits a route would gain the most (one PMTiles header request of 16384 bytes, `src/tiles/pmtiles.ts:129`, and the decoding of each tile:
29.6 ms per tile in Node). It is a third export, and it can come later without breaking the first two.

## 10. Image decoding of DEM tiles

**Recommendation: in a page or a worker with `createImageBitmap` and `OffscreenCanvas` (or a document), the browser
decodes, as the map's query does (`src/engine/engine-query.ts:151-153`, `imagePixels` of
`src/tiles/exact-pixels.ts:49`).** Elsewhere the built-in decoder of `server.js` decodes PNG and lossless WebP
(`src/server/webp.ts:350`). It is loaded on demand (4073 bytes). Another format (JPEG, lossy WebP) needs `decodeImage`,
as the server render does (`src/server.ts:229`), and a tile that cannot be decoded is a failed tile (section 7) whose
message names `decodeImage`. WebKit on Windows has no `OffscreenCanvas` in a worker (worker brief), so a worker there
takes the built-in decoder.

Measured in Node 22 with the built-in decoder: one 512-pixel lossless WebP tile (`test/fixtures/dem-12-1205-1539.webp`)
decodes in 29.6 ms. Decoding is most of the time of a profile. Not measured: the time of `createImageBitmap` in a
browser.

## 11. Compat entry

**Recommendation: no export from `@map-jr/map-jr-gl/maplibre-compat`.** MapLibre GL JS has no such function, and the
compat entry exists to replace MapLibre GL JS. A page that uses the compat entry imports `@map-jr/map-jr-gl/query` as
any page does.

## 12. Adapters and the seven forms of an example

The functions have no description field, so the Vue, React and Svelte adapters and `<map-jr>` get nothing. The recipe
has the forms in which a function call makes sense: `.js`, `.vue`, `.nuxt.vue` (a server route that computes a profile),
`.jsx` and `.svelte`. The forms `.compat.js` and `.html` show the same call, because the entry is the same.

## Measurements

The prototype ran with a `fetch` that returns the fixture for every URL, so no time is spent on the network.

| Call | Samples or features | Tiles | Time (Node 22, this machine) |
|---|---|---|---|
| Profile, 105.7 km, `spacing: 30`, zoom 12 | 3523 samples | 23 | 465 ms |
| Profile, 105.7 km, `spacing: 10`, zoom 12 | 10567 samples | 23 | 450 ms |
| Profile, 105.7 km, `spacing: 30`, zoom 14 | 3523 samples | 89 | 1647 ms |
| Features of one z14 tile (541 KB), geometry | 8536 features | 1 | 47 ms |
| Features of a rectangle, `sourceLayers: ['building']` | 1402 features | 42 | 266 ms |

The time grows with the tiles and hardly with the samples. The heights of these runs are not real, because every tile
was the same tile. Not measured: a browser, a real network, and an MLT or PMTiles source.

## Questions for the owner

1. **Names.** Recommended: `querySource(source, at, options)` and `queryElevation(source, at, options)`, the names of the
   `MapInstance` methods with a source object in place of the id; a `LineString` gives a profile. Alternatives:
   `querySourceFeatures` and `queryTerrainElevation` (MapLibre's names, whose methods are synchronous and read loaded
   tiles only), one `queryTiles`, or a third export `queryElevationProfile`.
2. **Entry.** Recommended: a new entry `@map-jr/map-jr-gl/query` built on its own. The page scripts stay the same, and
   the entry is about 36 KB gzip up front at most (esbuild upper bound). The alternatives are the shared ESM build, where
   the page scripts grow by 2 and 26 bytes and most chunk hashes change, with 24.5 KB more on a page with a map and
   75.3 KB without one; or `server.js` only, +3.6 KB, with no page support.
3. **`addProtocol` with the entry built on its own.** Recommended: an option `protocols`. Alternatives: an `addProtocol`
   of the entry itself (a second registry with the same name), or the shared ESM build of question 2, where the
   registry is shared.
4. **Features across tile edges.** Recommended: one feature per id with its tile's piece, and every piece when
   `geometry: true`. Alternatives: join lines (734 bytes gzip), or merge polygons (a dependency or several KB).
5. **Failure of one tile.** Recommended: `null` samples and an `errors` list, and a rejection only when every tile
   failed. Alternative: reject on the first failure.
6. **Limits.** Recommended: `maxTiles` 64 for features and 256 for elevations, and `maxSamples` 100000; by the ratio of the measured
   route, about 300 km at zoom 14 fits. Alternative: no default limit.
7. **DEM zoom.** Recommended: the source's `maxzoom`, as the map's `queryElevation`, with a rejection that names a zoom
   that fits. Alternative: a zoom chosen from `spacing` and lowered to fit `maxTiles`.
8. **Cache.** Recommended: none shared with a map, and none between calls in the first version. Alternative: an option
   `cache` from a third export `createTileCache()`.
9. **Compat entry.** Recommended: no export there.
