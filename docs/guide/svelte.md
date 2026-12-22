# Svelte

`mapJr` is a Svelte action that puts a map into an element. One object, the description, holds what the map shows. The
examples on this page use Svelte 5.

## Add a map

Install the package:

```sh
npm install @map-jr/map-jr-gl
```

```svelte
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
  };
</script>

<div use:mapJr={{description}} style="height: 400px"></div>
```

The map fills the element, so the element needs a height.

## Show your data

Add GeoJSON in `data`, and a layer that draws the data in `layers`. This map shows all stores, or only the open ones:

```svelte
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const stores = [
    {name: 'Downtown', open: true, lngLat: [-74.0089, 40.7096]},
    {name: 'Midtown', open: false, lngLat: [-73.9857, 40.7484]},
  ];
  let openOnly = $state(false);

  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
    data: {
      stores: points(
        stores.filter(store => store.open || !openOnly),
        {lngLat: store => store.lngLat},
      ),
    },
    layers: [
      {
        id: 'stores',
        type: 'circle',
        source: 'stores',
        paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
      },
    ],
  });
</script>

<div use:mapJr={{description}} style="height: 400px"></div>
<label><input type="checkbox" bind:checked={openOnly} /> Open now</label>
```

`$derived` creates a new description when `openOnly` changes, and the map updates to match it. A change of the description
does not move the map, because `initialView` sets only the first view.

## Respond to clicks

List the layers that people can click in `interactiveLayers`. `onClick` receives the features at the click, with the top one
first. Add both fields to the description:

```js nocheck
let selected = $state(null);

const description = $derived({
  // …the fields of the map above
  interactiveLayers: ['stores'],
  onClick: event => {
    selected = event.features[0]?.properties;
  },
});
```

`event.lngLat` is the position of the click.

## Move the map

The action calls `ready` with the map. Keep the map in a variable, and call `moveTo` on it:

```svelte
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map;
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
  };

  function ready(instance) {
    map = instance;
  }

  function showMidtown() {
    map.moveTo({center: [-73.9857, 40.7484], zoom: 15, duration: 500});
  }
</script>

<div use:mapJr={{description, ready}} style="height: 400px"></div>
<button onclick={showMidtown}>Midtown</button>
```

The map has [many other methods](../reference/map.md#mapinstance), such as `queryFeatures` and `fitBounds`.

## Place an element on the map

`overlay` keeps an element of your component at a position on the map. The element keeps its events and its styles.

```svelte
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map = $state(null);
  let office = $state(null);
  let visits = $state(0);
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
  };

  function ready(instance) {
    map = instance;
  }

  $effect(() => {
    if (map && office) map.overlay(office, {lngLat: [-73.9857, 40.7484]});
  });
</script>

<div use:mapJr={{description, ready}} style="height: 400px"></div>
<button bind:this={office} onclick={() => visits++}>Office: {visits}</button>
```

`$effect` waits until both the map and the button exist. Do not call `overlay` in `ready`, because Svelte can call `ready`
before it sets `office`.

See [Markers and popups](markers-and-popups.md) to add popups, or to show many markers.

## Show the zoom or the position

`mapState` returns the state of the map as a Svelte store. Read the store with `$`:

```svelte
<script>
  import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte';

  let map = $state(null);
  const live = $derived(map && mapState(map));
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.995, 40.72], zoom: 11.5},
  };

  function ready(instance) {
    map = instance;
  }
</script>

<div use:mapJr={{description, ready}} style="height: 400px"></div>
{#if live}<p>Zoom {$live.view.zoom.toFixed(1)}</p>{/if}
```

See [the state of the map](../reference/state.md#mapstate) for the other values.

## Render the first view on the server with SvelteKit

`renderFirstView` draws a picture of the map on the server, so people see the map before the script runs. Put the
description in a file next to the page, because the server and the page both use it:

```js
// src/routes/description.js
export const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.995, 40.72], zoom: 11.5},
};
```

```js
// src/routes/+page.server.js
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';
import {description} from './description.js';

export async function load() {
  const {html} = await renderFirstView(firstViewOptions(description)).catch(
    () => ({html: ''}),
  );
  return {firstView: html};
}
```

```svelte
<!-- src/routes/+page.svelte -->
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {description} from './description.js';

  const {data} = $props();
</script>

<div use:mapJr={{description}} style="position: relative; height: 400px">
  {@html data.firstView}
</div>
```

The picture needs an element with `position: relative`. The `catch` keeps the page working when the server cannot load the
style. See [Server rendering](server-rendering.md) to set the size of the picture, support dark mode and cache the picture.

## Example: a store finder

The red circles and the buttons both come from one list of stores, so a store that you add to the list appears in both.
`points` turns the list into data for the map. In the Svelte code, each button calls `moveTo` on the map from `ready`, and
the map moves to the store in half a second. Click a button below the map to try it.

<!-- example:stores:start first=Svelte -->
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
  use:mapJr={{description, ready: instance => (map = instance)}}
  style="height: 500px"
></div>
{#each stores as store (store.name)}
  <button
    onclick={() => map?.moveTo({center: store.at, zoom: 15, duration: 500})}
    >{store.name}</button
  >
{/each}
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
// The map fills its parent element, so give the parent a height.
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
  <MapJr
    ref="map"
    :map-style="style"
    :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    :data="data"
    :layers="layers"
    :attribution="{compact: true}"
  />
  <button v-for="store in stores" :key="store.name" @click="show(store)">
    {{ store.name }}
  </button>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height.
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
      <MapJr
        ref={map}
        mapStyle={style}
        initialView={{center: [-73.995, 40.72], zoom: 11.5}}
        data={data}
        layers={layers}
        attribution={{compact: true}}
      />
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
<!-- example:stores:end -->

## Test a component that has a map

A test environment such as happy-dom cannot draw a map. Replace the action with a stub, and test what your component passes
to the map. The test below is for the store finder above. To run it, install `vitest`, `happy-dom` and
`@sveltejs/vite-plugin-svelte`, and add this configuration:

```js
// vitest.config.js
import {defineConfig} from 'vitest/config';
import {svelte} from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  resolve: {conditions: ['browser']},
});
```

Svelte needs the condition `browser` to mount a component in a test.

<!-- file:tests/stores.svelte.test.js:start -->
```js
// @vitest-environment happy-dom

import {afterEach, describe, expect, it, vi} from 'vitest';
import {flushSync, mount, unmount} from 'svelte';
import Stores from '../stores.svelte';

// The stub keeps each description and passes `moveTo` to `ready`.
const {moveTo, descriptions} = vi.hoisted(() => ({
  moveTo: vi.fn(),
  descriptions: [],
}));
vi.mock('@map-jr/map-jr-gl/svelte', async importOriginal => ({
  ...(await importOriginal()),
  mapJr(node, options) {
    descriptions.push(options.description);
    options.ready?.({moveTo});
    return {update: next => descriptions.push(next.description), destroy() {}};
  },
}));

let component;
afterEach(() => unmount(component));

describe('Stores', () => {
  it('gives the map a point for each store', () => {
    component = mount(Stores, {target: document.body});
    flushSync();
    expect(descriptions.at(-1).data.stores.features).toHaveLength(3);
  });

  it('moves the map to a store on a click', () => {
    component = mount(Stores, {target: document.body});
    flushSync();
    [...document.querySelectorAll('button')]
      .find(b => b.textContent === 'Midtown')
      .click();
    expect(moveTo).toHaveBeenCalledWith(
      expect.objectContaining({center: [-73.9857, 40.7484], zoom: 15}),
    );
  });
});
```
<!-- file:tests/stores.svelte.test.js:end -->

## See also

- [The action and the store](../reference/svelte.md)
- [The description](../reference/description.md), for every field
