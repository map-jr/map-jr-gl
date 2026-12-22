# The state

The state (`MapState`) holds what a map of `@map-jr/map-jr-gl` reports: the view, whether the map has loaded and is
idle, and the features under the pointer. [`map.state`](map.md#state) is a store of the state: `get()` returns it, and
`subscribe` calls a function at each change.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  interactiveLayers: ['building-3d'],
});
console.log(map.state.get().view.zoom);
const stop = map.state.subscribe(
  state => state.hover,
  buildings => console.log(buildings[0]?.properties),
);
```

## `Readable`

`map.state` has the type `Readable<MapState>`. In the table, `T` is `MapState`.

<!-- ref:Readable:start -->
| Name | Type | Description |
|---|---|---|
| `get` | `() => T` | Returns the current value. |
| `subscribe` | `(fn: (value: T) => void) => () => void` | Calls `fn` after each change. |
| `subscribe` | `<S>(select: (value: T) => S, fn: (part: S, value: T) => void) => () => void` | Calls `fn` when the part that `select` returns has changed (compared with `Object.is`). |
<!-- ref:Readable:end -->

`subscribe` has a second form, with a selector:

```ts
interface Readable<T> {
  subscribe<S>(
    select: (value: T) => S,
    fn: (part: S, value: T) => void,
  ): () => void;
}
```

It calls `fn` only when the part that `select` returns changes, compared with `Object.is`. `fn` receives the part and the state. Both forms return a function
that stops the calls.

A state object never changes. Each change creates a new object, and a part that did not change is the same object as
before. React reads such a store with `useSyncExternalStore`, Vue with a `shallowRef`, and Svelte as a store.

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
| `colorScheme` | `'light' \| 'dark'` | The color scheme of the controls: `colorScheme` of the description, with `'auto'` resolved. |
| `sources` | `Record<string, `[`SourceState`](#sourcestate)`>` | One entry for each source of the style and of `sources`, by id. |
<!-- ref:MapState:end -->

- `loaded` becomes `true` before `idle` does, in the same task. A listener of `load` and a subscriber of `loaded` see
  `idle: false`, so code there that waits for the first `idle` receives it.
- `view` changes when the map moves and when the size of the map changes.
- `hover` has the features drawn at the point of the pointer, as [`queryFeatures`](map.md#queryfeatures) finds them
  with its default `radius` of 0. A fill is in `hover` when the pointer is inside it, a line when the pointer is within
  half of its width, and a circle when the pointer is within its radius and its stroke. `hover[0]` is the feature
  drawn on top. `hover` is set again only when the number of its features changes, or the id, the layer or the
  source of one of them, and not at each move of the pointer.
- For a feature without an id, `hover` also changes when the geometry type, the first position of the geometry or a
  property differs. A vector tile clips a feature at its edge, so `hover` can be set once more when the pointer moves
  from one tile of that feature to the next.
- `hover` and `pointer` can be one frame late.
- `pointer` is `null` before the first move of the mouse and after the mouse leaves the map. It changes at each move
  of the mouse, also without `interactiveLayers`, and a touch does not set it. A subscriber without a selector is
  therefore called at each move: subscribe to `state => state.pointer` where only the pointer matters.
- `renderer` is set at `load`. It changes from `'worker'` to `'main'` at the next `idle` when the map moves to the main
  thread later: at its first element of `overlay()` with `renderer: 'auto'` (see [`renderer`](description.md#renderer)),
  or after a lost WebGL context (see [A lost WebGL context](events.md#a-lost-webgl-context)).
- `colorScheme` resolves `'auto'` with the media query `prefers-color-scheme`.
- `sources` has one entry for each source of the style and of `sources` of the description, by id. A source that the
  style removes leaves it. Each entry is a new object only when its `loaded` changes (see [`SourceState`](#sourcestate)).

The state has no field for errors. To receive each error of the map, set [`onError`](events.md#mapevents) in
the description or call [`map.listen('error', fn)`](events.md#mapevents).

## `View`

<!-- ref:View:start -->
| Name | Type | Description |
|---|---|---|
| `center` | `[number, number]` | The center of the view, `[lng, lat]`. |
| `zoom` | `number` | The zoom level. |
| `bearing` | `number` | The bearing in degrees clockwise from north. |
| `pitch` | `number` | The pitch in degrees from straight down. |
| `roll` | `number` | The roll in degrees, the turn of the camera about its line of sight; a positive roll turns the picture counterclockwise on the screen. |
| `bounds` | `[[number, number], [number, number]]` | The smallest box that contains the visible map, `[[west, south], [east, north]]`. |
<!-- ref:View:end -->

`bounds` contains the whole visible map also when the map has a bearing or a pitch, as `getBounds()` of MapLibre GL JS
returns it.

## `SourceState`

`sources[id]` has the state of one source.

<!-- ref:SourceState:start -->
| Name | Type | Description |
|---|---|---|
| `loaded` | `boolean` | Whether the tiles of the source for the current view have loaded. |
<!-- ref:SourceState:end -->

`loaded` is `true` when the tiles of the source for the current view have loaded. A GeoJSON source is cut into tiles
too, so `loaded` is `true` when the tiles of its data for the view are built. A request that fails ends the loading:
`loaded` is `true` then, and the map reports the failure as an error.

- `loaded` is `false` from the moment that the map knows it needs other tiles or other data. That moment is the next
  report of the map after `moveTo`, a gesture, or a change of the data or of the style of the source, so `loaded` can
  stay `true` for a frame after the view changes.
- The first state of a map has `sources: {}`, and the entries come with the style.
- The entry of a source is `false` until its first tiles or its data have loaded.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
});
map.state.subscribe(
  state => state.sources.openmaptiles?.loaded,
  loaded => console.log(loaded ? 'tiles are there' : 'tiles load'),
);
```

In a framework, read it from the state: `useMapState(s => s.sources.openmaptiles?.loaded)` in React,
`state.value?.sources.openmaptiles?.loaded` in Vue, and `$live.sources.openmaptiles?.loaded` in Svelte, where
`live` is the store that [`mapState`](svelte.md) returns.

## `PointerPosition`

<!-- ref:PointerPosition:start -->
| Name | Type | Description |
|---|---|---|
| `point` | `{x: number; y: number}` | The point in CSS pixels from the top left corner of the map. |
| `lngLat` | `[number, number]` | The position under the pointer, `[lng, lat]`. |
<!-- ref:PointerPosition:end -->

## See also

- [`createStore`](exports.md#createstore) for a store of the same kind for the application.
- [The map](map.md) for the methods of the map.
- [Events](events.md) for the events that `listen` receives.
