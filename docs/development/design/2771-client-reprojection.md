# Flat projections drawn from Mercator tiles on the client (#2771)

This is the design of a prototype, not of a shipped feature. The prototype is `src/reproject.ts` and its hooks on the
branch `claude/upbeat-wozniak-1pfjnf`. It answers one question: can the library draw the projections that
[discussion 491 of MapLibre](https://github.com/maplibre/maplibre/discussions/491) proposes (Equal Earth and
equirectangular, from the usual Mercator tiles) with a part that loads on demand, at the speed of the globe? The
measurements below say yes. The open points at the end need the owner before a pull request ships anything.

## What the prototype does

A style or a description with `projection: {type: 'equal-earth'}` or `{type: 'equirectangular'}` draws the map in that
projection, in both entries. The tiles, the sources and the style are those of a Mercator map. Positions in the API
stay longitude and latitude, and the zoom stays the Mercator zoom.

- The central meridian is the longitude of the center of the view. North is up at the center, and a pan to the east
  or west turns the world inside its outline, as a globe turns. The world has no edge to stop at.
- The scale is that of the globe: a radius of the sphere has as many pixels as at the center of a Mercator map of the
  same zoom. A pan to the north or south changes the zoom so that the world keeps its size, as on the globe.
- Between zoom 11 and 12 the map turns into Mercator, as the globe does. Past zoom 12 the map is a Mercator map with
  the usual programs.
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

- `src/geo.ts`: `flatName` knows the two names, and `globeStops` gives them the stops of the globe.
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
fragment shader changes, and the tile workers do not know where the cut is.

### Line widths

Equal Earth is not conformal: a tile unit has more pixels in one direction than in another. A line that is extruded
in tile units would be wider along some directions. `lineScale(t, e)` of the flat GLSL measures the length on the
plane of a step of 64 tile units along the extrusion `e`, and scales the extrusion by it. Borders at latitude 66 have
one width in every direction in the prototype.

## Measurements

Sizes are bytes gzip from `pnpm test:size`, before (2b092b5) and after.

| File | Before | After | Change |
|---|---|---|---|
| Page script, up front | 53910 | 54056 | +146 |
| Page script of maplibre-compat, up front | 64058 | 64197 | +139 |
| `map-jr-gl-worker.js` | 93062 | 93261 | +199 |
| `map-jr-gl-worker-reproject.js`, on demand | | 3546 | new |
| `map-jr-gl-worker-globe.js`, on demand | 5606 | 5611 | +5 |
| Download of a map, under the target | 11150 | 10805 | |
| Download of a map with maplibre-compat, under the target | 1002 | 664 | |

A map with a flat projection downloads the part `reproject`, the part `globe` (for the grid of the image tiles) and
the part `subdivide`. A Mercator map downloads nothing more than before.

Speed is from Chromium with software WebGL on the development machine (no GPU), the renderer on the main thread, a map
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

Checks that ran: `pnpm test` (769 unit tests, 12 of them new in `test/unit/reproject.test.ts`), the 135 render tests
of `projection/` with their lines unchanged, and a script that drags, zooms with the wheel and changes the projection
between `mercator`, `globe` and the two new names in Chromium, in the worker and on the main thread.

## What the prototype does not do

- It has no documentation, no example, no render test of its own, and no message for a mistake.
- Custom layers get the matrices of the globe. 3D terrain, `fill-extrusion`, `heatmap`, `hillshade` and
  `color-relief` have their GLSL, and none of them ran.
- The `sky` of the style is not drawn.
- A fling and a pan with the keys use the speed of the globe (`Transform.panned`), which is off by the scale of the
  projection at the center.
- A label of a tile that is drawn twice is placed twice at the same position, and the second is hidden by the first.
- Text on the ground and text along a line take the scale of the sphere (`globeStep` in `src/placement.ts`). That is
  the mean scale of an equal-area projection, and it is off in equirectangular at high latitudes.
- The edge of the world is not smoothed.
- `fitBounds` and the queries of features did not run with a flat projection.
- Nothing ran on a GPU, on a phone or in Safari.

## Sources

The formulas of Equal Earth are those of Šavrič, Patterson and Jenny, "The Equal Earth map projection" (2018). The
code is new. The method of the mix with Mercator and of the scale is that of the globe of this library, which follows
MapLibre GL JS (BSD-3-Clause, named in `ACKNOWLEDGEMENTS.md`). A pull request that ships this adds the paper to
`ACKNOWLEDGEMENTS.md`.

## Decisions and open points

The owner decided these on 2026-11-30 (#2771):

- The prototype goes into a draft pull request. It does not merge as it is.
- The built-in names ship first. A projection that a page registers gets its own issue, after #1729 has settled how
  the workers import a script. The object `{f, glsl}` is all that a projection is, but the function `f` cannot be sent
  to the engine in a worker.
- The tiles take the level of the mean scale of a tile, as measured above.

These are open:

1. **The central meridian.** The prototype follows the center of the view. The other choice is a fixed meridian
   (0, or a field of `projection`), which gives the usual world map at every center and makes a zoomed view slant
   away from the meridian.
2. **The names.** MapLibre has not settled them: the proposal names `equal-earth` and `equirectangular`, and the issue
   of the style specification (maplibre-style-spec 1623) is open. A name that ships here can differ from the one that
   MapLibre ships later.
3. **The second part.** A flat map loads the part `globe` only for `globeMesh` and `seams`. They can move to a module
   that both parts contain.
