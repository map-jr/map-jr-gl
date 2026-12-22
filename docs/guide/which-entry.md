# Which entry to use

Starting something new? Use the main API, or the component for your framework. Moving an app that uses MapLibre GL JS?
Use the compat entry, which keeps your code as it is.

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

You write down the map that you want as one object, [the description](../reference/description.md): its style, data,
layers and controls. To change the map, pass the fields that change.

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

The framework components take the same fields as props, so your map updates like the rest of your page.

## The compat entry

This is the API of MapLibre GL JS 6: `new Map()`, `map.on()`, `map.addLayer()`, `Marker` and `Popup`. Change the import
and most code runs. [From MapLibre GL JS](../migrate/from-maplibre.md) lists the few calls to check.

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

Wrappers such as react-map-gl work too, with [an alias for `maplibre-gl`](../migrate/wrappers.md).

## Can I mix them?

Yes, in one app: old pages can stay on the compat entry while new ones use the main API. Each map has one API. A map
from `createMap` has no `addLayer`, and a `new Map` has no `patch`.

You don't need the compat entry for a plugin such as deck.gl or a draw tool. Pass it to
[`plugins`](../reference/description.md#plugins) of the main API.
