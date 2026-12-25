# Globe

The map can show the world as a globe, so that each country has its true size and shape. The globe works as it does in
MapLibre: as the map zooms in to a city, the globe changes into a flat map. Map Jr. also adds support for stars around
the globe.

## Show the map as a globe

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [10, 30], zoom: 1.5},
  projection: {type: 'globe'},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1.5,
});

// A new style brings its own projection, so set the globe after each style.
map.on('style.load', () => map.setProjection({type: 'globe'}));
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
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="{type: 'globe'}"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function App() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [10, 30], zoom: 1.5}}
        projection={{type: 'globe'}}
      />
    </div>
  );
}
```

The projection is the way in which the map draws the round earth on the screen. The type `globe` changes into a flat map
between zoom level 11 and 12. To keep the globe at every zoom level, use the type `vertical-perspective`.

Your layers, markers and popups work on the globe as on a flat map. On the far side of the globe, a marker becomes faint
and a label is hidden.

## Let people switch to a flat map

The `globe` control is a button that switches between the globe and the flat map:

**Map Jr**

```js uses=map [Map Jr]
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

map.patch({controls: [navigation(), globe()]});
```

**MapLibre**

```js uses=map [MapLibre]
import {GlobeControl} from '@map-jr/map-jr-gl/maplibre-compat';

map.addControl(new GlobeControl());
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const controls = [navigation(), globe()];
</script>

<template>
  <MapJr :projection="{type: 'globe'}" :controls="controls" />
</template>
```

**React**

```jsx [React]
import {MapJr} from '@map-jr/map-jr-gl/react';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const controls = [navigation(), globe()];

function WorldMap() {
  return <MapJr projection={{type: 'globe'}} controls={controls} />;
}
```

To switch from your own code, set the projection to `{type: 'mercator'}`, which is the flat map.

## Turn the globe to a place

Move the map to a new center, and leave out the zoom level. The globe then turns to the place and keeps its size:

**Map Jr**

```js uses=map [Map Jr]
map.moveTo({center: [139.7, 35.7], duration: 2000});
```

**MapLibre**

```js uses=map [MapLibre]
map.easeTo({center: [139.7, 35.7], duration: 2000});
```

**Vue**

```vue uses=map [Vue]
<script setup>
function showTokyo() {
  map.value.moveTo({center: [139.7, 35.7], duration: 2000});
}
</script>
```

**React**

```jsx uses=map [React]
function showTokyo() {
  map.current.moveTo({center: [139.7, 35.7], duration: 2000});
}
```

See [Move the map](view-and-camera.md#set-the-first-view) to get the `map` of a Vue or React component.

## Keep the globe turning

This code turns the globe by 3 degrees each second, until the user drags the map, turns the wheel or presses a key:

**Map Jr**

```js uses=map [Map Jr]
let lng = 10;
let last;
let frame;

function turn(now) {
  lng += (3 * (now - (last ?? now))) / 1000;
  last = now;
  map.moveTo({center: [lng, 30]});
  frame = requestAnimationFrame(turn);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  frame = requestAnimationFrame(turn);
}

for (const type of ['pointerdown', 'wheel', 'keydown']) {
  document
    .getElementById('map')
    .addEventListener(type, () => cancelAnimationFrame(frame));
}
```

**MapLibre**

```js uses=map [MapLibre]
let lng = 10;
let last;
let frame;

function turn(now) {
  lng += (3 * (now - (last ?? now))) / 1000;
  last = now;
  map.setCenter([lng, 30]);
  frame = requestAnimationFrame(turn);
}

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  frame = requestAnimationFrame(turn);
}

for (const type of ['pointerdown', 'wheel', 'keydown']) {
  map.getContainer().addEventListener(type, () => cancelAnimationFrame(frame));
}
```

**Vue**

```vue [Vue]
<script setup>
import {onBeforeUnmount, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');
let lng = 10;
let last;
let frame;

function turn(now) {
  lng += (3 * (now - (last ?? now))) / 1000;
  last = now;
  map.value.moveTo({center: [lng, 30]});
  frame = requestAnimationFrame(turn);
}

function start() {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    frame = requestAnimationFrame(turn);
  }
}

function stop() {
  cancelAnimationFrame(frame);
}

onBeforeUnmount(stop);
</script>

<template>
  <div style="height: 400px" @pointerdown="stop" @wheel="stop" @keydown="stop">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="{type: 'globe'}"
      @load="start"
    />
  </div>
</template>
```

**React**

```jsx [React]
import {useEffect, useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function TurningGlobe() {
  const map = useRef(null);
  const [turning, setTurning] = useState(false);
  const stop = () => setTurning(false);

  useEffect(() => {
    if (!turning) return;
    let lng = 10;
    let last;
    function turn(now) {
      lng += (3 * (now - (last ?? now))) / 1000;
      last = now;
      map.current.moveTo({center: [lng, 30]});
      frame = requestAnimationFrame(turn);
    }
    let frame = requestAnimationFrame(turn);
    return () => cancelAnimationFrame(frame);
  }, [turning]);

  return (
    <div
      style={{height: 400}}
      onPointerDown={stop}
      onWheel={stop}
      onKeyDown={stop}
    >
      <MapJr
        ref={map}
        mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
        initialView={{center: [10, 30], zoom: 1.5}}
        projection={{type: 'globe'}}
        onLoad={() =>
          setTurning(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        }
      />
    </div>
  );
}
```

When reduced motion is turned on in the system, the globe stays still.

## Show the stars around the globe

The space around the globe is transparent, so the background color of your page shows through. To show a sky with stars
instead, set the color of space and the brightness of the stars in `sky`:

**Map Jr**

```js uses=map [Map Jr]
map.patch({sky: {'space-color': '#010b19', 'star-intensity': 0.6}});
```

**MapLibre**

```js uses=map [MapLibre]
map.on('style.load', () => {
  // setSky keeps the other values of the sky of the style.
  map.setSky({'space-color': '#010b19', 'star-intensity': 0.6});
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  :projection="{type: 'globe'}"
  :sky="{'space-color': '#010b19', 'star-intensity': 0.6}"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  projection={{type: 'globe'}}
  sky={{'space-color': '#010b19', 'star-intensity': 0.6}}
/>
```

`star-intensity` goes from 0 for no stars to 1 for the brightest stars. The map also draws the Milky Way.
Its brightness, `milky-way-intensity`, is half of `star-intensity` by default. Set it to 0 to hide the Milky Way. Map Jr. adds these three values to the `sky` of the MapLibre styles.

`sky` replaces the complete sky of the style. See [`sky`](../reference/description.md#sky) to find the other values,
such as the color of the horizon.

## Use another projection for a world map

A globe shows only one half of the world. To show the whole world with the true size of each country, see [Show
the world in Equal Earth](../examples/equal-earth.md). To show the Arctic or the Antarctic from above, see [Show a polar
map](../examples/polar-map.md). See [`projection`](../reference/description.md#projection) to find every projection.

## Example: cities on a globe

Click the name of a city to turn the globe to it. Drag the globe to see a marker become faint when it reaches the far
side. The button with the globe switches to the flat map.

<!-- example:globe:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap, defaultPin} from '@map-jr/map-jr-gl';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [10, 30], zoom: 1.5},
  projection: {type: 'globe'},
  sky: {'space-color': '#010b19', 'star-intensity': 0.6},
  controls: [navigation(), globe()],
  attribution: {compact: true},
});

const buttons = cities.map(city => {
  map.overlay(defaultPin(), {lngLat: city.center, anchor: 'bottom'});
  const button = document.createElement('button');
  button.textContent = city.name;
  button.addEventListener('click', () =>
    map.moveTo({center: city.center, duration: 2000}),
  );
  return button;
});
document.getElementById('map').after(...buttons);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {
  GlobeControl,
  Map,
  Marker,
  NavigationControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [10, 30],
  zoom: 1.5,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new GlobeControl());
map.on('style.load', () => {
  map.setProjection({type: 'globe'});
  map.setSky({'space-color': '#010b19', 'star-intensity': 0.6});
});

const buttons = cities.map(city => {
  new Marker().setLngLat(city.center).addTo(map);
  const button = document.createElement('button');
  button.textContent = city.name;
  button.addEventListener('click', () =>
    map.easeTo({center: city.center, duration: 2000}),
  );
  return button;
});
map.getContainer().after(...buttons);
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];
const projection = {type: 'globe'};
const sky = {'space-color': '#010b19', 'star-intensity': 0.6};
const controls = [navigation(), globe()];
const map = useTemplateRef('map');
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="projection"
      :sky="sky"
      :controls="controls"
      :attribution="{compact: true}"
    >
      <MapOverlay
        v-for="city in cities"
        :key="city.name"
        :lng-lat="city.center"
        anchor="bottom"
      />
    </MapJr>
  </div>
  <button
    v-for="city in cities"
    :key="city.name"
    @click="map.moveTo({center: city.center, duration: 2000})"
  >
    {{ city.name }}
  </button>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];
const projection = {type: 'globe'};
const sky = {'space-color': '#010b19', 'star-intensity': 0.6};
const controls = [navigationControl(), globeControl()];
const map = useTemplateRef('map');
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="projection"
      :sky="sky"
      :controls="controls"
      :attribution="{compact: true}"
    >
      <MapOverlay
        v-for="city in cities"
        :key="city.name"
        :lng-lat="city.center"
        anchor="bottom"
      />
    </MapJr>
  </div>
  <button
    v-for="city in cities"
    :key="city.name"
    @click="map.moveTo({center: city.center, duration: 2000})"
  >
    {{ city.name }}
  </button>
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/react';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];
const projection = {type: 'globe'};
const sky = {'space-color': '#010b19', 'star-intensity': 0.6};
const controls = [navigation(), globe()];

export default function Globe() {
  const map = useRef(null);
  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [10, 30], zoom: 1.5}}
          projection={projection}
          sky={sky}
          controls={controls}
          attribution={{compact: true}}
        >
          {cities.map(city => (
            <MapOverlay key={city.name} lngLat={city.center} anchor="bottom" />
          ))}
        </MapJr>
      </div>
      {cities.map(city => (
        <button
          key={city.name}
          onClick={() =>
            map.current.moveTo({center: city.center, duration: 2000})
          }
        >
          {city.name}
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
  import {defaultPin} from '@map-jr/map-jr-gl';
  import {globe, navigation} from '@map-jr/map-jr-gl/controls';

  const cities = [
    {name: 'New York', center: [-74.0, 40.7]},
    {name: 'Nairobi', center: [36.8, -1.3]},
    {name: 'Tokyo', center: [139.7, 35.7]},
  ];
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [10, 30], zoom: 1.5},
    projection: {type: 'globe'},
    sky: {'space-color': '#010b19', 'star-intensity': 0.6},
    controls: [navigation(), globe()],
    attribution: {compact: true},
  };

  let map = null;
  function ready(instance) {
    map = instance;
    for (const city of cities)
      map.overlay(defaultPin(), {lngLat: city.center, anchor: 'bottom'});
  }
</script>

<div {@attach mapJr({description, ready})} style="height: 500px"></div>
{#each cities as city}
  <button onclick={() => map.moveTo({center: city.center, duration: 2000})}
    >{city.name}</button
  >
{/each}
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Cities on a globe</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  projection="globe"
  center="10,30"
  zoom="1.5"
  attribution-compact
  style="height: 500px"
></map-jr>
<button data-center="-74.0,40.7">New York</button>
<button data-center="36.8,-1.3">Nairobi</button>
<button data-center="139.7,35.7">Tokyo</button>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {defaultPin} from '@map-jr/map-jr-gl';
  import {globe, navigation} from '@map-jr/map-jr-gl/controls';

  const map = document.getElementById('map');
  map.sky = {'space-color': '#010b19', 'star-intensity': 0.6};
  map.controls = [navigation(), globe()];

  for (const button of document.querySelectorAll('button[data-center]')) {
    const center = button.dataset.center.split(',').map(Number);
    map.addEventListener('map-ready', () =>
      map.map.overlay(defaultPin(), {lngLat: center, anchor: 'bottom'}),
    );
    button.addEventListener('click', () =>
      map.map.moveTo({center, duration: 2000}),
    );
  }
</script>
```
<!-- example:globe:end -->
