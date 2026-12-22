# 3D terrain

A map can show mountains and valleys in 3D. The style Elevation has everything that this needs, and you can add 3D
terrain to any other MapLibre style. The map can also shade the hills, draw contour lines, and tell you the height of
the ground at a position.

## Show the mountains in 3D

The style Elevation contains elevation data, which is the height of the ground at each position. Set a `pitch` to tilt
the map, because a map that looks straight down shows little of the terrain:

**Map Jr**

```js [Map Jr]
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation.json',
  initialView: {center: [7.6586, 45.9763], zoom: 12, pitch: 60},
});
```

**MapLibre**

```js [MapLibre]
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 12,
  pitch: 60,
});
```

**Vue**

```vue [Vue]
<script setup>
import {MapJr} from '@map-jr/map-jr-gl/vue';
</script>

<template>
  <div style="height: 400px">
    <MapJr
      map-style="https://styles.map-jr.org/1/elevation.json"
      :initial-view="{center: [7.6586, 45.9763], zoom: 12, pitch: 60}"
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
        mapStyle="https://styles.map-jr.org/1/elevation.json"
        initialView={{center: [7.6586, 45.9763], zoom: 12, pitch: 60}}
      />
    </div>
  );
}
```

Markers and labels stand on the ground. When a mountain is in front of them, a marker becomes faint and a label is
hidden.

## Make the mountains higher

`terrain` replaces the terrain of the style. This code makes the mountains one and a half times as high as they are:

**Map Jr**

```js uses=map [Map Jr]
map.patch({terrain: {source: 'terrarium', exaggeration: 1.5}});
```

**MapLibre**

```js uses=map [MapLibre]
map.on('style.load', () => {
  map.setTerrain({source: 'terrarium', exaggeration: 1.5});
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  map-style="https://styles.map-jr.org/1/elevation.json"
  :terrain="{source: 'terrarium', exaggeration: 1.5}"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle="https://styles.map-jr.org/1/elevation.json"
  terrain={{source: 'terrarium', exaggeration: 1.5}}
/>
```

`terrarium` is the name of the elevation data in the style Elevation. `exaggeration` multiplies each height, and 1 is
the real height. The style Elevation uses 0.5. To show a flat map, set `terrain` to `null`.

## Let people turn the terrain off

The `terrain` control is a button that turns the 3D terrain on and off:

**Map Jr**

```js uses=map [Map Jr]
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

map.patch({
  controls: [navigation(), terrain({source: 'terrarium', exaggeration: 1.5})],
});
```

**MapLibre**

```js uses=map [MapLibre]
import {TerrainControl} from '@map-jr/map-jr-gl/maplibre-compat';

map.addControl(new TerrainControl({source: 'terrarium', exaggeration: 1.5}));
```

**Vue**

```vue [Vue]
<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {terrain} from '@map-jr/map-jr-gl/controls';

const relief = ref({source: 'terrarium', exaggeration: 1.5});
// Keep the choice in relief, so that a later change of a prop does not undo it.
const controls = [
  terrain({
    source: 'terrarium',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];
</script>

<template>
  <MapJr
    map-style="https://styles.map-jr.org/1/elevation.json"
    :terrain="relief"
    :controls="controls"
  />
</template>
```

**React**

```jsx [React]
import {useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {terrain} from '@map-jr/map-jr-gl/controls';

function MountainMap() {
  const [relief, setRelief] = useState({
    source: 'terrarium',
    exaggeration: 1.5,
  });
  // Keep the choice in relief, so that a later change of a prop does not undo
  // it.
  const button = terrain({
    source: 'terrarium',
    exaggeration: 1.5,
    onTerrainChange: setRelief,
  });
  return (
    <MapJr
      mapStyle="https://styles.map-jr.org/1/elevation.json"
      terrain={relief}
      controls={[button]}
    />
  );
}
```

## Show heights in meters

The style Elevation draws contour lines, and it shows the heights of the lines and the peaks in feet. The style reads
the unit from the global state `elevation-unit`:

**Map Jr**

```js uses=map [Map Jr]
map.patch({globalState: {'elevation-unit': 'm'}});
```

**MapLibre**

```js uses=map [MapLibre]
map.on('style.load', () => {
  map.setGlobalStateProperty('elevation-unit', 'm');
});
```

**Vue**

```vue uses=MapJr [Vue]
<MapJr
  map-style="https://styles.map-jr.org/1/elevation.json"
  :global-state="{'elevation-unit': 'm'}"
/>
```

**React**

```jsx uses=MapJr [React]
<MapJr
  mapStyle="https://styles.map-jr.org/1/elevation.json"
  globalState={{'elevation-unit': 'm'}}
/>
```

To hide the contour lines, set the global state `contours` to `false`. See [Styles](https://map-jr.org/styles) to find
the other settings of the style.

## Add 3D terrain to another style

Most MapLibre styles have no elevation data. Add the data as a source of the type `raster-dem`, and use the name of this
source in `terrain`. A `hillshade` layer draws light and shadow on the slopes:

```js
const sources = {
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
};
const terrain = {source: 'dem'};
const layers = [
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
];
```

Pass `sources`, `terrain` and `layers` to the map. With the MapLibre compat entry, pass the same objects to `addSource`,
`setTerrain` and `addLayer`.

`encoding` is the format in which the tiles store the heights, `terrarium` or `mapbox`. The documentation of the tile
server says which format to use. `before` draws the shading below the layer `water` of the style, so that lakes stay
flat in color. `hillshade-exaggeration` sets the strength of the shading, from 0 to 1.

The `hillshade` layer also works on a flat map. Leave out `terrain` to shade the hills without 3D.

## Color the ground by its height

A `color-relief` layer gives each height a color, from green in the valleys to white on the peaks:

```js
const heights = {
  id: 'heights',
  type: 'color-relief',
  source: 'dem',
  before: 'water',
  paint: {
    'color-relief-color': [
      'interpolate',
      ['linear'],
      ['elevation'],
      0,
      '#2e7d32',
      1000,
      '#fdd835',
      2500,
      '#8d6e63',
      4000,
      '#ffffff',
    ],
  },
};
```

Each number is a height in meters, and the color after it is the color at that height. Between two heights, the color
changes gradually.

## Draw contour lines

A source of the type `contour` makes contour lines from the elevation data. Map Jr. adds this type to the MapLibre
styles, so you need no plugin and no other tiles:

```js uses=sources
const withContours = {
  ...sources,
  contours: {
    type: 'contour',
    source: 'dem',
    thresholds: {11: [100, 500], 13: [50, 200]},
  },
};
const contourLayers = [
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.5],
    },
  },
  {
    id: 'contour-labels',
    type: 'symbol',
    source: 'contours',
    'source-layer': 'contours',
    filter: ['==', ['get', 'level'], 1],
    layout: {
      'symbol-placement': 'line',
      'text-field': ['concat', ['get', 'ele'], ' m'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 10,
    },
  },
];
```

`thresholds` sets the distance between the lines for each zoom level. From zoom level 11, there is a line every 100
meters and a major line every 500 meters. From zoom level 13, there is a line every 50 meters and a major line every 200
meters.

Each line has its height in the property `ele`. The property `level` is 1 for a major line, which this code draws
thicker and with a label. See [the contour source](../reference/description.md#the-contour-source) to draw the lines in
feet and to find every option.

## Read the height of the ground

This code logs the height of the ground at each click, in meters above sea level:

**Map Jr**

```js uses=map [Map Jr]
map.patch({
  onClick: async event => {
    const meters = await map.queryElevation(event.lngLat);
    console.log(meters);
  },
});
```

**MapLibre**

```js uses=map [MapLibre]
map.on('click', async event => {
  const meters = await map.queryElevation(event.lngLat);
  console.log(meters);
});
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');

async function logHeight(event) {
  const meters = await map.value.queryElevation(event.lngLat);
  console.log(meters);
}
</script>

<template>
  <MapJr
    ref="map"
    map-style="https://styles.map-jr.org/1/elevation.json"
    @click="logHeight"
  />
</template>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

function MountainMap() {
  const map = useRef(null);

  async function logHeight(event) {
    const meters = await map.current.queryElevation(event.lngLat);
    console.log(meters);
  }

  return (
    <MapJr
      ref={map}
      mapStyle="https://styles.map-jr.org/1/elevation.json"
      onClick={logHeight}
    />
  );
}
```

The result is the real height, whatever the `exaggeration` is. It is `null` where the elevation data has no value. See
[Query without a map](clicks-and-queries.md#query-without-a-map) to read a height in a script or on a server. See
[Draw the elevation profile of a route](../recipes/route-profile.md) to read the heights along a line.

## Example: the Matterhorn in feet or meters

Click the map to read the height of the ground. The button below the map changes the unit for this height, for the peaks
and for the contour lines. The control with the mountain turns the 3D terrain on and off.

<!-- example:terrain:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = {source: 'terrarium', exaggeration: 1.5};
let unit = 'm',
  meters = null;

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation.json',
  initialView: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
  terrain: relief,
  globalState: {'elevation-unit': unit},
  controls: [navigation(), terrain(relief)],
  attribution: {compact: true},
  onClick: async event => {
    meters = await map.queryElevation(event.lngLat);
    showHeight();
  },
});

const button = document.createElement('button');
const readout = document.createElement('p');
document.getElementById('map').after(button, readout);

function showHeight() {
  const height = unit === 'm' ? meters : meters * 3.28084;
  readout.textContent =
    meters === null
      ? 'Click the map to read a height.'
      : `Height: ${Math.round(height)} ${unit}`;
  button.textContent = unit === 'm' ? 'Show feet' : 'Show meters';
}
button.addEventListener('click', () => {
  unit = unit === 'm' ? 'ft' : 'm';
  map.patch({globalState: {'elevation-unit': unit}});
  showHeight();
});
showHeight();
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {
  Map,
  NavigationControl,
  TerrainControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const relief = {source: 'terrarium', exaggeration: 1.5};
let unit = 'm',
  meters = null;

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation.json',
  center: [7.6586, 45.9763],
  zoom: 12.4,
  pitch: 60,
  bearing: 25,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new TerrainControl(relief));
map.on('style.load', () => {
  map.setTerrain(relief);
  map.setGlobalStateProperty('elevation-unit', unit);
});
map.on('click', async event => {
  meters = await map.queryElevation(event.lngLat);
  showHeight();
});

const button = document.createElement('button');
const readout = document.createElement('p');
map.getContainer().after(button, readout);

function showHeight() {
  const height = unit === 'm' ? meters : meters * 3.28084;
  readout.textContent =
    meters === null
      ? 'Click the map to read a height.'
      : `Height: ${Math.round(height)} ${unit}`;
  button.textContent = unit === 'm' ? 'Show feet' : 'Show meters';
}
button.addEventListener('click', () => {
  unit = unit === 'm' ? 'ft' : 'm';
  map.setGlobalStateProperty('elevation-unit', unit);
  showHeight();
});
showHeight();
```

**Vue**

```vue [Vue]
<script setup>
import {computed, ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = ref({source: 'terrarium', exaggeration: 1.5});
const unit = ref('m');
const meters = ref(null);
const map = useTemplateRef('map');

const controls = [
  navigation(),
  terrain({
    source: 'terrarium',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];
const height = computed(() =>
  Math.round(unit.value === 'm' ? meters.value : meters.value * 3.28084),
);

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation.json"
      :initial-view="{
        center: [7.6586, 45.9763],
        zoom: 12.4,
        pitch: 60,
        bearing: 25,
      }"
      :terrain="relief"
      :global-state="{'elevation-unit': unit}"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <button @click="unit = unit === 'm' ? 'ft' : 'm'">
    {{ unit === 'm' ? 'Show feet' : 'Show meters' }}
  </button>
  <p v-if="meters === null">Click the map to read a height.</p>
  <p v-else>Height: {{ height }} {{ unit }}</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

const relief = ref({source: 'terrarium', exaggeration: 1.5});
const unit = ref('m');
const meters = ref(null);
const map = useTemplateRef('map');

const controls = [
  navigationControl(),
  terrainControl({
    source: 'terrarium',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];
const height = computed(() =>
  Math.round(unit.value === 'm' ? meters.value : meters.value * 3.28084),
);

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation.json"
      :initial-view="{
        center: [7.6586, 45.9763],
        zoom: 12.4,
        pitch: 60,
        bearing: 25,
      }"
      :terrain="relief"
      :global-state="{'elevation-unit': unit}"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <button @click="unit = unit === 'm' ? 'ft' : 'm'">
    {{ unit === 'm' ? 'Show feet' : 'Show meters' }}
  </button>
  <p v-if="meters === null">Click the map to read a height.</p>
  <p v-else>Height: {{ height }} {{ unit }}</p>
</template>
```

**React**

```jsx [React]
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

export default function Terrain() {
  const map = useRef(null);
  const [relief, setRelief] = useState({
    source: 'terrarium',
    exaggeration: 1.5,
  });
  const [unit, setUnit] = useState('m');
  const [meters, setMeters] = useState(null);
  const height = Math.round(unit === 'm' ? meters : meters * 3.28084);

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation.json"
          initialView={{
            center: [7.6586, 45.9763],
            zoom: 12.4,
            pitch: 60,
            bearing: 25,
          }}
          terrain={relief}
          globalState={{'elevation-unit': unit}}
          controls={[
            navigation(),
            terrain({
              source: 'terrarium',
              exaggeration: 1.5,
              onTerrainChange: setRelief,
            }),
          ]}
          attribution={{compact: true}}
          onClick={async event =>
            setMeters(await map.current.queryElevation(event.lngLat))
          }
        />
      </div>
      <button onClick={() => setUnit(unit === 'm' ? 'ft' : 'm')}>
        {unit === 'm' ? 'Show feet' : 'Show meters'}
      </button>
      <p>
        {meters === null
          ? 'Click the map to read a height.'
          : `Height: ${height} ${unit}`}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

  let map = null;
  let relief = $state.raw({source: 'terrarium', exaggeration: 1.5});
  let unit = $state('m');
  let meters = $state(null);
  const height = $derived(Math.round(unit === 'm' ? meters : meters * 3.28084));

  const controls = [
    navigation(),
    terrain({
      source: 'terrarium',
      exaggeration: 1.5,
      onTerrainChange: value => (relief = value),
    }),
  ];
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation.json',
    initialView: {
      center: [7.6586, 45.9763],
      zoom: 12.4,
      pitch: 60,
      bearing: 25,
    },
    terrain: relief,
    globalState: {'elevation-unit': unit},
    controls,
    attribution: {compact: true},
    onClick: async event => {
      meters = await map.queryElevation(event.lngLat);
    },
  });
</script>

<div
  use:mapJr={{description, ready: instance => (map = instance)}}
  style="height: 500px"
></div>
<button onclick={() => (unit = unit === 'm' ? 'ft' : 'm')}
  >{unit === 'm' ? 'Show feet' : 'Show meters'}</button
>
<p>
  {meters === null
    ? 'Click the map to read a height.'
    : `Height: ${height} ${unit}`}
</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>3D terrain with heights in feet or meters</title>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation.json"
  center="7.6586,45.9763"
  zoom="12.4"
  pitch="60"
  bearing="25"
  attribution-compact
  style="height: 500px"
></map-jr>
<button id="units">Show feet</button>
<p id="readout">Click the map to read a height.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

  const relief = {source: 'terrarium', exaggeration: 1.5};
  let unit = 'm',
    meters = null;

  const map = document.getElementById('map');
  map.terrain = relief;
  map.globalState = {'elevation-unit': unit};
  map.controls = [
    navigation(),
    terrain({
      ...relief,
      onTerrainChange: value => {
        map.terrain = value;
      },
    }),
  ];
  map.addEventListener('map-click', async event => {
    meters = await map.map.queryElevation(event.detail.lngLat);
    showHeight();
  });

  const button = document.getElementById('units');
  const readout = document.getElementById('readout');
  function showHeight() {
    const height = unit === 'm' ? meters : meters * 3.28084;
    readout.textContent =
      meters === null
        ? 'Click the map to read a height.'
        : `Height: ${Math.round(height)} ${unit}`;
    button.textContent = unit === 'm' ? 'Show feet' : 'Show meters';
  }
  button.addEventListener('click', () => {
    unit = unit === 'm' ? 'ft' : 'm';
    map.globalState = {'elevation-unit': unit};
    showHeight();
  });
</script>
```
<!-- example:terrain:end -->

## See also

- [Change the sky and the light](../recipes/sky.md), to draw a sky above the mountains
- [Draw a flight track in the air](../recipes/flight-track.md), to draw a line above the ground
- [Globe](globe.md), which also shows the 3D terrain
