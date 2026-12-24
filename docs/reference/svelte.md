# Svelte

`@map-jr/map-jr-gl/svelte` has the attachment `mapJr`, which puts a map into an element, and `mapState`, which returns
the state of the map as a store. See [Svelte](../guide/svelte.md) for a step-by-step guide.

```svelte
<script>
  import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  let map = $state(null);
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
    controls: [navigation()],
  };
  const live = $derived(map && mapState(map));
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 400px"
></div>
{#if live}<p>Zoom {$live.view.zoom.toFixed(1)}</p>{/if}
```

## `mapJr`

Write `{@attach mapJr(options)}` on the element that contains the map, and set a height for the element. The attachment
needs Svelte 5.29 or newer.

<!-- ref:SvelteMapAction:start -->
| Name | Type | Default | Description |
|---|---|---|---|
| `description` **required** | [`MapDescription`](description.md#mapdescription) | | The description of the map. |
| `ready` | `(map: `[`MapInstance`](map.md#mapinstance)`) => void` | | Called with the map once it is created. |
| `startOnVisible` | `boolean` | `false` | Whether the map starts when the element comes into the viewport, not immediately. |
<!-- ref:SvelteMapAction:end -->

`ready` receives the [map](map.md). Keep the map in a variable to call its methods, such as `moveTo` and `overlay`. Call
`map.listen('click', fn)` to listen to an [event](events.md#mapevents).

To change the map, pass a new description. Create it with `$derived`, so that it changes with your state:

```svelte
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  let stations = $state([
    [-74.0065, 40.7085],
    [-73.9857, 40.7484],
  ]);
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.996, 40.73], zoom: 11.5},
    data: {stations: points(stations, {lngLat: station => station})},
    layers: [
      {
        id: 'stations',
        type: 'circle',
        source: 'stations',
        paint: {'circle-radius': 6, 'circle-color': '#d6453d'},
      },
    ],
  });
</script>

<div {@attach mapJr({description})} style="height: 400px"></div>
<button onclick={() => stations.push([-73.9772, 40.7527])}>
  Add a station
</button>
```

The controls [`colorScheme()`](controls.md#colorscheme), [`terrain()`](controls.md#terrain) and
[`styles()`](controls.md#styles) change the map after a click. Keep the new value from their callback in your state and
pass it back in the description. The next description otherwise replaces the choice of the user.

## `mapState`

`mapState(map)` returns the [state of the map](state.md#mapstate) as a store. Read the store with `$`, as in
`$live.view.zoom`.

| Parameter | Type | Description |
|---|---|---|
| `map` **required** | [`MapInstance`](map.md#mapinstance) | The map that `ready` receives. |

## See also

- [Svelte](../guide/svelte.md#render-the-first-view-on-the-server-with-sveltekit), to render the first view on the
  server with SvelteKit
- [The description](description.md), for every field of `description`
