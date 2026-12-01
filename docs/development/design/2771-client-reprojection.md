# Flat projections drawn from Mercator tiles on the client (#2771)

This is the design of the flat projections of pull request #2772. The code is `src/reproject.ts` and its hooks. It answers one question: can the library draw the projections that
[discussion 491 of MapLibre](https://github.com/maplibre/maplibre/discussions/491) proposes (Equal Earth and
equirectangular, from the usual Mercator tiles) with a part that loads on demand, at the speed of the globe? The
measurements below say yes. The decisions of the owner and the open points are at the end.

## What the code does

A style or a description with `projection: {type: 'equal-earth'}` or `{type: 'equirectangular'}` draws the map in that
projection, in both entries. The tiles, the sources and the style are those of a Mercator map. Positions in the API
stay longitude and latitude, and the zoom stays the Mercator zoom.

- The central meridian is the longitude of the center of the view. North is up at the center, and a pan to the east
  or west turns the world inside its outline, as a globe turns. The world has no edge to stop at.
- The scale is that of the globe: a radius of the sphere has as many pixels as at the center of a Mercator map of the
  same zoom. A pan to the north or south changes the zoom so that the world keeps its size, as on the globe.
- The view stays on the world as on Mercator (#2815, #2816): while the world is less tall than the view the center
  stays at the equator, and otherwise the top and the bottom of the world stop at the edges of the view.
  `constrain` of `Transform` does this from the stops and `flatY` of `src/geo.ts`, before the part has loaded, and it
  keeps the size of the world when it moves the center (a zoom that is passed stays as it is).
- Between zoom 4 and 8 the map turns into Mercator by default (the globe does between zoom 11 and 12). Past zoom 8 the
  map is a Mercator map with the usual programs. A style can move the change with the expression that MapLibre has for
  the globe: `{type: ['interpolate', ['linear'], ['zoom'], a, 'equal-earth', b, 'mercator']}`.
- The area outside the world is transparent.

## How it works

The globe (#463) already draws Mercator tiles in another projection. It has a cut of the tile geometry along a grid
(`subdivide.ts`), a variant of each map-space program that is compiled with the GLSL of `GLOBE_GLSL`, and the functions
of the camera that `Transform.globe` holds. A flat projection uses all three. `of(name)` of `src/reproject.ts` returns
the functions of `globe.ts` that differ on a plane, and a GLSL text with the same function names.

| Piece | Globe | Flat projection |
|---|---|---|
| Cut of the tiles in the tile workers | the part `subdivide` | the same part, unchanged |
| GLSL of the programs | `GLOBE_GLSL` of `globe.ts` | `of(name).GLOBE_GLSL`, with the same function names |
| Camera functions (`frame`, `toScreen`, `toLngLat`, `turnTo`, `drag`, `bounds`, `covering`) | `globe.ts` | `of(name)` |
| Grid of image tiles, its seams, the rows to the poles | `globeMesh`, `seams` of `globe.ts` | the same code: the engine loads both parts and merges them |
| When the code is in use | `Transform.globeness` above 0 | the same |

A projection is one object: `f(l, p)` takes the longitude from the central meridian and the latitude, in radians, to
x and y on the plane, and `glsl` is the body of the same function in GLSL. The inverse on the page is Newton's method
on `f`, so a projection needs no inverse formula. Equal Earth is 5 lines and equirectangular is 1.

The changes outside the part are small:

- `src/geo.ts`: `flatName` knows the two names, also inside an `interpolate` on `zoom`, and `globeStops` gives a name
  the stops of the globe. `tileCover` keeps the tiles of another world when `renderWorldCopies` is `false`, because
  they are the far side of the cut.
- `src/engine.ts` and `src/map.ts`: the code of `Transform.globe` is chosen by the name of the projection, and it is
  loaded again when the name changes. `projectionName` passes the two names, so that a change to Mercator is a change.
- `src/gl.ts`: the programs of the globe are linked again when the code changes. `lineScale` gets the direction of
  the extrusion, and the position of a tile on the sphere includes the world of the tile (`TileID.w`).
- `src/loader.ts`, `src/parts.ts`, `build.mjs`, `scripts/private-names.mjs`: the part has its lines.

### The meridian opposite the center

The world is cut at the meridian opposite the center, and that meridian moves with each pan. A tile that it crosses
is in the tile cover twice, one world apart (`TileID.w`, as the copies of the world in Mercator). The vertex shader
writes the longitude from the central meridian, in half turns, into clip-space z, so the GPU clips each copy at the
cut. The flat layers do not use the depth buffer, so z is free for this, as it is for the horizon of the globe. No
fragment shader changes, and the tile workers do not know where the cut is. `fill-extrusion` and 3D terrain use z
for depth, so `horizonSide` is below zero past the cut and their fragment shaders discard there, as they do behind the
horizon of the globe.

### Line widths

Equal Earth is not conformal: a tile unit has more pixels in one direction than in another. A line that is extruded
in tile units would be wider along some directions. `lineScale(t, e)` of the flat GLSL measures the length on the
plane of a step of 64 tile units along the extrusion `e`, and scales the extrusion by it. Borders at latitude 66 have
one width in every direction in the prototype.

## Measurements

Sizes are bytes gzip from `pnpm test:size`, before (2b092b5) and after.

| File | Before | After | Change |
|---|---|---|---|
| Page script, up front | 53910 | 54074 | +164 |
| Page script of maplibre-compat, up front | 64058 | 64219 | +161 |
| `map-jr-gl-worker.js` | 93062 | 93281 | +219 |
| `map-jr-gl-worker-reproject.js`, on demand | | 3822 | new |
| `map-jr-gl-worker-globe.js`, on demand | 5606 | 5611 | +5 |
| Download of a map, under the target | 11150 | 10767 | |
| Download of a map with maplibre-compat, under the target | 1002 | 622 | |

A map with a flat projection downloads the part `reproject`, the part `globe` (for the grid of the image tiles) and
the part `subdivide`. A Mercator map downloads nothing more than before.

The speed was measured at the first commit of the pull request (1bda700), before the fixes of the review, and not
again. It is from Chromium with software WebGL on the development machine (no GPU), the renderer on the main thread, a map
of 1000 by 640 pixels with the style `liberty` of OpenFreeMap, and the median of 5 loads. The script time of a frame is
`ScriptDuration` of the browser over the frames of a pan of 3 seconds. The numbers are relative, and they move from
run to run: in an earlier run of 3 loads, Mercator and the globe took 2.6 and 3.2 ms at the world view, and Equal
Earth 3.1 ms.

| View | Projection | Time to idle | Script time of a frame |
|---|---|---|---|
| The world (zoom 1.5) | `mercator` | 1884 ms | 4.7 ms |
| | `globe` | 1714 ms | 5.2 ms |
| | `equal-earth` | 1310 ms | 3.2 ms |
| | `equirectangular` | 1610 ms | 4.1 ms |
| Europe (zoom 5) | `mercator` | 2619 ms | 17.8 ms |
| | `globe` | 1777 ms | 25.6 ms |
| | `equal-earth` | 1732 ms | 25.3 ms |
| | `equirectangular` | 2240 ms | 24.1 ms |

A flat projection costs what the globe costs. The new code is a small part of a frame: `project` takes 0.6 µs and
`covering` 0.1 to 0.6 ms for a source (Node), as those of the globe do.

The level of the tiles decides the speed of a view of the whole world, because every tile is in view. The prototype
takes the level of the mean scale of a tile: 2 vector tiles of zoom 0 and 14 image tiles at zoom 1.5, where the globe
asks for 4 and 4. With the level of the most stretched part of a tile (5 vector tiles of zoom 1 and 31 image tiles)
a frame took 6.9 ms of script in place of 3.2 ms.

Checks that ran: `pnpm test` (775 unit tests, 18 of them new in `test/unit/reproject.test.ts`), the 135 render tests
of `projection/` with their lines unchanged, and scripts that drag, zoom with the wheel and change the projection
between `mercator`, `globe` and the two new names in Chromium, in the worker and on the main thread.

## The review of 2026-11-30

An independent reviewer reproduced these faults in the first commit. The second commit fixes the first four, each
with a test that fails without the fix.

| Fault | State |
|---|---|
| Between zoom 11 and 12, `unproject`, a drag, a wheel zoom and `queryFeatures` were off by 15 px (Equal Earth) to 66 px (equirectangular) at 100, 100 of a map at 10, 48: the page inverted the plane and not the mix with Mercator. | Fixed: `place` finds the place by Newton's method on the mix. |
| With `renderWorldCopies: false` a quarter of the world was missing at the center 90. | Fixed in `tileCover`. |
| `fill-extrusion` was drawn past the edge of the world. | Fixed with `horizonSide`. 3D terrain takes the same path and did not run. |
| A drag that started outside the world made the map jump (to zoom -2 in one case). | Fixed: such a drag moves the map as a drag at the center does, and a place that cannot come under the pointer leaves the center where it was. |
| Text on the ground and text along a line are stretched: 2 times as wide in equirectangular at latitude 60, and 1.3 times as wide and 0.77 times as tall in Equal Earth. | Fixed in #2775: `stretch` of `src/reproject.ts` gives the shape of the plane at a point, and `groundSteps` of `src/placement.ts` takes the steps of a symbol on the ground through its inverse, so that text, icons and the query boxes of icons keep their shape and their size on the sphere. |
| `fitBounds` and `initialView.bounds` fit the box in Mercator: the box [100, -50, 150, -10] reaches 70 px past the top in Equal Earth. The globe is off by up to 21 px. | Fixed in #2776: `fit` of `src/reproject.ts` fits the box as the map draws it, and the map fits `bounds` of its options again once the code of the projection has loaded. The globe was off from MapLibre GL JS (by 33.8 px for `[-10, 50, 30, 70]` with a padding of 50), and `fit` of `src/globe.ts` now fits it as `GlobeCameraHelper` of MapLibre GL JS 6.17 does. |
| The shape of the map changes fast between zoom 11 and 12, because the plane is not conformal: by 2 times in equirectangular and about 1.7 times in Equal Earth at latitude 60. | Decided on 2026-11-30: the default range is zoom 4 to 8, and a style can change it with the zoom expression. |
| Custom layers and `calculateCameraOptionsFromTo` of the compat entry use the math of the sphere. | Open: #2777 (read, not run). |

The reviewer found these sound: the formulas in JavaScript and GLSL, views at the center ±180 and across the
antimeridian, zoom -2 to 11.5, pitch 60 with bearing 30, canvases of 20 by 20 and 3000 by 200 pixels, padding, every
order of changes between the projections with a part delayed by 1.5 seconds, `destroy()` while the part loads, a part
that fails to load, four maps on one page, the standalone build and the compat entry (`setProjection`,
`getProjection`, `projectiontransition`, `getBounds`).

## What the code does not do

- It has no render test of its own and no message for a mistake.
- The fault that the table above has as open (#2777).
- 3D terrain, `heatmap`, `hillshade` and `color-relief` have their GLSL, and none of them ran.
- The `sky` of the style is not drawn.
- A fling and a pan with the keys use the speed of the globe (`Transform.panned`), which is off by the scale of the
  projection at the center.
- A label of a tile that is drawn twice is placed twice at the same position, and the second is hidden by the first.
- The edge of the world is not smoothed.
- Nothing ran on a GPU, on a phone, in Firefox or in Safari.

## Sources

The formulas of Equal Earth are those of Šavrič, Patterson and Jenny, "The Equal Earth map projection" (2018). The
code is new. The method of the mix with Mercator and of the scale is that of the globe of this library, which follows
MapLibre GL JS (BSD-3-Clause, named in `ACKNOWLEDGEMENTS.md`). The paper is in `ACKNOWLEDGEMENTS.md`.

## Decisions and open points

The owner decided these on 2026-11-30 (#2771):

- The pull request #2772 merges with the faults #2775, #2776 and #2777 open.
- The built-in names ship first. A projection that a page registers gets its own issue, after #1729 has settled how
  the workers import a script. The object `{f, glsl}` is all that a projection is, but the function `f` cannot be sent
  to the engine in a worker.
- The tiles take the level of the mean scale of a tile, as measured above.
- The central meridian follows the center of the view.
- The map turns into Mercator between zoom 4 and 8 by default, so the shape changes slowly, and the map is
  equal-area only below that range. The range cannot end past zoom 12: the positions lose precision there, as on the
  globe. A style moves the range with the zoom expression.

These are open:

1. **The names.** MapLibre has not settled them: the proposal names `equal-earth` and `equirectangular`, and the issue
   of the style specification (maplibre-style-spec 1623) is open. A name that ships here can differ from the one that
   MapLibre ships later.
2. **The second part.** A flat map loads the part `globe` only for `globeMesh` and `seams`. They can move to a module
   that both parts contain.
