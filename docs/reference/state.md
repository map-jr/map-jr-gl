# The state

`map.state` is the current state of the map: the view, whether the map has loaded, and the features under the pointer.
Read the state with `get()`, or call `subscribe` to run a function after each change:

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 15},
  interactiveLayers: ['building'],
});

console.log(map.state.get().view.zoom);

const stop = map.state.subscribe(
  state => state.hover,
  buildings => console.log(buildings[0]?.properties),
);
```

The first function selects a part of the state, and the second function runs only when that part changes. Call `stop()`
to end the subscription.

In a framework, read the state with [`useMapState`](react.md#usemapstate) in React, [`useMapJr`](vue.md#usemapjr) in Vue
or [`mapState`](svelte.md#mapstate) in Svelte.

## `Readable`

The type of `map.state` is `Readable<MapState>`:

<!-- ref:Readable:start -->
| Name | Type | Description |
|---|---|---|
| `get` | `() => T` | Returns the current value. |
| `subscribe` | `(fn: (value: T) => void) => () => void` | Calls `fn` after each change. |
| `subscribe` | `<S>(select: (value: T) => S, fn: (part: S, value: T) => void) => () => void` | Calls `fn` when the part that `select` returns has changed (compared with `Object.is`). |
<!-- ref:Readable:end -->

`subscribe` returns a function that ends the subscription. A state object never changes: each change of the map creates
a new object.

## `MapState`

<!-- ref:MapState:start -->
| Name | Type | Description |
|---|---|---|
| `loaded` | `boolean` | Whether the style and the tiles of the view have loaded for the first time. |
| `idle` | `boolean` | Whether the camera is still and nothing loads. |
| `moving` | `boolean` | Whether the camera moves. |
| `view` | [`View`](#view) | The current view. |
| `hover` | [`RenderedFeature`](types.md#renderedfeature)`[]` | The features of `interactiveLayers` under the pointer, the top one first. |
| `pointer` | [`PointerPosition`](#pointerposition)` \| null` | Where the pointer is over the map, or `null` when it is not over the map. |
| `renderer` | `'worker' \| 'main' \| undefined` | The thread that renders the map, or `undefined` until `loaded` is `true`. |
| `firstViewZoom` | `number \| undefined` | The zoom level at which the map shows the same as the image from the server, for a map with `view`. |
| `colorScheme` | `'light' \| 'dark'` | The color scheme of the controls: `colorScheme` of the description, with `'auto'` resolved. |
| `sources` | `Record<string, `[`SourceState`](#sourcestate)`>` | One entry for each source of the style and of `sources`, by id. |
<!-- ref:MapState:end -->

- `hover` changes when the pointer moves to another feature, and not at each move of the pointer. Set
  `interactiveLayers` in the description to choose the layers.
- `pointer` changes at each move of the mouse. A touch does not set `pointer`.
- To receive the errors of the map, set [`onError`](events.md#mapevents) in the description.

## `View`

<!-- ref:View:start -->
| Name | Type | Description |
|---|---|---|
| `center` | `[number, number]` | The center of the view, `[lng, lat]`. |
| `zoom` | `number` | The zoom level. |
| `bearing` | `number` | The bearing in degrees clockwise from north. |
| `pitch` | `number` | The pitch in degrees from straight down. |
| `roll` | `number` | The roll in degrees, the turn of the camera about its line of sight. |
| `bounds` | `[[number, number], [number, number]]` | The smallest box that contains the visible map, `[[west, south], [east, north]]`. |
<!-- ref:View:end -->

## `SourceState`

`sources` says which sources still load. For example, `state.sources.openmaptiles?.loaded` is `false` while the map
loads tiles of the source `openmaptiles`.

<!-- ref:SourceState:start -->
| Name | Type | Description |
|---|---|---|
| `loaded` | `boolean` | Whether the tiles of the source for the current view have loaded. |
<!-- ref:SourceState:end -->

To show a text while the tiles load, subscribe to that value:

```js
import {createMap} from '@map-jr/map-jr-gl';

const status = document.getElementById('status');
const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

map.state.subscribe(
  state => state.sources.openmaptiles?.loaded,
  loaded => {
    status.textContent = loaded ? '' : 'Loading the map';
  },
);
```

`loaded` also becomes `true` when a request fails.

## `PointerPosition`

<!-- ref:PointerPosition:start -->
| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The point in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position under the pointer, `[lng, lat]`. |
<!-- ref:PointerPosition:end -->

## See also

- [Clicks, hover and queries](../guide/clicks-and-queries.md), to react to the pointer
- [Events](events.md), for the events that `map.listen` receives
- [`createStore`](exports.md#createstore), to create a store of the same kind for your app
