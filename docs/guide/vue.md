# Vue and Nuxt

`MapJr` is a map as a Vue component. Its props are what the map shows, and its events are what people do with the map.
`MapJr` needs Vue 3.5 or later. The module for Nuxt works with Nuxt 3 and 4.

## Add a map

Install the package:

```sh
npm install @map-jr/map-jr-gl
```

In Nuxt, also add the module. Your pages can then use the components without an import.

```ts nocheck
// nuxt.config.ts
export default defineNuxtConfig({modules: ['@map-jr/map-jr-gl/nuxt']});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    />
  </div>
</template>
```

**Nuxt**

```vue [Nuxt]
<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    />
  </div>
</template>
```

`MapJr` fills its parent, so the parent needs a height. The prop for the style is `map-style`, because Vue uses `style`
for CSS.

## Show your data

Pass GeoJSON to `data`, and a layer that draws the data to `layers`. This map shows all stores, or only the open ones:

```vue
<script setup>
import {computed, ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const stores = [
  {name: 'Downtown', open: true, lngLat: [-74.0089, 40.7096]},
  {name: 'Midtown', open: false, lngLat: [-73.9857, 40.7484]},
];
const openOnly = ref(false);

const data = computed(() => ({
  stores: points(
    stores.filter(store => store.open || !openOnly.value),
    {lngLat: store => store.lngLat},
  ),
}));
const layers = [
  {
    id: 'stores',
    type: 'circle',
    source: 'stores',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
      :data="data"
      :layers="layers"
    />
  </div>
  <label><input v-model="openOnly" type="checkbox" /> Open now</label>
</template>
```

The map updates when `data` is a new object, and `computed` creates a new object each time. A change inside the old
object, such as `features.push(store)`, does not update the map.

For data that you load, use `shallowRef` and not `ref`. With `ref`, Vue makes every coordinate reactive, which is slow for
a large file.

```js
import {shallowRef} from 'vue';

const data = shallowRef({});

async function load() {
  const response = await fetch('/stores.geojson');
  data.value = {stores: await response.json()};
}
```

## Respond to clicks

List the layers that people can click in `interactive-layers`. The `click` event has the features at the click, with the
top one first.

```vue uses=MapJr,selected
<MapJr
  :interactive-layers="['stores']"
  @click="selected = $event.features[0]?.properties"
/>
```

`$event.lngLat` is the position of the click. The `hover` event has the same fields.

## Place your components on the map

The content of a `MapOverlay` stays at its position on the map. The content can be any template, with components and
events of your own.

```vue uses=MapJr,MapOverlay,stores,selected
<MapJr>
  <MapOverlay
    v-for="store in stores"
    :key="store.name"
    :lng-lat="store.lngLat"
  >
    <button @click="selected = store">{{ store.name }}</button>
  </MapOverlay>
</MapJr>
```

An overlay without content shows a pin. [Markers and popups](markers-and-popups.md) has popups, and layers for maps with
many markers.

## Move the map

Call `moveTo` on a template ref:

```vue
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');

function showMidtown() {
  map.value.moveTo({center: [-73.9857, 40.7484], zoom: 15, duration: 500});
}
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    />
  </div>
  <button @click="showMidtown">Midtown</button>
</template>
```

The template ref has [every method of the map](../reference/map.md#mapinstance). The methods work from the `load` event
on. In a component inside `MapJr`, call `useMapInstance()` to get the same map.

## Keep the view in your own state

`initial-view` sets only the first view. With `v-model:view`, your ref follows the map while people move it:

```vue
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({center: [-73.995, 40.72], zoom: 11.5});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      v-model:view="view"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
    />
  </div>
  <p>Zoom {{ view.zoom.toFixed(1) }}</p>
  <button @click="view.zoom = 11.5">Reset the zoom</button>
</template>
```

A new value of `view` moves the map at once. For an animation, use `moveTo`.

## Render the first view on the server

With `ssr`, the page from the server has a picture of the map, so people see the map before the script runs. In Nuxt,
`LazyMapJr` with `hydrate-on-visible` also waits to load the code of the map until the map is in view.

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ssr
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
    />
  </div>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
const map = shallowRef(null);
</script>

<template>
  <div style="height: 400px">
    <LazyMapJr
      ssr
      hydrate-on-visible
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-73.995, 40.72], zoom: 11.5}"
      @load="map = $event"
    />
  </div>
  <button @click="map?.moveTo({zoom: 15, duration: 500})">Zoom in</button>
</template>
```

A template ref does not reach the map through `LazyMapJr` with `hydrate-on-visible`. Keep the value of the `load` event, as
this example does. [Server rendering](server-rendering.md) has the size of the picture, dark mode and caching.

## Example: a store finder

Each button moves the map to its store.

<!-- example:stores:start first=Vue -->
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

A test environment such as happy-dom cannot draw a map. Replace `MapJr` with a stub, and test what your component passes
to the map. This test is for the store finder above, and it runs with Vitest and `@vue/test-utils`.

<!-- file:tests/stores.vue.test.js:start -->
```js
// @vitest-environment happy-dom

import {describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import Stores from '../stores.vue';

// The stub has the props and the method that the test checks.
const {moveTo} = vi.hoisted(() => ({moveTo: vi.fn()}));
vi.mock('@map-jr/map-jr-gl/vue', async importOriginal => {
  const {defineComponent, h} = await import('vue');
  return {
    ...(await importOriginal()),
    MapJr: defineComponent({
      props: {data: Object},
      setup(props, {expose}) {
        expose({moveTo});
        return () =>
          h('div', {
            'data-test': 'map',
            'data-stores': props.data.stores.features.length,
          });
      },
    }),
  };
});

describe('Stores', () => {
  it('gives the map a point for each store', () => {
    const wrapper = mount(Stores);
    expect(wrapper.get('[data-test="map"]').attributes('data-stores')).toBe(
      '3',
    );
  });

  it('moves the map to a store on a click', async () => {
    const wrapper = mount(Stores);
    await wrapper.findAll('button')[1].trigger('click');
    expect(moveTo).toHaveBeenCalledWith(
      expect.objectContaining({center: [-73.9857, 40.7484], zoom: 15}),
    );
  });
});
```
<!-- file:tests/stores.vue.test.js:end -->

## See also

- [Every prop and event of `MapJr`](../reference/vue.md)
- [The options of the module for Nuxt](../reference/nuxt.md)
- [An image of a map](../recipes/static-image.md), for a page or a link preview
