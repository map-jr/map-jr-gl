# Acknowledgements

Map Jr. GL is possible because of the work of other projects. Thank you to the people who made them.

## MapLibre GL JS

[MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) is the model for this library. Its license is
BSD-3-Clause.

- Map Jr. GL reads the MapLibre style specification and has an API that follows the API of MapLibre GL JS.
- Map Jr. GL contains no files of MapLibre GL JS. All the code is new, except the CSS, the tables of code points and the
  translations that the items below name.
- `update()` of the main API changes the layers of a new style object in place where only their `paint`, `layout` and
  `filter` differ, and moves the layers of `layers` to a new order without a new style. This follows the method of `diff` in the MapLibre style specification (BSD-3-Clause). The code is new.
- The development build of the compat entry checks the required fields of a style, the types of its values and the types
  of its expressions as the validation of the MapLibre style specification (BSD-3-Clause) does, and its `error` events
  repeat the short texts of that validation, such as `missing required property "source"`. The type check of expressions
  (`src/style/expr-check.ts`) is a close translation, changed, of the type check of expressions of that project (`checkSubtype` of `types.ts`, `ParsingContext` and the `parse` of each expression); `THIRD-PARTY-LICENSES.md` has its licence text. The rest of the code is new; `scripts/style-spec-values.mjs` writes the types, enum values and
  limits of the paint and layout properties from the specification file of that project.
- The TypeScript types of the layers and the names of the operators in `src/style/style-types.ts` are written by `scripts/style-types.mjs` from the
  specification file of the MapLibre style specification. `THIRD-PARTY-LICENSES.md` has its license text.
- The expressions `within` and `distance` (`src/style/within.ts`, a part of the worker) are a close translation, changed, of
  `within.ts`, `distance.ts` and `geometry_util.ts` of the MapLibre style specification (BSD-3-Clause), and their
  distances of `cheap_ruler.ts` there, which comes from [cheap-ruler](https://github.com/mapbox/cheap-ruler) (ISC,
  Mapbox). `THIRD-PARTY-LICENSES.md` has both license texts.
- Vertical text (`text-writing-mode`, in `src/labels/vertical.ts`, `src/labels/text.ts`, `src/labels/placement.ts` and `src/engine/gl.ts`) follows the shaping and the
  placement of vertical text of MapLibre GL JS 6.17 (BSD-3-Clause): the table of vertical punctuation
  (`verticalizedCharacterMap`) and the code point ranges of upright and neutral characters
  (`codePointHasUprightVerticalOrientation`, `codePointHasNeutralVerticalOrientation`) are copied from it, and the
  offsets of the glyphs in a column follow `getGlyphQuads`. `THIRD-PARTY-LICENSES.md` has its license text. The code is new.
- The roof shapes of fill-extrusion layers (`src/tiles/roof-shapes.ts` and the extrusion program of `src/engine/gl.ts`)
  follow the draft pull request maplibre/maplibre-gl-js#9213 of MapLibre GL JS (BSD-3-Clause): the frame of a roof,
  the planes and the constants of each shape, the default pitches, the fallbacks, the test whether a tile holds a
  building whole, and the scale of the roof height and of the normals in the shader. The outline of a building that
  the edge of a tile cuts (`gather` in `src/tiles/roof-shapes.ts`, `layersOf` in `src/tiles/tiles.ts`) follows its
  `roof_outlines.ts`: the pieces with the same feature id in the 3 by 3 tiles around, the limit of 2 by 2 tiles, the
  points that are not on a side where a tile cut the building, and the flat roof when a tile is missing. The code is new,
  except `reached` in `src/tiles/roof-shapes.ts`, which is a close translation of the test of 2 by 2 tiles in
  `roof_outlines.ts`. `THIRD-PARTY-LICENSES.md` has its license text.
- The code point ranges where a line of text may break between ideographs (`IDEO_BREAK` in `src/labels/text.ts`) and
  the code point ranges of cursive scripts (`CURSIVE` in `src/labels/symbol-src.ts`) are copied from
  `codePointAllowsIdeographicBreaking` and `codePointIsInCursiveScript` of `util/script_detection.ts` in MapLibre GL JS
  (BSD-3-Clause). `THIRD-PARTY-LICENSES.md` has its license text.
- The colors `oklab()` and `oklch()`, the expressions `interpolate-oklab` and `interpolate-oklch`, and the `colorSpace`
  values `oklab` and `oklch` of legacy functions (`src/style/expr.ts`) follow `parse_css_color.ts`, `color_spaces.ts` and
  `Color.interpolate` of the MapLibre style specification (BSD-3-Clause): the grammar of the two colors, the matrices
  between sRGB and OKLab (the products of its matrices, rounded to eight digits), the limit of the chroma, and the
  interpolation with premultiplied alpha and the shorter hue. `THIRD-PARTY-LICENSES.md` has its license text. The code is new.
- `parseColor` in `src/style/expr.ts` reads `rgb()`, `rgba()`, `hsl()` and `hsla()` with the regular expressions and the rules of `parseCssColor` (`parse_css_color.ts`) of the MapLibre style specification (BSD-3-Clause), copied: the separators, the clamping, the required `%` and the unit `deg`. The notice is in `THIRD-PARTY-LICENSES.md`.
- A layer with the legacy property `ref` takes the keys of the layer that it names as `derefLayers` of the MapLibre style specification (BSD-3-Clause) does, with the same list of keys. The code in `src/style/resolve.ts` is new.
- The workers send the page's URL as the referrer of their requests, because a worker that starts from a `blob:` URL
  sends none. This follows `getReferrer` of `util/ajax.ts` in MapLibre GL JS (BSD-3-Clause). The code is new.
- `LngLat.distanceTo` computes the distance with the formula of Vincenty for a sphere, as `distanceTo` of `geo/lng_lat.ts` in MapLibre GL JS 6.23 (BSD-3-Clause) does.
- Paint transitions follow the method of `Transitionable` and `TransitioningPropertyValue` of MapLibre GL JS
  (BSD-3-Clause; `style/properties.ts`): the defaults, the order of `*-transition` and `transition`, the ease `easeCubicInOut`,
  and which values move. The code is new.
- At a high pitch, the line of the horizon (`getMercatorHorizon`) and the cutoff of labels far from the camera
  (`perspectiveRatioCutoff`) follow MapLibre GL JS (BSD-3-Clause). The code is new.
- A vector tile of a `sparse` source that the server does not have is cut from its nearest ancestor as
  `_loadFromNearestAncestor` and `sliceVectorTileLayer` of MapLibre GL JS 6.20 (BSD-3-Clause) cut it: scaled to the tile
  and clipped with a buffer of 128 tile units (`cutLayers` in `src/tiles/geojson.ts`). The code is new.
- The projections of `addProjection` (`crsProj` in `src/geo/geo.ts`, `src/geo/projection-handler.ts`) follow
  `CRSWorldCoordinateHelper`, `addProjection` and `projection_handler_worker.ts` of MapLibre GL JS 6 (BSD-3-Clause): the
  world coordinates of the tile grid, the test of the inverse by `forward`, the search toward the center of the world
  square, the token `{bbox}` and the projection handler of the workers. The code is new.
- An image source whose corners are not convex follows `calculateImageWarp`, `getMesh` and `hasWrongWindingOrder` of
  `image_source.ts` in MapLibre GL JS 6.17 (BSD-3-Clause): the picture is stretched bilinearly on a grid of 16 x 16
  cells, and the parts that the stretch turns over are not drawn. A convex image source whose foreshortening is above 4
  is blended toward that bilinear stretch by the ramp of `bilinearBlend`. The code in `src/engine/gl.ts` is new.
- The anchors of labels along a line (`symbol-placement: line`) follow `clipLine`, `getAnchors`, `resample`, `checkMaxAngle`
  and `anchorIsTooClose` of MapLibre GL JS (BSD-3-Clause): the offset of the first anchor, the spacing, the fit of the
  label on the line and the largest bend under it. The code in `src/labels/placement.ts` is new.
- The label or icon of a polygon stands where `findPoleOfInaccessibility` and `classifyRings` of MapLibre GL JS 6.23 (BSD-3-Clause)
  put it: the point of the polygon that is farthest from its rings, or the centroid. The code of `pole` in `src/tiles/tile.ts` is new. See also polylabel below.
- `vertical-align` in `format` text follows the method of `shapeTextSection` and `shapeImageSection` of MapLibre GL JS (BSD-3-Clause): a section moves within the height of the largest text or image of its line. The code in `src/labels/text.ts` is new.
- `fill-extrusion-rounded-corner-distance` (`src/tiles/round-corners.ts`, a part of the worker) follows the method of `roundRing`,
  `appendRoundCorner`, `roundedWallNormals` and `smoothNormal` of MapLibre GL JS 6.20 (BSD-3-Clause): each corner is cut by an
  arc of at most a fifth of each side, and the light blends across the walls of the arc. The code is new.
- The sky and the fog of the root property `sky` follow the formulas of MapLibre GL JS (BSD-3-Clause; the shaders `sky` and `terrain` and `fog` in `shaders/_prelude_fog`). The fog without 3D terrain (`drawFog` in `src/engine/sky.ts`) follows `draw_fog.ts`, the shader `fog` and `getGlobeFogRange` of version 6.23. The code in `src/engine/sky.ts`, `src/engine/terrain.ts` and `src/engine/gl.ts` is new; the sky on the globe follows the blend of `u_sky_blend` in `sky.fragment.glsl` and `skyUniformValues`. The atmosphere on the globe is a close translation of `atmosphere.fragment.glsl` of MapLibre GL JS (BSD-3-Clause), changed, and follows its `drawAtmosphere` (with the blend `ColorMode.screen` of 6.23), `getSunPos` and `getAtmosphereAltitudeBlend`; the server renderer has the same shader translated into JavaScript (`scatter` in `src/server/horizon.ts`). The notice is in `THIRD-PARTY-LICENSES.md`.
- The blend modes of `fill-layer-blend`, `line-layer-blend` and `raster-layer-blend` use the formulas of the W3C
  Compositing and Blending specification, from a copy of the colors underneath, as `draw_layer_composite.ts` of
  MapLibre GL JS 6.20 (BSD-3-Clause) does. The shader `composite` in `src/engine/gl.ts` is new.
- The prelude that custom layers get on the globe (`src/compat/custom-layers.ts`) is a close translation of `_projection_globe.vertex.glsl` of MapLibre GL JS 6.23 (BSD-3-Clause), shortened, and `tileRelative` in that file follows `getTileRelativeMatrix` of the same version; the notice is in `THIRD-PARTY-LICENSES.md`.
- The filter of a symbol layer that reads the pitch, the bearing or `distance-from-camera` is evaluated when the labels are placed, as `_passesCameraFilter` and `_distanceFromCamera` of MapLibre GL JS 6.23 (BSD-3-Clause) do. The code is new.
- The placement of `text-variable-anchor` and `text-variable-anchor-offset` follows `placeLayerBucketPart` and `attemptAnchorPlacement` of MapLibre GL JS 6.17 (BSD-3-Clause): the anchor of the previous placement first, then every anchor without overlap, then every anchor with overlap, and an icon of `icon-text-fit` tested at each anchor. The code is new.
- While the camera moves, the placement of the labels runs in slices of 2 ms over several frames, with the camera of its start, and its result shows when it ends, as `PauseablePlacement` and `LayerPlacement` of MapLibre GL JS 6.20 (BSD-3-Clause) do. The code in `src/labels/placement.ts` and `src/engine/engine.ts` is new.
- A query of rendered features tests a line with `line-offset` at the line moved along the bisector of its corners, as `offsetLine` of MapLibre GL JS 6.17 (BSD-3-Clause) does. The code in `src/tiles/query.ts` is new.
- A query of rendered features tests a building on its roof and walls on the screen, takes the features between the ground under the pointer and the ground under the camera, and gives the nearest building first, as `queryIntersectsFeature` of the fill-extrusion layer, `cameraPointQueryGeometry` and `_flattenAndSortRenderedFeatures` of MapLibre GL JS 6.23 (BSD-3-Clause) do. The code in `src/tiles/query-buildings.ts` and `src/page/map.ts` is new.
- The reload of expired tiles follows `setExpiryData`, `getExpiryTimeout` and `_setTileReloadTimer` of MapLibre GL JS 6.17 (BSD-3-Clause): `max-age` of `Cache-Control` before `Expires`, and a delay of 1 s, 2 s, 4 s and so on for a response that is out of date when it arrives. The code in `src/tiles/tile-fetch.ts` and `src/engine/engine.ts` is new.
- `fill-extrusion-pattern` follows the method of the shader `fill_extrusion_pattern` and of `FillExtrusionBucket` of MapLibre GL JS 6.17 (BSD-3-Clause): the image lies on the roof by tile position and on the walls by the distance along the ring and the height, and the light of a patterned wall is computed with a gray of 0.5. The code is new.
- The factors of `raster-hue-rotate`, `raster-saturation` and `raster-contrast` in `src/engine/gl.ts` are the formulas of `spinWeights`, `saturationFactor` and `contrastFactor` in `webgl/program/raster_program.ts` of MapLibre GL JS 6.23 (BSD-3-Clause), written with other names.
- The ambient light of buildings (`ambient-color` and `ambient-intensity` of the light) follows `getEvaluated` of the light and the function `shade` of the fill-extrusion shaders of MapLibre GL JS 6.23.1 (BSD-3-Clause): the values that stand in for a missing property, and the lower bound of the color that an ambient light removes. The code in `src/engine/gl.ts` is new.
- The ambient occlusion of the walls of buildings (`fill-extrusion-ambient-occlusion-wall-intensity` and `-wall-radius`) follows the method of `WALL_AMBIENT_OCCLUSION` in the fill-extrusion shaders of MapLibre GL JS 6.23.1 (BSD-3-Clause): near the ground a wall loses the ambient part of its light, by the power 1.5 of the height that is left of the radius. The code in `src/engine/gl.ts` is new.
- Building extrusions follow `FillExtrusionBucket` of MapLibre GL JS 6.17 (BSD-3-Clause): a polygon whose outer ring lies wholly in the buffer of the tile gets no roof and no walls (`isEntirelyOutside`), and an edge along the buffer gets no wall (`isBoundaryEdge`). The code in `src/tiles/tile.ts` is new.
- A paint value of a line, fill, fill-extrusion, circle or heatmap that reads the zoom and the feature follows the method of `CompositeExpressionBinder` of MapLibre GL JS 6.17 (BSD-3-Clause): the tile keeps the value of each feature at the zoom of the tile and at the next zoom, and the shader mixes the two by the factor of the zoom curve. The code in `src/tiles/tile.ts` and `src/engine/gl.ts` is new.
- The level of detail of a pitched view (`lodZoom` in `src/geo/geo.ts`, used with 3D terrain and by `setSourceTileLodParams`) follows the formula of `createCalculateTileZoomFunction` of MapLibre GL JS 6.17 (BSD-3-Clause). The code is new.
- The globe leaves out a tile (`covering` in `src/geo/globe.ts`) when a hull around it is more than 60 pixels outside one edge of the view, as `coveringTiles` of MapLibre GL JS 6.17 (BSD-3-Clause) leaves out a tile whose volume is outside the view. The hull and the code are new.
- The shader of the globe (`toOffset` in `src/geo/globe.ts`) measures a point from a place near it on the sphere, with its longitude as an angle from there and the sine of a small angle as a series, and the plane of the horizon is scaled to 1 on the ground below the camera, as `projectToSphereOffset` and `getTileRelativeMatrix` of MapLibre GL JS 6.23 (BSD-3-Clause) do. That place is the map center here and a place of each tile there. The code is new.
- The zoom of the scroll wheel (`src/engine/engine.ts`), and its snap to `zoomSnap` in the compat entry, follow the method of `ScrollZoomHandler` and `evaluateZoomSnap` of MapLibre GL JS 6.17 (BSD-3-Clause). The code is new.
- glsl-atmosphere (github.com/wwwtyro/glsl-atmosphere, Unlicense): the atmosphere shader of MapLibre GL JS, which the shader of the atmosphere on the globe copies, follows its scattering method.
- Some methods follow MapLibre GL JS, so that a map looks the same in the two libraries. Examples: the line breaks
  in labels, the light on buildings, the size of dashes, the joins of lines (`LineBucket`: the inner vertices of a
  bevel and the extra vertices at a sharp corner), the size of circles on a map with pitch, and the movement of the camera
  on 3D terrain.
- The ends of the dashes of `line-dasharray` follow the dash texture of MapLibre GL JS 6.17 (BSD-3-Clause; `LineAtlas`
  and the shader `line_sdf`): the end is soft over `sdfgamma`, one device pixel to each side, a round cap is half an
  ellipse, and a dash is one texel of that texture longer. The shader computes the distance instead of reading a
  texture, and the code in `src/engine/gl.ts` is new.
- The texture of an elevation tile has a border of 2 pixels that takes the edges of the neighbor tiles, as `DEMData`
  and `backfillBorder` of MapLibre GL JS 6.17 do (BSD-3-Clause; `src/data/dem_data.ts`), and the ground under a
  building is read from it as `get_elevation` reads it. The code in `src/engine/gl.ts` and `src/engine/engine.ts` is new.
- The layer type `color-relief` follows the method of MapLibre GL JS (BSD-3-Clause; `color_relief_style_layer.ts` and
  the shader `color_relief`): the stops of the `interpolate` expression go to the GPU, and the shader searches the two
  stops around an elevation and mixes their colors. The code in `src/style/style.ts`, `src/engine/gl.ts` and `src/engine/layers-more.ts` is new.
- The methods of `hillshade-method` (`basic`, `combined`, `igor`, `multidirectional`) and
  `hillshade-illumination-altitude` follow the formulas of MapLibre GL JS (BSD-3-Clause; the shader `hillshade` and
  `hillshade_style_layer.ts`), which says that it bases them on `gdaldem` of GDAL (MIT). The code in `src/style/style.ts`,
  `src/style/hillshade-lights.ts` and `src/engine/layers-more.ts` is new. The server renderer computes the same formulas
  and the slopes of the shader `hillshade_prepare` on the CPU, in new code in `src/server/hillshade.ts`.
- With `cooperativeGestures`, a move of two fingers cancels the default of `touchmove` on the canvas, which has
  `touch-action: pan-x pan-y`. This follows the method of MapLibre GL JS (BSD-3-Clause; the non-passive `touchmove`
  listener of `src/ui/handler_manager.ts` and `preventDefault` in `two_fingers_touch.ts`). The code in `src/page/map.ts` is new.
- The tile URL tokens `{prefix}` and `{ratio}` follow the rules of `CanonicalTileID.url` in `src/source/tile_id.ts`
  of MapLibre GL JS (BSD-3-Clause). The code in `src/style/resolve.ts` is new.
- New data of a GeoJSON source follows the method of `GeoJSONSource` in `src/source/geojson_source.ts` of MapLibre
  GL JS (BSD-3-Clause): one update of each source is on its way to the workers at a time, and a newer one replaces the
  update that waits. The code in `src/page/map.ts`, `src/engine/engine.ts` and `src/tiles/tiles.ts` is new.
- The inertia after a rotate drag follows the method of `HandlerInertia` in `src/ui/handler_inertia.ts` of MapLibre GL JS
  (BSD-3-Clause): the window of 60 ms, the linearity 0.3, the deceleration and the easing. The code in `src/page/map.ts` is new.
- `calculateCameraOptionsFromTo`, `calculateCameraOptionsFromCameraLngLatAltRotation` and
  `calculateAnchoredCameraOptions` of the compat entry follow the Mercator camera math of MapLibre GL JS 6.17
  (BSD-3-Clause; `mercator_transform.ts`, `mercator_camera_helper.ts` and `camera.ts`), including its earth radius and its search
  for the center along the view, and on a globe the camera math of its globe transform and globe camera helper
  (`calculateCameraOptionsFromTo`, and a zoom then a drag for `calculateAnchoredCameraOptions`). The code in `src/compat/compat-map.ts` is new.
- `fromLngLat`, `intersects` and `adjustAntiMeridian` of `LngLatBounds` in the compat entry
  (`src/compat/lnglat-extras.ts`) are close translations of the methods of the same names in `src/geo/lng_lat_bounds.ts`
  of MapLibre GL JS 6.21 (BSD-3-Clause): the circumference of the Earth of `fromLngLat`, and the steps of `intersects`
  (latitudes, a span of the whole world, then the bounds that cross the antimeridian). `THIRD-PARTY-LICENSES.md` has its
  license text.
- The far plane of the camera (`farZ` in `src/geo/engine-transform.ts`) is a close translation of `calculateNearFarZ` in
  `src/camera/mercator_camera_math.ts` of MapLibre GL JS 6.21 (BSD-3-Clause), worked out for the lowest ground under the
  center. `THIRD-PARTY-LICENSES.md` has its license text.
- The texts and the CSS of the hint of `cooperativeGestures` in the compat entry follow MapLibre GL JS
  (BSD-3-Clause): `src/ui/handler/cooperative_gestures.ts` and `maplibre-gl.css`.
- The option `locale` of the compat entry reads the keys of `src/ui/default_locale.ts` of MapLibre GL JS 6.17.0
  (BSD-3-Clause), so that a `locale` object for MapLibre GL JS works unchanged. The English texts are not copied.
- `createTileMesh` of the compat entry follows the method of `createTileMesh` in `src/util/create_tile_mesh.ts` of MapLibre GL JS 6.17 (BSD-3-Clause): the order of the vertices and of the indices,
  the border of 64 units and the pole vertices, so that the bytes are the same. The code in `src/compat/tile-mesh.ts` is new.
- The rotate drag on the map (the right mouse button, or Ctrl with the left one) follows the method of
  `generateMouseRotationHandler` in `src/ui/handler/mouse.ts` of MapLibre GL JS (BSD-3-Clause). The code in
  `src/page/map.ts` is new.
- A map at rest places labels in the next frame after a tile arrives and shows the labels of a newly loaded tile
  without a fade. This follows the method of `skipFade` in the placement of MapLibre GL JS (BSD-3-Clause); the code
  is new.
- The development build of the compat entry contains the names of the public members of the classes of MapLibre GL
  JS (BSD-3-Clause). `build.mjs` reads them from its type declarations (`dist/maplibre-gl.d.ts`), so that reading a
  member that this library does not have can warn. No code is copied.
- The "pseudo fullscreen" of `FullscreenControl` follows MapLibre GL JS 6.17.0 (`src/ui/control/fullscreen_control.ts`).
  The code is new. The rule for `.map-jr-pseudo-fullscreen` copies the CSS of `.maplibregl-pseudo-fullscreen` in
  `maplibre-gl.css`.
- The curve of `flyTo` (and of `moveTo` with `fly` in the main API) follows `flyTo` of MapLibre GL JS 6.17
  (`src/ui/camera.ts`), which implements the method of van Wijk and Nuij, "Smooth and efficient zooming and panning"
  (2003), with the same options and defaults.
- `cameraForBounds`, `fitBounds` and `fitScreenCoordinates` of the compat entry follow the method of `_cameraForBoxAndBearing` of MapLibre GL JS 6.17
  (`src/ui/camera.ts`, BSD-3-Clause) for the zoom and the center of a box at a bearing, with the padding and `offset`. The code is new.
- The check for a canvas that adds noise to `getImageData` (`src/tiles/exact-pixels.ts`) follows `isOffscreenCanvasDistorted`
  of MapLibre GL JS 6.17.0 (`src/util/offscreen_canvas_distorted.ts`, BSD-3-Clause), and so does reading elevation
  tiles through WebGL when the canvas is distorted. The code is new.
- Custom layers of the compat entry (`src/compat/custom-layers.ts`) follow `drawCustom`, `getProjectionDataForCustomLayer`
  and `setCustomLayerDefaults` of MapLibre GL JS 6.17.0 (`src/webgl/draw/draw_custom.ts`,
  `src/geo/projection/mercator_transform.ts`, `src/webgl/context.ts`, BSD-3-Clause): the values that `render` gets,
  the GL state before the code of the layer, and the names of the functions of the shader prelude for the Mercator
  projection. `MercatorCoordinate` follows `src/geo/mercator_coordinate.ts` and uses the same radius of the earth.
  `renderTerrainHeightMap` follows `drawTerrainHeightMap` of MapLibre GL JS 6.21 (`src/webgl/draw/draw_terrain.ts`,
  BSD-3-Clause): the place of each ground tile in `bounds`, and the heights times the exaggeration in red.
  The code is new.
- The cut of fills and lines for the globe (`src/tiles/subdivide.ts`) follows the subdivision of MapLibre GL JS 6.17
  (`src/render/subdivision.ts`, BSD-3-Clause): the triangles of a polygon are clipped to the cells of a grid and share
  their vertices, and a tile at the north or south edge of the world gets triangles to the pole, with the y values
  -32768 and 32767 for the pole vertices. The code is new, and the size of the grid is not that of MapLibre. A point
  of a heatmap on the globe is a grid of 4 × 4 corners at the extrusions of `CircleBucket` with the granularity 3
  (`src/data/bucket/circle_bucket.ts`), and the code that draws it (`tessellate` in `src/tiles/tile.ts`) is new.
- The globe (`src/geo/globe.ts`, with `GLOBE_GLSL`, the `GLOBE` variant of the programs in `src/engine/gl.ts`) follows the globe of MapLibre GL JS
  6.17 (`src/geo/projection/vertical_perspective_transform.ts`, `globe_utils.ts`, `_projection_globe.vertex.glsl`,
  BSD-3-Clause): the radius that keeps the scale of Mercator at the center, the matrix from the unit sphere to clip
  space, the plane of the horizon as clip-space z, the mix with Mercator between zoom 11 and 12, the formula with
  `exp` for the sphere, the width of lines toward the poles, `*-translate` in tile units that move the point before
  it is put on the sphere (`translatePosition`), and the change of zoom with the latitude during a drag.
  A drag on the globe (`drag` in `src/geo/globe.ts`) follows `versorSetLocationAtPoint` and `panSurfaceLocation` in
  `globe_utils.ts`: the rotation from the last pointer to the new one, the eased curve near the edge of the globe, and
  the dial near a pole. The fling follows `computeGlobePanCenter` in the same file, and the latitude that the center
  can reach follows `_getMaxLatitude` in `vertical_perspective_transform.ts`. The size of the globe during `jumpTo`, `easeTo` and `flyTo` follows `getZoomAdjustment` and `VerticalPerspectiveCameraHelper` (`vertical_perspective_camera_helper.ts`): the zoom of the same size at the equator, the length of a flight on the great circle, and the way of the center (`interpolateLngLatForGlobe`). The size of text along a line on the globe follows `getPitchedTextCorrection` in `vertical_perspective_transform.ts`. The code is new, except four pieces of `src/geo/globe.ts` that are close translations of MapLibre GL JS (BSD-3-Clause), the notice being in `THIRD-PARTY-LICENSES.md`: the zoom around a point (`zoomAround`, the constants and the blend of the exact turn with the heuristic center of `rollPitchBearingZoom` in `vertical_perspective_camera_motions.ts` of 6.21), the handover from the exact pointer ray to the eased angle near the edge of the globe (the constants and the formula of the lines after `handoverAngle` in `vertical_perspective_camera_solver.ts`, in the function that finds the location of a screen point, of 6.20), the center that brings a place under a screen point (`turnTo`, of `getCameraForLocationAtPoint` in `vertical_perspective_camera_solver.ts` of 6.23), and the fit of a box (`fit`, of `cameraForBoxAndBearing` in `vertical_perspective_camera_motions.ts` of 6.23).
- The tests of MapLibre GL JS and of the MapLibre style specification measure the compatibility of this library.
  The tests are not part of this repository. The test commands download them. `test/conformance/render.mjs` applies
  the operations of a render test in the order and with the arguments of `applyOperations` in
  `test/integration/render/render.test.ts` of MapLibre GL JS (BSD-3-Clause). It reads and compares the pixels as
  `getImageFromStyle` and `compareRenderResults` in that file do (`test/conformance/render-compare.mjs`): it reads the
  drawing buffer with `gl.readPixels`, divides each color by its alpha, and counts the differing pixels with
  [pixelmatch](https://github.com/mapbox/pixelmatch) (ISC, Mapbox), a development dependency, at the test's
  `threshold` and `allowed`. Two functions of `render-compare.mjs` are close translations of that file: `flipRows`
  (the flip of the rows in `getImageFromStyle`) and `unpremultiply` (the division by alpha in `compareRenderResults`),
  and `THIRD-PARTY-LICENSES.md` has the notice. The other code is new, and none of it is part of the built files.

MapLibre GL JS started from Mapbox GL JS (version 1.13 and earlier, BSD-3-Clause, Mapbox).

## Libraries in the built files

- [earcut](https://github.com/mapbox/earcut) (ISC, Mapbox) triangulates polygons.
- [@maplibre/mlt](https://github.com/maplibre/maplibre-tile-spec) (MIT OR Apache-2.0, MapLibre contributors) decodes
  MapLibre Tiles, for a vector source with `encoding: 'mlt'`. It is the decoder that MapLibre GL JS uses, and it is in
  the part of the worker `map-jr-gl-worker-mlt.js` (`src/tiles/mlt.ts`), in the worker inside the standalone files and in the
  server renderer. Map Jr. GL uses it under the MIT license. It contains
  [@mapbox/point-geometry](https://github.com/mapbox/point-geometry) (ISC, Mapbox).
- [Material Symbols](https://github.com/google/material-design-icons) (Apache-2.0, Google): the button of the
  compact attribution of the main API draws the icon "info i" (rounded). Its path is copied unchanged, in the form
  on a grid of 24 by 24 units. The license text is in `THIRD-PARTY-LICENSES.md`.
- The [Unicode Character Database](https://www.unicode.org/ucd/) (Unicode License v3, Unicode, Inc.): the ranges of
  the bidirectional classes in `src/labels/text.ts` (`bidiClass`) are derived from `DerivedBidiClass.txt` of Unicode 17
  (#4834). The license text is in `THIRD-PARTY-LICENSES.md`.

## Methods from other projects

- The compass of the main API takes the idea of the compass of Apple Maps (maps.apple.com): a dial with ticks, a
  mark of north on the rim and the letter of the direction in the center. The drawing is new and copies no file or
  code of Apple.

- [supercluster](https://github.com/mapbox/supercluster) (ISC, Mapbox): the method that makes clusters of points.
  The code in this library is new.
- [polylabel](https://github.com/mapbox/polylabel) (ISC, Mapbox): the method that finds the point for the label of a polygon, with the
  order of the queue of [tinyqueue](https://github.com/mourner/tinyqueue) (ISC, Vladimir Agafonkin). The code is new.
- [geojson-vt](https://github.com/mapbox/geojson-vt) (ISC, Mapbox): the method that simplifies the lines and polygons
  of a GeoJSON source for each zoom level (`tolerance`), and leaves out the lines and rings smaller than the tolerance.
  The trails of live sources (`live.trail`, `importance` in `src/engine/animate.ts`) are simplified with the same method.
  The code in this library is new, except `segDist` in `src/tiles/geojson.ts`, the squared distance of a point to a segment,
  which is a close translation of `getSqSegDist` in `src/simplify.js` of geojson-vt 5.0.4 (the same steps in the same
  order, with other names); the notice is in `THIRD-PARTY-LICENSES.md`.
- [@mapbox/point-geometry](https://github.com/mapbox/point-geometry) (ISC, Mapbox): the `Point` class of the
  compat entry has the names and results of its methods. The code in this library is new.
- [nuxt-og-image](https://github.com/nuxt-modules/og-image) (MIT): the idea of `<MapJrImage>` of the module for Nuxt,
  a component whose image a route of the server renders and `nuxt generate` writes as a file. The code in this library is
  new and copies no file of nuxt-og-image.
- [hash-prospector](https://github.com/skeeto/hash-prospector) (Unlicense, public domain), by Chris Wellons: the
  stars around the globe (`SPACE` in `src/geo/space.ts`) take the hash of each cell from its function `lowbias32`, whose
  shifts and two multipliers the shader copies. The rest of the shader is new.
- The Yale Bright Star Catalog, 5th edition (Hoffleit and Warren, 1991), as distributed by the Harvard-Smithsonian
  Center for Astrophysics (tdc-www.harvard.edu/catalogs/bsc5.html), NASA HEASARC and CDS (catalog V/50): the
  positions, magnitudes and colors of the stars down to magnitude 3.5 around the globe (`src/geo/bright-stars.ts`, which
  `scripts/bright-stars.mjs` writes from the catalog). The distributors state no license; the values are measurements.
- The Mapbox style specification (docs.mapbox.com/style-spec, the root property `fog`): the names `star-intensity` and
  `space-color` of `sky` and their meaning come from its documentation. No code of Mapbox was read, and the stars are
  drawn with a method of this library.
- [maplibre-contour](https://github.com/onthegomap/maplibre-contour) (BSD-3-Clause): the form of the `thresholds`
  option of a contour source is the same as in this plugin. The code in this library is new.
- Šavrič, Patterson and Jenny, "The Equal Earth map projection", International Journal of Geographical Information
  Science 33 (2019; published online 2018): the formulas and the coefficients of the projection `equal-earth`
  (`src/geo/reproject.ts`). A published formula is not protected by copyright, and the paper has no license that
  restricts its use. The code is new and copies no code of d3-geo, PROJ or another library. The inverse is a Newton
  iteration of this library.
- Curtiss Murphy, "Believable Dead Reckoning for Networked Games", Game Engine Gems 2 (2011): the method of projective
  velocity blending that the option `extrapolate` of a live source follows (`liveAt` in `src/engine/animate.ts`). A
  published method is not protected by copyright. The code is new and copies no code of the article.

## Tools and data for development, tests and the examples

These are not part of the built library.

- [Vite](https://vite.dev/), [esbuild](https://esbuild.github.io/), [TypeScript](https://www.typescriptlang.org/)
  and [Playwright](https://playwright.dev/): build and tests.
- [Takumi](https://github.com/kane50613/takumi): images from the server renderer.
- [OpenFreeMap](https://openfreemap.org/), [OpenMapTiles](https://openmaptiles.org/) and
  [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors: the styles and map data of the examples.
- [Mapterhorn](https://mapterhorn.com/): the elevation tiles of the examples.
- [adsb.lol](https://www.adsb.lol/docs/open-data/historical) (ODbL 1.0): the positions of the section Flights of the
  home page (`website/public/home/flights.json`) are taken from its historical data of 2026-12-11, 22:00 to 22:15 UTC,
  and resampled to every 10 s. The map of the section credits adsb.lol in its attribution.
- [Open Sans](https://fonts.google.com/specimen/Open+Sans) (Apache-2.0, Steve Matteson, Google): the file
  `test/fixtures/glyphs/open-sans-semibold-0-255.pbf` is the glyph range 0-255 of Open Sans Semibold in the format of
  glyph files, copied unchanged from the test assets of
  [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js) (commit a5b3ed02bf0a). Only a test in
  `test/interact/label-queries.mjs` reads it, to draw the same text in this library and in MapLibre GL JS. It is not
  part of the package. The advance widths of the estimate of text widths in the server render (`EstimateShaper` in
  `src/labels/text.ts`) were measured from Open Sans at weight 400 in Chromium; the numbers are new, and no font data
  is copied.
- [Noto Sans](https://fonts.google.com/noto) (SIL Open Font License 1.1, The Noto Project Authors), as the
  [@fontsource](https://fontsource.org/) packages `noto-sans-arabic`, `noto-sans-sc`, `noto-sans-kr` and `noto-sans-jp` at version
  5.3.0: 56 slices of the fonts (Arabic, Simplified Chinese with kana, Korean, and Japanese for the vertical forms of punctuation), which the suite
  `test/conformance/render-server.mjs` downloads into `.cache/render-server-fonts` and checks against a SHA-256
  (`test/conformance/script-fonts.mjs`), so that the server render and the map draw Arabic and CJK text with the same
  fonts. Used by the test suite only: the files are not committed and are not part of the package or of the built
  files. The owner allows the OFL for such test fonts (decision on #3315, 2026-12-06).
- [Natural Earth](https://www.naturalearthdata.com/) (public domain): the countries and the states and provinces at
  1:50m, version 5.1.2, in the PMTiles file of the PMTiles example
  (`https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles`, published by map-jr-styles). The file is built by
  `scripts/natural-earth-pmtiles.mjs` with [geojson-vt](https://github.com/maplibre/geojson-vt) (MIT) and
  [vt-pbf](https://github.com/maplibre/vt-pbf) (MIT), as the LICENSE files of both packages say. The file is not part
  of the package.
- [Make with MapLibre](https://makewithmaplibre.com/) (makewithmaplibre.com), by Birk Skyum, under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): the catalog `https://makewithmaplibre.com/catalog.json`
  gives the lists of packages, plugins and styles of `test/conformance/ecosystem.mjs`, `plugins.mjs` and `styles.mjs`
  (`test/conformance/catalog.mjs`). The tools download it at run time into `.cache/catalog`. The repository has no copy
  of it, and it is not in the built files. `docs/ecosystem.md` gives the credit that the license asks for.

## How this project is made

An AI coding assistant (Claude Code) wrote almost all the code, the tests and the documents of this project. A
person gave the directions, reviewed the results on real devices and made the decisions. Some people call this
"vibe coding". We say this so that you can decide how much to trust the code.

- The automatic tests and the comparison with the tests of MapLibre GL JS are the primary checks of the code.
- Nobody reviewed every line of the code.
- Review the code and run your own tests before you use the library for important work.

The full license texts of the other projects are in `THIRD-PARTY-LICENSES.md`.
