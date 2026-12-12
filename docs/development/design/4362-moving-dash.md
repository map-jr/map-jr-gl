# Design: a moving dash along a line (#4362)

This design adds a dash that moves along a line, as in an "ant path" that shows a flow or a direction of travel. It
belongs to the animations of the main entry (#1870) and builds on the field `animations` of the description
(`MapDescription`), which #4172 adds. The owner's decisions of 2026-12-12 on #1870 apply: the API is a field of the
description, the compat entry gets none of it, reduced motion keeps the first value, and the code loads on demand in
the part `animate`.

## What an app does today

No style property moves a dash in MapLibre GL JS or in Mapbox GL JS. The Mapbox GL JS example "Add an ant path
animation to a line" (`docs.mapbox.com/mapbox-gl-js/example/animate-ant-path/`) draws the effect with two line layers.

A solid layer at a low opacity fills the gaps. A dashed layer on top gets a new `line-dasharray` from a list of 14 arrays
of three or four values each time that `requestAnimationFrame` finds a new step of 50 ms. Each array is the same dash
pattern, shifted by half a line width. MapLibre GL JS has no example of this kind.

On the main entry, the same method is a `map.patch({layers})` with a new `line-dasharray` at each step. The library
draws a dasharray that is the same for the whole layer with the uniform `u_dash` of the line shader
(`src/engine/gl.ts`, where `L.p.dash` is evaluated for the batch). `layerRules` of `src/engine/rules.ts` leaves such a
paint value out of the rules of the tiles, so a new dasharray builds no tile.

### Measured cost

A standalone Playwright script measured it on 2026-12-12, on this branch, in headless Chromium (the build that
Playwright pins) with WebGL in software. The map is 800 × 600 px at zoom 14 and shows a GeoJSON line of 60 segments in
two line layers of width 6 px, as in the example.

Each run counts the `render` events of the map and the tile events of
`_tileReport` (kind `rebuild`) over 3 s, after `idle`. The machine had a load of 6 to 12 on 4 cores, so the frame counts
vary from run to run. The table gives the range of three runs.

| What the page does | Renderer | Frames in 3 s | Tiles built | Calls of `patch` | Page time in `patch` |
|---|---|---|---|---|---|
| Nothing (idle) | worker | 2 | 0 | 0 | 0 ms |
| Nothing (idle) | main | 2 | 0 | 0 | 0 ms |
| `patch` of the dasharray each 50 ms (the example) | worker | 61 | 0 | 60 | 8.5 to 10.3 ms |
| `patch` of the dasharray each 50 ms (the example) | main | 61 | 0 | 60 | 8.2 to 11.0 ms |
| `patch` of the dasharray at each animation frame | worker | 119 to 179 | 0 | 145 to 181 | 17.9 to 26.6 ms |
| `patch` of the dasharray at each animation frame | main | 91 to 92 | 0 | 180 to 181 | 18.1 to 18.9 ms |
| A paint loop of `animations` (`line-opacity`), for comparison | worker | 133 to 180 | 0 | 0 | 0 ms |
| A paint loop of `animations` (`line-opacity`), for comparison | main | 129 to 172 | 0 | 0 | 0 ms |
| `patch` of a `filter` each 50 ms, as a control that builds tiles | worker | 98 to 122 | 335 to 360 | 58 to 60 | 6.6 to 14.5 ms |
| `patch` of a `filter` each 50 ms, as a control that builds tiles | main | 111 to 122 | 342 to 360 | 59 to 60 | 8.4 to 11.1 ms |

The method of the example works on this library and builds no tile. Its costs are of another kind:

- The dash moves in steps of half a line width, 20 times a second, so the motion is visibly jerky. A finer list moves
  more smoothly, and it costs one `patch` for each step.
- Each step costs the page about 0.15 ms in `patch` (the diff of the description and a message to the renderer), and the
  page must run its own loop of `requestAnimationFrame`, also while the map is scrolled out of view.
- On the main renderer, a `patch` at each animation frame drew 91 frames for 180 calls, so the map drew every other step.
  The same loop on the worker renderer drew most of the steps.
- The page computes the shifted arrays itself. A dash pattern with more than four values cannot be shifted this way,
  because the shader draws the first four values of a dasharray (`u_dash` is a `vec4`).

## How the shader would do it

The vertex shader of the line passes the distance along the line as `v_dist` (from the attribute `a_dist`). The
fragment shader computes the place in the dash pattern as
`t = mod(v_dist * u_dashScale / fw - h, period)`, where `period` is the sum of the four values of `u_dash` in line
widths, and `fw` is the width at the whole zoom level. `line-pattern` computes the place in its image from the same
distance: `fract(v_dist * u_dashScale * u_patSize.y / (u_patSize.x * max(v_fw, 0.5)))`.

A dash offset is one uniform, `u_dashOffset`, in periods of the pattern, which the fragment shader subtracts in both
places: `- u_dashOffset * period` for the dashes, and `- u_dashOffset` inside `fract` for the image of `line-pattern`.
The renderer sets it once for each line layer that it draws, next to `u_dash`. No vertex changes, so no tile is built
when the value changes, and `layerRules` needs no change as long as the value is the same for the whole layer.

An offset that grows moves the dashes toward the end of the line, in the direction of its coordinates (read in the
shader, not measured).

The distance of a dash starts again at 0 at the edge of each tile piece (see `slices` in
`src/tiles/tile.ts`), as in MapLibre GL JS. The offset moves every piece by the same amount, so the joins at the edges of
tiles stay where they are today. The dashes are sized by the width at the whole zoom level, so the speed in pixels
changes at each whole zoom level, as the length of the dashes does.

A prototype of this change (the uniform, its upload in `gl.ts`, and the field of option 1 in `src/engine/animate.ts`)
moved the dashes in both renderers: two screenshots 250 ms apart differ, and the frames and tiles of 3 s were these.

| Prototype | Renderer | Frames in 3 s | Tiles built |
|---|---|---|---|
| `dashOffset: [0, 1]`, `duration: 1000` | worker | 178 to 180 | 0 |
| `dashOffset: [0, 1]`, `duration: 1000` | main | 168 to 173 | 0 |

### Cost in bytes

`pnpm test:size` with the prototype, against this branch without it (gzip):

| File | Before | Prototype | Change |
|---|---|---|---|
| `map-jr-gl-worker.js` | 117,202 B | 117,222 B | +20 B |
| engine on the main thread, on demand | 116,377 B | 116,419 B | +42 B |
| `map-jr-gl-worker-animate.js` (the part `animate`), on demand | 2,257 B | 2,361 B | +104 B |
| page script, up front | 63,174 B | 63,172 B | none |

The prototype repeats the timing of a pass in `animateLayer`. A version that shares that code with the paint values
would add less to the part `animate`. Options 2 and 3 cost about the same in the shader. Option 2 also adds an entry to
`SPEC` in `src/style/style.ts` and to the values that the development build checks (not measured).

## Option 1: a field `dashOffset` of an item of `animations` (recommended)

An item of `animations` gets the field `dashOffset`, two numbers in periods of the dash pattern. The offset goes from
the first number to the second in `duration`, with the `easing`, `delay`, `repeat` and `essential` of the item, as a
paint value does. `[0, 1]` with `repeat: true` (the default) moves the dashes by one period in each pass, so the motion
has no jump at the end of a pass, whatever the dasharray.

`[1, 0]` moves them the other way. The field also moves the
image of `line-pattern`, whose period is the length of the image along the line. `paint` becomes optional in an item
that has `dashOffset`.

```js
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A route in Manhattan with dashes that move toward its end.
import {createMap} from '@map-jr/map-jr-gl';

const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0063, 40.7041],
      [-74.0031, 40.7069],
      [-74.0008, 40.7077],
      [-73.9975, 40.7098],
    ],
  },
};

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.002, 40.707], zoom: 15},
  sources: {route: {type: 'geojson'}},
  data: {route},
  layers: [
    {
      id: 'route-back',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#d18f00', 'line-width': 6, 'line-opacity': 0.4},
    },
    {
      id: 'route-dash',
      type: 'line',
      source: 'route',
      paint: {
        'line-color': '#d18f00',
        'line-width': 6,
        'line-dasharray': [3, 4],
      },
    },
  ],
  // The dashes move by one period (3 + 4 line widths) each second.
  animations: [{layer: 'route-dash', dashOffset: [0, 1], duration: 1000}],
});
```

- **The engine:** `restyle` in `src/engine/animate.ts` sets a function of the time on the compiled layer, and
  `gl.ts` reads it when it sets `u_dashOffset`. A layer that is not of the type `line`, or that has neither a
  `line-dasharray` nor a `line-pattern`, gets a warning once.
- **What it does well:** it adds no name to the style, so a style stays valid for MapLibre GL JS. A loop is seamless
  without arithmetic in the app, and decisions 4 and 5 of #1870 apply with no new code.
- **What it does not do:** the app cannot set an offset that stays still, or one for each feature. A still offset can
  be `dashOffset: [0.5, 0.5]`.

## Option 2: a paint property `line-dash-offset` of this library

The library accepts a paint property of its own, `line-dash-offset`, in line widths as `line-dasharray`, with the
default 0. An item of `animations` moves it as any number: `paint: {'line-dash-offset': [0, 7]}`. A seamless loop goes
from 0 to the sum of the dasharray (7 for `[3, 4]`). The value is the same for the whole layer. A value with `get` or
`feature-state` would need a vertex attribute and new tiles, so it gets a warning, as a paint value for each feature
does in `animations` today.

```js
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A route in Manhattan with dashes that move toward its end.
import {createMap} from '@map-jr/map-jr-gl';

const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0063, 40.7041],
      [-74.0031, 40.7069],
      [-74.0008, 40.7077],
      [-73.9975, 40.7098],
    ],
  },
};

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.002, 40.707], zoom: 15},
  sources: {route: {type: 'geojson'}},
  data: {route},
  layers: [
    {
      id: 'route-back',
      type: 'line',
      source: 'route',
      paint: {'line-color': '#d18f00', 'line-width': 6, 'line-opacity': 0.4},
    },
    {
      id: 'route-dash',
      type: 'line',
      source: 'route',
      paint: {
        'line-color': '#d18f00',
        'line-width': 6,
        'line-dasharray': [3, 4],
        'line-dash-offset': 0,
      },
    },
  ],
  // The offset goes from 0 to 7 line widths (one period of [3, 4]) each
  // second.
  animations: [
    {layer: 'route-dash', paint: {'line-dash-offset': [0, 7]}, duration: 1000},
  ],
});
```

- **What it does well:** an app can set an offset that stays still, and `animations` needs no new field.
- **What it does not do well:** it is the first paint property that neither MapLibre GL JS nor its style specification
  has. MapLibre GL JS rejects a style that has it, and the development build of this library warns about an unknown
  property today (`E11139` of `src/page/mistakes.ts`), so that check needs an exception.
- **The name:** it can clash with a property that the specification adds later.
- **The compat entry:** the paint property is in the core, so a style that the compat entry loads
  draws it too, unless the compat entry removes it, which works against decision 3.
- **The units:** in line widths, the app must compute the period for a seamless loop, and a change of the dasharray
  breaks the loop until the app changes the offset too.

## Option 3: an offset for `line-pattern` only

The app draws an image (for example a chevron) with `line-pattern`, and the item of `animations` moves the image along
the line with a field `patternOffset` in lengths of the image. A chevron shows the direction better than a dash.

```js
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. A route in Manhattan with chevrons that move toward its end.
import {createMap} from '@map-jr/map-jr-gl';

const route = {
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'LineString',
    coordinates: [
      [-74.0063, 40.7041],
      [-74.0031, 40.7069],
      [-74.0008, 40.7077],
      [-73.9975, 40.7098],
    ],
  },
};
// A chevron that points along the line, 16 × 8 CSS pixels.
const chevron =
  '<svg viewBox="0 0 16 8"><path d="M4 1l5 3-5 3" fill="none" stroke="#d18f00" stroke-width="2"/></svg>';

createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.002, 40.707], zoom: 15},
  sources: {route: {type: 'geojson'}},
  data: {route},
  images: {chevron},
  layers: [
    {
      id: 'route-arrows',
      type: 'line',
      source: 'route',
      paint: {'line-width': 8, 'line-pattern': 'chevron'},
    },
  ],
  // The chevrons move by the length of one image each 800 ms.
  animations: [
    {layer: 'route-arrows', patternOffset: [0, 1], duration: 800},
  ],
});
```

The shader change is the same as in option 1, so a field for the pattern alone saves no bytes. It leaves out the dashes,
which the issue asks for. Option 1 covers this case with the same field, so this option is listed for the name and the
scope only.

## What other projects have

- **Mapbox GL JS** (its documentation only, read on 2026-12-12): the line layer of its style specification has
  `line-dasharray`, `line-pattern`, `line-trim-offset` and `line-trim-color`, and no property that moves a dash. Its
  example of an ant path steps `line-dasharray` from the page, as described above.
- **maplibre-style-spec:** a search of its issues and pull requests on 2026-12-12 for "dash", "dasharray",
  "dash-offset", "dashoffset", "marching" and "ant path" found no proposal for a dash offset. The same search in
  maplibre-gl-js found none either. The proposal of a timed fade (`line-fade-zoom`, maplibre-style-spec#2019) is the
  nearest, and it is about opacity.
- **Other APIs:** SVG (`stroke-dashoffset`), the canvas 2D API (`lineDashOffset`) and Leaflet (`dashOffset`) name this
  "dash offset". In SVG and in the canvas, a positive offset moves the dashes toward the start of the path, which is the
  opposite of options 1 and 2.

## The compat entry

Decision 3 of #1870 says that the compat entry gets none of the animations. Option 1 follows it with no extra code,
because the compat entry has no `animations`. With option 2, the compat entry would draw `line-dash-offset` from a
style, because the paint values are compiled in the core, unless it leaves the property out with a warning.
`docs/reference/maplibre-differences.md` gets a line in "What this library adds" for options 1 and 3, and a line for the
unknown property in the style for option 2.

## What the pull request of the feature contains

- The uniform `u_dashOffset` in the line shader of `src/engine/gl.ts`, set for each line layer.
- The field in `LayerAnimation` (`src/style/style.ts`) and in `src/engine/animate.ts`, with a warning once for a layer
  that has no dash and no pattern.
- A check in `test/interact/` that a dashed layer with the field draws other pixels 250 ms later in both renderers and
  builds no tile (`_tileReport`), and a check that reduced motion keeps the first value.
- `docs/reference/description.md` (the table of `LayerAnimation`), the recipe `docs/recipes/animation.md` or a recipe of
  its own with the seven forms of an example in `examples/`, and the line in `maplibre-differences.md`.

## Decisions for the owner

1. **The API.** Recommended: option 1, a field of the item of `animations`, because it keeps styles valid for MapLibre
   GL JS, loops without arithmetic in the app and stays out of the compat entry. Option 2 is a paint property of this
   library's own, and option 3 moves only `line-pattern`.
2. **The name and the unit of the field.** Recommended: `dashOffset` in periods of the pattern, a name that SVG, the
   canvas and Leaflet use. Another name is `flow`. The unit can be line widths instead, as `line-dasharray` has.
3. **The direction.** Recommended: a growing offset moves the dashes toward the end of the line, which is what a flow
   shows. SVG and the canvas use the other sign.
4. **The image of `line-pattern`.** Recommended: the same field moves it too, for no extra bytes in the shader.
