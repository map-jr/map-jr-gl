# Move the map

The view is the part of the world that the map shows. You choose the first view, and your code can move the map later,
for example to a search result.

## Set the first view

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-74.0065, 40.7085], zoom: 14},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-74.0065, 40.7085],
  zoom: 14,
});
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [-74.0065, 40.7085], zoom: 14}"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function App() {
  const map = useRef(null);
  return (
    <div style={{height: 400}}>
      <MapJr
        ref={map}
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [-74.0065, 40.7085], zoom: 14}}
      />
    </div>
  );
}
```

| Name | What it sets |
|---|---|
| `center` | The position in the middle of the map, as `[longitude, latitude]`. |
| `zoom` | How close the map is. Level 0 shows the whole world, level 10 shows a city, and level 16 shows the buildings of a street. |
| `bearing` | The direction at the top of the map, in degrees. The default is 0, which is north, and 90 is east. |
| `pitch` | The tilt of the map in degrees. The default is 0, which looks straight down. |

## Go to a place

This function moves the map to a place in Brooklyn:

**Map Jr**

```js uses=map [Map Jr]
function showBrooklyn() {
  map.moveTo({center: [-73.9903, 40.6928], zoom: 15, duration: 800});
}
```

**MapLibre**

```js uses=map [MapLibre]
function showBrooklyn() {
  // The default duration of easeTo is 500 milliseconds.
  map.easeTo({center: [-73.9903, 40.6928], zoom: 15, duration: 800});
}
```

**Vue**

```vue uses=map [Vue]
<script setup>
function showBrooklyn() {
  map.value.moveTo({center: [-73.9903, 40.6928], zoom: 15, duration: 800});
}
</script>
```

**React**

```jsx uses=map [React]
function showBrooklyn() {
  map.current.moveTo({center: [-73.9903, 40.6928], zoom: 15, duration: 800});
}
```

The movement takes `duration` milliseconds. When you leave out `duration`, the map jumps to the place.

Leave out each value that should stay the same. For example, with only `zoom: 15`, the map goes to zoom level 15 and
keeps its center.

When the place is far away, let the map zoom out on the way, so that people see where the map goes:

**Map Jr**

```js uses=map [Map Jr]
map.moveTo({center: [2.3522, 48.8566], zoom: 12, fly: true});
```

**MapLibre**

```js uses=map [MapLibre]
map.flyTo({center: [2.3522, 48.8566], zoom: 12});
```

**Vue**

```vue uses=map [Vue]
<script setup>
function showParis() {
  map.value.moveTo({center: [2.3522, 48.8566], zoom: 12, fly: true});
}
</script>
```

**React**

```jsx uses=map [React]
function showParis() {
  map.current.moveTo({center: [2.3522, 48.8566], zoom: 12, fly: true});
}
```

Without `duration`, a flight takes longer when the place is farther away. To set the time yourself, add a `duration`
such as `duration: 1500`.

When reduced motion is turned on in the system, the map jumps to the place without an animation.

## Show all of your data

To show all of your data, pass a box around the data instead of a center and a zoom level. The map finds the view in
which the whole box fits:

**Map Jr**

```js uses=map [Map Jr]
map.fitBounds([-74.019, 40.693, -73.978, 40.715], {
  fitPadding: 40,
  duration: 800,
});
```

**MapLibre**

```js uses=map [MapLibre]
// To start with this box, pass bounds and fitBoundsOptions to Map.
map.fitBounds([-74.019, 40.693, -73.978, 40.715], {
  padding: 40,
  duration: 800,
});
```

**Vue**

```vue uses=map [Vue]
<script setup>
function showAll() {
  map.value.fitBounds([-74.019, 40.693, -73.978, 40.715], {
    fitPadding: 40,
    duration: 800,
  });
}
</script>
```

**React**

```jsx uses=map [React]
function showAll() {
  map.current.fitBounds([-74.019, 40.693, -73.978, 40.715], {
    fitPadding: 40,
    duration: 800,
  });
}
```

The box is `[west, south, east, north]`. The code leaves a space of 40 pixels around the box, so that a marker at the
edge of the box is not cut off.

To show the box when the map starts, set `bounds` and `fitPadding` in `initialView`.

## Limit where people can go

For a map of one city, you can limit the area and the zoom levels that people can reach. The limits have the same names
in `createMap`, in a MapLibre `Map` and in the props of a component:

```js
const limits = {
  maxBounds: [-74.3, 40.45, -73.65, 40.95],
  minZoom: 9,
  maxZoom: 18,
};
```

People cannot move the map out of `maxBounds`, and they cannot zoom out below `minZoom` or zoom in above `maxZoom`.

## Keep a panel from covering the center

When a panel covers a part of the map, set `padding` to the size of the panel in pixels. The center of the view is then in the
middle of the free area:

**Map Jr**

```js uses=map [Map Jr]
map.patch({padding: {left: 320}});
```

**MapLibre**

```js uses=map [MapLibre]
map.setPadding({left: 320});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr :padding="{left: 320}" />
```

**React**

```jsx uses=MapJr [React]
<MapJr padding={{left: 320}} />
```

## Keep the view in the URL

With `hash: true`, the address of the page contains the current view, such as `#14/40.7085/-74.0065`. People can then
share a link to what they see, and the map returns to the same view after a reload. The option `hash` has the same name
in `createMap`, in a MapLibre `Map` and in the props of a component.

When the server renders an image of the map, use a query parameter instead. See
[Share a view by link](server-rendering.md#share-a-view-by-link).

## Read the view

This code logs the center and the zoom level while the map moves:

**Map Jr**

```js uses=map [Map Jr]
map.state.subscribe(
  state => state.view,
  view => console.log(view.center, view.zoom),
);
```

**MapLibre**

```js uses=map [MapLibre]
map.on('move', () => {
  console.log(map.getCenter(), map.getZoom());
});
```

In Vue, use `v-model:view` or `useMapState`. In React, use `useMapState`. See
[Vue and Nuxt](vue.md#keep-the-view-in-your-own-state) and [React and Next.js](react.md#show-the-zoom-or-the-position)
to read the view in a component.

## Example: a button that shows all ferry landings

The code finds the box around the landings from their smallest and largest longitude and latitude. The map starts with
that box, and the button fits the map to the same box again. Zoom in or move the map away, and then press the button to
see all landings again.

<!-- example:fit:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    properties: l => ({name: l.name}),
  }),
};
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const lngs = landings.map(l => l.lngLat[0]),
  lats = landings.map(l => l.lngLat[1]);
// [west, south, east, north]
const bounds = [
  Math.min(...lngs),
  Math.min(...lats),
  Math.max(...lngs),
  Math.max(...lats),
];

const container = document.getElementById('map');
const readout = document.createElement('p');
const showAll = Object.assign(document.createElement('button'), {
  textContent: 'Show all landings',
});
container.after(readout, showAll);

const map = createMap(container, {
  style,
  initialView: {bounds, fitPadding: 40},
  attribution: {compact: true},
  data,
  layers,
});

showAll.onclick = () => map.fitBounds(bounds, {fitPadding: 40, duration: 600});
readout.textContent = 'Move the map, then press Show all landings.';
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map, LngLatBounds} from '@map-jr/map-jr-gl/maplibre-compat';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const layer = {
  id: 'landings',
  type: 'circle',
  source: 'landings',
  paint: {
    'circle-radius': 7,
    'circle-color': '#2f7fd1',
    'circle-stroke-width': 2,
    'circle-stroke-color': '#fff',
  },
};
const bounds = new LngLatBounds();
for (const l of landings) bounds.extend(l.lngLat);

const map = new Map({
  container: 'map',
  style,
  bounds,
  fitBoundsOptions: {padding: 40},
  attributionControl: {compact: true},
});
const readout = document.createElement('p');
const showAll = Object.assign(document.createElement('button'), {
  textContent: 'Show all landings',
});
map.getContainer().after(readout, showAll);

map.on('load', () => {
  map.addSource('landings', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: landings.map(l => ({
        type: 'Feature',
        properties: {name: l.name},
        geometry: {type: 'Point', coordinates: l.lngLat},
      })),
    },
  });
  map.addLayer(layer);
});

showAll.onclick = () => map.fitBounds(bounds, {padding: 40, duration: 600});
readout.textContent = 'Move the map, then press Show all landings.';
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    properties: l => ({name: l.name}),
  }),
};
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const lngs = landings.map(l => l.lngLat[0]),
  lats = landings.map(l => l.lngLat[1]);
// [west, south, east, north]
const bounds = [
  Math.min(...lngs),
  Math.min(...lats),
  Math.max(...lngs),
  Math.max(...lats),
];

const map = useTemplateRef('map');
const showAll = () =>
  map.value.fitBounds(bounds, {fitPadding: 40, duration: 600});
</script>

<template>
  <div style="height: 400px">
    <MapJr
      ref="map"
      :map-style="style"
      :initial-view="{bounds, fitPadding: 40}"
      :data="data"
      :layers="layers"
      :attribution="{compact: true}"
    />
  </div>
  <p>Move the map, then press Show all landings.</p>
  <button @click="showAll">Show all landings</button>
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {points} from '@map-jr/map-jr-gl';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';

const landings = [
  {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
  {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
  {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
  {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
  {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
  {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
  {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
];
const data = {
  landings: points(landings, {
    lngLat: l => l.lngLat,
    properties: l => ({name: l.name}),
  }),
};
const layers = [
  {
    id: 'landings',
    type: 'circle',
    source: 'landings',
    paint: {
      'circle-radius': 7,
      'circle-color': '#2f7fd1',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  },
];
const lngs = landings.map(l => l.lngLat[0]),
  lats = landings.map(l => l.lngLat[1]);
// [west, south, east, north]
const bounds = [
  Math.min(...lngs),
  Math.min(...lats),
  Math.max(...lngs),
  Math.max(...lats),
];

export default function Fit() {
  const map = useRef(null);
  return (
    <>
      <div style={{height: 400}}>
        <MapJr
          ref={map}
          mapStyle={style}
          initialView={{bounds, fitPadding: 40}}
          data={data}
          layers={layers}
          attribution={{compact: true}}
        />
      </div>
      <p>Move the map, then press Show all landings.</p>
      <button
        onClick={() =>
          map.current?.fitBounds(bounds, {fitPadding: 40, duration: 600})
        }
      >
        Show all landings
      </button>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {points} from '@map-jr/map-jr-gl';

  const landings = [
    {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
    {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
    {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
    {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
    {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
    {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
    {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
  ];
  const layers = [
    {
      id: 'landings',
      type: 'circle',
      source: 'landings',
      paint: {
        'circle-radius': 7,
        'circle-color': '#2f7fd1',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];
  const lngs = landings.map(l => l.lngLat[0]),
    lats = landings.map(l => l.lngLat[1]);
  // [west, south, east, north]
  const bounds = [
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats),
  ];

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {bounds, fitPadding: 40},
    attribution: {compact: true},
    data: {
      landings: points(landings, {
        lngLat: l => l.lngLat,
        properties: l => ({name: l.name}),
      }),
    },
    layers,
  };
  let map = null;
  const showAll = () => map.fitBounds(bounds, {fitPadding: 40, duration: 600});
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
<p>Move the map, then press Show all landings.</p>
<button onclick={showAll}>Show all landings</button>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Fit the map to your data</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  style="height: 500px"
></map-jr>
<p>Move the map, then press Show all landings.</p>
<button id="show-all">Show all landings</button>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {points} from '@map-jr/map-jr-gl';

  const landings = [
    {id: 1, name: 'Whitehall Terminal', lngLat: [-74.0131, 40.7013]},
    {id: 2, name: 'Pier 11 / Wall St', lngLat: [-74.0067, 40.7034]},
    {id: 3, name: 'Battery Park City', lngLat: [-74.0181, 40.7147]},
    {id: 4, name: 'Dumbo', lngLat: [-73.9946, 40.7036]},
    {id: 5, name: 'Governors Island', lngLat: [-74.0189, 40.6928]},
    {id: 6, name: 'Corlears Hook', lngLat: [-73.9785, 40.7116]},
    {id: 7, name: 'Brooklyn Bridge Park Pier 6', lngLat: [-73.9997, 40.693]},
  ];
  const lngs = landings.map(l => l.lngLat[0]),
    lats = landings.map(l => l.lngLat[1]);
  // [west, south, east, north]
  const bounds = [
    Math.min(...lngs),
    Math.min(...lats),
    Math.max(...lngs),
    Math.max(...lats),
  ];

  const map = document.getElementById('map');
  map.attribution = {compact: true};
  map.initialView = {bounds, fitPadding: 40};
  map.data = {
    landings: points(landings, {
      lngLat: l => l.lngLat,
      properties: l => ({name: l.name}),
    }),
  };
  map.layers = [
    {
      id: 'landings',
      type: 'circle',
      source: 'landings',
      paint: {
        'circle-radius': 7,
        'circle-color': '#2f7fd1',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#fff',
      },
    },
  ];

  // `map.map` is the map of the
  // element.
  document.getElementById('show-all').onclick = () =>
    map.map?.fitBounds(bounds, {fitPadding: 40, duration: 600});
</script>
```
<!-- example:fit:end -->

## See also

- [Go back to the previous view](../examples/back.md), for a button that undoes a movement
- [`initialView`](../reference/description.md#initialview) and [`moveTo`](../reference/map.md#moveto), for every option
- [Follow the point](animation.md#follow-the-point), to keep the map on a point that moves
