# HTML element

`<map-jr>` is a map as an HTML element. Use the element on a page without a framework, or in the content of a CMS.

## Add a map

This page is complete. Save it as an HTML file and open it in a browser.

```html
<!doctype html>
<meta charset="utf-8" />
<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/element.js"
></script>

<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.995,40.72"
  zoom="11.5"
  style="height: 400px"
></map-jr>
```

The element needs a height. The `center` is the longitude and then the latitude. The attribute for the style of the map
is `map-style`, because HTML uses `style` for CSS.

In a project with a bundler, install `@map-jr/map-jr-gl` and import the element once instead of the `<script>`:

```js
import '@map-jr/map-jr-gl/element';
```

## Show your data

Set the properties `data` and `layers` of the element from a script. The map then draws a circle for each store:

```html
<!doctype html>
<meta charset="utf-8" />
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.995,40.72"
  zoom="11.5"
  style="height: 400px"
></map-jr>
<script type="module">
  import 'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/element.js';

  const map = document.getElementById('map');
  map.data = {
    stores: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {name: 'Downtown'},
          geometry: {type: 'Point', coordinates: [-74.0089, 40.7096]},
        },
        {
          type: 'Feature',
          properties: {name: 'Midtown'},
          geometry: {type: 'Point', coordinates: [-73.9857, 40.7484]},
        },
      ],
    },
  };
  map.layers = [
    {
      id: 'stores',
      type: 'circle',
      source: 'stores',
      paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
    },
  ];
</script>
```

A value of `data` can also be the complete URL of a GeoJSON file, such as `https://example.com/stores.geojson`. To
change the data later, set `data` to a new object. A change inside the old object does not update the map.

## Respond to clicks

List the layers that people can click in `interactive-layers`, and listen for `map-click`:

```js uses=map
map.setAttribute('interactive-layers', 'stores');
map.addEventListener('map-click', event => {
  const store = event.detail.features[0];
  if (store) alert(store.properties.name);
});
```

You can also write `interactive-layers="stores"` in the HTML. The element's events all have names that start with
`map-`. See [the events](../reference/element.md#events) for the others.

## Move the map

The property `map` of the element holds the map, with [all its methods](../reference/map.md#mapinstance). This button
moves the map to Midtown:

```html
<button id="midtown">Midtown</button>
<script type="module">
  const element = document.getElementById('map');
  document.getElementById('midtown').onclick = () =>
    element.map.moveTo({
      center: [-73.9857, 40.7484],
      zoom: 15,
      duration: 500,
    });
</script>
```

## Place an element on the map

The event `map-ready` passes the map. Call `overlay` on the map to keep an element at a position. Add the listener in
the script that imports the element, because the event fires when that script has run:

```js uses=map
map.addEventListener('map-ready', event => {
  const label = document.createElement('strong');
  label.textContent = 'Office';
  event.detail.overlay(label, {lngLat: [-73.9857, 40.7484]});
});
```

See [Markers and popups](markers-and-popups.md) to add popups, or to show many markers.

## Example: a store finder

The red circles and the buttons both come from one list of stores, so a store that you add to the list appears in both.
`points` turns the list into data for the map. Each button calls `moveTo`, and the map moves to the store in half a
second. Click a button below the map to try it.

<!-- example:stores:start first=map-jr -->
**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Stores on a map, with a button for each</title>
<!--
  The map shows three stores, and
  a button below the map for each
  store moves the map to it.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.995,40.72"
  zoom="11.5"
  attribution-compact
  style="height: 500px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const stores = [
    {name: 'Downtown', at: [-74.0089, 40.7096]},
    {name: 'Midtown', at: [-73.9857, 40.7484]},
    {name: 'Brooklyn', at: [-73.9903, 40.6928]},
  ];
  const map = document.getElementById('map');
  map.data = {
    stores: points(stores, {
      lngLat: s => s.at,
      properties: s => ({name: s.name}),
    }),
  };
  map.layers = [
    {
      id: 'stores',
      type: 'circle',
      source: 'stores',
      paint: {
        'circle-radius': 7,
        'circle-color': '#d6453d',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
  ];

  map.after(
    ...stores.map(store => {
      const button = Object.assign(document.createElement('button'), {
        textContent: store.name,
      });
      button.onclick = () =>
        map.map.moveTo({center: store.at, zoom: 15, duration: 500});
      return button;
    }),
  );
</script>
```

**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const stores = [
  {name: 'Downtown', at: [-74.0089, 40.7096]},
  {name: 'Midtown', at: [-73.9857, 40.7484]},
  {name: 'Brooklyn', at: [-73.9903, 40.6928]},
];

const container = document.getElementById('map');
const map = createMap(container, {
  style,
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
  attribution: {compact: true},
  data: {
    stores: points(stores, {
      lngLat: s => s.at,
      properties: s => ({name: s.name}),
    }),
  },
  layers: [
    {
      id: 'stores',
      type: 'circle',
      source: 'stores',
      paint: {
        'circle-radius': 7,
        'circle-color': '#d6453d',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 2,
      },
    },
  ],
});

container.after(
  ...stores.map(store => {
    const button = Object.assign(document.createElement('button'), {
      textContent: store.name,
    });
    button.onclick = () =>
      map.moveTo({center: store.at, zoom: 15, duration: 500});
    return button;
  }),
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const stores = [
  {name: 'Downtown', at: [-74.0089, 40.7096]},
  {name: 'Midtown', at: [-73.9857, 40.7484]},
  {name: 'Brooklyn', at: [-73.9903, 40.6928]},
];

const map = new Map({
  container: 'map',
  style,
  center: [-73.995, 40.72],
  zoom: 11.5,
  attributionControl: {compact: true},
});
map.on('load', () => {
  map.addSource('stores', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: stores.map(s => ({
        type: 'Feature',
        properties: {name: s.name},
        geometry: {type: 'Point', coordinates: s.at},
      })),
    },
  });
  map.addLayer({
    id: 'stores',
    type: 'circle',
    source: 'stores',
    paint: {
      'circle-radius': 7,
      'circle-color': '#d6453d',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  });
});

map.getContainer().after(
  ...stores.map(store => {
    const button = Object.assign(document.createElement('button'), {
      textContent: store.name,
    });
    button.onclick = () =>
      map.easeTo({center: store.at, zoom: 15, duration: 500});
    return button;
  }),
);
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const stores = [
  {name: 'Downtown', at: [-74.0089, 40.7096]},
  {name: 'Midtown', at: [-73.9857, 40.7484]},
  {name: 'Brooklyn', at: [-73.9903, 40.6928]},
];
const data = {
  stores: points(stores, {
    lngLat: s => s.at,
    properties: s => ({name: s.name}),
  }),
};
const layers = [
  {
    id: 'stores',
    type: 'circle',
    source: 'stores',
    paint: {
      'circle-radius': 7,
      'circle-color': '#d6453d',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
];

const map = useTemplateRef('map');
const show = store =>
  map.value?.moveTo({center: store.at, zoom: 15, duration: 500});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="map"
      :map-style="style"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
      :data="data"
      :layers="layers"
      :attribution="{compact: true}"
    />
  </div>
  <button v-for="store in stores" :key="store.name" @click="show(store)">
    {{ store.name }}
  </button>
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const stores = [
  {name: 'Downtown', at: [-74.0089, 40.7096]},
  {name: 'Midtown', at: [-73.9857, 40.7484]},
  {name: 'Brooklyn', at: [-73.9903, 40.6928]},
];
const data = {
  stores: points(stores, {
    lngLat: s => s.at,
    properties: s => ({name: s.name}),
  }),
};
const layers = [
  {
    id: 'stores',
    type: 'circle',
    source: 'stores',
    paint: {
      'circle-radius': 7,
      'circle-color': '#d6453d',
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  },
];

export default function Stores() {
  const map = useRef(null);
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          ref={map}
          mapStyle={style}
          initialView={{center: [-73.995, 40.72], zoom: 11.5}}
          data={data}
          layers={layers}
          attribution={{compact: true}}
        />
      </div>
      {stores.map(store => (
        <button
          key={store.name}
          onClick={() =>
            map.current?.moveTo({center: store.at, zoom: 15, duration: 500})
          }
        >
          {store.name}
        </button>
      ))}
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const stores = [
    {name: 'Downtown', at: [-74.0089, 40.7096]},
    {name: 'Midtown', at: [-73.9857, 40.7484]},
    {name: 'Brooklyn', at: [-73.9903, 40.6928]},
  ];
  let map = null;
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
    attribution: {compact: true},
    data: {
      stores: points(stores, {
        lngLat: s => s.at,
        properties: s => ({name: s.name}),
      }),
    },
    layers: [
      {
        id: 'stores',
        type: 'circle',
        source: 'stores',
        paint: {
          'circle-radius': 7,
          'circle-color': '#d6453d',
          'circle-stroke-color': '#fff',
          'circle-stroke-width': 2,
        },
      },
    ],
  };
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
{#each stores as store (store.name)}
  <button
    onclick={() => map?.moveTo({center: store.at, zoom: 15, duration: 500})}
    >{store.name}</button
  >
{/each}
```
<!-- example:stores:end -->

## See also

- [Every attribute, property and event](../reference/element.md)
- [Render on the server](server-rendering.md), to put an image of the map in the HTML
