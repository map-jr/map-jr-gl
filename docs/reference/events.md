# Events

A map of `@map-jr/map-jr-gl` fires events when it loads, moves, renders and receives input. To receive them, call
[`map.listen(type, fn)`](map.md#listen) or [`map.once(type)`](map.md#once). For the common needs, read
[the state](state.md) or set `onClick`, `onViewChange` and `onError` in the [description](description.md#mapdescription).
`onError` is `(error: Error, info: MapErrorInfo) => void`, and it receives the errors of the `error` event (see
[`MapErrorInfo`](#maperrorinfo)).

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
const stop = map.listen('click', event => console.log(event.lngLat));
```

## `MapEvents`

<!-- ref:MapEvents:start -->
| Name | Type | Description |
|---|---|---|
| `load` | [`MapEventBase`](#mapeventbase)`<'load'>` | The style and the tiles of the first view have loaded. |
| `idle` | [`MapEventBase`](#mapeventbase)`<'idle'>` | Nothing moves and nothing loads. |
| `render` | [`MapEventBase`](#mapeventbase)`<'render'>` | The map has drawn a frame. |
| `resize` | [`MapEventBase`](#mapeventbase)`<'resize'>` | The size of the map has changed. |
| `remove` | [`MapEventBase`](#mapeventbase)`<'remove'>` | The map is removed. |
| `style.load` | [`MapEventBase`](#mapeventbase)`<'style.load'>` | A complete style has loaded. |
| `webglcontextlost` | [`MapEventBase`](#mapeventbase)`<'webglcontextlost'>` | The browser has taken the WebGL context away. |
| `webglcontextrestored` | [`MapEventBase`](#mapeventbase)`<'webglcontextrestored'>` | The map has a WebGL context again after `webglcontextlost`. |
| `movestart` | [`MapEventBase`](#mapeventbase)`<'movestart'>` | The view starts to change. |
| `move` | [`MapEventBase`](#mapeventbase)`<'move'>` | The view changes. |
| `moveend` | [`MapEventBase`](#mapeventbase)`<'moveend'>` | The view has stopped changing. |
| `zoomstart` | [`MapEventBase`](#mapeventbase)`<'zoomstart'>` | The zoom starts to change. |
| `zoom` | [`MapEventBase`](#mapeventbase)`<'zoom'>` | The zoom changes. |
| `zoomend` | [`MapEventBase`](#mapeventbase)`<'zoomend'>` | The zoom has stopped changing. |
| `rotatestart` | [`MapEventBase`](#mapeventbase)`<'rotatestart'>` | The bearing starts to change. |
| `rotate` | [`MapEventBase`](#mapeventbase)`<'rotate'>` | The bearing changes. |
| `rotateend` | [`MapEventBase`](#mapeventbase)`<'rotateend'>` | The bearing has stopped changing. |
| `pitchstart` | [`MapEventBase`](#mapeventbase)`<'pitchstart'>` | The pitch starts to change. |
| `pitch` | [`MapEventBase`](#mapeventbase)`<'pitch'>` | The pitch changes. |
| `pitchend` | [`MapEventBase`](#mapeventbase)`<'pitchend'>` | The pitch has stopped changing. |
| `rollstart` | [`MapEventBase`](#mapeventbase)`<'rollstart'>` | The roll starts to change. |
| `roll` | [`MapEventBase`](#mapeventbase)`<'roll'>` | The roll changes. |
| `rollend` | [`MapEventBase`](#mapeventbase)`<'rollend'>` | The roll has stopped changing. |
| `dragstart` | [`MapDragEvent`](#mapdragevent) | The user starts to drag the map. |
| `drag` | [`MapDragEvent`](#mapdragevent) | The user drags the map. |
| `dragend` | [`MapDragEvent`](#mapdragevent) | The user stops dragging the map. |
| `dblclick` | [`MapPointerEvent`](#mappointerevent)`<'dblclick'>` | A double click on the map. |
| `contextmenu` | [`MapPointerEvent`](#mappointerevent)`<'contextmenu'>` | The browser asks for a context menu over the map, usually after a click with the right mouse button. |
| `mousedown` | [`MapPointerEvent`](#mappointerevent)`<'mousedown'> & `[`MapPressFeatures`](#mappressfeatures) | A mouse button is pressed over the map. |
| `mousemove` | [`MapPointerEvent`](#mappointerevent)`<'mousemove'>` | The mouse moves over the map. |
| `mouseup` | [`MapPointerEvent`](#mappointerevent)`<'mouseup'>` | A mouse button is released over the map. |
| `mouseover` | [`MapPointerEvent`](#mappointerevent)`<'mouseover'>` | The mouse enters the map. |
| `mouseout` | [`MapPointerEvent`](#mappointerevent)`<'mouseout'>` | The mouse leaves the map. |
| `touchstart` | [`MapTouchEvent`](#maptouchevent)`<'touchstart'> & `[`MapPressFeatures`](#mappressfeatures) | A finger touches the map. |
| `touchmove` | [`MapTouchEvent`](#maptouchevent)`<'touchmove'>` | A finger moves on the map. |
| `touchend` | [`MapTouchEvent`](#maptouchevent)`<'touchend'>` | A finger leaves the map. |
| `touchcancel` | [`MapTouchEvent`](#maptouchevent)`<'touchcancel'>` | The browser cancels a touch on the map. |
| `styledata` | [`MapDataEvent`](#mapdataevent)`<'styledata'>` | The style has changed. |
| `sourcedata` | [`MapDataEvent`](#mapdataevent)`<'sourcedata'>` | A source has new data. |
| `data` | [`MapDataEvent`](#mapdataevent)`<'data'>` | Each time that `styledata` or `sourcedata` fires. |
| `styledataloading` | [`MapDataEvent`](#mapdataevent)`<'styledataloading'>` | The style starts to load. |
| `sourcedataloading` | [`MapDataEvent`](#mapdataevent)`<'sourcedataloading'>` | A source starts to load. |
| `dataloading` | [`MapDataEvent`](#mapdataevent)`<'dataloading'>` | Each time that `styledataloading` or `sourcedataloading` fires. |
| `click` | [`MapPointerEvent`](#mappointerevent)`<'click'>` | A click on the map. |
| `wheel` | [`MapPointerEvent`](#mappointerevent)`<'wheel', WheelEvent>` | A turn of the mouse wheel over the map. |
| `boxzoomstart` | [`MapEventBase`](#mapeventbase)`<'boxzoomstart'> & {originalEvent: PointerEvent}` | A zoom to a box drawn with the Shift key and a drag starts. |
| `boxzoomcancel` | [`MapEventBase`](#mapeventbase)`<'boxzoomcancel'> & {originalEvent: Event}` | A zoom to a box is canceled. |
| `boxzoomend` | [`MapEventBase`](#mapeventbase)`<'boxzoomend'> & {originalEvent: Event; boxZoomBounds: [[number, number], [number, number]]}` | A zoom to a box ends, with the bounds of the box as `boxZoomBounds`. |
| `stats` | [`MapEventBase`](#mapeventbase)`<'stats'> & {fps: number; frameMs: number; labels: number}` | About once a second while the map renders: the frames per second, the CPU time of a frame in milliseconds on the thread that renders, and the number of labels placed. |
| `styleimagemissing` | [`MapEventBase`](#mapeventbase)`<'styleimagemissing'> & {id: string}` | The style names an image (`id`) that the map does not have. |
| `terrain` | [`MapEventBase`](#mapeventbase)`<'terrain'> & {terrain: {source: string; exaggeration?: number} \| null}` | The terrain changed. |
| `projectiontransition` | [`MapEventBase`](#mapeventbase)`<'projectiontransition'> & {newProjection: string}` | The projection was applied, by a new style or a change of the projection type. |
| `geolocate` | [`MapEventBase`](#mapeventbase)`<'geolocate'> & {coords: GeolocationCoordinates}` | The geolocate control of `@map-jr/map-jr-gl/controls` received a position. |
| `error` | [`MapEventBase`](#mapeventbase)`<'error'> & {error: unknown; sourceId?: string}` | An error of the map. |
<!-- ref:MapEvents:end -->

A position in an event is `[lng, lat]`, and a box is `[[west, south], [east, north]]`.

- `load` fires once, before the first `idle`.
- `style.load` fires each time that a new style has loaded.
- `remove` fires during [`destroy()`](map.md#destroy), before the pending queries reject.
- `load` and `idle` wait until each image that is given as SVG text, and each variant of an SVG template, is drawn
  for the first time, for at most 10 s. Later changes of an image do not delay them, and an image that is replaced
  before its first drawing is not waited for. After the map starts again (a lost WebGL context, or a move to the main
  thread), `idle` waits in the same way until the images are drawn again. Neither event waits for the file of an image
  that is given as a URL.
- `idle` waits for the tiles of the view. A tile whose request fails with a network error or an HTTP status 408, 429 or 5xx
  is handled as follows:
  - It is requested again after 0.5 s, 1 s and 2 s. The first failure fires `error`, and the retries fire none.
  - When the answer has a `Retry-After` header (a number of seconds or an HTTP date), the tile waits that long before
    the next request, up to 60 s. `idle` waits for such a retry.
  - After the fourth failure, the map is idle without the tile. While the view needs the tile, the map requests it
    again every 15 s in the background: the map stays idle, a failure fires no `error`, and a tile that arrives is
    drawn.
  - A status 4xx other than 404, 408 and 429, a rejection by a custom protocol, an error of `transformRequest` and a raster or
    raster-dem tile whose image cannot be decoded are final: the tile is not requested again. A 404 is a tile that the server does
    not have, and it is not an error.
- A glyph file (`glyphs` of the style) whose request fails is handled as follows:
  - The main entry fires `error` once for the file, also for a 404. The compat entry
    (`@map-jr/map-jr-gl/maplibre-compat`) fires no `error`: it writes one warning to the console for each file.
  - The labels draw the characters of the file with the fonts of the device, and the map is idle without the file.
  - A network error or an HTTP status 5xx requests the file again after 0.5 s, 1 s and 2 s, and then every 15 s, up
    to 12 times. These requests run in the background and report nothing. When one of them loads the file, the labels
    are drawn with its glyphs.
- `data` fires with each `styledata` and `sourcedata`, and `dataloading` with each `styledataloading` and
  `sourcedataloading`. `styledata` has `dataType: 'style'`.
- When new data of a GeoJSON source starts to load, `sourcedataloading` and `dataloading` have `sourceId`,
  `isSourceLoaded: false` and `source`. When it has loaded, `sourcedata` and `data` have `isSourceLoaded: true`.
- A `vector` source reports that its tiles for the view have loaded in the ways below, which differ in the two
  entries. A source that no layer and no terrain uses loads no tiles, so the compat entry fires no event with `tile`
  for it, only the final events.
  - The main entry (`@map-jr/map-jr-gl`) fires `sourcedata` and then `data` once for the source, with `sourceId`,
    `isSourceLoaded: true` and `source`, when its tiles for the view have loaded. It fires no event for a single
    tile, and no `sourcedataloading` for a source that has no new data to load. When the view moves to tiles that
    are not there, it fires the same events again after they have loaded.
  - In the main entry, [`state.sources[id].loaded`](state.md#sourcestate) changes to `true` just before these events,
    so a listener of `sourcedata` reads `true` in the state. It changes to `false` as soon as the map knows that it
    needs other tiles, which is before the events of the next load.
  - The compat entry (`@map-jr/map-jr-gl/maplibre-compat`) fires `sourcedata` and `data` for each tile that loads
    (`e.tile` is set), with `isSourceLoaded: false` while other tiles of the view load. When the tiles of the view
    have loaded, it fires one more `sourcedata` and `data` without `tile` and with `isSourceLoaded: true`.
    `map.isSourceLoaded(id)` gives the same answer at any time.
  - To wait for the first tiles of a source, check `state.sources[id].loaded` (main entry) or
    `map.isSourceLoaded(id)` (compat entry) first, because a source can have loaded before the listener starts, and
    then listen for `sourcedata` with `isSourceLoaded: true`.
- `idle` is a later and wider signal: it fires when every source has loaded its tiles for the view, and nothing moves
  and nothing else loads (see `idle` in the table of `MapEvents`). Use `sourcedata` or `state.sources[id].loaded` for
  one source, and `idle` for the whole map.
- `load` fires once, when the style and the tiles of the first view have loaded. In both entries, the `sourcedata`
  of each source with `isSourceLoaded: true` comes before it, so in a `load` listener `state.sources[id].loaded` (main
  entry) and `map.isSourceLoaded(id)` (compat entry) are `true` for each source of the style. A source that the
  listener adds loads later.
- `projectiontransition` fires for each new style, and when `projection` of the description or the control `globe`
  changes the type. `newProjection` is `'mercator'`, `'globe'`, `'vertical-perspective'` or `'identity'`. An expression results in
  `'globe'`, and a type that the library does not know results in `'mercator'`.
- `stats` fires at most once a second while the map renders. `labels` counts the labels and icons that the last frame
  placed. Icons that the map draws from buffers are not counted: see [Markers and popups](../guide/markers-and-popups.md#keep-many-markers-fast).
- `error` has the value that failed, which can be other than an `Error`. `onError` of the description receives the
  same errors as `Error` objects. Without `onError`, the map writes each error to the console.
- The `error` of a request that failed (a style, a TileJSON, a sprite, an image, a font file, a glyph file or a tile) has the number
  `status` (the HTTP status, or 0 when the request got no response) and the string `url` (the URL before
  `transformRequest` changes it). A timeout, a rejection by a protocol or by `transformRequest`, and a failure that is
  not a request have neither. The main entry gives plain `Error` objects; the class `AJAXError` exists only in
  `@map-jr/map-jr-gl/maplibre-compat`. A tile that answers 404 fires no `error`.

## A lost WebGL context

When the browser takes the WebGL context away, the map fires `webglcontextlost`, starts again on a new canvas with
the same view and data, and fires `webglcontextrestored`. This list is the state set by the description or by calls
that the new canvas keeps:

- the style with the changes of calls: sources, layers, paint and layout properties, filters, terrain, sky, light,
  projection and the global state;
- the data of the GeoJSON sources, the images and the feature state;
- the camera padding, the limits of the camera (`minZoom`, `maxZoom`, `minPitch`, `maxPitch` and `maxBounds`) and
  `transformRequest`;
- the fonts: in `@map-jr/map-jr-gl` the `fonts` of the description, and in `@map-jr/map-jr-gl/maplibre-compat` the
  option `fonts` and the fonts of `addFonts`, which only that entry has;
- in `@map-jr/map-jr-gl/maplibre-compat`, the function of the option `transformConstrain` or of
  `setTransformConstrain`, the values of `setSourceTileLodParams` and the custom layers, whose `onAdd` runs again
  with the new context.

A map at rest fires no `movestart` and no `moveend` for the restart. An `easeTo` or `flyTo` that runs at the loss goes
on in the new engine for the time that is left and fires one `moveend` at its end. When that time has run out before
the restart, the camera goes to the target at once.

A map that renders in a worker starts again on the main thread when the worker loses the context before its first
frame or twice within 10 seconds, renders no frame for 5 seconds after a start, or later stops answering the map for
more than 10 seconds (it fires `webglcontextlost` first). With `renderer: 'worker'`, the map then warns.

When the main thread also loses the context before its first
frame, or renders no frame for 15 seconds, the map fires `error` and does not start again. Time in which the page is
hidden or the map has no size does not count.

## `MapEventBase`

Every event has these members:

<!-- ref:MapEventBase:start -->
| Name | Type | Description |
|---|---|---|
| `type` | `string` | The name of the event. |
| `target` | [`MapInstance`](map.md#mapinstance) | The map that fired the event, as `createMap` returned it. |
<!-- ref:MapEventBase:end -->

## `MapPointerEvent`

The events of the mouse (`click`, `dblclick`, `contextmenu`, `mousedown`, `mousemove`, `mouseup`, `mouseover`,
`mouseout` and `wheel`) have these members:

<!-- ref:MapPointerEvent:start -->
| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The point in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position under the pointer, `[lng, lat]`. |
| `originalEvent` | `MouseEvent` | The DOM event. |
| `preventDefault` | `() => void` | Stops what the map does for this event. |
| `defaultPrevented` (read only) | `boolean` | Whether a listener called `preventDefault()`. |
<!-- ref:MapPointerEvent:end -->

A listener that calls `preventDefault()` stops what the map does for the event, such as a drag or a zoom.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
map.listen('dblclick', event => event.preventDefault());
```

## `MapTouchEvent`

The events of a touch have the members of `MapPointerEvent`, with a `PointerEvent` as `originalEvent`, and these:

<!-- ref:MapTouchEvent:start -->
| Name | Type | Description |
|---|---|---|
| `points` | `{x: number; y: number}[]` | The point of each finger on the map, in CSS pixels from the top left corner of the map. |
| `lngLats` | `[number, number][]` | The position of each finger on the map, `[lng, lat]`. |
<!-- ref:MapTouchEvent:end -->

## `MapPressFeatures`

`mousedown` and `touchstart` have this member besides those of `MapPointerEvent` and `MapTouchEvent`:

<!-- ref:MapPressFeatures:start -->
| Name | Type | Description |
|---|---|---|
| `features` | [`RenderedFeature`](types.md#renderedfeature)`[]` | The features of `interactiveLayers` under the press, the top one first, as `onClick` has them. |
<!-- ref:MapPressFeatures:end -->

The map asks for the features before its listeners of a press run, and it waits for the answer for up to 300 ms. The
press holds the drag for that time, so that a listener that calls `preventDefault()` for a press on a feature keeps the
map from panning, with a mouse and with a finger. Without `interactiveLayers`, `features` is empty. To drag a feature
of a GeoJSON source, a draggable entry of `interactiveLayers` with
[`onFeatureDrag`](description.md#onfeaturedrag) does this work, as the recipe
[Drag a feature](../recipes/drag-feature.md) shows.

## `MapDragEvent`

`dragstart`, `drag` and `dragend` have this member:

<!-- ref:MapDragEvent:start -->
| Name | Type | Description |
|---|---|---|
| `originalEvent` | `MouseEvent \| TouchEvent` | The mouse or touch event that moved the map. |
<!-- ref:MapDragEvent:end -->

## `MapDataEvent`

The events of the data (`styledata`, `sourcedata`, `data` and the events that end in `loading`) have these members:

<!-- ref:MapDataEvent:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `dataType` **required** | `'source' \| 'style'` | | Whether the event concerns the style or one source. |
| `sourceId` | `string` | | The id of the source, for `dataType: 'source'`. |
| `isSourceLoaded` | `boolean` | | For `dataType: 'source'`: `true` on `sourcedata` and `data`, which fire once the source has loaded (for every type of source), and `false` on `sourcedataloading` and `dataloading`. |
| `source` | `unknown` | | The source as the style specifies it, for `dataType: 'source'`. |
<!-- ref:MapDataEvent:end -->

## `MapErrorInfo`

The second argument of `onError` of the description, of the event `error` of the Vue component and of `onError` of the
React component. The map passes an object each time, also when the error belongs to no source. The `map-error` event
of `<map-jr>` puts the `sourceId` on the `Error` instead (see [`<map-jr>`](element.md)).

| Name | Type | Default | Description |
|---|---|---|---|
| `sourceId` | `string` | | The id of the source of a tile, TileJSON, GeoJSON URL, PMTiles archive or image that failed to load. The object has no `sourceId` when the error belongs to no source. |

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://demotiles.maplibre.org/style.json',
  onError: (error, {sourceId}) =>
    console.warn(
      sourceId ? `the source "${sourceId}" failed:` : 'the map failed:',
      error.message,
    ),
});
```

## See also

- [`listen`](map.md#listen) and [`once`](map.md#once) for how to receive events.
- [The state](state.md) for the values that a subscriber can watch in place of events.
