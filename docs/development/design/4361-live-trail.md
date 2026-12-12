# Design: a live trail, a line that grows behind a gliding live point (#4361)

This design is for the main entry `@map-jr/map-jr-gl`. It builds on #4172, which adds the option `live` of a GeoJSON
source, `animations` and `follow` (tracking issue #1870). A live point glides from where it is drawn to its new
position in `glide` milliseconds. An app that tracks a vehicle also wants the path behind the point: a line that ends at
the point in every frame, with no gap and no part ahead of it. This file compares three ways to draw it.

The numbers below were measured in Node 22 on the development machine (no GPU) with the scripts that the pull request
names. The sizes in bytes are estimates from the code of `src/engine/animate.ts` and `src/tiles/tile.ts`; no prototype
was built.

## How a live point is drawn now

The code is in `src/engine/animate.ts` on the branch of #4172.

- `setLive` keeps one `LiveState` for each point: where the glide starts (`x0`, `y0`, in Mercator units of the world),
  where it ends (`x1`, `y1`), the time `t0` and the length `span`. A new position of a point starts a new glide from
  where the point is drawn at that moment (`liveAt(was, now)`), so the drawn path is a chain of straight pieces.
- `liveFrame` computes `liveAt(p, clockAt)` for each point once for each frame, with the time of the frame.
- `drawLive` draws each point as a quad of its own with the circle program. The place of the point is in the matrix
  of a tile whose corner is the point (`placeTile`, `tr.tileMatrix4`), and each paint value is a uniform.
- `restyle` warns with E51870 when a layer that is not a `circle` layer reads a live source, and `points` leaves out a
  feature that is not a `Point` with E21870.

A trail with no gap therefore has a simple rule. Its vertices are the points where the glides started, and its last
piece goes from the last of them to `liveAt(p, clockAt)`, the same value that `drawLive` uses for the circle in that
frame.

## What an app does today

The app keeps a second GeoJSON source without `live` that holds a `LineString` of the positions it has received. On
each new position it passes both sources in `data`:

```js
map.patch({data: {me: located(lngLat), trail: lineOf(history)}});
```

This has two faults that the app cannot fix:

- **The line and the point disagree for the whole glide.** When the line already has the new position, it runs ahead
  of the point for up to `glide` ms. When it has only the positions before, a gap opens behind the point and grows
  until the next position. The app does not know where the engine draws the point in a frame, because the engine has
  its own clock and can run in a worker.
- **Each position cuts the whole line into tiles again.** The tile worker prepares the whole source for each new
  `data` (`prepareSource` in `src/tiles/geojson.ts`). Measured with a copy of the data: 1.4 ms for 1,000 positions,
  8.3 ms for 10,000 and 47 ms for 50,000, plus the copy of the GeoJSON to the worker (38 KB, 381 KB and 1.9 MB of
  JSON). The new tiles come one frame or more after the command, so even a line rebuilt in every frame lags the point.

## Option A: `live.trail` and a `line` layer on the live source (recommended)

The option `trail` of `live` keeps the last N positions of each point, and a `line` layer whose `source` is the live
source draws them. The app sends only the current positions, as it does now.

```js
import {createMap} from '@map-jr/map-jr-gl';

// A simulated GPS: a new position of the car each second.
let step = 0;
const nextPosition = () => [-74.0063 + 0.00012 * step, 40.7041 + 0.00008 * step++];
const located = lngLat => ({
  type: 'Feature', id: 'car', properties: {}, geometry: {type: 'Point', coordinates: lngLat},
});
const start = nextPosition();

const map = createMap(document.getElementById('map'), {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: start, zoom: 16},
  // Each point glides for 1 s and keeps its last 600 positions as a line.
  sources: {car: {type: 'geojson', live: {glide: 1000, trail: 600}}},
  layers: [
    // A line layer on a live source draws the trail of each point, which ends where the point is drawn.
    {id: 'car-trail', type: 'line', source: 'car',
      layout: {'line-join': 'round', 'line-cap': 'round'},
      paint: {'line-color': '#2f7fd1', 'line-width': 4, 'line-opacity': 0.7}},
    {id: 'car-dot', type: 'circle', source: 'car',
      paint: {'circle-radius': 7, 'circle-color': '#2f7fd1', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff'}},
  ],
  data: {car: located(start)},
});
setInterval(() => map.patch({data: {car: located(nextPosition())}}), 1000);
```

### The API

| Field of `live` | Type | Default | Description |
|---|---|---|---|
| `trail` | `number` | `0` | The number of positions that the line of each point keeps. `0` keeps no line. |

- The trail of a point is a `LineString` feature with the `id` and the properties of the point, so a data-driven
  value such as `['get', 'color']` works for each vehicle. A layer filter sees the geometry type `LineString`.
- A point that leaves `data` loses its trail. A position equal to the last vertex adds no vertex.
- A `trail` above a bound (10,000 is proposed) keeps the bound, with a message in the style of E41870. A value that is
  not a whole number of 0 or more gets a message in the development build (`src/page/mistakes.ts`).
- The adapters get the field through `SourceInput`; Vue, React and Svelte need no new prop.

### How it draws with no gap

1. `setLive` appends the start of each new glide (`x0`, `y0`, which is where the point was drawn) to a list of the
   point, which keeps at most `trail` positions. The coordinates stay unwrapped, as `x1` is now, so a trail crosses
   the antimeridian in one piece.
2. The history is cut into blocks. A block ends after 256 positions, or where the line leaves the frame of its tile
   (two tiles each way at the integer zoom of the frame, because a line vertex is an int16 in halves of a tile unit).
   Only the last block is built again on an update, so an update costs the same for a long and a short trail.
3. The history ends at the middle of its last segment, with no cap. The tail is a line of three positions: that
   middle, the last vertex and `liveAt(p, clockAt)`. It starts with no cap and ends with the cap of the layer. The two
   butt ends meet at the same quantized vertices in the frame of the last block, because the segment is straight there.
   The join at the last vertex therefore follows the point as it turns.
4. The part builds the blocks and the tails with `tessellate` of `src/tiles/tile.ts`, uploads them with `createTile`
   of `src/engine/gl.ts`, and adds them as `RenderItem`s to `items` of the live source for the frame. The usual line
   code of `drawLayers` draws them, with dashes, patterns, data-driven values, opacity and translate.
5. A new integer zoom builds the blocks again, as a tile of a new zoom is built again: the sizes of a tile are found at
   its zoom (`GLTile.z`).

The tail uses the time of the frame, as the circle does, so the line and the point agree in every frame.

### Cost in time

Measured in Node (one tessellation with `buildTile` and `toGL`):

| Work | When | Time |
|---|---|---|
| The tails of 1, 10 and 100 points in one tile | each frame of a glide | 0.16, 0.18 and 0.40 ms |
| A block of 500 positions | each new position | about 1 ms |
| A history of 2,000 and 10,000 positions | each new integer zoom | 1.9 and 8.2 ms |

The tails of the points of a frame share one build for each frame of a block in view, so the cost of a frame grows
slowly with the number of points. Off-screen tails are not built. The GPU upload of a tail is a few hundred bytes. The
time to idle of a map without `live` does not change.

### Cost in bytes

| File | Estimate (gzip) | What |
|---|---|---|
| part `animate` (page chunk and worker part) | +0.6 to 0.9 KB | the list of positions, the blocks, the tail, the items, the message |
| engine on demand and worker file | +40 to 80 B | adding the items of the trail to the scene; the export of `tessellate` for the part |
| page script | 0 B | the field is a type |
| development build | +50 B | the check of the value of `trail` |

The part loads only for a map with `live`, so a usual map downloads none of it.

### Limits of option A

- The line has no simplification by zoom. The bound of `trail` bounds the work.
- `line-gradient` needs the place along the whole line in each vertex, which changes as the line grows. The first
  version leaves it out with a message (decision 3).
- Queries do not find the trail, as they do not find live points (#4358).
- With 3D terrain and a projection of `addProjection` the trail has the limits of the live points (#4359, #4360). That
  the drape of 3D terrain draws the items of the trail was not checked.

## Option B: a tiled history source and a tail that the engine draws

The app keeps the history in a usual GeoJSON source, and `live.trail` names that source. The engine draws only the
tail, from the last vertex of the feature with the same `id` to the gliding point, with the `line` layers of the
history source.

```js
import {createMap} from '@map-jr/map-jr-gl';

let step = 0;
const nextPosition = () => [-74.0063 + 0.00012 * step, 40.7041 + 0.00008 * step++];
const located = lngLat => ({
  type: 'Feature', id: 'car', properties: {}, geometry: {type: 'Point', coordinates: lngLat},
});
// The history of the car, as a line with the same id as the point.
const history = [nextPosition()];
const historyLine = () => ({
  type: 'Feature', id: 'car', properties: {}, geometry: {type: 'LineString', coordinates: history},
});

const map = createMap(document.getElementById('map'), {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: history[0], zoom: 16},
  sources: {
    car: {type: 'geojson', live: {glide: 1000, trail: 'history'}},
    history: {type: 'geojson'},
  },
  layers: [
    // The line layers of the history source also draw the tail, from the last vertex to the point.
    {id: 'car-trail', type: 'line', source: 'history',
      layout: {'line-join': 'round', 'line-cap': 'round'},
      paint: {'line-color': '#2f7fd1', 'line-width': 4}},
    {id: 'car-dot', type: 'circle', source: 'car',
      paint: {'circle-radius': 7, 'circle-color': '#2f7fd1', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff'}},
  ],
  data: {car: located(history[0]), history: historyLine()},
});
setInterval(() => {
  const lngLat = nextPosition();
  // The point gets the new position; the history gets the position where this glide starts.
  map.patch({data: {car: located(lngLat), history: historyLine()}});
  history.push(lngLat);
}, 1000);
```

### How it draws, and where it can show a gap

The engine receives the GeoJSON of each source (the command `data` in `src/engine/engine.ts`), so the part can read
the last vertex of the feature with the id of the point. The tiles of the new history arrive one frame or more later
than that command. In those frames the tiles and the tail disagree.

- To avoid a gap, the engine keeps drawing the tail from the old last vertex until all the tiles of the view hold the
  new data. That needs a generation of the data of each source in the engine, and a translucent line shows a darker
  segment where the tail and the new tiles overlap for those frames.
- The history ends where the app says. It is the start of the glide only when the glide ended before the next
  position. With `glide` longer than the interval of the positions, the tail cuts the corner from that vertex.

### Cost

The app still sends the whole line with each position, and the tile worker prepares it again: 1.4 ms for 1,000
positions and 8.3 ms for 10,000 (measured above). In return, the history has no bound, is simplified by zoom, can come
from a URL and is found by queries. The part grows by an estimated 0.7 to 1.0 KB gzip (the tail as in option A, the
last vertex and the generation), and the engine on demand by 100 to 200 B for the generation of the data.

Option B fits an app whose history comes from a server or is longer than the bound of option A. Such an app can also
use option A for the last minutes and a usual source for the older part, with a short overlap.

## Option C: a new layer type `trail`

A layer type `trail` with its own paint properties would draw the same geometry as option A. It is not in the style
specification, so style editors, the types of `LayerSpecification` and the documentation of each paint property need
an exception, and the line properties (dashes, patterns, joins) would be repeated. It adds nothing over option A and
is not recommended.

## Comparison

| | A: `live.trail` | B: history source | C: layer type |
|---|---|---|---|
| Gap in a frame | none | none after the tiles load; an overlap for a few frames | none |
| Work for each position | the last block (about 1 ms for 500) | the whole line in the worker (8.3 ms for 10,000) | as A |
| Length of the history | bounded (10,000 proposed) | not bounded | bounded |
| Queries on the history | no (#4358) | yes | no |
| Part `animate` | +0.6 to 0.9 KB | +0.7 to 1.0 KB | more than A |
| Up front | +40 to 80 B | +100 to 200 B | more than A |
| What the app writes | `trail: 600` and a line layer | a second source and the history | a new layer type |

## What MapLibre GL JS apps do

MapLibre GL JS has no source that the renderer animates. Its example pages
[Animate a line](https://maplibre.org/maplibre-gl-js/docs/examples/animate-a-line/) and
[Animate a point along a route](https://maplibre.org/maplibre-gl-js/docs/examples/animate-a-point-along-a-route/)
append a coordinate or move a point in `requestAnimationFrame` and call `setData` in each frame (read on 2026-12-12).
Each call cuts the whole source into tiles again in a worker, so the point and the line can be a frame or more apart.
`GeoJSONSource.updateData` replaces a feature by its id, so a growing line is still sent whole.

Another way is an overlay such as the `TripsLayer` of deck.gl, which draws trails that fade over time.

## The compat entry

The compat entry `@map-jr/map-jr-gl/maplibre-compat` gets none of this (decision 3 of #1870). A MapLibre GL JS app
keeps its `setData` loop, which works there as in MapLibre GL JS. `docs/reference/maplibre-differences.md` needs no
line, because the compat entry has no `live` option.

## What the implementation adds

- A test in `test/host.mjs` that reads the pixels of the end of the trail and of the point in frames during a glide
  and finds no gap. It also covers a turn at the last vertex, a dashed line and two maps on one page.
- The section "A trail behind a point" in `docs/recipes/animation.md`, with the seven forms of the example of
  `examples/animation.*` extended by a trail, and the field in `docs/reference/description.md`.
- The message for `trail` above the bound and the one for `line-gradient` in `docs/reference/messages.md`, and a
  change of E51870, which then allows `line` layers.

## Decisions for the owner

1. **The approach.** Recommended: option A, `live: {trail: N}` with a `line` layer on the live source. The app writes
   one number, the trail has no gap by construction, and an update costs the same for any length. Option B keeps an
   unbounded, queryable history but costs 8.3 ms in the worker for each position of a 10,000-point line and can show
   an overlap for a few frames. Option C is not recommended.
2. **The form and the bound of `trail`.** Recommended: a number of positions, with a bound of 10,000 and a message
   above it. The other form is an object (`trail: {positions: 600}`), which leaves room for a time window such as the
   last 60 s.
3. **`line-gradient` on a trail.** Recommended: leave it out of the first version with a message, and file a
   follow-up. The other choice builds the whole trail again in each frame, which costs about 1 ms for 500 positions
   and 8 ms for 10,000.
4. **The size.** Option A adds an estimated 0.6 to 0.9 KB gzip to the part `animate`, which loads only for a map with
   `live`, and 40 to 80 B to the engine and the worker file.
