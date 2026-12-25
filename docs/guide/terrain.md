# 3D terrain

Map Jr. supports all the terrain features of MapLibre. A map can show mountains in 3D, shade the hills, color the ground
by its height, and read the height at a position. Map Jr. also has built-in support for contour lines, which it draws
from the same elevation data.

## Show mountains in 3D

The Map Jr. style [Elevation](https://map-jr.org/styles) already includes 3D terrain, hill shading and contour lines. Set
a `pitch` to tilt the map, because a map that looks straight down shows little of the terrain:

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

## Make mountains higher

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

## Add 3D terrain to another style

Most MapLibre styles have no elevation data, which is the height of the ground at each position. Add the data as a source of the type `raster-dem`, and use the name of this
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
      'text-pitch-alignment': 'viewport',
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
[Draw the elevation profile of a route](../examples/route-profile.md) to read the heights along a line.

## Example: the Matterhorn with contour lines

This map adds 3D terrain, colors, hill shading and contour lines to the style Positron, which has none of them. Click the
map to read the height of the ground.

<!-- example:terrain:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = {source: 'dem', exaggeration: 1.5};
const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate',
        ['linear'],
        ['elevation'],
        1500,
        '#b9d3a0',
        2300,
        '#ece3b8',
        3000,
        '#d3bfa6',
        3800,
        '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
    },
  },
];

const readout = document.createElement('p');
readout.textContent = 'Click the map to read the height of the ground.';
document.getElementById('map').after(readout);

const map = createMap('map', {
  style: 'https://tiles.openfreemap.org/styles/positron',
  initialView: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
  sources,
  terrain: relief,
  layers,
  controls: [navigation(), terrain(relief)],
  attribution: {compact: true},
  onClick: async event => {
    const meters = await map.queryElevation(event.lngLat);
    readout.textContent = `Height: ${Math.round(meters)} m`;
  },
});
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {
  Map,
  NavigationControl,
  TerrainControl,
} from '@map-jr/map-jr-gl/maplibre-compat';

const relief = {source: 'dem', exaggeration: 1.5};
const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    paint: {
      'color-relief-color': [
        'interpolate',
        ['linear'],
        ['elevation'],
        1500,
        '#b9d3a0',
        2300,
        '#ece3b8',
        3000,
        '#d3bfa6',
        3800,
        '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
    },
  },
];

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [7.6586, 45.9763],
  zoom: 12.4,
  pitch: 60,
  bearing: 25,
  attributionControl: {compact: true},
});
map.addControl(new NavigationControl());
map.addControl(new TerrainControl(relief));
map.on('style.load', () => {
  for (const [id, source] of Object.entries(sources)) map.addSource(id, source);
  map.setTerrain(relief);
  // Draw the layers below the layer water of the style.
  for (const layer of layers) map.addLayer(layer, 'water');
});

const readout = document.createElement('p');
readout.textContent = 'Click the map to read the height of the ground.';
map.getContainer().after(readout);
map.on('click', async event => {
  const meters = await map.queryElevation(event.lngLat);
  readout.textContent = `Height: ${Math.round(meters)} m`;
});
```

**Vue**

```vue [Vue]
<script setup>
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = ref({source: 'dem', exaggeration: 1.5});
const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate',
        ['linear'],
        ['elevation'],
        1500,
        '#b9d3a0',
        2300,
        '#ece3b8',
        3000,
        '#d3bfa6',
        3800,
        '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
    },
  },
];
const controls = [
  navigation(),
  terrain({
    source: 'dem',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];

const map = useTemplateRef('map');
const meters = ref(null);

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://tiles.openfreemap.org/styles/positron"
      :initial-view="{
        center: [7.6586, 45.9763],
        zoom: 12.4,
        pitch: 60,
        bearing: 25,
      }"
      :sources="sources"
      :terrain="relief"
      :layers="layers"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <p v-if="meters === null">Click the map to read the height of the ground.</p>
  <p v-else>Height: {{ Math.round(meters) }} m</p>
</template>
```

**Nuxt**

```vue [Nuxt]
<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules:
// ['@map-jr/map-jr-gl/nuxt'].

const relief = ref({source: 'dem', exaggeration: 1.5});
const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate',
        ['linear'],
        ['elevation'],
        1500,
        '#b9d3a0',
        2300,
        '#ece3b8',
        3000,
        '#d3bfa6',
        3800,
        '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
    },
  },
];
const controls = [
  navigationControl(),
  terrainControl({
    source: 'dem',
    exaggeration: 1.5,
    onTerrainChange: value => (relief.value = value),
  }),
];

const map = useTemplateRef('map');
const meters = ref(null);

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://tiles.openfreemap.org/styles/positron"
      :initial-view="{
        center: [7.6586, 45.9763],
        zoom: 12.4,
        pitch: 60,
        bearing: 25,
      }"
      :sources="sources"
      :terrain="relief"
      :layers="layers"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <p v-if="meters === null">Click the map to read the height of the ground.</p>
  <p v-else>Height: {{ Math.round(meters) }} m</p>
</template>
```

**React**

```jsx [React]
import {useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate',
        ['linear'],
        ['elevation'],
        1500,
        '#b9d3a0',
        2300,
        '#ece3b8',
        3000,
        '#d3bfa6',
        3800,
        '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {
      'line-color': '#8a6f55',
      'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
    },
  },
];

export default function Terrain() {
  const map = useRef(null);
  const [relief, setRelief] = useState({source: 'dem', exaggeration: 1.5});
  const [meters, setMeters] = useState(null);

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://tiles.openfreemap.org/styles/positron"
          initialView={{
            center: [7.6586, 45.9763],
            zoom: 12.4,
            pitch: 60,
            bearing: 25,
          }}
          sources={sources}
          terrain={relief}
          layers={layers}
          controls={[
            navigation(),
            terrain({
              source: 'dem',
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
      <p>
        {meters === null
          ? 'Click the map to read the height of the ground.'
          : `Height: ${Math.round(meters)} m`}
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

  let relief = $state.raw({source: 'dem', exaggeration: 1.5});
  const sources = {
    // The height of the ground at each position.
    dem: {
      type: 'raster-dem',
      tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
      encoding: 'terrarium',
      tileSize: 512,
      maxzoom: 12,
      attribution: '© Mapterhorn',
    },
    // A line every 100 meters, and a major line every 500 meters.
    contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
  };
  const layers = [
    {
      id: 'heights',
      type: 'color-relief',
      source: 'dem',
      before: 'water',
      paint: {
        'color-relief-color': [
          'interpolate',
          ['linear'],
          ['elevation'],
          1500,
          '#b9d3a0',
          2300,
          '#ece3b8',
          3000,
          '#d3bfa6',
          3800,
          '#ffffff',
        ],
      },
    },
    {
      id: 'hills',
      type: 'hillshade',
      source: 'dem',
      before: 'water',
      paint: {'hillshade-exaggeration': 0.2},
    },
    {
      id: 'contour-lines',
      type: 'line',
      source: 'contours',
      'source-layer': 'contours',
      before: 'water',
      paint: {
        'line-color': '#8a6f55',
        'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
      },
    },
  ];
  const controls = [
    navigation(),
    terrain({
      source: 'dem',
      exaggeration: 1.5,
      onTerrainChange: value => (relief = value),
    }),
  ];

  let map = null;
  let meters = $state(null);
  const description = $derived({
    style: 'https://tiles.openfreemap.org/styles/positron',
    initialView: {
      center: [7.6586, 45.9763],
      zoom: 12.4,
      pitch: 60,
      bearing: 25,
    },
    sources,
    terrain: relief,
    layers,
    controls,
    attribution: {compact: true},
    onClick: async event => {
      meters = await map.queryElevation(event.lngLat);
    },
  });
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
<p>
  {meters === null
    ? 'Click the map to read the height of the ground.'
    : `Height: ${Math.round(meters)} m`}
</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>The Matterhorn with 3D terrain and contour lines</title>
<map-jr
  id="map"
  map-style="https://tiles.openfreemap.org/styles/positron"
  center="7.6586,45.9763"
  zoom="12.4"
  pitch="60"
  bearing="25"
  attribution-compact
  style="height: 500px"
></map-jr>
<p id="readout">Click the map to read the height of the ground.</p>
<script type="module">
  import '@map-jr/map-jr-gl/element';
  import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

  const relief = {source: 'dem', exaggeration: 1.5};
  const sources = {
    // The height of the ground at
    // each position.
    dem: {
      type: 'raster-dem',
      tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
      encoding: 'terrarium',
      tileSize: 512,
      maxzoom: 12,
      attribution: '© Mapterhorn',
    },
    // A line every 100 meters,
    // and a major line every 500
    // meters.
    contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
  };
  const layers = [
    {
      id: 'heights',
      type: 'color-relief',
      source: 'dem',
      before: 'water',
      paint: {
        'color-relief-color': [
          'interpolate',
          ['linear'],
          ['elevation'],
          1500,
          '#b9d3a0',
          2300,
          '#ece3b8',
          3000,
          '#d3bfa6',
          3800,
          '#ffffff',
        ],
      },
    },
    {
      id: 'hills',
      type: 'hillshade',
      source: 'dem',
      before: 'water',
      paint: {'hillshade-exaggeration': 0.2},
    },
    {
      id: 'contour-lines',
      type: 'line',
      source: 'contours',
      'source-layer': 'contours',
      before: 'water',
      paint: {
        'line-color': '#8a6f55',
        'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4],
      },
    },
  ];

  const readout = document.getElementById('readout');
  const map = document.getElementById('map');
  map.sources = sources;
  map.terrain = relief;
  map.layers = layers;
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
    const meters = await map.map.queryElevation(event.detail.lngLat);
    readout.textContent = `Height: ${Math.round(meters)} m`;
  });
</script>
```
<!-- example:terrain:end -->

## See also

- [Change the sky and the light](../examples/sky.md), to draw a sky above the mountains
- [Draw a flight track in the air](../examples/flight-track.md), to draw a line above the ground
- [Globe](globe.md), which also shows the 3D terrain
