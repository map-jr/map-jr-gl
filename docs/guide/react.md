# React and Next.js

`MapJr` is a map as a React component. Its props are what the map shows, and its callbacks tell you what people do with
the map. `MapJr` works with React 18 and 19.

## Add a map

Install the package:

```sh
npm install @map-jr/map-jr-gl
```

```jsx
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function StoreMap() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.995, 40.72], zoom: 11.5}}
      />
    </div>
  );
}
```

`MapJr` fills its parent, so the parent needs a height. The prop for the style of the map is `mapStyle`, because React
uses `style` for CSS.

In Next.js, this component works in a server component as it is. When your component uses state or passes a callback
such as `onClick`, write `'use client'` on the first line of its file.

## Show your data

Pass GeoJSON to `data`, and a layer that draws the data to `layers`. This map shows all stores, or only the open ones:

```jsx
'use client';

import {useMemo, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const stores = [
  {name: 'Downtown', open: true, lngLat: [-74.0089, 40.7096]},
  {name: 'Midtown', open: false, lngLat: [-73.9857, 40.7484]},
];
const layers = [
  {
    id: 'stores',
    type: 'circle',
    source: 'stores',
    paint: {'circle-radius': 8, 'circle-color': '#d6453d'},
  },
];

export default function StoreMap() {
  const [openOnly, setOpenOnly] = useState(false);
  const data = useMemo(
    () => ({
      stores: points(
        stores.filter(store => store.open || !openOnly),
        {lngLat: store => store.lngLat},
      ),
    }),
    [openOnly],
  );

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [-73.995, 40.72], zoom: 11.5}}
          data={data}
          layers={layers}
        />
      </div>
      <label>
        <input
          type="checkbox"
          checked={openOnly}
          onChange={event => setOpenOnly(event.target.checked)}
        />
        Open now
      </label>
    </>
  );
}
```

The map loads the data again when `data` has a new object. `useMemo` keeps the same object until `openOnly` changes, so
other renders of the component do not load the data again. The other props need no `useMemo`: you can write
`initialView={{…}}` and `onClick={event => …}` in the JSX.

## Respond to clicks

List the layers that people can click in `interactiveLayers`. `onClick` receives the features at the click, with the top
one first. This code keeps the clicked store in state, `const [selected, setSelected] = useState(null)`:

```jsx uses=MapJr,setSelected
<MapJr
  interactiveLayers={['stores']}
  onClick={event => setSelected(event.features[0]?.properties)}
/>
```

`event.lngLat` is the position of the click. `onHover` receives the same fields.

## Place your components on the map

The children of a `MapOverlay` stay at its position on the map. The children can be any JSX, with components and events
of your own. Import `MapOverlay` from `@map-jr/map-jr-gl/react`:

```jsx uses=MapJr,MapOverlay,stores,setSelected
<MapJr>
  {stores.map(store => (
    <MapOverlay key={store.name} lngLat={store.lngLat}>
      <button onClick={() => setSelected(store)}>{store.name}</button>
    </MapOverlay>
  ))}
</MapJr>
```

An overlay without children shows a pin. See [Markers and popups](markers-and-popups.md) to add popups, or to show many
markers.

## Move the map

Call `moveTo` on a ref:

```jsx
'use client';

import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function StoreMap() {
  const map = useRef(null);

  function showMidtown() {
    map.current.moveTo({
      center: [-73.9857, 40.7484],
      zoom: 15,
      duration: 500,
    });
  }

  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [-73.995, 40.72], zoom: 11.5}}
        />
      </div>
      <button onClick={showMidtown}>Midtown</button>
    </>
  );
}
```

The ref has [every method of the map](../reference/map.md#mapinstance). The methods work from `onLoad` on. In a
component inside `MapJr`, call `useMap()` to get the same map.

## Show the zoom or the position

`useMapState` reads a value from the map and renders the component again when the value changes. Call `useMapState` in a
component inside `MapJr`:

```jsx
'use client';

import {MapJr, useMapState} from '@map-jr/map-jr-gl/react';

function Zoom() {
  const zoom = useMapState(state => state.view.zoom);
  return (
    <p style={{position: 'absolute', top: 8, left: 8}}>
      Zoom {zoom?.toFixed(1)}
    </p>
  );
}

export default function StoreMap() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-73.995, 40.72], zoom: 11.5}}
      >
        <Zoom />
      </MapJr>
    </div>
  );
}
```

Only `Zoom` renders again while the user moves the map. The value is `undefined` until the map exists. See
[the state of the map](../reference/state.md#mapstate) for the other values.

## Render the first view on the server with Next.js

`renderFirstView` draws an image of the map on the server, and the page shows it before the script runs. Call
`renderFirstView` in a server component, and pass the image to `firstView`:

```jsx
// app/page.jsx
import {MapJr} from '@map-jr/map-jr-gl/react';
import {firstViewOptions, renderFirstView} from '@map-jr/map-jr-gl/server';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const initialView = {center: [-73.995, 40.72], zoom: 11.5};

export default async function Page() {
  const {html} = await renderFirstView(
    firstViewOptions({style, initialView}),
  ).catch(() => ({html: ''}));

  return (
    <div style={{height: 400}}>
      <MapJr mapStyle={style} initialView={initialView} firstView={html} />
    </div>
  );
}
```

`firstViewOptions` takes the same fields as the props of the map, so that the image and the map look the same. The
`catch` keeps the page working when the server cannot load the style. See [Render on the server](server-rendering.md) to
set the size of the image, support dark mode and cache the image.

## Example: a store finder

The red circles and the buttons both come from one list of stores, so a store that you add to the list appears in both.
`points` turns the list into data for the map. Each button calls `moveTo` on the ref of `MapJr`, and the map moves to
the store in half a second. Click a button below the map to try it.

<!-- example:stores:start first=React -->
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
to the map. The test below is for the store finder above. To run it, install `vitest`, `happy-dom`,
`@testing-library/react`, `@testing-library/dom` and `@vitejs/plugin-react`, and add the plugin to the configuration of
Vitest:

```js
// vitest.config.js
import {defineConfig} from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({plugins: [react()]});
```

<!-- file:tests/stores.react.test.jsx:start -->
```jsx
// @vitest-environment happy-dom

import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import Stores from '../stores.jsx';

// The stub has the props and the method that the test checks.
const {moveTo} = vi.hoisted(() => ({moveTo: vi.fn()}));
vi.mock('@map-jr/map-jr-gl/react', async importOriginal => {
  const {forwardRef, useImperativeHandle} = await import('react');
  return {
    ...(await importOriginal()),
    MapJr: forwardRef(function MapJr({data}, ref) {
      useImperativeHandle(ref, () => ({moveTo}));
      return (
        <div data-testid="map" data-stores={data.stores.features.length} />
      );
    }),
  };
});

afterEach(cleanup);

describe('Stores', () => {
  it('gives the map a point for each store', () => {
    render(<Stores />);
    expect(screen.getByTestId('map').dataset.stores).toBe('3');
  });

  it('moves the map to a store on a click', () => {
    render(<Stores />);
    fireEvent.click(screen.getByRole('button', {name: 'Midtown'}));
    expect(moveTo).toHaveBeenCalledWith(
      expect.objectContaining({center: [-73.9857, 40.7484], zoom: 15}),
    );
  });
});
```
<!-- file:tests/stores.react.test.jsx:end -->

## See also

- [Every prop, component and hook](../reference/react.md)
- [The description](../reference/description.md), for the fields that are also props of `MapJr`
