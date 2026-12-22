# Which entry to use

The package has two APIs for the same map. For a new app, use the main API or the component for your framework. For an
app that already uses MapLibre GL JS, use the compat entry. The compat entry has the API of MapLibre GL JS, so your code
keeps its calls.

| You have | Import from |
|---|---|
| A new app in plain JavaScript or TypeScript | `@map-jr/map-jr-gl` |
| Vue | [`@map-jr/map-jr-gl/vue`](../reference/vue.md) |
| Nuxt | [`@map-jr/map-jr-gl/nuxt`](../reference/nuxt.md) |
| React | [`@map-jr/map-jr-gl/react`](../reference/react.md) |
| Svelte | [`@map-jr/map-jr-gl/svelte`](../reference/svelte.md) |
| Plain HTML, a CMS, Angular, Lit or Solid | [`@map-jr/map-jr-gl/element`](../reference/element.md) |
| Code or plugins for MapLibre GL JS | `@map-jr/map-jr-gl/maplibre-compat` |

## The main API

In the main API, one object defines the whole map: its style, data, layers and controls. This object is
[the description](../reference/description.md). To change the map, pass the fields that change to `patch`.

```js
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

function showRelief() {
  map.patch({style: 'https://styles.map-jr.org/1/elevation.json'});
}
```

The components for Vue and React take the same fields as props. The action for Svelte takes the description itself.

## The compat entry

The compat entry has the API of MapLibre GL JS 6, with `new Map()`, `map.on()`, `map.addLayer()`, `Marker` and `Popup`.
Most code runs after you change the import. [From MapLibre GL JS](../migrate/from-maplibre.md) lists the calls to check.

```js
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
});

map.on('load', () => {
  map.addSource('office', {
    type: 'geojson',
    data: {type: 'Point', coordinates: [-74.0065, 40.7085]},
  });
  map.addLayer({
    id: 'office',
    type: 'circle',
    source: 'office',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  });
});
```

Wrappers such as react-map-gl also work, through [an alias for `maplibre-gl`](../migrate/wrappers.md).

## Use both in one app

Both entries can run in the same app, so you can move an existing app one page at a time. Each map has one API: a map
from `createMap` has no `addLayer`, and a map from `new Map` has no `patch`.

A plugin for MapLibre GL JS, such as deck.gl or a draw tool, also works in the main API. Pass it to
[`plugins`](../reference/description.md#plugins).
