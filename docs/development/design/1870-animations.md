# Animations in the renderer (#1870)

This design proposes how the map of `@map-jr/map-jr-gl` animates features itself, so that a pulsing layer, a moving
point and a camera that follows a point are smooth without work on the page at each frame. It is a proposal for the
owner's decision. The experiment of 2026-11-24 is ported to `main` on the branch of this pull request, and the numbers
below come from that port.

## What an application does today

An application that shows a moving vehicle or its own position does one of these:

- It sets new GeoJSON with `data` (or `setData` in the compat entry) at each position. Each change sends the whole
  collection to the tile workers and builds the tiles again, so a position that arrives once a second jumps once a
  second. To glide, the page must set new data at each frame, which builds tiles at each frame.
- It moves an HTML marker. The marker glides with a CSS transition, but it is a DOM element: a thousand of them are
  slow, they do not sit under the labels of the style, and they lag the drawn map by a frame while the map moves.
- It changes a paint value at each frame (`update` with a new `layers`, or `setPaintProperty`) for a pulse. Each call
  goes through the description, the style and the engine, and the page must run a loop of frames.
- It calls `moveTo` at each new position to follow a point. The camera move and the drawn point arrive in different
  frames, so the point shakes on the screen.

MapLibre GL JS has no feature for any of these; its examples use the same loops. Mapbox GL JS has none either, apart
from `line-trim-offset` for the progress of a route (#4103).

## The proposal

Three parts, each usable alone. Each is a field of the description (`MapDescription`) or an option of a source, so
it reaches the Vue, React and Svelte adapters as the other fields do: a new field is one more prop of the Vue
component, and `pnpm test:consistency` checks it.

### 1. Paint loops: `animations`

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  data: {me: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [-74.0065, 40.7085]}}},
  layers: [
    {id: 'me-halo', type: 'circle', source: 'me', paint: {'circle-color': '#1d6fdc', 'circle-radius': 8}},
    {id: 'me', type: 'circle', source: 'me', paint: {'circle-color': '#1d6fdc', 'circle-radius': 6}},
  ],
  animations: [
    {layer: 'me-halo', paint: {'circle-radius': [8, 24], 'circle-opacity': [0.6, 0]}, duration: 1500, easing: 'ease-out'},
  ],
});
```

- Each item names a `layer`, and for each paint property under `paint` the two values that it goes between. This is
  the shape of `setAnimations` of the port, which the owner can try today.
- `duration` is the time of one pass in milliseconds and `delay` moves the passes later. `repeat` is `true` (the
  default: each pass starts again), `'alternate'` (back and forth) or `false` (one pass). `easing` is `'linear'` (the
  default), `'ease'` or `'ease-out'`.
- The value replaces the paint value of the layer while the item is in `animations`. When the item is removed, the
  layer returns to its paint value with the usual paint transition.
- Only a number or a color is animated. In a tiled layer the value is the same for every feature, because the engine
  sets it as a uniform at each frame and builds no tile again. A data-driven paint value of the layer is replaced
  while the animation runs, and the map warns once when it replaces one. A layer of a live source (part 2) can
  animate per point.

### 2. Moving points: a `live` GeoJSON source

```js
import {createMap} from '@map-jr/map-jr-gl';

const vehicles = positions => ({
  type: 'FeatureCollection',
  features: positions.map(p => ({type: 'Feature', id: p.id, properties: {speed: p.speed}, geometry: {type: 'Point', coordinates: p.at}})),
});

const describe = positions => ({
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  sources: {vehicles: {type: 'geojson', live: {glide: 1000}}},
  data: {vehicles: vehicles(positions)},
  layers: [{id: 'vehicles', type: 'circle', source: 'vehicles', paint: {'circle-color': '#d6453d', 'circle-radius': 5}}],
});
```

- `live` on a GeoJSON source of `sources` tells the map that the source holds points that move. The map draws them in
  the engine at each frame and does not cut them into tiles.
- A feature whose `id` was in the last `data` moves from its last position to the new one over `glide` milliseconds,
  and its number properties move to their new values (so `circle-radius: ['get', 'size']` grows smoothly). A new id
  appears at its position, and an id that is gone disappears.
- The positions still arrive through `data`, which the application already uses. Nothing new reaches the adapters.
- A live source takes `Point` features only, and `circle` layers only in the first version. A line, a polygon or a
  `symbol` layer on a live source gets a `[map-jr-gl]` message that says what to write instead.

### 3. A camera that follows a point: `follow`

```js uses=map,description
map.update({...description, follow: {source: 'vehicles', id: 'bus-12'}});
```

- While `follow` names a live point, the center of the camera is that point in every frame, in the same frame as the
  point is drawn. Zoom, bearing and pitch stay free: a pinch zooms around the followed point.
- A pan by the user ends the follow, and the map calls `onFollowEnd` (a new callback of the description) so that the
  application can show a button to follow again. The application removes `follow` from its description there.
- A description with `view` and `follow` reports the followed center through `onViewChange` at each frame, as for
  any other move.

## Decisions for the owner

Each decision has the recommendation first.

1. **Does a map with a repeating animation report `idle`?** Recommended: yes, once the style and the tiles have
   loaded, as the experiment does. The map keeps drawing every frame, and `state.idle` and the event `idle` keep their
   meaning "everything is loaded and placed". Without this, `toImage()`, `toBlob()` and any application that waits
   for `idle` would wait forever while a location dot pulses. The same holds for a glide and a follow: in the port, a
   map that follows a point is not idle until its glide ends, so with a GPS that sends a position each second
   `toBlob()` never resolves. Recommended: a glide and a follow do not hold `idle` either. The other choice (no
   `idle` while anything moves) matches MapLibre GL JS with a continuous repaint, where `idle` never fires.
2. **The API: fields of the description, or the three methods of the experiment?** Recommended: fields, as above.
   The methods would need their own Vue prop, React prop and Svelte prop anyway (rule 3 of "Definition of done"), and
   the description already carries the moving data in `data`.
3. **Does the compat entry get any of it?** Recommended: no. MapLibre GL JS has nothing to stay compatible with, and
   the compat entry exists to replace MapLibre GL JS. A compat application that wants it can move to the main entry.
   The `GeolocateControl` of the compat entry could later draw its dot as a live point, which is an internal choice.
4. **`prefers-reduced-motion`.** Recommended: a paint loop stops at its `from` value when the user asks for reduced
   motion, unless the entry has `essential: true` (the same word as `moveTo`). A glide of a live point is not
   decoration, so it stays.
5. **Power.** A map with a loop draws every frame. Recommended: the map draws no frame of a loop while its element is
   scrolled out of view (an `IntersectionObserver`; `src/` has none today, read on `main` f5d947cc), and a hidden page
   draws none because the browser stops `requestAnimationFrame`. That the worker renderer stops in a hidden page too
   is read in the browsers' documentation, not run.
6. **The size.** Decided by the owner on 2026-12-11: the code of the three parts is the part `animate`, which loads at
   the first call of one of the methods (see "Numbers"). A map without animations requests nothing more, and the worker
   file grows by 208 bytes and the page script by 177 for the hooks and the methods, against 1,402 and 158 when the
   code was in the files that load up front. The cost is one request at the first call. The standalone files contain
   every part, and they stay under their ceilings: `map-jr-gl-standalone.js` has 5,481 bytes left under 460.0 KB.
7. **The location dot of `GeolocateControl`.** It draws its dot and its accuracy circle as elements of the page, so
   they jump at each position. Recommended: keep the elements in the compat entry, because pages style them with the
   `maplibregl-user-location-*` classes, and decide for the main entry after the first version ships.

## Numbers

The port on this branch keeps the three methods of the experiment (`setAnimations`, `setLivePoints`,
`followLivePoint`, marked experimental), because the shape of the API is decision 2. The cost of the fields above is
the same code plus the reading of three fields. All numbers come from the owner's Mac (Apple M4) on 2026-12-11, in
headless Chromium through `test/launch.mjs` at 1024 × 768 and a pixel ratio of 2, with other workers on the machine.
Headless timing is relative. No phone, no Safari and no 3D terrain were tried.

### Size (gzip, `pnpm test:size`, `main` 9afd8487 against the branch)

The code of the three parts is the part `animate` (src/engine/animate.ts), which the engine loads at the first call of
one of the methods (decision 6). The column "Up front" is the first port, which had the code in the files that load up
front.

| File | `main` | Up front | Part `animate` | Room under the ceiling |
|---|---|---|---|---|
| Worker file | 116,467 | 117,869 (+1,402) | 116,675 (+208) | |
| Page script that loads up front | 61,397 | 61,555 (+158) | 61,574 (+177) | |
| Page script of the compat entry, up front | 71,535 | 71,670 (+135) | 71,675 (+140) | |
| Engine on the main thread (on demand) | 115,711 | 117,097 (+1,386) | 115,907 (+196) | 829 bytes under 114.0 KB (up front: 361 over) |
| `map-jr-gl-worker-animate.js` (on demand) | | | 1,981 | ceiling 12.0 KB |
| `map-jr-gl-animate-*.js`, the chunks of the main thread (on demand) | | | 2,036 and 2,099 | no ceiling in the check |
| `map-jr-gl-standalone.js` | 461,672 | 464,895 (+3,223) | 465,559 (+3,887) | 5,481 bytes under 460.0 KB |
| `map-jr-gl-maplibre-compat-standalone.js` | 437,685 | 440,838 (+3,153) | 441,319 (+3,634) | 4,121 bytes under 435.0 KB |
| `server.js` | 147,184 | 147,184 | 147,195 (+11) | 261 bytes under 144.0 KB |

The download of a map goes from 22,218 to 22,603 bytes over the target of a third of MapLibre GL JS, and with the
compat entry from 22,628 to 22,976 (up front: 23,778 and 24,165). The target does not block a merge (#2595). The two
chunks of the main thread were measured with `gzip` at its default level, because the check does not list them. The
standalone files contain every part, so the part does not make them smaller.

### Speed

| Case | Engine time of a frame, worker | Main thread |
|---|---|---|
| A pan with no animation | 0.67 ms | 1.40 ms |
| A location dot with a pulse and a glide | 0.84 ms | 0.77 ms |
| Follow at a pitch of 60 | 1.90 ms | 2.25 ms |
| 1,000 more live points | 1.63 ms | 1.49 ms |
| 5,000 more live points | 3.37 ms | 3.94 ms |
| 20,000 dots in tiles whose radius pulses | 0.46 ms | 1.30 ms |

- Every case kept 60 frames per second, with no late frame in 480 to 540 frames, in both renderers.
- The dot glides within 0.18 px of a constant speed with a glide of 1 s (0.11 px on the main thread). Without a glide
  it is up to 14.3 px off, because it jumps once a second.
- With the follow in the engine, the dot stays 0.35 px from the center of the map. When the page calls `moveTo` at
  each position instead, it is up to 9.5 px off.
- A usual map without animations does not reach `idle` later with the part. In two sittings of 15 runs, the time to
  idle was 162 and 163 ms on `main` and 162 and 158 ms on the branch with the worker renderer, and 164 and 160 ms
  against 160 and 161 ms on the main thread (`pnpm bench --only='^load$' --gl=gpu`, medians; the GPU of the M4,
  through ANGLE Metal; the builds take turns in each run). A first sitting of 7 runs gave 166 against 177 ms and 170
  against 190 ms, with ranges that overlap.
- The part costs one request at the first call. From the first `setLivePoints` to the first frame that shows the
  point took 25.3 ms with the part and 9.4 ms up front with the worker renderer, and 16.9 ms against 2.5 ms on the
  main thread (10 runs each, medians, headless Chromium in software, a local server without network delay). Over a
  real network the request adds its round trip.
- When the part does not load, the map reports one error through `onError` for the first call, draws without the
  animations and stays idle.
- Firefox and WebKit of Playwright draw the demo with no error: 56 to 60 and 54 to 57 frames per second with 200 live
  points.
- The globe and a pitch of 60 draw correctly on screenshots. A projection of `addProjection` was not tried, and live
  points would be placed wrong there, because they use the Mercator matrix of a tile.

The full tables and the screenshots are in the description of the pull request.

## What is not in the first version

Each is a later issue, if the owner decides to build this.

| Part | What it takes |
|---|---|
| Live icons (`symbol` with `icon-image`, no text) | A quad for each point, a request for the image from the engine, and `icon-rotate` that turns the short way. Text stays out, because glyphs go through label placement. |
| Queries on live points | A hit test in the engine, so that `onClick`, `hoverState` and `queryRenderedFeatures` find a live point. |
| 3D terrain | A live point is drawn at the height 0 today; it needs the elevation at its position. |
| Moving lines | A live line would be tessellated in the engine when it changes. For a GPS trail, a tiled line for the history and a live segment from its last vertex to the dot is enough. |
| A route that draws itself | `line-trim-offset` (#4103), animated by a paint transition or by `animations`. |
| A moving dash | A dash offset uniform in the line shader. No style property exists for it in MapLibre or Mapbox. |
| Prediction | The glide is linear over the interval between two positions, so the dot shows the position of one interval ago. A glide that extrapolates from speed and heading would remove the delay, with a jump back when the vehicle turns. |

## Issues, if built

The issue #1870 becomes a tracking issue with one issue for each part: paint loops; live points for circles; follow;
then the rows of the table above.
