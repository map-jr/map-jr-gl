# Getting started

Map Jr. GL is one npm package for plain JavaScript and TypeScript. It also has components for Vue and React, an action
for Svelte, and an HTML element.

## Install

**npm**

```sh [npm]
npm install @map-jr/map-jr-gl
```

**pnpm**

```sh [pnpm]
pnpm add @map-jr/map-jr-gl
```

**yarn**

```sh [yarn]
yarn add @map-jr/map-jr-gl
```

**bun**

```sh [bun]
bun add @map-jr/map-jr-gl
```

The library adds its own styles, so there is no CSS file to import.

## Show a map

<!-- example:first-map:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 400px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

// Runs each time the zoom changes.
map.state.subscribe(
  state => state.view.zoom,
  zoom => console.log(zoom),
);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 400px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 13.6,
});

map.on('zoomend', () => console.log(map.getZoom()));
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({center: [-74.0065, 40.7085], zoom: 13.6});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-model:view="view"
    />
  </div>
  <p>Zoom {{ view.zoom.toFixed(1) }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].
const view = ref({center: [-74.0065, 40.7085], zoom: 13.6});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-model:view="view"
    />
  </div>
  <p>Zoom {{ view.zoom.toFixed(1) }}</p>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function CityMap() {
  const [view, setView] = useState({center: [-74.0065, 40.7085], zoom: 13.6});
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          view={view}
          onViewChange={setView}
        />
      </div>
      <p>Zoom {view.zoom.toFixed(1)}</p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  };
  let zoom = $state(13.6);
  // Runs each time the zoom changes.
  const ready = map =>
    map.state.subscribe(
      state => state.view.zoom,
      value => (zoom = value),
    );
</script>

<div use:mapJr={{description, ready}} style="height: 400px"></div>
<p>Zoom {zoom.toFixed(1)}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>A first map</title>
<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  style="height: 400px"
></map-jr>
<script type="module">
  import '@map-jr/map-jr-gl/element';
</script>
```
<!-- example:first-map:end -->

The map fills its container, so the container needs a height. Without a height, the page stays blank. A parent that has only a
`min-height` does not give the container a height.

The style sets the data and the look of the map. The style can be the URL of any MapLibre style. The
[styles page](https://map-jr.org/styles) shows the ones that this project hosts.

## Change the map

One object, [the description](../reference/description.md), defines everything that the map shows. To change the map, pass
the fields that change to [`patch`](../reference/map.md#patch). The map keeps the other fields and updates to match, so
the main API has no methods such as `addLayer` or `setStyle`.

In Vue and React, the fields are props, and a new value of a prop updates the map.

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
});

function showOffice() {
  map.patch({
    data: {office: {type: 'Point', coordinates: [-74.0131, 40.7053]}},
    layers: [
      {
        id: 'office',
        type: 'circle',
        source: 'office',
        paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
      },
    ],
  });
  map.moveTo({center: [-74.0131, 40.7053], zoom: 15, duration: 800});
}
```

**Vue**

```vue [Vue]
<script setup>
import {ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({center: [-74.0065, 40.7085], zoom: 13.6});
const data = shallowRef({});
const layers = shallowRef([]);

function showOffice() {
  data.value = {office: {type: 'Point', coordinates: [-74.0131, 40.7053]}};
  layers.value = [
    {
      id: 'office',
      type: 'circle',
      source: 'office',
      paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
    },
  ];
  view.value = {center: [-74.0131, 40.7053], zoom: 15};
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      v-model:view="view"
      :data="data"
      :layers="layers"
    />
  </div>
  <button @click="showOffice">Show the office</button>
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const office = {type: 'Point', coordinates: [-74.0131, 40.7053]};
const officeData = {office};
const officeLayers = [
  {
    id: 'office',
    type: 'circle',
    source: 'office',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];

export default function OfficeMap() {
  const [view, setView] = useState({center: [-74.0065, 40.7085], zoom: 13.6});
  const [shown, setShown] = useState(false);

  function showOffice() {
    setShown(true);
    setView({center: office.coordinates, zoom: 15});
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          view={view}
          onViewChange={setView}
          data={shown ? officeData : null}
          layers={shown ? officeLayers : null}
        />
      </div>
      <button onClick={showOffice}>Show the office</button>
    </>
  );
}
```

## Use it without a bundler

A page without a build step can load the library from a CDN. Keep the version in the URL, so that a new release cannot
change your page. [npm](https://www.npmjs.com/package/@map-jr/map-jr-gl) shows the latest version.

**Map Jr**

```html [Map Jr]
<!doctype html>
<meta charset="utf-8" />
<div id="map" style="height: 400px"></div>
<script type="module">
  const {createMap} = await import(
    'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/map-jr-gl.js'
  );

  createMap('map', {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  });
</script>
```

**MapLibre**

```html [MapLibre]
<!doctype html>
<meta charset="utf-8" />
<div id="map" style="height: 400px"></div>
<script type="module">
  const cdn = 'https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/';
  const {Map} = await import(cdn + 'map-jr-gl-maplibre-compat.js');

  new Map({
    container: 'map',
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-74.0065, 40.7085],
    zoom: 13.6,
  });
</script>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl@0.16.0/dist/element.js"
></script>

<map-jr
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-74.0065,40.7085"
  zoom="13.6"
  style="height: 400px"
></map-jr>
```

If your page has a Content Security Policy, add [the sources that a map needs](loading.md#content-security-policy).

## Browsers without WebGL2

The map needs WebGL2, which [current browsers](browser-support.md) support. To show other content in a browser without
WebGL2, call `supported()` before you create the map.

```js
import {createMap, supported} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
if (supported()) {
  createMap(container, {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 13.6},
  });
} else {
  container.textContent =
    'This browser cannot show the map. The office is at 1 Center Street, NYC.';
}
```

## Where to go next

- [Markers and popups](markers-and-popups.md)
- [Data that changes](data.md)
- [Every field of the description](../reference/description.md#mapdescription)
- [Move an app from MapLibre GL JS](../migrate/from-maplibre.md)
