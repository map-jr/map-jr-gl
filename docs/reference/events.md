# Events

Call [`map.listen(type, fn)`](map.md#listen) to run a function each time an event happens. `listen` returns a function
that stops the listener:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

const stop = map.listen('moveend', () => {
  console.log(map.state.get().view.center);
});
```

To wait for one event, use `await map.once('load')`. For clicks on features, for the view and for errors, set `onClick`,
`onViewChange` and `onError` in the [description](description.md#mapdescription) instead. See
[Clicks, hover and queries](../guide/clicks-and-queries.md) for examples.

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
| `stats` | [`MapEventBase`](#mapeventbase)`<'stats'> & {fps: number; frameMs: number; labels: number}` | About once a second while the map draws: the frames per second, the time of a frame in milliseconds and the number of labels. |
| `styleimagemissing` | [`MapEventBase`](#mapeventbase)`<'styleimagemissing'> & {id: string}` | The style names an image (`id`) that the map does not have. |
| `terrain` | [`MapEventBase`](#mapeventbase)`<'terrain'> & {terrain: {source: string; exaggeration?: number} \| null}` | The terrain changed. |
| `projectiontransition` | [`MapEventBase`](#mapeventbase)`<'projectiontransition'> & {newProjection: string}` | The projection was applied, by a new style or a change of the projection type. |
| `geolocate` | [`MapEventBase`](#mapeventbase)`<'geolocate'> & {coords: GeolocationCoordinates}` | The geolocate control of `@map-jr/map-jr-gl/controls` received a position. |
| `error` | [`MapEventBase`](#mapeventbase)`<'error'> & {error: MapError; sourceId?: string}` | An error of the map. |
<!-- ref:MapEvents:end -->

### Which event to wait for

| To do this | Use |
|---|---|
| Call methods that need the style | `load`. It comes once. |
| Do something after each new style | `style.load` |
| Wait until the map is completely drawn, for example before a screenshot | `idle`. It comes each time that the map has finished. |
| Wait until one source has loaded | `sourcedata` with `isSourceLoaded: true`, or [`state.sources[id].loaded`](state.md#sourcestate) |

A tile that does not load does not hold back `idle`. The map reports the error and requests the tile again later.

## `MapEventBase`

Every event has these members:

<!-- ref:MapEventBase:start -->
| Name | Type | Description |
|---|---|---|
| `type` | `string` | The name of the event. |
| `target` | [`MapInstance`](map.md#mapinstance) | The map that fired the event, as `createMap` returned it. |
<!-- ref:MapEventBase:end -->

## `MapPointerEvent`

The mouse events have these members:

<!-- ref:MapPointerEvent:start -->
| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The point in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position under the pointer, `[lng, lat]`. |
| `originalEvent` | `MouseEvent` | The DOM event. |
| `preventDefault` | `() => void` | Stops what the map does for this event. |
| `defaultPrevented` (read only) | `boolean` | Whether a listener called `preventDefault()`. |
<!-- ref:MapPointerEvent:end -->

Call `preventDefault()` to stop what the map does for the event. This map does not zoom after a double click:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
map.listen('dblclick', event => event.preventDefault());
```

## `MapTouchEvent`

The touch events share the members of `MapPointerEvent`, and add these:

<!-- ref:MapTouchEvent:start -->
| Name | Type | Description |
|---|---|---|
| `points` | `{x: number; y: number}[]` | The point of each finger on the map, in CSS pixels from the top left corner of the map. |
| `lngLats` | `[number, number][]` | The position of each finger on the map, `[lng, lat]`. |
<!-- ref:MapTouchEvent:end -->

## `MapPressFeatures`

`mousedown` and `touchstart` also have the features under the pointer. Set `interactiveLayers` in the description to
choose the layers.

<!-- ref:MapPressFeatures:start -->
| Name | Type | Description |
|---|---|---|
| `features` | [`RenderedFeature`](types.md#renderedfeature)`[]` | The features of `interactiveLayers` under the press, the top one first, as `onClick` has them. |
<!-- ref:MapPressFeatures:end -->

See [Drag a feature](../examples/drag-feature.md) to let the user move a feature.

## `MapDragEvent`

`dragstart`, `drag` and `dragend` have this member:

<!-- ref:MapDragEvent:start -->
| Name | Type | Description |
|---|---|---|
| `originalEvent` | `MouseEvent \| TouchEvent` | The mouse or touch event that moved the map. |
<!-- ref:MapDragEvent:end -->

## `MapDataEvent`

`styledata`, `sourcedata`, `data` and their `loading` events have these members:

<!-- ref:MapDataEvent:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `dataType` **required** | `'source' \| 'style'` | | Whether the event concerns the style or one source. |
| `sourceId` | `string` | | The id of the source, for `dataType: 'source'`. |
| `isSourceLoaded` | `boolean` | | Whether the source has loaded, for `dataType: 'source'`. |
| `source` | `unknown` | | The source as the style specifies it, for `dataType: 'source'`. |
<!-- ref:MapDataEvent:end -->

## `MapErrorInfo`

`onError` receives the error and this object, which names the source that failed:

| Name | Type | Description |
|---|---|---|
| `sourceId` | `string` | The id of the source, or `undefined` for an error that belongs to no source. |

```js
import {createMap} from '@map-jr/map-jr-gl';

createMap('map', {
  style: 'https://demotiles.maplibre.org/style.json',
  onError: (error, {sourceId}) =>
    console.warn(
      sourceId ? `The source "${sourceId}" failed:` : 'The map failed:',
      error.message,
    ),
});
```

For a failed request, the `MapError` also has `status`, the HTTP status, and `url`. The `status` is 0 when no response
arrives, for example when the user is offline. Without `onError`, the map writes each error to the console.

## A lost WebGL context

The browser can take the graphics memory away from a page, for example on a phone after the page was in the background.
The map then starts again with the same view, layers and data, and your code does not need to do anything. The events
`webglcontextlost` and `webglcontextrestored` report the start and the end.

## See also

- [The state](state.md), to read what the map shows now
- [`listen`](map.md#listen) and [`once`](map.md#once), for the methods
