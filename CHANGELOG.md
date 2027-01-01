# Changelog

Each version has one entry. While the version is 0.x, a version that breaks code that worked increases the second
number, and its entry starts with a section "Breaking changes". See
[How a release is made](docs/development.md#how-a-release-is-made).

`#12` is a link to pull request 12. A change without a number comes from before 2026-11-11, when the repository had
no pull requests.

## 0.18.5 (2027-01-01)

This entry covers the changes after 0.18.4 (the tag `v0.18.4`). It has only fixes, and it removes and renames no API.
Update if your map uses the globe, 3D terrain or gestures of two fingers, or if you query labels. Some maps behave
differently: two fingers pan a map with the pinch, the tilt or both turned off, a pinch does not pan while `dragPan` is
off, a tilt with two fingers fires no drag events, a fit on the globe ends at another camera, and a changed color on 3D
terrain shows with no transition. A map at rest requests an expired tile again and again while its server fails, and
`strict: true` throws at `removeImage` of a sprite icon. Read these items before you update. A map downloads about as
much as before, and about 1.4 KB less with the compat entry.

### Fixed

- Both entries, touch: the pan of two fingers is a drag of `dragPan`, as in MapLibre GL JS. A map with
  `touchZoomRotate`, `touchPitch` or both turned off now pans with two fingers, and with both off they no longer zoom
  the page. To stop the pan, turn off `dragPan` too. With `dragPan` off, a pinch no longer pans. A tilt fires no
  `dragstart`, `drag` and `dragend`, so listen to `pitchstart`, `pitch` and `pitchend` for it. In a pinch, `movestart`
  comes before `dragstart`, and `drag` comes after `move`. After a tilt, or after a pinch that did not pan, the first
  finger that lifts fires `moveend`. To turn off `dragPan` or `touchZoomRotate` during a gesture leaves the other one
  going ([#5974]).
- Both entries, the globe: `fitBounds` and a map that starts with `bounds` end at the center and the zoom of MapLibre GL
  JS, and so do `cameraForBounds` of `@map-jr/map-jr-gl/maplibre-compat` and `renderToSVG` of
  `@map-jr/map-jr-gl/server`. A wide box moves by many degrees of latitude, and a small one by a few pixels. The fit now
  reads `offset` and the padding of the map. `renderElement` writes the same camera into the element ([#5992], [#6022]).
- Both entries, 3D terrain: a changed color, or another paint value, of a `background`, `fill`, `line`, `raster`,
  `hillshade` or `color-relief` layer shows on the ground. Before, the ground kept the old value when the change had a
  transition, which is the default. The new value shows at once, or after the `delay`, and does not fade in ([#6021]).
- Both entries, touch: a pinch, a turn or a pan where one finger rests, or where both fingers begin slowly, no longer
  loses its beginning. The zoom could end up to 0.9 levels short. A third finger that lands no longer ends the gesture
  of the first two, except with `cooperativeGestures` ([#5953], [#6020]).
- Both entries, touch: a tap that the browser cancels no longer zooms. When Safari on iOS ends a tap with a `touchend`
  only, the map sends `touchend` and `click`, where it sent `touchcancel` and no `click`. With `cooperativeGestures`,
  two fingers of which one is on a control pan the map, where they zoomed out ([#5964]).
- Both entries, the globe: a turn of two fingers turns the globe about its center until the fingers also zoom, where it
  moved the center by up to 55 degrees. A pinch near the edge of the globe or near a pole ends where it does in MapLibre
  GL JS ([#5970], [#5976]).
- Both entries, the globe: an animated zoom or turn about a place, such as a double click, no longer moves the center to
  and fro. In `@map-jr/map-jr-gl/maplibre-compat`, `zoomTo(8, {around})` can end at a zoom slightly beside 8, as in
  MapLibre GL JS, because the globe keeps the size that it has at the latitude of the start ([#5982]).
- Both entries, the globe: a frame takes less script time. In a test with 1,373 labels on the ground, an iPhone 12 mini
  turned the globe at 55 frames a second, where it had 43 ([#6011], [#6019]).
- Both entries, 3D terrain: a zoom, a turn or a tilt about a point in the sky, or about a mountain that is about as high
  as the camera, no longer throws the map far away. It keeps the center of the view or the ground under the pointer. A
  drag that begins at such a point can still do it ([#5991]).
- Both entries, queries with 3D terrain: when mountains are higher than the camera, a query finds the fill or the line
  that is drawn at the point. A query at a point in the sky no longer finds a fill at the horizon ([#5965]).
- Both entries, queries: while a tilted map moves, a query finds a label on the ground, or an icon with
  `icon-translate`, where it is drawn. The same holds after a transition of `text-translate` or `icon-translate` has
  ended ([#5981], [#5988]).
- Both entries, tiles: when the server answers an expired tile with an error, a map at rest requests it again after 1,
  2, 4 seconds and so on, or after the time of `Retry-After` when that is longer. Before, it tried once and then waited
  for the next movement, so check the load of a tile server that fails. A vector tile whose build for another zoom
  failed is also built again, where it kept its old content. Of several failures of a tile in a row, only the first
  fires an `error` event ([#5972]).
- Both entries, a new map: `load` comes while your code sets the state of a different feature in each frame. The map can
  draw the newest states shortly after `load` ([#5987]).
- Both entries, the box zoom: Shift and a drag on a turned map keeps the bearing, where it turned the map to the north.
  On a tilted flat map, it ends at the center of MapLibre GL JS ([#5990]).
- Both entries, icons: on a tilted map, a far icon with `icon-allow-overlap` is drawn also when the layer places its
  icons with its labels, for example because `icon-color` comes from the data. So more icons show near the horizon. When
  the layer also has text, this needs `text-optional` or `text-allow-overlap`, and text that may overlap is drawn there
  too ([#6009]).
- Both entries, images: an image that you add under the name of a sprite icon always takes the place of the icon.
  Before, a layer with `icon-allow-overlap` and `icon-ignore-placement` could keep the sprite icon ([#5999]).
- Both entries, images in text: an image beside text with a larger `font-scale` moves up to where MapLibre GL JS draws
  it. `renderToSVG` of `@map-jr/map-jr-gl/server` draws the same ([#6026]).
- Both entries, `toBlob` with a width, a height or a pixel ratio: the picture waits at most 10 s for an image and is
  then drawn without it. Before, an image that took up to 60 s was still in the picture. With a resolver of
  `setMissingStyleImageResolver` of the compat entry that never answered, `toBlob` failed after 60 s ([#6006]).
- `@map-jr/map-jr-gl/maplibre-compat`, `stop()` in a listener of a gesture: the map fires `moveend` and the end events
  of the zoom, the turn and the tilt, as in MapLibre GL JS. Before, `isZooming()` could stay `true`. `isMoving()` is now
  `true` in a listener of `movestart`, and `isZooming()`, `isRotating()` and `isPitching()` in the start events of a
  gesture ([#5986]).
- `@map-jr/map-jr-gl/maplibre-compat`: after a press on a map at rest, `areTilesLoaded()`, `loaded()` and
  `isSourceLoaded()` stay `true`, where they were `false` for a moment ([#6000]).
- `@map-jr/map-jr-gl/maplibre-compat`, sprite icons: `removeImage` of a sprite icon still leaves the icon, and it now
  warns in the development build and throws with `strict: true`, also when the call removes an image that you added
  under that name. The `error` event of `updateImage` for such an icon says to call `addImage` with its name ([#6016]).

[#5953]: https://github.com/map-jr/map-jr-gl/pull/5953
[#5964]: https://github.com/map-jr/map-jr-gl/pull/5964
[#5965]: https://github.com/map-jr/map-jr-gl/pull/5965
[#5970]: https://github.com/map-jr/map-jr-gl/pull/5970
[#5972]: https://github.com/map-jr/map-jr-gl/pull/5972
[#5974]: https://github.com/map-jr/map-jr-gl/pull/5974
[#5976]: https://github.com/map-jr/map-jr-gl/pull/5976
[#5981]: https://github.com/map-jr/map-jr-gl/pull/5981
[#5982]: https://github.com/map-jr/map-jr-gl/pull/5982
[#5986]: https://github.com/map-jr/map-jr-gl/pull/5986
[#5987]: https://github.com/map-jr/map-jr-gl/pull/5987
[#5988]: https://github.com/map-jr/map-jr-gl/pull/5988
[#5990]: https://github.com/map-jr/map-jr-gl/pull/5990
[#5991]: https://github.com/map-jr/map-jr-gl/pull/5991
[#5992]: https://github.com/map-jr/map-jr-gl/pull/5992
[#5999]: https://github.com/map-jr/map-jr-gl/pull/5999
[#6000]: https://github.com/map-jr/map-jr-gl/pull/6000
[#6006]: https://github.com/map-jr/map-jr-gl/pull/6006
[#6009]: https://github.com/map-jr/map-jr-gl/pull/6009
[#6011]: https://github.com/map-jr/map-jr-gl/pull/6011
[#6016]: https://github.com/map-jr/map-jr-gl/pull/6016
[#6019]: https://github.com/map-jr/map-jr-gl/pull/6019
[#6020]: https://github.com/map-jr/map-jr-gl/pull/6020
[#6021]: https://github.com/map-jr/map-jr-gl/pull/6021
[#6022]: https://github.com/map-jr/map-jr-gl/pull/6022
[#6026]: https://github.com/map-jr/map-jr-gl/pull/6026

## 0.18.4 (2026-12-30)

This entry covers the changes after 0.18.3 (the tag `v0.18.3`). It has only fixes, and it removes and renames no API.
Update if you build with Nuxt for an edge preset. Some maps behave differently: `load` of
`@map-jr/map-jr-gl/maplibre-compat` waits for a resolver of missing images, its camera events come in the order of
MapLibre GL JS, the globe can zoom out below `minZoom`, and contour lines and some labels and icons change. Read these
items before you update. A map downloads about 2 KB more, and about 3 KB more with the compat entry.

### Fixed

- Nuxt on an edge preset (Cloudflare, Vercel Edge, Netlify Edge, Deno Deploy): an application without `react` builds
  again. With `@takumi-rs/wasm` 2.25.0, the build of 0.18.3 failed on an import of `react` that it could not resolve
  ([#5944]).
- `@map-jr/map-jr-gl/maplibre-compat`, images: `load` and `idle` wait for the resolver of
  `setMissingStyleImageResolver`, at most 10 s, as they wait in MapLibre GL JS without a limit. Before, the map was idle
  without the image. A resolver that waits for `load` or `idle` of the map now gets it after 10 s, and `toBlob` waits for
  the image too ([#5927]).
- `@map-jr/map-jr-gl/maplibre-compat`, camera events: a camera call in a listener of an ease or a jump changes the camera
  at once, and its events fire after every listener has got the current one, as in MapLibre GL JS. An ease that such a
  call replaces fires its `moveend`, and the new one fires its `movestart` with its own `eventData`. A listener that
  moves the map in every `movestart`, `move` or `moveend` can now run without end, as in MapLibre GL JS, also when it
  skips its own events with a flag that it sets back right after the call ([#5886]).
- Both entries, the globe: away from the equator, the map can zoom out below `minZoom`, as in MapLibre GL JS, so that the
  smallest planet keeps its size on the screen. With the default `minZoom` of -2, `getZoom` can return -3 at 60 degrees of
  latitude ([#5893]).
- Both entries, touch: a slow movement of two fingers that is steeper than about 45 degrees tilts the map, where it
  panned. A gesture that comes in the same frame as a jump no longer leaves `getPitch` and the other getters with a wrong
  camera ([#5919]).
- Both entries, the globe: a touch pinch about the middle of the map keeps the center, where it moved toward the equator.
  A pinch on a trackpad no longer steps back, and the wheel and the trackpad end at the zoom of MapLibre GL JS in most
  cases ([#5884], [#5912]).
- `@map-jr/map-jr-gl/maplibre-compat`, images: after `removeImage` of an image of `metadata["map-jr:images"]`, the image
  stays away. To get it back, add it or set a new style. `styleimagemissing` fires again for an image that you removed
  and that the map still uses, and `updateImage` with an SVG template keeps the options of the image ([#5861], [#5873]).
- Both entries, images: `styleimagemissing` no longer fires for an image that still loads. When the load fails, the event
  comes after the request has ended ([#5840], [#5905]).
- Both entries, contour lines: where the elevation source has no tile, the lines come from a lower zoom. The `bounds` of
  the elevation source now hold, a gap after a failed request is filled when the tile comes, and the lines of two tiles
  meet on the first and last row of the world ([#5835], [#5866], [#5903]).
- Both entries, images in text along a line: an image moves up by up to a few pixels at large text sizes, to where
  MapLibre GL JS draws it, and turns with `text-rotate`. `renderToSVG` of `@map-jr/map-jr-gl/server` draws the same
  ([#5952]).
- Both entries, icons on lines: with `text-rotation-alignment` of `viewport` or `viewport-glyph`, an icon stays upright,
  where it turned with the line. With `text-optional`, an icon stays when its text collides or has no room, so a map can
  show more icons ([#5869], [#5892]).
- Both entries, icons: the text of a label shows when the `icon-size` of its icon is 0. An icon that `icon-text-fit` fits
  to its text keeps its size when a collision hides the text, and with `icon-offset` it stays at its anchor when
  `text-size` is 0. With `text-variable-anchor` and `text-optional`, an icon whose text has no room is no longer drawn
  ([#5869], [#5892], [#5931]).
- Both entries, labels: in a layer with `icon-allow-overlap`, the icon of a feature without text no longer hides the names
  of the features before it, so more names can show ([#5833]).
- Both entries, labels: while the map zooms, tilts or turns, and after a change of the field of view, text and icons have
  the size, the place and the angle that the next placement gives them ([#5854], [#5901], [#5908], [#5932]).
- Both entries, feature state: a state that you set during a zoom past the `maxzoom` of a source is no longer missing from
  a tile. A highlight does not flicker when `removeFeatureState` of a source and `setFeatureState` come in one task
  ([#5907], [#5909]).
- Both entries, a new map: `load` comes while your code calls `setFeatureState`, `removeFeatureState` or `updateImage`, or
  plays a video or canvas source, in each frame. The map can draw the newest changes shortly after `load` ([#5876]).
- Both entries, GeoJSON: `getData`, `getBounds`, the cluster methods and the queries of the compat entry use the request
  that the map made for the URL of a source, and do not request it again. After the first URL of a source has failed,
  the data of `setData` or `updateData` is drawn ([#5832], [#5850], [#5917]).
- Both entries, queries: on a turned or tilted flat map, a query of a rectangle with `queryFeatures` or
  `queryRenderedFeatures` no longer returns fills and lines beside it. On a tilted map of
  `@map-jr/map-jr-gl/maplibre-compat`, the array that `queryRenderedFeatures` returns at once no longer has fills and
  lines beside the point or the rectangle when the query also asks a circle layer ([#5923], [#5951]).
- Both entries, vector tiles: a map at rest requests a tile again each time that it expires. Before, it stopped after the
  server had answered with the same `ETag`. With `max-age=5`, the map makes 12 requests a minute for each tile, so check
  the `max-age` of your tile server. In `@map-jr/map-jr-gl/maplibre-compat`, `refreshExpiredTiles: false` turns the
  requests off ([#5866]).
- Both entries, the camera: with a map that draws in a worker, an ease that a listener of its start replaces or stops no
  longer moves the map first. `state.idle` stays `true` when live data comes just after a glide ends. Two opposite turns
  of the wheel in one frame no longer keep the map from `idle` ([#5845], [#5865], [#5867]).
- Both entries, Firefox: a page that reads the canvas of a map that draws in a worker, soon after the map has started, no
  longer stops for 10 s and gets an empty picture. With a style without glyph files, or with CJK labels, the wait can
  still happen ([#5929]).

[#5832]: https://github.com/map-jr/map-jr-gl/pull/5832
[#5833]: https://github.com/map-jr/map-jr-gl/pull/5833
[#5835]: https://github.com/map-jr/map-jr-gl/pull/5835
[#5840]: https://github.com/map-jr/map-jr-gl/pull/5840
[#5845]: https://github.com/map-jr/map-jr-gl/pull/5845
[#5850]: https://github.com/map-jr/map-jr-gl/pull/5850
[#5854]: https://github.com/map-jr/map-jr-gl/pull/5854
[#5861]: https://github.com/map-jr/map-jr-gl/pull/5861
[#5865]: https://github.com/map-jr/map-jr-gl/pull/5865
[#5866]: https://github.com/map-jr/map-jr-gl/pull/5866
[#5867]: https://github.com/map-jr/map-jr-gl/pull/5867
[#5869]: https://github.com/map-jr/map-jr-gl/pull/5869
[#5873]: https://github.com/map-jr/map-jr-gl/pull/5873
[#5876]: https://github.com/map-jr/map-jr-gl/pull/5876
[#5884]: https://github.com/map-jr/map-jr-gl/pull/5884
[#5886]: https://github.com/map-jr/map-jr-gl/pull/5886
[#5892]: https://github.com/map-jr/map-jr-gl/pull/5892
[#5893]: https://github.com/map-jr/map-jr-gl/pull/5893
[#5901]: https://github.com/map-jr/map-jr-gl/pull/5901
[#5903]: https://github.com/map-jr/map-jr-gl/pull/5903
[#5905]: https://github.com/map-jr/map-jr-gl/pull/5905
[#5907]: https://github.com/map-jr/map-jr-gl/pull/5907
[#5908]: https://github.com/map-jr/map-jr-gl/pull/5908
[#5909]: https://github.com/map-jr/map-jr-gl/pull/5909
[#5912]: https://github.com/map-jr/map-jr-gl/pull/5912
[#5917]: https://github.com/map-jr/map-jr-gl/pull/5917
[#5919]: https://github.com/map-jr/map-jr-gl/pull/5919
[#5923]: https://github.com/map-jr/map-jr-gl/pull/5923
[#5927]: https://github.com/map-jr/map-jr-gl/pull/5927
[#5929]: https://github.com/map-jr/map-jr-gl/pull/5929
[#5931]: https://github.com/map-jr/map-jr-gl/pull/5931
[#5932]: https://github.com/map-jr/map-jr-gl/pull/5932
[#5944]: https://github.com/map-jr/map-jr-gl/pull/5944
[#5951]: https://github.com/map-jr/map-jr-gl/pull/5951
[#5952]: https://github.com/map-jr/map-jr-gl/pull/5952

## 0.18.3 (2026-12-29)

This entry covers the changes after 0.18.2 (the tag `v0.18.2`). It has only fixes, and no breaking changes. A map can
look different on the globe between zoom 3 and 4, at the labels of large lakes, and at icons that `icon-text-fit` fits
to their text. Some queries return other features, and a click of `@map-jr/map-jr-gl/maplibre-compat` can come later
than before. A map downloads about 3 KB more.

### Fixed

- Both entries, the globe: from zoom 3 to 4, the map shows the cities and the detail of its zoom level. Before, most
  cities were missing at zoom 3. The globe loads more tiles there: 16 vector tiles in one view at zoom 3, where it
  loaded 4. For the faster start of before, start the map below zoom 3 ([#5774]).
- Both entries, labels: when the map is zoomed in past the `maxzoom` of a vector source, a lake or another polygon that
  is wider than 1024 pixels or taller than 768 pixels has a label for each part. Before, it had one label, which was
  often outside the view. The new labels take space, so another label can disappear. For one label at a fixed place, use
  a source of points ([#5776]).
- `@map-jr/map-jr-gl/maplibre-compat`, taps in Safari: a `click` listener that queries the features under a tap no
  longer misses them when the map has rested for some seconds. In every browser, `click` and `contextmenu` now wait up
  to 1.1 s for these features when the tiles of the view have loaded, where they waited 0.3 s. A click whose features
  are there comes at once. Clicks that wait keep their order, and none comes after `remove()` ([#5757]).
- Both entries, clicks: a second click is no longer lost when it comes while the map still looks for the features under
  the first one. `dblclick` comes after its two clicks, where it could come before them. If your code handles `click`
  and `dblclick`, expect both clicks before each `dblclick`. When the features of a click come late, `click` and
  `onClick` can come after the `dragstart` of the next drag ([#5802]).
- Both entries, queries on the globe: `querySourceFeatures`, and `querySource` without a place, read the tiles that the
  map draws. Before, a query below zoom 5 loaded other tiles and left out data that was on the map. Below the `minzoom`
  of the source, they now return nothing ([#5771]).
- Both entries, queries: the queries of the features on the map and of the data in the view read the tiles that the map
  draws, also on a flat and on a tilted map. On a tilted map and on the globe, they find features that they missed, and
  they no longer return many features that are far outside the view. Below the `minzoom` of a source, they return
  nothing. A query with a `radius` near the edge of the view can return fewer features. To find data outside the view,
  call `querySource` with a position ([#5799]).
- Both entries, queries: on a tilted map and on a tilted globe, a query at a point is faster when a layer has icons that
  turn with the map. In one test at a pitch of 60, it takes 2 ms, where it took 64. On a map with a roll, a query also
  finds icons near the horizon that it missed ([#5749]).
- Both entries, labels: the size and the place of an icon that `icon-text-fit` fits to its text are nearer to those in
  MapLibre GL JS. On a tilted map, such an icon lies on the ground when it is aligned with the map, where it faced the
  screen. To keep it facing the screen, set `icon-pitch-alignment` to `viewport`. An icon can also move on a turned map,
  with `text-rotate`, `icon-rotate` or `icon-offset`, with a different padding on each side, and along a line with
  `text-anchor` or `text-offset`. Labels that collide can change. `renderToSVG` of `@map-jr/map-jr-gl/server` draws the
  same ([#5765], [#5805]).
- Both entries, labels: while the map turns, an icon whose rotation alignment differs from that of its text turns by its
  own alignment. A query can miss a part of such an icon when it is fitted to its text, as in MapLibre GL JS. For a
  query that finds the whole icon, give the icon and the text the same rotation alignment ([#5805]).
- Both entries, a new style: the images in `metadata["map-jr:images"]` of the old style stay on the map until the new
  style is drawn, and so do the `images` that the same `update` takes out. Before, their icons disappeared while the new
  style loaded. When the new style names an image that only the old style had, `styleimagemissing` comes later, and
  still before `idle` ([#5764]).
- Both entries, GeoJSON: when a new URL for the data of a source fails, the source keeps the data that it had, also
  before `load` and when the style changes during the request. Before, the source was empty then. When the URL before it
  had not answered yet, the map uses that one, so a second `error` can come if it fails too ([#5761]).
- `@map-jr/map-jr-gl/maplibre-compat`, GeoJSON: `updateData` no longer loses its change while the URL of the data loads
  or after that URL has failed. It changes the data that the map has, and it does not request the URL again. To get a
  newer file from the server, call `setData` with the URL ([#5794]).
- Both entries, GeoJSON: in a browser that cannot draw in a worker, data that your code gives with `setData` or
  `updateData` while the map starts is no longer lost ([#5825]).
- Both entries, images of the map: in Chromium, `toBlob` waits when the GPU is busy with other work. Before, after 5 s
  it failed with the error E10022, and the map moved from its worker to the main thread. A worker that stops for good
  during `toBlob` is now replaced after about 35 s, where it took 5 ([#5812]).
- Both entries, a new map: `load` comes while your code moves the map and calls `setData` or `triggerRepaint` in each
  frame. In 0.18.2, it could wait until the calls stopped. With `setData` in each frame, the map can draw the newest
  data shortly after `load`. Wait for `idle` when you need all of it ([#5739]).
- Both entries, a map that is removed: `remove` and `destroy` end the requests of the map that have no answer yet, so
  the next map of the page does not wait for them. In one test with a slow tile server, the next map was ready after
  half a second, where it took 9.8 s. A component that is removed while its data loads and is then mounted again
  requests the data again ([#5743], [#5752]).
- Both entries, `addProtocol`: when two maps share a source object, the second map gets its data when the first one is
  removed during the request. Before, it got an error and no data. A request of `loadImage` through a protocol also goes
  on after `remove()` ([#5751]).
- Both entries, a projection of `vertical-perspective`: a steep view of a raster source with tiles of 256 pixels is
  sharp near the camera. Before, some views were drawn from a few tiles of a far lower zoom level. Such a view now loads
  more tiles ([#5792]).
- Both entries, speed: a steep view of the globe that ends just before the horizon loads fewer tiles. In one test, a
  turn of New York with 3D terrain made 18 requests, where it made 36 ([#5803]).
- Both entries, speed: a map that draws in a worker loses fewer frames when your code listens to `render`. In one test
  on a Galaxy S21, it missed 9 of about 3,480 frames, where it missed 65 ([#5775]).

[#5739]: https://github.com/map-jr/map-jr-gl/pull/5739
[#5743]: https://github.com/map-jr/map-jr-gl/pull/5743
[#5749]: https://github.com/map-jr/map-jr-gl/pull/5749
[#5751]: https://github.com/map-jr/map-jr-gl/pull/5751
[#5752]: https://github.com/map-jr/map-jr-gl/pull/5752
[#5757]: https://github.com/map-jr/map-jr-gl/pull/5757
[#5761]: https://github.com/map-jr/map-jr-gl/pull/5761
[#5764]: https://github.com/map-jr/map-jr-gl/pull/5764
[#5765]: https://github.com/map-jr/map-jr-gl/pull/5765
[#5771]: https://github.com/map-jr/map-jr-gl/pull/5771
[#5774]: https://github.com/map-jr/map-jr-gl/pull/5774
[#5775]: https://github.com/map-jr/map-jr-gl/pull/5775
[#5776]: https://github.com/map-jr/map-jr-gl/pull/5776
[#5792]: https://github.com/map-jr/map-jr-gl/pull/5792
[#5794]: https://github.com/map-jr/map-jr-gl/pull/5794
[#5799]: https://github.com/map-jr/map-jr-gl/pull/5799
[#5802]: https://github.com/map-jr/map-jr-gl/pull/5802
[#5803]: https://github.com/map-jr/map-jr-gl/pull/5803
[#5805]: https://github.com/map-jr/map-jr-gl/pull/5805
[#5812]: https://github.com/map-jr/map-jr-gl/pull/5812
[#5825]: https://github.com/map-jr/map-jr-gl/pull/5825

## 0.18.2 (2026-12-28)

This entry covers the changes after 0.18.1 (the tag `v0.18.1`). It has only fixes, and no breaking changes. A map can
look or act different where it now does the same as MapLibre GL JS 6.23.1: some labels are drawn at another place, other
labels win a collision, and a map of `@map-jr/map-jr-gl/maplibre-compat` takes the camera of a style earlier. The dashes of a
line with `line-gradient` also change.

### Fixed

- Both entries: a map that draws in a worker no longer waits for `load` and `idle` until your code stops calling `jumpTo`
  in each frame. 0.18.0 and 0.18.1 have this fault in some runs. When your code also calls `setData` or `triggerRepaint`
  in each frame, `load` can still wait until the jumps stop ([#5697]).
- Both entries: a new style that replaces the first one, with `setStyle` or `update`, loads at once when the URL of the
  first is slow. Before, it waited for the answer of that URL, for up to 30 s ([#5722]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: `setStyle` with a style object moves the map to the camera of the style
  during the call, and with a URL when the answer arrives. Before, the map moved at `style.load`. The `move` events come
  at that time too, so add their listeners before you call `setStyle`. A wheel zoom that runs goes on from the new camera
  ([#5678]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: `setVerticalFieldOfView`, and `setPadding` with a number or with only
  some of the sides, now count as a camera that your code has set. After such a call before a style loads, the map does
  not take the camera of the style. To get that camera, make the call after `load` ([#5633], [#5678]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: a `flyTo` or `easeTo` in the same task as `new Map()` with a style
  object, or as `setStyle` with `diff: false`, ends at the camera of the style, when the style has one and your code has
  set none. To see the movement, start it after `style.load` ([#5633]).
- `@map-jr/map-jr-gl/maplibre-compat`: only the development build checks the values of `setSky` and `setLight`. In the
  production build, a wrong value or an unknown property no longer fires `error`, and the map takes the value. Test your
  values with the development build ([#5653]).
- Both entries, labels: symbol layers with the same source, filter, zoom range and layout are placed as one unit. All of
  them draw a label at the same place, where the upper layers often lost it. The unit has the priority of its lowest
  layer, where it had that of its highest, so another label can now win a collision. To give the unit a higher
  priority, move its layers up in the style ([#5637], [#5709]).
- Both entries, text along a line: a style with `text-line-height: 0` and `text-padding: 0` no longer crashes the tab, or
  `renderToSVG` of `@map-jr/map-jr-gl/server`. 0.18.1 has this fault too ([#5728]).
- Both entries, labels with a `text-size` of 0: the text is still not drawn, but it now takes the space of its
  `text-padding`, so labels and icons near it can disappear. With `icon-optional`, the label stays when its icon collides,
  and `queryRenderedFeatures` returns it, so a query can return more features. For the old result, use an empty
  `text-field` in place of the size of 0. To let other labels show over the text, set `text-ignore-placement` ([#5728]).
- Both entries, text along a line: more labels with a `text-anchor` of `left` or `right` are drawn, and they take space, so
  another label can disappear. On a tilted map, text that faces the screen is no longer missing where its line is long
  enough. Text with a `text-rotation-alignment` of `viewport-glyph` that lies on the ground has its full size on a tilted
  map and on the globe, where it had half ([#5688]).
- Both entries, text along a line: `text-radial-offset` has an effect. Upright text (`text-rotation-alignment: viewport`)
  follows `text-anchor`, `text-rotate` and `text-variable-anchor`, which had no effect. Remove these properties from the
  layer to keep its labels where they were ([#5637]).
- Both entries, labels with `text-translate` or `icon-translate`: on a tilted map and on the globe, they have the size and
  the place that they have in MapLibre GL JS, and they stay there while the map tilts or turns ([#5667], [#5675]).
  `text-translate` no longer moves an icon that `icon-text-fit` fits to a text with a fixed anchor ([#5637]).
- Both entries, queries: `queryRenderedFeatures` of the whole map or of a large box no longer fails with "The query covers
  too many tiles" on a tilted map that has a symbol or circle layer with a pitch alignment of `map`. Code that divided the
  box for this can ask for the whole map again ([#5734]).
- Both entries, lines: the dashes of a line with `line-gradient` have the size that `line-dasharray` asks for, as those of
  other lines do. Before, their size depended on the zoom and on the length of the line. This differs from MapLibre GL JS,
  where the size still depends on them. If you chose the values of `line-dasharray` to correct for this, set them again,
  in line widths ([#5650]).
- Both entries, contour lines: past the deepest zoom of the elevation data, the lines are smooth curves, where they had
  corners and zigzags. A sharp peak or ridge is a little lower in them ([#5658]).
- Both entries, waiting for tiles: a map with 3D terrain that waits for elevation tiles, and a move that waits for its
  `preload`, draw no frames for the wait. On Windows without a GPU, the tiles arrive sooner. `render` no longer fires in
  each frame of the wait: use `requestAnimationFrame` for code that must run in each frame ([#5635], [#5711]).
- Both entries, 3D terrain: `setTerrain` on a map that already has a hillshade puts the center of the map on the ground,
  where it could be some hundred meters below it ([#5621]).
- Both entries, a new map: a command that does not move the camera, such as `setMinZoom` below the current zoom, no
  longer fires `movestart`, `move` and `moveend` before `load` ([#5630]).
- Both entries, a map that loses its WebGL context: it keeps a wheel zoom that was running, and it fires no early
  `idle`. One feature state that cannot be copied no longer removes the other states of its source. A move during the loss fires its events. In
  `@map-jr/map-jr-gl`, the `trail` of a live point stays ([#5630], [#5674]). A wheel zoom also goes on when a new map falls
  back from the worker to the main thread ([#5630]).
- `@map-jr/map-jr-gl`: `createMap`, `update` and the `styles` control take a layer or a style whose `metadata` refers to
  itself. After `update`, `idle` waits at most 10 s for an image whose URL does not answer, where it waited 30 s
  ([#5629]).
- `@map-jr/map-jr-gl/maplibre-compat`: `getStyle` leaves out only the `metadata` that it cannot copy ([#5629]).
- `@map-jr/map-jr-gl/nuxt`: `<MapJrImage>` takes a description that refers to itself, where the render failed ([#5671]).
- Both entries, speed: new GeoJSON data shows sooner. In one test with 10,000 points on a Galaxy S21, with the map on the
  main thread, it takes 38 ms, where it took 48 before these changes ([#5668], [#5669], [#5672]).
- Both entries, memory: the workers of a map at rest free their decoded tiles after 10 s. In one test, four workers
  have 19 MB after a tour of 8 views, where they had 42 ([#5670]).
- Both entries, size: a map downloads about 5 KB less, and about 6 KB less with
  `@map-jr/map-jr-gl/maplibre-compat`. Some features load a small file at their first use, such as the cluster methods and
  the button of `GeolocateControl`. If you host the files yourself, copy the whole `dist` folder ([#5621]).

[#5621]: https://github.com/map-jr/map-jr-gl/pull/5621
[#5629]: https://github.com/map-jr/map-jr-gl/pull/5629
[#5630]: https://github.com/map-jr/map-jr-gl/pull/5630
[#5633]: https://github.com/map-jr/map-jr-gl/pull/5633
[#5635]: https://github.com/map-jr/map-jr-gl/pull/5635
[#5637]: https://github.com/map-jr/map-jr-gl/pull/5637
[#5650]: https://github.com/map-jr/map-jr-gl/pull/5650
[#5653]: https://github.com/map-jr/map-jr-gl/pull/5653
[#5658]: https://github.com/map-jr/map-jr-gl/pull/5658
[#5667]: https://github.com/map-jr/map-jr-gl/pull/5667
[#5668]: https://github.com/map-jr/map-jr-gl/pull/5668
[#5669]: https://github.com/map-jr/map-jr-gl/pull/5669
[#5670]: https://github.com/map-jr/map-jr-gl/pull/5670
[#5671]: https://github.com/map-jr/map-jr-gl/pull/5671
[#5672]: https://github.com/map-jr/map-jr-gl/pull/5672
[#5674]: https://github.com/map-jr/map-jr-gl/pull/5674
[#5675]: https://github.com/map-jr/map-jr-gl/pull/5675
[#5678]: https://github.com/map-jr/map-jr-gl/pull/5678
[#5688]: https://github.com/map-jr/map-jr-gl/pull/5688
[#5697]: https://github.com/map-jr/map-jr-gl/pull/5697
[#5709]: https://github.com/map-jr/map-jr-gl/pull/5709
[#5711]: https://github.com/map-jr/map-jr-gl/pull/5711
[#5722]: https://github.com/map-jr/map-jr-gl/pull/5722
[#5728]: https://github.com/map-jr/map-jr-gl/pull/5728
[#5734]: https://github.com/map-jr/map-jr-gl/pull/5734

## 0.18.1 (2026-12-27)

This entry covers the changes after 0.18.0 (the tag `v0.18.0`). It has only fixes, and no breaking changes. A map can
look or act different where it now does the same as MapLibre GL JS 6.23.1: some labels and lines are drawn at another
place, and a map of `@map-jr/map-jr-gl/maplibre-compat` can start with another camera.

### Fixed

- Both entries, WebKit on Windows: the page no longer crashes. In 0.18.0, a worker of the map asked for an array buffer of
  16 GB, which makes Chromium free memory, and the WebKit that Playwright installs on Windows crashed. Now only Chromium
  gets this request. Safari 27.2 on macOS and iOS refuses it and was not affected ([#5594]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: a camera call before the first style has loaded, such as `jumpTo` or
  `setPadding`, now keeps the whole camera, as in MapLibre GL JS. Before, the map took the values that the call left out
  from the style. A map with only `jumpTo({center})` there now starts at zoom 0. Pass the `zoom` too, or make the call
  after `load` ([#5604]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: `setStyle` no longer moves a map to the camera of the new style when
  your code or the user has moved the map back to its default camera, or when your code has only set a padding
  ([#5604]).
- `@map-jr/map-jr-gl/maplibre-compat`: the scale control has its full height as soon as `maplibre-gl.css` has loaded, where
  it waited for the next `idle` ([#5604]).
- Both entries, text that follows a line: `text-justify` has no effect, and the rows of the text are centered.
  `text-offset` has no effect in a layer with `text-variable-anchor` or `text-variable-anchor-offset` ([#5582]).
- Both entries, labels at a point: with `text-variable-anchor` or `text-variable-anchor-offset`, an icon that
  `icon-text-fit` fits to its text stays around the text, where `icon-translate` moved it away ([#5582]).
- Both entries, lines: a line with a square cap and a `line-offset` has straight ends, and its dashes start at the right
  place. Dashes have round ends when a `line-cap` of `round` and the `line-dasharray` both come from the data. A line with
  a `line-gap-width` and a `line-blur` larger than its width is no longer too faint ([#5589]).
- `@map-jr/map-jr-gl`, images: `idle` and `toBlob` wait for a changed image of `images`, for at most 10 s, so a picture of
  the map has the new image. `idle` can come later for this. An image that changes again and again does not hold them
  ([#5590]).
- `@map-jr/map-jr-gl`, images: when a URL replaces an image that is a template, the old icons stay until the new image has
  loaded ([#5590]).
- `@map-jr/map-jr-gl/maplibre-compat`: `addLayer` with a `metadata` that refers to itself no longer stops the changes of
  the style, or the map when its first marker moves it to the main thread. In both entries, a change of only the
  `metadata` of a layer does not build the tiles again ([#5590]).
- Both entries, a new map whose worker gets no WebGL and that falls back to the main thread, as in WebKit on Linux and
  Windows: it no longer fires `movestart`, `move` and `moveend` before `load` when nothing has moved it. It warns
  about a `pixelRatio` that is too large for the device. In `@map-jr/map-jr-gl`, the `trail` of a live point stays when
  your code updates the point directly after `createMap` ([#5607]).
- Both entries, speed: a tile with labels on many long, winding polygons no longer takes seconds to build. In one test
  with 60 polygons of 800 points, it takes 443 ms, where it took 4,566. In a tile with very many such polygons, the
  labels of the last ones can be at a less exact place ([#5601]).
- `@map-jr/map-jr-gl/server`: the SVG turns the letters of text along a line by `text-rotate`, as the map does
  ([#5601]).

[#5582]: https://github.com/map-jr/map-jr-gl/pull/5582
[#5589]: https://github.com/map-jr/map-jr-gl/pull/5589
[#5590]: https://github.com/map-jr/map-jr-gl/pull/5590
[#5594]: https://github.com/map-jr/map-jr-gl/pull/5594
[#5601]: https://github.com/map-jr/map-jr-gl/pull/5601
[#5604]: https://github.com/map-jr/map-jr-gl/pull/5604
[#5607]: https://github.com/map-jr/map-jr-gl/pull/5607

## 0.18.0 (2026-12-26)

This entry covers the changes after 0.17.0 (the tag `v0.17.0`). Many of the fixes come from comparisons with MapLibre GL
JS 6.23.1, so a map can look or act different in small ways where it now does the same as MapLibre GL JS.

### Breaking changes

- `@map-jr/map-jr-gl`: a layer in `layers` with the id of a layer of the style replaces that layer, where the map drew
  both. To keep both, give your layer an id of its own. When you remove your layer, the layer of the style comes back
  ([#5469]).
- `@map-jr/map-jr-gl`: `once('idle')` resolves immediately on a map that is idle. Code that calls it before a change and
  waits for it after the change now continues too early: call it after the change ([#5438]).
- `@map-jr/map-jr-gl`: a new map fires no `resize`, `movestart`, `move` or `moveend` when its container keeps its size.
  Code that used one of them as a sign that the map is there needs `load`, `idle` or `onViewChange` ([#5402]).
- `@map-jr/map-jr-gl`: a `moveTo` to the view that the map has already fires `movestart`, `move` and `moveend`, where it
  fired nothing. If your listener calls `moveTo` again, compare the views first ([#5508]).
- `@map-jr/map-jr-gl`: a map with `view` and an image from the server starts at exactly your view, where a container
  larger than the image raised the zoom. To start at the zoom of the enlarged image, set the `zoom` of `view` to
  `state.firstViewZoom` before the map has loaded. A map with `initialView` does not change ([#5420]).
- `@map-jr/map-jr-gl/vue` and `@map-jr/map-jr-gl/react`: your content over the map is on top of the markers, the popups
  and the controls, and takes the clicks there. Before, they were on top. Move content that now covers a control
  ([#5434]).
- Both entries, types: TypeScript reports a property, an operator or a value that the style specification does
  not have. Declare an expression that stands apart as `ExpressionSpecification`, and test `layer.type` before you read
  `layer.source` or `layer.paint` of a `LayerSpecification` ([#5433]). See [Types](docs/reference/types.md).
- Both entries: the default `fontFamily` is `sans-serif`, where it was `"Noto Sans", "Helvetica Neue", Arial,
  sans-serif`. Labels without a glyph file and without a web font can look different and have another width. Set
  `fontFamily` to the old list to keep them. This also applies to `@map-jr/map-jr-gl/server` ([#5522]).
- Both entries: one finger scrolls the page over a map whose `dragPan` is off, where the map held it. The canvas of a
  map with `interactive: false` is no longer a stop of the Tab key, and in `@map-jr/map-jr-gl` neither is that of a map
  with every gesture off. Leave `dragPan` on, or one other gesture for the Tab key, to keep the old behavior ([#5508]).
- Both entries: a key with Ctrl, Alt or Meta does not move the map ([#5474]). On a tilted map, `panBy` and the up and
  down arrow keys move by the distance on the ground, as in MapLibre GL JS: at a pitch of 60, less far up and farther
  down than before. Use `moveTo` or `easeTo` with a `center` to reach a fixed place ([#5508]).
- Both entries: a tap and drag zooms by one level for each 128 pixels, where it took 100, and it has inertia ([#5469]).
  It zooms around the center of the map, and `touchZoomRotate` turns it off ([#5474]).
- Both entries, styles: a change of `light` is drawn over the `transition` of the style, 300 ms by default. For a
  change at once, set `transition: {duration: 0}` in the style, or in the description of `@map-jr/map-jr-gl` ([#5474]).
- Both entries, styles: the label or the icon of a polygon stands at another place when the polygon has a hole or a
  concave shape. It is no longer in the hole of a ring. To choose the place yourself, use a source of points
  ([#5553]).
- `@map-jr/map-jr-gl/maplibre-compat`: `map.version` and `getVersion()` give the version of MapLibre GL JS that the
  entry follows, 6.23.1. Import `libraryVersion` for the version of this library ([#5469]).
- `@map-jr/map-jr-gl/maplibre-compat`: these calls throw where they fired `error` or were accepted: `addSource` with an
  id that exists or without a `type`, `removeSource` with an unknown id, `addLayer` with a source object whose id exists
  ([#5460]), `setTerrain` with an unknown source, `setMinZoom` below -2 or above the largest zoom and `setMaxZoom` below
  the smallest zoom ([#5522]). Call `getSource(id)` first, and set the two limits of the zoom in an order that keeps the
  smallest below the largest.
- `@map-jr/map-jr-gl/maplibre-compat`: `setSky` and `setLight` fire `error` and change nothing for a wrong value, an
  unknown property ([#5303], [#5366]), or an expression that MapLibre GL JS refuses ([#5469], [#5474]). `setStyle` with
  `diff` to a style without `light` keeps the light of the old style. Call `setStyle` with `diff: false` to reset it
  ([#5303]).
- `@map-jr/map-jr-gl/maplibre-compat`: `on` with a function that the map has already does not add it again, and `once`
  listeners run after those of `on`. A listener for a layer is still added for each call. `addLayer` keeps a copy, so a
  later change of your object changes nothing: call `setPaintProperty` or another method ([#5522]).
- `@map-jr/map-jr-gl/maplibre-compat`: a side that `padding` leaves out keeps its value, where it became 0. Pass all
  four sides to reset them. `animate: false` moves the camera at once in each camera method, and an `offset` without a
  `center` keeps the place at that offset where it is ([#5522]).
- `@map-jr/map-jr-gl/maplibre-compat`: a double tap that zooms fires `click` and no `dblclick`. Turn off
  `doubleClickZoom` to get `dblclick` ([#5527]). In `touchend`, `points` and `lngLats` have only the finger that was
  lifted, and `originalEvent` of the touch events has the lists of a `TouchEvent` ([#5469]).
- `@map-jr/map-jr-gl/maplibre-compat`: the text in the map has a line height of 20 pixels, where it had 15.6, so a popup
  is higher. Set `line-height` for `.maplibregl-popup-content` to change it ([#5469]). The content of a popup is
  directly in `.maplibregl-popup-content`: remove the additional `div` from your selectors. `maxWidth` is the width of
  the whole popup, so 240 pixels in place of 276 by default ([#5522]).
- `@map-jr/map-jr-gl/maplibre-compat`: when the user denies the location, only the `GeolocateControl` fires `error`, and
  not the map. Listen to the control ([#5469]).
- `@map-jr/map-jr-gl/maplibre-compat`: `addSource` fires `sourcedataloading` in place of `styledataloading` ([#5460]).
  `setStyle` with a style object replaces the sources and the layers during the call, so `getSource` and `getLayer` see
  the new style at once ([#5474]).
- `@map-jr/map-jr-gl/maplibre-compat`: when neither an option nor a call has set the camera and the first style has
  none, `setStyle` moves the map to the camera of the new style. Set `center` and `zoom` in `new Map()` to keep the view
  ([#5553]).
- `@map-jr/map-jr-gl/maplibre-compat`: with `vertical-perspective` from zoom 10, `getProjectionData` of a custom layer
  gives a matrix that starts from a point of the tile, as in MapLibre GL JS. Set the uniforms `u_projection_tile_origin`
  and `u_projection_tile_origin_position` from its new fields `tileOrigin` and `tileOriginPosition`, or the layer is
  drawn at a wrong place ([#5364]).
- `@map-jr/map-jr-gl/maplibre-compat`: `setData` with a URL that does not load fires `error` with the `sourceId`, and
  its promise no longer rejects. Listen to `error` in place of a `catch` ([#5522]).
- Both entries: two taps within 500 ms are a double tap, where the limit was 300 ms, as in MapLibre GL JS. Two quick taps
  on a map with `doubleClickZoom` can now zoom. Turn `doubleClickZoom` off if your app counts single taps ([#5474]).
- `@map-jr/map-jr-gl/maplibre-compat`: `moveend`, `zoomend` and `idle` of a wheel zoom come 200 ms after its last frame
  ([#5469]). `remove()` of a map with `hash` takes the view out of the URL: read `location.hash` before the call to keep it
  ([#5522]).
- `@map-jr/map-jr-gl/element`: setting `zoom` or `center` of `<map-jr>` to the value that it has already moves the map back
  to it. Set them only when you want to move the map ([#5474]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` writes `xlink:href` in place of `href`, so that Inkscape 1.2 shows the roads
  and the icons. Change code that searches the SVG for ` href=`. `tiles` of a render also has the tiles of raster and
  elevation sources, so `@map-jr/map-jr-gl/nuxt` with `preload` writes links for them too ([#5527]).
- Both entries: `toBlob` takes one object, where it took two arguments. Write `toBlob({type: 'image/jpeg', quality: 0.8})`
  in place of `toBlob('image/jpeg', 0.8)`, which now rejects ([#5559]).

### New

- `@map-jr/map-jr-gl`: `pixelRatio` sets how many canvas pixels the map draws for each CSS pixel, for example 3.125 to
  print at 300 dpi. It is also a prop in Vue and React, and the attribute `pixel-ratio` of `<map-jr>` ([#5530]).
- Both entries: `toBlob` takes a `width`, a `height` and a `pixelRatio`, for example for a letter page at 300 dpi. The map on
  the page does not change ([#5559]). See [`toBlob`](docs/reference/map.md#toblob).
- `@map-jr/map-jr-gl/element`: `<map-jr-marker>` and `<map-jr-popup>` put markers and popups into the HTML of
  `<map-jr>`. A child with `slot="fallback"` shows only when the browser cannot draw the map ([#5474]). See
  [Markers and popups](docs/reference/element.md).
- `@map-jr/map-jr-gl`: `getAttributions()` returns the credits of the map as HTML, for example to show them next to an
  image of `toBlob` ([#5469]). See [`getAttributions`](docs/reference/map.md#getattributions).
- `@map-jr/map-jr-gl`: an `overlay`, and `MapOverlay` of Vue and React, stay on a live point with `lngLat: {source, id}`
  ([#5469]).
- `@map-jr/map-jr-gl`: `before: {type: 'symbol'}` places a layer below the first symbol layer of any style ([#5469]).
- `@map-jr/map-jr-gl`: `moveTo` takes an `easing`: `'linear'`, `'ease'`, `'ease-out'` or a function ([#5508]).
- `@map-jr/map-jr-gl`: `state.firstViewZoom` has the zoom at which the map matches the image from the server ([#5420]).
- `@map-jr/map-jr-gl`, types: `style` takes an imported JSON file, a misspelled property or operator does not compile,
  and `plugin()` takes a control that is typed for `maplibre-gl` ([#5433]). `onError` gets a `MapError` with `status`
  and `url` ([#5442]).
- `@map-jr/map-jr-gl/maplibre-compat`: the camera events of a gesture have `originalEvent`, `scrollZoom` and
  `touchZoomRotate` have the methods for the zoom rates, and a queried feature has `toJSON()` ([#5522]). `MapOptions`
  has `strict`, and four more types of the style specification are exported ([#5469]).
- The development build names a misspelled operator and the right one, and says how to add a custom layer ([#5437]).
- The docs have new pages for [a story map](docs/examples/story.md), [printing a map](docs/examples/print.md), [a
  national grid](docs/examples/national-grid.md) ([#5508]), [a filter with a slider](docs/examples/filter-slider.md) and
  [a three.js model](docs/examples/three.md) ([#5469]). The guide
  shows how a page that loads the library by URL starts its map sooner ([#5555]).

### Fixed

- Both entries, buildings: walls close to the camera of a tilted map are no longer cut off ([#5522], [#5553]). With
  `vertical-perspective`, buildings are drawn from zoom 16 too ([#5299]). A building with a data-driven opacity of 0 no
  longer hides others ([#5295]), and one whose base is above its height has walls ([#5308]). A height that depends on
  the zoom and a property changes with each zoom, and a pattern starts where it does in MapLibre GL JS ([#5474]).
- Both entries, lines and circles: `line-offset` keeps sharp corners and even dashes ([#5310]). A large offset draws no
  bars at the edges of tiles, and a gradient with dashes draws the whole ring ([#5474]). `circle-sort-key` orders the
  circles of all tiles ([#5522]). The edge of a circle is sharp on screens with a high pixel ratio ([#5553]).
- Both entries, images: an image source keeps its old picture until the new one has loaded ([#5474]), and its corners
  move together with their handle ([#5508]). `patch({images})` keeps the old icon until the new one is there ([#5529]).
- Both entries, sky, light and hillshade: the fog on 3D terrain is that of MapLibre GL JS 6.23, also on the globe
  ([#5309]). A light color with alpha is darker ([#5308]), and a hillshade has no pale lines at the edges of its tiles
  ([#5508]).
- Both entries, the globe: layers with a `minzoom` are drawn from that zoom, where they were missing for a zoom level or
  more. The tiles of some styles are larger for this, by up to 76% for OpenFreeMap Liberty at zoom 5 ([#5508]). Fills
  have no gaps between tiles, a very large map has no missing ground, and both sides of the antimeridian are drawn
  ([#5474]). A line with `heightMode` on the far side is hidden ([#5469]).
- Both entries, 3D terrain: the ground close to the camera is drawn at a high pitch, `moveTo` in each frame and `follow`
  stay above the ground, and `idle` waits for new data ([#5469]). Circles return to their place when the terrain is
  removed ([#5458]). Ground below sea level is drawn at a high zoom with `vertical-perspective` ([#5474]).
- Both entries, labels: a label whose size depends on the zoom takes the space that it takes in MapLibre GL JS, so some
  maps show fewer labels ([#5474]). Symbols that turn with a tilted map have the right angle, `cooperative` overlap
  hides a symbol where it has to, and the text of a point that `setData` moves has its full strength ([#5522]). Labels
  along lines on tiles past the `maxzoom` of their source collide correctly ([#5529]). `text-rotate` turns text along a
  line, rows of text along a line lie on a tilted ground, and `icon-text-fit` follows MapLibre GL JS for a feature
  without text ([#5553]).
- Both entries, the camera: a change of `padding` or `centerElevation` no longer stops a movement ([#5469]).
  `dragPan.disable()` during a drag no longer moves the map at the release ([#5474], [#5527]), and `preventDefault()` on
  `mousedown` or `touchstart` keeps the `click` ([#5474]). Shift with plus or minus zooms two levels ([#5469]).
- Both entries, events: camera events fire again after the first marker or popup of a map ([#5459]). In
  `@map-jr/map-jr-gl`, `once('idle')` waits for a new feature state, image or size ([#5469]), and `once('moveend')`
  resolves after a movement that changes nothing ([#5508]).
- Both entries, data: new GeoJSON data stays when a change of the style follows at once ([#5440]). A URL that does not
  load no longer keeps the map from `idle` ([#5522]). `updateData` with one id twice in `add` keeps the last feature
  ([#5553]). Failed tiles are requested again when the browser is online ([#5474]).
- Both entries, queries: a raised circle or line of a source with `heightMode` is found where it is drawn ([#5474]), and
  so are features on the globe. One tile that cannot be read no longer rejects a query ([#5522]).
- `@map-jr/map-jr-gl/maplibre-compat`: `addSprite` and `setSprite` keep the other sprites ([#5400], [#5474]), and
  `moveLayer` with an unknown `beforeId` keeps the layer ([#5553]). `GeolocateControl` shows the dot and the accuracy
  circle by default ([#5469]). Buttons of plugins keep their icon ([#5460]). `setMinZoom` and `setMaxPitch` move the
  camera during the call ([#5522]).
- `@map-jr/map-jr-gl/maplibre-compat`, plugins: listeners on `getCanvas()` stay when the first marker replaces the
  canvas, and controls that your code puts into a corner have the style of a control ([#5469]). deck.gl with
  `interleaved: true` draws on the globe ([#5508]), a three.js layer with shadows no longer hides the buildings
  ([#5474]), and `maplibre-react-components` works ([#5522]).
- `@map-jr/map-jr-gl/vue`, `@map-jr/map-jr-gl/react` and `@map-jr/map-jr-gl/nuxt`: a map from the server has its size
  under a Content Security Policy that blocks style attributes ([#5377], [#5430], [#5529]). The `trail` of a live point
  that arrives before the map starts is drawn, and `nuxt typecheck` knows `#map-jr-gl/rasteriser` ([#5469]).
- `@map-jr/map-jr-gl/element`: `hidden` hides the map, and `<map-jr>` works in a shadow root and in a paragraph
  ([#5474]).
- `@map-jr/map-jr-gl/server`: the image has the fog of the ground, corners at the start of a polygon outline and correct
  halos ([#5469]), and lines that cross themselves are filled as on the map ([#5508]).
- Both entries, pages and printing: a map is in the printed page, the credits do not cover the controls ([#5508]), and a
  page reset such as `div {padding: 0}` does not move the controls ([#5469]). The loading grid shows after 250 ms at
  rest, so it no longer flashes ([#5508]).
- Both entries, speed: a hover that changes a feature state is drawn in half the time, 118 ms in place of 235 in one
  test without a GPU ([#5527]). New GeoJSON data draws one frame and not two ([#5508], [#5529]). `querySource` and
  `queryElevation` share the directories of a PMTiles archive, where each call read them again ([#5527]). A tile with
  very many labels of polygons takes longer to build: 29 to 32 ms for 2,250 buildings in one test, where it took 13 to
  14 ([#5553]).
- Both entries, memory: a removed map gives its memory back. After 100 maps, one after another, Safari on an iPhone 12
  mini has 401 to 459 MB in place of 852 ([#5553]). A map with buttons in its controls ([#5401]) and a removed map of
  the compat entry ([#5474]) are freed. In one test in Chromium, a page with a map at rest that draws in a worker has
  about 145 MB in place of 250. The next map of that page is ready 300 to 400 ms later ([#5553]).
- Both entries, size: the fixes make the download larger. A map downloads 197.5 KB, where it downloaded 187.0 KB, and
  212.0 KB in place of 196.8 KB with `@map-jr/map-jr-gl/maplibre-compat`. The engine for rendering on the main thread is
  124.0 KB, where it was 116.0 KB ([#5553]).

[#5295]: https://github.com/map-jr/map-jr-gl/pull/5295
[#5299]: https://github.com/map-jr/map-jr-gl/pull/5299
[#5303]: https://github.com/map-jr/map-jr-gl/pull/5303
[#5308]: https://github.com/map-jr/map-jr-gl/pull/5308
[#5309]: https://github.com/map-jr/map-jr-gl/pull/5309
[#5310]: https://github.com/map-jr/map-jr-gl/pull/5310
[#5364]: https://github.com/map-jr/map-jr-gl/pull/5364
[#5366]: https://github.com/map-jr/map-jr-gl/pull/5366
[#5377]: https://github.com/map-jr/map-jr-gl/pull/5377
[#5400]: https://github.com/map-jr/map-jr-gl/pull/5400
[#5401]: https://github.com/map-jr/map-jr-gl/pull/5401
[#5402]: https://github.com/map-jr/map-jr-gl/pull/5402
[#5420]: https://github.com/map-jr/map-jr-gl/pull/5420
[#5430]: https://github.com/map-jr/map-jr-gl/pull/5430
[#5433]: https://github.com/map-jr/map-jr-gl/pull/5433
[#5434]: https://github.com/map-jr/map-jr-gl/pull/5434
[#5437]: https://github.com/map-jr/map-jr-gl/pull/5437
[#5438]: https://github.com/map-jr/map-jr-gl/pull/5438
[#5440]: https://github.com/map-jr/map-jr-gl/pull/5440
[#5442]: https://github.com/map-jr/map-jr-gl/pull/5442
[#5458]: https://github.com/map-jr/map-jr-gl/pull/5458
[#5459]: https://github.com/map-jr/map-jr-gl/pull/5459
[#5460]: https://github.com/map-jr/map-jr-gl/pull/5460
[#5469]: https://github.com/map-jr/map-jr-gl/pull/5469
[#5474]: https://github.com/map-jr/map-jr-gl/pull/5474
[#5508]: https://github.com/map-jr/map-jr-gl/pull/5508
[#5522]: https://github.com/map-jr/map-jr-gl/pull/5522
[#5527]: https://github.com/map-jr/map-jr-gl/pull/5527
[#5529]: https://github.com/map-jr/map-jr-gl/pull/5529
[#5530]: https://github.com/map-jr/map-jr-gl/pull/5530
[#5553]: https://github.com/map-jr/map-jr-gl/pull/5553
[#5555]: https://github.com/map-jr/map-jr-gl/pull/5555
[#5559]: https://github.com/map-jr/map-jr-gl/pull/5559

## 0.17.0 (2026-12-25)

This entry covers the changes after 0.16.0 (the tag `v0.16.0`). MapLibre GL JS 6.23.1 is now the version that the
library is compared with.

### Breaking changes

- Both entries, styles: a map with a `sky` and no 3D terrain has fog on the ground above a pitch of 60, in Mercator
  and on the globe, as in MapLibre GL JS since 6.22. The fog also appears when the style sets no fog property, and it
  is white by default. Set `fog-color` for another color, or `'fog-ground-blend': 1` for no fog. The sunlit side of a
  globe with a `sky` is less bright, because the atmosphere is blended as in MapLibre GL JS 6.23 ([#5250]).
- Both entries: a relative URL that your code passes belongs to the page, where it was joined to the URL of the style.
  This covers `data` and `sources` of the description ([#5165]), and in the compat entry `addSource`, `setData`,
  `setTiles`, `setUrl` ([#5165]), `setSprite` and `addSprite` ([#5247]). A relative URL inside a style that is loaded
  by URL still belongs to the style. Pass a complete URL to read a file from the server of the style. In the compat
  entry, write `map.setSprite(map.getSprite())` in place of `map.setSprite(map.getStyle().sprite)`.
- `@map-jr/map-jr-gl`, Vue (`v-model:view`) and React (`view`): a `view` that your code sets back to an earlier view
  moves the map, where the map ignored it. Code that passes an old view and relied on this now sees the map move. The
  map still ignores a deep copy of an earlier view (`structuredClone`, JSON), the stored object itself, and an earlier
  view that arrives during a movement. Pass a shallow copy such as `{...saved}`, or call `moveTo`. `onViewChange` now
  receives a copy of `state.view` and not the same object ([#5187]).
- Both entries: a map with `center` and `zoom` whose container has a first view of the server starts with the view
  that the image shows, as a map with `bounds` does since 0.16.0. A container larger than the render enlarges the
  image, so the map starts at a higher zoom than `zoom`: 5.8 in place of 5 for a render of 800 by 400 pixels in a
  container of 1400 by 700. To keep your zoom, render the first view at the size of the largest container ([#5178]).
- Both entries: `queryFeatures`, `queryRenderedFeatures`, clicks and hovers find a building of a `fill-extrusion`
  layer on its drawn roof and walls, where they found it on its outline on the ground. On a pitched map they find
  buildings that they did not find before, and the nearest building comes first. To find the building that stands on a
  position of the ground, call `querySource` with the position in `@map-jr/map-jr-gl` ([#5245]).
- Both entries, styles: a `fill` or `fill-extrusion` layer also draws the lines of its source, as MapLibre GL JS does.
  A `fill` layer fills the line as a ring, and a `fill-extrusion` layer draws a wall for each segment. To draw only
  the polygons of a source that has both, add the filter `['==', ['geometry-type'], 'Polygon']` ([#5230]).
- Both entries, styles: a layer without `minzoom` or `maxzoom` is drawn at every zoom, where it was hidden below zoom
  -2 and from zoom 24. A limit of 0 is no limit, as in MapLibre GL JS, so `maxzoom: 0` no longer hides a layer. Use
  `visibility: 'none'` to hide it ([#5269]).
- Both entries, styles: a label whose `text-font` starts with a generic font of CSS, such as `system-ui` or `serif`,
  is drawn by the browser, and the map no longer requests a glyph file for it. When your glyph server has a font under
  such a name, give the font another name on the server and in the style ([#5183]).
- Both entries: the `filter` option of a query sees the pitch 0 and the bearing 0, as in MapLibre GL JS, where it saw
  those of the map. Read `getPitch()` or `state.view` in your code and choose the filter there. A query of a symbol
  layer whose own filter has `pitch` or `bearing` returns the labels of the last placement, so a query directly after
  a jump returns those of the view before ([#5281]).
- Both entries: the look of the box and the close button of a popup is in the style sheet of the map and no longer in
  inline styles. Rules of a page for `.maplibregl-popup-content`, `.map-jr-popup-content` and the close button now
  apply without `!important`. A page that still loads `maplibre-gl.css` gets the popups of that file: remove it, and
  check your rules for these classes and general rules such as `button:hover` ([#5162]).
- `@map-jr/map-jr-gl/maplibre-compat`: `setSky`, and `setStyle` with `diff`, keep drawing the properties of the sky
  that they leave out, as in MapLibre GL JS, where they reset them. `getSky()` returns the object of the last call.
  Give each property that must change, or call `setStyle` with `diff: false` to replace the sky. A call with a
  property that is `undefined` or `null` changes nothing and fires E5229 ([#5237]).
- `@map-jr/map-jr-gl/maplibre-compat`: `new Map()` with `strict: true` throws for `maplibreLogo`, `trackResize`,
  `clickTolerance`, `reduceMotion`, `maxTileCacheSize` and `transformCameraUpdate` when the value asks for something
  that the map does not do. Without `strict` it warns once. Remove the option, and use `setTransformCameraUpdate()` in
  place of `transformCameraUpdate` ([#5177]).
- `@map-jr/map-jr-gl/maplibre-compat`: with a `zoomSnap` above 1, the zoom buttons, the keys, a double click, a double
  tap, `zoomIn` and `zoomOut` move by `zoomSnap`, where they moved by 1. With any `zoomSnap`, the inertia of a pinch
  ends on a step, and `new Map({bounds})` starts at the step below, so that the bounds fit. This is as in MapLibre GL
  JS. To keep steps of 1, set a `zoomSnap` of 1 or less ([#5284]).

### New

- Both entries, styles: the properties `ambient-color` and `ambient-intensity` of `light` set the light that reaches
  every face of a building, as in MapLibre GL JS 6.23 ([#5280]). See [`light`](docs/reference/description.md#light).
- Both entries, styles: `fill-extrusion-ambient-occlusion-wall-intensity` and
  `fill-extrusion-ambient-occlusion-wall-radius` darken the foot of the walls of buildings, as in MapLibre GL JS 6.23
  ([#5287]).
- Both entries, styles: the filter of a symbol layer can read `['distance-from-camera']`, as in MapLibre GL JS 6.23.
  For example, `['<=', ['distance-from-camera'], 1.5]` hides the labels that are more than 1.5 times as far from the
  camera as the center of the map ([#5281]).
- `@map-jr/map-jr-gl/maplibre-compat`: the option `zoomSnapOffset` and the methods `getZoomSnapOffset` and
  `setZoomSnapOffset` move the grid that `zoomSnap` snaps to, as in MapLibre GL JS 6.23. A snap of 1 with an offset of
  0.25 gives the zooms 0.25, 1.25 and so on. The entry now has all 141 public methods of the class `Map` of MapLibre
  GL JS 6.23 ([#5284]).
- `@map-jr/map-jr-gl/server`: `renderToImage` draws the attribution into the image with `attribution: true`, or your
  own text with a string or a list of strings. Use it for an image that is shown alone, such as a preview in a social
  network ([#5185]). See [`renderToImage`](docs/reference/server.md#rendertoimage).
- `@map-jr/map-jr-gl/svelte`: `mapJr(options)` returns an attachment, for `{@attach mapJr({description})}` in Svelte
  5.29 or later. Svelte 5.63 reports `use:` as deprecated. The action `use:mapJr` still works ([#5181]). See
  [Svelte](docs/guide/svelte.md).
- The development build warns when a layer has `heatmap-geometry-mode`, which the map does not draw (E5193) ([#5197]).
- The docs are rewritten and much shorter, with new guides for Vue and Nuxt, React, Svelte and `<map-jr>`. In the
  package, `docs/recipes/` is now `docs/examples/`, and the differences from MapLibre GL JS are in
  `docs/migrate/maplibre-differences.md` ([#5044]).

### Fixed

- `@map-jr/map-jr-gl/nuxt`: with `mapJr: {cache: true}` on Cloudflare Workers, the cached files are requested again
  each time `maxAge` passes, and the log has no `[cache] SWR handler error.` A render no longer waits until its time
  limit for the load of a request that has ended. On Workers, renders at the same time no longer share one request,
  and each cached file is requested once more after the update ([#5275]). A page that imports `createMap` no longer
  preloads the parts of the worker, about 94 KB ([#5134]).
- Both entries, labels: text from local fonts can be read again in Chrome 159 on Android, where each letter was a
  filled block ([#5126]). Labels of a dense view no longer miss letters ([#5128]).
- Both entries, buildings: a map with a `fill-extrusion` layer in `equal-earth`, `equirectangular`, Albers or another
  flat projection draws the buildings and goes idle ([#5130]). A `fill-extrusion` layer with the opacity 0 no longer
  hides the buildings of a later layer ([#5150]).
- Both entries, the globe: a wide or tall view no longer misses ground tiles, and a new vertical field of view is
  drawn at once ([#5277]). With `vertical-perspective` at a high zoom, the background covers the ground ([#5276]).
  Markers and popups take their place at once after a switch from the globe to the flat map ([#5044]).
- Both entries, 3D terrain: a map whose terrain is removed during a movement goes idle again and stops drawing at rest
  ([#5153]). A `line` layer of a source with `heightMode` is drawn without a `circle` layer on the same source
  ([#5161]). In Firefox on Windows, the first picture on the worker renderer no longer comes a second or more late
  ([#5170]).
- Both entries, the camera: when `maxBounds` are shorter than the view on one axis, the map keeps the other axis
  inside them too ([#5205]). A marker that is added directly after a wheel zoom, a pinch or a rotate drag no longer
  undoes the gesture ([#5198]).
- Both entries, the first view of the server: the map takes the view of the image also when its container is hidden at
  the start, with `maxBounds`, and past zoom 22 ([#5203]). With `minZoom`, a map with `bounds` no longer starts too
  close ([#5178]).
- Both entries: a style with `space-color`, `star-intensity` or `milky-way-intensity` no longer waits for the code of
  the stars when its view shows no space ([#5282]).
- Both entries: when a page preloads the worker file, Chromium no longer downloads the file again for each worker
  ([#5132]).
- Both entries, projections: `importScriptInWorkers` no longer rejects while the first map of the page is starting
  ([#5168]). When a converter in the workers returns `NaN`, the map draws on the main thread and reports E5114, where
  it stayed empty with no message ([#5205]).
- `@map-jr/map-jr-gl/react`: `onColorSchemeChange` is called. It was never called before ([#5044]).
- `@map-jr/map-jr-gl/maplibre-compat`: `LngLat.distanceTo` returns a number for opposite points, where it could return
  `NaN`, and is exact below a meter ([#5201]). On the globe, `calculateCameraOptionsFromTo` measures the distance to
  the target at its altitude, so the zoom and the pitch differ slightly for a target above sea level ([#5197]). A map
  that `strict: true` refuses no longer stays in the page with its WebGL context ([#5238]).
- `@map-jr/map-jr-gl/server`: a render requests only the images that its view draws: 8 requests in place of 230 for a
  view of New York in the style Elevation Zero. An image that the view does not draw no longer warns or rejects
  ([#5164]). A pattern that is the constant name of an SVG image is drawn ([#5241]). With a `nonce`, the first view
  has no `style` attributes for blended tiles, the atmosphere and pixelated images ([#5202]), and its attribution is
  inside the map ([#5044]).
- Both entries, speed: on an iPhone 12 mini, a tilted view of Manhattan draws about 58 frames per second, where it
  drew 54 to 55 ([#5148]). On a Galaxy S21, the script of a frame takes 5 to 8% less time with 3D terrain ([#5143])
  and 2 to 3% less in a tilted city ([#5145]). In `@map-jr/map-jr-gl`, a view with the trails of 220 moving planes
  draws 46 frames per second on the Galaxy S21, where it drew 42 ([#5122]).
- Both entries, memory: the heights of 3D terrain take half the memory, 17 MB in place of 35 MB on the page in one
  test. `queryTerrainElevation` of the compat entry rounds them by at most 3.2 cm, and `queryElevation` does not round
  ([#5151]). Ten seconds after a movement, a map with 3D terrain frees the pictures of the ground that it does not
  show, up to 134 MB ([#5141]). After a visit of five cities, the tiles take 30% less GPU memory. A return to an
  earlier city at the zoom before then takes about 0.65 s in place of 0.24 s on a Galaxy S21 ([#5136]).
- Both entries, size: a map downloads 187.0 KB, where it downloaded 190.1 KB, and 196.8 KB in place of 200.2 KB with
  `@map-jr/map-jr-gl/maplibre-compat`. The engine for rendering on the main thread is 116.0 KB, where it was 123.9 KB,
  and a map that uses it requests five files less ([#5135], [#5263]).

[#5044]: https://github.com/map-jr/map-jr-gl/pull/5044
[#5122]: https://github.com/map-jr/map-jr-gl/pull/5122
[#5126]: https://github.com/map-jr/map-jr-gl/pull/5126
[#5128]: https://github.com/map-jr/map-jr-gl/pull/5128
[#5130]: https://github.com/map-jr/map-jr-gl/pull/5130
[#5132]: https://github.com/map-jr/map-jr-gl/pull/5132
[#5134]: https://github.com/map-jr/map-jr-gl/pull/5134
[#5135]: https://github.com/map-jr/map-jr-gl/pull/5135
[#5136]: https://github.com/map-jr/map-jr-gl/pull/5136
[#5141]: https://github.com/map-jr/map-jr-gl/pull/5141
[#5143]: https://github.com/map-jr/map-jr-gl/pull/5143
[#5145]: https://github.com/map-jr/map-jr-gl/pull/5145
[#5148]: https://github.com/map-jr/map-jr-gl/pull/5148
[#5150]: https://github.com/map-jr/map-jr-gl/pull/5150
[#5151]: https://github.com/map-jr/map-jr-gl/pull/5151
[#5153]: https://github.com/map-jr/map-jr-gl/pull/5153
[#5161]: https://github.com/map-jr/map-jr-gl/pull/5161
[#5162]: https://github.com/map-jr/map-jr-gl/pull/5162
[#5164]: https://github.com/map-jr/map-jr-gl/pull/5164
[#5165]: https://github.com/map-jr/map-jr-gl/pull/5165
[#5168]: https://github.com/map-jr/map-jr-gl/pull/5168
[#5170]: https://github.com/map-jr/map-jr-gl/pull/5170
[#5177]: https://github.com/map-jr/map-jr-gl/pull/5177
[#5178]: https://github.com/map-jr/map-jr-gl/pull/5178
[#5181]: https://github.com/map-jr/map-jr-gl/pull/5181
[#5183]: https://github.com/map-jr/map-jr-gl/pull/5183
[#5185]: https://github.com/map-jr/map-jr-gl/pull/5185
[#5187]: https://github.com/map-jr/map-jr-gl/pull/5187
[#5197]: https://github.com/map-jr/map-jr-gl/pull/5197
[#5198]: https://github.com/map-jr/map-jr-gl/pull/5198
[#5201]: https://github.com/map-jr/map-jr-gl/pull/5201
[#5202]: https://github.com/map-jr/map-jr-gl/pull/5202
[#5203]: https://github.com/map-jr/map-jr-gl/pull/5203
[#5205]: https://github.com/map-jr/map-jr-gl/pull/5205
[#5230]: https://github.com/map-jr/map-jr-gl/pull/5230
[#5237]: https://github.com/map-jr/map-jr-gl/pull/5237
[#5238]: https://github.com/map-jr/map-jr-gl/pull/5238
[#5241]: https://github.com/map-jr/map-jr-gl/pull/5241
[#5245]: https://github.com/map-jr/map-jr-gl/pull/5245
[#5247]: https://github.com/map-jr/map-jr-gl/pull/5247
[#5250]: https://github.com/map-jr/map-jr-gl/pull/5250
[#5263]: https://github.com/map-jr/map-jr-gl/pull/5263
[#5269]: https://github.com/map-jr/map-jr-gl/pull/5269
[#5275]: https://github.com/map-jr/map-jr-gl/pull/5275
[#5276]: https://github.com/map-jr/map-jr-gl/pull/5276
[#5277]: https://github.com/map-jr/map-jr-gl/pull/5277
[#5280]: https://github.com/map-jr/map-jr-gl/pull/5280
[#5281]: https://github.com/map-jr/map-jr-gl/pull/5281
[#5282]: https://github.com/map-jr/map-jr-gl/pull/5282
[#5284]: https://github.com/map-jr/map-jr-gl/pull/5284
[#5287]: https://github.com/map-jr/map-jr-gl/pull/5287

## 0.16.0 (2026-12-21)

This entry covers the changes after 0.15.0 (the tag `v0.15.0`).

### Breaking changes

- Both entries: `queryFeatures` at a point or a position has the default `radius` 0, where it was 3. A fill is found
  only when the place is inside it, a line within half of its width and a circle within its radius and its stroke, as
  in MapLibre GL JS. In `@map-jr/map-jr-gl`, `state.hover`, the cursor of `interactiveLayers` and the features of
  `onClick` use this query, so a pointer near the edge of a feature no longer finds it. Pass `{radius: 3}` to
  `queryFeatures` for the earlier margin; `state.hover` has no option for it. `querySource` keeps the default 3, and
  `queryRenderedFeatures` of the compat entry does not change ([#4763]).
- Both entries: a map with `bounds` whose container has a first view of the server (the `ssr` prop, the React
  `firstView` prop, or markup with `data-map-jr-ssr`) starts at the center and the zoom of the first view, where it
  fitted `bounds` to the element. On an element of another shape than the render, the map shows what the first view
  shows, so the hand-off does not move it, and an element narrower than the render crops part of the bounds. When
  the size of the element changes after the hand-off and the map has not moved, it fits `bounds` again. To show all
  of the bounds, render the first view at the shape of the element ([#4868]).
- Both entries: on the first load, the final `sourcedata` and `data` events of each source fire before `load`, as in
  MapLibre GL JS, where they fired after it. A `sourcedata` listener that a `load` listener adds no longer gets that
  first final event, and during those events `loaded()` and `state.loaded` are still `false`. Read
  `state.sources[id].loaded` or `map.isSourceLoaded(id)` instead ([#4800]).
- Both entries, styles: an array of three or four numbers that a color property reads from the data is a color from 0
  to 255, as `to-color` reads it, and any other array gives the default of the property. An array from 0 to 1 drew
  before. A legacy function of a property that the style specification does not mark as interpolated (the
  `*-sort-key` properties, `line-dasharray`, `fill-extrusion-rounded-corner-distance` and
  `fill-extrusion-roof-direction`) steps between its stops, where it interpolated. Write colors in the data from 0 to
  255 or as strings ([#4816]).
- `@map-jr/map-jr-gl`, TypeScript: the type of `interactiveLayers` is `InteractiveLayer[]` (a layer id or
  `{layer, draggable}`), where it was `string[]`. Code that reads the field of a description as `string[]` no longer
  compiles. Every value that was valid stays valid; read an entry with `typeof l === 'string' ? l : l.layer`
  ([#4890]).
- `@map-jr/map-jr-gl/server`: `renderToImage` rejects with E4261 when `quality` is not a number from 0 to 100, where
  it passed the value on. It rounds `quality`, and the width and the height of the image in device pixels, to whole
  numbers ([#4898]).
- Both entries, main renderer: with `antialias: true` (`canvasContextAttributes: {antialias: true}` in the compat
  entry), the canvas keeps its last frame, so a read of the canvas outside a `render` listener gives that frame and
  not an empty image ([#4962]).
- `@map-jr/map-jr-gl/maplibre-compat`: while a layer `mousedown` listener of a vector layer waits for its features,
  the drag of the press waits too, for up to 300 ms (usually the time of one query of the engine). Without that wait
  the listener was not called for a press that came before the pointer had rested ([#4879]).
- Vue (`hover`), React (`onHover`) and `<map-jr>` (`map-hover`): the event fires at each move of the pointer over
  features of `interactiveLayers`, with the new `point` and `lngLat`, and once with `features: []` when the pointer
  leaves them. It fired only when the features changed, so a popup at its `lngLat` did not follow the pointer. Code
  that does expensive work in the listener can compare `features` with those of the last event ([#5011]).
- `@map-jr/map-jr-gl`: the background of a popup has the opacity 0.85 in light mode and 0.8 in dark mode, where it was
  0.65 in light mode and opaque in dark mode, and `--map-control-opacity` no longer changes it. Set the new variable
  `--map-popup-opacity` for another opacity of the popup ([#5013]).

### New

- `@map-jr/map-jr-gl`: the field `plugins` of the description runs plugins for MapLibre GL JS, such as deck.gl,
  mapbox-gl-draw and terra-draw, on a map of the main API. Each item comes from `plugin()` of
  `@map-jr/map-jr-gl/maplibre-compat`. Vue, React, Svelte and `<map-jr>` pass it on ([#4951]). See
  [`plugins`](docs/reference/description.md#plugins) and [Use a plugin](docs/examples/plugins.md).
- `@map-jr/map-jr-gl`: an entry of `interactiveLayers` can be `{layer, draggable: true}`, and `onFeatureDrag` receives
  the drag of a feature of that layer (`start`, `move` at most once a frame, and `end`) without a pan of the map. A
  drag that moved sends at least one `move` before `end` ([#4890], [#4989]). The `mousedown` and `touchstart`
  events have `features`, the features of `interactiveLayers` under the press, and `preventDefault()` there keeps the
  map from panning ([#4886]). See [`onFeatureDrag`](docs/reference/description.md#onfeaturedrag) and
  [Drag a feature](docs/examples/drag-feature.md).
- `@map-jr/map-jr-gl`: `state.sources[id].loaded` says whether the tiles of a source for the view have loaded, and
  `watchSource` calls its listener again when it changes, so an empty result can be told from tiles that are still
  loading ([#4760]). See [`SourceState`](docs/reference/state.md#sourcestate).
- `@map-jr/map-jr-gl`: `map.queryElevation()` takes a GeoJSON `LineString` and resolves to its elevation profile, and
  a list of positions resolves to a list of heights, as the standalone `queryElevation` does ([#4913]). The standalone
  function reads a sample whose tile is missing from the nearest tile of a lower zoom and gives the zoom of each sample
  in `zooms` ([#4884]). Its errors for too many tiles carry `needed`, `zoom`, `maxTiles` and `fitZoom` ([#4881]). See
  [Elevation profile of a route](docs/reference/map.md#elevation-profile-of-a-route).
- Vue, React, Svelte and `<map-jr>`: with `startOnVisible` (the attribute `start-on-visible`), the map starts, and in
  Vue its code loads, when its element comes into the viewport ([#4864]).
- Both entries: `preload: true` on a `vector`, `raster`, `raster-dem` or `geojson` source loads the tiles of the view
  while no visible layer draws from the source, so that a layer shown later draws at once. `load` and `idle` do not
  wait for these tiles ([#4867]).
- Both entries: `line-dasharray` draws up to 16 values, where it drew the first four. The development build of the
  main API warns for a longer pattern (E4420) ([#4858]).
- `@map-jr/map-jr-gl/maplibre-compat`: the entry exports the handler classes (`DragPanHandler` and the others),
  `Style`, `MapMouseEvent`, `MapTouchEvent`, `MapWheelEvent` and `addSourceType`, for `instanceof` and for packages that
  re-export them. `setWorkerUrl` ignores a `blob:` URL with a warning. With these, `@maptiler/sdk` 5.0.0 loads and
  draws a map with a local style ([#4247]).
- `@map-jr/map-jr-gl/maplibre-compat`: with 3D terrain, `prerender` of a custom layer receives
  `renderTerrainHeightMap`, which draws the heights of the ground tiles of the frame into a texture ([#4246]).
- The development build warns when `projection` is a string such as `'globe'` (E4171; write `{type: 'globe'}`), and
  when `update()` gives a source a type that its layers do not fit (E3830) ([#4814], [#4785]).

### Fixed

- Both entries, 3D terrain: the center, the mesh and the labels read the elevation tiles of the level that MapLibre GL
  JS reads, also with 512-pixel elevation tiles ([#4854], [#4859], [#4848]). A label behind a ridge keeps its room
  and fades as in MapLibre GL JS, and the line of sight finds a narrow ridge ([#4842], [#4847]).
  `queryTerrainElevation` of the compat entry reads the level that is drawn at the point ([#4887]). On a dense screen
  the ground pictures grow between whole zooms, so the edges of fills and lines are smoother ([#4893]).
- `@map-jr/map-jr-gl`: on a map with rounded corners, the blur behind a popup no longer shows as a band beside its tip
  in Chromium ([#5012]).
- Both entries, WebKit on Windows: 3D terrain, hillshade, color-relief and contours draw their heights. A tile worker
  without `OffscreenCanvas` loads `map-jr-gl-worker-webp.js`, which decodes PNG and lossless WebP ([#4992]).
- Both entries, WebKit on Linux: text that the canvas draws is no longer faint or missing ([#4990]).
- Both entries, text and labels: a line label of a script that the browser shapes (Arabic, Hebrew, Indic scripts)
  bends between its words along a curved line ([#4822]). Mixed right-to-left text takes the order of the screen:
  bidirectional classes follow Unicode, and brackets, marks, RLM and letters outside the BMP are handled ([#4834],
  [#4832], [#4830], [#4840]). Hebrew in vertical text is one upright glyph for each letter ([#4851]). CJK line labels
  in a column take the length of the column for their anchors ([#4769], [#4794], [#4797]). Line labels with
  `text-offset` near a corner are placed and turned upright as in MapLibre GL JS ([#4789]). The advance of a glyph
  that the canvas draws is measured without hinting, so a label does not move by half a pixel ([#4917]).
- Both entries, the glyph atlas: in a view whose text does not fit, the first visit fills the atlas once, new text at
  the same camera is placed, and a later visit fills it again ([#4906], [#4908], [#4957]). An atlas without glyph
  files keeps no buffer of up to 4 MB ([#4861]).
- Both entries, the globe: line labels near the corners of their lines, text along a line on the screen and images in
  text along a line are placed as in MapLibre GL JS ([#4798], [#4808], [#4806]). The background no longer leaves holes
  on the edges of its tiles ([#4969]).
- Both entries, drawing: a line with `line-gradient` and a constant `line-pattern` draws the pattern ([#4966]). A fill
  is drawn over the icons of an earlier symbol layer when a later layer has labels ([#4818]). A filtered icon is
  drawn where it falls at rest, and an image in text reads single texels or stays inside its rectangle of the sprite
  sheet as in MapLibre GL JS ([#4903], [#4841], [#4828]).
- Both entries, gestures and the camera: a press before the first frame starts a drag ([#4919]). On the worker
  renderer, an ease starts at the time of the call, and a late report of an ease that a second `easeTo()` ended starts
  no zoom ([#4788], [#4792]). `follow` with `fly` reaches a point that arrives during the flight without a jump at the
  end ([#4902]).
- Both entries, queries: a query at a point finds a `heatmap` feature within `heatmap-radius` ([#4784]). In
  `@map-jr/map-jr-gl`, `state.hover` changes between two touching features without an id ([#4793]).
- `@map-jr/map-jr-gl`: `update()` replaces a changed source of `sources` in place, so its layers stay and no new style
  loads ([#4766]). The paint loops of `animations` pause while the page is hidden ([#4914]).
- Both entries, the choice of the renderer: a page without `OffscreenCanvas` starts the main renderer at once, with
  no E798 and no second load of the style ([#4949]). A worker map is no longer moved to the main thread while it
  waits for its WebGL context, for the link of a shader, or for the elevation tile of its first frame, and a busy
  worker that answers late takes back the mark that sent the next maps of the page to the main thread ([#4866],
  [#4952], [#4846], [#4948]). In Firefox, a worker map waits for the GPU before its next frame, so a new map of the
  page gets its context ([#4973]). A fallback to the main thread starts at the current size of the container
  ([#4803]).
- `@map-jr/map-jr-gl/maplibre-compat`: layer listeners of `mousedown`, `mouseup`, `dblclick`, `contextmenu`,
  `touchstart` and `touchend` are called with their features ([#4876]). A wheel zoom on the main renderer with
  `setTransformCameraUpdate` no longer adds the change again in each frame ([#4901]). `Popup.addClassName()` and
  `removeClassName()` return the popup ([#4814]). A popup with `trackPointer()` has the track-pointer classes of
  MapLibre GL JS ([#4827]). The links of the attribution are underlined only on hover ([#4945]).
- `@map-jr/map-jr-gl/server`: text along a line draws no placeholder of an image, glyphs along a line on the globe
  follow the ground, a CJK line label in a column draws the vertical form of its punctuation, and with 3D terrain the
  center reads the level that the map reads ([#4885], [#4813], [#4768], [#4872]).
- `@map-jr/map-jr-gl/nuxt`: `LazyMapJr` next to `MapOverlay` or `MapImage` builds without the warning
  `INEFFECTIVE_DYNAMIC_IMPORT` ([#4865]).
- `@map-jr/map-jr-gl/controls`: `styles()` leaves a source without `url` as it is, so the development build no longer
  reports E3830 for it ([#4826]).
- Both entries, speed and size: the engine on the main thread no longer loads the code of GeoJSON up front (5.1 KB),
  and a globe map on the worker renderer loads no engine file on the page ([#4838], [#4845]). A layer with a pattern
  for each feature is one batch for each tile ([#4916]). The distance field of a canvas glyph takes less time
  ([#4878]), and a map with `antialias` takes less time on the GPU in each frame ([#4962]).


[#4246]: https://github.com/map-jr/map-jr-gl/pull/4246
[#4247]: https://github.com/map-jr/map-jr-gl/pull/4247
[#4760]: https://github.com/map-jr/map-jr-gl/pull/4760
[#4763]: https://github.com/map-jr/map-jr-gl/pull/4763
[#4766]: https://github.com/map-jr/map-jr-gl/pull/4766
[#4768]: https://github.com/map-jr/map-jr-gl/pull/4768
[#4769]: https://github.com/map-jr/map-jr-gl/pull/4769
[#4784]: https://github.com/map-jr/map-jr-gl/pull/4784
[#4785]: https://github.com/map-jr/map-jr-gl/pull/4785
[#4788]: https://github.com/map-jr/map-jr-gl/pull/4788
[#4789]: https://github.com/map-jr/map-jr-gl/pull/4789
[#4792]: https://github.com/map-jr/map-jr-gl/pull/4792
[#4793]: https://github.com/map-jr/map-jr-gl/pull/4793
[#4794]: https://github.com/map-jr/map-jr-gl/pull/4794
[#4797]: https://github.com/map-jr/map-jr-gl/pull/4797
[#4798]: https://github.com/map-jr/map-jr-gl/pull/4798
[#4800]: https://github.com/map-jr/map-jr-gl/pull/4800
[#4803]: https://github.com/map-jr/map-jr-gl/pull/4803
[#4806]: https://github.com/map-jr/map-jr-gl/pull/4806
[#4808]: https://github.com/map-jr/map-jr-gl/pull/4808
[#4813]: https://github.com/map-jr/map-jr-gl/pull/4813
[#4814]: https://github.com/map-jr/map-jr-gl/pull/4814
[#4816]: https://github.com/map-jr/map-jr-gl/pull/4816
[#4818]: https://github.com/map-jr/map-jr-gl/pull/4818
[#4822]: https://github.com/map-jr/map-jr-gl/pull/4822
[#4826]: https://github.com/map-jr/map-jr-gl/pull/4826
[#4827]: https://github.com/map-jr/map-jr-gl/pull/4827
[#4828]: https://github.com/map-jr/map-jr-gl/pull/4828
[#4830]: https://github.com/map-jr/map-jr-gl/pull/4830
[#4832]: https://github.com/map-jr/map-jr-gl/pull/4832
[#4834]: https://github.com/map-jr/map-jr-gl/pull/4834
[#4838]: https://github.com/map-jr/map-jr-gl/pull/4838
[#4840]: https://github.com/map-jr/map-jr-gl/pull/4840
[#4841]: https://github.com/map-jr/map-jr-gl/pull/4841
[#4842]: https://github.com/map-jr/map-jr-gl/pull/4842
[#4845]: https://github.com/map-jr/map-jr-gl/pull/4845
[#4846]: https://github.com/map-jr/map-jr-gl/pull/4846
[#4847]: https://github.com/map-jr/map-jr-gl/pull/4847
[#4848]: https://github.com/map-jr/map-jr-gl/pull/4848
[#4851]: https://github.com/map-jr/map-jr-gl/pull/4851
[#4854]: https://github.com/map-jr/map-jr-gl/pull/4854
[#4858]: https://github.com/map-jr/map-jr-gl/pull/4858
[#4859]: https://github.com/map-jr/map-jr-gl/pull/4859
[#4861]: https://github.com/map-jr/map-jr-gl/pull/4861
[#4864]: https://github.com/map-jr/map-jr-gl/pull/4864
[#4865]: https://github.com/map-jr/map-jr-gl/pull/4865
[#4866]: https://github.com/map-jr/map-jr-gl/pull/4866
[#4867]: https://github.com/map-jr/map-jr-gl/pull/4867
[#4868]: https://github.com/map-jr/map-jr-gl/pull/4868
[#4872]: https://github.com/map-jr/map-jr-gl/pull/4872
[#4876]: https://github.com/map-jr/map-jr-gl/pull/4876
[#4878]: https://github.com/map-jr/map-jr-gl/pull/4878
[#4879]: https://github.com/map-jr/map-jr-gl/pull/4879
[#4881]: https://github.com/map-jr/map-jr-gl/pull/4881
[#4884]: https://github.com/map-jr/map-jr-gl/pull/4884
[#4885]: https://github.com/map-jr/map-jr-gl/pull/4885
[#4886]: https://github.com/map-jr/map-jr-gl/pull/4886
[#4887]: https://github.com/map-jr/map-jr-gl/pull/4887
[#4890]: https://github.com/map-jr/map-jr-gl/pull/4890
[#4893]: https://github.com/map-jr/map-jr-gl/pull/4893
[#4898]: https://github.com/map-jr/map-jr-gl/pull/4898
[#4901]: https://github.com/map-jr/map-jr-gl/pull/4901
[#4902]: https://github.com/map-jr/map-jr-gl/pull/4902
[#4903]: https://github.com/map-jr/map-jr-gl/pull/4903
[#4906]: https://github.com/map-jr/map-jr-gl/pull/4906
[#4908]: https://github.com/map-jr/map-jr-gl/pull/4908
[#4913]: https://github.com/map-jr/map-jr-gl/pull/4913
[#4914]: https://github.com/map-jr/map-jr-gl/pull/4914
[#4916]: https://github.com/map-jr/map-jr-gl/pull/4916
[#4917]: https://github.com/map-jr/map-jr-gl/pull/4917
[#4919]: https://github.com/map-jr/map-jr-gl/pull/4919
[#4945]: https://github.com/map-jr/map-jr-gl/pull/4945
[#4948]: https://github.com/map-jr/map-jr-gl/pull/4948
[#4949]: https://github.com/map-jr/map-jr-gl/pull/4949
[#4951]: https://github.com/map-jr/map-jr-gl/pull/4951
[#4952]: https://github.com/map-jr/map-jr-gl/pull/4952
[#4957]: https://github.com/map-jr/map-jr-gl/pull/4957
[#4962]: https://github.com/map-jr/map-jr-gl/pull/4962
[#4966]: https://github.com/map-jr/map-jr-gl/pull/4966
[#4969]: https://github.com/map-jr/map-jr-gl/pull/4969
[#4973]: https://github.com/map-jr/map-jr-gl/pull/4973
[#4989]: https://github.com/map-jr/map-jr-gl/pull/4989
[#4990]: https://github.com/map-jr/map-jr-gl/pull/4990
[#4992]: https://github.com/map-jr/map-jr-gl/pull/4992
[#5011]: https://github.com/map-jr/map-jr-gl/pull/5011
[#5012]: https://github.com/map-jr/map-jr-gl/pull/5012
[#5013]: https://github.com/map-jr/map-jr-gl/pull/5013

## 0.15.0 (2026-12-16)

This entry covers the changes after 0.14.0 (the tag `v0.14.0`).

### Breaking changes

- `@map-jr/map-jr-gl`: the elements of a map no longer have the `maplibregl-*` class names, only the `map-jr-*` names.
  CSS, plugins and tests that select `.maplibregl-*` in a map of the main API (for example `.maplibregl-ctrl-group`)
  stop matching, and no message says so. Select the `map-jr-*` name instead. A page that also loads the CSS of MapLibre
  GL JS no longer changes the look of the map. `@map-jr/map-jr-gl/maplibre-compat` keeps both names ([#4510]).
- `@map-jr/map-jr-gl/server`: the key of the style for the first view is `map-jr:first-view`, in the `metadata` of a
  layer and of the root of the style. The render ignores `map-jr:ssr` with no message. Rename the key in your styles;
  the styles of `https://styles.map-jr.org/1/` have the new key ([#4591]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` and `renderToImage` draw the style as the map draws it, and no longer apply
  `map-jr:first-view` of the style or its `simplify` and `minSize`. To get the lighter render, pass `firstView: true`,
  or an object such as `firstView: {precision: 2}`. `renderFirstView`, `renderElement` and the `ssr` prop apply the key
  as before ([#4591]).
- `@map-jr/map-jr-gl/nuxt`: `<MapJrImage>` draws all the layers of the style. Add the prop `first-view` for the lighter
  image of the first view. An image without `first-view` keeps its hash but is now the full style, so a cache or a
  prerendered output from an earlier version keeps the lighter image until it is cleared ([#4591]).
- `@map-jr/map-jr-gl/controls`: the option `preview.ssr` of `styles()` is now `preview.firstView`. Rename it in your
  code ([#4591]).
- `@map-jr/map-jr-gl/server`: the type `SSROverrides` (the values of `overrides`) is now `FirstViewOverrides`. Rename it
  in your imports ([#4591]).
- `@map-jr/map-jr-gl`: `fly.preload` of `moveTo` and `fitBounds` is removed, and TypeScript rejects it. At run time it
  has no effect, and no message says so. Write `moveTo({fly: true, preload: 2000})`: `preload` is now an option of every
  move. `preload: true` waits up to 1000 ms, where `fly.preload: true` waited 2000 ms. A flight with `preload` also
  waits for the tiles of its end view, and a move that ends a running move or gesture does not wait. The type
  `MoveFlyOptions` is no longer exported; `fly` takes `FlyOptions`. The development warning E3936 is now E4114
  ([#4244]).
- Both entries: the attribution shows the credits from the shortest to the longest and leaves out a credit that a longer
  one contains, as MapLibre GL JS does. `customAttribution` no longer comes after the credits of the sources ([#4619]).
- `@map-jr/map-jr-gl/maplibre-compat`: without the option `attributionControl`, the attribution is compact at every
  width and open at the start, as in MapLibre GL JS. Pass `attributionControl: {}` for the earlier rule, which is
  compact only on a map 640 CSS pixels wide or narrower ([#4581]).
- `@map-jr/map-jr-gl/maplibre-compat`: `Popup.getBox()` is removed, because MapLibre GL JS has no such method, and a
  call now throws a `TypeError`. Read the size of `popup.getElement()` instead ([#4692]).
- `@map-jr/map-jr-gl/maplibre-compat`: `updateData` of a GeoJSON source rejects with E4263, and changes nothing, when a
  feature in `add` has no `id` (or no property that `promoteId` names). It removed every feature without an id before.
  Give each added feature an `id` ([#4610]).
- `@map-jr/map-jr-gl`, `live` sources: a Point whose coordinates are not two finite numbers is left out with E14603, and
  a `trail` with an entry that is not a finite position is left out with E24587. Numeric strings such as `'2'` and
  `null` were drawn before. Send numbers ([#4626]).

### New

- Both entries: `map.preload(view)` requests the tiles of a view before the camera goes there, and the option `preload`
  of a move (`moveTo` and `fitBounds` in `@map-jr/map-jr-gl`; `jumpTo`, `easeTo`, `flyTo`, `fitBounds` and
  `fitScreenCoordinates` in the compat entry) waits at its start for the tiles of its end view ([#4244]). See
  [`preload`](docs/reference/map.md#preload).
- `@map-jr/map-jr-gl`: `follow` takes the options of `moveTo` other than `center` and `bounds`. With `duration` or
  `fly`, the camera moves to a moving point and aims at it in each frame, so it arrives without a jump ([#4605]). A
  pinch near the point, the zoom buttons, the compass, the keys `+` and `-` and a double click keep the follow and zoom
  or turn around the point ([#4701], [#4702]). A point of a source with `heightMode` is followed at its height
  ([#4712]).
- Both entries: the option `heightMode` of a GeoJSON source (`"ground"` or `"absolute"`) draws `line` and `circle`
  layers at the height of the third coordinate, in meters. A live trail of such a source stands at its height too
  ([#4695]). See [Draw a flight track in the air](docs/examples/flight-track.md).
- `@map-jr/map-jr-gl`: a new point of a `live` source can bring its past positions in the feature member `trail`, so its
  trail does not start empty ([#4614]). A live trail is draped on 3D terrain, also with `line-translate` ([#4493],
  [#4641]).
- `@map-jr/map-jr-gl/server`: the first view writes the closed button of `styles()` in its corner ([#4629]).
- The style specification is 27.3.0. The development build warns once for each `fill-extrusion-ambient-occlusion-*`
  property and for `light.shadow-intensity`, which the map accepts and does not draw ([#4530]).
- Both entries: on a phone, the default of `tileWorkers` is 1, where it was the number of CPU cores less 2, from 1 to 4.
  Other devices keep the earlier default, and `tileWorkers` in the options of the map or in `configure` still sets the
  number ([#4655]).

### Fixed

- Both entries, text and labels: line labels test `text-max-angle` once, on the unrounded line, so labels on a curving
  line are placed where MapLibre GL JS places them ([#4502]). A one-glyph line label does not turn back and forth while
  the map turns ([#4516]). The line labels of an over-zoomed tile are joined and placed square by square ([#4627]), a
  line label that no longer fits its line is hidden until it fits again ([#4699]), and text on the ground with
  `text-offset` is spaced along the moved line ([#4714]), as in MapLibre GL JS. Local glyphs are drawn at 48 px
  ([#4000]), and the edge of text on the ground widens with the distance of its anchor ([#4584]). Mobile GPUs no longer
  draw gray rectangles around text ([#4616]).
- Both entries: in a line label that stands in a column, CJK punctuation takes its vertical form, as in MapLibre GL JS.
  Such a label waits for the on-demand part of vertical text on its first use ([#4730]).
- Both entries, labels on a tilted map or the globe: text and icons with `text-translate` or `icon-translate` take the
  perspective of the translated anchor ([#4536], [#4652], [#4684]). The collision box of point text and the shift of a
  `text-variable-anchor` label on the ground have the sizes of MapLibre GL JS ([#4526], [#4569]). Collision boxes are
  cut to whole tile units, and GeoJSON points keep halves of a unit ([#4636], [#4681], [#4662]).
- `@map-jr/map-jr-gl/maplibre-compat`, `showCollisionBoxes`: placed boxes have the color of MapLibre GL JS ([#4611]),
  the icon of a label whose text a collision hid has its red box ([#4553]), and the boxes are drawn in the order of
  MapLibre GL JS ([#4644]).
- Both entries, worker renderer: a page with a slow `render` listener gets each frame at the camera that `render`
  reports, and the map draws at the pace of that listener, as on the main thread ([#4479], [#4518]). The first `idle` is
  not lost when the page moves the camera in each frame ([#4562]). The worker stops its frame reports when the last
  `render` listener goes ([#4620]). A click while the map moves to the main thread, or restarts after a lost WebGL
  context, reaches the map ([#4720], [#4733]). A followed live point is not behind after a move to the main thread
  ([#4548], [#4524]).
- Both entries: the worker file refuses a part file (`map-jr-gl-worker-*.js`) of another version with E31846, where it
  ran it. Serve all the files of `dist/` from the same version ([#4703]).
- `@map-jr/map-jr-gl`, `live` sources and `follow`: icons and text no longer step by a pixel against the map during a
  follow ([#4567]), the camera and the point are placed at one time in each frame ([#4540]), and a follow that starts at
  the point keeps the camera at rest ([#4650]). An SVG template draws in the icons of a live source ([#4593]). A long
  `trail` is cut to `live.trail.positions` before it reaches the worker ([#4631]).
- `@map-jr/map-jr-gl`: after `moveTo()` without a duration, `idle` of the state is `false` from the call until the next
  `idle` of the map ([#4547]). `toBlob()` and `queryFeatures()` after `destroy()` before the load reject (E10044,
  E10022), where they never settled ([#4610]). The camera is reported after each ease, also when it ends where it
  started ([#4637]).
- Both entries: a position at a pole projects to a finite point, and a latitude past 90° is placed at the pole
  ([#4521]). With 3D terrain, a ground tile gets a picture of 2048 pixels where MapLibre GL JS draws the same tile at
  2048 pixels ([#4568]).
- Both entries: on a pitched Mercator map, the `background` layer leaves the area beyond the top and bottom edge of the
  world transparent, as MapLibre GL JS does, where it filled the whole view. With `renderWorldCopies: false`, the same
  holds past the antimeridian. Give the container a CSS background color to fill that area ([#4580]).
- `@map-jr/map-jr-gl/maplibre-compat`: `getCanvas().clientWidth` and `clientHeight` are the size of the container
  ([#4693]). `getMaxBounds()` returns a `LngLatBounds` and `cameraForBounds().center` is a `LngLat` ([#4610]). The
  attribution has 12px text and an icon on its button, as in MapLibre GL JS ([#4630]).
- `@map-jr/map-jr-gl/server`: a character that a face of `font-faces` covers requests no glyph file ([#4520]).
- Both entries, speed: line labels are shaped in slices while the map moves ([#4534]), and the labels of a tile are read
  faster ([#4546], [#4575]). A full glyph atlas keeps its glyphs while the camera moves ([#4542]), and the map draws
  only the glyphs that a placement keeps ([#4557], [#4651]). Canvas text measurements are reused ([#4648]), the distance
  field of a canvas glyph takes two passes ([#4596]), and the fallback fonts of the scripts are looked up at `idle`
  ([#4560]). Images loaded from a string are drawn within a budget of time per frame ([#4566]). Live trails are built
  within a budget and only in the view ([#4595], [#4606]). The pitched tile cover ([#4623]) and the layers between
  labels ([#4643]) take less time in each frame. The worker renderer draws a frame at once when the page answers fast
  ([#4659], [#4682]). A change of the build takes 1.1 KB off the download of a map ([#4688]).


[#4000]: https://github.com/map-jr/map-jr-gl/pull/4000
[#4244]: https://github.com/map-jr/map-jr-gl/pull/4244
[#4479]: https://github.com/map-jr/map-jr-gl/pull/4479
[#4493]: https://github.com/map-jr/map-jr-gl/pull/4493
[#4502]: https://github.com/map-jr/map-jr-gl/pull/4502
[#4510]: https://github.com/map-jr/map-jr-gl/pull/4510
[#4516]: https://github.com/map-jr/map-jr-gl/pull/4516
[#4518]: https://github.com/map-jr/map-jr-gl/pull/4518
[#4520]: https://github.com/map-jr/map-jr-gl/pull/4520
[#4521]: https://github.com/map-jr/map-jr-gl/pull/4521
[#4524]: https://github.com/map-jr/map-jr-gl/pull/4524
[#4526]: https://github.com/map-jr/map-jr-gl/pull/4526
[#4530]: https://github.com/map-jr/map-jr-gl/pull/4530
[#4534]: https://github.com/map-jr/map-jr-gl/pull/4534
[#4536]: https://github.com/map-jr/map-jr-gl/pull/4536
[#4540]: https://github.com/map-jr/map-jr-gl/pull/4540
[#4542]: https://github.com/map-jr/map-jr-gl/pull/4542
[#4546]: https://github.com/map-jr/map-jr-gl/pull/4546
[#4547]: https://github.com/map-jr/map-jr-gl/pull/4547
[#4548]: https://github.com/map-jr/map-jr-gl/pull/4548
[#4553]: https://github.com/map-jr/map-jr-gl/pull/4553
[#4557]: https://github.com/map-jr/map-jr-gl/pull/4557
[#4560]: https://github.com/map-jr/map-jr-gl/pull/4560
[#4562]: https://github.com/map-jr/map-jr-gl/pull/4562
[#4566]: https://github.com/map-jr/map-jr-gl/pull/4566
[#4567]: https://github.com/map-jr/map-jr-gl/pull/4567
[#4568]: https://github.com/map-jr/map-jr-gl/pull/4568
[#4569]: https://github.com/map-jr/map-jr-gl/pull/4569
[#4575]: https://github.com/map-jr/map-jr-gl/pull/4575
[#4580]: https://github.com/map-jr/map-jr-gl/pull/4580
[#4581]: https://github.com/map-jr/map-jr-gl/pull/4581
[#4584]: https://github.com/map-jr/map-jr-gl/pull/4584
[#4591]: https://github.com/map-jr/map-jr-gl/pull/4591
[#4593]: https://github.com/map-jr/map-jr-gl/pull/4593
[#4595]: https://github.com/map-jr/map-jr-gl/pull/4595
[#4596]: https://github.com/map-jr/map-jr-gl/pull/4596
[#4605]: https://github.com/map-jr/map-jr-gl/pull/4605
[#4606]: https://github.com/map-jr/map-jr-gl/pull/4606
[#4610]: https://github.com/map-jr/map-jr-gl/pull/4610
[#4611]: https://github.com/map-jr/map-jr-gl/pull/4611
[#4614]: https://github.com/map-jr/map-jr-gl/pull/4614
[#4616]: https://github.com/map-jr/map-jr-gl/pull/4616
[#4619]: https://github.com/map-jr/map-jr-gl/pull/4619
[#4620]: https://github.com/map-jr/map-jr-gl/pull/4620
[#4623]: https://github.com/map-jr/map-jr-gl/pull/4623
[#4626]: https://github.com/map-jr/map-jr-gl/pull/4626
[#4627]: https://github.com/map-jr/map-jr-gl/pull/4627
[#4629]: https://github.com/map-jr/map-jr-gl/pull/4629
[#4630]: https://github.com/map-jr/map-jr-gl/pull/4630
[#4631]: https://github.com/map-jr/map-jr-gl/pull/4631
[#4636]: https://github.com/map-jr/map-jr-gl/pull/4636
[#4637]: https://github.com/map-jr/map-jr-gl/pull/4637
[#4641]: https://github.com/map-jr/map-jr-gl/pull/4641
[#4643]: https://github.com/map-jr/map-jr-gl/pull/4643
[#4644]: https://github.com/map-jr/map-jr-gl/pull/4644
[#4648]: https://github.com/map-jr/map-jr-gl/pull/4648
[#4650]: https://github.com/map-jr/map-jr-gl/pull/4650
[#4651]: https://github.com/map-jr/map-jr-gl/pull/4651
[#4652]: https://github.com/map-jr/map-jr-gl/pull/4652
[#4655]: https://github.com/map-jr/map-jr-gl/pull/4655
[#4659]: https://github.com/map-jr/map-jr-gl/pull/4659
[#4662]: https://github.com/map-jr/map-jr-gl/pull/4662
[#4681]: https://github.com/map-jr/map-jr-gl/pull/4681
[#4682]: https://github.com/map-jr/map-jr-gl/pull/4682
[#4684]: https://github.com/map-jr/map-jr-gl/pull/4684
[#4688]: https://github.com/map-jr/map-jr-gl/pull/4688
[#4692]: https://github.com/map-jr/map-jr-gl/pull/4692
[#4693]: https://github.com/map-jr/map-jr-gl/pull/4693
[#4695]: https://github.com/map-jr/map-jr-gl/pull/4695
[#4699]: https://github.com/map-jr/map-jr-gl/pull/4699
[#4701]: https://github.com/map-jr/map-jr-gl/pull/4701
[#4702]: https://github.com/map-jr/map-jr-gl/pull/4702
[#4703]: https://github.com/map-jr/map-jr-gl/pull/4703
[#4712]: https://github.com/map-jr/map-jr-gl/pull/4712
[#4714]: https://github.com/map-jr/map-jr-gl/pull/4714
[#4720]: https://github.com/map-jr/map-jr-gl/pull/4720
[#4730]: https://github.com/map-jr/map-jr-gl/pull/4730
[#4733]: https://github.com/map-jr/map-jr-gl/pull/4733

## 0.14.0 (2026-12-13)

This entry covers the changes after 0.13.0 (the tag `v0.13.0`).

### Breaking changes

- `@map-jr/map-jr-gl` and `@map-jr/map-jr-gl/server`: a `vector` source is sparse by default. Where the server answers a tile with HTTP 404, the map
  draws the nearest ancestor tile in its place, where it drew nothing, so a page can see features at a coarser level
  there. The map requests the ancestors one zoom level at a time until one answers, so a server that answers 404 for
  empty tiles gets more tile requests. To keep the earlier behavior, set `sparse: false` on the source in the style, in
  `sources` or in its TileJSON. A tile that answers 204 still draws nothing, and `@map-jr/map-jr-gl/maplibre-compat`
  keeps `false` as the default, as MapLibre GL JS does ([#4317]).
- Both entries: a key of a source with a `url` whose value is `undefined` in the style or in `sources` no longer hides
  the value of the TileJSON, so the TileJSON gives it, as for a key that is missing ([#4317]).
- `@map-jr/map-jr-gl`: the map draws a faint grid where it has no tile to draw yet (the new description field
  `loadingGrid`, default `true`). Pass `loadingGrid: false` for the earlier look. The compat entry keeps the grid off
  unless `loadingGrid` of `new Map` or `setLoadingGrid` turns it on ([#3965], [#4303]).
- Both entries: a drag with Ctrl and the right mouse button only tilts the map, as in MapLibre GL JS, where it also
  turned it. The right button alone still turns and tilts the map. In the compat entry, `rollEnabled: true` makes that
  drag roll the map ([#3894], [#3881]).
- Both entries, queries: a polygon of a vector tile with several outer rings is a `MultiPolygon` in `geometry`, where
  it was a `Polygon`; read both types ([#4455]). A circle layer finds lines and polygons only at their vertices, and a
  fill layer finds no point, as in MapLibre GL JS ([#4275]).
- Both entries, GeoJSON clusters: `clusterLeaves` with `limit: 0` and `getClusterLeaves(id, 0)` return 10 points, where
  they returned all; pass `limit: Infinity` for all. A `MultiPoint` of a clustered source joins the clusters ([#4279]).
- `@map-jr/map-jr-gl/maplibre-compat`: `new LngLat` throws for a longitude or latitude that is not a number and for a
  latitude outside -90 to 90 (E4264, E14264), and `wrap()` of -180 gives 180, as in MapLibre GL JS. Check the values
  before you build a `LngLat` from input ([#4289]).
- `@map-jr/map-jr-gl/maplibre-compat`, markers and popups now follow MapLibre GL JS:
  - The default pin has the anchor `center` and the offset `[0, -14]`, so its tip is 6.5 pixels below the position.
    Pass `anchor: 'bottom', offset: [0, 0]` for the earlier place ([#4320]). A popup of `setPopup` without an offset
    takes the offsets of MapLibre GL JS and sits higher ([#4315]).
  - A marker behind 3D terrain is drawn at `opacityWhenCovered` (default 0.2) ([#4245]).
  - `Popup.getMaxWidth()` returns `undefined` before `addTo` and after `remove()`, a popup adds no element to the page
    until it has a position and content, `getLngLat()` can return a longitude outside -180 to 180, and the default pin
    has the role `img` ([#4365]). `addTo` on an open popup fires `close` and `open` and plays no animation ([#4313]).
- `@map-jr/map-jr-gl`: `moving` of the state is `true` right after `moveTo()` with a duration, where it was `false`
  until the first frame ([#4170]). For a style pair `{light, dark}`, `colorScheme` of the state and the class
  `map-jr-dark` change when the map applies the style of the new scheme, not at once; wait for the change in a
  subscriber of the state ([#4252]).
- Both entries: a tile, a style or a TileJSON file above 32 MiB, a GeoJSON file above 500 MB, an image tile above
  4096 × 4096 pixels and an image above 8192 × 8192 pixels fail with a message, where they loaded ([#4091]).
- `@map-jr/map-jr-gl/server`: a style, TileJSON or GeoJSON file that is not JSON rejects with an `Error` with E4073,
  where it rejected with a `SyntaxError`. Test the message, not the class of the error ([#4089]).
- `@map-jr/map-jr-gl/nuxt`: the key of a `<MapJrImage>` image has 32 hexadecimal digits (SHA-256), so the URLs of the
  images change and the images in a storage from before render once again ([#4094], [#4284]).

### New

- `@map-jr/map-jr-gl`: animations in the renderer. The description field `animations` loops paint values of a layer,
  the option `live` of a GeoJSON source glides its points from one position to the next (with `extrapolate` from speed
  and heading, and a `trail` drawn by a line layer), and `follow` keeps the camera on a live point. Circle and symbol
  layers draw live points, on 3D terrain and in every projection, and queries, `onClick` and `state.hover` find them
  ([#4172], [#4443], [#4449], [#4450], [#4452], [#4460], [#4442], [#4483], [#4481]). The page stamps each patch of a
  live source, and the engine extrapolates from that time, so a patch that is slow to reach the worker no longer
  makes the point lag ([#4490]). See [Animate a map](docs/guide/animation.md), which also shows moving dashes and an
  arrow on a live symbol layer ([#4471]).
- `@map-jr/map-jr-gl`: `querySource` and `queryElevation` are exports that read the tiles of a vector or `raster-dem`
  source with no map, in a page, a worker or Node. `queryElevation` gives the profile of a line ([#4440]). See
  [Show the elevation profile of a route](docs/examples/route-profile.md).
- Both entries: the projections `albers` and `lambert-conformal-conic`, with `center` and `parallels` ([#4250]).
- Both entries: the `sky` of a style takes `space-color`, `star-intensity` and `milky-way-intensity`, which draw space,
  the stars and the Milky Way on the globe and above the horizon of a Mercator map, from a part that loads on demand
  ([#4127], [#4308], [#4470]). See [Show a sky](docs/examples/sky.md).
- Both entries: the paint property `line-dash-offset` moves the dashes of a line, and an animation can move it ([#4444]).
- `@map-jr/map-jr-gl`: the description fields `sky`, `light` and `transition` replace those of the style, and `null`
  removes them ([#4156]). The field `scaleFactor` scales all text and icons; the compat entry has the option
  `scaleFactor` and `setScaleFactor` ([#4243]).
- Both entries: a source `url` that ends in `.pmtiles` is read as a PMTiles archive, without `pmtiles://` ([#4110]).
- `@map-jr/map-jr-gl`: `moveTo` with `fly` takes `preload`, which waits for the coarse tiles of the path. Every flight
  that zooms out by 5 levels or more requests those tiles at its start, in both entries ([#3944]).
- `@map-jr/map-jr-gl`: `occludedOpacity` of `overlay()` sets the opacity of an element behind 3D terrain or the globe
  ([#4245]). The arrow keys move a draggable `overlay()` and a draggable compat `Marker` with an element of its own
  ([#4385]). `watchFeatures(listener)` and `watchSource(sourceId, listener)` need no options ([#4371]).
- `@map-jr/map-jr-gl/controls`: in the main entry, `geolocate()` draws the dot and the accuracy circle in the canvas,
  so `toBlob` has them. The dot glides to each position, and while tracking is locked the camera keeps its zoom and
  follows the dot ([#4448]).
- `@map-jr/map-jr-gl/nuxt`: `<MapJrImage>` takes `sky`, `light` and `projection`, and `renderToImage` takes
  `projection` ([#4190]). `@map-jr/map-jr-gl/server` draws `color-relief` layers ([#4242]).
- `@map-jr/map-jr-gl/maplibre-compat`: the option `globalState` of `new Map()` and of `setStyle` sets the global state
  ([#4049]).
- The development build warns for an invalid `sky`, `light`, `transition` or `terrain` of the description ([#4165]).

### Fixed

- Both entries, text and labels: `text-letter-spacing` spaces Hebrew, Devanagari, Thai and Myanmar ([#4395]),
  `text-field` draws an object or an array as JSON ([#4378], [#4287]), CJK text on a steep line is set in a column
  ([#4020]), and line labels with `text-offset`, one glyph or images follow MapLibre GL JS ([#4029], [#4003], [#3996],
  [#4306], [#3889], [#4346]). A label follows its line while a pitched map turns ([#3988]). `text-radial-offset: 0`
  replaces `text-offset` for `text-variable-anchor` ([#3978]). Local glyphs and faces of `font-faces` are placed and
  chosen as in MapLibre GL JS ([#4026], [#4137], [#4203]).
- Both entries, icons: a distance-field icon of a layer with `icon-overlap` is drawn where it falls, not on a whole
  pixel, as in MapLibre GL JS, and `renderToSVG` does the same ([#4494]). SDF and stretched icons have the halo and the edge of MapLibre GL JS ([#4405], [#4403]),
  `icon-text-fit-padding` is not scaled by `icon-size` ([#4374]), a fitted icon is not snapped on the axis that it
  stretches ([#4008], [#4176]), and `addImage` keeps a raster image at its own size ([#3966]).
- Both entries, globe and 3D terrain: zooms near the edge of the globe and past 85.05° keep their place ([#4129],
  [#4150]), the atmosphere is drawn under the labels ([#4117]), fill-extrusions are lit along the sphere ([#3974],
  [#3953]), and a marker or position whose elevation tile has not arrived is not occluded ([#4399]). 3D terrain shows
  a skirt only from outside its tile ([#3888]), and a ground tile below the minzoom of the elevation lies at 0 m
  ([#3912]).
- Both entries, data: a GeoJSON feature with a bad part or a position that is not finite is left out alone ([#4355],
  [#4279]), and one bad layer, source, sprite entry or font face leaves out only itself instead of the whole style
  ([#4088], [#4089]). A negative integer property of a vector tile is negative ([#4277]), and a latitude past
  90° is placed as in MapLibre GL JS ([#3956]). A query does not reject when one tile fails ([#3989]).
- Both entries, worker renderer: the camera of the page follows the drawn frame on a slow page ([#4248]), a canvas
  read in a `render` listener in WebKit gets that frame ([#4396]), and a page whose engine worker hung starts later
  maps on the main thread ([#4214]). Web fonts of one map no longer draw the labels of another map ([#3906]).
- `@map-jr/map-jr-gl`: `moving` of the state is `true` from the call of `moveTo()` with `fly` and no
  duration ([#4487]).
- Both entries, debug collision: the circles of line labels that `keep-upright` turned lie where MapLibre GL JS puts
  them, up to 2.3 pixels along the line from where they were ([#4484]).
- `@map-jr/map-jr-gl/maplibre-compat`: a controlled map with `setTransformCameraUpdate` follows its state through a
  drag, a wheel zoom and a pinch ([#3891], [#3914], [#4115]), a drag that starts on a marker moves the map ([#4314]),
  `load` fires while a page calls `jumpTo` in each frame ([#4482]), and a custom layer in a flat projection gets the
  prelude of the plane ([#3899]).
- Both entries, gestures: a two-finger pan under `cooperativeGestures` has inertia ([#4010]), a touch that ends with no
  `pointerup` does not stay down ([#3846]), and a press lets a wheel zoom finish ([#4374]).
- Both entries, speed: a zoom past the deepest level of a source builds the tiles of the next level and shows them when
  the zoom stops ([#4024], [#4055], [#4298]). A new style keeps the picture of the old one until its tiles are built
  ([#4122]). A flight requests only the tiles that its view still draws ([#3987]). The programs of the layers of a
  style link first ([#3890], [#3879], [#4202], [#4384]). An expired tile with the same ETag is not built again
  ([#3896], [#3930]). Neither entry loads a runtime chunk up front ([#3952]).
- Both entries, untrusted input: the decoders of tiles, PMTiles archives, MLT, sprites and images bound their sizes
  and counts ([#4061], [#4084], [#4090], [#4093], [#4099], [#4112]). The Nuxt image route bounds its registry
  ([#4083]).

[#3846]: https://github.com/map-jr/map-jr-gl/pull/3846
[#3879]: https://github.com/map-jr/map-jr-gl/pull/3879
[#3881]: https://github.com/map-jr/map-jr-gl/pull/3881
[#3888]: https://github.com/map-jr/map-jr-gl/pull/3888
[#3889]: https://github.com/map-jr/map-jr-gl/pull/3889
[#3890]: https://github.com/map-jr/map-jr-gl/pull/3890
[#3891]: https://github.com/map-jr/map-jr-gl/pull/3891
[#3894]: https://github.com/map-jr/map-jr-gl/pull/3894
[#3896]: https://github.com/map-jr/map-jr-gl/pull/3896
[#3899]: https://github.com/map-jr/map-jr-gl/pull/3899
[#3906]: https://github.com/map-jr/map-jr-gl/pull/3906
[#3912]: https://github.com/map-jr/map-jr-gl/pull/3912
[#3914]: https://github.com/map-jr/map-jr-gl/pull/3914
[#3930]: https://github.com/map-jr/map-jr-gl/pull/3930
[#3944]: https://github.com/map-jr/map-jr-gl/pull/3944
[#3952]: https://github.com/map-jr/map-jr-gl/pull/3952
[#3953]: https://github.com/map-jr/map-jr-gl/pull/3953
[#3956]: https://github.com/map-jr/map-jr-gl/pull/3956
[#3965]: https://github.com/map-jr/map-jr-gl/pull/3965
[#3966]: https://github.com/map-jr/map-jr-gl/pull/3966
[#3974]: https://github.com/map-jr/map-jr-gl/pull/3974
[#3978]: https://github.com/map-jr/map-jr-gl/pull/3978
[#3987]: https://github.com/map-jr/map-jr-gl/pull/3987
[#3988]: https://github.com/map-jr/map-jr-gl/pull/3988
[#3989]: https://github.com/map-jr/map-jr-gl/pull/3989
[#3996]: https://github.com/map-jr/map-jr-gl/pull/3996
[#4003]: https://github.com/map-jr/map-jr-gl/pull/4003
[#4008]: https://github.com/map-jr/map-jr-gl/pull/4008
[#4010]: https://github.com/map-jr/map-jr-gl/pull/4010
[#4020]: https://github.com/map-jr/map-jr-gl/pull/4020
[#4024]: https://github.com/map-jr/map-jr-gl/pull/4024
[#4026]: https://github.com/map-jr/map-jr-gl/pull/4026
[#4029]: https://github.com/map-jr/map-jr-gl/pull/4029
[#4049]: https://github.com/map-jr/map-jr-gl/pull/4049
[#4055]: https://github.com/map-jr/map-jr-gl/pull/4055
[#4061]: https://github.com/map-jr/map-jr-gl/pull/4061
[#4083]: https://github.com/map-jr/map-jr-gl/pull/4083
[#4084]: https://github.com/map-jr/map-jr-gl/pull/4084
[#4088]: https://github.com/map-jr/map-jr-gl/pull/4088
[#4089]: https://github.com/map-jr/map-jr-gl/pull/4089
[#4090]: https://github.com/map-jr/map-jr-gl/pull/4090
[#4091]: https://github.com/map-jr/map-jr-gl/pull/4091
[#4093]: https://github.com/map-jr/map-jr-gl/pull/4093
[#4094]: https://github.com/map-jr/map-jr-gl/pull/4094
[#4099]: https://github.com/map-jr/map-jr-gl/pull/4099
[#4110]: https://github.com/map-jr/map-jr-gl/pull/4110
[#4112]: https://github.com/map-jr/map-jr-gl/pull/4112
[#4115]: https://github.com/map-jr/map-jr-gl/pull/4115
[#4117]: https://github.com/map-jr/map-jr-gl/pull/4117
[#4122]: https://github.com/map-jr/map-jr-gl/pull/4122
[#4127]: https://github.com/map-jr/map-jr-gl/pull/4127
[#4129]: https://github.com/map-jr/map-jr-gl/pull/4129
[#4137]: https://github.com/map-jr/map-jr-gl/pull/4137
[#4150]: https://github.com/map-jr/map-jr-gl/pull/4150
[#4156]: https://github.com/map-jr/map-jr-gl/pull/4156
[#4165]: https://github.com/map-jr/map-jr-gl/pull/4165
[#4170]: https://github.com/map-jr/map-jr-gl/pull/4170
[#4172]: https://github.com/map-jr/map-jr-gl/pull/4172
[#4176]: https://github.com/map-jr/map-jr-gl/pull/4176
[#4190]: https://github.com/map-jr/map-jr-gl/pull/4190
[#4202]: https://github.com/map-jr/map-jr-gl/pull/4202
[#4203]: https://github.com/map-jr/map-jr-gl/pull/4203
[#4214]: https://github.com/map-jr/map-jr-gl/pull/4214
[#4242]: https://github.com/map-jr/map-jr-gl/pull/4242
[#4243]: https://github.com/map-jr/map-jr-gl/pull/4243
[#4245]: https://github.com/map-jr/map-jr-gl/pull/4245
[#4248]: https://github.com/map-jr/map-jr-gl/pull/4248
[#4250]: https://github.com/map-jr/map-jr-gl/pull/4250
[#4252]: https://github.com/map-jr/map-jr-gl/pull/4252
[#4275]: https://github.com/map-jr/map-jr-gl/pull/4275
[#4277]: https://github.com/map-jr/map-jr-gl/pull/4277
[#4279]: https://github.com/map-jr/map-jr-gl/pull/4279
[#4284]: https://github.com/map-jr/map-jr-gl/pull/4284
[#4287]: https://github.com/map-jr/map-jr-gl/pull/4287
[#4289]: https://github.com/map-jr/map-jr-gl/pull/4289
[#4298]: https://github.com/map-jr/map-jr-gl/pull/4298
[#4303]: https://github.com/map-jr/map-jr-gl/pull/4303
[#4306]: https://github.com/map-jr/map-jr-gl/pull/4306
[#4308]: https://github.com/map-jr/map-jr-gl/pull/4308
[#4313]: https://github.com/map-jr/map-jr-gl/pull/4313
[#4314]: https://github.com/map-jr/map-jr-gl/pull/4314
[#4315]: https://github.com/map-jr/map-jr-gl/pull/4315
[#4317]: https://github.com/map-jr/map-jr-gl/pull/4317
[#4320]: https://github.com/map-jr/map-jr-gl/pull/4320
[#4346]: https://github.com/map-jr/map-jr-gl/pull/4346
[#4355]: https://github.com/map-jr/map-jr-gl/pull/4355
[#4365]: https://github.com/map-jr/map-jr-gl/pull/4365
[#4371]: https://github.com/map-jr/map-jr-gl/pull/4371
[#4374]: https://github.com/map-jr/map-jr-gl/pull/4374
[#4378]: https://github.com/map-jr/map-jr-gl/pull/4378
[#4384]: https://github.com/map-jr/map-jr-gl/pull/4384
[#4385]: https://github.com/map-jr/map-jr-gl/pull/4385
[#4395]: https://github.com/map-jr/map-jr-gl/pull/4395
[#4396]: https://github.com/map-jr/map-jr-gl/pull/4396
[#4399]: https://github.com/map-jr/map-jr-gl/pull/4399
[#4403]: https://github.com/map-jr/map-jr-gl/pull/4403
[#4405]: https://github.com/map-jr/map-jr-gl/pull/4405
[#4440]: https://github.com/map-jr/map-jr-gl/pull/4440
[#4442]: https://github.com/map-jr/map-jr-gl/pull/4442
[#4443]: https://github.com/map-jr/map-jr-gl/pull/4443
[#4444]: https://github.com/map-jr/map-jr-gl/pull/4444
[#4448]: https://github.com/map-jr/map-jr-gl/pull/4448
[#4449]: https://github.com/map-jr/map-jr-gl/pull/4449
[#4450]: https://github.com/map-jr/map-jr-gl/pull/4450
[#4452]: https://github.com/map-jr/map-jr-gl/pull/4452
[#4455]: https://github.com/map-jr/map-jr-gl/pull/4455
[#4460]: https://github.com/map-jr/map-jr-gl/pull/4460
[#4470]: https://github.com/map-jr/map-jr-gl/pull/4470
[#4471]: https://github.com/map-jr/map-jr-gl/pull/4471
[#4481]: https://github.com/map-jr/map-jr-gl/pull/4481
[#4482]: https://github.com/map-jr/map-jr-gl/pull/4482
[#4483]: https://github.com/map-jr/map-jr-gl/pull/4483
[#4484]: https://github.com/map-jr/map-jr-gl/pull/4484
[#4487]: https://github.com/map-jr/map-jr-gl/pull/4487
[#4490]: https://github.com/map-jr/map-jr-gl/pull/4490
[#4494]: https://github.com/map-jr/map-jr-gl/pull/4494

## 0.13.0 (2026-12-08)

This entry covers the changes after 0.12.0 (the tag `v0.12.0`).

### Breaking changes

- `@map-jr/map-jr-gl/server`: `renderFirstView`, and so `renderElement` and the `ssr` prop of the components, draws a
  coarser first view by default. Fill and fill-extrusion layers take `simplify: 3` and `minSize: 8`, line layers take
  `simplify: 2`, and the points of fills and lines are rounded to 1 px (the new option `precision`). `renderToSVG` and
  `renderToImage` keep their defaults. A first view that must show small fills or fine lines sets `simplify`,
  `minSize` and `precision` lower, in `overrides` or in `map-jr:ssr` of the style ([#3411], [#3693], [#3713]).
- `@map-jr/map-jr-gl/server`: a render rejects when a view needs more than 1000 tiles of one source (the new option
  `maxTiles`; pass `0` for no limit), when its width, height or size in device pixels is above 16384, and when its
  center, zoom or bounds is not finite ([#3270], [#3506], [#3575]). A style, TileJSON, sprite or GeoJSON file that
  answers HTTP 204 rejects with E1163 ([#3376]).
- `@map-jr/map-jr-gl/server`: `allowHosts` lets only `http:`, `https:` and `data:` URLs through, so a `fetch` of the
  options no longer receives URLs of other schemes, and a `blob:`, `file:` or relative URL rejects with E3204
  ([#3268], [#3295]). An SVG image of `images` or of the style keeps only its drawing elements and attributes, so
  `<style>`, scripts and `data-*` attributes are dropped ([#3229]). With `inlineImages`, a raster tile or an image
  source that answers 404 is left out with a warning, where the render rejected ([#3256]).
- `@map-jr/map-jr-gl/server`: `projection` of the description takes the place of the projection of the style in
  `renderFirstView` ([#3501]). `tiles` of the result no longer lists the tiles of a PMTiles archive, which a page
  cannot preload ([#3237]).
- Both entries: the compass of `NavigationControl` turns with the roll, as in MapLibre GL JS. The new option
  `visualizeRoll` defaults to `true`; pass `visualizeRoll: false` for a compass that turns with the bearing only
  ([#3635]). With `visualizePitch`, the compass is scaled as in MapLibre GL JS ([#3781]).
- Both entries, expressions: a value that MapLibre GL JS treats as an error gives the default of the property, and a
  filter with such a value does not match. This covers an `interpolate` or `step` whose input is not a number (it took
  the first stop), `<`, `>`, `<=` and `>=` of values that are not two numbers or two strings, `!`, `all`, `any` and
  `case` with a missing value (it counted as `false`), an `in` with a value of the wrong type, and a malformed `rgb()`
  or `hsl()` color such as `rgb(255, 0 0)`. Wrap a value that can be missing in `["boolean", …, false]` or
  `["coalesce", …]` ([#2919], [#2930], [#2997], [#3002], [#3029]).
- Both entries: a raster source that is added after the style loaded (`addSource`, the diff of `setStyle`, or a new
  source in `update()`) does not fade its tiles in, as in MapLibre GL JS. A raster layer of the first style fades as
  before ([#3709]).
- `@map-jr/map-jr-gl/maplibre-compat`: `map.renderer` is `undefined` until the map has chosen its renderer, where it
  was `'main'`. TypeScript code that assigns it to `'worker' | 'main'` needs a check ([#3583]).
- `@map-jr/map-jr-gl/maplibre-compat`: after a lost WebGL context, the map calls `resize()` before
  `webglcontextrestored`, so a map at rest fires one more `movestart` and `moveend` ([#3503]). A function of
  `setTransformCameraUpdate` is applied as in MapLibre GL JS with both renderers: the map goes to its camera at the end
  of a movement and inside a jump, and a jump fires one `moveend` ([#3153], [#3254], [#3260], [#3604], [#3831]).
- Both entries: a pinch zooms only after it crosses the threshold of MapLibre GL JS (0.1 levels), and a turn starts at
  its own threshold ([#3592]). A rotate drag or a pinch that is released while it turns slows down with the friction
  of MapLibre GL JS 6.21, so it turns on further and for longer: a turn of 30 degrees in 60 ms now goes on by about
  100 degrees over 1.3 s, where it went on by about 38 degrees over 0.5 s ([#3845]). An invalid `tileWorkers` (`NaN`, `0`, `-1`, `2.5`) gives the default number of workers
  ([#3499]).

### New

- `@map-jr/map-jr-gl/server`: the server render draws the globe ([#3320], [#3403], [#3419]), 3D terrain ([#3300],
  [#3432], [#3446]), the projection `identity` ([#3277]), the sky ([#3317]), hillshade layers ([#3398]), lines and
  circles of a pitched view in perspective ([#3447]), the raster color properties ([#3294]), `*-layer-opacity` and
  `*-layer-blend` ([#3285]), `*-translate` ([#3288]), `line-blur`, `line-gap-width` and `line-gradient` ([#3306],
  [#3330], [#3248]), `background-pattern` and `fill-pattern` ([#3368]), `text-halo-blur` ([#3282]), SDF and stretched
  icons ([#3246], [#3337]), the sections of a formatted label ([#3323], [#3388]), image sources ([#3201]) and images
  from SVG URLs ([#3576]). It warns once for an option that it does not know ([#3316]) and for terrain, a projection or
  a fill-extrusion layer that it draws flat ([#3250], [#3275]).
- `@map-jr/map-jr-gl/server`: the option `precision` and the key `map-jr:ssr` of the style (at the root and in a layer)
  set how much detail the render keeps ([#3693], [#3713]). Fills and lines are reduced by the area that each point adds
  ([#3665]), and labels are measured with the advances of the glyph files when the style has glyphs ([#3701]).
- `@map-jr/map-jr-gl/server`: a first view of `colorScheme: 'auto'` has both schemes in one SVG ([#3178]). It writes
  `@font-face` for the web fonts of the style ([#3292]), has the attribution in its folded and its full form ([#3682]),
  and returns `resources`, the glyph files and the sprite to preload ([#3437], [#3741]). `renderToImage` returns the
  attribution of the sources ([#3415]). `renderElement`, `firstViewOptions` and the `ssr` prop take `terrain`, so the
  first view can be flat while the map has 3D terrain ([#3596]).
- `@map-jr/map-jr-gl`: the description field `darkModeSelector` takes the scheme of `colorScheme: 'auto'` from a class
  or an attribute of the page, in the map and in the first view of the server. The Vue, React and Svelte components
  and `<map-jr>` have it too ([#3262]).
- `@map-jr/map-jr-gl/nuxt`: the component `<MapJrImage>` shows a static map image that the server renders ([#3444],
  [#3450], [#3422], [#3468], [#3519]). The option `cache` keeps the requests of the server render in Nitro storage
  ([#3430], [#3456]), and the option `preload` writes preload links for the files of the first view ([#3437]).
- Both entries: `fill-extrusion` layers draw the roofs of the style specification 27.1. `fill-extrusion-roof-color`
  colors the roofs ([#3819]), and `fill-extrusion-roof-shape`, `fill-extrusion-roof-direction` and
  `fill-extrusion-roof-height` draw gabled, hipped, pyramidal, dome and other roof shapes from a part of the worker
  that loads on demand ([#3824]). The roof shapes are experimental in the specification, and the globe and the server
  render keep the roofs flat with a warning.
- Both entries: the option `geometrySeed` of a vector source gives each polygon, line and point a stable number,
  `$seed`, for data-driven paint ([#2988], [#3663]). Point symbols are placed at `symbol-height-offset` and
  `symbol-height-anchor` ([#3128]). `fill-rounded-corner-distance` and `fill-extrusion-rounded-corner-distance` are
  drawn as in MapLibre GL JS 6.21 ([#3126], [#3817], [#3845]).
- Both entries: with `cooperativeGestures`, three fingers that move up or down together tilt the map ([#2975]). A tile
  that answers HTTP 408 or 429 is requested again, after the time of `Retry-After` when the answer has it ([#3539]).
  The map runs on a page that requires Trusted Types ([#2894], [#2921]).
- `@map-jr/map-jr-gl/maplibre-compat`: `showTileBoundaries`, `showCollisionBoxes`, `showPadding` and
  `showOverdrawInspector` draw as in MapLibre GL JS, from a part that loads on demand ([#3082]). A custom layer with
  `renderToTerrainTile` draws into the ground with 3D terrain ([#2933]). The entry exports `now`, `setNow`,
  `restoreNow` and `isTimeFrozen`, and camera animations, transitions, label fades and the raster fade follow the
  frozen time ([#3139], [#3512], [#3534]).
- `<map-jr>`: the attribute `projection` takes every projection name of the description ([#2887]).
- Both entries, speed: labels are placed in slices of 2 ms while the camera moves ([#3028]). The data of a GeoJSON
  source goes to one tile worker ([#2993]), a filter runs only for the features that it can match ([#2960]),
  `setFilter` rebuilds only its layer ([#2961]), and a raster tile does not wait for the build of a vector tile
  ([#3003]). The frame loop makes fewer objects ([#3399], [#3436]). The tile workers stay 3 s after the last map is
  removed ([#3004]), and the worker parts of a style that is set later are fetched early ([#3564]).

### Fixed

- Both entries, text: right-to-left paragraphs, the letter spacing and widths of Arabic, combining marks, and line
  breaks after ideographs follow MapLibre GL JS ([#3040], [#3041], [#3049], [#3083], [#3095], [#3498], [#3752]).
  Vertical text with images and `font-scale` is laid out in columns ([#3103]), and a section of another `font-scale`
  sits as in MapLibre GL JS ([#3072]). A view whose text does not fit in the glyph atlas shows the text that fits and
  warns once ([#3051], [#3099]).
- Both entries, labels and icons: `text-rotation-alignment: viewport-glyph` keeps each glyph upright and on the ground
  ([#2913], [#2932], [#2959]), `text-anchor` top and bottom move a line label across the line ([#3157]), line text
  follows curves ([#3117]), and symbols on the ground of a pitched map take the perspective of each corner ([#3085],
  [#3825]). An image in a text takes `text-opacity` ([#3514], [#3584]), and labels whose images arrive late are placed
  again ([#3289], [#3460], [#3675]). Labels at the edge of the view and of a starting map are placed as in MapLibre GL
  JS ([#2899], [#3066], [#3345]). A symbol layer with `symbol-placement: point` gives each polygon of a MultiPolygon
  its own label ([#3845]).
- Both entries, 3D terrain: the heights, the mesh and the skirts follow MapLibre GL JS ([#2945], [#3005], [#3079],
  [#3106]). The camera, the queries and the first requests use the level that the mesh reads ([#3597]), the camera
  stays above the ground with a roll ([#3645]), and idle waits until the center is on the ground ([#3062]). A center
  below sea level is lifted at once ([#3603], [#3614], [#3623]).
- Both entries, pitched maps and globe: each pixel at the edge of two raster, hillshade or color-relief tiles comes from
  one tile ([#3591], [#3644]), tiles behind the bottom edge whose buildings rise into view are kept ([#2897]), features
  on the globe stay in place ([#3520]), and a heatmap is drawn over the opaque layers above it ([#3078]).
- Both entries, gestures: a pinch or a two-finger turn keeps its center ([#3651]), a fling in the flat projections and
  a long drag past the edge of the world move the map as far as it can go ([#3161], [#3595]), and the camera at
  `dragend` has the move of the release ([#3146]). With `cooperativeGestures`, a finger that rests on a map control
  counts toward the two fingers that move the map ([#3854]).
- Both entries, tiles and requests: a sparse vector tile draws its ancestor when its own tile is missing ([#2898],
  [#2935], [#2944]), a source whose layers start at the zoom of a flight is requested ([#3100]), a failed glyph file or
  worker part is requested again ([#2904], [#2955], [#2968]), and a style that replaces another asks for none of the
  images of the old one ([#3593]). Names such as `__proto__` and `constructor` in a style or a tile are read like any
  other name ([#2957], [#3598]). A placed icon keeps its image when the texture of the images is packed again, where
  it could show another image after a zoom ([#3856]).
- Both entries, queries: text along a line is found on its collision circles ([#3034]), and a symbol layer without
  icon and text, or a line of one with only an icon, is found as in MapLibre GL JS ([#3508], [#3523]). A hover query
  that is answered after the pointer left the canvas fires no event ([#3684]).
- Both entries, worker renderer: idle comes without a wait of 34 ms after a pause ([#3485], [#3495]), a restart after a
  lost context fires no `moveend` at rest ([#3158]), and E798 names the timeout of a map that draws no frame ([#3821]).
- `@map-jr/map-jr-gl`: `update()` with the same style URL requests it again after a failed load, and the React
  component sends no `update()` for a description that did not change ([#3033]).
- `@map-jr/map-jr-gl/maplibre-compat`: the popup has the look of MapLibre GL JS ([#3032]), several sprite sheets load
  without OffscreenCanvas ([#3094]), and the development build checks functions, `coalesce` and `line-gradient` as
  MapLibre GL JS does ([#3565], [#3624], [#3685], [#3698]). It also checks the style of `new Map({style})` when the
  style loads ([#3855]).
- `@map-jr/map-jr-gl`: the development build checks the values of the style against the style specification and warns
  with E3830 ([#3858]).
- `@map-jr/map-jr-gl/server`: the render agrees more closely with the map for raster tiles, icons, CJK and
  right-to-left text, fills, lines and hillshade ([#3307] and the pull requests after it). The first view has the
  padding, `renderWorldCopies`, `maxBounds` and `centerElevation` of the description, and it fits bounds at the bearing
  ([#3249], [#3297]). The README and [Server rendering](docs/reference/server.md) give the scores of the suite that
  compares the render with the map ([#3340]). On macOS, the labels of the first view have the width of the labels of
  the map ([#3832]), and Safari draws the edge of a magnified SDF icon without steps ([#3833]).
- The pages of the documentation are shorter: they leave out internals, history and measurements ([#3836], [#3838],
  [#3840], [#3842], [#3847]). The reference of messages marks the warnings of the development build ([#3853]).

[#2887]: https://github.com/map-jr/map-jr-gl/pull/2887
[#2894]: https://github.com/map-jr/map-jr-gl/pull/2894
[#2897]: https://github.com/map-jr/map-jr-gl/pull/2897
[#2898]: https://github.com/map-jr/map-jr-gl/pull/2898
[#2899]: https://github.com/map-jr/map-jr-gl/pull/2899
[#2904]: https://github.com/map-jr/map-jr-gl/pull/2904
[#2913]: https://github.com/map-jr/map-jr-gl/pull/2913
[#2919]: https://github.com/map-jr/map-jr-gl/pull/2919
[#2921]: https://github.com/map-jr/map-jr-gl/pull/2921
[#2930]: https://github.com/map-jr/map-jr-gl/pull/2930
[#2932]: https://github.com/map-jr/map-jr-gl/pull/2932
[#2933]: https://github.com/map-jr/map-jr-gl/pull/2933
[#2935]: https://github.com/map-jr/map-jr-gl/pull/2935
[#2944]: https://github.com/map-jr/map-jr-gl/pull/2944
[#2945]: https://github.com/map-jr/map-jr-gl/pull/2945
[#2955]: https://github.com/map-jr/map-jr-gl/pull/2955
[#2957]: https://github.com/map-jr/map-jr-gl/pull/2957
[#2959]: https://github.com/map-jr/map-jr-gl/pull/2959
[#2960]: https://github.com/map-jr/map-jr-gl/pull/2960
[#2961]: https://github.com/map-jr/map-jr-gl/pull/2961
[#2968]: https://github.com/map-jr/map-jr-gl/pull/2968
[#2975]: https://github.com/map-jr/map-jr-gl/pull/2975
[#2988]: https://github.com/map-jr/map-jr-gl/pull/2988
[#2993]: https://github.com/map-jr/map-jr-gl/pull/2993
[#2997]: https://github.com/map-jr/map-jr-gl/pull/2997
[#3002]: https://github.com/map-jr/map-jr-gl/pull/3002
[#3003]: https://github.com/map-jr/map-jr-gl/pull/3003
[#3004]: https://github.com/map-jr/map-jr-gl/pull/3004
[#3005]: https://github.com/map-jr/map-jr-gl/pull/3005
[#3028]: https://github.com/map-jr/map-jr-gl/pull/3028
[#3029]: https://github.com/map-jr/map-jr-gl/pull/3029
[#3032]: https://github.com/map-jr/map-jr-gl/pull/3032
[#3033]: https://github.com/map-jr/map-jr-gl/pull/3033
[#3034]: https://github.com/map-jr/map-jr-gl/pull/3034
[#3040]: https://github.com/map-jr/map-jr-gl/pull/3040
[#3041]: https://github.com/map-jr/map-jr-gl/pull/3041
[#3049]: https://github.com/map-jr/map-jr-gl/pull/3049
[#3051]: https://github.com/map-jr/map-jr-gl/pull/3051
[#3062]: https://github.com/map-jr/map-jr-gl/pull/3062
[#3066]: https://github.com/map-jr/map-jr-gl/pull/3066
[#3072]: https://github.com/map-jr/map-jr-gl/pull/3072
[#3078]: https://github.com/map-jr/map-jr-gl/pull/3078
[#3079]: https://github.com/map-jr/map-jr-gl/pull/3079
[#3082]: https://github.com/map-jr/map-jr-gl/pull/3082
[#3083]: https://github.com/map-jr/map-jr-gl/pull/3083
[#3085]: https://github.com/map-jr/map-jr-gl/pull/3085
[#3094]: https://github.com/map-jr/map-jr-gl/pull/3094
[#3095]: https://github.com/map-jr/map-jr-gl/pull/3095
[#3099]: https://github.com/map-jr/map-jr-gl/pull/3099
[#3100]: https://github.com/map-jr/map-jr-gl/pull/3100
[#3103]: https://github.com/map-jr/map-jr-gl/pull/3103
[#3106]: https://github.com/map-jr/map-jr-gl/pull/3106
[#3117]: https://github.com/map-jr/map-jr-gl/pull/3117
[#3126]: https://github.com/map-jr/map-jr-gl/pull/3126
[#3128]: https://github.com/map-jr/map-jr-gl/pull/3128
[#3139]: https://github.com/map-jr/map-jr-gl/pull/3139
[#3146]: https://github.com/map-jr/map-jr-gl/pull/3146
[#3153]: https://github.com/map-jr/map-jr-gl/pull/3153
[#3157]: https://github.com/map-jr/map-jr-gl/pull/3157
[#3158]: https://github.com/map-jr/map-jr-gl/pull/3158
[#3161]: https://github.com/map-jr/map-jr-gl/pull/3161
[#3178]: https://github.com/map-jr/map-jr-gl/pull/3178
[#3201]: https://github.com/map-jr/map-jr-gl/pull/3201
[#3229]: https://github.com/map-jr/map-jr-gl/pull/3229
[#3237]: https://github.com/map-jr/map-jr-gl/pull/3237
[#3246]: https://github.com/map-jr/map-jr-gl/pull/3246
[#3248]: https://github.com/map-jr/map-jr-gl/pull/3248
[#3249]: https://github.com/map-jr/map-jr-gl/pull/3249
[#3250]: https://github.com/map-jr/map-jr-gl/pull/3250
[#3254]: https://github.com/map-jr/map-jr-gl/pull/3254
[#3256]: https://github.com/map-jr/map-jr-gl/pull/3256
[#3260]: https://github.com/map-jr/map-jr-gl/pull/3260
[#3262]: https://github.com/map-jr/map-jr-gl/pull/3262
[#3268]: https://github.com/map-jr/map-jr-gl/pull/3268
[#3270]: https://github.com/map-jr/map-jr-gl/pull/3270
[#3275]: https://github.com/map-jr/map-jr-gl/pull/3275
[#3277]: https://github.com/map-jr/map-jr-gl/pull/3277
[#3282]: https://github.com/map-jr/map-jr-gl/pull/3282
[#3285]: https://github.com/map-jr/map-jr-gl/pull/3285
[#3288]: https://github.com/map-jr/map-jr-gl/pull/3288
[#3289]: https://github.com/map-jr/map-jr-gl/pull/3289
[#3292]: https://github.com/map-jr/map-jr-gl/pull/3292
[#3294]: https://github.com/map-jr/map-jr-gl/pull/3294
[#3295]: https://github.com/map-jr/map-jr-gl/pull/3295
[#3297]: https://github.com/map-jr/map-jr-gl/pull/3297
[#3300]: https://github.com/map-jr/map-jr-gl/pull/3300
[#3306]: https://github.com/map-jr/map-jr-gl/pull/3306
[#3307]: https://github.com/map-jr/map-jr-gl/pull/3307
[#3316]: https://github.com/map-jr/map-jr-gl/pull/3316
[#3317]: https://github.com/map-jr/map-jr-gl/pull/3317
[#3320]: https://github.com/map-jr/map-jr-gl/pull/3320
[#3323]: https://github.com/map-jr/map-jr-gl/pull/3323
[#3330]: https://github.com/map-jr/map-jr-gl/pull/3330
[#3337]: https://github.com/map-jr/map-jr-gl/pull/3337
[#3340]: https://github.com/map-jr/map-jr-gl/pull/3340
[#3345]: https://github.com/map-jr/map-jr-gl/pull/3345
[#3368]: https://github.com/map-jr/map-jr-gl/pull/3368
[#3376]: https://github.com/map-jr/map-jr-gl/pull/3376
[#3388]: https://github.com/map-jr/map-jr-gl/pull/3388
[#3398]: https://github.com/map-jr/map-jr-gl/pull/3398
[#3399]: https://github.com/map-jr/map-jr-gl/pull/3399
[#3403]: https://github.com/map-jr/map-jr-gl/pull/3403
[#3411]: https://github.com/map-jr/map-jr-gl/pull/3411
[#3415]: https://github.com/map-jr/map-jr-gl/pull/3415
[#3419]: https://github.com/map-jr/map-jr-gl/pull/3419
[#3422]: https://github.com/map-jr/map-jr-gl/pull/3422
[#3430]: https://github.com/map-jr/map-jr-gl/pull/3430
[#3432]: https://github.com/map-jr/map-jr-gl/pull/3432
[#3436]: https://github.com/map-jr/map-jr-gl/pull/3436
[#3437]: https://github.com/map-jr/map-jr-gl/pull/3437
[#3444]: https://github.com/map-jr/map-jr-gl/pull/3444
[#3446]: https://github.com/map-jr/map-jr-gl/pull/3446
[#3447]: https://github.com/map-jr/map-jr-gl/pull/3447
[#3450]: https://github.com/map-jr/map-jr-gl/pull/3450
[#3456]: https://github.com/map-jr/map-jr-gl/pull/3456
[#3460]: https://github.com/map-jr/map-jr-gl/pull/3460
[#3468]: https://github.com/map-jr/map-jr-gl/pull/3468
[#3485]: https://github.com/map-jr/map-jr-gl/pull/3485
[#3495]: https://github.com/map-jr/map-jr-gl/pull/3495
[#3498]: https://github.com/map-jr/map-jr-gl/pull/3498
[#3499]: https://github.com/map-jr/map-jr-gl/pull/3499
[#3501]: https://github.com/map-jr/map-jr-gl/pull/3501
[#3503]: https://github.com/map-jr/map-jr-gl/pull/3503
[#3506]: https://github.com/map-jr/map-jr-gl/pull/3506
[#3508]: https://github.com/map-jr/map-jr-gl/pull/3508
[#3512]: https://github.com/map-jr/map-jr-gl/pull/3512
[#3514]: https://github.com/map-jr/map-jr-gl/pull/3514
[#3519]: https://github.com/map-jr/map-jr-gl/pull/3519
[#3520]: https://github.com/map-jr/map-jr-gl/pull/3520
[#3523]: https://github.com/map-jr/map-jr-gl/pull/3523
[#3534]: https://github.com/map-jr/map-jr-gl/pull/3534
[#3539]: https://github.com/map-jr/map-jr-gl/pull/3539
[#3564]: https://github.com/map-jr/map-jr-gl/pull/3564
[#3565]: https://github.com/map-jr/map-jr-gl/pull/3565
[#3575]: https://github.com/map-jr/map-jr-gl/pull/3575
[#3576]: https://github.com/map-jr/map-jr-gl/pull/3576
[#3583]: https://github.com/map-jr/map-jr-gl/pull/3583
[#3584]: https://github.com/map-jr/map-jr-gl/pull/3584
[#3591]: https://github.com/map-jr/map-jr-gl/pull/3591
[#3592]: https://github.com/map-jr/map-jr-gl/pull/3592
[#3593]: https://github.com/map-jr/map-jr-gl/pull/3593
[#3595]: https://github.com/map-jr/map-jr-gl/pull/3595
[#3596]: https://github.com/map-jr/map-jr-gl/pull/3596
[#3597]: https://github.com/map-jr/map-jr-gl/pull/3597
[#3598]: https://github.com/map-jr/map-jr-gl/pull/3598
[#3603]: https://github.com/map-jr/map-jr-gl/pull/3603
[#3604]: https://github.com/map-jr/map-jr-gl/pull/3604
[#3614]: https://github.com/map-jr/map-jr-gl/pull/3614
[#3623]: https://github.com/map-jr/map-jr-gl/pull/3623
[#3624]: https://github.com/map-jr/map-jr-gl/pull/3624
[#3635]: https://github.com/map-jr/map-jr-gl/pull/3635
[#3644]: https://github.com/map-jr/map-jr-gl/pull/3644
[#3645]: https://github.com/map-jr/map-jr-gl/pull/3645
[#3651]: https://github.com/map-jr/map-jr-gl/pull/3651
[#3663]: https://github.com/map-jr/map-jr-gl/pull/3663
[#3665]: https://github.com/map-jr/map-jr-gl/pull/3665
[#3675]: https://github.com/map-jr/map-jr-gl/pull/3675
[#3682]: https://github.com/map-jr/map-jr-gl/pull/3682
[#3684]: https://github.com/map-jr/map-jr-gl/pull/3684
[#3685]: https://github.com/map-jr/map-jr-gl/pull/3685
[#3693]: https://github.com/map-jr/map-jr-gl/pull/3693
[#3698]: https://github.com/map-jr/map-jr-gl/pull/3698
[#3701]: https://github.com/map-jr/map-jr-gl/pull/3701
[#3709]: https://github.com/map-jr/map-jr-gl/pull/3709
[#3713]: https://github.com/map-jr/map-jr-gl/pull/3713
[#3741]: https://github.com/map-jr/map-jr-gl/pull/3741
[#3752]: https://github.com/map-jr/map-jr-gl/pull/3752
[#3781]: https://github.com/map-jr/map-jr-gl/pull/3781
[#3817]: https://github.com/map-jr/map-jr-gl/pull/3817
[#3819]: https://github.com/map-jr/map-jr-gl/pull/3819
[#3821]: https://github.com/map-jr/map-jr-gl/pull/3821
[#3824]: https://github.com/map-jr/map-jr-gl/pull/3824
[#3825]: https://github.com/map-jr/map-jr-gl/pull/3825
[#3831]: https://github.com/map-jr/map-jr-gl/pull/3831
[#3832]: https://github.com/map-jr/map-jr-gl/pull/3832
[#3833]: https://github.com/map-jr/map-jr-gl/pull/3833
[#3836]: https://github.com/map-jr/map-jr-gl/pull/3836
[#3838]: https://github.com/map-jr/map-jr-gl/pull/3838
[#3840]: https://github.com/map-jr/map-jr-gl/pull/3840
[#3842]: https://github.com/map-jr/map-jr-gl/pull/3842
[#3845]: https://github.com/map-jr/map-jr-gl/pull/3845
[#3847]: https://github.com/map-jr/map-jr-gl/pull/3847
[#3853]: https://github.com/map-jr/map-jr-gl/pull/3853
[#3854]: https://github.com/map-jr/map-jr-gl/pull/3854
[#3855]: https://github.com/map-jr/map-jr-gl/pull/3855
[#3856]: https://github.com/map-jr/map-jr-gl/pull/3856
[#3858]: https://github.com/map-jr/map-jr-gl/pull/3858

## 0.12.0 (2026-12-01)

This entry covers the changes after 0.11.0 (the tag `v0.11.0`).

### Breaking changes

- `@map-jr/map-jr-gl/server`: `renderFirstView` returns `{html, tiles}` (the type `FirstViewResult`) instead of a
  string. `tiles` has the URLs of the tiles of the first view, so a page can write preload links for them. Write
  `${firstView.html}` where the code wrote `${firstView}`, `firstView={firstView.html}` for the React component, and
  `.catch(() => ({html: '', tiles: []}))` for a fallback. `renderElement` and the `ssr` prop of the Vue component do
  not change ([#2526]).
- `@map-jr/map-jr-gl/maplibre-compat`: the option `fonts` of `new Map()` and `addFonts()` take an object of font faces,
  as `fonts` of the description does. Write `{'Open Sans Regular': '/fonts/open-sans.woff2'}` instead of
  `[{family, src, weight}]`: the family, the weight and the style come from the name. The type `FontSource` is
  removed, and `FontFaces` is exported instead ([#2355]). An array loads no font, and the development build warns for
  it ([#2420], [#2427]).
- Both entries: the worker loads parts of itself when a map needs them, from the folder of `map-jr-gl-worker.js`. A
  page that serves the worker files itself with `workerUrl` must copy every `map-jr-gl-worker*.js` file of `dist/`
  into that folder under its own name. A bundler that gives the worker a hashed name (Vite with `?url`) does not work
  for the parts. [Loading](docs/guide/loading.md#serve-the-worker-files-yourself) lists the parts and the maps that
  load each one ([#1846], [#1879], [#1972], [#2023], [#2081], [#2250], [#2445], [#2447], [#2710]).
- Both entries: each message has a code after the prefix, as in `[map-jr-gl] E2106 The source "osm": …`, and
  [Messages](docs/reference/messages.md) explains each code ([#2196], [#2298]). The production build prints the code,
  the link `https://map-jr.org/e/<code>` and the values of the message instead of its text; the development build prints
  the text ([#2229], [#2257], [#2485]). The warnings for mistakes and for options that have no effect are in the
  development build only ([#2145], [#2164]).
- Both entries: Code that compares the text of a message must compare the code instead. A thrown error has the code in
  its field `code` ([#2280]).
- `@map-jr/map-jr-gl/maplibre-compat`: `on` of the map, of a `Marker`, of a `Popup` and of the controls returns a
  `Subscription`, as in MapLibre GL JS. Code that chains `map.on(…).on(…)` or `popup.on('close', f).addTo(map)` no
  longer compiles and throws a `TypeError`: write each call on its own line ([#1900], [#1947]).
- `@map-jr/map-jr-gl/maplibre-compat`: `new Map()` reads `validateStyle`, as MapLibre GL JS does, and `validate` no
  longer turns off the check of the style in the development build. Write `validateStyle: false` ([#2130]).
- `@map-jr/map-jr-gl/maplibre-compat`: the type `MapOptions` has no `padding`, which had no effect. TypeScript code
  that passes it no longer compiles: call `setPadding` or `jumpTo({padding})` after the map exists ([#2414]).
- `@map-jr/map-jr-gl/react`, `@map-jr/map-jr-gl/vue` and `<map-jr>`: the hover callback gets a `MapPointer` instead of
  the array of features. Write `e.features[0]` where the code wrote `f[0]` (`onHover`, the Vue event `hover`), and
  `event.detail.features[0]` for `map-hover`. A type `RenderedFeature[]` of the argument becomes `MapPointer`
  ([#2499]).
- `@map-jr/map-jr-gl`: `patch({images})` changes the images that it names and keeps the others, and a key set to
  `null` removes that image. Code that replaced the whole set with `patch` must set the images to drop to `null`, or
  call `update` with the complete description ([#2501]).
- Both entries: the camera has a roll, as in MapLibre GL JS. `View` of `@map-jr/map-jr-gl` has the required member
  `roll`, so code that builds a `View` must give it. In the compat entry, `setRoll()` requires its argument, and
  `getRoll()` and `isRolling()` return the real values instead of 0 and `false` ([#2714]).
- Both entries: `GeolocateControl` draws the accuracy circle while `trackUserLocation` is on, and `showAccuracyCircle`
  defaults to `true`, as in MapLibre GL JS. Pass `showAccuracyCircle: false` for the dot alone ([#1923]).
- `@map-jr/map-jr-gl`: the elements of `overlay()` are placed at subpixel positions instead of whole pixels. The
  `Marker` and `Popup` of the compat entry keep whole pixels unless `subpixelPositioning: true` is given ([#2165]).
- Both entries: a GeoJSON source reads `tolerance` (default 0.375) and simplifies its lines and polygons for each zoom,
  as MapLibre GL JS does. A line or a ring that is smaller than the tolerance at a low zoom is left out. Set
  `tolerance: 0` for a source that needs the exact geometry at every zoom ([#1877], [#2034]).
- Both entries: 3D terrain draws its relief at every pitch, also at pitch 0, where it drew flat ground before.
  `getCenterElevation()` and `queryTerrainElevation()` are then no longer 0 at pitch 0 ([#2740]).
- `@map-jr/map-jr-gl/maplibre-compat`: `around` of `easeTo` is a position (`LngLatLike`), and `flyTo` ignores it, as
  in MapLibre GL JS. Code that passed `[x, y]` in pixels must pass `map.unproject([x, y])` ([#2561]).
- `@map-jr/map-jr-gl/maplibre-compat`: `jumpTo`, the setters of the camera (`setCenter`, `setZoom` and the others),
  `easeTo`, `flyTo` and `fitBounds` with `duration: 0`, `stop()` and `resize()` fire their move events during the
  call, as in MapLibre GL JS. A `move` or `moveend` listener that is added after such a call waits forever: add it
  before the call ([#2391], [#2432], [#2450], [#2458], [#2459], [#2468], [#2548]).
- `@map-jr/map-jr-gl/maplibre-compat`: images behave as in MapLibre GL JS. `updateImage` of a name that has no image,
  or with an image of another size, fires an `error` event and changes nothing, where it threw or replaced the image
  ([#2416], [#2441]). `setStyle` with `diff: false` removes the images of `addImage` ([#2312]). `remove()` does not
  call `onRemove` of an image ([#2259]). New pixels from `render()` of an image do not draw a frame: call
  `map.triggerRepaint()` to animate an image ([#2304]).
- `@map-jr/map-jr-gl/maplibre-compat`: the events `data` and `dataloading` of a source (`getSource(id).on`) have no
  `sourceId`, `isSourceLoaded` or `source`, as in MapLibre GL JS. Read them from `sourcedata` of the map ([#2048]).
- `@map-jr/map-jr-gl/maplibre-compat`: the TypeScript types follow MapLibre GL JS in two more places. `Geometry` has
  `GeometryCollection`, so a `switch` that must be exhaustive needs that case ([#2407]). `data` of a
  `StyleImageInterface` can be `StyleImageWebGLData`, so a value of that type no longer passes where only pixels are
  accepted ([#2801]).
- `@map-jr/map-jr-gl/maplibre-compat`: a raster layer fades its tiles in over 300 ms when it does not set
  `raster-fade-duration`, as in MapLibre GL JS. A map with raster tiles becomes idle up to 300 ms later, and code that
  reads the canvas right after a tile arrives sees a partly faded tile. Set `raster-fade-duration: 0` to turn the fade
  off ([#1895]).
- `@map-jr/map-jr-gl/maplibre-compat`: with `strict: true`, the production build throws for the options
  `terrainSkirtLength` and `localIdeographFontFamily`, and the development build throws for a misspelled option
  of `new Map()` and for an option of the drag handlers. Remove these options, or remove `strict` ([#1855], [#2363], [#2480]).
- Both entries: a pinch whose center does not move fires no `dragstart`, `drag` or `dragend`, and a pinch whose center
  moves fires them once a frame. A listener that relied on these events for a pinch must read `movestart`,
  `move` or `moveend` instead ([#2600]).
- `@map-jr/map-jr-gl/maplibre-compat`: the option `container` of `FullscreenControl` is the element that goes
  fullscreen, as in MapLibre GL JS. Before, the option had no effect and the container of the map went fullscreen
  ([#1898]).

### New

- Both entries: the map draws the projections `equal-earth`, `equirectangular` and `identity` of MapLibre GL JS 6 from
  the usual tiles ([#2749], [#2772], [#2803], [#2808], [#2818]). `addProjection`, `removeProjection` and
  `importScriptInWorkers` add a projection that the page registers ([#2795], [#2806]). The code of a projection loads
  only for a map that uses it.
- Both entries: `addProjection` without `tileMatrixSet` registers a flat projection of the world that the map draws
  from Mercator tiles. The call gives `forward` and `inverse` (degrees and meters on a sphere of 6,371,008.8 m) and
  `glsl`, the body of `forward` in GLSL. The optional `definition` lets the worker renderer build the converter
  through `importScriptInWorkers`; without it, the map draws on the main thread ([#2864]).
- Both entries: the pitch goes up to 180, where a pitch above 90 looks up, and the map center can have a height: the
  description field `centerElevation` of `@map-jr/map-jr-gl`, and `setCenterElevation`, `setCenterClampedToGround`
  and the options `elevation` and `centerClampedToGround` of the compat entry ([#1842]). The camera stays at or above
  sea level, as in MapLibre GL JS ([#2273]). The camera has a roll ([#2714]), and compat `jumpTo` reads `elevation`
  ([#2131]).
- `@map-jr/map-jr-gl`: `interactive` takes an object of gestures, such as `{scrollZoom: false}`, to turn off single
  gestures ([#2500]), and `update()` changes it ([#2411]).
- `@map-jr/map-jr-gl`: `onError` of the description gets a second argument `{sourceId}` (the type `MapErrorInfo`)
  when the error belongs to a source, also in the Vue and React components ([#2032]).
- `@map-jr/map-jr-gl`: the popup of `overlay()` takes `closeButton`, `closeOnClick`, and `offset` for each anchor (the
  type `PopupOffset`) ([#2374]). `MapOverlay` of Vue and React shows the default pin when it has no content, and its
  prop `color` sets the color of the pin ([#2377]).
- `@map-jr/map-jr-gl`: the entry exports the types `ColorScheme`, `Renderer`, `SpriteInput`, `StylePair`, `Gestures`
  and `MapErrorInfo` of the description ([#2371], [#2405]).
- `@map-jr/map-jr-gl/server`: `firstViewOptions(description)` gives the options of `renderFirstView` for a description
  ([#2517]). A first view with a pitch is drawn with the projection of the map, up to `maxPitch` of the description
  ([#2563], [#2792]). The SVG groups each layer in an element with `data-layer` ([#2388]).
- Both entries: the map reads `text-writing-mode` (CJK labels in columns, [#2728]), the blend modes of style
  specification 26.11 in `*-layer-blend` ([#2768]), the colors `oklab()`, `oklch()` ([#2766]) and
  `color(display-p3 …)` ([#2838]), the expressions `interpolate-oklab` and `interpolate-oklch` ([#2766]),
  `raster-fade-duration` ([#1895]), `vertical-align` of `format` ([#2167]), the expressions `within` and `distance` ([#1972]), and the legacy layer property `ref`
  ([#2033]).
- Both entries: a vector source with `sparse: true` draws the nearest ancestor tile in place of a tile that answers 404
  or that a PMTiles archive does not have ([#2847]).
- Both entries: a vector source with `encoding: 'mlt'` draws MapLibre Tiles, and its tile requests send
  `Accept: application/vnd.maplibre-tile` ([#2710], [#2787]).
- Both entries: `renderWorldCopies: false` draws one world ([#1875]). Labels along a line and the heatmap are drawn on
  the globe ([#1944], [#1991]).
- Both entries: a tile that expires (`Cache-Control: max-age`, `Expires`) is requested again, and the old tile stays
  drawn until the new one arrives ([#1985], [#2046], [#2158], [#2237]). The bounds in the header of a PMTiles archive
  limit the tile requests ([#1872]). The tile workers send the URL of the page as `Referer`, so
  tile.openstreetmap.org serves its tiles ([#2350]). `transformRequest` applies the `referrerPolicy` that it returns
  ([#2426]).
- Both entries: the paint properties of symbols and the height and base of fill extrusions change with a transition
  and without new tiles ([#2477]).
- `@map-jr/map-jr-gl/maplibre-compat`: a map that draws in a worker moves to the main thread at its first custom layer
  instead of refusing it ([#1987], [#2120], [#2162], [#2169], [#2614]).
- `@map-jr/map-jr-gl/maplibre-compat`: images that draw themselves (`StyleImageInterface`) get `onAdd`, `render()`
  before each frame and `onRemove` ([#2126], [#2278], [#2294], [#2490]), and `render` can draw with WebGL
  (`StyleImageWebGLData`, [#2801]).
- Docs: the recipe [A polar map](docs/examples/polar-map.md) shows `addProjection` with EPSG:3413 ([#2856]), and the
  recipe "Switch between map styles" shows the light and dark forms and the terrain of Elevation ([#2868]).
- `@map-jr/map-jr-gl/maplibre-compat`: a source has `on`, `once`, `off` and `fire` with its own events ([#2004]).
  `setData` fires `sourcedata` with `sourceDataType` `metadata` and then `content`, and with `tile` for each tile that
  loads again ([#2048], [#2132]).
- `@map-jr/map-jr-gl/maplibre-compat`: the entry has more members of MapLibre GL JS: `getTransformRequest` ([#2769]),
  `cooperativeGestures.isBypassed(event)` ([#1837]), `setPadding` and `padding` of `Popup` ([#2197]),
  `setSubpixelPositioning` and `subpixelPositioning` of `Marker` ([#2159]), `setAnisotropicFilterPitch` ([#2011]), the
  exports `AJAXError`, `EdgeInsets`, `GeolocateEvent`, `prewarm` and `clearPrewarmedResources` ([#1920]), the source
  classes and `Event` as values for `instanceof` and `new` ([#1908]), every method of `Point` ([#1934]), and
  `_requestManager._transformRequestFn`, which the export plugin reads ([#2453]).
- `@map-jr/map-jr-gl/maplibre-compat`: `setVerticalFieldOfView` sets the field of view of the camera ([#1857]),
  `crossSourceCollisions: false` gives each source its own collision grid ([#2665]), `GeolocateControl` reads
  `zoomToUserAccuracy` and all of `fitBoundsOptions` ([#1891], [#1937]), and a failed request gives an `AJAXError` with
  `status` and `url` ([#2415]).
- `@map-jr/map-jr-gl/maplibre-compat`: the development build checks the style as MapLibre GL JS does: the required
  fields, the types of the values and of the expressions, the sources, the filters, `text-font`, `clusterProperties`,
  function stops, canvas sources and the values of `icon-image`, `text-field` and `text-variable-anchor-offset`
  ([#1831], [#1838], [#1847], [#2316], [#2359], [#2516], [#2553]). `setStyle` reads `validate` ([#2119]).

### Fixed

- Both entries, labels and icons: placement agrees more closely with MapLibre GL JS. Labels are drawn in the order of
  their layers, with the icons and then the text of each layer ([#2748], [#2753], [#2800]). The collision boxes follow
  MapLibre GL JS for padding, rotation, `icon-offset`, the bearing, the pitch and the globe, and boxes that touch
  collide ([#2031], [#2125], [#2155], [#2186], [#2456], [#2475], [#2504], [#2510], [#2521], [#2572], [#2622], [#2653],
  [#2657], [#2788]).
- Both entries, labels and icons: Labels of two tiles are placed in the tile order of MapLibre GL JS ([#2549]).
- Both entries, labels along a line: the anchors of an over-zoomed tile and on the globe ([#1878], [#1945], [#2506]),
  the spacing of labels with the same text ([#1884]), `text-max-angle` over 3/5 em ([#2654], [#2713]), `line-center`
  ([#2654]), `text-anchor` ([#2717]), the space that the text takes ([#2497]), `text-translate` ([#2518], [#2539]), the
  glyph size at a pitch ([#2645]), the text color and size of format sections ([#2433]), and an icon with text on a
  curved line ([#1964]).
- Both entries, labels along a line: A line label on the globe is hidden when its line reaches behind the horizon, and
  placed as MapLibre GL JS places it near the horizon and the poles ([#2183], [#2556], [#2684]).
- Both entries, text: line breaks follow MapLibre GL JS after hyphens, slashes and images, between Thai words, and with
  the letter spacing ([#2599], [#2786]). A label keeps an empty line and drops control characters ([#2607]). A tall
  image in a formatted text makes room ([#2706]), a coalesce of images in a format section draws the image ([#2112]), a
  negative `text-letter-spacing` draws ([#2708]), `text-radial-offset` applies to a fixed `text-anchor` ([#2726]), and
  the point label of a line is anchored at its first point ([#2670]).
- Both entries, text: The halo, the edge of the glyphs on the ground and the composite text and icon sizes are drawn as
  in MapLibre GL JS ([#2671], [#2727], [#2737]). The GPU computes the distance fields of glyphs, so Firefox no longer
  stops the map while the page thread is busy ([#1853]).
- Both entries, icons: `icon-offset` turns with the icon ([#2056]), a fitted icon keeps its fixed parts and is placed as
  in MapLibre GL JS ([#2655], [#2687]), a stretched sprite icon no longer reads the next image ([#2689]), plain icons of
  a still map are sharp ([#2666]), map-aligned icons and text lie on the sphere of the globe ([#2156], [#2191], [#2290],
  [#2296], [#2305], [#2335]), and the shape of text and icons on the ground stays in the flat projections ([#2808]).
- Both entries, icons: Symbol translates move in tile units on a pitched map ([#2150]).
- Both entries, lines: joins, caps, dashes, gaps, offsets and edges are drawn as in MapLibre GL JS ([#1980], [#2059],
  [#2074], [#2113], [#2139], [#2172], [#2184], [#2216], [#2285], [#2306], [#2317], [#2442], [#2531]). `line-pattern`
  spans the whole stroke ([#2565]), a `line-gradient` with `step` keeps hard steps ([#2540]), and `line-progress` is
  measured along the full line ([#2036]). A data expression applies to each feature for `line-offset`,
  `line-gap-width`, `line-blur`, `line-cap` and `line-dasharray` ([#1883], [#1903], [#1939], [#2537], [#2641]).
- Both entries, fills, circles and other layers: a data-driven `fill-outline-color` is drawn for each feature, and a
  transparent one draws no edges ([#2734], [#2779]). `fill-pattern` takes the `fill-opacity` of each feature, its edges
  come after all its fills, and a sort key keeps the order of patterns ([#2040], [#2107], [#2742]).
  `fill-extrusion-opacity` for each feature makes a building translucent ([#2785]), and an extrusion draws only the
  outside of its walls and is left out when it lies wholly in the buffer of a tile ([#2320], [#2471]).
- Both entries, fills, circles and other layers: A data expression applies to each feature for the circle stroke and
  blur and for `heatmap-radius` ([#1943], [#1965], [#1990]). A heatmap on a pitched map lies on the map ([#2482],
  [#2631]), a `background-pattern` lies on the ground ([#2528]), the multiply blend shows over transparent pixels
  ([#2741]), and `anchor` of `light` takes a zoom expression ([#1874]).
- Both entries, fills, circles and other layers: Composite paint values and properties of zoom and feature follow their
  zoom curve between whole zooms, and a zoom-and-property function applies its base ([#2062], [#2783], [#2790]). An
  over-zoomed tile evaluates properties at its own zoom ([#2028]).
- Both entries, expressions and filters: a `step` or `interpolate` input that is not a number gives the default of the
  property ([#1905]). Legacy filters read the feature id for `$id` in `has`, always pass `$type` there, and compare
  `null` and mixed types as MapLibre GL JS does ([#1913], [#1978]).
- Both entries, GeoJSON: rings keep their last point, each part of a MultiPolygon is an outer ring, and rings are
  wound as in geojson-vt ([#1894], [#2170], [#2206]). Lines, fills and buildings keep the precision of MapLibre GL JS
  ([#2551], [#2560]), and a building across a tile edge stands at one height on terrain ([#2286]).
- Both entries, pitched maps: the tile cover, the far plane, the background under the sky and `unproject` near and
  above the horizon follow MapLibre GL JS ([#1899], [#1966], [#2129], [#2209], [#2281], [#2299]). Raster, hillshade and
  color-relief tiles are snapped to whole pixels at rest ([#1936], [#2498]), and each pixel of a fill or line at a
  tile edge comes from one tile ([#2463], [#2494]). An image source with a concave shape or a strong foreshortening is
  drawn as in MapLibre GL JS ([#2103], [#2192]).
- Both entries, 3D terrain: the terrain mesh has 128 cells ([#2797]), the elevation textures have a border from their
  neighbors ([#2325]), the drape is filtered anisotropically ([#2503]), and the terrain is drawn when the center has no
  elevation tile ([#2270]). A failed or slow elevation tile of the center no longer holds the map or drops draped layers
  ([#2615]), and an elevation tile that cannot be decoded or answers 404 is final ([#2122], [#2146]).
- Both entries, 3D terrain: Fills, lines and extrusions stand on the ground ([#2182], [#2542]), `getBounds` takes the
  corners on the plane of the center ([#1918]), the far plane takes the lowest ground ([#2311]), and a rotate drag turns
  around the point that the camera looks at ([#2066]).
- Both entries, globe: the tile levels are those of MapLibre GL JS 6.17 ([#1906]). The pole caps are filled, also with
  3D terrain, and the seams between tiles of two zooms are closed ([#2143], [#2535], [#2660], [#2683]). `unproject`
  gives the latitude of the sphere past 85.05° ([#2111], [#2142]). `*-translate` applies ([#2010]), circles with
  `circle-pitch-alignment: map` lie in the tangent plane ([#1896]), and an image source ends at its corners ([#1979]).
  The compat camera functions follow the sphere ([#2009]).
- Both entries, globe: A fit of bounds is the one that the map draws on the globe and in the flat projections, and it
  takes the bearing ([#2367], [#2807]).
- Both entries, queries: `queryRenderedFeatures` finds a feature where it is drawn, as MapLibre GL JS does. Symbols are
  found on the collision boxes of placement, and hidden labels and icons are not found ([#1892], [#1956], [#2065],
  [#2084], [#2097], [#2227], [#2283], [#2322], [#2479], [#2489], [#2543], [#2602], [#2224]). Lines are found within half
  their width, with their own width, gap and offset, and a default width of 1 pixel ([#1999], [#2067], [#2093], [#2147],
  [#2390]).
- Both entries, queries: Circles, lines and fills are found where `*-translate` and a size from the data draw them, also
  past the edge of a tile and on a tilted map ([#1909], [#1940], [#1974], [#2086], [#2127], [#2166], [#2178], [#2239],
  [#2264], [#2288], [#2292], [#2437], [#2647]). On the globe the tiles of a query cover the rectangle, and text on a
  line is found where its glyphs are drawn ([#2076], [#2493]). The query keeps the old visibility and filter of a layer
  until `idle` ([#2534]).
- Both entries, queries: The compat array at once takes symbol layers from the engine's answer, and a style change keeps
  the kept answers ([#2361], [#2617]). `off()` and `unsubscribe()` of a layer listener remove the first match ([#2440]).
- Both entries, gestures: a pinch turns around the center of the fingers, keeps panning, continues with inertia and ends
  at the lift of its first finger ([#2674], [#2677], [#2682], [#2811]). A drag applies its moves once per frame, inertia
  is measured per frame and turns north within `bearingSnap`, and a rotate drag ends once ([#1845], [#1869], [#1912],
  [#1952], [#2137]). Ctrl + drag pans when `dragRotate` is disabled ([#2782]).
- Both entries, gestures: The start events of each axis come before the first move ([#2640]), and a gesture ends once
  ([#2659]). The worker renderer follows each drag, puts the camera where it ended, and snaps north from the current
  bearing ([#2161], [#2199], [#2219], [#2228], [#2380]). A `jumpTo` from a drag listener continues the drag from the new
  camera ([#2204]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: `bearingSnap` is read in `snapToNorth` and at the end of a rotate
  gesture ([#1832], [#2117], [#2248]). `isActive()` of the handlers follows MapLibre GL JS ([#1833]). A gesture and a
  camera move during it end with the events of MapLibre GL JS ([#2600]), and an `easeTo` or `flyTo` during a drag fires
  `movestart` and `moveend` ([#2525]).
- `@map-jr/map-jr-gl/maplibre-compat`, the camera: `setVerticalFieldOfView` keeps a running movement ([#2123]),
  `setTransformCameraUpdate` applies before each frame and is called only when the camera changes ([#1946], [#2213]),
  and an `easeTo` cut by a lost WebGL context ends at its target ([#2399], [#2514]). `Marker` rounds its position as
  MapLibre GL JS does ([#2225], [#2639]), `pitchAlignment: 'map'` lays it on the ground ([#1971]), and a bare left or
  right popup anchor is chosen as in MapLibre GL JS ([#2214]).
- Both entries, tiles: a failed tile fires one `error`, at its first failed request, and a failed reload fires one
  `error` with its source ([#2071], [#2083]). A raster tile error has the prefix and the source, a tile that cannot be
  decoded is final, and a reload that answers 404 marks the tile missing ([#2106], [#2195]).
- Both entries, tiles: Raster tiles are decoded in the tile workers and sent to the GPU within the budget of a frame, so
  a fast zoom no longer holds frames in WebKit ([#2082], [#2085]). A contour tile with too many crossings has no lines
  and warns ([#2073]). The compat map fires no tile `sourcedata` for the overview tile ([#2205]).
- Both entries, frames: the renderer draws only the parts of a tile that are in view ([#2583]). A map at rest stops
  drawing after the extra frame ([#2559], [#2799]), and the first `idle` after a custom layer waits for a frame that
  drew it ([#2207]).
- Both entries, images: an SVG file from a URL has the size of its `viewBox` ([#2834]). A relative image URL of
  `metadata["map-jr:images"]` is read against the URL of the style ([#2832]), each image of a coalesce of images is
  requested ([#2835]), and a `var` in the params of an image is replaced by its `let` ([#2831]). `hasImage` and
  `listImages` count the icons of the sprites ([#2436]). A change of `sprite` in `update()` loads the new sprite only
  ([#2379]).
- Both entries, images: `addImage` with pixels of the wrong length throws (compat) or rejects with E2233, and so does an
  image of the description ([#2240], [#2352]). A relative URL of the compat `fonts` is read against the page ([#2444]),
  and the faces of the fonts are given to the browser in their order ([#2495]).
- `@map-jr/map-jr-gl/server`: a relative style image URL is read against the style ([#2837]). The renderer applies
  `line-offset`, `circle-stroke-opacity`, the `line-cap` and the `fill-outline-color` of each feature and the square cap
  of dashed lines as MapLibre GL JS does ([#2176], [#2291], [#2370], [#2376], [#2646], [#2781]). It overlaps raster
  tiles to remove seams ([#2382]), warns for each layer that it leaves out (hillshade, heatmap, color-relief, patterns)
  ([#2465], [#2472]), and rejects a style without layers with a message ([#2365]).
- `@map-jr/map-jr-gl/server`: `renderElement` writes each attribute once and merges a `style` attribute of any letter
  case ([#2402], [#2408]). The first view has no `style` attribute when a nonce is set ([#2541]), and it stays visible
  in a browser without WebGL2 ([#2387]).
- `@map-jr/map-jr-gl/controls` and the compat controls: the pictures of `styles()` show the area of the map, clicks work
  in Safari, and the list has square pictures with the name below ([#2774], [#2823]). The control sheet goes to the root
  of the map and replaces a sheet that `style-src` blocked ([#2515], [#2536]). Controls follow page CSS for
  `.maplibregl-ctrl-icon` that loads later and set the state classes `ctrl-shrink` and `ctrl-terrain-enabled` ([#1839],
  [#1860]). The label of `TerrainControl` follows `setTerrain` and `setStyle` ([#1835]).
- `@map-jr/map-jr-gl/controls` and the compat controls: `ScaleControl` measures between two unprojected positions and
  writes a no-break space before the unit ([#2039], [#2789]). The scale bar and the heights of terrain and extrusions
  use the earth radius of MapLibre GL JS, which makes them 0.11% larger ([#1989]).
- Both entries, text: a `text-field` is cut to its first 1000 characters, with the warning E2732, so that a very long
  label does not stall the tile workers. MapLibre GL JS shapes the whole text ([#2843]).
- Both entries, Parcel 2: the worker file and its parts run, where a GeoJSON source drew nothing ([#2841]).
- Both entries, gestures: the zoom inertia of a pinch eases from the zoom of the map, so the map no longer zooms about
  0.1 after the fingers lift ([#2852]).
- Both entries, 3D terrain: raster tiles of the other world copies are drawn on the ground of their copy ([#2857]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` of a map with `projection: {type: 'identity'}` draws the background on the
  world square only ([#2845]).
- `@map-jr/map-jr-gl/vue`: removing a `MapOverlay` no longer throws an `insertBefore` error ([#2410]).
- Messages: a mistake that had no message gets one in the development build. These are `update()` with the description
  object that the map has ([#2466]), a paint property in `layout` or a layout property in `paint` ([#2384]), the zoom
  curves and the `before` of the layers of an edited style ([#2353], [#2406]), a `color-relief-color` that is not
  `interpolate` or has more than 2048 stops ([#1932]), and style properties that have no effect ([#1871], [#1897],
  [#1973]).
- Messages: the compat `new Map()` warns in the development build for a misspelled option and for an option of the drag
  handlers ([#1855], [#2363]).
- Messages: the texts of E1009 (it names `text-pitch-alignment: "map"`), E2033 and E71729 are corrected ([#2862]). The
  development build warns for a `styles()` entry that has `colorScheme` without the final "s" ([#2866]). E277 (a
  PMTiles server that ignores Range requests) shows its text and no longer a `TypeError` ([#2859]).
- `symbol-avoid-edges` has no effect, as in MapLibre GL JS, and the development build says so ([#1882]).
- Size: the worker file, the page scripts and `server.js` are smaller ([#1797], [#1960], [#2043], [#2389], [#2398]).
  The compat download is 1,994 bytes smaller and the download of the main entry 582 bytes smaller, and the standalone
  files contain the worker source once, which makes each about 148 KB smaller when gzipped ([#2859]). A GeoJSON tile of
  a long ring is built faster ([#2153]).

[#1797]: https://github.com/map-jr/map-jr-gl/pull/1797
[#1831]: https://github.com/map-jr/map-jr-gl/pull/1831
[#1832]: https://github.com/map-jr/map-jr-gl/pull/1832
[#1833]: https://github.com/map-jr/map-jr-gl/pull/1833
[#1835]: https://github.com/map-jr/map-jr-gl/pull/1835
[#1837]: https://github.com/map-jr/map-jr-gl/pull/1837
[#1838]: https://github.com/map-jr/map-jr-gl/pull/1838
[#1839]: https://github.com/map-jr/map-jr-gl/pull/1839
[#1842]: https://github.com/map-jr/map-jr-gl/pull/1842
[#1845]: https://github.com/map-jr/map-jr-gl/pull/1845
[#1846]: https://github.com/map-jr/map-jr-gl/pull/1846
[#1847]: https://github.com/map-jr/map-jr-gl/pull/1847
[#1853]: https://github.com/map-jr/map-jr-gl/pull/1853
[#1855]: https://github.com/map-jr/map-jr-gl/pull/1855
[#1857]: https://github.com/map-jr/map-jr-gl/pull/1857
[#1860]: https://github.com/map-jr/map-jr-gl/pull/1860
[#1869]: https://github.com/map-jr/map-jr-gl/pull/1869
[#1871]: https://github.com/map-jr/map-jr-gl/pull/1871
[#1872]: https://github.com/map-jr/map-jr-gl/pull/1872
[#1874]: https://github.com/map-jr/map-jr-gl/pull/1874
[#1875]: https://github.com/map-jr/map-jr-gl/pull/1875
[#1877]: https://github.com/map-jr/map-jr-gl/pull/1877
[#1878]: https://github.com/map-jr/map-jr-gl/pull/1878
[#1879]: https://github.com/map-jr/map-jr-gl/pull/1879
[#1882]: https://github.com/map-jr/map-jr-gl/pull/1882
[#1883]: https://github.com/map-jr/map-jr-gl/pull/1883
[#1884]: https://github.com/map-jr/map-jr-gl/pull/1884
[#1891]: https://github.com/map-jr/map-jr-gl/pull/1891
[#1892]: https://github.com/map-jr/map-jr-gl/pull/1892
[#1894]: https://github.com/map-jr/map-jr-gl/pull/1894
[#1895]: https://github.com/map-jr/map-jr-gl/pull/1895
[#1896]: https://github.com/map-jr/map-jr-gl/pull/1896
[#1897]: https://github.com/map-jr/map-jr-gl/pull/1897
[#1898]: https://github.com/map-jr/map-jr-gl/pull/1898
[#1899]: https://github.com/map-jr/map-jr-gl/pull/1899
[#1900]: https://github.com/map-jr/map-jr-gl/pull/1900
[#1903]: https://github.com/map-jr/map-jr-gl/pull/1903
[#1905]: https://github.com/map-jr/map-jr-gl/pull/1905
[#1906]: https://github.com/map-jr/map-jr-gl/pull/1906
[#1908]: https://github.com/map-jr/map-jr-gl/pull/1908
[#1909]: https://github.com/map-jr/map-jr-gl/pull/1909
[#1912]: https://github.com/map-jr/map-jr-gl/pull/1912
[#1913]: https://github.com/map-jr/map-jr-gl/pull/1913
[#1918]: https://github.com/map-jr/map-jr-gl/pull/1918
[#1920]: https://github.com/map-jr/map-jr-gl/pull/1920
[#1923]: https://github.com/map-jr/map-jr-gl/pull/1923
[#1932]: https://github.com/map-jr/map-jr-gl/pull/1932
[#1934]: https://github.com/map-jr/map-jr-gl/pull/1934
[#1936]: https://github.com/map-jr/map-jr-gl/pull/1936
[#1937]: https://github.com/map-jr/map-jr-gl/pull/1937
[#1939]: https://github.com/map-jr/map-jr-gl/pull/1939
[#1940]: https://github.com/map-jr/map-jr-gl/pull/1940
[#1943]: https://github.com/map-jr/map-jr-gl/pull/1943
[#1944]: https://github.com/map-jr/map-jr-gl/pull/1944
[#1945]: https://github.com/map-jr/map-jr-gl/pull/1945
[#1946]: https://github.com/map-jr/map-jr-gl/pull/1946
[#1947]: https://github.com/map-jr/map-jr-gl/pull/1947
[#1952]: https://github.com/map-jr/map-jr-gl/pull/1952
[#1956]: https://github.com/map-jr/map-jr-gl/pull/1956
[#1960]: https://github.com/map-jr/map-jr-gl/pull/1960
[#1964]: https://github.com/map-jr/map-jr-gl/pull/1964
[#1965]: https://github.com/map-jr/map-jr-gl/pull/1965
[#1966]: https://github.com/map-jr/map-jr-gl/pull/1966
[#1971]: https://github.com/map-jr/map-jr-gl/pull/1971
[#1972]: https://github.com/map-jr/map-jr-gl/pull/1972
[#1973]: https://github.com/map-jr/map-jr-gl/pull/1973
[#1974]: https://github.com/map-jr/map-jr-gl/pull/1974
[#1978]: https://github.com/map-jr/map-jr-gl/pull/1978
[#1979]: https://github.com/map-jr/map-jr-gl/pull/1979
[#1980]: https://github.com/map-jr/map-jr-gl/pull/1980
[#1985]: https://github.com/map-jr/map-jr-gl/pull/1985
[#1987]: https://github.com/map-jr/map-jr-gl/pull/1987
[#1989]: https://github.com/map-jr/map-jr-gl/pull/1989
[#1990]: https://github.com/map-jr/map-jr-gl/pull/1990
[#1991]: https://github.com/map-jr/map-jr-gl/pull/1991
[#1999]: https://github.com/map-jr/map-jr-gl/pull/1999
[#2004]: https://github.com/map-jr/map-jr-gl/pull/2004
[#2009]: https://github.com/map-jr/map-jr-gl/pull/2009
[#2010]: https://github.com/map-jr/map-jr-gl/pull/2010
[#2011]: https://github.com/map-jr/map-jr-gl/pull/2011
[#2023]: https://github.com/map-jr/map-jr-gl/pull/2023
[#2028]: https://github.com/map-jr/map-jr-gl/pull/2028
[#2031]: https://github.com/map-jr/map-jr-gl/pull/2031
[#2032]: https://github.com/map-jr/map-jr-gl/pull/2032
[#2033]: https://github.com/map-jr/map-jr-gl/pull/2033
[#2034]: https://github.com/map-jr/map-jr-gl/pull/2034
[#2036]: https://github.com/map-jr/map-jr-gl/pull/2036
[#2039]: https://github.com/map-jr/map-jr-gl/pull/2039
[#2040]: https://github.com/map-jr/map-jr-gl/pull/2040
[#2043]: https://github.com/map-jr/map-jr-gl/pull/2043
[#2046]: https://github.com/map-jr/map-jr-gl/pull/2046
[#2048]: https://github.com/map-jr/map-jr-gl/pull/2048
[#2056]: https://github.com/map-jr/map-jr-gl/pull/2056
[#2059]: https://github.com/map-jr/map-jr-gl/pull/2059
[#2062]: https://github.com/map-jr/map-jr-gl/pull/2062
[#2065]: https://github.com/map-jr/map-jr-gl/pull/2065
[#2066]: https://github.com/map-jr/map-jr-gl/pull/2066
[#2067]: https://github.com/map-jr/map-jr-gl/pull/2067
[#2071]: https://github.com/map-jr/map-jr-gl/pull/2071
[#2073]: https://github.com/map-jr/map-jr-gl/pull/2073
[#2074]: https://github.com/map-jr/map-jr-gl/pull/2074
[#2076]: https://github.com/map-jr/map-jr-gl/pull/2076
[#2081]: https://github.com/map-jr/map-jr-gl/pull/2081
[#2082]: https://github.com/map-jr/map-jr-gl/pull/2082
[#2083]: https://github.com/map-jr/map-jr-gl/pull/2083
[#2084]: https://github.com/map-jr/map-jr-gl/pull/2084
[#2085]: https://github.com/map-jr/map-jr-gl/pull/2085
[#2086]: https://github.com/map-jr/map-jr-gl/pull/2086
[#2093]: https://github.com/map-jr/map-jr-gl/pull/2093
[#2097]: https://github.com/map-jr/map-jr-gl/pull/2097
[#2103]: https://github.com/map-jr/map-jr-gl/pull/2103
[#2106]: https://github.com/map-jr/map-jr-gl/pull/2106
[#2107]: https://github.com/map-jr/map-jr-gl/pull/2107
[#2111]: https://github.com/map-jr/map-jr-gl/pull/2111
[#2112]: https://github.com/map-jr/map-jr-gl/pull/2112
[#2113]: https://github.com/map-jr/map-jr-gl/pull/2113
[#2117]: https://github.com/map-jr/map-jr-gl/pull/2117
[#2119]: https://github.com/map-jr/map-jr-gl/pull/2119
[#2120]: https://github.com/map-jr/map-jr-gl/pull/2120
[#2122]: https://github.com/map-jr/map-jr-gl/pull/2122
[#2123]: https://github.com/map-jr/map-jr-gl/pull/2123
[#2125]: https://github.com/map-jr/map-jr-gl/pull/2125
[#2126]: https://github.com/map-jr/map-jr-gl/pull/2126
[#2127]: https://github.com/map-jr/map-jr-gl/pull/2127
[#2129]: https://github.com/map-jr/map-jr-gl/pull/2129
[#2130]: https://github.com/map-jr/map-jr-gl/pull/2130
[#2131]: https://github.com/map-jr/map-jr-gl/pull/2131
[#2132]: https://github.com/map-jr/map-jr-gl/pull/2132
[#2137]: https://github.com/map-jr/map-jr-gl/pull/2137
[#2139]: https://github.com/map-jr/map-jr-gl/pull/2139
[#2142]: https://github.com/map-jr/map-jr-gl/pull/2142
[#2143]: https://github.com/map-jr/map-jr-gl/pull/2143
[#2145]: https://github.com/map-jr/map-jr-gl/pull/2145
[#2146]: https://github.com/map-jr/map-jr-gl/pull/2146
[#2147]: https://github.com/map-jr/map-jr-gl/pull/2147
[#2150]: https://github.com/map-jr/map-jr-gl/pull/2150
[#2153]: https://github.com/map-jr/map-jr-gl/pull/2153
[#2155]: https://github.com/map-jr/map-jr-gl/pull/2155
[#2156]: https://github.com/map-jr/map-jr-gl/pull/2156
[#2158]: https://github.com/map-jr/map-jr-gl/pull/2158
[#2159]: https://github.com/map-jr/map-jr-gl/pull/2159
[#2161]: https://github.com/map-jr/map-jr-gl/pull/2161
[#2162]: https://github.com/map-jr/map-jr-gl/pull/2162
[#2164]: https://github.com/map-jr/map-jr-gl/pull/2164
[#2165]: https://github.com/map-jr/map-jr-gl/pull/2165
[#2166]: https://github.com/map-jr/map-jr-gl/pull/2166
[#2167]: https://github.com/map-jr/map-jr-gl/pull/2167
[#2169]: https://github.com/map-jr/map-jr-gl/pull/2169
[#2170]: https://github.com/map-jr/map-jr-gl/pull/2170
[#2172]: https://github.com/map-jr/map-jr-gl/pull/2172
[#2176]: https://github.com/map-jr/map-jr-gl/pull/2176
[#2178]: https://github.com/map-jr/map-jr-gl/pull/2178
[#2182]: https://github.com/map-jr/map-jr-gl/pull/2182
[#2183]: https://github.com/map-jr/map-jr-gl/pull/2183
[#2184]: https://github.com/map-jr/map-jr-gl/pull/2184
[#2186]: https://github.com/map-jr/map-jr-gl/pull/2186
[#2191]: https://github.com/map-jr/map-jr-gl/pull/2191
[#2192]: https://github.com/map-jr/map-jr-gl/pull/2192
[#2195]: https://github.com/map-jr/map-jr-gl/pull/2195
[#2196]: https://github.com/map-jr/map-jr-gl/pull/2196
[#2197]: https://github.com/map-jr/map-jr-gl/pull/2197
[#2199]: https://github.com/map-jr/map-jr-gl/pull/2199
[#2204]: https://github.com/map-jr/map-jr-gl/pull/2204
[#2205]: https://github.com/map-jr/map-jr-gl/pull/2205
[#2206]: https://github.com/map-jr/map-jr-gl/pull/2206
[#2207]: https://github.com/map-jr/map-jr-gl/pull/2207
[#2209]: https://github.com/map-jr/map-jr-gl/pull/2209
[#2213]: https://github.com/map-jr/map-jr-gl/pull/2213
[#2214]: https://github.com/map-jr/map-jr-gl/pull/2214
[#2216]: https://github.com/map-jr/map-jr-gl/pull/2216
[#2219]: https://github.com/map-jr/map-jr-gl/pull/2219
[#2224]: https://github.com/map-jr/map-jr-gl/pull/2224
[#2225]: https://github.com/map-jr/map-jr-gl/pull/2225
[#2227]: https://github.com/map-jr/map-jr-gl/pull/2227
[#2228]: https://github.com/map-jr/map-jr-gl/pull/2228
[#2229]: https://github.com/map-jr/map-jr-gl/pull/2229
[#2237]: https://github.com/map-jr/map-jr-gl/pull/2237
[#2239]: https://github.com/map-jr/map-jr-gl/pull/2239
[#2240]: https://github.com/map-jr/map-jr-gl/pull/2240
[#2248]: https://github.com/map-jr/map-jr-gl/pull/2248
[#2250]: https://github.com/map-jr/map-jr-gl/pull/2250
[#2257]: https://github.com/map-jr/map-jr-gl/pull/2257
[#2259]: https://github.com/map-jr/map-jr-gl/pull/2259
[#2264]: https://github.com/map-jr/map-jr-gl/pull/2264
[#2270]: https://github.com/map-jr/map-jr-gl/pull/2270
[#2273]: https://github.com/map-jr/map-jr-gl/pull/2273
[#2278]: https://github.com/map-jr/map-jr-gl/pull/2278
[#2280]: https://github.com/map-jr/map-jr-gl/pull/2280
[#2281]: https://github.com/map-jr/map-jr-gl/pull/2281
[#2283]: https://github.com/map-jr/map-jr-gl/pull/2283
[#2285]: https://github.com/map-jr/map-jr-gl/pull/2285
[#2286]: https://github.com/map-jr/map-jr-gl/pull/2286
[#2288]: https://github.com/map-jr/map-jr-gl/pull/2288
[#2290]: https://github.com/map-jr/map-jr-gl/pull/2290
[#2291]: https://github.com/map-jr/map-jr-gl/pull/2291
[#2292]: https://github.com/map-jr/map-jr-gl/pull/2292
[#2294]: https://github.com/map-jr/map-jr-gl/pull/2294
[#2296]: https://github.com/map-jr/map-jr-gl/pull/2296
[#2298]: https://github.com/map-jr/map-jr-gl/pull/2298
[#2299]: https://github.com/map-jr/map-jr-gl/pull/2299
[#2304]: https://github.com/map-jr/map-jr-gl/pull/2304
[#2305]: https://github.com/map-jr/map-jr-gl/pull/2305
[#2306]: https://github.com/map-jr/map-jr-gl/pull/2306
[#2311]: https://github.com/map-jr/map-jr-gl/pull/2311
[#2312]: https://github.com/map-jr/map-jr-gl/pull/2312
[#2316]: https://github.com/map-jr/map-jr-gl/pull/2316
[#2317]: https://github.com/map-jr/map-jr-gl/pull/2317
[#2320]: https://github.com/map-jr/map-jr-gl/pull/2320
[#2322]: https://github.com/map-jr/map-jr-gl/pull/2322
[#2325]: https://github.com/map-jr/map-jr-gl/pull/2325
[#2335]: https://github.com/map-jr/map-jr-gl/pull/2335
[#2350]: https://github.com/map-jr/map-jr-gl/pull/2350
[#2352]: https://github.com/map-jr/map-jr-gl/pull/2352
[#2353]: https://github.com/map-jr/map-jr-gl/pull/2353
[#2355]: https://github.com/map-jr/map-jr-gl/pull/2355
[#2359]: https://github.com/map-jr/map-jr-gl/pull/2359
[#2361]: https://github.com/map-jr/map-jr-gl/pull/2361
[#2363]: https://github.com/map-jr/map-jr-gl/pull/2363
[#2365]: https://github.com/map-jr/map-jr-gl/pull/2365
[#2367]: https://github.com/map-jr/map-jr-gl/pull/2367
[#2370]: https://github.com/map-jr/map-jr-gl/pull/2370
[#2371]: https://github.com/map-jr/map-jr-gl/pull/2371
[#2374]: https://github.com/map-jr/map-jr-gl/pull/2374
[#2376]: https://github.com/map-jr/map-jr-gl/pull/2376
[#2377]: https://github.com/map-jr/map-jr-gl/pull/2377
[#2379]: https://github.com/map-jr/map-jr-gl/pull/2379
[#2380]: https://github.com/map-jr/map-jr-gl/pull/2380
[#2382]: https://github.com/map-jr/map-jr-gl/pull/2382
[#2384]: https://github.com/map-jr/map-jr-gl/pull/2384
[#2387]: https://github.com/map-jr/map-jr-gl/pull/2387
[#2388]: https://github.com/map-jr/map-jr-gl/pull/2388
[#2389]: https://github.com/map-jr/map-jr-gl/pull/2389
[#2390]: https://github.com/map-jr/map-jr-gl/pull/2390
[#2391]: https://github.com/map-jr/map-jr-gl/pull/2391
[#2398]: https://github.com/map-jr/map-jr-gl/pull/2398
[#2399]: https://github.com/map-jr/map-jr-gl/pull/2399
[#2402]: https://github.com/map-jr/map-jr-gl/pull/2402
[#2405]: https://github.com/map-jr/map-jr-gl/pull/2405
[#2406]: https://github.com/map-jr/map-jr-gl/pull/2406
[#2407]: https://github.com/map-jr/map-jr-gl/pull/2407
[#2408]: https://github.com/map-jr/map-jr-gl/pull/2408
[#2410]: https://github.com/map-jr/map-jr-gl/pull/2410
[#2411]: https://github.com/map-jr/map-jr-gl/pull/2411
[#2414]: https://github.com/map-jr/map-jr-gl/pull/2414
[#2415]: https://github.com/map-jr/map-jr-gl/pull/2415
[#2416]: https://github.com/map-jr/map-jr-gl/pull/2416
[#2420]: https://github.com/map-jr/map-jr-gl/pull/2420
[#2426]: https://github.com/map-jr/map-jr-gl/pull/2426
[#2427]: https://github.com/map-jr/map-jr-gl/pull/2427
[#2432]: https://github.com/map-jr/map-jr-gl/pull/2432
[#2433]: https://github.com/map-jr/map-jr-gl/pull/2433
[#2436]: https://github.com/map-jr/map-jr-gl/pull/2436
[#2437]: https://github.com/map-jr/map-jr-gl/pull/2437
[#2440]: https://github.com/map-jr/map-jr-gl/pull/2440
[#2441]: https://github.com/map-jr/map-jr-gl/pull/2441
[#2442]: https://github.com/map-jr/map-jr-gl/pull/2442
[#2444]: https://github.com/map-jr/map-jr-gl/pull/2444
[#2445]: https://github.com/map-jr/map-jr-gl/pull/2445
[#2447]: https://github.com/map-jr/map-jr-gl/pull/2447
[#2450]: https://github.com/map-jr/map-jr-gl/pull/2450
[#2453]: https://github.com/map-jr/map-jr-gl/pull/2453
[#2456]: https://github.com/map-jr/map-jr-gl/pull/2456
[#2458]: https://github.com/map-jr/map-jr-gl/pull/2458
[#2459]: https://github.com/map-jr/map-jr-gl/pull/2459
[#2463]: https://github.com/map-jr/map-jr-gl/pull/2463
[#2465]: https://github.com/map-jr/map-jr-gl/pull/2465
[#2466]: https://github.com/map-jr/map-jr-gl/pull/2466
[#2468]: https://github.com/map-jr/map-jr-gl/pull/2468
[#2471]: https://github.com/map-jr/map-jr-gl/pull/2471
[#2472]: https://github.com/map-jr/map-jr-gl/pull/2472
[#2475]: https://github.com/map-jr/map-jr-gl/pull/2475
[#2477]: https://github.com/map-jr/map-jr-gl/pull/2477
[#2479]: https://github.com/map-jr/map-jr-gl/pull/2479
[#2480]: https://github.com/map-jr/map-jr-gl/pull/2480
[#2482]: https://github.com/map-jr/map-jr-gl/pull/2482
[#2485]: https://github.com/map-jr/map-jr-gl/pull/2485
[#2489]: https://github.com/map-jr/map-jr-gl/pull/2489
[#2490]: https://github.com/map-jr/map-jr-gl/pull/2490
[#2493]: https://github.com/map-jr/map-jr-gl/pull/2493
[#2494]: https://github.com/map-jr/map-jr-gl/pull/2494
[#2495]: https://github.com/map-jr/map-jr-gl/pull/2495
[#2497]: https://github.com/map-jr/map-jr-gl/pull/2497
[#2498]: https://github.com/map-jr/map-jr-gl/pull/2498
[#2499]: https://github.com/map-jr/map-jr-gl/pull/2499
[#2500]: https://github.com/map-jr/map-jr-gl/pull/2500
[#2501]: https://github.com/map-jr/map-jr-gl/pull/2501
[#2503]: https://github.com/map-jr/map-jr-gl/pull/2503
[#2504]: https://github.com/map-jr/map-jr-gl/pull/2504
[#2506]: https://github.com/map-jr/map-jr-gl/pull/2506
[#2510]: https://github.com/map-jr/map-jr-gl/pull/2510
[#2514]: https://github.com/map-jr/map-jr-gl/pull/2514
[#2515]: https://github.com/map-jr/map-jr-gl/pull/2515
[#2516]: https://github.com/map-jr/map-jr-gl/pull/2516
[#2517]: https://github.com/map-jr/map-jr-gl/pull/2517
[#2518]: https://github.com/map-jr/map-jr-gl/pull/2518
[#2521]: https://github.com/map-jr/map-jr-gl/pull/2521
[#2525]: https://github.com/map-jr/map-jr-gl/pull/2525
[#2526]: https://github.com/map-jr/map-jr-gl/pull/2526
[#2528]: https://github.com/map-jr/map-jr-gl/pull/2528
[#2531]: https://github.com/map-jr/map-jr-gl/pull/2531
[#2534]: https://github.com/map-jr/map-jr-gl/pull/2534
[#2535]: https://github.com/map-jr/map-jr-gl/pull/2535
[#2536]: https://github.com/map-jr/map-jr-gl/pull/2536
[#2537]: https://github.com/map-jr/map-jr-gl/pull/2537
[#2539]: https://github.com/map-jr/map-jr-gl/pull/2539
[#2540]: https://github.com/map-jr/map-jr-gl/pull/2540
[#2541]: https://github.com/map-jr/map-jr-gl/pull/2541
[#2542]: https://github.com/map-jr/map-jr-gl/pull/2542
[#2543]: https://github.com/map-jr/map-jr-gl/pull/2543
[#2548]: https://github.com/map-jr/map-jr-gl/pull/2548
[#2549]: https://github.com/map-jr/map-jr-gl/pull/2549
[#2551]: https://github.com/map-jr/map-jr-gl/pull/2551
[#2553]: https://github.com/map-jr/map-jr-gl/pull/2553
[#2556]: https://github.com/map-jr/map-jr-gl/pull/2556
[#2559]: https://github.com/map-jr/map-jr-gl/pull/2559
[#2560]: https://github.com/map-jr/map-jr-gl/pull/2560
[#2561]: https://github.com/map-jr/map-jr-gl/pull/2561
[#2563]: https://github.com/map-jr/map-jr-gl/pull/2563
[#2565]: https://github.com/map-jr/map-jr-gl/pull/2565
[#2572]: https://github.com/map-jr/map-jr-gl/pull/2572
[#2583]: https://github.com/map-jr/map-jr-gl/pull/2583
[#2599]: https://github.com/map-jr/map-jr-gl/pull/2599
[#2600]: https://github.com/map-jr/map-jr-gl/pull/2600
[#2602]: https://github.com/map-jr/map-jr-gl/pull/2602
[#2607]: https://github.com/map-jr/map-jr-gl/pull/2607
[#2614]: https://github.com/map-jr/map-jr-gl/pull/2614
[#2615]: https://github.com/map-jr/map-jr-gl/pull/2615
[#2617]: https://github.com/map-jr/map-jr-gl/pull/2617
[#2622]: https://github.com/map-jr/map-jr-gl/pull/2622
[#2631]: https://github.com/map-jr/map-jr-gl/pull/2631
[#2639]: https://github.com/map-jr/map-jr-gl/pull/2639
[#2640]: https://github.com/map-jr/map-jr-gl/pull/2640
[#2641]: https://github.com/map-jr/map-jr-gl/pull/2641
[#2645]: https://github.com/map-jr/map-jr-gl/pull/2645
[#2646]: https://github.com/map-jr/map-jr-gl/pull/2646
[#2647]: https://github.com/map-jr/map-jr-gl/pull/2647
[#2653]: https://github.com/map-jr/map-jr-gl/pull/2653
[#2654]: https://github.com/map-jr/map-jr-gl/pull/2654
[#2655]: https://github.com/map-jr/map-jr-gl/pull/2655
[#2657]: https://github.com/map-jr/map-jr-gl/pull/2657
[#2659]: https://github.com/map-jr/map-jr-gl/pull/2659
[#2660]: https://github.com/map-jr/map-jr-gl/pull/2660
[#2665]: https://github.com/map-jr/map-jr-gl/pull/2665
[#2666]: https://github.com/map-jr/map-jr-gl/pull/2666
[#2670]: https://github.com/map-jr/map-jr-gl/pull/2670
[#2671]: https://github.com/map-jr/map-jr-gl/pull/2671
[#2674]: https://github.com/map-jr/map-jr-gl/pull/2674
[#2677]: https://github.com/map-jr/map-jr-gl/pull/2677
[#2682]: https://github.com/map-jr/map-jr-gl/pull/2682
[#2683]: https://github.com/map-jr/map-jr-gl/pull/2683
[#2684]: https://github.com/map-jr/map-jr-gl/pull/2684
[#2687]: https://github.com/map-jr/map-jr-gl/pull/2687
[#2689]: https://github.com/map-jr/map-jr-gl/pull/2689
[#2706]: https://github.com/map-jr/map-jr-gl/pull/2706
[#2708]: https://github.com/map-jr/map-jr-gl/pull/2708
[#2710]: https://github.com/map-jr/map-jr-gl/pull/2710
[#2713]: https://github.com/map-jr/map-jr-gl/pull/2713
[#2714]: https://github.com/map-jr/map-jr-gl/pull/2714
[#2717]: https://github.com/map-jr/map-jr-gl/pull/2717
[#2726]: https://github.com/map-jr/map-jr-gl/pull/2726
[#2727]: https://github.com/map-jr/map-jr-gl/pull/2727
[#2728]: https://github.com/map-jr/map-jr-gl/pull/2728
[#2734]: https://github.com/map-jr/map-jr-gl/pull/2734
[#2737]: https://github.com/map-jr/map-jr-gl/pull/2737
[#2740]: https://github.com/map-jr/map-jr-gl/pull/2740
[#2741]: https://github.com/map-jr/map-jr-gl/pull/2741
[#2742]: https://github.com/map-jr/map-jr-gl/pull/2742
[#2748]: https://github.com/map-jr/map-jr-gl/pull/2748
[#2749]: https://github.com/map-jr/map-jr-gl/pull/2749
[#2753]: https://github.com/map-jr/map-jr-gl/pull/2753
[#2766]: https://github.com/map-jr/map-jr-gl/pull/2766
[#2768]: https://github.com/map-jr/map-jr-gl/pull/2768
[#2769]: https://github.com/map-jr/map-jr-gl/pull/2769
[#2772]: https://github.com/map-jr/map-jr-gl/pull/2772
[#2774]: https://github.com/map-jr/map-jr-gl/pull/2774
[#2779]: https://github.com/map-jr/map-jr-gl/pull/2779
[#2781]: https://github.com/map-jr/map-jr-gl/pull/2781
[#2782]: https://github.com/map-jr/map-jr-gl/pull/2782
[#2783]: https://github.com/map-jr/map-jr-gl/pull/2783
[#2785]: https://github.com/map-jr/map-jr-gl/pull/2785
[#2786]: https://github.com/map-jr/map-jr-gl/pull/2786
[#2787]: https://github.com/map-jr/map-jr-gl/pull/2787
[#2788]: https://github.com/map-jr/map-jr-gl/pull/2788
[#2789]: https://github.com/map-jr/map-jr-gl/pull/2789
[#2790]: https://github.com/map-jr/map-jr-gl/pull/2790
[#2792]: https://github.com/map-jr/map-jr-gl/pull/2792
[#2795]: https://github.com/map-jr/map-jr-gl/pull/2795
[#2797]: https://github.com/map-jr/map-jr-gl/pull/2797
[#2799]: https://github.com/map-jr/map-jr-gl/pull/2799
[#2800]: https://github.com/map-jr/map-jr-gl/pull/2800
[#2801]: https://github.com/map-jr/map-jr-gl/pull/2801
[#2803]: https://github.com/map-jr/map-jr-gl/pull/2803
[#2806]: https://github.com/map-jr/map-jr-gl/pull/2806
[#2807]: https://github.com/map-jr/map-jr-gl/pull/2807
[#2808]: https://github.com/map-jr/map-jr-gl/pull/2808
[#2811]: https://github.com/map-jr/map-jr-gl/pull/2811
[#2818]: https://github.com/map-jr/map-jr-gl/pull/2818
[#2823]: https://github.com/map-jr/map-jr-gl/pull/2823
[#2831]: https://github.com/map-jr/map-jr-gl/pull/2831
[#2832]: https://github.com/map-jr/map-jr-gl/pull/2832
[#2834]: https://github.com/map-jr/map-jr-gl/pull/2834
[#2835]: https://github.com/map-jr/map-jr-gl/pull/2835
[#2837]: https://github.com/map-jr/map-jr-gl/pull/2837
[#2838]: https://github.com/map-jr/map-jr-gl/pull/2838
[#2841]: https://github.com/map-jr/map-jr-gl/pull/2841
[#2843]: https://github.com/map-jr/map-jr-gl/pull/2843
[#2845]: https://github.com/map-jr/map-jr-gl/pull/2845
[#2847]: https://github.com/map-jr/map-jr-gl/pull/2847
[#2852]: https://github.com/map-jr/map-jr-gl/pull/2852
[#2856]: https://github.com/map-jr/map-jr-gl/pull/2856
[#2857]: https://github.com/map-jr/map-jr-gl/pull/2857
[#2859]: https://github.com/map-jr/map-jr-gl/pull/2859
[#2862]: https://github.com/map-jr/map-jr-gl/pull/2862
[#2864]: https://github.com/map-jr/map-jr-gl/pull/2864
[#2866]: https://github.com/map-jr/map-jr-gl/pull/2866
[#2868]: https://github.com/map-jr/map-jr-gl/pull/2868

## 0.11.0 (2026-11-24)

This entry covers the changes after 0.10.0 (the tag `v0.10.0`).

### Breaking changes

- `@map-jr/map-jr-gl/server`: `ImageOptions` of `renderToImage` has no `inlineImages`, and `renderToImage` always
  embeds the images. TypeScript code that passes `inlineImages` no longer compiles: remove the option. JavaScript code
  that passes it gets embedded images and a warning ([#1582]).
- `@map-jr/map-jr-gl/server`: `RenderOptions`, `FirstViewOptions` and `ImageOptions` are type aliases that take
  either `center` and `zoom` or `bounds`, so `bounds` alone now compiles. Code that wrote
  `interface X extends RenderOptions` extends `RenderOptionsBase` (or `FirstViewOptionsBase`, `ImageOptionsBase`)
  instead, or uses an intersection. Code that reads `center` or `zoom` from such a value gets `undefined` in the type
  ([#1639]).
- `@map-jr/map-jr-gl/server`: `renderToSVG`, `renderFirstView` and `renderToImage` reject options that have no view
  (neither `center` and `zoom` nor `bounds`) and a `width` or `height` that is not a number greater than 0. Before,
  they rendered an SVG with no view or with the value as written. Pass `center` and `zoom` or `bounds`, and pass the
  size as a number, for example `width: 800` and not `width: '800'` ([#1650], [#1670]).
- `@map-jr/map-jr-gl/controls`: `terrain()` requires its options with `source`. TypeScript code that calls `terrain()`
  with no argument, or with no `source`, no longer compiles. Such a control set a terrain with no source: write
  `terrain({source: '<id of the raster-dem source>'})` ([#1628]).
- Both entries: the second argument of `transformRequest` has the type `ResourceType` instead of `string`. A function
  whose second parameter accepts only some of the values of `ResourceType` no longer compiles: type it as
  `ResourceType` or `string` ([#1573]).
- `@map-jr/map-jr-gl/maplibre-compat`: `transformRequest` and custom protocols of `addProtocol` now also get the
  requests of `loadImage`, with the request type `Image`, as in MapLibre GL JS. A `transformRequest` function that
  changes every request now changes these too: return the request unchanged for the type `Image` if it must not
  ([#1638]).
- Both entries: a custom protocol of `addProtocol` gets the request type `image` for the images of `loadImage` and of
  `addImage` with a URL, for the sprite image and for an `image` source ([#1674]), and the type `arrayBuffer` for
  glyphs and font files ([#1691]), as in MapLibre GL JS. Before, the types were `arrayBuffer` and `json`. A protocol
  that branches on `request.type` must handle the new values. A protocol may now answer an image request with an
  `ImageBitmap`, and an answer with bytes still works.
- Both entries: the title and the `aria-label` of the button of the terrain control are "Enable terrain" and "Disable
  terrain" instead of "Toggle terrain". Code or tests that find the button by its old label must use the new ones
  ([#1581]).
- Documentation: the package ships the four folders of `docs/` (`guide`, `reference`, `recipes`, `migrate`), and the
  flat files such as `docs/api.md` are removed. A link or a prompt that names a flat file names the page of
  `docs/reference/` or `docs/guide/` instead, for example `docs/reference/map.md` and
  `docs/reference/description.md` for `docs/api.md` ([#1510]).
- Both entries: with `cooperativeGestures` on, two fingers pan, zoom and rotate the map and no longer change the
  pitch, so a touch does not tilt the map while the option is on. MapLibre GL JS tilts with three fingers there
  ([#1755]).

### New

- `@map-jr/map-jr-gl/controls`: the control `styles()` picks the style from a list with a picture of each style, drawn
  in the page ([#1519]). An entry can have a light and a dark form ([#1544]) and can set `terrain` and `globalState`
  ([#1550]). The pictures apply the `map-jr:ssr` overrides of the style, `preview.ssr: false` turns them off, and
  `preview.style` changes the style of a picture only ([#1560]). The list has the glass look of the other controls
  ([#1529]). Its code loads only when a map adds the control.
  The recipe `docs/recipes/styles.md` shows the control ([#1758]).
- `@map-jr/map-jr-gl`: an overlay has `patch(options)`, which changes only the options that it gets ([#1645]).
- `@map-jr/map-jr-gl`: `queryElevation` takes a second argument `{source, zoom}`, as in the compat entry ([#1623]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` and `renderFirstView` take `globalState`, and `renderElement` passes
  `globalState` of the description. A style whose default of the state `color-scheme` differs from the scheme now
  draws the scheme, as the map does ([#1611]).
- `@map-jr/map-jr-gl/vue`: the `ssr` prop passes `fontFamily` and a label (`ssr.label`, or else `Map.Title` of
  `locale`) to the server render ([#1617]).
- Both entries: expressions support the property types `colorArray` and `numberArray` of the hillshade lights
  ([#1632]).
- `@map-jr/map-jr-gl/controls`: `terrain()` in a map of the main API sets `terrain` of the description with `patch`
  and calls the new option `onTerrainChange` with the value, and its label follows the description ([#1663]). An
  application that passes `terrain` in its description keeps the value of `onTerrainChange`, or its next description
  replaces the click.
- `@map-jr/map-jr-gl/server`: `renderToSVG`, `renderFirstView` and `renderToImage` take `fitMaxZoom`, and the fit to
  `bounds` stops there, else at `maxZoom` of `renderFirstView`, else at 22, as the map does ([#1681]).
- `@map-jr/map-jr-gl`: the entry exports the type `ResourceType` of the second parameter of `transformRequest`
  ([#1754]).
- `@map-jr/map-jr-gl/maplibre-compat`: the constructor reads `pixelRatio` ([#1621]), `GeolocateControl` reads
  `fitBoundsOptions.maxZoom` ([#1580]), and `LogoControl` takes `{compact}` and `crossSourceCollisions` has
  a type. `compact` and `crossSourceCollisions: false` have no effect and warn once ([#1576], [#1619]).

### Fixed

- Both entries: a tile that fails with an HTTP 4xx status, or that a custom protocol or `transformRequest` rejects,
  is not requested again ([#1629]). A tile that failed four times is requested again every 15 s, in the background,
  while the view needs it ([#1636]).
- Both entries: after a lost WebGL context, the new engine keeps the padding, the fonts of `addFonts` and, in the
  compat entry, the constrain function and the tile cover parameters ([#1655]).
- Both entries: `toBlob()` waits for a style that is still loading ([#1635]), a query leaves out the features of a
  layer removed while it runs ([#1642]), and `idle` with 3D terrain waits for the raster tiles drawn on the ground
  ([#1521]). `idle` waits for an overview tile that stands in for a failed tile while it waits between its first
  retries ([#1750]). Text along a line on steep 3D terrain is no longer mirrored ([#1548]).
- `@map-jr/map-jr-gl`: a change of `terrain` alone in `update()` or `patch()` no longer loads the style again, so the
  map reaches `idle` sooner and requests no style or TileJSON ([#1677]).
- `@map-jr/map-jr-gl/maplibre-compat`: `cameraForBounds`, `fitBounds` and `fitScreenCoordinates` honor `bearing` and
  `offset` as MapLibre GL JS does, and `cameraForBounds` returns the bearing ([#1673]). The mouse wheel snaps the zoom
  to `zoomSnap`; a trackpad and a pinch do not snap, as in MapLibre GL JS ([#1676]).
- Both entries: a `null` source or layer of a style is left out with an `error`, and the rest of the style is drawn
  ([#1613]). A source with no `tiles` and no `url` gives an `error` to each map that uses it, not only to the first
  ([#1646]). Font names with `Thin`, `Hairline`, `Extra Light` and `Ultra Light` get the weights 100 and 200
  ([#1615]). A font URL that answers with an HTTP error reports the status ([#1598]).
- `@map-jr/map-jr-gl`: the controls of the description keep their place and identity. The order of the options does
  not change the key ([#1590]), a new `position` with the same key moves the control ([#1589]), a kept control takes
  the callbacks of the latest description ([#1627]), and two `custom()` controls with one key no longer make the map
  add the control again on each change ([#1666]).
- `@map-jr/map-jr-gl/server`: a style image hides the sprite image of its name ([#1614]), `renderElement` labels the
  first view with `Map.Title` of the locale ([#1624]), and the SVG writes `line-cap`, `line-join` and
  `line-miter-limit` of a style only as valid values ([#1670]). `renderElement` gives the element the `center` and
  `zoom` that fit `initialView.bounds`, so the live map starts at the view of the first view ([#1671]).
- `@map-jr/map-jr-gl/server`: the first view of `renderFirstView` is drawn at 1:1 and centered in an element of
  another size or shape, and it covers a larger element instead of leaving bands of the page; with `bounds` it has the
  size of the element ([#1665]). The SVG is now inside a box with `data-map-jr-ssr`: CSS or code that selects it as a
  direct child of the element (`#map > svg`) must use a descendant selector (`#map svg`) instead.
- Both entries: with `cooperativeGestures` on, a two-finger touch no longer shows the hint or fires
  `cooperativegestureprevented`, also when the fingers touch the map or lift one after the other ([#1755]).
- `@map-jr/map-jr-gl/vue`: the server render of the `ssr` prop passes `globalState` and `initialView.fitMaxZoom`, so
  the first view matches the live map ([#1756]).
- `@map-jr/map-jr-gl/vue`: the optional props of `MapJr` accept `null` in their types ([#1585]).
  `@map-jr/map-jr-gl/react`: the files start with `'use client'` ([#1578]).
- Messages: a mistake that had no message now gets one. In every build: a change of style with unsupported layer types
  ([#1618]), `addLayer` with an unknown type in the compat entry ([#1593]), a contour source with no `thresholds`
  ([#1612]), `configure({tileWorkers})` after the tile workers exist ([#1630]), options of the Nuxt module ([#1641]),
  and a `number-format` locale that is not text ([#1571]). In the development build: an unknown option of
  `overlay()`, `update()` and `patch()` ([#1660]), a duplicate control ([#1661]), `view` with `initialView.bounds`
  ([#1599]), an unknown paint or layout property of a layer, with the nearest name ([#1680]), and a misplaced
  `["zoom"]`, for which the compat entry fires MapLibre's `error` ([#1667]). The layers of an `update()` that go to
  the map as edits are checked at the call, not at the next `idle`, and get the check of `["zoom"]` too ([#1763]). A warning of
  an expression prints once on the page and not once per worker ([#1634]).
- Messages: the HTTP errors of the server renderer and of marker images ([#1572]) and the error of `queryElevation`
  without a `raster-dem` source ([#1597]) start with `[map-jr-gl]`. Messages and the labels of the `colorScheme()`
  control use US spelling ([#1563]). Code that matches the old texts must change.

[#1510]: https://github.com/map-jr/map-jr-gl/pull/1510
[#1519]: https://github.com/map-jr/map-jr-gl/pull/1519
[#1521]: https://github.com/map-jr/map-jr-gl/pull/1521
[#1529]: https://github.com/map-jr/map-jr-gl/pull/1529
[#1544]: https://github.com/map-jr/map-jr-gl/pull/1544
[#1548]: https://github.com/map-jr/map-jr-gl/pull/1548
[#1550]: https://github.com/map-jr/map-jr-gl/pull/1550
[#1560]: https://github.com/map-jr/map-jr-gl/pull/1560
[#1563]: https://github.com/map-jr/map-jr-gl/pull/1563
[#1571]: https://github.com/map-jr/map-jr-gl/pull/1571
[#1572]: https://github.com/map-jr/map-jr-gl/pull/1572
[#1573]: https://github.com/map-jr/map-jr-gl/pull/1573
[#1576]: https://github.com/map-jr/map-jr-gl/pull/1576
[#1578]: https://github.com/map-jr/map-jr-gl/pull/1578
[#1580]: https://github.com/map-jr/map-jr-gl/pull/1580
[#1581]: https://github.com/map-jr/map-jr-gl/pull/1581
[#1582]: https://github.com/map-jr/map-jr-gl/pull/1582
[#1585]: https://github.com/map-jr/map-jr-gl/pull/1585
[#1589]: https://github.com/map-jr/map-jr-gl/pull/1589
[#1590]: https://github.com/map-jr/map-jr-gl/pull/1590
[#1593]: https://github.com/map-jr/map-jr-gl/pull/1593
[#1597]: https://github.com/map-jr/map-jr-gl/pull/1597
[#1598]: https://github.com/map-jr/map-jr-gl/pull/1598
[#1599]: https://github.com/map-jr/map-jr-gl/pull/1599
[#1611]: https://github.com/map-jr/map-jr-gl/pull/1611
[#1612]: https://github.com/map-jr/map-jr-gl/pull/1612
[#1613]: https://github.com/map-jr/map-jr-gl/pull/1613
[#1614]: https://github.com/map-jr/map-jr-gl/pull/1614
[#1615]: https://github.com/map-jr/map-jr-gl/pull/1615
[#1617]: https://github.com/map-jr/map-jr-gl/pull/1617
[#1618]: https://github.com/map-jr/map-jr-gl/pull/1618
[#1619]: https://github.com/map-jr/map-jr-gl/pull/1619
[#1621]: https://github.com/map-jr/map-jr-gl/pull/1621
[#1623]: https://github.com/map-jr/map-jr-gl/pull/1623
[#1624]: https://github.com/map-jr/map-jr-gl/pull/1624
[#1627]: https://github.com/map-jr/map-jr-gl/pull/1627
[#1628]: https://github.com/map-jr/map-jr-gl/pull/1628
[#1629]: https://github.com/map-jr/map-jr-gl/pull/1629
[#1630]: https://github.com/map-jr/map-jr-gl/pull/1630
[#1632]: https://github.com/map-jr/map-jr-gl/pull/1632
[#1634]: https://github.com/map-jr/map-jr-gl/pull/1634
[#1635]: https://github.com/map-jr/map-jr-gl/pull/1635
[#1636]: https://github.com/map-jr/map-jr-gl/pull/1636
[#1638]: https://github.com/map-jr/map-jr-gl/pull/1638
[#1639]: https://github.com/map-jr/map-jr-gl/pull/1639
[#1641]: https://github.com/map-jr/map-jr-gl/pull/1641
[#1642]: https://github.com/map-jr/map-jr-gl/pull/1642
[#1645]: https://github.com/map-jr/map-jr-gl/pull/1645
[#1646]: https://github.com/map-jr/map-jr-gl/pull/1646
[#1650]: https://github.com/map-jr/map-jr-gl/pull/1650
[#1655]: https://github.com/map-jr/map-jr-gl/pull/1655
[#1660]: https://github.com/map-jr/map-jr-gl/pull/1660
[#1661]: https://github.com/map-jr/map-jr-gl/pull/1661
[#1663]: https://github.com/map-jr/map-jr-gl/pull/1663
[#1665]: https://github.com/map-jr/map-jr-gl/pull/1665
[#1666]: https://github.com/map-jr/map-jr-gl/pull/1666
[#1667]: https://github.com/map-jr/map-jr-gl/pull/1667
[#1670]: https://github.com/map-jr/map-jr-gl/pull/1670
[#1671]: https://github.com/map-jr/map-jr-gl/pull/1671
[#1673]: https://github.com/map-jr/map-jr-gl/pull/1673
[#1674]: https://github.com/map-jr/map-jr-gl/pull/1674
[#1676]: https://github.com/map-jr/map-jr-gl/pull/1676
[#1677]: https://github.com/map-jr/map-jr-gl/pull/1677
[#1680]: https://github.com/map-jr/map-jr-gl/pull/1680
[#1681]: https://github.com/map-jr/map-jr-gl/pull/1681
[#1691]: https://github.com/map-jr/map-jr-gl/pull/1691
[#1750]: https://github.com/map-jr/map-jr-gl/pull/1750
[#1754]: https://github.com/map-jr/map-jr-gl/pull/1754
[#1755]: https://github.com/map-jr/map-jr-gl/pull/1755
[#1756]: https://github.com/map-jr/map-jr-gl/pull/1756
[#1758]: https://github.com/map-jr/map-jr-gl/pull/1758
[#1763]: https://github.com/map-jr/map-jr-gl/pull/1763

## 0.10.0 (2026-11-22)

This entry covers the changes after 0.9.0 (the tag `v0.9.0`).

### Breaking changes

- `@map-jr/map-jr-gl`: `terrain: null` in the description draws a flat map, also when the style has a `terrain`, as
  `setTerrain(null)` does in MapLibre GL JS. No field, or `undefined`, keeps the terrain of the style. Code that passed
  `null` to keep the terrain of the style leaves the field out instead ([#1105]).
- `@map-jr/map-jr-gl`: the options of a fit of `bounds` in `initialView`, `moveTo` and `fitBounds` are now
  `fitPadding` and `fitMaxZoom`. `padding` and `maxZoom` there have no effect, and the development build warns and
  names the new option. `padding` and `maxZoom` of the description keep their meaning ([#1147]).

### New

- Both entries: on the globe, 3D terrain is drawn on the sphere ([#1458]), `fill-extrusion` layers are drawn and
  follow the curve of the sphere ([#1441], [#1477]), custom layers get the projection data of the globe ([#1451]),
  and the sky is drawn around the globe ([#1479]).
- Both entries: sources of type `video` and `canvas` are drawn, with `play`, `pause`, `seek`, `getVideo` and
  `getCanvas` in the compat entry ([#1448], [#1452]). Their code loads only when a map has such a source.
- Both entries: a `fill-pattern` or `line-pattern` that reads feature properties draws the image of each feature
  ([#1443]), and an SDF image as `fill-pattern` takes the color of `fill-color` ([#1455]).
- Both entries: `promoteId` on a vector source gives the id of each feature, so feature state works on such a source
  ([#1439]).
- `@map-jr/map-jr-gl/maplibre-compat`: `createTileMesh` ([#1475]), `map.style.projection.subdivisionGranularity`
  ([#1464]), and `Hash`, `config`, `Evented`, `EXTENT` and three types that the Svelte wrappers import ([#1374]).
- `@map-jr/map-jr-gl/server`: the first view has the controls and the attribution, and the map takes over without a
  flash ([#1397]).

### Fixed

- Both entries: with 3D terrain, the heights come from the full elevation image, so `queryTerrainElevation` and the
  height of the camera agree with MapLibre GL JS within 5 % ([#1478]). This makes the grid of heights 256 KB for
  each elevation tile instead of 64 KB.
- Both entries: when the camera would be inside 3D terrain, it rises and the pitch and zoom are solved again, as in
  MapLibre GL JS, and pitch and rotate gestures keep their values ([#1487]). The horizon of the sky and the fog at a
  high pitch agree with MapLibre GL JS. `getPitch()` and `getZoom()` return the solved values.
- Both entries: an elevation tile whose heights have arrived is kept, so the camera no longer moves back and forth and
  the map reaches `idle` ([#1470]).
- Both entries: a fill layer with `fill-pattern` draws its antialiased edges in the pattern, and `fill-translate`
  applies to it ([#1476], [#1466]). With `fill-antialias: false`, a fill draws no outline, also with a
  `fill-outline-color`, as in MapLibre GL JS ([#1476]).
- Both entries: `idle` and `toBlob` wait for the picture of an image source ([#1467]), `toBlob` no longer makes
  `loaded()` false in other `idle` listeners ([#1474]), and a removed image or video source frees its texture
  ([#1473]).
- Both entries: a vector source with `encoding: 'mlt'` gives a `[map-jr-gl]` warning instead of drawing nothing in
  silence ([#1440]). MapLibre Tiles are not decoded yet.
- Both entries: a failed request and an HTTP error status of a style, sprite, source or image give a `[map-jr-gl]`
  message that names the resource and the URL ([#1376], [#1402]).
- Both entries: the geometry of a rendered or queried feature has the GeoJSON geometry types ([#1403]), the locale key
  `Map.Title` sets the `aria-label` of the canvas ([#1401]), and the rules of the controls are not restyled by element
  rules of the page ([#1363]).
- `@map-jr/map-jr-gl`: a view in the URL overrides `initialView.bounds` ([#1390]), the first fit of
  `initialView.bounds` leaves out the padding of the description ([#1378]), `scale()` without `position` goes to the
  bottom left ([#1383]), a GeoJSON source whose id is a key of `data` needs no data of its own ([#1382]), and
  `update()` keeps a camera animation when `padding` goes from 0 to unset ([#1354]).
- `@map-jr/map-jr-gl`: in the development build, `update()` with a view of an earlier movement warns that it is
  ignored ([#1381]), and the `hoverState` warning gives advice that fits the type of the source ([#1395]).
- `@map-jr/map-jr-gl/maplibre-compat`: a layer `mouseleave` fires when the pointer leaves the canvas ([#1400]), and
  `map.style` exists before `load` and `map.transform` has the camera, so svelte-maplibre-gl starts ([#1387]).

[#1105]: https://github.com/map-jr/map-jr-gl/pull/1105
[#1147]: https://github.com/map-jr/map-jr-gl/pull/1147
[#1354]: https://github.com/map-jr/map-jr-gl/pull/1354
[#1363]: https://github.com/map-jr/map-jr-gl/pull/1363
[#1374]: https://github.com/map-jr/map-jr-gl/pull/1374
[#1376]: https://github.com/map-jr/map-jr-gl/pull/1376
[#1378]: https://github.com/map-jr/map-jr-gl/pull/1378
[#1381]: https://github.com/map-jr/map-jr-gl/pull/1381
[#1382]: https://github.com/map-jr/map-jr-gl/pull/1382
[#1383]: https://github.com/map-jr/map-jr-gl/pull/1383
[#1387]: https://github.com/map-jr/map-jr-gl/pull/1387
[#1390]: https://github.com/map-jr/map-jr-gl/pull/1390
[#1395]: https://github.com/map-jr/map-jr-gl/pull/1395
[#1397]: https://github.com/map-jr/map-jr-gl/pull/1397
[#1400]: https://github.com/map-jr/map-jr-gl/pull/1400
[#1401]: https://github.com/map-jr/map-jr-gl/pull/1401
[#1402]: https://github.com/map-jr/map-jr-gl/pull/1402
[#1403]: https://github.com/map-jr/map-jr-gl/pull/1403
[#1439]: https://github.com/map-jr/map-jr-gl/pull/1439
[#1440]: https://github.com/map-jr/map-jr-gl/pull/1440
[#1441]: https://github.com/map-jr/map-jr-gl/pull/1441
[#1443]: https://github.com/map-jr/map-jr-gl/pull/1443
[#1448]: https://github.com/map-jr/map-jr-gl/pull/1448
[#1451]: https://github.com/map-jr/map-jr-gl/pull/1451
[#1452]: https://github.com/map-jr/map-jr-gl/pull/1452
[#1455]: https://github.com/map-jr/map-jr-gl/pull/1455
[#1458]: https://github.com/map-jr/map-jr-gl/pull/1458
[#1464]: https://github.com/map-jr/map-jr-gl/pull/1464
[#1466]: https://github.com/map-jr/map-jr-gl/pull/1466
[#1467]: https://github.com/map-jr/map-jr-gl/pull/1467
[#1470]: https://github.com/map-jr/map-jr-gl/pull/1470
[#1473]: https://github.com/map-jr/map-jr-gl/pull/1473
[#1474]: https://github.com/map-jr/map-jr-gl/pull/1474
[#1475]: https://github.com/map-jr/map-jr-gl/pull/1475
[#1476]: https://github.com/map-jr/map-jr-gl/pull/1476
[#1477]: https://github.com/map-jr/map-jr-gl/pull/1477
[#1478]: https://github.com/map-jr/map-jr-gl/pull/1478
[#1479]: https://github.com/map-jr/map-jr-gl/pull/1479
[#1487]: https://github.com/map-jr/map-jr-gl/pull/1487

## 0.9.0 (2026-11-19)

This entry covers the changes after 0.8.0 (the tag `v0.8.0`).

### Breaking changes

- Both entries: a layer filter that reads `["zoom"]` sees the over-zoomed zoom of a tile, as in MapLibre GL JS. Past
  the `maxzoom` of a source, a filter such as `[">=", ["zoom"], 15]` now passes, and `["<", ["zoom"], 15]` now hides
  its features from zoom 15. `queryRenderedFeatures` and `queryFeatures` return what the map draws there. In
  `@map-jr/map-jr-gl/server`, a render with a `tileZoomOffset` above 0 evaluates filters at the zoom of the render, so
  write a `map-jr:ssr` filter for that zoom and not for the zoom of the tiles ([#993]).
- Both entries: a value of `text-anchor`, `icon-anchor`, `text-justify` or `text-transform` that is not one of the
  values of the specification gives the default, as in MapLibre GL JS. Write a value from the specification
  ([#1026]).
- Both entries: `text-keep-upright: false` is read, so labels along lines that run to the west are drawn upside down,
  as in MapLibre GL JS. Leave the property out to keep them upright ([#1070]).
- Both entries: with `symbol-z-order` `auto` and `text-allow-overlap` or `icon-allow-overlap`, the symbols of a layer
  are drawn in the order of their position on the screen. Set `symbol-z-order` to `source` to keep the order of the
  data ([#1074]).
- Both entries: a changed paint value moves from the old value to the new one over 300 ms, as in MapLibre GL JS, and
  `idle` waits for the end. Set `transition` of the style (or the `*-transition` of the property) to
  `{"duration": 0, "delay": 0}` to change the value at once ([#970]).
- `@map-jr/map-jr-gl/maplibre-compat`: `updateImage` takes two arguments, as in MapLibre GL JS. Leave out the third
  argument (`options`); the image keeps the options of `addImage` ([#956]). Pixels that the page changes after
  `updateImage` and before the end of the task are sent as they are at the end of the task ([#980]).
- `@map-jr/map-jr-gl/maplibre-compat`: a GeoJSON source without the option `buffer` clips its features 128 px past the
  tile edge, as in MapLibre GL JS, where it clipped them 16 px past the edge. `@map-jr/map-jr-gl` keeps 16 px. Pass
  `buffer` to the source to choose the distance ([#1097]).

### New

- Both entries: paint transitions, as in MapLibre GL JS ([#970]). Symbol layers, fill-extrusion layers and
  `fill-outline-color` change at once.
- Both entries: `text-pitch-alignment` and `icon-pitch-alignment` are read, so symbols can lie on the ground of a
  tilted map ([#1062], [#1077]). `text-keep-upright` and `icon-keep-upright` are read ([#1070]).
- Both entries: `fill-extrusion-pattern` draws its image on the walls and roofs of extrusions ([#1065]), and a GeoJSON
  source reads its `buffer` ([#1084]).
- Both entries: `raster-resampling`, `resampling` and `raster-layer-blend` are read. A `raster-fade-duration` other
  than 0 has no effect and warns once ([#1071]).
- Both entries: joins of lines follow `line-miter-limit` and `line-round-limit` ([#1068]), `icon-padding` takes one to
  four values ([#1088]), and `icon-halo-blur` is read ([#1041]).
- Both entries: a layer whose `visibility` is an expression of the global state is hidden with its tiles ([#1031]),
  and the attribution follows it ([#1090]).
- `@map-jr/map-jr-gl/maplibre-compat`: the map has `coveringTiles` ([#1042]), `calculateCameraOptionsFromTo` and two
  other camera methods ([#1030]). `setTransformConstrain` and the option `transformConstrain` limit the camera with
  `renderer: 'main'` ([#1049]). `setZoomSnap` and `setEventedParent` work ([#1037]), and `setSourceTileLodParams`
  changes the level of detail of a pitched view ([#1058]).
- `@map-jr/map-jr-gl/server`: `tileZoomOffset` builds the render from tiles of another zoom ([#989]). Path data that
  two line layers share is written once, with `<use>` ([#990]).
- Both entries: the development build warns about a nested or repeated zoom curve ([#1086]).

### Fixed

- Both entries: a map in a `display: none` container fires `load` and `idle`, as in MapLibre GL JS ([#1055]).
- Both entries: the fill-extrusion layers of a frame share one depth buffer ([#1038]), and SDF icons are not snapped
  to pixels, so their halo sits where MapLibre GL JS draws it ([#1041]).
- Both entries: a zoom or feature expression in `text-font`, `text-variable-anchor`, `*-allow-overlap` and the other
  properties of kind `raw` is evaluated, where it was taken as a literal value ([#1034]).
- Both entries: `text-variable-anchor` tries the anchors in the order of MapLibre GL JS ([#1046]). Text along a line
  is not drawn when its required icon is not placed ([#1082]), and an icon along a line is not dropped because of its
  own bent text ([#1078]).
- Both entries: a new order of the layers keeps the tiles ([#975]). `updateImage` copies pixels of the same size into
  the texture in place ([#956]) and sends the pixels once per task ([#980]).
- Both entries: with the worker renderer, `idle` waits until the canvas has the size of the last resize ([#958]). In
  WebKit, `toBlob` and reads of the canvas at `idle` give the drawn map ([#969], [#1014]).
- Both entries: a rotate drag whose moves come less than 16 ms apart has inertia ([#946]).
- `@map-jr/map-jr-gl/maplibre-compat`: `removeSource` drops the `setSourceTileLodParams` values of the source
  ([#1075]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` lays symbols with a ground frame on the ground of a pitched map
  ([#1073]), draws images inside `format` text ([#1081]), and writes no paths for a layer that draws nothing at the
  zoom ([#988]).

[#946]: https://github.com/map-jr/map-jr-gl/pull/946
[#956]: https://github.com/map-jr/map-jr-gl/pull/956
[#958]: https://github.com/map-jr/map-jr-gl/pull/958
[#969]: https://github.com/map-jr/map-jr-gl/pull/969
[#970]: https://github.com/map-jr/map-jr-gl/pull/970
[#975]: https://github.com/map-jr/map-jr-gl/pull/975
[#980]: https://github.com/map-jr/map-jr-gl/pull/980
[#988]: https://github.com/map-jr/map-jr-gl/pull/988
[#989]: https://github.com/map-jr/map-jr-gl/pull/989
[#990]: https://github.com/map-jr/map-jr-gl/pull/990
[#993]: https://github.com/map-jr/map-jr-gl/pull/993
[#1014]: https://github.com/map-jr/map-jr-gl/pull/1014
[#1026]: https://github.com/map-jr/map-jr-gl/pull/1026
[#1030]: https://github.com/map-jr/map-jr-gl/pull/1030
[#1031]: https://github.com/map-jr/map-jr-gl/pull/1031
[#1034]: https://github.com/map-jr/map-jr-gl/pull/1034
[#1037]: https://github.com/map-jr/map-jr-gl/pull/1037
[#1038]: https://github.com/map-jr/map-jr-gl/pull/1038
[#1041]: https://github.com/map-jr/map-jr-gl/pull/1041
[#1042]: https://github.com/map-jr/map-jr-gl/pull/1042
[#1046]: https://github.com/map-jr/map-jr-gl/pull/1046
[#1049]: https://github.com/map-jr/map-jr-gl/pull/1049
[#1055]: https://github.com/map-jr/map-jr-gl/pull/1055
[#1058]: https://github.com/map-jr/map-jr-gl/pull/1058
[#1062]: https://github.com/map-jr/map-jr-gl/pull/1062
[#1065]: https://github.com/map-jr/map-jr-gl/pull/1065
[#1068]: https://github.com/map-jr/map-jr-gl/pull/1068
[#1070]: https://github.com/map-jr/map-jr-gl/pull/1070
[#1071]: https://github.com/map-jr/map-jr-gl/pull/1071
[#1073]: https://github.com/map-jr/map-jr-gl/pull/1073
[#1074]: https://github.com/map-jr/map-jr-gl/pull/1074
[#1075]: https://github.com/map-jr/map-jr-gl/pull/1075
[#1077]: https://github.com/map-jr/map-jr-gl/pull/1077
[#1078]: https://github.com/map-jr/map-jr-gl/pull/1078
[#1081]: https://github.com/map-jr/map-jr-gl/pull/1081
[#1082]: https://github.com/map-jr/map-jr-gl/pull/1082
[#1084]: https://github.com/map-jr/map-jr-gl/pull/1084
[#1086]: https://github.com/map-jr/map-jr-gl/pull/1086
[#1088]: https://github.com/map-jr/map-jr-gl/pull/1088
[#1090]: https://github.com/map-jr/map-jr-gl/pull/1090
[#1097]: https://github.com/map-jr/map-jr-gl/pull/1097

## 0.8.0 (2026-11-18)

This entry covers the changes after 0.7.0 (the tag `v0.7.0`).

### Breaking changes

- Both entries: text that the map draws with the fonts of the browser uses the CSS family list of `text-font`. This
  is all text of a style without `glyphs`. In a style with `glyphs`, it is the text that the glyph files cannot draw:
  a font stack or a range that the server does not have, a character missing from the files, and text that the
  browser must shape. A second or later name of `text-font` that exists on the system now draws in that font, where
  the map used `fontFamily`, and a name that is a generic family (`sans-serif`, `serif`, `monospace`) draws in that
  generic font. Leave such names out of `text-font` to keep the old fonts ([#934]).
- Both entries: two GeoJSON features with the same id are two query results, where the query returned only the first.
  Code that expected one result for each id must handle each feature ([#829]).
- `@map-jr/map-jr-gl/maplibre-compat`: `getSky()` returns the `sky` of the style, where it returned `undefined` for
  every style ([#901]). After `setSky(null)` it returns `null`, as in MapLibre GL JS. Code that tested
  `getSky() === undefined` must test for `null` ([#918]).
- Both entries: with the main renderer, `idle` after a resize comes one animation frame later ([#935]). In
  `@map-jr/map-jr-gl`, `state.hover` can come one frame later ([#909]).

### New

- Both entries: the sky of the style above the horizon and fog on 3D terrain, in Mercator ([#901]), and the
  atmosphere on the globe ([#911]).
- Both entries: the pitch goes up to 90 with `maxPitch` or `setMaxPitch`. The default stays 60, and a value above 90
  warns once and gives 90 ([#893]).
- `@map-jr/map-jr-gl/element`: the web component `<map-jr>`, with `renderElement` in `@map-jr/map-jr-gl/server`
  ([#845]). See [docs/element.md](docs/element.md).
- `@map-jr/map-jr-gl`: `getResolvedDescription()` returns the description with the style that the map loaded and the
  global state in effect ([#873]).
- `@map-jr/map-jr-gl`: `update()` applies a new order of layers, a new layer, and a change of `paint`, `layout`,
  `filter`, `minzoom` or `maxzoom` in place, without loading the style again ([#870], [#874], [#895], [#904]). The
  core map has `setLayerZoomRange` ([#904]).

### Fixed

- Both entries: a layer between two symbol layers draws over the labels before it, as in MapLibre GL JS ([#900]).
- Both entries: labels on a tilted map follow the perspective of their anchor in each frame between placements
  ([#921]), and a label whose anchor is behind the camera or too far is not drawn ([#925]).
- Both entries: all waiting tiles are uploaded in one frame before the first `idle` and at rest ([#894]), and 3D
  terrain is idle only when its elevation tiles have loaded ([#837]).
- Both entries: a failed source is requested once and fires `error` once, as in MapLibre GL JS ([#854]).
- Both entries: after a fallback to the main thread or a restart, the map uses the tile workers again ([#836]), the
  GeoJSON of `setData` reaches the engine ([#861]), and the images of the style stay images of the style and are drawn
  ([#867], [#883]).
- Both entries: the worker renderer draws while GeoJSON data changes in each frame ([#877]). The engine encodes a
  GeoJSON update once for all tile workers ([#891]), and `setData` keeps its own copy of a source object ([#869]).
- Both entries: in WebKit, the map answers a click in time, because a query wakes the tile workers ([#863]).
- Both entries: a map in a shadow root reads the focus and the fullscreen element from its root ([#865]).
- Both entries: a popup offset that is a `Point` or `{x, y}` moves the popup ([#906]). Escape returns the focus to the
  map from a button in a popup ([#846]), and a popup of `overlay()` opened from the keyboard takes the focus ([#868]).
- Both entries: `remove()` does not call `loseContext()` on a lost context ([#823]), a query that `remove()` rejects
  is not an unhandled rejection ([#835]), and `supported()` releases its WebGL2 probe context ([#833]).
- Both entries: a map that connects to the tile workers again closes its old tile ports ([#849]).
- Both entries: a frame moves the labels in place instead of making new objects for each label ([#892]).
- Both entries: a `text-font` name with "|", also in a `format` section, keeps its family, and the section keeps its
  color ([#941]).
- `@map-jr/map-jr-gl/maplibre-compat`: a click on a `Marker` fires `click` on the marker ([#907]), and a rotate drag
  has inertia ([#903]), as in MapLibre GL JS.

[#823]: https://github.com/map-jr/map-jr-gl/pull/823
[#829]: https://github.com/map-jr/map-jr-gl/pull/829
[#833]: https://github.com/map-jr/map-jr-gl/pull/833
[#835]: https://github.com/map-jr/map-jr-gl/pull/835
[#836]: https://github.com/map-jr/map-jr-gl/pull/836
[#837]: https://github.com/map-jr/map-jr-gl/pull/837
[#845]: https://github.com/map-jr/map-jr-gl/pull/845
[#846]: https://github.com/map-jr/map-jr-gl/pull/846
[#849]: https://github.com/map-jr/map-jr-gl/pull/849
[#854]: https://github.com/map-jr/map-jr-gl/pull/854
[#861]: https://github.com/map-jr/map-jr-gl/pull/861
[#863]: https://github.com/map-jr/map-jr-gl/pull/863
[#865]: https://github.com/map-jr/map-jr-gl/pull/865
[#867]: https://github.com/map-jr/map-jr-gl/pull/867
[#868]: https://github.com/map-jr/map-jr-gl/pull/868
[#869]: https://github.com/map-jr/map-jr-gl/pull/869
[#870]: https://github.com/map-jr/map-jr-gl/pull/870
[#873]: https://github.com/map-jr/map-jr-gl/pull/873
[#874]: https://github.com/map-jr/map-jr-gl/pull/874
[#877]: https://github.com/map-jr/map-jr-gl/pull/877
[#883]: https://github.com/map-jr/map-jr-gl/pull/883
[#891]: https://github.com/map-jr/map-jr-gl/pull/891
[#892]: https://github.com/map-jr/map-jr-gl/pull/892
[#893]: https://github.com/map-jr/map-jr-gl/pull/893
[#894]: https://github.com/map-jr/map-jr-gl/pull/894
[#895]: https://github.com/map-jr/map-jr-gl/pull/895
[#900]: https://github.com/map-jr/map-jr-gl/pull/900
[#901]: https://github.com/map-jr/map-jr-gl/pull/901
[#903]: https://github.com/map-jr/map-jr-gl/pull/903
[#904]: https://github.com/map-jr/map-jr-gl/pull/904
[#906]: https://github.com/map-jr/map-jr-gl/pull/906
[#907]: https://github.com/map-jr/map-jr-gl/pull/907
[#909]: https://github.com/map-jr/map-jr-gl/pull/909
[#911]: https://github.com/map-jr/map-jr-gl/pull/911
[#918]: https://github.com/map-jr/map-jr-gl/pull/918
[#921]: https://github.com/map-jr/map-jr-gl/pull/921
[#925]: https://github.com/map-jr/map-jr-gl/pull/925
[#934]: https://github.com/map-jr/map-jr-gl/pull/934
[#935]: https://github.com/map-jr/map-jr-gl/pull/935
[#941]: https://github.com/map-jr/map-jr-gl/pull/941

## 0.7.0 (2026-11-17)

This entry covers the changes after 0.6.0 (the tag `v0.6.0`).

### Breaking changes

- `@map-jr/map-jr-gl`: the state has no field `error`. `map.state.get().error` is `undefined`, and TypeScript rejects
  it. Write `onError` in the description or `map.listen('error', fn)` to get each error. In the adapters, use the
  `onError` prop of React and Svelte, and `@error` in Vue ([#734]).
- `@map-jr/map-jr-gl/server`: `renderToSVG` and `renderToImage` have one option `overrides` in place of
  `ssrOverrides`. Write `overrides: false` in place of `ssrOverrides: false`. In JavaScript the old option has no
  effect and gives no warning. `overrides: false` now also ignores `simplify` and `minSize` of
  `metadata["map-jr:ssr"]`, so its SVG can be larger. The `ssr` prop of the Vue component takes `overrides: false`
  too ([#731]).
- Both entries: a GeoJSON feature with a string `id` and no `promoteId` keeps that id in queries and for feature
  state, where it had `id: undefined`. A string of decimal digits that is a safe integer becomes the number (`'12'` is
  `12`), so `setFeatureState` for such a feature takes the number ([#633]).
- Both entries: a `background-pattern` that names no image, `""` included, draws nothing, as in MapLibre GL JS. Before,
  it drew `background-color`. Leave `background-pattern` unset to draw the color ([#741]).
- `@map-jr/map-jr-gl/maplibre-compat`: `setStyle` with a style equal to the current one (apart from the camera) fires
  no `style.load` and no `styledata`, as in MapLibre GL JS 6.17. A style that differs fires `style.load` once. Code
  that waited for the event after setting an equal style must not wait for it ([#801]).
- Both entries: Escape closes a popup that has a close button while the focus is inside it, and the popup stops the
  `keydown` event. A listener for Escape on an ancestor of such a popup no longer gets the event. Give the popup
  `closeButton: false` (in `@map-jr/map-jr-gl`, leave out `onClose`) to keep the old behavior ([#728]).
- `@map-jr/map-jr-gl/vue`: when the server render of the `ssr` prop fails, the component sends the page without the
  first view, and the map draws in the browser. The render no longer rejects, so an `errorHandler` or
  `onErrorCaptured` of the application does not get the error. Listen to the `error` event of the component
  ([#725]).
- Both entries: the map draws an image of `metadata["map-jr:images"]` only when a layer asks for it. `hasImage` of the
  core map is `false` for an image that no layer of the view names, an image URL is requested only then, and
  `styleimagemissing` is reported again after a new style for a name that is still missing ([#638]).

### New

- `@map-jr/map-jr-gl`: the description has `locale`, an object with the keys of MapLibre GL JS for the texts of the
  controls, the attribution, the popup and the hint of `cooperativeGestures`. The Vue component has the prop
  `locale` ([#746]). An open popup takes the texts of a new locale ([#815]).
- `@map-jr/map-jr-gl`: the development build warns once for each field that the description does not have, such as
  a misspelled `intialView` ([#742]).
- `@map-jr/map-jr-gl/maplibre-compat`: the map draws the images in `metadata["map-jr:images"]` of the style, as the
  main entry does ([#764]).
- `@map-jr/map-jr-gl/maplibre-compat`: `data` and `sourcedata` events carry `e.tile` for each tile that loads
  ([#771]), and `map.style` has `tileManagers` (and `sourceCaches`) with the `vectorLayerIds` of each source ([#803]).
  Maputnik reads both.
- Both entries: a style takes 500 images in `metadata["map-jr:images"]`, up from 200 ([#627]).

### Fixed

- Both entries: a map is idle sooner. The first `idle` does not wait 200 ms after the first camera ([#726]), a map
  with 3D terrain is idle when its tiles are drawn ([#736]), and a map with 3D terrain puts the center on the ground
  before its first `idle` ([#802]). A style with many images is idle as soon as one with a sprite ([#638]).
- Both entries: with the worker renderer, `idle` comes after the page shows the frame ([#745], [#756]).
- Both entries: a map that falls back from the worker renderer to the main thread warns only with
  `renderer: 'worker'`. With `'auto'` the development build writes the text with `console.info` ([#798]).
- Both entries: a map that fell back to the main thread fires `error` for a failed source once, finishes an `easeTo`
  that had started, and sets `touch-action` on the new canvas ([#806]).
- Both entries: after a lost WebGL context, the map finishes an `easeTo` that was running, for the time that is left
  ([#818]).
- Both entries: in Firefox, a worker no longer fails with "Failed to load worker script at blob:" when the URL was
  revoked before it loaded ([#797]).
- Both entries: a vector feature with no id comes once in query results, not once for each tile ([#755]).
- Both entries: an empty `sprite` is no sprite, so the map does not request the page's URL ([#761]).
- Both entries: the textures of color ramps are deleted when their layers go ([#749]).
- Both entries: the warnings of expressions keep at most 100 messages ([#737]).
- Both entries: touch screens get buttons of 44px again ([#727]), and a page rule for links does not color the
  attribution links ([#763]).
- `@map-jr/map-jr-gl/maplibre-compat`: the buttons of `NavigationControl` have a `maplibregl-ctrl-icon` span, so a
  page can restyle the icons ([#769]).
- `@map-jr/map-jr-gl/maplibre-compat`: `showTileBoundaries`, `showPadding`, `showCollisionBoxes` and
  `showOverdrawInspector` warn once when set to `true`, because they have no effect ([#754]).
- `@map-jr/map-jr-gl/maplibre-compat`: `querySourceFeatures` without `await` returns the last answer for the same
  source and options, where it was empty for a vector source ([#816]).
- The package: the subpath entries have types under `"moduleResolution": "node"` ([#740]).

[#627]: https://github.com/map-jr/map-jr-gl/pull/627
[#633]: https://github.com/map-jr/map-jr-gl/pull/633
[#638]: https://github.com/map-jr/map-jr-gl/pull/638
[#725]: https://github.com/map-jr/map-jr-gl/pull/725
[#726]: https://github.com/map-jr/map-jr-gl/pull/726
[#727]: https://github.com/map-jr/map-jr-gl/pull/727
[#728]: https://github.com/map-jr/map-jr-gl/pull/728
[#731]: https://github.com/map-jr/map-jr-gl/pull/731
[#734]: https://github.com/map-jr/map-jr-gl/pull/734
[#736]: https://github.com/map-jr/map-jr-gl/pull/736
[#737]: https://github.com/map-jr/map-jr-gl/pull/737
[#740]: https://github.com/map-jr/map-jr-gl/pull/740
[#741]: https://github.com/map-jr/map-jr-gl/pull/741
[#742]: https://github.com/map-jr/map-jr-gl/pull/742
[#745]: https://github.com/map-jr/map-jr-gl/pull/745
[#746]: https://github.com/map-jr/map-jr-gl/pull/746
[#749]: https://github.com/map-jr/map-jr-gl/pull/749
[#754]: https://github.com/map-jr/map-jr-gl/pull/754
[#755]: https://github.com/map-jr/map-jr-gl/pull/755
[#756]: https://github.com/map-jr/map-jr-gl/pull/756
[#761]: https://github.com/map-jr/map-jr-gl/pull/761
[#763]: https://github.com/map-jr/map-jr-gl/pull/763
[#764]: https://github.com/map-jr/map-jr-gl/pull/764
[#769]: https://github.com/map-jr/map-jr-gl/pull/769
[#771]: https://github.com/map-jr/map-jr-gl/pull/771
[#797]: https://github.com/map-jr/map-jr-gl/pull/797
[#798]: https://github.com/map-jr/map-jr-gl/pull/798
[#801]: https://github.com/map-jr/map-jr-gl/pull/801
[#802]: https://github.com/map-jr/map-jr-gl/pull/802
[#803]: https://github.com/map-jr/map-jr-gl/pull/803
[#806]: https://github.com/map-jr/map-jr-gl/pull/806
[#815]: https://github.com/map-jr/map-jr-gl/pull/815
[#816]: https://github.com/map-jr/map-jr-gl/pull/816
[#818]: https://github.com/map-jr/map-jr-gl/pull/818

## 0.6.0 (2026-11-17)

This entry covers the changes after 0.5.0 (the tag `v0.5.0`).

### Breaking changes

The first group changes the main API (`@map-jr/map-jr-gl`) and its adapters. A name or a field that is removed or
renamed has no alias.

- `@map-jr/map-jr-gl`: the type `MapSpec` is now `MapDescription`, and the type `MapHost` is now `MapInstance`, also in
  `@map-jr/map-jr-gl/react` and `@map-jr/map-jr-gl/svelte`. In `@map-jr/map-jr-gl/vue` and the Nuxt module,
  `useMapHost()` is now `useMapInstance()`, `useMapJr()` returns `{map, state}` in place of `{host, state}`, and the
  template ref and the default slot of `MapJr` have `map` in place of `host`. Write the new names ([#542]).
- `@map-jr/map-jr-gl`: the description has no field `extend`. Write its three parts as the root fields `sources`,
  `layers` and `terrain`. This also applies to the Vue prop `extend`, to `extend` in React and to the option `extend` of
  `renderToSVG`. A description with `extend` gets no warning, and its sources and layers are not added. The type
  `StyleExtension` is no longer exported. `terrain: null` now keeps the terrain of the style, where it removed it
  before: a map that must be flat needs a style without terrain. The warnings for a layer with an unknown `before` or
  source start with `layers:` in place of `extend:` ([#520]).
- `@map-jr/map-jr-gl`: the field `markers` of the description is removed, with the Vue prop `markers`, `markers` in
  React and Svelte, and the option `markers` of `renderToSVG` and `renderToImage`. It has no effect now, and TypeScript
  reports it. Write `data: {[id]: points(records, {lngLat})}` and a symbol layer in `layers` with
  `layout: {'icon-image': image}`. The table "Coming from the field `markers`" in
  [docs/markers.md](docs/markers.md) has the other options. The index of a marker is no longer the id of its feature:
  use `id` of `points()`. In Vue, a change inside the data of a source (a `push` into an array) is not seen: give a new
  object. The types `MarkerLayerOptions` and `MarkerInput` are no longer exported from `@map-jr/map-jr-gl`,
  `@map-jr/map-jr-gl/maplibre-compat` or `@map-jr/map-jr-gl/server` ([#527]).
- `@map-jr/map-jr-gl`: the field `fonts` of the description has the shape of `font-faces` of the style specification.
  Write `fonts: {'<text-font name>': '<url>'}` in place of `fonts: [{family, src, weight, style, unicodeRange}]`. A
  value can also be a list of `{url, 'unicode-range'}`. TypeScript reports the old shape, and at run time the fonts of
  a list do not load. The Vue prop `fonts` takes the same object. `fonts` in `update` now loads the fonts, where it was
  ignored with a warning. The type `FontSource` is no longer exported from `@map-jr/map-jr-gl`, and the type
  `FontFaces` is. `@map-jr/map-jr-gl/maplibre-compat` keeps its option `fonts` and its `FontSource` ([#531]).
- Both entries: `queryFeatures(at, {sources})` and `watchFeatures(at, {sources}, listener)` no longer read the tile
  data of sources. They now find what the style layers draw and ignore `sources`, and the development build warns
  once. Write `querySource(sourceId, at, options)` or `watchSource(sourceId, at, options, listener)`, which take one
  source id. In `@map-jr/map-jr-gl/vue`, write `useMapSource(sourceId, at, options)` in place of
  `useMapFeatures(at, {sources})`. The type `FeatureOptions` has only `layers`, `filter` and `radius`, and
  `queryFeatures` always returns `RenderedFeature[]`. `queryRenderedFeatures` and `querySourceFeatures` of
  `@map-jr/map-jr-gl/maplibre-compat` do not change ([#523]).
- `@map-jr/map-jr-gl`: an event of `listen` and `once`, and of the events of the Vue and React components, gives
  positions as arrays. `lngLat` is `[lng, lat]`, `lngLats` of a touch event is a list of `[lng, lat]`, and
  `boxZoomBounds` is `[[west, south], [east, north]]`. Write `event.lngLat[0]` in place of `event.lngLat.lng`. `target`
  is the `MapInstance` and no longer the core map, so read `event.target.state` in place of a call such as
  `event.target.getZoom()` ([#521]).
- `@map-jr/map-jr-gl`: the member `map` of the object that `createMap` returns is removed, which includes
  `ref.host.map` in Vue and `ref.current.map` in React. Members that start with `_` are private. `custom({onAdd})` is
  the one place where an application gets the core map ([#526]).
- `@map-jr/map-jr-gl`: `clusterLeaves(sourceId, clusterId, {limit, offset})` replaces the positional `limit` and
  `offset`. The defaults stay 10 and 0. A number as the third argument rejects with a message that names the new
  form ([#526]).
- `@map-jr/map-jr-gl`: `moveTo({padding})` no longer sets the padding of the map. Give `padding` in the description
  instead. In `moveTo`, `padding` is now the space for one fit of `bounds`. Without `bounds`, the call ignores
  `padding`, and the development build warns once ([#522]).
- `@map-jr/map-jr-gl`: the description uses the style types of the entry, so TypeScript reports code that compiled
  before. Nothing changes at run time. A style from a JSON import or of the type `object` needs `as
  StyleSpecification`. A layer in a variable needs a layer type (for example `FillLayerSpecification`), and its
  `source` is a string id. A filter in a variable needs the type `FilterSpecification`. A value of `data` is GeoJSON
  or a string. `maxBounds`, `initialView.bounds` and `fitBounds` take the type `Bounds`, which is `[[w, s], [e, n]]` or
  `[w, s, e, n]`, and no longer `LngLat` or `LngLatBounds` objects or `{lng, lat}` corners ([#537]).
- `@map-jr/map-jr-gl`: the controls, the attribution, the scale and the popup have a new look. A group of buttons is a
  pill and a single button is a circle, the backgrounds are translucent with a blur, the compass is a round button of
  its own below the zoom buttons, and the scale sits on the bottom edge beside the attribution on a wide map. The look
  needs Safari 18, Chrome 120 or Firefox 121, and an older browser shows the look of before. The CSS variables
  `--map-control-opacity` and `--map-control-radius` set the opacity and the radius, and the other `--map-control-*`,
  `--map-attribution-background` and `--map-popup-*` variables and the rules of a page still win.
  `@map-jr/map-jr-gl/maplibre-compat` keeps the look of MapLibre GL JS ([#553]).
- `@map-jr/map-jr-gl`: the map sets the global state property `color-scheme` of the style to `'light'` or `'dark'`. A
  style that has a state property `color-scheme` of its own gets the value of the map. Give the value in `globalState`
  of the description to keep your own ([#535]).
- `@map-jr/map-jr-gl`: the state has the new member `pointer`, which changes at each move of the mouse over the map.
  A subscriber without a selector is now called at each such move, and a Vue slot that reads `state` renders at each
  move. Subscribe with a selector ([#516]).

The second group corrects results, most of them so that they agree with MapLibre GL JS.

- Both entries: a rotate drag (the right mouse button, or Ctrl with the left one) turns the map as MapLibre GL JS
  6.17 does. More than 100 pixels above or below the center of the map, the map turns by the angle that the sideways
  movement of the pointer makes around the center. Nearer to the center, it turns by 0.8° for each pixel. Before, the
  map turned by −0.4° for each pixel to the right at every height, so below the center of the map it now turns the
  other way, and within 100 pixels of the center it turns twice as fast ([#597]).
- Both entries: a drag on the compass of the navigation control turns the map by −0.4° for each pixel to the right.
  Before, it turned the map by the angle of the pointer around the center of the button, so the first move turned the
  map by about 85°. The compass and a rotate drag on the map now differ ([#551], [#552]).
- Both entries: a circle layer reads `circle-pitch-scale` and `circle-pitch-alignment`, with the defaults `map` and
  `viewport` of MapLibre GL JS. On a map with pitch, a style that sets neither property now draws the circles away
  from the center smaller or larger than before. Set `circle-pitch-scale: viewport` to keep the old picture. A map
  without pitch draws the same picture ([#580]).
- Both entries: circle and symbol layers read `circle-translate-anchor`, `icon-translate-anchor` and
  `text-translate-anchor`, whose default is `map`. On a map with a bearing, a translate without an anchor now moves in
  the direction of the map. Set the anchor `viewport` to keep the old result ([#614]).
- Both entries: `text-translate` and `icon-translate` take a legacy zoom function or an expression. Before, such a
  value did not move the label or the icon at any zoom, and now it does. A constant value gives the same result
  ([#625]).
- Both entries: a `{name}` token in `text-field` and `icon-image` is replaced only when the value is a constant or a
  legacy zoom function. A text that an expression or a property function gives keeps its braces, which includes
  `["literal", "{name}"]` and a `step` expression on the zoom. Before, the property took the place of the token in
  every value. MapLibre GL JS does the same as the library does now ([#621]).
- Both entries: three expressions give other results. `typeof` of an array gives `"array<number, 3>"` or a similar
  text in place of `"array"`, and `typeof` of a color gives `"color"`. `["array", x]` no longer passes an object, and
  it reads a type and a length as the style specification says. `to-rgba` of an array that is not a color returns the
  numbers as they are, where it multiplied them by 255 ([#582]).
- Both entries: a legacy identity function with a `default` gives the `default` when the value of the feature does not
  have the type of the property. Before, it gave the value of the feature, for example the number `0` for a text
  property ([#592]).
- Both entries: a negative `fill-extrusion-height` or `fill-extrusion-base` is drawn as 0. A style that drew below the
  ground with a negative value now draws from 0 ([#626]).
- Both entries: a `raster-dem` source with `encoding: 'custom'` uses its `redFactor`, `greenFactor`, `blueFactor` and
  `baseShift`. Before, it was read with the encoding `mapbox` ([#629]).
- Both entries: a query returns a GeoJSON feature without an `id` one time when several tiles hold it. This applies
  to `queryFeatures` and `querySource`, and to `queryRenderedFeatures` and `querySourceFeatures` of
  `@map-jr/map-jr-gl/maplibre-compat`. Code that counted the copies gets fewer features. MapLibre GL JS gives a polygon
  once for each tile, and a feature of a vector tile source without an id still comes once for each tile ([#613]).
- Both entries: a protocol of `addProtocol` gets the request of a tile of a `raster` or `raster-dem` source with the
  type `image` and the header `accept: image/webp,*/*`. A protocol that tested `type === 'arrayBuffer'` for these
  tiles must accept `image` ([#622]).
- Both entries: a URL of a custom protocol reaches the protocol as the style writes it, so `cog://https://…` keeps
  the colon of the inner URL. The library no longer makes the host of such a URL lower case and no longer normalizes
  its path (`..`, spaces): the protocol function gets what the style has ([#602]).
- Both entries: an image that is a URL (in `images` of the description, in `metadata["map-jr:images"]` of a style, or
  given to `addImage` of `@map-jr/map-jr-gl/maplibre-compat`) is requested through `transformRequest` and the
  protocols, with the kind `Image`. A `transformRequest` function that changes the URL for that kind now changes these
  requests. In the server renderer, an image of `images` now takes the place of an image of the sprite with the same
  name, as in the browser ([#538]).
- Both entries: the map adds its style sheet to the root node of the container. In a browser with
  `adoptedStyleSheets`, the element `<style id="map-jr-control-css">` is no longer in `document.head`, and code that
  looked for that element finds nothing ([#465]).
- `@map-jr/map-jr-gl/maplibre-compat`: `isSourceLoaded(id)` fires `error` and returns `undefined` for an id that the
  style does not have, as in MapLibre GL JS. Before, it threw, so code that wrapped the call in `try` to find a
  missing source must test for `undefined` or listen for `error` ([#617]).
- `@map-jr/map-jr-gl/maplibre-compat`: `getProjection()` returns the projection of the style as it was given, and
  `undefined` for a style without `projection`. Before, it returned `{type: 'mercator'}` in every case. `GlobeControl`
  now adds a button, where it added an empty element ([#471]).
- `@map-jr/map-jr-gl/maplibre-compat`: the type `AddLayerObject` is a union with `CustomLayerInterface`, so TypeScript
  code that reads `.source` from a variable of that type needs a narrowing. A custom layer on a map that was not made
  with `renderer: 'main'` fires `error` (and throws with `strict: true`), where it wrote a warning ([#468]).
- Both entries: when the map is removed, its markers and popups leave the page at once, and a popup ends its closing
  animation. Before, an open popup and a marker stayed in the container. After `Map.remove()` of
  `@map-jr/map-jr-gl/maplibre-compat`, a `close` listener of an open popup now runs, as in MapLibre GL JS, and the
  elements of markers and popups are no longer in the container. `destroy()` of `@map-jr/map-jr-gl` removes the
  elements of `overlay()` in the same way and does not call `onClose` ([#635]).

### New

- Both entries: the globe. A map with the projection `globe` draws on a sphere and turns into Mercator between zoom 11
  and 12, as in MapLibre GL JS, and `vertical-perspective` keeps the sphere at every zoom. Both renderers draw it.
  - `@map-jr/map-jr-gl` has the field `projection` of the description, the control `globe()` in
    `@map-jr/map-jr-gl/controls` and the event `projectiontransition`. `@map-jr/map-jr-gl/maplibre-compat` has
    `setProjection`, `getProjection`, `GlobeControl` and the root property `projection` of a style.
  - Not drawn on the globe yet: 3D terrain, `fill-extrusion` layers, custom layers and the atmosphere of `sky`. Each
    writes one warning, and they show past zoom 12.
  - `maxBounds` has no effect on the globe, as in MapLibre GL JS. `queryRenderedFeatures` is less exact near the
    horizon. The server renderer draws Mercator. The constructor option `projection` of the compat `Map` has no
    effect, as MapLibre GL JS 6.17 does not have it.
  - A drag turns the globe as MapLibre GL JS 6.17 does, and a camera call without a `zoom` keeps the size of the
    globe and changes the zoom. A switch from Mercator to the globe waits until the tiles of the view are built for
    the globe, for 1 s at most.
  - The code of the globe loads with the first style that has a globe. The other differences from MapLibre GL JS are
    in [docs/maplibre-compatibility.md](docs/maplibre-compatibility.md) ([#471], [#473], [#474], [#478], [#493]).
- Both entries: the layer type `color-relief` colors the ground by its elevation, with the new expression
  `["elevation"]`. The color between two stops is a linear mix. The server renderer does not draw the layer
  ([#589]).
- Both entries: a `hillshade` layer draws every value of `hillshade-method` (`standard`, `basic`, `combined`, `igor`,
  `multidirectional`) and uses `hillshade-illumination-altitude`. Before, it drew `standard` for every method. A layer
  draws at most 8 lights ([#604]).
- `@map-jr/map-jr-gl`: dark mode. The field `colorScheme` of the description is `'light'` (the default), `'dark'` or
  `'auto'`, which follows `prefers-color-scheme`. The controls and the popup have dark colors, and
  `state.colorScheme` has the resolved value. `style` takes a pair `{light, dark}` of style objects or URLs, and one
  style can serve both schemes with `["global-state", "color-scheme"]`. The control `colorScheme()` in
  `@map-jr/map-jr-gl/controls` is a button that changes the scheme and calls the new field `onColorSchemeChange`
  (`v-model:color-scheme` in Vue) ([#529], [#536], [#535], [#553]).
- `@map-jr/map-jr-gl`: new fields of the description. Each is a prop of the Vue component, and React and Svelte pass
  the description through.
  - `globalState` sets the values of the `global-state` expressions of the style ([#515]).
  - `hoverState` (default `false`) gives the top feature of `interactiveLayers` under the pointer the feature state
    `hover: true` ([#530]).
  - `sprite: [{id, url}]` adds sprites to the sprite of the style. An `icon-image` names such an image as `id:name`
    ([#540]).
  - A key of `data` that is not the id of a source makes a GeoJSON source with that id ([#511]).
  - `nonce` sets the nonce of the `<style>` element of the map, for a page with a Content Security Policy. The compat
    `Map` has the same option ([#465]).
- `@map-jr/map-jr-gl`: new members of the object that `createMap` returns.
  - `patch(part)` changes only some fields of the description, and `description` is the description from the last
    `createMap`, `update` or `patch` ([#514]).
  - `once(type)` returns a promise of the next event of that type. `once('load')` on a loaded map resolves at once
    ([#510]).
  - `setFeatureState(target, state)` and `removeFeatureState(target, key?)` take `{source, sourceLayer?, id}`
    ([#512]).
  - `querySource` and `watchSource` read the tile data of one source, with `useMapSource` in
    `@map-jr/map-jr-gl/vue` ([#523]).
  - `moveTo` accepts `bounds` with `padding` and `maxZoom`, and `fitBounds` also takes `bearing`, `pitch` and `fly`
    ([#522]).
  - `state.pointer` has the point and the position of the pointer while the mouse is over the map ([#516]).
- `@map-jr/map-jr-gl`: `points(records, {lngLat, id?, properties?})` makes a GeoJSON `FeatureCollection` with a point
  for each record ([#509]).
- `@map-jr/map-jr-gl`: a style can carry its own images in `metadata["map-jr:images"]`, at most 200 of them. The
  server renderer draws them too, and the compat entry does not read the key ([#538]).
- `@map-jr/map-jr-gl`: the entry exports the types `FlyOptions`, `LngLatInput`, `LngLatBoundsInput`, `LngLatBounds`,
  `Bounds`, `GeoJSON`, `GeoJSONGeometry`, `GeoJSONFeature`, `LayerInput`, `MoveToOptions`, `SourceOptions`,
  `PointerPosition` and `FontFaces` ([#508], [#537], [#522], [#523], [#516], [#531]).
- Both entries: the map adds its style sheet to the shadow root when its container is inside one ([#465]).
- Both entries: a protocol of `addProtocol` can answer the request of a raster tile with an `ImageBitmap`, an
  `HTMLImageElement` or the bytes of an image file ([#622]).
- `@map-jr/map-jr-gl/maplibre-compat`: custom layers work on a map that was made with `renderer: 'main'`, and
  `MercatorCoordinate` is exported. The values of `args` are close to those of MapLibre GL JS and not equal;
  [docs/maplibre-compatibility.md](docs/maplibre-compatibility.md) lists the differences ([#468]).
- `@map-jr/map-jr-gl/maplibre-compat`: the entry exports 38 more type names of MapLibre GL JS 6.17, among them the
  options of the controls and the types of events, gestures and sources. The section "Types" of
  [docs/maplibre-compatibility.md](docs/maplibre-compatibility.md) names the 71 that are still missing ([#578]).
- `@map-jr/map-jr-gl/maplibre-compat`: the `Map` has `listens(type)`, `getStyleUrl()`,
  `fitScreenCoordinates(p0, p1, bearing, options)` and `isRolling()`, which returns `false` ([#598]).
- `@map-jr/map-jr-gl/maplibre-compat`: the object of `getSource(id)` has more members. A GeoJSON source has
  `setClusterOptions`, `getClusterOptions` and `getBounds`. A `vector`, `raster` or `raster-dem` source has `reload()`
  (which MapLibre GL JS does not have) and the `minzoom`, `maxzoom` and `tiles` of its TileJSON. Both have `loaded()`
  and `serialize()` ([#605]).
- `@map-jr/map-jr-gl/maplibre-compat`: `addLayer` takes a layer whose `source` is a source object, and adds that
  source under the id of the layer ([#585]).
- `@map-jr/map-jr-gl/maplibre-compat`: `isActive()` of `dragPan`, `dragRotate`, `touchZoomRotate`, `touchPitch` and
  `boxZoom` is `true` during the gesture. For `scrollZoom`, `doubleClickZoom`, `keyboard` and `cooperativeGestures` it
  still returns `false` ([#617]).

### Fixed

- Both entries: `["coalesce", ["image", "a"], ["image", "b"]]` draws the first image that the map has. Before, it
  gave the first name, so an icon with a fallback was not drawn. A section of `format` with a list in `text-font`
  keeps the whole list for the glyph files ([#619]).
- Both entries: `number-format` uses `unit`, and it gives the plain number with one warning when `Intl.NumberFormat`
  rejects its options, where a tile failed to build before. `feature-state` takes an expression as the name,
  `is-supported-script` gives `true`, and `to-string` of a `format` expression gives the text of the sections
  ([#582], [#587]).
- Both entries: after a new style, a zoom out no longer draws tiles in the colors of the style before ([#554]).
- Both entries: with the worker renderer, an HTML marker or popup follows a one-finger drag in the same frame as the
  map. During `easeTo`, `flyTo`, a fling or a pinch it can still trail by about one frame ([#467]).
- Both entries: with the worker renderer, a fast drag on the compass no longer loses a part of the turn, and the map
  does not step back for a frame ([#552]).
- Both entries: `addImage` with an image that draws itself with WebGL (`renderWithWebGL`) rejects with a message that
  says what to pass instead ([#464]).
- Both entries: a sprite sheet that does not load is an error of the map, and the other sheets are drawn. A new style
  without a sprite no longer draws the icons of the sprite before. The server renderer loads every sheet of a sprite
  list ([#540]).
- Both entries: with the worker renderer, a web font that loads after the first labels is used ([#531]).
- `@map-jr/map-jr-gl/maplibre-compat`: `setGlobalStateProperty` before the first style has loaded keeps its value
  ([#515]).
- `@map-jr/map-jr-gl/maplibre-compat`: `querySourceFeatures` asks a custom protocol for the URL of a GeoJSON source as
  it is written ([#622]).
- Both entries: a style whose `layers` is missing or is not an array fires one `error` event
  with a message that names the fault, and the map takes the next style. Before, the map threw ([#630]).

[#464]: https://github.com/map-jr/map-jr-gl/pull/464
[#465]: https://github.com/map-jr/map-jr-gl/pull/465
[#467]: https://github.com/map-jr/map-jr-gl/pull/467
[#468]: https://github.com/map-jr/map-jr-gl/pull/468
[#471]: https://github.com/map-jr/map-jr-gl/pull/471
[#473]: https://github.com/map-jr/map-jr-gl/pull/473
[#474]: https://github.com/map-jr/map-jr-gl/pull/474
[#478]: https://github.com/map-jr/map-jr-gl/pull/478
[#493]: https://github.com/map-jr/map-jr-gl/pull/493
[#508]: https://github.com/map-jr/map-jr-gl/pull/508
[#509]: https://github.com/map-jr/map-jr-gl/pull/509
[#510]: https://github.com/map-jr/map-jr-gl/pull/510
[#511]: https://github.com/map-jr/map-jr-gl/pull/511
[#512]: https://github.com/map-jr/map-jr-gl/pull/512
[#514]: https://github.com/map-jr/map-jr-gl/pull/514
[#515]: https://github.com/map-jr/map-jr-gl/pull/515
[#516]: https://github.com/map-jr/map-jr-gl/pull/516
[#520]: https://github.com/map-jr/map-jr-gl/pull/520
[#521]: https://github.com/map-jr/map-jr-gl/pull/521
[#522]: https://github.com/map-jr/map-jr-gl/pull/522
[#523]: https://github.com/map-jr/map-jr-gl/pull/523
[#526]: https://github.com/map-jr/map-jr-gl/pull/526
[#527]: https://github.com/map-jr/map-jr-gl/pull/527
[#529]: https://github.com/map-jr/map-jr-gl/pull/529
[#530]: https://github.com/map-jr/map-jr-gl/pull/530
[#531]: https://github.com/map-jr/map-jr-gl/pull/531
[#535]: https://github.com/map-jr/map-jr-gl/pull/535
[#536]: https://github.com/map-jr/map-jr-gl/pull/536
[#537]: https://github.com/map-jr/map-jr-gl/pull/537
[#538]: https://github.com/map-jr/map-jr-gl/pull/538
[#540]: https://github.com/map-jr/map-jr-gl/pull/540
[#542]: https://github.com/map-jr/map-jr-gl/pull/542
[#551]: https://github.com/map-jr/map-jr-gl/pull/551
[#552]: https://github.com/map-jr/map-jr-gl/pull/552
[#553]: https://github.com/map-jr/map-jr-gl/pull/553
[#554]: https://github.com/map-jr/map-jr-gl/pull/554
[#578]: https://github.com/map-jr/map-jr-gl/pull/578
[#580]: https://github.com/map-jr/map-jr-gl/pull/580
[#582]: https://github.com/map-jr/map-jr-gl/pull/582
[#585]: https://github.com/map-jr/map-jr-gl/pull/585
[#587]: https://github.com/map-jr/map-jr-gl/pull/587
[#589]: https://github.com/map-jr/map-jr-gl/pull/589
[#592]: https://github.com/map-jr/map-jr-gl/pull/592
[#597]: https://github.com/map-jr/map-jr-gl/pull/597
[#598]: https://github.com/map-jr/map-jr-gl/pull/598
[#602]: https://github.com/map-jr/map-jr-gl/pull/602
[#604]: https://github.com/map-jr/map-jr-gl/pull/604
[#605]: https://github.com/map-jr/map-jr-gl/pull/605
[#613]: https://github.com/map-jr/map-jr-gl/pull/613
[#614]: https://github.com/map-jr/map-jr-gl/pull/614
[#617]: https://github.com/map-jr/map-jr-gl/pull/617
[#619]: https://github.com/map-jr/map-jr-gl/pull/619
[#621]: https://github.com/map-jr/map-jr-gl/pull/621
[#622]: https://github.com/map-jr/map-jr-gl/pull/622
[#625]: https://github.com/map-jr/map-jr-gl/pull/625
[#626]: https://github.com/map-jr/map-jr-gl/pull/626
[#629]: https://github.com/map-jr/map-jr-gl/pull/629
[#630]: https://github.com/map-jr/map-jr-gl/pull/630
[#635]: https://github.com/map-jr/map-jr-gl/pull/635

## 0.5.0 (2026-11-15)

This entry covers the changes after 0.4.0 (the tag `v0.4.0`).

### Breaking changes

- Both entries: the compass of `NavigationControl` changes and shows the pitch only with `visualizePitch: true`, as in
  MapLibre GL JS. By default, dragging the compass only rotates the map, and a click resets only the bearing. Before,
  the compass always changed and reset the pitch, and `visualizePitch` warned that it had no effect. Pass
  `visualizePitch: true` (in the main API, `navigation({visualizePitch: true})`) to keep the old behavior ([#452],
  [#456]).
- `@map-jr/map-jr-gl/maplibre-compat`: a `Popup` moves the keyboard focus into itself when it opens, also when a click
  on its marker opens it, because `focusAfterOpen` is true by default as in MapLibre GL JS. Pass
  `focusAfterOpen: false` to keep the focus where it was ([#454]).
- Both entries: a fill, line, circle or other layer that comes after the last symbol layer with labels now draws above
  those labels, as in MapLibre GL JS. Before, every such layer drew below all labels. Move the layer before the symbol
  layer in the style to keep the old look ([#453]).
- Both entries: Shift with the left or right arrow key rotates the map by 15°, and Shift with the up or down arrow key
  changes the pitch by 10°, as in MapLibre GL JS. Before, Shift with an arrow key panned the map ([#443]).

### New

- Both entries: `addImage(name, image, {sdf: true})` adds an image as a signed distance field, which `icon-color` and
  `icon-halo-*` recolour ([#444]).
- Both entries: tile URLs replace `{prefix}` and `{ratio}` as MapLibre GL JS does. `{ratio}` is `@2x` on a screen
  with a pixel ratio above 1, for every kind of source ([#449]).
- `@map-jr/map-jr-gl/maplibre-compat`: `Popup` has the options `closeOnMove`, `trackPointer` (with `trackPointer()`)
  and `subpixelPositioning` (with `setSubpixelPositioning()`). Before, they were accepted and did nothing ([#454]).
- `@map-jr/map-jr-gl/maplibre-compat`: the development build warns once when code reads a member of MapLibre GL JS
  that a class of this library does not have, and names what to use instead. The production build is unchanged
  ([#451]).
- `@map-jr/map-jr-gl/maplibre-compat`: the canvas container has the classes `maplibregl-touch-drag-pan` and
  `maplibregl-touch-zoom-rotate` while those handlers are enabled ([#448]).
- Both entries: the controls have styles for `forced-colors` and `prefers-contrast: more` ([#443]).
- The `/bench` page prints, for the last tile before idle, its network answer, the built tile and its upload ([#440]).

### Fixed

- `@map-jr/map-jr-gl/maplibre-compat`: `setTransformCameraUpdate` no longer warns on every map. It warns once, and only
  when its function changes the camera of a movement, which this library draws only when the movement ends. A
  controlled react-map-gl 8 map is now tested ([#447]).
- `@map-jr/map-jr-gl/maplibre-compat`: the close button of `Popup` and the label of the default `Marker` use the
  map's `locale`, and `FullscreenControl` turns off `cooperativeGestures` while the map fills the screen ([#446]).
- Both entries: before the first `idle`, labels show and hide without a fade, as in MapLibre GL JS, so a map reaches
  `idle` sooner ([#441]).

## 0.4.0 (2026-11-15)

This entry covers the changes after 0.3.0 (the tag `v0.3.0`).

### Breaking changes

- `@map-jr/map-jr-gl/vue` and the Nuxt module: the composable `useMap` is renamed to `useMapJr`, and no alias is
  left. `import {useMap} from '@map-jr/map-jr-gl/vue'` and the auto-imported `useMap()` of Nuxt fail. Write
  `useMapJr` instead. The React hook `useMap` of `@map-jr/map-jr-gl/react` keeps its name ([#405]).
- `@map-jr/map-jr-gl` and `@map-jr/map-jr-gl/maplibre-compat`: the option `glyphs: false` is removed. TypeScript code
  that passes `glyphs` to `createMap`, to `update` or to `new Map()` no longer compiles, and at run time a map with
  `glyphs: false` requests the glyph files of the style. Glyph files now load also when `fonts` is set, so labels use
  the glyph files where the files have the characters. To draw all text with `fonts`, remove `glyphs` from the style
  ([#402]).
- `@map-jr/map-jr-gl/maplibre-compat`: a `ScaleControl` added without a position is at the bottom left, as in MapLibre
  GL JS. Before, it was at the top right. Pass `'top-right'` to `addControl` to keep the old place ([#283]).

### New

- `@map-jr/map-jr-gl`: `transformRequest` in the description (`MapSpec`) changes the URL or the headers of each
  request ([#420]).
- `@map-jr/map-jr-gl`: overlays can be dragged, the Vue component `MapOverlay` supports this, and `defaultPin()` gives
  the default marker element ([#409]).
- Both entries: `toBlob()` exports the map as an image with both renderers ([#374]).
- Both entries: `flyTo` flies along the curve of van Wijk and Nuij, with the options `curve`, `speed` and
  `maxDuration`. In the compat entry, `flyTo` without `duration` takes the time that MapLibre GL JS takes instead of
  1200 ms ([#363]).
- `@map-jr/map-jr-gl/maplibre-compat`: `easeTo` and `flyTo` use `offset` and `easing`. A call with `offset` now ends
  with the center at the offset ([#335]).
- Both entries: `cooperativeGestures` is available in the description, in the Vue component and in the compat `Map`
  ([#362], [#373]).
- `@map-jr/map-jr-gl/maplibre-compat`: `GeolocateControl` with `trackUserLocation` tracks the user location as in
  MapLibre GL JS. Before, the option was accepted and did nothing ([#426]).
- `@map-jr/map-jr-gl/maplibre-compat`: `FullscreenControl` has the pseudo fullscreen, and the map has the option
  `locale` ([#376]).
- Both entries: the compass can be dragged to rotate and pitch the map ([#358]).
- `@map-jr/map-jr-gl/maplibre-compat`: `GPUInitializationError` is exported, and a failed start reports it
  ([#347]).
- `@map-jr/map-jr-gl`: `fitBounds`, `moveTo` and the description take padding per side ([#323]).
- `@map-jr/map-jr-gl`: the state has the bounds of the view in `state.view.bounds`, and `initialView` accepts bounds
  ([#307]).
- `@map-jr/map-jr-gl`: the control `custom()`, the cluster methods on `MapHost` and the style specification types are
  available from the main entry ([#320], [#315], [#318]).
- `@map-jr/map-jr-gl/maplibre-compat`: `on`, `once` and `off` accept an array of layer ids. A listener that is not a
  function now throws ([#278]).
- The map is ready sooner. The first tiles, the sprite and the first glyph file of each font are requested before
  the shaders compile, the worker file is fetched once for all workers, and each chunk loads the chunks that it needs
  in one round. A map at rest places labels at once and shows the labels of new tiles without a fade
  ([#416], [#382], [#375], [#344], [#354], [#340], [#349], [#433]).
- Labels are placed with less work, and a style edit resends no GeoJSON and recompiles only what changed
  ([#348], [#339], [#336], [#331], [#329], [#322], [#327], [#304], [#298]).

### Fixed

Some of these corrections change a result so that it agrees with the documentation or with MapLibre GL JS. Code
that relied on the old result can see a difference, and the item says which.

- `@map-jr/map-jr-gl`: `update()` and `addImage()` set `state.idle` to `false` while the engine has work. Code that
  read `state.idle === true` right after `update()` now sees `false` until the map is drawn ([#414]).
- Tile, style, TileJSON and GeoJSON requests time out after 30 s, and the timer is cleared when a request settles
  ([#413], [#422]).
- A tile whose request failed is requested again after 0.5, 1 and 2 s, and it shows its overview tile at once
  ([#378], [#419]). After the first idle, a pan requests a new overview tile at once ([#366]).
- A tile that leaves the view while it waits for its upload is kept, and a tile dropped while it waits frees its GPU
  tile ([#399], [#401]).
- Elevation tiles are read exactly when the browser adds noise to a canvas, as Safari does in private browsing
  ([#430]). After a pause, a second frame follows the first, because WebKit does not show the first ([#432]).
- A popup that closes no longer catches clicks during its fade, and its element is removed when the closing animation
  never ends ([#437], [#434]).
- `maxBounds` keeps the edges of the view inside the bounds, and bounds across the antimeridian wrap, as in MapLibre
  GL JS. A map with `maxBounds` can stop its center earlier and raise its zoom ([#308], [#333]).
- `@map-jr/map-jr-gl/maplibre-compat`: `LngLatBounds` keeps its corners as given. Bounds given north-east first are no
  longer sorted ([#337]).
- `@map-jr/map-jr-gl/maplibre-compat`: `project()` and the `point` of events are a `Point`. `Marker` takes its
  `offset` as a `PointLike`, and `getOffset()` returns a `Point` ([#350], [#357], [#317]).
- `@map-jr/map-jr-gl/maplibre-compat`: `getImage(name).data` gives RGBA pixels instead of the object that was passed
  to `addImage` ([#317]).
- `@map-jr/map-jr-gl/maplibre-compat`: a click on a marker is a click of the map, and a click on a draggable marker
  fires no drag events ([#345], [#288]).
- A map with `interactive: false` fires mouse events, as in MapLibre GL JS ([#292]).
- `@map-jr/map-jr-gl/maplibre-compat`: controls inherit the font of the map, so text in the container without its own
  font shows `12px/1.3 system-ui`. An interactive map shows the grab cursor ([#352]).
- `@map-jr/map-jr-gl/maplibre-compat`: `querySourceFeatures` reads all features of the tiles under the view, not
  only those in the view ([#281]).
- `getClusterLeaves` follows the `limit` and `offset` rules of supercluster, so `limit: 0` gives every leaf ([#284]).
- GeoJSON sources support `generateId` and `promoteId` in the object form. With `generateId: true`, features get
  index ids, as in MapLibre GL JS ([#291], [#342]).
- `@map-jr/map-jr-gl/maplibre-compat`: vector, raster and raster-dem sources have `setTiles` and `setUrl`. The source
  object is now a copy of the specification ([#296]).
- The attribution credits only sources of visible layers, hides blank credits and folds only on a drag. Its button is
  placed inside the compact control ([#302], [#313]).
- `@map-jr/map-jr-gl/maplibre-compat`: `once('idle')` in a `load` listener waits for the sources that the listener
  added ([#282]).
- `@map-jr/map-jr-gl/maplibre-compat`: the class `maplibregl-map` and the position and overflow of the container are
  set before the map measures it, also for a container attached later ([#286], [#346]).
- `@map-jr/map-jr-gl/maplibre-compat`: `ScaleControl.setUnit()` works, also with the unit `nautical` ([#343]).
- `@map-jr/map-jr-gl/maplibre-compat`: the members and exports that Vue wrappers and apps read are added. `Marker` and
  `FullscreenControl` are subclasses of the classes of the main entry ([#300]).
- `@map-jr/map-jr-gl/maplibre-compat`: the `eventData` of camera methods is on the events of the move ([#297]).
- `@map-jr/map-jr-gl/maplibre-compat`: `addControl` with a value that is not a control fires `error` instead of
  throwing a `TypeError` ([#287]).
- Sizes that depend on zoom and feature are found at the zoom of an overzoomed tile ([#285]).
- A Marker in a container scaled by CSS follows the pointer when it is dragged ([#310]).
- A new engine gets the request rules when it starts, also after the fall back to the main thread ([#356]).
- Options and methods that have no effect warn once. Among them are `fadeDuration`, `pitchWithRotate`,
  `focusAfterOpen`, the `fitBounds` options `speed`, `curve` and `linear`, `addProtocol('pmtiles')`, reading
  `map.painter` and a projection other than mercator. With `strict: true`, two map options throw
  ([#293], [#372], [#316], [#359], [#303]).
- Warnings name the Vite dependency cache and `toBlob()`, and the warning for a container of height 0 names the
  component or action ([#424], [#306]).
- Types: the per-layer style types check the prefix of `paint` and `layout` names. The compat types of `fitBounds`,
  `CameraOptions`, `getStyle`, feature state and `querySourceFeatures` follow MapLibre GL JS, and the compat style
  types accept values typed with `maplibre-gl`. Code with a wrong prefix, or with a `[top, right, bottom, left]`
  tuple as `CameraOptions.padding`, no longer compiles ([#321], [#311], [#418]).
- `@map-jr/map-jr-gl/vue`: the template ref of `MapJr` is typed, and `load` gives the map. A client build does not
  emit the server renderer as a chunk ([#301], [#312]).
- The build option `--sizes` imports the controls from the right file ([#398]).

[#278]: https://github.com/map-jr/map-jr-gl/pull/278
[#281]: https://github.com/map-jr/map-jr-gl/pull/281
[#282]: https://github.com/map-jr/map-jr-gl/pull/282
[#283]: https://github.com/map-jr/map-jr-gl/pull/283
[#284]: https://github.com/map-jr/map-jr-gl/pull/284
[#285]: https://github.com/map-jr/map-jr-gl/pull/285
[#286]: https://github.com/map-jr/map-jr-gl/pull/286
[#287]: https://github.com/map-jr/map-jr-gl/pull/287
[#288]: https://github.com/map-jr/map-jr-gl/pull/288
[#291]: https://github.com/map-jr/map-jr-gl/pull/291
[#292]: https://github.com/map-jr/map-jr-gl/pull/292
[#293]: https://github.com/map-jr/map-jr-gl/pull/293
[#296]: https://github.com/map-jr/map-jr-gl/pull/296
[#297]: https://github.com/map-jr/map-jr-gl/pull/297
[#298]: https://github.com/map-jr/map-jr-gl/pull/298
[#300]: https://github.com/map-jr/map-jr-gl/pull/300
[#301]: https://github.com/map-jr/map-jr-gl/pull/301
[#302]: https://github.com/map-jr/map-jr-gl/pull/302
[#303]: https://github.com/map-jr/map-jr-gl/pull/303
[#304]: https://github.com/map-jr/map-jr-gl/pull/304
[#306]: https://github.com/map-jr/map-jr-gl/pull/306
[#307]: https://github.com/map-jr/map-jr-gl/pull/307
[#308]: https://github.com/map-jr/map-jr-gl/pull/308
[#310]: https://github.com/map-jr/map-jr-gl/pull/310
[#311]: https://github.com/map-jr/map-jr-gl/pull/311
[#312]: https://github.com/map-jr/map-jr-gl/pull/312
[#313]: https://github.com/map-jr/map-jr-gl/pull/313
[#315]: https://github.com/map-jr/map-jr-gl/pull/315
[#316]: https://github.com/map-jr/map-jr-gl/pull/316
[#317]: https://github.com/map-jr/map-jr-gl/pull/317
[#318]: https://github.com/map-jr/map-jr-gl/pull/318
[#320]: https://github.com/map-jr/map-jr-gl/pull/320
[#321]: https://github.com/map-jr/map-jr-gl/pull/321
[#322]: https://github.com/map-jr/map-jr-gl/pull/322
[#323]: https://github.com/map-jr/map-jr-gl/pull/323
[#327]: https://github.com/map-jr/map-jr-gl/pull/327
[#329]: https://github.com/map-jr/map-jr-gl/pull/329
[#331]: https://github.com/map-jr/map-jr-gl/pull/331
[#333]: https://github.com/map-jr/map-jr-gl/pull/333
[#335]: https://github.com/map-jr/map-jr-gl/pull/335
[#336]: https://github.com/map-jr/map-jr-gl/pull/336
[#337]: https://github.com/map-jr/map-jr-gl/pull/337
[#339]: https://github.com/map-jr/map-jr-gl/pull/339
[#340]: https://github.com/map-jr/map-jr-gl/pull/340
[#342]: https://github.com/map-jr/map-jr-gl/pull/342
[#343]: https://github.com/map-jr/map-jr-gl/pull/343
[#344]: https://github.com/map-jr/map-jr-gl/pull/344
[#345]: https://github.com/map-jr/map-jr-gl/pull/345
[#346]: https://github.com/map-jr/map-jr-gl/pull/346
[#347]: https://github.com/map-jr/map-jr-gl/pull/347
[#348]: https://github.com/map-jr/map-jr-gl/pull/348
[#349]: https://github.com/map-jr/map-jr-gl/pull/349
[#350]: https://github.com/map-jr/map-jr-gl/pull/350
[#352]: https://github.com/map-jr/map-jr-gl/pull/352
[#354]: https://github.com/map-jr/map-jr-gl/pull/354
[#356]: https://github.com/map-jr/map-jr-gl/pull/356
[#357]: https://github.com/map-jr/map-jr-gl/pull/357
[#358]: https://github.com/map-jr/map-jr-gl/pull/358
[#359]: https://github.com/map-jr/map-jr-gl/pull/359
[#362]: https://github.com/map-jr/map-jr-gl/pull/362
[#363]: https://github.com/map-jr/map-jr-gl/pull/363
[#366]: https://github.com/map-jr/map-jr-gl/pull/366
[#372]: https://github.com/map-jr/map-jr-gl/pull/372
[#373]: https://github.com/map-jr/map-jr-gl/pull/373
[#374]: https://github.com/map-jr/map-jr-gl/pull/374
[#375]: https://github.com/map-jr/map-jr-gl/pull/375
[#376]: https://github.com/map-jr/map-jr-gl/pull/376
[#378]: https://github.com/map-jr/map-jr-gl/pull/378
[#382]: https://github.com/map-jr/map-jr-gl/pull/382
[#398]: https://github.com/map-jr/map-jr-gl/pull/398
[#399]: https://github.com/map-jr/map-jr-gl/pull/399
[#401]: https://github.com/map-jr/map-jr-gl/pull/401
[#402]: https://github.com/map-jr/map-jr-gl/pull/402
[#405]: https://github.com/map-jr/map-jr-gl/pull/405
[#409]: https://github.com/map-jr/map-jr-gl/pull/409
[#413]: https://github.com/map-jr/map-jr-gl/pull/413
[#414]: https://github.com/map-jr/map-jr-gl/pull/414
[#416]: https://github.com/map-jr/map-jr-gl/pull/416
[#418]: https://github.com/map-jr/map-jr-gl/pull/418
[#419]: https://github.com/map-jr/map-jr-gl/pull/419
[#420]: https://github.com/map-jr/map-jr-gl/pull/420
[#422]: https://github.com/map-jr/map-jr-gl/pull/422
[#424]: https://github.com/map-jr/map-jr-gl/pull/424
[#426]: https://github.com/map-jr/map-jr-gl/pull/426
[#430]: https://github.com/map-jr/map-jr-gl/pull/430
[#432]: https://github.com/map-jr/map-jr-gl/pull/432
[#433]: https://github.com/map-jr/map-jr-gl/pull/433
[#434]: https://github.com/map-jr/map-jr-gl/pull/434
[#437]: https://github.com/map-jr/map-jr-gl/pull/437

## 0.3.0 (2026-11-14)

This entry covers the changes after 0.2.0 (the tag `v0.2.0`).

### Breaking changes

- `@map-jr/map-jr-gl` and `@map-jr/map-jr-gl/maplibre-compat`: an SVG image without a `viewBox` takes its size from
  its `width` and `height` attributes, in CSS pixels. Before, it was always 24×24, so a smaller drawing sat in the
  top-left corner and a larger one was cropped. An SVG with neither a `viewBox` nor `width` and `height` is still
  24×24. The size is read from the root `<svg>` element only. If an image now has another size than you want, give
  it a `viewBox`, or give `width` and `height` in the options of the image ([#176]).
- `@map-jr/map-jr-gl/vue`: `useMap` loads the map with `import()` when the component is mounted, so its `host` is
  still `null` inside the caller's own `onMounted`. Use the event `load` of `MapJr`, or watch `host` ([#179]).
- Both entries: a popup fires `close` when it starts to close, not after its fade of 110 ms. `isOpen()` is `false`
  during the fade. Code that waited for `close` to know that the element is gone must wait for the fade too ([#181]).

### New

- `@map-jr/map-jr-gl/vue`: the static code of `vue.js` is 2.8 KB gzip instead of 32.1 KB. `MapOverlay`, `MapImage`
  and `useMapHost` no longer load the map with the page, so `LazyMapJr` delays the map code as `docs/vue.md` says
  ([#179]).
- Several `setData` calls on one GeoJSON source in the same task send only the last data to the tile workers. Every
  promise still resolves. 50 calls in a loop send 2 messages instead of 100 ([#180]).

### Fixed

- `@map-jr/map-jr-gl/maplibre-compat`: `click`, `dblclick` and `contextmenu` reached the listener only after a query of
  all layers (469 to 857 ms in slow cases). The query now starts at `pointerdown` or `touchstart`, and the event comes
  when the answer is there, at most 300 ms after the pointer is up. `queryRenderedFeatures` in a click listener still
  has the features, also for a touch tap ([#174]).
- A click on the close button of a Vue `MapOverlay` popup sometimes did not close it ([#181]).
- The check of the size budgets measured the wrong engine file in some builds ([#183]).
- The README said that the package is not on npm ([#185]).

[#174]: https://github.com/map-jr/map-jr-gl/pull/174
[#176]: https://github.com/map-jr/map-jr-gl/pull/176
[#179]: https://github.com/map-jr/map-jr-gl/pull/179
[#180]: https://github.com/map-jr/map-jr-gl/pull/180
[#181]: https://github.com/map-jr/map-jr-gl/pull/181
[#183]: https://github.com/map-jr/map-jr-gl/pull/183
[#185]: https://github.com/map-jr/map-jr-gl/pull/185

## 0.2.0 (2026-11-14)

This is the first entry and the first version on npm. It covers the repository from its first commit (2026-11-10) to
the commit 6777dfa, which has the tag `v0.2.0`.

The name of the package is `@map-jr/map-jr-gl`
([issue 17](https://github.com/map-jr/map-jr-gl/issues/17)). Install it with `npm install @map-jr/map-jr-gl`.

### What the library does

- It draws a MapLibre style with WebGL2: fill, line, symbol, circle, heatmap, raster, hillshade, 3D building and
  background layers, from vector, raster, elevation, GeoJSON, image and PMTiles sources.
- It has two entries. `@map-jr/map-jr-gl` is the main API: `createMap` makes a map from one description (`MapSpec`),
  `update` changes it, and queries return promises. `@map-jr/map-jr-gl/maplibre-compat` has the `Map` class of
  MapLibre GL JS. [MapLibre compatibility](docs/maplibre-compatibility.md) lists the differences.
- The map draws in a worker when the browser can do that, and on the main thread when it cannot.
  [Browser support](docs/browser-support.md) says what each renderer needs.
- The field `images` of the description gives images (SVG, a URL or pixels) to the style layers by name (#120).
- A symbol layer draws icons that are always shown (no text, `icon-allow-overlap`) from buffers on the GPU. The cost
  of a frame does not grow with their number, unless labels must keep away from them (#122).
- A query for drawn features finds a feature of a symbol layer where its icon is drawn. Before, it was found within
  10 pixels of its point (#124). In one layer, the feature that is drawn on top comes first.
- The Vue and React components pass each event of the map on (`@moveend`, `onMoveend`, `@styleimagemissing` and the
  others).
- The adapters for Vue and React have the component `MapImage`: an image for the style layers, with the SVG
  written in the template and its parameters as the props of the slot (#128).
- An SVG image with slots (`{{name}}`) is a template. Each feature gives the slots their values, from its
  properties or from `params` of the `image` expression (#125).
- A marker layer draws markers on the canvas. It is shorthand for a GeoJSON source and a symbol layer with an
  image, so a click finds its markers and the layer has a place in the layer order (#125). `Marker` and `Popup` are
  also available as elements of the page.
- 3D terrain, hillshade, contour lines and elevation queries use one elevation source.
- The entry `@map-jr/map-jr-gl/server` renders the first view as SVG or as an image on Node.js 22 and on Cloudflare Workers.
- The adapters are `@map-jr/map-jr-gl/vue`, `@map-jr/map-jr-gl/nuxt`, `@map-jr/map-jr-gl/react` and `@map-jr/map-jr-gl/svelte`.
- The package has type declarations for each entry and a source map beside each built file ([#85], [#87], [#98]).
- The package has a development build of each entry beside the production build. In the development build, the main
  API writes one warning for each common mistake in a description or in a query, for example a container with the
  height 0 or an id in `interactiveLayers` that the style does not have. `package.json` names the development
  build under the `development` export condition, so a bundler that sets this condition uses it in development.
  The production build does not contain the checks ([#90], [#106]).
- `supported()` of both entries says whether the browser can show a map ([#116]).
- The page file and the worker file each contain the version of the package. The page writes one warning when the
  two versions differ, which can happen behind a CDN or a cache ([#116]).
- The [status table](README.md#status) of the README has the test results and the sizes of the built files.

### Behavior that changed during 0.2.0

These changes matter if you used a build of the repository from before 2026-11-12.

- Text uses the glyph files of the style, as MapLibre GL JS does. `glyphs: false` uses the fonts of the browser
  instead.
- The main API has one `queryFeatures` for all queries, and `watchFeatures` keeps an answer up to date.
- `queryFeatures` has the same meaning in both entries ([#117]). With `sources`, it reads the tile data of those
  sources. Without `sources`, it returns the features that the style layers draw, and it does not read other data.
  Before, `map.queryFeatures` of `@map-jr/map-jr-gl/maplibre-compat` always read the tile data: add `sources` to
  such a call.
- `radius` of `queryFeatures` is the distance around the place in pixels of the screen, in both kinds of query.
  Without `sources`, the default is 0. With `sources`, the default is 3 ([#117]).
- The methods `queryLayers` and `querySources` of the map are gone. Use `queryFeatures` without `sources` in
  place of `queryLayers`, and `queryFeatures` with `sources` in place of `querySources` ([#117]).
- In TypeScript, a call of `queryFeatures` that writes `sources` gives `QueriedFeature[]`, and a call without
  `sources` gives `RenderedFeature[]` ([#117]).
- In the main API, `queryFeatures` with a place of the form `{lng, lat}` and without `sources` is rejected with a
  message that names the accepted forms ([#90]).
- `createMap()` and `update()` throw when the description has no `style` ([#57]).
- A style or a source that fails fires `error`, and the map continues with the other sources ([#63]). The main API
  reports each error to `onError`, or to the console when the description has no `onError` ([#65]).
- `idle` fires after changed data is drawn. Directly after `setData`, the source is not loaded ([#62]).
- When two styles are requested in quick succession, the map uses the later one, also when the earlier one answers
  later ([#61]). The same is true for two `setData` calls with URLs ([#81]).
- A query is rejected when the map is removed or loses its WebGL context. When a listener throws, the map fires
  `error`, and the listeners after it get the event ([#109]).
- A map with the worker renderer goes to the main thread and writes one warning when the worker loses its WebGL
  context before its first frame, loses it twice within 10 seconds, or does not draw in the 5 seconds after its first
  start ([issue 119](https://github.com/map-jr/map-jr-gl/issues/119)) or after the map has started it again. Before, the map started a worker again without end and did not load. When the main thread
  fails in the same way after a restart, the map fires `error`
  ([issue 78](https://github.com/map-jr/map-jr-gl/issues/78), [#110]).
- A map that cannot start, for example without WebGL2, fires one `error` that says what to do, and it shows a
  message in the container (an element with the class `map-jr-unavailable`). Before, the container stayed empty
  ([#116]).
- `getVersion()` of `@map-jr/map-jr-gl/maplibre-compat` returns the version of the package ([#116]).
- The `queryFeatures` example of the gallery gives an answer for each click, and its forms for the main API pass
  `sources` ([#115]).
- A camera animation that is not `essential` does not run when the system asks for less motion
  (`prefers-reduced-motion: reduce`). The container of the map has a role and shows the keyboard focus ([#71]).
- In `@map-jr/map-jr-gl/maplibre-compat`, an option that has no effect writes one warning, and a style call that the library
  refuses fires `error` ([#70]). `setMaxBounds` moves the center into the bounds at once ([#93]).
- The server renderer has time limits, a size limit and a list of allowed hosts for its requests ([#96]).
- Two ways for HTML from data to reach the page are closed: the color of a marker, and the attribution of the
  first view from a server.

### What is known not to work

- **Without WebGL2** no map can be shown. `supported()` of both entries says so before a map is made. A map that is
  made anyway fires one `error` and shows a message in the container.
- **Not available:** globe and other projections, sky, fog, custom layers, color relief, video and canvas sources,
  MapLibre Tiles (MLT), and the properties in
  [What is not available](docs/maplibre-compatibility.md#what-is-not-available).
- **`queryRenderedFeatures` and `querySourceFeatures`** give the complete result as a promise, because the tile
  data is in a worker. Code from MapLibre GL JS needs `await`.
- **Plugins** that read `map.style` or `map.painter` do not work.
- **The server renderer** does not draw heatmap and hillshade layers.
- **Terrain, hillshade and contour lines** need `OffscreenCanvas` in a worker. No automatic run covers a browser
  without it, a real iPhone or Android. See [Browser support](docs/browser-support.md).
- **Safari 27.2 on a hosted macOS runner** cannot use the worker renderer: a worker draws one frame and then
  stops, and its WebGL context is lost. Since [#110] the map goes to the main thread there and loads (seen in one
  run of the Safari job). The cause is not known. A worker that stops with no lost context at the first start is
  not detected. The same Safari draws in a worker on a Mac with a GPU.
- The package contains ES modules only. `require('@map-jr/map-jr-gl')` does not work.
- The [open issues](https://github.com/map-jr/map-jr-gl/issues) list the other known faults by priority.

[#57]: https://github.com/map-jr/map-jr-gl/pull/57
[#61]: https://github.com/map-jr/map-jr-gl/pull/61
[#62]: https://github.com/map-jr/map-jr-gl/pull/62
[#63]: https://github.com/map-jr/map-jr-gl/pull/63
[#65]: https://github.com/map-jr/map-jr-gl/pull/65
[#70]: https://github.com/map-jr/map-jr-gl/pull/70
[#71]: https://github.com/map-jr/map-jr-gl/pull/71
[#81]: https://github.com/map-jr/map-jr-gl/pull/81
[#85]: https://github.com/map-jr/map-jr-gl/pull/85
[#87]: https://github.com/map-jr/map-jr-gl/pull/87
[#90]: https://github.com/map-jr/map-jr-gl/pull/90
[#93]: https://github.com/map-jr/map-jr-gl/pull/93
[#96]: https://github.com/map-jr/map-jr-gl/pull/96
[#98]: https://github.com/map-jr/map-jr-gl/pull/98
[#106]: https://github.com/map-jr/map-jr-gl/pull/106
[#109]: https://github.com/map-jr/map-jr-gl/pull/109
[#110]: https://github.com/map-jr/map-jr-gl/pull/110
[#115]: https://github.com/map-jr/map-jr-gl/pull/115
[#116]: https://github.com/map-jr/map-jr-gl/pull/116
[#117]: https://github.com/map-jr/map-jr-gl/pull/117
[#440]: https://github.com/map-jr/map-jr-gl/pull/440
[#441]: https://github.com/map-jr/map-jr-gl/pull/441
[#443]: https://github.com/map-jr/map-jr-gl/pull/443
[#444]: https://github.com/map-jr/map-jr-gl/pull/444
[#446]: https://github.com/map-jr/map-jr-gl/pull/446
[#447]: https://github.com/map-jr/map-jr-gl/pull/447
[#448]: https://github.com/map-jr/map-jr-gl/pull/448
[#449]: https://github.com/map-jr/map-jr-gl/pull/449
[#451]: https://github.com/map-jr/map-jr-gl/pull/451
[#452]: https://github.com/map-jr/map-jr-gl/pull/452
[#453]: https://github.com/map-jr/map-jr-gl/pull/453
[#454]: https://github.com/map-jr/map-jr-gl/pull/454
[#456]: https://github.com/map-jr/map-jr-gl/pull/456
